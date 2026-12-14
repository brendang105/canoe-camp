'use strict';
const { app, BrowserWindow, ipcMain, screen, Menu } = require('electron');
const path = require('path');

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
