// ConstruçãoDR — regras dos documentos fiscais: cálculo, validação, texto a assinar, ATCUD, código QR e ficheiro SAF-T (PT) 1.04_01.
// É o mesmo código no servidor, que numera e assina, e na demonstração. Nada aqui lê ou guarda a chave privada.
// Base: Portaria 363/2010, Despacho 8632/2014, Portaria 195/2020 (especificações do código QR, versão 1.1) e Portaria 302/2016.
(function (raiz) {
  const F = {}, r2 = (v) => { const n = Number(v) || 0; return Math.sign(n) * Math.round((Math.abs(n) + 1e-9) * 100) / 100; }, soma = (xs, f) => r2(xs.reduce((t, x) => t + (Number(f(x)) || 0), 0)), d2 = (v) => r2(v).toFixed(2);
  const dec = (v) => { const s = (Number(v) || 0).toFixed(6).replace(/0+$/, '').replace(/\.$/, ''); return s === '-0' ? '0' : s; };
  F.r2 = r2; F.d2 = d2;
  // fam: fat = faturas e retificativos, conf = documentos de conferência, rec = recibos. Só os recibos não são assinados (Despacho, 1.1).
  F.TIPOS = {
    FT: { n: 'Fatura', fam: 'fat', lado: 'C' }, FR: { n: 'Fatura-recibo', fam: 'fat', lado: 'C' }, ND: { n: 'Nota de débito', fam: 'fat', lado: 'C' }, NC: { n: 'Nota de crédito', fam: 'fat', lado: 'D' },
    RG: { n: 'Recibo', fam: 'rec', lado: 'C' },
    OR: { n: 'Orçamento', fam: 'conf', lado: 'C' }, FO: { n: 'Auto de medição', fam: 'conf', lado: 'C' }, OU: { n: 'Conta final', fam: 'conf', lado: 'C' }, PF: { n: 'Fatura pró-forma', fam: 'conf', lado: 'C' },
  };
  F.MODOS = { N: 'Normal', F: 'Formação', M: 'Recuperação de documentos manuais', R: 'Recuperação por duplicados' };
  // Motivos de não liquidação do IVA: códigos e menções da tabela da AT. Ficam aqui os que uma empresa de construção pode usar.
  F.ISENTO = { M31: 'IVA - autoliquidação', M10: 'IVA - regime de isenção', M07: 'Isento artigo 9.º do CIVA', M05: 'Isento artigo 14.º do CIVA', M16: 'Isento artigo 14.º do RITI', M40: 'IVA - autoliquidação', M30: 'IVA - autoliquidação', M01: 'Artigo 16.º, n.º 6 do CIVA', M04: 'Isento artigo 13.º do CIVA', M99: 'Não sujeito ou não tributado' };
  F.NORMA = { M31: 'artigo 2.º, n.º 1, alínea j), do CIVA (serviços de construção civil)', M10: 'artigo 57.º do CIVA', M07: 'artigo 9.º do CIVA', M05: 'artigo 14.º do CIVA', M16: 'artigo 14.º do RITI', M40: 'artigo 6.º, n.º 6, alínea a), do CIVA, a contrário', M30: 'artigo 2.º, n.º 1, alínea i), do CIVA', M01: 'artigo 16.º, n.º 6, do CIVA', M04: 'artigo 13.º do CIVA', M99: 'outras situações de não liquidação' };
  F.REGIOES = { PT: ['Continente', { 23: 'NOR', 13: 'INT', 6: 'RED' }], 'PT-AC': ['Açores', { 16: 'NOR', 9: 'INT', 4: 'RED' }], 'PT-MA': ['Madeira', { 22: 'NOR', 12: 'INT', 4: 'RED' }] };
  F.MEIOS = { Transferência: 'TB', Numerário: 'NU', Dinheiro: 'NU', Multibanco: 'MB', 'MB Way': 'MB', 'MB WAY': 'MB', Cheque: 'CH', Cartão: 'CC', 'Cartão de crédito': 'CC', 'Cartão de débito': 'CD', 'Débito direto': 'DE' };
  // As descrições das retenções não se podem mudar (Despacho, 2.2.7).
  F.RETENCOES = ['Retenção de garantia', 'Retenção na fonte de IRS', 'Retenção na fonte de IRC'];
  F.CF = { cod: 'CF', nome: 'Consumidor final', nif: '999999990' };
  F.FORMACAO = 'Documento emitido para fins de Formação'; F.NAO_FATURA = 'Este documento não serve de fatura';

  const soma4 = (xs, f) => xs.reduce((t, x) => t + (Number(f(x)) || 0), 0);
  const limpo = (s, n = 200) => String(s == null ? '' : s).replace(/[^\x09\x0A\x0D\x20-\uD7FF\uE000-\uFFFD]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
  F.limpo = limpo;
  F.nifBom = (t) => { const s = String(t || ''); if (!/^\d{9}$/.test(s)) return false; let x = 0; for (let i = 0; i < 8; i++) x += s[i] * (9 - i); const d = 11 - (x % 11); return (d > 9 ? 0 : d) === +s[8]; };
  const erro = (m) => { throw Object.assign(new Error(m), { fiscal: true }); };
  F.serieBoa = (s) => /^[A-Z0-9]{1,20}$/.test(s || '');
  // O código da mercadoria ou do serviço vem da própria descrição: um código nunca muda de descrição (Despacho, 3.3).
  const cod = (nome, prod) => { let a = 0x811c9dc5, b = 0x1000193; for (const c of nome) { const k = c.codePointAt(0); a = Math.imul(a ^ k, 16777619) >>> 0; b = Math.imul(b + k, 2654435761) >>> 0; b ^= b >>> 13; } return (prod ? 'P' : 'S') + (a.toString(36) + b.toString(36)).toUpperCase(); };
  F.codArtigo = cod;

  // ---------- linhas e totais ----------
  F.calcular = (linhas, o = {}) => {
    const reg = F.REGIOES[o.regiao || 'PT'], g = Number(o.descG) || 0; if (!(g >= 0 && g <= 100)) erro('O desconto tem de estar entre 0 e 100%.'); if (!Array.isArray(linhas) || !linhas.length) erro('O documento não tem linhas.'); if (linhas.length > 500) erro('O documento tem linhas a mais.');
    const ls = linhas.map((l, i) => {
      const on = 'Linha ' + (i + 1) + ': ', nome = limpo(l.nome), q = Number(l.q), preco = Number(l.preco), desc = Number(l.desc) || 0, tx = Number(l.tx) || 0; if (nome.length < 2) erro(on + 'falta a descrição.'); if (!(q > 0) || !isFinite(q)) erro(on + 'a quantidade tem de ser maior do que zero.'); if (!(preco >= 0) || !isFinite(preco)) erro(on + 'o preço não pode ser negativo. Para descontar, use o desconto ou uma nota de crédito.'); if (!(desc >= 0 && desc <= 100)) erro(on + 'o desconto tem de estar entre 0 e 100%.');
      const cat = tx ? reg[1][tx] : 'ISE', ise = tx ? '' : String(l.ise || ''); if (!cat) erro(on + 'a taxa de ' + tx + '% não existe ' + (o.regiao && o.regiao !== 'PT' ? 'nesta região.' : 'no continente.')); if (!tx && !F.ISENTO[ise]) erro(on + 'indique o motivo de não liquidar IVA.');
      const liq = preco * (1 - desc / 100) * (1 - g / 100), base = r2(q * liq); return { n: i + 1, cod: cod(nome, l.prod), ...(l.prod ? { prod: 1 } : {}), nome, q, un: limpo(l.un || 'un', 20) || 'un', preco, desc, liq, base, corte: r2(r2(q * preco) - base), tx, cat, ...(ise ? { ise } : {}), ...(l.ref ? { ref: limpo(l.ref, 60) } : {}) };
    });
    const m = {}; ls.forEach((l) => { const k = l.tx + '|' + (l.ise || ''); (m[k] = m[k] || { tx: l.tx, cat: l.cat, ...(l.ise ? { ise: l.ise } : {}), base: 0 }).base += l.base; });
    const taxas = Object.values(m).map((t) => ({ ...t, base: r2(t.base), iva: r2(r2(t.base) * t.tx / 100) })).sort((a, b) => b.tx - a.tx), base = soma(ls, (l) => l.base), iva = soma(taxas, (t) => t.iva);
    return { ls, tot: { bruto: soma(ls, (l) => r2(l.q * l.preco)), corte: soma(ls, (l) => l.corte), base, taxas, iva, total: r2(base + iva) } };
  };

  // ---------- documento por numerar ----------
  // p: o que a pessoa pediu. x: { serie, agora:{h,hms}, emit, cli, refs:{num:{doc,anulado,creditado:{tx:base},recebido,faturado}}, regiao, autor, confirma }
  F.preparar = (p, x) => {
    const s = x.serie, T = F.TIPOS[s.tipo], hoje = x.agora.h, recup = s.modo === 'M' || s.modo === 'R'; if (!T) erro('Tipo de documento desconhecido.'); if (!s.ativa) erro('A série ' + s.serie + ' está fechada.'); if (s.modo !== 'F' && !s.codigo) erro('A série ' + s.serie + ' ainda não tem o código de validação da Autoridade Tributária.');
    const data = recup ? String(p.dataOrig || '') : String(p.data || hoje); if (!/^\d{4}-\d\d-\d\d$/.test(data) || isNaN(Date.parse(data))) erro('A data não está certa.'); if (data > hoje) erro('O documento não pode ter uma data futura.'); if (!recup && s.ultimaData && data < s.ultimaData) erro('Já existe um documento desta série com a data ' + s.ultimaData + '. A data não pode ser anterior.'); if (Number(data.slice(0, 4)) < s.ano && !recup) erro('A série ' + s.serie + ' é do ano ' + s.ano + '.');
    const entrada = hoje + 'T' + x.agora.hms; if (s.ultimaEntrada && entrada < s.ultimaEntrada && !p.confirma) throw Object.assign(new Error('O relógio do servidor marca ' + entrada.replace('T', ' ') + ', antes do último documento emitido (' + s.ultimaEntrada.replace('T', ' ') + '). Confirme que a data e a hora estão certas.'), { fiscal: true, codigo: 'RELOGIO' });
    const n = (s.ultimo || 0) + 1, num = s.tipo + ' ' + s.serie + '/' + n, c = x.cli || F.CF, d = { tipo: s.tipo, fam: T.fam, modo: s.modo, serie: s.serie, n, num, data, entrada, regiao: x.regiao || 'PT', emit: x.emit, autor: x.autor };
    d.cli = { cod: c.cod, nome: limpo(c.nome, 100) || F.CF.nome, nif: c.nif || F.CF.nif, morada: limpo(c.morada, 200), cp: limpo(c.cp, 20), localidade: limpo(c.localidade, 50), pais: c.pais || 'PT', ...(c.id ? { id: c.id } : {}) };
    if (recup) { const o = limpo(p.orig, 40); if (!(s.modo === 'M' ? /^[^ /]{1,20}\/\d{1,15}$/ : /^[^ /]{1,10} [^ /]{1,20}\/\d{1,15}$/).test(o)) erro(s.modo === 'M' ? 'Escreva a série e o número do documento original, como «A/25».' : 'Escreva o código, a série e o número do duplicado, como «FT A2026/25».'); d.orig = o; }
    const ref = (k) => { const r = x.refs[k]; if (!r) erro('O documento ' + k + ' não existe nesta empresa.'); if (r.anulado) erro('O documento ' + k + ' está anulado.'); if ((r.doc.modo === 'F') !== (s.modo === 'F')) erro('Um documento de formação não se liga a um documento verdadeiro.'); return r; };
    if (T.fam === 'rec') {
      const ls = (p.recebe || []).filter((l) => Number(l.v) > 0); if (!ls.length) erro('Escolha pelo menos uma fatura e o valor recebido.'); const meio = F.MEIOS[p.meio] || (Object.values(F.MEIOS).includes(p.meio) ? p.meio : 'OU'); let cl = null;
      d.recebe = ls.map((l, i) => { const r = ref(l.num), v = r2(l.v), falta = r2(r.doc.tot.total - (r.recebido || 0) - (r.credTotal || 0)); if (!['FT', 'ND'].includes(r.doc.tipo)) erro('Um recibo só se emite para faturas e notas de débito.'); if (data < r.doc.data) erro('O recibo não pode ser anterior à fatura ' + l.num + '.'); if (v > falta + 0.004) erro('De ' + l.num + ' faltam receber ' + d2(falta) + ' €.'); if (cl && cl.cod !== r.doc.cli.cod) erro('As faturas têm de ser do mesmo cliente.'); cl = r.doc.cli; return { n: i + 1, num: r.doc.num, ...(r.doc.orig ? { orig: r.doc.orig } : {}), data: r.doc.data, v, base: r2(v * r.doc.tot.base / r.doc.tot.total) }; });
      if (new Set(d.recebe.map((l) => l.num)).size !== d.recebe.length) erro('Há uma fatura repetida.'); d.cli = cl; d.meio = meio; d.tot = { total: soma(d.recebe, (l) => l.v), base: soma(d.recebe, (l) => l.base) }; d.tot.iva = r2(d.tot.total - d.tot.base);
    } else {
      const k = F.calcular(p.linhas, { descG: p.descG, regiao: d.regiao }); if (recup && p.ivaOrig != null && p.ivaOrig !== '') { const v = r2(p.ivaOrig), u = k.tot.taxas.filter((t) => t.tx); if (u.length === 1 && v >= 0) { u[0].iva = v; k.tot.iva = v; k.tot.total = r2(k.tot.base + v); } } /* o IVA escrito no original não se corrige (3.3.2) */ d.linhas = k.ls; d.tot = k.tot; d.descG = Number(p.descG) || 0; d.trab = /^\d{4}-\d\d-\d\d$/.test(p.trab || '') && p.trab <= data ? p.trab : data; if (!(k.tot.total > 0)) erro('O total tem de ser maior do que zero.');
      if (k.ls.some((l) => ['M30', 'M31', 'M40'].includes(l.ise)) && d.cli.nif === F.CF.nif) erro('A autoliquidação do IVA exige o NIF do cliente.');
      if (T.fam === 'fat' && d.cli.nif !== F.CF.nif && !d.cli.morada) erro('Falta a morada na ficha do cliente.');
      if (s.tipo === 'NC' || s.tipo === 'ND') {
        const r = ref(p.retifica || ''); if (!['FT', 'FR', ...(s.tipo === 'NC' ? ['ND'] : [])].includes(r.doc.tipo)) erro('Só se retificam faturas.'); const mo = limpo(p.motivo, 50); if (mo.length < 3) erro('Escreva o motivo da retificação.'); if (data < r.doc.data) erro('A nota não pode ser anterior à fatura.'); d.cli = r.doc.cli; d.retifica = { num: r.doc.num, ...(r.doc.orig ? { orig: r.doc.orig } : {}), data: r.doc.data, motivo: mo };
        if (s.tipo === 'NC') { k.ls.forEach((l) => { const o = r.doc.linhas.filter((y) => y.cod === l.cod && y.tx === l.tx), ja = (r.linhasCred || []).filter((y) => y.cod === l.cod && y.tx === l.tx), q = soma4(o, (y) => y.q) - soma4(ja, (y) => y.q); if (!o.length) erro('«' + l.nome + '» não está na fatura ' + r.doc.num + '.'); if (soma4(k.ls.filter((y) => y.cod === l.cod && y.tx === l.tx), (y) => y.q) > q + 1e-6) erro('De «' + l.nome + '» só pode creditar mais ' + dec(Math.max(0, q)) + ' ' + l.un + '.'); }); k.tot.taxas.forEach((t) => { const ch = (y) => y.tx === t.tx && (y.ise || '') === (t.ise || ''), b = (r.doc.tot.taxas.find(ch) || { base: 0 }).base, ja = ((r.creditado || []).find(ch) || { base: 0 }).base; if (t.base > r2(b - ja) + 0.004) erro(b - ja > 0.004 ? 'Com IVA a ' + t.tx + '%, só pode creditar mais ' + d2(b - ja) + ' €, sem IVA.' : 'Esta fatura já foi toda creditada a ' + t.tx + '%.'); }); const resta = r2(r.doc.tot.total - (r.credTotal || 0)); if (d.tot.total > resta + 0.01) erro('Só pode creditar mais ' + d2(resta) + ' €, com IVA.'); }
      }
      if (p.refs && p.refs.length) { if (T.fam === 'rec') erro('Um recibo liga-se às faturas recebidas.'); d.refs = [...new Set(p.refs)].slice(0, 50).map((q) => { const r = ref(q); if (r.doc.fam !== 'conf') erro(q + ' não é um documento de conferência.'); if (r.doc.cli.cod !== d.cli.cod) erro(q + ' é de outro cliente.'); if (data < r.doc.data) erro('O documento não pode ser anterior a ' + q + '.'); return { num: r.doc.num, data: r.doc.data }; }); }
      // Retenções: não entram no total (Despacho, 2.2)
      const ret = (p.ret || []).filter((y) => Number(y.v) > 0).map((y) => { if (!F.RETENCOES.includes(y.d)) erro('Escolha o tipo de retenção.'); return { t: (/IR[SC]$/.exec(y.d) || [''])[0], d: y.d, v: r2(y.v) }; }); if (ret.length) { if (T.fam !== 'fat') erro('As retenções só se indicam nas faturas.'); if (soma(ret, (y) => y.v) > d.tot.total) erro('A retenção é maior do que o total.'); d.ret = ret; }
      if (s.tipo === 'FR') { d.meio = F.MEIOS[p.meio] || (Object.values(F.MEIOS).includes(p.meio) ? p.meio : 'OU'); } if (s.tipo === 'FT' && /^\d{4}-\d\d-\d\d$/.test(p.venc || '')) { if (p.venc < data) erro('O vencimento não pode ser anterior à data.'); d.venc = p.venc; }
      if (p.obra) d.obra = limpo(p.obra, 200);
    }
    if (p.notas) d.notas = String(p.notas).split('\n').map((t) => limpo(t, 500)).join('\n').slice(0, 2000); if (p.fontes) d.fontes = (p.fontes || []).map((t) => limpo(t, 80)).slice(0, 100);
    d.pagar = r2(d.tot.total - soma(d.ret || [], (y) => y.v)); return d;
  };
  F.total = (d) => r2(d.tot.total);
  // O texto que se assina: data; data e hora de gravação; número; total; assinatura anterior (Portaria 363/2010, art. 6.º).
  F.mensagem = (d, anterior) => [d.data, d.entrada, d.num, d2(d.tot.total), anterior || ''].join(';');
  F.assinado = (d) => F.TIPOS[d.tipo].fam !== 'rec';
  F.controlo = (d, versao) => (!F.assinado(d) ? '0' : d.orig ? versao + '-' + d.tipo + (d.modo === 'M' ? 'M ' : 'D ') + d.orig : String(versao));
  F.quatro = (h) => (h && h.length > 30 ? h[0] + h[10] + h[20] + h[30] : '');
  F.atcud = (d, codigo) => (codigo ? codigo + '-' + d.n : '0');
  F.qr = (d) => {
    const q = [['A', d.emit.nif || '999999990'], ['B', d.cli.nif], ['C', d.cli.pais], ['D', d.tipo], ['E', 'N'], ['F', d.data.replace(/-/g, '')], ['G', d.num], ['H', d.atcud]], t = d.tot;
    if (d.linhas) { q.push(['I1', d.regiao]); let ns = 0; const is = soma(t.taxas.filter((x) => !x.tx && x.ise !== 'M99'), (x) => x.base); ns = soma(t.taxas.filter((x) => x.ise === 'M99'), (x) => x.base); if (is) q.push(['I2', d2(is)]); [['RED', 3], ['INT', 5], ['NOR', 7]].forEach(([c, i]) => { const x = t.taxas.filter((y) => y.cat === c); if (x.length) q.push(['I' + i, d2(soma(x, (y) => y.base))], ['I' + (i + 1), d2(soma(x, (y) => y.iva))]); }); if (ns) q.push(['L', d2(ns)]); } else q.push(['I1', '0']);
    q.push(['N', d2(t.iva || 0)], ['O', d2(t.total)]); const rt = soma(d.ret || [], (y) => y.v); if (rt) q.push(['P', d2(rt)]); q.push(['Q', F.quatro(d.hash) || '0'], ['R', String(d.cert || 0)]); return q.map(([a, b]) => a + ':' + b).join('*');
  };
  // O que a impressão tem de dizer. Sem número de certificado, nunca diz que o programa é certificado.
  F.mencoes = (d) => {
    const c = d.cert ? 'programa certificado n.º ' + String(d.cert).padStart(4, '0') + '/AT' : 'programa por certificar (n.º 0000/AT)';
    return [(F.assinado(d) ? F.quatro(d.hash) + '-Processado por ' : 'Emitido por ') + c, ...(d.modo === 'F' ? [F.FORMACAO] : []), ...(d.fam !== 'fat' ? [F.NAO_FATURA] : []), ...(d.orig ? ['Cópia do documento original - ' + d.tipo + (d.modo === 'M' ? 'M ' : 'D ') + d.orig] : [])];
  };

  // ---------- SAF-T (PT) 1.04_01, faturação ----------
  const x_ = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c])), el = (n, v) => '<' + n + '>' + v + '</' + n + '>', tx = (n, v, max) => el(n, x_(limpo(v, max))), op = (n, v, max) => (limpo(v, max) ? tx(n, v, max) : '');
  const DESC = 'Desconhecido', ender = (n, e) => el(n, tx('AddressDetail', e.morada || DESC, 210) + tx('City', e.localidade || DESC, 50) + tx('PostalCode', e.cp || DESC, 20) + tx('Country', e.pais || 'PT'));
  // O que falta para o ficheiro ficar completo.
  F.faltaSaft = (emit) => [['nome', 'o nome'], ['nif', 'o NIF'], ['morada', 'a morada'], ['cp', 'o código postal'], ['localidade', 'a localidade']].filter(([k]) => !String(emit[k] || '').trim()).map((k) => k[1]);
  // docs: por ordem de emissão, cada um com { ...doc, estado:'N'|'A'|'F', estadoEm, estadoPor, estadoMotivo }.
  F.saft = ({ docs, emit, de, ate, hoje, cert, produtor, versao, ensaio }) => {
    const cl = new Map(), pr = new Map(), tt = new Map(), por = { fat: [], conf: [], rec: [] }; docs.forEach((d) => { por[d.fam].push(d); cl.set(d.cli.cod, d.cli); (d.linhas || []).forEach((l) => { pr.set(l.cod, l); tt.set(d.regiao + '|' + l.cat + '|' + l.tx, [d.regiao, l.cat, l.tx]); }); });
    const NT = { NOR: 'Taxa normal', INT: 'Taxa intermédia', RED: 'Taxa reduzida', ISE: 'Isento' }, tax = (d, l) => el('Tax', el('TaxType', 'IVA') + el('TaxCountryRegion', d.regiao) + el('TaxCode', l.cat) + el('TaxPercentage', l.tx)), per = (d) => el('Period', Number(d.data.slice(5, 7)));
    const linha = (d, l) => el('Line', el('LineNumber', l.n) + (d.refs || []).filter((r) => !l.ref || l.ref === r.num).map((r) => el('OrderReferences', tx('OriginatingON', r.num, 60) + el('OrderDate', r.data))).join('') + el('ProductCode', l.cod) + tx('ProductDescription', l.nome, 200) + el('Quantity', dec(l.q)) + tx('UnitOfMeasure', l.un, 20) + el('UnitPrice', dec(l.liq)) + el('TaxPointDate', d.trab || d.data) + (d.retifica ? el('References', tx('Reference', d.retifica.orig || d.retifica.num, 60) + tx('Reason', d.retifica.motivo, 50)) : '') + tx('Description', l.nome, 200) + el(F.TIPOS[d.tipo].lado === 'D' ? 'DebitAmount' : 'CreditAmount', d2(l.base)) + tax(d, l) + (l.ise ? tx('TaxExemptionReason', F.ISENTO[l.ise], 60) + el('TaxExemptionCode', l.ise) : '') + (l.corte ? el('SettlementAmount', d2(l.corte)) : ''));
    const estado = (d, a, b) => el('DocumentStatus', el(a + 'Status', d.estado) + el(a + 'StatusDate', d.estadoEm || d.entrada) + (d.estadoMotivo ? tx('Reason', d.estadoMotivo, 50) : '') + tx('SourceID', d.estadoPor || d.autor.cod, 30) + el(b, d.orig ? 'M' : 'P')), totais = (d, m = '') => el('DocumentTotals', el('TaxPayable', d2(d.tot.iva || 0)) + el('NetTotal', d2(d.tot.base == null ? d.tot.total : d.tot.base)) + el('GrossTotal', d2(d.tot.total)) + m), ret = (d) => (d.ret || []).map((r) => el('WithholdingTax', (r.t ? el('WithholdingTaxType', r.t) : '') + tx('WithholdingTaxDescription', r.d, 60) + el('WithholdingTaxAmount', d2(r.v)))).join('');
    const meio = (d) => tx('PaymentMechanism', d.meio) + el('PaymentAmount', d2(d.pagar)) + el('PaymentDate', d.data), conta = (xs, lado) => d2(soma(xs.filter((d) => d.estado !== 'A' && F.TIPOS[d.tipo].lado === lado), (d) => (d.tot.base == null ? d.tot.total : d.tot.base))), cab = (xs) => el('NumberOfEntries', xs.length) + el('TotalDebit', conta(xs, 'D')) + el('TotalCredit', conta(xs, 'C'));
    const fat = (d) => el('Invoice', tx('InvoiceNo', d.num, 60) + tx('ATCUD', d.atcud, 100) + estado(d, 'Invoice', 'SourceBilling') + el('Hash', d.hash) + tx('HashControl', d.controlo, 70) + per(d) + el('InvoiceDate', d.data) + el('InvoiceType', d.tipo) + el('SpecialRegimes', el('SelfBillingIndicator', 0) + el('CashVATSchemeIndicator', 0) + el('ThirdPartiesBillingIndicator', 0)) + tx('SourceID', d.autor.cod, 30) + el('SystemEntryDate', d.entrada) + tx('CustomerID', d.cli.cod, 30) + d.linhas.map((l) => linha(d, l)).join('') + totais(d, d.tipo === 'FR' ? el('Payment', meio(d)) : '') + ret(d));
    const conf = (d) => el('WorkDocument', tx('DocumentNumber', d.num, 60) + tx('ATCUD', d.atcud, 100) + estado(d, 'Work', 'SourceBilling') + el('Hash', d.hash) + tx('HashControl', d.controlo, 70) + per(d) + el('WorkDate', d.data) + el('WorkType', d.tipo) + tx('SourceID', d.autor.cod, 30) + el('SystemEntryDate', d.entrada) + tx('CustomerID', d.cli.cod, 30) + d.linhas.map((l) => linha(d, l)).join('') + totais(d));
    const rec = (d) => el('Payment', tx('PaymentRefNo', d.num, 60) + tx('ATCUD', d.atcud, 100) + per(d) + el('TransactionDate', d.data) + el('PaymentType', d.tipo) + estado(d, 'Payment', 'SourcePayment') + el('PaymentMethod', meio(d)) + tx('SourceID', d.autor.cod, 30) + el('SystemEntryDate', d.entrada) + tx('CustomerID', d.cli.cod, 30) + d.recebe.map((l) => el('Line', el('LineNumber', l.n) + el('SourceDocumentID', tx('OriginatingON', l.orig || l.num, 60) + el('InvoiceDate', l.data)) + el('CreditAmount', d2(l.base)))).join('') + totais(d));
    return '<?xml version="1.0" encoding="UTF-8"?>\n<AuditFile xmlns="urn:OECD:StandardAuditFile-Tax:PT_1.04_01">' + el('Header', el('AuditFileVersion', '1.04_01') + tx('CompanyID', emit.registo || emit.nif, 50) + el('TaxRegistrationNumber', emit.nif) + el('TaxAccountingBasis', 'F') + tx('CompanyName', emit.nome, 100) + ender('CompanyAddress', emit) + el('FiscalYear', de.slice(0, 4)) + el('StartDate', de) + el('EndDate', ate) + el('CurrencyCode', 'EUR') + el('DateCreated', hoje) + el('TaxEntity', 'Global') + tx('ProductCompanyTaxID', produtor.nif, 30) + el('SoftwareCertificateNumber', cert || 0) + tx('ProductID', 'ConstrucaoDR/' + String(produtor.nome).replace(/\//g, '-'), 255) + tx('ProductVersion', versao, 30) + (ensaio ? tx('HeaderComment', 'Ficheiro de ensaio: documentos emitidos para fins de formação', 255) : '') + op('Telephone', emit.telefone, 20) + op('Email', emit.email, 254))
      + el('MasterFiles', [...cl.values()].map((c) => el('Customer', tx('CustomerID', c.cod, 30) + el('AccountID', DESC) + tx('CustomerTaxID', c.nif, 30) + tx('CompanyName', c.nome, 100) + ender('BillingAddress', c) + el('SelfBillingIndicator', 0))).join('') + [...pr.values()].map((l) => el('Product', el('ProductType', l.prod ? 'P' : 'S') + el('ProductCode', l.cod) + tx('ProductDescription', l.nome, 200) + el('ProductNumberCode', l.cod))).join('') + (tt.size ? el('TaxTable', [...tt.values()].map(([r, c, t]) => el('TaxTableEntry', el('TaxType', 'IVA') + el('TaxCountryRegion', r) + el('TaxCode', c) + el('Description', NT[c]) + el('TaxPercentage', t))).join('')) : ''))
      + el('SourceDocuments', (por.fat.length ? el('SalesInvoices', cab(por.fat) + por.fat.map(fat).join('')) : '') + (por.conf.length ? el('WorkingDocuments', cab(por.conf) + por.conf.map(conf).join('')) : '') + (por.rec.length ? el('Payments', cab(por.rec) + por.rec.map(rec).join('')) : '')) + '</AuditFile>';
  };
  raiz.FISCAL = F; if (typeof module !== 'undefined') module.exports = F;
})(typeof window !== 'undefined' ? window : globalThis);
