"""Queen Sirins Haare und Rock von den Armen lösen (nur die Gewichte im Skelett, Form und Aussehen bleiben gleich).

    python3 tools/forge/haar.py assets/models/sirin2/sirin_game.glb

Die automatische Gewichtung hatte lange Haare und Rock an Ober- und Unterarme gehängt: hob sie die Hände, rissen die Haare mit hoch. Alles, was
weiter als eine Armbreite vom Armknochen weg ist, folgt jetzt Kopf, Rücken oder Hüfte. Zweimal ausführen ändert nichts mehr.
"""
import json
import struct
import sys

import numpy as np

NEAR, FAR = .065, .1          # Meter vom Armknochen: bis NEAR gehört es zum Arm, ab FAR nicht mehr
KIND = {5121: np.uint8, 5123: np.uint16, 5126: np.float32}
SIZE = {'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def segment(p, a, b):
    """Abstand der Punkte p von der Strecke a-b."""
    d = b - a
    t = np.clip((p - a) @ d / (d @ d), 0, 1)
    return np.linalg.norm(p - (a + t[:, None] * d), axis=1)


def main(path):
    data = bytearray(open(path, 'rb').read())
    head = struct.unpack('<I', data[12:16])[0]
    doc, start = json.loads(data[20:20 + head]), 28 + head

    def view(index):
        """Accessor als beschreibbarer Blick auf die Datei."""
        a = doc['accessors'][index]
        v, kind, n = doc['bufferViews'][a['bufferView']], KIND[a['componentType']], SIZE[a['type']]
        step = v.get('byteStride', n * np.dtype(kind).itemsize)
        return np.ndarray((a['count'], n), kind, data, start + v.get('byteOffset', 0) + a.get('byteOffset', 0), (step, np.dtype(kind).itemsize))

    skin = doc['skins'][0]
    names = [doc['nodes'][k]['name'] for k in skin['joints']]
    bind = np.linalg.inv(view(skin['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1))[:, :3, 3]
    at = dict(zip(names, bind))
    arm = np.array([any(k in n for k in ('Arm', 'Hand')) for n in names])
    attr = doc['meshes'][0]['primitives'][0]['attributes']
    pos, joints, weights = view(attr['POSITION']).astype(float), view(attr['JOINTS_0']), view(attr['WEIGHTS_0'])
    unit = 1 if weights.dtype == np.float32 else np.iinfo(weights.dtype).max

    away = np.min([segment(pos, at[s + a], at[s + b]) for s in ('Left', 'Right') for a, b in (('Arm', 'ForeArm'), ('ForeArm', 'Hand'))]
                  + [np.linalg.norm(pos - at[s + 'Hand'] - (at[s + 'Hand'] - at[s + 'ForeArm']) * .4, axis=1) * .7 for s in ('Left', 'Right')], axis=0)
    full = np.zeros((len(pos), len(names)))
    np.add.at(full, (np.arange(len(pos))[:, None], joints), weights / unit)
    share = full[:, arm].sum(1)
    if share[away > FAR].max() < .02:
        return print(f'{path}: schon erledigt')
    loose = smooth(NEAR, FAR, away) * share                          # so viel Arm-Gewicht wandert ab
    full[:, arm] *= 1 - smooth(NEAR, FAR, away)[:, None]
    y = pos[:, 1]
    up, low = smooth(at['neck'][1] - .06, at['Head'][1] + .04, y), smooth(at['Spine01'][1], at['Hips'][1], y)      # oben Kopf, unten Hüfte, dazwischen Rücken
    for bone, part in (('Head', up), ('Spine', (1 - up) * (1 - low)), ('Hips', low)):
        full[:, names.index(bone)] += loose * part

    moved = loose > .004
    best = np.argsort(-full[moved], 1)[:, :4]
    w = np.take_along_axis(full[moved], best, 1)
    w /= w.sum(1, keepdims=True)
    joints[moved] = best
    weights[moved] = w if unit == 1 else np.round(w * unit)
    open(path, 'wb').write(data)
    print(f'{path}: {moved.sum()} von {len(pos)} Punkten von den Armen gelöst')


main(sys.argv[1])
