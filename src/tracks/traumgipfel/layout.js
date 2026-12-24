// ---------- Traumgipfel: places, road width, banked bends, jumps, obstacles (all positions are track points, 0.6 m
// apart) ----------
const SEC = { hazards: [], critters: [] };
// places of one lap; `look` picks the road surface (road.js), `edge` what stands beside it (edges.js)
const PLACES = [
  { id: 'fest', name: 'Festplatz', from: 0, look: 'stern', edge: 'bande' },
  { id: 'see', name: 'Seebogen', from: 222, look: 'stern', edge: 'mauer' },
  { id: 'wald', name: 'Leuchtwald', from: 452, look: 'weg', edge: 'zaun' },
  { id: 'hoehle', name: 'Kristallhöhle', from: 1030, to: 1236, look: 'kristall', edge: 'tunnel' },
  { id: 'serpentinen', name: 'Serpentinen', from: 1237, look: 'schnee', edge: 'schnee' },
  { id: 'grat', name: 'Mondgrat', from: 2076, look: 'stern', edge: 'mauer' },
  { id: 'schloss', name: 'Mondschloss', from: 2392, look: 'stern', edge: 'mauer' },
  { id: 'warte', name: 'Sternwarte', from: 2758, to: 2932, look: 'stern', edge: 'tunnel' },
  { id: 'bruecke', name: 'Himmelsbrücke', from: 2933, look: 'holz', edge: 'gelaender' },
  { id: 'baum', name: 'Traumbaum', from: 3636, look: 'holz', edge: 'gelaender' },
  { id: 'eis', name: 'Eisfeld', from: 4470, look: 'eis', edge: 'schnee' },
  { id: 'dorf', name: 'Laternendorf', from: 4738, look: 'pflaster', edge: 'mauer' },
  { id: 'ziel', name: 'Zielbogen', from: 4986, look: 'stern', edge: 'mauer' },
  { id: 'fest2', name: 'Festplatz', from: 5202, look: 'stern', edge: 'bande' }
];
const GROUNDS = { serpentinen: 'schnee', eis: 'eis' }; // everywhere else the road has normal grip
const PLACE = {};
PLACES.forEach((p, k) => {
  p.to = (PLACES[k + 1] ? PLACES[k + 1].from : N) - 1;
  PLACE[p.id] = p;
});
const placeAt = i => {
  i = idw(i);
  let p = PLACES[0];
  for (const q of PLACES) if (q.from <= i) p = q;
  return p;
};
const within = (i, p) => {
  i = idw(i);
  return i >= p.from && i <= p.to;
};

// ---------- banked bends: s = side slope, + lifts the driver's left side (right-hand bends) ----------
const BANKS = [
  { from: 236, to: 436, s: 0.14 },
  { from: 1376, to: 1636, s: -0.15 },
  { from: 1676, to: 1902, s: 0.15 },
  { from: 2394, to: 2706, s: -0.14 },
  { from: 3730, to: 4430, s: 0.06 },
  { from: 5004, to: 5190, s: 0.14 }
];
const BANK = new Float32Array(N);
{
  const EASE = 50;
  for (const b of BANKS)
    for (let i = b.from - EASE; i <= b.to + EASE; i++) {
      const k = sm(Math.min(i - b.from + EASE, b.to + EASE - i) / EASE);
      BANK[idw(i)] += b.s * k;
    }
}
const bankH = (i, lat) => {
  const s = BANK[i];
  return s === 0 ? 0 : s > 0 ? Math.max(0, s * (lat + 15)) : Math.max(0, -s * (15 - lat));
}; // the inner edge stays on the ground

// ---------- the canyon on the moon ridge ----------
const CANYON = { from: 2212, to: 2256, depth: 34, land: 2268 };
const inGap = i => {
  i = idw(i);
  return i >= CANYON.from && i < CANYON.to;
};
const roadFloor = (i, lat) => (inGap(i) ? -CANYON.depth : bankH(i, lat));

