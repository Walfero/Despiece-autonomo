import { html, crudo, poner } from './dom.js?v=88';
import { abrirHoja } from './nav.js?v=88';
import { vista3D } from '../dibujo.js?v=88';
import { modeloVisor } from '../montaje.js?v=88';
import { icono } from './componentes.js?v=88';

export function botonVisor(id = '') {
  return html`<button
    type="button"
    class="v3-abrir"
    data-accion="abrir-visor"
    data-id="${id}"
    aria-haspopup="dialog"
  >
    ${icono('cubo')} Ver en 3D
  </button>`;
}

export function abrirVisor(diseno, nombre, modoInicial = 'acabado') {
  if (!diseno?.cajas?.length) return;
  const { pasos } = diseno,
    { cajas, fases } = modeloVisor(diseno);
  if (!fases.length) modoInicial = 'acabado';
  const tecla = (k, t, aria) => html`<button type="button" data-v3="${k}" aria-label="${aria || t}">${t}</button>`;
  let motor,
    cerrado = false,
    modo = modoInicial,
    paso = 0,
    giro = 0,
    escala = 1;
  abrirHoja({
    titulo: nombre,
    ancha: true,
    alCerrar() {
      cerrado = true;
      motor?.cerrar();
    },
    cuerpo: html`<div class="v3">
      <div class="v3-modos" role="group" aria-label="Vista del mueble">
        ${tecla('acabado', 'Acabado')}${tecla('medidas', 'Medidas')}${fases.length
          ? tecla('montaje', 'Montaje')
          : ''}
      </div>
      <div class="v3-estudio">
        <canvas aria-label="Modelo tridimensional del mueble" role="img"></canvas>
        <div class="v3-plano"></div>
        <div class="v3-herr" role="group" aria-label="Cámara">
          ${tecla('izq', '↶', 'Girar a la izquierda')}${tecla('der', '↷', 'Girar a la derecha')}
          ${tecla('inicio', 'Centrar')}${tecla('menos', '−', 'Alejar')}${tecla('mas', '+', 'Acercar')}
        </div>
      </div>
      <label class="v3-separar" hidden>Separar piezas<input type="range" min="0" max="100" value="0" /></label>
      <p class="v3-ayuda" role="status">Cargando vista 3D…</p>
      <section class="v3-pasos" hidden>
        <div>
          ${tecla('antes', '‹', 'Paso anterior')}<strong aria-live="polite"></strong>${tecla(
            'despues',
            '›',
            'Paso siguiente',
          )}
        </div>
        <p aria-live="polite"></p>
      </section>
    </div>`,
  });
  const raiz = document.querySelector('#hoja .v3');
  if (!raiz) return;
  const q = (s) => raiz.querySelector(s),
    btn = (k) => q('[data-v3="' + k + '"]');
  const canvas = q('canvas'),
    plano = q('.v3-plano'),
    ayuda = q('.v3-ayuda');
  const reducido = matchMedia('(prefers-reduced-motion: reduce)');
  let cargando = true;
  function dibujar(animar = false) {
    const montaje = modo === 'montaje',
      medidas = modo === 'medidas',
      svg = medidas || !motor;
    const fase = montaje ? fases[paso] : null;
    for (const b of raiz.querySelectorAll('.v3-modos button'))
      b.setAttribute('aria-pressed', String(modo === b.dataset.v3));
    q('.v3-pasos').hidden = !montaje;
    q('.v3-separar').hidden = montaje || svg || cajas.length < 2;
    if (fase) {
      btn('antes').disabled = !paso;
      btn('despues').disabled = paso === fases.length - 1;
      q('.v3-pasos strong').textContent = 'Paso ' + (paso + 1) + ' de ' + fases.length;
      q('.v3-pasos p').textContent = pasos[paso];
    }
    canvas.style.visibility = svg ? 'hidden' : 'visible';
    plano.hidden = !svg;
    if (svg) {
      const visibles = fase ? cajas.filter((c) => fase.visibles.includes(c.id)) : diseno.cajas;
      const foco = fase ? [...fase.nuevas, ...fase.foco] : [];
      poner(
        plano,
        visibles.length
          ? crudo(vista3D(visibles, { giro, cotas: medidas, etiqueta: nombre, resaltar: foco }))
          : html`<p>Preparación del montaje</p>`,
      );
      const dibujo = q('.vista3d');
      if (dibujo) dibujo.style.transform = 'scale(' + escala + ')';
    }
    if (motor && !svg) {
      motor.fase(fase, animar && !reducido.matches);
      if (!montaje) motor.separar(Number(q('input').value) / 100);
    }
    ayuda.textContent = medidas
      ? 'Medidas exteriores en centímetros. Usa las flechas para girar.'
      : cargando
        ? 'Cargando vista 3D…'
        : !motor
          ? 'Vista ligera · Usa los botones para girar y ampliar.'
          : montaje
            ? fase.nuevas.length || fase.foco.length
              ? 'En ámbar, las piezas de este paso.'
              : 'Sigue las indicaciones de este paso.'
            : 'Arrastra para girar. Amplía con dos dedos o con la rueda del ratón.';
  }
  q('input').addEventListener('input', (ev) => motor?.separar(Number(ev.target.value) / 100));
  raiz.addEventListener('click', (ev) => {
    const k = ev.target.closest('[data-v3]')?.dataset.v3;
    if (!k) return;
    if (['acabado', 'medidas', 'montaje'].includes(k)) {
      modo = k;
      escala = 1;
      motor?.inicio();
      dibujar(true);
      return;
    }
    if (k === 'antes' || k === 'despues') {
      paso = Math.max(0, Math.min(fases.length - 1, paso + (k === 'antes' ? -1 : 1)));
      dibujar(true);
      return;
    }
    const svg = modo === 'medidas' || !motor;
    if (k === 'inicio') {
      giro = 0;
      escala = 1;
      if (modo === 'acabado') {
        q('input').value = 0;
        motor?.separar(0);
      }
      motor?.inicio();
    } else if (k === 'izq' || k === 'der') {
      const a = ((k === 'der' ? 1 : -1) * Math.PI) / 6;
      if (svg) giro += a;
      else motor.girar(a);
    } else {
      const kZoom = k === 'mas' ? 1.2 : 1 / 1.2;
      if (svg) escala = Math.min(3, Math.max(0.5, escala * kZoom));
      else motor.zoom(1 / kZoom);
    }
    if (svg) dibujar();
  });
  function ligero() {
    if (cerrado) return;
    motor?.cerrar();
    motor = null;
    cargando = false;
    dibujar();
  }
  canvas.addEventListener('webglcontextlost', ligero, { once: true });
  dibujar();
  import('./escena.js?v=88')
    .then(({ escena }) => {
      if (cerrado) return;
      motor = escena(canvas, cajas);
      cargando = false;
      dibujar(true);
    })
    .catch(ligero);
}
