const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ajustes', {
  get: () => ipcRenderer.invoke('settings:get'),
  set: (patch) => ipcRenderer.send('settings:set', patch),
  test: (what) => ipcRenderer.send('settings:test', what),
  onConfig: (cb) => ipcRenderer.on('config', (_e, d) => cb(d)),
});
