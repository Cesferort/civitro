const { app, BrowserWindow, screen, ipcMain, Menu, Tray, nativeImage, dialog, powerMonitor, globalShortcut, shell, safeStorage, clipboard } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawn } = require('child_process');
const cfg = require('./config');
const win32 = require('./win32');
const sun = require('./sun');
const assets = require('./assets');
const { createMover } = require('./mover');
const { createWatcher } = require('./watcher');
const { createMeetingWatch } = require('./meeting');
const { createSocial } = require('./social');
const { createGitWatch, findRepos } = require('./gitwatch');
const { createGitHub } = require('./github');
const { createPomodoro } = require('./pomodoro');
const { createSystem } = require('./system');
const { createPet, bar, FOODS } = require('./pet');
const { createAchievements } = require('./achievements');
const { createClipWatch } = require('./clipwatch');
const { createTTS } = require('./tts');
let pomodoro = null, system = null, pet = null, ach = null, clip = null;
// Piper: dentro del instalador va en resources/piper; desde el código, en vendor/piper (npm run piper)
const tts = createTTS({ dirs: [path.join(process.resourcesPath || '', 'piper'), path.join(__dirname, '..', '..', 'vendor', 'piper')] });
const usePiper = () => { const c = cfg.load(); return c.voice && tts.available() && (c.voiceName === 'piper' || !c.voiceName); };

const ROOT = path.join(__dirname, '..', '..');
const HOTKEY = 'Control+Alt+C';
const CHAT_HOTKEY = 'Control+Alt+M';
let win = null, settingsWin = null, chatWin = null, tray = null;
let mover = null, watcher = null, meeting = null, social = null, git = null, github = null;
let ignoring = true;
let hiddenByFullscreen = false, hiddenByUser = false, hiddenByMeeting = false, isHidden = false;
let rendererState = { sleeping: false, busy: false };
let lights = null, lightsTimer = null;
let lastSent = '';
let art = { active: false, missing: [], parts: {} };

// Medidas de la ventana según el tamaño elegido. El dibujo está hecho en unidades de ~512x768.
// Al 100 % mide unos 150 px de alto; la ventana deja sitio encima para el bocadillo.
const SCALE = 0.62;
function layout() {
  const size = cfg.load().size * SCALE;
  const R = 0.42 * size;
  const W = Math.max(280, Math.round(270 * size));
  const CY = Math.round(570 * R + 130);          // línea de apoyo, medida desde arriba
  return { size, R, W, CY, H: CY + Math.round(118 * R) + 8, bodyH: 570 * R, halfW: 80 * size };
}

const ownHwnds = () => [win, settingsWin, chatWin]
  .filter((w) => w && !w.isDestroyed())
  .map((w) => Number(w.getNativeWindowHandle().readBigUInt64LE(0)));

function send(ch, data) {
  if (win && !win.isDestroyed()) win.webContents.send(ch, data);
}
const emit = (type, data = {}) => send('event', { type, ...data });

const nickname = () => (cfg.load().nickname || os.userInfo().username || 'alguien').slice(0, 40);
const gitRoots = () => {
  const r = cfg.load().gitRoots;
  return r && r.length ? r : [path.join(os.homedir(), 'source', 'repos')];
};

function status() {
  return {
    lights: !!lights, muteUntil, inMeeting: meeting ? meeting.active : false,
    pomodoro: pomodoro ? pomodoro.status() : { phase: null },
    piper: tts.available(),
    peers: social ? social.peers() : [], art: { active: art.active, missing: art.missing },
    github: github ? { ...github.status(), hasToken: !!cfg.load().ghTokenEnc, latest: github.latest() } : {},
  };
}
// La configuración sin el token
function publicCfg() {
  const { ghTokenEnc, ...c } = cfg.load();
  return c;
}
function sendConfig() {
  const c = publicCfg();
  send('config', { ...c, layout: layout(), ...status() });
  if (settingsWin && !settingsWin.isDestroyed()) settingsWin.webContents.send('config', { ...c, ...status(), sunTimes: sunInfo() });
}

