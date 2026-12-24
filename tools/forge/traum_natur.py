"""Traumgipfel, Natur: Bäume, Pilze, Büsche, Gräser, Felsen, Kristalle, Berge, Wolken. Jede Funktion baut die nahe (near) oder ferne Fassung."""
import numpy as np

from kit import crown_blobs, crystal, fade, lantern, snow_on, sparkle, spot
from mesh import Part, block, prism, sculpt, sweep, turn
from shapes import ball, box, curve, cyl, egg, ring, rod, tube, union


def tanne(near, snow=False, seed=1):
    r = np.random.default_rng(seed)
    out = [turn([(.36, -.4), (.3, .5), (.24, 2)], 'rinde', 7 if near else 4)]
    n, y, rad = 4, 1.1, 2.15
    for k in range(n):
        h = 2.5 - k * .3
        lobes = 8 - k if near else 5
        seg = lobes * 2
        a = np.linspace(0, 2 * np.pi, seg + 1)
        phase = r.random() * 6
        v, n_, f = [], [], []
        for t, (q, yy) in enumerate(((1, 0), (.62, .3), (.3, .62), (0, 1))):
            for i, w in enumerate(a):
                wob = 1 + (.13 if i % 2 == 0 else -.1) * (1 - yy)
                R = rad * q * wob
                v.append((np.cos(w + phase) * R, y + h * yy - (.34 if i % 2 == 0 else .0) * (1 - yy) ** 2, np.sin(w + phase) * R))
                n_.append((np.cos(w + phase) * .8, .62 + yy * .2, np.sin(w + phase) * .8))
        m = seg + 1
        for t in range(3):
            for i in range(seg):
                p = t * m + i
                f += [(p, p + m, p + 1), (p + 1, p + m, p + m + 1)]
        c = len(v)
        v.append((0, y + h * .2, 0))
        n_.append((0, -1, 0))
        f += [(c, i, i + 1) for i in range(seg)]
        p = Part(v, np.array(n_) / np.linalg.norm(n_, axis=1)[:, None], f, 'tanne', tint=fade(y - .3, y + h, .62, 1.45), sway=lambda v, k=k: .02 + .03 * k)
        if snow:
            p = p.paint(lambda v, nn, c0, y=y, h=h: c0 * (1 - (s := np.clip((v[:, 1] - y - .05) / (h * .35), 0, 1)[:, None] * .92)) + np.array([.9, .95, 1.]) * s)
        out.append(p)
        y += h * .5
        rad *= .77
    if near and not snow:
        for k in range(5):
            a = k * 2.4
            out.append(turn([(0, -.12), (.12, 0), (0, .14)], 'laterne' if k % 2 else 'kristallpink', 5).move(np.cos(a) * (1.75 - k * .24), 1.25 + k * 1.02, np.sin(a) * (1.75 - k * .24)))
    return out


def kugelbaum(near, leaf='laub', seed=2, fruit='laterne'):
    trunk = curve([(0, -.4, 0), (.12, 1.2, .05), (-.1, 2.6, 0), (.05, 3.6, 0)], [.42, .27, .24, .3], 8)
    if near:
        trunk = trunk.blend(rod((-.05, 2.3, 0), (1.1, 3.5, .3), .17, .1), .2).blend(rod((0, 2.5, 0), (-1., 3.7, -.3), .16, .1), .2).blend(ball(.6).scale(1, .5, 1).move(0, -.3, 0), .3)
    blobs = [(0, 5.1, 0, 1.75), (1.35, 4.35, .3, 1.15), (-1.3, 4.5, -.25, 1.2), (.2, 4.3, 1.25, 1.05), (-.1, 4.5, -1.25, 1.1), (.4, 6.3, -.2, 1.05)]
    out = [sculpt(trunk, 'rinde', 130 if near else 24, 30, tint=fade(0, 3.5, .7, 1.1)), crown_blobs(blobs, leaf, 420 if near else 60, .55, 28, .09, seed)]
    if near:
        for k in range(6):
            a = k * 1.05 + .4
            x, z, y = np.cos(a) * 1.9, np.sin(a) * 1.8, 3.35 + .35 * np.sin(k * 2.1)
            out += [sweep([(x, y + .5, z), (x, y, z)], .02, 'messing', 3), turn([(0, -.32), (.17, -.16), (.13, .02), (0, .06)], fruit, 5).move(x, y, z)]
    return out


