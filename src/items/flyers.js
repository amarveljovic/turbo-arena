// ---------- everything that flies at somebody, step by step: drone, balls; and the hammer that breaks it ----------
function flyersStep(dt) {
  for (const list of FLYING)
    for (let i = list.length - 1; i >= 0; i--) {
      const o = list[i];
      o.age += dt;
      if (flightOf(o)(o, dt)) takeAway(list, i);
    }
}
// moves it one step on; true = it is over
const FLIGHT = { drone: droneStep, beetle: beetleStep, hook: hookStep, curse: curseStep };
const flightOf = o => FLIGHT[o.type] ?? (o.target ? huntStep : rollBallStep);

// what reaches each racer first, and when: for the warning, the hammer and the hologram
function incoming() {
  for (const r of racers) r.inc = null;
  for (const list of FLYING)
    for (const o of list) {
      if (o.phase !== 'final' || !(o.left > 0)) continue;
      const r = o.target;
      if (!r.inc || o.left < r.inc.t) r.inc = { type: o.type, t: o.left, p: o };
    }
}

// ---------- the way to the target ----------
// a place along the lap given in metres: track point (with its fraction)
const lapPoint = prog => ((((prog % LEN) + LEN) % LEN) / LEN) * N;
// how it follows the track: height (m), how fast it swings over to his side, how far it sways, and from which distance
// (m) it goes for him
const CHASE = {
  drone: { up: 2.4, ease: 2, sway: 0, near: 26 },
  rball: { up: 1, ease: 3, sway: 1.1, near: 30 },
  beetle: { up: 1.8, ease: 3, sway: 0, near: 26 }
};
function chase(o, dt) {
  const how = CHASE[o.type];
  const p = o.mesh.position;
  o.prog += o.v * dt;
  o.lat += (latOf(o.target) - o.lat) * Math.min(1, dt * how.ease);
  const i = Math.floor(lapPoint(o.prog));
  p.copy(at(i, o.lat + Math.sin(o.age * 7) * how.sway * Math.min(1, o.age), how.up));
  // it leaves the vehicle straight ahead, never behind it
  if (o.age < 0.2) p.lerpVectors(o.start, p, o.age / 0.2);
  o.mesh.rotation.y = yawAt(i);
  if (o.target.prog - o.prog >= how.near) return;
  o.phase = 'final';
  o.left = PRJ[o.type].fin;
  o.start.copy(p);
}
// the last metres: straight at him at constant speed, always faster than the vehicle and never trailing behind it
function homeTo(o, to, dt) {
  const p = o.mesh.position;
  const dx = to.x - p.x;
  const dy = to.y - p.y;
  const dz = to.z - p.z;
  const far = Math.hypot(dx, dy, dz);
  const step = o.v * dt;
  if (far <= step + 0.9) {
    p.copy(to);
    o.left = 0;
    return;
  }
  p.x += (dx / far) * step;
  p.y += (dy / far) * step;
  p.z += (dz / far) * step;
  o.left = (far - 0.9) / o.v;
}

// ---------- hunter drone: circles above the leader for three seconds, then dives. Only the hammer stops it ----------
function droneStep(d, dt) {
  const aim = d.target;
  if (aim.fin) return true;
  if (d.phase === 'fly') {
    chase(d, dt);
    return false;
  }
  d.left -= dt;
  const k = 1 - Math.max(0, d.left) / PRJ.drone.fin;
  const near = sm(k / 0.3);
  const dive = Math.max(0, (k - 0.86) / 0.14);
  const turn = k * 16;
  const wide = 2.6 * near * (1 - dive);
  const ground = aim.ey + aim.y;
  const from = d.start;
  const hover = from.y + (ground + 3.4 + Math.sin(k * 20) * 0.25 - from.y) * near;
  const p = d.mesh.position.set(
    from.x + (aim.x - from.x) * near + Math.cos(turn) * wide,
    hover * (1 - dive) + (ground + 1.6) * dive,
    from.z + (aim.z - from.z) * near + Math.sin(turn) * wide
  );
  d.mesh.rotation.y = -turn + Math.PI / 2;
  d.mesh.rotation.z = 0.25 * (1 - dive);
  if (d.left > 0) return false;
  hitRacer(aim, 'drone', 'item', d.owner);
  // whoever is close is hit too
  for (const q of racers) {
    if (q === aim || q === d.owner || q.fin) continue;
    const beside = Math.hypot(q.x - aim.x, q.z - aim.z) < PRJ.drone.rad;
    if (beside && Math.abs(q.ey + q.y - aim.ey - aim.y) < 4) hitRacer(q, 'drone', 'item', d.owner);
  }
  boom(p.clone(), '#3a8bff');
  if (heard(aim)) sfx('boom');
  return true;
}

