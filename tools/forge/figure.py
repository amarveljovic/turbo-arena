"""Figuren: Skelett, Haut (Gewichte), Gesicht (25 Ausdrucks-Morphs) und wiederkehrende Körperteile der Fahrer.

Ein Fahrer sitzt im Bauplan schon in Fahrhaltung: Ursprung = Hüfte, y hoch, z nach vorn, x = seine linke Seite, Einheit Meter.
Knochen- und Morphnamen sind dieselben wie bei AyVe und Queen Sirin, darum bewegt src/characters/ayve_rig.js alle Fahrer gleich.
Zusätzliche Knochen mit "X_" am Anfang (Ohren, Schweife, Schals) schwingen im Spiel von selbst nach.
"""
import numpy as np

from mesh import Part, prism, sculpt, sweep, turn
from shapes import ball, egg, rod, star_points, union

MORPHS = ['Jaw_Open', 'Blink_L', 'Blink_R', 'Eye_L_In', 'Eye_L_Out', 'Eye_L_Up', 'Eye_L_Down', 'Eye_R_In', 'Eye_R_Out', 'Eye_R_Up', 'Eye_R_Down',
          'Brow_L_Inner_Up', 'Brow_L_Inner_Down', 'Brow_R_Inner_Up', 'Brow_R_Inner_Down', 'Brow_L_Outer_Up', 'Brow_L_Outer_Down', 'Brow_R_Outer_Up', 'Brow_R_Outer_Down',
          'Cheek_L_Raise', 'Cheek_R_Raise', 'Mouth_L_Smile', 'Mouth_L_Frown', 'Mouth_R_Smile', 'Mouth_R_Frown']


# ---------- Skelett ----------
class Rig:
    """Gelenke in Fahrhaltung. wide = Schulterbreite, tall = Rumpfhöhe, reach = Armlänge, legs = Beinlänge (1 = Standard)."""

    def __init__(self, wide=1., tall=1., reach=1., legs=1., head=0.):
        w, t = wide, tall
        self.at, self.parent = {}, {}

        def put(name, parent, x, y, z):
            self.at[name], self.parent[name] = np.array([x, y, z], float), parent
        put('Hips', None, 0, 0, 0)
        put('Spine02', 'Hips', 0, .1 * t, -.005)
        put('Spine01', 'Spine02', 0, .22 * t, 0)
        put('Spine', 'Spine01', 0, .35 * t, .005)
        put('neck', 'Spine', 0, .52 * t, .01)
        put('Head', 'neck', 0, .58 * t + head, .02)
        for s, n in ((1, 'Left'), (-1, 'Right')):
            put(n + 'Shoulder', 'Spine', s * .07 * w, .45 * t, 0)
            put(n + 'Arm', n + 'Shoulder', s * .2 * w, .44 * t, 0)
            put(n + 'ForeArm', n + 'Arm', s * (.2 * w + .115 * reach), .44 * t - .17 * reach, .07 * reach)
            put(n + 'Hand', n + 'ForeArm', s * (.2 * w + .0 * reach), .44 * t - .16 * reach, .28 * reach)
            put(n + 'UpLeg', 'Hips', s * .1, -.02, .06)
            put(n + 'Leg', n + 'UpLeg', s * .19, .1, .06 + .27 * legs)
            put(n + 'Foot', n + 'Leg', s * .15, -.15, .06 + .42 * legs)

    def extra(self, name, parent, x, y, z):
        """Schwing-Knochen (Name mit X_)."""
        self.at[name], self.parent[name] = np.array([x, y, z], float), parent
        return self

    def names(self):
        return list(self.at)


def _along(v, pts):
    """Lage entlang eines Linienzugs: (Abschnitt + Anteil) je Punkt."""
    best, t = np.full(len(v), 1e9), np.zeros(len(v))
    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]
        ab = b - a
        lo, hi = (-9 if i == 0 else 0), (9 if i == len(pts) - 2 else 1)
        k = np.clip((v - a) @ ab / max(ab @ ab, 1e-9), lo, hi)
        d = np.linalg.norm(v - a - np.clip(k, 0, 1)[:, None] * ab, axis=1)
        m = d < best
        best[m], t[m] = d[m], i + np.clip(k[m], 0, 1)
    return t


