#!/bin/bash
# Cria um PostgreSQL temporário, corre o esquema duas vezes e testa as permissões.
set -e; cd "$(dirname "$0")"; B=${PGBIN:-$(ls -d /usr/lib/postgresql/*/bin | tail -1)}; D=$(mktemp -d); chmod 755 "$D"
U=""; if [ "$(id -u)" = 0 ]; then U="runuser -u postgres --"; chown postgres "$D"; fi
$U "$B/initdb" -D "$D/d" -A trust -U postgres >/dev/null; $U "$B/pg_ctl" -D "$D/d" -o "-k $D -p 5499 -h ''" -w start >/dev/null
trap '$U "$B/pg_ctl" -D "$D/d" -m immediate stop >/dev/null; rm -rf "$D"' EXIT
P="psql -h $D -p 5499 -U postgres -v ON_ERROR_STOP=1 -qAt"; $P < preparar.sql; $P < ../schema.sql 2>/dev/null; $P < ../schema.sql 2>/dev/null; $P < testes.sql | grep -E "^ok|FALHOU"
