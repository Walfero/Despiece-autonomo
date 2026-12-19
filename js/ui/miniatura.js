import { html, crudo, poner } from './dom.js?v=93';
import { vista3D } from '../dibujo.js?v=93';
import { miniaturas } from '../miniaturas.js?v=93';
import { geometriaMini, huella } from '../huella.js?v=93';

// Las fotos originales se eligen en comunidad.js antes de llamar a esta función.
export function miniatura(d, nombre = '') {
  const cajas = geometriaMini(d);
  return html`<mini-mueble
    data-modelo="${JSON.stringify(cajas)}"
    ${nombre ? html`role="img" aria-label="${nombre}"` : crudo('aria-hidden="true"')}
  ></mini-mueble>`;
}

const recientes = new Map();
let cola = Promise.resolve(),
  motor,
  fin;
function personalizada(el, cajas, k) {
  // Procesar en serie solo los diseños visibles. Liberar el contexto tras la tanda.
  cola = cola.then(async () => {
    if (!el.isConnected) return;
    try {
      if (!recientes.has(k)) {
        await new Promise((resolve) => requestAnimationFrame(resolve));
        if (!el.isConnected) return;
        const { estudio } = await import('./escena.js?v=93');
        if (!el.isConnected) return;
        clearTimeout(fin);
        motor ??= estudio(512);
        fin = setTimeout(() => {
          motor?.cerrar();
          motor = null;
        }, 3000);
        const foto = motor.foto(cajas);
        recientes.set(k, foto);
        if (recientes.size > 40) recientes.delete(recientes.keys().next().value);
      }
      el.src = recientes.get(k);
    } catch {
      const padre = el.parentElement;
      if (padre) poner(padre, crudo(vista3D(cajas, { decorativo: true })));
    }
  });
}

if (typeof customElements !== 'undefined' && !customElements.get('mini-mueble')) {
  const visibles =
    typeof IntersectionObserver === 'undefined'
      ? null
      : new IntersectionObserver(
          (entries) => {
            for (const { target, isIntersecting } of entries)
              if (isIntersecting && target.isConnected) {
                visibles.unobserve(target);
                target.cargar();
              }
          },
          { rootMargin: '240px' },
        );
  customElements.define(
    'mini-mueble',
    class extends HTMLElement {
      static observedAttributes = ['data-modelo'];
      connectedCallback() {
        if (visibles) visibles.observe(this);
        else this.cargar();
      }
      disconnectedCallback() {
        visibles?.unobserve(this);
      }
      attributeChangedCallback(_, previo, nuevo) {
        if (this.isConnected && nuevo !== previo) {
          this.replaceChildren();
          this.connectedCallback();
        }
      }
      cargar() {
        if (this.firstChild) return;
        const cajas = JSON.parse(this.dataset.modelo),
          k = huella(cajas);
        const img = new Image();
        img.alt = '';
        img.decoding = 'async';
        this.append(img);
        if (!miniaturas.has(k)) return personalizada(img, cajas, k);
        img.addEventListener('error', () => personalizada(img, cajas, k), { once: true });
        img.src = 'miniaturas/' + k + '.webp';
      }
    },
  );
}
