#!/usr/bin/env python3
"""Queen Sirin's sports car (Meshy/hand-made, 209k tris, meshopt + quantised) -> game model with separate wheels.
The design is NOT changed: the dense mesh is only rotated into the game frame (nose = +z), scaled, cut into body / 4 wheels / the car's own
steering wheel and decimated part by part (cut borders stay locked, so no cracks).  The gold rear lettering (own mesh, own material) is merged into the body.
usage: sirin_car.py <decoded.glb> <outdir> [diag_prefix]      decoded.glb = original after `gltf-transform copy` + `dequantize` (meshopt removed); writes sirin_lod0.glb, sirin_lod1.glb
Source stays untouched.  Texture: base colour only (like every game car), 2048 px (lod0) / 1024 px (lod1)."""
import sys, io, json, struct, os, ctypes
import numpy as np
from PIL import Image
sys.path.insert(0, __file__.rsplit('/', 1)[0])
import glbio, wheels as W
import meshoptimizer as mo
from meshoptimizer import simplifier as _sm
_f = _sm.lib.meshopt_simplifyWithAttributes
_f.restype = ctypes.c_size_t
_f.argtypes = [ctypes.c_void_p, ctypes.c_void_p, ctypes.c_size_t, ctypes.c_void_p, ctypes.c_size_t, ctypes.c_size_t, ctypes.c_void_p, ctypes.c_size_t, ctypes.c_void_p, ctypes.c_size_t, ctypes.c_void_p, ctypes.c_size_t, ctypes.c_float, ctypes.c_uint, ctypes.c_void_p]

S = 1.3                                              # working scale (tolerances below are for it, same as kart_split)
KS = float(os.environ.get('KS', 1.95))               # final scale
K = KS / S
HIP = tuple(float(x) for x in os.environ.get('HIP', '0.195,0.33,-0.17').split(','))   # driver node (working units): the left seat
src, dst = sys.argv[1], sys.argv[2]
diag = sys.argv[3] if len(sys.argv) > 3 else None

# ---------- load both meshes of the decoded file (float positions, node transforms applied)
d = open(src, 'rb').read(); L = struct.unpack('<I', d[12:16])[0]; J = json.loads(d[20:20 + L]); BIN = d[20 + L + 8:]
def acc(i):
    a = J['accessors'][i]; n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]; dt = {5126: '<f4', 5123: '<u2', 5125: '<u4'}[a['componentType']]
    bv = J['bufferViews'][a['bufferView']]; o = bv.get('byteOffset', 0) + a.get('byteOffset', 0); st = bv.get('byteStride', 0); sz = np.dtype(dt).itemsize * n
    if st and st != sz:     # interleaved (gltf-transform writes position/normal/uv in one view)
        return np.frombuffer(BIN, dtype=np.uint8, count=st * a['count'], offset=o).reshape(a['count'], st)[:, :sz].copy().view(dt).reshape(a['count'], n)
    return np.frombuffer(BIN, dtype=dt, count=a['count'] * n, offset=o).reshape(a['count'], n).copy()
def mesh(ni):
    nd = J['nodes'][ni]; p = J['meshes'][nd['mesh']]['primitives'][0]
    pos = acc(p['attributes']['POSITION']).astype(np.float64) * nd.get('scale', [1, 1, 1])[0] + np.array(nd.get('translation', [0, 0, 0]))
    nrm = acc(p['attributes']['NORMAL']).astype(np.float64)
    uv = acc(p['attributes']['TEXCOORD_0']).astype(np.float64) if 'TEXCOORD_0' in p['attributes'] else None
    return pos, nrm, uv, acc(p['indices']).astype(np.int64).reshape(-1, 3)
Q, N, UV, T = mesh(0)
lp, ln, _, lt = mesh(1)                                          # gold lettering
iv = J['bufferViews'][J['images'][0]['bufferView']]
img = Image.open(io.BytesIO(BIN[iv.get('byteOffset', 0):iv.get('byteOffset', 0) + iv['byteLength']])).convert('RGB')   # image 0 = base colour
tex = np.asarray(img.resize((2048, 2048), Image.LANCZOS)).astype(int)
gold = np.array([.93, .585, .235]) * 255
dist = np.abs(tex - gold).sum(2); gy, gx = np.unravel_index(np.argmin(dist), dist.shape)       # a gold texel of the car's own texture for the lettering
print('gold texel', gx, gy, tex[gy, gx])
guv = np.array([(gx + .5) / 2048, (gy + .5) / 2048])
ymin = Q[:, 1].min()
def frame(q, n):    # source frame: nose = -x, width = z, up = y  ->  game: nose = +z, width = x, ground y = 0
    return np.c_[q[:, 2], q[:, 1] - ymin, -q[:, 0]] * S, np.c_[n[:, 2], n[:, 1], -n[:, 0]]
