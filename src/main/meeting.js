// ¿Hay alguna aplicación usando el micro o la cámara? Windows lo apunta en el registro:
// LastUsedTimeStop = 0 mientras se está usando.
const { execFile } = require('child_process');

const BASE = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\CapabilityAccessManager\\ConsentStore\\';

function query(device) {
  return new Promise((resolve) => {
    execFile('reg', ['query', BASE + device, '/s'], { windowsHide: true, timeout: 5000 }, (err, out) => {
      if (err || !out) return resolve(false);
      let start = 0, inUse = false;
      for (const line of out.split(/\r?\n/)) {
        if (line.startsWith('HKEY_')) { start = 0; continue; }
        const m = line.match(/LastUsedTime(Start|Stop)\s+REG_QWORD\s+0x([0-9a-f]+)/i);
        if (!m) continue;
        const v = parseInt(m[2], 16);
        if (m[1] === 'Start') start = v;
        else if (start > 0 && v === 0) inUse = true;
      }
      resolve(inUse);
    });
  });
}

function createMeetingWatch({ onChange, enabled }) {
  let state = false, timer = null;
  async function poll() {
    if (!enabled()) { if (state) { state = false; onChange(false); } return; }
    const [mic, cam] = await Promise.all([query('microphone'), query('webcam')]);
    const now = mic || cam;
    if (now !== state) { state = now; onChange(now); }
  }
  return {
    start() { poll(); timer = setInterval(poll, 8000); },
    stop() { clearInterval(timer); },
    get active() { return state; },
  };
}

module.exports = { createMeetingWatch };
