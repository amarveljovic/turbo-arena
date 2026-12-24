"""Alle Items im Sternenwerk-Stil in einer Datei: satte Farbe, Messing, ein leuchtender Kristall und der vierzackige Stern an jedem Stück.

    python3 tools/forge/items.py [Name ...]   -> assets/models/items/items.glb   (mit Namen: nur Vorschau dieser Teile nach /tmp/items.glb)

Jedes Modell ist rund einen Meter groß, der Ursprung sitzt in der Mitte (Hammer: am Griff, Pfütze und Podest: am Boden), z zeigt nach vorn. Wie groß ein
Item in der Hand, am Heck und in der Welt ist, steht nur im Spiel (src/items/models.js). Teile, die sich bewegen, sind eigene Netze:
"drohne_rotor", "greif_finger", "kaefer_fluegel", "ringkugel_ring". Dazu gehören Itembox, Edelstein, Sternwächter und Siegerpodest.
"""
import os
import sys

import numpy as np

import glb
from figure import overlay
from kit import crystal, facets, fade, sparkle
from mesh import block, merge, occlude, prism, sculpt, sweep, turn
from shapes import ball, box, curve, egg, rod, star_points, union

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'models', 'items')
TINTE, ENERGIE = ('#3a1470', .06, .1, .04), ('#4fe3ff', .12, 0, .34)      # Öl und Juwelen: eigene Werte, damit Spiegelung und Kanten sichtbar bleiben
SPIEGEL = ('#cbbcff', .1, .8, 0)


def torus(R, r, mat, seg=28, sides=8):
    """Ring um die y-Achse."""
    a = np.linspace(0, 2 * np.pi, sides + 1)
    return turn([(R + r * np.cos(w), r * np.sin(w)) for w in a], mat, seg, 90)


def around(part, n, start=0):
    """n Kopien im Kreis um y."""
    return [part.copy().rot(0, start + 360 * k / n, 0) for k in range(n)]


def forward(parts):
    """Drehkörper um y so kippen, dass oben nach vorn (z) zeigt."""
    return [p.rot(90, 0, 0) for p in parts]


def bolt(h, mat='laterne', depth=.07):
    """Blitz in der xy-Ebene, Höhe h."""
    p = np.array([(.1, .5), (-.24, -.06), (-.04, -.06), (-.14, -.5), (.24, .12), (.04, .12), (.22, .5)]) * h
    return prism(p, depth, mat, depth * .28)


def window(r, light, rim='gold', seg=18):
    """Bullauge, schaut nach oben (y)."""
    return [turn([(r * 1.05, -.03), (r * 1.2, .0), (r * 1.16, .022), (r * .94, .026)], rim, seg), turn([(r * .98, .006), (r * .7, .03), (0, .042)], light, seg)]


def turbo():
    fin = prism([(.2, -.3), (.42, -.47), (.46, -.36), (.4, -.12), (.26, -.02)], .07, 'orange', .02)
    return [turn([(.1, -.42), (.18, -.5), (.2, -.49), (.15, -.37)], 'messing', 22), turn([(.17, -.485), (0, -.45)], 'glut', 18),
            turn([(.14, -.4), (.25, -.33), (.3, -.2), (.31, -.02)], 'tuerkis', 26, tint=fade(-.4, 0, .75, 1.05)),
            turn([(.302, -.235), (.316, -.225), (.32, -.155), (.309, -.145)], 'creme', 26),
            turn([(.3, -.04), (.34, -.02), (.345, .075), (.3, .1)], 'gold', 26),
            facets(turn([(.29, .08), (.285, .2), (.2, .38), (0, .52)], ENERGIE, 8, 1, tint=fade(.05, .5, .8, 1.25)), ENERGIE, 3),
            sparkle(.13, 'abzeichen', .4).move(0, .03, .335), sparkle(.13, 'abzeichen', .4).move(0, .03, -.335)] + around(fin, 3, 90)


