// ---------- things that hang on a rider and swing: ears, tails, scarves, wings, feelers, fins ----------
// The models call these bones X_<kind><number or side>. Each one is a small pendulum: it is pushed back by the wind and
// by accelerating, outwards in a bend, up and down by the suspension; the kind says how stiff it is and whether it
// flutters or flaps by itself.
//   [stiffness, damping, wind (rad at full speed), push, flutter (rad), flutter speed (1/s)]
const SWING = {
  Ohr: [210, 15, -0.16, 0.5, 0.03, 13],
  Fuehler: [150, 8, -0.3, 0.9, 0.05, 9],
  Antenne: [240, 7, -0.12, 0.8, 0.03, 17],
  Feder: [130, 10, -0.35, 0.8, 0.05, 11],
  Knospe: [150, 11, -0.12, 0.6, 0.03, 5],
  Flosse: [190, 13, -0.18, 0.5, 0.05, 8],
  Schweif: [60, 8, 0.1, 1, 0.13, 2.6],
  Schal: [70, 8, 0.55, 1.2, 0.2, 12],
  Arm: [90, 9, -0.2, 0.9, 0.09, 3.4],
  Fluegel: [90, 9, 0, 0.35, 0, 0]
};
function swingRig(bones) {
  return Object.keys(bones)
    .filter(n => n.startsWith('X_'))
    .map((n, i) => {
      const kind = /^X_([A-Za-z]+?)(?=\d|_|$)/.exec(n)[1];
      const side = n.endsWith('_L') ? 1 : n.endsWith('_R') ? -1 : 0;
      return {
        b: bones[n],
        k: SWING[kind],
        wing: kind === 'Fluegel',
        side,
        ph: i * 1.3 + side,
        x: 0,
        z: 0,
        vx: 0,
        vz: 0
      };
    });
}
// push = {back: acceleration (m/s²), side: sideways force (m/s²), up: spring speed (m/s)}; fast = 0..1
function swingTick(list, push, fast, dt, t) {
  const h = Math.min(dt, 0.033);
  const back = Math.max(-14, Math.min(14, push.back)) * 0.013;
  const side = Math.max(-24, Math.min(24, push.side)) * 0.011;
  for (const s of list) {
    const [stiff, damp, wind, gain, amp, hz] = s.k;
    const a = amp * (0.35 + 0.65 * fast);
    const tx = wind * fast - back * gain + push.up * 0.1 * gain + Math.sin(t * hz + s.ph) * a * 0.6;
    const tz = -side * gain + Math.cos(t * hz * 0.77 + s.ph) * a;
    s.vx += ((tx - s.x) * stiff - s.vx * damp) * h;
    s.vz += ((tz - s.z) * stiff - s.vz * damp) * h;
    s.x += s.vx * h;
    s.z += s.vz * h;
    // wings beat about the upright axis, faster with speed
    RIG.turn(s.b, s.x, s.wing ? (Math.sin(t * (6 + 9 * fast)) * (0.1 + 0.16 * fast) + 0.08) * s.side : 0, s.z);
  }
}
