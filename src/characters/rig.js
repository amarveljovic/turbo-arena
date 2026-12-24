// ---------- one skeleton solver for all twelve riders ----------
// Every rider model has the same bones (Hips, Spine02, Spine01, Spine, neck, Head, shoulders, arms, legs). There are no
// baked clips: each frame characters/driver_pose.js asks for turns and for hand and foot spots, and this file works out
// the bones (two-bone IK for arms and legs).
// Everything is counted in the space of the SEAT: origin = hip, +z forward, +x = the rider's left, metres. A bone keeps
// its rest data and one extra rotation D ("how far it is turned away from the rest pose, seen from the seat"); from D
// follow its own rotation and the places of its children. So a pose costs a few dozen multiplications, no matrix of the
// scene is touched and nothing is allocated.
const RIG = (() => {
  const vec = () => new T.Vector3();
  const quat = () => new T.Quaternion();
  const q1 = quat();
  const e1 = new T.Euler(0, 0, 0, 'YXZ');
  const v1 = vec();
  const v2 = vec();
  const v3_ = vec();
  const dir = vec();
  const elbow = vec();
  const reach = vec();

  // hangs a loaded rider model into a group whose origin is his hip and reads the rest pose
  function make(scene, scale = 1) {
    const group = new T.Group();
    const bones = {};
    group.add(scene);
    group.scale.setScalar(scale);
    group.updateWorldMatrix(true, true);
    const hip = scene.getObjectByName('Hips').getWorldPosition(vec());
    group.position.copy(hip).negate();
    group.updateWorldMatrix(true, true);
    scene.traverse(o => {
      if (!o.isBone) return;
      const up = bones[o.parent.name];
      // P0 = rest rotation of the parent, R0 = own rest rotation, X0 = rest place, D = extra turn now, X = place now
      bones[o.name] = {
        bone: o,
        up,
        P0: up ? up.R0 : o.parent.getWorldQuaternion(quat()),
        R0: o.getWorldQuaternion(quat()),
        X0: o.getWorldPosition(vec()),
        D: quat(),
        X: o.getWorldPosition(vec())
      };
    });
    group.removeFromParent();
    return { group, bones };
  }

  const STILL = quat();
  // write D into the bone: own rotation = (parent now)^-1 x (bone now)
  function write(b) {
    q1.copy(b.up ? b.up.D : STILL)
      .multiply(b.P0)
      .invert();
    b.bone.quaternion.copy(q1.multiply(b.D).multiply(b.R0));
  }
  function place(b) {
    if (b.up) b.X.copy(b.X0).sub(b.up.X0).applyQuaternion(b.up.D).add(b.up.X);
  }
  // turn a bone by angles about the seat axes, on top of what it inherits
  function turn(b, x, y, z) {
    place(b);
    b.D.setFromEuler(e1.set(x, y, z));
    if (b.up) b.D.multiply(b.up.D);
    write(b);
  }
  // the shortest turn that moves the line from bone b to its child c onto the direction "to"
  function point(b, c, to) {
    v1.copy(c.X0).sub(b.X0).applyQuaternion(b.up.D).normalize();
    b.D.setFromUnitVectors(v1, to).multiply(b.up.D);
    write(b);
  }
  // two-bone limb: a (shoulder, hip) > b (elbow, knee) > c (hand, foot) reaches "spot"; the middle joint bends towards
  // "pole"
  function limb(a, b, c, spot, pole) {
    place(a);
    const l1 = v1.copy(b.X0).distanceTo(a.X0);
    const l2 = v1.copy(c.X0).distanceTo(b.X0);
    dir.copy(spot).sub(a.X);
    const d = Math.max(Math.abs(l1 - l2) + 1e-4, Math.min(l1 + l2 - 1e-4, dir.length()));
    dir.normalize();
    const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
    const side = Math.sqrt(Math.max(0, l1 * l1 - along * along));
    // the part of the pole that stands square to the limb
    v2.copy(pole).addScaledVector(dir, -pole.dot(dir)).normalize();
    elbow.copy(a.X).addScaledVector(dir, along).addScaledVector(v2, side);
    reach.copy(a.X).addScaledVector(dir, d);
    point(a, b, v3_.copy(elbow).sub(a.X).normalize());
    b.X.copy(elbow);
    point(b, c, v3_.copy(reach).sub(elbow).normalize());
    c.X.copy(reach);
  }
  // keep a foot or hand level: its turn is given directly, whatever the limb does
  function level(b, x, y = 0, z = 0) {
    b.D.setFromEuler(e1.set(x, y, z));
    write(b);
  }
  return { make, turn, limb, level };
})();
