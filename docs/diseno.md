# Despiece · Dirección de diseño (v37)

## Brief

**Dirección elegida: «C · Taller bold» en lo social, con el lenguaje de plano de «A · Cuaderno de taller»
en las herramientas.** El dueño pidió dejar atrás el aspecto «simple y feo, se nota que es IA»
(papel crema, serifa de libro, tarjetas redondeadas iguales con sombra suave y pastillas por todas partes).

- **Lo social (Explorar, ficha, perfil, Publicar, Plantillas)** es un taller con luz de tarde:
  bloques planos de color por categoría, cifras enormes en una sans muy pesada, etiquetas pequeñas en
  mono mayúscula y la madera a sangre. La acción principal es siempre el **amarillo de herramienta**
  (`+ Publicar`, `Hacer este proyecto`, `Seguir`).
- **Las herramientas (Elige, Piezas, Compra, Corta, Monta, modo taller, Diseñar)** son hojas de plano:
  papel con cuadrícula, cajetines con borde de tinta, medidas en mono, cotas en lápiz rojo, globos de
  referencia (A, B, C…) en las piezas, sellos («✓ Elegida») y anotaciones en cursiva roja para los avisos.
- **Un solo producto.** Las dos mitades comparten tokens, tipografía y el amarillo; cambia el soporte
  (loseta de color frente a hoja de plano), no el sistema.
- **Audiencia.** Aficionados en España, móvil en la mano, a menudo en un garaje: el tema oscuro es el
  natural, pero el claro existe y sigue las mismas reglas. Por defecto se sigue al sistema («Automático»),
  como exige `tests/e2e/tema.cjs`.

### Qué lo aleja del «aspecto IA»

| Evitado | En su lugar |
| --- | --- |
| Degradados por defecto, sombras blandas en todo | Color plano; la profundidad la da el contraste entre bloques. Solo hojas y menús flotantes levantan (`--sombra-2`). |
| Tarjetas redondeadas idénticas | Rejilla bento de 6 columnas con losetas de tres tamaños (grande, mediana, pequeña) y color por categoría. |
| Pastillas en todos los chips | Teclas casi cuadradas (`--r-s`/`--r-m`) con un punto de color y texto en mono mayúscula. |
| Serifa «editorial» genérica | Sans geométrica muy pesada (Avenir Next Heavy / Inter Display Black) con interletraje negativo; precios a 44–56 px con el «€» pequeño. |
| Iconos en pastilla de color | Barra inferior negra con iconos de trazo, marca amarilla encima de la pestaña activa y la tecla rectangular `+ Publicar`. |

### Psicología (inspirada, no copiada)

| Mecanismo | Cómo se aplica |
| --- | --- |
| Premio rápido | La primera loseta (grande) aparece en la primera pantalla de Explorar; la tarjeta de gustos va después de la primera fila. |
| Prueba social | Corazón con cifra en una tecla negra sobre cada loseta, «N lo han hecho» en mono, teclas de acciones bajo el título en la ficha. |
| Lo que importa, enorme | El precio del material es la cifra más grande de cada loseta y un bloque amarillo en la ficha; el total de la compra va a 56 px en su cajetín. |
| Color = información | El color de la loseta es su categoría (taller, casa, exterior, niños, otros) y se repite en el punto del filtro y en la pegatina de la ficha. |
| Recompensa al tocar | Latido del corazón, teclas que se hunden 1 px, losetas que suben 2 px al pasar el ratón. Todo se apaga con `prefers-reduced-motion`. |

## Tokens (css/tokens.css)

