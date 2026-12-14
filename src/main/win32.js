// Acceso mínimo a user32/dwmapi/shell32 para ver qué ventanas hay y qué tiene el usuario delante.
// Si koffi no carga, todo devuelve vacío y Civitro se limita a la barra de tareas.
let api = null;

function init() {
  if (api !== null) return api;
  api = false;
  if (process.platform !== 'win32') return api;
  try {
    const koffi = require('koffi');
    const user32 = koffi.load('user32.dll');
    const dwm = koffi.load('dwmapi.dll');
    const shell32 = koffi.load('shell32.dll');
    const kernel32 = koffi.load('kernel32.dll');

    const RECT = koffi.struct('RECT', { left: 'long', top: 'long', right: 'long', bottom: 'long' });
    const EnumProc = koffi.proto('bool __stdcall EnumProc(intptr hwnd, intptr lParam)');

    api = {
      koffi, EnumProc,
      EnumWindows: user32.func('bool __stdcall EnumWindows(EnumProc *cb, intptr lParam)'),
      IsWindowVisible: user32.func('bool __stdcall IsWindowVisible(intptr hwnd)'),
      IsIconic: user32.func('bool __stdcall IsIconic(intptr hwnd)'),
      IsZoomed: user32.func('bool __stdcall IsZoomed(intptr hwnd)'),
      GetWindowLongW: user32.func('long __stdcall GetWindowLongW(intptr hwnd, int idx)'),
      GetWindowTextW: user32.func('int __stdcall GetWindowTextW(intptr hwnd, _Out_ uint8_t *buf, int max)'),
      GetClassNameW: user32.func('int __stdcall GetClassNameW(intptr hwnd, _Out_ uint8_t *buf, int max)'),
      GetForegroundWindow: user32.func('intptr __stdcall GetForegroundWindow()'),
      GetWindowThreadProcessId: user32.func('uint32 __stdcall GetWindowThreadProcessId(intptr hwnd, _Out_ uint32 *pid)'),
      DwmRect: dwm.func('DwmGetWindowAttribute', 'long', ['intptr', 'uint32', koffi.out(koffi.pointer(RECT)), 'uint32']),
      DwmInt: dwm.func('DwmGetWindowAttribute', 'long', ['intptr', 'uint32', koffi.out(koffi.pointer('int')), 'uint32']),
      QueryNotif: shell32.func('long __stdcall SHQueryUserNotificationState(_Out_ int *state)'),
      OpenProcess: kernel32.func('intptr __stdcall OpenProcess(uint32 access, bool inherit, uint32 pid)'),
      CloseHandle: kernel32.func('bool __stdcall CloseHandle(intptr h)'),
      QueryImage: kernel32.func('bool __stdcall QueryFullProcessImageNameW(intptr h, uint32 flags, _Out_ uint8_t *buf, _Inout_ uint32 *size)'),
    };
  } catch (e) {
    console.error('win32 no disponible:', e.message);
    api = false;
  }
  return api;
}

const available = () => !!init();

function text16(fn, hwnd, max = 256) {
  const buf = Buffer.alloc(max * 2);
  const n = fn(hwnd, buf, max);
  return n > 0 ? buf.toString('utf16le', 0, n * 2) : '';
}

function frameRect(hwnd) {
  const r = {};
  if (api.DwmRect(hwnd, 9, r, 16) === 0 && r.right > r.left) return r;   // DWMWA_EXTENDED_FRAME_BOUNDS
  return null;
}

const SKIP_CLASSES = new Set(['Progman', 'WorkerW', 'Shell_TrayWnd', 'Shell_SecondaryTrayWnd',
  'Windows.UI.Core.CoreWindow', 'NotifyIconOverflowWindow', 'TopLevelWindowForOverflowXamlIsland',
  'XamlExplorerHostIslandWindow', 'ForegroundStaging', 'MultitaskingViewFrame', 'LockScreenBackstopFrame']);

// Ventanas visibles de arriba abajo en orden Z, en píxeles físicos.
function listWindows(exclude = []) {
  if (!init()) return [];
  const out = [];
  const skip = new Set(exclude.map(Number));
  const cb = api.koffi.register((hwnd) => {
    if (skip.has(Number(hwnd)) || !api.IsWindowVisible(hwnd) || api.IsIconic(hwnd)) return true;
    const ex = api.GetWindowLongW(hwnd, -20);
    if (ex & 0x80 || ex & 0x20 || ex & 0x08000000) return true;   // herramientas, transparentes y capas del sistema
    const cloaked = [0];
    if (api.DwmInt(hwnd, 14, cloaked, 4) === 0 && cloaked[0]) return true;
    const cls = text16(api.GetClassNameW, hwnd, 128);
    if (SKIP_CLASSES.has(cls)) return true;
    const r = frameRect(hwnd);
    if (!r || r.right - r.left < 120 || r.bottom - r.top < 80) return true;
    out.push({ hwnd: Number(hwnd), cls, rect: r, maximized: api.IsZoomed(hwnd), title: text16(api.GetWindowTextW, hwnd) });
    return true;
  }, api.koffi.pointer(api.EnumProc));
  try { api.EnumWindows(cb, 0); } finally { api.koffi.unregister(cb); }
  return out;
}

function windowRect(hwnd) {
  if (!init()) return null;
  if (!api.IsWindowVisible(hwnd) || api.IsIconic(hwnd)) return null;
  const cloaked = [0];
  if (api.DwmInt(hwnd, 14, cloaked, 4) === 0 && cloaked[0]) return null;
  return frameRect(hwnd);
}

function processName(hwnd) {
  const pid = [0];
  api.GetWindowThreadProcessId(hwnd, pid);
  if (!pid[0]) return '';
  const h = api.OpenProcess(0x1000, false, pid[0]);
  if (!h) return '';
  try {
    const buf = Buffer.alloc(1040), size = [520];
    if (!api.QueryImage(h, 0, buf, size)) return '';
    const full = buf.toString('utf16le', 0, size[0] * 2);
    return full.slice(full.lastIndexOf('\\') + 1).toLowerCase();
  } finally { api.CloseHandle(h); }
}

function foreground() {
  if (!init()) return null;
  const hwnd = Number(api.GetForegroundWindow());
  if (!hwnd) return null;
  return { hwnd, title: text16(api.GetWindowTextW, hwnd, 512), cls: text16(api.GetClassNameW, hwnd, 128), exe: processName(hwnd), rect: frameRect(hwnd) };
}

// 2 ocupado (pantalla completa), 3 juego D3D, 4 presentación
function busyState() {
  if (!init()) return 0;
  const s = [0];
  return api.QueryNotif(s) === 0 ? s[0] : 0;
}

module.exports = { available, listWindows, windowRect, foreground, busyState };
