# Arte de Civitro

Civitro se dibuja con piezas SVG sueltas que el programa coloca y gira por sus articulaciones. Este documento describe cómo está hecho el arte actual y qué hay que respetar para cambiarlo o añadir piezas. Las piezas están en `src/renderer/art/`.

## Referencias

- `concept.webp`: estilo, proporciones y colores. El emblema del pecho es el logo de Civitra (`concept-logo.webp`).
- `plantilla.svg`: lienzo con la silueta de cada pieza y sus puntos de giro (cruces rojas).
- `hoja.html`: monta todas las piezas como el programa (reposo, caras, disfraces, paseo, tamaño real e icono). Se abre en el navegador desde el repo.

En dos cosas nos separamos del concept: **no tiene orejas**, y la cabeza es **un monitor**, con una pantalla rectangular 4:3.

## Estilo

- Dibujo plano de dibujos animados. Contorno `#0f2326` de 6–8 px, trazados con curvas y dos o tres tonos por zona: más oscuro abajo y en los laterales, luz arriba.
- Los brillos, siempre dentro de la silueta, recortados con `clipPath` si hace falta.
- Paleta:

  | Zona | Colores |
  |---|---|
  | Cuerpo | `#3a5d5a` / `#2b4846` |
  | Marco de la pantalla | `#86ab9d` / `#a6c6b8` |
  | Pantalla | `#2ea858` → `#16683a` |
  | Manos | `#6e978b` |
  | Logo | `#2f9e44` |
  | Antena y punto del logo | `#f07f2a` |
  | Ojos | `#0b1a1a` con brillo crema |

- En pantalla mide unos 150 px de alto (entre 105 y 240 según el tamaño elegido en Ajustes). Nada de detalles que desaparezcan a ese tamaño.

## Formato

- Un SVG por pieza, todos con `viewBox="0 0 512 768"`, sin `width`/`height` y con fondo transparente.
- Cada pieza en su sitio dentro del lienzo, en pose de reposo: de frente, brazos colgando, piernas rectas y pies en y = 650.
- Izquierda y derecha son las del espectador.
- Sin imágenes incrustadas, texto, `<filter>`, `<foreignObject>` ni scripts.
- Las piezas que giran se solapan 8–10 px en la articulación, para que no se abra una grieta al moverlas.
- `manifest.json` con `{ "activo": true }`. Si falta alguna pieza obligatoria, el programa vuelve al dibujo por código y avisa en la consola de qué falta. En Ajustes → Aspecto se ve cuál de los dos está en uso.

## Piezas de frente (obligatorias)

Entre paréntesis, el punto de giro. Las piezas sin punto se mueven con el cuerpo.

| Archivo | Qué es |
|---|---|
| `pierna_izq`, `pierna_der` | Pierna y bota en una pieza (248,540 · 312,540). Unos 52 de ancho, separadas unos 16 px, con anillos y la puntera de la bota hacia fuera |
| `cadera`, `cuello`, `torso` | El torso lleva el logo en el pecho |
| `brazo_izq`, `antebrazo_izq` | Del hombro al codo (186,404) y del codo a la muñeca (186,464) |
| `mano_izq`, `mano_izq_abierta` | Guante colgando (186,520): puño de unos 46 × 48, y mano abierta de unos 64 de ancho, centrada en la muñeca, con cuatro dedos y el pulgar |
| `hombro_izq` | Esfera del hombro, encima del brazo (186,404) |
| Lo mismo `_der` | 374,406 · 374,466 · 374,522 |
| `cabeza` | Carcasa y marco del monitor, sin pantalla ni cara. Todo lo de la cabeza gira junto en 280,362 |
| `pantalla` | Solo la pantalla verde con su brillo. Va aparte porque el programa la tiñe (arcoíris), la ilumina de noche y la apaga al dormir |
| `antena`, `antena_luz` | Varilla y bola, apagada y encendida (334,150). El halo lo pone el programa |
| `ojos`, `ojos_cerrados`, `ojos_felices`, `ojos_corazon`, `ojos_mareados`, `ojos_sorpresa` | Los dos ojos, con el centro del par en 290,248. Los normales son óvalos negros con brillo; el programa los mueve y los aplasta para parpadear |
| `boca`, `boca_grande`, `boca_o`, `boca_hablar`, `boca_lengua`, `boca_dormido`, `boca_ondulada` | La normal es una sonrisa abierta. Al hablar, `boca_hablar` se alterna con `boca` |

