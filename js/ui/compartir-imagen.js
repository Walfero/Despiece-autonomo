// Imagen cuadrada para compartir un proyecto (WhatsApp, Instagram…): foto o dibujo 3D, título, precio y la marca.
const LADO = 1080;

function cargar(src) {
  return new Promise((ok, mal) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = mal; i.src = src; });
}
const svgAUrl = svg => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '))}`;

/** Parte el título en líneas que quepan a lo ancho (máximo 2). */
export function lineas(ctx, texto, ancho, max = 2) {
  const palabras = String(texto).split(/\s+/).filter(Boolean), l = [];
  let linea = '';
  for (const w of palabras) {
    const prueba = linea ? `${linea} ${w}` : w;
    if (ctx.measureText(prueba).width <= ancho || !linea) linea = prueba; else { l.push(linea); linea = w; }
  }
  if (linea) l.push(linea);
  if (l.length > max) { l.length = max; l[max - 1] = `${l[max - 1].replace(/\s*\S*$/, '')}…`; }
  return l;
}

/** Devuelve un PNG (Blob) o null si el navegador no puede dibujarlo. */
export async function imagenProyecto({ titulo, autor, precio, foto, svg }) {
  try {
    const c = document.createElement('canvas'); c.width = c.height = LADO;
    const x = c.getContext('2d');
    x.fillStyle = '#f5efe4'; x.fillRect(0, 0, LADO, LADO);
    const zona = { x: 0, y: 0, w: LADO, h: 760 };
    let img = null;
    if (foto) img = await cargar(foto).catch(() => null);
    if (img) { // foto recortada para llenar la zona
      const k = Math.max(zona.w / img.width, zona.h / img.height), w = img.width * k, h = img.height * k;
      x.save(); x.beginPath(); x.rect(zona.x, zona.y, zona.w, zona.h); x.clip(); x.drawImage(img, (zona.w - w) / 2, (zona.h - h) / 2, w, h); x.restore();
    } else if (svg) {
      const d = await cargar(svgAUrl(svg)).catch(() => null);
      if (d) { const k = Math.min((zona.w - 120) / d.width, (zona.h - 120) / d.height), w = d.width * k, h = d.height * k; x.drawImage(d, (zona.w - w) / 2, (zona.h - h) / 2, w, h); }
    }
    x.fillStyle = '#3b2a1a'; x.fillRect(0, 760, LADO, LADO - 760);
    x.fillStyle = '#ffffff'; x.font = 'bold 60px system-ui, sans-serif'; x.textBaseline = 'top';
    lineas(x, titulo, LADO - 120).forEach((t, i) => x.fillText(t, 60, 800 + i * 70));
    x.font = '38px system-ui, sans-serif'; x.fillStyle = '#f3d9b5';
    x.fillText([autor && `de ${autor}`, precio && `≈ ${precio} de material`].filter(Boolean).join(' · '), 60, 960);
    x.font = 'bold 34px system-ui, sans-serif'; x.fillStyle = '#e8743b'; x.textAlign = 'right';
    x.fillText('Despiece · hazlo tú', LADO - 60, 1020);
    return await new Promise(ok => c.toBlob(b => ok(b), 'image/png'));
  } catch { return null; }
}

/**
 * Hoja de cortes para el mostrador: letra grande, en el orden de corte, para enseñarla en la tienda o mandarla por WhatsApp.
 * grupos: [{ titulo, cortes: [{ n, texto }] }]. Devuelve un PNG (Blob) o null.
 */
export async function imagenCortes({ titulo, tienda, grupos }) {
  try {
    const W = 1080, M = 60, LIN = 56, SANGRIA = 110;
    const c = document.createElement('canvas'); c.width = W;
    const x = c.getContext('2d');
    // Primero se parten los textos (para saber el alto), luego se dibuja
    const fTit = 'bold 40px system-ui, sans-serif', fTxt = '44px system-ui, sans-serif';
    x.font = fTit; const titulos = grupos.map(g => lineas(x, g.titulo, W - 2 * M, 3));
    x.font = fTxt; const textos = grupos.map(g => g.cortes.map(k => lineas(x, k.texto, W - 2 * M - SANGRIA, 4)));
    let H = 240;
    grupos.forEach((g, i) => { H += titulos[i].length * 50 + 24 + textos[i].reduce((t, l) => t + l.length * LIN + 24, 0) + 30; });
    H = Math.min(12000, H + 110); c.height = H;
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#161614'; x.fillRect(0, 0, W, 200);
    x.textBaseline = 'top'; x.fillStyle = '#f2b705'; x.font = 'bold 34px system-ui, sans-serif';
    x.fillText(`CORTES PARA EL MOSTRADOR${tienda ? ` · ${tienda.toUpperCase()}` : ''}`, M, 44);
    x.fillStyle = '#ffffff'; x.font = 'bold 60px system-ui, sans-serif';
    x.fillText(lineas(x, titulo, W - 2 * M, 1)[0] || '', M, 100);
    let y = 240;
    grupos.forEach((g, i) => {
      x.fillStyle = '#161614'; x.font = fTit;
      titulos[i].forEach(t => { x.fillText(t, M, y); y += 50; });
      x.fillRect(M, y + 4, W - 2 * M, 3); y += 24;
      g.cortes.forEach((k, j) => {
        x.font = 'bold 48px system-ui, sans-serif'; x.fillStyle = '#b38600';
        x.fillText(`${j + 1}.`, M, y);
        x.fillStyle = '#161614'; x.font = fTxt;
        textos[i][j].forEach(t => { x.fillText(t, M + SANGRIA, y + 2); y += LIN; });
        y += 12; x.fillStyle = '#e2ddd3'; x.fillRect(M, y, W - 2 * M, 2); y += 12;
      });
      y += 30;
    });
    x.fillStyle = '#e8743b'; x.font = 'bold 32px system-ui, sans-serif'; x.textAlign = 'right';
    x.fillText('Despiece · hazlo tú', W - M, H - 70);
    return await new Promise(ok => c.toBlob(b => ok(b), 'image/png'));
  } catch { return null; }
}
