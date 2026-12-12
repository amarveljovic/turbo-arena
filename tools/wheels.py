#!/usr/bin/env python3
"""Give the fused rider models wheels that can turn, steer and spring.

The Meshy models are one fused mesh (a soup of small unconnected patches).  For every wheel this tool
  1. finds the wheel near a measured axle position (Hough search for the tread: the only surface there whose
     normals point straight away from the axle; the wheel must stand on the ground),
  2. takes the wheel's triangles off the body (position decides; a fender sitting right on the tyre is kept on the
     body by its colour),
  3. keeps the original rim / spokes and rebuilds the tyre as a clean, round lathe ring (the fused tyres are
     cracked, slightly out of round and partly missing under fenders).
The result is again ONE mesh (one draw call).  A vertex attribute `_WHEEL` says what a vertex belongs to:
  0 = body, k = rim of wheel k (1..4), k+0.5 = rebuilt tyre of wheel k.
The node's `extras.wheels` lists centre, radius, tyre colour and front flag; the game turns the wheels in the vertex shader.

usage: wheels.py <srcDir> <dstDir> <model> [diag.png]     reads <model>_lod0.glb + _lod1.glb (fused originals), writes both
Coordinates are those of the GLB: x = left/right, y = up, z = forward (nose at +z)."""
import sys, json, io
import numpy as np
from PIL import Image
sys.path.insert(0, __file__.rsplit('/', 1)[0])
import glbio

# z of the front / rear axle and a radius guess, measured in Blender (see thread reports).  x is found automatically.
CFG = {
    'ayve':   dict(car=1, f=(.58, .33), r=(-.65, .33), split=dict(hip=(0, .86, -.46), neck=(0, 1.3, -.46), y=.9, z=(-1., .52), x=.66, w=(0., .25))),
    'fenn':   dict(car=1, f=(.61, .37), r=(-.73, .34)),
    'orbi':   dict(car=1, f=(.70, .36), r=(-.69, .36)),
    'basalt': dict(car=1, f=(.58, .33), r=(-.68, .33)),
    'sirin':  dict(car=1, f=(.57, .38), r=(-.79, .31)),
    'nori':   dict(car=1, f=(.64, .28), r=(-.82, .28)),
    'vela':   dict(car=0, f=(.77, .39), r=(-.81, .33)),
    'kobalt': dict(car=0, f=(.82, .33), r=(-.79, .30)),
    'knospa': dict(car=0, f=(.78, .38), r=(-.70, .33)),
    'riff':   dict(car=0, f=(.73, .34), r=(-.81, .29)),
    'miso':   dict(car=0, f=(.77, .39), r=(-.73, .31)),
    'zapp':   dict(car=0, f=(.81, .35), r=(-.81, .34)),
}


def circfit(y, z):
    A = np.c_[2 * y, 2 * z, np.ones(len(y))]
    s = np.linalg.lstsq(A, y * y + z * z, rcond=None)[0]
    return s[0], s[1], float(np.sqrt(max(1e-9, s[2] + s[0] ** 2 + s[1] ** 2)))


