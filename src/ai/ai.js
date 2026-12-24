// ---------- the computer drivers: own lines, pads and ramps by choice, dodging what they see, sometimes a mistake ----------
// r.ai is the character of one driver and what he has in mind right now (aiNew). Once per picture: where to go > steer
// there > drift, shake off a beetle, trick > use the item.
const AI_TRAPS = ['oil', 'mine', 'fakebox'];

// every racer number has its own fixed character, so the field always drives with different lines and skills
function aiNew(id) {
  return {
    // his own line: metres to the left of the middle, with a slow sway (speed, phase)
    line: -7 + ((id * 5.3) % 14),
    wf: 0.12 + ((id * 0.37) % 0.25),
    ph: id * 1.7,
    inside: 2.5 + ((id * 1.7) % 4), // metres further inside in bends
    // how likely he goes for a box, a boost pad, a ramp, a trick
    boxSkill: 0.6 + ((id * 0.11) % 0.32),
    padSkill: 0.5 + ((id * 0.23) % 0.45),
    rampSkill: 0.4 + ((id * 0.31) % 0.5),
    trickSkill: 0.5 + ((id * 0.19) % 0.45),
    sight: 0.6 + ((id * 0.07) % 0.35), // how likely he sees in one picture what is in his way
    react: 0.12 + ((id * 0.05) % 0.2), // s until he reacts
    err: 0.018 + ((id * 0.013) % 0.03), // mistakes per second
    // what he has in mind: a bend taken too wide, a box, a pad, a ramp, a rival to pass, a drift, a trick, his item
    wide: 0,
    wideO: 0,
    boxRow: -1,
    boxGo: false,
    boxO: 0,
    padI: -1,
    padGo: false,
    rampI: -1,
    rampGo: false,
    pass: 0,
    passO: 0,
    drift: 0,
    driftCool: 2 + Math.random() * 4,
    trickWait: 0,
    useT: 0,
    hamAt: null,
    hamFor: null
  };
}

function aiCtl(r, dt) {
  const a = r.ai;
  const lat = latOf(r);
  const wish = { steer: aiSteer(r, a, lat, aiLane(r, a, dt, lat)), drift: false, gas: true };
  aiDrift(r, a, dt, wish);
  aiShakeOff(r, a, dt, wish);
  if (aiTrick(r, a)) return { steer: 0, drift: false, gas: true, trick: true };
  if (r.item && r.stun <= 0) {
    a.useT -= dt;
    if (aiUseNow(r, a, dt, lat)) useItem(r);
  }
  return wish;
}

const aiLimit = v => Math.max(-1, Math.min(1, v));
// is point i of the track in front of him, between near and far points away?
function aiAhead(r, i, near, far) {
  const d = idw(i - r.idx);
  return d > near && d < far;
}

// ---------- where to go: metres to the left of the middle ----------
function aiLane(r, a, dt, lat) {
  const bend = CURV[idw(r.idx + 40)];
  // his own line with a slow sway, through bends more on the inside
  let to = a.line * 0.8 + Math.sin(RACE.t * a.wf + a.ph) * 1.8;
  to -= Math.sign(bend) * Math.min(1, Math.abs(bend) * 70) * a.inside;
  to = aiMistake(a, dt, lat, bend) ?? to;
  const goal = aiGoal(r, a, lat);
  const past = aiOvertake(r, a, dt, lat);
  to = goal ?? past ?? to;
  if (Math.random() < a.sight) to = aiDodge(r, lat, to);
  to = TRACK.aiLane(r, a, lat, to);
  // a trap in his hand: drop it on the line of the one behind
  if (AI_TRAPS.includes(r.item) && r.roll <= 0) {
    const behind = racers.find(q => q !== r && r.prog - q.prog > 3 && r.prog - q.prog < 26);
    if (behind) to = latOf(behind);
  }
  return Math.max(-W + 0.8, Math.min(W - 0.8, to));
}

// now and then he comes out of a bend too wide, for a second or two
function aiMistake(a, dt, lat, bend) {
  if (a.wide > 0) {
    a.wide -= dt;
    return a.wideO;
  }
  if (Math.random() < dt * a.err) {
    a.wide = 0.8 + Math.random() * 1.2;
    const side = Math.sign(bend) || 1;
    a.wideO = Math.max(-W + 0.5, Math.min(W - 0.5, lat + side * (4 + Math.random() * 3)));
  }
  return null;
}

