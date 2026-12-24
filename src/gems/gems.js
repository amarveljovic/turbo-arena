// ---------- gems: counter per rider for the running race (0..10) ----------
function gemHud(force) {
  const n = st.gems;
  if (!force && gemHud.n === n) return;
  const up = gemHud.n !== undefined && n > gemHud.n;
  gemHud.n = n;
  $('gemN').textContent = String(n).padStart(2, '0');
  const b = $('gemBox');
  b.classList.toggle('max', n >= GEM.max);
  if (force) {
    b.classList.remove('pop');
    return;
  }
  if (up && n >= GEM.max) flash('10 Edelsteine: Tempo-Bonus!', '#7ff6ff');
}
function gemLoss(r, n = GEM.loss) {
  if (r.fin || r.gems <= 0) return;
  const had = r.gems;
  r.gems = Math.max(0, r.gems - n);
  r.gemLost = had - r.gems;
  if (r.me) {
    gemHud();
    const b = $('gemBox');
    b.classList.remove('lose');
    void b.offsetWidth;
    b.classList.add('lose');
    if (window.__gemLog) window.__gemLog.push(['loss', RACE.t, had, r.gems]);
  }
  if (r.me || dist2(r, st) < 900) spray(SHARD, Math.min(4, had - r.gems), spot(r, 0, 1.2), ['#7ff6ff'], 5, 6, 0.8, 0.3);
}
function gemTick(dt) {
  for (let gk = 0; gk < gems.length; gk++) {
    const g = gems[gk];
    if (g.t > 0) {
      g.t -= dt;
      if (g.t <= 0) g.m.visible = true;
      continue;
    }
    if (!g.m.visible || !RACE.go) continue;
    const gp = g.m.position;
    for (const r of racers) {
      if (r.fin || r.fall) continue;
      const dx = gp.x - r.x;
      const dz = gp.z - r.z;
      if (dx * dx + dz * dz < 3.2 && r.y < 2) {
        g.m.visible = false;
        g.t = 7;
        if (r.gems < GEM.max) r.gems++;
        if (r.me) {
          gemHud();
          beep(1660, 0.08, 0.04);
          if (window.__gemLog) window.__gemLog.push(['pick', RACE.t, r.gems]);
        }
        if (r.me || dist2(r, st) < 900) gemFx(gp, 5);
        break;
      }
    }
  }
}
