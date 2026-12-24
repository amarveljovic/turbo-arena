// ---------- how a vehicle moves on its wheels: drawing only, the driving itself never waits for it ----------
// One set of springs per racer: suspension (up/down), pitch, roll, the rider's lean and his look. motionTick turns them
// into the position of the body and of the four (or two) wheels; characters/driver_pose.js uses the same numbers for
// the rider. All values: OPT in config/fahrwerte.js.
const motionState = () => ({
  front: 0,
  rear: 0,
  st: 0,
  mx: 0.6,
  sus: 0,
  sv: 0,
  pl: 0,
  pv: 0,
  acc: 0,
  pit: 0,
  pv2: 0,
  rol: 0,
  rv: 0,
  ln: 0,
  lv: 0,
  hd: 0,
  kb: 0,
  kicked: false,
  nod: 0,
  sway: 0,
  boost: 0,
  raise: 0,
  swing: 0,
  item: null
});

// start trick: how hard the engine is being revved before the start (0..1), only the player shows it
const revving = r => (r.me && !RACE.go && RACE.charge ? Math.min(1, (RACE.gasAt - RACE.cd) / 1.2) : 0);

function motionTick(r, m, d, dt, t) {
  const kart = m.kart;
  const rev = revving(r);
  const [fa, ra] = m.mount.achsen;
  // wheels: roll by distance / radius; in a drift the front wheels point where the vehicle is going (counter-steer you
  // can see)
  const roll = (r.stun > 0 ? r.spd * 0.4 : r.spd) * dt;
  const TAU = Math.PI * 2;
  d.front = (d.front + roll / fa[1]) % TAU;
  d.rear = (d.rear + roll / ra[1]) % TAU;
  d.mx = kart ? 0.6 : 0.2;
  const slip = wrap(r.vh - r.h) - (r.vyw || 0);
  const steer = Math.max(-d.mx, Math.min(d.mx, slip * 0.95 + r.steer * (kart ? OPT.radLenk : OPT.radLenkBike)));
  d.st += (steer - d.st) * Math.min(1, dt * 9);
  if (dt > 0) {
    const h = Math.min(dt, 0.05);
    // suspension: a landing pushes the body down onto the wheels, in the air the wheels hang a little
    if (r.land > d.pl + 0.01) d.sv += 1.1 + Math.min(1.6, ((r.landK || 0.05) - 0.05) * 16);
    d.pl = r.land > 0 ? r.land : 0;
    d.sv += (-(d.sus - (r.air ? -0.035 : 0)) * 230 - d.sv * 13) * dt;
    d.sus = Math.max(-0.05, Math.min(0.11, d.sus + d.sv * dt));
    // pitch: squats on the throttle, dips its nose when braking, lifts it at the start of a turbo
    d.acc = (r.spd - d.pv) / dt;
    d.pv = r.spd;
    if (r.boostEdge && !d.kicked) d.pv2 += OPT.turboNicken;
    d.kicked = r.boostEdge;
    const pitch =
      Math.max(-0.07, Math.min(0.07, d.acc * OPT.nickAcc + (r.boost > 0 ? 0.02 : 0))) +
      rev * (0.05 + Math.sin(t * 60) * 0.008) +
      (r.air ? Math.max(-0.12, Math.min(0.1, -r.vy * 0.012)) : 0);
    d.pv2 += ((pitch - d.pit) * 110 - d.pv2 * 15) * h;
    d.pit += d.pv2 * h;
    // roll: karts lean outwards with the sideways force and swing back through the middle in a quick slalom (bikes lean
    // as a whole, render/racer_frame.js)
    const out =
      kart && r.ground
        ? Math.max(-OPT.rollMax, Math.min(OPT.rollMax, r.spd * r.yr * OPT.rollKurve + r.dDir * OPT.rollDrift))
        : 0;
    d.rv += ((out - d.rol) * 150 - d.rv * OPT.rollDaempf) * h;
    d.rol += d.rv * h;
    // rider: leans into the bend a touch late and swings back once; looks into the next bend and at a rival right
    // beside him
    const lean = Math.max(
      -OPT.fahrerMax,
      Math.min(OPT.fahrerMax, r.yr * OPT.fahrerKurve + r.steer * OPT.fahrerLenk + r.dDir * OPT.fahrerDrift)
    );
    d.lv += ((lean - d.ln) * OPT.fahrerFeder - d.lv * OPT.fahrerDaempf) * h;
    d.ln += d.lv * h;
    d.hd +=
      (Math.max(-1, Math.min(1, wrap(yawAt(r.idx + 18) - r.vh) * OPT.kopfKurve + lookAside(r))) - d.hd) *
      Math.min(1, dt * 5);
    d.kb += ((r.kick > 0 ? 1 : 0) - d.kb) * Math.min(1, dt * 14);
  }
  // road surface: a fine tremble (grass > stone > asphalt)
  const rough =
    r.ground && !r.air
      ? (r.gk > 0.3 ? OPT.vibGras : r.y > 0.4 || TUN[r.idx] ? OPT.vibStein : OPT.vibAsphalt) *
        Math.min(1, r.spd / MAX) *
        (Math.sin(t * 41 + r.id) * 0.6 + Math.sin(t * 67.3 + r.id * 3) * 0.4)
      : 0;
  m.body.position.y = -(d.sus + rough);
  m.body.rotation.set(-d.pit, 0, d.rol);
  // rider in the seat: tucks in on a boost, dips on a landing, crouches and trembles while revving, reels after a hit
  d.nod =
    (r.boost > 0 ? 0.07 : 0) -
    OPT.turboSitz * d.kb +
    rev * 0.1 +
    d.sus * 0.5 +
    (r.stun > 0 ? Math.sin(t * 20) * 0.05 : 0);
  d.sway = -(r.trick && r.air ? Math.sin(t * 14) * 0.1 : 0) - rev * Math.sin(t * 31) * 0.025;
  const q = r.react;
  if (q && q.t > 0) {
    q.t -= dt;
    if (q.k === 'cheer') {
      const k = Math.sin(Math.min(1, 1 - q.t / 0.9) * Math.PI);
      d.nod -= 0.16 * k;
      d.sway -= Math.sin(t * 16) * 0.09 * k;
    } else {
      const k = Math.min(1, q.t / 0.5);
      d.nod += 0.18 * k;
      d.sway -= Math.sin(t * 42) * 0.06 * k;
    }
    if (q.t <= 0) r.react = null;
  }
  wheelsPlace(m, d);
}

