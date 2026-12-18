
import { limpiarPieza as piezaParaCorte, partirHastaCaber, cabe as cabeEnStock } from '../js/diseno.js';
import { test as pruebaCorte } from 'node:test';
import { strict as comprobar } from 'node:assert';

pruebaCorte('Un panel grande necesita cinco rondas para caber en tableros de 1200 x 600', () => {
  const panel = piezaParaCorte({ m: 'ply18', dx: 4000, dy: 4000 });
  const piezas = [panel];
  const stock = { largo: 1200, ancho: 600 };
  comprobar.equal(partirHastaCaber(piezas, 'ply18', stock), 31);
  comprobar.ok(piezas.every(p => cabeEnStock(p, stock)));
  comprobar.equal(piezas.reduce((area, p) => area + p.dx * p.dy, 0), 4000 * 4000);
});
