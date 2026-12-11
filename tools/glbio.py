"""Tiny GLB reader/writer for the rider models (one mesh, one JPEG texture).
load(path) -> dict(pos, nrm, uv, idx (n,3), img (jpeg bytes), name)
save(path, parts, img) with parts = [dict(name, pos, nrm, uv, idx, t=(x,y,z), parent=None, attrs={}, extras={})]:
every part becomes a named node; all parts share one material with the texture.  Positions are stored relative to the node."""
import json, struct
import numpy as np

CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}


def load(path):
    b = open(path, 'rb').read()
    n = struct.unpack('<I', b[12:16])[0]
    j = json.loads(b[20:20 + n])
    bn = b[20 + n + 8:]

    def acc(i):
        a = j['accessors'][i]
        v = j['bufferViews'][a['bufferView']]
        o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        dt = CT[a['componentType']]
        k = NC[a['type']]
        st = v.get('byteStride', 0)
        if st and st != np.dtype(dt).itemsize * k:
            raw = np.frombuffer(bn, dtype=np.uint8, count=st * a['count'], offset=o).reshape(a['count'], st)
            return raw[:, :np.dtype(dt).itemsize * k].copy().view(dt).reshape(a['count'], k)
        return np.frombuffer(bn, dtype=dt, count=a['count'] * k, offset=o).reshape(a['count'], k).copy()

    pr = j['meshes'][0]['primitives'][0]
    at = pr['attributes']
    pos = acc(at['POSITION']).astype(np.float64)
    nrm = acc(at['NORMAL']).astype(np.float64) if 'NORMAL' in at else None
    uv = acc(at['TEXCOORD_0']).astype(np.float64) if 'TEXCOORD_0' in at else np.zeros((len(pos), 2))
    idx = acc(pr['indices']).astype(np.int64).reshape(-1, 3)
    iv = j['bufferViews'][j['images'][0]['bufferView']]
    img = bn[iv.get('byteOffset', 0):iv.get('byteOffset', 0) + iv['byteLength']]
    return dict(pos=pos, nrm=nrm, uv=uv, idx=idx, img=bytes(img), name=j['nodes'][0].get('name', ''), json=j)


def compact(pos, nrm, uv, tris):
    """keep only the vertices used by tris; returns new arrays and re-indexed triangles"""
    used = np.unique(tris)
    remap = -np.ones(len(pos), dtype=np.int64)
    remap[used] = np.arange(len(used))
    return pos[used], (nrm[used] if nrm is not None else None), uv[used], remap[tris]


