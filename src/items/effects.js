// ---------- the special items: use, flight, effect, clean-up ----------
const fxM = {
  holo: new T.MeshBasicMaterial({
    color: '#5ff2ff',
    transparent: true,
    opacity: 0.35,
    blending: T.AdditiveBlending,
    depthWrite: false
  }),
  hose: new T.MeshStandardMaterial({ color: '#c98f3a', roughness: 0.4, metalness: 0.7 })
};
const fxG = { hose: new T.CylinderGeometry(0.09, 0.09, 1, 10, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2) };
// v23.5: the beetle sits with its underside on the rear of the target's kart/bike
const BR = new T.Vector3();
const BUG_BACK = 1.25;
const BUG_UP = 0.85;
function bugRear(v, t) {
  return v.set(t.x - Math.sin(t.h) * BUG_BACK, t.ey + t.y + BUG_UP, t.z - Math.cos(t.h) * BUG_BACK);
}
// v24.7 final approach of the homing items: straight at the target at constant speed (always faster than the kart,
// never trailing behind it); o.t / o.ft = time to impact
function homeTo(p, to, v, dt, o, key = 't') {
  const dx = to.x - p.x;
  const dy = to.y - p.y;
  const dz = to.z - p.z;
  const L = Math.hypot(dx, dy, dz);
  const s = v * dt;
  if (L <= s + 0.9) {
    p.copy(to);
    o[key] = 0;
  } else {
    p.x += (dx / L) * s;
    p.y += (dy / L) * s;
    p.z += (dz / L) * s;
    o[key] = (L - 0.9) / v;
  }
}
const X16 = []; // flying v16 items: boomerang, barrel, beetle, hook, curse
const IDUR = { double: 7, beetle: 5, curse: 8, weather: 5 };
// one hit event for pose, minimap, sound and gems (gems are inside hitRacer); blocked hits give no reaction at all
function hitEv(v, by) {
  v.mmWob = 0.6;
  v.react = { k: 'flinch', t: 0.5 };
  if (by && by !== v && !by.fin && !(by.react && by.react.k === 'flinch' && by.react.t > 0))
    by.react = { k: 'cheer', t: 0.9 };
  if (by && by.me && !v.me && !(hitEv.cd > RACE.t)) {
    hitEv.cd = RACE.t + 0.5;
    beep(1320, 0.09, 0.05);
    setTimeout(() => beep(1760, 0.12, 0.05), 90);
  }
  if (window.__hitLog) window.__hitLog.push([RACE.t, v.id, by ? by.id : -1]);
}
// effect without a spin (mirror beetle, horn push): same blocking rules as an item hit, same event, no gem loss
function affect(v, by) {
  if (prot(v) || v.fin || v.fall) return false;
  hitEv(v, by);
  return true;
}
function decoyHit(r) {
  if (!(r.decoy > 0) || Math.random() >= 0.3) return false;
  r.decoy = 0;
  if (r.me || dist2(r, st) < 2500) {
    shatter(v3(r.x + 1.6, r.ey + r.y + 1, r.z), '#5ff2ff');
    sfx('pop');
  }
  if (r.me) flash('Doppel-Ich hat es abgefangen!', '#9ff3ff');
  return true;
}
function srDone(d) {
  RACE.srBusy = d + 20;
}
function use16(r, it) {
  const me = r.me;
  const near = me || dist2(r, st) < 900;
  switch (it) {
    case 'turbo3':
      r.boost = Math.max(r.boost, 1.05);
      r.bMul = 1.38;
      r.bCol = '#2fe0c8';
      r.kick = 0.35;
      if (me) sfx('turbo', 'item');
      r.icount = (r.icount || 3) - 1;
      if (r.icount > 0) {
        r.item = 'turbo3';
        if (me) hudItem();
        else r.ai.useT = 1 + Math.random() * 1.5;
      }
      break;
    case 'double':
      r.decoy = IDUR.double;
      if (near) sfx('shield');
      break;
    case 'fakebox':
      throwTrap(r, it);
      break;
    case 'beetle': {
      const tg = aheadOf(r);
      if (!tg) break;
      const m = itemModel('beetle');
      S.add(m);
      m.position.set(r.x, r.ey + r.y + 1.6, r.z);
      X16.push({
        k: 'beetle',
        owner: r,
        target: tg,
        m,
        prog: r.prog + 5,
        lat: latOf(r),
        phase: 'fly',
        t: 0,
        from: new T.Vector3(),
        s0: m.position.clone(),
        v: Math.max(72, r.spd + 24)
      });
      if (near || tg.me) sfx('use_beetle');
      if (me) flash('Spiegelkäfer auf ' + tg.name + '!', '#9ff3e0');
      break;
    }
    case 'hook': {
      const tg = aheadOf(r);
      if (!tg) break;
      const m = new T.Mesh(fxG.hose, fxM.hose);
      m.frustumCulled = false;
      S.add(m);
      X16.push({ k: 'hook', owner: r, target: tg, m, phase: 'final', t: 0 });
      if (near || tg.me) sfx('use_hook');
      break;
    }
    case 'curse': {
      const tg = standings().find(q => q !== r && !q.fin);
      if (!tg) break;
      const m = itemModel('curse');
      S.add(m);
      m.position.set(tg.x, tg.ey + tg.y + CURSE_HEAD, tg.z);
      m.scale.setScalar(0.01);
      RACE.cChain = new Set([r.id, tg.id]);
      X16.push({ k: 'curse', owner: r, target: tg, m, phase: 'final', t: PRJ.curse.fin });
      RACE.srBusy = 999;
      sfx('use_curse');
      flash('Königsfluch auf ' + tg.name + '!', '#e0b3ff');
      break;
    }
    case 'weather':
      RACE.rain = IDUR.weather;
      RACE.rainBy = r;
      srDone(IDUR.weather);
      sfx('use_weather');
      flash(me ? 'Wetterumschwung: nur du hast Grip!' : 'Regen! Weniger Grip', '#9fb8ff');
      break;
  }
}
// flights of the new items; called once per step after the other projectiles
function step16(dt) {
  for (let i = X16.length - 1; i >= 0; i--) {
    const o = X16[i];
    o.t += dt;
    let dead = false;
    if (o.k === 'beetle') {
      const tg = o.target;
      itemMove(o.m, o.t);
      if (o.phase === 'ride') {
        if (!(tg.invert > 0) || tg.fall || tg.fin) {
          dead = true;
          if (dist2(tg, st) < 2500) burst(o.m.position, '#2a8f86');
        } else {
          bugRear(o.m.position, tg);
          o.m.rotation.y = tg.h;
          o.m.position.y += Math.sin(o.t * 9) * 0.04;
        }
      } else if (!tg || tg.fin) {
        dead = true;
      } else if (o.phase === 'fly') {
        o.prog += o.v * dt;
        const gap = tg.prog - o.prog;
        o.lat += (latOf(tg) - o.lat) * Math.min(1, dt * 3);
        const fi = ((((o.prog % LEN) + LEN) % LEN) / LEN) * N;
        const j = Math.floor(fi);
        o.m.position.copy(at(j, o.lat, 1.8));
        // v24.7 leaves the kart straight ahead, never behind it
        if (o.t < 0.2) o.m.position.lerpVectors(o.s0, o.m.position, o.t / 0.2);
        o.m.rotation.y = yawAt(j);
        if (gap < 26) {
          o.phase = 'final';
          o.t = 0;
          o.ft = PRJ.beetle.fin;
          o.from.copy(o.m.position);
        }
      } else {
        bugRear(BR, tg);
        homeTo(o.m.position, BR, o.v, dt, o, 'ft');
        o.m.rotation.y += (tg.h - o.m.rotation.y) * Math.min(1, dt * 6);
        if (o.ft <= 0) {
          if (!decoyHit(tg) && affect(tg, o.owner)) {
            tg.invert = IDUR.beetle;
            tg.invN = 0;
            tg.invS = 0;
            o.phase = 'ride';
            o.t = 0;
            if (tg.me) {
              sfx('hit');
              flash('Spiegelkäfer! Lenkung vertauscht: schnell hin und her schütteln', '#9ff3e0');
            }
          } else {
            dead = true;
            if (dist2(tg, st) < 2500) burst(o.m.position, '#2a8f86');
          }
        }
      }
    } else if (o.k === 'hook') {
      const w = o.owner;
      const tg = o.target;
      if (tg.fin || w.fin || w.fall || tg.fall) {
        dead = true;
      } else {
        const tl = PRJ.hook.fin - o.t;
        const sx = Math.sin(w.vh);
        const cz = Math.cos(w.vh);
        // v24.6 Greifarm (v24.7: from the kart front): the arm leaves the kart, the hose grows towards the rider ahead
        // (claw head at its tip), the claw closes, hose and claw are pulled back
        const a = v3(w.x + sx * 1.7, w.ey + w.y + 1, w.z + cz * 1.7);
        const b = v3(tg.x, tg.ey + tg.y + 1.2, tg.z);
        if (tl > 0) o.b = b;
        else b.copy(o.b || b);
        const d = a.distanceTo(b);
        const u = -tl;
        const ez = x => {
          x = Math.max(0, Math.min(1, x));
          return x * x * (3 - 2 * x);
        };
        const ext = tl > 0 ? ez(o.t / 0.45) : 1 - ez((u - 0.15) / 0.3);
        const len = Math.max(0.1, d * ext);
        if (!o.h) {
          o.h = itemModel('hook');
          S.add(o.h);
        }
        o.m.position.copy(a);
        o.m.lookAt(b);
        o.m.scale.set(1, 1, Math.max(0.1, len - 0.5));
        o.h.position.copy(a).lerp(b, len / d);
        o.h.lookAt(b);
        itemMove(o.h, o.t, u > 0 ? Math.max(0, 1 - u / 0.12) : 1);
        o.left = tl;
        if (tl <= 0 && !o.done) {
          o.done = true;
          if (!decoyHit(tg) && affect(tg, w)) {
            const k = tg.item && tg.roll <= 0 ? tg.item : null;
            if (k) {
              const n = tg.icount;
              tg.item = null;
              tg.icount = 0;
              if (tg.me) {
                hudItem();
                flash(w.name + ' hat dein Item geklaut!', '#ff9a8a');
              }
              if (w.roll <= 0 && grant(w, k, k === 'turbo3' ? Math.max(1, n) : 0) && w.me) {
                hudItem();
                sfx('lock');
              }
            }
            w.spd = Math.min(w.spd + 6, MAX * 1.15);
            if (dist2(w, st) < 2500) {
              sfx('clang');
              for (let q = 0; q < 6; q++) trailFx(FXP.lerpVectors(a, b, q / 6), '#7fffd0');
            }
          }
        }
        if (u > 0.45) dead = true;
      }
    } else if (o.k === 'curse') {
      const tg = o.target;
      if (o.phase === 'ride') {
        if (!(tg.curse > 0) || tg.fin) {
          dead = true;
          srDone(0);
        } else {
          if (o.on !== tg) {
            o.on = tg;
          }
          o.m.scale.setScalar(1);
          o.m.position.set(tg.x, tg.ey + tg.y + CURSE_HEAD + Math.sin(o.t * 3) * 0.18, tg.z);
          o.m.rotation.y += dt * 2;
        }
      } else if (tg.fin) {
        dead = true;
        srDone(0);
      } else {
        o.ft = (o.ft ?? PRJ.curse.fin) - dt;
        o.left = o.ft;
        const k = 1 - Math.max(0, o.ft) / PRJ.curse.fin;
        const e = k * k * (3 - 2 * k);
        o.m.position.set(tg.x, tg.ey + tg.y + CURSE_HEAD, tg.z);
        o.m.scale.setScalar(0.36 + 0.64 * e);
        o.m.rotation.y += dt * 6; // v24.7 teleport: pops up above the target at once
        if (o.ft <= 0) {
          if (affect(tg, o.owner)) {
            tg.curse = IDUR.curse;
            o.phase = 'ride';
            o.target = tg;
            sfx('boom');
            if (tg.me) flash('Königsfluch: schwer und langsamer. Ramm jemanden, um ihn loszuwerden!', '#e0b3ff');
          } else {
            dead = true;
            srDone(0);
            if (dist2(tg, st) < 2500) shatter(o.m.position, '#b34dff');
          }
        }
      }
    }
    if (dead) {
      S.remove(o.m);
      if (o.h) S.remove(o.h);
      X16.splice(i, 1);
    }
  }
  // v21.2 trails: comet rainbow, Spürkugel red sparks, drone blue glints
  for (const r of racers) if (r.cap > 0 && dice() < 0.8) cometFx(r);
  for (const b of balls)
    if (inView(b.m.position, 60)) trailFx(b.m.position, b.type === 'gball' ? '#5cf07a' : '#ff6a5a');
  for (const d of drones) if (dice() < 0.6 && inView(d.mesh.position, 60)) trailFx(d.mesh.position, '#7fd0ff');
  // the curse jumps to whoever the cursed rider bumps (crown follows: the ride object reads the new target)
  if (RACE.rain > 0) {
    RACE.rain -= dt;
    if (RACE.rain <= 0) RACE.rainBy = null;
  }
  if (RACE.srBusy > 0 && RACE.srBusy < 900) RACE.srBusy -= dt;
}
const CURSE_HEAD = 3.3; // v24.7 crown floats above rider and vehicle (height above the ground point)
function passCurse(a, b) {
  if (!(a.curse > 0) || b.curse > 0 || a.cCd > RACE.t || b.fin || RACE.cChain?.has(b.id)) return;
  RACE.cChain?.add(b.id);
  b.curse = a.curse;
  a.curse = 0;
  b.cCd = RACE.t + 1;
  const o = X16.find(x => x.k === 'curse' && x.target === a);
  if (o) o.target = b;
  if (a.me || b.me) {
    sfx('clang');
    flash(a.me ? 'Fluch weitergegeben!' : 'Du hast den Königsfluch!', '#e0b3ff');
  }
}
