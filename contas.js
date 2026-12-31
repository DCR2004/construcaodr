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
  C.materiais = (orc, mapa) => { const m = {}, livres = []; ((orc && orc.caps) || []).forEach((c) => c.linhas.forEach((l) => { const a = l.art && mapa[l.art]; const j = (x, q) => { if (x && x.tipo === 'material') m[x.id] = Math.round(((m[x.id] || 0) + q) * 1000) / 1000; }; if (!a) { livres.push(l.nome); return; } if (a.tipo === 'trabalho') (a.comps || []).forEach((k) => j(mapa[k.id], k.q * (l.q || 0))); else j(a, l.q || 0); })); return { m, livres }; };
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
  C.conta = (c, hoje) => { const pago = r2(soma(c.pagamentos || [], (p) => p.valor)), falta = r2((c.total || 0) - pago); return { pago, falta, estado: falta <= 0 ? 'paga' : c.venc && c.venc < hoje ? 'vencida' : pago ? 'parcial' : 'aberta' }; };
  C.previsao = (contas, hoje, saldo, semanas) => { const s0 = C.segunda(hoje), out = []; for (let i = 0; i < semanas; i++) out.push({ s: C.maisDias(s0, i * 7), ent: 0, sai: 0 }); contas.forEach((c) => { const x = C.conta(c, hoje); if (x.falta <= 0) return; const v = !c.venc || c.venc < hoje ? hoje : c.venc, i = Math.floor(C.dias(s0, v) / 7); if (i < semanas) out[i][c.tipo === 'receber' ? 'ent' : 'sai'] += x.falta; }); let t = saldo || 0; out.forEach((o) => { t = r2(t + o.ent - o.sai); o.saldo = t; }); return out; };

  // ---------- obra ----------
  C.extrasDe = (extras, obra) => extras.filter((x) => x.obra === obra && x.estado === 'Aprovado').map((x) => ({ ...x, v: (x.tipo === 'Trabalho a menos' ? -1 : 1) * (x.venda || 0), c: (x.tipo === 'Trabalho a menos' ? -1 : 1) * (x.custo || 0) }));
  C.itensAuto = (b, extras) => [...b.fases.map((f, i) => ({ k: C.fk(f, i), nome: f.nome, valor: f.venda })), ...C.extrasDe(extras, b.id).map((x) => ({ k: 'x' + x.id, nome: x.num + ' · ' + x.titulo, valor: x.v }))];
  // Auto de medição: a percentagem é acumulada; o valor do auto é o acumulado menos o que já foi medido.
  C.auto = (auto, itens, anteriores) => {
    const pa = Object.assign({}, ...[...anteriores].filter((a) => a.obra === auto.obra && a.n < auto.n).sort((a, b) => a.n - b.n).map((a) => a.pct || {}));
    const ls = itens.map((i) => { const p0 = pa[i.k] || 0, p1 = auto.pct && auto.pct[i.k] != null ? auto.pct[i.k] : p0, a0 = r2(i.valor * p0 / 100), a1 = r2(i.valor * p1 / 100); return { ...i, p0, p1, acum: a1, valor0: a0, agora: r2(a1 - a0) }; });
    const bruto = r2(soma(ls, (l) => l.agora)), ret = r2(bruto * (auto.ret || 0) / 100), iva = auto.auto ? 0 : r2(bruto * (auto.taxa || 0) / 100);
    return { ls, bruto, ret, ded: auto.ded || 0, iva, total: r2(bruto + iva - ret - (auto.ded || 0)), acum: r2(soma(ls, (l) => l.acum)), contrato: r2(soma(itens, (i) => i.valor)) };
  };
  C.obra = (b, x) => {
    const ex = C.extrasDe(x.extras || [], b.id), do_ = (xs) => (xs || []).filter((i) => i.obra === b.id), hs = do_(x.horas), ct = do_(x.contas), con = C.consumo(x.movs || [], b.id);
    const pg = ct.filter((c) => c.tipo === 'pagar' && !c.compra), p = { mao: r2(soma(hs, C.custoHoras)), material: r2(soma(Object.values(con), (c) => c.custo) + soma(pg.filter((c) => c.cat === 'Material direto'), (c) => c.valor)), sub: r2(soma(pg.filter((c) => c.cat === 'Subempreitada'), (c) => c.valor)), equip: r2(soma(do_(x.usos), (u) => u.custo)), outros: r2(soma(pg.filter((c) => !['Material direto', 'Subempreitada'].includes(c.cat)), (c) => c.valor)) };
    const real = r2(p.mao + p.material + p.sub + p.equip + p.outros), venda = r2(soma(b.fases, (f) => f.venda) + soma(ex, (e) => e.v)), prev = r2(soma(b.fases, (f) => f.custo) + soma(ex, (e) => e.c));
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
    do_(x.horas).forEach((h) => j(h.data, C.custoHoras(h))); do_(x.movs).forEach((y) => j(y.data, (y.tipo === 'devolucao' ? -1 : ['saida', 'direta'].includes(y.tipo) ? 1 : 0) * y.q * (y.custo || 0))); do_(x.usos).forEach((u) => j(u.data, u.custo)); do_(x.contas).filter((c) => c.tipo === 'pagar' && !c.compra).forEach((c) => j(c.data, c.valor));
    let t = 0; return Object.keys(m).sort().map((d) => { t = r2(t + m[d]); return { d, v: t }; });
  };
  C.projeto = (obras, x) => { const ls = obras.map((b) => ({ b, r: C.orcamentoObra(b, x) })), s = (k) => r2(soma(ls, (l) => l.r[k])), lim = s('limite'); return { ls, venda: s('venda'), limite: lim, real: s('real'), comp: s('comp'), disponivel: s('disponivel'), faturado: s('faturado'), recebido: s('recebido'), final: s('final'), hR: s('hR'), hP: s('hP'), avanco: lim > 0 ? soma(ls, (l) => l.r.avanco * l.r.limite) / lim : ls.length ? soma(ls, (l) => l.r.avanco) / ls.length : 0, uso: lim > 0 ? s('real') / lim * 100 : null }; };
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
