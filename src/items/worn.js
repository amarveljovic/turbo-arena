// ---------- items you can see on a racer: in his raised hand, hanging behind the vehicle, circling around it, his
// hologram ----------
const CIRCLING = ['turbo', 'turbo3'];
// in the hand once the roulette has locked, gone the moment it is used; the hammer grows and swings down when it
// strikes (r.ham = seconds since)
function handTick(r, t) {
  const m = r.model;
  const strikes = r.ham >= 0;
  const key = r.item && !HANGV.includes(r.item) && !CIRCLING.includes(r.item) ? r.item : null;
  m.holding = !!key || strikes;
  m.hold.visible = m.holding;
  for (const k of [key, strikes && 'hammer']) if (k && !r.hands[k]) m.hold.add((r.hands[k] = itemModel(k, 'hand')));
  for (const k in r.hands) {
    const h = r.hands[k];
    h.visible = k === key || (k === 'hammer' && strikes);
    if (!h.visible) continue;
    if (k === 'hammer') {
      const s = strikes ? Math.min(1, r.ham / 0.18) : 0;
      h.rotation.set(strikes ? -1.2 + s * 2.6 : -0.25, strikes ? (Math.min(1, s * 2) * Math.PI) / 2 : 0, 0);
      h.scale.setScalar(strikes ? 1.35 : 0.85);
    } // the head turns so that its face hits the ground
    else {
      h.rotation.y = Math.sin(t * 2 + r.id) * 0.4;
      h.position.y = 0.16 + Math.sin(t * 4 + r.id) * 0.02;
      itemMove(h, t + r.id, 0.3);
    }
  }
}

// hanging item (oil, bomb, fake box, grabber): sits directly on the rear; hangBlock() (items/hits.js) breaks it off
// when a hit comes from behind
function hangTick(r, t) {
  const key = HANGV.includes(r.item) && !r.fall && !r.fin ? r.item : null;
  let h = r.hangM;
  if (!key) {
    if (h) h.visible = false;
    return;
  }
  if (!h || h.userData.key !== key) {
    if (h) S.remove(h);
    h = r.hangM = itemModel(key, 'rear');
    h.userData.key = key;
    S.add(h);
  }
  h.visible = true;
  h.position.copy(hangPos(r, t));
  h.rotation.y = r.vh;
  itemMove(h, t, 0.5 + Math.sin(t * 3 + r.id) * 0.5);
}

// turbo capsules circle the vehicle, one per charge left; each use makes one disappear
function orbTick(r, t) {
  const n =
    CIRCLING.includes(r.item) && !r.fall && !r.fin && (r.me || dist2(r, st) < 3600)
      ? r.item === 'turbo'
        ? 1
        : r.icount || 3
      : 0;
  let o = r.orb;
  if (!n) {
    if (o) o.visible = false;
    return;
  }
  if (!o) {
    o = r.orb = new T.Group();
    for (let k = 0; k < 3; k++) {
      const w = new T.Group();
      const c = itemModel('turbo');
      c.rotation.z = -Math.PI / 2;
      w.add(c);
      o.add(w);
    }
    S.add(o);
  }
  o.visible = true;
  o.position.set(r.x, r.ey + r.y + 0.8, r.z);
  const R = r.model.kart ? 1.75 : 1.5;
  o.children.forEach((w, k) => {
    w.visible = k < n;
    const a = t * 3.4 + (k * Math.PI * 2) / n;
    w.position.set(Math.cos(a) * R, Math.sin(t * 5 + k * 2) * 0.12, Math.sin(a) * R);
    w.rotation.y = -a - Math.PI / 2;
  });
}

// Doppel-Ich: a see-through twin drives beside him and copies every move. It borrows the light version of rider and
// vehicle and the very same bones, only shifted sideways, so nothing has to be animated twice.
function holoMake(r) {
  const g = new T.Group();
  const m = r.model;
  const parts = [];
  const rider = m.rider.far ? [m.rider.far] : m.rider.near;
  for (const o of rider) {
    const c = new T.SkinnedMesh(o.geometry, fxM.holo);
    c.bindMode = 'detached';
    c.bind(o.skeleton, new T.Matrix4());
    g.add(c);
  }
  const car = new T.Mesh(m.chassisFar.geometry, fxM.holo);
  const wheels = new T.InstancedMesh(m.wheelSet.far.geometry, fxM.holo, m.wheels.count);
  for (const [o, from] of [
    [car, m.chassisFar],
    [wheels, m.wheels]
  ]) {
    o.matrixAutoUpdate = false;
    parts.push([o, from]);
    g.add(o);
  }
  g.traverse(o => {
    o.frustumCulled = false;
  });
  g.userData = { parts, of: m.own, side: 0 };
  return g;
}
function holoTick(r, dt, t) {
  let h = r.holo;
  if (!(r.decoy > 0) || !r.model.built) {
    if (h) h.visible = false;
    return;
  }
  if (h && h.userData.of !== r.model.own) {
    S.remove(h);
    h = null;
  }
  if (!h) S.add((h = r.holo = holoMake(r)));
  const n = NL[r.idx];
  const u = h.userData;
  if (!h.visible) u.side = 0;
  h.visible = true;
  u.side += ((latOf(r) > 0 ? -1 : 1) - u.side) * (1 - Math.exp(-Math.min(dt, 0.05) * 3));
  h.position.set(n.x * u.side * 2.6, 0, n.z * u.side * 2.6);
  fxM.holo.opacity = 0.3 + Math.sin(t * 3) * 0.06;
  for (const [o, from] of u.parts) {
    from.updateWorldMatrix(true, false);
    o.matrix.copy(from.matrixWorld);
    if (o.isInstancedMesh) {
      o.instanceMatrix.array.set(from.instanceMatrix.array);
      o.instanceMatrix.needsUpdate = true;
    }
  }
}
// everything that is under way on the track turns its own parts: rotors, rings, wings
function flyingTick(t) {
  for (const o of balls) itemMove(o.m, t);
  for (const o of drones) itemMove(o.mesh, t);
}
// the rocket he has turned into rolls a little and burns
function rocketTick(r, t) {
  const o = r.comet;
  if (!(r.cap > 0) || !o) return;
  o.position.set(r.x, r.ey + r.y, r.z);
  o.rotation.y = r.vh;
  itemMove(o, t);
  o.updateMatrixWorld();
  flame(o.matrixWorld, [0, 1.25, -1.95], 1.5, 3.2, '#ffb020', 1.3, 0);
}
