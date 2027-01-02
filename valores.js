// ConstruçãoDR — valores com IVA: onde se regista um valor há sempre preço sem IVA, percentagem do IVA e valor final. Escreve-se qualquer um e os outros acertam-se.
{
  const P = APP, { $, $$, e, emp, dlg } = P, C = CALC;
  const taxa0 = (P.taxa0 = () => (emp().taxa == null ? 23 : emp().taxa)), n = (v) => (v == null ? '' : C.fmt(v, 2, 6)), r4 = (v) => Math.round(v * 1e4) / 1e4, r6 = (v) => Math.round(v * 1e6) / 1e6;
  const final = (u, t, q, tem) => (u == null ? null : tem ? C.comIva(C.r2((q || 1) * u), t) : r4(u * (1 + (t || 0) / 100)));
  // k: nome do campo do valor; a taxa vai em «txk» (ou k + 'T') e o final em k + 'F'.
  // o.qtd: tem quantidade própria (k + 'Q'); o.q: usa a quantidade de outro campo da janela.
  P.trio = (k, nome, v, o = {}) => {
    const q = o.qtd ? o.Q || 1 : o.q ? o.qv : 1, t = o.tx == null || o.tx === '' ? taxa0() : o.tx, tem = !!(o.qtd || o.q), u = v == null || v === '' ? null : !o.qtd ? v : o.U != null && C.r2(q * o.U) === C.r2(v) ? o.U : r6(v / q), f = o.fv != null ? o.fv : final(u, t, q, tem);
    const c = (s, r, val, tv) => '<label for="f-' + s + '"><span>' + e(r) + '</span><input id="f-' + s + '" name="' + s + '" data-tv="' + tv + '" type="text" inputmode="decimal" value="' + e(val) + '"' + (o.dis || (o.txdis && tv === 't') ? ' disabled' : '') + (tv === 'u' && o.ph ? ' placeholder="' + e(o.ph) + '"' : '') + '></label>';
    return '<div class="c12 trio' + (o.qtd ? ' q4' : '') + '"' + (o.q ? ' data-q="' + e(o.q) + '"' : '') + '>' + (o.qtd ? c(k + 'Q', 'Quantidade', C.fmt(q, 0, 4), 'q') : '') + c(k, nome + ' sem IVA (€)' + (o.req ? ' *' : ''), n(u), 'u') + c(o.txk || k + 'T', 'IVA (%)', C.fmt(t, 0, 2), 't') + c(k + 'F', (o.nf || nome) + ' com IVA (€)', f == null ? '' : C.fmt(f, 2, tem ? 2 : 4), 'f') + '</div>';
  };
  // Lê os três campos. base: sem IVA, já multiplicada pela quantidade própria; fin: o valor final que está escrito.
  P.leTrio = (v, k, o = {}) => {
    const nm = o.nome || 'Valor', le = (x, r) => { const y = C.num(x); if (x && (y == null || (y < 0 && !o.neg))) throw new Error('«' + r + '» não é um número válido.'); return y; };
    try { const u = le(v[k], nm + ' sem IVA'), t = le(v[o.txk || k + 'T'], 'IVA') || 0, q = o.qtd ? le(v[k + 'Q'], 'Quantidade') : 1, f = le(v[k + 'F'], (o.nf || nm) + ' com IVA'); if (t > 100) throw new Error('O IVA não pode passar de 100%.'); if (o.qtd && !(q > 0)) throw new Error('A quantidade tem de ser maior do que zero.'); return { u, t, q, base: u == null ? null : o.qtd ? C.r2(q * u) : u, fin: f }; } catch (x) { return { erro: x.message }; }
  };
  const acerta = (d, veio) => {
    const g = (k) => $('[data-tv=' + k + ']', d), u = g('u'), f = g('f'), qi = g('q') || (d.dataset.q && $('#f-' + d.dataset.q, dlg)), q = qi ? C.quant(qi.value) || 1 : 1, tx = C.num(g('t').value) || 0;
    if (veio === 'f') { const x = C.num(f.value); u.value = x == null ? '' : n(C.unitDe(x, tx, q, !!qi)); return; }
    const y = final(C.num(u.value), tx, q, !!qi); f.value = y == null ? '' : C.fmt(y, 2, qi ? 2 : 4);
  };
  dlg.addEventListener('input', (ev) => { const i = ev.target, d = i.closest('.trio'); if (d) return acerta(d, i.dataset.tv); const k = (i.id || '').replace(/^f-/, ''); if (k) $$('.trio[data-q]', dlg).filter((x) => x.dataset.q === k).forEach((x) => acerta(x)); });
  // Campos de uma ficha: { k, t: 'num', iva: campo da taxa, nome, nf, qtd, qk, txd, exato }.
  P.campoIva = (f, o) => { const v = o[f.k] === undefined && f.def ? f.def(o) : o[f.k], tx = o[f.iva]; return P.trio(f.k, f.nome, v, { txk: f.iva, nf: f.nf, tx: tx == null && f.txd ? f.txd(o) : tx, qtd: f.qtd, Q: o[f.k + 'Q'], U: o[f.k + 'U'], q: f.qk, qv: f.qk && o[f.qk], req: f.req, fv: !f.exato || v == null || tx == null ? null : o.iva != null ? C.r2(v + o.iva) : C.comIvaDe({ valor: v, taxa: tx, valorF: o[f.k + 'F'] }) }); };
  P.guardaIva = (f, v, r) => { const t = P.leTrio(v, f.k, { txk: f.iva, qtd: f.qtd, neg: f.neg, nome: f.nome, nf: f.nf }); if (t.erro) return t.erro; r[f.k] = t.base; r[f.iva] = t.t; if (f.qtd) r[f.k + 'Q'] = t.q === 1 ? undefined : t.q; if (f.exato) { r[f.k + 'U'] = t.q === 1 ? undefined : t.u; r[f.k + 'F'] = t.base == null || t.fin == null ? undefined : t.fin; } return ''; };
  // Taxa e valor com IVA de um registo, para as listas em Excel. Os registos antigos, sem taxa, seguem a da empresa.
  P.ivaE = (f, o) => { const t = o[f.iva] == null ? (f.txd ? f.txd(o) : null) ?? taxa0() : o[f.iva]; return [t, f.exato ? C.comIvaDe({ valor: o[f.k], taxa: t, valorF: o.iva == null ? o[f.k + 'F'] : C.r2(o[f.k] + o.iva) }) : C.comIva(o[f.k], t)]; };
  P.taxaObra = (id) => { const b = (S.d.obras || {})[id], o = b && (S.d.orcamentos || {})[b.orc]; return o ? (o.auto ? 0 : o.taxa) : null; };
  P.cv = (k, nome, x) => ({ k, r: nome + ' sem IVA (€)', nome, t: 'num', iva: k + 'T', ...x });
  // Valor final de uma linha de tabela, com quantidade e preço.
  P.finL = (l, tx) => C.comIva(C.r2((l.q || 0) * (l.preco || 0)), tx);
}
