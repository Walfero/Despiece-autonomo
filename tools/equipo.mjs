// Consulta pública de solo lectura. No necesita tokens.
const repo = 'walfero/Despiece-autonomo';
try {
  const items = [];
  for (let page = 1; ; page++) {
    const res = await fetch('https://api.github.com/repos/' + repo +
      '/issues?state=open&per_page=100&page=' + page, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error('GitHub HTTP ' + res.status);
    const batch = await res.json();
    items.push(...batch);
    if (batch.length < 100) break;
  }
  for (const pr of [false, true]) {
    console.log(pr ? 'Revisiones abiertas' : 'Tareas abiertas');
    const rows = items.filter(i => Boolean(i.pull_request) === pr);
    if (!rows.length) console.log('  Ninguna');
    for (const i of rows) console.log('  #' + i.number, i.title.replace(/\p{C}/gu, ''), i.html_url);
  }
  console.log('Lee los comentarios de reserva y relevo antes de editar.');
} catch (error) {
  console.error('Consulta incompleta.', error.message, 'Consulta https://github.com/' + repo + '/issues y /pulls');
  process.exitCode = 1;
}
