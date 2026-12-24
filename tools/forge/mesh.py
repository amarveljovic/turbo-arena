"""Netze: aus weichen Formen (shapes.py) oder direkt gebaut (Kästen, Drehkörper ...), vereinfacht, mit Schattierung.

Ein Part ist ein Stück mit einem Material; ein Modell ist eine Liste von Parts. Farben und Werte stehen in palette.py.
"""
import numpy as np

import palette


class Part:
    """v Ecken (n,3), n Normalen (n,3), f Dreiecke (m,3), c Farbe je Ecke (sRGB 0..1), m je Ecke (rau, Metall, Leuchten, Wind)."""

    def __init__(self, v, n, f, mat, tint=None, sway=0.):
        self.v, self.n, self.f = np.asarray(v, float), np.asarray(n, float), np.asarray(f, int)
        col, rough, metal, glow = palette.get(mat)
        k = len(self.v)
        self.c = np.tile(np.array(col, float), (k, 1))
        if tint is not None:
            self.c = np.clip(self.c * tint(self.v)[:, None] if np.ndim(tint(self.v)) == 1 else tint(self.v), 0, 1)
        self.m = np.tile(np.array([rough, metal, glow, 0.]), (k, 1))
        self.m[:, 3] = sway(self.v) if callable(sway) else sway
        self.bone = None   # für Figuren: Knochenname oder Funktion (siehe figure.py)

    def copy(self):
        o = object.__new__(Part)
        o.__dict__ = {k: (x.copy() if isinstance(x, np.ndarray) else x) for k, x in self.__dict__.items()}
        return o

    def move(self, x=0, y=0, z=0):
        o = self.copy()
        o.v = o.v + np.array([x, y, z], float)
        return o

    def scale(self, x, y=None, z=None):
        s = np.array([x, x if y is None else y, x if z is None else z], float)
        o = self.copy()
        o.v = o.v * s
        o.n = _unit(o.n / s)
        if s.prod() < 0:
            o.f = o.f[:, ::-1]
        return o

    def rot(self, x=0, y=0, z=0):
        from shapes import rot_matrix
        m = rot_matrix(x, y, z)
        o = self.copy()
        o.v, o.n = o.v @ m.T, o.n @ m.T
        return o

    def flip(self):
        """Spiegelbild (x -> -x)."""
        return self.scale(-1, 1, 1)

    def paint(self, g):
        """Farbe je Ecke ändern: g(v, n, c) -> neue Farbe."""
        o = self.copy()
        o.c = np.clip(g(o.v, o.n, o.c), 0, 1)
        return o


def _unit(a):
    return a / np.maximum(np.linalg.norm(a, axis=1), 1e-9)[:, None]


def _nets(vol, lo, h):
    """Surface Nets: glattes Netz der Nullfläche eines Gitters (innen negativ)."""
    ins = vol < 0
    c = np.zeros(tuple(s - 1 for s in vol.shape) + (3,))
    n = np.zeros(c.shape[:3])
    sl = (slice(None, -1), slice(1, None))
    for ax in range(3):
        o1, o2 = [a for a in range(3) if a != ax]
        for i in (0, 1):
            for j in (0, 1):
                a, b = [None] * 3, [None] * 3
                a[ax], b[ax] = sl
                a[o1] = b[o1] = sl[i]
                a[o2] = b[o2] = sl[j]
                va, vb = vol[tuple(a)], vol[tuple(b)]
                x = ins[tuple(a)] != ins[tuple(b)]
                t = np.where(x, va / np.where(x, va - vb, 1), 0)
                c[..., ax] += t
                c[..., o1] += np.where(x, i, 0)
                c[..., o2] += np.where(x, j, 0)
                n += x
    m = n > 0
    ids = np.full(m.shape, -1)
    ids[m] = np.arange(m.sum())
    v = lo + (np.argwhere(m) + c[m] / n[m][:, None]) * h
    quads = []
    for ax in range(3):
        o1, o2 = [a for a in range(3) if a != ax]
        s = [slice(1, -1)] * 3
        a, b = list(s), list(s)
        a[ax], b[ax] = slice(None, -1), slice(1, None)
        ia, ib = ins[tuple(a)], ins[tuple(b)]
        g = np.argwhere(ia != ib)
        if not len(g):
            continue
        flip = ib[tuple(g.T)]
        g[:, o1] += 1
        g[:, o2] += 1
        q = []
        for d1, d2 in ((0, 0), (1, 0), (1, 1), (0, 1)):
            w = g.copy()
            w[:, o1] -= d1
            w[:, o2] -= d2
            q.append(ids[tuple(w.T)])
        q = np.stack(q, 1)
        if ax == 1:
            flip = ~flip
        q[flip] = q[flip][:, ::-1]
        quads.append(q)
    q = np.vstack(quads)
    return v, np.vstack([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])


