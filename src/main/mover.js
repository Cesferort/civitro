// Dónde está Civitro y cómo se mueve: suelo (barra de tareas), bordes de ventanas, saltos y caídas.
// Todo en DIP. (x, y) es el punto de apoyo: entre los pies de pie, la cadera sentado.
const { screen } = require('electron');
const win32 = require('./win32');

const GRAVITY = 2600;
const WALK_SPEED = 55;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (opts) => {
  const total = opts.reduce((s, o) => s + o.w, 0);
  let r = Math.random() * total;
  for (const o of opts) if ((r -= o.w) <= 0) return o;
  return opts[opts.length - 1];
};

function createMover({ getWin, layout, cfg, emit, ownHwnds }) {
  const s = {
    mode: 'stand', x: 0, y: 0, vx: 0, vy: 0, dir: 1,
    surface: { kind: 'floor' },
    target: null, jump: null, t: 0,
    drag: null, edges: [], edgesAt: 0,
    nextDecision: Date.now() + rand(6000, 12000),
    lastPoll: 0,
  };
  let L = layout();

  const displayAt = (x, y) => screen.getDisplayNearestPoint({ x: Math.round(x), y: Math.round(y - 20) });
  function floorOf(x, y) {
    const wa = displayAt(x, y).workArea;
    return { y: wa.y + wa.height, x0: wa.x + L.halfW, x1: wa.x + wa.width - L.halfW, wa };
  }
  function bounds() {
    const all = screen.getAllDisplays().map((d) => d.workArea);
    return {
      x0: Math.min(...all.map((a) => a.x)) + L.halfW,
      x1: Math.max(...all.map((a) => a.x + a.width)) - L.halfW,
    };
  }

  function place() {
    const win = getWin();
    if (!win || win.isDestroyed()) return;
    win.setBounds({ x: Math.round(s.x - L.W / 2), y: Math.round(s.y - L.CY), width: L.W, height: L.H });
  }

  // ---------- bordes de ventanas ----------
  function refreshEdges() {
    s.edgesAt = Date.now();
    if (!win32.available()) { s.edges = []; return s.edges; }
    const list = win32.listWindows(ownHwnds());
    const rects = list.map((w) => {
      const r = screen.screenToDipRect(null, { x: w.rect.left, y: w.rect.top, width: w.rect.right - w.rect.left, height: w.rect.bottom - w.rect.top });
      return { ...w, r };
    });
    s.edges = [];
    rects.forEach((w, i) => {
      if (w.maximized) return;
      const wa = displayAt(w.r.x + w.r.width / 2, w.r.y + 20).workArea;
      if (w.r.y - L.bodyH < wa.y || w.r.y > wa.y + wa.height - 40) return;
      s.edges.push({
        hwnd: w.hwnd, title: w.title, y: w.r.y,
        x0: w.r.x + L.halfW * 0.6, x1: w.r.x + w.r.width - L.halfW * 0.6,
        above: rects.slice(0, i).map((o) => o.r),
      });
    });
    return s.edges;
  }
  function freeAt(e, x) {
    if (x < e.x0 || x > e.x1) return false;
    const py = e.y - 6;
    return !e.above.some((r) => x >= r.x - 10 && x <= r.x + r.width + 10 && py >= r.y && py <= r.y + r.height);
  }
  const edgeOf = (hwnd) => s.edges.find((e) => e.hwnd === hwnd);

  // ---------- cambios de modo ----------
  function setMode(mode) {
    if (s.mode === mode) return;
    s.mode = mode;
    s.t = 0;
  }
  function land(surface, speed) {
    s.surface = surface;
    s.vx = s.vy = 0;
    setMode('stand');
    s.nextDecision = Date.now() + rand(3000, 8000);
    emit('land', { speed, onWindow: surface.kind === 'win', title: surface.title || '' });
    if (surface.kind === 'floor') cfg.save({ spot: { x: Math.round(s.x), y: Math.round(s.y) } });
  }
  function fall(reason, vx = 0, vy = 0) {
    if (reason) emit('fall', { reason });
    s.surface = null;
    s.vx = vx; s.vy = vy;
    s.bounced = false;
    refreshEdges();
    setMode('fall');
  }
  function walkTo(x) {
    const span = spanOfSurface();
    s.target = Math.min(Math.max(x, span.x0), span.x1);
    if (Math.abs(s.target - s.x) < 8) return;
    s.dir = s.target > s.x ? 1 : -1;
    setMode('walk');
  }
  function jumpTo(x1, y1, surface) {
    const dx = x1 - s.x, dy = y1 - s.y;
    const T = Math.min(1.3, 0.55 + Math.hypot(dx, dy) / 1400);
    s.jump = { x0: s.x, y0: s.y, x1, y1, T, arc: 70 + Math.max(0, -dy) * 0.25, surface };
    s.dir = dx >= 0 ? 1 : -1;
    setMode('crouch');
  }
  function spanOfSurface() {
    if (s.surface && s.surface.kind === 'win') {
      const e = edgeOf(s.surface.hwnd);
      if (e) return { x0: e.x0, x1: e.x1 };
    }
    const f = floorOf(s.x, s.y);
    return { x0: f.x0, x1: f.x1 };
  }

  // ---------- decisiones ----------
  function decide() {
    const c = cfg.load();
    s.nextDecision = Date.now() + rand(5000, 14000);
    const onWin = s.surface && s.surface.kind === 'win';
    const opts = [{ w: 2.5, act: () => {} }];

    if (c.walk) opts.push({ w: onWin ? 1.5 : 3, act: () => walkTo(s.x + rand(-1, 1) * (onWin ? 300 : 450)) });
    if (onWin) {
      opts.push({ w: s.mode === 'sit' ? 0.6 : 2.5, act: () => setMode(s.mode === 'sit' ? 'stand' : 'sit') });
      opts.push({ w: 0.7, act: () => { const f = floorOf(s.x, s.y); jumpTo(Math.min(Math.max(s.x + rand(-120, 120), f.x0), f.x1), f.y, { kind: 'floor' }); } });
    }
    if (c.climb && s.mode !== 'sit') {
      const cands = refreshEdges().filter((e) => {
        if (onWin && e.hwnd === s.surface.hwnd) return false;
        const x = Math.min(Math.max(s.x, e.x0 + 30), e.x1 - 30);
        return freeAt(e, x) && Math.abs(x - s.x) < 900 && s.y - e.y < 800 && e.y - s.y < 600;
      });
      if (cands.length) {
        opts.push({ w: onWin ? 1 : 2, act: () => {
          const e = cands[Math.floor(Math.random() * cands.length)];
          let x = Math.min(Math.max(s.x + rand(-150, 150), e.x0 + 30), e.x1 - 30);
          if (!freeAt(e, x)) x = Math.min(Math.max(s.x, e.x0 + 30), e.x1 - 30);
          jumpTo(x, e.y, { kind: 'win', hwnd: e.hwnd, title: e.title });
          emit('climb', { title: e.title });
        } });
      }
    }
    pick(opts).act();
  }

  // ---------- vigilar la superficie ----------
  function checkSurface() {
    const now = Date.now();
    if (!s.surface) return;
    if (s.surface.kind === 'floor') {
      if (now - s.lastPoll < 1000) return;
      s.lastPoll = now;
      const f = floorOf(s.x, s.y);
      if (Math.abs(f.y - s.y) > 1 || s.x < f.x0 || s.x > f.x1) {
        s.y = f.y; s.x = Math.min(Math.max(s.x, f.x0), f.x1);
        place();
      }
      return;
    }
    if (now - s.lastPoll < 200) return;
    s.lastPoll = now;
    const prev = edgeOf(s.surface.hwnd);
    refreshEdges();
    const e = edgeOf(s.surface.hwnd);
    if (!e) return fall('gone');
    if (prev) {
      const dx = (e.x0 + e.x1) / 2 - (prev.x0 + prev.x1) / 2, dy = e.y - prev.y;
      if (Math.abs(dx) > 260 || Math.abs(dy) > 220) return fall('shaken', dx * 4, Math.min(0, dy * 4));
      if (dx || dy) {
        s.x += dx; s.y = e.y;
        if (s.mode === 'walk') s.target += dx;
        if (Math.abs(dx) + Math.abs(dy) > 6) emit('ride', {});
        place();
      }
    }
    if (!freeAt(e, Math.min(Math.max(s.x, e.x0), e.x1))) return fall('covered');
    if (s.x < e.x0 - 5 || s.x > e.x1 + 5) return fall('edge', s.dir * 120, -150);
  }

  // ---------- paso de simulación ----------
  function step(dt, ctx) {
    L = layout();
    s.t += dt;
    switch (s.mode) {
      case 'walk': {
        checkSurface();
        if (s.mode !== 'walk') break;
        const span = spanOfSurface();
        s.x += s.dir * WALK_SPEED * L.size * dt;
        if ((s.dir > 0 && s.x >= s.target) || (s.dir < 0 && s.x <= s.target)) { s.x = s.target; setMode('stand'); }
        if (s.x < span.x0 || s.x > span.x1) { s.x = Math.min(Math.max(s.x, span.x0), span.x1); setMode('stand'); }
        place();
        break;
      }
      case 'crouch':
        if (s.t > 0.28) setMode('jump');
        break;
      case 'jump': {
        const j = s.jump, p = Math.min(1, s.t / j.T);
        s.x = j.x0 + (j.x1 - j.x0) * p;
        s.y = j.y0 + (j.y1 - j.y0) * p - j.arc * 4 * p * (1 - p);
        place();
        if (p >= 1) {
          if (j.surface.kind === 'win') {
            refreshEdges();
            const e = edgeOf(j.surface.hwnd);
            if (!e || !freeAt(e, s.x)) { fall('missed'); break; }
            s.y = e.y;
          }
          land(j.surface, 400);
          place();
        }
        break;
      }
      case 'fall': {
        const y0 = s.y;
        s.vy = Math.min(s.vy + GRAVITY * dt, 2600);
        s.vx *= Math.pow(0.6, dt);
        s.x += s.vx * dt; s.y += s.vy * dt;
        const b = bounds();
        if (s.x < b.x0) { s.x = b.x0; s.vx = Math.abs(s.vx) * 0.4; }
        if (s.x > b.x1) { s.x = b.x1; s.vx = -Math.abs(s.vx) * 0.4; }
        if (s.vy > 0) {
          const hit = s.edges.find((e) => y0 <= e.y && s.y >= e.y && freeAt(e, s.x));
          if (hit) { s.y = hit.y; land({ kind: 'win', hwnd: hit.hwnd, title: hit.title }, s.vy); place(); break; }
          const f = floorOf(s.x, y0);
          if (s.y >= f.y) {
            s.y = f.y; s.x = Math.min(Math.max(s.x, f.x0), f.x1);
            // contra el suelo y con fuerza rebota una vez antes de quedarse quieto
            if (s.vy > 900 && !s.bounced) {
              s.bounced = true;
              emit('bounce', { speed: s.vy });
              s.vy = -s.vy * 0.32; s.vx *= 0.7;
            } else land({ kind: 'floor' }, s.vy);
          }
        }
        place();
        break;
      }
      case 'drag': {
        const c = screen.getCursorScreenPoint();
        const nx = c.x - s.drag.dx, ny = c.y - s.drag.dy;
        s.vx = s.vx * 0.6 + ((nx - s.x) / Math.max(dt, 0.001)) * 0.4;
        s.vy = s.vy * 0.6 + ((ny - s.y) / Math.max(dt, 0.001)) * 0.4;
        s.x = nx; s.y = ny;
        place();
        break;
      }
      default:
        checkSurface();
        if (!ctx.blocked && Date.now() > s.nextDecision && s.mode !== 'fall') decide();
    }
  }

  const moving = () => ['walk', 'crouch', 'jump', 'fall', 'drag'].includes(s.mode);

  return {
    state: s,
    moving,
    step,
    place,
    start() {
      L = layout();
      const c = cfg.load();
      const wa = screen.getPrimaryDisplay().workArea;
      const want = c.spot || { x: wa.x + wa.width - L.W / 2 - 40, y: wa.y + wa.height };
      const f = floorOf(want.x, want.y);
      s.x = Math.min(Math.max(want.x, f.x0), f.x1);
      s.y = f.y;
      s.surface = { kind: 'floor' };
      place();
    },
    relayout() { L = layout(); place(); },
    dragStart() {
      const c = screen.getCursorScreenPoint();
      s.drag = { dx: c.x - s.x, dy: c.y - s.y };
      s.vx = s.vy = 0;
      s.surface = null;
      setMode('drag');
    },
    dragEnd() {
      if (s.mode !== 'drag') return;
      const speed = Math.hypot(s.vx, s.vy);
      if (speed > 1400) emit('thrown', { speed });
      fall(null, Math.max(-1800, Math.min(1800, s.vx)), Math.max(-1600, Math.min(1200, s.vy)));
    },
    toFloor() {
      if (s.mode === 'drag') return;
      fall(null);
    },
    sitting: () => s.mode === 'sit',
    surfaceKind: () => (s.surface ? s.surface.kind : null),
  };
}

module.exports = { createMover };
