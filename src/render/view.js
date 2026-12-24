// ---------- what the camera sees ----------
// the camera's place if it has moved or turned since `last` (metres, share of a turn), otherwise null: lists are only
// made again when needed
function camMoved(last, metres, turn) {
  cam.updateMatrixWorld();
  const c = cam.position;
  const e = cam.matrixWorldInverse.elements;
  if (
    last &&
    Math.abs(last[0] - c.x) + Math.abs(last[1] - c.y) + Math.abs(last[2] - c.z) < metres &&
    Math.abs(last[3] - e[2]) + Math.abs(last[4] - e[6]) + Math.abs(last[5] - e[10]) < turn
  )
    return null;
  return [c.x, c.y, c.z, e[2], e[6], e[10]];
}
// the picture as a frustum, wider by a margin, so nothing pops up at the edge between two lists
const SEEN = { f: new T.Frustum(), m: new T.Matrix4(), ball: new T.Sphere() };
function camSees(margin) {
  SEEN.f.setFromProjectionMatrix(SEEN.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  for (const p of SEEN.f.planes) p.constant += margin;
  return SEEN.f;
}

// ---------- big sets of equal things that never move (panels, merlons, trees): only the pieces in sight are drawn ----------
// three.js can only leave out an instanced mesh as a whole. Every set here keeps the places of all its pieces and
// copies the ones that the camera can see, or whose shadow could reach the picture, to the front. Meshes the game moves
// say so with DynamicDrawUsage and stay as they are.
const SETS = { list: [], last: null };
function setsBuild() {
  const m = new T.Matrix4();
  const v = new T.Vector3();
  for (const o of S.children) {
    const M = o.instanceMatrix;
    if (!M || M.usage !== T.StaticDrawUsage || o.userData.keep || o.instanceColor || !o.visible || o.count < 20)
      continue;
    const g = o.geometry;
    const all = M.array.slice(0, o.count * 16);
    const balls = new Float32Array(o.count * 4);
    if (!g.boundingSphere) g.computeBoundingSphere();
    o.updateMatrixWorld();
    for (let k = 0; k < o.count; k++) {
      m.fromArray(all, k * 16).premultiply(o.matrixWorld);
      v.copy(g.boundingSphere.center)
        .applyMatrix4(m)
        .toArray(balls, k * 4);
      balls[k * 4 + 3] = g.boundingSphere.radius * m.getMaxScaleOnAxis();
    }
    o.frustumCulled = false;
    M.setUsage(T.DynamicDrawUsage);
    SETS.list.push({ o, all, balls });
  }
}
function setsTick() {
  if (!SETS.list.length) return;
  const now = camMoved(SETS.last, 3, 0.05);
  if (!now) return;
  SETS.last = now;
  const seen = camSees(10);
  const ball = SEEN.ball;
  const near = (sun.shadow.camera.right * 1.4) ** 2;
  for (const { o, all, balls } of SETS.list) {
    const M = o.instanceMatrix;
    let n = 0;
    for (let k = 0; k < balls.length; k += 4) {
      ball.center.fromArray(balls, k);
      ball.radius = balls[k + 3];
      if (seen.intersectsSphere(ball) || (o.castShadow && dist2(ball.center, st) < near)) {
        const from = k * 4;
        for (let e = 0; e < 16; e++) M.array[n + e] = all[from + e];
        n += 16;
      }
    }
    o.count = n / 16;
    M.updateRange.count = n;
    M.needsUpdate = true;
  }
}
