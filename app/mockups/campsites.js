'use strict';
// Campsite mockups: six candidate camps for the trip's stops, built from the game's painters.
// Throwaway: nothing in the game loads this file.

// fireRing, campFire, fireAfter, sitter, flyer and needleFloor come from app/js/newton.js
// whitecaps, loopX, merganser, perchedEagle, gulls and pelicanLine come from app/js/pipestone.js

// ---------- wildlife ----------
// moose drawn from pixel maps, facing right: B body, L light along the back, D shadow, E ear
const MOOSE_MAP = [
  '..................EE......',
  '..............LL.EBE......',
  '........LLLLLLBBLLBBB.....',
  '....LLLLBBBBBBBBBBBBBB....',
  '...LBBBBBBBBBBBBBBBBBBBB..',
  '...BBBBBBBBBBBBBBBBB.BBBBB',
  '...BBBBBBBBBBBBBBBBB..BBBD',
  '...BBBBBBBBBBBBBBBBB...DD.',
  '...DBBBBBBBBBBBBBBBD.D....',
  '....DDBBBBBBBBBBBDDD.D....',
  '....BD.BD.....BD.BD.......',
  '....BD.BD.....BD.BD.......',
  '....BD.BD.....BD.BD.......',
];
const CALF_MAP = [
  '...........E...',
  '....LLLLLL.BB..',
  '...LBBBBBBBBBBB',
  '...BBBBBBBBB.BB',
  '...BBBBBBBBB...',
  '...DDBBBBBDD...',
  '....D.D..D.D...',
  '....D.D..D.D...',
];
function moose(ctx, L, x, y, dir, t, calf) {
  const S = (h) => L.S(h, 0.2), map = calf ? CALF_MAP : MOOSE_MAP, w = map[0].length;
  const col = { B: S(calf ? '#6a4a32' : '#3a2a22'), E: S(calf ? '#6a4a32' : '#3a2a22'), L: S(calf ? '#9a7656' : '#6a5040'), D: S('#1e150e') };
  const chew = !calf && (t % 6) > 5;                         // a nod now and then
  x = Math.round(x - w / 2); y = Math.round(y);
  map.forEach((row, r) => {
    for (let c = 0; c < w; c++) {
      const ch = row[c]; if (ch === '.') continue;
      const nod = chew && c >= 20 && r >= 4 ? 1 : 0;
      px(ctx, dir > 0 ? x + c : x + w - 1 - c, y - map.length + r + nod, col[ch]);
    }
  });
  const ring = rgba(L.S('#dfe8ee'), 0.3 + 0.15 * Math.sin(t * 2));
  ctx.fillStyle = ring;
  for (let i = 2; i < w - 2; i += 2) ctx.fillRect(x + i, y + (i > 5 && i < w - 6 ? 1 : 0), 1, 1);
}function heron(ctx, L, x, y, t) {
  const S = (h) => L.S(h, 0.15), g = S('#8a98a8'), gD = S('#4a5664'), w = S('#d8dce0'), bill = S('#c8a040');
  const strike = (t % 30) > 28.6;
  line(ctx, x, y, x, y - 8, gD); line(ctx, x + 2, y, x + 1, y - 8, gD);
  ellipseFill(ctx, x + 1, y - 11, 4, 2.5, g); line(ctx, x - 3, y - 10, x + 3, y - 13, gD);
  if (strike) { line(ctx, x + 4, y - 12, x + 9, y - 6, w); line(ctx, x + 9, y - 6, x + 12, y - 3, bill); }
  else {
    line(ctx, x + 4, y - 12, x + 3, y - 16, w); line(ctx, x + 3, y - 16, x + 5, y - 20, w);
    rect(ctx, x + 4, y - 21, 3, 2, w); px(ctx, x + 4, y - 21, gD); line(ctx, x + 7, y - 20, x + 10, y - 20, bill);
  }
  ctx.fillStyle = rgba(L.S('#dfe8ee'), 0.3); ctx.fillRect(x - 3, y + 1, 9, 1);
}
function beaverWake(ctx, L, x, y) {
  ctx.fillStyle = L.S('#3a2a20'); ctx.fillRect(Math.round(x), y - 1, 4, 1); ctx.fillRect(Math.round(x) + 3, y - 2, 2, 1);
  ctx.fillStyle = rgba(L.S('#e4ecf4'), 0.35);
  for (let j = 1; j < 8; j++) { ctx.fillRect(Math.round(x - j * 3), y - Math.floor(j / 3), 2, 1); ctx.fillRect(Math.round(x - j * 3), y + Math.floor(j / 2), 2, 1); }
}
function wildRice(ctx, S, r, x0, x1, yAt, dens, hMax) {
  const st = S('#8a9050'), stL = S('#b0b06a'), seed = S('#d8c890');
  for (let x = x0; x < x1; x++) {
    if (r() > dens) continue;
    const y = yAt(x), h = 5 + r() * hMax, lean = (r() - 0.3) * 3;
    line(ctx, x, y, x + lean, y - h, r() < 0.5 ? st : stL);
    if (r() < 0.6) { px(ctx, x + lean, y - h - 1, seed); px(ctx, x + lean + 1, y - h, seed); }
  }
}
function milkyWay(ctx, L) {
  if (!L.night || L.wx.cloud > 0.6) return;
  const r = rng(808), a = Math.min(1, L.stars);
  for (let i = 0; i < 260; i++) px(ctx, r() * W, r() * 100, `rgba(255,250,235,${(a * (0.2 + r() * 0.8)).toFixed(2)})`);
  // the band: a soft glow along a diagonal, thick with faint stars and a dark rift down its middle
  for (let i = 0; i < 1400; i++) {
    const u = r(), cx = 10 + u * 320, cy = -6 + u * 92, off = (r() + r() + r() - 1.5) * 16;
    const x = cx + off * 0.45, y = cy - off * 0.9;
    if (Math.abs(off) < 2.2 && r() < 0.7) continue;
    px(ctx, x, y, `rgba(230,228,255,${(a * (0.08 + r() * 0.3)).toFixed(2)})`);
  }
  for (let i = 0; i < 40; i++) { const u = r(), x = 10 + u * 320, y = -6 + u * 92; ellipseFill(ctx, x, y, 14, 7, `rgba(200,200,255,${(a * 0.025).toFixed(3)})`); }
}

