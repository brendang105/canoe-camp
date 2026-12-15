'use strict';
// Ambience, all synthesized with Web Audio (no recordings, so nothing to license):
// wind in the pines, lake lapping, rain and drips on the tarp, campfire crackle, the canister
// stove, the pan spitting, crickets, songbirds, loons, a barred owl, waterfalls, footsteps on the portage, the yoke
// creaking, green frogs and a beaver's tail slap. The exceptions are the paddle (four recorded strokes
// from EpicWizard's 'Water - Paddle Strokes' pack on Freesound, CC0, played in turn) and the rod cast
// (mwchristian95's 'Fishing Reel Cast W/ Splash' on Freesound, CC0).
// Ambience.update(state) runs a few times a second; each layer fades toward the mix for the
// current scene, time of day and weather, and one-off sounds are scheduled a little ahead.

const Ambience = (() => {
  let ac = null, master, verb, noise, brown;
  const bus = {}, env = {}, filt = {}, crickets = [];
  const next = {};                       // when each kind of event is due (audio clock)
  const R = Math.random;
  const expo = (mean) => -Math.log(1 - R()) * mean;
  let level = 0, paddleAt = 0, clockOffset = 0, stepAt = 0, lastSlap = 0;
  // recorded paddle strokes, played in this order; each is levelled to the same peak and lined up on its splash
  const STROKE_FILES = ['paddle_med_013', 'paddle_med_014', 'paddle_med_007', 'paddle_med_010'];
  const strokes = [];                    // { buf, onset (s), norm }
  let strokeIx = 0, PADDLE_REC = 0.35;
  // the recorded rod cast: the reel whirring out, then the lure landing; found in the file when it loads
  const CAST_FILE = 'rod_cast_725425';
  let castRec = null, CAST_REC = 1;     // { buf, whir (s), splash (s), whirAmp, splashAmp }: each part levelled on its own peak

  function noiseBuffer(sec, brownian) {
    const n = Math.floor(ac.sampleRate * sec), b = ac.createBuffer(2, n, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch);
      let last = 0;
      for (let i = 0; i < n; i++) {
        const w = R() * 2 - 1;
        if (brownian) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w * 0.5;
      }
      const drift = d[n - 1] - d[0];                    // remove the jump at the loop point
      for (let i = 0; i < n; i++) d[i] -= drift * (i / n);
    }
    return b;
  }
  function loopSource(buf) {
    const s = ac.createBufferSource();
    s.buffer = buf; s.loop = true;
    s.start(0, R() * buf.duration);
    return s;
  }
  function filter(type, freq, q = 0.7) { const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; return f; }
  function gain(v = 0) { const g = ac.createGain(); g.gain.value = v; return g; }
  function panner(p) { const s = ac.createStereoPanner(); s.pan.value = p; return s; }
  function chain(...n) { for (let i = 0; i < n.length - 1; i++) n[i].connect(n[i + 1]); return n[n.length - 1]; }
  function reverb(sec) {
    const n = Math.floor(ac.sampleRate * sec), b = ac.createBuffer(2, n, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (R() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
    const c = ac.createConvolver(); c.buffer = b; return c;
  }

  function init() {
    ac = new AudioContext();
    master = gain(0);
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -18; comp.ratio.value = 4;
    chain(master, comp, ac.destination);
    verb = reverb(3.2);
    chain(verb, gain(0.55), master);
    noise = noiseBuffer(6, false);
    brown = noiseBuffer(8, true);
    for (const k of ['wind', 'water', 'rain', 'tarp', 'fire', 'stove', 'sizzle', 'crickets', 'birds', 'loons', 'owl', 'paddle', 'falls', 'steps', 'frogs', 'thunder', 'cast']) { bus[k] = gain(0); bus[k].connect(master); }
    for (const k of ['birds', 'loons', 'owl', 'paddle', 'frogs', 'cast']) bus[k].connect(verb);
    bus.cast.gain.value = 1;                                     // the camper's own cast: only the master volume sets it
    // falls: a deep roar under a hiss of spray, swelling a little now and then
    env.falls = gain(0.8);
    chain(loopSource(brown), filter('lowpass', 750), gain(1.1), env.falls, bus.falls);
    chain(loopSource(noise), filter('bandpass', 2100, 0.5), gain(0.5), env.falls);       // these carry across the lake
    // wind: a low roar plus the hiss of needles, both gusting
    env.wind = gain(0.6); filt.wind = filter('lowpass', 500);
    chain(loopSource(brown), filt.wind, env.wind, bus.wind);
    env.pines = gain(0.5); filt.pines = filter('bandpass', 1100, 0.6);
    chain(loopSource(noise), filt.pines, gain(0.18), env.pines, bus.wind);
    // lake: low swells
    env.water = gain(0.2);
    chain(loopSource(brown), filter('lowpass', 420), env.water, bus.water);
    // rain: a steady hiss
    chain(loopSource(noise), filter('highpass', 600), filter('lowpass', 7000), gain(0.55), bus.rain);
    // fire: the low breath of the flames under the crackles
    chain(loopSource(brown), filter('lowpass', 170), gain(0.9), bus.fire);
    // canister stove: a steady blue roar
    chain(loopSource(noise), filter('bandpass', 380, 1.2), filter('lowpass', 900), gain(2.2), bus.stove);
    // the pan: no steady hiss (it sounded like rain), just a snap or pop now and then (scheduled below)
    // three crickets, each a sine gated into chirps
    for (let i = 0; i < 3; i++) {
      const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = 4300 + i * 260 + R() * 120;
      const g = gain(0);
      chain(o, g, panner([-0.6, 0.2, 0.7][i]), bus.crickets);
      o.start();
      crickets.push({ o, g, period: 0.48 + i * 0.09 + R() * 0.05, pulses: 3 + (i % 2) });
    }
    const t = ac.currentTime;
    loadStrokes();
    loadCast();
    for (const k of ['crackle', 'pop', 'drop', 'tap', 'pops', 'wave', 'gust', 'flutter', 'bird', 'loon', 'owl', 'surge', 'creak', 'frog']) next[k] = t + R() * 2;
    next.bird = t + 3 + R() * 6; next.loon = t + 6 + R() * 20; next.owl = t + 40 + R() * 60;
    crickets.forEach((c) => (c.at = t + R()));
  }

  // XMLHttpRequest rather than fetch: it can read the app's own files when the page is opened from disk.
  function loadStrokes() {
    STROKE_FILES.forEach((name, i) => {
      const x = new XMLHttpRequest();
      x.open('GET', `sounds/${name}.mp3`); x.responseType = 'arraybuffer';
      x.onload = () => {
        if (!x.response || !x.response.byteLength) return;
        ac.decodeAudioData(x.response).then((buf) => {
          const d = buf.getChannelData(0);
          let peak = 0; for (let j = 0; j < d.length; j++) peak = Math.max(peak, Math.abs(d[j]));
          let on = 0; while (on < d.length && Math.abs(d[on]) < peak * 0.35) on++;
          strokes[i] = { buf, onset: Math.max(0, on / buf.sampleRate - 0.04), norm: peak > 0 ? 0.5 / peak : 1 };
        }).catch(() => console.warn('paddle stroke could not be decoded:', name));
      };
      x.onerror = () => console.warn('paddle stroke could not be loaded:', name);
      x.send();
    });
  }
  // The cast recording is quiet, with a low rumble under it: find the whir and the splash in the rumble-free
  // part (a high-pass), and level it on that.
  function loadCast() {
    const x = new XMLHttpRequest();
    x.open('GET', `sounds/${CAST_FILE}.mp3`); x.responseType = 'arraybuffer';
    x.onload = () => {
      if (!x.response || !x.response.byteLength) return;
      ac.decodeAudioData(x.response).then((buf) => {
        // run it through the same high-pass it plays through, offline, to find and level the two parts
        const oc = new OfflineAudioContext(1, buf.length, buf.sampleRate);
        const src = oc.createBufferSource(), hp = oc.createBiquadFilter();
        src.buffer = buf; hp.type = 'highpass'; hp.frequency.value = 350;
        src.connect(hp); hp.connect(oc.destination); src.start();
        return oc.startRendering().then((r) => {
          const d = r.getChannelData(0), sr = r.sampleRate, win = Math.round(sr * 0.02), env = [];
          for (let i = 0; i < d.length; i += win) { let m = 0; for (let j = i; j < Math.min(d.length, i + win); j++) m = Math.max(m, Math.abs(d[j])); env.push(m); }
          const top = (a, b) => { let k = Math.round(a / 0.02); for (let i = k; i < Math.min(env.length, b / 0.02); i++) if (env[i] > env[k]) k = i; return k; };
          const w = top(0, 1), sp = top(1.6, buf.duration);
          const hiss = [...env].sort((p, q) => p - q)[env.length >> 1];   // the steady background under it all
          let on = 0; while (on < w && env[on] < hiss + (env[w] - hiss) * 0.5) on++;
          castRec = { buf, whir: Math.max(0, on * 0.02 - 0.03), splash: sp * 0.02, whirAmp: 0.09 / (env[w] || 1), splashAmp: 0.12 / (env[sp] || 1) };
        });
      }).catch(() => console.warn('rod cast could not be decoded'));
    };
    x.onerror = () => console.warn('rod cast could not be loaded');
    x.send();
  }
  // The rod cast: the reel whirs out at t, and the lure lands flight seconds later (with the ripple on screen).
  function castSound(t, flight, pan) {
    if (!castRec) return;
    const part = (from, dur, when, fadeIn, fadeOut, amp) => {
      const s = ac.createBufferSource(); s.buffer = castRec.buf;
      const g = gain(0);
      g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(amp, when + fadeIn);
      g.gain.setValueAtTime(amp, when + dur - fadeOut); g.gain.linearRampToValueAtTime(0, when + dur);
      chain(s, filter('highpass', 350), g, panner(pan), bus.cast);
      s.start(when, from, dur);
    };
    part(castRec.whir, flight + 0.15, t, 0.02, 0.35, castRec.whirAmp * CAST_REC);                                  // the line whirring off the reel
    part(castRec.splash - 0.1, Math.min(1.2, castRec.buf.duration - castRec.splash + 0.1), t + flight - 0.1, 0.04, 0.6, castRec.splashAmp * CAST_REC);   // the lure landing
  }

  // One stroke whose splash lands at t (the blade's catch); falls back to the synthesized stroke.
  function stroke(t, now, out = bus.paddle) {
    const ready = strokes.filter(Boolean);
    if (!ready.length) return paddle(t, out);
    const k = strokes[strokeIx % STROKE_FILES.length] || ready[0];
    strokeIx++;
    const s = ac.createBufferSource(); s.buffer = k.buf;
    s.playbackRate.value = 0.96 + R() * 0.08;              // a touch of variation each time round
    const g = gain(k.norm * PADDLE_REC);
    chain(s, g, panner(0.2), out);
    const at = t - k.onset;
    if (at >= now) s.start(at); else s.start(now, now - at);
  }

  // ---- one-off voices ----
  function burst(t, dur, amp, type, freq, q, out, pan = 0) {
    const s = ac.createBufferSource(); s.buffer = noise;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(amp, t + Math.min(0.003, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    if (pan) chain(s, filter(type, freq, q), g, panner(pan), out); else chain(s, filter(type, freq, q), g, out);
    s.start(t, R() * (noise.duration - 1), dur + 0.05);
  }
  // A long noise swell for thunder: it fades in over a moment and rolls away; the buffer always holds all of it
  function rumble(t, dur, amp, type, freq, pan = 0) {
    const s = ac.createBufferSource(); s.buffer = noise;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(amp, t + Math.min(0.12, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    chain(s, filter(type, freq, 0.7), g, panner(pan), bus.thunder);
    s.start(t, R() * Math.max(0, noise.duration - dur - 0.2), dur + 0.05);
  }
  // A whistled note following frequency points [[dt, hz], ...]; harmonics add a reedy edge.
  function tone(t, pts, amp, out, { pan = 0, vib = 0, vibRate = 5.5, harm = 0, attack = 0.02, release = 0.06 } = {}) {
    const end = t + pts[pts.length - 1][0];
    const g = gain(0), p = panner(pan);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(amp, t + attack);
    g.gain.setValueAtTime(amp, Math.max(t + attack, end - release));
    g.gain.exponentialRampToValueAtTime(0.0001, end + 0.02);
    chain(g, p, out);
    const oscs = [[1, 1]];
    if (harm) oscs.push([2, harm]);
    for (const [m, a] of oscs) {
      const o = ac.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(pts[0][1] * m, t);
      for (let i = 1; i < pts.length; i++) o.frequency.linearRampToValueAtTime(pts[i][1] * m, t + pts[i][0]);
      if (vib) { const l = ac.createOscillator(), lg = gain(vib * m); l.frequency.value = vibRate; chain(l, lg, o.frequency); l.start(t); l.stop(end + 0.05); }
      const og = gain(a);
      chain(o, og, g);
      o.start(t); o.stop(end + 0.05);
    }
  }
  const note = (t, dur, f0, f1, amp, out, o) => tone(t, [[0, f0], [dur, f1 == null ? f0 : f1]], amp, out, o);

  function sparrow(t, amp, pan) {                         // white-throated sparrow: "oh sweet canada canada canada"
    const f = 2900 + R() * 400;
    note(t, 0.6, f, f * 1.01, amp, bus.birds, { pan, vib: 8 });
    note(t + 0.68, 0.55, f * 1.2, f * 1.2, amp, bus.birds, { pan, vib: 8 });
    for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) note(t + 1.33 + k * 0.4 + j * 0.125, 0.1, f * 1.32 * (j === 0 ? 1.03 : 1), null, amp * 0.9, bus.birds, { pan });
  }
  function chickadee(t, amp, pan) {                       // "fee-bee"
    note(t, 0.42, 3950, 3880, amp, bus.birds, { pan });
    note(t + 0.48, 0.36, 3380, 3360, amp * 0.9, bus.birds, { pan });
  }
  function vireo(t, amp, pan) {                           // red-eyed vireo: short slurred phrases, over and over
    let at = t;
    for (let p = 0; p < 3 + Math.floor(R() * 3); p++) {
      for (let n = 0; n < 2 + Math.floor(R() * 3); n++) { const a = 2300 + R() * 2400, b = 2300 + R() * 2400; note(at, 0.11, a, b, amp, bus.birds, { pan }); at += 0.16; }
      at += 1.4 + R() * 1.2;
    }
  }
  function thrush(t, amp, pan) {                          // hermit thrush: one clear note, then a fluty spiral
    const f = 1900 + R() * 700;
    note(t, 0.34, f, f, amp, bus.birds, { pan, harm: 0.25, vib: 6 });
    for (let i = 0; i < 9; i++) { const g = f * (1.45 + ((i * 0.37) % 0.8)); note(t + 0.4 + i * 0.05, 0.045, g, g * 1.04, amp * 0.7, bus.birds, { pan, harm: 0.3 }); }
  }
  function loonWail(t, amp, pan) {
    const b = 560 + R() * 90;
    tone(t, [[0, b * 0.9], [0.35, b * 1.33], [1.6, b * 1.33], [1.75, b * 1.66], [3.0, b * 1.62], [3.45, b * 1.42], [3.6, b * 1.4]], amp, bus.loons,
      { pan, vib: 5, vibRate: 5.2, harm: 0.12, attack: 0.3, release: 0.45 });
  }
  function loonTremolo(t, amp, pan) {                     // the "laughing" call
    const b = 880 + R() * 120, dur = 1.6 + R() * 1.2, end = t + dur;
    const o = ac.createOscillator(), am = gain(0), lfo = ac.createOscillator(), lfoG = gain(0.5), fl = ac.createOscillator(), flG = gain(55), out = gain(0);
    o.type = 'sine'; o.frequency.value = b;
    lfo.frequency.value = 9.5; fl.frequency.value = 9.5;
    am.gain.value = 0.5;
    chain(lfo, lfoG, am.gain); chain(fl, flG, o.frequency);
    out.gain.setValueAtTime(0.0001, t); out.gain.linearRampToValueAtTime(amp, t + 0.15); out.gain.setValueAtTime(amp, end - 0.3); out.gain.exponentialRampToValueAtTime(0.0001, end);
    chain(o, am, out, panner(pan), bus.loons);
    for (const x of [o, lfo, fl]) { x.start(t); x.stop(end + 0.05); }
  }
  function owl(t, amp, pan) {                             // barred owl: "who cooks for you, who cooks for you-all"
    const hoot = (at, len, f) => tone(at, [[0, f], [len * 0.6, f * 1.04], [len, f * 0.86]], amp, bus.owl, { pan, harm: 0.08, attack: 0.05, release: 0.12 });
    const f = 390 + R() * 40;
    [0, 0.32, 0.64, 1.0].forEach((d, i) => hoot(t + d, i === 3 ? 0.42 : 0.24, f));
    [2.1, 2.42, 2.74].forEach((d) => hoot(t + d, 0.24, f));
    hoot(t + 3.1, 0.9, f * 1.05);
  }
  // A paddle stroke, kept soft and round: a low bubble as the blade goes in, a muffled push of water
  // (brown noise under a closing lowpass, so no hiss), then two quiet, low drips on the recovery.
  function paddle(t, out = bus.paddle) {
    const pan = 0.2 + (R() - 0.5) * 0.1;                  // our paddle is on the near, right-hand side
    const s = ac.createBufferSource(); s.buffer = brown;
    const f = filter('lowpass', 650, 0.9), g = gain(0);
    f.frequency.setValueAtTime(650, t); f.frequency.exponentialRampToValueAtTime(220, t + 0.9);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(PADDLE_BODY, t + 0.16); g.gain.setTargetAtTime(0.0001, t + 0.3, 0.22);
    chain(s, f, g, panner(pan), out); s.start(t, R() * (brown.duration - 2), 1.4);
    tone(t + 0.02, [[0, 170 + R() * 30], [0.16, 340 + R() * 60]], PADDLE_BLOOP, out, { pan, attack: 0.03, release: 0.1 });
    for (let i = 0; i < 2; i++) {
      const at = t + 1.1 + i * 0.18 + R() * 0.06, p = 380 + R() * 160;
      tone(at, [[0, p], [0.07, p * 1.5]], PADDLE_DRIP, out, { pan, attack: 0.012, release: 0.05 });
    }
  }
  let PADDLE_BODY = 0.15, PADDLE_BLOOP = 0.05, PADDLE_DRIP = 0.03;   // brown noise runs hot; these sit the stroke just under the lake

  const paddleVol = (s) => (s.paddleVol == null ? 1 : Math.max(0, s.paddleVol));

  // ---- portage voices ----
  // a footfall: soft crunch of duff and needles, a root's knock, or a hollow plank on the boardwalk
  function footstep(t, surface, heavy) {
    const pan = (R() - 0.5) * 0.3;
    if (surface === 'boards') {
      burst(t, 0.06, 0.35 + R() * 0.15, 'bandpass', 520 + R() * 120, 3, bus.steps, pan);
      tone(t, [[0, 230 + R() * 30], [0.05, 200]], 0.05, bus.steps, { pan, attack: 0.004, release: 0.04 });
    } else {
      burst(t, 0.08 + R() * 0.04, (heavy ? 0.3 : 0.22) + R() * 0.1, 'bandpass', 1300 + R() * 900, 0.8, bus.steps, pan);
      burst(t + 0.02, 0.05, 0.12, 'bandpass', 3200 + R() * 1500, 1.2, bus.steps, pan);          // needles
      if (surface === 'roots' && R() < 0.25) burst(t + 0.03, 0.03, 0.25, 'bandpass', 700, 4, bus.steps, pan);
    }
  }
  // the yoke and gunwales creaking under the canoe's weight
  function creak(t) {
    const o = ac.createOscillator(); o.type = 'sawtooth';
    const f0 = 110 + R() * 50;
    o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * (0.85 + R() * 0.3), t + 0.35);
    const g = gain(0); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.06, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
    chain(o, filter('bandpass', 1100 + R() * 400, 4), g, panner(0.1), bus.steps);
    o.start(t); o.stop(t + 0.45);
  }
  // green frog: a loose banjo-string "gunk"
  function frog(t, pan) {
    for (let i = 0; i < (R() < 0.3 ? 2 : 1); i++) {
      const at = t + i * 0.35, f = 310 + R() * 60;
      for (const [m, a] of [[1, 0.09], [2, 0.05], [3, 0.03]]) {
        const o = ac.createOscillator(); o.type = 'triangle';
        o.frequency.setValueAtTime(f * m * 1.06, at); o.frequency.exponentialRampToValueAtTime(f * m, at + 0.05);
        const g = gain(0); g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(a, at + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.22);
        chain(o, g, panner(pan), bus.frogs); o.start(at); o.stop(at + 0.25);
      }
    }
  }
  // a beaver's tail slap: a sharp smack and a splash, echoing off the shore
  function beaverSlap(t) {
    burst(t, 0.05, 0.9, 'lowpass', 1400, 0.7, bus.frogs, -0.3);
    burst(t + 0.01, 0.5, 0.35, 'bandpass', 1800, 0.6, bus.frogs, -0.3);
  }

  // ---- what each place sounds like ----
  function mixFor(s) {
    const h = s.hour;
    const tod = h >= 22 || h < 4.8 ? 'night' : h < 7.5 ? 'dawn' : h < 18.5 ? 'day' : h < 20.5 ? 'golden' : 'dusk';
    const rain = s.wx === 'rain', fog = s.wx === 'fog';
    const m = { wind: 0.35, water: 0.15, rain: 0, tarp: 0, fire: 0, crackle: 0, stove: 0, sizzle: 0, spits: 0, crickets: 0, birds: 0, loons: 0, owl: 0, paddle: false, falls: 0, steps: 0, frogs: 0, thunder: 0 };
    const x = s.extra || {};
    const place = (s.scene || '').split('-')[0];
    const cooking = place === 'cook' && s.phase === 'focus' && s.running;
    switch (place) {
      case 'portage': m.wind = 0.42; m.water = 0.03; m.loons = 0.15; m.falls = (x.falls || 0) * 0.75; m.frogs = x.bog ? 3 : 0; break;
      case 'landing': m.wind = 0.3; m.water = x.falls ? 0.25 : 0.4; m.loons = x.falls ? 0.3 : 1.2; m.falls = (x.falls || 0) * 0.85; m.frogs = x.bog ? 4 : 0; break;
      case 'camp':
        if (s.mode === 'sleep') { m.wind = 0.28; m.water = 0.12; m.fire = 0.12; m.crackle = rain ? 0 : 1.2; }
        else { m.water = 0.18; m.fire = 0.4; m.crackle = 5; if (rain && s.scene === 'camp') m.stove = 0.22; }   // Fall Lake's camp cooks on the stove in rain
        m.loons = 0.5; break;
      case 'fish': m.wind = 0.4; m.water = 0.55; m.loons = 1; break;
      case 'canoe': m.wind = 0.34; m.water = 0.7; m.loons = 1.6; m.paddle = s.phase === 'short'; m.falls = (x.falls || 0) * 0.75; break;
      case 'hammock': m.wind = 0.45; m.water = 0.22; m.loons = 0.8; break;
      case 'storm': m.wind = 0.5; m.water = 0.5; m.loons = 0.2; m.thunder = x.thunder || 0; break;   // sitting out the storm on Pipestone's ledge
      case 'paddle': m.wind = 0.42; m.water = 0.6; m.loons = 1.6; m.paddle = s.phase === 'focus' && s.running; break;
      case 'trail': m.wind = 0.55; m.water = 0.08; m.loons = 0.3; break;
      case 'cook':
        m.water = 0.06;
        // the campfire (or the stove in rain), and now and then the pan snaps, crackles or pops
        if (rain) { m.stove = s.phase === 'short' ? 0 : 0.3; m.spits = cooking ? 0.3 : 0; }
        else { m.fire = s.phase === 'short' ? 0.35 : 0.55; m.crackle = s.phase === 'short' ? 4 : 3; m.spits = cooking ? 0.25 : 0; }
        m.sizzle = m.spits ? 0.4 : 0;
        m.loons = 0.4; break;
    }
    if (rain) {
      m.fire = 0; m.crackle = 0;                                  // the fire's out
      const sheltered = !x.open && (place === 'cook' || place === 'camp' || place === 'hammock' || place === 'storm');   // under a tarp (Pipestone's camp has none)
      m.rain = sheltered ? 0.5 : 0.8; m.tarp = sheltered ? 0.55 : 0; m.wind += 0.1; m.loons *= 0.3;
    }
    m.wind += x.wind || 0;                                        // an exposed spot: Pipestone's open bay
    if (fog) { m.wind *= 0.45; m.loons *= 1.5; }
    const birdRate = { night: 0, dawn: 9, day: 4, golden: 2, dusk: 0.6 }[tod] * (s.scene === 'trail' || place === 'portage' ? 1.6 : place === 'cook' ? 0.6 : 1);
    if (x.frogs) m.frogs = x.frogs;                               // a marshy spot: Jackfish Bay's green frogs
    if (x.loons) m.loons *= x.loons;                              // a spot where the loons call more
    if (rain) m.frogs *= 0.5;
    m.steps = x.steps || 0; m.creak = !!x.creak; m.surface = x.bog ? 'boards' : s.scene === 'portage-pipestone' ? 'roots' : 'duff';
    m.walkOff = x.walkOff || 0; m.slap = x.slap || 0;
    m.birds = rain ? 0 : birdRate;
    m.tod = tod;
    m.crickets = !rain && (tod === 'night' || tod === 'dusk') ? (tod === 'night' ? 0.1 : 0.055) : 0;
    m.loons *= { night: 1.3, dawn: 1.5, day: 0.7, golden: 1.2, dusk: 2 }[tod];
    m.owl = !rain && tod === 'night' ? 0.35 : 0;
    return m;
  }

  // ---- scheduling ----
  function schedule(m, now) {
    const ahead = now + 1.2;
    if (m.crackle > 0) while (next.crackle < ahead) {
      const t = next.crackle, a = 0.15 + Math.pow(R(), 2) * 0.85;
      burst(t, 0.003 + R() * 0.01, a * 0.55, 'highpass', 1400 + R() * 3200, 0.7, bus.fire, (R() - 0.5) * 0.5);
      if (R() < 0.08) burst(t + 0.01, 0.035, 0.6, 'bandpass', 260 + R() * 300, 1.4, bus.fire);       // a knot pops
      next.crackle = t + expo(1 / m.crackle) * (R() < 0.15 ? 0.15 : 1);                          // crackles come in little runs
    } else next.crackle = ahead;
    if (m.rain > 0) {
      while (next.drop < ahead) { burst(next.drop, 0.01, 0.04 + R() * 0.12, 'bandpass', 2600 + R() * 4000, 2, bus.rain, (R() - 0.5) * 1.6); next.drop += expo(1 / 35); }
      while (next.tap < ahead) { burst(next.tap, 0.035, 0.4 + R() * 0.9, 'bandpass', 650 + R() * 700, 2.2, bus.tarp, (R() - 0.5) * 1.2); next.tap += expo(1 / 30); }
    } else { next.drop = next.tap = ahead; }
    if (m.thunder > 0) while ((next.thunder ??= now + 3) < ahead) {                             // thunder: a crack when it's close, then the long roll
      const t = next.thunder, a = m.thunder;
      if (a > 0.6 && R() < 0.4) rumble(t, 0.3, 0.3, 'bandpass', 700 + R() * 600, (R() - 0.5) * 0.6);
      rumble(t + 0.05, 2.6 + R() * 1.4, 0.9 * a, 'lowpass', 110 + R() * 70, (R() - 0.5) * 0.8);
      rumble(t + 0.7 + R() * 0.9, 2.2 + R() * 1.6, 0.6 * a, 'lowpass', 80 + R() * 40, (R() - 0.5) * 0.8);
      next.thunder = t + (8 + R() * 14) / a;
    } else next.thunder = null;
    if (m.spits > 0) {                                                                           // the pan: a snap now and then, a little crackle after it, sometimes a pop
      while (next.pops < ahead) {
        const t = next.pops, pan = (R() - 0.5) * 0.4;
        burst(t, 0.004 + R() * 0.006, 0.45 + R() * 0.5, 'bandpass', 2400 + R() * 2600, 1.2, bus.sizzle, pan);
        for (let i = 0, n = Math.floor(R() * 4); i < n; i++) burst(t + 0.03 + R() * 0.2, 0.003, 0.15 + R() * 0.25, 'highpass', 3500 + R() * 3000, 0.7, bus.sizzle, pan);
        if (R() < 0.3) burst(t + 0.02 + R() * 0.1, 0.025, 0.35 + R() * 0.3, 'bandpass', 500 + R() * 400, 1.4, bus.sizzle, pan);
        next.pops = t + 0.8 + expo(1 / m.spits);
      }
    } else next.pops = ahead;
    while (next.wave < ahead) {                                                                   // swells and a slap on the rock / hull
      const t = next.wave, a = 0.45 + R() * 0.55;
      env.water.gain.setTargetAtTime(a, t, 0.35); env.water.gain.setTargetAtTime(0.12, t + 0.9, 0.6);
      if (m.water > 0.3) burst(t + 0.75, 0.14, 0.3 * a, 'bandpass', 1300 + R() * 900, 1.1, bus.water, (R() - 0.5) * 0.8);
      next.wave = t + 2 + R() * 2.4;
    }
    while (next.gust < ahead) {
      const t = next.gust, a = 0.35 + R() * 0.85;
      env.wind.gain.setTargetAtTime(a, t, 1.8); env.pines.gain.setTargetAtTime(a * 0.9, t + 0.3, 1.6);
      filt.wind.frequency.setTargetAtTime(280 + R() * 700 * a, t, 2);
      next.gust = t + 3 + R() * 5;
    }
    if (m.crickets > 0) for (const c of crickets) while (c.at < ahead) {
      const f = c.o.frequency.value;
      c.o.frequency.setValueAtTime(f + (R() - 0.5) * 20, c.at);
      for (let p = 0; p < c.pulses; p++) {
        const t = c.at + p * 0.03;
        c.g.gain.setValueAtTime(0, t); c.g.gain.linearRampToValueAtTime(1, t + 0.003); c.g.gain.setValueAtTime(1, t + 0.011); c.g.gain.linearRampToValueAtTime(0, t + 0.015);
      }
      c.at += c.period * (0.95 + R() * 0.1) + (R() < 0.05 ? 1.5 + R() * 3 : 0);                  // now and then one pauses
    } else for (const c of crickets) c.at = ahead;
    // rarer voices
    if (now > next.bird) {
      if (m.birds > 0) {
        const pan = (R() - 0.5) * 1.6, amp = 0.05 + R() * 0.07, k = R();
        if (m.tod === 'golden' || m.tod === 'dusk') (k < 0.7 ? thrush : sparrow)(now + 0.1, amp, pan);
        else (k < 0.4 ? sparrow : k < 0.7 ? chickadee : k < 0.9 ? vireo : thrush)(now + 0.1, amp, pan);
      }
      next.bird = now + expo(60 / Math.max(0.3, m.birds || 0.3));
    }
    if (now > next.loon) {
      if (m.loons > 0) (R() < 0.65 ? loonWail : loonTremolo)(now + 0.1, 0.06 + R() * 0.06, (R() - 0.5) * 1.4);
      next.loon = now + 25 + expo(60 / Math.max(0.2, m.loons || 0.2));
    }
    if (now > next.owl) {
      if (m.owl > 0) owl(now + 0.1, 0.07, (R() - 0.5) * 1.4);
      next.owl = now + 60 + expo(60 / Math.max(0.2, m.owl || 0.2));
    }
    // falls: slow surges in the roar
    while (next.surge < ahead) { env.falls.gain.setTargetAtTime(0.7 + R() * 0.3, next.surge, 0.8); next.surge += 1.5 + R() * 2.5; }
    // footsteps on the beat of the walk: two footfalls per stride, in time with the legs on screen
    if (m.steps > 0) {
      const half = m.steps / 2, W = now + clockOffset - m.walkOff, at = now + (half - (W % half));
      if (at - stepAt > half * 0.6 && at < ahead) { footstep(at, m.surface, m.creak); stepAt = at; }
      if (m.creak && now > next.creak) { creak(now + 0.1 + R() * 0.3); next.creak = now + 4 + R() * 6; }
    }
    if (m.frogs > 0 && now > next.frog) { frog(now + 0.1, (R() - 0.5) * 1.4); next.frog = now + expo(60 / m.frogs); }
    if (m.slap && m.slap !== lastSlap) { lastSlap = m.slap; beaverSlap(now + 0.05); }
    if (m.paddle) {
      const T = now + clockOffset, catchAt = now + (STROKE.sec - (T % STROKE.sec));
      if (catchAt - paddleAt > 1.2 && catchAt < ahead) { stroke(catchAt, now); paddleAt = catchAt; }
    }
  }

  return {
    get ctx() { return ac; },
    get master() { return master; },          // for level checks in dev
    get buses() { return bus; },
    tunePaddle(body, bloop, drip) { PADDLE_BODY = body; PADDLE_BLOOP = bloop; PADDLE_DRIP = drip; },   // dev: level matching
    play(name) { if (!ac) return; const t = ac.currentTime + 0.05; if (name === 'paddle') return stroke(t + 1, ac.currentTime); const v = { loonWail, loonTremolo, owl, sparrow, chickadee, vireo, thrush }[name]; if (v) v(t, 0.1, 0); },
    get strokes() { return strokes.map((k) => k && { dur: +k.buf.duration.toFixed(2), onset: +k.onset.toFixed(2), norm: +k.norm.toFixed(2) }); },
    set paddleLevel(v) { PADDLE_REC = v; },        // dev: level matching
    set castLevel(v) { CAST_REC = v; },            // dev: level matching
    get castRec() { return castRec && { whir: +castRec.whir.toFixed(2), splash: +castRec.splash.toFixed(2), whirAmp: +castRec.whirAmp.toFixed(1), splashAmp: +castRec.splashAmp.toFixed(1) }; },
    // the camper casts: the reel now, the lure landing flight seconds later (pan: where it lands, -1..1)
    cast(flight, pan = 0) { if (ac && level > 0 && ac.state === 'running') castSound(ac.currentTime + 0.03, flight, pan); },
    // state: { scene, mode, phase, running, hour, wx, vol (0..1), clock (the render clock, seconds), visible,
    //          extra: what the scene asks for (portage: falls nearness, footstep cycle, creak, bog, beaver slap) }
    update(state) {
      if (!ac) { if (state.vol <= 0) return; try { init(); } catch (_) { return; } }
      if (state.vol <= 0) { if (ac.state === 'running' && level === 0) ac.suspend(); }
      else if (ac.state === 'suspended') ac.resume();
      const now = ac.currentTime;
      if (state.visible) clockOffset = state.clock - now;
      level = state.vol;
      master.gain.setTargetAtTime(state.vol * 1.1, now, 0.4);
      if (state.vol <= 0) { level = 0; return; }
      const m = mixFor(state);
      const fade = 1.2;
      for (const k of ['wind', 'water', 'rain', 'tarp', 'fire', 'stove', 'sizzle', 'crickets']) bus[k].gain.setTargetAtTime(m[k], now, fade);
      bus.wind.gain.setTargetAtTime(m.wind * 0.8, now, fade);
      bus.birds.gain.setTargetAtTime(1, now, fade); bus.loons.gain.setTargetAtTime(1, now, fade); bus.owl.gain.setTargetAtTime(1, now, fade);
      bus.paddle.gain.setTargetAtTime(m.paddle ? 1.5 * paddleVol(state) : 0, now, 0.3);
      bus.falls.gain.setTargetAtTime(m.falls, now, 1.5);
      bus.thunder.gain.setTargetAtTime(m.thunder > 0 ? 1 : 0, now, 1.5);
      bus.steps.gain.setTargetAtTime(m.steps > 0 ? 1 : 0, now, 0.2);
      bus.frogs.gain.setTargetAtTime(m.frogs > 0 || m.slap ? 1 : 0, now, fade);
      schedule(m, now);
    },
    // one stroke at the given paddling volume, so the Settings slider can be heard from camp
    previewPaddle(v) {
      if (!ac || level <= 0 || v <= 0) return;
      const g = gain(1.5 * v); g.connect(master); g.connect(verb);
      stroke(ac.currentTime + 0.1, ac.currentTime, g);
      setTimeout(() => g.disconnect(), 4000);
    },
    // a browser tab needs a click before audio may start
    unlock() { if (ac && ac.state === 'suspended' && level > 0) ac.resume(); },
  };
})();