def rakete():
    hull = [turn([(.05, -.44), (.125, -.52), (.14, -.51), (.115, -.41)], 'messing', 28), turn([(.125, -.505), (0, -.455)], 'glut', 22),
            turn([(.11, -.42), (.165, -.37), (.2, -.24), (.212, -.06), (.205, .1), (.19, .17)], 'weiss', 32, tint=fade(-.45, .1, .82, 1)),
            turn([(.203, -.235), (.211, -.225), (.217, -.165), (.211, -.155)], 'pink', 32), turn([(.211, -.13), (.217, -.12), (.219, -.095), (.212, -.085)], 'pink', 32),
            turn([(.19, .16), (.212, .172), (.208, .21), (.18, .222)], 'gold', 32),
            turn([(.184, .215), (.165, .3), (.115, .39), (.055, .445)], 'pink', 32, tint=fade(.2, .45, .95, 1.1)),
            turn([(.058, .435), (.066, .45), (.045, .47)], 'gold', 18), turn([(.05, .462), (.04, .53), (0, .58)], 'kristall', 6, 1)]
    out = forward(hull)
    fin = prism([(-.2, .17), (-.33, .34), (-.45, .4), (-.52, .36), (-.44, .1)], .045, 'pink', .014).rot(0, -90, 0)
    edge = sweep([(0, .185, -.21), (0, .345, -.335), (0, .405, -.45), (0, .37, -.525)], .017, 'gold', 6)
    for k in range(4):
        out += [q.copy().rot(0, 0, 45 + 90 * k) for q in (fin, edge)]
        out.append(crystal(.07, .02, 'kristall', seed=k).rot(-90, 0, 0).move(0, .385, -.52).rot(0, 0, 45 + 90 * k))
    out += [q.move(0, .205, .03) for q in window(.068, 'kristall')]
    for s in (1, -1):
        out += [q.rot(0, 0, -90 * s).move(s * .205, 0, .06) for q in window(.045, 'kristall')]
        out.append(sparkle(.075, 'abzeichen', .3).rot(0, 90 * s, 0).move(s * .213, 0, -.04))
    rivet = turn([(.009, 0), (.006, .008), (0, .01)], 'messing', 6)
    return out + [q.rot(90, 0, 0).move(0, 0, 0) for q in around(rivet.rot(90, 0, 0).move(0, .13, .21), 16)]


def hammer():
    head = [turn([(0, -.38), (.2, -.38), (.235, -.36), (.25, -.3)], 'gold', 26), turn([(.24, -.31), (.27, -.16), (.278, 0), (.27, .16), (.24, .31)], 'nacht', 26),
            turn([(.25, .3), (.235, .36), (.2, .38), (0, .38)], 'gold', 26)]
    head += [turn([(.262, y - .035), (.29, y - .025), (.29, y + .025), (.262, y + .035)], 'messing', 26) for y in (-.21, .21)]
    head += [turn([(.15, .378), (.13, .392), (0, .4)], 'laterne', 20), turn([(.15, .378), (.13, .392), (0, .4)], 'laterne', 20).rot(180, 0, 0)]
    out = [p.rot(0, 0, 90).move(0, .78, 0) for p in head]
    out += [bolt(.36, 'laterne', .06).move(0, .78, .282), bolt(.36, 'laterne', .06).rot(0, 180, 0).move(0, .78, -.282)]
    out += [crystal(.17, .05, 'kristallviolett', (0, 24 * s), 3 + s).move(-.07 * s, 1.035, 0) for s in (1, 0, -1)]
    out += [sweep([(0, -.12, 0), (0, .56, 0)], .048, 'holzdunkel', 10), turn([(.05, .46), (.085, .48), (.1, .56), (.08, .57)], 'messing', 14),
            turn([(.0, -.21), (.05, -.2), (.075, -.15), (.05, -.1)], 'messing', 14), sparkle(.05, 'kristallviolett', .5).rot(90, 0, 0).move(0, -.21, 0)]
    return out + [torus(.053, .017, 'violett', 12, 6).rot(12, 0, 0).move(0, y, 0) for y in np.linspace(-.05, .2, 7)]


