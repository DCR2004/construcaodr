# Certificação do programa de faturação
**Situação: preparado, mas não certificado.** Até a Autoridade Tributária (AT) atribuir um número, o ConstruçãoDR só emite documentos de formação, sem valor fiscal. É o servidor que o garante: sem chave privada, número de certificado e produtor, recusa qualquer outro documento.

- [requisitos.md](requisitos.md): cada requisito, onde está cumprido e como é ensaiado, e o que falta
- [base-de-dados.md](base-de-dados.md): dicionário de dados, que a AT pode pedir (Portaria 363/2010, artigo 5.º, n.º 3)

## O que só o produtor pode fazer
Estes passos são uma declaração à AT em nome de quem produz o programa. Não são feitos pelo sistema.

1. **Criar as chaves**, num computador seu e nunca neste projeto, que é público (Despacho 8632/2014, 5.1 e 5.2):
   ```
   openssl genrsa -traditional -out ChavePrivada.pem 1024
   openssl rsa -in ChavePrivada.pem -out ChavePublica.pem -outform PEM -pubout
   ```
   Guarde `ChavePrivada.pem` em dois sítios seguros. Quem a tiver pode assinar documentos em seu nome. Mude a extensão da chave pública para `.txt`. Num OpenSSL antigo, tire `-traditional`.
2. **Entregar a declaração Modelo 24** no Portal das Finanças, com a chave pública e a versão do programa (10.0). A AT tem 30 dias para emitir o certificado e pode antes fazer testes de conformidade, que suspendem o prazo (Portaria 363/2010, artigos 4.º e 5.º).
3. **Pôr a chave no servidor**, depois de receber o número:
   - servidor próprio: copie a chave para `servidor/dados/chave-privada.pem`, legível só pelo utilizador do serviço, e defina `CDR_CERTIFICADO` (só o número), `CDR_PRODUTOR` (`NIF|Nome`) e `CDR_CHAVE_VERSAO` (`1`) em `construcaodr.service`;
   - Neon: em GitHub > Settings > Secrets and variables > Actions, crie os segredos `CDR_CHAVE_PRIVADA` e `CDR_PRODUTOR` e as variáveis `CDR_CERTIFICADO` e `CDR_CHAVE_VERSAO`, e volte a correr «Testes e publicação».
4. **Criar e comunicar as séries.** Em Financeiro › Contas finais e faturas › Séries, crie as séries, comunique cada uma no Portal das Finanças e escreva o código de validação recebido. Sem código, uma série não emite (Portaria 195/2020). Quem está no regime de IVA de caixa usa séries à parte, marcadas como tal.
5. **Comunicar as guias antes de cada transporte**, quem for obrigado: em Stock e compras › Stock › Guias de transporte › Comunicar, crie o ficheiro, entregue-o no Portal das Finanças e escreva ou importe os códigos recebidos. A leitura do ficheiro de resposta foi ensaiada só com um exemplo nosso: confira os códigos na primeira vez.
6. **Entregar o SAF-T (PT)** até ao dia 7 do mês seguinte, ou comunicar que não houve faturação. O prazo era o dia 5; mudou com o Orçamento do Estado para 2027 (Lei n.º 71-D/2026, artigo 123.º), segundo a [Ordem dos Contabilistas Certificados](https://www.occ.pt/sites/default/files/public/2026-12/AnaliseOE2027_OCC.pdf). Há indicação de que já não se pode mudar de forma de comunicação a meio do ano: confirme com o contabilista antes de a empresa trocar de programa.
7. **Enviar as faturas em PDF.** Valem como fatura eletrónica até 31 de dezembro de 2027 (mesma lei, artigo 122.º). Depois disso, salvo novo adiamento, precisam de assinatura eletrónica qualificada, que o ConstruçãoDR ainda não põe.

Os avisos destes prazos estão em Definições › Automações, no grupo «Autoridade Tributária», e só trabalham depois de haver certificado.

Antes do passo 2, crie documentos de formação de todos os tipos e um ficheiro SAF-T de ensaio, e passe-o no validador da AT.

## Regras depois de certificado
- A chave privada é de conhecimento exclusivo do produtor (Portaria 363/2010, artigo 3.º, b). O código é aberto, mas a chave não: quem instalar uma cópia sua não pode usar o seu certificado, e tem de certificar a que usar.
- Mudar o par de chaves exige novo Modelo 24 (Despacho, 2.1.4). Aumente então `CDR_CHAVE_VERSAO`.
- O certificado refere-se à versão declarada. Antes de mudar `fiscal.js`, `servidor/fiscal.mjs`, as tabelas `fiscal_*` ou o PDF fiscal, veja se é precisa nova declaração.
- Cópias de segurança: o servidor próprio faz uma por dia e guarda 30. Na Neon, a recuperação depende do plano contratado; **antes de emitir faturas verdadeiras, use o servidor próprio ou um plano com retenção adequada** (Despacho, 3.1.2).

## Fontes
- [Portaria n.º 363/2010](https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/legislacao/diplomas_legislativos/Documents/Portaria_363_2010.pdf), alterada pela [Portaria n.º 22-A/2012](https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/legislacao/diplomas_legislativos/Documents/portaria%2022-A%20-%202012.pdf) e republicada pela [Portaria n.º 340/2013](https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/legislacao/diplomas_legislativos/Documents/Portaria_340-2013.pdf)
- [Despacho n.º 8632/2014](https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/legislacao/diplomas_legislativos/Documents/Despacho_n%C2%BA_8632_2014_03_07.pdf)
- [Portaria n.º 195/2020](https://diariodarepublica.pt/dr/detalhe/portaria/195-2020-140210523): séries, ATCUD e código QR
- [AT, perguntas frequentes](https://info.portaldasfinancas.gov.pt/pt/apoio_contribuinte/questoes_frequentes/pages/faqs-00978.aspx): comunicação do SAF-T (PT)
