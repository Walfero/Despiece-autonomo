// En diseños libres «forma» existe incluso en tableros rectos (null).
// Sus letras son códigos de corte, sin relación con puertas ni cajones.
const frente = c => ['F', 'P'].includes(c.id) && c.dy <= 40 && c.dx >= 120 && c.dz >= 80;
export const llevaTirador = c => frente(c) && !('forma' in c);

// La miniatura depende de la geometría y los materiales, nunca del nombre, precio o autor.
export const geometriaMini = (d) =>
  [...d.cajas, ...(d.interiores || [])].map((c) => {
    const { x, y, z, dx, dy, dz, id, mat, forma } = c;
    const pieza = { x, y, z, dx, dy, dz, id, mat };
    if (forma) pieza.forma = { f: forma.f, r: forma.r, t: forma.t, b: forma.b };
    else if (frente(c) && !llevaTirador(c)) pieza.forma = null;
    return pieza;
  });

export function huella(cajas) {
  const texto = JSON.stringify(cajas);
  let a = 2166136261,
    b = 5381;
  for (let i = 0; i < texto.length; i++) {
    const c = texto.charCodeAt(i);
    a = Math.imul(a ^ c, 16777619);
    b = Math.imul(b, 33) ^ c;
  }
  return [a, b].map((n) => (n >>> 0).toString(16).padStart(8, '0')).join('');
}
