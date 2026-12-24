// ---------- geometry built in the browser, in the vertex format of core/forge.js (colour, material, lamp light per
// corner) ----------
// forgeBuilder() collects flat pieces into squares of `cell` metres, so only what the camera sees is drawn. Colours are
// names from PALETTE (core/palette.js, the colour world shared with tools/forge).
const PAL = new Map();
function pal(name) {
  let e = PAL.get(name);
  if (!e) {
    const [hex, rough, metal, glow] = PALETTE[name] || [name, 0.7, 0, 0];
    const c = parseInt(hex.slice(1), 16);
    e = [c >> 16, (c >> 8) & 255, c & 255, Math.round(rough * 255), Math.round(metal * 255), Math.round(glow * 255)];
    PAL.set(name, e);
  }
  return e;
}
function forgeBuilder(cell = 150) {
  const cells = new Map();
  const lit = [0, 0, 0];
  const pile = (x, z) => {
    const k = Math.floor(x / cell) + ',' + Math.floor(z / cell);
    let c = cells.get(k);
    if (!c) cells.set(k, (c = { p: [], n: [], c: [], m: [], l: [], i: [] }));
    return c;
  };
  const B = {
    // one corner; shade darkens the colour (0..1)
    corner(c, p, n, m, shade = 1) {
      const e = typeof m === 'string' ? pal(m) : m;
      c.p.push(p[0], p[1], p[2]);
      c.n.push(Math.round(n[0] * 127), Math.round(n[1] * 127), Math.round(n[2] * 127), 0);
      c.c.push(e[0] * shade, e[1] * shade, e[2] * shade, 255);
      c.m.push(e[3], e[4], e[5], 0);
      litAt(p[0] + n[0] * 0.3, p[1] + n[1] * 0.3, p[2] + n[2] * 0.3, lit, 0, n[0], n[1], n[2]);
      c.l.push(litByte(lit[0]), litByte(lit[1]), litByte(lit[2]), 0);
      return c.p.length / 3 - 1;
    },
    // four corners in order (seen from outside against the clock); shade = one value or one per corner
    quad(a, b, c, d, m, shade = 1, normal = null) {
      const ux = b[0] - a[0];
      const uy = b[1] - a[1];
      const uz = b[2] - a[2];
      const vx = d[0] - a[0];
      const vy = d[1] - a[1];
      const vz = d[2] - a[2];
      let n = normal;
      if (!n) {
        n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
        const l = Math.hypot(...n) || 1;
        n = [n[0] / l, n[1] / l, n[2] / l];
      }
      const t = pile(a[0], a[2]);
      const s = k => (Array.isArray(shade) ? shade[k] : shade);
      const i = B.corner(t, a, n, m, s(0));
      B.corner(t, b, n, m, s(1));
      B.corner(t, c, n, m, s(2));
      B.corner(t, d, n, m, s(3));
      t.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
    },
    // box standing on (x,y,z), size [w,h,d], turned by yaw; base = false leaves out the underside
    box(x, y, z, [w, h, d], yaw, m, top = m) {
      const c = Math.cos(yaw);
      const s = Math.sin(yaw);
      const q = (a, b, e) => [x + a * c + e * s, y + b, z - a * s + e * c];
      const X = w / 2;
      const Z = d / 2;
      B.quad(q(-X, 0, Z), q(X, 0, Z), q(X, h, Z), q(-X, h, Z), m, [0.75, 0.75, 1, 1]);
      B.quad(q(X, 0, -Z), q(-X, 0, -Z), q(-X, h, -Z), q(X, h, -Z), m, [0.75, 0.75, 1, 1]);
      B.quad(q(X, 0, Z), q(X, 0, -Z), q(X, h, -Z), q(X, h, Z), m, [0.75, 0.75, 1, 1]);
      B.quad(q(-X, 0, -Z), q(-X, 0, Z), q(-X, h, Z), q(-X, h, -Z), m, [0.75, 0.75, 1, 1]);
      B.quad(q(-X, h, Z), q(X, h, Z), q(X, h, -Z), q(-X, h, -Z), top);
    },
    // a cross-section pulled along the track: parts = [[o0,y0,o1,y1,material,shade0,shade1], ...] from the road
    // outwards (up the inner face, over the top, down the outer face); o = metres outwards from line(i) on side s (+1 =
    // driver's left), y = height above the road there. Material may be a function of the track point (null = nothing
    // there)
    along({ from, to, step = 4, s, line, parts, skip, floor = true }) {
      for (let i = from; i < to; i += step) {
        const j = Math.min(to, i + step);
        if (skip && (skip(i) || skip(j))) continue;
        const la = line(i);
        const lb = line(j);
        const A = (k, l, o, y) => {
          const e = s * (l + o);
          const v = at(k, e, y + (floor ? rampFloor(k, e) : 0));
          return [v.x, v.y, v.z];
        };
        for (const [o0, y0, o1, y1, m, s0 = 1, s1 = 1] of parts) {
          const mm = typeof m === 'function' ? m(i) : m;
          if (!mm) continue;
          const a = A(i, la, o0, y0);
          const b = A(j, lb, o0, y0);
          const c = A(j, lb, o1, y1);
          const d = A(i, la, o1, y1);
          if (s > 0) B.quad(a, b, c, d, mm, [s0, s0, s1, s1]);
          else B.quad(b, a, d, c, mm, [s0, s0, s1, s1]);
        }
      }
    },
    // meshes, one per square
    done(mat, { shadow = true, parent = S } = {}) {
      const out = [];
      for (const c of cells.values()) {
        const g = new T.BufferGeometry();
        const n = c.p.length / 3;
        g.setAttribute('position', new T.Float32BufferAttribute(c.p, 3));
        g.setAttribute('normal', new T.BufferAttribute(new Int8Array(c.n), 4, true));
        g.setAttribute('color', new T.BufferAttribute(new Uint8Array(c.c), 4, true));
        g.setAttribute('_mat', new T.BufferAttribute(new Uint8Array(c.m), 4, true));
        g.setAttribute('aLit', new T.BufferAttribute(new Uint8Array(c.l), 4, true));
        g.setIndex(n > 65535 ? new T.Uint32BufferAttribute(c.i, 1) : new T.Uint16BufferAttribute(c.i, 1));
        const m = new T.Mesh(g, mat);
        m.castShadow = shadow;
        m.receiveShadow = true;
        m.matrixAutoUpdate = false;
        m.userData.keep = true;
        parent.add(m);
        out.push(m);
      }
      cells.clear();
      return out;
    }
  };
  return B;
}
const rampFloor = (i, o) => TRACK.floor(idw(i), o); // height of the banked road at side offset o
