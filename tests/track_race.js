// node tests/track_race.js [seite] [seed=5]   Ein ganzes KI-Rennen mit zwölf Fahrern und Items, fester Zufall.
// Meldet Rundenzeiten, Stürze, Hänger, langsame Stellen und Treffer der Hindernisse.
// Soll: "finished" 12, niemand hängt, Feuerwerk am Kronenring genau einmal.
(async () => {
  const [page = '', seed = 5] = process.argv.slice(2);
  const { p, errors, close } = await require('./lib/spiel').open(page);
  const result = await p.evaluate(seed => {
    const G = window.__G;
    window.__seed(+seed);
    G.reset();
    G.RACE.wait = false;
    G.RACE.cd = 0.05;
    G.st.ai = Object.assign({}, G.racers.find(r => !r.me).ai);
    window.__auto = true;
    const log = G.racers.map(r => ({
      name: r.name,
      laps: [],
      last: 0,
      falls: [],
      stuck: [],
      best: -1e9,
      since: 0,
      hits: {},
      lap: r.lap,
      was: false,
      stun: 0
    }));
    const slow = new Map();
    let i = 0;
    for (; i < 60 * 330; i++) {
      G.step(1 / 60);
      const t = i / 60;
      G.racers.forEach((r, k) => {
        const L = log[k];
        if (r.lap > L.lap) {
          L.laps.push(+(t - L.last).toFixed(1));
          L.last = t;
          L.lap = r.lap;
        }
        if (r.fall && !L.was) L.falls.push(r.idx);
        L.was = r.fall;
        if (r.stun > 0 && L.stun <= 0) {
          const w = Math.round(r.idx / 100) * 100;
          L.hits[w] = (L.hits[w] || 0) + 1;
        }
        L.stun = r.stun;
        const q = G.progOf(r);
        if (q > L.best + 2) {
          L.best = q;
          L.since = t;
        } else if (t - L.since > 4 && !r.fin) {
          L.stuck.push([r.idx, +G.latOf(r).toFixed(1), +t.toFixed(0)]);
          L.since = t;
        }
        if (!r.fin && r.spd < 14 && r.stun <= 0 && !r.fall && t > 6) {
          const w = Math.round(r.idx / 40) * 40;
          slow.set(w, (slow.get(w) || 0) + 1);
        }
      });
      if (G.racers.every(r => r.fin)) break;
    }
    return {
      seconds: Math.round(i / 60),
      finished: G.racers.filter(r => r.fin).length,
      feuerwerk: window.__fw ? window.__fw.count || 0 : null, // nur Kronenring: genau einmal, in der letzten Runde
      riders: log.map(
        L =>
          `${L.name}: ${L.laps.join('/')} s, Stürze ${L.falls.join(',') || '-'}, hängt ${L.stuck.map(s => s.join('@')).join(' ') || '-'}, getroffen bei ${Object.entries(
            L.hits
          )
            .map(e => e.join('x'))
            .join(' ')}`
      ),
      langsam: [...slow]
        .sort((x, y) => y[1] - x[1])
        .slice(0, 12)
        .map(([w, n]) => `${w}: ${(n / 60).toFixed(1)} s`)
    };
  }, seed);
  console.log(JSON.stringify({ errors, ...result }, null, 1));
  await close();
})();
