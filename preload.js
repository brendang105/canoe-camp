'use strict';
const { contextBridge, ipcRenderer } = require('electron');

// Save files (see main.js): before the game's scripts run, copy what's in them into the page's storage, so the
// game starts from the files. Then every save the game makes is passed on to them.
let saves = { dir: '', values: {}, ok: false };
try { saves = ipcRenderer.sendSync('saves:load'); } catch (_) {}
for (const [key, value] of Object.entries(saves.values || {})) { try { localStorage.setItem(key, value); } catch (_) {} }
contextBridge.exposeInMainWorld('saveFiles', {
  dir: saves.dir,
  ok: !!saves.ok,
  write: (key, value) => ipcRenderer.send('saves:write', key, value),
  open: () => ipcRenderer.invoke('saves:open'),
});

contextBridge.exposeInMainWorld('desk', {
  toggleMini: () => ipcRenderer.invoke('win:toggleMini'),
  close: () => ipcRenderer.send('win:close'),
  minimize: () => ipcRenderer.send('win:minimize'),
  attention: () => ipcRenderer.send('win:attention'),
  onMini: (fn) => ipcRenderer.on('mini-changed', (_e, v) => fn(v)),
});
