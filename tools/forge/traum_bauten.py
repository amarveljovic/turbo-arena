"""Traumgipfel, Bauten: Laternen, Bögen, Flutlichter, Tribünen, Dorf, Schloss, Sternwarte, Mühle, Schilder."""
import numpy as np

from kit import cone_roof, fade, gable_roof, gable_wall, lantern, snow_on, sparkle, spot, star_part, tower, window
from mesh import Part, block, prism, sculpt, sweep, turn
from shapes import ball, box, curve, cyl, egg, plate, ring, rod, star_points, union


def arc(r, a0, a1, n):
    t = np.radians(np.linspace(a0, a1, n))
    return np.stack([np.cos(t) * r, np.sin(t) * r], 1)


def moon_sickle(r, mat='sternlicht', depth=.3, near=True):
    """Mondsichel, steht in der xy-Ebene."""
    n = 14 if near else 7
    out = arc(r, 60, 300, n)
    inn = arc(r * .82, 285, 75, n) + [r * .36, 0]
    return prism(np.vstack([out, inn]), r * depth, mat, r * .05)


# ---------- Licht am Weg ----------
def laterne(near, light='laterne'):
    """Wegelaterne: geschwungener Mast, Stern im Bogen, hängende Laterne nach vorn (+z)."""
    n = 6 if near else 3
    out = [turn([(.42, -.3), (.36, .12), (.2, .3), (.15, .6)], 'eisen', 8 if near else 4)]
    t = np.linspace(0, 1, 9 if near else 5)
    line = [(0, .5 + 3.9 * u, 0) for u in t[:-1]] + [(0, 4.75 + .55 * np.sin(a), .75 - .75 * np.cos(a)) for a in np.linspace(.3, 2.7, 6 if near else 4)]
    out.append(sweep(line, np.linspace(.12, .07, len(line)), 'eisen', n))
    out += [p.move(0, 4.78, 1.42) for p in lantern(1.15, light, near=near)]
    if near:
        out += [sparkle(.42, 'messing').rot(0, 90, 0).move(0, 4.62, .62), turn([(.1, 0), (.19, .06), (.1, .12)], 'messing', 8).move(0, 1.6, 0), turn([(.1, 0), (.17, .05), (.1, .1)], 'messing', 8).move(0, 3.6, 0)]
    return out


def wandlaterne(near):
    """Laterne am Wandarm; Ursprung an der Wand, hängt nach vorn (+z)."""
    out = [block((.5, .9, .16), 'messing', .05).move(0, -.1, .02), sweep([(0, .2, 0), (0, .5, .35), (0, .42, .8)], .06, 'messing', 5 if near else 3)]
    return out + [p.move(0, .4, .8) for p in lantern(.95, near=near)]


def sternpfosten(near):
    """Pfosten an der offenen Kante der Himmelsbrücke mit Leuchtstern."""
    out = [block((.62, .5, .62), 'steinhell', .06), turn([(.2, .5), (.14, .8), (.14, 1.5), (.24, 1.62), (.24, 1.72), (0, 1.78)], 'messing', 8 if near else 4),
           star_part(.52, 'sternlicht').move(0, 2.3, 0)]
    return out + ([star_part(.62, 'messing', .16).move(0, 2.3, -.02)] if near else [])


