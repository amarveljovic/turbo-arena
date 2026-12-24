// ---------- Traumgipfel: shape and colours of the land (world/land.js builds it) ----------
// Lake in the west (driver's left on the festival straight), gorge below the sky bridge, canyon across the moon ridge,
// mountains all around that sink into the sea of clouds.
const LAKE = { x: 196, z: 30, rx: 150, rz: 205, y: -1.5 };
const mapNoise = (x, z) => fbm(x * 0.011 + 3, z * 0.011 + 8, 4);
// how far the land falls away beside the road (metres, 70 m out)
const landFall = i => {
  const p = placeAt(i).id;
  return p === 'grat'
    ? -26
    : p === 'schloss'
      ? -15
      : p === 'serpentinen'
        ? -3
        : p === 'wald'
          ? 3
          : p === 'hoehle'
            ? 16
            : p === 'warte'
              ? 9
              : p === 'eis'
                ? 2
                : p === 'dorf'
                  ? 1.5
                  : 0;
};
const LANDFALL = (() => {
  const raw = [];
  for (let i = 0; i < N; i++) raw.push(landFall(i));
  const out = [];
  let s = 0;
  const R = 45;
  for (let d = -R; d <= R; d++) s += raw[idw(d)];
  for (let i = 0; i < N; i++) {
    out.push(s / (2 * R + 1));
    s += raw[idw(i + R + 1)] - raw[idw(i - R)];
  }
  return out;
})();
// ground below the decks: a gorge under the sky bridge, a hollow around the dream tree; where another road passes
// below, its level counts
const LOWROADS = [];
for (let i = 0; i < N; i += 6) if (!isDeck(i)) LOWROADS.push(i);
const underDeck = i => {
  const a = PLACE.bruecke.from;
  const b = PLACE.baum.to;
  const h =
    EL[i] -
    1.2 -
    (EL[i] - 1.2 - Math.min(EL[i] - 2.4, i < 3560 ? 7 : 3.2)) * Math.min(sm((i - a) / 90), sm((b - i) / 60));
  let near = 1e9;
  let j = 0;
  for (const k of LOWROADS) {
    const d = (P[k].x - P[i].x) ** 2 + (P[k].z - P[i].z) ** 2;
    if (d < near) {
      near = d;
      j = k;
    }
  }
  return EL[j] < EL[i] - 5 ? h + (EL[j] - 1.25 - h) * sm((75 - Math.sqrt(near)) / 30) : h;
};
function landAnchor(i) {
  const h = isDeck(i) ? underDeck(i) : EL[i] - 1.25;
  return { h, far: h + (isDeck(i) ? 1 : LANDFALL[i]) };
}
// the canyon runs across the ridge, along the side vector of its middle point
const GORGE = (() => {
  const i = Math.round((CANYON.from + CANYON.to) / 2);
  return { p: P[i], t: TG[i], n: NL[i], y: EL[i] };
})();
function gorgeCut(x, z) {
  const dx = x - GORGE.p.x;
  const dz = z - GORGE.p.z;
  const o = dx * GORGE.n.x + dz * GORGE.n.z;
  const s = dx * GORGE.t.x + dz * GORGE.t.z + Math.sin(o * 0.05) * 5;
  return sm(1 - (Math.abs(s) - 9) / 11) * sm((150 - Math.abs(o)) / 40);
}
function landShape(x, z, h, d, edge) {
  const out = sm((d - 45) / 150);
  const north = sm((z - 60) / 260);
  const lakeSide = sm((x - 60) / 120) * (1 - sm((z - 300) / 160));
  let y =
    h +
    out *
      ((ridged(x * 0.0062 + 2, z * 0.0062 + 7, 4) * 150 - 24) * (0.35 + 0.65 * north) * (1 - 0.85 * lakeSide) +
        (mapNoise(x, z) - 0.5) * 30);
  y += (mapNoise(x * 2.1, z * 2.1) - 0.5) * 10 * sm((d - 24) / 40);
  // the lake lies in a flat bowl
  const e = Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz);
  const bowl = sm((1.25 - e) / 0.42);
  y += (LAKE.y - 5.5 - y) * bowl * sm((d - 20) / 14);
  const cut = gorgeCut(x, z);
  if (cut > 0) y += (GORGE.y - CANYON.depth - y) * cut;
  return y + (-34 - y) * sm((90 - edge) / 90);
}

// ---------- colours: moss and flowers below, rock on steep parts, snow higher up; a darker band close to the road ----------
const LANDC = ['#2f7f78', '#3f9a86', '#5b56a6', '#474a86', '#6f74b4', '#dfeaff', '#b7c8f4', '#4f6fae', '#7a5ec0'].map(
  c => {
    const n = parseInt(c.slice(1), 16);
    return [n >> 16, (n >> 8) & 255, n & 255];
  }
);
const [cMoss, cMossL, cHeath, cRock, cRockL, cSnow, cSnowD, cShore, cBloom] = LANDC;
const lerp3 = (a, b, t, o) => {
  o[0] = a[0] + (b[0] - a[0]) * t;
  o[1] = a[1] + (b[1] - a[1]) * t;
  o[2] = a[2] + (b[2] - a[2]) * t;
  return o;
};
function snowAt(x, z, y) {
  const ice = Math.exp(-(((x + 250) / 70) ** 2 + ((z + 52) / 46) ** 2));
  return Math.max(sm((y - 15 + (fbm(x * 0.03, z * 0.03, 3) - 0.5) * 14) / 9), sm(ice * 2.4 - 0.5));
}
function landColour(x, y, z, up, d, o) {
  const n = fbm(x * 0.035, z * 0.035, 3);
  const f = fbm(x * 0.16 + 5, z * 0.16, 2);
  const snow = snowAt(x, z, y) * sm((up - 0.62) / 0.2);
  lerp3(cMoss, cMossL, sm((n - 0.3) / 0.4), o);
  lerp3(o, cHeath, sm((n - 0.52) / 0.14) * 0.7, o);
  if (f > 0.58) lerp3(o, cBloom, (f - 0.58) * 1.6, o);
  if (y < LAKE.y + 2.2 && x > 30) lerp3(o, cShore, sm((LAKE.y + 2.2 - y) / 2.5), o);
  const steep = sm((0.8 - up) / 0.2);
  if (steep > 0) {
    const band = 0.5 + 0.5 * Math.sin(y * 0.9 + n * 9);
    lerp3(o, lerp3(cRock, cRockL, band * 0.6 + f * 0.3, [0, 0, 0]), steep, o);
  }
  if (snow > 0) lerp3(o, lerp3(cSnowD, cSnow, f * 1.2, [0, 0, 0]), snow, o);
  const k = 0.82 + 0.36 * f;
  o[0] = Math.min(255, o[0] * k);
  o[1] = Math.min(255, o[1] * k);
  o[2] = Math.min(255, o[2] * k);
  o[3] = snow > 0.5 ? 170 : 235;
  o[4] = 0;
}
landBuild({ anchor: landAnchor, shape: landShape });
