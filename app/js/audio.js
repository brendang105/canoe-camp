'use strict';
// Ambience, all synthesized with Web Audio (no recordings, so nothing to license):
// wind in the pines, lake lapping, rain and drips on the tarp, campfire crackle, the canister
// stove, frying, crickets, songbirds, loons and a barred owl. The one exception is the paddle: four
// recorded strokes from EpicWizard's 'Water - Paddle Strokes' pack on Freesound (CC0), played in turn.
// Ambience.update(state) runs a few times a second; each layer fades toward the mix for the
// current scene, time of day and weather, and one-off sounds are scheduled a little ahead.

const Ambience = (() => {
  let ac = null, master, verb, noise, brown;
  const bus = {}, env = {}, filt = {}, crickets = [];
  const next = {};                       // when each kind of event is due (audio clock)
  const R = Math.random;
  const expo = (mean) => -Math.log(1 - R()) * mean;
  let level = 0, paddleAt = 0, clockOffset = 0;
  // recorded paddle strokes, played in this order; each is levelled to the same peak and lined up on its splash
  const STROKE_FILES = ['paddle_med_013', 'paddle_med_014', 'paddle_med_007', 'paddle_med_010'];
  const strokes = [];                    // { buf, onset (s), norm }
  let strokeIx = 0, PADDLE_REC = 0.35;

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
    for (const k of ['wind', 'water', 'rain', 'tarp', 'fire', 'stove', 'sizzle', 'crickets', 'birds', 'loons', 'owl', 'paddle']) { bus[k] = gain(0); bus[k].connect(master); }
    for (const k of ['birds', 'loons', 'owl', 'paddle']) bus[k].connect(verb);       // these carry across the lake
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
    // frying: high hiss that flutters
    env.sizzle = gain(0.6);
    chain(loopSource(noise), filter('highpass', 3200), filter('peaking', 6500, 1), env.sizzle, bus.sizzle);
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
    for (const k of ['crackle', 'pop', 'drop', 'tap', 'pops', 'wave', 'gust', 'flutter', 'bird', 'loon', 'owl']) next[k] = t + R() * 2;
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

  // ---- what each place sounds like ----
  function mixFor(s) {
    const h = s.hour;
    const tod = h >= 22 || h < 4.8 ? 'night' : h < 7.5 ? 'dawn' : h < 18.5 ? 'day' : h < 20.5 ? 'golden' : 'dusk';
    const rain = s.wx === 'rain', fog = s.wx === 'fog';
    const m = { wind: 0.35, water: 0.15, rain: 0, tarp: 0, fire: 0, crackle: 0, stove: 0, sizzle: 0, crickets: 0, birds: 0, loons: 0, owl: 0, paddle: false };
    const cooking = s.scene === 'cook' && s.phase === 'focus' && s.running;
    switch (s.scene) {
      case 'camp':
        if (s.mode === 'sleep') { m.wind = 0.28; m.water = 0.12; m.fire = 0.12; m.crackle = rain ? 0 : 1.2; }
        else { m.water = 0.18; m.fire = 0.4; m.crackle = 5; if (rain) m.stove = 0.22; }
        m.loons = 0.5; break;
      case 'fish': m.wind = 0.4; m.water = 0.55; m.loons = 1; break;
      case 'canoe': m.wind = 0.34; m.water = 0.7; m.loons = 1.6; m.paddle = s.phase === 'short'; break;
      case 'paddle': m.wind = 0.42; m.water = 0.6; m.loons = 1.6; m.paddle = s.phase === 'focus' && s.running; break;
      case 'trail': m.wind = 0.55; m.water = 0.08; m.loons = 0.3; break;
      case 'cook':
        m.water = 0.06;
        if (rain) { m.stove = s.phase === 'short' ? 0 : 0.3; m.sizzle = cooking ? 0.42 : 0; }
        else { m.fire = s.phase === 'short' ? 0.35 : 0.65; m.crackle = s.phase === 'short' ? 4 : 8; m.sizzle = cooking ? 0.38 : 0; }
        m.loons = 0.4; break;
    }
    if (rain) {
      m.fire = 0; m.crackle = 0;                                  // the fire's out
      const sheltered = s.scene === 'cook' || s.scene === 'camp';
      m.rain = sheltered ? 0.5 : 0.8; m.tarp = sheltered ? 0.55 : 0; m.wind += 0.1; m.loons *= 0.3;
    }
    if (fog) { m.wind *= 0.45; m.loons *= 1.5; }
    const birdRate = { night: 0, dawn: 9, day: 4, golden: 2, dusk: 0.6 }[tod] * (s.scene === 'trail' ? 1.6 : s.scene === 'cook' ? 0.6 : 1);
    m.birds = rain ? 0 : birdRate;
    m.tod = tod;
    m.crickets = !rain && (tod === 'night' || tod === 'dusk') ? (tod === 'night' ? 0.16 : 0.09) : 0;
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
    if (m.sizzle > 0) {
      while (next.pops < ahead) { burst(next.pops, 0.003, 0.2 + R() * 0.4, 'highpass', 5500 + R() * 3000, 0.7, bus.sizzle, (R() - 0.5) * 0.4); next.pops += expo(1 / 24); }
      while (next.flutter < ahead) { env.sizzle.gain.setTargetAtTime(0.35 + R() * 0.65, next.flutter, 0.04); next.flutter += 0.07 + R() * 0.12; }
    } else next.pops = next.flutter = ahead;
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
    // state: { scene, mode, phase, running, hour, wx, vol (0..1), clock (the render clock, seconds), visible }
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
