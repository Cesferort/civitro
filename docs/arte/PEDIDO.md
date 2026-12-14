# Pedido de arte: tres disfraces nuevos

Las reglas de siempre están en `ARTE.md`: lienzo, estilo, paleta, nombres y cómo entregar. Esto es solo lo que falta.

Civitro ha pasado a ser más pequeño: ahora mide unos 150 px de alto en pantalla, y puede bajar a unos 105. Los disfraces tienen que leerse a ese tamaño: formas grandes, pocos detalles y el contorno de siempre.

Mientras no estén, el programa los dibuja por código de forma provisional.

## Piezas

Seis SVG nuevos en `src/renderer/art/`, de frente y en tres cuartos:

| Frente | Paseo | Cuándo sale | Cómo es |
|---|---|---|---|
| `gorro_fiesta` | `perfil_gorro_fiesta` | En el cumpleaños | Cucurucho de cumpleaños de cartulina, azul `#3d7be0` con lunares amarillos `#f2c94c`, borla rosa `#e2557b` en la punta y la goma bajo la barbilla insinuada. Algo ladeado, apoyado en la mitad izquierda del borde superior del monitor (x ≈ 190–300). La antena (334,150) queda libre |
| `casco_obra` | `perfil_casco_obra` | Día de despliegue | Casco de obra amarillo `#f2c230` con la cresta central y una visera corta delante, encajado sobre el borde de arriba del monitor (x ≈ 140–420, desde y ≈ 100). La antena sale por un agujero del casco: el casco no tapa la bola |
| `sombrero_paja` | `perfil_sombrero_paja` | Viernes por la tarde | Sombrero de paja de ala ancha, `#e8c872` con trama suave y cinta roja `#d63b3b`, un poco echado hacia atrás. El ala puede sobresalir a los lados del monitor; la antena atraviesa el ala |

Los de tres cuartos siguen el giro del paseo (unos 35° hacia la derecha del espectador) y van centrados en la pantalla del paseo (310,258), igual que `perfil_gorro_navidad`.

## Comprobar antes del PR

- En `hoja.html`, secciones «Disfraces» y «Paseo en tres cuartos», también a tamaño real.
- `npm test` en verde.
- En `npm start` se ven poniendo el cumpleaños de hoy en Ajustes, marcando «Hoy hay despliegue» en el menú o un viernes desde la hora de salida.

## Entrega

En la rama `arte-5`, creada desde `main` actualizado, con su PR contra `main`. Solo `src/renderer/art/`.
