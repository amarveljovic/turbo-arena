// ---------- boost pads ----------
// boost pads: glowing orange/gold chevron plates (own design), clearly brighter than the asphalt
const padT = canvasTex(128, 256, (g, w, h) => {
  g.fillStyle = '#ff6408';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#fff1a8';
  for (let y = 8; y < h; y += 64) {
    g.beginPath();
    g.moveTo(10, y + 40);
    g.lineTo(w / 2, y);
    g.lineTo(w - 10, y + 40);
    g.lineTo(w - 10, y + 58);
    g.lineTo(w / 2, y + 18);
    g.lineTo(10, y + 58);
    g.closePath();
    g.fill();
  }
  g.strokeStyle = '#fff1a8';
  g.lineWidth = 8;
  g.strokeRect(4, 4, w - 8, h - 8);
});
padT.wrapT = T.RepeatWrapping;
const padM = mat('#fff', {
  map: padT,
  emissive: '#ff5a00',
  emissiveMap: padT,
  emissiveIntensity: 0.75,
  roughness: 0.4,
  envMapIntensity: 0.2
});
for (const pd of SEC.pads) {
  const m = add(new T.PlaneGeometry(pd.w || 3.2, 6.2), padM, S, 0, 0, 0, false);
  const p = at(pd.i, pd.o, 0.06 + rampH(pd.i, pd.o));
  m.position.copy(p);
  m.rotation.set(-Math.PI / 2, yawAt(pd.i), 0, 'YXZ');
  pd.m = m;
  pd.p = p;
}
