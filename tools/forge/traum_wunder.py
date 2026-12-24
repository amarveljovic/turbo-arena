"""Traumgipfel, Wunderbares: Traumbaum, Himmelswal, Ballon, Boote, Himmelslaternen, riesige Fans, Hindernisse, Waldwichte."""
import numpy as np

from kit import cone_roof, crown_blobs, crystal, fade, lantern, snow_on, sparkle, spot, star_part, window
from mesh import Part, block, prism, sculpt, sweep, turn
from shapes import ball, box, curve, cyl, egg, plate, ring, rod, star, star_points, union


def eyes(x, y, z, r, near=True, sleepy=False, look=(0, 0)):
    """Zwei glänzende Augen mit Lichtpunkt; schauen nach +z."""
    out = []
    for s in (-1, 1):
        out.append(turn([(0, -r), (r * .7, -r * .7), (r, 0), (r * .7, r * .7), (0, r)], ('#1a1636', .12, 0, 0), 12 if near else 6).scale(.86, 1.12, .5).move(s * x, y, z))
        if near:
            out += [turn([(0, -r * .3), (r * .3, 0), (0, r * .3)], ('#ffffff', .2, 0, .9), 7).move(s * x + r * .28, y + r * .42, z + r * .42), turn([(0, -r * .15), (r * .15, 0), (0, r * .15)], ('#bfe8ff', .2, 0, .7), 5).move(s * x - r * .25, y - r * .4, z + r * .42)]
    return out


# ---------- Traumbaum: 74 m hoch, die Spirale läuft um ihn herum (Stamm innerhalb r = 24 m) ----------
def traumbaum(near):
    trunk = rod((0, -6, 0), (1, 20, 1), 11.5, 8.2).blend(rod((1, 20, 1), (-1, 44, -1), 8.2, 5.6), 3).blend(egg(17, 5, 17).move(0, -5, 0), 7)
    for a, l in ((20, 21), (75, 18), (140, 22), (195, 19), (250, 21), (310, 20)):
        c, s = np.cos(np.radians(a)), np.sin(np.radians(a))
        trunk = trunk.blend(rod((c * 6, 3, s * 6), (c * l, -5.5, s * l), 3.1, 1.4), 3.4)
    top = []
    for a, r0, y0, y1, l in ((10, 5, 30, 43, 27), (95, 5, 33, 48, 24), (170, 5, 29, 41, 26), (245, 5, 34, 50, 25), (320, 5, 37, 47, 26), (50, 3, 42, 58, 14), (200, 3, 42, 60, 14)):
        c, s = np.cos(np.radians(a)), np.sin(np.radians(a))
        trunk = trunk.blend(curve([(c * r0 * .4, y0 - 4, s * r0 * .4), (c * l * .4, y0 + 3, s * l * .4), (c * l * .8, y1 - 2, s * l * .8), (c * l, y1, s * l)], [3.6, 2.7, 1.7, 1.2], 6), 2.4)
        top.append((c * l * .92, y1 + 4, s * l * .92, 10.5 if l > 20 else 9))
    trunk = trunk.rough(lambda p: .42 * np.sin(np.arctan2(p[:, 2], p[:, 0]) * 17 + p[:, 1] * .16 + np.sin(p[:, 1] * .3)), .5)
    out = [sculpt(trunk, 'rinde', 2600 if near else 420, 74 if near else 44, tint=fade(-6, 50, .72, 1.35))]
    cols = ['laubviolett', 'laubpink', 'laub', 'laubviolett', 'laubpink', 'laub', 'laubviolett']
    for k, (x, y, z, r) in enumerate(top):
        q = np.random.default_rng(k)
        blobs = [(x, y, z, r)] + [(x + q.normal() * r * .5, y - 1 + q.random() * r * .5, z + q.normal() * r * .5, r * (.5 + .22 * q.random())) for _ in range(4)]
        out.append(crown_blobs(blobs, cols[k], 460 if near else 90, 3.4, 26, .75, k, .1, 1.3, .55))
    out.append(crown_blobs([(0, 62, 0, 13), (6, 58, 5, 8), (-7, 57, -4, 8.5), (2, 70, -2, 8)], 'laubpink', 520 if near else 110, 4, 26, .8, 3, .1, 1.3, .6))
    # Leuchtfrüchte, Laternen, Türchen und Fenster im Stamm
    r = np.random.default_rng(5)
    for k in range(46 if near else 20):
        x, y, z, q = top[k % 7]
        a, e = r.random() * 6.28, r.random() * 1.6 - .9
        d = np.array([np.cos(a) * np.cos(e), np.sin(e), np.sin(a) * np.cos(e)]) * q * 1.06
        out.append((sparkle(1.25, 'sternlicht', .4) if k % 3 else turn([(0, -1.1), (.7, -.2), (.5, .6), (0, .9)], 'kristall', 6)).rot(0, np.degrees(np.arctan2(d[0], d[2])), 0).move(x + d[0], y + d[1], z + d[2]))
    for k, (a, y) in enumerate(((0, 2.), (130, 9), (215, 6), (60, 14), (300, 17), (170, 22), (30, 27), (250, 29), (95, 5))):
        R = 10.2 - y * .13 + (1.6 if y < 4 else 0)
        s, c = np.sin(np.radians(a)), np.cos(np.radians(a))
        w = [prism([(-1.5, -.3), (1.5, -.3), (1.5, 2.6)] + [(1.5 * np.cos(t), 2.6 + 1.5 * np.sin(t)) for t in (.5, 1.05, 1.57, 2.1, 2.65)] + [(-1.5, 2.6)], 1.8, 'holzhell', .1), prism([(-1.1, 0), (1.1, 0), (1.1, 2.5)] + [(1.1 * np.cos(t), 2.5 + 1.1 * np.sin(t)) for t in (.5, 1.05, 1.57, 2.1, 2.65)] + [(-1.1, 2.5)], 2.1, 'fenster', 0)]
        out += [p.rot(0, a, 0).move(s * R, y, c * R) for p in w]
        if near:
            out += [p.rot(0, a, 0).move(s * R, y + 4.6, c * R) for p in cone_roof(2.2, 2.2, 'dachrot' if k % 2 else 'dachviolett', True, None)] + [p.move(s * (R + 1.8), y + 4.4, c * (R + 1.8)) for p in lantern(1.4)]
    for k in range(18 if near else 8):   # Laternenschnüre in der Krone
        x, y, z, q = top[k % 7]
        a = k * 1.7
        px, pz, l = x + np.cos(a) * q * .6, z + np.sin(a) * q * .6, 5 + 3 * (k % 3)
        out += [sweep([(px, y - q * .6, pz), (px, y - q * .6 - l, pz)], .07, 'messing', 3)] + [p.move(px, y - q * .6 - l, pz) for p in lantern(2.6, ('laterne', 'kristallpink', 'kristall')[k % 3], near=False)]
    return out


