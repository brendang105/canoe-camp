'use strict';
// PORTAGING: carrying over the three portages on the trip (see trip.js), double-portage style:
// the canoe across, a walk back, then the packs. The break is a rest on the trail, or once you're
// across, the put-in at the bottom of the falls (or, after the swamp portage, the shore of Jackfish Bay).
// Each portage has its own kit: Newton Falls (granite and pines, a big wide falls), Pipestone Falls
// (cedar, roots and moss, a narrow chute between rock walls) and the swamp portage (boardwalk through
// black spruce bog, a beaver pond, and Jackfish Bay at the end).

// ---------- painters ----------
// Northern white cedar: fibrous red-grey trunk, often leaning, with flat drooping sprays in a narrow cone.
function cedarTree(ctx, S, rnd, o) {
  const d = o.depth || 0, x = o.x, base = o.base, h = o.h, lean = o.lean || 0, tw = o.tw || 2;
  const b = S('#7a5a4c', d), bD = S('#4a3430', d), bL = S('#a08474', d);
  const xAt = (i) => x + lean * h * Math.pow(i / h, 1.3);
  for (let i = 0; i <= h; i++) {
    const xx = Math.round(xAt(i)), yy = base - i, w = Math.max(1, Math.round(tw * (1 - 0.5 * i / h) + (i < 3 ? 1 : 0)));
    rect(ctx, xx, yy, w, 1, b); px(ctx, xx, yy, bD);
    if (w > 1 && (i + Math.round(x)) % 3 === 0) px(ctx, xx + w - 1, yy, bL);   // stringy bark
  }
  const fD = S('#263d2a', d), f = S('#41663a', d), fL = S('#6f9448', d);
  const tiers = Math.max(4, Math.round(h / 5));
  for (let k = 0; k < tiers; k++) {
    const fr = 0.22 + 0.78 * (k / (tiers - 1)), i = fr * h, cx = xAt(i), cy = base - i;
    const rx = Math.max(1.5, (1 - fr) * (o.w || h * 0.2) + 1.5) * (0.8 + rnd() * 0.4);
    for (const sd of [-1, 1]) {                          // a spray each side, drooping at the tip
      const ex = cx + sd * rx, ey = cy + rx * 0.35;
      for (let q = 0; q <= rx; q++) { const u = q / rx; px(ctx, cx + sd * q, cy + u * u * rx * 0.35, fD); px(ctx, cx + sd * q, cy - 1 + u * u * rx * 0.35, f); }
      if (rnd() < 0.8) px(ctx, ex, ey - 1, fL);
      if (rx > 3) clump(ctx, rnd, cx + sd * rx * 0.55, cy, rx * 0.5, 1.3, fD, f, fL, d < 0.3);
    }
  }
  px(ctx, xAt(h), base - h - 1, f);
}

// Black spruce: a thin spire with short drooping branches and a club of cones at the top.
function blackSpruce(ctx, S, rnd, o) {
  const d = o.depth || 0, x = o.x, base = o.base, h = Math.round(o.h);
  const f = S('#1e2f2c', d), fL = S('#3a5444', d), tr = S(P.trunkD, d);
  for (let i = 0; i < h; i++) {
    const t = i / h, yy = base - i;
    px(ctx, x, yy, tr);
    if (t < 0.12) continue;
    let half = (1 - t) * (o.w || 3) * (0.5 + 0.5 * (((i + (o.phase || 0)) % 3) / 2)) + (rnd() - 0.5);
    if (t > 0.82) half = 1.2 + (t > 0.95 ? -0.6 : 0);                       // the club top
    const Lx = Math.round(x - half), Rx = Math.round(x + half);
    rect(ctx, Lx, yy, Rx - Lx + 1, 1, f);
    if (rnd() < 0.3) px(ctx, Rx, yy, fL);
  }
}

// Tamarack: a thin larch with soft, sparse, light-green tufts.
function tamarack(ctx, S, rnd, o) {
  const d = o.depth || 0, x = o.x, base = o.base, h = Math.round(o.h);
  const tr = S('#5e4636', d), f = S('#6f9a4a', d), fL = S('#a2c46a', d), fD = S('#4a6e3a', d);
  for (let i = 0; i < h; i++) px(ctx, x, base - i, tr);
  for (let i = Math.round(h * 0.2); i < h; i += 3) {
    const t = i / h, half = (1 - t) * (o.w || 5) + 1;
    for (const sd of [-1, 1]) {
      if (rnd() < 0.25) continue;
      const len = half * (0.5 + rnd() * 0.6);
      line(ctx, x, base - i, x + sd * len, base - i + 1, tr);
      for (let q = 1; q <= len; q += 1.5) { px(ctx, x + sd * q, base - i - 1, rnd() < 0.3 ? fL : f); if (rnd() < 0.4) px(ctx, x + sd * q, base - i, fD); }
    }
  }
}

// The canoe on your shoulders, upside down: the hull a long dome above, the gunwales dipping at the ends.
// gy = gunwale line at the yoke; tilt raises the bow (the right-hand end) so you can see the trail.
function carriedCanoe(ctx, S, cx, gy, len, tilt = 0) {
  const C = { rail: S('#17241b'), railL: S('#4a3a2a'), hull: S('#3d6a48'), hullL: S('#79a476'), hullM: S('#5a8a5e'), hullD: S('#28452f'), stem: S('#22382a') };
  const x0 = Math.round(cx - len / 2);
  for (let i = 0; i < len; i++) {
    const u = (i + 0.5) / len, e = Math.abs(2 * u - 1), x = x0 + i;
    // the gunwales dip toward the ends (the sheer, upside down); the keel line is flatter, so the ends are bluff
    const g = Math.round(gy - tilt * (u - 0.5) * len + 3 * Math.pow(e, 2.5));
    const depth = Math.max(2, Math.round(11 * Math.pow(Math.max(0, 1 - Math.pow(e, 3.2)), 0.45)));
    const k = g - depth;
    for (let y = k; y < g; y++) {
      const d = y - k;
      px(ctx, x, y, d === 0 ? C.hullL : d === 1 ? C.hullM : y >= g - 2 ? C.hullD : C.hull);
    }
    if (e > 0.93) for (let y = k; y < g; y++) px(ctx, x, y, C.stem);               // stem bands
    px(ctx, x, g, C.rail); if (i % 2 === 0) px(ctx, x, g - 1, C.railL);              // ash gunwale
  }
}
// An overturned canoe lying on the ground (the rest stop): same shape, flat.
const groundCanoe = (ctx, S, cx, ground, len) => carriedCanoe(ctx, S, cx, ground - 1, len, 0);

// Double-packing: a big Duluth pack on the back and a smaller one worn on the chest
// (x,y = the person's sprite origin, facing right).
function backPack(ctx, S, x, y) {
  const c = S('#8c7c50'), cD = S('#665a38'), cL = S('#b0a070'), st = S('#4a2e1a'), bk = S('#c8b070');
  rect(ctx, x - 4, y + 7, 9, 15, c); rect(ctx, x - 4, y + 7, 9, 1, cL); rect(ctx, x - 4, y + 7, 1, 15, cD); rect(ctx, x - 4, y + 21, 9, 1, cD);
  rect(ctx, x - 4, y + 6, 8, 4, cD); rect(ctx, x - 3, y + 6, 6, 1, c);           // top flap
  rect(ctx, x - 1, y + 9, 1, 10, st); px(ctx, x - 1, y + 14, bk);                 // flap strap and buckle
  rect(ctx, x - 5, y + 12, 1, 4, cD);                                             // a side pocket
}
function chestPack(ctx, S, x, y) {
  const c = S('#3e5a6e'), cD = S('#2a3e4c'), cL = S('#5e7e94'), st = S('#4a2e1a');
  line(ctx, x + 5, y + 9, x + 10, y + 11, st);                                    // straps over the shoulders
  rect(ctx, x + 9, y + 11, 5, 9, c); rect(ctx, x + 9, y + 11, 5, 1, cL); rect(ctx, x + 13, y + 11, 1, 9, cD); rect(ctx, x + 9, y + 19, 5, 1, cD);
}

