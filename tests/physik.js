// node tests/physik.js [seite] ['{"FAHR":{"lenkZurueck":20}}']   Fahrphysik in Zahlen, nur der Spieler fährt. Das zweite Argument probiert andere
// Fahrwerte aus, ohne neu zu bauen (Tabellen aus src/config/fahrwerte.js). Gibt eine JSON-Zeile aus:
//   antritt  0 auf 50/90/99 % des Höchsttempos auf der Geraden, Bremsweg und -zeit
//   turbo    je Stufe: Zeit bis 95 % des Turbo-Tempos, Spitze, Dauer, Vorsprung nach 4 s
//   ladung   Stadionkurve, Stick fest eng/neutral/weit: Zeit bis zur blauen, orangen und lila Stufe, Bandenkontakte
//   treffer  Zeit vom Treffer bis 90 % des Höchsttempos
//   fps      gleiche Eingaben bei 30/60/90/120/144 Bildern pro Sekunde: Abweichung der Position (Soll: fast null)
//   boden    Slalom je Untergrund: größte Schräglage, Spurversatz
const OV = JSON.parse(process.argv[3] || '{}');
(async () => {
  const { p, close } = await require('./lib/spiel').open(process.argv[2]);
  const res = await p.evaluate(OV => {
    const G = window.__G;
    for (const k in OV) for (const q in OV[k]) G[k][q] = OV[k][q];
    const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)),
      r2 = x => (x == null ? null : +x.toFixed(2));
    function setup(i0, lat0, v, surf) {
      G.reset();
      G.RACE.wait = false;
      G.RACE.go = true;
      G.RACE.cd = 0;
      G.RACE.t = 30;
      G.racers.forEach(r => (r.go = true));
      G.racers.forEach((r, k) => {
        if (!r.me) {
          const q = G.at(1500 + k * 30, 0);
          r.x = q.x;
          r.z = q.z;
          r.idx = 1500 + k * 30;
          r.item = null;
          r.spd = 0;
        }
      });
      const st = G.st,
        q = G.at(i0, lat0);
      Object.assign(st, {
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
        hitProt: 0,
        testSurf: surf,
        lapT: 0,
        ndT: 0
      });
      st.vh = st.h = G.yawAt(i0);
      G.inp.drift = false;
      G.inp.brake = false;
      G.inp.steer = 0;
      G.inp.gas = false;
      return st;
    }
    // keeps the player on a line (lat) like a gentle driver: only for the straight-line tests
    const follow = (st, lat) => {
      const tp = G.at(st.idx + 16 + Math.round(st.spd * 0.3), lat),
        e = wrap(Math.atan2(tp.x - st.x, tp.z - st.z) - st.vh);
      return Math.max(-1, Math.min(1, e * 2.6));
    };
    const out = {};
    let dt = 1 / 60;
    // --- antritt ---
    {
      let st = setup(1450, 0, 0);
      let t = 0;
      const rec = [];
      for (let k = 0; k < 6 * 60; k++) {
        G.inp.gas = true;
        G.inp.steer = follow(st, 0);
        G.step(dt);
        t += dt;
        rec.push([t, st.spd]);
      }
      const top = Math.max(...rec.map(r => r[1])),
        at = f => {
          const r = rec.find(r => r[1] >= top * f);
          return r ? r2(r[0]) : null;
        };
      out.antritt = { top: r2(top), kmh: Math.round(top * 3.6), t50: at(0.5), t90: at(0.9), t99: at(0.99) };
      // brake from top
      G.inp.gas = false;
      G.inp.brake = true;
      t = 0;
      const s0 = { x: st.x, z: st.z };
      let tb = null;
      for (let k = 0; k < 6 * 60 && st.spd > 0; k++) {
        G.inp.steer = follow(st, 0);
        G.step(dt);
        t += dt;
      }
      tb = t;
      G.inp.brake = false;
      out.bremse = { zeit: r2(tb), meter: r2(Math.hypot(st.x - s0.x, st.z - s0.z)) };
    }
    // --- turbo levels: charge set directly, then drift released on the straight ---
    out.turbo = [];
    {
      const base = (() => {
        const st = setup(1450, 0, G.MAX);
        const s0 = G.st.lapT;
        let d = 0;
        for (let k = 0; k < 4 * 60; k++) {
          G.inp.gas = true;
          G.inp.steer = follow(st, 0);
          const x = st.x,
            z = st.z;
          G.step(dt);
          d += Math.hypot(st.x - x, st.z - z);
        }
        return d;
      })();
      for (let lv = 1; lv <= 3; lv++) {
        const st = setup(1450, 0, G.MAX);
        G.inp.gas = true;
        G.inp.drift = true;
        st.prevDrift = true;
        st.dDir = 1;
        st.dT = G.LV[lv - 1] + 0.5;
        G.step(dt);
        G.inp.drift = false;
        let t = 0,
          d = 0,
          peak = 0,
          t95 = null,
          dur = 0;
        const tops = [];
        for (let k = 0; k < 4 * 60; k++) {
          G.inp.steer = follow(st, 0);
          const x = st.x,
            z = st.z;
          G.step(dt);
          t += dt;
          d += Math.hypot(st.x - x, st.z - z);
          if (st.boost > 0) dur = t;
          tops.push([t, st.spd]);
          peak = Math.max(peak, st.spd);
        }
        const tg = tops.find(r => r[1] >= G.MAX + (peak - G.MAX) * 0.95);
        out.turbo.push({
          stufe: lv,
          spitze: r2(peak),
          faktor: r2(peak / G.MAX),
          t95: tg ? r2(tg[0]) : null,
          dauer: r2(dur),
          vorsprungM: r2(d - base)
        });
      }
    }
    // --- charge in the stadium bend (right bend, right drift), stick held ---
    out.ladung = [];
    for (const [name, s] of [
      ['eng', -1],
      ['neutral', 0],
      ['weit', 1]
    ]) {
      const st = setup(200, 4, 34);
      let t = 0;
      const tl = [null, null, null];
      let hits = 0,
        ph = false,
        minV = 99;
      for (let k = 0; k < 6 * 60; k++) {
        G.inp.gas = true;
        G.inp.drift = t >= 0.0;
        G.inp.steer = t < 0.15 ? -0.6 : s;
        G.step(dt);
        t += dt;
        const lv = st.lvl || 0;
        for (let q = 0; q < 3; q++) if (lv > q && tl[q] == null) tl[q] = r2(t);
        const h = st.hit > 0.28;
        if (h && !ph) hits++;
        ph = h;
        if (t > 0.5) minV = Math.min(minV, st.spd);
        if (!st.dDir && t > 0.5) break;
      }
      out.ladung.push({ stick: name, blau: tl[0], orange: tl[1], lila: tl[2], bande: hits, tempoMin: r2(minV) });
    }
    // --- recovery after a hit ---
    {
      const st = setup(1450, 0, G.MAX);
      G.inp.gas = true;
      G.step(dt);
      G.hitRacer(st, 'tumble', 'bell');
      let t = 0,
        t90 = null,
        mn = 99;
      const tops = G.MAX;
      for (let k = 0; k < 8 * 60; k++) {
        G.inp.steer = follow(st, 0);
        G.step(dt);
        t += dt;
        mn = Math.min(mn, st.spd);
        if (t90 == null && st.stun <= 0 && st.spd >= tops * 0.9 * 0.98) t90 = t;
      }
      out.treffer = { tiefstTempo: r2(mn), bis90Prozent: r2(t90) };
    }
    // --- frame-rate independence: same script, different dt ---
    {
      const script = (st, t) => {
        G.inp.gas = true;
        G.inp.steer =
          t < 0.6
            ? 0
            : t < 1.0
              ? 0.7
              : t < 1.3
                ? -0.7
                : t < 1.6
                  ? 0
                  : t < 1.8
                    ? -0.6
                    : t < 3.8
                      ? t < 3
                        ? -1
                        : 0.4
                      : 0;
        G.inp.drift = t >= 1.6 && t < 3.8;
      };
      const run = fps => {
        const st = setup(200, 4, 30);
        const n = Math.round(4.5 * fps);
        for (let k = 0; k < n; k++) {
          script(st, k / fps);
          G.step(1 / fps);
        }
        return { x: st.x, z: st.z, h: st.h, spd: st.spd, lvl: st.lvl };
      };
      const ref = run(240),
        res = {};
      for (const f of [30, 60, 90, 120, 144]) {
        const q = run(f);
        res[f] = {
          abstandM: r2(Math.hypot(q.x - ref.x, q.z - ref.z)),
          winkelGrad: r2(Math.abs(wrap(q.h - ref.h)) * 57.3),
          tempo: r2(q.spd - ref.spd)
        };
      }
      out.fps = res;
    }
    // --- surfaces: slalom on the straight ---
    out.boden = {};
    for (const su of ['asphalt', 'nass', 'erde', 'eis']) {
      const st = setup(1450, 0, G.MAX * 0.95, su);
      let t = 0,
        mx = 0,
        lat0 = G.latOf(st),
        lmin = 0,
        lmax = 0,
        back = null;
      for (let k = 0; k < 4 * 60; k++) {
        G.inp.gas = true;
        G.inp.steer = t < 0.3 ? 0.6 : t < 0.6 ? -0.6 : t < 0.75 ? 0.6 : follow(st, lat0 ?? 0);
        G.step(dt);
        t += dt;
        const sl = Math.abs(wrap(st.h - st.vh));
        mx = Math.max(mx, sl);
        if (lat0 === null) lat0 = G.latOf(st);
        const l = G.latOf(st) - lat0;
        if (t < 1.2) {
          lmin = Math.min(lmin, l);
          lmax = Math.max(lmax, l);
        }
        if (t > 0.75 && back == null && sl < 0.01) back = t - 0.75;
      }
      out.boden[su] = {
        maxSchraegGrad: r2(mx * 57.3),
        spurMin: r2(lmin),
        spurMax: r2(lmax),
        geradeNachS: r2(back),
        tempo: r2(st.spd)
      };
    }
    return out;
  }, OV);
  console.log(JSON.stringify(res));
  await close();
})();
