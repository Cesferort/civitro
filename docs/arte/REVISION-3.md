# Revisión 3: gorro de Navidad y paseo

El resto del personaje está aprobado y ya está en `main`. Esta ronda es solo para dos cosas que se ven mal en el programa: el gorro de Navidad y el paseo de lado. Lo demás no se toca.

Para comprobarlo, `docs/arte/hoja.html` tiene ahora una sección «Paseo en tres cuartos» que monta las piezas igual que el programa.

## 1. Gorro de Navidad (`gorro_navidad.svg`)

Ahora parece un cucurucho de fiesta puesto en equilibrio encima de la cabeza: pequeño, rígido y sin peso. Tiene que ser un gorro de Papá Noel de verdad, puesto:

- **Encajado en la cabeza**: el ribete blanco abraza el borde superior de la carcasa de lado a lado, de x ≈ 146 a x ≈ 414 y de y ≈ 132 a y ≈ 178. Tiene que tapar el canto de arriba del monitor; ahora solo lo toca.
- **Ribete de pelo**: grueso (unos 40 px), con el borde ondulado como algodón y un sombreado crema por abajo. No un rectángulo redondeado.
- **Cuerpo de tela blando**: sale del ribete, sube un poco y cae doblado hacia la **izquierda**, lejos de la antena (que nace en 334,150). La punta cuelga por el lado izquierdo de la cabeza, hacia x ≈ 120, y ≈ 170, con la borla al final.
- **Volumen**: rojo `#d63b3b` con una sombra más oscura en el pliegue y un brillo suave, siempre dentro de la silueta. Contorno como el resto del personaje.
- **La antena no debe atravesarlo**: el cuerpo del gorro va a la izquierda de x ≈ 310, para que la antena salga limpia por detrás del ribete.

Se dibuja encima de la cara y gira con la cabeza en 280,362.

## 2. Paseo en tres cuartos (todas las piezas `perfil_*`)

El perfil estricto no funciona: un monitor visto de canto es una tabla estrecha y la cara aplastada no se entiende. Hay que rehacerlo en **tres cuartos**, girado unos 35° hacia la **derecha** del espectador. Se ve el frente del monitor y del torso, algo estrechos, y una franja del lateral a la izquierda. El programa lo voltea para caminar hacia la izquierda.

Mismos nombres de siempre más algunos nuevos, en el mismo lienzo de 512 × 768.

**Cuerpo**

| Archivo | Qué es | Giro |
|---|---|---|
| `perfil_cabeza.svg` | Carcasa, marco y pantalla verde en tres cuartos. **Sin antena ni cara.** Frente del monitor de x ≈ 214 a x ≈ 404 y lateral visible de x ≈ 168 a x ≈ 214, de y ≈ 146 a y ≈ 360. Pantalla en el frente, centrada en 310,258, de unos 150 × 150 | 280,362 (con el cuerpo) |
| `perfil_antena.svg` | Varilla y bola apagada, como `antena.svg` | 334,150 |
| `perfil_antena_luz.svg` | Igual, con la bola encendida | 334,150 |
| `perfil_torso.svg` | Torso y cadera en tres cuartos, con el logo desplazado a la derecha (hacia 300,450) y algo ovalado | — |
| `perfil_brazo.svg`, `perfil_antebrazo.svg`, `perfil_mano.svg` | Un brazo dibujado colgando en x = 280, como ahora. La mano, cerrada y del tamaño del puño de frente | 280,404 · 280,464 · 280,520 |
| `perfil_pierna.svg` | Una pierna con bota, en x = 280, como ahora. La bota apunta a la derecha | 280,540 |

El programa coloca los brazos y las piernas. Las piezas se dibujan en x = 280 y el torso tiene que estar dibujado para que encajen en estos puntos:

- **Brazo cercano** (delante del torso): hombro en 260,404.
- **Brazo lejano** (detrás del torso, oscurecido por el programa): hombro en 346,398.
- **Pierna cercana** (delante): cadera en 262,540.
- **Pierna lejana** (detrás, oscurecida): cadera en 316,540.

**Cara**: se pinta encima de la pantalla y la mueve el programa. El par de ojos va centrado en 310,248; el ojo lejano, a la derecha, un poco más estrecho que el cercano.

| Archivo | Qué es |
|---|---|
| `perfil_ojos.svg` | Ojos normales, mismo estilo que `ojos.svg`. El programa los aplasta para parpadear |
| `perfil_ojos_cerrados.svg` | Arcos hacia abajo |
| `perfil_ojos_felices.svg` | Arcos hacia arriba |
| `perfil_boca.svg` | Sonrisa abierta, como `boca.svg`, centrada hacia 316,300 |
| `perfil_boca_o.svg` | Boca en O |
| `perfil_boca_hablar.svg` | Boca a media altura; al hablar se alterna con `perfil_boca` |

**Disfraces en tres cuartos**: encima de `perfil_cabeza`, con la misma forma que los de frente pero girados.

| Archivo |
|---|
| `perfil_gorro_navidad.svg` (con la caída hacia atrás, a la izquierda) |
| `perfil_sombrero_bruja.svg` |
| `perfil_antifaz.svg` |
| `perfil_gafas_sol.svg` |

## Cómo entregarlo

- Rama nueva `arte-3` desde `main` actualizado, con su PR. No hacer commit en `main`.
- Solo se tocan archivos de `src/renderer/art/`. Esta vez el icono no cambia.
- Antes de subirlo:
  - Revisar en `docs/arte/hoja.html` las secciones «Disfraces» y «Paseo en tres cuartos», a tamaño grande y a tamaño real.
  - `npm start`, con clic derecho → Pasear activado, y mirar cómo camina hacia los dos lados.
