'use strict';
// The trip: Fall Lake → Newton Lake → Pipestone Bay → Jackfish Bay (Basswood Lake). The route and
// portages follow the real one, downstream all the way (Newton Falls and Pipestone Falls are
// portaged on the way down, and an 85-rod carry through a little swamp joins the two Basswood bays);
// distances are rounded and the scenes are variations, not surveys.
// Paddling moves you along the water; Portaging carries you over the portages; nothing else moves you.

const ROD_M = 5.0292;
const STOPS = [
  { id: 'fall', name: 'Fall Lake' },
  { id: 'newton', name: 'Newton Lake' },
  { id: 'pipestone', name: 'Pipestone Bay' },
  { id: 'jackfish', name: 'Jackfish Bay' },
];
// Each water leg ends at a portage landing (`to`) or at a campsite (`arrive`: index into STOPS).
const ROUTE = [
  { type: 'water', lake: 'Fall Lake', km: 3.2, to: 'the Newton Falls portage' },
  { type: 'portage', id: 'newton', name: 'Newton Falls portage', short: 'Newton Falls', rods: 80, falls: true },
  { type: 'water', lake: 'Newton Lake', km: 1.5, arrive: 1 },
  { type: 'water', lake: 'Newton Lake', km: 1.9, to: 'the Pipestone Falls portage' },
  { type: 'portage', id: 'pipestone', name: 'Pipestone Falls portage', short: 'Pipestone Falls', rods: 90, falls: true },
  { type: 'water', lake: 'Pipestone Bay', km: 1.8, arrive: 2 },
  { type: 'water', lake: 'Pipestone Bay', km: 1.2, to: 'the swamp portage' },
  { type: 'portage', id: 'swamp', name: 'Swamp portage to Jackfish Bay', short: 'the swamp portage', rods: 85, falls: false },
  { type: 'water', lake: 'Jackfish Bay', km: 2.5, arrive: 3 },
];
// A double portage: canoe across, walk back, packs across. Loaded you walk about 2.5 km/h, empty about 4,
// so an 80-rod portage takes close to one 25-minute focus session.
const CARRIES = [
  { what: 'canoe', label: 'Canoe across', kmh: 2.5, dir: 1 },
  { what: 'back', label: 'Walking back', kmh: 4, dir: -1 },
  { what: 'packs', label: 'Packs across', kmh: 2.5, dir: 1 },
];

const Trip = (() => {
  const KEY = 'canoeCamp.trip.v1';
  const st = Object.assign({ seg: 0, done: 0, stop: 0, trips: 0 }, JSON.parse(localStorage.getItem(KEY) || '{}'));
  const save = () => localStorage.setItem(KEY, JSON.stringify(st));
  const seg = () => ROUTE[st.seg] || null;
  const lenM = (s) => s.rods * ROD_M;
  const events = [];                                   // 'arrive' / 'landing' / 'putin' messages for the HUD
  const push = (text) => events.push({ text, at: Date.now() });

  function step() {                                    // finished the current segment
    const s = seg();
    if (s.arrive != null) { st.stop = s.arrive; push(`Made camp on ${STOPS[s.arrive].name}`); }
    st.seg++; st.done = 0;
    const n = seg();
    if (!n) push('Trip complete! Start a new one from the map');
    else if (n.type === 'portage') push(`At the ${n.name} landing`);
    else if (s.type === 'portage') push(`Across! Put in on ${n.lake}`);
  }

  return {
    get state() { return st; },
    get seg() { return seg(); },
    get index() { return st.seg; },
    get stop() { return STOPS[st.stop]; },
    get complete() { return st.seg >= ROUTE.length; },
    get trips() { return st.trips; },
    events,
    // paddling: km travelled; stops at a portage landing (the rest is just paddling about)
    paddle(km) {
      let moved = false;
      while (km > 1e-9 && seg() && seg().type === 'water') {
        const s = seg(), take = Math.min(km, s.km - st.done);
        st.done += take; km -= take; moved = true;
        if (st.done >= s.km - 1e-9) step();
      }
      if (moved) save();
    },
    // portaging: hours on the trail; walks the three carries in order
    portage(hours) {
      const s = seg();
      if (!s || s.type !== 'portage') return;
      const L = lenM(s);
      while (hours > 1e-9 && seg() === s) {
        const c = Math.min(2, Math.floor(st.done / L)), left = (c + 1) * L - st.done;
        const can = CARRIES[c].kmh * 1000 * hours;
        if (can >= left) { st.done = (c + 1) * L; hours -= left / (CARRIES[c].kmh * 1000); if (c === 2) step(); }
        else { st.done += can; hours = 0; }
      }
      save();
    },
    // where you are on the current portage: carry 0..2, fraction of it, and how near the far (put-in) end you are
    carry() {
      const s = seg();
      if (!s || s.type !== 'portage') return null;
      const L = lenM(s), c = Math.min(2, Math.floor(st.done / L)), f = Math.min(1, (st.done - c * L) / L);
      const toGo = c === 1 ? 2 * L - (st.done - L) : 3 * L - st.done;   // metres left to walk in all
      return { index: c, ...CARRIES[c], frac: f, near: CARRIES[c].dir > 0 ? f : 1 - f, rodsLeft: Math.ceil((L - (st.done - c * L)) / ROD_M), toGoM: toGo, overall: st.done / (3 * L) };
    },
    // just across a portage and not paddled away yet: the put-in below it
    get putIn() {
      const prev = ROUTE[st.seg - 1];
      return prev && prev.type === 'portage' && st.done < 0.05 ? prev : null;
    },
    // the portage you're at, or the one you've just crossed (for the Portaging task)
    get portageHere() { const s = seg(); return s && s.type === 'portage' ? s : this.putIn; },
    // what's next, in words
    status() {
      const s = seg();
      if (!s) return `Trip complete at ${STOPS[st.stop].name}`;
      if (s.type === 'portage') return `At the ${s.name} (${s.rods} rods)`;
      const left = s.km - st.done;
      return `${s.lake} · ${left.toFixed(1)} km to ${s.arrive != null ? `camp on ${STOPS[s.arrive].name}` : s.to}`;
    },
    // for the map: progress through the route as (segment, fraction)
    position() {
      const s = seg();
      if (!s) return { seg: ROUTE.length - 1, frac: 1 };
      return { seg: st.seg, frac: s.type === 'water' ? st.done / s.km : st.done / (3 * lenM(s)) };
    },
    // only offered once the trip is complete: there's no way to skip ahead
    reset() { if (st.seg < ROUTE.length) return; st.seg = 0; st.done = 0; st.stop = 0; st.trips++; save(); push('New trip: Fall Lake'); },
  };
})();
