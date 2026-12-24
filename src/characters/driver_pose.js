// ---------- what a rider does with his body: hands on the wheel or handlebar, leaning, looking, cheering, ducking,
// holding an item ----------
// Works on the skeleton of characters/rig.js; the numbers come from the racer (game state) and the springs of
// vehicles/motion.js.
const HAND = {
  L: new T.Vector3(),
  R: new T.Vector3(),
  foot: new T.Vector3(),
  pole: new T.Vector3(),
  q: new T.Quaternion(),
  spot: new T.Vector3()
};
const GRIP = (84 * Math.PI) / 180; // hands at "quarter to three" on a steering wheel

// where a hand (side +1 = left, -1 = right) holds the wheel or handlebar, in the space of the vehicle body
function gripSpot(mount, side, steer, out) {
  const L = mount.lenk;
  const [cx, cy, cz] = L.c;
  if (L.art === 'stange') {
    const a = steer * 0.42;
    return out.set(cx + side * L.R * Math.cos(a), cy, cz - side * L.R * Math.sin(a));
  }
  const a = GRIP * side + steer * 1.5;
  const t = (L.neig * Math.PI) / 180;
  const up = Math.cos(a) * L.R;
  return out.set(cx + Math.sin(a) * L.R, cy + up * Math.cos(t), cz + up * Math.sin(t));
}
// the steering wheel or handlebar itself
function steerTurn(pivot, mount, steer) {
  if (mount.lenk.art === 'stange') pivot.rotation.y = steer * 0.42;
  else pivot.children[0].rotation.z = steer * 1.5;
}