def _gradient(f, v, e):
    g = np.zeros_like(v)
    for a in range(3):
        d = np.zeros(3)
        d[a] = e
        g[:, a] = f(v + d) - f(v - d)
    return _unit(g)


def decimate(v, f, tris):
    """Netz auf etwa tris Dreiecke vereinfachen (Blender)."""
    if len(f) <= tris:
        return v, f
    import bpy
    me = bpy.data.meshes.new('t')
    me.from_pydata(v.tolist(), [], f.tolist())
    ob = bpy.data.objects.new('t', me)
    bpy.context.scene.collection.objects.link(ob)
    mod = ob.modifiers.new('d', 'DECIMATE')
    mod.ratio = tris / len(f)
    mod.use_collapse_triangulate = True
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
    m2 = ev.to_mesh()
    m2.calc_loop_triangles()
    v2 = np.empty(len(m2.vertices) * 3)
    m2.vertices.foreach_get('co', v2)
    f2 = np.empty(len(m2.loop_triangles) * 3, int)
    m2.loop_triangles.foreach_get('vertices', f2)
    ev.to_mesh_clear()
    bpy.data.objects.remove(ob)
    bpy.data.meshes.remove(me)
    return v2.reshape(-1, 3), f2.reshape(-1, 3)


def sculpt(shape, mat, tris=600, cells=44, **kw):
    """Weiche Form -> Part. cells = Feinheit des Gitters an der längsten Seite, tris = Dreiecke nach dem Vereinfachen."""
    size = shape.hi - shape.lo
    h = size.max() / cells
    lo = shape.lo - 1.6 * h
    n = np.ceil((shape.hi + 1.6 * h - lo) / h).astype(int) + 1
    ax = [lo[i] + np.arange(n[i]) * h for i in range(3)]
    g = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3)
    vol = np.concatenate([shape.f(g[i:i + 200000]) for i in range(0, len(g), 200000)]).reshape(n)
    v, f = _nets(vol, lo, h)
    v, f = decimate(v, f, tris)
    for _ in range(2):   # Ecken genau auf die Oberfläche setzen
        d = np.clip(shape.f(v), -h, h)
        v = v - _gradient(shape.f, v, h * .2) * d[:, None]
    return Part(v, _gradient(shape.f, v, h * .35), f, mat, **kw)


# ---------- direkt gebaute Netze (Häuser, Räder, Masten): wenige Dreiecke, klare Kanten ----------
def _faces(polys, mat, **kw):
    """Flächen (Listen von Punkten) mit flacher Schattierung."""
    v, n, f = [], [], []
    for p in polys:
        p = np.array(p, float)
        nn = np.zeros(3)
        for i in range(len(p)):
            nn += np.cross(p[i - 1], p[i])
        nn /= max(np.linalg.norm(nn), 1e-9)
        k = len(v)
        v += list(p)
        n += [nn] * len(p)
        f += [[k, k + i, k + i + 1] for i in range(1, len(p) - 1)]
    return Part(v, n, f, mat, **kw)


def block(size, mat, bevel=.04, top=None, **kw):
    """Kasten mit gefasten Kanten; steht auf y = 0. top = Verjüngung oben (Faktor x, z)."""
    w, h, d = np.array(size, float)
    b = min(bevel, w * .45, h * .45, d * .45)
    tx, tz = (1, 1) if top is None else (top if np.ndim(top) else (top, top))
    x, z = w / 2, d / 2

    def layer(ix, y, iz, s):
        return [((x - ix) * s[0] * a, y, (z - iz) * s[1] * c) for a, c in ((1, 1), (-1, 1), (-1, -1), (1, -1))]
    s0, s1 = (1, 1), (tx, tz)
    low, a, c, up = layer(b, 0, b, s0), layer(0, b, 0, s0), layer(0, h - b, 0, s1), layer(b, h, b, s1)
    # senkrechte Kanten gefast: acht Punkte je Ring
    def ring8(q):
        out = []
        for i in range(4):
            p, nx, pv = np.array(q[i]), np.array(q[(i + 1) % 4]), np.array(q[i - 1])
            out += [p + (pv - p) / np.linalg.norm(pv - p) * b, p + (nx - p) / np.linalg.norm(nx - p) * b]
        return out
    ra, rc = ring8(a), ring8(c)
    polys = [low, up[::-1]]
    for i in range(8):
        j = (i + 1) % 8
        polys.append([ra[i], rc[i], rc[j], ra[j]])
    for q, r, sign in ((low, ra, 1), (up, rc, -1)):
        for i in range(4):
            j = (i + 1) % 4
            e = [q[i], r[2 * i + 1], r[(2 * i + 2) % 8], q[j]]
            t = [q[i], r[2 * i], r[2 * i + 1]]
            polys += [e if sign > 0 else e[::-1], t if sign > 0 else t[::-1]]
    part = _faces(polys, mat, **kw)
    # Außenseite sicherstellen
    c0 = part.v.mean(0)
    t = part.v[part.f]
    out = np.einsum('ij,ij->i', np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), t.mean(1) - c0) < 0
    part.f[out] = part.f[out][:, ::-1]
    t = part.v[part.f]
    fn = _unit(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]))
    part.n[part.f.reshape(-1)] = np.repeat(fn, 3, 0)
    return part


