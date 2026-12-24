# Technische Architektur (Stand v27.0)

Kurzfassung für alle Fachbereiche. Wo genau etwas im Code steht, sagt `CODEMAP.md`.

## Technik, die wirklich benutzt wird
- **Three.js r158** liegt in `vendor/three/` und wird per Import-Map in `index.html` geladen. Dazu EffectComposer, RenderPass,
  UnrealBloomPass, OutputPass, ShaderPass, GLTFLoader, BufferGeometryUtils und RoundedBoxGeometry.
- **JavaScript im Browser**, kein TypeScript, kein npm, kein Bundler. `tools/build.py` hängt die Dateien aus `src/` hintereinander,
  je Strecke zu einer Datei. Alle teilen sich einen Namensraum.
- **Eigene Physik**, keine Physik-Engine. **Web Audio** für erzeugte Klänge und MP3s.
- **App:** `sw.js` (Offline-Cache, Version kommt aus dem Build), `manifest.webmanifest`, GitHub Pages aus `main`.
- **Nur Werkzeuge, nicht im Spiel:** `tests/` (Playwright, Chromium ohne Bildschirm) und `tools/` (Build, Modell-Werkstatt mit `bpy`).

## Strecken als Pakete
Das Spiel kennt keine Strecke beim Namen. Ein Streckenpaket liefert drei Dinge: Punkte (`points.js` → `track/spline.js` → Felder `P`, `TG`,
`NL`, `EL` … alle 0,6 m), Abschnitte (`layout.js`: Breite, Mauern, Tunnel, Rampen, Boxen) und Haken im Vertrag `TRACK`
(`track/track_api.js`: Untergrund, Schwerkraft, Steilkurven, Hindernisse, Klang, KI an besonderen Orten). Der Build prüft den Vertrag.
Ein Streckenwechsel im Menü lädt die Seite mit der anderen Spieldatei neu, so liegt immer nur eine Welt im Speicher.

## Garage: Fahrer, Fahrzeug, Räder
Drei getrennte Teile aus einem Regal (`racers/parts.js`), zusammengesetzt von `racers/assemble.js`. Das Fahrzeugmodell nennt Ankerpunkte
(Sitz, Griffe, Radplätze, Auspuff), der Fahrer hat dasselbe Skelett wie alle anderen, das Rad kennt nur seine Nabe. Darum passt alles
zusammen, ohne dass eine Mischung im Code vorkommt. Werte: `config/garage.js`, `statsOf(r)` = Fahrer × Fahrzeug × Räder.

## Spielschleife (`game/loop.js`)
`requestAnimationFrame` → `loop()`: Die Bildzeit rastet auf den Bildschirmtakt ein und ist auf 0,05 s begrenzt. `step(dt)`
(`physics/step.js`) holt Eingabe und KI einmal je Bild. Gefahren wird in **festen Schritten** von 1/120 s (`physics/clock.js`), also bei jeder
Bildrate gleich. Gezeichnet wird dazwischen (`physLerp`), danach gilt wieder der echte Zustand. Glättungen rechnen exakt mit
`ek(k, dt) = 1 − e^(−k·dt)`.

## Fahrmodell (`physics/`, Werte in `config/fahrwerte.js`)
Zustand je Fahrer: `spd` Tempo, `vh` Fahrtrichtung, `h` Nase, `yr` Drehrate, `y`/`vy` Höhe über der Straße, `dDir`/`dT` Drift und Ladung.
Ein Schritt (`drive.js`) ruft der Reihe nach die Bausteine; was alle brauchen (Lage, Untergrund, Werte des Sets), steht in `CAR`.
- **Tempo:** Schub fällt mit dem Tempo ab. Gras, Bremse, Kurven und enger Drift bremsen. **Steigung** verschiebt das Höchsttempo
  (`GEFAELLE`: bergauf 5 bis 9 % langsamer, bergab 4 bis 7 % schneller auf den steilsten Stücken, Schwere merken es stärker).
- **Lenkung und Haftung:** Der Stick dreht das Fahrzeug, die Fahrtrichtung folgt mit der Seitenhaftung des **Untergrunds** (Asphalt, nass, Erde,
  Schnee, Eis; die Traktion des Sets mildert). In **Steilkurven** lenkt es sich zur tieferen Seite leichter.
- **Drift:** Hüpfer → Seite wählen → Radius mit dem Stick stellen → loslassen = Turbo. Zwei Arten (`DRIFTART`): Karts schwingen weit aus
  (36 bis 220 m), Bikes kippen sofort hinein (31 bis 190 m) und laden etwas langsamer. Geladen wird nach der wirklich gefahrenen Kurve.
- **Sprung:** Rampen, Lücken und Landungen in `height.js`. Ein Trick in der Luft gibt bei der Landung einen Boost, länger je länger der Flug.
- **Mauern:** Grenze ist die gezeichnete Mauer minus halbe Fahrzeugbreite, jede Stufe neben dem Fahrzeug zählt wie eine Mauer. An offenen
  Kanten sind Pfosten fest, dazwischen fällt man.
