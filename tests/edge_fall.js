// node tests/edge_fall.js [schritt=3]   Offene Kante der Glockenbrücke (Kronenring): Pfosten, Bordstein, Glockentürme.
// Der Spieler fährt an jedem <schritt>. Punkt in die Kante (beide Seiten, flach bis steil, langsam bis Turbo, mit und ohne Drift) und wird
// durch Sturz, Bergung und Absetzen verfolgt. In jedem Bild laufen Nase, Mitte und Heck in drei Höhen ein Stück weiter. Jedes Stück, das eine
// gezeichnete Wand um mehr als 6 cm kreuzt, zählt als Durchrutschen. Nicht gezählt werden die drei Bilder nach einem Aufprall (die Karosserie
// dreht sich weich mit), Bug und Heck, während ihn ein Treffer der Glocke herumwirbelt, und die Stoffbanner. Fester Zufall, also jedes Mal
// dieselben Fahrten. Die übrigen Wände prüft track_walls.js.
// Soll: "KANTE DICHT", dazu Stürze zwischen den Pfosten und Karts, die an Pfosten hängen bleiben.
const STP = +(process.argv[2] || 3);
(async () => {
  const { p, close } = await require('./lib/spiel').open();
  await p.waitForTimeout(3000); // nachgeladene Streckenteile
  const res = await p.evaluate(STP => {
    const G = window.__G,
      T = G.THREE,
      N = G.N,
      idw = G.idw,
      st = G.st,
      SEC = G.SEC,
      dt = 1 / 60;
    window.__seed(7);
    G.reset();
    G.RACE.wait = false;
    G.RACE.go = true;
    G.RACE.cd = 0;
    G.racers.forEach(r => {
      if (!r.me) {
        r.go = false;
        r.spd = 0;
        r.x = 1e4;
        r.z = 1e4;
      }
    });
    // drawn wall faces near the bridge, in a grid
    const cs = 3,
      grid = new Map(),
      A = new T.Vector3(),
      B = new T.Vector3(),
      C = new T.Vector3(),
      e1 = new T.Vector3(),
      e2 = new T.Vector3(),
      nn = new T.Vector3(),
      M = new T.Matrix4(),
      IM = new T.Matrix4();
    let x0 = 1e9,
      x1 = -1e9,
      z0 = 1e9,
      z1 = -1e9;
    for (let i = SEC.bridge0; i <= SEC.bridge1; i++) {
      x0 = Math.min(x0, G.P[i].x);
      x1 = Math.max(x1, G.P[i].x);
      z0 = Math.min(z0, G.P[i].z);
      z1 = Math.max(z1, G.P[i].z);
    }
    x0 -= 30;
    x1 += 30;
    z0 -= 30;
    z1 += 30;
    const skip = new Set();
    for (const r of G.racers) {
      if (r.mesh) r.mesh.traverse(o => skip.add(o));
      if (r.model) for (const v of Object.values(r.model)) if (v && v.traverse) v.traverse(o => skip.add(o));
    }
    if (G.GUARD) for (const q of G.GUARD.list) q.g.traverse(o => skip.add(o));
    let tris = 0,
      CUR = null;
    G.S.updateMatrixWorld(true);
    G.S.traverse(o => {
      if (!o.isMesh || skip.has(o) || !o.visible || o.isSkinnedMesh || o.userData.water) return;
      const m = o.material;
      if (!Array.isArray(m) && m && ((m.transparent && m.opacity < 0.5) || (m.depthWrite === false && m.transparent)))
        return;
      const g = o.geometry,
        pos = g.attributes.position;
      if (!pos || (o.isInstancedMesh && g.type === 'PlaneGeometry')) return;
      const idx = g.index,
        n = idx ? idx.count : pos.count;
      if (n > 600000) return;
      CUR = o;
      const inst = o.isInstancedMesh ? o.count : 1;
      for (let q = 0; q < inst; q++) {
        if (o.isInstancedMesh) {
          o.getMatrixAt(q, IM);
          M.multiplyMatrices(o.matrixWorld, IM);
        } else M.copy(o.matrixWorld);
        for (let k = 0; k + 2 < n; k += 3) {
          A.fromBufferAttribute(pos, idx ? idx.getX(k) : k).applyMatrix4(M);
          B.fromBufferAttribute(pos, idx ? idx.getX(k + 1) : k + 1).applyMatrix4(M);
          C.fromBufferAttribute(pos, idx ? idx.getX(k + 2) : k + 2).applyMatrix4(M);
          const ax = Math.min(A.x, B.x, C.x),
            bx = Math.max(A.x, B.x, C.x),
            az = Math.min(A.z, B.z, C.z),
            bz = Math.max(A.z, B.z, C.z);
          if (bx < x0 || ax > x1 || bz < z0 || az > z1 || bx - ax > 40 || bz - az > 40) continue;
          e1.subVectors(B, A);
          e2.subVectors(C, A);
          nn.crossVectors(e1, e2).normalize();
          if (Math.abs(nn.y) > 0.7) continue;
          const t = [A.x, A.y, A.z, B.x, B.y, B.z, C.x, C.y, C.z, CUR];
          tris++;
          for (let gx = Math.floor(ax / cs); gx <= Math.floor(bx / cs); gx++)
            for (let gz = Math.floor(az / cs); gz <= Math.floor(bz / cs); gz++) {
              const kk = gx + ',' + gz;
              let c = grid.get(kk);
              if (!c) grid.set(kk, (c = []));
              c.push(t);
            }
        }
      }
    });
    const ray = new T.Ray(),
      hp = new T.Vector3(),
      V = [new T.Vector3(), new T.Vector3(), new T.Vector3()],
      dir = new T.Vector3();
    // grazing (less than 6 cm past a face) does not count
    function cross(ax, ay, az, bx, by, bz) {
      dir.set(bx - ax, by - ay, bz - az);
      const L = dir.length();
      if (L < 1e-4) return null;
      dir.divideScalar(L);
      ray.origin.set(ax, ay, az);
      ray.direction.copy(dir);
      const seen = new Set();
      for (let s = 0; s <= L + cs; s += cs * 0.5) {
        const u = Math.min(s, L),
          k = Math.floor((ax + dir.x * u) / cs) + ',' + Math.floor((az + dir.z * u) / cs);
        if (seen.has(k)) continue;
        seen.add(k);
        const c = grid.get(k);
        if (!c) continue;
        for (const t of c) {
          V[0].set(t[0], t[1], t[2]);
          V[1].set(t[3], t[4], t[5]);
          V[2].set(t[6], t[7], t[8]);
          if (ray.intersectTriangle(V[0], V[1], V[2], false, hp) && hp.distanceTo(ray.origin) <= L - 0.06) {
            HP = hp.clone();
            return t[9];
          }
        }
      }
      return null;
    }
    const bb = new T.Box3(),
      bc = new T.Vector3(),
      bs = new T.Vector3();
    const nm = o => {
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      bb.copy(o.geometry.boundingBox);
      if (!o.isInstancedMesh) bb.applyMatrix4(o.matrixWorld);
      bb.getCenter(bc);
      bb.getSize(bs);
      return (
        o.geometry.type +
        (o.isInstancedMesh ? ' inst' : ' size ' + bs.x.toFixed(1) + 'x' + bs.y.toFixed(1) + 'x' + bs.z.toFixed(1))
      );
    };
    const pts = r => {
      const hx = Math.sin(r.h + (r.spinA || 0)),
        hz = Math.cos(r.h + (r.spinA || 0)),
        y = r.ey + r.y,
        o = [];
      for (const f of [-1.3, 0, 1.3]) for (const h of [0.3, 0.75, 1.2]) o.push([r.x + hx * f, y + h, r.z + hz * f]);
      return o;
    };
    let HP = null;
    const bad = [];
    let runs = 0,
      falls = 0,
      stops = 0,
      postHits = 0;
    for (let i0 = SEC.bridge0 + 12; i0 <= SEC.bridge1 - 12; i0 += STP)
      for (const side of [1, -1])
        for (const m of [
          { a: 0.12, v: 1 },
          { a: 0.35, v: 0.6 },
          { a: 0.35, v: 1.5 },
          { a: 0.8, v: 1 },
          { a: 1.2, v: 1.3 },
          { a: 0.3, v: 1, dr: 1 }
        ]) {
          runs++;
          const q = G.at(i0, side * 11),
            h = G.yawAt(i0) + side * m.a; // o>0 = driver's left; heading towards that side
          Object.assign(st, {
            x: q.x,
            z: q.z,
            idx: i0,
            ey: G.EL[i0],
            spd: G.MAX * m.v,
            y: 0,
            vy: 0,
            ground: true,
            air: false,
            slip: 0,
            yr: 0,
            steer: 0,
            prevDrift: false,
            pLat: undefined,
            dDir: 0,
            dT: 0,
            dsl: 0,
            gsl: 0,
            boost: m.v > 1.2 ? 2 : 0,
            bMul: 1.5,
            stun: 0,
            recover: 0,
            hit: 0,
            prevPr: i0 / N,
            cp: true,
            fall: false,
            fallT: 0,
            resc: null,
            cap: 0,
            capBlend: 0,
            safeI: i0,
            safeLat: side * 9,
            falls: 0,
            spinA: 0,
            wallHit: 0
          });
          st.vh = st.h = h;
          let P0 = pts(st),
            fell = false,
            done = false,
            hit = null,
            ph = 'drive',
            postT = 0;
          for (let k = 0; k < 420 && !done; k++) {
            G.inp.steer = 0;
            G.inp.gas = true;
            G.inp.drift = !!m.dr && k > 2 && k < 30;
            if (m.dr && k === 3) G.inp.steer = side;
            G.step(dt);
            if (st.fall) fell = true;
            if (fell && !st.fall) ph = 'after';
            else if (st.fall) ph = st.fallT < G.GUARD.catchT ? 'fall' : 'carry';
            if (st.postHit) {
              postT++;
              st.postHit = 0;
            }
            const dh = st.h - (st._h ?? st.h),
              turn = Math.abs(Math.atan2(Math.sin(dh), Math.cos(dh)));
            st._h = st.h;
            if (turn > 0.35) st._tw = 3;
            const P1 = pts(st),
              onB = !(st._tw-- > 0) && (st.fall || G.idw(st.idx - SEC.bridge0 + 4) <= SEC.bridge1 - SEC.bridge0 + 8);
            const whirls = st.stun > 0 && !st.fall; // then only his middle counts (points 3 to 5)
            if (!hit && onB)
              for (let j = whirls ? 3 : 0; j < (whirls ? 6 : P1.length); j++) {
                const a = P0[j],
                  c = P1[j];
                if (Math.hypot(c[0] - a[0], c[2] - a[2]) > 8) continue;
                const o = cross(a[0], a[1], a[2], c[0], c[1], c[2]);
                if (o) {
                  {
                    const ii = st.idx,
                      hl = (HP.x - G.P[ii].x) * G.NL[ii].x + (HP.z - G.P[ii].z) * G.NL[ii].z;
                    hit = {
                      o: nm(o),
                      ph,
                      k,
                      lat: +G.latOf(st).toFixed(2),
                      y: +st.y.toFixed(2),
                      pt: j,
                      hitLat: +hl.toFixed(2),
                      hitY: +(HP.y - G.EL[ii]).toFixed(2),
                      idx: ii,
                      fT: +(st.fallT || 0).toFixed(2),
                      fl: +(Math.sin(st.h) * G.NL[ii].x + Math.cos(st.h) * G.NL[ii].z).toFixed(2),
                      spin: +(st.spinA || 0).toFixed(2)
                    };
                  }
                  break;
                }
              }
            P0 = P1;
            if (ph === 'after' && k > 0 && st.fallT === 0 && --st._after <= 0) done = true;
            if (ph === 'after' && st._after === undefined) st._after = 20;
            if (!fell && k > 150) done = true;
          }
          delete st._after;
          delete st._h;
          delete st._tw;
          if (fell) falls++;
          else stops++;
          if (postT) postHits++;
          if (hit) bad.push({ i0, side, m: m.a + '/' + m.v + (m.dr ? '/drift' : ''), ...hit });
        }
    const cl = {};
    for (const x of bad) {
      const k = x.ph + ' ' + x.o.replace(/size .*/, '');
      (cl[k] = cl[k] || []).push(x.i0 * x.side);
    }
    return {
      tris,
      runs,
      falls,
      stops,
      postHits,
      nbad: bad.length,
      by: Object.fromEntries(Object.entries(cl).map(([k, v]) => [k, v.length + ' e.g. ' + v.slice(0, 8).join(',')])),
      first: bad.slice(0, 12)
    };
  }, STP);
  console.log(JSON.stringify(res, null, 0));
  console.log(res.nbad ? 'FEHLER: ' + res.nbad : 'KANTE DICHT');
  await close();
  process.exit(res.nbad ? 1 : 0);
})();
