"""Schreibt Modelle als kompakte GLB-Datei: Lage 16 Bit, Normale/Farbe/Material je 8 Bit, keine Texturen.

Je Ecke: POSITION, NORMAL, COLOR_0 (sRGB, der Shader in src/core/forge.js rechnet um), _MAT (rau, Metall, Leuchten, Wind).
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

    def geometry(self, p):
        """Attribute und Index eines Parts; liefert (primitive, Mitte, Maßstab)."""
        lo, hi = p.v.min(0), p.v.max(0)
        mid, s = (lo + hi) / 2, max((hi - lo).max() / 2, 1e-6)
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


def save(path, models):
    """models: {Name: Liste von Parts}. Ein Netz je Name."""
    w = Writer()
    for name, parts in models.items():
        w.model(name, merge(parts))
    w.save(path)
    tris = sum(len(p.f) for ps in models.values() for p in ps)
    print('%s: %d Modelle, %d Dreiecke, %.0f KB' % (path, len(models), tris, (len(w.bin) + 2000) / 1024))
