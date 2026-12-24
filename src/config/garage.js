// ---------- everything you can choose in the garage: riders, vehicles, wheels ----------
// Driving values multiply: rider x vehicle x wheels (statsOf). 1 = standard; a value that is not named is 1. The steps
// stay small on purpose: every set can win, but each one asks for another way of driving.
// tempo = top speed, antritt = acceleration, lenk = handling, gewicht = weight (pushes others, is pushed less, turns in
// a little later),
// mini = length of the drift turbo, traktion = grip off the road, erholung = time dizzy after a hit (smaller = tougher)
// file = model in assets/models (riders) or assets/models/fahrzeuge (vehicles, wheels); how they are built:
// tools/forge/README.md

// scale and face only for the two riders with their own scanned-in body; all others are built in metres
// (tools/forge/fahrer.py)
const RIDERS = {
  AyVe: {
    file: 'ayve2/ayve_game',
    col: '#7b3cff',
    vehicle: 'ayve',
    wheels: 'ayve',
    scale: 1.52,
    txt: 'Flinker Drifter: starker Antritt und Mini-Turbo',
    v: { gewicht: 1.3 }
  },
  Fenn: {
    file: 'fahrer/fenn',
    col: '#ff8a3a',
    vehicle: 'fuchs',
    wheels: 'stern',
    txt: 'Flink aus jeder Kurve',
    v: { antritt: 1.02, lenk: 1.01, gewicht: 1.15, traktion: 1.02 }
  },
  Orbi: {
    file: 'fahrer/orbi',
    col: '#8c5cff',
    vehicle: 'untertasse',
    wheels: 'schwebe',
    txt: 'Sicher und stabil, schnell wieder fit',
    v: { antritt: 1.01, lenk: 1.01, gewicht: 1.2, traktion: 1.03, erholung: 0.95 }
  },
  Basalt: {
    file: 'fahrer/basalt',
    col: '#ffb14a',
    vehicle: 'magma',
    wheels: 'slick',
    txt: 'Schwerer Brocken: träge beim Anfahren, schiebt alle weg',
    v: { tempo: 1.0025, antritt: 0.96, lenk: 0.98, gewicht: 1.35, mini: 0.964, traktion: 1.05, erholung: 0.9 }
  },
  'Queen Sirin': {
    file: 'sirin2/sirin_game',
    col: '#e9c24a',
    vehicle: 'sirin',
    wheels: 'sirin',
    scale: 1.7415,
    txt: 'Hohes Tempo, gemächlicher Antritt',
    v: { tempo: 1.0025, antritt: 0.985, lenk: 0.995, gewicht: 1.2, mini: 1.018, traktion: 0.98 }
  },
  Nori: {
    file: 'fahrer/nori',
    col: '#2cc0c4',
    vehicle: 'tauchboot',
    wheels: 'zahn',
    txt: 'Wendig und spritzig',
    v: { tempo: 0.995, antritt: 1.02, lenk: 1.03, gewicht: 1.05, erholung: 1.03 }
  },
  Vela: {
    file: 'fahrer/vela',
    col: '#b98cff',
    vehicle: 'falter',
    wheels: 'kristall',
    txt: 'Leicht wie eine Feder, gleitet durch jede Kurve',
    v: { lenk: 1.01, gewicht: 1, mini: 1.036, traktion: 0.97 }
  },
  Kobalt: {
    file: 'fahrer/kobalt',
    col: '#3f6bff',
    vehicle: 'sternross',
    wheels: 'stern',
    txt: 'Hohes Tempo, aber träge in Kurven',
    v: { tempo: 1.0075, antritt: 0.98, lenk: 0.98, gewicht: 1.25, traktion: 0.98, erholung: 0.97 }
  },
  Knospa: {
    file: 'fahrer/knospa',
    col: '#ff8fd0',
    vehicle: 'ranke',
    wheels: 'stollen',
    txt: 'Leicht und wendig, zu Hause auf der Wiese',
    v: { tempo: 0.995, antritt: 1.02, lenk: 1.02, gewicht: 0.95, mini: 1.036, traktion: 1.05, erholung: 1.05 }
  },
  Riff: {
    file: 'fahrer/riff',
    col: '#ff4f7d',
    vehicle: 'rochen',
    wheels: 'feder',
    txt: 'Der stärkste Antritt am Start',
    v: { antritt: 1.04, gewicht: 1.05, traktion: 0.97 }
  },
  Miso: {
    file: 'fahrer/miso',
    col: '#c9a0ff',
    vehicle: 'roller',
    wheels: 'ballon',
    txt: 'Kurvenkünstler mit langem Drift-Turbo',
    v: { tempo: 0.995, lenk: 1.03, gewicht: 1, mini: 1.054 }
  },
  Zapp: {
    file: 'fahrer/zapp',
    col: '#ffd23a',
    vehicle: 'blitz',
    wheels: 'kristall',
    txt: 'Blitzstart, aber leicht und empfindlich',
    v: { tempo: 0.995, antritt: 1.04, lenk: 1.02, gewicht: 0.92, mini: 1.036, traktion: 0.96, erholung: 1.07 }
  }
};

