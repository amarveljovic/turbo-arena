"""Fahrzeuge und Räder im Sternenwerk-Stil. Jedes Fahrzeug passt zu jedem Rad: Fahrzeuge haben nur Achsen, Räder sind eigene Modelle.

    python3 tools/forge/fahrzeuge.py [Name ...]   -> assets/models/fahrzeuge/<name>.glb und assets/models/fahrzeuge/raeder.glb ("raeder")

Fahrzeug: Ursprung am Boden in der Mitte, z nach vorn, Einheit Meter. Netze: "karosse" (nah), "karosse~" (fern), "lenker" (dreht sich).
MOUNT (steht als extras in der Datei): sitz = Hüfte des Fahrers, lenk = Lenkrad (art rad: c, R, neig) oder Lenker (art stange: c, R = halbe Griffbreite),
fuss = Fußraste links, achsen = [x, Radius, z, Breite, vorn], auspuff = Flammenpunkte, breit = halbe Trefferbreite.
Rad: Ursprung in der Mitte, Achse x, Radius 1, Breite 1; das Spiel zieht es auf Radius und Breite der Achse.
"""
import os
import sys
import time

import numpy as np

import glb
from figure import emblem, overlay, surface
from kit import crystal, fade, lantern, sparkle
from mesh import Part, block, merge, occlude, prism, sculpt, sweep, turn
from shapes import ball, box, curve, cyl, egg, lathe, plate, ring, rod, star_points, union

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'models', 'fahrzeuge')
LEDER = ('#2a2440', .6, 0, 0)


def lamp(x, y, z, r, near, light='laterne', rim='messing', yaw=0, pitch=0):
    """Scheinwerfer mit Messingrand, schaut nach vorn."""
    s = 16 if near else 8
    p = [turn([(r * .5, -.09), (r, -.02), (r * 1.12, .0), (r * 1.1, .022), (r * .92, .026)], rim, s), turn([(r * .95, .008), (r * .6, .028), (0, .036)], light, s)]
    return [q.rot(90 - pitch, 0, 0).rot(0, yaw, 0).move(x, y, z) for q in p]


def pipe(points, r, near, mat='messing', glow='glut'):
    """Auspuffrohr mit glühendem Ende (letzter Punkt)."""
    p = np.array(points, float)
    d = p[-1] - p[-2]
    d /= np.linalg.norm(d)
    from figure import _aim
    end = turn([(r * .7, -.05), (r * 1.3, -.03), (r * 1.36, .03), (r * 1.05, .036), (r * .98, -.01)], mat, 12 if near else 6)
    hot = turn([(r * .98, -.008), (0, .004)], glow, 12 if near else 6)
    return [sweep(points, r, mat, 8 if near else 5)] + [_aim(q, d).move(*p[-1]) for q in (end, hot)]


def seat(y, z, w, h, near, mat=LEDER, trim='messing', back=True):
    """Sitz: Polster und Lehne, Hüfte des Fahrers bei (y, z)."""
    s = box((w, .1, w * .95), .045).move(0, y - .13, z + .04)
    out = [sculpt(s, mat, 160 if near else 40, 22 if near else 12)]
    if back:
        b = box((w * 1.02, h, .1), .048).rot(-12, 0, 0).move(0, y + h * .42 - .1, z - .19)
        out.append(sculpt(b, mat, 200 if near else 50, 24 if near else 12))
        if near:
            out.append(overlay(b, box((1, h - .1, 1), .05).move(0, y + h * .42 - .1, z + .3) - box((w * .72, h - .2, 1), .05).move(0, y + h * .42 - .1, z + .3), trim, .006, .008, 200, 40))
    return out


def wheel_steer(R, near, rim='schwarz', hub='messing'):
    """Lenkrad in der xy-Ebene um den Ursprung, Vorderseite zeigt nach +z des Rades (zum Fahrer)."""
    out = [turn_ring(R, .021, rim, 26 if near else 12, 7 if near else 4)]
    for a in (90, 210, 330):
        c, s = np.cos(np.radians(a)), np.sin(np.radians(a))
        out.append(sweep([(c * .03, s * .03, 0), (c * R, s * R, 0)], .012, hub, 5 if near else 3))
    out.append(turn([(.045, -.012), (.05, .008), (.03, .02), (0, .024)], hub, 14 if near else 7).rot(90, 0, 0))
    if near:
        out.append(sparkle(.034, 'kristall', .5).move(0, 0, .024))
    return out


def turn_ring(R, r, mat, seg, sides):
    """Torus in der xy-Ebene."""
    a = np.linspace(0, 2 * np.pi, seg + 1)
    q = np.linspace(0, 2 * np.pi, sides + 1)
    v, n = [], []
    for g in a:
        for b in q:
            d = np.array([np.cos(g) * np.cos(b), np.sin(g) * np.cos(b), np.sin(b)])
            v.append(np.array([np.cos(g), np.sin(g), 0]) * R + d * r)
            n.append(d)
    f = []
    for i in range(seg):
        for j in range(sides):
            k = i * (sides + 1) + j
            f += [(k, k + sides + 1, k + 1), (k + 1, k + sides + 1, k + sides + 2)]
    return Part(v, n, np.array(f), mat)


def bar_steer(w, near, grip='schwarz', metal='messing', rise=.05, drop=.0):
    """Lenkerstange quer, Ursprung in der Mitte (Drehachse)."""
    out = [sweep([(-w, drop, -.02), (-w * .55, rise, .0), (0, rise * .6, .02), (w * .55, rise, .0), (w, drop, -.02)], .016, metal, 7 if near else 4)]
    for s in (1, -1):
        out.append(turn([(.022, -.055), (.027, -.045), (.027, .045), (.022, .055)], grip, 9 if near else 5).rot(0, 0, 90).move(s * (w + .01), drop, -.02))
        if near:
            out += [turn([(.03, 0), (.034, .008), (.026, .016), (0, .018)], 'kristall', 8).rot(0, 0, -s * 90).move(s * (w + .064), drop, -.02), sweep([(s * w * .82, drop + .02, .0), (s * w * 1.02, drop + .012, .06)], .008, metal, 4)]
    return out


def bolts(points, r=.012, mat='messing'):
    return [turn([(r, 0), (r * .8, r * .7), (0, r * .9)], mat, 6).move(*p) for p in points]


