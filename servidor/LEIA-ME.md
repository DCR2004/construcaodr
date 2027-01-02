# ConstruçãoDR no seu servidor (PC ou Raspberry Pi)
O mesmo programa que corre na Neon. Serve o site, guarda os dados em PostgreSQL e os ficheiros numa pasta. Funciona na rede local sem Internet.

## Instalar (Raspberry Pi OS ou Debian/Ubuntu)
1. Instale o PostgreSQL e o Git: `sudo apt install postgresql git`. Instale o Node.js 20 ou mais recente a partir de https://nodejs.org/.
2. Crie o utilizador do sistema e a base:
   ```
   sudo useradd -r -m -d /opt/construcaodr construcaodr
   sudo -u postgres createuser --createrole construcaodr
   sudo -u postgres createdb -O construcaodr construcaodr
   sudo -u postgres psql -d construcaodr -c 'create schema if not exists extensions authorization construcaodr; create extension if not exists pgcrypto with schema extensions'
   ```
3. Copie o projeto e instale: `sudo -u construcaodr git clone https://github.com/DCR2004/construcaodr /opt/construcaodr/app`, depois `cd /opt/construcaodr/app`, `sudo -u construcaodr npm --prefix servidor ci --omit=dev` e `sudo -u construcaodr node construir.mjs`.
4. Copie `servidor/construcaodr.service` para `/etc/systemd/system/` e corra `sudo systemctl enable --now construcaodr`.
5. Abra `http://ENDEREÇO:8090` e crie a sua conta. Qualquer pessoa que chegue ao endereço pode criar a sua e só vê as empresas que criar ou para que for convidada. Para exigir convite, ponha `CDR_FECHADO=1`: a primeira conta pede então o **código de arranque**, que aparece em `sudo journalctl -u construcaodr | grep arranque`.

## HTTPS
Por `http://` o site funciona, mas os telemóveis só deixam instalá-lo, abri-lo sem rede, ligar a câmara do leitor e receber notificações por `https://`. Ponha à frente um servidor com certificado (por exemplo o Caddy), com `CDR_PROXY=1`. Não abra a porta 8090 à Internet.

## Trazer os dados da Neon
Com a base local ainda vazia:
```
ORIGEM='postgresql://…' ORIGEM_S3=… ORIGEM_S3_ID=… ORIGEM_S3_SEGREDO=… ORIGEM_S3_REGIAO=… node servidor.mjs trazer
```
Vêm empresas, contas (com as mesmas palavras-passe), registos, ligações de clientes e ficheiros. Os endereços estão no painel da Neon. Não os guarde no projeto.

## Dia a dia
- Palavra-passe nova: `node servidor.mjs senha pessoa@exemplo.pt`
- Cópia de segurança: o servidor faz uma por dia da base de dados em `servidor/dados/copias/` (ou em `CDR_COPIAS`) e guarda as últimas 30. Ponha `CDR_COPIAS` noutro disco e copie também, para fora do aparelho, a pasta `servidor/dados/`, que tem os ficheiros e o segredo das sessões. Se uma cópia falhar, aparece «CÓPIA DE SEGURANÇA POR FAZER» em `journalctl -u construcaodr`.
- Repor uma cópia: pare o serviço, crie uma base vazia e corra `pg_restore -d construcaodr construcaodr-AAAA-MM-DD.dump`. Se já havia documentos fiscais depois dela, o sistema regista a reposição e fecha as séries em uso.
- Faturação certificada: ver [certificacao/](../certificacao/README.md). A chave privada fica em `servidor/dados/chave-privada.pem` (`chmod 600`).
- Definições: `DATABASE_URL`, `CDR_PORTA` (8090), `CDR_ESCUTA` (0.0.0.0), `CDR_DADOS`, `CDR_COPIAS`, `CDR_CERTIFICADO`, `CDR_PRODUTOR`, `CDR_CHAVE_VERSAO`, `CDR_SITE`, `CDR_ESPACO_MB` (espaço da base de dados, só na Neon; por omissão 512), `CDR_CODIGO`, `CDR_ORIGENS`, `CDR_PROXY`.
