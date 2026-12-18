const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('chat', {
  mode: new URLSearchParams(location.search).get('mode') || 'chat',
  send: (text, extra = {}) => ipcRenderer.send('chat:send', { ...extra, text }),
  close: () => ipcRenderer.send('chat:close'),
  onFocus: (cb) => ipcRenderer.on('chat:focus', () => cb()),
});
