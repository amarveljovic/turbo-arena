// ---------- walls: how far a vehicle may go to the side, and what happens when it touches ----------
// how far the vehicle's middle may go to each side here: the drawn wall face minus half its width, and a step up
// beside it (upper rampart line, side of a ramp) counts as a wall for the vehicle's SIDE, not only for its middle
const WLIM = [0, 0];
const stepUp = (i, j, l, y) => rampH(i, l) > y || rampH(j, l) > y;
function wallLim(r, i, lat) {
  const hw = r.hw || 0.95;
  const lim = WF[i] - hw;
  let hi = lim;
  let lo = -lim;
  if (openEdge(i)) {
    WLIM[0] = -EDGE.face - 3;
    WLIM[1] = EDGE.face + 3;
    return WLIM;
  } // open edge: no wall line, the posts are solid (edgePush) and the middle past the post line falls
  const j = idw(i + 1);
  const y = r.y + 0.6; // this and the next point: the nose reaches past the point's border
  // a step right in front of his middle (far side of a gap) is no side wall: stepAhead() in height.js stops him there
  if (!stepUp(i, j, lat, y)) {
    for (const s of [1, -1]) {
      const e = lat + s * hw;
      if (stepUp(i, j, e, y)) {
        let a = lat;
        let b = e;
        for (let k = 0; k < 7; k++) {
          const m = (a + b) / 2;
          if (stepUp(i, j, m, y)) b = m;
          else a = m;
        }
        if (s > 0) hi = Math.min(hi, a - hw);
        else lo = Math.max(lo, a + hw);
      }
    }
  }
  WLIM[0] = lo;
  WLIM[1] = hi;
  return WLIM;
}
// after a shove from another rider: back inside the walls at once (the bridge's open edge stays open)
function wallKeep(r) {
  if (r.fall || r.fin) return;
  const i = (r.idx = nearest(r));
  if (openEdge(i)) {
    edgePush(r);
    return;
  }
  const p = P[i];
  const n = NL[i];
  const lat = (r.x - p.x) * n.x + (r.z - p.z) * n.z;
  const lo = wallLim(r, i, lat)[0];
  const hi = WLIM[1];
  const t = lat > hi ? hi : lat < lo ? lo : lat;
  if (t !== lat) {
    r.x += n.x * (t - lat);
    r.z += n.z * (t - lat);
  }
}

// ---------- open edge: posts, pillars and towers are solid ----------
// The vehicle counts as two circles (front and rear). Whoever touches something is pushed out in small steps (no snap),
// and loses the part of his motion that goes into it: while driving, his way turns along it like at a wall; while
// falling, only the fall is slowed. Returns true when he touched something.
function edgePush(r) {
  if (!EDGE.near(r.idx) || !edgeOverlap(r)) return false;
  const t = TG[r.idx];
  const n = NL[r.idx];
  const far = Math.hypot(SHIFT.s, SHIFT.l);
  const px = t.x * SHIFT.s + n.x * SHIFT.l;
  const pz = t.z * SHIFT.s + n.z * SHIFT.l;
  // the direction out of it, one metre long
  const outX = t.x * (SHIFT.s / far) + n.x * (SHIFT.l / far);
  const outZ = t.z * (SHIFT.s / far) + n.z * (SHIFT.l / far);
  r.x += px;
  r.z += pz;
  r.postHit = 1;
  if (r.fall) {
    const into = r.fvx * outX + r.fvz * outZ;
    if (into < 0) {
      r.fvx -= into * outX;
      r.fvz -= into * outZ;
    }
    return true;
  }
  // the drawn vehicle glides out, like after a push by a rival
  r.vox = (r.vox || 0) - px;
  r.voz = (r.voz || 0) - pz;
  edgeSlide(r, outX, outZ);
  return true;
}

