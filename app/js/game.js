'use strict';
// State machine, timer, HUD and UI wiring.

const params = new URLSearchParams(location.search);
const SPEED = Math.max(1, Number(params.get('speed')) || 1); // dev only: FT_SPEED=60 runs a 25 min focus in 25 s
const Desk = window.desk || { toggleMini: async () => false, close() {}, minimize() {}, attention() {}, onMini() {} };

const DUR = { focus: 25 * 60, short: 5 * 60, long: 15 * 60 };
const CYCLE = 4;
const TASKS = {
  shoreFishing: { name: 'Shore fishing', blurb: 'Cast from the granite point and watch the bobber.', scene: 'fish', breakLabel: 'Walking back' },
  canoeFishing: { name: 'Canoe fishing', blurb: 'Drift off the point with a line out and the loons for company.', scene: 'canoe', breakScene: 'canoe', breakLabel: 'Paddling back' },
};

// ---------- settings ----------
const SETTINGS_KEY = 'canoeCamp.settings.v1';
const settings = Object.assign({ time: 'auto', weather: 'auto', chime: true }, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}'));
const saveSettings = () => localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));

// ---------- game state ----------
const game = {
  screen: 'home',      // 'home' | 'task'
  task: null,
  phase: 'ready',      // 'ready' | 'focus' | 'short' | 'long'
  running: false, paused: false,
  endAt: 0, remain: DUR.focus,
  count: 0,            // focus sessions finished in this cycle
  catch: null,
};

const SCENES = { fish: FishScene, canoe: CanoeScene, trail: TrailScene };
function currentScene() {
  if (game.screen === 'home') return { scene: CampScene, mode: 'idle' };
  const task = TASKS[game.task];
  if (game.phase === 'short') return { scene: SCENES[task.breakScene || 'trail'] };
  if (game.phase === 'long') return { scene: CampScene, mode: 'sleep', hour: TIME_PRESETS.night };
  return { scene: SCENES[task.scene] };
}

function rollCatch() {
  const w = [['walleye', 30], ['smallmouth', 25], ['pike', 18], ['laketrout', 10], [null, 17]];
  let r = Math.random() * 100;
  return w.find((e) => (r -= e[1]) < 0)[0];
}

function startPhase(p) {
  game.phase = p;
  game.remain = DUR[p];
  game.running = true;
  game.paused = false;
  game.endAt = Date.now() + (game.remain * 1000) / SPEED;
  if (p === 'short') TrailScene.scroll = 0;
  UI.sync();
}

function phaseDone() {
  if (settings.chime) chime();
  Desk.attention();
  if (game.phase === 'focus') {
    game.count++;
    game.catch = rollCatch();
    startPhase(game.count >= CYCLE ? 'long' : 'short');
  } else {
    if (game.phase === 'long') game.count = 0;
    game.phase = 'ready';
    game.running = false;
    game.remain = DUR.focus;
    UI.sync();
  }
}

const Actions = {
  chooseTask(id) { game.screen = 'task'; game.task = id; game.count = 0; game.catch = null; startPhase('focus'); },
  start() { if (game.screen === 'task' && game.phase === 'ready') startPhase('focus'); },
  togglePause() {
    if (!game.running) return Actions.start();
    game.paused = !game.paused;
    if (!game.paused) game.endAt = Date.now() + (game.remain * 1000) / SPEED;
    UI.sync();
  },
  skip() { if (game.running) phaseDone(); },
  home() { game.screen = 'home'; game.running = false; game.paused = false; game.phase = 'ready'; game.count = 0; UI.sync(); },
};

// timer runs on its own interval so it keeps going while the window is hidden
setInterval(() => {
  if (game.screen !== 'task' || !game.running || game.paused) return;
  game.remain = Math.max(0, ((game.endAt - Date.now()) * SPEED) / 1000);
  if (game.remain <= 0) phaseDone();
}, 250);

