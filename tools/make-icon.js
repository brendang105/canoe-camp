// Draws the app icon (a canoe on a lake at sunset, 32x32 pixels scaled 8x) to build/icon.png, and the
// Mac one to build/icon-mac.png: 1024x1024, the art scaled 26x into a rounded square with the transparent
// margin macOS icons have.
// Run: npx electron tools/make-icon.js
const { app, BrowserWindow } = require('electron');
const fs = require('fs'), path = require('path');

const draw = `(() => {
  const c = document.createElement('canvas'); c.width = 32; c.height = 32;
  const g = c.getContext('2d');
  const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  // sky bands, warm toward the horizon
  [['#23305e', 0, 5], ['#3e3f74', 5, 4], ['#6a4a78', 9, 3], ['#a85a66', 12, 3], ['#d8784e', 15, 2], ['#f0a04a', 17, 2]].forEach(([col, y, h]) => R(0, y, 32, h, col));
  // stars
  [[4, 2], [13, 4], [26, 2], [29, 6], [18, 1]].forEach(([x, y]) => R(x, y, 1, 1, '#f4ecd0'));
  // the sun, half down behind the far shore
  for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (x * x + y * y <= 14) R(21 + x, 17 + y, 1, 1, y < -2 ? '#ffe9a8' : '#ffd27a');
  // far shore: a low line of spruce tops
  R(0, 18, 32, 2, '#26343a');
  [[1, 2], [4, 3], [6, 1], [10, 2], [13, 3], [16, 1], [26, 2], [28, 3], [30, 1]].forEach(([x, h]) => R(x, 18 - h, 1, h, '#26343a'));
  // water and the sun's path on it
  R(0, 20, 32, 12, '#355775');
  for (let y = 20; y < 32; y += 2) R(0, y, 32, 1, '#2e4d6a');
  [[18, 21, 6], [19, 23, 4], [17, 25, 7], [20, 28, 3], [18, 30, 5]].forEach(([x, y, w]) => R(x, y, w, 1, '#f0a04a'));
  [[5, 22, 3], [9, 29, 2], [27, 26, 3]].forEach(([x, y, w]) => R(x, y, w, 1, '#6a8ca8'));
  // a pine on the left, standing over the water
  R(5, 16, 1, 6, '#2a1c14');
  // tiers that widen downward, each with a lit top edge and a dark underside
  [[2, 1], [4, 3], [6, 3], [8, 5], [10, 5], [12, 7], [14, 9]].forEach(([y, w], i) => {
    const x = 5 - (w - 1) / 2;
    R(x, y, w, 2, '#22402c'); R(x + 1, y, Math.max(1, w - 3), 1, '#3a6040'); R(x, y + 1, 1, 1, '#152a1e'); R(x + w - 1, y + 1, 1, 1, '#152a1e');
  });
  // the paddler: hat, face, red shirt, paddle
  R(16, 17, 3, 1, '#5a4228'); R(17, 18, 2, 1, '#e0b890'); R(16, 19, 3, 3, '#b8322a'); R(16, 19, 1, 3, '#8a2620');
  for (let i = 0; i < 6; i++) R(20 + Math.floor(i / 2), 18 + i, 1, 1, '#c8a060'); R(22, 24, 2, 2, '#c8a060');
  // the green canoe, with bluff, upturned ends
  R(8, 22, 18, 1, '#8ab088');
  R(7, 21, 2, 1, '#3d6a48'); R(25, 21, 2, 1, '#3d6a48'); R(6, 20, 1, 1, '#3d6a48'); R(27, 20, 1, 1, '#3d6a48');
  R(7, 23, 20, 2, '#3d6a48'); R(9, 25, 16, 1, '#22402c'); R(7, 22, 1, 2, '#22402c'); R(26, 22, 1, 2, '#22402c');
  R(9, 26, 16, 1, 'rgba(10,20,30,0.45)');
  // round the corners, then scale up with hard pixels
  const out = document.createElement('canvas'); out.width = out.height = 256;
  const o = out.getContext('2d'); o.imageSmoothingEnabled = false;
  o.beginPath(); o.roundRect(0, 0, 256, 256, 44); o.clip();
  o.drawImage(c, 0, 0, 256, 256);
  o.lineWidth = 8; o.strokeStyle = '#120b07'; o.beginPath(); o.roundRect(4, 4, 248, 248, 40); o.stroke();
  const mac = document.createElement('canvas'); mac.width = mac.height = 1024;
  const m = mac.getContext('2d'); m.imageSmoothingEnabled = false;
  m.beginPath(); m.roundRect(96, 96, 832, 832, 186); m.clip();
  m.drawImage(c, 96, 96, 832, 832);
  m.lineWidth = 26; m.strokeStyle = '#120b07'; m.beginPath(); m.roundRect(109, 109, 806, 806, 174); m.stroke();
  return [out.toDataURL('image/png'), mac.toDataURL('image/png')];
})()`;

app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false });
  await win.loadURL('about:blank');
  const urls = await win.webContents.executeJavaScript(draw);
  for (const [name, url] of [['icon.png', urls[0]], ['icon-mac.png', urls[1]]]) {
    const out = path.join(__dirname, '..', 'build', name);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
    console.log('saved', out);
  }
  app.quit();
});