def save(path, parts, img, rough=.62, mime='image/jpeg'):
    out = bytearray()
    views, accs, meshes, nodes = [], [], [], []

    def view(data, target=None):
        while len(out) % 4:
            out.append(0)
        v = {'buffer': 0, 'byteOffset': len(out), 'byteLength': len(data)}
        if target:
            v['target'] = target
        out.extend(data)
        views.append(v)
        return len(views) - 1

    def accessor(arr, ctype, typ, target, minmax=False):
        a = {'bufferView': view(arr.tobytes(), target), 'componentType': ctype, 'count': int(len(arr) if arr.ndim > 1 else arr.size), 'type': typ}
        if minmax:
            a['min'] = [float(x) for x in arr.min(0)]
            a['max'] = [float(x) for x in arr.max(0)]
        accs.append(a)
        return len(accs) - 1

    index = {}
    for k, p in enumerate(parts):
        index[p['name']] = k
    children = {}
    for k, p in enumerate(parts):
        t = np.asarray(p.get('t', (0, 0, 0)), dtype=np.float64)
        node = {'name': p['name']}
        if p.get('pos') is not None and len(p['pos']):
            pos = (np.asarray(p['pos'], dtype=np.float64) - t).astype(np.float32)
            at = {'POSITION': accessor(pos, 5126, 'VEC3', 34962, True)}
            if p.get('nrm') is not None:
                at['NORMAL'] = accessor(np.asarray(p['nrm'], dtype=np.float32), 5126, 'VEC3', 34962)
            at['TEXCOORD_0'] = accessor(np.asarray(p['uv'], dtype=np.float32), 5126, 'VEC2', 34962)
            for an, arr in (p.get('attrs') or {}).items():        # custom per-vertex numbers (names must start with "_")
                arr = np.asarray(arr, dtype=np.float32)
                at[an] = accessor(arr, 5126, 'SCALAR' if arr.ndim == 1 else 'VEC%d' % arr.shape[1], 34962)
            ix = np.asarray(p['idx']).reshape(-1)
            big = len(pos) > 65535
            ia = accessor(ix.astype(np.uint32 if big else np.uint16), 5125 if big else 5123, 'SCALAR', 34963)
            meshes.append({'name': p['name'], 'primitives': [{'attributes': at, 'indices': ia, 'material': 0}]})
            node['mesh'] = len(meshes) - 1
        if p.get('extras'):
            node['extras'] = p['extras']
        par = p.get('parent')
        if par is not None:
            pt = np.asarray(parts[index[par]].get('t', (0, 0, 0)), dtype=np.float64)
            children.setdefault(index[par], []).append(k)
            t = t - pt
        if np.abs(t).max() > 0:
            node['translation'] = [float(x) for x in t]
        nodes.append(node)
    for k, c in children.items():
        nodes[k]['children'] = c
    roots = [k for k, p in enumerate(parts) if p.get('parent') is None]
    iv = view(img)
    while len(out) % 4:
        out.append(0)
    j = {'asset': {'version': '2.0', 'generator': 'turbo-arena tools/glbio.py'}, 'scene': 0, 'scenes': [{'nodes': roots}], 'nodes': nodes, 'meshes': meshes,
         'materials': [{'name': 'M', 'doubleSided': True, 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': rough}}],
         'textures': [{'source': 0, 'sampler': 0}], 'samplers': [{'magFilter': 9729, 'minFilter': 9987}], 'images': [{'bufferView': iv, 'mimeType': mime}],
         'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(out)}]}
    js = json.dumps(j, separators=(',', ':')).encode()
    js += b' ' * ((4 - len(js) % 4) % 4)
    open(path, 'wb').write(b'glTF' + struct.pack('<II', 2, 12 + 8 + len(js) + 8 + len(out)) + struct.pack('<I', len(js)) + b'JSON' + js + struct.pack('<I', len(out)) + b'BIN\0' + bytes(out))


def patches(pos, tris):
    """patch id per vertex: the models are a soup of small patches (one per texture island); inside a patch the
    triangles share vertices by index, between patches they never do"""
    par = np.arange(len(pos))

    def find(a):
        while par[a] != a:
            par[a] = par[par[a]]
            a = par[a]
        return a
    for a, b, c in tris:
        ra, rb, rc = find(a), find(b), find(c)
        par[rb] = ra
        par[rc] = ra
    return np.array([find(a) for a in range(len(pos))])


def cluster(pos, nrm, uv, tris, cell, offset=0.0):
    """Simplify by vertex clustering.  All vertices in one grid cell that face roughly the same way get ONE position
    (their mean), so the gaps between neighbouring patches close; every patch keeps its own texture coordinates there.
    Front and back of thin parts (ears, wings) stay apart because they face opposite ways.  Normals are rebuilt smooth."""
    n = nrm / np.maximum(1e-9, np.linalg.norm(nrm, axis=1))[:, None]
    used = np.unique(tris)
    pid = patches(pos, tris)
    cellk = np.floor(pos / cell + offset).astype(np.int64)
    groups = {}
    gid = -np.ones(len(pos), dtype=np.int64)       # position cluster per vertex
    gpos, gn = [], []
    order = {}
    for v in used:
        order.setdefault(tuple(cellk[v]), []).append(v)
    for ck, vs in order.items():
        vs = np.array(vs)
        left = np.ones(len(vs), dtype=bool)
        while left.any():
            seed = n[vs[left]].mean(0)
            if np.linalg.norm(seed) < .3:           # opposite faces cancel: start from one vertex
                seed = n[vs[left][0]]
            seed = seed / np.linalg.norm(seed)
            take = left & ((n[vs] @ seed) > -.2)
            if not take.any():
                take = left.copy()
            g = len(gpos)
            gid[vs[take]] = g
            gpos.append(pos[vs[take]].mean(0))
            gn.append(seed)
            left &= ~take
    gpos = np.array(gpos)
    # output vertex = (position cluster, patch)
    key = gid * (pid.max() + 2) + pid
    ukey, inv = np.unique(key[used], return_inverse=True)
    vmap = -np.ones(len(pos), dtype=np.int64)
    vmap[used] = inv
    cnt = np.bincount(inv, minlength=len(ukey)).astype(np.float64)
    ouv = np.c_[np.bincount(inv, weights=uv[used, 0], minlength=len(ukey)) / cnt, np.bincount(inv, weights=uv[used, 1], minlength=len(ukey)) / cnt]
    og = np.zeros(len(ukey), dtype=np.int64)
    og[inv] = gid[used]
    opos = gpos[og]
    t = vmap[tris]
    tg = og[t]
    good = (tg[:, 0] != tg[:, 1]) & (tg[:, 1] != tg[:, 2]) & (tg[:, 0] != tg[:, 2])
    t = t[good]
    tg = tg[good]
    # drop exact duplicates (same three positions)
    _, first = np.unique(np.sort(tg, axis=1), axis=0, return_index=True)
    t = t[np.sort(first)]
    tg = og[t]
    # smooth normals per position cluster, area weighted
    fn = np.cross(opos[t[:, 1]] - opos[t[:, 0]], opos[t[:, 2]] - opos[t[:, 0]])
    acc = np.zeros((len(gpos), 3))
    for k in range(3):
        np.add.at(acc, tg[:, k], fn)
    # keep the side the original normals faced
    gn = np.array(gn)
    flip = (acc * gn).sum(1) < 0
    acc[flip] *= -1
    acc /= np.maximum(1e-12, np.linalg.norm(acc, axis=1))[:, None]
    bad = np.linalg.norm(acc, axis=1) < .5
    acc[bad] = gn[bad]
    onrm = acc[og]
    p2, n2, u2, t2 = compact(opos, onrm, ouv, t)
    return p2, n2, u2, t2