# ---------- am Himmel und auf dem See ----------
def wal(near):
    """Himmelswal: schwimmt über dem Tal, trägt Laternen auf dem Rücken. Kopf nach +z, 26 m lang."""
    body = egg(4.6, 4.2, 9).move(0, 0, 2).blend(egg(3., 2.6, 8).move(0, .4, -6), 4).blend(egg(1.5, 1.2, 4).move(0, 1.6, -12.4), 2)
    fin = rod((3.6, -1.6, 4), (8.6, -3.4, 1.2), 1.1, .5).scale(1, 1, 1)
    p = sculpt(body.blend(fin.pair(), 1.1).carve(egg(3.9, .3, 3.4).move(0, -1.1, 9.2), .3), 'tiefblau', 1100 if near else 200, 52)
    belly = np.array([.93, .9, 1.])
    p = p.paint(lambda v, n, c: c * 2.1 * (1 - (s := np.clip((-v[:, 1] - .7 + .25 * np.sin(v[:, 0] * 3.2)) / .7, 0, 1)[:, None])) + belly * s * .92)
    out = [p] + [q.move(0, 0, 0) for q in []]
    for s in (-1, 1):
        out += [turn([(0, -.62), (.5, -.3), (.62, .1), (.4, .5), (0, .62)], ('#15142e', .1, 0, 0), 9 if near else 5).scale(.6, 1, 1).move(s * 4.25, .1, 6.6), turn([(0, -.2), (.2, 0), (0, .2)], ('#ffffff', .2, 0, 1), 6).move(s * 4.66, .42, 6.85)]
    r = np.random.default_rng(3)
    for k in range(26 if near else 12):   # Sternflecken
        a, z = r.random() * 2.4 + .4, r.random() * 17 - 8
        R = 4.35 * np.sqrt(max(.05, 1 - ((z - 1) / 10.5) ** 2))
        out.append(sparkle(.34 + .4 * r.random(), 'kristall' if k % 3 else 'sternlicht', .3).rot(-90, 0, 0).rot(0, 0, 90 - np.degrees(a)).move(np.cos(a) * R * 1.02, np.sin(a) * R * .97, z))
    # kleines Dorf auf dem Rücken
    out += [q.scale(.42).move(0, 3.6, 2.6) for q in [block((6, 5, 6), 'putzwarm', .1), *[w.move(0, 1.4, 3) for w in window(1.7, 2, near=near)]]] + [q.move(0, 5.6, 2.6) for q in cone_roof(2.1, 2.6, 'dachrot', near)]
    for z in (-2.6, 6.4):
        out += [sweep([(0, 3.2, z), (0, 6.2, z), (0, 6.6, z + .7)], .1, 'messing', 4)] + [q.move(0, 6.5, z + .75) for q in lantern(1.3, near=near)]
    return out


