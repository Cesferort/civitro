const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('chat', {
  send: (t) => ipcRenderer.send('chat:send', t),
  close: () => ipcRenderer.send('chat:close'),
  onFocus: (cb) => ipcRenderer.on('chat:focus', () => cb()),
});