def fender(x, y, z, r, w, a0, a1, mat, near, thick=.03):
    """Kotflügel: Bogen über dem Rad (Winkel in Grad, 0 = hinten, 90 = oben, 180 = vorn)."""
    n = 10 if near else 5
    a = np.radians(np.linspace(a0, a1, n))
    prof = [(-w / 2, 0), (-w / 2 + .03, thick), (0, thick * 1.5), (w / 2 - .03, thick), (w / 2, 0), (w / 2 - .02, -.012), (-w / 2 + .02, -.012)]
    v, f = [], []
    for g in a:
        c, s = np.cos(g), np.sin(g)
        for px, pr in prof:
            v.append((x + px, y + s * (r + pr), z - c * (r + pr)))
    k = len(prof)
    for i in range(n - 1):
        for j in range(k):
            q = (j + 1) % k
            f += [(i * k + j, i * k + q, (i + 1) * k + j), (i * k + q, (i + 1) * k + q, (i + 1) * k + j)]
    f += [(0, j + 1, j) for j in range(1, k - 1)] + [((n - 1) * k, (n - 1) * k + j, (n - 1) * k + j + 1) for j in range(1, k - 1)]
    v, f = np.array(v), np.array(f)
    # Außenseite: weg von der Mittellinie des Blechs
    mid = v[f].mean(1)
    g = np.arctan2(mid[:, 1] - y, -(mid[:, 2] - z))
    core = np.stack([np.full(len(f), x), y + np.sin(g) * (r + thick * .5), z - np.cos(g) * (r + thick * .5)], 1)
    fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    wrong = np.einsum('ij,ij->i', fn, mid - core) < 0
    f[wrong] = f[wrong][:, ::-1]
    fn[wrong] *= -1
    nn = np.zeros_like(v)
    for q in range(3):
        np.add.at(nn, f[:, q], fn)
    nn /= np.maximum(np.linalg.norm(nn, axis=1), 1e-9)[:, None]
    return [Part(v, nn, f, mat)]


# ---------- Karts ----------
def fuchs(near):
    """Wüstenfuchs: Rallye-Buggy mit Überrollbügel, Lampenreihe und Fuchsschweif-Heck."""
    M = dict(sitz=[0, .5, -.2], lenk=dict(art='rad', c=[0, .77, .17], R=.15, neig=30), fuss=[.12, .3, .32], achsen=[[.6, .32, .66, .27, 1], [.62, .34, -.68, .32, 0]], auspuff=[[.17, .42, -1.12], [-.17, .42, -1.12]], breit=.76)
    blue, orange, cream = ('#2f5fd0', .3, .05, 0), ('#ff8a2b', .3, 0, 0), ('#fff0d8', .4, 0, 0)
    hull = box((.72, .34, 1.7), .14).move(0, .4, -.02).blend(box((.62, .22, .7), .1).move(0, .44, .78), .12).carve(box((.5, .5, .78), .12).move(0, .72, -.1), .05)
    nose = egg(.33, .15, .36).move(0, .5, .86)
    hull = hull.blend(nose, .1)
    out = [sculpt(hull, blue, 1700 if near else 330, 60 if near else 28, tint=fade(.2, .7, .82, 1.1))]
    out += [overlay(hull, box((.16, 2, 3), .02).move(0, .7, .75), orange, .008, .01, 260 if near else 60, 48 if near else 22)]
    side = egg(.17, .13, .48).move(.42, .36, -.05)
    out += [sculpt(side.pair(), orange, 420 if near else 100, 44 if near else 22)]
    # Stoßfänger, Bügel, Lampen
    out += [sweep([(-.42, .3, .98), (-.36, .3, 1.12), (.36, .3, 1.12), (.42, .3, .98)], .034, 'messing', 8 if near else 5), sweep([(-.3, .42, 1.06), (.3, .42, 1.06)], .022, 'messing', 7 if near else 4)]
    out += [sweep([(s * .3, .5, -.42), (s * .28, 1.02, -.56), (s * .2, 1.12, -.6), (0, 1.14, -.61)], .03, 'messing', 8 if near else 5) for s in (1, -1)] + [sweep([(s * .27, .98, -.55), (s * .3, .58, -.98)], .024, 'messing', 7 if near else 4) for s in (1, -1)]
    for x in ((-.24, -.08, .08, .24) if near else (-.2, .2)):
        out += lamp(x, .5 + .03 * (abs(x) < .1), 1.17 + .02 * (abs(x) < .1), .062, near)
    out += [p.move(0, 1.135, -.6) for p in lantern(.2, near=near)]
    out += seat(.5, -.2, .36, .5, near)
    for s in (1, -1):
        out += pipe([(s * .2, .36, -.6), (s * .2, .4, -.9), (s * .17, .42, -1.08)], .045, near)
        out += fender(s * .6, .32, .66, .37, .25, 40, 165, orange, near) + fender(s * .62, .34, -.68, .4, .3, 20, 150, orange, near)
        out += [sweep([(s * .3, .32, .66), (s * .52, .32, .66)], .035, 'eisen', 6), sweep([(s * .3, .34, -.68), (s * .52, .34, -.68)], .04, 'eisen', 6)]
    if near:
        out += [emblem(hull, 0, .52, .075, 'abzeichen', 1.6), block((.3, .14, .16), 'eisen', .02).move(0, .5, -.86)] + [turn([(.04, 0), (.045, .05), (.02, .07)], 'messing', 8).move(x, .62, -.86) for x in (-.08, .08)]
        out += [p.move(s * .59, .4, -.05) for s in (1, -1) for p in [prism(star_points(4, .075, .028), .03, 'abzeichen', .006).rot(0, s * 90, 0)]] + bolts([(s * .3, .5, z) for s in (1, -1) for z in (.35, .55)])
    return M, out, wheel_steer(.15, near)


