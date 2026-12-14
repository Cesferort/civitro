// Mira qué programa tiene el usuario delante para que Civitro pueda opinar.
const win32 = require('./win32');

const BY_EXE = {
  'code.exe': 'vscode', 'cursor.exe': 'cursor', 'devenv.exe': 'vs', 'rider64.exe': 'rider', 'idea64.exe': 'rider',
  'ms-teams.exe': 'teams', 'teams.exe': 'teams', 'outlook.exe': 'outlook', 'olk.exe': 'outlook',
  'excel.exe': 'excel', 'winword.exe': 'word', 'powerpnt.exe': 'powerpoint',
  'windowsterminal.exe': 'terminal', 'cmd.exe': 'terminal', 'powershell.exe': 'terminal', 'pwsh.exe': 'terminal', 'wt.exe': 'terminal',
  'ssms.exe': 'sql', 'dbeaver.exe': 'sql', 'azuredatastudio.exe': 'sql', 'sqldeveloper64w.exe': 'sql',
  'postman.exe': 'postman', 'docker desktop.exe': 'docker', 'mstsc.exe': 'remote', 'msrdc.exe': 'remote',
  'notepad.exe': 'notepad', 'notepad++.exe': 'notepad', 'taskmgr.exe': 'taskmgr', 'spotify.exe': 'music',
  'whatsapp.exe': 'whatsapp', 'whatsapp.root.exe': 'whatsapp', 'slack.exe': 'slack', 'githubdesktop.exe': 'git',
  'filezilla.exe': 'ftp', 'calc.exe': 'calc', 'calculatorapp.exe': 'calc', 'mspaint.exe': 'paint', 'figma.exe': 'figma',
};
const BROWSERS = new Set(['chrome.exe', 'msedge.exe', 'firefox.exe', 'brave.exe', 'opera.exe', 'vivaldi.exe', 'arc.exe']);

// Orden importa: lo primero que case gana
const BY_TITLE = [
  [/merge conflict|conflicto de fusi|conflicts?\b.*merge|<<<<<<</i, 'conflict'],
  [/stack overflow/i, 'stackoverflow'],
  [/pull request|\bPR #?\d+/i, 'pr'],
  [/jira|azure devops|boards|sprint|backlog/i, 'tickets'],
  [/chatgpt|claude|copilot|gemini|perplexity/i, 'ai'],
  [/localhost|127\.0\.0\.1/i, 'localhost'],
  [/civitra/i, 'civitra'],
  [/github|gitlab|bitbucket/i, 'github'],
  [/youtube/i, 'youtube'],
  [/linkedin|infojobs|indeed|glassdoor/i, 'jobs'],
  [/amazon|aliexpress|wallapop|pccomponentes/i, 'shopping'],
  [/marca\b|diario as|mundo deportivo|sport\.es|relevo/i, 'sports'],
  [/google maps|openstreetmap/i, 'maps'],
  [/gmail|outlook\.(live|office)/i, 'outlook'],
  [/meet\.google|zoom/i, 'teams'],
  [/wikipedia/i, 'wikipedia'],
  [/twitter|\bx\.com|reddit|instagram|tiktok|menéame|meneame/i, 'social'],
  [/licitaci|contrataci[oó]n del estado|pliego/i, 'tender'],
  [/\.xlsx|\.csv/i, 'excel'],
];

function classify(fg) {
  if (!fg) return null;
  const title = fg.title || '';
  for (const [re, k] of BY_TITLE.slice(0, 1)) if (re.test(title)) return k;
  if (BROWSERS.has(fg.exe)) {
    for (const [re, k] of BY_TITLE) if (re.test(title)) return k;
    return 'browser';
  }
  return BY_EXE[fg.exe] || null;
}

function createWatcher({ emit, ownHwnds, enabled }) {
  let current = null, since = Date.now(), nagged = false, timer = null;

  function poll() {
    if (!enabled()) return;
    const fg = win32.foreground();
    if (!fg || ownHwnds().includes(fg.hwnd)) return;
    const k = classify(fg);
    if (k !== current) {
      current = k; since = Date.now(); nagged = false;
      if (k) emit('app', { app: k });
      return;
    }
    if (k && !nagged && Date.now() - since > 40 * 60000) {
      nagged = true;
      emit('app-long', { app: k, mins: Math.round((Date.now() - since) / 60000) });
    }
  }

  return {
    start() { if (win32.available()) timer = setInterval(poll, 2500); },
    stop() { clearInterval(timer); },
  };
}

module.exports = { createWatcher, classify };