def flutlicht(near):
    """Flutlichtmast 21 m, Lampenfeld zeigt nach +z und unten."""
    out = [block((2.4, 1.2, 2.4), 'stein', .15)]
    seg = 5 if near else 3
    for x in (-.62, .62):
        for z in (-.62, .62):
            out.append(sweep([(x * 1.35, 1, z * 1.35), (x * .6, 19, z * .6)], .1, 'silber', seg))
    if near:
        for k in range(7):
            y0, y1 = 1.4 + k * 2.5, 3.9 + k * 2.5
            q0, q1 = .84 - .065 * k, .84 - .065 * (k + 1)
            for a in range(4):
                c, s = [(1, 1), (-1, 1), (-1, -1), (1, -1)][a], [(-1, 1), (-1, -1), (1, -1), (1, 1)][a]
                if k % 2:
                    c, s = s, c
                out.append(sweep([(c[0] * q0, y0, c[1] * q0), (s[0] * q1, y1, s[1] * q1)], .05, 'eisen', 3))
    head = [block((6.4, 4.4, .5), 'eisen', .12).move(0, -2.2, 0)]
    for i in range(4):
        for j in range(3):
            x, y = -2.3 + i * 1.53, -1.45 + j * 1.42
            head.append(turn([(0, -.05), (.6, 0), (.64, .22), (.56, .24)], 'silber', 10 if near else 5).rot(90, 0, 0).move(x, y, .2) if near else block((1.2, 1.1, .2), 'silber', 0).move(x, y - .55, .25))
            head.append(turn([(.56, 0), (0, .06)], ('#eef4ff', .3, 0, 1.), 10 if near else 5).rot(90, 0, 0).move(x, y, .42))
    out += [p.rot(24, 0, 0).move(0, 20.4, .3) for p in head]
    return out + [star_part(1.2, 'sternlicht').move(0, 23.8, .2)]


def lichterbogen(near, half=18.4):
    """Bogen über der Straße mit Laternenkette; Pfeiler bei x = ±half."""
    out = []
    for s in (-1, 1):
        out += [block((1.7, 1.2, 1.7), 'stein', .12).move(s * half, 0, 0), turn([(.62, 1.2), (.5, 1.6), (.46, 7.6), (.7, 8.), (.7, 8.4), (0, 8.5)], 'violett', 10 if near else 5, tint=fade(1, 8, .7, 1.15)).move(s * half, 0, 0),
                star_part(.95).move(s * half, 9.5, 0)]
    t = np.linspace(-1, 1, 25 if near else 9)
    out.append(sweep([(x * half, 8.1 + 3.6 * (1 - x * x), 0) for x in t], .2, 'messing', 5 if near else 3))
    for k, x in enumerate(np.linspace(-.84, .84, 9)):
        y = 8.1 + 3.6 * (1 - x * x)
        drop = .5 + .45 * (k % 2)
        out += [sweep([(x * half, y, 0), (x * half, y - drop, 0)], .03, 'messing', 3)] + [p.move(x * half, y - drop, 0) for p in lantern(1.25, 'laterne' if k % 2 else 'kristallpink', near=False)]
    return out + [moon_sickle(1.7, near=near).move(0, 13.8, 0), sparkle(.8, 'kristall').move(.75, 13.8, 0)]


def startbogen(near, half=21.):
    """Start und Ziel: zwei Sterntürme, breites Band mit Zielmuster, großer Leuchtstern."""
    out = []
    for s in (-1, 1):
        out += [p.move(s * half, 0, 0) for p in tower(2.1, 13.5, 6.5, 'putzblau', 'dachviolett', near, windows=3)]
        out += [turn([(2.5, 0), (2.7, .5), (2.35, .9)], 'steinhell', 14 if near else 7).move(s * half, 0, 0)]
        for y in (4.2, 9.4) if near else ():
            out.append(turn([(2.02, 0), (2.2, .12), (2.2, .4), (2.0, .52)], 'gold', 14).move(s * half, y, 0))
    w = half * 2 - 3.6
    out += [block((w, 3.4, 1.1), 'nacht', .12).move(0, 9.4, 0), block((w + .3, .32, 1.35), 'gold', .06).move(0, 9.2, 0), block((w + .3, .32, 1.35), 'gold', .06).move(0, 12.7, 0)]
    n, q = 28 if near else 14, .0
    c = w / n
    for z in (.58, -.58):
        for i in range(n):
            for j in range(2):
                if (i + j) % 2 == 0:
                    out.append(block((c, .62, .06), 'weiss', 0).move(-w / 2 + c * (i + .5), 9.62 + j * .62, z))
    for x in np.linspace(-w / 2 + 2.6, w / 2 - 2.6, 8):
        if abs(x) > 3.2:
            out += [sparkle(.62, 'laterne', .3).move(x, 11.75, .56), sparkle(.62, 'laterne', .3).move(x, 11.75, -.56)]
    out += [star_part(3.7, 'gold', .22).move(0, 13.3, 0), star_part(3.1, 'sternlicht', .34).move(0, 13.3, 0)]
    for s in (-1, 1):
        out += [moon_sickle(1.6, 'kristall', near=near).scale(s, 1, 1).move(s * 6.4, 14.6, 0)]
        for k, x in enumerate((9.4, 12.2, 15)):
            out += [p.move(s * x, 9.2, 0) for p in lantern(1.5, ('laterne', 'kristallpink', 'kristall')[k], near=near)]
    return out


