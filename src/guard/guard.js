// ---------- Kronenwächter: a small propeller robot of its own (not one of the twelve riders) ----------
// Before the start he shows the countdown 3-2-1 above the grid (from the race clock) and flies off upwards. After a real
// fall he catches the rider, lifts him and sets him down on the right level, facing the way to drive (about 2 s). There
// is a small pool of them, so several falls at once work.
const GUARD = { list: [], cdG: null, catchT: 0.5 };
function mkGuard() {
  const g = new T.Group();
  const b = new T.Group();
  g.add(b);
  itemPart('waechter', b);
  const rot = [-1, 1].map(s => {
    const o = itemJoint('drohne_rotor', b, s * 1.7, 0.4, 0);
    o.scale.setScalar(2.8);
    return o;
  });
  const claws = [-1, 1].map(s => {
    const o = itemJoint('waechter_kralle', b, s * 0.34, -0.58, 0);
    o.scale.x = s;
    return o;
  });
  const board = new T.Group();
  b.add(board);
  itemPart('waechter_tafel', board);
  board.visible = g.visible = false;
  const lamps = [-0.6, 0, 0.6].map(x =>
    add(
      new T.SphereGeometry(0.2, 16, 10),
      new T.MeshStandardMaterial({ color: '#2a1a30', emissive: '#ff2020', emissiveIntensity: 0 }),
      board,
      x,
      -1.35,
      0.12,
      false
    )
  );
  S.add(g);
  return { g, b, rot, claws, lamps, board, r: null, rel: -1, from: new T.Vector3(), to: new T.Vector3() };
}
function guardInit() {
  if (!GUARD.list.length) for (let k = 0; k < 3; k++) GUARD.list.push(mkGuard());
  GUARD.cdG = GUARD.list[0];
}
// where the rider is set down: the last safe track point (right level: bridge or road below), a little back, towards
// the middle
function rsTarget(r) {
  let i = r.safeI ?? r.idx;
  if (i >= 8) i -= 6;
  i = TRACK.rescueIdx(r, i);
  const lat = Math.max(-7, Math.min(7, (r.safeLat ?? 0) * 0.6));
  return { i, lat, p: at(i, lat), y: rampH(i, lat) };
}
function guardTick(dt, t) {
  if (!GUARD.list.length) return;
  // countdown: hovers over the grid in front of the last rows, numbers on its lamps come from RACE.cd
  const G = GUARD.cdG;
  const gi = GRID[PLAYER_SLOT][0] + 14;
  if (!RACE.wait && (!RACE.go || RACE.t < 2.2)) {
    const g = G.g;
    const base = at(gi, 0, 4.4);
    const yw = yawAt(gi) + Math.PI;
    G.r = G.r || 'cd';
    g.scale.setScalar(1.35);
    if (!RACE.go) {
      g.position.set(base.x, base.y + Math.sin(t * 2.2) * 0.15, base.z);
      g.rotation.y = yw;
      const c = Math.ceil(RACE.cd);
      const n = c > 3 ? 0 : 4 - c;
      G.lamps.forEach((l, k) => {
        l.material.emissiveIntensity = k < n ? 2.4 : 0;
        l.material.emissive.set('#ff2020');
      });
    } else {
      const k = Math.min(1, RACE.t / 2);
      const e = k * k;
      g.position.set(base.x + Math.sin(yw - 1.2) * e * 40, base.y + e * 26, base.z + Math.cos(yw - 1.2) * e * 40);
      g.rotation.y = yw + e * 1.2;
      G.lamps.forEach(l => {
        l.material.emissive.set('#20ff50');
        l.material.emissiveIntensity = 2.4;
      });
    }
    g.visible = true;
    G.b.rotation.z = Math.sin(t * 1.7) * 0.06;
  } else if (G.r === 'cd') {
    G.r = null;
    G.g.visible = false;
    G.g.scale.setScalar(1);
  }
  for (const q of GUARD.list) {
    q.board.visible = q.r === 'cd';
    q.rot.forEach((rr, k) => (rr.rotation.y += dt * (k ? -38 : 38)));
    if (!q.r || q.r === 'cd') continue;
    const r = q.r;
    if (r.fall) {
      const ft = r.fallT;
      const hp = v3(r.x + (r.vox || 0), r.ey + r.y + 2.25, r.z + (r.voz || 0));
      if (ft < GUARD.catchT) {
        const k = ft / GUARD.catchT;
        const e = 1 - (1 - k) * (1 - k);
        q.g.position.copy(q.from).lerp(hp, e);
      } else {
        q.g.position.copy(hp);
      }
      q.g.rotation.y = r.h;
      q.b.rotation.x = ft < GUARD.catchT ? 0.35 : Math.sin(t * 6) * 0.05;
      q.claws.forEach((c, k) => (c.rotation.z = (ft < GUARD.catchT ? 0.55 : 0) * (k ? 1 : -1)));
      q.g.visible = true;
    } else {
      if (q.rel < 0) {
        q.rel = 0;
        q.to.copy(q.g.position);
      }
      q.rel += dt;
      const e = q.rel * q.rel;
      q.g.position.set(q.to.x, q.to.y + e * 14, q.to.z);
      q.b.rotation.x = -0.3;
      if (q.rel > 1.3) {
        q.g.visible = false;
        q.r = null;
      }
    }
  }
}
function guardCall(r) {
  const q = GUARD.list.find(x => !x.r) || GUARD.list.find(x => x.r && x.r !== 'cd' && !x.r.fall);
  if (!q) return;
  q.r = r;
  q.rel = -1;
  q.from.set(r.x + Math.sin(r.vh) * 12, r.ey + r.y + 10, r.z + Math.cos(r.vh) * 12);
  q.g.position.copy(q.from);
  q.g.visible = true;
}
