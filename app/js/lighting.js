'use strict';
// Time of day + weather -> a "Light" object every painter uses.
// Colours are authored once (daylight palette) and pushed through L.S(hex, depth),
// which applies the time-of-day tint, weather desaturation and atmospheric haze.

const TIME_ORDER = ['auto', 'dawn', 'day', 'golden', 'dusk', 'night'];
const TIME_PRESETS = { dawn: 6.0, day: 12.5, golden: 19.6, dusk: 20.9, night: 23.5 };
const TIME_LABELS = { auto: 'Auto (clock)', dawn: 'Dawn', day: 'Day', golden: 'Golden hour', dusk: 'Dusk', night: 'Night' };

const WEATHER_ORDER = ['auto', 'clear', 'haze', 'overcast', 'fog', 'rain'];
const WEATHER = {
  clear:    { label: 'Clear',    cloud: 0.12, haze: 0.00, dark: 1.00, desat: 0.00, rain: 0, fog: 0 },
  haze:     { label: 'Haze',     cloud: 0.35, haze: 0.22, dark: 0.97, desat: 0.12, rain: 0, fog: 0 },
  overcast: { label: 'Overcast', cloud: 1.00, haze: 0.15, dark: 0.82, desat: 0.45, rain: 0, fog: 0 },
  fog:      { label: 'Fog',      cloud: 0.80, haze: 0.50, dark: 0.92, desat: 0.35, rain: 0, fog: 1 },
  rain:     { label: 'Rain',     cloud: 1.00, haze: 0.28, dark: 0.70, desat: 0.50, rain: 1, fog: 0 },
};
const WEATHER_LABELS = Object.assign({ auto: 'Auto' }, ...Object.keys(WEATHER).map((k) => ({ [k]: WEATHER[k].label })));

// Sky keyframes by hour (Boundary Waters summer: late sunset).
const NIGHT = { top: '#070b1c', bot: '#1c2646', tint: [0.30, 0.34, 0.52], stars: 1, glow: 1 };
const SKY_KEYS = [
  [0, NIGHT],
  [4.6, { top: '#0a0f24', bot: '#232c4c', tint: [0.32, 0.35, 0.52], stars: 1, glow: 1 }],
  [5.6, { top: '#2e3a66', bot: '#c98a7a', tint: [0.62, 0.56, 0.68], stars: 0.35, glow: 0.7 }],
  [6.4, { top: '#5f79a8', bot: '#f0b48c', tint: [0.86, 0.78, 0.78], stars: 0, glow: 0.45 }],
  [8.0, { top: '#7aa6d2', bot: '#dfe6e4', tint: [0.97, 0.96, 0.96], stars: 0, glow: 0.15 }],
  [12, { top: '#5a91cc', bot: '#cfe0ec', tint: [1, 1, 1], stars: 0, glow: 0.1 }],
  [17, { top: '#6893c4', bot: '#dde2da', tint: [1, 0.97, 0.92], stars: 0, glow: 0.12 }],
  [19.6, { top: '#7a88b2', bot: '#f4b066', tint: [1, 0.80, 0.60], stars: 0, glow: 0.3 }],
  [20.9, { top: '#33396a', bot: '#d8705a', tint: [0.60, 0.48, 0.55], stars: 0.15, glow: 0.7 }],
  [22, { top: '#0c1128', bot: '#262c50', tint: [0.33, 0.36, 0.54], stars: 0.9, glow: 1 }],
  [24, NIGHT],
];
const SUNRISE = 5.4, SUNSET = 21.3;

function skyAt(h) {
  h = ((h % 24) + 24) % 24;
  let i = 0;
  while (i < SKY_KEYS.length - 2 && SKY_KEYS[i + 1][0] <= h) i++;
  const [h0, a] = SKY_KEYS[i], [h1, b] = SKY_KEYS[i + 1];
  const t = (h - h0) / (h1 - h0);
  return {
    top: mixRGB(hex2rgb(a.top), hex2rgb(b.top), t),
    bot: mixRGB(hex2rgb(a.bot), hex2rgb(b.bot), t),
    tint: a.tint.map((v, k) => v + (b.tint[k] - v) * t),
    stars: a.stars + (b.stars - a.stars) * t,
    glow: a.glow + (b.glow - a.glow) * t,
  };
}

const greyOf = (c, f) => { const l = (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) * f; return [l * 0.97, l, l * 1.04]; };

function computeLight(hour, wxId) {
  const wx = WEATHER[wxId] || WEATHER.clear;
  const k = skyAt(hour);
  let top = k.top, bot = k.bot;
  if (wx.cloud > 0.5) {
    const g = (wx.cloud - 0.5) * 2 * 0.8;
    top = mixRGB(top, greyOf(top, 1.15), g);
    bot = mixRGB(bot, greyOf(bot, 1.0), g);
  }
  if (wx.fog) {
    const pale = greyOf(bot, 1.1);
    top = mixRGB(top, pale, 0.55);
    bot = mixRGB(bot, pale, 0.4);
  }
  const tint = k.tint.map((v) => v * wx.dark);

  // sun
  const st = (hour - SUNRISE) / (SUNSET - SUNRISE);
  const up = st > 0 && st < 1;
  const elev = up ? Math.sin(Math.PI * st) : 0;
  const sun = {
    x: Math.round(30 + clamp01(st) * 260),
    y: Math.round(98 - elev * 80),
    up,
    vis: up && wx.cloud < 0.7,
    col: mixRGB(hex2rgb('#ff9a5a'), hex2rgb('#fff6dc'), clamp01(elev * 2.2)),
  };
  if (wxId === 'haze') sun.col = mixRGB(sun.col, [255, 236, 200], 0.4);

  const lake = [22, 34, 40];
  const L = {
    hour, wxId, wx, top, bot, tint, sun,
    stars: k.stars * (1 - wx.cloud * 0.9),
    glow: k.glow,
    night: k.stars > 0.5,
    atmos: bot,
    waterTop: mixRGB(bot, lake, 0.42),
    waterBot: mixRGB(top, lake, 0.72),
  };
  L.S = makeShader(L);
  L.key = `${hour.toFixed(2)}|${wxId}`;
  return L;
}

function makeShader(L) {
  const cache = new Map();
  return function S(hex, depth = 0) {
    const key = hex + depth;
    let v = cache.get(key);
    if (v) return v;
    let c = hex2rgb(hex);
    if (L.wx.desat) { const l = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; c = mixRGB(c, [l, l, l], L.wx.desat); }
    c = [c[0] * L.tint[0], c[1] * L.tint[1], c[2] * L.tint[2]];
    const a = clamp01(depth * 0.55 + L.wx.haze * (0.25 + 0.75 * depth));
    if (a > 0) c = mixRGB(c, L.atmos, a);
    v = rgb2hex(c);
    cache.set(key, v);
    return v;
  };
}

// Real-clock hour (fractional).
function clockHour() { const d = new Date(); return d.getHours() + d.getMinutes() / 60; }

// Auto weather: rolled at launch and every 2 hours; foggier around dawn.
const AutoWeather = {
  current: null, rolledAt: 0,
  get() {
    const now = Date.now();
    if (!this.current || now - this.rolledAt > 2 * 3600 * 1000) {
      const h = clockHour();
      const w = [['clear', 35], ['haze', 25], ['overcast', 20], ['fog', h > 4 && h < 9 ? 25 : 6], ['rain', 10]];
      let r = Math.random() * w.reduce((s, e) => s + e[1], 0);
      this.current = w.find((e) => (r -= e[1]) < 0)[0];
      this.rolledAt = now;
    }
    return this.current;
  },
};
