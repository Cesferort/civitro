# Revisión 2 del arte

Revisión del PR #1 (rama `arte-2`, commit cd5dffb). Lo he mirado con `docs/arte/hoja.html` y en el programa: reposo, saludo, paseo de perfil hacia los dos lados, sentado, arrastre, baile, mirar el reloj, bostezo y antena encendida.

## Lo que está bien y no hay que tocar

Ha mejorado mucho respecto a la primera entrega:

- Ojos negros con brillo, boca abierta, puños, piernas y botas, sombreado con curvas, sin orejas y el brillo del gorro arreglado.
- `perfil_torso`, `perfil_brazo` y `perfil_pierna` ya tienen el grosor que pedíamos.
- La entrega se ha hecho bien: rama aparte, PR y solo los archivos permitidos.

## Lo que hay que corregir

1. **La cabeza ya no parece una pantalla** (`cabeza`, `pantalla`, `perfil_cabeza` e icono). La carcasa es casi redonda y la pantalla casi un círculo (156 × 152), así que parece un casco de astronauta. Civitro es un monitor, como en el concept:
   - Carcasa en rectángulo redondeado más ancho que alto, unos 270 × 215.
   - Marco claro grueso, también rectangular.
   - Pantalla rectangular con las esquinas redondeadas, en proporción 4:3: unos 200 × 150, con el centro cerca de 290,258.
   - El centro del par de ojos se queda en 290,248, y alrededor de ojos y boca tiene que sobrar pantalla.
   - En `perfil_cabeza`, la pantalla vista de lado es más estrecha, pero rectangular, y debe cubrir el rectángulo de x 268–348, y 180–330, donde el programa pinta la cara.
2. **Manos abiertas** (`mano_izq_abierta` y `mano_der_abierta`). Son demasiado grandes (114 de ancho, el doble que el puño) y no están centradas en la muñeca: la izquierda va de x = 144 a x = 258, casi toda hacia el cuerpo. Al girar el brazo, la mano se va hacia un lado y en reposo tapa las piernas.
   - Unos 64 de ancho, centradas en x = 186 la izquierda y en x = 374 la derecha.
   - Del mismo tamaño que el puño, contando los dedos.
3. **Icono a 32 y 16 px** (`build/icon.ico`).
   - A 32 px la carcasa se sale por abajo, y los ojos y la boca se funden en una mancha negra.
   - A 16 px se corta por abajo y la bola de la antena se sale por la esquina.
   - Hay que dejar al menos 1 px de margen por cada lado.
   - A 32 px, dos ojos separados (unos 3 × 4 px) y la boca de 1 px de alto, o sin boca. A 16 px, solo los ojos.
   - Todos los tamaños con la cabeza nueva rectangular.

## Cómo entregarlo

- En la misma rama `arte-2`, como un commit nuevo del PR #1. No hacer commit en `main`.
- Solo se tocan `src/renderer/art/`, `icon.png` y `build/icon.ico`.
- Mismos nombres, lienzo y puntos de giro.
- Antes de subirlo:
  - Revisar `docs/arte/hoja.html`.
  - `npm start`, con clic derecho → Gestos → Saludar para ver la mano abierta.
  - Abrir los PNG de 16 y 32 px del `.ico` ampliados y comprobar que no se corta nada.