def untertasse(near):
    """Untertasse: Scheibe mit Lichterkranz, Kuppelscheibe vorn, Schubdüse hinten."""
    M = dict(sitz=[0, .52, -.16], lenk=dict(art='rad', c=[0, .78, .2], R=.145, neig=32), fuss=[.12, .32, .34], achsen=[[.62, .31, .6, .28, 1], [.62, .31, -.62, .28, 0]], auspuff=[[0, .46, -1.1]], breit=.78)
    white, lime = ('#f4f1ff', .25, 0, 0), ('#8be04e', .35, 0, 0)
    disc = lathe([(0, .16), (.42, .18), (.74, .32), (.8, .42), (.72, .5), (.46, .62), (0, .66)], .03).scale(.86, 1, 1.22)
    disc = disc.carve(egg(.34, .36, .42).move(0, .72, -.08), .06)
    out = [sculpt(disc, white, 1600 if near else 320, 60 if near else 28, tint=fade(.1, .66, .78, 1.05)), overlay(disc, box((3, .075, 3), .01).move(0, .42, 0), lime, .012, .01, 700 if near else 150, 64 if near else 28)]
    k = 18 if near else 10
    for i in range(k):
        a = 2 * np.pi * i / k
        out.append(turn([(.034, 0), (.03, .018), (0, .026)], ('kristall', 'kristallpink', 'laterne')[i % 3], 7 if near else 4).rot(90, 0, 0).rot(0, np.degrees(a), 0).move(np.sin(a) * .705, .42, np.cos(a) * 1.005))
    glass = egg(.35, .29, .39).move(0, .56, .32).meet(box((2, .4, 1), .02).move(0, .84, .86), .02)
    out += [sculpt(glass, 'glas', 340 if near else 80, 38 if near else 20)]
    rim = egg(.36, .3, .4).move(0, .56, .32)
    out += [overlay(rim, box((2, .035, .9), .005).move(0, .645, .83), 'messing', .02, .01, 200 if near else 60, 40 if near else 20)]
    out += [q.rot(90, 0, 0).move(0, .46, -.98) for q in (turn([(.2, .12), (.22, .02), (.17, -.1), (.13, -.12), (.11, 0)], 'messing', 18 if near else 9), turn([(.12, -.03), (0, -.05)][::-1], 'kristall', 14 if near else 7))]
    out += [sculpt(egg(.17, .16, .3).move(0, .48, -.78), lime, 220 if near else 60, 26 if near else 14)]
    for s in (1, -1):
        out += [sculpt(egg(.05, .2, .22).rot(-24, 0, -s * 24).move(s * .42, .66, -.84), lime, 130 if near else 40, 24 if near else 14), sculpt(ball(.05).move(s * .5, .86, -.94), 'kristall', 60 if near else 20, 12)]
    out += seat(.52, -.16, .35, .42, near, ('#4a3f8c', .6, 0, 0)) + lamp(.26, .44, .98, .055, near, 'kristall', yaw=16) + lamp(-.26, .44, .98, .055, near, 'kristall', yaw=-16)
    if near:
        out += [emblem(disc, 0, .46, .07, 'abzeichen', 1.6)]
    return M, out, wheel_steer(.145, near, ('#3a3e52', .5, 0, 0))


def magma(near):
    """Magmabrecher: schwerer Hot Rod aus Fels und Eisen, glühender Motorblock vorn."""
    M = dict(sitz=[0, .54, -.36], lenk=dict(art='rad', c=[0, .82, .03], R=.165, neig=28), fuss=[.13, .34, .18], achsen=[[.62, .31, .74, .28, 1], [.66, .38, -.66, .42, 0]], auspuff=[[.4, .62, -.98], [-.4, .62, -.98]], breit=.82)
    iron, rock, red = ('#4a4f74', .5, .35, 0), ('#5a5f8c', .85, 0, 0), ('#c8402e', .32, 0, 0)
    chip = lambda p: .008 * (np.abs(np.sin(p[:, 0] * 14 + 1) + np.sin(p[:, 1] * 15) + np.sin(p[:, 2] * 12 + .5)) - 1)
    tub = box((.78, .4, 1.1), .12).move(0, .46, -.42).blend(box((.5, .26, 1.0), .08).move(0, .4, .5), .1).carve(box((.54, .5, .7), .1).move(0, .8, -.28), .05)
    out = [sculpt(tub, red, 1500 if near else 300, 58 if near else 28, tint=fade(.2, .7, .78, 1.1)), overlay(tub, box((3, .09, 3), .01).move(0, .3, 0), rock, .02, .01, 420 if near else 100, 56 if near else 26)]
    fl = []
    for s in (1, -1):   # Flammen auf der Seite
        fl.append(prism([(-.5, 0), (.16, -.01), (.5, .05), (.2, .06), (.36, .13), (.02, .1), (.1, .19), (-.22, .12), (-.2, .2), (-.5, .12)], .02, 'laterne', .004).rot(0, 90, 0).move(s * .395, .42, -.42))
    out += fl if near else []
    motor = box((.36, .26, .44), .04).move(0, .62, .5)
    out += [sculpt(motor.rough(chip, .01), rock, 420 if near else 90, 34 if near else 18), sculpt(box((.26, .06, .36), .02).move(0, .765, .5), 'glut', 80 if near else 24, 16)]
    for z in ((.36, .5, .64) if near else (.5,)):
        for s in (1, -1):
            out += [sweep([(s * .17, .62, z), (s * .3, .6, z), (s * .36, .5, z - .05), (s * .37, .42, z - .14)], .032, 'messing', 7 if near else 4)]
        out += [turn([(.05, 0), (.055, .06), (.075, .1), (.06, .105), (.04, .05)], 'messing', 12 if near else 6).move(0, .79, z)]
    out += [sculpt(box((.46, .34, .08), .035).move(0, .5, 1.02), 'messing', 170 if near else 40, 26 if near else 14)] + [block((.028, .26, .04), 'eisen', .006).move(x, .37, 1.07) for x in ((-.14, -.07, 0, .07, .14) if near else (-.1, 0, .1))]
    out += lamp(.32, .5, .98, .08, near) + lamp(-.32, .5, .98, .08, near)
    for s in (1, -1):
        out += pipe([(s * .42, .36, .2), (s * .47, .38, -.2), (s * .46, .5, -.7), (s * .4, .62, -.95)], .05, near)
        out += fender(s * .66, .38, -.66, .44, .4, 25, 155, red, near, .04) + [sweep([(s * .2, .31, .74), (s * .54, .31, .74)], .034, 'eisen', 6), sweep([(s * .3, .38, -.66), (s * .5, .38, -.66)], .05, 'eisen', 6)]
        out += [crystal(.2, .05, 'glut', (-22, -s * 16), 3 + s).move(s * .26, .6, -.9), crystal(.14, .04, 'glut', (-30, -s * 30), 6 + s).move(s * .34, .58, -.88)]
    out += seat(.54, -.36, .42, .5, near)
    if near:
        out += [prism(star_points(4, .09, .034), .04, 'abzeichen', .008).move(0, .53, 1.09)] + bolts([(s * .3, .665, z) for s in (1, -1) for z in (-.02, -.2, -.6)], .016)
    return M, out, wheel_steer(.165, near)


