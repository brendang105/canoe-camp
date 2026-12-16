'use strict';
// Pipestone Bay, the trip's third stop. Camp is on a granite ledge high over the open bay: the first camp
// with a real horizon, whitecaps out on the water and gulls overhead. A rocky island sits off the ledge,
// where white pelicans rest, with a lower spruce island further out. The rock has lichen, moss in its
// cracks, blueberry and juniper, a rain pool and a big boulder the glacier left. Camp looks lived in:
// laundry on a line between the jack pines, life jackets drying, split wood stacked and a water bag on the
// spruce. A big jack pine frames the right side. There's no tarp on the ledge: in rain you sit it out in
// your rain gear. Canoe fishing is out on the bay, with the spruce-and-cedar point and its eagle on one side and
// the ledge camp on the other. Cooking is on the bare granite at the ledge's edge, with the bay below.
// Pipestone's own task, in place of shore fishing, is sitting out a thunderstorm under a tarp on the ledge.
// fireRing, campFire, fireAfter, sitter and flyer come from newton.js.

const PIPESTONE = {
  fire: [156, 160], fireS: 0.7,
  seat: [118, 133],                                   // the sitter's sprite top-left, on the stone
  tent: { x: 12, base: 162, w: 80, h: 40 },
};

// whitecaps on open water: they build, break and fade. x0..x0+w across, y0..y0+h down (further down
// is nearer, so they get longer and lean left a little)
function whitecaps(ctx, L, t, x0 = 150, y0 = 104, w = 180, h = 70, n = 26) {
  const cap = rgba(L.S('#f0f4f6'), 0.85);
  for (let i = 0; i < n; i++) {
    const ph = (t * 0.25 + hashF(i)) % 1, y = y0 + Math.floor(hashF(i * 3.7) * h), x = x0 + hashF(i * 1.9) * w - (y - y0) * 0.5 + ph * 6;
    if (ph > 0.55) continue;
    ctx.fillStyle = cap; ctx.fillRect(Math.round(x), y, 1 + Math.round(Math.sin(Math.PI * ph / 0.55) * (2 + (y - y0) / 18)), 1);
  }
}
// x looping from x0 to x1 at `speed` px/s
const loopX = (t, speed, x0, x1, off = 0) => x0 + ((((t * speed + off) % (x1 - x0)) + (x1 - x0)) % (x1 - x0));
// a merganser hen (lead) or one of her ducklings, facing dir (1 right, -1 left), a ripple trailing behind
function merganser(ctx, L, x, y, lead, dir = 1) {
  const S = (h) => L.S(h, 0.2), w = lead ? 6 : 3, at = (dx, ww = 1) => (dir > 0 ? x + dx : x + w - dx - ww);
  if (lead) { rect(ctx, x, y - 2, 6, 2, S('#8a8a8a')); rect(ctx, at(5, 2), y - 4, 2, 2, S('#a04a2a')); px(ctx, at(4), y - 4, S('#a04a2a')); px(ctx, at(7), y - 3, S('#c86a3a')); }
  else { rect(ctx, x, y - 1, 3, 1, S('#7a6a5a')); px(ctx, at(2), y - 2, S('#8a5a3a')); }
  ctx.fillStyle = rgba(L.S('#dfe8ee'), 0.3); ctx.fillRect(at(lead ? -4 : -2, lead ? 3 : 2), y, lead ? 3 : 2, 1);
}
// a bald eagle perched, seen from far off
function perchedEagle(ctx, L, x, y, d = 0.3) {
  const S = (h) => L.S(h, d);
  rect(ctx, x, y, 3, 5, S('#3a2a20')); rect(ctx, x, y - 2, 3, 2, S('#f0ece0')); px(ctx, x + 3, y - 1, S('#d8a838')); px(ctx, x + 1, y + 5, S('#d8a838'));
}
// gulls wheeling over the bay
function gulls(ctx, L, t, y = 40) {
  if (L.night) return;
  for (let k = 0; k < 2; k++) flyer(ctx, L.S('#eef0f2'), loopX(t, 9 + k * 3, -20, 340, k * 150), y + k * 14 + Math.sin(t + k) * 3, t + k, 4, L.S('#8a9098'));
}
// now and then a line of white pelicans gliding low over the bay, black wingtips showing
function pelicanLine(ctx, L, t, y, span = 5, n = 5) {
  const pt = (t % 45) / 45;
  if (L.night || pt >= 0.5) return;
  const S = L.S;
  for (let k = 0; k < n; k++) {
    const x = -20 + pt * 2 * 360 - k * (span + 4), yy = y + k * 2 + Math.sin(t * 0.8 + k) * 0.6;
    flyer(ctx, S('#f4f2ec'), x, yy, t * 0.4 + k * 0.2, span); px(ctx, x - span, yy, S('#1a1a1e')); px(ctx, x + span, yy, S('#1a1a1e'));
  }
}

