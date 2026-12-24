"""Schreibt Modelle als kompakte GLB-Datei: Lage 16 Bit, Normale/Farbe/Material je 8 Bit, keine Texturen.

Je Ecke: POSITION, NORMAL, COLOR_0 (sRGB, der Shader in src/core/forge.js rechnet um), _MAT (rau, Metall, Leuchten, Wind).
save() schreibt einen Satz einzelner Modelle, figure() eine Figur mit Skelett und Gesichts-Morphs.
"""
import json
import struct

import numpy as np

from mesh import merge


class Writer:
    def __init__(self):
        self.bin = bytearray()
        self.views, self.acc, self.meshes, self.nodes = [], [], [], []

    def view(self, data, target=None, stride=None):
        while len(self.bin) % 4:
            self.bin.append(0)
        v = {'buffer': 0, 'byteOffset': len(self.bin), 'byteLength': len(data)}
        if target:
            v['target'] = target
        if stride:
            v['byteStride'] = stride
        self.bin += data
        self.views.append(v)
        return len(self.views) - 1

    def attr(self, a, ctype, dtype, kind, norm=True, lohi=None):
        a = np.asarray(a, dtype)
        size = a.dtype.itemsize * a.shape[1]
        pad = -size % 4
        raw = np.concatenate([a.view(np.uint8).reshape(len(a), -1), np.zeros((len(a), pad), np.uint8)], 1) if pad else a
        d = {'bufferView': self.view(raw.tobytes(), 34962, size + pad), 'componentType': ctype, 'count': len(a), 'type': kind}
        if norm:
            d['normalized'] = True
        if lohi:
            d['min'], d['max'] = lohi
        self.acc.append(d)
        return len(self.acc) - 1

    def geometry(self, p, span=0):
        """Attribute und Index eines Parts; liefert (primitive, Mitte, Maßstab)."""
        lo, hi = p.v.min(0), p.v.max(0)
        mid, s = (lo + hi) / 2, max((hi - lo).max() / 2, span, 1e-6)
        q = np.round((p.v - mid) / s * 32767).astype(np.int16)
        n = np.round(np.clip(p.n, -1, 1) * 127).astype(np.int8)
        c = np.round(np.clip(p.c, 0, 1) * 255).astype(np.uint8)
        c = np.concatenate([c, np.full((len(c), 1), 255, np.uint8)], 1)
        m = np.round(np.clip(p.m, 0, 1) * 255).astype(np.uint8)
        at = {'POSITION': self.attr(q, 5122, np.int16, 'VEC3', lohi=(q.min(0).tolist(), q.max(0).tolist())), 'NORMAL': self.attr(n, 5120, np.int8, 'VEC3'),
              'COLOR_0': self.attr(c, 5121, np.uint8, 'VEC4'), '_MAT': self.attr(m, 5121, np.uint8, 'VEC4')}
        big = len(p.v) > 65535
        ix = p.f.reshape(-1).astype(np.uint32 if big else np.uint16)
        self.acc.append({'bufferView': self.view(ix.tobytes(), 34963), 'componentType': 5125 if big else 5123, 'count': len(ix), 'type': 'SCALAR'})
        return {'attributes': at, 'indices': len(self.acc) - 1}, mid, s

    def model(self, name, part, parent=None):
        prim, mid, s = self.geometry(part)
        self.meshes.append({'name': name, 'primitives': [prim]})
        self.nodes.append({'name': name, 'mesh': len(self.meshes) - 1, 'translation': mid.tolist(), 'scale': [s] * 3})
        return len(self.nodes) - 1

    def save(self, path, extra=None):
        doc = {'asset': {'version': '2.0', 'generator': 'turbo-arena forge'}, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'],
               'scene': 0, 'scenes': [{'nodes': list(range(len(self.nodes)))}], 'nodes': self.nodes, 'meshes': self.meshes, 'accessors': self.acc, 'bufferViews': self.views,
               'buffers': [{'byteLength': len(self.bin)}]}
        doc.update(extra or {})
        js = json.dumps(doc, separators=(',', ':')).encode()
        js += b' ' * (-len(js) % 4)
        while len(self.bin) % 4:
            self.bin.append(0)
        with open(path, 'wb') as f:
            f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(self.bin)))
            f.write(struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(self.bin), 0x004E4942) + bytes(self.bin))


def save_nodes(path, models, extras):
    """Wie save, dazu Angaben (extras) an der Szene, z. B. Achsen und Sitz eines Fahrzeugs."""
    w = Writer()
    for name, parts in models.items():
        w.model(name, merge(parts))
    w.save(path, {'scenes': [{'nodes': list(range(len(w.nodes))), 'extras': extras}]})
    print('%s: %s, %.0f KB' % (path.split('/')[-1], '  '.join('%s %d' % (n, sum(len(p.f) for p in ps)) for n, ps in models.items()), len(w.bin) / 1024))


