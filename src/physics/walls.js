// ---------- walls: how far a vehicle may go to the side, and what happens when it touches ----------
// v20.6: how far the vehicle's middle may go to each side here: the drawn wall face minus half its width, and a step up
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
  } // v24.9 open edge: no wall line, the posts are solid (edgePush) and the middle past the post line falls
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
// v24.9: solid things at an open edge (EDGE.obs of the track: posts, parapet ends, towers). The vehicle is two circles
// (nose and tail, CONT) against boxes (and round towers) in track coordinates. It is pushed out along the nearest face
// in small steps (no snap); the part of the motion into the face is taken away: while driving the travel direction
// turns along it (like the wall), while falling the fall velocity loses that part. Returns true when it touched
// something.
function edgePush(r) {
  const i = r.idx;
  if (!EDGE.near(i)) return false;
  const p = P[i];
  const n = NL[i];
  const t = TG[i];
  const dx = r.x - p.x;
  const dz = r.z - p.z;
  const sK = dx * t.x + dz * t.z;
  const lat = dx * n.x + dz * n.z;
  const hx = Math.sin(r.h);
  const hz = Math.cos(r.h);
  const fa = hx * t.x + hz * t.z;
  const fl = hx * n.x + hz * n.z;
  let ps = 0;
  let pl = 0;
  let hit = false;
  let fw = 0;
  let bw = 0;
  let lq = 0;
  let sg = 0;
  for (const o of EDGE.obs) {
    const sd = L[o.i] + (o.ds || 0) - L[i];
    if (Math.abs(sd) > (o.cr ? o.cr + 3 : 14) || r.y + 1.3 < o.y0 || r.y > o.y1) continue;
    for (const c of [-1, 1]) {
      const cs = sK + ps + c * CONT.o * fa - sd;
      const cl = lat + pl + c * CONT.o * fl;
      let es, el, d;
      if (o.cr) {
        const b = cl - o.o;
        const dd = Math.hypot(cs, b) || 1e-4;
        es = cs / dd;
        el = b / dd;
        d = dd - o.cr;
      } // round tower: distance to its wall
      else {
        const qs = Math.max(-o.hs, Math.min(o.hs, cs));
        const ql = Math.max(o.o - o.hl, Math.min(o.o + o.hl, cl));
        es = cs - qs;
        el = cl - ql;
        d = Math.hypot(es, el);
        if (d < 1e-4) {
          es = 0;
          el = Math.abs(o.o) > Math.abs(cl) ? -Math.sign(o.o) : Math.sign(o.o);
        } else {
          es /= d;
          el /= d;
        }
      } // middle inside a box: out to the nearer side
      if (d >= CONT.r) continue;
      const k = CONT.r - d;
      ps += es * k;
      pl += el * k;
      hit = true;
      if (es > 0.3) fw = 1;
      if (es < -0.3) bw = 1;
      if (!o.cr) {
        const g = Math.sign(o.o);
        const ao = Math.max(0, Math.abs(cs) - o.hs);
        lq = Math.max(lq, g * cl - (Math.abs(o.o) - o.hl - Math.sqrt(Math.max(0, CONT.r * CONT.r - ao * ao))));
        sg = g;
      }
    }
  }
  if (!hit) return false;
  if (fw && bw && sg) {
    ps = 0;
    pl = -sg * lq;
  } // wedged between two posts (the gap is shorter than the vehicle): out sideways onto the deck
  const L2 = Math.hypot(ps, pl);
  const ns = ps / L2;
  const nl = pl / L2;
  const wx = t.x * ns + n.x * nl;
  const wz = t.z * ns + n.z * nl;
  const px = t.x * ps + n.x * pl;
  const pz = t.z * ps + n.z * pl;
  r.x += px;
  r.z += pz;
  r.postHit = 1;
  if (!r.fall) {
    r.vox = (r.vox || 0) - px;
    r.voz = (r.voz || 0) - pz;
  } // the drawn vehicle glides out (like a contact push), no snap
  if (r.fall) {
    const vn = r.fvx * wx + r.fvz * wz;
    if (vn < 0) {
      r.fvx -= vn * wx;
      r.fvz -= vn * wz;
    }
    return true;
  }
  const vx = Math.sin(r.vh);
  const vz = Math.cos(r.vh);
  const vn = vx * wx + vz * wz;
  if (vn < 0) {
    // along the face (the side nearer to the way it was going; head-on: the way of the track), turned off it a little
    // like the wall
    let tx = vx - vn * wx;
    let tz = vz - vn * wz;
    const tl = Math.hypot(tx, tz);
    if (tl < 0.2) {
      const sg = Math.sign(t.x * -wz + t.z * wx) || 1;
      tx = -wz * sg;
      tz = wx * sg;
    } else {
      tx /= tl;
      tz /= tl;
    }
    const dfl = Math.min(WAND.abprall, Math.asin(Math.min(1, -vn)) * 0.2);
    const nx = tx * Math.cos(dfl) + wx * Math.sin(dfl);
    const nz = tz * Math.cos(dfl) + wz * Math.sin(dfl);
    const dv = wrap(Math.atan2(nx, nz) - r.vh);
    r.vh += dv;
    r.h += dv;
    r.voh = (r.voh || 0) - dv * 0.85;
    if (r.hit <= 0) {
      const loss = Math.min(0.45, WAND.verlust + WAND.verlustWinkel * -vn);
      r.spd *= 1 - loss;
      r.hit = 0.3;
      r.wallHit = (r.wallHit || 0) + 1;
      if (loss > 0.1 && r.me) sfx('bump');
    }
  }
  return true;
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
