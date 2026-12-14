# CODEMAP – wo steht was (seit v24.8: 19 Pakete)

**Zuerst diese Karte lesen, dann nur das `README.md` des einen Pakets und dessen Dateien.** `game.js` nie lesen.

**Arbeitsweise:** Der Spielcode liegt in `src/<paket>/<datei>.js` (19 Pakete, 65 Dateien, je Paket ein kurzes `README.md`).
`python3 tools/build.py` hängt die Dateien in der festen Reihenfolge der Liste `ORDER` in `tools/build.py` einfach hintereinander zu
`game.js` (nichts wird umgeschrieben, kein Bundler, keine Module) und trägt die Version (`const BUILD` in `src/game/loading.js`) in
`index.html` und `sw.js` nach. **Immer in `src/` ändern, bauen, `game.js` mit committen.** `index.html` = Seite/HUD-Markup, `style.css` = Gestaltung.

**Regeln für alle Pakete**
- Alle Dateien teilen sich **einen** Namensraum (ein Block `{ … }`): Namen aus früheren Dateien sind in späteren sichtbar. Eine Konstante
  darf erst benutzt werden, wenn ihre Datei in `ORDER` weiter vorn steht (Funktionen dürfen später aufgerufen werden, weil sie erst im Rennen laufen).
- Neue Datei: in das passende Paket legen, in `ORDER` eintragen (`build.py` meldet es, wenn eine Datei fehlt oder nicht existiert), im Paket-README ergänzen.
- Zufallsstrom `rnd()` ist einer: neue Deko nimmt `rnd4` (`world/rampart.js`), sonst verschieben sich alle Zufallsplätze.
- Zahlen zum Feintunen gehören nach `config/fahrwerte.js`, Budgets in den Skill `rendering-and-performance`.

| Paket | Besitzt | Skill |
|---|---|---|
| `core` | three.js-Imports, Renderer `R`, Szene `S`, Helfer `mat/add/canvasTex/rnd/v3/RB` | rendering |
| `config` | **alle Fahr-, Drift-, Kamera-, Fahrerwerte** (`MAX`, `FAHR`, `STATS`, `CAM`, `OPT` …) | gameplay-and-physics |
| `track` | Strecke: Punkte `PTS`, `at(i,d)`, `SEC`, `EL`, Tunnel, Rampen, Glockenbrücke | environment |
| `world` | Himmel, Texturen, Bausatz, Wehrgang, Tribünen, Tunnel, Glockenturm, Mauer, Garten, Bäume, Kulissen, Tunnel-Arbeiter | environment |
| `gems` | Edelsteine: Modelle auf der Strecke + Zähler/Verlust | gameplay |
| `render` | `render()`, Kamera, Nachbearbeitung, Qualitätsstufen/FPS, Statik-Batching, Bildupdate je Fahrer | rendering |
| `vehicles` | Kaitos Motorrad, die Gegner-Fahrzeuge, Räder/Federung im Shader (`riderRig/riderAnim`) | vehicle |
| `characters` | Skelettfahrer (AyVe, Sirin), Gesicht, geteiltes Fahrermodell | character, animation |
| `racers` | die zwölf Fahrer als Zustand `racers`, Skins, Auswahl-Tausch `riderSet` | character |
| `fx` | Partikel, Reifenspuren, Feuerwerk, Treffer-Effekte | vfx-and-audio |
| `input` | Tasten, Daumen-Stick, Touch-Knöpfe, Auto-Gas, Rückblick | gameplay |
| `audio` | Audio-Kontext, Motor, MP3s, Synth-Klänge `SFX`, Motor-/Warn-Ton je Bild | vfx-and-audio |
| `items` | Katalog, Boxen, Modelle, Treffer, Einsatz, Wirkung/Flug, Item-Plätze | item-production |
| `ai` | Gegner-KI `aiCtl` | gameplay |
| `guard` | Kronenwächter (fängt gestürzte Fahrer auf, Countdown) | gameplay |
| `physics` | `drive()`, `step()`, Wände, Sturz/Respawn | gameplay-and-physics |
| `hud` | Item-Fenster, Warnpfeil, Minikarte | item / ui |
| `ui` | Fahrerauswahl, Siegerehrung, Pause/Vollbild | – |
| `game` | Laden (`BUILD`), Zustand `st/RACE`, Regeln, Spielstand, Rennablauf, Hauptschleife | production |

## Lade-Reihenfolge (so steht sie in `tools/build.py`)
`core` → `config` → `world`/`track` (Himmel, Strecke, Texturen, Modelle, Bausatz, Wehrgang, Tribünen, Tunnel, Glocke, Mauer, Ring, Bäume, Garten, Szenerie) →
`gems/gem_meshes` → `render/static_batching` → `vehicles` (Kaito, Gegner) → `fx` → `input` → `audio` → `items` (Katalog, Boxen, Modelle) →
`characters` → `racers` → `vehicles/rider_rig` → `game/loading`, `game/state` → Regeln, Spielstand, Tunnel-Arbeiter, Karte → `hud/minimap`, `game/raceflow` →
`items` (Treffer, Einsatz, Wirkung, Plätze) → `ai` → `guard` → `physics` → `audio/engine_drive` → `hud/items_hud` → `render` → `ui` → `game/loop` (startet das Spiel).

## Aus dem Paket heraus: wer benutzt wen (grob)
`physics/step` ruft `ai`, `items`, `guard`, `fx`, `audio`; `render/render` liest `racers`, `track`, `world`; `game/raceflow` setzt Rennen zurück und beendet es;
`items` liest `physics`-Zustand der Fahrer (`racers[i]`), nie umgekehrt außer über `hitRacer`. Daten (Strecke, Werte) werden nur gelesen, nicht von außen verändert.

## Tests
`tests/README.md`. Testkopie: `python3 tests/mk.py "$PWD/index.html"` (setzt `game.js`/`style.css` wieder in die Seite ein).
Gleichheits-Prüfung nach Umbauten ohne Spieländerung: gleiche Szene (Objekt-/Dreieckszahl, Hash) und gleiche Rennsimulation mit festem Zufall vorher/nachher, siehe `tests/same.js`.
Nach Strecken-/Szenenänderungen `tests/hitch.js`, `tests/perf18.js`, `tests/loadsize.js`.