// ---------- chime (tiny synthesized bell; no audio files needed) ----------
let audioCtx = null;
function chime() {
  try {
    audioCtx = audioCtx || new AudioContext();
    const t0 = audioCtx.currentTime + 0.02;
    [[659.25, 0], [880, 0.35]].forEach(([f, dt]) => {
      for (const [mult, amp] of [[1, 0.22], [2.01, 0.06], [3.02, 0.025]]) {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = 'sine'; o.frequency.value = f * mult;
        g.gain.setValueAtTime(0.0001, t0 + dt);
        g.gain.exponentialRampToValueAtTime(amp, t0 + dt + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 2.4);
        o.connect(g).connect(audioCtx.destination);
        o.start(t0 + dt); o.stop(t0 + dt + 2.5);
      }
    });
  } catch (_) { /* audio unavailable */ }
}

// ---------- lighting + layer cache ----------
const layerCache = new Map();
function activeWeather() { return settings.weather === 'auto' ? AutoWeather.get() : settings.weather; }
function activeHour(forced) {
  if (forced != null) return forced;
  if (settings.time === 'auto') return Math.round(clockHour() * 4) / 4; // rebuild at most every 15 min
  return TIME_PRESETS[settings.time];
}
function getLayers(scene, L) {
  const key = scene.id + '|' + L.key;
  let v = layerCache.get(key);
  if (!v) {
    if (layerCache.size > 8) layerCache.clear();
    v = scene.build(L);
    layerCache.set(key, v);
  }
  return v;
}
const lightCache = new Map();
function getLight(hour, wx) {
  const key = hour + '|' + wx;
  let L = lightCache.get(key);
  if (!L) { if (lightCache.size > 16) lightCache.clear(); L = computeLight(hour, wx); lightCache.set(key, L); }
  return L;
}

// ---------- HUD ----------
const fmt = (s) => { s = Math.ceil(s); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };

function drawHUD(ctx, L, t) {
  const cream = '#f3ead6', dim = 'rgba(243,234,214,0.75)';
  if (game.screen === 'home') {
    const label = (settings.time === 'auto' ? '' : TIME_LABELS[settings.time] + ' · ') + WEATHER[activeWeather()].label;
    drawText(ctx, 'Camp', 6, 6, cream);
    drawText(ctx, label, 6, 13, dim);
    return;
  }
  const task = TASKS[game.task];
  const title = game.phase === 'short' ? 'Break' : game.phase === 'long' ? 'Long break' : task.name;
  let sub;
  if (game.phase === 'focus' || game.phase === 'ready') sub = `Focus ${Math.min(game.count + 1, CYCLE)}/${CYCLE}`;
  else if (game.phase === 'short') sub = `${task.breakLabel} · ${game.catch ? FISH[game.catch].name : 'skunked'}`;
  else sub = 'Night at camp';
  if (game.phase === 'ready') sub = 'Ready · ' + sub;
  const timeStr = fmt(game.phase === 'ready' ? DUR.focus : game.remain);
  const tw = textWidth(timeStr, true, 2);
  ctx.fillStyle = 'rgba(10,12,16,0.32)';
  ctx.fillRect(160 - Math.max(tw, textWidth(sub)) / 2 - 6, 3, Math.max(tw, textWidth(sub)) + 12, 36);
  drawText(ctx, title, 160, 6, dim, { align: 'center' });
  const blink = game.paused && Math.floor(t * 2) % 2 === 0;
  if (!blink) drawText(ctx, timeStr, 160, 13, cream, { big: true, scale: 2, align: 'center' });
  drawText(ctx, game.paused ? 'Paused' : sub, 160, 31, dim, { align: 'center' });
  // session pips
  for (let i = 0; i < CYCLE; i++) rect(ctx, 160 - CYCLE * 3 + i * 6 + 1, 41, 4, 2, i < game.count ? '#e8b04a' : 'rgba(243,234,214,0.3)');
}

// ---------- render loop (~12 fps, skipped while hidden) ----------
const canvas = document.getElementById('screen');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;
let tSec = 0, last = performance.now();
const FRAME_MS = 1000 / 12;