// ---------- CAMP (home + long break) ----------
const PipestoneCampScene = {
  id: 'camp-pipestone',
  water: [101, 180],
  audio: () => ({ open: true, wind: 0.12 }),        // no tarp on the ledge, and the wind off the open bay
  build(L) {
    setRim(L);
    const S = L.S, HZ = 100, base = makeLayer(), back = makeLayer(), front = makeLayer(), isl = makeLayer(), r = rng(11);
    const wet = !!L.wx.rain;
    // the open bay: a low far shore in two pieces, and open water to the horizon between them
    drawSky(base.x, L, HZ + 1); drawCelestial(base.x, L); drawClouds(base.x, L, 4, 72, 17);
    ridge(base.x, L, 9, HZ, 88, 95, 0.9);
    farShore(base.x, L, rng(51), 0, 150, HZ + 1, 3, 8, 0.72);
    farShore(base.x, L, rng(52), 222, 252, HZ + 1, 2, 5, 0.78);
    mistBand(base.x, L, HZ - 10, 11, 0.3);
    drawWater(base.x, L, HZ + 2, 13);
    reflect(base.x, base.c, HZ + 1, L, 0.4);

    // the islands: a low spruce one far out, and a rocky one off the ledge with wind-bent pines.
    // Their own layer, so the whitecaps stay behind them.
    const ri = rng(81);
    const island = (x0, x1, wl, d, trees) => {
      const one = makeLayer(), SI = (h) => S(h, d);
      const tops = [];
      for (let x = x0; x < x1; x++) { const hh = Math.min(5, Math.round(Math.min(x - x0, x1 - x) * 0.3 + ri() * 1.5)); tops.push(hh > 0 ? wl - hh : undefined); if (hh > 0) rockSkip(ri); }
      rockBand(one.x, S, x0, tops, wl + 1, d, x0 + 81);
      trees(one.x, d);
      reflect(base.x, one.c, wl + 1, L, 0.45);
      isl.x.drawImage(one.c, 0, 0);
    };
    island(92, 172, 106, 0.6, (c, d) => {
      for (let x = 100; x < 166; x += 4 + Math.floor(ri() * 5)) spruceTree(c, S, ri, { x, base: 104, h: 6 + ri() * 9 * (1 - Math.abs(x - 133) / 50), w: 3 + ri() * 2, depth: d, phase: Math.floor(ri() * 4) });
      pineTree(c, S, ri, { x: 128, base: 104, h: 20, tw: 1, depth: d, lean: -0.3, spread: 0.9, low: 0.6, clumps: 4 });
    });
    island(246, 318, 118, 0.32, (c, d) => {
      pineTree(c, S, ri, { x: 264, base: 115, h: 52, tw: 2, depth: d, lean: -0.35, spread: 1.3, low: 0.55, clumps: 8, fluff: 1.8 });
      pineTree(c, S, ri, { x: 292, base: 116, h: 40, tw: 2, depth: d, lean: -0.3, spread: 1.1, low: 0.5, clumps: 7 });
      spruceTree(c, S, ri, { x: 278, base: 116, h: 22, w: 5, depth: d, phase: 1 });
      spruceTree(c, S, ri, { x: 304, base: 117, h: 14, w: 4, depth: d, phase: 2 });
      for (const x of [252, 284, 310]) bush(c, S, ri, x, 116, 8, 3, d);
      for (const [x, y] of [[300, 115], [306, 116], [311, 115]]) { rect(c, x, y - 2, 4, 2, S('#f4f2ec', d)); px(c, x + 4, y - 2, S('#e09a40', d)); }   // pelicans resting
    });

    // the ledge: a granite shelf, its face dropping to the water on the right
    const b = back.x;
    const top = (x) => 126 + Math.sin(x * 0.05) * 2 + Math.max(0, x - 196) * 0.5;
    granite(b, S, r, 0, 238, top, H, { slope: 0.15 });
    for (let x = 226; x < 238; x++) for (let y = Math.round(top(x)); y < H; y++) if (r() < 0.6) px(b, x, y, S('#3a363e'));
    // life on the rock: cracks with moss, lichen, blueberry and juniper in the cracks, a rain pool, the glacier's boulder
    const rs = rng(82), on = (x) => x > 2 && x < 224;
    for (let k = 0; k < 10; k++) {
      let x = 8 + rs() * 214, y = top(x) + 4 + rs() * 36, a = (rs() - 0.5) * 0.7;
      for (let i = 0; i < 26 + rs() * 34; i++) {
        x += Math.cos(a); y += Math.sin(a) * 0.5; a += (rs() - 0.5) * 0.4;
        if (!on(x) || y < top(x) + 2 || y > H - 2) break;
        px(b, x, y, S('#3e3844')); if (rs() < 0.15) px(b, x + 1, y - 1, S(P.moss));
      }
    }
    for (let i = 0; i < 70; i++) { const x = 4 + rs() * 218, y = top(x) + 3 + rs() * (H - top(x) - 4), s = 1.2 + rs() * 2.6; ellipseFill(b, x, y, s, s * 0.6, S(rs() < 0.45 ? P.lichen : rs() < 0.5 ? P.lichenD : '#c8803a'), rs, 1.4); }
    for (let i = 0; i < 12; i++) { const x = 6 + rs() * 214, y = top(x) + 2 + rs() * 5; ellipseFill(b, x, y, 4 + rs() * 6, 1.5 + rs(), S(rs() < 0.5 ? P.moss : '#6a8a46'), rs, 1.5); }
    ellipseFill(b, 204, 153, 10, 3, S('#4a4650'), rs, 1.5);                                   // the rain pool, holding the sky
    ellipseFill(b, 204, 153, 8, 2, rgb2hex(mixRGB(L.waterTop, [255, 255, 255], 0.25)), rs, 1.5); px(b, 200, 152, rgb2hex(mixRGB(L.waterTop, [255, 255, 255], 0.6)));
    stone(b, S, rs, 166, 138, 30, 13); ellipseFill(b, 160, 133, 7, 2, S(P.lichen), rs, 1);   // the erratic
    for (const [x, y, w] of [[104, 174, 9], [212, 140, 7], [66, 170, 8], [190, 134, 6]]) {
      for (let i = 0; i < w; i++) { const cx = x + (rs() - 0.5) * w * 1.4, cy = y - rs() * 3; ellipseFill(b, cx, cy, 2, 1.4, S(rs() < 0.4 ? P.leafD : P.leaf)); if (rs() < 0.3) px(b, cx + 1, cy, S('#3a4a8a')); }
    }
    for (let i = 0; i < 5; i++) clump(b, rs, 110 + i * 6 + rs() * 3, 131 + rs() * 2, 4 + rs() * 2, 1.6, S('#2a4440'), S('#46655e'), S('#7a968c'), true);
    // the jack pines leaning out over the edge, a spruce at the back
    pineTree(b, S, r, { x: 222, base: Math.round(top(222)) + 1, h: 92, tw: 2, lean: 0.45, spread: 1.2, low: 0.5, clumps: 9 });
    pineTree(b, S, r, { x: 200, base: Math.round(top(200)) + 1, h: 64, tw: 2, lean: 0.25, spread: 1, low: 0.5, clumps: 7 });
    spruceTree(b, S, r, { x: 4, base: 130, h: 70, w: 13, phase: 1 });
    bush(b, S, r, 30, 130, 20, 7); tuft(b, S, r, 112, 132, 4, 4); tuft(b, S, r, 188, 134, 3, 3);
    const tn = PIPESTONE.tent;
    drawTent(b, S, tn.x, tn.base, tn.w, tn.h);
    duluthPack(b, S, 96, 164);
    fireRing(b, front.x, L, PIPESTONE.fire[0], PIPESTONE.fire[1], PIPESTONE.fireS);
    stone(b, S, r, 126, 158, 16, 7);
    groundCanoe(b, S, 186, 176, 64);
    // lived in: life jackets drying on the rock, split wood stacked, a water bag hung on the spruce
    const rg = rng(83);
    for (const [x, y, c, cD] of [[50, 168, '#d8642a', '#9a3e1a'], [68, 172, '#b8302a', '#7a1e1a']]) {
      rect(b, x, y, 13, 7, S(c)); rect(b, x, y + 6, 13, 1, S(cD)); rect(b, x + 5, y, 3, 7, S('#2a2a30')); rect(b, x + 2, y + 2, 2, 1, S('#e8e0d0'));
    }
    for (let row = 0; row < 3; row++) for (let k = 0; k < 4 - row; k++) {
      const x = 178 + k * 5 + row * 2.5, y = 154 - row * 4;
      rect(b, x, y, 5, 4, S(P.trunk)); px(b, x + 1, y + 1, S('#c49a6a')); px(b, x + 2, y + 1, S('#d8b080')); rect(b, x, y + 3, 5, 1, S(P.trunkD));
    }
    line(b, 16, 112, 17, 120, S('#c9c0a8'));
    rect(b, 15, 120, 5, 7, S('#3a6aa8')); rect(b, 15, 120, 5, 1, S('#6a9ad8')); px(b, 17, 127, S('#2a4a80'));
    stone(b, S, rg, 118, 176, 10, 4);
    if (!wet) line(b, 202, 107, 226, 108, S('#d8d0b8'));                       // the clothesline (taken down in rain)

    // front: the big jack pine on the right, its crown across the top corner, and two boulders in the shallows
    const f = front.x, rf = rng(84), dk = (h, d) => mixHex(S(h, d), '#0b0d14', 0.45);
    pineTree(f, dk, rf, { x: 304, base: 186, h: 190, tw: 5, lean: -0.2, spread: 1.7, low: 0.4, clumps: 14, fluff: 2.3 });
    for (const [x, y, w, h] of [[266, 178, 26, 10], [296, 174, 18, 8]]) {
      ellipseFill(f, x, y, w / 2, h / 2, dk(P.graniteD), rf, 2); ellipseFill(f, x - 2, y - 2, w / 2 - 3, h / 2 - 2, dk(P.granite), rf, 2);
    }
    frameFoliage(f, L, rng(5), true, false);
    return Object.assign({ base, back, front, isl }, buildOverlays(L));
  },
  draw(ctx, layers, L, t, mode) {
    const S = L.S, sleep = mode === 'sleep', wet = !!L.wx.rain, [fx, fy] = PIPESTONE.fire, fs = PIPESTONE.fireS, power = sleep ? 0.4 : 1;
    ctx.drawImage(layers.base.c, 0, 0);
    waterFX(ctx, L, t, this.water[0], this.water[1]);
    whitecaps(ctx, L, t);
    ctx.drawImage(layers.isl.c, 0, 0);
    pelicanLine(ctx, L, t, 88);
    gulls(ctx, L, t);
    if (!L.night) { const mx = 330 - loopX(t, 4, 0, 140); merganser(ctx, L, mx, 160, true, -1); for (let k = 1; k <= 4; k++) merganser(ctx, L, mx + 6 + k * 5, 160 + (k % 2), false, -1); }   // swimming left, the brood behind
    ctx.drawImage(layers.back.c, 0, 0);
    if (!wet) {                                                                 // a shirt and socks on the line, lifting in the wind
      const sw = Math.sin(t * 1.3);
      rect(ctx, 207, 108, 7, 6 + Math.round(sw * 0.6), S('#3a6a8a')); rect(ctx, 206 + Math.round(sw), 108, 1, 3, S('#3a6a8a')); rect(ctx, 214 + Math.round(sw), 108, 1, 3, S('#3a6a8a'));
      for (const x of [218, 222]) { rect(ctx, x + Math.round(sw * 0.8), 109, 2, 4, S('#c8c0b0')); px(ctx, x + 1 + Math.round(sw), 113, S('#c8c0b0')); }
    }
    campFire(ctx, L, t, fx, fy, fs, power);
    if (!wet) { rect(ctx, 160, 147, 5, 5, S('#7a8a96')); rect(ctx, 161, 145, 3, 2, S('#9aaab6')); px(ctx, 165, 148, S('#2a2a30')); }   // the coffee pot on the grate
    if (!sleep) sitter(ctx, L, PIPESTONE.seat[0], PIPESTONE.seat[1], t);    // in rain: hood up, no tarp out here
    ctx.drawImage(layers.front.c, 0, 0);
    fireAfter(ctx, L, t, fx, fy, fs, power);
    if (sleep) {
      const tn = PIPESTONE.tent;
      for (let i = 0; i < 3; i++) {
        const ph = (t * 0.25 + i / 3) % 1, al = ph < 0.8 ? 0.85 : (1 - ph) * 4.25;
        drawText(ctx, 'Z', tn.x + tn.w / 2 + 4 + ph * 8 + Math.sin(ph * 6) * 2, tn.base - tn.h * 0.6 - ph * 22, `rgba(235,232,220,${al.toFixed(2)})`, { shadow: null });
      }
    }
    finishScene(ctx, layers, L, t, this.water);
  },
};