- **Rempler:** je Fahrzeug zwei Kreise, gewichtet mit dem Gewicht des Sets.
- **Optik getrennt:** Federn, Neigen, Lehnen und Räder entstehen beim Zeichnen (`vehicles/motion.js`, `characters/`). Sie verzögern die Steuerung nie.

## Rendering
- WebGL ohne MSAA, Pixelratio höchstens 1,6 (Stufen in `render/quality_perf.js`), ACES-Tonemapping, ein Schattenlicht, Bloom, Nebel.
- **Ein Material für alles Selbstgebaute** (`core/forge.js`): Farbe, Rauheit, Metall, Leuchten und Wind stehen in den Ecken. Deshalb lassen
  sich Netze zusammenfassen, und ein Fahrzeug kostet wenige Zeichenaufrufe.
- **Nachtlicht ohne Lampen** (`world/lamplight.js`): Alle Laternen werden beim Laden in Straße, Land und Teile eingerechnet.
- **Tausende Teile, wenige Aufrufe** (`world/prop_field.js`, `render/view.js`): nach Kartenfeld gruppiert, ferne Teile einfacher, Unsichtbares gar nicht.
- **Effekte** sind Vierecke eines einzigen Netzes (`fx/particles.js`).
- Alle Shader werden vor dem Start übersetzt (`warmUp` in `game/loading.js`). Danach darf kein neues Programm entstehen, sonst ruckelt es.
- **Regel für eigene Shader:** jede `pow()`-Basis und jede Ausgabe begrenzen, sonst gibt es NaN und schwarze Bilder auf iPhone/Metal.
- **Animation:** Skelett mit 24 Knochen und 25 Gesichtsformen je Fahrer, bewegt durch Code (`characters/`), keine fertigen Clips.

## Asset-Pipeline
- **Eigene Modelle:** Baupläne in `tools/forge/` (Python + `bpy`) → GLB ohne Texturen. Anleitung: `tools/forge/README.md`.
- **Auslieferung:** `tools/build.py` packt jedes Modell (`vela.glb` → `vela.glb.gz`, zusammen rund halb so groß). Das Spiel lädt die gepackte Datei
  und entpackt sie selbst (`core/loader.js`), ein alter Browser und jeder zweite Versuch
  nach einem Fehler bekommen die ungepackte. Wer ein Modell ändert, ändert nur die `.glb` und baut neu.
- **Modelle des Owners** (AyVe, Queen Sirin): `tools/ayve_game.py`, `tools/forge/originale.py`. Kulissen des Kronenrings: Meshy → `tools/glb_slim.py`.
- **Klänge:** ElevenLabs-MP3s in `assets/sfx/`, nahtlose Musikschleifen mit `tools/musik_schleife.py`, erzeugte Klänge in `audio/`. Quellen: `AUDIO_QUELLEN.md`.

## Engine-Portabilität (falls später Unity)
| Teil | Wiederverwendbar? |
|---|---|
| GLB-Modelle, Baupläne, Texturen, MP3s | ja, direkt |
| `config/`, `ITEMS.md`, Streckenpunkte und `layout.js` | ja, als Daten |
| Fahrmodell, KI, Item-Regeln | Logik übertragbar, Code neu (JS → C#) |
| Rendering, Shader, Animation im Code, Anzeigen, Touch-Stick, PWA | neu bauen |

Grundregel: Spielregeln und Werte als **Daten** halten und nicht in Zeichencode verstecken.

## Werkzeug-Grenzen (Stand 2026-12-24, veränderliche Punkte vor Nutzung neu prüfen)
- Die Cloud-Sitzung hat **keine echte GPU**. Chromium läuft mit SwiftShader, Leistungswerte taugen also nur für Vorher/Nachher.
  Echte FPS gibt es nur auf dem Zielgerät.
- Claude **kann nicht hören und keine Videos ansehen**. Ton wird über Spektren und Pegel gemessen, Videos über Standbilder
  (ffmpeg ist vorhanden).
- Blender und Meshy laufen nur, wenn der Rechner des Owners verbunden ist und Blender mit Addon läuft. Meshy-Credits waren zuletzt aufgebraucht.
  Dateien von dort gehen über den Thread oder die Projektdateien ins Repo.
- ElevenLabs: Sound-Generierung bis ca. 30 s, die Musik-API ist kostenpflichtig.
- GitHub: Arbeit läuft auf Branches mit PRs, gemergt wird nur nach Freigabe des Owners. Die Pages-API ist gesperrt, den Deploy sieht man über Actions-Runs.
- Modellwahl: Eine Sitzung kann ihr Modell nur wechseln, wenn ihr dafür ein Werkzeug zur Verfügung steht. Sonst gibt sie eine Empfehlung.