// a rival beside you (within 3 m along the road) turns your head
function lookAside(r) {
  const fx = Math.sin(r.vh);
  const fz = Math.cos(r.vh);
  for (const o of racers) {
    if (o === r || o.fall) continue;
    const dx = o.x - r.x;
    const dz = o.z - r.z;
    if (dx * dx + dz * dz < 20 && Math.abs(dx * fx + dz * fz) < 3) return Math.sign(dx * fz - dz * fx) * OPT.kopfGegner;
  }
  return 0;
}

// all wheels of a racer are one instanced mesh: every wheel is the unit wheel (radius 1, width 1) stretched to its axle
const WPL = {
  m: new T.Matrix4(),
  p: new T.Vector3(),
  q: new T.Quaternion(),
  s: new T.Vector3(),
  e: new T.Euler(0, 0, 0, 'YXZ')
};
function wheelsPlace(m, d) {
  let k = 0;
  for (const [x, radius, z, width, front] of m.mount.achsen) {
    for (const side of x ? [1, -1] : [1]) {
      const spin = front ? d.front : d.rear; // the wheel on the right is the same wheel turned round
      WPL.e.set(side * spin, (front ? d.st : 0) + (side < 0 ? Math.PI : 0), 0);
      WPL.m
        .compose(WPL.p.set(x * side, radius, z), WPL.q.setFromEuler(WPL.e), WPL.s.set(width, radius, radius))
        .multiply(m.wheels.userData.unit);
      m.wheels.setMatrixAt(k++, WPL.m);
    }
  }
  m.wheels.instanceMatrix.needsUpdate = true;
}