def flasche():
    goo = union([rod((0, .2, 0), (0, .16, 0), .15), egg(.06, .16, .05).move(.14, .1, .1), egg(.055, .11, .05).move(-.13, .13, .1), egg(.05, .2, .045).move(.02, .06, .22), egg(.05, .13, .05).move(-.05, .1, -.18)], .07)
    return [turn([(0, -.46), (.22, -.46), (.33, -.36), (.38, -.2), (.37, -.04), (.29, .1), (.17, .19), (.13, .24), (.125, .34)], TINTE, 28, tint=fade(-.46, .2, .75, 1.5)),
            sculpt(goo, ('#ff4fb4', .08, 0, .22), 520, 30), turn([(.12, .32), (.165, .335), (.165, .385), (.12, .4)], 'gold', 20),
            turn([(.105, .39), (.12, .43), (.1, .52), (0, .53)], 'holzhell', 14), sparkle(.15, 'kristallpink', .3).rot(-6, 0, 0).move(0, -.2, .37), torus(.33, .03, 'messing', 26, 7).move(0, -.38, 0)]


def pfuetze():
    w = np.random.default_rng(4)
    a = np.linspace(0, 2 * np.pi, 9)[:-1] + w.uniform(-.2, .2, 8)
    lobes = [(np.cos(q) * r, np.sin(q) * r * .9, s) for q, r, s in zip(a, w.uniform(.62, .92, 8), w.uniform(.2, .34, 8))]
    splat = union([egg(.78, .09, .7)] + [egg(s, .075, s).move(x, 0, z) for x, z, s in lobes], .16) - box((4, 1, 4), .001).move(0, -.5, 0)
    edge = union([egg(.83, .055, .75)] + [egg(s + .05, .045, s + .05).move(x, 0, z) for x, z, s in lobes], .16) - box((4, 1, 4), .001).move(0, -.5, 0)
    out = [sculpt(edge, ('#ff3fae', .3, 0, .3), 420, 64), sculpt(splat, TINTE, 620, 64)]
    out += [sculpt(egg(r, r * .6, r).move(x, .07, z), ('#8a4df0', .05, 0, .2), 60, 14) for x, z, r in ((.3, .22, .13), (-.38, -.1, .1), (.05, -.4, .08), (-.15, .42, .06))]
    return out + [sculpt(egg(.1, .05, .08).move(1.12, .02, .35), ('#ff5fc0', .1, 0, .5), 50, 12), sculpt(egg(.07, .04, .07).move(-1.05, .02, -.5), ('#ff5fc0', .1, 0, .5), 50, 12)]


def bombe():
    shell = ball(.4)
    out = [sculpt(shell, ('#2a3170', .2, .35, 0), 700, 30, tint=fade(-.4, .3, .7, 1.15)), torus(.392, .035, 'messing', 30, 7).move(0, -.1, 0)]
    rivet = sculpt(ball(.022).move(0, -.1, .425), 'gold', 24, 8)
    out += around(rivet, 10)
    for k in range(4):
        out.append(sparkle(.17, 'glut', .22).rot(-18, 0, 0).move(0, .125, .378).rot(0, 90 * k, 0))
        out.append(turn([(.03, 0), (.06, -.01), (.06, -.07), (0, -.085)], 'messing', 8).move(.17, -.355, .17).rot(0, 90 * k, 0))
    return out + [turn([(.17, .34), (.185, .37), (.17, .45), (.11, .475), (0, .475)], 'messing', 20), sweep([(0, .46, 0), (.01, .55, 0), (.07, .63, 0), (.16, .645, 0)], .026, 'creme', 7),
                  sparkle(.13, 'laterne', .3).move(.19, .65, 0), sparkle(.13, 'laterne', .3).rot(0, 90, 0).move(.19, .65, 0), sparkle(.085, 'sternlicht', .4).rot(0, 45, 45).move(.19, .65, 0)]


