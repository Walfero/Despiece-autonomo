# Despiece · Dirección de diseño (v36)

## Brief

**Dirección: «Taller con luz de tarde».** Una red social de muebles hechos a mano que se siente
como abrir el cuaderno de un carpintero: papel cálido, tinta marrón, títulos con serifa de
libro y un único acento naranja de **lápiz de carpintero** que solo marca lo que se toca.
La foto (o el dibujo 3D) manda; la interfaz se aparta.

- **Propósito.** Explorar = descubrir y sentir ganas de hacerlo. Herramienta = leer cifras y
  seguir pasos sin equivocarse.
- **Audiencia.** Aficionados en España, móvil en la mano, a veces con serrín en los dedos.
- **Tono.** Editorial-cálido en lo social; sobrio y escaneable en la herramienta.
- **Detalle memorable: la cinta métrica.** Marcas de regla en la barra de progreso, en los
  títulos de grupo (trazo de lápiz) y cifras tabulares en serif. El sello verde
  «lo han hecho» sobre la foto es la prueba social propia de Despiece.

### Psicología (inspirada, no copiada)

| Mecanismo | Cómo se aplica en Despiece |
| --- | --- |
| Premio rápido | En Explorar, la primera fila de fotos aparece en la primera pantalla; la invitación a personalizar va *después* de las primeras fotos. |
| Prueba social | Corazón con cifra sobre cada foto, sello «N lo han hecho», barra de acciones justo bajo la foto en la ficha, tira «Lo han hecho» arriba en comentarios. |
| Feed personal | «Para ti» es la primera pestaña, arriba del todo; los gustos se preguntan en una tarjeta pequeña. |
| Identidad y progreso | Perfil con cifras grandes y «Seguir» a todo lo ancho; «Sigue con tu proyecto» siempre arriba en Explorar. |
| Recompensa al tocar | Latido del corazón, botones que se hunden (`scale .97`), pestaña activa con píldora. Todo se apaga con `prefers-reduced-motion`. |

## Tokens (css/tokens.css)

| Grupo | Token | Claro | Oscuro | Uso |
| --- | --- | --- | --- | --- |
| Fondo | `--papel` | `#f7f3ec` | `#17120d` | fondo de página |
| | `--superficie` / `--superficie-2` | `#fff` / `#f0e9dd` | `#221b14` / `#2d251b` | tarjetas / rellenos |
| Texto | `--tinta` / `--tinta-2` | `#2a2118` / `#5b4c3a` | `#f3ebdd` / `#c9bba4` | texto / secundario (AA) |
| Acento | `--lapiz-accion` | `#c8431d` | `#ff7a4d` | botón primario, pestaña activa |
| | `--lapiz-texto` | `#a8360f` | `#ff9470` | enlaces (AA sobre papel) |
| Social | `--gusta` / `--gusta-texto` | `#e0245e` / `#c21a4f` | `#ff5c8a` / `#ff7aa2` | corazón y avisos nuevos |
| Estado | `--ok`, `--aviso`, `--error` (+ `-fondo`) | | | hecho, aproximado, error |
| Sobre foto | `--sobre-foto` / `--sobre-foto-texto` | `rgb(20 14 8 / .72)` / `#fff` | igual | pastillas encima de fotos |
| Foco | `--foco`, `--anillo` | `#0b5fff` | `#8ab4ff` | contorno de foco y halo de campos |
| Tipografía | `--fuente-titulo` | Iowan Old Style → Palatino → Georgia | | títulos y cifras |
| | `--fuente-texto` | system-ui | | todo lo demás |
| Escala | `--t-2xs` `--t-xs` `--t-s` `--t-m` `--t-l` `--t-xl` `--t-2xl` `--t-3xl` | 12 · 13 · 15 · 16 · 19 · 24 · 28 · 36 px | | 8 pasos, nada suelto |
| Peso | `--p-normal` `--p-medio` `--p-fuerte` | 400 · 600 · 700 | | solo tres pesos |
| Espacio | `--e1`…`--e7` | 4 · 8 · 12 · 16 · 24 · 32 · 48 px | | ritmo de 4 |
| Radio | `--r-xs` `--r-s` `--r-m` `--r-l` `--r-pill` | 6 · 10 · 16 · 24 · 999 px | | |
| Sombra | `--sombra`, `--sombra-2`, `--sombra-boton`, `--sombra-foto` | | | reposo / elevada / botón / sobre foto |
| Movimiento | `--transicion`, `--rapida`, `--muelle` | 180 ms · 120 ms · cubic-bezier(.2,.8,.2,1) | | |
| Toque | `--toque`, `--toque-grande` | 48 · 56 px (mínimo 44) | | |

## Auditoría (ecc:design-system, antes de esta ronda)

- Color: el rosa del corazón `#e0245e` estaba repetido 4 veces a mano; las pastillas sobre
  foto y la portada usaban `#fff`/rgb sueltos. → tokens `--gusta*`, `--sobre-foto*`.
- Tipografía: 13 tamaños fuera de escala (0.6875, 0.75, 1.0625, 1.25, 1.375, 1.625, 1.75,
  2.25 rem, 11 px, .88 rem) y 7 pesos (400–800). → escala de 8 pasos y 3 pesos.
- Radios sueltos (8, 9, 12, 16 px) → `--r-xs`, `--r-s`, `--r-m`.
- Halo de foco duplicado como `rgb(11 95 255 / .15)` → `--anillo`.
- Jerarquía: en Explorar el feed empezaba a ~500 px de 664 (cuatro bloques encima); en la
  ficha la foto ocupaba 72vh y dejaba la prueba social fuera de la primera pantalla.

## Estados de contenido

| Estado | Dónde | Qué se ve |
| --- | --- | --- |
| Cargando | Explorar, ficha, perfil | Huecos con barrido (feed), «Cargando…» con `role=status` |
| Vacío | Explorar, Siguiendo, perfil | Tarjeta `c-vacio` con dibujo, texto y acción («Subir proyecto», «Ver lo más gustado») |
| Error | Explorar, ficha, perfil | `c-vacio` con el error y «Reintentar» |
| Parcial | Feed sin foto | Dibujo 3D en «estudio» con etiqueta «Diseño 3D»; precio «≈» y etiqueta «Aproximado» en la herramienta |
| Éxito | Me gusta, comentar, guardar | Latido, toast, contador actualizado |
| Permiso | Me gusta/comentar sin sesión | Hoja «Entrar con mi correo», sin contraseña |

## Reglas

- Nunca `innerHTML`: `poner`/`html`/`crudo` de `js/ui/dom.js`.
- Sin fuentes externas ni dependencias: solo fuentes del sistema; funciona sin red.
- Contraste AA (lo vigila `tests/e2e/tema.cjs`), objetivos de 44 px, foco visible,
  `prefers-reduced-motion`.
