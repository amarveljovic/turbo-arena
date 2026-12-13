---
name: rendering-and-performance
description: Turbo Arena rendering quality and speed on iPhone (60 FPS budget, draw calls, triangles, shaders, shadows, bloom, quality tiers, load size, hitches) - use for "ruckelt", FPS, load time, or any change that adds visible geometry, materials or post effects.
---
# Rendering & Performance

**Zweck:** schöne Grafik bei stabilen 60 FPS auf dem iPhone, ohne Hänger.

**Wann:** neue Grafik, Shader, Licht, Schatten, Post-Effekte, Ruckeln, Ladezeit, Qualitätsstufen.

## Wo
Renderer und Helfer `src/00_core.js`, Licht `01`, Batching `13`, Qualitätsstufen `TIERS` und FPS in `src/30_perf.js`,
Vorwärmen `warmUp` in `22`, Messwerkzeuge in `tests/README.md`.

## Budget
- iPhone: 60 FPS, längster Frame ≤ ca. 20 ms (Amars Messung v17.2: 60 FPS, 17–21 ms, Stufe 0).
- **Null** neue Shader-Programme, Texturen oder Geometrien nach dem Start (`tests/hitch.js`).
- Zeichenaufrufe und Dreiecke nicht über dem letzten Stand (Vergleich mit `tests/bench.js` / `perf18.js` vorher und nachher).
- Download vor dem Start nicht größer ohne Grund (`tests/loadsize.js`).

## Standards
Instancing und Zusammenfassen statt vieler Einzelmeshes. Lichter nie im Rennen an- und ausschalten (erzeugt neue Shader).
Teure Effekte nur, wenn sie am Handy sichtbar etwas bringen, und mit Abschaltung in Stufe „Niedrig“.
Eigene Shader begrenzen (`pow`, NaN). Keine Objekte pro Frame neu anlegen.

## Ablauf
Vorher messen → ändern → gleich messen → Tabelle vorher/nachher. **SwiftShader-Zahlen sind nur Vergleichswerte**, echte FPS
nur durch Amar am iPhone (FPS-Anzeige im Spiel).

## Typische Fehler
SwiftShader-Wert als iPhone-Wert ausgeben. Effekt nur in „Hoch“ getestet. Stromsparmodus vergessen (30-FPS-Hinweis).

## Schnittstellen
Alle Content-Skills liefern Budgets hierhin. `qa-and-testing` für Abnahme.

## Ressourcen
Nur messen, was sich geändert hat. Volle Perf-Runde nur zum Release.
