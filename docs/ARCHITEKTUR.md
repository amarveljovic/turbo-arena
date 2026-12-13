# Technische Architektur (Stand v21.9)

Kurzfassung für alle Fachbereiche. Wo genau etwas im Code steht, sagt `CODEMAP.md`.

## Technik, die wirklich benutzt wird
- **Three.js r158**: liegt lokal in `vendor/three/` und wird per Import-Map in `index.html` geladen. Von den Zusatzteilen
  (`examples/jsm`) werden genutzt: EffectComposer, RenderPass, UnrealBloomPass, OutputPass, ShaderPass (+ ihre Shader),
  GLTFLoader, BufferGeometryUtils, RoundedBoxGeometry.
- **WebGL 2** in der Praxis (r158 fällt nur auf alten Geräten auf WebGL 1 zurück). Es gibt keinen eigenen WebGL-Code.
- **JavaScript** als Browser-Modul, kein TypeScript, kein npm, kein Bundler. Die Dateien `src/NN_*.js` teilen sich einen
  gemeinsamen Bereich, `tools/build.py` hängt sie hintereinander zu `game.js`.
- **Eigene Physik**, keine Physik-Engine. **Web Audio API** für Synth-Klänge und MP3s.
- PWA: `sw.js` (Cache-Version kommt aus dem Build), `manifest.webmanifest`, GitHub Pages aus `main`.
- **Nur Werkzeuge, nicht im Spiel:** `tests/*` (Playwright aus der Test-Umgebung, headless Chromium), `tools/*.py`
  (Build, GLB-Bearbeitung, teils mit `bpy`). Es gibt kein `package.json`.

## Spielschleife (`src/31_loop.js`, `step()` in `src/28_physics_guard.js`)
`requestAnimationFrame` → `loop()`: Die Frame-Zeit wird auf den echten Bildschirmtakt eingerastet (`pace()`) und auf höchstens
0,05 s begrenzt. `step(dt)` holt Eingabe und KI einmal pro Frame und rechnet dann `drive()` in **Unterschritten von ca. 1/120 s**.
Danach kommt `render()`. Das ist kein klassischer Fixed Timestep mit Zeitspeicher (Akkumulator), sondern ein variabler Schritt,
der in kleine Teile zerlegt wird.

## Fahrphysik (`drive()` in 28, Werte in `src/00_fahrwerte.js`)
Fahrer-Zustand: `spd` (Tempo), `vh` (Fahrtrichtung), `h` (Nase = `vh` + `slip`), `yr` (Drehrate), `y/vy` (Höhe), `dDir` und `dT`
(Driftrichtung und -ladung).
- **Antritt:** `x = 1 − spd/top`, `spd += (antritt·x + antrittRest·√x)·dt`. Ausrollen, Bremse, Gras und Kurvenbremse wirken als feste Verzögerung.
- **Lenken:** Ziel-Drehrate = Lenkung · `lenkKraft`, bei Tempo etwas weniger. `yr` folgt geglättet, dazu ein kleiner Rutschwinkel.
- **Drift:** Hüpfer → Richtung wählen → der Stick stellt den Radius ein (`DR` 36/80/220 m, linear in 1/R), Drehrate = Tempo/Radius.
  Ladung `dT` wächst je nach Enge, Stufen `LV`, Mini-Turbo `BOOST` beim Loslassen.
- **Strecke:** Die Fahrer bewegen sich frei in x/z. Ihre Lage zur Strecke ergibt sich aus Mittellinien-Punkten (`P`, `NL`,
  seitlicher Abstand `lat`). Wände, Gras, Rampen, Brücken und Sprünge sind eigene Rechnungen. Rempler zwischen Fahrern:
  je zwei Kreise (`CONT`), gewichtet mit `GEWICHT`/`STATS`.
- **Optik getrennt von Physik:** Rollen, Neigen, Fahrer-Lehnen, Wippen und Räder entstehen nur beim Zeichnen
  (`riderAnim()` in 21, Kamera und Drift-Optik in 29). Sie verzögern die Steuerung nie.

## Rendering
- WebGLRenderer ohne MSAA, Pixelratio höchstens 1,6 (Stufen `TIERS` in 30), ACES-Tonemapping, PCF-Schatten von einer Sonne,
  Bloom über EffectComposer, Nebel, Umgebungs-Map über PMREMGenerator.
- Materialien: meist MeshStandard/MeshBasic (wenige Physical), viele per `onBeforeCompile` erweitert (Wind, Zuschauer,
  Fahrer-Kontur), dazu wenige eigene ShaderMaterials (z. B. Turbo-Flamme). **Regel:** In eigenen Shadern jede `pow()`-Basis
  und jede Ausgabe begrenzen, sonst gibt es NaN und schwarze Bilder auf iPhone/Metal (v19.3).
- Modelle: GLB (Meshy oder Blender) über GLTFLoader. `*_lod0.glb` für den Spieler, `*_lod1.glb` für Gegner. Deko läuft viel
  über InstancedMesh, Statisches wird zusammengefasst (13). Shader werden vor dem Start vorgewärmt (`warmUp`), nach dem Start
  dürfen keine neuen Programme entstehen (`tests/hitch.js`).
- Animation: **keine Skelette, kein AnimationMixer.** Alles ist prozedural: Räder, Lenken, Fahrer-Rig mit Zwei-Knochen-Armen,
  Gesicht als Decal-Atlas (`21_face`), Zuschauer über Vertex-Gewichte im Shader.

## Asset-Pipeline
Meshy oder Blender (über Blender-MCP auf dem Rechner des Owners) → GLB → `tools/glb_slim.py` (nur Grundfarbe, kleinere
Texturen) → teils `tools/wheels.py` / `glbio.py` (Teile trennen: Karosserie, Fahrer, Kopf, Räder) → `assets/models/`.
Originale: `assets/models/map/src/`, `.blend`-Dateien bleiben beim Owner gesichert.
Klänge: ElevenLabs-MP3s in `assets/sfx/` plus Synth-Klänge in `src/19`. Quellen und Lizenzen stehen in `AUDIO_QUELLEN.md`.

## Engine-Portabilität (falls später Unity)
| Teil | Bei Unity wiederverwendbar? |
|---|---|
| GLB-Modelle, Texturen, `.blend`-Originale, MP3s | ja, direkt importierbar |
| Fahrwerte `00_fahrwerte.js`, `STATS`, `ITEMS.md`-Tabellen, Streckenpunkte `PTS` | ja als Daten (nach C#/JSON übertragen) |
| Physik-Formeln (`drive()`), KI-Logik, Item-Regeln | Logik übertragbar, Code muss neu geschrieben werden (JS → C#) |
| Rendering, eigene Shader, `onBeforeCompile`-Tricks, prozedurale Animation, HUD/Menüs (HTML/CSS), Touch-Stick, PWA | neu bauen |

Grundregel ab jetzt: Spielregeln und Werte als **Daten** halten (Tabellen in `00_fahrwerte.js` und `.md`) und nicht in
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
