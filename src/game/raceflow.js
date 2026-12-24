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
    if (!r.me) r.ai = aiNew(r.id);
  });
  clearItems();
  GUARD.list.forEach(q => {
    q.r = null;
    q.g.visible = false;
  });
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
    pingFrom: 0,
    rareBusy: 0,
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
  // 2.4 s to see his face, then the podium, and the result card at its end. After a restart within that time: nothing.
  setTimeout(() => {
    if (!RACE.fin) return;
    big.classList.remove('on');
    ceStart();
  }, 2400);
}

// ---------- result card: podium, ranking with the gaps, best lap, gems ----------
// filled again and again while it is open, because rivals may still be driving
function fillResults() {
  const list = standings();
  $('rTot').textContent = `${st.place}. Platz · ${fmt(st.laps.reduce((a, b) => a + b, 0))}`;
  fillPodium(list.slice(0, 3));
  fillRanking(list);
  const best = fmt(Math.min(...st.laps));
  const record = !RACE.rec && bestTot ? ` · Rekord <b>${fmt(bestTot)}</b>` : '';
  const laps = st.laps.map(fmt).join(' · ');
  $('rBest').innerHTML = `<span>⏱</span> Beste Runde <b>${best}</b>${record}<small>${laps}</small>`;
  $('rRec').classList.toggle('on', !!RACE.rec);
  fillGems();
}
const headOf = r => MM.url[racers.indexOf(r)]; // the picture from the minimap

// second, first and third place side by side; drawn again only when somebody else gets onto it
function fillPodium(top) {
  const pod = $('podium');
  const key = RACE.id + top.map(r => r.id).join();
  if (pod.dataset.k === key) return;
  pod.dataset.k = key;
  const step = i => {
    const r = top[i];
    if (!r) return '';
    const head = headOf(r);
    const picture = head ? `<img src="${head}" alt="">` : '';
    const block = `<i style="height:${[58, 42, 30][i]}px">${i + 1}</i>`;
    return `<div class="p${i + 1}${r.me ? ' me' : ''}">${picture}<span>${r.name}</span>${block}</div>`;
  };
  pod.innerHTML = [1, 0, 2].map(step).join('');
}

// one row per racer; the rows stay and only change their order
function fillRanking(list) {
  const rows = $('rLaps');
  if (rows.dataset.k !== RACE.id) {
    rows.dataset.k = RACE.id;
    rows.innerHTML = '';
    list.forEach((r, i) => {
      const row = document.createElement('li');
      row.dataset.id = r.id;
      row.style.setProperty('--i', i);
      if (r.me) row.className = 'me';
      row.innerHTML = `<b></b><img alt=""><span>${r.name}</span><em></em>`;
      rows.append(row);
    });
  }
  // whoever is still driving gets an estimate from distance and speed, marked with ~
  const time = r => (r.fin ? r.finT : RACE.t + Math.max(0, LEN * LAPS - progOf(r)) / Math.max(18, r.spd || 0));
  const first = time(list[0]);
  const gap = r => {
    const s = Math.max(0, time(r) - first)
      .toFixed(1)
      .replace('.', ',');
    return `${r.fin ? '' : '~'}+${s} s`;
  };
  for (const r of list) {
    const row = rows.querySelector(`[data-id="${r.id}"]`);
    const [place, picture, , text] = row.children;
    const head = headOf(r);
    row.style.order = r.place;
    place.textContent = r.place;
    if (head && picture.getAttribute('src') !== head) picture.src = head;
    text.textContent = r.place > 1 ? gap(r) : r.fin ? fmt(r.finT) : 'vorn';
  }
}

// the gems of this race, counted up once
function fillGems() {
  if (RACE.gemsShown === RACE.id) return;
  RACE.gemsShown = RACE.id;
  const won = RACE.credit;
  const all = SAVE.d.gems;
  const before = all - (won || 0);
  const plus = won === null || won === undefined ? '' : '💎 +<b id="rGa">0</b> · ';
  $('rGems').innerHTML = `${plus}Guthaben <b id="rGb">${before}</b>`;
  setTimeout(() => {
    countUp($('rGa'), 0, won);
    countUp($('rGb'), before, all);
  }, 900);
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
