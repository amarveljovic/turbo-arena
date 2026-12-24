// ---------- local save (Phase 0): progress, permanent gems (separate from the 0-10 race counter), unlocks, graphics
// choice ----------
// One JSON entry 'ta_save_v1'. Gems of a race are credited exactly once, at the regular finish, keyed by the race id:
// a restart, a second look at the result card or a reload can never credit the same race again.
const SAVE = (() => {
  const K = 'ta_save_v1';
  const D = {
    v: 1,
    gems: 0,
    races: 0,
    wins: 0,
    podiums: 0,
    best: {},
    unlocked: [],
    credited: [],
    gfx: null,
    first: Date.now()
  };
  let d = D;
  try {
    const o = JSON.parse(localStorage.getItem(K) || 'null');
    if (o && typeof o === 'object') d = Object.assign({}, D, o);
  } catch (e) {}
  if (!d.best[TRACK.id] && bestTot) d.best[TRACK.id] = bestTot;
  const save = () => {
    try {
      localStorage.setItem(K, JSON.stringify(d));
      return true;
    } catch (e) {
      return false;
    }
  };
  try {
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  } catch (e) {}
  return {
    get d() {
      return d;
    },
    save,
    credit(raceId, gems, place, tot) {
      if (d.credited.includes(raceId)) return false;
      d.credited.push(raceId);
      if (d.credited.length > 20) d.credited.splice(0, d.credited.length - 20);
      d.gems += Math.max(0, gems | 0);
      d.races++;
      if (place === 1) d.wins++;
      if (place <= 3) d.podiums++;
      if (!d.best[TRACK.id] || tot < d.best[TRACK.id]) d.best[TRACK.id] = tot;
      save();
      return true;
    },
    has: id => d.unlocked.includes(id),
    unlock(id, cost = 0) {
      if (d.unlocked.includes(id)) return true;
      if (cost > d.gems) return false;
      d.gems -= cost;
      d.unlocked.push(id);
      save();
      return true;
    }, // for later unlocks (no shop in Phase 0)
    setGfx(v) {
      d.gfx = v;
      save();
    },
    reset() {
      d = Object.assign({}, D, { first: Date.now() });
      save();
    }
  };
})();
function saveHud() {
  const e = $('bank');
  if (e) e.textContent = SAVE.d.gems;
}
