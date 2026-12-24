// ---------- two item slots: front = used by the button, back = moves up as soon as the front is free ----------
// puts an item into the first free slot; false when both are full
function grant(r, k, n = 0) {
  if (!r.item) {
    r.item = k;
    r.icount = n;
  } else if (!r.item2) {
    r.item2 = k;
    r.icount2 = n;
  } else {
    return false;
  }
  if (!r.me && r.item === k) aiArm(r, k);
  return true;
}
function promote(r) {
  if (r.item || !r.item2) return false;
  r.item = r.item2;
  r.icount = r.icount2;
  r.item2 = null;
  r.icount2 = 0;
  if (!r.me) aiArm(r, r.item);
  return true;
}
// fairness: far behind the leader counts as a worse place (stronger items), the box draw itself stays the weight
// table
function fairPlace(r) {
  const lead = standings()[0];
  if (!lead || lead === r || r.fin) return r.place;
  const g = lead.prog - r.prog;
  return Math.min(12, r.place + (g > 220 ? 3 : g > 110 ? 1 : 0));
}
function giveItem(r, two) {
  r.roll = 1.15;
  const gp = Math.max(0, (standings()[0]?.prog || 0) - r.prog);
  r.rollItem = drawItem(fairPlace(r), [r.item, r.item2], Math.random, r.place, gp, r.lap);
  r.rollItem2 = two && !r.item ? drawItem(fairPlace(r), [r.rollItem], Math.random, r.place, gp, r.lap) : null;
  if (r.rollItem === 'drone' || r.rollItem2 === 'drone') RACE.droneN = (RACE.droneN | 0) + 1;
  r.rollPlace = r.place;
  if (r.me) {
    sfx('pickup');
    rollUI.t = 0;
    rollUI.last = -1;
  }
}

// the item wheel turns after a box; when it stops the item is his
function rollStep(dt) {
  for (const r of racers) {
    if (r.roll > 0) {
      r.roll -= dt;
      if (r.roll <= 0) {
        const first = r.rollItem;
        const second = r.rollItem2;
        r.rollItem = r.rollItem2 = null;
        for (const k of [first, second]) if (k) grant(r, k, k === 'turbo3' ? 3 : 0);
        if (IG[first] === 'S') RACE.rareBusy = 999;
        if (r.me) {
          sfx('lock');
          hudItem();
        }
      }
    }
    if (promote(r) && r.me) hudItem();
  }
}
