// ---------- Kronenring: the fortress wall around the track, its raised second line and what stands along it ----------
{
  for (const s of [1, -1]) {
    const A = k => s * BOf(k);
    const B = k => s * (BOf(k) + 0.55);
    const sh = (f, d) => k => f(k) + s * d;
    const pr = [
      [A, 0],
      [A, 0.72],
      [sh(A, -0.06), 0.8],
      [sh(A, -0.06), 0.98],
      [sh(B, 0.06), 0.98],
      [sh(B, 0.06), 0.8],
      [B, 0.72],
      [B, 0]
    ];
    ribbon(s > 0 ? pr : pr.slice().reverse(), 5, stoneM.clone(), 2, 0, N, okR, true);
  }
  const nP = Math.ceil(N / 12) * 2;
  const pil = new T.InstancedMesh(new T.BoxGeometry(0.82, 1.42, 0.82), stoneM, nP);
  const cap = new T.InstancedMesh(new T.CylinderGeometry(0.2, 0.52, 0.3, 4), stoneD, nP);
  // lantern: a gold post with foot, cage and hood (one mesh); the glass glows
  const lanG = (() => {
    const gs = [
      new T.CylinderGeometry(0.07, 0.1, 1.3, 6, 1, true).translate(0, 0.65, 0),
      new T.CylinderGeometry(0.2, 0.27, 0.16, 6).translate(0, 0.08, 0),
      new T.CylinderGeometry(0.34, 0.12, 0.2, 6, 1, true).translate(0, 1.36, 0),
      new T.ConeGeometry(0.56, 0.46, 8).translate(0, 2.47, 0),
      new T.OctahedronGeometry(0.11).translate(0, 2.76, 0)
    ];
    for (let k = 0; k < 4; k++) {
      const an = (k / 4) * 6.283 + 0.785;
      gs.push(
        new T.CylinderGeometry(0.03, 0.03, 0.82, 3, 1, true).translate(Math.cos(an) * 0.33, 1.85, Math.sin(an) * 0.33)
      );
    }
    return mergeGeometries(
      gs.map(q => {
        const n = q.index ? q.toNonIndexed() : q;
        n.computeVertexNormals();
        return n;
      })
    );
  })();
  const lan = new T.InstancedMesh(lanG, aGoldM, nP);
  const glass = new T.InstancedMesh(
    new T.CylinderGeometry(0.33, 0.26, 0.78, 6, 1, true).translate(0, 1.85, 0),
    glow('#ffd9a0', 2.6),
    nP
  );
  const nB = Math.ceil(N / 36) * 2;
  const bp = new T.InstancedMesh(new T.CylinderGeometry(0.09, 0.11, 7.4, 8), aGoldM, nB);
  const arm = new T.InstancedMesh(new T.CylinderGeometry(0.05, 0.05, 1.9, 6), aGoldM, nB);
  const banM = t =>
    wavy(
      mat('#fff', {
        map: t,
        side: T.DoubleSide,
        roughness: 0.8,
        emissive: '#ffffff',
        emissiveMap: t,
        emissiveIntensity: 0.14
      })
    );
  const banG = new T.PlaneGeometry(1.9, 4.1, 1, 6);
  const ban = [new T.InstancedMesh(banG, banM(banNavyT), nB), new T.InstancedMesh(banG, banM(banBurgT), nB)];
  const bq = [0, 0];
  pil.castShadow = lan.castShadow = bp.castShadow = true;
  let k = 0;
  let l = 0;
  let q = 0;
  for (const s of [1, -1]) {
    for (let i = 0; i < N; i += 12) {
      const e = edgeAt(i, s);
      if (!e) continue;
      const [o, dy] = e;
      const yw = yawAt(i);
      const p = at(i, o, 0.7 + dy);
      const j = (i / 12) | 0;
      const E = dy > 0;
      dm.position.copy(p);
      dm.rotation.set(0, yw, 0);
      dm.updateMatrix();
      pil.setMatrixAt(k, dm.matrix);
      dm.position.y = p.y + 0.86;
      dm.rotation.set(0, yw + Math.PI / 4, 0);
      dm.updateMatrix();
      cap.setMatrixAt(k++, dm.matrix);
      if (j % 2 === 0) {
        dm.rotation.set(0, yw, 0);
        dm.position.y = p.y + 1;
        dm.updateMatrix();
        lan.setMatrixAt(l, dm.matrix);
        glass.setMatrixAt(l++, dm.matrix);
        GLOWP.push(p.x, p.y + 2.85, p.z);
        if (j % 4 === 0) {
          const lp = at(i, s * (W + KB + (E ? -0.8 : 1.5)));
          lightPools.push([lp.x, EL[idw(i)] + 0.06, lp.z, 9, '#ffb45a']);
        }
      } else if (j % 6 === (E ? 3 : 1) && q < nB && !(UBR(i) && !E)) {
        const yb = E ? 1.6 : 0;
        const po = E ? o : o + s * 1.93;
        const c = ((j / 6) | 0) % 2;
        dm.position.copy(at(i, po, 3.7 + yb));
        dm.rotation.set(0, yw, 0);
        dm.updateMatrix();
        bp.setMatrixAt(q, dm.matrix);
        dm.position.copy(at(i, po + (E ? s : -s) * 0.85, 7.05 + yb));
        dm.rotation.set(0, yw, Math.PI / 2);
        dm.updateMatrix();
        arm.setMatrixAt(q++, dm.matrix);
        dm.position.copy(at(i, po + (E ? s : -s) * 0.95, 4.95 + yb));
        dm.rotation.set(0, yw, 0);
        dm.updateMatrix();
        ban[c].setMatrixAt(bq[c]++, dm.matrix);
      }
    }
  }
  pil.count = cap.count = k;
  lan.count = glass.count = l;
  bp.count = arm.count = q;
  ban[0].count = bq[0];
  ban[1].count = bq[1];
  S.add(pil, cap, lan, glass, bp, arm, ban[0], ban[1]);
  // flower boxes between the pillars: stone troughs with pink and white blossoms (v24.9: none floating over the open
  // edge of the bell bridge)
  const PLANT = [[], [], [], [], [], []];
  const nF = Math.ceil(N / 24) * 2;
  const fbox = new T.InstancedMesh(new T.BoxGeometry(2.1, 0.36, 0.62), stoneD, nF);
  const flo = new T.InstancedMesh(
    new T.SphereGeometry(0.26, 5, 2),
    selfLit(mat('#fff', { roughness: 0.8 }), 0.22),
    nF * 7
  );
  const FC = ['#e8508f', '#f48ab4', '#fff0e4', '#d63a78', '#ff9ec4', '#f6c85a'];
  let f = 0;
  let g = 0;
  for (const s of [1, -1]) {
    for (let i = 6; i < N; i += 24) {
      const e = edgeAt(i, s);
      if (!e || !edgeAt(i - 6, s) || !edgeAt(i + 6, s) || openEdge(i - 6) || openEdge(i + 6)) continue;
      const yw = yawAt(i);
      const t = TG[idw(i)];
      const p = at(i, e[0], (e[1] > 0 ? 1.05 : 0.98) + 0.17);
      dm.position.copy(p);
      dm.rotation.set(0, yw + Math.PI / 2, 0);
      dm.scale.set(1, 1, 1);
      dm.updateMatrix();
      fbox.setMatrixAt(f++, dm.matrix);
      PLANT[((i / N) * 6) | 0].push([p.x, p.y - 0.2, p.z, yw + Math.PI / 2 + (f % 2 ? Math.PI : 0), 4.5, 2.7, 3.6]);
      for (let b = 0; b < 7; b++) {
        const u = (b - 3) * 0.29;
        const gr = b % 2 === 1;
        const sc = gr ? 1 : 0.85 + rnd() * 0.5;
        dm.position.set(p.x + t.x * u, p.y + (gr ? 0.2 : 0.3 + rnd() * 0.08), p.z + t.z * u);
        dm.rotation.set(rnd() * 3, rnd() * 3, 0);
        dm.scale.set(gr ? 1.5 * sc : sc, gr ? 0.8 : sc, gr ? 1.3 : sc);
        dm.updateMatrix();
        flo.setMatrixAt(g, dm.matrix);
        flo.setColorAt(g++, col.set(gr ? '#3f8f30' : FC[(g * 5 + f) % 6]));
      }
    }
  }
  fbox.count = f;
  flo.count = g;
  fbox.castShadow = true;
  S.add(fbox, flo);
  dm.scale.set(1, 1, 1);
  dm.rotation.set(0, 0, 0);
  // v17: Meshy planter (320 triangles) takes their place when it has streamed in
  mapAdd(
    'flower_planter_f',
    PLANT,
    () => {
      fbox.visible = flo.visible = false;
    },
    0.2
  );
  // v17: tall stone-footed lanterns (Meshy, 600 triangles) at the special places: start line, castle gate, final ramp
  {
    const gl = [];
    for (const i of [SEC.gate - 18, SEC.gate - 46, 2096, 2164, N - 34, N - 150, 34, 118])
      for (const s of [1, -1]) {
        if (ELV[idw(i)] || TUN[idw(i)]) continue;
        const p = at(i, s * (WALL + 1.5));
        gl.push([p.x, -0.05, p.z, yawAt(i) + (s > 0 ? Math.PI : 0), 2.7]);
        GLOWP.push(p.x, 3.72, p.z);
        lightPools.push([p.x, 0.07, p.z, 10, '#ffb45a']);
        (MAPM.free || (MAPM.free = [])).push([p.x, p.z, 2.5]);
      }
    mapAdd('grand_lantern_m', gl, null, 0.5);
  }
}
{
  const PW = W + KB + 0.7;
  const el = k => ELV[k] && !TUN[k] && !openEdge(k);
  const oe = k => openEdge(k) || openEdge(k + 1);
  ribbon(
    [
      [PW, 0],
      [PW, 1.05],
      [PW + 0.7, 1.05],
      [PW + 0.7, 0]
    ],
    6,
    stoneM,
    1,
    0,
    N,
    el,
    true
  );
  ribbon(
    [
      [-PW - 0.7, 0],
      [-PW - 0.7, 1.05],
      [-PW, 1.05],
      [-PW, 0]
    ],
    6,
    stoneM.clone(),
    1,
    0,
    N,
    el,
    true
  );
  // Phase 0: open edge in the middle of the bell bridge: only a low kerb with gold-capped posts, so a fall is possible
  // (and visible)
  ribbon(
    [
      [PW - 0.2, 0],
      [PW - 0.2, 0.28],
      [PW + 0.6, 0.28],
      [PW + 0.6, -0.6]
    ],
    6,
    stoneD,
    1,
    0,
    N,
    oe,
    true
  );
  ribbon(
    [
      [-PW - 0.6, -0.6],
      [-PW - 0.6, 0.28],
      [-PW + 0.2, 0.28],
      [-PW + 0.2, 0]
    ],
    6,
    stoneD,
    1,
    0,
    N,
    oe,
    true
  );
  {
    const pg = mergeGeometries([
      new T.BoxGeometry(0.55, 1.3, 0.55).translate(0, 0.65, 0),
      new T.SphereGeometry(0.34, 10, 6).translate(0, 1.45, 0)
    ]);
    const pm = new T.InstancedMesh(pg, mat('#d9b25a', { roughness: 0.35, metalness: 0.6 }), 80);
    const dq = new T.Object3D();
    let c = 0;
    for (const q of EDGE.obs) {
      if (!q.post || c >= 78) continue;
      const i = q.i;
      dq.position.copy(at(i, q.o));
      dq.rotation.set(0, yawAt(i), 0);
      dq.updateMatrix();
      pm.setMatrixAt(c++, dq.matrix);
    }
    pm.count = c;
    pm.castShadow = true;
    S.add(pm);
  }
  // retaining walls down to the courtyard; the girder over the straight stays open
  const wallOk = k => ELV[k] && !TUN[k] && !overStraight(k);
  const dn = -0.3;
  ribbon(
    [
      [PW + 0.7, 0],
      [PW + 0.7, dn, 1]
    ],
    6,
    stoneD,
    1,
    0,
    N,
    wallOk
  );
  ribbon(
    [
      [-PW - 0.7, dn, 1],
      [-PW - 0.7, 0]
    ],
    6,
    stoneD.clone(),
    1,
    0,
    N,
    wallOk
  );
  // the viaduct over the start straight: two stone faces with one wide round arch and the vault between them (the gate
  // in the view axis of the start)
  {
    const A = 22;
    const hS = 6;
    const hT = 12.1;
    const aY = x => (Math.abs(x) < A ? hS + (hT - hS) * Math.sqrt(1 - (x / A) ** 2) : -0.3);
    const o = PW + 0.7;
    const strip = (f, m, sh) => {
      const pos = [];
      const uv = [];
      const ix = [];
      let n = 0;
      for (let i = SEC.bridge0; i <= SEC.bridge1; i++) {
        if (!overStraight(i) && !overStraight(i - 1) && !overStraight(i + 1)) continue;
        const v = f(idw(i));
        pos.push(...v[0], ...v[1]);
        uv.push(v[2], v[3], v[2], v[4]);
        if (n) {
          const a = n * 2 - 2;
          ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
        }
        n++;
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      g.setIndex(ix);
      g.computeVertexNormals();
      const me = new T.Mesh(g, m);
      me.castShadow = sh;
      me.receiveShadow = true;
      S.add(me);
    };
    for (const s of [1, -1])
      strip(
        k => {
          const x = P[k].x + NL[k].x * s * o;
          const z = P[k].z + NL[k].z * s * o;
          const y = aY(x);
          return [[x, EL[k], z], [x, y, z], L[k] / 6, EL[k] / 6, y / 6];
        },
        stoneM,
        true
      );
    strip(
      k => {
        const x1 = P[k].x + NL[k].x * o;
        const x2 = P[k].x - NL[k].x * o;
        return [[x1, aY(x1), P[k].z + NL[k].z * o], [x2, aY(x2), P[k].z - NL[k].z * o], L[k] / 6, 0, 5.2];
      },
      stoneD,
      false
    );
    // ---------- v18 gate: stadium gate (reference 01 and 09)
    // The viaduct becomes a castle gate between the stands: a ring of wedge stones around the arch on both faces, a
    // keystone with the crown crest, ribs that carry the stone courses through the vault, a round tower on each side
    // (outside the parapet, the deck stays as wide as it was), lanterns that light piers and vault, garlands, flower
    // boxes and ivy where tower, wall and stand meet.
    {
      const TAG = 'gate';
      const b = hT - hS;
      const face = oo => {
        const pts = [];
        for (let i = SEC.bridge0 - 10; i <= SEC.bridge1 + 10; i++) {
          const k = idw(i);
          pts.push([P[k].x + NL[k].x * oo, P[k].z + NL[k].z * oo, NL[k].x, NL[k].z]);
        }
        pts.sort((p, q) => p[0] - q[0]);
        return x => {
          let j = 1;
          while (j < pts.length - 1 && pts[j][0] < x) j++;
          const p = pts[j - 1];
          const q = pts[j];
          const u = Math.max(0, Math.min(1, (x - p[0]) / (q[0] - p[0] || 1)));
          return { z: p[1] + (q[1] - p[1]) * u, nx: p[2] + (q[2] - p[2]) * u, nz: p[3] + (q[3] - p[3]) * u };
        };
      };
      const fS = face(o);
      const fN = face(-o);
      const arc = (f, sg) => u => {
        const th = Math.PI * u;
        const x = -A * Math.cos(th);
        const q = f(x);
        const l = Math.hypot(b * Math.cos(th), A * Math.sin(th)) || 1;
        return {
          p: v3(x, hS + b * Math.sin(th), q.z),
          n: v3((-b * Math.cos(th)) / l, (A * Math.sin(th)) / l, 0),
          w: v3(q.nx * sg, 0, q.nz * sg)
        };
      };
      // wedge stones on both faces; the keystone of the south face is bigger and carries the crest
      kitRing(arc(fS, 1), 27, { th: 1.6, gap: 0.05, key: { th: 2.6, d0: 0.8 }, sh: true });
      kitRing(arc(fN, -1), 27, { th: 1.6, gap: 0.05 });
      for (const [f, sg] of [
        [fS, 1],
        [fN, -1]
      ])
        // dark joints between the stones
        kitRing(arc(f, sg), 27, { th: 1.56, r0: 0.02, d0: 0.2, d1: 0.3, gap: 0, mats: [KIT.jointM, KIT.jointM] });
      // corner blocks down the legs of the arch, alternately long and short
      for (const [f, sg] of [
        [fS, 1],
        [fN, -1]
      ])
        for (const sx of [-1, 1])
          for (let q = 0; q < 5; q++) {
            const wd = q % 2 ? 1.25 : 1.9;
            const x = sx * (A + wd / 2 - 0.04);
            const p = f(x);
            kitBlock(
              x + p.nx * sg * 0.02,
              -0.3 + q * 1.26,
              p.z + p.nz * sg * 0.02,
              wd,
              1.2,
              0.74,
              Math.atan2(p.nx, p.nz),
              q % 2 ? stoneM : stoneW
            );
          }
      // ribs through the vault, each on two flat pilasters: the stone courses and the depth of the gate stay readable
      // while driving through
      for (const oo of [10.4, 5.2, 0, -5.2, -10.4]) {
        const f = face(oo);
        kitRing(arc(f, 1), 17, { r0: -0.52, th: 0.62, d0: 0.42, d1: 0.42, gap: 0.02 });
        for (const sx of [-1, 1]) {
          const p = f(sx * (A - 0.26));
          kitBlock(sx * (A - 0.26), -0.3, p.z, 0.52, hS + 0.34, 0.84, Math.atan2(p.nx, p.nz), stoneM);
          kitBlock(sx * (A - 0.3), -0.3, p.z, 0.62, 0.7, 1.0, Math.atan2(p.nx, p.nz), stoneD);
        }
      }
      // the crest on the keystone: burgundy shield with a gold rim and the crown as a solid
      {
        const q = fS(0);
        const sh = new T.Shape();
        sh.moveTo(-1.15, 1.2);
        sh.lineTo(1.15, 1.2);
        sh.lineTo(1.15, -0.1);
        sh.quadraticCurveTo(1.1, -0.95, 0, -1.45);
        sh.quadraticCurveTo(-1.1, -0.95, -1.15, -0.1);
        sh.closePath();
        const g = new T.Group();
        g.position.set(q.nx * 0.9, hT + 2.0, q.z + q.nz * 0.9);
        g.rotation.y = Math.atan2(q.nx, q.nz);
        g.scale.setScalar(1.6);
        S.add(g);
        add(
          new T.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: false }).scale(1.16, 1.14, 1),
          aGoldM,
          g,
          0,
          0,
          0,
          false
        );
        add(new T.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: false }), KIT.clothM, g, 0, 0, 0.06, false);
        add(crownGeo().scale(1.75, 1.75, 1.4), aGoldM, g, 0, 0.05, 0.42, false);
        kitLit(TAG, q.nx * 1.5, hT + 2.0, q.z + q.nz * 1.5, q.nx, 0, q.nz, 9, '#ffcf8a', 0.3);
      }
      // towers; the two facing the start grid carry lit windows, lanterns and ivy
      for (const [f, sg] of [
        [fS, 1],
        [fN, -1]
      ]) {
        for (const sx of [-1, 1]) {
          const r = 4.4;
          const xf = sx * 28.7;
          const q = f(xf);
          const nx = q.nx * sg;
          const nz = q.nz * sg;
          const cx = xf + nx * (r - 0.25);
          const cz = q.z + nz * (r - 0.25);
          const ya = Math.atan2(nx, nz);
          kitTower(cx, cz, -0.3, { r, h: 18.9, win: sg > 0 ? [ya - sx * 0.5, ya + sx * 0.75] : [ya] });
          (MAPM.free || (MAPM.free = [])).push([cx, cz, r + 1]);
          if (sg > 0) {
            const la = ya - sx * 0.95;
            const lx = Math.sin(la);
            const lz = Math.cos(la);
            kitLamp(TAG, cx + lx * r, 5.6, cz + lz * r, lx, lz, { s: 1.5, pool: [0.07, 9], wall: 5 });
            kitIvyTower(TAG, cx, cz, r * 1.02, ya + sx * 0.5, ya + sx * 2.1, -0.2, 11, 230);
            kitIvyWall(TAG, xf + sx * 5.4 + nx * 0.1, q.z + nz * 0.1, nx, nz, -0.2, 6.5, 7.5, 150);
            for (const [dx, dz, rr, n] of [
              [sx * 5.6, -1.2, 1.5, 16],
              [sx * 7.6, -2.6, 1.1, 10],
              [sx * 2.2, -5.6, 1.2, 12],
              [-sx * 2.6, -4.6, 0.95, 9]
            ])
              kitFlowers(TAG, cx + dx, -0.1, cz + dz * sg, rr, n);
          }
        }
      }
      // lanterns: beside the arch on both faces and in pairs along the vault (their light lies on the legs and on the
      // underside of the arch)
      for (const [f, sg] of [
        [fS, 1],
        [fN, -1]
      ])
        for (const sx of [-1, 1]) {
          const p = f(sx * (A + 3.2));
          kitLamp(TAG, sx * (A + 3.2) + p.nx * sg * 0.4, 5.4, p.z + p.nz * sg * 0.4, p.nx * sg, p.nz * sg, {
            s: 1.4,
            pool: [0.07, 8],
            wall: 4.6
          });
        }
      for (const oo of [7.8, 2.6, -2.6, -7.8]) {
        for (const sx of [-1, 1]) {
          const p = face(oo)(sx * A);
          kitLamp(TAG, sx * (A - 0.02), 4.7, p.z, -sx, 0, { s: 1.35, pool: [0.07, 10], wall: 5.2 });
          kitLit(TAG, sx * (A - 3.4), aY(sx * (A - 3.4)) - 0.56, p.z, sx * 0.75, -1, 0, 9.5, '#ffb866', 0.5);
        }
      }
      // garlands under the parapet (v24.9: hung from under the deck edge, so a fall over the open edge does not pass
      // through them), flower boxes on corbels
      {
        const drape = (x0, x1, sag) => {
          const pos = [];
          const pg = [];
          const ix = [];
          const n = 14;
          for (let k = 0; k <= n; k++) {
            const u = k / n;
            const x = x0 + (x1 - x0) * u;
            const q = fS(x);
            const y = EL[SEC.bellI] - 0.12 - sag * 4 * u * (1 - u);
            const h = 0.5 + 0.5 * Math.sin(Math.PI * u);
            const X = x + q.nx * 0.3;
            const Z = q.z + q.nz * 0.3;
            pos.push(X, y, Z, X, y - h, Z);
            pg.push(X + q.nx * 0.02, y - h + 0.1, Z + q.nz * 0.02, X + q.nx * 0.02, y - h - 0.07, Z + q.nz * 0.02);
            if (k < n) {
              const a = k * 2;
              ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
            }
          }
          for (const [pp, m] of [
            [pos, KIT.clothM],
            [pg, KIT.trimM]
          ]) {
            const g = new T.BufferGeometry();
            g.setAttribute('position', new T.Float32BufferAttribute(pp, 3));
            g.setIndex(ix);
            g.computeVertexNormals();
            add(g, m, S, 0, 0, 0, false);
          }
          for (const x of [x0, x1]) {
            const q = fS(x);
            add(
              new T.SphereGeometry(0.3, 8, 6),
              aGoldM,
              S,
              x + q.nx * 0.34,
              EL[SEC.bellI] - 0.12,
              q.z + q.nz * 0.34,
              false
            );
          }
        };
        for (const sx of [-1, 1]) {
          drape(sx * 2.3, sx * 12.6, 1.5);
          drape(sx * 12.6, sx * 23.4, 1.5);
        }
        for (const x of [-17.6, -7.4, 7.4, 17.6]) {
          const q = fS(x);
          const X = x + q.nx * 0.55;
          const Z = q.z + q.nz * 0.55;
          const yb = EL[SEC.bellI] - 1.55;
          kitBlock(X, yb, Z, 2.7, 0.5, 0.9, Math.atan2(q.nx, q.nz), stoneD);
          kitBlock(x + q.nx * 0.3, yb - 0.5, q.z + q.nz * 0.3, 0.5, 0.5, 0.6, Math.atan2(q.nx, q.nz), stoneW);
          for (const d of [-0.8, 0, 0.8])
            kitFlowers(
              TAG,
              X - q.nz * d,
              yb + 0.42,
              Z + q.nx * d,
              0.5,
              6,
              ['#e8508f', '#f48ab4', '#fff0e4', '#f6c531'],
              0.42
            );
        }
      }
    }
  }
  const mer = new T.InstancedMesh(new T.BoxGeometry(0.8, 0.75, 1.3), stoneM, 1400);
  mer.castShadow = true;
  let k = 0;
  for (let i = 0; i < N && k < 1398; i += 4)
    if (el(i) && i % 24 >= 16)
      for (const s of [1, -1]) {
        const p = at(i, s * (PW + 0.35), 1.42);
        dm.position.copy(p);
        dm.rotation.set(0, yawAt(i), 0);
        dm.updateMatrix();
        mer.setMatrixAt(k++, dm.matrix);
      }
  mer.count = k;
  S.add(mer);
  // bridge piers beside the straight
  for (const i of [SEC.bridge0 - 2, SEC.bridge1 + 2]) {
    for (const s of [1, -1]) {
      const p = at(i, s * (PW - 2));
      const pr = add(RB(5, EL[idw(i)] + 0.4, 5, 0.4, 2), stoneD, S, p.x, (EL[idw(i)] - 0.2) / 2, p.z);
      pr.rotation.y = yawAt(i);
      // v16 bridge bearings: an iron cap wider than the pier with two brass rollers under the deck
      const bg = new T.Group();
      bg.position.set(p.x, EL[idw(i)] - 0.55, p.z);
      bg.rotation.y = yawAt(i);
      S.add(bg);
      add(new T.BoxGeometry(5.8, 0.36, 5.8), ironM, bg, 0, 0, 0);
      for (const x of [-1.4, 1.4])
        add(
          new T.CylinderGeometry(0.32, 0.32, 5.4, 12),
          mat('#d9a441', { metalness: 0.85, roughness: 0.3 }),
          bg,
          x,
          0.36,
          0
        ).rotation.x = Math.PI / 2;
    }
  }
}

