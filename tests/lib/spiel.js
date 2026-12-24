// Gemeinsamer Anfang aller Tests: Testseite öffnen (gebaut mit tests/mk.py, ausgeliefert auf Port 8765), warten, bis das Spiel bereit ist,
// und Skriptfehler sammeln.
//   const { p, errors, close } = await require('./lib/spiel').open('traumgipfel.html', { touch: true });
// Auf der Testseite liegt das Spiel unter window.__G. Es läuft nicht von selbst: Der Test ruft G.step() und G.render() auf.
const { chromium } = require('playwright');

const ARGS = [
  '--use-gl=swiftshader',
  '--enable-unsafe-swiftshader',
  '--ignore-gpu-blocklist',
  '--autoplay-policy=no-user-gesture-required'
];
const PORT = process.env.TA_PORT || 8765;
const WAIT = 150000;

// Helfer, die auf der Seite selbst laufen
function pageHelpers() {
  window.__noloop = true;
  window.__norender = true;

  // fester Zufall: gleiche Zahl = gleiches Rennen
  window.__seed = seed => {
    let a = seed >>> 0;
    Math.random = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  // Lenkwert eines ruhigen Fahrers, der auf der Linie lat bleibt
  window.__follow = (G, r, lat = 0) => {
    const q = G.at(r.idx + 16 + Math.round(r.spd * 0.3), lat);
    const e = Math.atan2(q.x - r.x, q.z - r.z) - r.vh;
    return Math.max(-1, Math.min(1, Math.atan2(Math.sin(e), Math.cos(e)) * 2.6));
  };

  // den Spieler (mit einem Set aus Fahrer, Fahrzeug und Rädern) an eine Stelle setzen, das Rennen läuft
  window.__place = (G, i, lat, spd, set = {}) => {
    const r = G.st;
    const q = G.at(i, lat);
    const idx = G.idw(i);
    G.reset();
    Object.assign(G.RACE, { wait: false, go: true, cd: 0, t: 30 });
    Object.assign(r, set);
    if (set.vehicle) r.hw = G.PARTS.vehicle[set.vehicle].mount.breit;
    Object.assign(r, { go: true, x: q.x, z: q.z, idx, ey: G.EL[idx], y: G.TRACK.floor(idx, lat), spd });
    Object.assign(r, { vy: 0, ground: true, air: false, slip: 0, yr: 0, steer: 0, prevDrift: false, pLat: undefined });
    Object.assign(r, { dDir: 0, dT: 0, boost: 0, gems: 0, item: null, stun: 0, recover: 0, su: null });
    r.vh = r.h = G.yawAt(i);
    Object.assign(G.inp, { drift: false, brake: false, steer: 0, gas: true });
    return r;
  };
}

// page: '' = Kronenring, 'traumgipfel.html' = Traumgipfel. profile: Ordner für ein Browserprofil, das einen Neustart übersteht.
// before: Funktion, die auf der Seite läuft, bevor das Spiel lädt.
exports.open = async (page = '', { size = [480, 220], touch = false, profile, before } = {}) => {
  const view = {
    viewport: { width: size[0], height: size[1] },
    hasTouch: touch,
    isMobile: touch,
    deviceScaleFactor: 1
  };
  const browser = profile ? null : await chromium.launch({ args: ARGS });
  const ctx = profile
    ? await chromium.launchPersistentContext(profile, { args: ARGS, ...view })
    : await browser.newContext(view);
  const close = () => (browser || ctx).close();
  const p = ctx.pages()[0] || (await ctx.newPage());
  const errors = [];
  p.on('pageerror', e => {
    errors.push(e.message);
    console.log('FEHLER im Spiel:', e.message);
  });
  await p.addInitScript(pageHelpers);
  if (before) await p.addInitScript(before);
  await p.goto(`http://localhost:${PORT}/${page}`, { waitUntil: 'load' });
  const t = Date.now();
  while (!(await p.evaluate(() => !!(window.__G && window.__G.BOOT && window.__G.BOOT.ready)))) {
    if (errors.length || Date.now() - t > WAIT) {
      await close();
      throw Error('Das Spiel startet nicht: ' + errors[0]);
    }
    await p.waitForTimeout(300);
  }
  return { p, ctx, errors, close };
};
