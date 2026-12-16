// Las pruebas no salen a internet: la comunidad (Supabase) responde vacía salvo que la prueba la simule ella misma.
const pw = require('playwright');
const SUPABASE = 'https://jfsjqrvsueoemqvagche.supabase.co/**';
const lanzar = pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch = async (...a) => {
  const b = await lanzar(...a);
  const nuevoContexto = b.newContext.bind(b);
  b.newContext = async (...o) => { const c = await nuevoContexto(...o); await c.route(SUPABASE, r => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' })); return c; };
  const nuevaPagina = b.newPage.bind(b);
  b.newPage = async (...o) => { const p = await nuevaPagina(...o); await p.context().route(SUPABASE, r => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' })); return p; };
  return b;
};