// ---------- width: usable half width WL (= drawn wall), tunnels, raised parts, soft shoulders ----------
const NARROW = W + KB + 0.9;
const DECK = W + KB + 0.7; // beside banked bends, tunnels, walls / on bridge decks
const isDeck = i => within(i, PLACE.bruecke) || within(i, PLACE.baum);
{
  const wide = i =>
    ['fest', 'fest2', 'wald', 'eis'].includes(placeAt(i).id) || (i > 1290 && i < 1322) || (i > 1960 && i < 2060);
  const raw = [];
  for (let i = 0; i < N; i++) raw.push(isDeck(i) ? DECK : wide(i) && Math.abs(BANK[i]) < 0.005 ? WALL : NARROW);
  const R = 26;
  for (let i = 0; i < N; i++) {
    let s = 0;
    for (let d = -R; d <= R; d++) s += raw[idw(i + d)];
    const p = placeAt(i);
    TUN.push(p.edge === 'tunnel');
    ELV.push(isDeck(i));
    WL.push(isDeck(i) ? DECK : p.edge === 'tunnel' ? NARROW : s / (2 * R + 1));
  }
}
const WF = WL.slice();
const GRASS = WL.map((w, i) => w > W + KB + 1.5 && !TUN[i] && !ELV[i]);
const okR = () => false; // no tyre barriers here, the track builds its own edges (edges.js)

// ---------- sky bridge: open edge between star posts; whoever leaves the deck there falls and is carried back ----------
const RESPAWN_T = 2.0;
const OPEN = { from: 3010, to: 3572 };
const openEdge = i => {
  i = idw(i);
  return i >= OPEN.from && i <= OPEN.to;
};
const EDGE = {
  pw: DECK,
  post: DECK + 0.2,
  face: DECK + 0.7,
  obs: [],
  gap: 16,
  near: i => idw(i - OPEN.from + 20) <= OPEN.to - OPEN.from + 40
};
for (let i = OPEN.from; i <= OPEN.to; i += EDGE.gap)
  for (const s of [1, -1]) EDGE.obs.push({ i, o: s * EDGE.post, hs: 0.34, hl: 0.34, y0: -1.5, y1: 2.2, post: 1 });
for (const [i, d] of [
  [OPEN.from - 1, -1],
  [OPEN.to + 1, 1]
])
  // where the closed railing begins and ends
  for (const s of [1, -1]) EDGE.obs.push({ i, ds: d * 5, o: s * (EDGE.pw + 0.35), hs: 5, hl: 0.35, y0: -9, y1: 1.2 });

// ---------- ramps, boost pads, item boxes, crystals ----------
const FULL = DECK + 0.3;
SEC.ramps = [
  { i0: 752, len: 16, o0: -W + 0.8, o1: -3.4, h: 1.5 },
  { i0: 1330, len: 16, o0: -4.6, o1: 4.6, h: 1.5 },
  { i0: 1648, len: 12, o0: 2.6, o1: W - 0.6, h: 1.2 },
  { i0: 2084, len: 16, o0: -W + 0.8, o1: -3.6, h: 1.5 },
  { i0: CANYON.from - 22, len: 22, o0: -FULL, o1: FULL, h: 2.6, moon: true },
  { i0: 3170, len: 16, o0: 2.4, o1: 9.6, h: 1.5 },
  { i0: 3318, len: 16, o0: -9.6, o1: -2.4, h: 1.5 },
  { i0: 3604, len: 16, o0: -4.6, o1: 4.6, h: 1.5 },
  { i0: 4506, len: 12, o0: -W, o1: W, h: 0.95 },
  { i0: 4556, len: 12, o0: -W, o1: W, h: 0.95 },
  { i0: 4606, len: 12, o0: -W, o1: W, h: 0.95 },
  { i0: 4752, len: 16, o0: -4.4, o1: 4.4, h: 1.6 }
];
SEC.lips = [];
SEC.pads = [
  [96, 6],
  [470, -6.6],
  [716, -7.4],
  [1012, 0],
  [1300, 0],
  [1640, 6.6],
  [1930, 6],
  [2150, -7],
  [2150, 0],
  [2150, 7],
  [2720, 6.6],
  [2960, 0],
  [3140, 6],
  [3290, -6],
  [3570, 0],
  [3790, -7.6],
  [3950, -7.6],
  [4110, -7.6],
  [4270, -7.6],
  [4486, 0],
  [4726, 0],
  [4890, -7],
  [5120, -7],
  [5196, 0]
].map(([i, o]) => ({ i, o, w: 3.2 }));
SEC.boxRows = [
  { i: 150 },
  { i: 662 },
  { i: 1262 },
  { i: 1962 },
  { i: 2392 },
  { i: 2944 },
  { i: 3460, o: [-7.5, -4.5, -1.5, 1.5, 4.5, 7.5], dbl: [-4.5, 4.5] },
  { i: 4030 },
  { i: 4690 },
  { i: 5000 }
];
SEC.gemRows = [
  [60, -5],
  [330, -8],
  [560, 6],
  [770, -7.4],
  [900, 7],
  [1110, -5],
  [1345, 0],
  [1500, 8],
  [1760, -8],
  [2010, 5],
  [2218, -6],
  [2218, 6],
  [2560, 8],
  [2840, -7],
  [3050, 0],
  [3186, 6],
  [3334, -6],
  [3700, -9],
  [3880, 0],
  [4190, 7],
  [4380, -8],
  [4566, 5],
  [4768, 0],
  [4940, -7],
  [5090, -9],
  [5250, 6]
];

