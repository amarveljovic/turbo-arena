// ---------- one physics step (PHYS.h = 1/120 s) for one racer ----------
// c = what the driver wants: {steer (+ = left), drift, gas, brake, trick}. The order matters: dizzy and spells > drift
// > speed > direction > move > walls > up and down > lap. Only numbers of r change here; the picture follows later
// (render/racer_frame.js).
// CAR is the racer being moved right now: what he wants, what his set can do (config/garage.js) and where he stands.
const CAR = {
  steer: 0,
  drift: false,
  gas: false,
  brake: false,
  trick: false, // the driver's wishes (spells and hits change them)
  able: null,
  speed: 1, // values of rider x vehicle x wheels; factor on the top speed
  n: null,
  lat: 0,
  road: 0,
  wall: 0, // road here: its side, metres to the left of the middle, heading, room up to the wall
  dx: 0,
  dz: 0, // the way he goes in this step
  grass: 0,
  ground: null
}; // share of grass under the wheels; grip of the ground (surfOf)

function drive(r, dt, c) {
  if (r.fall) {
    fallStep(r, dt);
    return;
  }
  CAR.steer = c.steer;
  CAR.drift = c.drift;
  CAR.gas = c.gas;
  CAR.brake = c.brake;
  CAR.trick = c.trick;
  CAR.able = statsOf(r);
  CAR.speed = CAR.able.tempo;
  const pushed = r.boost > 0;
  dizzyStep(r, dt);
  spellStep(r, dt);
  if (r.fin) {
    CAR.steer = steerTo(r, 16, 0);
    CAR.drift = false;
    CAR.gas = true;
  } else {
    r.lapT += dt;
    r.tot += dt;
  }
  r.gas = CAR.gas;
  // the stick reaches the wheels in about 40 ms, back to the middle a little softer; a reversal counts as turning in
  const back = Math.abs(CAR.steer) < Math.abs(r.steer) && CAR.steer * r.steer >= 0;
  r.steer += (CAR.steer - r.steer) * ek(back ? FAHR.lenkZurueck : FAHR.lenkGlaett, dt);
  standOn(r);
  driftStep(r, dt);
  speedStep(r, dt);
  steerStep(r, dt);
  CAR.dx = Math.sin(r.vh);
  CAR.dz = Math.cos(r.vh);
  r.x += CAR.dx * r.spd * dt;
  r.z += CAR.dz * r.spd * dt;
  standOn(r);
  if (wallStep(r, dt) && heightStep(r, dt)) {
    lapStep(r);
    groundFx(r);
  }
  if (!pushed && r.boost > 0) r.boostEdge = true;
}

// nearest point of the road and what it is like there
function standOn(r) {
  const i = (r.idx = nearest(r));
  r.ey = EL[i];
  CAR.n = NL[i];
  CAR.lat = latOf(r);
  CAR.road = Math.atan2(TG[i].x, TG[i].z);
  CAR.wall = WF[i] - (r.hw || 0.95);
}
// the stick an autopilot holds to reach the point `ahead` points further on
const steerTo = (r, ahead, lat) => {
  const p = at(r.idx + ahead, lat);
  return Math.max(-1, Math.min(1, wrap(Math.atan2(p.x - r.x, p.z - r.z) - r.vh) * 3));
};

// dizzy after a hit: no steering, no gas; every kind of hit brakes, spins and pushes in its own way (TREFFER,
// config/fahrwerte.js)
function dizzyStep(r, dt) {
  if (r.stun > 0) {
    r.stun -= dt;
    CAR.steer = 0;
    CAR.drift = false;
    CAR.gas = false;
    const hit = TREFFER[r.stunType];
    if (hit) {
      r.spinA += dt * hit.dreht;
      r.spd = Math.max(hit.bis, r.spd - hit.bremst * dt);
      if (hit.schiebt) {
        const n = NL[r.idx];
        r.x += n.x * r.slideDir * hit.schiebt * dt;
        r.z += n.z * r.slideDir * hit.schiebt * dt;
      }
    }
    if (r.stun <= 0) {
      r.recover = 1.2;
      r.spinA = 0;
    }
  } else if (r.recover > 0) {
    r.recover -= dt;
  }
  if (r.hitProt > 0) r.hitProt -= dt;
}

