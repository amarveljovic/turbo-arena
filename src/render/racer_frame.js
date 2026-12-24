// ---------- every frame: put each racer where the physics has him, then let vehicle and rider move ----------
// metres from the camera: fine model up to near (back to the light one beyond far), shadow up to shade; the fine one
// only for the `fine` nearest rivals
const RFR = { near: 17, far: 19.5, shade: 34, fine: 5, last: 99 };

// place on the track: heading, slope, banked road, lean of a bike, stunt spin (drawing only, the physics never waits
// for it)
function placeRacer(r, dt) {
  const m = r.model;
  const h = Math.min(dt, 0.05);
  // a push from another racer moves the physics at once; the shown vehicle glides there within ~0.1 s (no sideways pop)
  if (r.vox || r.voz || r.voh) {
    const k = Math.exp(-h * 16);
    r.vox *= k;
    r.voz *= k;
    r.voh *= k;
    const far = Math.hypot(r.vox, r.voz);
    if (far > 0.25) {
      r.vox *= 0.25 / far;
      r.voz *= 0.25 / far;
    }
    if (far + Math.abs(r.voh) < 1e-3) r.vox = r.voz = r.voh = 0;
  }
  m.K.position.set(r.x + r.vox, r.ey, r.z + r.voz);
  // drift: the model turns further into the bend than it really travels; an under-damped spring = a quick snap out,
  // then calm gliding
  const out =
    r.dDir && !r.fall
      ? r.dDir * (OPT.driftExtra + OPT.driftExtraLenk * Math.max(-1, Math.min(1, r.steer * r.dDir)))
      : 0;
  r.vyv += ((out - r.vyw) * OPT.driftFeder - r.vyv * OPT.driftDaempf) * h;
  r.vyw += r.vyv * h;
  r.hv = r.h + r.vyw;
  m.K.rotation.y = r.hv + r.spinA + r.voh;
  // uphill and downhill: slope of the road two points ahead and behind, along the nose; level in the air
  let slope = 0;
  if (r.ground && !r.fall) {
    const lat = latOf(r);
    const a = idw(r.idx - 2);
    const b = idw(r.idx + 2);
    const len = (((L[b] - L[a]) % LEN) + LEN) % LEN || 1;
    slope = -Math.atan((EL[b] + rampH(b, lat) - EL[a] - rampH(a, lat)) / len) * Math.cos(r.h - yawAt(r.idx));
  }
  r.gp += (Math.max(-FAHR.neigungMax, Math.min(FAHR.neigungMax, slope)) - r.gp) * Math.min(1, dt * FAHR.neigungFolgt);
  m.K.rotation.x = r.gp;
  // banked bend: the vehicle lies on the slope (in the air it keeps the lean it had)
  if (r.ground)
    r.gz =
      (r.gz || 0) + (Math.atan(TRACK.bank(r.idx)) * Math.cos(r.h - yawAt(r.idx)) - (r.gz || 0)) * Math.min(1, dt * 7);
  // a bike lies into the bend: a spring, a touch late, swings back once
  const lean = -Math.max(-OPT.bikeMax, Math.min(OPT.bikeMax, r.yr * OPT.bikeKurve + r.dDir * OPT.bikeDrift));
  r.lv += ((lean - r.lean) * OPT.fahrerFeder * 0.7 - r.lv * OPT.fahrerDaempf) * h;
  r.lean += r.lv * h;
  if (r.land > 0) r.land -= dt;
  if (r.bump > 0) r.bump -= dt;
  r.trickT = r.trick && r.air ? (r.trickT || 0) + dt : 0;
  const spin = Math.min(1, r.trickT / 0.42);
  m.B.position.y = r.y;
  m.B.rotation.set(
    r.air ? Math.max(-0.2, Math.min(0.16, -r.vy * 0.022)) : 0,
    spin * Math.PI * 2 * (r.id % 2 ? 1 : -1),
    (r.gz || 0) + (m.kart ? 0 : r.lean) + (r.bump > 0 ? Math.sin(r.bump * 40) * 0.08 : 0)
  );
}

// tyre marks while drifting, near the camera only
function skidTick(r) {
  if (!r.dDir || !r.ground || r.fall || !(r.me || dist2(r, st) < 900)) {
    r.skP = null;
    return;
  }
  const last = r.skP || (r.skP = []);
  const y = r.ey + r.y + 0.03;
  const h = r.hv;
  const nx = Math.cos(h);
  const nz = -Math.sin(h);
  rearWheels(r).forEach((w, k) => {
    const q = last[k];
    const far = q ? (w.x - q.x) ** 2 + (w.z - q.z) ** 2 : 99;
    if (far <= 0.25) return;
    const p = { x: w.x, y, z: w.z };
    if (far < 9) SKID.add(q, p, nx, nz, w.w * 0.42);
    last[k] = p;
  });
}

