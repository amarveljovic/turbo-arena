// ---------- v17 Meshy scenery (castle palace, towers, gatehouse, belfries, clockwork): each model is one mesh with one
// texture, drawn as instances at fixed places. They stream in after the start screen is ready (until then the simple
// code shapes stand there) and neither cast nor receive shadows. One shared shader, compiled at boot by a hidden dummy,
// so nothing stalls mid-race. ----------
const MAPM = { q: [], on: {}, busy: true };
window.__map = MAPM;
function mapMat(tex, em = 0.16) {
  return new T.MeshStandardMaterial({
    map: tex,
    roughness: 0.82,
    metalness: 0,
    envMapIntensity: 0.4,
    emissive: '#ffffff',
    emissiveMap: tex,
    emissiveIntensity: em
  });
}
function mapAdd(file, spots, after, em) {
  MAPM.q.push([file, spots, after, em]);
}
function mapNext() {
  const e = MAPM.q.shift();
  if (!e) {
    MAPM.busy = false;
    return;
  }
  MAPM.busy = true;
  const [file, spots0, after, em] = e;
  const groups = spots0.some(s => s.length && Array.isArray(s[0])) ? spots0 : [spots0];
  const L = MAPM.L || (MAPM.L = new GLTFLoader());
  const nx = () => setTimeout(mapNext, 60);
  L.load(
    'assets/models/map/' + file + '.glb?v=' + BUILD,
    g => {
      try {
        let src = null;
        g.scene.traverse(o => {
          if (o.isMesh && !src) src = o;
        });
        const tex = src.material.map;
        tex.anisotropy = 4;
        R.initTexture(tex);
        const mt = mapMat(tex, em);
        let im = null;
        for (const spots of groups) {
          if (!spots.length) continue;
          im = new T.InstancedMesh(src.geometry, mt, spots.length);
          spots.forEach(([x, y, z, ry, s, sy, sz], k) => {
            dm.position.set(x, y, z);
            dm.rotation.set(0, ry, 0);
            dm.scale.set(s, sy || s, sz || s);
            dm.updateMatrix();
            im.setMatrixAt(k, dm.matrix);
          });
          im.castShadow = false;
          im.receiveShadow = false;
          im.computeBoundingSphere();
          S.add(im);
        }
        dm.scale.set(1, 1, 1);
        dm.rotation.set(0, 0, 0);
        MAPM.on[file] = im;
        if (after) after(im);
      } catch (e) {
        console.warn('map', file, e);
      }
      nx();
    },
    undefined,
    nx
  );
}
