#!/usr/bin/env python3
"""Straßenbeläge des Traumgipfels: kachelbare Bilder (8 x 8 m) mit passendem Relief.

    python3 tools/forge/surfaces.py [Name ...]      -> assets/tex/traum/<name>.webp und <name>_n.webp

Jeder Belag beschreibt Höhe (0..1) und Farbe je Bildpunkt; das Relief (Normal Map) kommt aus der Höhe.
"""
import os
import sys

import numpy as np
from PIL import Image

N = 1024
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'tex', 'traum')
Y, X = np.mgrid[0:N, 0:N] / N


def rgb(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float) / 255


def mix(a, b, t):
    return a + (b - a) * np.clip(t, 0, 1)[..., None]


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def noise(freq, seed, octaves=4):
    """Kachelbares weiches Rauschen 0..1."""
    out = np.zeros((N, N))
    amp, tot = 1., 0.
    for o in range(octaves):
        f = freq * 2 ** o
        g = np.random.default_rng(seed + o).random((f, f))
        x, y = X * f, Y * f
        xi, yi = x.astype(int), y.astype(int)
        u, v = x - xi, y - yi
        u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
        a, b, c, d = g[yi % f, xi % f], g[yi % f, (xi + 1) % f], g[(yi + 1) % f, xi % f], g[(yi + 1) % f, (xi + 1) % f]
        out += amp * ((a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v)
        tot += amp
        amp *= .5
    return out / tot


def stones(nx, ny, seed, jitter=.8, offset=0., warp=0.):
    """Steine auf einem lockeren Gitter: (Abstand zur Fuge, Nummer je Stein 0..1, zweite Zufallszahl)."""
    r = np.random.default_rng(seed)
    jx, jy, val, val2 = r.random((ny, nx)), r.random((ny, nx)), r.random((ny, nx)), r.random((ny, nx))
    x, y = X * nx, Y * ny
    if warp:
        x, y = x + (noise(6, seed + 50, 2) - .5) * warp, y + (noise(6, seed + 60, 2) - .5) * warp
    ci, cj = np.floor(x).astype(int), np.floor(y).astype(int)
    f1, f2 = np.full((N, N), 9.), np.full((N, N), 9.)
    ident, ident2 = np.zeros((N, N)), np.zeros((N, N))
    p1x = p1y = p2x = p2y = np.zeros((N, N))
    for dj in (-2, -1, 0, 1, 2):
        for di in (-2, -1, 0, 1, 2):
            a, b = ci + di, cj + dj
            shift = offset * (b % 2)
            px = a + .5 + shift + (jx[b % ny, a % nx] - .5) * jitter
            py = b + .5 + (jy[b % ny, a % nx] - .5) * jitter
            d = np.hypot(x - px, (y - py))
            n1, n2 = d < f1, (d >= f1) & (d < f2)
            p2x, p2y = np.where(n1, p1x, np.where(n2, px, p2x)), np.where(n1, p1y, np.where(n2, py, p2y))
            f2 = np.where(n1, f1, np.where(n2, d, f2))
            p1x, p1y = np.where(n1, px, p1x), np.where(n1, py, p1y)
            ident, ident2 = np.where(n1, val[b % ny, a % nx], ident), np.where(n1, val2[b % ny, a % nx], ident2)
            f1 = np.minimum(f1, d)
    # Abstand zur Mittellinie zwischen den beiden nächsten Punkten = Abstand zur Fuge
    gap = np.hypot(p2x - p1x, p2y - p1y) + 1e-6
    edge = ((x - (p1x + p2x) / 2) * (p1x - p2x) + (y - (p1y + p2y) / 2) * (p1y - p2y)) / gap
    return edge, ident, ident2


def ruts(lanes, wobble, seed):
    """Weiche Fahrrinnen längs der Strecke: (Tiefe 0..1, aufgeworfener Rand 0..1); lanes = ((Lage quer, halbe Breite), ...)."""
    deep, ridge = np.zeros((N, N)), np.zeros((N, N))
    for k, (lane, wide) in enumerate(lanes):
        bend = lane + .02 * np.sin(Y * 6.283 * (1 + k % 2) + k * 1.9) + (wobble - .5) * .03
        d = np.abs((X - bend + .5) % 1 - .5)
        press = smooth(.2, .75, noise(4, seed + k, 2))
        deep = np.maximum(deep, smooth(wide, wide * .2, d) * press)
        ridge = np.maximum(ridge, np.exp(-((d - wide * 1.25) / .011) ** 2) * press)
    return deep, ridge


def sparkle(cx, cy, r):
    """Vierzackiger Stern (0..1) bei cx, cy; kachelt."""
    dx, dy = np.abs((X - cx + .5) % 1 - .5) / r, np.abs((Y - cy + .5) % 1 - .5) / r
    return smooth(1.02, .86, np.sqrt(dx) + np.sqrt(dy))


def stern():
    e, a, b = stones(6, 6, 3, .75, warp=.12)
    n = noise(8, 7, 5)
    body = smooth(0, .09, e)
    col = mix(rgb('#39408f'), rgb('#4f4bb0'), a)
    col = mix(col, rgb('#2c3a86'), (b > .72) * .8)
    col = col * (.86 + .28 * n)[..., None]
    col = mix(rgb('#7f8be0') * np.ones((N, N, 1)), col, smooth(.0, .035, e))
    h = body * .6 + n * .08
    for cx, cy, r in ((.17, .23, .062), (.66, .12, .045), (.44, .58, .07), (.86, .71, .05), (.2, .83, .04)):
        s = sparkle(cx, cy, r)
        col = mix(col, rgb('#ffd98a'), s)
        h = h + s * .05
    return h, col


def weg():
    """Waldweg: glatt gefahrene Erde mit weichen Rinnen, eingesunkene Trittsteine, Kiesel und ein paar leuchtende Blütenblätter."""
    n, wind, f = noise(4, 21, 4), noise(2, 27, 2), noise(40, 24, 2)
    e, a, b = stones(8, 8, 25, .85, warp=.12)
    pe, pa, _ = stones(40, 40, 29, .95)
    r, _ = ruts(((.12, .040), (.30, .034), (.62, .040), (.80, .036)), n, 101)
    step = smooth(.05, .13, e) * smooth(.60, .66, a + (wind - .5) * .5)
    pebble = smooth(.06, .3, pe) * (pa > .86) * (1 - step)
    col = mix(rgb('#574b94'), rgb('#7f70bb'), smooth(.2, .8, n * .65 + wind * .35))
    col = col * (.95 + .1 * f)[..., None]
    col = mix(col, rgb('#463c80'), r * .5)
    col = mix(col, mix(rgb('#7f86c9'), rgb('#a39be0'), b), step * .85)
    col = mix(col, rgb('#a79bdc'), pebble * .7)
    height = .4 + n * .22 + f * .05 - r * .2 + step * .3 + pebble * .14
    rng = np.random.default_rng(33)
    for k in range(46):   # Blütenblätter der Leuchtpilze
        x, y, turn, size = rng.random(), rng.random(), rng.random() * 3.14, .006 + .005 * rng.random()
        dx, dy = (X - x + .5) % 1 - .5, (Y - y + .5) % 1 - .5
        u, v = dx * np.cos(turn) + dy * np.sin(turn), dy * np.cos(turn) - dx * np.sin(turn)
        leaf = smooth(1, .7, (u / size) ** 2 + (v / (size * .5)) ** 2)
        col = mix(col, rgb(('#8ff0ff', '#ff9ad0', '#d9c7ff')[k % 3]), leaf * .9)
    return height, col


def kristall():
    e, a, b = stones(7, 7, 31, .95, warp=.05)
    s, sa, _ = stones(22, 22, 35, 1.)
    n = noise(8, 33, 5)
    col = mix(rgb('#2b2c66'), rgb('#413f8c'), a) * (.8 + .4 * n)[..., None]
    shard = smooth(.02, .06, s) * (sa > .86) * smooth(.04, .1, e)
    col = mix(col, mix(rgb('#6ff2ff') * np.ones((N, N, 1)), rgb('#c79bff'), (sa * 57) % 1), shard * .85)
    col = mix(rgb('#1d1c48') * np.ones((N, N, 1)), col, smooth(0, .05, e))
    return smooth(0, .12, e) * .7 + shard * .25 + n * .1, col


def holz():
    rows = 14
    y = Y * rows
    j, v = np.floor(y).astype(int), y % 1
    r = np.random.default_rng(41)
    off, tone, tone2 = r.random(rows), r.random((rows, 3)), r.random((rows, 3))
    x = (X + off[j]) * 1.
    k = np.floor(x * 1.).astype(int) % 1
    u = (x * 1.) % 1
    part = (u * 2).astype(int) % 2
    t = tone[j, part + k]
    grain = noise(4, 43, 3)
    lines = .5 + .5 * np.sin((v * 7 + t * 9 + grain * 2.4 + np.sin(X * 6.283 * 3 + t * 20) * .2) * 6.283)
    edge = np.minimum(np.minimum(v, 1 - v) * .57, np.minimum((u * 2) % 1, 1 - (u * 2) % 1) * 4)
    col = mix(rgb('#8a5a5e'), rgb('#b27c68'), t)
    col = mix(col, rgb('#6e4a6c'), (tone2[j, part + k] > .7) * .5)
    col = col * (.82 + .2 * lines + .16 * grain)[..., None]
    col = mix(rgb('#2e2142') * np.ones((N, N, 1)), col, smooth(.0, .05, edge))
    nail = np.zeros((N, N))
    for du in (.03, .47):
        for dv in (.25, .75):
            nail = np.maximum(nail, smooth(.013, .009, np.hypot(((u * 2) % 1 - du * 2 + .5) % 1 / 2 - .25, (v - dv) / rows)))
    col = mix(col, rgb('#d8b46a'), nail)
    return smooth(0, .07, edge) * .7 + lines * .06 + nail * .12, col


def eis():
    e, a, _ = stones(4, 4, 51, .95, warp=.35)
    e2, _, _ = stones(9, 9, 55, 1., warp=.3)
    n, f = noise(5, 53, 5), noise(24, 57, 4)
    col = mix(rgb('#7fb6ee'), rgb('#a9d8ff'), n)
    col = mix(col, rgb('#6a9be0'), a * .5)
    crack = np.maximum(smooth(.03, .004, e), smooth(.018, .002, e2) * .6)
    snow = smooth(.56, .74, n * .6 + f * .4)
    col = mix(col, rgb('#ecf8ff'), np.maximum(crack * .85, snow))
    return .5 - crack * .3 + snow * .35 + f * .08, col


def schnee():
    """Festgefahrener Schnee: weiche Fahrrinnen längs der Strecke, an dünnen Stellen scheinen alte Pflastersteine durch."""
    n, f, wind = noise(5, 71, 5), noise(48, 74, 3), noise(3, 78, 2)
    e, a, _ = stones(26, 26, 88, .7, warp=.2)
    deep, ridge = ruts(((.10, .034), (.22, .030), (.45, .036), (.57, .030), (.79, .034), (.91, .028)), n, 90)
    tread = .5 + .5 * np.sin((Y * 72 + np.abs(X * 20 % 1 - .5) * 2.4) * 6.283)
    thin = smooth(.60, .74, noise(4, 81, 5) + deep * .12)
    stone = thin * smooth(.02, .16, e)
    col = mix(rgb('#9aa8de'), rgb('#cfd9f8'), smooth(.25, .75, n * .7 + wind * .3))
    col = col * (.92 + .14 * f)[..., None]
    col = mix(col, rgb('#8391d2'), deep * (.55 + .2 * tread))
    col = mix(col, rgb('#eef3ff'), ridge * .55)
    col = mix(col, mix(rgb('#6d66aa'), rgb('#857cc0'), a), stone * .75)
    col = mix(col, rgb('#ffffff'), (noise(200, 85, 1) > .985) * .8)
    return .5 + n * .25 + f * .12 + ridge * .16 - deep * (.22 + .06 * tread) - thin * .1 + stone * .14, col


def pflaster():
    e, a, b = stones(18, 24, 61, .42, offset=.5)
    n, f = noise(6, 63, 4), noise(80, 65, 2)
    dome = smooth(0, .3, e)
    col = mix(rgb('#7b72a8'), rgb('#a89bc4'), a)
    col = mix(col, rgb('#c2a3a8'), (b > .74) * .7)
    col = mix(col, rgb('#5f6aa8'), (b < .18) * .7)
    col = col * (.72 + .3 * dome + .1 * f + .1 * n)[..., None]
    col = mix(rgb('#33335f') * np.ones((N, N, 1)), col, smooth(.015, .08, e))
    return dome * .9 + f * .05, col


def normal(h, strength):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * strength
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * strength
    ln = np.sqrt(dx * dx + dy * dy + 1)
    return np.stack([-dx / ln, dy / ln, 1 / ln], -1) * .5 + .5


LOOKS = {'stern': (stern, 5), 'weg': (weg, 5), 'kristall': (kristall, 6), 'holz': (holz, 6), 'eis': (eis, 4), 'schnee': (schnee, 5), 'pflaster': (pflaster, 7)}

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name in sys.argv[1:] or LOOKS:
        make, strength = LOOKS[name]
        h, col = make()
        im = Image.fromarray((np.clip(col, 0, 1) * 255).astype(np.uint8))
        im.save('%s/%s.webp' % (OUT, name), quality=74, method=5)
        nm = Image.fromarray((np.clip(normal(h, strength), 0, 1) * 255).astype(np.uint8)).resize((512, 512), Image.LANCZOS)
        nm.save('%s/%s_n.webp' % (OUT, name), quality=80, method=5)
        print(name, *(os.path.getsize('%s/%s%s.webp' % (OUT, name, s)) // 1024 for s in ('', '_n')), 'KB')