# ---------- Tribüne: vier Ränge, passend zu den Zuschauerblöcken (world/crowd_fans.js), 19,2 m breit ----------
def tribuene(near):
    out = []
    for r in range(4):
        y = .6 + r * 1.15
        out.append(block((19.2, y + .6, 2.4), 'putzblau' if r % 2 else 'steinhell', 0).move(0, -.6, r * 2.4 + 1.2))
        if near:
            out += [block((8.6, .1, .55), 'holzhell', 0).move(x, y + .46, r * 2.4 + .95) for x in (-4.8, 4.8)] + [block((8.4, .36, .12), 'holzdunkel', 0).move(x, y + .1, r * 2.4 + .95) for x in (-4.8, 4.8)]
            out += [block((19.2, .16, .12), 'gold', 0).move(0, y - .12, r * 2.4 + .02), block((1.5, .4, .8), 'stein', 0).move(0, y, r * 2.4 + 2.) if r < 3 else block((1.5, .1, .1), 'stein', 0).move(0, y, r * 2.4 + 2.)]
    out += [block((19.2, 11.2, .8), 'nacht', 0).move(0, -.6, 10.1), block((19.3, .5, 1.2), 'gold', .06 if near else 0).move(0, 10.4, 10.1)]
    for x in np.linspace(-7.7, 7.7, 5):
        out.append(sparkle(.75, 'laterne', .2).move(x, 8.6, 9.62))
    # gewölbtes Dach aus Stoffbahnen, vorn Lichterkette
    n = 8
    for k in range(n):
        x0, x1 = -9.6 + 19.2 * k / n, -9.6 + 19.2 * (k + 1) / n
        m = 'violett' if k % 2 else 'creme'
        rows = [(10.6, 10.6), (7., 11.5), (3., 11.2), (-.9, 9.7), (-1.05, 8.9)]
        v, nn, f = [], [], []
        for i in range(4):
            (z0, y0), (z1, y1) = rows[i], rows[i + 1]
            nv = np.array([0, z0 - z1, y0 - y1]) / np.hypot(z0 - z1, y0 - y1)
            for s in (1, -1):
                c = len(v)
                v += [(x0, y0, z0), (x1, y0, z0), (x1, y1, z1), (x0, y1, z1)]
                nn += [np.array([0, nv[1], nv[2] * -1]) * s] * 4
                f += [(c, c + 1, c + 2), (c, c + 2, c + 3)] if s > 0 else [(c, c + 2, c + 1), (c, c + 3, c + 2)]
        out.append(Part(v, nn, f, m))
        out.append(turn([(0, -.3), (.16, -.12), (.13, .05), (0, .1)], 'laterne' if k % 2 else 'kristallpink', 5 if near else 3).move((x0 + x1) / 2, 8.72, -1.05))
    for x in (-9.5, 9.5):
        out += [turn([(.22, 0), (.15, .4), (.13, 9.5), (.2, 9.7)], 'messing', 7 if near else 4).move(x, 0, -.6)]
    return out


