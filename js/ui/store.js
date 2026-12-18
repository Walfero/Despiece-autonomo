// Estado único de la app, con suscripción. Cada cambio pasa por cambiar(): recalcula, guarda y avisa a la pantalla.
import { migrar, serializar } from '../estado.js?v=66';
import { calcular, planActual } from '../calculo.js?v=66';
import { sincronizarAbierto, conciliarAbierto } from '../acciones.js?v=66';
import * as almacen from './almacen.js?v=66';
import { toast } from './dom.js?v=66';
import { construirRuta } from '../rutas.js?v=66';
import { hashActual } from '../enlace.js?v=66';

const crudo = almacen.leer();
export const st = migrar(crudo);
conciliarAbierto(st);
/** Cosas que solo viven mientras la página está abierta. */
export const mem = { resaltar: null, tiendaCortes: null, renombrando: null };

export const avisoInicial = almacen.estadoAlmacen.dañado
  ? 'Lo que había guardado en este navegador estaba dañado. Hemos empezado de cero y dejado una copia por si hace falta.'
  : almacen.estadoAlmacen.bloqueado
    ? 'Este navegador no deja guardar datos. Tu trabajo sigue aquí hasta que cierres la página.' : '';

const escuchas = new Set();
export const suscribir = f => { escuchas.add(f); return () => escuchas.delete(f); };
export const calc = () => calcular(st);
export const plan = () => planActual(st);

let avisadoGuardado = false;
export function persistir() {
  if (almacen.escribir(serializar(st, crudo))) { avisadoGuardado = false; return; }
  // Si ya avisamos al arrancar de que no se puede guardar, no se repite el aviso
  if (!avisadoGuardado && !almacen.estadoAlmacen.bloqueado) {
    avisadoGuardado = true;
    toast('No se pudo guardar en este navegador. Tu trabajo sigue aquí hasta que cierres la página.', { ms: 6000 });
  }
}

/**
 * Aplica un cambio al estado. zonas = 'todo' o lista de zonas de la pantalla que hay que repintar.
 * proyecto: true si el cambio afecta al mueble o a su coste (se refleja en el guardado abierto).
 */
/** Solo repinta (datos de la red, cosas de pantalla): no toca el estado ni lo guarda. */
export const repintar = (zonas = 'todo') => { for (const f of escuchas) f(zonas); };

export function cambiar(mutador, { zonas = 'todo', proyecto = false, notificar = true } = {}) {
  const r = mutador(st);
  const c = calcular(st);
  if (!st.tienda || !c.planes.some(p => p.tienda.id === st.tienda)) st.tienda = c.tiendaBarata;
  if (proyecto && st.abierto) sincronizarAbierto(st, planActual(st, c).total);
  persistir();
  if (notificar) for (const f of escuchas) f(zonas);
  return r;
}

/** Enlace a una etapa de un proyecto (sin medidas: al abrirlo se usa lo que hay en el estado). */
export const rutaProyecto = (id, etapa = 'elegir') => construirRuta({ vista: 'proyecto', id, etapa });
/** Ruta que se escribe en la barra de direcciones: el proyecto sin guardar ('ses') lleva sus medidas. */
export const rutaCanonica = (id, etapa = 'elegir') => construirRuta({ vista: 'proyecto', id, etapa, query: id === 'ses' ? hashActual(st) : '' });
