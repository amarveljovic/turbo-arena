// ---------- the crown sign: painted (banners) and as a solid (item boxes, start gantry) ----------
function crownPath(g, cx, cy, s) {
  g.beginPath();
  g.moveTo(cx - s, cy + s * 0.55);
  g.lineTo(cx - s * 1.05, cy - s * 0.35);
  g.lineTo(cx - s * 0.5, cy + 0.05 * s);
  g.lineTo(cx, cy - s * 0.75);
  g.lineTo(cx + s * 0.5, cy + 0.05 * s);
  g.lineTo(cx + s * 1.05, cy - s * 0.35);
  g.lineTo(cx + s, cy + s * 0.55);
  g.closePath();
  g.fill();
  g.fillRect(cx - s, cy + s * 0.68, 2 * s, s * 0.22);
  for (const [dx, dy] of [
    [-1.05, -0.35],
    [0, -0.75],
    [1.05, -0.35]
  ]) {
    g.beginPath();
    g.arc(cx + dx * s, cy + dy * s - s * 0.12, s * 0.14, 0, 7);
    g.fill();
  }
}
// the Kronenring crown as a solid: body with three points, a band and three pearls (item boxes, start gantry)
function crownGeo() {
  const sh = new T.Shape();
  [
    [-0.4, -0.2],
    [-0.47, 0.26],
    [-0.22, 0.02],
    [0, 0.4],
    [0.22, 0.02],
    [0.47, 0.26],
    [0.4, -0.2]
  ].forEach(([x, y], k) => (k ? sh.lineTo(x, y) : sh.moveTo(x, y)));
  const gs = [
    new T.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: false }).translate(0, 0, -0.1),
    new T.BoxGeometry(0.92, 0.16, 0.27).translate(0, -0.29, 0)
  ];
  for (const [x, y] of [
    [-0.47, 0.3],
    [0, 0.45],
    [0.47, 0.3]
  ])
    gs.push(new T.OctahedronGeometry(0.09).translate(x, y, 0));
  return mergeGeometries(
    gs.map(q => {
      const n = q.index ? q.toNonIndexed() : q;
      for (const k of Object.keys(n.attributes))
        if (k !== 'position' && k !== 'normal' && k !== 'uv') n.deleteAttribute(k);
      n.clearGroups();
      return n;
    })
  );
}
