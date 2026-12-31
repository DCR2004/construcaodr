// ConstruçãoDR — listas e modelos de verificação de partida. Os valores de aceitação são os do projeto e da regulamentação aplicável: a página não os afirma.
(function () {
  const m = (id, nome, ramo, itens) => ({ id, nome, ramo, itens: itens.split('|').map((t) => { const v = t.endsWith('#'); return { t: v ? t.slice(0, -1) : t, v }; }), base: true });
  window.MOD = {
    verif: [
      m('m-ele1', 'Instalação elétrica: antes de fechar paredes', 'ele', 'Traçado das canalizações conforme o projeto|Caixas à altura e no sítio definidos|Secção e cor dos condutores corretas|Raios de curvatura e fixações dos tubos|Afastamento a água e gás respeitado|Fotografias tiradas antes de fechar'),
      m('m-ele2', 'Instalação elétrica: ensaios finais', 'ele', 'Inspeção visual concluída|Continuidade dos condutores de proteção (Ω)#|Resistência de isolamento (MΩ)#|Resistência de terra (Ω)#|Disparo do diferencial: corrente (mA)#|Disparo do diferencial: tempo (ms)#|Polaridade das tomadas|Aperto dos bornes do quadro|Circuitos identificados no quadro|Esquema do quadro entregue'),
      m('m-can1', 'Rede de água: ensaio de pressão', 'can', 'Rede completa, visível e sem isolamento|Purga do ar feita|Pressão de ensaio (bar)#|Duração do ensaio (min)#|Pressão no fim (bar)#|Sem fugas em uniões e acessórios|Válvulas de corte acessíveis'),
      m('m-can2', 'Esgotos: ensaio de estanquidade', 'can', 'Inclinação dos ramais confirmada (%)#|Altura de água no ensaio (m)#|Duração do ensaio (min)#|Sem perdas de água|Sifões instalados e com fecho hídrico|Ventilação da rede feita'),
      m('m-dry1', 'Drywall: estrutura antes de placar', 'dry', 'Implantação e prumo das guias|Afastamento dos montantes (mm)#|Reforços para cargas suspensas|Instalações ensaiadas antes de fechar|Isolamento colocado sem falhas|Banda acústica no perímetro'),
      m('m-dry2', 'Drywall: acabamento', 'dry', 'Parafusos sem saliências|Juntas desencontradas|Fita e massa em todas as juntas|Planeza da superfície (mm em 2 m)#|Cantoneiras alinhadas|Superfície pronta para pintar'),
      m('m-ped1', 'Alvenaria', 'ped', 'Implantação confirmada|Prumo (mm)#|Nivelamento das fiadas|Travamento nos cantos|Vãos com as medidas do projeto|Lintéis com apoio suficiente|Ligação à estrutura'),
      m('m-ped2', 'Revestimentos e ladrilhos', 'ped', 'Suporte limpo, seco e plano|Impermeabilização aplicada nas zonas húmidas|Planeza (mm em 2 m)#|Juntas uniformes|Sem peças ocas ao toque|Pendentes para o ralo|Remates e silicone'),
      m('m-seg1', 'Segurança do dia em obra', '', 'Equipamento de proteção individual em uso|Acessos e passagens desimpedidos|Andaimes e escadas em bom estado|Aberturas e bordos protegidos|Quadro de obra com diferencial a funcionar|Extintor e caixa de primeiros socorros|Trabalhadores informados dos riscos do dia|Arrumação e resíduos separados'),
      m('m-ent1', 'Entrega ao cliente', '', 'Pendências corrigidas|Limpeza final|Equipamentos a funcionar e explicados|Manuais e garantias entregues|Telas finais ou esquemas entregues|Chaves e comandos entregues'),
    ],
    docsT: ['Aptidão médica', 'Formação em segurança', 'Seguro de acidentes de trabalho', 'Carta de condução', 'Cartão de cidadão ou título de residência', 'Certificação profissional'],
    docsF: ['Alvará ou certificado IMPIC', 'Seguro de acidentes de trabalho', 'Seguro de responsabilidade civil', 'Certidão da Autoridade Tributária', 'Certidão da Segurança Social', 'Folha de remunerações'],
    docsE: ['Inspeção periódica', 'Seguro', 'Calibração', 'Verificação de segurança', 'Imposto único de circulação'],
    docTipos: ['Alvará ou certificado', 'Seguro', 'Contrato', 'Projeto ou desenho', 'Licença', 'Livro de obra', 'Plano de segurança', 'Ficha técnica', 'Certificado', 'Garantia', 'Outro'],
    cats: ['Material direto', 'Subempreitada', 'Aluguer de equipamento', 'Combustível', 'Portagens e estacionamento', 'Refeições e estadias', 'Resíduos', 'Ferramentas', 'Seguros', 'Renda e serviços', 'Salários e encargos', 'Impostos', 'Outros'],
    aus: ['Férias', 'Baixa médica', 'Falta justificada', 'Falta injustificada', 'Licença parental', 'Formação', 'Outra'],
    fases: ['Novo', 'Visita marcada', 'A orçamentar', 'Proposta entregue', 'Ganho', 'Perdido'],
  };
})();
