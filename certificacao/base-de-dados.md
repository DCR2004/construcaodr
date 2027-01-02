# Dicionário de dados
PostgreSQL. O esquema completo e comentado está em `db/schema.sql` e `servidor/base.sql`. Não está cifrado (Despacho 8632/2014, 2.1.2). Estas são as tabelas que interessam à faturação.

## `public.fiscal_series`: séries
| Campo | Tipo | O que é |
|---|---|---|
| `id` | uuid | Chave |
| `empresa_id` | uuid | Empresa (`empresas.id`) |
| `tipo` | texto | FT, FS, FR, ND, NC, RG, RC, GT, GR, GA, GC, GD, OR, FO, OU ou PF |
| `serie` | texto | Nome da série. Único por empresa e tipo |
| `modo` | texto | N normal, F formação, M documentos manuais, R duplicados |
| `ano` | inteiro | Ano da série |
| `codigo` | texto | Código de validação dado pela AT. Não muda depois do primeiro documento |
| `inicio` | data | Início previsto |
| `caixa` | sim/não | Série do regime de IVA de caixa |
| `ativa` | sim/não | Uma série fechada não reabre |
| `ultimo`, `ultimo_hash`, `ultima_data`, `ultima_entrada` | | Último número, assinatura, data e hora de gravação |
| `criada_em`, `criada_por` | data e hora, uuid | Quem criou e quando |

## `public.fiscal_docs`: documentos emitidos
Só aceita linhas novas: um gatilho recusa alterar ou apagar.

| Campo | Tipo | O que é | SAF-T (PT) |
|---|---|---|---|
| `n` | inteiro | Ordem de gravação em toda a base | |
| `id`, `empresa_id`, `serie_id` | uuid | Chave, empresa e série | |
| `tipo` | texto | Tipo de documento | InvoiceType, MovementType, WorkType, PaymentType |
| `fam` | texto | `fat` faturas, `mov` transporte, `conf` conferência, `rec` recibos | tabela 4.1, 4.2, 4.3 ou 4.4 |
| `modo` | texto | O da série | SourceBilling (M e R passam a «M», os outros a «P») |
| `num` | texto | Identificação única, como `FT A27/1` | InvoiceNo, DocumentNumber (4.2 e 4.3), PaymentRefNo |
| `numero` | inteiro | Número dentro da série | |
| `data` | data | Data do documento | InvoiceDate, MovementDate, WorkDate, TransactionDate |
| `entrada` | texto | Data e hora de gravação | SystemEntryDate |
| `total` | número, 2 casas | Total com IVA, o valor assinado | GrossTotal |
| `hash` | texto | Assinatura completa | Hash |
| `controlo` | texto | Versão da chave e, nas recuperações, o documento original | HashControl |
| `chave`, `cert` | inteiro | Versão da chave e número do certificado usados | |
| `cliente`, `autor` | texto, uuid | Código do cliente e conta de quem emitiu | CustomerID, SourceID |
| `dados` | json | Cópia fiel do documento: emitente, cliente, linhas, totais por taxa, retenções, referências, ATCUD e texto do código QR | as restantes |
| `emitido_em` | data e hora | Relógio da base de dados | |

Em `dados.linhas`: `n` número da linha, `cod` código do artigo, `nome`, `q` quantidade, `un` unidade, `preco` sem IVA, `prod` `P` produto ou `S` serviço, `desc` desconto em %, `tx` taxa, `ise` motivo de isenção, `base` valor da linha.

Em `dados.transp`, nos documentos que acompanham bens: `carga` e `descarga` com `morada`, `cp` e `localidade`, `inicio` data e hora, `matricula` da viatura, `global` documento global, `particular` destinatário que não é sujeito passivo.

## Ligadas aos documentos
| Tabela | Campos | O que guarda |
|---|---|---|
| `fiscal_anulados` | `doc`, `em`, `motivo`, `autor`, `autor_cod` | Uma anulação por documento. O documento fica |
| `fiscal_ligacoes` | `doc`, `alvo`, `papel`, `valor` | `fatura`: a fatura junta um documento de conferência. `retifica`: a nota corrige uma fatura. `recebe`: o recibo paga uma fatura. `origem`: o documento de conferência vem de outro, sem o fechar |
| `fiscal_at` | `n`, `doc`, `codigo`, `em`, `autor` | Código que a AT deu a cada documento de transporte (ATDocCodeID) |
| `fiscal_impressoes` | `n`, `doc`, `em`, `autor` | Cada impressão. A partir da segunda, o PDF diz que é segunda via |
| `fiscal_atos` | `n`, `empresa_id`, `em`, `autor`, `ato`, `dados` | Séries criadas e fechadas, ficheiros SAF-T criados, cópias de segurança repostas e assinaturas que não conferem (`alterados`) |

## Onde o programa vai buscar o resto
| Tabela | O que guarda |
|---|---|
| `public.empresas`, `public.membros` | Empresas e quem tem acesso, com a função e o cargo |
| `public.registos` | Dados de gestão em json: `colecao` e `id` identificam o registo (`config`, `clientes`, `artigos`, `orcamentos`, `obras`, `contas`…) |
| `public.historico` | Alterações aos registos de gestão nos últimos 180 dias |
| `auth.users` | Contas: email, palavra-passe cifrada sem retorno (bcrypt) e a indicação de que tem de ser mudada |
| `auth.definicoes` | Definições do servidor, entre elas a chave de ensaio, que só assina documentos de formação |

A chave privada do produtor **não** está na base de dados.
