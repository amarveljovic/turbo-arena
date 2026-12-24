// ---------- Kronenring: trees, water, clouds, birds, mill and the far horizon ----------
// v18: a spot inside the castle garden keeps its place in the list (the random sequence and the split into kinds stay
// as they were) but gets size 0
function tree(x, z, s, m = 4, i) {
  if (!freeOk(x, z, m + s * 2.4)) return;
  if (Math.hypot(x - CX, (z - CZ) / 0.85) > 340) return;
  treeSpots.push([x, z, inGarden(x, z) ? 0 : s, i]);
}
for (let i = 0; i < N; i += 7) {
  if (TUN[i]) continue;
  for (const sd of [1, -1]) {
    if (rnd() < 0.45) continue;
    const p = at(i, sd * (WL[i] + (ELV[i] ? 8 : 6) + rnd() * 22));
    if (sd > 0 && (i > N - 310 || i < 240 || (i > 255 && i < 680))) continue;
    if (sd < 0 && (i > N - 312 || i < 156)) {
      rnd();
      continue;
    }
    tree(p.x, p.z, 1 + rnd() * 0.8, ELV[i] ? 6 : 3, i);
  }
}
for (let k = 0; k < 340; k++) {
  const a = rnd() * Math.PI * 2;
  const r = 120 + rnd() * 215;
  tree(CX + Math.cos(a) * r, CZ + Math.sin(a) * r * 0.85, 1.1 + rnd() * 1.1, 8);
}
// v17: Meshy oak and fir stand next to the road (streamed after the start, 900 / 750 triangles each, six groups along
// the lap so whole groups drop out of view), each with a soft ground shadow; the small Blender kinds remain for the
// rest of the park
{
  const HERO = { oak: [[], [], [], [], [], []], pine: [[], [], [], [], [], []] };
  const rest = [];
  const sh = [];
  let k = 0;
  for (const sp of treeSpots) {
    const [x, z, s, i] = sp;
    if (i === undefined) {
      rest.push(sp);
      continue;
    }
    const m = k++ % 5;
    if (m > 2) {
      rest.push(sp);
      continue;
    }
    if (!s) continue;
    const g = Math.min(5, ((i / N) * 6) | 0);
    const ry = (k * 2.399) % 6.283;
    if (m === 1) {
      HERO.pine[g].push([x, -0.25, z, ry, s * 1.12, s * 1.2]);
      sh.push([x, z, s * 2.7]);
    } else {
      HERO.oak[g].push([x, -0.2, z, ry, s * 1.32, s * 1.28]);
      sh.push([x, z, s * 3.9]);
    }
  }
  treeSpots.length = 0;
  treeSpots.push(...rest);
  // v18: the trees in front of the left outer wall (reference 06) come from a fixed list, see the wall
  for (const [i, o, s, kind] of KIT.treesL || []) {
    const p = at(i, o);
    const g = Math.min(5, ((i / N) * 6) | 0);
    (kind ? HERO.pine : HERO.oak)[g].push([
      p.x,
      kind ? -0.25 : -0.2,
      p.z,
      (i * 2.399) % 6.283,
      s * (kind ? 1.12 : 1.32),
      s * (kind ? 1.2 : 1.28)
    ]);
    sh.push([p.x, p.z, s * (kind ? 2.7 : 3.9)]);
  }
  const bT = canvasTex(64, 64, (q, w, h) => {
    const gr = q.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,255,.5)');
    gr.addColorStop(0.55, 'rgba(255,255,255,.3)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    q.fillStyle = gr;
    q.fillRect(0, 0, w, h);
  });
  const BS = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      map: bT,
      color: '#241a3c',
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3
    }),
    sh.length
  );
  sh.forEach(([x, z, r], q) => {
    dm.position.set(x + r * 0.3, 0.06, z + r * 0.12);
    dm.rotation.set(0, 0, 0);
    dm.scale.set(r * 2.3, 1, r * 1.9);
    dm.updateMatrix();
    BS.setMatrixAt(q, dm.matrix);
  });
  BS.renderOrder = 1;
  BS.frustumCulled = false;
  S.add(BS);
  dm.scale.set(1, 1, 1);
  mapAdd('tree_oak_m', HERO.oak, null, 0.1);
  mapAdd('tree_pine_m', HERO.pine, null, 0.1);
}
{
  const n = treeSpots.length;
  const trunk = new T.InstancedMesh(new T.CylinderGeometry(0.55, 0.85, 5, 8), barkM, n);
  const crown = new T.InstancedMesh(new T.SphereGeometry(3.4, 8, 5), leafM, n * 4);
  trunk.castShadow = crown.castShadow = false;
  crown.receiveShadow = true;
  const tints = ['#ffffff', '#eaffd6', '#d8f2c0', '#f4ffe2', '#cfe8b6'];
  let c = 0;
  treeSpots.forEach(([x, z, s], k) => {
    dm.rotation.set(0, rnd() * 6, 0);
    dm.position.set(x, 2.5 * s, z);
    dm.scale.set(s, s, s);
    dm.updateMatrix();
    trunk.setMatrixAt(k, dm.matrix);
    [
      [0, 7.4, 0, 1.15],
      [2.6, 6, 1.2, 0.85],
      [-2.4, 6.2, -1.3, 0.88],
      [-1.2, 8.8, 0.9, 0.78]
    ].forEach(([ox, oy, oz, cs]) => {
      dm.position.set(x + ox * s, oy * s, z + oz * s);
      dm.scale.set(s * cs, s * cs * 0.92, s * cs);
      dm.updateMatrix();
      crown.setMatrixAt(c, dm.matrix);
      crown.setColorAt(c, col.set(tints[(c * 7) % 5]));
      c++;
    });
  });
  dm.scale.set(1, 1, 1);
  S.add(trunk, crown);
  VEG.old.push(trunk, crown);
}
// low hedges on the shoulders of ground sections
{
  const BU = new T.InstancedMesh(new T.IcosahedronGeometry(1.3, 1), leafM, 240);
  BU.castShadow = true;
  let k = 0;
  for (let i = 0; i < N && k < 240; i += 6) {
    if (rnd() < 0.5 || TUN[i] || ELV[i] || TUN[idw(i + 20)] || TUN[idw(i - 20)]) continue;
    const s = 0.8 + rnd() * 0.7;
    const p = at(i, (rnd() < 0.5 ? 1 : -1) * (WALL + 3.2 + rnd() * 2));
    if (!freeOk(p.x, p.z, 0.5)) continue;
    const gs = inGarden(p.x, p.z) ? 1e-4 : s;
    dm.position.set(p.x, p.y + gs * 0.6, p.z);
    dm.scale.set(gs, gs * 0.8, gs);
    dm.updateMatrix();
    BU.setMatrixAt(k, dm.matrix);
    BU.setColorAt(k, col.set(['#ffffff', '#e2f7c8', '#d0ecb4'][k % 3]));
    k++;
  }
  BU.count = k;
  S.add(BU);
  dm.scale.set(1, 1, 1);
  VEG.old.push(BU);
  VEG.bush = [];
  for (let q = 0; q < k; q++) {
    BU.getMatrixAt(q, dm.matrix);
    VEG.bush.push(dm.matrix.clone());
  }
  // v17: every third hedge is a flowering ball (Meshy, 400 triangles), sunk a little into the ground
  const fl = [];
  VEG.bush = VEG.bush.filter((mx, q) => {
    if (q % 3 !== 2) return true;
    mx.decompose(dm.position, dm.quaternion, dm.scale);
    const s = dm.scale.x;
    fl.push([dm.position.x, dm.position.y - s * 1.15, dm.position.z, q * 1.7, s * 8.6, s * 7.6]);
    return false;
  });
  dm.scale.set(1, 1, 1);
  dm.rotation.set(0, 0, 0);
  if (fl.length) mapAdd('bush_flower_m', fl, null, 0.14);
}
// arrow boards on the outside of real bends (ground sections), facing the oncoming rider
{
  const arT = canvasTex(512, 128, (g, w, h) => {
    g.fillStyle = '#f7f5f0';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#e0622a';
    for (let x = -40; x < w + 40; x += 86) {
      g.beginPath();
      g.moveTo(x, 6);
      g.lineTo(x + 34, 6);
      g.lineTo(x + 70, h / 2);
      g.lineTo(x + 34, h - 6);
      g.lineTo(x, h - 6);
      g.lineTo(x + 36, h / 2);
      g.closePath();
      g.fill();
    }
    g.strokeStyle = '#e0622a';
    g.lineWidth = 8;
    g.strokeRect(4, 4, w - 8, h - 8);
  });
  const arT2 = arT.clone();
  arT2.repeat.set(-1, 1);
  arT2.needsUpdate = true;
  const bm = mat('#fff', { map: arT, roughness: 0.55, emissive: '#ffffff', emissiveMap: arT, emissiveIntensity: 0.15 });
  const bm2 = mat('#fff', {
    map: arT2,
    roughness: 0.55,
    emissive: '#ffffff',
    emissiveMap: arT2,
    emissiveIntensity: 0.15
  });
  const lm = mat('#cfd5dc', { metalness: 0.5, roughness: 0.35 });
  for (let i = 20; i < N; i += 45) {
    const c = CURV[idw(i + 30)];
    if (
      Math.abs(c) < 1 / 110 ||
      TUN[idw(i + 30)] ||
      ELV[idw(i + 30)] ||
      (c < 0 && (i > N - 320 || i < 250 || (i > 250 && i < 690)))
    )
      continue;
    const s = c > 0 ? 1 : -1;
    const g = new T.Group();
    g.position.copy(at(i + 30, s * (WALL + 2.6)));
    g.rotation.y = yawAt(i + 30) + Math.PI - 0.55 * s;
    S.add(g);
    add(RB(5.6, 1.4, 0.22, 0.08, 2), s > 0 ? bm : bm2, g, 0, 2.25, 0);
    [-2.2, 2.2].forEach(x => add(new T.CylinderGeometry(0.09, 0.09, 2.2, 8), lm, g, x, 1.05, -0.1));
  }
}

