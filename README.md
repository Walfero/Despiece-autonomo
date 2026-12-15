# Despiece

Web app para el móvil que lleva a un aficionado a la carpintería de la idea de un mueble a:

1. **Despiece**: todas las piezas con sus medidas.
2. **Plano de corte**: cómo sacar las piezas de los tableros y listones comerciales, con el orden de cortes para el mostrador de la tienda.
3. **Lista de la compra** con precios de Leroy Merlin, Obramat y Brico Depôt.
4. **Coste total**, comparado entre tiendas.

App: https://walfero.github.io/Despiece-autonomo/

Muebles: banco de trabajo con ruedas (el caso de prueba: patas de pino 70×70, travesaños 45×70, tablero de contrachapado de 18 mm y balda de OSB), estantería y piezas a medida. Todas las piezas son cortes rectos, para que se puedan hacer en la tienda.

## Cómo está hecha

HTML, CSS y JavaScript sin dependencias ni paso de compilación. Se publica tal cual con GitHub Pages desde `main`.

- `js/model.js`: plantillas de muebles (parámetros → piezas, herrajes y dibujo 3D).
- `js/pack.js`: optimización de cortes (listones y tableros con cortes de guillotina).
- `js/plan.js`: plan de corte, lista de la compra y coste por tienda.
- `js/precios.js`: precios orientativos. `web` = visto en la web de la tienda; `estimado` = hay que confirmarlo.

Pruebas: `node --test tests/*.test.js`

## Publicar un cambio

Antes de fusionar, sube la versión de los archivos para que los móviles no mezclen archivos viejos y nuevos: `sh tools/version.sh N` (N = siguiente número).
