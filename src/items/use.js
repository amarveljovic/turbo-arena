// ---------- using an item: what happens when the button is pressed ----------
// the rider directly ahead by race progress (Spürkugel target); null when leading
function aheadOf(r) {
  const s = standings();
  const q = s[r.place - 2];
  return q && !q.fin ? q : null;
}
// the front slot; with the look-back button held (player only) a Ringkugel flies backwards and a Spürkugel hunts the
// rider behind
function useItem(r) {
  if (!r.item || r.stun > 0 || !RACE.go || r.fin) return;
  const back = r.me && (lookBack() || aimY() > 0);
  const fwd = r.me && aimY() < 0;
  if ((r.item === 'rball' && !back) || r.item === 'beetle' || r.item === 'hook') {
    if (!aheadOf(r)) {
      if (r.me) flash('Niemand vor dir: Item bleibt in der Hand', '#ffd0c8');
      return;
    }
  }
  if (r.item === 'hook' && aheadOf(r).prog - r.prog > 35) {
    if (r.me) flash('Greifarm: zu weit weg (bis 35 m)', '#ffd0c8');
    return;
  }
  const it = r.item;
  r.item = null;
  if (it === 'turbo') {
    capsuleBoost(r);
  } else if (it === 'oil' || it === 'mine') {
    throwTrap(r, it, fwd);
  } else if (it === 'drone') {
    const lead = standings().find(q => q !== r && !q.fin);
    if (lead) {
      const m = itemModel('drone');
      S.add(m);
      m.position.set(r.x, r.ey + 2.2, r.z);
      drones.push({
        type: 'drone',
        owner: r,
        target: lead,
        prog: r.prog + 2,
        mesh: m,
        phase: 'fly',
        t: 0,
        from: new T.Vector3(),
        lat: latOf(r)
      });
      if (r.me || lead.me || dist2(r, st) < 900) sfx('use_drone');
      if (r.me) flash('Jäger-Drohne auf ' + lead.name + '!', '#7fd0ff');
    }
  } else if (it === 'hammer') {
    r.ham = 0;
    if (r.me || dist2(r, st) < 900) sfx('swing');
  } else if (it === 'comet') {
    r.cap = 3.2;
    r.dDir = 0;
    r.pick = false;
    r.stun = 0;
    if (!r.comet) S.add((r.comet = rocketModel()));
    r.comet.visible = true;
    r.model.B.visible = false;
    if (r.me || dist2(r, st) < 900) sfx('use_comet');
  } else if (it === 'gball' || (it === 'rball' && back)) {
    // Ringkugel and backwards Spürkugel fly straight (no aiming), bounce off the walls, break on the 4th contact
    const d = back ? -1 : 1;
    const hx = Math.sin(r.h) * d;
    const hz = Math.cos(r.h) * d;
    const m = itemModel(it);
    S.add(m);
    balls.push({
      type: it,
      str: true,
      owner: r,
      m,
      x: r.x + hx * 1.9,
      z: r.z + hz * 1.9,
      dx: hx,
      dz: hz,
      v: Math.max(48, r.spd + 18),
      idx: r.idx,
      age: 0,
      bn: 0
    });
    if (r.me || dist2(r, st) < 900) sfx('use_' + it);
  } else if (it === 'rball') {
    const d = back ? -1 : 1;
    const tg = aheadOf(r);
    const m = itemModel('rball');
    S.add(m);
    m.position.set(r.x, r.ey + 0.6, r.z);
    balls.push({
      type: 'rball',
      owner: r,
      target: tg,
      m,
      dir: d,
      prog: r.prog + 5 * d,
      lat: latOf(r),
      phase: 'fly',
      t: 0,
      from: new T.Vector3(),
      idx: r.idx,
      age: 0,
      s0: m.position.clone(),
      v: Math.max(66, r.spd + 22)
    });
    if (r.me || tg.me || dist2(r, st) < 900) sfx('use_rball');
    if (r.me) flash('Spürkugel auf ' + tg.name + '!', '#ff9a8a');
  } else {
    use16(r, it);
  }
  promote(r);
  if (r.me) hudItem();
}

// one Turbo-Kapsel: a short, strong push
function capsuleBoost(r) {
  Object.assign(r, { boost: Math.max(r.boost, 1.05), bMul: 1.38, bCol: '#2fe0c8', kick: 0.35 });
  if (r.me) sfx('turbo', 'item');
}

// the bomb goes off: smoke, sparks, a hit for everyone within 5.5 m (31 = 5.5 squared); whoever carried it is spared.
// It also blows away a Spürkugel that is just arriving.
function bombBlow(p, owner, skip) {
  for (let i = balls.length - 1; i >= 0; i--) {
    const b = balls[i];
    if (b.type === 'rball' && !b.str && dist2(b.m.position, p) < 31 && Math.abs(b.m.position.y - p.y) < 3) {
      shatter(b.m.position, '#ff4a3a');
      if (b.target && b.target.me) flash('Abgewehrt!', '#9ff3ff');
      S.remove(b.m);
      balls.splice(i, 1);
    }
  }
  for (const q of racers)
    if (q !== skip && dist2(q, p) < 31 && Math.abs(q.ey + q.y - p.y) < 3) hitRacer(q, 'mine', 'item', owner, p);
  if (dist2(p, st) < 2500) {
    boom(FXP.set(p.x, p.y + 0.5, p.z), '#ffb020');
    sfx('boom');
  }
}
