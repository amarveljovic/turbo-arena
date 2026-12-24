#!/usr/bin/env python3
"""Baut das Spiel aus den Bausteinen in src/ zusammen. Nach jeder Änderung in src/ einmal ausführen:

    python3 tools/build.py

Je Strecke entsteht eine Datei (game.js = Kronenring, game-<strecke>.js = alle weiteren). Alle bestehen aus denselben
geteilten Paketen plus dem Streckenpaket src/tracks/<strecke>/. Die Quelldateien werden OHNE Umschreiben
hintereinandergehängt (kein Bundler, kein Modulsystem): alle teilen sich einen Namensraum, die Reihenfolge unten ist die
Reihenfolge im Spiel (Konstanten müssen vor ihrer ersten Ausführung stehen). Neue Dateien hier eintragen.
Danach zieht das Skript die Versionsnummer (const BUILD in src/core/version.js) in index.html und sw.js nach und packt die
Modelle (assets/models/**/*.glb -> .glb.gz, die lädt das Spiel).
"""
import gzip
import os
import re
import sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
HEAD = 'core/imports'  # die import-Zeilen; danach öffnet build.py den gemeinsamen Block "{" und schließt ihn am Ende

# Paket/Datei. "@name" = Platz für die Dateien, die das Streckenpaket unter diesem Namen liefert (siehe TRACKS).
ORDER = '''
core/imports core/version core/base core/forge core/loader config/fahrwerte config/garage config/strecken
track/track_api track/spline @sky @points track/core @layout track/surface track/walkers
world/surfaces world/model_stream world/crowd_fans world/bande track/boost_pads @world
gems/gem_meshes render/static_batching render/view @finish
fx/particles fx/skid_marks fx/fireworks
input/input audio/sound_engine audio/sfx_synth
items/catalog items/models items/boxes
characters/rig characters/face characters/swing characters/driver_pose
vehicles/motion racers/racer_paint racers/assemble racers/racers racers/parts @live game/loading game/state
input/item_button game/rules game/save hud/setup_map
ui/portraits hud/minimap game/raceflow game/countdown items/in_play items/hits gems/gems items/use items/specials items/slots items/traps items/flyers ai/ai
guard/guard physics/surface physics/clock physics/walls physics/fall physics/drive physics/drift physics/speed physics/steering physics/height physics/contact physics/step fx/haptics fx/recipes fx/rain audio/ambience audio/engine_drive
hud/items_hud hud/drift_ring items/worn fx/exhaust_flame render/racer_frame render/race_camera hud/race_hud render/render ui/screen_pause render/quality_perf
ui/garage ui/podium game/loop
'''.split()

# Streckenpakete: Ausgabedatei und welche Dateien an welchen Platz gehören: ein Name ohne "/" liegt in src/tracks/<strecke>/,
# mit "/" ist es ein geteilter Baustein, den nur manche Strecken brauchen
TRACKS = {
    'kronenring': {
        'out': 'game.js',
        '@sky': 'helpers sky_light',
        '@points': 'points',
        '@layout': 'layout',
        '@world': '''box_textures emblems soft_lights ramps textures materials kit rampart stands tunnel bell_tower outer_wall
            castle_ring trees garden scenery''',
        '@finish': 'finish',
        '@live': 'critters bell_model fireworks_show live',
    },
    'traumgipfel': {
        'out': 'game-traumgipfel.js',
        '@sky': 'night_sky',
        '@points': 'points',
        '@layout': 'layout',
        '@world': '''core/palette track/hazards world/lamplight world/forge_build world/land world/road world/prop_field
            road_looks land_shape edges props crowd planting figures lake''',
        '@finish': 'finish',
        '@live': 'fireworks_show live',
    },
}
# Vertrag: diese Namen muss jedes Streckenpaket definieren, weil die geteilten Pakete sie lesen (src/track/README.md)
CONTRACT = 'PTS SEC WF GRASS okR inGap openEdge EDGE RESPAWN_T hemi sun sc SUND SHX SHY'.split()


