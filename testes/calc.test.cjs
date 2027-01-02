const test = require('node:test'), A = require('node:assert/strict'), C = require('../calc.js'), K = require('../catalogo.js');
test('números à portuguesa', () => { for (const [t, v] of [['1.234,56', 1234.56], ['12,5', 12.5], ['12.5', 12.5], ['1.250', 1250], ['0.125', 0.125], ['1 000 €', 1000], ['', null], ['abc', null], ['-3', -3], ['1,2,3', null], [',5', 0.5]]) A.equal(C.num(t), v, t); A.equal(C.fmt(1234567.5), '1\u00a0234\u00a0567,50'); A.equal(C.fmt(0.125, 0, 3), '0,125'); A.equal(C.fmt(10, 0, 3), '10'); A.equal(C.fmt(-0.001), '0,00'); });
test('margem sobre o preço de venda', () => { A.equal(C.precoDe(75, 25), 100); A.equal(C.margemDe(75, 100), 25); A.equal(C.precoDe(null, 25), null); A.equal(C.precoDe(10, 0), 10); });
test('trabalho soma componentes e avisa do que falta', () => { const m = { a: { id: 'a', nome: 'Fio', tipo: 'material', un: 'm', custo: 0.5 }, h: { id: 'h', nome: 'Hora', tipo: 'mao', un: 'h', custo: 12 } }; const t = { id: 't', tipo: 'trabalho', nome: 'Ponto', un: 'un', comps: [{ id: 'a', q: 10 }, { id: 'h', q: 0.5 }] };
  const l = C.linhaDe(t, m, 4, 20); A.equal(l.custo, 11); A.equal(l.preco, 13.75); A.equal(l.incompleto, false); const x = C.linha(l); A.equal(x.venda, 55); A.equal(x.horas, 2); A.equal(x.partes.mao, 24); m.a.custo = null; A.equal(C.linhaDe(t, m, 1, 20).incompleto, true); });
const o = (x) => ({ taxa: 23, caps: [{ nome: 'A', linhas: [{ tipo: 'material', q: 3, custo: 5, preco: 10.33 }, { tipo: 'mao', q: 1, custo: 10, preco: 20, iva: 6 }] }], ...x });
test('totais com duas taxas e desconto', () => { const t = C.totais(o({ desconto: 10 })); A.equal(t.bruto, 50.99); A.equal(t.desconto, 5.1); A.equal(t.liquido, 45.89); A.equal(C.r2(t.taxas.reduce((s, x) => s + x.base, 0)), 45.89); A.deepEqual(t.taxas, [{ taxa: 23, base: 27.89, iva: 6.41 }, { taxa: 6, base: 18, iva: 1.08 }]); A.equal(t.total, 53.38); A.equal(t.margem, 20.89); });
test('autoliquidação sem IVA', () => { const t = C.totais(o({ auto: true })); A.equal(t.iva, 0); A.equal(t.total, 50.99); A.match(C.problemas(o({ auto: true }), { tipo: 'Particular' }).avisos.join(), /particulares/); });
test('as bases somam sempre o líquido', () => { for (let i = 0; i < 3000; i++) { const R = () => Math.random(); const x = { taxa: 23, desconto: C.r2(R() * 30), caps: [1, 2, 3].map((k) => ({ nome: 'c' + k, linhas: [1, 2, 3].map(() => ({ q: C.r2(R() * 50), custo: C.r2(R() * 9), preco: C.r2(R() * 90), iva: [null, 6, 13][R() * 3 | 0] })) })) }; const t = C.totais(x); A.equal(C.r2(t.taxas.reduce((s, y) => s + y.base, 0)), t.liquido); A.equal(C.r2(C.obraDe(x, 'n', 'i', '').fases.reduce((s, f) => s + f.venda, 0)), t.liquido); } });
test('orçamento vazio não rebenta', () => { const t = C.totais({ caps: [] }); A.equal(t.total, 0); A.equal(t.margemPct, 0); A.equal(C.problemas({ caps: [] }, null).erros.length, 2); });
test('NIF, numeração, datas e CSV', () => { A.ok(C.nif('501964843')); A.ok(!C.nif('501964842')); A.ok(!C.nif('12')); A.equal(C.proximo([{ num: 'ORC 2026/009' }, { num: 'ORC 2025/050' }], 'ORC', 2026), 'ORC 2026/010'); A.equal(C.maisDias('2026-12-30', 30), '2027-01-29'); A.equal(C.data('2026-12-30'), '30/12/2026'); A.equal(C.csv([['a;b', 1.5, '=1+1', -2]]), '\ufeff"a;b";1,5;\'=1+1;-2'); });
test('catálogo coerente', () => { for (const i of Object.values(K.itens)) { A.ok(K.tipos[i.tipo] && K.unidades.includes(i.un), i.id); (i.comps || []).forEach((c) => A.ok(K.itens[c.id] && c.q > 0, i.id + c.id)); if (i.tipo === 'trabalho') A.ok(i.comps.length); } for (const i of Object.values(K.itens)) (i.kit || []).forEach((c) => A.ok(K.itens[c.id] && c.q > 0 && c.id !== i.id, i.id + c.id)); const g = K.grupos.flatMap((x) => x[1]); A.deepEqual([...g].sort(), Object.keys(K.ramos).sort()); A.equal(new Set(Object.values(K.ramos)).size, g.length); for (const k of g) A.ok(Object.values(K.itens).filter((i) => i.ramo === k).length >= 5, k); });

