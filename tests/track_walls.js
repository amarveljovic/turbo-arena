// node tests/track_walls.js [seite] [schritt=12] [port=8765]   Wände und Kanten einer beliebigen Strecke (für jede Strecke gleich, ohne Bild).
// Der Spieler rammt an jedem <schritt>. Streckenpunkt links und rechts die Wand: flach/steil, Höchsttempo/Turbo, am Boden/in der Luft.
// Soll: "durch die Wand" 0, "verschwunden" 0. Stürze sind nur an offenen Kanten und Schluchten erlaubt und müssen auf der Straße enden.
const {chromium} = require('playwright');
(async () => {
  const [page = '', step = 12, port = 8765] = process.argv.slice(2);
  const browser = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
  const p = await browser.newPage({viewport: {width: 480, height: 220}});
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  await p.addInitScript(() => { window.__noloop = true; window.__norender = true; });
  await p.goto(`http://localhost:${port}/${page}`, {waitUntil: 'load'});
  await p.waitForFunction(() => window.__G && window.__G.BOOT && window.__G.BOOT.ready, null, {timeout: 150000});
  const result = await p.evaluate(step => {
    const G = window.__G, {N, st, at, idw, WF, P, NL} = G, dt = 1 / 60;
    G.reset(); G.RACE.wait = false; G.RACE.go = true; G.RACE.cd = 0;
    G.racers.forEach(r => { if (!r.me) { r.go = false; r.spd = 0; r.x = 1e4; r.z = 1e4; r.ai = null; } });
    // wahrer nächster Streckenpunkt (nicht r.idx), damit ein Durchrutschen nicht unbemerkt bleibt
    const near = (x, z, h) => { let b = h, bd = 1e9; for (let d = -120; d <= 120; d++) { const i = idw(h + d), q = (P[i].x - x) ** 2 + (P[i].z - z) ** 2; if (q < bd) { bd = q; b = i; } } return b; };
    const through = [], lost = [], falls = new Map();
    let runs = 0;
    for (let i0 = 0; i0 < N; i0 += +step) for (const side of [1, -1]) for (const [angle, speed, y] of [[.3, 36, 0], [.9, 36, 0], [.7, 56, 0], [.6, 44, 1.6]]) {
      if (Math.abs(G.rampH(i0, side * 9)) > 8) continue;   // über einer Schlucht
      runs++;
      const q = at(i0, side * 9), h = G.yawAt(i0) + side * angle;
      Object.assign(st, {x: q.x, z: q.z, idx: i0, ey: G.EL[i0], y: G.rampH(i0, side * 9) + y, h, vh: h, spd: speed, slip: 0, yr: 0, steer: 0, vy: 0, ground: y === 0, air: y > 0, airT: 0, fall: false, fallT: 0, stun: 0, dDir: 0, boost: speed > 40 ? .8 : 0, bMul: 1.4, cap: 0, pLat: undefined, pitT: 0, hit: 0, safeI: i0, safeLat: 0, ws: 0});
      let worst = -9, fell = false, back = null;
      for (let k = 0; k < 60; k++) {
        G.drive(st, dt, {gas: true, steer: side * .4, drift: false});
        if (st.fall) { fell = true; break; }
        const i = near(st.x, st.z, st.idx), lat = (st.x - P[i].x) * NL[i].x + (st.z - P[i].z) * NL[i].z;
        const open = G.EDGE.near(i);
        worst = Math.max(worst, open ? -9 : Math.abs(lat) + (st.hw || .95) - WF[i]);
        if (!isFinite(st.x) || Math.hypot(st.x - q.x, st.z - q.z) > speed * 1.5 + 25) { lost.push([i0, side, angle, speed]); break; }
      }
      if (fell) { const w = Math.round(i0 / 50) * 50; falls.set(w, (falls.get(w) || 0) + 1);
        for (let k = 0; k < 200 && st.fall; k++) G.drive(st, dt, {gas: false, steer: 0, drift: false});
        const lat = Math.abs(G.latOf(st)); if (st.fall || lat > G.W + 1 || Math.abs(st.y - G.rampH(st.idx, G.latOf(st))) > 1.5) lost.push(['nach Sturz', i0, st.idx, +lat.toFixed(1), +st.y.toFixed(1)]); }
      else if (worst > .15) through.push([i0, side, angle, speed, +worst.toFixed(2)]);
    }
    return {runs, durchDieWand: through.length, beispiele: through.slice(0, 12), verschwunden: lost.length, beispiele2: lost.slice(0, 12), stuerze: [...falls].map(e => e.join('x')).join(' ')};
  }, step);
  console.log(JSON.stringify({errors, ...result}, null, 1));
  await browser.close();
})();
