// ---------- the start: waiting for everybody, three lamps, rocket start ----------
function countdownStep(dt, gas) {
  // it only begins once all twelve have arrived (a slow connection), but after 90 s at the latest
  if (RACE.cd > 3.5 && !racersReady() && (RACE.hold = (RACE.hold || 0) + dt) < 90) {
    const half = Math.floor(RACE.hold * 2);
    if (half !== RACE.holdN) {
      RACE.holdN = half;
      if (half % 2 === 0) flash('Fahrer laden …', '#ffffff');
    }
    return;
  }
  RACE.cd -= dt;
  st.cd = RACE.cd;
  const count = Math.ceil(RACE.cd);
  if (count !== RACE.lastC && count <= 3 && count > 0) {
    shout(count);
    RACE.lastC = count;
    setLamps(4 - count, false);
    if (!elPlay('cd' + count, 0.9)) beep(440, 0.15);
  }
  // rocket start: press gas when the "2" appears and hold it; a near miss is just a normal start
  st.gas = gas;
  if (!gas) RACE.gasAt = null;
  else if (RACE.gasAt === null) RACE.gasAt = RACE.cd;
  RACE.charge = gas && RACE.gasAt <= 2.02 && RACE.gasAt >= 1.35;
  if (RACE.charge) {
    const k = Math.min(1, (RACE.gasAt - RACE.cd) / 1.4);
    if (dice() < 0.5 + k) revFx(st, k);
  }
  if (RACE.cd <= 0) raceOff();
}

function raceOff() {
  RACE.go = true;
  racers.forEach(r => (r.go = true));
  setLamps(3, true);
  shout('LOS!');
  buzz('go');
  if (!elPlay('cdgo', 0.9)) beep(880, 0.3);
  setTimeout(() => {
    if (RACE.go && !st.fin) big.classList.remove('on');
  }, 700);
  const rocket = r =>
    Object.assign(r, {
      spd: FAHR.startTempo,
      boost: FAHR.startDauer,
      bMul: FAHR.startMul,
      bSoft: true,
      bCol: '#ffb020'
    });
  if (RACE.charge) {
    rocket(st);
    st.kick = 0.35;
    st.boostEdge = true;
    sfx('turbo', 'start');
    flash('Raketenstart!');
  }
  racers.forEach(r => {
    if (!r.me && Math.random() < 0.4) rocket(r);
  });
}
