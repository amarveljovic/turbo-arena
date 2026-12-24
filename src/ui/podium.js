// ---------- podium: the ceremony after the race ----------
const PODH = [0, 1.5, 1.05, 0.75];
// three steps from the forge (heights = PODH), the numbers are written on
function podiumBuild() {
  const g = (CER.g = new T.Group());
  g.visible = false;
  S.add(g);
  itemPart('podest', g);
  for (let p = 1; p <= 3; p++) {
    const num = canvasTex(128, 128, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.font = 'bold 100px Lilita One,sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineWidth = 10;
      c.strokeStyle = '#2a1450';
      c.fillStyle = '#fff0c2';
      c.strokeText(p, 64, 70);
      c.fillText(p, 64, 70);
    });
    const o = new T.Mesh(
      new T.PlaneGeometry(1.4, 1.4),
      new T.MeshBasicMaterial({ map: num, transparent: true, depthTest: false })
    );
    o.position.set([0, 3.4, -3.4][p - 1], PODH[p] / 2 - 0.02, 1.6);
    o.renderOrder = 10;
    g.add(o);
  }
}
const CEK = [
  'x',
  'z',
  'ey',
  'y',
  'h',
  'hv',
  'vyw',
  'vox',
  'voz',
  'voh',
  'spinA',
  'ground',
  'air',
  'spd',
  'boost',
  'stun',
  'dDir',
  'steer',
  'yr',
  'vy',
  'fall',
  'cap',
  'hitProt',
  'trick',
  'lean'
];
function ceFan() {
  if (!AC || muted) return;
  const t0 = AC.currentTime + 0.05;
  const v = 0.16 * (typeof VOL !== 'undefined' && VOL.mus !== undefined ? VOL.mus : 1);
  const note = (f, t, d, w) => {
    const o = AC.createOscillator();
    const g = AC.createGain();
    o.type = w;
    o.frequency.value = f;
    g.gain.setValueAtTime(0, t0 + t);
    g.gain.linearRampToValueAtTime(v, t0 + t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + t + d);
    o.connect(g);
    g.connect(AC.destination);
    o.start(t0 + t);
    o.stop(t0 + t + d + 0.05);
  };
  [
    [523.25, 0],
    [659.25, 0.16],
    [783.99, 0.32],
    [1046.5, 0.48]
  ].forEach(([f, t]) => {
    note(f, t, 0.3, 'square');
    note(f / 2, t, 0.3, 'triangle');
  });
  [523.25, 659.25, 783.99, 1046.5].forEach(f => {
    note(f, 0.8, 1.4, 'sawtooth');
    note(f / 2, 0.8, 1.4, 'triangle');
  });
}
function ceStart() {
  if (CER.on) return;
  const S3 = standings().slice(0, 3);
  CER.top = S3;
  CER.t = 0;
  CER.on = true;
  CER.card = false;
  CER.fw = 0;
  const i0 = CER.i0 ?? TRACK.podium;
  const c = at(i0, 0);
  const y = yawAt(i0);
  CER.c = c;
  CER.y = y;
  CER.ey = EL[i0];
  CER.g.position.set(c.x, CER.ey, c.z);
  CER.g.rotation.y = y;
  CER.g.visible = true;
  gems.forEach(g => (g.m.visible = false));
  critters.forEach(c => (c.m.visible = false));
  document.body.classList.add('cer');
  $('cerBtn').classList.add('on');
  CER.foc = { x: c.x, z: c.z, ey: CER.ey };
  CER.slot = S3.map((q, k) => {
    const xl = [0, 3.4, -3.4][k];
    return { x: c.x + Math.cos(y) * xl, z: c.z - Math.sin(y) * xl };
  });
  racers.forEach(r => {
    r.item = r.item2 = null;
    r.icount = 0;
    r.cap = 0;
    r.curse = 0;
    r.invert = 0;
  });
  for (const L of [X16, balls, traps, drones])
    // v24.7 podium: only riders and vehicles
    for (const o of L) for (const m of [o.m, o.mesh, o.h]) if (m) m.visible = false;
  ceFan();
  confetti();
}
function ceStop() {
  if (!CER.on) return;
  CER.on = false;
  if (CER.g) CER.g.visible = false;
  document.body.classList.remove('cer');
  $('cerBtn').classList.remove('on');
  racers.forEach(r => {
    r.model.K.visible = true;
  });
  critters.forEach(c => (c.m.visible = true));
}
function ceCard() {
  if (CER.card) return;
  CER.card = true;
  fillResults();
  $('res').classList.add('on');
  confetti();
  $('cerBtn').classList.remove('on');
}
$('cerBtn').addEventListener('click', ceCard);
function ceSave() {
  CER.sv = [];
  racers.forEach(r => {
    const o = {};
    for (const k of CEK) o[k] = r[k];
    CER.sv.push(o);
  });
}
function pkPre() {
  ceSave();
  for (let k = 1; k < racers.length; k++) {
    racers[k].ey = -400;
    racers[k].y = 0;
  }
} // the other riders are drawn far below the world while you choose
function ceTick(dt, t) {
  CER.t += Math.min(dt, 0.05);
  const T0 = CER.t;
  const top = CER.top;
  ceSave();
  racers.forEach(r => {
    r.spd = 0;
    r.boost = 0;
    r.stun = 0;
    r.dDir = 0;
    r.steer = 0;
    r.yr = 0;
    r.vy = 0;
    r.fall = false;
    r.cap = 0;
    r.trick = false;
    r.ground = false;
    r.air = false;
    r.vox = r.voz = r.voh = 0;
    r.vyw = 0;
    r.spinA = 0;
    r.hitProt = 0;
    r.ham = -1;
    const k = top.indexOf(r);
    const K = r.model.K;
    if (k < 0) {
      K.visible = false;
      r.x = CER.c.x;
      r.z = CER.c.z - 400;
      r.ey = -400;
      r.y = 0;
      return;
    } // everybody else (and what hangs on them) is drawn far away, not on the podium
    const d = T0 - [1.4, 0.8, 0.3][k];
    const u = Math.max(0, Math.min(1, d / 0.6));
    const e = 1 - Math.pow(1 - u, 3) * (1 + (1 - u) * 1.2);
    const H = PODH[k + 1];
    const sw = [0.5, 0.28, 0.16][k];
    const hop = d > 0.6 ? Math.abs(Math.sin((d - 0.6) * [4.2, 3.2, 2.6][k])) * [0.5, 0.22, 0.12][k] : 0;
    K.visible = u > 0;
    r.model.B.visible = true;
    r.x = CER.slot[k].x;
    r.z = CER.slot[k].z;
    r.ey = CER.ey;
    r.y = -(1 - e) * (H + 1.2) + H + hop;
    r.h = r.hv = CER.y + Math.sin(T0 * [2.4, 1.9, 1.6][k] + k) * sw;
    if (d > 0.7 && (!r.cT || T0 - r.cT > 1.4)) {
      r.cT = T0;
      r.react = { k: 'cheer', t: 0.9 };
    }
  });
  if (T0 < 7 && T0 > CER.fw) {
    CER.fw = T0 + 0.5;
    const c = CER.c;
    firework(c.x + (Math.random() - 0.5) * 34, CER.ey + 16 + Math.random() * 14, c.z + (Math.random() - 0.5) * 34, 36);
  }
  if (T0 > 2.2 && !CER.cf) {
    CER.cf = true;
    setTimeout(() => {
      CER.cf = false;
    }, 2600);
    if (!CER.card) confetti();
  }
  if (T0 > 7.5) ceCard();
}
function ceRestore() {
  racers.forEach((r, i) => {
    const o = CER.sv && CER.sv[i];
    if (o) for (const k of CEK) r[k] = o[k];
  });
}
// ----- camera for both -----
SHOW.cam = (dt, t) => {
  if (PICK.on) {
    if (!PICK.dn) PICK.a += dt * 0.45;
    const a = PICK.a;
    const x = st.x;
    const y = st.ey + st.y + 1.05;
    const z = st.z;
    const Rd = 6.6;
    cam.position.set(x + Math.sin(a) * Rd, y + 1, z + Math.cos(a) * Rd);
    cam.fov = 36;
    cam.updateProjectionMatrix();
    cam.lookAt(x, y - 0.05, z);
    return;
  }
  if (CER.on) {
    const T0 = CER.t;
    const u = Math.min(1, T0 / 5);
    const e = u * u * (3 - 2 * u);
    const a = (1 - e) * -1.25 + Math.sin(T0 * 0.35) * 0.14 * e;
    const rad = 17 - e * 7.5;
    const h = 1.1 + e * 2.1;
    const y = CER.y;
    const c = CER.c;
    const cy = CER.ey;
    const f = [Math.sin(y), Math.cos(y)];
    const rt = [Math.cos(y), -Math.sin(y)];
    cam.position.set(
      c.x + f[0] * rad * Math.cos(a) + rt[0] * rad * Math.sin(a),
      cy + h,
      c.z + f[1] * rad * Math.cos(a) + rt[1] * rad * Math.sin(a)
    );
    cam.fov = 46 - e * 6;
    cam.updateProjectionMatrix();
    cam.lookAt(c.x, cy + 1.9 + e * 0.4, c.z);
  }
};
