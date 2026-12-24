// node tests/leistung.js [seite]   Leistung, soweit sie sich ohne Handy messen lässt.
//   1. Nach dem Start darf kein neuer Shader entstehen (jeder kann auf dem Handy ein Hänger sein). Dazu: Startaufstellung, jedes Item in der
//      Hand, im Einsatz und beim Treffer, ein Sturz, volles Feld an sechs Stellen der Strecke.
//   2. Zeichenaufrufe und Dreiecke je Bild mit allen zwölf Fahrern im Blick, Rechenzeit je Bild ohne das Malen selbst. Zum Vergleichen zweier
//      Stände auf demselben Rechner, keine Handy-Werte.
// Soll: "SHADER OK" und Zahlen nicht höher als im Skill rendering-and-performance.
(async () => {
  const { p, errors, close } = await require('./lib/spiel').open(process.argv[2]);
  const result = await p.evaluate(() => {
    const G = window.__G;
    const { st, R, racers, RACE } = G;
    const late = [];
    const known = new Set();
    const newShaders = where => {
      const fresh = R.info.programs.filter(q => !known.has(q.id));
      fresh.forEach(q => known.add(q.id));
      if (fresh.length && where) late.push(`${where}: ${fresh.map(q => q.name || q.type).join(', ')}`);
    };
    const draw = t => {
      R.info.reset();
      G.render(1 / 60, t);
      return { aufrufe: R.info.render.calls, dreiecke: R.info.render.triangles };
    };
    const put = (r, i, lat) => {
      const q = G.at(i, lat);
      const place = { x: q.x, z: q.z, idx: G.idw(i), ey: G.EL[G.idw(i)], y: G.rampH(G.idw(i), lat) };
      const calm = { spd: 24, slip: 0, yr: 0, fall: false, ground: true, air: false, stun: 0, recover: 0, hitProt: 0 };
      Object.assign(r, place, calm, {
        go: true,
        item: null,
        item2: null,
        icount: 0,
        roll: 0,
        curse: 0,
        invert: 0,
        lap: 1
      });
      r.vh = r.h = G.yawAt(i);
      r.prog = G.progOf(r);
    };
    // alle zwölf dicht beieinander, der Spieler hinten: Jeder ist im Bild, jedes Item findet ein Ziel
    const field = i => {
      G.reset();
      Object.assign(RACE, { wait: false, go: true, cd: 0, t: 9 });
      G.traps.length = 0;
      racers.forEach((r, k) => put(r, i + (k ? 8 + k * 5 : 0), k ? (k % 2 ? 2.8 : -2.8) : 0));
      G.standings();
    };
    const run = (steps, every, where) => {
      for (let i = 0; i < steps; i++) {
        G.step(1 / 60);
        if (i % every === 0) {
          draw(9 + i / 60);
          newShaders(where);
        }
      }
    };

    window.__norender = false;
    if (G.PICK.on) G.garageClose();
    document.getElementById('start').classList.remove('on');
    draw(0);
    newShaders();
    field(600);
    run(8, 4, 'Start');
    for (const item of G.IKEYS) {
      field(600);
      Object.assign(st, { item, icount: item === 'turbo3' ? 3 : 0 });
      run(4, 4, item + ' in der Hand');
      G.useItem(st);
      run(96, 8, item + ' im Einsatz');
    }
    field(600);
    G.startFall(st);
    run(90, 10, 'Sturz');

    const stellen = [0, 1, 2, 3, 4, 5].map(k => {
      const i = Math.round((G.N * k) / 6) + 40;
      field(i);
      racers.forEach((r, n) => n && Object.assign(r, { item: G.IKEYS[n], icount: 3 }));
      for (let n = 0; n < 40; n++) {
        window.__norender = true;
        G.render(0.1, 9);
      }
      window.__norender = false;
      const zahl = draw(9);
      newShaders('Streckenpunkt ' + i);
      return { punkt: i, ort: G.TRACK.section(i), ...zahl };
    });

    // Rechenzeit: 10 s Rennen, die KI fährt alle, gemalt wird nicht
    const real = R.render;
    R.render = () => {};
    field(600);
    window.__auto = true;
    st.ai = { ...racers.find(r => r !== st).ai };
    const frames = 600;
    let [stepTime, drawTime] = [0, 0];
    for (let i = 0; i < frames; i++) {
      const t0 = performance.now();
      G.step(1 / 60);
      const t1 = performance.now();
      G.render(1 / 60, 9 + i / 60);
      stepTime += t1 - t0;
      drawTime += performance.now() - t1;
    }
    R.render = real;
    const ms = sum => +(sum / frames).toFixed(2);
    return { shader: known.size, late, stellen, zeit: { schritt: ms(stepTime), bild: ms(drawTime) } };
  });
  for (const s of result.stellen)
    console.log(`Punkt ${s.punkt} ${s.ort}: ${s.aufrufe} Aufrufe, ${s.dreiecke} Dreiecke`);
  const mean = key => Math.round(result.stellen.reduce((a, s) => a + s[key], 0) / result.stellen.length);
  console.log(`Mittel: ${mean('aufrufe')} Aufrufe, ${mean('dreiecke')} Dreiecke, ${result.shader} Shader`);
  console.log(`Rechenzeit je Bild: Spielschritt ${result.zeit.schritt} ms, Bild vorbereiten ${result.zeit.bild} ms`);
  result.late.forEach(line => console.log('NACHGELADEN ' + line));
  const ok = !result.late.length && !errors.length;
  console.log(ok ? 'SHADER OK' : 'FEHLER');
  await close();
  process.exit(ok ? 0 : 1);
})();
