'use strict';
// Palette (daylight values; every use goes through the lighting shader S) and reusable painters.

const P = {
  skin: '#d9a27a', skinS: '#b47b58', hair: '#4a3020',
  hat: '#a38f5c', hatS: '#6f6240',
  jac: '#ad3a3a', jacS: '#6e1f2a',
  pants: '#55543f', pantsS: '#3a392b', boot: '#3a2618',
  rod: '#7a5a34', line: '#d8d8d0', bobR: '#e03a2a', bobW: '#f2efe6',
  // greens and shadows lean cool (teal / purple) so warm light reads against them
  pine: '#2b4a3c', pineD: '#16262c', pineL: '#4f7a52', spruce: '#1d3331',
  trunk: '#5e3e32', trunkD: '#32222b', trunkL: '#8a5a40',
  birch: '#e6e0d4', birchD: '#3a3236', leaf: '#5c8740', leafL: '#8aae52', leafD: '#33553a',
  granite: '#867c86', graniteD: '#5a5466', graniteL: '#aca2a6', lichen: '#b8c2a0', lichenD: '#8a9878',
  dirt: '#5a4434', dirtD: '#3a2c2c', needles: '#8a5530',
  grass: '#456e3a', grassL: '#76994a', grassD: '#2a422f', moss: '#557f3c', fern: '#568c42', bush: '#3a6238',
  flowerW: '#efe9dc', flowerY: '#f0cf4a', flowerP: '#d0589a', flowerV: '#8e6ccc',
  stone: '#6c6670', stoneD: '#423e4a', stoneL: '#958c92', soot: '#2a2628',
  iron: '#231d1b', ironL: '#4a3e38', ash: '#77706a',
  cedar: '#b67c45', cedarD: '#73482a', cedarL: '#d8a264', canoeIn: '#4a2e18',
  tent: '#c8662a', tentD: '#8a421e', tentL: '#e88a40',
};

// ---------- character (14 x 36, facing right, ~6.5 heads tall) ----------
// Head + torso come from a pixel map; arms and legs are jointed limbs solved with
// two-bone IK, so poses are given as hand / ankle targets in local coordinates.
const UPPER = [
  '.....hhhh.....', //  0 hat crown
  '....hhhhhh....', //  1
  '...HHHHHHHHH..', //  2 brim
  '.....rrsss....', //  3 face
  '.....rSssss...', //  4 ear + nose
  '......rsssS...', //  5 jaw
  '.......ss.....', //  6 neck
  '.....jjjjj....', //  7 shoulders
  '....jjjjjjj...', //  8
  '....jjjjjjj...', //  9
  '....jjjjjjj...', // 10
  '....jjjjjj....', // 11
  '....jjjjjj....', // 12
  '....jjjjjj....', // 13
  '....jjjjjj....', // 14
  '....jjjjjjj...', // 15
  '....jjjjjjj...', // 16
  '....kkkkkkk...', // 17 jacket hem
  '.....pppppp...', // 18 belt line
];
// Rain shell variants: hood up (frames the face, no hat) and hood down (bunched behind the neck, hat on).
const withRows = (rows) => UPPER.map((row, i) => (rows[i] != null ? rows[i] : row));
const UPPER_HOOD_UP = withRows({
  0: '.....cccc.....',
  1: '....cccccc....',
  2: '...cccccccC...',
  3: '...cccCrsss...',
  4: '...cccCSssss..',
  5: '....ccCrsssS..',
  6: '.....cccss....',
});
const UPPER_HOOD_DOWN = withRows({ 5: '...cC.rsssS...', 6: '...cccC.ss....', 7: '...ccjjjjj....' });
const RAINCOAT = { coat: '#2f6280', coatD: '#1e4358', coatL: '#5a90b0' };
const HIP = [7, 19], SHOULDER_NEAR = [7, 9], SHOULDER_FAR = [6, 9];
const THIGH = 8, SHIN = 8, UPPER_ARM = 6, FOREARM = 6;

function personColors(S) {
  return {
    h: S(P.hat), H: S(P.hatS), r: S(P.hair), s: S(P.skin), S: S(P.skinS),
    j: S(P.jac), J: S(P.jacS), k: S(P.jacS), p: S(P.pants), P: S(P.pantsS), b: S(P.boot),
  };
}

function drawMap(ctx, map, x, y, C) {
  for (let r = 0; r < map.length; r++) {
    const row = map[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === '.') continue;
      let col = C[ch];
      if (ch === 'j' && !C.shell && (c % 4 === 1 || r % 4 === 2)) col = C.J; // flannel plaid
      if (ch === 'j' && C.shell && c === row.lastIndexOf('j')) col = C.coatL; // wet sheen on the front edge
      ctx.fillStyle = col;
      ctx.fillRect(x + c, y + r, 1, 1);
    }
  }
}

// Two-bone IK: returns the middle joint (elbow/knee). `pick` chooses between the two solutions.
function ik(sx, sy, tx, ty, l1, l2, pick) {
  let dx = tx - sx, dy = ty - sy, d = Math.hypot(dx, dy);
  const max = l1 + l2 - 0.01;
  if (d > max) { dx *= max / d; dy *= max / d; d = max; }
  d = Math.max(d, 0.01);
  const a = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const th = Math.atan2(dy, dx);
  const e1 = [sx + Math.cos(th + a) * l1, sy + Math.sin(th + a) * l1];
  const e2 = [sx + Math.cos(th - a) * l1, sy + Math.sin(th - a) * l1];
  return { joint: pick(e1, e2), end: [sx + dx, sy + dy] };
}
const KNEE_FWD = (a, b) => (a[0] > b[0] ? a : b);
const ELBOW_DOWN = (a, b) => (a[1] > b[1] ? a : b);

function drawLeg(ctx, x, y, hip, ankle, thighCol, shinCol, bootCol) {
  const { joint: k, end: a } = ik(hip[0], hip[1], ankle[0], ankle[1], THIGH, SHIN, KNEE_FWD);
  line(ctx, x + hip[0] - 1, y + hip[1], x + k[0] - 1, y + k[1], thighCol, 3);
  line(ctx, x + k[0] - 1, y + k[1], x + a[0] - 1, y + a[1] - 1, shinCol, 2);
  rect(ctx, x + a[0] - 2, y + a[1], 5, 2, bootCol);
}

function drawArm(ctx, x, y, sh, hand, sleeveCol, skinCol) {
  const { joint: e, end: h } = ik(sh[0], sh[1], hand[0], hand[1], UPPER_ARM, FOREARM, ELBOW_DOWN);
  line(ctx, x + sh[0], y + sh[1], x + e[0], y + e[1], sleeveCol, 2);
  line(ctx, x + e[0], y + e[1], x + h[0], y + h[1], sleeveCol, 2);
  rect(ctx, x + h[0], y + h[1], 2, 2, skinCol);
}

