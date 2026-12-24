// ---------- v16 minimap: head portraits taken once from each rider's own model; position from race progress (so bridge
// and underpass never mix up), smoothed; a confirmed hit wobbles the head once (separate from the position) ----------
const MM = { url: [], g: [], w: [], d: [] };
function mkHeads() {
  MM.url = racers.map(r => headPicture(r));
  mmBuild();
}
function mmBuild() {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (t, a, p) => {
    const e = document.createElementNS(NS, t);
    for (const k in a) e.setAttribute(k, a[k]);
    if (p) p.appendChild(e);
    return e;
  };
  const g = $('mDots');
  g.innerHTML = '';
  $('mMe').style.display = 'none';
  const defs = el('defs', {}, g);
  el('circle', { r: 1 }, el('clipPath', { id: 'mmc', clipPathContentUnits: 'objectBoundingBox' }, defs));
  const order = racers.filter(r => !r.me).concat(racers.filter(r => r.me));
  MM.g = [];
  MM.w = [];
  for (const r of order) {
    const k = racers.indexOf(r);
    const R0 = r.me ? 9 : 7;
    const o = el('g', {}, g);
    const w = el('g', {}, o);
    if (r.me) el('circle', { class: 'me-ring', r: R0 + 1.5, fill: 'none', stroke: '#fff', 'stroke-width': 2.5 }, w);
    el('circle', { r: R0 + 1, fill: r.col, stroke: r.me ? '#fff' : '#170d42', 'stroke-width': r.me ? 2.4 : 1.2 }, w);
    el('circle', { r: R0 - 0.4, fill: '#2b1f7c' }, w);
    if (MM.url[k]) {
      const im = el(
        'image',
        { href: MM.url[k], x: -R0, y: -R0, width: 2 * R0, height: 2 * R0, 'clip-path': 'circle(' + (R0 - 0.4) + 'px)' },
        w
      );
      im.style.clipPath = 'circle(50%)';
    }
    MM.g[k] = o;
    MM.w[k] = w;
    MM.d[k] = undefined;
  }
}
function mmTick(dt, t) {
  if (!MAPF || !MM.g.length) return;
  for (let k = 0; k < racers.length; k++) {
    const r = racers[k];
    const o = MM.g[k];
    if (!o) continue;
    const pr = r.fin ? LEN * LAPS : r.prog;
    if (MM.d[k] === undefined || Math.abs(pr - MM.d[k]) > 60) MM.d[k] = pr;
    else MM.d[k] += (pr - MM.d[k]) * Math.min(1, dt * 9);
    let s = ((MM.d[k] % LEN) + LEN) % LEN;
    let lo = 0;
    let hi = N - 1;
    while (lo < hi) {
      const mi = (lo + hi + 1) >> 1;
      if (L[mi] <= s) lo = mi;
      else hi = mi - 1;
    }
    const i = lo;
    const j = (i + 1) % N;
    const seg = (j ? L[j] : LEN) - L[i];
    const f = seg > 0 ? Math.min(1, (s - L[i]) / seg) : 0;
    const [a, b] = MAPF(P[i].x + (P[j].x - P[i].x) * f, P[i].z + (P[j].z - P[i].z) * f);
    o.setAttribute('transform', 'translate(' + a + ' ' + b + ')');
    if (r.mmWob > 0) {
      r.mmWob -= dt;
      const kk = Math.max(0, r.mmWob / 0.6);
      MM.w[k].setAttribute(
        'transform',
        'rotate(' +
          (Math.sin((0.6 - r.mmWob) * 30) * 24 * kk).toFixed(1) +
          ') scale(' +
          (1 + 0.18 * kk).toFixed(2) +
          ')'
      );
      if (r.mmWob <= 0) MM.w[k].removeAttribute('transform');
    }
  }
}