def tauchboot(near):
    """Tauchglocke: U-Boot-Kart mit Bullaugen, Periskop und Schraube."""
    M = dict(sitz=[0, .53, -.14], lenk=dict(art='rad', c=[0, .79, .22], R=.15, neig=32), fuss=[.12, .33, .36], achsen=[[.58, .3, .62, .27, 1], [.6, .32, -.62, .3, 0]], auspuff=[[.2, .32, -1.02], [-.2, .32, -1.02]], breit=.75)
    orange, teal, cream = ('#ff8a2b', .3, 0, 0), ('#17a99c', .3, 0, 0), ('#fff0d8', .4, 0, 0)
    hull = egg(.44, .33, 1.08).move(0, .47, -.0).blend(box((.5, .2, 1.2), .08).move(0, .32, 0), .08).carve(egg(.31, .34, .4).move(0, .78, -.05), .06)
    out = [sculpt(hull, teal, 1600 if near else 320, 60 if near else 28, tint=fade(.15, .8, .8, 1.1)), overlay(hull, box((3, .2, 3), .01).move(0, .27, 0), orange, .01, .012, 420 if near else 100, 56 if near else 26)]
    out += [overlay(hull, box((3, 3, .05), .008).move(0, .5, z), 'messing', .014, .008, 260 if near else 60, 44 if near else 20) for z in ((.62, -.62) if near else ())]
    for s in (1, -1):
        for z, r in ((.42, .085), (.0, .075), (-.4, .085)) if near else ((.42, .085), (-.4, .085)):
            x = .44 * np.sqrt(max(0, 1 - (z / 1.08) ** 2)) - .02
            out += [p.rot(0, 0, -s * 90).move(s * x, .47, z) for p in (turn([(r * .8, -.02), (r * 1.2, 0), (r * 1.2, .025), (r * .85, .032)], 'messing', 14 if near else 7), turn([(r * .86, .014), (0, .03)], 'fenster', 12 if near else 6))]
        out += [sculpt(egg(.035, .13, .2).rot(0, 0, -s * 66).move(s * .44, .4, -.74), orange, 90 if near else 30, 20 if near else 12)]
        out += pipe([(s * .24, .3, -.6), (s * .22, .31, -.98)], .04, near)
        out += fender(s * .58, .3, .62, .35, .25, 40, 160, orange, near) + fender(s * .6, .32, -.62, .37, .28, 25, 150, orange, near) + [sweep([(s * .24, .3, zz), (s * .5, .3, zz)], .036, 'eisen', 6) for zz in (.62, -.62)]
    # Bugfenster, Periskop, Schraube
    out += lamp(0, .5, 1.05, .13, near, 'laterne')
    out += [sweep([(.2, .7, .42), (.2, 1.0, .42), (.2, 1.05, .46), (.2, 1.055, .53)], .034, 'messing', 8 if near else 5)] + lamp(.2, 1.055, .56, .045, near, 'kristall')
    for a in range(0, 360, 90):
        out.append(sculpt(egg(.06, .15, .02).rot(0, 24, 0).move(0, .14, 0).rot(0, 0, a).move(0, .5, -1.12), 'messing', 70 if near else 24, 16 if near else 10))
    out += [turn([(.05, 0), (.06, .05), (.03, .1), (0, .11)], 'messing', 12 if near else 6).rot(-90, 0, 0).move(0, .5, -1.07), sculpt(ring(.21, .022, .05).rot(90, 0, 0).move(0, .5, -1.12), orange, 240 if near else 60, 30 if near else 16)]
    out += seat(.53, -.14, .34, .42, near)
    if near:
        out += [emblem(hull, 0, .68, .07, 'abzeichen', 1.6)] + bolts([(s * .2, .19 + .0, z) for s in (1, -1) for z in (.3, -.3)])
    return M, out, wheel_steer(.15, near, ('#7a4a3a', .5, 0, 0))


# ---------- Zweiräder ----------
def bike(seat_y=.74, seat_z=-.22, grip=.27, r=.36, rw=.24, base=.8, bar_y=.98, bar_z=.24):
    return dict(sitz=[0, seat_y, seat_z], lenk=dict(art='stange', c=[0, bar_y, bar_z], R=grip), fuss=[.2, seat_y - .33, seat_z + .16], achsen=[[0, r, base, rw, 1], [0, r, -base, rw * 1.18, 0]], breit=.58)


def fork(M, near, mat='messing', top=(.9, .32)):
    """Vorderradgabel."""
    _, r, z, w, _ = M['achsen'][0]
    return [sweep([(s * (w / 2 + .05), r, z), (s * (w / 2 + .05), r + .28, z - .1), (s * .07, top[0], top[1])], [.03, .032, .028], mat, 7 if near else 4) for s in (1, -1)] + [sweep([(-w / 2 - .07, r, z), (w / 2 + .07, r, z)], .03, 'eisen', 7 if near else 4)]


def swingarm(M, near, mat='eisen', front=(.44, -.16)):
    _, r, z, w, _ = M['achsen'][1]
    return [sweep([(s * (w / 2 + .06), r, z), (s * (w / 2 + .05), r + .05, z + .3), (s * .1, front[0], front[1])], [.036, .036, .04], mat, 6 if near else 4) for s in (1, -1)] + [sweep([(-w / 2 - .08, r, z), (w / 2 + .08, r, z)], .032, 'messing', 7 if near else 4)]


def pegs(M, near):
    x, y, z = M['fuss']
    return [sweep([(-x - .06, y - .1, z), (x + .06, y - .1, z)], .024, 'messing', 7 if near else 4)]


def falter(near):
    """Mondfalter: Mondsichel-Verkleidung und Flügelflanken."""
    M = bike()
    M['auspuff'] = [[.17, .5, -.98], [-.17, .5, -.98]]
    violet, light = ('#6a4bd0', .3, .05, 0), ('#c9a4ff', .35, 0, .03)
    body = curve([(0, .74, .5), (0, .7, .2), (0, .6, -.1), (0, .64, -.45), (0, .8, -.82)], [.12, .19, .17, .15, .05], 14).blend(egg(.15, .17, .3).move(0, .48, .02), .1)
    out = [sculpt(body, violet, 1100 if near else 240, 50 if near else 24, tint=fade(.3, .9, .8, 1.12))]
    # Mondsichel am Bug
    m = cyl(.27, .13, .05).rot(90, 0, 90).move(0, .78, .56) - cyl(.225, .4, .02).rot(90, 0, 90).move(0, .86, .47)
    out += [sculpt(m, 'sternlicht' if False else ('#ffe08a', .3, .1, .3), 420 if near else 100, 40 if near else 20)]
    from fahrer import curve_poly, shrink
    w = [(.0, .0), (.16, .2), (.42, .3), (.66, .24), (.62, .04), (.42, -.08), (.5, -.22), (.36, -.32), (.16, -.24), (.02, -.12)]
    for s in (1, -1):
        for q, d, mt in ((curve_poly(w, 3 if near else 1), .03, violet), (shrink(curve_poly(w, 3 if near else 1), .8), .042, light)):
            out += [prism(q, d, mt, .006).rot(0, 90 + s * 14, 0).move(s * .2, .56, .18)]
        for a, b, rr, mt, d in ((.42, .13, .085, 'gold', .05), (.42, .13, .062, ('#1c1550', .5, 0, 0), .056), (.42, .13, .04, 'kristall', .062)):
            out += [prism([(np.cos(g) * rr + a, np.sin(g) * rr + b) for g in np.linspace(0, 2 * np.pi, 14 if near else 7, endpoint=False)], d, mt, .004).rot(0, 90 + s * 14, 0).move(s * .2, .56, .18)]
        out += pipe([(s * .14, .42, -.1), (s * .2, .42, -.5), (s * .17, .5, -.95)], .035, near, 'gold', 'kristallpink')
    out += seat(.74, -.22, .3, .3, near, ('#3d2f8f', .6, 0, 0), 'gold', False) + fork(M, near, 'gold') + swingarm(M, near) + pegs(M, near) + lamp(0, .76, .66, .075, near, 'kristallpink', 'gold')
    out += fender(0, .36, .8, .4, .2, 50, 150, violet, near) + fender(0, .36, -.8, .4, .24, 10, 120, violet, near)
    return M, out, bar_steer(.27, near, ('#c9a4ff', .5, 0, 0), 'gold', .08)


