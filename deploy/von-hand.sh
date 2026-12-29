#!/usr/bin/env bash
# Nur für den Notfall und für einen ganz neuen Worker: deploy/von-hand.sh dev|prod, mit IMPRESSUM in der Umgebung (README).
# Füllt Impressum und Datenschutz in einer Kopie aus, damit Name und Anschrift nie im Arbeitsordner des öffentlichen Repos liegen.
set -euo pipefail
cd "$(dirname "$0")/.."
case "${1:-}" in dev) umgebung=dev ;; prod) umgebung= ;; *) echo "Aufruf: npm run deploy -- dev|prod" >&2; exit 1 ;; esac
kopie=$(mktemp -d); trap 'rm -rf "$kopie"' EXIT
cp -R public "$kopie/public"
node deploy/rechtliches.mjs "$kopie/public"
npx --no-install wrangler deploy --env="$umgebung" --assets "$kopie/public" "${@:2}"
