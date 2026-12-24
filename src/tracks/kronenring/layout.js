// ---------- Kronenring: sections, walls, open edge, upper level, bell (indices at 0.6 m) ----------
const SEC = {
  tun0: 790,
  tun1: 995,
  gate: 770,
  bridge0: 1630,
  bridge1: 1785,
  bellI: 1702,
  ramps: [],
  pads: [],
  critters: [],
  deck: { i0: 1322, a: 42, b: 66, c: 73, d: 89, e: 131, tot: 177, h: 2.8, kh: 0.7, pit: 3.4, o0: 1.4, o1: W + KB + 0.2 }
};
const inTun = i => {
  i = idw(i);
  return i >= SEC.tun0 && i <= SEC.tun1;
};
for (let i = 0; i < N; i++) {
  TUN.push(inTun(i));
  ELV.push(EL[i] > 0.55);
  WL.push(TUN[i] ? W + KB + 0.9 : ELV[i] ? W + KB + 0.7 : WALL);
}
// the shoulders narrow towards the castle gate and stay narrow from the tunnel up to the rampart, so nobody drives
// through the gate piers
{
  const TW = W + KB + 0.9;
  const FUN = 46;
  for (let d = 1; d <= FUN + 20; d++) {
    const i = SEC.tun0 - d;
    WL[i] = d <= 20 ? TW : TW + (WALL - TW) * sm((d - 20) / FUN);
  }
  for (let i = SEC.tun1 + 1; i < N && !ELV[i]; i++) WL[i] = TW;
}
// v15.1: WF = inner face of the wall as it is drawn (ground: the stone balustrade stands just outside WL; rampart,
// bridges and tunnel: the wall is at WL). GRASS = there is grass beside the road (ground only, wide shoulders)
const WF = [];
const GRASS = [];
const okR = j =>
  // "open ground": no tunnel / elevated part nearby
  !TUN[idw(j)] && !TUN[idw(j - 6)] && !TUN[idw(j + 6)] && !ELV[idw(j)] && !ELV[idw(j + 4)] && !ELV[idw(j - 4)];
for (let i = 0; i < N; i++) {
  WF.push(okR(i) ? WL[i] + 0.38 : TUN[i] ? WL[i] - 1.2 * sm(Math.min(i - SEC.tun0, SEC.tun1 - i) / 12) : WL[i]);
  GRASS.push(!TUN[i] && !ELV[i] && WL[i] > W + KB + 1.5);
}
// v20.6 (tests/walls.js): where something drawn stands inside the usual wall line, the wall is where it is: castle gate
// piers, the iron threshold and the first (thicker) tunnel beams, the exit piers, a pier where the rampart starts, the
// bell bridge parapet
for (const [i0, i1, f] of [
  [SEC.tun0 - 43, SEC.tun0 - 39, W + KB + 2.83],
  [SEC.tun0 - 28, SEC.tun0 - 17, W + KB + 0.77],
  [SEC.tun0 - 16, SEC.tun0 + 12, W + KB - 0.1],
  [SEC.tun1 + 1, SEC.tun1 + 14, W + KB + 0.77],
  [SEC.tun1 + 54, SEC.tun1 + 58, W + KB + 0.6],
  [SEC.deck.i0 - 9, SEC.deck.i0 - 3, W + KB - 0.25],
  [SEC.bellI - 22, SEC.bellI - 16, W + KB + 0.48]
])
  for (let i = i0; i <= i1; i++) WF[idw(i)] = Math.min(WF[idw(i)], f); // tunnel: the kerb of the raised walkway
