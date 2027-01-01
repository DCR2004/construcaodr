// ConstruçãoDR — núcleo do servidor: contas, permissões, registos, ficheiros e automações. Recebe um Request e devolve um Response,
// por isso o mesmo código corre na Neon (../neon/api.mjs) e num servidor próprio (servidor.mjs). Os pedidos têm o formato do Supabase.
import crypto from 'node:crypto'; import AUTO from '../auto.js';
export class Mal extends Error { constructor(s, m, c = '') { super(m); this.s = s; this.c = c; } }
export const tipos = (pg) => { pg.types.setTypeParser(20, Number); pg.types.setTypeParser(1184, (v) => v.replace(' ', 'T').replace(/([+-]\d\d)$/, '$1:00')); pg.types.setTypeParser(1082, (v) => v); };
// bd: Pool do «pg»; ficheiros: { ler, por, apagar }; fechado: só se criam contas com convite (codigo: código de arranque para a primeira); origens: sites que podem usar o servidor; quota: bytes de ficheiros por empresa.
export function criar({ bd, segredo: SEGREDO, ficheiros, codigo = '', fechado = false, origens = [], fuso = 'Europe/Lisbon', quota = 2 ** 30, buscar = fetch }) {
if (!SEGREDO || SEGREDO.length < 32) throw new Error('Falta o segredo das sessões (32 caracteres ou mais).'); const HORA = 3600, MAX = 20971520;

// ---------- sessões ----------
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url'), assina = (t) => crypto.createHmac('sha256', SEGREDO).update(t).digest('base64url'), resumo = (t) => crypto.createHash('sha256').update(t).digest('hex');
const cria = (id) => { const t = b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ sub: id, exp: Math.floor(Date.now() / 1000) + HORA }); return t + '.' + assina(t); };
const quem = (q) => { const t = /^Bearer (.+)$/.exec(q.headers.get('authorization') || ''); if (!t) return null; const p = t[1].split('.'); if (p.length !== 3) return null; const a = Buffer.from(assina(p[0] + '.' + p[1])), b = Buffer.from(p[2]); if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) throw new Mal(401, 'Sessão inválida.'); const d = JSON.parse(Buffer.from(p[1], 'base64url')); if (d.exp < Date.now() / 1000) throw new Mal(401, 'A sessão expirou.'); return d.sub; };
const exige = (q) => { const id = quem(q); if (!id) throw new Mal(401, 'Entre na sua conta.'); return id; };
const pessoa = (u) => ({ id: u.id, email: u.email, user_metadata: u.raw_user_meta_data || {}, recuperar: !!u.recuperar });
const sessao = async (u) => { const rt = crypto.randomBytes(32).toString('base64url'); await bd.query('delete from auth.sessoes where validade < now()'); await bd.query("insert into auth.sessoes values ($1, $2, now(), now() + interval '60 days')", [resumo(rt), u.id]); return { access_token: cria(u.id), refresh_token: rt, token_type: 'bearer', expires_in: HORA, expires_at: Math.floor(Date.now() / 1000) + HORA, user: pessoa(u) }; };
// Tentativas contadas na base de dados, para valer mesmo que o programa reinicie ou haja vários a correr.
  const trava = async (k, n, min) => { const c = resumo(k); await bd.query("delete from auth.tentativas where em < now() - interval '1 day'"); const x = await bd.query("insert into auth.tentativas (chave) values ($1) returning (select count(*) from auth.tentativas where chave = $1 and em > now() - make_interval(mins => $2))", [c, min]); if (x.rows[0].count >= n) throw new Mal(429, 'too many requests'); }, solta = (k) => bd.query('delete from auth.tentativas where chave = $1', [resumo(k)]);
const igualS = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b)), codConv = (e, em) => { const h = crypto.createHmac('sha256', SEGREDO).update('convite|' + e + '|' + em).digest(), L = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; return [...h.subarray(0, 10)].map((b) => L[b % L.length]).join(''); };
const senhaBoa = (s) => { if (typeof s !== 'string' || s.length < 10 || Buffer.byteLength(s) > 72) throw new Mal(422, 'A palavra-passe precisa de 10 a 72 caracteres.'); };