function frame() {
  setTimeout(frame, FRAME_MS);
  const now = performance.now();
  const dt = Math.min(0.5, (now - last) / 1000);
  last = now;
  if (document.hidden) return;
  tSec += dt;
  const { scene, mode, hour } = currentScene();
  const L = getLight(activeHour(hour), activeWeather());
  const layers = getLayers(scene, L);
  if (scene.update) scene.update(dt, game.running && game.phase === 'focus' && !game.paused);
  scene.draw(ctx, layers, L, tSec, scene === CampScene ? mode : game, dt);
  drawHUD(ctx, L, tSec);
}

// ---------- DOM UI ----------
const $ = (id) => document.getElementById(id);
const UI = {
  panel: null,
  open(name) { this.panel = name; this.sync(); },
  close() { this.panel = null; this.sync(); },
  sync() {
    const home = game.screen === 'home';
    document.body.dataset.screen = game.screen;
    document.body.dataset.phase = game.phase;
    $('homeMenu').hidden = !home || !!this.panel;
    $('tasksPanel').hidden = this.panel !== 'tasks';
    $('settingsPanel').hidden = this.panel !== 'settings';
    $('taskControls').hidden = home;
    $('startBtn').hidden = home || game.phase !== 'ready';
    $('startBtn').textContent = `Start focus ${Math.min(game.count + 1, CYCLE)}/${CYCLE}`;
    $('pauseBtn').textContent = game.paused ? 'Resume' : 'Pause';
    $('pauseBtn').disabled = !game.running;
    $('skipBtn').disabled = !game.running;
    $('timeVal').textContent = TIME_LABELS[settings.time];
    $('weatherVal').textContent = WEATHER_LABELS[settings.weather] + (settings.weather === 'auto' ? ` (${WEATHER[activeWeather()].label})` : '');
    $('chimeVal').textContent = settings.chime ? 'On' : 'Off';
  },
};

function cycle(list, cur, dir) { return list[(list.indexOf(cur) + dir + list.length) % list.length]; }

function buildTaskList() {
  const ul = $('taskList');
  ul.innerHTML = '';
  for (const [id, t] of Object.entries(TASKS)) {
    const li = document.createElement('button');
    li.className = 'task';
    li.innerHTML = `<span class="task-name">${t.name}</span><span class="task-blurb">${t.blurb}</span><span class="task-dur">25 min focus · 5 min break</span>`;
    li.onclick = () => { UI.close(); Actions.chooseTask(id); };
    ul.appendChild(li);
  }
}

function wireUI() {
  buildTaskList();
  $('btnTasks').onclick = () => UI.open('tasks');
  $('btnSettings').onclick = () => UI.open('settings');
  document.querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => UI.close()));
  $('timePrev').onclick = () => { settings.time = cycle(TIME_ORDER, settings.time, -1); saveSettings(); UI.sync(); };
  $('timeNext').onclick = () => { settings.time = cycle(TIME_ORDER, settings.time, 1); saveSettings(); UI.sync(); };
  $('weatherPrev').onclick = () => { settings.weather = cycle(WEATHER_ORDER, settings.weather, -1); saveSettings(); UI.sync(); };
  $('weatherNext').onclick = () => { settings.weather = cycle(WEATHER_ORDER, settings.weather, 1); saveSettings(); UI.sync(); };
  $('chimeToggle').onclick = () => { settings.chime = !settings.chime; saveSettings(); UI.sync(); if (settings.chime) chime(); };
  $('startBtn').onclick = Actions.start;
  $('pauseBtn').onclick = Actions.togglePause;
  $('skipBtn').onclick = Actions.skip;
  $('campBtn').onclick = Actions.home;
  $('btnMini').onclick = () => Desk.toggleMini();
  $('btnMin').onclick = () => Desk.minimize();
  $('btnClose').onclick = () => Desk.close();
  Desk.onMini((on) => document.body.classList.toggle('mini', on));
  window.addEventListener('keydown', (e) => {
    if (e.key === ' ') { e.preventDefault(); if (game.screen === 'task') Actions.togglePause(); }
    else if (e.key === 'm' || e.key === 'M') Desk.toggleMini();
    else if (e.key === 'Escape') { if (UI.panel) UI.close(); }
  });
  UI.sync();
}

wireUI();
frame();
