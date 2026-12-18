// Mira el portapapeles por si copias un error o algo a gritos. No guarda ni envía el texto: solo una huella para saber si ha cambiado.
const crypto = require('crypto');

const ERROR_RE = /(\bexception\b|\btraceback\b|fatal error|\berror:|uncaught|stack trace|sqlstate|undefined (index|variable|offset)|null ?reference|segmentation fault|\bat [\w.$<>]+ ?\(.*:\d+(:\d+)?\))/i;
const COOLDOWN = 10 * 60000;

// Qué tipo de texto es: 'error', 'shout' o null
function classify(text) {
  if (!text || text.length < 10 || text.length > 20000) return null;
  if (ERROR_RE.test(text)) return 'error';
  const letters = text.replace(/[^a-zA-ZÁÉÍÓÚÜÑáéíóúüñ]/g, '');
  if (letters.length >= 12 && letters.replace(/[^A-ZÁÉÍÓÚÜÑ]/g, '').length / letters.length > 0.85 && /\s/.test(text.trim())) return 'shout';
  return null;
}

function createClipWatch({ clipboard, onEvent, enabled }) {
  let lastHash = null, timer = null;
  const last = { error: 0, shout: 0 };
  const hash = (t) => crypto.createHash('sha1').update(t).digest('hex');

  function check() {
    if (!enabled()) { lastHash = null; return; }
    let text = '';
    try { text = clipboard.readText(); } catch { return; }
    const h = hash(text);
    if (lastHash === null) { lastHash = h; return; }   // lo que ya había al arrancar no cuenta
    if (h === lastHash) return;
    lastHash = h;
    const kind = classify(text);
    if (kind && Date.now() - last[kind] > COOLDOWN) { last[kind] = Date.now(); onEvent('clip', { kind }); }
  }

  return {
    start() { if (!timer) timer = setInterval(check, 1500); },
    stop() { clearInterval(timer); timer = null; },
  };
}

module.exports = { createClipWatch, classify };
