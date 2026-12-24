// ---------- mirror beetle, grabber and crown on their way, and the clocks of the rain and the rare items ----------
const IDUR = { double: 7, beetle: 5, curse: 8, weather: 5 }; // s
const fxM = {
  holo: new T.MeshBasicMaterial({
    color: '#5ff2ff',
    transparent: true,
    opacity: 0.35,
    blending: T.AdditiveBlending,
    depthWrite: false
  }),
  hose: new T.MeshStandardMaterial({ color: '#c98f3a', roughness: 0.4, metalness: 0.7 })
};
const fxG = { hose: new T.CylinderGeometry(0.09, 0.09, 1, 10, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2) };

// ---------- mirror beetle: lands on the rear and rides along until it is shaken off or its time is over ----------
const BUG_SEAT = new T.Vector3();
const bugSeat = r => BUG_SEAT.set(r.x - Math.sin(r.h) * 1.25, r.ey + r.y + 0.85, r.z - Math.cos(r.h) * 1.25);

function beetleStep(o, dt) {
  const aim = o.target;
  const p = o.mesh.position;
  itemMove(o.mesh, o.age);
  if (o.phase === 'ride') {
    if (!(aim.invert > 0) || aim.fall || aim.fin) return bugGone(o);
    p.copy(bugSeat(aim));
    p.y += Math.sin(o.age * 9) * 0.04;
    o.mesh.rotation.y = aim.h;
    return false;
  }
  if (aim.fin) return true;
  if (o.phase === 'fly') {
    chase(o, dt);
    return false;
  }
  homeTo(o, bugSeat(aim), dt);
  o.mesh.rotation.y += wrap(aim.h - o.mesh.rotation.y) * Math.min(1, dt * 6);
  if (o.left > 0) return false;
  if (decoyHit(aim) || !affect(aim, o.owner)) return bugGone(o);
  Object.assign(aim, { invert: IDUR.beetle, invN: 0, invS: 0 });
  o.phase = 'ride';
  if (aim.me) sfx('hit');
  return false;
}
function bugGone(o) {
  if (heard(o.target)) burst(o.mesh.position, '#2a8f86');
  return true;
}

// ---------- grabber: the hose grows to the rider ahead, the claw at its tip closes, both are pulled back ----------
function hookStep(o) {
  const w = o.owner;
  const aim = o.target;
  if (aim.fin || w.fin || w.fall || aim.fall) return true;
  o.left = PRJ.hook.fin - o.age;
  const after = -o.left; // s since the claw closed
  if (o.left > 0) o.grip = v3(aim.x, aim.ey + aim.y + 1.2, aim.z);
  const from = v3(w.x + Math.sin(w.vh) * 1.7, w.ey + w.y + 1, w.z + Math.cos(w.vh) * 1.7);
  const far = from.distanceTo(o.grip);
  const out = o.left > 0 ? sm(o.age / 0.45) : 1 - sm((after - 0.15) / 0.3);
  const len = Math.max(0.1, far * out);
  o.hose.position.copy(from);
  o.hose.lookAt(o.grip);
  o.hose.scale.set(1, 1, Math.max(0.1, len - 0.5));
  o.claw.position.copy(from).lerp(o.grip, len / far);
  o.claw.lookAt(o.grip);
  itemMove(o.claw, o.age, after > 0 ? Math.max(0, 1 - after / 0.12) : 1);
  if (o.left <= 0 && !o.done) {
    o.done = true;
    if (!decoyHit(aim) && affect(aim, w)) hookSteal(w, aim, from, o.grip);
  }
  return after > 0.45;
}
// his item changes hands, and the thief gets a little pull
function hookSteal(w, aim, from, to) {
  const item = aim.roll <= 0 ? aim.item : null;
  if (item) {
    const n = item === 'turbo3' ? Math.max(1, aim.icount) : 0;
    aim.item = null;
    aim.icount = 0;
    if (aim.me) hudItem();
    if (w.roll <= 0 && grant(w, item, n) && w.me) {
      hudItem();
      sfx('lock');
    }
  }
  w.spd = Math.min(w.spd + 6, MAX * 1.15);
  if (!heard(w)) return;
  sfx('clang');
  for (let i = 0; i < 6; i++) trailFx(FXP.lerpVectors(from, to, i / 6), '#7fffd0');
}

// ---------- Königsfluch: the crown pops up above the leader and floats there until the curse is over ----------
const CROWN = new T.Vector3();
const crownSeat = (r, up = 0) => CROWN.set(r.x, r.ey + r.y + 3.3 + up, r.z);

function curseStep(o, dt) {
  const aim = o.target;
  const rides = o.phase === 'ride';
  if (aim.fin || (rides && !(aim.curse > 0))) return curseOver();
  o.mesh.position.copy(crownSeat(aim, rides ? Math.sin(o.age * 3) * 0.18 : 0));
  o.mesh.rotation.y += dt * (rides ? 2 : 6);
  if (rides) return false;
  o.left -= dt;
  o.mesh.scale.setScalar(0.36 + 0.64 * sm(1 - o.left / PRJ.curse.fin));
  if (o.left > 0) return false;
  if (!affect(aim, o.owner)) {
    if (heard(aim)) shatter(o.mesh.position, '#b34dff');
    return curseOver();
  }
  aim.curse = IDUR.curse;
  o.phase = 'ride';
  sfx('boom');
  return false;
}
function curseOver() {
  rareOver(0);
  return true;
}
// bumping hands the curse on, with the crown; nobody gets the same one twice
function passCurse(a, b) {
  if (!(a.curse > 0) || b.curse > 0 || a.passFrom > RACE.t || b.fin || RACE.cursed?.has(b.id)) return;
  RACE.cursed?.add(b.id);
  b.curse = a.curse;
  a.curse = 0;
  b.passFrom = RACE.t + 1;
  const crown = specials.find(o => o.type === 'curse' && o.target === a);
  if (crown) crown.target = b;
  if (a.me || b.me) sfx('clang');
}

// ---------- clocks: rain, and the pause of 20 s before the next rare item (999 = one is in play) ----------
function rareOver(rest) {
  RACE.rareBusy = rest + 20;
}
function itemClocks(dt) {
  if (RACE.rain > 0) {
    RACE.rain -= dt;
    if (RACE.rain <= 0) RACE.rainBy = null;
  }
  if (RACE.rareBusy > 0 && RACE.rareBusy < 900) RACE.rareBusy -= dt;
}
