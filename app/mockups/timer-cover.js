'use strict';
// Test page: leaves, a spruce bough or chickadees on a twig settle over the timer while you keep still, and clear when you move
// the mouse over the picture. The leaves and chickadees are the game's own (js/hudcover.js); the bough is only here.
// Not loaded by the game.

const cv = document.getElementById('screen'), ctx = cv.getContext('2d');
ctx.imageSmoothingEnabled = false;
const SCENES = {
  canoe: { scene: CanoeScene, time: 'golden', task: 'Canoe fishing' },
  hammock: { scene: HammockScene, time: 'day', task: 'Hammock reading' },
  storm: { scene: StormScene, time: 'day', task: 'Sitting out the storm' },
  stars: { scene: StargazingScene, time: 'night', task: 'Stargazing', open: true },   // open sky: nothing to cover it, so it fades
  cook: { scene: CookScene, time: 'day', task: 'Cooking' },
};
if (typeof DUR === 'undefined') window.DUR = { focus: 25 * 60, short: 5 * 60, long: 15 * 60 };   // the cooking scene reads the session length
const FAKE = { phase: 'focus', running: true, paused: false, remain: 25 * 60 * 0.57, len: 25 * 60, catch: 'walleye', dish: 'walleye', count: 1 };
let pick = 'canoe', cover = 'leaves', L = null, layers = null, t = 0;
function setScene(id) {
  pick = id;
  const s = SCENES[id];
  L = computeLight(TIME_PRESETS[s.time], s.scene.wx || 'clear');
  layers = s.scene.build(L);
}

// ---- keeping still covers the timer; moving the mouse over the picture clears it ----
const now = () => performance.now() / 1000;
let woke = now(), amt = 0;          // amt: how far the cover has come down (0 clear .. 1 covered)
cv.addEventListener('pointermove', () => { woke = now(); });
const STILL = 3.5;                                   // seconds of stillness before the cover comes

// ---- B: a spruce bough dips down in front of the timer; it springs up out of the way ----
const BOUGH = { ax: 250, ay: -6, len: 148, down: 163 * DEG, up: 206 * DEG, clumps: [] };
{
  const r = rng(11);
  for (let i = 0; i < 64; i++) BOUGH.clumps.push({ k: 0.1 + r() * 0.9, off: (r() - 0.5) * 22 + 3, rx: 6 + r() * 5, ry: 3 + r() * 2.5, seed: 100 + i });
  BOUGH.clumps.sort((a, b) => a.k - b.k);
}
function updateBough(dt, down) {
  amt = down ? Math.min(1, amt + dt / 1.6) : Math.max(0, amt - dt / 0.35);   // dips slowly, springs up fast
}
function drawBough(ctx) {
  if (amt <= 0.001) return;
  const e = amt * amt * (3 - 2 * amt);
  const ang = BOUGH.up + (BOUGH.down - BOUGH.up) * e + Math.sin(t * 0.9) * 0.012 * e;
  const dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx;       // along the branch, and across it (toward the ground)
  const S = L.S, dk = (h, k) => mixHex(S(h), '#0c1410', k);
  const bark = dk('#5a3a22', 0.35);
  const at = (k, off) => [BOUGH.ax + dx * BOUGH.len * k + nx * off, BOUGH.ay + dy * BOUGH.len * k + ny * off];
  const [tx, ty] = at(1, 0);
  line(ctx, BOUGH.ax, BOUGH.ay, Math.round(tx), Math.round(ty), bark);
  line(ctx, BOUGH.ax, BOUGH.ay + 1, Math.round(tx), Math.round(ty) + 1, bark);
  for (const c of BOUGH.clumps) {
    const [x, y] = at(c.k, c.off);
    clump(ctx, rng(c.seed), x, y, c.rx * (1.1 - c.k * 0.3), c.ry, dk(P.pineD, 0.25), dk(P.pine, 0.15), dk(P.pineL, 0.05));
  }
}

// ---- the timer box (as in the game) ----
const fmt = (s) => { s = Math.ceil(s); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
function drawHUD(ctx, a) {
  const cream = '#f3ead6', dim = 'rgba(243,234,214,0.75)', timeStr = fmt(FAKE.remain), sub = 'Focus 2/4';
  ctx.save(); ctx.globalAlpha = a;
  const w = Math.max(textWidth(timeStr, true, 2), textWidth(sub));
  ctx.fillStyle = 'rgba(10,12,16,0.32)'; ctx.fillRect(160 - w / 2 - 6, 3, w + 12, 36);
  drawText(ctx, SCENES[pick].task, 160, 6, dim, { align: 'center' });
  drawText(ctx, timeStr, 160, 13, cream, { big: true, scale: 2, align: 'center' });
  drawText(ctx, sub, 160, 31, dim, { align: 'center' });
  for (let i = 0; i < 4; i++) rect(ctx, 160 - 12 + i * 6 + 1, 41, 4, 2, i < 1 ? '#e8b04a' : 'rgba(243,234,214,0.3)');
  ctx.restore();
}

// ---- loop ----
let last = now();
function frame() {
  const n = now(), dt = Math.min(0.1, n - last);
  last = n; t += dt;
  FAKE.remain = Math.max(0, FAKE.remain - dt);
  const down = n - woke > STILL;
  const open = SCENES[pick].open;
  if (open) amt = down ? Math.min(1, amt + dt / 1.5) : Math.max(0, amt - dt / 0.3);   // open sky: the timer just fades
  else if (cover === 'bough') updateBough(dt, down); else { HudCover.update(dt, down, cover, t); amt = HudCover.amt; }
  const sc = SCENES[pick].scene;
  if (sc.update) sc.update(dt, true);
  sc.draw(ctx, layers, L, t, FAKE, dt);
  drawHUD(ctx, open ? 1 - amt : 1 - 0.45 * amt);       // the box dims a little under the cover (and fades away under the open sky)
  if (!open) { if (cover === 'bough') drawBough(ctx); else HudCover.draw(ctx, L, t); }
  document.getElementById('state').textContent = open ? (amt > 0.99 ? 'Open sky: the timer has faded (move the mouse to bring it back)' : !down ? 'Open sky: keep still and the timer fades' : 'Fading…') : !down ? `Clear (keep still ${Math.max(0, STILL - (n - woke)).toFixed(0)} s to cover it)` : amt < 0.99 ? 'Covering…' : 'Covered: move the mouse over the picture';
  setTimeout(frame, 1000 / 15);
}

function setCover(c) {
  cover = c; amt = 0;
  HudCover.reset();
  document.getElementById('coverLeaves').classList.toggle('on', c === 'leaves');
  document.getElementById('coverBough').classList.toggle('on', c === 'bough');
  document.getElementById('coverBirds').classList.toggle('on', c === 'birds');
}
document.getElementById('coverLeaves').onclick = () => setCover('leaves');
document.getElementById('coverBough').onclick = () => setCover('bough');
document.getElementById('coverBirds').onclick = () => setCover('birds');
document.getElementById('scene').onchange = (e) => { setScene(e.target.value); setCover(cover); }
setScene('canoe');
frame();