def fit_wheel(P, NR, side, zc, r, hw, ov):
    """side: +1 / -1 for car wheels, 0 for a bike wheel on the centre line."""
    sx = P[:, 0] * (side if side else 1)
    lat = (sx > .3 * hw) if side else (np.abs(P[:, 0]) < .34)
    sel = lat & (np.abs(P[:, 2] - zc) < 1.5 * r) & (P[:, 1] < 2.6 * r) & (np.abs(NR[:, 0]) < .45)
    Q, QN = P[sel], NR[sel]
    g = P[lat & (np.abs(P[:, 2] - zc) < .5 * r), 1].min()          # where this tyre touches the ground
    best = (-1, r + g, zc, r)
    for R in np.arange(.78 * r, 1.32 * r, .004):
        for dy in (-.024, -.012, 0, .012, .024):
            cy = g + R + dy
            low = Q[:, 1] < cy + .15 * R
            ql, qn = Q[low], QN[low]
            for cz in np.arange(zc - .1, zc + .1001, .006):
                vy, vz = ql[:, 1] - cy, ql[:, 2] - cz
                d = np.hypot(vy, vz)
                hit = (np.abs(d - R) < .008) & ((qn[:, 1] * vy + qn[:, 2] * vz) > .88 * d)
                n = int(hit.sum())
                if n > best[0]:
                    best = (n, cy, cz, R)
    _, yc, zc, R = best
    for it in range(3):                                   # polish with a least-squares fit on the band
        vy, vz = P[:, 1] - yc, P[:, 2] - zc
        d = np.hypot(vy, vz)
        m = lat & (np.abs(d - R) < .012) & (P[:, 1] < yc + .15 * R) & ((NR[:, 1] * vy + NR[:, 2] * vz) > .88 * d)
        if m.sum() < 12:
            break
        cy2, cz2, R2 = circfit(P[m, 1], P[m, 2])
        if abs(cy2 - yc) > .02 or abs(cz2 - zc) > .02 or abs(R2 - R) > .02:
            break
        yc, zc, R = cy2, cz2, R2
    if 'R' in ov: R = ov['R']
    if 'y' in ov: yc = ov['y']
    if 'z' in ov: zc = ov['z']
    vy, vz = P[:, 1] - yc, P[:, 2] - zc
    d = np.hypot(vy, vz)
    radial = (NR[:, 1] * vy + NR[:, 2] * vz) > .8 * d
    foot = lat & radial & (np.abs(d - R) < .08 * R) & (P[:, 1] < yc - .55 * R)     # the part of the tyre that nothing else can reach
    xs = P[foot, 0]
    if len(xs) < 6:
        raise SystemExit('no tread found near z=%.2f' % zc)
    xa, xb = xs.min() - .015, xs.max() + .015
    if side:   # the outer face of a car wheel is the outermost thing there
        if side > 0: xb = max(xb, P[lat & (d < R), 0].max() + .01)
        else: xa = min(xa, P[lat & (d < R), 0].min() - .01)
    if 'xa' in ov: xa = ov['xa']
    if 'xb' in ov: xb = ov['xb']
    inx = (P[:, 0] > xa) & (P[:, 0] < xb)
    tr = inx & radial & (d < R * 1.12) & (d > R * .8) & (P[:, 1] < yc)
    Rout = max(R, float(np.percentile(d[tr], 99))) if tr.sum() > 8 else R       # crowned tread: its highest ring, measured below the axle
    if 'Rout' in ov: Rout = ov['Rout']
    return dict(c=((xa + xb) / 2, float(yc), float(zc)), R=Rout, xa=float(xa), xb=float(xb), Rcut=Rout * 1.012 + .002, score=best[0])


def tri_colour(g):
    tex = np.asarray(Image.open(io.BytesIO(g['img'])).convert('RGB')).astype(np.int64)
    uvc = g['uv'][g['idx']].mean(1)
    return tex[np.clip((uvc[:, 1] % 1 * tex.shape[0]).astype(int), 0, tex.shape[0] - 1), np.clip((uvc[:, 0] % 1 * tex.shape[1]).astype(int), 0, tex.shape[1] - 1)]


def tyre_like(col, tyre):
    return ((col.max(1) - col.min(1)) < (tyre.max() - tyre.min()) + 32) & (np.abs(col.mean(1) - tyre.mean()) < 75)