def kaefer():
    shell = egg(.38, .32, .44).move(0, -.02, -.08) - box((2, 1, 2), .01).move(0, -.53, 0)
    out = [sculpt(shell, SPIEGEL, 700, 32, tint=fade(-.05, .3, .75, 1.1)), sculpt(egg(.35, .13, .42).move(0, -.03, -.07), 'nacht', 220, 18)]
    out.append(sweep([(0, -.02, -.53), (0, .17, -.44), (0, .29, -.22), (0, .3, 0), (0, .2, .22), (0, .02, .35)], .02, 'gold', 6))
    out.append(torus(.385, .028, 'gold', 30, 6).scale(1, 1, 1.15).move(0, -.03, -.08))
    for s in (1, -1):
        for x, y, z, r in ((.2, .22, .08, .1), (.26, .12, -.2, .085), (.13, .25, -.27, .075)):
            n = np.array([x / .38 ** 2, (y + .02) / .32 ** 2, (z + .08) / .44 ** 2])
            n /= np.linalg.norm(n)
            out.append(sparkle(r, 'kristallviolett', .3).rot(np.degrees(-np.arcsin(n[1])), np.degrees(np.arctan2(n[0], n[2])), 0).move(s * 0 + x, y, z).scale(s, 1, 1) if s > 0 else
                       sparkle(r, 'kristallviolett', .3).rot(np.degrees(-np.arcsin(n[1])), np.degrees(np.arctan2(-n[0], n[2])), 0).move(-x, y, z))
        out.append(sculpt(ball(.105).move(s * .115, .09, .47), ENERGIE, 110, 14))
        out.append(sculpt(egg(.045, .055, .03).move(s * .125, .1, .562), 'schwarz', 40, 10))
        out.append(sweep([(s * .06, .15, .42), (s * .12, .3, .5), (s * .22, .38, .56)], .014, 'messing', 5))
        out.append(sculpt(ball(.045).move(s * .23, .39, .57), 'kristallpink', 50, 10))
        for z, dz in ((.18, .1), (-.06, 0), (-.3, -.1)):
            out.append(sweep([(s * .3, -.06, z), (s * .45, -.04, z + dz * .6), (s * .5, -.24, z + dz)], [.034, .03, .022], 'messing', 6))
    return out + [sculpt(egg(.21, .18, .17).move(0, .03, .4), 'nacht', 200, 18)]


def fluegel():
    return [prism([(.04, -.03), (.28, -.15), (.5, -.12), (.56, .02), (.42, .13), (.18, .1)], .014, ('#9df4ff', .1, 0, .45), .004).rot(90, 0, 0), sweep([(0, 0, 0), (.3, .008, .0), (.52, .008, .0)], .012, 'gold', 5)]


def ringkugel():
    out = [sculpt(ball(.38), 'gruen', 700, 30, tint=fade(-.38, .3, .72, 1.12))]
    for y, w, mat in ((.2, .05, 'laubhell'), (.02, .075, 'creme'), (-.17, .045, 'laubhell')):
        a = np.linspace(y - w, y + w, 5)
        out.append(turn([(np.sqrt(max(.384 ** 2 - q * q, 0)) + (0 if i in (0, 4) else .006), q) for i, q in enumerate(a)], mat, 30).rot(0, 0, 14))
    return out + [sparkle(r, 'abzeichen', .3).rot(-e, a, 0).move(*(np.array([np.sin(np.radians(a)) * np.cos(np.radians(e)), np.sin(np.radians(e)), np.cos(np.radians(a)) * np.cos(np.radians(e))]) * .385))
                  for r, a, e in ((.1, 20, 45), (.08, 150, 50), (.09, 265, 38), (.09, 80, -42), (.08, 200, -48), (.1, 320, -40))]


def ringring():
    flat = turn([(.45, -.012), (.62, -.018), (.64, 0), (.62, .018), (.45, .012), (.45, -.012)], 'gold', 40)
    return [flat, turn([(.5, .017), (.56, .0185)], ('#7dff9a', .3, 0, .85), 40), turn([(.56, -.0185), (.5, -.017)], ('#7dff9a', .3, 0, .85), 40)] + around(sculpt(ball(.034).move(.635, 0, 0), 'kristall', 40, 9), 8)


