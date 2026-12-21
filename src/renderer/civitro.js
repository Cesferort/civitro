// Civitro: dibujo, gestos y reacciones.
// El dibujo está hecho en unidades de ~512x768; (OX, 650) son los pies y (OX, HIP) la cadera.
const OX = 280, FEET = 650, HIP = 545, CENTER_Y = 290;
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');

const api = window.civitro || {
  onTick() {}, onEvent() {}, onGesture() {}, onConfig() {}, onHidden() {}, onDpr() {}, onAssets() {}, onGame() {},
  setIgnore() {}, dragStart() {}, dragEnd() {}, menu() {}, state() {}, pet() {},
};

const C = {
  line: '#0f2326', dark: '#2b4846', body: '#3a5d5a', bodyHi: '#507874', bezel: '#86ab9d', bezelHi: '#a6c6b8',
  hand: '#6e978b', handHi: '#8db3a7', emblem: '#2f9e44', orange: '#f07f2a', eye: '#0b1a1a', eyeHi: '#e6dfc4',
};

let L = { W: 300, H: 425, CY: 369, R: 0.42, size: 1 };
let dpr = 1, matrix = new DOMMatrix();
let cfg = { rainbow: false, sound: true, volume: 0.5, chatter: 2, quiet: { on: false }, lights: false, muteUntil: 0 };

function setup() {
  dpr = window.devicePixelRatio || 1;
  cv.width = Math.round(L.W * dpr); cv.height = Math.round(L.H * dpr);
  cv.style.width = L.W + 'px'; cv.style.height = L.H + 'px';
  document.getElementById('bubble').style.maxWidth = Math.min(260, L.W - 12) + 'px';
}
setup();
let dprQuery = null;
function watchDpr() {
  if (dprQuery) dprQuery.removeEventListener('change', onDprChange);
  dprQuery = matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
  dprQuery.addEventListener('change', onDprChange);
}
function onDprChange() { setup(); watchDpr(); }
watchDpr();
api.onDpr(onDprChange);

// ---------- estado ----------
let mouse = { x: L.W / 2, y: -200 }, look = { x: OX, y: 250 }, lastMouseMove = performance.now();
let motion = { mode: 'stand', dir: 1, vx: 0, vy: 0, surf: 'floor' };
let hue = 138, blink = 0, nextBlink = performance.now() + 2500;
let gesture = null, tongueUntil = 0, dizzyUntil = 0, boing = 0;
let dragging = false, pressed = null, dragMoved = false;
let hoverSince = 0, lastWave = 0, wasFar = true;
let pokes = [], clickTimer = null;
let antenna = 0, antennaV = 0;
let bodyX = 0, yOff = 0, rot = 0, sx = 1, sy = 1, sitT = 0, walkPh = 0;
let lamp = 0, lampTarget = 0, flickerUntil = 0;
let hidden = false, wasSleeping = false, lastState = '';
const pose = { L1: -0.2, L2: -0.05, R1: 0.42, R2: -0.75, legL: 0, legR: 0, head: 0 };
const zzz = [];
const SLEEP_MS = 45000;
let turn = 0, yawned = false, season = currentSeason();
setInterval(() => { season = currentSeason(); }, 60000);

// Disfraz del día (cumpleaños, despliegue, temporada o viernes por la tarde)
function currentSeason(d = new Date()) {
  if (cfg && cfg.costume) return cfg.costume;          // disfraz elegido en el menú (logros)
  if (cfg && cfg.seasonal === false) return null;
  return Calendar.costume(d, cfg || {});
}

const isQuiet = () => {
  if (cfg.inMeeting && cfg.meeting === 'quiet') return true;
  if (cfg.pomodoro && cfg.pomodoro.phase === 'work') return true;    // pomodoro: no molesta
  if (Date.now() < (cfg.muteUntil || 0)) return true;
  const q = cfg.quiet || {};
  if (!q.on) return false;
  const d = new Date(), m = d.getHours() * 60 + d.getMinutes();
  const toMin = (s) => { const [h, mm] = String(s).split(':').map(Number); return h * 60 + (mm || 0); };
  const a = toMin(q.from), b = toMin(q.to);
  return a <= b ? m >= a && m < b : m >= a || m < b;
};
function applyQuiet() {
  const q = isQuiet();
  Sound.set(cfg.sound && !q, cfg.volume);
  Chatter.configure(cfg, q);
}
setInterval(applyQuiet, 30000);

api.onConfig((c) => {
  cfg = c;
  if (c.layout && (c.layout.W !== L.W || c.layout.H !== L.H || c.layout.R !== L.R)) { L = c.layout; setup(); }
  lampTarget = c.lights ? 1 : 0;
  if (lamp === 0 && lampTarget === 1 && !flickerUntil) lamp = 1;
  season = currentSeason();
  applyQuiet();
});

api.onAssets((a) => {
  if (a.art) Art.load(a.art);
  if (a.sounds) Sound.setFiles(a.sounds);
  if (a.phrases) Chatter.setCustom(a.phrases);
});

api.onTick((d) => {
  if (Math.abs(d.cx - mouse.x) > 1 || Math.abs(d.cy - mouse.y) > 1) {
    if (sleeping()) wake();
    lastMouseMove = performance.now();
  }
  mouse.x = d.cx; mouse.y = d.cy;
  const prev = motion.mode;
  motion = d;
  if (prev !== d.mode) onModeChange(prev, d.mode);
  updateHit(d.cx, d.cy);

  // el ratón se acerca después de un rato lejos: saluda
  const dist = Math.hypot(d.cx - L.W / 2, d.cy - (L.CY - 140 * L.size));
  const now = performance.now();
  if (dist > 350 * L.size) wasFar = true;
  if (wasFar && dist < 170 * L.size && now - lastWave > 15000 && !gesture && !dragging && d.mode === 'stand') {
    wasFar = false; startGesture('wave');
  }
});

function onModeChange(prev, mode) {
  if (mode === 'jump') Sound.jump();
  if (mode === 'walk' && Math.random() < 0.15) Chatter.say('walk');
  if (mode === 'sit' && Math.random() < 0.35) Chatter.say('sit');
  if (mode === 'fall' && prev === 'drag') Sound.whee();
  if (mode === 'walk' && Math.random() < 0.1) {
    setTimeout(() => { if (motion.mode === 'walk') startGesture('trip'); }, 500 + Math.random() * 1200);
  }
}

api.onGesture((g) => { startGesture(g); if (g === 'flip' && Math.random() < 0.3) setTimeout(() => Chatter.say('flip', {}, { solicited: true }), 900); });
api.onHidden((h) => { hidden = h; if (!h) requestAnimationFrame(frame); });

