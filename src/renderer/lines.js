// Lo que dice Civitro. {mins} y {app} se sustituyen al decirlo.
const LINES = {
  hello: [
    'Ya estoy aquí. Que no cunda el pánico.',
    'He vuelto. ¿Alguien ha tocado producción mientras no estaba?',
    'Arrancado con 3 warnings y 0 errores. Lo damos por bueno, como siempre.',
    'Hola. Vengo a supervisar. Sin criterio ninguno, pero a supervisar.',
    'Buenos días. O buenas tardes. Yo vivo en horario nocturno.',
  ],

  poke: [
    '¿Sí?',
    'Dime.',
    'Eso es mi pantalla, no un botón.',
    '¿Me has abierto una incidencia o qué?',
    'Clic recibido. Lo vemos en el próximo sprint.',
    'Si buscas el botón de desplegar, no soy yo.',
    '¿Esto va a ser una reunión? Porque no tengo agenda.',
    'Hola. Soy el soporte de primer nivel. No sé nada.',
    '¿Has probado a apagarme y encenderme? Yo tampoco.',
  ],
  poke2: [
    'Ya te he oído.',
    'Esto lo saco en la retro.',
    'Vale, prioridad alta. Como todo.',
    'Clicas igual que un cliente pidiendo un informe para ayer.',
    'Cada clic que me das apaga una farola en Albacete.',
  ],
  poke3: [
    'Te voy a abrir un ticket. Severidad crítica.',
    'Esto es acoso laboral a un periférico.',
    'Me estás haciendo un test de carga, ¿verdad?',
    'Límite de clics superado. Vuelve a intentarlo en 60 segundos.',
    'Sigue así y me paso a la competencia. Tienen mejores sillas.',
  ],

  drag: [
    '¡Eh! ¡Que no tengo seguro!',
    'Esto no venía en el pliego.',
    '¿A dónde me llevas? ¿A otra reunión?',
    'Mudanza sin avisar. Muy de esta empresa.',
    'Con cuidado, que soy el único que trabaja aquí.',
  ],
  thrown: [
    '¡Despliegue a producción sin tests!',
    '¡Así no se sube nada a producción!',
    '¡Viernes por la tarde, seguro!',
    '¡Esto en el curso de riesgos laborales no venía!',
  ],
  landHard: [
    'Aterrizaje... funcional.',
    'Estoy bien. Algún píxel suelto, nada más.',
    'Ha dolido. Pero no lo reporto, que luego hay que rellenar un formulario.',
    'Rollback del orgullo completado.',
    'Sin daños. Lo que se rompa ya lo arreglará mantenimiento.',
  ],

  climb: [
    'Me subo a supervisar desde arriba. Como los jefes.',
    'Voy arriba, que hay mejor cobertura.',
    'Subiendo de nivel. Sin subir de sueldo.',
    'Desde ahí arriba se ve todo el backlog. Qué miedo.',
    'Voy a ver esta ventana por encima. Por encima, como las revisiones de código.',
  ],
  sit: [
    'Aquí sentado, como una farola: sin hacer nada pero dando ambiente.',
    'Esta ventana es más cómoda que las sillas de la oficina.',
    'Desde aquí también se nota que no has hecho commit.',
    'Me quedo aquí. Si me necesitas, mueve la ventana con cuidado.',
  ],
  ride: [
    '¡Wiii! ¡Otra vez!',
    'Esto es mejor que el ascensor del edificio.',
    'Transporte gratuito. Lo apunto como dieta.',
  ],
  fall_gone: [
    '¿Quién ha cerrado la ventana? ¡Estaba yo encima!',
    'Ventana cerrada con usuario dentro. Gran experiencia de usuario.',
    'Me habéis quitado el suelo. Literalmente.',
  ],
  fall_covered: [
    'Me habéis tapado. Como a los bugs antes de una demo.',
    'Vale, ya me bajo, no hace falta empujar.',
  ],
  fall_shaken: [
    '¡Eso ha sido a propósito!',
    '¡Sacudir la ventana no arregla nada! Lo sé por experiencia.',
  ],
  fall_missed: [
    'Calculé mal el salto. Como las estimaciones.',
    'Ups. Ese salto estaba estimado en un punto de historia.',
  ],
  fall_edge: ['Ups, se acabó la ventana.'],
  walk: [
    'Voy a estirar los servos.',
    'Paseíto por la barra de tareas, que es mi Gran Vía.',
    'Voy a ver si la papelera sigue viva.',
    'Ronda de inspección. Todo apagado, todo correcto.',
  ],

  wake: [
    '¡Estaba compilando! Con los ojos cerrados, pero compilando.',
    'No estaba dormido. Estaba en modo de bajo consumo, como las farolas a las tres de la mañana.',
    '¿Ya es la daily?',
    'Ay. Soñaba que el cliente aprobaba el presupuesto a la primera.',
  ],

  lightsOn: [
    'Anochece. Enciendo, como manda el reloj astronómico.',
    'Encendido del alumbrado. Hoy sin incidencias. De momento.',
    'Se hace de noche. Lo único que llega a su hora en toda la empresa.',
    'Encendemos. Que alguien avise al ayuntamiento antes de que llamen ellos.',
  ],
  lightsOff: [
    'Amanece. Apago para ahorrar, que luego sale en la factura.',
    'Fin de la noche. No se ha fundido ninguna farola. Que se sepa.',
    'Apago la antena. Otra noche sin que nadie me dé las gracias.',
  ],

  app_vscode: [
    'VS Code otra vez. Cuarenta extensiones y ninguna arregla el bug.',
    'Lo que escribas hoy lo vas a mantener tú dentro de un año. Lo siento.',
    'Si el linter se queja es porque te quiere.',
  ],
  app_cursor: [
    'Cursor. A ver hoy quién programa a quién.',
    'Yo también sé autocompletar: «en mi máquina funciona».',
  ],
  app_vs: [
    'Visual Studio. Ve a por un café mientras abre la solución.',
    'Está indexando. Te da tiempo a ir a por un café. Y a tostarlo.',
    'Recompilar todo no es una estrategia de depuración. Bueno, a veces sí.',
  ],
  app_rider: ['Un IDE de JetBrains. Qué nivel. ¿Te sobra RAM o qué?'],
  app_teams: [
    'Teams. Prepárate para el «se te oye entrecortado».',
    'Una reunión que podría haber sido un correo, ¿a que sí?',
    'Acuérdate de silenciar el micro antes de decir lo que piensas.',
    'Si preguntan, estabas compartiendo pantalla.',
  ],
  app_outlook: [
    'Correo. El arte de escribir «según mi anterior email» sin que se note el rencor.',
    'Bandeja de entrada a rebosar. Ganas de leerla, a cero.',
    'Ese «responder a todos», piénsalo dos veces.',
  ],
  app_excel: [
    'Excel. La base de datos oficial de los ayuntamientos.',
    'Otro Excel de inventario de luminarias. Con celdas combinadas, seguro.',
    'Ese Excel tiene una macro de 2009 que nadie se atreve a tocar.',
  ],
  app_word: [
    'Word. ¿Documentación? ¿Aquí? Me emociono.',
    'Un Word. Seguro que es una memoria técnica para una licitación.',
  ],
  app_powerpoint: [
    'PowerPoint. Pon una diapositiva de «Visión 2030» y nadie hará preguntas.',
    'Diapositivas. Cuantas más flechas, más estratégico parece.',
  ],
  app_terminal: [
    'Terminal. Lee lo que escribes antes de darle a Enter. Por todos.',
    'Si vas a escribir rm -rf, avísame y me bajo.',
    'Pantalla negra con letras. Así es como nos ven los de comercial: hackers.',
  ],
  app_sql: [
    'SQL directo contra producción, ¿no? Pon el WHERE. Por favor, pon el WHERE.',
    'Un UPDATE sin WHERE es una forma de vida.',
    'Consultando la base de datos. Ojalá tenga índices. Ojalá.',
  ],
  app_postman: ['Postman. Probando la API con «test123». Un clásico.'],
  app_docker: ['Docker: «en mi máquina funciona», ahora en contenedores.'],
  app_remote: [
    'Escritorio remoto. Dime que no es el servidor de producción.',
    'Cuidado con lo que reinicias ahí, que hay farolas encendidas en media España.',
  ],
  app_notepad: ['El bloc de notas. Ahí guardas las contraseñas, ¿verdad? No me lo digas.'],
  app_taskmgr: ['Administrador de tareas. Si me cierras, vuelvo. Arranco con Windows.'],
  app_music: ['Música para programar. O para no oír la reunión de al lado.'],
  app_whatsapp: ['WhatsApp. ¿El grupo de la oficina o el del pádel?'],
  app_slack: ['Slack. Otro canal más para no leer.'],
  app_git: ['Commits llamados «fix», «fix2» y «ahora sí». Te conozco.'],
  app_calc: ['La calculadora. Para estimar horas, supongo. Multiplica por tres.'],
  app_paint: ['Paint. Diseño de UX en estado puro.'],
  app_figma: ['Figma. Cuando lo implementemos se parecerá un 60 %. Con suerte.'],
  app_ftp: ['FileZilla. Desplegando a mano en pleno siglo XXI. Respeto.'],
  app_conflict: [
    'Conflicto de merge. Elige: lo tuyo, lo suyo o llorar.',
    'Un conflicto de merge. Acepta los dos cambios y reza.',
  ],
  app_stackoverflow: [
    'Stack Overflow. La buena es la segunda respuesta, no la aceptada.',
    'Copia el código, pero lee los comentarios. Ahí está el drama.',
  ],
  app_pr: [
    'Una pull request. Que no sea de 3.000 líneas, por favor.',
    'Revisando una PR. Pon «LGTM» con confianza, nadie la lee entera.',
  ],
  app_tickets: [
    'Tickets. Ese bloqueante lleva bloqueado desde marzo.',
    'El backlog crece más rápido que el parque de LED.',
  ],
  app_ai: [
    'Preguntándole a una IA. Yo también soy un robot y nadie me pregunta nada.',
    'Otro asistente. ¿Y yo qué? ¿Soy decoración?',
    'Dile que eres de una empresa de alumbrado, a ver qué se inventa.',
  ],
  app_localhost: [
    'Localhost. Ahí todo funciona y todo es bonito.',
    'En local va. Apúntalo, que luego nadie se lo cree.',
  ],
  app_civitra: [
    '¡Civitra! Mi casa. Trátala bien.',
    'Si encuentras un bug en Civitra, es una funcionalidad. Lo pone en el contrato.',
    'Cuántas luminarias. Y ninguna me ha invitado a cenar.',
  ],
  app_github: ['GitHub. Pásate por las issues, que se sienten solas.'],
  app_youtube: ['YouTube. ¿Tutorial o vídeos de gatos? No juzgo. Bueno, un poco.'],
  app_jobs: [
    '¿LinkedIn? ¿Buscando nuevos retos? Lo apunto.',
    '¿Mirando ofertas? Tranquilo, no se lo digo a nadie. A casi nadie.',
  ],
  app_shopping: ['¿De compras en horario laboral? Lo apunto como estudio de mercado.'],
  app_sports: ['Prensa deportiva. Productividad en pausa.'],
  app_maps: ['Mapas. ¿Buscando la farola fundida de la calle Mayor?'],
  app_social: ['Redes sociales. «Cinco minutos», dijiste.'],
  app_wikipedia: ['Wikipedia. Empezaste buscando «vapor de sodio» y vas por los Habsburgo.'],
  app_tender: ['Una licitación. Que el pliego no pida 25 años de experiencia en LED.'],

  appLong: [
    'Llevas {mins} minutos en {app}. ¿Necesitas ayuda o un abrazo?',
    '{mins} minutos seguidos en {app}. Levántate y bebe agua. Lo dice riesgos laborales, no yo.',
    '{mins} minutos en {app}. Parpadea, que yo lo hago gratis.',
  ],

  random: [
    'Dato: una farola LED gasta menos que la cafetera. Y trabaja más horas.',
    '¿Sabías que el reloj astronómico es lo único puntual de esta oficina?',
    'Si una farola parpadea en el bosque y nadie abre incidencia, ¿está averiada?',
    'Estoy pensando en pedir un aumento. En voltios.',
    'Dicen que en la próxima versión me ponen IA. Ya tengo miedo.',
    'Hoy estoy en modo vapor de sodio: naranja y un poco apagado.',
    'Recordatorio: hacer commit no es hacer copia de seguridad.',
    'La documentación está en la cabeza de alguien que se fue en 2019.',
    'Cuando el cliente dice «es un cambio pequeñito», una farola llora.',
    'Yo no tengo bugs. Tengo comportamientos no documentados.',
    'Estimación: dos días. Realidad: también dos días, pero de otro mes.',
    'Si llama el ayuntamiento, no estoy. Soy un dibujo.',
    'Algún día me harán un test unitario. Sueño con ello.',
    'Mi antena capta cosas. Cosas como ese TODO de 2021.',
    'Las luminarias no se quejan. Por eso las quiero.',
    'En producción no se toca nada en viernes. Ni en martes, si me apuras.',
    'Telegestión: el arte de apagar una farola desde una silla.',
    'Me han dicho que soy la mascota oficial. Nadie me ha enseñado el contrato.',
  ],
  monday: [
    'Lunes. Tengo la antena a medio gas.',
    'Es lunes. Hoy no se toma ninguna decisión importante. Ni pequeña.',
  ],
  friday: [
    'Es viernes. Ni se te ocurra desplegar.',
    'Viernes por la tarde: el momento perfecto para no tocar nada.',
  ],
  lunch: ['¿Comemos? Yo me conformo con 5 voltios.', 'Hora de comer. El tupper no se calienta solo.'],
  late: [
    '¿Horas extra? Ojalá pagadas.',
    'Ya es tarde. Las farolas trabajan de noche; tú no hace falta.',
  ],
  early: ['Qué pronto. ¿Te has caído de la cama o hay subida a producción?'],

  back: [
    'Has vuelto. {mins} minutos. ¿Café o reunión?',
    'Ah, estás vivo. Iba a abrirte una incidencia por inactividad.',
  ],
  unlock: [
    'Bienvenido. Han sido {mins} minutos. No ha pasado nada. Creo.',
    'Ya estás aquí. Durante {mins} minutos he sido yo el responsable de todo.',
  ],
  resume: ['Uf, me había suspendido. ¿Qué me he perdido?'],
  second: [
    'Ya estoy abierto, ¿eh? Uno solo, que no somos un microservicio.',
    'No hace falta abrirme dos veces. Con una ya molesto bastante.',
  ],
  muted: ['Vale, me callo una hora. Pero lo apunto.'],
  flip: ['¡Tachán!', 'Esto en la demo queda genial.'],
  dance: ['Bailando como cuando compila a la primera.'],
  test: ['Probando, probando. ¿Se me oye?', 'Esto es una prueba. Si fuera real, sería un bug.'],

  peer_hello: [
    'Ha llegado {name}. Ya somos más para no hacer nada.',
    '{name} acaba de encender a su Civitro. Le saludo de tu parte.',
    'Otro Civitro en la red: el de {name}. Que no se crea más guapo que yo.',
    '{name} se ha conectado. Mirad todos ocupados.',
  ],
  peer_bye: [
    '{name} se ha ido. ¿A comer o a por otra oferta?',
    'Se ha desconectado el Civitro de {name}. Descanse en paz. Hasta mañana.',
  ],
  peer_fridaypush: [
    '{name} acaba de hacer push en {repo}. Un viernes. Preparad las palomitas.',
    'Atención: {name} ha subido cambios a {repo} un viernes por la tarde. Yo no he visto nada.',
  ],
  peer_forcepush: [
    '{name} ha hecho un force push en {repo}. Alguien va a perder la mañana.',
    'Force push de {name} en {repo}. Rezad por vuestras ramas.',
  ],
  peer_ball: [
    '¡Pelotazo de {name}! Ha hecho push y me lo celebra en la cabeza.',
    '{name} ha subido algo y me ha pasado la pelota. Ahora me toca a mí, supongo.',
    'Me ha dado la pelota de {name}. Si hace push, que no apunte a la pantalla.',
  ],
  peer_thrown: [
    '{name} acaba de lanzar a su Civitro por los aires. Esto lo va a saber RRHH.',
    'Me dicen que {name} maltrata a su Civitro. Yo solo informo.',
  ],

  git_commit: [
    'Commit en {repo}. Bien. Ahora el push, que si no no cuenta.',
    'Otro commit. El historial de {repo} te lo agradece.',
  ],
  git_fix: [
    '«fix». Muy descriptivo. El tú del futuro te va a odiar.',
    'Un commit llamado «fix». ¿Fix de qué? Nunca lo sabremos.',
  ],
  git_wip: ['WIP. O sea, que no funciona pero había que irse.', 'Un WIP. Que no llegue a main, por favor.'],
  git_lazy: [
    'Ese mensaje de commit es un crimen.',
    'Mensaje de commit de tres letras. Arqueólogos del futuro, lo siento.',
  ],
  git_finally: ['«Ahora sí». Llevo contados tres «ahora sí» esta semana.', 'Por fin, dice. Ya veremos.'],
  git_novel: ['Eso no es un mensaje de commit, es una novela por entregas.'],
  git_revert: ['Un revert. Hacemos como que no ha pasado nada.', 'Revertido. Nadie lo sabrá. Bueno, git sí.'],
  git_amend: ['Commit retocado. Como si nadie lo hubiera visto.'],
  git_merge: ['Merge hecho. Que no haya conflictos escondidos.', 'Fusionado. Ahora a ver si compila.'],
  git_rebase: ['Rebase terminado. Historia reescrita. Muy de vencedores.'],
  git_reset: ['¿Reset a HEAD~? Algo no salió como esperabas, ¿eh?'],
  git_push: ['Push hecho. Ya no hay vuelta atrás.', 'Subido. Que la integración continua se apiade de ti.'],
  git_friday: [
    '¿Push en viernes por la tarde? Valiente.',
    'Has hecho push un viernes. Lo he comunicado a la red, por transparencia.',
  ],
  git_forcepush: [
    'Force push. Espero que sepas lo que haces.',
    'Force push. Acabo de oír llorar a un compañero.',
  ],
  'git_checkout-main': ['De vuelta en main. Pisa con cuidado.'],

  meetingOn: ['Uy, micro abierto. Me callo.', 'Reunión detectada. Modo mueble activado.'],
  meetingOff: ['¿Ya ha acabado la reunión? ¿Se ha decidido algo? Lo suponía.', 'Fin de la reunión. Puedo volver a hablar.'],

  watch: [
    '17:59. Un minuto. Que nadie me hable.',
    'Las seis menos uno. Es el minuto más largo del día.',
  ],
  watchLunch: ['Las dos menos uno. Huele a tupper.'],
  sneeze: ['¡Achís! Perdón, polvo en los ventiladores.', '¡Achís! Creo que he pillado un virus. Uno de los de verdad, no de ordenador.'],
  yawn: ['Uaaah... Qué sueño da este código.', 'Me estoy quedando frito. Literalmente no, espero.'],
  trip: ['¡Ups! ¿Quién ha dejado ese icono ahí?', 'Nadie ha visto eso.', 'Tropiezo controlado. Como los despliegues.'],

  season_navidad: [
    '¿Te gusta el gorro? Me lo ha puesto RRHH para la foto de la cena.',
    'Por Navidad pido una semana sin incidencias. Y un aumento.',
    'En Navidad las farolas se ponen guapas. Yo también lo intento.',
  ],
  season_halloween: ['Buuu. ¿Qué da más miedo, yo o el código heredado?'],
  season_carnaval: ['Voy disfrazado de robot que no hace nada. Muy logrado, ¿eh?'],
  season_verano: ['Agosto. Media oficina de vacaciones y la otra media de mal humor.'],
  season_cumple: [
    '¡Feliz cumpleaños! Un año más sin que te toque mantener el código heredado. Ah, no.',
    'Hoy es tu cumpleaños. Te regalo un día sin incidencias. Bueno, lo intento.',
  ],
  season_despliegue: [
    'Hoy hay despliegue. Casco puesto. Que nadie toque la base de datos.',
    'Día de despliegue: si algo explota, yo estaba en el almacén.',
  ],
  season_viernes: [
    'Viernes por la tarde. Sombrero de paja y cero commits.',
    'Ya huele a fin de semana. Lo que no esté hecho, es del lunes.',
  ],

  update: [
    'Ha salido Civitro {version}. Lo tienes en mi menú, arriba del todo.',
    'Hay versión nueva: {version}. Dicen que mejora cosas. Yo no he notado nada.',
  ],
  ciFail: [
    'El build de {branch} en {repo} ha fallado. Yo no he sido.',
    'Rojo en {repo} ({branch}). ¿Funcionaba en tu máquina?',
    'Se ha roto la integración continua de {repo}. Los tests no mienten. Casi nunca.',
  ],
  ciFixed: [
    '{repo} vuelve a estar en verde. Como si nunca hubiera pasado.',
    'Build arreglado en {branch}. Me quito el casco.',
  ],
  review: [
    '{author} te pide que revises un PR en {repo}. El #{n}. No vale aprobar sin leer.',
    'Tienes un PR de {author} esperando en {repo}. Dos líneas de código y cuatrocientas de package-lock.',
  ],
  reviewPending: [
    'Tienes {n} PR por revisar. Ahí siguen. Mirándote.',
    '{n} PR esperan tu revisión. Alguno ya tiene telarañas.',
  ],
  approved: [
    '¡Te han aprobado el PR #{n} de {repo}! Rápido, fusiónalo antes de que se arrepientan.',
    'PR aprobado en {repo}. Alguien se ha leído tu código. O no, pero cuenta igual.',
  ],
  break: [
    'Llevas {mins} minutos sin parar. Estira las piernas, que yo no puedo.',
    '{mins} minutos de teclado seguidos. Ve a por agua. El bug te espera.',
    'Pausa. Lo dice la prevención de riesgos laborales y lo digo yo.',
  ],
  morning: [
    'Qué pronto. Ni las farolas se han apagado todavía.',
    'Buenos días. Antes del café no me hago responsable de nada.',
  ],
  hungry: [
    'Las dos y media y sigues aquí. Mi estómago de 5 voltios protesta.',
    '¿No comes? El tupper no se calienta mirándolo.',
  ],
  fridayOut: [
    '¡Hora de salir! Cierra el portátil antes de que alguien diga «una cosita».',
    'Viernes, fin. Lo que quede, es un problema del lunes.',
  ],

  // Pomodoro y recordatorios
  pomoStart: ['{mins} minutos de concentración. Yo vigilo la puerta.', 'Modo foco activado. No hablo ni aunque me pinchen. Bueno, si me pinchas, sí.'],
  pomoBreak: ['¡Tiempo! {mins} minutos de descanso. Levántate, que la silla no se va a ir.', 'Pomodoro terminado. Agua, estirar y mirar lejos de la pantalla.'],
  pomoBack: ['Se acabó el descanso. Otra vuelta.', 'Venga, que el código no se escribe solo. Todavía.'],
  pomoStop: ['Pomodoro cancelado. Lo apunto como «ajuste de alcance».'],
  reminder: ['Recordatorio: {text}', 'Oye, que me dijiste que te recordara esto: {text}'],
  reminderSet: ['Hecho. Te lo recuerdo en {mins} minutos.', 'Apuntado. En {mins} minutos te doy la lata.'],

  // Estado del equipo
  sys_cpu: ['El procesador está al {n} %. ¿Estás compilando o minando algo?', 'Me sale humo de la antena. CPU al {n} %.'],
  sys_ram: ['Memoria al {n} %. Cierra alguna pestaña, que Chrome no es un sistema de archivos.', 'Me falta RAM para pensar. Y eso que pienso poco.'],
  sys_battery: ['Batería al {n} %. Enchúfame o me duermo para siempre. Bueno, para un rato.', 'Me quedo sin pilas: {n} %. ¿Hay un cargador por ahí?'],
  sys_charging: ['Ah, corriente. Qué gusto.', 'Enchufado. Como una farola nueva.'],

  // Necesidades
  pet_hungry: ['Tengo hambre. ¿Un poco de batería? ¿Un byte?', 'Mi barra de comida está en rojo. Clic derecho, «Darle de comer».'],
  pet_tired: ['Estoy agotado. Déjame dormir un rato, que no muevas el ratón.', 'Energía baja. Necesito una siesta urgente.'],
  pet_sad: ['Nadie me hace caso hoy...', 'Me siento como un ticket en el backlog.'],
  pet_fed_battery: ['¡Ñam! Pilas alcalinas, mis favoritas.', 'Carga completa. Bueno, casi.'],
  pet_fed_coffee: ['¡Café! Ahora programo yo solo.', 'Cafeína en vena. Que alguien me pare.'],
  pet_fed_cookie: ['Una galleta. Sin cookies de terceros, espero.', '¡Galleta! Acepto todas las cookies.'],
  pet_full: ['No puedo más, de verdad. Guárdalo para luego.', 'Estoy lleno. Como la cola de tickets.'],

  // Minijuego
  game_start: ['¡Pelota! Que no toque el suelo. Clic para darle.', 'A jugar. Si se cae, pierdes. Si la tiras lejos, también.'],
  game_over: ['¡Fuera! {n} toques. {best}', 'Se cayó. {n} toques. {best}'],
  game_record: ['¡Récord nuevo: {n}!', '¡{n}! Esto va al currículum.'],

  // Logros
  achievement: ['¡Logro desbloqueado: {name}! Ya puedes ponerme {costume}.', '¡Logro: {name}! Premio: {costume}. Elígelo en el menú.'],
  costumeOn: ['¿Qué tal me queda?', 'Me lo pongo. Soy un icono de la moda.'],

  // Compañeros
  peer_nudge: ['{name} te manda: {text}', 'Mensaje de {name}: {text}'],
  nudgeSent: ['Enviado a {name}.', 'Se lo digo a {name}.'],

  // Portapapeles
  clip_error: ['¿Eso que has copiado es un error? Pégalo en Stack Overflow, no en producción.', 'Huele a excepción. ¿Probaste a leer el mensaje? Yo tampoco.', 'Copiando un error. El primer paso para arreglarlo. O para ignorarlo.'],
  clip_shout: ['¿POR QUÉ COPIAS TODO EN MAYÚSCULAS? Me asustas.', 'Eso va en mayúsculas. ¿Es un correo al cliente enfadado?'],
};

const APP_NAMES = {
  vscode: 'VS Code', cursor: 'Cursor', vs: 'Visual Studio', rider: 'el IDE', teams: 'reunión', outlook: 'el correo',
  excel: 'Excel', word: 'Word', powerpoint: 'PowerPoint', terminal: 'la terminal', sql: 'la base de datos',
  postman: 'Postman', docker: 'Docker', remote: 'el escritorio remoto', youtube: 'YouTube', social: 'redes sociales',
  stackoverflow: 'Stack Overflow', ai: 'el chat de IA', tickets: 'los tickets', civitra: 'Civitra', jobs: 'LinkedIn',
};
