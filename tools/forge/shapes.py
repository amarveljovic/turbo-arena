"""Weiche Formen als Abstandsfelder (SDF): Kugeln, Kapseln, Kästen ... die sauber ineinander übergehen.

Eine Form ist ein Shape: f(p) liefert für Punkte p (n, 3) den Abstand zur Oberfläche (innen negativ), lo/hi ist der Kasten,
in dem die Form liegt. Achsen wie im Spiel: x = links/rechts, y = hoch, z = nach vorn. Einheit frei (meist Meter).

    kopf = ball(1).blend(ball(.5).move(0, -.3, .7), .25) - box((.4, .1, 1)).move(0, 0, .9)
"""
import numpy as np


def _v(*a):
    return np.array(a, float)


def _len(p):
    return np.sqrt(np.einsum('ij,ij->i', p, p))


class Shape:
    def __init__(self, f, lo, hi):
        self.f, self.lo, self.hi = f, np.array(lo, float), np.array(hi, float)

    # --- verbinden
    def __or__(self, o):
        return Shape(lambda p: np.minimum(self.f(p), o.f(p)), np.minimum(self.lo, o.lo), np.maximum(self.hi, o.hi))

    def __sub__(self, o):
        return Shape(lambda p: np.maximum(self.f(p), -o.f(p)), self.lo, self.hi)

    def __and__(self, o):
        return Shape(lambda p: np.maximum(self.f(p), o.f(p)), np.maximum(self.lo, o.lo), np.minimum(self.hi, o.hi))

    def blend(self, o, k):
        """Weich verschmelzen; k = Breite des Übergangs."""
        def f(p):
            a, b = self.f(p), o.f(p)
            h = np.maximum(k - np.abs(a - b), 0) / k
            return np.minimum(a, b) - h * h * h * k / 6
        return Shape(f, np.minimum(self.lo, o.lo) - k * .2, np.maximum(self.hi, o.hi) + k * .2)

    def carve(self, o, k):
        """Weich ausschneiden."""
        def f(p):
            a, b = self.f(p), -o.f(p)
            h = np.maximum(k - np.abs(a - b), 0) / k
            return np.maximum(a, b) + h * h * h * k / 6
        return Shape(f, self.lo, self.hi)

    def meet(self, o, k):
        """Weiche Schnittmenge."""
        def f(p):
            a, b = self.f(p), o.f(p)
            h = np.maximum(k - np.abs(a - b), 0) / k
            return np.maximum(a, b) + h * h * h * k / 6
        return Shape(f, np.maximum(self.lo, o.lo), np.minimum(self.hi, o.hi))

    # --- verändern
    def grow(self, r):
        return Shape(lambda p: self.f(p) - r, self.lo - r, self.hi + r)

    def shell(self, t):
        return Shape(lambda p: np.abs(self.f(p)) - t / 2, self.lo - t, self.hi + t)

    def move(self, x=0, y=0, z=0):
        d = _v(x, y, z)
        return Shape(lambda p: self.f(p - d), self.lo + d, self.hi + d)

    def matrix(self, m):
        """Drehen mit einer Drehmatrix (Spalten = Bilder der Achsen)."""
        m = np.array(m, float)
        c = np.array([[(self.lo, self.hi)[i][0], (self.lo, self.hi)[j][1], (self.lo, self.hi)[k][2]] for i in (0, 1) for j in (0, 1) for k in (0, 1)]) @ m.T
        return Shape(lambda p: self.f(p @ m), c.min(0), c.max(0))

    def rot(self, x=0, y=0, z=0):
        """Drehen in Grad, erst um x, dann y, dann z."""
        return self.matrix(rot_matrix(x, y, z))

    def scale(self, sx, sy=None, sz=None):
        """Gleichmäßig oder je Achse (dann nur ungefährer Abstand)."""
        s = _v(sx, sx if sy is None else sy, sx if sz is None else sz)
        k = s.min()
        a, b = self.lo * s, self.hi * s
        return Shape(lambda p: self.f(p / s) * k, np.minimum(a, b), np.maximum(a, b))

    def mirror(self):
        """Beide Seiten (links und rechts, x) aus einer."""
        def f(p):
            q = p.copy()
            q[:, 0] = np.abs(q[:, 0])
            return self.f(q)
        m = max(abs(self.lo[0]), abs(self.hi[0]))
        return Shape(f, _v(-m, *self.lo[1:]), _v(m, *self.hi[1:]))

    def pair(self):
        """Form und ihr Spiegelbild (x -> -x), auch wenn die Form die Mitte überragt."""
        def g(p):
            q = p.copy()
            q[:, 0] = -q[:, 0]
            return self.f(q)
        lo, hi = self.lo.copy(), self.hi.copy()
        lo[0], hi[0] = -self.hi[0], -self.lo[0]
        return self | Shape(g, lo, hi)

    def warp(self, g, pad=0):
        """Verformen: g(p) liefert zu jedem Punkt die Stelle in der unverformten Form."""
        return Shape(lambda p: self.f(g(p)), self.lo - pad, self.hi + pad)

    def rough(self, h, pad=0):
        """Oberfläche um h(p) nach außen verschieben (Beulen, Rillen, Fellzacken)."""
        return Shape(lambda p: self.f(p) - h(p), self.lo - pad, self.hi + pad)


