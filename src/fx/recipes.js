// ---------- recipes: what a moment of the race looks like, and what the player's hand feels. Physics and items only
// say what happened. ----------
// an explosion cools down through the colours of the night sky
const SMOKE = ['#ffe9b8', '#ff9d6b', '#ff6fa8', '#8a5cff', '#4d3fa8'];
const PARTY = ['#ff5fa2', '#ffd23a', '#3ce6a0', '#3a9bff', '#b98cff'];
const HIT_COLOUR = { slip: '#b98cff', mine: '#ffb020', drone: '#3a8bff', tumble: '#ff5fa2', ball: '#5cf07a' };
const GROUND = { dust: '#d8ccb4', grass: ['#8fd14a', '#5f9e2e'], ...TRACK.ground };
const STILL = v3(0, 0, 0);
const FXV = new T.Vector3();
const FXP = new T.Vector3();
const RIDE = new T.Vector3();
const inView = (p, far) => dist2(p, st) < far * far;
const riding = (r, share) => RIDE.set(Math.sin(r.vh) * r.spd * share, 0, Math.cos(r.vh) * r.spd * share);
// a point behind a rider
const spot = (r, back, up) => FXP.set(r.x - Math.sin(r.h) * back, r.ey + r.y + up, r.z - Math.cos(r.h) * back);
// n particles in every direction: speed along the ground, up into the air (m/s); colours take turns; ride = they travel
// along with somebody
function spray(kind, n, p, colours, speed, up, life, size, ride = STILL) {
  for (let k = 0; k < n; k++) {
    const a = dice() * 6.283;
    const s = speed * (0.4 + 0.6 * dice());
    emit(
      kind,
      p,
      colours[k % colours.length],
      FXV.set(ride.x + Math.cos(a) * s, up * (0.35 + 0.8 * dice()), ride.z + Math.sin(a) * s),
      life * (0.7 + 0.5 * dice()),
      size * (0.7 + 0.6 * dice())
    );
  }
}
// n sparks backwards out of a rider, w = how far they fan out
function jet(kind, n, r, p, colours, speed, w, life, size) {
  const hx = Math.sin(r.h);
  const hz = Math.cos(r.h);
  for (let k = 0; k < n; k++) {
    const s = speed * (0.5 + 0.6 * dice());
    emit(
      kind,
      p,
      colours[k % colours.length],
      FXV.set(-hx * s + spread(w), 1 + dice() * w * 0.6, -hz * s + spread(w)),
      life * (0.7 + 0.5 * dice()),
      size * (0.7 + 0.6 * dice())
    );
  }
}

// --- big moments
function boom(p, c) {
  emit(GLOW, p, '#ffe2a0', STILL, 0.3, 3.6);
  emit(STAR, p, '#fff8e0', STILL, 0.24, 3.2);
  emit(RING, p, c, STILL, 0.5, 1.1);
  spray(PUFF, 9, p, SMOKE.slice(2), 6, 4, 1.2, 0.62);
  spray(PUFF, 11, p, SMOKE.slice(0, 3), 9, 5.5, 0.62, 0.55);
  spray(STAR, 9, p, [c, '#ffffff', '#ffd23a'], 11, 9, 0.9, 0.42);
  spray(SPARK, 12, p, ['#fff1c0', c], 15, 8, 0.5, 0.07);
}
function burst(p, c) {
  emit(GLOW, p, c, STILL, 0.22, 1.7);
  spray(STAR, 7, p, [c, '#ffffff'], 6, 5, 0.55, 0.34);
  spray(SPARK, 6, p, [c], 9, 5, 0.35, 0.05);
}
function shatter(p, c = '#3a8bff') {
  emit(GLOW, p, c, STILL, 0.2, 1.5);
  spray(SHARD, 11, p, [c, '#e6f2ff', '#ffd27a'], 7, 6, 0.9, 0.24);
  spray(SPARK, 6, p, ['#ffffff', c], 10, 5, 0.35, 0.05);
}
// the ring grows to HAM_R, exactly as far as the hammer reaches
function hammerFx(r, p) {
  const v = riding(r, 0.9);
  emit(RING, p, '#6fc4ff', v, 0.42, HAM_R / RING.grow);
  emit(RING, p, '#bfe6ff', v, 0.3, (HAM_R / RING.grow) * 0.6);
  emit(GLOW, p, '#7fd0ff', v, 0.22, 2.4);
  spray(SPARK, 14, p, ['#ffffff', '#7fd0ff'], 16, 7, 0.45, 0.07, v);
  spray(PUFF, 10, p, [GROUND.dust], 11, 1.5, 0.5, 0.4, v);
  spray(STAR, 7, p, ['#7fd0ff', '#fff1c0'], 8, 8, 0.6, 0.36, v);
}
function hitBurst(r, type, level) {
  const p = spot(r, 0, 1);
  const c = HIT_COLOUR[type];
  const v = riding(r, 0.5);
  emit(GLOW, p, c, v, 0.22, 1.6 + level * 0.5);
  emit(STAR, p, '#ffffff', v, 0.18, 1.6 + level * 0.6);
  spray(STAR, 5 + level * 3, p, [c, '#ffffff', '#ffd23a'], 6 + level * 2, 5 + level * 2, 0.7, 0.36, v);
  spray(SPARK, 6 + level * 3, p, ['#ffffff', c], 11, 6, 0.4, 0.06, v);
  if (level) spray(PUFF, 3 + level, p, ['#ffffff', c], 8, 2, 0.5, 0.3, v);
  if (r.me) buzz(['light', 'medium', 'heavy'][level]);
}
function firework(x, y, z, n = 36) {
  const p = v3(x, y, z);
  const c = PARTY[(dice() * 5) | 0];
  const c2 = PARTY[(dice() * 5) | 0];
  emit(GLOW, p, c, STILL, 0.35, 9);
  for (let k = 0; k < n; k++) {
    const a = dice() * 6.283;
    const u = 2 * dice() - 1;
    const w = Math.sqrt(1 - u * u);
    const s = 15 + dice() * 5;
    emit(
      k % 4 ? SPARK : STAR,
      p,
      k % 3 ? c : c2,
      FXV.set(Math.cos(a) * w * s, u * s, Math.sin(a) * w * s),
      1.2 + dice() * 0.4,
      k % 4 ? 0.16 : 0.8,
      4
    );
  }
}

