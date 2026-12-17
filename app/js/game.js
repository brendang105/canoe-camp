'use strict';
// State machine, timer, HUD and UI wiring.

const params = new URLSearchParams(location.search);
const SPEED = Math.max(1, Number(params.get('speed')) || 1); // dev only: FT_SPEED=60 runs a 25 min focus in 25 s
const TEST = params.has('test');                             // test only (npm run camps): click a camp on the map to look at it
const Desk = window.desk || { toggleMini: async () => false, close() {}, minimize() {}, attention() {}, onMini() {} };

// Timer lengths come from settings (minutes); a change applies from the next phase.
const DUR = { get focus() { return settings.focusMin * 60; }, get short() { return settings.shortMin * 60; }, get long() { return settings.longMin * 60; } };
const cycleLen = () => settings.cycle;   // focus sessions before the long break
const TIMER_STEPS = {
  focusMin: [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 60, 75, 90],
  shortMin: [1, 2, 3, 4, 5, 7, 10, 15],
  longMin: [5, 10, 15, 20, 25, 30, 45, 60],
  cycle: [1, 2, 3, 4, 5, 6, 8],
};
const VOL_STEPS = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1];
const TASKS = {
  shoreFishing: { name: 'Shore fishing', blurb: 'Cast from the granite point and watch the bobber.', scene: 'fish', breakLabel: 'Walking back', fishing: 'shore', notAt: ['newton', 'pipestone', 'jackfish'] },
  hammock: { name: 'Hammock reading', blurb: 'Lie back in the hammock between two red pines and read. Nap on the break.', scene: 'hammock', breakScene: 'hammock', breakLabel: 'Napping in the hammock', reads: true, at: ['newton'] },
  stormWatch: { name: 'Sitting out the storm', blurb: 'A thunderstorm is coming across the bay. Rig the tarp on the ledge and sit it out with a hot drink. On the break the storm moves off.', scene: 'storm', breakScene: 'storm', breakLabel: 'The storm moving off', still: true, at: ['pipestone'] },
  stargazing: { name: 'Stargazing', blurb: 'Lie back on a pad on the grassy rise and watch the sky over the wild rice: the Milky Way, and a meteor now and then. Northern lights on the break. Best on a clear night.', scene: 'stars', breakScene: 'stars', breakLabel: 'Sitting up with a mug', still: true, at: ['jackfish'] },
  canoeFishing: { name: 'Canoe fishing', blurb: 'Drift off the point with a line out and the loons for company.', scene: 'canoe', breakScene: 'canoe', breakLabel: 'Paddling back', fishing: 'canoe' },
  paddling: { name: 'Paddling', blurb: 'Paddle down the lake past islands and lily pads; drift on the break. One focus session takes you to the next portage or campsite.', scene: 'paddle', breakScene: 'paddle', breakLabel: 'Drifting', paddles: true },
  portaging: { name: 'Portaging', blurb: 'Carry over the portage in one focus session: canoe across, walk back, packs across. Rest on the trail, or at the put-in once you are over.', scene: 'portage', breakScene: 'portage', breakLabel: 'Resting', portages: true },
  cooking: { name: 'Cooking', blurb: 'Fry your latest catch on the grate, then eat by the fire.', scene: 'cook', breakScene: 'cook', breakLabel: 'Eating', cooks: true },
};

// ---------- settings ----------
const SETTINGS_KEY = 'canoeCamp.settings.v1';
const settings = Object.assign({ time: 'auto', weather: 'auto', timerHud: 'show', chime: true, focusMin: 25, shortMin: 5, longMin: 15, cycle: 4, ambience: 0.6, paddle: 1 },
  JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}'));
const saveSettings = () => store(SETTINGS_KEY, JSON.stringify(settings));

// ---------- cooler: fish you caught, waiting to be cooked (newest last) ----------
const COOLER_KEY = 'canoeCamp.cooler.v1';
const cooler = JSON.parse(localStorage.getItem(COOLER_KEY) || '[]');
const saveCooler = () => store(COOLER_KEY, JSON.stringify(cooler.slice(-12)));
const dishName = (fish) => (fish ? FISH[fish].name : 'Potatoes and onions');

// ---------- journal: every catch (and skunked session), plus distance paddled ----------
const JOURNAL_KEY = 'canoeCamp.journal.v1';
const journal = Object.assign({ catches: [], km: 0 }, JSON.parse(localStorage.getItem(JOURNAL_KEY) || '{}'));
const saveJournal = () => { journal.catches = journal.catches.slice(-1000); store(JOURNAL_KEY, JSON.stringify(journal)); };
const FISH_SIZE = { walleye: [13, 27], smallmouth: [10, 20], pike: [18, 40], laketrout: [16, 32] };   // inches
const rollLength = (f) => { const [a, b] = FISH_SIZE[f]; return Math.round((a + (b - a) * Math.pow(Math.random(), 1.8)) * 2) / 2; };
const fmtIn = (n) => n + '"';
const fmtKm = (km) => km.toFixed(km < 10 ? 1 : 0) + ' km';
function logCatch(f, where) {
  const h = activeHour(), wx = activeWeather();
  const e = { f, at: Date.now(), where, wx, tod: h >= 22 || h < 4.8 ? 'night' : h < 7.5 ? 'dawn' : h < 18.5 ? 'day' : h < 20.5 ? 'golden' : 'dusk' };
  if (f) e.in = rollLength(f);
  journal.catches.push(e); saveJournal();
  return e;
}