// the raised second line on the rampart: deck, side face, kicker with chevrons, moat in the gap
{
  const segs = [
    [0, DK.c],
    [DK.d, DK.tot]
  ];
  const top = [];
  const side = [];
  const suv = [];
  const ix = [];
  const ixs = [];
  for (const [d0, d1] of segs) {
    const b = top.length / 3;
    const bs = side.length / 3;
    let rows = 0;
    for (let d = d0; d <= d1; d++) {
      const i = idw(DK.i0 + d);
      const h = deckH(i, (DK.o0 + DK.o1) / 2);
      for (const o of [DK.o0, DK.o1]) {
        const p = at(i, o, h + 0.05);
        top.push(p.x, p.y, p.z);
      }
      const a = at(i, DK.o0, 0);
      const c = at(i, DK.o0, h + 0.05);
      side.push(a.x, a.y, a.z, c.x, c.y, c.z);
      suv.push(d * 0.1, 0, d * 0.1, (h + 0.05) / 6);
      rows++;
    }
    for (let q = 0; q < rows - 1; q++) {
      const a = b + q * 2;
      ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      const s2 = bs + q * 2;
      ixs.push(s2, s2 + 2, s2 + 1, s2 + 1, s2 + 2, s2 + 3);
    }
  }
  const tg = new T.BufferGeometry();
  tg.setAttribute('position', new T.Float32BufferAttribute(top, 3));
  tg.setIndex(ix);
  tg.computeVertexNormals();
  const dm2 = mat('#5e5a56', { roughness: 0.85 });
  const tm = new T.Mesh(tg, dm2);
  tm.material.side = T.DoubleSide;
  tm.receiveShadow = true;
  tm.castShadow = true;
  S.add(tm);
  const sg = new T.BufferGeometry();
  sg.setAttribute('position', new T.Float32BufferAttribute(side, 3));
  sg.setAttribute('uv', new T.Float32BufferAttribute(suv, 2));
  sg.setIndex(ixs);
  sg.computeVertexNormals();
  const smh = new T.Mesh(sg, stoneD.clone());
  smh.material.side = T.DoubleSide;
  smh.castShadow = true;
  smh.receiveShadow = true;
  S.add(smh);
  // gap faces + lit edges + moat
  for (const d of [DK.c, DK.d]) {
    const i = idw(DK.i0 + d);
    const h = d === DK.c ? DK.h + DK.kh : DK.h;
    const a = at(i, DK.o0, -DK.pit);
    const b2 = at(i, DK.o1, -DK.pit);
    const c = at(i, DK.o0, h);
    const e = at(i, DK.o1, h);
    const fg = new T.BufferGeometry();
    fg.setAttribute(
      'position',
      new T.Float32BufferAttribute([a.x, a.y, a.z, b2.x, b2.y, b2.z, c.x, c.y, c.z, e.x, e.y, e.z], 3)
    );
    fg.setIndex([0, 1, 2, 2, 1, 3]);
    fg.computeVertexNormals();
    const fm = new T.Mesh(fg, stoneD);
    fm.material.side = T.DoubleSide;
    S.add(fm);
    const lip = add(new T.BoxGeometry(DK.o1 - DK.o0, 0.14, 0.3), glow('#ffe7a0', 1.5), S, 0, 0, 0, false);
    lip.position.copy(at(i, (DK.o0 + DK.o1) / 2, h + 0.08));
    lip.rotation.y = yawAt(i);
  }
  {
    const w0 = at(DK.i0 + DK.c, 0);
    const w1 = at(DK.i0 + DK.d, 0);
    const mid = at(DK.i0 + (DK.c + DK.d) / 2, (DK.o0 + DK.o1) / 2, -DK.pit + 0.6);
    const len = w0.distanceTo(w1);
    const wm = add(new T.PlaneGeometry(DK.o1 - DK.o0, len + 0.4), null, S, mid.x, mid.y, mid.z, false);
    wm.rotation.set(-Math.PI / 2, yawAt(DK.i0 + (DK.c + DK.d) / 2), 0, 'YXZ');
    wm.userData.water = true;
    SEC.moat = wm;
  }
  // kicker chevrons
  const kT = canvasTex(128, 128, g => {
    g.fillStyle = '#8e1f36';
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#f6ecd6';
    for (let y = -40; y < 170; y += 46) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(64, y - 30);
      g.lineTo(128, y);
      g.lineTo(128, y + 16);
      g.lineTo(64, y - 14);
      g.lineTo(0, y + 16);
      g.fill();
    }
  });
  const kp = [];
  const ki = [];
  for (let d = DK.b; d <= DK.c; d++) {
    const i = idw(DK.i0 + d);
    const h = deckH(i, (DK.o0 + DK.o1) / 2) + 0.07;
    for (const o of [DK.o0 + 0.2, DK.o1 - 0.2]) {
      const p = at(i, o, h);
      kp.push(p.x, p.y, p.z);
    }
  }
  const kuv = [];
  for (let q = 0; q <= DK.c - DK.b; q++) kuv.push(0, q / (DK.c - DK.b), 3, q / (DK.c - DK.b));
  for (let q = 0; q < DK.c - DK.b; q++) {
    const a = q * 2;
    ki.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  const kg = new T.BufferGeometry();
  kg.setAttribute('position', new T.Float32BufferAttribute(kp, 3));
  kg.setAttribute('uv', new T.Float32BufferAttribute(kuv, 2));
  kg.setIndex(ki);
  kg.computeVertexNormals();
  S.add(new T.Mesh(kg, mat('#fff', { map: kT, roughness: 0.5, side: T.DoubleSide })));
  // a banner over the upper line so its entrance reads from the approach
  const bT = canvasTex(512, 128, (g, w, h) => {
    g.fillStyle = '#1b2a4a';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffd23a';
    g.font = 'bold 76px ' + FONT;
    g.textAlign = 'center';
    g.fillText('OBERE LINIE', w / 2, 92);
  });
  const bp = at(DK.i0 - 6, (DK.o0 + DK.o1) / 2, 6.2);
  const bn = add(
    new T.PlaneGeometry(9, 2.2),
    mat('#fff', { map: bT, emissive: '#ffffff', emissiveMap: bT, emissiveIntensity: 0.35, side: T.DoubleSide }),
    S,
    bp.x,
    bp.y,
    bp.z,
    false
  );
  bn.rotation.y = yawAt(DK.i0 - 6) + Math.PI;
  for (const o of [DK.o0 + 0.3, DK.o1 - 0.3]) {
    const p = at(DK.i0 - 6, o);
    add(new T.CylinderGeometry(0.14, 0.14, 7.3, 8), ironM, S, p.x, p.y + 3.6, p.z);
  }
}

