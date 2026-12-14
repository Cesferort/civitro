# Civitro

Mascota de escritorio para Windows basada en Civitro, el robot de Civitra. Vive encima de la barra de tareas, se sube a las ventanas, opina sobre lo que haces y enciende la antena cuando anochece, como el alumbrado.

Es una parodia interna para la oficina de desarrollo. No es parte de Civitra ni lo ve ningún cliente.

## Usarlo

Hace falta [Node.js](https://nodejs.org) 20 o superior.

```
npm install
npm start
```

## Generar el instalador

Doble clic en **`Generar instalador.cmd`**. Instala lo necesario la primera vez, compila y abre la carpeta `dist` con `Civitro-Setup-<versión>.exe`.

Desde la terminal es lo mismo:

```
npm run dist
```

También se puede generar en GitHub sin tener nada instalado: pestaña **Actions** → **Instalador** → **Run workflow**. Al terminar, el `.exe` aparece en los artefactos de la ejecución. Si se sube una etiqueta `v*` (por ejemplo `v1.2.0`), además se crea una release con el instalador.

La versión se cambia solo en `package.json`.

## Qué hace

- **Clic**: le das un toque y contesta. Si insistes, se enfada.
- **Doble clic**: voltereta.
- **Arrastrar**: lo coges y lo mueves. Si lo lanzas, sale volando y cae donde pueda.
- **Clic derecho** (o el icono de la bandeja): menú con gestos, silencio durante una hora y ajustes.
- Pasea por la barra de tareas, salta al borde superior de las ventanas, se sienta y se deja llevar si mueves la ventana. Si la cierras, minimizas o tapas, se cae.
- Comenta lo que tienes delante (Visual Studio, Teams, Excel, SQL, Stack Overflow...), la hora y el día de la semana. Solo mira el nombre del programa y el título de la ventana activa; no guarda ni envía nada.
- Reloj astronómico: calcula la puesta y la salida del sol del municipio elegido y enciende la antena y la pantalla de noche.
- Se duerme si no mueves el ratón un rato (bostezando antes) y se esconde cuando hay algo a pantalla completa.
- **Ctrl+Alt+C** lo esconde y lo vuelve a sacar.
- Reuniones: si alguna aplicación está usando el micro o la cámara, se calla o se esconde, según los ajustes.
- Git: vigila los repositorios de `%USERPROFILE%\source\repos` (o la carpeta que elijas) y comenta los commits, merges, rebases, push y force push. Los mensajes tipo «fix» o «wip» tienen trato especial.
- Red local: los Civitro de la misma red se ven entre sí (UDP 41821, difusión). Se saludan al llegar y se chivan de los force push y de los push en viernes por la tarde. La primera vez Windows pregunta por el cortafuegos; basta con permitir redes privadas.
- Disfraces de temporada: gorro en Navidad, sombrero de bruja en Halloween, antifaz en Carnaval y gafas de sol en agosto.
- Gestos sueltos: estornudos, tropiezos al pasear y mirar el reloj a las 13:59 y a las 17:59.

## Ajustes

Clic derecho → **Ajustes…**. Tamaño, siempre encima, disfraces, paseos, subirse a ventanas, atajo de teclado, qué hacer en reuniones, red local y nombre, git y carpeta de repositorios, cuánto habla, sonido, horario de silencio, municipio y ajuste en minutos del reloj astronómico, inicio con Windows.

La configuración se guarda en `%APPDATA%\Civitro\config.json`.

### Frases propias

Clic derecho → **Mis frases…** abre `%APPDATA%\Civitro\frases.json`. Lo que se ponga ahí se suma a las frases de serie, por categoría, y se aplica al guardar sin reiniciar. Ejemplo:

```json
{
  "random": ["¿Alguien ha visto mi grapadora?"],
  "app_teams": ["Otra reunión que podía haber sido un correo."]
}
```

## Estructura

```
src/main/       proceso principal
  main.js       ventanas, bandeja, menú, bucle e IPC
  mover.js      física: suelo, bordes de ventanas, saltos, caídas y arrastre
  win32.js      llamadas a user32/dwmapi/shell32 con koffi
  watcher.js    detecta el programa activo
  meeting.js    micro y cámara en uso
  gitwatch.js   registros de git
  social.js     otros Civitro de la red
  assets.js     arte por piezas, sonidos y frases propias
  sun.js        orto y ocaso
  config.js     configuración
src/renderer/   el personaje (canvas), bocadillos, frases y sonidos
  art/          arte por piezas en SVG (si está completo, sustituye al dibujo por código)
  sounds/       sonidos propios: <nombre>.ogg|wav|mp3 sustituye al sintetizado
src/settings/   ventana de ajustes
build/          icono, script del instalador y afterPack
```

Civitro se dibuja con piezas SVG en `src/renderer/art/`. Cómo están hechas y qué respetar al cambiarlas está en `docs/arte/ARTE.md`, y `docs/arte/hoja.html` las monta todas para revisarlas. Si falta alguna pieza obligatoria se usa el dibujo por código; en Ajustes → Aspecto se ve cuál está en uso.

Los sonidos que se pueden sustituir son: blip, boing, jump, land, whee, poke, lightsOn, lightsOff, grumble, sneeze, yawn, trip, tick y ping.

Las frases están en `src/renderer/lines.js`. Para añadir una basta con meterla en la lista que toque.

## Autores

Javi y César Ferreiro.
