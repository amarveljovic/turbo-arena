// ---------- the twelve racers: state of the race, place on the grid, look ----------
const racers = [];
const START_O = 2.8;
const GEM = { max: 10, bonus: 1.07, loss: 3, prot: 3.5 };
function mkState(i, idx, o) {
  const h0 = yawAt(idx);
  const p = at(idx, o);
  return {
    id: i,
    x: p.x,
    z: p.z,
    y: 0,
    vy: 0,
    vh: h0,
    h: h0,
    slip: 0,
    yr: 0,
    spd: 0,
    idx,
    steer: 0,
    dDir: 0,
    dT: 0,
    dAge: 0,
    su: null,
    pick: false,
    pickT: 0,
    lvlPrev: 0,
    boost: 0,
    bMul: 1,
    bCol: '#ffb020',
    lap: 1,
    cp: false,
    lapT: 0,
    tot: 0,
    laps: [],
    go: false,
    fin: false,
    finT: 0,
    gems: 0,
    gemLost: 0,
    vox: 0,
    voz: 0,
    voh: 0,
    hitProt: 0,
    ground: true,
    prevDrift: false,
    prevPr: idx / N,
    lean: 0,
    hit: 0,
    land: 0,
    gas: false,
    boostEdge: false,
    item: null,
    roll: 0,
    rollItem: null,
    stun: 0,
    stunType: '',
    recover: 0,
    ws: 0,
    wsCd: 0,
    gp: 0,
    vyw: 0,
    vyv: 0,
    lv: 0,
    cap: 0,
    capBlend: 0,
    spinA: 0,
    slideDir: 0,
    hitBy: new Set(),
    ham: -1,
    hamWave: false,
    kick: 0,
    lastPlace: 0,
    hamUsed: false,
    warn: null,
    place: 12,
    prog: 0,
    cd: 3.6,
    ey: EL[idx],
    air: false,
    airT: 0,
    trick: false,
    rampV: 0,
    padT: 0,
    bump: 0,
    grass: false,
    inc: null,
    icount: 0,
    item2: null,
    icount2: 0,
    decoy: 0,
    invert: 0,
    invN: 0,
    invS: 0,
    curse: 0,
    passFrom: 0,
    react: null,
    mmWob: 0,
    sparkCd: 0,
    resc: null
  };
}
const GRID = [];
for (let k = 0; k < 12; k++) {
  const row = Math.floor(k / 2);
  const idx = N - 12 - row * 9;
  GRID.push([idx, k % 2 ? -3.2 : START_O]);
}
// grid order: the player starts second to last on the left, the computer drivers fill the other places from the front
const PLAYER_SLOT = 10;
const LINE_UP = [
  'AyVe',
  'Riff',
  'Knospa',
  'Kobalt',
  'Fenn',
  'Miso',
  'Vela',
  'Basalt',
  'Nori',
  'Orbi',
  'Zapp',
  'Queen Sirin'
];
LINE_UP.forEach((name, i) => {
  const slot = i === 0 ? PLAYER_SLOT : i - 1 < PLAYER_SLOT ? i - 1 : i;
  const def = RIDERS[name];
  racers.push(
    Object.assign(mkState(i, ...GRID[slot]), {
      me: i === 0,
      name,
      col: def.col,
      vehicle: def.vehicle,
      wheels: def.wheels,
      model: racerFrame(),
      hw: MOUNT0.breit,
      hands: {}
    })
  );
});
// shows that take over the picture: podium, garage, and the camera they bring along (ui/podium.js)
const CER = { on: false };
const PICK = { on: false, a: 0 };
const SHOW = { cam: null };
// where the rear wheels touch the road (world x, z, width): tyre marks and drift sparks start there
function rearWheels(r) {
  const [x, , z, w] = r.model.mount.achsen[1];
  const h = r.hv ?? r.h;
  const s = Math.sin(h);
  const c = Math.cos(h);
  return (x ? [-x, x] : [0]).map(q => ({ x: r.x + s * z + c * q, z: r.z + c * z - s * q, w }));
}
