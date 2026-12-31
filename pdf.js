// ConstruçãoDR — orçamento em PDF para o cliente. Nunca mostra custos nem margens.
(function () {
  const C = CALC, script = (src) => new Promise((ok, mal) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => mal(new Error('Não foi possível carregar o gerador de PDF.')); document.head.append(s); });
  const b64 = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(u); const b = new Uint8Array(await r.arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode.apply(null, b.subarray(i, i + 32768)); return btoa(s); };
  let libs = null, letra = null;
  const preparar = () => (libs = libs || (async () => { await script('vendor/jspdf.umd.min.js'); await script('vendor/jspdf.plugin.autotable.min.js'); try { letra = await Promise.all([b64('vendor/DejaVuSansCondensed.ttf'), b64('vendor/DejaVuSansCondensed-Bold.ttf')]); } catch (e) { letra = null; } })().catch((e) => { libs = null; throw e; }));
  window.PDF = async (o, cli, emp) => {
    await preparar();
    const d = new jspdf.jsPDF({ unit: 'mm', format: 'a4', putOnlyUsedFonts: true, compress: true });
    let F = 'helvetica'; if (letra) { F = 'DV'; [['normal', 0], ['bold', 1]].forEach(([e, i]) => { d.addFileToVFS('dv' + i + '.ttf', letra[i]); d.addFont('dv' + i + '.ttf', 'DV', e); }); }
    const E = 16, W = 178, cor = [44, 143, 83], t = C.totais(o); let y = 18;
    const tx = (s, x, yy, op = {}) => { d.setFont(F, op.b ? 'bold' : 'normal'); d.setFontSize(op.s || 9); d.setTextColor(...(op.c || [35, 35, 35])); d.text(s, x, yy, { align: op.a || 'left' }); };
    const bloco = (s, larg, tam) => { d.setFont(F, 'normal'); d.setFontSize(tam || 9); return d.splitTextToSize(String(s), larg); };
    const cabe = (h) => { if (y + h > 278) { d.addPage(); y = 18; } };
    d.setFillColor(...cor); d.rect(0, 0, 210, 5, 'F');
    const ne = bloco(emp.nome || '', 95, 15); tx(ne, E, y, { b: 1, s: 15 }); 
    const de = [emp.morada, [emp.cp, emp.localidade].filter(Boolean).join(' '), emp.nif && 'NIF ' + emp.nif, [emp.telefone, emp.email].filter(Boolean).join(' · '), emp.alvara && 'Alvará ou certificado IMPIC: ' + emp.alvara].filter(Boolean).flatMap((s) => bloco(s, 95, 8.5));
    tx(de, E, y + ne.length * 6, { s: 8.5, c: [90, 90, 90] });
    tx('Orçamento', 194, y, { b: 1, s: 15, a: 'right', c: cor });
    const inf = [o.num + (o.versao > 1 ? ' · versão ' + o.versao : ''), 'Data: ' + C.data(o.data), o.validade && 'Válido até: ' + C.data(o.validade)].filter(Boolean); tx(inf, 194, y + 6, { a: 'right' });
    if (o.estado === 'rascunho') tx('RASCUNHO', 194, y + 6 + inf.length * 4, { a: 'right', b: 1, c: cor });
    y += Math.max(ne.length * 6 + de.length * 3.7, 22) + 5;
    d.setDrawColor(200); d.line(E, y, E + W, y); y += 6;
    const dc = cli ? [cli.morada, [cli.cp, cli.localidade].filter(Boolean).join(' '), cli.nif && 'NIF ' + cli.nif].filter(Boolean).flatMap((s) => bloco(s, 82)) : [], nc = bloco(cli ? cli.nome : 'Cliente por escolher', 82, 10), ti = bloco(o.titulo || '', 86, 10), lo = o.local ? bloco('Local: ' + o.local, 86) : [];
    tx('Cliente', E, y, { s: 8, c: [110, 110, 110] }); tx('Trabalho', 108, y, { s: 8, c: [110, 110, 110] });
    tx(nc, E, y + 5, { b: 1, s: 10 }); if (dc.length) tx(dc, E, y + 5 + nc.length * 4.4, {}); tx(ti, 108, y + 5, { b: 1, s: 10 }); if (lo.length) tx(lo, 108, y + 5 + ti.length * 4.4);
    y += 8 + Math.max(nc.length * 4.4 + dc.length * 3.9, ti.length * 4.4 + lo.length * 3.9) + 3;
    if (o.intro) { const x = bloco(o.intro, W); x.forEach((s) => { cabe(5); tx(s, E, y); y += 4; }); y += 3; }
    const corpo = [], det = o.detalhe !== 'capitulos', varias = t.taxas.length > 1;
    o.caps.forEach((c, i) => {
      corpo.push([{ content: (i + 1) + '. ' + (c.nome || 'Capítulo'), colSpan: det ? 4 : 1, styles: { fontStyle: 'bold', fillColor: [231, 245, 236] } }, { content: C.eur(t.caps[i].venda), styles: { fontStyle: 'bold', halign: 'right', fillColor: [231, 245, 236] } }]);
      if (det) c.linhas.forEach((l) => corpo.push([l.nome + (varias && !o.auto ? ' (IVA ' + C.fmt(l.iva == null ? o.taxa : l.iva, 0, 2) + '%)' : ''), C.fmt(l.q, 0, 3), l.un, C.eur(l.preco), C.eur(C.linha(l).venda)]));
      else corpo.push([{ content: c.linhas.map((l) => l.nome).join('; '), colSpan: 2, styles: { textColor: 90 } }]);
    });
    d.autoTable({ startY: y, margin: { left: E, right: E, top: 16, bottom: 20 }, head: [det ? ['Descrição', 'Qtd.', 'Un.', 'Preço un.', 'Total'] : ['Descrição', 'Total']], body: corpo, theme: 'plain', rowPageBreak: 'avoid', styles: { font: F, fontSize: 8.5, cellPadding: 1.7, textColor: 35, lineColor: 225, lineWidth: { bottom: 0.15 }, overflow: 'linebreak' }, headStyles: { fontStyle: 'bold', textColor: 255, fillColor: cor }, columnStyles: det ? { 1: { halign: 'right', cellWidth: 17 }, 2: { cellWidth: 13 }, 3: { halign: 'right', cellWidth: 27 }, 4: { halign: 'right', cellWidth: 29 } } : { 1: { halign: 'right', cellWidth: 32 } }, didParseCell: (h) => { if (h.section === 'head' && h.column.index !== 0 && h.column.index !== (det ? 2 : -1)) h.cell.styles.halign = 'right'; } });
    y = d.lastAutoTable.finalY + 7;
    const ls = []; if (t.desconto) ls.push(['Soma', C.eur(t.bruto)], ['Desconto (' + C.fmt(o.desconto, 0, 2) + '%)', '-' + C.eur(t.desconto)]);
    ls.push(['Total sem IVA', C.eur(t.liquido)]); if (!o.auto) t.taxas.forEach((x) => ls.push(['IVA ' + C.fmt(x.taxa, 0, 2) + '%' + (varias ? ' sobre ' + C.eur(x.base) : ''), C.eur(x.iva)]));
    cabe(ls.length * 5 + 14); ls.forEach(([a, b]) => { tx(a, 160, y, { a: 'right' }); tx(b, 194, y, { a: 'right' }); y += 5; });
    d.setDrawColor(...cor); d.line(108, y - 2.5, 194, y - 2.5); y += 3; tx('Total', 160, y, { a: 'right', b: 1, s: 12 }); tx(C.eur(t.total), 194, y, { a: 'right', b: 1, s: 12 }); y += 7;
    if (o.auto) { cabe(5); tx('IVA – autoliquidação', 194, y, { a: 'right' }); y += 6; }
    if (o.condicoes) { cabe(14); tx('Condições', E, y, { b: 1 }); y += 5; bloco(o.condicoes, W, 8.5).forEach((s) => { cabe(5); tx(s, E, y, { s: 8.5 }); y += 3.9; }); y += 4; }
    cabe(26); y += 8; tx('Aceito este orçamento', E, y, { b: 1 }); y += 13; d.setDrawColor(130); d.line(E, y, 100, y); d.line(116, y, 194, y); tx('Assinatura do cliente', E, y + 4, { s: 8, c: [110, 110, 110] }); tx('Data', 116, y + 4, { s: 8, c: [110, 110, 110] });
    const n = d.getNumberOfPages(); for (let i = 1; i <= n; i++) { d.setPage(i); tx(o.num + ' · Este documento não serve de fatura', E, 290, { s: 7.5, c: [120, 120, 120] }); tx(i + ' / ' + n, 194, 290, { s: 7.5, a: 'right', c: [120, 120, 120] }); }
    d.setProperties({ title: 'Orçamento ' + o.num, author: emp.nome || '' });
    return d.output('blob');
  };
  // Documento geral: encomendas, autos, folhas de serviço, diário, mapas de horas e verificações.
  // blocos: {t:'titulo'|'texto', v} · {t:'pares', v:[[nome,valor]]} · {t:'tabela', cab, linhas, larg, marca} · {t:'totais', v} · {t:'fotos', v:[{src,w,h}]} · {t:'assin', v:[{nome,pontos,data}]}
  window.PDFDOC = async (x, emp) => {
    await preparar(); const deit = x.deitado, d = new jspdf.jsPDF({ unit: 'mm', format: 'a4', orientation: deit ? 'landscape' : 'portrait', putOnlyUsedFonts: true, compress: true });
    let F = 'helvetica'; if (letra) { F = 'DV'; [['normal', 0], ['bold', 1]].forEach(([e, i]) => { d.addFileToVFS('dv' + i + '.ttf', letra[i]); d.addFont('dv' + i + '.ttf', 'DV', e); }); }
    const L = deit ? 297 : 210, H = deit ? 210 : 297, E = 16, W = L - 32, R = L - 16, cor = [44, 143, 83]; let y = 18;
    const tx = (s, a, yy, op = {}) => { d.setFont(F, op.b ? 'bold' : 'normal'); d.setFontSize(op.s || 9); d.setTextColor(...(op.c || [35, 35, 35])); d.text(s, a, yy, { align: op.a || 'left' }); };
    const bloco = (s, larg, tam, b) => { d.setFont(F, b ? 'bold' : 'normal'); d.setFontSize(tam || 9); return d.splitTextToSize(String(s == null ? '' : s), larg); };
    const cabe = (h) => { if (y + h > H - 19) { d.addPage(); y = 18; } };
    d.setFillColor(...cor); d.rect(0, 0, L, 5, 'F');
    const ne = bloco(emp.nome || '', W * 0.52, 14, 1); tx(ne, E, y, { b: 1, s: 14 });
    const de = [emp.morada, [emp.cp, emp.localidade].filter(Boolean).join(' '), emp.nif && 'NIF ' + emp.nif, [emp.telefone, emp.email].filter(Boolean).join(' · ')].filter(Boolean).flatMap((s) => bloco(s, W * 0.52, 8.5)); if (de.length) tx(de, E, y + ne.length * 5.6, { s: 8.5, c: [90, 90, 90] });
    const ti = bloco(x.titulo, W * 0.44, 14, 1); tx(ti, R, y, { b: 1, s: 14, a: 'right', c: cor }); const inf = (x.info || []).filter(Boolean).flatMap((s) => bloco(s, W * 0.44)); if (inf.length) tx(inf, R, y + ti.length * 5.6, { a: 'right' });
    y += Math.max(ne.length * 5.6 + de.length * 3.7, ti.length * 5.6 + inf.length * 3.9, 12) + 4; d.setDrawColor(200); d.line(E, y, R, y); y += 7;
    for (const b of x.blocos) {
      if (b.t === 'titulo') { cabe(18); tx(b.v, E, y, { b: 1, s: 11, c: cor }); y += 6; }
      if (b.t === 'texto' && b.v) { bloco(b.v, W).forEach((s) => { cabe(5); tx(s, E, y); y += 4.2; }); y += 3; }
      if (b.t === 'pares') { b.v.filter((p) => p[1]).forEach(([a, v]) => { const ls = bloco(v, W - 46); ls.forEach((s, i) => { cabe(5); if (!i) tx(a, E, y, { c: [100, 100, 100] }); tx(s, E + 46, y); y += 4.4; }); }); y += 3; }
      if (b.t === 'tabela') { if (!b.linhas.length) continue; const cs = {}; b.cab.forEach((c, i) => { cs[i] = { ...(c[0] === '#' ? { halign: 'right' } : {}), ...((b.larg || {})[i] ? { cellWidth: b.larg[i] } : {}) }; });
        d.autoTable({ startY: y, margin: { left: E, right: E, top: 16, bottom: 20 }, head: [b.cab.map((c) => c.replace('#', ''))], body: b.linhas.map((l) => l.map((c) => (c == null ? '' : typeof c === 'object' ? c : String(c)))), theme: 'plain', rowPageBreak: 'avoid', styles: { font: F, fontSize: b.tam || 8.5, cellPadding: b.tam ? 1.1 : 1.7, textColor: 35, lineColor: 225, lineWidth: { bottom: 0.15 }, overflow: 'linebreak' }, headStyles: { fontStyle: 'bold', textColor: 255, fillColor: cor }, columnStyles: cs, didParseCell: (h) => { if (h.section === 'head' && b.cab[h.column.index][0] === '#') h.cell.styles.halign = 'right'; if (h.section === 'body' && b.marca && b.marca(h.row.index)) { h.cell.styles.fontStyle = 'bold'; h.cell.styles.fillColor = [231, 245, 236]; } } }); y = d.lastAutoTable.finalY + 7; }
      if (b.t === 'totais') { cabe(b.v.length * 5.5 + 4); b.v.forEach(([a, v], i) => { const u = i === b.v.length - 1; if (u) { d.setDrawColor(...cor); d.line(R - 86, y - 3.5, R, y - 3.5); y += 1.5; } tx(a, R - 34, y, { a: 'right', b: u, s: u ? 11 : 9 }); tx(v, R, y, { a: 'right', b: u, s: u ? 11 : 9 }); y += 5.5; }); y += 4; }
      if (b.t === 'fotos') { const n = deit ? 4 : 3, lg = (W - (n - 1) * 4) / n; for (let i = 0; i < b.v.length; i += n) { const fs = b.v.slice(i, i + n), hs = fs.map((f) => Math.min(lg * f.h / f.w, 70)), h = Math.max(...hs); cabe(h + 5); fs.forEach((f, j) => { const hh = hs[j], ww = hh * f.w / f.h; d.addImage(f.src, 'JPEG', E + j * (lg + 4), y, Math.min(ww, lg), hh); }); y += h + 5; } }
      if (b.t === 'assin') { cabe(32); y += 4; const n = b.v.length, lg = (W - (n - 1) * 10) / n; b.v.forEach((a, i) => { const x0 = E + i * (lg + 10); if (a.pontos) { d.setDrawColor(20, 40, 90); d.setLineWidth(0.4); const f = Math.min(lg / 600, 18 / 200); a.pontos.split(';').forEach((t) => { const p = t.split(' ').map((q) => q.split(',').map(Number)); for (let k = 1; k < p.length; k++) d.line(x0 + p[k - 1][0] * f, y + p[k - 1][1] * f, x0 + p[k][0] * f, y + p[k][1] * f); }); d.setLineWidth(0.2); } d.setDrawColor(130); d.line(x0, y + 19, x0 + lg, y + 19); tx(a.nome + (a.data ? ' · ' + a.data : ''), x0, y + 23, { s: 8, c: [110, 110, 110] }); }); y += 28; }
    }
    const n = d.getNumberOfPages(); for (let i = 1; i <= n; i++) { d.setPage(i); tx((x.rodape || x.titulo) + (x.fiscal === false ? '' : ' · Este documento não serve de fatura'), E, H - 7, { s: 7.5, c: [120, 120, 120] }); tx(i + ' / ' + n, R, H - 7, { s: 7.5, a: 'right', c: [120, 120, 120] }); }
    d.setProperties({ title: x.titulo, author: emp.nome || '' }); return d.output('blob');
  };
})();
