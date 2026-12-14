// Reloj astronómico: orto y ocaso (algoritmo de la NOAA, simplificado).
const rad = Math.PI / 180;

function dayOfYear(d) {
  return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 864e5);
}

// Devuelve {rise, set} como Date (null si sol de medianoche / noche polar).
function sunTimes(date, lat, lon) {
  const n = dayOfYear(date);
  const g = (2 * Math.PI / 365) * (n - 1);
  const eqt = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g)
    - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g)
    + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const cosH = Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(decl)) - Math.tan(lat * rad) * Math.tan(decl);
  if (cosH > 1 || cosH < -1) return { rise: null, set: null, polar: cosH > 1 ? 'night' : 'day' };
  const ha = Math.acos(cosH) / rad;
  const midnight = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const at = (min) => new Date(midnight + min * 60000);
  return { rise: at(720 - 4 * (lon + ha) - eqt), set: at(720 - 4 * (lon - ha) - eqt) };
}

// ¿Está encendido el alumbrado? offset en minutos: positivo = enciende más tarde y apaga antes.
function lightsOn(now, lat, lon, offset = 0) {
  const t = sunTimes(now, lat, lon);
  if (!t.rise) return t.polar === 'night';
  const on = t.set.getTime() + offset * 60000;
  const off = t.rise.getTime() - offset * 60000;
  return now.getTime() >= on || now.getTime() < off;
}

// Próximo cambio de estado, para programar el temporizador.
function nextSwitch(now, lat, lon, offset = 0) {
  const cand = [];
  for (let d = -1; d <= 2; d++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, 12);
    const t = sunTimes(day, lat, lon);
    if (t.rise) cand.push(t.rise.getTime() - offset * 60000, t.set.getTime() + offset * 60000);
  }
  const next = cand.filter((x) => x > now.getTime()).sort((a, b) => a - b)[0];
  return next ? new Date(next) : new Date(now.getTime() + 3600000);
}

module.exports = { sunTimes, lightsOn, nextSwitch };