// ---------- trips, and where you last were ----------
// The start menu lists the trips. There's one so far; each new one gets an entry here (and its own save file,
// see main.js), and the menu leaves room for more.
const TRIPS = [
  { id: 'boundary-waters', name: 'Boundary Waters', route: 'Fall Lake to Jackfish Bay · four lakes, three portages' },
];
const TRIP_SLOTS = 3;                                        // cards on the menu: the trips, then "more to come"
// Where you were last time (read before this visit writes over it): for the menu's "last played".
const PROFILE_KEY = 'canoeCamp.profile';
const lastVisit = (() => { try { return JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null'); } catch (_) { return null; } })();
// Note where you are now, whenever it changes (and every few minutes while you're playing, for the time).
let whereNoted = '', whereNotedAt = 0;
function noteWhere() {
  if (game.screen === 'title' || campPreview != null) return;        // the menu and the test preview aren't "being there"
  const doing = game.screen === 'task' ? TASKS[game.task].name : 'At camp';
  const sig = tripWhere().text + '|' + doing;
  if (sig === whereNoted && Date.now() - whereNotedAt < 5 * 60 * 1000) return;
  whereNoted = sig; whereNotedAt = Date.now();
  store(PROFILE_KEY, JSON.stringify({ trip: 'boundary-waters', where: tripWhere().text, doing, stop: Trip.stop.name, at: new Date().toISOString() }));
}
const fmtWhen = (iso) => {
  const d = new Date(iso);
  if (isNaN(d)) return '';
  const today = new Date(), y = new Date(today); y.setDate(today.getDate() - 1);
  const time = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  if (d.toDateString() === today.toDateString()) return 'today, ' + time;
  if (d.toDateString() === y.toDateString()) return 'yesterday, ' + time;
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ', ' + time;
};

// ---------- game state ----------
const game = {
  screen: 'title',     // 'title' (the start menu) | 'home' (at camp) | 'task'
  task: null,
  phase: 'ready',      // 'ready' | 'focus' | 'short' | 'long'
  running: false, paused: false,
  endAt: 0, remain: DUR.focus,
  count: 0,            // focus sessions finished in this cycle
  catch: null,
  catchIn: 0,          // length of the latest catch, inches
  km: 0,               // paddling: distance this trip
  dish: undefined,     // cooking: the fish in the pan (null = potatoes and onions)
};

const SCENES = { camp: CampScene, fish: FishScene, canoe: CanoeScene, trail: TrailScene, cook: CookScene, paddle: PaddleScene, portage: PortageScene, landing: LandingScene, hammock: HammockScene, storm: StormScene, stars: StargazingScene };
// Each stop can bring its own scenes; anything it doesn't have comes from Fall Lake's.
const STOP_SCENES = {
  newton: { camp: NewtonCampScene, canoe: NewtonCanoeScene, cook: NewtonCookScene, paddle: NewtonPaddleScene },
  pipestone: { camp: PipestoneCampScene, canoe: PipestoneCanoeScene, cook: PipestoneCookScene, paddle: PipestonePaddleScene },
  jackfish: { camp: JackfishCampScene, canoe: JackfishCanoeScene, cook: JackfishCookScene, paddle: JackfishPaddleScene },
};
let campPreview = null;                                      // test only: a stop index to look at; never moves you on the trip
const stopHere = () => (campPreview != null ? STOPS[campPreview] : Trip.stop).id;
// Paddling shows the lake you're paddling, which isn't always the camp you left: out on a water leg it's that
// leg's lake; at a portage landing or the trip's end, the stop you're at.
const lakeHere = () => {
  if (campPreview != null || !Trip.seg || Trip.seg.type !== 'water') return stopHere();
  const s = STOPS.find((st) => st.name === Trip.seg.lake);
  return s ? s.id : stopHere();
};
const sceneFor = (key) => (STOP_SCENES[key === 'paddle' ? lakeHere() : stopHere()] || {})[key] || SCENES[key];
const taskAt = (t, id) => (!t.at || t.at.includes(id)) && !(t.notAt && t.notAt.includes(id));
const taskHere = (t) => taskAt(t, stopHere());
// Camp tasks: everything but paddling and portaging. At each camp you finish one focus session of each
// before you can paddle on. campToDo() lists the ones left ([] once you're on your way).
const campTask = (t) => !t.paddles && !t.portages;
const campToDo = () => (Trip.atCamp ? Object.keys(TASKS).filter((id) => campTask(TASKS[id]) && taskAt(TASKS[id], Trip.stop.id) && !Trip.did.includes(id)) : []);
const taskNames = (ids) => ids.map((id) => TASKS[id].name).join(', ');
// a camp task's focus session finished (the timer ran out, at real speed): tick it off at this camp
function campTaskDone(id) {
  if (!campTask(TASKS[id]) || campPreview != null || Trip.did.includes(id)) return;
  const left = campToDo().length;
  Trip.markDone(id);
  if (left && !campToDo().length) Trip.events.push({ text: `Everything done at ${Trip.stop.name}. Paddle on when you're ready`, at: Date.now() });
}
function currentScene() {
  if (game.screen !== 'task') return { scene: sceneFor('camp'), mode: 'idle' };   // the start menu sits over the camp
  const task = TASKS[game.task];
  if (game.phase === 'long') return { scene: sceneFor('camp'), mode: 'sleep', hour: TIME_PRESETS.night };
  if (task.portages) {
    // the trail while you're carrying (or resting on it), the put-in once you're across
    const p = Trip.portageHere;
    PortageScene.kitId = LandingScene.kitId = p ? p.id : 'newton';
    return { scene: Trip.putIn ? LandingScene : PortageScene };
  }
  if (game.phase === 'short') return { scene: sceneFor(task.breakScene || 'trail') };
  return { scene: sceneFor(task.scene) };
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
  if (p === 'focus') { game.len = game.remain; game.moved = 0; }   // the trip moves one segment per whole focus session
  if (p === 'short') TrailScene.scroll = 0;
  wakeHud();
  if (p === 'focus' && TASKS[game.task] && TASKS[game.task].cooks) game.dish = cooler.length ? cooler[cooler.length - 1] : null;
  // across the portage already: the next focus is loading up and paddling on
  if (p === 'focus' && TASKS[game.task] && TASKS[game.task].portages && acrossPortage()) paddleOn();
  UI.sync();
}

// The portage is behind you and the canoe is in the water: nothing left to carry.
const acrossPortage = () => !Trip.carry() && !!Trip.seg && Trip.seg.type === 'water';
function paddleOn() {
  game.task = 'paddling';
  Trip.events.push({ text: `Loaded up. Paddling on ${Trip.seg.lake}`, at: Date.now() });
  UI.sync();
}

// Paddling or portaging moves you along the trip by n focus sessions (1 = a whole one).
function travel(n) {
  const t = TASKS[game.task];
  if (t.paddles) {
    if (campToDo().length) return;                                  // still at camp with tasks to do: you're not going anywhere
    const km = Trip.paddle(n);                                    // the km are for show: each segment takes one session
    game.km += km; journal.km += km;
    if (km && Math.floor(journal.km * 10) !== Math.floor((journal.km - km) * 10)) saveJournal();   // every 100 m
  } else if (t.portages && Trip.carry()) {
    Trip.portage(n);
    if (!Trip.carry()) UI.sync();                                   // just got across: offer "Paddle on"
  }
}

// natural: the timer ran out (not skipped)
function phaseDone(natural = false) {
  if (settings.chime) chime();
  Desk.attention();
  if (game.phase === 'focus') {
    // a whole session done: make sure it counts as one full segment (the tick can fall a hair short, or
    // miss time while the computer slept). Skipping doesn't, and neither does the dev speed-up.
    if (natural && SPEED === 1 && game.moved < 1) { travel(1 - game.moved); game.moved = 1; }
    if (natural && SPEED === 1) campTaskDone(game.task);           // a skipped or sped-up session doesn't tick a task off
    game.count++;
    if (TASKS[game.task].cooks) {
      game.catch = game.dish;                      // what's on your plate for the break
      const ci = game.dish ? cooler.lastIndexOf(game.dish) : -1;
      if (ci >= 0) { cooler.splice(ci, 1); saveCooler(); }
    } else if (TASKS[game.task].fishing) {
      game.catch = rollCatch();
      game.catchIn = logCatch(game.catch, TASKS[game.task].fishing).in || 0;
      if (game.catch) { cooler.push(game.catch); saveCooler(); }
    }
    startPhase(game.count >= cycleLen() ? 'long' : 'short');
  } else {
    if (game.phase === 'long') game.count = 0;
    game.phase = 'ready';
    game.running = false;
    game.remain = DUR.focus;
    UI.sync();
  }
}

const Actions = {
  chooseTask(id) { HudCover.reset(); game.screen = 'task'; game.task = id; game.count = 0; game.catch = null; game.km = 0; startPhase('focus'); },
  start() { if (game.screen === 'task' && game.phase === 'ready') startPhase('focus'); },
  togglePause() {
    if (!game.running) return Actions.start();
    game.paused = !game.paused;
    if (!game.paused) game.endAt = Date.now() + (game.remain * 1000) / SPEED;
    UI.sync();
  },
  skip() { if (game.running) phaseDone(); },
  // at the put-in: carry on as paddling without losing the session
  paddleOn() { if (game.screen === 'task' && TASKS[game.task].portages && acrossPortage()) paddleOn(); },
  home() { game.screen = 'home'; game.running = false; game.paused = false; game.phase = 'ready'; game.count = 0; UI.sync(); },
  // the start menu, and on from it to the trip's camp
  toTitle() { if (game.screen === 'home') { UI.close(); game.screen = 'title'; buildTripList(); UI.sync(); } },
  continueTrip() { if (game.screen === 'title') { game.screen = 'home'; UI.close(); noteWhere(); } },
};

// timer runs on its own interval so it keeps going while the window is hidden
let lastTick = Date.now();
setInterval(() => {
  // real seconds only: the dev speed-up shortens the timer but never moves you along the trip faster
  const now = Date.now(), real = Math.min(5, (now - lastTick) / 1000);
  lastTick = now;
  if (game.screen !== 'task' || !game.running || game.paused) return;
  if (game.phase === 'focus') { const n = real / game.len; game.moved += n; travel(n); }
  game.remain = Math.max(0, ((game.endAt - Date.now()) * SPEED) / 1000);
  if (game.remain <= 0) phaseDone(true);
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

// ---------- ambience: follows the scene; keeps playing while the window is minimized ----------
setInterval(() => {
  const { scene, mode, hour } = currentScene();
  Ambience.update({ scene: scene.id, mode, phase: game.phase, running: game.running && !game.paused, hour: activeHour(hour),
    wx: scene.wx || activeWeather(), vol: settings.ambience, paddleVol: settings.paddle, clock: tSec, visible: !document.hidden, extra: scene.audio ? scene.audio(game) : null });
}, 250);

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
// "Timer on screen" can let the timer box slip out of the way while you keep still: it fades, or leaves
// drift down over it, or chickadees land on a twig in front of it (hudcover.js). Moving the mouse over the
// window brings it back. It stays in view while paused, before you start, and for the last minute. Under
// the open sky (stargazing) there's nothing to cover it, so leaves and chickadees just fade it.
const HUD_STYLES = ['show', 'fade', 'leaves', 'birds'];
const HUD_LABELS = { show: 'Always', fade: 'Fades away', leaves: 'Leaves', birds: 'Chickadees' };
const HUD_STILL = 4;                                            // seconds of stillness before it goes
let hudWoke = Date.now();
function wakeHud() { hudWoke = Date.now(); }
const hudHeld = () => game.phase === 'ready' || game.paused || game.remain <= 60;
const hudIdle = () => (Date.now() - hudWoke) / 1000;
function hudStyle(scene) {
  const s = HUD_STYLES.includes(settings.timerHud) ? settings.timerHud : 'show';
  return (s === 'leaves' || s === 'birds') && scene && scene.openSky ? 'fade' : s;
}
function hudAlpha(style) {
  if (style !== 'fade' || hudHeld()) return 1;
  return hudIdle() < HUD_STILL ? 1 : Math.max(0, 1 - (hudIdle() - HUD_STILL) / 1.5);
}
const fmt = (s) => { s = Math.ceil(s); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };

function drawHUD(ctx, L, t, dt = 1 / 12, scene = currentScene().scene) {
  const cream = '#f3ead6', dim = 'rgba(243,234,214,0.75)';
  if (game.screen === 'title') return;                         // the start menu says it all
  if (game.screen === 'home') {
    const label = (settings.time === 'auto' ? '' : TIME_LABELS[settings.time] + ' · ') + WEATHER[activeWeather()].label;
    if (campPreview != null) drawText(ctx, `Test preview · ${STOPS[campPreview].name} camp`, 6, 6, '#e8b04a');
    else drawText(ctx, tripWhere().text, 6, 6, cream);
    drawNotice(ctx, cream);
    drawText(ctx, label, 6, 13, dim);
    return;
  }
  const task = TASKS[game.task];
  const title = game.phase === 'short' ? 'Break' : game.phase === 'long' ? 'Long break' : task.name;
  let sub;
  if (game.phase === 'focus' || game.phase === 'ready') sub = `Focus ${Math.min(game.count + 1, cycleLen())}/${cycleLen()}` + (task.cooks && game.dish !== undefined ? ` · ${dishName(game.dish)}` : '') + (task.paddles ? ` · ${paddleWhere()}` : '') + (task.portages ? ` · ${portageWhere()}` : '');
  else if (game.phase === 'short') sub = task.portages ? portageRest() : task.reads || task.still ? task.breakLabel : `${task.breakLabel} · ${task.cooks ? dishName(game.catch) : task.paddles ? fmtKm(game.km) + ' paddled' : game.catch ? FISH[game.catch].name + ' ' + fmtIn(game.catchIn) : 'skunked'}`;
  else sub = 'Night at camp';
  if (game.phase === 'ready') sub = 'Ready · ' + sub;
  drawNotice(ctx, cream);
  const style = hudStyle(scene), covered = style === 'leaves' || style === 'birds';
  if (covered) HudCover.update(dt, !hudHeld() && hudIdle() > HUD_STILL, style, t);
  const a = covered ? 1 - 0.45 * HudCover.amt : hudAlpha(style);   // the box dims a little under a cover
  if (a > 0) drawTimerBox(ctx, t, title, sub, a);
  if (covered) HudCover.draw(ctx, L, t);
}

function drawTimerBox(ctx, t, title, sub, a) {
  const cream = '#f3ead6', dim = 'rgba(243,234,214,0.75)';
  ctx.save(); ctx.globalAlpha = a;
  const timeStr = fmt(game.phase === 'ready' ? DUR.focus : game.remain);
  const tw = textWidth(timeStr, true, 2);
  ctx.fillStyle = 'rgba(10,12,16,0.32)';
  ctx.fillRect(160 - Math.max(tw, textWidth(sub)) / 2 - 6, 3, Math.max(tw, textWidth(sub)) + 12, 36);
  drawText(ctx, title, 160, 6, dim, { align: 'center' });
  const blink = game.paused && Math.floor(t * 2) % 2 === 0;
  if (!blink) drawText(ctx, timeStr, 160, 13, cream, { big: true, scale: 2, align: 'center' });
  drawText(ctx, game.paused ? 'Paused' : sub, 160, 31, dim, { align: 'center' });
  // session pips
  const n = cycleLen();
  for (let i = 0; i < n; i++) rect(ctx, 160 - n * 3 + i * 6 + 1, 41, 4, 2, i < game.count ? '#e8b04a' : 'rgba(243,234,214,0.3)');
  ctx.restore();
}

// trip lines for the HUD
function paddleWhere() {
  const s = Trip.seg;
  if (!s) return `${Trip.stop.name} · trip done`;
  if (s.type === 'portage') return `at the ${s.short} landing`;
  const todo = campToDo().length;
  if (todo) return `at camp · ${todo} task${todo > 1 ? 's' : ''} to do first`;
  return `${Trip.kmLeft().toFixed(1)} km to ${s.arrive != null ? 'camp' : s.to.replace('the ', '')}`;
}
function portageWhere() {
  const c = Trip.carry();
  if (c) return `${c.label} · ${c.rodsLeft} rods`;
  const p = Trip.putIn;
  return p ? (p.falls ? `below ${p.short}` : `on ${ROUTE[Trip.index].lake}`) + ' · across!' : 'no portage here';
}
// where you are on the trip, for the camp screen: at a campsite, or somewhere between
function tripWhere() {
  const s = Trip.seg, done = Trip.state.done, prev = ROUTE[Trip.index - 1];
  if (!s) return { camp: true, text: `Camp · ${Trip.stop.name}` };
  const p = Trip.putIn;
  if (p) return { camp: false, text: p.falls ? `Below ${p.short} · paddle on` : `On ${s.lake} · paddle on` };
  if (s.type === 'portage') {
    const c = Trip.carry();
    return { camp: false, text: c.index === 0 && c.frac < 0.01 ? `At the ${s.short} landing` : `${s.short} portage · ${c.label.toLowerCase()} next` };
  }
  if (done < 0.02 && (Trip.index === 0 || (prev && prev.arrive != null))) return { camp: true, text: `Camp · ${Trip.stop.name}` };
  return { camp: false, text: `${s.lake} · ${Trip.kmLeft().toFixed(1)} km to ${s.arrive != null ? 'camp' : s.to.replace('the ', '')}` };
}
function portageRest() {
  const p = Trip.putIn, c = Trip.carry();
  if (p) return p.falls ? `Resting below ${p.short}` : `Resting on ${ROUTE[Trip.index].lake}`;
  return c ? `Resting on the trail · ${c.label.toLowerCase()} next` : 'Resting';
}
// a short message when you reach a landing, cross a portage or make camp
function drawNotice(ctx, col) {
  const ev = Trip.events;
  while (ev.length && Date.now() - ev[0].at > 7000) ev.shift();
  if (!ev.length) return;
  const e = ev[ev.length - 1], k = Math.min(1, (7000 - (Date.now() - e.at)) / 1000);
  const w = textWidth(e.text) + 12, y = game.screen === 'home' ? 160 : 48;
  ctx.globalAlpha = k;
  ctx.fillStyle = 'rgba(10,12,16,0.45)'; ctx.fillRect(160 - w / 2, y - 3, w, 11);
  drawText(ctx, e.text, 160, y, '#e8b04a', { align: 'center' });
  ctx.globalAlpha = 1;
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
  const L = getLight(activeHour(hour), scene.wx || activeWeather());   // a scene can bring its own weather (Pipestone's storm)
  const layers = getLayers(scene, L);
  if (scene.update) scene.update(dt, game.running && game.phase === 'focus' && !game.paused);
  if (scene.st && scene.st.castEvent) {                          // the camper just cast: the reel, then the lure landing
    scene.st.castEvent = false;
    Ambience.cast(CAST_FLIGHT, Math.max(-0.6, Math.min(0.6, (scene.st.tx / W) * 2 - 1)));
  }
  scene.draw(ctx, layers, L, tSec, mode || game, dt);           // camp scenes get their mode ('idle' or 'sleep'), the rest the game
  drawHUD(ctx, L, tSec, dt, scene);
}

// ---------- DOM UI ----------
const $ = (id) => document.getElementById(id);
const UI = {
  panel: null,
  open(name) { this.panel = name; this.sync(); },
  close() { this.panel = null; this.sync(); },
  sync() {
    const home = game.screen === 'home', task = game.screen === 'task';
    $('titleMenu').hidden = game.screen !== 'title' || !!this.panel;
    document.body.dataset.screen = game.screen;
    document.body.dataset.phase = game.phase;
    $('homeMenu').hidden = !home || !!this.panel;
    $('tasksPanel').hidden = this.panel !== 'tasks';
    $('settingsPanel').hidden = this.panel !== 'settings';
    $('journalPanel').hidden = this.panel !== 'journal';
    $('btnJournal').hidden = !home || !!this.panel;
    $('mapPanel').hidden = this.panel !== 'map';
    $('btnMap').hidden = !home || !!this.panel;
    $('taskControls').hidden = !task || !!this.panel;                    // settings can open over a task; the bar steps aside
    $('startBtn').hidden = !task || game.phase !== 'ready';
    $('startBtn').textContent = `Start focus ${Math.min(game.count + 1, cycleLen())}/${cycleLen()}`;
    $('pauseBtn').textContent = game.paused ? 'Resume' : 'Pause';
    $('pauseBtn').disabled = !game.running;
    $('skipBtn').disabled = !game.running;
    $('paddleOnBtn').hidden = !task || !TASKS[game.task] || !TASKS[game.task].portages || !acrossPortage();
    $('timeVal').textContent = TIME_LABELS[settings.time];
    $('weatherVal').textContent = WEATHER_LABELS[settings.weather] + (settings.weather === 'auto' ? ` (${WEATHER[activeWeather()].label})` : '');
    $('chimeVal').textContent = settings.chime ? 'On' : 'Off';
    $('hudVal').textContent = HUD_LABELS[settings.timerHud] || HUD_LABELS.show;
    $('focusVal').textContent = `${settings.focusMin} min`;
    $('shortVal').textContent = `${settings.shortMin} min`;
    $('longVal').textContent = `${settings.longMin} min`;
    $('cycleVal').textContent = `${settings.cycle} session${settings.cycle === 1 ? '' : 's'}`;
    $('ambVal').textContent = settings.ambience > 0 ? `${Math.round(settings.ambience * 100)}%` : 'Off';
    $('paddleVol').value = Math.round(settings.paddle * 100);
    $('paddleVal').textContent = settings.paddle > 0 ? `${Math.round(settings.paddle * 100)}%` : 'Off';
  },
};

function cycle(list, cur, dir) { return list[(list.indexOf(cur) + dir + list.length) % list.length]; }

function buildTaskList() {
  const ul = $('taskList');
  ul.innerHTML = '';
  for (const [id, t] of Object.entries(TASKS)) {
    if (!taskHere(t)) continue;                                // Newton's hammock and Pipestone's rock take the place of shore fishing there
    const li = document.createElement('button');
    li.className = 'task';
    // trip-aware notes: where paddling will take you, and whether there's a portage to carry
    let note = '', off = false;
    if (t.at) note = `Only at ${t.at.map((s) => STOPS.find((p) => p.id === s).name).join(', ')}.`;
    if (t.paddles) note = Trip.complete ? `Trip complete at ${Trip.stop.name}. Start a new one from the map.` : Trip.seg.type === 'portage' ? `You're at the ${Trip.seg.name} landing; portage to go on.` : `Now: ${Trip.status()}.`;
    // at camp: each camp task once before you leave
    const todo = campToDo();
    if (t.paddles && todo.length) { off = true; note = `Before you paddle on from ${Trip.stop.name}, finish one session of each: ${taskNames(todo)}.`; }
    if (campTask(t) && Trip.atCamp && campPreview == null) note = (note ? note + ' ' : '') + (Trip.did.includes(id) ? `Done at this camp.` : `To do before you paddle on.`);
    if (t.portages) {
      const p = Trip.portageHere, s = Trip.seg;
      if (Trip.carry()) note = `Now: ${Trip.seg.name}, ${Trip.seg.rods} rods.`;
      else if (p) { off = true; note = `You're across the ${p.name}. Paddle on to ${Trip.seg.lake}.`; }
      else { off = true; note = !s ? 'Trip complete; no portages left.' : `Paddle to the next portage first: ${Trip.kmLeft().toFixed(1)} km to ${s.arrive != null ? 'camp on ' + STOPS[s.arrive].name : s.to}.`; }
    }
    li.append(el('span', 'task-name', t.name), el('span', 'task-blurb', t.blurb));
    if (note) li.append(el('span', 'task-note', note));
    li.append(el('span', 'task-dur', `${settings.focusMin} min focus · ${settings.shortMin} min break`));
    li.disabled = off;
    li.onclick = () => { if (off) return; UI.close(); Actions.chooseTask(id); };
    ul.appendChild(li);
  }
}

// ---------- catch log ----------
const TOD_LABEL = { dawn: 'dawn', day: 'day', golden: 'golden hour', dusk: 'dusk', night: 'night' };
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function buildJournal() {
  const all = journal.catches, fish = all.filter((c) => c.f), skunks = all.length - fish.length;
  $('journalStats').textContent = `${fish.length} fish · ${skunks} skunked · ${fmtKm(journal.km)} paddled`;
  const best = $('journalBest'), list = $('journalList');
  best.replaceChildren(); list.replaceChildren();
  if (!fish.length) best.appendChild(el('p', 'jempty', 'No fish yet. Try shore or canoe fishing.'));
  for (const f of Object.keys(FISH)) {
    const mine = fish.filter((c) => c.f === f);
    if (!mine.length) continue;
    const top = mine.reduce((a, b) => (b.in > a.in ? b : a));
    const row = el('div');
    row.append(el('span', null, `${FISH[f].name} ×${mine.length}`), el('span', null, `${top.in}″ · ${new Date(top.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`));
    best.appendChild(row);
  }
  const recent = all.slice(-30).reverse();
  if (!recent.length) list.appendChild(el('p', 'jempty', 'Nothing logged yet.'));
  for (const c of recent) {
    const li = el('li', c.f ? null : 'skunk');
    const when = new Date(c.at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    const what = c.f ? `${FISH[c.f].name} · ${c.in}″` : 'Skunked';
    const where = `${c.where === 'canoe' ? 'from the canoe' : 'from shore'} · ${TOD_LABEL[c.tod] || c.tod} · ${(WEATHER[c.wx] ? WEATHER[c.wx].label : c.wx).toLowerCase()}`;
    li.append(el('span', null, `${what}, ${where}`), el('span', 'when', when));
    list.appendChild(li);
  }
}

// ---------- trip map ----------
let mapHi = null;
function buildMap() {
  const s = Trip.seg, list = $('mapLegs');
  $('mapStatus').textContent = (Trip.complete ? `Trip complete: camped on ${Trip.stop.name}.` : `Now: ${Trip.status()}.`) + (Trip.trips ? ` Trips finished: ${Trip.trips}.` : '')
    + (campToDo().length ? ` Before you paddle on: ${taskNames(campToDo())}.` : '');
  list.replaceChildren();
  const add = (cls, label, what, hi) => {
    const li = el('li', cls);
    li.append(el('span', null, label), el('span', 'what', what));
    li.onmouseenter = () => (mapHi = hi);
    li.onmouseleave = () => (mapHi = null);
    list.appendChild(li);
  };
  add('camp' + (Trip.index > 0 || Trip.state.done > 0 ? ' done' : ''), `Camp on ${STOPS[0].name}`, 'start', 'camp:0');
  ROUTE.forEach((r, i) => {
    const state = i < Trip.index || Trip.complete ? 'done' : i === Trip.index ? 'here' : '';
    if (r.type === 'portage') {
      const c = i === Trip.index ? Trip.carry() : null;
      add(state, r.name, c ? `${c.label.toLowerCase()} · ${c.rodsLeft} rods left` : `${r.rods} rods${r.falls ? ' · falls' : ' · swamp'}`, i);
    } else {
      const left = i === Trip.index ? ` · ${Trip.kmLeft().toFixed(1)} left` : '';
      add(state, `Paddle ${r.lake}`, `${r.km.toFixed(1)} km${left}`, i);
      if (r.arrive != null) add('camp' + (i < Trip.index || Trip.complete ? ' done' : ''), `Camp on ${STOPS[r.arrive].name}`, i < Trip.index || Trip.complete ? 'camped' : '', 'camp:' + r.arrive);
    }
  });
  $('btnNewTrip').hidden = !Trip.complete;
  if (TEST) {
    $('mapStatus').textContent += campPreview != null ? ` Test: previewing ${STOPS[campPreview].name}. Click it again to go back.` : ' Test: click a camp to preview it.';
    list.querySelectorAll('li.camp').forEach((li, i) => { li.style.cursor = 'pointer'; li.onclick = () => previewCamp(i); });
  }
}
function openMap() { buildMap(); UI.open('map'); }

// ---------- the start menu ----------
function buildTripList() {
  const list = $('tripList');
  list.innerHTML = '';
  for (const t of TRIPS) {
    const fresh = !lastVisit && !whereNoted && Trip.index === 0 && Trip.state.done === 0 && !Trip.trips;
    const b = document.createElement('button');
    b.className = 'trip';
    const add = (cls, text) => { if (!text) return; const s = document.createElement('span'); s.className = cls; s.textContent = text; b.appendChild(s); };
    add('trip-name', t.name);
    add('trip-route', t.route + (Trip.trips ? ` · trip ${Trip.trips + 1}` : ''));
    add('trip-where', fresh ? 'Not started yet: you put in at Fall Lake' : Trip.complete ? `Trip complete at ${Trip.stop.name}` : tripWhere().text);
    if (!fresh && !whereNoted && lastVisit && lastVisit.at) add('trip-when', `Last here ${fmtWhen(lastVisit.at)}` + (lastVisit.doing && lastVisit.doing !== 'At camp' ? ` · ${lastVisit.doing.toLowerCase()}` : ''));
    add('trip-go', fresh ? 'Start ▶' : 'Continue ▶');
    b.onclick = Actions.continueTrip;
    list.appendChild(b);
  }
  for (let i = TRIPS.length; i < TRIP_SLOTS; i++) {
    const d = document.createElement('div');
    d.className = 'trip empty';
    d.textContent = 'More trips to come';
    list.appendChild(d);
  }
  const note = $('saveNote');
  note.innerHTML = '';
  if (SaveFiles && SaveFiles.ok) {
    note.append('Saved in ' + SaveFiles.dir + ' ');
    const open = document.createElement('button');
    open.textContent = 'Open folder';
    open.onclick = () => SaveFiles.open();
    note.appendChild(open);
  } else note.textContent = SaveFiles ? 'The save folder could not be made: progress is kept in the app only.' : 'Browser preview: progress is kept in this browser only.';
}
// test only: look at another stop's camp and tasks. The trip itself doesn't change.
function previewCamp(i) {
  campPreview = i === campPreview || i === Trip.state.stop ? null : i;
  buildMap(); buildTaskList(); UI.sync();
}
const campOnMap = (ev) => {
  const c = $('mapCanvas'), b = c.getBoundingClientRect(), mx = ((ev.clientX - b.left) / b.width) * TripMap.W, my = ((ev.clientY - b.top) / b.height) * TripMap.H;
  let best = null, bd = 9;
  TripMap.CAMPS.forEach(([x, y], i) => { const d = Math.hypot(mx - x, my - (y + 2)); if (d < bd) { bd = d; best = i; } });
  return best;
};
// the map canvas animates (the canoe bobs, you blink) only while the panel is open
setInterval(() => { if (UI.panel === 'map' && !document.hidden) TripMap.render($('mapCanvas'), performance.now() / 1000, mapHi ?? (campPreview != null ? 'camp:' + campPreview : null)); }, 1000 / 8);

function wireUI() {
  buildTaskList();
  $('btnTasks').onclick = () => { buildTaskList(); UI.open('tasks'); };
  $('btnSettings').onclick = () => UI.open('settings');
  $('btnTitle').onclick = Actions.toTitle;
  $('titleSettings').onclick = () => UI.open('settings');
  $('titleQuit').onclick = () => Desk.close();
  $('titleQuit').hidden = !window.desk;                              // nothing to quit in the browser preview
  $('btnJournal').onclick = () => { buildJournal(); UI.open('journal'); };
  $('btnMap').onclick = openMap;
  if (TEST) {
    const cv = $('mapCanvas');
    cv.addEventListener('mousemove', (ev) => { const i = campOnMap(ev); cv.style.cursor = i == null ? '' : 'pointer'; mapHi = i == null ? null : 'camp:' + i; });
    cv.addEventListener('mouseleave', () => { cv.style.cursor = ''; mapHi = null; });
    cv.addEventListener('click', (ev) => { const i = campOnMap(ev); if (i != null) previewCamp(i); });
  }
  $('btnNewTrip').onclick = () => { Trip.reset(); buildMap(); };
  document.querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => UI.close()));
  $('timePrev').onclick = () => { settings.time = cycle(TIME_ORDER, settings.time, -1); saveSettings(); UI.sync(); };
  $('timeNext').onclick = () => { settings.time = cycle(TIME_ORDER, settings.time, 1); saveSettings(); UI.sync(); };
  $('weatherPrev').onclick = () => { settings.weather = cycle(WEATHER_ORDER, settings.weather, -1); saveSettings(); UI.sync(); };
  $('weatherNext').onclick = () => { settings.weather = cycle(WEATHER_ORDER, settings.weather, 1); saveSettings(); UI.sync(); };
  $('chimeToggle').onclick = () => { settings.chime = !settings.chime; saveSettings(); UI.sync(); if (settings.chime) chime(); };
  $('hudPrev').onclick = () => { settings.timerHud = cycle(HUD_STYLES, settings.timerHud, -1); saveSettings(); wakeHud(); UI.sync(); };
  $('hudNext').onclick = () => { settings.timerHud = cycle(HUD_STYLES, settings.timerHud, 1); saveSettings(); wakeHud(); UI.sync(); };
  window.addEventListener('pointermove', wakeHud);   // the timer comes back while the mouse moves over the window
  const stepper = (id, key, steps) => {
    const go = (dir) => {
      const i = steps.indexOf(settings[key]), j = i < 0 ? steps.indexOf(steps.reduce((a, b) => (Math.abs(b - settings[key]) < Math.abs(a - settings[key]) ? b : a))) : i + dir;
      settings[key] = steps[Math.max(0, Math.min(steps.length - 1, j))];
      if (game.phase === 'ready') game.remain = DUR.focus;
      saveSettings(); UI.sync();
    };
    $(id + 'Prev').onclick = () => go(-1);
    $(id + 'Next').onclick = () => go(1);
  };
  stepper('focus', 'focusMin', TIMER_STEPS.focusMin);
  stepper('short', 'shortMin', TIMER_STEPS.shortMin);
  stepper('long', 'longMin', TIMER_STEPS.longMin);
  stepper('cycle', 'cycle', TIMER_STEPS.cycle);
  stepper('amb', 'ambience', VOL_STEPS);
  // paddling volume: 100% is the normal level; a sample stroke plays when you let go
  $('paddleVol').oninput = (e) => { settings.paddle = Number(e.target.value) / 100; saveSettings(); UI.sync(); };
  $('paddleVol').onchange = () => Ambience.previewPaddle(settings.paddle);
  // a browser tab only lets audio start after a click or key press
  for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, () => Ambience.unlock());
  $('startBtn').onclick = Actions.start;
  $('pauseBtn').onclick = Actions.togglePause;
  $('skipBtn').onclick = Actions.skip;
  $('campBtn').onclick = Actions.home;
  $('taskSettingsBtn').onclick = () => UI.open('settings');
  $('paddleOnBtn').onclick = Actions.paddleOn;
  $('btnMini').onclick = () => Desk.toggleMini();
  $('btnMin').onclick = () => Desk.minimize();
  $('btnClose').onclick = () => Desk.close();
  Desk.onMini((on) => document.body.classList.toggle('mini', on));
  window.addEventListener('keydown', (e) => {
    if (e.key === ' ') { e.preventDefault(); if (game.screen === 'task') Actions.togglePause(); }
    else if (e.key === 'm' || e.key === 'M') Desk.toggleMini();
    else if (e.key === 'Escape') { if (UI.panel) UI.close(); }
    else if (e.key === 'Enter' && game.screen === 'title' && !UI.panel && document.activeElement === document.body) Actions.continueTrip();
    else if ((e.key === 't' || e.key === 'T') && game.screen === 'home') { if (UI.panel === 'map') UI.close(); else if (!UI.panel) openMap(); }
    else if ((e.key === 'j' || e.key === 'J') && game.screen === 'home') { if (UI.panel === 'journal') UI.close(); else if (!UI.panel) { buildJournal(); UI.open('journal'); } }
  });
  UI.sync();
}

wireUI();
buildTripList();
// first run with save files: write what's here out to them, so the files exist from the start
if (SaveFiles) for (const k of [SETTINGS_KEY, 'canoeCamp.trip.v2', COOLER_KEY, JOURNAL_KEY, PROFILE_KEY]) { const v = localStorage.getItem(k); if (v != null) SaveFiles.write(k, v); }
setInterval(noteWhere, 2000);
frame();
