"""AyVes Kart und Queen Sirins Sportwagen (fertige Modelle mit Textur) in das gemeinsame Fahrzeug-Format bringen.

    python3 tools/forge/originale.py <ordner mit ayvek_lod0.glb und sirin_lod0.glb>   -> assets/models/fahrzeuge/ayve.glb, sirin.glb

Danach sind sie Fahrzeuge wie alle anderen (siehe fahrzeuge.py): "karosse", "karosse~" (fern), "lenker" und dazu ihr eigenes Rad als "rad" und
"rad~" (Radius 1, Breite 1), so dass auch jedes andere Rad daran passt. Aussehen und Größe bleiben, nur der Aufbau ändert sich.
"""
import io
import os
import sys

import bpy
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..'))
import glb
import glbio

OUT = os.path.join(HERE, '..', '..', 'assets', 'models', 'fahrzeuge')
# Maßstab, Hüfte des Fahrers und Pedale (gemessen am Sitz, den AyVe und Sirin schon immer hatten), Flammenpunkte, halbe Trefferbreite
CARS = {
    'ayve': dict(file='ayvek_lod0.glb', scale=.8, hip=(0, -.1, -.02), foot=(.12, -.34, .40), pipes=[[.24, .37, -1.24], [-.24, .37, -1.24]], breit=.84),
    'sirin': dict(file='sirin_lod0.glb', scale=.774, hip=(0, 0, -.02), foot=(.1, -.25, .42), pipes=[[.3, .3, -1.42], [-.3, .3, -1.42]], breit=.67),
}


def shrink(pos, uv, tri, count):
    """Weniger Dreiecke (Blender, Texturlage bleibt); liefert Ecken je Dreieck neu verschweißt."""
    me = bpy.data.meshes.new('m')
    me.from_pydata(pos.tolist(), [], tri.tolist())
    layer = me.uv_layers.new()
    layer.data.foreach_set('uv', uv[tri].reshape(-1).astype(np.float32))
    ob = bpy.data.objects.new('m', me)
    bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    ob.modifiers.new('w', 'WELD').merge_threshold = 1e-4
    mod = ob.modifiers.new('d', 'DECIMATE')
    mod.ratio, mod.use_collapse_triangulate = min(1, count / len(tri)), True
    m = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    m.shade_smooth()
    m.set_sharp_from_angle(angle=.7)   # weiche Flächen, klare Kanten
    m.calc_loop_triangles()
    lt = np.array([t.loops for t in m.loop_triangles])
    vi = np.array([l.vertex_index for l in m.loops])
    co = np.array([v.co for v in m.vertices])
    luv = np.array([d.uv for d in m.uv_layers[0].data])
    nor = np.array([c.vector for c in m.corner_normals])
    key = np.concatenate([co[vi], luv, nor], 1).round(5)
    _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    bpy.data.objects.remove(ob)
    return co[vi][first], nor[first], luv[first], inv.reshape(-1)[lt]


def disc_place(pos):
    """Lage auf der Radscheibe als Farbe (y und z von -1..1 auf 0..1): daraus färbt das Spiel den Reifen auf den Bildpunkt genau schwarz."""
    return np.concatenate([np.clip(pos[:, 1:] * .5 + .5, 0, 1), np.ones((len(pos), 1))], 1)


class Textured(glb.Writer):
    def mesh(self, name, pos, nor, uv, tri, col=None):
        lo, hi = pos.min(0), pos.max(0)
        mid, s = (lo + hi) / 2, (hi - lo).max() / 2
        q = np.round((pos - mid) / s * 32767).astype(np.int16)
        nor = nor / np.maximum(np.linalg.norm(nor, axis=1), 1e-9)[:, None]
        attrs = {'POSITION': self.attr(q, 5122, np.int16, 'VEC3', lohi=(q.min(0).tolist(), q.max(0).tolist())),
                 'NORMAL': self.attr(np.round(nor * 127), 5120, np.int8, 'VEC3'), 'TEXCOORD_0': self.attr(np.round(np.clip(uv, 0, 1) * 65535), 5123, np.uint16, 'VEC2')}
        if col is not None:
            attrs['COLOR_0'] = self.attr(np.round(np.concatenate([col, np.ones((len(col), 1))], 1) * 65535), 5123, np.uint16, 'VEC4')
        self.acc.append({'bufferView': self.view(tri.reshape(-1).astype(np.uint16).tobytes(), 34963), 'componentType': 5123, 'count': tri.size, 'type': 'SCALAR'})
        self.meshes.append({'name': name, 'primitives': [{'attributes': attrs, 'indices': len(self.acc) - 1, 'material': 0}]})
        self.nodes.append({'name': name, 'mesh': len(self.meshes) - 1, 'translation': [float(x) for x in mid], 'scale': [float(s)] * 3})
        print('  %-9s %6d Dreiecke' % (name, len(tri)))


