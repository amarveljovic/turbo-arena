"""Die zehn Sternenwerk-Fahrer: gleiche Sprache (runde Spielzeugformen, Rennanzug, Messing, Funkelstern, ein Leuchtakzent), je eigene Figur.

    python3 tools/forge/fahrer.py [Name ...]     -> assets/models/fahrer/<name>.glb

Jede Funktion liefert (Skelett, Körperteile, Gesicht). near = Detailstufe; die ferne Stufe hat kein bewegtes Gesicht.
Kopfteile werden in Kopf-Koordinaten gebaut (Ursprung = Kopfknochen) und mit on_head() aufgesetzt.
"""
import os
import sys
import time

import numpy as np

import glb
from figure import MORPHS, Face, Rig, body_shape, emblem, fluff, layer, limbs, overlay, skin, skin_by, surface, swing, torso, tuft
from kit import crystal, fade, sparkle, star_part
from mesh import block, occlude, prism, sculpt, sweep, turn
from shapes import ball, box, curve, cyl, egg, lathe, plate, ring, rod, star, star_points, union

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'models', 'fahrer')


def on_head(rig, parts, bone='Head'):
    return skin([p.move(*rig.at['Head']) for p in parts], bone)


def goggles(head, y, x, r, tilt, near, rim='messing', lens='kristall', strap='schwarz'):
    """Fliegerbrille auf der Stirn: zwei Gläser, Steg, Band um den Kopf."""
    out = []
    z = float(surface(head, 0, y))
    for s in (1, -1):
        zz = float(surface(head, s * x, y))
        a = turn([(r * .8, -.012), (r * 1.1, -.012), (r * 1.18, .012), (r * 1.04, .036), (r * .86, .038), (r * .84, .02)], rim, 18 if near else 8, 40)
        b = turn([(r * .86, .016), (r * .55, .029), (0, .034)], lens, 16 if near else 8, 60)
        out += [p.rot(90 - tilt, s * 20, 0).move(s * x, y, zz - .004) for p in (a, b)]
    out.append(sculpt(rod((-x * .45, y, z + .02), (x * .45, y, z + .02), .015), rim, 60, 14))
    slab = box((2, r * .8, 2), .01).rot(-tilt * .5, 0, 0).move(0, y, 0)
    out.append(overlay(head, slab, strap, .011, .012, 500 if near else 110, 44 if near else 22))
    return out


def belt(rig, shape, near, mat=('#6b3f35', .6, 0, 0), y=.1, buckle='abzeichen'):
    """Gürtel mit Funkelstern-Schnalle: trägt jeder Fahrer."""
    out = [overlay(shape, box((1, .055, 1), .005).move(0, y, 0), mat, .012, .01, 260 if near else 60, 40 if near else 20)]
    if near:
        z = float(surface(shape, 0, y))
        out += [prism(star_points(4, .05, .02), .03, buckle, .006).move(0, y, z + .012)]
    return skin(out, 'Hips')


def ears(rig, shape, names, fur, inner, near, inner_shape, tip=None):
    """Ohrenpaar aus der linken Ohrform (Kopf-Koordinaten); schwingt an eigenen Knochen."""
    out = []
    for s, n in zip((1, -1), names):
        m = (lambda q: q) if s > 0 else (lambda q: q.flip())
        parts = [sculpt(shape, fur, 260 if near else 60, 32 if near else 16)]
        if tip is not None:
            parts.append(overlay(shape, tip[0], tip[1], .006, .01, 130 if near else 40, 26 if near else 14))
        if near:
            parts.append(overlay(shape, inner_shape, inner, .005, .014, 150, 30))
        out += on_head(rig, [m(p) for p in parts], n)
    return out


