'use strict';
// The trip: Fall Lake → Newton Lake → Pipestone Bay → Jackfish Bay (Basswood Lake). The route and
// portages follow the real one, downstream all the way (Newton Falls and Pipestone Falls are
// portaged on the way down, and an 85-rod carry through a little swamp joins the two Basswood bays);
// distances are rounded and the scenes are variations, not surveys.
// Paddling moves you along the water; Portaging carries you over the portages; nothing else moves you.
// Each leg from camp to camp is three focus sessions, whatever length you set them to: one paddling to
// the portage, one carrying over it, and one paddling on to the next camp. The distances are for show.

const ROD_M = 5.0292;
const STOPS = [
  { id: 'fall', name: 'Fall Lake' },
  { id: 'newton', name: 'Newton Lake' },
  { id: 'pipestone', name: 'Pipestone Bay' },
  { id: 'jackfish', name: 'Jackfish Bay' },
];
// Each water leg ends at a portage landing (`to`) or at a campsite (`arrive`: index into STOPS).
// Every segment, water or portage, takes one focus session.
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
// so the walk back takes a smaller share of the session than the two carries.
const CARRIES = [
  { what: 'canoe', label: 'Canoe across', kmh: 2.5, dir: 1 },
  { what: 'back', label: 'Walking back', kmh: 4, dir: -1 },
  { what: 'packs', label: 'Packs across', kmh: 2.5, dir: 1 },
];
{
  const tot = CARRIES.reduce((a, c) => a + 1 / c.kmh, 0);
  let at = 0;
  for (const c of CARRIES) { c.share = 1 / c.kmh / tot; c.from = at; at += c.share; }
}

const Trip = (() => {
  const KEY = 'canoeCamp.trip.v2';                     // v2: progress through a segment is a fraction (one segment = one session)
  const st = Object.assign({ seg: 0, done: 0, stop: 0, trips: 0, did: [] }, JSON.parse(localStorage.getItem(KEY) || 'null') || migrate());
  const save = () => localStorage.setItem(KEY, JSON.stringify(st));
  const seg = () => ROUTE[st.seg] || null;
  const events = [];                                   // 'arrive' / 'landing' / 'putin' messages for the HUD
  const push = (text) => events.push({ text, at: Date.now() });

  // v1 kept km paddled on a water segment and metres walked on a portage: turn that into a fraction
  function migrate() {
    const old = JSON.parse(localStorage.getItem('canoeCamp.trip.v1') || 'null');
    if (!old) return {};
    const s = ROUTE[old.seg];
    let done = 0;
    if (s && s.type === 'water') done = Math.min(1, (old.done || 0) / s.km);
    else if (s) {
      const L = s.rods * ROD_M, c = Math.min(2, Math.floor((old.done || 0) / L)), f = Math.min(1, ((old.done || 0) - c * L) / L);
      done = CARRIES[c].from + CARRIES[c].share * f;
    }
    return { ...old, done };
  }

  function step() {                                    // finished the current segment
    const s = seg();
    if (s.arrive != null) { st.stop = s.arrive; st.did = []; push(`Made camp on ${STOPS[s.arrive].name}`); }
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
    // paddling: `sessions` of focus (1 = a whole one); stops at a portage landing or a campsite (the rest is just
    // paddling about: a new camp wants its tasks done before you go on). Returns the km covered, for the catch log.
    paddle(sessions) {
      let km = 0;
      while (sessions > 1e-9 && seg() && seg().type === 'water') {
        const s = seg(), take = Math.min(sessions, 1 - st.done);
        st.done += take; sessions -= take; km += take * s.km;
        if (st.done >= 1 - 1e-9) { step(); if (s.arrive != null) break; }
      }
      if (km) save();
      return km;
    },
    // portaging: `sessions` of focus on the trail; walks the three carries in order
    portage(sessions) {
      const s = seg();
      if (!s || s.type !== 'portage' || sessions <= 0) return;
      st.done = Math.min(1, st.done + sessions);
      if (st.done >= 1 - 1e-9) step();
      save();
    },
    // where you are on the current portage: carry 0..2, fraction of it, and how near the far (put-in) end you are
    carry() {
      const s = seg();
      if (!s || s.type !== 'portage') return null;
      let c = CARRIES.findIndex((k) => st.done < k.from + k.share);
      if (c < 0) c = 2;
      const f = Math.min(1, (st.done - CARRIES[c].from) / CARRIES[c].share), L = s.rods * ROD_M;
      const toGo = c === 1 ? (1 - f) * L + L : (c === 0 ? 3 : 1) * L - f * L;   // metres left to walk in all
      return { index: c, ...CARRIES[c], frac: f, near: CARRIES[c].dir > 0 ? f : 1 - f, rodsLeft: Math.ceil(s.rods * (1 - f)), toGoM: toGo, overall: st.done };
    },
    // just across a portage and not paddled away yet: the put-in below it
    get putIn() {
      const prev = ROUTE[st.seg - 1];
      return prev && prev.type === 'portage' && st.done < 0.02 ? prev : null;
    },
    // at a campsite and not paddled away from it yet (where the camp's tasks are asked for)
    get atCamp() { const s = seg(); return !!s && s.type === 'water' && st.done < 1e-6 && (st.seg === 0 || ROUTE[st.seg - 1].arrive != null); },
    // the camp tasks finished at the camp you last made
    get did() { return st.did; },
    markDone(id) { if (!st.did.includes(id)) { st.did.push(id); save(); } },
    // the portage you're at, or the one you've just crossed (for the Portaging task)
    get portageHere() { const s = seg(); return s && s.type === 'portage' ? s : this.putIn; },
    // km left on the water segment you're on (for show: it takes one session whatever its length)
    kmLeft() { const s = seg(); return s && s.type === 'water' ? s.km * (1 - st.done) : 0; },
    // what's next, in words
    status() {
      const s = seg();
      if (!s) return `Trip complete at ${STOPS[st.stop].name}`;
      if (s.type === 'portage') return `At the ${s.name} (${s.rods} rods)`;
      return `${s.lake} · ${this.kmLeft().toFixed(1)} km to ${s.arrive != null ? `camp on ${STOPS[s.arrive].name}` : s.to}`;
    },
    // for the map: progress through the route as (segment, fraction)
    position() {
      const s = seg();
      if (!s) return { seg: ROUTE.length - 1, frac: 1 };
      return { seg: st.seg, frac: st.done };
    },
    // only offered once the trip is complete: there's no way to skip ahead
    reset() { if (st.seg < ROUTE.length) return; st.seg = 0; st.done = 0; st.stop = 0; st.did = []; st.trips++; save(); push('New trip: Fall Lake'); },
  };
})();