// pose: { bob, feet:{near:[x,y], far:[x,y]}, hands:{near:[x,y], far:[x,y]}, rod:{x0,y0,x1,y1}, behind, front }
function drawPerson(ctx, S, x, y, pose) {
  x = Math.round(x); y = Math.round(y);
  const C = personColors(S);
  if (pose.rain) {
    Object.assign(C, { shell: true, j: S(RAINCOAT.coat), J: S(RAINCOAT.coatD), k: S(RAINCOAT.coatD), c: S(RAINCOAT.coat), C: S(RAINCOAT.coatD), coatL: S(RAINCOAT.coatL) });
  }
  const upper = pose.rain === 'up' ? UPPER_HOOD_UP : pose.rain === 'down' ? UPPER_HOOD_DOWN : UPPER;
  const bob = pose.bob || 0;
  const hip = [HIP[0], HIP[1] + bob];
  const feet = pose.feet || STAND.feet, hands = pose.hands || STAND.hands;
  drawArm(ctx, x, y, [SHOULDER_FAR[0], SHOULDER_FAR[1] + bob], hands.far, C.J, C.S);
  if (pose.behind) pose.behind(ctx, x, y);
  drawLeg(ctx, x, y, [hip[0] - 1, hip[1]], feet.far, C.P, C.P, S('#2a1c12'));
  drawLeg(ctx, x, y, hip, feet.near, C.p, C.p, C.b);
  drawMap(ctx, upper, x, y + bob, C);
  if (pose.rod) line(ctx, x + pose.rod.x0, y + pose.rod.y0, x + pose.rod.x1, y + pose.rod.y1, S(P.rod));
  drawArm(ctx, x, y, [SHOULDER_NEAR[0], SHOULDER_NEAR[1] + bob], hands.near, C.j, C.s);
  if (pose.front) pose.front(ctx, x, y);
}

const STAND = { feet: { near: [10, 34], far: [5, 34] }, hands: { near: [8, 20], far: [6, 20] } };

// Walk cycle: phase 0..1. Stance foot slides back along the ground (the world scrolls), swing foot lifts forward.
const STRIDE = 6;
function walkPose(phase) {
  const foot = (p) => {
    p = ((p % 1) + 1) % 1;
    if (p < 0.5) return [7 + STRIDE - (p / 0.5) * STRIDE * 2, 34];
    const q = (p - 0.5) / 0.5;
    return [7 - STRIDE + (1 - Math.cos(Math.PI * q)) * STRIDE, 34 - Math.sin(Math.PI * q) * 3];
  };
  return {
    bob: Math.cos(Math.PI * 4 * phase) > 0 ? 0 : -1,
    feet: { near: foot(phase), far: foot(phase + 0.5) },
  };
}
const WALK_CYCLE_SEC = 1.0, WALK_SPEED = (STRIDE * 2) / (WALK_CYCLE_SEC / 2); // px/s matching the stance foot

// ---------- fish (hanging, head up) ----------
const FISH = {
  walleye: { name: 'Walleye', b: '#a8913e', d: '#5e5020', w: '#e8dca0', len: 12 },
  smallmouth: { name: 'Smallmouth bass', b: '#8a6a34', d: '#4a3418', w: '#d0b070', len: 11 },
  pike: { name: 'Northern pike', b: '#5a7040', d: '#2e3e22', w: '#d8e0a0', len: 16 },
  laketrout: { name: 'Lake trout', b: '#7a8478', d: '#3e4640', w: '#dde2d8', len: 13 },
};
function drawFish(ctx, S, species, x, y) {
  const f = FISH[species];
  if (!f) return;
  const b = S(f.b), d = S(f.d), w = S(f.w);
  rect(ctx, x + 1, y, 2, 1, d);
  for (let i = 1; i < f.len - 2; i++) {
    rect(ctx, x, y + i, 4, 1, i < 3 ? d : b);
    px(ctx, x + 2, y + i, w);
    if (species === 'pike' && i % 2 === 0) px(ctx, x, y + i, w);
    if (species === 'smallmouth' && i % 3 === 0) rect(ctx, x, y + i, 2, 1, d);
    if (species === 'laketrout' && i % 2 === 1) px(ctx, x + 1, y + i, w);
  }
  rect(ctx, x + 1, y + f.len - 2, 2, 1, b);
  px(ctx, x, y + f.len - 1, d); px(ctx, x + 3, y + f.len - 1, d);
}

// ---------- canoe (side view) ----------
function drawCanoe(ctx, S, x, top, len, depth = 0) {
  const g = S(P.cedarD, depth), m = S(P.cedar, depth), l = S(P.cedarL, depth), inn = S(P.canoeIn, depth);
  for (let i = 0; i < len; i++) {
    const u = (i + 0.5) / len, e = Math.abs(2 * u - 1);
    const gy = top - Math.round(3 * Math.pow(e, 2.5));
    const ky = top + Math.round(5 * Math.pow(Math.sin(Math.PI * u), 0.55));
    const cx = x + i;
    if (e < 0.86) px(ctx, cx, gy - 1, inn);
    if (e < 0.55) px(ctx, cx, gy - 2, inn);
    px(ctx, cx, gy, g);
    if (ky > gy) px(ctx, cx, gy + 1, l);
    for (let yy = gy + 2; yy < ky; yy++) px(ctx, cx, yy, m);
    if (ky > gy + 1) px(ctx, cx, ky, g);
  }
  // thwarts / seats visible inside
  for (const u of [0.25, 0.5, 0.75]) px(ctx, x + Math.round(u * len), top - 1, l);
}

// ---------- tent (backpacking dome: sage rainfly, green side panel, black bathtub floor) ----------
const TENTC = {
  flyL: '#c9d2c6', fly: '#a7b6a5', flyM: '#93a592', flyD: '#71876f',
  side: '#6a8a64', sideD: '#46634a', floor: '#1c1e20', inner: '#e0782e', innerD: '#9a4a1e', pole: '#3a4038',
};
function drawTent(ctx, S, x, base, w, h) {
  const C = {}; for (const k in TENTC) C[k] = S(TENTC[k]);
  const cx = x + w * 0.46;
  for (let r = 0; r <= h; r++) {
    const y = base - h + r, v = r / h;
    // asymmetric dome: a little fuller on the right where the vestibule bulges
    const hl = w * 0.46 * Math.sqrt(1 - Math.pow(1 - v, 2));
    const hr = w * 0.54 * Math.sqrt(1 - Math.pow(1 - v, 2.2));
    const x0 = Math.round(cx - hl), x1 = Math.round(cx + hr);
    const seam = cx - hl + (hl + hr) * (0.42 + 0.22 * v); // pole sleeve curving down to the right
    const sideAt = cx + hr * (0.62 - 0.12 * v);
    for (let xx = x0; xx < x1; xx++) {
      let c;
      if (r >= h - 1) c = C.floor;                                    // bathtub floor edge
      else if (xx > sideAt) {
        const vest = v > 0.4 && xx < sideAt + (v - 0.4) * hr * 0.55;   // vestibule gap
        c = vest ? (xx < sideAt + 1 || r > h - 4 ? C.innerD : C.inner) : (xx > x1 - 2 ? C.sideD : C.side);
      } else if (Math.abs(xx - seam) < 0.8) c = C.flyD;
      else if (xx < seam) c = v < 0.35 ? C.flyL : (xx < x0 + 2 ? C.flyM : C.fly);
      else c = v < 0.3 ? C.fly : C.flyM;
      if (c === C.fly && r > 2 && (xx + Math.round(r * 0.6)) % 11 === 0) c = C.flyM;  // faint fabric creases
      rect(ctx, xx, y, 1, 1, c);
    }
    if (r > 0 && r < h - 1) px(ctx, x0, y, C.flyD);
  }
  // ridge pole and a lower hem shadow
  for (let k = 0; k < w * 0.5; k++) {
    const u = k / (w * 0.5), xx = cx - w * 0.2 + k * 0.9, yy = base - h + Math.pow(u - 0.4, 2) * h * 0.25;
    px(ctx, xx, yy, C.pole);
  }
  rect(ctx, x + w * 0.08, base - 2, w * 0.7, 1, C.flyD);
  // guy lines + stakes
  const gl = S('#c9c0a8');
  line(ctx, x + 4, base - h * 0.45, x - 5, base + 1, gl);
  line(ctx, x + w - 4, base - h * 0.5, x + w + 6, base + 1, gl);
}

