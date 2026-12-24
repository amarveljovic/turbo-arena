// ---------- the running race: st = the player, traps and drones on the road, RACE = clock and phase of the race ----------
let st = racers[0];
const traps = [];
const drones = [];
const RACE = { t: 0, go: false, cd: 3.6, lastC: 4, gasAt: null, fin: false, wait: true, charge: false };
