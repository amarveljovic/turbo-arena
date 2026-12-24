// Turbo Arena self-test.  Open the game with ?bench=1 : the AI drives the player's vehicle for one seeded lap with all
// twelve riders and the time between displayed frames is logged per track section.
//   ?bench=1            one lap, quality step fixed at 0 (no automatic adaptation, so runs are comparable)
//   ?bench=1&tier=2     force another quality step        ?bench=1&tier=auto   let the game adapt
//   ?bench=1&pr=3       force the internal resolution factor (stress test on a strong GPU)
//   ?bench=1&laps=3     more laps                          ?bench=1&label=xyz  free text that is echoed in the result
//   ?bench=1&runs=3     several races in a row in the same page (restart without reload), one result per race
// Result: on screen, in document.title, in window.__benchResult and as a GET to bench_result?... (shows up in the log
// of a local static server).  Works with every build that exposes window.__G (see tests/mk.py for older builds).
const q = new URLSearchParams(location.search),
  G = window.__G;
const laps = +(q.get('laps') || 1),
  tierArg = q.get('tier'),
  label0 = q.get('label') || '',
  maxT = +(q.get('secs') || 0),
  runs = Math.max(1, +(q.get('runs') || 1));
let label = label0;
const texts = [];
const wait = ms => new Promise(r => setTimeout(r, ms));
function rng(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const SEGS = ['Start', 'Stadionkurve', 'Tor+Tunnel', 'Wehrmauer', 'Glockenbruecke', 'Rueckweg'];
function seg() {
  const i = G.st.idx,
    S = G.SEC || { tun0: 790, tun1: 995, bridge0: 1630, bridge1: 1785 },
    N = G.N || 2492;
  if (G.RACE.t < 4) return 0;
  if (i >= S.tun0 - 90 && i < S.tun1) return 2;
  if (i >= S.tun1 && i < S.bridge0) return 3;
  if (i >= S.bridge0 && i < S.bridge1) return 4;
  if (i >= S.bridge1 && i < N - 60) return 5;
  return 1;
}
function stats(a) {
  if (!a.length) return null;
  const s = a.slice().sort((x, y) => x - y),
    n = s.length,
    p = f => s[Math.min(n - 1, Math.floor(n * f))],
    avg = s.reduce((x, y) => x + y, 0) / n;
  return {
    n,
    fps: +(1000 / avg).toFixed(1),
    p50: +p(0.5).toFixed(1),
    p95: +p(0.95).toFixed(1),
    p99: +p(0.99).toFixed(1),
    max: +s[n - 1].toFixed(0),
    over25: s.filter(x => x > 25).length,
    over50: s.filter(x => x > 50).length,
    over100: s.filter(x => x > 100).length
  };
}
(async () => {
  const box = document.createElement('pre');
  box.style.cssText =
    'position:fixed;left:8px;top:8px;z-index:99;margin:0;padding:8px 10px;max-width:96vw;max-height:94vh;overflow:auto;font:600 11px/1.35 ui-monospace,Menlo,monospace;color:#fff;background:rgba(8,12,30,.88);border-radius:10px;white-space:pre-wrap;pointer-events:none';
  box.textContent = 'Messfahrt: lade …';
  document.body.appendChild(box);
  // wait until the game is ready (new builds: loading gate; older builds: fixed wait)
  const t0 = performance.now();
  if (G.BOOT) {
    while (!G.BOOT.ready && performance.now() - t0 < 40000) await wait(100);
  } else await wait(12000);
  const loadMs = Math.round(performance.now() - t0);
  await wait(600);
  window.__noqa = tierArg !== 'auto';
  if (G.QA && G.setTier && tierArg !== 'auto') {
    G.QA.done = true;
    G.setTier(+(tierArg || 0));
  }
  if (q.get('pr') && G.setPR) {
    G.setPR(+q.get('pr'));
    await wait(400);
  }
  for (let run = 1; run <= runs; run++) {
    if (run > 1) {
      await wait(2500);
      if (G.restart) G.restart();
      else break;
      await wait(300);
    }
    label = runs > 1 ? label0 + '#' + run : label0;
    Math.random = rng(20261211);
    const rival = G.racers.find(r => !r.me);
    G.st.ai = Object.assign({}, rival.ai);
    window.__auto = true;
    try {
      G.auto = true;
    } catch (e) {}
    if (G.PERF) G.PERF.skip = 0;
    const st = document.getElementById('start');
    if (st) st.classList.remove('on');
    G.RACE.wait = false;
    box.textContent = texts
      .concat([
        'Messfahrt läuft … (' + (runs > 1 ? 'Rennen ' + run + ' von ' + runs + ', ' : '') + 'bitte nichts antippen)'
      ])
      .join('\n\n');
    const all = [],
      per = SEGS.map(() => []),
      worst = [];
    let last = 0,
      frames = 0,
      started = false,
      calls = 0,
      tris = 0,
      cN = 0,
      done = false;
    await new Promise(res => {
      function f(now) {
        if (done) return;
        if (last) {
          const d = now - last;
          if (G.RACE.go && !G.st.fin) {
            started = true;
            const k = seg();
            all.push(d);
            per[k].push(d);
            if (d > 40) {
              worst.push([Math.round(d), SEGS[k], +G.RACE.t.toFixed(1), G.st.idx]);
              worst.sort((a, b) => b[0] - a[0]);
              if (worst.length > 10) worst.length = 10;
            }
            if (G.R && G.R.info && G.R.info.autoReset === false) {
              calls += G.R.info.render.calls;
              tris += G.R.info.render.triangles;
              cN++;
            }
          }
          if (started && (G.st.lap > laps || G.st.fin || (maxT && G.RACE.t > maxT) || G.RACE.t > 75 * laps)) {
            done = true;
            res();
            return;
          }
        }
        last = now;
        frames++;
        requestAnimationFrame(f);
      }
      requestAnimationFrame(f);
    });
    let gpu = '?';
    try {
      const g = G.R.getContext(),
        e = g.getExtension('WEBGL_debug_renderer_info');
      gpu = e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER);
    } catch (e) {}
    const cv = document.getElementById('c'),
      o = {
        label,
        build: (typeof G.BUILD === 'string' ? G.BUILD : '') || (document.getElementById('ver') || {}).textContent || '',
        gpu,
        css: innerWidth + 'x' + innerHeight,
        dpr: devicePixelRatio,
        canvas: cv.width + 'x' + cv.height,
        tier: G.QA ? G.QA.lvl : null,
        cap: G.QA ? !!G.QA.cap : null,
        loadMs,
        raceT: +G.RACE.t.toFixed(1),
        lapTime: G.st.laps && G.st.laps[0] ? +G.st.laps[0].toFixed(2) : null,
        all: stats(all),
        seg: Object.fromEntries(SEGS.map((n, i) => [n, stats(per[i])])),
        worst,
        calls: cN ? Math.round(calls / cN) : null,
        tris: cN ? Math.round(tris / cN) : null,
        ua: navigator.userAgent.replace(/^.*?\(([^)]*)\).*?(Version\/[\d.]+|Chrome\/[\d.]+).*$/, '$1 $2')
      };
    window.__benchResult = o;
    const line = (n, s) =>
      s
        ? n.padEnd(15) +
          String(s.fps).padStart(6) +
          ' FPS  typisch ' +
          String(s.p50).padStart(5) +
          ' ms  p95 ' +
          String(s.p95).padStart(5) +
          '  p99 ' +
          String(s.p99).padStart(5) +
          '  max ' +
          String(s.max).padStart(4) +
          '  >25ms ' +
          s.over25 +
          '  >50ms ' +
          s.over50 +
          '  >100ms ' +
          s.over100
        : n.padEnd(15) + '-';
    const txt = [
      'Turbo Arena Messfahrt ' + (o.build || '') + (label ? ' [' + label + ']' : ''),
      o.gpu,
      'Fenster ' +
        o.css +
        ' · Gerät x' +
        o.dpr +
        ' · gezeichnet ' +
        o.canvas +
        ' · Stufe ' +
        o.tier +
        (o.cap ? ' (30er-Grenze)' : '') +
        ' · Laden ' +
        loadMs +
        ' ms',
      line('Gesamt', o.all)
    ]
      .concat(
        SEGS.map((n, i) => line(n, o.seg[n])),
        [
          'Längste Bilder: ' +
            (worst.length ? worst.map(w => w[0] + 'ms ' + w[1] + ' @' + w[2] + 's').join(', ') : 'keine über 40 ms'),
          (o.calls ? 'Zeichenaufrufe ' + o.calls + ' · Dreiecke ' + Math.round(o.tris / 1000) + 'k · ' : '') +
            'Runde ' +
            (o.lapTime || '-') +
            ' s'
        ]
      )
      .join('\n');
    texts.push(txt);
    box.textContent = texts.join('\n\n');
    document.title =
      (runs > 1 ? '(' + run + '/' + runs + ') ' : '') +
      'BENCH ' +
      (o.all ? o.all.fps + 'fps p95 ' + o.all.p95 + ' p99 ' + o.all.p99 + ' max ' + o.all.max : '-');
    console.log(txt);
    try {
      const s = o.all || {};
      fetch(
        'bench_result?' +
          new URLSearchParams({
            label,
            build: o.build,
            gpu: o.gpu,
            canvas: o.canvas,
            dpr: o.dpr,
            tier: o.tier,
            fps: s.fps,
            p50: s.p50,
            p95: s.p95,
            p99: s.p99,
            max: s.max,
            o25: s.over25,
            o50: s.over50,
            o100: s.over100,
            segs: SEGS.map(n => {
              const z = o.seg[n];
              return z ? [z.fps, z.p50, z.p95, z.p99, z.max].join('/') : '-';
            }).join('|'),
            worst: worst
              .slice(0, 6)
              .map(w => w.join(':'))
              .join(','),
            calls: o.calls,
            tris: o.tris,
            lap: o.lapTime,
            load: loadMs
          }).toString(),
        { cache: 'no-store' }
      ).catch(() => {});
    } catch (e) {}
    (window.__benchAll = window.__benchAll || []).push(o);
  }
  document.title = 'FERTIG ' + document.title;
})();
