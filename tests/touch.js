// node tests/touch.js [seite]   Echte Mehrfinger-Eingaben über Chrome (CDP): Gas halten, Stick rechts und Drift, im selben Griff gegenlenken,
// Daumen senkrecht, Ruhezone, Item antippen mit vier Fingern, Loslassen, Fensterwechsel und Pause setzen alles auf neutral.
// Soll: alle 23 Prüfungen "OK".
(async () => {
  const { p, ctx, close } = await require('./lib/spiel').open(process.argv[2], { size: [956, 440], touch: true });
  await p.evaluate(() => {
    const G = window.__G;
    document.getElementById('start').classList.remove('on');
    G.reset();
    G.RACE.wait = false;
    G.RACE.go = true;
    G.RACE.cd = 0;
    G.st.item = 'turbo';
  });
  const c = async id =>
    p.evaluate(id => {
      const r = document.getElementById(id).getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2, r.width];
    }, id);
  const gas = await c('gas'),
    dr = await c('drift'),
    ib = await c('ib'),
    pad = await c('pad');
  const F = await p.evaluate(() => (document.getElementById('pad').offsetWidth / 2) * 0.84);
  console.log('layout', JSON.stringify({ gas, dr, ib, pad, fullLockPx: +F.toFixed(1) }));
  const cdp = await ctx.newCDPSession(p);
  const pts = new Map();
  const send = async type =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: [...pts.entries()].map(([id, [x, y]]) => ({ x, y, id, radiusX: 8, radiusY: 8, force: 1 }))
    });
  const down = async (id, x, y) => {
      pts.set(id, [x, y]);
      await send('touchStart');
    },
    move = async (id, x, y) => {
      pts.set(id, [x, y]);
      await send('touchMove');
    },
    up = async id => {
      const [x, y] = pts.get(id);
      pts.delete(id);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ x, y, id }] });
    };
  const state = async l => {
    await p.waitForTimeout(60);
    const s = await p.evaluate(() => {
      const G = window.__G,
        k = document.getElementById('padDot').style.transform;
      return { steer: +G.inp.steer.toFixed(3), gas: G.inp.gas, drift: G.inp.drift, item: G.st.item, knob: k };
    });
    console.log(l.padEnd(44), JSON.stringify(s));
    return s;
  };
  const ok = [];
  const chk = (n, c) => {
    ok.push([n, c]);
    if (!c) console.log('  FAIL', n);
  };
  const [px, py] = pad;
  await down(1, gas[0], gas[1]);
  let s = await state('gas down');
  chk('gas', s.gas && !s.drift);
  await down(2, px + F * 0.6, py + 4);
  s = await state('thumb lands right on the stick (60 %)');
  chk('right at once, graded', s.steer < -0.4 && s.steer > -0.7);
  await down(3, dr[0], dr[1]);
  s = await state('drift down (3 fingers)');
  chk('drift+gas+right', s.gas && s.drift && s.steer < -0.4);
  await move(2, px + F * 0.6 - 4, py + 4);
  s = await state(' 4 px back to the left');
  chk('small counter-move changes value', s.steer > -0.57 && s.steer < -0.3);
  // slide the thumb over to the left in 6 steps (~90 ms) without lifting: right -> left in the same touch
  for (let k = 1; k <= 6; k++) await move(2, px + F * 0.6 - (F * 1.2 * k) / 6, py + 4 + k);
  s = await state('thumb slid to 60 % left (same touch)');
  chk('left without lifting, drift+gas kept', s.steer > 0.4 && s.steer < 0.7 && s.drift && s.gas);
  await move(2, px - F * 0.6, py - 38);
  s = await state('thumb moves 40 px up');
  chk('vertical does nothing', s.steer > 0.4 && s.steer < 0.7 && s.gas && s.drift);
  await move(2, px + F * 1.9, py - 38);
  s = await state('thumb far past full right');
  chk('full lock right', s.steer < -0.99);
  await move(2, px + F * 1.9 - F * 2, py - 38);
  s = await state('back 2 x full travel to the left');
  chk('full left after the same short way', s.steer > 0.99);
  await move(2, px + F * 1.9 - F, py - 38);
  s = await state('half of it back = straight');
  chk('straight in the middle', Math.abs(s.steer) < 0.02);
  await move(2, px + F * 1.9 - F + 2, py - 36);
  s = await state(' 2 px jitter');
  chk('dead zone against jitter', s.steer === 0);
  await move(2, px + F * 1.9 - F - 6, py - 36);
  s = await state(' 6 px left');
  chk('just outside the dead zone it reacts', s.steer > 0.02 && s.steer < 0.15);
  await down(4, ib[0], ib[1]);
  s = await state('item tap (4 fingers)');
  chk('item used, others kept', s.item === null && s.gas && s.drift && s.steer > 0.02);
  await up(4);
  s = await state('item finger up');
  chk('still all', s.gas && s.drift && s.steer > 0.02);
  await up(1);
  s = await state('gas finger up, drift held');
  chk('drift stays', s.drift);
  await down(1, gas[0] + 10, gas[1] - 6);
  await up(3);
  s = await state('gas again, drift finger up');
  chk('gas only', s.gas && !s.drift);
  await move(1, dr[0], dr[1]);
  s = await state('gas thumb rolls onto drift');
  chk('roll adds drift', s.gas && s.drift);
  await move(1, gas[0], gas[1]);
  s = await state('rolls back');
  chk('roll back', s.gas && !s.drift);
  await up(2);
  s = await state('steer thumb up');
  chk('steer zero, knob home', s.steer === 0 && s.gas && !s.knob);
  await down(5, px + 150, py - 110);
  s = await state('thumb lands away from the stick');
  chk('floating start = straight', s.steer === 0);
  await move(5, px + 150 - F * 0.5, py - 110);
  s = await state(' 50 % to the left from there');
  chk('steers from where it landed', s.steer > 0.35 && s.steer < 0.6);
  await p.evaluate(() => dispatchEvent(new Event('blur')));
  s = await state('app loses focus while steering');
  chk('blur = neutral', s.steer === 0 && !s.gas);
  await up(5);
  await up(1);
  await down(6, px - F * 0.8, py);
  s = await state('steer again');
  await p.evaluate(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
  s = await state('visibility change');
  chk('app switch = neutral', s.steer === 0);
  await up(6);
  s = await state('all up');
  chk('clean', !s.gas && !s.drift && s.steer === 0);
  console.log(ok.filter(x => x[1]).length + '/' + ok.length + ' checks ok');
  await close();
  process.exit(ok.every(x => x[1]) ? 0 : 1);
})();