def spuerkugel():
    body = ball(.38)
    out = [sculpt(body, 'rot', 700, 30, tint=fade(-.38, .3, .7, 1.1)), sculpt(body.grow(.008) & box((.13, 2, 2), .02), 'creme', 260, 34)]
    eye = [turn([(.25, .25), (.262, .3), (.245, .33), (.2, .34)], 'gold', 26), turn([(.215, .3), (.17, .375), (.1, .41), (0, .42)], 'weiss', 24),
           turn([(.12, .39), (.1, .418), (0, .432)], 'laterne', 20), turn([(.055, .425), (.045, .438), (0, .442)], 'schwarz', 14)]
    out += forward(eye)
    lid = (ball(.4) & box((.62, .5, .6), .02).move(0, .335, .33)) & ball(.27).move(0, .05, .3)
    out.append(sculpt(lid.grow(.022), ('#a81f36', .35, 0, 0), 180, 24))
    for s in (1, -1):
        out.append(prism([(.32, .1), (.55, .26), (.66, .22), (.58, -.02), (.36, -.12)], .05, 'rot', .016).rot(0, 28, 0).move(0, 0, -.1) if s > 0 else
                   prism([(-.32, .1), (-.55, .26), (-.66, .22), (-.58, -.02), (-.36, -.12)], .05, 'rot', .016).rot(0, -28, 0).move(0, 0, -.1))
    out.append(prism([(.05, .34), (-.16, .56), (-.3, .52), (-.24, .22)], .05, 'rot', .016).rot(0, -90, 0))
    return out + [p.rot(-90, 0, 0) for p in (turn([(.12, .34), (.17, .44), (.185, .43), (.18, .33)], 'messing', 20), turn([(.165, .425), (0, .38)], 'glut', 18))]


def drohne():
    body = egg(.25, .19, .3)
    out = [sculpt(body, 'blau', 520, 28, tint=fade(-.2, .15, .75, 1.1)), sculpt(body.grow(.007) & box((2, .4, 2), .01).move(0, -.24, 0), 'creme', 200, 26)]
    out += [q.move(0, .01, .235) for q in forward([turn([(.13, 0), (.155, .03), (.14, .062), (.12, .066)], 'gold', 24), turn([(.128, .04), (.09, .085), (0, .1)], ENERGIE, 20), turn([(.045, .092), (.03, .106), (0, .11)], 'schwarz', 12)])]
    for sx in (1, -1):
        for sz in (1, -1):
            out += [sweep([(sx * .14, .05, sz * .14), (sx * .25, .09, sz * .25)], [.045, .03], 'messing', 7), torus(.17, .03, 'nacht', 18, 6).move(sx * .36, .1, sz * .36), torus(.17, .013, 'gold', 18, 4).move(sx * .36, .132, sz * .36),
                    sweep([(sx * .2, .1, sz * .36), (sx * .52, .1, sz * .36)], .012, 'messing', 4), sculpt(ball(.022).move(sx * .485, .1, sz * .485), 'kristall' if sz > 0 else 'neonrot', 24, 8)]
    return out + [sweep([(0, .17, -.08), (0, .33, -.13)], .012, 'messing', 5), sculpt(ball(.038).move(0, .35, -.135), 'neonrot', 40, 9), sparkle(.1, 'abzeichen', .3).rot(-68, 0, 0).move(0, .175, .07),
                  turn([(.05, -.17), (.09, -.2), (.08, -.24)], 'messing', 14), sparkle(.13, 'glut', .45).move(0, -.32, 0), sparkle(.13, 'glut', .45).rot(0, 90, 0).move(0, -.32, 0)]


def rotor():
    blade = prism([(.012, -.022), (.14, -.032), (.15, 0), (.13, .024), (.012, .02)], .01, 'weiss').rot(90, 0, 0).rot(16, 0, 0)
    return around(blade, 3) + [turn([(.028, -.02), (.03, .015), (0, .035)], 'gold', 8)]


def greifarm():
    return forward([turn([(0, -.42), (.1, -.42), (.12, -.38), (.12, -.3)], 'messing', 20), turn([(.12, -.31), (.19, -.26), (.215, -.1), (.2, .02)], 'orange', 24, tint=fade(-.3, .02, .8, 1.05)),
                    turn([(.207, -.18), (.217, -.17), (.223, -.12), (.216, -.11)], 'nacht', 24), turn([(.19, .0), (.235, .015), (.235, .07), (.17, .09), (0, .1)], 'eisen', 24),
                    turn([(.09, .095), (.07, .13), (0, .15)], 'kristall', 16)]) + [sparkle(.09, 'abzeichen', .35).rot(-90, 0, 0).move(0, .21, -.04), sparkle(.09, 'abzeichen', .35).rot(90, 0, 0).move(0, -.21, -.04)]