def split(g, wheels, coarse):
    """owner per triangle: -1 body, k = wheel k, -2 = throw away (out-of-round crumbs of the old tyre)"""
    P, T = g['pos'], g['idx']
    NRM = g['nrm'] / np.maximum(1e-9, np.linalg.norm(g['nrm'], axis=1))[:, None]
    tcol = tri_colour(g)
    tc = P[T].mean(1)
    tn = NRM[T].mean(1)
    owner = -np.ones(len(T), dtype=np.int64)
    for k, w in enumerate(wheels):
        cx, cy, cz = w['c']
        d = np.hypot(P[:, 1] - cy, P[:, 2] - cz)
        td = np.hypot(tc[:, 1] - cy, tc[:, 2] - cz)
        if coarse:   # the low-detail mesh has big triangles: go by the middle alone and a little wider
            sel = (tc[:, 0] > w['xa'] - .02) & (tc[:, 0] < w['xb'] + .02) & (td < w['Rcut'] * 1.03 + .004)
        else:
            loose = (P[:, 0] > w['xa'] - .025) & (P[:, 0] < w['xb'] + .025) & (d < w['Rcut'] + .006)
            sel = loose[T].all(1) & (tc[:, 0] > w['xa']) & (tc[:, 0] < w['xb']) & (td < w['Rcut'])
        foot = sel & (td > .8 * w['R']) & (tc[:, 1] < cy - .5 * w['R'])
        tyre = np.median(tcol[foot], axis=0) if foot.sum() > 3 else np.array(w.get('tyre', (25, 25, 28)))
        if 'tyre' not in w:
            w['tyre'] = [float(x) for x in tyre]
        tl = tyre_like(tcol, np.array(w['tyre']))
        # a fender that sits right on the tyre cannot be told apart by position, but by colour
        top = sel & (td > .74 * w['R']) & (tc[:, 1] > cy + .2 * w['R']) & ~tl
        sel &= ~top
        owner[sel & (owner == -1)] = k
        # leftovers of the old tyre just outside the cut (it is not perfectly round): they would float over the new one
        vy, vz = tc[:, 1] - cy, tc[:, 2] - cz
        crumb = (owner == -1) & (tc[:, 0] > w['xa'] - .02) & (tc[:, 0] < w['xb'] + .02) & (td >= w['Rcut'] * (1.03 if coarse else 1)) & (td < w['Rcut'] * 1.1) & tl & ((tn[:, 1] * vy + tn[:, 2] * vz) > .5 * td)
        owner[crumb] = -2
        w.setdefault('stat', {})['lod1' if coarse else 'lod0'] = dict(tris=int(sel.sum()), fender=int(top.sum()), crumbs=int(crumb.sum()))
    return owner, tcol, tc


def rim_radius(w, k, owner, tcol, tc, ov):
    """where the tyre starts: outside this radius (almost) everything on the wheel looks like tyre"""
    if 'rrim' in ov:
        return ov['rrim'] * w['R']
    cx, cy, cz = w['c']
    m = owner == k
    td = np.hypot(tc[m, 1] - cy, tc[m, 2] - cz)
    tl = tyre_like(tcol[m], np.array(w['tyre']))
    rr = .5
    for a in np.arange(.89, .47, -.03):
        ring = (td >= a * w['R']) & (td < (a + .03) * w['R'])
        if ring.sum() >= 4 and tl[ring].mean() < .62:
            rr = a + .03
            break
    return float(np.clip(rr, .52, .86) * w['R'])


def tyre_profile(g, w, k, owner, tc):
    """(x, r) cross-section of the tyre, read from its free lower half"""
    P, T = g['pos'], g['idx']
    cx, cy, cz = w['c']
    td = np.hypot(tc[:, 1] - cy, tc[:, 2] - cz)
    v = np.unique(T[(owner == k) & (td > w['rrim']) & (tc[:, 1] < cy - .1 * w['R'])])
    x, d = P[v, 0], np.hypot(P[v, 1] - cy, P[v, 2] - cz)
    keep = d > w['rrim'] * .98
    x, d = x[keep], d[keep]
    x0, x1 = float(np.percentile(x, .5)), float(np.percentile(x, 99.5))
    nb = 9
    edges = np.linspace(x0, x1, nb + 1)
    env = np.full(nb, np.nan)
    for i in range(nb):
        mm = (x >= edges[i]) & (x <= edges[i + 1])
        if mm.sum():
            env[i] = np.percentile(d[mm], 97)
    idx = np.arange(nb)
    ok = ~np.isnan(env)
    env = np.interp(idx, idx[ok], env[ok])
    env = np.minimum(env, w['R'])
    sm = env.copy()
    sm[1:-1] = .25 * env[:-2] + .5 * env[1:-1] + .25 * env[2:]
    xm = (edges[:-1] + edges[1:]) / 2
    pts = [(x0, w['rrim'] * .95), (x0, min(sm[0], w['R'] * .93))] + [(float(xm[i]), float(sm[i])) for i in range(nb)] + [(x1, min(sm[-1], w['R'] * .93)), (x1, w['rrim'] * .95)]
    return pts


