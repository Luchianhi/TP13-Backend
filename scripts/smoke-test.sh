#!/usr/bin/env bash
# LAB13 – étape 20 : tests de fumée post-déploiement
# Usage : bash scripts/smoke-test.sh http://localhost:8080 http://localhost:3000 http://localhost:8000
# Pour chaque URL : attend que l'API démarre (60 s max), puis applique le script de l'énoncé :
#   curl -f http://demo.example.com/api/health || exit 1
#   echo "API is healthy"
set -u
[ "$#" -gt 0 ] || set -- "${DEMO_URL:-http://demo.example.com}"

for BASE in "$@"; do
  echo "=== $BASE"
  for i in $(seq 1 30); do
    curl -fs -o /dev/null "$BASE/api/health" && break
    echo "  ... en attente de $BASE ($i/30)"
    sleep 2
  done

  curl -fsS "$BASE/api/healthz" || exit 1
  echo
  echo "API is healthy"

  # [complément] la route métier répond aussi (table products accessible)
  curl -fs -o /dev/null "$BASE/api/products" || { echo "GET $BASE/api/products en échec"; exit 1; }
  echo "GET /api/products OK"
done
echo "Tous les tests de fumée sont passés."
