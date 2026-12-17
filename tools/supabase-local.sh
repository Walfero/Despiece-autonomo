#!/bin/sh
# Copia LOCAL de Supabase para probar con usuarios de prueba sin tocar la base de datos real.
# Necesita Docker. Arranca Supabase en 127.0.0.1:54321 (correo de prueba en :54324), carga todo el SQL del
# proyecto en orden y escribe en la salida las claves locales para las pruebas:
#   eval "$(sh tools/supabase-local.sh)"
#   python3 -m http.server 8123 &
#   node tests/local/red-real.cjs && node tests/local/reglas.mjs
set -e
DIR=${SUPABASE_LOCAL_DIR:-/tmp/sblocal}
CLI=${SUPABASE_CLI:-npx --yes supabase}
RAIZ=$(cd "$(dirname "$0")/.." && pwd)
docker info >/dev/null 2>&1 || { (nohup dockerd >/tmp/dockerd.log 2>&1 &); sleep 8; }
mkdir -p "$DIR" && cd "$DIR"
[ -d supabase ] || $CLI init --yes >/dev/null 2>&1
# El enlace del correo vuelve a la app servida en localhost:8123; sin límite bajo de correos
sed -i 's#"additional_redirect_urls": \["https://127.0.0.1:3000"\]#"additional_redirect_urls": ["https://127.0.0.1:3000", "http://localhost:8123/**", "http://localhost:8123"]#; s#"email_sent": 2,#"email_sent": 1000,#' supabase/config.jsonc
$CLI start -x studio,edge-runtime,logflare,vector,realtime,imgproxy,postgres-meta,supavisor >/dev/null 2>&1
# La base de datos tarda unos segundos en aceptar conexiones tras arrancar
for i in $(seq 1 30); do pg_isready -q -h 127.0.0.1 -p 54322 && break; sleep 2; done
for f in esquema red-social ejemplos subir ejemplos-diseno seguir moderacion hechos precios permisos eventos; do
  PGPASSWORD=postgres psql -q -v ON_ERROR_STOP=1 -h 127.0.0.1 -p 54322 -U postgres -d postgres -f "$RAIZ/supabase/$f.sql" >/dev/null 2>&1 || { echo "echo 'Falló supabase/$f.sql' >&2"; exit 1; }
done
$CLI status -o env 2>/dev/null | sed -n 's/^PUBLISHABLE_KEY=/export CLAVE_LOCAL=/p; s/^SECRET_KEY=/export SECRETA_LOCAL=/p'
