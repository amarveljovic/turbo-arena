// ---------- Kronenring: castle gate and workshop tunnel with its big clockwork ----------
// stone arch: a wall with a round-topped opening (gate, bell tower, window bays)
function archGeo(wOut, hOut, wIn, hSide, hTop, depth, y0 = -0.3) {
  const sh = new T.Shape();
  sh.moveTo(-wOut / 2, y0);
  sh.lineTo(-wOut / 2, hOut);
  sh.lineTo(wOut / 2, hOut);
  sh.lineTo(wOut / 2, y0);
  sh.lineTo(wIn / 2, y0);
  sh.lineTo(wIn / 2, hSide);
  sh.absellipse(0, hSide, wIn / 2, hTop - hSide, 0, Math.PI, false);
  sh.lineTo(-wIn / 2, y0);
  sh.lineTo(-wOut / 2, y0);
  const g = new T.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 20 });
  g.translate(0, 0, -depth / 2);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.14, uv.getY(i) * 0.14);
  return g;
}
// castle gate and the warm workshop tunnel
const TH = 8.4;
const TWo = W + KB + 0.9;
const MECH = {};
const CASTLE = {};
const NEART = [];
{
  const a = SEC.tun0;
  const b = SEC.tun1;
  const wallT = canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#b9a888';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 24) {
      const off = (y / 24) % 2 ? 24 : 0;
      for (let x = -48; x < w; x += 48) {
        const v = (150 + rnd() * 40) | 0;
        g.fillStyle = `rgb(${v + 20},${v + 8},${v - 14})`;
        g.fillRect(x + off + 2, y + 2, 44, 20);
      }
    }
    g.fillStyle = '#3a332c';
    g.fillRect(0, h * 0.86, w, h * 0.14);
    g.fillStyle = '#e8a23e';
    g.fillRect(0, h * 0.82, w, h * 0.04);
  });
  const wm = boxMap(
    mat('#fff', {
      map: wallT,
      roughness: 0.85,
      envMapIntensity: 0.15,
      emissive: '#ffb878',
      emissiveMap: wallT,
      emissiveIntensity: 0.3
    }),
    1 / 3.6,
    false,
    'tw'
  );
  const cm = boxMap(
    mat('#6b5440', { roughness: 0.9, envMapIntensity: 0.1, emissive: '#5a3418', emissiveIntensity: 0.55 }),
    1 / 4.5,
    false,
    'tc'
  );
  const g0 = SEC.gate + 2;
  const cobM = boxMap(
    mat('#a79a88', { roughness: 0.92, envMapIntensity: 0.15, emissive: '#3a2a1c', emissiveIntensity: 0.35 }),
    1 / 2.4,
    false,
    'cb'
  );
  MECH.wallTex = t => {
    wm.map = wm.emissiveMap = t;
    wm.emissive.set('#ffc890');
    wm.emissiveIntensity = 0.42;
    wm.needsUpdate = true;
  };
  MECH.wallNor = t => {
    wm.normalMap = t;
    wm.normalScale.set(0.8, 0.8);
    wm.needsUpdate = true;
  };
  TXA.push(
    [
      'cobble_col',
      1,
      t => {
        cobM.map = cobM.emissiveMap = t;
        cobM.color.set('#ffffff');
        cobM.emissive.set('#ffd2a0');
        cobM.emissiveIntensity = 0.3;
        cobM.needsUpdate = true;
      }
    ],
    [
      'cobble_nor',
      0,
      t => {
        cobM.normalMap = t;
        cobM.needsUpdate = true;
      }
    ],
    [
      'wood_col',
      1,
      t => {
        for (const m of [beamM, cm, woodM]) {
          m.map = m.emissiveMap = t;
          m.color.set(m === woodM ? '#fff2e2' : '#ffe6cc');
          m.emissive.set('#fff0e0');
          m.emissiveIntensity = m === cm ? 0.4 : m === woodM ? 0.25 : 0.62;
          m.needsUpdate = true;
        }
      }
    ]
  );
  const WIN0 = a + 64;
  const WIN1 = a + 148;
  const inWin = k => k >= WIN0 && k < WIN1;
  // v18: bays in the left wall (machine, robot niche, two workbench niches), see "v18 tunnel"
  const BAYS = [
    [a + 32, a + 53],
    [a + 57, a + 65],
    [a + 97, a + 105],
    [a + 157, a + 165]
  ];
  const bayL = k => BAYS.some(([p, q]) => k >= p && k < q);
  ribbon(
    [
      [TWo, TH],
      [TWo, 0]
    ],
    8,
    wm,
    1,
    g0,
    b,
    k => !bayL(k)
  );
  ribbon(
    [
      [-TWo, 0],
      [-TWo, TH]
    ],
    8,
    wm,
    1,
    g0,
    b,
    k => !inWin(k)
  );
  // v15.1: a raised stone walkway along both walls; its kerb is where a car touches (WF), the workshop props stand on
  // it
  {
    const wk = k => WF[k];
    ribbon(
      [
        [wk, 0],
        [wk, 0.2],
        [TWo, 0.2]
      ],
      4,
      cobM,
      1,
      a,
      b,
      null,
      true
    );
    ribbon(
      [
        [-TWo, 0.2],
        [k => -wk(k), 0.2],
        [k => -wk(k), 0]
      ],
      4,
      cobM,
      1,
      a,
      b,
      null,
      true
    );
  }
  // open bay: low parapet, stone piers and round arches; the stadium shows through
  ribbon(
    [
      [-TWo - 0.9, 0],
      [-TWo - 0.9, 1.1],
      [-TWo, 1.1],
      [-TWo, 0]
    ],
    6,
    stoneM.clone(),
    1,
    WIN0,
    WIN1,
    null,
    true
  );
  for (let i = WIN0; i < WIN1; i += 21) {
    const g = new T.Group();
    g.position.copy(at(i + 10.5, -TWo - 0.45));
    g.rotation.y = yawAt(i + 10.5) + Math.PI / 2;
    S.add(g);
    add(archGeo(12.8, TH + 0.4, 10.4, 4.6, TH - 0.9, 1.2, 1.0), stoneM, g, 0, 0, 0);
  }
  ribbon(
    [
      [-TWo, TH],
      [-TWo * 0.55, TH + 1.4],
      [0, TH + 1.8],
      [TWo * 0.55, TH + 1.4],
      [TWo, TH]
    ],
    10,
    cm,
    1,
    g0,
    b
  );
  // the hall above: stone walls and a copper roof, so the tunnel reads as a long workshop building
  {
    const hallM = patM;
    ribbon(
      [
        [TWo + 3.4, TH + 3.7],
        [0, TH + 9],
        [-TWo - 3.4, TH + 3.7]
      ],
      14,
      hallM,
      2,
      g0,
      b + 6,
      null,
      true
    );
    ribbon(
      [
        [-TWo - 3, TH + 4],
        [-TWo - 3, -0.3]
      ],
      14,
      stoneD.clone(),
      2,
      g0,
      b + 6,
      k => !(k >= WIN0 - 2 && k < WIN1)
    );
    ribbon(
      [
        [TWo + 3, -0.3],
        [TWo + 3, TH + 4]
      ],
      14,
      stoneD.clone(),
      2,
      g0,
      b + 6,
      null,
      true
    );
  }
  // the bell's machinery beside the road: a big copper flywheel with brass gears on the left wall, the counterweight on
  // its rope on the right
  {
    const brassM = KIT.brassM;
    const g = new T.Group();
    const fi = a + 40;
    g.position.copy(at(fi, TWo - 0.62, 0));
    g.rotation.y = yawAt(fi) + Math.PI / 2;
    S.add(g);
    const wheel = (r, x, y, m, teeth) => {
      const w = new T.Group();
      w.position.set(x, y, 0);
      g.add(w);
      add(new T.TorusGeometry(r, r * 0.11, 10, 36), m, w);
      add(new T.CylinderGeometry(r * 0.17, r * 0.17, 0.7, 14), m, w).rotation.x = Math.PI / 2;
      for (let k = 0; k < (teeth ? 4 : 6); k++) {
        const s = add(new T.BoxGeometry(r * 1.9, r * 0.1, 0.16), m, w);
        s.rotation.z = (k / (teeth ? 4 : 6)) * Math.PI;
      }
      if (teeth)
        for (let k = 0; k < teeth; k++) {
          const an = (k / teeth) * Math.PI * 2;
          const t = add(
            new T.BoxGeometry(r * 0.2, r * 0.2, 0.3),
            m,
            w,
            Math.cos(an) * r * 1.1,
            Math.sin(an) * r * 1.1,
            0
          );
          t.rotation.z = an;
        }
      return w;
    };
    // further in: a brass gear train on the right wall behind the window bay and a second copper wheel on the left
    MECH.more = [];
    {
      for (const [fi2, side, list] of [
        [
          a + 178,
          -1,
          [
            [2.7, 0, 3.4, brassM, 18, 1.1],
            [1.3, 3.9, 2.0, copperM, 12, -2.3],
            [1.0, -3.6, 5.2, brassM, 10, 2.97]
          ]
        ],
        [
          a + 116,
          1,
          [
            [2.9, 0, 3.5, copperM, 0, -0.8],
            [1.2, 4.2, 5.4, brassM, 12, 2.1]
          ]
        ]
      ]) {
        const g2 = new T.Group();
        g2.position.copy(at(fi2, side * (TWo - 0.7), 0));
        g2.rotation.y = yawAt(fi2) + (side * Math.PI) / 2;
        S.add(g2);
        add(RB(1.4, 1.5, 1.0, 0.1, 1), ironM, g2, 0, 0.55, 0);
        for (const [r, x, y, m, teeth, sp] of list) {
          const w = wheel(r, x, y, m, teeth);
          g.remove(w);
          g2.add(w);
          MECH.more.push([w, sp]);
        }
      }
    }
    // v18: the big wheel, its gears, the rope winch and the counterweight are built further down ("v18 tunnel"); they
    // are baked into one mesh each
    MECH.bake = () => {
      [MECH.fly, MECH.g1, MECH.g2, MECH.g3, MECH.cw].forEach(plainBake);
      MECH.more.map(w => w[0]).forEach(bake);
    };
  }
  // timber frames every few metres, hanging lamps with warm light islands, workshop niches
  const beamM = grainMat(
    mat('#8a5c36', { roughness: 0.8, emissive: '#6a3c1c', emissiveIntensity: 0.5 }),
    1 / 3.2,
    1 / 5.5
  );
  const n = Math.floor((b - g0) / 10) + 2;
  const beam = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), beamM, n * 8);
  const lamp = new T.InstancedMesh(new T.SphereGeometry(0.5, 12, 8), glow('#ffc070', 3), n);
  const shade = new T.InstancedMesh(
    mergeGeometries([
      new T.ConeGeometry(0.95, 0.55, 10, 1, true).translate(0, 0.42, 0),
      new T.CylinderGeometry(0.04, 0.04, 1.8, 5).translate(0, 1.55, 0)
    ]),
    mat('#d9a441', { metalness: 0.85, roughness: 0.3, side: T.DoubleSide }),
    n
  );
  let k = 0;
  let l = 0;
  // v18: the first frame right behind the stone arch is half again as strong; every frame carries dark iron fittings
  // (shoes at the feet, straps at the joints), and the lamps hang in a row over the middle of the road, so the
  // direction of the tunnel shows from outside
  const IRON = [];
  for (let i = g0 + 4; i < b; i += 10) {
    const yw = yawAt(i);
    const f = i === g0 + 4 ? 1.5 : 1;
    for (const s of [1, -1]) {
      const p = at(i, s * (TWo - 0.3), TH / 2);
      dm.position.copy(p);
      dm.rotation.set(0, yw, 0);
      dm.scale.set(0.6 * f, TH, 0.6 * f);
      dm.updateMatrix();
      beam.setMatrixAt(k++, dm.matrix);
      for (const [o, y, sx, sy, sz] of [
        [TWo - 0.3, 0.45, 0.78 * f, 0.5, 0.78 * f],
        [TWo - 0.3, TH - 2.75, 0.74 * f, 0.2, 0.74 * f],
        [TWo - 0.3, TH - 0.25, 0.74 * f, 0.2, 0.74 * f],
        [TWo - 3.55, TH + 0.42, 0.34, 0.95 * f, 0.72 * f]
      ]) {
        const q = at(i, s * o, y);
        IRON.push([q.x, q.y, q.z, yw, sx, sy, sz]);
      }
      // knee brace from the post up to the tie beam
      dm.position.copy(at(i, s * (TWo - 1.9), TH - 1.1));
      dm.rotation.set(0, yw, -s * 0.785, 'YXZ');
      dm.scale.set(4.3, 0.42 * f, 0.42 * f);
      dm.updateMatrix();
      beam.setMatrixAt(k++, dm.matrix);
      // purlins along the hall
      dm.position.copy(at(i + 5, s * TWo * 0.52, TH + 1.15));
      dm.rotation.set(0, yawAt(i + 5), 0);
      dm.scale.set(0.4, 0.4, 6.3);
      dm.updateMatrix();
      beam.setMatrixAt(k++, dm.matrix);
    }
    const pc = at(i, 0, TH + 0.6);
    dm.position.copy(pc);
    dm.rotation.set(0, yw, 0);
    dm.scale.set(2 * TWo, 0.55 * f, 0.6 * f);
    dm.updateMatrix();
    beam.setMatrixAt(k++, dm.matrix);
    {
      const q = at(i, 0, TH + 1.0);
      IRON.push([q.x, q.y, q.z, yw, 0.64, 0.2, 0.64]);
    }
    dm.position.copy(at(i, 0, TH + 1.25));
    dm.scale.set(0.5, 0.8, 0.5);
    dm.updateMatrix();
    beam.setMatrixAt(k++, dm.matrix);
    if ((((i - g0) / 10) | 0) % 2 === 0 || i < g0 + 50) {
      const pl = at(i, 0, TH - 2.1);
      dm.position.copy(pl);
      dm.scale.set(1, 1, 1);
      dm.updateMatrix();
      lamp.setMatrixAt(l, dm.matrix);
      shade.setMatrixAt(l++, dm.matrix);
      GLOWP.push(pl.x, pl.y, pl.z);
      lightPools.push([pl.x, EL[idw(i)] + 0.07, pl.z, 12, '#ffb45a']);
    }
  }
  // Phase 0 (grid 05-06): staggered stone pilasters with brass wall lamps, alternating sides, each throwing a warm
  // light island
  {
    const pil = new T.InstancedMesh(RB(0.9, TH - 0.4, 1.5, 0.12, 1), stoneM, 40);
    const sc = new T.InstancedMesh(new T.CylinderGeometry(0.3, 0.22, 0.75, 8), glow('#ffd28a', 3.2), 40);
    const cap = new T.InstancedMesh(new T.ConeGeometry(0.45, 0.4, 8), aGoldM, 40);
    let pk = 0;
    let sk = 0;
    for (let i = g0 + 9, n2 = 0; i < b - 4; i += 10, n2++) {
      if (i >= WIN0 - 4 && i < WIN1 + 4) continue;
      const s = n2 % 2 ? 1 : -1;
      const yw = yawAt(i);
      const pp = at(i, s * (TWo - 0.42), (TH - 0.4) / 2);
      if (s > 0 && (bayL(i) || bayL(i - 1))) continue;
      dm.position.copy(pp);
      dm.rotation.set(0, yw, 0);
      dm.scale.set(1, 1, 1);
      dm.updateMatrix();
      pil.setMatrixAt(pk++, dm.matrix);
      if (n2 % 2 === 0 || true) {
        const lp = at(i, s * (TWo - 1.15), 3.6);
        dm.position.copy(lp);
        dm.updateMatrix();
        sc.setMatrixAt(sk, dm.matrix);
        dm.position.y += 0.55;
        dm.updateMatrix();
        cap.setMatrixAt(sk++, dm.matrix);
        GLOWP.push(lp.x, lp.y, lp.z);
        const fp = at(i, s * (TWo - 3.6));
        lightPools.push([fp.x, EL[idw(i)] + 0.065, fp.z, 8, '#ffb45a']);
      }
    }
    pil.count = pk;
    sc.count = cap.count = sk;
    pil.castShadow = true;
    S.add(pil, sc, cap);
  }
  beam.count = k;
  lamp.count = shade.count = l;
  beam.castShadow = true;
  dm.scale.set(1, 1, 1);
  dm.rotation.set(0, 0, 0, 'XYZ');
  S.add(beam, lamp, shade);
  {
    const im = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), ironM, IRON.length);
    IRON.forEach(([x, y, z, yw, sx, sy, sz], q) => {
      dm.position.set(x, y, z);
      dm.rotation.set(0, yw, 0);
      dm.scale.set(sx, sy, sz);
      dm.updateMatrix();
      im.setMatrixAt(q, dm.matrix);
    });
    dm.scale.set(1, 1, 1);
    dm.rotation.set(0, 0, 0);
    im.castShadow = false;
    S.add(im);
  }
  const crate = new T.InstancedMesh(RB(1, 1, 1, 0.06, 1), woodM, 60);
  const barrel = new T.InstancedMesh(new T.CylinderGeometry(0.45, 0.45, 1.1, 12), copperM, 40);
  let c = 0;
  let q = 0;
  for (let i = a + 8; i < b - 6; i += 9) {
    const s = rnd() < 0.5 ? 1 : -1;
    const p = at(i, s * (TWo - 0.6));
    const hid = s > 0 && (bayL(i) || bayL(i - 1) || bayL(i + 1));
    if (rnd() < 0.55 && c < 60) {
      dm.position.set(p.x, p.y + 0.2 + 0.33, p.z);
      dm.rotation.set(0, rnd() * 3, 0);
      dm.scale.setScalar((0.6 + rnd() * 0.12) * (hid ? 0 : 1));
      dm.updateMatrix();
      crate.setMatrixAt(c++, dm.matrix);
    } else if (q < 40) {
      dm.position.set(p.x, p.y + 0.2 + 0.47, p.z);
      dm.rotation.set(0, 0, 0);
      dm.scale.setScalar(hid ? 0 : 0.85);
      dm.updateMatrix();
      barrel.setMatrixAt(q++, dm.matrix);
    }
  }
  crate.count = c;
  barrel.count = q;
  S.add(crate, barrel);
  dm.scale.set(1, 1, 1);
  // ---------- v18 tunnel: life in the workshop tunnel (reference 05)
  // The big copper wheel is a working part of the bell's machinery: it sits on an axle carried by a timber trestle in
  // front and a wall bearing behind, its brass gear drives a second gear and that one the pinion of the rope winch; the
  // rope runs over a sheave under the beam and carries the counterweight in its guide rails. Everything follows the ONE
  // swing of the bell (MECH.swing, called where the counterweight was moved before): weight up, drum and gears one way;
  // weight down, the other way. The machine stands in a bay of the left wall, behind the kerb and a brass railing.
  // Further in: a niche with the copper robot at its workbench and the fox on a small gallery above (two of the fan
  // characters, drawn by the fan material, their movement is in its shader), and two more niches with workbenches under
  // brass lamps. One beam of light falls in through the second arch of the open bay, with dust in it.
  {
    const TAG = 'tun';
    const brassM = KIT.brassM;
    const ropeM = mat('#c8b48a', { roughness: 0.9 });
    const L = new T.Object3D();
    const TIM = [];
    const frame = i => {
      const g = new T.Group();
      g.position.copy(at(i, TWo, 0));
      g.rotation.y = yawAt(i) + Math.PI / 2;
      S.add(g);
      g.updateMatrixWorld(true);
      return g;
    }; // x: back along the road, y: up, z: into the wall (0 = wall face)
    const tim = (g, x, y, z, sx, sy, sz, rz = 0, rx = 0) => {
      L.position.set(x, y, z);
      L.rotation.set(rx, 0, rz);
      L.scale.set(sx, sy, sz);
      L.updateMatrix();
      TIM.push(new T.Matrix4().multiplyMatrices(g.matrixWorld, L.matrix));
    };
    const W3 = (g, x, y, z) => v3(x, y, z).applyMatrix4(g.matrixWorld);
    // a bay in the left wall: back wall, floor, ceiling, the wall above the opening and the two cheeks
    const bay = (i0, i1, h, D) => {
      ribbon(
        [
          [TWo + D, h],
          [TWo + D, 0.2]
        ],
        8,
        wm,
        1,
        i0,
        i1
      );
      ribbon(
        [
          [TWo, 0.2],
          [TWo + D, 0.2]
        ],
        4,
        cobM,
        1,
        i0,
        i1
      );
      ribbon(
        [
          [TWo + D, h],
          [TWo, h]
        ],
        8,
        cm,
        1,
        i0,
        i1
      );
      if (h < TH - 0.05)
        ribbon(
          [
            [TWo, TH],
            [TWo, h]
          ],
          8,
          wm,
          1,
          i0,
          i1
        );
      for (const [i, s] of [
        [i0, -1],
        [i1, 1]
      ]) {
        const t = TG[idw(i)];
        const p = (o, y, k) => at(i, o, y).addScaledVector(t, k * s * 0.4);
        add(
          kitHexa([
            p(TWo, 0.2, 0),
            p(TWo + D, 0.2, 0),
            p(TWo + D, h, 0),
            p(TWo, h, 0),
            p(TWo, 0.2, 1),
            p(TWo + D, 0.2, 1),
            p(TWo + D, h, 1),
            p(TWo, h, 1)
          ]),
          stoneM,
          S,
          0,
          0,
          0,
          false
        );
      }
    };
    // a gear in the plane of the wall: rim, spokes, hub and teeth; r = pitch radius
    const gear = (r, n, th, m, sp = 5) => {
      const md = (2 * r) / n;
      const ro = r - md * 0.55;
      const sh = new T.Shape();
      sh.absarc(0, 0, ro, 0, Math.PI * 2, false);
      const ho = new T.Path();
      ho.absarc(0, 0, ro - Math.max(0.12, r * 0.16), 0, Math.PI * 2, true);
      sh.holes.push(ho);
      const gs = [
        new T.ExtrudeGeometry(sh, { depth: th, bevelEnabled: false, curveSegments: Math.max(10, n) }).translate(
          0,
          0,
          -th / 2
        ),
        new T.CylinderGeometry(r * 0.2, r * 0.2, th * 1.5, 12).rotateX(Math.PI / 2)
      ];
      for (let k = 0; k < sp; k++)
        gs.push(new T.BoxGeometry(ro * 2 - 0.1, Math.max(0.07, r * 0.1), th * 0.6).rotateZ((k / sp) * Math.PI));
      for (let k = 0; k < n; k++) {
        const an = (k / n) * Math.PI * 2;
        gs.push(
          new T.BoxGeometry(md * 1.15, md * 0.72, th)
            .rotateZ(an)
            .translate(Math.cos(an) * (r + md * 0.02), Math.sin(an) * (r + md * 0.02), 0)
        );
      }
      return new T.Mesh(kitMerge(gs), m);
    };
    const keepG = (g, x, y, z) => {
      const k = new T.Group();
      k.position.set(x, y, z);
      g.add(k);
      return k;
    };
    // ---- the machine bay
    const fi = a + 40;
    const B0 = fi - 8;
    const B1 = fi + 13;
    const BD = 3.0;
    const g = frame(fi);
    bay(B0, B1, TH, BD);
    const GZ = 0.34;
    const WZ = 1.3;
    const AY = 4.1;
    const G = { x: 0, y: AY, r: 1.5, n: 24 };
    const M = { x: -2.9, y: 2.93, r: 1.625, n: 26 };
    const P = { x: -4.98, y: 3.37, r: 0.5, n: 8 };
    const RD = 0.5;
    const SH = { x: -5.88, y: 7.0, r: 0.4 };
    const CWX = SH.x - SH.r;
    const CWZ = 1.6;
    const CWY = 2.55;
    const CWA = 1.15;
    // wheel, its gear and the hub turn together on the axle
    const fly = keepG(g, 0, AY, 0);
    {
      const r = 3.7;
      const gs = [
        new T.TorusGeometry(r, r * 0.11, 10, 40),
        new T.TorusGeometry(r * 0.8, r * 0.035, 6, 36),
        new T.CylinderGeometry(r * 0.17, r * 0.17, 0.9, 16).rotateX(Math.PI / 2)
      ];
      for (let k = 0; k < 6; k++) gs.push(new T.BoxGeometry(r * 1.9, r * 0.1, 0.2).rotateZ((k / 6) * Math.PI));
      for (let k = 0; k < 12; k++) {
        const an = ((k + 0.5) / 12) * Math.PI * 2;
        gs.push(
          new T.CylinderGeometry(0.11, 0.11, 0.34, 8)
            .rotateX(Math.PI / 2)
            .translate(Math.cos(an) * r, Math.sin(an) * r, 0.38)
        );
      }
      add(kitMerge(gs), copperM, fly, 0, 0, WZ);
      const q = gear(G.r, G.n, 0.26, brassM, 6);
      q.position.z = GZ;
      q.castShadow = true;
      fly.add(q);
      add(new T.CylinderGeometry(0.3, 0.3, 0.3, 12).rotateX(Math.PI / 2), brassM, fly, 0, 0, -0.62, false);
    }
    const g1 = keepG(g, M.x, M.y, GZ);
    g1.add(gear(M.r, M.n, 0.26, brassM, 5));
    const g2 = keepG(g, P.x, P.y, 0);
    {
      const q = gear(P.r, P.n, 0.3, brassM, 2);
      q.position.z = GZ;
      g2.add(q);
      for (const z of [0.72, 2.5]) {
        const c = add(
          kitMerge([new T.BoxGeometry(1.5, 0.16, 0.08), new T.BoxGeometry(0.16, 1.5, 0.08)]),
          brassM,
          g2,
          0,
          0,
          z,
          false
        );
        c.rotation.z = 0.4;
      }
    }
    const g3 = keepG(g, SH.x, SH.y, CWZ);
    g3.add(gear(SH.r, 6, 0.14, brassM, 3));
    // static parts: axle and bearings, the winch drum with its rope, trestles, the sheave bracket, guide rails, railing
    add(new T.CylinderGeometry(0.2, 0.2, BD + 0.95, 12).rotateX(Math.PI / 2), ironM, g, 0, AY, (BD - 0.95) / 2, false);
    add(RB(0.9, 0.7, 0.5, 0.08, 1), ironM, g, 0, AY - 0.12, -0.62, false);
    add(RB(1.1, 1.1, 0.5, 0.08, 1), ironM, g, 0, AY, BD - 0.25, false);
    add(RB(0.7, 0.22, 0.56, 0.05, 1), brassM, g, 0, AY + 0.32, -0.62, false);
    tim(g, -1.05, AY / 2 - 0.1, -0.62, 0.36, AY + 0.5, 0.36, 0.27);
    tim(g, 1.05, AY / 2 - 0.1, -0.62, 0.36, AY + 0.5, 0.36, -0.27);
    tim(g, 0, 1.5, -0.62, 1.9, 0.28, 0.3);
    tim(g, 0, 0.34, -0.62, 3.4, 0.28, 0.5);
    add(new T.CylinderGeometry(0.12, 0.12, 2.7, 10).rotateX(Math.PI / 2), ironM, g, P.x, P.y, 1.45, false);
    add(new T.CylinderGeometry(RD, RD, 1.6, 18).rotateX(Math.PI / 2), KIT.dwoodM, g, P.x, P.y, 1.62, false);
    for (let k = 0; k < 9; k++)
      add(new T.TorusGeometry(RD + 0.035, 0.055, 6, 18).rotateY(0.06), ropeM, g, P.x, P.y, 1.0 + k * 0.13, false);
    for (const z of [0.78, 2.46])
      add(
        new T.CylinderGeometry(RD + 0.22, RD + 0.22, 0.08, 18).rotateX(Math.PI / 2),
        KIT.dwoodM,
        g,
        P.x,
        P.y,
        z,
        false
      );
    for (const z of [0.58, 2.68]) {
      tim(g, P.x - 0.55, P.y / 2, z, 0.24, P.y + 0.3, 0.2, -0.16);
      tim(g, P.x + 0.55, P.y / 2, z, 0.24, P.y + 0.3, 0.2, 0.16);
      add(RB(0.5, 0.36, 0.26, 0.05, 1), ironM, g, P.x, P.y, z, false);
    }
    add(new T.CylinderGeometry(0.045, 0.045, SH.y - P.y, 6), ropeM, g, P.x - RD - 0.04, (SH.y + P.y) / 2, CWZ, false);
    tim(g, SH.x, TH - 0.35, BD / 2, 0.4, 0.5, BD);
    add(RB(0.16, 1.1, 0.5, 0.03, 1), ironM, g, SH.x, SH.y + 0.42, CWZ - 0.2, false);
    add(RB(0.16, 1.1, 0.5, 0.03, 1), ironM, g, SH.x, SH.y + 0.42, CWZ + 0.2, false);
    for (const z of [CWZ - 0.72, CWZ + 0.72])
      add(new T.BoxGeometry(0.1, TH - 0.6, 0.1), ironM, g, CWX, (TH - 0.6) / 2 + 0.2, z, false);
    // the counterweight on its rope (the rope is long enough for the lowest point and ends hidden in the sheave bracket
    // and the beam)
    const cw = keepG(g, CWX, CWY, CWZ);
    add(RB(1.0, 1.4, 1.0, 0.12, 2), mat('#8d6a3a', { metalness: 0.8, roughness: 0.35 }), cw, 0, 0, 0);
    add(new T.CylinderGeometry(0.045, 0.045, 5.4, 6), ropeM, cw, 0, 3.4, 0, false);
    add(new T.TorusGeometry(0.2, 0.06, 8, 14), ironM, cw, 0, 0.86, 0, false);
    for (const y of [-0.42, 0.42]) add(new T.BoxGeometry(1.06, 0.12, 1.06), brassM, cw, 0, y, 0, false);
    for (const z of [-0.62, 0.62]) add(new T.BoxGeometry(0.3, 0.5, 0.16), ironM, cw, 0, 0, z, false);
    // brass railing behind the kerb
    {
      const gs = [];
      const x0 = (B0 - fi) * -0.6 - 0.3;
      const x1 = (B1 - fi) * -0.6 + 0.3;
      const n = Math.round((x0 - x1) / 2.1);
      for (let k = 0; k <= n; k++) {
        const x = x0 + ((x1 - x0) * k) / n;
        gs.push(
          new T.CylinderGeometry(0.06, 0.07, 1.0, 8).translate(x, 0.7, -0.98),
          new T.SphereGeometry(0.11, 8, 6).translate(x, 1.26, -0.98)
        );
      }
      for (const y of [0.72, 1.12])
        gs.push(new T.CylinderGeometry(0.04, 0.04, x0 - x1, 6).rotateZ(Math.PI / 2).translate((x0 + x1) / 2, y, -0.98));
      add(kitMerge(gs), brassM, g, 0, 0, 0, false);
    }
    // two brass lamps on the back wall and their light on stone and wheel
    for (const x of [3.4, -3.6]) {
      const p = W3(g, x, 5.9, BD - 0.02);
      const n = NL[idw(fi)];
      kitLamp(TAG, p.x, p.y, p.z, -n.x, -n.z, { s: 1.25, wall: 5.5 });
    }
    {
      const p = W3(g, -1, 0.24, 1.4);
      lightPools.push([p.x, p.y, p.z, 9, '#ffb45a']);
    }
    // one swing: s = -1..1 (the same value that moved the counterweight before)
    const mesh = (A, B, th) => {
      const ph = Math.atan2(B.y - A.y, B.x - A.x);
      return ph + Math.PI + Math.PI / B.n - ((th - ph) * A.n) / B.n;
    };
    MECH.fly = fly;
    MECH.g1 = g1;
    MECH.g2 = g2;
    MECH.g3 = g3;
    MECH.cw = cw;
    MECH.cwY = CWY;
    MECH.swing = s => {
      const dy = CWA * s;
      const tp = dy / RD;
      cw.position.y = CWY + dy;
      g2.rotation.z = tp;
      g3.rotation.z = -dy / SH.r;
      const tm = mesh(P, M, tp);
      g1.rotation.z = tm;
      fly.rotation.z = mesh(M, G, tm);
    };
    MECH.swing(0);
    // ---- the niche of the robot and the fox: workbench below, a small timber gallery above
    const ri = a + 61;
    const R0 = ri - 4;
    const R1 = ri + 4;
    const RDp = 3.0;
    const rg = frame(ri);
    const GY = 3.55;
    bay(R0, R1, TH - 0.9, RDp);
    tim(rg, 0, TH - 0.65, -0.02, 5.5, 0.5, 0.5);
    tim(rg, 0, GY - 0.09, 1.3, 4.84, 0.18, RDp + 0.6);
    tim(rg, 0, GY - 0.36, -0.26, 5.0, 0.36, 0.3);
    for (const x of [-2.15, 0, 2.15]) tim(rg, x, GY - 0.3, 1.45, 0.2, 0.24, RDp - 0.2);
    for (const x of [-2.3, 2.3]) {
      tim(rg, x, (GY - 0.5) / 2 + 0.2, -0.26, 0.3, GY - 0.74, 0.3);
      tim(rg, x - Math.sign(x) * 0.55, GY - 1.0, -0.26, 1.5, 0.2, 0.2, Math.sign(x) * 0.785);
    }
    tim(rg, 0, GY + 1.02, -0.3, 4.84, 0.12, 0.14);
    tim(rg, 0, GY + 0.3, -0.3, 4.84, 0.08, 0.1);
    for (let k = 0; k < 9; k++) tim(rg, -2.34 + k * 0.585, GY + 0.52, -0.3, 0.09, 1.0, 0.09);
    // workbench with a gear on its stand (it ticks on with the clockwork), tools, a drawing board on the back wall, a
    // lamp under the gallery
    tim(rg, 0.25, 0.8, 0.75, 2.6, 0.12, 0.95);
    for (const [x, z] of [
      [-0.9, 0.38],
      [1.4, 0.38],
      [-0.9, 1.12],
      [1.4, 1.12]
    ])
      tim(rg, x, 0.47, z, 0.14, 0.56, 0.14);
    tim(rg, 0.25, 0.42, 0.75, 2.3, 0.1, 0.1);
    {
      const st = keepG(rg, -0.78, 1.31, 0.78);
      const w = gear(0.42, 12, 0.1, brassM, 4);
      st.rotation.y = Math.PI / 2;
      st.add(w);
      MECH.more.push([st, -1.57 / 0.9]);
      add(new T.BoxGeometry(0.12, 0.5, 0.5), ironM, rg, -0.62, 1.1, 0.78, false);
      add(RB(0.34, 0.07, 0.6, 0.02, 1), ironM, rg, -0.62, 0.89, 0.78, false);
      add(new T.CylinderGeometry(0.045, 0.045, 0.34, 6).rotateZ(Math.PI / 2), ironM, rg, -0.72, 1.31, 0.78, false);
      add(RB(0.5, 0.12, 0.2, 0.03, 1), ironM, rg, 0.6, 0.92, 0.5, false);
      add(new T.TorusGeometry(0.16, 0.05, 6, 12).rotateX(Math.PI / 2), brassM, rg, 1.1, 0.89, 0.95, false);
      add(RB(0.4, 0.3, 0.34, 0.04, 1), copperM, rg, 0.35, 1.01, 1.0, false);
    }
    add(new T.BoxGeometry(2.4, 1.4, 0.08), aNavyM, rg, 0.2, 2.25, RDp - 0.06, false);
    for (const [x, y, w, h] of [
      [0.2, 2.9, 2.2, 0.04],
      [0.2, 1.6, 2.2, 0.04],
      [-0.5, 2.25, 0.9, 0.03],
      [0.9, 2.4, 0.6, 0.03],
      [0.9, 2.1, 0.6, 0.03]
    ])
      add(new T.BoxGeometry(w, h, 0.03), brassM, rg, x, y, RDp - 0.11, false);
    add(new T.TorusGeometry(0.32, 0.03, 5, 18), brassM, rg, -0.5, 2.25, RDp - 0.11, false);
    {
      const p = W3(rg, 0.2, GY - 0.95, 1.2);
      add(new T.CylinderGeometry(0.03, 0.03, 0.6, 5), ironM, rg, 0.2, GY - 0.5, 1.2, false);
      add(KIT.cageG, aGoldM, rg, 0.2, GY - 0.95, 1.2, false);
      add(KIT.glassG, KIT.glassM, rg, 0.2, GY - 0.95, 1.2, false);
      GLOWP.push(p.x, p.y, p.z);
      const n = NL[idw(ri)];
      const q = W3(rg, 0.2, 2.3, RDp - 0.04);
      kitLit(TAG, q.x, q.y, q.z, -n.x, 0, -n.z, 4.6, '#ffb866', 0.55);
      const f = W3(rg, 0, 0.24, 1.3);
      lightPools.push([f.x, f.y, f.z, 5, '#ffb45a']);
      const u = W3(rg, 0, GY + 2.6, RDp - 0.04);
      kitLit(TAG, u.x, u.y, u.z, -n.x, 0, -n.z, 4.2, '#ffb866', 0.4);
    }
    // the two fan characters: where they stand and which way they look (built when the fan models have arrived)
    {
      const n = NL[idw(ri)];
      const t = TG[idw(ri)];
      const face = Math.atan2(-n.x - t.x * 0.45, -n.z - t.z * 0.45);
      const rface = Math.atan2(-t.x - n.x * 0.3, -t.z - n.z * 0.3);
      const rp = W3(rg, -1.62, 0.2, 1.28);
      const fp = W3(rg, 1.1, GY, 0.42);
      CROWD.shop = ({ src, put, raw, UW, UH }) => {
        const A = FAN.arm.robot;
        const l = Math.hypot(A[2] - A[0], A[3] - A[1]);
        const dx = (A[2] - A[0]) / l;
        const dy = (A[3] - A[1]) / l;
        const px = -dy;
        const py = dx;
        const z = 0.03;
        const pos = [];
        const uv = [];
        const aw = [];
        const idx = [];
        const wu = [(768 + 32) / UW, (1280 + 32) / UH];
        const quad = (p, q, r, s) => {
          const k = pos.length / 3;
          for (const c of [p, q, r, s]) {
            pos.push(c[0], c[1], c[2]);
            uv.push(wu[0], wu[1]);
            aw.push(1, 0, 0);
          }
          idx.push(k, k + 1, k + 2, k, k + 2, k + 3, k, k + 2, k + 1, k, k + 3, k + 2);
        };
        const pt = (tt, w, zz) => [A[2] + dx * tt + px * w, A[3] + dy * tt + py * w, z + zz];
        quad(pt(-0.03, -0.02, 0), pt(0.15, -0.02, 0), pt(0.15, 0.02, 0), pt(-0.03, 0.02, 0));
        quad(pt(-0.03, 0, -0.02), pt(0.15, 0, -0.02), pt(0.15, 0, 0.02), pt(-0.03, 0, 0.02));
        for (const zz of [-0.02, 0.02]) {
          quad(pt(0.14, -0.05, zz), pt(0.21, -0.05, zz), pt(0.21, -0.018, zz), pt(0.14, -0.018, zz));
          quad(pt(0.14, 0.018, zz), pt(0.21, 0.018, zz), pt(0.21, 0.05, zz), pt(0.14, 0.05, zz));
        }
        const gs = [];
        if (src.fan_robot_0)
          gs.push(
            put(src.fan_robot_0, 2, rp.x, rp.y, rp.z, rface, 0.95, 0.31, 9),
            put(raw(pos, uv, aw, idx), 2, rp.x, rp.y, rp.z, rface, 0.95, 0.31, 9)
          );
        if (src.fan_fox_0) gs.push(put(src.fan_fox_0, 0, fp.x, fp.y, fp.z, face, 0.9, 0.57, 8));
        if (!gs.length) return;
        const q = mergeGeometries(gs);
        q.computeBoundingSphere();
        q.boundingSphere.radius += 2;
        const o = new T.InstancedMesh(q, FANM, 1);
        o.setMatrixAt(0, new T.Matrix4());
        o.castShadow = false;
        o.receiveShadow = true;
        S.add(o);
        CROWD.shopMesh = o;
      };
    }
    // ---- two more niches with workbenches under brass lamps
    for (const [ni, v] of [
      [a + 101, 0],
      [a + 161, 1]
    ]) {
      const ng = frame(ni);
      const D = 2.3;
      const h = 3.9;
      const n = NL[idw(ni)];
      bay(ni - 4, ni + 4, h, D);
      tim(ng, 0, h + 0.22, -0.04, 5.6, 0.5, 0.46);
      for (const x of [-2.62, 2.62]) tim(ng, x, h / 2 + 0.1, -0.04, 0.36, h - 0.2, 0.42);
      tim(ng, v ? 0.3 : -0.3, 1.0, 1.25, 3.0, 0.12, 0.9);
      for (const [x, z] of [
        [-1.5, 0.9],
        [1.1, 0.9],
        [-1.5, 1.6],
        [1.1, 1.6]
      ])
        tim(ng, x + (v ? 0.6 : 0), 0.57, z, 0.14, 0.76, 0.14);
      tim(ng, v ? -1.75 : 1.7, 0.62, 1.5, 0.8, 0.84, 0.8);
      add(new T.BoxGeometry(3.2, 1.3, 0.08), KIT.dwoodM, ng, 0, 2.35, D - 0.06, false);
      for (const [x, w, hh, m] of [
        [-1.1, 0.1, 0.8, ironM],
        [-0.6, 0.34, 0.12, brassM],
        [-0.1, 0.08, 0.9, ironM],
        [0.5, 0.4, 0.4, brassM],
        [1.1, 0.12, 0.7, ironM]
      ])
        add(new T.BoxGeometry(w, hh, 0.05), m, ng, x, 2.35, D - 0.12, false);
      add(new T.CylinderGeometry(0.42, 0.42, 1.0, 12), copperM, ng, v ? 1.9 : -1.9, 0.7, 0.8, false);
      add(RB(0.5, 0.26, 0.3, 0.04, 1), ironM, ng, v ? -0.3 : 0.4, 1.19, 1.2, false);
      add(new T.TorusGeometry(0.22, 0.06, 6, 14).rotateX(Math.PI / 2), brassM, ng, v ? 0.8 : -0.8, 1.1, 1.3, false);
      const p = W3(ng, 0, 3.25, D - 0.02);
      kitLamp(TAG, p.x, p.y, p.z, -n.x, -n.z, { s: 1.1, wall: 3.6, reach: 0.7 });
      const f = W3(ng, 0, 0.24, 0.9);
      lightPools.push([f.x, f.y, f.z, 4.5, '#ffb45a']);
    }
    // all the new timbers are one instanced mesh of boxes (grain along the longest side)
    {
      const tm = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), beamM, TIM.length);
      TIM.forEach((m, k) => tm.setMatrixAt(k, m));
      tm.castShadow = true;
      tm.receiveShadow = true;
      S.add(tm);
    }
    // ---------- one beam of light falls in through the second arch of the open bay, slanting down across the road
    // towards the oncoming riders, with dust in it ----------
    {
      const bi = WIN0 + 31;
      const C = at(bi, -TWo, 0);
      const t = TG[idw(bi)];
      const nb = NL[idw(bi)];
      const d = v3(nb.x * 0.8 - t.x * 0.32, -0.5, nb.z * 0.8 - t.z * 0.32).normalize();
      const pos = [];
      const uv = [];
      const idx = [];
      const Y0 = 1.4;
      const Y1 = 7.0;
      const run = y => (y - 0.06) / -d.y;
      for (let k = 0; k < 5; k++) {
        const o = (k - 2) * 2.1;
        const A = v3(C.x + t.x * o, Y1, C.z + t.z * o);
        const B = v3(C.x + t.x * o, Y0, C.z + t.z * o);
        const q = pos.length / 3;
        for (const [p, u, w] of [
          [A, 1, 0],
          [B, 0, 0],
          [B.clone().addScaledVector(d, run(Y0)), 0, 1],
          [A.clone().addScaledVector(d, run(Y1)), 1, 1]
        ]) {
          pos.push(p.x, p.y, p.z);
          uv.push(0.2 + u * 0.6, 0.16 + w * 0.68);
        }
        idx.push(q, q + 1, q + 2, q, q + 2, q + 3);
      }
      const bg = new T.BufferGeometry();
      bg.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      bg.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      bg.setIndex(idx);
      const bm = new T.Mesh(
        bg,
        new T.MeshBasicMaterial({
          map: softT,
          color: '#ffd49a',
          transparent: true,
          opacity: 0.17,
          blending: T.AdditiveBlending,
          depthWrite: false,
          side: T.DoubleSide,
          fog: false
        })
      );
      bm.renderOrder = 3;
      bm.userData.keep = true;
      S.add(bm);
      {
        const f = at(bi - 4, -TWo + 6.6, 0.07);
        lightPools.push([f.x, f.y, f.z, 10, '#ffb45a']);
      }
      const dr = (() => {
        let s = 4177;
        return () => (s = (s * 16807) % 2147483647) / 2147483647;
      })();
      const dp = [];
      for (let k = 0; k < 90; k++) {
        const y = Y0 + dr() * (Y1 - Y0);
        const p = v3(C.x + t.x * (dr() - 0.5) * 9, y, C.z + t.z * (dr() - 0.5) * 9).addScaledVector(
          d,
          dr() * run(y) * 0.92
        );
        dp.push(p.x, p.y, p.z);
      }
      const dg = new T.BufferGeometry();
      dg.setAttribute('position', new T.Float32BufferAttribute(dp, 3));
      const dmat = new T.PointsMaterial({
        map: softT,
        color: '#ffe6bc',
        size: 0.2,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0.6,
        blending: T.AdditiveBlending,
        depthWrite: false,
        fog: false
      });
      dmat.onBeforeCompile = sh => {
        sh.uniforms.uT = WAVE;
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', '#include <common>\nuniform float uT;')
          .replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\ntransformed+=vec3(sin(uT*.31+position.z*3.1),.6*sin(uT*.23+position.x*2.3),cos(uT*.27+position.y*2.9))*.4;'
          );
      };
      dmat.customProgramCacheKey = () => 'dust18';
      const dust = new T.Points(dg, dmat);
      dust.renderOrder = 4;
      dust.userData.keep = true;
      S.add(dust);
      MECH.dust = dust;
    }
  }
  // v17: steam machines (Meshy, 2500 triangles) against the walls (v20.6: pushed back onto the walkway, they stuck out
  // over the kerb) and little brass mechanics with their tool carts beside them
  {
    const mc = [];
    const bm = [];
    for (const [di, s, kind] of [
      [20, -1, 0],
      [69, 1, 1],
      [74, 1, 0],
      [104, 1, 1],
      [134, 1, 0],
      [158, -1, 0],
      [170, 1, 1],
      [192, -1, 1]
    ]) {
      const i = a + di;
      const yw = yawAt(i);
      if (kind === 0) {
        const p = at(i, s * (TWo - 0.5), 0.2);
        mc.push([p.x, p.y, p.z, yw + (Math.PI / 2) * s, 1.4]);
        const q = at(i + 7, s * (TWo - 0.45), 0.2);
        bm.push([q.x, q.y, q.z, yw + (s > 0 ? -Math.PI / 2 : Math.PI / 2) + 0.5 * s, 1.3]);
      } else {
        const q = at(i, s * (TWo - 0.45), 0.2);
        bm.push([q.x, q.y, q.z, yw + (s > 0 ? -Math.PI / 2 : Math.PI / 2) - 0.4 * s, 1.45]);
      }
    }
    mapAdd('clockwork_machine_m', mc, null, 0.5);
    mapAdd('brass_mechanic_m', bm, null, 0.55);
  }
  // gate: two round towers with copper roofs, a stone arch with a raised portcullis and banners
  for (const [i, dir] of [
    [SEC.gate, 1],
    [b + 2, -1]
  ]) {
    const g = new T.Group();
    g.position.copy(at(i, 0));
    g.rotation.y = yawAt(i);
    S.add(g);
    add(archGeo(2 * TWo + 9, TH + 9.5, 2 * TWo - 0.2, 6.2, TH + 4.4, 7.2), stoneM, g, 0, 0, 0);
    for (const z of dir > 0 ? [3.75] : [-3.75, 3.75])
      // v16: deeper gate with a darker voussoir ring at the facefor(const s
      // of[1,-1]){add(RB(3.4,TH+9.5,5.2,.3,2),stoneM,g,s*(TWo+3.2),(TH+9.5)/2-.3,0);add(new
      // T.ConeGeometry(2.9,3.4,4),patM,g,s*(TWo+3.2),TH+10.8,0).rotation.y=Math.PI/4}
      add(archGeo(2 * TWo + 0.9, TH + 5.2, 2 * TWo - 0.2, 6.2, TH + 4.4, 0.7), stoneD, g, 0, 0, z);
    const port = new T.InstancedMesh(new T.BoxGeometry(0.22, 1.6, 0.22), ironM, Math.floor((2 * TWo) / 1.2));
    let k2 = 0;
    for (let x = -TWo + 0.6; x < TWo; x += 1.2) {
      dm.position.set(x, TH + 0.9, 1.4 * dir);
      dm.rotation.set(0, 0, 0);
      dm.updateMatrix();
      port.setMatrixAt(k2++, dm.matrix);
    }
    port.count = k2;
    g.add(port);
    const bulbs = glow('#ffcf6b', 3);
    if (dir < 0)
      for (let x = -TWo + 1; x <= TWo; x += 3.4)
        add(new T.SphereGeometry(0.28, 10, 8), bulbs, g, x, TH + 1.9, dir * 2.1, false);
    if (dir > 0) {
      // ---------- v18 werk: entrance of the castle workshop (reference 04)
      // The entrance takes over the architecture of the stadium gate: wedge stones with a crowned keystone, two round
      // towers with slate cones, burgundy crown banners and lanterns. Its own mark is the dark wooden sign with the
      // copper gear (it turns with the clockwork inside). The strong first timber frame stands right behind the stone
      // arch, see the frames below.
      {
        const TAG = 'werk';
        const O = at(i, 0);
        const tg = TG[idw(i)];
        const nl = NL[idw(i)];
        const Wp = (x, y, z) => v3(O.x + nl.x * x + tg.x * z, O.y + y, O.z + nl.z * x + tg.z * z);
        const yw = yawAt(i);
        const fx = -tg.x;
        const fz = -tg.z;
        const ya = Math.atan2(fx, fz);
        const A2 = TWo - 0.1;
        const b2 = TH + 4.4 - 6.2;
        const ZF = -3.6;
        const arc = u => {
          const th = Math.PI * u;
          const x = -A2 * Math.cos(th);
          const l = Math.hypot(b2 * Math.cos(th), A2 * Math.sin(th)) || 1;
          const nx = (-b2 * Math.cos(th)) / l;
          return {
            p: Wp(x, 6.2 + b2 * Math.sin(th), ZF),
            n: v3(nl.x * nx, (A2 * Math.sin(th)) / l, nl.z * nx),
            w: v3(fx, 0, fz)
          };
        };
        kitRing(arc, 25, { th: 1.5, gap: 0.05, d0: 0.6, d1: 0.5, key: { th: 2.5, d0: 0.95 }, sh: true });
        kitRing(arc, 25, { th: 1.46, r0: 0.02, d0: 0.45, d1: 0.3, gap: 0, mats: [KIT.jointM, KIT.jointM] });
        for (const sx of [-1, 1])
          for (let q = 0; q < 5; q++) {
            const wd = q % 2 ? 1.2 : 1.8;
            const p = Wp(sx * (A2 + wd / 2 - 0.04), -0.3 + q * 1.3, ZF - 0.28);
            kitBlock(p.x, p.y, p.z, wd, 1.24, 0.7, yw, q % 2 ? stoneM : stoneW);
          }
        for (let q = -6; q <= 6; q++) {
          const p = Wp(q * 2.45, TH + 9.5, ZF + 0.55);
          kitBlock(p.x, p.y, p.z, 1.3, 0.95, 0.9, yw, stoneM);
        } // merlons on the gate wall
        {
          const p = Wp(0, 13.45, ZF - 1.25);
          const c = add(crownGeo().scale(2.1, 2.1, 1.6), aGoldM, S, p.x, p.y, p.z, false);
          c.rotation.y = ya;
          kitLit(TAG, p.x + fx * 0.4, p.y, p.z + fz * 0.4, fx, 0, fz, 6, '#ffcf8a', 0.3);
        }
        for (const sx of [-1, 1]) {
          const r = 4.3;
          const c = Wp(sx * (TWo + 6.4), 0, -1.7);
          const dir = a => [Math.sin(a), Math.cos(a)];
          kitTower(c.x, c.z, -0.3, { r, h: 17.4, win: [ya + sx * 0.32, ya - sx * 0.85] });
          FREE.push([c.x, c.z, r + 1.5]);
          const [bx, bz] = dir(ya - sx * 0.2);
          KIT.bans.push([c.x + bx * (r + 0.32), 10.6, c.z + bz * (r + 0.32), ya - sx * 0.2, 1]);
          const [lx, lz] = dir(ya + sx * 0.98);
          kitLamp(TAG, c.x + lx * r, 5.7, c.z + lz * r, lx, lz, { s: 1.5, pool: [0.07, 10], wall: 5 });
          kitIvyTower(TAG, c.x, c.z, r * 1.02, ya - sx * 0.75, ya - sx * 2.2, -0.2, 10, 190);
          for (const [dx, dz, rr, n] of [
            [sx * (TWo + 12.4), -3.6, 1.4, 14],
            [sx * (TWo + 3.4), -7.2, 1.1, 10],
            [sx * (TWo + 10.2), -6.4, 1.0, 9]
          ]) {
            const p = Wp(dx, 0, dz);
            kitFlowers(TAG, p.x, -0.1, p.z, rr, n);
          }
          const lp = at(i - 8, sx * (W + KB - 1));
          lightPools.push([lp.x, EL[idw(i)] + 0.06, lp.z, 11, '#ffb45a']);
        }
        // the sign: dark boards in iron straps, gold letters; above it the copper gear
        {
          const sT = canvasTex(1024, 176, (q, w, h) => {
            q.fillStyle = '#3b291c';
            q.fillRect(0, 0, w, h);
            for (let y = 0; y < h; y += 44) {
              q.fillStyle = 'rgba(20,12,6,.55)';
              q.fillRect(0, y, w, 3);
              for (let k = 0; k < 26; k++) {
                q.strokeStyle = `rgba(${k % 2 ? 92 : 24},${k % 2 ? 62 : 14},${k % 2 ? 38 : 8},.22)`;
                q.lineWidth = 1.5;
                q.beginPath();
                const yy = y + 6 + ((k * 37) % 34);
                q.moveTo(0, yy);
                q.bezierCurveTo(w * 0.3, yy + 4, w * 0.6, yy - 4, w, yy + 2);
                q.stroke();
              }
            }
            q.strokeStyle = '#a8742e';
            q.lineWidth = 7;
            q.strokeRect(9, 9, w - 18, h - 18);
            let fs = 128;
            q.textAlign = 'center';
            q.textBaseline = 'middle';
            do {
              q.font = 'bold ' + fs + 'px ' + FONT;
              fs -= 4;
            } while (q.measureText('BURGWERKSTATT').width > w - 110 && fs > 40);
            q.fillStyle = 'rgba(12,7,3,.85)';
            q.fillText('BURGWERKSTATT', w / 2 + 4, h / 2 + 10);
            const gr = q.createLinearGradient(0, h * 0.2, 0, h * 0.85);
            gr.addColorStop(0, '#fff2bd');
            gr.addColorStop(0.5, '#f4c24f');
            gr.addColorStop(1, '#c98a24');
            q.fillStyle = gr;
            q.fillText('BURGWERKSTATT', w / 2, h / 2 + 5);
            q.strokeStyle = 'rgba(90,52,10,.9)';
            q.lineWidth = 2.5;
            q.strokeText('BURGWERKSTATT', w / 2, h / 2 + 5);
          });
          sT.wrapS = sT.wrapT = T.ClampToEdgeWrapping;
          const p = Wp(0, 16.3, ZF - 0.55);
          const g2 = new T.Group();
          g2.position.copy(p);
          g2.rotation.y = ya;
          S.add(g2);
          add(new T.BoxGeometry(22.2, 3.9, 0.5), KIT.dwoodM, g2, 0, 0, 0);
          add(
            new T.PlaneGeometry(21.5, 3.7),
            mat('#fff', { map: sT, emissive: '#ffffff', emissiveMap: sT, emissiveIntensity: 0.45, roughness: 0.7 }),
            g2,
            0,
            0,
            0.265,
            false
          );
          for (const x of [-11.25, -3.75, 3.75, 11.25])
            add(new T.BoxGeometry(0.34, 4.2, 0.64), ironM, g2, x, 0, 0, false);
          const gw = kitGear(2.2, 12, copperM);
          gw.position.copy(Wp(0, 19.3, ZF - 0.25));
          gw.rotation.y = ya;
          S.add(gw);
          MECH.more.push([gw, 0.35]);
          kitLit(TAG, p.x + fx * 0.5, 16.3, p.z + fz * 0.5, fx, 0, fz, 16, '#ffcf8a', 0.2);
        }
      }
    }
  }
}
// rider-sized track residents get their models in the game section (mechanical castle guards with a tool cart)