// Big red-pine trunk running off the top of the screen (foreground framing). Bark: red-brown plates, dark furrows.
function redPineTrunk(ctx, L, rnd, o) {
  const S = L.S, dark = o.dark || 0;
  const sh = (hex) => (dark ? mixHex(S(hex), '#0b0d14', dark) : S(hex));
  const furrow = sh('#3a2420'), plate = sh('#7e4c3a'), plateL = sh('#a5654a'), plateD = sh('#5c3a30'), grey = sh('#8c7c74');
  const rimC = Rim.k > 0.12 ? mixHex(plateL, Rim.col, 0.5) : plateL;
  const sunRight = Rim.x > o.x + o.w / 2;
  const shift = []; for (let c = 0; c < 12; c++) shift.push(Math.floor(rnd() * 6));
  for (let y = 0; y <= o.base; y++) {
    const fromBase = o.base - y, flare = fromBase < 10 ? Math.round(Math.pow((10 - fromBase) / 10, 2) * o.w * 0.45) : 0;
    const x0 = o.x - flare, wid = o.w + flare * 2;
    for (let c = 0; c < wid; c++) {
      const u = c / (wid - 1), lit = sunRight ? u : 1 - u;
      const band = Math.floor((c + flare) / 3) % 12;
      const vert = (c + flare) % 3 === 0;
      const horiz = (y + shift[band]) % 7 === 0;
      let col = vert || horiz ? furrow : lit > 0.7 ? plateL : lit < 0.25 ? plateD : plate;
      if (!vert && !horiz && (y * 3 + c * 5 + shift[band]) % 23 === 0) col = grey;
      if (lit > 0.92 && !vert) col = rimC;
      rect(ctx, x0 + c, y, 1, 1, col);
    }
  }
  const pD = sh(P.pineD), pM = sh(P.pine), pL = sh(P.pineL);
  for (let y = 40 + rnd() * 10; y < o.base - 24; y += 10 + rnd() * 12) {  // dead stubs
    const sd = rnd() < 0.5 ? -1 : 1, sx = sd > 0 ? o.x + o.w : o.x - 1, len = 2 + rnd() * 3;
    line(ctx, sx, y, sx + sd * len, y - len * 0.5, furrow);
  }
  for (const [ly, sd, len] of o.limbs || []) {                         // live limbs with needle clumps
    const sx = sd > 0 ? o.x + o.w - 1 : o.x, ex = sx + sd * len, ey = ly - len * 0.35;
    line(ctx, sx, ly, ex, ey, furrow, 2);
    line(ctx, sx, ly - 1, ex, ey - 1, plateD);
    for (let k = 0.45; k <= 1.001; k += 0.275) {
      const cx = sx + (ex - sx) * k, cy = ly + (ey - ly) * k - 2;
      clump(ctx, rnd, cx, cy, 4 + len * 0.18 * k + rnd() * 2, 2.2 + rnd(), pD, pM, pL, !o.dark);
    }
  }
}

// Folding camp chair (black sling, aluminum frame), local to a seated person's sprite origin.
function campChair(ctx, S, x, y) {
  const fab = S('#26282c'), fabL = S('#3c4046'), fr = S('#8d929a'), frD = S('#5c6068');
  line(ctx, x + 1, y + 8, x + 3, y + 21, fr);            // back frame
  line(ctx, x + 2, y + 9, x + 5, y + 20, fab, 3);         // back sling
  px(ctx, x + 2, y + 9, fabL);
  for (let i = 0; i < 12; i++) px(ctx, x + 3 + i, y + 20 + (i > 2 && i < 10 ? 1 : 0), fab);   // seat sling sag
  rect(ctx, x + 3, y + 21, 11, 1, fab);
  line(ctx, x + 4, y + 21, x + 14, y + 27, frD);          // X legs
  line(ctx, x + 14, y + 21, x + 4, y + 27, fr);
  rect(ctx, x + 2, y + 27, 4, 1, frD);
  rect(ctx, x + 12, y + 27, 4, 1, fr);
}

