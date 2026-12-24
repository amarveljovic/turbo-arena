---
name: rendering-and-performance
description: Turbo Arena rendering quality, speed and all asset budgets (polygons, textures, memory, load size, frame time, draw calls, shaders, quality tiers) - use for "ruckelt", FPS, load time, or any change that adds geometry, textures, materials or post effects.
---
# Rendering & Performance

**Zweck:** schöne Grafik bei stabilen 60 FPS auf dem Zielgerät, ohne Hänger. Dieser Skill ist die **einzige Stelle für Budgets**.

**Wann:** neue Grafik oder Assets, Shader, Licht, Schatten, Post-Effekte, Ruckeln, Ladezeit, Qualitätsstufen.

## Wo
Renderer und Helfer `src/core/base.js`, Himmel und Licht je Strecke in `src/tracks/<strecke>/`, Batching `src/render/static_batching.js`, Qualitätsstufen
`TIERS` und FPS in `src/render/quality_perf.js`, Vorwärmen `warmUp` in `src/game/loading.js`, gepackte Modelle `src/core/loader.js`, Messwerkzeuge
in `tests/README.md`.

## Budgets (messbare Zielwerte)
Zielgerät: aktuelles iPhone im Browser/PWA, Qualitätsstufe „Hoch“, Stromsparmodus aus. Die Zahlen sind Ziele, keine Naturgesetze.
| Größe | Zielwert | Gemessen mit | Letzter Stand |
|---|---|---|---|
| Bildrate | 60 FPS stabil | FPS-Anzeige im Spiel (nur Gerät) | 60 FPS (v17.2, Gerät) |
| Längster Frame im Rennen | ≤ 20 ms | FPS-Anzeige (Gerät) | 17–21 ms (v17.2) |
| Neue Shader nach dem Start | 0 | `tests/leistung.js` | 0 auf beiden Strecken (v27.0) |
| Übrig nach „Nochmal fahren“ | nichts | `tests/neustart.js` | nichts (v27.0) |
| Zeichenaufrufe, alle 12 Fahrer im Bild | ≤ letzter Stand +5 % | `tests/leistung.js` | Mittel 279 Kronenring, 254 Traumgipfel, höchstens 366 (v27.0) |
| Dreiecke, alle 12 Fahrer im Bild | ≤ letzter Stand +5 % | wie oben | Mittel 0,66 Mio Kronenring, 0,64 Mio Traumgipfel, höchstens 0,83 Mio (v27.0) |
| Download bis zum Startknopf | ≤ letzter Stand, Zuwachs begründet | `tests/loadsize.js` | 12,6 MB Kronenring, 12,8 MB Traumgipfel (v27.0, Modelle gepackt; davor 20,2 und 23,6 MB) |
| Fahrer-Modell | lod0 ≤ 1 MB, lod1 ≤ 0,6 MB | Dateigröße | ca. 0,8–1,0 / 0,3–0,6 MB |
| Item-Modell | ≤ 3.000 Dreiecke, Textur ≤ 512 px | Blender / `glbio.py` | – |
| Fahrer-Textur | ≤ 1024 px, eine Grundfarbtextur | `glb_slim.py` | – |
| Deko-Textur | ≤ 512 px, Wiederholungen als InstancedMesh | – | – |

**Abweichungen** sind erlaubt, wenn sie begründet werden (was wird dafür sichtbar besser?) und am Zielgerät bewertet werden.
Ohne Gerätemessung gilt eine Überschreitung als offen, nicht als „passt schon“. Der „Letzte Stand“ wird bei jeder Messung aktualisiert.

## Standards
Instancing und Zusammenfassen statt vieler Einzelmeshes. Lichter nie im Rennen an- und ausschalten (erzeugt neue Shader).
Teure Effekte nur, wenn sie am Handy sichtbar etwas bringen, und mit Abschaltung in Stufe „Niedrig“.
In eigenen Shadern `pow()`-Basen und Ausgaben begrenzen (NaN gibt schwarze Bilder auf Metal). Keine Objekte pro Frame neu anlegen.

## Ablauf
Vorher messen → ändern → gleich messen → Tabelle vorher/nachher. **SwiftShader-Zahlen sind nur Vergleichswerte.** Echte FPS gibt es nur auf dem Zielgerät.

## Typische Fehler
SwiftShader-Wert als Gerätewert ausgegeben. Effekt nur in „Hoch“ getestet. Stromsparmodus vergessen (30-FPS-Grenze). Budget überschritten, ohne es zu sagen.

## Schnittstellen
Alle Content-Skills holen ihre Budgets hier. `qa-and-testing` für Abnahme.

## Ressourcen
Nur messen, was sich geändert hat. Volle Perf-Runde nur zum Release.
