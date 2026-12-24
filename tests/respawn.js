// node tests/respawn.js   Sturz und Bergung an der Glockenbrücke (Kronenring).
// Links und rechts von der Brücke fallen (Vollgas, voll nach außen): genau eine Bergung nach gut 2 s, auf der Brücke in Fahrtrichtung, Runde
// und Platz laufen weiter. Schlussrampe und Sprung über den Graben: keine Bergung. Danach wird die Runde normal beendet.
// Soll: "ALLE BESTANDEN".
(async () => {
  const { p, close } = await require('./lib/spiel').open();
  const res = await p.evaluate(() => {
    const G = window.__G,
      dt = 1 / 60,
      out = [];
    const ok = (name, c, info) => out.push([c ? 'OK  ' : 'FAIL', name, info === undefined ? '' : JSON.stringify(info)]);
    const S = G.SEC,
      wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
    function fresh() {
      G.reset();
      G.RACE.wait = false;
      G.RACE.go = true;
      G.RACE.cd = 0;
      G.racers.forEach(r => (r.go = true));
      G.racers.forEach((r, k) => {
        if (!r.me) {
          const q = G.at(300 + k * 25, 0);
          r.x = q.x;
          r.z = q.z;
          r.idx = 300 + k * 25;
          r.item = null;
          r.pLat = undefined;
        }
      });
    }
    function place(r, i0, lat0, v) {
      const q = G.at(i0, lat0);
      Object.assign(r, {
        x: q.x,
        z: q.z,
        idx: i0,
        spd: v,
        y: 0,
        vy: 0,
        ground: true,
        air: false,
        slip: 0,
        yr: 0,
        steer: 0,
        prevDrift: false,
        pLat: undefined,
        dDir: 0,
        dT: 0,
        boost: 0,
        item: null,
        stun: 0,
        recover: 0,
        prevPr: i0 / G.N,
        cp: true
      });
      r.vh = r.h = G.yawAt(i0);
      r.ey = G.EL[i0];
    }
    const hold = (r, tgt) => {
      const lat = G.latOf(r),
        he = wrap(r.vh - G.yawAt(r.idx + 6));
      return Math.max(-1, Math.min(1, (Math.max(-0.3, Math.min(0.3, (tgt - lat) * 0.06)) - he) * 5));
    };
    const quiet = () => {
      for (const r of G.racers)
        if (!r.me) {
          r.item = null;
          r.roll = 0;
        }
    };
    // pushes outwards along the open edge until he finds a gap between the posts (they are solid): several places to start from, the first fall counts
    const mid = Math.round((S.bridge0 + S.bridge1) / 2);
    const fallFrom = (side, i0) => {
      fresh();
      const st = G.st;
      place(st, i0, side * 6, 30);
      const q = {
        st,
        lap0: st.lap,
        falls0: st.falls || 0,
        resp0: st.respawns || 0,
        tFall: null,
        tResp: null,
        snap: null
      };
      let t = 0;
      for (let k = 0; k < 6 * 60; k++) {
        G.inp.steer = st.fall || q.tResp !== null ? hold(st, 0) : t < 1.6 || (q.tFall === null && t < 3.5) ? side : 0;
        G.inp.gas = true;
        G.inp.drift = false;
        quiet();
        const wasFall = st.fall;
        G.step(dt);
        t += dt;
        if (!wasFall && st.fall && q.tFall === null) q.tFall = t;
        if (wasFall && !st.fall && q.tResp === null) {
          q.tResp = t;
          q.snap = {
            idx: st.idx,
            el: +G.EL[st.idx].toFixed(1),
            lat: +G.latOf(st).toFixed(1),
            heading: +Math.abs(wrap(st.vh - G.yawAt(st.idx))).toFixed(2),
            y: +st.y.toFixed(2),
            ground: st.ground
          };
        }
      }
      return q;
    };
    for (const side of [1, -1]) {
      let q = null;
      for (const back of [40, 46, 52, 34, 58]) {
        q = fallFrom(side, mid - back);
        if (q.tFall !== null) break;
      }
      const { st, lap0, falls0, resp0, tFall, tResp, snap } = q;
      ok(
        (side > 0 ? 'links' : 'rechts') + ': genau ein Respawn nach ~2 s',
        (st.falls || 0) - falls0 === 1 &&
          (st.respawns || 0) - resp0 === 1 &&
          tResp - tFall > 1.8 &&
          tResp - tFall < 2.3,
        {
          falls: (st.falls || 0) - falls0,
          respawns: (st.respawns || 0) - resp0,
          secs: tResp && +(tResp - tFall).toFixed(2)
        }
      );
      ok(
        (side > 0 ? 'links' : 'rechts') + ': auf der Brücke (richtige Ebene), in Fahrtrichtung',
        snap && snap.el > 10 && Math.abs(snap.lat) < G.W && snap.heading < 0.05 && snap.ground,
        snap
      );
      ok((side > 0 ? 'links' : 'rechts') + ': fährt danach normal weiter', st.spd > 30 && !st.fall, {
        spd: +st.spd.toFixed(1),
        idx: st.idx
      });
      ok((side > 0 ? 'links' : 'rechts') + ': Runde zählt weiter', st.lap === lap0, { lap: st.lap });
    }
    // regular jumps: final ramp and moat gap: no respawn
    {
      fresh();
      const st = G.st;
      const rm = S.ramps[0];
      place(st, rm.i0 - 60, (rm.o0 + rm.o1) / 2, G.MAX);
      let air = 0,
        maxY = 0;
      const f0 = st.falls || 0;
      for (let k = 0; k < 4 * 60; k++) {
        G.inp.steer = hold(st, (rm.o0 + rm.o1) / 2);
        G.inp.gas = true;
        G.inp.drift = false;
        quiet();
        G.step(dt);
        if (st.air) air += dt;
        maxY = Math.max(maxY, st.y);
      }
      ok('Schlussrampe: Sprung ohne Respawn', air > 0.3 && (st.falls || 0) === f0, {
        air: +air.toFixed(2),
        peak: +maxY.toFixed(2)
      });
    }
    {
      fresh();
      const st = G.st;
      const D = S.deck;
      place(st, D.i0 + D.b - 4, (D.o0 + D.o1) / 2, G.MAX);
      st.y = D.h;
      const f0 = st.falls || 0;
      let air = 0,
        pit = false;
      for (let k = 0; k < 2 * 60; k++) {
        G.inp.steer = hold(st, (D.o0 + D.o1) / 2);
        G.inp.gas = true;
        G.inp.drift = false;
        quiet();
        G.step(dt);
        if (st.air) air += dt;
        if (st.y < -1) pit = true;
      }
      ok('Graben auf der Wehrmauer: Sprung ohne Respawn', air > 0.2 && (st.falls || 0) === f0 && !pit, {
        air: +air.toFixed(2),
        pit,
        idx: st.idx
      });
    }
    // lap: fall on the bridge, then drive the lap to the end; lap counter goes 1 -> 2
    {
      fresh();
      const st = G.st;
      place(st, mid - 40, 6, 30);
      st.lap = 1;
      const rival = G.racers.find(r => !r.me);
      st.ai = Object.assign({}, rival.ai);
      let t = 0,
        lapDone = null;
      for (let k = 0; k < 40 * 60; k++) {
        window.__auto = t > 3;
        G.inp.steer = t < 1.6 ? 1 : 0;
        G.inp.gas = true;
        quiet();
        G.step(dt);
        t += dt;
        if (st.lap === 2 && lapDone === null) {
          lapDone = t;
          break;
        }
      }
      window.__auto = false;
      ok('Nach dem Respawn Runde normal beendet (Runde 2)', lapDone !== null && st.respawns >= 1, {
        t: lapDone && +lapDone.toFixed(1),
        place: st.place
      });
    }
    return out;
  });
  for (const r of res) console.log(r.join(' '));
  const f = res.filter(r => r[0].startsWith('FAIL')).length;
  console.log(f ? f + ' FEHLER' : 'ALLE BESTANDEN');
  await close();
  process.exit(f ? 1 : 0);
})();
