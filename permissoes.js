// ConstruçãoDR — cargos: o que cada pessoa da empresa vê, regista e gere. Cada cargo dá um nível a cada área;
// «compilar» transforma isso na lista que o servidor cumpre (db/schema.sql). O que não estiver na lista é recusado.
(function (raiz) {
  // Níveis: 0 não vê, 1 só vê, 2 regista, 3 gere.
  const NIVEIS = ['Não vê', 'Só vê', 'Regista', 'Gere'];
  const AREAS = {
    orcamentos: ['Orçamentos', 'Orçamentos, modelos e oportunidades, com preços e margens'],
    obras: ['Obras', 'Obras, projetos, plano, plantas e atas'],
    diario: ['Diário, qualidade e segurança', 'Diário de obra, verificações, pendências, acidentes, proteção e formação'],
    agenda: ['Agenda e escala', 'Tarefas e quem trabalha em cada obra'],
    equipa: ['Trabalhadores', 'Fichas dos trabalhadores e equipas'],
    horas: ['Horas e ausências', '«Regista» quer dizer só as suas; «Gere» quer dizer as de todos'],
    stock: ['Stock e equipamentos', 'Material, armazéns, carrinhas e máquinas'],
    compras: ['Encomendas e fornecedores', 'Pedidos de preços, encomendas e fornecedores'],
    financeiro: ['Financeiro', 'Contas a receber e a pagar, banco, tesouraria e relatórios'],
    clientes: ['Clientes', 'Fichas de clientes, mensagens e opiniões'],
    catalogo: ['Catálogo', 'Artigos, trabalhos e conjuntos'],
    documentos: ['Documentos', 'Documentos da empresa'],
    defs: ['Definições', 'Dados da empresa, automações, importação e cópias'],
  };
  const MARCAS = { valores: ['Vê custos e preços', 'Nas obras, nas encomendas, no stock e no catálogo'], pessoal: ['Vê salários e dados pessoais', 'Custo por hora, vencimento, NIF, contrato e documentos dos trabalhadores'], aprovar: ['Aprova horas e ausências', 'Depois de aprovadas, quem as registou já não as muda'] };
  const OBRAS = { todas: 'Todas as obras', suas: 'Só as obras em que está na equipa, é responsável ou tem tarefas' };

  const N = (s) => { const k = Object.keys(AREAS), o = {}; [...s.replace(/\s/g, '')].forEach((x, i) => { o[k[i]] = +x; }); return o; };
  //                                         orc obr dia age equ hor sto com fin cli cat doc def
  const P = (id, grupo, nome, desc, n, x) => ({ id: 'c-' + id, grupo, nome, desc, n: N(n), valores: false, pessoal: false, aprovar: false, obras: 'todas', ramos: [], ...x });
  const V = { valores: true }, VA = { valores: true, aprovar: true };
  const GRUPOS = ['Gestão', 'Técnicos', 'Obra', 'Ofícios', 'Fora da empresa'];
  const CARGOS = [
    P('ger', 'Gestão', 'Gerência', 'Gere todas as áreas, menos os acessos e os cargos', '3333333333333', { valores: true, pessoal: true, aprovar: true }),
    P('fin', 'Gestão', 'Gestão financeira', 'Contas, banco, tesouraria, relatórios e encomendas; consulta obras e orçamentos', '1100111233131', V),
    P('rh', 'Gestão', 'Recursos humanos', 'Trabalhadores, horas, ausências, formação e processamento de salários', '0112330000020', { pessoal: true, aprovar: true }),
    P('adm', 'Gestão', 'Administrativo', 'Clientes, agenda, encomendas, documentos e registo de faturas', '1113112223130', V),
    P('com', 'Gestão', 'Comercial', 'Clientes, oportunidades e orçamentos', '3102000003110', V),
    P('comp', 'Gestão', 'Compras', 'Pedidos de preços, encomendas, fornecedores e stock', '0101003301310', V),
    P('dob', 'Técnicos', 'Diretor de obra', 'Dirige as suas obras: custos, equipa, compras, diário e autos', '1333133301120', { ...VA, obras: 'suas' }),
    P('dp', 'Técnicos', 'Diretor de produção', 'Acompanha todas as obras, com custos, equipa e compras', '2333233312230', VA),
    P('eciv', 'Técnicos', 'Engenheiro civil', 'Obras, orçamentos, qualidade e compras', '2333132201220', VA),
    P('eele', 'Técnicos', 'Engenheiro eletrotécnico', 'Obras, orçamentos, verificações e catálogo das áreas elétricas', '2333132201220', { ...VA, ramos: ['ele', 'tel', 'seg', 'sol', 'ele2'] }),
    P('emec', 'Técnicos', 'Engenheiro mecânico', 'Obras, orçamentos, verificações e catálogo de climatização, água e gás', '2333132201220', { ...VA, ramos: ['cli', 'can', 'gas', 'ele2'] }),
    P('arq', 'Técnicos', 'Arquiteto', 'Projetos, plantas, escolhas do cliente e qualidade', '1222020000120', V),
    P('orc', 'Técnicos', 'Orçamentista e medidor', 'Orçamentos, medições, catálogo e preços de fornecedores', '3101000202300', V),
    P('prep', 'Técnicos', 'Preparador de obra', 'Plano, plantas, material e pedidos', '0222122200110', {}),
    P('seg', 'Técnicos', 'Técnico de segurança', 'Segurança, formação, proteção individual e pessoas em obra', '0132220000020', {}),
    P('top', 'Técnicos', 'Topógrafo', 'Plantas, diário, tarefas e as suas horas', '0122020000010', {}),
    P('egr', 'Obra', 'Encarregado geral', 'Todas as obras, com equipa, horas, diário, material e encomendas, sem valores', '0333133301110', { aprovar: true }),
    P('enc', 'Obra', 'Encarregado de obra', 'As suas obras, com equipa, horas, diário e material, sem valores', '0333133201110', { aprovar: true, obras: 'suas' }),
    P('chef', 'Obra', 'Chefe de equipa', 'Horas da equipa, diário, tarefas e material, sem valores', '0123132000110', {}),
    P('arm', 'Obra', 'Fiel de armazém', 'Stock, ferramentas, carrinhas e receção de encomendas, sem preços', '0102023200200', {}),
    P('mot', 'Obra', 'Motorista e manobrador', 'Tarefas, máquinas, material e as suas horas', '0112022000000', {}),
    ...[['ele', 'Eletricista', ['ele', 'tel', 'seg', 'sol']], ['can', 'Canalizador', ['can', 'gas']], ['ped', 'Pedreiro', ['ped', 'rea', 'est']], ['dry', 'Montador de drywall', ['dry']], ['pin', 'Pintor', ['pin']], ['car', 'Carpinteiro', ['car']], ['ser', 'Serralheiro', ['ser', 'cai', 'met']], ['cli', 'Técnico de climatização', ['cli']], ['lad', 'Ladrilhador', ['pav']], ['cob', 'Impermeabilizador e telhador', ['cob', 'imp']], ['arm2', 'Armador de ferro e cofrador', ['bet', 'met']], ['srv', 'Servente', []], ['apr', 'Aprendiz ou estagiário', []]]
      .map(([id, nome, ramos]) => P('of-' + id, 'Ofícios', nome, 'As suas horas, tarefas, diário, verificações e material, sem valores', '0122022000100', { ramos })),
    P('cont', 'Fora da empresa', 'Contabilista', 'Consulta contas, bancos, documentos e mapas de horas, sem mudar nada', '1100110111011', { valores: true, pessoal: true }),
    P('fis', 'Fora da empresa', 'Fiscalização ou dono de obra', 'Consulta as obras em que está na equipa: diário, qualidade e plano', '0111000000000', { obras: 'suas' }),
    P('sub', 'Fora da empresa', 'Subempreiteiro', 'Tarefas, diário e pendências das obras em que está na equipa', '0122000000000', { obras: 'suas' }),
  ];

  // O que um nível obriga: quem gere orçamentos tem de ver os preços, e assim por diante.
  const normal = (c) => {
    const n = {}; Object.keys(AREAS).forEach((k) => { n[k] = Math.max(0, Math.min(3, Math.round(+((c.n || {})[k]) || 0))); });
    if (n.orcamentos >= 2 && !n.clientes) n.clientes = 1; if (n.orcamentos >= 2 && !n.catalogo) n.catalogo = 1;
    return { ...c, n, valores: !!c.valores || n.orcamentos > 0 || n.financeiro > 0, pessoal: !!c.pessoal || n.equipa === 3, aprovar: !!c.aprovar, obras: c.obras === 'suas' ? 'suas' : 'todas' };
  };

  const VALORES = ['horas.custoH', 'horas.acr', 'obras.limite', 'obras.valor', 'obras.venda', 'obras.custo', 'movs.custo', 'usos.custo', 'usos.custoH', 'equip.custoH', 'equip.compraV', 'equip.compraD', 'equip.custo', 'artigos.custo', 'extras.custo', 'extras.venda', 'subs.valor', 'subs.ret', 'contratos.valor', 'tarefas.valor', 'pedidos.custoE', 'escolhas.verba', 'escolhas.preco', 'escolhas.opcoes', 'compras.preco', 'config.margem', 'documentos.notas'];
  const PESSOAL = ['custoH', 'docs', 'fich', 'notas', 'vinculo', 'admissao', 'fimContrato', 'salario', 'subAlim', 'nif', 'niss', 'cc', 'nasc', 'morada', 'iban', 'exame', 'emerg', 'conta'].map((k) => 'equipa.' + k).concat('ausencias.notas', 'ausencias.fotos');
  const compilar = (cargo) => {
    const c = normal(cargo), n = c.n, v = c.valores, le = new Set(['config', 'cargos', 'artigos']), gere = new Set(), reg = new Set(), propria = new Set();
    const L = (...xs) => xs.join(' ').split(' ').forEach((x) => le.add(x)), E = (nivel, xs) => { if (nivel >= 2) xs.split(' ').forEach((x) => { le.add(x); (nivel === 3 ? gere : reg).add(x); }); };
    if (n.obras || n.diario || n.agenda || n.horas || n.stock || n.compras) L('obras projetos');
    if (n.obras || n.diario || n.agenda || n.equipa || n.horas || n.stock || n.financeiro || n.orcamentos >= 2) L('equipa turmas');
    if (n.obras) L('plantas conversas escala tarefas clientes atas'); if (n.obras >= 2 || (n.obras && v)) L('extras subs contratos licencas escolhas fornecedores'); if (n.obras === 3) L('externos');
    if (n.obras === 2) E(2, 'plantas conversas atas'); if (n.obras === 3) { E(3, 'obras plantas conversas licencas extras atas externos residuos'); if (v) E(3, 'projetos subs contratos escolhas'); }
    // para o custo de cada obra bater certo, quem vê valores lê também o que a obra gastou
    if (n.obras && v) L('horas movs usos compras equip artinfo autos locais');
    if (n.diario) L('diario verificacoes modelos defeitos pedidos plantas incidentes epi formacoes residuos'); if (n.diario === 2) E(2, 'diario verificacoes defeitos pedidos incidentes conversas'); if (n.diario === 3) E(3, 'diario verificacoes modelos defeitos pedidos incidentes epi formacoes conversas externos residuos');
    if (n.diario > 0 && n.diario < 3) { propria.add('incidentes'); propria.add('epi'); }
    if (n.agenda) L('tarefas escala contratos'.replace(' contratos', v ? ' contratos' : '')); E(n.agenda, 'tarefas'); if (n.agenda === 3) E(3, 'escala');
    if (n.equipa) L('epi formacoes'); if (n.equipa === 2) E(3, 'epi formacoes turmas'); if (n.equipa === 3) E(3, 'equipa epi formacoes turmas escala'); if (n.equipa) propria.delete('epi');
    if (n.horas) L('horas ausencias'); E(n.horas, 'horas ausencias'); if (n.horas === 2) { propria.add('ausencias'); if (!(v && n.obras)) propria.add('horas'); }
    if (n.stock) L('artinfo movs locais equip usos'); if (n.stock === 2) E(2, 'movs usos'); if (n.stock === 3) E(3, 'artinfo movs locais equip usos');
    if (n.compras) L('compras fornecedores'); if (n.compras && v) L('consultas'); if (n.compras >= 2) E(n.compras, 'compras'); if (n.compras >= 2 && v) E(n.compras, 'fornecedores consultas'); if (n.compras && n.stock > 1) E(2, 'compras');
    if (n.orcamentos) L('orcamentos oportunidades modelosorc clientes projetos'); E(n.orcamentos, 'orcamentos oportunidades modelosorc'); if (n.orcamentos === 3) E(Math.max(2, n.obras), 'obras projetos');
    if (n.financeiro) L('contas autos fixas extrato compras fornecedores clientes obras projetos extras subs horas movs usos equip artinfo contratos mensagens orcamentos locais'); E(n.financeiro, 'contas autos fixas extrato mensagens'); if (n.financeiro >= 2 || (n.obras === 3 && v)) E(3, 'autos');
    if (n.clientes) L('clientes inqueritos'); if (n.clientes >= 2) L('mensagens'); E(n.clientes, 'clientes inqueritos mensagens');
    E(n.catalogo, 'artigos'); if (n.documentos) L('documentos licencas'); E(n.documentos, 'documentos licencas'); if (n.defs) L('regras feitas'); if (n.defs >= 2) E(3, 'config regras feitas modelos'); if (n.financeiro >= 2) E(3, 'config');
    const contasObra = v && n.obras > 0 && !n.financeiro; if (contasObra) L('contas'); gere.forEach((x) => reg.delete(x));
    const mostra = [...(v ? VALORES : []), ...(c.pessoal ? PESSOAL : []), ...(n.clientes >= 2 || n.orcamentos >= 2 || n.financeiro ? ['clientes.nif', 'clientes.notas', 'clientes.tabela', 'clientes.etiquetas'] : []), ...(n.compras >= 2 || n.financeiro ? ['fornecedores.nif', 'fornecedores.notas', 'fornecedores.docs', 'fornecedores.fich', 'fornecedores.nota10', 'subs.fich'] : []), ...(n.financeiro || n.orcamentos >= 2 || n.defs ? ['config.iban', 'config.nib', 'config.email'] : []), ...(n.financeiro ? ['config.caixa'] : [])];
    const o = (s) => [...s].sort();
    return { le: o(le), gere: o(gere), regista: o(reg), propria: o(propria), mostra: mostra.sort(), suas: c.obras === 'suas', aprova: c.aprovar, cfg: n.defs >= 2 ? 'tudo' : n.financeiro || n.defs ? 'ler' : '', contasObra, escr: n.financeiro > 0 || n.documentos > 0 || n.compras >= 2, pess: c.pessoal, partilha: n.orcamentos === 3 || (n.obras === 3 && v) };
  };
  // Cargo pronto a guardar: o que o dono escolheu e a lista que o servidor cumpre.
  const pronto = (c) => { const x = normal(c); return { id: x.id, nome: x.nome, grupo: x.grupo || 'Gestão', desc: x.desc || '', n: x.n, valores: x.valores, pessoal: x.pessoal, aprovar: x.aprovar, obras: x.obras, ramos: x.ramos || [], s: compilar(x) }; };

  // As quatro funções de base, para quem ainda não tem cargo: exatamente o que já podiam fazer.
  const T = N('3333333333333'), BASE = { dono: { n: T, valores: true, pessoal: true, aprovar: true, obras: 'todas' }, encarregado: { n: N('0333133301110'), valores: false, pessoal: false, aprovar: true, obras: 'todas' }, obra: { n: N('0122022000000'), valores: false, pessoal: false, aprovar: false, obras: 'todas' } };
  BASE.gestao = BASE.escritorio = BASE.dono;
  raiz.PERMS = { NIVEIS, AREAS, MARCAS, OBRAS, GRUPOS, CARGOS, BASE, VALORES, PESSOAL, normal, compilar, pronto };
  if (typeof module !== 'undefined') module.exports = raiz.PERMS;
})(typeof window !== 'undefined' ? window : globalThis);
