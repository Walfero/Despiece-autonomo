// Arranque: estado → pantalla → service worker.
import { iniciar } from './ui/router.js?v=13';
import { avisoInicial } from './ui/store.js?v=13';
import { toast } from './ui/dom.js?v=13';

iniciar();
if (avisoInicial) toast(avisoInicial, { ms: 7000 });

const seguro = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
if ('serviceWorker' in navigator && seguro) navigator.serviceWorker.register('sw.js?v=13').catch(() => {});