def finger():
    s = curve([(0, .2, .06), (0, .36, .16), (0, .38, .34), (0, .17, .52)], [.052, .062, .055, .03])
    return [sculpt(s, 'silber', 260, 30), sculpt(ball(.07).move(0, .2, .06), 'messing', 90, 12), sculpt((s.grow(.014)) & box((1, 1, .2), .02).move(0, .2, .52), 'orange', 130, 26)]


def krone():
    band = turn([(.35, -.3), (.42, -.3), (.44, -.12), (.42, -.08), (.37, -.08), (.35, -.3)], ('#1b1533', .22, .55, 0), 30)
    out = [band, torus(.425, .022, 'gold', 30, 6).move(0, -.29, 0), torus(.43, .018, 'gold', 30, 6).move(0, -.1, 0)]
    spike = prism([(-.13, -.1), (.13, -.1), (.075, .06), (0, .3), (-.075, .06)], .05, ('#2a1f52', .22, .55, 0), .016).rot(12, 0, 0).move(0, 0, .405)
    out += around(spike, 5) + around(crystal(.17, .045, 'kristallviolett', (12, 0), 2).move(0, .19, .455), 5)
    out += around(sculpt(ball(.035).move(0, -.19, .435), 'kristallpink', 40, 9), 5, 36)
    for k in range(2):   # ein Auge vorn, eines hinten
        eye = [sculpt(egg(.15, .1, .06), ('#c06bff', .2, 0, .8), 160, 18), sculpt(egg(.032, .078, .03).move(0, 0, .045), 'schwarz', 50, 10), sweep([(-.17, -.0, .0), (-.08, .095, .035), (.08, .095, .035), (.17, 0, 0)], .018, 'gold', 5), sweep([(-.17, 0, 0), (-.08, -.095, .035), (.08, -.095, .035), (.17, 0, 0)], .018, 'gold', 5)]
        out += [p.move(0, -.19, .44).rot(0, 180 * k, 0) for p in eye]
    return out


def wetter():
    cloud = union([ball(.17).move(0, .1, 0), ball(.14).move(.18, .05, .02), ball(.13).move(-.18, .05, 0), ball(.12).move(.07, .17, .04), ball(.12).move(-.08, .16, -.03), ball(.11).move(0, .04, .12)], .05)
    out = [sculpt(cloud, ('#8d93cf', .75, 0, .05), 620, 34, tint=fade(-.1, .28, .6, 1.35)), bolt(.34, 'laterne', .05).move(.02, -.17, .03)]
    out += [sculpt(egg(.026, .05, .026).move(x, y, z), 'kristall', 40, 9) for x, y, z in ((-.17, -.14, .02), (-.1, -.25, -.05), (.17, -.13, -.03), (.2, -.27, .04))]
    out += [torus(.4, .024, 'messing', 36, 7).rot(90, 0, 0), torus(.4, .024, 'messing', 36, 7).rot(0, 0, 90), torus(.405, .03, 'gold', 36, 7).move(0, -.02, 0).scale(1, 1, 1)]
    out += [turn([(.0, -.52), (.27, -.52), (.28, -.48), (.16, -.43), (.1, -.38), (0, -.38)], 'messing', 26), sparkle(.12, 'kristall', .35).move(0, .47, 0), turn([(.05, .37), (.06, .4), (.03, .43)], 'gold', 12)]
    return out + around(sculpt(ball(.035).move(0, -.02, .405), 'kristall', 40, 9), 4, 45)