P, NR = frame(Q, N); NR /= np.linalg.norm(NR, axis=1)[:, None]
LP, LN = frame(lp, ln); LN /= np.linalg.norm(LN, axis=1)[:, None]
hw = np.abs(P[:, 0]).max()
print('size (working units): length', np.ptp(P[:, 2]).round(3), 'width', np.ptp(P[:, 0]).round(3), 'height', np.ptp(P[:, 1]).round(3), 'hw', round(hw, 3))

# ---------- wheels (cylinder cut on the dense mesh); rim = inner part (keeps its alloy texture), tyre = outer ring (painted black by the shader)
wl = []
for nm, side, z in (('fl', 1, .66), ('fr', -1, .66), ('rl', 1, -.62), ('rr', -1, -.62)):
    w = W.fit_wheel(P, NR, side, z, .22, hw, {})
    w['name'] = nm; w['front'] = 1 if nm[0] == 'f' else 0
    wl.append(w)
    print(nm, [round(float(x), 3) for x in w['c']], 'R', round(float(w['R']), 3), 'x', round(float(w['xa']), 3), round(float(w['xb']), 3))
tc = P[T].mean(1)
own = -np.ones(len(T), int)
for k, w in enumerate(wl):
    cx, cy, cz = w['c']
    dd = np.hypot(P[:, 1] - cy, P[:, 2] - cz)
    ok = (dd < w['R'] * 1.04) & (P[:, 0] > w['xa'] - .01) & (P[:, 0] < w['xb'] + .01)
    own[ok[T].all(1) & (own == -1)] = k
print('wheel tris', [(w['name'], int((own == k).sum())) for k, w in enumerate(wl)])

# ---------- the car's own steering wheel: random circle search around the driver's seat (ring + spokes + hub)
HUB0 = np.array([.195, .49, .195])
region = (np.linalg.norm(P - HUB0, axis=1) < .3)
V = P[region]
def circ_score(c, t, R):
    nn = np.array([0, np.sin(t), -np.cos(t)]); dv = V - c; ax = dv @ nn; rad = np.linalg.norm(dv - np.outer(ax, nn), axis=1)
    return int((np.hypot(rad - R, ax) < .012).sum())
rng = np.random.default_rng(1)
best = (0, HUB0, .8, .15)
for _ in range(60000):
    c_ = HUB0 + np.array([rng.uniform(-.1, .1), rng.uniform(-.1, .1), rng.uniform(-.1, .1)]); t_ = np.radians(rng.uniform(10, 80)); R_ = rng.uniform(.07, .13)
    s_ = circ_score(c_, t_, R_)
    if s_ > best[0]: best = (s_, c_, t_, R_)
sc_, c, tilt, rr_ring = best
for _ in range(20000):
    c2, t2, R2 = c + rng.normal(0, .006, 3), tilt + rng.normal(0, .03), rr_ring + rng.normal(0, .003)
    s2 = circ_score(c2, t2, R2)
    if s2 >= sc_: sc_, c, tilt, rr_ring = s2, c2, t2, R2
nrm_f = np.array([0, np.sin(tilt), -np.cos(tilt)]); up_f = np.array([0, np.cos(tilt), np.sin(tilt)])
dv = P - c; axv = dv @ nrm_f; radv = np.linalg.norm(dv - np.outer(axv, nrm_f), axis=1)
inside = (radv < rr_ring + .02) & (axv > -.05) & (axv < .05)
srt = inside[T].all(1) & (own == -1)
print('steering wheel: tris', int(srt.sum()), 'centre', np.round(c, 3), 'tilt deg', round(float(np.degrees(tilt)), 1), 'ring radius', round(float(rr_ring), 3), 'votes', sc_)
if diag: np.savez(diag + '_own.npz', P=P, T=T, own=own, srt=srt)