def skin(parts, bone, rig=None, soft=.35):
    """Teile an Knochen hängen: bone = Name (starr) oder Liste von Namen (weicher Übergang an jedem Gelenk der Kette)."""
    for p in parts:
        n = len(p.v)
        p.j, p.w = [], np.zeros((n, 4))
        if isinstance(bone, str):
            p.j = [bone]
            p.w[:, 0] = 1
            continue
        pts = [rig.at[b] for b in bone]
        t = _along(p.v, pts + [2 * pts[-1] - pts[-2]])
        p.j = list(bone)
        full = np.zeros((n, len(bone)))
        for k in range(len(bone)):   # Knochen k führt von Gelenk k bis k + 1
            up = np.clip((t - k) / soft + .5, 0, 1) if k else np.ones(n)
            dn = np.clip((k + 1 - t) / soft + .5, 0, 1) if k < len(bone) - 1 else np.ones(n)
            full[:, k] = np.minimum(up, dn)
        full /= full.sum(1)[:, None]
        p.w[:, :len(bone)] = full
    return parts


# ---------- Körperteile ----------
def arm(rig, side, r0, r1, mat, near=True, puff=0.):
    n = 'Left' if side > 0 else 'Right'
    a, b, c = (rig.at[n + k] for k in ('Arm', 'ForeArm', 'Hand'))
    s = ball(r0 * 1.12).move(*a).blend(rod(a, b, r0, (r0 + r1) / 2), .05).blend(rod(b, c * .82 + b * .18, (r0 + r1) / 2 + puff, r1), .03)
    return skin([sculpt(s, mat, 300 if near else 70, 34 if near else 20)], [n + 'Arm', n + 'ForeArm', n + 'Hand'], rig)


def cuff(rig, side, r, mat, near=True):
    n = 'Left' if side > 0 else 'Right'
    b, c = rig.at[n + 'ForeArm'], rig.at[n + 'Hand']
    d = (c - b) / np.linalg.norm(c - b)
    m = c - d * .055
    p = turn([(r * .82, -.034), (r, -.026), (r * 1.04, 0), (r, .026), (r * .82, .034)], mat, 12 if near else 6, 50)
    return skin([_aim(p, d).move(*m)], n + 'Hand')


def _aim(p, d):
    """Drehkörper (Achse y) in Richtung d legen."""
    d = d / np.linalg.norm(d)
    x = np.cross([0, 0, 1.], d) if abs(d[2]) < .9 else np.cross([1., 0, 0], d)
    x /= np.linalg.norm(x)
    m = np.stack([x, d, np.cross(x, d)], 1)
    o = p.copy()
    o.v, o.n = o.v @ m.T, o.n @ m.T
    return o


def glove(rig, side, mat, s=1., near=True, fingers=3, pad=None):
    """Faust, die einen Griff umschließt (Griff liegt quer)."""
    n = 'Left' if side > 0 else 'Right'
    f = egg(.062, .056, .066)
    k = .019
    xs = {3: (-.036, 0, .036), 2: (-.028, .028), 4: (-.045, -.015, .015, .045)}[fingers]
    r = .024 if fingers < 4 else .019
    for x in xs:
        f = f.blend(rod((x, .032, .05), (x, .012, .079), r, r).blend(rod((x, .012, .079), (x, -.028, .062), r, r * .92), .01), k)
    f = f.blend(rod((-.05, -.012, .01), (-.052, -.028, .056), .024, .021), .018)
    if side < 0:
        f = f.scale(-1, 1, 1) if False else f.warp(lambda p: p * np.array([-1, 1, 1.]))
    f = f.scale(s).move(*rig.at[n + 'Hand'])
    out = [sculpt(f, mat, 420 if near else 80, 34 if near else 18)]
    if pad and near:
        out.append(sculpt(egg(.044, .018, .04).scale(s).move(*(rig.at[n + 'Hand'] + np.array([0, .05, .004]) * s)), pad, 70, 14))
    return skin(out, n + 'Hand')


