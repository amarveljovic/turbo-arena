// ---------- Kronenring: ramps with burgundy chevrons, side flags and a lit lip ----------

// final ramp: striped wedge with a lit lip (own design: yellow/blue chevrons)
{
  const rT = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#8e1f36';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#f6ecd6';
    for (let y = -h; y < h * 2; y += 64) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w / 2, y - 50);
      g.lineTo(w, y);
      g.lineTo(w, y + 26);
      g.lineTo(w / 2, y - 24);
      g.lineTo(0, y + 26);
      g.closePath();
      g.fill();
    }
  });
  const rm = mat('#fff', { map: rT, roughness: 0.55, envMapIntensity: 0.4 });
  const sideM = mat('#5a1424', { roughness: 0.6 });
  const edgeM = glow('#fff3b0', 1.6);
  for (const r of SEC.ramps) {
    const pos = [];
    const uv = [];
    const ix = [];
    let row = 0;
    for (let d = 0; d <= r.len; d++) {
      const i = idw(r.i0 + d);
      const h = (r.h * d) / r.len;
      for (const o of [r.o0, r.o1]) {
        const p = at(i, o, h + 0.05);
        pos.push(p.x, p.y, p.z);
        uv.push(o === r.o0 ? 0 : Math.max(1, (r.o1 - r.o0) / 4), (d / r.len) * 1.5);
      }
      row++;
    }
    for (let q = 0; q < row - 1; q++) {
      const a = q * 2;
      ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(ix);
    g.computeVertexNormals();
    const me = new T.Mesh(g, rm);
    me.material.side = T.DoubleSide;
    me.receiveShadow = true;
    me.castShadow = true;
    S.add(me);
    const e = idw(r.i0 + r.len);
    const pa = at(e, r.o0, 0);
    const pb = at(e, r.o1, 0);
    const ta = at(e, r.o0, r.h + 0.05);
    const tb = at(e, r.o1, r.h + 0.05);
    const fg = new T.BufferGeometry();
    fg.setAttribute(
      'position',
      new T.Float32BufferAttribute([pa.x, pa.y, pa.z, pb.x, pb.y, pb.z, ta.x, ta.y, ta.z, tb.x, tb.y, tb.z], 3)
    );
    fg.setIndex([0, 1, 2, 2, 1, 3]);
    fg.computeVertexNormals();
    const fm = new T.Mesh(fg, sideM);
    fm.material.side = T.DoubleSide;
    S.add(fm);
    for (const o of [r.o0, r.o1]) {
      const sp = [];
      for (let d = 0; d <= r.len; d++) {
        const i = idw(r.i0 + d);
        const h = (r.h * d) / r.len;
        const p0 = at(i, o, 0);
        const p1 = at(i, o, h + 0.05);
        sp.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z);
      }
      const si = [];
      for (let q = 0; q < r.len; q++) {
        const a = q * 2;
        si.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
      const sg = new T.BufferGeometry();
      sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
      sg.setIndex(si);
      sg.computeVertexNormals();
      const smm = new T.Mesh(sg, sideM);
      smm.material.side = T.DoubleSide;
      S.add(smm);
    }
    const lip = add(new T.BoxGeometry(r.o1 - r.o0 + 0.1, 0.22, 0.42), edgeM, S, 0, 0, 0, false);
    lip.position.copy(at(e, (r.o0 + r.o1) / 2, r.h + 0.06));
    lip.rotation.y = yawAt(e);
    // Phase 0 (grid 11): clean joint to the asphalt (dark rubber sill with a yellow edge) and a striped take-off edge
    // under the glowing lip
    {
      const sT = canvasTex(128, 16, (q, w, hh) => {
        for (let x = 0; x < w; x += 16) {
          q.fillStyle = (x / 16) % 2 ? '#1b2a4a' : '#ffd23a';
          q.fillRect(x, 0, 16, hh);
        }
      });
      sT.wrapS = T.RepeatWrapping;
      sT.repeat.set(Math.round((r.o1 - r.o0) / 1.2), 1);
      const sill = add(
        new T.BoxGeometry(r.o1 - r.o0 + 0.2, 0.06, 0.9),
        mat('#2a2a30', { roughness: 0.9 }),
        S,
        0,
        0,
        0,
        false
      );
      sill.position.copy(at(r.i0, (r.o0 + r.o1) / 2, 0.04));
      sill.rotation.y = yawAt(r.i0);
      const se = add(
        new T.PlaneGeometry(r.o1 - r.o0 + 0.2, 0.22),
        mat('#fff', { map: sT, roughness: 0.6 }),
        S,
        0,
        0,
        0,
        false
      );
      se.position.copy(at(r.i0 - 1, (r.o0 + r.o1) / 2, 0.075));
      se.rotation.set(-Math.PI / 2, 0, 0);
      se.rotation.y = 0;
      se.quaternion.setFromEuler(new T.Euler(-Math.PI / 2, 0, -yawAt(r.i0) + Math.PI, 'YXZ'));
      const fT = sT.clone();
      fT.needsUpdate = true;
      const face = add(
        new T.PlaneGeometry(r.o1 - r.o0, r.h * 0.9),
        mat('#fff', { map: fT, roughness: 0.6, side: T.DoubleSide }),
        S,
        0,
        0,
        0,
        false
      );
      face.position.copy(at(e + 0.4, (r.o0 + r.o1) / 2, r.h * 0.47));
      face.rotation.y = yawAt(e);
    }
    for (const o of [r.o0 - 0.6, r.o1 + 0.6]) {
      const fp = at(e, o, 0);
      add(new T.CylinderGeometry(0.06, 0.06, 3.2, 6), mat('#eeeeee'), S, fp.x, fp.y + 1.6, fp.z);
      const fl = add(
        new T.PlaneGeometry(1.1, 0.7),
        mat('#ffd23a', { side: T.DoubleSide, emissive: '#ffb000', emissiveIntensity: 0.35 }),
        S,
        fp.x,
        fp.y + 2.85,
        fp.z,
        false
      );
      fl.rotation.y = yawAt(e) + Math.PI / 2;
    }
  }
}