def sternross(near):
    """Sternenross: gepanzertes Turnierrad mit Rosskopf-Bug und Lanze."""
    M = bike(rw=.27)
    M['auspuff'] = [[.2, .42, -1.0], [-.2, .42, -1.0]]
    steel, orange = ('#3358d6', .3, .3, 0), ('#ff8a2b', .35, 0, 0)
    body = box((.36, .34, .9), .13).move(0, .6, -.04).blend(egg(.17, .16, .36).move(0, .7, -.55), .1).blend(rod((0, .7, .32), (0, .98, .6), .15, .11), .1)
    head = egg(.1, .12, .2).rot(38, 0, 0).move(0, 1.0, .74).blend(rod((0, .98, .6), (0, .88, .88), .095, .07), .05).blend(rod((.05, 1.1, .58), (.06, 1.2, .55), .03, .012).pair(), .02)
    out = [sculpt(body, steel, 1000 if near else 220, 48 if near else 24, tint=fade(.3, .95, .8, 1.1)), sculpt(head, steel, 620 if near else 130, 40 if near else 20)]
    out += [overlay(head, box((.05, 1, 1), .01).move(0, 1.1, .8), 'messing', .008, .006, 150 if near else 40, 34 if near else 18)]
    for s in (1, -1):
        out += [turn([(.028, 0), (.02, .012), (0, .016)], 'kristall', 9 if near else 5).rot(0, 0, -s * 90).move(s * .088, 1.03, .72)]
        out += [sculpt(box((.05, .3, .5), .024).rot(0, 0, s * 8).move(s * .22, .56, -.05), orange, 130 if near else 40, 24 if near else 12)]
        if near:
            out += [prism(star_points(4, .1, .038), .03, 'abzeichen', .006).rot(0, s * 90, 0).move(s * .258, .57, -.05)]
        out += pipe([(s * .16, .44, -.2), (s * .22, .4, -.6), (s * .2, .42, -.97)], .042, near)
    # Mähne aus Messingkämmen, Lanze an der rechten Seite
    for k in range(5 if near else 3):
        t = k / 4
        out.append(sculpt(egg(.022, .07, .05).rot(-30, 0, 0).move(0, 1.12 - .26 * t, .5 - .22 * t), orange, 60 if near else 24, 14 if near else 10))
    out += [turn([(.02, 0), (.05, .16), (.035, .2), (.028, .7), (0, 1.0)], ('#fff0d8', .4, 0, 0), 10 if near else 5).rot(86, 0, 0).move(-.36, .72, .18), turn([(.05, 0), (.09, .02), (.05, .05)], 'messing', 12 if near else 6).rot(86, 0, 0).move(-.36, .72, .22), turn([(.026, .0), (0, .16)], 'kristall', 8 if near else 5).rot(86, 0, 0).move(-.36, .79, 1.14)]
    out += [sweep([(-.36, .71, .0), (-.36, .72, .3)], .024, 'messing', 6), sweep([(-.36, .71, .12), (-.16, .62, .1)], .02, 'messing', 5)]
    out += seat(.74, -.22, .32, .34, near, LEDER, 'messing', True) + fork(M, near, 'messing', (.9, .4)) + swingarm(M, near) + pegs(M, near)
    out += fender(0, .36, .8, .4, .25, 60, 165, steel, near) + fender(0, .36, -.8, .41, .3, 10, 125, steel, near)
    return M, out, bar_steer(.27, near, 'schwarz', 'messing', .06)


def ranke(near):
    """Rankenflitzer: Geländerad aus Ranken, Blätter als Kotflügel, Blütenlicht."""
    M = bike(rw=.28, r=.38)
    M['auspuff'] = [[.18, .5, -.98]]
    vine, leaf, pink = ('#3f8f4e', .6, 0, 0), ('#58c264', .5, 0, 0), ('#ff6fb0', .45, 0, .05)
    out = []
    for s in (1, -1):
        line = [(s * .05, .9, .34), (s * .13, .74, .16), (s * .12, .46, .0), (s * .13, .5, -.3), (s * .08, .72, -.5), (0, .82, -.82)]
        out += [sculpt(curve(line, [.05, .058, .06, .055, .05, .03], 14), vine, 420 if near else 90, 46 if near else 22)]
        out += [sculpt(curve([(s * .08, .84, .3), (s * .15, .7, .05), (s * .05, .7, -.3)], [.035, .04, .03], 10), vine, 200 if near else 50, 34 if near else 16)]
        # Blattflanken
        for z, y, a, l in ((.2, .62, 20, 1.), (-.18, .6, -14, .9)):
            p = egg(.02, .11 * l, .2 * l).rot(a, 0, s * 14).move(s * .19, y, z)
            out += [sculpt(p, leaf, 140 if near else 40, 24 if near else 12)]
            if near:
                out += [overlay(p, box((1, .014, 2), .003).rot(a, 0, 0).move(0, y, z), ('#d9ffb8', .5, 0, .04), .003, .004, 60, 26)]
    tank = egg(.15, .13, .26).move(0, .76, .1)
    out += [sculpt(tank, pink, 360 if near else 80, 30 if near else 16, tint=fade(.6, .9, .82, 1.1)), sculpt(egg(.13, .15, .17).move(0, .46, -.06), 'eisen', 220 if near else 50, 24 if near else 12)]
    # Blüte als Scheinwerfer
    for i in range(7):
        p = egg(.05, .085, .018).move(0, .1, 0).rot(-24, 0, 0)
        out += [sculpt(p, pink if i % 2 else ('#ff9ad0', .45, 0, .05), 60 if near else 22, 14 if near else 9).rot(0, 0, i * 360 / 7).move(0, .84, .5)]
    out += lamp(0, .84, .52, .06, near, 'laterne')
    for z, r0, a0, a1, n in ((M['achsen'][0][2], .44, 42, 150, 3), (M['achsen'][1][2], .45, 10, 125, 3)):   # Kotflügel aus Blättern
        for k in range(n):
            a = np.radians(a0 + (a1 - a0) * (k + .5) / n)
            out += [sculpt(egg(.14, .022, .17).move(0, 0, 0).rot(np.degrees(a) - 90 + 8, 0, 0).move(0, .38 + np.sin(a) * r0, z - np.cos(a) * r0), leaf if k % 2 else vine, 110 if near else 34, 20 if near else 11)]
    out += pipe([(.14, .44, -.1), (.2, .44, -.5), (.18, .5, -.95)], .042, near)
    out += seat(.74, -.22, .3, .3, near, ('#5a3f9e', .6, 0, 0), 'gold', False) + fork(M, near, 'messing', (.92, .33)) + swingarm(M, near, 'eisen') + pegs(M, near)
    if near:
        out += [emblem(tank, 0, .8, .05, 'abzeichen', 1.2)] + [sculpt(ball(.035).move(*p), pink, 40, 10) for p in ((.17, .73, .12), (-.17, .5, -.32), (.06, .84, -.6))]
    return M, out, bar_steer(.28, near, ('#5a3f9e', .5, 0, 0), 'messing', .1)


