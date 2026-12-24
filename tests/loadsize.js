// node tests/loadsize.js [page ...]   bytes fetched until the start button is ready, and what streams in afterwards (map models)
const { chromium } = require('playwright');
const pages = process.argv.slice(2);
if (!pages.length) pages.push('');
(async () => {
  const b = await chromium.launch({
    args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
  });
  for (const pg of pages) {
    const p = await (await b.newContext({ viewport: { width: 478, height: 220 } })).newPage();
    let sum = 0,
      n = 0;
    const big = [];
    let phase = 0;
    const after = { sum: 0, n: 0 };
    p.on('response', async r => {
      try {
        const u = r.url();
        if (!u.startsWith('http://localhost')) return;
        const len = (await r.body()).length;
        if (phase === 0) {
          sum += len;
          n++;
          big.push([len, u.split('/').slice(-2).join('/')]);
        } else {
          after.sum += len;
          after.n++;
        }
      } catch (e) {}
    });
    await p.addInitScript(() => {
      window.__noloop = true;
      window.__norender = true;
      window.__noqa = true;
    });
    const t0 = Date.now();
    await p.goto('http://localhost:8765/' + pg, { waitUntil: 'load', timeout: 120000 });
    await p.waitForFunction(() => window.__G && (!window.__G.BOOT || window.__G.BOOT.ready), null, { timeout: 120000 });
    const ms = Date.now() - t0;
    await p.waitForTimeout(300);
    phase = 1;
    await p.waitForFunction(() => !window.__map || !window.__map.busy, null, { timeout: 120000 }).catch(() => {});
    await p.waitForTimeout(6000);
    big.sort((a, b) => b[0] - a[0]);
    console.log(
      (pg || 'index.html') +
        ': bis zum Startknopf ' +
        (sum / 1048576).toFixed(2) +
        ' MB in ' +
        n +
        ' Dateien (' +
        (ms / 1000).toFixed(1) +
        ' s hier), danach im Hintergrund ' +
        (after.sum / 1048576).toFixed(2) +
        ' MB in ' +
        after.n +
        ' Dateien'
    );
    console.log(
      '  groesste: ' +
        big
          .slice(0, 8)
          .map(x => x[1] + ' ' + (x[0] / 1024).toFixed(0) + ' kB')
          .join(', ')
    );
    await p.close();
  }
  await b.close();
})();