api.onEvent((e) => {
  const asleep = sleeping();
  switch (e.type) {
    case 'hello':
      setTimeout(() => {
        startGesture('wave');
        if (season && !cfg.costume && LINES['season_' + season] && Math.random() < 0.5) Chatter.say('season_' + season, {}, { important: true });
        else Chatter.say('hello', {}, { important: true });
      }, 600);
      break;
    case 'peer':
      if (e.kind === 'ball') { throwBall(e.name); break; }
      if (e.kind === 'nudge') {
        wake(true); Sound.ping(); startGesture('wave');
        Chatter.say('peer_nudge', { name: e.name, text: e.text }, { solicited: true });
        break;
      }
      if (LINES['peer_' + e.kind] && !asleep) {
        Sound.ping();
        Chatter.say('peer_' + e.kind, { name: e.name, repo: e.repo || '' }, { important: e.kind !== 'hello' && e.kind !== 'bye' });
      }
      break;
    case 'git': {
      let key = 'git_' + (e.kind === 'commit' ? e.commitKind : e.kind);
      if (e.kind === 'push' && e.friday) key = 'git_friday';
      wake(true);
      const big = e.kind === 'forcepush' || key === 'git_friday';
      if (big) { dizzyUntil = performance.now() + 1500; Sound.grumble(); }
      Chatter.say(key, { repo: e.repo }, { solicited: big, important: key !== 'git_commit' && key !== 'git_push' });
      break;
    }
    case 'meeting':
      if (e.on) { Chatter.say('meetingOn', {}, { solicited: true }); }
      else setTimeout(() => { applyQuiet(); Chatter.say('meetingOff', {}, { important: true }); }, 1500);
      break;
    case 'land':
      if (e.speed > 1300) {
        boing = 1.5; dizzyUntil = performance.now() + 1800; Sound.land(1);
        if (!Bubble.visible()) Chatter.say('landHard', {}, { solicited: true });
      } else if (e.speed > 500) { boing = 1.2; Sound.land(0.5); } else { boing = 0.8; Sound.land(0.2); }
      break;
    case 'bounce': boing = 1.4; Sound.land(0.7); break;
    case 'fall': Chatter.say('fall_' + e.reason, {}, { solicited: true }); break;
    case 'update':
      wake(true); startGesture('wave');
      Chatter.say('update', { version: e.version }, { important: true });
      break;
    case 'ci':
      wake(true);
      if (e.result === 'fail') { dizzyUntil = performance.now() + 1500; Sound.grumble(); } else startGesture('dance');
      Chatter.say(e.result === 'fail' ? 'ciFail' : 'ciFixed', { repo: e.repo, branch: e.branch }, { important: true });
      break;
    case 'review':
      wake(true); startGesture('wave');
      Chatter.say('review', { repo: e.repo, author: e.author || 'alguien', n: e.number }, { important: true });
      break;
    case 'reviewPending': Chatter.say('reviewPending', { n: e.count }, { important: true }); break;
    case 'approved':
      wake(true); startGesture('dance');
      Chatter.say('approved', { repo: e.repo, n: e.number }, { important: true });
      break;
    case 'break':
      wake(true); startGesture('stretch');
      setTimeout(() => Chatter.say('break', { mins: e.mins }, { important: true }), 700);
      break;
    case 'climb': if (Math.random() < 0.4) Chatter.say('climb'); break;
    case 'ride': if (Math.random() < 0.4) { Chatter.say('ride', {}, { important: true }); Sound.whee(); } break;
    case 'thrown': Chatter.say('thrown', {}, { solicited: true }); break;
    case 'lights': switchLights(e.on); break;
    case 'app': if (!asleep) Chatter.onApp(e.app); break;
    case 'app-long': Chatter.say('appLong', { mins: e.mins, app: APP_NAMES[e.app] || 'esto' }); break;
    case 'back': case 'unlock':
      if (e.mins < 3) break;
      wake(true);
      setTimeout(() => Chatter.say(e.type, { mins: e.mins }, { important: true }), 500);
      break;
    case 'resume': Chatter.say('resume', {}, { important: true }); break;
    case 'second': Chatter.say('second', {}, { solicited: true }); break;
    case 'muted': Chatter.say('muted', {}, { solicited: true }); break;
    case 'poke-talk': wake(true); Chatter.idle(true); break;
    case 'pomo':
      wake(true);
      if (e.phase === 'start') { startGesture('watch'); setTimeout(() => Chatter.say('pomoStart', { mins: e.mins }, { solicited: true }), 900); }
      else if (e.phase === 'break') { Sound.ping(); startGesture('stretch'); setTimeout(() => Chatter.say('pomoBreak', { mins: e.mins }, { solicited: true }), 700); }
      else if (e.phase === 'back') { Sound.ping(); startGesture('wave'); Chatter.say('pomoBack', {}, { solicited: true }); }
      else Chatter.say('pomoStop', {}, { solicited: true });
      break;
    case 'reminder':
      wake(true); Sound.ping(); startGesture('wave');
      Chatter.say('reminder', { text: e.text }, { solicited: true });
      break;
    case 'reminderSet': Chatter.say('reminderSet', { mins: e.mins }, { solicited: true }); break;
    case 'sys':
      if (e.kind === 'cpu') { dizzyUntil = performance.now() + 1500; Sound.grumble(); }
      Chatter.say('sys_' + e.kind, { n: e.n }, { important: true });
      break;
    case 'pet':
      if (e.kind === 'hungry') { Sound.grumble(); boing = 0.8; Chatter.say('pet_hungry', {}, { important: true }); }
      else if (e.kind === 'tired') { startGesture('yawn'); setTimeout(() => Chatter.say('pet_tired', {}, { important: true }), 1500); }
      else if (e.kind === 'sad') Chatter.say('pet_sad', {}, { important: true });
      else { wake(true); if (e.kind !== 'full') startGesture('dance'); Chatter.say('pet_' + e.kind, {}, { solicited: true }); }
      break;
    case 'achievement':
      wake(true); Sound.ping(); startGesture('dance');
      Chatter.say('achievement', { name: e.name, costume: e.costume }, { solicited: true });
      break;
    case 'costume': wake(true); startGesture('flip'); setTimeout(() => Chatter.say('costumeOn', {}, { solicited: true }), 1200); break;
    case 'nudgeSent':
      if (e.error) Bubble.show('Espera un momento, que no me da tiempo.');
      else Chatter.say('nudgeSent', { name: e.name }, { solicited: true });
      break;
    case 'clip': if (!asleep) Chatter.say('clip_' + e.kind, {}, { important: true }); break;
    case 'chat':
      // mensaje de la oficina: sin nombre, entre comillas para que se note que no es suyo
      wake(true);
      if (e.error) { Bubble.show(e.text); break; }
      if (!e.own) { Sound.ping(); startGesture('wave'); }
      Bubble.show(e.own ? `Mandado: «${e.text}»` : `Alguien dice: «${e.text}»`);
      break;
    case 'test':
      if (e.what === 'talk') Chatter.say('test', {}, { solicited: true });
      else { Sound.set(true, cfg.volume); Sound.boing(); boing = 1; applyQuiet(); }
      break;
  }
});

function switchLights(on) {
  lampTarget = on ? 1 : 0;
  flickerUntil = performance.now() + (on ? 1800 : 600);
  if (on) Sound.lightsOn(); else Sound.lightsOff();
  setTimeout(() => Chatter.say(on ? 'lightsOn' : 'lightsOff', {}, { important: true }), on ? 1900 : 700);
}

const sleeping = () => !dragging && !gesture && !Bubble.visible() && motion.mode !== 'drag' && motion.mode !== 'fall'
  && performance.now() - lastMouseMove > SLEEP_MS;
function wake(quiet) {
  const was = sleeping();
  lastMouseMove = performance.now();
  if (!was) return;
  boing = 1.2;
  if (!quiet) setTimeout(() => {
    startGesture('wave');
    if (Math.random() < 0.3) Chatter.say('wake');
  }, 250);
}

function startGesture(type) {
  if (gesture && gesture.type === 'flip') return;
  const still = motion.mode === 'stand' || motion.mode === 'sit';
  if (type === 'trip' ? motion.mode !== 'walk' : !still && type !== 'wave') return;
  const dur = { wave: 2200, dance: 3800, flip: 1200, watch: 2800, yawn: 2600, stretch: 2800, sneeze: 1500, trip: 1000 }[type] || 2000;
  gesture = { type, t0: performance.now(), dur };
  if (type === 'wave') lastWave = performance.now();
  if (type === 'flip') { tongueUntil = performance.now() + dur + 1800; Sound.jump(); }
  if (type === 'dance' && Math.random() < 0.4) Chatter.say('dance', {}, { solicited: true });
  if (type === 'yawn') { Sound.yawn(); if (Math.random() < 0.3) Chatter.say('yawn'); }
  if (type === 'sneeze') { setTimeout(() => { Sound.sneeze(); boing = 1.3; }, 650); setTimeout(() => Chatter.say('sneeze', {}, { important: true }), 1200); }
  if (type === 'trip') { Sound.trip(); setTimeout(() => Chatter.say('trip', {}, { important: true }), 700); }
  if (type === 'watch') { setTimeout(() => Sound.tick(), 900); setTimeout(() => Sound.tick(), 1400); }
  if (type !== 'yawn') lastMouseMove = performance.now();
}

// ---------- hit test ----------
function toLocal(x, y) {
  const p = matrix.inverse().transformPoint(new DOMPoint(x * dpr, y * dpr));
  return { x: p.x, y: p.y };
}
function overRobot(x, y) {
  if (Bubble.contains(x, y)) return true;
  if (overGameBall(x, y)) return true;
  const p = toLocal(x, y);
  if (p.x > 140 && p.x < 420 && p.y > 136 && p.y < 372) return true;           // cabeza
  if (p.x > 140 && p.x < 420 && p.y >= 340 && p.y < 560) return true;           // torso y brazos
  if (p.x > 196 && p.x < 364 && p.y >= 540 && p.y < 660) return true;           // piernas
  return Math.hypot(p.x - 352, p.y - 74) < 30;                                   // antena
}
function updateHit(x, y) {
  if (dragging || pressed) return;
  const over = overRobot(x, y);
  api.setIgnore(!over);
  if (over) { if (!hoverSince) hoverSince = performance.now(); } else hoverSince = 0;
}

// ---------- ratón ----------
cv.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || !overRobot(e.clientX, e.clientY)) return;
  if (overGameBall(e.clientX, e.clientY)) { kickGameBall(e.clientX); return; }
  if (Bubble.contains(e.clientX, e.clientY)) { Bubble.hide(); return; }
  cv.setPointerCapture(e.pointerId);
  pressed = { x: e.clientX, y: e.clientY };
  dragMoved = false;
  boing = 1;
  wake(true);
});
cv.addEventListener('pointermove', (e) => {
  if (!pressed) { updateHit(e.clientX, e.clientY); return; }
  if (!dragging && Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y) > 4) {
    dragging = true; dragMoved = true;
    if (gesture && gesture.type !== 'flip') gesture = null;
    api.dragStart();
    if (Math.random() < 0.35) Chatter.say('drag', {}, { solicited: true });
  }
});
function release() {
  if (dragging) api.dragEnd();
  dragging = false; pressed = null;
}
cv.addEventListener('pointerup', (e) => {
  const wasClick = pressed && !dragMoved && e.button === 0;
  release();
  if (wasClick) poke();
});
cv.addEventListener('pointercancel', release);
window.addEventListener('blur', release);
cv.addEventListener('dblclick', (e) => {
  clearTimeout(clickTimer); clickTimer = null;
  if (!dragMoved && overRobot(e.clientX, e.clientY)) { startGesture('flip'); api.pet('fun'); }
});
cv.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  if (overRobot(e.clientX, e.clientY)) api.menu();
});

