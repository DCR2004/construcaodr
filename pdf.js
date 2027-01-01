// ConstruçãoDR — orçamento em PDF para o cliente. Nunca mostra custos nem margens.
(function () {
  const C = CALC, script = (src) => new Promise((ok, mal) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => mal(new Error('Não foi possível carregar o gerador de PDF.')); document.head.append(s); });
  const b64 = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(u); const b = new Uint8Array(await r.arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode.apply(null, b.subarray(i, i + 32768)); return btoa(s); };
  let libs = null, letra = null;
  const preparar = () => (libs = libs || (async () => { await script('vendor/jspdf.umd.min.js'); await script('vendor/jspdf.plugin.autotable.min.js'); try { letra = await Promise.all([b64('vendor/DejaVuSansCondensed.ttf'), b64('vendor/DejaVuSansCondensed-Bold.ttf')]); } catch (e) { letra = null; } })().catch((e) => { libs = null; throw e; }));
  // ---------- papel da empresa: logótipo, cabeçalho e rodapé (Definições › Cabeçalhos e rodapés) ----------
  const CZ = [90, 90, 90], COR = (h) => (/^#[0-9a-f]{6}$/i.test(h || '') ? [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) : [44, 143, 83]), claro = (c) => c.map((x) => Math.round(x + (255 - x) * 0.88));
  const tipoDe = (x) => x.tipo || (/encomenda|pedido de (material|preços)/i.test(x.titulo) ? 'compra' : /^(auto de medição|conta final)/i.test(x.titulo) ? 'auto' : /tempos de trabalho/i.test(x.titulo) ? 'equipa' : /verificação|diário|trabalho a mais|alteração|folha de|obra$/i.test(x.titulo) ? 'obra' : /conta-corrente/i.test(x.titulo) ? 'conta' : 'relatorio');
  const papel = (emp, tipo) => { const g = emp.doc || {}, p = (g.por || {})[tipo] || {}; return { pos: g.pos || 'lado', tam: g.tam || 'M', mostra: g.mostra || ['nome', 'morada', 'nif', 'contactos', 'alvara'], titulo: p.titulo, extra: p.extra || g.extra || '', rodape: p.rodape || g.rodape || '', cor: COR(g.cor), barra: g.barra !== false }; };
  const troca = (s, emp, v) => String(s || '').replace(/\{(\w+)\}/g, (t, k) => ({ empresa: emp.nome, nif: emp.nif, telefone: emp.telefone, email: emp.email, site: emp.site, morada: [emp.morada, emp.cp, emp.localidade].filter(Boolean).join(', '), iban: emp.iban, alvara: emp.alvara, documento: v.doc, data: C.data(C.dia()) }[k] ?? (/^(nif|telefone|email|site|iban|alvara)$/.test(k) ? '' : t)));
  const linhasEmp = (emp, p, doc) => { const q = (k) => p.mostra.includes(k); return [q('morada') && emp.morada, q('morada') && [emp.cp, emp.localidade].filter(Boolean).join(' '), q('nif') && emp.nif && 'NIF ' + emp.nif, q('contactos') && [emp.telefone, emp.email].filter(Boolean).join(' · '), q('site') && emp.site, q('alvara') && emp.alvara && 'Alvará ou certificado IMPIC: ' + emp.alvara, q('iban') && emp.iban && 'IBAN ' + emp.iban, ...troca(p.extra, emp, { doc }).split('\n').slice(0, 4)].filter(Boolean); };
  // Desenha o cabeçalho e devolve a altura a que começa o documento.
  const cabeca = (d, f, emp, p, o) => {
    const { tx, bloco } = f, { L, E, R } = o, W = R - E, lg = emp.logo && emp.logo.d ? emp.logo : null, nm = p.mostra.includes('nome') || !lg ? emp.nome || '' : ''; let y = p.barra ? 18 : 15; if (p.barra) { d.setFillColor(...p.cor); d.rect(0, 0, L, 5, 'F'); }
    const ls = linhasEmp(emp, p, o.doc), logo = (x, yy, mw, mh) => { const k = Math.min(mw / lg.w, mh / lg.h); d.addImage(lg.d, 'JPEG', x(lg.w * k), yy, lg.w * k, lg.h * k, 'logo', 'FAST'); return [lg.w * k, lg.h * k]; }, mh = { P: 12, M: 18, G: 27 }[p.tam] || 18;
    const direita = (yy, larg) => { const ti = bloco(o.titulo, larg, 14, 1); tx(ti, R, yy, { b: 1, s: 14, a: 'right', c: p.cor }); const inf = o.inf.filter(Boolean).flatMap((s) => bloco(s, larg)); if (inf.length) tx(inf, R, yy + ti.length * 5.6, { a: 'right' }); let h = ti.length * 5.6 + inf.length * 3.9; if (o.aviso) { tx(o.aviso, R, yy + h, { a: 'right', b: 1, c: p.cor }); h += 4; } return h; };
    if (p.pos === 'centro' || p.pos === 'faixa') {
      if (lg) { y -= 7; y += logo((w) => (L - w) / 2, y, p.pos === 'faixa' ? W : 90, p.pos === 'faixa' ? 38 : mh)[1] + 5.5; }
      if (p.pos === 'centro' || !lg) { if (nm) { const n = bloco(nm, W, 14, 1); tx(n, L / 2, y, { b: 1, s: 14, a: 'center' }); y += n.length * 5.6; } const t = bloco(ls.join(' · '), W - 20, 8.5); if (ls.length) { tx(t, L / 2, y, { s: 8.5, c: CZ, a: 'center' }); y += t.length * 3.7; } }
      y += 1; d.setDrawColor(200); d.line(E, y, R, y); y += 7; y += direita(y, W * 0.7) + 2; return y + 2;
    }
    const col = W * 0.54; let x = E, larg = col, hl = 0, yt = y; if (lg) { const [w, h] = logo(() => E, y - 7, p.pos === 'cima' ? col : 62, mh); if (p.pos === 'cima' || col - w - 5 < 42) { yt = y - 7 + h + 5.5; } else { x = E + w + 5; larg = col - w - 5; hl = h - 7; } }
    const n = nm ? bloco(nm, larg, 14, 1) : []; if (n.length) tx(n, x, yt, { b: 1, s: 14 }); const t = ls.flatMap((s) => bloco(s, larg, 8.5)); if (t.length) tx(t, x, yt + n.length * 5.6 - (n.length ? 0 : 1), { s: 8.5, c: CZ }); const he = yt - y + n.length * 5.6 + t.length * 3.7, hd = direita(y, W * 0.42);
    y += Math.max(he, hd, hl + 2, 12) + 3; d.setDrawColor(200); d.line(E, y, R, y); return y + 7;
  };
  // O nome do sistema vai em todas as páginas. Quando o site está publicado, leva à página de apresentação.
  const SITE = /^https:/.test(location.protocol) ? location.origin + location.pathname.replace(/[^/]*$/, '') : '', MARCA = 'Documento feito com ConstruçãoDR, gestão de empresas de construção' + (/github\.io$/.test(location.hostname) ? ' · ' + location.hostname + location.pathname.replace(/[^/]*$/, '').replace(/\/$/, '') : '');
  const rodape = (d, f, emp, p, o) => { const ls = f.bloco(troca(p.rodape, emp, { doc: o.doc }), o.R - o.E, 7.5).filter((s, i, a) => s || a.length > 1).slice(0, 5); return { h: p.rodape ? ls.length * 3.3 + 2 : 0, por: (nota) => { const n = d.getNumberOfPages(); for (let i = 1; i <= n; i++) { d.setPage(i); if (p.rodape) { const y = o.H - 11 - ls.length * 3.3; d.setDrawColor(215); d.line(o.E, y - 1, o.R, y - 1); f.tx(ls, o.L / 2, y + 2.6, { s: 7.5, a: 'center', c: CZ }); } f.tx(nota, o.E, o.H - 8.5, { s: 7.5, c: [120, 120, 120] }); f.tx(i + ' / ' + n, o.R, o.H - 8.5, { s: 7.5, a: 'right', c: [120, 120, 120] }); f.tx(MARCA, o.L / 2, o.H - 4.8, { s: 7, a: 'center', c: [120, 120, 120] }); if (SITE) { const w = d.getTextWidth(MARCA); d.link(o.L / 2 - w / 2, o.H - 7.4, w, 3.4, { url: SITE }); } } } }; };
  window.PAPEL_EMP = { troca, linhasEmp, papel, MARCA };

  window.PDF = async (o, cli, emp) => {
    await preparar();
    const d = new jspdf.jsPDF({ unit: 'mm', format: 'a4', putOnlyUsedFonts: true, compress: true });
    let F = 'helvetica'; if (letra) { F = 'DV'; [['normal', 0], ['bold', 1]].forEach(([e, i]) => { d.addFileToVFS('dv' + i + '.ttf', letra[i]); d.addFont('dv' + i + '.ttf', 'DV', e); }); }
    const P = papel(emp, 'orcamento'), E = 16, W = 178, cor = P.cor, cl = claro(cor), t = C.totais(o), A4 = { L: 210, H: 297, E, R: 194, doc: o.num }; let y;
    const tx = (s, x, yy, op = {}) => { d.setFont(F, op.b ? 'bold' : 'normal'); d.setFontSize(op.s || 9); d.setTextColor(...(op.c || [35, 35, 35])); d.text(s, x, yy, { align: op.a || 'left' }); };
    const bloco = (s, larg, tam, b) => { d.setFont(F, b ? 'bold' : 'normal'); d.setFontSize(tam || 9); return d.splitTextToSize(String(s == null ? '' : s), larg); };
    const pe = rodape(d, { tx, bloco }, emp, P, A4), cabe = (h) => { if (y + h > 278 - pe.h) { d.addPage(); y = 18; } };
    y = cabeca(d, { tx, bloco }, emp, P, { ...A4, titulo: P.titulo || 'Orçamento', inf: [o.num + (o.versao > 1 ? ' · versão ' + o.versao : ''), 'Data: ' + C.data(o.data), o.validade && 'Válido até: ' + C.data(o.validade)], aviso: o.estado === 'rascunho' ? 'RASCUNHO' : '' });
    const dc = cli ? [cli.morada, [cli.cp, cli.localidade].filter(Boolean).join(' '), cli.nif && 'NIF ' + cli.nif].filter(Boolean).flatMap((s) => bloco(s, 82)) : [], nc = bloco(cli ? cli.nome : 'Cliente por escolher', 82, 10), ti = bloco(o.titulo || '', 86, 10), lo = o.local ? bloco('Local: ' + o.local, 86) : [];
    tx('Cliente', E, y, { s: 8, c: [110, 110, 110] }); tx('Trabalho', 108, y, { s: 8, c: [110, 110, 110] });
    tx(nc, E, y + 5, { b: 1, s: 10 }); if (dc.length) tx(dc, E, y + 5 + nc.length * 4.4, {}); tx(ti, 108, y + 5, { b: 1, s: 10 }); if (lo.length) tx(lo, 108, y + 5 + ti.length * 4.4);
    y += 8 + Math.max(nc.length * 4.4 + dc.length * 3.9, ti.length * 4.4 + lo.length * 3.9) + 3;
    if (o.intro) { const x = bloco(o.intro, W); x.forEach((s) => { cabe(5); tx(s, E, y); y += 4; }); y += 3; }
    const corpo = [], det = o.detalhe !== 'capitulos', varias = t.taxas.length > 1;
    o.caps.forEach((c, i) => {
      corpo.push([{ content: (i + 1) + '. ' + (c.nome || 'Capítulo') + (C.dentro(c) ? '' : ' (opcional, não incluído no total)'), colSpan: det ? 4 : 1, styles: { fontStyle: 'bold', fillColor: cl } }, { content: C.eur(t.caps[i].venda), styles: { fontStyle: 'bold', halign: 'right', fillColor: cl } }]);
      if (det) c.linhas.forEach((l) => corpo.push(l.nota ? [{ content: l.nome, colSpan: 5, styles: { textColor: 90 } }] : [l.nome + (varias && !o.auto ? ' (IVA ' + C.fmt(l.iva == null ? o.taxa : l.iva, 0, 2) + '%)' : ''), C.fmt(l.q, 0, 3), l.un, C.eur(l.preco), C.eur(C.linha(l).venda)]));
      else corpo.push([{ content: c.linhas.filter((l) => l.nome).map((l) => l.nome).join('; '), colSpan: 2, styles: { textColor: 90 } }]);
    });
    d.autoTable({ startY: y, margin: { left: E, right: E, top: 16, bottom: 20 + pe.h }, head: [det ? ['Descrição', 'Qtd.', 'Un.', 'Preço un.', 'Total'] : ['Descrição', 'Total']], body: corpo, theme: 'plain', rowPageBreak: 'avoid', styles: { font: F, fontSize: 8.5, cellPadding: 1.7, textColor: 35, lineColor: 225, lineWidth: { bottom: 0.15 }, overflow: 'linebreak' }, headStyles: { fontStyle: 'bold', textColor: 255, fillColor: cor }, columnStyles: det ? { 1: { halign: 'right', cellWidth: 17 }, 2: { cellWidth: 13 }, 3: { halign: 'right', cellWidth: 27 }, 4: { halign: 'right', cellWidth: 29 } } : { 1: { halign: 'right', cellWidth: 32 } }, didParseCell: (h) => { if (h.section === 'head' && h.column.index !== 0 && h.column.index !== (det ? 2 : -1)) h.cell.styles.halign = 'right'; } });
    y = d.lastAutoTable.finalY + 7;
    const ls = []; if (t.desconto) ls.push(['Soma', C.eur(t.bruto)], ['Desconto (' + C.fmt(o.desconto, 0, 2) + '%)', '-' + C.eur(t.desconto)]);
    ls.push(['Total sem IVA', C.eur(t.liquido)]); if (!o.auto) t.taxas.forEach((x) => ls.push(['IVA ' + C.fmt(x.taxa, 0, 2) + '%' + (varias ? ' sobre ' + C.eur(x.base) : ''), C.eur(x.iva)]));
    cabe(ls.length * 5 + 14); ls.forEach(([a, b]) => { tx(a, 160, y, { a: 'right' }); tx(b, 194, y, { a: 'right' }); y += 5; });
    d.setDrawColor(...cor); d.line(108, y - 2.5, 194, y - 2.5); y += 3; tx('Total', 160, y, { a: 'right', b: 1, s: 12 }); tx(C.eur(t.total), 194, y, { a: 'right', b: 1, s: 12 }); y += 7;
    const op = C.opcoes(o); if (op.length) { cabe(6 + op.length * 4.6); tx('Opcionais, se os escolher (sem IVA' + (t.desconto ? ', antes do desconto' : '') + ')', 160, y, { a: 'right', s: 8.5, b: 1 }); y += 4.6; op.forEach((x) => { cabe(5); tx(x.c.nome || 'Capítulo', 160, y, { a: 'right', s: 8.5 }); tx(C.eur(x.venda), 194, y, { a: 'right', s: 8.5 }); y += 4.6; }); y += 3; }
    if (o.auto) { cabe(5); tx('IVA – autoliquidação', 194, y, { a: 'right' }); y += 6; }
    const pc = C.parcelas(o); if (pc.length) { cabe(10 + pc.length * 4.6); tx('Plano de pagamentos', E, y, { b: 1 }); y += 5; pc.forEach((p) => { cabe(5); tx(p.n + (p.d ? ' (' + p.d + (p.d === 1 ? ' dia' : ' dias') + ' depois da aprovação)' : ''), E, y, { s: 8.5 }); tx(C.fmt(p.p, 0, 2) + '%', 160, y, { a: 'right', s: 8.5 }); tx(C.eur(p.total), 194, y, { a: 'right', s: 8.5 }); y += 4.6; }); y += 4; }
    if (o.condicoes) { cabe(14); tx('Condições', E, y, { b: 1 }); y += 5; bloco(o.condicoes, W, 8.5).forEach((s) => { cabe(5); tx(s, E, y, { s: 8.5 }); y += 3.9; }); y += 4; }
    cabe(26); y += 8; tx('Aceito este orçamento', E, y, { b: 1 }); y += 13; d.setDrawColor(130); d.line(E, y, 100, y); d.line(116, y, 194, y); tx('Assinatura do cliente', E, y + 4, { s: 8, c: [110, 110, 110] }); tx('Data', 116, y + 4, { s: 8, c: [110, 110, 110] });
    pe.por(o.num + ' · Este documento não serve de fatura');
    d.setProperties({ title: 'Orçamento ' + o.num, author: emp.nome || '' });
    return d.output('blob');
  };
  // Documento geral: encomendas, autos, folhas de serviço, diário, mapas de horas e verificações.
  // blocos: {t:'titulo'|'texto', v} · {t:'pares', v:[[nome,valor]]} · {t:'tabela', cab, linhas, larg, marca} · {t:'totais', v} · {t:'fotos', v:[{src,w,h}]} · {t:'assin', v:[{nome,pontos,data}]}
  window.PDFDOC = async (x, emp) => {
    await preparar(); const deit = x.deitado, d = new jspdf.jsPDF({ unit: 'mm', format: 'a4', orientation: deit ? 'landscape' : 'portrait', putOnlyUsedFonts: true, compress: true });
    let F = 'helvetica'; if (letra) { F = 'DV'; [['normal', 0], ['bold', 1]].forEach(([e, i]) => { d.addFileToVFS('dv' + i + '.ttf', letra[i]); d.addFont('dv' + i + '.ttf', 'DV', e); }); }
    const L = deit ? 297 : 210, H = deit ? 210 : 297, E = 16, W = L - 32, R = L - 16, P = papel(emp, tipoDe(x)), cor = P.cor, cl = claro(cor), A4 = { L, H, E, R, doc: (x.info || [])[0] || x.titulo }; let y;
    const tx = (s, a, yy, op = {}) => { d.setFont(F, op.b ? 'bold' : 'normal'); d.setFontSize(op.s || 9); d.setTextColor(...(op.c || [35, 35, 35])); d.text(s, a, yy, { align: op.a || 'left' }); };
    const bloco = (s, larg, tam, b) => { d.setFont(F, b ? 'bold' : 'normal'); d.setFontSize(tam || 9); return d.splitTextToSize(String(s == null ? '' : s), larg); };
    const pe = rodape(d, { tx, bloco }, emp, P, A4), cabe = (h) => { if (y + h > H - 19 - pe.h) { d.addPage(); y = 18; } };
    y = cabeca(d, { tx, bloco }, emp, P, { ...A4, titulo: x.titulo, inf: x.info || [] });
    for (const b of x.blocos) {
      if (b.t === 'titulo') { cabe(18); tx(b.v, E, y, { b: 1, s: 11, c: cor }); y += 6; }
      if (b.t === 'texto' && b.v) { bloco(b.v, W).forEach((s) => { cabe(5); tx(s, E, y); y += 4.2; }); y += 3; }
      if (b.t === 'pares') { b.v.filter((p) => p[1]).forEach(([a, v]) => { const ls = bloco(v, W - 46); ls.forEach((s, i) => { cabe(5); if (!i) tx(a, E, y, { c: [100, 100, 100] }); tx(s, E + 46, y); y += 4.4; }); }); y += 3; }
      if (b.t === 'tabela') { if (!b.linhas.length) continue; const cs = {}; b.cab.forEach((c, i) => { cs[i] = { ...(c[0] === '#' ? { halign: 'right' } : {}), ...((b.larg || {})[i] ? { cellWidth: b.larg[i] } : {}) }; });
        d.autoTable({ startY: y, margin: { left: E, right: E, top: 16, bottom: 20 + pe.h }, head: [b.cab.map((c) => c.replace('#', ''))], body: b.linhas.map((l) => l.map((c) => (c == null ? '' : typeof c === 'object' ? c : String(c)))), theme: 'plain', rowPageBreak: 'avoid', styles: { font: F, fontSize: b.tam || 8.5, cellPadding: b.tam ? 1.1 : 1.7, textColor: 35, lineColor: 225, lineWidth: { bottom: 0.15 }, overflow: 'linebreak' }, headStyles: { fontStyle: 'bold', textColor: 255, fillColor: cor }, columnStyles: cs, didParseCell: (h) => { if (h.section === 'head' && b.cab[h.column.index][0] === '#') h.cell.styles.halign = 'right'; if (h.section === 'body' && b.marca && b.marca(h.row.index)) { h.cell.styles.fontStyle = 'bold'; h.cell.styles.fillColor = cl; } } }); y = d.lastAutoTable.finalY + 7; }
      if (b.t === 'totais') { cabe(b.v.length * 5.5 + 4); b.v.forEach(([a, v], i) => { const u = i === b.v.length - 1; if (u) { d.setDrawColor(...cor); d.line(R - 86, y - 3.5, R, y - 3.5); y += 1.5; } tx(a, R - 34, y, { a: 'right', b: u, s: u ? 11 : 9 }); tx(v, R, y, { a: 'right', b: u, s: u ? 11 : 9 }); y += 5.5; }); y += 4; }
      if (b.t === 'fotos') { const n = deit ? 4 : 3, lg = (W - (n - 1) * 4) / n; for (let i = 0; i < b.v.length; i += n) { const fs = b.v.slice(i, i + n), hs = fs.map((f) => Math.min(lg * f.h / f.w, 70)), h = Math.max(...hs); cabe(h + 5); fs.forEach((f, j) => { const hh = hs[j], ww = hh * f.w / f.h; d.addImage(f.src, 'JPEG', E + j * (lg + 4), y, Math.min(ww, lg), hh); }); y += h + 5; } }
      if (b.t === 'assin') { cabe(32); y += 4; const n = b.v.length, lg = (W - (n - 1) * 10) / n; b.v.forEach((a, i) => { const x0 = E + i * (lg + 10); if (a.pontos) { d.setDrawColor(20, 40, 90); d.setLineWidth(0.4); const f = Math.min(lg / 600, 18 / 200); a.pontos.split(';').forEach((t) => { const p = t.split(' ').map((q) => q.split(',').map(Number)); for (let k = 1; k < p.length; k++) d.line(x0 + p[k - 1][0] * f, y + p[k - 1][1] * f, x0 + p[k][0] * f, y + p[k][1] * f); }); d.setLineWidth(0.2); } d.setDrawColor(130); d.line(x0, y + 19, x0 + lg, y + 19); tx(a.nome + (a.data ? ' · ' + a.data : ''), x0, y + 23, { s: 8, c: [110, 110, 110] }); }); y += 28; }
    }
    pe.por((x.rodape || x.titulo) + (x.fiscal === false ? '' : ' · Este documento não serve de fatura'));
    d.setProperties({ title: x.titulo, author: emp.nome || '' }); return d.output('blob');
  };
})();