// ---------- balls ----------
// Spürkugel: follows the track to the racer ahead, then straight at him
function huntStep(b, dt) {
  const aim = b.target;
  if (aim.fin) return ballGone(b);
  if (b.phase === 'fly') {
    chase(b, dt);
    return false;
  }
  const p = b.mesh.position;
  homeTo(b, v3(aim.x, aim.ey + aim.y + 1, aim.z), dt);
  b.mesh.rotation.y = Math.atan2(aim.x - p.x, aim.z - p.z);
  if (b.left > 0) return false;
  if (!decoyHit(aim)) hitRacer(aim, 'ball', 'item', b.owner, p);
  return ballGone(b);
}
function ballGone(b) {
  burst(b.mesh.position, b.type === 'gball' ? '#5cf07a' : '#ff6a5a');
  if (heard(b.mesh.position)) sfx('pop');
  return true;
}

// a ball without a target glides over the road in parts of at most 1.2 m, bounces off the walls three times and hits
// whoever is in its way
function rollBallStep(b, dt) {
  const parts = Math.max(1, Math.ceil((dt * b.v) / 1.2));
  let over = b.age > 8;
  let lat = 0;
  for (let s = 0; s < parts && !over; s++) {
    b.x += (b.dx * b.v * dt) / parts;
    b.z += (b.dz * b.v * dt) / parts;
    b.idx = nearestXZ(b.x, b.z, b.idx);
    lat = (b.x - P[b.idx].x) * NL[b.idx].x + (b.z - P[b.idx].z) * NL[b.idx].z;
    if (Math.abs(lat) > WL[b.idx] - 0.5) over = ballBounce(b, lat);
    if (over) break;
    const mine = q => q === b.owner && b.age < 0.6; // it has just left his hand
    const hit = racers.find(q => !mine(q) && !q.fin && dist2(q, b) < PRJ.ballR2 && q.y < 1.6);
    if (!hit) continue;
    hitRacer(hit, 'ball', 'item', b.owner, b);
    over = true;
  }
  const y = EL[b.idx] + rampH(b.idx, lat) + 1 + Math.sin(b.age * 6) * 0.04;
  b.gy = b.gy === undefined ? y : b.gy + (y - b.gy) * Math.min(1, dt * 14); // it hovers, steps are smoothed out
  b.mesh.position.set(b.x, b.gy, b.z);
  b.mesh.rotation.y = Math.atan2(b.dx, b.dz);
  return over && ballGone(b);
}
// back from the wall like light from a mirror; true = that was one contact too many
function ballBounce(b, lat) {
  if (++b.bounces > 3) return true;
  const n = NL[b.idx];
  const deep = lat - Math.sign(lat) * (WL[b.idx] - 0.7);
  const into = b.dx * n.x + b.dz * n.z;
  b.x -= n.x * deep;
  b.z -= n.z * deep;
  b.dx -= 2 * into * n.x;
  b.dz -= 2 * into * n.z;
  const l = Math.hypot(b.dx, b.dz) || 1;
  b.dx /= l;
  b.dz /= l;
  if (heard(b)) {
    sfx('bounce');
    burst(v3(b.x, EL[b.idx] + 0.6, b.z), '#5cf07a');
  }
  return false;
}

// ---------- hammer: for .3 s it breaks what comes flying at him, then it hits the ground and everybody around ----------
function hammerStep(dt) {
  for (const r of racers) {
    if (r.ham < 0) continue;
    r.ham += dt;
    if (r.ham > 0.08 && r.ham < 0.38) hammerBlock(r);
    if (r.ham > 0.18 && !r.hamHit) hammerSlam(r);
    if (r.ham > 0.5) {
      r.ham = -1;
      r.hamHit = false;
    }
  }
}
function hammerBlock(r) {
  const smash = (list, colour, inTime) => {
    for (let i = list.length - 1; i >= 0; i--) {
      const o = list[i];
      if (o.target !== r || o.phase !== 'final' || !inTime(o)) continue;
      shatter(o.mesh.position, colour);
      if (heard(r)) sfx('clang');
      takeAway(list, i);
    }
  };
  smash(drones, '#3a8bff', d => d.left <= PRJ.drone.hw);
  smash(balls, '#ff4a3a', () => true);
  incoming();
}
function hammerSlam(r) {
  r.hamHit = true;
  const p = v3(r.x, r.ey + r.y + 0.3, r.z);
  for (const q of racers)
    if (q !== r && !q.fin && !q.fall && dist2(q, p) < HAM_R * HAM_R && Math.abs(q.ey + q.y - p.y) < 3)
      hitRacer(q, 'ball', 'item', r, p, 4);
  if (!heard(r)) return;
  hammerFx(r, p);
  sfx('boom');
}

// ---------- trails: rainbow of the rocket, sparks of the balls, glints of the drone ----------
function itemTrails() {
  for (const r of racers) if (r.cap > 0 && dice() < 0.8) cometFx(r);
  for (const { type, mesh } of balls)
    if (inView(mesh.position, 60)) trailFx(mesh.position, type === 'gball' ? '#5cf07a' : '#ff6a5a');
  for (const { mesh } of drones) if (dice() < 0.6 && inView(mesh.position, 60)) trailFx(mesh.position, '#7fd0ff');
}