// ---------- the six camps ----------
const CAMPS = [
  {
    id: 'fall-island', stop: 0, lake: 'Fall Lake', name: 'The island camp (in the game now)', time: 'golden',
    blurb: 'The camp the game has today, for comparison: the red pine island on Fall Lake, tent, fire ring and log seat.',
    build: (L) => CampScene.build(L),
    draw: (ctx, layers, L, t) => CampScene.draw(ctx, layers, L, t, {}, 1 / 12),
  },
  {
    id: 'pipestone-point', stop: 2, lake: 'Pipestone Bay', name: 'The wind-swept point (now seen from the canoe)', time: 'golden',
    blurb: 'An exposed granite point with the bay opening wide: the first camp with a real horizon. The pines are bent away from the open water, there are whitecaps out on the bay and gulls overhead. The tent hides behind a boulder, and an eagle watches from a dead pine at the tip.',
    water: [101, 180],
    build(L) {
      setRim(L);
      const S = L.S, HZ = 100, base = makeLayer(), back = makeLayer(), front = makeLayer(), r = rng(13);
      drawSky(base.x, L, HZ + 1); drawCelestial(base.x, L); drawClouds(base.x, L, 4, 72, 17);
      ridge(base.x, L, 9, HZ, 88, 95, 0.9);
      farShore(base.x, L, rng(51), 0, 150, HZ + 1, 3, 8, 0.72);
      farShore(base.x, L, rng(52), 222, 252, HZ + 1, 2, 5, 0.78);
      mistBand(base.x, L, HZ - 10, 11, 0.3);
      drawWater(base.x, L, HZ + 2, 13);
      reflect(base.x, base.c, HZ + 1, L, 0.4);
      const b = back.x;
      const top = (x) => 132 + Math.sin(x * 0.07) * 2 + Math.max(0, x - 190) * 0.38;
      granite(b, S, r, 0, 300, top, H, { slope: -0.2, wet: H + 1 });
      for (let x = 190; x < 300; x++) { const y = Math.round(top(x)); px(b, x, y + 1, rgba(S('#e8f0f4'), 0.4)); }
      // wind-bent pines leaning away from the open water
      pineTree(b, S, r, { x: 44, base: 134, h: 108, tw: 3, lean: -0.32, spread: 1.6, low: 0.5, clumps: 10, fluff: 2 });
      pineTree(b, S, r, { x: 84, base: 133, h: 74, tw: 2, lean: -0.42, spread: 1.3, low: 0.55, clumps: 8 });
      spruceTree(b, S, r, { x: 14, base: 136, h: 58, w: 11, phase: 2 });
      snag(b, S, r, { x: 262, base: Math.round(top(262)), h: 46, lean: -0.15, tw: 2, branches: 4 });
      tuft(b, S, r, 120, 133, 4, 4); tuft(b, S, r, 160, 134, 3, 3); tuft(b, S, r, 230, 147, 3, 3);
      drawTent(b, S, 24, 158, 64, 32);
      stone(b, S, r, 98, 152, 40, 22);
      ellipseFill(b, 96, 147, 12, 3, S(P.lichen), r, 1.5);
      fireRing(b, front.x, L, 176, 162, 0.66);
      stone(b, S, r, 214, 162, 16, 7);
      return Object.assign({ base, back, front }, buildOverlays(L));
    },
    draw(ctx, layers, L, t) {
      ctx.drawImage(layers.base.c, 0, 0);
      waterFX(ctx, L, t, 101, 180);
      whitecaps(ctx, L, t);
      if (!L.night) for (let k = 0; k < 2; k++) flyer(ctx, L.S('#eef0f2'), loopX(t, 9 + k * 3, -20, 340, k * 150), 40 + k * 14 + Math.sin(t + k) * 3, t + k, 4, L.S('#8a9098'));
      ctx.drawImage(layers.back.c, 0, 0);
      perchedEagle(ctx, L, 264, 109);
      campFire(ctx, L, t, 176, 162, 0.66);
      sitter(ctx, L, 206, 136, t);
      ctx.drawImage(layers.front.c, 0, 0);
      fireAfter(ctx, L, t, 176, 162, 0.66);
      finishScene(ctx, layers, L, t, this.water);
    },
  },
  {
    id: 'jackfish-marsh', stop: 3, lake: 'Jackfish Bay', name: 'A · Marsh-edge camp', time: 'dusk',
    blurb: 'A grassy rise above a shallow bay of wild rice and lily pads, with a beaver lodge across the water. At dusk a cow moose and her calf wade out to feed, a heron stalks the shallows, and the fireflies come out.',
    water: [100, 180],
    build(L) {
      setRim(L);
      const S = L.S, HZ = 99, base = makeLayer(), mid = makeLayer(), back = makeLayer(), front = makeLayer(), r = rng(15);
      drawSky(base.x, L, HZ + 1);
      if (L.night) milkyWay(base.x, L); else { drawCelestial(base.x, L); drawClouds(base.x, L, 4, 62, 21); }   // the dark sky from the island mockup (B)
      ridge(base.x, L, 7, HZ, 80, 92, 0.9);
      mixedForest(base.x, L, rng(71), -4, 330, HZ + 1, 5, 14, 0.66);
      for (let i = 0; i < 16; i++) blackSpruce(base.x, S, r, { x: r() * W, base: HZ + 1, h: 8 + r() * 8, w: 3, depth: 0.62 });
      mistBand(base.x, L, HZ - 12, 13, 0.3);
      drawWater(base.x, L, HZ + 2, 21);
      // beaver lodge across the water
      const lx = 232, ly = 108;
      ellipseFill(base.x, lx, ly, 16, 6, S('#4a3a2e', 0.4), r, 2); ellipseFill(base.x, lx - 2, ly - 1, 12, 4, S('#6a5240', 0.4), r, 2);
      for (let i = 0; i < 26; i++) { const a = r() * Math.PI; line(base.x, lx + Math.cos(a) * 4, ly - Math.sin(a) * 4, lx + Math.cos(a) * (8 + r() * 8), ly - Math.sin(a) * 3 - 1, S(r() < 0.5 ? '#c8b89a' : '#8a6a52', 0.4)); }
      reflect(base.x, base.c, HZ + 2, L, 0.45);
      // wild rice and bulrush beds, lily pads
      wildRice(mid.x, S, r, 100, 320, (x) => 118 + Math.sin(x * 0.05) * 3, 0.55, 12);
      reeds(mid.x, S, r, 260, 320, () => 128, 0.6, 12);
      for (const [x, y, rad, fl] of [[150, 140, 5, 1], [176, 150, 6, 0], [206, 138, 4, 0], [232, 156, 7, 1], [262, 146, 5, 0], [290, 164, 6, 0], [196, 168, 5, 1]]) lilyPad(mid.x, S, r, x, y, rad, fl);
      const b = back.x;
      const topAt = grassGround(b, S, r, [[0, 128], [50, 130], [100, 138], [140, 150], [170, 166], [196, 182]]);
      reeds(b, S, r, 90, 196, (x) => topAt(x) + 1, 0.5, 10);
      tamarack(b, S, r, { x: 8, base: 131, h: 88, w: 8 });
      blackSpruce(b, S, r, { x: 26, base: 131, h: 74, w: 7 });
      drawTent(b, S, 16, 160, 70, 36);
      fireRing(b, front.x, L, 116, 164, 0.66);
      logSeat(b, S, 86, 156, 24, { tilt: 0.05, face: 'left' });
      frameFoliage(front.x, L, rng(6), true, true);
      return Object.assign({ base, mid, back, front }, buildOverlays(L));
    },
    draw(ctx, layers, L, t) {
      ctx.drawImage(layers.base.c, 0, 0);
      waterFX(ctx, L, t, 100, 180);
      const bw = t % 40; if (bw < 26) beaverWake(ctx, L, 260 - bw * 5, 112);
      const mx = 208 - Math.sin(t * 0.03) * 10;
      moose(ctx, L, mx, 140, -1, t, false);
      moose(ctx, L, mx + 24, 142, -1, t, true);
      heron(ctx, L, 294, 150, t);
      ctx.drawImage(layers.mid.c, 0, 0);
      ctx.drawImage(layers.back.c, 0, 0);
      campFire(ctx, L, t, 116, 164, 0.66);
      sitter(ctx, L, 90, 137, t);
      ctx.drawImage(layers.front.c, 0, 0);
      fireAfter(ctx, L, t, 116, 164, 0.66);
      finishScene(ctx, layers, L, t, this.water);
    },
  },
  {
    id: 'jackfish-island', stop: 3, lake: 'Jackfish Bay', name: 'B · Island camp at the end of the trip', time: 'night',
    blurb: 'A tiny island with one campsite and one huge white pine. The canoe is flipped on the rocks, gear is drying on a line, and the tent glows from a headlamp. It\'s the darkest sky of the trip, with the Milky Way overhead and loons calling from every side.',
    water: [111, 180],
    build(L) {
      setRim(L);
      const S = L.S, HZ = 110, base = makeLayer(), back = makeLayer(), front = makeLayer(), r = rng(16);
      drawSky(base.x, L, HZ + 1);
      if (L.night) milkyWay(base.x, L); else { drawCelestial(base.x, L); drawClouds(base.x, L, 4, 70, 23); }
      farShore(base.x, L, rng(81), 0, 118, HZ + 1, 4, 9, 0.72);
      farShore(base.x, L, rng(82), 214, 320, HZ + 1, 3, 8, 0.74);
      mistBand(base.x, L, HZ - 8, 9, 0.25);
      drawWater(base.x, L, HZ + 2, 25);
      reflect(base.x, base.c, HZ + 2, L, 0.4);
      const b = back.x;
      const top = (x) => 136 + 30 * Math.pow((x - 160) / 150, 2) + Math.sin(x * 0.11) * 1.5;
      granite(b, S, r, 6, 316, top, H, { slope: 0.1, wet: 999 });
      for (let x = 6; x < 316; x++) { const y = Math.round(top(x)); if (y > 150) px(b, x, y - 1, rgba(S('#dfe8ee'), 0.35)); }
      // the big white pine: tiers of long, flat, wind-swept limbs
      pineTree(b, S, r, { x: 128, base: 137, h: 132, tw: 4, spread: 2.1, low: 0.38, clumps: 15, fluff: 2.4, lean: 0.04 });
      spruceTree(b, S, r, { x: 214, base: 140, h: 46, w: 9, phase: 2 });
      spruceTree(b, S, r, { x: 40, base: 158, h: 30, w: 7, phase: 0 });
      bush(b, S, r, 250, 144, 16, 6);
      // drying line from the pine to the spruce, with a shirt and socks
      const rope = S('#c9c0a8');
      for (let x = 132; x <= 212; x++) { const u = (x - 132) / 80; px(b, x, Math.round(120 + Math.sin(Math.PI * u) * 6), rope); }
      rect(b, 150, 124, 8, 7, S('#3a6ea8')); rect(b, 148, 124, 12, 2, S('#3a6ea8'));
      rect(b, 176, 126, 2, 6, S('#8a8a80')); rect(b, 176, 131, 4, 2, S('#8a8a80')); rect(b, 186, 125, 2, 6, S('#a04a3a'));
      drawTent(b, S, 160, 158, 60, 30);
      groundCanoe(b, S, 72, 162, 68);
      fireRing(b, front.x, L, 250, 160, 0.62);
      logSeat(b, S, 220, 154, 22, { tilt: 0.02, face: 'left' });
      return Object.assign({ base, back, front }, buildOverlays(L));
    },
    draw(ctx, layers, L, t) {
      ctx.drawImage(layers.base.c, 0, 0);
      waterFX(ctx, L, t, 111, 180);
      drawLoon(ctx, L.S, 26 + Math.sin(t * 0.05) * 8, 128, 1); drawLoon(ctx, L.S, 284 - Math.sin(t * 0.04) * 10, 122, -1, 4);
      ctx.drawImage(layers.back.c, 0, 0);
      if (L.night) {   // a headlamp on in the tent
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(190, 146, 2, 190, 146, 26); g.addColorStop(0, `rgba(255,200,120,${(0.22 + 0.03 * Math.sin(t * 3)).toFixed(3)})`); g.addColorStop(1, 'rgba(255,200,120,0)');
        ctx.fillStyle = g; ctx.fillRect(160, 120, 62, 40); ctx.restore();
      }
      campFire(ctx, L, t, 250, 160, 0.62);
      sitter(ctx, L, 222, 135, t);
      ctx.drawImage(layers.front.c, 0, 0);
      fireAfter(ctx, L, t, 250, 160, 0.62);
      finishScene(ctx, layers, L, t, this.water);
    },
  },
];