def convert(name, folder):
    C = CARS[name]
    s = C['scale']
    m = glbio.load(os.path.join(folder, C['file']))
    j = m['json']
    bn = open(os.path.join(folder, C['file']), 'rb').read()
    tag = read_attr(j, bn, 0, '_WHEEL')[:, 0]
    img = Image.open(io.BytesIO(m['img'])).convert('RGB')
    t = m['idx']
    kind = tag[t].max(1)
    w = Textured()
    body = glbio.compact(m['pos'] * s, m['nrm'], m['uv'], t[kind == 0])
    w.mesh('karosse', *body)
    w.mesh('karosse~', *shrink(body[0], body[2], body[3], 4200))
    # Rad vorn links: auf Radius 1 und Breite 1 bringen
    info = j['nodes'][0]['extras'] if 'extras' in j['nodes'][0] else j['meshes'][0]['extras']
    fl = info['wheels'][0]
    p, n, uv, tri = glbio.compact(m['pos'], m['nrm'], m['uv'], t[np.floor(kind + .01) == 1])
    wide = fl['w'][1] - fl['w'][0]
    p = (p - [(fl['w'][0] + fl['w'][1]) / 2, *fl['c'][1:]]) / [wide, fl['r'], fl['r']]
    w.mesh('rad', p, n, uv, tri, disc_place(p))
    q = shrink(p, uv, tri, 700)
    w.mesh('rad~', *q, disc_place(q[0]))
    # Lenkrad (Knoten "steer") in seiner eigenen Ebene
    st = mesh_of(j, bn, 1)
    w.mesh('lenker', st[0] * s, st[1], st[2], st[3])
    seat = np.array(j['nodes'][2]['translation'])
    e = j['nodes'][1].get('extras') or j['meshes'][1]['extras']
    r3 = lambda a: [round(float(x), 4) for x in a]
    axle = lambda k: [round(abs((k['w'][0] + k['w'][1]) / 2) * s, 4), round(k['r'] * s, 4), round(k['c'][2] * s, 4), round((k['w'][1] - k['w'][0]) * s, 4), k['front']]
    foot = np.array(C['foot'])
    mount = dict(sitz=r3((seat + C['hip']) * s), lenk=dict(art='rad', c=r3((seat + e['c']) * s), R=round(e['R'] * s, 4), neig=round(float(np.degrees(e['tilt'])), 2)),
                 fuss=[round(foot[0] * s, 4), *r3((seat[1:] + foot[1:]) * s)], achsen=[axle(info['wheels'][0]), axle(info['wheels'][2])], auspuff=C['pipes'], breit=C['breit'])
    buf = io.BytesIO()
    img.save(buf, 'WEBP', quality=88, method=5)
    v = w.view(buf.getvalue())
    ext = ['KHR_mesh_quantization', 'EXT_texture_webp']
    w.save('%s/%s.glb' % (OUT, name), {'extensionsUsed': ext, 'extensionsRequired': ext, 'images': [{'bufferView': v, 'mimeType': 'image/webp'}],
           'textures': [{'extensions': {'EXT_texture_webp': {'source': 0}}}], 'materials': [{'name': 'M', 'doubleSided': True, 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': .62}}],
           'scenes': [{'nodes': list(range(len(w.nodes))), 'extras': mount}]})
    print('%s.glb: %.0f KB (Bild %s, %.0f KB)' % (name, len(w.bin) / 1024, img.size, len(buf.getvalue()) / 1024), mount)


def read_attr(j, raw, mesh, key):
    n = int.from_bytes(raw[12:16], 'little')
    return accessor(j, raw[20 + n + 8:], j['meshes'][mesh]['primitives'][0]['attributes'][key])


def accessor(j, bn, i):
    a = j['accessors'][i]
    v = j['bufferViews'][a['bufferView']]
    dt, k = np.dtype(glbio.CT[a['componentType']]), glbio.NC[a['type']]
    step = v.get('byteStride') or dt.itemsize * k
    rows = np.frombuffer(bn, np.uint8, step * (a['count'] - 1) + dt.itemsize * k, v.get('byteOffset', 0) + a.get('byteOffset', 0))
    rows = np.concatenate([rows, np.zeros(step - dt.itemsize * k, np.uint8)]).reshape(a['count'], step)
    return rows[:, :dt.itemsize * k].copy().view(dt)


def mesh_of(j, raw, mesh):
    n = int.from_bytes(raw[12:16], 'little')
    bn, pr = raw[20 + n + 8:], j['meshes'][mesh]['primitives'][0]
    g = lambda k: accessor(j, bn, pr['attributes'][k]).astype(float)
    return g('POSITION'), g('NORMAL'), g('TEXCOORD_0'), accessor(j, bn, pr['indices']).astype(np.int64).reshape(-1, 3)


if __name__ == '__main__':
    for car in CARS:
        convert(car, sys.argv[1])
