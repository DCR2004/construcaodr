# ConstruçãoDR na Neon
1. Projeto em Frankfurt (`aws-eu-central-1`), com um bucket privado chamado `anexos`.
2. Base: `cd servidor && npm ci && DATABASE_URL='…' node servidor.mjs preparar`.
3. `cd neon && npm ci && npm run juntar` e instale `dist/index.mjs` como função `api`, com os segredos `CDR_SEGREDO` (48 bytes ao acaso), `CDR_CODIGO` (código da primeira conta) e `CDR_ORIGENS` (`https://dcr2004.github.io`).
4. Ponha o endereço da função em `config.js`.
Documentação: https://neon.com/docs/compute/functions/deploy e https://neon.com/docs/storage/authentication