// the item box, boost pad or ramp ahead that he goes for; he makes up his mind once for each of them
function aiGoal(r, a, lat) {
  let goal = null;
  if (!r.item2 && r.roll <= 0)
    for (const row of ROWS) {
      if (!aiAhead(r, row, 6, 80)) continue;
      if (a.boxRow !== row) {
        a.boxRow = row;
        a.boxGo = Math.random() < a.boxSkill;
        aiPickBox(a, row, lat);
      }
      if (a.boxGo) goal = a.boxO;
    }
  if (goal !== null) return goal;
  for (const pad of SEC.pads) {
    if (!aiAhead(r, pad.i, 8, 90)) continue;
    if (a.padI !== pad.i) {
      a.padI = pad.i;
      a.padGo = Math.random() < a.padSkill;
    }
    if (a.padGo) goal = pad.o;
  }
  if (goal !== null) return goal;
  for (const ramp of SEC.ramps) {
    if (!aiAhead(r, ramp.i0, 4, 110)) continue;
    if (a.rampI !== ramp.i0) {
      a.rampI = ramp.i0;
      a.rampGo = Math.random() < a.rampSkill;
    }
    if (a.rampGo) goal = (ramp.o0 + ramp.o1) / 2;
  }
  return goal;
}

// one of the nearer boxes of the row that is there right now
function aiPickBox(a, row, lat) {
  let best = 1e9;
  for (const b of boxes) {
    if (b.i !== row || b.t > 0) continue;
    const far = Math.abs(b.o - lat) + Math.random() * 2.5;
    if (far < best) {
      best = far;
      a.boxO = b.o;
    }
  }
}

// somebody right in front of him: past on the free side
function aiOvertake(r, a, dt, lat) {
  if (a.pass > 0) {
    a.pass -= dt;
    return a.passO;
  }
  for (const q of racers) {
    const gap = q.prog - r.prog;
    if (q === r || gap <= 0 || gap >= 9) continue;
    const his = latOf(q);
    if (Math.abs(his - lat) >= 1.9) continue;
    const side = his > lat ? -1 : 1;
    const free = his + side * 2.8;
    a.passO = Math.abs(free) < W - 1 ? free : his - side * 2.8;
    a.pass = 1.2;
    return a.passO;
  }
  return null;
}

// around what he sees on the road: residents of the track and traps of the others
function aiDodge(r, lat, to) {
  const lane = TRACK.aiDodge(r, lat, to);
  for (const t of traps) {
    if (t.state !== 'set' || t.owner === r) continue;
    const { x, z } = t.mesh.position;
    const i = nearestXZ(x, z, r.idx);
    if (!aiAhead(r, i, 3, 55)) continue;
    const trap = (x - P[i].x) * NL[i].x + (z - P[i].z) * NL[i].z;
    if (Math.abs(trap - lane) < 2.2) return trap + (lane > trap ? 2.7 : -2.7);
  }
  return lane;
}

// ---------- steering: + is left, like lat ----------
function aiSteer(r, a, lat, to) {
  const p = at(r.idx + 16 + Math.round(r.spd * 0.3), to);
  const off = wrap(Math.atan2(p.x - r.x, p.z - r.z) - r.vh);
  let steer = aiLimit(off * 2.6 + (Math.random() - 0.5) * 0.08);
  // a Ringkugel flies straight: on straighter parts he lines up on a rival before he throws
  if (r.item === 'gball' && r.roll <= 0 && a.useT <= 0 && Math.abs(CURV[idw(r.idx + 20)]) < 1 / 160)
    steer = aiLineUp(r, lat, steer);
  // close to a wall: away from it
  if (Math.abs(lat) > WL[r.idx] - 2.6) steer = aiLimit(steer - Math.sign(lat) * 0.7);
  return steer;
}

// rivals a thrown ball can reach: how far, and how far beside his nose
const aiInReach = (r, far) =>
  racers
    .filter(q => q !== r && !q.fin)
    .map(q => ({
      far: Math.hypot(q.x - r.x, q.z - r.z),
      angle: wrap(Math.atan2(q.x - r.x, q.z - r.z) - r.h)
    }))
    .filter(t => t.far > 7 && t.far < far);

// never further towards an edge that is already close
function aiLineUp(r, lat, steer) {
  let nearest = null;
  for (const t of aiInReach(r, 38)) if (Math.abs(t.angle) < 0.45 && (!nearest || t.far < nearest.far)) nearest = t;
  if (!nearest) return steer;
  const aimed = aiLimit(steer * 0.35 - nearest.angle * 3.2);
  return Math.abs(lat) > W - 3.5 && aimed * lat > 0 ? steer : aimed;
}