// Two paddles and the rod tube, carried in one hand (hand = absolute position).
function paddleBundle(ctx, S, hx, hy) {
  line(ctx, hx - 12, hy + 9, hx + 9, hy - 6, S('#b8874e'));
  line(ctx, hx + 6, hy - 4, hx + 10, hy - 7, S('#a0743e'), 2);
  line(ctx, hx - 11, hy + 10, hx + 8, hy - 4, S('#9a6c3e'));
  line(ctx, hx - 13, hy + 10, hx - 9, hy + 8, S('#a0743e'), 2);
  line(ctx, hx - 6, hy + 6, hx + 3, hy - 1, S('#2a3440'), 2);                    // rod tube
}

// A blue water bottle in hand.
const bottle = (ctx, S, hx, hy) => { rect(ctx, hx, hy - 3, 2, 4, S('#4a8ac8')); px(ctx, hx, hy - 4, S('#1e2a3a')); };

// Draw fn mirrored around the vertical line through cx (for facing left).
function mirrored(ctx, cx, fn) { ctx.save(); ctx.translate(cx * 2, 0); ctx.scale(-1, 1); fn(); ctx.restore(); }

// ---------- waterfalls ----------
// A fall is a set of columns; each column is a list of runs from y0 to y1:
//   'flat'  the river above the lip, sliding toward it
//   'drop'  water falling: long streaky columns with bright dashes travelling down them
//   'shelf' whitewater churning across a ledge
// with `cover` saying how much of that run carries water (0 = bare rock shows through).
// It's painted into an ImageData every frame with a few shaded colours, then drawn in one go.
function hashF(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
function makeFalls(x0, x1, colFn) {
  const cols = [];
  let top = 1e9, bot = -1e9;
  for (let x = x0; x < x1; x++) {
    const runs = (colFn(x) || []).filter((r) => r.y1 >= r.y0);
    for (const r of runs) { top = Math.min(top, r.y0); bot = Math.max(bot, r.y1); }
    // each column has its own brightness and pace, so the sheet breaks into strands
    cols.push({ runs, n: hashF(x), b: hashF(x * 1.37 + 5), sp: 0.75 + hashF(x + 99) * 0.6, len: 5 + Math.floor(hashF(x + 7) * 9) });
  }
  return { x0, x1, top, bot, cols };
}
//               dark       mid        light      white      glassy lip  deep pool-green
const FALL_PAL = ['#2a4656', '#5a86a0', '#a6c8d8', '#f2f8fa', '#4e7c7c', '#36585c'];
function drawFalls(ctx, L, F, t, flow = 1) {
  const w = F.x1 - F.x0, h = F.bot - F.top + 1, jag = F.jag || 0;
  // ragged sides: how far in from each edge the water starts, row by row
  if (!F.edges) { F.edges = []; for (let y = F.top; y <= F.bot; y++) F.edges.push([Math.round(jag * (0.5 + 0.5 * Math.sin(y * 0.37)) + hashF(y) * jag * 0.5), Math.round(jag * (0.5 + 0.5 * Math.sin(y * 0.29 + 2)) + hashF(y + 50) * jag * 0.5)]); }
  if (!F.cv) { F.cv = document.createElement('canvas'); F.cv.width = w; F.cv.height = h; F.cx = F.cv.getContext('2d'); F.img = F.cx.createImageData(w, h); }
  const pal = FALL_PAL.map((c) => hex2rgb(L.S(c)));
  const d = F.img.data;
  d.fill(0);
  const tick = Math.floor(t * 10);
  const put = (x, y, k) => { const e = F.edges[y - F.top]; if (x < e[0] || x > w - 1 - e[1]) return; const o = (y - F.top) * w * 4 + x * 4, p = pal[k]; d[o] = p[0]; d[o + 1] = p[1]; d[o + 2] = p[2]; d[o + 3] = 255; };
  for (let i = 0; i < w; i++) {
    const c = F.cols[i];
    for (const r of c.runs) {
      const cover = Math.min(1, r.cover * flow);
      if (cover <= 0) continue;
      const len = r.y1 - r.y0;
      if (r.kind === 'flat') {
        for (let y = r.y0; y <= r.y1; y++) {
          const yy = y - r.y0, s = (((c.n * 5 + yy * 0.5 - t * 0.9) % 1) + 1) % 1;
          put(i, y, yy === len ? 4 : s < 0.12 && hashF(i * 0.7 + yy) < 0.5 ? 2 : yy < 1 ? 5 : 1);
        }
        continue;
      }
      if (r.kind === 'shelf') {
        for (let y = r.y0; y <= r.y1; y++) {
          if (hashF(i * 1.7 + y * 5.3 + tick) > cover + 0.15) continue;
          const q = hashF(i * 2.3 + y * 3.1 + tick * 0.7);
          put(i, y, q < 0.12 ? 1 : q < 0.42 ? 2 : 3);
        }
        continue;
      }
      // a drop: this strand's own colour, with brighter dashes falling down it
      if (hashF(i * 3.1 + r.y0) > cover + 0.08) continue;            // a gap where rock shows
      const base = c.b < 0.3 ? 1 : c.b < 0.78 ? 2 : 3;
      const speed = 30 * c.sp;
      for (let y = r.y0; y <= r.y1; y++) {
        const yy = y - r.y0;
        if (cover < 0.55 && hashF(i + yy * 13 + tick) > cover + 0.25) continue;   // thin water breaks up
        let k;
        if (yy === 0) k = 4;                                            // the glassy roll over the lip
        else if (yy === 1) k = base > 2 ? 2 : 4;
        else if (yy > len - 3) k = hashF(i + y * 7 + tick) < 0.7 ? 3 : 2;   // white where it lands
        else {
          const dash = ((((yy - t * speed) / c.len + c.n * 3) % 1) + 1) % 1;
          k = base + (dash < 0.28 ? 1 : dash > 0.82 ? -1 : 0);
          k = Math.max(0, Math.min(3, k));
        }
        put(i, y, k);
      }
    }
  }
  F.cx.putImageData(F.img, 0, 0);
  ctx.drawImage(F.cv, F.x0, F.top);
}

// Granite: a mass of rock from top(x) down to `bottom`, built from rounded overlapping slabs (lit on top,
// a dark seam underneath), with fissures, lichen, moss along the top and wet dark rock at the waterline.
function granite(ctx, S, r, x0, x1, top, bottom, o = {}) {
  const d = o.depth || 0, wl = o.wet == null ? bottom : o.wet;
  const g = S(P.granite, d), gL = S(P.graniteL, d), gD = S(P.graniteD, d), dark = S('#3a363e', d), wet = S('#2e3036', d), li = S(P.lichen, d), mo = S(P.moss, d);
  const inside = (x, y) => x >= x0 && x < x1 && y >= Math.round(top(x)) && y < bottom;
  for (let x = x0; x < x1; x++) for (let y = Math.round(top(x)); y < bottom; y++) px(ctx, x, y, g);
  // slabs, top to bottom so each lower one tucks its lit edge under the seam of the one above
  const slabs = [];
  for (let i = 0; i < (x1 - x0) * (bottom - 40) / 60; i++) slabs.push({ cx: x0 + r() * (x1 - x0), cy: 40 + r() * (bottom - 40), rx: 7 + r() * 14, ry: 3 + r() * 4 });
  slabs.sort((a, b) => a.cy - b.cy);
  for (const sl of slabs) for (let x = Math.floor(sl.cx - sl.rx); x <= sl.cx + sl.rx; x++) {
    const u = (x - sl.cx) / sl.rx, dy = sl.ry * Math.sqrt(Math.max(0, 1 - u * u));
    for (let y = Math.round(sl.cy - dy); y <= sl.cy + dy; y++) {
      if (!inside(x, y)) continue;
      const fromB = sl.cy + dy - y, fromT = y - (sl.cy - dy);
      px(ctx, x, y, fromB < 1 ? gD : fromT < 1 && u < 0.5 ? gL : fromB < 2 && r() < 0.5 ? gD : r() < 0.05 ? gL : g);
    }
  }
  for (let i = 0; i < (x1 - x0) / 25; i++) {                                     // fissures wandering down the rock
    let x = x0 + r() * (x1 - x0), y = top(Math.floor(x)) + 3 + r() * 10;
    for (let k = 0; k < 8 + r() * 14 && y < bottom - 3; k++) { if (inside(Math.round(x), Math.round(y))) px(ctx, x, y, dark); x += (r() - 0.5) * 1.6; y += 1; }
  }
  for (let i = 0; i < (x1 - x0) / 10; i++) {                                     // lichen patches
    const x = x0 + r() * (x1 - x0), y = top(Math.floor(x)) + 2 + r() * Math.max(2, bottom - top(Math.floor(x)) - 8);
    for (let k = 0; k < 5; k++) { const lx = x + (r() - 0.5) * 4, ly = y + (r() - 0.5) * 2; if (inside(Math.round(lx), Math.round(ly))) px(ctx, lx, ly, r() < 0.8 ? li : S('#c08a3a', d)); }
  }
  for (let x = x0; x < x1; x++) {
    const t0 = Math.round(top(x));
    if (t0 >= bottom) continue;                                                   // no rock in this column
    px(ctx, x, t0, r() < 0.5 ? mo : gL);
    if (r() < 0.3) px(ctx, x, t0 + 1, mo);
    for (let y = Math.max(t0, wl - 3); y < Math.min(bottom, wl); y++) px(ctx, x, y, y >= wl - 1 || r() < 0.5 ? wet : dark);   // wet at the waterline
  }
}
// A low rock seen across the water (an island, a point) as textured granite, not striped columns.
// tops[i] is the rock's top at x0 + i (undefined where there's none); the waterline is at `bottom`.
function rockBand(ctx, S, x0, tops, bottom, depth, seed) {
  granite(ctx, S, rng(seed), x0, x0 + tops.length, (x) => tops[x - x0] ?? bottom, bottom, { depth, wet: bottom + 2 });
}
// stands in for the old per-column colour pick, so each scene's random sequence (and its trees) stays the same
const rockSkip = (r) => r() < 0.3 || r();
// Foam and spray in the pool below a fall, and mist rising off it. One state object per scene.
function poolFX(ctx, L, fx, x0, x1, y, dt, t, amount = 1) {
  if (!fx.foam) { fx.foam = []; fx.mist = []; }
  const white = L.S('#eef6f8'), pale = L.S('#c4dce6');
  while (fx.foam.length < 70 * amount) fx.foam.push({ x: x0 + Math.random() * (x1 - x0), y: y + Math.random() * 4, vx: (Math.random() - 0.5) * 3, vy: 1.5 + Math.random() * 4, age: 0, life: 4 + Math.random() * 8 });
  fx.foam = fx.foam.filter((f) => (f.age += dt) < f.life);
  for (const f of fx.foam) {
    f.x += f.vx * dt; f.y += f.vy * dt * (1 - f.age / f.life * 0.6);
    const a = 0.8 * (1 - f.age / f.life);
    ctx.fillStyle = rgba(f.age < 1.5 ? white : pale, a.toFixed(2));
    ctx.fillRect(Math.round(f.x), Math.round(f.y), f.age < 1 ? 2 : 1 + (f.age > 4 ? 1 : 0), 1);
  }
  // spray kicked up where it lands
  ctx.fillStyle = rgba(white, 0.7);
  for (let i = 0; i < 26 * amount; i++) {
    const sx = x0 + hashF(i * 7.7 + Math.floor(t * 10)) * (x1 - x0), sy = y - 1 - hashF(i * 3.3 + Math.floor(t * 10)) * 5;
    ctx.fillRect(Math.round(sx), Math.round(sy), 1, 1);
  }
  // mist: soft rising puffs
  while (fx.mist.length < 9) fx.mist.push({ x: x0 + Math.random() * (x1 - x0), y: y + 2, r: 6 + Math.random() * 8, age: Math.random() * 6, life: 7 + Math.random() * 5 });
  fx.mist = fx.mist.filter((m) => (m.age += dt) < m.life);
  const mc = mixRGB(L.top, [255, 255, 255], L.night ? 0.2 : 0.6).map(Math.round);
  for (const m of fx.mist) {
    const k = m.age / m.life, r = m.r * (1 + k * 1.6), my = m.y - k * 26, mx = m.x + k * 8;
    const g = ctx.createRadialGradient(mx, my, 0, mx, my, r);
    g.addColorStop(0, `rgba(${mc},${(0.14 * amount * Math.sin(Math.PI * k)).toFixed(3)})`);
    g.addColorStop(1, `rgba(${mc},0)`);
    ctx.fillStyle = g; ctx.fillRect(mx - r, my - r, r * 2, r * 2);
  }
}

// Repeat fn(offset) three times so a strip `w` wide tiles.
const tileStrip = (w, fn) => { for (const off of [-w, 0, w]) fn(off); };
const PT = { w: 640 };                                  // strip width for the trail layers

// ---------- trail kits: what each portage trail looks like ----------
// mid(): the woods beside the trail; near(): the trail itself; each returns into a 640-wide strip.
const PORTAGE_KITS = {
  newton: {
    name: 'Newton Falls', falls: true, river: { y: 119, h: 9, white: 0.55 },
    sky: 2, ridge: 0.9,
    mid(m, L, r) {
      const S = L.S;
      for (let x = 0; x < PT.w; x++) {
        const top = Math.round(128 + Math.sin(x * 0.05) * 2);
        rect(m, x, top, 1, H - top, S(P.grassD));
        if (r() < 0.3) px(m, x, top, S(P.needles));
      }
      for (let i = 0; i < 8; i++) {                                             // granite outcrops
        const x = r() * PT.w, s = Math.floor(r() * 1e6);
        tileStrip(PT.w, (off) => { const rr = rng(s); ellipseFill(m, x + off, 131, 14 + rr() * 10, 5 + rr() * 3, S(P.graniteD, 0.1), rr, 2); ellipseFill(m, x + off - 1, 129, 11 + rr() * 8, 3, S(P.granite, 0.1), rr, 2); });
      }
      const trees = [];
      for (let x = 0; x < PT.w; x += 14 + Math.floor(r() * 22)) trees.push({ x, k: r(), s: Math.floor(r() * 1e6) });
      for (const tr of trees) tileStrip(PT.w, (off) => {
        const rr = rng(tr.s), x = tr.x + off;
        if (tr.k < 0.42) pineTree(m, S, rr, { x, base: 132, h: 96 + rr() * 40, tw: 2 + Math.floor(rr() * 2), low: 0.5, spread: 1.5, clumps: 11, fluff: 2, depth: 0.12 });
        else if (tr.k < 0.62) birchTree(m, S, rr, { x, base: 132, h: 50 + rr() * 22, depth: 0.12, lean: (rr() - 0.5) * 0.12 });
        else if (tr.k < 0.8) spruceTree(m, S, rr, { x, base: 132, h: 30 + rr() * 34, w: 6 + rr() * 4, depth: 0.16, phase: 1 });
        else {                                                                  // a young aspen: pale trunk, a narrow crown
          const h = 36 + rr() * 22;
          rect(m, x, 132 - h * 0.75, 1, h * 0.75, S(P.birch, 0.12));
          for (let k = 0; k < 4; k++) clump(m, rr, x + (rr() - 0.5) * 4, 132 - h * (0.55 + k * 0.12), h * 0.09, h * 0.07, S(P.leafD, 0.12), S(P2.aspen, 0.12), S(P2.aspenL, 0.12), true);
        }
      });
      for (let i = 0; i < 40; i++) {
        const x = r() * PT.w, y = 133 + r() * 10, c = r(), s = Math.floor(r() * 1e6);
        tileStrip(PT.w, (off) => { const rr = rng(s); if (c < 0.4) fern(m, S, rr, x + off, y, 5 + rr() * 3); else if (c < 0.75) bush(m, S, rr, x + off, y, 10 + rr() * 8, 5 + rr() * 3, 0.05); else tuft(m, S, rr, x + off, y, 3, 4); });
      }
    },
    near(n, L, r) {
      const S = L.S;
      for (let x = 0; x < PT.w; x++) {
        const top = Math.round(145 + Math.sin(x * 0.04) * 1.5);
        rect(n, x, top, 1, 16, S(P.dirt)); px(n, x, top, S(P.grass));
        rect(n, x, top + 15, 1, H - top - 15, S(P.grass));
      }
      for (let i = 0; i < 16; i++) {                                            // bare granite in the tread
        const x = r() * PT.w, w = 10 + r() * 22, s = Math.floor(r() * 1e6);
        tileStrip(PT.w, (off) => { const rr = rng(s); ellipseFill(n, x + off, 152 + rr() * 4, w / 2, 2.5, S(P.granite), rr, 1.5); ellipseFill(n, x + off - 1, 151 + rr() * 3, w / 2 - 2, 1, S(P.graniteL), rr, 1); });
      }
      for (let i = 0; i < 700; i++) px(n, r() * PT.w, 146 + r() * 14, S(r() < 0.5 ? P.needles : P.dirtD));
      for (let i = 0; i < 12; i++) { const x = r() * PT.w, y = 147 + r() * 10, dx = 8 + r() * 12, dy = (r() - 0.5) * 4; tileStrip(PT.w, (off) => line(n, x + off, y, x + off + dx, y + dy, S(P.trunkD))); }
      for (let i = 0; i < 1100; i++) px(n, r() * PT.w, 161 + r() * 19, S(r() < 0.5 ? P.grassD : P.grassL));
      for (let i = 0; i < 50; i++) {
        const x = r() * PT.w, y = 165 + r() * 15, c = r(), s = Math.floor(r() * 1e6);
        tileStrip(PT.w, (off) => { const rr = rng(s); if (c < 0.3) stone(n, S, rr, x + off, y, 10 + rr() * 8, 5 + rr() * 3); else if (c < 0.6) fern(n, S, rr, x + off, y, 6 + rr() * 4); else if (c < 0.85) bush(n, S, rr, x + off, y, 12 + rr() * 8, 6 + rr() * 2); else flowers(n, S, rr, x + off, y, 3); });
      }
    },
  },
  pipestone: {
    name: 'Pipestone Falls', falls: true, river: { y: 118, h: 10, white: 0.75 },
    sky: 1, ridge: 0.85,
    mid(m, L, r) {
      const S = L.S;
      for (let x = 0; x < PT.w; x++) {
        const top = Math.round(127 + Math.sin(x * 0.07) * 2 + Math.sin(x * 0.19));
        rect(m, x, top, 1, H - top, S('#2c4a2c'));
        if (r() < 0.45) px(m, x, top, S(P.moss));
      }
      for (let i = 0; i < 10; i++) {                                            // mossy boulders
        const x = r() * PT.w, s = Math.floor(r() * 1e6);
        tileStrip(PT.w, (off) => { const rr = rng(s), w = 12 + rr() * 12; stone(m, S, rr, x + off, 130, w, 8 + rr() * 4, 0.1); ellipseFill(m, x + off, 126.5, w * 0.35, 2, S(P.moss, 0.1), rr, 1.5); });
      }
      const trees = [];
      for (let x = 0; x < PT.w; x += 10 + Math.floor(r() * 16)) trees.push({ x, k: r(), s: Math.floor(r() * 1e6) });
      for (const tr of trees) tileStrip(PT.w, (off) => {
        const rr = rng(tr.s), x = tr.x + off;
        if (tr.k < 0.55) cedarTree(m, S, rr, { x, base: 132, h: 44 + rr() * 34, tw: 2 + Math.floor(rr() * 2), lean: (rr() - 0.5) * 0.25, depth: 0.12 });
        else if (tr.k < 0.7) birchTree(m, S, rr, { x, base: 132, h: 50 + rr() * 22, depth: 0.12, lean: (rr() - 0.5) * 0.1 });
        else if (tr.k < 0.88) spruceTree(m, S, rr, { x, base: 132, h: 34 + rr() * 34, w: 6 + rr() * 3, depth: 0.16, phase: 2 });
        else pineTree(m, S, rr, { x, base: 132, h: 100 + rr() * 30, tw: 3, low: 0.5, spread: 1.4, clumps: 10, fluff: 2, depth: 0.12 });
      });
      for (let i = 0; i < 46; i++) {
        const x = r() * PT.w, y = 133 + r() * 10, c = r(), s = Math.floor(r() * 1e6);
        tileStrip(PT.w, (off) => { const rr = rng(s); if (c < 0.55) fern(m, S, rr, x + off, y, 5 + rr() * 4); else bush(m, S, rr, x + off, y, 8 + rr() * 6, 4 + rr() * 2, 0.05); });
      }
    },
    near(n, L, r) {
      const S = L.S;
      for (let x = 0; x < PT.w; x++) {
        const top = Math.round(145 + Math.sin(x * 0.05) * 1.5);
        rect(n, x, top, 1, 16, S('#4a3628')); px(n, x, top, S(P.moss));
        rect(n, x, top + 15, 1, H - top - 15, S('#2e4a2a'));
      }
      for (let i = 0; i < 600; i++) px(n, r() * PT.w, 146 + r() * 14, S(r() < 0.5 ? '#3a2a22' : P.needles));
      for (let i = 0; i < 26; i++) {                                            // cedar roots snaking across the tread
        const x = r() * PT.w, s = Math.floor(r() * 1e6);
        tileStrip(PT.w, (off) => {
          const rr = rng(s); let px0 = x + off, py0 = 146 + rr() * 3;
          for (let k = 0; k < 6; k++) { const nx = px0 + (rr() - 0.3) * 6, ny = py0 + 2 + rr() * 2; line(n, px0, py0, nx, ny, S('#6a4a38'), 2); line(n, px0, py0, nx, ny, S('#8a6a52')); px0 = nx; py0 = ny; }
        });
      }
      for (let i = 0; i < 5; i++) { const x = r() * PT.w; tileStrip(PT.w, (off) => { rect(n, x + off, 150, 14, 3, S('#5e3e32')); rect(n, x + off, 150, 14, 1, S('#8a5a40')); }); }   // log steps
      for (let i = 0; i < 1000; i++) px(n, r() * PT.w, 161 + r() * 19, S(r() < 0.5 ? '#2a4428' : P.moss));
      for (let i = 0; i < 46; i++) {
        const x = r() * PT.w, y = 165 + r() * 15, c = r(), s = Math.floor(r() * 1e6);
        tileStrip(PT.w, (off) => { const rr = rng(s); if (c < 0.35) { stone(n, S, rr, x + off, y, 12 + rr() * 8, 6 + rr() * 3); ellipseFill(n, x + off, y - 3, 4, 1.5, S(P.moss), rr, 1); } else if (c < 0.8) fern(n, S, rr, x + off, y, 7 + rr() * 4); else bush(n, S, rr, x + off, y, 10 + rr() * 6, 5); });
      }
    },
  },
  swamp: {
    name: 'the swamp portage', falls: false, sky: 3, ridge: 0.92,
    far(f, L, r) {                                                              // a beaver pond seen through the bog
      const S = L.S;
      for (let x = 0; x < PT.w; x++) { rect(f, x, 118, 1, 10, S('#4a6a7a', 0.4)); if (r() < 0.2) px(f, x, 118 + r() * 9, S('#7a9aa8', 0.4)); }
      for (let i = 0; i < 6; i++) { const x = 40 + r() * (PT.w - 80), s = Math.floor(r() * 1e6); snag(f, S, rng(s), { x, base: 121, h: 18 + r() * 18, lean: (r() - 0.5) * 0.2, tw: 1, depth: 0.45, branches: 3 }); }
      for (let x = 0; x < PT.w; x++) if (r() < 0.6) { const h = 2 + Math.round(r() * 4); for (let j = 0; j < h; j++) px(f, x, 128 - j, S(j > h - 2 ? P2.reedL : P2.reed, 0.35)); }
    },
    mid(m, L, r) {
      const S = L.S;
      for (let x = 0; x < PT.w; x++) {
        const top = Math.round(129 + Math.sin(x * 0.09) * 1.5 + Math.sin(x * 0.31));
        rect(m, x, top, 1, H - top, S('#5a7a3a'));
        const q = r(); if (q < 0.25) px(m, x, top, S('#8aa84a')); else if (q < 0.33) px(m, x, top + 1, S('#9a4a3a'));   // sphagnum, green and red
      }
      const trees = [];
      for (let x = 0; x < PT.w; x += 8 + Math.floor(r() * 14)) trees.push({ x, k: r(), s: Math.floor(r() * 1e6) });
      for (const tr of trees) tileStrip(PT.w, (off) => {
        const rr = rng(tr.s), x = tr.x + off;
        if (tr.k < 0.7) blackSpruce(m, S, rr, { x, base: 131, h: 30 + rr() * 46, w: 3 + rr() * 1.5, depth: 0.14, phase: Math.floor(rr() * 3) });
        else tamarack(m, S, rr, { x, base: 131, h: 36 + rr() * 30, w: 5, depth: 0.12 });
      });
      for (let i = 0; i < 40; i++) {                                            // Labrador tea and leatherleaf
        const x = r() * PT.w, s = Math.floor(r() * 1e6);
        tileStrip(PT.w, (off) => { const rr = rng(s); bush(m, S, rr, x + off, 133 + rr() * 6, 7 + rr() * 6, 3 + rr() * 2, 0.06); if (rr() < 0.5) for (let k = 0; k < 3; k++) px(m, x + off + (rr() - 0.5) * 5, 131 + rr() * 3, S('#f0ece0')); });
      }
    },
    near(n, L, r) {
      const S = L.S;
      for (let x = 0; x < PT.w; x++) {                                          // wet bog either side
        rect(n, x, 141, 1, H - 141, S('#4e6e36'));
        if (r() < 0.25) px(n, x, 141 + r() * 39, S('#86a448'));
        if (r() < 0.08) px(n, x, 141 + r() * 39, S('#a04a3a'));
      }
      for (let i = 0; i < 9; i++) {                                             // dark pools
        const x = r() * PT.w, s = Math.floor(r() * 1e6);
        tileStrip(PT.w, (off) => { const rr = rng(s); ellipseFill(n, x + off, 168 + rr() * 8, 10 + rr() * 12, 2.5, S('#24343a'), rr, 2); px(n, x + off - 3, 167, S('#6a8a98')); });
      }
      // the boardwalk: two planks wide, seen from the side, on cross-logs
      const pl = S('#8a6a48'), plL = S('#b08a5e'), plD = S('#4e3a28');
      for (let x = 0; x < PT.w; x++) {
        rect(n, x, 149, 1, 4, pl); px(n, x, 149, plL); px(n, x, 152, plD);
        if (x % 24 === 0) { rect(n, x, 149, 1, 4, plD); }                       // plank joints
        if (x % 48 === 10) { rect(n, x - 1, 153, 3, 6, S('#4a3628')); rect(n, x - 3, 157, 7, 2, S('#5e4636')); }   // cross-log under it
      }
      for (let i = 0; i < 26; i++) {                                            // pitcher plants and cotton grass
        const x = r() * PT.w, y = 160 + r() * 18, s = Math.floor(r() * 1e6), c = r();
        tileStrip(PT.w, (off) => {
          const rr = rng(s), X = x + off;
          if (c < 0.5) { for (const dx of [-2, 0, 2]) { line(n, X + dx, y, X + dx * 1.6, y - 4 - rr() * 2, S('#8a3a3a')); px(n, X + dx * 1.6, y - 5, S('#b85a4a')); } }
          else { for (let k = 0; k < 4; k++) { const bx = X + (rr() - 0.5) * 6, h = 5 + rr() * 4; line(n, bx, y, bx + (rr() - 0.5) * 2, y - h, S(P.grassD)); rect(n, bx, y - h - 1, 2, 2, S('#f4f2ea')); } }
        });
      }
      for (let i = 0; i < 20; i++) { const x = r() * PT.w, s = Math.floor(r() * 1e6); tileStrip(PT.w, (off) => tuft(n, S, rng(s), x + off, 148, 3, 3)); }
    },
  },
};

// ---------- the trail ----------
const PortageScene = {
  kitId: 'newton',
  get id() { return 'portage-' + this.kitId; },
  water: null,
  scroll: 0, walkT: 0, fx: {},
  build(L) {
    setRim(L);
    const kit = PORTAGE_KITS[this.kitId], S = L.S;
    const base = makeLayer(), far = makeLayer(PT.w, H), mid = makeLayer(PT.w, H), near = makeLayer(PT.w, H), front = makeLayer(PT.w, H);
    drawSky(base.x, L, 132);
    drawCelestial(base.x, L);
    drawClouds(base.x, L, 4, 60, 70 + kit.sky);
    ridge(base.x, L, 71 + kit.sky, 132, 74, 96, kit.ridge);
    mistBand(base.x, L, 80, 30, 0.28);
    rect(base.x, 0, 118, W, H - 118, S(P.pineD, 0.5));
    // far woods: spruce spires (and for the swamp, the beaver pond)
    if (kit.far) kit.far(far.x, L, rng(330));
    const rf = rng(331);
    for (let i = 0; i < 70; i++) { const x = rf() * PT.w, s = Math.floor(rf() * 1e6); tileStrip(PT.w, (off) => spruceTree(far.x, S, rng(s), { x: x + off, base: kit.far ? 118 : 122, h: 16 + rf() * 26, w: 3 + rf() * 3, depth: 0.55, phase: i % 4 })); }
    mistBand(far.x, L, 100, 22, 0.22, PT.w);
    kit.mid(mid.x, L, rng(332 + this.kitId.length));
    mistBand(mid.x, L, 116, 18, 0.12, PT.w);
    kit.near(near.x, L, rng(340 + this.kitId.length));
    const fr = rng(350);
    for (let k = 0; k < 4; k++) { const x0 = k * 160 + fr() * 60; foregroundPlants(front.x, L, fr, x0, x0 + 22, { leaves: 6, cattails: 0, rise: 6 }); }
    return Object.assign({ base, far, mid, near, front }, buildOverlays(L));
  },

  // what the ambience needs: how near the falls, footsteps, the yoke creaking
  audio(game) {
    const c = Trip.carry(), kit = PORTAGE_KITS[this.kitId];
    const walking = !!c && game.phase === 'focus' && game.running && !game.paused;
    return { falls: kit.falls ? 0.15 + 0.85 * Math.pow(c ? c.near : 0.2, 1.6) : 0, steps: walking ? (c.what === 'back' ? 1.0 : 1.25) : 0, walkOff: this.walkOff || 0, creak: walking && c.what === 'canoe', bog: this.kitId === 'swamp' };
  },

  draw(ctx, layers, L, t, game, dt) {
    const S = L.S, kit = PORTAGE_KITS[this.kitId], wet = !!L.wx.rain;
    dt = dt || 0.08;
    const c = Trip.carry() || { index: 0, what: 'canoe', dir: 1, near: 0.2, frac: 0 };
    const walking = game.phase === 'focus' && game.running && !game.paused && !!Trip.carry();
    const cyc = c.what === 'back' ? 1.0 : 1.25, speed = (STRIDE * 2) / (cyc / 2);
    if (walking) { this.walkT += dt; this.scroll += c.dir * speed * dt; }
    this.walkOff = t - this.walkT;                     // lets the footsteps land on the same beat as the feet
    const sc = this.scroll;
    const band = (layer, f) => { const o = ((Math.floor(sc * f) % PT.w) + PT.w) % PT.w; ctx.drawImage(layer.c, -o, 0); ctx.drawImage(layer.c, PT.w - o, 0); };
    ctx.drawImage(layers.base.c, 0, 0);
    band(layers.far, 0.2);
    // the river: rapids glimpsed low between the trunks, more of them as you near the falls
    if (kit.river) {
      const a = clamp01((c.near - 0.2) / 0.55), rv = kit.river;
      if (a > 0) {
        ctx.globalAlpha = a;
        const off = Math.floor(sc * 0.4);
        for (let x = 0; x < W; x++) {                                      // a ragged far bank and a dark channel
          const top = rv.y + Math.round(Math.sin((x + off) * 0.13) + Math.sin((x + off) * 0.047) * 1.5);
          ctx.fillStyle = S('#2a3a3c', 0.3); ctx.fillRect(x, top - 1, 1, 1);
          ctx.fillStyle = S('#2e4a58', 0.3); ctx.fillRect(x, top, 1, rv.y + rv.h - top);
        }
        const wc = [S('#eef6f8', 0.3), S('#a6c8d8', 0.3), S('#5a86a0', 0.3)];
        for (let i = 0; i < 70; i++) {                                     // whitewater tumbling downstream (to the right)
          const y = rv.y + 1 + ((i * 7) % (rv.h - 1)), sp = 18 + (i % 5) * 7;
          const x = ((((i * 53 + t * sp - sc * 0.4) % 340) + 340) % 340) - 10;
          ctx.fillStyle = wc[hashF(i) < rv.white ? (i % 3 ? 0 : 1) : 2];
          ctx.fillRect(Math.round(x), y, 2 + (i % 3) * 2, 1);
        }
        ctx.globalAlpha = 1;
      }
    }
    band(layers.mid, 0.55);
    band(layers.near, 1);

    const A = { x: c.dir > 0 ? 140 : 166, y: 120 };
    const rain = wet ? 'up' : null;
    if (!walking) this.drawRest(ctx, S, L, t, c, rain);
    else {
      const phase = (this.walkT / cyc) % 1, w = walkPose(phase), sw = Math.sin(phase * Math.PI * 2);
      if (c.what === 'canoe') {
        drawPerson(ctx, S, A.x, A.y, { bob: w.bob, feet: w.feet, rain, hands: { near: [12, 8 + w.bob], far: [10, 8 + w.bob] } });
        carriedCanoe(ctx, S, A.x + 8, A.y + 8 + w.bob, 96, 0.05);
        for (const h of [[12, 8], [10, 8]]) rect(ctx, A.x + h[0], A.y + h[1] + w.bob, 2, 2, S(P.skin));
      } else if (c.what === 'back') {
        mirrored(ctx, A.x + 7, () => {
          const hand = [9 + sw * 2, 19];
          drawPerson(ctx, S, A.x, A.y, { bob: w.bob, feet: w.feet, rain, hands: { near: hand, far: [5 - sw * 2, 19] }, front: (cx, x, y) => paddleBundle(cx, S, x + hand[0] + 1, y + hand[1] + w.bob) });
        });
      } else {
        drawPerson(ctx, S, A.x, A.y, { bob: w.bob, feet: w.feet, rain, hands: { near: [12, 13], far: [10, 13] }, behind: (cx, x, y) => backPack(cx, S, x, y + w.bob), front: (cx, x, y) => chestPack(cx, S, x, y + w.bob) });
      }
    }
    band(layers.front, 1.4);
    finishScene(ctx, layers, L, t, null);
  },

  // a rest stop on the trail: the canoe set down, sitting on the pack, a drink of water now and then
  drawRest(ctx, S, L, t, c, rain) {
    const ground = 156;
    if (c.what !== 'back') groundCanoe(ctx, S, 92, ground, 96);
    const px0 = 168;
    const pk = S('#8c7c50'), pkD = S('#665a38'), pkL = S('#b0a070');
    rect(ctx, px0, ground - 9, 15, 9, pk); rect(ctx, px0, ground - 9, 15, 1, pkL); rect(ctx, px0 + 13, ground - 8, 2, 8, pkD); rect(ctx, px0 + 2, ground - 10, 11, 2, pkD);
    const sip = (t % 16) > 13.4;
    const hands = sip ? { near: [9, 5], far: [12, 16] } : { near: [15, 17], far: [13, 17] };
    drawPerson(ctx, S, px0 + 2, ground - 9 - 19 + 1, { feet: { near: [20, 26], far: [17, 26] }, rain, hands, front: sip ? (cx, x, y) => bottle(cx, S, x + 9, y + 5) : null });
  },
};

// ---------- the put-in at the bottom (or Jackfish Bay after the swamp portage) ----------
// Each fall's shape: where the lips and ledges are, and where boulders split the flow.
const FALL_SHAPE = {
  // Newton Falls: wide and low, the river sliding over three staggered granite ledges
  newton: {
    x0: 46, x1: 206,
    lip: (x) => 72 + Math.round(2 * Math.sin(x * 0.06)),
    l2: (x) => 89 + Math.round(1.5 * Math.sin(x * 0.09 + 1) + ((x - 46) / 160 - 0.5) * 4),
    l3: (x) => 104 + Math.round(1.5 * Math.sin(x * 0.08 + 2) - ((x - 46) / 160 - 0.5) * 3),
    boulders: [[84, 73, 6, 5], [155, 75, 7, 5], [115, 91, 4, 3], [188, 106, 4, 3]],
  },
  // Pipestone Falls: a narrow chute out of a notch in the rock, a long plume, then a second step
  pipestone: {
    x0: 112, x1: 152,
    lip: (x) => 50 + Math.round(Math.abs((x - 132) / 20) * 3),
    l2: () => 91, l3: () => 121,
    boulders: [[118, 92, 3, 2], [146, 93, 3, 2]],
  },
};
function makeLandingFalls(k) {
  const F = FALL_SHAPE[k], span = F.x1 - F.x0;
  const fl = makeFalls(F.x0, F.x1, (x) => {
    const u = (x - F.x0) / span, edge = clamp01(Math.min(u, 1 - u) * (k === 'newton' ? 14 : 7));
    const lip = F.lip(x), l2 = F.l2(x), l3 = F.l3(x);
    if (k === 'pipestone') return [
      { kind: 'flat', y0: 44, y1: lip - 1, cover: edge },
      { kind: 'drop', y0: lip, y1: l2 - 1, cover: edge },
      { kind: 'shelf', y0: l2, y1: l2 + 4, cover: edge },
      { kind: 'drop', y0: l2 + 5, y1: 121, cover: clamp01(edge * 1.2) },
    ];
    return [
      { kind: 'flat', y0: 63, y1: lip - 1, cover: edge },
      { kind: 'drop', y0: lip, y1: l2 - 1, cover: edge },
      { kind: 'shelf', y0: l2, y1: l2 + 3, cover: edge * 0.95 },
      { kind: 'drop', y0: l2 + 4, y1: l3 - 1, cover: edge * (0.8 + 0.2 * Math.sin(x * 0.2)) },
      { kind: 'shelf', y0: l3, y1: l3 + 2, cover: edge * 0.9 },
      { kind: 'drop', y0: l3 + 3, y1: 121, cover: edge },
    ];
  });
  fl.jag = k === 'newton' ? 9 : 3;
  return fl;
}

const LandingScene = {
  kitId: 'newton',
  get id() { return 'landing-' + this.kitId; },
  get water() { return this.kitId === 'swamp' ? [109, 180] : [121, 180]; },
  fx: {}, beaver: null,
  build(L) {
    setRim(L);
    const S = L.S, k = this.kitId, base = makeLayer(), front = makeLayer();
    const r = rng(400 + k.length);
    drawSky(base.x, L, 122);
    drawCelestial(base.x, L);
    drawClouds(base.x, L, 4, 54, 81);
    ridge(base.x, L, 82, 110, 52, 74, 0.9);
    mistBand(base.x, L, 58, 40, 0.3);
    if (k === 'swamp') return Object.assign(this.buildBay(L, base, front, r), buildOverlays(L));
    const F = FALL_SHAPE[k], b = base.x, wide = k === 'newton';
    const wetD = S('#2e3036', 0.08), ledge = S(P.graniteD, 0.08), ledgeL = S(P.granite, 0.08);
    // the forest beyond the river, then the river's rock bed behind the falling water
    mixedForest(b, L, r, -4, 330, wide ? 64 : 46, wide ? 10 : 8, wide ? 30 : 24, 0.5);
    mistBand(b, L, wide ? 50 : 34, 16, 0.22);
    for (let x = F.x0; x < F.x1; x++) {
      const lip = F.lip(x);
      for (let y = lip; y < 122; y++) px(b, x, y, wetD);
      for (const l of [F.l2(x), F.l3(x)]) { px(b, x, l, ledgeL); px(b, x, l + 1, ledge); }
    }
    // boulders the water splits around: drawn over the falls, each with a white collar where the water hits it
    const rocks = makeLayer();
    for (const [bx, by, rx, ry] of F.boulders) {
      ellipseFill(rocks.x, bx, by + 1, rx + 1, ry, S('#2e3036', 0.08), r, 1);
      ellipseFill(rocks.x, bx, by, rx, ry, S(P.graniteD, 0.08), r, 1);
      ellipseFill(rocks.x, bx - 1, by - 1, rx - 1.5, ry - 1.5, S(P.granite, 0.08), r, 1);
      line(rocks.x, bx - rx + 2, by - ry + 1, bx + rx - 3, by - ry + 1, S(P.graniteL, 0.08));
      for (let x = Math.round(bx - rx - 1); x <= bx + rx + 1; x++) if (r() < 0.8) px(rocks.x, x, Math.round(by - ry + (Math.abs(x - bx) > rx - 2 ? 2 : -1)), S('#f2f8fa', 0.08));
    }
    if (wide) {
      // granite banks either side: sheets of rock stepping down to the falls
      granite(b, S, r, 0, 58, (x) => 54 + x * 0.22 + Math.sin(x * 0.3) * 1.5 + Math.max(0, x - 40) * 0.9, 122, { depth: 0.1, slope: 0.2 });
      granite(b, S, r, 196, W, (x) => 62 + (W - x) * 0.08 + Math.sin(x * 0.21) * 1.5 + Math.max(0, 212 - x) * 0.8, 122, { depth: 0.1, slope: -0.15 });
      pineTree(b, S, r, { x: 14, base: 58, h: 70, tw: 2, low: 0.5, spread: 1.3, clumps: 10, fluff: 2, depth: 0.2 });
      spruceTree(b, S, r, { x: 30, base: 62, h: 28, w: 6, depth: 0.22, phase: 1 });
      birchTree(b, S, r, { x: 40, base: 64, h: 34, depth: 0.2, lean: 0.06 });
      bush(b, S, r, 24, 62, 14, 5, 0.18);
      cedarTree(b, S, r, { x: 214, base: 72, h: 34, lean: -0.5, depth: 0.2 });
      spruceTree(b, S, r, { x: 246, base: 68, h: 36, w: 7, depth: 0.2, phase: 2 });
      spruceTree(b, S, r, { x: 262, base: 67, h: 44, w: 8, depth: 0.2, phase: 0 });
      pineTree(b, S, r, { x: 296, base: 64, h: 92, tw: 3, low: 0.46, spread: 1.5, clumps: 12, fluff: 2, depth: 0.18 });
      bush(b, S, r, 232, 70, 16, 5, 0.18);
    } else {
      // rock walls closing in on the chute, cedars clinging to the top and leaning out over it
      const wallTop = (x) => 40 + Math.abs(x - 132) * 0.11 + Math.sin(x * 0.17) * 2 + Math.sin(x * 0.05) * 2;
      granite(b, S, r, 0, 114, wallTop, 122, { depth: 0.1, slope: 0.35 });
      granite(b, S, r, 150, W, wallTop, 122, { depth: 0.1, slope: -0.3 });
      for (const [x, h, ln] of [[24, 40, 0.05], [60, 30, 0.25], [92, 24, 0.5], [106, 18, 0.7], [160, 22, -0.6], [176, 28, -0.35], [214, 36, -0.15], [252, 30, 0], [282, 44, 0.05]])
        cedarTree(b, S, r, { x, base: Math.round(wallTop(x)) + 1, h, lean: ln, depth: 0.2 });
      pineTree(b, S, r, { x: 306, base: Math.round(wallTop(306)) + 1, h: 70, tw: 2, low: 0.5, spread: 1.3, clumps: 10, depth: 0.18 });
      for (let i = 0; i < 12; i++) { const x = r() * W; if (x > 108 && x < 156) continue; fern(b, S, r, x, wallTop(x) + 1, 5, 0.15); }
    }
    // the pool
    drawWater(b, L, 121, 23);
    rect(b, 0, 121, W, 2, rgba(S('#1a2a30'), 0.5));
    reflect(b, base.c, 121, L, 0.35);
    // the landing: a granite shelf on the right, sloping into the water
    const f = front.x;
    granite(f, S, r, 212, W, (x) => 150 - Math.min(10, (x - 212) * 0.35) + Math.sin(x * 0.21), H + 1, { slope: 0.1 });
    for (let x = 212; x < 236; x++) { const y = Math.round(150 - Math.min(10, (x - 212) * 0.35) + Math.sin(x * 0.21)); for (let j = 4; j < 9; j++) px(f, x, y + j, rgba(S('#1a2a30'), 0.35)); }
    for (let i = 0; i < 5; i++) stone(f, S, r, 236 + r() * 76, 170 + r() * 10, 8 + r() * 10, 5 + r() * 3);
    bush(f, S, r, 310, 140, 18, 8);
    tuft(f, S, r, 290, 141, 4, 5); tuft(f, S, r, 268, 145, 3, 4);
    // top left: a cedar bough hanging into the frame, dark against the light
    const dk = (h, k = 0.55) => mixHex(S(h), '#0a0d12', k);
    line(f, -4, 3, 66, 14, dk(P.trunkD), 2);
    for (let x = -2; x < 66; x += 2) {
      const y = 4 + (x + 4) * 0.16, dl = 4 + r() * 8;
      line(f, x, y, x + 2, y + dl, dk(r() < 0.5 ? '#263d2a' : '#41663a'));
      px(f, x + 2, y + dl, dk('#6f9448', 0.45));
      if (r() < 0.5) line(f, x + 1, y, x + 4, y + dl * 0.7, dk('#263d2a'));
    }
    foregroundPlants(f, L, r, -6, 34, { leaves: 10, cattails: 0, rise: 10 });
    return Object.assign({ base, front, rocks, falls: makeLandingFalls(k) }, buildOverlays(L));
  },

  // Jackfish Bay: a quiet bay at the end of the boardwalk, a beaver lodge across the water
  buildBay(L, base, front, r) {
    const S = L.S;
    mixedForest(base.x, L, r, -4, 330, 108, 8, 22, 0.6);
    for (let i = 0; i < 30; i++) blackSpruce(base.x, S, r, { x: r() * W, base: 108, h: 10 + r() * 16, w: 2, depth: 0.5 });
    mistBand(base.x, L, 96, 13, 0.25);
    drawWater(base.x, L, 108, 29);
    // beaver lodge: a mound of peeled sticks and mud
    const lx = 74, ly = 122;
    ellipseFill(base.x, lx, ly, 22, 9, S('#4a3a2e', 0.2), r, 2);
    ellipseFill(base.x, lx - 2, ly - 2, 17, 6, S('#6a5240', 0.2), r, 2);
    for (let i = 0; i < 40; i++) { const a = r() * Math.PI, rr = 6 + r() * 14; line(base.x, lx + Math.cos(a) * rr * 0.4, ly - Math.sin(a) * 6, lx + Math.cos(a) * rr, ly - Math.sin(a) * 6 * 0.6 - 1, S(r() < 0.5 ? '#c8b89a' : '#8a6a52', 0.2)); }
    rect(base.x, lx - 24, ly + 6, 48, 2, rgba(S('#1a2a30'), 0.4));
    reflect(base.x, base.c, 109, L, 0.4);
    const f = front.x;
    for (const [x, y, rad, fl] of [[30, 150, 6, 1], [58, 162, 7, 0], [118, 146, 5, 0], [140, 170, 8, 1], [176, 156, 5, 0], [96, 176, 6, 0]]) lilyPad(f, S, r, x, y, rad, fl);
    reeds(f, S, r, 0, 60, () => 136, 0.5, 12);
    // right shore: bog mat, tamarack and black spruce, and the boardwalk running out over the water
    for (let x = 236; x < W; x++) { const top = Math.round(134 - (x - 236) * 0.05); rect(f, x, top, 1, H - top, S('#5a7a3a')); if (r() < 0.3) px(f, x, top, S('#8aa84a')); }
    tamarack(f, S, r, { x: 262, base: 134, h: 74, w: 7 });
    blackSpruce(f, S, r, { x: 286, base: 134, h: 80, w: 8 });
    blackSpruce(f, S, r, { x: 306, base: 134, h: 62, w: 7 });
    const pl = S('#8a6a48'), plL = S('#b08a5e'), plD = S('#4e3a28');
    for (let x = 206; x < W; x++) { rect(f, x, 150, 1, 4, pl); px(f, x, 150, plL); px(f, x, 153, plD); if (x % 22 === 0) rect(f, x, 150, 1, 4, plD); }
    for (const x of [210, 232, 254]) { rect(f, x, 154, 2, 14, S('#4a3628')); rect(f, x - 2, 166, 6, 1, rgba(S('#e8f0f4'), 0.4)); }
    return { base, front, falls: null };
  },

  audio() { return { falls: this.kitId === 'swamp' ? 0 : 1, steps: 0, creak: false, bog: this.kitId === 'swamp', slap: this.beaverSlap || 0 }; },

  draw(ctx, layers, L, t, game, dt) {
    const S = L.S, wet = !!L.wx.rain, k = this.kitId;
    dt = dt || 0.08;
    ctx.drawImage(layers.base.c, 0, 0);
    waterFX(ctx, L, t, this.water[0], this.water[1]);
    const fx = this.fx[k] || (this.fx[k] = {});
    if (layers.falls) {
      drawFalls(ctx, L, layers.falls, t, wet ? 1.15 : 1);
      ctx.drawImage(layers.rocks.c, 0, 0);
      const F = FALL_SHAPE[k];
      // a churning band of foam where the water lands, then foam drifting off across the pool
      const white = S('#f2f8fa'), pale = S('#c4dce6'), tick = Math.floor(t * 10);
      for (let x = F.x0 - 3; x < F.x1 + 3; x++) for (let y = 121; y < 126; y++) {
        const q = hashF(x * 1.9 + y * 4.1 + tick), edge = Math.min(x - F.x0 + 3, F.x1 + 3 - x);
        if (q < 0.75 - (y - 121) * 0.14 && (edge > 2 || q < 0.3)) { ctx.fillStyle = q < 0.4 ? white : pale; ctx.fillRect(x, y, 1, 1); }
      }
      poolFX(ctx, L, fx, F.x0, F.x1, 124, dt, t, k === 'newton' ? 1.2 : 0.7);
    } else this.drawBeaver(ctx, L, t, dt);
    // the canoe, loaded and floating alongside the landing
    const bob = Math.round(Math.sin(t * 1.1) * 0.5 + Math.sin(t * 0.47) * 0.5);
    const cx = k === 'swamp' ? 120 : 128, top = 150 + bob, len = 98, wl = top + 7;
    ctx.fillStyle = rgba(S('#1c3324'), 0.4);
    for (let i = 3; i < len - 3; i++) if (Math.sin(i * 0.7 + t * 3) < 0.6) ctx.fillRect(cx + i, wl + 1 + (i % 3 === 0 ? 1 : 0), 1, 3 - (i % 2));
    canoeSide(ctx, S, cx, top, len, 'inner');
    duluthPack(ctx, S, cx + 44, top - 2);
    rect(ctx, cx + 70, top - 10, 7, 9, S('#3a6ea8')); rect(ctx, cx + 69, top - 11, 9, 2, S('#1e2a3a'));
    line(ctx, cx + 8, top - 3, cx + 36, top - 5, S('#b8874e'));
    canoeSide(ctx, S, cx, top, len, 'hull');
    line(ctx, cx + len - 2, top - 3, cx + len + 14, top + (k === 'swamp' ? -2 : -6), rgba(S('#d8cfb4'), 0.9));   // bow line to shore
    ctx.drawImage(layers.front.c, 0, 0);
    // you, sitting on the rock (or the end of the boardwalk) looking back at the falls
    const seatY = k === 'swamp' ? 150 : 142, sx = k === 'swamp' ? 236 : 252;
    const sip = (t % 18) > 15.2;
    mirrored(ctx, sx + 7, () => drawPerson(ctx, S, sx, seatY - 19, {
      feet: { near: [18, 26], far: [15, 26] }, rain: wet ? 'up' : null,
      hands: sip ? { near: [9, 5], far: [13, 16] } : { near: [14, 16], far: [12, 16] },
      front: sip ? (cx2, x, y) => bottle(cx2, S, x + 9, y + 5) : null,
    }));
    finishScene(ctx, layers, L, t, this.water);
  },

  // a beaver crossing the bay now and then, with a V of wake; sometimes a tail slap and a dive
  drawBeaver(ctx, L, t, dt) {
    const b = this.beaver || (this.beaver = { x: -20, y: 130, wait: 6, slap: 0, gone: 0 });
    if (b.wait > 0) { b.wait -= dt; return; }
    if (b.gone > 0) { b.gone -= dt; if (b.gone <= 0) { b.x = -20; b.wait = 30 + Math.random() * 40; } return; }
    b.x += 4 * dt;
    const S = (h) => L.S(h, 0.15), y = b.y;
    ctx.fillStyle = S('#3a2a20'); ctx.fillRect(Math.round(b.x), y - 2, 5, 2); ctx.fillRect(Math.round(b.x) + 4, y - 3, 2, 2);
    ctx.fillStyle = rgba(L.S('#e4ecf4'), 0.4);
    for (let j = 1; j < 9; j++) { ctx.fillRect(Math.round(b.x - j * 3), y - 1 - Math.floor(j / 3), 2, 1); ctx.fillRect(Math.round(b.x - j * 3), y + Math.floor(j / 2), 2, 1); }
    if (b.x > 150 && !b.slapped && Math.random() < 0.004) { b.slapped = true; b.gone = 4; this.beaverSlap = performance.now(); }
    if (b.x > W + 20) { b.slapped = false; b.x = -20; b.wait = 30 + Math.random() * 40; }
  },
};
