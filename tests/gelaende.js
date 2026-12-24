// node tests/gelaende.js   Fahrgefühl auf dem Traumgipfel gemessen: Berg und Tal, Steilkurve, Drift von Kart und Bike, Sprung, Schnee und Eis.
// Nur der Spieler fährt, jede Messung beginnt frisch. Die Zahlen gehören zu den Werten in src/config/fahrwerte.js.
(async () => {
  const { p, close } = await require('./lib/spiel').open('traumgipfel.html');
  const rows = await p.evaluate(() => {
    const G = window.__G,
      { st: r, inp } = G,
      dt = 1 / 60,
      out = [],
      r1 = v => v.toFixed(1),
      r2 = v => v.toFixed(2),
      deg = v => (v * 57.3).toFixed(0) + '°';
    G.racers.splice(1);
    const run = (seconds, each) => {
      for (let t = 0; t < seconds; t += dt) {
        G.RACE.t = 0;
        if (each) each(t);
        G.step(dt);
      }
    };
    const light = { name: 'Zapp', vehicle: 'blitz', wheels: 'feder' },
      normal = { name: 'Fenn', vehicle: 'fuchs', wheels: 'stern' },
      heavy = { name: 'Basalt', vehicle: 'magma', wheels: 'zahn' },
      sets = { leicht: light, normal, schwer: heavy };
    const steady = (i, set) => {
      window.__place(G, i, 0, 34, set);
      let sum = 0,
        n = 0;
      run(3.2, t => {
        inp.steer = window.__follow(G, r);
        if (t > 2) {
          sum += r.spd;
          n++;
        }
      });
      return sum / n;
    };
    for (const [name, set] of Object.entries(sets)) {
      const flat = steady(5230, set),
        up = steady(1080, set),
        down = steady(3700, set);
      out.push(
        `Berg   ${name}: eben ${r1(flat * 3.6)} km/h, bergauf ${r1((up / flat - 1) * 100)} %, bergab +${r1((down / flat - 1) * 100)} %`
      );
    }
    const turn = (i, steer) => {
      window.__place(G, i, 0, 34, normal);
      run(0.6, () => (inp.steer = steer));
      return Math.abs(r.yr);
    };
    {
      const flat = turn(3000, 1),
        inside = turn(1500, Math.sign(G.TRACK.bank(1500)) * -1),
        outside = turn(1500, Math.sign(G.TRACK.bank(1500)));
      out.push(
        `Steilkurve ${r2(Math.abs(G.TRACK.bank(1500)))}: zur tiefen Seite lenkt es ${r1((inside / flat - 1) * 100)} % stärker, zur hohen ${r1((outside / flat - 1) * 100)} %`
      );
    }
    for (const [name, set] of [
      ['Kart', normal],
      ['Bike', { ...normal, vehicle: 'rochen' }]
    ]) {
      const levels = [0, 0, 0],
        hold = () => {
          const q = G.at(5300, 0);
          Object.assign(r, { x: q.x, z: q.z, idx: 5300, y: 0, ground: true, hit: 0, pLat: undefined, spd: 36 });
        }; // auf der Stelle fahren: nur die Drehung zählt
      window.__place(G, 5300, 0, 36, set);
      const h0 = r.vh;
      let early = 0;
      run(5, t => {
        inp.drift = true;
        inp.steer = t < 0.3 ? 1 : 0;
        for (let k = 0; k < 3; k++) if (!levels[k] && r.lvl > k) levels[k] = t;
        if (Math.abs(t - 0.55) < dt / 2) early = Math.abs(r.vh - h0);
        if (t > 0.4) hold();
      });
      const neutral = 36 / Math.abs(r.yr);
      run(1, () => {
        inp.steer = 1;
        hold();
      });
      const tight = 36 / Math.abs(r.yr);
      out.push(
        `Drift  ${name}: Radius neutral ${r1(neutral)} m, eng ${r1(tight)} m, Schräglage ${deg(Math.abs(r.slip))}, Richtung nach 0,55 s um ${deg(early)} gedreht, Stufen nach ${levels.map(r1).join(' / ')} s`
      );
    }
    {
      window.__place(G, 2150, 0, 40, normal);
      let air = 0,
        boost = 0,
        trick = false;
      run(5, () => {
        inp.steer = window.__follow(G, r);
        if (r.air) {
          air = Math.max(air, r.airT);
          if (!trick) {
            inp.trick = true;
            trick = true;
          }
        }
        boost = Math.max(boost, r.bCol === '#7ff6ff' ? r.boost : 0);
      });
      out.push(`Sprung über die Schlucht: ${r2(air)} s in der Luft, Landeboost ${r2(boost)} s`);
    }
    for (const surf of ['asphalt', 'nass', 'schnee', 'eis'])
      for (const wheels of ['stern', 'stollen']) {
        window.__place(G, 5210, 0, 35, { ...normal, wheels });
        r.testSurf = surf;
        let most = 0;
        run(0.5);
        run(1, t => {
          inp.steer = t < 0.35 ? 1 : t < 0.8 ? -1 : 0;
          most = Math.max(most, Math.abs(r.slip));
        });
        out.push(`Boden  ${surf} mit ${wheels}: größter Rutschwinkel ${deg(most)}`);
      }
    r.testSurf = null;
    return out;
  });
  console.log(rows.join('\n'));
  await close();
})();
