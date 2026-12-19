// Privacidad (RGPD), cookies y condiciones de uso, en una sola pantalla. También «Borrar mi cuenta».
import { html, toast } from '../dom.js?v=93';
import { icono, boton } from '../componentes.js?v=93';
import { repintar } from '../store.js?v=93';
import { ir } from '../nav.js?v=93';
import { sesion, borrarMiCuenta } from '../../comunidad.js?v=93';

/** Quién responde de los datos. Mientras esté vacío se dice que está pendiente. */
/** PROVISIONAL: datos inventados hasta el lanzamiento; sustituir por los reales antes de abrir al público. */
export const RESPONSABLE = { nombre: 'Despiece (versión de prueba)', correo: 'contacto@despiece.example', provisional: true };
export const ACTUALIZADO = '16 de diciembre de 2026';

const quien = () => (RESPONSABLE.nombre ? RESPONSABLE.nombre : 'el titular de Despiece (datos pendientes de publicar)');
const contacto = () => (RESPONSABLE.correo
  ? html`escribe a <a class="c-enlace" href="mailto:${RESPONSABLE.correo}">${RESPONSABLE.correo}</a>`
  : 'usa el botón «Borrar mi cuenta» de esta página (el correo de contacto se publicará en breve)');

let confirmando = false, borrando = false;
function cuentaHtml() {
  if (!sesion()) return html`<p class="c-nota">Si tienes cuenta, entra con tu correo y aquí podrás borrarla.</p>`;
  if (!confirmando) return boton({ texto: 'Borrar mi cuenta y mis datos', tipo: 'secundario', accion: 'legal-borrar', icono: 'papelera', foco: 'legal-borrar' });
  return html`<div class="c-aviso-borrar" role="alert"><p><b>Se borrará todo lo que has publicado</b>: proyectos, fotos, comentarios, me gusta, seguidores y tu perfil. No se puede deshacer. Lo que tienes guardado en el móvil se queda.</p>
    <div class="c-botones">${boton({ texto: borrando ? 'Borrando…' : 'Sí, borrar todo', tipo: 'primario', accion: 'legal-borrar-si', foco: 'legal-borrar-si', deshabilitado: borrando })}${boton({ texto: 'Cancelar', tipo: 'texto', accion: 'legal-cancelar' })}</div></div>`;
}

