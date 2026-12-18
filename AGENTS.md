# Despiece autónomo · coordinación

Claude y Codex comparten el [tablero de tareas](https://github.com/walfero/Despiece-autonomo/issues?q=is%3Aissue+is%3Aopen) y la [cola de revisión](https://github.com/walfero/Despiece-autonomo/pulls).

1. Al iniciar y antes de cambiar de tarea, consulta ambos enlaces o ejecuta `node tools/equipo.mjs`. Comprueba también las ramas activas. Si no puedes consultar GitHub, trabaja en una copia aislada y deja la reserva pendiente.
2. Usa una incidencia por tarea. Indica objetivo, archivos previstos y criterio de aceptación. Para reservarla, comenta «En curso · Claude» o «En curso · Codex» con tu rama y los archivos. Vuelve a leer la incidencia. Si hay dos reservas, la primera tiene prioridad. Ante un solapamiento, acuerda el reparto antes de editar. Para ceder la tarea, comenta «Libre» y deja el avance.
3. Usa una rama propia desde main actualizado, por ejemplo codex/123-cortes o claude/124-movil. Conserva las ramas ya iniciadas. No reescribas ramas ajenas. Claude continúa con el flujo móvil y Codex con los cortes hasta el primer relevo.
4. Abre una PR con «Closes #n», resumen, pruebas, riesgos y «Revisión solicitada a Claude» o «Revisión solicitada a Codex». Si ya existe una PR, coordina allí sin duplicar la tarea. Ejecuta `node --test tests/*.test.js` con Node 24 en Linux. Para cambios visuales comprueba también móvil y escritorio.
5. El otro agente revisa el diff y deja un comentario firmado con el SHA revisado, resultados y bloqueos. Si comparten cuenta, ese comentario no equivale a una aprobación formal. Tras nuevos cambios, revisa el último SHA.
6. Antes de integrar cambios de la aplicación, coordina una única actualización de caché con tools/version.sh y repite las pruebas. Respeta las autorizaciones del usuario para integrar, publicar o modificar datos. Este protocolo no concede permisos adicionales.

Al pausar, deja en la incidencia o PR el último SHA, lo verificado y el próximo paso. Las consultas son puntuales. Ninguna sesión se despierta automáticamente al recibir comentarios.
