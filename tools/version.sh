#!/bin/sh
# Cambia la versión de todos los archivos (?v=N) para que los móviles no mezclen archivos viejos y nuevos
# (GitHub Pages deja los archivos 10 minutos en caché). Uso: sh tools/version.sh 4
set -e
V="$1"; [ -n "$V" ] || { echo "Uso: sh tools/version.sh N"; exit 1; }
cd "$(dirname "$0")/.."
ARCHIVOS="index.html $(find js -name '*.js' | sort)"
# shellcheck disable=SC2086
sed -i -E "s/(\.(js|css))(\?v=[0-9]+)?(['\"])/\1?v=$V\4/g" $ARCHIVOS
sed -i -E "s/CACHE = 'despiece-v[0-9]+'/CACHE = 'despiece-v$V'/" sw.js
# shellcheck disable=SC2086
grep -ho "?v=[0-9]*" $ARCHIVOS | sort | uniq -c
