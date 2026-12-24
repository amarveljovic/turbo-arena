// ---------- Kronenring: tunnel workers ----------
// track residents: mechanical castle guards (own design) who push a tool cart slowly across one half of the road
{
  const body = rim(mat('#c9773d', { metalness: 0.6, roughness: 0.35 }), '#ffe2b8', 0.3);
  const dark = mat('#2b2f38', { metalness: 0.5, roughness: 0.5 });
  const eye = glow('#7ff6ff', 2.4);
  const lampM = glow('#ffd27a', 3);
  const cartM = mat('#7a5433', { roughness: 0.8 });
  const wheelM = mat('#22252b', { roughness: 0.6 });
  const toolM = mat('#cfd5dc', { metalness: 0.7, roughness: 0.3 });
  for (const spot of SEC.critters) {
    for (let k = 0; k < spot.n; k++) {
      const g = new T.Group();
      S.add(g);
      add(RB(0.9, 1.1, 0.7, 0.18, 2), body, g, 0, 1.15, 0);
      add(new T.CylinderGeometry(0.12, 0.12, 0.5, 8), dark, g, -0.22, 0.35, 0);
      add(new T.CylinderGeometry(0.12, 0.12, 0.5, 8), dark, g, 0.22, 0.35, 0);
      add(RB(0.62, 0.48, 0.55, 0.14, 2), body, g, 0, 1.98, 0);
      add(new T.BoxGeometry(0.42, 0.1, 0.05), eye, g, 0, 2.0, 0.29, false);
      add(new T.SphereGeometry(0.13, 10, 8), lampM, g, 0, 2.36, 0, false);
      add(new T.CylinderGeometry(0.03, 0.03, 0.2, 6), dark, g, 0, 2.26, 0);
      flare('#ffd27a', 2.6, g, 0, 2.4, 0, 0.8);
      [-1, 1].forEach(s => {
        const a = add(new T.CapsuleGeometry(0.09, 0.5, 4, 8), dark, g, s * 0.5, 1.25, 0.38);
        a.rotation.x = 1.25;
      });
      const cart = new T.Group();
      cart.position.set(0, 0, 1.25);
      g.add(cart);
      add(RB(1.4, 0.55, 1.0, 0.08, 2), cartM, cart, 0, 0.62, 0);
      [
        [-0.55, -0.35],
        [0.55, -0.35],
        [-0.55, 0.35],
        [0.55, 0.35]
      ].forEach(
        ([x, z]) =>
          (add(new T.CylinderGeometry(0.18, 0.18, 0.12, 12), wheelM, cart, x, 0.18, z).rotation.z = Math.PI / 2)
      );
      add(new T.BoxGeometry(0.9, 0.12, 0.18), toolM, cart, -0.1, 1.0, 0.1);
      add(new T.CylinderGeometry(0.08, 0.08, 0.7, 8), toolM, cart, 0.35, 1.1, -0.1).rotation.z = 1.2;
      add(RB(0.36, 0.3, 0.3, 0.05, 1), mat('#c9473d'), cart, -0.35, 1.05, -0.2);
      const lo = spot.lo ?? -W;
      const hi = spot.hi ?? W;
      bake(g);
      critters.push({
        m: g,
        feet: [],
        i: spot.i + k * 14,
        lat: k ? lo + 1 : hi - 1,
        lo,
        hi,
        dir: k ? 1 : -1,
        spd: 0.85 + k * 0.15,
        ph: k * 2,
        hit: new Set(),
        x: 0,
        y: 0,
        z: 0,
        hop: 0,
        r2: 3.4
      });
    }
  }
}

// v21.4: the tunnel workers get their Blender model (assets/models/kronenring/worker.glb, front +z like the code shape,
// cart in front); the code shape is the fallback
function critterSwap(model) {
  for (const c of critters) {
    while (c.m.children.length) c.m.remove(c.m.children[0]);
    c.m.add(model.clone());
    const p = c.m.position.clone();
    const q = c.m.rotation.y;
    c.m.position.set(0, 0, 0);
    c.m.rotation.set(0, 0, 0);
    bake(c.m);
    c.m.position.copy(p);
    c.m.rotation.y = q;
  }
  // baked at the origin: before the start the critter position is still unset (NaN) and a NaN matrix made the merged mesh
  // invisible forever
}
