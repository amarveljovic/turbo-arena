# forge – die Modell-Werkstatt
Alle Figuren, Fahrzeuge, Räder, Items und Bauten des Traumgipfels entstehen hier aus Python-Bauplänen. Nichts davon ist fremdes Material,
und jedes Stück lässt sich ändern und neu bauen. Gebraucht werden Python 3.13, `numpy` und `bpy` 5.3 (Blender als Python-Paket, Stand 12/2026).

**Designsprache „Sternenwerk“:** Nachtblau und Violett als Grund, warmes Laternengold, Sternkristall in Cyan als Energie, Beerenpink als
Akzent, Messing für alles Mechanische. Runde, satte Formen, klare Farbflächen, **ein** Leuchtakzent je Ding.

| Datei | Baut | Aufruf |
|---|---|---|
| `traum_natur.py`, `traum_bauten.py`, `traum_wunder.py` | Traumgipfel: Natur, Häuser, Wunder | `python3 tools/forge/build.py traum_natur` |
| `fahrer.py` (Körperteile: `figure.py`) | die zehn Fahrer | `python3 tools/forge/fahrer.py Fenn` |
| `fahrzeuge.py`, `raeder` darin | Fahrzeuge und Radsätze | `python3 tools/forge/fahrzeuge.py fuchs` |
| `items.py` | alle Items, Itembox, Edelstein, Startampel-Wächter, Podest | `python3 tools/forge/items.py` |
| `surfaces.py` | Straßenbeläge (Farbe und Relief) | `python3 tools/forge/surfaces.py schnee` |
| `palette.py` | die Farbtabelle fürs Spiel (`src/core/palette.js`) | `python3 tools/forge/palette.py` |
| `originale.py`, `haar.py` | bringt die eigenen Modelle des Owners (AyVe, Queen Sirin) ins gemeinsame Format | siehe Dateikopf |

Darunter liegen die Bausteine: `shapes.py` (weiche Formen, die ineinander übergehen), `mesh.py` (Netze und Detailstufen), `kit.py`
(Laternen, Fenster, Dächer, Kronen), `glb.py` (kompakte Modelldatei).

## Regeln
- Einheit Meter, y hoch, z nach vorn. Keine Texturen: Farbe, Rauheit, Metall, Leuchten und Wind stecken in den Ecken, das eine Material dazu ist `src/core/forge.js`.
- Farben nur aus `palette.py`. Eine neue Farbe dort eintragen und `palette.py` laufen lassen.
- Jedes Modell hat eine nahe und eine ferne Fassung (`name` und `name~`).
- Fahrzeuge und Räder passen immer zusammen: Das Fahrzeug nennt nur Ankerpunkte (Sitz, Griffe, Radplätze, Auspuff), das Rad kennt nur seine Nabe.

## Ansehen
`tests/modelle.js` zeigt Modelle von allen Seiten, `tests/figuren.html` die Fahrer mit ihren Gesichtern (Aufrufe in `tests/README.md`).