def source_files():
    return sorted(
        os.path.relpath(os.path.join(folder, name), 'src')[:-3]
        for folder, _, names in os.walk('src') for name in names if name.endswith('.js'))


def read(name):
    with open('src/' + name + '.js', encoding='utf-8') as f:
        return f.read()


def file_list(track):
    """Die vollständige Dateiliste einer Strecke: ORDER, die @-Plätze mit den Streckendateien gefüllt."""
    files = []
    for entry in ORDER:
        if entry.startswith('@'):
            files += [name if '/' in name else 'tracks/%s/%s' % (track, name) for name in TRACKS[track].get(entry, '').split()]
        else:
            files.append(entry)
    return files


def check_files(lists):
    used = set().union(*lists.values())
    existing = source_files()
    missing = sorted(used - set(existing))
    unlisted = [f for f in existing if f not in used]
    if missing or unlisted:
        sys.exit('build.py: Liste und src/ passen nicht zusammen. Nicht eingetragen: %s, fehlt: %s' % (unlisted, missing))
    for track, files in lists.items():
        double = {f for f in files if files.count(f) > 1}
        if double:
            sys.exit('build.py: doppelt in der Liste von %s: %s' % (track, double))


def check_contract(track, files):
    text = '\n'.join(read(f) for f in files if f.startswith('tracks/'))
    absent = [n for n in CONTRACT if not re.search(r'(?:\bconst\b|\blet\b|\bfunction\b|,)\s*%s\b\s*[=(]' % n, text)]
    if absent:
        sys.exit('build.py: Strecke %s definiert nicht: %s' % (track, ', '.join(absent)))


def bundle(files):
    return read(HEAD) + '{\n' + ''.join(read(f) for f in files if f != HEAD) + '}\n'


def write_version(version):
    """Version in die Seite und in den Offline-Cache eintragen, damit Handys die neuen Dateien holen."""
    asset = r'((?:style\.css|game(?:-[a-z]+)?\.js|\.webp))\?v=[\d.]+'
    for path in ('index.html', 'sw.js'):
        with open(path, encoding='utf-8') as f:
            text = f.read()
        text = re.sub(asset, r'\1?v=' + version, text)
        text = re.sub(r"VERSION = 'turbo-arena-v[\d-]+'", "VERSION = 'turbo-arena-v" + version.replace('.', '-') + "'", text)
        text = re.sub(r"(data-build=\")[\d.]+", r'\g<1>' + version, text)
        with open(path, 'w', encoding='utf-8') as f:
            f.write(text)


def pack_models():
    """Legt neben jedes Modell die gepackte Fassung. Geschrieben wird nur, was sich geändert hat; Verwaistes fliegt raus."""
    plain = packed = 0
    for folder, _, names in os.walk('assets/models'):
        if os.path.basename(folder) == 'src':  # Vorlagen, die das Spiel nicht lädt
            continue
        for name in names:
            path = os.path.join(folder, name)
            if name.endswith('.glb.gz') and name[:-3] not in names:
                os.remove(path)
            if not name.endswith('.glb'):
                continue
            with open(path, 'rb') as f:
                data = f.read()
            target = path + '.gz'
            if not os.path.exists(target) or gzip.decompress(open(target, 'rb').read()) != data:
                with open(target, 'wb') as f:
                    f.write(gzip.compress(data, 9, mtime=0))
            plain += len(data)
            packed += os.path.getsize(target)
    print('Modelle: %.1f MB, gepackt %.1f MB' % (plain / 1e6, packed / 1e6))


def main():
    os.chdir(ROOT)
    lists = {track: file_list(track) for track in TRACKS}
    check_files(lists)
    version = re.search(r"const BUILD = '([\d.]+)'", read('core/version')).group(1)
    for track, files in lists.items():
        check_contract(track, files)
        text = bundle(files)
        with open(TRACKS[track]['out'], 'w', encoding='utf-8') as f:
            f.write(text)
        print('%s: %d Bytes aus %d Dateien' % (TRACKS[track]['out'], len(text), len(files)))
    write_version(version)
    pack_models()
    print('BUILD', version)


if __name__ == '__main__':
    main()
