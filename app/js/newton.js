'use strict';
// Newton Lake, the trip's second stop. Camp is on a pine flat at the tip of a point: a dry floor of
// dirt and needles under tall red pines, a hammock between two trunks, the food pack hung high and the
// canoe turned over on two logs. Canoe fishing drifts the narrows below the falls, cooking happens on
// the pine flat's floor, and Newton has its own task: reading in the hammock (in place of shore fishing).
// In rain a tarp goes up over the camp, and another over the hammock.

const NEWTON = {
  fire: [236, 162], fireS: 0.7,
  seat: [200, 137],                                  // the sitter's sprite top-left, on the log
  tent: { x: 74, base: 168, w: 74, h: 38 },
  // A-frame between the two near red pines, over the log seat and the hammock
  tarp: { R0: [176, 98], R1: [230, 99], F0: [168, 118], F1: [238, 120], K0: [180, 138], K1: [226, 139], sag: 3, dripY: 160 },
  // over the hammock in 'porch mode': near side out high and shallow so you can see in, far side staked low behind
  hammockTarp: { R0: [104, 76], R1: [218, 77], F0: [96, 92], F1: [226, 94], K0: [110, 136], K1: [210, 137], sag: 3, dripY: 150 },
  bark: ['#8a5038', '#5a3024', '#b0704e'],           // red pine bark for the pines seen from the water
};

