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
| 7.º | Assinar também os documentos de conferência | Cumprido: orçamento e trabalho a mais (OR), auto de medição (FO), conta final (OU) e pró-forma (PF). Com o programa certificado, a página privada só segue para o cliente depois de o documento estar assinado, e mostra o número e a assinatura | F, E |
| 7.º | Assinar os documentos de transporte | Cumprido: guias de transporte (GT), de remessa (GR), de devolução (GD), de consignação (GC) e de ativos próprios (GA) | F, E, X |
| 9.º | Documentos de conferência numerados, com data, hora e «não serve de fatura» | Cumprido: o PDF mostra «Emitido» com data e hora | F |

## Despacho n.º 8632/2014
| Ponto | Requisito | Estado | Ensaio |
|---|---|---|---|
| 1.1 | Assinar faturas simplificadas e guias | Cumprido. A fatura simplificada respeita os limites do artigo 40.º do Código do IVA: 1000 € para bens vendidos por retalhistas a particulares e 100 € nos outros casos | F, E |
| 1.3 | Identificar o documento de origem (`OrderReferences`) | Cumprido: orçamento para auto ou conta final, e destes para a fatura | F |
| 1.5 | Documentos de formação em série própria, com menção própria | Cumprido | F, E |
| 1.6 a 1.9 | Numeração seguida, séries únicas e descontinuadas sem apagar | Cumprido, também com emissões ao mesmo tempo | F |
| 1.8 | Série nunca repetida no mesmo contribuinte, para o mesmo tipo de documento | Cumprido, mesmo com o mesmo NIF em empresas diferentes do programa. O NIF da empresa fica preso depois de haver documentos | F |
| 1.10 | Nada se imprime antes de assinado | Cumprido: o PDF só existe depois de emitir | E |
| 1.11 | Documento assinado não se altera | Cumprido por gatilhos na base | F |
| 2.1 | Assinatura encadeada e versão da chave guardadas | Cumprido | F |
| 2.1.6 | Guias sem valores assinadas com o total 0.00 | Cumprido | F, X |
| 2.2 | Menções, quatro caracteres, consumidor final, motivo de isenção, sem valores negativos (descontos e retenções aparecem sem sinal), 2.ª via, páginas com transporte | Cumprido: `F.mencoes` e `PDFFISCAL` | F, E |
| 2.3 | Integrar documentos de outros programas | Não aplicável: não importa documentos fiscais | |
| 2.4 | Recuperar documentos manuais em série própria | Cumprido para todos os tipos emitidos, com a série e o número do original. As notas pedem a fatura que corrigem e os recibos as faturas que pagam | F, E |
| 2.5 | Recuperar por duplicados depois de repor uma cópia | Cumprido para todos os tipos emitidos | F |
| 2.6 | SAF-T com todos os documentos, sem escolha do utilizador | Cumprido. Cada artigo segue como serviço ou produto | F, X |
| 3.1.1 | Mudar a palavra-passe no primeiro acesso, quando foi dada por outra pessoa | Cumprido: sem isso não emite. Quem cria a própria conta já a escolhe | F, E |
| 3.1.2 | Cópias de segurança com periodicidade obrigatória | Cumprido no servidor próprio, todos os dias. **Na Neon depende do plano** | E |
| 3.1.3 | Detetar reposições de cópias e dados mudados por fora | Cumprido: as assinaturas são conferidas quando o servidor arranca; fica no registo de operações e fecha as séries em uso | F |
| 3.1.4 | Proteger a chave privada | Cumprido: só no servidor, nunca enviada ao navegador nem à base | F |
| 3.2.1 a 3.2.3 | Sequência no tempo, recuperação única, cálculo com mais casas decimais | Cumprido | F |
| 3.2.6 a 3.2.8 | Motivo de isenção, limite das notas de crédito, descontos de 0 a 100% | Cumprido | F |
| 3.2.9 | Modelos de impressão só do produtor | Cumprido: o utilizador só muda logótipo, cabeçalho e rodapé | |
| 3.2.10 | Guardar todos os documentos; cópia quando a base enche | Cumprido: avisa a partir de 80% do espaço e, a partir de 95%, só emite depois de exportar o SAF-T nas últimas 24 horas | F |
| 3.2.11 | Páginas em português | Cumprido | |
| 3.2.12 | Data dos trabalhos | Cumprido: «Trabalhos feitos até» | F |
| 3.3.3 e 3.3.4 | NIF e nome do cliente presos depois de haver documentos | Cumprido. O nome fica sempre preso, mais apertado do que o exigido | F |
| 3.3.5 | Descrição do artigo presa | Cumprido: cada descrição tem o seu código | F |
| 3.3.6 | Códigos de utilizador nunca reutilizados | Cumprido: vêm do identificador da conta | F |
| 3.3.7 e 3.3.8 | Ordem entre anulações e notas | Cumprido | F |
| 3.4 | Avisos de dados em falta e de relógio atrasado | Cumprido, também para a ficha de cliente incompleta | F, E |

## Portaria n.º 195/2020
| Requisito | Estado | Ensaio |
|---|---|---|
| ATCUD e código QR nos documentos | Cumprido | F |
| Comunicar as séries | O utilizador comunica no Portal e escreve o código. Sem ligação automática à AT | E |

## Bens em circulação (Decreto-Lei n.º 147/2003)
| Artigo | Requisito | Estado | Ensaio |
|---|---|---|---|
| 2.º e 4.º | Locais de carga e de descarga, data e hora de início, também na fatura que acompanha os bens | Cumprido: `transporte()` em `fiscal.js` | F |
| 4.º | Destinatário ou quantidades por conhecer: documento global e, em cada entrega ou aplicação, guia ou folha de obra que o refere | Cumprido | F, E |
| 4.º | Alterações ao local de destino ou recusa dos bens | Cumprido: nova guia que identifica a alterada | F, E |
| 5.º | Comunicar antes do início do transporte | O programa cria o ficheiro e guarda o código da AT. **A entrega é do utilizador**, no Portal das Finanças | F, E, X |
| 6.º | Três exemplares em papel | Cumprido: original, duplicado e triplicado | E |

## IVA de caixa (Decreto-Lei n.º 71/2013, anexo, artigo 6.º)
| Requisito | Estado | Ensaio |
|---|---|---|
| Série própria e menção «IVA - regime de caixa» | Cumprido | F, E |
| Recibo em cada pagamento, com o IVA por taxa | Cumprido: recibo RC | F, E |
| IVA devido ao fim de 12 meses sem pagamento | O programa avisa 30 dias antes. **O documento de regularização não é automático**: fale com o contabilista | |

## De fora, e a dizer no pedido de certificação
O Despacho só pede estas funções a quem as tiver: moeda estrangeira, autofaturação, importação de documentos de outros programas, documentos com data futura e comunicação automática por serviço web. Esta última precisa de um certificado SSL assinado pela AT, que só o produtor pode pedir, e das credenciais de cada contribuinte ([manual da AT](https://info.portaldasfinancas.gov.pt/pt/apoio_contribuinte/Documents/Comunicacao_Dados_Documentos_Transporte.pdf)).

## Por resolver antes de faturar a sério
1. Certificado, chave e séries: ver [README.md](README.md).
2. Política de cópias, se ficar na Neon.
3. Validar um SAF-T de ensaio no validador da AT, que só o produtor pode usar com a sua conta.