// Stack of split firewood (log ends facing us) with a couple of loose pieces.
function woodPile(ctx, S, rnd, x, base) {
  const bark = S('#4a3020'), barkL = S('#6e4a30'), end = S('#c49a64'), endD = S('#9a7448'), ringC = S('#8a6640');
  const rows = [4, 3, 2], E = 5;
  rect(ctx, x - 1, base, rows[0] * E + 2, 1, S(P.grassD));
  rows.forEach((cnt, r) => {
    for (let i = 0; i < cnt; i++) {
      const lx = x + r * Math.floor(E / 2) + i * E + Math.round(rnd() - 0.5), ly = base - E - r * (E - 1);
      rect(ctx, lx + 1, ly, E - 2, 1, bark); rect(ctx, lx, ly + 1, E, E - 2, bark); rect(ctx, lx + 1, ly + E - 1, E - 2, 1, bark);
      rect(ctx, lx + 1, ly + 1, E - 2, E - 2, rnd() < 0.5 ? end : endD);
      px(ctx, lx + 2, ly + 2, ringC);
      px(ctx, lx + E - 1, ly + 1, barkL);
    }
  });
  line(ctx, x - 9, base, x - 1, base - 3, bark, 2);       // loose split pieces
  line(ctx, x - 8, base - 1, x - 1, base - 4, end);
  line(ctx, x + 21, base, x + 28, base - 1, barkL, 2);
}// ---------- vegetation ----------
function pineTree(ctx, S, rnd, o) {
  const d = o.depth || 0, x = o.x, base = o.base, h = o.h, tw = o.tw || 1, lean = o.lean || 0, spread = o.spread || 1;
  const low = o.low == null ? 0.45 : o.low;
  const bark = o.bark || [P.trunk, P.trunkD, P.trunkL];          // o.bark: [trunk, dark, light], e.g. a red pine's
  const tr = S(bark[0], d), trD = S(bark[1], d), trL = S(bark[2], d);
  const xAt = (i) => x + lean * h * Math.pow(i / h, 2);
  for (let i = 0; i <= h; i++) {
    const yy = base - i, xx = Math.round(xAt(i));
    const w = Math.max(1, Math.round(tw * (1 - 0.5 * i / h)));
    rect(ctx, xx, yy, 1, 1, trD);
    if (w > 1) rect(ctx, xx + 1, yy, w - 1, 1, tr);
    if (w > 2 && (i % 5) < 3) px(ctx, xx + w - 1, yy, trL);
    if (Rim.k > 0.12 && d < 0.3 && i % 9 < 7) px(ctx, Rim.x > xx ? xx + w - 1 : xx, yy, Rim.col); // lit bark edge
  }
  const n = o.clumps || Math.max(3, Math.round(h / 9));
  const fD = S(P.pineD, d), f = S(P.pine, d), fL = S(P.pineL, d);
  const rim = d < 0.3;
  if (h > 50) { // self-pruned stubs and the odd small live branch below the crown
    for (let i = h * 0.16; i < h * low - 4; i += 6 + rnd() * 8) {
      const yy = base - i, xx = Math.round(xAt(i)), sd = rnd() < 0.5 ? -1 : 1, len = 2 + rnd() * 4;
      const sx = sd > 0 ? xx + Math.max(1, tw) - 1 : xx, ex = sx + sd * len, ey = yy - len * 0.6;
      line(ctx, sx, yy, ex, ey, trD);
      if (rnd() < 0.35) clump(ctx, rnd, ex + sd, ey - 1, 2.5 + rnd() * 2.5, 1.6, fD, f, fL, rim);
    }
  }
  let side = rnd() < 0.5 ? -1 : 1;
  for (let k = 0; k < n; k++) {
    const fr = Math.min(1, low + (1 - low) * (k / Math.max(1, n - 1)) + (rnd() - 0.5) * 0.06);
    const i = fr * h, cy = base - i, cx0 = xAt(i);
    const top = k === n - 1;
    const rx = (top ? 3 + rnd() * 3 : 4 + rnd() * 8) * spread * (1 - 0.35 * fr);
    const ry = top ? 2.5 : 1.5 + rnd() * 1.8;
    const off = top ? lean * 4 : side * (rx * 0.55 + rnd() * 3) + lean * 6;
    side = -side;
    const cx = cx0 + off;
    if (!top) line(ctx, cx0, cy + 1, cx, cy + 1, trD);
    clump(ctx, rnd, cx, cy, rx, ry * (o.fluff || 1.5), fD, f, fL, rim);
  }
}

// Warm rim light on the sun-facing edges of foliage (set per scene build from the lighting).
const Rim = { k: 0, x: 160, col: '#ffd890' };
function setRim(L) {
  if (L.sun.up && L.wx.cloud < 0.95) {
    const low = clamp01((L.sun.y - 18) / 80); // 0 at noon, 1 at the horizon
    Rim.k = (0.06 + low * 0.3) * (L.sun.vis ? 1 : 0.4);
    Rim.col = rgb2hex(mixRGB(L.sun.col, [255, 160, 70], 0.45));
    Rim.x = L.sun.x;
  } else if (L.night && L.wx.cloud < 0.9) {
    Rim.k = 0.1; Rim.col = '#7d8cb0'; Rim.x = 62;
  } else Rim.k = 0;
}

// A tufty foliage mass made of several overlapping puffs (dark underside, lit top).
function clump(ctx, rnd, cx, cy, rx, ry, fD, f, fL, rim = false) {
  const n = 2 + Math.round(rx / 2.5);
  const puffs = [];
  for (let i = 0; i < n; i++) {
    const u = n === 1 ? 0.5 : i / (n - 1);
    puffs.push({ x: cx - rx + u * rx * 2 + (rnd() - 0.5) * 2, y: cy + (rnd() - 0.5) * ry * 0.6, r: ry * (0.55 + rnd() * 0.5) * (1 - Math.abs(u - 0.5) * 0.7) + 0.6 });
  }
  for (const p of puffs) ellipseFill(ctx, p.x, p.y + 0.6, p.r * 1.5, p.r, fD, rnd, 1.5);
  for (const p of puffs) ellipseFill(ctx, p.x - 0.4, p.y - 0.4, p.r * 1.2, p.r * 0.7, f, rnd, 1.5);
  for (const p of puffs) {
    const k = Math.round(p.r * 2);
    for (let q = 0; q < k; q++) px(ctx, p.x - p.r + rnd() * p.r * 1.8, p.y - p.r * 0.75 + rnd() * p.r * 0.6, fL);
    if (rnd() < 0.5) px(ctx, p.x + (rnd() - 0.5) * p.r, p.y + p.r * 0.2, fD);
  }
  // needle tips poking out
  for (let q = 0; q < rx; q++) px(ctx, cx - rx * 1.2 + rnd() * rx * 2.4, cy + (rnd() - 0.5) * ry * 1.2, rnd() < 0.5 ? f : fD);
  if (rim && Rim.k > 0) {
    for (const p of puffs) {
      const side = Rim.x > p.x ? 1 : -1, r = Math.max(1, Math.floor(p.r));
      for (let dy = -r; dy <= 0; dy++) {
        if (rnd() > Rim.k * 1.6) continue;
        const hw = p.r * 1.2 * Math.sqrt(Math.max(0, 1 - (dy * dy) / (p.r * p.r)));
        px(ctx, p.x - 0.4 + side * (hw - 0.5), p.y - 0.4 + dy * 0.7, Rim.col);
      }
      if (rnd() < Rim.k * 2) px(ctx, p.x + (rnd() - 0.3 * side) * p.r * side, p.y - p.r * 0.7, Rim.col);
    }
  }
}

function spruceTree(ctx, S, rnd, o) {
  const d = o.depth || 0, x = o.x, base = o.base, h = Math.max(4, Math.round(o.h)), w = o.w || 5;
  const f = S(P.spruce, d), fL = S(P.pine, d), fD = S(P.pineD, d);
  const ph = o.phase || 0;
  const rim = Rim.k > 0 && d < 0.3, side = Rim.x > x ? 1 : -1;
  for (let i = 0; i < h; i++) {
    const t = i / h, yy = base - i;
    let half = (1 - t) * w;
    half *= 0.68 + 0.32 * (((i + ph) % 4) / 3);  // drooping tiers
    half += (rnd() - 0.5) * 1.4;
    if (t > 0.9) half = Math.min(half, 0.6);
    const L = Math.round(x - half), R = Math.round(x + half);
    rect(ctx, L, yy, R - L + 1, 1, f);
    if (R - L > 2) {
      px(ctx, R, yy, fL); px(ctx, L, yy, fD);
      if ((i + ph) % 4 === 0) rect(ctx, L, yy, R - L + 1, 1, fD); // tier underside
      if (rnd() < 0.35) px(ctx, L + 1 + rnd() * (R - L - 1), yy, fL);
      if (rim && rnd() < Rim.k * 1.5) px(ctx, side > 0 ? R : L, yy, Rim.col);
    }
  }
  px(ctx, x, base - h, f);
  if (rim) px(ctx, x, base - h - 1, Rim.col);
}