def turn(profile, mat, seg=12, smooth=40, **kw):
    """Drehkörper um y aus einem Profil [(Radius, Höhe), ...] von unten nach oben; Knicke über `smooth` Grad bleiben scharf."""
    pr = np.array(profile, float)
    d = np.diff(pr, axis=0)
    nn = np.stack([d[:, 1], -d[:, 0]], 1)
    nn /= np.maximum(np.linalg.norm(nn, axis=1), 1e-9)[:, None]
    rows = []
    for i in range(len(d)):
        a, b = nn[i].copy(), nn[i].copy()
        if i and nn[i - 1] @ nn[i] > np.cos(np.radians(smooth)):
            a = nn[i - 1] + nn[i]
        if i < len(d) - 1 and nn[i + 1] @ nn[i] > np.cos(np.radians(smooth)):
            b = nn[i + 1] + nn[i]
        rows.append((pr[i], a / np.linalg.norm(a), pr[i + 1], b / np.linalg.norm(b)))
    an = np.linspace(0, 2 * np.pi, seg + 1)
    cs, sn = np.cos(an), np.sin(an)
    v, n, f = [], [], []
    for p, a, q, b in rows:
        k = len(v)
        for x, y, nx, ny in ((p[0], p[1], a[0], a[1]), (q[0], q[1], b[0], b[1])):
            for c, s in zip(cs, sn):
                v.append((x * c, y, x * s))
                n.append((nx * c, ny, nx * s))
        for i in range(seg):
            a0, a1, b0, b1 = k + i, k + i + 1, k + seg + 1 + i, k + seg + 2 + i
            if p[0] > 1e-6:
                f.append((a0, b0, a1) if q[0] <= 1e-6 else (a0, b0, a1))
            if q[0] > 1e-6:
                f.append((a1, b0, b1))
    return Part(v, n, f, mat, **kw)


def prism(points, depth, mat, bevel=0., **kw):
    """Vieleck (x, y) gegen den Uhrzeigersinn, Dicke depth in z (mittig), optional gefaste Vorder-/Rückkante."""
    p = np.array(points, float)
    if np.sum(p[:, 0] * np.roll(p[:, 1], -1) - np.roll(p[:, 0], -1) * p[:, 1]) < 0:
        p = p[::-1]
    z = depth / 2
    polys = []
    inner = p
    if bevel:
        e = _unit(np.roll(p, -1, 0) - p)
        no = np.stack([-e[:, 1], e[:, 0]], 1)
        m = _unit(no + np.roll(no, 1, 0))
        inner = p + m * bevel / np.maximum((m * no).sum(1), .35)[:, None]
    k = len(p)
    tri = _ear(inner)
    front = [[(*inner[i], z) for i in t] for t in tri]
    back = [[(*inner[i], -z) for i in t[::-1]] for t in tri]
    polys += front + back
    zz = z - bevel
    for i in range(k):
        j = (i + 1) % k
        polys.append([(*p[i], -zz), (*p[j], -zz), (*p[j], zz), (*p[i], zz)])
        if bevel:
            polys.append([(*p[i], zz), (*p[j], zz), (*inner[j], z), (*inner[i], z)])
            polys.append([(*p[j], -zz), (*p[i], -zz), (*inner[i], -z), (*inner[j], -z)])
    return _faces(polys, mat, **kw)


