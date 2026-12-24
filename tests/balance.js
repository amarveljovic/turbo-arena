// node tests/balance.js [seite]   Rundenzeiten allein auf der Strecke: jeder Fahrer mit seinem Set, dann Fahrer, Fahrzeuge und Räder einzeln
// (Rest gleich), am Ende das beste und das schwächste Set, das man daraus bauen kann. Immer dieselbe KI-Linie, keine Items, keine Gegner.
// Soll: In jeder Liste liegen Schnellster und Langsamster höchstens etwa 3 % auseinander, sonst ist ein Set klar besser als der Rest.
(async () => {
  const { p, close } = await require('./lib/spiel').open(process.argv[2]);
  const lists = await p.evaluate(() => {
    const G = window.__G,
      r = G.st,
      { RIDERS, VEHICLES, WHEELS, PARTS } = G;
    window.__auto = true;
    G.racers.splice(1);
    const seeded = seed => {
      let a = seed;
      Math.random = () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    };
    const line = {
      t: 0,
      line: 0,
      wf: 0.3,
      ph: 0,
      inside: 3,
      err: 0,
      wide: 0,
      boxSkill: 0,
      padSkill: 1,
      rampSkill: 1,
      trickSkill: 1,
      sight: 1,
      react: 0.1,
      useT: 9,
      driftCool: 0,
      drift: 0,
      pass: 0
    };
    const lap = (name, vehicle, wheels) => {
      let sum = 0;
      for (const seed of [3, 7, 11]) {
        seeded(seed);
        G.reset();
        Object.assign(r, { name, vehicle, wheels, hw: PARTS.vehicle[vehicle].mount.breit, ai: { ...line }, gems: 0 });
        Object.assign(G.RACE, { wait: false, go: true, cd: 0 });
        r.go = true;
        for (let k = 0; k < 60 * 240 && r.laps.length < 2 && !r.fin; k++) {
          G.RACE.t = 0;
          r.gems = 0;
          r.item = r.item2 = null;
          r.roll = 0;
          r.lap = Math.min(r.lap, 2);
          G.step(1 / 60);
        }
        sum += r.laps[1] || NaN;
      }
      return +(sum / 3).toFixed(2);
    };
    const all = list => Object.fromEntries(list.sort((a, b) => a[1] - b[1]));
    const Fahrer = all(Object.keys(RIDERS).map(n => [n, lap(n, 'fuchs', 'stern')])),
      Fahrzeuge = all(Object.keys(VEHICLES).map(v => [v, lap('Fenn', v, 'stern')])),
      Raeder = all(Object.keys(WHEELS).map(w => [w, lap('Fenn', 'fuchs', w)])),
      ends = k => [Fahrer, Fahrzeuge, Raeder].map(l => Object.keys(l).at(k));
    return {
      Sets: all(Object.keys(RIDERS).map(n => [n, lap(n, RIDERS[n].vehicle, RIDERS[n].wheels)])),
      Fahrer,
      Fahrzeuge,
      Raeder,
      Extreme: all([ends(0), ends(-1)].map(set => [set.join('+'), lap(...set)]))
    };
  });
  for (const [title, times] of Object.entries(lists)) {
    const t = Object.values(times),
      spread = ((Math.max(...t) / Math.min(...t) - 1) * 100).toFixed(1);
    console.log(
      `${title} (Abstand ${spread} %): ` +
        Object.entries(times)
          .map(([k, v]) => k + ' ' + v)
          .join(' | ')
    );
  }
  await close();
})();
