// ---------- what came out of an item and is on the road or in the air right now ----------
// every entry: { type, owner, mesh, age, ... }. What flies at somebody also has target, phase ('final' = it goes for
// him and he is warned) and left (seconds until it hits him).
const traps = []; // oil, bomb, fake box
const drones = []; // hunter drone
const balls = []; // Ringkugel and Spürkugel; only a hunting Spürkugel has a target
const specials = []; // mirror beetle, grabber, crown
const FLYING = [drones, balls, specials];

// entry i of one of these lists is over
function takeAway(list, i) {
  S.remove(list[i].mesh);
  list.splice(i, 1);
}
// new race or podium: the road is empty again
function clearItems() {
  for (const list of [traps, ...FLYING]) for (const o of list.splice(0)) S.remove(o.mesh);
}
// near enough for the player to see and hear it
const heard = p => dist2(p, st) < 2500;
// the sound of using an item: only close by, or for the one it is meant for
function startSound(r, name, aim) {
  if (r.me || aim?.me || dist2(r, st) < 900) sfx(name);
}
