# Despiece

Web app para el móvil que lleva a un aficionado a la carpintería de la idea de un mueble a:

1. **Despiece**: todas las piezas con sus medidas.
2. **Plano de corte**: cómo sacar las piezas de los tableros y listones comerciales, con el orden de cortes para el mostrador de la tienda.
3. **Lista de la compra** con precios de Leroy Merlin, Obramat y Brico Depôt.
4. **Coste total**, comparado entre tiendas.

App: https://walfero.github.io/Despiece-autonomo/

Muebles: banco de trabajo con ruedas (el caso de prueba: patas de pino 70×70, travesaños 45×70, tablero de contrachapado de 18 mm y balda de OSB), estantería y piezas a medida. Todas las piezas son cortes rectos, para que se puedan hacer en la tienda.

## Cómo está hecha

HTML, CSS y JavaScript (módulos ES) sin dependencias ni paso de compilación. Se publica tal cual con GitHub Pages desde `main`.

- Motor: `js/model.js` (plantillas), `pack.js` (cortes), `plan.js` (plan y coste por tienda), `precios.js`, `catalogo.js`, `extras.js`, `dibujo.js`.
- Lógica pura (con pruebas): `estado.js` (guardado y migración de `despiece:v1`), `enlace.js` (enlaces compartibles `#t=…`), `rutas.js`, `calculo.js`, `acciones.js`, `tienda.js`.
- Interfaz: `js/ui/` (router por hash, store, componentes, impresión) y `js/ui/vistas/` (inicio, catálogo, proyectos y las cinco etapas del proyecto). Estilos en `css/` (tokens, base, componentes, pantallas, impresión).
- Modo tienda y modo taller: las rutas `#/tienda/<id>` y `#/taller/<id>` existen y muestran un aviso; llegan en la siguiente versión.

Pruebas: `node --test tests/*.test.js`

## Publicar un cambio

Antes de fusionar, sube la versión de los archivos para que los móviles no mezclen archivos viejos y nuevos: `sh tools/version.sh N` (N = siguiente número).
