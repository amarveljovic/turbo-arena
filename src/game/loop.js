// ---------- self-test (?bench=1): the AI drives a seeded lap, frame times are logged per section (see bench.js) ----------
let last = performance.now();
let AUTO = false;
if (/[?&]bench=/.test(location.search)) {
  window.__G = {
    get st() {
      return st;
    },
    CER,
    PICK,
    ceStart,
    chooseRider,
    choosePart,
    racers,
    RACE,
    R,
    BOOT,
    PERF,
    QA,
    setTier,
    SEC,
    N,
    TIERS,
    BUILD,
    restart,
    set auto(v) {
      AUTO = !!v;
    },
    setPR(v) {
      PR = v;
      R.setPixelRatio(PR);
      resize();
    }
  };
  import('./bench.js').catch(() => {});
}
let sndAcc = 0;
let sndN = 0;
// even motion: browsers report frame times with noise (Safari rounds them to whole milliseconds: 16, 17, 17, 16 ...).
// The game advances by the display's real frame interval instead, so every frame moves exactly the same distance.
const PACE = { p: 1 / 60, buf: [], n: 0 };
function pace(raw) {
  const b = PACE.buf;
  b.push(raw);
  if (b.length > 45) b.shift();
  if (++PACE.n % 15 === 0 && b.length >= 15) {
    const s = b.slice().sort((x, y) => x - y);
    const med = s[s.length >> 1];
    let best = 60;
    let bd = 1;
    for (const hz of [144, 120, 90, 75, 60, 50, 48, 40, 30, 24, 20]) {
      const d = Math.abs(med * hz - 1);
      if (d < bd) {
        bd = d;
        best = hz;
      }
    }
    PACE.p = bd < 0.08 ? 1 / best : med;
  }
  const k = Math.max(1, Math.round(raw / PACE.p));
  return Math.abs(raw - k * PACE.p) < PACE.p * 0.3 ? k * PACE.p : raw;
}
const CAP30 = { t: 0, shown: false };
function cap30(dt) {
  // v24.5: only once the automatic picture steps are settled (while it still tries lighter steps, 30 fps is not the
  // battery saver)
  if (CAP30.shown || !RACE.go || PAUSED || st.fin || !QA.done) return;
  if (PACE.p > 1 / 40 && PACE.p < 1 / 25) {
    CAP30.t += dt;
    if (CAP30.t > 3) {
      CAP30.shown = true;
      note('Nur 30 FPS: Stromsparmodus an? Für 60 FPS ausschalten', '#ffd27a');
      const m = $('msg');
      clearTimeout(flash.t);
      flash.t = setTimeout(() => m.classList.remove('on'), 4500);
    }
  } else {
    CAP30.t = 0;
  }
}
function loop(now) {
  const raw = (now - last) / 1000;
  const dt = raw < 0.25 ? Math.min(0.05, pace(raw)) : 0.05;
  last = now;
  if (raw < 0.25) quality(raw);
  if (resize.h > resize.w) {
    requestAnimationFrame(loop);
    return;
  }
  const j0 = performance.now();
  if (!PAUSED) {
    if (HSTOP > 0) HSTOP -= dt;
    else step(dt);
  }
  if (AC && ENG) {
    sndAcc += dt;
    if (++sndN % 3 === 0) {
      sound(sndAcc);
      sndAcc = 0;
    }
  }
  physLerp(true);
  render(PAUSED ? 0 : dt, now / 1000);
  physLerp(false);
  perfFrame(raw, performance.now() - j0);
  cap30(dt);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