// ---------- token de GitHub ----------
function getToken() {
  const enc = cfg.load().ghTokenEnc;
  if (!enc || !safeStorage.isEncryptionAvailable()) return '';
  try { return safeStorage.decryptString(Buffer.from(enc, 'base64')); } catch { return ''; }
}
function setToken(t) {
  t = String(t || '').trim();
  if (t && !safeStorage.isEncryptionAvailable()) return false;
  cfg.save({ ghTokenEnc: t ? safeStorage.encryptString(t).toString('base64') : '' });
  cfg.flush();
  github.reset();
  setTimeout(sendConfig, 4000);
  return true;
}
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

// ---------- bucle ----------
// Va rápido solo cuando hace falta: moviéndose o con el ratón cerca. Dormido apenas consulta.
let last = Date.now();
function tick() {
  const now = Date.now();
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  let delay = 120;

  if (win && !win.isDestroyed() && !isHidden) {
    mover.step(dt, { blocked: rendererState.sleeping || rendererState.busy || inQuietHours() || hiddenByMeeting });
    const c = screen.getCursorScreenPoint();
    const b = win.getBounds();
    const rel = { x: c.x - b.x, y: c.y - b.y };
    const near = Math.abs(rel.x - b.width / 2) < 700 && Math.abs(rel.y - b.height / 2) < 600;
    const s = mover.state;
    const msg = { cx: rel.x, cy: rel.y, mode: s.mode, dir: s.dir, vx: Math.round(s.vx), vy: Math.round(s.vy), surf: mover.surfaceKind() };
    const key = JSON.stringify(msg);
    if (key !== lastSent) { lastSent = key; send('tick', msg); }

    if (mover.moving()) delay = 16;
    else if (rendererState.sleeping) delay = 400;
    else if (near) delay = 33;
  } else {
    delay = 1000;
  }
  setTimeout(tick, delay);
}

// ---------- esconderse ----------
function applyVisibility() {
  if (!win || win.isDestroyed()) return;
  const want = hiddenByFullscreen || hiddenByUser || hiddenByMeeting;
  if (want === isHidden) return;
  isHidden = want;
  if (want) win.hide();
  else { win.showInactive(); mover.place(); }
  send('hidden', want);
}
function checkFullscreen() {
  const want = cfg.load().hideFullscreen && isFullscreenBusy();
  if (want === hiddenByFullscreen) return;
  hiddenByFullscreen = want;
  applyVisibility();
}
function isFullscreenBusy() {
  const st = win32.busyState();
  if (st === 2 || st === 3 || st === 4) return true;
  const fg = win32.foreground();
  if (!fg || !fg.rect || ownHwnds().includes(fg.hwnd)) return false;
  if (['Progman', 'WorkerW', 'Shell_TrayWnd'].includes(fg.cls)) return false;
  const r = screen.screenToDipRect(null, { x: fg.rect.left, y: fg.rect.top, width: fg.rect.right - fg.rect.left, height: fg.rect.bottom - fg.rect.top });
  const d = screen.getDisplayMatching(r).bounds;
  return r.x <= d.x && r.y <= d.y && r.x + r.width >= d.x + d.width && r.y + r.height >= d.y + d.height;
}
function toggleHidden() {
  hiddenByUser = !hiddenByUser;
  applyVisibility();
  if (!hiddenByUser && !isHidden) send('gesture', 'wave');
}
function applyHotkey() {
  globalShortcut.unregister(HOTKEY);
  if (cfg.load().hotkey && !globalShortcut.register(HOTKEY, toggleHidden)) console.warn('No se pudo registrar', HOTKEY);
  globalShortcut.unregister(CHAT_HOTKEY);
  if (chatOn() && !globalShortcut.register(CHAT_HOTKEY, () => openChat('chat'))) console.warn('No se pudo registrar', CHAT_HOTKEY);
}