def wimpel(near, half=17., drop=2.2):
    """Wimpelkette quer über die Straße, Enden bei x = ±half auf Höhe 0."""
    n = 18
    t = np.linspace(-1, 1, n + 1)
    y = lambda x: -drop * (1 - x * x)
    out = [sweep([(x * half, y(x), 0) for x in (t if near else t[::3])], .035, 'creme', 3)]
    for k in range(n):
        a, b = t[k], t[k + 1]
        m = ('rot', 'gelb', 'tuerkis', 'pink', 'violett', 'orange')[k % 6]
        c = (a + b) / 2
        p = prism([(-.62, 0), (.62, 0), (0, -1.35)], .05, m, 0)
        p.m[:, 3] = np.clip(-p.v[:, 1] / 1.35, 0, 1) * .3
        out.append(p.move(c * half, y(c), 0))
    return out


def pfeil(near, right=False):
    """Leuchtende Kurvenpfeile auf einer Tafel, für den Betrachter nach links (right: nach rechts)."""
    out = [block((5.4, 2.2, .3), 'nacht', .1).move(0, 1.1, 0), block((5.7, .16, .44), 'messing', .03).move(0, 1.0, 0), block((5.7, .16, .44), 'messing', .03).move(0, 3.2, 0)]
    out += [block((.26, 1.2, .26), 'eisen', .03).move(x, 0, 0) for x in (-2, 2)]
    for k in range(3):
        x = 1.45 - k * 1.55
        line = [(x + .75, 1.45), (x + .1, 1.45), (x - .72, 2.2), (x + .1, 2.95), (x + .75, 2.95), (x - .02, 2.2)]
        out.append(prism([(-a, b) for a, b in line] if right else line, .12, 'glut' if k % 2 == 0 else 'laterne', 0).move(0, 0, .18))
    return out


# ---------- Dorf ----------
def haus(near, w=7., d=6.4, h=5.2, rh=5., wall='putzwarm', roof='dachrot', seed=1, tower_side=0):
    """Schiefes Märchenhaus: Steinsockel, Fachwerk, geschwungenes Dach, warme Fenster. Vorderseite +z."""
    r = np.random.default_rng(seed)
    out = [block((w * .96, 1.1, d * .96), 'stein', .12 if near else 0, tint=fade(0, 1, .7, 1)), block((w, h - 1., d), wall, .05 if near else 0, 1.06, tint=fade(0, h, .78, 1.05)).move(0, 1., 0)]
    out += [p.move(0, h, 0) for p in gable_roof(w * 1.06, d * 1.06, rh, roof, near=near)]
    out.append(gable_wall(w * 1.06, d * 1.04, rh, wall, near=near).move(0, h, 0))
    z = d / 2 * 1.03
    if near:
        beam = lambda x0, y0, x1, y1, q=.2: sweep([(x0, y0, z + .04), (x1, y1, z + .08)], q / 1.4, 'holzdunkel', 4)
        out += [beam(-w / 2, 1.1, w / 2, 1.1), beam(-w / 2 * 1.03, h * .58, w / 2 * 1.03, h * .58), beam(-w / 2 * 1.05, h, w / 2 * 1.05, h), beam(-w / 2 * .98, 1, -w / 2 * 1.05, h), beam(w / 2 * .98, 1, w / 2 * 1.05, h),
                beam(-w * .48, h * .6, -w * .2, h), beam(w * .48, h * .6, w * .2, h), beam(0, h, 0, h + rh * .8), beam(-w * .3, h + .1, 0, h + rh * .5), beam(w * .3, h + .1, 0, h + rh * .5)]
        for x in (-w * .44, w * .44):
            out.append(block((.36, .5, 1.2), 'holzdunkel', .04).move(x, h - .35, z))
    # Tür und Fenster
    dx = w * (.22 if seed % 2 else -.22)
    out += [p.move(dx, 0, z) for p in ([prism([(-.85, 0), (.85, 0), (.85, 1.6)] + [(.85 * np.cos(a), 1.6 + .8 * np.sin(a)) for a in np.linspace(.4, 2.75, 5)] + [(-.85, 1.6)], .2, 'holz', .04), turn([(0, -.08), (.1, 0), (0, .08)], 'gold', 5).move(.5, 1.2, .16)] if near else [block((1.7, 2.3, .2), 'holz', 0)])]
    spots = [(-dx * 1.05, 1.55, 1.5, 1.35), (-w * .27, h * .64, 1.15, 1.2), (w * .27, h * .64, 1.15, 1.2), (0, h + rh * .24, 1.1, 1.2)]
    for x, y, a, b in spots:
        out += [p.move(x, y, z) for p in window(a, b, near=near)]
    for s in (-1, 1):   # Seitenfenster
        for q in (-.24, .24):
            out += [p.rot(0, 90 * s, 0).move(s * w / 2 * 1.03, h * .58, d * q) for p in window(1.05, 1.2, near=False)]
    if near:
        for x, y, a, _ in spots[1:3]:   # Blumenkästen
            for k in range(5):
                out.append(turn([(0, -.14), (.17, 0), (0, .15)], ('kristallpink', 'pink', 'gelb')[k % 3], 5).move(x - a / 2 + a * k / 4, y - .08, z + .3))
        out += [p.move(dx + 1.35, 2.75, z + .5) for p in lantern(.8)] + [sweep([(dx + 1.35, 2.9, z), (dx + 1.35, 2.75, z + .5)], .05, 'eisen', 4)]
    cx = w * .26 * (1 if seed % 3 else -1)
    out += [block((.95, rh * .75, .95), 'stein', .06 if near else 0).move(cx, h + rh * .3, -d * .16), block((1.2, .3, 1.2), 'steinhell', .05 if near else 0).move(cx, h + rh * 1.05, -d * .16)]
    if tower_side:
        out += [p.move(tower_side * w * .56, 0, d * .2) for p in tower(1.5, h + rh * .55, 4.4, wall, roof, near, 3, crown=False)]
    return out


