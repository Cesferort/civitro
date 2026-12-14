// Civitro: dibujo, gestos y reacciones.
// El dibujo está hecho en unidades de ~512x768; (OX, 650) son los pies y (OX, HIP) la cadera.
const OX = 280, FEET = 650, HIP = 545, CENTER_Y = 290;
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');

const api = window.civitro || {
  onTick() {}, onEvent() {}, onGesture() {}, onConfig() {}, onHidden() {}, onDpr() {},
  setIgnore() {}, dragStart() {}, dragEnd() {}, menu() {}, state() {},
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

const isQuiet = () => {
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
  applyQuiet();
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
}

api.onGesture((g) => { startGesture(g); if (g === 'flip' && Math.random() < 0.3) setTimeout(() => Chatter.say('flip', {}, { solicited: true }), 900); });
api.onHidden((h) => { hidden = h; if (!h) requestAnimationFrame(frame); });

api.onEvent((e) => {
  const asleep = sleeping();
  switch (e.type) {
    case 'hello': setTimeout(() => { startGesture('wave'); Chatter.say('hello', {}, { important: true }); }, 600); break;
    case 'land':
      if (e.speed > 1300) {
        boing = 1.5; dizzyUntil = performance.now() + 1800; Sound.land(1);
        if (!Bubble.visible()) Chatter.say('landHard', {}, { solicited: true });
      } else if (e.speed > 500) { boing = 1.2; Sound.land(0.5); } else { boing = 0.8; Sound.land(0.2); }
      break;
    case 'fall': Chatter.say('fall_' + e.reason, {}, { solicited: true }); break;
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
  if (motion.mode !== 'stand' && motion.mode !== 'sit' && type !== 'wave') return;
  const dur = { wave: 2200, dance: 3800, flip: 1200 }[type] || 2000;
  gesture = { type, t0: performance.now(), dur };
  if (type === 'wave') lastWave = performance.now();
  if (type === 'flip') { tongueUntil = performance.now() + dur + 1800; Sound.jump(); }
  if (type === 'dance' && Math.random() < 0.4) Chatter.say('dance', {}, { solicited: true });
  lastMouseMove = performance.now();
}

// ---------- hit test ----------
function toLocal(x, y) {
  const p = matrix.inverse().transformPoint(new DOMPoint(x * dpr, y * dpr));
  return { x: p.x, y: p.y };
}
function overRobot(x, y) {
  if (Bubble.contains(x, y)) return true;
  const p = toLocal(x, y);
  if (p.x > 92 && p.x < 462 && p.y > 136 && p.y < 372) return true;            // cabeza y orejas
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
  if (!dragMoved && overRobot(e.clientX, e.clientY)) startGesture('flip');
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
  ctx.fillStyle = C.eye; ctx.strokeStyle = C.eye; ctx.lineCap = 'round';
  for (const x0 of [CXF - 44, CXF + 44]) {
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
  const mx = CXF + ex * 0.4, my = 296 + ey * 0.3;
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
  // orejas
  for (const [x, s] of [[146, -1], [412, 1]]) {
    ell(x + s * 6, 262, 36, 44); outlined(C.body);
    ell(x + s * 14, 262, 20, 28); outlined(C.dark, 5);
    shine(x + s * 2 - 6, 238, 7, 12, 0.2, 0.12);
  }
  // carcasa
  rr(148, 146, 264, 214, 58); outlined(C.body, 8);
  ctx.fillStyle = 'rgba(0,0,0,0.16)'; rr(154, 300, 252, 54, 40); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.08)'; rr(160, 152, 120, 30, 16); ctx.fill();
  rr(176, 160, 228, 188, 44); outlined(C.bezel, 6);
  ctx.fillStyle = C.bezelHi; rr(186, 164, 160, 12, 6); ctx.fill();
  drawFace(now, face);
}

// ---------- bucle principal ----------
let frameCount = 0;
function frame(now) {
  if (hidden) return;
  requestAnimationFrame(frame);
  const isSleeping = sleeping();
  frameCount++;
  if (isSleeping && !zzz.length && frameCount % 3) return;       // dormido: ~20 fps basta

  if (isSleeping !== wasSleeping || !!gesture !== lastState.includes('g')) {
    wasSleeping = isSleeping;
    lastState = gesture ? 'g' : '';
    api.state({ sleeping: isSleeping, busy: !!gesture });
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
    const s = Math.sin(walkPh);
    T.legL = s * 0.38; T.legR = -s * 0.38;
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

  look.x = lerp(look.x, toLocal(mouse.x, mouse.y).x, 0.3);
  look.y = lerp(look.y, toLocal(mouse.x, mouse.y).y, 0.3);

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

  drawLeg(248, 540, pose.legL, -1, sitT > 0.5);
  drawLeg(312, 540, pose.legR, 1, sitT > 0.5);
  rr(222, 512, 116, 42, 16); outlined(C.dark);                    // cadera
  rr(254, 346, 52, 40, 10); outlined(C.dark);                     // cuello
  rr(190, 376, 180, 150, 46); outlined(C.body, 8);                // torso
  ctx.fillStyle = 'rgba(0,0,0,0.15)'; rr(197, 462, 166, 58, 34); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.09)'; rr(204, 386, 62, 30, 14); ctx.fill();
  drawEmblem(280, 450, 40);
  drawArm(186, 404, pose.L1, pose.L2, openL, -1);
  drawArm(374, 406, pose.R1, pose.R2, openR, 1);
  ctx.save();
  ctx.translate(280, 362); ctx.rotate(-pose.head - 0.03); ctx.translate(-280, -362);
  drawHead(now, face);
  ctx.restore();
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

  Bubble.tick(now);
  if (Bubble.visible()) Bubble.place(ax, ay + yOff * 0.3 - (pivot - 40) * R - 6, L.W);
}
requestAnimationFrame(frame);

// charla suelta de vez en cuando
setInterval(() => {
  if (!sleeping() && !gesture && !dragging && Math.random() < 0.5) Chatter.idle();
}, 60000);
setInterval(() => {
  if (!sleeping() && !gesture && !dragging && motion.mode === 'stand' && Math.random() < 0.35) {
    startGesture(Math.random() < 0.6 ? 'wave' : 'dance');
  }
}, 45000);