// ---------- reuniones ----------
function onMeeting(on, silent) {
  const mode = cfg.load().meeting;
  hiddenByMeeting = on && mode === 'hide';
  applyVisibility();
  sendConfig();
  if (mode !== 'off' && !silent) emit('meeting', { on });
}

// ---------- reloj astronómico ----------
function sunInfo() {
  const c = cfg.load();
  const t = sun.sunTimes(new Date(), c.lat, c.lon);
  const fmt = (d) => (d ? d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }) : '—');
  const off = c.lightOffset * 60000;
  return { on: fmt(t.set && new Date(t.set.getTime() + off)), off: fmt(t.rise && new Date(t.rise.getTime() - off)) };
}
function updateLights() {
  clearTimeout(lightsTimer);
  const c = cfg.load();
  const now = new Date();
  const on = sun.lightsOn(now, c.lat, c.lon, c.lightOffset);
  if (lights !== null && on !== lights) emit('lights', { on });
  lights = on;
  sendConfig();
  const next = sun.nextSwitch(now, c.lat, c.lon, c.lightOffset);
  lightsTimer = setTimeout(updateLights, Math.min(Math.max(next - now + 1000, 5000), 3600000));
}

// ---------- silencio ----------
let muteUntil = 0;
function inQuietHours() {
  if (Date.now() < muteUntil) return true;
  const q = cfg.load().quiet;
  if (!q.on) return false;
  const now = new Date();
  const m = now.getHours() * 60 + now.getMinutes();
  const toMin = (s) => { const [h, mm] = s.split(':').map(Number); return h * 60 + (mm || 0); };
  const a = toMin(q.from), b = toMin(q.to);
  return a <= b ? m >= a && m < b : m >= a || m < b;
}

// ---------- red y git ----------
function onPeer(kind, name, data) {
  emit('peer', { kind, name, ...data });
  sendConfig();
}
function onGit(kind, data) {
  const d = new Date();
  const friday = d.getDay() === 5 && d.getHours() >= 13;
  emit('git', { kind, friday, ...data });
  if ((kind === 'push' || kind === 'forcepush') && ach) ach.add('pushes');
  if (kind === 'forcepush') social.send('forcepush', { repo: data.repo });
  else if (kind === 'push' && friday) social.send('fridaypush', { repo: data.repo });
  else if (kind === 'push') social.send('ball', { repo: data.repo });
}
// ---------- mensajes de la oficina ----------
// Llegan sin nombre. Si Civitro no puede hablar (escondido, reunión, silencio) se guardan y los dice después.
const chatOn = () => cfg.load().social && cfg.load().chat;
const chatLog = [];
const chatPending = [];
let lastChatShown = 0;
function canSayChat() {
  const inMeeting = meeting && meeting.active && cfg.load().meeting !== 'off';
  const focus = pomodoro && pomodoro.status().phase === 'work';
  return !isHidden && !inMeeting && !focus && !inQuietHours();
}
function logChat(text, own) {
  chatLog.unshift({ text, own, at: new Date() });
  if (chatLog.length > 15) chatLog.pop();
}
function onChat(text) {
  if (!chatOn()) return;
  logChat(text, false);
  chatPending.push(text);
  flushChat();
}
function flushChat() {
  if (!chatPending.length || !canSayChat() || Date.now() - lastChatShown < 8000) return;
  lastChatShown = Date.now();
  emit('chat', { text: chatPending.shift() });
}
function sendChat(text) {
  if (!chatOn() || !social.active()) { emit('chat', { text: 'No estoy conectado a la red, no lo puedo mandar.', own: true, error: true }); return; }
  const sent = social.sendChat(text);
  if (!sent) { emit('chat', { text: 'Espera un momento antes de mandar otro.', own: true, error: true }); return; }
  logChat(sent, true);
  emit('chat', { text: sent, own: true });
  ach.add('chats'); pet.cheer(3);
}
// La misma cajita sirve para mensajes a la oficina (mode 'chat') y para recordatorios ('remind')
let chatMode = 'chat';
function openChat(mode = 'chat') {
  if (mode === 'chat' && !chatOn()) return;
  if (chatWin && !chatWin.isDestroyed()) {
    if (chatMode === mode) { chatWin.show(); chatWin.focus(); chatWin.webContents.send('chat:focus'); return; }
    chatWin.destroy();
  }
  chatMode = mode;
  const wa = screen.getPrimaryDisplay().workArea;
  chatWin = new BrowserWindow({
    width: 380, height: 140, x: Math.round(wa.x + (wa.width - 380) / 2), y: Math.round(wa.y + wa.height - 220),
    frame: false, resizable: false, minimizable: false, maximizable: false, skipTaskbar: true, alwaysOnTop: true,
    transparent: true, backgroundColor: '#00000000', title: 'Mensaje a la oficina', icon: path.join(ROOT, 'icon.png'),
    webPreferences: { preload: path.join(__dirname, '..', 'chat', 'preload.js') },
  });
  chatWin.loadFile(path.join(__dirname, '..', 'chat', 'chat.html'), { query: { mode } });
  chatWin.on('closed', () => { chatWin = null; });
}
const fmtHour = (d) => d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
const shorten = (t, n = 60) => (t.length > n ? t.slice(0, n - 1) + '…' : t);