// --- driving
function driftFx(r, lvl, charge) {
  const c = lvl ? LVC[lvl - 1] : '#fff3cf';
  const s = r.spd * OPT.funkenMit - 3;
  const hx = Math.sin(r.vh);
  const hz = Math.cos(r.vh); // the sparks travel along with the wheel
  for (const w of rearWheels(r)) {
    const p = FXP.set(w.x, r.ey + r.y + 0.12, w.z);
    for (let k = r.me && lvl > 1 ? 2 : 1; k--;)
      emit(
        SPARK,
        p,
        c,
        FXV.set(hx * s + spread(9), 2.4 + dice() * 4 * (0.6 + charge), hz * s + spread(9)),
        0.24 + charge * 0.14,
        0.036 + lvl * 0.008
      );
    if (!r.me) continue;
    if (lvl) {
      if (dice() < 0.14 + lvl * 0.07)
        emit(STAR, p, c, FXV.set(hx * s + spread(5), 3 + dice() * 3, hz * s + spread(5)), 0.36, 0.24 + lvl * 0.07);
    } else if (dice() < 0.3) {
      emit(
        PUFF,
        p,
        GROUND.dust,
        FXV.set(hx * (s - 2) + spread(2), 1 + dice(), hz * (s - 2) + spread(2)),
        0.4,
        OPT.rauch * (0.4 + dice() * 0.3)
      );
    }
  }
}
// charge glow at the rear wheels, drawn anew for every picture
function chargeFx(r, t) {
  const c = LVC[r.lvl - 1];
  for (const w of rearWheels(r)) {
    const y = r.ey + r.y + 0.16;
    const s = 0.34 + r.lvl * 0.13 + spread(0.12);
    glint(GLOW, w.x, y, w.z, c, s * 2, 0.75);
    glint(STAR, w.x, y, w.z, c, s * 1.5, 0.9, t * 9 + w.x);
    glint(STAR, w.x, y, w.z, '#ffffff', s * 0.7, 0.9, -t * 7);
  }
}
function turboFx(r, c) {
  const p = spot(r, 1.2, 0.4);
  const v = riding(r, 0.8);
  emit(GLOW, p, c, v, 0.2, 1.25);
  jet(SPARK, 14, r, p, [c, '#ffffff'], 9 - r.spd * 0.5, 7, 0.35, 0.055);
  jet(STAR, 6, r, p, [c, '#ffffff'], 7 - r.spd * 0.5, 6, 0.5, 0.34);
  emit(RING, spot(r, 0.8, 0.08), c, v, 0.35, 0.35);
  if (r.me) buzz('turbo');
}
function trickFx(r) {
  const p = spot(r, 0, 0.8);
  const v = riding(r, 0.9);
  emit(GLOW, p, '#9ff3ff', v, 0.2, 1.6);
  spray(STAR, 9, p, ['#9ff3ff', '#ffffff', '#ffd23a'], 6, 3, 0.5, 0.34, v);
  if (r.me) buzz('trick');
}
function wallFx(r, p) {
  if (r.me) buzz('wall');
  spray(SPARK, 8, p, ['#ffe9a0', '#ffffff'], 9, 5, 0.35, 0.05);
  emit(STAR, p, '#fff1c0', STILL, 0.14, 0.8);
}
function landFx(r, hard) {
  const p = spot(r, 0, 0.12);
  const v = riding(r, 0.55);
  const n = r.me ? 7 + Math.round(hard * 6) : 4;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * 6.283 + dice() * 0.5;
    const s = 4 + hard * 4;
    emit(
      PUFF,
      p,
      GROUND.dust,
      FXV.set(v.x + Math.sin(a) * s, 0.6 + dice(), v.z + Math.cos(a) * s),
      0.45 + hard * 0.25,
      0.3 + hard * 0.2
    );
  }
  if (hard > 0.5) emit(RING, p, '#ffffff', v, 0.3, 0.35);
  if (r.me) buzz('land');
}
function dirtFx(r) {
  const p = spot(r, 1.4, 0.25);
  emit(
    PUFF,
    p,
    GROUND.dust,
    FXV.set(spread(2) - Math.sin(r.vh) * 2, 1 + dice(), spread(2) - Math.cos(r.vh) * 2),
    0.7,
    0.26 + dice() * 0.2
  );
}
function grassFx(r) {
  emit(
    SHARD,
    spot(r, 1.2, 0.2),
    GROUND.grass[(dice() * 2) | 0],
    FXV.set(spread(4), 2 + dice() * 3, spread(4)),
    0.5,
    0.13
  );
}
// powder behind the wheels on snow, chips of ice when somebody slides
function snowFx(r) {
  emit(
    PUFF,
    spot(r, 1.4, 0.2),
    '#f4f6ff',
    FXV.set(spread(2.5) - Math.sin(r.vh) * 1.5, 1.4 + dice(), spread(2.5) - Math.cos(r.vh) * 1.5),
    0.55,
    0.22 + dice() * 0.2
  );
}
function iceFx(r) {
  emit(
    SHARD,
    spot(r, 1.2, 0.12),
    dice() < 0.5 ? '#bff2ff' : '#ffffff',
    FXV.set(spread(5), 1.5 + dice() * 2.5, spread(5)),
    0.45,
    0.1
  );
}
function slipstreamFx(r) {
  const p = spot(r, -2, 0.6 + dice() * 0.8);
  const s = dice() < 0.5 ? -1.3 : 1.3;
  const hx = Math.sin(r.h);
  const hz = Math.cos(r.h);
  p.x += hz * s;
  p.z -= hx * s;
  emit(SPARK, p, '#e8f6ff', FXV.set(-hx * 26, 0, -hz * 26), 0.18, 0.05, 0);
}
function revFx(r, k) {
  jet(PUFF, 1, r, spot(r, 1.5, 0.45), [dice() < 0.5 ? '#ffcf8a' : '#ff8a5f'], 3 + k * 4, 1, 0.3, 0.13 + k * 0.1);
}