def lathe(pts, c, segs):
    cx, cy, cz = c
    pts = np.array(pts)
    n = len(pts)
    seg = np.diff(pts, axis=0)
    sn = np.c_[-seg[:, 1], seg[:, 0]]
    sn /= np.maximum(1e-9, np.linalg.norm(sn, axis=1))[:, None]
    mid = pts.mean(0)
    for i in range(len(sn)):                       # outward = away from the middle of the cross-section
        if np.dot(sn[i], (pts[i] + pts[i + 1]) / 2 - mid) < 0:
            sn[i] = -sn[i]
    vn = np.zeros((n, 2))
    vn[0], vn[-1] = sn[0], sn[-1]
    vn[1:-1] = sn[:-1] + sn[1:]
    vn /= np.maximum(1e-9, np.linalg.norm(vn, axis=1))[:, None]
    th = np.arange(segs) * 2 * np.pi / segs
    pos = np.zeros((n * segs, 3)); nrm = np.zeros((n * segs, 3))
    for j, t in enumerate(th):
        s, co = np.sin(t), np.cos(t)
        pos[j * n:(j + 1) * n] = np.c_[pts[:, 0], cy + pts[:, 1] * s, cz + pts[:, 1] * co]
        nrm[j * n:(j + 1) * n] = np.c_[vn[:, 0], vn[:, 1] * s, vn[:, 1] * co]
    tris = []
    for j in range(segs):
        j2 = (j + 1) % segs
        for i in range(n - 1):
            a, b, c2, d2 = j * n + i, j * n + i + 1, j2 * n + i, j2 * n + i + 1
            tris += [(a, b, c2), (b, d2, c2)]
    tris = np.array(tris)
    # make the winding agree with the normals
    fn = np.cross(pos[tris[:, 1]] - pos[tris[:, 0]], pos[tris[:, 2]] - pos[tris[:, 0]])
    flip = (fn * nrm[tris].mean(1)).sum(1) < 0
    tris[flip] = tris[flip][:, [0, 2, 1]]
    return pos, nrm, tris


def split_driver(part, sp):
    """Body / driver (torso) / head as three nodes of one GLB so the game can move them on their own: the driver pivots at the hip,
    the head (a child of the driver) at the neck.  Triangles are assigned by position; the driver parts carry _WHEEL = -1 - w (no body deformation; w = how far the vertex follows the steering wheel, so arms and wheel turn smoothly)."""
    P, T = part['pos'], part['idx']
    c = P[T].mean(1)
    drv = (c[:, 1] > sp['y']) & (c[:, 2] > sp['z'][0]) & (c[:, 2] < sp['z'][1]) & (np.abs(c[:, 0]) < sp['x'])
    head = drv & (c[:, 1] > sp['neck'][1])
    out = []
    for nm, m, par, t in (('body', ~drv, None, (0, 0, 0)), ('driver', drv & ~head, None, sp['hip']), ('head', head, 'driver', sp['neck'])):
        pos, nrm, uv, idx = glbio.compact(P, part['nrm'], part['uv'], T[m])
        p = dict(name=nm, pos=pos, nrm=nrm, uv=uv, idx=idx, t=t, parent=par, attrs={'_WHEEL': -1. - np.minimum(.999, np.clip((pos[:, 2] - sp['w'][0]) / (sp['w'][1] - sp['w'][0]), 0, 1) ** 2 * (3 - 2 * np.clip((pos[:, 2] - sp['w'][0]) / (sp['w'][1] - sp['w'][0]), 0, 1))) if nm == 'driver' else (np.full(len(pos), -1., dtype=np.float32) if nm == 'head' else part['attrs']['_WHEEL'][np.unique(T[m])])})
        if nm == 'body':
            p['extras'] = part['extras']
        out.append(p)
    return out