def doppel():
    def pawn(mat, light, trim):
        return [turn([(0, -.46), (.2, -.46), (.225, -.42), (.2, -.37)], trim, 22), turn([(.19, -.38), (.14, -.24), (.105, -.06), (.1, .02)], mat, 22, tint=fade(-.4, .1, .75, 1.05)), torus(.115, .03, trim, 22, 7).move(0, .03, 0),
                sculpt(ball(.17).move(0, .21, 0), mat, 260, 18, tint=fade(.05, .35, .85, 1.1)), sparkle(.075, light, .4).move(0, -.18, .135), sparkle(.05, light, .4).move(-.065, .24, .155), sparkle(.05, light, .4).move(.065, .24, .155)]
    ghost = ('#35d6ff', .15, 0, .3)
    return [p.move(-.15, 0, .1) for p in pawn('lila', 'abzeichen', 'gold')] + [p.move(.17, .05, -.12) for p in pawn(ghost, 'weiss', ghost)]


def rahmen(metal, glow):
    a, out = .66, []
    for s in (-1, 1):
        for u in (-1, 1):
            out += [sweep([(-a, s * a, u * a), (a, s * a, u * a)], .045, metal, 6), sweep([(s * a, -a, u * a), (s * a, a, u * a)], .045, metal, 6), sweep([(s * a, u * a, -a), (s * a, u * a, a)], .045, metal, 6)]
            out += [sculpt(ball(.088).move(s * a, u * a, w * a), metal, 60, 10) for w in (-1, 1)]
    return out


def boxstern():
    return [sparkle(.52, ('#ffd45c', .25, 0, .5), .36), sparkle(.32, ('#ff9f3a', .25, 0, .5), .5).rot(0, 0, 45), torus(.4, .03, 'gold', 28, 6).rot(90, 0, 0)]


def falschstern():
    """Der falsche Stern steht schief, glüht rot und hat böse Augen: auf den ersten Blick echt, auf den zweiten nicht."""
    eyes = [prism([(s * .03, .02), (s * .15, .1), (s * .13, -.02)], .22, 'schwarz').move(0, 0, 0) for s in (1, -1)]
    return [sparkle(.52, ('#ff4a4a', .25, 0, .45), .36).rot(0, 0, 22), sparkle(.32, ('#b02a6a', .25, 0, .3), .5).rot(0, 0, 67), torus(.4, .03, 'kupfer', 28, 6).rot(90, 0, 0)] + eyes


def juwel():
    """Edelstein zum Einsammeln: geschliffen, oben hell, unten tief."""
    return [facets(turn([(0, -.78), (.46, .1), (.33, .46), (0, .74)], ENERGIE, 6, 1, tint=fade(-.7, .6, .55, 1.3)), ENERGIE, 7), torus(.475, .03, 'gold', 6, 5).move(0, .1, 0)]


# ---------- der Sternwächter (Startampel und Rettung) und das Siegerpodest ----------
def waechter():
    body = egg(.8, .7, .74)
    out = [sculpt(body, 'creme', 900, 32, tint=fade(-.7, .3, .78, 1.02)), overlay(body, box((1.16, .56, 2), .24).move(0, .1, 1), 'glasdunkel', .02, .02, 420, 40), torus(.78, .06, 'gold', 36, 8).scale(1, 1, .93).move(0, -.16, 0)]
    for s in (1, -1):
        out += [sculpt(egg(.085, .13, .05).move(s * .22, .12, .735), 'kristall', 90, 14), sweep([(s * .68, .12, 0), (s * 1.0, .3, 0), (s * 1.24, .34, 0)], [.1, .07, .06], 'messing', 8), torus(.46, .07, 'nacht', 28, 8).move(s * 1.7, .38, 0),
                torus(.46, .03, 'gold', 28, 5).move(s * 1.7, .455, 0), sweep([(s * 1.22, .36, 0), (s * 2.18, .36, 0)], .035, 'messing', 5), sculpt(ball(.07).move(s * 1.7, .3, .53), 'kristall' if s > 0 else 'neonrot', 50, 9)]
    out += [sparkle(.17, 'abzeichen', .3).move(0, -.18, .745), sweep([(0, .66, 0), (0, .92, 0)], .03, 'messing', 6), sparkle(.24, 'laterne', .3).move(0, 1.1, 0), torus(.17, .03, 'gold', 20, 6).move(0, .68, 0)]
    return out + [turn([(.3, -.74), (.36, -.68), (.34, -.6)], 'messing', 22), turn([(0, -.76), (.26, -.75), (.31, -.72)], 'laterne', 20)]