def _ear(p):
    """Vieleck in Dreiecke zerlegen (Ohren abschneiden)."""
    ids, out = list(range(len(p))), []
    cr = lambda a, b, c: (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    guard = 0
    while len(ids) > 3 and guard < 999:
        guard += 1
        for i in range(len(ids)):
            a, b, c = ids[i - 1], ids[i], ids[(i + 1) % len(ids)]
            if cr(p[a], p[b], p[c]) <= 1e-12:
                continue
            if any(cr(p[a], p[b], p[q]) >= 0 and cr(p[b], p[c], p[q]) >= 0 and cr(p[c], p[a], p[q]) >= 0 for q in ids if q not in (a, b, c)):
                continue
            out.append((a, b, c))
            ids.pop(i)
            break
        else:
            break
    return out + [tuple(ids)] if len(ids) == 3 else out


def sweep(points, radius, mat, seg=6, close=False, **kw):
    """Rohr mit wenigen Ecken entlang einer Linie (Masten, Kabel, Geländer); radius = Wert oder je Punkt."""
    p = np.array(points, float)
    k = len(p)
    r = np.full(k, radius, float) if np.isscalar(radius) else np.array(radius, float)
    t = _unit(np.gradient(p, axis=0)) if k > 2 else np.tile(_unit((p[1:] - p[:1]))[0], (2, 1))
    up = np.array([0, 1, 0.]) if abs(t[0][1]) < .9 else np.array([1, 0, 0.])
    v, n, f = [], [], []
    a = np.linspace(0, 2 * np.pi, seg, endpoint=False)
    for i in range(k):
        x = np.cross(up, t[i])
        x /= max(np.linalg.norm(x), 1e-9)
        y = np.cross(t[i], x)
        up = y
        for w in a:
            d = x * np.cos(w) + y * np.sin(w)
            v.append(p[i] + d * r[i])
            n.append(d)
    for i in range(k - 1):
        for j in range(seg):
            q = (j + 1) % seg
            f += [(i * seg + j, i * seg + q, (i + 1) * seg + j), (i * seg + q, (i + 1) * seg + q, (i + 1) * seg + j)]
    for i, s in ((0, -1), (k - 1, 1)):
        if r[i] > 1e-3:
            b = len(v)
            for j in range(seg):
                v.append(v[i * seg + j])
                n.append(t[i] * s)
            f += [(b, b + j, b + j + 1)[::s] for j in range(1, seg - 1)]
    return Part(v, n, f, mat, **kw)


# ---------- ganze Modelle ----------
def merge(parts):
    o = parts[0].copy()
    k = np.cumsum([0] + [len(p.v) for p in parts])
    o.v, o.n, o.c, o.m = (np.vstack([getattr(p, a) for p in parts]) for a in 'vncm')
    o.f = np.vstack([p.f + k[i] for i, p in enumerate(parts)])
    return o


def occlude(parts, strength=.75, reach=None, rays=28, floor=None):
    """Weiche Schatten in Ecken, Falten und unter Kanten (Ambient Occlusion) in die Eckfarben backen. floor = Bodenhöhe."""
    import bpy  # noqa: F401  (macht mathutils erst verfügbar)
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    whole = merge(parts)
    v, f = whole.v, whole.f
    size = np.linalg.norm(v.max(0) - v.min(0))
    reach = reach or size * .22
    vv, ff = v.tolist(), f.tolist()
    if floor is not None:
        s, k = size * 4, len(vv)
        vv += [(-s, floor, -s), (s, floor, -s), (s, floor, s), (-s, floor, s)]
        ff += [(k, k + 2, k + 1), (k, k + 3, k + 2)]
    tree = BVHTree.FromPolygons(vv, ff)
    # gleichmäßig verteilte Richtungen auf der Kugel
    i = np.arange(rays * 2) + .5
    ph, th = np.arccos(1 - 2 * i / (rays * 2)), np.pi * (1 + 5 ** .5) * i
    dirs = np.stack([np.cos(th) * np.sin(ph), np.cos(ph), np.sin(th) * np.sin(ph)], 1)
    for p in parts:
        if (p.m[:, 2] > .35).all():
            continue   # was leuchtet, wird nicht dunkel
        o = np.empty(len(p.v))
        # gemessen wird etwas zur Flächenmitte hin, sonst verdunkelt eine Ecke gleich die ganze große Fläche
        mid, cnt = np.zeros_like(p.v), np.zeros(len(p.v))
        c3 = p.v[p.f].mean(1)
        for k in range(3):
            np.add.at(mid, p.f[:, k], c3)
            np.add.at(cnt, p.f[:, k], 1)
        at = p.v + .3 * (mid / np.maximum(cnt, 1)[:, None] - p.v)
        for q, (a, n) in enumerate(zip(at, p.n)):
            w = dirs @ n
            tot = hit = 0.
            start = Vector(a + n * size * .004)
            for d, c in zip(dirs, w):
                if c <= .08:
                    continue
                tot += c
                h = tree.ray_cast(start, Vector(d), reach)[3]
                if h is not None:
                    hit += c * (1 - h / reach) ** .6
            o[q] = 1 - strength * hit / max(tot, 1e-6)
        p.c = p.c * o[:, None] ** .8
    return parts
