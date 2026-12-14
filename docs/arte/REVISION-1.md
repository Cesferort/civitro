# Revisión 1 del arte

Revisión de las piezas entregadas en el commit 628cec1, probadas en el programa en todas las poses: reposo, paseo, de perfil, sentado, arrastre, caída, baile, voltereta, dormido, con la antena encendida y con los disfraces.

Para ver todas las piezas juntas está `docs/arte/hoja.html`: se abre en el navegador directamente desde el repo y lee lo que haya en `src/renderer/art/`.

## Lo que está bien y no hay que tocar

- Lienzo, nombres de archivo, puntos de giro y solapes en las articulaciones. El programa las carga sin avisos y no se abren grietas al mover brazos y piernas.
- Paleta, grosor del contorno y la antena apagada y encendida.
- `sombrero_bruja`, `antifaz` y `gafas_sol`.
- La pantalla de perfil vacía: el programa pinta encima la cara de frente estrechada, entre x = 268 y x = 348.

## Lo que hay que rehacer

El conjunto es casi un calco del dibujo por código que ya teníamos: rectángulos y elipses con el mismo brillo girado en todas las piezas. Lo que buscamos es el personaje de `concept.webp`. Por orden de importancia:

1. **Ojos** (`ojos`, `ojos_sorpresa`). En el concept son óvalos negros grandes (unos 36 × 50 cada uno) con un brillo crema pequeño arriba. Ahora son blancos con una pupila pequeña y parecen ojos saltones de manualidad. `ojos_sorpresa`: el mismo estilo, más grandes y redondos. El centro del par se queda en 290,248.
2. **Manos** (las cuatro y `perfil_mano`). En el concept son guantes grandes de dibujo animado, más anchos que el doble del antebrazo, con el pulgar bien marcado. La cerrada es un puño redondeado de unos 46 × 48. La abierta tiene cuatro dedos gordos y el pulgar, la palma hacia el espectador y los dedos hacia abajo porque cuelga. Ahora la cerrada es una bolita y la abierta parece un rastrillo. El giro sigue en la muñeca; la mano empieza ahí y tapa 8–10 px del antebrazo.
3. **Boca** (`boca`, `boca_grande`, `boca_hablar`). La sonrisa normal del concept es abierta: media luna oscura de unos 70 de ancho con la lengua o el fondo de la boca en verde claro. Ahora es una raya fina que a tamaño real casi no se ve. `boca_grande` es más grande todavía y `boca_hablar` va a juego, a media altura.
4. **Piernas y botas**. Más gruesas (unos 52 de ancho), separadas (unos 16 px de hueco entre las dos) y sin cruzarse: ahora la bota derecha tapa la izquierda. Cada pierna centrada en su punto de giro (248 y 312), con dos o tres anillos marcados. La bota con la puntera hacia fuera, como en el concept.
5. **Formas y sombreado**. Usar trazados con curvas, no solo rectángulos redondeados y elipses. Dos o tres tonos por zona (más oscuro abajo y en los laterales, luz arriba), como el torso y la cabeza del concept. Los brillos siempre dentro de la silueta; si hace falta, recortados con `clipPath`.
6. **Cabeza, sin orejas**. Quitar las orejas en todo: `cabeza`, `perfil_cabeza` e icono. En esto nos separamos del concept y del encargo. La carcasa, más ancha que el marco; el marco claro, más grueso y con algo de bisel. Los laterales de la carcasa deben quedar bien rematados, no como si se hubiera borrado algo.
7. **`gorro_navidad`**. La elipse del brillo se sale del gorro por la izquierda y deja una mancha clara flotando. Recortarla o meterla dentro.
8. **Perfil**. `perfil_torso` es demasiado estrecho (unos 60 de ancho) y al caminar parece un palo: debe tener unos 110–120 de fondo. `perfil_brazo` y `perfil_antebrazo` más gruesos, y `perfil_mano` acorde con las manos nuevas.
9. **Icono**. Ahora corta los hombros por abajo. Debe ser solo la cabeza (sin orejas) con la antena, centrada y con un margen del 6 %. A 16 y 32 px apenas se reconoce: en esos tamaños del `.ico`, ojos y antena más gruesos y sin brillos. Se mantienen los tamaños actuales del `.ico`.

## Cómo entregarlo

- En una rama nueva, `arte-2`, con su pull request contra `main`. **No hacer commit ni push en `main`.**
- Solo se tocan `src/renderer/art/`, `icon.png` y `build/icon.ico`. Nada de código ni de documentación.
- Mismos nombres, lienzo y puntos de giro que ahora.
- Antes de abrir el PR: comprobar `docs/arte/hoja.html` (sobre todo la fila de tamaño real) y `npm start`, con clic derecho → Gestos para ver los brazos en movimiento.