function onMoverEvent(type, data) {
  emit(type, data);
  if (type === 'thrown') social.send('thrown');
}

// ---------- ventanas ----------
function createWindow() {
  const L = layout();
  const c = cfg.load();
  win = new BrowserWindow({
    width: L.W, height: L.H, x: 0, y: 0,
    transparent: true, frame: false, resizable: false, hasShadow: false, show: false,
    skipTaskbar: true, alwaysOnTop: c.onTop, focusable: true, backgroundColor: '#00000000',
    webPreferences: { preload: path.join(__dirname, '..', 'preload.js'), backgroundThrottling: false },
  });
  win.setAlwaysOnTop(c.onTop, 'floating');
  win.setIgnoreMouseEvents(true, { forward: true });
  win.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
  win.webContents.on('did-finish-load', () => {
    send('assets', { art: art.parts, sounds: assets.listSounds(), phrases: assets.loadPhrases() });
    sendConfig();
    win.showInactive();
    emit('hello', {});
  });

  mover = createMover({ getWin: () => win, layout, cfg, emit: onMoverEvent, ownHwnds });
  mover.start();
}

function openSettings() {
  if (settingsWin && !settingsWin.isDestroyed()) { settingsWin.show(); settingsWin.focus(); return; }
  settingsWin = new BrowserWindow({
    width: 480, height: 860, resizable: false, minimizable: false, maximizable: false,
    title: 'Ajustes de Civitro', icon: path.join(ROOT, 'icon.png'), autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, '..', 'settings', 'preload.js') },
  });
  settingsWin.setMenu(null);
  settingsWin.loadFile(path.join(__dirname, '..', 'settings', 'settings.html'));
  settingsWin.webContents.on('did-finish-load', sendConfig);
  settingsWin.on('closed', () => { settingsWin = null; cfg.flush(); });
}

