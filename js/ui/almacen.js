// localStorage con red de seguridad: si falla, la app sigue en memoria.
import { CLAVE } from '../estado.js?v=13';

let memoria = null;
export const estadoAlmacen = { dañado: false, bloqueado: false, lleno: false };

/** Devuelve lo guardado ya convertido en objeto (o null). Marca si estaba roto o no hay acceso. */
export function leer() {
  let texto = null;
  try { texto = localStorage.getItem(CLAVE); } catch { estadoAlmacen.bloqueado = true; return null; }
  if (texto === null) return null;
  try { return JSON.parse(texto); } catch {
    estadoAlmacen.dañado = true;
    try { localStorage.setItem(CLAVE + ':copia', texto); } catch { /* sin sitio para la copia */ }
    return null;
  }
}
export function escribir(obj) {
  memoria = obj;
  let texto;
  try { texto = JSON.stringify(obj); } catch { estadoAlmacen.lleno = true; return false; }
  try { localStorage.setItem(CLAVE, texto); estadoAlmacen.lleno = false; return true; } catch { /* sin acceso o sin sitio: se prueba soltando la copia de seguridad */ }
  try { localStorage.removeItem(CLAVE + ':copia'); localStorage.setItem(CLAVE, texto); estadoAlmacen.lleno = false; return true; }
  catch { estadoAlmacen.lleno = true; return false; }
}
export const enMemoria = () => memoria;
