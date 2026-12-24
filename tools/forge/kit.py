"""Wiederkehrende Bauteile der Traumwelt: Laternen, Fenster, Dächer, Baumkronen. Alles liefert Listen von Parts (mesh.py)."""
import numpy as np

from mesh import Part, block, prism, sculpt, sweep, turn
from shapes import ball, box, curve, egg, rod, star, star_points, union


def fade(y0, y1, a, b):
    """Helligkeit nach Höhe: a bei y0, b bei y1."""
    return lambda v: a + (b - a) * np.clip((v[:, 1] - y0) / (y1 - y0), 0, 1)


def snow_on(colour='#e6f0ff', limit=.45, soft=.25):
    """Malt nach oben zeigende Flächen weiß (für paint)."""
    c = np.array([int(colour[i:i + 2], 16) / 255 for i in (1, 3, 5)])

    def g(v, n, old):
        t = np.clip((n[:, 1] - limit) / soft, 0, 1)[:, None]
        return old * (1 - t) + c * t
    return g


def spot(parts, x=0, y=0, z=0, turn_y=0, s=1):
    """Baugruppe drehen, skalieren und hinstellen."""
    return [p.scale(s).rot(0, turn_y, 0).move(x, y, z) for p in parts]


def lantern(s=1., light='laterne', metal='messing', near=True):
    """Sechseckige Laterne, hängt an ihrem Ring (Ursprung oben), Höhe etwa 1.1 * s."""
    seg = 6 if near else 4
    parts = [turn([(.0, -.22), (.1, -.2), (.34, -.36), (.38, -.42), (.3, -.44)], metal, seg),
             turn([(.26, -.44), (.31, -.7), (.22, -.95)], light, seg),
             turn([(.24, -.94), (.28, -1.), (.14, -1.1), (0, -1.12)], metal, seg)]
    if near:
        for k in range(6):
            a = np.pi * k / 3
            c, d = np.cos(a), np.sin(a)
            parts.append(sweep([(c * .3, -.42, d * .3), (c * .335, -.7, d * .335), (c * .25, -.97, d * .25)], .028, metal, 4))
        parts.append(sweep([(0, 0, 0), (0, -.24, 0)], .035, metal, 5))
    return [p.scale(s) for p in parts]


def star_part(r, mat='sternlicht', depth=.3, bevel=.3, points=5, inner=.46):
    """Stern mit gefasten Kanten, steht in der xy-Ebene um den Ursprung."""
    return prism(star_points(points, r, r * inner), r * depth, mat, r * .1 * bevel / .3)


def sparkle(r, mat='sternlicht', depth=.22):
    """Vierzackiger Funkelstern, das Zeichen der Traumwelt."""
    return prism(star_points(4, r, r * .3), r * depth, mat, r * .05)


def window(w, h, light='fenster', frame='holzdunkel', arch=True, near=True):
    """Leuchtendes Fenster mit Rahmen, liegt auf der xy-Ebene (z = 0 = Wand), Ursprung unten Mitte."""
    def outline(a, b, r):
        if not arch:
            return [(-a, 0 - r), (a, 0 - r), (a, b), (-a, b)]
        k = 5 if near else 3
        an = np.linspace(0, np.pi, k)
        return [(-a, -r), (a, -r)] + [(np.cos(t) * a, b - a + np.sin(t) * a) for t in an]
    out = [prism(outline(w / 2 + .09, h + .09, .09), .14, frame).move(0, 0, .02), prism(outline(w / 2, h, 0), .17, light).move(0, 0, .02)]
    if near:
        out += [block((.07, h, .06), frame, .01).move(0, 0, .11), block((w, .07, .06), frame, .01).move(0, h * .52, .11),
                block((w + .4, .1, .26), frame, .02).move(0, -.16, .1)]
    return out


def roof_line(w, h, over=.45, sag=.16, n=4):
    """Halbe Dachlinie (rechte Seite) von der Traufe zum First, leicht durchhängend."""
    t = np.linspace(0, 1, n + 1)
    return [((w / 2 + over) * (1 - u), h * (u - sag * np.sin(u * np.pi))) for u in t]


def gable_roof(w, d, h, mat, over=.45, sag=.16, near=True):
    """Satteldach mit geschwungener Linie; First längs z, Traufe auf y = 0."""
    line, th = roof_line(w, h, over, sag, 4 if near else 2), .22
    low = [(x * .97, y - th) for x, y in line]
    pts = [(-x, y) for x, y in line] + [(x, y) for x, y in line[::-1][1:]] + low[:-1] + [(0, h - th)] + [(-x, y) for x, y in low[::-1][1:]]
    return [prism(pts, d + over * 2, mat, 0, tint=fade(0, h, .82, 1.12))]


