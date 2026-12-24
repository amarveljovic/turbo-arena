"""Baut aus dem fertigen Spiel eine Testkopie mit Zugriff auf das Innenleben (window.__G).

    python3 tests/mk.py index.html                      -> /tmp/harness/site/index.html (Kronenring), <strecke>.html, mirror.html
    python3 tests/mk.py <index.html> [wurzel] [datei]   -> nur eine Seite, z. B. ein älterer Stand neben dem neuen

wurzel ist der Ordner mit vendor/, assets/ und icons/ (sonst der Ordner der index.html); er wird verlinkt, nicht kopiert.
"""
import os
import re
import sys

SITE = '/tmp/harness/site'

# Alles, was Tests lesen oder aufrufen. Jeder Name wird bei jedem Zugriff frisch gelesen; gibt es ihn auf einer Strecke nicht, ist er null.
NAMES = '''
    st racers RACE inp BOOT PERF QA TRACK SAVE MAX DUR FAHR UNTERGRUND LADUNG BOOST STATS GEWICHT PHYS
    reset restart step render drive standings finish fillResults respawn startFall edgePush progOf latOf idw yawAt rampH at
    P N LEN SEC W WL KB EL NL TG EDGE BELL MECH GUARD CROWD WF SETS
    IKEYS ITEMS WT HANG drawItem giveItem grant promote useItem hitRacer decoyHit aheadOf behindOf fairPlace bombBlow passCurse
    boxes gems traps drones balls specials itemModel trapModel LOOK ITEM_PIC emit burst
    PICK CER RFR RIDERS VEHICLES WHEELS PARTS statsOf racersReady chooseRider choosePart garageOpen garagePick garageClose ceStart
    THREE S R cam comp CAM DRIFTART GEFAELLE STEIL LV GFX TIERS gfxApply setTier bakeStatic perfReport
    $ hudItem hudIncoming incArr MM PADK padSet stickShow AUTOGAS setAuto
    AC SFX ENG ELS MUS AMBIENCE makeEngine makeSfx audio sound sfx'''.split()
HOOK = ('{const o=window.__G;window.__G={' + ','.join(f"get {n}(){{return typeof {n}!=='undefined'?{n}:null}}" for n in NAMES) + '};\n'
        'if(o)for(const k of Object.getOwnPropertyNames(o))if(!(k in window.__G))Object.defineProperty(window.__G,k,Object.getOwnPropertyDescriptor(o,k))}\n')

# Tests können jeden Ton mithören, statt ihn abzuspielen (window.__sfxTap / __elTap / __beepTap)
TAPS = [('const sfx = (n, ...a) => {', 'if(window.__sfxTap)window.__sfxTap(n,a);'),
        ('function elPlay(n, v = 0.7) {', 'if(window.__elTap)return window.__elTap(n,v);'),
        ('const beep = (f, d, v) => {', 'if(window.__beepTap)return window.__beepTap(f,d,v);')]
LOOP = '\nrequestAnimationFrame(loop);\n}\n'   # die letzte Zeile des Spiels


def swap(text, old, new):
    """Ersetzt genau eine Stelle; ein Umbau im Spiel fällt so sofort auf."""
    assert text.count(old) == 1, f'{old!r} kommt {text.count(old)}x vor'
    return text.replace(old, new)


def hooked(folder, page, game):
    """Die Seite mit eingesetztem Spiel, Gestaltung und Testhaken."""
    code = open(os.path.join(folder, game)).read()
    code = swap(code, LOOP, '\n' + HOOK + 'if(!window.__noloop)requestAnimationFrame(loop);\n}\n')
    for start, tap in TAPS:
        code = swap(code, start, start + tap)
    page = re.sub(r'(?s)<script id="boot">.*?</script>', lambda m: f'<script type="module">\n{code}</script>', page)
    css = open(os.path.join(folder, 'style.css')).read()
    return re.sub(r'<link rel="stylesheet" href="style\.css[^"]*">', lambda m: f'<style>\n{css}</style>', page)


def main(source, root='', outfile=''):
    folder = os.path.dirname(os.path.abspath(source))
    root, page = root or folder, open(source).read()
    if outfile:
        open(outfile, 'w').write(hooked(folder, page, 'game.js'))
        return
    os.makedirs(SITE, exist_ok=True)
    for name in ['vendor', 'assets', 'icons', 'bench.js']:
        link = os.path.join(SITE, name)
        if os.path.lexists(link):
            os.unlink(link)
        os.symlink(os.path.join(root, name), link)
    ring = hooked(folder, page, 'game.js')
    open(f'{SITE}/index.html', 'w').write(ring)
    open(f'{SITE}/mirror.html', 'w').write(swap(ring, '[-x * S, z * S, y]', '[x * S, z * S, y]'))
    for game in sorted(os.listdir(folder)):
        track = re.fullmatch(r'game-([a-z]+)\.js', game)
        if track:
            open(f'{SITE}/{track[1]}.html', 'w').write(hooked(folder, page, game))


main(*sys.argv[1:4])
print('ok')
