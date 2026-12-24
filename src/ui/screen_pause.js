// ---------- picture size, full screen, start screen and pause menu ----------
function resize() {
  const cv = $('c');
  const w = Math.max(1, Math.round(cv.clientWidth || innerWidth));
  const h = Math.max(1, Math.round(cv.clientHeight || innerHeight));
  if (w === resize.w && h === resize.h && PR === resize.p) return;
  resize.w = w;
  resize.h = h;
  resize.p = PR;
  R.setSize(w, h, false);
  comp.setPixelRatio(PR);
  comp.setSize(w, h);
  cam.aspect = w / h;
  cam.updateProjectionMatrix();
}
addEventListener('resize', resize);
if (window.ResizeObserver) new ResizeObserver(() => resize()).observe($('c'));
addEventListener('pageshow', () => {
  resize.w = 0;
  resize();
});
addEventListener('orientationchange', () => {
  resize();
  setTimeout(resize, 250);
  setTimeout(resize, 700);
});
if (window.visualViewport) visualViewport.addEventListener('resize', resize);
document.addEventListener('fullscreenchange', resize);
document.addEventListener('webkitfullscreenchange', resize);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    resize();
    setTimeout(resize, 300);
  }
});
const FS = { el: document.documentElement };
FS.can = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
function goFull() {
  try {
    const el = FS.el;
    const f = el.requestFullscreen || el.webkitRequestFullscreen;
    if (f && !(document.fullscreenElement || document.webkitFullscreenElement)) {
      const p = f.call(el, { navigationUI: 'hide' });
      if (p && p.catch) p.catch(() => {});
    }
    if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
  } catch (e) {}
}
if (FS.can) $('fsBtn').style.display = '';
$('fsBtn').addEventListener('click', () => {
  if (document.fullscreenElement || document.webkitFullscreenElement) {
    (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  } else {
    goFull();
  }
});
resize();
setupMap();
reset();
RACE.wait = true;
// start screen (exactly one button) and pause menu
$('startBtn').addEventListener('click', () => {
  if (!BOOT.ready) return;
  audio();
  askMotion();
  goFull();
  $('start').classList.remove('on');
  RACE.wait = false;
  hideTip();
  setTimeout(resize, 300);
});
const setPause = on => {
  PAUSED = on;
  $('pause').classList.toggle('on', on);
  if (on) {
    clearTouch();
    if (PERF.on) $('perfRep').textContent = perfReport();
  }
};
$('pauseBtn').addEventListener('click', () => {
  if (!RACE.wait) setPause(true);
});
$('pResume').addEventListener('click', () => setPause(false));
$('pRestart').addEventListener('click', () => {
  restart();
  audio();
});
$('pBuzz').hidden = !canBuzz;
const buzzText = () => {
  $('pBuzz').textContent = 'Vibration: ' + (SAVE.d.buzz === false ? 'aus' : 'an');
};
buzzText();
$('pBuzz').addEventListener('click', () => {
  SAVE.d.buzz = SAVE.d.buzz === false;
  SAVE.save();
  buzzText();
  if (canBuzz && SAVE.d.buzz) navigator.vibrate(BUZZ.turbo);
});
for (const [id, k] of [
  ['vMus', 'mus'],
  ['vEng', 'eng']
]) {
  const el = $(id);
  el.value = VOL[k];
  el.addEventListener('input', () => {
    VOL[k] = +el.value;
    try {
      localStorage.setItem('turboArenaVol', JSON.stringify(VOL));
    } catch (e) {}
  });
}
addEventListener('keydown', e => {
  if ((e.code === 'Escape' || e.code === 'KeyP') && !RACE.wait) setPause(!PAUSED);
});
document.addEventListener('visibilitychange', () => {
  clearTouch();
  if (document.hidden && !RACE.wait && !RACE.fin) setPause(true);
  last = performance.now();
});
addEventListener('pagehide', clearTouch);
