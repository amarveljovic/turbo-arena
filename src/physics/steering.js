// ---------- steering and grip ----------
// Two angles: the path (r.vh, where he really goes) and the body (r.h = r.vh + r.slip). The stick asks for a yaw rate
// (r.yr), the body turns with some inertia (heavy ones a little later). On the road the path follows the body with the
// side grip of the ground (r.gsl = what is left between them: hardly anything on the road, a real slide on ice). In a
// drift the path follows the drift bend and the body stands at the drift angle (r.dsl); afterwards it straightens out
// and a share of it goes into the path.
function steerStep(r, dt) {
  if (r.slip === 0) r.dsl = r.gsl = 0; // set back from outside (rescue, end of the capsule)
  const late = (GEWICHT.ref / CAR.able.gewicht) ** GEWICHT.lenk;
  if (r.dDir) driftSteer(r, dt, late);
  else roadSteer(r, dt, late);
  r.slip = r.dsl + r.gsl;
  r.h = r.vh + r.slip;
  if (!r.me || r.cap > 0 || r.capBlend > 0 || r.fin) edgeHelp(r, dt);
}

function roadSteer(r, dt, late) {
  const flying = r.cap > 0;
  // calmer at high speed; the capsule may turn harder
  const calm = FAHR.lenkTempo * Math.min(flying ? 1 : FAHR.lenkTempoMax, r.spd / MAX);
  const want =
    r.steer *
    FAHR.lenkKraft *
    CAR.able.lenk *
    Math.min(1, r.spd / 8) *
    (1 - calm) *
    (flying ? 1.9 : 1) *
    CAR.ground.lenk *
    bankTurn(r, r.steer) *
    (r.air ? FAHR.luftLenk : 1);
  r.yr += (want - r.yr) * ek(FAHR.lenkFolgt * late, dt);
  if (r.dsl) {
    const back = r.dsl * ek(FAHR.driftErholung, dt);
    r.dsl -= back;
    r.vh += back * FAHR.driftAusgang;
    if (Math.abs(r.dsl) < 1e-4) r.dsl = 0;
  }
  const open = r.gsl + r.yr * dt;
  const grip =
    open * ek(CAR.ground.seite * (r.ndT > 0 ? FAHR.nachDriftGrip : 1) * (r.air && !flying ? FAHR.luftGrip : 1), dt);
  r.vh += grip;
  r.gsl = Math.max(-FAHR.maxRutsch, Math.min(FAHR.maxRutsch, open - grip));
}

// a banked road turns you in more willingly towards its lower side
const bankTurn = (r, side) => {
  const help = bankHelp(r, side);
  return 1 + help * (help > 0 ? STEIL.hinein : STEIL.hinaus);
};

// the stick sets the radius of the bend: pressed into it = tight, neutral = medium, against it = long and wide (linear
// in 1/radius, so a small movement of the thumb always does a little). At the start a kart still pushes outwards, a
// bike bites at once (DRIFTART).
const driftKind = r => DRIFTART[VEHICLES[r.vehicle].drift || 'breit'];
function driftSteer(r, dt, late) {
  const kind = driftKind(r);
  const into = r.steer * r.dDir;
  const rolling = Math.min(1, r.spd / 8);
  const middle = 1 / kind.mitte;
  const bend = middle + (into >= 0 ? 1 / kind.innen - middle : middle - 1 / kind.aussen) * into;
  r.dAge += dt;
  const want =
    r.dDir *
    Math.min(2.6, Math.max(r.spd, 7) * bend) *
    rolling *
    (0.5 + 0.5 * CAR.ground.drift) *
    (1 - kind.schub * Math.exp(-r.dAge / kind.schubZeit)) *
    bankTurn(r, r.dDir);
  // counter-steering is felt at once: while the stick moves, the path shifts a little with it, the radius does the rest
  const before = r.dk ?? into;
  r.dk = before + (into - before) * ek(13, dt);
  r.vh += r.dDir * (r.dk - before) * FAHR.driftKick * rolling;
  chargeStep(r, dt, kind);
  r.yr += (want - r.yr) * ek(FAHR.driftFolgt * late, dt);
  if (r.gsl) {
    r.dsl += r.gsl;
    r.gsl = 0;
  }
  r.vh += r.yr * dt;
  r.dsl +=
    (r.dDir * (kind.winkel + FAHR.driftWinkelLenk * into) - r.dsl) * ek(FAHR.driftRutschFolgt * CAR.ground.drift, dt);
}

// rivals and autopilots get some help near the edge. The player never does: an unseen hand there would feel like a
// wall.
function edgeHelp(r, dt) {
  const off = wrap(CAR.road - r.vh);
  const side = Math.sign(CAR.lat) || 1;
  const room = CAR.wall - Math.abs(CAR.lat);
  // wrong way round or already on the way back
  if (Math.abs(off) >= Math.PI / 2 || side * (Math.sin(r.vh) * CAR.n.x + Math.cos(r.vh) * CAR.n.z) <= 0) return;
  if (room < 6) r.vh += off * ek(Math.pow(1 - Math.max(0, room) / 6, 2) * (r.dDir ? 5 : 3.5), dt);
  if (!r.dDir || Math.abs(off) >= 0.5 || Math.abs(CAR.lat) >= W + KB * 0.5) return;
  // drifting at a shallow angle towards a wall: the closer, the less sideways speed is left, so the drift runs along
  // the edge instead of into it
  const out = side * Math.sin(wrap(r.vh - CAR.road)) * r.spd;
  const most = Math.max(0, Math.min(room - 1.1, W + KB * 0.5 - 0.5 - Math.abs(CAR.lat))) * 2.2;
  if (out > most) r.vh = CAR.road + side * Math.asin(Math.min(1, most / Math.max(r.spd, 1)));
}
