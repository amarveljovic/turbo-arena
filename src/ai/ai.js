// ---------- AI: medium. own lines, pads/ramps by choice, dodges what it sees, sometimes errs ----------
function aiCtl(r, dt) {
  const a = r.ai;
  a.t += dt;
  const lat = latOf(r);
  let to = a.line * 0.8 + Math.sin(RACE.t * a.wf + a.ph) * 1.8;
  const cA = CURV[idw(r.idx + 40)];
  to -= Math.sign(cA) * Math.min(1, Math.abs(cA) * 70) * a.inside;
  if (a.wide > 0) {
    a.wide -= dt;
    to = a.wideO;
  } else if (Math.random() < dt * a.err) {
    a.wide = 0.8 + Math.random() * 1.2;
    const sd = Math.sign(cA) || 1;
    a.wideO = Math.max(-W + 0.5, Math.min(W - 0.5, lat + sd * (4 + Math.random() * 3)));
  }
  let fixed = false;
  if (!r.item2 && r.roll <= 0)
    for (const row of ROWS) {
      const d = idw(row - r.idx);
      if (d > 6 && d < 80) {
        if (a.boxRow !== row) {
          a.boxRow = row;
          a.boxGo = Math.random() < a.boxSkill;
          let best = 1e9;
          for (const b of boxes)
            if (b.i === row && b.t <= 0) {
              const e = Math.abs(b.o - lat) + Math.random() * 2.5;
              if (e < best) {
                best = e;
                a.boxO = b.o;
              }
            }
        }
        if (a.boxGo) {
          to = a.boxO;
          fixed = true;
        }
      }
    }
  if (!fixed)
    for (const pd of SEC.pads) {
      const d = idw(pd.i - r.idx);
      if (d > 8 && d < 90) {
        if (a.padI !== pd.i) {
          a.padI = pd.i;
          a.padGo = Math.random() < a.padSkill;
        }
        if (a.padGo) {
          to = pd.o;
          fixed = true;
        }
      }
    }
  if (!fixed)
    for (const rm of SEC.ramps) {
      const d = idw(rm.i0 - r.idx);
      if (d > 4 && d < 110) {
        if (a.rampI !== rm.i0) {
          a.rampI = rm.i0;
          a.rampGo = Math.random() < a.rampSkill;
        }
        if (a.rampGo) {
          to = (rm.o0 + rm.o1) / 2;
          fixed = true;
        }
      }
    }
  // overtaking: pick the free side of a rider just ahead
  if (a.pass > 0) {
    a.pass -= dt;
    if (!fixed) to = a.passO;
  } else {
    for (const q of racers) {
      if (q === r) continue;
      const dd = q.prog - r.prog;
      if (dd > 0 && dd < 9) {
        const ql = latOf(q);
        if (Math.abs(ql - lat) < 1.9) {
          const side = ql > lat ? -1 : 1;
          const o = ql + side * 2.8;
          a.passO = Math.abs(o) < W - 1 ? o : ql - side * 2.8;
          a.pass = 1.2;
          if (!fixed) to = a.passO;
          break;
        }
      }
    }
  }
  // dodge visible obstacles: residents and traps on the line
  if (Math.random() < a.sight) {
    to = TRACK.aiDodge(r, lat, to);
    for (const t of traps) {
      if (t.state !== 'set' || t.owner === r) continue;
      const ti = nearestXZ(t.mesh.position.x, t.mesh.position.z, r.idx);
      const d = idw(ti - r.idx);
      if (d > 3 && d < 55) {
        const n = NL[ti];
        const tl = (t.mesh.position.x - P[ti].x) * n.x + (t.mesh.position.z - P[ti].z) * n.z;
        if (Math.abs(tl - to) < 2.2) {
          to = tl + (to > tl ? 2.7 : -2.7);
          break;
        }
      }
    }
  }
  to = TRACK.aiLane(r, a, lat, to);
  // traps: drop them on the follower's line
  if ((r.item === 'oil' || r.item === 'mine' || r.item === 'fakebox') && r.roll <= 0) {
    for (const q of racers) {
      const dd = r.prog - q.prog;
      if (q !== r && dd > 3 && dd < 26) {
        to = latOf(q);
        break;
      }
    }
  }
  to = Math.max(-W + 0.8, Math.min(W - 0.8, to));
  const j = r.idx + 16 + Math.round(r.spd * 0.3);
  const tp = at(j, to);
  const e = wrap(Math.atan2(tp.x - r.x, tp.z - r.z) - r.vh);
  let steer = Math.max(-1, Math.min(1, e * 2.6 + (Math.random() - 0.5) * 0.08));
  let drift = false;
  // Ringkugel: line the bike up on a rider ahead before throwing
  // (only on straighter parts, and never further towards an edge that is already close: aiming used to pin riders to
  // the tunnel wall)
  if (r.item === 'gball' && r.roll <= 0 && a.useT <= 0 && Math.abs(CURV[idw(r.idx + 20)]) < 1 / 160) {
    let best = null;
    let bd = 1e9;
    for (const q of racers) {
      if (q === r || q.fin) continue;
      const dx = q.x - r.x;
      const dz = q.z - r.z;
      const d = Math.hypot(dx, dz);
      if (d > 7 && d < 38) {
        const ang = wrap(Math.atan2(dx, dz) - r.h);
        if (Math.abs(ang) < 0.45 && d < bd) {
          bd = d;
          best = ang;
        }
      }
    }
    if (best !== null) {
      const s2 = Math.max(-1, Math.min(1, steer * 0.35 - best * 3.2));
      if (!(Math.abs(lat) > W - 3.5 && s2 * lat > 0)) steer = s2;
    }
  }
  // close to a wall: steer away from it (steer > 0 is left, lat > 0 is the left side)
  if (Math.abs(lat) > WL[r.idx] - 2.6) steer = Math.max(-1, Math.min(1, steer - Math.sign(lat) * 0.7));
  // drift-turbos in real bends only, in the bend's direction
  const cD = CURV[idw(r.idx + 25)];
  a.driftCool -= dt;
  if (a.drift > 0) {
    a.drift -= dt;
    drift = true;
    if (a.drift > a.driftLen - 0.3) steer = -Math.sign(a.dSign) * 0.7;
    if (Math.abs(cD) < 1 / 200 && a.drift < a.driftLen - 1) a.drift = 0;
  } else if (
    a.driftCool <= 0 &&
    !a.boxGo &&
    r.spd > 26 &&
    r.stun <= 0 &&
    Math.abs(cD) > 1 / 110 &&
    r.ground &&
    TRACK.aiDrift(r.idx)
  ) {
    a.dSign = Math.sign(cD);
    a.driftLen = a.drift = 2.4 + Math.random() * 2.6;
    a.driftCool = 2 + Math.random() * 3.5;
    drift = true;
    steer = -a.dSign * 0.7;
  }
  // mirror beetle on board: after a moment of surprise it is shaken off (hard left, hard right ...), beside an open
  // edge at once
  if (r.invert > 0) {
    a.bug = (a.bug || 0) + dt;
    if (a.bug > (EDGE.near(r.idx) ? 0.2 : 1.3) + a.react) {
      steer = Math.floor(a.bug / 0.2) % 2 ? 1 : -1;
      drift = false;
    }
  } else {
    a.bug = 0;
  }
  // tricks off ramps (landing boost) — not always
  if (r.air && !r.trick && r.airT > 0.06) {
    if (a.trickWait === 0) a.trickWait = Math.random() < a.trickSkill ? 0.05 + Math.random() * 0.15 : -1;
    if (a.trickWait > 0 && r.airT > a.trickWait) {
      return { steer: 0, drift: false, gas: true, trick: true };
    }
  }
  if (r.ground) a.trickWait = 0;
  // items
  if (r.item && r.stun <= 0) {
    const k = r.item;
    a.useT -= dt;
    let use = a.useT <= 0;
    if (k === 'oil' || k === 'mine' || k === 'fakebox') {
      for (const q of racers) {
        const dd = r.prog - q.prog;
        if (q !== r && dd > 3 && dd < 18 && Math.random() < dt * 1.2) {
          use = true;
          break;
        }
      }
    }
    const inc = r.inc;
    if (k === 'double' && inc) use = true;
    if (k === 'curse' && r.place === 1) use = false;
    if (k === 'hook') {
      const q = aheadOf(r);
      use = use && !!q && q.prog - r.prog < 30 && (!!q.item || a.useT < -5);
    }
    // Turbo-Kapsel: on a straight, with a free line ahead; in the tunnel wait if the line is blocked
    if ((k === 'turbo' || k === 'turbo3') && use) {
      const curvy = Math.abs(CURV[idw(r.idx + 30)]) > 1 / 70;
      let blocked = false;
      for (const q of racers) {
        if (q === r) continue;
        const dd = q.prog - r.prog;
        if (dd > 0 && dd < 14 && Math.abs(latOf(q) - lat) < 2.2) blocked = true;
      }
      if ((curvy || blocked) && a.useT > -4) use = false;
    }
    if (k === 'hammer') {
      use = false;
      if (inc && PRJ[inc.type].hw > 0) {
        if (a.hamFor !== inc.p) {
          a.hamFor = inc.p;
          const hw = PRJ[inc.type].hw;
          const x = Math.random();
          a.hamAt =
            x < 0.8
              ? 0.14 + Math.random() * (hw + 0.12) + a.react * 0.2
              : x < 0.9
                ? hw + 0.45 + Math.random() * 0.3
                : Math.random() * 0.05;
        }
        if (inc.t <= a.hamAt) use = true;
      }
    }
    if (k === 'gball') {
      const ready = a.useT <= 0;
      use = false;
      if (ready)
        for (const q of racers) {
          if (q === r || q.fin) continue;
          const dx = q.x - r.x;
          const dz = q.z - r.z;
          const d = Math.hypot(dx, dz);
          if (d > 7 && d < 34) {
            const ang = Math.abs(wrap(Math.atan2(dx, dz) - r.h));
            if (ang < 0.07 + Math.random() * 0.06) {
              use = true;
              break;
            }
          }
        }
      if (a.useT < -6) use = true;
    }
    if (k === 'rball' || k === 'beetle') use = use && !!aheadOf(r);
    if (use) useItem(r);
  }
  return { steer, drift, gas: true };
}
