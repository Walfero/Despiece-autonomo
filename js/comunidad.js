// Comunidad: proyectos publicados por los usuarios en Supabase (REST, sin librerías).
// La clave es la pública ("publishable"): solo deja hacer lo que permiten las reglas de la base de datos.
import { estadoVacio } from './estado.js?v=16';
import { leerEnlace } from './enlace.js?v=16';
import { PLANTILLAS } from './model.js?v=16';

export const SUPABASE = 'https://jfsjqrvsueoemqvagche.supabase.co';
const CLAVE_PUBLICA = 'sb_publishable_3JuA9nREBJ2S1DFqGdk_KA_hV_xKM6U';
const CLAVE_SESION = 'despiece:sesion';
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

// ---------- Sesión (enlace mágico por correo) ----------
function leerSesion() {
  try { const s = JSON.parse(localStorage.getItem(CLAVE_SESION)); return s && typeof s.access_token === 'string' ? s : null; } catch { return null; }
}
function guardarSesion(s) { try { if (s) localStorage.setItem(CLAVE_SESION, JSON.stringify(s)); else localStorage.removeItem(CLAVE_SESION); } catch { /* sin almacén */ } }

const datosToken = t => { try { return JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); } catch { return {}; } };

/** Al volver del correo, Supabase deja la sesión en el hash (#access_token=…). Se guarda; devuelve true si el hash era de la entrada. */
export function recogerSesionDelHash(hash, ahora = Date.now()) {
  const h = String(hash || '').replace(/^#/, '');
  if (!/(^|&)(access_token|error)=/.test(h)) return false;
  const q = new URLSearchParams(h);
  if (q.get('access_token') && q.get('refresh_token')) {
    guardarSesion({ access_token: q.get('access_token'), refresh_token: q.get('refresh_token'),
      expira: ahora + 1000 * Math.min(86400, Number(q.get('expires_in')) || 3600), email: String(datosToken(q.get('access_token')).email || '') });
  }
  return true;
}

export const sesion = () => { const s = leerSesion(); return s ? { email: s.email, usuario: String(datosToken(s.access_token).sub || '') } : null; };
export const salir = () => guardarSesion(null);

async function token() {
  const s = leerSesion();
  if (!s) return null;
  if (s.expira - Date.now() > 60000) return s.access_token;
  const r = await fetch(`${SUPABASE}/auth/v1/token?grant_type=refresh_token`, {
    method: 'POST', headers: { apikey: CLAVE_PUBLICA, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: s.refresh_token }) });
  if (!r.ok) { guardarSesion(null); return null; }
  const j = await r.json();
  guardarSesion({ access_token: j.access_token, refresh_token: j.refresh_token, expira: Date.now() + 1000 * (j.expires_in || 3600), email: j.user?.email || s.email });
  return j.access_token;
}

/** Manda al correo un enlace para entrar (crea la cuenta si no existe). */
export async function pedirEnlace(email, vuelta) {
  const r = await fetch(`${SUPABASE}/auth/v1/otp?redirect_to=${encodeURIComponent(vuelta)}`, {
    method: 'POST', headers: { apikey: CLAVE_PUBLICA, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, create_user: true }) });
  if (!r.ok) throw new Error(r.status === 429 ? 'Has pedido varios enlaces seguidos. Espera un minuto y vuelve a probar.' : 'No se pudo enviar el correo. Revisa la dirección.');
}

// ---------- Datos ----------
async function api(camino, { method = 'GET', body, auth = false } = {}) {
  const h = { apikey: CLAVE_PUBLICA, 'Content-Type': 'application/json' };
  const t = await token();
  if (auth && !t) throw new Error('Tienes que entrar con tu correo.');
  if (t) h.Authorization = `Bearer ${t}`;
  if (method === 'POST' && !camino.startsWith('rpc/')) h.Prefer = 'return=representation';
  const r = await fetch(`${SUPABASE}/rest/v1/${camino}`, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
  if (!r.ok) throw new Error(`No se pudo conectar con la comunidad (error ${r.status}).`);
  return r.status === 204 ? null : r.json();
}

const CAMPOS = 'id,autor,autor_nombre,titulo,descripcion,plantilla,enlace,coste,me_gusta,copias,creado';
/** orden: 'recientes' | 'populares'. */
export async function listar({ orden = 'recientes' } = {}) {
  const o = orden === 'populares' ? 'me_gusta.desc,copias.desc,creado.desc' : 'creado.desc';
  return (await api(`proyectos?select=${CAMPOS}&order=${o}&limit=60`)).map(limpiarPublicado).filter(Boolean);
}
export async function obtener(id) {
  if (!UUID.test(id)) return null;
  const r = await api(`proyectos?select=${CAMPOS}&id=eq.${id}`);
  return r.length ? limpiarPublicado(r[0]) : null;
}
export async function misMeGusta() {
  if (!sesion()) return new Set();
  try { return new Set((await api('me_gusta?select=proyecto', { auth: true })).map(x => x.proyecto)); } catch { return new Set(); }
}
export async function publicar({ titulo, descripcion, autor_nombre, enlace, plantilla, coste }) {
  const [r] = await api('proyectos', { method: 'POST', auth: true, body: { titulo, descripcion, autor_nombre, enlace, plantilla, coste } });
  return limpiarPublicado(r);
}
export const alternarMeGusta = id => api('rpc/alternar_me_gusta', { method: 'POST', auth: true, body: { p: id } });
export const contarCopia = id => api('rpc/contar_copia', { method: 'POST', body: { p: id } }).catch(() => {});
export const borrarPublicado = id => (UUID.test(id) ? api(`proyectos?id=eq.${id}`, { method: 'DELETE', auth: true }) : Promise.reject(new Error('id')));

/** Lo que llega de la red no es de fiar: solo se aceptan proyectos con forma correcta y un enlace que la app sabe leer. */
export function limpiarPublicado(x) {
  if (!x || typeof x !== 'object' || !UUID.test(String(x.id))) return null;
  const enlace = String(x.enlace || '');
  const tmp = estadoVacio();
  if (!/^t=/.test(enlace) || enlace.length > 4000 || !leerEnlace(tmp, enlace)) return null;
  const n = v => Math.max(0, Math.round(Number(v) || 0));
  const coste = x.coste === null || x.coste === undefined ? null : Number(x.coste);
  return {
    id: x.id, autor: String(x.autor || ''), autor_nombre: String(x.autor_nombre || 'Anónimo').slice(0, 40),
    titulo: String(x.titulo || '').slice(0, 80), descripcion: String(x.descripcion || '').slice(0, 1000),
    plantilla: tmp.plantilla, enlace, coste: Number.isFinite(coste) ? coste : null,
    me_gusta: n(x.me_gusta), copias: n(x.copias), creado: Date.parse(x.creado) || 0,
  };
}

/** Diseño (piezas, cajas del dibujo, pasos) del proyecto publicado, calculado a partir de su enlace. */
export function disenoPublicado(p) {
  const tmp = estadoVacio();
  if (!leerEnlace(tmp, p.enlace)) return null;
  return PLANTILLAS[tmp.plantilla].fn(tmp.proyectos[tmp.plantilla]);
}
