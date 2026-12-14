# Technische Architektur (Stand v21.9)

Kurzfassung für alle Fachbereiche. Wo genau etwas im Code steht, sagt `CODEMAP.md`.

## Technik, die wirklich benutzt wird
- **Three.js r158**: liegt lokal in `vendor/three/` und wird per Import-Map in `index.html` geladen. Von den Zusatzteilen
  (`examples/jsm`) werden genutzt: EffectComposer, RenderPass, UnrealBloomPass, OutputPass, ShaderPass (+ ihre Shader),
  GLTFLoader, BufferGeometryUtils, RoundedBoxGeometry.
- **WebGL 2** in der Praxis (r158 fällt nur auf alten Geräten auf WebGL 1 zurück). Es gibt keinen eigenen WebGL-Code.
- **JavaScript** als Browser-Modul, kein TypeScript, kein npm, kein Bundler. Die Bausteine `src/<paket>/*.js` (Übersicht `CODEMAP.md`) teilen sich einen
  gemeinsamen Bereich, `tools/build.py` hängt sie hintereinander zu `game.js`.
- **Eigene Physik**, keine Physik-Engine. **Web Audio API** für Synth-Klänge und MP3s.
- PWA: `sw.js` (Cache-Version kommt aus dem Build), `manifest.webmanifest`, GitHub Pages aus `main`.
- **Nur Werkzeuge, nicht im Spiel:** `tests/*` (Playwright aus der Test-Umgebung, headless Chromium), `tools/*.py`
  (Build, GLB-Bearbeitung, teils mit `bpy`). Es gibt kein `package.json`.

## Spielschleife (`src/game/loop.js`, `step()` in `src/physics/step.js`)
`requestAnimationFrame` → `loop()`: Die Frame-Zeit wird auf den echten Bildschirmtakt eingerastet (`pace()`) und auf höchstens
0,05 s begrenzt. `step(dt)` holt Eingabe und KI einmal pro Frame. Seit v23 rechnet es `drive()` mit **festem Zeitschritt**
(`PHYS.h` = 1/120 s, Zeitspeicher `PHYS.acc`): bei 30/60/120 FPS sind es genau 4/2/1 Schritte, bei 90/144 FPS wechselnd. Die Physik
darf dabei höchstens einen Schritt vorlaufen; `render()` zeichnet Position und Ausrichtung dazwischen (`physLerp` in `physics/step.js`, nur für
das Zeichnen, danach wird der echte Zustand zurückgesetzt). Glättungen rechnen exakt mit `ek(k,dt) = 1 − e^(−k·dt)`.

## Fahrphysik (`drive()` in `src/physics/drive.js`, Werte in `src/config/fahrwerte.js`)
Fahrer-Zustand: `spd` (Tempo), `vh` (Fahrtrichtung = wohin es wirklich fährt), `h` (Nase = `vh` + `slip`), `yr` (Drehrate),
`y/vy` (Höhe), `dDir` und `dT` (Driftrichtung und -ladung in Einheiten). `slip` = `gsl` (Haftungs-Nachlauf) + `dsl` (Driftwinkel).
Fahrerwerte = Fahrer × Fahrzeug × Reifen (`statsOf`, Tabellen `STATS`, `FAHRZEUGE`, `REIFEN`, `SET`).
- **Antritt:** `x = 1 − spd/top`, `spd += (antritt·x + antrittRest·√x)·laengs·dt` (in der Luft × `luftSchub`). Ausrollen, Bremse,
  Gras und Kurvenbremse wirken als feste Verzögerung. Im Drift sinkt `top` um bis zu `driftTempo` (eng mehr).
- **Lenken (v23):** Ziel-Drehrate = Lenkung · `lenkKraft` · Untergrund-`lenk`, bei Tempo (bis 125 % im Turbo) weniger. `yr` folgt mit
  Trägheit (`lenkFolgt`, schwere Fahrer minimal träger). Die Drehrate dreht die **Nase**; die Fahrtrichtung folgt ihr mit der
  Seitenhaftung des Untergrunds (`UNTERGRUND[..].seite`, Asphalt 36/s, Eis 4/s), höchstens `maxRutsch` Abstand. Einlenken 40 ms,
  Zurück zur Mitte etwas weicher (`lenkZurueck`).
- **Untergrund:** `surfOf()` mischt Asphalt / nass (Regen-Item) / Erde (Gras, weich überblendet) / Eis (nur Test: `r.testSurf`);
  `traktion` der Fahrer mildert die Abweichung von Asphalt.
- **Drift:** Hüpfer → Richtung wählen → der Stick stellt den Radius ein (`DR` 36/80/220 m, linear in 1/R), Drehrate = Tempo/Radius,
  Nase im Driftwinkel. Gegenlenken verschiebt die Richtung sofort ein wenig (`DR.kick`). Loslassen: der Winkel baut sich mit
  `driftErholung` ab, `driftAusgang` davon geht in die Fahrtrichtung, kurz weniger Seitenhaftung (`nachDriftGrip`).
- **Ladung (v23):** Einheiten pro 1/60 s = `LADUNG.proBild` (weit..eng, nach gefahrener Krümmung) × Tempo-Anteil × Mini-Turbo-Wert,
  ab dem Hüpfer, nie an der Wand, nichts über Stufe 3 hinaus. Schwellen `LV` 216/462/708, Turbo `BOOST` [Dauer, Faktor, Schub].
