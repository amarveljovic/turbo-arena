// ---------- up and down: steps, gaps, jumps and landings. Heights (r.y) are metres above the road ----------
// false = he has fallen or was put back, the rest of this step is off
function heightStep(r, dt) {
  let floor = rampH(r.idx, CAR.lat);
  if (r.pLat === undefined) rememberPlace(r);
  if (floor - r.y > 0.6) floor = stepAhead(r);
  r.hit -= dt;
  if (r.y < -1.6 && TRACK.deepGap(r.idx)) {
    startFall(r);
    return false;
  } // over a gap without a bottom: the guard comes
  if (r.ground && r.y < -1) {
    r.pitT = (r.pitT || 0) + dt;
    if (r.pitT > 0.3) {
      const back = TRACK.gapBack(r);
      if (!back) {
        startFall(r);
        return false;
      }
      floor = outOfPit(r, back);
    }
  } else {
    r.pitT = 0;
  }
  rememberPlace(r);
  if (r.ground && r.stun <= 0 && Math.abs(CAR.lat) < W + KB - 0.5 && !inGap(r.idx, CAR.lat) && r.y > -0.5) {
    r.safeI = r.idx;
    r.safeLat = CAR.lat;
  }
  if (r.ground) followRoad(r, dt, floor);
  else flyStep(r, dt, floor);
  return true;
}
const rememberPlace = r => {
  r.px = r.x;
  r.pz = r.z;
  r.pIdx = r.idx;
  r.pLat = CAR.lat;
};

// a step up that nobody can drive onto is a wall: beside him (side of a ramp or an upper line) he slides along it, in
// front of him (far side of a gap) he bumps back. Gives back the floor he stands on then.
function stepAhead(r) {
  const beside = rampH(r.idx, r.pLat);
  if (beside - r.y <= 0.6) {
    const push = r.pLat - CAR.lat;
    r.x += CAR.n.x * push;
    r.z += CAR.n.z * push;
    CAR.lat = r.pLat;
    r.vh += wrap(CAR.road - r.vh) * 0.2;
    if (r.hit <= 0) {
      r.spd *= 0.94;
      r.hit = 0.25;
    }
    return beside;
  }
  r.x = r.px - CAR.dx * 0.45;
  r.z = r.pz - CAR.dz * 0.45;
  CAR.lat = r.pLat;
  r.spd *= 0.25;
  r.boost = 0;
  const floor = Math.min(rampH(r.pIdx, CAR.lat), rampH(idw(r.pIdx - 2), CAR.lat));
  return floor - r.y > 0.6 ? -9 : floor;
}

// dropped into a gap: back onto the road behind it, facing the right way
function outOfPit(r, { i, o, h, say }) {
  const p = at(i, o);
  const yaw = yawAt(i);
  Object.assign(r, {
    x: p.x,
    z: p.z,
    idx: i,
    y: h,
    vh: yaw,
    h: yaw,
    slip: 0,
    yr: 0,
    spd: Math.max(16, r.spd * 0.4),
    dDir: 0,
    dT: 0,
    pick: false,
    pitT: 0,
    recover: 0.8,
    vy: 0
  });
  CAR.lat = o;
  if (r.me) {
    flash(say, '#9ff3ff');
    sfx('splat');
  }
  return h;
}

function flyStep(r, dt, floor) {
  r.vy -= FAHR.schwerkraft * TRACK.gravity(r) * dt;
  r.y += r.vy * dt;
  r.airT += dt;
  if (r.y <= floor && r.vy <= 0) land(r, floor);
}

function land(r, floor) {
  const hard = Math.min(1, -r.vy / 9);
  Object.assign(r, {
    y: floor,
    vy: 0,
    ground: true,
    land: 0.16 + 0.12 * hard,
    landK: (0.05 + 0.09 * hard) * (CAR.able.gewicht / GEWICHT.ref) ** GEWICHT.lande
  });
  if (r.air) {
    if (r.me && r.airT > 0.2) sfx('land');
    if (r.airT > 0.3 && (r.me || inView(r, 30))) landFx(r, hard);
    if (r.trick) {
      const [short, long] = FAHR.trickBoost;
      const seconds = short + (long - short) * Math.min(1, r.airT / FAHR.trickFlug);
      if (r.boost <= seconds) {
        r.boost = seconds;
        r.bMul = FAHR.trickMul;
        r.bSoft = true;
      }
      r.bCol = '#7ff6ff';
      r.kick = 0.25;
      if (r.me) {
        sfx('turbo', 'land');
        flash('Landeboost!', '#7ff6ff');
      }
    }
  }
  r.air = r.trick = false;
}

// On the road. The climb rate comes from the last rise of the floor as a whole: the floor rises in small steps per
// track point, so a single physics step would see either nothing or double, and every jump would start differently.
function followRoad(r, dt, floor) {
  if (floor >= r.y - 0.02) {
    const rise = floor - r.y;
    r.rampA = (r.rampA || 0) + dt;
    if (rise > 0.002) {
      r.rampV = rise / Math.max(r.rampA, 1e-4);
      r.rampA = 0;
    } else if (r.rampA > 0.09) {
      r.rampV = 0;
    }
    r.y = floor;
  } else if (r.y - floor > 0.12 && (r.rampV > 1 || r.y - floor > FAHR.kleben || nearLip(r))) {
    Object.assign(r, {
      ground: false,
      air: true,
      airT: 0,
      trick: false,
      vy: r.rampV > 1 ? Math.min(9, r.rampV * 0.95 + 1.4) : 0,
      rampV: 0
    });
  } else {
    r.y = floor;
  }
}
