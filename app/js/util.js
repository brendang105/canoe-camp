'use strict';
// Shared helpers: internal resolution, RNG, colour math and pixel primitives.

const W = 320, H = 180;

function rng(seed) {
  let s = (seed >>> 0) || 0x9e3779b9;
  return function () {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const c255 = (v) => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v));
function hex2rgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function rgb2hex(c) { return '#' + ((1 << 24) | (c255(c[0]) << 16) | (c255(c[1]) << 8) | c255(c[2])).toString(16).slice(1); }
function mixRGB(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
function mixHex(a, b, t) { return rgb2hex(mixRGB(hex2rgb(a), hex2rgb(b), t)); }
function rgba(hex, a) { const c = hex2rgb(hex); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; }

// Saving: into the page's storage, and into the save files as well when the app has them (main.js, preload.js).
// In the browser preview there are no files, and the page's storage is all there is.
const SaveFiles = window.saveFiles || null;
function store(key, value) {
  try { localStorage.setItem(key, value); } catch (_) {}
  if (SaveFiles) SaveFiles.write(key, value);
}

function makeLayer(w = W, h = H) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.imageSmoothingEnabled = false;
  return { c, x };
}

function rect(ctx, x, y, w, h, col) {
  ctx.fillStyle = col;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
function px(ctx, x, y, col) { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); }

function line(ctx, x0, y0, x1, y1, col, th = 1) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  ctx.fillStyle = col;
  for (let i = 0; i < 2000; i++) {
    ctx.fillRect(x0, y0, th, th);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}

function ellipseFill(ctx, cx, cy, rx, ry, col, rnd, rough = 0) {
  ctx.fillStyle = col;
  const r = Math.ceil(ry);
  for (let dy = -r; dy <= r; dy++) {
    const k = 1 - (dy * dy) / (ry * ry);
    if (k < 0) continue;
    let hw = rx * Math.sqrt(k);
    if (rough && rnd) hw += (rnd() - 0.5) * rough;
    if (hw < 0.5) continue;
    ctx.fillRect(Math.round(cx - hw), Math.round(cy + dy), Math.max(1, Math.round(hw * 2)), 1);
  }
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

// Vertical gradient with ordered dithering between a fixed number of bands (pixel-art look).
function ditherGrad(ctx, x0, y0, w, h, a, b, steps = 10, pow = 1) {
  if (h <= 0) return;
  const img = ctx.createImageData(w, h);
  const d = img.data;
  for (let y = 0; y < h; y++) {
    const t = Math.pow(y / Math.max(1, h - 1), pow) * steps;
    for (let x = 0; x < w; x++) {
      const th = BAYER[((y + y0) & 3) * 4 + ((x + x0) & 3)] / 16;
      const q = Math.min(1, (Math.floor(t) + ((t % 1) > th ? 1 : 0)) / steps);
      const i = (y * w + x) * 4;
      d[i] = a[0] + (b[0] - a[0]) * q;
      d[i + 1] = a[1] + (b[1] - a[1]) * q;
      d[i + 2] = a[2] + (b[2] - a[2]) * q;
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, x0, y0);
}

// ---------- bitmap fonts ----------
const FONT3 = {
  A: ['010', '101', '111', '101', '101'], B: ['110', '101', '110', '101', '110'], C: ['011', '100', '100', '100', '011'],
  D: ['110', '101', '101', '101', '110'], E: ['111', '100', '110', '100', '111'], F: ['111', '100', '110', '100', '100'],
  G: ['011', '100', '101', '101', '011'], H: ['101', '101', '111', '101', '101'], I: ['111', '010', '010', '010', '111'],
  J: ['001', '001', '001', '101', '010'], K: ['101', '101', '110', '101', '101'], L: ['100', '100', '100', '100', '111'],
  M: ['101', '111', '111', '101', '101'], N: ['110', '101', '101', '101', '101'], O: ['010', '101', '101', '101', '010'],
  P: ['110', '101', '110', '100', '100'], Q: ['010', '101', '101', '110', '011'], R: ['110', '101', '110', '101', '101'],
  S: ['011', '100', '010', '001', '110'], T: ['111', '010', '010', '010', '010'], U: ['101', '101', '101', '101', '111'],
  V: ['101', '101', '101', '101', '010'], W: ['101', '101', '111', '111', '101'], X: ['101', '101', '010', '101', '101'],
  Y: ['101', '101', '010', '010', '010'], Z: ['111', '001', '010', '100', '111'],
  0: ['111', '101', '101', '101', '111'], 1: ['010', '110', '010', '010', '111'], 2: ['110', '001', '010', '100', '111'],
  3: ['110', '001', '010', '001', '110'], 4: ['101', '101', '111', '001', '001'], 5: ['111', '100', '110', '001', '110'],
  6: ['011', '100', '111', '101', '111'], 7: ['111', '001', '010', '010', '010'], 8: ['111', '101', '111', '101', '111'],
  9: ['111', '101', '111', '001', '110'], ':': ['000', '010', '000', '010', '000'], '/': ['001', '001', '010', '100', '100'],
  '-': ['000', '000', '111', '000', '000'], '.': ['000', '000', '000', '000', '010'], '+': ['000', '010', '111', '010', '000'],
  '·': ['000', '000', '010', '000', '000'], ' ': ['000', '000', '000', '000', '000'], "'": ['010', '010', '000', '000', '000'], '"': ['101', '101', '000', '000', '000'], '!': ['010', '010', '010', '000', '010'], ',': ['000', '000', '000', '010', '100'],
};
const FONT5 = {
  0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  2: ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  5: ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  6: ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  9: ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  ':': ['000', '010', '010', '000', '010', '010', '000'],
};

function textWidth(str, big = false, scale = 1) {
  const f = big ? FONT5 : FONT3;
  let w = 0;
  for (const ch of str) { const g = f[ch] || f[' '] || FONT3[' ']; w += (g[0].length + 1) * scale; }
  return Math.max(0, w - scale);
}

function drawText(ctx, str, x, y, col, { big = false, scale = 1, align = 'left', shadow = 'rgba(0,0,0,0.55)' } = {}) {
  const f = big ? FONT5 : FONT3;
  str = String(str).toUpperCase();
  const w = textWidth(str, big, scale);
  if (align === 'center') x -= Math.floor(w / 2);
  else if (align === 'right') x -= w;
  x = Math.round(x); y = Math.round(y);
  const pass = (ox, oy, c) => {
    ctx.fillStyle = c;
    let cx = x + ox;
    for (const ch of str) {
      const g = f[ch] || FONT3[ch] || FONT3[' '];
      for (let r = 0; r < g.length; r++)
        for (let c2 = 0; c2 < g[r].length; c2++)
          if (g[r][c2] === '1') ctx.fillRect(cx + c2 * scale, y + oy + r * scale, scale, scale);
      cx += (g[0].length + 1) * scale;
    }
  };
  if (shadow) pass(scale, scale, shadow);
  pass(0, 0, col);
}