function birchTree(ctx, S, rnd, o) {
  const d = o.depth || 0, x = o.x, base = o.base, h = o.h, lean = o.lean || 0;
  const b = S(P.birch, d), bD = S(P.birchD, d), bS = S('#a8a0a4', d);
  const xAt = (i) => x + lean * h * Math.pow(i / h, 1.5);
  for (let i = 0; i <= h; i++) {
    const xx = Math.round(xAt(i)), yy = base - i;
    rect(ctx, xx, yy, 2, 1, b);
    px(ctx, xx, yy, bS);
    if (rnd() < 0.22) rect(ctx, xx, yy, 1 + Math.round(rnd()), 1, bD); // dark lenticels
  }
  const lD = S(P.leafD, d), l = S(P.leaf, d), lL = S(P.leafL, d);
  const n = o.clumps || 5;
  for (let k = 0; k < n; k++) {
    const fr = 0.45 + 0.55 * (k / (n - 1)), i = fr * h;
    const cx = xAt(i) + (k % 2 ? 1 : -1) * (2 + rnd() * 5), cy = base - i;
    clump(ctx, rnd, cx, cy, 4 + rnd() * 4, 3 + rnd() * 2, lD, l, lL, d < 0.3);
  }
}

function fern(ctx, S, rnd, x, y, size = 6, d = 0, dark = 0) {
  const shade = (hex) => (dark ? mixHex(S(hex, d), '#0c0e14', dark) : S(hex, d));
  const c = shade(P.fern), cL = shade(P.grassL), cD = shade(P.grassD);
  const fronds = 3 + Math.floor(rnd() * 3);
  for (let f = 0; f < fronds; f++) {
    const ang = -Math.PI / 2 + (f / (fronds - 1) - 0.5) * 2.4 + (rnd() - 0.5) * 0.3;
    const len = size * (0.7 + rnd() * 0.5);
    for (let k = 0; k < len; k++) {
      const fx = x + Math.cos(ang) * k, fy = y + Math.sin(ang) * k + k * k * 0.045;
      px(ctx, fx, fy, c);
      if (k % 2 === 0 && k < len - 1) { px(ctx, fx - Math.sin(ang), fy + 1, cD); px(ctx, fx + Math.sin(ang) * 0.5, fy - 1, cL); }
    }
  }
}

function bush(ctx, S, rnd, x, y, w, h, d = 0) {
  clump(ctx, rnd, x, y, w / 2, h / 2, S(P.grassD, d), S(P.bush, d), S(P.leaf, d), d < 0.3);
}

function flowers(ctx, S, rnd, x, y, n = 3) {
  const cols = [P.flowerW, P.flowerY, P.flowerP, P.flowerV];
  const c = S(cols[Math.floor(rnd() * cols.length)]);
  for (let i = 0; i < n; i++) {
    const fx = x + (rnd() - 0.5) * 6, fy = y + (rnd() - 0.5) * 3;
    px(ctx, fx, fy + 1, S(P.grassD));
    px(ctx, fx, fy, c);
  }
}

// Lush ground: grass with depth shading, blade texture, moss, a rocky shoreline lip. Returns topAt(x).
function grassGround(ctx, S, rnd, pts, opt = {}) {
  const topAt = (x) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
      if (x >= x0 && x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    }
    return pts[pts.length - 1][1];
  };
  const g0 = S(P.grassD), g1 = S(P.grass), g2 = S(P.grassL), moss = S(P.moss);
  const gr = S(P.granite), grD = S(P.graniteD), grL = S(P.graniteL);
  for (let x = 0; x < W; x++) {
    const ty = Math.round(topAt(x));
    rect(ctx, x, ty, 1, H - ty, g1);
    for (let y = ty + 2; y < H; y++) {
      const t = (y - ty) / (H - ty), r = rnd();
      if (r < 0.2 + t * 0.34) px(ctx, x, y, g0);
      else if (r > 0.94 - (1 - t) * 0.08) px(ctx, x, y, g2);
    }
    // rocky shoreline lip
    if (opt.shore !== false) {
      rect(ctx, x, ty, 1, 2, rnd() < 0.5 ? gr : grD);
      if (rnd() < 0.3) px(ctx, x, ty, grL);
    }
  }
  if (opt.shore !== false) {
    for (let i = 0; i < 26; i++) {
      const x = rnd() * W, ty = topAt(x);
      stone(ctx, S, rnd, x, ty + 1, 4 + rnd() * 8, 3 + rnd() * 3);
    }
  }
  // blades, moss patches
  for (let i = 0; i < 1100; i++) {
    const x = rnd() * W, ty = topAt(x) + 3, y = ty + rnd() * (H - ty);
    const hh = 1 + Math.round(rnd() * 2);
    rect(ctx, x, y - hh, 1, hh, rnd() < 0.4 ? g2 : g0);
  }
  for (let i = 0; i < 18; i++) {
    const x = rnd() * W, ty = topAt(x) + 4, y = ty + rnd() * (H - ty);
    ellipseFill(ctx, x, y, 3 + rnd() * 5, 1 + rnd() * 1.5, moss, rnd, 1.5);
  }
  return topAt;
}

function tuft(ctx, S, rnd, x, y, n = 4, hmax = 4, d = 0) {
  const g = S(P.grass, d), gL = S(P.grassL, d), gD = S(P.grassD, d);
  for (let i = 0; i < n; i++) {
    const bx = x + Math.round((rnd() - 0.5) * n * 1.5);
    const hh = 1 + Math.round(rnd() * hmax);
    const lean = (rnd() - 0.5) * 2;
    for (let j = 0; j < hh; j++) px(ctx, bx + Math.round((lean * j) / hh), y - j, j === hh - 1 ? gL : rnd() < 0.5 ? g : gD);
  }
}

function stone(ctx, S, rnd, cx, cy, w, h, d = 0, soot = 0) {
  const c = S(P.stone, d), cL = S(P.stoneL, d), cD = S(P.stoneD, d);
  ellipseFill(ctx, cx, cy, w / 2, h / 2, cD, rnd, 1);
  ellipseFill(ctx, cx - 0.5, cy - 0.7, w / 2 - 0.8, h / 2 - 0.9, c, rnd, 1);
  ellipseFill(ctx, cx - 1, cy - h * 0.28, w / 2 - 2, Math.max(1, h / 4 - 0.5), cL, rnd, 1);
  if (soot) ellipseFill(ctx, cx + soot * w * 0.3, cy, w * 0.2, h * 0.35, S(P.soot, d), rnd, 1);
  for (let i = 0; i < w / 3; i++) if (rnd() < 0.5) px(ctx, cx - w / 3 + rnd() * w * 0.66, cy - h / 3 + rnd() * h * 0.6, rnd() < 0.5 ? cL : cD);
}

