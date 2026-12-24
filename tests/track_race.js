// node tests/track_race.js [seite] [seed=5] [port=8765]   KI-Rennen auf einer Strecke ohne Bild (Testseite mit tests/mk.py bauen).
// Beispiel: node tests/track_race.js traumgipfel.html
// Meldet: Rundenzeiten, Stürze, wer wo hängen bleibt, wo es langsam wird, Treffer der Hindernisse. Soll: alle 12 im Ziel, kein "hängt".
const {chromium} = require('playwright');
(async () => {
  const [page = '', seed = 5, port = 8765] = process.argv.slice(2);
  const browser = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
  const p = await browser.newPage({viewport: {width: 480, height: 220}});
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  await p.addInitScript(() => { window.__noloop = true; window.__norender = true; });
  await p.goto(`http://localhost:${port}/${page}`, {waitUntil: 'load'});
  await p.waitForFunction(() => window.__G && window.__G.BOOT && window.__G.BOOT.ready, null, {timeout: 150000});
  const result = await p.evaluate(seed => {
    const G = window.__G;
    let a = +seed >>> 0;
    Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    G.reset(); G.RACE.wait = false; G.RACE.cd = .05;
    G.st.ai = Object.assign({}, G.racers.find(r => !r.me).ai);
    window.__auto = true;
    const log = G.racers.map(r => ({name: r.name, laps: [], last: 0, falls: [], stuck: [], best: -1e9, since: 0, hits: {}, lap: r.lap, was: false, stun: 0}));
    const slow = new Map();
    let i = 0;
    for (; i < 60 * 330; i++) {
      G.step(1 / 60);
      const t = i / 60;
      G.racers.forEach((r, k) => {
        const L = log[k];
        if (r.lap > L.lap) { L.laps.push(+(t - L.last).toFixed(1)); L.last = t; L.lap = r.lap; }
        if (r.fall && !L.was) L.falls.push(r.idx);
        L.was = r.fall;
        if (r.stun > 0 && L.stun <= 0) { const w = Math.round(r.idx / 100) * 100; L.hits[w] = (L.hits[w] || 0) + 1; }
        L.stun = r.stun;
        const q = G.progOf(r);
        if (q > L.best + 2) { L.best = q; L.since = t; } else if (t - L.since > 4 && !r.fin) { L.stuck.push([r.idx, +G.latOf(r).toFixed(1), +t.toFixed(0)]); L.since = t; }
        if (!r.fin && r.spd < 14 && r.stun <= 0 && !r.fall && t > 6) { const w = Math.round(r.idx / 40) * 40; slow.set(w, (slow.get(w) || 0) + 1); }
      });
      if (G.racers.every(r => r.fin)) break;
    }
    return {seconds: Math.round(i / 60), finished: G.racers.filter(r => r.fin).length,
      riders: log.map(L => `${L.name}: ${L.laps.join('/')} s, Stürze ${L.falls.join(',') || '-'}, hängt ${L.stuck.map(s => s.join('@')).join(' ') || '-'}, getroffen bei ${Object.entries(L.hits).map(e => e.join('x')).join(' ')}`),
      langsam: [...slow].sort((x, y) => y[1] - x[1]).slice(0, 12).map(([w, n]) => `${w}: ${(n / 60).toFixed(1)} s`)};
  }, seed);
  console.log(JSON.stringify({errors, ...result}, null, 1));
  await browser.close();
})();
