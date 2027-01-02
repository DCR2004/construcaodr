// ConstruçãoDR — registos: cada módulo é uma descrição (campos, colunas, filtros) e o mesmo código trata da lista, da janela e da exportação.
{
  const P = APP, { $, $$, e, cab, box, qt, ops, tab, vazio, bt, avisar, abrir, fechar, erro, cp, vals, fim, J, V, R, A, ui, emp, hoje, cli, mapa, artigos, tem, filtros, dlg } = P, C = CALC;
  const REG = (P.REG = {});
  const de = (c, id) => (S.d[c] || {})[id];
  const nomeArt = (P.nomeArt = (id) => (String(id).startsWith('x:') ? String(id).slice(2) : (mapa()[id] || CAT.itens[id] || {}).nome || 'Artigo apagado'));
  const nm = (P.nm = (c, id) => { if (!id) return ''; if (c === 'artigos') return nomeArt(id); const o = de(c, id); return o ? o.titulo || o.nome || o.num || '' : 'apagado'; });
  P.obrasOps = (v, todas) => S.lista('obras').filter((b) => todas || b.estado !== 'Concluída' || b.id === v).sort((a, b) => b.num.localeCompare(a.num)).map((b) => [b.id, b.num + ' · ' + b.titulo]);
  const lista = (c, v) => (c === 'obras' ? P.obrasOps(v) : c === 'artigos' ? artigos().filter((a) => a.tipo === 'material' || a.id === v).map((a) => [a.id, a.nome + ' (' + a.un + ')']) : S.lista(c).filter((o) => o.ativo !== false || o.id === v).map((o) => [o.id, o.titulo || o.nome || o.num]).sort((a, b) => a[1].localeCompare(b[1], 'pt')));
  const opsFase = (obra, v) => { const b = de('obras', obra); return [['', b ? 'Sem fase' : 'Escolha a obra'], ...(b ? b.fases.map((f, i) => [C.fk(f, i), f.nome]) : [])]; };
  P.nomeFase = (obra, k) => { const b = de('obras', obra), i = b ? b.fases.findIndex((f, j) => C.fk(f, j) === k) : -1; return i < 0 ? '' : b.fases[i].nome; };
  // Quem não vê valores ou dados pessoais também não vê esses campos nem essas colunas.
  const cmp = (P.camposDe = (d, o) => (typeof d.campos === 'function' ? d.campos(o || {}) : d.campos).filter((f) => !P.oculto(d.col, f.k)).filter((f, i, xs) => f.t !== 'tit' || (xs[i + 1] && xs[i + 1].t !== 'tit'))), colsDe = (d) => (P.semContas() ? d.cols.filter((c) => !/^#?(Custo|Valor|Preço|Verba|Venda|Gasto|Retid|Por pagar)/.test(c[0])) : d.cols).filter((c) => d.col !== 'equipa' || P.vePessoal() || c[0] !== '#Custo/h');
  P.oculto = (col, k) => (P.semContas() && PERMS.VALORES.includes(col + '.' + k)) || (!P.vePessoal() && PERMS.PESSOAL.includes(col + '.' + k));
  const valDef = (f, o) => { const v = o[f.k]; if (v !== undefined) return v; return typeof f.def === 'function' ? f.def(o) : f.def; };

  // ---------- fotografias, ficheiros e assinatura ----------
  P.img = (f, t = 72) => (f.t === 'pdf' ? '<a class="fx" ' + S.src(f.id, 'href') + ' target="_blank" rel="noopener" title="' + e(f.n) + '">' + ICON('pdf', 26) + '<span>' + e(f.n) + '</span></a>' : '<a class="fx" ' + S.src(f.id, 'href') + ' target="_blank" rel="noopener"><img ' + S.src(f.id) + ' alt="' + e(f.n) + '" loading="lazy" width="' + t + '" height="' + t + '"></a>');
  P.traco = (s, w = 150) => (/^[\d., ;-]*$/.test(s || '') && s ? '<svg class="ass" viewBox="0 0 600 200" width="' + w + '" role="img" aria-label="Assinatura">' + s.split(';').map((t) => '<polyline points="' + t + '" fill="none" stroke="#14285a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>').join('') + '</svg>' : '');
  const desX = () => $$('[data-x]', dlg).forEach((d) => { const k = d.dataset.x, x = P.jan.x[k] || []; d.innerHTML = x.map((f, i) => '<span class="mini">' + P.img(f) + '<button type="button" class="i" data-a="x-tira" data-k="' + k + '" data-i="' + i + '" aria-label="Retirar">✕</button></span>').join('') + '<button type="button" data-a="x-junta" data-k="' + k + '">' + ICON('foto', 18) + (k === 'fotos' && !d.dataset.f ? 'Juntar fotografias' : 'Juntar ficheiro') + '</button>'; });
  // Contas, contratos e fichas de pessoal ficam na pasta do escritório; o resto na da obra.
  const ZONA = { equipa: 'pessoal', ausencias: 'pessoal', ...Object.fromEntries(['subs', 'receber', 'despesas', 'fornecedores', 'documentos', 'oportunidades'].map((k) => [k, 'escritorio'])) }, zonaDe = (j) => (NUVEM_ && NUVEM_.zona && S.modo === 'nuvem' ? NUVEM_.zona(ZONA[((j.rec || [])[1] || [])[0]] || 'obra') : 'obra'), NUVEM_ = window.NUVEM;
  A['x-tira'] = (b) => { P.jan.x[b.dataset.k].splice(+b.dataset.i, 1); desX(); };
  A['x-junta'] = (b) => { const j = P.jan, k = b.dataset.k, i = document.createElement('input'); i.type = 'file'; i.accept = k === 'fotos' && !b.closest('[data-f]') ? 'image/*' : 'image/*,application/pdf'; i.multiple = true; i.onchange = async () => { for (const f of i.files) { b.disabled = true; b.textContent = 'A enviar…'; j.ocupado = (j.ocupado || 0) + 1; try { const r = await S.enviar(f, zonaDe(j)); (j.x[k] = j.x[k] || []).push(r); } catch (x) { if (P.jan === j) erro(x.message); else avisar(x.message); } j.ocupado--; } if (P.jan === j) desX(); }; i.click(); };
  P.assinar = (raiz = dlg) => $$('canvas[data-as]', raiz).forEach((c) => { const g = c.getContext('2d'), inp = c.parentElement.querySelector('input'); let t = inp.value ? inp.value.split(';').map((s) => s.split(' ')) : [], a = null; const des = () => { g.clearRect(0, 0, 600, 200); g.lineWidth = 3; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#14285a'; t.forEach((s) => { g.beginPath(); s.forEach((p, i) => { const [x, y] = p.split(','); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke(); }); }, pt = (ev) => { const r = c.getBoundingClientRect(); return Math.round((ev.clientX - r.left) / r.width * 600) + ',' + Math.round((ev.clientY - r.top) / r.height * 200); }; des();
    c.onpointerdown = (ev) => { ev.preventDefault(); c.setPointerCapture(ev.pointerId); a = [pt(ev)]; t.push(a); }; c.onpointermove = (ev) => { if (!a) return; const p = pt(ev); if (p !== a[a.length - 1]) a.push(p); des(); }; c.onpointerup = c.onpointercancel = () => { if (a && a.length < 2) t.pop(); a = null; inp.value = t.map((s) => s.join(' ')).join(';'); inp.dispatchEvent(new Event('change', { bubbles: true })); }; c.parentElement.querySelector('button').onclick = () => { t = []; inp.value = ''; des(); inp.dispatchEvent(new Event('change', { bubbles: true })); }; });
  P.assH = (k, r, v) => '<div class="c12 asb"><span class="r">' + e(r) + '</span><input type="hidden" name="' + k + '" value="' + e(v) + '"><canvas data-as width="600" height="200" aria-label="' + e(r) + ': assine com o dedo ou o rato"></canvas><button type="button" class="t">Limpar assinatura</button></div>';

  // ---------- campos ----------
  const docLinha = (d, sug) => '<div class="docl"><input data-dn list="dls" aria-label="Documento" placeholder="Documento" value="' + e(d.n) + '"><input data-dv type="date" aria-label="Válido até" value="' + e(d.v) + '"><button type="button" class="i" data-a="doc-tira" aria-label="Retirar documento">✕</button></div>';
  A['doc-tira'] = (b) => b.parentElement.remove(); A['doc-mais'] = (b) => b.insertAdjacentHTML('beforebegin', docLinha({}));
  P.campo = (f, o) => {
    const v = valDef(f, o), r = f.r + (f.req ? ' *' : ''), cl = f.cl || '';
    if (f.t === 'tit') return '<h3 class="c12 tit">' + e(f.r) + '</h3>';
    if (f.iva) return P.campoIva(f, o);
    if (f.t === 'ref') return cp(f.k, r, v, { cl, ops: [['', f.vz || (f.req ? 'Escolher…' : 'Nenhum')], ...(v && !de(f.de, v) && f.de !== 'artigos' ? [[v, 'apagado']] : []), ...lista(f.de, v)] });
    if (f.t === 'fase') return cp(f.k, r, v, { cl, ops: opsFase(o.obra, v) });
    if (f.t === 'sel') return cp(f.k, r, v, { cl, ops: f.vz ? [['', f.vz], ...f.ops] : f.ops });
    if (f.t === 'area') return cp(f.k, r, v, { cl: cl || 'c12', area: 1 });
    if (f.t === 'num') return cp(f.k, r, v, { cl, num: 1 });
    if (f.t === 'date' || f.t === 'time' || f.t === 'tel' || f.t === 'email' || f.t === 'url') return cp(f.k, r, v, { cl, t: f.t });
    if (f.t === 'bool') return '<label class="ck ' + (cl || 'c12') + '"><input type="checkbox" class="tog" name="' + f.k + '" id="f-' + f.k + '" value="1"' + (v ? ' checked' : '') + '>' + e(f.r) + '</label>';
    if (f.t === 'multi') { const xs = lista(f.de, null).concat((v || []).filter((x) => de(f.de, x) && de(f.de, x).ativo === false).map((x) => [x, nm(f.de, x)])); return '<fieldset class="c12"><legend class="r">' + e(f.r) + '</legend>' + (xs.length ? '<div class="chs">' + xs.map(([i, n]) => '<label class="ck"><input type="checkbox" name="' + f.k + '" value="' + e(i) + '"' + ((v || []).includes(i) ? ' checked' : '') + '>' + e(n) + '</label>').join('') + '</div>' : '<p class="peq mut">Ainda não há registos em ' + e((Object.values(REG).find((x) => x.col === f.de) || {}).t || f.de) + '.</p>') + '</fieldset>'; }
    if (f.t === 'docs') return '<div class="c12"><span class="r">' + e(f.r) + '</span><datalist id="dls">' + ops(f.ops.map((x) => [x, x])) + '</datalist>' + (v || []).map((d) => docLinha(d)).join('') + '<button type="button" class="t" data-a="doc-mais">+ Documento com validade</button></div>';
    if (f.t === 'fotos') return '<div class="c12"><span class="r">' + e(f.r) + '</span><div class="fxs" data-x="' + f.k + '"' + (/^Fotografia/.test(f.r) ? '' : ' data-f="1"') + '></div></div>';
    if (f.t === 'assin') return P.assH(f.k, f.r, v);
    return cp(f.k, r, v, { cl, at: (f.ops ? ' list="dl-' + f.k + '"' : '') + (f.ph ? ' placeholder="' + e(f.ph) + '"' : '') }) + (f.ops ? '<datalist id="dl-' + f.k + '">' + f.ops.map((x) => '<option value="' + e(x) + '">').join('') + '</datalist>' : '');
  };
  const texto = (f, o) => { const v = o[f.k]; if (v == null) return ''; if (f.t === 'ref') return nm(f.de, v); if (f.t === 'fase') return P.nomeFase(o.obra, v); if (f.t === 'multi') return v.map((x) => nm(f.de, x)).join(', '); if (f.t === 'date') return C.data(v); if (f.t === 'bool') return v ? 'Sim' : 'Não'; if (f.t === 'docs') return v.map((d) => d.n + (d.v ? ' até ' + C.data(d.v) : '')).join('; '); if (f.t === 'fotos') return v.length || ''; if (f.t === 'assin') return v ? 'assinado' : ''; if (f.t === 'sel') { const x = (f.ops || []).find((y) => Array.isArray(y) && y[0] === v); return x ? x[1] : v; } return v; };

  P.textoCampo = texto; P.colsDe = colsDe;

  // ---------- janela ----------
  J.reg = (k, id, pre, depois) => {
    const d = REG[k], ant = id ? de(d.col, id) : null; if (id && !ant) return avisar('Este registo já não existe.');
    const o = { ...(d.fixo || {}), ...(ant || pre || {}) }, cs = cmp(d, o), f = d.g === 'f';
    abrir('<h2>' + (typeof d.um === 'function' ? (ant ? 'Editar ' + d.um(o) : d.um(o)[0].toUpperCase() + d.um(o).slice(1)) : (ant ? 'Editar ' : f ? 'Nova ' : 'Novo ') + e(d.um)) + '</h2><div class="campos">' + cs.map((c) => P.campo(c, o)).join('') + '</div>' + (d.nota ? '<p class="peq mut" style="margin-top:12px">' + d.nota + '</p>' : '') + fim('Guardar', ant ? bt('apagar-reg', 'Apagar', 'mal', id).replace('data-a=', 'data-r="' + k + '" data-a=') : ''), (v) => {
      if (P.jan.ocupado) return erro('Aguarde: há ficheiros a ser enviados.');
      const n = { criado: hoje(), ...o }; let mau = '';
      cs.forEach((c) => { if (mau || c.t === 'tit') return; if (c.iva) { mau = P.guardaIva(c, v, n) || (c.req && n[c.k] == null ? 'Falta preencher «' + c.nome + '».' : ''); return; } let x = v[c.k]; if (c.t === 'fotos') x = P.jan.x[c.k] || []; else if (c.t === 'docs') x = $$('.docl', dlg).map((l) => ({ n: $('[data-dn]', l).value.trim(), v: $('[data-dv]', l).value })).filter((y) => y.n || y.v); else if (c.t === 'multi') x = x || []; else if (c.t === 'bool') x = !!(x && x.length); else if (c.t === 'num') { const q = C.quant(x); if (x && (q == null || (q < 0 && !c.neg))) mau = '«' + c.r + '» não é um número válido.'; x = q; } if (c.t === 'docs' && x.some((y) => !y.n)) mau = 'Há um documento sem nome.'; if (c.req && (x == null || x === '' || (Array.isArray(x) && !x.length))) mau = 'Falta preencher «' + c.r + '».'; n[c.k] = x; });
      if (mau) return erro(mau); n.id = (ant && ant.id) || S.id(); n.exemplo = undefined; const r = d.antes && d.antes(n, ant); if (typeof r === 'string') return erro(r);
      S.put(d.col, n); if (d.depois) d.depois(n, ant); fechar(); P.ver(); if (depois) depois(n); return true;
    });
    P.jan.x = {}; cs.filter((c) => c.t === 'fotos').forEach((c) => { P.jan.x[c.k] = [...(o[c.k] || [])]; }); P.jan.rec = ['reg', [k, id || '', pre || null]]; desX(); P.assinar();
    const ob = $('#f-obra', dlg), fs = $('#f-fase', dlg); if (ob && fs) ob.addEventListener('change', () => { fs.innerHTML = ops(opsFase(ob.value), ''); });
    if (d.ligar) d.ligar(o);
  };
  P.redesX = desX;
  A.reg = (b) => J.reg(b.dataset.r, b.dataset.id, b.dataset.pre ? JSON.parse(b.dataset.pre) : null);
  A['apagar-reg'] = (b) => { const d = REG[b.dataset.r], o = de(d.col, b.dataset.id), n = d.preso && d.preso(o); if (n) return erro(n); S.del(d.col, o.id); if (d.apagado) d.apagado(o); fechar(); P.ver(); avisar('Registo apagado.', () => { S.put(d.col, o); P.ver(); }); };
  const maiusc = (t) => t[0].toUpperCase() + t.slice(1);
  P.novo = (k, t, pre, cl = '') => '<button type="button" class="' + cl + '" data-a="reg" data-r="' + k + '"' + (pre ? ' data-pre="' + e(JSON.stringify(pre)) + '"' : '') + '>' + e(t || '+ ' + maiusc(typeof REG[k].um === 'function' ? 'movimento' : REG[k].um)) + '</button>';
  P.ed = (k, o, t) => '<button type="button" class="t" data-a="reg" data-r="' + k + '" data-id="' + e(o.id) + '">' + (e(t) || 'Sem nome') + '</button>';

  // ---------- lista ----------
  const itens = (P.itens = (k) => { const d = REG[k]; return S.lista(d.col).filter((o) => !d.so || d.so(o)); });
  P.tabela = (k, xs, sem = []) => { const d = REG[k], cs = colsDe(d).filter((c) => !sem.includes(c[2]) && !sem.includes(c[0])); return xs.length ? tab(cs.map((c) => c[0]), xs.map((o) => cs.map((c) => c[1](o)))) : '<p class="mut">Nada registado.</p>'; };
  P.ordenar = (k, xs) => { const f = REG[k].ord || ((o) => o.nome || ''), s = REG[k].cresce ? 1 : -1; return [...xs].sort((a, b) => s * String(f(a)).localeCompare(String(f(b)), 'pt')); };
  P.filtrados = (k) => { const d = REG[k], cs = cmp(d); return P.ordenar(k, itens(k).filter((o) => (!ui.f1 || !d.f1 || d.f1[2](o) === ui.f1 || (d.f1[3] && d.f1[3](o, ui.f1))) && (!ui.f2 || o[d.f2 ? d.f2[2] : 'obra'] === ui.f2) && tem(ui.q, ...cs.map((c) => (c.t === 'fotos' || c.t === 'tit' ? '' : texto(c, o)))))); };
  P.registar = (k, d) => {
    REG[k] = d; d.gen = d.gen || d.um;
    V[k] = () => { const n = itens(k).length, cs = cmp(d), f2 = d.f2 ? [[['', d.f2[0]], ...d.f2[1]()], d.f2[3] || d.f2[0]] : cs.some((c) => c.k === 'obra') ? [[['', 'Todas as obras'], ...P.obrasOps('', true)], 'Obra'] : []; return cab(d.t, d.sub || qt(n, 'registo', 'registos'), (d.bts ? d.bts() : '') + P.novo(k, null, null, 'p')) + (d.nums && n ? d.nums() : '') + (n ? filtros(d.f1 ? [['', d.f1[0]], ...d.f1[1]()] : [['', 'Tudo']], d.f1 ? d.f1[0] : 'Filtro', ...f2) : vazio(d.vz || 'Ainda não há registos', d.vp || '', P.novo(k, null, null, 'p'))); };
    R[k] = () => { const xs = P.filtrados(k); return xs.length ? P.tabela(k, xs.slice(0, 400)) + (xs.length > 400 ? '<p class="mut peq">São mostrados 400 de ' + xs.length + '. Use a procura para ver os outros.</p>' : '') : '<p class="mut">Nada corresponde à procura.</p>'; };
  };
  // O PDF leva as colunas que se veem na lista, sem os botões.
  const soTexto = (h) => { const x = document.createElement('div'); x.innerHTML = String(h == null ? '' : h).replace(/<br\s*\/?>/g, ' '); x.querySelectorAll('button:not(.t),svg,input,select').forEach((y) => y.remove()); return x.textContent.replace(/\s+/g, ' ').trim(); };
  A['pdf-reg'] = (b) => { const k = P.rota()[0], d = REG[k], cs = colsDe(d).filter((c) => c[0] && c[0] !== '#'), xs = P.filtrados(k); if (!xs.length) return avisar('Não há nada para pôr no PDF.'); P.pdf(b, k + '-' + hoje() + '.pdf', () => ({ titulo: d.t, info: [C.data(hoje()), qt(xs.length, 'registo', 'registos')], deitado: cs.length > 6, blocos: [{ t: 'tabela', cab: cs.map((c) => c[0]), linhas: xs.map((o) => cs.map((c) => soTexto(c[1](o)))), tam: cs.length > 8 ? 7 : 8.5 }] })); };
  A['csv-reg'] = () => { const k = P.rota()[0], d = REG[k], cs = cmp(d).filter((c) => !['fotos', 'assin', 'tit'].includes(c.t)); P.dar(k + '-' + hoje() + '.xlsx', P.xlsx(d.t, [...cs.flatMap((c) => [{ h: c.r, f: c.t === 'num' ? 'n2' : c.t === 'date' ? 'data' : 'txt' }, ...(c.iva ? [{ h: c.nome + ': IVA (%)', f: 'n2' }, { h: (c.nf || c.nome) + ' com IVA (€)', f: 'n2' }] : [])]), ...(P.semContas() ? [] : d.extraCsv || []).map((x) => ({ h: x[0], f: 'n2' }))], P.filtrados(k).map((o) => [...cs.flatMap((c) => [c.t === 'num' || c.t === 'date' ? o[c.k] ?? '' : texto(c, o), ...(c.iva ? (o[c.k] == null ? ['', ''] : P.ivaE(c, o)) : [])]), ...(P.semContas() ? [] : d.extraCsv || []).map((x) => x[1](o))]))); };
}
