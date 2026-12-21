// Voz natural con Piper, en el propio equipo. Piper se queda abierto para no cargar la voz (63 MB) en cada frase:
// por cada línea que recibe escribe un .wav en una carpeta temporal y devuelve su ruta.
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawn } = require('child_process');

const VOICE = 'es_ES-davefx-medium.onnx';

function createTTS({ dirs }) {
  const dir = dirs.find((d) => fs.existsSync(path.join(d, 'piper.exe')) && fs.existsSync(path.join(d, 'voices', VOICE)));
  const out = path.join(os.tmpdir(), 'civitro-voz');
  let proc = null, buf = '', waiting = [];

  function ensure() {
    if (proc || !dir) return !!proc;
    fs.mkdirSync(out, { recursive: true });
    proc = spawn(path.join(dir, 'piper.exe'), ['--model', path.join(dir, 'voices', VOICE), '--output_dir', out, '--quiet'], {
      cwd: dir, windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'],
    });
    proc.stdout.setEncoding('utf8');
    proc.stdout.on('data', (d) => {
      buf += d;
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
        const w = waiting.shift();
        if (w) w(line);
      }
    });
    const dead = () => { proc = null; buf = ''; for (const w of waiting.splice(0)) w(null); };
    proc.on('exit', dead);
    proc.on('error', dead);
    return true;
  }

  // Devuelve el audio en WAV o null si Piper no está o falla
  function speak(text) {
    text = String(text || '').replace(/[\r\n]+/g, ' ').trim();
    if (!text || !ensure()) return Promise.resolve(null);
    return new Promise((resolve) => {
      const timer = setTimeout(() => resolve(null), 60000);
      waiting.push((file) => {
        clearTimeout(timer);
        if (!file) return resolve(null);
        try { const wav = fs.readFileSync(file); fs.unlink(file, () => {}); resolve(wav); } catch { resolve(null); }
      });
      proc.stdin.write(text + '\n', 'utf8');
    });
  }

  return {
    available: () => !!dir,
    speak,
    warm() { ensure(); },
    stop() { if (proc) { try { proc.kill(); } catch {} proc = null; } },
  };
}

module.exports = { createTTS };