// ---------- obstacles (track/hazards.js) and forest folk crossing the road (track/walkers.js) ----------
SEC.hazards = [
  { kind: 'pendulum', i: 2486, c: 0, len: 12.6, piv: 15.4, amp: 0.6, per: 5.4, r: 2.2, shift: 0, look: 'laterne' },
  { kind: 'pendulum', i: 2622, c: 0, len: 12.6, piv: 15.4, amp: 0.6, per: 5.4, r: 2.2, shift: 1.9, look: 'laterne' },
  { kind: 'roller', i: 1500, from: 17, to: -17, r: 2.2, roll: 3.6, every: 6.4, shift: 0, look: 'schneekugel' },
  { kind: 'roller', i: 1560, from: 17, to: -17, r: 2.2, roll: 3.6, every: 6.4, shift: 3.1, look: 'schneekugel' },
  { kind: 'roller', i: 1788, from: 17, to: -17, r: 2.2, roll: 3.8, every: 6.8, shift: 1.4, look: 'schneekugel' },
  { kind: 'falling', i0: 3040, i1: 3160, wide: 9, every: 3.4, warn: 1.7, r: 2.7, seed: 3, look: 'sternschnuppe' },
  { kind: 'falling', i0: 3340, i1: 3450, wide: 9, every: 3.8, warn: 1.7, r: 2.7, seed: 8, look: 'sternschnuppe' },
  { kind: 'spring', i: 842, o: -8.5, r: 2.3, vy: 9.2, look: 'pilz' },
  { kind: 'spring', i: 960, o: 8.2, r: 2.3, vy: 9.2, look: 'pilz' },
  { kind: 'spring', i: 588, o: -8, r: 2.3, vy: 9.2, look: 'pilz' }
];
SEC.critters = [
  { i: 520, lo: -W + 1.5, hi: -1 },
  { i: 690, lo: 1, hi: W - 1.5 },
  { i: 905, lo: -6, hi: 6 }
];

// the moon ridge pulls less: after the big ramp everybody glides towards the moon
const moonPull = r => (r.idx >= CANYON.from - 24 && r.idx < 2420 ? 0.42 : 1);
Object.assign(TRACK, {
  id: 'traumgipfel',
  name: 'Traumgipfel',
  laps: 2,
  podium: 60,
  floor: roadFloor,
  bank: i => BANK[i],
  surface: i => GROUNDS[placeAt(i).id] || 'asphalt',
  gravity: moonPull,
  deepGap: inGap,
  ground: { dust: '#d9cff5', grass: ['#46cfae', '#2b8f88'] }
});
