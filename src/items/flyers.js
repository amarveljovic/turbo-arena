// ---------- everything that flies at somebody: hunter drone, straight ball, homing ball; and the hammer that breaks it ----------
const heard = p => dist2(p, st) < 2500; // near enough for the player to hear it
// which homing thing reaches a racer first, and when (warning, hammer, double)
function incoming() {
  for (const r of racers) r.inc = null;
  const note = (r, type, t, p) => {
    if (!r.inc || t < r.inc.t) r.inc = { type, t, p };
  };
  for (const d of drones) if (d.phase === 'final') note(d.target, 'drone', d.t, d);
  for (const b of balls) if (b.type === 'rball' && b.phase === 'final') note(b.target, 'rball', b.t, b);
  for (const o of X16)
    if (o.phase === 'final') {
      const t = o.k === 'beetle' ? o.ft : (o.left ?? PRJ[o.k].fin);
      if (t > 0) note(o.target, o.k, t, o);
    }
}

function flyersStep(dt) {
  for (let i = drones.length - 1; i >= 0; i--)
    if (droneStep(drones[i], dt)) {
      S.remove(drones[i].mesh);
      drones.splice(i, 1);
    }
  for (let i = balls.length - 1; i >= 0; i--) {
    const b = balls[i];
    b.age += dt;
    const end = b.str ? ballStraight(b, dt) : ballHoming(b, dt);
    if (end) {
      burst(b.m.position, b.type === 'gball' ? '#5cf07a' : '#ff6a5a');
      if (heard(b.m.position)) sfx('pop');
      S.remove(b.m);
      balls.splice(i, 1);
    }
  }
}

// a place along the lap given in metres: track point (with its fraction)
const lapPoint = prog => ((((prog % LEN) + LEN) % LEN) / LEN) * N;

// flies along the track to the leader, circles above for three seconds, dives. Only the hammer stops it; whoever is
// close is hit too.
function droneStep(d, dt) {
  const aim = d.target;
  const p = d.mesh.position;
  if (aim.fin) return true;
  if (d.phase === 'fly') {
    d.prog += 62 * dt;
    const gap = aim.prog - d.prog;
    const i = Math.floor(lapPoint(d.prog));
    d.lat += (latOf(aim) - d.lat) * Math.min(1, dt * 2);
    p.copy(at(i, d.lat, 2.4));
    d.mesh.rotation.y = yawAt(i);
    if (gap < 26) {
      d.phase = 'final';
      d.t = PRJ.drone.fin;
      d.from.copy(p);
    }
    return false;
  }
  d.t -= dt;
  const k = 1 - Math.max(0, d.t) / PRJ.drone.fin;
  const near = sm(k / 0.3);
  const dive = Math.max(0, (k - 0.86) / 0.14);
  const turn = k * 16;
  const wide = 2.6 * near * (1 - dive);
  const ground = aim.ey + aim.y;
  p.set(
    d.from.x + (aim.x - d.from.x) * near + Math.cos(turn) * wide,
    (d.from.y + (ground + 3.4 + Math.sin(k * 20) * 0.25 - d.from.y) * near) * (1 - dive) + (ground + 1.6) * dive,
    d.from.z + (aim.z - d.from.z) * near + Math.sin(turn) * wide
  );
  d.mesh.rotation.y = -turn + Math.PI / 2;
  d.mesh.rotation.z = 0.25 * (1 - dive);
  if (d.t > 0) return false;
  hitRacer(aim, 'drone', 'item', d.owner);
  for (const q of racers)
    if (
      q !== aim &&
      q !== d.owner &&
      !q.fin &&
      Math.hypot(q.x - aim.x, q.z - aim.z) < PRJ.drone.rad &&
      Math.abs(q.ey + q.y - aim.ey - aim.y) < 4
    )
      hitRacer(q, 'drone', 'item', d.owner);
  boom(p.clone(), '#3a8bff');
  if (heard(aim)) sfx('boom');
  return true;
}

