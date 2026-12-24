// ---------- traps on the road: oil, bomb and fake box; and the bomb that hangs behind somebody ----------
function trapsStep(dt) {
  // whoever bumps into a hanging bomb from behind sets it off
  for (const r of racers) {
    if (r.item !== 'mine' || r.fall || r.fin) continue;
    const fx = Math.sin(r.vh);
    const fz = Math.cos(r.vh);
    const hangs = v3(r.x - fx * 1.9, r.ey + r.y + 0.7, r.z - fz * 1.9);
    if (
      racers.some(
        q =>
          q !== r &&
          !q.fall &&
          !q.fin &&
          dist2(q, hangs) < 3.2 &&
          (q.x - r.x) * fx + (q.z - r.z) * fz < -0.4 &&
          Math.abs(q.ey + q.y - hangs.y) < 1.6
      )
    ) {
      bombBlow(hangs, r, r);
      r.item = null;
      r.icount = 0;
      if (r.me) {
        promote(r);
        hudItem();
      }
    }
  }
  for (let i = traps.length - 1; i >= 0; i--) {
    const t = traps[i];
    t.age += dt;
    if (t.state === 'fly') {
      trapFly(t, dt);
    } else if (trapGone(t, dt)) {
      S.remove(t.mesh);
      traps.splice(i, 1);
    }
  }
}

// thrown in an arc to its place
function trapFly(t, dt) {
  const f = (t.f = Math.min(1, t.f + dt / 0.45));
  t.mesh.position.set(
    t.from.x + (t.to.x - t.from.x) * f,
    t.from.y * (1 - f) + t.to.y * f + (t.arc ?? 3) * f * (1 - f),
    t.from.z + (t.to.z - t.from.z) * f
  );
  if (f >= 1) {
    t.state = 'set';
    t.mesh.position.y = t.to.y;
    t.mesh.userData.land?.();
    if (t.type === 'oil' && dist2(t.mesh.position, st) < 900) sfx('splat');
  }
}

function trapGone(t, dt) {
  const p = t.mesh.position;
  const blow = () => {
    bombBlow(p.clone(), t.owner, null);
    return true;
  };
  t.safe -= dt;
  if (t.type === 'mine') {
    t.mesh.scale.setScalar(1 + Math.max(0, t.age - 1.2) * 0.12 * Math.sin(t.age * 22));
    if (t.age >= 2.5) return blow();
  } // a thrown bomb goes off by itself
  if (t.age > 28) return true;
  if (t.type === 'fakebox') t.mesh.rotation.y += dt * 1.2;
  if (t.type === 'mine' && balls.some(b => b.type === 'rball' && !b.str && b.m.position.distanceToSquared(p) < 7))
    return blow(); // a homing ball flies into it
  const reach = t.type === 'oil' ? 1.7 : 2.1;
  const r = racers.find(r => !(r === t.owner && t.safe > 0) && dist2(r, p) < reach && r.y < 1);
  if (!r) return false;
  if (t.type === 'mine') return blow();
  if (t.type === 'oil') {
    hitRacer(r, 'slip', 'item', t.owner);
  } else {
    hitRacer(r, 'tumble', 'item', t.owner, null, 5);
    if (dist2(p, st) < 2500) {
      shatter(FXP.copy(p).setY(p.y + 1), '#ff5fa2');
      sfx('pop');
    }
  }
  return true;
}
