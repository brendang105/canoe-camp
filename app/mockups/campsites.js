'use strict';
// Campsite mockups: six candidate camps for the trip's stops, built from the game's painters.
// Throwaway: nothing in the game loads this file.

// ---------- shared camp pieces ----------
// The camp's fire ring: back stones and fire bed into `b`, grate and front stones into `f`.
function fireRing(b, f, L, cx, cy, s, seed = 77) {
  const S = L.S, rf = rng(seed), stones = [];
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; stones.push({ x: cx + Math.cos(a) * 21 * s, y: cy + Math.sin(a) * 7.5 * s, w: (6 + rf() * 4) * s, h: (4 + rf() * 3) * s, soot: -Math.cos(a) }); }
  for (let i = 0; i < 7; i++) { const a = Math.PI + (i / 6) * Math.PI; stones.push({ x: cx + Math.cos(a) * 26 * s, y: cy - 2 + Math.sin(a) * 10 * s, w: (7 + rf() * 4) * s, h: (5 + rf() * 3) * s, soot: 0 }); }
  stones.sort((p, q) => p.y - q.y);
  ellipseFill(b, cx, cy + 2, 12 * s / 0.78, 3, S(P.ash), rf, 2);
  ellipseFill(b, cx, cy + 2, 8 * s / 0.78, 2, S('#3a3230'), rf, 2);
  line(b, cx - 7, cy + 3, cx + 4, cy, S('#3a2414'), 2);
  for (const st of stones) if (st.y < cy) stone(b, S, rf, st.x, st.y, st.w, st.h, 0, st.soot);
  grate(f, L, cx - 12 * s / 0.78, cy - 6, cx + 12 * s / 0.78, cy - 2, 2);
  for (const st of stones) if (st.y >= cy) stone(f, S, rf, st.x, st.y, st.w, st.h, 0, 0);
}
function campFire(ctx, L, t, cx, cy, s) {
  if (L.wx.rain) { wetEmbers(ctx, cx, cy + 2, t); return; }
  drawFire(ctx, cx, cy + 2, 13 * s / 0.78, 1, t, s);
}
function fireAfter(ctx, L, t, cx, cy, s) {
  if (L.wx.rain) { wetSmoke(ctx, L, cx, cy - 2, t); return; }
  smoke(ctx, L, cx, cy - 10, t, 1);
  fireGlow(ctx, cx, cy - 3, L, t, 0.85);
}
// sitting (on a log or rock whose top is at y + 19)
function sitter(ctx, L, x, y, t, o = {}) {
  const S = L.S, steamT = t % 3;
  drawPerson(ctx, S, x, y, {
    feet: o.feet || { near: [16, 27], far: [13, 27] },
    hands: o.hands || { near: [13, 14], far: [11, 16] },
    rain: L.wx.rain ? 'up' : null,
    front: o.book ? (c, X, Y) => { rect(c, X + 12, Y + 11, 5, 4, S('#7a2e24')); rect(c, X + 13, Y + 11, 3, 3, S('#ece2c8')); }
      : (c, X, Y) => { rect(c, X + 14, Y + 12, 2, 3, S('#3e6e8e')); px(c, X + 14, Y + 12, S('#9cc0d8')); if (steamT < 2) px(c, X + 15 + Math.round(Math.sin(t * 2)), Y + 10 - Math.floor(steamT * 2), 'rgba(235,235,235,0.5)'); },
  });
}
const loopX = (t, speed, x0, x1, off = 0) => x0 + ((((t * speed + off) % (x1 - x0)) + (x1 - x0)) % (x1 - x0));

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
function merganser(ctx, L, x, y, lead) {
  const S = (h) => L.S(h, 0.2);
  if (lead) { rect(ctx, x, y - 2, 6, 2, S('#8a8a8a')); rect(ctx, x + 5, y - 4, 2, 2, S('#a04a2a')); px(ctx, x + 4, y - 4, S('#a04a2a')); px(ctx, x + 7, y - 3, S('#c86a3a')); }
  else { rect(ctx, x, y - 1, 3, 1, S('#7a6a5a')); px(ctx, x + 2, y - 2, S('#8a5a3a')); }
  ctx.fillStyle = rgba(L.S('#dfe8ee'), 0.3); ctx.fillRect(x - (lead ? 4 : 2), y, lead ? 3 : 2, 1);
}
function flyer(ctx, col, x, y, t, span = 5, under) {
  const up = Math.floor(t * 3) % 3 === 0;
  x = Math.round(x); y = Math.round(y);
  ctx.fillStyle = col;
  for (let i = 1; i <= span; i++) { const dy = up ? -Math.round(i * 0.6) : (i < span * 0.5 ? -1 : 0); ctx.fillRect(x - i, y + dy, 1, 1); ctx.fillRect(x + i, y + dy, 1, 1); }
  ctx.fillRect(x, y, 1, 2);
  if (under) { ctx.fillStyle = under; ctx.fillRect(x, y, 1, 1); }
}
function perchedEagle(ctx, L, x, y) {
  const S = (h) => L.S(h, 0.3);
  rect(ctx, x, y, 3, 5, S('#3a2a20')); rect(ctx, x, y - 2, 3, 2, S('#f0ece0')); px(ctx, x + 3, y - 1, S('#d8a838')); px(ctx, x + 1, y + 5, S('#d8a838'));
}
function mink(ctx, L, x, y, t) {
  const S = (h) => L.S(h, 0.1), c = S('#3a2418'), hop = Math.round(Math.abs(Math.sin(t * 7)) * 2);
  rect(ctx, x, y - 2 - hop, 7, 2, c); rect(ctx, x + 6, y - 3 - hop, 2, 2, c); line(ctx, x - 4, y - 1 - hop, x, y - 2 - hop, c);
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

// Dry forest floor under pines: packed dirt and mud, a thick litter of rust-brown needles,
// stones, fallen sticks and cones, grass only in a few tufts. Returns topAt(x) like grassGround.
function needleFloor(ctx, S, r, pts) {
  const topAt = (x) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
      if (x >= x0 && x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    }
    return pts[pts.length - 1][1];
  };
  const dirt = S('#7a5a3c'), dirtD = S('#5e442e'), dirtL = S('#94704a'), mud = S('#4a3626'), mudL = S('#64503e');
  const ndl = [S('#a8743a'), S('#8a5a2e'), S('#c08a4a'), S('#6e4a2a')];
  const gr = S(P.granite), grD = S(P.graniteD), grL = S(P.graniteL);
  // the ground itself: dirt with darker mud where a slow noise dips
  const noise = (x, y) => Math.sin(x * 0.07 + y * 0.11) + Math.sin(x * 0.023 - y * 0.19 + 1.7) + Math.sin(x * 0.13 + 4);
  for (let x = 0; x < W; x++) {
    const ty = Math.round(topAt(x));
    for (let y = ty; y < H; y++) {
      const n = noise(x, y), q = r();
      px(ctx, x, y, n < -1.0 ? (q < 0.12 ? mudL : mud) : q < 0.3 ? dirtD : q > 0.93 ? dirtL : dirt);
    }
    rect(ctx, x, ty, 1, 2, r() < 0.5 ? gr : grD);              // the rocky lip where the point meets the water
    if (r() < 0.3) px(ctx, x, ty, grL);
  }
  // needle litter: short strokes in every direction, thicker toward the foreground
  const dirs = [[1, 0], [1, 1], [1, -1], [0, 1], [2, 1], [2, -1]];
  for (let i = 0; i < 3000; i++) {
    const x = r() * W, ty = topAt(x) + 3, y = ty + Math.pow(r(), 0.7) * (H - ty);
    const [dx, dy] = dirs[Math.floor(r() * dirs.length)], c = ndl[Math.floor(r() * ndl.length)];
    px(ctx, x, y, c); px(ctx, x + dx, y + dy, c);
    if (r() < 0.4) px(ctx, x + dx * 2, y + dy * 2, c);
  }
  // a few tufts of grass hanging on at the edges and along the lip
  for (let i = 0; i < 16; i++) { const x = r() < 0.6 ? (r() < 0.5 ? r() * 40 : 280 + r() * 40) : r() * W; tuft(ctx, S, r, x, topAt(x) + 4 + r() * 10, 3, 3); }
  // stones half sunk in the dirt
  for (let i = 0; i < 24; i++) { const x = r() * W, ty = topAt(x), big = r() < 0.25; stone(ctx, S, r, x, ty + 8 + r() * (H - ty - 8), big ? 7 + r() * 5 : 3 + r() * 4, big ? 4 + r() * 2 : 2 + r() * 2); }
  for (let i = 0; i < 8; i++) { const x = r() * W, ty = topAt(x); stone(ctx, S, r, x, ty + 1, 4 + r() * 7, 3 + r() * 2); }
  // fallen sticks, a few forked
  const bark = S('#4e3420'), barkL = S('#7e5a3a'), grey = S('#8a7a6a');
  for (let i = 0; i < 34; i++) {
    const x = r() * W, ty = topAt(x), y = ty + 6 + r() * (H - ty - 8), len = 4 + r() * 10, dy = (r() - 0.5) * len * 0.5;
    line(ctx, x, y, x + len, y + dy, r() < 0.25 ? grey : bark);
    line(ctx, x + 1, y - 1, x + len - 1, y + dy - 1, barkL);
    if (r() < 0.35) { const k = 0.4 + r() * 0.3; line(ctx, x + len * k, y + dy * k, x + len * k + 3, y + dy * k - 3, bark); }
  }
  // pine cones
  for (let i = 0; i < 12; i++) { const x = r() * W, ty = topAt(x), y = ty + 6 + r() * (H - ty - 8); rect(ctx, x, y, 3, 2, S('#6a4426')); px(ctx, x + 1, y, S('#9a6a3a')); px(ctx, x + 3, y + 1, S('#4a2e1a')); }
  return topAt;
}