def walflosse(near):
    """Schwanzflosse des Wals, Ursprung am Gelenk."""
    f = curve([(0, 0, 0), (2.2, .5, -1.8), (4.8, 1., -2.6)], [1.05, .8, .25], 7).pair().scale(1, .5, 1)
    return [sculpt(f, 'tiefblau', 220 if near else 60, 30).paint(lambda v, n, c: c * 2.1)]


def ballon(near, a='pink', b='creme', c='violett'):
    """Heißluftballon mit glühendem Bauch; Ursprung am Korb."""
    seg = 16 if near else 8
    prof = [(1.1, 5.2), (2.6, 7.2), (4.6, 10.4), (5.2, 13.4), (4.4, 16.4), (2.4, 18.4), (0, 19)]
    p = turn(prof, a, seg * 1, tint=fade(5, 19, 1.15, .85))
    ang = (np.arctan2(p.v[:, 2], p.v[:, 0]) / (2 * np.pi) * 8) % 1
    seg_id = np.floor((np.arctan2(p.v[p.f].mean(1)[:, 2], p.v[p.f].mean(1)[:, 0]) / (2 * np.pi) * 8) % 3).astype(int)
    v, n, m = p.v[p.f].reshape(-1, 3), p.n[p.f].reshape(-1, 3), p.m[p.f].reshape(-1, 4)
    q = Part(v, n, np.arange(len(v)).reshape(-1, 3), a)
    import palette
    cols = np.array([palette.get(x)[0] for x in (a, b, c)])
    q.c = np.repeat(cols[seg_id], 3, 0) * fade(5, 19, 1.1, .85)(v)[:, None]
    q.m[:, 2] = np.clip((13 - v[:, 1]) / 9, 0, 1) * .34
    out = [q, turn([(4.75, 10.9), (5.02, 11.3), (4.95, 11.7)], 'gold', seg), turn([(.55, 4.7), (.7, 5.2), (0, 5.8)], 'glut', 8)]
    out += [turn([(.9, 0), (1.15, .3), (1.25, 1.5), (1.35, 1.7), (1.1, 1.7), (1.05, .4), (0, .3)], 'holz', 10 if near else 6)]
    for k in range(4):
        t = k * np.pi / 2 + .4
        out.append(sweep([(np.cos(t) * 1.2, 1.6, np.sin(t) * 1.2), (np.cos(t) * 1.15, 5.3, np.sin(t) * 1.15)], .04, 'messing', 3))
    return out + [star_part(1.5, 'sternlicht', .1).rot(0, k * 180, 0).move(0, 13.4, 5.2 if k == 0 else -5.2) for k in (0, 1)]


def boot(near):
    """Laternenboot auf dem See."""
    hull = sculpt(egg(1.5, 1.2, 4.2).move(0, .7, 0).meet(box((4, 1.5, 12), .1).move(0, .1, 0), .2).carve(egg(1.2, .9, 3.6).move(0, 1.1, 0), .15), 'dachrot', 260 if near else 60, 34, tint=fade(-.6, .8, .6, 1.1))
    sail = prism([(0, 0), (0, 5.6), (2.9, .5)], .06, 'creme', 0, sway=lambda v: np.clip(v[:, 0] / 3, 0, 1) * .3)
    return [hull, sweep([(0, 0, .3), (0, 7.2, .3)], .1, 'holzdunkel', 5), sail.rot(0, 90, 0).move(0, 1.3, .2), star_part(.5).move(0, 7.6, .3)] + [p.move(0, 3.2, z) for z in (3.2, -3.4) for p in lantern(1.2, near=near)] + [sweep([(0, .7, z), (0, 3.3, z)], .06, 'messing', 4) for z in (3.2, -3.4)]