// How far he has to move to touch nothing any more, in track coordinates: s = metres along the track, l = to the left.
// The result is in SHIFT; false = he touches nothing.
const SHIFT = { s: 0, l: 0 };
function edgeOverlap(r) {
  const t = TG[r.idx];
  const n = NL[r.idx];
  const dx = r.x - P[r.idx].x;
  const dz = r.z - P[r.idx].z;
  const ownS = dx * t.x + dz * t.z;
  const ownL = dx * n.x + dz * n.z;
  const hx = Math.sin(r.h);
  const hz = Math.cos(r.h);
  const noseS = hx * t.x + hz * t.z;
  const noseL = hx * n.x + hz * n.z;
  let hit = false;
  let pushedOn = false; // something behind him pushes him on
  let pushedBack = false; // something ahead pushes him back
  let postSide = 0; // side of the road the touched post stands on
  let toDeck = 0; // metres sideways until he is free of it
  SHIFT.s = SHIFT.l = 0;
  for (const o of EDGE.obs) {
    const away = L[o.i] + (o.ds || 0) - L[r.idx];
    if (Math.abs(away) > (o.cr ? o.cr + 3 : 14) || r.y + 1.3 < o.y0 || r.y > o.y1) continue;
    for (const end of [-1, 1]) {
      const s = ownS + SHIFT.s + end * CONT.o * noseS - away;
      const l = ownL + SHIFT.l + end * CONT.o * noseL;
      if (o.cr) outOfTower(o, s, l);
      else outOfBox(o, s, l);
      if (OUTWARD.far >= CONT.r) continue;
      const deep = CONT.r - OUTWARD.far;
      SHIFT.s += OUTWARD.s * deep;
      SHIFT.l += OUTWARD.l * deep;
      hit = true;
      if (OUTWARD.s > 0.3) pushedOn = true;
      if (OUTWARD.s < -0.3) pushedBack = true;
      if (o.cr) continue;
      postSide = Math.sign(o.o);
      const past = Math.max(0, Math.abs(s) - o.hs);
      const free = Math.abs(o.o) - o.hl - Math.sqrt(Math.max(0, CONT.r * CONT.r - past * past));
      toDeck = Math.max(toDeck, postSide * l - free);
    }
  }
  // wedged between two posts (the gap is shorter than the vehicle): out sideways onto the deck
  if (pushedOn && pushedBack && postSide) {
    SHIFT.s = 0;
    SHIFT.l = -postSide * toDeck;
  }
  return hit;
}

// from a point (s, l) to the nearest side of an obstacle: OUTWARD = direction away from it and distance
const OUTWARD = { s: 0, l: 0, far: 0 };
function outOfTower(o, s, l) {
  const beside = l - o.o;
  const middle = Math.hypot(s, beside) || 1e-4;
  OUTWARD.s = s / middle;
  OUTWARD.l = beside / middle;
  OUTWARD.far = middle - o.cr;
}
function outOfBox(o, s, l) {
  const ds = s - Math.max(-o.hs, Math.min(o.hs, s));
  const dl = l - Math.max(o.o - o.hl, Math.min(o.o + o.hl, l));
  OUTWARD.far = Math.hypot(ds, dl);
  if (OUTWARD.far < 1e-4) {
    // the point is inside the box: out to the nearer side
    OUTWARD.s = 0;
    OUTWARD.l = Math.abs(o.o) > Math.abs(l) ? -Math.sign(o.o) : Math.sign(o.o);
    return;
  }
  OUTWARD.s = ds / OUTWARD.far;
  OUTWARD.l = dl / OUTWARD.far;
}