// ---------- CANOE FISHING out on the bay ----------
// Open water to a low horizon. On the left the point, dark with spruce, a birch and cedars leaning out, and an
// eagle on the dead pine at the tip; the pelican island out in the middle; on the right the ledge camp on
// the mainland, thick woods behind it and its jack pines leaning out over the face. Whitecaps and gulls; the fishing and paddling come from CanoeScene.
const PipestoneCanoeScene = {
  ...CanoeScene,
  id: 'canoe-pipestone',
  st: newCastState(196, 130),
  angler: { x: 51, y: 129 },
  loons: null,
  campFire: [256, 98],                               // up on the ledge
  audio: () => ({ wind: 0.12 }),
  build(L) {
    setRim(L);
    const S = L.S, HZ = 96, base = makeLayer(), front = makeLayer(), wet = !!L.wx.rain;
    drawSky(base.x, L, HZ + 1); drawCelestial(base.x, L); drawClouds(base.x, L, 4, 64, 23);
    ridge(base.x, L, 9, HZ, 86, 93, 0.9);
    farShore(base.x, L, rng(91), 100, 150, HZ + 1, 2, 5, 0.78);
    farShore(base.x, L, rng(92), 232, 330, HZ + 1, 3, 7, 0.74);
    mistBand(base.x, L, HZ - 10, 11, 0.3);
    drawWater(base.x, L, HZ + 1, 21);
    reflect(base.x, base.c, HZ + 1, L, 0.4);

    // the pelican island, out in the middle
    const mi = makeLayer(), rm = rng(93), dM = 0.56, SM = (h) => S(h, dM);
    const mTops = [];
    for (let x = 150; x < 206; x++) { const hh = Math.min(4, Math.round(Math.min(x - 150, 206 - x) * 0.3 + rm() * 1.5)); mTops.push(hh > 0 ? 103 - hh : undefined); if (hh > 0) rockSkip(rm); }
    rockBand(mi.x, S, 150, mTops, 104, dM, 193);
    pineTree(mi.x, S, rm, { x: 168, base: 101, h: 30, tw: 1, depth: dM, lean: -0.35, spread: 1.1, low: 0.55, clumps: 6 });
    pineTree(mi.x, S, rm, { x: 186, base: 101, h: 22, tw: 1, depth: dM, lean: -0.3, spread: 0.9, low: 0.5, clumps: 5 });
    spruceTree(mi.x, S, rm, { x: 177, base: 101, h: 12, w: 4, depth: dM, phase: 2 });
    for (const [x, y] of [[192, 101], [196, 102]]) { rect(mi.x, x, y - 1, 3, 1, SM('#f4f2ec')); px(mi.x, x + 3, y - 1, SM('#e09a40')); }
    reflect(base.x, mi.c, 104, L, 0.45);
    base.x.drawImage(mi.c, 0, 0);

    // left: the wind-swept point
    const ls = makeLayer(), rl = rng(94), dL = 0.44, SL = (h) => S(h, dL);
    const lTops = [];
    for (let x = -4; x < 128; x++) { lTops.push(ISLE_WL + 2 - (x > 100 ? Math.max(0, Math.round(5 - (x - 100) / 5)) : 5 + Math.round(Math.sin(x * 0.12) * 1.5 + rl()))); rockSkip(rl); }
    rockBand(ls.x, S, -4, lTops, ISLE_WL + 3, dL, 194);
    mixedForest(ls.x, L, rl, -4, 60, ISLE_WL - 2, 10, 22, dL, 20);
    // a dark boreal point: spruce spires of every height, one birch, and cedars leaning out at the tip
    for (const [x, h, w] of [[6, 44, 8], [20, 58, 9], [34, 40, 7], [48, 50, 8], [60, 34, 6], [72, 28, 6], [84, 20, 5]]) spruceTree(ls.x, S, rl, { x, base: ISLE_WL - 2, h, w, depth: dL, phase: x % 4 });
    birchTree(ls.x, S, rl, { x: 42, base: ISLE_WL - 2, h: 38, depth: dL, clumps: 4, lean: 0.08 });
    cedarTree(ls.x, S, rl, { x: 92, base: ISLE_WL - 1, h: 22, lean: 0.5, w: 7, depth: dL });
    cedarTree(ls.x, S, rl, { x: 100, base: ISLE_WL, h: 14, lean: 0.7, w: 5, depth: dL });
    snag(ls.x, S, rl, { x: 104, base: ISLE_WL, h: 34, lean: -0.1, tw: 1, depth: dL, branches: 4 });
    perchedEagle(ls.x, L, 104, ISLE_WL - 35, dL);
    reflect(base.x, ls.c, ISLE_WL + 3, L);
    base.x.drawImage(ls.c, 0, 0);

    // right: the ledge camp, its granite face dropping into the bay
    const pt = makeLayer(), rp = rng(95), dP = 0.26, SP = (h) => S(h, dP), [fx, fy] = this.campFire;
    const ltop = (x) => x < 204 ? POINT_WL - (x - 186) * 0.95 : 97 + Math.sin(x * 0.07) * 0.8 + Math.max(0, x - 296) * 0.1;
    // the mainland behind it: thick woods climbing away from the ledge and running on off the right edge
    mixedForest(pt.x, L, rp, 190, 330, 100, 16, 38, 0.52, 40);
    mixedForest(pt.x, L, rp, 206, 330, 100, 24, 50, 0.4, 30);
    for (const [x, h, w] of [[200, 30, 7], [246, 42, 8], [258, 48, 9], [284, 56, 10], [306, 62, 11], [324, 50, 9]]) spruceTree(pt.x, S, rp, { x, base: 99, h, w, depth: dP + 0.06, phase: x % 4 });
    birchTree(pt.x, S, rp, { x: 240, base: 99, h: 44, depth: dP + 0.06, clumps: 5 });
    birchTree(pt.x, S, rp, { x: 296, base: 99, h: 38, depth: dP + 0.06, clumps: 4, lean: 0.1 });
    for (const [x, h] of [[226, 88], [268, 104], [292, 112], [318, 124]]) pineTree(pt.x, S, rp, { x, base: 99, h, tw: 2, depth: dP, lean: -0.08, spread: 1.4, low: 0.48, clumps: 11, fluff: 2 });
    granite(pt.x, SP, rp, 186, W, ltop, POINT_WL + 1, { slope: 0.1 });
    for (let x = 190; x < 210; x++) for (let y = Math.round(ltop(x)) + 2; y < POINT_WL; y++) if (rp() < 0.35) px(pt.x, x, y, SP('#3a363e'));   // the face in shadow
    for (const cx of [214, 236, 262, 288]) for (let y = Math.round(ltop(cx)) + 3; y < POINT_WL; y++) px(pt.x, cx + Math.round(Math.sin(y * 0.5)), y, SP('#3a363e'));   // joints down the face
    for (let x = 204; x < W; x += 2) if (rp() < 0.6) px(pt.x, x, Math.round(ltop(x)), SP(rp() < 0.5 ? P.lichen : P.moss));
    pineTree(pt.x, S, rp, { x: 214, base: 98, h: 72, tw: 2, depth: dP, lean: -0.42, spread: 1.2, low: 0.5, clumps: 9 });
    pineTree(pt.x, S, rp, { x: 234, base: 98, h: 54, tw: 2, depth: dP, lean: -0.25, spread: 1, low: 0.5, clumps: 7 });
    drawTent(pt.x, SP, 272, 98, 22, 11);
    if (!wet) { line(pt.x, 216, 82, 232, 83, SP('#d8d0b8')); rect(pt.x, 220, 83, 3, 3, SP('#3a6a8a')); }   // the laundry line
    for (let i = 0; i < 7; i++) px(pt.x, fx - 3 + i, fy - (i === 0 || i === 6 ? 0 : 1), SP(P.stone));
    rect(pt.x, 298, 95, 12, 2, SP('#4f7a4a')); px(pt.x, 297, 96, SP('#4f7a4a'));                      // the canoe up on the rock
    for (const [x, w] of [[184, 6], [178, 3], [246, 4]]) stone(pt.x, SP, rp, x, POINT_WL, w, 2);
    reflect(base.x, pt.c, POINT_WL + 1, L, 0.5);
    base.x.drawImage(pt.c, 0, 0);
    mistBand(base.x, L, POINT_WL + 2, 30, 0.1);

    // front: a jack pine bough over the top left, and a boulder bottom right with the waves breaking on it
    // (only a little darker than the pines across the water, so it reads as near without going black)
    const f = front.x, rf = rng(96), dk = (h, k = 0.25) => mixHex(S(h), '#0a0d12', k);
    line(f, -6, 4, 84, 16, dk(P.trunkD, 0.3), 3);
    for (let k = 0; k < 9; k++) { const cx = 2 + k * 9.5, cy = 6 + k * 1.3 + (k % 2) * 3; clump(f, rf, cx, cy, 8 - k * 0.4, 3.4, dk(P.pineD, 0.32), dk(P.pine, 0.18), dk(P.pineL, 0.08)); }
    ellipseFill(f, 294, 184, 40, 20, S(P.graniteD), rf, 2);
    ellipseFill(f, 292, 181, 36, 17, S(P.granite), rf, 2);
    ellipseFill(f, 288, 170, 22, 5, S(P.graniteL), rf, 2);
    for (let i = 0; i < 24; i++) { const x = 266 + rf() * 52, y = 168 + rf() * 14; ellipseFill(f, x, y, 1.5 + rf() * 2, 1, S(rf() < 0.5 ? P.lichen : '#c8803a'), rf, 1); }
    return Object.assign({ base, front }, buildOverlays(L));
  },
  onWater(ctx, L, t) {
    whitecaps(ctx, L, t, 120, 100, 200, 40, 22);
    // spray where the waves break on the boulder
    const sp = (t * 0.7) % 1;
    if (sp < 0.3) { ctx.fillStyle = rgba(L.S('#eef4f8'), 0.7 * (1 - sp / 0.3)); for (let i = 0; i < 6; i++) ctx.fillRect(Math.round(258 + i * 3), Math.round(170 - sp * 18 - (i % 3) * 2), 1, 1); }
    pelicanLine(ctx, L, t, 74);
    gulls(ctx, L, t, 30);
  },
};

