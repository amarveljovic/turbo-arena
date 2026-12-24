// ---------- hits, recovery, items ----------
// an effective item hit costs 3 gems (never below 0) and gives 3.5 s of protection against further ITEM hits (no
// new stun, speed loss or gem loss; items landing in the same moment count once). Obstacles (the bell) keep their own
// rule. hanging item: ball, mine and ram hits that come from behind (the source point lies behind the nose) only break
// the hanging item
function hangBlock(r, type, from) {
  if (!from || !HANG.includes(r.item) || !['ball', 'mine', 'tumble'].includes(type)) return false;
  if ((from.x - r.x) * Math.sin(r.vh) + (from.z - r.z) * Math.cos(r.vh) > -0.3) return false;
  if (r.item === 'mine') {
    bombBlow(v3(r.x - Math.sin(r.vh) * 1.9, r.ey + r.y + 0.7, r.z - Math.cos(r.vh) * 1.9), r, r);
    r.item = null;
    r.icount = 0;
    r.hitProt = Math.max(r.hitProt, 0.6);
    if (r.me) {
      promote(r);
      hudItem();
    }
    return true;
  }
  r.item = null;
  r.icount = 0;
  r.hitProt = Math.max(r.hitProt, 0.6);
  if (r.me || dist2(r, st) < 900) {
    burst(v3(r.x - Math.sin(r.vh) * 2, r.ey + r.y + 0.8, r.z - Math.cos(r.vh) * 2), '#ffd23a');
    sfx('clang');
  }
  if (r.me) {
    promote(r);
    hudItem();
  }
  return true;
}
// hanging item position behind the kart (oil, bomb, fake box, Greifarm)
function hangPos(r, t = 0) {
  const hk = r.item === 'hook';
  const d = 0.95 - r.model.mount.achsen[1][2] - (hk ? 0.3 : 0);
  return v3(
    r.x - Math.sin(r.vh) * d,
    r.ey + r.y + (hk ? 0.42 : 0.7) + Math.sin(t * 9 + r.id) * 0.03 * !hk,
    r.z - Math.cos(r.vh) * d
  );
} // the Greifarm sits low and tight on the rear (no hover)

// one hit event for pose, minimap, sound and gems (gems are inside hitRacer); blocked hits give no reaction at all
function hitEv(v, by) {
  v.mmWob = 0.6;
  v.react = { k: 'flinch', t: 0.5 };
  if (!by || by === v) return;
  if (!by.fin && !(by.react && by.react.k === 'flinch' && by.react.t > 0)) by.react = { k: 'cheer', t: 0.9 };
  // the player hears that he has hit somebody
  if (by.me && RACE.t >= RACE.pingFrom) {
    RACE.pingFrom = RACE.t + 0.5;
    beep(1320, 0.09, 0.05);
    setTimeout(() => beep(1760, 0.12, 0.05), 90);
  }
}
// effect without a spin (beetle, grabber, curse): same blocking rules as an item hit, same event, no gem loss
function affect(v, by) {
  if (prot(v) || v.fin || v.fall) return false;
  hitEv(v, by);
  return true;
}
// the hologram (Doppel-Ich) takes three of ten hits
function decoyHit(r) {
  if (!(r.decoy > 0) || Math.random() >= 0.3) return false;
  r.decoy = 0;
  if (r.me || heard(r)) {
    shatter(v3(r.x + 1.6, r.ey + r.y + 1, r.z), '#5ff2ff');
    sfx('pop');
  }
  return true;
}

function hitRacer(r, type, src = 'item', by = null, from = null, coins = null) {
  if (prot(r) || r.stun > 0 || r.recover > 0 || r.fin || r.fall) return false;
  if (src === 'item') {
    if (r.hitProt > 0) return false;
    if (hangBlock(r, type, from)) return false;
    r.hitProt = GEM.prot;
  }
  gemLoss(r, coins ?? (type === 'drone' ? PRJ.drone.coins : GEM.loss));
  hitEv(r, by);
  r.stun = DUR[type] * statsOf(r).erholung;
  r.stunType = type;
  r.dDir = 0;
  r.dT = 0;
  r.pick = false;
  r.boost = 0;
  if (type === 'mine' || type === 'drone') {
    r.vy = 5.5;
    r.ground = false;
    r.air = false;
  }
  if (type === 'ball') {
    r.vy = 3.2;
    r.ground = false;
    r.air = false;
  }
  if (type === 'slip') r.slideDir = Math.random() < 0.5 ? -1 : 1;
  hitFx(r, type);
  return true;
}
// hit feel by level (0 light, 1 medium, 2 heavy): camera shake, spark shower, short freeze (player only), own
// sound, annoyed face longer
let HSTOP = 0;
function hitFx(r, type) {
  const lv = DUR[type] < 1 ? 0 : DUR[type] < 1.6 ? 1 : 2;
  const near = r.me || dist2(r, st) < 900;
  r.react = { k: 'flinch', t: 0.5 + 0.35 * lv };
  if (near) {
    sfx('hit_' + type);
    hitBurst(r, type, lv);
  }
  if (r.me) {
    shake = Math.max(shake, [0.1, 0.2, 0.34][lv]);
    if (lv > 0) HSTOP = 0.04 + 0.03 * lv;
  }
}