def kralle():
    """Greifhaken unter dem Wächter, Ursprung am Gelenk."""
    return [sculpt(curve([(0, 0, 0), (.16, -.2, 0), (.1, -.42, 0), (-.06, -.46, 0)], [.06, .055, .045, .02]), 'messing', 220, 22), sculpt(ball(.08), 'gold', 60, 10)]


def tafel():
    """Tafel der Startampel, drei Fassungen für die Lampen (die Lampen selbst leuchten im Spiel)."""
    out = [block((1.9, .62, .16), 'nacht', .08).move(0, -1.66, 0), sweep([(-.5, -.62, 0), (-.5, -1.06, 0)], .03, 'messing', 5), sweep([(.5, -.62, 0), (.5, -1.06, 0)], .03, 'messing', 5)]
    out += [torus(.225, .035, 'gold', 24, 6).rot(90, 0, 0).move(x, -1.35, .09) for x in (-.6, 0, .6)]
    return out + [sweep([(-.93, y, .085), (.93, y, .085)], .02, 'gold', 5) for y in (-1.07, -1.63)]


STUFEN = ((0, 1.5, 'gelb', 'gold'), (3.4, 1.05, 'silber', 'silber'), (-3.4, .75, 'kupfer', 'kupfer'))      # x, Höhe (wie PODH im Spiel), Farbe, Kante


def podest():
    out = []
    for x, h, paint, edge in STUFEN:
        out += [block((3.1, h - .16, 3.1), 'nacht', .12).move(x, 0, 0), block((3.3, .2, 3.3), paint, .07).move(x, h - .2, 0), block((3.36, .16, 3.36), 'messing', .06).move(x, 0, 0)]
        for s in (1, -1):
            out += [sweep([(x + s * 1.5, .1, 1.5), (x + s * 1.5, h - .2, 1.5)], .07, edge, 8), sculpt(ball(.12).move(x + s * 1.5, h - .16, 1.5), 'kristall', 50, 9), sparkle(.24, 'abzeichen', .3).move(x + s * 1.12, h * .5, 1.56)]
        out.append(sweep([(x - 1.4, h - .24, 1.57), (x + 1.4, h - .24, 1.57)], .035, ('#7fe9ff', .3, 0, .8), 5))
    return out


MODELS = {'turbo': turbo, 'rakete': rakete, 'hammer': hammer, 'flasche': flasche, 'pfuetze': pfuetze, 'bombe': bombe, 'kaefer': kaefer, 'kaefer_fluegel': fluegel, 'ringkugel': ringkugel, 'ringkugel_ring': ringring,
          'spuerkugel': spuerkugel, 'drohne': drohne, 'drohne_rotor': rotor, 'greifarm': greifarm, 'greif_finger': finger, 'krone': krone, 'wetter': wetter, 'doppel': doppel,
          'box_rahmen': lambda: rahmen('gold', 'kristall'), 'box_stern': boxstern, 'falsch_rahmen': lambda: rahmen('kupfer', 'glut'), 'falsch_stern': falschstern, 'juwel': juwel,
          'waechter': waechter, 'waechter_kralle': kralle, 'waechter_tafel': tafel, 'podest': podest}
OPEN = ('box', 'falsch', 'juwel', 'pfuetze', 'kaefer_fluegel', 'drohne_rotor')          # ohne Ecken-Schatten: sie leuchten oder liegen frei

if __name__ == '__main__':
    names = sys.argv[1:] or list(MODELS)
    made = {}
    for name in names:
        parts = MODELS[name]()
        made[name] = parts if name.startswith(OPEN) else occlude(parts, .45)
    for name, parts in made.items():
        p = merge(parts)
        print('%-16s %5d Dreiecke  %s bis %s' % (name, len(p.f), p.v.min(0).round(2), p.v.max(0).round(2)))
    glb.save('/tmp/items.glb' if sys.argv[1:] else os.path.join(OUT, 'items.glb'), made)
