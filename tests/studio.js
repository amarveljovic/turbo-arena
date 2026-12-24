// Dauerhaft offene Testseite für schnelle Sichtprüfungen (statt für jedes Bild Browser + Spiel neu zu starten).
//
//   node tests/studio.js <port> [seite] [breite] [höhe] &       startet Browser + Spiel, wartet auf BOOT.ready
//   curl -s --data-binary @befehl.js 'localhost:<port>/?shot=/tmp/bild.png'
//
// Der gesendete Text ist der Rumpf einer async-Funktion mit den Argumenten G (Spiel-Innereien aus tests/mk.py) und W (Werkzeuge unten),
// sein Rückgabewert kommt als JSON zurück. ?shot= speichert danach das Bild, ?size=956x440 ändert vorher die Bildgröße, ?reload=1 lädt neu.
const { chromium } = require('playwright');
const http = require('http');

const port = +process.argv[2] || 9100;
const page0 = process.argv[3] || '';
const size0 = [+(process.argv[4] || 956), +(process.argv[5] || 440)];
const BASE = process.env.STUDIO_BASE || 'http://localhost:8765/';

// Werkzeuge, die in der Seite als W zur Verfügung stehen
const pageTools = () => {
  const hudSelector = '#start,#hud,.o,#bl2,#map,#item,#item2,#bb,#topr,#pad,#right,#ib,#lamps,#inc';
  window.__tools = {
    hideHud: () =>
      document.querySelectorAll(hudSelector).forEach(e => {
        e.style.visibility = 'hidden';
      }),
    // freie Kamera: von Weltpunkt a = [x,y,z] nach b schauen, zeichnet die Szene ohne Nachbearbeitung oder (post) mit
    view(G, a, b, { fov = 60, post = true } = {}) {
      const c = G.cam;
      const old = { p: c.position.clone(), q: c.quaternion.clone(), fov: c.fov };
      window.__camHook = null;
      window.__norender = true;
      G.render(1 / 60, window.__viewTime || 5);
      window.__norender = false;
      c.position.set(...a);
      c.fov = fov;
      c.lookAt(...b);
      c.updateProjectionMatrix();
      c.updateMatrixWorld(true);
      G.R.info.reset();
      if (post) G.comp.render();
      else G.R.render(G.S, c);
      const info = { calls: G.R.info.render.calls, tris: G.R.info.render.triangles };
      c.position.copy(old.p);
      c.quaternion.copy(old.q);
      c.fov = old.fov;
      c.updateProjectionMatrix();
      return info;
    },
    // Rennkamera: das eigene Fahrzeug steht an Streckenpunkt i, Seite lat, die Kamera schwingt sich ein, dann ein Bild
    race(G, i, lat = 0, { spd = 30, t = 5, y = 0 } = {}) {
      const r = G.st,
        p = G.at(i, lat);
      G.RACE.wait = false;
      G.RACE.go = true;
      G.RACE.t = t;
      Object.assign(r, {
        x: p.x,
        z: p.z,
        idx: G.idw(i),
        ey: G.EL[G.idw(i)],
        y: G.rampH(i, lat) + y,
        spd,
        slip: 0,
        yr: 0,
        fall: false,
        ground: true,
        air: false
      });
      r.vh = r.h = G.yawAt(i);
      window.__norender = true;
      for (let k = 0; k < 60; k++) G.render(0.1, t);
      window.__norender = false;
      G.render(1e-4, t);
      return { calls: G.R.info.render.calls, tris: G.R.info.render.triangles, programs: G.R.info.programs.length };
    }
  };
};

(async () => {
  const browser = await chromium.launch({
    args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
  });
  const context = await browser.newContext({
    viewport: { width: size0[0], height: size0[1] },
    deviceScaleFactor: 1,
    hasTouch: true,
    isMobile: true
  });
  const page = await context.newPage();
  let log = [];
  page.on('pageerror', e => log.push('ERR ' + e.message));
  page.on('console', m => {
    if ((m.type() !== 'log' || /^#/.test(m.text())) && !/GPU stall|Failed to load resource/.test(m.text()))
      log.push(m.type() + ' ' + m.text().slice(0, 300));
  });
  page.on('response', r => {
    if (r.status() >= 400) log.push(r.status() + ' ' + r.url().split('/').slice(3).join('/'));
  });
  await page.addInitScript(() => {
    window.__noloop = true;
    window.__norender = true;
    window.__noqa = true;
  });
  await page.addInitScript(pageTools);
  const boot = async url => {
    log = [];
    const t0 = Date.now();
    await page.goto(BASE + url, { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => window.__G && (!window.__G.BOOT || window.__G.BOOT.ready), null, {
      timeout: 240000,
      polling: 250
    });
    await page
      .waitForFunction(() => !window.__map || !window.__map.busy, null, { timeout: 120000, polling: 250 })
      .catch(() => log.push('map models not complete'));
    return ((Date.now() - t0) / 1000).toFixed(1) + ' s';
  };
  console.log('bereit nach', await boot(page0), log.join('\n'));
  http
    .createServer((req, res) => {
      let body = '';
      req.on('data', d => {
        body += d;
      });
      req.on('end', async () => {
        const q = new URL(req.url, 'http://x').searchParams;
        const out = {};
        try {
          if (q.get('size')) {
            const [w, h] = q.get('size').split('x').map(Number);
            await page.setViewportSize({ width: w, height: h });
          }
          if (q.get('reload')) out.boot = await boot(q.get('page') || page0);
          if (body.trim())
            out.ret = await page.evaluate(
              src => new Function('G', 'W', 'return (async()=>{' + src + '\n})()')(window.__G, window.__tools),
              body
            );
          if (q.get('shot')) await page.screenshot({ path: q.get('shot'), timeout: 90000, animations: 'disabled' });
        } catch (e) {
          out.err = String(e.message || e).slice(0, 1500);
        }
        if (log.length) {
          out.log = log.slice(0, 12);
          log = [];
        }
        res.end(JSON.stringify(out) + '\n');
      });
    })
    .listen(port);
})();
