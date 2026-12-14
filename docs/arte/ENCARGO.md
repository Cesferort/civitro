# Encargo de arte: Civitro por piezas

Civitro se dibuja ahora por código (`src/renderer/civitro.js`) y queremos sustituirlo por ilustraciones vectoriales. El programa ya sabe cargar el personaje desde archivos SVG sueltos y animarlo él solo: hay que dibujar las piezas por separado, en una posición fija, para que el código las pueda girar por sus articulaciones.

Solo hay que tocar `src/renderer/art/`. El código no.

## Referencias

- `concept.webp`: el personaje tal y como lo queremos. Es la referencia de estilo, proporciones y colores.
- `concept-logo.webp`: el logo de Civitra junto al personaje. El emblema del pecho es este logo.
- `plantilla.svg`: lienzo con la silueta de cada pieza y sus puntos de giro (cruces rojas). Es la referencia de posición y tamaño. Ábrelo en un navegador.

## Estilo

- Dibujo plano de dibujos animados, con contorno grueso y oscuro (`#0f2326`, unos 6–8 px a escala del lienzo) y un sombreado sencillo de dos o tres tonos por zona, como en el concept.
- Paleta orientativa: cuerpo `#3a5d5a` / `#2b4846`, marco de la pantalla `#86ab9d` / `#a6c6b8`, pantalla verde `#25934a` → `#17763a`, manos `#6e978b`, logo verde `#2f9e44`, punto naranja y antena `#f07f2a`, ojos `#0b1a1a` con brillo `#e6dfc4`.
- Tiene que leerse bien pequeño: en pantalla mide unos 250 px de alto. Nada de detalles finos que desaparezcan a ese tamaño.

## Formato

- Un SVG por pieza, **todos con el mismo lienzo**: `viewBox="0 0 512 768"`, sin `width`/`height` fijos, fondo transparente.
- Cada pieza **en la posición exacta de la plantilla**, aunque el resto del lienzo quede vacío. Pose de reposo: de frente, brazos colgando rectos a los lados, piernas rectas, pies apoyados en y = 650.
- Izquierda y derecha son las del espectador (`_izq` es la que queda a la izquierda de la imagen).
- Formas y degradados normales. Sin imágenes incrustadas, sin texto (si hay letras, pasarlas a trazados), sin `<filter>`, sin `<foreignObject>` ni scripts.
- Las piezas que giran deben solaparse un poco por la articulación (el hombro tapa el arranque del brazo, el codo la unión de brazo y antebrazo...), para que no se abra una grieta al moverlas.

## Piezas

Entre paréntesis, el punto de giro en coordenadas del lienzo. Las piezas sin punto no giran solas: se mueven con el cuerpo.

**Cuerpo**

| Archivo | Qué es |
|---|---|
| `pierna_izq.svg` | Muslo, espinilla y bota izquierdos, en una pieza (gira en 248,540) |
| `pierna_der.svg` | Ídem derecha (312,540) |
| `cadera.svg` | Bloque de la cadera |
| `cuello.svg` | Cuello |
| `torso.svg` | Torso con el logo en el pecho |
| `brazo_izq.svg` | Brazo izquierdo, del hombro al codo (gira en 186,404) |
| `antebrazo_izq.svg` | Antebrazo izquierdo, del codo a la muñeca (186,464) |
| `mano_izq.svg` | Mano izquierda cerrada, colgando (186,520) |
| `mano_izq_abierta.svg` | Mano izquierda abierta, dedos separados, palma hacia el espectador, colgando (186,520) |
| `hombro_izq.svg` | Esfera del hombro izquierdo, se dibuja encima del brazo (186,404) |
| `brazo_der.svg`, `antebrazo_der.svg`, `mano_der.svg`, `mano_der_abierta.svg`, `hombro_der.svg` | Ídem derecha (374,406 · 374,466 · 374,522) |

**Cabeza** (todo gira junto en 280,362)

| Archivo | Qué es |
|---|---|
| `cabeza.svg` | Carcasa, orejas y marco claro de la pantalla. Sin la pantalla verde ni la cara |
| `pantalla.svg` | Solo la pantalla verde con su brillo, dentro del marco |
| `antena.svg` | Varilla y bola apagada (bola naranja oscuro, mate). Gira en 334,150 |
| `antena_luz.svg` | Igual, con la bola encendida (naranja claro, con brillo). El halo lo pone el código |

**Cara** (encima de la pantalla; cada archivo lleva los dos ojos o la boca)

| Archivo | Qué es |
|---|---|
| `ojos.svg` | Ojos normales abiertos: óvalos negros grandes con un brillo claro. Centro del par en 290,248. El código los mueve para seguir al ratón y los aplasta para parpadear, así que no hace falta dibujar el parpadeo |
| `ojos_cerrados.svg` | Dormido: dos arcos hacia abajo |
| `ojos_felices.svg` | Contento: dos arcos hacia arriba (^ ^) |
| `ojos_corazon.svg` | Enamorado: dos corazones rosas |
| `ojos_mareados.svg` | Mareado: dos espirales |
| `ojos_sorpresa.svg` | Asustado: ojos más grandes y redondos |
| `boca.svg` | Sonrisa normal |
| `boca_grande.svg` | Sonrisa abierta, contento |
| `boca_o.svg` | Boca en O, sorpresa |
| `boca_hablar.svg` | Boca abierta a media altura. Al hablar se alterna con `boca.svg` |
| `boca_lengua.svg` | Sacando la lengua |
| `boca_dormido.svg` | Línea pequeña y relajada |
| `boca_ondulada.svg` | Línea en zigzag, mareado |

**Accesorios de temporada** (opcionales; van en el marco de la cabeza y giran con ella)

| Archivo | Cuándo |
|---|---|
| `gorro_navidad.svg` | Del 1 de diciembre al 6 de enero |
| `sombrero_bruja.svg` | Semana de Halloween |
| `antifaz.svg` | Semana de Carnaval |
| `gafas_sol.svg` | Agosto |

**De perfil, para caminar** (opcional, segunda fase)

> Sustituido por el paseo en tres cuartos de `REVISION-3.md`, que manda sobre esta tabla.

Mismo lienzo, mirando hacia la **derecha** del espectador. El código lo voltea para caminar hacia la izquierda.

| Archivo | Giro |
|---|---|
| `perfil_cabeza.svg` (carcasa, una oreja, pantalla vista de lado y antena) | 280,362 |
| `perfil_torso.svg` (torso y cadera) | — |
| `perfil_brazo.svg`, `perfil_antebrazo.svg`, `perfil_mano.svg` (solo el brazo cercano; el lejano se dibuja con el mismo arte, más oscuro) | 280,404 · 280,464 · 280,520 |
| `perfil_pierna.svg` (pierna y bota; se usa para las dos) | 280,540 |

## Entrega

1. Los SVG en `src/renderer/art/`, con estos nombres exactos.
2. Un `src/renderer/art/manifest.json` con `{ "activo": true }`. Mientras no exista o falte alguna pieza obligatoria (todas menos accesorios y perfil), el programa sigue usando el dibujo por código y avisa en la consola de qué falta.
3. Para probarlo: `npm install` y `npm start`. Clic derecho → Ajustes → "Aspecto" indica si está usando el arte o el dibujo por código.
4. Si se cambia el icono, `icon.png` (512 × 512, fondo transparente) y `build/icon.ico` (con 16, 32, 48 y 256 px).

Todo en una rama aparte con su pull request, sin tocar nada fuera de `src/renderer/art/`, `icon.png` y `build/icon.ico`.