const CAMP_TARP = { R0: [176, 98], R1: [230, 99], F0: [168, 118], F1: [238, 120], K0: [180, 138], K1: [226, 139], sag: 3, dripY: 160 };

// ---------- the six camps ----------
const CAMPS = [
  {
    id: 'fall-island', stop: 0, lake: 'Fall Lake', name: 'The island camp (in the game now)', time: 'golden',
    blurb: 'The camp the game has today, for comparison: the red pine island on Fall Lake, tent, fire ring and log seat.',
    build: (L) => CampScene.build(L),
    draw: (ctx, layers, L, t) => CampScene.draw(ctx, layers, L, t, {}, 1 / 12),
  },
  {
    id: 'newton-ledge', stop: 1, lake: 'Newton Lake', name: 'A · Ledge camp above the narrows', time: 'dawn',
    blurb: 'Tent on a granite shelf high above a narrow lake; the far shore is close, a wall of spruce and birch. Downstream, mist hangs over the trees where Newton Falls is. Jack pines lean out over the current, and a merganser leads her ducklings past.',
    water: [94, 180],
    build(L) {
      const S = L.S, HZ = 93, base = makeLayer(), back = makeLayer(), front = makeLayer(), r = rng(11);
      drawSky(base.x, L, HZ + 1); drawCelestial(base.x, L); drawClouds(base.x, L, 4, 34, 11);
      ridge(base.x, L, 21, HZ, 40, 54, 0.9); mistBand(base.x, L, 42, 40, 0.3);
      mixedForest(base.x, L, rng(31), -4, 330, HZ + 2, 30, 56, 0.5);
      forestBand(base.x, L, rng(32), 0, 330, HZ + 2, 26, 50, 0.44, 0);
      for (let i = 0; i < 8; i++) birchTree(base.x, S, r, { x: 20 + r() * 280, base: HZ + 2, h: 26 + r() * 12, depth: 0.42 });
      mistBand(base.x, L, HZ - 14, 16, 0.32);
      drawWater(base.x, L, HZ + 2, 7);
      reflect(base.x, base.c, HZ + 2, L, 0.5);
      mistBand(base.x, L, HZ, 12, 0.3);
      const b = back.x;
      const top = (x) => 126 + Math.sin(x * 0.05) * 2 + Math.max(0, x - 196) * 0.5;
      granite(b, S, r, 0, 238, top, H, { slope: 0.15 });
      for (let x = 226; x < 238; x++) for (let y = Math.round(top(x)); y < H; y++) if (r() < 0.6) px(b, x, y, S('#3a363e'));   // the face dropping to the water
      pineTree(b, S, r, { x: 222, base: Math.round(top(222)) + 1, h: 92, tw: 2, lean: 0.45, spread: 1.2, low: 0.5, clumps: 9 });
      pineTree(b, S, r, { x: 200, base: Math.round(top(200)) + 1, h: 64, tw: 2, lean: 0.25, spread: 1, low: 0.5, clumps: 7 });
      spruceTree(b, S, r, { x: 4, base: 130, h: 70, w: 13, phase: 1 });
      bush(b, S, r, 30, 130, 20, 7); tuft(b, S, r, 112, 132, 4, 4); tuft(b, S, r, 188, 134, 3, 3);
      drawTent(b, S, 12, 162, 80, 40);
      duluthPack(b, S, 96, 164);
      fireRing(b, front.x, L, 156, 160, 0.7);
      stone(b, S, r, 126, 158, 16, 7);
      groundCanoe(b, S, 186, 176, 64);
      frameFoliage(front.x, L, rng(5), true, false);
      return Object.assign({ base, back, front }, buildOverlays(L));
    },
    draw(ctx, layers, L, t) {
      ctx.drawImage(layers.base.c, 0, 0);
      waterFX(ctx, L, t, 94, 180);
      // mist over the falls, downstream to the right
      const mc = mixRGB(L.atmos, [255, 255, 255], L.night ? 0.1 : 0.55).map(Math.round);
      for (let i = 0; i < 6; i++) { const ph = ((t * 0.05 + i / 6) % 1), x = 292 + Math.sin(i * 2 + t * 0.2) * 8, y = 92 - ph * 40, rr = 10 + ph * 14; const g = ctx.createRadialGradient(x, y, 0, x, y, rr); g.addColorStop(0, `rgba(${mc},${(0.16 * Math.sin(Math.PI * ph)).toFixed(3)})`); g.addColorStop(1, `rgba(${mc},0)`); ctx.fillStyle = g; ctx.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
      const mx = 330 - loopX(t, 4, 0, 140);
      merganser(ctx, L, mx, 160, true); for (let k = 1; k <= 4; k++) merganser(ctx, L, mx + 6 + k * 5, 160 + (k % 2), false);
      ctx.drawImage(layers.back.c, 0, 0);
      campFire(ctx, L, t, 156, 160, 0.7);
      sitter(ctx, L, 118, 133, t);
      ctx.drawImage(layers.front.c, 0, 0);
      fireAfter(ctx, L, t, 156, 160, 0.7);
      finishScene(ctx, layers, L, t, this.water);
    },
  },
  {
    id: 'newton-pines', stop: 1, lake: 'Newton Lake', name: 'B · Pine flat on a point', time: 'day',
    blurb: 'A soft floor of needles under big red pines, sun coming through in patches. A hammock is slung between two trunks. Out on the tip of the point, an osprey nest sits on a dead pine and the osprey circles over the narrows.',
    water: [105, 140],
    build(L) {
      setRim(L);
      const S = L.S, HZ = 104, base = makeLayer(), back = makeLayer(), front = makeLayer(), r = rng(12);
      drawSky(base.x, L, HZ + 1); drawCelestial(base.x, L); drawClouds(base.x, L, 4, 60, 13);
      ridge(base.x, L, 5, HZ, 72, 88, 0.88); mistBand(base.x, L, 76, HZ - 76, 0.28);
      mixedForest(base.x, L, rng(41), -4, 330, HZ + 1, 6, 16, 0.68);
      drawWater(base.x, L, HZ + 2, 9);
      reflect(base.x, base.c, HZ + 2, L, 0.45);
      const b = back.x;
      const o = this.opts || {}, groundPts = [[0, 128], [90, 131], [170, 134], [250, 132], [300, 126], [320, 122]];
      let topAt;
      if (o.dirt) topAt = needleFloor(b, S, r, groundPts);
      else {
        topAt = grassGround(b, S, r, groundPts);
        for (let i = 0; i < 2600; i++) { const x = r() * W, y = topAt(x) + 2 + r() * (H - topAt(x)); px(b, x, y, S(r() < 0.55 ? P.needles : r() < 0.6 ? P.dirtD : P.dirt)); }
      }
      if (o.morePines) {
        // two more trunks behind the camp: one thin and young, one old with a broken top limb
        redPineTrunk(b, L, rng(301), { x: 30, w: 9, base: Math.round(topAt(30)) + 18, dark: 0.14, limbs: [[14, 1, 24], [38, -1, 12], [62, 1, 9]] });
        redPineTrunk(b, L, rng(302), { x: 112, w: 6, base: Math.round(topAt(112)) + 18, dark: 0.2, limbs: [[26, -1, 16], [44, 1, 20], [70, -1, 7]] });
      }
      snag(b, S, r, { x: 292, base: 127, h: 74, lean: 0.06, tw: 2, branches: 6 });
      ellipseFill(b, 297, 54, 7, 3, S('#4a3626'), r, 1.5); for (let i = 0; i < 14; i++) line(b, 290 + r() * 14, 52 + r() * 4, 291 + r() * 14, 55 + r() * 3, S(r() < 0.5 ? '#6a5240' : '#2e2218'));   // the nest
      spruceTree(b, S, r, { x: 262, base: 130, h: 40, w: 9, phase: 1 });
      for (const x of o.dirt ? [140] : [20, 140, 200]) bush(b, S, r, x, topAt(x) + 3, 18, 7);
      // with more pines, each trunk gets its own set of limbs: long and short, both sides, at different heights
      const limbSets = o.morePines ? { 64: [[8, 1, 26], [30, -1, 14], [52, 1, 8]], 160: [[18, -1, 22], [22, 1, 16], [46, 1, 10], [66, -1, 6]], 232: [[12, 1, 12], [34, -1, 24]] } : {};
      for (const [x, w] of [[64, 10], [160, 13], [232, 8]]) redPineTrunk(b, L, rng(x), { x, w, base: Math.round(topAt(x)) + 18, dark: 0.1, limbs: limbSets[x] || [[20 + (x % 17), 1, 18]] });
      // in rain, a tarp on a ridgeline between the two near pines, over the log seat and the hammock
      if (o.tarp && L.wx.rain) drawTarp(b, S, CAMP_TARP);
      // hammock between the two near trunks
      const hc = S('#c0602e'), hcD = S('#8a3e1e'), rope = S('#c9c0a8');
      line(b, 173, 124, 182, 132, rope); line(b, 232, 124, 224, 132, rope);
      for (let x = 182; x <= 224; x++) { const u = (x - 182) / 42, y = Math.round(132 + Math.sin(Math.PI * u) * 9); px(b, x, y, hcD); px(b, x, y - 1, hc); px(b, x, y - 2, u > 0.15 && u < 0.85 ? hc : hcD); }
      drawTent(b, S, 74, 168, 74, 38);
      fireRing(b, front.x, L, 236, 162, 0.7);
      logSeat(b, S, 196, 156, 26, { tilt: 0.03, face: 'right' });
      if (o.canoe) {
        // a low juniper mat behind, spreading along the ground
        const jD = S('#2a4440'), jM = S('#46655e'), jL = S('#7a968c'), berry = S('#9aaccc');
        for (let i = 0; i < 8; i++) { const x = 286 + i * 5 + r() * 3, y = 139 + r() * 3; clump(b, r, x, y, 5 + r() * 3, 2 + r(), jD, jM, jL, true); }
        for (let i = 0; i < 8; i++) px(b, 284 + r() * 36, 136 + r() * 6, berry);
        // the canoe, overturned on two short logs, coming in from the right edge
        const gy = 158;
        for (const lx of [280, 308]) { rect(b, lx - 4, gy, 9, 4, S(P.trunk)); rect(b, lx - 4, gy, 9, 1, S(P.trunkL)); rect(b, lx - 4, gy + 4, 9, 1, S(P.trunkD)); rect(b, lx + 4, gy, 2, 4, S('#c49a6a')); }
        carriedCanoe(b, S, 314, gy, 104, 0);
        // two paddles leaning on the hull, blades down in the needles
        for (const [px0, lean] of [[292, -4], [298, -6]]) {
          line(b, px0, 166, px0 + lean, 145, S('#b8874e'));
          rect(b, px0 - 1, 160, 3, 7, S('#a0743e')); px(b, px0 - 1, 160, S('#c8a060'));
          rect(b, px0 + lean - 1, 144, 3, 1, S('#8a6038'));
        }
      }
      redPineTrunk(front.x, L, rng(56), { x: -6, w: 16, base: 184, dark: 0.35, limbs: o.morePines ? [[10, 1, 34], [56, 1, 18]] : [[56, 1, 22]] });
      if (!o.canoe) foregroundPlants(front.x, L, rng(88), 280, 326, { leaves: 14, cattails: 0, rise: 12 });
      return Object.assign({ base, back, front }, buildOverlays(L));
    },
    draw(ctx, layers, L, t) {
      ctx.drawImage(layers.base.c, 0, 0);
      waterFX(ctx, L, t, 105, 140);
      const a = t * 0.35;
      if (!L.night) flyer(ctx, L.S('#3a3430'), 250 + Math.cos(a) * 46, 34 + Math.sin(a) * 12, t, 6, L.S('#ece8e0'));
      if ((this.opts || {}).foodHang) {
        // the food pack hung high between the pine and the dead pine, swaying a little in the breeze
        const S = L.S, rope = S('#d8d0b8'), ropeD = S('#a89e86'), sway = Math.round(Math.sin(t * 0.8) * 1.2);
        const ax = 240, ay = 46, bx = 292, by = 64, mx = 266, my = 63;
        for (let x = ax; x <= bx; x++) {                                   // the line, sagging where the pack pulls it down
          const y = x <= mx ? ay + (my - ay) * Math.pow((x - ax) / (mx - ax), 0.8) : my + (by - my) * ((x - mx) / (bx - mx));
          px(ctx, x, Math.round(y), rope);
        }
        line(ctx, 240, 46, 240, 122, ropeD);                                // tied off down the trunk
        const px0 = mx + sway, py0 = my + 6;
        line(ctx, mx, my, px0, py0, rope);
        const c = S('#5a6a3e'), cD = S('#3e4a2a'), cL = S('#7a8a56'), st = S('#4a2e1a');
        rect(ctx, px0 - 5, py0, 11, 14, c); rect(ctx, px0 - 5, py0, 11, 1, cL); rect(ctx, px0 + 5, py0, 1, 14, cD); rect(ctx, px0 - 5, py0 + 13, 11, 1, cD);
        rect(ctx, px0 - 4, py0 - 1, 9, 3, cD); px(ctx, px0, py0 - 2, rope);   // rolled top
        rect(ctx, px0 - 2, py0 + 2, 1, 10, st); rect(ctx, px0 + 2, py0 + 2, 1, 10, st);
      }
      ctx.drawImage(layers.back.c, 0, 0);
      // sun flecks drifting on the needles
      if (L.sun.vis) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const c = L.sun.col.map(Math.round); for (let i = 0; i < 9; i++) { const x = (i * 41 + Math.sin(t * 0.3 + i) * 4) % W, y = 140 + (i * 13) % 34; ellipseFill(ctx, x, y, 4 + (i % 3), 1.5, `rgba(${c},0.1)`); } ctx.restore(); }
      campFire(ctx, L, t, 236, 162, 0.7);
      sitter(ctx, L, 200, 137, t);
      ctx.drawImage(layers.front.c, 0, 0);
      fireAfter(ctx, L, t, 236, 162, 0.7);
      if ((this.opts || {}).tarp && L.wx.rain) tarpDrips(ctx, L, t, CAMP_TARP);
      finishScene(ctx, layers, L, t, this.water);
    },
  },
  {
    id: 'pipestone-point', stop: 2, lake: 'Pipestone Bay', name: 'A · Wind-swept point', time: 'golden',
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
      // whitecaps out on the bay: they build, break and fade
      const cap = rgba(L.S('#f0f4f6'), 0.85);
      for (let i = 0; i < 26; i++) {
        const ph = (t * 0.25 + hashF(i) ) % 1, y = 104 + Math.floor(hashF(i * 3.7) * 70), x = 150 + hashF(i * 1.9) * 180 - (y - 104) * 0.5 + ph * 6;
        if (ph > 0.55) continue;
        ctx.fillStyle = cap; ctx.fillRect(Math.round(x), y, 1 + Math.round(Math.sin(Math.PI * ph / 0.55) * (2 + (y - 104) / 18)), 1);
      }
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
    id: 'pipestone-cove', stop: 2, lake: 'Pipestone Bay', name: 'B · Sheltered cove with a sand landing', time: 'day',
    blurb: 'A crescent of sand where the canoe is pulled up, the tent tucked back in the cedars, calm water in the cove. A big boulder at the waterline is the reading rock. A loon swims by with a chick on her back, and a mink runs along the shore rocks.',
    water: [97, 160],
    build(L) {
      setRim(L);
      const S = L.S, HZ = 96, base = makeLayer(), back = makeLayer(), front = makeLayer(), r = rng(14);
      drawSky(base.x, L, HZ + 1); drawCelestial(base.x, L); drawClouds(base.x, L, 4, 60, 19);
      ridge(base.x, L, 6, HZ, 70, 84, 0.88); mistBand(base.x, L, 72, HZ - 72, 0.28);
      mixedForest(base.x, L, rng(61), -4, 330, HZ + 1, 8, 20, 0.62);
      drawWater(base.x, L, HZ + 2, 17);
      reflect(base.x, base.c, HZ + 2, L, 0.45);
      const b = back.x;
      // the cove's arms: wooded banks on both sides, closing in
      const lt = (x) => 98 + x * 0.42 + Math.sin(x * 0.2) * 1.5, rt = (x) => 150 - (x - 214) * 0.44 + Math.sin(x * 0.17) * 1.5;
      for (let x = 0; x < 112; x++) { const y = Math.round(lt(x)); rect(b, x, y, 1, H - y, S('#2e4a2c')); px(b, x, y, S(P.moss)); if (x > 92) px(b, x, y + 1, S(P.graniteD)); }
      for (let x = 214; x < W; x++) { const y = Math.round(rt(x)); rect(b, x, y, 1, H - y, S('#2e4a2c')); px(b, x, y, S(P.moss)); }
      for (const [x, h, ln] of [[6, 60, 0.05], [30, 52, 0.1], [56, 40, 0.3], [84, 30, 0.45]]) cedarTree(b, S, r, { x, base: Math.round(lt(x)) + 1, h, lean: ln });
      for (const [x, h, ln] of [[300, 64, -0.05], [276, 48, -0.2], [250, 38, -0.4]]) cedarTree(b, S, r, { x, base: Math.round(rt(x)) + 1, h, lean: ln });
      spruceTree(b, S, r, { x: 316, base: 106, h: 70, w: 12, phase: 1 });
      for (let i = 0; i < 8; i++) stone(b, S, r, 214 + r() * 40, rt(214) + 4 + r() * 16, 8 + r() * 8, 4 + r() * 3);
      drawTent(b, S, 10, 138, 56, 28);
      // sand crescent
      const sand = (x) => 158 + 12 * Math.pow((x - 160) / 160, 2) - 10;
      for (let x = 0; x < W; x++) { const y0 = Math.round(sand(x)); for (let y = y0; y < H; y++) { const q = r(); px(b, x, y, S(y < y0 + 2 ? '#a8946c' : q < 0.2 ? '#c4ae82' : q < 0.25 ? '#b09a70' : '#d8c49a')); } }
      for (let i = 0; i < 14; i++) stone(b, S, r, r() * W, sand(0) + 14 + r() * 20, 3 + r() * 4, 2 + r() * 2);
      // the erratic
      stone(b, S, r, 238, 152, 46, 30);
      ellipseFill(b, 232, 142, 14, 3, S(P.stoneL), r, 1.5); ellipseFill(b, 248, 146, 5, 2, S(P.lichen), r, 1);
      drawCanoePal(b, S, 110, 168, 72, CANOE_GREEN);
      duluthPack(b, S, 196, 168);
      fireRing(b, front.x, L, 62, 166, 0.6);
      // a cedar bough hanging into the top of the frame
      const dk = (h, k = 0.55) => mixHex(S(h), '#0a0d12', k), f = front.x;
      line(f, 330, 2, 250, 12, dk(P.trunkD), 2);
      for (let x = 254; x < 330; x += 2) { const y = 2 + (330 - x) * 0.13, dl = 4 + r() * 8; line(f, x, y, x - 2, y + dl, dk(r() < 0.5 ? '#263d2a' : '#41663a')); px(f, x - 2, y + dl, dk('#6f9448', 0.45)); }
      return Object.assign({ base, back, front }, buildOverlays(L));
    },
    draw(ctx, layers, L, t) {
      ctx.drawImage(layers.base.c, 0, 0);
      waterFX(ctx, L, t, 97, 150);
      const lx = loopX(t, 2.5, 90, 230);
      drawLoon(ctx, L.S, lx, 128, 1); rect(ctx, Math.round(lx) + 4, 124, 3, 1, L.S('#4a4440'));
      ctx.drawImage(layers.back.c, 0, 0);
      // little waves running up the sand
      const foam = rgba(L.S('#eef4f6'), 0.6), ph = (t * 0.3) % 1;
      ctx.fillStyle = foam;
      for (let x = 0; x < W; x += 2) { const y0 = 158 + 12 * Math.pow((x - 160) / 160, 2) - 10; if (hashF(x * 0.37 + Math.floor(t * 0.3)) < 0.6) ctx.fillRect(x, Math.round(y0 - 1 + Math.sin(ph * Math.PI) * 1.5), 2, 1); }
      const mt = t % 26; if (mt < 9) mink(ctx, L, 214 + mt * 11, 126 + mt * 1.6, t);
      campFire(ctx, L, t, 62, 166, 0.6);
      sitter(ctx, L, 230, 118, t, { book: true, hands: { near: [13, 13], far: [12, 14] } });
      ctx.drawImage(layers.front.c, 0, 0);
      fireAfter(ctx, L, t, 62, 166, 0.6);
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
      drawSky(base.x, L, HZ + 1); drawCelestial(base.x, L); drawClouds(base.x, L, 4, 62, 21);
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

// Newton pine flat tests: the same camp with a dry dirt-and-needle floor, then with more pines too
{
  const i = CAMPS.findIndex((c) => c.id === 'newton-pines'), pf = CAMPS[i];
  CAMPS.splice(i + 1, 0,
    { ...pf, id: 'newton-pines-dirt', name: 'B2 · Dirt and needle floor', opts: { dirt: true },
      blurb: 'The same pine flat with a dry floor: packed dirt and patches of mud under a thick litter of rust-brown needles, stones half sunk in the ground, fallen sticks and cones. Grass only hangs on in a few tufts at the edges.' },
    { ...pf, id: 'newton-pines-more', name: 'B3 · Dirt floor and more pines', opts: { dirt: true, morePines: true },
      blurb: 'The dirt floor again, with two more tall red pines (a thin young one and an older one), and every trunk carrying its own limbs: long and short, on both sides, at different heights, so the canopy closes in overhead.' },
    { ...pf, id: 'newton-pines-canoe', name: 'B3 + the canoe', opts: { dirt: true, morePines: true, canoe: true },
      blurb: 'B3 with the green canoe overturned on two short logs, its bow coming in from the right edge, two paddles leaning on the hull and a low juniper mat behind.' },
    { ...pf, id: 'newton-pines-hang', name: 'B3 + a food hang', opts: { dirt: true, morePines: true, foodHang: true },
      blurb: 'B3 with the food pack hung high on a rope between the right-hand pine and the dead pine, tied off down the trunk and swaying a little in the breeze.' },
    { ...pf, id: 'newton-pines-full', name: 'B3 + canoe + food hang', opts: { dirt: true, morePines: true, canoe: true, foodHang: true, tarp: true },
      blurb: 'Both together: the overturned canoe, paddles and juniper fill the ground on the right, and the food pack hangs high between the pine and the dead pine above them.' });
}

// ---------- Newton Lake task scenes ----------
// The game's own fishing and cooking animation, with Newton backdrops in place of Fall Lake's.
if (typeof DUR === 'undefined') window.DUR = { focus: 25 * 60, short: 5 * 60, long: 15 * 60 };
const FAKE_GAME = { phase: 'focus', running: true, paused: false, remain: 25 * 60 * 0.55, catch: 'walleye', dish: 'walleye' };

// Canoe fishing on the Newton narrows: the close far shore, a granite shore with jack pines on the left
// (mist rising beyond it where Newton Falls is), and the pine-flat camp on the point to the right.
const NewtonCanoe = { ...CanoeScene, st: newCastState(196, 130), angler: { x: 51, y: 129 }, loons: null };
function newtonCanoeBuild(L) {
  const fall = CanoeScene.build(L);                       // only its overlays are kept
  setRim(L);
  const S = L.S, HZ = 92, base = makeLayer(), front = makeLayer();
  drawSky(base.x, L, HZ + 1); drawCelestial(base.x, L); drawClouds(base.x, L, 4, 52, 29);
  ridge(base.x, L, 61, HZ, 58, 72, 0.9); mistBand(base.x, L, 62, HZ - 62, 0.28);
  // the far shore is close here: a tall wall of spruce, pine and birch
  mixedForest(base.x, L, rng(62), -4, 330, HZ + 1, 12, 26, 0.6);
  const rb = rng(63);
  for (let i = 0; i < 9; i++) birchTree(base.x, S, rb, { x: 10 + rb() * 300, base: HZ + 1, h: 18 + rb() * 10, depth: 0.58 });
  mistBand(base.x, L, HZ - 8, 9, 0.28);
  drawWater(base.x, L, HZ + 1, 19);

  // left: granite shore with jack pines leaning out, and the falls' mist rising behind it
  const ls = makeLayer(), rl = rng(64), dL = 0.44, SL = (h) => S(h, dL);
  const mc = mixRGB(L.atmos, [255, 255, 255], L.night ? 0.12 : 0.6).map(Math.round);
  for (let i = 0; i < 7; i++) { const x = 6 + i * 6, y = 70 - i * 4, rr = 12 + i * 3, g = ls.x.createRadialGradient(x, y, 0, x, y, rr); g.addColorStop(0, `rgba(${mc},0.18)`); g.addColorStop(1, `rgba(${mc},0)`); ls.x.fillStyle = g; ls.x.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  for (let x = -4; x < 116; x++) {
    const top = ISLE_WL - (x > 96 ? Math.max(0, Math.round(4 - (x - 96) / 5)) : 4 + Math.round(Math.sin(x * 0.15) * 1.5 + rl()));
    rect(ls.x, x, top, 1, ISLE_WL - top + 1, SL(rl() < 0.3 ? P.graniteL : rl() < 0.6 ? P.granite : P.graniteD));
  }
  mixedForest(ls.x, L, rl, -4, 90, ISLE_WL - 3, 12, 28, dL, 20);
  for (const [x, h, lean] of [[64, 52, 0.35], [84, 40, 0.5], [30, 60, 0.15]]) pineTree(ls.x, S, rl, { x, base: ISLE_WL - 3, h, tw: 2, depth: dL, lean, spread: 1.1, low: 0.5, clumps: 7, fluff: 1.7 });
  reflect(base.x, ls.c, ISLE_WL + 1, L);
  base.x.drawImage(ls.c, 0, 0);

  // right: the pine flat on the point, with camp under tall red pines
  const pt = makeLayer(), rp = rng(65), dP = 0.26, SP = (h) => S(h, dP);
  for (let x = 176; x < W; x++) {
    const k = Math.min(1, (x - 176) / 18), gt = Math.round(POINT_WL - 1 - k * 4 - Math.sin(x * 0.2) * 0.7);
    rect(pt.x, x, gt, 1, POINT_WL - gt + 1, SP(rp() < 0.4 ? '#7a5a3c' : rp() < 0.5 ? '#a8743a' : '#5e442e'));   // needle and dirt bank
    px(pt.x, x, POINT_WL, SP(P.graniteD)); if (rp() < 0.4) px(pt.x, x, POINT_WL - 1, SP(P.granite));
  }
  snag(pt.x, S, rp, { x: 186, base: POINT_WL - 3, h: 52, lean: -0.06, tw: 1, depth: dP, branches: 5 });
  ellipseFill(pt.x, 188, POINT_WL - 54, 4, 2, SP('#4a3626'), rp, 1);            // the osprey nest
  spruceTree(pt.x, S, rp, { x: 300, base: 108, h: 40, w: 8, depth: dP, phase: 1 });
  for (const [x, h] of [[206, 128], [232, 140], [262, 134], [288, 146], [314, 130]]) pineTree(pt.x, S, rp, { x, base: 109, h, tw: 3, low: 0.62, clumps: 9, spread: 1.3, fluff: 1.9, depth: dP });
  drawTent(pt.x, SP, 214, 109, 22, 11);
  for (let x = 266; x <= 286; x++) px(pt.x, x, Math.round(100 + Math.sin(Math.PI * (x - 266) / 20) * 4), SP('#c0602e'));   // the hammock
  rect(pt.x, 274, 80, 3, 4, SP('#5a6a3e')); line(pt.x, 264, 76, 288, 82, SP('#d8d0b8'));                                 // the food hang
  carriedCanoe(pt.x, (h) => S(h, dP), 300, POINT_WL - 2, 22, 0);                                                            // the canoe, overturned
  for (let i = 0; i < 7; i++) px(pt.x, CAMP_FIRE[0] - 3 + i, CAMP_FIRE[1] - (i === 0 || i === 6 ? 0 : 1), SP(P.stone));
  for (let i = 0; i < 12; i++) stone(pt.x, SP, rp, 178 + rp() * 140, POINT_WL - rp() * 2, 3 + rp() * 5, 2 + rp() * 2);
  reflect(base.x, pt.c, POINT_WL + 1, L, 0.5);
  base.x.drawImage(pt.c, 0, 0);
  mistBand(base.x, L, POINT_WL + 2, 30, 0.1);

  // front: a red pine bough over the top left, a granite slab running into the water bottom left,
  // a few lily pads and a rock just under the surface
  const f = front.x, rf = rng(66), dk = (h, k = 0.55) => mixHex(S(h), '#0a0d12', k);
  line(f, -6, 4, 84, 16, dk(P.trunkD), 3);
  for (let k = 0; k < 9; k++) { const cx = 2 + k * 9.5, cy = 6 + k * 1.3 + (k % 2) * 3; clump(f, rf, cx, cy, 8 - k * 0.4, 3.4, dk(P.pineD, 0.6), dk(P.pine), dk(P.pineL, 0.45)); }
  granite(f, S, rf, -2, 60, (x) => 150 + x * 0.42 + Math.sin(x * 0.2), H, { slope: 0.4 });
  tuft(f, S, rf, 8, 152, 4, 4); tuft(f, S, rf, 26, 159, 3, 3); bush(f, S, rf, 4, 156, 14, 5);
  for (const [x, y, rad, fl] of [[188, 170, 6, 0], [206, 177, 7, 1], [228, 168, 5, 0], [246, 176, 6, 0]]) lilyPad(f, S, rf, x, y, rad, fl);
  ellipseFill(f, 288, 173, 14, 3, rgba(S('#5a5466'), 0.55), rf, 2);
  for (let i = 0; i < 10; i++) px(f, 276 + rf() * 24, 170 + rf() * 4, 'rgba(220,230,240,0.35)');
  return { ...fall, base, front };
}

// Cooking at Newton: the same fire ring from above, on the pine flat's dirt-and-needle floor,
// with a red pine's trunk and roots in the bottom-left corner.
function newtonCkGround(ctx, L, r, ring) {
  const S = L.S, img = ctx.createImageData(W, H), D = img.data;
  const d = ['#5e442e', '#7a5a3c', '#6a4e36', '#94704a'].map((h) => hex2rgb(S(h))), mud = hex2rgb(S('#46342a')), ash = hex2rgb(S('#4a4440'));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const n = ckNoise(x, y), j = r();
    let c = mixRGB(d[1], j < 0.35 ? d[0] : j < 0.75 ? d[2] : d[3], 0.25 + j * 0.5);
    if (n < -0.35) c = mixRGB(mud, d[0], j * 0.4);                                        // damp, darker hollows
    const e = ((x - ring[0]) / 100) ** 2 + ((y - ring[1]) / 88) ** 2;
    if (e < 1) c = mixRGB(c, j < 0.5 ? d[0] : ash, (1 - e) * 0.5);
    const i = (y * W + x) * 4; D[i] = c[0]; D[i + 1] = c[1]; D[i + 2] = c[2]; D[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  // a red pine trunk seen from above, roots running out across the dirt
  const tc = [24, 170], bark = S('#7e4c3a'), barkD = S('#4a2c24'), barkL = S('#a5654a');
  for (let k = 0; k < 7; k++) {
    let a = -1.6 + k * 0.42 + (r() - 0.5) * 0.3, x = tc[0], y = tc[1], w = 5;
    for (let i = 0; i < 40 + r() * 40; i++) {
      x += Math.cos(a) * 1.2; y += Math.sin(a) * 1.2; a += (r() - 0.5) * 0.25;
      if (i > 14 && i % 6 === 0) w = Math.max(1, w - 1);
      ellipseFill(ctx, x + 1, y + 1, w / 2, w / 2, 'rgba(0,0,0,0.25)'); ellipseFill(ctx, x, y, w / 2, w / 2, i % 4 ? bark : barkD);
      if (w > 2 && i % 3 === 0) px(ctx, x - 1, y - 1, barkL);
    }
  }
  ellipseFill(ctx, tc[0] + 3, tc[1] + 3, 22, 22, 'rgba(0,0,0,0.3)');
  ellipseFill(ctx, tc[0], tc[1], 22, 22, barkD);
  for (let i = 0; i < 260; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * 20; px(ctx, tc[0] + Math.cos(a) * q, tc[1] + Math.sin(a) * q, r() < 0.45 ? bark : r() < 0.6 ? barkL : barkD); }
  // dry needles in pairs, thick everywhere
  const nc = ['#8a5530', '#a0703c', '#6e4426', '#b88a50', '#c08a4a'];
  for (let i = 0; i < 1700; i++) {
    const x = r() * W, y = r() * H, a = r() * 6.28, l = 6 + r() * 7;
    line(ctx, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, S(nc[Math.floor(r() * nc.length)]));
    if (r() < 0.4) line(ctx, x, y, x + Math.cos(a + 0.12) * l, y + Math.sin(a + 0.12) * l, S(nc[Math.floor(r() * nc.length)]));
  }
  // sticks, stones and cones
  for (let i = 0; i < 14; i++) {
    const x = r() * W, y = r() * H, a = r() * 6.28, l = 12 + r() * 22;
    line(ctx, x + 1, y + 1, x + Math.cos(a) * l + 1, y + Math.sin(a) * l + 1, 'rgba(0,0,0,0.25)', 2);
    line(ctx, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, S(r() < 0.6 ? '#5a3e28' : '#8a7a6a'), 2);
    if (r() < 0.4) { const b = 0.4 + r() * 0.3, a2 = a + (r() < 0.5 ? 0.6 : -0.6); line(ctx, x + Math.cos(a) * l * b, y + Math.sin(a) * l * b, x + Math.cos(a) * l * b + Math.cos(a2) * 7, y + Math.sin(a) * l * b + Math.sin(a2) * 7, S('#5a3e28')); }
  }
  for (let i = 0; i < 16; i++) { const x = r() * W, y = r() * H, w = 3 + r() * 6; ellipseFill(ctx, x + 2, y + 2, w, w * 0.75, 'rgba(0,0,0,0.3)'); ellipseFill(ctx, x, y, w, w * 0.75, S(P.stone)); ellipseFill(ctx, x - 1, y - 1, w * 0.6, w * 0.4, S(P.stoneL)); }
  for (let i = 0; i < 9; i++) {
    const x = r() * W, y = r() * H;
    ellipseFill(ctx, x + 2, y + 2, 4, 6, 'rgba(0,0,0,0.25)'); ellipseFill(ctx, x, y, 4, 6, S('#6a4224'));
    for (let k = -4; k <= 4; k += 2) { px(ctx, x - 2, y + k, S('#9a6a3a')); px(ctx, x + 1, y + k + 1, S('#9a6a3a')); }
  }
  // a little juniper at the far edge
  for (let i = 0; i < 16; i++) { const x = 300 + (r() - 0.5) * 40, y = 174 + (r() - 0.5) * 20; ellipseFill(ctx, x + 2, y + 2, 3, 2.2, 'rgba(0,0,0,0.3)'); ellipseFill(ctx, x, y, 3, 2.2, S(r() < 0.4 ? '#2a4440' : '#46655e')); px(ctx, x - 1, y - 1, S('#7a968c')); }
}
const NewtonCook = { ...CookScene, ct: 0 };
function newtonCookBuild(L) {
  const orig = ckGround;
  ckGround = newtonCkGround;                    // swap the ground painter just for this build
  try { return CookScene.build(L); } finally { ckGround = orig; }
}

// Reading in the hammock: Newton's own task. Close in on the hammock between two red pines,
// the narrows behind. Focus is reading (a page turns now and then); the break is a nap.
// In rain a tarp goes up over the hammock in 'porch mode': the near side guyed out high and shallow so you can
// still see in, the far side pitched steep and staked low behind, its dark underside the backdrop.
const HAMMOCK_TARP = { R0: [104, 76], R1: [218, 77], F0: [96, 92], F1: [226, 94], K0: [110, 136], K1: [210, 137], sag: 3, dripY: 150 };
function hammockBuild(L) {
  setRim(L);
  const S = L.S, HZ = 104, base = makeLayer(), back = makeLayer(), front = makeLayer(), r = rng(71);
  drawSky(base.x, L, HZ + 1); drawCelestial(base.x, L); drawClouds(base.x, L, 4, 60, 31);
  ridge(base.x, L, 71, HZ, 66, 80, 0.9); mistBand(base.x, L, 70, HZ - 70, 0.28);
  mixedForest(base.x, L, rng(72), -4, 330, HZ + 1, 12, 26, 0.6);
  for (let i = 0; i < 8; i++) birchTree(base.x, S, r, { x: 10 + r() * 300, base: HZ + 1, h: 18 + r() * 10, depth: 0.58 });
  mistBand(base.x, L, HZ - 8, 9, 0.28);
  drawWater(base.x, L, HZ + 2, 33);
  reflect(base.x, base.c, HZ + 2, L, 0.45);
  const b = back.x;
  const topAt = needleFloor(b, S, r, [[0, 146], [80, 148], [160, 150], [240, 148], [320, 144]]);
  // background trunks, then the two the hammock hangs from
  redPineTrunk(b, L, rng(73), { x: 22, w: 8, base: Math.round(topAt(22)) + 6, dark: 0.22, limbs: [[20, 1, 18], [48, -1, 10]] });
  redPineTrunk(b, L, rng(74), { x: 292, w: 10, base: Math.round(topAt(292)) + 6, dark: 0.2, limbs: [[12, -1, 22], [40, 1, 12]] });
  redPineTrunk(b, L, rng(75), { x: 84, w: 18, base: 178, dark: 0.05, limbs: [[16, 1, 26], [44, -1, 14]] });
  redPineTrunk(b, L, rng(76), { x: 220, w: 18, base: 178, dark: 0.05, limbs: [[28, -1, 22], [58, 1, 16]] });
  // tree straps
  for (const x of [84, 220]) { rect(b, x, 98, 18, 3, S('#2a3e5e')); rect(b, x, 98, 18, 1, S('#4a6a94')); }
  if (L.wx.rain) drawTarp(b, S, HAMMOCK_TARP);
  // under the hammock: camp shoes and a mug
  rect(b, 140, 166, 6, 2, S('#2e5a5a')); rect(b, 147, 167, 6, 2, S('#2e5a5a')); px(b, 140, 166, S('#4a8080'));
  rect(b, 186, 162, 4, 4, S('#3e6e8e')); px(b, 186, 162, S('#9cc0d8')); px(b, 190, 163, S('#3e6e8e'));
  stone(b, S, r, 250, 168, 10, 5); stone(b, S, r, 60, 172, 8, 4);
  frameFoliage(front.x, L, rng(77), false, true);
  return Object.assign({ base, back, front }, buildOverlays(L));
}
function hammockDraw(ctx, layers, L, t) {
  const S = L.S;
  ctx.drawImage(layers.base.c, 0, 0);
  waterFX(ctx, L, t, 106, 146);
  if (!L.night) { const a = t * 0.3; flyer(ctx, S('#3a3430'), 180 + Math.cos(a) * 60, 30 + Math.sin(a) * 10, t, 6, S('#ece8e0')); }
  ctx.drawImage(layers.back.c, 0, 0);
  const nap = (t % 36) > 24, sway = Math.round(Math.sin(t * 0.7) * 1.2);
  // the hammock: ropes from the straps, then a flat-bottomed sag
  const x0 = 118 + sway, x1 = 198 + sway, top = 118;
  const sag = (x) => { const u = (x - x0) / (x1 - x0); return top + 15 * (1 - Math.pow(Math.abs(2 * u - 1), 3)); };
  const rope = S('#c9c0a8');
  line(ctx, 102, 99, x0, top, rope); line(ctx, 220, 99, x1, top, rope);
  const hc = S('#c0602e'), hcD = S('#8a3e1e'), hcL = S('#e08040');
  for (let x = x0; x <= x1; x++) { const y = Math.round(sag(x)); rect(ctx, x, y - 9, 1, 10, hcD); }      // the far side of the fabric
  // the reader, lying on their back with head to the left: the standing sprite turned a quarter turn
  const X0 = 140 + sway, Y0 = 136;                        // back resting on the bottom of the hammock
  ctx.save(); ctx.translate(X0, Y0); ctx.rotate(-Math.PI / 2);
  if (!nap) {
    const pageTurn = (t % 12) < 0.5;
    drawPerson(ctx, S, 0, 0, {
      feet: { near: [7, 35], far: [7, 35] },                       // lying flat, legs out straight
      hands: { near: [16, 9], far: [16, 12] },
      front: (c, X, Y) => {
        rect(c, X + 17, Y + 6, 2, 10, S('#7a2e24'));                   // the book's cover, held open toward the face
        rect(c, X + 16, Y + 7, 1, 8, S('#ece2c8')); px(c, X + 16, Y + 11, S('#bcae94'));
        if (pageTurn) rect(c, X + 15, Y + 7 + Math.floor((t % 0.5) * 16), 1, 2, S('#ffffff'));
      },
    });
  } else {
    drawPerson(ctx, S, 0, 0, {
      feet: { near: [7, 35], far: [7, 35] },
      hands: { near: [11, 15], far: [11, 13] },                      // hands folded on the book
      front: (c, X, Y) => { rect(c, X + 11, Y + 11, 2, 7, S('#7a2e24')); },
    });
  }
  ctx.restore();
  // the near side of the fabric, over the lower body
  for (let x = x0; x <= x1; x++) { const y = Math.round(sag(x)); rect(ctx, x, y - 3, 1, 4, hc); px(ctx, x, y - 3, hcL); px(ctx, x, y + 1, hcD); }
  if (L.wx.rain) tarpDrips(ctx, L, t, HAMMOCK_TARP);
  if (nap) {                                                          // z's drifting up
    for (let i = 0; i < 3; i++) { const p = ((t * 0.4 + i / 3) % 1), x = 146 + p * 10 + i, y = 120 - p * 22; drawText(ctx, 'Z', x, y, `rgba(240,236,220,${(1 - p).toFixed(2)})`); }
  }
  // a chickadee working along the right-hand limb, and a cone dropping now and then
  const ck = (t % 14) / 14, cx = 226 + Math.round(ck * 16), cy = 60 + Math.round(ck * 5) - (Math.floor(t * 3) % 2);
  rect(ctx, cx, cy - 2, 3, 2, S('#8a8a86')); px(ctx, cx + 2, cy - 3, S('#1a1a1a')); px(ctx, cx + 1, cy - 2, S('#f0ece0')); px(ctx, cx - 1, cy - 2, S('#5a5a56'));
  const cp = (t % 23) / 1.4; if (cp < 1) { rect(ctx, 252, Math.round(40 + cp * cp * 126), 2, 3, S('#6a4224')); }
  if (L.sun.vis) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const c = L.sun.col.map(Math.round); for (let i = 0; i < 7; i++) { const x = 30 + ((i * 47 + Math.sin(t * 0.3 + i) * 5) % 270), y = 150 + (i * 11) % 26; ellipseFill(ctx, x, y, 4 + (i % 3), 1.5, `rgba(${c},0.1)`); } ctx.restore(); }
  ctx.drawImage(layers.front.c, 0, 0);
  finishScene(ctx, layers, L, t, [106, 146]);
}

CAMPS.push(
  { id: 'newton-task-canoe', stop: 1, lake: 'Newton Lake', name: 'Task · Canoe fishing', time: 'golden',
    blurb: 'Drifting the narrows with a line out. The far shore is close, jack pines lean off the granite shore on the left with the falls\' mist rising beyond, and camp is on the pine flat to the right: tent, hammock, food hang and the canoe turned over under the red pines, the osprey nest on the dead pine at the tip.',
    water: [93, 180],
    build: newtonCanoeBuild,
    draw(ctx, layers, L, t) { NewtonCanoe.update(1 / 12, true); NewtonCanoe.draw(ctx, layers, L, t, FAKE_GAME, 1 / 12); } },
  { id: 'newton-task-cook', stop: 1, lake: 'Newton Lake', name: 'Task · Cooking', time: 'dusk',
    blurb: 'The same pan of walleye and potatoes over the fire, from above, but on the pine flat\'s floor: dry dirt and needles, damp hollows, sticks, stones and cones, and a red pine\'s trunk and roots in the corner.',
    build: newtonCookBuild,
    draw(ctx, layers, L, t) { NewtonCook.draw(ctx, layers, L, t, FAKE_GAME, 1 / 12); } },
  { id: 'newton-task-hammock', stop: 1, lake: 'Newton Lake', name: 'Task · Reading in the hammock (Newton\'s own)', time: 'day',
    blurb: 'Newton\'s special task, in place of Fall Lake\'s shore fishing: lie back in the hammock between two red pines and read, with a page turning now and then and the hammock swaying. The break is a nap (book on your chest, z\'s drifting up). A chickadee works along a limb, a cone drops, the osprey circles. In this mockup it switches to the nap every 36 seconds.',
    build: hammockBuild, draw: hammockDraw },
);

// the Newton tarps, always shown in rain
CAMPS.push(
  { ...CAMPS.find((c) => c.id === 'newton-pines-full'), id: 'newton-pines-rain', name: 'Camp in rain · the tarp', wx: 'rain',
    blurb: 'The Newton camp in rain. A green tarp goes up on a ridgeline between the two near red pines, pitched as an A-frame over the log seat and the hammock, with guy lines staked out front. You sit under it with the fire smouldering just outside the drip line, and water runs off the front hem.' },
  { ...CAMPS.find((c) => c.id === 'newton-task-hammock'), id: 'newton-task-hammock-rain', name: 'Task · Hammock in rain · the tarp', wx: 'rain',
    blurb: 'Reading in the hammock while it rains. The tarp hangs on a ridgeline above the hammock in porch mode: the near side guyed out high and shallow so you can still see in, the far side pitched steep and staked low behind, so its dark underside frames the hammock. Drips run off the front edge.' },
);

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
  stopNote.textContent = picked === null ? 'Click a tent on the map to see the campsites for that stop. Fall Lake shows the island camp already in the game. Click the same tent again, or the button, to see everything.'
    : picked === 0 ? 'The first camp, the one the game has now. Click another tent to compare.' : `${n} campsite ideas for ${STOP_NAMES[picked]}. Click another tent to compare, or the same one again to see every stop.`;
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
