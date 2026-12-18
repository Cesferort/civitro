// Logros. Cada uno desbloquea un disfraz que se puede llevar cualquier día desde el menú.
const LIST = [
  { id: 'pokes', name: 'Pesado oficial', desc: '100 clics a Civitro', costume: 'verano', label: 'las gafas de sol', test: (s) => (s.pokes || 0) >= 100 },
  { id: 'chat', name: 'Cotilla de oficina', desc: 'Mandar 10 mensajes a la oficina', costume: 'cumple', label: 'el gorro de fiesta', test: (s) => (s.chats || 0) >= 10 },
  { id: 'pomo', name: 'Concentración máxima', desc: 'Terminar 5 pomodoros', costume: 'despliegue', label: 'el casco', test: (s) => (s.pomodoros || 0) >= 5 },
  { id: 'game', name: 'Malabarista', desc: '15 toques seguidos a la pelota', costume: 'viernes', label: 'el sombrero de paja', test: (s) => (s.bestGame || 0) >= 15 },
  { id: 'feed', name: 'Bien alimentado', desc: 'Darle de comer 20 veces', costume: 'carnaval', label: 'el antifaz', test: (s) => (s.feeds || 0) >= 20 },
  { id: 'push', name: 'Empujador', desc: 'Hacer 50 push con git', costume: 'halloween', label: 'el sombrero de bruja', test: (s) => (s.pushes || 0) >= 50 },
  { id: 'days', name: 'Veterano', desc: 'Usar Civitro 20 días distintos', costume: 'navidad', label: 'el gorro de Navidad', test: (s) => (s.days || 0) >= 20 },
];

// Logros nuevos que cumplen las estadísticas y aún no se tenían
function newlyUnlocked(stats, have) {
  return LIST.filter((a) => !have[a.id] && a.test(stats));
}

function createAchievements({ cfg, onUnlock, today }) {
  const stats = () => ({ ...(cfg.load().stats || {}) });
  const have = () => ({ ...(cfg.load().achievements || {}) });

  function check(s) {
    const h = have();
    const fresh = newlyUnlocked(s, h);
    if (!fresh.length) return;
    for (const a of fresh) h[a.id] = today();
    cfg.save({ achievements: h });
    for (const a of fresh) onUnlock(a);
  }
  // add: suma; max: se queda con el mayor
  function add(key, n = 1) { const s = stats(); s[key] = (s[key] || 0) + n; cfg.save({ stats: s }); check(s); }
  function max(key, n) { const s = stats(); if (n <= (s[key] || 0)) return; s[key] = n; cfg.save({ stats: s }); check(s); }
  function seenToday() {
    const s = stats(), d = today();
    if (s.lastDay === d) return;
    s.lastDay = d; s.days = (s.days || 0) + 1;
    cfg.save({ stats: s }); check(s);
  }

  return {
    add, max, seenToday,
    list: () => { const h = have(); return LIST.map((a) => ({ ...a, got: !!h[a.id] })); },
    costumes: () => { const h = have(); return LIST.filter((a) => h[a.id]).map((a) => ({ costume: a.costume, label: a.label })); },
  };
}

module.exports = { LIST, newlyUnlocked, createAchievements };