// the bridge passes over the straight here: no retaining wall, an open girder instead
const overStraight = i => i >= SEC.bridge0 && i <= SEC.bridge1 && Math.abs(P[i].x) < 30;
// Phase 0: the middle of the bell bridge has an open edge (low kerb + lantern posts, no parapet): whoever leaves the
// deck there falls
const openEdge = i => {
  i = idw(i);
  return i >= SEC.bridge0 + 12 && i <= SEC.bridge1 - 12;
};
const RESPAWN_T = 2.0;
// v24.9: what stands at the open edge is solid (physics/walls_respawn.js edgePush): the gold posts (drawn by
// world/rampart.js from this list), the stone pillars, the ends of the parapet where the open part begins and ends, and
// the two bell towers (bell_tower.js, 4.2 m square).
// Boxes in track coordinates: point i, side offset o, half length hs / half width hl, height above the deck y0..y1.
// pw = deck edge (parapet inner face), post = post line (a vehicle whose middle passes it between two posts falls),
// face = outer side of the deck (a falling vehicle stays on it until it is clear of it)
const EDGE = { pw: W + KB + 0.7, obs: [], near: i => idw(i - SEC.bridge0 + 20) <= SEC.bridge1 - SEC.bridge0 + 40 };
EDGE.post = EDGE.pw + 0.2;
EDGE.face = EDGE.pw + 0.7;
EDGE.tow = W + KB + 3.2;
for (let i = SEC.bridge0 + 12; i <= SEC.bridge1 - 12; i += 16)
  for (const s of [1, -1]) EDGE.obs.push({ i, o: s * EDGE.post, hs: 0.3, hl: 0.3, y0: -1.5, y1: 1.8, post: 1 });
for (let i = 0; i < N; i += 12)
  if (openEdge(i))
    // stone pillars with lanterns (rampart.js, every 12th point)
    for (const s of [1, -1]) EDGE.obs.push({ i, o: s * (EDGE.pw + 0.35), hs: 0.42, hl: 0.42, y0: -1.5, y1: 4.9 });
for (const [i, d] of [
  [SEC.bridge0 + 11, -1],
  [SEC.bridge1 - 11, 1]
])
  for (const s of [1, -1]) EDGE.obs.push({ i, ds: d * 5, o: s * (EDGE.pw + 0.35), hs: 5, hl: 0.35, y0: -9, y1: 1.05 });
// upper level on the rampart: incline, plateau, kicker, a jumpable gap (moat), plateau, slope back down
const DK = SEC.deck;
function deckH(i, lat) {
  const d = idw(i - DK.i0);
  if (d >= DK.tot || lat <= DK.o0 || lat >= DK.o1) return 0;
  if (d < DK.a) return DK.h * sm(d / DK.a);
  if (d < DK.b) return DK.h;
  if (d < DK.c) return DK.h + (DK.kh * (d - DK.b)) / (DK.c - DK.b);
  if (d < DK.d) return -DK.pit;
  if (d < DK.e) return DK.h;
  return DK.h * (1 - sm((d - DK.e) / (DK.tot - DK.e)));
}
const inGap = (i, lat) => {
  const d = idw(i - DK.i0);
  return d >= DK.c && d < DK.d && lat > DK.o0 && lat < DK.o1;
};
SEC.ramps.push({ i0: 2128, len: 16, o0: -W + 0.6, o1: -3.2, h: 1.45, name: 'Schlussrampe' });
SEC.pads.push(
  { i: 110, o: 6, w: 3.2 },
  { i: 1395, o: -6.5, w: 3.2 },
  { i: DK.i0 + DK.d + 20, o: (DK.o0 + DK.o1) / 2, w: 3.2 },
  { i: 2104, o: -7.4, w: 2.4 }
);
SEC.lips = [{ i: DK.i0 + DK.c, o0: DK.o0 }];
SEC.boxRows = [{ i: 420, o: [2.5, 5.5, 8.5, 11.2], dbl: [5.5] }, { i: 1092 }, { i: 1880 }];
SEC.gemRows = [
  [60, -5],
  [520, 6],
  [880, -6],
  [1180, 4],
  [1560, -4],
  [1950, 5],
  [2280, -3]
];
SEC.critters.push(
  { i: 850, n: 1, type: 'guard', lo: -W + 1.2, hi: -1.2 },
  { i: 948, n: 1, type: 'guard', lo: 1.2, hi: W - 1.2 }
);
// bell: pendulum across the bridge; time-driven so every rider sees the same bell
// v18: c is the lateral rest position of the bell (driver's left = +). Up to v17.2 the visible bell hung mirrored to
// its hit area; now pivot, swing, shadow, zone, sound and hit circle all come from the same BELL.lat
const BELL = {
  i: SEC.bellI,
  c: 2.2,
  len: 12.4,
  piv: 15.2,
  amp: 0.62,
  per: 5.6,
  r: 2.45,
  vs: 1.22,
  ang: 0,
  lat: 0,
  h: 0,
  prev: 0,
  pfq: 0
};
// v24.9 the bell towers with their brackets, the block and bay before the left one, the round gate towers at both ends
// of the arch (measured from the drawn scene: tests/edge_fall.js); cr = round tower radius
for (const s of [1, -1])
  EDGE.obs.push({ i: SEC.bellI, o: s * (EDGE.tow - 0.3), hs: 4.4, hl: 2.1, y0: -9, y1: BELL.piv + 6 });
