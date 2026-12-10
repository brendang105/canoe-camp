'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desk', {
  toggleMini: () => ipcRenderer.invoke('win:toggleMini'),
  close: () => ipcRenderer.send('win:close'),
  minimize: () => ipcRenderer.send('win:minimize'),
  attention: () => ipcRenderer.send('win:attention'),
  onMini: (fn) => ipcRenderer.on('mini-changed', (_e, v) => fn(v)),
});
