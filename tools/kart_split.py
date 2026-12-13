#!/usr/bin/env python3
"""AyVe's new kart (Meshy 25k 'Stylized Race Kart') -> game model with separate wheels.
The geometry is NOT changed: only rotated into the game frame (nose = +z, x = left/right, ground y = 0), scaled, and
the triangles of each wheel (tyre, rim, hub) are cut out so the game can spin and steer them (vertex attribute _WHEEL = k+1).
The car's own steering wheel is cut out as a second mesh (node 'steer', pivot at its centre) so the rig can turn it.
usage: kart_split.py <meshy.glb> <outdir> [diag_prefix]     writes ayvek_lod0.glb, ayvek_lod1.glb
Source stays untouched.  Texture: base colour only (like every game car), 2048 px (lod0) / 1024 px (lod1)."""
import sys, io, json
import numpy as np
from PIL import Image
sys.path.insert(0, __file__.rsplit('/', 1)[0])
import glbio, wheels as W

S = 1.3                                   # working scale (all tolerances below are for it)
import os
K = float(os.environ.get('KS', 1.5)) / S   # final scale: the cockpit has to hold AyVe (old car: length 2.6 at skin scale 1.2)
src, dst = sys.argv[1], sys.argv[2]
diag = sys.argv[3] if len(sys.argv) > 3 else None
g = glbio.load(src)
Q, N, UV, T = g['pos'], g['nrm'], g['uv'], g['idx']
# Meshy frame: nose = -x, width = z, up = y  ->  game frame: nose = +z, width = x
P = np.c_[Q[:, 2], Q[:, 1] - Q[:, 1].min(), -Q[:, 0]] * S
NR = np.c_[N[:, 2], N[:, 1], -N[:, 0]]
NR /= np.linalg.norm(NR, axis=1)[:, None]
hw = np.abs(P[:, 0]).max()
wl = []
for nm, side, z in (('fl', 1, .6), ('fr', -1, .6), ('rl', 1, -.75), ('rr', -1, -.75)):
    w = W.fit_wheel(P, NR, side, z, .26, hw, {})
    w['name'] = nm; w['front'] = 1 if nm[0] == 'f' else 0
    wl.append(w)
tc = P[T].mean(1)
tex = np.asarray(Image.open(io.BytesIO(g['img'])).convert('RGB').resize((2048, 2048), Image.LANCZOS)).astype(int)
uvc = UV[T].mean(1)
col = tex[np.clip((uvc[:, 1] % 1 * 2047).astype(int), 0, 2047), np.clip((uvc[:, 0] % 1 * 2047).astype(int), 0, 2047)]
sat = (col.max(1) - col.min(1)) > 55          # red / yellow / tan paint: fender and trim, not tyre or white wall
own = -np.ones(len(T), int)
for k, w in enumerate(wl):
    cx, cy, cz = w['c']
    d = np.hypot(P[:, 1] - cy, P[:, 2] - cz)
    ok = (d < w['R'] * 1.03) & (P[:, 0] > w['xa'] - .01) & (P[:, 0] < w['xb'] + .02)
    td = np.hypot(tc[:, 1] - cy, tc[:, 2] - cz)
    own[ok[T].all(1) & ~(sat & (td > .5 * w['R'])) & (own == -1)] = k
print('wheel tris', [(w['name'], int((own == k).sum()), [round(float(x), 3) for x in w['c']], round(float(w['R']), 3)) for k, w in enumerate(wl)])
if diag:
    np.savez(diag + '_own.npz', P=P, T=T, own=own)


# --- the car's own steering wheel (ring + spokes + hub, not the column): cut out as its own mesh so it can turn with the rider's hands.
# Found by a small random search: the dark tube vertices around the dashboard that lie on one circle (centre, tilt, radius).
HUB0 = np.array([0, .77, -.03])
cand = ((np.linalg.norm(P - HUB0, axis=1)[T] < .3).all(1)) & (col.sum(1) < 300) & (own == -1)
V = P[np.unique(T[cand])]


def circ_score(c, t, R):
    nn = np.array([0, np.sin(t), -np.cos(t)]); dv = V - c; ax = dv @ nn; rad = np.linalg.norm(dv - np.outer(ax, nn), axis=1)
    return int((np.hypot(rad - R, ax) < .022).sum())


rng = np.random.default_rng(1)
best = (0, HUB0, .8, .15)
for _ in range(60000):
    c_ = HUB0 + np.array([rng.uniform(-.12, .12), rng.uniform(-.1, .1), rng.uniform(-.12, .12)]); t_ = np.radians(rng.uniform(15, 75)); R_ = rng.uniform(.1, .21)
    s_ = circ_score(c_, t_, R_)
    if s_ > best[0]: best = (s_, c_, t_, R_)