// ---------- COOKING on the bare ledge ----------
// The pan over the fire, from above, on open granite: lichen in orange and green, moss in the cracks,
// blueberry and juniper, a jack pine's cones and a few needles blown in, and on the left the ledge's edge,
// with the bay far below.
function pipestoneCkGround(ctx, L, r, ring, wet) {
  const S = L.S, img = ctx.createImageData(W, H), D = img.data;
  const g = [P.graniteD, P.granite, P.graniteL, '#a88a86'].map((h) => hex2rgb(S(h))), ash = hex2rgb(S('#4a4440'));
  const below = hex2rgb(rgb2hex(mixRGB(L.waterTop, [10, 20, 30], 0.35)));
  const edge = (y) => (y > 34 && y < 150 ? 30 * Math.sin(Math.PI * (y - 34) / 116) : -9) + Math.sin(y * 0.4) * 1.5;   // the lip: water left of it
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const j = r();
    let c;
    if (x < edge(y)) c = mixRGB(below, [255, 255, 255], (Math.sin(x * 0.3 + y * 0.8) > 0.92 ? 0.35 : 0) + j * 0.05);
    else {
      const t = clamp01(0.5 + 0.3 * Math.sin(x * 0.07 + y * 0.05) + 0.2 * ckNoise(x, y) + (j - 0.5) * 0.4);
      c = t < 0.5 ? mixRGB(g[0], g[1], t * 2) : mixRGB(g[1], g[2], (t - 0.5) * 1.3);
      if (j > 0.985) c = g[3];
      const e = ((x - ring[0]) / 100) ** 2 + ((y - ring[1]) / 88) ** 2;   // sooty rock round the ring
      if (e < 1) c = mixRGB(c, ash, (1 - e) * 0.45);
    }
    const i = (y * W + x) * 4; D[i] = c[0]; D[i + 1] = c[1]; D[i + 2] = c[2]; D[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const rock = (x, y) => x > edge(y) + 2;
  // the lip, dark where it drops away, and a few whitecaps on the bay far below
  for (let y = 34; y < 150; y++) { const x = Math.round(edge(y)); if (x < 0) continue; rect(ctx, x, y, 3, 1, S('#2e2a32')); px(ctx, x + 3, y, S(P.graniteL)); }
  for (let i = 0; i < 10; i++) { const y = 50 + r() * 80, x = r() * (edge(y) - 5); if (x > 0) rect(ctx, x, y, 2 + Math.round(r() * 2), 1, rgba(S('#f0f4f6'), 0.8)); }
  // cracks with moss along them
  for (let k = 0; k < 8; k++) {
    let x = r() * W, y = r() * H, a = r() * 6.28;
    for (let i = 0; i < 60 + r() * 60; i++) {
      a += (r() - 0.5) * 0.6; x += Math.cos(a); y += Math.sin(a);
      if (!rock(x, y)) continue;
      px(ctx, x, y, S('#3e3844'));
      if (r() < 0.2) ellipseFill(ctx, x + 1, y + 1, 1.5 + r() * 2, 1 + r() * 1.5, S(r() < 0.5 ? P.moss : '#6a9446'), r, 1);
    }
  }
  // lichen everywhere: green-grey rosettes and orange patches
  for (let i = 0; i < 110; i++) {
    const x = r() * W, y = r() * H; if (!rock(x, y)) continue;
    const s = 2 + r() * 5, col = r() < 0.45 ? P.lichen : r() < 0.45 ? P.lichenD : r() < 0.6 ? '#c8803a' : '#c8b070';
    ellipseFill(ctx, x, y, s, s * 0.8, S(col), r, 1.6);
    for (let k = 0; k < s * 2; k++) px(ctx, x + (r() - 0.5) * s * 1.6, y + (r() - 0.5) * s * 1.3, S(mixHex(col, '#ffffff', 0.25)));
  }
  // a rain pool in a hollow, holding the sky
  const [px0, py0] = [36, 164];
  ellipseFill(ctx, px0, py0, 16, 8, S('#3a3640'), r, 2);
  ellipseFill(ctx, px0, py0, 14, 6, rgb2hex(mixRGB(L.waterTop, [255, 255, 255], 0.2)), r, 2);
  ellipseFill(ctx, px0 - 4, py0 - 2, 5, 1.5, rgb2hex(mixRGB(L.waterTop, [255, 255, 255], 0.5)), r, 1);
  // a few jack pine needles and cones blown in
  const nc = ['#8a5530', '#a0703c', '#6e4426', '#b88a50'];
  for (let i = 0; i < 160; i++) { const x = r() * W, y = r() * H; if (!rock(x, y)) continue; const a = r() * 6.28, l = 3 + r() * 4; line(ctx, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, S(nc[Math.floor(r() * nc.length)])); }
  for (let i = 0; i < 6; i++) {
    const x = r() * W, y = r() * H; if (!rock(x, y)) continue;
    ellipseFill(ctx, x + 2, y + 2, 3, 4, 'rgba(0,0,0,0.25)'); ellipseFill(ctx, x, y, 3, 4, S('#6a4a2a'));
    for (let k = -2; k <= 2; k += 2) px(ctx, x - 1, y + k, S('#9a7a4a'));
  }
  // blueberry and juniper at the edges
  for (const [cx, cy, n, jun] of [[8, 176, 30, false], [300, 176, 26, false], [54, 26, 16, true], [140, 182, 18, true]]) {
    for (let i = 0; i < n; i++) {
      const x = cx + (r() - 0.5) * 44, y = cy + (r() - 0.5) * 22;
      ellipseFill(ctx, x + 2, y + 2, 3, 2.2, 'rgba(0,0,0,0.3)');
      ellipseFill(ctx, x, y, 3, 2.2, S(jun ? (r() < 0.4 ? '#2a4440' : '#46655e') : r() < 0.4 ? P.leafD : P.leaf));
      if (jun) px(ctx, x - 1, y - 1, S('#7a968c')); else if (r() < 0.3) px(ctx, x + 1, y, S('#3a4a8a'));
    }
  }
}
const PipestoneCookScene = { ...CookScene, id: 'cook-pipestone', ct: 0, ground: pipestoneCkGround };

// ---------- SITTING OUT THE STORM (Pipestone's own task) ----------
// A thunderstorm comes across the bay, so you rig the tarp between two jack pines at the ledge's edge and
// sit under it on the pack with a hot drink. A dark shelf of cloud, rain shafts sweeping over the water,
// whitecaps, and lightning striking the far shore; a pot set out on the rock catches the rain, and the canoe
// is flipped further along the ledge. It's a storm whatever the weather. The break: the storm moves off,
// you step out to the tarp's edge, and in daylight a rainbow comes out over the bay.
const STORM = {
  HZ: 100,
  tarp: { R0: [34, 92], R1: [112, 95], F0: [26, 113], F1: [120, 116], K0: [40, 134], K1: [106, 136], sag: 3, dripY: 158 },
  seat: [58, 122],                                   // the sitter's sprite top-left, on the pack
  pot: [150, 0],
};
const ledgeTop = (x) => 146 + x * 0.05 + Math.sin(x * 0.05) * 2;
STORM.pot[1] = Math.round(ledgeTop(STORM.pot[0])) + 6;
// the strike due now, if any: every P seconds at a new spot on the far shore, flickering twice
function stormStrike(t, P) {
  const k = Math.floor(t / P), p = t - k * P;
  if (p > 0.6) return null;
  const r = rng(700 + k);
  return { k, p, x: 20 + r() * 280, on: p < 0.12 || (p > 0.2 && p < 0.3) };
}
function lightningBolt(ctx, L, s, y0, y1) {
  const r = rng(900 + s.k), pts = [[s.x, y0]];
  while (pts[pts.length - 1][1] < y1) { const [x, y] = pts[pts.length - 1]; pts.push([x + (r() - 0.5) * 7, Math.min(y1, y + 2 + r() * 4)]); }
  const glow = 'rgba(190,190,255,0.3)', core = '#f6f4ff';
  for (let i = 1; i < pts.length; i++) { line(ctx, pts[i - 1][0] - 1, pts[i - 1][1], pts[i][0] - 1, pts[i][1], glow); line(ctx, pts[i - 1][0] + 1, pts[i - 1][1], pts[i][0] + 1, pts[i][1], glow); }
  for (let i = 1; i < pts.length; i++) line(ctx, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], core);
  for (let b = 0; b < 2; b++) {                                         // a fork or two off the main bolt
    let [x, y] = pts[2 + Math.floor(r() * (pts.length - 4))]; const dir = r() < 0.5 ? -1 : 1;
    for (let i = 0; i < 4; i++) { const nx = x + dir * (2 + r() * 4), ny = y + 2 + r() * 3; line(ctx, x, y, nx, ny, 'rgba(230,228,255,0.7)'); x = nx; y = ny; }
  }
}
const StormScene = {
  id: 'storm-pipestone',
  wx: 'rain',                                        // the storm comes whatever the weather
  water: [STORM.HZ + 1, 160],
  audio: (game) => ({ wind: 0.2, thunder: game && game.phase === 'short' ? 0.4 : 1 }),
  build(L) {
    setRim(L);
    const S = L.S, HZ = STORM.HZ, base = makeLayer(), back = makeLayer(), front = makeLayer(), r = rng(131), T = STORM.tarp;
    drawSky(base.x, L, HZ + 1);
    // the storm's shelf cloud: a dark, heavy mass over the top, ragged scud hanging off its underside,
    // and under it a paler band of sky low over the far shore
    const shelf = (x) => 46 + 8 * Math.sin(x * 0.03 + 1) + 4 * Math.sin(x * 0.11);
    for (let x = 0; x < W; x++) { const e = shelf(x); for (let y = 0; y < e + 6; y++) { const u = y / e; px(base.x, x, y, rgba(S('#1c1f26'), y > e ? 0.5 * (1 - (y - e) / 6) : 0.92 - 0.3 * u * u)); } }
    for (let i = 0; i < 60; i++) { const x = r() * W; ellipseFill(base.x, x, shelf(x) + 2 + r() * 3, 5 + r() * 9, 1.5 + r() * 2, rgba(S('#3a3f48'), 0.7), r, 1.5); }
    for (let i = 0; i < 16; i++) { const x = r() * W, y = shelf(x) + 12 + r() * 20; ellipseFill(base.x, x, y, 10 + r() * 14, 2 + r() * 2, rgba(S('#3a3f48'), 0.18), r, 3); }   // soft wisps of scud
    ridge(base.x, L, 9, HZ, 86, 93, 0.9);
    farShore(base.x, L, rng(132), -4, 330, HZ + 1, 3, 8, 0.74);
    mistBand(base.x, L, HZ - 10, 11, 0.35);
    drawWater(base.x, L, HZ + 1, 33);
    // the pelican island out in the bay
    const one = makeLayer(), dI = 0.6, SI = (h) => S(h, dI);
    const iTops = [];
    for (let x = 186; x < 240; x++) { const hh = Math.min(4, Math.round(Math.min(x - 186, 240 - x) * 0.3 + r() * 1.5)); iTops.push(hh > 0 ? 110 - hh : undefined); if (hh > 0) rockSkip(r); }
    rockBand(one.x, S, 186, iTops, 111, dI, 133);
    pineTree(one.x, S, r, { x: 204, base: 108, h: 26, tw: 1, depth: dI, lean: 0.3, spread: 1, low: 0.55, clumps: 5 });
    spruceTree(one.x, S, r, { x: 220, base: 108, h: 11, w: 3, depth: dI, phase: 2 });
    reflect(base.x, one.c, 111, L, 0.45);
    base.x.drawImage(one.c, 0, 0);
    reflect(base.x, base.c, HZ + 1, L, 0.4);

    // the ledge: bare granite, wet and shining out in the rain, dry under the tarp
    const b = back.x;
    granite(b, S, r, -2, W + 2, ledgeTop, H, { slope: 0.1 });
    for (let x = 0; x < W; x++) px(b, x, Math.round(ledgeTop(x)), S(P.graniteL));
    for (const [x, y, rx] of [[176, 166, 10], [222, 172, 7], [292, 168, 12]]) { ellipseFill(b, x, y, rx, 2, rgba(rgb2hex(L.waterTop), 0.85), r, 1); rect(b, x - rx + 3, y - 1, rx, 1, rgba(S('#e8eef4'), 0.25)); }
    ellipseFill(b, 72, 150, 44, 6, 'rgba(10,10,14,0.22)', r, 2);       // the dry patch under the tarp
    for (let i = 0; i < 30; i++) { const x = r() * W, y = ledgeTop(x) + 2 + r() * 30; if (Math.abs(x - 72) > 46) ellipseFill(b, x, y, 2 + r() * 3, 1, S(r() < 0.5 ? P.lichen : '#c8803a'), r, 1); }
    // two jack pines hold the ridgeline: one tall at the left, one leaning out over the bay
    pineTree(b, S, r, { x: 14, base: Math.round(ledgeTop(14)), h: 150, tw: 4, lean: 0.04, spread: 1.4, low: 0.42, clumps: 12, fluff: 2 });
    pineTree(b, S, r, { x: 134, base: Math.round(ledgeTop(134)), h: 96, tw: 3, lean: 0.22, spread: 1.3, low: 0.45, clumps: 10, fluff: 2 });
    const rope = S('#d8cfb4');
    line(b, 15, 88, T.R0[0], T.R0[1], rope); line(b, T.R1[0], T.R1[1], 138, 92, rope);
    drawTarp(b, S, T);
    line(b, T.F0[0], T.F0[1], 18, ledgeTop(18) + 2, rope); line(b, T.F1[0], T.F1[1], 128, ledgeTop(128) + 2, rope);   // guylines
    duluthPack(b, S, 56, 150);
    duluthPack(b, S, 88, 148);
    line(b, 100, 128, 104, 150, S('#8a6a40')); rect(b, 98, 124, 3, 5, S('#8a6a40'));   // a paddle leaned on the far pack
    const [px0, py0] = STORM.pot;
    rect(b, px0 - 3, py0 - 4, 7, 4, S('#6a6e74')); rect(b, px0 - 3, py0 - 4, 7, 1, S('#9aa0a8'));   // the pot out catching rain
    groundCanoe(b, S, 258, Math.round(ledgeTop(258)) + 8, 62);
    const shelter = { x0: T.F0[0], x1: T.F1[0], top: (x) => tarpFront(x, T) - 16, y1: T.dripY };
    return Object.assign({ base, back, front, shelter }, buildOverlays(L));
  },
  draw(ctx, layers, L, t, game) {
    const S = L.S, rest = game && game.phase === 'short', HZ = STORM.HZ, [sx, sy] = STORM.seat;
    ctx.drawImage(layers.base.c, 0, 0);
    // on the break the storm moves off: light breaks through low in the west, and a rainbow comes out
    if (rest && !L.night) {
      const g = ctx.createLinearGradient(0, 40, 0, HZ); g.addColorStop(0, 'rgba(255,230,180,0)'); g.addColorStop(1, rgba(S('#f8e0a8'), 0.3));
      ctx.fillStyle = g; ctx.fillRect(0, 40, 170, HZ - 40);
      const cx = 236, cy = HZ + 40, cols = ['#e05040', '#f09040', '#f0e060', '#60c060', '#5090e0', '#7060c0'];
      cols.forEach((c, i) => { const rr = 118 - i * 1.5; ctx.fillStyle = rgba(c, 0.16); for (let x = cx - rr; x <= cx + rr; x++) { const y = Math.round(cy - Math.sqrt(Math.max(0, rr * rr - (x - cx) ** 2))); if (y < HZ) ctx.fillRect(Math.round(x), y, 1, 2); } });
    }
    // rain shafts sweeping across the bay
    ctx.save(); ctx.transform(1, 0, -0.2, 1, 0, 0);
    for (let i = 0; i < (rest ? 2 : 4); i++) {
      const cx = ((i * 113 + t * (3 + i)) % 440) - 60 + 0.2 * 36, w = 14 + (i % 2) * 10;
      const g = ctx.createLinearGradient(cx - w, 0, cx + w, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, rgba(S('#5a606c'), rest ? 0.14 : 0.24)); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(cx - w, 36, w * 2, HZ + 2 - 36);
    }
    ctx.restore();
    const s = stormStrike(t, rest ? 23 : 9);
    if (s && s.on && !rest) lightningBolt(ctx, L, s, 34, HZ + 1);
    waterFX(ctx, L, t, this.water[0], this.water[1]);
    whitecaps(ctx, L, t, 120, 104, 200, 36, rest ? 10 : 24);
    ctx.drawImage(layers.back.c, 0, 0);
    // rain hitting the pot and the puddles
    const [px0, py0] = STORM.pot;
    if (Math.floor(t * 6) % 3 === 0) px(ctx, px0 - 2 + Math.floor((t * 17) % 5), py0 - 4, rgba(S('#e8eef4'), 0.8));
    if (L.night) {                                                      // a headlamp under the tarp
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(sx + 12, sy + 8, 1, sx + 12, sy + 8, 26); g.addColorStop(0, 'rgba(255,200,130,0.22)'); g.addColorStop(1, 'rgba(255,200,130,0)');
      ctx.fillStyle = g; ctx.fillRect(sx - 16, sy - 20, 56, 56); ctx.restore();
    }
    if (rest) drawPerson(ctx, S, 112, Math.round(ledgeTop(118)) - 34, { rain: 'up', hands: { near: [13, 15], far: [11, 17] },
      front: (c, X, Y) => { rect(c, X + 13, Y + 13, 2, 3, S('#3e6e8e')); } });
    else sitter(ctx, L, sx, sy, t, { rain: 'down' });
    ctx.drawImage(layers.front.c, 0, 0);
    tarpDrips(ctx, L, t, STORM.tarp);
    finishScene(ctx, layers, L, t, this.water);
    // the flash lights up everything, then the dark comes back
    if (s && s.on) { ctx.fillStyle = `rgba(225,228,255,${rest ? 0.06 : L.night ? 0.32 : 0.2})`; ctx.fillRect(0, 0, W, H); }
  },
};

