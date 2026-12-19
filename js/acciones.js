// Cambios sobre el estado (puros, sin DOM). Cada función modifica `st` y devuelve lo que la interfaz necesita.
import { PLANTILLAS } from './model.js?v=91';
import { ACABADOS } from './extras.js?v=91';
import { porId } from './catalogo.js?v=91';
import { TIENDAS } from './precios.js?v=91';
import { copia, limpiarFila, limpiarRetal, proyectoDe, limpiarProgresoUno, progresoVacio, tiene, acota } from './estado.js?v=91';
import { HITOS, ETAPAS } from './rutas.js?v=91';
import { medidasTotales, limpiarDis } from './diseno.js?v=91';
import { FILTROS_VACIOS, sinFiltro, claveHerramienta } from './filtros.js?v=91';

export const paramsDe = st => st.proyectos[st.plantilla];
export const plantillaDe = st => PLANTILLAS[st.plantilla];
/** Id del proyecto en edición: el del guardado abierto o 'ses' (sin guardar). */
export const idActual = st => st.abierto || 'ses';

// ---------- Medidas ----------
/** Cambia una medida del formulario. Devuelve {valor, aviso}: el valor ya ajustado a los límites. */
export function ponerParam(st, k, valor) {
  const d = plantillaDe(st).params.find(x => x.k === k);
  if (!d) return { valor: null, aviso: null };
  const p = paramsDe(st);
  if (d.tipo === 'bool') { p[k] = !!valor; return { valor: p[k], aviso: null }; }
  if (d.tipo === 'select') { if (d.opciones.some(o => o[0] === valor)) p[k] = valor; return { valor: p[k], aviso: null }; }
  const v = Number(String(valor).replace(',', '.'));
  if (!Number.isFinite(v) || String(valor).trim() === '') return { valor: d.unidad === 'cm' ? p[k] / 10 : p[k], aviso: null };
  const lim = Math.min(d.max, Math.max(d.min, v));
  p[k] = Math.round(d.unidad === 'cm' ? lim * 10 : lim);
  const num = n => String(n).replace('.', ',');
  const aviso = lim === v ? null : `${d.label}: has puesto ${num(v)} ${d.unidad}, pero el ${v > lim ? 'máximo' : 'mínimo'} es ${num(lim)} ${d.unidad}. Lo hemos dejado en ${num(lim)} ${d.unidad}.`;
  return { valor: lim, aviso };
}
/** Vuelve a las medidas del ejemplo (las de la idea del catálogo si viene de una), conservando el nombre. */
export function restablecer(st) {
  if (st.plantilla === 'diseno') { Object.assign(paramsDe(st), medidasTotales(paramsDe(st).dis)); return; }
  const { nombre, catalogo } = paramsDe(st);
  const c = porId(catalogo);
  const p = { ...copia(plantillaDe(st).defecto), ...(c ? copia(c.params) : {}), nombre };
  if (c) p.catalogo = c.id;
  st.proyectos[st.plantilla] = proyectoDe(st.plantilla, p);
}

export function anadirFila(st) { paramsDe(st).lista.push({ nombre: '', material: 'ply18', largo: 0, ancho: 0, cantidad: 1 }); }
export function quitarFila(st, i) { paramsDe(st).lista.splice(i, 1); }
export function ponerFila(st, i, campo, valor) {
  const x = paramsDe(st).lista[i];
  if (!x || !['nombre', 'material', 'largo', 'ancho', 'cantidad'].includes(campo)) return;
  x[campo] = campo === 'nombre' || campo === 'material' ? valor : Number(valor) || 0;
  Object.assign(x, limpiarFila(x));
}

export function anadirRetal(st, material = 'ply18') { if (st.retales.length < 50) st.retales.push({ material, largo: 0, ancho: 0, cantidad: 1 }); }
export function quitarRetal(st, i) { st.retales.splice(i, 1); }
export function ponerRetal(st, i, campo, valor) {
  const r = st.retales[i];
  if (!r || !['material', 'largo', 'ancho', 'cantidad'].includes(campo)) return;
  r[campo] = campo === 'material' ? valor : Number(valor) || 0;
  Object.assign(r, limpiarRetal(r));
}