// Un clic: respinguito y, si no llega un segundo clic, contesta. Cuantos más clics seguidos, peor humor.
function poke() {
  Sound.poke();
  clearTimeout(clickTimer);
  clickTimer = setTimeout(() => {
    clickTimer = null;
    const now = performance.now();
    pokes = pokes.filter((t) => now - t < 12000);
    pokes.push(now);
    const n = pokes.length;
    api.pet(n === 5 ? 'pokeStorm' : 'poke');
    if (n >= 5) { Sound.grumble(); dizzyUntil = now + 900; }
    Chatter.say(n >= 5 ? 'poke3' : n >= 3 ? 'poke2' : 'poke', {}, { solicited: true });
  }, 260);
}

// ---------- utilidades ----------
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;

function outlined(fill, lw = 7) {
  ctx.fillStyle = fill; ctx.fill();
  ctx.lineWidth = lw; ctx.strokeStyle = C.line; ctx.stroke();
}
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function ell(x, y, rx, ry, a = 0) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, a, 0, Math.PI * 2); }
function capsule(x1, y1, x2, y2, w, fill) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = C.line; ctx.lineWidth = w + 12;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.strokeStyle = fill; ctx.lineWidth = w;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}
function shine(x, y, rx, ry, a = -0.4, alpha = 0.16) {
  ctx.fillStyle = `rgba(255,255,255,${alpha})`; ell(x, y, rx, ry, a); ctx.fill();
}

// ---------- piezas ----------
function drawHand(x, y, a, open, side) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(-a);
  if (open) {
    ctx.scale(1.25, 1.25);
    for (const fx of [-12, -3, 6, 15]) capsule(fx, 20, fx * 1.2, 40, 10, C.hand);
    capsule(side * 18, 12, side * 31, 24, 11, C.hand);
    ell(0, 16, 21, 18); outlined(C.hand, 6);
    ctx.fillStyle = C.hand; ell(0, 23, 18, 10); ctx.fill();
    shine(-6, 10, 8, 5);
    ctx.strokeStyle = C.line; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(side * 6, 20, 7, 0.4, 1.6); ctx.stroke();
  } else {
    capsule(side * 14, 10, side * 24, 22, 11, C.hand);
    ell(0, 18, 20, 22); outlined(C.hand, 6);
    shine(-6, 10, 7, 6);
  }
  ctx.restore();
}

function drawArm(sx0, sy0, a1, a2, open, side) {
  const L1 = 60, L2 = 56;
  const ex = sx0 + Math.sin(a1) * L1, ey = sy0 + Math.cos(a1) * L1;
  const hx = ex + Math.sin(a2) * L2, hy = ey + Math.cos(a2) * L2;
  capsule(sx0, sy0, ex, ey, 28, C.body);
  capsule(ex, ey, hx, hy, 26, C.body);
  // aros del antebrazo
  ctx.strokeStyle = C.line; ctx.lineWidth = 4; ctx.lineCap = 'butt';
  for (const k of [0.35, 0.6]) {
    const px = ex + (hx - ex) * k, py = ey + (hy - ey) * k;
    const nx = -(hy - ey) / L2 * 15, ny = (hx - ex) / L2 * 15;
    ctx.beginPath(); ctx.moveTo(px - nx, py - ny); ctx.lineTo(px + nx, py + ny); ctx.stroke();
  }
  ell(ex, ey, 17, 17); outlined(C.dark, 6);
  drawHand(hx, hy, a2, open, side);
  ell(sx0, sy0, 32, 31); outlined(C.body);                        // hombro
  shine(sx0 - 9, sy0 - 11, 13, 8);
}

function drawLeg(hx, hy, a, side, sit) {
  ctx.save();
  ctx.translate(hx, hy); ctx.rotate(-a);
  const len = sit ? 52 : 66;
  rr(-21, -6, 42, len + 6, 12); outlined(C.dark);
  ctx.strokeStyle = C.line; ctx.lineWidth = 4;
  for (const y of [len * 0.35, len * 0.62]) { ctx.beginPath(); ctx.moveTo(-19, y); ctx.lineTo(19, y); ctx.stroke(); }
  shine(-9, 12, 5, 14, 0, 0.1);
  // bota
  const o = side * 9, by = len - 6;
  ctx.beginPath();
  ctx.roundRect(-33 + o, by, 66, 44, [26, 26, 9, 9]);
  outlined(C.body, 7);
  ctx.fillStyle = C.dark; rr(-30 + o, by + 33, 60, 8, 3); ctx.fill();
  ctx.strokeStyle = C.line; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(o + side * 4, by + 36, 20, Math.PI * 1.15, Math.PI * 1.55); ctx.stroke();
  shine(-10 + o, by + 12, 13, 6, -0.3);
  ctx.restore();
}

function drawEmblem(cx, cy, r) {
  const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.2, cx, cy, r);
  g.addColorStop(0, '#3fb453'); g.addColorStop(1, '#24873a');
  ell(cx, cy, r, r); outlined(g, 6);
  const k = r / 42;
  const A = [-13, -12], B = [-20, 18], Cc = [17, 18], O = [22, -22];
  const P = [A[0] + (Cc[0] - A[0]) * 0.55, A[1] + (Cc[1] - A[1]) * 0.55];
  const at = (p) => [cx + p[0] * k, cy + p[1] * k];
  ctx.strokeStyle = C.line; ctx.lineWidth = 5 * k; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(...at(A)); ctx.lineTo(...at(B)); ctx.lineTo(...at(Cc)); ctx.lineTo(...at(A));
  ctx.moveTo(...at(P)); ctx.lineTo(...at(O));
  ctx.stroke();
  ctx.fillStyle = C.line;
  for (const p of [A, B, Cc]) { ctx.beginPath(); ctx.arc(...at(p), 6.5 * k, 0, Math.PI * 2); ctx.fill(); }
  ctx.beginPath(); ctx.arc(...at(O), 8 * k, 0, Math.PI * 2); ctx.fillStyle = C.orange; ctx.fill();
  ctx.lineWidth = 3 * k; ctx.stroke();
}

function drawHeart(x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.bezierCurveTo(-26, -6, -14, -28, 0, -14);
  ctx.bezierCurveTo(14, -28, 26, -6, 0, 10);
  ctx.fillStyle = '#ff4d7e'; ctx.fill();
  ctx.restore();
}