- **Strecke:** Die Fahrer bewegen sich frei in x/z. Ihre Lage zur Strecke ergibt sich aus Mittellinien-Punkten (`P`, `NL`,
  seitlicher Abstand `lat`). Wände, Gras, Rampen, Brücken und Sprünge sind eigene Rechnungen. Rempler zwischen Fahrern:
  je zwei Kreise (`CONT`), gewichtet mit `GEWICHT`/`STATS`.
- **Optik getrennt von Physik:** Rollen, Neigen, Fahrer-Lehnen, Wippen und Räder entstehen nur beim Zeichnen
  (`riderAnim()` in `vehicles/rider_rig.js`, Kamera und Drift-Optik in `render/`). Sie verzögern die Steuerung nie.

## Rendering
- WebGLRenderer ohne MSAA, Pixelratio höchstens 1,6 (Stufen `TIERS` in `render/quality_perf.js`), ACES-Tonemapping, PCF-Schatten von einer Sonne,
  Bloom über EffectComposer, Nebel, Umgebungs-Map über PMREMGenerator.
- Materialien: meist MeshStandard/MeshBasic (wenige Physical), viele per `onBeforeCompile` erweitert (Wind, Zuschauer,
  Fahrer-Kontur), dazu wenige eigene ShaderMaterials (z. B. Turbo-Flamme). **Regel:** In eigenen Shadern jede `pow()`-Basis
  und jede Ausgabe begrenzen, sonst gibt es NaN und schwarze Bilder auf iPhone/Metal (v19.3).
- Modelle: GLB (Meshy oder Blender) über GLTFLoader. `*_lod0.glb` für den Spieler, `*_lod1.glb` für Gegner. Deko läuft viel
  über InstancedMesh, Statisches wird zusammengefasst (`render/static_batching.js`). Shader werden vor dem Start vorgewärmt (`warmUp`), nach dem Start
  dürfen keine neuen Programme entstehen (`tests/hitch.js`).
- Animation: **keine Skelette, kein AnimationMixer.** Alles ist prozedural: Räder, Lenken, Fahrer-Rig mit Zwei-Knochen-Armen,
  Gesicht als Decal-Atlas (`characters/face.js`), Zuschauer über Vertex-Gewichte im Shader.

## Asset-Pipeline
Meshy oder Blender (über Blender-MCP auf dem Rechner des Owners) → GLB → `tools/glb_slim.py` (nur Grundfarbe, kleinere
Texturen) → teils `tools/wheels.py` / `glbio.py` (Teile trennen: Karosserie, Fahrer, Kopf, Räder) → `assets/models/`.
Originale: `assets/models/map/src/`, `.blend`-Dateien bleiben beim Owner gesichert.
Klänge: ElevenLabs-MP3s in `assets/sfx/` plus Synth-Klänge in `src/audio/sfx_synth.js`. Quellen und Lizenzen stehen in `AUDIO_QUELLEN.md`.

## Engine-Portabilität (falls später Unity)
| Teil | Bei Unity wiederverwendbar? |
|---|---|
| GLB-Modelle, Texturen, `.blend`-Originale, MP3s | ja, direkt importierbar |
| Fahrwerte `config/fahrwerte.js`, `STATS`, `ITEMS.md`-Tabellen, Streckenpunkte `PTS` | ja als Daten (nach C#/JSON übertragen) |
| Physik-Formeln (`drive()`), KI-Logik, Item-Regeln | Logik übertragbar, Code muss neu geschrieben werden (JS → C#) |
| Rendering, eigene Shader, `onBeforeCompile`-Tricks, prozedurale Animation, HUD/Menüs (HTML/CSS), Touch-Stick, PWA | neu bauen |

Grundregel ab jetzt: Spielregeln und Werte als **Daten** halten (Tabellen in `config/fahrwerte.js` und `.md`) und nicht in
Zeichencode verstecken. Neue Animationen nach Möglichkeit als exportierbare glTF-Clips planen.

## Werkzeug-Grenzen (Stand 2026-12-13, veränderliche Punkte vor Nutzung neu prüfen)
- Die Cloud-Sitzung hat **keine echte GPU**. Chromium läuft mit SwiftShader, Leistungswerte taugen also nur für Vorher/Nachher.
  Echte FPS gibt es nur auf dem Zielgerät.
- Claude **kann nicht hören und keine Videos ansehen**. Ton wird über Spektren und Pegel gemessen, Videos über Standbilder
  (ffmpeg ist vorhanden).
- Blender und Meshy laufen nur, wenn der Rechner des Owners verbunden ist und Blender mit Addon läuft. Meshy-Credits waren zuletzt aufgebraucht.
  Dateien von dort gehen über den Thread oder die Projektdateien ins Repo.
- ElevenLabs: Sound-Generierung bis ca. 30 s, die Musik-API ist kostenpflichtig.
- GitHub: Arbeit läuft auf Branches mit PRs, gemergt wird nur nach Freigabe des Owners. Die Pages-API ist gesperrt, den Deploy sieht man über Actions-Runs.
- Modellwahl: Eine Sitzung kann ihr Modell nur wechseln, wenn ihr dafür ein Werkzeug zur Verfügung steht. Sonst gibt sie eine Empfehlung.
