'use strict';
// Test page: the Paddling task's scene on each lake of the trip, all four running at once. Not loaded by the game.

const LAKES = [
  { scene: PaddleScene, name: 'Fall Lake', note: 'Islands, lily pads and a granite hump (the scene the game has now)' },
  { scene: NewtonPaddleScene, name: 'Newton Lake', note: 'The narrows: a close far shore, granite faces, leaning jack pines and cedars, mergansers' },
  { scene: PipestonePaddleScene, name: 'Pipestone Bay', note: 'Open water: bare granite islands, pelicans, an eagle, whitecaps and gulls' },
  { scene: JackfishPaddleScene, name: 'Jackfish Bay', note: 'Wild rice: a beaver lodge, a moose and calf, a heron, ducks and cattails' },
];
const FAKE = { phase: 'focus', running: true, paused: false };
const grid = document.getElementById('grid');
for (const lk of LAKES) {
  const fig = document.createElement('figure'), cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  fig.appendChild(cv);
  const cap = document.createElement('figcaption');
  cap.innerHTML = `<b>${lk.name}</b> <span>· ${lk.note}</span>`;
  fig.appendChild(cap);
  grid.appendChild(fig);
  lk.ctx = cv.getContext('2d'); lk.ctx.imageSmoothingEnabled = false;
}
let L = null;
function rebuild() {
  L = computeLight(TIME_PRESETS[document.getElementById('time').value], document.getElementById('wx').value);
  for (const lk of LAKES) lk.layers = lk.scene.build(L);
}
document.getElementById('time').onchange = rebuild;
document.getElementById('wx').onchange = rebuild;
document.getElementById('drift').onclick = (e) => {
  FAKE.phase = FAKE.phase === 'focus' ? 'short' : 'focus';
  e.target.textContent = FAKE.phase === 'focus' ? 'Drift (break)' : 'Paddle (focus)';
};
rebuild();
let t = 0, last = performance.now() / 1000;
function frame() {
  const n = performance.now() / 1000, dt = Math.min(0.1, n - last);
  last = n; t += dt;
  for (const lk of LAKES) lk.scene.draw(lk.ctx, lk.layers, L, t, FAKE, dt);
  setTimeout(frame, 1000 / 15);
}
frame();