function drawFace(now, face) {
  const SX = 196, SY = 178, SW = 188, SH = 152, CXF = SX + SW / 2;
  const h = cfg.rainbow ? hue : 140;
  const lit = face.sleep ? 0.55 : 1;
  const glow = lamp * (face.sleep ? 0.5 : 1);

  if (glow > 0.01) {
    ctx.save();
    ctx.shadowColor = `hsla(${h}, 80%, 55%, ${0.7 * glow})`;
    ctx.shadowBlur = 40 * glow * L.R * dpr;
    rr(SX, SY, SW, SH, 30); ctx.fillStyle = '#1b7a3a'; ctx.fill();
    ctx.restore();
  }
  const g = ctx.createLinearGradient(0, SY, 0, SY + SH);
  g.addColorStop(0, `hsl(${h}, 58%, ${(36 + glow * 8) * lit}%)`);
  g.addColorStop(1, `hsl(${(h + 8) % 360}, 62%, ${(25 + glow * 6) * lit}%)`);
  rr(SX, SY, SW, SH, 30); outlined(g, 6);
  ctx.fillStyle = `rgba(255,255,255,${0.07 + glow * 0.04})`;
  rr(SX + 10, SY + 8, SW - 20, 44, 20); ctx.fill();
  // líneas de barrido, muy sutiles
  ctx.fillStyle = 'rgba(0,0,0,0.05)';
  for (let y = SY + 8; y < SY + SH - 4; y += 8) ctx.fillRect(SX + 6, y, SW - 12, 2);

  // ojos
  const ex = clamp((look.x - CXF) / 22, -13, 13), ey = clamp((look.y - 250) / 22, -10, 10);
  const follow = face.eyes === 'normal' || face.eyes === 'wide';
  const fx = turn * 14;
  ctx.fillStyle = C.eye; ctx.strokeStyle = C.eye; ctx.lineCap = 'round';
  for (const x0 of [CXF - 44 + fx, CXF + 44 + fx]) {
    const x = x0 + (follow ? ex : 0), y = 248 + (follow ? ey : 0);
    if (face.eyes === 'happy') {
      ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(x, y + 10, 18, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    } else if (face.eyes === 'closed') {
      ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(x, y - 2, 16, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
    } else if (face.eyes === 'heart') {
      drawHeart(x, y + 4, 1.3 + Math.sin(now / 150) * 0.12);
    } else if (face.eyes === 'dizzy') {
      ctx.lineWidth = 5; ctx.beginPath();
      for (let a = 0; a < Math.PI * 5; a += 0.2) {
        const r = 2 + a * 1.9, aa = a + now / 90 * (x0 < CXF ? 1 : -1);
        ctx.lineTo(x + Math.cos(aa) * r, y + Math.sin(aa) * r);
      }
      ctx.stroke();
    } else {
      const big = face.eyes === 'wide' ? 1.22 : 1;
      ell(x, y, 22 * big, 29 * big * Math.max(0.1, face.open)); ctx.fill();
      if (face.open > 0.4) {
        ctx.fillStyle = C.eyeHi;
        ell(x + 7, y - 7, 6, 10, -0.15); ctx.fill();
        ctx.fillStyle = C.eye;
      }
    }
  }

  // boca
  const mx = CXF + fx + ex * 0.4, my = 296 + ey * 0.3;
  ctx.lineWidth = 6;
  if (face.mouth === 'tongue') {
    ctx.beginPath(); ctx.moveTo(mx - 29, my - 4); ctx.quadraticCurveTo(mx, my + 3, mx + 29, my - 4);
    ctx.quadraticCurveTo(mx, my + 25, mx - 29, my - 4); ctx.fillStyle = C.eye; ctx.fill();
    const w = Math.sin(now / 90) * 4;
    ctx.save(); ctx.translate(mx, my + 5); ctx.rotate(w * 0.03);
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-14, 16);
    ctx.quadraticCurveTo(-14, 34 + w, 0, 34 + w); ctx.quadraticCurveTo(14, 34 + w, 14, 16);
    ctx.lineTo(14, 0); ctx.closePath();
    ctx.fillStyle = '#ff6f91'; ctx.fill(); ctx.strokeStyle = C.eye; ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = '#d94a72'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(0, 22 + w * 0.5); ctx.stroke();
    ctx.restore();
  } else if (face.mouth === 'yawn') {
    ell(mx, my + 8, 16 + 4 * face.yawn, 6 + 22 * face.yawn); ctx.fillStyle = C.eye; ctx.fill();
  } else if (face.mouth === 'o') {
    ell(mx, my + 6, 11, 14); ctx.fillStyle = C.eye; ctx.fill();
  } else if (face.mouth === 'sleep') {
    ctx.strokeStyle = C.eye;
    ctx.beginPath(); ctx.moveTo(mx - 11, my + 8); ctx.quadraticCurveTo(mx, my + 13, mx + 11, my + 8); ctx.stroke();
  } else if (face.mouth === 'wobble') {
    ctx.strokeStyle = C.eye; ctx.beginPath();
    for (let i = 0; i <= 8; i++) ctx.lineTo(mx - 24 + i * 6, my + 6 + (i % 2 ? -4 : 4));
    ctx.stroke();
  } else if (face.mouth === 'talk') {
    const o = 0.4 + 0.6 * Math.abs(Math.sin(now / 70));
    ell(mx, my + 5, 17, 5 + 10 * o); ctx.fillStyle = C.eye; ctx.fill();
    ctx.fillStyle = '#4f8f6c'; ell(mx, my + 7 + 6 * o, 10, 3 * o); ctx.fill();
  } else {
    const big = face.mouth === 'grin' ? 1.45 : 1.2;
    const wd = 25 + (big - 1) * 20;
    ctx.beginPath();
    ctx.moveTo(mx - wd, my - 4);
    ctx.quadraticCurveTo(mx, my + 2, mx + wd, my - 4);
    ctx.quadraticCurveTo(mx, my + 16 + (big - 1) * 14, mx - wd, my - 4);
    ctx.fillStyle = C.eye; ctx.fill();
    ctx.fillStyle = '#4f8f6c';
    ell(mx, my + 8 + (big - 1) * 6, 10, 4); ctx.fill();
  }
}

function drawAntenna(now, face) {
  ctx.save();
  ctx.translate(334, 150); ctx.rotate(antenna);
  capsule(0, 0, 16, -66, 7, C.line);
  const lit = lamp * (face.sleep ? 0.7 : 1);
  const pulse = face.sleep ? 0 : 0.12 * Math.sin(now / 300);
  if (lit > 0.01) {
    const r = 70 + 10 * pulse;
    const g = ctx.createRadialGradient(18, -78, 4, 18, -78, r);
    g.addColorStop(0, `rgba(255,190,110,${0.55 * lit})`);
    g.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.fillStyle = g; ell(18, -78, r, r); ctx.fill();
  }
  const l = 34 + lit * 28 + pulse * 10;
  ell(18, -78, 20, 20); outlined(`hsl(${26 - lit * 4}, ${70 + lit * 25}%, ${l}%)`, 6);
  shine(11, -85, 6, 4, -0.4, 0.4 + lit * 0.3);
  ctx.restore();
}

function drawHead(now, face) {
  drawAntenna(now, face);
  // carcasa
  rr(148, 146, 264, 214, 58); outlined(C.body, 8);
  ctx.fillStyle = 'rgba(0,0,0,0.16)'; rr(154, 300, 252, 54, 40); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.08)'; rr(160, 152, 120, 30, 16); ctx.fill();
  // laterales más oscuros; al caminar se ve más el del lado contrario
  for (const [x, side] of [[154, -1], [384, 1]]) {
    ctx.fillStyle = `rgba(0,0,0,${0.12 + 0.12 * Math.max(0, -side * turn)})`;
    rr(x, 170, 22, 166, 11); ctx.fill();
  }
  rr(176, 160, 228, 188, 44); outlined(C.bezel, 6);
  ctx.fillStyle = C.bezelHi; rr(186, 164, 160, 12, 6); ctx.fill();
  drawFace(now, face);
}

// ---------- accesorios de temporada ----------
const ACCESSORY_ART = {
  navidad: 'gorro_navidad', halloween: 'sombrero_bruja', carnaval: 'antifaz', verano: 'gafas_sol',
  cumple: 'gorro_fiesta', despliegue: 'casco_obra', viernes: 'sombrero_paja',
};
const HATS = ['navidad', 'halloween', 'cumple', 'despliegue', 'viernes'];

function drawAccessory(now, sc) {
  if (!season) return;
  if (Art.ready && Art.has(ACCESSORY_ART[season])) { Art.draw(ctx, ACCESSORY_ART[season], sc); return; }
  const fx = turn * 14;
  ctx.save();
  if (season === 'navidad') {
    ctx.translate(252, 150); ctx.rotate(-0.22);
    const sway = Math.sin(now / 500) * 4;
    ctx.beginPath(); ctx.moveTo(-98, 12); ctx.quadraticCurveTo(-30, -110, 20 + sway, -150);
    ctx.quadraticCurveTo(45, -70, 98, 12); ctx.closePath(); outlined('#d63b3b', 6);
    shine(-30, -40, 14, 34, 0.5, 0.15);
    rr(-108, -6, 216, 36, 18); outlined('#f3f0e4', 6);
    ell(22 + sway, -152, 19, 19); outlined('#f3f0e4', 5);
  } else if (season === 'halloween') {
    ell(275, 152, 150, 24); outlined('#3b2a4d', 6);
    ctx.beginPath(); ctx.moveTo(205, 148); ctx.quadraticCurveTo(230, 60, 300, 8); ctx.quadraticCurveTo(290, 70, 345, 148);
    ctx.closePath(); outlined('#3b2a4d', 6);
    rr(212, 122, 128, 22, 6); ctx.fillStyle = C.orange; ctx.fill();
  } else if (season === 'carnaval') {
    ctx.beginPath();
    ctx.moveTo(200 + fx, 238); ctx.quadraticCurveTo(205 + fx, 212, 246 + fx, 214); ctx.quadraticCurveTo(290 + fx, 222, 334 + fx, 214);
    ctx.quadraticCurveTo(376 + fx, 212, 380 + fx, 238); ctx.quadraticCurveTo(378 + fx, 272, 334 + fx, 278);
    ctx.quadraticCurveTo(290 + fx, 266, 246 + fx, 278); ctx.quadraticCurveTo(202 + fx, 272, 200 + fx, 238); ctx.closePath();
    ctx.ellipse(246 + fx, 248, 22, 18, 0, 0, Math.PI * 2);
    ctx.moveTo(356 + fx, 248); ctx.ellipse(334 + fx, 248, 22, 18, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#7b3fa0'; ctx.fill('evenodd'); ctx.lineWidth = 5; ctx.strokeStyle = C.line; ctx.stroke();
    ctx.fillStyle = '#f2c94c'; for (const x of [222, 290, 358]) { ell(x + fx, 230, 4, 4); ctx.fill(); }
  } else if (season === 'verano') {
    for (const x of [246, 334]) { rr(x - 34 + fx, 226, 68, 44, 16); outlined('#121a1a', 5); shine(x - 16 + fx, 236, 12, 5, -0.2, 0.35); }
    ctx.strokeStyle = C.line; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(280 + fx, 240); ctx.quadraticCurveTo(290 + fx, 232, 300 + fx, 240); ctx.stroke();
  } else if (season === 'cumple') {
    // cucurucho de fiesta a la izquierda de la antena
    ctx.beginPath(); ctx.moveTo(190, 156); ctx.lineTo(244, 22); ctx.lineTo(304, 156); ctx.closePath(); outlined('#3d7be0', 6);
    ctx.fillStyle = '#f2c94c'; for (const [x, y] of [[230, 128], [262, 104], [246, 70], [280, 140]]) { ell(x, y, 7, 7); ctx.fill(); }
    ell(244, 20, 16, 16); outlined('#e2557b', 5);
  } else if (season === 'despliegue') {
    ctx.beginPath(); ctx.ellipse(280, 160, 126, 58, 0, Math.PI, 0); ctx.closePath(); outlined('#f2c230', 6);
    rr(266, 104, 28, 56, 10); ctx.fillStyle = '#d9a514'; ctx.fill();
    rr(134, 148, 292, 22, 10); outlined('#f2c230', 6);
    shine(214, 128, 26, 9, -0.3, 0.35);
  } else if (season === 'viernes') {
    ell(280, 154, 172, 26); outlined('#e8c872', 6);
    rr(198, 92, 164, 66, 30); outlined('#e8c872', 6);
    rr(200, 128, 160, 16, 4); ctx.fillStyle = '#d63b3b'; ctx.fill();
  }
  ctx.restore();
}

// ---------- dibujo por código ----------
function drawProcedural(now, face, openL, openR) {
  const tz = Math.abs(turn);
  const lx = 248 + tz * 18, rx = 312 - tz * 18;
  const legs = [[lx, pose.legL, -1], [rx, pose.legR, 1]];
  if (turn > 0) legs.reverse();                                  // la pierna lejana primero
  for (const [x, a, side] of legs) drawLeg(x, 540, a, side, sitT > 0.5);
  ctx.save();
  ctx.translate(OX, 0); ctx.scale(1 - 0.12 * tz, 1); ctx.translate(-OX, 0);
  rr(222, 512, 116, 42, 16); outlined(C.dark);                    // cadera
  rr(254, 346, 52, 40, 10); outlined(C.dark);                     // cuello
  rr(190, 376, 180, 150, 46); outlined(C.body, 8);                // torso
  ctx.fillStyle = 'rgba(0,0,0,0.15)'; rr(197, 462, 166, 58, 34); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.09)'; rr(204, 386, 62, 30, 14); ctx.fill();
  drawEmblem(280 + turn * 10, 450, 40 - tz * 4);
  drawArm(186 + tz * 12, 404, pose.L1, pose.L2, openL, -1);
  drawArm(374 - tz * 12, 406, pose.R1, pose.R2, openR, 1);
  ctx.save();
  ctx.translate(280, 362); ctx.rotate(-pose.head - 0.03); ctx.translate(-280, -362);
  drawHead(now, face);
  drawAccessory(now, 0);
  ctx.restore();
  ctx.restore();
}

