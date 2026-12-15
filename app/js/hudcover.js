'use strict';
// Covers for the timer box (Settings, Timer on screen): leaves that drift down and settle over it, or
// chickadees that land one by one on a twig in front of it. They come while you keep still and clear when
// you move the mouse (a gust blows the leaves off; the birds flit away). The game decides when; this draws.

const HudCover = (() => {
  let amt = 0, coveredFor = 0, kind = null;

  // ---- leaves: the game's own leaf greens, scattered over the box ----
  const LEAF_COLS = [['leafD', 0], ['leaf', 0], ['leafL', 0], ['leafD', 0.5], ['leaf', 0.5]];   // a palette colour, mixed toward the next one up
  const LEAVES = [];
  {
    const r = rng(7);
    for (let i = 0; i < 64; i++) LEAVES.push({ rx: 118 + r() * 84, ry: 1 + r() * 42, a: r() * 6.28, len: 7 + r() * 5, w: 2.6 + r() * 1.6, col: Math.floor(r() * LEAF_COLS.length),
      dark: r() * 0.14, delay: r() * 2.6, sway: r() * 6.28, spin: (r() - 0.5) * 2, gust: 0.8 + r() * 0.6, p: 0, out: false });
  }
  const leafCol = (L, f) => {
    const [k, m] = LEAF_COLS[f.col], up = { leafD: 'leaf', leaf: 'leafL', leafL: 'leafL' }[k];
    return mixHex(mixHex(L.S(P[k]), L.S(P[up]), m), '#000000', f.dark);
  };
  function updateLeaves(dt, down) {
    for (const f of LEAVES) {
      if (f.out) { f.p -= dt * 1.8 * f.gust; if (f.p <= 0) { f.p = 0; f.out = false; } continue; }   // still blowing away
      if (down) { if (coveredFor > f.delay) f.p = Math.min(1, f.p + dt / 1.8); }                   // falling in, one after another
      else if (f.p > 0) f.out = true;                                                                // a gust takes it
    }
    amt = LEAVES.reduce((s, f) => s + (f.out ? 0 : f.p), 0) / LEAVES.length;
  }
  function drawLeaves(ctx, L) {
    for (const f of LEAVES) {
      if (f.p <= 0) continue;
      const q = 1 - f.p;
      let x, y, a;
      if (f.out) { x = f.rx + q * q * 190 + q * 24; y = f.ry - q * 46 + Math.sin(q * 9 + f.sway) * 4; a = f.a + q * f.spin * 6; }
      else { x = f.rx + Math.sin(q * 6 + f.sway) * 9 * q; y = f.ry - q * q * 80; a = f.a + Math.sin(q * 5 + f.sway) * 0.9; }
      const col = leafCol(L, f);
      leaf(ctx, col, x, y, f.len, f.w, a);
      const ca = Math.cos(a), sa = Math.sin(a), rib = mixHex(col, '#1a2a18', 0.4);
      for (let k = 1; k < f.len - 1; k++) px(ctx, Math.round(x + ca * k), Math.round(y + sa * k), rib);
    }
  }

  // ---- chickadees: a twig swings in from the trees on the right, and four land on it across the box ----
  // They're drawn twice the scene's pixel size: they're close to you.
  const DEG_ = Math.PI / 180;
  const TWIG = { ax: 334, ay: 22, len: 236, down: 177.6 * DEG_, up: 205 * DEG_, amt: 0 };
  const BIRDS = [{ k: 0.85, delay: 0.5 }, { k: 0.76, delay: 1.4 }, { k: 0.67, delay: 2.3 }, { k: 0.58, delay: 3.2 }]
    .map((b, i) => ({ ...b, state: 'away', p: 0, x: 0, y: 0, fx: 0, fy: 0, dir: 1, look: 0, away: 1, seed: i }));
  let tw = 0;                                                    // the time, for the twig's sway
  function twigAt(k) {
    const e = TWIG.amt * TWIG.amt * (3 - 2 * TWIG.amt), ang = TWIG.up + (TWIG.down - TWIG.up) * e + Math.sin(tw * 1.1) * 0.006 * e;
    return [TWIG.ax + Math.cos(ang) * TWIG.len * k, TWIG.ay + Math.sin(ang) * TWIG.len * k + Math.sin(Math.PI * k) * 3];   // a little droop
  }
  function updateBirds(dt, down) {
    const anyOut = BIRDS.some((b) => b.state !== 'away');
    TWIG.amt = down || anyOut ? Math.min(1, TWIG.amt + dt / 0.7) : Math.max(0, TWIG.amt - dt / 0.5);
    BIRDS.forEach((b, i) => {
      const [px0, py0] = twigAt(b.k);
      if (down && b.state === 'away' && coveredFor > b.delay) { b.state = 'in'; b.p = 0; b.fx = 340; b.fy = -10 + Math.random() * 30; }
      if (!down && (b.state === 'in' || b.state === 'perched')) { b.state = 'out'; b.p = 0; b.fx = b.x; b.fy = b.y; b.away = Math.random() < 0.5 ? -1 : 1; }
      if (b.state === 'in') {                                    // a bounding flight in, landing on its spot
        b.p = Math.min(1, b.p + dt / 1.3);
        const e = 1 - (1 - b.p) * (1 - b.p);
        b.x = b.fx + (px0 - b.fx) * e; b.y = b.fy + (py0 - 13 - b.fy) * e - Math.sin(Math.PI * b.p) * 10;
        b.dir = -1;
        if (b.p >= 1) { b.state = 'perched'; b.dir = i % 2 ? -1 : 1; }
      } else if (b.state === 'perched') {
        b.x = px0; b.y = py0 - 13;
        b.look -= dt; if (b.look <= 0) { b.dir = -b.dir; b.look = 1.5 + Math.random() * 4; }   // turns its head now and then
      } else if (b.state === 'out') {                            // off and away, up out of the picture
        b.p = Math.min(1, b.p + dt / 0.9);
        b.x = b.fx + b.away * b.p * b.p * 220; b.y = b.fy - b.p * 70 - Math.sin(b.p * 10) * 2; b.dir = b.away;
        if (b.p >= 1) b.state = 'away';
      }
    });
    amt = BIRDS.filter((b) => b.state === 'perched').length / BIRDS.length;
  }
  function chickadee(ctx, L, x, y, dir, flap) {
    const S = L.S, f = (dx, dy, w, h, col) => rect(ctx, Math.round(dir > 0 ? x + dx * 2 : x - (dx + w) * 2), Math.round(y + dy * 2), w * 2, h * 2, col);
    const grey = S('#8d8f8a'), dg = S('#5e605c'), buff = S('#d8c49a'), wh = S('#f2efe6'), bk = S('#16171a');
    f(-4, 3, 5, 2, dg);                                          // tail
    f(0, 0, 8, 6, grey); f(1, 4, 6, 2, buff); f(1, 1, 3, 1, mixHex(grey, '#ffffff', 0.15));
    f(6, -3, 4, 4, bk); f(6, -1, 3, 2, wh); f(7, 1, 3, 2, bk); f(10, -1, 1, 1, S('#3a3632'));   // cap, cheek, bib, beak
    if (flap === 1) { f(0, -4, 6, 4, dg); f(1, -5, 3, 2, grey); }        // wings up
    else if (flap === 2) f(0, 4, 6, 3, dg);                              // wings down
    else { f(0, 1, 6, 3, dg); f(1, 2, 5, 1, mixHex(dg, '#000000', 0.3)); f(3, 6, 1, 1, bk); f(5, 6, 1, 1, bk); }   // folded, feet on the twig
  }
  function drawBirds(ctx, L, t) {
    if (TWIG.amt > 0.001) {
      const col = mixHex(L.S('#5a3a22'), '#0c1410', 0.3), bud = L.S('#7a9a3a');
      let [x0, y0] = twigAt(0);
      for (let i = 1; i <= 40; i++) {
        const [x1, y1] = twigAt(i / 40);
        line(ctx, Math.round(x0), Math.round(y0), Math.round(x1), Math.round(y1), col);
        if (i < 34) line(ctx, Math.round(x0), Math.round(y0) + 1, Math.round(x1), Math.round(y1) + 1, col);
        x0 = x1; y0 = y1;
      }
      for (const k of [0.4, 0.55, 0.92]) {
        const [x, y] = twigAt(k);
        line(ctx, Math.round(x), Math.round(y), Math.round(x - 6), Math.round(y - 7), col);
        px(ctx, Math.round(x - 6), Math.round(y - 8), bud); px(ctx, Math.round(x - 7), Math.round(y - 7), bud);
      }
    }
    for (const b of BIRDS) {
      if (b.state === 'away') continue;
      const flap = b.state === 'perched' ? 0 : Math.floor(t * 14) % 2 ? 1 : 2;
      chickadee(ctx, L, b.x, b.y + (b.state === 'perched' && Math.floor(t * 2 + b.seed) % 7 === 0 ? -1 : 0), b.dir, flap);
    }
  }

  function reset() {
    amt = 0; coveredFor = 0; TWIG.amt = 0;
    for (const f of LEAVES) { f.p = 0; f.out = false; }
    for (const b of BIRDS) b.state = 'away';
  }
  return {
    get amt() { return amt; },                                   // how covered the box is (0 clear .. 1 covered)
    // which: 'leaves' or 'birds'; down: whether it should come down now (you're keeping still)
    update(dt, down, which, t = 0) {
      if (which !== kind) { reset(); kind = which; }
      tw = t;
      coveredFor = down ? coveredFor + dt : 0;
      if (which === 'leaves') updateLeaves(dt, down); else updateBirds(dt, down);
    },
    draw(ctx, L, t) { if (kind === 'leaves') drawLeaves(ctx, L); else if (kind === 'birds') drawBirds(ctx, L, t); },
    reset,
  };
})();
