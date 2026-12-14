// Arte por piezas, sonidos sustitutos y frases propias del usuario.
const { app, shell } = require('electron');
const fs = require('fs');
const path = require('path');

const ART_DIR = path.join(__dirname, '..', 'renderer', 'art');
const SOUND_DIR = path.join(__dirname, '..', 'renderer', 'sounds');

const ART_REQUIRED = [
  'pierna_izq', 'pierna_der', 'cadera', 'cuello', 'torso',
  'brazo_izq', 'antebrazo_izq', 'mano_izq', 'mano_izq_abierta', 'hombro_izq',
  'brazo_der', 'antebrazo_der', 'mano_der', 'mano_der_abierta', 'hombro_der',
  'cabeza', 'pantalla', 'antena', 'antena_luz',
  'ojos', 'ojos_cerrados', 'ojos_felices', 'ojos_corazon', 'ojos_mareados', 'ojos_sorpresa',
  'boca', 'boca_grande', 'boca_o', 'boca_hablar', 'boca_lengua', 'boca_dormido', 'boca_ondulada',
];
const ART_OPTIONAL = [
  'gorro_navidad', 'sombrero_bruja', 'antifaz', 'gafas_sol',
  'perfil_cabeza', 'perfil_torso', 'perfil_brazo', 'perfil_antebrazo', 'perfil_mano', 'perfil_pierna', 'perfil_antena', 'perfil_antena_luz', 'perfil_pantalla',
  'perfil_ojos', 'perfil_ojos_cerrados', 'perfil_ojos_felices', 'perfil_boca', 'perfil_boca_o', 'perfil_boca_hablar',
  'perfil_gorro_navidad', 'perfil_sombrero_bruja', 'perfil_antifaz', 'perfil_gafas_sol',
];

// Devuelve los SVG como texto, con tamaño fijo para que el canvas los pinte nítidos.
function loadArt() {
  let manifest = null;
  try { manifest = JSON.parse(fs.readFileSync(path.join(ART_DIR, 'manifest.json'), 'utf8')); } catch {}
  if (!manifest || !manifest.activo) return { active: false, missing: [], parts: {} };
  const parts = {};
  for (const name of [...ART_REQUIRED, ...ART_OPTIONAL]) {
    try {
      let svg = fs.readFileSync(path.join(ART_DIR, name + '.svg'), 'utf8');
      svg = svg.replace(/<svg\b([^>]*)>/, (m, attrs) => {
        const clean = attrs.replace(/\s(width|height)="[^"]*"/g, '');
        return `<svg${clean} width="512" height="768">`;
      });
      parts[name] = svg;
    } catch {}
  }
  const missing = ART_REQUIRED.filter((n) => !parts[n]);
  if (missing.length) console.warn('Arte incompleto, sigo con el dibujo por código. Falta:', missing.join(', '));
  return { active: missing.length === 0, missing, parts: missing.length ? {} : parts };
}

function listSounds() {
  const out = {};
  try {
    for (const f of fs.readdirSync(SOUND_DIR)) {
      const m = f.match(/^(\w+)\.(ogg|wav|mp3)$/i);
      if (m) out[m[1]] = 'sounds/' + f;
    }
  } catch {}
  return out;
}

// ---------- frases propias ----------
const phrasesFile = () => path.join(app.getPath('userData'), 'frases.json');
const TEMPLATE = {
  _ayuda: 'Añade frases a cualquier categoría y se suman a las de serie. Categorías habituales: random, poke, hello, drag, '
    + 'app_teams, app_vs, app_vscode, app_excel, app_sql, git_commit, git_friday, peer_hello. {mins}, {app}, {name} y {repo} '
    + 'se sustituyen donde tengan sentido. Al guardar el archivo, Civitro las coge sin reiniciar.',
  random: [],
  poke: [],
};

function loadPhrases() {
  try {
    const data = JSON.parse(fs.readFileSync(phrasesFile(), 'utf8'));
    const out = {};
    for (const [k, v] of Object.entries(data)) {
      if (k.startsWith('_') || !Array.isArray(v)) continue;
      const list = v.filter((s) => typeof s === 'string' && s.trim()).map((s) => s.trim().slice(0, 300));
      if (list.length) out[k] = list;
    }
    return out;
  } catch { return {}; }
}

function openPhrases() {
  const f = phrasesFile();
  if (!fs.existsSync(f)) fs.writeFileSync(f, JSON.stringify(TEMPLATE, null, 2));
  shell.openPath(f);
}

function watchPhrases(onChange) {
  let t = null;
  const dir = path.dirname(phrasesFile());
  try {
    return fs.watch(dir, (_ev, f) => {
      if (f !== 'frases.json') return;
      clearTimeout(t);
      t = setTimeout(() => onChange(loadPhrases()), 300);
    });
  } catch { return null; }
}

module.exports = { loadArt, listSounds, loadPhrases, openPhrases, watchPhrases };
