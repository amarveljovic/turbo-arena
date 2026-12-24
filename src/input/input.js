// ---------- input ----------
const inp = { steer: 0, gas: false, drift: false, back: false, aimY: 0 };
const lookBack = () => inp.back || !!keys.KeyQ;
// v24.7 aim with the thumb stick: pulled down = backwards (-> 1), pushed up = forwards (-> -1); read when an item is
// used (keyboard: Q = back)
const aimY = () => inp.aimY;
const pad = $('pad');
let padId = null;
// v15.1 steering: an analog thumb stick. Only the sideways travel of the thumb counts (up/down does nothing), the value
// is stepless: a small push = a small correction, half way = a medium bend, full travel (about 84 % of the stick
// radius) = full lock.
// A thumb that lands on the stick steers at once from the stick centre; one that lands elsewhere in the big left touch
// area brings the stick to itself and starts straight. Past full lock the stick follows the thumb, so going from full
// right to full left is always the same short way, in the same touch, without lifting or staying on a narrow strip.
// The finger stays captured until it lifts; lift, cancel, pause, blur, app switch and page hide all give a clean zero.
const lz = $('lz');
const PADK = { raw: 0, full: 50, ox: 0, oy: 0, bx: 0, by: 0, dz: 0.06 };
function padCurve(v) {
  const a = Math.abs(v);
  return a < PADK.dz ? 0 : Math.sign(v) * Math.min(1, Math.pow((a - PADK.dz) / (1 - PADK.dz), 1.15));
}
// drawing only: knob offset (px from the stick centre) and stick offset from its home place
function stickShow(dx, dy, bx = PADK.bx, by = PADK.by) {
  const F = PADK.full;
  const k = Math.max(-F, Math.min(F, dx));
  pad.style.transform = bx || by ? 'translate(' + bx.toFixed(1) + 'px,' + by.toFixed(1) + 'px)' : '';
  $('padDot').style.transform =
    k || dy ? 'translate(' + k.toFixed(1) + 'px,' + Math.max(-12, Math.min(12, dy * 0.3)).toFixed(1) + 'px)' : '';
  $('padFill').style.transform =
    'translateX(' + Math.min(0, k).toFixed(1) + 'px) scaleX(' + Math.abs(k).toFixed(1) + ')';
}
function padStart(e) {
  const R = pad.offsetWidth / 2;
  const hx = pad.offsetLeft + R;
  const hy = pad.offsetTop + R; // home place (layout, without the stick's own offset or snap-back)
  PADK.full = R * 0.84;
  PADK.hx = hx;
  PADK.hy = hy;
  if (Math.hypot(e.clientX - hx, e.clientY - hy) <= R * 1.15) {
    PADK.ox = hx;
    PADK.oy = hy;
  } else {
    PADK.ox = e.clientX;
    PADK.oy = e.clientY;
  }
  padSet(e);
}
function padSet(e) {
  const F = PADK.full;
  const R = F / 0.84;
  let dx = e.clientX - PADK.ox;
  let dy = e.clientY - PADK.oy;
  if (dx > F) PADK.ox += dx - F;
  else if (dx < -F) PADK.ox += dx + F;
  if (dy > R * 0.75) PADK.oy += dy - R * 0.75;
  else if (dy < -R * 0.75) PADK.oy += dy + R * 0.75;
  // the stick stays on screen and inside the left half; a thumb further out simply holds full lock
  PADK.ox = Math.max(R + 4, Math.min(innerWidth * 0.46 - R, PADK.ox));
  PADK.oy = Math.max(innerHeight * 0.34 + R, Math.min(innerHeight - R - 4, PADK.oy));
  dx = e.clientX - PADK.ox;
  dy = e.clientY - PADK.oy;
  inp.aimY = dy > R * 0.68 ? 1 : dy < -R * 0.3 ? -1 : 0;
  const raw = Math.max(-1, Math.min(1, -dx / F));
  PADK.raw = raw;
  const s = padCurve(raw);
  inp.steer = s;
  PADK.bx = PADK.ox - PADK.hx;
  PADK.by = PADK.oy - PADK.hy;
  stickShow(dx, dy);
  if (window.__tlog) window.__tlog.push(['steer', performance.now(), e.pointerId, e.clientX, s]);
}
function padReset() {
  padId = null;
  inp.steer = 0;
  inp.aimY = 0;
  PADK.raw = 0;
  PADK.bx = PADK.by = 0;
  pad.classList.remove('act');
  stickShow(0, 0, 0, 0);
}
// v20.1 look-back button sits on the left (above the stick): a finger that lands on it holds it and never steers
let bbId = null;
const bbEl = $('bb');
const onBb = e => {
  const r = bbEl.getBoundingClientRect();
  return Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)) < r.width * 0.8;
};
function bbSet(on) {
  inp.back = on;
  bbEl.classList.toggle('on', on);
}
lz.addEventListener('pointerdown', e => {
  e.preventDefault();
  if (bbId === null && onBb(e)) {
    bbId = e.pointerId;
    try {
      lz.setPointerCapture(e.pointerId);
    } catch (_) {}
    bbSet(true);
    audio();
    return;
  }
  if (padId !== null) return;
  padId = e.pointerId;
  try {
    lz.setPointerCapture(e.pointerId);
  } catch (_) {}
  pad.classList.add('act');
  padStart(e);
  hideTip();
  audio();
});
lz.addEventListener('pointermove', e => {
  if (e.pointerId === padId) {
    const ce = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
    padSet(ce && ce.length ? ce[ce.length - 1] : e);
  }
});
const padUp = e => {
  if (e.pointerId === bbId) {
    bbId = null;
    bbSet(false);
    return;
  }
  if (e.pointerId !== padId) return;
  padReset();
};
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => lz.addEventListener(t, padUp));
// right hand: every finger keeps the button it landed on until it lifts; rolling the thumb onto the neighbouring button
// adds that one too.
const rzEl = $('rz');
const rz = new Map();
const BTN = [
  ['gas', $('gas')],
  ['drift', $('drift')],
  ['item', $('ib')]
];
function hitBtn(x, y) {
  let best = null;
  let bd = 1e9;
  for (const [k, el] of BTN) {
    const r = el.getBoundingClientRect();
    const d = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2)) / (r.width / 2);
    if (d < bd) {
      bd = d;
      best = k;
    }
  }
  return bd < 1.75 ? best : null;
}
function rUpd() {
  let g = false;
  let d = false;
  for (const v of rz.values()) {
    if (v.base === 'gas' || v.over === 'gas') g = true;
    if (v.base === 'drift' || v.over === 'drift') d = true;
  }
  inp.gas = g;
  inp.drift = d;
  $('gas').classList.toggle('on', g);
  $('drift').classList.toggle('on', d);
  if (window.__tlog) window.__tlog.push(['btn', performance.now(), g, d]);
}
// v16 AUTO: a tap switches automatic gas on/off (default off). It only gives gas once the race runs (the start trick at
// "2" stays manual); off means the real button state again at once. Stun, fall/rescue and the finish override it in
// drive().
let AUTOGAS = false;
function setAuto(on) {
  AUTOGAS = !!on;
  $('auto').classList.toggle('on', AUTOGAS);
  $('auto').setAttribute('aria-pressed', AUTOGAS);
  if (AC) beep(AUTOGAS ? 990 : 660, 0.06, 0.04);
  if (window.__tlog) window.__tlog.push(['auto', performance.now(), AUTOGAS]);
}
function onAuto(x, y) {
  const r = $('auto').getBoundingClientRect();
  return x >= r.left - 8 && x <= r.right + 8 && y >= r.top - 8 && y <= r.bottom + 6;
}
addEventListener('keydown', e => {
  if (e.code === 'KeyG' && !e.repeat) setAuto(!AUTOGAS);
});
rzEl.addEventListener('pointerdown', e => {
  e.preventDefault();
  if (onAuto(e.clientX, e.clientY)) {
    setAuto(!AUTOGAS);
    audio();
    return;
  }
  const k = hitBtn(e.clientX, e.clientY);
  if (!k) return;
  try {
    rzEl.setPointerCapture(e.pointerId);
  } catch (_) {}
  rz.set(e.pointerId, { base: k, over: k });
  if (k === 'item') {
    $('ib').classList.add('on');
    audio();
    useItem(st);
    if (window.__tlog) window.__tlog.push(['item', performance.now()]);
  }
  rUpd();
  hideTip();
  audio();
});
rzEl.addEventListener('pointermove', e => {
  const v = rz.get(e.pointerId);
  if (!v || v.base === 'item') return;
  const k = hitBtn(e.clientX, e.clientY);
  const o = k && k !== 'item' ? k : v.base;
  if (o !== v.over) {
    v.over = o;
    rUpd();
  }
});
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t =>
  rzEl.addEventListener(t, e => {
    const v = rz.get(e.pointerId);
    if (!v) return;
    if (v.base === 'item') $('ib').classList.remove('on');
    rz.delete(e.pointerId);
    rUpd();
  })
);
function clearTouch() {
  rz.clear();
  rUpd();
  padReset();
  bbId = null;
  bbSet(false);
  inp.trick = false;
  $('ib').classList.remove('on');
}
addEventListener('blur', clearTouch);
// motion trick: a short, sharp flick (rotation-rate spike) counts; slow tilts and normal hand movement are ignored
const MOT = { ok: false, last: 0, base: 0 };
function onMotion(e) {
  const r = e.rotationRate;
  if (!r) return;
  MOT.ok = true;
  const m = Math.hypot(r.alpha || 0, r.beta || 0, r.gamma || 0);
  const now = performance.now();
  MOT.base += (m - MOT.base) * 0.05;
  if (m > 260 && m > MOT.base * 3.2 && now - MOT.last > 450) {
    MOT.last = now;
    if (st && (st.air || nearLip(st))) inp.trick = true;
  }
}
function askMotion() {
  try {
    if (typeof DeviceMotionEvent !== 'undefined' && DeviceMotionEvent.requestPermission)
      DeviceMotionEvent.requestPermission()
        .then(p => {
          if (p === 'granted') addEventListener('devicemotion', onMotion);
        })
        .catch(() => {});
    else addEventListener('devicemotion', onMotion);
  } catch (e) {}
}
const keys = {};
addEventListener('keydown', e => {
  keys[e.code] = 1;
  if (e.code === 'Space') e.preventDefault();
  audio();
  hideTip();
});
addEventListener('keyup', e => (keys[e.code] = 0));
document.addEventListener('contextmenu', e => e.preventDefault());
let tipT = null;
function hideTip() {
  if (!tipT) tipT = setTimeout(() => ($('tip').style.opacity = 0), 3000);
}
setTimeout(hideTip, 2500);

// what the player wants right now (touch or keys), in the form the driving model takes (physics/drive.js)
function playerCtl() {
  const steer = inp.steer || (keys.ArrowLeft || keys.KeyA ? 1 : 0) - (keys.ArrowRight || keys.KeyD ? 1 : 0);
  const drift = !!(inp.drift || keys.Space || keys.ShiftLeft || keys.KeyX);
  const brake = !!(keys.ArrowDown || keys.KeyS || inp.brake);
  const gas = !brake && !!(inp.gas || drift || keys.ArrowUp || keys.KeyW || (AUTOGAS && RACE.go));
  const trick = inp.trick;
  inp.trick = false;
  return { steer, drift, gas, brake, trick };
}
