// ConstruçãoDR — cálculos da gestão (sem ecrã): horas, stock, compras, autos, custos de obra, planeamento e importação.
(function (raiz) {
  const C = typeof module !== 'undefined' ? require('./calc.js') : raiz.CALC, r2 = C.r2;
  const soma = (xs, f) => xs.reduce((t, x) => t + (f(x) || 0), 0);
  C.soma = soma;
  C.fk = (f, i) => f.k || 'f' + i; // chave de uma fase; as antigas não a têm guardada
  // Quantidade: número ou conta simples («2*(3,5+4)*2,6-1,8»). Só + - * / ( ).
  C.quant = (t) => {
    const n = C.num(t); if (n != null) return n;
    const s = String(t == null ? '' : t).replace(/\s/g, '').replace(/^=/, '').replace(/[xX×]/g, '*').replace(/,/g, '.');
    if (!s || !/^[\d.+\-*/()]+$/.test(s)) return null;
    let i = 0; const falha = () => { throw 0; };
    const fator = () => { if (s[i] === '-') { i++; return -fator(); } if (s[i] === '(') { i++; const v = expr(); if (s[i++] !== ')') falha(); return v; } const m = /^\d+(\.\d+)?|^\.\d+/.exec(s.slice(i)); if (!m) falha(); i += m[0].length; return Number(m[0]); };
    const termo = () => { let v = fator(); while (s[i] === '*' || s[i] === '/') { const o = s[i++], b = fator(); v = o === '*' ? v * b : v / b; } return v; };
    const expr = () => { let v = termo(); while (s[i] === '+' || s[i] === '-') { const o = s[i++], b = termo(); v = o === '+' ? v + b : v - b; } return v; };
    try { const v = expr(); return i === s.length && isFinite(v) ? Math.round(v * 1000) / 1000 : null; } catch (e) { return null; }
  };

  // ---------- datas ----------
  const D = (s) => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };
  C.dias = (a, b) => Math.round((Date.UTC(...ymd(b)) - Date.UTC(...ymd(a))) / 864e5);
  const ymd = (s) => { const [a, m, d] = s.split('-').map(Number); return [a, m - 1, d]; };
  C.segunda = (s) => C.maisDias(s, -((D(s).getDay() + 6) % 7));
  C.maisMeses = (s, n) => { const [a, m, d] = s.split('-').map(Number), u = new Date(a, m - 1 + n + 1, 0).getDate(); return C.dia(new Date(a, m - 1 + n, Math.min(d, u))); };
  const pascoa = (a) => { const g = a % 19, c = Math.floor(a / 100), h = (c - Math.floor(c / 4) - Math.floor((8 * c + 13) / 25) + 19 * g + 15) % 30, i = h - Math.floor(h / 28) * (1 - Math.floor(h / 28) * Math.floor(29 / (h + 1)) * Math.floor((21 - g) / 11)), j = (a + Math.floor(a / 4) + i + 2 - c + Math.floor(c / 4)) % 7, l = i - j, m = 3 + Math.floor((l + 40) / 44); return a + '-' + String(m).padStart(2, '0') + '-' + String(l + 28 - 31 * Math.floor(m / 4)).padStart(2, '0'); };
  C.feriados = (a) => { const p = pascoa(a); return { [a + '-01-01']: 'Ano Novo', [C.maisDias(p, -2)]: 'Sexta-Feira Santa', [p]: 'Páscoa', [a + '-04-25']: 'Dia da Liberdade', [a + '-05-01']: 'Dia do Trabalhador', [C.maisDias(p, 60)]: 'Corpo de Deus', [a + '-06-10']: 'Dia de Portugal', [a + '-08-15']: 'Assunção', [a + '-10-05']: 'Implantação da República', [a + '-11-01']: 'Todos os Santos', [a + '-12-01']: 'Restauração da Independência', [a + '-12-08']: 'Imaculada Conceição', [a + '-12-25']: 'Natal' }; };
  C.util = (s) => { const w = D(s).getDay(); return w > 0 && w < 6 && !C.feriados(+s.slice(0, 4))[s]; };
  const proxUtil = (s) => { while (!C.util(s)) s = C.maisDias(s, 1); return s; };
  // Planeia as fases pelas horas previstas, em dias úteis. Cada fase começa depois da sua precedente (ou da anterior).
  C.planear = (fases, inicio, pessoas, hDia) => {
    const fim = {}; let ant = null;
    return fases.map((f, i) => {
      const k = C.fk(f, i), dep = f.dep && fim[f.dep] ? fim[f.dep] : f.dep === '-' ? null : ant;
      let a = proxUtil(dep ? C.maisDias(dep, 1) : inicio), b = a;
      for (let n = Math.max(1, Math.ceil((f.horas || 0) / (Math.max(pessoas, 1) * (hDia || 8)) - 1e-9)); n > 1; n--) b = proxUtil(C.maisDias(b, 1));
      fim[k] = b; ant = b; return { ...f, inicio: a, fim: b };
    });
  };
  C.conflitos = (fases) => { const m = {}; fases.forEach((f, i) => { m[C.fk(f, i)] = f; }); return fases.filter((f) => { const d = m[f.dep]; return d && d.fim && f.inicio && f.inicio <= d.fim; }); };

  // ---------- horas ----------
  const min = (t) => { const m = /^(\d\d):(\d\d)$/.exec(t || ''); return m ? m[1] * 60 + +m[2] : null; };
  C.horasDe = (a, b, pausa) => { const x = min(a), y = min(b); if (x == null || y == null) return null; const d = (y <= x ? y + 1440 : y) - x - (pausa || 0); return d > 0 ? Math.round(d / 60 * 100) / 100 : null; };
  C.sobrepoe = (h, outras) => { const f = (o) => { const a = min(o.inicio); let b = min(o.fim); if (a == null || b == null) return null; if (b <= a) b += 1440; return [a, b]; }, x = f(h); return x ? outras.find((o) => { const y = f(o); return y && x[0] < y[1] && y[0] < x[1]; }) || null : null; };
  C.hm = (h) => { const t = Math.round((h || 0) * 60); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
  C.custoHoras = (h) => r2((h.h || 0) * (h.custoH || 0) * (1 + (h.acr || 0) / 100));
  // Mapa mensal: um registo por dia com início, fim, intervalos e total, e o total de cada semana.
  C.mapaMes = (horas, mes) => {
    const n = new Date(+mes.slice(0, 4), +mes.slice(5, 7), 0).getDate(), dias = [], sem = {};
    for (let i = 1; i <= n; i++) { const d = mes + '-' + String(i).padStart(2, '0'), hs = horas.filter((h) => h.data === d).sort((a, b) => (a.inicio || '').localeCompare(b.inicio || '')), t = soma(hs, (h) => h.h), s = C.segunda(d); sem[s] = (sem[s] || 0) + t; dias.push({ d, hs, total: Math.round(t * 100) / 100, sup: soma(hs.filter((h) => h.tipo === 'Suplementar'), (h) => h.h), semana: s }); }
    return { dias, semanas: Object.entries(sem).map(([s, h]) => ({ s, h: Math.round(h * 100) / 100 })), total: Math.round(soma(dias, (x) => x.total) * 100) / 100, sup: soma(dias, (x) => x.sup) };
  };

  // ---------- regras do tempo de trabalho ----------
  // Limites do Código do Trabalho (artigos 203.º, 213.º, 214.º, 228.º e 232.º). O contrato coletivo pode ter outros: por isso são avisos e não travam nada.
  C.avisosHoras = (horas, trab, de, ate, { hDia = 8, hSem = 40, supAno = 175 } = {}) => {
    const hs = horas.filter((h) => h.trab === trab && h.h && !h.aberto), dia = {}, out = [], av = (d, k, t, g = 'w') => { if (d >= de && d <= ate) out.push({ trab, d, k, t, g }); }, hm = C.hm, fimM = (h) => { const a = min(h.inicio), b = min(h.fim); return b <= a ? b + 1440 : b; };
    hs.forEach((h) => (dia[h.data] = dia[h.data] || []).push(h)); const ds = Object.keys(dia).sort(), sem = {}; let ant = null, seguidos = 0, uDia = '';
    ds.forEach((d) => {
      const xs = dia[d].filter((h) => min(h.inicio) != null && min(h.fim) != null).sort((a, b) => a.inicio.localeCompare(b.inicio)), n = soma(dia[d].filter((h) => h.tipo !== 'Suplementar'), (h) => h.h), s = soma(dia[d].filter((h) => h.tipo === 'Suplementar'), (h) => h.h); let c = 0, u = null;
      let pior = 0; xs.forEach((h) => { const t = fimM(h) - min(h.inicio); if (h.pausa) { if (t - h.pausa > 600) pior = Math.max(pior, t - h.pausa); c = 0; } else { c = u != null && min(h.inicio) - u < 15 ? c + t : t; pior = Math.max(pior, c > 300 ? c : 0); } u = fimM(h); });
      if (pior) av(d, 'pausa', hm(pior / 60) + ' h sem descanso registado (máximo 5 h seguidas)'); if (n > hDia + 0.01) av(d, 'dia', hm(n) + ' h normais, acima das ' + hm(hDia) + ' h do horário'); if (C.util(d) && s > 2.01) av(d, 'sup', hm(s) + ' h suplementares no mesmo dia (máximo 2 h)');
      if (xs.length) { const i = min(xs[0].inicio); if (ant && C.maisDias(ant.d, 1) === d) { const r = i + 1440 - ant.f; if (r < 660) av(d, 'descanso', 'Só ' + hm(r / 60) + ' h entre dois dias de trabalho (mínimo 11 h)'); } ant = { d, f: fimM(xs[xs.length - 1]) }; } else ant = null;
      const sg = C.segunda(d); sem[sg] = (sem[sg] || 0) + n; seguidos = uDia && C.maisDias(uDia, 1) === d ? seguidos + 1 : 1; uDia = d; if (seguidos === 7) av(d, 'semana', 'Sete dias seguidos sem descanso semanal');
    });
    Object.entries(sem).forEach(([s, t]) => { if (t > hSem + 0.01) { const d = C.maisDias(s, 6); av(d > ate && s <= ate ? ate : d, 'sem', hm(t) + ' h normais na semana de ' + C.data(s) + ' (máximo ' + hm(hSem) + ' h)'); } });
    const a = ate.slice(0, 4), t = soma(hs.filter((h) => h.tipo === 'Suplementar' && h.data.slice(0, 4) === a && h.data <= ate), (h) => h.h); if (t > supAno) av(ate, 'ano', hm(t) + ' h suplementares este ano (limite ' + supAno + ' h)', 'e'); else if (t >= supAno * 0.8) av(ate, 'ano', hm(t) + ' h suplementares este ano, perto do limite de ' + supAno + ' h');
    return out.sort((x, y) => x.d.localeCompare(y.d));
  };
  // Acréscimos do trabalho suplementar (artigo 268.º): até 100 h por ano, 25% na primeira hora, 37,5% nas seguintes e 50% em descanso ou feriado; acima de 100 h, 50%, 75% e 100%.
  C.suplementar = (horas) => { const out = []; let ac = 0, d = '', nd = 0; horas.filter((h) => h.tipo === 'Suplementar' && h.h).sort((a, b) => (a.data + (a.inicio || '')).localeCompare(b.data + (b.inicio || ''))).forEach((h) => { if (h.data !== d) { if (h.data.slice(0, 4) !== d.slice(0, 4)) ac = 0; d = h.data; nd = 0; } let r = h.h; const ut = C.util(h.data); while (r > 1e-9) { const q = Math.min(r, ac < 100 ? 100 - ac : Infinity, ut && nd < 1 ? 1 - nd : Infinity), m = ac >= 100 - 1e-9; out.push({ data: h.data, h: q, pct: ut ? (nd < 1 - 1e-9 ? (m ? 50 : 25) : m ? 75 : 37.5) : m ? 100 : 50, desc: !ut }); r -= q; ac += q; nd += q; } }); return out; };
  C.valorHora = (salario, hSem) => (salario > 0 ? r2(salario * 12 / (52 * (hSem || 40))) : null); // artigo 271.º
  // Quanto custa à empresa cada hora trabalhada: o custo do ano a dividir pelas horas em que a pessoa está mesmo a trabalhar.
  C.custoHora = ({ salario, meses = 14, sub = 0, tsu = 23.75, seguro = 0, outros = 0, hDia = 8, ferias = 22, formacao = 40, faltas = 0, ano = 2026 }) => {
    let ut = 0; for (let d = ano + '-01-01'; d.slice(0, 4) === String(ano); d = C.maisDias(d, 1)) if (C.util(d)) ut++; const dias = Math.max(0, ut - ferias - faltas), base = r2(salario * meses), enc = r2(base * tsu / 100), seg = r2(base * seguro / 100), al = r2(sub * dias), anual = r2(base + enc + seg + al + outros), horas = Math.max(0, dias * hDia - formacao); return { base, enc, seg, al, outros, anual, dias, horas, hora: horas ? r2(anual / horas) : null };
  };
  // Direito a férias: 22 dias; no ano de admissão, dois por cada mês completo, até 20 (artigos 238.º e 239.º).
  C.feriasDe = (t, ano) => { const f = t.ferias == null ? 22 : t.ferias; if (!t.admissao || t.admissao.slice(0, 4) > String(ano)) return t.admissao ? 0 : f; if (t.admissao.slice(0, 4) !== String(ano)) return f; let n = 0; while (n < 12 && C.maisDias(C.maisMeses(t.admissao, n + 1), -1) <= ano + '-12-31') n++; return Math.min(20, f, n * 2); };
  C.idade = (nasc, h) => (nasc ? +h.slice(0, 4) - +nasc.slice(0, 4) - (h.slice(5) < nasc.slice(5) ? 1 : 0) : null);
  // Exame de saúde: todos os anos para menores e maiores de 50; de dois em dois anos para os outros (Lei 102/2009, artigo 108.º).
  C.proxExame = (t, h) => { if (!t.exame) return ''; const i = C.idade(t.nasc, h); return C.maisMeses(t.exame, i != null && (i < 18 || i > 50) ? 12 : 24); };
  C.formacaoAno = (fs, trab, ano) => Math.round(soma(fs.filter((f) => (f.pres || []).includes(trab) && String(f.data).slice(0, 4) === String(ano)), (f) => f.min || 0) / 6) / 10;
  // Resumo do mês de uma pessoa, para quem processa os salários.
  C.folhaMes = (horas, ausencias, t, mes) => {
    const meu = horas.filter((h) => h.trab === t.id && h.h), hs = meu.filter((h) => h.data.slice(0, 7) === mes), ini = mes + '-01', fimM = C.maisDias(C.maisMeses(ini, 1), -1), sup = C.suplementar(meu.filter((h) => h.data.slice(0, 4) === mes.slice(0, 4))).filter((x) => x.data.slice(0, 7) === mes), pct = {}, aus = {}; sup.forEach((x) => { pct[x.pct] = Math.round(((pct[x.pct] || 0) + x.h) * 100) / 100; });
    ausencias.filter((a) => a.trab === t.id && a.estado === 'Aprovada' && a.inicio <= fimM && a.fim >= ini).forEach((a) => { let n = 0; for (let d = a.inicio < ini ? ini : a.inicio; d <= a.fim && d <= fimM; d = C.maisDias(d, 1)) if (C.util(d)) n++; aus[a.tipo] = (aus[a.tipo] || 0) + n; });
    const vh = C.valorHora(t.salario, (t.hDia || 8) * 5), val = vh == null ? null : r2(soma(sup, (x) => x.h * vh * (1 + x.pct / 100))); return { dias: new Set(hs.map((h) => h.data)).size, normais: Math.round(soma(hs.filter((h) => h.tipo !== 'Suplementar'), (h) => h.h) * 100) / 100, sup: Math.round(soma(sup, (x) => x.h) * 100) / 100, pct, aus, val, porAprovar: hs.filter((h) => !h.ok).length };
  };

  // ---------- pessoas em obra ----------
  // Comunicação prévia à ACT (DL 273/2003, artigo 15.º): mais de 30 dias com mais de 20 pessoas ao mesmo tempo, ou mais de 500 dias de trabalho somados.
  C.comunicaPrevia = (b) => { const h = soma(b.fases || [], (f) => f.horas || 0), dh = Math.round(h / 8), d = b.inicio && b.fim ? C.dias(b.inicio, b.fim) + 1 : null, ut = d ? Math.max(1, Math.round(d * 5 / 7)) : null, p = ut ? dh / ut : null; return { diasHomem: dh, dias: d, pessoas: p && Math.ceil(p), precisa: dh > 500 || (d > 30 && p > 20) }; };
  C.desvioPlano = (b) => { const o = (b.base || {}).fases || {}, ls = (b.fases || []).map((f, i) => { const k = C.fk(f, i), x = o[k] || {}; return { k, nome: f.nome, a: x.inicio || '', z: x.fim || '', ini: f.inicio || '', fim: f.fim || '', d: x.fim && f.fim ? C.dias(x.fim, f.fim) : null }; }); return { ls, fim: b.base && b.base.fim && b.fim ? C.dias(b.base.fim, b.fim) : null, max: ls.reduce((m, l) => (l.d != null && l.d > m ? l.d : m), 0) }; };

  // ---------- stock ----------
  // Tipos: entrada (→ local), saida (local → obra), devolucao (obra → local), transf (local → local), acerto (± no local), direta (fornecedor → obra).
  C.stock = (movs) => {
    const m = {}; const de = (a) => (m[a] = m[a] || { locais: {}, total: 0, medio: null, ultimo: null });
    [...movs].sort((a, b) => (a.data + (a.hora || '')).localeCompare(b.data + (b.hora || ''))).forEach((x) => {
      const s = de(x.art), q = x.q || 0, L = (l, v) => { s.locais[l || ''] = Math.round(((s.locais[l || ''] || 0) + v) * 1000) / 1000; };
      if (x.tipo === 'entrada' || x.tipo === 'devolucao') { if (x.custo != null) { s.medio = s.total > 0 && s.medio != null ? (s.total * s.medio + q * x.custo) / (s.total + q) : x.custo; if (x.tipo === 'entrada') s.ultimo = x.custo; } L(x.para, q); s.total += q; }
      if (x.tipo === 'saida') { L(x.de, -q); s.total -= q; } if (x.tipo === 'transf') { L(x.de, -q); L(x.para, q); } if (x.tipo === 'acerto') { L(x.para, q); s.total += q; }
      s.total = Math.round(s.total * 1000) / 1000;
    });
    return m;
  };
  C.consumo = (movs, obra) => { const m = {}; movs.filter((x) => x.obra === obra).forEach((x) => { const v = x.tipo === 'saida' || x.tipo === 'direta' ? 1 : x.tipo === 'devolucao' ? -1 : 0; if (!v) return; const c = (m[x.art] = m[x.art] || { q: 0, custo: 0 }); c.q = Math.round((c.q + v * x.q) * 1000) / 1000; c.custo += v * x.q * (x.custo || 0); }); return m; };
  // Materiais que um orçamento pede, abrindo cada trabalho nos seus componentes.
  C.materiais = (orc, mapa) => { const m = {}, livres = []; ((orc && orc.caps) || []).filter(C.dentro).forEach((c) => c.linhas.filter((l) => !l.nota).forEach((l) => { const a = l.art && mapa[l.art]; const j = (x, q) => { if (x && x.tipo === 'material') m[x.id] = Math.round(((m[x.id] || 0) + q) * 1000) / 1000; }; if (!a) { livres.push(l.nome); return; } if (a.tipo === 'trabalho') (a.comps || []).forEach((k) => j(mapa[k.id], k.q * (l.q || 0))); else j(a, l.q || 0); })); return { m, livres }; };
  C.pendente = (compras) => { const m = {}; compras.filter((c) => ['encomendada', 'parcial'].includes(c.estado)).forEach((c) => c.linhas.forEach((l) => { const f = (l.q || 0) - (l.rec || 0); if (l.art && f > 0) m[l.art] = (m[l.art] || 0) + f; })); return m; };
  // O que falta comprar para as obras dadas: previsto − consumido − stock − já encomendado (o stock é partilhado).
  C.faltas = (obras, orcs, mapa, movs, compras) => {
    const st = C.stock(movs), enc = C.pendente(compras), m = {};
    obras.forEach((b) => { const prev = C.materiais(orcs[b.orc], mapa).m, con = C.consumo(movs, b.id); for (const a in prev) { const x = (m[a] = m[a] || { prev: 0, con: 0, porFazer: 0, obras: [] }); const c = con[a] ? con[a].q : 0; x.prev += prev[a]; x.con += c; x.porFazer += Math.max(0, prev[a] - c); x.obras.push(b.id); } });
    for (const a in m) { const x = m[a]; x.stock = Math.max(0, st[a] ? st[a].total : 0); x.enc = enc[a] || 0; x.falta = Math.max(0, Math.round((x.porFazer - x.stock - x.enc) * 1000) / 1000); }
    return m;
  };

  // ---------- compras ----------
  C.compra = (c) => r2(soma(c.linhas || [], (l) => r2((l.q || 0) * (l.preco || 0))));
  C.estadoCompra = (c) => { const ls = c.linhas || []; if (!ls.some((l) => (l.rec || 0) > 0)) return 'encomendada'; return ls.every((l) => (l.rec || 0) >= (l.q || 0) - 1e-9) ? 'recebida' : 'parcial'; };
  C.consulta = (c) => { const tot = {}, melhor = c.linhas.map((l, i) => { let b = null; c.forns.forEach((f) => { const p = ((c.precos || {})[f] || [])[i]; if (p != null && (b == null || p < c.precos[b][i])) b = f; }); return b; }); c.forns.forEach((f) => { const p = (c.precos || {})[f] || [], falta = c.linhas.filter((l, i) => p[i] == null).length; tot[f] = { total: r2(soma(c.linhas, (l) => r2((l.q || 0) * (p[c.linhas.indexOf(l)] || 0)))), falta }; }); const cp = c.forns.filter((f) => !tot[f].falta && c.linhas.length); return { tot, melhor, vence: cp.length ? cp.reduce((a, b) => (tot[b].total < tot[a].total ? b : a)) : null }; };

  // ---------- contas ----------
  // Notas de crédito: descontam no que falta pagar e, na data de cada uma, nas vendas (ou compras) e no IVA. Não são dinheiro que entra ou sai.
  C.creditado = (c) => r2(soma(c.creditos || [], (n) => n.total));
  C.docs = (contas) => contas.flatMap((c) => ((c.creditos || []).length ? [c, ...c.creditos.map((n) => ({ ...c, data: n.data, doc: n.doc, valor: -n.valor, iva: -n.iva, total: -n.total, ret: 0, pagamentos: [], creditos: undefined, credito: c.id }))] : [c]));
  C.conta = (c, hoje) => { const pago = r2(soma(c.pagamentos || [], (p) => p.valor)), falta = r2((c.total || 0) - pago - C.creditado(c)); return { pago, falta, estado: falta <= 0 ? 'paga' : c.venc && c.venc < hoje ? 'vencida' : pago ? 'parcial' : 'aberta' }; };
  C.previsao = (contas, hoje, saldo, semanas) => { const s0 = C.segunda(hoje), out = []; for (let i = 0; i < semanas; i++) out.push({ s: C.maisDias(s0, i * 7), ent: 0, sai: 0 }); contas.forEach((c) => { const x = C.conta(c, hoje); if (x.falta <= 0) return; const v = !c.venc || c.venc < hoje ? hoje : c.venc, i = Math.floor(C.dias(s0, v) / 7); if (i < semanas) out[i][c.tipo === 'receber' ? 'ent' : 'sai'] += x.falta; }); let t = saldo || 0; out.forEach((o) => { t = r2(t + o.ent - o.sai); o.saldo = t; }); return out; };

  // ---------- parte financeira ----------
  C.DIRETOS = ['Material direto', 'Subempreitada', 'Aluguer de equipamento', 'Resíduos'];
  // Vendas e custos do ano, sem IVA, pela data do documento. A libertação de uma retenção já foi venda no auto: não conta outra vez.
  C.financas = (contas, ano) => { const ms = Array.from({ length: 12 }, () => ({ rec: 0, dir: 0, ind: 0 })), cats = {}; C.docs(contas).forEach((c) => { if (+String(c.data).slice(0, 4) !== ano || c.retencao) return; const m = ms[+c.data.slice(5, 7) - 1], v = c.valor || 0; if (!m) return; if (c.tipo === 'receber') m.rec += v; else { const k = c.cat || 'Outros'; m[C.DIRETOS.includes(k) ? 'dir' : 'ind'] += v; cats[k] = r2((cats[k] || 0) + v); } }); ms.forEach((m) => { m.rec = r2(m.rec); m.dir = r2(m.dir); m.ind = r2(m.ind); m.res = r2(m.rec - m.dir - m.ind); }); const s = (k) => r2(soma(ms, (m) => m[k])); return { meses: ms, cats, rec: s('rec'), dir: s('dir'), ind: s('ind'), res: s('res') }; };
  // Prazo médio, em dias: o que está em aberto a dividir pelo faturado nos últimos 90 dias.
  C.prazos = (contas, hoje) => { const de = C.maisDias(hoje, -90), f = (t) => { const xs = contas.filter((c) => c.tipo === t && c.data <= hoje), b = soma(xs.filter((c) => c.data > de), (c) => c.total), a = soma(xs, (c) => Math.max(0, C.conta(c, hoje).falta)); return b > 0 ? a / b * 90 : null; }; return { receber: f('receber'), pagar: f('pagar') }; };
  // Escalões: por vencer, 1 a 30, 31 a 60, 61 a 90, 91 a 120 e mais de 120 dias.
  C.antiguidade = (contas, tipo, hoje) => { const m = {}, tot = [0, 0, 0, 0, 0, 0]; contas.forEach((c) => { if (c.tipo !== tipo) return; const f = C.conta(c, hoje).falta; if (f <= 0) return; const id = (tipo === 'receber' ? c.cliente : c.forn) || '', x = (m[id] = m[id] || { id, b: [0, 0, 0, 0, 0, 0], total: 0 }), n = c.venc ? C.dias(c.venc, hoje) : 0, i = n <= 0 ? 0 : Math.min(5, Math.ceil(n / 30)); x.b[i] = r2(x.b[i] + f); x.total = r2(x.total + f); tot[i] = r2(tot[i] + f); }); return { ls: Object.values(m).sort((a, b) => b.total - a.total), tot, total: r2(soma(tot, (v) => v)) }; };
  C.corrente = (contas, tipo, id) => { const ls = []; contas.filter((c) => c.tipo === tipo && (tipo === 'receber' ? c.cliente : c.forn) === id).forEach((c) => { ls.push({ d: c.data, t: [c.doc, c.titulo].filter(Boolean).join(' · '), deb: c.total || 0, o: 0 }); (c.creditos || []).forEach((n) => ls.push({ d: n.data, t: 'Nota de crédito ' + [n.doc, n.motivo].filter(Boolean).join(' · '), cre: n.total, nc: 1, o: 1 })); (c.pagamentos || []).forEach((p) => ls.push({ d: p.data, t: (p.valor < 0 ? 'Devolução' : tipo === 'receber' ? 'Recebimento' : 'Pagamento') + ' de ' + (c.doc || c.titulo) + (p.meio ? ', ' + p.meio.toLowerCase() : ''), cre: p.valor, o: 1 })); }); let s = 0; ls.sort((a, b) => a.d.localeCompare(b.d) || a.o - b.o).forEach((l) => { s = r2(s + (l.deb || 0) - (l.cre || 0)); l.s = s; }); return { ls, fat: r2(soma(ls, (l) => (l.nc ? -l.cre : l.deb))), pago: r2(soma(ls, (l) => (l.nc ? 0 : l.cre))), saldo: s }; };
  C.iva = (contas) => { const m = {}; contas.forEach((c) => { const k = (c.tipo === 'receber' ? '1' : '2') + '|' + String(c.taxa || 0).padStart(6, '0'), x = (m[k] = m[k] || [c.tipo === 'receber' ? 'Liquidado' : 'Suportado', c.taxa || 0, 0, 0, 0]); x[2]++; x[3] = r2(x[3] + (c.valor || 0)); x[4] = r2(x[4] + (c.iva || 0)); }); const ls = Object.keys(m).sort().map((k) => m[k]), s = (t, i) => r2(soma(ls.filter((l) => l[0] === t), (l) => l[i])); return ls.length ? [...ls, ['Liquidado menos suportado', '', '', '', r2(s('Liquidado', 4) - s('Suportado', 4))]] : []; };
  C.parteAno = (ano, hoje) => { const a = +hoje.slice(0, 4); return a > ano ? 1 : a < ano ? 0 : (C.dias(ano + '-01-01', hoje) + 1) / (C.dias(ano + '-01-01', ano + '-12-31') + 1); };
  // Despesas fixas: os vencimentos são contados a partir do primeiro, para o dia 31 não se perder em fevereiro.
  C.vencFixas = (o, de, ate) => { const out = []; if (!o.inicio || o.parada) return out; const n = +o.cada || 1; for (let i = 0; i < 1200; i++) { const d = C.maisMeses(o.inicio, i * n); if (d > ate || (o.fim && d > o.fim)) break; if (d >= de) out.push(d); } return out; };
  C.proxFixa = (o, hoje) => C.vencFixas(o, hoje, C.maisMeses(hoje > o.inicio ? hoje : o.inicio, 13))[0] || '';
  // Custos gerais: que parte das vendas dos últimos 12 meses foi para despesas que não são de nenhuma obra.
  C.gerais = (contas, hoje) => { const de = C.maisDias(hoje, -365), xs = C.docs(contas).filter((c) => c.data > de && c.data <= hoje && !c.retencao), v = soma(xs.filter((c) => c.tipo === 'receber'), (c) => c.valor), g = soma(xs.filter((c) => c.tipo === 'pagar' && !c.obra && !C.DIRETOS.includes(c.cat || 'Outros')), (c) => c.valor); return v > 0 && g > 0 ? Math.round(g / v * 1000) / 10 : null; };
  // Plano de pagamentos: o último fica com os cêntimos que sobram.
  C.parcelas = (o) => { const ps = o.parcelas || []; if (!ps.length) return []; const t = C.totais(o), iv = r2(t.total - t.liquido); let v0 = 0, i0 = 0; return ps.map((p, i) => { const u = i === ps.length - 1, v = u ? r2(t.liquido - v0) : r2(t.liquido * p.p / 100), iva = u ? r2(iv - i0) : r2(iv * p.p / 100); v0 = r2(v0 + v); i0 = r2(i0 + iva); return { ...p, valor: v, iva, total: r2(v + iva) }; }); };
  // Extrato do banco em CSV: procura a linha de títulos e aceita uma coluna de valor ou duas, de débito e crédito.
  C.lerExtrato = (rows) => {
    const nr = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(), dt = (s) => { let m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/.exec(s); if (m) m = [0, m[3], m[2], m[1]]; else m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(s); if (!m) return ''; const d = m[1] + '-' + m[2].padStart(2, '0') + '-' + m[3].padStart(2, '0'); return +m[2] >= 1 && +m[2] <= 12 && +m[3] >= 1 && +m[3] <= 31 ? d : ''; };
    const num = (s) => { let t = String(s || '').replace(/eur|€|\s|\u00a0/gi, '').replace(/^\+/, '').replace(/−/g, '-'); if (/^-?[\d,]+\.\d{2}$/.test(t)) t = t.replace(/,/g, '').replace('.', ','); return t ? C.num(t) : null; };
    let h = -1, c = {}; rows.some((r, i) => { const n = r.map(nr), ac = (re) => n.findIndex((x) => re.test(x)), d = ac(/^data.*mov|^data$|^data (da )?oper/), d2 = ac(/^data/), v = ac(/^(valor|montante|importancia|movimento)( \(?eur\)?| em eur)?$|^valor do mov|^montante/), de = ac(/^debito/), cr = ac(/^credito/); if (d2 < 0 || (v < 0 && (de < 0 || cr < 0))) return false; h = i; c = { d: d >= 0 ? d : d2, v, de, cr, t: ac(/descri|descritivo|detalhe|historico|movimento$/), s: ac(/^saldo/) }; return true; });
    if (h < 0) return { ls: [], erro: 'Não encontrei as colunas da data e do valor. Confirme que é o CSV dos movimentos da conta.' };
    const ls = [], vez = {}; let mau = 0; rows.slice(h + 1).forEach((r, n) => { const data = dt(r[c.d] || ''), v = c.v >= 0 ? num(r[c.v]) : (Math.abs(num(r[c.cr]) || 0) - Math.abs(num(r[c.de]) || 0)) || null; if (!data || v == null || !v) { if (r.filter(Boolean).length > 2) mau++; return; } const desc = (c.t >= 0 && r[c.t]) || 'Movimento', saldo = c.s >= 0 ? num(r[c.s]) : null, b = [data, nr(desc), v, saldo].join('|'), k = (vez[b] = (vez[b] || 0) + 1); let x = 5381, y = 52711; for (const ch of b + '|' + k) { x = (Math.imul(x, 33) ^ ch.charCodeAt(0)) >>> 0; y = (Math.imul(y, 31) + ch.charCodeAt(0)) >>> 0; } ls.push({ id: 'x-' + x.toString(36) + y.toString(36), data, desc: desc.replace(/\s+/g, ' ').slice(0, 160), valor: v, saldo, n }); });
    // O ficheiro pode vir do mais antigo para o mais recente ou ao contrário: n cresce sempre com o tempo.
    const u = ls[ls.length - 1], desc = ls.length > 1 && (ls[0].data > u.data || ls[0].data === u.data && ls[0].saldo != null && Math.abs(r2(ls[1].saldo + ls[0].valor) - ls[0].saldo) < 0.005); if (desc) ls.forEach((l) => { l.n = -l.n; });
    return { ls, mau };
  };
  // Contas que podem corresponder a um movimento, da mais provável para a menos.
  C.casar = (l, contas, nome, norm, mais) => {
    const v = Math.abs(l.valor), t = l.valor > 0 ? 'receber' : 'pagar', ds = norm(l.desc), pal = (n) => norm(n).split(/[^a-z0-9]+/).filter((x) => x.length > 3 && !['lda', 'unipessoal', 'limitada', 'sociedade', 'construcoes', 'servicos'].includes(x)), out = [];
    contas.filter((c) => c.tipo === t).forEach((c) => {
      const no = pal(nome(c)), nn = no.length && no.some((x) => ds.includes(x)) ? 25 : 0, dd = String(c.doc || '').replace(/\D/g, ''), dc = dd.length >= 3 && l.desc.replace(/\D/g, '').includes(dd) ? 30 : 0;
      const i = (c.pagamentos || []).findIndex((p) => !p.ext && Math.abs(p.valor - v) < 0.005 && Math.abs(C.dias(p.data, l.data)) <= 7); if (i >= 0) { out.push({ c, i, ja: true, pts: 90 - Math.abs(C.dias(c.pagamentos[i].data, l.data)) + nn }); return; }
      const f = C.conta(c, l.data).falta; if (f < v - 0.005) return; const ig = Math.abs(f - v) < 0.005, pz = c.venc && Math.abs(C.dias(c.venc, l.data)) <= 15 ? 10 : 0, pts = (ig ? 60 : 0) + nn + dc + pz; if (mais || ig || nn && dc) out.push({ c, falta: f, pts });
    });
    return out.sort((a, b) => b.pts - a.pts);
  };

  // ---------- obra ----------
  C.extrasDe = (extras, obra) => extras.filter((x) => x.obra === obra && x.estado === 'Aprovado').map((x) => ({ ...x, v: (x.tipo === 'Trabalho a menos' ? -1 : 1) * (x.venda || 0), c: (x.tipo === 'Trabalho a menos' ? -1 : 1) * (x.custo || 0) }));
  C.itensAuto = (b, extras) => [...((b || {}).fases || []).map((f, i) => ({ k: C.fk(f, i), nome: f.nome, valor: f.venda })), ...C.extrasDe(extras, (b || {}).id).map((x) => ({ k: 'x' + x.id, nome: x.num + ' · ' + x.titulo, valor: x.v }))];
  // Auto de medição: a percentagem é acumulada; o valor do auto é o acumulado menos o que já foi medido.
  C.auto = (auto, itens, anteriores) => {
    const pa = Object.assign({}, ...[...anteriores].filter((a) => a.obra === auto.obra && a.n < auto.n).sort((a, b) => a.n - b.n).map((a) => a.pct || {}));
    const ls = itens.map((i) => { const p0 = pa[i.k] || 0, p1 = auto.pct && auto.pct[i.k] != null ? auto.pct[i.k] : p0, a0 = r2(i.valor * p0 / 100), a1 = r2(i.valor * p1 / 100); return { ...i, p0, p1, acum: a1, valor0: a0, agora: r2(a1 - a0) }; });
    const bruto = r2(soma(ls, (l) => l.agora)), ret = r2(bruto * (auto.ret || 0) / 100), iva = auto.auto ? 0 : r2(bruto * (auto.taxa || 0) / 100);
    return { ls, bruto, ret, ded: auto.ded || 0, iva, total: r2(bruto + iva - ret - (auto.ded || 0)), acum: r2(soma(ls, (l) => l.acum)), contrato: r2(soma(itens, (i) => i.valor)) };
  };
  // ---------- conta final e faturas ----------
  C.maisUteis = (s, n) => { let d = s; while (n > 0) { d = C.maisDias(d, 1); if (C.util(d)) n--; } return d; };
  // O que se gastou na obra, por linhas que se podem mostrar ao cliente: material, mão de obra por função, máquinas e outras despesas.
  // «n» dá os nomes: {art(id) -> {nome, un}, funcao(id), equip(id)}. O custo de cada linha é o total, sem IVA.
  C.gastosObra = (b, x, n) => {
    const do_ = (xs) => (xs || []).filter((i) => i.obra === b.id), ls = [], por = (xs, k, v) => { const m = {}; xs.forEach((i) => { const a = k(i); m[a] = m[a] || { q: 0, c: 0 }; const [q, c] = v(i); m[a].q += q; m[a].c += c; }); return m; }, q3 = (v) => Math.round(v * 1000) / 1000;
    const con = C.consumo(x.movs || [], b.id); for (const a in con) if (con[a].q > 0) { const i = n.art(a); ls.push({ g: 'Materiais', nome: i.nome, q: con[a].q, un: i.un || 'un', custo: r2(con[a].custo) }); }
    const hs = por(do_(x.horas).filter((h) => h.h > 0), (h) => n.funcao(h.trab), (h) => [h.h, C.custoHoras(h)]); for (const f in hs) ls.push({ g: 'Mão de obra', nome: f, q: q3(hs[f].q), un: 'h', custo: r2(hs[f].c) });
    const us = por(do_(x.usos), (u) => n.equip(u.equip), (u) => [u.h || 0, u.custo || 0]); for (const f in us) ls.push({ g: 'Máquinas e equipamento', nome: f, q: q3(us[f].q) || 1, un: us[f].q ? 'h' : 'vg', custo: r2(us[f].c) });
    C.docs(do_(x.contas)).filter((c) => c.tipo === 'pagar' && !c.compra && c.valor).forEach((c) => ls.push({ g: c.cat === 'Material direto' ? 'Materiais' : c.cat === 'Subempreitada' ? 'Subempreitadas' : 'Outras despesas', nome: c.titulo + (c.credito ? ' (nota de crédito)' : ''), q: 1, un: 'vg', custo: r2(c.valor) }));
    const o = ['Materiais', 'Mão de obra', 'Máquinas e equipamento', 'Subempreitadas', 'Outras despesas']; return ls.sort((a, z) => o.indexOf(a.g) - o.indexOf(z.g) || a.nome.localeCompare(z.nome, 'pt'));
  };
  // O que já foi cobrado nesta obra antes da conta final (adiantamentos, autos, outras contas). A libertação de retenções não conta, porque já estava no valor do auto.
  C.jaCobrado = (contas, obra, menos) => (obra ? contas.filter((c) => c.tipo === 'receber' && c.obra === obra && !c.retencao && c.id !== menos).map((c) => ({ id: c.id, t: c.titulo, doc: c.doc || '', data: c.data, valor: r2((c.valor || 0) - soma(c.creditos || [], (n) => n.valor)) })).filter((c) => c.valor) : []);
  C.linhaFinal = (l) => r2((l.q || 0) * (l.preco || 0));
  C.contaFinal = (f, antes) => { const s = r2(soma(f.linhas || [], C.linhaFinal)), a = r2(soma(antes || [], (c) => c.valor)), falta = r2(s - a), valor = Math.max(0, falta), iva = f.auto ? 0 : r2(valor * (f.taxa || 0) / 100); return { soma: s, antes: a, valor, iva, total: r2(valor + iva), amais: falta < 0 ? r2(-falta) : 0 }; };
  // Reparte um recebimento por várias contas, da que vence primeiro para a última. Devolve {id: valor}.
  C.repartir = (contas, valor, hoje) => { let r = r2(valor); const o = {}; [...contas].sort((a, z) => String(a.venc || a.data || '').localeCompare(String(z.venc || z.data || '')) || String(a.id).localeCompare(String(z.id))).forEach((c) => { const v = Math.min(r, Math.max(0, C.conta(c, hoje).falta)); if (v > 0) { o[c.id] = r2(v); r = r2(r - v); } }); return { o, sobra: r }; };
  // Até quando a fatura tem de ser emitida (CIVA, artigo 36.º): no dia em que recebe, ou até ao 5.º dia útil depois de o trabalho estar feito.
  C.prazoFatura = (c) => { if (c.tipo !== 'receber' || c.doc || !(c.valor > 0)) return null; const ps = (c.pagamentos || []).filter((p) => p.valor > 0).map((p) => p.data).sort(), u = c.cf || c.auto ? C.maisUteis(c.data, 5) : null; return ps[0] && (!u || ps[0] < u) ? { d: ps[0], pago: 1 } : u ? { d: u } : null; };
  C.obra = (b, x) => {
    const ex = C.extrasDe(x.extras || [], b.id), do_ = (xs) => (xs || []).filter((i) => i.obra === b.id), hs = do_(x.horas), ct = C.docs(do_(x.contas)), con = C.consumo(x.movs || [], b.id);
    const pg = ct.filter((c) => c.tipo === 'pagar' && !c.compra), p = { mao: r2(soma(hs, C.custoHoras)), material: r2(soma(Object.values(con), (c) => c.custo) + soma(pg.filter((c) => c.cat === 'Material direto'), (c) => c.valor)), sub: r2(soma(pg.filter((c) => c.cat === 'Subempreitada'), (c) => c.valor)), equip: r2(soma(do_(x.usos), (u) => u.custo)), outros: r2(soma(pg.filter((c) => !['Material direto', 'Subempreitada'].includes(c.cat)), (c) => c.valor)) };
    const real = r2(p.mao + p.material + p.sub + p.equip + p.outros), cfD = ct.filter((c) => c.tipo === 'receber' && c.cf && c.cf.modo === 'despesas' && !c.credito).sort((a, z) => String(z.cf.num).localeCompare(String(a.cf.num)))[0], venda = cfD ? cfD.cf.soma : r2(soma(b.fases, (f) => f.venda) + soma(ex, (e) => e.v)), prev = r2(soma(b.fases, (f) => f.custo) + soma(ex, (e) => e.c));
    const pc = (f) => (f.feita ? 100 : f.pct || 0), vb = soma(b.fases, (f) => f.venda) , cb = soma(b.fases, (f) => f.custo), peso = cb > 0 ? 'custo' : vb > 0 ? 'venda' : null, av = peso ? soma(b.fases, (f) => f[peso] * pc(f)) / (cb > 0 ? cb : vb) : b.fases.length ? soma(b.fases, pc) / b.fases.length : 0;
    const ganho = r2(prev * av / 100), hP = soma(b.fases, (f) => f.horas), hR = Math.round(soma(hs, (h) => h.h) * 100) / 100, fin = r2(real + prev - ganho);
    const abertas = do_(x.compras).filter((c) => ['encomendada', 'parcial'].includes(c.estado)), subs = do_(x.subs).filter((s) => s.estado !== 'Terminada' && s.estado !== 'Cancelada');
    const comp = r2(soma(abertas, (c) => soma(c.linhas, (l) => Math.max(0, (l.q || 0) - (l.rec || 0)) * (l.preco || 0))) + soma(subs, (s) => Math.max(0, (s.valor || 0) - soma(pg.filter((c) => c.sub === s.id), (c) => c.valor))));
    const rec = ct.filter((c) => c.tipo === 'receber'), fat = r2(soma(rec.filter((c) => !c.retencao), (c) => c.valor)), recebido = r2(soma(rec, (c) => soma(c.pagamentos || [], (q) => q.valor)));
    let plan = null; const cf = b.fases.filter((f) => f.inicio && f.fim); if (cf.length && x.hoje) { const pv = soma(cf, (f) => { const d = Math.max(1, C.dias(f.inicio, f.fim) + 1), g = Math.min(d, Math.max(0, C.dias(f.inicio, x.hoje) + 1)); return (peso ? f[peso] : 1) * g / d; }), tt = soma(cf, (f) => (peso ? f[peso] : 1)); plan = tt ? pv / tt * 100 : null; }
    const fs_ = {}, jf = (k, v) => { const q = b.fases.some((f, i) => C.fk(f, i) === k) ? k : ''; fs_[q] = r2((fs_[q] || 0) + v); }; hs.forEach((h) => jf(h.fase, C.custoHoras(h))); do_(x.movs).forEach((m) => jf(m.fase, (m.tipo === 'devolucao' ? -1 : ['saida', 'direta'].includes(m.tipo) ? 1 : 0) * m.q * (m.custo || 0))); do_(x.usos).forEach((u) => jf(u.fase, u.custo || 0)); pg.forEach((c) => jf(c.fase, c.valor || 0));
    return { porFase: fs_, venda, prev, real, partes: p, avanco: av, plan, ganho, cpi: real > 0 && ganho > 0 ? ganho / real : null, spi: plan ? av / plan : null, final: fin, margemPrev: r2(venda - prev), margemFinal: r2(venda - fin), margemHoje: r2(venda * av / 100 - real), hP, hR, comp, faturado: fat, recebido, porFaturar: r2(venda - fat), extras: r2(soma(ex, (e) => e.v)) };
  };

  // Orçamento da obra: quanto há para gastar, quanto já saiu, quanto está prometido e quanto sobra. Tudo em custo, sem IVA.
  // O limite é o que a empresa definir na obra; sem ele, é o custo previsto. As alterações aprovadas somam-se sempre.
  C.orcamentoObra = (b, x) => {
    const r = C.obra(b, x), exC = r2(soma(C.extrasDe(x.extras || [], b.id), (e) => e.c)), lim = b.limite != null ? r2(b.limite + exC) : r.prev, disp = r2(lim - r.real - r.comp), uso = lim > 0 ? r.real / lim * 100 : null;
    const estado = !(lim > 0) ? 'sem' : r.real + r.comp > lim ? 'passou' : uso >= 100 ? 'passou' : uso > r.avanco + 10 || (r.real + r.comp) / lim >= 0.9 ? 'atencao' : 'bem';
    return { ...r, limite: lim, definido: b.limite != null, disponivel: disp, uso, usoComp: lim > 0 ? (r.real + r.comp) / lim * 100 : null, estadoOrc: estado, precisa: r.avanco > 0 && r.avanco < 100 ? r2(r.real / r.avanco * (100 - r.avanco)) : null };
  };
  // Custo acumulado por data, para o gráfico.
  C.curva = (b, x) => {
    const m = {}, j = (d, v) => { if (d && v) m[d] = (m[d] || 0) + v; }, do_ = (xs) => (xs || []).filter((i) => i.obra === b.id);
    do_(x.horas).forEach((h) => j(h.data, C.custoHoras(h))); do_(x.movs).forEach((y) => j(y.data, (y.tipo === 'devolucao' ? -1 : ['saida', 'direta'].includes(y.tipo) ? 1 : 0) * y.q * (y.custo || 0))); do_(x.usos).forEach((u) => j(u.data, u.custo)); C.docs(do_(x.contas)).filter((c) => c.tipo === 'pagar' && !c.compra).forEach((c) => j(c.data, c.valor));
    let t = 0; return Object.keys(m).sort().map((d) => { t = r2(t + m[d]); return { d, v: t }; });
  };
  C.projeto = (obras, x) => { const ls = obras.map((b) => ({ b, r: C.orcamentoObra(b, x) })), s = (k) => r2(soma(ls, (l) => l.r[k])), lim = s('limite'); return { ls, venda: s('venda'), limite: lim, real: s('real'), comp: s('comp'), disponivel: s('disponivel'), faturado: s('faturado'), recebido: s('recebido'), final: s('final'), hR: s('hR'), hP: s('hP'), avanco: lim > 0 ? soma(ls, (l) => l.r.avanco * l.r.limite) / lim : ls.length ? soma(ls, (l) => l.r.avanco) / ls.length : 0, uso: lim > 0 ? s('real') / lim * 100 : null }; };
  // Consumo de uma viatura (litros por 100) ou máquina (litros por hora): litros metidos depois do primeiro abastecimento, a dividir pelo que o contador andou.
  C.consumoEq = (cs) => { const xs = cs.filter((c) => c.litros > 0 && c.km != null).sort((a, b) => a.km - b.km); if (xs.length < 2) return null; const d = xs[xs.length - 1].km - xs[0].km; return d > 0 ? { l: soma(xs.slice(1), (x) => x.litros), d, porUn: soma(xs.slice(1), (x) => x.litros) / d } : null; };
  // Código QR das faturas portuguesas (Portaria n.º 195/2020). Devolve nulo se não for uma fatura.
  C.qrFatura = (t) => {
    t = String(t || '').trim(); if (!/^A:\d{9}\*B:/.test(t)) return null; const o = {}; t.split('*').forEach((p) => { const i = p.indexOf(':'); if (i > 0) o[p.slice(0, i)] = p.slice(i + 1); });
    const n = (k) => Number(o[k]) || 0, tx = []; ['I', 'J', 'K'].forEach((R) => [[2, 0], [3, 4], [5, 6], [7, 8]].forEach(([b, v]) => { const base = n(R + b), iva = v ? n(R + v) : 0; if (base || iva) tx.push({ base, iva, taxa: base ? Math.round(iva / base * 100) : 0 }); }));
    const f = o.F || '', base = r2(soma(tx, (y) => y.base) + n('L')); return { nif: o.A, comprador: o.B, tipo: o.D || '', doc: o.G || '', data: /^\d{8}$/.test(f) ? f.slice(0, 4) + '-' + f.slice(4, 6) + '-' + f.slice(6) : '', base, iva: n('N'), total: n('O'), retencao: n('P'), taxas: tx };
  };

  // ---------- importação ----------
  C.lerCsv = (t) => {
    t = String(t).replace(/^\ufeff/, ''); const l1 = t.split(/\r?\n/)[0] || '', sep = [';', '\t', ','].reduce((a, b) => (l1.split(b).length > l1.split(a).length ? b : a)), out = []; let l = [], c = '', q = false;
    for (let i = 0; i < t.length; i++) { const x = t[i]; if (q) { if (x === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; } else if (x === '"' && !c) q = true; else if (x === sep) { l.push(c); c = ''; } else if (x === '\n' || x === '\r') { if (x === '\r' && t[i + 1] === '\n') i++; l.push(c); c = ''; if (l.some((v) => v.trim())) out.push(l); l = []; } else c += x; }
    l.push(c); if (l.some((v) => v.trim())) out.push(l); return out.map((r) => r.map((v) => v.trim()));
  };
  C.ics = (evs) => { const x = (s) => String(s || '').replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n'), n = (s) => s.replace(/[-:]/g, ''); return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ConstrucaoDR//PT', ...evs.flatMap((v) => ['BEGIN:VEVENT', 'UID:' + v.id + '@construcaodr', 'DTSTAMP:' + n(v.data) + 'T000000Z', ...(v.hora ? ['DTSTART:' + n(v.data) + 'T' + n(v.hora) + '00'] : ['DTSTART;VALUE=DATE:' + n(v.data), 'DTEND;VALUE=DATE:' + n(C.maisDias(v.fim || v.data, 1))]), 'SUMMARY:' + x(v.t), ...(v.l ? ['LOCATION:' + x(v.l)] : []), 'END:VEVENT']), 'END:VCALENDAR'].join('\r\n'); };
  if (typeof module !== 'undefined') module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
