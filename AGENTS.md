# Despiece
Lee README.md. Mantén los módulos ES sin compilación. Trabaja en ramas separadas. main publica la web. No fusiones ni publiques sin autorización.
Antes de entregar, ejecuta `node --test tests/*.test.js` y registra pruebas pendientes. Coordina el cambio de versión de tools/version.sh con quien integre la entrega.

## Revisión conjunta local
En Linux o WSL, con Node, Git, Claude Code y Codex CLI instalados y autenticados en ese entorno, prepara los archivos con git add. Comprueba con git diff --cached que se pueden compartir con ambos servicios y que no contienen secretos.
Desde la raíz ejecuta `node tools/revision-conjunta.mjs` solo cuando el usuario autorice compartir el cambio. Consume cuota de ambos servicios. Incluye únicamente cambios preparados en js/, css/, tests/ e index.html. Claude revisa y Codex recibe el diff y su informe. El comando imprime el resultado. No aplica las correcciones ni valida automáticamente el resultado.