// ---------- Compra ----------
export function ponerPrecio(st, tiendaId, mat, v) {
  if (!TIENDAS.some(t => t.id === tiendaId) || !/^[a-z0-9_]+$/.test(mat)) return false;
  v = Number(String(v).replace(',', '.'));
  if (!Number.isFinite(v) || v < 0 || v >= 100000) return false;
  st.precios[`${tiendaId}.${mat}`] = v; return true;
}
export function restablecerPrecios(st) { st.precios = {}; }
export function ponerKerf(st, v) { v = Number(v); if (Number.isFinite(v) && v >= 0 && v <= 10) st.kerf = Math.round(v); }
export function ponerAcabado(st, id) { if (ACABADOS.some(a => a[0] === id)) st.acabado = id; }
export function ponerTienda(st, id) { if (TIENDAS.some(t => t.id === id)) st.tienda = id; }

export function progresoDe(st, id = idActual(st)) {
  if (!st.progreso[id]) st.progreso[id] = progresoVacio();
  return st.progreso[id];
}
export function compradoDe(st, tiendaId, id = idActual(st)) {
  const pr = st.progreso[id];
  return (pr && pr.tienda.compra[tiendaId]) || {};
}
/** "Ya lo tengo": se guarda en el proyecto y se refleja en `comprado` (formato v12). */
export function marcarComprado(st, tiendaId, mat, valor) {
  const pr = progresoDe(st);
  pr.tienda.compra[tiendaId] = pr.tienda.compra[tiendaId] || {};
  if (valor) pr.tienda.compra[tiendaId][mat] = true; else delete pr.tienda.compra[tiendaId][mat];
  st.comprado[tiendaId] = { ...pr.tienda.compra[tiendaId] };
}

