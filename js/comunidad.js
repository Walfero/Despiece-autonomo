// Comunidad: proyectos publicados por los usuarios en Supabase (REST, sin librerías).
// La clave es la pública ("publishable"): solo deja hacer lo que permiten las reglas de la base de datos.
import { estadoVacio } from './estado.js?v=74';
import { leerEnlace } from './enlace.js?v=74';
import { PLANTILLAS } from './model.js?v=74';
import { porId, CATALOGO } from './catalogo.js?v=74';

export const CATEGORIAS = [['taller', 'Taller'], ['casa', 'Casa'], ['exterior', 'Exterior'], ['ninos', 'Niños'], ['otros', 'Otros']];
const GRUPO_A_CAT = { taller: 'taller', casa: 'casa', exterior: 'exterior' };
const catValida = c => CATEGORIAS.some(x => x[0] === c);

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
async function api(camino, { method = 'GET', body, auth = false, minimo = false } = {}) {
  const h = { apikey: CLAVE_PUBLICA, 'Content-Type': 'application/json' };
  const t = await token();
  if (auth && !t) throw new Error('Tienes que entrar con tu correo.');
  if (t) h.Authorization = `Bearer ${t}`;
  if (method === 'POST' && !camino.startsWith('rpc/')) h.Prefer = minimo ? 'return=minimal' : 'return=representation';
  const r = await fetch(`${SUPABASE}/rest/v1/${camino}`, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
  if (!r.ok) throw new Error(`No se pudo conectar con la comunidad (error ${r.status}).`);
  if (r.status === 201 && minimo) return null;
  return r.status === 204 ? null : r.json();
}

/** select=* trae las columnas que haya: sirve aunque falte ejecutar red-social.sql o ejemplos.sql. */
const proyectosApi = filtro => api(`proyectos?select=*${filtro}`);
/** orden: 'recientes' | 'populares'. */
export async function listar({ orden = 'recientes', autor = '', ejemplo = false, limite = 60, desde = 0 } = {}) {
  const o = orden === 'populares' ? 'me_gusta.desc,copias.desc,creado.desc' : 'creado.desc';
  const f = ejemplo ? '&ejemplo=is.true' : autor && UUID.test(autor) ? `&autor=eq.${autor}` : '';
  const d = Number.isInteger(desde) && desde > 0 ? `&offset=${desde}` : '';
  return sinBloqueados((await proyectosApi(`&order=${o}${f}&limit=${Math.min(60, limite)}${d}`)).map(limpiarPublicado).filter(Boolean));
}
/** Lo publicado desde una fecha (para el reto de la semana). */
export async function listarDesde(t, hasta = 0) {
  const h = hasta ? `&creado=lt.${new Date(hasta).toISOString()}` : '';
  return sinBloqueados((await proyectosApi(`&creado=gte.${new Date(t).toISOString()}${h}&order=me_gusta.desc,creado.desc&limit=60`)).map(limpiarPublicado).filter(Boolean));
}
export async function obtener(id) {
  if (!UUID.test(id)) return null;
  const r = await proyectosApi(`&id=eq.${id}`);
  return r.length ? limpiarPublicado(r[0]) : null;
}
export async function misMeGusta() {
  if (!sesion()) return new Set();
  try { return new Set((await api('me_gusta?select=proyecto', { auth: true })).map(x => x.proyecto)); } catch { return new Set(); }
}
export async function publicar({ titulo, descripcion, autor_nombre, enlace, plantilla, coste, fotos = [], categoria = null }) {
  const base = { titulo, descripcion, autor_nombre, enlace, plantilla, coste };
  let r;
  try { [r] = await api('proyectos', { method: 'POST', auth: true, body: { ...base, fotos, categoria, foto: fotos[0] || null } }); }
  catch (e) { // la base de datos aún sin columnas fotos/categoría: se publica con una sola foto
    if (!/error 400/.test(e.message)) throw e;
    [r] = await api('proyectos', { method: 'POST', auth: true, body: fotos[0] ? { ...base, foto: fotos[0] } : base });
  }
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
    id: x.id, autor: String(x.autor || ''), ejemplo: x.ejemplo === true || !x.autor, autor_nombre: String(x.autor_nombre || 'Anónimo').slice(0, 40),
    titulo: String(x.titulo || '').slice(0, 80), descripcion: String(x.descripcion || '').slice(0, 1000),
    plantilla: tmp.plantilla, enlace, coste: Number.isFinite(coste) ? coste : null,
    me_gusta: n(x.me_gusta), copias: n(x.copias), comentarios: n(x.comentarios), hechos: n(x.hechos), creado: Date.parse(x.creado) || 0,
    ...fotosDe(x), categoria: catValida(x.categoria) ? x.categoria : GRUPO_A_CAT[(porId(new URLSearchParams(enlace).get('c')) || CATALOGO.find(c => c.plantilla === tmp.plantilla))?.grupo] || 'otros',
  };
}