function applyConfig(patch) {
  const before = { ...cfg.load() };
  const changed = (k) => k in patch && JSON.stringify(patch[k]) !== JSON.stringify(before[k]);
  cfg.save(patch);
  if ('onTop' in patch) win.setAlwaysOnTop(patch.onTop, 'floating');
  if ('autostart' in patch) setAutostart(patch.autostart);
  if (changed('size')) mover.relayout();
  if ('hideFullscreen' in patch) checkFullscreen();
  if (changed('hotkey') || changed('chat') || changed('social')) applyHotkey();
  if ((changed('chat') || changed('social')) && !chatOn()) { chatPending.length = 0; if (chatWin && !chatWin.isDestroyed()) chatWin.close(); }
  if (changed('meeting')) onMeeting(meeting.active, true);
  if (changed('social')) { if (patch.social) social.start(); else social.stop(true); }
  else if (changed('nickname')) social.restart();
  if (changed('gitWatch') || changed('gitRoots')) git.start();
  if (changed('ghWatch') || changed('updates')) github.reset();
  if ((changed('voice') || changed('voiceName')) && usePiper()) tts.warm();   // cargar la voz antes de la primera frase
  if (['lat', 'lon', 'lightOffset'].some(changed)) updateLights(); else sendConfig();
}

// ---------- arranque con Windows / desinstalar ----------
const loginOpts = () => ({ path: process.execPath, name: 'Civitro' });
const autostartOn = () => app.getLoginItemSettings(loginOpts()).openAtLogin;
function setAutostart(on) { app.setLoginItemSettings({ ...loginOpts(), openAtLogin: on }); }

async function uninstall() {
  const { response } = await dialog.showMessageBox(win, {
    type: 'question', buttons: ['Desinstalar', 'Cancelar'], defaultId: 1, cancelId: 1,
    title: 'Desinstalar Civitro', message: '¿Seguro que quieres desinstalar a Civitro?',
    detail: 'Se irá sin rencor. Bueno, con un poco.',
  });
  if (response !== 0) return;
  setAutostart(false);
  const u = path.join(path.dirname(process.execPath), 'Uninstall Civitro.exe');
  if (app.isPackaged && fs.existsSync(u)) spawn(u, [], { detached: true, stdio: 'ignore' }).unref();
  else await dialog.showMessageBox(win, { type: 'info', title: 'Civitro', message: 'No encuentro el desinstalador. Si lo estás ejecutando desde el código, basta con borrar la carpeta.' });
  app.quit();
}

// ---------- extras del menú ----------
const wake = () => { if (hiddenByUser) toggleHidden(); };
function pomoMenu() {
  const st = pomodoro.status();
  if (!st.phase) return { label: `Empezar pomodoro (${cfg.load().pomoWork} min)`, click: () => pomodoro.startWork() };
  const left = Math.max(1, Math.round((st.endsAt - Date.now()) / 60000));
  return { label: `Parar pomodoro (${st.phase === 'work' ? 'foco' : 'descanso'}, quedan ${left} min)`, click: () => pomodoro.stop() };
}
function petMenu() {
  const s = pet.get();
  return [
    { label: 'Darle de comer', submenu: Object.entries(FOODS).map(([k, f]) => ({ label: f.label, click: () => { if (pet.feed(k)) ach.add('feeds'); } })) },
    {
      label: 'Cómo está', submenu: [
        { label: `Comida   ${bar(s.food)}`, enabled: false },
        { label: `Energía  ${bar(s.energy)}`, enabled: false },
        { label: `Humor    ${bar(s.mood)}`, enabled: false },
      ],
    },
  ];
}
function achMenu() {
  const list = ach.list(), got = list.filter((a) => a.got).length;
  const cur = cfg.load().costume;
  return {
    label: `Logros (${got}/${list.length})`,
    submenu: [
      ...list.map((a) => ({ label: `${a.got ? '✓' : '·'}  ${a.name}: ${a.desc}`, enabled: false })),
      { type: 'separator' },
      { label: 'Disfraz: el que toque por fecha', type: 'radio', checked: !cur, click: () => applyConfig({ costume: '' }) },
      ...ach.costumes().map((k) => ({
        label: `Disfraz: ${k.label}`, type: 'radio', checked: cur === k.costume,
        click: () => { applyConfig({ costume: k.costume }); emit('costume'); },
      })),
    ],
  };
}
function nudge(to, i) {
  const name = social.sendNudge(to, i);
  emit('nudgeSent', { name: name || '', error: !name });
}

