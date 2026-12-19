// Insignias del perfil: se calculan con lo que ya está publicado, sin tablas nuevas.
import { retoDeLaSemana } from './retos.js?v=90';

export const INSIGNIAS = [
  { id: 'primero', nombre: 'Primer proyecto', icono: 'estrella', pista: 'Sube tu primer proyecto', ok: d => d.proyectos >= 1 },
  { id: 'hecho', nombre: 'Manos a la obra', icono: 'check', pista: 'Comenta «Lo he hecho» en un proyecto que hayas construido', ok: d => d.hechos >= 1 },
  { id: 'reto', nombre: 'Retador', icono: 'estrella', pista: 'Publica algo que cumpla el reto de la semana', ok: d => d.retos >= 1 },
  { id: 'ganador', nombre: 'Ganador de reto', icono: 'estrella', pista: 'Gana un reto semanal: el proyecto más gustado de la semana', ok: d => d.ganados >= 1 },
  { id: 'copiado', nombre: 'Le copian', icono: 'copiar', pista: 'Que alguien haga uno de tus proyectos', ok: d => d.copias >= 1 },
  { id: 'gustos10', nombre: '10 me gusta', icono: 'corazon', pista: 'Suma 10 me gusta entre tus proyectos', ok: d => d.gustos >= 10 },
  { id: 'taller5', nombre: 'Taller en marcha', icono: 'estrella', pista: 'Sube 5 proyectos', ok: d => d.proyectos >= 5 },
  { id: 'seguido', nombre: '10 seguidores', icono: 'mas', pista: 'Que te sigan 10 personas', ok: d => d.seguidores >= 10 },
];

/** Datos del perfil → { datos, ganadas, siguientes } (siguientes: las 2 primeras que faltan, en orden). */
export function insignias({ lista = [], hechos = 0, seguidores = 0, ganados = 0 } = {}) {
  const propios = lista.filter(p => !p.ejemplo);
  const datos = {
    proyectos: propios.length, hechos, seguidores, ganados,
    gustos: propios.reduce((t, p) => t + (p.me_gusta || 0), 0), copias: propios.reduce((t, p) => t + (p.copias || 0), 0),
    retos: propios.filter(p => p.creado && retoDeLaSemana(p.creado).cumple(p)).length,
  };
  return { datos, ganadas: INSIGNIAS.filter(i => i.ok(datos)), siguientes: INSIGNIAS.filter(i => !i.ok(datos)).slice(0, 2) };
}

// Las insignias que ya enseñamos como aviso en este móvil
const CLAVE = 'despiece:insignias-vistas';
/** Insignias ganadas que aún no se habían avisado; las deja apuntadas como vistas. */
export function insigniasNuevas(ganadas) {
  let vistas = [];
  try { const l = JSON.parse(localStorage.getItem(CLAVE)); if (Array.isArray(l)) vistas = l; } catch { /* sin almacén */ }
  const nuevas = ganadas.filter(i => !vistas.includes(i.id));
  if (nuevas.length) try { localStorage.setItem(CLAVE, JSON.stringify([...vistas, ...nuevas.map(i => i.id)])); } catch { /* sin almacén */ }
  return nuevas;
}