const K2 = require('../catalogo.js');
test('conjuntos: acessórios, medidas, quantidades e hábitos', () => {
  const m = K2.itens, cd = m['b-ele-cd'], k = C.kitDe(cd, m); A.deepEqual(k.map((x) => m[x.id].nome), ['Tampa de caixa de derivação', 'Parafuso para tampa de caixa de derivação', 'Ligador rápido de 3 condutores', 'Boquilha de 20 mm']);
  A.deepEqual(C.medidas(m['b-ele-b20'], m).map((x) => x.nome), ['Boquilha de 16 mm', 'Boquilha de 20 mm', 'Boquilha de 25 mm', 'Boquilha de 32 mm']); A.equal(C.qKit(0.25, 3, 'tubo'), 1); A.equal(C.qKit(4, 3, 'un'), 12); A.equal(C.qKit(1.4, 2.5, 'm'), 3.5);
  A.deepEqual(C.kitDe({ ...cd, kit: [] }, m), []); A.equal(C.kitDe({ ...cd, kit: undefined }, m).length, 4); // vazio de propósito é diferente de nunca mudado
  const cap = { linhas: [{ art: 'b-ele-cd', q: 2 }, { art: 'b-ele-b25', q: 8 }] }, f = C.faltaKit(cap, m, m); A.equal(f.length, 1); A.deepEqual(f[0].faltam.map((x) => x.id), ['b-ele-tcd', 'b-ele-pcd', 'b-ele-l3']); cap.linhas[0].semKit = true; A.equal(C.faltaKit(cap, m, m).length, 0);
  const o = (q) => ({ caps: [{ linhas: [{ art: 'a', q: 2 }, { art: 'z', q }] }] }); A.deepEqual(C.costuma('a', [o(2), o(4)], new Set()), []); A.deepEqual(C.costuma('a', [o(2), o(4), o(4)], new Set()), [{ id: 'z', q: 2, hab: 100 }]); A.deepEqual(C.costuma('a', [o(2), o(4), o(4)], new Set(['z'])), []);
});