| Grupo | Token | Claro | Oscuro | Uso |
| --- | --- | --- | --- | --- |
| Fondo | `--papel` | `#ebe8e0` | `#161614` | fondo de página (hormigón claro / taller) |
| | `--superficie` / `--superficie-2` | `#f8f6f1` / `#dfdbd1` | `#24241f` / `#2e2e29` | teclas, campos, celdas |
| Texto | `--tinta` / `--tinta-2` | `#161614` / `#55524a` | `#f1eee6` / `#aba69b` | texto / secundario (AA) |
| Acción | `--amarillo` (= `--lapiz-accion`) / `--sobre-lapiz` | `#f2c12e` / `#161614` | igual | botón primario, `+ Publicar`, precio en la ficha, celda destacada |
| Lápiz rojo | `--lapiz` / `--lapiz-texto` | `#d2392b` / `#a8281c` | `#ff6b5b` / `#f2c12e` | anotaciones, cotas, avisos; enlaces (en oscuro, amarillos) |
| Categorías | `--cat-taller` | `#f2c12e` (texto `#161614`) | igual | losetas, puntos de filtro, pegatinas, letras de piezas en la ficha |
| | `--cat-casa` | `#2e4bd0` (texto `#fff`) | igual | |
| | `--cat-exterior` | `#2f7a4a` (texto `#fff`) | `#3c8a57` (texto `#fff`) | |
| | `--cat-ninos` | `#e8836b` (texto `#161614`) | igual | |
| | `--cat-otros` | `#b9a8f0` (texto `#161614`) | igual | |
| Barra y teclas | `--barra-fondo` / `--barra-texto` / `--tecla-osc` | `#121210` / `#f1eee6` / `#161614` | igual | barra inferior y teclas negras (me gusta, etiqueta de categoría sobre foto) |
| Plano | `--cuadricula` / `--cuadricula-fina` | tinta `#1e2b45` al 9 % / 4,5 % | blanco al 7 % / 3 % | papel de las herramientas (40 px y 8 px) |
| | `--hoja` / `--sobre-hoja` | `#f0ece1` / `#1e2b45` | `#e6e1d4` / `#1e2b45` | hoja impresa del plan de corte (clara también en oscuro) |
| Selección | `--sel-fondo` / `--sel-texto` | `#161614` / `#f1eee6` | `#f1eee6` / `#161614` | tecla pulsada |
| Estado | `--ok`, `--aviso`, `--error` (+ `-fondo`) | | | hecho, aproximado, error |
| Foco | `--foco`, `--anillo` | `#2e4bd0` | `#8ab4ff` | contorno de foco (3 px, separado 2 px) |
| Tipografía | `--fuente-titulo` | Avenir Next → Futura → Inter Display → Helvetica Neue → system-ui, peso `--p-negro` (850) | | títulos y cifras |
| | `--fuente-mono` | SF Mono → ui-monospace → Menlo → JetBrains Mono | | etiquetas, medidas, cajetines |
| | `--fuente-texto` | system-ui | | texto corrido |
| | `--fuente-nota` | Iowan Old Style → Charter → Georgia, cursiva | | anotaciones de lápiz rojo (avisos) |
| Escala | `--t-2xs` … `--t-5xl` (+ `--t-etq`) | 12 · 13 · 15 · 16 · 19 · 24 · 28 · 36 · 44 · 56 px | | etiquetas mono a 12 px (11 px en barra y cajetines) |
| Espacio | `--e1`…`--e7` | 4 · 8 · 12 · 16 · 24 · 32 · 48 px | | ritmo de 4 |
| Radio | `--r-xs` `--r-s` `--r-m` `--r-l` `--r-pill` | 3 · 6 · 10 · 16 · 999 px | | teclas 6–10, losetas 16, hojas de plano 0; pastilla solo para puntos |
| Sombra | `--sombra`, `--sombra-2` | ninguna / hoja flotante | | sin sombras en reposo |
| Movimiento | `--transicion`, `--rapida`, `--muelle` | 180 ms · 120 ms · cubic-bezier(.2,.8,.2,1) | | |
| Toque | `--toque`, `--toque-grande` | 48 · 56 px (mínimo 44) | | |

## Componentes clave

| Componente | Social (C) | Herramienta (A) |
| --- | --- | --- |
| Rótulo | `Explorar` a 56 px; nombre del perfil y título de la ficha a 44 px | Título a 36 px con rótulo rojo en mono («Plano · Despiece»), decorativo |
| Cifras | Mosaico: precio en bloque amarillo, piezas y tipo en celdas | Cajetín: celdas con borde de tinta, rótulo arriba, la destacada en amarillo |
| Feed | `c-post--grande/mediana/pequena` + `c-post--cat-<categoria>`; foto a sangre con pegatina amarilla o dibujo 3D sobre el color | — |
| Piezas | Letra sobre cuadrito de color (`c-letra--0…4`) | Globo de referencia circular con borde de tinta, medida en mono |
| Plan de corte | — | Hoja clara con cuadrícula, cajetín (tablero, medidas, aprovechamiento) y cotas rojas de largo y ancho |
| Avisos | — | Anotación en cursiva con filete rojo a la izquierda |
| Progreso | — | Regla graduada de seis tramos con el avance en amarillo |

## Estados de contenido

| Estado | Dónde | Qué se ve |
| --- | --- | --- |
| Cargando | Explorar, ficha, perfil | Huecos de loseta con barrido (feed), «Cargando…» con `role=status` |
| Vacío | Explorar, Siguiendo, perfil | `c-vacio`: recuadro discontinuo, dibujo de línea sobre una tecla amarilla, título pesado y acción |
| Error | Explorar, ficha, perfil | `c-vacio` con el error y «Reintentar» |
| Parcial | Feed sin foto | Dibujo 3D sobre el color de la categoría; precio «≈» y etiqueta «Aproximado» en la herramienta |
| Éxito | Me gusta, comentar, guardar | Latido, toast (tecla negra), contador actualizado |
| Permiso | Me gusta/comentar sin sesión | Hoja «Entrar con mi correo», sin contraseña |

## Reglas

- Nunca `innerHTML`: `poner`/`html`/`crudo` de `js/ui/dom.js`.
- Sin fuentes externas ni dependencias: solo fuentes del sistema; funciona sin red.
- Contraste AA en claro y oscuro (lo vigila `tests/e2e/tema.cjs`), objetivos de 44 px (56 px en los modos),
  foco visible, `prefers-reduced-motion`.
- Cuidado con `text-transform: uppercase` en textos que leen las pruebas con `innerText` (p. ej. «Total en …»).