def markt(near, a='rot', b='creme'):
    """Marktstand mit gestreiftem Dach und leuchtender Ware."""
    out = [block((4.2, 1.1, 1.8), 'holz', .05), block((4.5, .16, 2.1), 'holzhell', .03).move(0, 1.1, 0)]
    for x in (-2.1, 2.1):
        for z in (-.9, .9):
            out.append(sweep([(x, 0, z), (x, 3.3 if z > 0 else 3.9, z)], .09, 'holzdunkel', 5 if near else 3))
    for k in range(6):
        x = -2.4 + k * .8
        out.append(prism([(-1.5, 3.05), (-1.35, 2.75), (1.2, 3.75), (1.2, 3.95)], .8, a if k % 2 else b, 0).rot(0, -90, 0).move(x + .4, 0, 0))
    r = np.random.default_rng(3)
    for k in range(9 if near else 4):
        out.append(turn([(0, -.2), (.24, 0), (.1, .22), (0, .24)], ('kristall', 'laterne', 'kristallpink', 'neongruen')[k % 4], 6 if near else 4).move(-1.8 + k * (.45 if near else 1.1), 1.48, (k % 3 - 1) * .45))
    return out + [p.move(x, 3.2, 1.45) for x in (-1.6, 1.6) for p in lantern(.8, near=near)]


def brunnen(near):
    seg = 16 if near else 8
    out = [turn([(3.4, 0), (3.5, .3), (3.3, .5), (3.3, 1.1), (3.55, 1.2), (3.55, 1.4), (3., 1.4), (2.95, .9), (0, .9)], 'steinhell', seg), turn([(2.95, 1.05), (0, 1.1)], 'kristall', seg),
           turn([(.7, .8), (.4, 1.4), (.35, 2.6), (1.5, 3.), (1.7, 3.2), (1.5, 3.25), (0, 3.1)], 'putzblau', seg), turn([(1.45, 3.24), (0, 3.3)], 'kristall', seg), turn([(.25, 3.1), (.2, 4.2), (0, 4.3)], 'gold', 8 if near else 4)]
    return out + [star_part(.9).move(0, 5.1, 0)]


