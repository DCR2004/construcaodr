# Requisitos e estado
«Ensaio» diz onde é verificado: **F** `testes/fiscal.cjs` (servidor e base de dados), **E** `testes/fiscal-ecra.cjs` (páginas contra um servidor), **X** ficheiro validado com o esquema XSD da AT.

## Portaria n.º 363/2010 (republicada pela n.º 340/2013)
| Artigo | Requisito | Estado | Ensaio |
|---|---|---|---|
| 3.º a) | Exportar o SAF-T (PT) | Cumprido: `F.saft` em `fiscal.js` | F, E, X |
| 3.º b) | Assinar com chave privada só do produtor | Preparado. Falta a chave do produtor | F |
| 3.º c) | Autenticar cada utilizador | Cumprido: conta própria por pessoa | F, E |
| 3.º d) | Não alterar dados fiscais sem deixar rasto | Cumprido: a base recusa mudar ou apagar; `verificar` deteta mudanças feitas por fora | F |
| 4.º | Modelo 24 e chave pública | **Por fazer pelo produtor** | |
| 6.º | RSA com data, hora, número, total e assinatura anterior | Cumprido: `F.mensagem` | F |
| 7.º | Assinar também os documentos de conferência | Cumprido: orçamento (OR), auto de medição (FO), conta final (OU) e pró-forma (PF) | F |
| 7.º | Documentos de transporte | Não emite guias de transporte | |
| 9.º | Documentos de conferência numerados e com «não serve de fatura» | Cumprido | F |

## Despacho n.º 8632/2014
| Ponto | Requisito | Estado | Ensaio |
|---|---|---|---|
| 1.5 | Documentos de formação em série própria, com menção própria | Cumprido | F, E |
| 1.6 a 1.9 | Numeração seguida, séries únicas e descontinuadas sem apagar | Cumprido, também com emissões ao mesmo tempo | F |
| 1.10 | Nada se imprime antes de assinado | Cumprido: o PDF só existe depois de emitir | E |
| 1.11 | Documento assinado não se altera | Cumprido por gatilhos na base | F |
| 2.1 | Assinatura encadeada e versão da chave guardadas | Cumprido | F |
| 2.2 | Menções, quatro caracteres, consumidor final, motivo de isenção, sem valores negativos, 2.ª via, páginas com transporte | Cumprido: `F.mencoes` e `PDFFISCAL` | F, E |
| 2.3 | Integrar documentos de outros programas | Não aplicável: não importa documentos fiscais | |
| 2.4 | Recuperar documentos manuais em série própria | Cumprido para FT e FR | F |
| 2.5 | Recuperar por duplicados depois de repor uma cópia | Cumprido para FT e FR | F |
| 2.6 | SAF-T com todos os documentos, sem escolha do utilizador | Cumprido | F, X |
| 3.1.1 | Mudar a palavra-passe no primeiro acesso, quando foi dada por outra pessoa | Cumprido: sem isso não emite. Quem cria a própria conta já a escolhe | F, E |
| 3.1.2 | Cópias de segurança com periodicidade obrigatória | Cumprido no servidor próprio, todos os dias. **Na Neon depende do plano** | E |
| 3.1.3 | Detetar reposições de cópias | Cumprido: fica no registo de operações e fecha as séries em uso | F |
| 3.1.4 | Proteger a chave privada | Cumprido: só no servidor, nunca enviada ao navegador nem à base | F |
| 3.2.1 a 3.2.3 | Sequência no tempo, recuperação única, cálculo com mais casas decimais | Cumprido | F |
| 3.2.6 a 3.2.8 | Motivo de isenção, limite das notas de crédito, descontos de 0 a 100% | Cumprido | F |
| 3.2.9 | Modelos de impressão só do produtor | Cumprido: o utilizador só muda logótipo, cabeçalho e rodapé | |
| 3.2.10 | Guardar todos os documentos; cópia quando a base enche | Guarda todos. **Não há aviso automático de disco cheio** | F |
| 3.2.11 | Páginas em português | Cumprido | |
| 3.2.12 | Data dos trabalhos | Cumprido: «Trabalhos feitos até» | F |
| 3.3.3 e 3.3.4 | NIF e nome do cliente presos depois de haver documentos | Cumprido. O nome fica sempre preso, mais apertado do que o exigido | F |
| 3.3.5 | Descrição do artigo presa | Cumprido: cada descrição tem o seu código | F |
| 3.3.6 | Códigos de utilizador nunca reutilizados | Cumprido: vêm do identificador da conta | F |
| 3.3.7 e 3.3.8 | Ordem entre anulações e notas | Cumprido | F |
| 3.4 | Avisos de dados em falta e de relógio atrasado | Cumprido | F |

## Portaria n.º 195/2020
| Requisito | Estado | Ensaio |
|---|---|---|
| ATCUD e código QR nos documentos | Cumprido | F |
| Comunicar as séries | O utilizador comunica no Portal e escreve o código. Sem ligação automática à AT | E |

## De fora, e a dizer no pedido de certificação
Guias de transporte, faturas simplificadas, IVA de caixa, moeda estrangeira, autofaturação, importação de documentos de outros programas e comunicação automática por serviço web.

## Por resolver antes de faturar a sério
1. Certificado, chave e séries: ver [README.md](README.md).
2. A página privada do cliente mostra orçamentos e contas finais do sistema de gestão, que não são o documento assinado. Com o programa certificado, entregue ao cliente o PDF emitido em «Faturas e recibos».
3. Política de cópias, se ficar na Neon.
4. Validar um SAF-T de ensaio no validador da AT, que só o produtor pode usar com a sua conta.