// Granite ground below a polyline; returns topAt(x).
function graniteGround(ctx, S, rnd, pts, opt = {}) {
  const topAt = (x) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
      if (x >= x0 && x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    }
    return pts[pts.length - 1][1];
  };
  const g = S(P.granite), gD = S(P.graniteD), gL = S(P.graniteL), li = S(P.lichen), liD = S(P.lichenD);
  for (let x = 0; x < W; x++) {
    const ty = Math.round(topAt(x));
    rect(ctx, x, ty, 1, H - ty, g);
    px(ctx, x, ty, gL);
    if (rnd() < 0.5) px(ctx, x, ty + 1, gL);
    px(ctx, x, ty - 1, opt.edge || gD);
  }
  // shading toward the bottom
  for (let y = H - 26; y < H; y++)
    for (let x = 0; x < W; x++) if (rnd() < ((y - (H - 26)) / 26) * 0.5 && y > topAt(x) + 2) px(ctx, x, y, gD);
  // lichen patches + specks
  for (let i = 0; i < (opt.lichen || 90); i++) {
    const x = rnd() * W, ty = topAt(x), y = ty + 2 + rnd() * (H - ty);
    const r = 1 + rnd() * 2.5;
    ellipseFill(ctx, x, y, r * 1.6, r * 0.6, rnd() < 0.6 ? li : liD, rnd, 1);
  }
  for (let i = 0; i < 700; i++) {
    const x = rnd() * W, ty = topAt(x), y = ty + 2 + rnd() * (H - ty);
    px(ctx, x, y, rnd() < 0.5 ? gD : gL);
  }
  // cracks
  for (let i = 0; i < 10; i++) {
    let x = rnd() * W, y = topAt(x) + 4 + rnd() * 30;
    const len = 4 + rnd() * 14, dir = (rnd() - 0.5) * 1.4;
    for (let k = 0; k < len; k++) { px(ctx, x, y, gD); x += 1; y += dir + (rnd() - 0.5); }
  }
  return topAt;
}

function dirtPatch(ctx, S, rnd, cx, cy, rx, ry) {
  // packed earth that frays into the grass at its edge
  const d = S(P.dirt), dD = S(P.dirtD), n = S(P.needles);
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const q = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
      if (q > 1) continue;
      if (q > 0.5 && rnd() < (q - 0.5) / 0.5) continue;
      const r = rnd();
      px(ctx, x, y, r < 0.5 ? dD : r < 0.88 ? d : n);
    }
  }
}

// Round log lying on the ground, seen from the side with a slight tilt; cut face on one end.
function logSeat(ctx, S, x, y, len, o = {}) {
  const tilt = o.tilt || 0, face = o.face || 'right', D = o.d || 6;
  const b = S(P.trunk), bD = S(P.trunkD), bL = S(P.trunkL), sh = S(P.grassD);
  const wood = S('#c49a6a'), ring = S('#8a6640');
  for (let i = 0; i < len; i++) {
    const cx = x + i, cy = Math.round(y + tilt * i);
    const cap = i === 0 || i === len - 1 ? 1 : 0;           // rounded ends
    rect(ctx, cx, cy + D, 1, 1, sh);                        // contact shadow
    for (let r = cap; r < D - cap; r++) {
      let c = r === 0 ? bL : r >= D - 2 ? bD : b;
      if (r > 0 && r < D - 2 && (i * 5 + r * 3) % 11 === 0) c = bD;   // bark furrows
      if (r === 1 && i % 7 === 3) c = bL;
      px(ctx, cx, cy + r, c);
    }
  }
  // cut face (an ellipse turned toward us) on one end
  const ex = face === 'right' ? x + len - 1 : x, ey = Math.round(y + tilt * (face === 'right' ? len - 1 : 0));
  for (let r = 0; r < D; r++) {
    const half = Math.round(Math.sqrt(1 - Math.pow((r - (D - 1) / 2) / (D / 2), 2)) * 1.6);
    for (let k = 0; k <= half; k++) px(ctx, ex + (face === 'right' ? k : -k), ey + r, r === 0 || r === D - 1 || k === half ? bD : wood);
  }
  px(ctx, ex + (face === 'right' ? 1 : -1), ey + Math.floor(D / 2), ring);
  // a broken branch stub
  if (o.stub) line(ctx, x + Math.round(len * 0.35), Math.round(y + tilt * len * 0.35), x + Math.round(len * 0.35) - 2, Math.round(y + tilt * len * 0.35) - 3, bD);
}

// Canoe that can take a hull colour (the camp canoe is green, like the photos).
const CANOE_GREEN = { cedarD: '#22402c', cedar: '#3d6a48', cedarL: '#6a9468', canoeIn: '#b9ab86' };
function drawCanoePal(ctx, S, x, top, len, pal) {
  const save = { cedarD: P.cedarD, cedar: P.cedar, cedarL: P.cedarL, canoeIn: P.canoeIn };
  Object.assign(P, pal);
  try { drawCanoe(ctx, S, x, top, len); } finally { Object.assign(P, save); }
}
// ---------- fuller backgrounds ----------
const P2 = {
  hill: '#56628a', hillD: '#414a6c',
  snag: '#a39c98', snagD: '#5f5862', snagL: '#cfc6bc',
  reed: '#7d8444', reedL: '#b0a45e', reedD: '#4e5a32', cattail: '#5a3a24',
  aspen: '#8fa046', aspenL: '#c0c45e', decid: '#4f7c3c', decidL: '#7ea44c',
};

// Rolling ridge silhouette with a fuzzy treeline crest.
function ridge(ctx, L, seed, base, topMin, topMax, depth, col = P2.hill) {
  const r = rng(seed), c = L.S(col, depth), cT = L.S(P.spruce, depth + 0.05);
  const p1 = r() * 6, p2 = r() * 6, p3 = r() * 6;
  for (let x = 0; x < W; x++) {
    const n = 0.5 + 0.28 * Math.sin(x * 0.018 + p1) + 0.15 * Math.sin(x * 0.047 + p2) + 0.07 * Math.sin(x * 0.11 + p3);
    const top = Math.round(topMin + (topMax - topMin) * (1 - n));
    rect(ctx, x, top, 1, base - top, c);
    if (r() < 0.55) px(ctx, x, top - 1 - (r() < 0.3 ? 1 : 0), cT);
  }
}

// Mixed shoreline forest: spruce spires among rounded aspen/birch crowns.
function mixedForest(ctx, L, rnd, x0, x1, base, hMin, hMax, depth, taper = 0) {
  const S = L.S;
  const leafy = [[P.leafD, P2.decid, P2.decidL], [P.leafD, P2.aspen, P2.aspenL], [P.pineD, P.bush, P.leaf]];
  for (let x = x0; x < x1; x += 2 + Math.floor(rnd() * 3)) {
    const k = taper ? clamp01((x - x0) / taper) : 1;
    const h = (hMin + rnd() * (hMax - hMin)) * (0.35 + 0.65 * k);
    if (rnd() < 0.55) spruceTree(ctx, S, rnd, { x, base, h, w: Math.max(1.5, h * 0.2), depth, phase: Math.floor(rnd() * 4) });
    else {
      const cols = leafy[Math.floor(rnd() * leafy.length)];
      const rr = h * 0.32;
      clump(ctx, rnd, x, base - h * 0.55, rr * 1.1, rr, S(cols[0], depth), S(cols[1], depth), S(cols[2], depth), depth < 0.3);
      rect(ctx, x, base - h * 0.3, 1, h * 0.3, S(rnd() < 0.3 ? P.birch : P.trunkD, depth));
    }
  }
}