// coarse lookup: distance from a point to the track centre line (ignores height)
const TGRID = new Map();
const TG_S = 20;
for (let i = 0; i < N; i += 2) {
  const k = Math.floor(P[i].x / TG_S) + ',' + Math.floor(P[i].z / TG_S);
  if (!TGRID.has(k)) TGRID.set(k, []);
  TGRID.get(k).push(i);
}
const marg = i =>
  WL[i] + (EL[i] > 1.5 || ELV[i] || idw(i - SEC.deck.i0 + 25) < SEC.deck.tot + 45 ? (EL[i] > 4 ? 20 : 10) : 0);
const FREE = [...(MAPM.free || [])];
const freeOk = (x, z, r) => {
  const cx = Math.floor(x / TG_S);
  const cz = Math.floor(z / TG_S);
  const rc = Math.ceil((r + 30) / TG_S);
  for (let a = -rc; a <= rc; a++)
    for (let b = -rc; b <= rc; b++) {
      const l = TGRID.get(cx + a + ',' + (cz + b));
      if (!l) continue;
      for (const i of l) {
        const m = marg(i) + r;
        if ((P[i].x - x) ** 2 + (P[i].z - z) ** 2 < m * m) return false;
      }
    }
  for (const f of FREE) if (Math.hypot(x - f[0], z - f[1]) < f[2] + r) return false;
  return true;
};

// stadium: stepped stands with a copper roof, crowd, ad boards, pit wall and garages, floodlight masts
const STANDS = [];
const KEEPFLAG = [];
const rnd4 = (() => {
  let s = 4711;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
})();
