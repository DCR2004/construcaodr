// Regras do tempo de trabalho, custo por hora, férias, salários, pessoas em obra e cargos.
const t = require('node:test'), A = require('node:assert/strict'), C = require('../contas.js'), K = require('../permissoes.js');
const h = (data, inicio, fim, pausa = 0, tipo = 'Normal', x = {}) => { const m = (v) => +v.slice(0, 2) * 60 + +v.slice(3); let d = m(fim) - m(inicio); if (d <= 0) d += 1440; return { trab: 't', data, inicio, fim, pausa, tipo, h: (d - pausa) / 60, ...x }; };
const av = (hs, de = '2026-03-02', ate = '2026-03-08', o) => C.avisosHoras(hs, 't', de, ate, o).map((x) => x.k);
t('horários: pausa, limite do dia, descanso e semana', () => {
  A.deepEqual(av([h('2026-03-02', '08:00', '17:00', 60)]), []); A.deepEqual(av([h('2026-03-02', '08:00', '14:00')]), ['pausa']); A.deepEqual(av([h('2026-03-02', '08:00', '13:00'), h('2026-03-02', '13:00', '16:00')]), ['pausa']); A.deepEqual(av([h('2026-03-02', '08:00', '12:00'), h('2026-03-02', '13:00', '17:00')]), []);
  A.deepEqual(av([h('2026-03-02', '08:00', '18:00', 60)]), ['dia']); A.deepEqual(av([h('2026-03-02', '18:00', '21:00', 0, 'Suplementar')]), ['sup']); A.deepEqual(av([h('2026-03-02', '16:00', '23:00', 60), h('2026-03-03', '07:00', '11:00')]), ['descanso']);
  A.ok(av([2, 3, 4, 5, 6, 7].map((d) => h('2026-03-0' + d, '08:00', '17:00', 60))).includes('sem')); A.ok(av([2, 3, 4, 5, 6, 7, 8].map((d) => h('2026-03-0' + d, '08:00', '12:00'))).includes('semana')); A.deepEqual(av([{ trab: 't', data: '2026-03-02', h: 180, tipo: 'Suplementar' }], '2026-03-02', '2026-03-08').filter((k) => k === 'ano'), ['ano']);
});
t('trabalho suplementar: primeira hora, seguintes, descanso e acima de 100 h', () => {
  A.deepEqual(C.suplementar([h('2026-03-02', '18:00', '20:00', 0, 'Suplementar')]).map((x) => [x.h, x.pct]), [[1, 25], [1, 37.5]]); A.deepEqual(C.suplementar([h('2026-03-07', '08:00', '12:00', 0, 'Suplementar')]).map((x) => [x.h, x.pct]), [[4, 50]]);
  A.deepEqual(C.suplementar([{ data: '2026-01-10', tipo: 'Suplementar', h: 99 }, h('2026-03-02', '18:00', '21:00', 0, 'Suplementar')]).slice(1).map((x) => [x.h, x.pct]), [[1, 25], [2, 75]]); A.equal(C.valorHora(1040, 40), 6);
});
t('custo por hora, férias, exames e formação', () => {
  const r = C.custoHora({ salario: 1000, sub: 6, seguro: 2, ano: 2026 }); A.equal(r.base, 14000); A.equal(r.enc, 3325); A.equal(r.seg, 280); A.equal(r.al, 6 * r.dias); A.equal(r.hora, Math.round(r.anual / (r.dias * 8 - 40) * 100) / 100); A.ok(r.dias > 220 && r.dias < 235);
  A.equal(C.feriasDe({}, 2026), 22); A.equal(C.feriasDe({ admissao: '2026-09-01' }, 2026), 8); A.equal(C.feriasDe({ admissao: '2026-01-01' }, 2026), 20); A.equal(C.feriasDe({ admissao: '2026-09-15' }, 2026), 6); A.equal(C.feriasDe({ admissao: '2020-09-15', ferias: 25 }, 2026), 25); A.equal(C.feriasDe({ admissao: '2027-02-01' }, 2026), 0);
  A.equal(C.proxExame({ exame: '2026-01-10', nasc: '1990-01-01' }, '2026-02-01'), '2028-01-10'); A.equal(C.proxExame({ exame: '2026-01-10', nasc: '1970-01-01' }, '2026-02-01'), '2027-01-10'); A.equal(C.formacaoAno([{ data: '2026-02-01', min: 90, pres: ['t'] }, { data: '2025-02-01', min: 90, pres: ['t'] }], 't', 2026), 1.5);
});
t('resumo do mês para salários', () => {
  const f = C.folhaMes([h('2026-03-02', '08:00', '17:00', 60), h('2026-03-02', '17:00', '19:00', 0, 'Suplementar', { ok: true })], [{ trab: 't', tipo: 'Férias', estado: 'Aprovada', inicio: '2026-03-30', fim: '2026-04-03' }, { trab: 't', tipo: 'Falta', estado: 'Pedida', inicio: '2026-03-10', fim: '2026-03-10' }], { id: 't', salario: 1040 }, '2026-03');
  A.deepEqual([f.dias, f.normais, f.sup, f.pct, f.aus, f.val, f.porAprovar], [1, 8, 2, { 25: 1, 37.5: 1 }, { 'Férias': 2 }, 15.75, 1]);
});
t('comunicação prévia e desvio do plano', () => {
  A.equal(C.comunicaPrevia({ fases: [{ horas: 4001 * 1 }] }).precisa, false); A.equal(C.comunicaPrevia({ fases: [{ horas: 4100 }] }).precisa, true); A.equal(C.comunicaPrevia({ fases: [{ horas: 80 }], inicio: '2026-01-01', fim: '2026-03-01' }).precisa, false);
  const d = C.desvioPlano({ fim: '2026-03-20', base: { fim: '2026-03-10', fases: { a: { inicio: '2026-03-01', fim: '2026-03-05' } } }, fases: [{ k: 'a', nome: 'A', inicio: '2026-03-02', fim: '2026-03-08' }, { k: 'b', nome: 'B' }] }); A.deepEqual([d.fim, d.max, d.ls[0].d, d.ls[1].d], [10, 3, 3, null]);
});
t('cargos: o servidor recebe só o que o cargo pode fazer', () => {
  A.equal(new Set(K.CARGOS.map((c) => c.id)).size, K.CARGOS.length); const s = (id) => K.compilar(K.CARGOS.find((c) => c.id === id));
  const e = s('c-of-ele'), f = s('c-fin'), g = s('c-eele'); ['contas', 'orcamentos', 'compras'].forEach((k) => A.ok(!e.le.includes(k), k)); A.ok(e.propria.includes('horas') && e.propria.includes('ausencias') && e.mostra.length < f.mostra.length + 99);
  A.ok(f.le.includes('contas') && [...f.gere, ...f.regista].includes('contas')); A.ok(!f.gere.includes('obras') && !f.regista.includes('obras')); A.ok(g.gere.includes('obras') && g.aprova && !g.le.includes('bancos')); K.CARGOS.forEach((c) => { const x = K.compilar(c); [...x.gere, ...x.regista].forEach((k) => A.ok(x.le.includes(k), c.nome + ' escreve ' + k + ' sem ler')); A.ok(!x.gere.includes('cargos'), c.nome); });
});