// ---------- menú ----------
function buildMenu() {
  const c = cfg.load();
  const muted = Date.now() < muteUntil;
  const peers = social.peers();
  const latest = github.latest();
  return Menu.buildFromTemplate([
    ...(latest ? [{ label: `Descargar Civitro ${latest.version}`, click: () => shell.openExternal(latest.url) }, { type: 'separator' }] : []),
    { label: 'Di algo', click: () => emit('poke-talk') },
    { label: 'Mensaje a la oficina… (Ctrl+Alt+M)', enabled: chatOn(), click: () => openChat('chat') },
    {
      label: chatLog.length ? `Mensajes de la oficina (${chatLog.length})` : 'Mensajes de la oficina: ninguno',
      enabled: chatLog.length > 0,
      submenu: chatLog.length ? chatLog.map((m) => ({ label: `${fmtHour(m.at)}  ${m.own ? '(tú) ' : ''}${shorten(m.text)}`, enabled: false })) : undefined,
    },
    {
      label: 'Gestos', submenu: [
        { label: 'Saludar', click: () => send('gesture', 'wave') },
        { label: 'Bailar', click: () => send('gesture', 'dance') },
        { label: 'Voltereta', click: () => send('gesture', 'flip') },
        { label: 'Mirar la hora', click: () => send('gesture', 'watch') },
        { label: 'Bostezar', click: () => send('gesture', 'yawn') },
        { label: 'Estirarse', click: () => send('gesture', 'stretch') },
      ],
    },
    { type: 'separator' },
    pomoMenu(),
    { label: 'Recordarme algo…', click: () => openChat('remind') },
    ...(pomodoro.reminders().length ? [{
      label: `Recordatorios (${pomodoro.reminders().length})`,
      submenu: pomodoro.reminders().map((r) => ({ label: `${fmtHour(new Date(r.at))}  ${shorten(r.text, 40)}  ✕`, click: () => pomodoro.cancelReminder(r) })),
    }] : []),
    { label: 'Jugar a la pelota', click: () => { wake(); send('game', 'start'); } },
    ...(c.petNeeds ? petMenu() : []),
    achMenu(),
    { type: 'separator' },
    { label: 'Bájate de ahí', enabled: mover.surfaceKind() === 'win', click: () => mover.toFloor() },
    { type: 'separator' },
    { label: 'Pasear', type: 'checkbox', checked: c.walk, click: (i) => applyConfig({ walk: i.checked }) },
    { label: 'Subirse a las ventanas', type: 'checkbox', checked: c.climb, enabled: win32.available(), click: (i) => applyConfig({ climb: i.checked }) },
    { label: muted ? 'Quitar silencio' : 'Silencio durante 1 hora', click: () => { muteUntil = muted ? 0 : Date.now() + 3600000; sendConfig(); if (!muted) emit('muted'); } },
    { label: c.hotkey ? 'Esconder (Ctrl+Alt+C)' : 'Esconder', click: toggleHidden },
    { label: 'Hoy hay despliegue', type: 'checkbox', checked: c.deployDay === today(), click: (i) => applyConfig({ deployDay: i.checked ? today() : '' }) },
    {
      label: peers.length ? `En la red (${peers.length})` : 'En la red: nadie',
      enabled: c.social && peers.length > 0,
      submenu: peers.length ? social.peerList().map((p) => ({
        label: p.name,
        submenu: social.nudges.map((t, i) => ({ label: t, click: () => nudge(p.id, i) })),
      })) : undefined,
    },
    { type: 'separator' },
    { label: 'Mis frases…', click: assets.openPhrases },
    { label: 'Ajustes…', click: openSettings },
    { type: 'separator' },
    { label: 'Cerrar Civitro', click: () => app.quit() },
    { label: 'Desinstalar…', enabled: app.isPackaged, click: uninstall },
  ]);
}

