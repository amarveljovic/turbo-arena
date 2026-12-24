// Gemeinsamer Anfang aller Tests ohne Bild: Testseite öffnen (tests/mk.py + http.server), warten bis das Spiel bereit ist, Fehler sammeln.
//   const {p, errors, close} = await require('./lib/spiel').open('traumgipfel.html');
const {chromium} = require('playwright');
exports.open = async (page = '', port = 8765) => {
  const browser = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
  const p = await browser.newPage({viewport: {width: 480, height: 220}}), errors = [];
  p.on('pageerror', e => { errors.push(e.message); console.log('FEHLER', e.message); });
  await p.addInitScript(() => {
    window.__noloop = true; window.__norender = true;   // der Test ruft step() selbst auf
    // fester Zufall: gleiche Zahl = gleiches Rennen
    window.__seed = seed => { let a = seed >>> 0; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
    // ein ruhiger Fahrer, der auf der Linie lat bleibt (für Messungen auf der Geraden)
    window.__follow = (G, r, lat = 0) => { const q = G.at(r.idx + 16 + Math.round(r.spd * .3), lat), e = Math.atan2(q.x - r.x, q.z - r.z) - r.vh; return Math.max(-1, Math.min(1, Math.atan2(Math.sin(e), Math.cos(e)) * 2.6)); };
    // den Spieler mit einem Set an eine Stelle setzen, Rennen läuft
    window.__place = (G, i, lat, spd, set = {}) => {
      const r = G.st, q = G.at(i, lat); G.reset(); Object.assign(G.RACE, {wait: false, go: true, cd: 0, t: 30}); Object.assign(r, set);
      if (set.vehicle) r.hw = G.PARTS.vehicle[set.vehicle].mount.breit;
      Object.assign(r, {go: true, x: q.x, z: q.z, idx: G.idw(i), ey: G.EL[G.idw(i)], y: G.TRACK.floor(G.idw(i), lat), spd, vy: 0, ground: true, air: false, slip: 0, yr: 0, steer: 0, prevDrift: false, pLat: undefined, dDir: 0, dT: 0, boost: 0, gems: 0, item: null, stun: 0, recover: 0, su: null});
      r.vh = r.h = G.yawAt(i); Object.assign(G.inp, {drift: false, brake: false, steer: 0, gas: true}); return r; };
  });
  await p.goto(`http://localhost:${port}/${page}`, {waitUntil: 'load'});
  const t = Date.now();
  while (!await p.evaluate(() => !!(window.__G && window.__G.BOOT && window.__G.BOOT.ready))) {
    if (errors.length || Date.now() - t > 150000) { await browser.close(); throw Error('Das Spiel startet nicht: ' + errors[0]); }
    await p.waitForTimeout(300);
  }
  return {p, errors, close: () => browser.close()};
};