// ---------- dibujo con el arte por piezas ----------
const FACE_ART = {
  eyes: { normal: 'ojos', wide: 'ojos_sorpresa', closed: 'ojos_cerrados', happy: 'ojos_felices', heart: 'ojos_corazon', dizzy: 'ojos_mareados' },
  mouth: { smile: 'boca', grin: 'boca_grande', o: 'boca_o', yawn: 'boca_o', tongue: 'boca_lengua', sleep: 'boca_dormido', wobble: 'boca_ondulada' },
};

function artArm(side, S, a1, a2, open, sc) {
  const name = side < 0 ? 'izq' : 'der';
  const E0 = [S[0], S[1] + 60], W0 = [S[0], S[1] + 116];
  const E = [S[0] + Math.sin(a1) * 60, S[1] + Math.cos(a1) * 60];
  const W = [E[0] + Math.sin(a2) * 56, E[1] + Math.cos(a2) * 56];
  Art.draw(ctx, 'brazo_' + name, sc, S, S, a1);
  Art.draw(ctx, 'antebrazo_' + name, sc, E0, E, a2);
  Art.draw(ctx, open ? `mano_${name}_abierta` : 'mano_' + name, sc, W0, W, a2);
  Art.draw(ctx, 'hombro_' + name, sc);
}

function drawArt(now, face, openL, openR) {
  const sc = L.R * dpr * 1.15;
  const profile = motion.mode === 'walk' && Art.has('perfil_torso') && Art.has('perfil_cabeza') && Math.abs(turn) > 0.5;
  if (profile) { drawArtProfile(now, face, sc); return; }

  for (const [n, P, a] of [['pierna_izq', [248, 540], pose.legL], ['pierna_der', [312, 540], pose.legR]]) {
    ctx.save();
    if (sitT > 0.5) { ctx.translate(P[0], P[1]); ctx.scale(1, 0.8); ctx.translate(-P[0], -P[1]); }
    Art.draw(ctx, n, sc, P, P, a);
    ctx.restore();
  }
  Art.draw(ctx, 'cadera', sc);
  Art.draw(ctx, 'cuello', sc);
  Art.draw(ctx, 'torso', sc);
  artArm(-1, [186, 404], pose.L1, pose.L2, openL, sc);
  artArm(1, [374, 406], pose.R1, pose.R2, openR, sc);

  ctx.save();
  ctx.translate(280, 362); ctx.rotate(-pose.head - 0.03); ctx.translate(-280, -362);
  drawArtHead(now, face, sc);
  ctx.restore();
}

// Pantalla con el brillo de noche, el arcoíris y apagada al dormir
function drawArtScreen(name, face, sc) {
  ctx.save();
  if (lamp > 0.01) { ctx.shadowColor = `rgba(80,220,120,${0.6 * lamp})`; ctx.shadowBlur = 36 * lamp * L.R * dpr; }
  if (cfg.rainbow) ctx.filter = `hue-rotate(${hue - 140}deg)`;
  if (face.sleep) ctx.filter = (ctx.filter === 'none' ? '' : ctx.filter + ' ') + 'brightness(0.6)';
  Art.draw(ctx, name, sc);
  ctx.restore();
}

function drawArtHead(now, face, sc, noFace) {
  const lit = lamp * (face.sleep ? 0.7 : 1);
  // halo de la antena, en la posición girada de la bola
  if (lit > 0.01) {
    const c = Math.cos(antenna), s = Math.sin(antenna);
    const bx = 334 + 18 * c + 78 * s, by = 150 + 18 * s - 78 * c;
    const g = ctx.createRadialGradient(bx, by, 4, bx, by, 72);
    g.addColorStop(0, `rgba(255,190,110,${0.55 * lit})`); g.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.fillStyle = g; ell(bx, by, 72, 72); ctx.fill();
  }
  Art.draw(ctx, 'antena', sc, [334, 150], [334, 150], -antenna);
  if (lit > 0.01) { ctx.globalAlpha = lit; Art.draw(ctx, 'antena_luz', sc, [334, 150], [334, 150], -antenna); ctx.globalAlpha = 1; }
  Art.draw(ctx, 'cabeza', sc);
  if (noFace) return;

  drawArtScreen('pantalla', face, sc);

  const ex = clamp((look.x - 290) / 22, -13, 13), ey = clamp((look.y - 250) / 22, -10, 10);
  const follow = face.eyes === 'normal' || face.eyes === 'wide';
  const fx = turn * 14;
  ctx.save();
  ctx.translate(fx + (follow ? ex : 0), follow ? ey : 0);
  if (face.eyes === 'normal' || face.eyes === 'wide') {
    ctx.translate(290, 248); ctx.scale(1, Math.max(0.08, face.open)); ctx.translate(-290, -248);
  } else if (face.eyes === 'heart') {
    const p = 1 + Math.sin(now / 150) * 0.08;
    ctx.translate(290, 248); ctx.scale(p, p); ctx.translate(-290, -248);
  } else if (face.eyes === 'dizzy') {
    ctx.translate(290, 248); ctx.rotate(Math.sin(now / 120) * 0.15); ctx.translate(-290, -248);
  }
  Art.draw(ctx, FACE_ART.eyes[face.eyes] || 'ojos', sc);
  ctx.restore();

  let mouth = FACE_ART.mouth[face.mouth] || 'boca';
  if (face.mouth === 'talk') mouth = Math.floor(now / 90) % 2 ? 'boca_hablar' : 'boca';
  ctx.save();
  ctx.translate(fx + ex * 0.4, ey * 0.3);
  if (face.mouth === 'yawn') { ctx.translate(290, 300); ctx.scale(1 + face.yawn * 0.3, 1 + face.yawn * 1.2); ctx.translate(-290, -300); }
  Art.draw(ctx, mouth, sc);
  ctx.restore();
  drawAccessory(now, sc);
}

// Paseo en tres cuartos (arte perfil_*): mirando a la derecha, volteado para la izquierda.
// Brazos y piernas se dibujan en 280,y y aquí se llevan a su sitio: el lado cercano delante, el lejano detrás y más oscuro.
const PROFILE = { nearArm: [-20, 0], farArm: [66, -6], nearLeg: [-18, 0], farLeg: [36, 0], screenX: 310 };
// El juego de perfil anterior (sin perfil_antena) tenía brazos y piernas en el mismo punto
const PROFILE_OLD = { nearArm: [0, 0], farArm: [0, 0], nearLeg: [0, 0], farLeg: [0, 0], screenX: 308 };

