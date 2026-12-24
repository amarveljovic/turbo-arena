// ---------- performance: measured quality steps, frame log, optional read-out (pause menu: "FPS-Anzeige") ----------
// Steps only change resolution / anti-aliasing / glow / shadow rate, never the shader set, so a change costs no
// rebuild.
// Phase 0: three steps the player can pick (Hoch / Mittel / Niedrig). Only picture work changes (resolution, edge
// smoothing, glow, shadow refresh, number of particles); physics, input, AI and every obstacle are the same on all
// steps.
const TIERS = [
  { pr: 1.6, ms: 4, bloom: 1, sh: 1, fx: 1 },
  { pr: 1.3, ms: 2, bloom: 1, sh: 1, fx: 0.75 },
  { pr: 1.05, ms: 0, bloom: 0, sh: 2, fx: 0.5 }
];
let SHN = 1;
const QA = { n: 0, sum: 0, slow: 0, lvl: 0, wait: 0, before: 0, base: 0, done: false, cap: false };
function setTier(k) {
  k = Math.max(0, Math.min(TIERS.length - 1, k));
  QA.lvl = k;
  const q = TIERS[k];
  CROWD.near = [46, 30, 0][k];
  CROWD.mid = [100, 80, 55][k];
  TRACK.tier(k);
  PR = Math.min(devicePixelRatio, q.pr);
  R.setPixelRatio(PR);
  bloom.enabled = !!q.bloom;
  const t2 = comp.renderTarget2;
  if (t2.samples !== q.ms) {
    t2.samples = q.ms;
    t2.dispose();
  }
  SHN = q.sh;
  FX = q.fx;
  R.shadowMap.autoUpdate = q.sh === 1;
  R.shadowMap.needsUpdate = true;
  resize();
  try {
    localStorage.setItem('ta_tier', String(k));
  } catch (e) {}
}
function quality(raw) {
  if (QA.done || window.__noqa || !BOOT.ready || document.hidden || PAUSED || PERF.skip > 0) return;
  QA.sum += Math.min(raw, 0.05);
  QA.n++;
  if (raw > 0.0205) QA.slow++;
  if (QA.n < 50) return;
  const avg = QA.sum / QA.n;
  const slow = QA.slow;
  QA.n = 0;
  QA.sum = 0;
  QA.slow = 0; // single long frames do not count: at least 6 of 10 frames must be slow
  if (QA.wait) {
    // did the last step down help at all? if not, the limit is elsewhere (e.g. the phone's 30-fps battery saver): go
    // back up and stop
    QA.wait = 0;
    // v24.5: at 30 Hz a lighter step only shows once the whole frame fits into 16.7 ms, so one step without gain proves
    // nothing: try the next one
    if (avg > QA.before * 0.93 && avg > 0.028 && avg < 0.04) {
      if (QA.lvl < TIERS.length - 1) {
        QA.wait = 1;
        setTier(QA.lvl + 1);
        PERF.skip = 30;
        return;
      }
      QA.cap = true;
      QA.done = true;
      setTier(QA.base);
      PERF.skip = 30;
      return;
    }
  } // not even the lightest step helps: a 30-fps limit (battery saver), keep the sharp picture
  if (slow >= 30 && QA.lvl < TIERS.length - 1) {
    QA.before = avg;
    QA.base = QA.lvl;
    QA.wait = 1;
    setTier(QA.lvl + 1);
    PERF.skip = 30;
  }
}
const PERF = {
  on: false,
  skip: 0,
  ema: 0.017,
  ms: new Float32Array(24000),
  n: 0,
  hit: [],
  acc: 0,
  cnt: 0,
  worst: 0,
  fps: 0,
  js: 0,
  jsAcc: 0,
  el: $('fps')
};
try {
  PERF.on = localStorage.getItem('ta_fps') === '1';
  const k = Math.min(TIERS.length - 1, +localStorage.getItem('ta_tier') || 0);
  if (k > 1) setTier(k - 1);
} catch (e) {}
function perfFrame(raw, js) {
  if (PERF.skip > 0) {
    PERF.skip--;
    return;
  }
  if (raw > 0.5) return;
  if (RACE.go && !PAUSED && !st.fin) {
    if (PERF.n < PERF.ms.length) PERF.ms[PERF.n++] = raw * 1000;
    if (raw > 0.1 && raw > PERF.ema * 2.5 && PERF.hit.length < 40)
      PERF.hit.push([RACE.t, st.idx, Math.round(raw * 1000)]);
    PERF.ema += (Math.min(raw, 0.2) - PERF.ema) * 0.05;
  }
  PERF.acc += raw;
  PERF.cnt++;
  PERF.jsAcc += js;
  if (raw > PERF.worst) PERF.worst = raw;
  if (PERF.acc >= 0.5) {
    PERF.fps = PERF.cnt / PERF.acc;
    PERF.js = PERF.jsAcc / PERF.cnt;
    if (PERF.on)
      PERF.el.textContent =
        'v' +
        BUILD +
        ' · ' +
        PERF.fps.toFixed(0) +
        ' FPS · längstes Bild ' +
        Math.round(PERF.worst * 1000) +
        ' ms · Rechnen ' +
        PERF.js.toFixed(1) +
        ' ms · Stufe ' +
        QA.lvl +
        (QA.cap ? ' · 30er-Grenze' : '');
    PERF.acc = 0;
    PERF.cnt = 0;
    PERF.jsAcc = 0;
    PERF.worst = 0;
  }
}
function perfReport() {
  const n = PERF.n;
  let gpu = '?';
  try {
    const g = R.getContext();
    const e = g.getExtension('WEBGL_debug_renderer_info');
    gpu = e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER);
  } catch (e) {}
  let L = [
    'Turbo Arena v' +
      BUILD +
      ' · Stufe ' +
      QA.lvl +
      ' · Auflösung x' +
      PR.toFixed(2) +
      (QA.cap ? ' · 30er-Grenze erkannt (Stromsparmodus?)' : ''),
    'Bild ' + resize.w + 'x' + resize.h + ' · Gerät x' + devicePixelRatio + ' · ' + gpu
  ];
  if (n > 30) {
    const a = Array.from(PERF.ms.subarray(0, n)).sort((x, y) => x - y);
    const avg = a.reduce((x, y) => x + y, 0) / n;
    const p = q => a[Math.min(n - 1, Math.floor(n * q))];
    L.push(
      'Rennen: ' +
        (1000 / avg).toFixed(0) +
        ' FPS im Schnitt · typisch ' +
        (1000 / p(0.5)).toFixed(0) +
        ' · schwächste 1 %: ' +
        (1000 / p(0.99)).toFixed(0) +
        ' FPS',
      'Bilder: ' +
        n +
        ' · über 50 ms: ' +
        a.filter(x => x > 50).length +
        ' · über 100 ms: ' +
        a.filter(x => x > 100).length
    );
    if (PERF.hit.length)
      L.push(
        'Hänger: ' +
          PERF.hit
            .slice(0, 12)
            .map(h => TRACK.section(h[1]) + ' ' + fmt(h[0]) + ' ' + h[2] + 'ms')
            .join(', ')
      );
  } else {
    L.push('Noch zu wenig Messwerte: erst ein Stück fahren, dann Pause.');
  }
  L.push(
    'Zeichnen: ' +
      R.info.render.calls +
      ' Aufrufe · ' +
      Math.round(R.info.render.triangles / 1000) +
      'k Dreiecke · Rechnen ' +
      PERF.js.toFixed(1) +
      ' ms'
  );
  return L.join('\n');
}
function perfUI() {
  $('pFps').textContent = 'FPS-Anzeige: ' + (PERF.on ? 'an' : 'aus');
  PERF.el.classList.toggle('on', PERF.on);
  $('pause').classList.toggle('fps', PERF.on);
  const r = $('perfRep');
  r.classList.toggle('on', PERF.on);
  if (PERF.on) r.textContent = perfReport();
}
// graphics choice in the pause menu: automatic (adapts to the device, default) or one fixed step (sharp / balanced /
// smooth)
const GFX = { names: ['Automatisch', 'Hoch', 'Mittel', 'Niedrig'], v: 0 };
try {
  GFX.v = Math.max(
    0,
    Math.min(3, SAVE.d.gfx !== null && SAVE.d.gfx !== undefined ? +SAVE.d.gfx : +localStorage.getItem('ta_gfx') || 0)
  );
} catch (e) {}
function gfxApply(user) {
  $('pGfx').textContent = 'Grafik: ' + GFX.names[GFX.v];
  $('sGfx').lastChild.textContent = 'Grafik: ' + GFX.names[GFX.v];
  if (GFX.v === 0) {
    if (user) {
      QA.done = false;
      QA.cap = false;
      QA.n = QA.sum = QA.slow = QA.wait = 0;
      setTier(0);
    }
  } else {
    QA.done = true;
    setTier(GFX.v - 1);
  }
  PERF.skip = 30;
  if (user) {
    try {
      localStorage.setItem('ta_gfx', String(GFX.v));
    } catch (e) {}
    SAVE.setGfx(GFX.v);
    if (PERF.on) $('perfRep').textContent = perfReport();
  }
}
$('pGfx').addEventListener('click', () => {
  GFX.v = (GFX.v + 1) % 4;
  gfxApply(true);
});
$('sGfx').addEventListener('click', e => {
  e.stopPropagation();
  GFX.v = (GFX.v + 1) % 4;
  gfxApply(true);
});
gfxApply(false);
saveHud();
// item mode (start screen): Rotation = 12 per lap (4 fixed + 8 drawn), Klassisch = all 25 with the place weights, Chaos
// = all 25, every item at its strongest weight
$('pFps').addEventListener('click', () => {
  PERF.on = !PERF.on;
  try {
    localStorage.setItem('ta_fps', PERF.on ? '1' : '0');
  } catch (e) {}
  perfUI();
});
perfUI();
$('ver').textContent = 'Version ' + BUILD;