// Jackfish Bay A at night, under the island mockup's Milky Way. Stargazing will be Jackfish Bay's own task.
{
  const a = CAMPS.find((c) => c.id === 'jackfish-marsh');
  CAMPS.splice(CAMPS.indexOf(a) + 1, 0, { ...a, id: 'jackfish-marsh-night', name: 'A · Night, under the Milky Way', time: 'night',
    blurb: 'The same marsh-edge camp at night, with the darkest sky of the trip from the island mockup (B): the Milky Way over the wild rice. Stargazing will be Jackfish Bay\'s own task, in place of shore fishing.' });
}

// ---------- Newton Lake, as built in the game (app/js/newton.js) ----------
if (typeof DUR === 'undefined') window.DUR = { focus: 25 * 60, short: 5 * 60, long: 15 * 60 };
const FAKE_GAME = { phase: 'focus', running: true, paused: false, remain: 25 * 60 * 0.55, catch: 'walleye', dish: 'walleye' };
// a card that runs one of the game's scenes; arg is the camp's mode, or the game state for a task
const gameCard = (scene, arg) => ({
  build: (L) => scene.build(L),
  draw(ctx, layers, L, t) { if (scene.update) scene.update(1 / 12, true); scene.draw(ctx, layers, L, t, arg, 1 / 12); },
});
const NEWTON_CARDS = [
  { id: 'newton-camp', name: 'Camp (in the game)', time: 'day', ...gameCard(NewtonCampScene, 'idle'),
    blurb: 'The pine flat on the point: a dry floor of dirt, mud and needles under tall red pines, a hammock between two trunks, the food pack hung high, and the canoe turned over on two logs with paddles leaning on it. The osprey circles over the narrows from its nest on the dead pine.' },
  { id: 'newton-camp-rain', name: 'Camp in rain', time: 'day', wx: 'rain', ...gameCard(NewtonCampScene, 'idle'),
    blurb: 'In rain a green tarp goes up as an A-frame between the two near red pines, over the log seat and the hammock. You sit under it, hood down, with the fire smouldering just outside the drip line.' },
  { id: 'newton-camp-night', name: 'Long break · night at camp', time: 'night', ...gameCard(NewtonCampScene, 'sleep'),
    blurb: 'The long break: asleep in the tent, the fire burned down low.' },
  { id: 'newton-task-canoe', name: 'Canoe fishing', time: 'golden', ...gameCard(NewtonCanoeScene, FAKE_GAME),
    blurb: 'Drifting the narrows with a line out. The far shore is close, jack pines lean off the granite shore on the left with the falls\' mist rising beyond, and camp is on the pine flat to the right under red-barked pines.' },
  { id: 'newton-task-cook', name: 'Cooking', time: 'dusk', ...gameCard(NewtonCookScene, FAKE_GAME),
    blurb: 'The pan of walleye and potatoes over the fire, from above, on the pine flat\'s floor: dry dirt and needles, damp hollows, sticks, stones and cones, and a red pine\'s trunk and roots in the corner.' },
  { id: 'newton-task-hammock', name: 'Hammock reading (Newton\'s own task)', time: 'day', ...gameCard(HammockScene, FAKE_GAME),
    blurb: 'In place of shore fishing at Newton: lie back in the hammock between two red pines and read, a page turning now and then. A chickadee works along a limb, a cone drops, the osprey circles.' },
  { id: 'newton-task-nap', name: 'Hammock reading · the break, a nap', time: 'day', ...gameCard(HammockScene, { ...FAKE_GAME, phase: 'short' }),
    blurb: 'The break is a nap in the hammock, book on your chest.' },
  { id: 'newton-task-hammock-rain', name: 'Hammock reading in rain', time: 'day', wx: 'rain', ...gameCard(HammockScene, FAKE_GAME),
    blurb: 'The tarp over the hammock in porch mode: the near side guyed out high and shallow so you can still see in, the far side staked low behind.' },
].map((c) => ({ stop: 1, lake: 'Newton Lake', ...c }));
CAMPS.splice(CAMPS.findIndex((c) => c.stop > 1), 0, ...NEWTON_CARDS);

