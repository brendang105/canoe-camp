'use strict';
// Pipestone Bay, the trip's third stop. Camp is on a granite ledge high over the open bay: the first camp
// with a real horizon, whitecaps out on the water and gulls overhead. A rocky island sits off the ledge,
// where white pelicans rest, with a lower spruce island further out. The rock has lichen, moss in its
// cracks, blueberry and juniper, a rain pool and a big boulder the glacier left. Camp looks lived in:
// laundry on a line between the jack pines, life jackets drying, split wood stacked and a water bag on the
// spruce. A big jack pine frames the right side. There's no tarp on the ledge: in rain you sit it out in
// your rain gear. Canoe fishing is out on the bay, with the wind-swept point and its eagle on one side and
// the ledge camp on the other. Cooking is on the bare granite at the ledge's edge, with the bay below.
// Pipestone's own task, in place of shore fishing, is reading on a boulder down the shore from camp.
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
// a merganser hen (lead) or one of her ducklings
function merganser(ctx, L, x, y, lead) {
  const S = (h) => L.S(h, 0.2);
  if (lead) { rect(ctx, x, y - 2, 6, 2, S('#8a8a8a')); rect(ctx, x + 5, y - 4, 2, 2, S('#a04a2a')); px(ctx, x + 4, y - 4, S('#a04a2a')); px(ctx, x + 7, y - 3, S('#c86a3a')); }
  else { rect(ctx, x, y - 1, 3, 1, S('#7a6a5a')); px(ctx, x + 2, y - 2, S('#8a5a3a')); }
  ctx.fillStyle = rgba(L.S('#dfe8ee'), 0.3); ctx.fillRect(x - (lead ? 4 : 2), y, lead ? 3 : 2, 1);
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
      for (let x = x0; x < x1; x++) { const hh = Math.min(5, Math.round(Math.min(x - x0, x1 - x) * 0.3 + ri() * 1.5)); if (hh > 0) rect(one.x, x, wl - hh, 1, hh + 1, SI(ri() < 0.3 ? P.graniteL : ri() < 0.6 ? P.granite : P.graniteD)); }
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
    if (!L.night) { const mx = 330 - loopX(t, 4, 0, 140); merganser(ctx, L, mx, 160, true); for (let k = 1; k <= 4; k++) merganser(ctx, L, mx + 6 + k * 5, 160 + (k % 2), false); }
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
// Open water to a low horizon. On the left the wind-swept point, its pines bent away from the bay and an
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
    for (let x = 150; x < 206; x++) { const hh = Math.min(4, Math.round(Math.min(x - 150, 206 - x) * 0.3 + rm() * 1.5)); if (hh > 0) rect(mi.x, x, 103 - hh, 1, hh + 1, SM(rm() < 0.3 ? P.graniteL : rm() < 0.6 ? P.granite : P.graniteD)); }
    pineTree(mi.x, S, rm, { x: 168, base: 101, h: 30, tw: 1, depth: dM, lean: -0.35, spread: 1.1, low: 0.55, clumps: 6 });
    pineTree(mi.x, S, rm, { x: 186, base: 101, h: 22, tw: 1, depth: dM, lean: -0.3, spread: 0.9, low: 0.5, clumps: 5 });
    spruceTree(mi.x, S, rm, { x: 177, base: 101, h: 12, w: 4, depth: dM, phase: 2 });
    for (const [x, y] of [[192, 101], [196, 102]]) { rect(mi.x, x, y - 1, 3, 1, SM('#f4f2ec')); px(mi.x, x + 3, y - 1, SM('#e09a40')); }
    reflect(base.x, mi.c, 104, L, 0.45);
    base.x.drawImage(mi.c, 0, 0);

    // left: the wind-swept point
    const ls = makeLayer(), rl = rng(94), dL = 0.44, SL = (h) => S(h, dL);
    for (let x = -4; x < 128; x++) {
      const top = ISLE_WL + 2 - (x > 100 ? Math.max(0, Math.round(5 - (x - 100) / 5)) : 5 + Math.round(Math.sin(x * 0.12) * 1.5 + rl()));
      rect(ls.x, x, top, 1, ISLE_WL + 2 - top + 1, SL(rl() < 0.3 ? P.graniteL : rl() < 0.6 ? P.granite : P.graniteD));
    }
    mixedForest(ls.x, L, rl, -4, 60, ISLE_WL - 2, 10, 22, dL, 20);
    for (const [x, h, lean] of [[30, 66, -0.3], [56, 52, -0.4], [78, 40, -0.45]]) pineTree(ls.x, S, rl, { x, base: ISLE_WL - 2, h, tw: 2, depth: dL, lean, spread: 1.3, low: 0.5, clumps: 8, fluff: 1.8 });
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
    const f = front.x, rf = rng(96), dk = (h, k = 0.55) => mixHex(S(h), '#0a0d12', k);
    line(f, -6, 4, 84, 16, dk(P.trunkD), 3);
    for (let k = 0; k < 9; k++) { const cx = 2 + k * 9.5, cy = 6 + k * 1.3 + (k % 2) * 3; clump(f, rf, cx, cy, 8 - k * 0.4, 3.4, dk(P.pineD, 0.6), dk(P.pine), dk(P.pineL, 0.45)); }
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

// ---------- READING ON THE ROCK (Pipestone's own task) ----------
// Down the shore from camp: a big boulder the glacier left on a granite shelf at the water's edge, a jack
// pine leaning over it. You sit up on the boulder and read, a page turning now and then, looking out over
// the bay to the pelican island, with the ledge camp small along the shore, its smoke going up from the
// woods. The break: the book goes face down on the rock and you sit and watch the bay. In rain it's hood up
// and the book tucked in close; at night a headlamp lights the page.
const ROCK = { x: 108, y: 96, book: [84, 121], smoke: [286, 94] };   // the reader's sprite top-left, the book on the break, camp's fire
const shelfTop = (x) => 126 + x * 0.13 + Math.sin(x * 0.08) * 1.5;
const RockReadingScene = {
  id: 'rock-pipestone',
  water: [99, 180],
  audio: () => ({ open: true, wind: 0.12 }),
  build(L) {
    setRim(L);
    const S = L.S, HZ = 98, base = makeLayer(), far = makeLayer(), back = makeLayer(), front = makeLayer(), r = rng(121);
    drawSky(base.x, L, HZ + 1); drawCelestial(base.x, L); drawClouds(base.x, L, 4, 66, 19);
    ridge(base.x, L, 9, HZ, 86, 93, 0.9);
    farShore(base.x, L, rng(122), 0, 120, HZ + 1, 3, 7, 0.74);
    mistBand(base.x, L, HZ - 10, 11, 0.3);
    drawWater(base.x, L, HZ + 1, 23);
    reflect(base.x, base.c, HZ + 1, L, 0.4);

    // out in the bay: the pelican island, and along the shore to the right the ledge camp in its woods
    const ri = rng(123), one = makeLayer(), dI = 0.6, SI = (h) => S(h, dI);
    for (let x = 148; x < 200; x++) { const hh = Math.min(4, Math.round(Math.min(x - 148, 200 - x) * 0.3 + ri() * 1.5)); if (hh > 0) rect(one.x, x, 106 - hh, 1, hh + 1, SI(ri() < 0.3 ? P.graniteL : ri() < 0.6 ? P.granite : P.graniteD)); }
    pineTree(one.x, S, ri, { x: 166, base: 104, h: 24, tw: 1, depth: dI, lean: -0.35, spread: 1, low: 0.55, clumps: 5 });
    spruceTree(one.x, S, ri, { x: 178, base: 104, h: 10, w: 3, depth: dI, phase: 2 });
    for (const [x, y] of [[186, 104], [191, 105]]) { rect(one.x, x, y - 1, 3, 1, SI('#f4f2ec')); px(one.x, x + 3, y - 1, SI('#e09a40')); }
    reflect(base.x, one.c, 107, L, 0.45);
    far.x.drawImage(one.c, 0, 0);
    const cp = makeLayer(), dC = 0.48, SC = (h) => S(h, dC);
    const ctop = (x) => 100 - Math.min(1, (x - 226) / 14) * 5 + Math.sin(x * 0.1) * 0.6;
    mixedForest(cp.x, L, ri, 232, 330, 99, 12, 30, 0.52, 20);
    for (const x of [244, 262, 300, 316]) spruceTree(cp.x, S, ri, { x, base: 98, h: 20 + ri() * 12, w: 5, depth: dC, phase: x % 4 });
    granite(cp.x, SC, ri, 226, W, ctop, 106, { slope: 0.1 });
    pineTree(cp.x, S, ri, { x: 252, base: 96, h: 40, tw: 1, depth: dC, lean: -0.35, spread: 1, low: 0.5, clumps: 6 });
    pineTree(cp.x, S, ri, { x: 296, base: 96, h: 46, tw: 1, depth: dC, lean: -0.2, spread: 1.1, low: 0.5, clumps: 7 });
    drawTent(cp.x, SC, 270, 96, 12, 6);
    reflect(base.x, cp.c, 107, L, 0.45);
    far.x.drawImage(cp.c, 0, 0);

    // the granite shelf, sloping into the water, the jack pine leaning out from a crack behind the boulder
    const b = back.x;
    pineTree(b, S, r, { x: 82, base: Math.round(shelfTop(82)) + 1, h: 128, tw: 3, lean: 0.32, spread: 1.5, low: 0.52, clumps: 12, fluff: 2.1 });
    granite(b, S, r, -2, 214, shelfTop, H, { slope: 0.12 });
    for (let x = 200; x < 214; x++) for (let y = Math.round(shelfTop(x)); y < H; y++) if (r() < 0.5) px(b, x, y, S('#3a363e'));
    for (let i = 0; i < 50; i++) { const x = 4 + r() * 196, y = shelfTop(x) + 3 + r() * (H - shelfTop(x) - 4), s = 1.2 + r() * 2.4; ellipseFill(b, x, y, s, s * 0.6, S(r() < 0.45 ? P.lichen : r() < 0.5 ? P.lichenD : '#c8803a'), r, 1.4); }
    for (let i = 0; i < 8; i++) { const x = 6 + r() * 190; ellipseFill(b, x, shelfTop(x) + 2 + r() * 4, 4 + r() * 5, 1.4, S(r() < 0.5 ? P.moss : '#6a8a46'), r, 1.5); }
    // the boulder: rounded, lit from above, lichen on its shoulders and a crack down its face
    const bx = 116, by = 138;
    ellipseFill(b, bx + 2, by + 16, 40, 6, S('#2e2a30'), r, 2);                                     // its shadow on the shelf
    ellipseFill(b, bx, by, 36, 22, S(P.graniteD), r, 2);
    ellipseFill(b, bx - 2, by - 2, 33, 19, S(P.granite), r, 2);
    ellipseFill(b, bx - 6, by - 12, 22, 7, S(P.graniteL), r, 2);
    for (let i = 0; i < 18; i++) { const a = Math.PI * (1.05 + r() * 0.9), rr = 0.6 + r() * 0.35; ellipseFill(b, bx + Math.cos(a) * 34 * rr, by + Math.sin(a) * 20 * rr, 1.5 + r() * 2, 1, S(r() < 0.5 ? P.lichen : '#c8803a'), r, 1); }
    for (let y = by - 8, x = bx + 14; y < by + 18; y++) { x += Math.round((r() - 0.4) * 1.2); px(b, x, y, S('#3a363e')); }
    // blueberry and juniper in the cracks, a few cones
    for (const [x, w] of [[36, 8], [166, 6]]) for (let i = 0; i < w; i++) { const cx = x + (r() - 0.5) * w * 1.4, cy = shelfTop(x) + 2 - r() * 3; ellipseFill(b, cx, cy, 2, 1.4, S(r() < 0.4 ? P.leafD : P.leaf)); if (r() < 0.3) px(b, cx + 1, cy, S('#3a4a8a')); }
    for (let i = 0; i < 4; i++) clump(b, r, 18 + i * 7 + r() * 3, shelfTop(20) + 3 + r() * 2, 4 + r() * 2, 1.6, S('#2a4440'), S('#46655e'), S('#7a968c'), true);
    for (const x of [56, 150, 176]) rect(b, x, Math.round(shelfTop(x)) + 2, 2, 3, S('#6a4224'));

    // front: juniper along the bottom, two boulders in the shallows on the right
    const f = front.x, rf = rng(124), dk = (h, d) => mixHex(S(h, d), '#0b0d14', 0.45);
    for (let x = -6; x < 90; x += 5 + rf() * 4) clump(f, rf, x, 177 + rf() * 4, 6 + rf() * 4, 3, dk('#2a4440'), dk('#46655e'), dk('#7a968c'), true);
    for (const [x, y, w, h] of [[262, 176, 28, 12], [300, 170, 20, 9]]) {
      ellipseFill(f, x, y, w / 2, h / 2, dk(P.graniteD), rf, 2); ellipseFill(f, x - 2, y - 2, w / 2 - 3, h / 2 - 2, dk(P.granite), rf, 2);
    }
    frameFoliage(f, L, rng(125), true, false);
    return Object.assign({ base, far, back, front }, buildOverlays(L));
  },
  draw(ctx, layers, L, t, game) {
    const S = L.S, wet = !!L.wx.rain, rest = game && game.phase === 'short', reading = !rest && game && game.running && !game.paused;
    ctx.drawImage(layers.base.c, 0, 0);
    waterFX(ctx, L, t, this.water[0], this.water[1]);
    whitecaps(ctx, L, t, 130, 100, 190, 50, 18);
    ctx.drawImage(layers.far.c, 0, 0);
    // smoke from the fire back at camp
    if (L.night && !wet) { const fl = 0.5 + 0.2 * Math.sin(t * 7); ctx.fillStyle = rgba('#ffb060', fl); ctx.fillRect(ROCK.smoke[0], ROCK.smoke[1] + 2, 2, 1); ctx.fillStyle = rgba('#ff9040', fl * 0.3); ctx.fillRect(ROCK.smoke[0] - 1, ROCK.smoke[1] + 12, 4, 1); }   // camp's fire across the water, and its glint
    if (!wet) for (let i = 0; i < 6; i++) { const p = ((t * 0.18 + i / 6) % 1); ctx.fillStyle = rgba(S('#d8d8d8'), 0.35 * (1 - p)); ctx.fillRect(Math.round(ROCK.smoke[0] + Math.sin(t * 0.6 + i) * 1.5 + p * 6), Math.round(ROCK.smoke[1] - p * 26), 2, 2); }
    pelicanLine(ctx, L, t, 80);
    gulls(ctx, L, t, 32);
    if (!L.night) { const mx = 330 - loopX(t, 4, 0, 110); merganser(ctx, L, mx, 156, true); for (let k = 1; k <= 3; k++) merganser(ctx, L, mx + 6 + k * 5, 156 + (k % 2), false); }
    ctx.drawImage(layers.back.c, 0, 0);
    // water lapping at the foot of the shelf
    for (let k = 0; k < 4; k++) { const y = Math.round(shelfTop(206)) + 4 + k * 6, sw = Math.round(Math.sin(t * 1.4 + k) * 2); ctx.fillStyle = rgba(S('#e8f0f4'), 0.35); ctx.fillRect(214 + sw, y, 4 + k, 1); }
    const { x: X, y: Y } = ROCK, rain = wet ? 'up' : null;
    if (!rest) {
      const pageTurn = reading && (t % 12) < 0.5;
      drawPerson(ctx, S, X, Y, {
        feet: { near: [17, 27], far: [14, 27] }, hands: { near: [14, 12], far: [12, 13] }, rain,
        front: (c, X0, Y0) => {
          rect(c, X0 + 11, Y0 + 10, 7, 5, S('#7a2e24'));                          // the book, open on your knees
          rect(c, X0 + 12, Y0 + 10, 5, 4, S('#ece2c8')); px(c, X0 + 14, Y0 + 10, S('#bcae94')); px(c, X0 + 14, Y0 + 11, S('#bcae94'));
          if (pageTurn) rect(c, X0 + 15 - Math.floor((t % 0.5) * 8), Y0 + 9, 2, 2, S('#ffffff'));
        },
      });
      if (L.night) {                                                       // a headlamp on the page
        rect(ctx, X + 10, Y + 2, 1, 1, '#fff6d0');
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(X + 14, Y + 12, 1, X + 14, Y + 12, 12); g.addColorStop(0, 'rgba(255,230,170,0.35)'); g.addColorStop(1, 'rgba(255,230,170,0)');
        ctx.fillStyle = g; ctx.fillRect(X, Y, 28, 26); ctx.restore();
      }
    } else {
      // the break: book face down on the rock beside you, arms round your knees, watching the bay
      const [bx, by] = ROCK.book;
      rect(ctx, bx, by, 8, 2, S('#7a2e24')); px(ctx, bx + 3, by - 1, S('#7a2e24')); px(ctx, bx + 4, by - 1, S('#7a2e24')); px(ctx, bx, by + 2, S('#ece2c8'));
      drawPerson(ctx, S, X, Y + 1, { feet: { near: [15, 26], far: [13, 26] }, hands: { near: [15, 19], far: [14, 20] }, rain });
    }
    ctx.drawImage(layers.front.c, 0, 0);
    finishScene(ctx, layers, L, t, this.water);
  },
};
