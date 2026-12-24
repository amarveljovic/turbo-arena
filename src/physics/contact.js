// ---------- racers among each other: pushing and slipstream ----------
// Every vehicle is two circles (nose and tail, CONT), the same size for cars and bikes. Whoever is heavier is pushed
// less.
function contactStep(dt) {
  for (let i = 0; i < racers.length; i++) {
    for (let j = i + 1; j < racers.length; j++) {
      const a = racers[i];
      const b = racers[j];
      const apart = dist2(a, b);
      if (apart < 16 && !a.fall && !b.fall && Math.abs(a.y - b.y) < 1.2) {
        const touch = overlap(a, b);
        if (touch) pushApart(a, b, touch);
      } else if (apart > 25) {
        a.hitBy.delete(b.id);
        b.hitBy.delete(a.id);
      }
    }
  }
  for (const r of racers) if (r.ct > 0) r.ct -= dt;
}

// the deepest overlap of the two pairs of circles: how deep, and the direction from a to b
function overlap(a, b) {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const ax = Math.sin(a.h) * CONT.o;
  const az = Math.cos(a.h) * CONT.o;
  const bx = Math.sin(b.h) * CONT.o;
  const bz = Math.cos(b.h) * CONT.o;
  let best = null;
  for (const s of [-1, 1])
    for (const q of [-1, 1]) {
      const x = dx + bx * q - ax * s;
      const z = dz + bz * q - az * s;
      const far = Math.hypot(x, z);
      const deep = CONT.r * 2 - far;
      if (deep > (best ? best.deep : 0) && far > 1e-4) best = { deep, x: x / far, z: z / far };
    }
  return best;
}

function pushApart(a, b, { deep, x, z }) {
  const ma = massOf(a);
  const mb = massOf(b);
  const toA = (deep * mb) / (ma + mb);
  const toB = (deep * ma) / (ma + mb);
  // the physics moves at once, the shown vehicle glides after it (vox, voz)
  a.x -= x * toA;
  a.z -= z * toA;
  b.x += x * toB;
  b.z += z * toB;
  a.vox = (a.vox || 0) + x * toA;
  a.voz = (a.voz || 0) + z * toA;
  b.vox = (b.vox || 0) - x * toB;
  b.voz = (b.voz || 0) - z * toB;
  wallKeep(a);
  wallKeep(b);
  if (a.stun <= 0 && b.stun <= 0) {
    const hard = Math.min(1, deep * 3);
    shove(a, x, z, -1, hard, (2 * mb) / (ma + mb));
    shove(b, x, z, 1, hard, (2 * ma) / (ma + mb));
    if (!(a.ct > 0) && !(b.ct > 0) && deep > 0.04) {
      a.bump = b.bump = 0.3;
      if (a.me || b.me) sfx('bump');
    }
    a.ct = b.ct = 0.35;
  }
  for (const [r, other] of [
    [a, b],
    [b, a]
  ]) {
    // whoever is protected (capsule) knocks the other one over; a crown changes heads
    if (prot(r) && !prot(other) && !r.hitBy.has(other.id)) {
      r.hitBy.add(other.id);
      hitRacer(other, 'tumble', 'item', r, r);
    }
    passCurse(r, other);
  }
}

// the push also turns the path a little; the one who drives into the other loses some speed, the one in front gains a
// bit.
// away = side of r the push comes from (-1 for a, 1 for b); heavier > 1 when the other one is the heavier
function shove(r, x, z, away, hard, heavier) {
  const fx = Math.sin(r.vh);
  const fz = Math.cos(r.vh);
  const into = -away * (fx * x + fz * z);
  const turn = (fz * x - fx * z) * away * CONT.turn * hard * heavier * (r.dDir ? 0.4 : 1);
  r.vh += turn;
  r.h += turn;
  r.voh = (r.voh || 0) - turn;
  if (into > 0.5) r.spd *= 1 - Math.min(0.2, CONT.loss * hard * (into - 0.5) * 2 * heavier);
  else if (into < -0.5) r.spd = Math.min(Math.max(r.spd, MAX * 0.5), r.spd * (1 + CONT.loss * 0.6 * hard));
}

// staying close behind a rival at speed charges a small push, for everybody
function slipstreamStep(dt) {
  for (const r of racers) {
    if (r.wsCd > 0) {
      r.wsCd -= dt;
      continue;
    }
    const free =
      r.ground &&
      r.stun <= 0 &&
      !r.fall &&
      !r.fin &&
      r.boost <= 0 &&
      r.cap <= 0 &&
      !r.dDir &&
      r.spd > MAX * FAHR.windMinTempo;
    r.ws = free && racers.some(o => inSlipstream(r, o)) ? (r.ws || 0) + dt : Math.max(0, (r.ws || 0) - dt * 2);
    if (r.ws >= FAHR.windZeit) {
      Object.assign(r, {
        ws: 0,
        wsCd: 1.5,
        boost: FAHR.windDauer,
        bMul: FAHR.windMul,
        bSoft: true,
        bCol: '#dff6ff',
        kick: 0.15,
        boostEdge: true
      });
      if (r.me) {
        sfx('pad');
        flash('Windschatten!', '#dff6ff');
      }
    }
    if (r.me && r.ws > 0.25 && dice() < 0.6) slipstreamFx(r);
  }
}
function inSlipstream(r, o) {
  if (o === r || o.fall || o.spd < MAX * 0.5) return false;
  const fx = Math.sin(r.vh);
  const fz = Math.cos(r.vh);
  const dx = o.x - r.x;
  const dz = o.z - r.z;
  const ahead = dx * fx + dz * fz;
  return (
    ahead >= 2.5 &&
    ahead <= FAHR.windAbstand &&
    Math.abs(dx * fz - dz * fx) <= FAHR.windBreite &&
    Math.abs(o.y - r.y) <= 1
  );
}