def rot_matrix(x=0, y=0, z=0):
    x, y, z = np.radians([x, y, z])
    cx, sx, cy, sy, cz, sz = np.cos(x), np.sin(x), np.cos(y), np.sin(y), np.cos(z), np.sin(z)
    mx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    my = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    mz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return mz @ my @ mx


# ---------- Grundformen ----------
def ball(r=1.):
    return Shape(lambda p: _len(p) - r, _v(-r, -r, -r), _v(r, r, r))


def egg(rx, ry, rz):
    r = _v(rx, ry, rz)

    def f(p):
        a, b = _len(p / r), _len(p / (r * r))
        return a * (a - 1) / np.maximum(b, 1e-9)
    return Shape(f, -r, r)


def rod(a, b, r1, r2=None):
    """Kapsel von a nach b, Radius r1 -> r2."""
    a, b = np.array(a, float), np.array(b, float)
    r2 = r1 if r2 is None else r2
    ab = b - a
    n = max(ab @ ab, 1e-9)

    def f(p):
        t = np.clip((p - a) @ ab / n, 0, 1)
        return _len(p - a - t[:, None] * ab) - (r1 + (r2 - r1) * t)
    m = max(r1, r2)
    return Shape(f, np.minimum(a, b) - m, np.maximum(a, b) + m)


def tube(points, radii, k=None):
    """Schlauch entlang einer Linie; radii = ein Wert oder einer je Punkt."""
    n = len(points)
    radii = [radii] * n if np.isscalar(radii) else radii
    s = rod(points[0], points[1], radii[0], radii[1])
    for i in range(1, n - 1):
        seg = rod(points[i], points[i + 1], radii[i], radii[i + 1])
        s = s | seg if not k else s.blend(seg, k)
    return s


def curve(points, radii, n=24):
    """Wie tube, aber als weiche Kurve durch die Punkte."""
    pts = np.array(points, float)
    m = len(pts)
    rad = np.interp(np.linspace(0, m - 1, n), np.arange(m), [radii] * m if np.isscalar(radii) else radii)
    ext = np.vstack([2 * pts[0] - pts[1], pts, 2 * pts[-1] - pts[-2]])
    out = []
    for t in np.linspace(0, m - 1 - 1e-9, n):
        i = int(t)
        u = t - i
        p0, p1, p2, p3 = ext[i:i + 4]
        out.append(.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u ** 3))
    return tube(out, list(rad))