def build(srcdir, dstdir, model, diag=None, ov=None):
    cfg = CFG[model]
    ov = ov or {}
    g0 = glbio.load('%s/%s_lod0.glb' % (srcdir, model))
    g1 = glbio.load('%s/%s_lod1.glb' % (srcdir, model))
    P = g0['pos']
    NR = g0['nrm'] / np.maximum(1e-9, np.linalg.norm(g0['nrm'], axis=1))[:, None]
    hw = np.abs(P[:, 0]).max()
    wheels = []
    if cfg['car']:
        spec = (('fl', 1, cfg['f']), ('fr', -1, cfg['f']), ('rl', 1, cfg['r']), ('rr', -1, cfg['r']))
    else:
        spec = (('f', 0, cfg['f']), ('r', 0, cfg['r']))
    for nm, side, (z, r) in spec:
        o = {**ov.get(nm[0], {}), **ov.get(nm, {})} if cfg['car'] else ov.get(nm, {})
        w = fit_wheel(P, NR, side, z, r, hw, o)
        w['name'] = nm; w['front'] = 1 if nm[0] == 'f' else 0; w['ov'] = o
        wheels.append(w)
    own0, tcol0, tc0 = split(g0, wheels, False)
    for k, w in enumerate(wheels):
        w['rrim'] = rim_radius(w, k, own0, tcol0, tc0, w['ov'])
        w['prof'] = tyre_profile(g0, w, k, own0, tc0)
    out = {}

    def weld2(tris, cell):      # two passes on shifted grids: closes the gaps between the patches, then simplifies
        a = glbio.cluster(g0['pos'], g0['nrm'], g0['uv'], tris, cell)
        return glbio.cluster(*a, cell, .5)
    for lod, g in ((0, g0), (1, g1)):
        # both detail levels are made from the detailed mesh (the old low-detail files were torn at every patch border);
        # only the smaller texture is taken from the low-detail file
        segs = 22 if lod == 0 else 14
        bp, bn, bu, bt = weld2(g0['idx'][own0 == -1], cfg.get('cell', (.03, .05))[lod])
        pos, nrm, uv, idx, wh = [bp], [bn], [bu], [bt], [np.zeros(len(bp))]
        base = len(bp)
        for k, w in enumerate(wheels):
            cx, cy, cz = w['c']
            td = np.hypot(tc0[:, 1] - cy, tc0[:, 2] - cz)
            rp, rn, ru, rt = weld2(g0['idx'][(own0 == k) & (td < w['rrim'])], (.012, .028)[lod])
            pos.append(rp); nrm.append(rn); uv.append(ru); idx.append(rt + base); wh.append(np.full(len(rp), k + 1.0)); base += len(rp)
            tp, tn, tt = lathe(w['prof'], w['c'], segs)
            # texture position of a tyre-coloured spot (only used by viewers that do not know the wheel shader)
            foot = (own0 == k) & (td > .85 * w['R']) & (tc0[:, 1] < cy - .5 * w['R'])
            if foot.sum():
                cand = np.where(foot)[0]
                best = cand[np.argmin(np.abs(tcol0[cand] - np.array(w['tyre'])).sum(1))]
                tuv = g0['uv'][g0['idx'][best]].mean(0)
            else:
                tuv = np.array([.5, .5])
            pos.append(tp); nrm.append(tn); uv.append(np.tile(tuv, (len(tp), 1))); idx.append(tt + base); wh.append(np.full(len(tp), k + 1.5)); base += len(tp)
        extras = dict(car=cfg['car'], wheels=[dict(n=w['name'], c=[round(float(x), 4) for x in w['c']], r=round(float(w['R']), 4), front=w['front'],
                                                tyre=[round(float(x) / 255, 3) for x in w['tyre']], w=[round(w['prof'][0][0], 4), round(w['prof'][-1][0], 4)], rim=round(w['rrim'], 4)) for w in wheels])
        part = dict(name=model, pos=np.vstack(pos), nrm=np.vstack(nrm), uv=np.vstack(uv), idx=np.vstack(idx), attrs={'_WHEEL': np.concatenate(wh).astype(np.float32)}, extras=extras)
        parts = [part]
        if lod == 0 and cfg.get('split'):
            parts = split_driver(part, cfg['split'])
        glbio.save('%s/%s_lod%d.glb' % (dstdir, model, lod), parts, g['img'])
        out[lod] = dict(tris=len(part['idx']), verts=len(part['pos']), body=len(bt))
    if diag:
        import matplotlib
        matplotlib.use('Agg')
        import matplotlib.pyplot as plt
        n = len(wheels)
        fig, ax = plt.subplots(2, n, figsize=(7 * n, 13), squeeze=False)
        T = g0['idx']
        for k, w in enumerate(wheels):
            cx, cy, cz = w['c']
            d = np.hypot(P[:, 1] - cy, P[:, 2] - cz)
            vs = np.zeros(len(P), dtype=int)
            vs[np.unique(T[own0 == k])] = 1
            vs[np.unique(T[own0 == -2])] = 2
            m = (d < w['R'] * 1.6) & (P[:, 0] > w['xa'] - .25) & (P[:, 0] < w['xb'] + .25)
            col = np.array(['tab:blue', 'tab:red', 'gold'])[vs[m]]
            a = ax[0, k]
            a.scatter(P[m, 2], P[m, 1], s=3, c=col)
            th = np.linspace(0, 2 * np.pi, 80)
            a.plot(cz + w['R'] * np.cos(th), cy + w['R'] * np.sin(th), 'k-', lw=.6)
            a.plot(cz + w['rrim'] * np.cos(th), cy + w['rrim'] * np.sin(th), 'g-', lw=.6)
            a.set_aspect('equal'); a.grid(True)
            a.set_title('%s c=(%.3f %.3f %.3f) R=%.3f rim=%.3f' % (w['name'], cx, cy, cz, w['R'], w['rrim']), fontsize=9)
            a = ax[1, k]
            a.scatter(P[m, 0], d[m], s=3, c=col)
            pr = np.array(w['prof'])
            a.plot(pr[:, 0], pr[:, 1], 'g-', lw=1.2)
            a.axhline(w['R'], color='k', lw=.5); a.grid(True)
            a.set_title('x vs radius, x %.3f..%.3f  %s' % (w['xa'], w['xb'], json.dumps(w['stat'])), fontsize=7)
        plt.tight_layout(); plt.savefig(diag, dpi=45); plt.close()
    return wheels, out


if __name__ == '__main__':
    srcdir, dstdir, model = sys.argv[1:4]
    diag = sys.argv[4] if len(sys.argv) > 4 else None
    try:
        ov = json.load(open(__file__.rsplit('/', 1)[0] + '/wheels_overrides.json')).get(model, {})
    except FileNotFoundError:
        ov = {}
    wheels, out = build(srcdir, dstdir, model, diag, ov)
    print(model, json.dumps(out))
    for w in wheels:
        print('   %-2s c=(%.3f,%.3f,%.3f) R=%.3f rim=%.3f x=%.3f..%.3f tyre=%s %s' % (w['name'], *w['c'], w['R'], w['rrim'], w['xa'], w['xb'], [int(x) for x in w['tyre']], json.dumps(w['stat'])))