const pintar = () => html`<div class="p-legal">
  <h1 class="c-titulo-pantalla">Privacidad y condiciones</h1>
  <p class="c-nota">Actualizado el ${ACTUALIZADO}. Lo contamos claro y corto.</p>
  <nav aria-label="En esta página"><ul class="c-indice"><li><a class="c-enlace" href="#privacidad" data-ancla>Privacidad</a></li><li><a class="c-enlace" href="#cookies" data-ancla>Cookies</a></li><li><a class="c-enlace" href="#condiciones" data-ancla>Condiciones de uso</a></li><li><a class="c-enlace" href="#cuenta" data-ancla>Borrar mi cuenta</a></li></ul></nav>

  <h2 id="privacidad">Privacidad</h2>
  <h3>Quién trata tus datos</h3>
  <p>El responsable es ${quien()}. Para cualquier duda o para ejercer tus derechos, ${contacto()}.</p>
  ${RESPONSABLE.provisional ? html`<p class="c-nota">Despiece está en pruebas: estos datos de contacto son provisionales y se cambiarán por los definitivos antes del lanzamiento. Mientras tanto puedes borrar tu cuenta tú mismo desde esta página.</p>` : ''}
  <h3>Qué datos y para qué</h3>
  <ul>
    <li><b>Sin cuenta</b> no nos llega nada tuyo: tus proyectos, medidas, precios y retales se guardan solo en tu móvil. Solo si corriges un precio de la lista de la compra nos llega, sin tu nombre ni nada que te identifique, qué producto, en qué tienda y el precio nuevo, para actualizar los precios de todos.</li>
    <li><b>Con cuenta</b> guardamos tu correo (solo para mandarte el enlace de entrada; no se muestra a nadie), tu nombre público y lo que cuentas de ti, y lo que publicas: proyectos, fotos, comentarios, me gusta, a quién sigues y las denuncias que haces.</li>
  </ul>
  <p>Los usamos para que funcione la comunidad (es el servicio que pides al registrarte, art. 6.1.b del RGPD) y para moderarla y evitar abusos (interés legítimo, art. 6.1.f). No vendemos datos, no hay publicidad ni seguimiento.</p>
  <h3>Quién más los ve</h3>
  <p>Lo que publicas lo ve cualquiera. Los datos se guardan en Supabase, que nos da la base de datos y actúa como encargado del tratamiento. La web se sirve desde GitHub Pages, que como cualquier servidor ve la dirección IP de quien la visita. Los enlaces a tiendas solo abren su web: no les mandamos nada.</p>
  <h3>Cuánto tiempo</h3>
  <p>Mientras tengas cuenta. Si la borras, se borra todo lo publicado. Las denuncias se guardan lo justo para revisarlas.</p>
  <h3>Tus derechos</h3>
  <p>Puedes ver, corregir y borrar tus datos desde la app (tu perfil y «Borrar mi cuenta»), y también pedir una copia, limitar el tratamiento u oponerte a él. Si crees que no lo hacemos bien, puedes reclamar ante la Agencia Española de Protección de Datos (<a class="c-enlace" href="https://www.aepd.es" rel="noopener" target="_blank">aepd.es</a>).</p>

  <h2 id="cookies">Cookies</h2>
  <p>No usamos cookies ni publicidad. Para saber qué partes de la app se usan, contamos cuántas veces se abre cada paso (por ejemplo «compra» o «montar»), sin guardar nada en tu móvil ni nada que te distinga de otra persona; si tu navegador pide «No rastrear», ni eso. La app guarda en tu móvil (almacenamiento local del navegador) tus proyectos, tus preferencias y, si entras, tu sesión. Es lo imprescindible para que funcione, por eso no te pedimos permiso con un aviso (art. 22.2 de la LSSI). Lo puedes borrar cuando quieras desde los ajustes del navegador.</p>

  <h2 id="condiciones">Condiciones de uso</h2>
  <ul>
    <li><b>Edad</b>: para tener cuenta hay que tener al menos 14 años.</li>
    <li><b>Lo que subes es tuyo</b>. Al publicarlo nos dejas mostrarlo en Despiece y que otros lo copien para hacerse el mueble. Sube solo fotos y diseños tuyos o que puedas compartir.</li>
    <li><b>Respeto</b>: nada de spam, insultos, acoso, contenido sexual o violento, ni nada ilegal o peligroso. Cualquiera puede denunciar; con tres denuncias se oculta mientras se revisa, y podemos quitar contenido o cuentas que no cumplan.</li>
    <li><b>Bloquear</b>: si no quieres ver a alguien, bloquéalo desde su perfil. Se guarda en tu móvil.</li>
    <li><b>Medidas y precios orientativos</b>: los despieces, planos y precios son una ayuda, no un proyecto técnico. Los precios pueden haber cambiado: compruébalos en la tienda. Despiece no tiene relación con Leroy Merlin, Obramat ni Brico Depôt.</li>
    <li><b>Seguridad</b>: trabaja con protección y con herramientas en buen estado, y comprueba que el mueble aguanta el uso que le vas a dar. Lo que construyas es responsabilidad tuya.</li>
    <li>El servicio es gratuito y puede cambiar o parar. Si cambian estas condiciones lo diremos aquí.</li>
  </ul>

  <h2 id="cuenta">Borrar mi cuenta</h2>
  <div data-zona="cuenta">${cuentaHtml()}</div>
</div>`;

export default {
  titulo: () => 'Privacidad y condiciones',
  cabecera: () => html`<div class="c-cabecera__fila"><a class="c-cabecera__atras" href="#/perfil/yo" aria-label="Volver al perfil">${icono('atras')}</a><span class="c-cabecera__titulo">Privacidad y condiciones</span></div>`,
  pintar,
  zonas: { cuenta: cuentaHtml },
  montar: raiz => {
    raiz.querySelectorAll('[data-ancla]').forEach(a => {
      if (a.dataset.listo) return;
      a.dataset.listo = '1';
      a.addEventListener('click', e => { e.preventDefault(); raiz.querySelector(a.getAttribute('href'))?.scrollIntoView({ behavior: 'smooth' }); });
    });
  },
  desmontar: () => { confirmando = false; },
  acciones: {
    'legal-borrar': () => { confirmando = true; repintar(['cuenta']); },
    'legal-cancelar': () => { confirmando = false; repintar(['cuenta']); },
    'legal-borrar-si': async () => {
      if (borrando) return;
      borrando = true; repintar(['cuenta']);
      try {
        await borrarMiCuenta();
        confirmando = false; borrando = false;
        (await import('./comunidad.js?v=93')).hayNuevo();
        toast('Cuenta borrada. Lo que tenías en el móvil sigue aquí.');
        ir('#/');
        return;
      } catch (e) { toast(/error 404/.test(e.message) ? 'Borrar la cuenta aún no está activado en el servidor.' : e.message); }
      borrando = false; repintar(['cuenta']);
    },
  },
};