def leg(rig, side, r0, r1, mat, near=True):
    n = 'Left' if side > 0 else 'Right'
    a, b, c = (rig.at[n + k] for k in ('UpLeg', 'Leg', 'Foot'))
    s = rod(a, b, r0, (r0 + r1) / 2).blend(rod(b, c, (r0 + r1) / 2, r1), .04)
    return skin([sculpt(s, mat, 260 if near else 60, 30 if near else 18)], [n + 'UpLeg', n + 'Leg', n + 'Foot'], rig)


def boot(rig, side, mat, sole='schwarz', trim='messing', s=1., near=True):
    n = 'Left' if side > 0 else 'Right'
    o = rig.at[n + 'Foot']
    b = rod((0, .05, -.012), (0, -.03, 0), .062, .066).blend(egg(.066, .05, .105).move(0, -.058, .055), .03)
    out = [sculpt((b & _above(-.09)).scale(s), mat, 260 if near else 70, 30 if near else 18), sculpt((egg(.074, .1, .125).move(0, -.09, .045) & _slab(-.112, -.082)).scale(s), sole, 110 if near else 36, 26 if near else 14)]
    if near:
        out.append(turn([(.06, .05), (.074, .056), (.078, .068), (.074, .08), (.06, .084)], trim, 12, 50).scale(s))
    return skin([p.move(*o) for p in out], n + 'Foot')


def _above(y):
    from shapes import Shape
    return Shape(lambda p: y - p[:, 1], (-9, y, -9), (9, 9, 9))


def _slab(y0, y1):
    from shapes import Shape
    return Shape(lambda p: np.maximum(y0 - p[:, 1], p[:, 1] - y1), (-9, y0, -9), (9, y1, 9))


def limbs(rig, sleeve, hand, pants, shoe, r=(.062, .052), l=(.078, .062), near=True, glove_s=1., boot_s=1., trim='messing', fingers=3, sole='schwarz', pad=None):
    """Beide Arme mit Handschuhen und beide Beine mit Stiefeln."""
    out = []
    for s in (1, -1):
        out += arm(rig, s, r[0], r[1], sleeve, near) + glove(rig, s, hand, glove_s, near, fingers, pad) + leg(rig, s, l[0], l[1], pants, near) + boot(rig, s, shoe, sole, trim, boot_s, near)
        if near:
            out += cuff(rig, s, r[1] * 1.28, trim, near)
    return out


SPINE = ['Hips', 'Spine02', 'Spine01', 'Spine']