// ---------- Pipestone Bay, as built in the game (app/js/pipestone.js) ----------
const PIPESTONE_CARDS = [
  { id: 'pipestone-camp', name: 'Camp (in the game)', time: 'dawn', ...gameCard(PipestoneCampScene, 'idle'),
    blurb: 'The ledge camp high over the open bay, with all four additions: the islands out in the bay with pelicans resting and now and then gliding past; lichen, moss, blueberry, juniper, a rain pool and the glacier\'s boulder on the rock; laundry on the line, life jackets drying, split wood and the coffee pot; and the big jack pine framing the right side.' },
  { id: 'pipestone-camp-rain', name: 'Camp in rain', time: 'day', wx: 'rain', ...gameCard(PipestoneCampScene, 'idle'),
    blurb: 'No tarp on the bare ledge: you sit it out in your rain gear, hood up, the fire down to wet embers. The laundry comes in.' },
  { id: 'pipestone-camp-night', name: 'Long break · night at camp', time: 'night', ...gameCard(PipestoneCampScene, 'sleep'),
    blurb: 'The long break: asleep in the tent, the fire burned down low.' },
  { id: 'pipestone-task-canoe', name: 'Canoe fishing', time: 'golden', ...gameCard(PipestoneCanoeScene, FAKE_GAME),
    blurb: 'Out on the open bay with a line out. On the left the wind-swept point, its pines bent away from the water and an eagle on the dead pine at the tip; the pelican island out in the middle; on the right the ledge camp on the mainland, thick woods climbing behind it and its jack pines leaning out over the face. Whitecaps, gulls, and spray off the boulder.' },
  { id: 'pipestone-task-cook', name: 'Cooking', time: 'dusk', ...gameCard(PipestoneCookScene, FAKE_GAME),
    blurb: 'The pan over the fire, from above, on the bare ledge: lichen in orange and green, moss in the cracks, a rain pool, blueberry and juniper, a few jack pine cones, and down the left side the edge of the ledge with the bay far below.' },
  { id: 'pipestone-task-rock', name: 'Reading on the rock (Pipestone\'s own task)', time: 'day', ...gameCard(RockReadingScene, FAKE_GAME),
    blurb: 'In place of shore fishing at Pipestone: walk down the shore from camp to the big boulder the glacier left at the water\'s edge, a jack pine leaning over it, and read. Out in the bay the pelican island; along the shore the ledge camp, small in its woods, smoke going up from the fire.' },
  { id: 'pipestone-task-rock-break', name: 'Reading on the rock · the break', time: 'golden', ...gameCard(RockReadingScene, { ...FAKE_GAME, phase: 'short' }),
    blurb: 'The break: the book face down on the rock beside you, arms round your knees, watching the bay. Now and then the pelicans glide past.' },
  { id: 'pipestone-task-rock-rain', name: 'Reading on the rock in rain', time: 'day', wx: 'rain', ...gameCard(RockReadingScene, FAKE_GAME),
    blurb: 'No shelter out on the rock: hood up and the book held in close.' },
  { id: 'pipestone-task-rock-night', name: 'Reading on the rock at night', time: 'night', ...gameCard(RockReadingScene, FAKE_GAME),
    blurb: 'At night a headlamp lights the page.' },
  { id: 'pipestone-task-cook-rain', name: 'Cooking in rain', time: 'day', wx: 'rain', ...gameCard(PipestoneCookScene, FAKE_GAME),
    blurb: 'Cooking in rain: the stove under the tarp, as at the other camps.' },
].map((c) => ({ stop: 2, lake: 'Pipestone Bay', ...c }));
CAMPS.splice(CAMPS.findIndex((c) => c.stop > 2), 0, ...PIPESTONE_CARDS);

