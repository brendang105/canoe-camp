'use strict';
const { app, BrowserWindow, ipcMain, screen, Menu, shell } = require('electron');
const path = require('path');
const fs = require('fs');

const MAC = process.platform === 'darwin';
const NORMAL = { width: 960, height: 540 };
const MINI = { width: 320, height: 180 };

let win = null;
let mini = false;
let normalBounds = null;

function createWindow() {
  win = new BrowserWindow({
    width: NORMAL.width,
    height: NORMAL.height,
    useContentSize: true,
    minWidth: 240,
    minHeight: 135,
    frame: false,
    backgroundColor: '#0b0f14',
    title: 'Canoe Camp',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      // keep the timer precise while minimized; the renderer skips drawing when hidden
      backgroundThrottling: false,
      autoplayPolicy: 'no-user-gesture-required', // ambience can start without a click
    },
  });
  win.setAspectRatio(16 / 9);
  win.setMenuBarVisibility(false);

  const query = {};
  if (process.env.FT_SPEED) query.speed = process.env.FT_SPEED; // dev: run timers faster
  if (process.argv.includes('--test-camps') || process.env.FT_TEST) query.test = '1'; // test: preview any camp from the map
  win.loadFile(path.join(__dirname, 'app', 'index.html'), { query });
  win.once('ready-to-show', () => win.show());
  if (process.env.FT_DEBUG) {
    win.webContents.on('console-message', (e) => console.log(`[renderer:${e.level}] ${e.message} (${e.sourceId}:${e.lineNumber})`));
  }
  win.on('focus', () => win.flashFrame(false));
  win.on('closed', () => { win = null; });
}

// ---------- save files ----------
// Progress is written to plain JSON files in Documents/Canoe Camp/Saves, so it's easy to find, back up or copy to
// another computer: profile.json (settings, and which trip you were last on, where and when) and one file per trip
// (boundary-waters.json: the trip, the cooler and the catch log). The game keeps its working copy in the page's
// storage as before; every change there is passed on here, and when the app starts, the files win.
const SAVES_DIR = process.env.FT_SAVES || path.join(app.getPath('documents'), 'Canoe Camp', 'Saves');   // FT_SAVES: tests only
const SAVE_KEYS = {                                   // page storage key -> [file, field]
  'canoeCamp.settings.v1': ['profile', 'settings'],
  'canoeCamp.profile': ['profile', 'last'],
  'canoeCamp.trip.v2': ['boundary-waters', 'trip'],
  'canoeCamp.cooler.v1': ['boundary-waters', 'cooler'],
  'canoeCamp.journal.v1': ['boundary-waters', 'journal'],
};
const saveFiles = {};                                 // file -> its contents
const saveTimers = {};
const savePath = (file) => path.join(SAVES_DIR, file + '.json');
function loadSaves() {
  const values = {};
  try { fs.mkdirSync(SAVES_DIR, { recursive: true }); } catch (_) { return { dir: SAVES_DIR, values, ok: false }; }
  for (const file of new Set(Object.values(SAVE_KEYS).map((m) => m[0]))) {
    let data = null;
    try { data = JSON.parse(fs.readFileSync(savePath(file), 'utf8')); } catch (e) {
      // a file that won't read is kept aside (not overwritten), and the game's own copy carries on
      if (e.code !== 'ENOENT') try { fs.renameSync(savePath(file), savePath(file).replace(/\.json$/, `.unreadable-${Date.now()}.json`)); } catch (_) {}
    }
    saveFiles[file] = data && typeof data === 'object' ? data : { version: 1 };
  }
  for (const [key, [file, field]] of Object.entries(SAVE_KEYS)) if (saveFiles[file][field] !== undefined) values[key] = JSON.stringify(saveFiles[file][field]);
  return { dir: SAVES_DIR, values, ok: true };
}
function flushSave(file) {
  clearTimeout(saveTimers[file]); delete saveTimers[file];
  const p = savePath(file), tmp = p + '.tmp';
  try { fs.writeFileSync(tmp, JSON.stringify(saveFiles[file], null, 2)); fs.renameSync(tmp, p); }   // whole or not at all
  catch (e) { console.warn('could not write save file', p, e.message); }
}
function writeSave(key, str) {
  const m = SAVE_KEYS[key];
  if (!m || typeof str !== 'string') return;
  let v; try { v = JSON.parse(str); } catch (_) { return; }
  const [file, field] = m;
  saveFiles[file] = saveFiles[file] || { version: 1 };
  saveFiles[file][field] = v;
  saveFiles[file].savedAt = new Date().toISOString();
  if (!saveTimers[file]) saveTimers[file] = setTimeout(() => flushSave(file), 400);
}
ipcMain.on('saves:load', (e) => { e.returnValue = loadSaves(); });
ipcMain.on('saves:write', (_e, key, str) => writeSave(key, str));
ipcMain.handle('saves:open', () => shell.openPath(SAVES_DIR));
app.on('before-quit', () => { for (const file of Object.keys(saveTimers)) flushSave(file); });

function setMini(on) {
  if (!win || on === mini) return mini;
  if (on) {
    normalBounds = win.getBounds();
    const area = screen.getDisplayMatching(normalBounds).workArea;
    win.setBounds({
      x: area.x + area.width - MINI.width - 16,
      y: area.y + area.height - MINI.height - 16,
      width: MINI.width,
      height: MINI.height,
    });
    win.setAlwaysOnTop(true, 'floating');
    if (MAC) win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });   // float over full-screen apps too
    win.setSkipTaskbar(false);
  } else {
    win.setAlwaysOnTop(false);
    if (MAC) win.setVisibleOnAllWorkspaces(false);
    if (normalBounds) win.setBounds(normalBounds);
  }
  mini = on;
  win.webContents.send('mini-changed', mini);
  return mini;
}

ipcMain.handle('win:toggleMini', () => setMini(!mini));
ipcMain.on('win:close', () => win && win.close());
ipcMain.on('win:minimize', () => win && win.minimize());
ipcMain.on('win:attention', () => {
  if (!win || win.isFocused()) return;
  if (MAC && app.dock) app.dock.bounce('informational');            // bounce the Dock icon once
  else win.flashFrame(true);
});

app.whenReady().then(() => {
  // On a Mac there's always a menu bar: keep it to the app menu (About, Hide, Quit) and the Window menu,
  // so there's no Reload in it to wipe a running timer.
  if (MAC) Menu.setApplicationMenu(Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'windowMenu' }]));
  createWindow();
});
app.on('activate', () => { if (!win) createWindow(); });          // Mac: clicking the Dock icon brings it back
app.on('window-all-closed', () => app.quit());                     // closing the window quits, on a Mac too