def torso(rig, shape, mat, near=True, tris=700, neck=None, **kw):
    """Rumpf; neck = Farbe des Halses, der ihn mit dem Kopf verbindet."""
    out = skin([sculpt(shape, mat, tris if near else tris // 5, 40 if near else 22, **kw)], SPINE, rig)
    if neck:
        a, b = rig.at['neck'], rig.at['Head']
        out += skin([sculpt(rod(a - [0, .07, 0], b + [0, .06, .0], .078, .07), neck, 90 if near else 30, 14 if near else 10)], ['neck', 'Head'], rig)
    return out


def body_shape(rig, w=.19, d=.14, hip=.17, chest=1.):
    """Rumpf: Becken, Taille, Brust."""
    t = rig.at['neck'][1]
    return egg(hip, .12, hip * .88).move(0, .02, 0).blend(egg(w, t * .42, d).move(0, t * .56, 0), .08).blend(rod((-w * .62 * chest, t * .82, 0), (w * .62 * chest, t * .82, 0), .085), .07)


def layer(shape, region, lift=.008, soft=.012):
    """Dünne Schicht auf der Form, nur innerhalb von region (als Form)."""
    return shape.grow(lift).meet(region, soft)


def overlay(shape, region, mat, lift=.008, soft=.012, tris=200, cells=36, **kw):
    """Farbfläche mit sauberer Kante: eine dünne Schicht als eigenes Netz."""
    return sculpt(layer(shape, region, lift, soft), mat, tris, cells, **kw)


def surface(shape, x, y, z0=1.2):
    """Vorderster Punkt der Form an der Stelle (x, y): z."""
    x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float))
    p = np.stack([x.ravel(), y.ravel(), np.full(x.size, z0)], 1)
    for _ in range(60):
        d = shape.f(p)
        p[:, 2] -= np.maximum(d * .85, 0)
    return np.where(np.abs(shape.f(p)) < .02, p[:, 2], np.nan).reshape(x.shape)


def emblem(shape, x, y, r=.05, mat='abzeichen', z0=1., tilt=0):
    """Vierzackiger Funkelstern auf einer Fläche (Zeichen der Traumwelt)."""
    z = float(surface(shape, x, y, z0))
    e = .02
    n = np.array([-(float(surface(shape, x + e, y, z0)) - float(surface(shape, x - e, y, z0))), -(float(surface(shape, x, y + e, z0)) - float(surface(shape, x, y - e, z0))), 2 * e])
    n /= np.linalg.norm(n)
    p = prism(star_points(4, r, r * .38), r * .5, mat, r * .09).rot(0, 0, tilt)
    return p.rot(np.degrees(-np.arcsin(n[1])), np.degrees(np.arctan2(n[0], n[2])), 0).move(x, y, z + r * .02)


# ---------- Gesicht ----------
class Face:
    """Augen, Lider, Brauen und Mund auf einer Kopfform. Alles hängt am Kopfknochen; jeder Ausdruck ist ein Morph.

    head = Kopfform (SDF), eye = (x, y, rx, ry), iris = Farbe, lid = Farbe der Lider, brow = (Farbe, Höhe über dem Auge, Länge, Dicke) oder None,
    mouth = (y, halbe Breite) oder None, style = 'toon' (weiße Augäpfel) oder 'led' (leuchtende Augen auf einer Scheibe)."""

    def __init__(self, head, eye, iris='#2f8a5a', lid='#d9864a', brow=('#3a2a2a', .05, .075, .017), mouth=(.1, .07), style='toon', line='#2a1830', gaze=(-.09, .02), turn_out=14, teeth=True,
                 white='#ffffff', depth=.36, lashes=False, pupil='round', tilt=0., iris_r=.74, near=True):
        self.head, self.near = head, near   # near=False: unbewegtes Gesicht für die ferne Stufe, wenige Ecken
        self.parts = []
        for side, tag in ((1, 'L'), (-1, 'R')):
            if style == 'led':
                self._led(side, tag, eye, iris, brow)
            else:
                self._eye(side, tag, eye, iris, lid, line, gaze, turn_out, white, depth, lashes, pupil, tilt, iris_r)
                if brow:
                    self._brow(side, tag, eye, brow)
        if mouth:
            self._mouth(mouth, line if style != 'led' else iris, teeth, style)
        for p in self.parts:
            p.j, p.w = ['Head'], np.tile([1., 0, 0, 0], (len(p.v), 1))

    # --- Hilfen
    def _grid(self, pts, mat, morphs, flip=False, colour=None):
        """Netz aus einem Punktgitter (m, n, 3) mit Morphs {Name: Gitter}."""
        pts = np.asarray(pts, float)
        m, n = pts.shape[:2]
        i = np.arange(m * n).reshape(m, n)
        a, b, c, d = i[:-1, :-1].ravel(), i[1:, :-1].ravel(), i[1:, 1:].ravel(), i[:-1, 1:].ravel()
        f = np.vstack([np.stack([a, b, c], 1), np.stack([a, c, d], 1)])
        if flip:
            f = f[:, ::-1]
        v = pts.reshape(-1, 3)
        fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
        vn = np.zeros_like(v)
        for k in range(3):
            np.add.at(vn, f[:, k], fn)
        # gleiche Orte teilen sich die Normale (Ringe, Pole)
        vn /= np.maximum(np.linalg.norm(vn, axis=1), 1e-12)[:, None]
        p = Part(v, vn, f, mat)
        if colour is not None:
            p.c = np.clip(np.asarray(colour, float).reshape(-1, 3), 0, 1)
        p.morph = {k: np.asarray(g, float).reshape(-1, 3) - v for k, g in morphs.items()}
        self.parts.append(p)
        return p

    def _frame(self, x, y, out):
        z = float(surface(self.head, x, y))
        e = .015
        n = np.array([-(float(surface(self.head, x + e, y)) - float(surface(self.head, x - e, y))), -(float(surface(self.head, x, y + e)) - float(surface(self.head, x, y - e))), 2 * e])
        n /= np.linalg.norm(n)
        a = np.radians(out) * np.sign(x)
        w = np.array([np.sin(a), 0, np.cos(a)])
        n = n * .45 + w * .55
        n /= np.linalg.norm(n)
        r = np.cross([0, 1., 0], n)
        r /= np.linalg.norm(r)
        return np.array([x, y, z]), r, np.cross(n, r), n

    def _eye(self, side, tag, eye, iris, lid, line, gaze, out, white, depth, lashes, pupil, tilt, iris_r):
        ex, ey, rx, ry = eye
        O, R, U, N = self._frame(side * ex, ey, out)
        if tilt:
            a = np.radians(tilt) * side
            R, U = R * np.cos(a) + U * np.sin(a), U * np.cos(a) - R * np.sin(a)
        dz = depth * max(rx, ry)
        O = O - N * dz * .3

        def at(u, v, lift=0.):
            u, v = np.asarray(u, float), np.asarray(v, float)
            z = np.sqrt(np.maximum(1 - u * u - v * v, 0))
            return O + R * (u * rx)[..., None] + U * (v * ry)[..., None] + N * (z * dz + lift)[..., None]
        # Augapfel
        q, a = np.linspace(0, 1, 6 if self.near else 4)[:, None], np.linspace(0, 2 * np.pi, 19 if self.near else 9)[None]
        q = np.sin(q * np.pi / 2)
        self._grid(at(q * np.cos(a), q * np.sin(a)), (white, .16, 0, .1), {})
        # Iris mit Pupille, folgt dem Blick
        hexc = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
        ic, dk = hexc(iris), hexc(line)
        ri = iris_r
        rings = np.array([0, .34, .54, .6, .82, .91, 1.])
        cols = np.array([dk * .5, dk * .5, dk * .55, ic * .62, ic * 1.12, ic * .8, dk * .7])
        aa = np.linspace(0, 2 * np.pi, 17 if self.near else 9)
        k = min(rx, ry)

        def disc(du, dv, lift=.0035):
            r = rings[:, None]
            u, v = r * np.cos(aa)[None] * ri * k / rx + du, r * np.sin(aa)[None] * ri * k / ry + dv
            s = np.maximum(np.hypot(u, v) / .97, 1)
            if pupil == 'slit':
                m = rings[:, None] < .58
                u = np.where(m, du + (u - du) * .42, u)
            return at(u / s, v / s, lift)
        g0, g1 = gaze[0] * side, gaze[1]
        inn = -side * .3
        base = disc(g0, g1)
        tint = cols[:, None] * (1 + .38 * np.clip(-np.sin(aa)[None, :, None], 0, 1) * (rings[:, None, None] > .5))
        self._grid(base, ('#ffffff', .1, 0, .16), {'Eye_%s_In' % tag: disc(g0 + inn, g1), 'Eye_%s_Out' % tag: disc(g0 - inn, g1), 'Eye_%s_Up' % tag: disc(g0, g1 + .26), 'Eye_%s_Down' % tag: disc(g0, g1 - .26)}, colour=tint)
        # Glanzlichter
        for gu, gv, gr in ((-.2, .3, .17), (.22, -.24, .085)) if self.near else ():
            def glint(du, dv):
                r = np.array([0, 1.])[:, None]
                return at(np.clip(gu + du + r * np.cos(aa[::2])[None] * gr * k / rx, -.93, .93), np.clip(gv + dv + r * np.sin(aa[::2])[None] * gr * k / ry, -.93, .93), .0075)
            m = .6
            self._grid(glint(g0 * m, g1 * m), ('#ffffff', .2, 0, .8), {'Eye_%s_In' % tag: glint((g0 + inn) * m, g1 * m), 'Eye_%s_Out' % tag: glint((g0 - inn) * m, g1 * m), 'Eye_%s_Up' % tag: glint(g0 * m, (g1 + .26) * m), 'Eye_%s_Down' % tag: glint(g0 * m, (g1 - .26) * m)})
        # Lider: oben eine dicke Klappe, unten eine Sichel. h = wie weit die Kante herunterkommt
        u = np.linspace(-1, 1, 13)
        arc = np.sqrt(np.maximum(1 - u * u, 0))

        th = .13 * max(rx, ry)
        up, dn = .74, -.93

        def lidgrid(top, h0, h1, thick):
            """Reihen vom Rand (außen) bis zur Kante und nach innen umgeschlagen."""
            rim = arc * 1.1 * (1 if top else -1)
            edge = np.where(np.abs(u) >= 1, 0, arc * h1)
            rows = []
            for t in (0, .35, .7, .92, 1.):
                v = rim * (1 - t) + edge * t
                uu = u * (1.1 - .06 * t)
                z = np.sqrt(np.maximum(1.21 - uu * uu - v * v, 0)) / 1.1
                rows.append(O + R * (uu * rx)[:, None] + U * (v * ry)[:, None] + N * (z * dz + thick * (.25 + .75 * min(1, t * 1.6)) * (1 if t < 1 else .72))[:, None])
            v = edge
            z = np.sqrt(np.maximum(1 - np.minimum(u * u + v * v, 1), 0))
            rows.append(O + R * (u * 1.02 * rx)[:, None] + U * ((v + (.03 if top else -.03)) * ry)[:, None] + N * (z * dz - .004)[:, None])
            return np.stack(rows)
        c, d = hexc(lid) if lid.startswith('#') else None, hexc(line)
        import palette
        if c is None:
            c = np.array(palette.get(lid)[0])
        rim = (np.abs(u) ** 5)[:, None]   # in den Augenwinkeln läuft die dunkle Lidkante aus
        col = lambda edge: np.stack([np.tile(x, (13, 1)) for x in (c * .82, c * .94, c * 1.04, c * 1.04)] + [edge * (1 - rim) + c * .8 * rim] * 2)
        self._grid(lidgrid(True, 0, up, th), (lid, .55, 0, 0), {'Blink_%s' % tag: lidgrid(True, 0, -.66, th)}, flip=False, colour=col(d))
        self._grid(lidgrid(False, 0, dn, th * .8), (lid, .55, 0, 0), {'Blink_%s' % tag: lidgrid(False, 0, -.56, th * .8), 'Cheek_%s_Raise' % tag: lidgrid(False, 0, -.42, th)}, flip=True, colour=col(c * .8))
        if lashes and self.near:
            for uu, l in ((.72, .5), (.92, .62)):
                x = uu * side
                b = [O + R * x * rx + U * h * ry * np.sqrt(1 - uu * uu * .9) + N * dz * .55 for h in (up, -.5)]
                t = [q + (R * side * .5 + U * (.35 if i == 0 else -.15)) * l * rx for i, q in enumerate(b)]
                mk = lambda i: np.stack([np.stack([b[i] - U * .1 * ry, b[i] + U * .1 * ry]), np.stack([t[i], t[i] + U * .01 * ry])])
                self._grid(mk(0), (line, .5, 0, 0), {'Blink_%s' % tag: mk(1)}, flip=side > 0)

    def _brow(self, side, tag, eye, brow):
        ex, ey, rx, ry = eye
        mat, up, length, th = brow
        t = np.linspace(-1, 1, 7)   # -1 = innen, +1 = außen

        def strip(di=0., do=0.):
            k = (1 - t) / 2
            x = side * (ex + t * length)
            y = ey + ry + up + .018 * (1 - t * t) - .008 * (t > 0) * t + di * k ** 1.3 + do * (1 - k) ** 1.3
            z = surface(self.head, x, y)
            z = np.where(np.isnan(z), np.nanmin(z), z)
            w = th * (1 - .42 * np.clip(t, 0, 1) ** 2 - .15 * np.clip(-t, 0, 1) ** 3)
            c = np.stack([x, y, z], 1)
            rows = []
            for a in np.linspace(0, 2 * np.pi, 9):
                rows.append(c + np.stack([np.zeros(7), np.cos(a) * w, np.sin(a) * w * .8 + w * .45], 1))
            g = np.stack(rows)
            e0, e1 = c[0] + [-.4 * th * side, 0, w[0] * .45], c[-1] + [.4 * th * side, 0, w[-1] * .45]   # runde Enden
            return np.concatenate([np.tile(e0, (9, 1))[:, None], g, np.tile(e1, (9, 1))[:, None]], 1)
        b = 'Brow_%s_' % tag
        self._grid(strip(), mat if isinstance(mat, tuple) else (mat, .6, 0, 0), {b + 'Inner_Up': strip(.028), b + 'Inner_Down': strip(-.036), b + 'Outer_Up': strip(0, .028), b + 'Outer_Down': strip(0, -.024)}, flip=side < 0)

    def _mouth(self, mouth, line, teeth, style):
        my, mw = mouth[:2]
        curl = mouth[2] if len(mouth) > 2 else .28
        n = 13
        t = np.linspace(-1, 1, n)

        def curves(sl=0., sr=0., open_=0.):
            """Ober- und Unterlippe; sl/sr = Lächeln (+) oder Schmollen (-) links/rechts."""
            s = np.where(t > 0, sl, sr)
            w = mw * (1 + .2 * (sl + sr) / 2 - .06 * open_)
            x = t * w
            lift = (curl + s * .4) * mw * (t * t * .95 - .25) + .06 * mw * np.sin(np.abs(t) * np.pi) * (s < 0)
            gap = np.sqrt(np.maximum(1 - t * t, 0))
            up = my + lift + open_ * .1 * mw * gap
            lo = my + lift - open_ * 1.12 * mw * gap - .012 * gap * mw
            return x, up, lo

        def put(x, y, lift):
            z = surface(self.head, x, y)
            z = np.where(np.isnan(z), np.nanmean(z), z)
            return np.stack([np.broadcast_to(x, y.shape), y, z + lift], -1)

        def inside(*a):
            x, up, lo = curves(*a)
            k = np.linspace(0, 1, 5)[:, None]
            return put(np.tile(x, (5, 1)), up[None] * (1 - k) + lo[None] * k, .0035)

        def lips(*a):
            x, up, lo = curves(*a)
            px, py = np.concatenate([x, x[::-1][1:]]), np.concatenate([up, lo[::-1][1:]])
            c = put(px, py, .003)
            r = .0085 * (1 - .35 * np.abs(np.concatenate([t, t[::-1][1:]])))
            q = np.linspace(0, 2 * np.pi, 7)
            return np.stack([c + np.stack([np.zeros(len(px)), np.cos(a) * r, np.sin(a) * r * .9], 1) for a in q])

        def tooth(*a):
            x, up, lo = curves(*a)
            h = np.minimum((up - lo) * .42, .26 * mw)
            k = np.array([0, 1.])[:, None]
            return put(np.tile(x * .9, (2, 1)), up[None] - k * h[None], .0055)

        def tongue(*a):
            x, up, lo = curves(*a)
            i = slice(3, 10)
            o = (up - lo)[i]
            k = np.linspace(0, 1, 3)[:, None]
            return put(np.tile(x[i], (3, 1)), lo[i][None] + k * (o * .42)[None] + .002, .0055 + .004 * np.sin(k * np.pi))
        E = {'Jaw_Open': (0, 0, 1), 'Mouth_L_Smile': (1, 0, 0), 'Mouth_R_Smile': (0, 1, 0), 'Mouth_L_Frown': (-1.15, 0, 0), 'Mouth_R_Frown': (0, -1.15, 0)}
        mk = lambda g: (g(), {k: g(*a) for k, a in E.items()})
        led = style == 'led'
        self._grid(*_swap(mk(inside), ((line, .4, 0, .9) if led else ('#5a1530', .7, 0, 0))), flip=False)
        self._grid(*_swap(mk(lips), ((line, .4, 0, .9) if led else (line, .5, 0, 0))), flip=False)
        if not led:
            if teeth:
                self._grid(*_swap(mk(tooth), ('#fffaf0', .3, 0, .05)), flip=False)
            self._grid(*_swap(mk(tongue), ('#f0708c', .5, 0, 0)), flip=True)

    def _led(self, side, tag, eye, iris, brow):
        """Leuchtaugen einer Scheibe: runde Rechtecke, die sich zusammenziehen und den Ausdruck zeigen."""
        ex, ey, rx, ry = eye
        a = np.linspace(0, 2 * np.pi, 21)
        se = lambda c: np.sign(c) * np.abs(c) ** .62

        def eyeform(dx=0., dy=0., sy=1., cut_i=0., cut_o=0., low=0.):
            q = np.array([0, .55, .86, 1.])[:, None]
            x, y = q * se(np.cos(a))[None] * rx, q * se(np.sin(a))[None] * ry * sy
            k = np.clip(.5 - side * x / rx / 2, 0, 1)      # 1 = innen
            top = ry * sy * (1 - 1.1 * (cut_i * k + cut_o * (1 - k)))
            y = np.minimum(y, top * (.4 + .6 * q))
            y = np.maximum(y, -ry * sy * (1 - 1.25 * low * (1 - (x / rx) ** 2 * .7)) * (.4 + .6 * q))
            px, py = side * ex + dx + x, ey + dy + y
            z = surface(self.head, px, py)
            return np.stack([px, py, np.where(np.isnan(z), np.nanmean(z), z) + .004 + .006 * (1 - q)], -1)
        s = -side
        M = {'Blink_%s' % tag: eyeform(sy=.09), 'Eye_%s_In' % tag: eyeform(dx=s * .022), 'Eye_%s_Out' % tag: eyeform(dx=-s * .022), 'Eye_%s_Up' % tag: eyeform(dy=.018), 'Eye_%s_Down' % tag: eyeform(dy=-.018),
             'Brow_%s_Inner_Down' % tag: eyeform(cut_i=.62), 'Brow_%s_Outer_Down' % tag: eyeform(cut_o=.4), 'Brow_%s_Inner_Up' % tag: eyeform(cut_o=.5), 'Brow_%s_Outer_Up' % tag: eyeform(sy=1.1), 'Cheek_%s_Raise' % tag: eyeform(low=.62)}
        self._grid(eyeform(), (iris, .3, 0, .95), M)


def _swap(gm, mat):
    return gm[0], mat, gm[1]


# ---------- Fell, Tücher ----------
def tuft(points, r0, r1, mat, tris=120, near=True, k=.02):
    """Fellbüschel oder Blatt: spitz zulaufender Schlauch."""
    from shapes import curve
    return sculpt(curve(points, list(np.linspace(r0, r1, len(points))), 10), mat, tris if near else tris // 3, 26 if near else 14)


def fluff(centre, R, r, n, mat, near=True, seed=0, squash=.8, tris=420):
    """Kragen aus Fellbauschen rund um den Hals."""
    q = np.random.default_rng(seed)
    b = [ball(r * (.85 + .3 * q.random())).move(np.cos(a) * R * 1.08, (q.random() - .5) * r * .5, np.sin(a) * R) for a in np.linspace(0, 2 * np.pi, n, endpoint=False)]
    s = union(b, r * .35)
    return sculpt(s.scale(1, squash, 1).move(*centre), mat, tris if near else tris // 4, 44 if near else 22)


def skin_by(part, weights):
    """Gewichte aus Funktionen: {Knochen: f(v) -> 0..1}; der Rest geht an den ersten Knochen."""
    part.j, part.w = list(weights), np.zeros((len(part.v), 4))
    for k, f in enumerate(weights.values()):
        part.w[:, k] = np.clip(f(part.v), 0, 1) if callable(f) else 0
    part.w[:, 0] = np.clip(1 - part.w[:, 1:].sum(1), 0, 1)
    return [part]


def swing(rig, parts, bones, soft=.5):
    """Teile an eine Kette von Schwing-Knochen hängen."""
    return skin(parts, bones if len(bones) > 1 else bones[0], rig, soft)
