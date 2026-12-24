// ---------- one racer = rider + vehicle + wheels, put together from the parts shelf ----------
// K (place on the track, heading) > B (height in a jump, banked road, leaning bike, stunt spin) > body (springs) > seat
// (hip of the rider) > wheels (stay on the road)
// Near racers show the fine models with a moving face, a turning steering wheel and full wheels; far ones a light
// version of the same parts.
const node = (parent, order) => {
  const g = new T.Group();
  if (order) g.rotation.order = order;
  if (parent) parent.add(g);
  return g;
};
// until the files are there a racer already has a size, so nothing else has to ask
const MOUNT0 = {
  sitz: [0, 0.5, -0.2],
  lenk: { art: 'rad', c: [0, 0.77, 0.17], R: 0.15, neig: 30 },
  fuss: [0.12, 0.3, 0.32],
  achsen: [
    [0.6, 0.32, 0.66, 0.27, 1],
    [0.62, 0.34, -0.68, 0.32, 0]
  ],
  auspuff: [[0, 0.42, -1.1]],
  breit: 0.76
};
function racerFrame() {
  const K = node(S, 'YXZ');
  const B = node(K);
  const body = node(B);
  const seat = node(body);
  const hold = node(seat);
  return {
    K,
    B,
    body,
    seat,
    hold,
    steer: node(body),
    paint: racerPaint(),
    d: motionState(),
    face: faceState(),
    mount: MOUNT0,
    kart: true,
    near: null,
    holding: false,
    built: false
  };
}

function assemble(r) {
  const m = r.model;
  const V = PARTS.vehicle[r.vehicle];
  const W = PARTS.wheels[r.wheels];
  const F = PARTS.rider[r.name];
  const { paint } = m.paint;
  // take off what was there before (the old rider may already sit in another seat)
  for (const o of m.own || []) o.removeFromParent();
  if (m.wheels) {
    m.wheels.removeFromParent();
    m.wheels.dispose();
  }
  m.mount = V.mount;
  m.kart = V.mount.lenk.art === 'rad';
  r.hw = V.mount.breit;
  m.seat.position.set(...V.mount.sitz);
  m.chassis = partOf(V.near, m.body);
  m.chassisFar = partOf(V.far, m.body);
  // steering wheel: its plane is the xy plane of the pivot, z towards the rider; a handlebar only turns about the
  // upright axis
  const L = V.mount.lenk;
  const pivot = node(m.steer);
  m.steer.position.set(...L.c);
  m.steer.rotation.set(m.kart ? ((L.neig - 180) * Math.PI) / 180 : 0, 0, m.kart ? Math.PI : 0, 'XYZ');
  m.bar = partOf(V.steer, pivot);
  const count = V.mount.achsen.reduce((n, a) => n + (a[0] ? 2 : 1), 0);
  m.wheels = new T.InstancedMesh(W.near.geometry, W.near.material, count);
  m.wheelSet = W;
  m.B.add(m.wheels);
  m.rider = F;
  m.seat.add(F.group);
  m.own = [m.chassis, m.chassisFar, pivot];
  for (const o of [m.chassis, m.chassisFar, m.bar, m.wheels, ...F.near, ...(F.far ? [F.far] : [])]) paint(o);
  // the shadow is always thrown by the light version (eyes and mouth of the two scanned riders throw none)
  m.casts = [m.chassisFar, m.wheels, ...(F.far ? [F.far] : F.near.filter(o => !F.faces.includes(o)))];
  for (const o of [m.chassis, m.bar, ...F.near]) o.castShadow = m.casts.includes(o);
  m.shade = true;
  m.near = null;
  detail(r, true);
  m.built = true;
  poseRacer(r, 0, 0);
}
// fine or light version
function detail(r, near) {
  const m = r.model;
  if (m.near === near) return;
  m.near = near;
  m.wheels.userData.unit = m.wheelSet[near ? 'near' : 'far'].matrix;
  showVersion(m, near);
}
function showVersion(m, near) {
  const F = m.rider;
  m.chassis.visible = m.bar.visible = near;
  m.chassisFar.visible = !near;
  for (const o of F.near) o.visible = near || !F.far;
  if (F.far) F.far.visible = !near;
  m.wheels.geometry = m.wheelSet[near ? 'near' : 'far'].geometry;
}
// while the shadow map is drawn everybody wears the light version: the same outline with a third of the triangles
{
  const map = R.shadowMap;
  const draw = map.render;
  const wear = near => {
    for (const r of racers) {
      const m = r.model;
      if (m.near && m.K.visible) showVersion(m, near);
    }
  };
  map.render = (lights, ...rest) => {
    if (!lights.length || !(map.autoUpdate || map.needsUpdate)) return;
    wear(false);
    draw.call(map, lights, ...rest);
    wear(true);
  };
}

// ---------- choosing in the garage ----------
// the player takes a rider: whoever had him before gets the player's old one, with the vehicle and wheels that belong
// to him
function chooseRider(name) {
  const j = racers.findIndex(r => r.name === name);
  if (j <= 0) return;
  const a = racers[0];
  const b = racers[j];
  const old = RIDERS[a.name];
  Object.assign(b, { name: a.name, col: old.col, vehicle: old.vehicle, wheels: old.wheels });
  a.name = name;
  a.col = RIDERS[name].col;
  dress(a);
  for (const r of [a, b]) if (partsFor(r)) assemble(r);
}
// vehicle and wheels of the player: what he has chosen himself (kept in SAVE), otherwise what belongs to his rider
function dress(r) {
  const own = RIDERS[r.name];
  r.vehicle = VEHICLES[SAVE.d.vehicle] ? SAVE.d.vehicle : own.vehicle;
  r.wheels = WHEELS[SAVE.d.wheels] ? SAVE.d.wheels : own.wheels;
}
function choosePart(kind, id) {
  const r = racers[0];
  SAVE.d[kind] = id === RIDERS[r.name][kind] ? null : id;
  dress(r);
  if (partsFor(r)) assemble(r);
}
