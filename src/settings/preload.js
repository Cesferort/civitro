const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ajustes', {
  get: () => ipcRenderer.invoke('settings:get'),
  set: (patch) => ipcRenderer.send('settings:set', patch),
  test: (what) => ipcRenderer.send('settings:test', what),
  phrases: () => ipcRenderer.send('settings:phrases'),
  pickFolder: () => ipcRenderer.invoke('settings:pick-folder'),
  token: (t) => ipcRenderer.invoke('settings:token', t),
  onConfig: (cb) => ipcRenderer.on('config', (_e, d) => cb(d)),
});
