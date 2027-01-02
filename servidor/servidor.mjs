// ConstruçãoDR — servidor próprio (PC ou Raspberry Pi). Serve o site, guarda os ficheiros em disco e corre as automações de hora a hora.
// Precisa de Node.js 20 ou mais recente e de PostgreSQL 14 ou mais recente. Instruções: LEIA-ME.md
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { execFile } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { Readable } from 'node:stream'; import pg from 'pg'; import { criar, tipos, Mal } from './nucleo.mjs'; import { configurar } from './fiscal.mjs';
const AQUI = path.dirname(fileURLToPath(import.meta.url)), SITE = path.resolve(process.env.CDR_SITE || path.join(AQUI, '..')), DADOS = path.resolve(process.env.CDR_DADOS || path.join(AQUI, 'dados')), PORTA = Number(process.env.CDR_PORTA || 8090), ESCUTA = process.env.CDR_ESCUTA || '0.0.0.0';
fs.mkdirSync(path.join(DADOS, 'anexos'), { recursive: true, mode: 0o700 });
const guardado = (n, f) => { const c = path.join(DADOS, n); if (!fs.existsSync(c)) fs.writeFileSync(c, f(), { mode: 0o600 }); return fs.readFileSync(c, 'utf8').trim(); };
tipos(pg); const bd = new pg.Pool({ connectionString: process.env.DATABASE_URL || 'postgresql:///construcaodr', max: 10 }); bd.on('error', (e) => console.error('base de dados:', e.message));
const disco = (n) => path.join(DADOS, 'anexos', n), ficheiros = { ler: async (n) => (fs.existsSync(disco(n)) ? fs.promises.readFile(disco(n)) : null), por: async (n, b) => { await fs.promises.mkdir(path.dirname(disco(n)), { recursive: true, mode: 0o700 }); await fs.promises.writeFile(disco(n), b, { mode: 0o600 }); }, apagar: (n) => fs.promises.rm(disco(n), { force: true }) };
const codigo = process.env.CDR_CODIGO || guardado('codigo-de-arranque', () => crypto.randomBytes(5).toString('hex').toUpperCase());
// A chave que assina os documentos fiscais pode estar em dados/chave-privada.pem (só o utilizador do serviço a deve ler).
const CH = path.join(DADOS, 'chave-privada.pem'), fiscal = configurar(process.env, fs.existsSync(CH) ? fs.readFileSync(CH, 'utf8') : '');
const FECHADO = process.env.CDR_FECHADO === '1', S = criar({ bd, ficheiros, fiscal, espaco: async () => { const x = await fs.promises.statfs(DADOS), t = x.blocks * x.bsize; return { usado: t - x.bavail * x.bsize, total: t }; }, codigo, fechado: FECHADO, quota: Number(process.env.CDR_QUOTA_MB || 20480) * 1048576, segredo: process.env.CDR_SEGREDO || guardado('segredo', () => crypto.randomBytes(48).toString('base64url')), origens: (process.env.CDR_ORIGENS || '').split(',').filter(Boolean) });
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8' };
const site = (r, u) => {
  if (u.pathname === '/config.js') { r.writeHead(200, { 'Content-Type': MIME['.js'], 'Cache-Control': 'no-store' }); return r.end("window.CDR_CONFIG = { url: location.origin, chave: 'local', local: true };"); }
  let n = decodeURIComponent(u.pathname); if (n === '/') n = '/index.html'; const f = path.resolve(SITE, '.' + n), rel = path.relative(SITE, f);
  // só os ficheiros do site: nunca a pasta do servidor, os dados nem ficheiros escondidos
  if (rel.startsWith('..') || path.isAbsolute(rel) || !/^(?:vendor\/)?(?:[\w-]+\/)?[\w-]+(?:\.[\w-]+)*\.(html|js|css|webmanifest|png|svg|ttf|txt)$/.test(rel) || /^(servidor|testes|db|node_modules)\//.test(rel) || !fs.existsSync(f)) throw new Mal(404, 'Não existe.');
  r.writeHead(200, { 'Content-Type': MIME[path.extname(f)], 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer' }); fs.createReadStream(f).pipe(r);
};
const servidor = http.createServer(async (q, r) => {
  try {
    const u = new URL(q.url, 'http://x'); if (!/^\/(auth|rest|storage)\/v1\//.test(u.pathname)) { if (q.method !== 'GET' && q.method !== 'HEAD') throw new Mal(404, 'Não existe.'); return site(r, u); }
    const com = !['GET', 'HEAD'].includes(q.method), h = new Headers(); for (const k in q.headers) if (!k.startsWith(':')) h.set(k, String(q.headers[k])); const o = await S.tratar(new Request('http://x' + q.url, { method: q.method, headers: h, ...(com ? { body: Readable.toWeb(q), duplex: 'half' } : {}) }), { ip: process.env.CDR_PROXY === '1' ? String(q.headers['x-forwarded-for'] || '').split(',').pop().trim() : q.socket.remoteAddress });
    r.writeHead(o.status, Object.fromEntries(o.headers)); r.end(Buffer.from(await o.arrayBuffer())); if (!q.complete) q.resume();
  } catch (e) { if (r.headersSent) return r.destroy(); r.writeHead(e instanceof Mal ? e.s : 400, { 'Content-Type': 'application/json' }); r.end(JSON.stringify({ message: e instanceof Mal ? e.message : 'Pedido inválido.' })); }
});
// ---------- cópia de segurança: todos os dias, sem se poder desligar (Despacho 8632/2014, 3.1.2) ----------
const COPIAS = process.env.CDR_COPIAS || path.join(DADOS, 'copias'), ECOPIA = /^construcaodr-\d{4}-\d\d-\d\d\.dump$/; let aCopiar = false;
const copiar = async () => {
  const f = path.join(COPIAS, 'construcaodr-' + new Date().toISOString().slice(0, 10) + '.dump'); if (aCopiar || fs.existsSync(f)) return; aCopiar = true;
  try {
    fs.mkdirSync(COPIAS, { recursive: true, mode: 0o700 }); const u = new URL(process.env.DATABASE_URL || 'postgresql:///construcaodr'), env = { ...process.env, ...(u.password ? { PGPASSWORD: decodeURIComponent(u.password) } : {}) }; u.password = '';
    await new Promise((ok, mal) => execFile('pg_dump', ['-Fc', '-f', f + '.parte', '-d', u.href], { env }, (e, o, m) => (e ? mal(new Error(String(m || e.message).split('\n')[0])) : ok()))); fs.chmodSync(f + '.parte', 0o600); fs.renameSync(f + '.parte', f);
    fs.readdirSync(COPIAS).filter((x) => ECOPIA.test(x)).sort().slice(0, -30).forEach((x) => fs.unlinkSync(path.join(COPIAS, x))); console.log('Cópia de segurança feita: ' + f);
  } catch (e) { console.error('CÓPIA DE SEGURANÇA POR FAZER:', e.message); } finally { aCopiar = false; }
};
// ---------- comandos ----------
const preparar = async () => { for (const f of [path.join(AQUI, 'base.sql'), path.join(AQUI, '..', 'db', 'schema.sql')]) await bd.query(fs.readFileSync(f, 'utf8')); };
const [, , cmd, a1] = process.argv;
if (cmd === 'senha') { // node servidor.mjs senha pessoa@exemplo.pt
  const n = await S.novaSenha(a1 || ''); console.log(n ? 'Palavra-passe nova: ' + n + '\nPeça à pessoa que a mude em «A minha conta».' : 'Não há conta com esse email.'); await bd.end();
} else if (cmd === 'trazer') { // ORIGEM=postgresql://… ORIGEM_S3=… node servidor.mjs trazer (ver LEIA-ME.md)
  await preparar(); if ((await bd.query('select 1 from public.empresas limit 1')).rowCount) { console.error('Este servidor já tem empresas. «trazer» só serve para uma base vazia.'); process.exit(1); }
  const o = new pg.Client({ connectionString: process.env.ORIGEM }); await o.connect(); const c = await bd.connect(), num = {}; await c.query('begin');
  const us = (await o.query('select id, lower(email) as email, encrypted_password, email_confirmed_at, raw_user_meta_data, to_jsonb(users) ->> \'recuperar\' as recuperar from auth.users where id in (select user_id from public.membros)')).rows; for (const u of us) await c.query('insert into auth.users (id, email, encrypted_password, email_confirmed_at, raw_user_meta_data, recuperar) values ($1, $2, $3, $4, $5, $6)', [u.id, u.email, u.encrypted_password, u.email_confirmed_at, JSON.stringify(u.raw_user_meta_data || {}), u.recuperar]); num.contas = us.length;
  await c.query('alter table public.registos disable trigger registos_anotar'); const hist = (await o.query("select to_regclass('public.historico') is not null as h")).rows[0].h, temF = (await o.query("select to_regclass('public.fiscal_docs') is not null as h")).rows[0].h, FISC = temF ? ['fiscal_series', 'fiscal_docs', 'fiscal_anulados', 'fiscal_ligacoes', 'fiscal_impressoes', 'fiscal_atos'] : [];
  for (const t of ['empresas', 'membros', 'convites', 'registos', 'partilhas', 'respostas', ...(hist ? ['historico'] : []), ...FISC]) { let n = 0; for (;;) { const xs = (await o.query('select to_jsonb(x) as j from public.' + t + ' x order by 1 limit 500 offset ' + n)).rows; if (xs.length) await c.query('insert into public.' + t + (['respostas', 'historico', 'fiscal_docs', 'fiscal_impressoes', 'fiscal_atos'].includes(t) ? ' overriding system value' : '') + ' select * from jsonb_populate_recordset(null::public.' + t + ', $1)', [JSON.stringify(xs.map((x) => (t === 'empresas' && !us.some((u) => u.id === x.j.criado_por) ? { ...x.j, criado_por: null } : x.j)))]); n += xs.length; if (xs.length < 500) break; } num[t] = n; }
  await c.query("select setval(pg_get_serial_sequence('public.respostas', 'id'), greatest((select max(id) from public.respostas), 1)), setval(pg_get_serial_sequence('public.historico', 'n'), greatest((select max(n) from public.historico), 1))" + ['docs', 'impressoes', 'atos'].map((t) => ", setval(pg_get_serial_sequence('public.fiscal_" + t + "', 'n'), greatest((select max(n) from public.fiscal_" + t + "), 1))").join('')); await c.query('alter table public.registos enable trigger registos_anotar'); await c.query('commit'); c.release();
  const fs_ = (await o.query("select name, tipo from storage.objects where bucket_id = 'anexos'")).rows; num.ficheiros = 0; const E = process.env;
  if (E.ORIGEM_S3 && fs_.length) { const { AwsClient } = await import('aws4fetch'), s3 = new AwsClient({ accessKeyId: E.ORIGEM_S3_ID, secretAccessKey: E.ORIGEM_S3_SEGREDO, region: E.ORIGEM_S3_REGIAO, service: 's3' }); for (const { name, tipo } of fs_) { const r = await s3.fetch(E.ORIGEM_S3.replace(/\/+$/, '') + '/anexos/' + name); if (!r.ok) { console.error('Não veio o ficheiro ' + name + ' (' + r.status + ')'); continue; } const b = Buffer.from(await r.arrayBuffer()), n = S.nomeF(name); await ficheiros.por(n, b); await bd.query("insert into storage.objects (bucket_id, name, tipo, tamanho) values ('anexos', $1, $2, $3) on conflict do nothing", [n, tipo, b.length]); num.ficheiros++; } }
  console.log('Trazido:', num); if (num.ficheiros < fs_.length) console.log('Ficheiros por trazer: ' + (fs_.length - num.ficheiros) + '. Indique ORIGEM_S3 e as suas chaves.'); await o.end(); await bd.end();
} else if (cmd === 'preparar') { await preparar(); /* na Neon, o segredo e o código de arranque vivem na base */ for (const [k, v] of [['segredo', crypto.randomBytes(48).toString('base64url')], ['codigo', crypto.randomBytes(5).toString('hex').toUpperCase()]]) await bd.query('insert into auth.definicoes values ($1, $2) on conflict do nothing', [k, v]); console.log('Base de dados pronta.'); await bd.end();
} else {
  await preparar(); const auto = () => S.automacoesDevidas().catch((e) => console.error('automações:', e.message)); setInterval(auto, 10 * 60000).unref(); setTimeout(auto, 5000).unref(); setInterval(copiar, 3600000).unref(); setTimeout(copiar, 3000).unref();
  servidor.listen(PORTA, ESCUTA, async () => { console.log('ConstruçãoDR em http://' + (ESCUTA === '0.0.0.0' ? 'localhost' : ESCUTA) + ':' + PORTA); if (FECHADO && !(await bd.query('select 1 from auth.users limit 1')).rowCount) console.log('Para criar a primeira conta, use o código de arranque: ' + codigo); });
}
