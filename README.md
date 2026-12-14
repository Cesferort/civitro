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
- Se duerme si no mueves el ratón un rato y se esconde cuando hay algo a pantalla completa.

## Ajustes

Clic derecho → **Ajustes…**. Tamaño, siempre encima, paseos, subirse a ventanas, cuánto habla, sonido, horario de silencio, municipio y ajuste en minutos del reloj astronómico, inicio con Windows.

La configuración se guarda en `%APPDATA%\Civitro\config.json`.

## Estructura

```
src/main/       proceso principal
  main.js       ventanas, bandeja, menú, bucle e IPC
  mover.js      física: suelo, bordes de ventanas, saltos, caídas y arrastre
  win32.js      llamadas a user32/dwmapi/shell32 con koffi
  watcher.js    detecta el programa activo
  sun.js        orto y ocaso
  config.js     configuración
src/renderer/   el personaje (canvas), bocadillos, frases y sonidos
src/settings/   ventana de ajustes
build/          icono, script del instalador y afterPack
```

El arte nuevo se está haciendo por piezas: el encargo está en `docs/arte/ENCARGO.md` y los archivos van en `src/renderer/art/`.

Las frases están en `src/renderer/lines.js`. Para añadir una basta con meterla en la lista que toque.

## Autores

Javi y César Ferreiro.