// ---------- drift, beetle, trick ----------
// drift turbos in real bends only, in the direction of the bend
function aiDrift(r, a, dt, wish) {
  const bend = CURV[idw(r.idx + 25)];
  a.driftCool -= dt;
  if (a.drift > 0) {
    a.drift -= dt;
    wish.drift = true;
    if (a.drift > a.driftLen - 0.3) wish.steer = -Math.sign(a.dSign) * 0.7;
    if (Math.abs(bend) < 1 / 200 && a.drift < a.driftLen - 1) a.drift = 0;
  } else if (
    a.driftCool <= 0 &&
    !a.boxGo &&
    r.spd > 26 &&
    r.stun <= 0 &&
    Math.abs(bend) > 1 / 110 &&
    r.ground &&
    TRACK.aiDrift(r.idx)
  ) {
    a.dSign = Math.sign(bend);
    a.driftLen = a.drift = 2.4 + Math.random() * 2.6;
    a.driftCool = 2 + Math.random() * 3.5;
    wish.drift = true;
    wish.steer = -a.dSign * 0.7;
  }
}

// a mirror beetle on board: after a moment of surprise hard left, hard right ... beside an open edge at once
function aiShakeOff(r, a, dt, wish) {
  if (!(r.invert > 0)) {
    a.bug = 0;
    return;
  }
  a.bug = (a.bug || 0) + dt;
  if (a.bug <= (EDGE.near(r.idx) ? 0.2 : 1.3) + a.react) return;
  wish.steer = Math.floor(a.bug / 0.2) % 2 ? 1 : -1;
  wish.drift = false;
}

// tricks off ramps (they give a landing boost), but not always: a.trickWait = when, -1 = not this time
function aiTrick(r, a) {
  if (r.ground) a.trickWait = 0;
  if (!r.air || r.trick || r.airT <= 0.06) return false;
  if (a.trickWait === 0) a.trickWait = Math.random() < a.trickSkill ? 0.05 + Math.random() * 0.15 : -1;
  return a.trickWait > 0 && r.airT > a.trickWait;
}

// ---------- items: each one has its moment ----------
// how long he keeps a new item at least and how much longer at most (s); for the hammer aiBlock decides alone
const AI_WAIT = { turbo: [0.3, 1.7], oil: [8, 7], mine: [8, 7], fakebox: [6, 8], gball: [0.8, 2], double: [2, 6] };
function aiArm(r, item) {
  r.ai.hamAt = null;
  if (item === 'hammer') return;
  const [least, more] = AI_WAIT[item] ?? [0.5, 1.8];
  r.ai.useT = least + Math.random() * more;
}
// a.useT runs down from there, ready = it is over
function aiUseNow(r, a, dt, lat) {
  const ready = a.useT <= 0;
  const moment = AI_MOMENT[r.item];
  return moment ? moment(r, a, ready, dt, lat) : ready;
}
const AI_MOMENT = {
  oil: aiDrop,
  mine: aiDrop,
  fakebox: aiDrop,
  double: (r, a, ready) => ready || !!r.inc,
  curse: (r, a, ready) => ready && r.place !== 1,
  rball: (r, a, ready) => ready && !!aheadOf(r),
  beetle: (r, a, ready) => ready && !!aheadOf(r),
  // the grabber waits a while for somebody who has something to steal
  hook(r, a, ready) {
    const q = aheadOf(r);
    return ready && !!q && q.prog - r.prog < 30 && (!!q.item || a.useT < -5);
  },
  turbo: aiCapsule,
  turbo3: aiCapsule,
  hammer: aiBlock,
  gball: (r, a, ready) =>
    (ready && aiInReach(r, 34).some(t => Math.abs(t.angle) < 0.07 + Math.random() * 0.06)) || a.useT < -6
};

// traps: soon after somebody has come close behind
function aiDrop(r, a, ready, dt) {
  const close = q => q !== r && r.prog - q.prog > 3 && r.prog - q.prog < 18;
  const tempted = racers.some(q => close(q) && Math.random() < dt * 1.2);
  return ready || tempted;
}

// Turbo-Kapsel: on a straight with a free line ahead; after four seconds of waiting anywhere
function aiCapsule(r, a, ready, dt, lat) {
  if (!ready || a.useT <= -4) return ready;
  const curvy = Math.abs(CURV[idw(r.idx + 30)]) > 1 / 70;
  const inTheWay = q => q !== r && q.prog > r.prog && q.prog - r.prog < 14 && Math.abs(latOf(q) - lat) < 2.2;
  return !curvy && !racers.some(inTheWay);
}

// the hammer knocks a flying item away: mostly in time, sometimes too early or too late
function aiBlock(r, a) {
  const inc = r.inc;
  const window = inc && PRJ[inc.type].hw;
  if (!(window > 0)) return false;
  if (a.hamFor !== inc.p) {
    a.hamFor = inc.p;
    const luck = Math.random();
    if (luck < 0.8) a.hamAt = 0.14 + Math.random() * (window + 0.12) + a.react * 0.2;
    else if (luck < 0.9) a.hamAt = window + 0.45 + Math.random() * 0.3;
    else a.hamAt = Math.random() * 0.05;
  }
  return inc.t <= a.hamAt;
}