def wirbelbaum(near, leaf='laubpink', glow='kristallpink'):
    """Zauberbaum mit eingerollten Ästen und leuchtenden Blüten."""
    def curl(x0, y0, z0, d, size, start):
        pts, rad = [(x0, y0, z0)], [.2 * size + .05]
        for t in np.linspace(0, 1, 11 if near else 6):
            a = start - t * 4.6
            q = size * (1.05 - .82 * t)
            cx, cy = x0 + d * size * 1.15, y0 + size * .55
            pts.append((cx + d * np.cos(a) * q, cy + np.sin(a) * q, z0 + t * .25))
            rad.append(.17 * size * (1 - t) + .045)
        return pts, rad
    trunk = [sweep([(0, -.4, 0), (.25, 1.1, 0), (-.12, 2.4, .1), (.12, 3.7, 0), (0, 4.6, 0)], [.5, .32, .27, .22, .16], 'violett', 8 if near else 4, tint=fade(0, 4.6, .55, 1.2))]
    out = list(trunk)
    for x0, y0, z0, d, size, st in ((-.05, 2.2, .1, 1, 1.0, 3.4), (.0, 2.9, 0, -1, 1.15, 3.4), (.1, 3.8, 0, 1, .95, 3.4), (0, 4.4, 0, -1, .8, 3.4)):
        pts, rad = curl(x0, y0, z0, d, size, st)
        out.append(sweep(pts, rad, 'violett', 6 if near else 3, tint=fade(1.5, 6, .8, 1.35)))
        e = pts[-1]
        out.append(turn([(0, -.2), (.2, -.06), (.17, .12), (0, .22)], glow, 6 if near else 4).move(*e))
        if near:
            for q in (3, 5, 7):
                out.append(crown_blobs([(pts[q][0], pts[q][1] + .1, pts[q][2], .4 * size), (pts[q][0] + .28, pts[q][1] - .05, pts[q][2] + .2, .28 * size)], leaf, 44, .2, 10, .04, q))
        else:
            out.append(crown_blobs([(pts[3][0], pts[3][1], pts[3][2], .55 * size)], leaf, 16, .2, 8))
    return out


def pilzbaum(near, cap='pilzblau', spot_mat='kristall', h=8., r=4.2):
    """Riesiger Leuchtpilz; unter dem Hut glühen die Lamellen."""
    stem = curve([(0, -.6, 0), (.35, h * .3, .1), (-.15, h * .66, 0), (0, h, 0)], [r * .25, r * .16, r * .14, r * .2], 9).blend(ball(r * .34).scale(1, .5, 1).move(0, -.3, 0), .5)
    out = [sculpt(stem, 'pilzstiel', 150 if near else 26, 30, tint=fade(0, h, .62, 1.12))]
    seg = 20 if near else 8
    out.append(turn([(r * .2, h * .97), (r * .97, h * .985), (r * 1.02, h * 1.02), (r * .93, h * 1.2), (r * .66, h * 1.38), (r * .3, h * 1.48), (0, h * 1.5)], cap, seg, tint=fade(h, h * 1.5, .75, 1.25)))
    out.append(turn([(r * .96, h * .975), (r * .6, h * .945), (r * .2, h * .95)][::-1], spot_mat, seg))
    dots = [(0, .0, .3), (.9, .62, .2), (2.2, .55, .24), (3.4, .66, .17), (4.6, .56, .23), (5.6, .68, .16), (1.5, .86, .14), (3.9, .88, .15), (5.1, .9, .12)]
    prof = np.array([(1.02, 1.02), (.93, 1.2), (.66, 1.38), (.3, 1.48), (0, 1.5)])
    for a, q, s in dots if near else dots[:5]:
        y = np.interp(q, prof[::-1, 0], prof[::-1, 1]) * h
        nrm = np.array([np.cos(a) * q, .75, np.sin(a) * q])
        d = turn([(r * s, -.06), (r * s * .8, .1), (0, .16)], spot_mat, 9 if near else 5)
        tilt = np.degrees(np.arctan2(q, .75))
        out.append(d.rot(0, 0, -tilt).rot(0, -np.degrees(a), 0).move(np.cos(a) * r * q, y, np.sin(a) * r * q))
    if near:
        for k in range(7):
            a = k * .9
            x, z = np.cos(a) * r * .86, np.sin(a) * r * .86
            out += [sweep([(x, h * .97, z), (x, h * .97 - .5 - .35 * (k % 3), z)], .025, spot_mat, 3), turn([(0, -.14), (.12, 0), (0, .16)], spot_mat, 5).move(x, h * .97 - .6 - .35 * (k % 3), z)]
        for a, y, s in ((.5, h * .26, 1.), (2.6, h * .42, .8), (4.4, h * .18, 1.1)):   # kleine Baumpilze am Stiel
            out.append(turn([(.02, -.06), (.6 * s, 0), (.56 * s, .12), (0, .26 * s)], cap, 9).move(np.cos(a) * r * .22, y, np.sin(a) * r * .22))
    return out