def muehle(near):
    """Windmühle ohne Flügel (die drehen sich als eigenes Modell bei (0, 9.4, 3.1))."""
    out = [turn([(3.6, 0), (3.5, .9), (3.3, 1.)], 'stein', 12 if near else 6), turn([(3.2, 1.), (2.2, 8.6), (2.45, 8.9), (2.45, 9.2)], 'putz', 12 if near else 6, tint=fade(1, 9, .75, 1.08))]
    out += [p.move(0, 9.1, 0) for p in cone_roof(2.5, 4.6, 'dachtuerkis', near, curl=.12)]
    out += [p.move(0, y, z) for y, z in ((3.4, 2.72), (6.2, 2.42)) for p in window(1., 1.3, near=near)] + [block((1.5, 2.4, .3), 'holz', .04).move(0, .6, 3.0)]
    out.append(sweep([(0, 9.4, 1.6), (0, 9.4, 3.3)], .24, 'holzdunkel', 6))
    if near:
        out.append(turn([(3.05, 2.9), (3.6, 3.), (3.6, 3.12), (3.02, 3.14)], 'holz', 12))
    return out


def fluegel(near):
    """Mühlenflügel, drehen sich um z."""
    out = [turn([(0, -.3), (.42, -.1), (.42, .2), (0, .45)], 'gold', 8 if near else 5).rot(90, 0, 0)]
    for k in range(4):
        arm = [block((.2, 6.4, .16), 'holzdunkel', 0)]
        if near:
            arm += [block((1.55, .1, .1), 'holzdunkel', 0).move(.72, 1.3 + i * .82, 0) for i in range(7)]
        arm += [prism([(.12, 1.3), (1.45, 1.3), (1.45, 6.3), (.12, 6.3)], .05, 'creme' if k % 2 else 'pink', 0)]
        arm += [turn([(0, -.18), (.2, 0), (0, .2)], 'laterne', 5).move(0, 6.5, 0)]
        out += [p.rot(0, 0, k * 90) for p in arm]
    return out


