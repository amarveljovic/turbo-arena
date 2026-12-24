// ---------- sky + light: dusk over the castle; low warm sun from the west, cool floodlights, warm workshop lamps ----------
{
  const g = new T.SphereGeometry(1400, 48, 32);
  const c = [];
  const p = g.attributes.position;
  const A = new T.Color();
  const B = new T.Color();
  const stops = [
    [-1, '#54447a'],
    [0, '#f6b892'],
    [0.04, '#f9c7a0'],
    [0.1, '#f3a3b0'],
    [0.2, '#cf8fc6'],
    [0.34, '#9879cc'],
    [0.52, '#6462b8'],
    [0.75, '#3f4899'],
    [1, '#27337a']
  ];
  const GL = new T.Color('#ffe2a6');
  const CO = new T.Color('#8c7ccc');
  const sa = Math.atan2(-0.32, -0.8);
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / 1400;
    let k = 0;
    while (k < stops.length - 2 && y > stops[k + 1][0]) k++;
    const [y0, c0] = stops[k];
    const [y1, c1] = stops[k + 1];
    const f = Math.max(0, Math.min(1, (y - y0) / (y1 - y0)));
    A.set(c0).lerp(B.set(c1), f);
    const sd = Math.cos(Math.atan2(p.getZ(i), p.getX(i)) - sa);
    const yy = Math.max(0, Math.min(1, y));
    A.lerp(GL, Math.pow(Math.max(0, sd), 3) * Math.pow(1 - yy, 5) * 0.8).lerp(
      CO,
      Math.pow(Math.max(0, -sd), 2) * Math.pow(1 - yy, 3) * 0.3
    );
    c.push(A.r, A.g, A.b);
  }
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  const m = new T.Mesh(
    g,
    new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false })
  );
  m.renderOrder = -1;
  S.add(m);
}
S.background = new T.Color('#27397a');
const hemi = new T.HemisphereLight('#c6b6f2', '#a3876c', 1.15);
S.add(hemi);
const sun = new T.DirectionalLight('#ffd7a8', 3.0);
sun.castShadow = true;
const big2 = Math.min(innerWidth, innerHeight) > 700;
sun.shadow.mapSize.set(big2 ? 2048 : 1536, big2 ? 2048 : 1536);
const sc = sun.shadow.camera;
sc.left = sc.bottom = -46;
sc.right = sc.top = 46;
sc.near = 1;
sc.far = 300;
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.04;
sun.shadow.radius = 2.5;
S.add(sun, sun.target);
{
  const es = new T.Scene();
  const sk = canvasTex(4, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#24357a');
    gr.addColorStop(0.38, '#9a86b8');
    gr.addColorStop(0.48, '#f2c08e');
    gr.addColorStop(0.54, '#7a6a5a');
    gr.addColorStop(1, '#3e3a36');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  });
  es.add(new T.Mesh(new T.SphereGeometry(50, 32, 16), new T.MeshBasicMaterial({ map: sk, side: T.BackSide })));
  [
    [-34, 12, 10, '#ffd2a0', 22],
    [20, 30, -20, '#dfe9ff', 12],
    [-10, 34, 24, '#dfe9ff', 10]
  ].forEach(([x, y, z, c, s]) => {
    const m = new T.Mesh(new T.PlaneGeometry(s, s * 0.6), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    m.material.color.multiplyScalar(2.4);
    es.add(m);
  });
  const pm = new T.PMREMGenerator(R);
  S.environment = pm.fromScene(es, 0.03).texture;
  pm.dispose();
}
S.fog = new T.Fog('#dba6b4', 170, 1300);
R.toneMappingExposure = 1.08;