// Dead, silvered snag with a broken top and bare branches.
function snag(ctx, S, rnd, o) {
  const d = o.depth || 0, x = o.x, base = o.base, h = o.h, lean = o.lean || 0, tw = o.tw || 2;
  const c = S(P2.snag, d), cD = S(P2.snagD, d), cL = S(P2.snagL, d);
  const xAt = (i) => x + lean * i;
  for (let i = 0; i <= h; i++) {
    const w = Math.max(1, Math.round(tw * (1 - 0.45 * i / h)));
    const xx = Math.round(xAt(i)), yy = base - i;
    rect(ctx, xx, yy, w, 1, c);
    px(ctx, xx, yy, cD);
    if (w > 1 && i % 4 < 2) px(ctx, xx + w - 1, yy, cL);
    if (Rim.k > 0.12 && d < 0.3 && i % 9 < 6) px(ctx, Rim.x > xx ? xx + w - 1 : xx, yy, Rim.col);
  }
  // jagged broken top
  for (let k = 0; k < 3; k++) px(ctx, xAt(h) + (rnd() - 0.5) * 2, base - h - 1 - k * rnd() * 2, c);
  const n = o.branches || 6;
  for (let b = 0; b < n; b++) {
    const i = h * (0.35 + 0.6 * rnd()), bx = xAt(i), by = base - i;
    const side = rnd() < 0.5 ? -1 : 1, len = 4 + rnd() * 10 * (1 - i / h + 0.3);
    const ex = bx + side * len, ey = by - len * (0.3 + rnd() * 0.5);
    line(ctx, bx, by, ex, ey, cD);
    if (len > 6) line(ctx, (bx + ex) / 2, (by + ey) / 2, (bx + ex) / 2 + side * 3, (by + ey) / 2 - 4, cD);
  }
}

// Reeds, sedge and cattails along a shoreline.
function reeds(ctx, S, rnd, x0, x1, yAt, density = 0.7, hMax = 10) {
  const c = S(P2.reed), cL = S(P2.reedL), cD = S(P2.reedD), ct = S(P2.cattail);
  for (let x = x0; x < x1; x++) {
    if (rnd() > density) continue;
    const y = yAt(x) + 1, h = 3 + Math.round(rnd() * hMax), lean = (rnd() - 0.5) * 3;
    for (let j = 0; j < h; j++) px(ctx, x + Math.round((lean * j) / h), y - j, j > h - 3 ? cL : rnd() < 0.5 ? c : cD);
    if (h > 8 && rnd() < 0.12) rect(ctx, x + Math.round(lean) , y - h - 2, 1, 3, ct);
  }
}

// Dark foreground leaf (pixel-filled, pointed both ends).
function leaf(ctx, col, x, y, len, wid, ang) {
  const ca = Math.cos(ang), sa = Math.sin(ang);
  ctx.fillStyle = col;
  for (let t = 0; t <= len; t += 0.5) {
    const hw = wid * Math.sin(Math.PI * t / len);
    for (let s = -hw; s <= hw; s += 0.7) ctx.fillRect(Math.round(x + ca * t - sa * s), Math.round(y + sa * t + ca * s), 1, 1);
  }
}

// Big silhouetted plants framing a bottom corner (like a close-up shoreline).
function foregroundPlants(ctx, L, rnd, x0, x1, opt = {}) {
  const S = L.S;
  const dk = (hex, k) => mixHex(S(hex), '#090b12', k);
  const cols = [dk(P.grassD, 0.72), dk(P.bush, 0.66), dk(P.fern, 0.7)];
  for (let i = 0; i < (opt.leaves ?? 14); i++) {
    const x = x0 + rnd() * (x1 - x0), y = H + 2 - rnd() * (opt.rise || 10);
    leaf(ctx, cols[i % 3], x, y, 10 + rnd() * 14, 2 + rnd() * 2.5, -Math.PI / 2 + (rnd() - 0.5) * 1.8);
  }
  for (let i = 0; i < (opt.cattails ?? 4); i++) {
    const x = x0 + rnd() * (x1 - x0), h = 22 + rnd() * 18;
    line(ctx, x, H, x + (rnd() - 0.5) * 4, H - h, cols[0]);
    rect(ctx, x - 1, H - h - 5, 2, 6, dk(P2.cattail, 0.6));
  }
}