def himmelslaterne(near):
    return [turn([(.55, 0), (.72, .5), (.66, 1.3), (.3, 1.7), (0, 1.75)], ('#ffb86a', .6, 0, .75), 8 if near else 5, tint=fade(0, 1.7, 1.25, .72)), turn([(.55, -.04), (.6, .02), (.55, .08)], 'messing', 8 if near else 5)]


# ---------- riesige Fans: Körper und Arm getrennt (der Arm dreht sich um seinen Ursprung an der Schulter) ----------
def riese(near, art='baer'):
    F = {'baer': ('#b98a5e', '#f3d9b0', 'dachrot'), 'eule': ('#6d5bd0', '#e9dcff', 'gelb'), 'katze': ('#3a4aa8', '#f6e9ff', 'pink'), 'frosch': ('#3fae86', '#e6ffd9', 'orange')}[art]
    fur, belly = (F[0], .85, 0, .03), (F[1], .85, 0, .04)
    s = egg(4.6, 5, 4).move(0, 4.6, 0).blend(egg(4, 3.5, 3.6).move(0, 11, 0), 1.6)
    feet = egg(1.7, 1.1, 2.3).move(2.5, .7, 1.8)
    s = s.blend(feet.pair(), .6)
    if art == 'baer':
        s = s.blend(ball(1.25).move(2.9, 14, -.2).pair(), .4)
    elif art == 'eule':
        s = s.blend(rod((1.9, 13.4, 0), (3.3, 15.8, .1), .9, .1).pair(), .5)
    elif art == 'katze':
        s = s.blend(rod((2, 13, 0), (3., 16.1, .2), 1.35, .12).pair(), .4)
    else:
        s = s.blend(ball(1.5).move(2, 14, .8).pair(), .5)
    p = sculpt(s, fur, 1200 if near else 220, 48, tint=fade(0, 15, .72, 1.1))
    cb = np.array([int(F[1][i:i + 2], 16) / 255 for i in (1, 3, 5)])
    p = p.paint(lambda v, n, c: c * (1 - (t := (np.clip((v[:, 2] - 1.2) / 1.2, 0, 1) * np.clip(1.15 - ((v[:, 0] / 3.2) ** 2 + ((v[:, 1] - 4.6) / 3.9) ** 2), 0, .25) * 4)[:, None])) + cb * t)
    out = [p]
    z = 3.35
    if art == 'frosch':
        out += eyes(2, 14.3, 2., .95, near) + [sculpt(curve([(-2.2, 10.4, 3.1), (0, 9.6, 3.75), (2.2, 10.4, 3.1)], .16, 8), 'schwarz', 60, 24)]
    elif art == 'eule':
        out += [turn([(0, -.05), (1.55, 0), (1.5, .22), (0, .3)], (F[1], .7, 0, .06), 16 if near else 8).rot(78, 0, 0).move(x * 1.45, 11.7, 2.95) for x in (-1, 1)]
        out += eyes(1.45, 11.7, 3.35, .8, near) + [turn([(0, -.9), (.5, .1), (0, .5)], 'orange', 6).rot(-20, 0, 0).move(0, 10.5, 3.7)]
    else:
        snout = egg(1.5, 1.1, 1.1).move(0, 10.1, 3.2)
        out += [sculpt(snout, belly, 140 if near else 40, 20), turn([(0, -.32), (.45, .05), (0, .32)], 'schwarz' if art == 'baer' else 'pink', 8).move(0, 10.75, 4.2)] + eyes(1.45, 11.9, z, .62, near)
        out += [turn([(0, -.05), (.62, 0), (0, .12)], ('#ff9aa8', .8, 0, .06), 9).rot(74, 0, 0).move(x * 2.45, 10.7, 2.75) for x in (-1, 1)]
    # Fanschal mit Streifen
    k = 14 if near else 8
    for i in range(k):
        a0, a1 = 2 * np.pi * i / k, 2 * np.pi * (i + 1) / k
        out.append(sweep([(np.cos(a) * 3.55, 8.35 - .3 * np.sin(a), np.sin(a) * 3.25) for a in np.linspace(a0, a1 + .02, 3)], .72, F[2] if i % 2 else 'creme', 6 if near else 4))
    out += [block((1.5, 3.6, .5), F[2], .1).rot(-8, 0, 6).move(1.5, 4.8, 4.2), block((1.6, .7, .56), 'creme', .05).rot(-8, 0, 6).move(1.45, 5.6, 4.1)]
    return out