def pilze(near, cap='pilzrot', dot='creme'):
    out = []
    for x, z, h, r in ((0, 0, 1.7, .95), (1.1, .4, 1.0, .62), (-.85, .7, .75, .5), (.35, -1.0, .55, .4))[:4 if near else 2]:
        seg = 11 if near else 6
        out += [turn([(r * .4, -.2), (r * .26, h * .3), (r * .3, h)], 'pilzstiel', 7 if near else 4, tint=fade(0, h, .65, 1.1)).move(x, 0, z),
                turn([(r * .25, h * .95), (r, h * .93), (r * 1.02, h * 1.02), (r * .82, h * 1.02 + r * .42), (r * .4, h * 1.02 + r * .7), (0, h * 1.02 + r * .78)], cap, seg, tint=fade(h * .9, h + r, .75, 1.2)).move(x, 0, z)]
        if near:
            out.append(turn([(.0, -.02), (r * .9, 0)], 'laterne', seg).move(x, h * .945, z))
            for a, q in ((0, .0), (.8, .62), (2.4, .7), (3.9, .6), (5.3, .72)):
                y = h * 1.02 + r * (.78 - .62 * q * q)
                out.append(turn([(r * .17, -.03), (r * .12, .05), (0, .07)], dot, 6).move(x + np.cos(a) * r * q, y - .01, z + np.sin(a) * r * q))
    return out


def busch(near, leaf='laub', flower='kristallpink', seed=5):
    r = np.random.default_rng(seed)
    out = [crown_blobs([(0, .7, 0, .95), (.95, .5, .2, .7), (-.9, .55, -.1, .75), (.1, .45, .85, .62)], leaf, 230 if near else 34, .35, 22, .06, seed, .03)]
    if near and flower:
        for k in range(9):
            a, e = r.random() * 6.28, .3 + r.random() * .9
            d = np.array([np.cos(a) * np.cos(e), np.sin(e), np.sin(a) * np.cos(e)])
            out.append(sparkle(.17, flower, .5).rot(-60, np.degrees(np.arctan2(d[0], d[2])), 0).move(d[0] * 1.35, .55 + d[1] * .98, d[2] * 1.1))
    return out


def blade(h, w, lean, mat, tint, n=3):
    """Ein Halm: schmales, gebogenes Dreiecksband, von beiden Seiten sichtbar."""
    t = np.linspace(0, 1, n + 1)
    v, nn, f = [], [], []
    for u in t:
        q = w * (1 - u ** 1.5)
        v += [(-q / 2, h * u * (1 - .12 * lean * u), lean * h * u * u), (q / 2, h * u * (1 - .12 * lean * u), lean * h * u * u)]
        nn += [(-.25, .85, .45), (.25, .85, .45)]
    for i in range(n):
        a = i * 2
        f += [(a, a + 1, a + 2), (a + 1, a + 3, a + 2)]
    k = len(v)
    f += [(a + k, c + k, b + k) for a, b, c in f]
    return Part(v + v, np.array(nn + nn) / 1., f, mat, tint=tint, sway=lambda v: .25 * np.clip(v[:, 1] / h, 0, 1) ** 1.5)


def gras(near, mat='laubhell', n=9, h=.85, seed=3):
    r = np.random.default_rng(seed)
    out = []
    for k in range(n if near else 4):
        a, q = r.random() * 360, r.random() * .5
        hh = h * (.6 + r.random() * .6)
        out.append(blade(hh, .13, .35 + r.random() * .4, mat, fade(0, hh, .55, 1.35), 2).rot(0, a, 0).move(np.cos(a) * q, 0, np.sin(a) * q))
    return out


def blumen(near, mat='kristallpink', seed=7):
    r = np.random.default_rng(seed)
    out = gras(near, 'laub', 6, .55, seed)
    for k in range(6 if near else 3):
        a, q, h = r.random() * 6.28, .15 + r.random() * .6, .55 + r.random() * .5
        x, z = np.cos(a) * q, np.sin(a) * q
        out.append(sweep([(x, 0, z), (x * 1.1, h, z * 1.1)], .022, 'laub', 3))
        f = prism([(np.cos(t) * R, np.sin(t) * R) for t, R in zip(np.linspace(0, 2 * np.pi, 11)[:-1], [.24, .1] * 5)], .06, mat, 0).rot(-62, r.random() * 360, 0).move(x * 1.1, h, z * 1.1)
        out += [f, turn([(0, -.05), (.08, .02), (0, .09)], 'sternlicht', 5).move(x * 1.1, h + .03, z * 1.1)]
    return out


