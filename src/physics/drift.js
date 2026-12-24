// ---------- drift: hop > pick a side > slide and charge > let go = drift turbo ----------
function driftStep(r, dt) {
  const tap = CAR.drift && !r.prevDrift;
  if (tap && r.ground && r.spd > 8 && !nearLip(r))
    Object.assign(r, { vy: FAHR.hop, ground: false, air: false, dDir: 0, dT: 0, pick: true, pickT: 0, pickA: 0 });
  trickStep(r, dt, tap);
  if (r.pick) pickSide(r, dt);
  const level = r.dT >= LV[2] ? 3 : r.dT >= LV[1] ? 2 : r.dT >= LV[0] ? 1 : 0;
  r.lvl = r.dDir ? level : 0;
  if (r.dDir && level > r.lvlPrev) {
    r.lvlPrev = level;
    if (r.me) {
      beep([0, 660, 880, 1175][level], 0.12, 0.05);
      buzz('level');
    }
  }
  if (r.dDir && (!CAR.drift || r.spd < 6)) {
    if (level && !CAR.drift) driftTurbo(r, level);
    r.dDir = 0;
    r.dT = 0;
    r.ndT = FAHR.nachDriftZeit;
  }
  if (!r.dDir) r.dT = 0;
  if (r.ndT > 0) r.ndT -= dt;
  r.prevDrift = CAR.drift;
}

// the first clear push of the stick after the hop decides the side; whoever waits too long only hopped
function pickSide(r, dt) {
  if (!CAR.drift) {
    r.pick = false;
    return;
  }
  r.pickA += dt;
  if (r.ground) r.pickT += dt;
  if (Math.abs(r.steer) > 0.25 && r.spd > 8 && r.pickA > 0.07)
    Object.assign(r, { dDir: Math.sign(r.steer), dk: null, dAge: 0, pick: false, lvlPrev: 0 });
  else if (r.pickT > 0.28) r.pick = false;
}

// the better the level, the longer the push
function driftTurbo(r, level) {
  const [seconds, speed, push] = BOOST[level - 1];
  const colour = LVC[level - 1];
  Object.assign(r, {
    boost: Math.max(r.boost, seconds * CAR.able.mini),
    bMul: speed,
    bPush: push,
    bSoft: false,
    bCol: colour,
    kick: Math.max(r.kick || 0, 0.2 + level * 0.06)
  });
  if (r.me || inView(r, 30)) turboFx(r, colour);
  if (r.me) {
    flash(LVN[level - 1] + ' Drift-Turbo!', colour);
    sfx('turbo', 'd' + level);
  }
}

// the charge follows the bend that is really driven (1/radius) and the speed; it starts with the hop, not in a ramp
// jump, and never while scraping along a wall. Nothing extra past the last level.
function chargeStep(r, dt, kind) {
  if (r.air) return;
  const bend = Math.abs(r.yr) / Math.max(r.spd, 1);
  const tight = Math.max(0, Math.min(1, (bend - 1 / 250) / (1 / kind.innen - 1 / 250)));
  const fast = Math.max(0, Math.min(1, (r.spd - LADUNG.tempoMin) / (LADUNG.tempoVoll - LADUNG.tempoMin)));
  r.kn = tight;
  r.dT = Math.min(
    LV[2] + 1,
    r.dT +
      dt *
        60 *
        fast *
        (LADUNG.proBild[0] + (LADUNG.proBild[1] - LADUNG.proBild[0]) * tight) *
        kind.laden *
        (1 + (CAR.able.mini - 1) * LADUNG.miniAnteil) *
        (r.hit > 0 ? 0 : 1)
  );
}

// a trick: fresh tap on drift or a flick of the phone within the take-off window, once per jump
function trickStep(r, dt, tap) {
  if (CAR.trick || tap) r.trickBuf = 0.22;
  else if (r.trickBuf > 0) r.trickBuf -= dt;
  if (r.trickBuf > 0 && r.air && !r.trick && r.airT < 0.6) {
    r.trick = true;
    r.trickT = 0;
    r.trickBuf = 0;
    if (r.me || inView(r, 30)) trickFx(r);
    if (r.me) sfx('swing');
  }
}