// ---------- shared camp pieces ----------
// The fire ring: back stones and fire bed into `b`, grate and front stones into `f`.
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
function campFire(ctx, L, t, cx, cy, s, power = 1) {
  if (L.wx.rain) { wetEmbers(ctx, cx, cy + 2, t); return; }
  drawFire(ctx, cx, cy + 2, 13 * s / 0.78, power, t, s);
}
function fireAfter(ctx, L, t, cx, cy, s, power = 1) {
  if (L.wx.rain) { wetSmoke(ctx, L, cx, cy - 2, t); return; }
  smoke(ctx, L, cx, cy - 10, t, power < 1 ? 0.6 : 1);
  fireGlow(ctx, cx, cy - 3, L, t, 0.85 * power);
}
// sitting on a log or rock whose top is at y + 19, with a mug of coffee (or a book)
function sitter(ctx, L, x, y, t, o = {}) {
  const S = L.S, steamT = t % 3;
  drawPerson(ctx, S, x, y, {
    feet: o.feet || { near: [16, 27], far: [13, 27] },
    hands: o.hands || { near: [13, 14], far: [11, 16] },
    rain: o.rain !== undefined ? o.rain : L.wx.rain ? 'up' : null,
    front: o.book ? (c, X, Y) => { rect(c, X + 12, Y + 11, 5, 4, S('#7a2e24')); rect(c, X + 13, Y + 11, 3, 3, S('#ece2c8')); }
      : (c, X, Y) => { rect(c, X + 14, Y + 12, 2, 3, S('#3e6e8e')); px(c, X + 14, Y + 12, S('#9cc0d8')); if (steamT < 2) px(c, X + 15 + Math.round(Math.sin(t * 2)), Y + 10 - Math.floor(steamT * 2), 'rgba(235,235,235,0.5)'); },
  });
}
// a bird flapping (the osprey): wings up every third beat, an optional pale underside
function flyer(ctx, col, x, y, t, span = 5, under) {
  const up = Math.floor(t * 3) % 3 === 0;
  x = Math.round(x); y = Math.round(y);
  ctx.fillStyle = col;
  for (let i = 1; i <= span; i++) { const dy = up ? -Math.round(i * 0.6) : (i < span * 0.5 ? -1 : 0); ctx.fillRect(x - i, y + dy, 1, 1); ctx.fillRect(x + i, y + dy, 1, 1); }
  ctx.fillRect(x, y, 1, 2);
  if (under) { ctx.fillStyle = under; ctx.fillRect(x, y, 1, 1); }
}
// sun flecks drifting on the floor under the pines
function sunFlecks(ctx, L, t, n, xAt, yAt) {
  if (!L.sun.vis) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const c = L.sun.col.map(Math.round);
  for (let i = 0; i < n; i++) ellipseFill(ctx, xAt(i), yAt(i), 4 + (i % 3), 1.5, `rgba(${c},0.1)`);
  ctx.restore();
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

// ---------- CAMP (home + long break) ----------
const NewtonCampScene = {
  id: 'camp-newton',
  water: [105, 140],
  build(L) {
    setRim(L);
    const S = L.S, HZ = 104, base = makeLayer(), back = makeLayer(), front = makeLayer(), r = rng(12);
    const wet = !!L.wx.rain, T = NEWTON.tarp;
    drawSky(base.x, L, HZ + 1); drawCelestial(base.x, L); drawClouds(base.x, L, 4, 60, 13);
    ridge(base.x, L, 5, HZ, 72, 88, 0.88); mistBand(base.x, L, 76, HZ - 76, 0.28);
    mixedForest(base.x, L, rng(41), -4, 330, HZ + 1, 6, 16, 0.68);
    mistBand(base.x, L, HZ - 8, 9, 0.28);                          // soften the far trees' feet along the shore
    drawWater(base.x, L, HZ + 2, 9);
    reflect(base.x, base.c, HZ + 2, L, 0.45);
    const b = back.x;
    const topAt = needleFloor(b, S, r, [[0, 128], [90, 131], [170, 134], [250, 132], [300, 126], [320, 122]]);
    // two trunks behind the camp: one thin and young, one old with a broken top limb
    redPineTrunk(b, L, rng(301), { x: 30, w: 9, base: Math.round(topAt(30)) + 18, dark: 0.14, limbs: [[14, 1, 24], [38, -1, 12], [62, 1, 9]] });
    redPineTrunk(b, L, rng(302), { x: 112, w: 6, base: Math.round(topAt(112)) + 18, dark: 0.2, limbs: [[26, -1, 16], [44, 1, 20], [70, -1, 7]] });
    // the dead pine at the tip with the osprey nest, and a spruce
    snag(b, S, r, { x: 292, base: 127, h: 74, lean: 0.06, tw: 2, branches: 6 });
    ellipseFill(b, 297, 54, 7, 3, S('#4a3626'), r, 1.5); for (let i = 0; i < 14; i++) line(b, 290 + r() * 14, 52 + r() * 4, 291 + r() * 14, 55 + r() * 3, S(r() < 0.5 ? '#6a5240' : '#2e2218'));
    spruceTree(b, S, r, { x: 262, base: 130, h: 40, w: 9, phase: 1 });
    bush(b, S, r, 140, topAt(140) + 3, 18, 7);
    // the tall red pines, each with its own limbs: long and short, both sides, at different heights
    const limbs = { 64: [[8, 1, 26], [30, -1, 14], [52, 1, 8]], 160: [[18, -1, 22], [22, 1, 16], [46, 1, 10], [66, -1, 6]], 232: [[12, 1, 12], [34, -1, 24]] };
    for (const [x, w] of [[64, 10], [160, 13], [232, 8]]) redPineTrunk(b, L, rng(x), { x, w, base: Math.round(topAt(x)) + 18, dark: 0.1, limbs: limbs[x] });
    if (wet) drawTarp(b, S, T);
    // the hammock between the two near trunks
    const hc = S('#c0602e'), hcD = S('#8a3e1e'), rope = S('#c9c0a8');
    line(b, 173, 124, 182, 132, rope); line(b, 232, 124, 224, 132, rope);
    for (let x = 182; x <= 224; x++) { const u = (x - 182) / 42, y = Math.round(132 + Math.sin(Math.PI * u) * 9); px(b, x, y, hcD); px(b, x, y - 1, hc); px(b, x, y - 2, u > 0.15 && u < 0.85 ? hc : hcD); }
    const tn = NEWTON.tent;
    drawTent(b, S, tn.x, tn.base, tn.w, tn.h);
    fireRing(b, front.x, L, NEWTON.fire[0], NEWTON.fire[1], NEWTON.fireS);
    logSeat(b, S, 196, 156, 26, { tilt: 0.03, face: 'right' });
    // a low juniper mat on the right, and the canoe overturned on two short logs coming in from the edge
    const jD = S('#2a4440'), jM = S('#46655e'), jL = S('#7a968c'), berry = S('#9aaccc');
    for (let i = 0; i < 8; i++) { const x = 286 + i * 5 + r() * 3, y = 139 + r() * 3; clump(b, r, x, y, 5 + r() * 3, 2 + r(), jD, jM, jL, true); }
    for (let i = 0; i < 8; i++) px(b, 284 + r() * 36, 136 + r() * 6, berry);
    const gy = 158;
    for (const lx of [280, 308]) { rect(b, lx - 4, gy, 9, 4, S(P.trunk)); rect(b, lx - 4, gy, 9, 1, S(P.trunkL)); rect(b, lx - 4, gy + 4, 9, 1, S(P.trunkD)); rect(b, lx + 4, gy, 2, 4, S('#c49a6a')); }
    carriedCanoe(b, S, 314, gy, 104, 0);
    for (const [px0, lean] of [[292, -4], [298, -6]]) {                 // two paddles leaning on the hull
      line(b, px0, 166, px0 + lean, 145, S('#b8874e'));
      rect(b, px0 - 1, 160, 3, 7, S('#a0743e')); px(b, px0 - 1, 160, S('#c8a060'));
      rect(b, px0 + lean - 1, 144, 3, 1, S('#8a6038'));
    }
    redPineTrunk(front.x, L, rng(56), { x: -6, w: 16, base: 184, dark: 0.35, limbs: [[10, 1, 34], [56, 1, 18]] });
    const shelter = wet ? { x0: T.F0[0], x1: T.F1[0], top: (x) => tarpFront(x, T) - 18, y1: T.dripY } : null;
    return Object.assign({ base, back, front, shelter }, buildOverlays(L));
  },
  // the food pack hung high between the pine and the dead pine, swaying a little in the breeze
  drawFoodHang(ctx, L, t) {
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
  },
  draw(ctx, layers, L, t, mode) {
    const sleep = mode === 'sleep', wet = !!L.wx.rain, [fx, fy] = NEWTON.fire, fs = NEWTON.fireS, power = sleep ? 0.4 : 1;
    ctx.drawImage(layers.base.c, 0, 0);
    waterFX(ctx, L, t, this.water[0], this.water[1]);
    const a = t * 0.35;
    if (!L.night) flyer(ctx, L.S('#3a3430'), 250 + Math.cos(a) * 46, 34 + Math.sin(a) * 12, t, 6, L.S('#ece8e0'));   // the osprey over the narrows
    this.drawFoodHang(ctx, L, t);
    ctx.drawImage(layers.back.c, 0, 0);
    sunFlecks(ctx, L, t, 9, (i) => (i * 41 + Math.sin(t * 0.3 + i) * 4) % W, (i) => 140 + (i * 13) % 34);
    campFire(ctx, L, t, fx, fy, fs, power);
    // under the tarp in rain: hood down, hat on
    if (!sleep) sitter(ctx, L, NEWTON.seat[0], NEWTON.seat[1], t, { rain: wet ? 'down' : null });
    ctx.drawImage(layers.front.c, 0, 0);
    fireAfter(ctx, L, t, fx, fy, fs, power);
    if (wet) tarpDrips(ctx, L, t, NEWTON.tarp);
    if (sleep) {
      const tn = NEWTON.tent;
      for (let i = 0; i < 3; i++) {
        const ph = (t * 0.25 + i / 3) % 1, al = ph < 0.8 ? 0.85 : (1 - ph) * 4.25;
        drawText(ctx, 'Z', tn.x + tn.w / 2 + 4 + ph * 8 + Math.sin(ph * 6) * 2, tn.base - tn.h * 0.6 - ph * 22, `rgba(235,232,220,${al.toFixed(2)})`, { shadow: null });
      }
    }
    finishScene(ctx, layers, L, t, this.water);
  },
};

// ---------- CANOE FISHING on the narrows ----------
// The far shore is close, jack pines lean off a granite shore on the left with the falls' mist rising
// beyond it, and camp is in a small clearing under red pines to the right, a big forest climbing behind it.
// The fishing and paddling come from CanoeScene.
const NewtonCanoeScene = {
  ...CanoeScene,
  id: 'canoe-newton',
  st: newCastState(196, 130),
  angler: { x: 51, y: 129 },
  loons: null,
  audio: () => ({ falls: 0.14 }),                    // Newton Falls, faint, upstream past the left shore
  build(L) {
    setRim(L);
    const S = L.S, HZ = 92, base = makeLayer(), front = makeLayer(), wet = !!L.wx.rain;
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
    const lTops = [];
    for (let x = -4; x < 116; x++) { lTops.push(ISLE_WL - (x > 96 ? Math.max(0, Math.round(4 - (x - 96) / 5)) : 4 + Math.round(Math.sin(x * 0.15) * 1.5 + rl()))); rockSkip(rl); }
    rockBand(ls.x, S, -4, lTops, ISLE_WL + 1, dL, 241);
    mixedForest(ls.x, L, rl, -4, 90, ISLE_WL - 3, 12, 28, dL, 20);
    for (const [x, h, lean] of [[64, 52, 0.35], [84, 40, 0.5], [30, 60, 0.15]]) pineTree(ls.x, S, rl, { x, base: ISLE_WL - 3, h, tw: 2, depth: dL, lean, spread: 1.1, low: 0.5, clumps: 7, fluff: 1.7 });
    reflect(base.x, ls.c, ISLE_WL + 1, L);
    base.x.drawImage(ls.c, 0, 0);

    // right: camp in a small clearing under tall red pines, on the mainland: a big forest of spruce, pine and
    // birch climbs behind it and runs on off the right edge, in shadow at its foot
    const pt = makeLayer(), rp = rng(65), dP = 0.26, SP = (h) => S(h, dP), rw = rng(67);
    mixedForest(pt.x, L, rw, 168, 330, POINT_WL - 3, 40, 66, 0.5, 30);
    for (const [x, h] of [[190, 82], [222, 92], [258, 88], [300, 96]]) pineTree(pt.x, S, rw, { x, base: POINT_WL - 3, h, tw: 2, depth: 0.48, lean: 0.02, spread: 1.2, low: 0.6, clumps: 8, fluff: 1.8 });
    mixedForest(pt.x, L, rw, 170, 330, POINT_WL - 3, 26, 46, 0.44, 22);
    for (const [x, h, w] of [[184, 40, 7], [196, 58, 9], [246, 52, 8], [276, 66, 10], [322, 60, 9]]) spruceTree(pt.x, S, rw, { x, base: POINT_WL - 4, h, w, depth: 0.4, phase: x % 4 });
    mixedForest(pt.x, L, rw, 180, 330, POINT_WL - 3, 16, 30, 0.36, 12);
    for (const x of [200, 252, 308]) birchTree(pt.x, S, rw, { x, base: POINT_WL - 3, h: 40 + rw() * 10, depth: 0.36, clumps: 4 });
    for (let y = POINT_WL - 16; y < POINT_WL - 2; y++) { pt.x.fillStyle = rgba(S('#10160f'), 0.28 * (y - POINT_WL + 16) / 14); pt.x.fillRect(178, y, W - 178, 1); }   // shade under the trees
    for (let x = 176; x < W; x++) {
      const k = Math.min(1, (x - 176) / 18), gt = Math.round(POINT_WL - 1 - k * 4 - Math.sin(x * 0.2) * 0.7);
      rect(pt.x, x, gt, 1, POINT_WL - gt + 1, SP(rp() < 0.4 ? '#7a5a3c' : rp() < 0.5 ? '#a8743a' : '#5e442e'));   // needle and dirt bank
      px(pt.x, x, POINT_WL, SP(P.graniteD)); if (rp() < 0.4) px(pt.x, x, POINT_WL - 1, SP(P.granite));
    }
    snag(pt.x, S, rp, { x: 186, base: POINT_WL - 3, h: 52, lean: -0.06, tw: 1, depth: dP, branches: 5 });
    ellipseFill(pt.x, 188, POINT_WL - 54, 4, 2, SP('#4a3626'), rp, 1);            // the osprey nest
    spruceTree(pt.x, S, rp, { x: 300, base: 108, h: 40, w: 8, depth: dP, phase: 1 });
    for (const [x, h] of [[206, 128], [232, 140], [262, 134], [288, 146], [314, 130]]) pineTree(pt.x, S, rp, { x, base: 109, h, tw: 3, low: 0.62, clumps: 9, spread: 1.3, fluff: 1.9, depth: dP, bark: NEWTON.bark });
    drawTent(pt.x, SP, 214, 109, 22, 11);
    for (let x = 266; x <= 286; x++) px(pt.x, x, Math.round(100 + Math.sin(Math.PI * (x - 266) / 20) * 4), SP('#c0602e'));   // the hammock
    rect(pt.x, 274, 80, 3, 4, SP('#5a6a3e')); line(pt.x, 264, 76, 288, 82, SP('#d8d0b8'));                                 // the food hang
    carriedCanoe(pt.x, SP, 300, POINT_WL - 2, 22, 0);                                                                       // the canoe, overturned
    if (wet) {                                                                                                              // the tarp over the fire
      const top = SP('#4f6e48'), inT = SP('#1a271b'), rope = SP('#d8cfb4');
      for (let x = 238; x <= 262; x++) {
        const u = (x - 238) / 24, ridgeY = 97 + Math.round(u), hemY = 102 + Math.round(u + Math.sin(Math.PI * u));
        rect(pt.x, x, hemY + 1, 1, 107 - hemY, inT);
        if (x > 239 && x < 261) rect(pt.x, x, ridgeY, 1, hemY - ridgeY + 1, top);
        px(pt.x, x, hemY, SP('#2a3d27'));
      }
      line(pt.x, 233, 96, 267, 98, rope);
    }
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
    return Object.assign({ base, front }, buildOverlays(L));
  },
};

// ---------- COOKING on the pine flat ----------
// The same pan over the fire, from above, on dry dirt and needles with a red pine's trunk and roots in the corner.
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
const NewtonCookScene = { ...CookScene, id: 'cook-newton', ct: 0, ground: newtonCkGround };

// ---------- READING IN THE HAMMOCK (Newton's own task) ----------
// Close in on the hammock between two red pines, the narrows behind. Focus is reading, with a page
// turning now and then; the break is a nap, book on your chest.
const HammockScene = {
  id: 'hammock',
  water: [106, 146],
  build(L) {
    setRim(L);
    const S = L.S, HZ = 104, base = makeLayer(), back = makeLayer(), front = makeLayer(), r = rng(71), T = NEWTON.hammockTarp, wet = !!L.wx.rain;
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
    for (const x of [84, 220]) { rect(b, x, 98, 18, 3, S('#2a3e5e')); rect(b, x, 98, 18, 1, S('#4a6a94')); }   // tree straps
    if (wet) drawTarp(b, S, T);
    // under the hammock: camp shoes and a mug
    rect(b, 140, 166, 6, 2, S('#2e5a5a')); rect(b, 147, 167, 6, 2, S('#2e5a5a')); px(b, 140, 166, S('#4a8080'));
    rect(b, 186, 162, 4, 4, S('#3e6e8e')); px(b, 186, 162, S('#9cc0d8')); px(b, 190, 163, S('#3e6e8e'));
    stone(b, S, r, 250, 168, 10, 5); stone(b, S, r, 60, 172, 8, 4);
    frameFoliage(front.x, L, rng(77), false, true);
    const shelter = wet ? { x0: T.F0[0], x1: T.F1[0], top: (x) => tarpFront(x, T) - 16, y1: T.dripY } : null;
    return Object.assign({ base, back, front, shelter }, buildOverlays(L));
  },
  draw(ctx, layers, L, t, game) {
    const S = L.S, nap = game.phase === 'short', reading = !nap && game.running && !game.paused;
    ctx.drawImage(layers.base.c, 0, 0);
    waterFX(ctx, L, t, this.water[0], this.water[1]);
    if (!L.night) { const a = t * 0.3; flyer(ctx, S('#3a3430'), 180 + Math.cos(a) * 60, 30 + Math.sin(a) * 10, t, 6, S('#ece8e0')); }
    ctx.drawImage(layers.back.c, 0, 0);
    const sway = Math.round(Math.sin(t * 0.7) * 1.2);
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
      const pageTurn = reading && (t % 12) < 0.5;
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
    if (L.wx.rain) tarpDrips(ctx, L, t, NEWTON.hammockTarp);
    if (nap) {                                                          // z's drifting up
      for (let i = 0; i < 3; i++) { const p = ((t * 0.4 + i / 3) % 1), x = 146 + p * 10 + i, y = 120 - p * 22; drawText(ctx, 'Z', x, y, `rgba(240,236,220,${(1 - p).toFixed(2)})`); }
    }
    // a chickadee working along the right-hand limb, and a cone dropping now and then
    const ck = (t % 14) / 14, cx = 226 + Math.round(ck * 16), cy = 60 + Math.round(ck * 5) - (Math.floor(t * 3) % 2);
    rect(ctx, cx, cy - 2, 3, 2, S('#8a8a86')); px(ctx, cx + 2, cy - 3, S('#1a1a1a')); px(ctx, cx + 1, cy - 2, S('#f0ece0')); px(ctx, cx - 1, cy - 2, S('#5a5a56'));
    const cp = (t % 23) / 1.4; if (cp < 1) rect(ctx, 252, Math.round(40 + cp * cp * 126), 2, 3, S('#6a4224'));
    sunFlecks(ctx, L, t, 7, (i) => 30 + ((i * 47 + Math.sin(t * 0.3 + i) * 5) % 270), (i) => 150 + (i * 11) % 26);
    ctx.drawImage(layers.front.c, 0, 0);
    finishScene(ctx, layers, L, t, this.water);
  },
};

// ---------- PADDLING down Newton Lake ----------
// Newton Lake is a narrow one, so the far shore is close: a tall wall of spruce, pine and birch with granite at
// its foot. Nearer in, granite faces slide past with jack pines leaning out off them and cedars hanging over
// the water. Few lily pads; boulders just under the surface; a merganser hen and her brood. The paddling
// itself comes from PaddleScene.
const NewtonPaddleScene = {
  ...PaddleScene,
  id: 'paddle-newton',
  loons: null, rings: [], scroll: 0, speed: 0,
  build(L) {
    setRim(L);
    const S = L.S, HZ = PD.hz, MWL = PD.mwl;
    const base = makeLayer(), far = makeLayer(PD.far, H), mid = makeLayer(PD.mid, H), pads = makeLayer(PD.pads, H), near = makeLayer(PD.near, H), front = makeLayer(PD.front, H);
    drawSky(base.x, L, HZ + 1); drawCelestial(base.x, L); drawClouds(base.x, L, 4, 46, 33);
    ridge(base.x, L, 71, HZ, 52, 66, 0.9); mistBand(base.x, L, 54, HZ - 54, 0.28);
    drawWater(base.x, L, HZ + 1, 19);

    // the far shore, close across the narrows: a tall wall of forest, birches showing, granite at its foot
    const fs = makeLayer(PD.far, H);
    tile3(PD.far, (off) => {
      const r = rng(72);
      mixedForest(fs.x, L, r, off - 4, off + PD.far + 4, HZ - 1, 26, 46, 0.56);
      for (let i = 0; i < 16; i++) birchTree(fs.x, S, r, { x: off + r() * PD.far, base: HZ - 1, h: 26 + r() * 14, depth: 0.54 });
      for (const [a, b] of [[30, 120], [260, 330], [470, 600]]) granite(fs.x, S, r, off + a, off + b, (x) => HZ - 2 - Math.round(Math.sin(((x - off - a) / (b - a)) * Math.PI) * 3), HZ + 2, { depth: 0.6, wet: HZ + 3 });
    });
    reflect(far.x, fs.c, HZ + 2, L, 0.5, PD.far);
    far.x.drawImage(fs.c, 0, 0);
    mistBand(far.x, L, HZ - 10, 11, 0.26, PD.far);

    // nearer in: granite faces stepping down to the water, jack pines leaning out and cedars hanging over
    const ms = makeLayer(PD.mid, H), dM = 0.42;
    // a face rises steeply from the water and steps down in ledges toward its ends, in humps
    const face = (x0, x1, hgt, seed) => {
      const r = rng(seed), top = (x) => {
        const u = (x - x0) / (x1 - x0), env = Math.min(1, u * 7, (1 - u) * 4);
        const h = hgt * env * (0.68 + 0.32 * Math.sin(x * 0.045 + seed)) + Math.sin(x * 0.19) * 1.2;
        return MWL - Math.max(0, Math.round(h / 2) * 2);
      };
      mixedForest(ms.x, L, r, x0 + 6, x1 - 10, MWL - 2, 12 + hgt, 30 + hgt, dM + 0.04, 18);
      granite(ms.x, S, r, x0, x1, top, MWL + 1, { depth: dM, wet: MWL + 2 });
      const on = (x) => top(Math.round(x)) + 2;          // a tree's foot on the rock
      return [r, on];
    };
    let [r, on] = face(30, 250, 16, 73);
    pineTree(ms.x, S, r, { x: 70, base: on(70), h: 58, tw: 2, depth: dM, spread: 1.1, low: 0.5, clumps: 8, lean: 0.25, fluff: 1.8 });
    pineTree(ms.x, S, r, { x: 228, base: on(228), h: 44, tw: 2, depth: dM, spread: 1.0, low: 0.5, clumps: 7, lean: 0.55, fluff: 1.7 });   // leaning far out over the water
    cedarTree(ms.x, S, r, { x: 150, base: on(150), h: 30, lean: 0.4, depth: dM });
    [r, on] = face(400, 560, 22, 74);
    for (const [x, h, lean] of [[430, 70, 0.1], [470, 62, -0.1], [520, 52, 0.3]]) pineTree(ms.x, S, r, { x, base: on(x), h, tw: 2, depth: dM, spread: 1.2, low: 0.55, clumps: 9, lean, fluff: 1.9 });
    cedarTree(ms.x, S, r, { x: 548, base: on(548), h: 24, lean: 0.7, depth: dM });
    snag(ms.x, S, r, { x: 498, base: on(498), h: 34, lean: 0.08, tw: 1, depth: dM, branches: 4 });
    [r, on] = face(700, 900, 12, 75);
    birchTree(ms.x, S, r, { x: 740, base: on(740), h: 40, depth: dM, clumps: 4 });
    pineTree(ms.x, S, r, { x: 790, base: on(790), h: 66, tw: 2, depth: dM, spread: 1.3, low: 0.5, clumps: 10, lean: 0.15, fluff: 2 });
    cedarTree(ms.x, S, r, { x: 878, base: on(878), h: 26, lean: 0.6, depth: dM });
    reflect(mid.x, ms.c, MWL + 1, L, 0.5, PD.mid);
    mid.x.drawImage(ms.c, 0, 0);
    mistBand(mid.x, L, MWL + 2, 24, 0.1, PD.mid);

    // a few lily pads in the quiet bays
    const rp = rng(76);
    for (const [cx, n] of [[120, 4], [460, 5]]) for (let i = 0; i < n; i++)
      lilyPad(pads.x, S, rp, cx + (rp() - 0.5) * 30, 118 + rp() * 14, 2 + Math.round(rp() * 2), rp() < 0.15);

    // near water: boulders just under the surface, and a sunken log
    const rn = rng(77), sub = rgba(mixHex(S(P.graniteD), '#1a2830', 0.55), 0.55), subL = rgba(S(P.granite), 0.22);
    for (const [cx, cy, rx] of [[90, 168, 14], [118, 174, 9], [380, 162, 18], [560, 172, 12]]) {
      ellipseFill(near.x, cx, cy, rx, rx * 0.3, sub, rn, 1.5);
      ellipseFill(near.x, cx - 2, cy - 1, rx * 0.6, rx * 0.15, subL, rn, 1);
    }
    for (let i = 0; i < 5; i++) lilyPad(near.x, S, rn, 250 + (rn() - 0.5) * 50, 160 + rn() * 14, 5 + Math.round(rn() * 2), rn() < 0.2);
    line(near.x, 460, 178, 520, 170, rgba(S(P.trunkD), 0.6), 3);

    // foreground: a granite knob with a juniper on it, a dead pine lying in the water, ferns on a bank
    const f = front.x, rf = rng(78), dk = (h, k = 0.55) => mixHex(S(h), '#0a0d12', k);
    ellipseFill(f, 300, 196, 46, 26, dk(P.graniteD, 0.4), rf, 2);
    ellipseFill(f, 296, 193, 38, 21, dk(P.granite, 0.3), rf, 2);
    ellipseFill(f, 288, 176, 20, 4, dk(P.graniteL, 0.25), rf, 1.5);
    for (let i = 0; i < 30; i++) clump(f, rf, 280 + rf() * 30, 172 + rf() * 4, 3, 1.5, dk(P.pineD, 0.6), dk(P.pine, 0.55), dk(P.pineL, 0.5));
    rect(f, 252, 180, 96, H - 180, 'rgba(18,30,40,0.5)');
    for (let i = 0; i < 24; i++) px(f, 254 + rf() * 90, 179 - (rf() < 0.3 ? 1 : 0), 'rgba(220,232,242,0.45)');
    const lg = dk(P.trunkD, 0.45), lgL = dk(P.trunkL, 0.4);
    line(f, 760, 184, 880, 168, lg, 4); line(f, 760, 183, 880, 167, lgL);
    for (const [x, y, dx, dy] of [[800, 178, -6, -12], [830, 174, 4, -14], [860, 171, -3, -10]]) line(f, x, y, x + dx, y + dy, lg);
    foregroundPlants(f, L, rng(79), 1100, 1180, { leaves: 12, cattails: 0, rise: 14 });
    return Object.assign({ base, far, mid, pads, near, front }, buildOverlays(L));
  },
  // the loons, and now and then a merganser hen leading her brood along the shore
  wildlife(ctx, L, t, dt, sc) {
    this.drawLoons(ctx, L, dt, sc);
    const x = ((((700 - sc * 0.6 - t * 2) % 960) + 960) % 960) - 40;   // swimming slowly the other way, the brood behind
    if (x < W + 10) { merganser(ctx, L, Math.round(x), 124, true, -1); for (let i = 1; i <= 5; i++) merganser(ctx, L, Math.round(x + 4 + i * 4), 124 + (i % 2), false, -1); }
  },
};
