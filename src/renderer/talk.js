// Bocadillo de texto y criterio de cuándo hablar.
const Bubble = (() => {
  const el = document.getElementById('bubble');
  const span = el.querySelector('span');
  let text = '', shown = 0, typing = null, hideAt = 0;

  function show(t) {
    clearInterval(typing);
    text = t; shown = 0;
    span.textContent = '';
    Voice.speak(t);
    el.classList.add('on');
    hideAt = Infinity;
    typing = setInterval(() => {
      shown += 1;
      span.textContent = text.slice(0, shown);
      if (!Voice.on && shown % 2 === 1 && text[shown - 1] !== ' ') Sound.blip(0.9 + Math.random() * 0.25);
      if (shown >= text.length) {
        clearInterval(typing);
        hideAt = performance.now() + 2200 + text.length * 55;
      }
    }, 32);
  }
  function hide() {
    clearInterval(typing);
    el.classList.remove('on');
    text = '';
  }
  return {
    show, hide,
    visible: () => !!text,
    tick(now) { if (text && now > hideAt) hide(); },
    place(x, y, W) {
      const w = el.offsetWidth, h = el.offsetHeight;
      const left = Math.max(6, Math.min(W - w - 6, x - w / 2));
      el.style.left = left + 'px';
      el.style.top = Math.max(4, y - h) + 'px';
      el.style.setProperty('--tail', Math.max(16, Math.min(w - 16, x - left)) + 'px');
    },
    contains(x, y) {
      if (!text) return false;
      const r = el.getBoundingClientRect();
      return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    },
  };
})();

const Chatter = (() => {
  const recent = {};          // categoría -> últimas frases usadas
  const catAt = {};           // categoría -> última vez
  let lastUnsolicited = performance.now();
  let level = 2, quiet = false;

  const COOLDOWN = [Infinity, 6 * 60000, 2.5 * 60000, 50000];
  const APP_CHANCE = [0, 0.15, 0.35, 0.7];

  function pickLine(cat) {
    const list = LINES[cat];
    if (!list || !list.length) return null;
    const used = recent[cat] || (recent[cat] = []);
    const fresh = list.filter((l) => !used.includes(l));
    const line = (fresh.length ? fresh : list)[Math.floor(Math.random() * (fresh.length || list.length))];
    used.push(line);
    if (used.length > Math.max(1, Math.floor(list.length / 2))) used.shift();
    return line;
  }
  const fill = (line, vars = {}) => line.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? vars[k] : ''));

  // solicited: respuesta a algo que ha hecho el usuario con Civitro; habla siempre.
  function say(cat, vars, { solicited = false, important = false } = {}) {
    const now = performance.now();
    if (!solicited) {
      if (quiet || level === 0) return false;
      if (!important && now - lastUnsolicited < COOLDOWN[level]) return false;
      if (Bubble.visible()) return false;
    }
    const line = pickLine(cat);
    if (!line) return false;
    if (!solicited) lastUnsolicited = now;
    catAt[cat] = now;
    Bubble.show(fill(line, vars));
    return true;
  }

  function onApp(app) {
    const cat = 'app_' + app;
    if (!LINES[cat] || quiet || level === 0) return;
    if (catAt[cat] && performance.now() - catAt[cat] < 20 * 60000) return;
    if (Math.random() > APP_CHANCE[level]) return;
    say(cat);
  }

  // Comentario suelto según el día y la hora
  function idle(solicited = false) {
    const d = new Date(), h = d.getHours() + d.getMinutes() / 60, wd = d.getDay();
    const opts = ['random', 'random', 'random'];
    if (wd === 1 && h < 12) opts.push('monday', 'monday');
    if (wd === 5 && h >= 13) opts.push('friday', 'friday');
    if (h >= 14 && h < 15.5) opts.push('lunch');
    if (h >= 19) opts.push('late', 'late');
    if (h < 8.5) opts.push('early');
    say(opts[Math.floor(Math.random() * opts.length)], {}, { solicited });
  }

  // Frases del usuario (frases.json en la carpeta de datos): se suman a las de serie
  const BASE = JSON.parse(JSON.stringify(LINES));
  function setCustom(extra) {
    for (const k of Object.keys(LINES)) if (!BASE[k]) delete LINES[k];
    for (const [k, v] of Object.entries(BASE)) LINES[k] = v.slice();
    for (const [k, v] of Object.entries(extra || {})) LINES[k] = (LINES[k] || []).concat(v);
    for (const k of Object.keys(recent)) delete recent[k];
  }

  return {
    say, onApp, idle, setCustom,
    configure(c, isQuiet) { level = c.chatter; quiet = isQuiet; },
    get level() { return level; },
    get quiet() { return quiet; },
  };
})();
