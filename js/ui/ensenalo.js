// Cerrar el ciclo: quien termina un mueble lo enseña («Lo he hecho» con foto) y eso anima a otros a hacerlo.
import { html } from './dom.js?v=92';
import { boton } from './componentes.js?v=92';

/** El proyecto de la comunidad que se copió por última vez, si es de la misma plantilla y de los últimos 90 días. */
export function copiadoDe(plantilla) {
  try {
    const c = JSON.parse(localStorage.getItem('despiece:copiado'));
    return c && /^[0-9a-f-]{36}$/.test(c.id) && c.plantilla === plantilla && Date.now() - c.t < 90 * 864e5 ? c : null;
  } catch { return null; }
}

export function ensenaloHtml(plantilla) {
  const c = copiadoDe(plantilla);
  return html`<section class="c-ensenalo" aria-labelledby="h-ensenalo"><h2 id="h-ensenalo" class="c-bloque__titulo">¿Te ha quedado bien? Enséñalo</h2>
    <p class="c-nota">${c ? html`Sube una foto a «${c.titulo}» con «Lo he hecho». Quien lo subió lo verá y animarás a otros a hacerlo.` : 'Súbelo con una foto: tu mueble puede ser el que otro aficionado copie mañana.'}</p>
    <div class="c-botones">${c ? boton({ texto: 'Subir mi foto «Lo he hecho»', tipo: 'primario', href: `#/comunidad/${c.id}?hecho=1`, icono: 'camara' }) : ''}
      ${boton({ texto: c ? 'Publicarlo como proyecto mío' : 'Subir mi proyecto', tipo: c ? 'texto' : 'primario', href: '#/subir?desde=actual', icono: c ? '' : 'camara' })}</div></section>`;
}