// Cada pedido corre com as permissões de quem o fez: é a base de dados que decide o que pode ver e mudar.
const como = async (id, f) => { const c = await bd.connect(); try { await c.query('begin'); await c.query("select set_config('cdr.uid', $1, true)", [id || '']); await c.query('set local role ' + (id ? 'authenticated' : 'anon')); const r = await f(c); await c.query('commit'); return r; } catch (e) { await c.query('rollback').catch(() => {}); throw e; } finally { c.release(); } };

const FUN = { papel_em: ['emp:uuid'], puxar: ['emp:uuid', 'desde:timestamptz', 'saltar:int', '*'], empurrar: ['emp:uuid', 'linhas:jsonb'], minhas_empresas: ['*'], estado_acesso: ['emp:uuid'], ver_historico: ['emp:uuid', 'col:text', 'reg:text', 'antes:bigint', '*'], ver_apagados: ['emp:uuid', '*'], limpar_apagado: ['emp:uuid', 'col:text', 'reg:text'], criar_empresa: ['nome_novo:text'], convidar: ['emp:uuid', 'email_novo:text', 'papel_novo:text', 'trab_novo:text', 'cargo_novo:text'], mudar_membro: ['emp:uuid', 'alvo:uuid', 'papel_novo:text', 'trab_novo:text', 'cargo_novo:text'], apagar_empresa: ['emp:uuid', 'nome_certo:text'], abrir_partilha: ['t:text'], responder_partilha: ['t:text', 'resposta:jsonb'] };
const TAB = { empresas: 'id nome', membros: 'empresa_id user_id email papel trab cargo criado_em', convites: 'empresa_id email papel trab cargo criado_em', partilhas: 'token empresa_id tipo ref conteudo validade unica criado_em visto_em anulada', respostas: 'id token empresa_id tipo ref dados criado_em tratada' };
const rpc = (id, f, a) => { const d = FUN[f]; if (!d) throw new Mal(404, 'Função desconhecida.'); const ps = d.filter((x) => x !== '*').map((x) => x.split(':')).filter(([k]) => a[k] !== undefined), v = ps.map(([k, t]) => (t === 'jsonb' ? JSON.stringify(a[k]) : a[k])); return como(id, async (c) => { const r = await c.query('select * from public.' + f + '(' + ps.map(([k, t], i) => k + ' => $' + (i + 1) + '::' + t).join(', ') + ')', v); return d.includes('*') ? r.rows : r.rows[0] ? Object.values(r.rows[0])[0] : null; }); };
const tabela = (id, m, t, q, corpo) => {
  const cols = (TAB[t] || '').split(' '); if (!TAB[t]) throw new Mal(404, 'Tabela desconhecida.'); const col = (c) => { if (!cols.includes(c)) throw new Mal(400, 'Campo desconhecido.'); return c; }, v = [], por = (x) => { v.push(x !== null && typeof x === 'object' ? JSON.stringify(x) : x); return '$' + v.length; };
  let s = ''; if (m === 'POST') { const o = Object.keys(corpo).map(col); s = 'insert into public.' + t + ' (' + o.join(', ') + ') values (' + o.map((k) => por(corpo[k])).join(', ') + ')'; return como(id, async (c) => { await c.query(s, v); return null; }); }
  if (m === 'PATCH') s = 'update public.' + t + ' set ' + Object.keys(corpo).map((k) => col(k) + ' = ' + por(corpo[k])).join(', ');
  if (m === 'DELETE') s = 'delete from public.' + t; if (m === 'GET') s = 'select ' + (q.get('select') || cols.join(',')).split(',').map(col).join(', ') + ' from public.' + t;
  const w = [...q].filter(([k]) => !['select', 'order', 'limit'].includes(k)).map(([k, x]) => { const i = x.indexOf('.'), op = x.slice(0, i), y = x.slice(i + 1); if (op === 'eq') return col(k) + ' = ' + por(y); throw new Mal(400, 'Filtro desconhecido.'); }); if (!w.length && m !== 'GET') throw new Mal(400, 'Falta o filtro.'); if (w.length) s += ' where ' + w.join(' and ');
  if (m === 'GET') { if (q.get('order')) s += ' order by ' + q.get('order').split(',').map((o) => { const [k, d] = o.split('.'); return col(k) + (d === 'desc' ? ' desc' : ''); }).join(', '); s += ' limit ' + Math.min(1000, Number(q.get('limit')) || 1000); }
  return como(id, async (c) => { const r = await c.query(s, v); return m === 'GET' ? r.rows : null; });
};