## Disfraces de temporada (opcionales)

Van encima de la cara y giran con la cabeza.

| Archivo | Cuándo | Notas |
|---|---|---|
| `gorro_navidad` | Del 1 de diciembre al 6 de enero | Ribete de pelo que tapa el borde de arriba del monitor; la tela cae hacia la izquierda, lejos de la antena |
| `sombrero_bruja` | Del 25 de octubre al 1 de noviembre | |
| `antifaz` | Semana de Carnaval | |
| `gafas_sol` | Agosto | |
| `gorro_fiesta` | El cumpleaños de cada uno (Ajustes) | Manda sobre los demás |
| `casco_obra` | El día marcado como de despliegue (menú) | Manda sobre los de temporada |
| `sombrero_paja` | Viernes desde la hora de salida (Ajustes) | Solo si no toca otro |

## Paseo en tres cuartos (opcional)

Al caminar se usa una vista en tres cuartos, girada unos 35° hacia la derecha del espectador; el programa la voltea para ir a la izquierda. Se ve el frente del monitor y del torso, algo estrechos, y una franja del lateral a la izquierda.

| Archivo | Qué es | Giro |
|---|---|---|
| `perfil_cabeza` | Carcasa y marco en tres cuartos, sin pantalla, antena ni cara. Frente de x ≈ 214 a 404, lateral de x ≈ 168 a 214 | 280,362 |
| `perfil_pantalla` | La pantalla, centrada en 310,258, de unos 150 × 150 | con la cabeza |
| `perfil_antena`, `perfil_antena_luz` | Como las de frente | 334,150 |
| `perfil_torso` | Torso y cadera, unos 150–160 de ancho, con el logo hacia 300,450 | — |
| `perfil_brazo`, `perfil_antebrazo`, `perfil_mano` | Un brazo dibujado en x = 280 | 280,404 · 280,464 · 280,520 |
| `perfil_pierna` | Una pierna con la bota hacia la derecha, en x = 280 | 280,540 |
| `perfil_ojos`, `perfil_ojos_cerrados`, `perfil_ojos_felices` | Par de ojos centrado en 310,248; el lejano, más estrecho | — |
| `perfil_boca`, `perfil_boca_o`, `perfil_boca_hablar` | Hacia 316,300 | — |
| `perfil_gorro_navidad`, `perfil_sombrero_bruja`, `perfil_antifaz`, `perfil_gafas_sol`, `perfil_gorro_fiesta`, `perfil_casco_obra`, `perfil_sombrero_paja` | Los disfraces girados | — |

Brazos y piernas se dibujan en x = 280 y el programa los lleva a su sitio. El torso tiene que encajar en estos puntos:

- Hombro cercano en 260,404 (delante del torso).
- Hombro lejano en 346,398 (detrás, oscurecido).
- Cadera cercana en 262,540.
- Cadera lejana en 316,540.

Si falta una cara o un disfraz de tres cuartos, el programa estrecha la versión de frente.

## Icono

`icon.png` (512 × 512, transparente) y `build/icon.ico` (16, 24, 32, 48, 64, 72, 96, 128 y 256 px):

- Solo la cabeza con la antena, centrada y con un margen del 6 %.
- A 16 y 32 px, versiones dibujadas aparte: sin brillos, ojos y antena más gruesos y al menos 1 px de margen.
- La bandeja del sistema usa el `.ico`.

## Cómo entregar cambios

- En una rama nueva, con su pull request contra `main`. Nunca directamente en `main`.
- Solo se tocan `src/renderer/art/` y, si cambia el icono, `icon.png` y `build/icon.ico`.
- Mismos nombres, lienzo y puntos de giro. Una pieza nueva que el programa todavía no conozca hay que pedirla antes en el código.
- Antes del PR, revisar `hoja.html` (también a tamaño real) y `npm start`: clic derecho → Gestos, y dejarlo pasear hacia los dos lados.
- `npm test` comprueba que estén todas las piezas obligatorias, que todas usen el lienzo y que no haya archivos con nombres que el programa no conoce. GitHub lo pasa también en el PR.
