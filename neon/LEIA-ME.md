# ConstruçãoDR na Neon
O site e o servidor vão juntos numa função da Neon, com um só endereço. Os dados ficam no PostgreSQL e os ficheiros no bucket privado `anexos`, em Frankfurt.

**Instalar ou atualizar:** guarde a chave da Neon em GitHub > Settings > Secrets and variables > Actions, com o nome `NEON_API_KEY`. Cada alteração em `main` que passe nos testes corre `neon/instalar.sh`, que cria o que falta e atualiza o resto. Também pode correr o ficheiro no computador, com `NEON_API_KEY` definida.

**Primeira conta:** o código está na base e nunca aparece nos registos do GitHub: `select valor from auth.definicoes where chave = 'codigo'`.

**Palavra-passe do dono perdida:** `cd servidor && DATABASE_URL='…' node servidor.mjs senha pessoa@exemplo.pt`.

**Faturação certificada:** os segredos e as variáveis a criar estão em [certificacao/](../certificacao/README.md). A recuperação da base para um momento anterior depende do plano da Neon: confirme o prazo antes de emitir faturas verdadeiras.

Documentação: https://neon.com/docs/compute/functions/deploy e https://neon.com/docs/storage/authentication