function drawArtProfile(now, face, sc) {
  const P = Art.has('perfil_antena') ? PROFILE : PROFILE_OLD;
  profilePart.screenX = P.screenX;
  ctx.save();
  if (turn < 0) { ctx.translate(OX * 2, 0); ctx.scale(-1, 1); }
  const sw = Math.sin(walkPh) * 0.5;
  const far = 'brightness(0.72)';
  const arm = (off, a1, a2, dark) => {
    ctx.save();
    ctx.translate(off[0], off[1]);
    if (dark) ctx.filter = far;
    const S = [280, 404], E = [280 + Math.sin(a1) * 60, 404 + Math.cos(a1) * 60];
    Art.draw(ctx, 'perfil_brazo', sc, S, S, a1);
    Art.draw(ctx, 'perfil_antebrazo', sc, [280, 464], E, a2);
    Art.draw(ctx, 'perfil_mano', sc, [280, 520], [E[0] + Math.sin(a2) * 56, E[1] + Math.cos(a2) * 56], a2);
    ctx.restore();
  };
  const leg = (off, a, dark) => {
    ctx.save();
    ctx.translate(off[0], off[1]);
    if (dark) ctx.filter = far;
    Art.draw(ctx, 'perfil_pierna', sc, [280, 540], [280, 540], a);
    ctx.restore();
  };
  arm(P.farArm, sw, sw + 0.3, true);
  leg(P.farLeg, -sw, true);
  leg(P.nearLeg, sw, false);
  Art.draw(ctx, 'perfil_torso', sc);
  ctx.save();
  ctx.translate(280, 362); ctx.rotate(-0.04); ctx.translate(-280, -362);
  Art.draw(ctx, 'perfil_antena', sc, [334, 150], [334, 150], -antenna);
  if (lamp > 0.01) { ctx.globalAlpha = lamp; Art.draw(ctx, 'perfil_antena_luz', sc, [334, 150], [334, 150], -antenna); ctx.globalAlpha = 1; }
  Art.draw(ctx, 'perfil_cabeza', sc);
  if (Art.has('perfil_pantalla')) drawArtScreen('perfil_pantalla', face, sc);
  drawProfileFace(now, face, sc);
  ctx.restore();
  arm(P.nearArm, -sw, -sw + 0.3, false);
  ctx.restore();
}

// Cara y disfraz en tres cuartos. Si falta la pieza perfil_*, se usa la de frente estrechada sobre la pantalla.
const PROFILE_FACE = {
  eyes: { normal: 'perfil_ojos', wide: 'perfil_ojos', closed: 'perfil_ojos_cerrados', happy: 'perfil_ojos_felices' },
  mouth: { smile: 'perfil_boca', grin: 'perfil_boca', o: 'perfil_boca_o', talk: 'perfil_boca_hablar' },
};
function squeeze(cx, from, k) { ctx.translate(cx, 0); ctx.scale(k, 1); ctx.translate(-from, 0); }
function profilePart(own, front, blink) {
  ctx.save();
  if (own && Art.has(own)) {
    if (blink) { ctx.translate(0, 248); ctx.scale(1, blink); ctx.translate(0, -248); }
    Art.draw(ctx, own, profilePart.sc);
  } else {
    squeeze(profilePart.screenX, 290, 0.6);
    if (blink) { ctx.translate(0, 248); ctx.scale(1, blink); ctx.translate(0, -248); }
    Art.draw(ctx, front, profilePart.sc);
  }
  ctx.restore();
}
function drawProfileFace(now, face, sc) {
  profilePart.sc = sc;
  const blink = face.eyes === 'normal' || face.eyes === 'wide' ? Math.max(0.08, face.open) : 0;
  profilePart(PROFILE_FACE.eyes[face.eyes], FACE_ART.eyes[face.eyes] || 'ojos', blink);
  const talking = Bubble.visible() && Math.floor(now / 90) % 2;
  profilePart(talking ? 'perfil_boca_hablar' : PROFILE_FACE.mouth[face.mouth], talking ? 'boca_hablar' : FACE_ART.mouth[face.mouth] || 'boca');
  if (!season) return;
  const own = 'perfil_' + ACCESSORY_ART[season];
  if (Art.has(own)) { Art.draw(ctx, own, sc); return; }
  ctx.save();
  if (HATS.includes(season)) squeeze(298, 280, 0.66);
  else squeeze(profilePart.screenX, 290, 0.6);
  const t = turn; turn = 0;                                      // el dibujo por código no debe desplazarse otra vez
  drawAccessory(now, sc);
  turn = t;
  ctx.restore();
}

