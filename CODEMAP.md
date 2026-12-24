# CODEMAP – wo steht was

**Zuerst diese Karte, dann nur das `README.md` des einen Pakets und dessen Dateien.** `game*.js` nie lesen oder ändern (gebaut).

## So ist der Code aufgebaut
- Der Spielcode liegt in `src/<paket>/<datei>.js`: 19 geteilte Pakete und je Strecke ein Paket unter `src/tracks/<strecke>/`.
  Jede Datei hat eine Aufgabe und beginnt mit einem Satz, der sie nennt.
- `python3 tools/build.py` hängt die Dateien in der Reihenfolge der Liste `ORDER` hintereinander, einmal je Strecke
  (`game.js` = Kronenring, `game-traumgipfel.js`). Nichts wird umgeschrieben, es gibt keinen Bundler und keine Module.
  Das Skript prüft, ob jede Datei eingetragen ist und jede Strecke ihren Vertrag erfüllt, trägt die Version aus
  `src/core/version.js` in `index.html` und `sw.js` ein und packt die Modelle (`.glb` → `.glb.gz`, die lädt das Spiel).
- Welche Strecke geladen wird, entscheidet das kleine Startskript in `index.html` (gemerkt unter `ta_track`).

**Ablauf bei jeder Änderung:** in `src/` ändern → `python3 tools/build.py` → passenden Test laufen lassen (`tests/README.md`) →
`game*.js`, `index.html`, `sw.js` und geänderte `.glb.gz` mit committen. Geht etwas live, vorher `BUILD` in `src/core/version.js` erhöhen (sonst zeigen Handys den alten Stand).

## Regeln für alle Pakete
- Alle Dateien teilen sich **einen** Namensraum. Eine Konstante darf erst benutzt werden, wenn ihre Datei in `ORDER` weiter vorn steht;
  Funktionen dürfen später stehen, weil sie erst im Rennen laufen.
- Geteilte Pakete nennen **nie** ein Bauwerk einer bestimmten Strecke. Was eine Strecke besonders macht, geht über `TRACK` (`track/track_api.js`).
- Zahlen zum Feintunen stehen in `config/`, nicht im Ablauf. Physik und Items sagen nur, **was** passiert ist
  (`turboFx`, `hitFx` …); wie es aussieht, klingt und sich anfühlt, steht in `fx/`, `audio/` und `fx/haptics.js`.
- Kronenring: Es gibt einen Zufallsstrom `rnd()`. Neue Deko nimmt `rnd4` (`tracks/kronenring/rampart.js`), sonst verschieben sich alle Plätze.
- Schreibweise: Prettier mit `.prettierrc.json` (`npx prettier --write "src/**/*.js" "tests/**/*.js"`). Kommentare sagen, warum etwas so ist.

## Pakete
| Paket | Aufgabe | Skill |
|---|---|---|
| `core` | three.js, Renderer, Szene, kleine Helfer, Version, das eine Material aller eigenen Modelle | rendering |
| `config` | **alle Zahlen**: Fahrwerte, Garage (Fahrer, Fahrzeuge, Räder), Streckenliste | gameplay-and-physics |
| `track` | was jede Strecke gemeinsam hat: Vertrag `TRACK`, Weg, Geometrie, Rampen, bewegte Hindernisse, Fußgänger | environment |
| `tracks/kronenring`, `tracks/traumgipfel` | je eine Strecke: Punkte, Abschnitte, Aussehen, Leben | environment |
| `world` | Baukasten für Strecken: Land, Straße, Lampenlicht, tausende Teile, Zuschauer, Reifenbande | environment |
| `racers` | die zwölf Fahrer als Spielzustand, Teile-Regal, Zusammenbau Fahrer + Fahrzeug + Räder, Lack | character, vehicle |
| `characters` | was ein Fahrer mit dem Körper tut: Skelett, Haltung, Gesicht, Schwingendes | character, animation |
| `vehicles` | wie ein Fahrzeug auf seinen Rädern wippt, neigt und lenkt (nur Optik) | vehicle |
| `physics` | Fahrmodell in festen Schritten von 1/120 s | gameplay-and-physics |
| `items` | die 14 Items: Katalog, Modelle, Boxen, Einsatz, Flug, Treffer | item-production |
| `gems` | Edelsteine auf der Straße und Zähler | gameplay-and-physics |
| `ai` | Gegner | gameplay-and-physics |
| `guard` | Kronenwächter: Countdown und Bergung nach einem Sturz | gameplay-and-physics |
| `fx` | Effekte: ein Partikel-Netz, Rezepte je Ereignis, Spuren, Flammen, Feuerwerk, Regen, Haptik | vfx-and-audio |
| `audio` | Motor, Reifen, Umgebung, Item-Klänge, Musik | vfx-and-audio |
| `render` | ein Bild: Fahrer an ihren Platz, Kamera, Licht, Nachbearbeitung, Qualitätsstufen | rendering |
| `hud` | Anzeigen im Rennen | – |
| `ui` | Garage, kleine Bilder, Siegerehrung, Pause | – |
| `input` | Tasten, Daumen-Stick, Knöpfe | – |
| `game` | Laden, Rennablauf, Regeln, Spielstand, Hauptschleife | production |

## Ein Bild, der Reihe nach
`game/loop` → `physics/step` (Eingabe, KI, `driveAll` in festen Schritten, Items, Hindernisse, Regeln) → `audio/engine_drive` →
`render/render` (Fahrer zeichnen, Kamera, Effekte, Nachbearbeitung).

## Wo fange ich an?
- **Fahrgefühl:** `config/fahrwerte.js`. Wirkung messen mit `tests/physik.js`, `tests/gelaende.js`, Sets vergleichen mit `tests/balance.js`.
- **Neuer Fahrer, neues Fahrzeug, neue Räder:** Modell in `tools/forge/` bauen, Eintrag in `config/garage.js`. Mehr ist nicht nötig, jedes Teil passt zu jedem.
- **Neues Item:** Eintrag in `items/catalog.js`, Aussehen in `items/models.js`, Einsatz in `USE` (`items/use.js`), Wirkung in `items/traps.js`, `flyers.js` oder `specials.js`, wann die KI es benutzt in `ai/ai.js` (`AI_WAIT`, `AI_MOMENT`).
- **Neue Strecke:** `src/track/README.md`, Abschnitt „Neue Strecke“.
- **Neuer Effekt:** Rezept in `fx/recipes.js`, Vibration in `fx/haptics.js`.
- **Farben und Modelle:** `tools/forge/README.md`.
- **Aussehen der Anzeigen:** `style.css`, ganz oben stehen Farben und Maße als Variablen.