/** Cortes ya hechos en el mostrador. Valen solo para esta firma de cortes; si el plan cambia, empiezan de cero. */
export function cortesHechos(st, firma, id = idActual(st)) {
  const c = st.progreso[id]?.tienda.cortes;
  return c && c.firma === firma ? c.hechos : {};
}
export function marcarCorte(st, firma, clave, valor, id = idActual(st)) {
  if (typeof clave !== 'string' || !/^[A-Za-z0-9_.#:-]{1,60}$/.test(clave)) return;
  const c = progresoDe(st, id).tienda.cortes;
  if (c.firma !== firma) { c.firma = firma; c.hechos = {}; }
  if (valor) c.hechos[clave] = true; else delete c.hechos[clave];
}

// ---------- Modo taller ----------
export const tallerDe = (st, id = idActual(st)) => progresoDe(st, id).taller;
export function marcarPaso(st, i, valor, id = idActual(st)) {
  if (!Number.isInteger(i) || i < 0 || i > 499) return;
  const t = tallerDe(st, id);
  if (valor) t.pasos[i] = true; else delete t.pasos[i];
}
export function ponerPasoTaller(st, i, id = idActual(st)) {
  if (Number.isInteger(i) && i >= 0 && i <= 500) tallerDe(st, id).paso = i;
}
/** El usuario dice cuántas unidades de la pieza `letra` tiene ya (0 = ninguna). */
export function ponerPiezaTengo(st, letra, n, id = idActual(st)) {
  if (typeof letra !== 'string' || !/^[A-Z]{1,2}$/.test(letra)) return;
  const t = tallerDe(st, id);
  n = Math.max(0, Math.min(500, Math.round(Number(n) || 0)));
  if (n) t.piezas[letra] = n; else delete t.piezas[letra];
}
export function terminarTaller(st, id = idActual(st)) { tallerDe(st, id).fin = true; marcarHito(st, 'montar', id); }
export function ponerNotaTaller(st, texto, id = idActual(st)) {
  const nota = String(texto || '').slice(0, 500);
  const t = tallerDe(st, id);
  if (nota) t.nota = nota; else delete t.nota;
  const g = st.guardados.find(x => x.id === id);
  if (g) { if (nota) g.nota = nota; else delete g.nota; }
}
export function reiniciarTaller(st, id = idActual(st)) {
  const t = tallerDe(st, id);
  t.paso = 0; t.pasos = {}; delete t.fin;
}

// ---------- Etapas ----------
export function marcarHito(st, hito, id = idActual(st)) {
  if (HITOS.some(h => h.id === hito)) progresoDe(st, id).hitos[hito] = true;
}
export function ponerEtapa(st, etapa, id = idActual(st)) {
  if (ETAPAS.includes(etapa)) progresoDe(st, id).etapa = etapa;
}

// ---------- Proyectos ----------
/** Si el mueble en edición no está guardado y ya se trabajó en él (medidas cambiadas, compra o taller empezados),
 * devuelve una copia lista para la papelera (formato de borrar()), para no perderlo al abrir otro. No cambia st. */
export function apartarSinGuardar(st) {
  const pr = st.progreso.ses;
  if (st.abierto || !pr) return null;
  const hizo = pr.hitos.ajustar || Object.keys(pr.tienda.compra).length || Object.keys(pr.taller.pasos).length || pr.taller.paso > 0;
  if (!hizo) return null;
  const ahora = Date.now();
  return { g: { id: nuevoId(st), plantilla: st.plantilla, params: copia(paramsDe(st)), fecha: ahora, total: null, modificado: ahora }, i: st.guardados.length, progreso: copia(pr) };
}

/** Empieza una idea del catálogo como proyecto en edición (sin guardar). */
export function elegirCatalogo(st, id) {
  const c = porId(id);
  if (!c) return false;
  const pl = PLANTILLAS[c.plantilla];
  st.plantilla = c.plantilla;
  if (c.plantilla !== 'medida' || !st.proyectos.medida?.lista?.length)
    st.proyectos[c.plantilla] = { ...copia(pl.defecto), ...copia(c.params), nombre: c.nombre };
  if (c.plantilla === 'diseno') st.proyectos.diseno.dis = limpiarDis(st.proyectos.diseno.dis); // igual que al leerlo de un enlace
  st.proyectos[c.plantilla].catalogo = c.id;
  // Lo que va fuera necesita protección: lasur de entrada (y no arrastrarlo a un mueble de interior)
  if (c.grupo === 'exterior') st.acabado = 'lasur';
  else if (st.acabado === 'lasur') st.acabado = 'no';
  st.abierto = null;
  st.progreso.ses = progresoVacio();
  soltarRetalesSes(st);
  return true;
}
/** Empieza otro mueble sin guardar: lo que sobró del anterior ya vale para él. */
export function soltarRetalesSes(st) { for (const r of st.retales) if (r.de === 'ses') delete r.de; }

function nuevoId(st) {
  let id;
  do { id = 'g' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36); } while (st.guardados.some(g => g.id === id));
  return id;
}
/** Guarda el proyecto actual. Si ya estaba abierto lo actualiza; si no, crea uno. Devuelve el id. */
export function guardarProyecto(st, total, { nombre, nuevo = false } = {}) {
  const p = paramsDe(st);
  if (nombre !== undefined) p.nombre = String(nombre).trim().slice(0, 60) || plantillaDe(st).defecto.nombre;
  const ahora = Date.now();
  const snap = { plantilla: st.plantilla, params: copia(p), fecha: ahora, total: Number.isFinite(total) ? total : null, modificado: ahora };
  const i = nuevo ? -1 : st.guardados.findIndex(g => g.id === st.abierto && g.plantilla === st.plantilla);
  if (i >= 0) { st.guardados[i] = { ...st.guardados[i], ...snap }; return st.guardados[i].id; }
  const id = nuevoId(st);
  st.guardados.push({ id, ...snap });
  const anterior = st.abierto || 'ses';
  if (st.progreso[anterior]) st.progreso[id] = anterior === 'ses' ? st.progreso.ses : copia(st.progreso[anterior]);
  if (anterior === 'ses') { delete st.progreso.ses; for (const r of st.retales) if (r.de === 'ses') r.de = id; }
  st.abierto = id;
  return id;
}
/** Con un proyecto guardado abierto, cada cambio se refleja en su copia guardada. */
export function sincronizarAbierto(st, total) {
  const g = st.guardados.find(x => x.id === st.abierto);
  if (!g) return;
  // Solo cuenta como "modificado" si cambió algo del mueble: abrir un guardado antiguo no le pone la fecha de hoy
  const cambio = g.plantilla !== st.plantilla || JSON.stringify(g.params) !== JSON.stringify(paramsDe(st));
  g.plantilla = st.plantilla; g.params = copia(paramsDe(st));
  if (Number.isFinite(total)) g.total = total;
  if (cambio) g.modificado = Date.now();
}
export function abrirGuardado(st, id) {
  const g = st.guardados.find(x => x.id === id);
  if (!g || !tiene(PLANTILLAS, g.plantilla)) return false;
  st.plantilla = g.plantilla;
  st.proyectos[g.plantilla] = proyectoDe(g.plantilla, g.params);
  st.abierto = g.id;
  return true;
}
/**
 * Con un guardado "abierto" de otro tipo de mueble que el que hay en edición (pasa con datos de la v12),
 * se pone a editar ese guardado: así lo que se ve y se calcula es siempre el proyecto abierto y no se pisa su copia.
 */
export function conciliarAbierto(st) {
  const g = st.guardados.find(x => x.id === st.abierto);
  if (g && g.plantilla !== st.plantilla) return abrirGuardado(st, g.id);
  return false;
}
export function renombrar(st, id, nombre) {
  const g = st.guardados.find(x => x.id === id);
  nombre = String(nombre || '').trim().slice(0, 60);
  if (!g || !nombre) return false;
  g.params.nombre = nombre; g.modificado = Date.now();
  if (st.abierto === id) paramsDe(st).nombre = nombre;
  return true;
}
export function duplicar(st, id) {
  const g = st.guardados.find(x => x.id === id);
  if (!g || st.guardados.length >= 200) return null;
  const nuevo = { ...copia(g), id: nuevoId(st), fecha: Date.now(), modificado: Date.now() };
  nuevo.params.nombre = `${g.params.nombre} (copia)`.slice(0, 60);
  st.guardados.push(nuevo);
  return nuevo.id;
}
/** Borra un guardado y devuelve lo necesario para deshacerlo. */
export function borrar(st, id) {
  const i = st.guardados.findIndex(x => x.id === id);
  if (i < 0) return null;
  const [g] = st.guardados.splice(i, 1);
  const rec = { g, i, progreso: st.progreso[id] ? copia(st.progreso[id]) : null, eraAbierto: st.abierto === id };
  delete st.progreso[id];
  if (st.abierto === id) st.abierto = null;
  return rec;
}
export function deshacerBorrado(st, rec) {
  if (!rec || st.guardados.some(x => x.id === rec.g.id)) return false;
  st.guardados.splice(Math.min(rec.i, st.guardados.length), 0, rec.g);
  if (rec.progreso) st.progreso[rec.g.id] = limpiarProgresoUno(rec.progreso);
  return true;
}

// ---------- Interfaz ----------
export function ponerTema(st, tema) { if (['auto', 'claro', 'oscuro'].includes(tema)) st.ui.tema = tema; }
export function ponerLetraTaller(st, n) { st.ui.letraTaller = Math.max(0, Math.min(2, Math.round(Number(n)) || 0)); }
export function ponerFiltros(st, cambios) {
  const f = st.ui.filtros;
  for (const k of ['grupo', 'dificultad', 'sinExtra', 'barato', 'q']) if (k in cambios) f[k] = cambios[k];
  f.dificultad = Math.round(acota(f.dificultad, 0, 3, 0));
}
export const quitarFiltros = st => { st.ui.filtros = { ...FILTROS_VACIOS }; };
/** Quita un solo filtro (grupo, dificultad, sinExtra, barato o q). */
export const quitarFiltro = (st, clave) => { st.ui.filtros = sinFiltro(st.ui.filtros, clave); };
/** "Tengo" esta herramienta (se recuerda para todos los proyectos). */
export function ponerHerramienta(st, texto, tengo) {
  const k = claveHerramienta(texto);
  if (k.length < 3) return;
  if (tengo) { if (Object.keys(st.ui.herramientas).length < 60) st.ui.herramientas[k] = true; } else delete st.ui.herramientas[k];
}

// ---------- Retomar ----------
/**
 * Dónde retomar el montaje: null si no se ha empezado; si no, { paso (0..n-1), n, hechos, terminado }.
 * Se considera empezado si hay un paso recordado distinto del primero, algún paso hecho o el montaje terminado.
 */
export function retomarTaller(prog, nPasos) {
  const n = Math.max(0, Math.floor(Number(nPasos) || 0));
  if (!n || !prog || typeof prog !== 'object') return null;
  let hechos = 0;
  for (let i = 0; i < n; i++) if (prog.pasos && prog.pasos[i] === true) hechos++;
  const recordado = Math.max(0, Math.min(n - 1, Math.floor(Number(prog.paso) || 0)));
  const fin = prog.fin === true;
  if (!fin && recordado === 0 && hechos === 0) return null;
  return { paso: recordado, n, hechos: hechos, terminado: fin || hechos === n };
}

/** Pasa a «Tus retales» los trozos que sobraron (sin repetir los ya apuntados), marcados con su proyecto
 * para que no se usen en él mismo. Devuelve cuántos añade. */
export function guardarSobrantes(st, lista) {
  let n = 0;
  for (const s of lista) {
    if (st.retales.length >= 50) break;
    if (st.retales.some(r => r.material === s.material && r.largo === s.largo && (r.ancho || 0) === (s.ancho || 0))) continue;
    st.retales.push(limpiarRetal({ material: s.material, largo: s.largo, ancho: s.ancho, cantidad: s.cantidad, de: idActual(st) }));
    n++;
  }
  return n;
}
