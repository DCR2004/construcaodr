# ConstruçãoDR
Gestão para empresas de construção civil, com o design do AgroDR. Página em HTML, CSS e JavaScript, sem compilação, que funciona em computador e telemóvel, e que continua a abrir e a registar quando falta a Internet. A faturação está preparada para a certificação da Autoridade Tributária, mas ainda **não está certificada**: só emite documentos de formação ([certificacao/](certificacao/README.md)).

**Onde corre:** site no GitHub Pages; contas, dados e ficheiros na Neon ([neon/](neon/LEIA-ME.md)) ou no seu servidor ([servidor/](servidor/LEIA-ME.md)), com o mesmo código (`servidor/nucleo.mjs`) e a mesma base (`db/schema.sql`). Sem servidor, guarda no navegador.

- `calc.js`, `contas.js` cálculos · `valores.js` o trio «sem IVA, IVA (%), com IVA» de todos os campos de valor: guarda-se a base sem IVA (`k`) e a taxa (`kT` ou `taxa`) · `catalogo.js`, `modelos.js` catálogos e modelos de partida · `dados.js` gravação, ficheiros e preferências · `pdf.js` PDF
- `index.html` apresentação do site · `app.html` a aplicação · `marca.js` mudar de empresa, logótipo, cabeçalhos e rodapés, dados a partir do NIF (VIES) · `financas.js` resumo financeiro, contas-correntes, banco, orçamento anual, despesas fixas, plano de pagamentos
- `conjuntos.js` conjuntos de materiais por área e modelos para áreas novas · `conjuntos-ecra.js` criar e editar conjuntos · `orcamentos-mais.js` medições, modelos de orçamento, capítulos opcionais · `fichas.js` ficha de cliente e de fornecedor, reembolsos
- `app.js` estrutura, orçamentos, clientes, catálogo · `registos.js` listas e formulários · `modulos.js` definição dos registos
- `gestao.js` agenda, ponto, horas, stock, compras, tesouraria, relatórios, importação, «O meu trabalho» · `obra.js` projetos, obra, plano, autos, verificações, plantas
- `permissoes.js` cargos prontos e o que cada um pode ver, registar e gerir; «compilar» dá a lista que o servidor cumpre (`acesso_de`, `visivel` e `empurrar` em `db/schema.sql`) · `cargos.js` ecrãs dos cargos e «Ver como» · `equipa.js` ficha do trabalhador, equipas, escala, aprovação, férias, salários, rendimento · `obra-mais.js` situação da obra, equipa da obra, obrigações, plano inicial, atas, pessoas de outras empresas
- `residuos.js` resíduos de obra (códigos LER, e-GAR, registo de dados) e dossiê da obra · `maquinas.js` manutenção por contador, abastecimentos, consumo · `historico.js` histórico e recuperação (tabela `historico`, 180 dias; sem servidor, no navegador) · `listas.js` ordenar e exportar qualquer lista
- `contafinal.js` conta final da obra (registo de `contas` com `cf`; em rascunho é do tipo `final` e não conta para nada), recebimento de vários documentos, uma fatura para várias contas (`doc`, `docTipo`, `docData`; recibo em `pagamentos[].rec`) · `medirplanta.js` medir na planta, orçamentos ganhos e perdidos
- `fiscal.js` regras e formatos dos documentos fiscais (cálculo, assinatura, ATCUD, código QR, SAF-T) · `servidor/fiscal.mjs` numerar, assinar e guardar · `fiscal-ecra.js` emitir, receber, creditar, séries · `guias.js` guias de transporte, de remessa, de devolução, de consignação e de ativos próprios, documento global e folha de obra
- `relatorios.js` relatórios de cada menu: período, filtros, agrupar, colunas, gráfico, em PDF, Excel e CSV
- `auto.js` motor das automações, igual no navegador e no servidor · `automacoes.js` ecrãs das automações e mensagens · `mais.js` licenças, escolhas, conversas, formação, satisfação, tempo (IPMA), ligações privadas
- `nuvem.js` contas, sincronização e registo sem rede · `conta.js` entrada e acessos · `portal.*` página de clientes e fornecedores · `sw.js` abrir sem rede · `construir.mjs` prepara `site/`
- Ensaios: `npm test` (cálculos), `npm run test:ecra` (páginas; `simula.cjs` carrega em todos os botões e grava todas as fichas, `percursos.cjs` faz os percursos de vários passos), `npm run test:servidor` e `npm run test:fiscal`.
- Margem sobre o preço de venda: preço = custo / (1 − margem).
- Disponível da obra = orçamento para gastar (ou custo previsto) + custo das alterações aprovadas − gasto − encomendado por receber. Sem IVA.
- Capítulo opcional (`opc`) só conta no total depois de aceite (`aceite`). Notas de crédito: `creditos` no documento original.
- Um conjunto é o campo `kit` do artigo principal: `[{id, q}]`, quantidades por unidade. São propostas, confirmadas em cada orçamento.
- As faturas de encomendas não contam no custo: o material conta quando chega à obra.
- Os dados ficam na base da página: manter nomes de coleções, ids e campos. Capacidades: db, downloads, ui, assets, user.
- Testes: `npm test`, `npm run test:bd`, `npm run test:ecra`, `npm run test:servidor`, `npm run test:fiscal`
- `vendor/`: jsPDF, AutoTable (MIT), DejaVu, qrcode-generator (MIT), jsQR (Apache 2.0) e xlsx-lite, vindos do AgroDR (MIT).
