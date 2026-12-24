// ---------- speed: boost pads, grass, top speed, engine and brake ----------
function speedStep(r, dt) {
  padStep(r, dt);
  // grass only where grass lies (beside the road, not on ramps or bridges); the outer wheels touch it first, so it
  // blends in instead of biting at a line
  const lat = CAR.lat;
  const off = GRASS[r.idx] && r.ground && r.y < TRACK.floor(r.idx, lat) + 0.05;
  CAR.grass = off ? Math.max(0, Math.min(1, (Math.abs(lat) - (W + KB - 1)) / FAHR.grasRand)) : 0;
  r.grass = CAR.grass > 0.5;
  const ground = (CAR.ground = surfOf(r, CAR.grass, CAR.able, dt));
  const climb = climbOf(r);
  const top = topSpeed(r, ground, climb);
  if (r.boost > 0) {
    r.boost -= dt;
    if (r.spd < top * 0.97) r.spd += (top * 0.97 - r.spd) * ek(r.bSoft ? 6 : r.bPush || 16, dt);
    if (r.boost <= 0) {
      r.bSoft = false;
      r.bPush = 0;
    }
  }
  if (CAR.brake && !r.dDir && !r.fin) {
    r.spd = Math.max(0, r.spd - FAHR.bremse * ground.laengs * dt);
  } else if (CAR.gas || r.dDir) {
    // a strong push from standstill that fades softly into the top speed; too fast (after a turbo) comes down softly
    // too
    if (r.spd < top) {
      const x = 1 - r.spd / top;
      const push =
        (FAHR.antritt * CAR.able.antritt * x + FAHR.antrittRest * Math.sqrt(x)) *
        ground.laengs *
        (r.air ? FAHR.luftSchub : 1);
      r.spd = Math.min(top, r.spd + (push - GEFAELLE.zug * climb * x) * dt);
    } else {
      r.spd = Math.max(
        top,
        r.spd -
          (CAR.grass > 0 ? FAHR.grasBremse : FAHR.ueberTempo * (GEWICHT.ref / CAR.able.gewicht) ** GEWICHT.schwung) * dt
      );
    }
  } else {
    r.spd = Math.max(0, r.spd - (FAHR.ausrollen + GEFAELLE.zug * climb) * dt);
  }
  // turning without a drift costs a little, on a banked road less
  if (!r.dDir && r.ground && r.cap <= 0)
    r.spd = Math.max(
      0,
      r.spd -
        FAHR.kurvenBremse *
          r.steer *
          r.steer *
          Math.min(1, r.spd / MAX) *
          Math.max(0, 1 - STEIL.bremse * Math.max(0, bankHelp(r, r.steer))) *
          dt
    );
}

function topSpeed(r, ground, climb) {
  if (r.fin) return 20; // after the finish line everybody rolls on calmly
  let top = Math.max(MAX * (r.boost > 0 ? r.bMul : 1), r.gems >= GEM.max ? MAX * GEM.bonus : 0) * CAR.speed;
  // a turbo carries you across the grass
  if (r.boost <= 0 && r.cap <= 0) top *= (1 - FAHR.gras * CAR.grass * (2 - CAR.able.traktion)) * ground.tempo;
  if (r.dDir && r.cap <= 0) top *= 1 - FAHR.driftTempo * (0.3 + 0.7 * (r.kn || 0));
  if (r.cap <= 0) top *= 1 - GEFAELLE.tempo * climb * (r.boost > 0 ? GEFAELLE.turbo : 1);
  return top;
}

function padStep(r, dt) {
  if (r.padT > 0) {
    r.padT -= dt;
    return;
  }
  if (!r.ground) return;
  for (const pad of SEC.pads) {
    const along = idw(r.idx - pad.i + 5);
    if (
      along >= 10 ||
      Math.abs(CAR.lat - pad.o) >= (pad.w || 3.2) / 2 + 0.3 ||
      Math.abs(r.y - rampH(pad.i, pad.o)) >= 0.5
    )
      continue;
    if (r.boost <= 0.42) {
      r.boost = 0.42;
      r.bMul = 1.2;
      r.bSoft = true;
    }
    r.bCol = '#ff9a2f';
    r.padT = 0.6;
    r.kick = 0.15;
    if (r.me) {
      sfx('pad');
      buzz('pad');
    }
    return;
  }
}
