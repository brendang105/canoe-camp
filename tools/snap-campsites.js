// Saves campsite mockups (and the mockup page's trip map) as 3x PNGs in docs/campsites.
// Run: npx electron tools/snap-campsites.js [card ids...]   (no ids: every card)
const { app, BrowserWindow } = require('electron');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), out = path.join(root, 'docs', 'campsites');
const only = process.argv.slice(2).filter((a) => !a.startsWith('-') && !a.endsWith('.js'));
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false, width: 1400, height: 900, webPreferences: { backgroundThrottling: false } });
  await win.loadFile(path.join(root, 'app', 'mockups', 'campsites.html'));
  await new Promise((r) => setTimeout(r, 4000));
  const shots = await win.webContents.executeJavaScript(`(() => {
    const res = [];
    cards.forEach((card) => {
      const src = card.ctx.canvas, k = 3, o = document.createElement('canvas');
      o.width = src.width * k; o.height = src.height * k;
      const g = o.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(src, 0, 0, o.width, o.height);
      res.push({ id: card.c.id, url: o.toDataURL('image/png') });
    });
    const m = document.getElementById('map'), mo = document.createElement('canvas');
    mo.width = m.width * 3; mo.height = m.height * 3;
    const mg = mo.getContext('2d'); mg.imageSmoothingEnabled = false; mg.drawImage(m, 0, 0, mo.width, mo.height);
    res.push({ id: 'trip-map', url: mo.toDataURL('image/png') });
    return res;
  })()`);
  fs.mkdirSync(out, { recursive: true });
  for (const s of shots) {
    if (only.length && !only.includes(s.id)) continue;
    fs.writeFileSync(path.join(out, s.id + '.png'), Buffer.from(s.url.split(',')[1], 'base64'));
    console.log('saved', s.id);
  }
  app.quit();
});