def farn(near, mat='laub'):
    out = []
    for k in range(9 if near else 5):
        a = k * 360 / (9 if near else 5) + (k % 2) * 12
        h = 1.25 + .35 * (k % 3) / 2
        b = blade(h, .42, 1.05, mat, fade(0, h, .5, 1.4), 4 if near else 2)
        out.append(b.rot(0, a, 0))
    return out


def fels(near, seed=1, mat='fels', snow=False, wide=1.):
    r = np.random.default_rng(seed)
    s = egg(1.25 * wide, 1.0, 1.05).move(0, .45, 0)
    for k in range(9):   # flache Bruchkanten
        d = r.normal(size=3)
        d[1] = abs(d[1]) * .8
        d /= np.linalg.norm(d)
        q = .66 + r.random() * .3
        m = np.array(d)
        s = s.carve(shape_half(m, q * (1.05 + .25 * abs(m[0]) * wide)), .12)
    s = s | egg(.55, .4, .5).move(1.25 * wide, .1, .5)
    p = sculpt(s, mat, 150 if near else 30, 24, tint=fade(-.2, 1.4, .62, 1.18))
    if snow:
        p = p.paint(snow_on(limit=.42, soft=.22))
    return [p]


def shape_half(d, q):
    """Halbraum hinter der Ebene mit Normale d im Abstand q (zum Abschneiden)."""
    from shapes import Shape
    return Shape(lambda p: q + .45 * d[1] - p @ d, (-9, -9, -9), (9, 9, 9))


def kristalle(near, mat='kristall', seed=4, s=1.):
    r = np.random.default_rng(seed)
    out = []
    for k in range(7 if near else 3):
        a, q = k * 1.05 + r.random() * .5, 0 if k == 0 else .55 + r.random() * .5
        h = (2.6 if k == 0 else .9 + r.random() * 1.1) * s
        out.append(crystal(h, .34 * s * (1.25 if k == 0 else .8 + r.random() * .3), mat, (0 if k == 0 else np.sin(a) * 26, 0 if k == 0 else -np.cos(a) * 26), seed + k, 6 if near else 4).move(np.cos(a) * q * s, 0, np.sin(a) * q * s))
    if near:
        out += [p.scale(.62).move(.3, -.12, .2) for p in fels(True, seed, 'felsdunkel')]
    return out


def zapfen(near, mat='eis'):
    """Eiszapfen für Höhlendecke und Kanten, Ursprung oben."""
    return [turn([(0, -h), (.12 * w, -h * .5), (.24 * w, 0)], mat, 6 if near else 4).move(x, 0, z) for x, z, h, w in ((0, 0, 2.2, 1.3), (.5, .2, 1.3, 1), (-.45, .1, 1.6, 1), (.15, -.4, 1., .8))[:4 if near else 2]]


def schneewicht(near):
    """Kleiner Schneegeist mit Mütze und Laterne, winkt am Streckenrand."""
    body = egg(.95, .9, .9).move(0, .8, 0).blend(egg(.66, .62, .62).move(0, 1.95, 0), .25)
    arm = rod((.75, 1.15, .1), (1.35, 1.9, .2), .17, .15) | rod((-.75, 1.1, .1), (-1.15, .75, .45), .17, .15)
    out = [sculpt(body.blend(arm, .15), 'schnee', 330 if near else 60, 34, tint=fade(0, 2.4, .8, 1.05))]
    hat = turn([(.0, -.02), (.62, 0), (.66, .16), (.5, .22), (.42, .5), (.2, .95), (0, 1.2)], 'dachrot', 10 if near else 6)
    v = hat.v
    v[:, 0] += np.clip(v[:, 1] - .4, 0, 1) ** 2 * .7
    out += [hat.move(0, 2.28, 0), turn([(0, -.13), (.14, 0), (0, .14)], 'creme', 6).move(.45, 3.4, 0)]
    if near:
        out.append(sculpt(ring(.66, .15).move(0, 1.52, 0) | rod((.3, 1.45, .55), (.42, .75, .75), .13), 'tuerkis', 120, 26))
        out += [turn([(0, -.1), (.1, 0), (0, .1)], 'schwarz', 6).move(x, 2.08, .58) for x in (-.22, .22)] + [turn([(.09, 0), (0, .45)], 'orange', 6).rot(82, 0, 0).move(0, 1.94, .55)]
        out += [p.scale(.55).move(-1.2, .72, .5) for p in lantern()]
    return out


