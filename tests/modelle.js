// node tests/modelle.js <datei.glb ab Projektwurzel> <bild.png> ["&nur=a,b&dreh=30&b=1400&h=800"]   Bild aller Modelle einer GLB-Datei (Modellschau)
const { chromium } = require('playwright'),
  http = require('http'),
  fs = require('fs'),
  path = require('path');
const root = path.join(__dirname, '..'),
  types = { '.html': 'text/html', '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.webp': 'image/webp' };
(async () => {
  const [file, out, extra = ''] = process.argv.slice(2);
  const srv = http
    .createServer((q, r) => {
      const u = decodeURIComponent(q.url.split('?')[0]),
        p = u.startsWith('/abs/') ? u.slice(4) : path.join(root, u);
      fs.readFile(p, (e, d) => {
        if (e) {
          r.writeHead(404);
          r.end();
          return;
        }
        r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
        r.end(d);
      });
    })
    .listen(0);
  const w = +((/[&]b=(\d+)/.exec(extra) || [])[1] || 1400),
    h = +((/[&]h=(\d+)/.exec(extra) || [])[1] || 800);
  const b = await chromium.launch({
      args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
    }),
    p = await b.newPage({ viewport: { width: w, height: h } });
  p.on('pageerror', e => {
    console.log('ERR', e.message);
    process.exit(1);
  });
  p.on('console', m => {
    if (m.type() === 'error') console.log(m.text());
  });
  await p.goto(
    'http://localhost:' +
      srv.address().port +
      '/tests/' +
      ((/[&]seite=(\w+)/.exec(extra) || [])[1] || 'modelle') +
      '.html?datei=' +
      encodeURIComponent(path.isAbsolute(file) ? '/abs' + file : '../' + file) +
      extra
  );
  await p.waitForFunction(() => document.title.startsWith('fertig'), null, { timeout: 40000 });
  console.log(await p.title());
  await p.screenshot({ path: out });
  await b.close();
  srv.close();
})();