def save(path, models):
    """models: {Name: Liste von Parts}. Ein Netz je Name."""
    w = Writer()
    for name, parts in models.items():
        w.model(name, merge(parts))
    w.save(path)
    tris = sum(len(p.f) for ps in models.values() for p in ps)
    print('%s: %d Modelle, %d Dreiecke, %.0f KB' % (path, len(models), tris, (len(w.bin) + 2000) / 1024))


# ---------- Figuren: ein Skelett, darauf Haut in zwei Detailstufen ("koerper", "koerper~") und das Gesicht am Kopfknochen ----------
def figure(path, rig, near, face, far, morphs, extras=None):
    w = Writer()
    names = rig.names()
    for n in names:
        o = rig.at[n] - (rig.at[rig.parent[n]] if rig.parent[n] else 0)
        w.nodes.append({'name': n, 'translation': np.round(o, 5).tolist()})
    for n in names:
        kids = [i for i, c in enumerate(names) if rig.parent[c] == n]
        if kids:
            w.nodes[names.index(n)]['children'] = kids
    skins, roots = [], [0]
    for name, parts in (('koerper', near), ('koerper~', far)):
        part = merge(parts)
        prim, mid, s = w.geometry(part)
        J, W = np.zeros((len(part.v), 4), np.uint8), np.zeros((len(part.v), 4))
        k = 0
        for p in parts:   # höchstens vier Knochen je Ecke
            for c, b in enumerate(p.j):
                J[k:k + len(p.v), c] = names.index(b)
            W[k:k + len(p.v)] = p.w
            k += len(p.v)
        J[W < 1e-3] = 0
        W = np.round(W / W.sum(1)[:, None] * 255)
        W[:, 0] += 255 - W.sum(1)
        prim['attributes']['JOINTS_0'] = w.attr(J, 5121, np.uint8, 'VEC4', norm=False)
        prim['attributes']['WEIGHTS_0'] = w.attr(W, 5121, np.uint8, 'VEC4')
        # die Haut rechnet in Zahlen von -1 bis 1 (16 Bit): Mitte und Maßstab stecken in den Ruhelagen der Knochen
        ibm = np.zeros((len(names), 4, 4), np.float32)
        for i, n in enumerate(names):
            ibm[i] = np.diag([s, s, s, 1])
            ibm[i, 3, :3] = mid - rig.at[n]
        w.acc.append({'bufferView': w.view(ibm.tobytes()), 'componentType': 5126, 'count': len(names), 'type': 'MAT4'})
        skins.append({'joints': list(range(len(names))), 'inverseBindMatrices': len(w.acc) - 1})
        w.meshes.append({'name': name, 'primitives': [prim]})
        w.nodes.append({'name': name, 'mesh': len(w.meshes) - 1, 'skin': len(skins) - 1})
        roots.append(len(w.nodes) - 1)
    if face:
        part = merge(face)
        head = rig.at['Head']
        part.v = part.v - head
        used = [m for m in morphs if any(m in getattr(p, 'morph', {}) for p in face)]
        delta = {m: np.vstack([p.morph.get(m, np.zeros_like(p.v)) for p in face]) for m in used}
        span = max([np.abs(part.v - (part.v.min(0) + part.v.max(0)) / 2).max()] + [np.abs(d).max() for d in delta.values()])
        prim, mid, s = w.geometry(part, span)
        prim['targets'] = []
        for m in used:
            q = np.round(delta[m] / s * 32767).astype(np.int16)
            prim['targets'].append({'POSITION': w.attr(q, 5122, np.int16, 'VEC3', lohi=(q.min(0).tolist(), q.max(0).tolist()))})
        w.meshes.append({'name': 'gesicht', 'primitives': [prim], 'weights': [0.] * len(used), 'extras': {'targetNames': used}})
        w.nodes.append({'name': 'gesicht', 'mesh': len(w.meshes) - 1, 'translation': mid.tolist(), 'scale': [s] * 3})
        w.nodes[names.index('Head')].setdefault('children', []).append(len(w.nodes) - 1)
    if extras:
        w.nodes[0]['extras'] = extras
    w.save(path, {'skins': skins, 'scenes': [{'nodes': roots}]})
    count = lambda ps: sum(len(p.f) for p in ps)
    print('%s: nah %d + Gesicht %d, fern %d Dreiecke, %.0f KB' % (path.split('/')[-1], count(near), count(face or []), count(far), len(w.bin) / 1024))