def berg(near, seed=1, h=100.):
    """Ferner Berg mit Schneekappe (Fuß bei y = 0)."""
    r = np.random.default_rng(seed)
    seg, rows = 18, 7
    v, f = [], []
    ph = r.random(4) * 6
    for t in range(rows + 1):
        u = t / rows
        for i in range(seg):
            a = 2 * np.pi * i / seg
            rid = 1 + .28 * np.sin(a * 3 + ph[0]) + .18 * np.sin(a * 5 + ph[1] + u * 2) + .1 * np.sin(a * 8 + ph[2])
            q = (1 - u) ** 1.18 * h * .95 * (rid if t < rows else 0)
            v.append((np.cos(a) * q + h * .08 * u, h * u ** 1.05 * (1 + .05 * np.sin(a * 4 + ph[3]) * (1 - u)), np.sin(a) * q))
    for t in range(rows):
        for i in range(seg):
            a, b = t * seg + i, t * seg + (i + 1) % seg
            f += [(a, a + seg, b), (b, a + seg, b + seg)]
    v, f = np.array(v), np.array(f)
    tri = v[f].reshape(-1, 3)
    n = np.cross(tri[1::3] - tri[0::3], tri[2::3] - tri[0::3])
    n = n / np.maximum(np.linalg.norm(n, axis=1), 1e-9)[:, None]
    p = Part(tri, np.repeat(n, 3, 0), np.arange(len(tri)).reshape(-1, 3), 'fels', tint=fade(0, h, .6, 1.1))
    line = h * (.42 + .1 * np.sin(np.arctan2(tri[:, 2], tri[:, 0]) * 6))
    c = np.clip((tri[:, 1] - line) / (h * .1), 0, 1)[:, None]
    p.c = p.c * (1 - c) + np.array([.86, .91, 1.]) * c * np.repeat(.86 + .14 * r.random(len(f)), 3)[:, None]
    return [p]


def wolke(near, seed=1):
    r = np.random.default_rng(seed)
    b = [(0, 1.4, 0, 2.2)] + [((k - 2.5) * 1.75, .7 + r.random() * .8, (r.random() - .5) * 1.8, 1.1 + r.random() * .75) for k in range(6)]
    s = union([ball(q).move(x, y, z) for x, y, z, q in b], .5) & box((30, 20, 30), .4).move(0, 9.7, 0)
    return [sculpt(s, ('#dfe4ff', .9, 0, .16), 300 if near else 70, 34, tint=fade(-.4, 3.4, .72, 1.08))]


MODELS = {
    'tanne': dict(f=tanne), 'tanneschnee': dict(f=tanne, snow=True, seed=5), 'kugelbaum': dict(f=kugelbaum), 'kugelviolett': dict(f=kugelbaum, leaf='laubviolett', seed=9, fruit='kristall'),
    'wirbelbaum': dict(f=wirbelbaum), 'pilzblau': dict(f=pilzbaum), 'pilzpink': dict(f=pilzbaum, cap='pilzrot', spot_mat='kristallpink', h=6.4, r=3.6), 'pilze': dict(f=pilze), 'pilzeblau': dict(f=pilze, cap='pilzblau', dot='kristall'),
    'busch': dict(f=busch), 'buschviolett': dict(f=busch, leaf='laubviolett', flower='laterne', seed=8), 'gras': dict(f=gras), 'grasblau': dict(f=gras, mat='laub', n=7, h=1.15, seed=12), 'blumen': dict(f=blumen), 'blumenblau': dict(f=blumen, mat='kristall', seed=11),
    'farn': dict(f=farn), 'fels1': dict(f=fels), 'fels2': dict(f=fels, seed=6, mat='felshell', wide=1.35), 'felsschnee': dict(f=fels, seed=9, snow=True, wide=1.2),
    'kristalle': dict(f=kristalle), 'kristallviolett': dict(f=kristalle, mat='kristallviolett', seed=9), 'zapfen': dict(f=zapfen), 'schneewicht': dict(f=schneewicht),
    'berg1': dict(f=berg), 'berg2': dict(f=berg, seed=7, h=140.), 'wolke1': dict(f=wolke), 'wolke2': dict(f=wolke, seed=5),
}
NO_FAR = {'berg1', 'berg2'}   # gibt es nur in einer Fassung
NO_SHADE = {'berg1', 'berg2', 'gras', 'grasblau', 'wolke1', 'wolke2'}