// items that change the driving: curse (slower), mirror beetle (steering swapped, four hard turns shake it off),
// Turbo-Kapsel (drives by itself)
function spellStep(r, dt) {
  if (r.decoy > 0) r.decoy -= dt;
  if (r.curse > 0) {
    r.curse -= dt;
    CAR.speed *= 0.92;
  }
  if (r.invert > 0) {
    r.invert -= dt;
    const side = Math.abs(CAR.steer) > 0.6 ? Math.sign(CAR.steer) : 0;
    if (side && side !== r.invS) {
      r.invS = side;
      if (++r.invN >= 4) {
        r.invert = 0;
        if (r.me) flash('Käfer abgeschüttelt!', '#9ff3e0');
      }
    }
    CAR.steer = -CAR.steer;
  }
  if (r.cap > 0) {
    r.cap -= dt;
    CAR.speed *= 1.65;
    CAR.drift = false;
    CAR.gas = true;
    CAR.steer = steerTo(r, 30, 0);
    r.boost = Math.max(r.boost, 0.05);
    r.bMul = 1;
    if (r.cap <= 0) {
      Object.assign(r, { capBlend: 0.6, boost: 0.6, bMul: 1.15, vh: yawAt(r.idx), slip: 0, yr: 0 });
      r.model.B.visible = true;
      if (r.comet) r.comet.visible = false;
      r.hitBy.clear();
    }
  } else if (r.capBlend > 0) {
    // the stick comes back to the driver bit by bit
    r.capBlend -= dt;
    const auto = steerTo(r, 30, latOf(r));
    const k = Math.max(0, r.capBlend / 0.6);
    CAR.steer = auto * k + CAR.steer * (1 - k);
  }
}

// laps count from start line to start line, but only with the far side of the track in between
function lapStep(r) {
  const share = r.idx / N;
  const before = r.prevPr;
  if (share > 0.4 && share < 0.6) r.cp = true;
  if (!r.fin && before > 0.85 && share < 0.15 && r.cp) {
    r.laps.push(r.lapT);
    r.cp = false;
    r.lapT = 0;
    if (r.lap >= LAPS) {
      finish(r);
    } else {
      r.lap++;
      if (r.me) {
        lapBanner(r.lap);
        beep(r.lap >= LAPS ? 1320 : 990, 0.2);
      }
    }
  }
  if (before < 0.15 && share > 0.85) r.cp = false;
  if (r.me && !RACE.fw && r.lap === LAPS && r.cp && !r.fin && r.idx >= FW.at[0] && r.idx < FW.at[1]) {
    RACE.fw = true;
    FW.fire();
  } // the fireworks of the track, once per race
  r.prevPr = share;
}

// what flies off the wheels
function groundFx(r) {
  if (!r.ground || !(r.me || dist2(r, st) < 1600)) return;
  if (r.dDir && (r.me || dice() < 0.35)) driftFx(r, r.lvl, Math.min(1, r.dT / LV[2]));
  if (CAR.grass > 0.3 && r.spd > 8 && dice() < (r.me ? 0.2 : 0.03)) dirtFx(r);
  if (r.grass && r.me && r.spd > 12 && dice() < 0.5) grassFx(r);
  const under = TRACK.surface(r.idx);
  if (under === 'schnee' && r.spd > 12 && dice() < (r.me ? 0.3 : 0.05)) snowFx(r);
  if (under === 'eis' && (r.dDir || Math.abs(r.slip) > 0.06) && dice() < (r.me ? 0.5 : 0.1)) iceFx(r);
}
