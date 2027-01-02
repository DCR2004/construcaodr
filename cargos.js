// ConstruçãoDR — cargos: o que cada pessoa vê e pode mudar, a página dos cargos e «ver como». As regras estão em permissoes.js e quem as cumpre é o servidor.
{
  const P = APP, { $, $$, e, cab, box, tab, qt, bt, avisar, abrir, fechar, erro, confirmar, cp, fim, J, V, A, dlg, ramos } = P, N = window.NUVEM, Z = PERMS, nuvem = () => S.modo === 'nuvem';
  const d_ = (id) => S.d.cargos[id], presetDe = (id) => Z.CARGOS.find((c) => c.id === id);
  // Os cargos que vêm com o sistema e os da empresa. Um cargo mudado pela empresa substitui o original.
  P.cargos = () => [...Z.CARGOS.map((c) => d_(c.id) || c), ...S.lista('cargos').filter((c) => !presetDe(c.id))].sort((a, b) => Z.GRUPOS.indexOf(a.grupo) - Z.GRUPOS.indexOf(b.grupo));
  P.cargo = (id) => d_(id) || presetDe(id); P.nomesCargo = () => P.cargos().filter((c) => c.grupo !== 'Fora da empresa').map((c) => c.nome);

  // ---------- o acesso de quem está a usar ----------
  let guarda = [null, null]; const feito = (c) => { const k = JSON.stringify([c.n, c.valores, c.pessoal, c.aprovar, c.obras, c.nome]); if (guarda[0] !== k) guarda = [k, { ...Z.normal(c), s: Z.compilar(c) }]; return guarda[1]; };
  P.como = null; const acesso = (P.acesso = () => { if (P.como) return feito(P.como); if (nuvem()) return N.ac ? feito(N.ac) : Z.BASE[N.papel] || Z.BASE.obra; const c = S.eu.cargo && P.cargo(S.eu.cargo); return c ? feito(c) : Z.BASE[S.eu.papel || 'gestao'] || Z.BASE.gestao; });
  P.pode = (area, n = 1) => (acesso().n[area] || 0) >= n; P.semContas = () => !acesso().valores; P.vePessoal = () => acesso().pessoal; P.aprova = () => acesso().aprovar; P.soMeu = () => acesso().n.horas === 2;
  P.escreve = (col) => { const a = acesso(); return P.como || !nuvem() ? !a.s || a.s.gere.includes(col) || a.s.regista.includes(col) : N.pode(col); };
  P.dono = () => !P.como && (nuvem() ? N.papel === 'dono' : !S.eu.cargo && (!S.eu.papel || S.eu.papel === 'gestao'));
  P.chefia = () => (P.como || (nuvem() ? N.ac : S.eu.cargo) ? P.pode('compras', 3) && !P.semContas() && P.aprova() : !S.eu.papel || S.eu.papel === 'gestao');
  P.meuCargo = () => (P.como ? P.como.nome : nuvem() ? (N.ac ? N.ac.nome : CONTA.PAPEIS[N.papel][0]) : S.eu.cargo ? (P.cargo(S.eu.cargo) || {}).nome : '');

  const SEC = { receber: 'financeiro', ponto: 'horas' }, LIVRES = ['painel', 'eu', 'conta', 'inicio'], COM_VALORES = ['gastos', 'relatorios', 'autos'], COL_DE = { gastos: 'obras', plano: 'obras', banco: 'extrato', autos: 'autos', stock: 'movs', faltas: 'movs', agenda: 'tarefas', plantas: 'plantas', consultas: 'consultas', compras: 'compras', catalogo: 'artigos', clientes: 'clientes', modelosorc: 'modelosorc', receber: 'contas', despesas: 'contas', contasfinais: 'contas', faturar: 'contas', faturas: 'contas', emitidos: 'contas', guias: 'movs', series: 'contas', escala: 'escala' };
  P.verSec = (k) => LIVRES.includes(k) || P.pode(SEC[k] || k);
  const DE_TODOS = ['aprovar', 'salarios', 'rendimento', 'mferias'];
  P.verPag = (k) => { const a = acesso(), col = (P.REG[k] || {}).col || COL_DE[k]; if (['acessos', 'cargos'].includes(k)) return P.dono(); if (['historico', 'apagados'].includes(k)) return P.veHist(); if (DE_TODOS.includes(k) && a.n.horas === 2) return false; if (!a.s) return true; return (!col || a.s.le.includes(col)) && (!COM_VALORES.includes(k) || a.valores); };
  P.semPag = () => cab('Página fechada', '') + '<div class="card"><p>O seu cargo' + (P.meuCargo() ? ', <b>' + e(P.meuCargo()) + '</b>,' : '') + ' não inclui esta página. Se precisar dela, peça ao dono da empresa.</p><div class="bts" style="margin-top:14px"><a class="b" href="#painel">Voltar ao início</a></div></div>';

  // ---------- só mostrar os botões que a pessoa pode usar ----------
  const AC = {}, liga = (c, t) => t.split(' ').forEach((a) => { AC[a] = c; });
  liga('orcamentos', 'novo-orc orc-cliente op-orc aprovar recusar enviar versao apagar-orc duplicar cap-mais cap-sobe cap-tira junta juntar livre nota tira sobe desce medir mo-usa kit-falta'); liga('modelosorc', 'mo-edita mo-apaga'); liga('clientes', 'novo-cliente editar-cliente apagar-cliente');
  liga('artigos', 'novo-artigo novo-trabalho apagar-artigo repor-artigos subir-custos cj-novo cj-apaga cj-repoe cj-semeia cj-traz'); liga('obras', 'nova-obra editar-obra apagar-obra pj-obra pj-unidades pj-junta planear fase-apaga obra-equipa obra-legal base-plano'); liga('contas', 'cobrar pagar pag-tira nc-nova nc-tira re-paga cp-fatura ler-fatura eq-abast cf-nova cf-emitir cf-anular cf-apagar cf-linha cf-tira cf-repor rec-varias fat-junta fat-tira rb-regista fd-novo fd-recibo fd-recupera fd-fatura fd-nc fd-nd fd-anula');
  liga('autos', 'novo-auto au-emitir au-anular au-apagar'); liga('compras', 'nova-compra fo-compra faltas-compra faltas-obra cp-enviar cp-receber cp-cancelar cp-reabrir cp-apagar baixo-compra'); liga('consultas', 'nova-cons cs-escolhe cs-melhor cs-apagar'); liga('plantas', 'nova-planta pl-apagar md-modo md-volta md-fim md-tira'); liga('verificacoes', 'nova-verif vf-abrir vf-fechar vf-apagar'); liga('modelos', 'modelo modelo-apaga');
  liga('movs', 'gt-nova gt-codigo gt-envia gt-resposta gt-entrega gt-altera gt-anula'); liga('contas', 'gt-folha'); liga('defeitos', 'df-passa'); liga('contratos', 'ct-marcar'); liga('equip', 'eq-reg'); liga('residuos', 'rs-fecha'); liga('artinfo', 'artinfo'); liga('extrato', 'bk-importa bk-certos bk-cria bk-liga bk-outra bk-ign bk-desfaz'); liga('regras', 'au-nova au-edita au-par au-corre'); liga('config', 'saldo oa-copia cb-guarda'); liga('extras', 'es-extra'); liga('feitas', 'fe-visto'); liga('horas', 'pt-entra pt-sai pt-pausa pt-volta copia-sem cel horas-equipa'); liga('escala', 'es-cel es-copia es-apaga es-varios'); liga('equipa', 'custo-hora'); liga('atas', 'ata-tarefas');
  const COLP = { orc: 'orcamentos', obra: 'obras', projeto: 'projetos', compra: 'compras', consulta: 'consultas', auto: 'autos', contafinal: 'contas', verif: 'verificacoes' };
  const podar = (P.podar = (r, pg) => {
    const a = acesso(); if (a.n === Z.BASE.dono.n) return;
    $$('[data-a]', r).forEach((b) => { const x = b.dataset.a, c = x === 'reg' ? (b.dataset.id ? null : (P.REG[b.dataset.r] || {}).col) : AC[x]; if (c && !P.escreve(c)) b.remove(); });
    if (pg && COLP[pg] && !P.escreve(COLP[pg])) $$('input,select,textarea', r).forEach((i) => { if (!i.closest('.filtros')) i.disabled = true; });
  });
  // Uma janela de um registo que a pessoa só pode ver abre fechada à escrita.
  const soLer = () => { $$('input,select,textarea,canvas,.asb button,.docl button,[data-a=doc-mais],[data-a=x-junta],[data-a=x-tira]', dlg).forEach((i) => (i.tagName === 'BUTTON' ? i.remove() : i.tagName === 'CANVAS' ? (i.style.pointerEvents = 'none') : (i.disabled = true))); $$('footer button:not([data-a=fechar])', dlg).forEach((b) => b.remove()); const f = $('footer [data-a=fechar]', dlg); if (f) f.textContent = 'Fechar'; $('.body', dlg).insertAdjacentHTML('afterbegin', '<p class="peq mut" style="margin-bottom:12px">Só consulta: o seu cargo não permite mudar este registo.</p>'); };
  const fecha = (k, col) => { const j = J[k]; if (!j) return; J[k] = (...x) => { const r = j(...x); const c = typeof col === 'function' ? col(...x) : col; if (c && dlg.open && (!P.escreve(c) || (k === 'reg' && P.trancado(x[0], x[1])))) soLer(); else if (dlg.open) podar(dlg); return r; }; };
  P.ligarCargos = () => { fecha('reg', (k) => (P.REG[k] || {}).col); fecha('cliente', 'clientes'); fecha('artigo', 'artigos'); fecha('obra', 'obras'); fecha('fase', 'obras'); fecha('conjunto', 'artigos'); const ps = P.pos; P.pos = (r, id, sub) => { if (ps) ps(r, id, sub); podar($('#ecra'), r); }; };

  // ---------- escolher um cargo ----------
  const grupos = (v, extra = '') => extra + Z.GRUPOS.map((g) => { const xs = P.cargos().filter((c) => (c.grupo || 'Gestão') === g); return xs.length ? '<optgroup label="' + g + '">' + xs.map((c) => '<option value="c:' + e(c.id) + '"' + (v === 'c:' + c.id ? ' selected' : '') + '>' + e(c.nome) + '</option>').join('') + '</optgroup>' : ''; }).join('');
  P.selCargo = (k, r, v, base, cl = '') => '<label class="' + cl + '" for="f-' + k + '"><span>' + r + '</span><select id="f-' + k + '" name="' + k + '">' + grupos(v, base.map(([g, xs]) => '<optgroup label="' + g + '">' + xs.map(([a, b]) => '<option value="' + a + '"' + (v === a ? ' selected' : '') + '>' + b + '</option>').join('') + '</optgroup>').join('')) + '</select></label>';
  P.resumoCargo = (c) => { const x = Z.normal(c), de = (q) => Object.keys(Z.AREAS).filter((k) => x.n[k] === q).map((k) => (k === 'horas' && q === 2 ? 'só as suas horas e ausências' : Z.AREAS[k][0].toLowerCase())), l = (t, xs) => (xs.length ? '<li><span><b>' + t + '</b>: ' + xs.join(', ') + '</span></li>' : ''); return '<ul class="al">' + l('Gere', de(3)) + l('Regista', de(2)) + l('Só vê', de(1)) + l('Não vê', de(0)) + '<li><span><b>' + (x.valores ? 'Vê' : 'Não vê') + '</b> custos e preços; <b>' + (x.pessoal ? 'vê' : 'não vê') + '</b> salários e dados pessoais; ' + (x.aprovar ? '<b>aprova</b> horas e ausências; ' : '') + (x.obras === 'suas' ? 'só as <b>obras em que está</b>' : 'todas as obras') + '.</span></li></ul>'; };
  // Grava na empresa um cargo que vem com o sistema, para o servidor o conhecer antes de alguém o receber.
  P.garantirCargo = async (id) => { const c = P.cargo(id); if (!c) throw new Error('Escolha um cargo.'); if (!d_(id)) S.put('cargos', { ...Z.pronto(c), criado: P.hoje() }); for (let i = 0; i < 5 && (i === 0 || N.pend); i++) if (!(await N.sincronizar()) && i) break; if (N.pend) throw new Error('Sem ligação: o cargo ainda não chegou ao servidor. Tente de novo.'); };
  // Se as regras mudarem numa versão nova, a lista de cada cargo é refeita quando o dono abre o sistema.
  P.refazerCargos = () => { if (!P.dono()) return; S.lista('cargos').forEach((c) => { const n = Z.pronto(c); if (JSON.stringify(n.s) !== JSON.stringify(Object.fromEntries(Object.keys(n.s).map((k) => [k, (c.s || {})[k]])))) S.put('cargos', { ...c, ...n }); }); };

  // ---------- página ----------
  let pessoas = null; P.pessoasCargo = (m) => { pessoas = m; };
  V.cargos = () => {
    if (!P.dono()) return P.semPag(); const g = {}; P.cargos().forEach((c) => (g[c.grupo || 'Gestão'] = g[c.grupo || 'Gestão'] || []).push(c)); const conta = (id) => (pessoas || []).filter((x) => x.cargo === id).length;
    return cab('Cargos', 'O que cada pessoa vê, regista e gere. Pode mudar os que já existem ou criar os seus', bt('cg-novo', '+ Cargo', 'p'))
      + (nuvem() ? '' : '<p class="card peq mut">Sem conta, o cargo só arruma os menus. Com contas, o que um cargo não pode ver nem chega a sair do servidor.</p>')
      + Z.GRUPOS.filter((x) => g[x]).map((x) => box(x, '', g[x].map((c) => '<div class="auto"><span><b>' + e(c.nome) + '</b>' + (d_(c.id) && presetDe(c.id) && d_(c.id).mudado ? ' <span class="est aten">mudado</span>' : !presetDe(c.id) ? ' <span class="est aprovado">da empresa</span>' : '') + (conta(c.id) ? ' <span class="est enviado">' + qt(conta(c.id), 'pessoa', 'pessoas') + '</span>' : '') + '<br><span class="peq mut">' + e(c.desc || '') + '</span></span><span class="bts">' + bt('cg-como', 'Ver como', '', c.id) + bt('cg-edita', 'Editar', '', c.id) + bt('cg-copia', 'Duplicar', '', c.id) + '</span></div>').join(''))).join('');
  };
  J.cargo = (c, novo) => {
    const x = Z.normal(c), r = ramos(), pre = presetDe(c.id);
    abrir('<h2>' + (novo ? 'Novo cargo' : 'Editar cargo') + '</h2><div class="campos">' + cp('nome', 'Nome do cargo *', c.nome) + cp('grupo', 'Grupo', c.grupo || 'Gestão', { ops: Z.GRUPOS }) + cp('desc', 'O que faz', c.desc, { cl: 'c12' }) + '</div><h3>O que pode fazer em cada área</h3><div class="campos">'
      + Object.entries(Z.AREAS).map(([k, [n, t]]) => cp('n_' + k, n + '<br><span class="peq mut">' + t + '</span>', String(x.n[k]), { ops: Z.NIVEIS.map((y, i) => [String(i), k === 'horas' ? ['Não vê', 'Só vê, de todos', 'Regista só as suas', 'Gere as de todos'][i] : y]) })).join('') + '</div><h3>Dados reservados</h3><div class="grupo">'
      + Object.entries(Z.MARCAS).map(([k, [n, t]]) => '<label class="ck"><input type="checkbox" name="' + k + '" value="1"' + (x[k] ? ' checked' : '') + '><span><b>' + n + '</b><br><span class="peq mut">' + t + '</span></span></label>').join('') + '</div><div class="campos" style="margin-top:14px">' + cp('obras', 'Que obras vê', x.obras, { ops: Object.entries(Z.OBRAS), cl: 'c12' })
      + '<fieldset class="c12"><legend class="r">Áreas de trabalho que vê primeiro no catálogo (nenhuma quer dizer todas)</legend><div class="chs">' + Object.entries(r).map(([k, n]) => '<label class="ck"><input type="checkbox" name="ramos" value="' + e(k) + '"' + ((c.ramos || []).includes(k) ? ' checked' : '') + '>' + e(n) + '</label>').join('') + '</div></fieldset></div><p class="peq mut" style="margin-top:12px">Quem vê orçamentos ou o financeiro vê sempre os preços. Quem gere trabalhadores vê sempre os dados pessoais. As pessoas com este cargo recebem a mudança na próxima sincronização.</p>'
      + fim('Guardar', !novo && pre && d_(c.id) ? bt('cg-repoe', 'Repor o original', '', c.id) : !novo && !pre ? bt('cg-apaga', 'Apagar', 'mal', c.id) : ''), (v) => {
      if (!v.nome) return erro('Escreva o nome do cargo.'); if (P.cargos().some((y) => y.id !== (novo ? '' : c.id) && P.norm(y.nome) === P.norm(v.nome))) return erro('Já há um cargo com esse nome.'); const n = {}; Object.keys(Z.AREAS).forEach((k) => { n[k] = +v['n_' + k]; });
      const fora = (c.ramos || []).filter((k) => !r[k]), q = Z.pronto({ id: novo ? 'cg-' + S.id() : c.id, nome: v.nome, grupo: v.grupo, desc: v.desc, n, valores: v.valores.length > 0, pessoal: v.pessoal.length > 0, aprovar: v.aprovar.length > 0, obras: v.obras, ramos: [...(v.ramos || []), ...fora] });
      if (!Object.values(n).some((y) => y)) return erro('Dê acesso a pelo menos uma área.'); S.put('cargos', { ...q, criado: c.criado || P.hoje(), mudado: pre ? 1 : undefined }); fechar(); P.ver(); avisar('Cargo «' + q.nome + '» guardado.'); return true;
    });
  };
  A['cg-novo'] = () => J.cargo({ id: '', nome: '', grupo: 'Gestão', n: { obras: 1, diario: 2, agenda: 2, horas: 2 } }, 1); A['cg-edita'] = (b) => J.cargo(P.cargo(b.dataset.id)); A['cg-copia'] = (b) => { const c = P.cargo(b.dataset.id); J.cargo({ ...c, id: '', nome: c.nome + ' (cópia)', criado: '' }, 1); };
  A['cg-repoe'] = (b) => { const c = d_(b.dataset.id), o = presetDe(b.dataset.id); S.put('cargos', { ...Z.pronto(o), criado: c.criado }); fechar(); P.ver(); avisar('O cargo voltou ao original.', () => { S.put('cargos', c); P.ver(); }); };
  A['cg-apaga'] = (b) => { const c = d_(b.dataset.id); if ((pessoas || []).some((x) => x.cargo === c.id)) return erro('Há pessoas com este cargo. Dê-lhes outro primeiro, em «Quem tem acesso».'); S.del('cargos', c.id); fechar(); P.ver(); avisar('Cargo apagado.', () => { S.put('cargos', c); P.ver(); }); };

  // ---------- ver como ----------
  const troca = (c) => { P.como = c; const a = $('#acts'); if (a) a.innerHTML = ''; if (dlg.open) fechar(); if (location.hash === '#painel') P.ver(); else location.hash = 'painel'; };
  A['cg-como'] = (b) => troca(P.cargo(b.dataset.id)); A['cg-sai'] = () => { P.como = null; $('#acts').innerHTML = ''; if (location.hash === '#cargos') P.ver(); else location.hash = P.dono() ? 'cargos' : 'painel'; };
  P.faixa = () => (P.como ? '<div><b>Está a ver como ' + e(P.como.nome) + '</b> · só muda o que aparece; o que registar fica em seu nome. ' + bt('cg-sai', 'Voltar ao meu acesso', 't') + '</div>' : '');
}
