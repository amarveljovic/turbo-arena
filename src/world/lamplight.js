// ---------- lamp light without real lamps ----------
// A night track has hundreds of lanterns; real lights would be far too slow. Every lamp is only a point in a list:
// while the scenery is built, each vertex (road, land, edges) and each placed prop asks litAt() how much light arrives
// there and stores it (attribute aLit, added in core/forge.js). At race time that costs nothing. Riders ask once per
// picture (riderLight).
const LAMPS = { list: [], cell: 16, grid: new Map(), key: (a, b) => (a + 4096) * 8192 + b + 4096 };
function addLamp(x, y, z, color = '#ffb45a', reach = 12, power = 1, halo = 0.34) {
  const c = new T.Color(color);
  const l = { x, y, z, r: c.r * power, g: c.g * power, b: c.b * power, reach, w: 1 / (reach * reach), halo };
  const q = LAMPS.cell;
  LAMPS.list.push(l);
  for (let a = Math.floor((x - reach) / q); a <= Math.floor((x + reach) / q); a++)
    for (let b = Math.floor((z - reach) / q); b <= Math.floor((z + reach) / q); b++) {
      const k = LAMPS.key(a, b);
      const L = LAMPS.grid.get(k);
      if (L) L.push(l);
      else LAMPS.grid.set(k, [l]);
    }
  return l;
}
// light at a point, optionally for a surface that faces (nx,ny,nz); result in out[o..o+2]
function litAt(x, y, z, out, o = 0, nx = 0, ny = 0, nz = 0) {
  let r = 0;
  let g = 0;
  let b = 0;
  const L = LAMPS.grid.get(LAMPS.key(Math.floor(x / LAMPS.cell), Math.floor(z / LAMPS.cell)));
  if (L)
    for (const l of L) {
      const dx = l.x - x;
      const dy = l.y - y;
      const dz = l.z - z;
      const d2 = dx * dx + dy * dy + dz * dz;
      const f = 1 - d2 * l.w;
      if (f <= 0) continue;
      let k = f * f;
      if (nx || ny || nz) {
        const c = (dx * nx + dy * ny + dz * nz) / Math.sqrt(d2 + 0.01);
        k *= Math.max(0, 0.35 + 0.65 * c);
      }
      r += l.r * k;
      g += l.g * k;
      b += l.b * k;
    }
  out[o] = r;
  out[o + 1] = g;
  out[o + 2] = b;
  return out;
}
const litByte = v => Math.min(255, Math.sqrt(v) * 85); // how aLit is stored in a byte (the shader squares it again)
// a soft halo around every lamp (halo = size as a share of its reach, 0 = none): all of them in one draw call
function lampHalos(strength = 0.5) {
  const L = LAMPS.list.filter(l => l.halo > 0);
  const pos = [];
  const col = [];
  const size = [];
  const q = new T.Color();
  for (const l of L) {
    pos.push(l.x, l.y, l.z);
    q.setRGB(l.r, l.g, l.b);
    const k = 1 / Math.max(q.r, q.g, q.b, 0.01);
    col.push(q.r * k, q.g * k, q.b * k);
    size.push(l.reach * l.halo);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  g.setAttribute('aS', new T.Float32BufferAttribute(size, 1));
  const m = new T.Points(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      blending: T.AdditiveBlending,
      uniforms: { uH: { value: innerHeight * PR }, uA: { value: strength } },
      vertexShader:
        'attribute vec3 color;attribute float aS;uniform float uH;varying vec4 vC;void main(){vec4 p=modelViewMatrix*vec4(position,1.);float d=-p.z;gl_Position=projectionMatrix*p;gl_Position.z-=aS*.35*gl_Position.w/max(d,1.)*.02;gl_PointSize=clamp(aS*projectionMatrix[1][1]*uH*.5/max(d,.1),0.,190.);vC=vec4(color,(1.-smoothstep(170.,420.,d))*smoothstep(1.5,7.,d));}',
      fragmentShader:
        'varying vec4 vC;uniform float uA;void main(){float r=length(gl_PointCoord*2.-1.),a=pow(max(0.,1.-r),2.2);gl_FragColor=vec4(vC.rgb*a*vC.a*uA,1.);}'
    })
  );
  m.frustumCulled = false;
  m.renderOrder = 3;
  m.userData.keep = true;
  S.add(m);
  LAMPS.halos = m;
  return m;
}
