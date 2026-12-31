// ConstruçãoDR na Neon: o mesmo núcleo do servidor próprio, com os ficheiros no Object Storage. Serve também o site, por isso há um só endereço.
import pg from 'pg'; import zlib from 'node:zlib'; import { AwsClient } from 'aws4fetch'; import { criar, tipos } from '../servidor/nucleo.mjs'; import SITE from './dist/site.mjs';
tipos(pg); const E = process.env, bd = new pg.Pool({ connectionString: E.DATABASE_URL, max: 8 }); bd.on('error', (e) => console.error('base de dados:', e.message));
let s3; const S3 = () => (s3 = s3 || new AwsClient({ accessKeyId: E.AWS_ACCESS_KEY_ID, secretAccessKey: E.AWS_SECRET_ACCESS_KEY, region: E.AWS_REGION, service: 's3' })), url = (n) => E.AWS_ENDPOINT_URL_S3.replace(/\/+$/, '') + '/anexos/' + n, falha = async (r) => { throw new Error('ficheiros: ' + r.status + ' ' + (await r.text()).slice(0, 200)); };
const ficheiros = { ler: async (n) => { const r = await S3().fetch(url(n)); if (r.status === 404) return null; if (!r.ok) await falha(r); return r.arrayBuffer(); }, por: async (n, b, t) => { const r = await S3().fetch(url(n), { method: 'PUT', body: b, headers: { 'Content-Type': t } }); if (!r.ok) await falha(r); }, apagar: async (n) => { const r = await S3().fetch(url(n), { method: 'DELETE' }); if (!r.ok && r.status !== 404) await falha(r); } };
// O segredo das sessões e o código da primeira conta são criados com a base («servidor.mjs preparar») e ficam só lá.
let S = null; const pronto = () => (S = S || (async () => { const d = Object.fromEntries((await bd.query('select chave, valor from auth.definicoes')).rows.map((r) => [r.chave, r.valor])); if (!d.codigo) throw new Error('A base ainda não foi preparada.'); return criar({ bd, ficheiros, segredo: d.segredo, codigo: d.codigo, origens: (E.CDR_ORIGENS || '').split(',').filter(Boolean) }); })().catch((e) => { S = null; throw e; }));
const site = (q, p) => {
  const f = SITE[p === '/' ? 'index.html' : p.slice(1)], c = { 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer', 'Strict-Transport-Security': 'max-age=31536000' }; if (p === '/config.js') return new Response("window.CDR_CONFIG = { url: location.origin, chave: 'cdr' };\n", { headers: { ...c, 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' } });
  if (!f || !Object.hasOwn(SITE, p === '/' ? 'index.html' : p.slice(1))) return new Response('Não existe.', { status: 404, headers: c }); const h = { ...c, 'Content-Type': f.t, ETag: f.e, 'Cache-Control': 'no-cache', Vary: 'Accept-Encoding' }; if ((q.headers.get('if-none-match') || '').includes(f.e)) return new Response(null, { status: 304, headers: h });
  const b = Buffer.from(f.b, 'base64'); if (/\bgzip\b/.test(q.headers.get('accept-encoding') || '')) return new Response(q.method === 'HEAD' ? null : b, { headers: { ...h, 'Content-Encoding': 'gzip' } }); return new Response(q.method === 'HEAD' ? null : zlib.gunzipSync(b), { headers: h });
};
let ult = 0; export default { fetch: async (q) => {
  const p = new URL(q.url).pathname; if (!/^\/(auth|rest|storage)\/v1\//.test(p)) return ['GET', 'HEAD'].includes(q.method) ? site(q, p) : new Response('Não existe.', { status: 404 });
  let s; try { s = await pronto(); } catch (e) { console.error('arranque:', e.message); return new Response('{"message":"O servidor está a arrancar. Tente de novo dentro de momentos."}', { status: 503, headers: { 'Content-Type': 'application/json' } }); }
  const r = await s.tratar(q, { ip: String(q.headers.get('x-forwarded-for') || '').split(',').pop().trim() });
  // As automações correm de hora a hora, à boleia de qualquer pedido.
  if (q.method === 'POST' && Date.now() - ult > 6e5) { ult = Date.now(); s.automacoesDevidas().catch((e) => console.error('automações:', e.message)); } return r;
} };
