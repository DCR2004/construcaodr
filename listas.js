// ConstruçãoDR — todas as listas: ordenar por coluna e tirar para PDF ou Excel o que está à vista.
{
  const P = APP, { $, $$, A, avisar, hoje, qt } = P, C = CALC, ecra = $('#ecra');
  const celula = (td) => {
    // Os nomes que abrem um registo são botões: contam como texto. Os botões de uma coluna sem título são ações.
    const th = td.closest('table').tHead.rows[0].cells[td.cellIndex], acao = td.cellIndex > 0 && !(th && th.textContent.trim());
    const x = td.cloneNode(true), or = $$('input,select,textarea', td);
    $$('input,select,textarea', x).forEach((i, n) => { const o = or[n]; i.replaceWith(o.type === 'checkbox' ? (o.checked ? 'sim' : '') : o.tagName === 'SELECT' ? (o.selectedOptions[0] || {}).text || '' : o.value); });
    $$('button', x).forEach((b) => { if (acao || !b.classList.contains('t') || b.classList.contains('mal')) b.remove(); }); $$('.est + .est', x).forEach((b) => b.before(' · ')); $$('br', x).forEach((b) => b.replaceWith(' · '));
    return x.textContent.replace(/\s+/g, ' ').replace(/^[ ·]+|[ ·]+$/g, '').trim();
  };
  const DATA = /^(\d\d)\/(\d\d)\/(\d{4})/, NUM = /^[−–-]?[\d\s.]*\d(,\d+)?\s*(€|%|h|km|t|kg)?$/;
  const numero = (t) => { if (!NUM.test(t)) return null; const m = t.replace(/[€%hkmtg\s.]/g, '').replace(/[−–]/, '-').replace(',', '.'); return m === '' || isNaN(m) ? null : +m; };
  const iso = (t) => { const m = DATA.exec(t); return m ? m[3] + '-' + m[2] + '-' + m[1] : ''; };
  const linhasT = (t) => [...t.tBodies[0].rows], totalR = (r) => /^(Total|Ano)\b/.test(r.textContent.trim()) || !!r.querySelector('td[colspan]');

  // ---------- ordenar ----------
  const ST = {}, chave = (t) => location.hash + '|' + [...t.tHead.rows[0].cells].map((c) => c.textContent).join('|');
  const serve = (t) => t.tHead && t.tBodies[0] && linhasT(t).length > 2 && !t.querySelector('input,select,textarea');
  const ordena = (t) => {
    const s = ST[chave(t)], rs = linhasT(t); rs.forEach((r, i) => { if (r.dataset.o == null) r.dataset.o = i; });
    [...t.tHead.rows[0].cells].forEach((c, i) => { if (s && s.i === i) c.setAttribute('aria-sort', s.d > 0 ? 'ascending' : 'descending'); else c.removeAttribute('aria-sort'); });
    const v = (r) => { const x = celula(r.cells[s.i]); return iso(x) || (numero(x) ?? x); }, por = (a, b) => a.dataset.o - b.dataset.o, fixas = rs.filter(totalR).sort(por), xs = rs.filter((r) => !totalR(r)).map((r) => [r, s ? v(r) : 0]);
    xs.sort(([a, x], [b, y]) => { if (!s) return por(a, b); if (x === '' || y === '') return (x === '') - (y === '') || por(a, b); return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'pt', { numeric: true })) * s.d || por(a, b); });
    t.tBodies[0].append(...xs.map((x) => x[0]), ...fixas);
  };
  const OP = { childList: true, subtree: true }, obs = new MutationObserver(() => prepara());
  const prepara = () => {
    obs.disconnect();
    $$('table.stack', ecra).filter(serve).forEach((t) => { if (t.classList.contains('ord')) return; t.classList.add('ord'); [...t.tHead.rows[0].cells].forEach((c) => { const n = c.textContent.trim(); if (n) { c.tabIndex = 0; c.title = 'Ordenar por ' + n.toLowerCase(); } }); if (ST[chave(t)]) ordena(t); });
    obs.observe(ecra, OP);
  };
  obs.observe(ecra, OP);
  const toca = (ev) => {
    const c = ev.target.closest('table.ord thead th[tabindex]'); if (!c || (ev.type === 'keydown' && !['Enter', ' '].includes(ev.key))) return; ev.preventDefault();
    const t = c.closest('table'), k = chave(t), i = c.cellIndex, s = ST[k]; if (!s || s.i !== i) ST[k] = { i, d: 1 }; else if (s.d > 0) s.d = -1; else ST[k] = null;
    obs.disconnect(); ordena(t); obs.observe(ecra, OP);
  };
  ecra.addEventListener('click', toca); ecra.addEventListener('keydown', toca);

  // ---------- PDF e Excel das listas que não são registos ----------
  const FORA = ['painel', 'relatorios', 'cargos', 'importar', 'copias', 'empresa', 'acessos', 'eu', 'opcoes', 'cabecalhos', 'automacoes', 'plano', 'agenda', 'ponto', 'consumos'];
  P.temTab = (r) => !FORA.includes(r) && (['historico', 'mapa'].includes(r) || $$('table.stack', ecra).length > 0);
  const titulo = () => { const h = $('#fixo h1') || $('h1', ecra); return h ? h.textContent.trim() : 'Lista'; };
  const quadros = () => $$('table.stack', ecra).filter((t) => t.tHead && t.tBodies[0] && linhasT(t).length).map((t) => {
    const cab = [...t.tHead.rows[0].cells].map((c) => ({ h: c.textContent.trim(), n: c.classList.contains('n') })), rs = linhasT(t).map((r) => cab.map((_, i) => (r.cells[i] ? celula(r.cells[i]) : '')));
    const us = cab.map((c, i) => i).filter((i) => rs.some((r) => r[i]) || (cab[i].h && !linhasT(t).some((r) => r.cells[i] && r.cells[i].children.length))), s = t.closest('section,.card'), h = s && $('h2,h3', s);
    return { t: h ? h.textContent.trim() : '', cab: us.map((i) => cab[i]), rs: rs.map((r) => us.map((i) => r[i])) };
  });
  const nomeF = () => P.rota()[0] + '-' + hoje(), nada = () => avisar('Não há nada nesta lista para exportar.');
  A['pdf-tab'] = (b) => {
    const q = quadros(); if (!q.length) return nada(); const n = q.reduce((a, x) => a + x.rs.length, 0), mx = Math.max(...q.map((x) => x.cab.length));
    P.pdf(b, nomeF() + '.pdf', () => ({ titulo: titulo(), info: [C.data(hoje()), qt(n, 'linha', 'linhas')], fiscal: false, deitado: mx > 6, blocos: q.flatMap((x) => [...(x.t && x.t !== titulo() ? [{ t: 'titulo', v: x.t }] : []), { t: 'tabela', cab: x.cab.map((c) => (c.n ? '#' : '') + c.h), linhas: x.rs, tam: mx > 10 ? 6 : mx > 8 ? 7 : 8.5 }]) }));
  };
  A['csv-tab'] = () => {
    const q = quadros(), nomes = {}; if (!q.length) return nada();
    const folha = (x) => {
      const tipo = x.cab.map((c, i) => { const vs = x.rs.map((r) => r[i]).filter((v) => v && v !== '–'); if (!vs.length) return 'txt'; if (vs.every((v) => DATA.test(v) && v.length === 10)) return 'data'; return c.n && vs.every((v) => numero(v) != null && !/[hkmtg]$/.test(v)) ? (vs.every((v) => /€$/.test(v)) ? 'eur' : 'n2') : 'txt'; });
      let nome = (x.t || titulo()).replace(/[^\p{L}\p{N} .,-]/gu, ' ').slice(0, 26).trim(); nomes[nome] = (nomes[nome] || 0) + 1; if (nomes[nome] > 1) nome += ' ' + nomes[nome];
      return { nome, titulo: x.t || titulo(), subtitulo: (P.emp().nome || '') + ' · ' + C.data(hoje()), cols: x.cab.map((c, i) => ({ h: c.h + (tipo[i] === 'n2' && x.rs.some((r) => /%$/.test(r[i])) ? ' (%)' : ''), f: tipo[i] })), rows: x.rs.map((r) => r.map((v, i) => (tipo[i] === 'txt' ? v : !v || v === '–' ? '' : tipo[i] === 'data' ? iso(v) : numero(v)))), cru: 1 };
    };
    P.dar(nomeF() + '.xlsx', XL.livro(q.map(folha), { titulo: titulo() }));
  };

  // ---------- sem servidor, os dados só existem neste navegador ----------
  const am = P.avisosMais;
  P.avisosMais = () => {
    const xs = am(); if (S.modo !== 'local' || S.demo) return xs; let d = ''; try { d = localStorage.getItem('construcaodr:copia') || ''; } catch (x) { d = ''; }
    if (d && C.dias(d, hoje()) < 30) return xs; const n = S.COLS.reduce((a, c) => a + S.lista(c).filter((o) => !o.exemplo).length, 0);
    return n < 20 ? xs : [...xs, { n: 'w', h: '<a href="#copias">Cópia de segurança:</a> ' + (d ? 'a última foi em ' + C.data(d) : 'ainda não fez nenhuma') + '. Os dados estão só neste navegador.' }];
  };
}