// ---------- PADDLING across Pipestone Bay ----------
// Big open water: the far shore is a thin line on the horizon with gaps of open water, and bare granite islands
// slide past, a few wind-bent pines on them, white pelicans resting on one and an eagle on a dead pine on
// another. No lily pads out here: whitecaps instead, and gulls overhead. A granite reef breaks the surface
// close by now and then. The paddling itself comes from PaddleScene.
const PipestonePaddleScene = {
  ...PaddleScene,
  id: 'paddle-pipestone',
  loons: null, rings: [], scroll: 0, speed: 0,
  audio: () => ({ wind: 0.12 }),
  build(L) {
    setRim(L);
    const S = L.S, HZ = PD.hz, MWL = PD.mwl;
    const base = makeLayer(), far = makeLayer(PD.far, H), mid = makeLayer(PD.mid, H), pads = makeLayer(PD.pads, H), near = makeLayer(PD.near, H), front = makeLayer(PD.front, H);
    drawSky(base.x, L, HZ + 1); drawCelestial(base.x, L); drawClouds(base.x, L, 5, 66, 37);
    ridge(base.x, L, 81, HZ, 86, 93, 0.9);
    mistBand(base.x, L, HZ - 12, 12, 0.3);
    drawWater(base.x, L, HZ + 1, 21);

    // the far shore: a thin line of spruce with open water between
    const fs = makeLayer(PD.far, H);
    tile3(PD.far, (off) => {
      const r = rng(94);
      for (const [a, b, lo, hi] of [[0, 150, 2, 5], [210, 330, 3, 6], [380, 520, 1, 4], [560, 640, 2, 5]]) farShore(fs.x, L, r, off + a, off + b, HZ + 1, lo, hi, 0.78);
    });
    reflect(far.x, fs.c, HZ + 2, L, 0.4, PD.far);
    far.x.drawImage(fs.c, 0, 0);

    // bare granite islands, a few wind-bent pines on them
    const ms = makeLayer(PD.mid, H), dM = 0.5;
    // a whaleback: low and rounded, the way the glacier left it
    const isle = (x0, x1, hgt, seed) => {
      const r = rng(seed), top = (x) => { const u = (x - x0) / (x1 - x0); return MWL - Math.round(hgt * Math.pow(Math.max(0, Math.sin(u * Math.PI)), 0.6) * (0.8 + 0.2 * Math.sin(x * 0.07 + seed)) + Math.sin(x * 0.23) * 0.6); };
      granite(ms.x, S, r, x0, x1, top, MWL + 1, { depth: dM, wet: MWL + 2 });
      return [r, (x) => top(Math.round(x)) + 2];          // and where a foot stands on it
    };
    let [r, on] = isle(40, 230, 9, 95);                           // the big one, a few pines blown into flags
    for (const [x, h, lean] of [[90, 50, 0.35], [130, 40, 0.45], [180, 30, 0.5]]) pineTree(ms.x, S, r, { x, base: on(x), h, tw: 2, depth: dM, spread: 0.9, low: 0.62, clumps: 6, lean, fluff: 1.6 });
    for (let i = 0; i < 6; i++) { const x = 70 + r() * 130; spruceTree(ms.x, S, r, { x, base: on(x), h: 10 + r() * 10, w: 3, depth: dM + 0.04, phase: i }); }
    [r, on] = isle(380, 450, 5, 96);                              // the pelicans' rock
    const pw = S('#f2f0ea', dM - 0.2), pb = S('#e0a040', dM - 0.2);
    for (const x of [392, 401, 412, 420, 434]) { const y = on(x + 2) - 2; rect(ms.x, x, y - 2, 4, 3, pw); rect(ms.x, x + 3, y - 4, 2, 2, pw); px(ms.x, x + 5, y - 3, pb); }
    [r, on] = isle(620, 700, 7, 97);                              // a dead pine with the eagle on it
    snag(ms.x, S, r, { x: 660, base: on(660), h: 44, lean: -0.05, tw: 2, depth: dM, branches: 5 });
    perchedEagle(ms.x, L, 659, on(660) - 47, dM);
    isle(820, 900, 4, 98);
    reflect(mid.x, ms.c, MWL + 1, L, 0.45, PD.mid);
    mid.x.drawImage(ms.c, 0, 0);

    // near: a shoal showing through the water
    const rn = rng(99), sub = rgba(mixHex(S(P.graniteD), '#1a2830', 0.5), 0.5);
    ellipseFill(near.x, 420, 170, 30, 7, sub, rn, 2);
    ellipseFill(near.x, 470, 176, 16, 4, sub, rn, 1.5);

    // foreground: a granite reef just breaking the surface, waves washing over it, a gull standing on it
    const f = front.x, rf = rng(100), dk = (h, k = 0.55) => mixHex(S(h), '#0a0d12', k);
    for (const [cx, rx] of [[520, 52], [590, 24]]) {
      ellipseFill(f, cx, 190, rx, 16, dk(P.graniteD, 0.4), rf, 2);
      ellipseFill(f, cx - 4, 188, rx * 0.8, 12, dk(P.granite, 0.3), rf, 2);
      ellipseFill(f, cx - 10, 177, rx * 0.45, 3, dk(P.graniteL, 0.25), rf, 1.5);
    }
    rect(f, 460, 181, 160, H - 181, 'rgba(18,30,40,0.5)');
    for (let i = 0; i < 60; i++) px(f, 462 + rf() * 156, 180 - (rf() < 0.4 ? 1 : 0), 'rgba(236,242,246,0.6)');   // foam along the rock
    const g = dk('#eef0f2', 0.15), gD = dk('#8a9098', 0.3);
    rect(f, 506, 168, 7, 4, g); rect(f, 504, 168, 3, 2, gD); rect(f, 511, 165, 3, 3, g); px(f, 514, 166, dk('#d8a838', 0.2)); line(f, 508, 172, 508, 174, dk('#d8a838', 0.3));
    return Object.assign({ base, far, mid, pads, near, front }, buildOverlays(L));
  },
  // whitecaps out on the open water, sliding past faster the nearer they are
  onWater(ctx, L, t, sc) {
    const cap = rgba(L.S('#f0f4f6'), 0.85);
    ctx.fillStyle = cap;
    for (let i = 0; i < 44; i++) {
      const ph = (t * 0.25 + hashF(i)) % 1;
      if (ph > 0.55) continue;
      const y = 102 + Math.floor(hashF(i * 3.7) * 76), f = 0.08 + ((y - 100) / 80) * 0.92;
      const x = ((((hashF(i * 1.9) * 360 - sc * f + ph * 6) % 360) + 360) % 360) - 20;
      ctx.fillRect(Math.round(x), y, 1 + Math.round(Math.sin((Math.PI * ph) / 0.55) * (2 + (y - 102) / 16)), 1);
    }
  },
  wildlife(ctx, L, t, dt, sc) {
    this.drawLoons(ctx, L, dt, sc);
    gulls(ctx, L, t, 34);
    pelicanLine(ctx, L, t, 50);
  },
};