# ---------- decimation (part by part; a part's border stays fixed)
def simp(pos, nrm, uv, idx, target, lock=True):
    if target >= len(idx): return pos, nrm, uv, idx
    A = np.ascontiguousarray(np.c_[nrm * .5, uv * 1.0], dtype=np.float32); w = np.ones(A.shape[1], np.float32)
    pf = np.ascontiguousarray(pos, dtype=np.float32); i_ = np.ascontiguousarray(idx.ravel(), dtype=np.uint32)
    dest = np.zeros(len(i_), np.uint32); lockv = np.zeros(len(pf), np.uint8)
    n = _f(dest.ctypes.data, i_.ctypes.data, len(i_), pf.ctypes.data, len(pf), pf.strides[0], A.ctypes.data, A.strides[0], w.ctypes.data, len(w), lockv.ctypes.data, target * 3, .5, 1 if lock else 0, None)
    print('   simplify', len(idx), '->', n // 3, 'target', target)
    ni = dest[:n].reshape(-1, 3); used = np.unique(ni); rm = -np.ones(len(pf), np.int64); rm[used] = np.arange(len(used))
    return pos[used], nrm[used], uv[used], rm[ni]
def part(tri_mask):
    pos, nrm, uv, idx = glbio.compact(P, NR, UV, T[tri_mask]); return pos, nrm, uv, idx
def build(lod):
    TB, TW, TL = (26000, 1500, 900) if lod == 0 else (9000, 500, 400)
    parts = []
    parts.append((0., simp(*part((own == -1) & ~srt), TB, False)))   # the wheel holes are hidden behind the tyres: no need to lock the border
    for k in range(4): parts.append((k + 1.5, simp(*part(own == k), TW)))
    lpos, lnrm, lidx = LP, LN, lt
    luv = np.tile(guv, (len(lpos), 1))
    kq = np.round(lpos / 1e-5).astype(np.int64); _, first, inv = np.unique(kq, axis=0, return_index=True, return_inverse=True); inv = inv.ravel()     # the lettering has split vertices: weld them or nothing can be collapsed
    wn = np.zeros((len(first), 3)); np.add.at(wn, inv, lnrm); wn /= np.maximum(np.linalg.norm(wn, axis=1), 1e-9)[:, None]
    pos_, nrm_, uv_, idx_ = glbio.compact(lpos[first], wn, luv[first], inv[lidx])
    parts.append((0., simp(pos_, nrm_, uv_, idx_, TL, False)))
    pos, nrm, uv, idx, wh = [], [], [], [], []; base = 0
    for tag, (p_, n_, u_, i_) in parts:
        pos.append(p_); nrm.append(n_); uv.append(u_); idx.append(i_ + base); wh.append(np.full(len(p_), tag, np.float32)); base += len(p_)
    sp_ = glbio.compact(P, NR, UV, T[srt]); sp_ = simp(*sp_, 700 if lod == 0 else 300)
    return pos, nrm, uv, idx, wh, sp_
for lod, px in ((0, 2048), (1, 1024)):
    pos, nrm, uv, idx, wh, (spp, spn, spu, spi) = build(lod)
    car = dict(name='body', pos=np.vstack(pos) * K, nrm=np.vstack(nrm), uv=np.vstack(uv), idx=np.vstack(idx), attrs={'_WHEEL': np.concatenate(wh)},
               extras=dict(car=1, wheels=[dict(n=w['name'], c=[round(float(x) * K, 4) for x in w['c']], r=round(float(w['R']) * K, 4), front=w['front'], tyre=[.09, .09, .09],
                                               w=[round(float(w['xa']) * K, 4), round(float(w['xb']) * K, 4)], rim=round(float(w['R']) * .7 * K, 4)) for w in wl]))
    d_ = spp - c
    loc = lambda v: np.c_[-v[:, 0], v @ up_f, v @ nrm_f]
    steer = dict(name='steer', pos=loc(d_) * K, nrm=loc(spn), uv=spu, idx=spi, attrs={'_WHEEL': np.full(len(d_), -1., np.float32)},
                 extras=dict(R=round(rr_ring * K, 4), c=[round((float(x) - h) * K, 4) for x, h in zip(c, HIP)], tilt=round(tilt, 4)))
    b = io.BytesIO(); img.resize((px, px), Image.LANCZOS).save(b, 'JPEG', quality=88)
    nodes = [car, steer, dict(name='driver', t=tuple(h * K for h in HIP)), dict(name='head', t=(HIP[0] * K, HIP[1] * K + .44, HIP[2] * K), parent='driver')]
    glbio.save('%s/sirin_lod%d.glb' % (dst, lod), nodes, b.getvalue(), rough=.62)
    print('lod', lod, 'tris', len(car['idx']), 'verts', len(car['pos']), 'steer tris', len(steer['idx']))
