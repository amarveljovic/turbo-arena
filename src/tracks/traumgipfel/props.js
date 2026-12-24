// ---------- Traumgipfel: what stands where (models: tools/forge/traum_natur.py, traum_bauten.py, traum_wunder.py) ----------
// near = metres with full detail, far = visible up to, lamps = [x,y,z,colour,reach,power,halo] in the model, big =
// keeps its range on weak phones
const WARM = '#ffb45a';
const COOL = '#7fdcff';
const ROSE = '#ff8ad0';
const plant = (near, far) => ({ near, far, shadow: false });
const windows = (...w) => w.map(([x, y, z]) => [x, y, z, WARM, 9, 0.7]);
Object.assign(PROPS.kinds, {
  tanne: { near: 48, far: 430 },
  tanneschnee: { near: 48, far: 430 },
  kugelbaum: { near: 48, far: 380 },
  kugelviolett: { near: 48, far: 380 },
  wirbelbaum: { near: 48, far: 330 },
  pilzblau: { near: 60, far: 420, lamps: [[0, 8, 0, COOL, 17, 0.9]] },
  pilzpink: { near: 60, far: 420, lamps: [[0, 6.6, 0, ROSE, 15, 0.9]] },
  pilze: { near: 36, far: 150, shadow: false, lamps: [[0, 1.6, 0, ROSE, 6, 0.5]] },
  pilzeblau: { near: 36, far: 150, shadow: false, lamps: [[0, 1.6, 0, COOL, 6, 0.5]] },
  busch: plant(34, 190),
  buschviolett: plant(34, 190),
  gras: plant(22, 72),
  grasblau: plant(22, 72),
  blumen: plant(24, 90),
  blumenblau: plant(24, 90),
  farn: plant(24, 90),
  fels1: plant(44, 260),
  fels2: plant(44, 260),
  felsschnee: plant(44, 260),
  kristalle: { near: 46, far: 260, shadow: false, lamps: [[0, 1.6, 0, COOL, 11, 1]] },
  kristallviolett: { near: 46, far: 260, shadow: false, lamps: [[0, 1.6, 0, '#b98cff', 11, 1]] },
  zapfen: { near: 40, far: 160, shadow: false, lamps: [[0, -1.4, 0, COOL, 7, 0.6]] },
  schneewicht: { near: 50, far: 200 },
  berg1: { far: 1500, big: 1, shadow: false },
  berg2: { far: 1500, big: 1, shadow: false },
  wolke1: { near: 120, far: 1300, big: 1, shadow: false },
  wolke2: { near: 120, far: 1300, big: 1, shadow: false },
  laterne: { near: 40, far: 260, lamps: [[0, 4.1, 1.42, WARM, 19, 1.5, 0.25]] },
  laterneblau: { near: 40, far: 260, lamps: [[0, 4.1, 1.42, COOL, 19, 1.3, 0.25]] },
  sternpfosten: { near: 36, far: 320, shadow: false, lamps: [[0, 2.3, 0, '#ffe9b0', 9, 0.8]] },
  flutlicht: { dark: 1, near: 80, far: 700, big: 1, lamps: [[0, 20, 1.6, '#e6efff', 26, 0.25, 0.62]] },
  lichtkegel: { far: 420, big: 1, shadow: false },
  lichterbogen: {
    near: 80,
    far: 420,
    lamps: [-14, -7, 0, 7, 14].map((x, k) => [x, 9.4, 0, k % 2 ? ROSE : WARM, 15, 0.8])
  },
  startbogen: {
    dark: 1,
    near: 160,
    far: 700,
    big: 1,
    lamps: [
      [0, 13.3, 0, '#ffe9b0', 26, 0.8],
      [-15, 8, 0, ROSE, 15, 0.7],
      [15, 8, 0, ROSE, 15, 0.7]
    ]
  },
  tribuene: {
    near: 70,
    far: 560,
    big: 1,
    lamps: [
      [-5, 8.4, 1, WARM, 14, 0.9],
      [5, 8.4, 1, WARM, 14, 0.9]
    ]
  },
  wimpel: { near: 60, far: 240, shadow: false },
  pfeil: { near: 60, far: 260, shadow: false, lamps: [[0, 2.2, 0.8, WARM, 9, 0.7]] },
  pfeilrechts: { near: 60, far: 260, shadow: false, lamps: [[0, 2.2, 0.8, WARM, 9, 0.7]] },
  haus1: { near: 62, far: 480, lamps: windows([1.5, 2.8, 4.6], [-1.6, 2.2, 4]) },
  haus2: { near: 62, far: 480, lamps: windows([-1.3, 2.8, 4.4], [1.4, 2.2, 3.8]) },
  haus3: { near: 62, far: 480, lamps: windows([1.8, 2.8, 4.6], [-1.8, 2.2, 4]) },
  haus4: { near: 62, far: 480, lamps: windows([-1.2, 2.8, 4.4], [1.2, 2.2, 3.8]) },
  markt: { near: 44, far: 240, lamps: [[0, 2.8, 1.4, WARM, 9, 0.9]] },
  markt2: { near: 44, far: 240, lamps: [[0, 2.8, 1.4, WARM, 9, 0.9]] },
  brunnen: { near: 44, far: 240, lamps: [[0, 4, 0, COOL, 12, 1]] },
  muehle: { near: 60, far: 520 },
  wandlaterne: { near: 40, far: 220, shadow: false, lamps: [[0, -0.5, 0.9, WARM, 15, 1.2, 0.25]] },
  schloss: {
    dark: 1,
    near: 190,
    far: 1100,
    big: 1,
    lamps: [
      [0, 24, 26, WARM, 60, 0.8, 0.2],
      [-24, 12, 10, WARM, 40, 0.7, 0.2],
      [24, 12, 10, WARM, 40, 0.7, 0.2]
    ]
  },
  sternwarte: { dark: 1, near: 110, far: 700, big: 1, lamps: [[0, 6, 11, WARM, 22, 0.9]] },
  pfeiler: { near: 90, far: 520 },
  traumbaum: {
    dark: 1,
    near: 150,
    far: 900,
    big: 1,
    lamps: [
      [0, 8, 14, WARM, 30, 1.1],
      [13, 14, -6, WARM, 30, 1.1],
      [-13, 22, -6, ROSE, 34, 1],
      [0, 40, 0, ROSE, 60, 0.7, 0.1]
    ]
  },
  galgen: { near: 80, far: 380 }
});
// a beam of light below every floodlight: an open cone, bright at the lamp, fading out (additive)
{
  const g = new T.CylinderGeometry(2.4, 9.5, 24, 20, 1, true)
    .translate(0, -12, 0)
    .rotateX(-0.42)
    .translate(0, 20.2, 1.4);
  const n = g.attributes.position.count;
  const c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.fill(i < n / 2 ? 0.085 : 0, i * 3, i * 3 + 3);
  g.setAttribute('color', new T.BufferAttribute(c, 3));
  PROPS.own('lichtkegel', g);
  PROPS.kinds.lichtkegel.mat = new T.MeshBasicMaterial({
    color: '#cfe0ff',
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    fog: false
  });
}

