#!/bin/bash
# Cria (se faltar) e atualiza o ConstruçãoDR na Neon. Precisa de NEON_API_KEY. Pode voltar a correr: não apaga dados.
set -euo pipefail; cd "$(dirname "$0")"; N="npx --yes neon@9.26.0 --no-color --no-analytics"; export CI=1
ORG=$($N orgs list -o json | jq -r '[.. | objects | select((.id? // "") | tostring | startswith("org-"))][0].id // empty'); O=(); [ -n "$ORG" ] && O=(--org-id "$ORG")
acha() { $N projects list "${O[@]}" -o json | jq -r '[.. | objects | select(.name? == "ConstruçãoDR")][0].id // empty'; }
ID=$(acha); if [ -z "$ID" ]; then $N projects create --name ConstruçãoDR --region-id aws-eu-central-1 "${O[@]}" --no-secrets -o json >/dev/null; ID=$(acha); fi; [ -n "$ID" ]; P=(--project-id "$ID"); echo "Projeto: $ID"
$N buckets list "${P[@]}" -o json | jq -e '[.. | objects | select(.name? == "anexos")] | length > 0' >/dev/null || $N buckets create anexos --access-level private "${P[@]}" >/dev/null
URL=$($N connection-string "${P[@]}" | tail -1); [ -n "${GITHUB_ACTIONS:-}" ] && echo "::add-mask::$URL"
npm --prefix ../servidor ci --omit=dev --no-audit --no-fund >/dev/null; (cd ../servidor && DATABASE_URL="$URL" node servidor.mjs preparar)
(cd .. && node construir.mjs); npm ci --no-audit --no-fund >/dev/null; npm run -s juntar
# Sites que podem usar este servidor, além do próprio endereço.
# Certificação: a chave que assina os documentos vai como segredo; sem ela, o sistema só emite documentos de formação.
V=(); for k in CDR_CHAVE_PRIVADA CDR_CERTIFICADO CDR_PRODUTOR CDR_CHAVE_VERSAO; do [ -n "${!k:-}" ] && V+=(--env "$k=${!k}"); done
$N functions deploy construcaodr --src dist/f --no-bundle "${V[@]}" --config-var "CDR_ORIGENS=${CDR_ORIGENS:-https://dcr2004.github.io}" "${P[@]}" -o json >/dev/null
$N functions get construcaodr "${P[@]}" -o json | jq -r '[.. | objects | .invocation_url? // empty][0]' > dist/endereco; E=$(cat dist/endereco); echo "Site: $E"; [ -n "${GITHUB_STEP_SUMMARY:-}" ] && echo "Site: $E" >> "$GITHUB_STEP_SUMMARY"
for i in $(seq 12); do c=$(curl -s -o /dev/null -w '%{http_code}' -X POST -H 'content-type: application/json' -d '{"t":"x"}' "${E%/}/rest/v1/rpc/abrir_partilha" || true); [ "$c" = 200 ] && break; sleep 5; done; [ "$c" = 200 ] && P1=$(curl -sf "${E%/}/") && [[ $P1 == *ConstruçãoDR* ]] && echo "O site responde." || { echo "O site não respondeu ($c)."; exit 1; }
curl -s -D - -o /dev/null -X OPTIONS -H 'Origin: https://dcr2004.github.io' -H 'Access-Control-Request-Method: POST' "${E%/}/rest/v1/rpc/puxar" | grep -i '^access-control-allow-origin: https://dcr2004.github.io' || { echo "O site no GitHub não está autorizado."; exit 1; }
