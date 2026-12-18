// Cuántas veces se usa cada paso de la app, sin cookies ni identificadores: solo el nombre del paso y la hora.
// No se guarda nada en el móvil ni se manda nada que distinga a una persona de otra. Respeta «No rastrear».
// Tabla public.eventos (supabase/eventos.sql); el resumen sale con la función resumen_eventos().
const SUPABASE = 'https://jfsjqrvsueoemqvagche.supabase.co';
const CLAVE_PUBLICA = 'sb_publishable_3JuA9nREBJ2S1DFqGdk_KA_hV_xKM6U';
export const EVENTOS = ['explorar', 'ficha', 'plantillas', 'elegir', 'piezas', 'compra', 'cortes', 'montar', 'taller', 'terminado',
  'tienda', 'subir', 'disenar', 'perfil', 'copiar', 'publicar', 'instalar', 'precio'];

/** El paso que cuenta una ruta (o null si no cuenta). */
export function eventoDeRuta(r) {
  if (!r) return null;
  if (r.vista === 'inicio') return 'explorar';
  if (r.vista === 'comunidad') return r.id ? 'ficha' : 'explorar';
  if (r.vista === 'catalogo') return 'plantillas';
  if (r.vista === 'proyecto') return EVENTOS.includes(r.etapa) ? r.etapa : null;
  return ['taller', 'tienda', 'subir', 'disenar', 'perfil'].includes(r.vista) ? r.vista : null;
}

/** Solo en la web publicada (no en pruebas ni en local) y si el navegador no pide que no se rastree. */
export function puedeMedir(nav = globalThis.navigator, loc = globalThis.location) {
  if (!nav || !loc) return false;
  if (nav.doNotTrack === '1' || nav.globalPrivacyControl === true) return false;
  if (/[?&]comprobar=/.test(loc.search || '')) return false; // nuestras comprobaciones tras publicar no son visitas
  return /\.github\.io$/.test(loc.hostname) || globalThis.__medirEnPruebas === true;
}

const contados = new Set();
/** Cuenta un paso una vez por visita. Nunca falla ni retrasa nada. */
export function medir(tipo) {
  if (!EVENTOS.includes(tipo) || contados.has(tipo) || !puedeMedir()) return false;
  contados.add(tipo);
  try {
    fetch(`${SUPABASE}/rest/v1/eventos`, { method: 'POST', keepalive: true,
      headers: { apikey: CLAVE_PUBLICA, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify({ tipo }) }).catch(() => {});
  } catch { /* sin red */ }
  return true;
}