def riesenarm(near, art='baer', prop='finger'):
    """Rechter Arm (x > 0) mit Fanartikel, zeigt im Ruhezustand nach oben außen."""
    fur = ({'baer': '#b98a5e', 'eule': '#6d5bd0', 'katze': '#3a4aa8', 'frosch': '#3fae86'}[art], .85, 0, .03)
    out = [sculpt(curve([(0, 0, 0), (2.2, 1.6, .4), (3.4, 4.6, .7)], [1.35, 1.2, 1.25], 7).blend(ball(1.45).move(3.5, 5.2, .7), .5), fur, 260 if near else 60, 30, tint=fade(0, 6, .85, 1.1))]
    if prop == 'finger':   # Schaumstofffinger
        f = box((3.4, 3.4, 1.3), .5).move(3.6, 7.4, .8).blend(box((1.15, 3.6, 1.2), .5).move(4.5, 10.3, .8), .3).blend(box((1.5, 1., 1.2), .45).move(1.7, 7.4, .8), .3)
        out += [sculpt(f, 'rot', 220 if near else 60, 30), sparkle(1.1, 'sternlicht', .2).move(3.5, 7.4, 1.5)]
    elif prop == 'fahne':
        out += [sweep([(3.6, 3.4, .8), (4.2, 14, .8)], .2, 'messing', 5), prism([(0, 0), (6.4, -.3), (6.4, -4.2), (0, -4)], .12, 'violett', 0, sway=lambda v: np.clip(v[:, 0] / 6, 0, 1)).move(4.2, 13.6, .8), star_part(1.25, 'sternlicht', .2).move(7.3, 11.5, .85)]
    elif prop == 'laterne':
        out += [p.move(3.6, 5., 1.2) for p in lantern(3.2, near=near)]
    else:
        out += [star_part(2., 'sternlicht', .25).move(3.7, 8.4, .8), sweep([(3.6, 4.4, .8), (3.7, 7., .8)], .22, 'messing', 5)]
    return out


# ---------- Hindernisse ----------
def pendel(near):
    """Schwingende Riesenlaterne (Ursprung = Aufhängung, 12,6 m Arm)."""
    out = [sweep([(0, 0, 0), (0, -10.2, 0)], .17, 'messing', 6)]
    for k in range(5):
        out.append(turn([(.17, -.16), (.36, 0), (.17, .16)], 'gold', 8).move(0, -1.6 - k * 1.9, 0))
    return out + [p.scale(4.1).move(0, -9.6, 0) for p in lantern(1., near=True)] + [sparkle(1.1, 'gold', .3).move(0, -10.3, 1.45), sparkle(1.1, 'gold', .3).move(0, -10.3, -1.45)]


def galgen(near):
    """Tor, an dem die Pendellaterne hängt (Querbalken auf 15,4 m)."""
    out = []
    for s in (-1, 1):
        out += [block((2.6, 1.5, 2.6), 'stein', .15).move(s * 18.2, -1, 0), turn([(1., .4), (.8, 1.2), (.7, 14.6), (1., 15.2), (1., 16.2), (0, 16.4)], 'steinhell', 10 if near else 6, tint=fade(0, 16, .7, 1.1)).move(s * 18.2, 0, 0)]
        out += [p.move(s * 18.2, 16.3, 0) for p in cone_roof(1.25, 3.4, 'dachviolett', near)] + [sweep([(s * 17.6, 10.4, 0), (s * 12.6, 15.1, 0)], .28, 'holzdunkel', 5)]
    out += [block((36.4, .95, .95), 'holz', .1).move(0, 15, 0), block((36.6, .2, 1.1), 'gold', .04).move(0, 15.95, 0), turn([(.0, -.8), (.75, -.5), (.75, .5), (0, .8)], 'gold', 12).rot(90, 0, 0).move(0, 15.4, 0)]
    return out


def schneekugel(near):
    s = ball(1.).rough(lambda p: .05 * np.sin(p[:, 0] * 7) * np.sin(p[:, 1] * 6 + 1) * np.sin(p[:, 2] * 7), .06)
    out = [sculpt(s, 'schnee', 420, 30, tint=fade(-1, 1, .92, 1.02))]
    for a, e, k in ((0, 0, 0), (90, 20, 1), (180, -10, 0), (270, 15, 1), (40, 65, 0), (200, -62, 1)):
        out.append(sparkle(.44, 'kristall' if k else 'flieder', .16).move(0, 0, .985).rot(-e, a, 0))
    return out