// ---------- versão 4 ----------
const X4 = (global.CAT = K, require('../conjuntos.js'), K), F4 = (global.CALC = C, require('../contas.js'), C);
test('conjuntos em todas as áreas, sem erros e com medidas certas', () => {
  A.deepEqual(X4.errosConjuntos, []); for (const r in X4.ramos) { const n = Object.values(X4.itens).filter((a) => a.ramo === r && (a.kit || []).length).length; A.ok(n >= 8, r + ' ' + n); }
  for (const a of Object.values(X4.itens)) { A.ok(X4.unidades.includes(a.un), a.id); (a.kit || []).forEach((k) => A.ok(X4.itens[k.id] && k.q > 0 && k.id !== a.id, a.id + ' ' + k.id)); A.ok(!Object.values(X4.itens).some((b) => b.id < a.id && b.ramo === a.ramo && b.nome.toLowerCase() === a.nome.toLowerCase()), 'repetido ' + a.nome); }
});
test('área nova: escolhe o modelo pelo nome e as ligações ficam certas', () => {
  for (const [n, k] of [['Domótica', 'domotica'], ['Jardinagem', 'jardim'], ['Pintura decorativa', 'pin'], ['Energia solar', 'sol'], ['Taxidermia', 'geral']]) A.equal(X4.modeloArea(n).k, k, n);
  const ids = () => { let i = 0; return () => 'n' + i++; }; for (const m of [...Object.keys(X4.modelosArea).map((k) => ({ tipo: 'modelo', k })), ...Object.keys(X4.ramos).map((k) => ({ tipo: 'area', k }))]) { const r = X4.semear('x-a', 'a', ids(), m), s = new Set(r.artigos.map((a) => a.id)); A.equal(s.size, r.artigos.length); A.ok(r.n >= 3, m.k); r.artigos.forEach((a) => [...(a.kit || []), ...(a.comps || [])].forEach((z) => A.ok(s.has(z.id) && z.q > 0, m.k + a.nome))); }
});
test('capítulos opcionais, notas e medições', () => {
  const L = (preco, x) => ({ q: 1, preco, custo: preco / 2, ...x }), o = { taxa: 23, desconto: 10, titulo: 't', caps: [{ nome: 'A', linhas: [L(100), { nota: true, nome: 'n' }] }, { nome: 'B', opc: true, linhas: [L(50, { iva: 6 })] }] };
  let t = C.totais(o); A.equal(t.liquido, 90); A.equal(t.opc, 50); A.equal(t.caps.length, 2); A.equal(C.obraDe(o, 'n', 'i', 'h').fases.length, 1); A.deepEqual(C.problemas(o, {}).avisos, []);
  o.caps[1].aceite = true; t = C.totais(o); A.equal(t.liquido, 135); A.equal(t.opc, 0); A.deepEqual(t.taxas.map((x) => [x.taxa, x.iva]), [[23, 20.7], [6, 2.7]]); A.equal(C.obraDe(o, 'n', 'i', 'h').fases.length, 2);
  A.equal(C.medicao([{ n: 2, c: 3.5, a: 2.7 }, { n: -1, c: 0.9 }, { t: 'vazia' }]), 18); A.equal(C.medicao([{ n: null, c: 4, l: 2.5 }]), 10);
  const m = { a: { id: 'a', tipo: 'material', nome: 'a', un: 'un', custo: 8 } }; A.equal(C.hoje([{ linhas: [{ art: 'a', q: 2, custo: 1, margem: 20, preco: 1.25 }] }], m)[0].linhas[0].preco, 10);
});
test('notas de crédito: dívida, vendas, IVA, conta-corrente e custos gerais', () => {
  const c = { id: '1', tipo: 'receber', cliente: 'z', data: '2026-05-10', venc: '2026-06-10', valor: 1000, taxa: 23, iva: 230, total: 1230, pagamentos: [{ valor: 984, data: '2026-06-01' }], creditos: [{ valor: 200, iva: 46, total: 246, data: '2026-07-02', doc: 'NC' }] };
  A.equal(F4.conta(c, '2026-08-01').falta, 0); const f = F4.financas([c], 2026); A.equal(f.rec, 800); A.equal(f.meses[6].rec, -200); A.equal(F4.iva(F4.docs([c]))[0][4], 184); const k = F4.corrente([c], 'receber', 'z'); A.equal(k.saldo, 0); A.equal(k.fat, 984); A.equal(k.pago, 984);
  A.equal(F4.gerais([c, { tipo: 'pagar', cat: 'Outros', data: '2026-07-01', valor: 80 }, { tipo: 'pagar', cat: 'Outros', obra: 'b', data: '2026-07-01', valor: 80 }], '2026-08-01'), 10);
});
test('consumo da viatura: o primeiro abastecimento só marca o início', () => { const K = require('../contas.js'); A.equal(K.consumoEq([{ litros: 50, km: 1000 }]), null); const r = K.consumoEq([{ litros: 35, km: 1500 }, { litros: 50, km: 1000 }]); A.equal(r.d, 500); A.equal(Math.round(r.porUn * 1000) / 10, 7); });
test('valor sem IVA, taxa e valor com IVA batem ao cêntimo', () => {
  const K = require('../calc.js'); A.equal(K.comIva(100, 23), 123); A.equal(K.comIva(40, 6), 42.4); A.equal(K.comIva(40, 0), 40);
  // Há finais que nenhum valor com dois decimais atinge (1,00 € a 13%): o final escrito fica guardado e manda.
  for (const tx of [0, 6, 13, 23]) for (const f of [0.01, 1, 9.99, 61.5, 100, 812.34, 99999.99]) A.equal(K.comIvaDe({ valor: K.r2(K.unitDe(f, tx)), taxa: tx, valorF: f }), f, f + ' a ' + tx);
  const o = { valor: 81.3, taxa: 23, valorF: 100 }; A.equal(K.comIvaDe(o), 100); A.equal(K.ivaDe(o), 18.7); A.equal(K.comIvaDe({ valor: 81.3, taxa: 23, valorF: 150 }), 100);
});