EDGE.obs.push(
  { i: SEC.bellI - 20, ds: 0.3, o: 15.55, hs: 1.3, hl: 0.85, y0: -9, y1: 9 },
  { i: SEC.bellI - 20, ds: 0.3, o: 17.7, hs: 5.4, hl: 1.2, y0: -9, y1: 9 },
  { i: SEC.bridge0 + 14, o: -19.2, cr: 4.3, y0: -30, y1: 30 },
  { i: SEC.bridge0 + 101, o: -18.9, cr: 4, y0: -30, y1: 30 },
  { i: SEC.bridge0 + 107, o: 20.9, cr: 6.1, y0: -30, y1: 30 }
);
// a gap shorter than a vehicle between two things at the edge is closed (no wedging between them, nobody fits through
// anyway)
for (const sg of [1, -1]) {
  const e = EDGE.obs
    .filter(o => !o.cr && Math.sign(o.o) === sg && Math.abs(o.o) - o.hl < EDGE.post)
    .map(o => ({ o, a: L[o.i] + (o.ds || 0) - o.hs, b: L[o.i] + (o.ds || 0) + o.hs }))
    .sort((x, y) => x.a - y.a);
  for (let k = 1; k < e.length; k++) {
    const g0 = e[k - 1].b;
    const g1 = e[k].a;
    if (g1 > g0 && g1 - g0 < 3.8) {
      const c = (g0 + g1) / 2;
      const i = e[k - 1].o.i;
      EDGE.obs.push({ i, ds: c - L[i], o: sg * EDGE.post, hs: (g1 - g0) / 2 + 0.05, hl: 0.3, y0: -1.5, y1: 1.8 });
    }
  }
}
// v16 danger zone of the bell: a soft red patch on the road that follows the bell and glows strongest at the bottom of
// its swing
function bellZone() {
  const m = new T.Mesh(
    new T.CircleGeometry(BELL.r * 1.25, 28).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      map: softT,
      color: '#ff3b30',
      transparent: true,
      opacity: 0.1,
      blending: T.AdditiveBlending,
      depthWrite: false
    })
  );
  m.renderOrder = 3;
  S.add(m);
  BELL.zone = m;
  // v18: a dark, soft shadow straight under the bell. Its dark core is exactly the hit circle of step() (BELL.r + .55
  // m), so what the eye reads as "under the bell" is what counts; it gets lighter while the bell rises towards the
  // turning points
  const R = (BELL.r + 0.55) / 0.8;
  const st = canvasTex(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(0,0,0,1)');
    gr.addColorStop(0.62, 'rgba(0,0,0,.95)');
    gr.addColorStop(0.8, 'rgba(0,0,0,.5)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  });
  const sh = new T.Mesh(
    new T.CircleGeometry(R, 28).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      map: st,
      color: '#1a1420',
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    })
  );
  sh.renderOrder = 2;
  S.add(sh);
  BELL.shad = sh;
}
function bellTick(t) {
  BELL.prev = BELL.ang;
  BELL.ang = BELL.amp * Math.sin((t * 2 * Math.PI) / BELL.per);
  BELL.lat = BELL.c + BELL.len * Math.sin(BELL.ang);
  BELL.h = BELL.piv - BELL.len * Math.cos(BELL.ang);
  return BELL;
}

// floor is needed at once: ramps, pads, boxes and gems are placed with rampH() while the scenery is built
Object.assign(TRACK, { id: 'kronenring', name: 'Kronenring', floor: deckH });