// ---------- ficheiros ----------
const TIPOS = { 'image/jpeg': 1, 'image/png': 1, 'image/webp': 1, 'application/pdf': 1 }, nomeF = (s) => { const n = decodeURIComponent(s); if (!/^[0-9a-f-]{36}\/(obra|escritorio|pessoal)\/[0-9a-f]{8,64}$/.test(n)) throw new Mal(400, 'Nome de ficheiro inválido.'); return n; };

const corpoDe = async (q, max) => { const p = []; let n = 0; if (Number(q.headers.get('content-length')) > max) throw new Mal(413, 'O pedido é demasiado grande.'); if (q.body) for await (const d of q.body) { n += d.length; if (n > max) throw new Mal(413, 'O pedido é demasiado grande.'); p.push(d); } return Buffer.concat(p); };
const json = async (q, max = 4e6) => { const b = await corpoDe(q, max); try { return b.length ? JSON.parse(b) : {}; } catch (e) { throw new Mal(400, 'Pedido inválido.'); } };
const contaDe = async (id) => { const u = (await bd.query('select * from auth.users where id = $1', [id])).rows[0]; if (!u) throw new Mal(401, 'A conta já não existe.'); return u; };

const MAUC = 'O código do convite não está certo para este email. Confirme-o com o dono da empresa.', limpaC = (s) => String(s || '').replace(/[^a-z0-9]/gi, '').toUpperCase();
const aceita = async (u, emp) => { await bd.query('with c as (delete from public.convites where empresa_id = $1 and email = $3 returning papel, trab, cargo) insert into public.membros (empresa_id, user_id, email, papel, trab, cargo) select $1, $2, $3, papel, trab, cargo from c on conflict do nothing', [emp, u.id, u.email]); };
// Dados de uma empresa a partir do NIF, no VIES da Comissão Europeia. Guardados 30 dias para não repetir pedidos.
const nif = async (id, n) => {
  if (!/^\d{9}$/.test(n)) throw new Mal(422, 'O NIF tem nove algarismos.'); const g = (await bd.query("select dados from auth.nifs where nif = $1 and em > now() - interval '30 days'", [n])).rows[0]; if (g) return g.dados; await trava('n' + id, 60, 60);
  let j; try { const r = await buscar('https://ec.europa.eu/taxation_customs/vies/rest-api/ms/PT/vat/' + n, { signal: AbortSignal.timeout(9000), headers: { Accept: 'application/json' } }); j = await r.json(); } catch (e) { throw new Mal(503, 'O serviço europeu de NIF não respondeu. Preencha à mão ou tente daqui a pouco.'); }
  const t = (s) => (s && !/^-+$/.test(String(s).trim()) ? String(s).trim().slice(0, 300) : ''); if (!j.isValid) { if (j.userError !== 'INVALID') throw new Mal(503, 'O serviço europeu de NIF está ocupado. Preencha à mão ou tente daqui a pouco.'); }
  const o = { valido: !!j.isValid, nome: j.isValid ? t(j.name) : '', morada: j.isValid ? t(j.address) : '' }; await bd.query('insert into auth.nifs (nif, dados) values ($1, $2) on conflict (nif) do update set dados = excluded.dados, em = now()', [n, JSON.stringify(o)]); return o;
};

