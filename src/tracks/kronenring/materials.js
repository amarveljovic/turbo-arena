// ---------- Kronenring: ground, stone and copper ----------
{
  const d = new T.InstancedMesh(new T.PlaneGeometry(0.01, 0.01), mapMat(roadT), 1);
  d.position.set(0, -30, 0);
  d.frustumCulled = false;
  S.add(d);
}
ribbon(
  [
    [W, 0.035],
    [W + 0.15, 0.07],
    [W + KB - 0.15, 0.07],
    [W + KB, 0.035]
  ],
  3.2,
  kerbM
);
ribbon(
  [
    [-W - KB, 0.035],
    [-W - KB + 0.15, 0.07],
    [-W - 0.15, 0.07],
    [-W, 0.035]
  ],
  3.2,
  kerbM.clone()
);
{
  const chk = canvasTex(208, 16, g => {
    for (let y = 0; y < 2; y++)
      for (let x = 0; x < 26; x++) {
        g.fillStyle = (x + y) % 2 ? '#2a2a2a' : '#f4f4f4';
        g.fillRect(x * 8, y * 8, 8, 8);
      }
  });
  const sl = add(
    new T.PlaneGeometry(2 * W, 1.6),
    mat('#fff', { map: chk, roughness: 0.7 }),
    S,
    P[0].x,
    0.045 + EL[0],
    P[0].z,
    false
  );
  sl.rotation.set(-Math.PI / 2, yawAt(0), 0, 'YXZ');
}
// courtyard lawn with mowing stripes; shoulders at track height out to the rail, then down to the field (not on raised
// parts)
const grassT = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#4f8f2c';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 ? 'rgba(140,180,60,.28)' : 'rgba(40,96,30,.2)';
    g.fillRect(0, (i * h) / 8, w, h / 8);
  }
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = rnd() < 0.5 ? 'rgba(160,210,90,.33)' : 'rgba(34,96,28,.25)';
    g.fillRect(rnd() * w, rnd() * h, 1.5, 3.5);
  }
});
grassT.repeat.set(160, 160);
const grassM = boxMap(mat('#fff', { map: grassT, roughness: 0.95, envMapIntensity: 0.25 }), 1 / 9, true, 'g');
grassT.repeat.set(1, 1);
const ground = add(new T.PlaneGeometry(3200, 3200), grassM, S, 0, -0.25, 0, false);
ground.rotation.x = -Math.PI / 2;
TXA.push([
  'grass_col',
  1,
  t => {
    grassM.map = t;
    grassM.needsUpdate = true;
  }
]);
TXA.push(
  [
    'roof_col',
    1,
    t => {
      patM.map = t;
      patM.color.set('#e9f6f3');
      patM.metalness = 0.12;
      patM.roughness = 0.62;
      patM.needsUpdate = true;
    }
  ],
  [
    'roof_nor',
    0,
    t => {
      patM.normalMap = t;
      patM.normalScale.set(0.9, 0.9);
      patM.needsUpdate = true;
    }
  ]
);
{
  const gm = grassM;
  const outW = i => WL[i] + 2.5;
  const ok = k => !TUN[k] && !ELV[k] && !ELV[idw(k + 3)];
  ribbon(
    [
      [W + KB, 0.02],
      [i => outW(i), 0.02],
      [i => outW(i) + 12, -0.25, 1]
    ],
    10,
    gm,
    1,
    0,
    N,
    ok
  );
  ribbon(
    [
      [i => -outW(i) - 12, -0.25, 1],
      [i => -outW(i), 0.02],
      [-W - KB, 0.02]
    ],
    10,
    gm,
    1,
    0,
    N,
    ok
  );
}

// castle stone: pale sandstone blocks with mortar; copper and wood for the trim
const stoneT = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#d9cdb5';
  g.fillRect(0, 0, w, h);
  const bh = 32;
  for (let y = 0; y < h; y += bh) {
    const off = (y / bh) % 2 ? 32 : 0;
    for (let x = -64; x < w; x += 64) {
      const v = (200 + rnd() * 35) | 0;
      g.fillStyle = `rgb(${v},${v - 10},${v - 28})`;
      g.fillRect(x + off + 2, y + 2, 60, bh - 4);
    }
  }
  for (let i = 0; i < 3000; i++) {
    g.fillStyle = rnd() < 0.5 ? 'rgba(120,100,80,.18)' : 'rgba(255,245,225,.18)';
    g.fillRect(rnd() * w, rnd() * h, 2, 2);
  }
});
const stoneM = boxMap(mat('#fff', { map: stoneT, roughness: 0.86, envMapIntensity: 0.35 }), 1 / 4.2, false, 's');
const stoneD = boxMap(mat('#fff', { map: stoneT.clone(), roughness: 0.9, color: '#b9ad98' }), 1 / 3.6, false, 'd');
stoneD.userData.dark = true;
const copperM = mat('#c9773d', { metalness: 0.65, roughness: 0.38 });
const patM = boxMap(mat('#2c6470', { metalness: 0.25, roughness: 0.5 }), 1 / 4, false, 'rf');
const woodM = grainMat(mat('#7a5433', { roughness: 0.8 }), 1 / 1.1, 1 / 1.1);
const ironM = mat('#3a3d44', { metalness: 0.6, roughness: 0.45 });

// v13 art pass: stone balustrades with pillars, gold lanterns and crown banners along the ground sections; crenellated
// parapets on raised parts
const aGoldM = mat('#d2a444', { metalness: 0.85, roughness: 0.28 });
const aBurgM = mat('#7d1730', { roughness: 0.75 });
const aNavyM = mat('#232b5e', { roughness: 0.7 });
const bannerT = (bg, edge = '#d9b25a') =>
  canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    const gr = g.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, 'rgba(0,0,0,.28)');
    gr.addColorStop(0.35, 'rgba(255,255,255,.08)');
    gr.addColorStop(0.7, 'rgba(0,0,0,.12)');
    gr.addColorStop(1, 'rgba(0,0,0,.3)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = edge;
    g.lineWidth = 7;
    g.strokeRect(7, 7, w - 14, h - 14);
    g.fillStyle = edge;
    crownPath(g, w / 2, h * 0.42, 30);
  });
const banNavyT = bannerT('#232b5e');
const banBurgT = bannerT('#7d1730');
const BOf = k => WL[idw(k)] + 0.45;
const PWr = W + KB + 0.7;
const elvR = j => ELV[idw(j)] && !TUN[idw(j)];
const UBR = i => i >= 146 && i <= 226; // UBR: the straight under the bell bridge
// where the edge wall stands at index i on side s: [offset of its centre line, extra height]
const edgeAt = (i, s) => (elvR(i) ? [s * (PWr + 0.35), 0.25] : okR(i) ? [s * (BOf(i) + 0.27), 0] : null);
