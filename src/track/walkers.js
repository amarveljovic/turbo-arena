// ---------- walkers: figures that cross the road slowly (tunnel workers, forest folk ...) ----------
// The track package builds the figures and fills `critters`; movement, contact and drawing are the same everywhere.
// One entry: {m: mesh, i: track point, lat, lo..hi: way across, dir, spd, ph: phase, hit: Set, x, y, z, hop, r2:
// contact radius²}
const critters = [];
function walkersStep(dt) {
  for (const c of critters) {
    c.lat += c.dir * c.spd * dt;
    if (c.lat > c.hi) {
      c.dir = -1;
      c.lat = c.hi;
    }
    if (c.lat < c.lo) {
      c.dir = 1;
      c.lat = c.lo;
    }
    const p = at(c.i, c.lat);
    c.x = p.x;
    c.z = p.z;
    c.y = p.y;
    if (c.hop > 0) c.hop -= dt;
    // one contact slows a rider once
    for (const r of racers) {
      const d2 = (r.x - c.x) ** 2 + (r.z - c.z) ** 2;
      if (d2 < c.r2 && r.y < 0.9) {
        if (!c.hit.has(r.id)) {
          c.hit.add(r.id);
          c.hop = 0.3;
          if (!prot(r) && r.stun <= 0) {
            gemLoss(r);
            r.spd *= 0.6;
            r.bump = 0.4;
            r.dDir = 0;
            r.dT = 0;
            if (r.me) {
              sfx('bump');
              flash('Rums!', '#ffd27a');
            }
          }
        }
      } else if (d2 > 16) {
        c.hit.delete(r.id);
      }
    }
  }
}
function walkersFrame(t) {
  for (const c of critters) {
    c.m.position.set(
      c.x,
      c.y + (c.hop > 0 ? Math.sin((c.hop / 0.3) * Math.PI) * 0.25 : Math.abs(Math.sin(t * 5 + c.ph)) * 0.04),
      c.z
    );
    c.m.rotation.y = yawAt(c.i) + (c.dir > 0 ? -Math.PI / 2 : Math.PI / 2);
  }
}
// AI: a lane beside a walker it sees
function walkersDodge(r, to) {
  for (const c of critters) {
    const d = idw(c.i - r.idx);
    if (d > 4 && d < 80 && Math.abs(c.lat + c.dir * 1.2 - to) < 2.8) return c.lat + (to > c.lat ? 3.4 : -3.4);
  }
  return to;
}
