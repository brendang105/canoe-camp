'use strict';
// The trip map: a hand-drawn chart of the route on old paper, in the same pixel style as the scenes.
// Schematic, not a survey: Fall Lake runs east along the bottom, Newton Lake climbs north from
// Newton Falls, Pipestone Bay runs on north into Basswood Lake, and Jackfish Bay lies parallel to the east,
// joined to Pipestone Bay by the swamp portage. Your canoe sits wherever Trip says you are.

const TripMap = (() => {
  const MW = 240, MH = 150;
  const C = {
    paper: '#dcc89c', paperD: '#c9b082', paperL: '#e8d8b0', ink: '#3b2a1a', inkL: '#6a5236',
    water: '#86aab2', waterL: '#a8c6c8', shore: '#4f7684', forest: '#7d8a56', forestD: '#5e6a40',
    route: '#a8322a', routeL: '#d0645a', hi: '#e8b04a', camp: '#a8322a', swamp: '#6e7a4a',
  };
  // lakes as chains of [x, y, half-width]; each pixel within the chain's width is water
  const LAKES = [
    [[2, 142, 3], [16, 138, 5], [34, 132, 7], [52, 128, 6], [70, 123, 7], [88, 118, 6], [104, 112, 5], [116, 107, 3]],   // Fall Lake
    [[58, 128, 3], [64, 138, 4], [68, 148, 3]],                                                      // a south arm of Fall
    [[124, 100, 3], [127, 92, 5], [128, 84, 4], [127, 78, 2]],                                      // Newton Lake
    [[127, 70, 2], [126, 64, 4], [124, 56, 6], [124, 46, 5], [126, 36, 6], [128, 26, 6], [130, 16, 8]],   // Pipestone Bay
    [[56, 10, 6], [96, 14, 8], [130, 14, 9], [160, 18, 8], [190, 14, 10], [230, 10, 9], [246, 8, 9]],   // Basswood Lake (main body)
    [[66, 2, 6], [100, -2, 8], [220, 0, 10]],
    [[176, 20, 6], [174, 32, 5], [172, 42, 3]],                                                     // Jackfish Bay, north end
    [[172, 50, 4], [176, 62, 6], [180, 76, 5], [178, 90, 4], [182, 102, 3], [184, 110, 2]],        // Jackfish Bay
    [[36, 70, 4], [48, 66, 5]], [[82, 78, 3], [90, 82, 4]], [[200, 132, 4], [212, 136, 5]], [[146, 128, 4], [156, 132, 3]], [[214, 82, 3], [220, 90, 3]],   // lakes off the route
  ];
  const ISLANDS = [[52, 128, 2.5], [86, 119, 2], [160, 16, 3], [192, 13, 3.5], [110, 12, 2], [125, 42, 1.6], [177, 66, 2]];
  // the route through the map, one polyline per ROUTE segment (in the same order as trip.js)
  const PATHS = [
    [[14, 138], [34, 132], [52, 126], [70, 123], [88, 117], [104, 111], [115, 106]],
    [[115, 106], [119, 103], [124, 100]],
    [[124, 100], [127, 90]],
    [[127, 90], [128, 84], [127, 78]],
    [[127, 78], [127, 74], [127, 70]],
    [[127, 70], [125, 60]],
    [[125, 60], [124, 52], [128, 48]],
    [[128, 48], [140, 46], [152, 49], [162, 47], [171, 50]],
    [[171, 50], [176, 62], [180, 74]],
  ];
  const CAMPS = [[10, 130], [135, 87], [115, 57], [188, 72]];       // tent markers, one per STOPS entry
  // [text, x, y, align, ink]
  const LABELS = [
    ['FALL LAKE', 76, 129], ['TO ELY', 4, 124], ['NEWTON', 136, 96], ['LAKE', 138, 102],
    ['NEWTON FALLS', 114, 100, 'right', 1], ['80 RODS', 114, 93, 'right'],
    ['PIPESTONE FALLS', 122, 72, 'right', 1], ['90 RODS', 122, 79, 'right'],
    ['PIPESTONE', 116, 38, 'right'], ['BAY', 116, 44, 'right'], ['85 RODS', 140, 38],
    ['JACKFISH', 188, 84], ['BAY', 188, 90], ['BASSWOOD LAKE', 58, 22],
  ];
  let base = null;                                    // the paper, water and labels, drawn once

  const distSeg = (x, y, a, b) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L2));
    return { d: Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy), w: a[2] + (b[2] - a[2]) * t };
  };
  function isWater(x, y) {
    for (const [ix, iy, r] of ISLANDS) if (Math.hypot(x - ix, (y - iy) * 1.3) < r) return false;
    for (const ch of LAKES) for (let i = 0; i < ch.length - 1; i++) {
      const { d, w } = distSeg(x, y, ch[i], ch[i + 1]);
      // a little wobble so the shores look drawn, not ruled
      if (d < w + Math.sin(x * 0.9 + y * 0.4) * 0.7 + Math.sin(y * 1.7 - x * 0.3) * 0.5) return true;
    }
    return false;
  }

  function buildBase() {
    const cv = document.createElement('canvas'); cv.width = MW; cv.height = MH;
    const g = cv.getContext('2d');
    const r = rng(77);
    // paper with stains and fibres
    g.fillStyle = C.paper; g.fillRect(0, 0, MW, MH);
    for (let i = 0; i < 14; i++) { const x = r() * MW, y = r() * MH, rr = 10 + r() * 26; ellipseFill(g, x, y, rr, rr * 0.7, rgba(C.paperD, 0.35), r, 3); }
    for (let i = 0; i < 900; i++) px(g, r() * MW, r() * MH, r() < 0.5 ? C.paperD : C.paperL);
    // water and shoreline
    const wet = new Uint8Array(MW * MH);
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (isWater(x, y)) wet[y * MW + x] = 1;
    const W_ = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH && wet[y * MW + x];
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      if (W_(x, y)) {
        const edge = !W_(x - 1, y) || !W_(x + 1, y) || !W_(x, y - 1) || !W_(x, y + 1);
        px(g, x, y, edge ? C.shore : (!W_(x, y - 2) || !W_(x - 2, y)) ? C.waterL : C.water);
      }
    }
    // hatching on the water, like a pen chart
    for (let y = 2; y < MH; y += 4) for (let x = (y * 3) % 7; x < MW; x += 7) if (W_(x, y) && W_(x + 2, y) && W_(x - 2, y) && W_(x, y - 2) && W_(x, y + 2)) rect(g, x, y, 3, 1, C.waterL);
    // forest: little tree marks on the land, avoiding the shore and the labels
    for (let i = 0; i < 360; i++) {
      const x = Math.floor(r() * MW), y = Math.floor(4 + r() * (MH - 4));
      let near = false;
      for (let dy = -3; dy <= 2 && !near; dy++) for (let dx = -2; dx <= 2; dx++) if (W_(x + dx, y + dy)) { near = true; break; }
      if (near) continue;
      px(g, x, y - 2, C.forest); rect(g, x - 1, y - 1, 3, 1, C.forest); px(g, x, y, C.forestD);
    }
    // the swamp between the bays: tufts
    for (let i = 0; i < 26; i++) { const x = 134 + r() * 34, y = 42 + r() * 14; if (W_(x, y)) continue; px(g, x - 1, y - 1, C.swamp); px(g, x, y - 2, C.swamp); px(g, x + 1, y - 1, C.swamp); }
    // falls: white bars across the outlets
    for (const [x, y] of [[119, 102], [127, 73]]) { rect(g, x - 2, y, 5, 1, '#f4efe0'); rect(g, x - 2, y + 2, 5, 1, '#f4efe0'); rect(g, x - 3, y + 1, 7, 1, C.shore); }
    // labels, each with a halo of paper so it reads over the trees and shoreline
    for (const [t, x, y, align = 'left', dark] of LABELS) {
      for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) drawText(g, t, x + ox, y + oy, C.paper, { shadow: null, align });
      drawText(g, t, x, y, dark ? C.ink : C.inkL, { shadow: null, align });
    }
    // compass
    const cx = 222, cy = 50;
    line(g, cx, cy - 9, cx, cy + 7, C.ink); line(g, cx - 6, cy, cx + 6, cy, C.inkL);
    for (let k = 1; k < 5; k++) { line(g, cx - k / 2, cy - 9 + k * 2, cx + k / 2, cy - 9 + k * 2, C.ink); }
    drawText(g, 'N', cx - 1, cy - 16, C.ink, { shadow: null });
    // a double border, like the edge of a printed map
    g.strokeStyle = C.ink; g.lineWidth = 1; g.strokeRect(1.5, 1.5, MW - 3, MH - 3);
    g.strokeStyle = C.inkL; g.strokeRect(3.5, 3.5, MW - 7, MH - 7);
    return cv;
  }

  // point at fraction f along a polyline
  function along(pts, f) {
    let total = 0; const segs = [];
    for (let i = 0; i < pts.length - 1; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); segs.push(l); total += l; }
    let d = Math.max(0, Math.min(1, f)) * total;
    for (let i = 0; i < segs.length; i++) {
      if (d <= segs[i] || i === segs.length - 1) { const u = segs[i] ? Math.min(1, d / segs[i]) : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u]; }
      d -= segs[i];
    }
    return pts[pts.length - 1];
  }
  // dotted (or solid) pixel line along a polyline, from f0 to f1 of it
  function trace(g, pts, f0, f1, col, dashed, wide) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
      for (let k = 0; k <= n; k++) {
        if (dashed && (k % 4) > 1) continue;
        const x = Math.round(x0 + (x1 - x0) * k / n), y = Math.round(y0 + (y1 - y0) * k / n);
        rect(g, x, y, wide ? 2 : 1, wide ? 2 : 1, col);
      }
    }
  }
  const sub = (pts, f0, f1) => {                         // the part of a polyline between two fractions
    const out = [along(pts, f0)];
    let total = 0; const cum = [0];
    for (let i = 0; i < pts.length - 1; i++) { total += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); cum.push(total); }
    for (let i = 1; i < pts.length - 1; i++) if (cum[i] / total > f0 && cum[i] / total < f1) out.push(pts[i]);
    out.push(along(pts, f1));
    return out;
  };

  function tent(g, x, y, col) {
    for (let k = 0; k < 4; k++) rect(g, x - k, y + k, 2 * k + 1, 1, col);
    px(g, x, y + 3, C.paperL); px(g, x, y + 2, C.paperL);
  }
  function canoe(g, x, y, t) {
    x = Math.round(x); y = Math.round(y);
    const bob = Math.floor(t * 2) % 2;
    rect(g, x - 3, y - 1 - bob, 7, 1, C.ink); rect(g, x - 2, y - bob, 5, 1, C.ink);
    px(g, x - 4, y - 2 - bob, C.ink); px(g, x + 4, y - 2 - bob, C.ink);
    rect(g, x - 1, y - 2 - bob, 3, 1, '#3d6a48');
  }
  function walker(g, x, y, t) {
    x = Math.round(x); y = Math.round(y);
    const s = Math.floor(t * 3) % 2;
    rect(g, x, y - 4, 1, 3, C.ink); px(g, x, y - 5, C.ink);
    px(g, x - 1 + s, y - 1, C.ink); px(g, x + 1 - s, y - 1, C.ink);
    rect(g, x - 2, y - 6, 5, 1, '#3d6a48');            // the canoe overhead
  }

  // where you are: on the water the canoe; on a portage the walker, going back and forth with the carries
  function here() {
    if (Trip.complete) return { seg: ROUTE.length - 1, f: 1, walking: false };
    const s = Trip.seg;
    if (s.type === 'water') return { seg: Trip.index, f: Trip.state.done / s.km, walking: false };
    const c = Trip.carry();
    return { seg: Trip.index, f: c.dir > 0 ? c.frac : 1 - c.frac, walking: true, travelled: c.overall };
  }

  return {
    W: MW, H: MH, PATHS, CAMPS,
    // draw the whole map into a canvas; hi = a ROUTE index or 'camp:N' to highlight from the leg list
    render(canvas, t = 0, hi = null) {
      const g = canvas.getContext('2d');
      if (!base) base = buildBase();
      g.imageSmoothingEnabled = false;
      g.drawImage(base, 0, 0);
      const p = here();
      // highlight a leg (from hovering the list)
      if (typeof hi === 'number' && PATHS[hi]) trace(g, PATHS[hi], 0, 1, rgba(C.hi, 0.75), false, true);
      // the route: travelled solid, to come dotted; portages always dashed
      PATHS.forEach((pts, i) => {
        const portage = ROUTE[i].type === 'portage';
        const done = i < p.seg ? 1 : i > p.seg ? 0 : portage ? (p.travelled >= 1 ? 1 : 0) : p.f;
        if (done > 0) trace(g, done >= 1 ? pts : sub(pts, 0, done), 0, 1, C.route, portage, false);
        if (done < 1) trace(g, done > 0 ? sub(pts, done, 1) : pts, 0, 1, portage ? C.ink : C.routeL, true, false);
      });
      // campsites: the one you're at in red, the others in ink; the highlighted one glows
      CAMPS.forEach(([x, y], i) => {
        if (hi === 'camp:' + i) { g.fillStyle = rgba(C.hi, 0.6); g.fillRect(x - 5, y - 2, 11, 8); }
        tent(g, x, y, i === Trip.state.stop ? C.camp : C.ink);
      });
      // you
      const [x, y] = along(PATHS[p.seg], p.f);
      if (Math.floor(t * 1.5) % 2 === 0) { g.fillStyle = rgba(C.hi, 0.5); g.fillRect(Math.round(x) - 5, Math.round(y) - 5, 11, 8); }
      if (p.walking) walker(g, x, y, t); else canoe(g, x, y, t);
    },
  };
})();