// mirrored() in portage.js always flips; this version flips only when asked
const _mirrored = mirrored;
// eslint-disable-next-line no-global-assign
mirrored = function (ctx, cx, fn, flip = true) { if (flip) _mirrored(ctx, cx, fn); else fn(); };

// ---------- the page ----------
const grid = document.getElementById('grid'), cards = [];
for (const c of CAMPS) {
  const sec = document.createElement('section'), cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const h2 = document.createElement('h2'); h2.innerHTML = `${c.lake} <small>${c.name}</small>`;
  const p = document.createElement('p'); p.textContent = c.blurb;
  sec.append(cv, h2, p); grid.appendChild(sec);
  const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
  cards.push({ c, ctx, sec, cache: new Map() });
}
const timeSel = document.getElementById('time'), wxSel = document.getElementById('wx');

// ---------- the trip map: click a tent to see that stop's campsites ----------
const STOP_NAMES = ['Fall Lake', 'Newton Lake', 'Pipestone Bay', 'Jackfish Bay'];
const mapCv = document.getElementById('map'), stopName = document.getElementById('stopName'), stopNote = document.getElementById('stopNote'), showAll = document.getElementById('showAll');
let picked = null, hover = null;
function campAt(ev) {
  const b = mapCv.getBoundingClientRect(), mx = ((ev.clientX - b.left) / b.width) * TripMap.W, my = ((ev.clientY - b.top) / b.height) * TripMap.H;
  let best = null, bd = 9;
  TripMap.CAMPS.forEach(([x, y], i) => { const d = Math.hypot(mx - x, my - (y + 2)); if (d < bd) { bd = d; best = i; } });
  return best;
}
function pick(i) {
  picked = i === picked ? null : i;
  cards.forEach((card) => { card.sec.hidden = picked !== null && card.c.stop !== picked; });
  const n = cards.filter((c) => !c.sec.hidden).length;
  stopName.textContent = picked === null ? 'All stops' : STOP_NAMES[picked];
  stopNote.textContent = picked === null ? 'Click a tent on the map to see the campsites for that stop. Fall Lake, Newton Lake and Pipestone Bay show the camps already in the game. Click the same tent again, or the button, to see everything.'
    : picked === 0 ? 'The first camp, the one the game has now. Click another tent to compare.' : picked === 1 ? 'Newton Lake as it is in the game: its camp and its tasks. Click another tent to compare.' : picked === 2 ? 'Pipestone Bay as it is in the game, and the wind-swept point mockup that is now seen from the canoe. Click another tent to compare.' : `${n} campsite ideas for ${STOP_NAMES[picked]}. Click another tent to compare, or the same one again to see every stop.`;
  showAll.hidden = picked === null;
}
mapCv.addEventListener('mousemove', (ev) => { hover = campAt(ev); mapCv.classList.toggle('over', hover !== null); });
mapCv.addEventListener('mouseleave', () => { hover = null; mapCv.classList.remove('over'); });
mapCv.addEventListener('click', (ev) => { const i = campAt(ev); if (i !== null) pick(i); });
showAll.addEventListener('click', () => pick(picked));
let tSec = 0, last = performance.now();
function frame() {
  const now = performance.now(); tSec += Math.min(0.5, (now - last) / 1000); last = now;
  const sel = hover ?? picked;
  TripMap.render(mapCv, tSec, sel === null ? null : 'camp:' + sel);
  for (const card of cards) {
    if (card.sec.hidden) continue;
    const L = computeLight(TIME_PRESETS[timeSel.value === 'own' ? card.c.time : timeSel.value], card.c.wx || wxSel.value);
    let layers = card.cache.get(L.key);
    if (!layers) { layers = card.c.build(L); card.cache.set(L.key, layers); }
    card.c.draw(card.ctx, layers, L, tSec);
  }
  setTimeout(frame, 1000 / 12);
}
frame();
