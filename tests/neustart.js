// node tests/neustart.js [seite] [runden=6]   „Nochmal fahren": Nach einem Neustart darf nichts aus dem alten Rennen liegen bleiben.
// Jede Runde: Alle zwölf Fahrer halten und benutzen jedes Item, dann 10 s Rennen, Zieleinlauf, Neustart. Danach wird gezählt, was in der Szene
// und im Grafikspeicher liegt. In den ersten beiden Runden entsteht noch einiges, das bleiben darf (z. B. die Figur des Doppel-Ichs). Eine Zahl,
// die danach noch steigt, ist ein Leck. Was ein Fahrer für sich behält, zählt nicht mit, denn davon gibt es je Fahrer
// höchstens eins und welches, entscheidet der Zufall: Items in der Hand, am Heck und die kreisenden Kapseln.
// Soll: "NICHTS BLEIBT LIEGEN".
(async () => {
  const [page = '', rounds = 6] = process.argv.slice(2);
  const { p, errors, close } = await require('./lib/spiel').open(page);
  const rows = await p.evaluate(rounds => {
    const G = window.__G;
    const { R, S, racers, RACE, st } = G;
    const draw = R.render;
    let t = 0;
    window.__auto = true;
    window.__norender = false;
    G.QA.done = true;
    if (G.PICK.on) G.garageClose();
    document.getElementById('start').classList.remove('on');

    const size = part => {
      let n = 0;
      part.traverse(() => n++);
      return n;
    };
    const count = () => {
      const kept = racers.flatMap(r => [...Object.values(r.hands), r.hangM, r.orb]).filter(Boolean);
      const objects = size(S) - kept.reduce((n, model) => n + size(model), 0);
      const { geometries, textures } = R.info.memory;
      return { Objekte: objects, Geometrien: geometries, Texturen: textures, Shader: R.info.programs.length };
    };
    // Spielschritte mit allem, was je Bild passiert, nur ohne die Bilder selbst zu malen
    const frames = n => {
      R.render = () => {};
      for (let i = 0; i < n; i++) {
        G.step(1 / 60);
        t += 1 / 60;
        G.render(1 / 60, t);
      }
      R.render = draw;
    };

    const rows = [];
    for (let round = 0; round <= rounds; round++) {
      window.__seed(100 + round);
      if (round) G.restart();
      else G.reset();
      G.render(1 / 60, t);
      G.render(1 / 60, t);
      if (round) rows.push(count());
      if (round === rounds) break;
      Object.assign(RACE, { wait: false, cd: 0.05 });
      st.ai = { ...racers.find(r => r !== st).ai }; // die KI fährt auch den Spieler
      frames(30);
      for (const item of G.IKEYS) {
        racers.forEach(r =>
          Object.assign(r, { item, item2: null, icount: item === 'turbo3' ? 3 : 0, roll: 0, stun: 0 })
        );
        frames(3);
        racers.forEach(r => r.item && G.useItem(r));
        frames(12);
      }
      frames(600);
      G.finish(st);
      frames(150);
    }
    return rows;
  }, +rounds);
  rows.forEach((row, i) =>
    console.log(
      `Neustart ${i + 1}: ${Object.entries(row)
        .map(e => e.join(' '))
        .join(', ')}`
    )
  );
  const later = rows.slice(2);
  const grown = Object.keys(rows[0]).filter(key => later[later.length - 1][key] > later[0][key]);
  const ok = !grown.length && !errors.length;
  console.log(ok ? 'NICHTS BLEIBT LIEGEN' : 'WÄCHST: ' + grown.join(', '));
  await close();
  process.exit(ok ? 0 : 1);
})();