def box(size, r=.05):
    h = np.array(size, float) / 2
    r = min(r, h.min() * .999)

    def f(p):
        q = np.abs(p) - (h - r)
        return _len(np.maximum(q, 0)) + np.minimum(q.max(1), 0) - r
    return Shape(f, -h, h)


def _flat(d2, y, h, r):
    """Aus einem 2D-Abstand und einer Höhe einen Körper mit runden Kanten machen."""
    a, b = d2 + r, np.abs(y) - h / 2 + r
    return np.sqrt(np.maximum(a, 0) ** 2 + np.maximum(b, 0) ** 2) + np.minimum(np.maximum(a, b), 0) - r


def cyl(r, h, e=.03, r2=None):
    """Zylinder/Kegelstumpf um y, unten r, oben r2; e = Kantenrundung."""
    r2 = r if r2 is None else r2
    s = np.cos(np.arctan2(r - r2, h))

    def f(p):
        rr = r + (r2 - r) * np.clip(p[:, 1] / h + .5, 0, 1)
        return _flat((np.hypot(p[:, 0], p[:, 2]) - rr) * s, p[:, 1], h, e)
    m = max(r, r2)
    return Shape(f, _v(-m, -h / 2, -m), _v(m, h / 2, m))


def ring(R, r, r2=None):
    """Torus um y; r2 = Höhe des Querschnitts, falls er oval ist."""
    k = 1 if r2 is None else r2 / r

    def f(p):
        a, b = np.hypot(p[:, 0], p[:, 2]) - R, p[:, 1] / k
        return (np.hypot(a, b) - r) * min(1, k)
    return Shape(f, _v(-R - r, -r * k, -R - r), _v(R + r, r * k, R + r))


def _poly2(p, pts):
    """2D-Abstand zu einem Vieleck (innen negativ)."""
    d = np.full(len(p), 1e18)
    s = np.ones(len(p))
    n = len(pts)
    for i in range(n):
        a, b = pts[i], pts[i - 1]
        e, w = b - a, p - a
        t = np.clip(w @ e / max(e @ e, 1e-12), 0, 1)
        q = w - t[:, None] * e
        d = np.minimum(d, q[:, 0] ** 2 + q[:, 1] ** 2)
        c1, c2, c3 = p[:, 1] >= a[1], p[:, 1] < b[1], e[0] * w[:, 1] > e[1] * w[:, 0]
        s = np.where((c1 & c2 & c3) | (~c1 & ~c2 & ~c3), -s, s)
    return s * np.sqrt(d)


def plate(points, h, r=.02):
    """Vieleck in der xy-Ebene, Dicke h in z, runde Kanten."""
    pts = np.array(points, float)
    lo, hi = pts.min(0), pts.max(0)
    return Shape(lambda p: _flat(_poly2(p[:, :2], pts), p[:, 2], h, r), _v(*lo, -h / 2), _v(*hi, h / 2))


def lathe(points, r=.0):
    """Vieleck (Radius, Höhe) um y gedreht."""
    pts = np.array(points, float)
    lo, hi = pts.min(0), pts.max(0)
    return Shape(lambda p: _poly2(np.stack([np.hypot(p[:, 0], p[:, 2]), p[:, 1]], 1), pts) - r,
                 _v(-hi[0] - r, lo[1] - r, -hi[0] - r), _v(hi[0] + r, hi[1] + r, hi[0] + r))


def star_points(n, r1, r2, turn=90):
    a = np.radians(turn) + np.arange(2 * n) * np.pi / n
    r = np.where(np.arange(2 * n) % 2 == 0, r1, r2)
    return np.stack([np.cos(a) * r, np.sin(a) * r], 1)


def star(n, r1, r2, h, r=.03):
    """Stern in der xy-Ebene (n Zacken)."""
    return plate(star_points(n, r1, r2), h, r)


def union(shapes, k=0):
    s = shapes[0]
    for o in shapes[1:]:
        s = s.blend(o, k) if k else s | o
    return s
