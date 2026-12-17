// Rutas por hash (puro, sin DOM): '#/', '#/catalogo', '#/proyectos', '#/comunidad[/<id>]', '#/p/<id>/<etapa>[?query]',
// '#/tienda/<id>[/compra|mostrador]', '#/taller/<id>[/<paso>]. Los enlaces de la v12 ('#t=...', '#l=...') se detectan aparte.

export const ETAPAS = ['elegir', 'piezas', 'compra', 'cortes', 'montar'];
/** Los seis hitos del progreso. Elegir y Ajustar comparten pantalla (la etapa "elegir"). */
export const HITOS = [
  { id: 'elegir', etapa: 'elegir', nombre: 'Elegir' },
  { id: 'ajustar', etapa: 'elegir', nombre: 'Ajustar' },
  { id: 'piezas', etapa: 'piezas', nombre: 'Piezas' },
  { id: 'compra', etapa: 'compra', nombre: 'Comprar' },
  { id: 'cortes', etapa: 'cortes', nombre: 'Cortar' },
  { id: 'montar', etapa: 'montar', nombre: 'Montar' },
];
export const NOMBRE_ETAPA = { elegir: 'Elegir y ajustar', piezas: 'Piezas', compra: 'Comprar', cortes: 'Cortar', montar: 'Montar' };

export const idValido = id => typeof id === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(id);

const AVISO = 'No encontramos esa página. Te hemos llevado al inicio.';
const inicioConAviso = () => ({ vista: 'inicio', aviso: AVISO });

export function esEnlaceV12(hash) {
  if (typeof hash !== 'string' || !hash.startsWith('#') || hash.startsWith('#/')) return false;
  return /(^|&)(t|l)=/.test(hash.slice(1));
}

export function parseRuta(hash) {
  const h = typeof hash === 'string' ? hash : '';
  if (h === '' || h === '#' || h === '#/') return { vista: 'inicio' };
  if (!h.startsWith('#/')) return esEnlaceV12(h) ? { vista: 'v12', query: h.slice(1) } : inicioConAviso();
  const corte = h.indexOf('?');
  const camino = (corte < 0 ? h : h.slice(0, corte)).slice(2);
  const query = corte < 0 ? '' : h.slice(corte + 1);
  const seg = camino.split('/');
  if (seg.length > 1 && seg[seg.length - 1] === '') seg.pop(); // barra final
  const [v, id, extra, ...resto] = seg;
  if (resto.length) return inicioConAviso();
  if ((v === 'catalogo' || v === 'proyectos') && seg.length === 1) return { vista: v };
  if (v === 'subir' && seg.length === 1) return { vista: 'subir', query };
  if (v === 'legal' && seg.length === 1) return { vista: 'legal' };
  if (v === 'disenar' && seg.length === 1) return { vista: 'disenar', nuevo: /(^|&)nuevo=1/.test(query) };
  if (v === 'perfil' && idValido(id) && extra === undefined) return { vista: 'perfil', id };
  if (v === 'comunidad') {
    if (seg.length === 1) return { vista: 'comunidad' };
    if (idValido(id) && extra === undefined) return { vista: 'comunidad', id };
  }
  if (v === 'p' && idValido(id)) {
    const etapa = extra === undefined ? 'elegir' : extra;
    return ETAPAS.includes(etapa) ? { vista: 'proyecto', id, etapa, query } : inicioConAviso();
  }
  if (v === 'tienda' && idValido(id)) {
    const pestana = extra === undefined ? 'compra' : extra;
    return pestana === 'compra' || pestana === 'mostrador' ? { vista: 'tienda', id, pestana } : inicioConAviso();
  }
  if (v === 'taller' && idValido(id)) {
    if (extra !== undefined && !/^\d{1,3}$/.test(extra)) return inicioConAviso();
    return { vista: 'taller', id, paso: extra === undefined ? null : Number(extra) };
  }
  return inicioConAviso();
}

export function construirRuta(r) {
  if (!r) return '#/';
  switch (r.vista) {
    case 'catalogo': return '#/catalogo';
    case 'proyectos': return '#/proyectos';
    case 'subir': return '#/subir';
    case 'legal': return '#/legal';
    case 'disenar': return '#/disenar';
    case 'perfil': return idValido(r.id) ? `#/perfil/${r.id}` : '#/comunidad';
    case 'comunidad': return r.id && idValido(r.id) ? `#/comunidad/${r.id}` : '#/comunidad';
    case 'proyecto':
      if (!idValido(r.id)) return '#/';
      return `#/p/${r.id}/${ETAPAS.includes(r.etapa) ? r.etapa : 'elegir'}${r.query ? '?' + r.query : ''}`;
    case 'tienda':
      if (!idValido(r.id)) return '#/';
      return `#/tienda/${r.id}/${r.pestana === 'mostrador' ? 'mostrador' : 'compra'}`;
    case 'taller':
      if (!idValido(r.id)) return '#/';
      return `#/taller/${r.id}${Number.isInteger(r.paso) && r.paso >= 0 ? '/' + r.paso : ''}`;
    default: return '#/';
  }
}
