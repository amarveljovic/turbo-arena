// ---------- Kronenring: road, painted lines, kerbs ----------
// asphalt: the photo texture gives the grain (3 m tile); this drawn layer lies over it once per 24 m of road with soft
// colour patches, darker wheel lines and a few repaired cracks (canvas x = along, y = across), neutral grey so it only
// modulates
const asphalt = canvasTex(
  512,
  1024,
  (g, w, h) => {
    g.fillStyle = '#808080';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) {
      const x = rnd() * w;
      const y = rnd() * h;
      const r = 50 + rnd() * 170;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      const d = rnd() < 0.5;
      gr.addColorStop(0, d ? 'rgba(96,92,90,.3)' : 'rgba(176,170,164,.2)');
      gr.addColorStop(1, 'rgba(128,128,128,0)');
      g.fillStyle = gr;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (const c of [0.33, 0.5, 0.67]) {
      const gr = g.createLinearGradient(0, h * (c - 0.07), 0, h * (c + 0.07));
      gr.addColorStop(0, 'rgba(70,66,64,0)');
      gr.addColorStop(0.5, 'rgba(70,66,64,.22)');
      gr.addColorStop(1, 'rgba(70,66,64,0)');
      g.fillStyle = gr;
      g.fillRect(0, h * (c - 0.07), w, h * 0.14);
    }
    for (let i = 0; i < 60000; i++) {
      const v = (100 + rnd() * 56) | 0;
      g.fillStyle = `rgba(${v + 3},${v},${v - 3},${0.07 + rnd() * 0.12})`;
      g.fillRect(rnd() * w, rnd() * h, 1.2, 1.2);
    }
    for (const s of [0, 1]) {
      const gr = g.createLinearGradient(0, s ? h : 0, 0, s ? h - 70 : 70);
      gr.addColorStop(0, 'rgba(170,160,150,.35)');
      gr.addColorStop(1, 'rgba(170,160,150,0)');
      g.fillStyle = gr;
      g.fillRect(0, s ? h - 70 : 0, w, 70);
    } // dusty, lighter edges
    for (const c of [0.29, 0.36, 0.45, 0.55, 0.64, 0.71]) {
      g.strokeStyle = 'rgba(52,48,46,.14)';
      g.lineWidth = 6 + rnd() * 5;
      g.beginPath();
      for (let x = 0; x <= w; x += 16) {
        const y = h * c + Math.sin((x / w) * 6.283 * 2 + c * 9) * 5;
        x ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
    }
    for (let k = 0; k < 4; k++) {
      let x = rnd() * w;
      let y = h * (0.18 + rnd() * 0.64);
      g.strokeStyle = 'rgba(40,38,37,.5)';
      g.lineWidth = 1.3;
      g.beginPath();
      g.moveTo(x, y);
      for (let s = 0; s < 9; s++) {
        x += 8 + rnd() * 14;
        y += (rnd() - 0.5) * 18;
        g.lineTo(x, y);
      }
      g.stroke();
      g.strokeStyle = 'rgba(170,165,160,.14)';
      g.lineWidth = 3;
      g.stroke();
    }
  },
  false
);
asphalt.anisotropy = 8;
const roadT = canvasTex(64, 64, (g, w, h) => {
  g.fillStyle = '#676360';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) {
    const v = (84 + rnd() * 40) | 0;
    g.fillStyle = `rgb(${v + 3},${v},${v - 2})`;
    g.fillRect(rnd() * w, rnd() * h, 1, 1);
  }
});
roadT.repeat.set(8, 8);
const roadM = mat('#fff', { map: roadT, roughness: 0.86, envMapIntensity: 0.32 });
// the wear layer and a large, slow brightness variation in world space, so no repeat ever reads as tiles
roadM.onBeforeCompile = s => {
  s.uniforms.uWear = { value: asphalt };
  s.vertexShader =
    'varying vec3 vWp;\n' +
    s.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;'
    );
  s.fragmentShader =
    'varying vec3 vWp;uniform sampler2D uWear;\n' +
    s.fragmentShader.replace(
      '#include <map_fragment>',
      '#include <map_fragment>\ndiffuseColor.rgb*=texture2D(uWear,vMapUv*.125).rgb*vec3(3.5,3.36,3.3)*(.95+.05*(sin(vWp.x*.031+sin(vWp.z*.017)*2.)*sin(vWp.z*.027)+sin(vWp.x*.0071+vWp.z*.0093)));'
    );
};
roadM.customProgramCacheKey = () => 'road17';
ribbon(
  [
    [-W, 0.03],
    [W, 0.03]
  ],
  24,
  roadM
);
TXA.push(
  [
    'asphalt_col',
    1,
    t => {
      t.repeat.set(8, 8);
      t.anisotropy = 16;
      roadM.map = t;
      roadM.color.set('#ffffff');
      roadM.needsUpdate = true;
    }
  ],
  [
    'asphalt_nor',
    0,
    t => {
      t.repeat.set(8, 8);
      roadM.normalMap = t;
      roadM.normalScale.set(0.9, 0.9);
      roadM.needsUpdate = true;
    }
  ]
);
// painted lines: a cream edge line on both sides and a broken centre line (one mesh, laid on the asphalt as a decal)
{
  const pos = [];
  const ix = [];
  const quad = (i0, i1, o0, o1) => {
    for (let i = i0; i < i1; i++) {
      const a = at(i, o0, 0.034);
      const b = at(i, o1, 0.034);
      const c = at(i + 1, o0, 0.034);
      const d = at(i + 1, o1, 0.034);
      const n = pos.length / 3;
      pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, d.x, d.y, d.z);
      ix.push(n, n + 2, n + 1, n + 1, n + 2, n + 3);
    }
  };
  quad(0, N, -W + 0.38, -W + 0.62);
  quad(0, N, W - 0.62, W - 0.38);
  for (let i = 10; i < N - 6; i += 15) quad(i, i + 5, -0.11, 0.11);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  const lm = mat('#efe7d6', {
    roughness: 0.7,
    envMapIntensity: 0.3,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    side: T.DoubleSide
  });
  const me = new T.Mesh(g, lm);
  me.receiveShadow = true;
  me.frustumCulled = false;
  S.add(me);
}
// kerbs: burgundy and cream blocks with a worn, slightly dished top and dark joints
const kerb = canvasTex(256, 64, (g, w, h) => {
  for (const [x, c] of [
    [0, '#8a1c33'],
    [128, '#f1e7d3']
  ]) {
    g.fillStyle = c;
    g.fillRect(x, 0, 128, h);
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, 'rgba(0,0,0,.2)');
    gr.addColorStop(0.18, 'rgba(255,255,255,.1)');
    gr.addColorStop(0.82, 'rgba(255,255,255,.04)');
    gr.addColorStop(1, 'rgba(0,0,0,.24)');
    g.fillStyle = gr;
    g.fillRect(x, 0, 128, h);
    g.fillStyle = 'rgba(30,20,20,.4)';
    g.fillRect(x, 0, 2, h);
    g.fillRect(x + 126, 0, 2, h);
  }
  for (let i = 0; i < 1400; i++) {
    g.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.07)';
    g.fillRect(rnd() * w, rnd() * h, 2, 2);
  }
  for (let i = 0; i < 10; i++) {
    g.strokeStyle = 'rgba(40,36,34,.13)';
    g.lineWidth = 3 + rnd() * 5;
    const y = 8 + rnd() * 48;
    const x = rnd() * w;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + 40 + rnd() * 50, y + (rnd() - 0.5) * 6);
    g.stroke();
  }
});
const kerbM = mat('#fff', { map: kerb, roughness: 0.62, envMapIntensity: 0.3 });