// what moves on the racer: springs and wheels, rider, face, ears and scarves
const PUSH = { back: 0, side: 0, up: 0 };
function poseRacer(r, dt, t) {
  const m = r.model;
  const d = m.d;
  const f = m.face;
  if (!m.rider) return;
  motionTick(r, m, d, dt, t);
  faceTick(f, d, r, dt);
  driverPose(r, m, d, f, dt, t);
  PUSH.back = d.acc;
  PUSH.side = r.spd * r.yr;
  PUSH.up = d.sv;
  swingTick(m.rider.swing, PUSH, Math.min(1, Math.abs(r.spd) / MAX), dt, t);
  if (m.near) faceShow(f, m.rider, dt);
}

// one soft dark spot under every vehicle, all twelve in one draw call
const SPOTS = new T.InstancedMesh(
  new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
  new T.MeshBasicMaterial({ map: softT, color: '#05030f', transparent: true, opacity: 0.6, depthWrite: false }),
  12
);
SPOTS.frustumCulled = false;
SPOTS.renderOrder = 1;
S.add(SPOTS);
const SPOT = {
  m: new T.Matrix4(),
  p: new T.Vector3(),
  q: new T.Quaternion(),
  e: new T.Euler(0, 0, 0, 'YXZ'),
  s: new T.Vector3()
};
function spotTick(r, k) {
  const m = r.model;
  const air = Math.max(0, 1 - r.y * 0.22);
  const on = m.K.visible && !r.fall && m.B.visible && air > 0;
  const [f, b] = m.mount.achsen;
  SPOT.e.set(r.gp, r.hv ?? r.h, r.gz || 0);
  SPOT.s.set(on ? (m.mount.breit * 2 + 0.9) * air : 0, 1, on ? (f[2] - b[2] + 2) * air : 0);
  SPOTS.setMatrixAt(
    k,
    SPOT.m.compose(
      SPOT.p.set(r.x, r.ey + 0.05 + (r.y < 1.2 && r.ground ? r.y : 0), r.z),
      SPOT.q.setFromEuler(SPOT.e),
      SPOT.s
    )
  );
}

// drawn at all? how fine? and how often does he move? (the twelfth racer far ahead needs no fresh pose sixty times a
// second)
function racerFrameTick(r, dt, t) {
  const m = r.model;
  placeRacer(r, dt);
  if (r.kick > 0) r.kick -= dt;
  m.wait = (m.wait || 0) + dt;
  if (!m.built || !m.K.visible) {
    hangTick(r, t);
    orbTick(r, t);
    holoTick(r, dt, t);
    flameTick(r, t);
    return;
  }
  const dist = r.me ? 0 : Math.hypot(r.x - cam.position.x, r.z - cam.position.z);
  detail(r, r.me || dist < (m.near ? Math.min(RFR.far, RFR.last * 1.12) : Math.min(RFR.near, RFR.last)));
  const every = dist < 30 ? 1 : dist < 65 ? 2 : 4;
  if ((FRAME + r.id) % every === 0) {
    handTick(r, t);
    poseRacer(r, Math.min(0.1, m.wait), t);
    m.wait = 0;
  }
  // protected after a hit: a calm, soft light along the outline that fades out in the last half second
  const u = m.paint.u;
  u.uProt.value.w = r.hitProt > 0 ? Math.min(1, r.hitProt / 0.5) * (0.85 + 0.12 * Math.sin(t * 3.1)) : 0;
  // a rival between the camera and your own vehicle turns see-through, so he never blocks the view of the road (his
  // item goes with him)
  u.uFade.value = r.me || dist > 6 ? 1 : Math.max(0.2, (dist - 2.6) / 3.4);
  if (!r.me && dist < 4.4) m.hold.visible = false;
  if (m.shade !== dist < RFR.shade) {
    m.shade = dist < RFR.shade;
    for (const o of m.casts) o.castShadow = m.shade;
  }
  skidTick(r);
  hangTick(r, t);
  orbTick(r, t);
  holoTick(r, dt, t);
  flameTick(r, t);
  rocketTick(r, t);
  if (r.lvl && r.dDir && r.ground && (r.me || dist < 30)) chargeFx(r, t);
  if (r.stun > 0 && (r.me || dist < 40)) dizzyFx(r, t);
}
// after the camera has moved: who is in the picture? (behind the camera or beyond 200 m nobody is drawn)
const CVW = new T.Vector3();
function racersCull() {
  cam.getWorldDirection(CVW);
  const wide = Math.tan((cam.fov * Math.PI) / 360) * cam.aspect * 1.1;
  const len = Math.hypot(CVW.x, CVW.z) || 1;
  const fx = CVW.x / len;
  const fz = CVW.z / len;
  if (!CER.on) {
    for (const r of racers) {
      const x = r.x - cam.position.x;
      const z = r.z - cam.position.z;
      const ahead = x * fx + z * fz;
      r.model.K.visible =
        r.me || (!PICK.on && ahead > -3 && ahead < 200 && Math.abs(x * fz - z * fx) < Math.max(0, ahead) * wide + 5);
    }
  }
  RFR.last =
    racers
      .filter(r => !r.me && r.model.K.visible)
      .map(r => Math.hypot(r.x - cam.position.x, r.z - cam.position.z))
      .sort((a, b) => a - b)[RFR.fine - 1] ?? 99;
  racers.forEach(spotTick);
  SPOTS.instanceMatrix.needsUpdate = true;
}
