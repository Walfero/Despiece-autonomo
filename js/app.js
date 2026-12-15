import { banco, BANCO_DEFECTO, PARAMS_BANCO, MATERIALES } from './model.js';
import { planTodas, mejorMezcla, euros } from './plan.js';
import { TIENDAS, FECHA_PRECIOS, enlaceBusqueda } from './precios.js';
import { vista3D, dibujoTablero, dibujoListon, colorPieza } from './dibujo.js';

const CLAVE = 'despiece:v1';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const mm = n => `${Math.round(n)}`;
const fmtNum = n => n.toLocaleString('es-ES');

// ---------- Estado ----------
const estado = cargar();
function cargar() {
  let s = {};
  try { s = JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch { /* nada */ }
  const st = {
    params: { ...BANCO_DEFECTO, ...(s.params || {}) },
    tienda: s.tienda || null,
    precios: s.precios || {},
    comprado: s.comprado || {},
    kerf: s.kerf ?? 4,
    tab: 'diseno',
  };
  // Un enlace compartido manda sobre lo guardado
  const h = new URLSearchParams(location.hash.slice(1));
  if (h.has('l')) {
    const num = k => Number(h.get(k));
    for (const [k, q] of [['largo', 'l'], ['fondo', 'f'], ['alto', 'a'], ['vuelo', 'v'], ['alturaRueda', 'r']])
      if (h.has(q) && Number.isFinite(num(q))) st.params[k] = num(q);
    for (const [k, q] of [['ruedas', 'ru'], ['balda', 'b'], ['centrales', 'c']])
      if (h.has(q)) st.params[k] = h.get(q) === '1';
  }
  return st;
}
function guardar() {
  const { params, tienda, precios, comprado, kerf } = estado;
  try { localStorage.setItem(CLAVE, JSON.stringify({ params, tienda, precios, comprado, kerf })); } catch { /* modo privado */ }
}
function enlaceCompartir() {
  const p = estado.params;
  const h = new URLSearchParams({ l: p.largo, f: p.fondo, a: p.alto, v: p.vuelo, r: p.alturaRueda,
    ru: p.ruedas ? 1 : 0, b: p.balda ? 1 : 0, c: p.centrales ? 1 : 0 });
  return `${location.origin}${location.pathname}#${h}`;
}

// ---------- Cálculo ----------
let diseno, planes, resaltar = null;
function calcular() {
  diseno = banco(estado.params);
  planes = planTodas(diseno, { kerf: estado.kerf, precios: estado.precios });
  if (!estado.tienda || !planes.some(p => p.tienda.id === estado.tienda)) {
    estado.tienda = [...planes].sort((a, b) => a.total - b.total)[0].tienda.id;
  }
}
const planActual = () => planes.find(p => p.tienda.id === estado.tienda);

// ---------- Pintado ----------
function pintarTodo() {
  calcular();
  pintarDiseno();
  pintarDespiece();
  pintarCortes();
  pintarCompra();
  $('#total-tab').textContent = euros(planActual().total).replace(/,\d\d\s/, ' ');
}

function pintarVista() {
  $('#vista').innerHTML = vista3D(diseno.cajas, { resaltar }) +
    (resaltar ? `<button type="button" class="btn-sec quitar-resalte">Ver todo</button>` : '');
}

function pintarDiseno() {
  pintarVista();
  $('#avisos').innerHTML = diseno.avisos.map(a => `<div class="aviso">${esc(a)}</div>`).join('');
  const p = estado.params;
  const f = $('#form-params');
  if (!f.dataset.hecho) {
    f.innerHTML = PARAMS_BANCO.map(d => {
      if (d.tipo === 'bool') return `<label class="campo interruptor" data-k="${d.k}">
        <span>${esc(d.label)}</span><input type="checkbox" name="${d.k}" role="switch"></label>`;
      return `<label class="campo" data-k="${d.k}"><span>${esc(d.label)}</span>
        <span class="entrada"><button type="button" class="menos" aria-label="Menos">−</button>
        <input name="${d.k}" type="number" inputmode="decimal" min="${d.min}" max="${d.max}" step="${d.paso}">
        <span class="unidad">${d.unidad}</span><button type="button" class="mas" aria-label="Más">+</button></span>
        ${d.ayuda ? `<small>${esc(d.ayuda)}</small>` : ''}</label>`;
    }).join('') + `<button type="button" class="btn-sec" id="restablecer">Volver a las medidas del ejemplo</button>`;
    f.dataset.hecho = '1';
  }
  for (const d of PARAMS_BANCO) {
    const el = f.elements[d.k];
    if (d.tipo === 'bool') el.checked = !!p[d.k];
    else if (document.activeElement !== el) el.value = d.unidad === 'cm' ? p[d.k] / 10 : p[d.k];
    const lab = f.querySelector(`[data-k="${d.k}"]`);
    lab.hidden = d.si ? !p[d.si] : false;
  }
  const m = diseno.medidas;
  const pl = planActual();
  $('#resumen-diseno').innerHTML = `
    <div class="cifras">
      <div><b>${fmtNum(m.L / 10)}×${fmtNum(m.A / 10)}</b><span>cm de tablero</span></div>
      <div><b>${fmtNum(m.alto / 10)}</b><span>cm de alto</span></div>
      <div><b>${diseno.piezas.reduce((s, x) => s + x.cantidad, 0)}</b><span>piezas</span></div>
      <div><b>${euros(pl.total)}</b><span>en ${esc(pl.tienda.nombre)}</span></div>
    </div>
    <button type="button" class="btn" data-ir="compra">Ver la lista de la compra</button>`;
}

function pintarDespiece() {
  const porMat = {};
  for (const pz of diseno.piezas) (porMat[pz.material] ||= []).push(pz);
  $('#lista-piezas').innerHTML = Object.entries(porMat).map(([mat, piezas]) => `
    <h2>${esc(MATERIALES[mat].nombre)}</h2>
    <div class="tarjeta lista">${piezas.map(pz => `
      <button type="button" class="pieza" data-pieza="${pz.id}" aria-pressed="${resaltar === pz.id}">
        <span class="letra" style="background:${colorPieza(pz.id)}">${pz.id}</span>
        <span class="info"><b>${esc(pz.nombre)} <span class="cant">×${pz.cantidad}</span></b>
          <span class="medida">${pz.ancho ? `${mm(pz.largo)} × ${mm(pz.ancho)} mm` : `${mm(pz.largo)} mm de largo`}</span>
          <small>${esc(pz.nota)}</small></span>
      </button>`).join('')}
    </div>`).join('');
  $('#lista-herrajes').innerHTML = diseno.herrajes.map(h =>
    `<div class="fila"><span>${esc(h.nombre)}</span><b>${h.cantidad}</b></div>`).join('');

  const p = estado.params;
  const pasos = [
    'Lija las aristas de las patas y travesaños si no vienen cepillados.',
    `Monta los dos laterales cortos: atornilla los travesaños cortos (C) por fuera de cada par de patas (A), uno arriba enrasado con la parte de arriba de la pata${p.balda ? ' y otro abajo enrasado con el pie' : ''}. Cola + 2 tornillos de 6×80 por unión, con agujero guía.`,
    `Une los dos laterales con los travesaños largos (B), también por fuera, ${p.balda ? 'arriba y abajo' : 'arriba'}. Comprueba la escuadra midiendo las dos diagonales: deben ser iguales.`,
    diseno.piezas.find(x => x.id === 'C').cantidad > (p.balda ? 4 : 2)
      ? 'Coloca los travesaños cortos de refuerzo (C) en el centro, entre los largos, atornillando a través de los largos.' : null,
    p.ruedas ? 'Da la vuelta al banco y atornilla las ruedas en las esquinas: la pletina apoya en la pata y en los dos travesaños. Tornillos de 5×40.' : null,
    p.balda ? 'Pon el banco de pie y apoya la balda (E) sobre los travesaños largos de abajo, entre las patas. Fíjala con unos tornillos de 4×40.' : null,
    `Coloca el tablero (D) centrado, con ${p.vuelo} mm de vuelo por cada lado, y atorníllalo al bastidor cada 20 cm con tornillos de 4×40 avellanados.`,
  ].filter(Boolean);
  $('#pasos').innerHTML = pasos.map(t => `<li>${esc(t)}</li>`).join('');
}

function chips(contenedor, onSel) {
  $(contenedor).innerHTML = planes.map(p => `
    <button type="button" role="radio" aria-checked="${p.tienda.id === estado.tienda}" data-tienda="${p.tienda.id}">
      <span class="punto" style="background:${p.tienda.color}"></span>${esc(p.tienda.nombre)}</button>`).join('');
}

function textoCortes(pl) {
  const out = [`${estado.params.nombre} · cortes para ${pl.tienda.nombre}`, ''];
  for (const m of pl.materiales) {
    if (m.tipo === 'tablero') {
      m.tableros.forEach((t, i) => {
        out.push(`${m.prod.nombre} — tablero ${i + 1} de ${m.tableros.length}`);
        out.push(`Piezas: ${t.placements.map(p => `${p.label} ${p.rotated ? p.h : p.w}×${p.rotated ? p.w : p.h}`).join(', ')}`);
        t.cuts.forEach((c, j) => out.push(`  ${j + 1}. ${frase(c)}`));
        out.push('');
      });
    } else {
      out.push(`${m.prod.nombre} — ${m.barras.length} listones`);
      m.barras.forEach((b, i) => out.push(`  Listón ${i + 1}: ${b.cuts.map(c => `${c.label} ${c.len}`).join(' · ')} (sobran ${b.waste} mm)`));
      out.push('');
    }
  }
  out.push('Medidas en mm.');
  return out.join('\n');
}
const frase = c => c.axis === 'x'
  ? `Trozo de ${c.piece.w}×${c.piece.h}: corte transversal a ${c.offset} mm`
  : `Trozo de ${c.piece.w}×${c.piece.h}: corte longitudinal a ${c.offset} mm`;

function pintarCortes() {
  chips('#chips-cortes');
  const pl = planActual();
  $('#kerf').value = estado.kerf;
  const bloques = pl.materiales.map(m => {
    if (m.tipo === 'tablero') {
      return `<div class="tarjeta"><h2>${esc(m.info.nombre)}</h2>
        <p class="nota">${esc(m.prod.nombre)} · ${m.sheet.w}×${m.sheet.h} mm · ${m.tableros.length} ${m.tableros.length === 1 ? 'tablero' : 'tableros'}</p>
        ${m.tableros.map((t, i) => {
          const apr = Math.round(100 * t.usedArea / (m.sheet.w * m.sheet.h));
          return `<figure>${dibujoTablero(m.sheet, t.placements)}
          <figcaption>Tablero ${i + 1}: se aprovecha el ${apr} %. ${apr < 60 ? 'El sobrante es grande: guárdalo para otro proyecto o pide que te lo corten en trozos manejables.' : ''}</figcaption></figure>
          <details class="cortes"><summary>Orden de cortes (${t.cuts.length})</summary><ol>${t.cuts.map(c => `<li>${esc(frase(c))}</li>`).join('')}</ol></details>`;
        }).join('')}</div>`;
    }
    return `<div class="tarjeta"><h2>${esc(m.info.nombre)}</h2>
      <p class="nota">${esc(m.prod.nombre)} · ${m.barras.length} listones de ${m.stock / 1000} m</p>
      ${m.barras.map((b, i) => `<div class="barra"><div class="barra-tit">Listón ${i + 1}<span>sobran ${b.waste} mm</span></div>
        ${dibujoListon(m.stock, b.cuts)}
        <div class="barra-pie">${b.cuts.map(c => `${c.label}: ${c.len}`).join(' · ')}</div></div>`).join('')}
      </div>`;
  });
  $('#planos').innerHTML = (pl.avisos.length ? pl.avisos.map(a => `<div class="aviso">${esc(a)}</div>`).join('') : '') +
    bloques.join('') + `
    <div class="tarjeta">
      <h2>Para el mostrador de corte</h2>
      <p class="nota">Lleva esta lista a la tienda o enséñala en el móvil. ${pl.cortes} cortes en total. ${esc(pl.tienda.corte.nota)}</p>
      <pre id="texto-cortes">${esc(textoCortes(pl))}</pre>
      <div class="botones"><button type="button" class="btn" id="copiar-cortes">Copiar lista</button>
      <button type="button" class="btn-sec" id="imprimir">Imprimir</button></div>
    </div>`;
}

function pintarCompra() {
  const pl = planActual();
  const minTotal = Math.min(...planes.map(p => p.total));
  const mezcla = mejorMezcla(planes);
  $('#nota-precios').innerHTML = `Precios con IVA consultados en ${FECHA_PRECIOS}. Los marcados como <span class="sello estimado">aprox.</span> no se han podido comprobar en la web: toca el precio para corregirlo.`;
  const ahorro = minTotal - mezcla.total;
  $('#comparativa').innerHTML = `<div class="comparativa">${planes.map(p => `
    <button type="button" class="tienda ${p.tienda.id === estado.tienda ? 'activa' : ''}" data-tienda="${p.tienda.id}" style="--c:${p.tienda.color}">
      <span class="nombre">${esc(p.tienda.nombre)}</span>
      <b>${euros(p.total)}</b>
      ${p.total === minTotal ? '<span class="sello barato">Más barato</span>' : `<small>+${euros(p.total - minTotal)}</small>`}
    </button>`).join('')}</div>
    ${mezcla.tiendas.length > 1 && ahorro >= 5 ? `<details class="tarjeta mezcla"><summary>Comprando en varias tiendas: <b>${euros(mezcla.total)}</b> (ahorras ${euros(ahorro)})</summary>
      <ul>${mezcla.elegidas.map(e => `<li><span>${esc(e.linea.nombre)} ×${e.linea.cantidad}</span><span>${esc(e.tienda.nombre)} · ${euros(e.linea.subtotal)}</span></li>`).join('')}</ul></details>` : ''}`;
  chips('#chips-compra');
  const comp = estado.comprado[pl.tienda.id] || {};
  $('#lista-compra').innerHTML = `<div class="tarjeta lista-compra">
    ${pl.lineas.map(l => {
      const prod = l.prod;
      const url = prod.url || enlaceBusqueda(pl.tienda, prod.q || prod.nombre);
      return `<div class="linea ${comp[l.mat] ? 'hecha' : ''}">
        <input type="checkbox" data-comprado="${l.mat}" ${comp[l.mat] ? 'checked' : ''} aria-label="Ya lo tengo: ${esc(l.nombre)}">
        <div class="desc"><b>${l.cantidad} ${l.unidad === 'caja' ? (l.cantidad === 1 ? 'caja' : 'cajas') : '×'} ${esc(l.nombre)}</b>
          ${l.necesita && l.unidad === 'caja' ? `<small>Necesitas ${l.necesita} unidades.</small>` : ''}
          ${prod.nota ? `<small>${esc(prod.nota)}</small>` : ''}
          <a href="${esc(url)}" target="_blank" rel="noopener">${prod.url ? 'Ver en la web' : 'Buscar en la web'}</a></div>
        <div class="precio"><button type="button" class="editar-precio" data-mat="${l.mat}" aria-label="Cambiar precio de ${esc(l.nombre)}">${euros(prod.precio)}</button>
          <span class="sello ${prod.estado === 'web' && !prod.editado ? 'web' : prod.editado ? 'tuyo' : 'estimado'}">${prod.editado ? 'tuyo' : prod.estado === 'web' ? 'web' : 'aprox.'}</span>
          <b>${euros(l.subtotal)}</b></div>
      </div>`;
    }).join('')}
    <div class="linea">
      <span></span><div class="desc"><b>${pl.cortes} cortes en tienda</b><small>${esc(pl.tienda.corte.nota)}</small></div>
      <div class="precio"><button type="button" class="editar-precio" data-mat="corte">${euros(pl.precioCorte)}/corte</button>
      <b>${euros(pl.costeCortes)}</b></div>
    </div>
    <div class="total"><span>Total en ${esc(pl.tienda.nombre)}</span><b>${euros(pl.total)}</b></div>
  </div>
  <p class="nota">No incluye herramientas, lija, barniz ni transporte. Si el tablero no te cabe en el coche, los cortes en tienda lo solucionan.</p>
  ${Object.keys(estado.precios).length ? '<button type="button" class="btn-sec" id="reset-precios">Volver a los precios originales</button>' : ''}`;
}

// ---------- Interacción ----------
function irA(tab) {
  estado.tab = tab;
  for (const s of document.querySelectorAll('.tab')) s.hidden = s.id !== `tab-${tab}`;
  for (const b of document.querySelectorAll('.pestanas button')) {
    if (b.dataset.tab === tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  }
  window.scrollTo({ top: 0 });
}

function aviso(txt) {
  const t = $('#aviso-flotante');
  t.textContent = txt; t.classList.add('ver');
  clearTimeout(aviso.t); aviso.t = setTimeout(() => t.classList.remove('ver'), 2200);
}

function setParam(k, valor) {
  const d = PARAMS_BANCO.find(x => x.k === k);
  if (d.tipo === 'bool') estado.params[k] = !!valor;
  else {
    let v = Number(String(valor).replace(',', '.'));
    if (!Number.isFinite(v)) return;
    v = Math.min(d.max, Math.max(d.min, v));
    estado.params[k] = Math.round(d.unidad === 'cm' ? v * 10 : v);
  }
  guardar();
  history.replaceState(null, '', '#' + enlaceCompartir().split('#')[1]);
  pintarTodo();
}

document.addEventListener('click', async e => {
  const t = e.target.closest('button, [data-ir]');
  if (!t) return;
  if (t.dataset.tab) return irA(t.dataset.tab);
  if (t.dataset.ir) return irA(t.dataset.ir);
  if (t.dataset.tienda) { estado.tienda = t.dataset.tienda; guardar(); pintarTodo(); return; }
  if (t.dataset.pieza) {
    resaltar = resaltar === t.dataset.pieza ? null : t.dataset.pieza;
    pintarDespiece(); pintarVista();
    if (resaltar) { irA('diseno'); }
    return;
  }
  if (t.classList.contains('quitar-resalte')) { resaltar = null; pintarVista(); pintarDespiece(); return; }
  if (t.classList.contains('mas') || t.classList.contains('menos')) {
    const lab = t.closest('[data-k]'); const k = lab.dataset.k;
    const d = PARAMS_BANCO.find(x => x.k === k);
    const inp = lab.querySelector('input');
    const v = Number(inp.value) + (t.classList.contains('mas') ? d.paso : -d.paso);
    setParam(k, v);
    return;
  }
  if (t.id === 'restablecer') { estado.params = { ...BANCO_DEFECTO }; guardar(); history.replaceState(null, '', location.pathname); pintarTodo(); aviso('Medidas del ejemplo'); return; }
  if (t.id === 'reset-precios') { estado.precios = {}; guardar(); pintarTodo(); aviso('Precios originales'); return; }
  if (t.classList.contains('editar-precio')) {
    const mat = t.dataset.mat; const pl = planActual();
    const actual = mat === 'corte' ? pl.precioCorte : pl.lineas.find(l => l.mat === mat).prod.precio;
    const inp = document.createElement('input');
    inp.type = 'number'; inp.inputMode = 'decimal'; inp.step = '0.01'; inp.min = '0';
    inp.value = actual; inp.className = 'precio-input'; inp.setAttribute('aria-label', 'Nuevo precio en euros');
    t.replaceWith(inp); inp.focus(); inp.select();
    const fin = () => {
      const v = Number(String(inp.value).replace(',', '.'));
      if (Number.isFinite(v) && v >= 0 && v !== actual) { estado.precios[`${pl.tienda.id}.${mat}`] = v; guardar(); aviso('Precio guardado en este móvil'); }
      pintarTodo();
    };
    inp.addEventListener('blur', fin, { once: true });
    inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') inp.blur(); });
    return;
  }
  if (t.id === 'copiar-cortes') {
    try { await navigator.clipboard.writeText($('#texto-cortes').textContent); aviso('Lista copiada'); }
    catch { aviso('No se pudo copiar'); }
    return;
  }
  if (t.id === 'imprimir') { window.print(); return; }
  if (t.id === 'btn-compartir') {
    const url = enlaceCompartir();
    const datos = { title: 'Despiece: ' + estado.params.nombre, text: `Mi ${estado.params.nombre.toLowerCase()} de ${estado.params.largo / 10}×${estado.params.fondo / 10} cm`, url };
    if (navigator.share) { try { await navigator.share(datos); } catch { /* cancelado */ } }
    else { try { await navigator.clipboard.writeText(url); aviso('Enlace copiado'); } catch { prompt('Copia este enlace', url); } }
  }
});

document.addEventListener('change', e => {
  const t = e.target;
  if (t.closest('#form-params') && t.name) setParam(t.name, t.type === 'checkbox' ? t.checked : t.value);
  if (t.id === 'kerf') { const v = Number(t.value); if (v >= 0 && v <= 10) { estado.kerf = v; guardar(); pintarTodo(); } }
  if (t.dataset.comprado) {
    const id = estado.tienda; estado.comprado[id] ||= {};
    estado.comprado[id][t.dataset.comprado] = t.checked; guardar();
    t.closest('.linea').classList.toggle('hecha', t.checked);
  }
});

window.addEventListener('hashchange', () => {
  const st = cargar(); estado.params = st.params; pintarTodo();
});

pintarTodo();
irA('diseno');

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