// moat water (in the rampart gap) and a slow shimmer
const waterT = canvasTex(64, 256, (g, w, h) => {
  g.fillStyle = '#3c6f9a';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 160; i++) {
    g.fillStyle = rnd() < 0.6 ? 'rgba(200,230,255,.45)' : 'rgba(30,70,120,.5)';
    g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 8 + rnd() * 20);
  }
});
waterT.repeat.set(2, 3);
SEC.moat.material = mat('#fff', {
  map: waterT,
  roughness: 0.15,
  metalness: 0.2,
  emissive: '#1f4f7f',
  emissiveIntensity: 0.3
});
// a few dusk clouds
const clouds = [];
{
  const cm = rim(mat('#f0cfe0', { roughness: 1, emissive: '#f2a8b4', emissiveIntensity: 0.42 }), '#ffe0c0', 0.5, 1.8);
  const all = [];
  for (let i = 0; i < 38; i++) {
    const gs = [];
    const big = 1 + rnd() * 1.3;
    const nn = 5 + ((rnd() * 5) | 0);
    for (let j = 0; j < nn; j++) {
      const r = (7 + rnd() * 8) * big;
      const q = new T.SphereGeometry(r, 8, 5);
      q.translate((j - nn / 2) * 7 * big + (rnd() - 0.5) * 4, r * 0.3 + rnd() * 3, (rnd() - 0.5) * 10 * big);
      gs.push(q);
    }
    const g = new T.Mesh(mergeGeometries(gs));
    const a = rnd() * 6.283;
    const r = 430 + rnd() * 520;
    g.position.set(Math.cos(a) * r, (i % 3 === 0 ? 70 : 120) + rnd() * 150, Math.sin(a) * r);
    g.scale.y = 0.55;
    g.lookAt(0, g.position.y, 0);
    g.updateMatrix();
    const q = g.geometry;
    q.applyMatrix4(g.matrix);
    all.push(q);
  }
  const cl = new T.Mesh(mergeGeometries(all), cm);
  cl.position.set(CX, 0, CZ);
  cl.frustumCulled = false;
  S.add(cl);
  clouds.push(cl);
}
// v17: long thin cloud streaks low in the sky, lit warm from below; most of them on the sun side
{
  const gs = [];
  const sa = Math.atan2(-0.32, -0.8);
  for (let i = 0; i < 16; i++) {
    const a = sa + (i < 11 ? (rnd4() - 0.5) * 2.2 : rnd4() * 6.283);
    const r = 980 + rnd4() * 220;
    const q = new T.SphereGeometry(1, 12, 6);
    q.scale(90 + rnd4() * 150, 4 + rnd4() * 5, 26 + rnd4() * 20);
    q.rotateY(-a + Math.PI / 2);
    q.translate(Math.cos(a) * r, 70 + rnd4() * 230, Math.sin(a) * r);
    gs.push(q);
  }
  const st = new T.Mesh(
    mergeGeometries(gs),
    new T.MeshBasicMaterial({ color: '#ffc9a4', transparent: true, opacity: 0.5, fog: false, depthWrite: false })
  );
  st.position.set(CX, 0, CZ);
  st.frustumCulled = false;
  st.renderOrder = -1;
  S.add(st);
  clouds.push(st);
}
// v17: three small flocks of birds circling over the palace side, the stadium and the bell tower (one draw each, all
// motion in the shader)
{
  const g0 = new T.BufferGeometry();
  g0.setAttribute(
    'position',
    new T.Float32BufferAttribute([0, 0, 0.3, -1.25, 0, -0.3, 0, 0, -0.1, 0, 0, 0.3, 0, 0, -0.1, 1.25, 0, -0.3], 3)
  );
  const bm = new T.MeshBasicMaterial({ color: '#4b3b68', side: T.DoubleSide });
  bm.onBeforeCompile = sh => {
    sh.uniforms.uT = WAVE;
    sh.vertexShader =
      'uniform float uT;attribute vec4 aB;\n' +
      sh.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
 float ban=uT*aB.y+aB.z,bc=cos(ban),bs=sin(ban),bsg=sign(aB.y);transformed.y+=abs(transformed.x)*sin(uT*7.5+aB.z*5.)*.6;
 transformed=vec3(aB.x*bc+bc*transformed.x-bs*transformed.z*bsg,transformed.y+aB.w+sin(uT*.5+aB.z*3.)*2.5,aB.x*bs+bs*transformed.x+bc*transformed.z*bsg);`
      );
  };
  bm.customProgramCacheKey = () => 'birds17';
  for (const [x, z, n, r0, h0] of [
    [-60, 250, 9, 46, 58],
    [-150, 110, 7, 34, 44],
    [20, 88, 6, 26, 52]
  ]) {
    const ab = new Float32Array(n * 4);
    for (let k = 0; k < n; k++) {
      ab[k * 4] = r0 * (0.55 + rnd4() * 0.6);
      ab[k * 4 + 1] = (0.22 + rnd4() * 0.16) * (k % 4 === 3 ? -1 : 1);
      ab[k * 4 + 2] = rnd4() * 6.283;
      ab[k * 4 + 3] = h0 + rnd4() * 16;
    }
    const g = g0.clone();
    g.setAttribute('aB', new T.InstancedBufferAttribute(ab, 4));
    const im = new T.InstancedMesh(g, bm, n);
    im.position.set(x, 0, z);
    im.scale.setScalar(1.5);
    im.frustumCulled = false;
    im.castShadow = im.receiveShadow = false;
    S.add(im);
  }
}
const SUND = v3(-0.8, 0.5, -0.32).normalize();
const SHX = v3(0, 1, 0).cross(SUND).normalize();
const SHY = SUND.clone().cross(SHX).normalize(); // the shadow camera's right and up axes
const sunF = flare('#ffc890', 160, S, 0, 0, 0, 0.6);
const sunH = flare('#ffa878', 620, S, 0, 0, 0, 0.3);
let millSails = null;