sc_, c, tilt, rr_ring = best
for _ in range(20000):
    c2, t2, R2 = c + rng.normal(0, .01, 3), tilt + rng.normal(0, .03), rr_ring + rng.normal(0, .004)
    s2 = circ_score(c2, t2, R2)
    if s2 >= sc_: sc_, c, tilt, rr_ring = s2, c2, t2, R2
nrm_f = np.array([0, np.sin(tilt), -np.cos(tilt)]); up_f = np.array([0, np.cos(tilt), np.sin(tilt)])
dv = P - c; axv = dv @ nrm_f; radv = np.linalg.norm(dv - np.outer(axv, nrm_f), axis=1)
inside = (radv < rr_ring + .06) & (axv > -.075) & (axv < .075)
srt = inside[T].all(1) & (own == -1)
tcd = tc - c; tax = tcd @ nrm_f; trad = np.linalg.norm(tcd - np.outer(tax, nrm_f), axis=1)
srt |= (np.abs(trad - rr_ring) < .075) & (np.abs(tax) < .1) & (col.sum(1) < 300) & (own == -1) & (tc[:, 2] > -.29)     # thin slivers of the black tube
print('steering wheel: tris', int(srt.sum()), 'centre', np.round(c, 3), 'tilt deg', round(float(np.degrees(tilt)), 1), 'ring radius', round(float(rr_ring), 3), 'votes', sc_)
if diag: np.savez(diag + '_steer.npz', srt=srt)


def part(name, tri_mask, wheel=None):
    tri = T[tri_mask]
    pos, nrm, uv, idx = glbio.compact(P, NR, UV, tri)
    return dict(name=name, pos=pos, nrm=nrm, uv=uv, idx=idx)


# merge body + 4 wheels into ONE mesh (one draw call); wheel vertices are duplicated so they never share with the body
pos, nrm, uv, idx, wh = [], [], [], [], []
base = 0
# wheels: the rim (hub plate with slots, inside .6 R) keeps its texture, the tyre (outside) is tagged _WHEEL = k+1.5 so the game paints it black with tread lugs
groups = [(own == -1, 0.)] + [(own == k, k + 1.5) for k in range(4)]   # the shader paints everything outside .66 R black (smooth circle, no jagged triangle edge)
for m_, tag in groups:
    p = part('x', m_ & ~srt)
    pos.append(p['pos']); nrm.append(p['nrm']); uv.append(p['uv']); idx.append(p['idx'] + base); wh.append(np.full(len(p['pos']), tag, np.float32)); base += len(p['pos'])
HIP = (0., .62, -.22)                                  # driver node: where the rider's hip sits (seat)
car = dict(name='body', pos=np.vstack(pos) * K, nrm=np.vstack(nrm), uv=np.vstack(uv), idx=np.vstack(idx), attrs={'_WHEEL': np.concatenate(wh)},
           extras=dict(car=1, wheels=[dict(n=w['name'], c=[round(float(x) * K, 4) for x in w['c']], r=round(float(w['R']) * K, 4), front=w['front'], tyre=[.09, .09, .09],
                                           w=[round(float(w['xa']) * K, 4), round(float(w['xb']) * K, 4)], rim=round(float(w['R']) * .6 * K, 4)) for w in wl]))
# steering wheel mesh in the rig's wheel frame: local x = driver's right (= -x of the car), y = up in the face, z = face normal (to the driver)
sp = P[np.unique(T[srt])]
sp_all = part('x', srt)
d_ = sp_all['pos'] - c
loc = lambda v: np.c_[-v[:, 0], v @ up_f, v @ nrm_f]
steer = dict(name='steer', pos=loc(d_) * K, nrm=loc(sp_all['nrm']), uv=sp_all['uv'], idx=sp_all['idx'], attrs={'_WHEEL': np.full(len(d_), -1., np.float32)},
             extras=dict(R=round(rr_ring * K, 4), c=[round((float(x) - h) * K, 4) for x, h in zip(c, HIP)], tilt=round(tilt, 4)))
im = Image.open(io.BytesIO(g['img'])).convert('RGB')
for lod, px in ((0, 2048), (1, 1024)):
    b = io.BytesIO(); im.resize((px, px), Image.LANCZOS).save(b, 'JPEG', quality=88)
    parts = [car, steer, dict(name='driver', t=tuple(h * K for h in HIP)), dict(name='head', t=(HIP[0] * K, HIP[1] * K + .44, HIP[2] * K), parent='driver')]
    glbio.save('%s/ayvek_lod%d.glb' % (dst, lod), parts, b.getvalue(), rough=.62)
    print('lod', lod, len(car['idx']), 'tris', len(car['pos']), 'verts', len(b.getvalue()) // 1024, 'KB tex')