def rochen(near):
    """Wellenreiter: flaches Rennrad wie ein Manta, Flossen und Leuchtstreifen."""
    M = bike(seat_y=.7, bar_y=.92, bar_z=.28, rw=.25)
    M['auspuff'] = [[0, .72, -1.02]]
    red, cream = ('#e2334a', .25, .05, 0), ('#fff4e6', .35, 0, 0)
    body = egg(.17, .17, .62).move(0, .64, .08).blend(egg(.13, .11, .5).move(0, .7, -.6), .12).blend(egg(.12, .16, .3).move(0, .46, .0), .08)
    fin = egg(.3, .03, .22).rot(-6, 0, -12).move(.26, .72, .34).blend(egg(.12, .024, .12).rot(0, 0, -18).move(.5, .66, .2), .1)
    body = body.blend(fin.pair(), .1)
    out = [sculpt(body, red, 1500 if near else 300, 66 if near else 30, tint=fade(.35, .85, .8, 1.12)), overlay(body, box((3, .2, 3), .02).move(0, .44, 0), cream, .008, .012, 260 if near else 60, 48 if near else 22)]
    out += [overlay(body, box((.05, 1, 3), .01).move(0, 1.05, 0), cream, .006, .008, 200 if near else 50, 56 if near else 26)]
    if near:
        out += [overlay(body, union([ball(.03).move(s * x, .74, z) for s in (1, -1) for x, z in ((.24, .4), (.34, .34), (.43, .27))]), 'kristall', .004, .006, 200, 74)]
    out += [sculpt(plate([(-.02, 0), (.3, 0), (.1, .3), (.0, .34)], .035, .014).rot(0, 90, 0).move(0, .76, -.6), red, 110 if near else 34, 26 if near else 14)]
    out += [sculpt(egg(.12, .12, .22).move(0, .72, -.9), 'eisen', 130 if near else 40, 20 if near else 12)] + [q.rot(-90, 0, 0).move(0, .72, -1.0) for q in (turn([(.1, -.1), (.11, .02), (.09, .05), (.075, .0)], 'messing', 16 if near else 8), turn([(.078, .0), (0, .012)], 'kristall', 12 if near else 6))]
    out += lamp(.1, .68, .66, .045, near, 'kristall', 'messing', 12) + lamp(-.1, .68, .66, .045, near, 'kristall', 'messing', -12)
    out += seat(.7, -.22, .3, .28, near, LEDER, 'messing', False) + fork(M, near, 'silber', (.82, .36)) + swingarm(M, near, 'silber', (.46, -.1)) + pegs(M, near)
    out += fender(0, .36, .8, .4, .22, 55, 160, red, near) + fender(0, .36, -.8, .4, .26, 25, 120, red, near)
    if near:
        out += [emblem(body, 0, .66, .05, 'abzeichen', 1.4)]
    return M, out, bar_steer(.27, near, 'schwarz', 'silber', .04, .02)


def roller(near):
    """Laternenroller: runder Motorroller mit Trittbrett, Laterne und Vorratskiste."""
    M = bike(seat_y=.72, seat_z=-.3, bar_y=.98, bar_z=.2, r=.31, rw=.24, base=.72)
    M['fuss'] = [.13, .36, .1]
    M['auspuff'] = [[.24, .36, -.92]]
    cream, brown, red = ('#fff0d8', .3, 0, 0), ('#8a5a3c', .55, 0, 0), ('#d8344a', .3, 0, 0)
    tail_ = egg(.25, .24, .42).move(0, .5, -.52).blend(egg(.18, .14, .3).move(0, .62, -.34), .1)
    front = box((.44, .62, .09), .044).rot(-14, 0, 0).move(0, .6, .37).blend(egg(.1, .14, .1).move(0, .88, .3), .08)
    floor_ = box((.4, .07, .7), .03).move(0, .26, .0)
    body = tail_.blend(floor_, .08).blend(front, .06)
    out = [sculpt(body, cream, 1500 if near else 300, 58 if near else 27, tint=fade(.2, .9, .8, 1.06)), overlay(body, box((3, .06, 3), .01).move(0, .47, -.9), red, .008, .01, 200 if near else 50, 50 if near else 22)]
    for s in (1, -1):
        out += [overlay(tail_, egg(.3, .12, .26).move(s * .3, .5, -.54), red, .01, .02, 200 if near else 50, 34 if near else 18)]
        if near:
            out += [prism(star_points(4, .07, .026), .03, 'abzeichen', .006).rot(0, s * 90, 0).move(s * .262, .5, -.54)]
    out += [overlay(floor_, box((.3, 1, .56), .02).move(0, .6, .0), brown, .012, .01, 80 if near else 24, 24 if near else 12)]
    # Kiste mit Laterne
    out += [block((.34, .22, .26), brown, .02).move(0, .74, -.76), block((.36, .035, .28), 'messing', .01).move(0, .95, -.76)] + [block((.36, .02, .02), 'messing', .004).move(0, y, -.626) for y in ((.8, .88) if near else ())]
    out += [sweep([(.2, .8, -.84), (.24, 1.25, -.9), (.18, 1.34, -.84), (.12, 1.34, -.78)], .016, 'messing', 6 if near else 4)] + [p.move(.11, 1.34, -.77) for p in lantern(.26, 'laterne', near=near)]
    out += seat(.72, -.3, .32, .28, near, brown, 'messing', False) + lamp(0, .86, .43, .078, near) + pipe([(.2, .3, -.4), (.25, .32, -.7), (.24, .36, -.9)], .04, near)
    _, r, z, w, _ = M['achsen'][0]
    out += [sweep([(0, .9, .32), (0, .56, .5), (.16, r + .08, z), (.16, r, z)], .032, 'messing', 7 if near else 4), sweep([(-.16, r, z), (.18, r, z)], .028, 'eisen', 6 if near else 4)] + swingarm(M, near, 'eisen', (.36, -.4))
    out += fender(0, r, z, r + .05, .24, 25, 165, red, near)
    return M, out, bar_steer(.27, near, brown, 'messing', .06)