// ---------- bucle principal ----------
let frameCount = 0;
function frame(now) {
  if (hidden) return;
  requestAnimationFrame(frame);
  const isSleeping = sleeping();
  frameCount++;
  if (isSleeping && !zzz.length && frameCount % 3) return;       // dormido: ~20 fps basta

  const busy = !!gesture || !!game;
  if (isSleeping !== wasSleeping || busy !== lastState.includes('g')) {
    wasSleeping = isSleeping;
    lastState = busy ? 'g' : '';
    api.state({ sleeping: isSleeping, busy });
  }

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.scale(dpr, dpr);
  if (cfg.rainbow) hue = (hue + 0.3) % 360;

  if (now > nextBlink) { blink = 1; nextBlink = now + 2500 + Math.random() * 3500; }
  blink = Math.max(0, blink - 0.12);

  // lámpara: parpadeo de arranque como las de descarga y luego sube poco a poco
  if (now < flickerUntil && lampTarget === 1) {
    const left = (flickerUntil - now) / 1800;
    lamp = left > 0.45 ? (Math.random() < 0.35 ? 0.8 : 0.05) : lerp(lamp, 1, 0.08);
  } else lamp = lerp(lamp, lampTarget, 0.06);

  const mode = motion.mode;
  const loving = hoverSince && now - hoverSince > 1500 && !pressed && !gesture && mode === 'stand';

  // en reposo: mano en la cadera
  let T = { L1: -0.2, L2: -0.05, R1: 0.42, R2: -0.75, legL: 0, legR: 0, head: 0 };
  let openL = false, openR = false;
  let face = { eyes: 'normal', mouth: 'smile', open: blink > 0 ? Math.abs(blink * 2 - 1) : 1, sleep: false };
  const breath = Math.sin(now / 650);
  sx = 1 + breath * 0.012; sy = 1 - breath * 0.012;
  rot = 0; let tilt = 0, bx = 0, by = 0, k = 0.2;
  const sitting = mode === 'sit';
  sitT = lerp(sitT, sitting ? 1 : 0, 0.15);

  T.head = clamp((mouse.x - L.W / 2) / 900, -0.08, 0.08);

  const idleFor = now - lastMouseMove;
  if (idleFor < 2000) yawned = false;
  else if (!yawned && idleFor > SLEEP_MS - 6000 && !gesture && (mode === 'stand' || mode === 'sit') && !Bubble.visible()) {
    yawned = true; startGesture('yawn');
  }
  let lookAt = null;

  if (gesture) {
    const t = (now - gesture.t0) / gesture.dur;
    const ts = (now - gesture.t0) / 1000;
    if (t >= 1) { if (gesture.type === 'flip') boing = 1.4; gesture = null; }
    else if (gesture.type === 'wave') {
      T.L1 = -1.35; T.L2 = -2.85 + Math.sin(ts * 12) * 0.4; openL = true;
      T.head = -0.06; face.mouth = 'grin'; k = 0.3;
      if (t > 0.85) { T.L1 = -0.2; T.L2 = -0.05; }
    } else if (gesture.type === 'dance') {
      const ph = ts * 7.5;
      T.L1 = -1.3 + Math.sin(ph) * 0.7; T.L2 = -2.4 + Math.sin(ph) * 0.6;
      T.R1 = 1.3 + Math.sin(ph) * 0.7; T.R2 = 2.4 + Math.sin(ph) * 0.6;
      openL = openR = true;
      bx = Math.sin(ph / 2) * 10; tilt = Math.sin(ph / 2) * 0.08;
      T.head = Math.sin(ph / 2) * 0.12;
      if (!sitting) { T.legL = Math.max(0, Math.sin(ph / 2)) * 0.25; T.legR = -Math.max(0, -Math.sin(ph / 2)) * 0.25; }
      by -= Math.abs(Math.sin(ph)) * 8;
      face.eyes = 'happy'; face.mouth = 'grin'; k = 0.35;
    } else if (gesture.type === 'flip') {
      const pre = 0.15, post = 0.88;
      if (t < pre) {
        const q = Math.sin((t / pre) * Math.PI); sx += 0.12 * q; sy -= 0.16 * q;
        T.L1 = -0.6; T.R1 = 0.6;
      } else if (t < post) {
        const p = (t - pre) / (post - pre);
        by -= 110 * L.size * 4 * p * (1 - p);
        rot = easeInOut(p) * Math.PI * 2;
        T.L1 = -2.5; T.L2 = -3.0; T.R1 = 2.5; T.R2 = 3.0; openL = openR = true;
        T.legL = -0.35; T.legR = 0.35;
        face.eyes = 'happy';
      } else {
        const q = Math.sin(((t - post) / (1 - post)) * Math.PI); sx += 0.15 * q; sy -= 0.15 * q;
      }
      k = 0.3;
    } else if (gesture.type === 'watch') {
      // brazo izquierdo cruzado delante, mira la muñeca
      T.L1 = 0.75; T.L2 = 2.3; T.head = -0.1;
      face.eyes = t > 0.25 && t < 0.85 ? 'normal' : face.eyes; face.mouth = 'o'; k = 0.25;
      lookAt = { x: 230, y: 330 };
    } else if (gesture.type === 'yawn') {
      const q = Math.sin(Math.min(1, t * 1.2) * Math.PI);
      T.L1 = -0.2 - 2.4 * q; T.L2 = -0.1 - 2.9 * q; T.R1 = 0.2 + 2.4 * q; T.R2 = 0.1 + 2.9 * q;
      openL = openR = q > 0.5;
      sy += 0.06 * q; sx -= 0.03 * q;
      face.eyes = 'closed'; face.mouth = 'yawn'; face.yawn = q; k = 0.15;
    } else if (gesture.type === 'stretch') {
      // brazos arriba y abiertos en V, de puntillas
      const q = Math.sin(Math.min(1, t * 1.1) * Math.PI);
      T.L1 = -0.2 - 2.05 * q; T.L2 = -0.05 - 2.45 * q; T.R1 = 0.2 + 2.05 * q; T.R2 = 0.05 + 2.45 * q;
      openL = openR = q > 0.4;
      sy += 0.09 * q; sx -= 0.05 * q; by -= 6 * q;
      T.head = -0.1 * q;
      face.eyes = 'closed'; face.mouth = 'grin'; k = 0.15;
    } else if (gesture.type === 'sneeze') {
      if (t < 0.42) { T.head = 0.15 * (t / 0.42); face.eyes = 'closed'; face.mouth = 'o'; tilt = -0.06 * (t / 0.42); }
      else { const q = Math.max(0, 1 - (t - 0.42) * 3); T.head = -0.2 * q; tilt = 0.12 * q; face.eyes = 'closed'; face.mouth = 'grin'; }
      k = 0.4;
    } else if (gesture.type === 'trip') {
      const q = Math.sin(t * Math.PI);
      tilt = motion.dir * 0.35 * q; by += 6 * q;
      T.L1 = -1.8 * q; T.L2 = -2.2 * q; T.R1 = 1.8 * q; T.R2 = 2.2 * q; openL = openR = true;
      T.legL = motion.dir * 0.5 * q; T.legR = -motion.dir * 0.2 * q;
      face.eyes = 'wide'; face.mouth = 'o'; k = 0.45;
    }
  } else if (mode === 'drag') {
    const ph = now / 120;
    T.L1 = -2.5 + Math.sin(ph) * 0.35; T.L2 = -2.9 + Math.sin(ph + 1) * 0.45;
    T.R1 = 2.5 - Math.sin(ph + 0.5) * 0.35; T.R2 = 2.9 - Math.sin(ph + 1.5) * 0.45;
    openL = openR = true;
    T.legL = clamp(-motion.vx * 0.0006, -0.6, 0.6) + Math.sin(ph * 0.8) * 0.2;
    T.legR = clamp(-motion.vx * 0.0006, -0.6, 0.6) - Math.sin(ph * 0.8) * 0.2;
    tilt = clamp(-motion.vx * 0.00025, -0.35, 0.35);
    face.eyes = 'wide'; face.mouth = 'o'; k = 0.3;
  } else if (mode === 'fall') {
    const ph = now / 70;
    T.L1 = -2.6 + Math.sin(ph) * 0.4; T.L2 = -2.8 + Math.sin(ph + 1) * 0.5;
    T.R1 = 2.6 - Math.sin(ph + 0.6) * 0.4; T.R2 = 2.8 - Math.sin(ph + 1.6) * 0.5;
    openL = openR = true;
    T.legL = -0.3 + Math.sin(ph) * 0.25; T.legR = 0.3 - Math.sin(ph) * 0.25;
    tilt = clamp(motion.vx * 0.0003, -0.4, 0.4);
    face.eyes = 'wide'; face.mouth = 'o'; k = 0.35;
  } else if (mode === 'crouch') {
    sx += 0.12; sy -= 0.16;
    T.L1 = -0.7; T.R1 = 0.7; T.L2 = -0.3; T.R2 = 0.3;
    face.mouth = 'grin'; k = 0.35;
  } else if (mode === 'jump') {
    T.L1 = -2.4; T.L2 = -2.9; T.R1 = 2.4; T.R2 = 2.9; openL = openR = true;
    T.legL = -0.25; T.legR = 0.25;
    sx -= 0.05; sy += 0.08;
    tilt = motion.dir * 0.12;
    face.eyes = 'happy'; face.mouth = 'grin'; k = 0.35;
  } else if (mode === 'walk') {
    walkPh += 0.16 * L.size;
    const s = Math.sin(walkPh), sw = 0.38 + 0.22 * Math.abs(turn);
    T.legL = s * sw; T.legR = -s * sw;
    T.L1 = -0.2 - s * 0.35; T.L2 = -0.1 - s * 0.2;
    T.R1 = 0.2 - s * 0.35; T.R2 = 0.1 - s * 0.2;
    by -= Math.abs(Math.cos(walkPh)) * 5 * L.size;
    tilt = motion.dir * 0.05 + s * 0.02;
    T.head = motion.dir * 0.05;
    k = 0.35;
  } else if (isSleeping) {
    T.L1 = -0.12; T.L2 = 0; T.R1 = 0.12; T.R2 = 0; T.head = 0.14;
    face.eyes = 'closed'; face.mouth = 'sleep'; face.sleep = true;
    sx = 1 + breath * 0.025; sy = 1 - breath * 0.025;
    if (Math.random() < 0.012) zzz.push({ t0: now });
    k = 0.05;
  } else if (loving) {
    face.eyes = 'heart'; face.mouth = 'grin';
    T.head = Math.sin(now / 400) * 0.06;
  }

  if (sitting && !gesture) {
    const sw = Math.sin(now / 420);
    T.legL = 0.15 + sw * 0.25; T.legR = -0.15 + sw * 0.25;
    if (!isSleeping) { T.L1 = -0.55; T.L2 = -0.1; T.R1 = 0.55; T.R2 = 0.1; }
  }
  if (now < dizzyUntil) { face.eyes = 'dizzy'; face.mouth = 'wobble'; T.head = Math.sin(now / 120) * 0.1; }
  else if (now < tongueUntil && !face.sleep) face.mouth = 'tongue';
  else if (Bubble.visible() && face.mouth === 'smile' && !isSleeping) face.mouth = 'talk';

  turn = lerp(turn, mode === 'walk' ? motion.dir : 0, 0.1);
  for (const key in T) pose[key] = lerp(pose[key], T[key], k);
  bodyX = lerp(bodyX, bx, 0.2);
  yOff = lerp(yOff, by, 0.5);

  if (boing > 0) {
    const b = Math.sin(boing * Math.PI * 3) * boing * 0.05;
    sx += b; sy -= b; boing = Math.max(0, boing - 0.04);
  }

  // muelle de la antena
  const force = -antenna * 0.08 - antennaV * 0.12 + motion.vx * 0.00004 - (pose.head - T.head) * 0.4
    + (mode === 'fall' ? -0.01 : 0) + (mode === 'walk' ? Math.sin(walkPh * 2) * 0.006 : 0);
  antennaV += force + (gesture && gesture.type === 'dance' ? Math.sin(now / 130) * 0.01 : 0);
  antenna = clamp(antenna + antennaV, -0.7, 0.7);

  const R = L.R, ax = L.W / 2 + bodyX, ay = L.CY;
  const pivot = FEET - (FEET - HIP) * sitT;
  const air = mode === 'fall' || mode === 'jump' || mode === 'drag';

  // luz de farola en el suelo
  if (lamp > 0.02 && !air) {
    const g = ctx.createRadialGradient(ax, ay, 2, ax, ay, 120 * L.size);
    g.addColorStop(0, `rgba(255,180,90,${0.22 * lamp})`);
    g.addColorStop(1, 'rgba(255,170,80,0)');
    ctx.fillStyle = g; ell(ax, ay, 120 * L.size, 22 * L.size); ctx.fill();
  }
  // sombra
  if (!air) {
    const lift = clamp(-yOff / (110 * L.size), 0, 1);
    ctx.fillStyle = `rgba(0,0,0,${0.22 * (1 - lift * 0.7) * (1 - sitT * 0.6)})`;
    ell(ax, ay + 2, 72 * L.size * (1 - lift * 0.4), 7 * L.size * (1 - lift * 0.4)); ctx.fill();
  }

  const target = lookAt || toLocal(mouse.x, mouse.y);
  look.x = lerp(look.x, target.x, 0.3);
  look.y = lerp(look.y, target.y, 0.3);

  // ---- dibujo ----
  ctx.save();
  ctx.translate(ax, ay + yOff);
  ctx.rotate(tilt);
  ctx.scale(sx, sy);
  ctx.translate(0, -(CENTER_Y - (FEET - pivot)) * R); ctx.rotate(rot); ctx.translate(0, (CENTER_Y - (FEET - pivot)) * R);
  ctx.scale(R, R);
  ctx.translate(-OX, -pivot);
  matrix = ctx.getTransform();
  ctx.lineJoin = 'round';

  if (Art.ready) drawArt(now, face, openL, openR);
  else drawProcedural(now, face, openL, openR);
  drawStats(now);
  ctx.restore();

  // Zzz
  for (let i = zzz.length - 1; i >= 0; i--) {
    const z = zzz[i], a = (now - z.t0) / 2500;
    if (a > 1 || !isSleeping) { zzz.splice(i, 1); continue; }
    ctx.globalAlpha = 1 - a;
    ctx.fillStyle = '#2b4a45';
    ctx.font = `bold ${(12 + a * 12) * L.size}px "Segoe UI", sans-serif`;
    ctx.fillText('z', ax + (40 + a * 30 + Math.sin(a * 8) * 5) * L.size, ay - (230 + a * 40) * L.size);
    ctx.globalAlpha = 1;
  }

  drawBall(now, ax, ay);
  stepGame(now, ax, ay);

  Bubble.tick(now);
  if (Bubble.visible()) Bubble.place(ax, ay + yOff * 0.3 - (pivot - 40) * R - 6, L.W);
}

