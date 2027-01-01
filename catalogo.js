// ConstruçãoDR — catálogos de partida. Sem preços: cada empresa põe os seus.
// As quantidades dos «trabalhos» são uma proposta de partida e devem ser ajustadas por cada empresa.
(function (raiz) {
  const m = 'material', h = 'mao', t = 'trabalho', s = 'servico';
  const R = {
    ele: { nome: 'Eletricista', itens: [
      ['h', h, 'Mão de obra de eletricista', 'h'], ['aj', h, 'Mão de obra de ajudante de eletricista', 'h'],
      ['f15', m, 'Fio H07V-U 1,5 mm²', 'm'], ['f25', m, 'Fio H07V-U 2,5 mm²', 'm'], ['f6', m, 'Fio H07V-R 6 mm²', 'm'], ['xv', m, 'Cabo XV 3G2,5 mm²', 'm'], ['utp', m, 'Cabo de rede UTP categoria 6', 'm'],
      ['t16', m, 'Tubo VD 16 mm', 'm'], ['t20', m, 'Tubo VD 20 mm', 'm'], ['t25', m, 'Tubo VD 25 mm', 'm'], ['t32', m, 'Tubo VD 32 mm', 'm'], ['cx', m, 'Caixa de aparelhagem', 'un'], ['cd', m, 'Caixa de derivação', 'un'], ['tcd', m, 'Tampa de caixa de derivação', 'un'], ['pcd', m, 'Parafuso para tampa de caixa de derivação', 'un'], ['l2', m, 'Ligador rápido de 2 condutores', 'un'], ['l3', m, 'Ligador rápido de 3 condutores', 'un'], ['l5', m, 'Ligador rápido de 5 condutores', 'un'],
      ['b16', m, 'Boquilha de 16 mm', 'un'], ['b20', m, 'Boquilha de 20 mm', 'un'], ['b25', m, 'Boquilha de 25 mm', 'un'], ['b32', m, 'Boquilha de 32 mm', 'un'], ['a16', m, 'Abraçadeira para tubo de 16 mm', 'un'], ['a20', m, 'Abraçadeira para tubo de 20 mm', 'un'], ['a25', m, 'Abraçadeira para tubo de 25 mm', 'un'], ['pca', m, 'Parafuso para caixa de aparelhagem', 'un'],
      ['tom', m, 'Tomada com terra, completa', 'un'], ['int', m, 'Interruptor simples, completo', 'un'], ['com', m, 'Comutador de escada, completo', 'un'], ['rj', m, 'Tomada RJ45, completa', 'un'], ['led', m, 'Projetor LED de encastrar', 'un'],
      ['qd', m, 'Quadro elétrico de encastrar', 'un'], ['d10', m, 'Disjuntor 10 A', 'un'], ['d16', m, 'Disjuntor 16 A', 'un'], ['id', m, 'Interruptor diferencial 40 A, 30 mA', 'un'],
      ['w1', t, 'Ponto de tomada', 'un', { f25: 24, t20: 8, cx: 1, tom: 1, h: 0.8 }], ['w2', t, 'Ponto de luz com interruptor', 'un', { f15: 24, t16: 10, cx: 1, int: 1, h: 1 }], ['w3', t, 'Ponto de rede RJ45', 'un', { utp: 15, t20: 15, cx: 1, rj: 1, h: 0.9 }], ['w4', t, 'Projetor LED instalado', 'un', { led: 1, h: 0.3 }], ['w5', t, 'Quadro elétrico montado, 8 circuitos', 'un', { qd: 1, d10: 3, d16: 5, id: 2, h: 6 }], ['w6', t, 'Caixa de derivação instalada e ligada', 'un', { cd: 1, tcd: 1, pcd: 4, l3: 3, b20: 4, h: 0.5 }],
      ['ens', s, 'Ensaios e verificação da instalação', 'vg']] },
    can: { nome: 'Canalizador', itens: [
      ['h', h, 'Mão de obra de canalizador', 'h'], ['aj', h, 'Mão de obra de ajudante de canalizador', 'h'],
      ['m16', m, 'Tubo multicamada 16 mm', 'm'], ['m20', m, 'Tubo multicamada 20 mm', 'm'], ['m26', m, 'Tubo multicamada 26 mm', 'm'], ['iso', m, 'Isolamento para tubo', 'm'], ['p40', m, 'Tubo PVC 40 mm', 'm'], ['p50', m, 'Tubo PVC 50 mm', 'm'], ['p110', m, 'Tubo PVC 110 mm', 'm'],
      ['ac', m, 'Acessório para multicamada', 'un'], ['ap', m, 'Acessório de PVC', 'un'], ['ve', m, 'Válvula de esquadria', 'un'], ['vs', m, 'Válvula de seccionamento', 'un'], ['sif', m, 'Sifão', 'un'], ['ral', m, 'Ralo de duche', 'un'], ['flx', m, 'Ligação flexível', 'un'], ['fxs', m, 'Conjunto de fixação para sanita', 'un'], ['fxl', m, 'Conjunto de fixação para lavatório', 'un'], ['fxt', m, 'Conjunto de fixação para termoacumulador', 'un'], ['gs', m, 'Grupo de segurança', 'un'], ['sil', m, 'Silicone sanitário', 'tubo'],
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
  // Outras áreas. Divisões e nomes de atividade segundo a CAE Rev.4, secção F (Decreto-Lei n.º 9/2025). Cada linha: código|tipo|nome|unidade|componentes do trabalho.
  const Z = {
    con: ['Construção de edifícios', `h|h|Mão de obra de oficial|h
aj|h|Mão de obra de servente|h
enc|h|Encarregado de obra|h
est|s|Montagem e desmontagem de estaleiro|vg
sub|s|Subempreitada|vg
ved|m|Vedação de estaleiro|m
plc|m|Placa de identificação da obra|un
w1|t|Vedação de estaleiro montada|m|ved:1,aj:0.3`],
    rea: ['Remodelação e reabilitação', `h|h|Mão de obra de oficial|h
aj|h|Mão de obra de servente|h
pro|m|Proteção de pavimento e mobiliário|m²
fit|m|Fita de proteção|m
sac|m|Saco para entulho|un
arg|m|Argamassa de reparação, saco de 25 kg|saco
ent|s|Remoção de entulho, por contentor|un
w1|t|Proteção da zona de trabalho|m²|pro:1.1,fit:0.8,aj:0.08
w2|t|Remoção de revestimento cerâmico|m²|aj:0.6,sac:1.2
w3|t|Reparação localizada de parede|m²|arg:0.4,h:0.6`],
    bet: ['Betão armado e cofragem', `h|h|Mão de obra de carpinteiro de cofragem|h
fe|h|Mão de obra de armador de ferro|h
aj|h|Mão de obra de servente|h
be|m|Betão pronto|m³
aco|m|Aço A500 em varão|kg
mal|m|Malha eletrossoldada|m²
pai|m|Painel de cofragem|m²
des|m|Óleo descofrante|l
esp|m|Espaçador para armadura|un
ara|m|Arame recozido|kg
bom|s|Bombagem de betão|vg
w1|t|Cofragem e descofragem|m²|pai:0.2,des:0.1,h:1,aj:0.5
w2|t|Armadura montada|kg|aco:1.05,ara:0.01,fe:0.03
w3|t|Betonagem|m³|be:1.03,h:0.6,aj:1.2`],
    met: ['Estruturas metálicas', `h|h|Mão de obra de serralheiro montador|h
aj|h|Mão de obra de ajudante|h
per|m|Perfil de aço laminado|kg
chp|m|Chapa de aço|kg
par|m|Parafuso de alta resistência com porca e anilha|un
anc|m|Bucha metálica de ancoragem|un
pri|m|Primário anticorrosivo|l
gru|s|Aluguer de grua com operador|h
w1|t|Estrutura de aço montada|kg|per:1.05,pri:0.02,h:0.04`],
    cob: ['Telhados e coberturas', `h|h|Mão de obra de oficial de telhados|h
aj|h|Mão de obra de ajudante|h
tel|m|Telha cerâmica|un
cum|m|Cumeeira|un
rip|m|Ripa de madeira tratada|m
sub|m|Subtelha|m²
psw|m|Painel sandwich de cobertura|m²
pft|m|Parafuso para painel de cobertura|un
cal|m|Caleira|m
tub|m|Tubo de queda|m
scal|m|Suporte de caleira|un
ruf|m|Rufo metálico|m
w1|t|Telhado de telha cerâmica sobre ripado|m²|tel:14,rip:3,h:0.6,aj:0.4
w2|t|Cobertura em painel sandwich|m²|psw:1.05,pft:4,h:0.35,aj:0.2
w3|t|Caleira instalada|m|cal:1.05,scal:2,h:0.35`],
    imp: ['Impermeabilização', `h|h|Mão de obra de impermeabilizador|h
aj|h|Mão de obra de ajudante|h
pri|m|Primário betuminoso|kg
tb|m|Tela betuminosa|m²
pvc|m|Membrana de PVC|m²
geo|m|Geotêxtil|m²
liq|m|Membrana líquida|kg
ban|m|Banda de reforço de cantos|m
ral|m|Ralo para cobertura plana|un
ens|s|Ensaio de estanquidade|vg
w1|t|Tela betuminosa em duas camadas|m²|pri:0.3,tb:2.2,geo:1.1,h:0.5
w2|t|Membrana líquida em duas demãos|m²|liq:1.5,ban:0.5,h:0.35`],
    dem: ['Demolições', `h|h|Mão de obra de manobrador|h
aj|h|Mão de obra de servente|h
mar|s|Aluguer de martelo demolidor|dia
con|s|Contentor de entulho, com transporte|un
tri|s|Entrega de resíduos em operador licenciado|vg
w1|t|Demolição de parede de alvenaria|m²|aj:0.8
w2|t|Picagem de pavimento|m²|aj:0.7
w3|t|Remoção de teto falso|m²|aj:0.25`],
    ter: ['Escavações e movimento de terras', `h|h|Mão de obra de manobrador|h
aj|h|Mão de obra de servente|h
ret|s|Aluguer de retroescavadora com operador|h
gir|s|Aluguer de giratória com operador|h
cam|s|Transporte de terras em camião|h
toe|m|Tout-venant|m³
are|m|Areia|m³
geo|m|Geotêxtil|m²
w1|t|Abertura de vala|m³|aj:0.3
w2|t|Aterro com tout-venant compactado|m³|toe:1.25,aj:0.3`],
    fur: ['Perfurações e sondagens', `h|h|Mão de obra de sondador|h
aj|h|Mão de obra de ajudante|h
per|s|Perfuração, por metro|m
tub|m|Tubo de revestimento de furo|m
sei|m|Seixo calibrado|m³
bom|m|Bomba submersível|un
ens|s|Ensaio de caudal|vg`],
    and: ['Andaimes e equipamento', `h|h|Mão de obra de montador de andaimes|h
aj|h|Mão de obra de ajudante|h
alu|s|Aluguer de andaime, por m² e mês|m²
pla|s|Aluguer de plataforma elevatória|dia
red|m|Rede de proteção|m²
anc|m|Ancoragem de andaime|un
w1|t|Montagem e desmontagem de andaime|m²|h:0.15,aj:0.15,anc:0.05`],
    cli: ['Climatização e ventilação', `h|h|Mão de obra de técnico de climatização|h
aj|h|Mão de obra de ajudante|h
spl|m|Ar condicionado mono split|un
bdc|m|Bomba de calor para águas quentes|un
cob|m|Tubo de cobre isolado 1/4" + 3/8"|m
cab|m|Cabo de interligação 4G1,5 mm²|m
con|m|Tubo de condensados|m
sup|m|Suporte para unidade exterior|un
cal|m|Calha para tubagem|m
ven|m|Ventilador de extração|un
con2|m|Conduta flexível|m
gre|m|Grelha de ventilação|un
vac|s|Vácuo, carga e ensaio|vg
w1|t|Mono split instalado, até 5 m de tubagem|un|spl:1,cob:5,cab:6,con:5,sup:1,cal:4,h:5,aj:5
w2|t|Extrator de casa de banho instalado|un|ven:1,con2:3,gre:1,h:1.5`],
    gas: ['Redes de gás', `h|h|Mão de obra de instalador de gás|h
aj|h|Mão de obra de ajudante|h
cu|m|Tubo de cobre para gás|m
ace|m|Acessório de cobre|un
val|m|Válvula de corte de gás|un
red|m|Redutor de pressão|un
det|m|Detetor de gás|un
ens|s|Ensaio de estanquidade|vg
ins|s|Inspeção por entidade reconhecida|vg
w1|t|Ponto de gás|un|cu:5,ace:4,val:1,h:2`],
    sol: ['Energia solar', `h|h|Mão de obra de instalador|h
aj|h|Mão de obra de ajudante|h
pai|m|Módulo fotovoltaico|un
inv|m|Inversor|un
est|m|Estrutura de fixação, por módulo|un
cdc|m|Cabo solar 6 mm²|m
mc|m|Par de fichas para cabo solar|un
pro|m|Quadro de proteções|un
bat|m|Bateria|un
ter|m|Coletor solar térmico com depósito|un
reg|s|Registo ou comunicação da instalação|vg
w1|t|Módulo fotovoltaico instalado|un|pai:1,est:1,cdc:4,mc:1,h:1,aj:1`],
    tel: ['Telecomunicações e redes', `h|h|Mão de obra de instalador|h
aj|h|Mão de obra de ajudante|h
utp|m|Cabo de rede UTP categoria 6|m
coa|m|Cabo coaxial|m
fib|m|Cabo de fibra ótica|m
ati|m|Armário de telecomunicações|un
rj|m|Tomada RJ45, completa|un
tv|m|Tomada coaxial, completa|un
pat|m|Painel de ligações de 24 portas|un
cam|m|Câmara de videovigilância|un
ens|s|Ensaios e relatório da rede|vg
w1|t|Ponto de rede RJ45|un|utp:15,rj:1,h:0.9
w2|t|Câmara de videovigilância instalada|un|cam:1,utp:20,h:1.5`],
    seg: ['Segurança e incêndio', `h|h|Mão de obra de técnico|h
aj|h|Mão de obra de ajudante|h
cen|m|Central de deteção de incêndio|un
det|m|Detetor ótico de fumo|un
bot|m|Botão de alarme manual|un
sir|m|Sirene|un
cab|m|Cabo resistente ao fogo|m
ext|m|Extintor|un
sin|m|Sinalização de segurança|un
ilu|m|Bloco autónomo de emergência|un
ens|s|Ensaio e entrada em serviço|vg
w1|t|Detetor de fumo instalado|un|det:1,cab:10,h:0.6
w2|t|Extintor colocado e sinalizado|un|ext:1,sin:1,h:0.3`],
    ele2: ['Elevadores e automatismos', `h|h|Mão de obra de técnico|h
aj|h|Mão de obra de ajudante|h
por|m|Motor para portão|un
com|m|Comando|un
fot|m|Par de fotocélulas|un
est|m|Motor para estore|un
man|s|Manutenção periódica|vg
w1|t|Automatismo de portão instalado|un|por:1,com:2,fot:1,h:5`],
    iso: ['Isolamento térmico e acústico', `h|h|Mão de obra de aplicador|h
aj|h|Mão de obra de ajudante|h
eps|m|Placa de EPS para ETICS 60 mm|m²
xps|m|Placa de XPS 60 mm|m²
la|m|Lã mineral 60 mm|m²
col|m|Argamassa de colagem e barramento, saco de 25 kg|saco
buc|m|Bucha para isolamento|un
red|m|Rede de fibra de vidro|m²
aca|m|Revestimento acrílico de acabamento|kg
per|m|Perfil de arranque|m
w1|t|Sistema ETICS completo|m²|eps:1.05,col:0.4,buc:6,red:1.1,aca:2.5,h:1.2,aj:0.5`],
    est: ['Estuques e rebocos', `h|h|Mão de obra de estucador|h
aj|h|Mão de obra de ajudante|h
ges|m|Gesso de projetar, saco de 25 kg|saco
aca|m|Massa de acabamento, saco de 20 kg|saco
reb|m|Argamassa de reboco, saco de 25 kg|saco
can|m|Cantoneira de reforço|m
red|m|Rede de reforço|m²
w1|t|Estuque projetado e acabado|m²|ges:0.5,aca:0.05,h:0.35,aj:0.15
w2|t|Reboco exterior|m²|reb:1,red:0.2,h:0.5,aj:0.25`],
    pin: ['Pintura', `h|h|Mão de obra de pintor|h
aj|h|Mão de obra de ajudante de pintor|h
pri|m|Primário|l
int|m|Tinta plástica para interior|l
ext|m|Tinta para exterior|l
esm|m|Esmalte|l
ver|m|Verniz|l
mas|m|Massa de reparação|kg
fit|m|Fita de pintor|m
pla|m|Plástico de proteção|m²
lix|m|Folha de lixa|un
w1|t|Pintura de paredes interiores, duas demãos|m²|pri:0.1,int:0.2,mas:0.1,fit:0.5,h:0.18
w2|t|Pintura de tetos, duas demãos|m²|int:0.2,fit:0.5,h:0.2
w3|t|Pintura de fachada, duas demãos|m²|pri:0.12,ext:0.28,h:0.22
w4|t|Porta esmaltada, duas faces|un|esm:0.5,lix:2,h:2.5`],
    pav: ['Pavimentos e revestimentos', `h|h|Mão de obra de ladrilhador|h
aj|h|Mão de obra de servente|h
cer|m|Revestimento cerâmico|m²
cc|m|Cimento-cola, saco de 25 kg|saco
bet|m|Betumação para juntas|kg
cru|m|Espaçador para juntas|un
flu|m|Pavimento flutuante|m²
vin|m|Pavimento vinílico|m²
sub|m|Manta para pavimento flutuante|m²
rod|m|Rodapé|m
aut|m|Massa autonivelante, saco de 25 kg|saco
per|m|Perfil de remate|m
w1|t|Assentamento de cerâmica|m²|cer:1.08,cc:0.2,bet:0.4,h:0.8,aj:0.2
w2|t|Pavimento flutuante aplicado|m²|flu:1.07,sub:1.05,h:0.3
w3|t|Rodapé aplicado|m|rod:1.05,h:0.12`],
    car: ['Carpintaria e cozinhas', `h|h|Mão de obra de carpinteiro|h
aj|h|Mão de obra de ajudante|h
por|m|Porta interior com aro e guarnições|un
fer|m|Conjunto de puxadores e fechadura|un
dob|m|Dobradiça|un
esp|m|Espuma de poliuretano|un
mov|m|Móvel de cozinha, por metro|m
tam|m|Tampo de cozinha|m
rou|m|Frente de roupeiro|m²
dec|m|Deck de madeira|m²
w1|t|Porta interior instalada|un|por:1,fer:1,dob:3,esp:0.5,h:2.5
w2|t|Móveis de cozinha montados|m|mov:1,tam:1,h:3,aj:1.5`],
    cai: ['Caixilharia e vidros', `h|h|Mão de obra de montador de caixilharia|h
aj|h|Mão de obra de ajudante|h
alu|m|Janela de alumínio com corte térmico|m²
pvc|m|Janela de PVC|m²
vid|m|Vidro duplo|m²
est|m|Estore com caixa|un
sil|m|Silicone neutro|tubo
fix|m|Parafuso de fixação de aro|un
esp|m|Espuma de poliuretano|un
w1|t|Janela instalada e vedada|m²|alu:1,fix:6,sil:0.7,esp:0.5,h:1.2,aj:0.6`],
    ser: ['Serralharia', `h|h|Mão de obra de serralheiro|h
aj|h|Mão de obra de ajudante|h
per|m|Perfil tubular de aço|m
cha|m|Chapa de aço|kg
ino|m|Tubo de aço inoxidável|m
ele|m|Consumíveis de soldadura|kg
pri|m|Primário anticorrosivo|l
por|m|Portão metálico|un
fix|m|Bucha metálica de ancoragem|un
w1|t|Guarda metálica instalada|m|per:6,ele:0.1,pri:0.1,fix:2,h:2.5`],
    lim: ['Limpeza de fim de obra', `h|h|Mão de obra de limpeza|h
pro|m|Produto de limpeza|l
sac|m|Saco para resíduos|un
maq|s|Aluguer de máquina de limpeza|dia
w1|t|Limpeza de fim de obra|m²|h:0.12,pro:0.03,sac:0.05`],
    inf: ['Redes de águas e esgotos', `h|h|Mão de obra de canalizador de redes|h
aj|h|Mão de obra de servente|h
pe|m|Tubo PEAD 63 mm|m
p125|m|Tubo de saneamento 125 mm|m
p200|m|Tubo de saneamento 200 mm|m
cai|m|Caixa de visita|un
tam|m|Tampa de caixa de visita|un
are|m|Areia|m³
fit|m|Fita de sinalização|m
ret|s|Aluguer de retroescavadora com operador|h
w1|t|Coletor de 200 mm em vala aberta|m|p200:1.03,are:0.15,fit:1,h:0.25,aj:0.25
w2|t|Caixa de visita colocada|un|cai:1,tam:1,h:3,aj:3`],
    via: ['Estradas e pavimentação', `h|h|Mão de obra de oficial|h
aj|h|Mão de obra de servente|h
bet|m|Mistura betuminosa a quente|t
emu|m|Emulsão betuminosa|kg
toe|m|Tout-venant|m³
lan|m|Lancil de betão|m
tin|m|Tinta para marcação rodoviária|kg
cil|s|Aluguer de cilindro com operador|h
w1|t|Camada de tout-venant de 20 cm|m²|toe:0.25,h:0.03,aj:0.03
w2|t|Lancil assente|m|lan:1,h:0.25,aj:0.25`],
    ext: ['Arranjos exteriores e calçada', `h|h|Mão de obra de calceteiro|h
aj|h|Mão de obra de servente|h
cub|m|Cubo de granito|m²
cal|m|Pedra para calçada portuguesa|m²
pav|m|Pavê de betão|m²
are|m|Areia|m³
lan|m|Lancil de betão|m
mur|m|Bloco para muro|un
red|m|Vedação de rede|m
rel|m|Relva em rolo|m²
w1|t|Pavê assente sobre areia|m²|pav:1.03,are:0.05,h:0.4,aj:0.4
w2|t|Calçada portuguesa|m²|cal:1.05,are:0.08,h:1.2,aj:0.6`],
    pis: ['Piscinas', `h|h|Mão de obra de técnico|h
aj|h|Mão de obra de ajudante|h
bom|m|Bomba de filtração|un
fil|m|Filtro de areia|un
ski|m|Skimmer|un
pro|m|Projetor subaquático|un
tel|m|Tela armada|m²
tub|m|Tubo PVC de pressão 50 mm|m
man|s|Manutenção periódica|vg
w1|t|Tela armada aplicada|m²|tel:1.1,h:0.8`],
  };
  const tp = { h, m, t, s };
  for (const k in Z) R[k] = { nome: Z[k][0], itens: Z[k][1].split('\n').map((l) => { const [c, x, nome, un, comps] = l.trim().split('|'); return [c, tp[x], nome, un, ...(comps ? [Object.fromEntries(comps.split(',').map((y) => { const [a, b] = y.split(':'); return [a, +b]; }))] : [])]; }) };
  const grupos = [['Construção e estrutura', ['con', 'rea', 'ped', 'bet', 'met', 'cob', 'imp', 'and']], ['Instalações', ['ele', 'can', 'cli', 'gas', 'sol', 'tel', 'seg', 'ele2', 'iso']], ['Acabamentos', ['dry', 'est', 'pin', 'pav', 'car', 'cai', 'ser', 'lim']], ['Terrenos, redes e exteriores', ['dem', 'ter', 'fur', 'inf', 'via', 'ext', 'pis']]];
  // Conjuntos: o que costuma ir junto com um artigo, por unidade. Propostas de partida, que cada empresa muda na ficha do artigo.
  const pl = { pa: 15, fi: 1.4, ms: 0.35 }, mec = { cx: 1, pca: 2, b20: 1 }, K = {
    ele: { cd: { tcd: 1, pcd: 4, l3: 3, b20: 4 }, cx: { pca: 2, b20: 1 }, tom: mec, int: mec, com: mec, rj: mec, led: { l3: 1 }, qd: { d10: 3, d16: 5, id: 2, b25: 8 }, t16: { a16: 2 }, t20: { a20: 2 }, t25: { a25: 2 } },
    can: { san: { ve: 1, flx: 1, ap: 1, fxs: 1, sil: 0.25 }, lav: { tor: 1, sif: 1, ve: 2, flx: 2, fxl: 1, sil: 0.25 }, bas: { ral: 1, sil: 0.5 }, ter: { gs: 1, vs: 1, flx: 2, fxt: 1 }, tor: { ve: 2, flx: 2 } },
    dry: { pn: pl, ph: pl, pf: pl, tc: { su: 0.7 }, ca: { bu: 2, ba: 1 } }, ped: { t11: { am: 0.05 }, az: { cc: 0.19, bt: 0.37 } },
    cob: { psw: { pft: 4 }, cal: { scal: 2 } }, cli: { spl: { cob: 5, cab: 6, con: 5, sup: 1, cal: 4 }, ven: { con2: 3, gre: 1 } }, sol: { pai: { est: 1, cdc: 4, mc: 1 } }, tel: { rj: { utp: 15 }, cam: { utp: 20 } }, seg: { det: { cab: 10 }, ext: { sin: 1 } }, ele2: { por: { com: 2, fot: 1 } }, iso: { eps: { col: 0.4, buc: 6, red: 1.1 } },
    pav: { cer: { cc: 0.2, bet: 0.4 }, flu: { sub: 1 } }, car: { por: { fer: 1, dob: 3, esp: 0.5 } }, cai: { alu: { fix: 6, sil: 0.7, esp: 0.5 }, pvc: { fix: 6, sil: 0.7, esp: 0.5 } }, pis: { bom: { fil: 1 } }, inf: { cai: { tam: 1 } },
  };
  const itens = {}; const ramos = {};
  for (const k in R) { ramos[k] = R[k].nome; R[k].itens.forEach(([c, tipo, nome, un, comps]) => { const id = 'b-' + k + '-' + c; itens[id] = { id, ramo: k, tipo, nome, un, custo: null, base: true, ...(comps ? { comps: Object.entries(comps).map(([x, q]) => ({ id: 'b-' + k + '-' + x, q })) } : {}), ...((K[k] || {})[c] ? { kit: Object.entries(K[k][c]).map(([x, q]) => ({ id: 'b-' + k + '-' + x, q })) } : {}) }; }); }
  const X = { ramos, grupos, itens, tipos: { trabalho: 'Trabalho', material: 'Material', mao: 'Mão de obra', servico: 'Serviço' }, unidades: ['un', 'm', 'm²', 'm³', 'h', 'kg', 'l', 'saco', 'tubo', 'vg', 'dia', 't'] };
  raiz.CAT = X; if (typeof module !== 'undefined') module.exports = X;
})(typeof window !== 'undefined' ? window : globalThis);
