// Saves pictures of the game as it really plays (each camp, its tasks, a few breaks, and the trip map) as 3x PNGs
// in docs/screens, HUD and all. It runs the real game page in a hidden window with a throwaway in-memory
// profile, so your own trip, settings and catch log are never touched.
// Run: npx electron tools/snap-game.js
const { app, BrowserWindow } = require('electron');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), out = path.join(root, 'docs', 'screens');

const FALL_DONE = ['shoreFishing', 'canoeFishing', 'cooking'];
const AT = {
  fall: { seg: 0, done: 0, stop: 0 },
  newton: { seg: 3, done: 0, stop: 1 },
  pipestone: { seg: 6, done: 0, stop: 2 },
  jackfish: { seg: 9, done: 0, stop: 3 },
};
// id: file name. trip: where you are. task / phase: what's running (none = the camp, the home screen).
// left: how much of the session is left (sets the clock, and how far the cooking has got).
const SHOTS = [
  { id: 'fall-camp', trip: AT.fall, time: 'golden' },
  { id: 'fall-camp-rain', trip: AT.fall, time: 'day', weather: 'rain' },
  { id: 'shore-fishing', trip: AT.fall, time: 'golden', task: 'shoreFishing' },
  { id: 'canoe-fishing', trip: AT.fall, time: 'dusk', task: 'canoeFishing' },
  { id: 'cooking', trip: AT.fall, time: 'day', task: 'cooking', cooler: ['walleye'], left: 0.35 },
  { id: 'paddling', trip: { ...AT.fall, done: 0.45, did: FALL_DONE }, time: 'day', task: 'paddling' },
  { id: 'portaging', trip: { seg: 1, done: 0.12, stop: 0 }, time: 'day', task: 'portaging' },
  { id: 'newton-camp', trip: AT.newton, time: 'dusk' },
  { id: 'hammock', trip: AT.newton, time: 'day', task: 'hammock' },
  { id: 'newton-canoe', trip: AT.newton, time: 'golden', task: 'canoeFishing' },
  { id: 'pipestone-camp', trip: AT.pipestone, time: 'golden' },
  { id: 'storm', trip: AT.pipestone, time: 'day', task: 'stormWatch' },
  { id: 'storm-break', trip: AT.pipestone, time: 'golden', task: 'stormWatch', phase: 'short' },
  { id: 'pipestone-canoe', trip: AT.pipestone, time: 'day', task: 'canoeFishing' },
  { id: 'jackfish-camp', trip: AT.jackfish, time: 'dusk' },
  { id: 'stargazing', trip: AT.jackfish, time: 'night', task: 'stargazing' },
  { id: 'jackfish-canoe', trip: AT.jackfish, time: 'dawn', task: 'canoeFishing' },
  { id: 'long-break', trip: AT.newton, time: 'auto', task: 'hammock', phase: 'long' },
  { id: 'trip-map', trip: { seg: 5, done: 0.55, stop: 1, did: [] }, time: 'day', map: true },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false, width: 960, height: 540, webPreferences: { backgroundThrottling: false, partition: 'snap-game' } });
  const page = path.join(root, 'app', 'index.html');
  await win.loadFile(page);
  fs.mkdirSync(out, { recursive: true });
  for (const s of SHOTS) {
    // set up the stored state, then load the game fresh so it starts from it
    await win.webContents.executeJavaScript(`(() => {
      localStorage.clear();
      localStorage.setItem('canoeCamp.trip.v2', ${JSON.stringify(JSON.stringify({ trips: 0, did: [], ...s.trip }))});
      localStorage.setItem('canoeCamp.settings.v1', ${JSON.stringify(JSON.stringify({ time: s.time, weather: s.weather || 'clear', ambience: 0, chime: false }))});
      localStorage.setItem('canoeCamp.cooler.v1', ${JSON.stringify(JSON.stringify(s.cooler || []))});
    })()`);
    await win.loadFile(page);
    const url = await win.webContents.executeJavaScript(`(async () => {
      const s = ${JSON.stringify(s)};
      Actions.continueTrip();                                       // past the start menu, to the camp
      if (s.task) {
        Actions.chooseTask(s.task);
        if (s.phase) { game.count = s.phase === 'long' ? cycleLen() : 1; startPhase(s.phase); }
        const left = s.left ?? 0.58;
        game.remain = Math.round(game.remain * left); game.endAt = Date.now() + game.remain * 1000;
      }
      if (s.map) openMap();
      await new Promise((r) => setTimeout(r, 300));
      // play about four seconds of frames, the way the game's own loop does (the hidden window skips its loop)
      const dt = 1 / 12;
      for (let i = 0; i < 48; i++) {
        tSec += dt;
        const { scene, mode, hour } = currentScene();
        const L = getLight(activeHour(hour), scene.wx || activeWeather());
        const layers = getLayers(scene, L);
        if (scene.update) scene.update(dt, game.running && game.phase === 'focus' && !game.paused);
        scene.draw(ctx, layers, L, tSec, mode || game, dt);
        drawHUD(ctx, L, tSec);
      }
      const src = s.map ? (TripMap.render($('mapCanvas'), 2, null), $('mapCanvas')) : canvas;
      const k = 3, o = document.createElement('canvas');
      o.width = src.width * k; o.height = src.height * k;
      const g = o.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(src, 0, 0, o.width, o.height);
      return o.toDataURL('image/png');
    })()`);
    fs.writeFileSync(path.join(out, s.id + '.png'), Buffer.from(url.split(',')[1], 'base64'));
    console.log('saved', s.id);
  }
  await win.webContents.session.clearStorageData();
  app.quit();
});
