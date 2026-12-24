// ---------- v18 mauer: left outer wall before the right-hand bend (reference 06)
// A long castle wall on the left behind the trees: strong buttresses that get slimmer towards the top, a wall walk with
// merlons, a recessed oak side gate with two lanterns and a crown banner, ivy at some pier feet, a round tower at each
// end. The real sun stands behind this wall, so its evening light is painted: the road side glows warm by itself
// (sunM), the buttress fronts a little more (sunHiM), and each buttress lays a dark slanted shadow on the wall behind
// it (flat patches, one mesh).
{
  const TAG = 'mauer';
  const I0 = 1003;
  const I1 = 1165;
  const OFF = 31;
  const H = 10.2;
  const TH2 = 2.6;
  const pt = (i, o, y) => {
    const k = idw(Math.round(i));
    const p = P[k];
    const n = NL[k];
    return v3(p.x + n.x * o, y, p.z + n.z * o);
  };
  const pos = [[], [], []];
  const ix = [[], [], []];
  let rows = 0;
  // wall: road side, walk on top, back (heights are absolute: the road climbs here, the wall stands on the lawn)
  for (let i = I0; i <= I1; i += 3) {
    const a = pt(i, OFF, -0.3);
    const b = pt(i, OFF, H);
    const c = pt(i, OFF + TH2, H);
    const d = pt(i, OFF + TH2, -0.3);
    pos[0].push(a.x, a.y, a.z, b.x, b.y, b.z);
    pos[1].push(b.x, b.y, b.z, c.x, c.y, c.z);
    pos[2].push(c.x, c.y, c.z, d.x, d.y, d.z);
    if (rows) {
      const q = rows * 2 - 2;
      for (const L of ix) L.push(q, q + 1, q + 2, q + 2, q + 1, q + 3);
    }
    rows++;
    FREE.push([a.x + (d.x - a.x) * 0.5, a.z + (d.z - a.z) * 0.5, 3.4]);
  }
  [KIT.sunM, stoneD, stoneD].forEach((m, k) => {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos[k], 3));
    g.setIndex(ix[k]);
    g.computeVertexNormals();
    const me = new T.Mesh(g, m);
    me.castShadow = false;
    me.receiveShadow = true;
    me.userData.keep = true;
    S.add(me);
  });
  // merlons along the road side of the walk, a low back parapet
  for (let i = I0 + 1; i < I1; i += 4) {
    const p = pt(i, OFF + 0.42, H);
    const yw = yawAt(i);
    kitBlock(p.x, p.y, p.z, 0.84, 1.15, 1.5, yw, KIT.sunM);
  }
  // buttresses and their painted shadows; the side gate sits between two of them
  const GATE = 1088;
  const shade = [];
  const quad = (a, b, c, d) => shade.push(a, b, c, a, c, d);
  for (let ib = I0 + 8, n = 0; ib < I1 - 4; ib += 14, n++) {
    const w = 1.5;
    const f = (di, o, y) => pt(ib + di, o, y);
    const top = H - 1.9;
    add(
      kitHexa([
        f(-w, OFF + 0.1, -0.3),
        f(w, OFF + 0.1, -0.3),
        f(w, OFF - 2.5, -0.3),
        f(-w, OFF - 2.5, -0.3),
        f(-w, OFF + 0.1, top),
        f(w, OFF + 0.1, top),
        f(w, OFF - 0.85, top),
        f(-w, OFF - 0.85, top)
      ]),
      n % 2 ? KIT.sunHiM : KIT.sunHi2M,
      S,
      0,
      0,
      0,
      false
    );
    add(
      kitHexa([
        f(-w - 0.12, OFF + 0.1, top),
        f(w + 0.12, OFF + 0.1, top),
        f(w + 0.12, OFF - 1.0, top),
        f(-w - 0.12, OFF - 1.0, top),
        f(-w - 0.12, OFF + 0.1, top + 0.75),
        f(w + 0.12, OFF + 0.1, top + 0.75),
        f(w + 0.12, OFF - 0.2, top + 0.75),
        f(-w - 0.12, OFF - 0.2, top + 0.75)
      ]),
      stoneW,
      S,
      0,
      0,
      0,
      false
    );
    {
      const p = f(0, OFF - 1.3, -0.3);
      kitBlock(p.x, p.y, p.z, 2.3, 0.9, 2.9, yawAt(ib), stoneD);
    }
    // shadow: on the far side of the pier (driving direction), long at the foot where the pier is deep, short at the
    // top
    quad(
      f(w, OFF - 0.04, -0.2),
      f(w + 6.2, OFF - 0.04, -0.2),
      f(w + 2.4, OFF - 0.04, top + 0.4),
      f(w, OFF - 0.04, top + 0.4)
    );
    quad(f(w + 0.02, OFF, -0.2), f(w + 0.02, OFF - 2.5, -0.2), f(w + 0.02, OFF - 0.85, top), f(w + 0.02, OFF, top));
    if (n % 3 === 1 && Math.abs(ib - GATE) > 10) {
      const p = f(-w - 0.3, OFF - 1.2, 0);
      const nn = NL[idw(ib)];
      kitIvyWall(TAG, p.x, p.z, -nn.x, -nn.z, -0.2, 3.4, 5.2, 120);
      kitIvyWall(TAG, f(-w - 1.6, OFF - 0.1, 0).x, f(-w - 1.6, OFF - 0.1, 0).z, -nn.x, -nn.z, -0.2, 3, 3.6, 70);
    }
  }
  // the side gate: a porch with a round-topped niche, the oak door deep inside it
  {
    const k = idw(GATE);
    const nn = NL[k];
    const tg = TG[k];
    const c = pt(GATE, OFF - 0.75, 0);
    const yw = Math.atan2(-nn.x, -nn.z);
    const g = new T.Group();
    g.position.set(c.x, -0.3, c.z);
    g.rotation.y = yw;
    S.add(g);
    add(archGeo(8.2, 8.4, 4.6, 3.3, 5.7, 1.9, 0), KIT.sunHiM, g, 0, 0, 0, false);
    add(new T.BoxGeometry(9, 0.7, 2.5), stoneW, g, 0, 8.6, -0.05, false);
    for (const x of [-3.6, -1.8, 0, 1.8, 3.6])
      add(new T.BoxGeometry(0.95, 0.8, 0.9), KIT.sunHiM, g, x, 9.35, 0.7, false);
    const dT = canvasTex(256, 320, (q, w, h) => {
      q.fillStyle = '#2c1c11';
      q.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 32) {
        const gr = q.createLinearGradient(x, 0, x + 32, 0);
        gr.addColorStop(0, '#1e120a');
        gr.addColorStop(0.12, '#4a2f1b');
        gr.addColorStop(0.5, '#573822');
        gr.addColorStop(0.9, '#40281a');
        gr.addColorStop(1, '#1e120a');
        q.fillStyle = gr;
        q.fillRect(x, 0, 32, h);
      }
      q.fillStyle = '#17181c';
      for (const y of [h * 0.2, h * 0.55, h * 0.86]) {
        q.fillRect(0, y - 9, w, 18);
        for (let x = 14; x < w; x += 32) {
          q.beginPath();
          q.arc(x, y, 4.5, 0, 7);
          q.fillStyle = '#5a5d66';
          q.fill();
          q.fillStyle = '#17181c';
        }
      }
      q.fillRect(w / 2 - 3, 0, 6, h);
      q.strokeStyle = '#8a8d96';
      q.lineWidth = 5;
      for (const x of [w / 2 - 26, w / 2 + 26]) {
        q.beginPath();
        q.arc(x, h * 0.6, 13, 0, 7);
        q.stroke();
      }
    });
    dT.wrapS = dT.wrapT = T.ClampToEdgeWrapping;
    add(
      new T.PlaneGeometry(4.8, 6),
      mat('#fff', { map: dT, roughness: 0.8, emissive: '#ffffff', emissiveMap: dT, emissiveIntensity: 0.22 }),
      g,
      0,
      3,
      -0.62,
      false
    );
    const out = v3(-nn.x, 0, -nn.z);
    for (const sx of [-1, 1]) {
      const p = c
        .clone()
        .addScaledVector(tg, sx * 3.25)
        .addScaledVector(out, 0.98);
      kitLamp(TAG, p.x, 3.9, p.z, out.x, out.z, { s: 1.35, pool: [-0.18, 8], wall: 4.4 });
    }
    {
      const p = c.clone().addScaledVector(out, 1.15);
      KIT.bans.push([p.x, 6.9, p.z, yw, 0.72]);
      kitLit(TAG, p.x, 3, p.z, out.x, 0, out.z, 7, '#ffb866', 0.35);
    }
    for (const sx of [-1, 1]) {
      const p = c
        .clone()
        .addScaledVector(tg, sx * 5.6)
        .addScaledVector(out, 1.4);
      kitFlowers(TAG, p.x, -0.2, p.z, 1.1, 10);
    }
  }
  // trees in front of the wall (the Meshy oaks and firs of the park): two frame the side gate, so it shows between the
  // trunks in passing
  KIT.treesL = [
    [1018, 25, 0.7, 0],
    [1040, 24.5, 0.78, 0],
    [1058, 25.5, 0.72, 1],
    [1101, 24, 0.74, 0],
    [1117, 24.5, 0.74, 0],
    [1138, 25, 0.78, 0],
    [1154, 24, 0.72, 1]
  ];
  for (let i = I0 - 6; i <= I1 + 6; i += 8) {
    const p = at(i, 24);
    FREE.push([p.x, p.z, 8]);
  } // the strip between road and wall belongs to these trees alone
  // round towers close the wall at both ends
  for (const i of [I0 - 2, I1 + 2]) {
    const p = pt(i, OFF + 1.3, 0);
    kitTower(p.x, p.z, -0.3, {
      r: 3.7,
      h: 13.2,
      roof: 7.4,
      win: [Math.atan2(-NL[idw(i)].x, -NL[idw(i)].z)],
      winY: [0.62],
      merl: 9,
      sh: false
    });
    FREE.push([p.x, p.z, 5.5]);
  }
  {
    const g = new T.BufferGeometry();
    g.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        shade.flatMap(p => [p.x, p.y, p.z]),
        3
      )
    );
    g.computeVertexNormals();
    const m = new T.Mesh(
      g,
      new T.MeshBasicMaterial({
        color: '#1c1528',
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
        side: T.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2
      })
    );
    m.renderOrder = 2;
    m.userData.keep = true;
    S.add(m);
  }
}
