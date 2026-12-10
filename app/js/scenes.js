'use strict';
// Scenes: each builds static layers once per lighting key, then draws animated bits on top at ~12 fps.
// Style notes: layered forest silhouettes fading into mist, warm rim light from the sun,
// soft light shafts, cool purple shadows, dark framing foliage, fireflies at dusk.

// ---------- sky ----------
function drawSky(ctx, L, y1) {
  const img = ctx.createImageData(W, y1), d = img.data;
  const steps = 14, sun = L.sun;
  const glowR = L.wxId === 'haze' ? 85 : 60;
  const glowStr = sun.up ? (sun.vis ? 0.6 + L.wx.haze * 1.2 : 0.18) : 0;
  for (let y = 0; y < y1; y++) {
    const ty = Math.pow(y / (y1 - 1), 1.25) * steps;
    for (let x = 0; x < W; x++) {
      const b = BAYER[(y & 3) * 4 + (x & 3)] / 16;
      const q = Math.min(1, (Math.floor(ty) + ((ty % 1) > b ? 1 : 0)) / steps);
      let c = mixRGB(L.top, L.bot, q);
      if (glowStr > 0) {
        const dx = x - sun.x, dy = (y - sun.y) * 1.3;
        const g = 1 - Math.sqrt(dx * dx + dy * dy) / glowR;
        if (g > 0) {
          let v = g * g * glowStr * 8;
          v = (Math.floor(v) + ((v % 1) > b ? 1 : 0)) / 8;
          c = mixRGB(c, sun.col, Math.min(1, v));
        }
      }
      const i = (y * W + x) * 4;
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}

function drawCelestial(ctx, L) {
  const r = rng(77);
  if (L.stars > 0.02) {
    for (let i = 0; i < 150; i++) {
      const x = r() * W, y = r() * 85;
      const a = Math.min(1, L.stars * (0.2 + r() * 0.8));
      ctx.fillStyle = `rgba(255,250,235,${a.toFixed(2)})`;
      ctx.fillRect(x | 0, y | 0, 1, 1);
    }
  }
  if (L.night && L.wx.cloud < 0.9) {
    const mx = 62, my = 24;
    ellipseFill(ctx, mx, my, 12, 12, 'rgba(230,230,210,0.07)');
    ellipseFill(ctx, mx, my, 7, 7, 'rgba(230,230,210,0.10)');
    ellipseFill(ctx, mx, my, 4, 4, '#ebe7d4');
    px(ctx, mx - 1, my - 1, '#c9c4b0'); px(ctx, mx + 1, my + 1, '#c9c4b0'); px(ctx, mx + 2, my - 2, '#d8d3bf');
  }
  if (L.sun.vis) {
    const c = rgb2hex(L.sun.col), core = rgb2hex(mixRGB(L.sun.col, [255, 255, 255], 0.65));
    ellipseFill(ctx, L.sun.x, L.sun.y, 6, 6, c);
    ellipseFill(ctx, L.sun.x, L.sun.y, 4.5, 4.5, core);
  }
}

// Chunky streaked cloud banks: lit from below when the sun is low, from above at midday.
function drawClouds(ctx, L, y0, y1, seed = 5) {
  const r = rng(seed);
  const n = Math.round(5 + L.wx.cloud * 14);
  const low = L.sun.up ? clamp01((L.sun.y - 18) / 80) : 0;
  const light = L.sun.up ? L.sun.col : [138, 146, 184];
  const body = mixRGB(mixRGB(L.bot, L.top, 0.35), [255, 255, 255], L.night ? 0.06 : 0.28);
  const lit = mixRGB(body, light, L.night ? 0.12 : 0.45 + low * 0.35);
  const shade = mixRGB(body, [70, 60, 110], L.night ? 0.15 : 0.3);
  const cb = rgb2hex(body), cl = rgb2hex(lit), cs = rgb2hex(shade);
  const litBelow = low > 0.55;
  for (let i = 0; i < n; i++) {
    const cx = r() * 380 - 30, cy = Math.round(y0 + r() * (y1 - y0));
    const len = 30 + r() * 120, th = 2 + Math.floor(r() * 3 + L.wx.cloud * 3);
    ctx.globalAlpha = Math.min(0.92, 0.55 + r() * 0.25 + L.wx.cloud * 0.2);
    let off = 0;
    for (let k = 0; k < th; k++) {
      const f = k / Math.max(1, th - 1);
      const rowLen = Math.round(len * (0.35 + 0.65 * f) * (0.8 + r() * 0.3));
      off += (r() - 0.5) * 6;
      const x0 = Math.round(cx - rowLen / 2 + off);
      const edgeTop = k === 0, edgeBot = k === th - 1;
      ctx.fillStyle = litBelow ? (edgeBot ? cl : edgeTop ? cs : cb) : (edgeTop ? cl : edgeBot ? cs : cb);
      ctx.fillRect(x0, cy + k, rowLen, 1);
      if (L.sun.up) { ctx.fillStyle = cl; ctx.fillRect(L.sun.x > cx ? x0 + rowLen - 3 : x0, cy + k, 3, 1); }
      if (r() < 0.6) { ctx.fillStyle = cb; ctx.fillRect(x0 - 2 - Math.floor(r() * 4), cy + k, 2, 1); }
    }
    ctx.globalAlpha = 1;
  }
  // big puffy banks, lit on the sun side
  const banks = Math.round(1 + L.wx.cloud * 4 + (L.wxId === 'clear' ? 0 : 1));
  for (let i = 0; i < banks; i++) {
    const cx = r() * 360 - 20, cy = y0 + 8 + r() * Math.max(1, y1 - y0 - 14), wB = 40 + r() * 90, hB = 6 + r() * 9;
    ctx.globalAlpha = Math.min(0.95, 0.72 + L.wx.cloud * 0.22);
    const ps = [];
    for (let k = 0, n = 5 + Math.floor(r() * 6); k < n; k++) ps.push({ x: cx + (r() - 0.5) * wB, y: cy + (r() - 0.5) * hB * 0.6, rx: 8 + r() * 16, ry: 3 + r() * hB * 0.6 });
    for (const p of ps) ellipseFill(ctx, p.x, p.y + 1, p.rx, p.ry, litBelow ? cl : cs, r, 3);
    for (const p of ps) ellipseFill(ctx, p.x, p.y, p.rx * 0.92, p.ry * 0.85, cb, r, 3);
    for (const p of ps) {
      if (litBelow) ellipseFill(ctx, p.x, p.y + p.ry * 0.55, p.rx * 0.75, Math.max(1, p.ry * 0.3), cl, r, 3);
      else ellipseFill(ctx, p.x - 1, p.y - p.ry * 0.45, p.rx * 0.6, Math.max(1, p.ry * 0.35), cl, r, 3);
    }
    ctx.globalAlpha = 1;
  }
}

// ---------- distance + mist ----------
function farShore(ctx, L, rnd, x0, x1, base, minH, maxH, depth) {
  const col = L.S(P.spruce, depth);
  let h = minH + rnd() * (maxH - minH);
  ctx.fillStyle = col;
  for (let x = x0; x < x1; x++) {
    h = Math.max(minH, Math.min(maxH, h + (rnd() - 0.5) * 1.6));
    const hh = h + (rnd() < 0.22 ? 1 + rnd() * 3 : 0);
    ctx.fillRect(x, Math.round(base - hh), 1, Math.round(hh) + 1);
  }
}

// A band of spruce silhouettes (tapering toward x0, like a point of land).
function forestBand(ctx, L, rnd, x0, x1, base, hMin, hMax, depth, taper = 40) {
  for (let x = x0; x < x1; x += 2 + Math.floor(rnd() * 3)) {
    const k = taper ? clamp01((x - x0) / taper) : 1;
    const h = (hMin + rnd() * (hMax - hMin)) * (0.35 + 0.65 * k);
    spruceTree(ctx, L.S, rnd, { x, base, h, w: Math.max(1.5, h * 0.2), depth, phase: Math.floor(rnd() * 4) });
  }
}

// Mist that pools at the base of a layer: transparent at y, densest at y+h.
function mistBand(ctx, L, y, h, a) {
  const c = mixRGB(L.atmos, [255, 255, 255], L.night ? 0.04 : 0.14).map(Math.round);
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, `rgba(${c},0)`);
  g.addColorStop(1, `rgba(${c},${a})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, y, W, h);
}

// ---------- water ----------
function drawWater(ctx, L, y0, seed = 3) {
  ditherGrad(ctx, 0, y0, W, H - y0, L.waterTop, L.waterBot, 10, 0.9);
  const r = rng(seed);
  for (let i = 0; i < 170; i++) {
    const y = y0 + 1 + Math.pow(r(), 1.3) * (H - y0 - 1);
    const t = (y - y0) / (H - y0);
    const base = mixRGB(L.waterTop, L.waterBot, t);
    const c = r() < 0.5 ? mixRGB(base, L.top, 0.35) : mixRGB(base, [0, 0, 0], 0.18);
    rect(ctx, r() * W, y, 2 + r() * 10 * (0.4 + t), 1, rgb2hex(c));
  }
}

// Mirror a transparent layer's content below the waterline, darkened and broken up.
function reflect(ctx, src, axisY, L, alpha = 0.55) {
  const tmp = makeLayer();
  for (let i = 0; i < 70; i++) {
    const sy = axisY - 1 - i, dy = axisY + i;
    if (sy < 0 || dy >= H) break;
    if (i % 5 === 4) continue;
    const wob = i > 4 ? Math.round(Math.sin(i * 0.9)) : 0;
    tmp.x.drawImage(src, 0, sy, W, 1, wob, dy, W, 1);
  }
  tmp.x.globalCompositeOperation = 'source-atop';
  tmp.x.fillStyle = rgba(rgb2hex(mixRGB(L.waterBot, [0, 0, 0], 0.3)), 0.45);
  tmp.x.fillRect(0, 0, W, H);
  ctx.globalAlpha = alpha;
  ctx.drawImage(tmp.c, 0, 0);
  ctx.globalAlpha = 1;
}

const SPARK = (() => { const r = rng(99), a = []; for (let i = 0; i < 230; i++) a.push({ u: r(), v: r(), p: r() * 10, g: r() }); return a; })();
function waterFX(ctx, L, t, y0, y1) {
  const hi = rgb2hex(mixRGB(L.waterTop, [255, 250, 235], 0.5));
  const lo = rgb2hex(mixRGB(L.waterBot, [0, 0, 0], 0.25));
  const glint = rgb2hex(mixRGB(L.sun.col, [255, 255, 255], 0.35));
  const tick = Math.floor(t * 4);
  for (let i = 0; i < SPARK.length; i++) {
    const s = SPARK[i];
    if ((i * 7 + tick + Math.floor(s.p)) % 6 !== 0) continue;
    const y = Math.round(y0 + Math.pow(s.v, 1.4) * (y1 - y0));
    const persp = (y - y0) / (y1 - y0);
    if (i < 90) {
      if (L.sun.vis) {
        const spread = 3 + persp * 22;
        rect(ctx, L.sun.x + (s.u - 0.5) * 2 * spread * (0.5 + s.g), y, 1 + Math.round(persp * 3), 1, glint);
      } else if (L.night && L.wx.cloud < 0.9 && i < 40) {
        rect(ctx, 62 + (s.u - 0.5) * (4 + persp * 16), y, 1 + Math.round(persp * 2), 1, '#c8c8b8');
      }
    } else {
      rect(ctx, s.u * W, y, 1 + Math.round(persp * 4 * s.g), 1, i % 3 ? hi : lo);
    }
  }
}

// ---------- overlays: light shafts + vignette ----------
function buildOverlays(L) {
  let rays = null;
  if (L.sun.up && L.wx.cloud < 0.95 && !L.wx.rain) {
    rays = makeLayer();
    const r = rng(55), c = L.sun.col.map(Math.round);
    const low = clamp01((L.sun.y - 18) / 80);
    const str = (0.03 + low * 0.05 + (L.wxId === 'haze' ? 0.04 : 0) + (L.wx.fog ? 0.03 : 0)) * (L.sun.vis ? 1 : 0.5);
    const ox = L.sun.x, oy = L.sun.y;
    for (let i = 0; i < 8; i++) {
      const ang = Math.PI / 2 + (i / 7 - 0.5) * 2.1 + (r() - 0.5) * 0.15;
      const sp = 0.02 + r() * 0.035, len = 300;
      const g = rays.x.createRadialGradient(ox, oy, 0, ox, oy, len);
      g.addColorStop(0, `rgba(${c},${(str * (0.6 + r() * 0.8)).toFixed(3)})`);
      g.addColorStop(1, `rgba(${c},0)`);
      rays.x.fillStyle = g;
      rays.x.beginPath();
      rays.x.moveTo(ox, oy);
      rays.x.lineTo(ox + Math.cos(ang - sp) * len, oy + Math.sin(ang - sp) * len);
      rays.x.lineTo(ox + Math.cos(ang + sp) * len, oy + Math.sin(ang + sp) * len);
      rays.x.closePath();
      rays.x.fill();
    }
  }
  const vig = makeLayer();
  const d = mixRGB(L.top, [8, 6, 18], 0.75).map(Math.round);
  const g = vig.x.createRadialGradient(160, 100, 95, 160, 100, 210);
  g.addColorStop(0, `rgba(${d},0)`);
  g.addColorStop(1, `rgba(${d},0.5)`);
  vig.x.fillStyle = g;
  vig.x.fillRect(0, 0, W, H);
  return { rays, vig };
}

// ---------- living details: fireflies, drifting motes, birds ----------
const FLIES = (() => { const r = rng(321), a = []; for (let i = 0; i < 18; i++) a.push({ x: r() * W, y: 112 + r() * 58, p: r() * 6.28, q: r() * 6.28, s: 0.5 + r() }); return a; })();
const AmbientFX = {
  draw(ctx, L, t) {
    if (L.glow > 0.45 && !L.wx.rain) {
      const n = Math.round(FLIES.length * Math.min(1, (L.glow - 0.4) * 2));
      for (let i = 0; i < n; i++) {
        const f = FLIES[i];
        const x = f.x + Math.sin(t * 0.25 * f.s + f.p) * 18, y = f.y + Math.sin(t * 0.4 * f.s + f.q) * 8;
        const b = 0.5 + 0.5 * Math.sin(t * 1.7 * f.s + f.p * 3);
        if (b < 0.35) continue;
        ctx.fillStyle = `rgba(210,255,120,${(b * 0.22).toFixed(2)})`;
        ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3);
        px(ctx, x, y, `rgba(245,255,190,${b.toFixed(2)})`);
      }
    }
    if (L.sun.vis && L.sun.y > 50) {
      const c = L.sun.col.map(Math.round);
      for (let i = 0; i < 12; i++) {
        const f = FLIES[i];
        const x = (f.x + t * 3 * f.s) % W, y = 60 + ((f.y + Math.sin(t * 0.5 + f.p) * 6) % 90);
        px(ctx, x, y, `rgba(${c},${(0.25 + 0.25 * Math.sin(t + f.q)).toFixed(2)})`);
      }
    }
    if (!L.night && !L.wx.rain && !L.wx.fog) {
      const ph = (t % 55) / 16;
      if (ph < 1) {
        const col = L.S('#2a2832');
        for (let k = 0; k < 3; k++) {
          const bx = -10 + ph * 340 - k * 8, by = 30 + k * 3 + Math.sin(t * 2 + k);
          if (Math.floor(t * 6 + k) % 2) { px(ctx, bx - 1, by - 1, col); px(ctx, bx, by, col); px(ctx, bx + 1, by - 1, col); }
          else rect(ctx, bx - 1, by, 3, 1, col);
        }
      }
    }
  },
};

// ---------- campfire ----------
function drawFire(ctx, cx, base, width, power, t, hs = 1) {
  const n = 6;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), center = 1 - Math.abs(u - 0.5) * 2;
    const nz = 0.55 + 0.25 * Math.sin(t * 9 + i * 1.7) + 0.2 * Math.sin(t * 15.3 + i * 2.9);
    const h = Math.max(1, Math.round(power * (4 + center * 11) * nz * hs));
    const x = Math.round(cx - width / 2 + u * width);
    for (let k = 0; k < h; k++) {
      const f = k / h;
      const w = Math.max(1, Math.round((1 - f) * (1.5 + center * 2)));
      const wob = Math.round(Math.sin(t * 11 + i + k * 0.5) * f * 1.2);
      ctx.fillStyle = f < 0.2 && center > 0.5 && power > 0.5 ? '#ffcf6a' : f < 0.5 ? '#ff9a2e' : f < 0.8 ? '#f0601c' : '#b8381c';
      ctx.fillRect(x + wob - Math.floor(w / 2), base - k, w, 1);
    }
  }
  for (let i = 0; i < 9; i++) {
    if (Math.sin(t * 3 + i * 2.1) > 0.1) px(ctx, cx - width / 2 + ((i * 37) % width), base + 1 + (i % 2), i % 2 ? '#ff6a22' : '#ffb24a');
  }
  if (power > 0.5) {
    for (let i = 0; i < 3; i++) {
      const ph = (t * 0.7 + i * 0.33) % 1;
      px(ctx, cx + Math.sin(i * 3 + t * 2) * 4 + (i - 1) * 3, base - 10 * hs - ph * 24 * hs, ph < 0.6 ? '#ffb85a' : '#ff6a2a');
    }
  }
}

function fireGlow(ctx, cx, cy, L, t, power) {
  const a = (0.06 + L.glow * 0.28) * power * (0.9 + 0.1 * Math.sin(t * 13));
  const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, 55);
  g.addColorStop(0, `rgba(255,128,48,${a.toFixed(3)})`);
  g.addColorStop(1, 'rgba(255,100,30,0)');
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = g;
  ctx.fillRect(cx - 55, cy - 55, 110, 110);
  ctx.restore();
}

function smoke(ctx, L, cx, base, t, amount) {
  const c = hex2rgb(L.S('#c8c8cc'));
  for (let i = 0; i < 8; i++) {
    const ph = (t * 0.1 + i / 8) % 1;
    const a = (1 - ph) * 0.2 * amount;
    ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${a.toFixed(3)})`;
    const s = 1 + Math.round(ph * 3);
    ctx.fillRect(Math.round(cx + Math.sin(ph * 6 + i) * 4 + ph * 14), Math.round(base - ph * 50), s, s);
  }
}

// Rain-soaked fire: a few dull embers and thick, slow grey smoke.
function wetEmbers(ctx, cx, base, t) {
  for (let i = 0; i < 6; i++) if (Math.sin(t * 1.3 + i * 2.3) > 0.2) px(ctx, cx - 6 + ((i * 5) % 13), base - (i % 2), i % 3 ? '#8a2a14' : '#c0441c');
}
function wetSmoke(ctx, L, cx, base, t) {
  const c = hex2rgb(L.S('#b4b4b8'));
  for (let i = 0; i < 16; i++) {
    const ph = (t * 0.07 + i / 16) % 1;
    const a = Math.min(1, ph * 6) * (1 - ph) * 0.62;
    const s = 2 + Math.round(ph * 6);
    ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${a.toFixed(3)})`;
    ctx.fillRect(Math.round(cx - s / 2 + Math.sin(ph * 5 + i * 1.3) * (2 + ph * 6) + ph * 10), Math.round(base - ph * 70), s, Math.max(1, s - 1));
  }
}
// Water running off the tarp's front hem.
function tarpDrips(ctx, L, t) {
  const c = rgba(L.S('#cfdbe8'), 0.75);
  for (let k = 0; k < 7; k++) {
    const x = TARP.F0[0] + 5 + k * 11 + (k % 2) * 2, y0 = tarpFront(x) + 2, y1 = 166 - (k % 3);
    const ph = (t * (0.9 + (k % 3) * 0.15) + k * 0.37) % 1;
    ctx.fillStyle = c;
    if (ph < 0.25) ctx.fillRect(x, Math.round(y0), 1, 1 + Math.round(ph * 4));     // drop swelling on the hem
    else if (ph < 0.85) ctx.fillRect(x, Math.round(y0 + ((ph - 0.25) / 0.6) * (y1 - y0)), 1, 2);
    else { ctx.fillRect(x - 1, y1, 1, 1); ctx.fillRect(x + 1, y1, 1, 1); }        // splash
  }
}

function grate(ctx, L, x0, y0, x1, y1, skew) {
  const iron = L.S(P.iron), ironL = L.S(P.ironL);
  const w = x1 - x0;
  for (let y = y0; y <= y1; y++) {
    const off = Math.round(-skew * (y - y0) / (y1 - y0));
    for (let lx = 0; lx <= w; lx++) {
      const rim = y === y0 || lx < 2 || lx > w - 2;
      if (rim || lx % 4 < 2) px(ctx, x0 + lx + off, y, rim || lx % 4 === 0 ? ironL : iron);
    }
  }
  rect(ctx, x0 - skew, y1 + 1, w + 1, 2, iron);
  rect(ctx, x0 - skew, y1 + 1, w + 1, 1, ironL);
}

// Dark foreground plants that frame the bottom corners.
function frameFoliage(ctx, L, rnd, left = true, right = true) {
  const S = L.S;
  const dark = (hex) => mixHex(S(hex), '#0b0d14', 0.55);
  const spots = [];
  if (left) spots.push([0, 46]);
  if (right) spots.push([W - 46, W]);
  for (const [a, b] of spots) {
    for (let i = 0; i < 7; i++) fern(ctx, S, rnd, a + rnd() * (b - a), 178 + rnd() * 4, 7 + rnd() * 6, 0, 0.55);
    for (let i = 0; i < 14; i++) {
      const x = a + rnd() * (b - a), hh = 3 + Math.round(rnd() * 6);
      for (let j = 0; j < hh; j++) px(ctx, x + Math.round((rnd() - 0.5) * j * 0.4), H - 1 - j, dark(j > hh - 2 ? P.grass : P.grassD));
    }
  }
}

// ---------- weather overlays ----------
const WeatherFX = {
  drops: null, fogKey: '', fog: null,
  draw(ctx, L, t, water, shelter) {
    if (L.wx.rain) {
      if (!this.drops) {
        this.drops = [];
        for (let i = 0; i < 150; i++) this.drops.push({ x: Math.random() * (W + 40), y: Math.random() * H });
      }
      ctx.fillStyle = rgba(L.S('#d4dcea'), 0.5);
      for (const d of this.drops) {
        d.y += 7; d.x -= 1.5;
        if (d.y > H) { d.y = -4 - Math.random() * 20; d.x = Math.random() * (W + 40); }
        if (shelter && d.x >= shelter.x0 && d.x <= shelter.x1 && d.y + 3 > shelter.top(d.x) && d.y < shelter.y1) continue; // dry under the tarp
        ctx.fillRect(Math.round(d.x), Math.round(d.y), 1, 3);
      }
      if (water) {
        ctx.fillStyle = rgba(L.S('#dfe6f0'), 0.6);
        for (let i = 0; i < 14; i++) {
          const x = Math.random() * W, y = water[0] + Math.random() * (water[1] - water[0]);
          ctx.fillRect(x | 0, y | 0, 2, 1);
        }
      }
    }
    if (L.wx.fog) {
      if (this.fogKey !== L.key) {
        const f = makeLayer(640, H), r = rng(31);
        const col = rgba(rgb2hex(mixRGB(L.atmos, [255, 255, 255], 0.15)), 0.13);
        for (let i = 0; i < 90; i++) ellipseFill(f.x, r() * 640, 70 + r() * 70, 20 + r() * 40, 3 + r() * 6, col);
        this.fog = f.c; this.fogKey = L.key;
      }
      const off = Math.floor(t * 2) % 640;
      ctx.drawImage(this.fog, -off, 0);
      ctx.drawImage(this.fog, 640 - off, 0);
    }
  },
};

// Shared final pass: light shafts, weather, vignette, fireflies/birds.
function finishScene(ctx, layers, L, t, water) {
  if (layers.rays) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(layers.rays.c, 0, 0);
    ctx.restore();
  }
  WeatherFX.draw(ctx, L, t, water, layers.shelter);
  ctx.drawImage(layers.vig.c, 0, 0);
  AmbientFX.draw(ctx, L, t);
}

// ---------- CAMP (home + long break) ----------
const FIRE = { cx: 212, cy: 158, s: 0.78 }; // s scales the ring, grate and flames
const TENT = { x: 18, base: 175, w: 88, h: 44 };
const LOG = { x: 138, y: 154, len: 30 };
const CAMPER = { x: 146, y: 135 }; // sitting on the log, hip at y 154

const CampScene = {
  id: 'camp',
  water: [104, 140],
  build(L) {
    setRim(L);
    const S = L.S, HZ = 100;
    const base = makeLayer(), back = makeLayer(), front = makeLayer();
    drawSky(base.x, L, HZ + 1);
    drawCelestial(base.x, L);
    drawClouds(base.x, L, 4, 60, 5);
    // distance: two ridges, a mixed far shore, a nearer point on the right
    ridge(base.x, L, 3, HZ, 70, 86, 0.9);
    mistBand(base.x, L, 74, HZ - 74, 0.3);
    ridge(base.x, L, 8, HZ, 84, 93, 0.82, P2.hillD);
    mistBand(base.x, L, 86, HZ - 86, 0.25);
    mixedForest(base.x, L, rng(9), 0, 330, HZ + 1, 5, 12, 0.74);
    snag(base.x, S, rng(10), { x: 252, base: HZ, h: 24, lean: -0.12, tw: 1, depth: 0.66, branches: 4 });
    mistBand(base.x, L, HZ - 8, 9, 0.3);
    mixedForest(base.x, L, rng(19), 172, 330, HZ + 2, 9, 22, 0.56, 40);
    mistBand(base.x, L, HZ - 5, 7, 0.22);
    drawWater(base.x, L, HZ + 2);
    // island with the leaning pine (photo 1) and a dead snag
    const isl = makeLayer(), ri = rng(42), wl = HZ + 2;
    for (let x = -2; x < 176; x++) {
      const hh = x > 150 ? Math.max(0, Math.round(3 - (x - 150) / 9)) : 2 + Math.round(ri());
      rect(isl.x, x, wl - hh, 1, hh + 1, S(ri() < 0.3 ? P.graniteL : P.graniteD, 0.35));
    }
    for (const [x, h] of [[12, 64], [38, 72], [68, 58], [96, 68], [122, 54]])
      pineTree(isl.x, S, ri, { x, base: wl - 1, h, tw: 2, depth: 0.45, spread: 1.1, low: 0.55 });
    snag(isl.x, S, ri, { x: 82, base: wl - 2, h: 60, lean: 0.1, tw: 2, depth: 0.4, branches: 7 });
    for (let x = -4; x < 150; x += 2 + Math.floor(ri() * 4)) {
      const edge = x > 118 ? (150 - x) / 32 : 1;
      if (ri() < 0.7) spruceTree(isl.x, S, ri, { x, base: wl - 1, h: (22 + ri() * 22) * (0.45 + 0.55 * edge), w: 4 + ri() * 3, depth: 0.38, phase: Math.floor(ri() * 4) });
      else clump(isl.x, ri, x, wl - 12 * edge - 4, 5, 4, S(P.leafD, 0.38), S(P.bush, 0.38), S(P.leaf, 0.38));
    }
    pineTree(isl.x, S, ri, { x: 150, base: wl - 2, h: 38, tw: 2, lean: 0.7, depth: 0.38, clumps: 5, low: 0.55, spread: 0.9 });
    reeds(isl.x, S, ri, 0, 160, () => wl - 1, 0.35, 4);
    reflect(base.x, isl.c, wl, L);
    base.x.drawImage(isl.c, 0, 0);
    mistBand(base.x, L, wl - 16, 17, 0.28);
    mistBand(base.x, L, HZ + 8, 26, 0.1 + (L.glow > 0.4 ? 0.1 : 0));

    // ---- back: grassy, wooded campsite ----
    const b = back.x, r = rng(1234);
    const topAt = grassGround(b, S, r, [[0, 129], [30, 131], [70, 134], [110, 137], [150, 138], [190, 139], [240, 140], [280, 138], [320, 135]]);
    reeds(b, S, r, 74, 258, (x) => topAt(x) + 1, 0.5, 9);
    reeds(b, S, r, 258, 300, (x) => topAt(x) + 1, 0.18, 4); // low sedge where the canoe is tied
    reeds(b, S, r, 300, 320, (x) => topAt(x) + 1, 0.5, 9);
    spruceTree(b, S, r, { x: 6, base: 142, h: 64, w: 11, phase: 2 });
    spruceTree(b, S, r, { x: 30, base: 137, h: 112, w: 20, phase: 1 });
    spruceTree(b, S, r, { x: 54, base: 138, h: 94, w: 17, phase: 0 });
    birchTree(b, S, r, { x: 76, base: 138, h: 92, lean: 0.05, clumps: 9 });
    spruceTree(b, S, r, { x: 88, base: 139, h: 32, w: 6, phase: 3 });
    snag(b, S, r, { x: 186, base: 141, h: 84, lean: 0.12, tw: 3, branches: 9 });
    for (const x of [96, 118, 136, 172, 244, 288]) bush(b, S, r, x, topAt(x) + 3, 16 + r() * 10, 7 + r() * 3);
    pineTree(b, S, r, { x: 104, base: 140, h: 32, tw: 1, spread: 0.8, low: 0.3, clumps: 5 });
    pineTree(b, S, r, { x: 232, base: 143, h: 116, tw: 2, spread: 1.4, low: 0.5, clumps: 10, fluff: 2, lean: 0.06 });
    spruceTree(b, S, r, { x: 250, base: 143, h: 44, w: 8, phase: 0 });
    pineTree(b, S, r, { x: 268, base: 148, h: 146, tw: 4, spread: 1.8, low: 0.42, clumps: 13, fluff: 2.2 });
    spruceTree(b, S, r, { x: 290, base: 148, h: 72, w: 14, phase: 2 });
    pineTree(b, S, r, { x: 308, base: 145, h: 140, tw: 3, spread: 1.6, low: 0.4, clumps: 12, fluff: 2.1 });
    redPineTrunk(b, L, rng(55), { x: 118, w: 9, base: 151, dark: 0.12, limbs: [[14, 1, 26], [30, -1, 18], [52, 1, 12]] });
    // worn earth around the fire, and a footpath from the tent to the log
    dirtPatch(b, S, r, FIRE.cx - 7, FIRE.cy + 3, 30, 8);
    for (let k = 0; k < 40; k++) {
      const x = 98 + k * 1.1, y = 167 - k * 0.3 + Math.sin(k * 0.25) * 1.5;
      for (let q = 0; q < 6; q++) if (r() < 0.6) px(b, x + (q % 3), y + (q > 2 ? 1 : 0), S(r() < 0.5 ? P.dirtD : P.dirt));
    }
    const clear = (x, y) => (Math.abs(x - FIRE.cx) < 52 && y > 146) || (x > 8 && x < 110 && y < 178) || (y > 154 && y < 172 && x > 96 && x < 150) || (x > 136 && x < 172 && y > 140);
    for (let i = 0; i < 30; i++) { const x = r() * W, y = topAt(x) + 8 + r() * (H - topAt(x) - 8); if (!clear(x, y)) fern(b, S, r, x, y, 5 + r() * 4); }
    for (let i = 0; i < 34; i++) { const x = r() * W, y = topAt(x) + 5 + r() * (H - topAt(x) - 5); if (!clear(x, y)) flowers(b, S, r, x, y, 2 + Math.floor(r() * 3)); }
    for (let i = 0; i < 34; i++) { const x = r() * W, y = topAt(x) + 3 + r() * (H - topAt(x) - 3); if (!clear(x, y)) tuft(b, S, r, x, y, 3 + Math.floor(r() * 3), 4); }
    const wet = !!L.wx.rain;
    if (wet) drawTarp(b, S); // rain: A-frame tarp on a ridgeline from the red pine to the snag
    drawTent(b, S, TENT.x, TENT.base, TENT.w, TENT.h);
    logSeat(b, S, LOG.x, LOG.y, LOG.len, { tilt: 0.04, face: 'right', stub: true });
    logSeat(b, S, FIRE.cx - 22, 170, 38, { tilt: -0.05, face: 'left', d: 7 });
    woodPile(b, S, rng(61), 236, 168);
    // fire ring (back half) + fire bed
    const rf = rng(77), stones = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      stones.push({ x: FIRE.cx + Math.cos(a) * 21 * FIRE.s, y: FIRE.cy + Math.sin(a) * 7.5 * FIRE.s, w: (6 + rf() * 4) * FIRE.s, h: (4 + rf() * 3) * FIRE.s, soot: -Math.cos(a) });
    }
    for (let i = 0; i < 7; i++) {
      const a = Math.PI + (i / 6) * Math.PI;
      stones.push({ x: FIRE.cx + Math.cos(a) * 26 * FIRE.s, y: FIRE.cy - 2 + Math.sin(a) * 10 * FIRE.s, w: (7 + rf() * 4) * FIRE.s, h: (5 + rf() * 3) * FIRE.s, soot: 0 });
    }
    stones.sort((p, q) => p.y - q.y);
    ellipseFill(b, FIRE.cx, FIRE.cy + 2, 12, 3, S(P.ash), rf, 2);
    ellipseFill(b, FIRE.cx, FIRE.cy + 2, 8, 2, S('#3a3230'), rf, 2);
    line(b, FIRE.cx - 7, FIRE.cy + 3, FIRE.cx + 4, FIRE.cy, S('#3a2414'), 2);
    line(b, FIRE.cx - 2, FIRE.cy, FIRE.cx + 8, FIRE.cy + 3, S('#2e1c10'), 2);
    for (const s of stones) if (s.y < FIRE.cy) stone(b, S, rf, s.x, s.y, s.w, s.h, 0, s.soot);
    // ---- front: grate, front stones, framing plants ----
    grate(front.x, L, FIRE.cx - 12, FIRE.cy - 6, FIRE.cx + 12, FIRE.cy - 2, 2);
    for (const s of stones) if (s.y >= FIRE.cy) stone(front.x, S, rf, s.x, s.y, s.w, s.h, 0, 0);
    redPineTrunk(front.x, L, rng(56), { x: -6, w: 16, base: 184, dark: 0.35, limbs: [[62, 1, 22]] });
    redPineTrunk(front.x, L, rng(57), { x: 304, w: 12, base: 182, dark: 0.3, limbs: [[8, -1, 34], [26, -1, 20]] });
    foregroundPlants(front.x, L, rng(88), 262, 326, { leaves: 18, cattails: 4, rise: 14 });
    foregroundPlants(front.x, L, rng(87), -6, 10, { leaves: 5, cattails: 1, rise: 8 });
    const shelter = wet ? { x0: TARP.F0[0], x1: TARP.F1[0], top: (x) => tarpFront(x) - 18, y1: 168 } : null;
    return Object.assign({ base, back, front, shelter }, buildOverlays(L));
  },
  // Green canoe tied up at the right shore, mostly behind the spruce and big trunk; bobs gently.
  drawCanoe(ctx, L, t) {
    const x = 258, top = 129, len = 48;
    const bob = Math.round(Math.sin(t * 1.4) * 0.7 + Math.sin(t * 0.53) * 0.4);
    drawCanoePal(ctx, L.S, x, top + bob, len, CANOE_GREEN);
    const hi = rgba(rgb2hex(mixRGB(L.waterTop, [255, 255, 255], 0.45)), 0.5 + 0.3 * Math.sin(t * 2.1));
    for (let i = 2; i < len - 2; i += 3 + (i % 2)) if ((i + Math.floor(t * 2)) % 4) px(ctx, x + i, top + 6 + bob, hi);  // lapping at the waterline
    line(ctx, x + 1, top - 2 + bob, x - 6, top + 6, rgba(L.S('#c9c0a8'), 0.8));             // bow line to shore
  },
  draw(ctx, layers, L, t, mode) {
    const sleep = mode === 'sleep';
    ctx.drawImage(layers.base.c, 0, 0);
    waterFX(ctx, L, t, this.water[0], this.water[1]);
    this.drawCanoe(ctx, L, t);
    ctx.drawImage(layers.back.c, 0, 0);
    const wet = !!L.wx.rain;
    const power = wet ? 0.12 : sleep ? 0.4 : 1;
    if (wet) wetEmbers(ctx, FIRE.cx, FIRE.cy + 2, t);
    else drawFire(ctx, FIRE.cx, FIRE.cy + 2, 13, power, t, FIRE.s);
    if (wet) {
      // rainy day: cooking on the canister stove under the tarp; the fire is out and smoking
      const S = L.S, stoveX = 165, stoveBase = 162;
      if (!sleep) {
        drawPerson(ctx, S, CAMPER.x, CAMPER.y, {
          feet: { near: [16, 27], far: [13, 27] },
          hands: { near: [18, 13], far: [12, 16] },
          rain: 'down', // dry under the tarp: hood down, hat on
        });
      }
      drawStove(ctx, S, stoveX, stoveBase, !sleep, t);
      if (!sleep) {
        const hx = CAMPER.x + 18, hy = CAMPER.y + 13;
        line(ctx, hx + 1, hy + 1, hx + 3, hy + 3, S('#7a5530'));          // spoon into the pot
        rect(ctx, hx, hy, 2, 2, S(P.skin));
        for (let i = 0; i < 4; i++) {                                       // steam from the pot
          const ph = (t * 0.45 + i / 4) % 1;
          px(ctx, stoveX + 3 + Math.round(Math.sin(t * 1.7 + i * 2) * 1.5 + ph * 3), stoveBase - 15 - ph * 22, `rgba(235,238,240,${((1 - ph) * 0.55).toFixed(2)})`);
        }
      }
    } else if (!sleep) {
      const S = L.S, steamT = t % 3;
      drawPerson(ctx, S, CAMPER.x, CAMPER.y, {
        feet: { near: [16, 27], far: [13, 27] },
        hands: { near: [13, 14], far: [11, 16] },
        front: (c, x, y) => {
          rect(c, x + 14, y + 12, 2, 3, S('#3e6e8e'));
          px(c, x + 14, y + 12, S('#9cc0d8'));
          if (steamT < 2) px(c, x + 15 + Math.round(Math.sin(t * 2)), y + 10 - Math.floor(steamT * 2), 'rgba(235,235,235,0.5)');
        },
      });
    }
    ctx.drawImage(layers.front.c, 0, 0);
    if (wet) { wetSmoke(ctx, L, FIRE.cx, FIRE.cy - 2, t); tarpDrips(ctx, L, t); }
    else smoke(ctx, L, FIRE.cx, FIRE.cy - 10, t, sleep ? 0.6 : 1);
    fireGlow(ctx, FIRE.cx, FIRE.cy - 3, L, t, power * 0.85);
    if (sleep) {
      for (let i = 0; i < 3; i++) {
        const ph = (t * 0.25 + i / 3) % 1;
        const a = ph < 0.8 ? 0.85 : (1 - ph) * 4.25;
        drawText(ctx, 'Z', TENT.x + TENT.w / 2 + 4 + ph * 8 + Math.sin(ph * 6) * 2, TENT.base - TENT.h * 0.6 - ph * 22, `rgba(235,232,220,${a.toFixed(2)})`, { shadow: null });
      }
    }
    finishScene(ctx, layers, L, t, this.water);
  },
};

// ---------- SHORE FISHING (photo 2) ----------
const ANGLER = { x: 154, y: 125 };          // sprite top-left; seated: hip at y+19, feet on the rock at y+27
const ROD_BUTT = [12, 17], ROD_LEN = 44;
const DEG = Math.PI / 180;

// Shared casting behaviour for the fishing scenes. A scene provides st, angler {x,y} and castTo(st).
const Caster = {
  rodGeom(ang) {
    const c = Math.cos(ang * DEG), s = Math.sin(ang * DEG);
    const [bx, by] = ROD_BUTT;
    return { x0: bx, y0: by, x1: bx + ROD_LEN * c, y1: by + ROD_LEN * s, hx: bx + 9 * c, hy: by + 9 * s };
  },
  tip(ang) { const g = this.rodGeom(ang); return [this.angler.x + g.x1, this.angler.y + g.y1]; },
  ripple(x, y) { this.st.ripples.push({ x, y, age: 0 }); },
  update(dt, active) {
    const s = this.st;
    s.mt += dt;
    s.ripples = s.ripples.filter((r) => (r.age += dt) < 1.6);
    const go = (m) => { s.mode = m; s.mt = 0; };
    if (!active) { s.mode = 'idle'; s.ang += (-70 - s.ang) * Math.min(1, dt * 4); return; }
    switch (s.mode) {
      case 'idle': go('windup'); break;
      case 'windup': s.ang += (-120 - s.ang) * Math.min(1, dt * 8); if (s.mt > 0.6) go('cast'); break;
      case 'cast':
        s.ang += (-25 - s.ang) * Math.min(1, dt * 14);
        if (s.mt > 0.2) { [s.sx, s.sy] = this.tip(s.ang); this.castTo(s); go('flight'); }
        break;
      case 'flight': {
        s.ang += (-32 - s.ang) * Math.min(1, dt * 6);
        const k = Math.min(1, s.mt / 0.9);
        s.bx = s.sx + (s.tx - s.sx) * k;
        s.by = s.sy + (s.ty - s.sy) * k - Math.sin(Math.PI * k) * 22;
        if (k >= 1) { s.bx = s.tx; s.by = s.ty; this.ripple(s.bx, s.by); go('wait'); s.nextNibble = 30 + Math.random() * 70; s.nextRecast = 180 + Math.random() * 180; }
        break;
      }
      case 'wait':
        s.ang = -35 + Math.sin(s.mt * 0.8) * 1.5;
        s.dip = 0;
        s.nextNibble -= dt; s.nextRecast -= dt;
        if (s.nextRecast <= 0) go('reel');
        else if (s.nextNibble <= 0) { go('nibble'); s.nextNibble = 40 + Math.random() * 90; }
        break;
      case 'nibble': {
        const p = s.mt;
        s.dip = (p > 0.2 && p < 0.45) || (p > 0.8 && p < 1.0) || (p > 1.3 && p < 1.7) ? 2 : 0;
        s.ang = s.dip ? -41 : -35;
        if (s.dip && Math.random() < 0.3) this.ripple(s.bx, s.by);
        if (p > 2.2) { s.dip = 0; go('wait'); }
        break;
      }
      case 'reel': {
        s.ang += (-50 - s.ang) * Math.min(1, dt * 3);
        const [tx] = this.tip(s.ang);
        s.bx += (tx + 6 - s.bx) * Math.min(1, dt * 0.9);
        if (s.mt > 3.2) go('windup');
        break;
      }
    }
  },
};
const newCastState = (bx, by) => ({ mode: 'idle', mt: 0, ang: -70, bx, by, dip: 0, tx: bx, ty: by, ripples: [], nextNibble: 40, nextRecast: 240, sx: 0, sy: 0 });

function castRipples(ctx, L, s) {
  for (const r of s.ripples) {
    const rad = 1 + r.age * 5;
    const col = rgba(rgb2hex(mixRGB(L.waterTop, [255, 255, 255], 0.5)), (1 - r.age / 1.6) * 0.8);
    for (let a = 0; a < 12; a++) px(ctx, r.x + Math.cos(a * 0.52) * rad, r.y + 1 + Math.sin(a * 0.52) * rad * 0.3, col);
  }
}
// Draws the line from the rod tip; returns what bobber() and the angler's pose need.
function castLine(ctx, L, sc, t) {
  const s = sc.st, g = sc.rodGeom(s.ang), A = sc.angler;
  const tx = A.x + g.x1, ty = A.y + g.y1;
  const lineCol = rgba(L.S(P.line), 0.55);
  const out = s.mode === 'wait' || s.mode === 'nibble' || s.mode === 'reel' || s.mode === 'flight';
  if (out) {
    const bx = s.bx + 1, by = s.by - 2 + s.dip;
    const sag = s.mode === 'wait' ? 6 : s.mode === 'flight' ? 0 : 2;
    const mx = (tx + bx) / 2, my = (ty + by) / 2 + sag;
    ctx.fillStyle = lineCol;
    for (let i = 0; i <= 50; i++) {
      const k = i / 50;
      ctx.fillRect(Math.round((1 - k) * (1 - k) * tx + 2 * (1 - k) * k * mx + k * k * bx), Math.round((1 - k) * (1 - k) * ty + 2 * (1 - k) * k * my + k * k * by), 1, 1);
    }
  } else line(ctx, tx, ty, tx, ty + 5, lineCol);
  const bobX = out ? s.bx : tx - 1;
  const bobY = out ? s.by + s.dip + (s.mode === 'wait' ? Math.round(Math.sin(t * 2.2) * 0.6) : 0) : ty + 6;
  return { g, bobX, bobY, dip: s.dip };
}
function bobber(ctx, L, b) {
  const S = L.S;
  if (b.dip < 2) rect(ctx, b.bobX, b.bobY - 2, 2, 1, S(P.bobR));
  rect(ctx, b.bobX, b.bobY - 1 + (b.dip ? 1 : 0), 2, 1, b.dip ? S(P.bobR) : S(P.bobW));
}
const FishScene = {
  id: 'fish',
  water: [101, 150],
  st: newCastState(262, 124),
  build(L) {
    setRim(L);
    const S = L.S, HZ = 99;
    const base = makeLayer(), back = makeLayer(), front = makeLayer();
    drawSky(base.x, L, HZ + 1);
    drawCelestial(base.x, L);
    drawClouds(base.x, L, 4, 60, 11);
    ridge(base.x, L, 12, HZ, 72, 88, 0.9);
    mistBand(base.x, L, 76, HZ - 76, 0.3);
    ridge(base.x, L, 13, HZ, 85, 94, 0.82, P2.hillD);
    mistBand(base.x, L, 88, HZ - 88, 0.22);
    mixedForest(base.x, L, rng(21), 0, 330, HZ + 1, 4, 11, 0.74);
    mistBand(base.x, L, HZ - 8, 9, 0.3);
    const pt = makeLayer(), rp = rng(4);
    mixedForest(pt.x, L, rp, 206, 330, HZ + 1, 8, 24, 0.58, 60);
    snag(pt.x, S, rp, { x: 276, base: HZ, h: 34, lean: -0.15, tw: 2, depth: 0.55, branches: 5 });
    drawWater(base.x, L, HZ, 8);
    reflect(base.x, pt.c, HZ + 2, L, 0.45);
    base.x.drawImage(pt.c, 0, 0);
    mistBand(base.x, L, HZ - 8, 10, 0.3);
    mistBand(base.x, L, HZ + 6, 26, 0.1 + (L.glow > 0.4 ? 0.1 : 0));

    const b = back.x, r = rng(808);
    const g0 = S(P.grassD), g1 = S(P.grass), g2 = S(P.grassL);
    const bank = (x0, x1, topFn) => {
      for (let x = x0; x < x1; x++) {
        const top = Math.round(topFn(x));
        rect(b, x, top, 1, H - top, g1);
        for (let y = top + 1; y < H; y++) { const q = r(); if (q < 0.3) px(b, x, y, g0); else if (q > 0.88) px(b, x, y, g2); }
        px(b, x, top, g2);
        px(b, x, top - 1, S(P.graniteD));
      }
    };
    const leftTop = (x) => 133 + x * 0.11 + Math.sin(x * 0.3) * 0.8 + (x > 96 ? (x - 96) * (x - 96) * 0.02 : 0);
    const rightTop = (x) => 150 - (x - 214) * 0.12 + Math.sin(x * 0.4) * 0.7 + (x < 240 ? (240 - x) * (240 - x) * 0.02 : 0);
    bank(0, 140, leftTop);
    bank(214, W, rightTop);
    for (let i = 0; i < 160; i++) { const x = r() * 130; px(b, x, 136 + x * 0.11 + r() * 22, S(r() < 0.5 ? P.needles : P.moss)); }
    for (const o of [
      { x: 14, base: 160, h: 150, tw: 4, low: 0.42, clumps: 13, spread: 1.7, fluff: 2.2 },
      { x: 300, base: 168, h: 156, tw: 4, low: 0.45, clumps: 13, spread: 1.8, fluff: 2.2, lean: -0.05 },
    ]) pineTree(b, S, r, o);
    snag(b, S, r, { x: 284, base: 150, h: 80, lean: 0.16, tw: 3, branches: 9 });
    spruceTree(b, S, r, { x: 40, base: 140, h: 62, w: 11, phase: 1 });
    spruceTree(b, S, r, { x: 62, base: 141, h: 44, w: 8, phase: 3 });
    birchTree(b, S, r, { x: 316, base: 146, h: 54, lean: -0.04, clumps: 5 });
    for (const [x, y] of [[20, 138], [80, 143], [258, 146], [302, 142]]) bush(b, S, r, x, y, 16 + r() * 8, 7 + r() * 3);
    reeds(b, S, r, 88, 140, (x) => Math.min(leftTop(x), 150), 0.6, 10);
    reeds(b, S, r, 214, 250, (x) => Math.min(rightTop(x), 152), 0.6, 9);
    drawCanoe(b, S, 12, 147, 82);
    for (let i = 0; i < 10; i++) fern(b, S, r, 4 + r() * 110, 143 + r() * 12, 5 + r() * 3);
    for (let i = 0; i < 8; i++) flowers(b, S, r, 6 + r() * 110, 141 + r() * 14, 2);
    // fallen log on the right shore
    line(b, 236, 150, 320, 138, S(P.trunkD), 3);
    line(b, 236, 149, 320, 137, S(P.trunk), 2);
    line(b, 236, 149, 320, 137, S(P.trunkL), 1);
    for (let i = 0; i < 8; i++) { const x = 246 + r() * 74; tuft(b, S, r, x, rightTop(x), 3, 3); }
    const topAt = graniteGround(b, S, r, [[0, 162], [60, 160], [110, 157], [150, 152], [195, 151], [220, 154], [250, 162], [290, 170], [320, 174]], { lichen: 120 });
    for (let i = 0; i < 12; i++) { const x = r() * W; ellipseFill(b, x, topAt(x) + 4 + r() * 12, 3 + r() * 5, 1 + r(), S(P.moss), r, 1.5); }
    for (let i = 0; i < 18; i++) { const x = r() * 120; tuft(b, S, r, x, 152 + r() * 6, 3, 3); }
    foregroundPlants(front.x, L, rng(89), -6, 44, { leaves: 16, cattails: 3, rise: 14 });
    foregroundPlants(front.x, L, rng(90), 282, 326, { leaves: 14, cattails: 3, rise: 12 });
    return Object.assign({ base, back, front }, buildOverlays(L));
  },
  angler: ANGLER,
  castTo(s) { s.tx = 222 + Math.random() * 34; s.ty = 112 + Math.random() * 10; },
  ...Caster,
  draw(ctx, layers, L, t) {
    const S = L.S;
    ctx.drawImage(layers.base.c, 0, 0);
    waterFX(ctx, L, t, this.water[0], this.water[1]);
    castRipples(ctx, L, this.st);
    ctx.drawImage(layers.back.c, 0, 0);
    const cl = castLine(ctx, L, this, t);
    drawPerson(ctx, S, ANGLER.x, ANGLER.y, {
      feet: { near: [19, 27], far: [15, 27] },
      hands: { near: [cl.g.hx - 1, cl.g.hy - 1], far: [ROD_BUTT[0] - 1, ROD_BUTT[1] - 1] },
      behind: (c, x, y) => campChair(c, S, x, y),
      rain: L.wx.rain ? 'up' : null,
      rod: cl.g,
    });
    bobber(ctx, L, cl);
    ctx.drawImage(layers.front.c, 0, 0);
    finishScene(ctx, layers, L, t, this.water);
  },
};
// ---------- TRAIL (short break: walking back to camp) ----------
const HIKER = { x: 146, y: 120 }; // feet on the path at y 155

const TrailScene = {
  id: 'trail',
  water: [100, 128],
  scroll: 0,
  build(L) {
    setRim(L);
    const S = L.S, HZ = 98, TW = 640;
    const base = makeLayer(), mid = makeLayer(TW, H), near = makeLayer(TW, H), front = makeLayer();
    drawSky(base.x, L, HZ + 1);
    drawCelestial(base.x, L);
    drawClouds(base.x, L, 4, 56, 23);
    ridge(base.x, L, 31, HZ, 68, 86, 0.9);
    mistBand(base.x, L, 72, HZ - 72, 0.3);
    mixedForest(base.x, L, rng(5), 0, 330, HZ + 1, 5, 12, 0.74);
    mistBand(base.x, L, HZ - 8, 9, 0.32);
    drawWater(base.x, L, HZ, 13);
    mistBand(base.x, L, 104, 28, 0.25);
    // mid: forest floor + dense trees, tileable over 640px
    const m = mid.x, r = rng(606);
    for (let x = 0; x < TW; x++) {
      const top = Math.round(128 + Math.sin(x * 0.05) * 2 + Math.sin(x * 0.13) * 1);
      rect(m, x, top, 1, H - top, S(P.grassD));
      if (r() < 0.35) px(m, x, top, S(P.grass));
      if (r() < 0.2) px(m, x, top + 1 + r() * 10, S(P.moss));
    }
    const trees = [];
    for (let x = 0; x < TW; x += 12 + Math.floor(r() * 20)) trees.push({ x, kind: r() < 0.4 ? 'pine' : r() < 0.7 ? 'spruce' : r() < 0.85 ? 'birch' : 'snag', s: Math.floor(r() * 1e6) });
    for (const tr of trees) for (const off of [0, -TW, TW]) {
      const rr = rng(tr.s), x = tr.x + off;
      if (tr.kind === 'pine') pineTree(m, S, rr, { x, base: 132, h: 90 + rr() * 40, tw: 2 + Math.floor(rr() * 2), low: 0.5, spread: 1.5, clumps: 11, fluff: 2, depth: 0.12 });
      else if (tr.kind === 'birch') birchTree(m, S, rr, { x, base: 132, h: 50 + rr() * 20, depth: 0.12, lean: (rr() - 0.5) * 0.1 });
      else if (tr.kind === 'snag') snag(m, S, rr, { x, base: 132, h: 60 + rr() * 30, lean: (rr() - 0.5) * 0.3, tw: 2, depth: 0.12 });
      else spruceTree(m, S, rr, { x, base: 132, h: 34 + rr() * 34, w: 6 + rr() * 4, depth: 0.18, phase: 1 });
    }
    for (let i = 0; i < 32; i++) {
      const x = r() * TW, s = Math.floor(r() * 1e6);
      for (const off of [0, -TW, TW]) { const rr = rng(s); bush(m, S, rr, x + off, 131, 10 + rr() * 12, 5 + rr() * 4, 0.1); }
    }
    for (let i = 0; i < 70; i++) {
      const x = r() * TW, y = 134 + r() * 11, c = r(), s = Math.floor(r() * 1e6);
      for (const off of [0, -TW, TW]) {
        const rr = rng(s);
        if (c < 0.45) fern(m, S, rr, x + off, y, 5 + rr() * 4);
        else if (c < 0.7) bush(m, S, rr, x + off, y, 10 + rr() * 8, 5 + rr() * 3, 0.05);
        else if (c < 0.85) tuft(m, S, rr, x + off, y, 3, 4);
        else flowers(m, S, rr, x + off, y, 2);
      }
    }
    mistBand(m, L, 112, 22, 0.18);
    // near: the path and undergrowth
    const n = near.x;
    for (let x = 0; x < TW; x++) {
      const top = Math.round(145 + Math.sin(x * 0.04) * 1.5);
      rect(n, x, top, 1, 16, S(P.dirt));
      px(n, x, top, S(P.grass));
      rect(n, x, top + 15, 1, H - top - 15, S(P.grass));
    }
    for (let i = 0; i < 900; i++) px(n, r() * TW, 146 + r() * 14, S(r() < 0.5 ? P.needles : P.dirtD));
    for (let i = 0; i < 1200; i++) px(n, r() * TW, 161 + r() * 19, S(r() < 0.5 ? P.grassD : P.grassL));
    for (let i = 0; i < 14; i++) {
      const x = r() * TW, y = 147 + r() * 10, dx = 8 + r() * 10, dy = (r() - 0.5) * 4;
      for (const off of [0, -TW, TW]) line(n, x + off, y, x + off + dx, y + dy, S(P.trunkD));
    }
    for (let i = 0; i < 56; i++) {
      const x = r() * TW, y = 165 + r() * 15, c = r(), s = Math.floor(r() * 1e6);
      for (const off of [0, -TW, TW]) {
        const rr = rng(s);
        if (c < 0.2) stone(n, S, rr, x + off, y, 10 + rr() * 6, 5 + rr() * 3);
        else if (c < 0.6) fern(n, S, rr, x + off, y, 6 + rr() * 4);
        else if (c < 0.8) bush(n, S, rr, x + off, y, 12 + rr() * 8, 6 + rr() * 2);
        else flowers(n, S, rr, x + off, y, 3);
      }
    }
    for (let i = 0; i < 30; i++) { const x = r() * TW, s = Math.floor(r() * 1e6); for (const off of [0, -TW, TW]) tuft(n, S, rng(s), x + off, 146, 3, 3); }
    foregroundPlants(front.x, L, rng(91), -6, 36, { leaves: 12, cattails: 2, rise: 10 });
    foregroundPlants(front.x, L, rng(92), 290, 326, { leaves: 12, cattails: 2, rise: 10 });
    return Object.assign({ base, mid, near, front }, buildOverlays(L));
  },
  draw(ctx, layers, L, t, game, dt) {
    const S = L.S;
    this.scroll += dt * WALK_SPEED;
    ctx.drawImage(layers.base.c, 0, 0);
    waterFX(ctx, L, t, this.water[0], this.water[1]);
    const mo = Math.floor(this.scroll * 0.45) % 640, no = Math.floor(this.scroll) % 640;
    ctx.drawImage(layers.mid.c, -mo, 0); ctx.drawImage(layers.mid.c, 640 - mo, 0);
    ctx.drawImage(layers.near.c, -no, 0); ctx.drawImage(layers.near.c, 640 - no, 0);
    const phase = (t / WALK_CYCLE_SEC) % 1;
    const w = walkPose(phase);
    const swing = Math.sin(phase * Math.PI * 2) * 2.5;
    const near = [9 + swing, 20];
    const fish = game.catch;
    drawPerson(ctx, S, HIKER.x, HIKER.y, {
      bob: w.bob, feet: w.feet,
      rain: L.wx.rain ? 'up' : null,
      hands: { near, far: [10, 11] },
      behind: (c, x, y) => line(c, x + 11, y + 12, x - 18, y - 12, S(P.rod)),
      front: fish ? (c, x, y) => drawFish(c, S, fish, x + Math.round(near[0]) - 1, y + near[1] + 2) : null,
    });
    ctx.drawImage(layers.front.c, 0, 0);
    finishScene(ctx, layers, L, t, this.water);
  },
};

// ---------- CANOE FISHING (out on the lake; break = paddling back to camp) ----------
const CANOE_SC = { x: 62, top: 152, len: 98 };   // gunwale height at midships; waterline is top + 7
const POINT_WL = 114, ISLE_WL = 101, CAMP_FIRE = [252, 108];

const CanoeScene = {
  id: 'canoe',
  water: [93, 180],
  st: newCastState(196, 130),
  angler: { x: 51, y: 129 },
  castTo(s) { s.tx = 172 + Math.random() * 40; s.ty = 125 + Math.random() * 11; },
  ...Caster,
  loons: null,
  build(L) {
    setRim(L);
    const S = L.S, HZ = 92;
    const base = makeLayer(), front = makeLayer();
    const wet = !!L.wx.rain;
    drawSky(base.x, L, HZ + 1);
    drawCelestial(base.x, L);
    drawClouds(base.x, L, 4, 58, 37);
    ridge(base.x, L, 41, HZ, 62, 82, 0.9);
    mistBand(base.x, L, 68, HZ - 68, 0.3);
    ridge(base.x, L, 43, HZ, 78, 88, 0.82, P2.hillD);
    mistBand(base.x, L, 82, HZ - 82, 0.25);
    mixedForest(base.x, L, rng(44), 0, 330, HZ + 1, 4, 11, 0.74);
    mistBand(base.x, L, HZ - 8, 9, 0.3);
    drawWater(base.x, L, HZ + 1, 17);

    // left: a small rocky island
    const isl = makeLayer(), ri = rng(45), dI = 0.46, SI = (h) => S(h, dI);
    for (let x = -4; x < 108; x++) {
      const hh = x > 90 ? Math.max(0, Math.round(3 - (x - 90) / 6)) : 2 + Math.round(ri());
      rect(isl.x, x, ISLE_WL - hh, 1, hh + 1, SI(ri() < 0.3 ? P.graniteL : P.graniteD));
    }
    mixedForest(isl.x, L, ri, -4, 96, ISLE_WL - 1, 10, 26, dI, 20);
    pineTree(isl.x, S, ri, { x: 22, base: ISLE_WL - 2, h: 62, tw: 2, depth: dI, spread: 1.1, low: 0.55, clumps: 8, fluff: 1.8 });
    snag(isl.x, S, ri, { x: 50, base: ISLE_WL - 2, h: 42, lean: -0.1, tw: 1, depth: dI, branches: 5 });
    pineTree(isl.x, S, ri, { x: 72, base: ISLE_WL - 2, h: 50, tw: 2, depth: dI, spread: 1.0, low: 0.5, clumps: 7, lean: 0.25, fluff: 1.8 });
    reeds(isl.x, S, ri, 0, 100, () => ISLE_WL - 1, 0.25, 3);
    reflect(base.x, isl.c, ISLE_WL + 1, L);
    base.x.drawImage(isl.c, 0, 0);
    mistBand(base.x, L, ISLE_WL - 12, 13, 0.22);

    // right: the point with our campsite on it
    const pt = makeLayer(), rp = rng(46), dP = 0.26, SP = (h) => S(h, dP);
    for (let x = 178; x < W; x++) {
      const k = Math.min(1, (x - 178) / 16);
      const gt = Math.round(POINT_WL - 2 - k * 4 - Math.sin(x * 0.21) * 0.8);       // granite top
      rect(pt.x, x, gt, 1, POINT_WL - gt + 1, SP(rp() < 0.3 ? P.graniteL : P.granite));
      px(pt.x, x, POINT_WL, SP(P.graniteD));
      const gh = Math.round(Math.min(1, (x - 178) / 26) * 3);
      if (gh) rect(pt.x, x, gt - gh, 1, gh, SP(rp() < 0.4 ? P.grassD : P.grass));
    }
    mixedForest(pt.x, L, rp, 186, 330, 106, 12, 30, 0.42, 30);
    spruceTree(pt.x, S, rp, { x: 190, base: 110, h: 28, w: 6, depth: dP, phase: 1 });
    pineTree(pt.x, S, rp, { x: 206, base: 108, h: 104, tw: 2, low: 0.5, clumps: 11, spread: 1.3, fluff: 2, depth: dP });
    spruceTree(pt.x, S, rp, { x: 219, base: 107, h: 40, w: 8, depth: dP, phase: 2 });
    birchTree(pt.x, S, rp, { x: 264, base: 106, h: 48, depth: dP, clumps: 5 });
    pineTree(pt.x, S, rp, { x: 276, base: 107, h: 124, tw: 3, low: 0.46, clumps: 13, spread: 1.6, fluff: 2.1, depth: dP });
    spruceTree(pt.x, S, rp, { x: 293, base: 108, h: 54, w: 10, depth: dP, phase: 0 });
    pineTree(pt.x, S, rp, { x: 313, base: 109, h: 134, tw: 3, low: 0.42, clumps: 13, spread: 1.6, fluff: 2.2, depth: dP });
    for (const x of [198, 232, 286, 304]) bush(pt.x, S, rp, x, 107, 10 + rp() * 6, 4 + rp() * 2, dP);
    // campsite: tent, fire ring, log, and the tarp when it rains
    drawTent(pt.x, SP, 224, 108, 22, 11);
    if (wet) {
      const top = SP('#4f6e48'), inT = SP('#1a271b'), rope = SP('#d8cfb4');
      for (let x = 241; x <= 265; x++) {
        const u = (x - 241) / 24, ridgeY = 97 + Math.round(u), hemY = 102 + Math.round(u + Math.sin(Math.PI * u));
        rect(pt.x, x, hemY + 1, 1, 107 - hemY, inT);
        if (x > 242 && x < 264) rect(pt.x, x, ridgeY, 1, hemY - ridgeY + 1, top);
        px(pt.x, x, hemY, SP('#2a3d27'));
      }
      line(pt.x, 236, 96, 270, 98, rope);
    }
    for (let i = 0; i < 7; i++) px(pt.x, CAMP_FIRE[0] - 3 + i, CAMP_FIRE[1] - (i === 0 || i === 6 ? 0 : 1), SP(P.stone));
    line(pt.x, 236, 108, 246, 107, SP(P.trunk));
    for (let i = 0; i < 16; i++) { const x = 180 + rp() * 140; stone(pt.x, SP, rp, x, POINT_WL - 1 - rp() * 2, 4 + rp() * 6, 3 + rp() * 2); }
    for (const [x, w] of [[174, 5], [168, 3], [226, 4]]) stone(pt.x, SP, rp, x, POINT_WL, w, 2);
    reflect(base.x, pt.c, POINT_WL + 1, L, 0.5);
    base.x.drawImage(pt.c, 0, 0);
    mistBand(base.x, L, POINT_WL + 2, 30, 0.1 + (L.glow > 0.4 ? 0.08 : 0));

    // ---- front: overhanging bough, reed bed, lily pads, a half-sunk log, a granite boulder ----
    const f = front.x, rf = rng(47);
    const dk = (h, k = 0.55) => mixHex(S(h), '#0a0d12', k);
    line(f, -6, 2, 96, 20, dk(P.trunkD), 3);
    line(f, 28, 8, 50, -2, dk(P.trunkD), 1);
    line(f, 60, 14, 70, 34, dk(P.trunkD), 1);
    for (let k = 0; k < 11; k++) {
      const cx = -4 + k * 9.5, cy = 5 + k * 1.6 + (k % 2) * 3;
      clump(f, rf, cx, cy, 8 - k * 0.35, 3.4, dk(P.pineD, 0.6), dk(P.pine), dk(P.pineL, 0.45));
      clump(f, rf, cx + 3, cy + 6 + (k % 3) * 2, 5 - k * 0.2, 2.4, dk(P.pineD, 0.6), dk(P.pine), dk(P.pineL, 0.45));
    }
    for (const [cx, cy] of [[64, 30], [70, 36], [12, 20], [38, 24]]) clump(f, rf, cx, cy, 4, 2.2, dk(P.pineD, 0.6), dk(P.pine), dk(P.pineL, 0.45));
    // half-sunk log angling out of the water
    const lg = dk(P.trunkD, 0.3), lgL = dk(P.trunkL, 0.25);
    for (const [x0, y0, x1, y1] of [[170, 171, 196, 167], [202, 166, 232, 162]]) { line(f, x0, y0, x1, y1, lg, 3); line(f, x0, y0 - 1, x1, y1 - 1, lgL); }
    line(f, 232, 162, 238, 156, lg, 2);
    for (const x of [168, 198, 236]) { line(f, x - 4, 172 - (x - 168) / 8, x + 4, 172 - (x - 168) / 8, 'rgba(220,232,242,0.3)'); }
    for (const [x, y, r, fl] of [[60, 168, 6, 0], [78, 174, 7, 1], [96, 166, 5, 0], [110, 176, 8, 0], [130, 170, 6, 1], [148, 178, 7, 0], [160, 168, 4, 0], [190, 176, 7, 1], [214, 172, 5, 0], [240, 178, 6, 0], [86, 179, 5, 0], [124, 163, 4, 0]])
      lilyPad(f, S, rf, x, y, r, fl);
    // reed bed in the bottom-left corner
    const rd = (h) => dk(h, 0.35);
    for (let x = -4; x < 58; x++) {
      if (rf() > 0.85) continue;
      const base = 182, h = Math.round((58 - x) * 0.55 + 6 + rf() * 14), lean = (rf() - 0.4) * 4;
      for (let j = 0; j < h; j++) px(f, x + Math.round((lean * j) / h), base - j, j > h - 3 ? rd(P2.reedL) : rf() < 0.5 ? rd(P2.reed) : rd(P2.reedD));
      if (h > 22 && rf() < 0.18) rect(f, x + Math.round(lean) - 1, base - h - 3, 2, 5, dk(P2.cattail, 0.4));
    }
    foregroundPlants(f, L, rng(48), -6, 30, { leaves: 10, cattails: 4, rise: 12 });
    // boulder in the bottom-right corner with a little spruce and juniper on it
    const g = S(P.granite), gD = S(P.graniteD), gL = S(P.graniteL);
    ellipseFill(f, 294, 184, 44, 24, gD, rf, 2);
    ellipseFill(f, 292, 181, 40, 20, g, rf, 2);
    ellipseFill(f, 286, 169, 26, 6, gL, rf, 2);
    for (let i = 0; i < 70; i++) px(f, 256 + rf() * 64, 164 + rf() * 16, S(rf() < 0.5 ? P.moss : '#a8a070'));
    ellipseFill(f, 300, 162, 16, 4, S(P.moss), rf, 1.5);
    spruceTree(f, S, rf, { x: 304, base: 162, h: 30, w: 8, phase: 1 });
    bush(f, S, rf, 288, 163, 14, 5);
    for (let i = 0; i < 8; i++) tuft(f, S, rf, 280 + rf() * 36, 160 + rf() * 4, 3, 3);
    foregroundPlants(f, L, rng(49), 306, 326, { leaves: 6, cattails: 1, rise: 8 });
    for (let i = 0; i < 18; i++) px(f, 248 + rf() * 8, 176 + rf() * 5, 'rgba(220,230,240,0.35)');   // lapping at the rock
    return Object.assign({ base, front }, buildOverlays(L));
  },

  canoePos(t, game) {
    const paddle = !!game && game.phase === 'short';
    const prog = paddle ? clamp01(1 - game.remain / DUR.short) : 0;
    const bob = Math.round(Math.sin(t * 1.1) * 0.6 + Math.sin(t * 0.43 + 1) * 0.5);
    return { x: Math.round(CANOE_SC.x + prog * 150), top: CANOE_SC.top + bob, len: CANOE_SC.len, paddle, prog };
  },

  drawLoons(ctx, L, t, dt) {
    if (!this.loons) this.loons = [
      { x: 150, y: 117, dir: -1, mode: 'swim', tt: 22 },
      { x: 166, y: 119, dir: -1, mode: 'swim', tt: 41 },
    ];
    const S = (h) => L.S(h, 0.12);
    for (const lo of this.loons) {
      lo.tt -= dt;
      if (lo.mode === 'swim') {
        lo.x += lo.dir * 0.8 * dt;
        if (lo.x < 126) lo.dir = 1; else if (lo.x > 184) lo.dir = -1;
        drawLoon(ctx, S, lo.x, lo.y - 4, lo.dir);
        if (Math.sin(t * 0.9 + lo.y) > 0.6) px(ctx, lo.x + (lo.dir > 0 ? -1 : 12), lo.y + 1, rgba(L.S('#e4ecf4'), 0.35)); // wake
        if (lo.tt <= 0) { lo.mode = 'dive'; lo.tt = 0.6; }
      } else if (lo.mode === 'dive') {
        drawLoon(ctx, S, lo.x, lo.y - 4, lo.dir, lo.tt > 0.3 ? 3 : 1);
        if (lo.tt <= 0) { lo.mode = 'under'; lo.tt = 5 + Math.random() * 6; this.ripple(lo.x + 5, lo.y - 1); }
      } else if (lo.tt <= 0) {
        lo.x = Math.max(126, Math.min(184, lo.x + (Math.random() - 0.5) * 44));
        lo.y = 111 + Math.random() * 9; lo.dir = Math.random() < 0.5 ? -1 : 1;
        lo.mode = 'swim'; lo.tt = 20 + Math.random() * 35;
        this.ripple(lo.x + 5, lo.y - 1);
      }
    }
  },

  // Near-side paddle stroke; returns the hand targets (local to the sprite) for drawPerson.
  stroke(t) {
    const p = (t / 1.8) % 1;
    let B, G;
    if (p < 0.55) { const k = p / 0.55; B = [26 - 21 * k, 33]; G = [15 - 3 * k, 6]; }
    else { const k = (p - 0.55) / 0.45; B = [5 + 21 * k, 33 - 10 * Math.sin(Math.PI * k) - (k < 0.15 ? k * 30 : 0)]; G = [12 + 3 * k, 6 + Math.sin(Math.PI * k)]; }
    const H = [G[0] + (B[0] - G[0]) * 0.38, G[1] + (B[1] - G[1]) * 0.38];
    return { p, B, G, H };
  },

  draw(ctx, layers, L, t, game, dt) {
    const S = L.S, c = this.canoePos(t, game), wl = c.top + 7, wet = !!L.wx.rain;
    ctx.drawImage(layers.base.c, 0, 0);
    waterFX(ctx, L, t, this.water[0], this.water[1]);
    // the campfire back at the point: a thread of smoke, and a glow after dark
    if (wet) wetSmoke(ctx, L, CAMP_FIRE[0], CAMP_FIRE[1] - 1, t);
    else smoke(ctx, L, CAMP_FIRE[0], CAMP_FIRE[1] - 2, t, 0.7);
    if (L.glow > 0.3 && !wet) { ctx.fillStyle = 'rgba(255,150,60,0.8)'; ctx.fillRect(CAMP_FIRE[0], CAMP_FIRE[1] - 1, 1, 1); fireGlow(ctx, CAMP_FIRE[0], CAMP_FIRE[1] - 2, L, t, 0.25); }
    this.drawLoons(ctx, L, t, dt || 0.08);
    castRipples(ctx, L, this.st);
    // canoe reflection and, while paddling, a wake
    ctx.fillStyle = rgba(S('#1c3324'), 0.4);
    for (let i = 3; i < c.len - 3; i++) if (Math.sin(i * 0.7 + t * 3) < 0.6) ctx.fillRect(c.x + i, wl + 1 + (i % 3 === 0 ? 1 : 0), 1, 3 - (i % 2));
    if (c.paddle) {
      const wk = rgba(L.S('#e4ecf4'), 0.35);
      for (let k = 1; k <= 6; k++) { const sp = k * 2 + Math.round(Math.sin(t * 2 + k)); ctx.fillStyle = wk; ctx.fillRect(c.x - k * 7, wl + 1 - Math.floor(sp / 3), 4, 1); ctx.fillRect(c.x - k * 7, wl + 3 + Math.floor(sp / 2), 4, 1); }
    }
    canoeSide(ctx, S, c.x, c.top, c.len, 'inner');
    duluthPack(ctx, S, c.x + Math.round(c.len * 0.5) - 6, c.top - 2);
    line(ctx, c.x + Math.round(c.len * 0.62), c.top - 2, c.x + Math.round(c.len * 0.93), c.top - 4, S('#b8874e'));   // spare paddle
    const seatX = c.x + Math.round(c.len * 0.2);
    this.angler.x = seatX - 7; this.angler.y = c.top - 18;
    const A = this.angler, rain = wet ? 'up' : null;
    let cl = null, st = null;
    if (!c.paddle) {
      cl = castLine(ctx, L, this, t);
      drawPerson(ctx, S, A.x, A.y, {
        feet: { near: [17, 22], far: [14, 22] },
        hands: { near: [cl.g.hx - 1, cl.g.hy - 1], far: [ROD_BUTT[0] - 1, ROD_BUTT[1] - 1] },
        rod: cl.g, rain,
      });
    } else {
      st = this.stroke(t);
      line(ctx, c.x + Math.round(c.len * 0.25), c.top - 3, c.x + Math.round(c.len * 0.45), c.top - 5, S(P.rod));  // rod stowed
      drawPerson(ctx, S, A.x, A.y, { feet: { near: [17, 22], far: [14, 22] }, hands: { near: st.H, far: st.G }, rain });
    }
    canoeSide(ctx, S, c.x, c.top, c.len, 'hull');
    if (c.paddle) {
      // catch on a stringer over the stern quarter, and the paddle on the near side
      const clipTo = (fn, below) => { ctx.save(); ctx.beginPath(); ctx.rect(0, below ? wl + 1 : 0, W, below ? H : wl + 1); ctx.clip(); if (below) ctx.globalAlpha = 0.25; fn(); ctx.restore(); };
      if (game.catch) {
        const fx = c.x + 9;
        line(ctx, fx + 1, c.top - 1, fx + 1, c.top + 2, rgba(S(P.line), 0.8));
        clipTo(() => drawFish(ctx, S, game.catch, fx, c.top + 2), false);
        clipTo(() => drawFish(ctx, S, game.catch, fx, c.top + 2), true);
      }
      const G = [A.x + st.G[0], A.y + st.G[1]], B = [A.x + st.B[0], A.y + st.B[1]];
      const bl = [G[0] + (B[0] - G[0]) * 0.72, G[1] + (B[1] - G[1]) * 0.72];
      const paddleFn = () => {
        line(ctx, G[0], G[1], bl[0], bl[1], S('#b8874e'));
        line(ctx, bl[0], bl[1], B[0], B[1], S('#a0743e'), 3);
        rect(ctx, G[0] - 1, G[1] - 1, 3, 1, S('#7a5530'));
      };
      clipTo(paddleFn, false); clipTo(paddleFn, true);
      for (const h of [st.G, st.H]) rect(ctx, A.x + h[0], A.y + h[1], 2, 2, S(P.skin));
      const sp = rgba(L.S('#e8f0f8'), 0.7);
      if (st.p < 0.1 || (st.p > 0.5 && st.p < 0.6)) { px(ctx, B[0] - 1, wl - 1, sp); px(ctx, B[0] + 2, wl - 2, sp); px(ctx, B[0] + 1, wl, sp); }
      if (st.p > 0.6 && st.p < 0.9) px(ctx, B[0], B[1] + 2 + ((st.p * 20) % 4), sp);
    }
    if (cl) bobber(ctx, L, cl);
    ctx.drawImage(layers.front.c, 0, 0);
    finishScene(ctx, layers, L, t, this.water);
  },
};