def blitz(near):
    """Blitzmaschine: elektrisches Rad mit Energiekern und Blitzflanken."""
    M = bike(rw=.28)
    M['auspuff'] = [[.14, .62, -1.0], [-.14, .62, -1.0]]
    yellow, black = ('#ffcf3a', .28, 0, 0), ('#1b1e33', .4, .1, 0)
    body = box((.34, .24, .74), .09).move(0, .74, .12).blend(box((.26, .2, .6), .08).rot(12, 0, 0).move(0, .76, -.58), .08)
    core = box((.26, .32, .52), .08).move(0, .46, .0)
    out = [sculpt(body, yellow, 800 if near else 180, 46 if near else 22, tint=fade(.55, .95, .84, 1.08)), sculpt(core, black, 420 if near else 90, 30 if near else 16)]
    out += [overlay(body, box((3, .05, 3), .01).move(0, .68, 0), black, .008, .008, 260 if near else 60, 48 if near else 22)]
    for y in ((.38, .46, .54) if near else (.46,)):   # Spulen des Energiekerns
        out += [overlay(core, box((3, .035, 3), .008).move(0, y, 0), 'kristall', .012, .008, 170 if near else 50, 36 if near else 18)]
    bolt = [(-.34, .02), (.02, .16), (-.02, .05), (.4, .13), (.04, -.13), (.08, -.02)]
    for s in (1, -1):
        out += [prism(bolt, .04, 'sternlicht', .008).rot(0, 90, 0).move(s * .19, .8, .06)]
        out += [turn([(.05, 0), (.058, .12), (.045, .16), (.04, .1)], 'messing', 12 if near else 6).rot(-84, 0, 0).move(s * .14, .63, -.86), turn([(.042, 0), (0, .01)], 'kristall', 10 if near else 5).rot(-84, 0, 0).move(s * .14, .635, -.96)]
    screen = plate([(-.17, 0), (.17, 0), (.13, .22), (-.13, .22)], .05, .02).rot(-34, 0, 0).move(0, .86, .5)
    out += [sculpt(screen, 'glasdunkel', 120 if near else 36, 24 if near else 12), sculpt(box((.3, .13, .16), .05).move(0, .76, .54), black, 130 if near else 36, 22 if near else 12)] + [block((.09, .035, .03), 'kristall', .008).move(x, .75, .62) for x in (-.08, .08)]
    out += seat(.74, -.22, .3, .3, near, LEDER, 'messing', False) + fork(M, near, 'eisen', (.86, .4)) + swingarm(M, near) + pegs(M, near)
    out += fender(0, .36, .8, .4, .26, 55, 155, yellow, near) + fender(0, .36, -.8, .41, .3, 20, 120, yellow, near)
    if near:
        out += [emblem(body, 0, .8, .045, 'abzeichen', 1.4)]
    return M, out, bar_steer(.27, near, 'schwarz', 'eisen', .05)


VEHICLES = {'fuchs': fuchs, 'untertasse': untertasse, 'magma': magma, 'tauchboot': tauchboot, 'falter': falter, 'sternross': sternross, 'ranke': ranke, 'rochen': rochen, 'roller': roller, 'blitz': blitz}


# ---------- Räder: Radius 1, Breite 1, Achse x ----------
def tyre(r_in, near, mat='gummi', round_=.12, seg=30):
    """Glatter Reifen (Drehkörper um x)."""
    n = seg if near else 14
    e = round_
    p = [(r_in, -.44), (.8, -.5), (1 - e, -.47), (1 - e * .3, -.5 + e), (1, -.5 + e * 2.4), (1, .5 - e * 2.4), (1 - e * .3, .5 - e), (1 - e, .47), (.8, .5), (r_in, .44)]
    return turn([(r, y) for r, y in p], mat, n, 50).rot(0, 0, -90)


def disc(profile, mat, near, seg=26):
    return turn(profile, mat, seg if near else 12, 40).rot(0, 0, -90)


def both(parts):
    return parts + [p.rot(0, 180, 0) for p in parts]


def hub(near, r=.2, x=.5, mat='messing', light='kristall'):
    return both([disc([(r, x - .16), (r * 1.05, x - .04), (r * .8, x), (0, x + .02)], mat, near, 14), disc([(r * .42, x + .015), (r * .3, x + .05), (0, x + .07)], light, near, 10)])


def spokes(n, near, r0, r1, w0, w1, mat, x=.4, d=.1):
    out = []
    for k in range(n):
        a = 360 * k / n
        p = prism([(-w0, r0), (w0, r0), (w1, r1), (-w1, r1)], d, mat, .015 if near else 0).rot(0, 90, 0).move(x, 0, 0).rot(a, 0, 0)
        out.append(p)
    return both(out)


def tread(n, near, w, h, l, mat='gummi', skew=0, rows=(0,)):
    """Stollen auf der Lauffläche."""
    out = []
    for k in range(n):
        for i, x in enumerate(rows):
            a = 360 * (k + .5 * (i % 2)) / n
            out.append(block((w, h, l), mat, .02 if near else 0, .82).rot(0, skew * (1 if x >= 0 else -1), 0).move(x, .97, 0).rot(a, 0, 0))
    return out


def rad_stern(near):
    """Sternfelge: der Alleskönner."""
    s = [prism(star_points(5, .74, .3), .12, 'messing', .03 if near else 0).rot(0, 90, 0).move(.4, 0, 0)]
    return [tyre(.68, near), *both([disc([(.72, .36), (.76, .46), (.68, .5), (.64, .38)], 'messing', near), disc([(0, .3), (.7, .32)][::-1], 'nacht', near), *s]), *hub(near), *(tread(22, near, .3, .05, .13, skew=24, rows=(.24, -.24)) if near else [])]


