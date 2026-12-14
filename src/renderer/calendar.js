// Qué disfraz toca cada día. Lo usan el dibujo y las pruebas.
(function (root) {
  // Domingo de Pascua (algoritmo de Meeus)
  function easter(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
    const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(y, month - 1, day);
  }

  const pad = (n) => String(n).padStart(2, '0');
  const toMin = (s) => { const [h, m] = String(s || '').split(':').map(Number); return (h || 0) * 60 + (m || 0); };

  // opts: birthday 'MM-DD', deployDay 'AAAA-MM-DD', leaveFriday 'HH:MM'
  function costume(d, opts = {}) {
    const m = d.getMonth() + 1, day = d.getDate();
    const md = `${pad(m)}-${pad(day)}`, ymd = `${d.getFullYear()}-${md}`;
    if (opts.birthday && opts.birthday === md) return 'cumple';
    if (opts.deployDay && opts.deployDay === ymd) return 'despliegue';
    if (m === 12 || (m === 1 && day <= 6)) return 'navidad';
    if ((m === 10 && day >= 25) || (m === 11 && day === 1)) return 'halloween';
    if (m === 8) return 'verano';
    // de 52 a 46 días antes de Pascua; con fechas de calendario, que el cambio de hora no mueva el primer día
    const e = easter(d.getFullYear()), t = new Date(d.getFullYear(), m - 1, day);
    const from = new Date(e.getFullYear(), e.getMonth(), e.getDate() - 52), to = new Date(e.getFullYear(), e.getMonth(), e.getDate() - 46);
    if (t >= from && t <= to) return 'carnaval';
    if (d.getDay() === 5 && d.getHours() * 60 + d.getMinutes() >= toMin(opts.leaveFriday || '15:00')) return 'viernes';
    return null;
  }

  const api = { easter, costume, toMin };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Calendar = api;
})(this);