// ---------- rainy camp: tarp lean-to, paddle pole, canister stove ----------
// A-frame tarp on a ridgeline between two trees, its front slope seen from slightly above:
// lit top surface from the ridge (R) down to the sagging front hem (F); under the hem, the dark interior
// (underside of the back slope) running down to its staked back edge (K). Points are [x, y].
const TARP = { R0: [127, 102], R1: [189, 105], F0: [118, 123], F1: [196, 126], K0: [131, 142], K1: [182, 143], sag: 3 };
const TARPC = { top: '#5b7a50', topD: '#3d5838', hem: '#2a3d27', inT: '#162217', inB: '#2a3a28', seam: '#33492f', shine: '#8aa47e', rope: '#d8cfb4', stake: '#6e4a30' };
function tarpFront(x, T = TARP) {
  const { F0, F1, sag } = T, u = clamp01((x - F0[0]) / (F1[0] - F0[0]));
  return F0[1] + (F1[1] - F0[1]) * u + sag * Math.sin(Math.PI * u);
}
function drawTarp(ctx, S, T = TARP) {
  const C = {}; for (const k in TARPC) C[k] = S(TARPC[k]);
  const { R0, R1, F0, F1, K0, K1 } = T;
  const lerp = (p, q, u) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
  const hem = (u) => { const p = lerp(F0, F1, u); return [p[0], tarpFront(p[0], T)]; };
  const r = rng(9);
  // interior: from the hem down to the back edge, darkest just under the roof
  ellipseFill(ctx, (K0[0] + K1[0]) / 2, K0[1] + 5, (K1[0] - K0[0]) * 0.6, 6, 'rgba(10,14,10,0.3)', r, 2);   // dry ground under it
  for (let v = 0; v <= 1; v += 0.015) for (let u = 0; u <= 1; u += 0.006) {
    const h = hem(u), k = lerp(K0, K1, u), x = h[0] + (k[0] - h[0]) * v, y = h[1] + (k[1] - h[1]) * v;
    ctx.fillStyle = mixHex(C.inT, C.inB, v); ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
  }
  // front slope, top surface: lighter at the ridge, darker toward the hem; centre seam; tension folds
  for (let v = 0; v <= 1; v += 0.02) for (let u = 0; u <= 1; u += 0.006) {
    const rp = lerp(R0, R1, u), h = hem(u), x = rp[0] + (h[0] - rp[0]) * v, y = rp[1] + (h[1] - rp[1]) * v;
    let c = mixHex(C.top, C.topD, Math.pow(v, 1.2));
    if (Math.abs(u - 0.5) < 0.006) c = C.seam;
    else if (Math.abs(v - 2 * Math.abs(u - 0.5)) < 0.03 && v > 0.15) c = mixHex(c, C.topD, 0.55);
    else if (r() < 0.02) c = mixHex(c, C.shine, 0.5); // wet sheen
    ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
  }
  for (let u = 0; u <= 1; u += 0.006) { const h = hem(u); px(ctx, h[0], h[1], C.hem); px(ctx, h[0], h[1] + 1, C.hem); }
  // ridgeline (runs past the tarp to the two trees) and guy lines to stakes
  line(ctx, R0[0] - 1, R0[1] - 1, R1[0] + 1, R1[1] - 1, C.rope);
  for (const [p, sx, sy] of [[F0, F0[0] - 9, 150], [F1, F1[0] + 9, 147]]) {
    line(ctx, p[0], p[1], sx, sy, C.rope); rect(ctx, sx, sy - 1, 1, 3, C.stake);
  }
  for (const k of [K0, K1]) rect(ctx, k[0], k[1], 1, 2, C.stake);
}
// Backpacking canister stove with a small pot. base = ground y under the canister.
function drawStove(ctx, S, x, base, on, t, pot = true) {
  const can = S('#3f5f7e'), canL = S('#7d9cbc'), band = S('#d8d2c0'), steel = S('#5c6168');
  const potC = S('#9aa0a8'), potL = S('#c8ccd2'), potD = S('#5c6168');
  rect(ctx, x + 1, base - 4, 5, 4, can); px(ctx, x + 2, base - 4, canL); rect(ctx, x + 1, base - 2, 5, 1, band);
  rect(ctx, x + 3, base - 6, 1, 2, steel);                                  // valve / burner neck
  line(ctx, x, base - 6, x + 6, base - 6, steel);                           // pot supports
  if (on) {
    const f = Math.floor(t * 14) % 3;
    for (let i = 1; i < 6; i++) if ((i + f) % 3) px(ctx, x + i, base - 7, (i + f) % 2 ? '#6ab8ff' : '#c4e4ff');
  }
  if (!pot) return;
  rect(ctx, x - 1, base - 13, 9, 6, potC); rect(ctx, x - 1, base - 13, 9, 1, potL);
  rect(ctx, x + 6, base - 12, 1, 5, potD); rect(ctx, x - 1, base - 8, 9, 1, potD);
  rect(ctx, x + 2, base - 14, 3, 1, potD);                                  // lid knob
  line(ctx, x + 8, base - 12, x + 11, base - 13, potD);                     // handle
}

// ---------- canoe fishing ----------
// Full-size green canoe, side view, seen from slightly above so the far gunwale and inside show.
// part: 'inner' (inside + seats, drawn before the paddler) or 'hull' (near side, drawn after, hides the legs).
function canoeSide(ctx, S, x, top, len, part) {
  const C = { rail: S('#17241b'), hull: S('#3d6a48'), hullL: S('#6a9468'), hullD: S('#28452f'), inner: S('#2c4a34'), innerL: S('#4a6e50'), seat: S('#b08a58') };
  for (let i = 0; i < len; i++) {
    const u = (i + 0.5) / len, e = Math.abs(2 * u - 1), cx = x + i;
    const gy = top - Math.round(5 * Math.pow(e, 3));          // sheer rises toward bow and stern
    const wl = top + 7;
    const stem = e > 0.88 ? (e - 0.88) / 0.12 : 0;
    const bot = Math.round(wl - stem * (wl - gy - 1));
    if (part === 'inner') {
      const depth = Math.round(3 * (1 - Math.pow(e, 1.6)));
      for (let k = 1; k <= depth; k++) px(ctx, cx, gy - k, k === depth ? C.rail : k === 1 ? C.inner : C.innerL);
    } else {
      px(ctx, cx, gy, C.rail);
      for (let y = gy + 1; y <= bot; y++) px(ctx, cx, y, y === gy + 1 ? C.hullL : y > bot - 2 ? C.hullD : C.hull);
    }
  }
  if (part === 'inner') for (const u of [0.2, 0.5, 0.8]) rect(ctx, x + Math.round(u * len), top - 3, 2, 3, C.seat);
}

// Canvas portage pack with leather straps.
function duluthPack(ctx, S, x, y) {
  const c = S('#8c7c50'), cD = S('#665a38'), cL = S('#b0a070'), st = S('#4a2e1a'), bk = S('#c8b070');
  rect(ctx, x, y - 8, 13, 9, c); rect(ctx, x, y - 8, 13, 1, cL); rect(ctx, x + 11, y - 7, 2, 8, cD);
  rect(ctx, x + 1, y - 9, 11, 3, cD);                               // top flap
  for (const sx of [3, 9]) { rect(ctx, sx + x, y - 9, 1, 8, st); px(ctx, sx + x, y - 4, bk); }
}

function lilyPad(ctx, S, rnd, x, y, r, flower) {
  const pad = S('#4d7a3a'), padD = S('#2f5a2c'), padL = S('#7aa456');
  ellipseFill(ctx, x, y, r, Math.max(1, r * 0.38), pad, rnd, 1);
  for (let i = -r; i <= r; i++) px(ctx, x + i, y + Math.round(r * 0.36), padD);
  px(ctx, x - Math.round(r * 0.4), y - 1, padL);
  line(ctx, x, y, x + r, y - 1, padD);                                // the notch
  if (flower) { rect(ctx, x - 1, y - 2, 3, 1, S('#f2efe6')); px(ctx, x, y - 3, S('#f2efe6')); px(ctx, x, y - 2, S('#e8c040')); }
}

// Common loon, swimming. 12 x 5, waterline on the bottom row.
const LOON_MAP = ['........hhh.', '........hhhb', '.kkkkkkkwh..', 'kKkKkKkKkk..', '.ddddddddd..'];
const LOON_C = { h: '#0f1416', b: '#30353c', w: '#e6e8e8', k: '#14171b', K: '#d4d8da', d: '#23272c' };
function drawLoon(ctx, S, x, y, dir, rows = 5) {
  x = Math.round(x); y = Math.round(y);
  for (let r = 5 - rows; r < 5; r++) for (let c = 0; c < 12; c++) {
    const ch = LOON_MAP[r][dir > 0 ? c : 11 - c];
    if (ch !== '.') { ctx.fillStyle = S(LOON_C[ch]); ctx.fillRect(x + c, y + r + (5 - rows), 1, 1); }
  }
  ctx.fillStyle = 'rgba(10,14,18,0.28)';                               // reflection
  ctx.fillRect(x + 1, y + 5, 9, 1); ctx.fillRect(x + (dir > 0 ? 8 : 1), y + 6, 3, 1);
}

