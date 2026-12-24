#!/usr/bin/env python3
"""Baut Modelldateien aus den Bauplänen in tools/forge/ (Aufruf: python3 tools/forge/build.py <Satz> [Modellname ...]).

    traum_natur, traum_bauten ...   -> assets/models/traum/<satz>.glb, je Modell "name" (nah) und "name~" (fern)

Mit Modellnamen wird nur eine Probedatei /tmp/forge/<satz>.glb geschrieben (schnell, für die Ansicht mit tests/modelle.js).
"""
import importlib
import os
import sys
import time

import glb
from mesh import merge, occlude

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')


def model(mod, name):
    spec = dict(mod.MODELS[name])
    make = spec.pop('f')
    shade = name not in getattr(mod, 'NO_SHADE', ())
    out = {}
    for near in (True, False):
        if not near and name in getattr(mod, 'NO_FAR', ()):
            continue
        parts = make(near, **spec)
        if shade:
            occlude(parts, .7 if near else .5, rays=24 if near else 12, floor=0. if spec.get('ground', True) else None)
        out[name if near else name + '~'] = parts
    return out


def main():
    satz, only = sys.argv[1], sys.argv[2:]
    mod = importlib.import_module(satz)
    t, out = time.time(), {}
    for name in only or mod.MODELS:
        out.update(model(mod, name))
    folder = '/tmp/forge' if only else os.path.join(ROOT, 'assets', 'models', 'traum')
    os.makedirs(folder, exist_ok=True)
    glb.save('%s/%s.glb' % (folder, satz.replace('traum_', '')), out)
    print('  '.join('%s %d' % (k, len(merge(p).f)) for k, p in out.items()), '| %.1f s' % (time.time() - t))


if __name__ == '__main__':
    main()
