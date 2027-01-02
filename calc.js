// ConstruçãoDR — cálculos puros (sem ecrã). Dinheiro arredondado ao cêntimo.
// Margem = parte do preço de venda que não é custo: preço = custo / (1 − margem).
(function (raiz) {
  const C = {};
  const r2 = (v) => { const n = Number(v) || 0; return Math.sign(n) * Math.round((Math.abs(n) + 1e-9) * 100) / 100; };
  C.r2 = r2; C.r3 = (v) => Math.round(v * 1000) / 1000;
  // Com e sem IVA. unitDe: o preço unitário com menos casas decimais que dá exatamente o valor final escrito.
  C.comIva = (v, tx) => r2((v || 0) * (1 + (tx || 0) / 100));
  C.unitDe = (f, tx, q = 1, total = true) => { const u = f / (1 + (tx || 0) / 100) / (q || 1); for (let d = 2; d < 6; d++) { const x = Number(u.toFixed(d)); if (total ? C.comIva(r2(x * (q || 1)), tx) === r2(f) : Math.abs(x * (1 + (tx || 0) / 100) - f) < 5e-5) return x; } return Number(u.toFixed(6)); };
  // IVA de uma conta: respeita o valor final da fatura, que pode diferir um cêntimo da conta feita pela taxa.
  C.ivaDe = (o) => { const i = r2((o.valor || 0) * (o.taxa || 0) / 100), f = o.valorF == null ? null : r2(o.valorF - (o.valor || 0)); return f != null && Math.abs(f - i) < 0.016 ? f : i; };
  C.comIvaDe = (o) => r2((o.valor || 0) + C.ivaDe(o));
  C.eurU = (n) => C.fmt(n || 0, 2, 6) + '\u00a0€';
  // Lê números escritos à portuguesa: «1.234,56», «12,5», «12.5», «1.250» (mil duzentos e cinquenta).
  C.num = (t) => {
    if (typeof t === 'number') return isFinite(t) ? t : null;
    let s = String(t == null ? '' : t).replace(/[\s\u00a0\u202f€%]/g, '');
    if (!s) return null;
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    return /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : null;
  };
  C.fmt = (n, c = 2, max = c) => {
    if (n == null || !isFinite(n)) return '';
    const [i, d] = Math.abs(n).toFixed(max).split('.');
    let dec = d || ''; while (dec.length > c && dec.endsWith('0')) dec = dec.slice(0, -1);
    const neg = n < 0 && Number(Math.abs(n).toFixed(max)) !== 0;
    return (neg ? '-' : '') + i.replace(/\B(?=(\d{3})+$)/g, '\u00a0') + (dec ? ',' + dec : '');
  };
  C.eur = (n) => C.fmt(n || 0) + '\u00a0€';
  C.precoDe = (custo, margem) => (custo == null ? null : r2(custo / (1 - Math.min(Math.max(margem || 0, -900), 99) / 100)));
  C.margemDe = (custo, preco) => (custo == null || !preco ? null : (1 - custo / preco) * 100);

  // Custo de um artigo por unidade, separado por natureza. Um «trabalho» soma os seus componentes.
  // ---------- conjuntos: artigos que vão juntos no orçamento ----------
  C.kitDe = (a, base) => (a && a.tipo !== 'trabalho' ? a.kit || ((base || {})[a.id] || {}).kit || [] : []);
  // Artigos iguais que só mudam na medida («Boquilha de 16 mm», «Boquilha de 20 mm») formam uma família.
  C.familia = (a) => a.ramo + '|' + a.tipo + '|' + a.un + '|' + String(a.nome).toLowerCase().replace(/\d+(?:[.,×x]\d+)*/g, '#').replace(/\s+/g, ' ').trim();
  C.medidas = (a, mapa) => { if (!/\d/.test(a.nome)) return [a]; const f = C.familia(a); return Object.values(mapa).filter((x) => C.familia(x) === f).sort((x, y) => String(x.nome).localeCompare(y.nome, 'pt', { numeric: true })); };
  // Quantidade para n unidades; o que se compra à peça arredonda para cima.
  C.qKit = (q, n, un) => { const v = Math.round(q * n * 1e4) / 1e4; return ['un', 'saco', 'tubo'].includes(un) ? Math.ceil(v) : Math.round(v * 100) / 100; };
  // O que a empresa costuma pôr no mesmo capítulo que este artigo: em pelo menos 3 capítulos e em 60% das vezes.
  C.costuma = (id, orcs, fora) => { const m = {}; let n = 0; orcs.forEach((o) => o.caps.forEach((c) => { const l = c.linhas.find((x) => x.art === id && x.q > 0); if (!l) return; n++; const v = new Set(); c.linhas.forEach((x) => { if (x.art && x.art !== id && x.q > 0 && !v.has(x.art)) { v.add(x.art); (m[x.art] = m[x.art] || []).push(x.q / l.q); } }); })); if (n < 3) return []; return Object.entries(m).filter(([k, v]) => !fora.has(k) && v.length >= 3 && v.length / n >= 0.6).map(([k, v]) => ({ id: k, q: [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)], hab: Math.round(v.length / n * 100) })).sort((a, b) => b.hab - a.hab).slice(0, 6); };
  // Artigos do capítulo que têm conjunto e a que faltam acessórios.
  // Um modelo usado hoje leva os custos de hoje: refaz as linhas que vieram do catálogo e mantém a margem de cada uma.
  C.hoje = (caps, mapa) => caps.map((c) => ({ ...c, linhas: c.linhas.map((l) => { const a = l.art && mapa[l.art]; if (!a) return { ...l }; const x = C.linhaDe(a, mapa, l.q, l.margem == null ? 25 : l.margem); return x.custo == null ? { ...l } : { ...l, custo: x.custo, preco: x.preco, incompleto: x.incompleto, partes: x.partes, horas: x.horas }; }) }));
  C.faltaKit = (cap, mapa, base) => { const tem = new Set(cap.linhas.filter((l) => l.art && mapa[l.art]).map((l) => C.familia(mapa[l.art]))); return cap.linhas.filter((l) => l.art && mapa[l.art] && l.q > 0 && !l.semKit).map((l) => ({ l, faltam: C.kitDe(mapa[l.art], base).filter((k) => mapa[k.id] && !tem.has(C.familia(mapa[k.id]))) })).filter((x) => x.faltam.length); };
  C.custoArtigo = (art, mapa) => {
    const out = { material: 0, mao: 0, servico: 0, horas: 0, custo: 0, falta: [] };
    const junta = (a, q) => {
      if (a.custo == null) out.falta.push(a.nome);
      const v = (a.custo || 0) * q;
      out[a.tipo === 'mao' ? 'mao' : a.tipo === 'servico' ? 'servico' : 'material'] += v;
      if (a.tipo === 'mao' && a.un === 'h') out.horas += q;
    };
    if (art.tipo === 'trabalho') (art.comps || []).forEach((c) => { const a = mapa[c.id]; if (a && a.tipo !== 'trabalho') junta(a, c.q); else out.falta.push('componente apagado'); });
    else junta(art, 1);
    if (art.tipo === 'trabalho' && !(art.comps || []).length) out.falta.push('sem componentes');
    out.custo = r2(out.material + out.mao + out.servico);
    return out;
  };
  // Linha de orçamento criada a partir de um artigo do catálogo (fica com o custo desse dia).
  C.linhaDe = (art, mapa, q, margem) => {
    const c = C.custoArtigo(art, mapa), custo = c.falta.length ? (c.custo || null) : c.custo;
    return { art: art.id, tipo: art.tipo, nome: art.nome, un: art.un, q, custo, margem, preco: C.precoDe(custo, margem), incompleto: c.falta.length > 0,
      partes: { material: c.material, mao: c.mao, servico: c.servico }, horas: c.horas };
  };
  C.linha = (l) => {
    if (l.nota) return { venda: 0, custo: 0, partes: { material: 0, mao: 0, servico: 0 }, horas: 0 };
    const q = l.q || 0, venda = r2(q * (l.preco || 0)), custo = q * (l.custo || 0);
    const p = l.partes || {}, s = (p.material || 0) + (p.mao || 0) + (p.servico || 0);
    const partes = { material: 0, mao: 0, servico: 0 };
    if (s > 0) for (const k in partes) partes[k] = custo * (p[k] || 0) / s;
    else partes[l.tipo === 'mao' ? 'mao' : l.tipo === 'servico' ? 'servico' : 'material'] = custo;
    return { venda, custo, partes, horas: q * (l.horas || 0) };
  };
  C.capitulo = (c) => (c.linhas || []).reduce((t, l) => { const x = C.linha(l); t.venda = r2(t.venda + x.venda); t.custo += x.custo; t.horas += x.horas; for (const k in t.partes) t.partes[k] += x.partes[k]; return t; }, { venda: 0, custo: 0, horas: 0, partes: { material: 0, mao: 0, servico: 0 } });
  // Totais: desconto global repartido pelas taxas de IVA; os cêntimos que sobram ficam na maior base.
  // Capítulos opcionais: o preço é mostrado à parte e só entram no total depois de o cliente os aceitar.
  C.dentro = (c) => !(c.opc && !c.aceite);
  C.opcoes = (o) => (o.caps || []).map((c, i) => ({ c, i, venda: C.capitulo(c).venda })).filter((x) => !C.dentro(x.c));
  // Medições de uma linha: partes iguais × comprimento × largura × altura; as medidas vazias não contam e um número negativo desconta vãos.
  C.medicao = (ms) => Math.round((ms || []).reduce((t, m) => { const v = [m.n, m.c, m.l, m.a].filter((x) => x != null); return v.length ? t + v.reduce((a, b) => a * b, 1) : t; }, 0) * 1000) / 1000;
  C.totais = (o) => {
    const todos = (o.caps || []).map(C.capitulo), caps = todos.filter((c, i) => C.dentro(o.caps[i])), base = {};
    (o.caps || []).filter(C.dentro).forEach((c) => (c.linhas || []).forEach((l) => { const t = l.iva == null ? (o.taxa == null ? 0 : o.taxa) : l.iva; base[t] = r2((base[t] || 0) + C.linha(l).venda); }));
    const bruto = r2(caps.reduce((t, c) => t + c.venda, 0)), desconto = r2(bruto * Math.min(Math.max(o.desconto || 0, 0), 100) / 100), liquido = r2(bruto - desconto);
    const taxas = Object.keys(base).map(Number).sort((a, b) => b - a).map((t) => ({ taxa: t, base: bruto ? r2(base[t] * liquido / bruto) : 0 }));
    const sobra = r2(liquido - taxas.reduce((t, x) => t + x.base, 0));
    if (sobra && taxas.length) { const m = taxas.reduce((a, b) => (b.base > a.base ? b : a)); m.base = r2(m.base + sobra); }
    taxas.forEach((x) => { x.iva = o.auto ? 0 : r2(x.base * x.taxa / 100); });
    const iva = r2(taxas.reduce((t, x) => t + x.iva, 0)), partes = { material: 0, mao: 0, servico: 0 };
    caps.forEach((c) => { for (const k in partes) partes[k] += c.partes[k]; });
    const custo = r2(caps.reduce((t, c) => t + c.custo, 0));
    return { caps: todos, opc: r2(todos.reduce((t, c, i) => t + (C.dentro(o.caps[i]) ? 0 : c.venda), 0)), bruto, desconto, liquido, taxas, iva, total: r2(liquido + iva), custo, margem: r2(liquido - custo), margemPct: liquido ? (liquido - custo) / liquido * 100 : 0, horas: caps.reduce((t, c) => t + c.horas, 0), partes };
  };
  C.problemas = (o, cliente) => {
    const ls = (o.caps || []).flatMap((c) => c.linhas || []).filter((l) => !l.nota), erros = [], avisos = [];
    if (!cliente) erros.push('Falta escolher o cliente.');
    if (!ls.length) erros.push('O orçamento não tem linhas.'); else if ((o.caps || []).every((c) => !C.dentro(c))) erros.push('Todos os capítulos são opcionais: o total fica a zero.');
    const n = (f, um, varios) => { const k = ls.filter(f).length; if (k) avisos.push(k === 1 ? um : k + ' ' + varios); };
    n((l) => !l.q, '1 linha sem quantidade.', 'linhas sem quantidade.');
    n((l) => !l.preco, '1 linha sem preço.', 'linhas sem preço.');
    n((l) => l.custo == null || l.incompleto, '1 linha com custo por preencher: a margem não está certa.', 'linhas com custo por preencher: a margem não está certa.');
    const t = C.totais(o);
    if (ls.length && t.liquido && t.margem < 0) avisos.push('O preço está abaixo do custo.');
    if (o.auto && cliente && cliente.tipo === 'Particular') avisos.push('A autoliquidação do IVA não se aplica a particulares.');
    if (o.auto && cliente && cliente.tipo !== 'Particular' && !cliente.nif) avisos.push('A autoliquidação do IVA exige o NIF do cliente.');
    if (o.validade && o.data && o.validade < o.data) avisos.push('A validade é anterior à data do orçamento.');
    return { erros, avisos };
  };
  C.nif = (t) => { const s = String(t || '').replace(/\s/g, ''); if (!/^\d{9}$/.test(s)) return false; let x = 0; for (let i = 0; i < 8; i++) x += s[i] * (9 - i); const d = 11 - (x % 11); return (d > 9 ? 0 : d) === +s[8]; };
  C.proximo = (lista, prefixo, ano) => prefixo + ' ' + ano + '/' + String(lista.reduce((m, o) => { const x = new RegExp('^' + prefixo + ' ' + ano + '/(\\d+)$').exec(o.num || ''); return x ? Math.max(m, +x[1]) : m; }, 0) + 1).padStart(3, '0');
  C.dia = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  C.maisDias = (s, n) => { const [a, m, d] = s.split('-').map(Number); return C.dia(new Date(a, m - 1, d + n)); };
  C.data = (s) => (/^\d{4}-\d\d-\d\d$/.test(s || '') ? s.split('-').reverse().join('/') : '');
  C.csv = (linhas) => '\ufeff' + linhas.map((l) => l.map((v) => { let s = typeof v === 'number' ? String(v).replace('.', ',') : String(v == null ? '' : v); if (typeof v !== 'number' && /^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(';')).join('\r\n');
  // Obra criada de um orçamento aprovado: uma fase por capítulo, com o que ficou previsto.
  C.obraDe = (o, num, id, hoje) => { const t = C.totais(o), f = t.bruto ? t.liquido / t.bruto : 1; const fases = o.caps.map((c, i) => C.dentro(c) && { nome: c.nome, ramo: c.ramo, venda: r2(t.caps[i].venda * f), custo: r2(t.caps[i].custo), horas: Math.round(t.caps[i].horas * 100) / 100, feita: false }).filter(Boolean);
    const sobra = r2(t.liquido - fases.reduce((s, x) => s + x.venda, 0)); if (sobra && fases.length) { const m = fases.reduce((a, b) => (b.venda > a.venda ? b : a)); m.venda = r2(m.venda + sobra); }
    return { id, num, orc: o.id, cliente: o.cliente, titulo: o.titulo, local: o.local, estado: 'Por iniciar', criada: hoje, inicio: '', fim: '', notas: '', fases }; };
  raiz.CALC = C; if (typeof module !== 'undefined') module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
