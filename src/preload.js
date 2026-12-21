const { contextBridge, ipcRenderer } = require('electron');

const on = (ch) => (cb) => ipcRenderer.on(ch, (_e, d) => cb(d));

contextBridge.exposeInMainWorld('civitro', {
  onTick: on('tick'),
  onEvent: on('event'),
  onGesture: on('gesture'),
  onConfig: on('config'),
  onHidden: on('hidden'),
  onDpr: on('dpr'),
  onAssets: on('assets'),
  onGame: on('game'),
  tts: (text) => ipcRenderer.invoke('tts', text),
  pet: (kind, n) => ipcRenderer.send('pet', { kind, n }),
  setIgnore: (v) => ipcRenderer.send('set-ignore', v),
  dragStart: () => ipcRenderer.send('drag-start'),
  dragEnd: () => ipcRenderer.send('drag-end'),
  menu: () => ipcRenderer.send('menu'),
  state: (s) => ipcRenderer.send('state', s),
});
