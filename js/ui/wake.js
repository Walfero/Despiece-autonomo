// Pantalla encendida (Screen Wake Lock) con salida elegante: si el navegador no lo permite, la app sigue y lo dice.
let sentinel = null, quiere = false, enCurso = null, fallo = false, tSoltar = null;
const escuchas = new Set();
const avisar = () => { for (const f of escuchas) try { f(); } catch { /* una escucha rota no debe tumbar a las demás */ } };

export const soportado = () => typeof navigator !== 'undefined' && !!navigator.wakeLock && typeof navigator.wakeLock.request === 'function';
export const activo = () => !!sentinel && sentinel.released !== true;
/** 'activa' | 'apagada' | 'no-soportada' | 'fallo' */
export function estado() {
  if (!soportado()) return 'no-soportada';
  if (activo()) return 'activa';
  return quiere && fallo ? 'fallo' : 'apagada';
}
export const alCambiar = f => { escuchas.add(f); return () => escuchas.delete(f); };

/** Pide mantener la pantalla encendida. Seguro llamarlo varias veces. Devuelve true si queda activa. */
export function pedir() {
  clearTimeout(tSoltar); tSoltar = null;
  quiere = true;
  if (!soportado()) { avisar(); return Promise.resolve(false); }
  if (activo()) return Promise.resolve(true);
  if (enCurso) return enCurso;
  enCurso = (async () => {
    try {
      const s = await navigator.wakeLock.request('screen');
      if (!quiere) { try { await s.release(); } catch { /* ya liberado */ } return false; }
      sentinel = s; fallo = false;
      s.addEventListener?.('release', () => { if (sentinel === s) sentinel = null; avisar(); });
      return true;
    } catch { fallo = true; return false; }
    finally { enCurso = null; avisar(); }
  })();
  return enCurso;
}

export async function soltar() {
  clearTimeout(tSoltar); tSoltar = null;
  quiere = false; fallo = false;
  const s = sentinel; sentinel = null;
  try { await s?.release(); } catch { /* ya estaba liberado */ }
  avisar();
}
/** Suelta pasado un momento, salvo que se vuelva a pedir (cambiar de paso no debe apagar y encender la pantalla). */
export function soltarTras(ms = 600) { clearTimeout(tSoltar); tSoltar = setTimeout(soltar, ms); }

if (typeof document !== 'undefined') {
  // Al volver a la app el sistema libera el bloqueo: se pide otra vez
  document.addEventListener('visibilitychange', () => { if (quiere && document.visibilityState === 'visible' && !activo()) pedir(); });
}