// ---------- IPC ----------
ipcMain.on('set-ignore', (_e, ignore) => {
  if (!win || mover.state.mode === 'drag' || ignore === ignoring) return;
  ignoring = ignore;
  win.setIgnoreMouseEvents(ignore, { forward: true });
});
ipcMain.on('drag-start', () => mover.dragStart());
ipcMain.on('drag-end', () => mover.dragEnd());
ipcMain.on('menu', () => buildMenu().popup({ window: win }));
ipcMain.on('state', (_e, st) => { rendererState = { ...rendererState, ...st }; });
ipcMain.handle('settings:get', () => ({
  ...publicCfg(), ...status(), autostart: autostartOn(), sunTimes: sunInfo(),
  win32: win32.available(), version: app.getVersion(), defaultNick: os.userInfo().username, defaultRoots: gitRoots(),
}));
ipcMain.on('settings:set', (_e, patch) => applyConfig(patch));
ipcMain.on('settings:test', (_e, what) => emit('test', { what }));
ipcMain.on('settings:phrases', () => assets.openPhrases());
ipcMain.handle('settings:token', (_e, t) => setToken(t));
ipcMain.on('chat:send', (_e, m) => {
  m = m || {};
  if (m.mode === 'remind') pomodoro.remind(m.text, m.mins);
  else sendChat(m.text);
  if (chatWin && !chatWin.isDestroyed()) chatWin.close();
});
// Lo que hace el usuario con Civitro y cuenta para el humor y los logros
ipcMain.on('pet', (_e, { kind, n } = {}) => {
  if (kind === 'poke') { ach.add('pokes'); pet.cheer(0.5); }
  else if (kind === 'pokeStorm') pet.cheer(-5);
  else if (kind === 'fun') pet.cheer(2);
  else if (kind === 'game' && Number.isFinite(n)) { ach.max('bestGame', n); pet.cheer(Math.min(10, n)); }
});
ipcMain.handle('tts', async (_e, text) => {
  const wav = await tts.speak(String(text || '').slice(0, 400));
  return wav ? wav.toString('base64') : null;
});
ipcMain.on('chat:close', () => { if (chatWin && !chatWin.isDestroyed()) chatWin.close(); });
ipcMain.handle('settings:pick-folder', async () => {
  const r = await dialog.showOpenDialog(settingsWin, { properties: ['openDirectory'], title: 'Carpeta con repositorios' });
  return r.canceled ? null : r.filePaths[0];
});

