// Tema claro / oscuro / automático. El primer pintado lo hace js/tema.js; aquí se cambia en marcha.
import { TEMAS } from '../estado.js?v=94';

const COLOR = { claro: '#ebe8e0', oscuro: '#161614' };
let preferido = 'auto';
let consulta = null;

export const resolver = pref => (pref === 'oscuro' || (pref === 'auto' && !!consulta?.matches) ? 'oscuro' : 'claro');

export function aplicarTema(pref) {
  preferido = TEMAS.includes(pref) ? pref : 'auto';
  const t = resolver(preferido), raiz = document.documentElement;
  raiz.setAttribute('data-tema', t);
  raiz.setAttribute('data-tema-pref', preferido);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COLOR[t]);
}

export function iniciarTema(pref) {
  consulta = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  consulta?.addEventListener?.('change', () => { if (preferido === 'auto') aplicarTema('auto'); });
  aplicarTema(pref);
}