def rad_slick(near):
    """Rennslick: breit, glatt, farbiger Ring."""
    ringc = [disc([(.8, .495), (.86, .5), (.9, .478), (.86, .47)], 'neonrot', near)]
    return [tyre(.62, near, round_=.1), *both(ringc + [disc([(.66, .34), (.7, .45), (.62, .49), (.58, .3), (.3, .22)], 'silber', near), disc([(.0, .16), (.6, .24)][::-1], 'schwarz', near)]), *spokes(10, near, .16, .62, .035, .05, 'silber', .33, .06), *hub(near, .16, .42, 'silber', 'neonrot')]


def rad_stollen(near):
    """Geländerad: grobe Stollen."""
    return [tyre(.6, near, round_=.16), *tread(15 if near else 9, near, .34, .15, .2, rows=(.26, -.26)), *both([disc([(.62, .34), (.68, .46), (.6, .5), (.54, .34), (.0, .26)], 'orange', near)] + [turn([(.05, 0), (.04, .05), (0, .06)], 'messing', 6).rot(0, 0, -90).move(.36, np.cos(a) * .4, np.sin(a) * .4) for a in (np.linspace(0, 2 * np.pi, 8, endpoint=False) if near else ())]), *hub(near, .2, .44)]


def rad_kristall(near):
    """Kristallrad: Leuchtspeichen aus Sternkristall."""
    out = [tyre(.74, near, 'gummihell', .08), *both([disc([(.76, .38), (.8, .48), (.72, .5), (.69, .36)], 'silber', near), disc([(.0, .24), (.7, .26)][::-1], 'tiefblau', near)])]
    for k in range(8):
        out += both([crystal(.52, .085, 'kristall' if k % 2 else 'kristallviolett', (0, 0), k, 5).move(0, .18, 0).move(.36, 0, 0).rot(45 * k, 0, 0)])
    return out + hub(near, .2, .48, 'silber', 'sternlicht')


def rad_feder(near):
    """Federrad: schmal und leicht, feine Speichen."""
    n = 16 if near else 8
    out = [tyre(.82, near, ('#5a4a78', .75, 0, 0), .16), *both([disc([(.82, .2), (.87, .34), (.8, .36), (.78, .2)], 'creme', near)])]
    for k in range(n):
        a = 2 * np.pi * k / n
        out.append(sweep([(.3 * (1 if k % 2 else -1), np.cos(a + .25) * .14, np.sin(a + .25) * .14), (0, np.cos(a) * .82, np.sin(a) * .82)], .018, 'gold', 4 if near else 3))
    return [p.scale(.72, 1, 1) for p in out] + hub(near, .17, .36, 'gold', 'kristallpink')


def rad_ballon(near):
    """Ballonrad: riesiger weicher Reifen."""
    p = [(.44, -.36), (.62, -.5), (.84, -.52), (.97, -.36), (1, -.12), (1, .12), (.97, .36), (.84, .52), (.62, .5), (.44, .36)]
    return [turn(p, ('#4a3f8c', .7, 0, 0), 30 if near else 14, 60).rot(0, 0, -90), *(tread(12, near, .8, .05, .1, ('#6a5cc0', .7, 0, 0)) if near else []), *both([disc([(.47, .34), (.52, .46), (.42, .48), (.36, .36), (0, .3)], 'pink', near)] + [prism(star_points(4, .3, .12), .08, 'creme', .02).rot(0, 90, 0).move(.37, 0, 0)])]


def rad_schwebe(near):
    """Schwebering: leuchtender Magnetring um eine freie Nabe."""
    out = [turn([(.9, -.3), (1, -.2), (1, .2), (.9, .3), (.82, .2), (.82, -.2), (.9, -.3)], ('#2f3768', .4, .3, 0), 32 if near else 14, 50).rot(0, 0, -90), *both([disc([(.84, .3), (.95, .33), (.93, .36), (.85, .35)], 'kristall', near)]), turn([(.815, .2), (.8, 0), (.815, -.2)], 'kristallviolett', 28 if near else 12, 60).rot(0, 0, -90)]
    for k in range(3):
        out += both([sweep([(.3, 0, .1), (.3, .3, .2), (.24, .62, .1), (.14, .84, 0)], [.05, .045, .04, .03], 'silber', 6 if near else 4).rot(120 * k, 0, 0)])
    return out + hub(near, .22, .42, 'silber', 'sternlicht')


def rad_zahn(near):
    """Zahnrad: Uhrwerk aus Messing, greift überall."""
    n = 16
    pts = []
    for k in range(n):
        for d, r in ((-.32, .86), (-.2, 1.), (.2, 1.), (.32, .86)):
            a = 2 * np.pi * (k + d) / n
            pts.append((np.cos(a) * r, np.sin(a) * r))
    out = [prism(pts, .74, ('#7a4a3a', .6, .1, 0), .05 if near else 0).rot(0, 90, 0), *both([disc([(.74, .36), (.78, .43), (.7, .46), (.64, .37)], 'messing', near), disc([(0, .34), (.68, .37)][::-1], ('#5a3630', .6, .1, 0), near)]), *spokes(6, near, .14, .7, .07, .045, 'messing', .4, .08), *hub(near, .2, .46, 'gold', 'laterne')]
    return out


WHEELS = {'stern': rad_stern, 'slick': rad_slick, 'stollen': rad_stollen, 'kristall': rad_kristall, 'feder': rad_feder, 'ballon': rad_ballon, 'schwebe': rad_schwebe, 'zahn': rad_zahn}


def build(name):
    t = time.time()
    M, near, steer = VEHICLES[name](True)
    _, far, steer_far = VEHICLES[name](False)
    occlude(near, .66, .42, rays=22, floor=0.)
    occlude(far, .55, .42, rays=10, floor=0.)
    c = M['lenk']['c']
    # in der Ferne steckt der Lenker fest im Rumpf
    fixed = [p.rot(-90 + (90 - M['lenk'].get('neig', 0)) - 0, 180, 0).move(*c) if M['lenk']['art'] == 'rad' else p.move(*c) for p in steer_far]
    glb.save_nodes('%s/%s.glb' % (OUT, name), {'karosse': near, 'karosse~': far + fixed, 'lenker': steer}, M)
    print('   %.1f s' % (time.time() - t))


def build_wheels():
    out = {}
    for n, f in WHEELS.items():
        out[n], out[n + '~'] = occlude(f(True), .5, .5, rays=14), f(False)
    glb.save(OUT + '/raeder.glb', out)
    print('  '.join('%s %d' % (k, sum(len(p.f) for p in v)) for k, v in out.items()))


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for n in sys.argv[1:] or [*VEHICLES, 'raeder']:
        build_wheels() if n == 'raeder' else build(n)