async function auth(q, ip, u) {
  const c = u.pathname.slice(9);
  if (c === 'token') {
    const j = await json(q, 1e4); if (u.searchParams.get('grant_type') === 'refresh_token') { const x = (await bd.query('delete from auth.sessoes where resumo = $1 and validade > now() returning user_id', [resumo(String(j.refresh_token || ''))])).rows[0]; if (!x) throw new Mal(400, 'Sessão terminada.'); return sessao(await contaDe(x.user_id)); }
    const em = String(j.email || '').trim().toLowerCase(); await trava('e' + ip + em, 10, 15); await trava('u' + em, 60, 60); await trava('i' + ip, 200, 15); const x = (await bd.query('select *, extensions.crypt($2, encrypted_password) = encrypted_password as certo from auth.users where email = $1', [em, String(j.password || '')])).rows[0]; if (!x) await bd.query("select extensions.crypt('x', extensions.gen_salt('bf', 10))"); if (!x || !x.certo) throw new Mal(400, 'Invalid login credentials'); await solta('e' + ip + em); return sessao(x);
  }
  if (c === 'signup') { // Qualquer pessoa pode criar conta. O código só serve para entrar na empresa de outra pessoa; com «fechado», é obrigatório.
    await trava('s' + ip, 20, 60); const j = await json(q, 1e4), em = String(j.email || '').trim().toLowerCase(); if (!/^\S+@\S+\.\S+$/.test(em) || em.length > 254) throw new Mal(422, 'O email não é válido.'); senhaBoa(j.password); const cd = String((j.data || {}).codigo || '').replace(/[^a-z0-9]/gi, '').toUpperCase();
    const x = (await bd.query('select exists (select 1 from auth.users) as ha, exists (select 1 from auth.users where email = $1) as ja, array(select empresa_id::text from public.convites where email = $1) as conv', [em])).rows[0], arr = String(codigo || '').replace(/[^a-z0-9]/gi, '').toUpperCase();
    const conv = x.conv.find((e) => igualS(codConv(e, em), cd)), arranca = !x.ha && (!arr || igualS(arr, cd)); if (!conv && !arranca && (fechado || cd)) throw new Mal(403, fechado && !x.ha ? 'O código de arranque não está certo.' : MAUC); if (x.ja) throw new Mal(422, 'User already registered');
    // O email nunca é dado como confirmado: por isso um convite só se aceita com o seu código.
    const nu = (await bd.query("insert into auth.users (email, encrypted_password, raw_user_meta_data) values ($1, extensions.crypt($2, extensions.gen_salt('bf', 10)), $3) returning *", [em, j.password, JSON.stringify({ nome: String((j.data || {}).nome || '').slice(0, 120) })])).rows[0]; if (conv) await aceita(nu, conv); return sessao(nu);
  }
  if (c === 'aceitar') { const id = exige(q), x = await contaDe(id), cd = limpaC((await json(q, 1e4)).codigo); await trava('a' + id, 20, 60); const conv = (await bd.query('select empresa_id::text as e from public.convites where email = $1', [x.email])).rows.find((r) => igualS(codConv(r.e, x.email), cd)); if (!conv) throw new Mal(403, MAUC); await aceita(x, conv.e); return { empresa: conv.e }; }
  // Sem serviço de email, quem perde a palavra-passe usa o código de recuperação que guardou. Só fica o resumo do código.
  if (c === 'recuperacao') { const id = exige(q); if (q.method !== 'POST') throw new Mal(404, 'Não existe.'); const x = await contaDe(id), j = await json(q, 1e4); await trava('c' + id, 10, 60); if (!(await bd.query('select 1 from auth.users where id = $1 and extensions.crypt($2, encrypted_password) = encrypted_password', [id, String(j.password || '')])).rowCount) throw new Mal(403, 'A palavra-passe não está certa.'); const L = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', k = [...crypto.randomBytes(20)].map((b) => L[b % L.length]).join(''); await bd.query('update auth.users set recuperar = $2 where id = $1', [x.id, resumo('rec|' + k)]); return { codigo: k.match(/.{5}/g).join('-') }; }
  if (c === 'recover') { const j = await json(q, 1e4), em = String(j.email || '').trim().toLowerCase(); await trava('r' + ip + em, 8, 15); await trava('R' + em, 30, 60); senhaBoa(j.password); const x = (await bd.query("update auth.users set encrypted_password = extensions.crypt($3, extensions.gen_salt('bf', 10)), recuperar = null where email = $1 and recuperar = $2 returning *", [em, resumo('rec|' + limpaC(j.codigo)), j.password])).rows[0]; if (!x) throw new Mal(403, 'O email ou o código de recuperação não estão certos.'); await bd.query('delete from auth.sessoes where user_id = $1', [x.id]); return sessao(x); }
  if (c === 'nif') { const id = exige(q); return nif(id, String(u.searchParams.get('n') || '')); }
  if (c === 'codigo') { const id = exige(q), em = String(u.searchParams.get('email') || '').toLowerCase(), emp = u.searchParams.get('empresa'), x = await como(id, (k) => k.query('select 1 from public.convites where empresa_id = $1 and email = $2', [emp, em])); if (!x.rowCount) throw new Mal(404, 'Convite não encontrado.'); const t = codConv(emp, em); return { codigo: t.slice(0, 5) + '-' + t.slice(5) }; }
  if (c === 'repor') { // O dono dá outra palavra-passe a quem só pertence à sua empresa.
    const id = exige(q), j = await json(q, 1e4), x = await bd.query("select u.email from public.membros a join public.membros b on b.empresa_id = a.empresa_id and b.user_id = $2 and b.papel <> 'dono' join auth.users u on u.id = b.user_id where a.empresa_id = $1 and a.user_id = $3 and a.papel = 'dono' and not exists (select 1 from public.membros o where o.user_id = $2 and o.empresa_id <> $1)", [j.empresa, j.pessoa, id]);
    if (!x.rowCount) throw new Mal(403, 'Só o dono pode fazer isto, e só a quem não é dono nem pertence a outra empresa.'); return { senha: await novaSenha(x.rows[0].email) };
  }
  if (c === 'user') { const id = exige(q); if (q.method === 'GET') return pessoa(await contaDe(id)); const j = await json(q, 1e5); if (j.password) { senhaBoa(j.password); await bd.query("update auth.users set encrypted_password = extensions.crypt($2, extensions.gen_salt('bf', 10)) where id = $1", [id, j.password]); } if (j.data && typeof j.data === 'object' && JSON.stringify(j.data).length < 20000) await bd.query('update auth.users set raw_user_meta_data = raw_user_meta_data || $2 where id = $1', [id, JSON.stringify(j.data)]); return pessoa(await contaDe(id)); }
  if (c === 'logout') { const j = await json(q, 1e4), id = exige(q); await bd.query('delete from auth.sessoes where user_id = $1' + (j.refresh_token ? ' and resumo = $2' : ''), j.refresh_token ? [id, resumo(String(j.refresh_token))] : [id]); return null; }
  throw new Mal(404, 'Não existe.');
}
async function anexos(q, u) {
  const id = exige(q), c = u.pathname.slice(19), B = "bucket_id = 'anexos'";
  if (c === 'list/anexos') { const j = await json(q); if (!/^[0-9a-f-]{36}\/[a-z]+$/.test(String(j.prefix || ''))) throw new Mal(400, 'Pasta inválida.'); if (!(await como(id, (k) => k.query('select public.ve_tudo($1) as v', [j.prefix.slice(0, 36)]))).rows[0].v) throw new Mal(403, 'Só a gestão vê a lista de ficheiros.'); return (await como(id, (k) => k.query('select id, name, created_at, tamanho from storage.objects where ' + B + ' and starts_with(name, $1) order by name limit 1000 offset $2', [String(j.prefix || '') + '/', Number(j.offset) || 0]))).rows.map((x) => ({ id: x.id, name: x.name.split('/').pop(), created_at: x.created_at, metadata: { size: x.tamanho } })); }
  if (c === 'anexos' && q.method === 'DELETE') { for (const p of (await json(q)).prefixes || []) { const n = nomeF(p), x = await como(id, (k) => k.query('delete from storage.objects where ' + B + ' and name = $1', [n])); if (x.rowCount) await ficheiros.apagar(n); } return []; }
  if (c.startsWith('authenticated/anexos/')) { const n = nomeF(c.slice(21)), x = (await como(id, (k) => k.query('select tipo from storage.objects where ' + B + ' and name = $1', [n]))).rows[0]; if (!x) throw new Mal(404, 'Ficheiro não encontrado.'); const b = await ficheiros.ler(n); if (!b) throw new Mal(404, 'Ficheiro não encontrado.'); return new Response(b, { headers: { 'Content-Type': x.tipo, 'Cache-Control': 'private, max-age=31536000', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'" } }); }
  if (c.startsWith('anexos/') && q.method === 'POST') { const n = nomeF(c.slice(7)), t = (q.headers.get('content-type') || '').split(';')[0]; if (!TIPOS[t]) throw new Mal(415, 'Só são aceites imagens e PDF.'); const b = await corpoDe(q, MAX), us = (await bd.query("select coalesce(sum(tamanho), 0)::bigint as n from storage.objects where bucket_id = 'anexos' and starts_with(name, $1)", [n.slice(0, 37)])).rows[0].n; if (us + b.length > quota) throw new Mal(413, 'O espaço para ficheiros desta empresa está cheio.'); const x = await como(id, async (k) => { const y = await k.query("insert into storage.objects (bucket_id, name, tipo, tamanho) values ('anexos', $1, $2, $3) on conflict do nothing", [n, t, b.length]); if (y.rowCount) await ficheiros.por(n, b, t); return y; }); if (!x.rowCount) throw new Mal(409, 'Duplicate'); return { Key: 'anexos/' + n }; }
  throw new Mal(404, 'Não existe.');
}

// ---------- automações: correm aqui mesmo que ninguém da gestão tenha o site aberto ----------
const agora = () => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: fuso, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map((x) => [x.type, x.value])); return { h: p.year + '-' + p.month + '-' + p.day, hm: p.hour + ':' + p.minute }; };
const automacoes = async (emp) => {
  const c = await bd.connect(); try {
    await c.query('begin'); const x = await c.query('select pg_try_advisory_xact_lock(hashtext($1)) as eu', ['cdr-auto-' + emp]); if (!x.rows[0].eu) { await c.query('rollback'); return 0; }
    const d = {}; (await c.query('select colecao, id, dados from public.registos where empresa_id = $1 and not apagado', [emp])).rows.forEach((r) => { (d[r.colecao] = d[r.colecao] || {})[r.id] = { ...r.dados, id: r.id }; });
    const r = AUTO.executar(AUTO.contexto(d, agora())); r.erros.forEach((e) => console.error('automação', e));
    for (const p of r.puts) await c.query('insert into public.registos as r (empresa_id, colecao, id, dados, atualizado, apagado) values ($1, $2, $3, $4, now(), $5) on conflict (empresa_id, colecao, id) do update set dados = case when excluded.apagado then r.dados else excluded.dados end, atualizado = greatest(excluded.atualizado, r.atualizado + interval \'1 millisecond\'), apagado = excluded.apagado, alterado_por = null, servidor_em = clock_timestamp()', [emp, p.c, p.id, JSON.stringify(p.v || {}), !p.v]);
    await c.query('update public.empresas set automacoes_em = now() where id = $1', [emp]); await c.query('commit'); return r.puts.length;
  } catch (e) { await c.query('rollback').catch(() => {}); throw e; } finally { c.release(); }
};
const automacoesDevidas = async () => { let n = 0; for (const { id } of (await bd.query("select id from public.empresas where automacoes_em is null or automacoes_em < now() - interval '1 hour' limit 20")).rows) n += await automacoes(id); return n; };

const cors = (q) => { const o = q.headers.get('origin'); return o && origens.includes(o) ? { 'Access-Control-Allow-Origin': o, Vary: 'Origin' } : {}; };
const tratar = async (q, { ip = '' } = {}) => {
  const u = new URL(q.url), p = u.pathname, H = cors(q); try {
    if (q.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...H, 'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, prefer', 'Access-Control-Max-Age': '86400' } });
    let o; if (p.startsWith('/auth/v1/')) o = await auth(q, ip, u); else if (p.startsWith('/rest/v1/rpc/')) o = await rpc(quem(q), p.slice(13), await json(q, 8e6)); else if (p.startsWith('/rest/v1/')) o = await tabela(exige(q), q.method, p.slice(9), u.searchParams, ['POST', 'PATCH'].includes(q.method) ? await json(q, 8e6) : null); else if (p.startsWith('/storage/v1/object/')) o = await anexos(q, u); else throw new Mal(404, 'Não existe.');
    if (o instanceof Response) { for (const k in H) o.headers.set(k, H[k]); return o; } return new Response(JSON.stringify(o === undefined ? null : o), { headers: { ...H, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
  } catch (e) {
    const pgE = !(e instanceof Mal) && e.code, s = e instanceof Mal ? e.s : e.code === '42501' ? 403 : pgE && /^(P0001|22|23)/.test(e.code) ? 400 : 500; if (s === 500) console.error(new Date().toISOString(), q.method, p, e.message);
    return new Response(JSON.stringify({ message: s === 500 ? 'Erro do servidor.' : e.message, code: e.c || (pgE ? e.code : '') }), { status: s, headers: { ...H, 'Content-Type': 'application/json' } });
  }
};
const novaSenha = async (em) => { const n = crypto.randomBytes(9).toString('base64url'), x = await bd.query("update auth.users set encrypted_password = extensions.crypt($2, extensions.gen_salt('bf', 10)) where email = lower($1) returning id", [em, n]); if (!x.rowCount) return null; await bd.query('delete from auth.sessoes where user_id = $1', [x.rows[0].id]); return n; };
return { tratar, automacoes, automacoesDevidas, novaSenha, nomeF };
}
