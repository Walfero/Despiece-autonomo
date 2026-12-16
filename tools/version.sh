#!/bin/sh
# Cambia la versión de todos los archivos (?v=N) para que los móviles no mezclen archivos viejos y nuevos
# (GitHub Pages deja los archivos 10 minutos en caché). Uso: sh tools/version.sh 4
set -e
V="$1"; [ -n "$V" ] || { echo "Uso: sh tools/version.sh N"; exit 1; }
cd "$(dirname "$0")/.."
ARCHIVOS="index.html $(find js -name '*.js' | sort)"
# shellcheck disable=SC2086
sed -i -E "s/(\.(js|css))(\?v=[0-9]+)?(['\"\`])/\1?v=$V\4/g" $ARCHIVOS
# Cualquier otro ?v=N suelto (js/tema.js, plantillas) también cambia: así no queda ninguna versión vieja
# shellcheck disable=SC2086
sed -i -E "s/\?v=[0-9]+/?v=$V/g" $ARCHIVOS sw.js
sed -i -E "s/CACHE = 'despiece-v[0-9]+'/CACHE = 'despiece-v$V'/" sw.js
# shellcheck disable=SC2086
grep -ho "?v=[0-9]*" $ARCHIVOS sw.js | sort | uniq -c
