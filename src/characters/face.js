// ---------- living faces: events of the race -> expression -> face morphs (25 per rider, same names on all twelve) ----------
// Events are read from fields of the racer (no hooks in other files): r.react (flinch = hit, cheer = hit someone),
// r.boost, r.place (overtake), r.item (pick-up), r.fin. Priority: finish > hit > turbo > joy/grin > blink.
const EXPRESSIONS = (() => {
  // both sides of the face at once: Blink -> Blink_L and Blink_R; Brow_In = inner end, Brow_Out = outer end
  const both = o => {
    const m = {};
    for (const k in o) {
      const [a, b] = k.split('/');
      if (a === 'Jaw') m.Jaw_Open = o[k];
      else for (const s of ['L', 'R']) m[a + '_' + s + (b ? '_' + b : '')] = o[k];
    }
    return m;
  };
  const calm = { 'Brow/Inner_Down': 0.2 };
  const scanned = {
    neutral: both(calm),
    blink: both({ Blink: 1 }),
    lookA: { ...both(calm), Eye_L_In: 0.9, Eye_R_Out: 0.9 },
    lookB: { ...both(calm), Eye_L_Out: 0.9, Eye_R_In: 0.9 },
    joy: both({ 'Mouth/Smile': 0.8, 'Cheek/Raise': 0.6, 'Brow/Inner_Up': 0.3, Jaw: 0.12 }),
    grin: both({ 'Mouth/Smile': 1, 'Cheek/Raise': 0.9, Jaw: 0.3, Blink: 0.15 }),
    squint: both({ Blink: 0.5, 'Brow/Inner_Down': 0.8, 'Brow/Outer_Down': 0.3, 'Mouth/Smile': 0.25 }),
    angry: both({ 'Brow/Inner_Down': 1, 'Brow/Outer_Down': 0.5, 'Mouth/Frown': 1, Blink: 0.3, Jaw: 0.25 }),
    cheer: both({ Jaw: 0.75, 'Mouth/Smile': 1, 'Cheek/Raise': 1, Blink: 0.55, 'Brow/Outer_Up': 0.5 }),
    frown: both({ 'Brow/Inner_Up': 1, 'Mouth/Frown': 1, Blink: 0.25 })
  };
  // the ten modelled riders have bigger eyes and mouths: they keep their eyes open when they cheer
  const toy = {
    ...scanned,
    neutral: both({ 'Mouth/Smile': 0.25 }),
    lookA: { ...both({ 'Mouth/Smile': 0.25 }), Eye_L_In: 0.8, Eye_R_Out: 0.8 },
    lookB: { ...both({ 'Mouth/Smile': 0.25 }), Eye_L_Out: 0.8, Eye_R_In: 0.8 },
    joy: both({ 'Mouth/Smile': 0.9, 'Cheek/Raise': 0.35, Jaw: 0.35, 'Brow/Inner_Up': 0.3 }),
    grin: both({ 'Mouth/Smile': 1, 'Cheek/Raise': 0.5, Jaw: 0.15, Blink: 0.15 }),
    squint: both({ Blink: 0.3, 'Brow/Inner_Down': 0.8, 'Mouth/Smile': 0.4 }),
    angry: both({ 'Brow/Inner_Down': 1, 'Brow/Outer_Up': 0.3, 'Mouth/Frown': 1, Blink: 0.15, Jaw: 0.3 }),
    cheer: both({ Jaw: 0.95, 'Mouth/Smile': 1, 'Cheek/Raise': 0.35, 'Brow/Outer_Up': 0.6, 'Brow/Inner_Up': 0.5 }),
    frown: both({ 'Brow/Inner_Up': 1, 'Mouth/Frown': 1, Blink: 0.2, 'Eye/Down': 0.4 })
  };
  return { scanned, toy };
})();
const MORPHS = [
  ...new Set(Object.values(EXPRESSIONS.toy).concat(Object.values(EXPRESSIONS.scanned)).flatMap(Object.keys))
];

const faceState = () => ({
  ex: 'neutral',
  sp: 10,
  hold: 0,
  pri: 0,
  bl: 2 + Math.random() * 3,
  rc: null,
  gz: 0,
  pl: 0,
  it: null,
  fin: false,
  now: {}
});
function faceSet(f, e, hold, pri, sp = 10) {
  if (f.hold > 0 && pri < f.pri) return;
  f.pri = pri;
  f.hold = hold;
  if (e !== f.ex) {
    f.ex = e;
    f.sp = sp;
  }
}
// what he feels right now; d = springs of vehicles/motion.js (d.hd = where he looks, + = left)
function faceTick(f, d, r, dt) {
  const go = RACE.go;
  f.hold -= dt;
  if (r.react && r.react !== f.rc) {
    f.rc = r.react;
    const hit = r.react.k === 'flinch';
    faceSet(f, hit ? 'angry' : 'joy', hit ? 1.3 : 1, hit ? 4 : 2);
  }
  if (r.boost > 0) faceSet(f, 'squint', 0.15, 3, 14);
  if (r.item && !f.it && go) faceSet(f, 'joy', 0.7, 2);
  f.it = r.item;
  if (go && !r.fin && f.pl && r.place < f.pl) faceSet(f, 'grin', 1.1, 2);
  f.pl = go ? r.place : 0;
  if (r.fin && !f.fin) faceSet(f, r.place === 1 ? 'cheer' : r.place < 4 ? 'grin' : 'frown', 4.5, 5, 7);
  f.fin = r.fin;
  if (f.hold > 0) return;
  f.pri = 0;
  f.bl -= dt;
  if (f.bl < 0) {
    f.bl = 2.2 + Math.random() * 3.8;
    faceSet(f, 'blink', 0.1, 1, 16);
    return;
  }
  const a = Math.abs(d.hd);
  f.gz = a > 0.5 ? Math.sign(d.hd) : a < 0.25 ? 0 : f.gz;
  const look = f.gz > 0 ? 'lookB' : f.gz < 0 ? 'lookA' : 'neutral';
  if (look !== f.ex) faceSet(f, look, 0, 0, 6);
}
// the shown face glides towards the expression
function faceShow(f, rider, dt) {
  const want = (rider.toy ? EXPRESSIONS.toy : EXPRESSIONS.scanned)[f.ex];
  const k = Math.min(1, dt * f.sp);
  const now = f.now;
  for (const n of MORPHS) {
    const was = now[n] || 0;
    const to = want[n] || 0;
    const v = Math.abs(to - was) < 0.002 ? to : was + (to - was) * k;
    if (v === was && f.shown === rider) continue;
    now[n] = v;
    for (const o of rider.faces) {
      const i = o.morphTargetDictionary[n];
      if (i !== undefined) o.morphTargetInfluences[i] = v;
    }
  }
  f.shown = rider;
}
