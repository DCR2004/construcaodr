// ConstruçãoDR na Neon: o mesmo núcleo do servidor próprio, com os ficheiros no Object Storage. A Neon dá as ligações à base e aos ficheiros.
import pg from 'pg'; import { AwsClient } from 'aws4fetch'; import { criar, tipos } from '../servidor/nucleo.mjs';
tipos(pg); const E = process.env, bd = new pg.Pool({ connectionString: E.DATABASE_URL, max: 8 }); bd.on('error', (e) => console.error('base de dados:', e.message));
const s3 = new AwsClient({ accessKeyId: E.AWS_ACCESS_KEY_ID, secretAccessKey: E.AWS_SECRET_ACCESS_KEY, region: E.AWS_REGION, service: 's3' }), url = (n) => E.AWS_ENDPOINT_URL_S3.replace(/\/+$/, '') + '/anexos/' + n, falha = async (r) => { throw new Error('ficheiros: ' + r.status + ' ' + (await r.text()).slice(0, 200)); };
const ficheiros = { ler: async (n) => { const r = await s3.fetch(url(n)); if (r.status === 404) return null; if (!r.ok) await falha(r); return r.arrayBuffer(); }, por: async (n, b, t) => { const r = await s3.fetch(url(n), { method: 'PUT', body: b, headers: { 'Content-Type': t } }); if (!r.ok) await falha(r); }, apagar: async (n) => { const r = await s3.fetch(url(n), { method: 'DELETE' }); if (!r.ok && r.status !== 404) await falha(r); } };
const S = criar({ bd, ficheiros, segredo: E.CDR_SEGREDO, codigo: E.CDR_CODIGO, origens: (E.CDR_ORIGENS || '').split(',') }); if (!E.CDR_CODIGO) throw new Error('Falta CDR_CODIGO.'); let ult = 0;
export default { fetch: async (q) => {
  const r = await S.tratar(q, { ip: String(q.headers.get('x-forwarded-for') || '').split(',').pop().trim() });
  // As automações correm de hora a hora, à boleia de qualquer pedido.
  if (q.method === 'POST' && Date.now() - ult > 6e5) { ult = Date.now(); S.automacoesDevidas().catch((e) => console.error('automações:', e.message)); } return r;
} };