// ---------- Fotos ----------
const RUTA_FOTO = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|webp)$/;
const rutaFoto = f => (typeof f === 'string' && RUTA_FOTO.test(f) ? f : null);
function fotosDe(x) {
  const fotos = [...new Set([x.foto, ...(Array.isArray(x.fotos) ? x.fotos : [])].map(rutaFoto).filter(Boolean))].slice(0, 6);
  return { fotos, foto: fotos[0] || null };
}
export const urlFoto = ruta => (rutaFoto(ruta) ? `${SUPABASE}/storage/v1/object/public/fotos/${ruta}` : '');

/** Reduce la foto (lado mayor 1400 px, JPEG) y la sube a la carpeta del usuario. Devuelve su ruta. */
export async function subirFoto(archivo) {
  if (!archivo || !/^image\//.test(archivo.type)) throw new Error('Elige una foto.');
  const t = await token(), s = sesion();
  if (!t || !s) throw new Error('Tienes que entrar con tu correo.');
  const img = await createImageBitmap(archivo);
  const k = Math.min(1, 1400 / Math.max(img.width, img.height));
  const lienzo = document.createElement('canvas');
  lienzo.width = Math.round(img.width * k); lienzo.height = Math.round(img.height * k);
  lienzo.getContext('2d').drawImage(img, 0, 0, lienzo.width, lienzo.height);
  const blob = await new Promise(res => lienzo.toBlob(res, 'image/jpeg', 0.82));
  if (!blob || blob.size > 2 * 1024 * 1024) throw new Error('La foto es demasiado grande.');
  const ruta = `${s.usuario}/${crypto.randomUUID()}.jpg`;
  const r = await fetch(`${SUPABASE}/storage/v1/object/fotos/${ruta}`, { method: 'POST',
    headers: { apikey: CLAVE_PUBLICA, Authorization: `Bearer ${t}`, 'Content-Type': 'image/jpeg', 'x-upsert': 'false' }, body: blob });
  if (!r.ok) throw new Error(`No se pudo subir la foto (error ${r.status}).`);
  return ruta;
}

export const ponerFotoProyecto = (id, foto) => (UUID.test(id) ? api(`proyectos?id=eq.${id}`, { method: 'PATCH', auth: true, body: { foto } }) : Promise.reject(new Error('id')));

// ---------- Perfiles ----------
const limpiarPerfil = x => (x && UUID.test(String(x.id)) ? { id: x.id, nombre: String(x.nombre || '').slice(0, 40), bio: String(x.bio || '').slice(0, 300), creado: Date.parse(x.creado) || 0 } : null);
export async function perfil(id) {
  if (!UUID.test(String(id))) return null;
  const r = await api(`perfiles?select=id,nombre,bio,creado&id=eq.${id}`);
  return r.length ? limpiarPerfil(r[0]) : null;
}
export async function guardarPerfil({ nombre, bio = '' }) {
  const s = sesion(); if (!s) throw new Error('Tienes que entrar con tu correo.');
  const t = await token();
  const r = await fetch(`${SUPABASE}/rest/v1/perfiles?on_conflict=id`, { method: 'POST',
    headers: { apikey: CLAVE_PUBLICA, Authorization: `Bearer ${t}`, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=representation' },
    body: JSON.stringify({ id: s.usuario, nombre: String(nombre).trim().slice(0, 40), bio: String(bio).trim().slice(0, 300) }) });
  if (!r.ok) throw new Error(`No se pudo guardar el perfil (error ${r.status}).`);
  return limpiarPerfil((await r.json())[0]);
}

// ---------- Comentarios y «Lo he hecho» ----------
const limpiarComentario = x => (x && UUID.test(String(x.id)) ? { id: x.id, autor: String(x.autor || ''), ejemplo: x.ejemplo === true || !x.autor, autor_nombre: String(x.autor_nombre || 'Anónimo').slice(0, 40),
  texto: String(x.texto || '').slice(0, 500), hecho: x.hecho === true, foto: rutaFoto(x.foto), creado: Date.parse(x.creado) || 0 } : null);
export async function comentarios(proyecto) {
  if (!UUID.test(proyecto)) return [];
  return sinBloqueados((await api(`comentarios?select=id,autor,autor_nombre,texto,hecho,foto,creado&proyecto=eq.${proyecto}&order=creado.asc&limit=200`)).map(limpiarComentario).filter(Boolean));
}
export async function comentar({ proyecto, texto, hecho = false, foto = null, autor_nombre }) {
  const [r] = await api('comentarios', { method: 'POST', auth: true, body: { proyecto, texto, hecho, foto, autor_nombre } });
  return limpiarComentario(r);
}
export const borrarComentario = id => (UUID.test(id) ? api(`comentarios?id=eq.${id}`, { method: 'DELETE', auth: true }) : Promise.reject(new Error('id')));

/** Diseño (piezas, cajas del dibujo, pasos) del proyecto publicado, calculado a partir de su enlace. */
export function disenoPublicado(p) {
  const tmp = estadoVacio();
  if (!leerEnlace(tmp, p.enlace)) return null;
  return PLANTILLAS[tmp.plantilla].fn(tmp.proyectos[tmp.plantilla]);
}

/** Nombre público del usuario: el de su perfil o, si aún no tiene, el último que escribió en este móvil. */
export async function miNombre() {
  const s = sesion(); if (!s) return '';
  try { const p = await perfil(s.usuario); if (p?.nombre) return p.nombre; } catch { /* sin perfiles aún */ }
  try { return localStorage.getItem('despiece:autor') || ''; } catch { return ''; }
}

// ---------- Seguir ----------
/** Ids de la gente que sigo (vacío sin sesión o si aún falta seguir.sql). */
export async function siguiendo() {
  const s = sesion(); if (!s) return new Set();
  try { return new Set((await api(`seguidores?select=seguido&seguidor=eq.${s.usuario}&limit=1000`)).map(x => x.seguido).filter(x => UUID.test(x))); } catch { return new Set(); }
}
export async function seguir(id, si = true) {
  const s = sesion(); if (!s) throw new Error('Tienes que entrar con tu correo.');
  if (!UUID.test(id) || id === s.usuario) throw new Error('id');
  if (si) await api('seguidores', { method: 'POST', auth: true, body: { seguidor: s.usuario, seguido: id } });
  else await api(`seguidores?seguidor=eq.${s.usuario}&seguido=eq.${id}`, { method: 'DELETE', auth: true });
}
/** Cuánta gente sigue a un usuario y a cuántos sigue él. */
/** Cuántos «Lo he hecho» ha comentado alguien (para sus insignias). */
export async function hechosDe(id) {
  if (!UUID.test(id)) return 0;
  return (await api(`comentarios?select=id&autor=eq.${id}&hecho=is.true&limit=100`).catch(() => [])).length;
}
export async function cifrasSeguir(id) {
  if (!UUID.test(id)) return { seguidores: 0, siguiendo: 0 };
  try {
    const [a, b] = await Promise.all([api(`seguidores?select=seguidor&seguido=eq.${id}&limit=1000`), api(`seguidores?select=seguido&seguidor=eq.${id}&limit=1000`)]);
    return { seguidores: a.length, siguiendo: b.length };
  } catch { return { seguidores: 0, siguiendo: 0 }; }
}
/** Proyectos de la gente que sigo, de más nuevo a más viejo. */
export async function listarSiguiendo(ids, { limite = 60, desde = 0 } = {}) {
  const lista = [...ids].filter(x => UUID.test(x)).slice(0, 200);
  if (!lista.length) return [];
  const d = Number.isInteger(desde) && desde > 0 ? `&offset=${desde}` : '';
  return sinBloqueados((await proyectosApi(`&autor=in.(${lista.join(',')})&order=creado.desc&limit=${Math.min(60, limite)}${d}`)).map(limpiarPublicado).filter(Boolean));
}

// ---------- Avisos ----------
const CLAVE_VISTO = 'despiece:avisos-visto';
export const avisosVistos = () => { try { return Number(localStorage.getItem(CLAVE_VISTO)) || 0; } catch { return 0; } };
export const marcarAvisosVistos = (t = Date.now()) => {
  try { localStorage.setItem(CLAVE_VISTO, String(t)); if (ultimasCifras) localStorage.setItem(CLAVE_CIFRAS, JSON.stringify(ultimasCifras)); } catch { /* sin almacén */ }
};
// Me gusta y copias de mis proyectos, tal como los vi la última vez: lo que haya subido desde entonces es un aviso
const CLAVE_CIFRAS = 'despiece:cifras-vistas';
let ultimasCifras = null;
const cifrasVistas = () => { try { const o = JSON.parse(localStorage.getItem(CLAVE_CIFRAS)); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch { return null; } };
/**
 * Compara las cifras de mis proyectos con las que vi: [{ tipo: 'cifras', proyecto, titulo, gustos, copias, creado }].
 * La primera vez (sin foto guardada) no avisa de nada: solo toma la foto.
 */
export function avisosCifras(mios, vistas, ahora = Date.now()) {
  const foto = {};
  for (const p of mios) if (UUID.test(String(p.id))) foto[p.id] = { g: Math.max(0, Number(p.me_gusta) || 0), c: Math.max(0, Number(p.copias) || 0) };
  if (!vistas) return { foto, lista: [] };
  const lista = [];
  for (const p of mios) {
    const a = foto[p.id], v = vistas[p.id]; if (!a) continue;
    const gustos = Math.max(0, a.g - (Number(v?.g) || 0)), copias = Math.max(0, a.c - (Number(v?.c) || 0));
    if (gustos || copias) lista.push({ tipo: 'cifras', proyecto: p.id, titulo: String(p.titulo || ''), gustos, copias, creado: ahora });
  }
  return { foto, lista: lista.sort((x, y) => (y.copias * 3 + y.gustos) - (x.copias * 3 + x.gustos)) };
}
/**
 * Lo que ha pasado con lo mío: comentarios de otros en mis proyectos y gente nueva que me sigue (los últimos 30 días).
 * Más los me gusta y copias nuevos desde la última vez (tipo 'cifras').
 * Devuelve [{ tipo: 'comentario'|'seguidor'|'cifras', quien, autor, texto, proyecto, titulo, hecho, creado }] de más nuevo a más viejo.
 */
export async function avisos() {
  const s = sesion(); if (!s) return [];
  const desde = new Date(Date.now() - 30 * 864e5).toISOString();
  const mios = await api(`proyectos?select=id,titulo,me_gusta,copias&autor=eq.${s.usuario}&limit=200`).catch(() => []);
  const titulos = new Map(mios.filter(x => UUID.test(String(x.id))).map(x => [x.id, String(x.titulo || '')]));
  const [coms, segs] = await Promise.all([
    titulos.size ? api(`comentarios?select=id,proyecto,autor,autor_nombre,texto,hecho,creado&proyecto=in.(${[...titulos.keys()].join(',')})&creado=gte.${desde}&order=creado.desc&limit=50`).catch(() => []) : [],
    api(`seguidores?select=seguidor,creado&seguido=eq.${s.usuario}&creado=gte.${desde}&order=creado.desc&limit=50`).catch(() => []),
  ]);
  const quienes = [...new Set(segs.map(x => x.seguidor).filter(x => UUID.test(x)))];
  const nombres = new Map(quienes.length ? (await api(`perfiles?select=id,nombre&id=in.(${quienes.join(',')})`).catch(() => [])).map(x => [x.id, String(x.nombre || '').slice(0, 40)]) : []);
  const vistas = cifrasVistas(), cif = avisosCifras(mios, vistas);
  ultimasCifras = cif.foto;
  if (!vistas) try { localStorage.setItem(CLAVE_CIFRAS, JSON.stringify(cif.foto)); } catch { /* sin almacén */ }
  return [
    ...cif.lista,
    ...coms.filter(c => c.autor !== s.usuario && !bloqueados().includes(c.autor)).map(c => ({ tipo: 'comentario', quien: String(c.autor_nombre || 'Alguien').slice(0, 40), autor: String(c.autor || ''), texto: String(c.texto || '').slice(0, 140), hecho: c.hecho === true, proyecto: c.proyecto, titulo: titulos.get(c.proyecto) || '', creado: Date.parse(c.creado) || 0 })),
    ...segs.filter(x => UUID.test(x.seguidor)).map(x => ({ tipo: 'seguidor', quien: nombres.get(x.seguidor) || 'Un carpintero', autor: x.seguidor, creado: Date.parse(x.creado) || 0 })),
  ].sort((a, b) => b.creado - a.creado);
}

// ---------- Guardados (en este móvil) ----------
const CLAVE_GUARDADOS = 'despiece:guardados-com';
export function guardadosCom() { try { const l = JSON.parse(localStorage.getItem(CLAVE_GUARDADOS)); return Array.isArray(l) ? l.filter(x => UUID.test(x)).slice(0, 200) : []; } catch { return []; } }
export function alternarGuardado(id) {
  if (!UUID.test(id)) return false;
  const l = guardadosCom(), i = l.indexOf(id);
  if (i >= 0) l.splice(i, 1); else l.unshift(id);
  try { localStorage.setItem(CLAVE_GUARDADOS, JSON.stringify(l.slice(0, 200))); } catch { /* sin almacén */ }
  return i < 0;
}
export async function listarIds(ids) {
  const l = ids.filter(x => UUID.test(x)).slice(0, 60);
  if (!l.length) return [];
  const r = (await proyectosApi(`&id=in.(${l.join(',')})`)).map(limpiarPublicado).filter(Boolean);
  return l.map(id => r.find(p => p.id === id)).filter(Boolean);
}

// ---------- Moderación ----------
export const MOTIVOS = [['spam', 'Spam o publicidad'], ['ofensivo', 'Ofensivo o acoso'], ['peligroso', 'Peligroso o engañoso'], ['otro', 'Otra cosa']];
/** Denuncia un proyecto o un comentario. Con tres denuncias se oculta solo. Devuelve 'ok' o 'ya' si ya lo habías denunciado. */
export async function denunciar(tipo, objetivo, motivo) {
  if (!sesion()) throw new Error('Tienes que entrar con tu correo.');
  if (!['proyecto', 'comentario'].includes(tipo) || !UUID.test(objetivo) || !MOTIVOS.some(x => x[0] === motivo)) throw new Error('Denuncia no válida.');
  try { await api('denuncias', { method: 'POST', auth: true, minimo: true, body: { tipo, objetivo, motivo } }); return 'ok'; }
  catch (e) { if (/error 409/.test(e.message)) return 'ya'; throw e; }
}

// ---------- Avisos de precio ----------
/** Un precio corregido en la lista de la compra, sin nombre ni cuenta (tabla precios_avisos, supabase/precios.sql). */
export async function avisarPrecio({ tienda, producto, antes, ahora }) {
  const n = v => Math.round(Number(v) * 100) / 100;
  if (!['leroy', 'obramat', 'bricodepot'].includes(tienda) || !/^[a-z0-9_]{1,40}$/.test(producto)) return false;
  if (![antes, ahora].every(v => Number.isFinite(Number(v)) && v >= 0 && v < 100000) || n(antes) === n(ahora)) return false;
  const h = { apikey: CLAVE_PUBLICA, 'Content-Type': 'application/json', Prefer: 'return=minimal' };
  const r = await fetch(`${SUPABASE}/rest/v1/precios_avisos`, { method: 'POST', headers: h, body: JSON.stringify({ tienda, producto, precio_app: n(antes), precio_nuevo: n(ahora) }) });
  return r.ok;
}

// Bloqueados (en este móvil): no se ven sus proyectos, comentarios ni avisos
const CLAVE_BLOQUEADOS = 'despiece:bloqueados';
export function bloqueados() { try { const l = JSON.parse(localStorage.getItem(CLAVE_BLOQUEADOS)); return Array.isArray(l) ? l.filter(x => UUID.test(x)).slice(0, 500) : []; } catch { return []; } }
export function alternarBloqueo(id) {
  if (!UUID.test(id)) return false;
  const l = bloqueados(), i = l.indexOf(id);
  if (i >= 0) l.splice(i, 1); else l.unshift(id);
  try { localStorage.setItem(CLAVE_BLOQUEADOS, JSON.stringify(l.slice(0, 500))); } catch { /* sin almacén */ }
  return i < 0;
}
export function sinBloqueados(lista) { const b = bloqueados(); return b.length ? lista.filter(x => !b.includes(x.autor)) : lista; }

// ---------- Borrar mi cuenta ----------
/** Borra mis fotos, y después la cuenta con todo lo publicado (proyectos, comentarios, me gusta, perfil). */
export async function borrarMiCuenta() {
  const s = sesion(); if (!s) throw new Error('Tienes que entrar con tu correo.');
  const t = await token(); if (!t) throw new Error('Tienes que entrar con tu correo.');
  const h = { apikey: CLAVE_PUBLICA, Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' };
  try {
    const r = await fetch(`${SUPABASE}/storage/v1/object/list/fotos`, { method: 'POST', headers: h, body: JSON.stringify({ prefix: s.usuario, limit: 1000 }) });
    const nombres = r.ok ? (await r.json()).map(x => String(x.name || '')).filter(n => /^[0-9a-f-]{36}\.(jpg|webp)$/.test(n)) : [];
    if (nombres.length) await fetch(`${SUPABASE}/storage/v1/object/fotos`, { method: 'DELETE', headers: h, body: JSON.stringify({ prefixes: nombres.map(n => `${s.usuario}/${n}`) }) });
  } catch { /* si fallan las fotos se sigue: la cuenta es lo importante */ }
  await api('rpc/borrar_mi_cuenta', { method: 'POST', auth: true });
  salir();
  try { for (const k of ['despiece:autor', 'despiece:avisos-visto', 'despiece:cifras-vistas', 'despiece:insignias-vistas']) localStorage.removeItem(k); } catch { /* sin almacén */ }
}
