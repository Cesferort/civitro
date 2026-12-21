const { app } = require('electron');
const path = require('path');
const fs = require('fs');

const DEFAULTS = {
  spot: null,              // {x, y} del punto de apoyo (pies), en DIP
  size: 1,                 // 0.7 – 1.6
  onTop: true,
  rainbow: false,
  sound: true,
  volume: 0.5,
  voice: false,            // leer en voz alta lo que dice
  voiceName: '',           // voz de Windows; vacío = la primera en español
  chatter: 2,              // 0 nunca, 1 poco, 2 normal, 3 pesado
  quiet: { on: false, from: '22:00', to: '08:00' },
  walk: true,
  climb: true,
  hideFullscreen: true,
  watchApps: true,
  city: 'Madrid',
  lat: 40.4168,
  lon: -3.7038,
  lightOffset: 0,          // minutos respecto a la puesta/salida de sol
  hotkey: true,            // Ctrl+Alt+C esconde y enseña
  meeting: 'quiet',        // con micro o cámara en uso: 'quiet', 'hide' u 'off'
  social: true,
  nickname: '',
  chat: true,              // mensajes de la oficina, sin nombre
  gitWatch: true,
  gitRoots: [],            // vacío = %USERPROFILE%\source\repos
  seasonal: true,
  birthday: '',            // MM-DD
  deployDay: '',           // AAAA-MM-DD del día marcado como de despliegue
  leaveFriday: '15:00',
  breakMins: 55,           // minutos seguidos de trabajo antes de proponer una pausa; 0 = nunca
  updates: true,
  ghWatch: true,
  ghTokenEnc: '',          // token de GitHub cifrado con DPAPI
  pomoWork: 25,            // minutos del pomodoro
  pomoBreak: 5,            // minutos de descanso
  sysWatch: true,          // avisar con CPU, memoria o batería altas o bajas
  clipWatch: true,         // comentar errores y mayúsculas copiados
  petNeeds: true,          // comida, energía y humor
  pet: null,               // {food, energy, mood}
  stats: {},               // contadores para los logros
  achievements: {},        // id del logro -> día en que se consiguió
  costume: '',             // disfraz elegido; vacío = el que toque por fecha
};

const file = () => path.join(app.getPath('userData'), 'config.json');
let cache = null;

function load() {
  if (cache) return cache;
  let raw = {};
  try { raw = JSON.parse(fs.readFileSync(file(), 'utf8')); } catch {}
  cache = { ...DEFAULTS, ...raw, quiet: { ...DEFAULTS.quiet, ...(raw.quiet || {}) } };
  return cache;
}

let saveTimer = null;
function save(patch) {
  Object.assign(load(), patch);
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flush, 300);
  return cache;
}
function flush() {
  clearTimeout(saveTimer);
  if (!cache) return;
  try { fs.writeFileSync(file(), JSON.stringify(cache, null, 2)); } catch {}
}

module.exports = { DEFAULTS, load, save, flush };
