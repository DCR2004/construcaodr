// ConstruçãoDR — conjuntos de artigos por área: o que costuma ir junto com cada artigo, por unidade.
// São propostas de partida, sem preços. Cada empresa muda-as em «Conjuntos» ou na ficha do artigo.
// Linhas: «+código|nome|unidade» é um material novo; «$código|nome|unidade» é um serviço novo; «artigo=acessório:quantidade,…» é um conjunto.
(function (raiz) {
  'use strict';
  const X = raiz.CAT || (typeof require === 'function' ? require('./catalogo.js') : null);
  const D = {
    ele: `+bp|Bucha com parafuso de 6 mm|un
+buc|Bucim estanque de 20 mm|un
+abx|Abraçadeira para cabo|un
+cde|Caixa de derivação estanque|un
+tvc|Tomada coaxial, completa|un
+dim|Regulador de luz, completo|un
+ine|Interruptor de estores, completo|un
+mov|Detetor de movimento|un
+arm|Armadura LED saliente|un
+cal|Calha técnica|m
+acc|Acessório para calha técnica|un
+tfg|Tomada de 32 A para placa de cozinha|un
+f6g|Cabo XV 3G6 mm²|m
+d32|Disjuntor 32 A|un
+ida|Interruptor diferencial 40 A, 30 mA, tipo A|un
+car|Carregador para veículo elétrico|un
+elt|Elétrodo de terra|un
+abt|Abraçadeira para elétrodo de terra|un
+f16|Condutor de terra H07V-R 16 mm²|m
+cvt|Caixa de visita para terra|un
+dst|Descarregador de sobretensões|un
cde=l3:3,buc:4,bp:2
tvc=cx:1,pca:2,b20:1
dim=cx:1,pca:2,b20:1
ine=cx:1,pca:2,b20:1
mov=l3:1,bp:2
arm=l3:1,bp:2
cal=bp:2,acc:0.3
xv=abx:3
tfg=f6g:10,d32:1,cx:1,pca:2
car=f6g:15,d32:1,ida:1,bp:4
elt=abt:1,f16:5,cvt:1`,
    can: `+b16|Abraçadeira para tubo multicamada de 16 mm|un
+b20|Abraçadeira para tubo multicamada de 20 mm|un
+b26|Abraçadeira para tubo multicamada de 26 mm|un
+a40|Abraçadeira para tubo PVC de 40 mm|un
+a50|Abraçadeira para tubo PVC de 50 mm|un
+a110|Abraçadeira para tubo PVC de 110 mm|un
+col|Cola para PVC|l
+bid|Bidé|un
+fxb|Conjunto de fixação para bidé|un
+lvl|Lava-loiça|un
+sfl|Sifão duplo para lava-loiça|un
+enc|Estrutura com autoclismo de encastrar|un
+plc|Placa de comando de autoclismo|un
+suz|Sanita suspensa|un
+tmq|Torneira de máquina de lavar|un
+ctr|Coletor de distribuição de 4 saídas|un
+cxc|Caixa para coletor|un
+coi|Coluna de duche|un
+mon|Misturadora de duche|un
+red|Redutor de pressão para água|un
+fta|Filtro de água|un
m16=ac:0.5,b16:1,iso:1
m20=ac:0.5,b20:1,iso:1
m26=ac:0.4,b26:1,iso:1
p40=ap:0.5,a40:1,col:0.01
p50=ap:0.5,a50:1,col:0.01
p110=ap:0.4,a110:0.7,col:0.02
bid=tor:1,ve:2,flx:2,sif:1,fxb:1,sil:0.25
lvl=tor:1,ve:2,flx:2,sfl:1,sil:0.5
suz=enc:1,plc:1,sil:0.25
tmq=flx:1,sif:1
ctr=cxc:1,vs:2,ac:5
mon=coi:1,ac:2
red=vs:2,fta:1`,
    dry: `+m70|Montante 70 mm|m
+c70|Canal 70 mm|m
+pt|Parafuso metal com metal|un
+cnt|Cantoneira de reforço de canto|m
+la6|Lã mineral 60 mm|m²
+plt|Placa de teto amovível 60×60 cm|m²
+ppr|Perfil principal para teto amovível|m
+pse|Perfil secundário para teto amovível|m
+var|Varão roscado de suspensão|m
+ptp|Estrutura para porta de correr embutida|un
+ref|Reforço em madeira para móveis suspensos|m
+foc|Foco de encastrar com aro|un
mt=pt:1
m70=pt:1
c70=bu:2,ba:1
cn=bu:2
plt=ppr:0.85,pse:2.5,cn:0.5,su:0.7
su=var:0.5,bu:1
al=pa:8,cnt:2
ptp=pn:3.5,pa:40,ms:1
ref=pt:6`,
    ped: `+ce|Cruzeta para juntas|un
+niv|Nivelador de ladrilho|un
+rde|Rede de fibra de vidro para reboco|m²
+ctr|Cantoneira para reboco|m
+adj|Adjuvante plastificante|l
+ver|Verga pré-esforçada|m
+soc|Soco para ombreira e peitoril|m
+tam|Tela de reforço para impermeabilização|m²
+mur|Gancho de ancoragem de parede|un
+tub|Negativo em tubo para passagens|un
+sot|Soleira em pedra|m
+blv|Bloco de vidro 19×19×8 cm|un
+var|Varão de aço de 6 mm|m
t15=am:0.06,mur:0.1
bl=am:0.06,mur:0.1,var:0.3
az=cc:0.19,bt:0.37,ce:12
blv=am:0.03,var:0.4
ma=ci:0.7,ar:0.05
im=tam:0.35
ver=am:0.1
sot=cc:0.1,bt:0.1
rb=rde:0.5,ctr:0.1
ci=ar:0.1,adj:0.1`,
    con: `+pos|Poste para vedação|un
+bas|Base de betão para vedação|un
+por|Portão de estaleiro|un
+sin|Sinal de segurança de obra|un
+wc|Sanitário portátil, por mês|un
+cnt|Contentor de estaleiro, por mês|un
+qel|Quadro elétrico de obra|un
+cbo|Cabo de alimentação de obra|m
+ext|Extintor de estaleiro|un
+kit|Caixa de primeiros socorros|un
+cap|Capacete de proteção|un
+col|Colete refletor|un
+luv|Par de luvas de proteção|un
+ocu|Óculos de proteção|un
+lin|Guarda-corpos provisório|m
+mon|Montante para guarda-corpos|un
ved=pos:0.4,bas:0.4,sin:0.05
plc=pos:2
por=pos:2,bas:2,sin:3
cnt=ext:1,kit:1
qel=cbo:25,ext:1
cap=col:1,luv:2,ocu:1
lin=mon:0.5
est=wc:1,cnt:1,qel:1,plc:1`,
    rea: `+pri|Primário de aderência|l
+cc|Cimento-cola, saco de 25 kg|saco
+bet|Betumação para juntas|kg
+cer|Revestimento cerâmico|m²
+gr|Grampo ou rede para fissuras|m
+ms|Massa de acabamento|kg
+tin|Tinta plástica|l
+fta|Plástico de proteção|m²
+res|Resina de injeção para fissuras|kg
+inj|Injetor para resina|un
+ant|Produto contra humidade e salitre|l
+jan|Janela de alumínio|m²
+esp|Espuma de poliuretano|un
+sil|Silicone neutro|tubo
+lam|Lâmpada ou ponto de luz substituído|un
pro=fit:0.5
arg=pri:0.2,sac:0.2
cer=cc:0.2,bet:0.4,pri:0.15
res=inj:6
gr=ms:0.3,tin:0.1
ant=arg:0.2
jan=esp:0.5,sil:0.7,sac:0.5
ms=pri:0.1,tin:0.3
ent=sac:30`,
    bet: `+a8|Varão A500 de 8 mm|kg
+a10|Varão A500 de 10 mm|kg
+a12|Varão A500 de 12 mm|kg
+pru|Prumo metálico|un
+vig|Viga de cofragem|m
+tir|Tirante de cofragem com cone|un
+cur|Produto de cura|l
+blo|Abobadilha para laje aligeirada|un
+vgt|Vigota pré-esforçada|m
+jun|Junta de dilatação hidroexpansiva|m
+lim|Betão de limpeza|m³
+pol|Película de polietileno|m²
+res|Resina para ancoragem química|un
+fib|Fibras para betão|kg
+cof|Tubo de cofragem para pilar|m
aco=ara:0.01,esp:0.1
a8=ara:0.012,esp:0.15
a10=ara:0.01,esp:0.1
a12=ara:0.008,esp:0.08
mal=esp:4,ara:0.02
pai=des:0.1,tir:0.8,vig:1.5
be=cur:0.8,pol:6
vgt=blo:4,pru:0.5,mal:0.55
cof=a12:8,des:0.05
jun=res:0.05
lim=pol:10`,
    met: `+hea|Perfil HEA|kg
+ipe|Perfil IPE|kg
+tub|Tubo estrutural|kg
+bas|Placa de base|un
+gro|Argamassa de nivelamento|saco
+elt|Consumíveis de soldadura|kg
+int|Tinta intumescente|kg
+esm|Esmalte de acabamento|l
+mad|Madre metálica para cobertura|m
+esq|Esquadro de ligação|un
+aut|Parafuso autoperfurante|un
+col|Chapa colaborante|m²
+con|Conector para laje mista|un
+mal|Malha eletrossoldada|m²
per=pri:0.006,elt:0.01,par:0.05
hea=pri:0.006,elt:0.01,par:0.05
ipe=pri:0.008,elt:0.01,par:0.05
tub=pri:0.01,elt:0.015
chp=pri:0.01,elt:0.02
bas=anc:4,gro:0.5
mad=esq:0.2,aut:0.8
col=aut:6,con:5,mal:1.1
int=pri:0.1`,
    cob: `+tes|Telha de remate|un
+tev|Telha de ventilação|un
+pas|Parafuso para subtelha|un
+grt|Gancho para telha|un
+bcm|Banda para cumeeira|m
+ang|Ângulo para tubo de queda|un
+abr|Abraçadeira para tubo de queda|un
+ral|Bocal de saída para caleira|un
+rem|Remate de chapa para painel|m
+ved|Banda vedante para painel|m
+jan|Janela de sótão|un
+aro|Aro de estanquidade para janela de sótão|un
+slc|Silicone para exterior|tubo
+rpf|Rebite estanque|un
+lmi|Lã mineral para cobertura 80 mm|m²
+tpb|Topo de caleira|un
tel=grt:0.2,rip:0.25
cum=bcm:0.33,grt:1
sub=pas:5,ved:0.5
psw=pft:4,ved:1,rem:0.3
cal=scal:2,ral:0.1,tpb:0.1,slc:0.05
tub=abr:0.6,ang:0.3
ruf=rpf:4,slc:0.1
jan=aro:1,rip:4,slc:1
lmi=sub:1.05`,
    imp: `+tba|Tela betuminosa autoprotegida|m²
+gas|Gás para maçarico|kg
+per|Perfil de remate para tela|m
+fix|Fixação mecânica para membrana|un
+col|Cola para membrana de PVC|kg
+drn|Membrana drenante de pitões|m²
+tub|Tubo de drenagem|m
+bri|Brita lavada|m³
+arg|Argamassa impermeável bicomponente|kg
+rde|Rede de reforço em fibra de vidro|m²
+mas|Mástique de poliuretano|tubo
+fnj|Fundo de junta|m
+epd|Membrana de EPDM|m²
+lju|Laje térmica para cobertura plana|m²
tb=pri:0.3,gas:0.1,per:0.2
tba=tb:1,pri:0.3,gas:0.1,per:0.2
pvc=geo:1.1,fix:4,per:0.3
epd=col:0.4,per:0.3,geo:1.1
liq=ban:0.3,rde:0.4
arg=rde:0.35,ban:0.3
drn=fix:3,per:0.3,geo:1.1
tub=geo:1.5,bri:0.1
ral=ban:1,liq:0.5
mas=fnj:3`,
    dem: `+big|Saco grande para entulho|un
+pol|Plástico de proteção|m²
+fit|Fita de sinalização|m
+mas|Máscara de proteção FFP3|un
+fat|Fato de proteção descartável|un
+dis|Disco de corte diamantado|un
+pon|Ponteiro para martelo|un
+pru|Prumo de escoramento|un
+via|Viga de escoramento|m
+man|Manga de descarga de entulho|m
+aps|Aspirador industrial, por dia|dia
$cor|Corte de betão com disco|m
$car|Carote em betão|un
$ami|Remoção de fibrocimento por empresa autorizada|m²
mar=pon:0.3,mas:2
con=big:5,tri:1,fit:20
cor=dis:0.03,pol:1
car=pol:2
ami=fat:0.1,mas:0.2,pol:1.2
pru=via:1.5
man=fit:2
pol=fit:1`,
    ter: `+bri|Brita|m³
+tbd|Tubo de drenagem de 160 mm|m
+fsi|Fita de sinalização|m
+est|Estaca de marcação|un
+cal|Cal para marcação|kg
+mem|Membrana drenante de pitões|m²
+gab|Gabião metálico|m³
+pes|Pedra para gabião|m³
+grl|Geogrelha|m²
+blo|Bloco para muro de suporte|un
+ent|Painel de entivação, por dia|dia
$cil|Aluguer de cilindro compactador|h
$lev|Levantamento topográfico|vg
$dep|Depósito de terras em local autorizado|m³
toe=cil:0.03,geo:3
are=geo:3
tbd=bri:0.15,geo:1.6
gab=pes:1.1,geo:1
blo=bri:0.02,grl:0.1
cam=dep:8
ret=fsi:5,est:1
mem=geo:1.1
lev=est:10,cal:5`,
    fur: `+flt|Tubo filtro ranhurado|m
+ben|Bentonite em pó|kg
+tam|Tampa sanitária para furo|un
+tpe|Tubo PEAD para coluna de água|m
+cab|Cabo submersível 3G2,5 mm²|m
+crd|Corda de segurança|m
+qdb|Quadro de comando da bomba|un
+snd|Sonda de nível|un
+val|Válvula antirretorno|un
+vbo|Vaso de expansão|un
+prs|Pressóstato|un
+man|Manómetro|un
+cim|Cimento para selagem, saco de 25 kg|saco
+cam|Caixa de proteção da cabeça do furo|un
$lic|Comunicação ou título de utilização do furo|vg
$ana|Análise da água|vg
bom=tpe:50,cab:50,crd:50,qdb:1,snd:2,val:1
tub=sei:0.03,cim:0.05
flt=sei:0.04
per=ben:2
tam=cam:1,cim:1
vbo=prs:1,man:1,val:1
lic=ana:1
tpe=crd:1`,
    and: `+plt|Plataforma de andaime|un
+gua|Guarda-corpos de andaime|m
+rod|Rodapé de andaime|m
+bas|Base regulável|un
+dia|Diagonal de contraventamento|un
+esc|Escada de acesso para andaime|un
+cap|Cobertura de passagem de peões|m
+sin|Sinal de segurança|un
+tor|Torre móvel de alumínio, por dia|dia
+arn|Arnês com linha de vida|un
+lnv|Linha de vida temporária|m
+ptp|Ponto de ancoragem para linha de vida|un
+rfs|Rede de fixação de segurança horizontal|m²
$tra|Transporte do andaime|vg
$pla2|Plano de montagem e verificação do andaime|vg
alu=red:1,anc:0.05,plt:0.15,gua:0.4,rod:0.4
plt=gua:3,rod:3
bas=dia:0.5
esc=gua:2
cap=sin:0.3,bas:0.7
pla2=sin:4
tor=arn:1,sin:1
lnv=ptp:0.2,arn:0.1
rfs=ptp:0.3`,
    cli: `+spd|Ar condicionado multi split, unidade exterior|un
+spi|Ar condicionado, unidade interior|un
+amo|Apoio antivibração|un
+dis|Disjuntor 16 A|un
+bmc|Bomba de condensados|un
+gas|Gás refrigerante R32|kg
+acd|Acessório para conduta rígida|un
+abr|Abraçadeira para conduta|un
+cnd|Conduta rígida em aço galvanizado|m
+vmc|Central de ventilação mecânica|un
+bca|Boca de extração|un
+rad|Radiador de água|un
+vra|Válvula termostática com detentor|un
+sra|Suporte para radiador|un
+tmt|Termóstato|un
+col|Coletor para piso radiante|un
+tpr|Tubo para piso radiante|m
+plr|Placa isolante para piso radiante|m²
+bpe|Banda perimetral|m
+gse|Grupo de segurança|un
+vex|Vaso de expansão|un
+flx|Ligação flexível|un
spl=cob:5,cab:6,con:5,sup:1,cal:4,amo:4,dis:1
spd=sup:1,amo:4,dis:1,cab:10
spi=cob:7,cab:8,con:5,cal:4
bdc=gse:1,vex:1,flx:2,dis:1
ven=con2:3,gre:1,abr:2
vmc=bca:4,con2:20,abr:8,gre:1
cnd=abr:0.7,acd:0.3
rad=vra:1,sra:2
tpr=plr:0.15,bpe:0.1
col=tmt:1,tpr:80`,
    gas: `+abr|Abraçadeira para tubo de gás|un
+man|Manga de proteção para atravessamento|un
+cxg|Caixa para contador de gás|un
+flx|Ligação flexível para gás|m
+esq|Esquentador|un
+cal|Caldeira mural|un
+cha|Conduta de exaustão para esquentador|un
+gre|Grelha de ventilação permanente|un
+elv|Eletroválvula de gás|un
+pla|Placa de cozinha a gás|un
+rmp|Rampa para garrafas de gás|un
+arm|Armário para garrafas de gás|un
+man2|Manómetro para gás|un
+flw|Solda forte|kg
+peg|Tubo PEAD para gás|m
+fsi|Fita de sinalização para gás|m
cu=ace:0.5,abr:1,flw:0.01
val=ace:2
red=man2:1,ace:2
det=elv:1
esq=cha:1,val:1,flx:1,gre:1
cal=cha:1,val:1,flx:1,gre:1
pla=val:1,flx:1
rmp=arm:1,red:1
peg=fsi:1,ace:0.1
cxg=red:1,val:1`,
    sol: `+grm|Grampo de fixação de módulo|un
+cal|Calha de alumínio para módulos|m
+gan|Gancho para telha|un
+las|Lastro para cobertura plana|un
+tri|Triângulo de inclinação|un
+ccc|Disjuntor para corrente contínua|un
+dps|Descarregador de sobretensões para corrente contínua|un
+f6a|Cabo de corrente alternada 3G6 mm²|m
+mic|Microinversor|un
+ctt|Contador de energia inteligente|un
+ter2|Condutor de terra 6 mm²|m
+cbb|Conjunto de cabos para bateria|un
+bmb|Grupo de circulação solar|un
+vex|Vaso de expansão solar|un
+gli|Fluido solar|l
+tcs|Tubo para circuito solar com isolamento|m
+abr|Abraçadeira para cabo resistente ao sol|un
pai=est:1,cdc:4,mc:1,grm:4,ter2:1
inv=pro:1,f6a:10,ctt:1
mic=f6a:3,pro:0.25
est=cal:2.2,gan:2
tri=las:2,grm:2
pro=ccc:1,dps:1
bat=cbb:1,ctt:1
ter=bmb:1,vex:1,gli:15,tcs:20
cdc=abr:2`,
    tel: `+tub|Tubo VD 20 mm|m
+cxa|Caixa de aparelhagem|un
+org|Chicote de ligação UTP de 1 m|un
+swt|Comutador de rede|un
+rou|Ponto de acesso sem fios|un
+ofo|Tomada de fibra ótica|un
+pig|Conector de fibra ótica|un
+ant|Antena de televisão|un
+mas|Mastro de antena|un
+amp|Amplificador de sinal|un
+rep|Repartidor de sinal|un
+grv|Gravador de videovigilância|un
+dsc|Disco para gravador|un
+vdp|Videoporteiro|un
+mnt|Monitor interior de videoporteiro|un
+ali|Fonte de alimentação|un
+trn|Trinco elétrico|un
+fxc|Ficha coaxial|un
+bra|Bandeja para armário|un
+car|Placa de aviso de videovigilância|un
rj=utp:15,cxa:1,org:1
tv=coa:15,cxa:1,fxc:2
ofo=fib:15,pig:2
ati=pat:1,bra:1,swt:1,org:12
pat=org:24
rou=utp:20,org:1
ant=mas:1,amp:1,rep:1,coa:20,fxc:6
cam=utp:20,org:1
grv=dsc:1,org:1,car:2
vdp=mnt:1,ali:1,trn:1,utp:20
utp=tub:0.7`,
    seg: `+bas|Base para detetor|un
+bat|Bateria de reserva|un
+dtt|Detetor de temperatura|un
+dtg|Detetor de monóxido de carbono|un
+sup|Suporte para extintor|un
+pfg|Porta corta-fogo|un
+mol|Mola de porta|un
+bar|Barra antipânico|un
+sel|Selante corta-fogo|tubo
+col|Gola intumescente|un
+car|Carretel de incêndio|un
+arm|Armário para carretel|un
+spr|Aspersor automático|un
+tac|Tubo de aço para rede de incêndio|m
+ain|Central de alarme de intrusão|un
+mov|Detetor de movimento|un
+ctc|Contacto magnético|un
+tcl|Teclado de comando|un
+cba|Cabo de alarme|m
cen=bat:2,sir:1,bot:1
det=bas:1,cab:10
dtt=bas:1,cab:10
bot=cab:10,sin:1
sir=cab:10
ext=sup:1,sin:1
ilu=cab:8,sin:1
pfg=mol:1,bar:1,sin:1,sel:1
car=arm:1,sin:1,tac:6
spr=tac:3
ain=tcl:1,sir:1,bat:1
mov=cba:12
ctc=cba:10`,
    ele2: `+crm|Cremalheira para portão de correr|m
+bra|Braço articulado para portão de batente|un
+lam|Lâmpada de aviso|un
+rec|Recetor de rádio|un
+btp|Botão de pressão ou teclado|un
+bat|Bateria de reserva|un
+mol|Mola de torção para portão seccionado|un
+cbo|Cabo de controlo|m
+sup|Suporte de motor para estore|un
+int|Interruptor de estores|un
+eix|Eixo octogonal para estore|m
+bar|Barreira automática|un
+lac|Laço detetor de veículos|un
+prt|Porta automática de correr|un
+rad|Sensor de presença para porta|un
+mot|Motor para portão seccionado|un
+cab|Cabo de tração para elevador|m
+lub|Lubrificante técnico|un
+ilu|Iluminação de emergência de cabina|un
por=com:2,fot:1,crm:4,lam:1,cbo:15
est=sup:1,int:1,eix:1.5
mot=com:2,fot:1,mol:1
bar=lac:1,fot:1,com:4,cbo:20
prt=rad:2,bat:1,btp:1
fot=cbo:10
com=rec:0.5
man=lub:1
btp=cbo:10
cab=lub:0.05`,
    iso: `+e80|Placa de EPS para ETICS 80 mm|m²
+e100|Placa de EPS para ETICS 100 mm|m²
+lmf|Placa de lã mineral para ETICS 60 mm|m²
+bl8|Bucha para isolamento de 120 mm|un
+pri|Primário de regularização|kg
+cto|Cantoneira com rede|m
+pei|Perfil de peitoril|m
+pin|Perfil pingadeira|m
+esp|Espuma de poliuretano|un
+mas|Mástique de vedação|tubo
+fib|Fibra de celulose insuflada|kg
+bvp|Barreira de vapor|m²
+fbv|Fita para barreira de vapor|m
+fix|Fixação para isolamento|un
+poj|Poliuretano projetado|m²
+acu|Membrana acústica|m²
+ban|Banda resiliente|m
+crt|Aglomerado de cortiça 50 mm|m²
eps=col:0.4,buc:6,red:1.1,pri:0.25,aca:2.5,cto:0.3
e80=col:0.4,bl8:6,red:1.1,pri:0.25,aca:2.5,cto:0.3
e100=col:0.4,bl8:6,red:1.1,pri:0.25,aca:2.5,cto:0.3
lmf=col:0.45,bl8:8,red:1.1,pri:0.25,aca:2.5,cto:0.3
crt=col:0.4,buc:6,red:1.1,pri:0.25,aca:2.5
xps=fix:4,mas:0.05
la=bvp:1.1,fbv:1,fix:3
per=fix:3
fib=bvp:0.15
acu=ban:0.5,fix:4`,
    est: `+pri|Primário de aderência|l
+rco|Cantoneira em PVC com rede|m
+gmc|Gesso manual, saco de 25 kg|saco
+san|Sanca em gesso|m
+col|Cola de gesso, saco de 25 kg|saco
+flo|Florão em gesso|un
+lix|Folha de lixa|un
+mon|Massa monocamada para fachada, saco de 25 kg|saco
+jun|Perfil de junta para monocamada|m
+fib|Rede de fibra de vidro|m²
+cal|Argamassa de cal, saco de 25 kg|saco
+sla|Salpisco, saco de 25 kg|saco
+plt|Plástico de proteção|m²
+fit|Fita de proteção|m
ges=pri:0.3,can:0.6,plt:1
gmc=pri:0.3,can:0.6
aca=lix:1,fit:2
reb=sla:0.3,red:0.5,rco:0.4
mon=fib:0.4,jun:0.6,rco:0.4
san=col:0.05,aca:0.02
flo=col:0.1
cal=sla:0.3,fib:0.4`,
    pin: `+prf|Primário para fachada|l
+pra|Primário antiferrugem|l
+mte|Tinta para tetos|l
+dil|Diluente|l
+rol|Rolo de pintura|un
+tri|Trincha|un
+tab|Tabuleiro para tinta|un
+lav|Produto para limpeza de fachadas|l
+ant|Produto contra fungos|l
+epx|Tinta epóxi para pavimento|l
+end|Endurecedor para tinta epóxi|l
+pap|Papel de parede|m²
+clp|Cola para papel de parede|kg
+tap|Tapa-poros para madeira|l
+rde|Rede para fissuras|m
+tes|Tinta texturada|kg
+cnc|Massa para betumar madeira|kg
int=pri:0.5,mas:0.2,fit:5,pla:3,lix:0.3
mte=pri:0.5,mas:0.2,fit:4,pla:5
ext=prf:0.5,lav:0.3,ant:0.2,mas:0.3
esm=pra:0.6,dil:0.1,lix:2
ver=tap:0.5,dil:0.1,lix:2
epx=end:0.25,mas:0.2,fit:2
pap=clp:0.05,pri:0.1
tes=prf:0.15,fit:0.3
rol=tab:0.3,tri:0.5
mas=lix:0.5,rde:1`,
    pav: `+gre|Cerâmica de grande formato|m²
+c2e|Cimento-cola flexível C2, saco de 25 kg|saco
+niv|Nivelador de ladrilho|un
+rdc|Rodapé cerâmico|m
+mad|Soalho de madeira|m²
+crc|Cola para madeira|kg
+ver|Verniz para pavimento|l
+clv|Cola para vinílico|kg
+bfr|Perfil de transição|m
+deg|Perfil para degrau|m
+pri|Primário de aderência|l
+ped|Pedra natural para pavimento|m²
+sel|Selante para pedra|l
+mic|Microcimento|kg
+rfm|Rede para microcimento|m²
+slm|Selante para microcimento|l
+alc|Alcatifa em placa|m²
+pla|Pavimento sobrelevado|m²
+pdt|Pedestal regulável|un
+clr|Cola para rodapé|tubo
cer=cc:0.2,bet:0.4,cru:12
gre=c2e:0.28,bet:0.25,niv:8,pri:0.15
ped=c2e:0.28,bet:0.3,sel:0.1
flu=sub:1,rod:0.9,per:0.1
vin=clv:0.3,aut:0.15,rod:0.9
mad=crc:1,ver:0.3,rod:0.9
mic=rfm:0.25,slm:0.04,pri:0.03
alc=clv:0.15,bfr:0.1
pla=pdt:4
rod=clr:0.1
rdc=c2e:0.02,bet:0.04
aut=pri:0.8`,
    car: `+crr|Porta de correr com calha|un
+cal|Calha e ferragens para porta de correr|un
+pex|Porta de entrada blindada|un
+fec|Fechadura de segurança|un
+clv|Cilindro de segurança|un
+mol|Mola ou batente de porta|un
+pux|Puxador de móvel|un
+dbm|Dobradiça para móvel|un
+cor|Corrediça para gaveta|un
+sil|Silicone sanitário|tubo
+rem|Rodatampo|m
+prl|Prateleira|un
+spr|Suporte de prateleira|un
+var|Varão para roupeiro|un
+vig|Viga de madeira para deck|m
+pdk|Parafuso em aço inoxidável para deck|un
+ole|Óleo para madeira|l
+bp|Bucha com parafuso|un
+lam|Lambrim|m²
+col|Cola de montagem|tubo
+esc|Degrau de madeira|un
por=fer:1,dob:3,esp:0.5,mol:1
crr=cal:1,pux:2
pex=fec:1,clv:1,esp:1,bp:8
mov=pux:3,dbm:4,cor:2,bp:4
tam=rem:1,sil:0.3,col:0.3
rou=pux:1,dbm:2,var:0.4,prl:0.8
prl=spr:2,bp:4
dec=vig:2.5,pdk:20,ole:0.1
lam=col:0.5,bp:4
esc=col:0.5,bp:4`,
    cai: `+poa|Porta de alumínio|m²
+pov|Porta de correr de alumínio|m²
+fec|Fechadura multiponto|un
+pux|Puxador para janela|un
+sol|Soleira ou peitoril|m
+fva|Fita de vedação expansiva|m
+rem|Perfil de remate|m
+cal|Calço para vidro|un
+brr|Borracha de vedação|m
+mot|Motor para estore|un
+ints|Interruptor de estores|un
+lam|Lâmina de estore|m²
+fit|Fita para estore|m
+mos|Rede mosquiteira|un
+por|Portada|un
+frg|Ferragem para portada|un
+esp2|Espelho|m²
+cle|Cola para espelho|tubo
+res|Resguardo de duche|un
+sls|Silicone sanitário|tubo
alu=fix:6,sil:0.7,esp:0.5,fva:2.5,sol:0.8
pvc=fix:6,sil:0.7,esp:0.5,fva:2.5,sol:0.8
poa=fix:6,sil:0.7,esp:0.5,fec:0.5
pov=fix:6,sil:0.7,esp:0.5,brr:3
vid=cal:4,brr:4,sil:0.2
est=lam:1.5,fit:5,fix:4
mot=ints:1
por=frg:1,fix:6
esp2=cle:1
res=sls:1,fix:6
mos=fix:4`,
    ser: `+gal|Tubo galvanizado|m
+prm|Prumo para guarda|un
+crm|Corrimão em aço inoxidável|m
+spc|Suporte de corrimão|un
+vlm|Vidro laminado|m²
+pnv|Pinça para vidro|un
+esm|Esmalte para metal|l
+dob|Gonzo para portão|un
+fec|Fechadura para portão|un
+trn|Trinco de chão|un
+rod|Roda para portão de correr|un
+gui|Guia de chão para portão|m
+grd|Gradeamento|m²
+dsc|Disco de corte para metal|un
+esq|Esquadro metálico|un
+brr|Degrau metálico|un
+par|Parafuso com porca|un
per=ele:0.03,pri:0.03,esm:0.03,dsc:0.05
cha=ele:0.02,pri:0.01,esm:0.01
ino=ele:0.02,dsc:0.05
crm=spc:1,fix:2
vlm=pnv:4,prm:1
por=dob:2,fec:1,trn:1,esm:0.5
gui=rod:0.5,fix:3
grd=fix:2,pri:0.15,esm:0.2
brr=par:4,esq:2
prm=fix:4`,
    lim: `+des|Desengordurante|l
+dca|Removedor de cimento|l
+vid|Produto para vidros|l
+mic|Pano de microfibra|un
+mop|Recarga de mopa|un
+luv|Par de luvas|un
+dis|Disco para máquina rotativa|un
+cer|Cera ou selante para pavimento|l
+des2|Desinfetante|l
+ras|Raspador para vidros|un
+mas|Máscara de proteção|un
+asp|Saco para aspirador|un
+hid|Detergente para alta pressão|l
$cai|Recolha de resíduos|vg
$alt|Limpeza de vidros em altura|m²
pro=mic:1,luv:0.5,sac:1
dca=luv:1,mas:0.5,mop:0.3
vid=mic:2,ras:0.5
cer=mop:0.5,des:0.5
maq=dis:1,des:2,asp:1
des2=mic:1,luv:0.5
hid=luv:0.3
alt=vid:0.03,mic:0.1
cai=sac:10`,
    inf: `+pe90|Tubo PEAD 90 mm|m
+uni|União eletrossoldável|un
+ace|Acessório para PEAD|un
+bra|Braçadeira de ramal|un
+vsc|Válvula de seccionamento com boca de chave|un
+ctg|Caixa para contador de água|un
+hid|Marco de incêndio|un
+ven|Ventosa|un
+cot|Curva para tubo de saneamento|un
+for|Forquilha de ligação|un
+sum|Sarjeta com grelha|un
+tc|Tubo corrugado para cabos 110 mm|m
+cxp|Caixa de passagem para cabos|un
+gui|Fio guia|m
+bet|Betão para maciços|m³
+bri|Brita|m³
+fos|Fossa sética|un
+deg|Degrau para caixa de visita|un
$pre|Ensaio de pressão ou estanquidade|vg
pe=fit:1,are:0.1,uni:0.1,ace:0.1
pe90=fit:1,are:0.12,uni:0.1,ace:0.1
p125=are:0.12,cot:0.1,for:0.05
p200=are:0.15,for:0.05
cai=tam:1,deg:4,bet:0.3
sum=p200:3,bet:0.15
tc=fit:1,are:0.1,gui:1.1
cxp=tam:1
hid=vsc:1,bet:0.2,ace:3
bra=vsc:1,ctg:1,pe:5
fos=bri:2,are:2,p125:6
ven=vsc:1,cai:1`,
    via: `+bba|Binder betuminoso|t
+fri|Aglomerado betuminoso a frio, saco de 25 kg|saco
+bfl|Betão para fundação de lancil|m³
+arg|Argamassa de assentamento, saco de 25 kg|saco
+esf|Microesferas de vidro|kg
+sin|Sinal de trânsito|un
+pst|Poste para sinal|un
+abr|Abraçadeira para sinal|un
+pil|Pilarete|un
+lom|Lomba redutora|m
+par|Parafuso de fixação ao pavimento|un
+gua|Guarda de segurança metálica|m
+prg|Prumo para guarda de segurança|un
+geo|Geotêxtil|m²
+blo|Bloco de pavimento|m²
+are|Areia|m³
+con|Cone de sinalização|un
+bar|Barreira de sinalização temporária|un
$fre|Fresagem de pavimento|m²
$cor|Corte de pavimento|m
bet=emu:4,cil:0.1
bba=emu:4,cil:0.1
fri=emu:0.1
toe=cil:0.03,geo:4
lan=bfl:0.04,arg:0.1
tin=esf:0.5
sin=pst:1,abr:2,bfl:0.05
pil=bfl:0.05
lom=par:4,tin:0.3
gua=prg:0.5,par:1
blo=are:0.05,geo:1.1
fre=cor:0.1,emu:0.5`,
    ext: `+toe|Tout-venant|m³
+geo|Geotêxtil|m²
+arg|Argamassa de assentamento, saco de 25 kg|saco
+cim|Cimento, saco de 25 kg|saco
+pos|Poste para vedação|un
+ara|Arame de tensão|m
+bet|Betão pronto|m³
+ter|Terra vegetal|m³
+adu|Adubo|kg
+rtu|Tubo de rega de 25 mm|m
+gtj|Tubo de gota a gota|m
+asp|Aspersor de rega|un
+eva|Eletroválvula de rega|un
+prg|Programador de rega|un
+arv|Árvore|un
+tut|Tutor para árvore|un
+arb|Arbusto|un
+tam|Tela antierva|m²
+csc|Casca de pinheiro|m³
+rsn|Relva sintética|m²
+crs|Cola e banda para relva sintética|m
+lmj|Luminária de jardim|un
+cbe|Cabo enterrado 3G2,5 mm²|m
pav=are:0.05,toe:0.15,geo:1.1,lan:0.3
cub=are:0.06,toe:0.15,cim:0.1,lan:0.3
cal=are:0.08,toe:0.15,cim:0.1
lan=bet:0.04,arg:0.05
mur=arg:0.06,bet:0.01
red=pos:0.4,ara:3,bet:0.02
rel=ter:0.1,adu:0.05,asp:0.05
rsn=crs:0.5,are:0.01,geo:1.1
asp=rtu:5
prg=eva:4,cbe:20
arv=tut:2,ter:0.5,adu:0.5
arb=tam:0.5,csc:0.03,gtj:1
lmj=cbe:10`,
    pis: `+arf|Areia de filtro ou vidro filtrante|kg
+vsl|Válvula seletora|un
+bcr|Boca de retorno|un
+bca|Boca de aspiração|un
+rlf|Ralo de fundo|un
+ace|Acessório de PVC de pressão|un
+vlv|Válvula de esfera PVC 50 mm|un
+col|Cola para PVC de pressão|l
+trf|Transformador para projetor|un
+cxl|Caixa de ligações para projetor|un
+gtx|Geotêxtil para piscina|m²
+prf|Perfil colaminado|m
+pvl|PVC líquido para juntas|l
+brd|Bordo de piscina|m
+ccp|Cimento-cola para piscina, saco de 25 kg|saco
+gre|Pastilha de vidro|m²
+bep|Betumação epóxi|kg
+clo|Eletrolisador de sal|un
+sal|Sal para piscina, saco de 25 kg|saco
+bcl|Bomba de calor para piscina|un
+esc|Escada para piscina|un
+cob|Cobertura de segurança|m²
+qel|Quadro elétrico para piscina|un
+prd|Produto de tratamento da água|kg
bom=fil:1,qel:1,vlv:2,ace:6
fil=arf:75,vsl:1,ace:4
ski=tub:10,vlv:1,ace:3
bcr=tub:10,ace:2
bca=tub:10,vlv:1,ace:3
pro=trf:0.5,cxl:1
tel=gtx:1,prf:0.4,pvl:0.02
tub=ace:0.5,col:0.02
gre=ccp:0.2,bep:1
clo=sal:10
bcl=vlv:3,ace:8
man=prd:2`,
  };
  // Modelos para áreas que a empresa crie. «p» são as palavras do nome que escolhem o modelo; «de» copia uma área que já existe.
  const N = {
    domotica: { p: 'domotic casa inteligente smart automacao residencial', d: `+cen|Central de domótica|un
+mod|Módulo de comando de iluminação|un
+mde|Módulo de comando de estores|un
+bot|Botão sem fios|un
+sen|Sensor de presença|un
+stp|Sensor de temperatura e humidade|un
+fon|Fonte de alimentação|un
+cbo|Cabo de comunicação|m
+ter|Terminal de ligação|un
+ecr|Ecrã tátil de parede|un
+cxa|Caixa de aparelhagem|un
cen=fon:1,cbo:20,ter:4
mod=bot:1,ter:3
mde=bot:1,ter:4
sen=cbo:10
ecr=cxa:1,fon:1,cbo:15` },
    carga: { p: 'carregador veiculo eletric mobilidade posto de carga', d: `+car|Carregador de parede de 7,4 kW|un
+c22|Carregador de parede de 22 kW|un
+cb1|Cabo 3G6 mm²|m
+cb3|Cabo 5G6 mm²|m
+dif|Interruptor diferencial tipo A|un
+dis|Disjuntor de proteção|un
+ges|Gestor de carga|un
+ped|Pedestal para carregador|un
+tub|Tubo de proteção|m
+abr|Abraçadeira para tubo|un
car=cb1:15,dif:1,dis:1,tub:10
c22=cb3:15,dif:1,dis:1,tub:10
ped=cb3:10
ges=dis:1
tub=abr:2` },
    aquecimento: { p: 'aquecimento caldeira radiador piso radiante lareira recuperador salamandra pellets', d: `+rec|Recuperador de calor|un
+sal|Salamandra a pellets|un
+chm|Tubo de exaustão em aço inoxidável|m
+cha|Chapéu de chaminé|un
+rad|Radiador de água|un
+val|Válvula termostática com detentor|un
+sup|Suporte para radiador|un
+cal|Caldeira|un
+cir|Bomba de circulação|un
+vex|Vaso de expansão|un
+tpr|Tubo para piso radiante|m
+pla|Placa isolante para piso radiante|m²
+col|Coletor com válvulas|un
+tmt|Termóstato|un
rec=chm:6,cha:1
sal=chm:3,cha:1
rad=val:1,sup:2
cal=cir:1,vex:1,tmt:1
tpr=pla:0.15
col=tmt:1,tpr:80` },
    jardim: { p: 'jardim jardinagem rega relva paisagismo espacos verdes poda', d: `+rel|Relva em rolo|m²
+ter|Terra vegetal|m³
+adu|Adubo|kg
+asp|Aspersor de rega|un
+tub|Tubo de rega de 25 mm|m
+ace|Acessório de rega|un
+eva|Eletroválvula de rega|un
+prg|Programador de rega|un
+cxr|Caixa para eletroválvulas|un
+arb|Arbusto|un
+arv|Árvore|un
+tut|Tutor para árvore|un
+tel|Tela antierva|m²
+csc|Casca de pinheiro|m³
+gtj|Tubo de gota a gota|m
rel=ter:0.1,adu:0.05
asp=tub:5,ace:2
prg=eva:4,cxr:1
arb=tel:0.5,csc:0.03,gtj:1
arv=tut:2,ter:0.5,adu:0.5
tub=ace:0.3` },
    vidro: { p: 'vidro vidraceiro vidraria espelho resguardo', d: `+vdu|Vidro duplo|m²
+vla|Vidro laminado|m²
+vte|Vidro temperado|m²
+esp|Espelho|m²
+cal|Calço para vidro|un
+bor|Borracha de vedação|m
+sil|Silicone neutro|tubo
+cle|Cola para espelho|tubo
+pin|Pinça para vidro|un
+per|Perfil em U de alumínio|m
+dob|Dobradiça para vidro|un
+pux|Puxador para vidro|un
+fix|Bucha com parafuso|un
vdu=cal:4,bor:4,sil:0.2
vla=per:0.8,cal:4,sil:0.3
vte=dob:1,pux:0.5,sil:0.3
esp=cle:1
pin=fix:2
per=fix:3` },
    toldo: { p: 'toldo sombreamento pergola estore persiana cortina', d: `+tol|Toldo de braços extensíveis|un
+mot|Motor para toldo|un
+com|Comando|un
+sen|Sensor de vento e sol|un
+sup|Suporte de parede|un
+fix|Bucha metálica de ancoragem|un
+per|Pérgola de alumínio|m²
+lam|Lâmina orientável|m
+est|Estore de enrolar interior|un
+tec|Tecido técnico|m²
+bp|Bucha com parafuso|un
tol=sup:3,fix:6,mot:1,com:1
mot=sen:1,com:1
per=fix:1,lam:6
est=bp:4
sup=fix:2` },
    pedra: { p: 'pedra marmore granito cantaria marmorista bancada', d: `+ban|Bancada em pedra|m²
+rod|Rodatampo em pedra|m
+sol|Soleira|m
+pei|Peitoril|m
+deg|Degrau em pedra|m
+rev|Revestimento em pedra|m²
+ccp|Cimento-cola para pedra, saco de 25 kg|saco
+col|Cola epóxi para pedra|kg
+sil|Silicone neutro|tubo
+sel|Impermeabilizante para pedra|l
+gat|Grampo de fixação para fachada|un
+bet|Betumação para juntas|kg
ban=rod:1.6,col:0.3,sil:0.5,sel:0.1
sol=ccp:0.1,sel:0.05
pei=ccp:0.1,sil:0.2
deg=ccp:0.15,sel:0.05
rev=ccp:0.3,bet:0.3,gat:4
rod=sil:0.2,col:0.05` },
    madeira: { p: 'estrutura de madeira casa de madeira modular telheiro', d: `+vig|Viga de madeira lamelada|m³
+bar|Barrote tratado|m
+osb|Placa OSB|m²
+lig|Ligador metálico para madeira|un
+par|Parafuso estrutural para madeira|un
+mem|Membrana transpirável|m²
+iso|Isolamento em lã mineral|m²
+rev|Revestimento exterior em madeira|m²
+tra|Produto de proteção da madeira|l
+apo|Apoio de pilar|un
+anc|Ancoragem química|un
vig=lig:8,par:60,tra:3
bar=par:4,tra:0.05
osb=par:15,mem:1.1,iso:1
rev=par:12,tra:0.15
apo=anc:4
lig=par:12` },
    saneamento: { p: 'fossa esgoto desentupimento saneamento etar limpeza de fossas', d: `+fos|Fossa sética|un
+tub|Tubo de saneamento 125 mm|m
+ace|Acessório de saneamento|un
+are|Areia|m³
+bri|Brita|m³
+cai|Caixa de visita|un
+tam|Tampa de caixa de visita|un
+bom|Bomba de elevação de esgoto|un
+val|Válvula antirretorno|un
+boi|Boia de nível|un
$des|Desentupimento com alta pressão|h
$vid|Inspeção de tubagem por vídeo|m
$tra|Recolha e transporte de lamas por operador autorizado|vg
fos=tub:6,are:2,bri:2
tub=ace:0.2,are:0.12
cai=tam:1
bom=val:1,boi:2
des=vid:5` },
    revcont: { p: 'microcimento epoxi resina pavimento continuo pavimento industrial', d: `+mic|Microcimento|kg
+epx|Resina epóxi|kg
+pri|Primário|kg
+rde|Rede de reforço|m²
+sel|Verniz selante|l
+are|Areia de quartzo|kg
+qua|Endurecedor de superfície|kg
+cor|Pigmento|kg
+fit|Fita de proteção|m
+mal|Malha eletrossoldada|m²
+bet|Betão para pavimento|m³
+jun|Selante de juntas|tubo
mic=rde:0.25,sel:0.04,pri:0.05,cor:0.02
epx=pri:0.3,are:0.6,cor:0.05
bet=mal:7,qua:30,jun:0.5
sel=fit:5
qua=cor:0.05` },
    elevador: { p: 'elevador ascensor plataforma elevatoria monta-cargas escada rolante', d: `+ele|Elevador elétrico|un
+gui|Guia de elevador|m
+por|Porta de patamar|un
+bot|Botoneira de patamar|un
+cab|Cabo de tração|m
+ama|Amortecedor de poço|un
+fix|Bucha metálica de ancoragem|un
+ilu|Iluminação de poço|un
+com|Telefone de emergência|un
+pla|Plataforma elevatória para mobilidade reduzida|un
$ins|Inspeção por entidade reconhecida|vg
$man|Manutenção periódica|vg
ele=gui:24,por:3,bot:3,ama:2,com:1
por=fix:6,bot:1
gui=fix:1
pla=fix:8,ins:1
ins=man:1
cab=fix:0.05` },
    sinal: { p: 'sinaletica publicidade letreiro reclamo placas', d: `+plc|Placa de sinalização|un
+let|Letra em relevo|un
+lon|Lona impressa|m²
+vin|Vinil autocolante|m²
+est|Estrutura de suporte|un
+led|Módulo LED|un
+fon|Fonte de alimentação|un
+fix|Bucha com parafuso|un
+ilh|Ilhó|un
+fit|Fita de dupla face|m
plc=fix:4
let=led:4,fix:3
lon=ilh:4,est:0.3
vin=fit:0.5
led=fon:0.05
est=fix:4` },
    restauro: { p: 'conservacao restauro patrimonio azulejo antigo', d: `+cal|Argamassa de cal, saco de 25 kg|saco
+con|Consolidante|l
+bio|Biocida|l
+fac|Papel japonês para proteção|m²
+ade|Adesivo reversível|l
+pig|Pigmento mineral|kg
+azu|Azulejo de substituição|un
+des|Produto de limpeza neutro|l
+tra|Tratamento contra insetos da madeira|l
+mas|Massa para madeira|kg
cal=pig:0.05,con:0.2
azu=cal:0.02,ade:0.02
des=bio:0.2
fac=ade:0.1
tra=mas:0.2` },
    geral: { p: '', d: `+mat|Material principal|un
+aux|Material auxiliar|un
+fix|Elemento de fixação|un
+con|Consumíveis|un
+pro|Proteção da zona de trabalho|m²
+sac|Saco para resíduos|un
$tra|Transporte e deslocação|vg
$res|Recolha de resíduos|vg
mat=aux:1,fix:4,con:1
pro=sac:0.2
tra=res:1` },
  };
  const PAL = { ele: 'eletric eletricidade eletricista', can: 'canaliza canalizador picheleiro aguas', dry: 'drywall pladur gesso cartonado teto falso divisoria', ped: 'pedreiro alvenaria tijolo', con: 'construcao geral empreitada', rea: 'remodela reabilita renovacao obras em casa', bet: 'betao cofragem armadura', met: 'estrutura metalica', cob: 'telhado cobertura telha', imp: 'impermeabiliza', dem: 'demoli', ter: 'terraplan escavac terras movimentacao', fur: 'furo captacao sondagem', and: 'andaime trabalhos em altura', cli: 'climatiza ar condicionado avac ventila refrigera', gas: 'gas', sol: 'solar fotovolta paineis', tel: 'telecomunica redes informatica antena', seg: 'incendio seguranca alarme videovigilancia', ele2: 'portao portoes automatismo', iso: 'isolamento capoto etics acustic', est: 'estuque reboco', pin: 'pintura pintor', pav: 'pavimento ladrilho soalho azulejo revestimento', car: 'carpint marcen madeira movel moveis cozinha', cai: 'caixilh janela aluminio pvc', ser: 'serralh ferro soldad', lim: 'limpeza', inf: 'infraestrutura abastecimento conduta', via: 'estrada asfalto betuminoso sinalizacao rodoviaria', ext: 'calcada exterior muro vedacao', pis: 'piscina' };

  const nm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), le = (txt) => { const it = [], kt = {}; txt.split('\n').map((l) => l.trim()).filter(Boolean).forEach((l) => { if (l[0] === '+' || l[0] === '$') { const [c, n, un] = l.slice(1).split('|'); it.push([c, l[0] === '$' ? 'servico' : 'material', n, un]); } else { const [c, a] = l.split('='); kt[c] = a.split(',').map((x) => x.split(':')).filter((x) => +x[1] > 0).map(([i, q]) => [i, +q]); } }); return { it, kt }; };
  const erros = [];
  for (const k in D) { if (!D[k]) continue; const { it, kt } = le(D[k]), id = (c) => 'b-' + k + '-' + c; it.forEach(([c, tipo, nome, un]) => { if (X.itens[id(c)]) return erros.push('repetido ' + id(c)); X.itens[id(c)] = { id: id(c), ramo: k, tipo, nome, un, custo: null, base: true }; }); for (const c in kt) { const a = X.itens[id(c)]; if (!a) { erros.push('falta ' + id(c)); continue; } kt[c].forEach(([i]) => { if (!X.itens[id(i)]) erros.push('falta ' + id(i) + ' em ' + c); }); a.kit = kt[c].map(([i, q]) => ({ id: id(i), q })); } }
  X.errosConjuntos = erros;
  // Conjuntos para uma área nova: primeiro uma área parecida que já exista, depois um modelo pelo nome e, no fim, um modelo geral.
  const acerta = (nome, p) => { const pal = nm(nome).split(/[^a-z]+/).filter((w) => w.length > 2), frase = ' ' + nm(nome) + ' '; return p.split(' ').filter((w) => w.length > 2 && w !== 'casa').reduce((s, w) => s + (pal.some((x) => x.startsWith(w) || (x.length > 4 && w.startsWith(x))) ? w.length : 0), 0) + (p && frase.includes(' ' + p + ' ') ? 5 : 0); };
  X.modeloArea = (nome) => { let m = null, pts = 0; for (const k in N) { const s = acerta(nome, N[k].p); if (s > pts) { pts = s; m = { tipo: 'modelo', k }; } } for (const k in PAL) { const s = acerta(nome, PAL[k]); if (s > pts) { pts = s; m = { tipo: 'area', k }; } } return m || { tipo: 'geral', k: 'geral' }; };
  X.semear = (ramo, nome, novoId, m) => { m = m || X.modeloArea(nome); let it, kt; if (m.tipo === 'area') { const xs = Object.values(X.itens).filter((a) => a.ramo === m.k), c = (i) => i.slice(('b-' + m.k + '-').length); it = xs.map((a) => [c(a.id), a.tipo, a.nome, a.un, a.comps && a.comps.map((y) => [c(y.id), y.q])]); kt = {}; xs.forEach((a) => { if (a.kit) kt[c(a.id)] = a.kit.map((y) => [c(y.id), y.q]); }); } else { const r = le(N[m.k].d); it = [['h', 'mao', 'Mão de obra de oficial', 'h'], ['aj', 'mao', 'Mão de obra de ajudante', 'h'], ...r.it]; kt = r.kt; } const ids = {}; it.forEach(([c]) => { ids[c] = novoId(); }); return { m, artigos: it.map(([c, tipo, n, un, comps]) => ({ id: ids[c], ramo, tipo, nome: n, un, custo: null, semente: 1, ...(comps ? { comps: comps.map(([i, q]) => ({ id: ids[i], q })) } : {}), ...(kt[c] ? { kit: kt[c].map(([i, q]) => ({ id: ids[i], q })) } : {}) })), n: Object.keys(kt).length }; };
  X.modelosArea = N;
})(typeof window !== 'undefined' ? window : globalThis);
