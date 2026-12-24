// ---------- the course of a race: grid, start lamps, ranking, finish, result table, restart ----------
// start lights in the picture: n red lamps, or all green
function setLamps(n, green) {
  document.querySelectorAll('#lamps i').forEach((el, i) => {
    el.className = green ? 'g' : i < n ? 'r' : '';
  });
  $('lamps').classList.toggle('on', !green || n < 3);
}
// start grid: the player keeps the back row; the eleven rivals are drawn into a new order for every race
function reset() {
  ceStop();
  const ord = [...Array(11).keys()];
  for (let i = 10; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [ord[i], ord[j]] = [ord[j], ord[i]];
  }
  racers.forEach((r, k) => {
    const q = k === 0 ? 0 : ord[k - 1];
    const slot = k === 0 ? PLAYER_SLOT : q < PLAYER_SLOT ? q : q + 1;
    const s = mkState(r.id, ...GRID[slot]);
    Object.assign(r, s);
    if (r.comet) r.comet.visible = false;
    r.model.B.visible = true;
    if (!r.me) {
      const q = r.id;
      r.ai = {
        t: 0,
        line: -7 + ((q * 5.3) % 14),
        wf: 0.12 + ((q * 0.37) % 0.25),
        ph: q * 1.7,
        err: 0.018 + ((q * 0.013) % 0.03),
        boxSkill: 0.6 + ((q * 0.11) % 0.32),
        inside: 2.5 + ((q * 1.7) % 4),
        padSkill: 0.5 + ((q * 0.23) % 0.45),
        rampSkill: 0.4 + ((q * 0.31) % 0.5),
        trickSkill: 0.5 + ((q * 0.19) % 0.45),
        sight: 0.6 + ((q * 0.07) % 0.35),
        react: 0.12 + ((q * 0.05) % 0.2),
        wide: 0,
        wideO: 0,
        boxRow: -1,
        boxGo: false,
        boxO: 0,
        padI: -1,
        padGo: false,
        rampI: -1,
        rampGo: false,
        drift: 0,
        driftCool: 2 + Math.random() * 4,
        useT: 0,
        hamAt: null,
        hamFor: null,
        pass: 0,
        passO: 0,
        trickWait: 0
      };
    }
  });
  traps.splice(0).forEach(t => S.remove(t.mesh));
  X16.splice(0).forEach(o => S.remove(o.m));
  GUARD.list.forEach(q => {
    q.r = null;
    q.g.visible = false;
  });
  drones.splice(0).forEach(d => S.remove(d.mesh));
  balls.splice(0).forEach(b => S.remove(b.m));
  boxes.forEach(b => {
    b.t = 0;
    b.m.scale.setScalar(0.01);
  });
  critters.forEach(c => c.hit.clear());
  TRACK.reset();
  $('tint').className = HUDC.tint = '';
  FW.stop();
  SKID.clear();
  partClear();
  Object.assign(RACE, {
    t: 0,
    go: false,
    droneN: 0,
    droneMax: 2,
    cd: 3.6,
    lastC: 4,
    gasAt: null,
    fin: false,
    fw: false,
    charge: false,
    srBusy: 0,
    rain: 0,
    rainBy: null,
    hold: 0,
    id: Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36),
    credit: null
  });
  st = racers[0];
  setLamps(0, false);
  $('res').classList.remove('on');
  gemHud(true);
  gems.forEach(g => {
    g.m.visible = true;
    g.t = 0;
  });
  camInit = false;
  big.classList.remove('on');
  hudItem();
  $('inc').classList.remove('on');
  resT = 0;
  standings();
}
function standings() {
  for (const r of racers) r.prog = r.fin ? 1e7 - r.finT * 100 : progOf(r);
  const s = [...racers].sort((a, b) => b.prog - a.prog);
  s.forEach((r, i) => (r.place = i + 1));
  return s;
}
function finish(r) {
  r.fin = true;
  r.finT = RACE.t;
  r.dDir = 0;
  r.pick = false;
  if (!r.me) return;
  const tot = r.laps.reduce((a, b) => a + b, 0);
  let rec = false;
  if (bestTot === null || tot < bestTot) {
    bestTot = tot;
    rec = true;
    try {
      localStorage.setItem(BEST_KEY, tot);
    } catch (e) {}
  }
  if (SAVE.credit(RACE.id, r.gems, r.place, tot)) RACE.credit = r.gems;
  saveHud();
  RACE.fin = true;
  RACE.rec = rec;
  shout(r.place + '. Platz!');
  elPlay('finish', 0.6);
  for (let k = 0; k < 5; k++)
    setTimeout(
      () => firework(r.x + (Math.random() - 0.5) * 60, 30 + Math.random() * 25, r.z + (Math.random() - 0.5) * 60, 40),
      k * 260
    );
  setTimeout(() => {
    if (!RACE.fin) return;
    big.classList.remove('on');
    ceStart();
  }, 2400);
  // v21.8: podium ceremony first, the result card comes up at its end  // v20.6: 2.4 s to see AyVe's face first (a
  // restart inside these 2.4 s must not bring the old result card up)
}
function fillResults() {
  const r = st;
  const tot = r.laps.reduce((a, b) => a + b, 0);
  const S = standings();
  const top = S.slice(0, 3);
  const pod = $('podium');
  const ol = $('rLaps');
  const head = q => MM.url[racers.indexOf(q)];
  const k = RACE.id + top.map(q => q.id).join();
  if (pod.dataset.k !== k) {
    pod.dataset.k = k;
    pod.innerHTML = [1, 0, 2]
      .map(i => {
        const q = top[i];
        if (!q) return '';
        const u = head(q);
        return (
          '<div class="p' +
          (i + 1) +
          (q.me ? ' me' : '') +
          '">' +
          (u ? '<img src="' + u + '" alt="">' : '') +
          '<span>' +
          q.name +
          '</span><i style="height:' +
          [58, 42, 30][i] +
          'px">' +
          (i + 1) +
          '</i></div>'
        );
      })
      .join('');
  }
  $('rTot').textContent = r.place + '. Platz · ' + fmt(tot);
  const eta = q => (q.fin ? q.finT : RACE.t + Math.max(0, LEN * LAPS - progOf(q)) / Math.max(18, q.spd || 0));
  const t1 = eta(S[0]); // gap to the leader; not finished = estimate from distance left and speed
  if (ol.dataset.k !== RACE.id) {
    ol.dataset.k = RACE.id;
    ol.innerHTML = '';
    S.forEach((q, i) => {
      const li = document.createElement('li');
      li.dataset.id = q.id;
      li.style.setProperty('--i', i);
      if (q.me) li.className = 'me';
      li.innerHTML = '<b></b><img alt=""><span>' + q.name + '</span><em></em>';
      ol.append(li);
    });
  }
  S.forEach(q => {
    const li = ol.querySelector('[data-id="' + q.id + '"]');
    const im = li.children[1];
    const u = head(q);
    li.style.order = q.place;
    li.children[0].textContent = q.place;
    if (u && im.getAttribute('src') !== u) im.src = u;
    li.children[3].textContent =
      q.place === 1
        ? q.fin
          ? fmt(q.finT)
          : 'vorn'
        : (q.fin ? '' : '~') +
          '+' +
          Math.max(0, eta(q) - t1)
            .toFixed(1)
            .replace('.', ',') +
          ' s';
  });
  $('rBest').innerHTML =
    '<span>⏱</span> Beste Runde <b>' +
    fmt(Math.min(...r.laps)) +
    '</b>' +
    (RACE.rec ? '' : bestTot ? ' · Rekord <b>' + fmt(bestTot) + '</b>' : '') +
    '<small>' +
    r.laps.map(fmt).join(' · ') +
    '</small>';
  $('rRec').classList.toggle('on', !!RACE.rec);
  if (RACE.cu !== RACE.id) {
    RACE.cu = RACE.id;
    const c = RACE.credit;
    const g = SAVE.d.gems;
    $('rGems').innerHTML =
      (c !== null && c !== undefined ? '💎 +<b id="rGa">0</b> · ' : '') +
      'Guthaben <b id="rGb">' +
      (c ? g - c : g) +
      '</b>';
    setTimeout(() => {
      countUp($('rGa'), 0, c);
      countUp($('rGb'), g - (c || 0), g);
    }, 900);
  }
}
function countUp(el, a, b) {
  if (!el || a === b) {
    if (el) el.textContent = b;
    return;
  }
  let t = 0;
  const iv = setInterval(() => {
    t += 0.04;
    const k = Math.min(1, t / 1.2);
    el.textContent = Math.round(a + (b - a) * (1 - (1 - k) * (1 - k)));
    if (k >= 1) clearInterval(iv);
  }, 40);
}
function confetti() {
  const c = $('rConf');
  const col = ['#ffcf5e', '#7a5cff', '#ff5fae', '#fff0c2', '#6fe9ff'];
  c.innerHTML = '';
  for (let i = 0; i < 44; i++) {
    const e = document.createElement('i');
    e.style.cssText =
      'left:' +
      Math.random() * 100 +
      '%;background:' +
      col[i % 5] +
      ';animation-delay:' +
      (Math.random() * 0.9).toFixed(2) +
      's;animation-duration:' +
      (2.4 + Math.random() * 1.4).toFixed(2) +
      's;--dx:' +
      ((Math.random() - 0.5) * 18).toFixed(1) +
      'vw';
    c.append(e);
  }
  setTimeout(() => {
    c.innerHTML = '';
  }, 5000);
}
function restart() {
  clearTouch();
  reset();
  PERF.n = 0;
  PERF.hit.length = 0;
  RACE.wait = false;
  PAUSED = false;
  $('pause').classList.remove('on');
  $('start').classList.remove('on');
}
$('again').addEventListener('click', restart);
$('rMenu').addEventListener('click', () => {
  clearTouch();
  reset();
  PERF.n = 0;
  PERF.hit.length = 0;
  RACE.wait = true;
  $('start').classList.add('on');
});