def gable_wall(w, d, h, mat, over=.45, sag=.16, near=True):
    """Giebelwand, die genau unter das Dach passt."""
    line = [(min(x, w / 2), y - .1) for x, y in roof_line(w, h, over, sag, 4 if near else 2)]
    line[0] = (w / 2, -.05)
    return prism([(-x, y) for x, y in line] + [(x, y) for x, y in line[::-1][1:]], d, mat, 0, tint=fade(0, h, 1., .82))


def cone_roof(r, h, mat, near=True, tip='gold', curl=.0):
    """Spitzes Turmdach mit ausgestellter Traufe und Knauf."""
    seg = 12 if near else 6
    prof = [(0, -.04), (r * 1.22, -.02), (r * 1.18, h * .05), (r * .82, h * .26), (r * .44, h * .6), (.05 * r, h)]
    p = turn(prof, mat, seg, tint=fade(0, h, .8, 1.15))
    if curl:
        v = p.v
        u = np.clip(v[:, 1] / h, 0, 1)
        v[:, 0] += curl * h * u ** 3
        v[:, 1] -= abs(curl) * h * .35 * u ** 4
    out = [p]
    if tip:
        out.append(turn([(0, -.05 * h), (.09 * r, 0), (.14 * r, .05 * h), (0, .1 * h)], tip, 6 if near else 4).move(curl * h, h * (1 - abs(curl) * .35), 0))
    return out


def tower(r, h, roof_h, wall='steinhell', roof='dachblau', near=True, windows=2, crown=True, top=1.08):
    """Runder Turm mit Kranz, Fenstern und Dach."""
    seg = 14 if near else 7
    out = [turn([(r * 1.12, 0), (r * 1.08, h * .05), (r, h * .09), (r * .94, h * .82), (r * top, h * .9), (r * top, h), (0, h)], wall, seg, tint=fade(0, h, .72, 1.08))]
    if crown and near:
        for k in range(8):
            a = np.pi * k / 4
            out.append(block((r * .34, h * .05 + .3, r * .2), wall, .04).rot(0, -np.degrees(a) + 90, 0).move(np.cos(a) * r * top * .95, h, np.sin(a) * r * top * .95))
    out += [p.move(0, h + (.12 if crown else 0), 0) for p in cone_roof(r * (.98 if crown else 1.08), roof_h, roof, near)]
    for k in range(windows):
        a = k * 2.4 + .6
        out += [p.rot(0, np.degrees(a), 0).move(np.sin(a) * r * .93, h * (.38 + .3 * (k % 2)), np.cos(a) * r * .93) for p in window(r * .3, r * .62, near=False)]
    return out


def crown_blobs(blobs, mat, tris, k=.5, cells=30, rough=.07, seed=0, sway=.05, top=1.18, low=.62):
    """Weiche Baumkrone aus Kugeln (x, y, z, r) mit leicht welliger Oberfläche."""
    s = union([ball(r).move(x, y, z) for x, y, z, r in blobs], k)
    f = 2.1 / np.mean([b[3] for b in blobs])
    s = s.rough(lambda p: rough * np.sin(p[:, 0] * f * 1.7 + seed) * np.sin(p[:, 1] * f * 1.9 + seed * 2) * np.sin(p[:, 2] * f * 1.6 + 1), rough)
    y0, y1 = s.lo[1], s.hi[1]
    return sculpt(s, mat, tris, cells, tint=fade(y0, y1, low, top), sway=lambda v: sway * np.clip((v[:, 1] - y0) / (y1 - y0) + .3, 0, 1))


def facets(part, mat, seed=0):
    """Jedes Dreieck bekommt eine eigene flache Seite und einen eigenen Ton: geschliffener Kristall."""
    t = part.v[part.f].reshape(-1, 3)
    c, m = part.c[part.f].reshape(-1, 3), part.m[part.f].reshape(-1, 4)
    fn = np.cross(t[1::3] - t[0::3], t[2::3] - t[0::3])
    keep = np.linalg.norm(fn, axis=1) > 1e-9
    fn = fn[keep] / np.linalg.norm(fn[keep], axis=1)[:, None]
    q = np.repeat(keep, 3)
    out = Part(t[q], np.repeat(fn, 3, 0), np.arange(q.sum()).reshape(-1, 3), mat)
    shade = np.repeat(.78 + .4 * np.random.default_rng(seed).random(len(fn)), 3)
    out.c, out.m = np.clip(c[q] * shade[:, None], 0, 1), m[q]
    return out


def crystal(h, r, mat, lean=(0, 0), seed=0, sides=6):
    """Ein Kristall: sechseckige Säule mit schräger Spitze."""
    p = turn([(r * .72, -.15 * h), (r, h * .18), (r * .92, h * .66), (0, h)], mat, sides, smooth=1, tint=fade(0, h, .55, 1.25))
    return facets(p.rot(0, np.random.default_rng(seed).random() * 60, 0), mat, seed).rot(lean[0], 0, lean[1])