// his way turns along the face, to the side nearer to where he was going (head-on: the way of the track), and a little
// off it, like at a wall; the steeper the hit, the more speed is lost
function edgeSlide(r, outX, outZ) {
  const vx = Math.sin(r.vh);
  const vz = Math.cos(r.vh);
  const into = vx * outX + vz * outZ;
  if (into >= 0) return;
  let alongX = vx - into * outX;
  let alongZ = vz - into * outZ;
  const along = Math.hypot(alongX, alongZ);
  if (along < 0.2) {
    const t = TG[r.idx];
    const way = Math.sign(t.x * -outZ + t.z * outX) || 1;
    alongX = -outZ * way;
    alongZ = outX * way;
  } else {
    alongX /= along;
    alongZ /= along;
  }
  const off = Math.min(WAND.abprall, Math.asin(Math.min(1, -into)) * 0.2);
  const newX = alongX * Math.cos(off) + outX * Math.sin(off);
  const newZ = alongZ * Math.cos(off) + outZ * Math.sin(off);
  const turn = wrap(Math.atan2(newX, newZ) - r.vh);
  r.vh += turn;
  r.h += turn;
  r.voh = (r.voh || 0) - turn * 0.85;
  if (r.hit > 0) return;
  const loss = Math.min(0.45, WAND.verlust + WAND.verlustWinkel * -into);
  r.spd *= 1 - loss;
  r.hit = 0.3;
  r.wallHit = (r.wallHit || 0) + 1;
  if (loss > 0.1 && r.me) sfx('bump');
}

// false = he has fallen over an open edge or had to be put back on the track
function wallStep(r, dt) {
  if (edgePush(r)) CAR.lat = latOf(r);
  const lat = CAR.lat;
  const open = openEdge(r.idx);
  const lo = wallLim(r, r.idx, lat)[0];
  const hi = WLIM[1];
  if (open && Math.abs(lat) > EDGE.post && (r.y < 0.5 || Math.abs(lat) > EDGE.face)) {
    startFall(r);
    return false;
  } // his middle has passed the line of the posts (in the air: the deck)
  if (Math.abs(lat) > (open ? EDGE.face : CAR.wall) + 3 || !isFinite(r.x + r.z)) {
    // safety net: whoever is outside the world is put back at once
    r.safeI = r.safeI ?? r.idx;
    const spd = r.spd;
    startFall(r);
    respawn(r);
    r.spd = Math.max(r.spd, Math.min(spd * 0.5, 20));
    return false;
  }
  if (lat > hi) hitWall(r, dt, 1, hi - lat);
  else if (lat < lo) hitWall(r, dt, -1, lo - lat);
  return true;
}

// the path turns along the wall with a small bounce away (the shown body follows within 0.1 s, so nothing snaps); the
// steeper the hit, the more speed is lost, and he can steer away at once
function hitWall(r, dt, side, push) {
  const n = CAR.n;
  r.x += n.x * push;
  r.z += n.z * push;
  const into = Math.sin(r.vh - CAR.road) * side;
  if (into <= 0) return;
  const angle = Math.asin(Math.min(1, into));
  const bounce = Math.min(WAND.abprall, angle * 0.2) * (GEWICHT.ref / CAR.able.gewicht) ** GEWICHT.wand;
  const turn = wrap(
    (Math.cos(r.vh - CAR.road) >= 0 ? CAR.road - side * bounce : CAR.road + Math.PI + side * bounce) - r.vh
  );
  r.vh += turn;
  r.h += turn;
  r.voh = (r.voh || 0) - turn * 0.85;
  if (r.yr * Math.cos(r.vh - CAR.road) * side > 0) r.yr *= 0.5;
  if (r.hit > 0) {
    r.spd = Math.max(0, r.spd - WAND.schleifen * dt);
    return;
  } // scraping along it
  const steep = Math.sin(Math.min(angle, 1.2));
  const loss = r.dDir
    ? Math.min(0.3, WAND.driftVerlust + WAND.driftWinkel * steep)
    : Math.min(0.45, WAND.verlust + WAND.verlustWinkel * steep);
  r.spd *= 1 - loss * (GEWICHT.ref / CAR.able.gewicht) ** GEWICHT.wand;
  r.hit = 0.3;
  r.wallHit = (r.wallHit || 0) + 1;
  if (loss > 0.06) bandeHit(r.x, r.z, Math.min(1, loss * 4));
  if (loss > 0.1 && r.sparkCd <= RACE.t && (r.me || dist2(r, st) < 900)) {
    r.sparkCd = RACE.t + 0.45;
    const out = side * (r.hw || 0.95);
    if (r.me) sfx('bump');
    wallFx(r, v3(r.x + n.x * out, r.ey + 0.7, r.z + n.z * out));
  }
}
