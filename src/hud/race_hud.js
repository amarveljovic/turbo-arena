// ---------- the display during the race, once per picture: place, lap, time, colour veil, result card ----------
// Only what has changed is written into the page: every write costs time on the phone.
const HUDC = { lap: '', time: '', tint: '', lapE: $('lapN'), timeE: $('time') };

function hudTick(dt, t) {
  hudRoll(dt);
  hudDrift();
  hudIncoming();
  mmTick(dt, t);
  hudTint();
  hudPlace();
  hudLap();
  hudResult(dt);
}

// veil over the picture: rain, or slowed down
function hudTint() {
  const tint = RACE.rain > 0 ? 'rain on' : st.slow > 0 ? 'blue on' : '';
  if (HUDC.tint === tint) return;
  HUDC.tint = tint;
  $('tint').className = tint;
}

function hudPlace() {
  if (st.place === st.lastPlace) return;
  st.lastPlace = st.place;
  const el = $('place');
  el.innerHTML = st.place + '<sup>.</sup>';
  el.className = 'o pop p' + st.place;
  setTimeout(() => el.classList.remove('pop'), 200);
}

// lap and time; the time in every second picture is enough
function hudLap() {
  const lap = `${Math.min(st.lap, LAPS)}/${LAPS}`;
  if (lap !== HUDC.lap) HUDC.lapE.textContent = HUDC.lap = lap;
  if (FRAME & 1) return;
  const time = fmt(st.tot);
  if (time !== HUDC.time) HUDC.timeE.textContent = HUDC.time = time;
}

// the open result card is refreshed twice a second while rivals are still driving
function hudResult(dt) {
  if (!RACE.fin || !$('res').classList.contains('on')) return;
  resT += dt;
  if (resT <= 0.5) return;
  resT = 0;
  fillResults();
}
