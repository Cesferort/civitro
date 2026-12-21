// Descarga Piper (voz neuronal que funciona sin internet) y la voz en español a vendor/piper.
// No se sube al repo: lo ejecuta «npm run piper» y, antes de generar el instalador, build/dist.js.
const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'vendor', 'piper');
const ZIP = 'https://github.com/rhasspy/piper/releases/download/2023.11.14-2/piper_windows_amd64.zip';
const VOICE = 'https://huggingface.co/rhasspy/piper-voices/resolve/v1.0.0/es/es_ES/davefx/medium/';
const FILES = ['es_ES-davefx-medium.onnx', 'es_ES-davefx-medium.onnx.json', 'MODEL_CARD'];

async function download(url, file) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} al descargar ${url}`);
  fs.writeFileSync(file + '.part', Buffer.from(await r.arrayBuffer()));
  fs.renameSync(file + '.part', file);
}

async function main() {
  fs.mkdirSync(path.join(DIR, 'voices'), { recursive: true });
  if (!fs.existsSync(path.join(DIR, 'piper.exe'))) {
    const zip = path.join(ROOT, 'vendor', 'piper.zip');
    console.log('Descargando Piper…');
    await download(ZIP, zip);
    // el zip trae una carpeta piper/; tar de Windows sabe abrir zip
    execFileSync('tar', ['-xf', zip, '-C', path.join(ROOT, 'vendor')]);
    fs.unlinkSync(zip);
  }
  for (const f of FILES) {
    const dest = path.join(DIR, 'voices', f);
    if (fs.existsSync(dest)) continue;
    console.log('Descargando', f, '…');
    await download(VOICE + f, dest);
  }
  console.log('Piper listo en', DIR);
}

if (require.main === module) main().catch((e) => { console.error(e.message); process.exit(1); });
module.exports = { main, DIR };
