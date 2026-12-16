'use strict';
// Jackfish Bay, the trip's last stop. Camp is on a grassy rise above a shallow bay of wild rice and lily
// pads, under a tamarack and a black spruce, with a beaver lodge across the water. A cow moose and her calf
// wade out to feed, a heron stalks the shallows, a hen leads her ducklings through the rice, and at dusk
// the fireflies come out. Camp looks lived in: the canoe pulled up with its bow in the rice, the Duluth pack
// and a paddle by the log, a water filter on the tamarack. A big black spruce frames the right, cattails
// stand in front, and at night the Milky Way is overhead. In rain a tarp runs from the spruce to a paddle.
// Canoe fishing is in a channel through the rice; cooking is on the marsh grass at the water's edge.
// Jackfish Bay's own task, in place of shore fishing, is stargazing, lying on a pad on the grassy rise.
// fireRing, campFire, fireAfter and sitter come from newton.js; carriedCanoe and groundCanoe from portage.js.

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
}
function heron(ctx, L, x, y, t) {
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
// a beaver swimming: its head up (ear, eye, dark nose) and its wet back just showing, a V of wake spreading
// out behind. Drawn facing right from the map; dir: 1 swimming right, -1 left. y is the waterline.
const BEAVER_MAP = [
  '..........E...',
  '.........HHHH.',
  '..LLLL..HHHeHN',
  'BBBBBBBBBBBBBB',
];
function beaverWake(ctx, L, x, y, dir = -1) {
  const S = (h) => L.S(h, 0.25), w = BEAVER_MAP[0].length, X = Math.round(x) - Math.round(w / 2);
  const col = { B: S('#3a2a20'), L: S('#7a5a40'), H: S('#5a3e2a'), E: S('#4a3224'), e: S('#140e0a'), N: S('#140e0a') };
  // the wake first, from the stern: two arms of a V, opening up behind
  ctx.fillStyle = rgba(L.S('#e4ecf4'), 0.4);
  for (let j = 1; j < 12; j++) {
    const wx = dir > 0 ? X - j * 3 : X + w - 2 + j * 3, a = Math.floor(j / 2.5);
    ctx.fillRect(wx, y - 1 - Math.floor(a / 2), 2, 1); ctx.fillRect(wx, y + 1 + a, 2, 1);
  }
  ctx.fillStyle = rgba(L.S('#e4ecf4'), 0.55); ctx.fillRect(dir > 0 ? X + w : X - 2, y, 2, 1);   // a ripple at the nose
  BEAVER_MAP.forEach((row, r) => {
    for (let c = 0; c < w; c++) { const ch = row[c]; if (ch !== '.') px(ctx, dir > 0 ? X + c : X + w - 1 - c, y - BEAVER_MAP.length + 1 + r, col[ch]); }
  });
}
// back and forth along a stretch of water: x from x0 to x1 and back at `speed` px/s, and which way it's facing
function pingPong(t, speed, x0, x1) {
  const span = x1 - x0, p = (t * speed) % (2 * span);
  return p < span ? [x0 + p, 1] : [x1 - (p - span), -1];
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

const JACKFISH = {
  fire: [116, 164], fireS: 0.66,
  seat: [90, 137],
  tent: { x: 16, base: 160, w: 70, h: 36 },
  // in rain: a tarp from the black spruce to a paddle, over the log and the fire's near side
  tarp: { R0: [82, 108], R1: [136, 110], F0: [76, 127], F1: [142, 129], K0: [88, 146], K1: [132, 147], sag: 3, dripY: 162 },
};

// a hen and her ducklings paddling in a line through the rice
function duckFamily(ctx, L, x, y, dir, n = 4) {
  const S = (h) => L.S(h, 0.3), b = S('#6a5038'), d = S('#3a2a1e'), bill = S('#c89040');
  const X = Math.round(x), Y = Math.round(y);
  rect(ctx, X - 3, Y - 2, 6, 2, b); rect(ctx, X + dir * 2, Y - 4, 2, 2, d); px(ctx, X + dir * 4, Y - 3, bill);
  for (let i = 1; i <= n; i++) { const cx = X - dir * (4 + i * 5); rect(ctx, cx, Y - 1, 3, 1, b); px(ctx, cx + (dir > 0 ? 2 : 0), Y - 2, d); }
  ctx.fillStyle = rgba(L.S('#dfe8ee'), 0.3);
  ctx.fillRect(X - 4, Y, 8, 1);
  for (let i = 1; i <= n; i++) ctx.fillRect(X - dir * (4 + i * 5) - 1, Y, 4, 1);
}
// cattails and bulrush close up, silhouetted, rising from the bottom edge
function cattailBed(ctx, L, r, x0, x1, hMin, hMax, n) {
  const S = L.S, dk = (h, k) => mixHex(S(h), '#090b12', k);
  for (let i = 0; i < n; i++) {
    const x = x0 + r() * (x1 - x0), h = hMin + r() * (hMax - hMin), lean = (r() - 0.5) * 6;
    line(ctx, x, H, x + lean, H - h, dk(P.grassD, 0.55 + r() * 0.2));
    if (r() < 0.45) rect(ctx, x + lean - 1, H - h - 6, 2, 7, dk('#6a4428', 0.35));
    else line(ctx, x + lean, H - h, x + lean + (r() - 0.5) * 8, H - h - 6, dk(P.grass, 0.6));   // a blade folding over
  }
}

// ---------- THE CAMP, filled out ----------
const JackfishCampScene = {
  id: 'camp-jackfish',
  water: [100, 180],
  audio: () => ({ frogs: 3 }),                       // green frogs in the marsh
  build(L) {
    setRim(L);
    const S = L.S, HZ = 99, base = makeLayer(), mid = makeLayer(), back = makeLayer(), front = makeLayer(), r = rng(15);
    const wet = !!L.wx.rain, T = JACKFISH.tarp;
    drawSky(base.x, L, HZ + 1);
    if (L.night) milkyWay(base.x, L); else { drawCelestial(base.x, L); drawClouds(base.x, L, 4, 62, 21); }
    ridge(base.x, L, 7, HZ, 80, 92, 0.9);
    mixedForest(base.x, L, rng(71), -4, 330, HZ + 1, 5, 14, 0.66);
    for (let i = 0; i < 16; i++) blackSpruce(base.x, S, r, { x: r() * W, base: HZ + 1, h: 8 + r() * 8, w: 3, depth: 0.62 });
    mistBand(base.x, L, HZ - 12, 13, 0.3);
    drawWater(base.x, L, HZ + 2, 21);
    const lx = 232, ly = 108;                                          // the beaver lodge across the water
    ellipseFill(base.x, lx, ly, 16, 6, S('#4a3a2e', 0.4), r, 2); ellipseFill(base.x, lx - 2, ly - 1, 12, 4, S('#6a5240', 0.4), r, 2);
    for (let i = 0; i < 26; i++) { const a = r() * Math.PI; line(base.x, lx + Math.cos(a) * 4, ly - Math.sin(a) * 4, lx + Math.cos(a) * (8 + r() * 8), ly - Math.sin(a) * 3 - 1, S(r() < 0.5 ? '#c8b89a' : '#8a6a52', 0.4)); }
    reflect(base.x, base.c, HZ + 2, L, 0.45);
    wildRice(mid.x, S, r, 100, 300, (x) => 118 + Math.sin(x * 0.05) * 3, 0.55, 12);
    for (const [x, y, rad, fl] of [[150, 140, 5, 1], [176, 150, 6, 0], [206, 138, 4, 0], [232, 156, 7, 1], [262, 146, 5, 0], [196, 168, 5, 1]]) lilyPad(mid.x, S, r, x, y, rad, fl);

    const b = back.x;
    const topAt = grassGround(b, S, r, [[0, 128], [50, 130], [100, 138], [140, 150], [170, 166], [196, 182]]);
    reeds(b, S, r, 120, 196, (x) => topAt(x) + 1, 0.5, 10);
    tamarack(b, S, r, { x: 8, base: 131, h: 88, w: 8 });
    blackSpruce(b, S, r, { x: 26, base: 131, h: 74, w: 7 });
    // the big black spruce framing the right side, on a hummock in the shallows
    ellipseFill(b, 306, 176, 22, 7, S(P.grassD), r, 2); ellipseFill(b, 304, 174, 18, 5, S(P.moss), r, 1.5);
    blackSpruce(b, S, r, { x: 308, base: 176, h: 172, w: 15 });
    blackSpruce(b, S, r, { x: 290, base: 178, h: 58, w: 7 });
    if (wet) {                                                           // the tarp, from the black spruce to a paddle
      drawTarp(b, S, T);
      line(b, 142, 129, 142, 160, S('#6e4a30')); rect(b, 140, 158, 5, 6, S('#8a6a40'));
      line(b, 136, 110, 142, 129, S('#d8cfb4'));
      line(b, 29, 100, 82, 108, S('#d8cfb4')); line(b, 29, 100, 29, 103, S('#d8cfb4'));   // the ridgeline back to the spruce
    }
    const tn = JACKFISH.tent;
    drawTent(b, S, tn.x, tn.base, tn.w, tn.h);
    // the canoe, pulled up in the grass with its bow in the rice; the pack and paddles against the log
    carriedCanoe(b, S, 160, 170, 58, 0.28);
    line(b, 64, 146, 76, 160, S('#8a6a40')); rect(b, 62, 142, 3, 5, S('#8a6a40'));   // paddle leaning on the tent's side
    fireRing(b, front.x, L, ...JACKFISH.fire, JACKFISH.fireS);
    logSeat(b, S, 86, 156, 24, { tilt: 0.05, face: 'left' });
    ellipseFill(b, 72, 174, 9, 2, 'rgba(10,14,10,0.3)', r, 1.5); duluthPack(b, S, 66, 174);   // the pack down on the grass by the tent door
    // a water filter hanging from the tamarack, a bug net drying on the spruce
    line(b, 12, 104, 12, 112, S('#d8cfb4')); rect(b, 10, 112, 5, 7, S('#3a7ab0')); line(b, 12, 119, 14, 126, S('#c8c8c0'));
    if (!wet) { rect(b, 29, 96, 6, 5, rgba(S('#2a2e2a'), 0.75)); for (let x = 29; x < 35; x += 2) px(b, x, 101, S('#2a2e2a')); }
    // front: cattails and bulrush up the right of the frame, and the usual foliage on the left
    cattailBed(front.x, L, rng(17), 236, 286, 22, 46, 24);
    frameFoliage(front.x, L, rng(6), true, false);
    const shelter = wet ? { x0: T.F0[0], x1: T.F1[0], top: (x) => tarpFront(x, T) - 16, y1: T.dripY } : null;
    return Object.assign({ base, mid, back, front, shelter }, buildOverlays(L));
  },
  draw(ctx, layers, L, t, mode) {
    const sleep = mode === 'sleep', wet = !!L.wx.rain, [fx, fy] = JACKFISH.fire, fs = JACKFISH.fireS, power = sleep ? 0.4 : 1;
    ctx.drawImage(layers.base.c, 0, 0);
    waterFX(ctx, L, t, 100, 180);
    const bw = t % 40; if (bw < 18) beaverWake(ctx, L, 262 - bw * 5, 121);   // out in the open water, in front of the rice
    const mx = 208 - Math.sin(t * 0.03) * 10;
    if (!L.night) { moose(ctx, L, mx, 140, -1, t, false); moose(ctx, L, mx + 24, 142, -1, t, true); }
    if (!wet) { const [dx, dd] = pingPong(t, 3, 104, 158); duckFamily(ctx, L, dx, 128, dd); }   // up and down short of the moose
    heron(ctx, L, 262, 160, t);
    ctx.drawImage(layers.mid.c, 0, 0);
    ctx.drawImage(layers.back.c, 0, 0);
    campFire(ctx, L, t, fx, fy, fs, power);
    if (!sleep) sitter(ctx, L, JACKFISH.seat[0], JACKFISH.seat[1], t, { rain: wet ? 'down' : null });
    ctx.drawImage(layers.front.c, 0, 0);
    fireAfter(ctx, L, t, fx, fy, fs, power);
    if (wet) tarpDrips(ctx, L, t, JACKFISH.tarp);
    if (sleep) {
      const tn = JACKFISH.tent;
      for (let i = 0; i < 3; i++) {
        const ph = (t * 0.25 + i / 3) % 1, al = ph < 0.8 ? 0.85 : (1 - ph) * 4.25;
        drawText(ctx, 'Z', tn.x + tn.w / 2 + 4 + ph * 8 + Math.sin(ph * 6) * 2, tn.base - tn.h * 0.6 - ph * 22, `rgba(235,232,220,${al.toFixed(2)})`, { shadow: null });
      }
    }
    finishScene(ctx, layers, L, t, this.water);
  },
};

// ---------- CANOE FISHING in the wild rice ----------
// A channel through the rice beds; the camp on its grassy rise back to the left, the beaver lodge and
// the moose feeding on the right. The fishing and paddling come from CanoeScene.
const JackfishCanoeScene = {
  ...CanoeScene,
  id: 'canoe-jackfish',
  st: newCastState(196, 130),
  angler: { x: 51, y: 129 },
  loons: null,
  campFire: [52, 98],
  audio: () => ({ frogs: 2, loons: 2 }),             // loons calling across the bay over the frogs
  build(L) {
    setRim(L);
    const S = L.S, HZ = 96, base = makeLayer(), front = makeLayer(), r = rng(31);
    drawSky(base.x, L, HZ + 1);
    if (L.night) milkyWay(base.x, L); else { drawCelestial(base.x, L); drawClouds(base.x, L, 4, 60, 27); }
    ridge(base.x, L, 11, HZ, 84, 92, 0.9);
    mixedForest(base.x, L, rng(32), 90, 330, HZ + 1, 4, 11, 0.7);
    for (let i = 0; i < 14; i++) blackSpruce(base.x, S, r, { x: 100 + r() * 220, base: HZ + 1, h: 7 + r() * 7, w: 3, depth: 0.64 });
    mistBand(base.x, L, HZ - 10, 11, 0.3);
    drawWater(base.x, L, HZ + 1, 29);

    // left: the camp on its grassy rise, the tamarack and spruce behind the tent
    const cp = makeLayer(), dC = 0.4, SC = (h) => S(h, dC), [fx, fy] = this.campFire;
    mixedForest(cp.x, L, r, -4, 96, 98, 12, 26, 0.5, 20);
    for (let x = -2; x < 98; x++) { const top = Math.round(97 + Math.max(0, x - 70) * 0.18 - Math.sin(x * 0.06) * 1.5); rect(cp.x, x, top, 1, 104 - top, SC(r() < 0.3 ? P.grassD : P.grass)); }
    tamarack(cp.x, S, r, { x: 14, base: 98, h: 40, w: 4, depth: dC });
    blackSpruce(cp.x, S, r, { x: 24, base: 98, h: 34, w: 4, depth: dC });
    blackSpruce(cp.x, S, r, { x: 82, base: 99, h: 22, w: 3, depth: dC });
    drawTent(cp.x, SC, 36, 98, 18, 9);
    for (let i = 0; i < 6; i++) px(cp.x, fx - 3 + i, fy - (i === 0 || i === 5 ? 0 : 1), SC(P.stone));
    reflect(base.x, cp.c, 104, L, 0.5);
    base.x.drawImage(cp.c, 0, 0);
    // the beaver lodge, and the rice beds on both sides of the channel
    const lx = 258, ly = 104;
    ellipseFill(base.x, lx, ly, 18, 6, S('#4a3a2e', 0.45), r, 2); ellipseFill(base.x, lx - 2, ly - 1, 13, 4, S('#6a5240', 0.45), r, 2);
    for (let i = 0; i < 28; i++) { const a = r() * Math.PI; line(base.x, lx + Math.cos(a) * 4, ly - Math.sin(a) * 4, lx + Math.cos(a) * (9 + r() * 9), ly - Math.sin(a) * 3 - 1, S(r() < 0.5 ? '#c8b89a' : '#8a6a52', 0.45)); }
    reflect(base.x, base.c, HZ + 1, L, 0.4);
    wildRice(base.x, S, r, 0, 128, (x) => 112 + Math.sin(x * 0.07) * 2, 0.7, 10);
    wildRice(base.x, S, r, 228, 320, (x) => 118 + (x - 228) * 0.12, 0.75, 14);
    wildRice(base.x, S, r, 260, 320, (x) => 134 + Math.sin(x * 0.1) * 2, 0.6, 16);
    for (const [x, y, rad, fl] of [[136, 118, 4, 0], [150, 124, 5, 1], [226, 140, 6, 0], [244, 150, 5, 1], [130, 164, 7, 0], [214, 170, 6, 1]]) lilyPad(base.x, S, r, x, y, rad, fl);
    // front: cattails and rice close up in the bottom right corner
    cattailBed(front.x, L, rng(33), 274, 324, 20, 44, 20);
    return Object.assign({ base, front }, buildOverlays(L));
  },
  onWater(ctx, L, t) {
    const mx = 290 - Math.sin(t * 0.03) * 6;
    if (!L.night) { moose(ctx, L, mx, 126, -1, t, false); moose(ctx, L, mx - 22, 128, 1, t, true); }
    const bw = t % 36; if (bw < 22) beaverWake(ctx, L, 236 - bw * 4, 108);
    if (!L.wx.rain) { const [dx, dd] = pingPong(t, 2.5, 120, 200); duckFamily(ctx, L, dx, 120, dd, 5); }
  },
};

// ---------- COOKING on the marsh grass ----------
// Seen from above: tussocky grass and sedge, sphagnum in pale green and red, Labrador tea and a few
// cranberries, trampled mud round the ring, and on the left the water's edge with lily pads.
function jackfishCkGround(ctx, L, r, ring) {
  const S = L.S, img = ctx.createImageData(W, H), D = img.data;
  const gr = ['#3e5a2c', '#56763a', '#6e8c46', '#8a9a52'].map((h) => hex2rgb(S(h)));
  const sph = [hex2rgb(S('#9ab060')), hex2rgb(S('#b86a5a'))], mud = hex2rgb(S('#4a3a2c'));
  const water = hex2rgb(rgb2hex(mixRGB(L.waterTop, [10, 30, 30], 0.4)));
  const edge = (y) => 34 + 10 * Math.sin(y * 0.03 + 1) + 4 * Math.sin(y * 0.11);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const j = r(), n = ckNoise(x, y);
    let c;
    if (x < edge(y)) c = mixRGB(water, [255, 255, 255], (Math.sin(x * 0.4 + y * 0.6) > 0.94 ? 0.25 : 0) + j * 0.04);
    else {
      const t = clamp01(0.5 + 0.35 * n + (j - 0.5) * 0.5);
      c = t < 0.35 ? gr[0] : t < 0.6 ? gr[1] : t < 0.85 ? gr[2] : gr[3];
      if (n < -0.55) c = mixRGB(sph[j < 0.8 ? 0 : 1], c, 0.25 + j * 0.2);                  // sphagnum hollows
      if (x < edge(y) + 4) c = mixRGB(c, mud, 0.5);                                         // the muddy margin
      const e = ((x - ring[0]) / 90) ** 2 + ((y - ring[1]) / 76) ** 2;                       // trampled to mud round the ring
      if (e < 1) c = mixRGB(c, mud, (1 - e) * 0.7 * (0.6 + j * 0.4));
    }
    const i = (y * W + x) * 4; D[i] = c[0]; D[i + 1] = c[1]; D[i + 2] = c[2]; D[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const land = (x, y) => x > edge(y) + 3 && ((x - ring[0]) / 80) ** 2 + ((y - ring[1]) / 66) ** 2 > 1;
  // lily pads and a few rice stems on the water
  for (const [x, y, rad, fl] of [[12, 30, 6, 1], [20, 76, 7, 0], [8, 120, 5, 0], [24, 150, 6, 1]]) lilyPad(ctx, S, r, x, y, rad, fl);
  for (let i = 0; i < 24; i++) { const y = r() * H, x = r() * (edge(y) - 4); px(ctx, x, y, S('#b0b06a')); px(ctx, x + 1, y + 1, S('#6a7040')); }
  // sedge tussocks: tufts of blades from above
  for (let i = 0; i < 70; i++) {
    const x = r() * W, y = r() * H; if (!land(x, y)) continue;
    for (let k = 0; k < 10; k++) { const a = r() * 6.28, l = 3 + r() * 4; line(ctx, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, S(r() < 0.5 ? '#8a9a52' : '#a8a868')); }
  }
  // Labrador tea: rusty-backed leaves in clusters; cranberries on threads of vine
  for (let i = 0; i < 16; i++) {
    const x = r() * W, y = r() * H; if (!land(x, y)) continue;
    for (let k = 0; k < 7; k++) { const a = r() * 6.28; ellipseFill(ctx, x + Math.cos(a) * 3, y + Math.sin(a) * 3, 2, 1, S(k % 3 ? '#3e5a30' : '#8a5a34'), r, 1); }
    px(ctx, x, y, S('#e8e4d0'));
  }
  for (let i = 0; i < 40; i++) { const x = r() * W, y = r() * H; if (land(x, y)) { px(ctx, x, y, S('#a8282a')); px(ctx, x + 1, y, S('#d84a40')); } }
}
const JackfishCookScene = { ...CookScene, id: 'cook-jackfish', ct: 0, ground: jackfishCkGround };

// ---------- STARGAZING (Jackfish Bay's own task) ----------
// Lying on a pad on the grassy rise, looking up: the sky fills the frame, the far shore a low black line,
// the rice standing out against the water's starlight. A meteor now and then. On the break, sitting up
// with a mug while the northern lights flicker low over the north shore. It follows the clock and the
// weather: by day you watch the clouds go over, and if it's raining at night a note says there are no stars
// tonight. In rain you sit up with your hood up.
const SKY = { HZ: 134 };
function bigMilkyWay(ctx, L) {
  if (L.wx.cloud > 0.6) return;
  const r = rng(909), a = clamp01(L.stars);
  if (a <= 0) return;
  for (let i = 0; i < 520; i++) { const v = r(); px(ctx, r() * W, r() * SKY.HZ, `rgba(255,250,235,${(a * (0.15 + v * v * 0.85)).toFixed(2)})`); }
  for (let i = 0; i < 22; i++) { const x = r() * W, y = r() * (SKY.HZ - 10); px(ctx, x, y, `rgba(255,252,240,${a})`); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) px(ctx, x + dx, y + dy, `rgba(255,252,240,${(a * 0.35).toFixed(2)})`); }
  // the band arcs from the lower left to the top right, widest and brightest low down, with its dark rift
  const at = (u) => [-20 + u * 360, 150 - u * 170 + Math.sin(u * 3.1) * 18];
  for (let i = 0; i < 60; i++) { const u = r(), [x, y] = at(u); ellipseFill(ctx, x, y, 20 + (1 - u) * 12, 10, `rgba(190,190,240,${(a * 0.03).toFixed(3)})`); }
  for (let i = 0; i < 3200; i++) {
    const u = r(), [cx, cy] = at(u), wid = 12 + (1 - u) * 10, off = (r() + r() + r() - 1.5) * wid;
    const x = cx + off * 0.42, y = cy + off * 0.9;
    if (Math.abs(off + Math.sin(u * 9) * 2) < 2.6 && r() < 0.8) continue;
    px(ctx, x, y, `rgba(232,228,255,${(a * (0.06 + r() * 0.3)).toFixed(2)})`);
  }
  for (let i = 0; i < 14; i++) { const u = 0.1 + r() * 0.5, [x, y] = at(u); ellipseFill(ctx, x + (r() - 0.5) * 10, y + (r() - 0.5) * 10, 2 + r() * 3, 2, `rgba(255,220,210,${(a * 0.05).toFixed(3)})`); }   // pink knots of nebula
}
// a person lying on their back on a pad, head to the left, knees up, hands behind the head
function lyingFigure(ctx, L, x, y, t) {
  const S = L.S, C = personColors(S), breath = Math.sin(t * 1.4) > 0.6 ? 1 : 0;
  rect(ctx, x - 4, y + 1, 36, 2, S('#2e5a7a')); rect(ctx, x - 4, y + 1, 36, 1, S('#4a7a9a'));            // the sleeping pad
  rect(ctx, x + 4, y - 4 - breath, 13, 5 + breath, C.j); for (let i = x + 5; i < x + 17; i += 4) px(ctx, i, y - 3, C.J);   // the torso
  line(ctx, x + 6, y - 5, x + 1, y - 8, C.J, 2); line(ctx, x + 1, y - 8, x - 1, y - 4, C.J, 2);              // an arm up behind the head
  rect(ctx, x - 2, y - 5, 6, 5, C.s); rect(ctx, x - 2, y - 6, 6, 2, C.h); px(ctx, x + 3, y - 3, C.S);          // the head, toque on
  line(ctx, x + 17, y - 2, x + 22, y - 9, C.p, 3); line(ctx, x + 22, y - 9, x + 27, y - 1, C.p, 2);           // knees up
  rect(ctx, x + 26, y - 1, 4, 2, C.b);
}
function meteor(ctx, t) {
  const p = t % 17; if (p > 0.7) return;
  const u = p / 0.7, x0 = 60 + ((Math.floor(t / 17) * 97) % 200), y0 = 20 + ((Math.floor(t / 17) * 37) % 40);
  for (let i = 0; i < 14; i++) { const v = Math.max(0, u - i * 0.03); px(ctx, x0 + v * 50, y0 + v * 22, `rgba(255,252,240,${((1 - i / 14) * (u < 0.85 ? 1 : (1 - u) * 6)).toFixed(2)})`); }
}
function aurora(ctx, L, t) {
  if (!L.night || L.wx.cloud > 0.6) return;
  for (let x = 0; x < W; x += 2) {
    const s = 0.5 + 0.5 * Math.sin(x * 0.04 + t * 0.4) * Math.sin(x * 0.013 - t * 0.17), h = 18 + 22 * s;
    for (let k = 0; k < h; k++) { const al = 0.16 * s * (1 - k / h); if (al > 0.01) { ctx.fillStyle = `rgba(110,240,160,${al.toFixed(3)})`; ctx.fillRect(x, SKY.HZ - 8 - k, 2, 1); } }
    if (s > 0.7) { ctx.fillStyle = `rgba(200,120,220,${(0.1 * s).toFixed(3)})`; ctx.fillRect(x, SKY.HZ - 10 - h, 2, 3); }
  }
}
const StargazingScene = {
  id: 'stars-jackfish',
  openSky: true,                                       // nothing up there to cover the timer: it just fades
  water: [SKY.HZ + 2, 156],
  audio: () => ({ open: true, wind: 0.04, frogs: 4 }),
  build(L) {
    setRim(L);
    const S = L.S, HZ = SKY.HZ, base = makeLayer(), back = makeLayer(), front = makeLayer(), r = rng(51);
    drawSky(base.x, L, HZ + 1);
    if (L.night) bigMilkyWay(base.x, L); else { drawCelestial(base.x, L); drawClouds(base.x, L, 5, 90, 53); }
    mixedForest(base.x, L, rng(52), -4, 330, HZ + 1, 4, 10, 0.7);
    for (let i = 0; i < 20; i++) blackSpruce(base.x, S, r, { x: r() * W, base: HZ + 1, h: 6 + r() * 9, w: 3, depth: 0.66 });
    drawWater(base.x, L, HZ + 2, 31);
    reflect(base.x, base.c, HZ + 2, L, 0.5);
    wildRice(base.x, S, r, 0, 320, (x) => 146 + Math.sin(x * 0.04) * 2, 0.45, 8);
    // the grassy rise, close: the camp's tent to the left with a glow inside, the canoe flipped to the right
    const topAt = grassGround(back.x, S, r, [[0, 150], [60, 154], [140, 158], [220, 156], [320, 152]], { shore: false });
    drawTent(back.x, S, 6, 160, 44, 24);
    groundCanoe(back.x, S, 262, Math.round(topAt(262)) + 6, 64);
    foregroundPlants(front.x, L, rng(54), 290, 330, { cattails: 3, leaves: 8 });
    return Object.assign({ base, back, front }, buildOverlays(L));
  },
  draw(ctx, layers, L, t, game) {
    const rest = game && game.phase === 'short';
    ctx.drawImage(layers.base.c, 0, 0);
    if (L.night) { if (rest) aurora(ctx, L, t); else meteor(ctx, t); }
    waterFX(ctx, L, t, this.water[0], this.water[1]);
    ctx.drawImage(layers.back.c, 0, 0);
    if (L.night) {                                                            // a headlamp left on in the tent
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(28, 150, 1, 28, 150, 16); g.addColorStop(0, 'rgba(255,190,110,0.2)'); g.addColorStop(1, 'rgba(255,190,110,0)');
      ctx.fillStyle = g; ctx.fillRect(10, 134, 36, 28); ctx.restore();
    }
    const wet = !!L.wx.rain;
    if (rest || wet) sitter(ctx, L, 128, 140, t, { rain: wet ? 'up' : null });
    else lyingFigure(ctx, L, 120, 168, t);
    ctx.drawImage(layers.front.c, 0, 0);
    finishScene(ctx, layers, L, t, this.water);
    if (wet && L.night) {                                                     // no stars tonight
      drawText(ctx, "It's raining: no stars tonight", W / 2, 58, '#f4d35e', { align: 'center' });
      drawText(ctx, 'Try again tomorrow', W / 2, 66, '#f4d35e', { align: 'center' });
    }
  },
};

// ---------- PADDLING up Jackfish Bay ----------
// A shallow bay of wild rice: a low shore of black spruce and tamarack, rice beds sliding past nearer in with
// a beaver lodge among them, a moose and her calf feeding in the shallows, a heron stalking the edge, lily
// pads everywhere and cattails close by. Ducks, and the loons calling more than anywhere. The paddling itself
// comes from PaddleScene.
const JackfishPaddleScene = {
  ...PaddleScene,
  id: 'paddle-jackfish',
  loons: null, rings: [], scroll: 0, speed: 0,
  audio: () => ({ frogs: 2, loons: 2 }),
  build(L) {
    setRim(L);
    const S = L.S, HZ = PD.hz, MWL = PD.mwl;
    const base = makeLayer(), far = makeLayer(PD.far, H), mid = makeLayer(PD.mid, H), pads = makeLayer(PD.pads, H), near = makeLayer(PD.near, H), front = makeLayer(PD.front, H);
    drawSky(base.x, L, HZ + 1);
    if (L.night) milkyWay(base.x, L); else { drawCelestial(base.x, L); drawClouds(base.x, L, 4, 60, 41); }
    ridge(base.x, L, 91, HZ, 82, 91, 0.9);
    mistBand(base.x, L, HZ - 14, 14, 0.3);
    drawWater(base.x, L, HZ + 1, 19);

    // the far shore: low, black spruce spires and tamaracks over a strip of marsh
    const fs = makeLayer(PD.far, H);
    tile3(PD.far, (off) => {
      const r = rng(41);
      mixedForest(fs.x, L, r, off - 4, off + PD.far + 4, HZ, 4, 10, 0.7);
      for (let i = 0; i < 40; i++) blackSpruce(fs.x, S, r, { x: off + r() * PD.far, base: HZ, h: 7 + r() * 9, w: 3, depth: 0.66, phase: i });
      for (let i = 0; i < 10; i++) tamarack(fs.x, S, r, { x: off + r() * PD.far, base: HZ, h: 10 + r() * 6, w: 3, depth: 0.64 });
      for (let x = off; x < off + PD.far; x++) if (r() < 0.8) px(fs.x, x, HZ + 1, S(r() < 0.5 ? '#8a9050' : '#6a7a44', 0.6));   // marsh grass at the edge
    });
    reflect(far.x, fs.c, HZ + 2, L, 0.45, PD.far);
    far.x.drawImage(fs.c, 0, 0);
    mistBand(far.x, L, HZ - 6, 8, 0.3, PD.far);

    // nearer in: rice beds, a beaver lodge, a grassy hummock with a tamarack and a snag
    const ms = makeLayer(PD.mid, H), dM = 0.42, r = rng(42), SM = (h) => S(h, dM);
    const lx = 300, ly = MWL;
    ellipseFill(ms.x, lx, ly, 20, 7, SM('#4a3a2e'), r, 2); ellipseFill(ms.x, lx - 2, ly - 1, 15, 5, SM('#6a5240'), r, 2);
    for (let i = 0; i < 32; i++) { const a = r() * Math.PI; line(ms.x, lx + Math.cos(a) * 4, ly - Math.sin(a) * 5, lx + Math.cos(a) * (10 + r() * 10), ly - Math.sin(a) * 4 - 1, SM(r() < 0.5 ? '#c8b89a' : '#8a6a52')); }
    for (let x = 620; x < 760; x++) { const h = Math.round(Math.min(5, (x - 620) * 0.2, (760 - x) * 0.2)); rect(ms.x, x, MWL - h, 1, h + 1, SM(r() < 0.5 ? P.grassD : '#6a7a44')); }
    tamarack(ms.x, S, r, { x: 670, base: MWL - 4, h: 40, w: 7, depth: dM });
    blackSpruce(ms.x, S, r, { x: 700, base: MWL - 5, h: 46, w: 5, depth: dM, phase: 1 });
    snag(ms.x, S, r, { x: 735, base: MWL - 3, h: 30, lean: 0.1, tw: 1, depth: dM, branches: 3 });
    reflect(mid.x, ms.c, MWL + 1, L, 0.5, PD.mid);
    mid.x.drawImage(ms.c, 0, 0);
    for (const [a, b] of [[20, 270], [330, 600], [600, 800], [840, 940]]) wildRice(mid.x, S, r, a, b, (x) => MWL + 1 + Math.sin(x * 0.07) * 1.5, 0.7, 10);

    // lily pads everywhere, and rice standing in the water
    const rp = rng(43);
    for (const [cx, n] of [[60, 9], [200, 7], [330, 10], [500, 8], [600, 6]]) for (let i = 0; i < n; i++)
      lilyPad(pads.x, S, rp, cx + (rp() - 0.5) * 60, 116 + rp() * 22, 2 + Math.round(rp() * 2), rp() < 0.25);
    for (const [a, b] of [[120, 170], [420, 470]]) wildRice(pads.x, S, rp, a, b, (x) => 126 + Math.sin(x * 0.2) * 3, 0.6, 12);

    // near water: big pads with flowers, and rice close by
    const rn = rng(44);
    for (const [cx, n] of [[80, 10], [330, 8], [520, 9]]) for (let i = 0; i < n; i++)
      lilyPad(near.x, S, rn, cx + (rn() - 0.5) * 90, 156 + rn() * 22, 5 + Math.round(rn() * 3), rn() < 0.3);
    wildRice(near.x, (h) => mixHex(S(h), '#0a0d12', 0.2), rn, 200, 260, (x) => 168 + Math.sin(x * 0.3) * 3, 0.7, 22);

    // foreground: cattail beds passing close, dark
    const f = front.x, rf = rng(45);
    const bed = (x0, x1, n) => { for (let i = 0; i < n; i++) {
      const x = x0 + rf() * (x1 - x0), h = 18 + rf() * 34, lean = (rf() - 0.5) * 6, dk = (c, k) => mixHex(S(c), '#090b12', k);
      line(f, x, H, x + lean, H - h, dk(P.grassD, 0.55 + rf() * 0.2));
      if (rf() < 0.45) rect(f, x + lean - 1, H - h - 6, 2, 7, dk('#6a4428', 0.35));
      else line(f, x + lean, H - h, x + lean + (rf() - 0.5) * 8, H - h - 6, dk(P.grass, 0.6));
    } };
    bed(150, 260, 26); bed(700, 760, 12); bed(1060, 1200, 30);
    return Object.assign({ base, far, mid, pads, near, front }, buildOverlays(L));
  },
  // a moose and calf feeding and a heron on the rice edge (both in the slow band), ducks in the pads, the loons
  wildlife(ctx, L, t, dt, sc) {
    const at = (wx, w, f) => { const o = ((sc * f) % w + w) % w; let x = wx - o; if (x < -60) x += w; return x; };
    if (!L.night) {
      const mx = at(470, PD.mid, 0.3);
      if (mx < W + 40) { moose(ctx, L, mx, PD.mwl + 4, -1, t, false); moose(ctx, L, mx - 24, PD.mwl + 6, 1, t, true); }
    }
    const hx = at(860, PD.mid, 0.3);
    if (hx < W + 20) heron(ctx, L, hx, PD.mwl + 3, t);
    if (!L.wx.rain) {                                  // swimming the other way, the ducklings behind
      const o = (((sc * 0.6 + t * 2.5) % PD.pads) + PD.pads) % PD.pads;
      let dx = 300 - o; if (dx < -60) dx += PD.pads;
      if (dx < W + 30) duckFamily(ctx, L, dx, 130, -1, 5);
    }
    this.drawLoons(ctx, L, dt, sc);
  },
};
