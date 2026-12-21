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

`npm test` pasa las pruebas (reloj astronómico, fechas de los disfraces, arte completo y bien formado, logros, portapapeles y necesidades de la mascota). GitHub las pasa en cada push y en cada PR, y también antes de generar el instalador.

Para que Windows no avise al instalarlo hay que firmar el instalador. Basta con añadir al repo dos secretos de Actions: `CSC_LINK`, con el certificado `.pfx` de la empresa en base64, y `CSC_KEY_PASSWORD`, con su contraseña. Sin ellos se genera sin firmar, como hasta ahora.

## Qué hace

- **Clic**: le das un toque y contesta. Si insistes, se enfada.
- **Doble clic**: voltereta.
- **Arrastrar**: lo coges, patalea y lo mueves. Si lo lanzas, sale volando, cae donde pueda y, si llega con fuerza al suelo, rebota.
- **Clic derecho** (o el icono de la bandeja): menú con gestos, silencio durante una hora y ajustes.
- Pasea por la barra de tareas, salta al borde superior de las ventanas, se sienta y se deja llevar si mueves la ventana. Si la cierras, minimizas o tapas, se cae.
- Comenta lo que tienes delante (Visual Studio, Teams, Excel, SQL, Stack Overflow...), la hora y el día de la semana. Solo mira el nombre del programa y el título de la ventana activa; no guarda ni envía nada.
- Reloj astronómico: calcula la puesta y la salida del sol del municipio elegido y enciende la antena y la pantalla de noche.
- Se duerme si no mueves el ratón un rato (bostezando antes) y se esconde cuando hay algo a pantalla completa.
- **Ctrl+Alt+C** lo esconde y lo vuelve a sacar.
- Reuniones: si alguna aplicación está usando el micro o la cámara, se calla o se esconde, según los ajustes.
- Git: vigila los repositorios de `%USERPROFILE%\source\repos` (o la carpeta que elijas) y comenta los commits, merges, rebases, push y force push. Los mensajes tipo «fix» o «wip» tienen trato especial.
- Red local: los Civitro de la misma red se ven entre sí (UDP 41821, difusión). Se saludan al llegar y se chivan de los force push y de los push en viernes por la tarde. La primera vez Windows pregunta por el cortafuegos; basta con permitir redes privadas.
- Mensajes de la oficina: **Ctrl+Alt+M** (o el menú) abre una caja para escribir. Todos los Civitro de la red lo dicen en su bocadillo como «Alguien dice: …», sin el nombre de quien lo manda. Si estás en una reunión, en silencio o con Civitro escondido, lo dice después. Los últimos se ven en el menú. Va sin cifrar por la red local, igual que el resto de avisos.
- Saludos a un compañero: en el menú **En la red**, cada Civitro tiene un submenú para mandarle un «👋 ¡Hola!», «☕ ¿Un café?», «🍽️ ¿Comemos?» y alguno más. Le llega con tu nombre y solo a él.
- Pomodoro: en el menú se empieza uno (25 minutos de foco y 5 de descanso, se cambia en Ajustes). Durante el foco no habla por su cuenta y deja los mensajes de la oficina para después.
- Recordatorios: **Recordarme algo…** abre la cajita con un desplegable de tiempo. Se pueden cancelar desde el menú. Se pierden si se cierra Civitro.
- Mascota: tiene comida, energía y humor. Se le da de comer (pilas, café o galleta) desde el menú, y en **Cómo está** se ven las barras. Si pasa hambre, está agotado o nadie le hace caso, lo dice. Duerme para recuperar energía.
- Minijuego: **Jugar a la pelota**. Civitro la lanza y hay que darle con clics para que no toque el suelo. Guarda el récord.
- Logros: siete logros (clics, mensajes, pomodoros, pelota, comidas, push y días de uso). Cada uno desbloquea un disfraz que se puede llevar cualquier día desde **Logros**.
- Equipo: avisa si la CPU pasa un minuto por encima del 90 %, si la memoria está casi llena o si la batería del portátil baja del 15 %. Como mucho, un aviso cada media hora.
- Portapapeles: comenta si copias un error (excepciones, trazas, SQLSTATE…) o un texto todo en mayúsculas. Lo copiado no se guarda ni sale del equipo.
- Voz: en Ajustes se elige si al hablar suenan pitidos (lo de siempre) o su voz. La voz es [Piper](https://github.com/rhasspy/piper), una voz neuronal en español (davefx) que funciona en el propio equipo, sin internet ni cuentas. Va dentro del instalador; desde el código hay que descargarla una vez con `npm run piper` (unos 85 MB, a `vendor/`, que no se sube al repo). Si Piper no está o falla, usa las voces de Windows (Helena, Laura, Pablo…). La primera frase tarda unos segundos, mientras carga la voz. Se calla en reuniones, en horario de silencio, durante el pomodoro y con el sonido apagado. Si un equipo no tiene voces en español, se añaden en Configuración → Hora e idioma → Voz.
- Pelota: cuando alguien hace push, a los demás Civitro de la red les llega una pelota que les rebota en la cabeza.
- Disfraces: gorro en Navidad, sombrero de bruja en Halloween, antifaz en Carnaval, gafas de sol en agosto, gorro de fiesta en tu cumpleaños, casco el día de despliegue (se marca en el menú) y sombrero de paja los viernes desde la hora de salida.
- Gestos sueltos: estornudos, tropiezos al pasear y mirar el reloj a las 13:59 y a las 17:59.
- Momentos del día: bosteza si llegas antes de las 8:30, protesta si a las 14:30 sigues sin comer y baila a la hora de salida del viernes.
- Pausas: tras 55 minutos seguidos de teclado y ratón (se cambia en Ajustes) se estira y propone parar. Cinco minutos sin tocar nada cuentan como descanso.
- GitHub: avisa cuando hay versión nueva de Civitro (en el menú aparece el enlace para descargarla), cuando falla o se arregla un build tuyo en los repos que tengas en local y cuando te piden revisar un PR o te aprueban uno. Usa el token de la CLI de GitHub (`gh auth login`) o el que pongas en Ajustes, que se guarda cifrado. El repo de Civitro es privado, así que sin token no puede saber si hay versión nueva.

## Ajustes

Clic derecho → **Ajustes…**. Tamaño, siempre encima, disfraces, paseos, subirse a ventanas, atajo de teclado, qué hacer en reuniones, red local y nombre, mensajes de la oficina, mascota y pomodoro, avisos del equipo y del portapapeles, git y carpeta de repositorios, cumpleaños, salida de los viernes, pausas, avisos y token de GitHub, cuánto habla, sonido, voz, horario de silencio, municipio y ajuste en minutos del reloj astronómico, inicio con Windows.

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
  github.js     versión nueva, builds y PR
  social.js     otros Civitro de la red
  pomodoro.js   pomodoro y recordatorios
  pet.js        comida, energía y humor
  achievements.js logros y disfraces que desbloquean
  system.js     CPU y memoria
  clipwatch.js  errores y mayúsculas en el portapapeles
  assets.js     arte por piezas, sonidos y frases propias
  parts.js      lista de piezas del arte
  sun.js        orto y ocaso
  config.js     configuración
src/renderer/   el personaje (canvas), bocadillos, frases y sonidos
  art/          arte por piezas en SVG (si está completo, sustituye al dibujo por código)
  sounds/       sonidos propios: <nombre>.ogg|wav|mp3 sustituye al sintetizado
  calendar.js   qué disfraz toca cada día
src/chat/       caja para escribir mensajes a la oficina
src/settings/   ventana de ajustes
test/           pruebas (npm test)
build/          icono, script del instalador y afterPack
```

Civitro se dibuja con piezas SVG en `src/renderer/art/`. Cómo están hechas y qué respetar al cambiarlas está en `docs/arte/ARTE.md`, y `docs/arte/hoja.html` las monta todas para revisarlas. Si falta alguna pieza obligatoria se usa el dibujo por código; en Ajustes → Aspecto se ve cuál está en uso.

Los sonidos que se pueden sustituir son: blip, boing, jump, land, whee, poke, lightsOn, lightsOff, grumble, sneeze, yawn, trip, tick y ping.

Las frases están en `src/renderer/lines.js`. Para añadir una basta con meterla en la lista que toque.

## Autores

Javi y César Ferreiro.
