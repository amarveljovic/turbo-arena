---
name: environment-and-level-design
description: Turbo Arena tracks and surroundings (Kronenring layout, readability, walls, ramps, shortcuts, decoration, vegetation, atmosphere, new tracks) - use when changing or creating track geometry, props or scenery.
---
# Environment & Level Design

**Zweck:** Strecken als Spielerlebnis: gut lesbar, mit Linienwahl, Drift-Kurven, Sprüngen und Momenten, schön, aber flüssig.

**Wann:** Streckenverlauf, Wände, Rampen, Abkürzungen, Hindernisse, Deko, Vegetation, Licht und Stimmung, neue Strecke.

## Wo
Strecke `src/track/track.js` (`PTS`, `at()`, `SEC`, Höhen `EL`), Paket `src/world/` (Kit, Wehrgang, Tribünen, Tunnel, Glocke, Außenmauer,
Garten, Szenerie), Batching `src/render/static_batching.js`. Vorlagen: `design/kronenring_raster.jpg`.

## Standards
- **Lesbarkeit vor Deko:** Kurven früh erkennbar, Hindernisse sichtbar, kein Deko-Teil auf der Ideallinie.
- Kontakt erst an sichtbaren Kanten (keine unsichtbaren Wände, v15.1).
- Jede Kurve ist mit Drift fahrbar, alle drei Linien (innen, Mitte, außen) ohne Wandkontakt (`tests/drift.js`).
- Wiederverwendbare Module (`KIT`), Instancing für Wiederholungen, Deko ohne neue `rnd()`-Aufrufe (stattdessen `rnd4`).
- Kronenring ist eine Strecke von vielen: Das Spiel insgesamt ist nicht burg-thematisch.

## Ablauf
Ziel und Spielmoment → Skizze oder Raster → Geometrie → Kanten- und Wandtest (`tests/walls.js`, `respawn.js`) → KI-Rennen →
Deko → Leistung (`tests/hitch.js`, `perf18.js`) → interne Sichtprüfung aus der Rennkamera (`tests/tour.js`).

## Typische Fehler
Strecke umgebaut, aber KI-Linie und Minikarte nicht angepasst. Deko erzeugt nach dem Start neue Shader. Ein neuer `rnd()`-Aufruf verschiebt die ganze Zufallsdeko.

## Schnittstellen
`gameplay-and-physics` (Fahrbarkeit), `rendering-and-performance`, `blender-and-technical-art`.

## Ressourcen
Ein Abschnitt pro Auftrag. Vorschaubilder nur bei wichtigen Gestaltungsentscheidungen oder auf Wunsch zeigen. Budgets: `rendering-and-performance`.