// drift:'eng' = bike: tips straight into the bend; without it a kart that swings its tail out (DRIFTART,
// config/fahrwerte.js)
const VEHICLES = {
  ayve: {
    name: 'AyVe-Flitzer',
    txt: 'Beschleunigt stark und liebt Drifts',
    v: { tempo: 0.995, antritt: 1.05, lenk: 1.03, mini: 1.09, gewicht: 0.85 }
  },
  fuchs: {
    name: 'Fuchspfote',
    txt: 'Ausgewogener Buggy für jeden Weg',
    v: { antritt: 1.02, lenk: 1.01, traktion: 1.06 }
  },
  untertasse: {
    name: 'Untertasse',
    txt: 'Liegt ruhig und lenkt weich',
    v: { lenk: 1.03, mini: 0.982, traktion: 1.05 }
  },
  magma: {
    name: 'Magmakessel',
    txt: 'Schwer, schnell und kaum aufzuhalten',
    v: { tempo: 1.01, antritt: 0.95, lenk: 0.975, gewicht: 1.15, mini: 0.964 }
  },
  sirin: {
    name: 'Königswagen',
    txt: 'Zieht auf der Geraden davon',
    v: { tempo: 1.0125, antritt: 0.965, lenk: 0.985, gewicht: 1.04, mini: 1.018, traktion: 0.96 }
  },
  tauchboot: {
    name: 'Tiefseeboot',
    txt: 'Schwer genug für jede Rempelei',
    v: { antritt: 0.99, gewicht: 1.1, traktion: 1.08 }
  },
  falter: {
    name: 'Nachtfalter',
    drift: 'eng',
    txt: 'Leichtes Bike mit langem Drift-Turbo',
    v: { tempo: 1.005, lenk: 1.015, gewicht: 0.85, mini: 1.054, traktion: 0.94 }
  },
  sternross: {
    name: 'Sternross',
    drift: 'eng',
    txt: 'Schnelles, schweres Bike',
    v: { tempo: 1.01, antritt: 0.97, lenk: 0.985, gewicht: 1.02 }
  },
  ranke: {
    name: 'Blütenranke',
    drift: 'eng',
    txt: 'Wendiges Bike, auch neben der Straße stark',
    v: { tempo: 0.9925, antritt: 1.02, lenk: 1.025, gewicht: 0.92, mini: 1.018, traktion: 1.1 }
  },
  rochen: {
    name: 'Rochen',
    drift: 'eng',
    txt: 'Flaches Bike mit gutem Antritt',
    v: { tempo: 1.005, antritt: 1.02, lenk: 0.995, gewicht: 0.88, traktion: 0.95 }
  },
  roller: {
    name: 'Laternenroller',
    drift: 'eng',
    txt: 'Dreht auf der Stelle, dafür weniger Tempo',
    v: { tempo: 0.99, antritt: 1.03, lenk: 1.04, gewicht: 0.88, mini: 1.054 }
  },
  blitz: {
    name: 'Blitzlicht',
    drift: 'eng',
    txt: 'Schießt los wie ein Funke',
    v: { antritt: 1.06, gewicht: 0.82, mini: 1.036, traktion: 0.92 }
  }
};

const WHEELS = {
  ayve: {
    name: 'Flitzerräder',
    txt: 'Klein und spritzig',
    v: { antritt: 1.025, lenk: 1.01, mini: 1.054, gewicht: 0.95 }
  },
  stern: { name: 'Sternfelgen', txt: 'Von allem genau richtig', v: {} },
  slick: {
    name: 'Glattreifen',
    txt: 'Mehr Tempo, auf der Wiese rutschig',
    v: { tempo: 1.0075, antritt: 0.985, traktion: 0.82, gewicht: 1.03 }
  },
  stollen: {
    name: 'Stollenreifen',
    txt: 'Beißen sich durch Gras und Regen',
    v: { tempo: 0.9925, antritt: 1.02, lenk: 0.995, traktion: 1.25, gewicht: 1.05 }
  },
  kristall: {
    name: 'Kristallräder',
    txt: 'Sammeln Licht für längere Drift-Turbos',
    v: { tempo: 1.0025, antritt: 0.99, mini: 1.081, traktion: 0.93 }
  },
  feder: {
    name: 'Drahträder',
    txt: 'Federleicht: schneller Antritt, leicht zu schieben',
    v: { tempo: 0.995, antritt: 1.035, lenk: 1.02, gewicht: 0.88 }
  },
  ballon: {
    name: 'Ballonreifen',
    txt: 'Weich, griffig und gemütlich',
    v: { tempo: 0.99, antritt: 1.03, lenk: 0.99, mini: 1.036, traktion: 1.12, gewicht: 0.93 }
  },
  schwebe: {
    name: 'Schweberinge',
    txt: 'Gleiten zackig in jede Kurve',
    v: { antritt: 0.98, lenk: 1.035, mini: 0.973, traktion: 1.05 }
  },
  zahn: {
    name: 'Zahnräder',
    txt: 'Schweres Uhrwerk mit viel Schwung',
    v: { tempo: 1.005, antritt: 0.97, gewicht: 1.12, traktion: 1.06 }
  },
  sirin: {
    name: 'Königsräder',
    txt: 'Edel und schnell geradeaus',
    v: { tempo: 1.005, lenk: 0.99, mini: 1.018, traktion: 0.97 }
  }
};

const STATKEYS = ['tempo', 'antritt', 'lenk', 'gewicht', 'mini', 'traktion', 'erholung'];
const STATC = new Map();
// the values of a whole set; r = racer (or anything with name, vehicle, wheels)
function statsOf(r) {
  const key = r.name + '|' + r.vehicle + '|' + r.wheels;
  let o = STATC.get(key);
  if (!o) {
    o = {};
    for (const k of STATKEYS)
      o[k] = (RIDERS[r.name].v[k] ?? 1) * (VEHICLES[r.vehicle].v[k] ?? 1) * (WHEELS[r.wheels].v[k] ?? 1);
    STATC.set(key, o);
  }
  return o;
}