// ---------- arranque ----------
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!win) return;
    if (hiddenByUser) { toggleHidden(); return; }
    if (isHidden) return;
    win.showInactive();
    send('gesture', 'flip');
    emit('second');
  });

  app.whenReady().then(() => {
    app.setAppUserModelId('es.dinalan.civitro');
    art = assets.loadArt();
    social = createSocial({ getName: nickname, enabled: () => cfg.load().social, onPeer, onChat, version: app.getVersion() });
    createWindow();

    // El .ico trae versiones dibujadas a 16, 24 y 32 px; Windows elige la que toca según el escalado
    const ico = path.join(ROOT, 'build', 'icon.ico');
    tray = new Tray(fs.existsSync(ico) ? ico : nativeImage.createFromPath(path.join(ROOT, 'icon.png')).resize({ width: 16, height: 16 }));
    tray.setToolTip('Civitro');
    tray.on('click', () => {
      if (hiddenByUser) { toggleHidden(); return; }
      if (!isHidden) { win.showInactive(); send('gesture', 'flip'); }
    });
    tray.on('right-click', () => tray.popUpContextMenu(buildMenu()));

    watcher = createWatcher({ emit, ownHwnds, enabled: () => cfg.load().watchApps && !isHidden });
    watcher.start();
    meeting = createMeetingWatch({ onChange: onMeeting, enabled: () => cfg.load().meeting !== 'off' });
    meeting.start();
    git = createGitWatch({ roots: gitRoots, enabled: () => cfg.load().gitWatch, onEvent: onGit });
    git.start();
    github = createGitHub({
      getToken, findRepos: () => findRepos(gitRoots()), version: app.getVersion(),
      updatesOn: () => cfg.load().updates, workOn: () => cfg.load().ghWatch,
      onEvent: (type, data) => { emit(type, data); sendConfig(); },
    });
    github.start();
    social.start();
    ach = createAchievements({
      cfg, today,
      onUnlock: (a) => emit('achievement', { name: a.name, costume: a.label }),
    });
    ach.seenToday();
    setInterval(() => ach.seenToday(), 10 * 60000);
    pomodoro = createPomodoro({
      workMins: () => cfg.load().pomoWork, breakMins: () => cfg.load().pomoBreak,
      onEvent: (type, data) => {
        if (type === 'pomo' && data.phase === 'break') ach.add('pomodoros');
        sendConfig(); emit(type, data);   // primero el estado, para que el sonido no siga en silencio
      },
    });
    pet = createPet({
      cfg, onEvent: emit, enabled: () => cfg.load().petNeeds,
      rendererState: () => rendererState, idleSecs: () => powerMonitor.getSystemIdleTime(),
    });
    pet.start();
    system = createSystem({ onEvent: emit, enabled: () => cfg.load().sysWatch && !isHidden });
    system.start();
    clip = createClipWatch({ clipboard, onEvent: emit, enabled: () => cfg.load().clipWatch && !isHidden && !inQuietHours() });
    clip.start();
    if (usePiper()) tts.warm();
    powerMonitor.on('on-ac', () => { if (cfg.load().sysWatch) emit('sys', { kind: 'charging' }); });
    assets.watchPhrases((p) => send('assets', { phrases: p }));
    applyHotkey();
    setInterval(checkFullscreen, 600);
    updateLights();
    tick();

    screen.on('display-metrics-changed', () => { mover.relayout(); send('dpr'); });
    screen.on('display-removed', () => mover.toFloor());
    powerMonitor.on('lock-screen', () => { lockedAt = Date.now(); });
    powerMonitor.on('unlock-screen', () => { if (lockedAt) emit('unlock', { mins: Math.round((Date.now() - lockedAt) / 60000) }); lockedAt = 0; });
    powerMonitor.on('resume', () => { updateLights(); emit('resume'); social.restart(); });
    setInterval(() => {
      const idle = powerMonitor.getSystemIdleTime();
      if (idle > 600) wasIdle = Math.max(wasIdle, idle);
      else if (wasIdle && idle < 5) { if (!lockedAt) emit('back', { mins: Math.round(wasIdle / 60) }); wasIdle = 0; }
      checkBreak(idle);
      flushChat();
    }, 3000);
  });
}
let lockedAt = 0, wasIdle = 0;

// Pausas: con cinco minutos sin tocar nada cuenta como descanso.
// Tras los minutos elegidos de trabajo seguido lo propone, y vuelve a insistir cada 20 minutos.
let workingSince = Date.now(), lastBreakHint = 0;
function checkBreak(idle) {
  const now = Date.now();
  if (idle >= 300 || lockedAt) { workingSince = now; lastBreakHint = 0; return; }
  const mins = cfg.load().breakMins;
  if (!mins || isHidden || (meeting && meeting.active) || inQuietHours() || (pomodoro && pomodoro.status().phase)) return;
  if (now - workingSince > mins * 60000 && now - lastBreakHint > 20 * 60000) {
    lastBreakHint = now;
    emit('break', { mins: Math.round((now - workingSince) / 60000) });
  }
}

app.on('window-all-closed', () => app.quit());
app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('before-quit', () => {
  cfg.flush();
  if (watcher) watcher.stop();
  if (meeting) meeting.stop();
  if (git) git.stop();
  if (github) github.stop();
  if (social) social.stop(true);
  if (pomodoro) pomodoro.stopAll();
  if (pet) pet.stop();
  if (system) system.stop();
  if (clip) clip.stop();
  tts.stop();
});