def sternschnuppe(near):
    out = [star_part(1.25, 'sternlicht', .55, .9)]
    return out + [prism([(-.55, 0), (.55, 0), (.0, 7.5)], .1, ('#ffd27a', .3, 0, .8), 0).rot(0, a, 0).move(0, .5, 0) for a in (0, 60, 120)]


def pilzfeder(near):
    """Trampolinpilz am Fahrbahnrand."""
    out = [turn([(1.1, -.1), (.8, .1), (.75, .3)], 'pilzstiel', 14), turn([(.7, .2), (2.1, .26), (2.25, .42), (2., .66), (1.1, .8), (0, .84)], 'pilzrot', 18, tint=fade(.2, .85, .8, 1.15)), turn([(2.12, .3), (2.3, .42), (2.12, .5)], 'laterne', 18)]
    for a, q, r in ((0, 0, .5), (.4, 1.25, .28), (1.7, 1.3, .32), (2.9, 1.2, .26), (4.1, 1.32, .33), (5.3, 1.2, .27)):
        out.append(turn([(r, 0), (r * .8, .06), (0, .08)], 'sternlicht', 10).move(np.cos(a) * q, .84 - .1 * q * q * .75, np.sin(a) * q))
    return out


def wicht(near):
    """Waldwicht mit Pilzhut, trägt eine Laterne über die Straße."""
    out = [sculpt(egg(.62, .72, .56).move(0, .82, 0).blend(rod((.5, .95, .2), (.78, 1.15, .55), .14, .12), .12).blend(rod((-.5, .9, .1), (-.7, .55, .3), .14, .12), .12) | egg(.24, .16, .34).move(.26, .12, .08).pair(), 'moos', 420, 34, tint=fade(0, 1.5, .8, 1.2))]
    out += [turn([(.2, 1.42), (1.0, 1.36), (1.06, 1.5), (.86, 1.86), (.42, 2.1), (0, 2.16)], 'pilzrot', 14, tint=fade(1.4, 2.2, .8, 1.15)), turn([(.0, 1.38), (.96, 1.4)][::-1], 'creme', 14)]
    out += [turn([(.17, -.02), (.12, .05), (0, .07)], 'creme', 7).rot(0, 0, -t).move(np.sin(np.radians(t)) * .85 * np.cos(a), 1.62 + .5 * np.cos(np.radians(t)), np.sin(a) * .7) for a, t in ((0, 5), (.8, 48), (2.6, 46), (4.4, 50))]
    out += eyes(.2, 1.05, .5, .1) + [turn([(0, -.08), (.1, 0), (0, .08)], ('#ff9aa8', .8, 0, 0), 6).move(x, .9, .5) for x in (-.33, .33)]
    return out + [p.scale(.62).move(.82, 1.32, .72) for p in lantern()] + [sweep([(.8, .5, .6), (.8, 1.4, .62)], .04, 'holzdunkel', 4)]


MODELS = {
    'traumbaum': dict(f=traumbaum), 'wal': dict(f=wal), 'walflosse': dict(f=walflosse), 'ballon': dict(f=ballon), 'ballon2': dict(f=ballon, a='tuerkis', b='gelb', c='nacht'), 'boot': dict(f=boot), 'himmelslaterne': dict(f=himmelslaterne),
    'riese_baer': dict(f=riese), 'riese_eule': dict(f=riese, art='eule'), 'riese_katze': dict(f=riese, art='katze'), 'riese_frosch': dict(f=riese, art='frosch'),
    'arm_baer': dict(f=riesenarm), 'arm_eule': dict(f=riesenarm, art='eule', prop='fahne'), 'arm_katze': dict(f=riesenarm, art='katze', prop='laterne'), 'arm_frosch': dict(f=riesenarm, art='frosch', prop='stern'),
    'pendel': dict(f=pendel), 'galgen': dict(f=galgen), 'schneekugel': dict(f=schneekugel), 'sternschnuppe': dict(f=sternschnuppe), 'pilzfeder': dict(f=pilzfeder), 'wicht': dict(f=wicht),
}
NO_FAR = {'pendel', 'schneekugel', 'sternschnuppe', 'pilzfeder', 'wicht'}
NO_SHADE = {'walflosse', 'sternschnuppe', 'himmelslaterne', 'schneekugel'}