def tail(rig, points, radii, mat, near, tip=None, stripes=None, tris=460):
    """Schweif an drei Schwing-Knochen."""
    c = curve([np.array(p, float) for p in points], radii, 16)
    parts = [sculpt(c, mat, tris if near else tris // 4, 38 if near else 18)]
    for region, m in ([tip] if tip else []) + (stripes or []):
        parts.append(overlay(c, region, m, .007, .012, 170 if near else 44, 30 if near else 14))
    return swing(rig, parts, ['X_Schweif1', 'X_Schweif2', 'X_Schweif3'], .8)


def tail_bones(rig, points):
    a, b, c = points
    return rig.extra('X_Schweif1', 'Hips', *a).extra('X_Schweif2', 'X_Schweif1', *b).extra('X_Schweif3', 'X_Schweif2', *c)


def shoulder_pads(rig, mat, r, near, trim=None, up=.02):
    out = []
    for s, n in ((1, 'LeftArm'), (-1, 'RightArm')):
        a = rig.at[n]
        cap = ball(r).move(*a).meet(box((1, 1, 1)).move(0, a[1] + .5 - up, 0), .02)
        out += skin([sculpt(cap, mat, 150 if near else 40, 22 if near else 12)], n)
        if trim and near:
            out += skin([overlay(ball(r).move(*a), box((1, .018, 1), .004).move(0, a[1] + .012 - up, 0), trim, .007, .006, 130, 26)], n)
    return out


def scarf(rig, mat, near, dark=None):
    """Halstuch mit zwei wehenden Enden (X_Schal1, X_Schal2)."""
    y = rig.at['neck'][1]
    out = skin([sculpt(ring(.125, .05, .042).rot(8, 0, 0).move(0, y - .01, .01).rough(lambda p: .007 * np.sin(np.arctan2(p[:, 2], p[:, 0]) * 9 + p[:, 1] * 30), .01), mat, 380 if near else 80, 36 if near else 18)], 'Spine')
    for s, l in ((.4, 1.), (-.5, .8)):
        band = curve([(.05 * s, y, -.12), (.1 * s, y - .02, -.24 * l), (.12 * s, y - .05, -.4 * l), (.17 * s, y - .02, -.55 * l)], [.035, .05, .06, .035], 10).scale(1, .34, 1)
        band = curve([(.05 * s, 0, -.12), (.1 * s, -.02, -.24 * l), (.12 * s, -.05, -.4 * l), (.17 * s, -.02, -.55 * l)], [.035, .05, .06, .035], 10).scale(1, .34, 1).move(0, y, 0)
        out += swing(rig, [sculpt(band, dark or mat, 150 if near else 40, 26 if near else 14)], ['X_Schal1', 'X_Schal2'], .8)
    return out


def scarf_bones(rig):
    y = rig.at['neck'][1]
    return rig.extra('X_Schal1', 'Spine', 0, y, -.12).extra('X_Schal2', 'X_Schal1', 0, y - .03, -.3)


# ---------- Fenn, der Fuchs: Rallye-Pilot mit Fliegerbrille ----------
def fenn(near):
    rig = tail_bones(Rig().extra('X_Ohr_L', 'Head', .17, .98, .0).extra('X_Ohr_R', 'Head', -.17, .98, .0), [(0, .02, -.16), (.1, .18, -.34), (.16, .46, -.4)])
    fur, cream, dark = ('#f08a3c', .75, 0, 0), ('#fff0d8', .8, 0, 0), ('#4a2b3a', .8, 0, 0)
    k = egg(.3, .28, .27).move(0, .25, .02).blend(egg(.17, .12, .18).move(.17, .14, .06).pair(), .12).blend(egg(.105, .075, .15).move(0, .135, .25), .11)
    mask = egg(.2, .17, .4).move(.24, .06, .2).pair().blend(egg(.13, .1, .5).move(0, .085, .3), .07)
    out = on_head(rig, [sculpt(k, fur, 1500 if near else 300, 54 if near else 26, tint=fade(-.05, .5, .92, 1.06)), overlay(k, mask, cream, .008, .02, 620 if near else 120, 56 if near else 26),
                        sculpt(egg(.042, .032, .034).move(0, .195, .385), ('#2a1830', .15, 0, 0), 90 if near else 30, 16)] + goggles(k, .46, .095, .068, 40, near))
    e = egg(.115, .22, .055).move(0, .12, 0).meet(plate([(-.13, -.06), (.13, -.06), (.02, .33), (-.02, .33)], .3, .05), .04).rot(-6, -22, -17).move(.175, .38, .0)
    out += ears(rig, e, ('X_Ohr_L', 'X_Ohr_R'), fur, cream, near, egg(.066, .15, .07).rot(-6, -22, -17).move(.19, .49, .06), (box((.6, .3, .6)).move(0, .76, 0), dark))
    if near:
        out += on_head(rig, [tuft([(x, .5, .02), (x * 1.5, .58, .06), (x * 1.5 + .02, .61, .13)], .034, .006, fur, 70) for x in (-.05, 0, .055)])
    t = body_shape(rig, .195, .15)
    blue = ('#2f5fd0', .5, 0, 0)
    out += torso(rig, t, blue, near, neck=fur) + skin([fluff((0, .5, .0), .135, .066, 11, cream, near, 1)], 'Spine') + belt(rig, t, near)
    if near:
        out += skin([overlay(t, box((.026, .5, .4), .005).move(0, .3, .2), 'gold', .006, .006, 90, 26), emblem(t, .09, .37, .042), overlay(t, box((.4, .05, 1), .01).move(-.2, .33, .52).rot(0, 0, -8), 'orange', .006, .01, 90, 28)], 'Spine01')
    out += limbs(rig, blue, ('#7a4a3a', .6, 0, 0), ('#544a86', .7, 0, 0), ('#7a4a3a', .55, 0, 0), near=near)
    out += tail(rig, [(0, .0, -.12), (.05, .08, -.26), (.12, .24, -.36), (.18, .44, -.4), (.18, .62, -.34)], [.05, .1, .145, .135, .02], fur, near, (box((1, .4, 1), .02).move(0, .7, -.3), cream))
    y = rig.at['Head'][1]
    face = Face((k | layer(k, mask, .008, .02)).move(*rig.at['Head']), (.112, y + .285, .07, .086), '#2f9c62', '#e57f33', (dark, .028, .06, .016), (y + .088, .06, .5), turn_out=16, near=near)
    return rig, out, face.parts


# ---------- Zapp, der Bildschirm-Roboter ----------
def zapp(near):
    rig = Rig(wide=.95).extra('X_Antenne', 'Head', 0, 1.08, -.02)
    y = rig.at['Head'][1]
    k = box((.62, .47, .44), .13).move(0, .26, .02)
    glass = box((.5, .35, .3), .1).move(0, .26, .12)
    shell = k.carve(box((.53, .38, .2), .1).move(0, .26, .27), .02)
    parts = [sculpt(shell, 'gelb', 1300 if near else 280, 50 if near else 24, tint=fade(0, .5, .88, 1.05)), sculpt(glass, ('#10142e', .06, .2, .03), 420 if near else 90, 34 if near else 18),
             sculpt(cyl(.085, .1, .02).move(0, -.0, .0), 'eisen', 110 if near else 40, 18)]
    for s in (1, -1):   # Drehknöpfe an den Seiten
        parts += [p.rot(0, 0, -s * 90).move(s * .305, .26, .0) for p in (turn([(.095, 0), (.1, .012), (.09, .035), (.05, .04), (0, .04)], 'schwarz', 16 if near else 8), turn([(.052, .035), (.056, .05), (.035, .062), (0, .064)], 'kristall', 12 if near else 6))]
    if near:
        parts += [block((.05, .02, .24), 'schwarz', .006).move(-.2 + .1 * i, .487, -.03) for i in range(5)] + [overlay(k, box((2, .03, 2), .006).move(0, .085, 0), 'messing', .006, .006, 300, 50)]
    out = on_head(rig, parts)
    bolt = [(-.02, 0), (.05, .1), (.015, .1), (.075, .235), (-.05, .085), (-.01, .085), (-.06, 0)]
    out += skin([prism([(a * 1.35, b * 1.35) for a, b in bolt], .05, 'sternlicht', .01).move(0, y + .5, -.0), turn([(.05, 0), (.045, .03), (0, .034)], 'messing', 12 if near else 6).move(0, y + .485, -.0)], 'X_Antenne')
    t = box((.36, .36, .27), .09).move(0, .3, 0).blend(egg(.16, .1, .14).move(0, .06, 0), .05)
    out += torso(rig, t, 'gelb', near, 620) + belt(rig, t, near, 'schwarz', .13)
    if near:
        out += skin([p.move(0, .33, .125) for p in (turn([(.0, 0), (.075, 0), (.08, .016), (.066, .024), (.062, .01), (0, .01)], 'messing', 18).rot(90, 0, 0), sparkle(.055, 'kristall', .5).move(0, 0, .014))], 'Spine01')
        out += skin([overlay(t, box((.05, .4, 1), .01).move(s * .13, .3, 0), 'schwarz', .005, .008, 120, 30) for s in (1, -1)], 'Spine01')
        out += skin([sculpt(ring(.09, .02).move(0, .5, 0), 'messing', 120, 26)], 'Spine')
    out += limbs(rig, 'schwarz', 'gelb', 'schwarz', 'gelb', (.052, .046), (.062, .054), near, 1.08, 1.08) + shoulder_pads(rig, 'gelb', .092, near, 'messing')
    if near:
        for n in ('Left', 'Right'):
            out += skin([turn([(.066, 0), (.05, .024), (0, .03)], 'gelb', 14).rot(38, 0, 0).move(*(rig.at[n + 'Leg'] + [0, .045, .03]))], n + 'Leg')
    face = Face(glass.move(*rig.at['Head']), (.115, y + .29, .058, .07), '#7df6ff', brow=None, mouth=(y + .15, .08, .3), style='led', near=near)
    return rig, out, face.parts


# ---------- Orbi, der Sternenreisende: drei Fühleraugen-Antennen, Ringkragen, Raumanzug ----------
def orbi(near):
    rig = Rig(wide=.92, tall=.94).extra('X_Fuehler_L', 'Head', .1, 1.0, .0).extra('X_Fuehler_R', 'Head', -.1, 1.0, .0)
    skinc, light = ('#a06bf0', .5, 0, .02), ('#d9b8ff', .5, 0, .02)
    k = egg(.3, .27, .27).move(0, .3, .02).blend(egg(.22, .16, .2).move(0, .12, .04), .14)
    spots = [ball(r).move(x, yy, z) for x, yy, z, r in ((.2, .47, .1, .05), (.13, .53, .05, .035), (-.22, .45, .08, .042), (-.25, .33, -.12, .06), (.26, .3, -.1, .05), (-.08, .5, -.18, .06), (.1, .42, -.24, .05))]
    parts = [sculpt(k, skinc, 1300 if near else 280, 50 if near else 24, tint=fade(0, .55, .9, 1.12))]
    if near:
        parts += [overlay(k, union(spots), light, .004, .01, 360, 60)]
        parts += [sculpt(egg(.02, .012, .012).move(s * .022, .19, .275), ('#5a2fa0', .5, 0, 0), 24, 8) for s in (1, -1)]
    out = on_head(rig, parts)
    for s, n in ((1, 'X_Fuehler_L'), (-1, 'X_Fuehler_R')):
        out += on_head(rig, [sweep([(s * .1, .54, .02), (s * .13, .66, .02), (s * .2, .76, .05)], [.026, .018, .014], skinc, 7 if near else 4), sculpt(ball(.052).move(s * .215, .79, .06), 'neongruen', 160 if near else 40, 18 if near else 10)], n)
    t = body_shape(rig, .185, .15).blend(egg(.17, .13, .16).move(0, .16, .03), .08)
    suit, lime = ('#f4f1ff', .4, 0, 0), ('#8be04e', .4, 0, 0)
    out += torso(rig, t, suit, near, neck=skinc) + belt(rig, t, near, lime, .1)
    collar = [sculpt(ring(.155, .034, .03).move(0, .485, .01), 'messing', 340 if near else 80, 36 if near else 18)]
    if near:
        collar += [turn([(.017, 0), (.012, .014), (0, .016)], 'kristall', 8).rot(90, 0, 0).rot(0, a, 0).move(np.sin(np.radians(a)) * .185, .485, .01 + np.cos(np.radians(a)) * .185) for a in range(0, 360, 45)]
        out += skin([p.move(0, .33, float(surface(t, 0, .33)) - .008) for p in (block((.15, .1, .03), 'nacht', .012).move(0, -.05, .008), sparkle(.034, 'kristall', .5).move(-.035, 0, .026), turn([(.013, 0), (.01, .012), (0, .013)], 'neonrot', 8).rot(90, 0, 0).move(.03, .018, .024), turn([(.013, 0), (.01, .012), (0, .013)], 'laterne', 8).rot(90, 0, 0).move(.03, -.018, .024))], 'Spine01')
        out += skin([sculpt(box((.24, .3, .12), .05).move(0, .33, -.17), suit, 180, 26), sculpt(rod((.06, .23, -.24), (.06, .43, -.24), .04).pair(), lime, 200, 26)], 'Spine01')
    out += skin(collar, 'Spine')
    out += limbs(rig, suit, lime, suit, lime, (.066, .056), (.082, .06), near, 1.05, 1.12)
    y = rig.at['Head'][1]
    face = Face(k.move(*rig.at['Head']), (.118, y + .3, .082, .102), '#33c96b', '#8d55e6', (('#6a35c0', .5, 0, 0), .024, .055, .014), (y + .11, .075, .42), turn_out=16, iris_r=.8, near=near)
    return rig, out, face.parts


# ---------- Basalt, der Lavagolem ----------
def basalt(near):
    rig = Rig(wide=1.28, tall=1.04, reach=1.12)
    rock, dark, lava = ('#5a5f8c', .85, 0, 0), ('#3a3e66', .88, 0, 0), ('#ff8a2e', .4, 0, .95)
    chip = lambda f, a: (lambda p: a * (np.abs(np.sin(p[:, 0] * f + 1.3) + np.sin(p[:, 1] * f * 1.1 + .4) + np.sin(p[:, 2] * f * .9)) - 1))
    k = box((.56, .4, .46), .15).move(0, .3, .0).blend(box((.5, .2, .42), .09).move(0, .12, .07), .06).rough(chip(13, .009), .02)
    brow = rod((-.19, .425, .2), (.19, .425, .2), .05).blend(rod((-.19, .425, .2), (-.24, .4, .1), .05, .04), .03).blend(rod((.19, .425, .2), (.24, .4, .1), .05, .04), .03)
    parts = [sculpt(k, rock, 1300 if near else 280, 50 if near else 24, tint=fade(0, .55, .78, 1.15)), sculpt(brow.rough(chip(17, .006), .01), dark, 300 if near else 70, 32 if near else 16)]
    # Risse mit Glut und Kristallkamm
    cracks = [[(-.28, .16, .16), (-.24, .26, .2), (-.28, .34, .1), (-.2, .46, .06), (-.24, .5, -.08)], [(.18, .06, .26), (.25, .16, .2), (.23, .26, .2), (.28, .36, .06), (.22, .48, .0)], [(.0, .5, .1), (-.05, .5, .18), (.04, .46, .23)], [(-.1, .5, -.16), (.02, .4, -.24), (-.08, .28, -.24), (.06, .14, -.22)], [(.2, .42, -.14), (.27, .3, -.12), (.2, .2, -.2)]]
    if near:
        parts += [overlay(k, union([curve(c, .026, 9) for c in cracks]), lava, .004, .006, 460, 72)]
    parts += [crystal(h, r, 'glut', (a, b), i).move(x, .44, z) for i, (x, z, h, r, a, b) in enumerate(((0, -.02, .26, .055, -8, 0), (.1, -.05, .19, .045, -10, -22), (-.1, -.05, .2, .045, -10, 24), (.0, -.14, .2, .05, -34, 4)))]
    out = on_head(rig, parts)
    t = box((.46, .36, .34), .13).move(0, .36, 0).blend(box((.36, .22, .3), .1).move(0, .08, 0), .08).rough(chip(12, .009), .02)
    out += torso(rig, t, rock, near, 900, neck=dark) + belt(rig, t, near, ('#7a3f2c', .6, 0, 0), .11)
    if near:
        tc = [[(-.2, .5, .1), (-.1, .42, .2), (-.16, .32, .18), (-.06, .22, .2)], [(.18, .24, .14), (.1, .3, .2), (.19, .4, .14)], [(-.1, .5, -.16), (0, .4, -.2), (-.06, .28, -.18), (.08, .2, -.16)]]
        out += skin([overlay(t, union([curve(c, .027, 9) for c in tc]), lava, .004, .006, 360, 64), emblem(t, 0, .42, .06)], 'Spine01')
        for s in (1, -1):   # Schultergurte
            out += skin([overlay(t, box((.05, 1, 1), .01).rot(0, 0, s * 14).move(s * .11, .35, 0), ('#7a3f2c', .6, 0, 0), .012, .01, 160, 34)], 'Spine01')
    out += limbs(rig, rock, dark, dark, ('#7a3f2c', .6, 0, 0), (.092, .078), (.1, .07), near, 1.42, 1.34, fingers=3, sole='eisen')
    out += shoulder_pads(rig, dark, .135, near, None, .05)
    for s, n in ((1, 'LeftArm'), (-1, 'RightArm')):
        out += skin([crystal(.17, .042, 'glut', (0, -s * 18), 7).move(*(rig.at[n] + [s * .02, .08, 0])), crystal(.12, .034, 'glut', (18, -s * 34), 8).move(*(rig.at[n] + [s * .06, .06, .03]))], n)
    y = rig.at['Head'][1]
    face = Face(k.move(*rig.at['Head']), (.125, y + .305, .064, .066), '#ff9a2e', '#4a4f7c', None, (y + .125, .12, .06), turn_out=8, line='#2a1420', white='#ffe9c0', iris_r=.7, near=near)
    if near:   # zwei Hauer am Unterkiefer
        out += on_head(rig, [sculpt(rod((s * .085, .095, .275), (s * .088, .15, .295), .022, .006), ('#ffe9c0', .4, 0, 0), 50, 12) for s in (1, -1)])
    return rig, out, face.parts


# ---------- Nori, der Tiefsee-Krake: Taucherbrille, Schwimmweste, Tentakel ----------
def tentacle(points, radii, mat, near, suckers='creme', side=(0, -1, 0), tris=200):
    c = curve([np.array(p, float) for p in points], radii, 12)
    out = [sculpt(c, mat, tris if near else 50, 30 if near else 14)]
    if near:
        p = np.array(points, float)
        for t in np.linspace(.25, .92, 5):
            i = min(int(t * (len(p) - 1)), len(p) - 2)
            u = t * (len(p) - 1) - i
            q, r = p[i] * (1 - u) + p[i + 1] * u, np.interp(t, np.linspace(0, 1, len(radii)), radii)
            out.append(sculpt(ball(r * .42).scale(1, 1, 1).move(*(q + np.array(side) * r * .82)), suckers, 24, 8))
    return out


def nori(near):
    rig = Rig(wide=.95, tall=.92)
    y = rig.at['Head'][1]
    for i, (a, l) in enumerate(((58, 1), (-58, 1), (125, 1.05), (-125, 1.05))):
        d = np.array([np.sin(np.radians(a)), 0, np.cos(np.radians(a))])
        rig.extra('X_Arm%d_1' % i, 'Head', *(d * .2 + [0, y + .1, 0])).extra('X_Arm%d_2' % i, 'X_Arm%d_1' % i, *(d * .36 * l + [0, y - .02, 0]))
    teal, light = ('#16b3a3', .38, 0, .02), ('#8ff0d6', .4, 0, .04)
    k = egg(.29, .29, .28).move(0, .33, .0).blend(egg(.25, .23, .26).move(0, .45, -.15), .14).blend(egg(.24, .12, .22).move(0, .12, .02), .12)
    spots = [ball(r).move(a, b, c) for a, b, c, r in ((.17, .58, .0, .055), (.05, .66, -.1, .07), (-.12, .62, -.04, .05), (-.2, .5, -.14, .06), (.22, .46, -.2, .07), (-.04, .56, -.32, .08), (.12, .4, -.36, .05), (-.25, .36, .0, .035), (.27, .34, -.03, .04))]
    parts = [sculpt(k, teal, 1300 if near else 280, 50 if near else 24, tint=fade(0, .65, .86, 1.12))]
    if near:
        parts.append(overlay(k, union(spots), light, .004, .01, 460, 64))
    out = on_head(rig, parts + goggles(k, .5, .1, .078, 24, near, lens='laterne', strap=('#7a4a3a', .6, 0, 0)))
    for i, a in enumerate((58, -58, 125, -125)):
        d, l = np.array([np.sin(np.radians(a)), 0, np.cos(np.radians(a))]), 1 if i < 2 else 1.1
        pts = [d * .17 + [0, .1, 0], d * .27 * l + [0, .03, 0], d * .37 * l + [0, .0, 0], d * .45 * l + [0, .07, 0], d * .42 * l + [0, .14, 0]]
        out += swing(rig, [p.move(*rig.at['Head']) for p in tentacle(pts, [.075, .066, .052, .036, .018], teal, near)], ['X_Arm%d_1' % i, 'X_Arm%d_2' % i], .8)
    t = body_shape(rig, .185, .15)
    vest = ('#ff7a2e', .5, 0, 0)
    out += torso(rig, t, ('#1d3f7a', .55, 0, 0), near, neck=teal) + belt(rig, t, near, ('#7a4a3a', .6, 0, 0), .09)
    v = t.grow(.034).meet(box((1, .27, 1), .05).move(0, .32, 0), .03).carve(box((.07, 1, 1), .02).move(0, .3, .5), .02)
    out += skin([sculpt(v, vest, 520 if near else 110, 40 if near else 20)], 'Spine01')
    if near:
        out += skin([overlay(v, box((2, .034, 2), .006).move(0, yy, 0), 'creme', .005, .006, 240, 46) for yy in (.27, .37)] + [emblem(v, -.1, .32, .04)], 'Spine01')
        out += skin([sculpt(ring(.12, .03, .026).move(0, .46, .01), 'messing', 220, 28)], 'Spine')
    out += limbs(rig, teal, teal, ('#1d3f7a', .55, 0, 0), 'gummihell', (.062, .05), (.08, .058), near, 1.05, 1.1)
    face = Face(k.move(*rig.at['Head']), (.118, y + .27, .08, .094), '#f08a2e', '#129a8d', None, (y + .1, .07, .36), turn_out=18, iris_r=.78, pupil='slit' if False else 'round', near=near)
    return rig, out, face.parts


# ---------- Vela, die Nachtfalterin: Flauschkragen, Federfühler, Flügel mit Leuchtaugen ----------
def vela(near):
    rig = Rig(wide=.9, tall=.96).extra('X_Fuehler_L', 'Head', .07, 1.05, .04).extra('X_Fuehler_R', 'Head', -.07, 1.05, .04)
    y = rig.at['Head'][1]
    for s, n in ((1, 'L'), (-1, 'R')):
        rig.extra('X_Fluegel_' + n, 'Spine', s * .06, .36, -.16)
    fur, cream, wing = ('#8d6fe8', .8, 0, 0), ('#fff0e2', .85, 0, .02), ('#5a3fc4', .5, 0, .03)
    k = egg(.28, .265, .26).move(0, .27, .02).blend(egg(.16, .1, .14).move(.14, .14, .08).pair(), .1)
    face_patch = egg(.23, .2, .3).move(0, .2, .26)
    parts = [sculpt(k, fur, 1300 if near else 280, 50 if near else 24, tint=fade(0, .55, .9, 1.1)), overlay(k, face_patch, cream, .006, .03, 420 if near else 90, 46 if near else 22)]
    top = union([ball(.075).move(a, .5 + b, c) for a, b, c in ((0, .03, .1), (.08, .0, .06), (-.08, .0, .06), (0, .05, 0), (.09, 0, -.05), (-.09, 0, -.05), (0, .02, -.1))], .05)
    parts.append(sculpt(top.rough(lambda p: .007 * np.sin(p[:, 0] * 50) * np.sin(p[:, 2] * 46 + p[:, 1] * 30), .01), cream, 360 if near else 80, 34 if near else 16))
    out = on_head(rig, parts)
    for s, n in ((1, 'X_Fuehler_L'), (-1, 'X_Fuehler_R')):   # gefiederte Fühler
        line = np.array([(s * .07, .5, .05), (s * .14, .64, .1), (s * .25, .74, .13), (s * .37, .77, .12)])
        a = [sweep(line, [.016, .013, .01, .006], 'gold', 6 if near else 4)]
        for t in np.linspace(.3, .97, 8 if near else 4):
            i = min(int(t * 3), 2)
            q = line[i] * (1 - t * 3 + i) + line[i + 1] * (t * 3 - i)
            d = line[i + 1] - line[i]
            d /= np.linalg.norm(d)
            up = np.array([-d[1] * s, abs(d[0]), 0.])
            l = .075 * np.sin(np.pi * (t * .8 + .15))
            for e in (1, -1):
                a.append(sweep([q, q + (up * e + d * .5) * l], [.009, .004], cream, 4))
        out += on_head(rig, a, n)
    t = body_shape(rig, .175, .14)
    out += torso(rig, t, ('#3d2f8f', .5, 0, 0), near, neck=fur) + belt(rig, t, near, 'gold', .09, 'kristallpink') + skin([fluff((0, .475, -.0), .13, .078, 12, cream, near, 4, .95, 520)], 'Spine')
    if near:
        out += skin([emblem(t, 0, .27, .05, 'kristallpink')] + [overlay(t, box((.022, .5, 1), .005).rot(0, 0, s * 10).move(s * .1, .25, .3), 'gold', .005, .006, 80, 26) for s in (1, -1)], 'Spine01')
    # Flügel wie ein Umhang: oben groß, unten klein, mit leuchtenden Augenflecken
    up_w = [(0, 0), (.1, .16), (.32, .34), (.56, .4), (.6, .28), (.5, .08), (.34, -.1), (.12, -.12)]
    lo_w = [(0, -.04), (.16, -.08), (.36, -.16), (.42, -.34), (.3, -.5), (.18, -.4), (.05, -.2)]
    for s, n in ((1, 'X_Fluegel_L'), (-1, 'X_Fluegel_R')):
        w = []
        for pts, z, eye in ((up_w, 0, (.4, .2, .085)), (lo_w, -.025, (.27, -.29, .065))):
            q = curve_poly(pts, 3 if near else 1)
            w += [prism(q, .018, wing, .006).move(0, 0, z), prism(shrink(q, .8), .026, ('#8a62f0', .45, 0, .1), .004).move(0, 0, z), prism(shrink(q, .8, True), .032, ('#4a2fb0', .5, 0, .03), .003).scale(.9).move(.03, .0, z)]
            a, b, r = eye
            for rr, m, th in ((r, 'gold', .042), (r * .78, ('#1c1550', .5, 0, 0), .05), (r * .56, 'kristall', .058)):
                w.append(prism([(np.cos(g) * rr, np.sin(g) * rr) for g in np.linspace(0, 2 * np.pi, 14 if near else 7, endpoint=False)], th, m, .004).move(a, b, z))
        w = [p.rot(0, 34, 0).move(.05, .36, -.17) for p in w]
        out += skin([p if s > 0 else p.flip() for p in w], n)
    out += limbs(rig, ('#3d2f8f', .5, 0, 0), cream, ('#3d2f8f', .5, 0, 0), ('#c9a4ff', .5, 0, 0), (.055, .046), (.072, .056), near, .98, 1.02)
    face = Face((k | layer(k, face_patch, .006, .03)).move(*rig.at['Head']), (.108, y + .245, .078, .1), '#b04df0', '#7a5ad8', ('#4a2fb0', .024, .05, .012), (y + .092, .05, .5), turn_out=15, lashes=True, iris_r=.82, near=near)
    return rig, out, face.parts


def curve_poly(pts, n):
    """Weicher Umriss durch die Punkte eines Vielecks."""
    p = np.array(pts, float)
    if n < 2:
        return p
    out = []
    for i in range(len(p)):
        a, b, c, d = p[i - 1], p[i], p[(i + 1) % len(p)], p[(i + 2) % len(p)]
        for u in np.arange(n) / n:
            out.append(.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    return np.array(out)


def shrink(p, k, root=False):
    """Umriss verkleinern: um die Mitte oder (root) zum Ansatz hin."""
    p = np.asarray(p, float)
    c = p[0] if root else p.mean(0)
    return c + (p - c) * k


# ---------- Kobalt, der Sternenritter: Helm mit Leuchtvisier, Federbusch, Schulterplatten ----------
def kobalt(near):
    rig = Rig(wide=1.08).extra('X_Feder1', 'Head', 0, 1.06, -.04).extra('X_Feder2', 'X_Feder1', 0, 1.2, -.24)
    y = rig.at['Head'][1]
    steel, orange = ('#3358d6', .32, .35, 0), ('#ff8a2b', .4, 0, 0)
    k = egg(.29, .3, .28).move(0, .28, .0).meet(box((.6, .56, .6), .16).move(0, .27, 0), .06).blend(box((.3, .16, .12), .05).move(0, .1, .19), .06)
    visor = box((.46, .135, .4), .055).move(0, .315, .2)
    slot = k.grow(-.02).meet(visor.grow(.012), .01)
    parts = [sculpt(k.carve(visor, .02), steel, 1500 if near else 300, 54 if near else 26, tint=fade(0, .55, .82, 1.1)), sculpt(slot, ('#0e1230', .1, .1, .02), 260 if near else 70, 36 if near else 18)]
    if near:
        parts += [overlay(k, visor.grow(.03) - visor.grow(.004), 'messing', .012, .006, 420, 60), overlay(k, box((.045, 1, 1), .01).move(0, .45, 0) - visor.grow(.03), 'messing', .012, .008, 320, 50)]
        parts += [sculpt(box((.012, .07, .05), .005).move(a, .13, .235), 'schwarz', 24, 10) for a in (-.075, -.04, 0, .04, .075)]
        parts += [p.rot(0, 0, -s * 90).move(s * .275, .31, -.02) for s in (1, -1) for p in (turn([(.07, 0), (.072, .015), (.05, .03), (0, .034)], 'messing', 14), turn([(.026, .03), (.02, .045), (0, .048)], 'kristall', 8))]
    parts.append(sculpt(cyl(.1, .1, .02).move(0, .01, 0), 'eisen', 100 if near else 36, 18))
    out = on_head(rig, parts)
    plume = curve([(0, .52, .03), (0, .64, -.03), (0, .67, -.18), (0, .56, -.33), (0, .4, -.4)], [.03, .07, .085, .07, .015], 14).scale(.72, 1, 1)
    out += swing(rig, [p.move(*rig.at['Head']) for p in ([sculpt(plume.rough(lambda p: .008 * np.sin(p[:, 2] * 60 + p[:, 1] * 40), .01), orange, 420 if near else 90, 36 if near else 18), sculpt(cyl(.04, .07, .015).move(0, .55, .02), 'messing', 80 if near else 30, 16)])], ['X_Feder1', 'X_Feder2'], .9)
    t = body_shape(rig, .2, .155)
    out += torso(rig, t, ('#232a63', .5, 0, 0), near, neck='eisen') + belt(rig, t, near, 'messing', .1, 'kristall')
    plate_ = t.grow(.026).meet(box((.6, .3, 1), .08).move(0, .36, 0), .03)
    out += skin([sculpt(plate_, steel, 560 if near else 120, 42 if near else 20)], 'Spine01')
    if near:
        out += skin([overlay(plate_, box((.6, .028, 1), .005).move(0, .235, 0), 'messing', .006, .006, 200, 40), emblem(plate_, 0, .37, .062, 'kristall')], 'Spine01')
        out += skin([sculpt(ring(.115, .03, .03).move(0, .5, .0), 'messing', 220, 28)], 'Spine')
    out += limbs(rig, ('#232a63', .5, 0, 0), steel, ('#232a63', .5, 0, 0), steel, (.064, .054), (.08, .06), near, 1.14, 1.12, sole='eisen') + shoulder_pads(rig, orange, .128, near, 'messing', .03)
    if near:
        for n in ('Left', 'Right'):
            out += skin([sculpt(ball(.072).move(*(rig.at[n + 'Leg'] + [0, .012, .02])).meet(box((1, 1, 1)).move(0, rig.at[n + 'Leg'][1] + .5, 0), .02), steel, 110, 18)], n + 'Leg')
    face = Face(slot.move(*rig.at['Head']), (.105, y + .315, .046, .042), '#7df6ff', brow=None, mouth=None, style='led', near=near)
    return rig, out, face.parts


# ---------- Knospa, der Blütendino: Blattkragen, Knospe, Rankenschweif ----------
def knospa(near):
    rig = tail_bones(Rig(wide=.96).extra('X_Knospe', 'Head', 0, 1.06, -.02), [(0, .02, -.16), (-.08, .1, -.36), (-.16, .3, -.48)])
    y = rig.at['Head'][1]
    green, pale, petal = ('#4fbf63', .6, 0, 0), ('#e9f7b8', .65, 0, 0), ('#ff6fb0', .5, 0, .04)
    k = egg(.26, .25, .25).move(0, .28, -.0).blend(egg(.2, .135, .2).move(0, .15, .16), .1).blend(ball(.075).move(.12, .41, .1).pair(), .06)
    jaw = egg(.22, .1, .34).move(0, .05, .18)
    parts = [sculpt(k, green, 1400 if near else 290, 52 if near else 25, tint=fade(0, .55, .86, 1.12)), overlay(k, jaw, pale, .006, .02, 300 if near else 70, 40 if near else 20)]
    spots = [ball(r).move(a, b, c) for a, b, c, r in ((.2, .4, .06, .04), (.24, .3, .06, .03), (-.21, .42, .02, .045), (-.23, .28, .08, .026), (.0, .53, -.06, .06), (.12, .5, -.12, .045))]
    if near:
        parts += [overlay(k, union(spots), ('#2f9a58', .6, 0, 0), .003, .01, 260, 60)] + [sculpt(egg(.02, .014, .014).move(s * .055, .215, .33), ('#2c6e44', .5, 0, 0), 24, 8) for s in (1, -1)]
    out = on_head(rig, parts)
    n = 9
    for i in range(n):   # Blütenkragen hinter dem Kopf
        a = np.radians(-128 + 256 * i / (n - 1))
        p = egg(.105, .165, .034).move(0, .17, 0).rot(-16, 0, 0)
        big = 1.0 if i % 2 else 1.14
        q = sculpt(p.scale(big), petal if i % 2 else ('#ff94c8', .5, 0, .04), 120 if near else 34, 22 if near else 12, tint=lambda v: .72 + .5 * np.clip(v[:, 1] / .3, 0, 1))
        out += on_head(rig, [q.move(0, .15, 0).rot(0, 0, -np.degrees(a)).move(0, .24, -.1 - .02 * (i % 2))])
    bud = [sculpt(egg(.07, .1, .07).move(0, .1, 0).rough(lambda p: .007 * np.sin(np.arctan2(p[:, 2], p[:, 0]) * 5 + p[:, 1] * 26), .01), petal, 200 if near else 50, 22 if near else 12), sculpt(ball(.026).move(0, .2, 0), 'sternlicht', 50 if near else 20, 10)]
    for a in (30, 150, 270):
        bud.append(sculpt(egg(.05, .012, .1).move(0, 0, .1).rot(-26, a, 0), ('#2f9a58', .6, 0, 0), 70 if near else 24, 16 if near else 10).move(0, .03, 0))
    out += skin([p.rot(-10, 0, 0).move(0, y + .5, -.02) for p in bud], 'X_Knospe')
    t = body_shape(rig, .19, .155)
    out += torso(rig, t, pale, near, neck=green)
    dungaree = t.grow(.014).meet(box((1, .4, 1), .06).move(0, .08, 0), .02) | t.grow(.014).meet(box((.2, .2, 1), .03).move(0, .3, .5), .02)
    olive = ('#7a5ad0', .65, 0, 0)
    out += skin([sculpt(dungaree, olive, 520 if near else 110, 42 if near else 20)], ['Hips', 'Spine02', 'Spine01'], rig) + belt(rig, t, near, ('#5a3f9e', .6, 0, 0), .09)
    if near:
        out += skin([overlay(t, box((.045, .5, 1), .01).move(s * .085, .42, 0), olive, .014, .01, 170, 34) for s in (1, -1)] + [emblem(dungaree, 0, .31, .045)], 'Spine01')
        out += skin([p.move(0, .36, float(surface(t, s * .085, .37)) + .012) for s in (1, -1) for p in [turn([(.02, 0), (.016, .012), (0, .014)], 'messing', 8).rot(90, 0, 0).move(s * .085, 0, 0)]], 'Spine01')
    out += limbs(rig, green, petal, olive, ('#4a8f3f', .6, 0, 0), (.062, .054), (.084, .06), near, 1.04, 1.1)
    out += tail(rig, [(0, .02, -.12), (-.04, .03, -.26), (-.1, .12, -.4), (-.17, .28, -.48), (-.16, .46, -.46)], [.095, .085, .062, .042, .025], green, near)
    leaf = [sculpt(egg(.075, .15, .022).move(0, .12, 0).rot(-20, 0, s * 38), ('#2f9a58', .6, 0, 0), 90 if near else 26, 18 if near else 10).move(-.16, .46, -.46) for s in (1, -1)] + [sculpt(ball(.04).move(-.16, .49, -.46), petal, 60 if near else 20, 12)]
    out += skin(leaf, 'X_Schweif3')
    face = Face((k | layer(k, jaw, .006, .02)).move(*rig.at['Head']), (.115, y + .36, .064, .076), '#f0b02e', '#3fa957', None, (y + .125, .11, .5), turn_out=18, iris_r=.78, near=near)
    return rig, out, face.parts


# ---------- Riff, der Manta: breite Flossen, Leuchtpunkte, roter Rennanzug ----------
def riff(near):
    rig = tail_bones(Rig(), [(0, .9, -.24), (0, .78, -.46), (.02, .7, -.7)])
    rig.parent['X_Schweif1'] = 'Head'
    y = rig.at['Head'][1]
    rig.extra('X_Flosse_L', 'Head', .24, y + .31, -.04).extra('X_Flosse_R', 'Head', -.24, y + .31, -.04)
    back, belly, red = ('#2470d8', .35, 0, .02), ('#eefaff', .45, 0, .02), ('#e2334a', .4, 0, 0)
    fin = egg(.3, .055, .23).move(.28, .0, -.05).blend(egg(.14, .036, .11).move(.52, -.01, -.16), .14).rot(8, 0, 3).move(.06, .3, -.0)
    k = egg(.27, .25, .25).move(0, .26, .02).blend(fin.pair(), .16).blend(rod((.11, .44, .14), (.13, .5, .24), .046, .03).pair(), .07)
    p = sculpt(k, back, 2000 if near else 380, 78 if near else 34, tint=fade(0, .6, .85, 1.12))
    lap = lambda s: (lambda v: np.clip((v[:, 0] * s - .2) / .16, 0, 1))
    out = skin_by(p.move(*rig.at['Head']), {'Head': None, 'X_Flosse_L': lap(1), 'X_Flosse_R': lap(-1)})
    under = egg(.25, .24, .36).move(0, .12, .2)
    low = [overlay(k, under, belly, .006, .02, 420 if near else 90, 44 if near else 22)]
    if near:
        low.append(overlay(k, union([ball(r).move(a, b, c) for a, b, c, r in ((.0, .5, .1, .03), (.07, .5, .0, .036), (-.07, .5, -.0, .036), (.0, .48, -.12, .04), (.12, .46, -.12, .028), (-.12, .46, -.12, .028))]), 'kristall', .003, .008, 260, 60))
    out += on_head(rig, low)
    if near:
        for s, n in ((1, 'X_Flosse_L'), (-1, 'X_Flosse_R')):
            out += on_head(rig, [overlay(k, union([ball(r).move(s * a, b, c) for a, b, c, r in ((.34, .38, -.0, .034), (.44, .38, -.07, .03), (.3, .38, -.14, .028), (.54, .36, -.16, .024))]), 'kristall', .003, .008, 160, 70)], n)
    out += swing(rig, [sculpt(curve([(0, .32, -.18), (0, .22, -.38), (.01, .13, -.6), (.03, .13, -.84)], [.07, .036, .022, .008], 12).move(*rig.at['Head']), back, 200 if near else 50, 34 if near else 16)], ['X_Schweif1', 'X_Schweif2', 'X_Schweif3'], .8)
    t = body_shape(rig, .195, .15)
    out += torso(rig, t, red, near, neck=back) + belt(rig, t, near, 'schwarz', .1)
    if near:
        out += skin([overlay(t, box((.05, .7, 1), .01).move(s * .07, .3, 0), 'creme', .004, .008, 170, 34) for s in (1, -1)] + [emblem(t, 0, .36, .05)], 'Spine01')
    out += skin([sculpt(ring(.115, .034, .034).move(0, .5, .005), 'schwarz', 200 if near else 50, 26 if near else 14)], 'Spine')
    out += limbs(rig, red, back, red, 'creme', (.062, .052), (.08, .058), near, 1.05, 1.1)
    face = Face((k | layer(k, under, .006, .02)).move(*rig.at['Head']), (.132, y + .27, .074, .09), '#1c9ff0', '#1f62c4', None, (y + .095, .085, .42), turn_out=20, iris_r=.8, near=near)
    return rig, out, face.parts


# ---------- Miso, der Waschbär: Stirnband, wehender Schal, Ringelschweif ----------
def miso(near):
    rig = scarf_bones(tail_bones(Rig(wide=.97).extra('X_Ohr_L', 'Head', .17, .98, .0).extra('X_Ohr_R', 'Head', -.17, .98, .0), [(0, .02, -.16), (-.1, .16, -.34), (-.18, .42, -.42)]))
    y = rig.at['Head'][1]
    fur, dark, cream = ('#9a9ec2', .8, 0, 0), ('#38365a', .8, 0, 0), ('#fff3e2', .8, 0, 0)
    k = egg(.3, .26, .26).move(0, .25, .01).blend(egg(.15, .11, .15).move(.19, .15, .04).pair(), .1).blend(egg(.1, .072, .13).move(0, .14, .24), .1)
    mask = egg(.14, .085, .4).rot(0, 0, -16).move(.15, .25, .2).pair()
    muzzle = egg(.13, .1, .4).move(0, .09, .3).blend(egg(.1, .05, .4).rot(0, 0, 24).move(.17, .37, .2).pair(), .02)
    out = on_head(rig, [sculpt(k, fur, 1500 if near else 300, 54 if near else 26, tint=fade(-.05, .5, .88, 1.08)), overlay(k, mask, dark, .006, .016, 520 if near else 110, 54 if near else 26), overlay(k, muzzle, cream, .009, .016, 460 if near else 100, 50 if near else 24),
                        sculpt(egg(.04, .03, .032).move(0, .195, .355), ('#2a1830', .15, 0, 0), 90 if near else 30, 16), overlay(k, box((2, .07, 2), .01).rot(-14, 0, 0).move(0, .44, 0), 'rot', .014, .012, 520 if near else 110, 46 if near else 22)])
    if near:
        out += on_head(rig, [emblem(k.grow(.014), 0, .455, .044)] + [p for s in (1, -1) for p in [tuft([(s * .03, .42, -.24), (s * .08, .39, -.36), (s * .1, .33, -.45)], .03, .022, 'rot', 70)]])
    e = egg(.1, .13, .05).move(0, .07, 0).rot(-6, -22, -26).move(.19, .4, -.0)
    out += ears(rig, e, ('X_Ohr_L', 'X_Ohr_R'), dark, cream, near, egg(.058, .08, .07).rot(-6, -22, -26).move(.22, .47, .05))
    t = body_shape(rig, .195, .155)
    coat = ('#8a5a3c', .65, 0, 0)
    out += torso(rig, t, coat, near, neck=fur) + belt(rig, t, near, dark, .1) + scarf(rig, ('#e2334a', .7, 0, 0), near, ('#c22a42', .7, 0, 0))
    if near:
        out += skin([overlay(t, box((.024, .5, .4), .005).move(0, .28, .2), cream, .008, .006, 90, 26)] + [turn([(.018, 0), (.014, .012), (0, .014)], 'messing', 8).rot(90, 0, 0).move(.05, yy, float(surface(t, .05, yy)) + .002) for yy in (.2, .28, .36)] + [overlay(t, box((.1, .075, 1), .01).move(-.1, .22, .5), ('#6d432b', .65, 0, 0), .01, .01, 80, 24)], 'Spine01')
    out += limbs(rig, coat, 'rot', ('#4a4a78', .7, 0, 0), ('#6d432b', .6, 0, 0), near=near)
    pts = [(0, .0, -.12), (-.05, .06, -.26), (-.12, .2, -.37), (-.18, .4, -.42), (-.17, .58, -.36)]
    out += tail(rig, pts, [.05, .1, .125, .12, .03], fur, near, None, [(ball(.1).move(*p) if False else box((.6, .075, .6), .01).rot(a, 0, 14).move(*p), dark) for p, a in (((-.05, .07, -.27), 60), ((-.11, .19, -.36), 38), ((-.16, .33, -.41), 16), ((-.18, .48, -.41), -8))], 460)
    face = Face((k | layer(k, mask, .006, .016) | layer(k, muzzle, .009, .016)).move(*rig.at['Head']), (.112, y + .275, .066, .078), '#c98a2e', '#4a476e', None, (y + .09, .055, .5), turn_out=16, near=near)
    return rig, out, face.parts


RIDERS = {'fenn': fenn, 'orbi': orbi, 'basalt': basalt, 'nori': nori, 'vela': vela, 'kobalt': kobalt, 'knospa': knospa, 'riff': riff, 'miso': miso, 'zapp': zapp}


def build(name, folder=OUT):
    t = time.time()
    rig, body, face = RIDERS[name](True)
    occlude(body, .62, .3, rays=22)
    _, far, far_face = RIDERS[name](False)
    occlude(far, .5, .3, rays=10)
    os.makedirs(folder, exist_ok=True)
    glb.figure('%s/%s.glb' % (folder, name), rig, body, face, far + far_face, MORPHS)
    print('   %.1f s' % (time.time() - t))


if __name__ == '__main__':
    for n in sys.argv[1:] or RIDERS:
        build(n)
