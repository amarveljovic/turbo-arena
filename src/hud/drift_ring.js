// ---------- ring around the drift button: its colour is the level one gets now, over it grows the next one while the
// drift charges ----------
const driftRing = { el: $('drift'), share: 0, level: 0 };
function hudDrift() {
  const level = st.dDir ? st.lvl : 0;
  const from = level ? LV[level - 1] : 0;
  const to = LV[Math.min(level, 2)];
  // in steps of 4 %: the page is only touched when something changes
  const share = !st.dDir || level > 2 ? 0 : Math.round(((st.dT - from) / (to - from)) * 25) / 25;
  if (share === driftRing.share && level === driftRing.level) return;
  Object.assign(driftRing, { share, level });
  const css = driftRing.el.style;
  css.setProperty('--p', share);
  css.setProperty('--next', LVC[level] || 'transparent');
  css.setProperty('--da', level ? LVC[level - 1] : st.dDir ? 'rgba(217,208,255,.3)' : 'transparent');
}
