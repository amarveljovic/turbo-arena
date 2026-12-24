// ---------- moving obstacles on a fixed clock (RACE.t): every rider sees the same thing, nothing is random ----------
// A track lists them in SEC.hazards (sides in metres from the middle, + = driver's left; heights above the road) and
// hangs a figure on each entry (h.m, an Object3D). Kinds:
//   pendulum {i, c, len, piv, amp, per, r}        swings across the road
//   roller   {i, from, to, r, roll, every}        rolls across the road in `roll` seconds, then waits outside
// falling  {i0, i1, wide, every, warn, r, seed} drops from the sky; a ring (h.ring) shows the spot `warn` seconds
// before
//   spring   {i, o, r, vy}                        throws riders up like a ramp, does no harm
// `shift` moves an entry on the clock. The state of an entry lies in h.s = {i, lat, y, live, k}.
const HAZARD_AT = {
  pendulum(h, t, s) {
    s.k = h.amp * Math.sin((t * 2 * Math.PI) / h.per);
    s.i = h.i;
    s.lat = h.c + h.len * Math.sin(s.k);
    s.y = h.piv - h.len * Math.cos(s.k) - h.r;
    s.live = true;
  },
  roller(h, t, s) {
    s.k = (t % h.every) / h.roll;
    s.i = h.i;
    s.lat = h.from + (h.to - h.from) * Math.min(1, s.k);
    s.y = 0;
    s.live = s.k < 1;
  },
  falling(h, t, s) {
    const n = Math.floor(t / h.every);
    const u = t - n * h.every;
    const f = q => {
      const x = Math.sin((n + 1) * q + h.seed * 17.3) * 43758.5453;
      return x - Math.floor(x);
    };
    s.n = n;
    s.k = u / h.warn;
    s.i = Math.round(h.i0 + f(12.99) * (h.i1 - h.i0));
    s.lat = (f(78.23) * 2 - 1) * h.wide;
    s.y = Math.max(0, (h.warn - u) * 70);
    s.live = u >= h.warn && u < h.warn + 0.22;
  },
  spring(h, t, s) {
    s.i = h.i;
    s.lat = h.o;
    s.y = 0;
    s.live = true;
    s.k = 0;
  }
};
// what a hit does to the rider (items/hits.js)
const HAZARD_KIND = { pendulum: 'tumble', roller: 'tumble', falling: 'mine' };
const hazardClock = h => (RACE.go ? RACE.t : 0) + (h.shift || 0) + 60;
const hazardAt = (h, t) => {
  HAZARD_AT[h.kind](h, t, h.s || (h.s = {}));
  return h.s;
};
function hazardsStep() {
  for (const h of SEC.hazards) {
    const s = hazardAt(h, hazardClock(h));
    if (h.kind === 'falling' && s.live && h.boom !== s.n) {
      h.boom = s.n;
      const p = at(s.i, s.lat, 0.4);
      const d = Math.sqrt(dist2(p, st));
      if (d < 120) {
        sfx('fw', 1 - d / 120);
        burst(p, '#ffe38a');
        burst(p, '#9fe8ff');
      }
    }
    for (const r of racers) {
      const di = idw(r.idx - s.i);
      const ds = (di > N / 2 ? di - N : di) * 0.6;
      if (Math.abs(ds) > 6) continue;
      const dl = latOf(r) - s.lat;
      const h0 = r.y - rampH(r.idx, latOf(r));
      const inside = ds * ds + dl * dl < (h.r + 0.55) ** 2;
      if (h.kind === 'spring') {
        if (inside && r.ground && r.stun <= 0 && !r.fall) {
          r.vy = h.vy;
          r.ground = false;
          r.air = true;
          r.airT = 0;
          r.trick = false;
          r.rampV = 0;
          h.hop = 0.5;
          if (r.me || dist2(r, st) < 900) sfx('swing');
        }
      } else if (inside && s.live && h0 < s.y + h.r * 2 && h0 + 1.7 > s.y) {
        if (!(h.hit || (h.hit = new Set())).has(r.id)) {
          h.hit.add(r.id);
          hitRacer(r, HAZARD_KIND[h.kind], 'track');
        }
      } else if (h.hit && ds * ds + dl * dl > (h.r + 2.5) ** 2) {
        h.hit.delete(r.id);
      }
    }
  }
}
// AI: where will it be when I get there? Then a lane beside it, on the side with more room
const hazardGuess = {};
function hazardsDodge(r, to) {
  for (const h of SEC.hazards) {
    if (h.kind === 'spring') continue;
    const ahead = idw((h.i ?? h.i0) - r.idx);
    const span = h.i === undefined ? h.i1 - h.i0 : 0;
    if (ahead > 95 && ahead < N - span) continue;
    HAZARD_AT[h.kind](h, hazardClock(h) + (h.i === undefined ? 0.5 : (ahead * 0.6) / Math.max(12, r.spd)), hazardGuess);
    const g = hazardGuess;
    const d = idw(g.i - r.idx);
    if (d < 3 || d > 95 || (h.kind !== 'falling' && !g.live) || (h.kind === 'falling' && g.k > 1.2)) continue;
    const room = h.r + 2.1;
    if (Math.abs(g.lat - to) < room) {
      const side = to >= g.lat ? 1 : -1;
      const a = g.lat + side * room;
      to = Math.abs(a) < W - 1 ? a : g.lat - side * room;
    }
  }
  return to;
}
// drawing: place the figures (TRACK.frame)
function hazardsFrame(dt, t) {
  for (const h of SEC.hazards) {
    const s = hazardAt(h, hazardClock(h));
    const m = h.m;
    if (!m) continue;
    if (h.kind === 'pendulum') {
      m.rotation.z = s.k;
      continue;
    }
    const p = at(s.i, s.lat, rampH(s.i, s.lat));
    if (h.kind === 'roller') {
      m.visible = s.live;
      m.position.set(p.x, p.y + h.r * 0.96, p.z);
      m.rotation.y = yawAt(h.i);
      m.children[0].rotation.z = -s.lat / h.r;
    } else if (h.kind === 'falling') {
      m.visible = s.k < 1.02;
      m.position.set(p.x, p.y + s.y + 0.6, p.z);
      m.rotation.y = t * 5;
      h.ring.visible = s.k < 1.14;
      h.ring.position.set(p.x, p.y + 0.09, p.z);
      h.ring.scale.setScalar(h.r * (1.9 - 0.9 * Math.min(1, s.k)));
      h.ring.material.opacity = Math.min(1, s.k * 2) * (0.55 + 0.45 * Math.sin(t * 18));
    } else if (h.kind === 'spring') {
      h.hop = Math.max(0, (h.hop || 0) - dt);
      const q = Math.sin(h.hop * 26) * h.hop * 0.7;
      m.scale.set(1 + q * 0.5, 1 - q, 1 + q * 0.5);
    }
  }
}
