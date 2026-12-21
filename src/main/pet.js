// Necesidades de Civitro: comida, energía y humor, de 0 a 100. Solo cambian con Civitro abierto.
const FOODS = {
  battery: { label: 'Pilas', food: 35, energy: 10, mood: 5 },
  coffee: { label: 'Café', food: 10, energy: 30, mood: 5 },
  cookie: { label: 'Galleta', food: 25, energy: 0, mood: 10 },
};
const NAG_EVERY = 45 * 60000;
const clamp = (v) => Math.max(0, Math.min(100, v));

// Un minuto de vida: lo que sube y baja según esté despierto o dormido y si hay alguien delante
function step(s, { sleeping, active }) {
  const n = { ...s };
  if (active) n.food = clamp(n.food - 100 / (6 * 60));          // vacío en unas 6 horas de trabajo
  n.energy = clamp(n.energy + (sleeping ? 2 : -100 / (8 * 60)));  // dura una jornada; dormir recarga
  n.mood = clamp(n.mood + (n.mood < 50 ? 0.1 : -0.1) - (n.food < 20 ? 0.3 : 0));
  return n;
}

function createPet({ cfg, onEvent, enabled, rendererState, idleSecs, onChange = () => {} }) {
  const lastNag = { hungry: 0, tired: 0, sad: 0 };
  let timer = null;
  const get = () => ({ food: 70, energy: 80, mood: 60, ...(cfg.load().pet || {}) });
  const put = (s) => {
    cfg.save({ pet: { food: Math.round(s.food * 10) / 10, energy: Math.round(s.energy * 10) / 10, mood: Math.round(s.mood * 10) / 10 } });
    onChange();
  };

  function tick() {
    if (!enabled()) return;
    const s = step(get(), { sleeping: rendererState().sleeping, active: idleSecs() < 300 });
    put(s);
    const now = Date.now();
    const nag = (kind, cond) => {
      if (cond && now - lastNag[kind] > NAG_EVERY) { lastNag[kind] = now; onEvent('pet', { kind }); return true; }
      return false;
    };
    nag('hungry', s.food < 25) || nag('tired', s.energy < 20 && !rendererState().sleeping) || nag('sad', s.mood < 25);
  }

  function feed(what) {
    const f = FOODS[what];
    if (!f || !enabled()) return false;
    const s = get();
    if (s.food > 90) { onEvent('pet', { kind: 'full' }); return false; }
    put({ food: clamp(s.food + f.food), energy: clamp(s.energy + f.energy), mood: clamp(s.mood + f.mood) });
    onEvent('pet', { kind: 'fed_' + what });
    return true;
  }
  function cheer(n) {
    if (!enabled()) return;
    const s = get();
    put({ ...s, mood: clamp(s.mood + n) });
  }

  return {
    start() { if (!timer) timer = setInterval(tick, 60000); },
    stop() { clearInterval(timer); timer = null; },
    feed, cheer, get,
  };
}

const bar = (v) => '▰'.repeat(Math.round(v / 20)) + '▱'.repeat(5 - Math.round(v / 20));

module.exports = { createPet, step, bar, FOODS };
