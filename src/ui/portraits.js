// ---------- small pictures of riders, vehicles and wheels, taken once from the real models (minimap, results, garage) ----------
const STUDIO = (() => {
  const scene = new T.Scene();
  const cam = new T.PerspectiveCamera(28, 1, 0.05, 60);
  const light = new T.DirectionalLight('#fff4e0', 2.6);
  const rim = new T.DirectionalLight('#9db8ff', 1.4);
  light.position.set(0.6, 1.4, 2);
  rim.position.set(-1.5, 1, -2);
  scene.add(new T.HemisphereLight('#ffffff', '#6a6f80', 2.2), light, rim);
  // things = what to show, at = point to look at, from = camera place relative to it
  return (things, at, from, size) => {
    const rt = new T.WebGLRenderTarget(size, size, { samples: 4 });
    const px = new Uint8Array(size * size * 4);
    const cv = document.createElement('canvas');
    const old = new T.Color();
    const alpha = R.getClearAlpha();
    rt.texture.colorSpace = T.SRGBColorSpace;
    R.getClearColor(old);
    const homes = things.map(o => o.parent);
    scene.add(...things);
    scene.environment = S.environment;
    scene.updateMatrixWorld(true);
    cam.position.copy(at).add(from);
    cam.lookAt(at);
    R.setRenderTarget(rt);
    R.setClearColor(0, 0);
    R.clear();
    R.render(scene, cam);
    R.readRenderTargetPixels(rt, 0, 0, size, size, px);
    R.setRenderTarget(null);
    R.setClearColor(old, alpha);
    rt.dispose();
    things.forEach((o, i) => (homes[i] ? homes[i].add(o) : scene.remove(o)));
    cv.width = cv.height = size;
    const c = cv.getContext('2d');
    const img = c.createImageData(size, size);
    for (let y = 0; y < size; y++)
      img.data.set(px.subarray((size - 1 - y) * size * 4, (size - y) * size * 4), y * size * 4);
    c.putImageData(img, 0, 0);
    return cv.toDataURL();
  };
})();

// head of a rider as he looks right now
function headPicture(r, size = 84) {
  const m = r.model;
  if (!m.built) return '';
  const K = m.K;
  const was = [K.position.clone(), K.rotation.y, K.visible, m.near];
  const hold = m.hold.visible;
  K.position.set(0, 0, 0);
  K.rotation.y = 0;
  K.visible = true;
  m.hold.visible = false;
  detail(r, true);
  K.updateMatrixWorld(true);
  const at = m.rider.bones.Head.bone.getWorldPosition(new T.Vector3());
  at.y += m.rider.toy ? 0.27 : 0.16;
  const url = STUDIO([K], at, new T.Vector3(0.42, 0.16, m.rider.toy ? 1.95 : 1.5), size);
  K.position.copy(was[0]);
  K.rotation.y = was[1];
  K.visible = was[2];
  m.hold.visible = hold;
  detail(r, was[3] !== false);
  return url;
}
// a vehicle with the wheels that belong to it, seen from the front left
function vehiclePicture(id, size = 220) {
  const V = PARTS.vehicle[id];
  const owner = Object.values(RIDERS).find(d => d.vehicle === id);
  const W = PARTS.wheels[owner.wheels];
  if (!V || !W) return '';
  const g = new T.Group();
  const { paint } = racerPaint();
  const put = (p, parent) => {
    const o = partOf(p, parent);
    paint(o);
    return o;
  };
  const L = V.mount.lenk;
  put(V.near, g);
  const pivot = new T.Group();
  pivot.position.set(...L.c);
  if (L.art === 'rad') pivot.rotation.set(((L.neig - 180) * Math.PI) / 180, 0, Math.PI);
  g.add(pivot);
  put(V.steer, pivot);
  for (const [x, radius, z, width] of V.mount.achsen)
    for (const side of x ? [1, -1] : [1]) {
      const h = new T.Group();
      h.position.set(x * side, radius, z);
      h.scale.set(width, radius, radius);
      if (side < 0) h.rotation.y = Math.PI;
      g.add(h);
      put(W.near, h);
    }
  return STUDIO(
    [g],
    new T.Vector3(0, 0.5, 0),
    new T.Vector3(3.1, 1.7, 4.1).multiplyScalar(L.art === 'rad' ? 1.0 : 0.94),
    size
  );
}
function wheelPicture(id, size = 220) {
  const W = PARTS.wheels[id];
  if (!W) return '';
  const g = new T.Group();
  const h = new T.Group();
  const { paint } = racerPaint();
  h.scale.set(0.8, 1, 1);
  g.add(h);
  paint(partOf(W.near, h));
  return STUDIO([g], new T.Vector3(), new T.Vector3(3.9, 1.1, 2.4).multiplyScalar(1.5), size);
}
// an item, turned the way its shape reads best (LOOK.pic)
function itemPicture(key, size = 170) {
  const m = itemModel(key, 'picture');
  m.rotation.set(...LOOK[key].pic);
  itemMove(m, 0.2, 0.55);
  m.updateMatrixWorld(true);
  const box = new T.Box3().setFromObject(m);
  const at = box.getCenter(new T.Vector3());
  const d = box.getSize(new T.Vector3());
  return STUDIO([m], at, new T.Vector3(0, 0, Math.max(d.x, d.y) * 2.12 + d.z * 0.5), size);
}
