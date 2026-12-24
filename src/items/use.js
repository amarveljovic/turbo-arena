// ---------- using an item: what happens when the button is pressed ----------
// the rider directly ahead by race progress; null when leading
function aheadOf(r) {
  const s = standings();
  const q = s[r.place - 2];
  return q && !q.fin ? q : null;
}
// the front slot. The player throws backwards with the look-back button or the stick pulled down, and traps far ahead
// with the stick pushed up.
function useItem(r) {
  if (!r.item || r.stun > 0 || !RACE.go || r.fin) return;
  const back = r.me && (lookBack() || aimY() > 0);
  const ahead = r.me && aimY() < 0;
  if (!hasTarget(r, back)) return; // it stays in the hand
  const item = r.item;
  r.item = null;
  USE[item](r, { back, ahead });
  promote(r);
  if (r.me) hudItem();
}
// Spürkugel, beetle and grabber need somebody ahead; the grabber reaches 35 m
function hasTarget(r, back) {
  if (!['rball', 'beetle', 'hook'].includes(r.item) || (r.item === 'rball' && back)) return true;
  const aim = aheadOf(r);
  return !!aim && (r.item !== 'hook' || aim.prog - r.prog <= 35);
}
const leaderBut = r => standings().find(q => q !== r && !q.fin);

const USE = {
  turbo: capsuleBoost,
  // three capsules: it comes back into the hand until all are used up
  turbo3(r) {
    capsuleBoost(r);
    r.icount = (r.icount || 3) - 1;
    if (r.icount <= 0) return;
    r.item = 'turbo3';
    if (!r.me) r.ai.useT = 1 + Math.random() * 1.5;
  },
  oil: (r, to) => throwTrap(r, 'oil', to.ahead),
  mine: (r, to) => throwTrap(r, 'mine', to.ahead),
  fakebox: r => throwTrap(r, 'fakebox'),
  gball: (r, to) => rollBall(r, 'gball', to.back),
  rball(r, to) {
    if (to.back) rollBall(r, 'rball', true);
    else launch(balls, 'rball', r, aheadOf(r), { up: 0.6, ahead: 5, v: Math.max(66, r.spd + 22) });
  },
  drone(r) {
    const aim = leaderBut(r);
    if (aim) launch(drones, 'drone', r, aim, { up: 2.2, ahead: 2, v: 62 });
  },
  beetle: r => launch(specials, 'beetle', r, aheadOf(r), { up: r.y + 1.6, ahead: 5, v: Math.max(72, r.spd + 24) }),
  hook(r) {
    const mesh = new T.Group();
    const hose = new T.Mesh(fxG.hose, fxM.hose);
    const claw = itemModel('hook');
    hose.frustumCulled = false;
    mesh.add(hose, claw);
    S.add(mesh);
    const aim = aheadOf(r);
    specials.push({
      type: 'hook',
      owner: r,
      target: aim,
      mesh,
      hose,
      claw,
      phase: 'final',
      left: PRJ.hook.fin,
      age: 0
    });
    startSound(r, 'use_hook', aim);
  },
  curse(r) {
    const aim = leaderBut(r);
    if (!aim) return;
    const mesh = itemModel('curse');
    mesh.position.copy(crownSeat(aim));
    mesh.scale.setScalar(0.01);
    S.add(mesh);
    specials.push({ type: 'curse', owner: r, target: aim, mesh, phase: 'final', left: PRJ.curse.fin, age: 0 });
    RACE.cursed = new Set([r.id, aim.id]);
    RACE.rareBusy = 999;
    sfx('use_curse');
  },
  hammer(r) {
    r.ham = 0;
    startSound(r, 'swing');
  },
  comet(r) {
    Object.assign(r, { cap: 3.2, dDir: 0, pick: false, stun: 0 });
    if (!r.comet) S.add((r.comet = rocketModel()));
    r.comet.visible = true;
    r.model.B.visible = false;
    startSound(r, 'use_comet');
  },
  double(r) {
    r.decoy = IDUR.double;
    startSound(r, 'shield');
  },
  weather(r) {
    RACE.rain = IDUR.weather;
    RACE.rainBy = r;
    rareOver(IDUR.weather);
    sfx('use_weather');
  }
};

// one Turbo-Kapsel: a short, strong push
function capsuleBoost(r) {
  Object.assign(r, { boost: Math.max(r.boost, 1.05), bMul: 1.38, bCol: '#2fe0c8', kick: 0.35 });
  if (r.me) sfx('turbo', 'item');
}

// something that follows the track to its target (chase in items/flyers.js): v in m/s, up and ahead = where it starts
function launch(list, type, r, target, { up, ahead, v }) {
  const mesh = itemModel(type);
  mesh.position.set(r.x, r.ey + up, r.z);
  S.add(mesh);
  const start = mesh.position.clone();
  list.push({ type, owner: r, target, mesh, start, phase: 'fly', prog: r.prog + ahead, lat: latOf(r), v, age: 0 });
  startSound(r, 'use_' + type, target);
}

// a ball without a target goes straight on along the nose, or backwards
function rollBall(r, type, back) {
  const way = back ? -1 : 1;
  const dx = Math.sin(r.h) * way;
  const dz = Math.cos(r.h) * way;
  const mesh = itemModel(type);
  S.add(mesh);
  const v = Math.max(48, r.spd + 18);
  balls.push({ type, owner: r, mesh, x: r.x + dx * 1.9, z: r.z + dz * 1.9, dx, dz, v, idx: r.idx, age: 0, bounces: 0 });
  startSound(r, 'use_' + type);
}