// m = model of the racer (racers/assemble.js), d = springs, f = face state
function driverPose(r, m, d, f, dt, t) {
  const B = m.rider.bones;
  const seat = m.seat;
  const q = r.react;
  const kart = m.kart;
  const steer = Math.max(-1, Math.min(1, d.st / d.mx));
  const fast = Math.min(1, Math.abs(r.spd) / MAX);
  const cheer = q && q.k === 'cheer' && q.t > 0 ? Math.sin(Math.min(1, 1 - q.t / 0.9) * Math.PI) : 0;
  const duck = q && q.k !== 'cheer' && q.t > 0 ? Math.min(1, q.t / 0.5) : 0;
  const win = r.fin && f.ex === 'cheer' && f.hold > 0 ? Math.min(1, f.hold * 2) : 0;
  const sad = r.fin && f.ex === 'frown' && f.hold > 0 ? Math.min(1, f.hold * 2) : 0;
  const stunt = r.trickT > 0 ? Math.sin(Math.min(1, r.trickT / 0.42) * Math.PI) : 0;
  const strike = r.ham >= 0 ? Math.min(1, r.ham / 0.18) : -1;
  d.boost += ((r.boost > 0 ? 1 : 0) - d.boost) * Math.min(1, dt * 8);
  // item: raised beside the head while he has it, one swing of the arm when it is gone
  if (d.item && !r.item && RACE.go) d.swing = 0.45;
  d.item = r.item;
  if (d.swing > 0) d.swing -= dt;
  const holding = m.holding && !duck ? 1 : 0;
  const swing = d.swing > 0 ? 1 - d.swing / 0.45 : 0;
  d.raise += (holding - d.raise) * Math.min(1, dt * 9);

  // seat: nods with the throttle, turns a little with the wheel, bounces with joy; the lean itself comes from the spine
  seat.position.y = m.mount.sitz[1] + Math.abs(Math.sin(t * 9)) * 0.05 * win;
  seat.rotation.set(d.nod, -d.st * 0.18, d.sway + Math.sin(t * 9) * 0.05 * win);
  const lean = d.ln * (kart ? 1.3 : 0.9) + Math.sin(t * 2.3 + r.id) * 0.01 * fast;
  const nod = 0.1 - 0.2 * d.boost - 0.12 * win + 0.1 * duck + 0.16 * sad + (kart ? 0 : 0.1 + 0.12 * fast);
  for (const [n, k] of driverPose.spine) RIG.turn(B[n], nod * k, -steer * 0.12 * k, -lean * k);
  // head: looks along the bend and stays upright while the body leans; shakes sadly after a bad finish, breathes while
  // standing
  const hx = 0.04 * d.boost - 0.18 * win + Math.sin(t * 2.6 + r.id * 1.7) * 0.02 * (1 - fast);
  const hy = d.hd * 0.5 + d.st * 0.18 + Math.sin(t * 8) * 0.35 * sad;
  const hz = d.ln * 0.8;
  RIG.turn(B.neck, hx * 0.35 - nod * 0.25, hy * 0.4, hz * 0.4);
  RIG.turn(B.Head, hx * 0.65 - nod * 0.45, hy * 0.6, hz * 0.6);

  // hands: on the grips, or up (cheer), pulled in (hit), one swing (item gone), item held up beside the head
  HAND.q.copy(seat.quaternion).invert();
  const up = Math.max(cheer * 0.85, win, stunt * 0.95);
  const A = m.rider.arm;
  for (const side of [1, -1]) {
    const p = gripSpot(m.mount, side, steer, side > 0 ? HAND.L : HAND.R)
      .sub(seat.position)
      .applyQuaternion(HAND.q);
    if (up > 0)
      p.lerp(
        HAND.spot.set(
          side * (A.x + A.len * (m.rider.toy ? 0.55 : 0.3)),
          A.y + A.len * (m.rider.toy ? 0.7 : 0.86) + Math.sin(t * 17 + side) * 0.04 * up,
          A.z + (m.rider.toy ? 0.16 : 0.06)
        ),
        Math.min(1, up)
      );
    if (side < 0 && d.raise > 0.01)
      p.lerp(HAND.spot.set(-A.x - A.len * 0.34, A.y + A.len * 0.52, A.z + A.len * 0.32), d.raise);
    if (side < 0 && swing > 0)
      p.lerp(HAND.spot.set(-0.08, A.y + 0.02, A.z + A.len * 0.95), Math.sin(swing * Math.PI) * 0.95);
    if (side < 0 && strike >= 0)
      // hammer: from behind the head down to the front
      p.set(-A.x * (1 - 0.6 * strike), A.y + A.len * (0.7 - 0.95 * strike), A.z + A.len * (-0.1 + 0.95 * strike));
    if (duck > 0) p.lerp(HAND.spot.set(side * 0.16, A.y - 0.05, A.z + 0.24), duck * 0.8);
    RIG.turn(side > 0 ? B.LeftShoulder : B.RightShoulder, 0, 0, side * (up * 0.35 + (side < 0 ? d.raise * 0.22 : 0)));
    HAND.pole.set(side * 0.7, -0.55, -0.25);
    if (side > 0) RIG.limb(B.LeftArm, B.LeftForeArm, B.LeftHand, p, HAND.pole);
    else RIG.limb(B.RightArm, B.RightForeArm, B.RightHand, p, HAND.pole);
  }
  m.hold.position.copy(HAND.R);

  // feet: on the pedals (right = gas) or foot rests, knees up and a bit out
  const [fx, fy, fz] = m.mount.fuss;
  const P = seat.position;
  for (const side of [1, -1]) {
    HAND.foot.set(side * fx, fy - P.y - (side < 0 && r.gas && kart ? 0.03 : 0), fz - P.z);
    HAND.pole.set(side * 0.25, 1, 0.3);
    const F = side > 0 ? B.LeftFoot : B.RightFoot;
    if (side > 0) RIG.limb(B.LeftUpLeg, B.LeftLeg, F, HAND.foot, HAND.pole);
    else RIG.limb(B.RightUpLeg, B.RightLeg, F, HAND.foot, HAND.pole);
    RIG.level(F, m.rider.toe);
  }
  steerTurn(m.steer, m.mount, steer);
}
driverPose.spine = [
  ['Spine02', 0.3],
  ['Spine01', 0.35],
  ['Spine', 0.35]
];
