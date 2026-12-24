// ---------- HUD: item window roulette, item button, incoming warning ----------
const rollUI = { t: 0, last: -1 };
// ---------- item slots: front (used) and back (moves up); every item shows its rendered 3D model ----------
// every item shows a picture of its own 3D model (taken once at the start, ui/portraits.js). Group colour on the frame:
// T orange, V blue, N green, A red, S purple.
const ITEM_PIC = {};
const icon = k => (ITEM_PIC[fam(k)] ? '<img alt="" src="' + ITEM_PIC[fam(k)] + '">' : '');
const slotImg = (k, n) =>
  // 3 capsules = 3 pictures, one less after each use
  !k ? '' : k === 'turbo3' ? '<span class="c3">' + icon(k).repeat(n || 3) + '</span>' : icon(k);
function hudItem() {
  const a = st.item;
  const b = st.item2;
  const fa = slotImg(a, st.icount);
  $('itemIcon').innerHTML = fa;
  $('ibIcon').innerHTML = fa;
  $('item2Icon').innerHTML = slotImg(b, st.icount2);
  for (const [e, k] of [
    ['item', a],
    ['item2', b],
    ['ib', a]
  ]) {
    const el = $(e);
    el.classList.toggle('has', !!k);
    el.dataset.g = k ? IG[k] : '';
  }
  $('item').setAttribute('aria-label', a ? 'Item: ' + ITEMS[a].n : 'Item-Slot leer');
  if (a && a !== hudItem.f) flashName(ITEMS[a].n);
  hudItem.f = a;
}
function flashName(n) {
  const e = $('itemName');
  e.textContent = n;
  e.classList.remove('on');
  void e.offsetWidth;
  e.classList.add('on');
}
function hudRoll(dt) {
  const two = !!st.rollItem2;
  const back = !!st.item;
  $('item').classList.toggle('roll', st.roll > 0 && (two || !back));
  $('item2').classList.toggle('roll', st.roll > 0 && (two || back));
  if (st.roll <= 0) return;
  rollUI.t += dt;
  const el = 1.15 - st.roll;
  const step = el < 0.65 ? 0.055 : el < 0.9 ? 0.11 : 0.2;
  const ix = Math.floor(el / step);
  if (ix !== rollUI.last) {
    rollUI.last = ix; // v24.2: with a double box both slots spin at the same time
    if (two || !back) $('itemIcon').innerHTML = slotImg(IKEYS[(ix * 5 + st.id) % IKEYS.length], 0);
    if (two || back) $('item2Icon').innerHTML = slotImg(IKEYS[(ix * 5 + st.id + (two ? 3 : 0)) % IKEYS.length], 0);
    sfx('tick');
  }
}
const incEl = $('inc');
let incType = null;
// v21.2: edge arrow showing which side the incoming item comes from (camera frame), vibration once per warning
const incArr = $('incArr');
function hudIncoming() {
  const inc = st.inc;
  if (!inc || PAUSED) {
    incEl.classList.remove('on');
    incArr.classList.remove('on');
    incType = null;
    return;
  }
  if (incType !== inc.type) {
    incType = inc.type;
    $('incIcon').innerHTML = icon(inc.type);
    incArr.lastChild.innerHTML = icon(inc.type);
    buzz('warn');
  }
  {
    const pm = inc.p.mesh || inc.p.m;
    if (pm) {
      const rx = pm.position.x - st.x;
      const rz = pm.position.z - st.z;
      const fw = rx * Math.sin(camYaw) + rz * Math.cos(camYaw);
      const sd = rx * Math.cos(camYaw) - rz * Math.sin(camYaw);
      const th = Math.atan2(sd, fw);
      const W = innerWidth;
      const H = innerHeight;
      const ax = W / 2 + Math.sin(th) * W * 0.4;
      const ay = H * 0.46 - Math.cos(th) * H * 0.36;
      incArr.style.transform = `translate(${ax.toFixed(0)}px,${ay.toFixed(0)}px) rotate(${th.toFixed(3)}rad)`;
      incArr.firstChild.style.transform = '';
      incArr.lastChild.style.transform = `rotate(${(-th).toFixed(3)}rad)`;
      incArr.classList.add('on');
      incArr.classList.toggle('now', inc.t <= PRJ[inc.type].hw);
    }
  }
  const p = v3(st.x, st.ey + st.y + 3.3, st.z).project(cam);
  const x = (p.x * 0.5 + 0.5) * innerWidth;
  const y = (-p.y * 0.5 + 0.5) * innerHeight;
  incEl.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px)`;
  incEl.classList.add('on');
  const hw = PRJ[inc.type].hw;
  incEl.classList.toggle('now', inc.t <= hw);
  incEl.style.setProperty('--pd', Math.max(0.09, Math.min(0.5, inc.t * 0.3)).toFixed(2) + 's');
  $('incBar').style.transform = 'scaleX(' + Math.max(0, Math.min(1, inc.t / PRJ[inc.type].fin)).toFixed(3) + ')';
}
