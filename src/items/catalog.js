// ---------- items: names, groups and chances (their models and pictures: items/models.js, ui/portraits.js) ----------
const ITEMS = {
  turbo: { n: 'Turbo-Kapsel' },
  oil: { n: 'Ölklecks' },
  mine: { n: 'Bombe' },
  drone: { n: 'Jäger-Drohne' },
  hammer: { n: 'Gewitterhammer' },
  comet: { n: 'Rakete' },
  gball: { n: 'Ringkugel' },
  rball: { n: 'Spürkugel' },
  turbo3: { n: 'Dreifach-Turbo-Kapsel' },
  double: { n: 'Doppel-Ich' },
  fakebox: { n: 'Falsche Sternbox' },
  beetle: { n: 'Spiegelkäfer' },
  hook: { n: 'Greifarm' },
  curse: { n: 'Königsfluch' },
  weather: { n: 'Wetterumschwung' }
};
const IKEYS = Object.keys(ITEMS);
// v20: 14 fixed items (ITEMS.md; Turbo-Kapsel has a single and a 3-charge form). Group: T tempo, V defence, N trap, A
// attack, S super-rare.
// Weights per place band 1-2 / 3-5 / 6-7 / 8-12 (percent, ITEMS.md table, every band sums to 100).
const IG = {
  turbo: 'T',
  turbo3: 'T',
  comet: 'T',
  hammer: 'V',
  double: 'V',
  oil: 'N',
  mine: 'N',
  fakebox: 'N',
  beetle: 'A',
  gball: 'A',
  rball: 'A',
  drone: 'A',
  hook: 'A',
  curse: 'S',
  weather: 'S'
};
const WT = {
  turbo: [22, 19, 18, 14],
  turbo3: [0, 3, 7, 12],
  comet: [0, 0, 4, 14],
  hammer: [20, 10, 4, 0],
  double: [0, 10, 6, 3],
  oil: [14, 9, 5, 0],
  mine: [12, 8, 5, 2],
  fakebox: [12, 7, 3, 0],
  beetle: [8, 8, 8, 6],
  gball: [12, 12, 8, 4],
  rball: [0, 9, 11, 10],
  drone: [0, 0, 7, 9],
  hook: [0, 5, 6, 10],
  curse: [0, 0, 4, 9],
  weather: [0, 0, 4, 7]
};
// these five hang behind the kart right after pickup (while in the front slot) and absorb one hit from behind until
// used
const HAM_R = 7;
// hammer slam radius; items 1st place cannot use (nobody ahead) are discarded at the next item box
const NOUSE1 = ['hook', 'rball', 'beetle'];
const HANG = ['oil', 'mine', 'fakebox'];
// HANGV = what is drawn on the kart rear; only HANG blocks hits (the Greifarm sits there but does not block)
const HANGV = [...HANG, 'hook'];
const band = p => (p <= 2 ? 0 : p <= 5 ? 1 : p <= 7 ? 2 : 3);
// box draw: weights of the place band. No duplicate of a held item (single and 3er Turbo-Kapsel count as one), no
// super-rare while one is held or in play (one at a time, 20 s pause after it ends)
const fam = k => (k === 'turbo3' ? 'turbo' : k);
function drawItem(place, held = [], rnd = Math.random, real = place, gap = 0, lap = 2) {
  if (place >= 6 && !(RACE.droneN | 0) && lap >= 2 && !held.some(k => k && fam(k) === fam('drone'))) return 'drone';
  const b = band(place);
  const hf = held.filter(Boolean).map(fam);
  const srOk = !(RACE.srBusy > 0) && !held.some(k => k && IG[k] === 'S');
  let tot = 0;
  const w = [];
  for (const k of IKEYS) {
    let x = WT[k][b];
    // v24.3 Rakete: only real places 7-12, rarest at 7, more likely the further back and the bigger the gap to the
    // leader
    if (k === 'comet') x = real >= 7 && lap >= 2 ? (real - 6) * 0.9 * (0.25 + Math.min(gap / 200, 1.5) * 1.1) : 0;
    if (
      x > 0 &&
      !(k === 'beetle' && place === 1) &&
      !(k === 'drone' && (place < 6 || (RACE.droneN | 0) >= (RACE.droneMax || 2) || (lap < 2 && gap < 250))) &&
      !hf.includes(fam(k)) &&
      !(IG[k] === 'S' && !srOk)
    ) {
      w.push([k, x]);
      tot += x;
    }
  }
  if (!tot) return 'turbo';
  let x = rnd() * tot;
  for (const [k, v] of w) {
    x -= v;
    if (x <= 0) return k;
  }
  return w[w.length - 1][0];
}
// homing projectiles: a fixed, learnable final approach. HW = hammer window before impact
const PRJ = {
  ballR2: 5.2,
  drone: { fin: 3, hw: 0.9, rad: 7, coins: 5, name: 'Jäger-Drohne', col: '#3a8bff' },
  rball: { fin: 0.5, hw: 0.25, name: 'Spürkugel', col: '#ff4a3a' },
  beetle: { fin: 1, hw: 0, name: 'Spiegelkäfer' },
  hook: { fin: 0.6, hw: 0, name: 'Greifarm' },
  curse: { fin: 0.3, hw: 0, name: 'Königsfluch' }
};
// v21.2 hit levels: light .8 s, medium 1.2 s, heavy 2 s (ITEMS.md)
const DUR = { slip: 0.8, mine: 2, drone: 1.2, tumble: 1.2, ball: 1.2 };