// --- items on their way
function trailFx(p, c) {
  emit(STAR, p, c, FXV.set(spread(1), 0.6, spread(1)), 0.4, 0.24);
  emit(GLOW, p, c, STILL, 0.16, 0.55);
}
function cometFx(r) {
  const p = spot(r, 2, 1.2);
  emit(dice() < 0.5 ? STAR : PUFF, p, PARTY[(dice() * 5) | 0], FXV.set(spread(3), dice() * 2, spread(3)), 0.55, 0.4, 0);
}
function boxFx(p) {
  emit(GLOW, p, '#bfe6ff', STILL, 0.2, 1.5);
  spray(SHARD, 8, p, ['#bff6ff', '#ffd6f2', '#fff2b8'], 6, 5, 0.6, 0.24);
  spray(STAR, 7, p, PARTY, 7, 5, 0.55, 0.34);
}
function gemFx(p, n) {
  emit(GLOW, p, '#7ff6ff', STILL, 0.18, 1.1);
  spray(STAR, n, p, ['#7ff6ff', '#ffffff'], 3.5, 4, 0.45, 0.26);
}
const twinkleFx = (p, w) =>
  emit(STAR, FXP.set(p.x + spread(w), p.y + spread(w), p.z + spread(w)), '#ffffff', STILL, 0.45, 0.26);
const smokeFx = p =>
  emit(PUFF, p, '#dfe3f2', FXV.set(spread(1.5), 1 + dice(), spread(1.5)), 0.55, 0.16 + dice() * 0.12);
// stars around the head of somebody who has just been hit
function dizzyFx(r, t) {
  const y = r.ey + r.y + (r.model.kart ? 2.3 : 2.5);
  const k = Math.min(1, r.stun * 2);
  for (let i = 0; i < 4; i++) {
    const a = t * 7 + i * 1.571;
    glint(
      STAR,
      r.x + Math.cos(a) * 0.75,
      y + Math.sin(a * 2) * 0.08,
      r.z + Math.sin(a) * 0.75,
      i % 2 ? '#ffffff' : '#ffd23a',
      0.3,
      k,
      a
    );
  }
}
