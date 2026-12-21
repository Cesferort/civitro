// Procesador y memoria del equipo. Solo avisa si siguen altos un rato, y como mucho cada media hora.
const os = require('os');

const EVERY = 10000;
const CPU_HIGH = 90, CPU_FOR = 60000;
const RAM_HIGH = 92;
const COOLDOWN = 30 * 60000;

function cpuTimes() {
  let idle = 0, total = 0;
  for (const c of os.cpus()) {
    for (const k in c.times) total += c.times[k];
    idle += c.times.idle;
  }
  return { idle, total };
}

function createSystem({ onEvent, enabled }) {
  let prev = cpuTimes(), highSince = 0, timer = null;
  const last = { cpu: 0, ram: 0 };

  function check() {
    const now = Date.now();
    const cur = cpuTimes();
    const dt = cur.total - prev.total;
    const cpu = dt > 0 ? Math.round(100 * (1 - (cur.idle - prev.idle) / dt)) : 0;
    prev = cur;
    if (!enabled()) { highSince = 0; return; }

    if (cpu >= CPU_HIGH) highSince = highSince || now; else highSince = 0;
    if (highSince && now - highSince >= CPU_FOR && now - last.cpu > COOLDOWN) {
      last.cpu = now; onEvent('sys', { kind: 'cpu', n: cpu });
    }
    const ram = Math.round(100 * (1 - os.freemem() / os.totalmem()));
    if (ram >= RAM_HIGH && now - last.ram > COOLDOWN) {
      last.ram = now; onEvent('sys', { kind: 'ram', n: ram });
    }
  }

  return {
    start() { if (!timer) timer = setInterval(check, EVERY); },
    stop() { clearInterval(timer); timer = null; },
  };
}

module.exports = { createSystem };
