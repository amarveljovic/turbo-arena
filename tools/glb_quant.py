"""Shrinks a skinned GLB (Blender export): normals int8, UVs uint16, joints uint8, weights uint8 (all normalized), indices uint16.
Uses KHR_mesh_quantization (three.js GLTFLoader supports it). Usage: python3 tools/glb_quant.py in.glb out.glb"""
import json, struct, sys
import numpy as np
CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}

def read(path):
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]
    return json.loads(b[20:20 + n]), b[20 + n + 8:]

def acc(j, bn, i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    dt = CT[a['componentType']]; k = NC[a['type']]
    return np.frombuffer(bn, dtype=dt, count=a['count'] * k, offset=o).reshape(a['count'], k).copy()

def main(src, dst):
    j, bn = read(src)
    out = bytearray(); views = []; accs = []
    def push(arr, target, typ, ctype, norm=False, mn=None, mx=None):
        while len(out) % 4: out.append(0)
        raw = arr.tobytes()
        views.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': len(raw), **({'target': target} if target else {})}); out.extend(raw)
        a = {'bufferView': len(views) - 1, 'componentType': ctype, 'count': len(arr), 'type': typ}
        if norm: a['normalized'] = True
        if mn is not None: a['min'], a['max'] = mn, mx
        accs.append(a); return len(accs) - 1
    # non-mesh accessors (inverse bind matrices) are copied as they are
    ibm = {}
    for s in j.get('skins', []):
        i = s['inverseBindMatrices']; ibm[i] = None
    for m in j['meshes']:
        for p in m['primitives']:
            at = p['attributes']; na = {}
            pos = acc(j, bn, at['POSITION']).astype(np.float32)
            na['POSITION'] = push(pos, 34962, 'VEC3', 5126, mn=pos.min(0).tolist(), mx=pos.max(0).tolist())
            nr = acc(j, bn, at['NORMAL']); nr = np.round(np.clip(nr, -1, 1) * 127).astype(np.int8)
            nr4 = np.zeros((len(nr), 4), np.int8); nr4[:, :3] = nr
            na['NORMAL'] = push(nr4, 34962, 'VEC3', 5120, True) if False else None
            # VEC3 int8 needs 4-byte stride: use a padded VEC4 view with byteStride via separate bufferView
            while len(out) % 4: out.append(0)
            views.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': nr4.nbytes, 'byteStride': 4, 'target': 34962}); out.extend(nr4.tobytes())
            accs.append({'bufferView': len(views) - 1, 'componentType': 5120, 'count': len(nr), 'type': 'VEC3', 'normalized': True}); na['NORMAL'] = len(accs) - 1
            uv = acc(j, bn, at['TEXCOORD_0']); u16 = np.round(np.clip(uv, 0, 1) * 65535).astype(np.uint16)
            na['TEXCOORD_0'] = push(u16, 34962, 'VEC2', 5123, True)
            jt = acc(j, bn, at['JOINTS_0']).astype(np.uint8); na['JOINTS_0'] = push(jt, 34962, 'VEC4', 5121)
            wt = acc(j, bn, at['WEIGHTS_0']).astype(np.float64); wt /= np.maximum(wt.sum(1, keepdims=True), 1e-9)
            w8 = np.round(wt * 255).astype(np.int32)
            w8[np.arange(len(w8)), w8.argmax(1)] += 255 - w8.sum(1)      # keep the sum exactly 255
            na['WEIGHTS_0'] = push(w8.astype(np.uint8), 34962, 'VEC4', 5121, True)
            idx = acc(j, bn, p['indices']).astype(np.uint16 if len(pos) < 65535 else np.uint32).reshape(-1)
            p['indices'] = push(idx, 34963, 'SCALAR', 5123 if len(pos) < 65535 else 5125)
            p['attributes'] = na
    for i in ibm:
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        raw = bn[o:o + a['count'] * 64]
        while len(out) % 4: out.append(0)
        views.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': len(raw)}); out.extend(raw)
        accs.append({'bufferView': len(views) - 1, 'componentType': 5126, 'count': a['count'], 'type': 'MAT4'}); ibm[i] = len(accs) - 1
    for s in j.get('skins', []): s['inverseBindMatrices'] = ibm[s['inverseBindMatrices']]
    # image bytes
    for im in j.get('images', []):
        v = j['bufferViews'][im['bufferView']]; raw = bn[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]
        while len(out) % 4: out.append(0)
        views.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': len(raw)}); out.extend(raw); im['bufferView'] = len(views) - 1
    j['accessors'] = accs; j['bufferViews'] = views; j['buffers'] = [{'byteLength': len(out)}]
    j['extensionsUsed'] = sorted(set(j.get('extensionsUsed', []) + ['KHR_mesh_quantization'])); j['extensionsRequired'] = sorted(set(j.get('extensionsRequired', []) + ['KHR_mesh_quantization']))
    js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); bb = bytes(out) + b'\0' * (-len(out) % 4)
    open(dst, 'wb').write(b'glTF' + struct.pack('<II', 2, 12 + 8 + len(js) + 8 + len(bb)) + struct.pack('<I', len(js)) + b'JSON' + js + struct.pack('<I', len(bb)) + b'BIN\0' + bb)
    print(dst, len(open(dst, 'rb').read()), 'bytes')

if __name__ == '__main__': main(sys.argv[1], sys.argv[2])
