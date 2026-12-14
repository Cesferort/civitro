# Revisión 4: retoques del paseo

La entrega de `arte-3` (PR #2) está bien: el gorro de Navidad por fin parece un gorro, y el paseo en tres cuartos se entiende y se mueve bien, con la cara, la antena y los disfraces propios. Quedan dos retoques pequeños, los dos en el paseo.

## 1. Torso más ancho (`perfil_torso.svg`)

Al lado de la cabeza parece una piruleta: el torso de tres cuartos mide unos 110 de ancho y la cabeza unos 240. De frente la proporción es 180 a 264. En tres cuartos el torso debe medir unos 150–160 de ancho, entre y ≈ 376 e y ≈ 545, ensanchándose sobre todo hacia la izquierda (el lateral visible). Los puntos de enganche no cambian: hombro cercano en 260,404, hombro lejano en 346,398, caderas en 262,540 y 316,540.

## 2. Pantalla aparte (`perfil_pantalla.svg`, nueva)

Al caminar, la pantalla no se pone en arcoíris, no brilla de noche y no se apaga al dormir, porque va pintada dentro de `perfil_cabeza`. De frente sí funciona porque la pantalla es una pieza aparte.

- `perfil_pantalla.svg`: solo la pantalla verde con su brillo, en la misma posición que ahora dentro de la cabeza.
- `perfil_cabeza.svg`: igual que ahora, pero sin la pantalla verde (el marco se queda).

## Cómo entregarlo

En la misma rama `arte-3`, como un commit nuevo del PR #2. Solo `src/renderer/art/`.