// thrown along the nose: glides over the road and bounces off the walls three times
function ballStraight(b, dt) {
  const parts = Math.max(1, Math.ceil((dt * b.v) / 1.2));
  let lat = 0;
  let end = false;
  for (let s = 0; s < parts && !end; s++) {
    b.x += (b.dx * b.v * dt) / parts;
    b.z += (b.dz * b.v * dt) / parts;
    b.idx = nearestXZ(b.x, b.z, b.idx);
    const p = P[b.idx];
    const n = NL[b.idx];
    const wall = WL[b.idx];
    lat = (b.x - p.x) * n.x + (b.z - p.z) * n.z;
    if (b.age > 8) {
      end = true;
      break;
    }
    if (Math.abs(lat) > wall - 0.5) {
      if (++b.bn > 3) {
        end = true;
        break;
      }
      const over = lat - Math.sign(lat) * (wall - 0.7);
      const into = b.dx * n.x + b.dz * n.z;
      b.x -= n.x * over;
      b.z -= n.z * over;
      b.dx -= 2 * into * n.x;
      b.dz -= 2 * into * n.z;
      const l = Math.hypot(b.dx, b.dz) || 1;
      b.dx /= l;
      b.dz /= l;
      if (heard(b)) {
        sfx('bounce');
        burst(v3(b.x, EL[b.idx] + 0.6, b.z), '#5cf07a');
      }
    }
    const hit = racers.find(
      q => !((q === b.owner && b.age < 0.6) || q.fin) && (q.x - b.x) ** 2 + (q.z - b.z) ** 2 < PRJ.ballR2 && q.y < 1.6
    );
    if (hit) {
      hitRacer(hit, 'ball', 'item', b.owner, b);
      end = true;
    }
  }
  const y = EL[b.idx] + rampH(b.idx, lat) + 1 + Math.sin(b.age * 6) * 0.04;
  b.gy = b.gy === undefined ? y : b.gy + (y - b.gy) * Math.min(1, dt * 14); // it hovers, steps are smoothed out
  b.m.position.set(b.x, b.gy, b.z);
  b.m.rotation.y = Math.atan2(b.dx, b.dz);
  return end;
}

// follows the track to the racer ahead, then straight at him
function ballHoming(b, dt) {
  const aim = b.target;
  const p = b.m.position;
  if (!aim || aim.fin) return true;
  if (b.phase === 'fly') {
    b.prog += b.dir * b.v * dt;
    const gap = b.dir * (aim.prog - b.prog);
    b.lat += (latOf(aim) - b.lat) * Math.min(1, dt * 3);
    b.idx = Math.floor(lapPoint(b.prog));
    const way = at(b.idx, b.lat + Math.sin(b.age * 7) * 1.1 * Math.min(1, b.age), 1);
    if (b.age < 0.2) p.lerpVectors(b.s0, way, b.age / 0.2);
    else p.copy(way);
    b.m.rotation.y = yawAt(b.idx);
    if (gap < 30) {
      b.phase = 'final';
      b.t = PRJ.rball.fin;
      b.from.copy(p);
    }
    return false;
  }
  homeTo(p, v3(aim.x, aim.ey + aim.y + 1, aim.z), b.v, dt, b);
  b.m.rotation.y = Math.atan2(aim.x - p.x, aim.z - p.z);
  if (b.t > 0) return false;
  if (!decoyHit(aim)) hitRacer(aim, 'ball', 'item', b.owner, p);
  return true;
}

// the swing: for .3 s it breaks what comes flying at the swinger, then it hits the ground and everybody around
function hammerStep(dt) {
  for (const r of racers) {
    if (r.ham < 0) continue;
    r.ham += dt;
    if (r.ham > 0.08 && r.ham < 0.38) {
      const broken = (p, colour) => {
        shatter(p, colour);
        if (heard(r)) sfx('clang');
        if (r.me) flash('Abgewehrt!', '#9ff3ff');
      };
      for (let i = drones.length - 1; i >= 0; i--) {
        const d = drones[i];
        if (d.target === r && d.phase === 'final' && d.t <= PRJ.drone.hw) {
          broken(d.mesh.position, '#3a8bff');
          S.remove(d.mesh);
          drones.splice(i, 1);
        }
      }
      for (let i = balls.length - 1; i >= 0; i--) {
        const b = balls[i];
        if (b.type === 'rball' && !b.str && b.target === r && b.phase === 'final') {
          broken(b.m.position, '#ff4a3a');
          S.remove(b.m);
          balls.splice(i, 1);
        }
      }
      incoming();
    }
    if (r.ham > 0.18 && !r.hamHit) {
      r.hamHit = true;
      const p = v3(r.x, r.ey + r.y + 0.3, r.z);
      for (const q of racers)
        if (q !== r && !q.fin && !q.fall && dist2(q, p) < HAM_R * HAM_R && Math.abs(q.ey + q.y - p.y) < 3)
          hitRacer(q, 'ball', 'item', r, p, 4);
      if (heard(r)) {
        hammerFx(r, p);
        sfx('boom');
      }
    }
    if (r.ham > 0.5) {
      r.ham = -1;
      r.hamHit = false;
    }
  }
}