# ---------- Wahrzeichen ----------
def schloss(near):
    """Mondschloss: auf einem Felsen, viele Türme, leuchtende Fenster, Brückentor. Höhe etwa 62 m."""
    R = lambda k: np.random.default_rng(k)
    out = []
    rock = union([egg(24, 13, 22).move(0, 1, 0), egg(12, 9, 12).move(15, 0, 9), egg(11, 11, 10).move(-15, -1, -8), egg(13, 8, 10).move(-8, 0, 14)], 5)
    rock = rock.rough(lambda p: .9 * np.sin(p[:, 0] * .55) * np.sin(p[:, 1] * .7 + 1) * np.sin(p[:, 2] * .6), .9)
    out.append(sculpt(rock, 'fels', 900 if near else 160, 46, tint=fade(-6, 13, .55, 1.05)).paint(snow_on(limit=.72, soft=.2)))
    b = lambda size, m, x, y, z, a=0, bev=.2: out.append(block(size, m, bev if near else 0, tint=fade(0, size[1], .74, 1.08)).rot(0, a, 0).move(x, y, z))
    b((22, 12, 17), 'putzblau', 0, 10, 0)
    b((15, 9, 13), 'steinhell', 0, 22, -1)
    out += [p.move(0, 31, -1) for p in gable_roof(15.4, 13.4, 10, 'dachviolett', 1., near=near)]
    out.append(gable_wall(15.4, 13.2, 10, 'steinhell', 1., near=near).move(0, 31, -1))
    T = lambda r, h, rh, x, y, z, roof='dachblau', wall='steinhell', w=3: out.extend(p.move(x, y, z) for p in tower(r, h, rh, wall, roof, near, w))
    T(3.5, 27, 13, 0, 22, -6, 'dachviolett', 'putzblau', 5)
    T(2.7, 22, 9.5, -11, 10, 8, 'dachblau'), T(2.7, 22, 9.5, 11, 10, 8, 'dachblau')
    T(3.1, 27, 11.5, -11.5, 9, -8, 'dachviolett', 'putzblau', 4), T(3.1, 25, 11, 11.5, 9, -8, 'dachviolett', 'putzblau', 4)
    T(1.7, 13, 7, -7, 27, 4.4, 'dachrot'), T(1.7, 14, 7, 7, 27, 4.4, 'dachrot')
    T(2.3, 17, 8, -19, 2, 4, 'dachtuerkis'), T(2.3, 15, 8, 19, 3, 2, 'dachtuerkis'), T(1.9, 12, 6.5, 14.5, 4, 14, 'dachrot'), T(1.9, 12, 6.5, -14.5, 3, 15, 'dachrot')
    for x in (-7.4, -3.7, 0, 3.7, 7.4):
        for y in (12.4, 17.2):
            for s in (0, 180):
                out += [p.scale(1.5).rot(0, s, 0).move(x if s == 0 else -x, y, 8.6 if s == 0 else -8.6) for p in window(1.05, 1.9, near=near and s == 0)]
    for s in (90, -90):
        for z in (-5, 0, 5):
            for y in (12.4, 17.2):
                out += [p.scale(1.5).rot(0, s, 0).move(np.sign(s) * 11.1, y, z) for p in window(1.05, 1.9, near=False)]
    for x in (-4.2, 0, 4.2):
        out += [p.scale(1.9).move(x, 23.4, 5.6) for p in window(1.1, 2.2, near=near)]
    # großes Rosettenfenster mit Stern
    out += [turn([(0, 0), (2.7, 0), (2.7, .4), (2.35, .5)], 'gold', 18 if near else 9).rot(90, 0, 0).move(0, 34.6, 5.5), turn([(2.35, .3), (0, .34)], 'fenster', 18 if near else 9).rot(90, 0, 0).move(0, 34.6, 5.6), sparkle(2.2, 'sternlicht', .12).move(0, 34.6, 6.1)]
    out += [moon_sickle(3.2, 'sternlicht', near=near).move(0, 66.6, -6), sweep([(0, 60, -6), (0, 64.5, -6)], .2, 'gold', 5)]
    for x, y, z in ((-11, 42.8, 8), (11, 42.8, 8)):
        f = prism([(0, 0), (3.4, -.5), (2.5, -1), (3.4, -1.6), (0, -2)], .08, 'pink', 0, sway=lambda v: np.clip(v[:, 0] / 3.4, 0, 1) * .5)
        out += [sweep([(x, y - 2.4, z), (x, y + .6, z)], .09, 'gold', 4), f.move(x, y + .4, z)]
    return out


