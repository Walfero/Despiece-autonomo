require('./_red.cjs');
// Enlaces parciales de la v12 aplicados con un cambio de hash en una pestaña ya abierta: mismo total que en una carga limpia.
const { chromium, devices } = require('playwright');
const B = 'http://localhost:8123/';
(async () => {
  const b = await chromium.launch(); let fallos = 0;
  const total = async p => {
    await p.evaluate(() => { location.hash = location.hash.replace('/elegir', '/compra'); }); await p.waitForTimeout(400);
    const m = /Total en (Leroy Merlin|Obramat|Brico Depôt)\s+([\d.]+,\d\d)\s€/.exec(await p.innerText('body'));
    return m ? `${m[2]} ${m[1]}` : '?';
  };
  const enlaces = ['#t=banco&c=banco-fijo&largo=600&fondo=700&ruedas=0', '#l=1', '#t=banco&largo=1500',
    '#t=mesa&c=escritorio&largo=1200', '#t=banco&largo=1500', '#t=estanteria&alto=1500', '#l=1800&f=800&a=850&v=60&ru=0&b=1&c=0', '#l=1'];
  const frescos = {};
  for (const l of [...new Set(enlaces)]) {
    const c = await b.newContext({ ...devices['iPhone 13'] }); const p = await c.newPage();
    await p.goto(B + l); await p.waitForSelector('h1'); await p.waitForTimeout(300); frescos[l] = await total(p); await c.close();
  }
  const c = await b.newContext({ ...devices['iPhone 13'] }); const p = await c.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto(B); await p.waitForSelector('h1');
  for (const l of enlaces) {
    await p.evaluate(h => { location.hash = h; }, l); await p.waitForTimeout(500);
    const t = await total(p); const ok = t === frescos[l] && t !== '?';
    console.log(ok ? ' ok ' : ' FALLA', l, t, '| fresco', frescos[l]); if (!ok) fallos++;
  }
  if (errs.length) { console.log(' FALLA errores', errs); fallos++; }
  await b.close(); console.log(fallos ? `${fallos} fallos` : 'todo bien'); process.exit(fallos ? 1 : 0);
})();
