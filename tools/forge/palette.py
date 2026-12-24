"""Eine Farbwelt für alles: Strecke, Fahrer, Fahrzeuge, Räder und Items holen ihre Farben hier.

Designsprache „Sternenwerk“: Nachtblau und Violett als Grund, warmes Laternengold, Sternkristall in Cyan als Energie,
Beerenpink als Akzent; Messing für alles Mechanische. Runde, satte Formen, klare Farbflächen, ein Leuchtakzent je Ding.

Eintrag: Name -> (Farbe sRGB, Rauheit, Metall, Leuchten 0..1). Leuchten 1 = heller Kristall/Fenster.
"""


def _rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


MATERIALS = {
    # --- Grundtöne
    'nacht': ('#232a63', .55, 0, 0), 'tiefblau': ('#1a1f4a', .6, 0, 0), 'violett': ('#6a4bd0', .5, 0, 0), 'flieder': ('#a78be8', .55, 0, 0),
    'creme': ('#fff1d6', .5, 0, 0), 'weiss': ('#f6f8ff', .45, 0, 0), 'schwarz': ('#15172b', .5, 0, 0),
    # --- Metalle
    'gold': ('#f2b84b', .28, .85, 0), 'abzeichen': ('#ffcb52', .3, .35, .14), 'messing': ('#c98f3a', .35, .8, 0), 'silber': ('#cfd8ea', .25, .85, 0), 'eisen': ('#4a5170', .45, .6, 0), 'kupfer': ('#d07a4a', .35, .75, 0),
    # --- Leuchtendes
    'kristall': ('#6ff2ff', .15, 0, .85), 'kristallviolett': ('#b98cff', .15, 0, .75), 'kristallpink': ('#ff8fd0', .15, 0, .75), 'sternlicht': ('#fff3b8', .3, 0, 1),
    'laterne': ('#ffc45c', .3, 0, .95), 'fenster': ('#ffb347', .4, 0, .9), 'glut': ('#ff7a2e', .4, 0, .9), 'neongruen': ('#7dff9a', .3, 0, .8), 'neonrot': ('#ff4d5e', .3, 0, .85),
    # --- Natur
    'fels': ('#6d74a3', .9, 0, 0), 'felsdunkel': ('#474d7c', .92, 0, 0), 'felshell': ('#9aa2cf', .88, 0, 0), 'schnee': ('#e6f0ff', .7, 0, 0), 'eis': ('#a9dcff', .15, 0, .12),
    'moos': ('#3f9a7e', .9, 0, 0), 'laub': ('#2f8a83', .85, 0, 0), 'laubhell': ('#57c2a0', .85, 0, 0), 'laubviolett': ('#7f62d8', .85, 0, 0), 'laubpink': ('#e07ac0', .85, 0, 0), 'tanne': ('#23636f', .88, 0, 0),
    'rinde': ('#6b4a63', .9, 0, 0), 'holz': ('#a06a4e', .75, 0, 0), 'holzdunkel': ('#5e3f52', .8, 0, 0), 'holzhell': ('#d79a68', .7, 0, 0),
    'pilzrot': ('#e8506a', .5, 0, .1), 'pilzblau': ('#4d8df0', .5, 0, .16), 'pilzstiel': ('#f3e3d8', .7, 0, .05),
    # --- Bauten
    'putz': ('#e9dcd9', .85, 0, 0), 'putzwarm': ('#f2cfae', .85, 0, 0), 'putzblau': ('#a9b9ea', .85, 0, 0), 'stein': ('#9298bd', .88, 0, 0), 'steinhell': ('#c4c9e6', .85, 0, 0),
    'dachblau': ('#3557b8', .6, 0, 0), 'dachrot': ('#c04468', .6, 0, 0), 'dachviolett': ('#6a43b5', .6, 0, 0), 'dachtuerkis': ('#2a94a6', .6, 0, 0),
    # --- Technik
    'gummi': ('#20222e', .85, 0, 0), 'gummihell': ('#3a3e52', .8, 0, 0), 'glas': ('#8fd3ff', .08, .1, .1), 'glasdunkel': ('#1b2b52', .08, .3, .02),
    'rot': ('#e23b4e', .32, 0, 0), 'orange': ('#ff8a2b', .32, 0, 0), 'gelb': ('#ffcf3a', .32, 0, 0), 'gruen': ('#48c063', .35, 0, 0), 'tuerkis': ('#1fb8b0', .32, 0, 0),
    'blau': ('#2f6df0', .32, 0, 0), 'pink': ('#ff5fa8', .32, 0, 0), 'lila': ('#8a4df0', .32, 0, 0),
}


def get(name):
    """Name aus der Tabelle, eine Farbe '#rrggbb' oder ein fertiges Tupel (Farbe, rau, Metall, Leuchten)."""
    if isinstance(name, tuple):
        c, r, m, g = name
    elif name.startswith('#'):
        c, r, m, g = name, .5, 0, 0
    else:
        c, r, m, g = MATERIALS[name]
    return _rgb(c) if isinstance(c, str) else c, r, m, g


def write_js(path):
    """Dieselbe Tabelle für das Spiel (src/core/palette.js), damit jede Farbe nur an einer Stelle steht."""
    rows = ',\n'.join("  %s: ['%s', %g, %g, %g]" % (k, c, r, m, g) for k, (c, r, m, g) in MATERIALS.items())
    with open(path, 'w', encoding='utf-8') as f:
        f.write('// ---------- colour world of the game: name -> [colour, roughness, metal, glow] ----------\n'
                '// Written by tools/forge/palette.py (python3 tools/forge/palette.py). Change colours there, not here.\n'
                'const PALETTE = {\n' + rows + '\n};\n')


if __name__ == '__main__':
    import os
    write_js(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'core', 'palette.js'))