def sternwarte(near):
    """Sternwarte mit offener Kuppel und großem Fernrohr (steht über dem Tunnel)."""
    seg = 20 if near else 10
    out = [turn([(9.4, -3), (9.2, 1.2), (8.6, 1.6), (8.4, 8.4), (9., 8.8), (9., 9.8), (0, 9.9)], 'putzblau', seg, tint=fade(-2, 10, .7, 1.08)), turn([(9.05, 8.7), (9.3, 8.9), (9.3, 9.2), (9.05, 9.3)], 'gold', seg)]
    dome = []
    t = np.radians(np.linspace(0, 86, 7 if near else 4))
    for a0 in np.arange(24, 336, 312 / (10 if near else 6)):
        a1 = a0 + 312 / (10 if near else 6)
        v, n, f = [], [], []
        for k, q in enumerate(t):
            for a in (a0, a1):
                d = np.array([np.sin(np.radians(a)) * np.cos(q), np.sin(q), np.cos(np.radians(a)) * np.cos(q)])
                v.append(d * 8.5)
                n.append(d)
        for k in range(len(t) - 1):
            i = k * 2
            f += [(i, i + 1, i + 2), (i + 1, i + 3, i + 2)]
        m = len(v)
        f += [(a + m, c + m, b + m) for a, b, c in f]
        dome.append(Part(v + [x * .97 for x in v], n + [-x for x in n], f, 'violett' if int((a0 - 24) / 31.2) % 2 else 'nacht'))
    out += [p.move(0, 9.8, 0) for p in dome]
    for a in (24, -24):
        s, c = np.sin(np.radians(a)), np.cos(np.radians(a))
        out.append(sweep([(s * np.cos(q) * 8.6, 9.8 + np.sin(q) * 8.6, c * np.cos(q) * 8.6) for q in t], .28, 'gold', 5 if near else 3))
    tube = [turn([(1.1, -4), (1.1, 2.5), (1.45, 2.6), (1.45, 9.5), (1.7, 9.6), (1.7, 10.2), (1.4, 10.2)], 'messing', 12 if near else 7), turn([(1.4, 9.9), (0, 10.1)], 'kristall', 12 if near else 7), turn([(1.55, 5.4), (1.62, 5.5), (1.62, 5.9), (1.55, 6)], 'violett', 12 if near else 7)]
    out += [p.rot(48, 0, 0).move(0, 12.2, .5) for p in tube]
    for k in range(8 if near else 5):
        a = 360 * k / (8 if near else 5) + 20
        out += [p.scale(1.5).rot(0, a, 0).move(np.sin(np.radians(a)) * 8.45, 3.2, np.cos(np.radians(a)) * 8.45) for p in window(1.1, 2.2, near=near)]
    return out


def pfeiler(near):
    """Brückenpfeiler, oben bei y = 0, reicht 40 m nach unten."""
    out = [block((5., 2.2, 4.6), 'steinhell', .2 if near else 0).move(0, -3.6, 0), block((3.4, 36, 3.2), 'stein', .3 if near else 0, tint=fade(0, 36, .55, 1)).move(0, -39.6, 0)]
    for x in (-1, 1):
        out.append(prism([(0, 0), (8.6 * x, 2.6), (8.6 * x, 3.1), (0, 3.1)], 2.4, 'steinhell', .1 if near else 0).move(x * 1.6, -4.4, 0))
    if near:
        out += [block((3.8, .7, 3.6), 'steinhell', .1).move(0, y, 0) for y in (-12, -21, -30)]
        out += [star_part(1.1, 'laterne', .2).rot(0, a, 0).move(np.sin(np.radians(a)) * 1.72, -8.6, np.cos(np.radians(a)) * 1.66) for a in (0, 180)]
    return out


MODELS = {
    'laterne': dict(f=laterne), 'laterneblau': dict(f=laterne, light='kristall'), 'wandlaterne': dict(f=wandlaterne), 'sternpfosten': dict(f=sternpfosten), 'flutlicht': dict(f=flutlicht), 'lichterbogen': dict(f=lichterbogen), 'startbogen': dict(f=startbogen), 'tribuene': dict(f=tribuene),
    'wimpel': dict(f=wimpel), 'pfeil': dict(f=pfeil), 'pfeilrechts': dict(f=pfeil, right=True),
    'haus1': dict(f=haus), 'haus2': dict(f=haus, w=6., d=6., h=6.4, rh=5.6, wall='putzblau', roof='dachviolett', seed=2, tower_side=1), 'haus3': dict(f=haus, w=8.2, d=6.6, h=4.6, rh=5.4, wall='putz', roof='dachtuerkis', seed=3),
    'haus4': dict(f=haus, w=5.6, d=6., h=7.2, rh=6.2, wall='putzwarm', roof='dachblau', seed=4), 'markt': dict(f=markt), 'markt2': dict(f=markt, a='tuerkis', b='gelb'), 'brunnen': dict(f=brunnen), 'muehle': dict(f=muehle), 'fluegel': dict(f=fluegel),
    'schloss': dict(f=schloss), 'sternwarte': dict(f=sternwarte), 'pfeiler': dict(f=pfeiler),
}
NO_SHADE = {'wimpel', 'fluegel'}
