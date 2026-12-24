// ---------- Kronenring: how trees look and where they may stand ----------
// trees: round leafy crowns in the courtyard gardens and along the outer edges (they sell the speed)
const leafT = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#3a7a26';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1100; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const r = 5 + rnd() * 10;
    const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.4, 1, x, y, r);
    gr.addColorStop(0, '#9cd24e');
    gr.addColorStop(0.55, '#4f9028');
    gr.addColorStop(1, 'rgba(30,78,20,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  }
});
const leafM = rim(mat('#fff', { map: leafT, roughness: 0.85, envMapIntensity: 0.4 }), '#ffd9a8', 0.22);
const barkM = mat('#6e4c30', { roughness: 0.85 });
const treeSpots = [];
// v16: own Blender trees (3 kinds) and bushes (2 kinds), vertex-coloured, solid crowns (nothing flickers in the
// distance), one instanced draw per kind, wind sways from the height up with a phase from each plant's position (never
// in step)
const VEG = {
  old: [],
  bush: null,
  files: ['tree_a', 'tree_b', 'tree_c', 'bush_a', 'bush_b'],
  geo: {},
  uT: { value: 0 }
};
function vegMat(amp) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, envMapIntensity: 0.35 });
  m.onBeforeCompile = s => {
    s.uniforms.uT = VEG.uT;
    s.vertexShader =
      'uniform float uT;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n#ifdef USE_INSTANCING\nvec4 ip=instanceMatrix[3];float ph=uT*1.6+ip.x*.13+ip.z*.11;float wv=max(0.,position.y-1.5)*' +
          amp +
          ';transformed.x+=sin(ph)*wv;transformed.z+=cos(ph*.83)*wv*.6;\n#endif'
      );
  };
  m.customProgramCacheKey = () => 'veg' + amp;
  return m;
}
function vegBuild() {
  if (VEG.done || VEG.files.some(f => !VEG.geo[f])) return;
  VEG.done = true;
  const tm = vegMat('.022');
  const bm = vegMat('.05');
  const trees = [0, 1, 2].map(v => new T.InstancedMesh(VEG.geo[VEG.files[v]], tm, treeSpots.length));
  const cnt = [0, 0, 0];
  treeSpots.forEach(([x, z, s], k) => {
    const v = k % 3;
    dm.rotation.set(0, (k * 2.399) % 6.283, 0);
    dm.position.set(x, -0.1, z);
    dm.scale.setScalar(s * 1.3);
    dm.updateMatrix();
    trees[v].setMatrixAt(cnt[v]++, dm.matrix);
  });
  trees.forEach((m, v) => {
    m.count = cnt[v];
    m.receiveShadow = true;
    S.add(m);
  });
  const bu = [3, 4].map(v => new T.InstancedMesh(VEG.geo[VEG.files[v]], bm, VEG.bush.length));
  const bc = [0, 0];
  VEG.bush.forEach((mx, k) => {
    const v = k % 2;
    dm.matrix.copy(mx).decompose(dm.position, dm.quaternion, dm.scale);
    dm.position.y -= dm.scale.y * 0.75;
    dm.rotation.set(0, k * 1.7, 0);
    dm.scale.multiplyScalar(0.85);
    dm.updateMatrix();
    bu[v].setMatrixAt(bc[v]++, dm.matrix);
  });
  bu.forEach((m, v) => {
    m.count = bc[v];
    m.castShadow = true;
    S.add(m);
  });
  dm.scale.set(1, 1, 1);
  dm.rotation.set(0, 0, 0);
  VEG.old.forEach(o => {
    S.remove(o);
    o.dispose && o.dispose();
  });
  VEG.meshes = [...trees, ...bu];
}
