# ConstruçãoDR
Gestão para empresas de construção civil, com o design do AgroDR. Página em HTML, CSS e JavaScript, sem compilação. A faturação fica no Odoo.

- `calc.js`, `contas.js` cálculos · `catalogo.js`, `modelos.js` catálogos e modelos de partida · `dados.js` gravação, ficheiros e preferências · `pdf.js` PDF
- `app.js` estrutura, orçamentos, clientes, catálogo · `registos.js` listas e formulários · `modulos.js` definição dos registos
- `gestao.js` agenda, ponto, horas, stock, compras, tesouraria, relatórios, importação, «O meu trabalho» · `obra.js` projetos, obra, plano, autos, verificações, plantas
- Margem sobre o preço de venda: preço = custo / (1 − margem).
- Disponível da obra = orçamento para gastar (ou custo previsto) + custo das alterações aprovadas − gasto − encomendado por receber. Sem IVA.
- As faturas de encomendas não contam no custo: o material conta quando chega à obra.
- Os dados ficam na base da página: manter nomes de coleções, ids e campos. Capacidades: db, downloads, ui, assets, user.
- Testes: `node --test testes/calc.test.cjs testes/contas.test.cjs`; `node testes/{ecra,base,fluxos,fumo}.cjs`
- `vendor/`: jsPDF, AutoTable (MIT), DejaVu, jsQR (Apache 2.0) e xlsx-lite, vindos do AgroDR (MIT).