// ---------- helpers: positions beside the road, room that is already taken ----------
const deco = (() => {
  let s = 90210;
  const f = () => (s = (s * 16807) % 2147483647) / 2147483647;
  f.in = (a, b) => a + (b - a) * f();
  f.of = L => L[Math.floor(f() * L.length)];
  return f;
})(); // own random row: the world is the same in every race
const TAKEN = [];
const taken = (x, z, r) => {
  for (const t of TAKEN) {
    const d = t[2] + r;
    if ((t[0] - x) ** 2 + (t[1] - z) ** 2 < d * d) return true;
  }
  return false;
};
const take = (x, z, r) => TAKEN.push([x, z, r]);
const faceRoad = (i, s) => {
  const n = NL[idw(i)];
  return Math.atan2(-n.x * s, -n.z * s);
}; // the model's front (+z) looks at the road
const onWall = (i, s) => at(i, s * (WL[idw(i)] + 0.42), rampFloor(i, s * WL[idw(i)]) + 1.3); // on top of the wall
// something standing on the land beside the road: o metres outside the wall, sunk a little
function beside(kind, i, s, o, { size = 1, yaw = faceRoad(i, s), sink = 0.3, room = 0, y = null, tint = null } = {}) {
  i = idw(i);
  const p = at(i, s * (WL[idw(i)] + o));
  if (LAND.d(p.x, p.z) < WL[idw(i)] + Math.min(o, 2) - 1.5) return null;
  p.y = y === null ? LAND.h(p.x, p.z) - sink : EL[idw(i)] + y;
  PROPS.put(kind, p.x, p.y, p.z, yaw, size, tint);
  if (room) take(p.x, p.z, room);
  return p;
}
// light on the road without a lamp in sight
const pool = (i, o, color = '#dfe8ff', reach = 22, power = 0.42) => {
  const p = at(i, o, 6);
  addLamp(p.x, p.y, p.z, color, reach, power, 0);
};
const everyBoth = (from, to, step, f) => {
  let k = 0;
  for (let i = from; i <= to; i += step, k++) f(i, k % 2 ? 1 : -1, k);
};