// ---------- pelota ----------
// Otro Civitro de la red ha hecho push: la pelota entra por un lado, rebota en Civitro y sale por el otro.
let ball = null;
function throwBall(name) {
  if (hidden || ball) return;
  wake(true);
  ball = { t0: performance.now(), from: Math.random() < 0.5 ? -1 : 1, name, hit: false };
}
function drawBall(now, ax, ay) {
  if (!ball) return;
  const t = (now - ball.t0) / 1000, s = L.size, r = 22 * s;
  const head = { x: ax + ball.from * 20 * s, y: ay - 400 * L.R };
  let x, y;
  if (t < 0.9) {
    const p = t / 0.9, x0 = ball.from < 0 ? -r : L.W + r;
    x = x0 + (head.x - x0) * p; y = head.y - 60 * s * Math.sin(p * Math.PI) + (1 - p) * 40 * s;
  } else {
    if (!ball.hit) {
      ball.hit = true; boing = 1.3; dizzyUntil = now + 900; Sound.boing();
      setTimeout(() => Chatter.say('peer_ball', { name: ball ? ball.name : 'alguien' }, { important: true }), 300);
    }
    const p = (t - 0.9) / 0.9, x1 = ball.from < 0 ? L.W + r : -r;
    x = head.x + (x1 - head.x) * p; y = head.y - 90 * s * Math.sin(p * Math.PI) + p * 120 * s;
    if (p >= 1) { ball = null; return; }
  }
  ctx.save();
  ctx.translate(x, y); ctx.rotate(t * 8 * -ball.from);
  const seg = ['#f07f2a', '#f3f0e4', '#3d7be0', '#f3f0e4'];
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, i * Math.PI / 2, (i + 1) * Math.PI / 2); ctx.closePath();
    ctx.fillStyle = seg[i]; ctx.fill();
  }
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.lineWidth = 2.5 * Math.max(1, s * 1.5); ctx.strokeStyle = C.line; ctx.stroke();
  ctx.restore();
}
// ---------- barras de comida, energía y humor en la barriga ----------
// Debajo del emblema, en unidades del dibujo. Si una baja del 25 %, parpadea.
const STATS = [['food', '#f07f2a'], ['energy', '#f2c94c'], ['mood', '#e2557b']];
function drawStats(now) {
  if (cfg.petNeeds === false || rot || Math.abs(turn) > 0.5) return;   // ni en volteretas ni de perfil
  const pet = { food: 70, energy: 80, mood: 60, ...(cfg.pet || {}) };
  const x = 222 + turn * 10, w = 116, h = 9, gap = 4;
  let y = 494;
  ctx.save();
  for (const [k, color] of STATS) {
    const v = clamp(pet[k] / 100, 0, 1);
    rr(x, y, w, h, h / 2); ctx.fillStyle = 'rgba(15,35,38,0.55)'; ctx.fill();
    const low = v < 0.25 && Math.sin(now / 250) > 0;
    if (v > 0.02) { rr(x, y, Math.max(h, w * v), h, h / 2); ctx.fillStyle = low ? '#ff3b3b' : color; ctx.fill(); }
    ctx.lineWidth = 2.5; ctx.strokeStyle = C.line; rr(x, y, w, h, h / 2); ctx.stroke();
    y += h + gap;
  }
  ctx.restore();
}

function paintBall(x, y, r, spin) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(spin);
  const seg = ['#f07f2a', '#f3f0e4', '#3d7be0', '#f3f0e4'];
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, i * Math.PI / 2, (i + 1) * Math.PI / 2); ctx.closePath();
    ctx.fillStyle = seg[i]; ctx.fill();
  }
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.lineWidth = 2.5 * Math.max(1, L.size * 1.5); ctx.strokeStyle = C.line; ctx.stroke();
  ctx.restore();
}

// ---------- minijuego: que la pelota no toque el suelo ----------
// Civitro la lanza hacia arriba; cada clic sobre ella la vuelve a subir. Si cae al suelo o sale por un lado, se acaba.
let game = null;
function startGame() {
  if (hidden || game) return;
  wake(true);
  const s = L.size;
  game = { x: L.W / 2, y: L.CY - 300 * L.R, vx: (Math.random() - 0.5) * 80 * s, vy: -420 * s, r: 20 * s, n: 0, last: performance.now(), spin: 0 };
  Sound.jump();
  Chatter.say('game_start', {}, { solicited: true });
}
api.onGame((what) => { if (what === 'start') startGame(); });
function overGameBall(x, y) {
  return !!game && Math.hypot(x - game.x, y - game.y) < game.r * 1.8;
}
function kickGameBall(x) {
  const s = L.size;
  game.n += 1;
  game.vy = -(430 + Math.min(game.n, 20) * 8) * s;
  game.vx = clamp((game.x - x) * 6 + (Math.random() - 0.5) * 120 * s, -260 * s, 260 * s);
  Sound.boing(); boing = 0.6;
}
function stepGame(now, ax, ay) {
  if (!game) return;
  const dt = Math.min(0.05, (now - game.last) / 1000), s = L.size;
  game.last = now;
  game.vy += 900 * s * dt;
  game.x += game.vx * dt; game.y += game.vy * dt;
  game.spin += game.vx * dt * 0.05;
  if (game.y < game.r) { game.y = game.r; game.vy = Math.abs(game.vy) * 0.5; }
  if (game.x < game.r || game.x > L.W - game.r) { game.x = clamp(game.x, game.r, L.W - game.r); game.vx *= -0.8; }
  if (game.y > ay - game.r) { endGame(); return; }
  paintBall(game.x, game.y, game.r, game.spin);
  ctx.fillStyle = C.line;
  ctx.font = `bold ${16 * s}px "Segoe UI", sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(String(game.n), game.x, game.y - game.r - 6 * s);
  ctx.textAlign = 'start';
}
function endGame() {
  const n = game.n;
  game = null;
  Sound.land(0.6); boing = 1;
  const best = Number(localStorage.getItem('mejorPelota') || 0);
  api.pet('game', n);
  if (n > best && n > 0) {
    localStorage.setItem('mejorPelota', String(n));
    startGesture('dance');
    Chatter.say('game_record', { n }, { solicited: true });
  } else {
    dizzyUntil = performance.now() + 900;
    Chatter.say('game_over', { n, best: best ? `Tu récord: ${best}.` : '' }, { solicited: true });
  }
}

// ---------- batería (solo portátiles) ----------
if (navigator.getBattery) {
  navigator.getBattery().then((b) => {
    let lastLow = 0;
    const check = () => {
      if (cfg.sysWatch === false || b.charging || b.level > 0.15) return;
      if (Date.now() - lastLow < 30 * 60000) return;
      lastLow = Date.now();
      Chatter.say('sys_battery', { n: Math.round(b.level * 100) }, { important: true });
    };
    b.addEventListener('levelchange', check);
    b.addEventListener('chargingchange', check);
    check();
  }).catch(() => {});
}

requestAnimationFrame(frame);

// charla suelta de vez en cuando
setInterval(() => {
  if (!sleeping() && !gesture && !dragging && Math.random() < 0.5) Chatter.idle();
}, 60000);
setInterval(() => {
  if (!sleeping() && !gesture && !dragging && motion.mode === 'stand' && Math.random() < 0.35) {
    const r = Math.random();
    startGesture(r < 0.5 ? 'wave' : r < 0.85 ? 'dance' : 'sneeze');
  }
}, 45000);

// Momentos del día, una vez cada uno: madrugón, comer tarde y salida del viernes
function moment(key, fn) {
  const day = new Date().toDateString();
  let done = {};
  try { done = JSON.parse(localStorage.getItem('momentos') || '{}'); } catch {}
  if (done.day !== day) done = { day, keys: [] };
  if (done.keys.includes(key)) return;
  done.keys.push(key);
  localStorage.setItem('momentos', JSON.stringify(done));
  fn();
}
setInterval(() => {
  const d = new Date(), wd = d.getDay(), m = d.getHours() * 60 + d.getMinutes();
  if (wd === 0 || wd === 6 || isQuiet() || hidden || performance.now() - lastMouseMove > 120000) return;
  if (m < 8 * 60 + 30) moment('morning', () => { startGesture('yawn'); setTimeout(() => Chatter.say('morning', {}, { important: true }), 1800); });
  if (m >= 14 * 60 + 30 && m < 15 * 60) moment('hungry', () => { Sound.grumble(); boing = 0.8; setTimeout(() => Chatter.say('hungry', {}, { important: true }), 400); });
  const out = Calendar.toMin(cfg.leaveFriday || '15:00');
  if (wd === 5 && m >= out && m < out + 30) moment('fridayOut', () => { startGesture('dance'); Chatter.say('fridayOut', {}, { important: true }); });
}, 30000);

// 13:59 y 17:59: mira el reloj
let lastWatch = '';
setInterval(() => {
  const d = new Date(), hm = `${d.getHours()}:${d.getMinutes()}`;
  if ((hm === '17:59' || hm === '13:59') && hm !== lastWatch && d.getDay() >= 1 && d.getDay() <= 5) {
    lastWatch = hm;
    wake(true);
    startGesture('watch');
    setTimeout(() => Chatter.say(hm === '17:59' ? 'watch' : 'watchLunch', {}, { important: true }), 1200);
  }
}, 15000);
