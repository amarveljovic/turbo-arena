// ---------- falls: over an edge or into a gap; the guard catches him and carries him back ----------
function startFall(r) {
  if (r.fall || r.fin) return;
  r.fall = true;
  r.fallT = 0;
  r.fvx = Math.sin(r.vh) * r.spd;
  r.fvz = Math.cos(r.vh) * r.spd;
  r.fside = 0;
  // v24.9 over the open edge: it leaves the deck sideways (4-6 m/s outwards, less along the bridge: it tips over the
  // edge, it does not fly into the towers), so it never slides along the posts
  if (openEdge(r.idx)) {
    const n = NL[r.idx];
    const t = TG[r.idx];
    const sd = Math.sign(latOf(r)) || 1;
    const a = (r.fvx * t.x + r.fvz * t.z) * 0.6;
    const l = sd * Math.max(4, Math.min(6, sd * (r.fvx * n.x + r.fvz * n.z)));
    r.fvx = t.x * a + n.x * l;
    r.fvz = t.z * a + n.z * l;
    r.fside = sd;
  }
  r.ground = false;
  r.air = false;
  r.dDir = 0;
  r.dT = 0;
  r.pick = false;
  r.boost = 0;
  r.cap = 0;
  r.invert = 0;
  r.falls = (r.falls || 0) + 1;
  r.resc = null;
  guardCall(r);
  if (r.me) {
    flash('Absturz!', '#ff9a7a');
    if (window.__fallLog) window.__fallLog.push(['fall', RACE.t, r.idx]);
  }
}
function respawn(r) {
  if (!r.fall) return;
  const tg = r.resc || rsTarget(r);
  const i = tg.i;
  const lat = tg.lat;
  const p = tg.p;
  r.resc = null;
  Object.assign(r, {
    fall: false,
    fallT: 0,
    x: p.x,
    z: p.z,
    idx: i,
    ey: EL[i],
    y: rampH(i, lat),
    vy: 0,
    ground: true,
    air: false,
    slip: 0,
    yr: 0,
    steer: 0,
    spd: 6,
    dDir: 0,
    dT: 0,
    pick: false,
    stun: 0,
    spinA: 0,
    recover: 1.6,
    pLat: undefined,
    rampV: 0,
    trick: false,
    prevDrift: true,
    land: 0.22,
    landK: 0.11
  });
  r.fside = 0;
  r.vh = r.h = yawAt(i);
  r.respawns = (r.respawns || 0) + 1;
  if (r.me || dist2(r, st) < 900) sfx('land');
  if (r.me) {
    flash('Zurück auf der Strecke!', '#9ff3ff');
    if (window.__fallLog) window.__fallLog.push(['respawn', RACE.t, i, +lat.toFixed(2)]);
  }
}

// one step of a fall: first he drops (off an open edge he tips over the side), then he is carried: up first, clear of
// parapets and towers, and across to the point where he goes on
function fallStep(r, dt) {
  r.fallT += dt;
  if (r.fallT < GUARD.catchT) dropStep(r, dt);
  else carryStep(r);
  if (!r.fin) {
    r.lapT += dt;
    r.tot += dt;
  }
  if (r.fallT >= RESPAWN_T) respawn(r);
}

function dropStep(r, dt) {
  r.x += r.fvx * dt;
  r.z += r.fvz * dt;
  r.vy -= FAHR.schwerkraft * dt;
  if (!r.fside) {
    r.y += r.vy * dt;
    r.fvx *= 1 - dt * 5;
    r.fvz *= 1 - dt * 5;
    r.spinA += dt * 4;
    return;
  }
  // along the bridge he slows down fast, sideways only a little; he stays on the deck until his middle is clear of it,
  // posts and towers are solid
  r.idx = nearest(r);
  const n = NL[r.idx];
  const side = r.fvx * n.x + r.fvz * n.z;
  const along = 1 - dt * 5;
  const across = 1 - dt * 2;
  r.fvx = (r.fvx - n.x * side) * along + n.x * side * across;
  r.fvz = (r.fvz - n.z * side) * along + n.z * side * across;
  edgePush(r);
  const turned = Math.abs(Math.sin(r.h) * n.x + Math.cos(r.h) * n.z);
  // how far the body reaches back towards the deck
  const reach = (CONT.o + CONT.r) * turned + (r.hw || 0.95) * Math.sqrt(1 - turned * turned);
  r.y += r.vy * dt;
  if (Math.abs(latOf(r)) - reach < EDGE.face && r.y > -0.3 && r.y < 0) {
    r.vy = 0;
    r.y = 0;
  } else if (r.y < 0) {
    r.spinA += dt * 4;
  }
}

function carryStep(r) {
  if (!r.resc) {
    const to = rsTarget(r);
    r.resc = Object.assign(to, { x0: r.x, z0: r.z, y0: r.ey + r.y, h0: r.h + r.spinA, h1: yawAt(to.i) });
    r.spinA = 0;
  }
  const q = r.resc;
  const k = Math.min(1, (r.fallT - GUARD.catchT) / (RESPAWN_T - GUARD.catchT));
  const over = sm((k - 0.3) / 0.7);
  const ground = EL[q.i] + q.y;
  const lift = Math.sin(Math.min(1, k * 3.3) * Math.PI * 0.5) * (Math.max(q.y0, ground) + (r.fside ? 5.2 : 3.2) - q.y0);
  const high = q.y0 + lift;
  r.x = q.x0 + (q.p.x - q.x0) * over;
  r.z = q.z0 + (q.p.z - q.z0) * over;
  r.y = (k < 0.8 ? high : high + (ground + 0.05 - high) * ((k - 0.8) / 0.2)) - r.ey;
  r.h = r.vh = q.h0 + wrap(q.h1 - q.h0) * over;
  r.vy = 0;
}
