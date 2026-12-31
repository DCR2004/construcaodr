// ConstruçãoDR — catálogos de partida. Sem preços: cada empresa põe os seus.
// As quantidades dos «trabalhos» são uma proposta de partida e devem ser ajustadas por cada empresa.
(function (raiz) {
  const m = 'material', h = 'mao', t = 'trabalho', s = 'servico';
  const R = {
    ele: { nome: 'Eletricista', itens: [
      ['h', h, 'Mão de obra de eletricista', 'h'], ['aj', h, 'Mão de obra de ajudante de eletricista', 'h'],
      ['f15', m, 'Fio H07V-U 1,5 mm²', 'm'], ['f25', m, 'Fio H07V-U 2,5 mm²', 'm'], ['f6', m, 'Fio H07V-R 6 mm²', 'm'], ['xv', m, 'Cabo XV 3G2,5 mm²', 'm'], ['utp', m, 'Cabo de rede UTP categoria 6', 'm'],
      ['t16', m, 'Tubo VD 16 mm', 'm'], ['t20', m, 'Tubo VD 20 mm', 'm'], ['cx', m, 'Caixa de aparelhagem', 'un'], ['cd', m, 'Caixa de derivação', 'un'],
      ['tom', m, 'Tomada com terra, completa', 'un'], ['int', m, 'Interruptor simples, completo', 'un'], ['com', m, 'Comutador de escada, completo', 'un'], ['rj', m, 'Tomada RJ45, completa', 'un'], ['led', m, 'Projetor LED de encastrar', 'un'],
      ['qd', m, 'Quadro elétrico de encastrar', 'un'], ['d10', m, 'Disjuntor 10 A', 'un'], ['d16', m, 'Disjuntor 16 A', 'un'], ['id', m, 'Interruptor diferencial 40 A, 30 mA', 'un'],
      ['w1', t, 'Ponto de tomada', 'un', { f25: 24, t20: 8, cx: 1, tom: 1, h: 0.8 }], ['w2', t, 'Ponto de luz com interruptor', 'un', { f15: 24, t16: 10, cx: 1, int: 1, h: 1 }], ['w3', t, 'Ponto de rede RJ45', 'un', { utp: 15, t20: 15, cx: 1, rj: 1, h: 0.9 }], ['w4', t, 'Projetor LED instalado', 'un', { led: 1, h: 0.3 }], ['w5', t, 'Quadro elétrico montado, 8 circuitos', 'un', { qd: 1, d10: 3, d16: 5, id: 2, h: 6 }],
      ['ens', s, 'Ensaios e verificação da instalação', 'vg']] },
    can: { nome: 'Canalizador', itens: [
      ['h', h, 'Mão de obra de canalizador', 'h'], ['aj', h, 'Mão de obra de ajudante de canalizador', 'h'],
      ['m16', m, 'Tubo multicamada 16 mm', 'm'], ['m20', m, 'Tubo multicamada 20 mm', 'm'], ['m26', m, 'Tubo multicamada 26 mm', 'm'], ['iso', m, 'Isolamento para tubo', 'm'], ['p40', m, 'Tubo PVC 40 mm', 'm'], ['p50', m, 'Tubo PVC 50 mm', 'm'], ['p110', m, 'Tubo PVC 110 mm', 'm'],
      ['ac', m, 'Acessório para multicamada', 'un'], ['ap', m, 'Acessório de PVC', 'un'], ['ve', m, 'Válvula de esquadria', 'un'], ['vs', m, 'Válvula de seccionamento', 'un'], ['sif', m, 'Sifão', 'un'], ['ral', m, 'Ralo de duche', 'un'],
      ['san', m, 'Sanita com tanque', 'un'], ['lav', m, 'Lavatório', 'un'], ['tor', m, 'Torneira misturadora', 'un'], ['bas', m, 'Base de duche', 'un'], ['ter', m, 'Termoacumulador', 'un'],
      ['w1', t, 'Ponto de água fria', 'un', { m16: 6, ac: 4, ve: 1, h: 1.2 }], ['w2', t, 'Ponto de água quente', 'un', { m16: 6, iso: 6, ac: 4, ve: 1, h: 1.4 }], ['w3', t, 'Ponto de esgoto 40 mm', 'un', { p40: 3, ap: 3, h: 1 }], ['w4', t, 'Sanita instalada', 'un', { san: 1, ap: 1, ve: 1, h: 2 }], ['w5', t, 'Lavatório com misturadora instalado', 'un', { lav: 1, tor: 1, sif: 1, h: 1.5 }],
      ['ens', s, 'Ensaio de pressão da rede', 'vg']] },
    dry: { nome: 'Drywall', itens: [
      ['h', h, 'Mão de obra de montador de drywall', 'h'], ['aj', h, 'Mão de obra de ajudante de montador', 'h'],
      ['pn', m, 'Placa de gesso normal 13 mm', 'm²'], ['ph', m, 'Placa de gesso hidrófuga 13 mm', 'm²'], ['pf', m, 'Placa de gesso corta-fogo 13 mm', 'm²'],
      ['mt', m, 'Montante 48 mm', 'm'], ['ca', m, 'Canal 48 mm', 'm'], ['tc', m, 'Perfil de teto 47 mm', 'm'], ['cn', m, 'Cantoneira perimetral', 'm'], ['su', m, 'Suspensão para teto', 'un'],
      ['la', m, 'Lã mineral 45 mm', 'm²'], ['pa', m, 'Parafuso para placa', 'un'], ['bu', m, 'Bucha com parafuso', 'un'], ['fi', m, 'Fita de juntas', 'm'], ['ms', m, 'Massa de juntas', 'kg'], ['ba', m, 'Banda acústica', 'm'], ['al', m, 'Alçapão de visita', 'un'],
      ['w1', t, 'Parede divisória com uma placa por face e lã', 'm²', { pn: 2.1, mt: 2.2, ca: 0.8, la: 1.05, pa: 26, fi: 2.8, ms: 0.7, ba: 0.8, h: 0.7 }], ['w2', t, 'Teto falso contínuo', 'm²', { pn: 1.05, tc: 2.2, cn: 0.6, su: 1.5, pa: 15, fi: 1.4, ms: 0.35, h: 0.6 }], ['w3', t, 'Forro de parede com lã', 'm²', { pn: 1.05, mt: 2.2, ca: 0.8, la: 1.05, pa: 13, fi: 1.4, ms: 0.35, ba: 0.8, h: 0.45 }], ['w4', t, 'Alçapão instalado', 'un', { al: 1, h: 0.75 }]] },
    ped: { nome: 'Pedreiro', itens: [
      ['h', h, 'Mão de obra de pedreiro', 'h'], ['aj', h, 'Mão de obra de servente', 'h'],
      ['ci', m, 'Cimento, saco de 25 kg', 'saco'], ['ar', m, 'Areia', 'm³'], ['br', m, 'Brita', 'm³'], ['am', m, 'Argamassa de assentamento, saco de 25 kg', 'saco'], ['rb', m, 'Argamassa de reboco, saco de 25 kg', 'saco'],
      ['t11', m, 'Tijolo 30×20×11 cm', 'un'], ['t15', m, 'Tijolo 30×20×15 cm', 'un'], ['bl', m, 'Bloco de betão 50×20×20 cm', 'un'], ['cc', m, 'Cimento-cola, saco de 25 kg', 'saco'], ['bt', m, 'Betumação para juntas', 'kg'], ['az', m, 'Revestimento cerâmico', 'm²'], ['ma', m, 'Malha eletrossoldada', 'm²'], ['im', m, 'Impermeabilizante', 'kg'],
      ['w1', t, 'Parede de tijolo de 11 cm', 'm²', { t11: 16.5, am: 0.8, h: 0.7, aj: 0.35 }], ['w2', t, 'Reboco interior, por face', 'm²', { rb: 0.9, h: 0.45, aj: 0.2 }], ['w3', t, 'Assentamento de cerâmica', 'm²', { az: 1.08, cc: 0.2, bt: 0.4, h: 0.8, aj: 0.2 }], ['w4', t, 'Betonilha de 5 cm', 'm²', { ci: 0.7, ar: 0.055, h: 0.3, aj: 0.3 }], ['w5', t, 'Demolição de parede de alvenaria', 'm²', { aj: 0.8 }],
      ['ent', s, 'Remoção de entulho, por contentor', 'un']] },
  };
  const itens = {}; const ramos = {};
  for (const k in R) { ramos[k] = R[k].nome; R[k].itens.forEach(([c, tipo, nome, un, comps]) => { const id = 'b-' + k + '-' + c; itens[id] = { id, ramo: k, tipo, nome, un, custo: null, base: true, ...(comps ? { comps: Object.entries(comps).map(([x, q]) => ({ id: 'b-' + k + '-' + x, q })) } : {}) }; }); }
  const X = { ramos, itens, tipos: { trabalho: 'Trabalho', material: 'Material', mao: 'Mão de obra', servico: 'Serviço' }, unidades: ['un', 'm', 'm²', 'm³', 'h', 'kg', 'l', 'saco', 'vg', 'dia'] };
  raiz.CAT = X; if (typeof module !== 'undefined') module.exports = X;
})(typeof window !== 'undefined' ? window : globalThis);
