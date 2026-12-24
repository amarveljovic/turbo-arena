// ---------- Kronenring: the bell bridge ----------
// bell tower over the bridge: two stone towers, an oak yoke, a big copper bell in an open pendulum frame
const BELLG = new T.Group();
{
  const i = SEC.bellI;
  const g = new T.Group();
  g.position.copy(at(i, 0));
  g.rotation.y = yawAt(i);
  S.add(g);
  const ox = EDGE.tow;
  for (const s of [1, -1]) {
    add(RB(4.2, BELL.piv + 6, 4.2, 0.3, 2), stoneM, g, s * ox, (BELL.piv + 6) / 2 - 1.6, 0);
    add(new T.ConeGeometry(3.9, 6.5, 4), patM, g, s * ox, BELL.piv + 7.6, 0).rotation.y = Math.PI / 4;
  }
  {
    const fM = mat('#fff', {
      map: canvasTex(128, 64, (q, w, h) => {
        q.fillStyle = '#1b2a4a';
        q.fillRect(0, 0, w, h);
        q.fillStyle = '#ffd23a';
        q.fillRect(0, h * 0.4, w, h * 0.2);
        q.beginPath();
        q.moveTo(w * 0.3, h * 0.72);
        q.lineTo(w * 0.34, h * 0.28);
        q.lineTo(w * 0.42, h * 0.5);
        q.lineTo(w * 0.5, h * 0.22);
        q.lineTo(w * 0.58, h * 0.5);
        q.lineTo(w * 0.66, h * 0.28);
        q.lineTo(w * 0.7, h * 0.72);
        q.closePath();
        q.fill();
      }),
      side: T.DoubleSide,
      roughness: 0.7
    });
    fM.onBeforeCompile = sh => {
      sh.uniforms.uT = WAVE;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uT;')
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\ntransformed.z+=sin(uT*5.5-uv.x*7.)*.38*uv.x;transformed.y+=sin(uT*3.1-uv.x*5.)*.12*uv.x;'
        );
    };
    fM.customProgramCacheKey = () => 'flag16';
    for (const s of [1, -1]) {
      const top = BELL.piv + 10.6;
      add(new T.CylinderGeometry(0.09, 0.09, 3.6, 6), ironM, g, s * ox, top + 1.6, 0);
      add(new T.SphereGeometry(0.2, 10, 8), glow('#ffd23a', 1.2), g, s * ox, top + 3.45, 0, false);
      const f = add(
        new T.PlaneGeometry(4.2, 2.4, 10, 2).translate(2.1, 0, 0),
        fM,
        g,
        s * ox + 0.08,
        top + 2.4,
        0,
        false
      );
      f.rotation.y = s > 0 ? 0 : Math.PI;
    }
  }
  add(
    archGeo(2 * ox - 4, BELL.piv + 5.2, 2 * ox - 5.2, BELL.piv - 6, BELL.piv + 1.6, 3.4, BELL.piv - 7),
    stoneM,
    g,
    0,
    0,
    0
  );
  add(new T.ConeGeometry(4.2, 4.4, 4), patM, g, 0, BELL.piv + 7.2, 0).rotation.y = Math.PI / 4;
  add(new T.BoxGeometry(2 * ox, 1.1, 1.3), woodM, g, 0, BELL.piv + 0.6, 0);
  const piv = new T.Group();
  piv.position.set(BELL.c, BELL.piv, 0);
  g.add(piv);
  BELLG.userData.piv = piv;
  const bellM = mat('#c98745', { metalness: 0.85, roughness: 0.3 });
  const prof = [
    [0, 0],
    [2.15, 0],
    [2.25, 0.25],
    [2.05, 0.6],
    [1.6, 1.4],
    [1.35, 2.4],
    [1.2, 3.2],
    [0.9, 3.6],
    [0.0, 3.7]
  ].map(([x, y]) => new T.Vector2(x, y));
  const bellBody = add(new T.LatheGeometry(prof, 28), bellM, piv, 0, -BELL.len - 0.2, 0);
  bellBody.scale.setScalar(BELL.vs);
  bellBody.material.side = T.DoubleSide;
  bellBody.userData.nomerge = true;
  // v18: the dark clapper hangs in the bell on its own joint and follows the swing a little late (render)
  {
    const cl = new T.Group();
    cl.position.set(0, -BELL.len + 3.3, 0);
    cl.userData.keep = true;
    piv.add(cl);
    add(new T.CylinderGeometry(0.1, 0.13, 2.9, 6), KIT.clapM, cl, 0, -1.45, 0, false);
    add(new T.SphereGeometry(0.56, 12, 10), KIT.clapM, cl, 0, -3.1, 0, false);
    BELL.clap = cl;
  }
  add(new T.CylinderGeometry(0.15, 0.15, BELL.len - 3.4, 8), ironM, piv, 0, -(BELL.len - 3.4) / 2, 0);
  add(new T.BoxGeometry(1.5, 0.8, 1.1), ironM, piv, 0, -0.55, 0, false);
  add(new T.BoxGeometry(1.9, 0.5, 1.3), ironM, piv, 0, -(BELL.len - 3.6), 0, false);
  BELLG.userData.g = g;
  BELLG.userData.body = bellBody;
  bellBody.castShadow = false;
  // ---------- v18 glocke: bell arch (reference 07)
  // The bell arch after the reference: wedge stones with a crowned keystone on both faces of the arch, lit windows,
  // crown banners and lanterns on the two slender towers, the oak beam in iron bearings, a gear with a chain that is
  // led down the side of the left tower into a small lit workshop bay under it. Position, swing and hit area of the
  // bell are untouched (BELL, bellTick, step).
  {
    const TAG = 'bell';
    const O = at(i, 0);
    const tg = TG[idw(i)];
    const nl = NL[idw(i)];
    const y0 = EL[idw(i)];
    const Wp = (x, y, z) => v3(O.x + nl.x * x + tg.x * z, y0 + y, O.z + nl.z * x + tg.z * z);
    const yw = yawAt(i);
    const ya = Math.atan2(-tg.x, -tg.z);
    const A3 = ox - 2.6;
    const hS = BELL.piv - 6;
    const b3 = 7.6;
    const arc = (z, sg) => u => {
      const th = Math.PI * u;
      const x = -A3 * Math.cos(th);
      const l = Math.hypot(b3 * Math.cos(th), A3 * Math.sin(th)) || 1;
      const nx = (-b3 * Math.cos(th)) / l;
      return {
        p: Wp(x, hS + b3 * Math.sin(th), z),
        n: v3(nl.x * nx, (A3 * Math.sin(th)) / l, nl.z * nx),
        w: v3(tg.x * sg, 0, tg.z * sg)
      };
    };
    for (const sg of [-1, 1]) {
      kitRing(arc(sg * 1.7, sg), 23, {
        th: 1.25,
        gap: 0.05,
        d0: 0.42,
        d1: 0.3,
        key: sg < 0 ? { th: 2.1, d0: 0.7 } : null,
        sh: sg < 0
      });
      kitRing(arc(sg * 1.7, sg), 23, { th: 1.2, r0: 0.02, d0: 0.3, d1: 0.2, gap: 0, mats: [KIT.jointM, KIT.jointM] });
    }
    {
      const p = Wp(0, hS + b3 + 1.05, -2.65);
      const c = add(crownGeo().scale(1.9, 1.9, 1.4), aGoldM, S, p.x, p.y, p.z, false);
      c.rotation.y = ya;
    }
    for (const s of [1, -1]) {
      for (const y of [6.2, 13.2]) {
        const w = add(KIT.winG, KIT.winM, g, s * ox, y, -2.13, false);
        w.rotation.y = Math.PI;
      }
      const bp = Wp(s * ox, 9.6, -2.3);
      KIT.bans.push([bp.x, bp.y, bp.z, ya, 0.95]);
      const lp = Wp(s * (ox - 2.15), 3.4, -1.2);
      kitLamp(TAG, lp.x, lp.y, lp.z, -nl.x * s, -nl.z * s, { s: 1.3, pool: [y0 + 0.06, 9], wall: 4 });
      // stone brackets carry the towers on the outside of the bridge; under the left one they frame the workshop bay
      {
        const p = Wp(s * (ox + 0.2), -2.5, 0);
        kitBlock(p.x, p.y, p.z, 3.5, 0.95, 3.7, yw, stoneD);
      }
      {
        const p = Wp(s * (ox - 0.5), -5.1, 0);
        kitBlock(p.x, p.y, p.z, 2.2, 0.9, 2.9, yw, stoneW);
      }
    }
    // the bay under the left tower: the chain disappears into its roof, a lamp burns inside
    {
      const p = Wp(ox + 0.15, -4.25, 0);
      kitBlock(p.x, p.y, p.z, 3.3, 1.8, 3.3, yw, stoneM);
      for (const dz of [-1.67, 1.67]) {
        const q = Wp(ox + 0.15, -3.35, dz);
        const w = add(new T.PlaneGeometry(1.0, 1.25), KIT.winM, S, q.x, q.y, q.z, false);
        w.rotation.y = dz < 0 ? ya : ya + Math.PI;
      }
      {
        const q = Wp(ox + 1.82, -3.35, 0);
        const w = add(new T.PlaneGeometry(1.0, 1.25), KIT.winM, S, q.x, q.y, q.z, false);
        w.rotation.y = Math.atan2(nl.x, nl.z);
        kitLit(TAG, q.x + nl.x * 0.3, q.y, q.z + nl.z * 0.3, nl.x, 0, nl.z, 5, '#ffb866', 0.4);
      }
    }
    // oak beam: iron shoes where it enters the towers, the bearing of the bell with its brass axle
    for (const s of [1, -1]) {
      add(new T.BoxGeometry(1.1, 1.75, 1.95), ironM, g, s * (ox - 2.55), BELL.piv + 0.6, 0, false);
      add(new T.BoxGeometry(0.3, 1.35, 1.5), ironM, g, s * (ox - 5.4), BELL.piv + 0.6, 0, false);
    }
    for (const dx of [-0.95, 0.95])
      add(new T.BoxGeometry(0.42, 2.1, 1.7), ironM, g, BELL.c + dx, BELL.piv + 0.2, 0, false);
    add(new T.CylinderGeometry(0.3, 0.3, 2.7, 12).rotateX(Math.PI / 2), KIT.brassM, g, BELL.c, BELL.piv, 0, false);
    add(new T.BoxGeometry(2.4, 0.3, 1.7), ironM, g, BELL.c, BELL.piv + 1.28, 0, false);
    // gear on the left tower (it advances with the clockwork, one notch before every swing) and the chain: up to the
    // beam, down the tower
    {
      const gw = kitGear(1.5, 12, copperM);
      gw.position.copy(Wp(ox - 0.1, 11.6, -2.36));
      gw.rotation.y = ya;
      S.add(gw);
      MECH.more.push([gw, 0.8]);
      const g2 = kitGear(0.72, 8, KIT.brassM);
      g2.position.copy(Wp(ox - 2.15, 12.6, -2.36));
      g2.rotation.y = ya;
      S.add(g2);
      MECH.more.push([g2, -1.67]);
      add(new T.CylinderGeometry(0.16, 0.16, 0.6, 8).rotateX(Math.PI / 2), ironM, g, ox - 0.1, 11.6, -2.2, false);
      kitChain(Wp(ox - 1.3, 12.5, -2.42), Wp(ox - 3.1, BELL.piv + 0.1, -0.7));
      kitChain(Wp(ox + 1.45, 11.4, -2.42), Wp(ox + 1.45, -1.2, -2.42));
      kitChain(Wp(ox + 1.45, -1.2, -2.42), Wp(ox + 1.2, -2.5, -1.6));
      for (const y of [7.4, 2.6]) {
        const p = Wp(ox + 1.45, y, -2.3);
        const e = add(new T.TorusGeometry(0.2, 0.05, 5, 10), ironM, S, p.x, p.y, p.z, false);
        e.rotation.set(Math.PI / 2, 0, 0);
      }
    }
  }
  // copper bands on the towers
  for (const s of [1, -1])
    for (const y of [4, 10]) add(new T.BoxGeometry(4.4, 0.35, 4.4), copperM, g, s * ox, y, 0, false);
}
