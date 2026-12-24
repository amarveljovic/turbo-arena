---
name: environment-and-level-design
description: Turbo Arena tracks and surroundings (Kronenring layout, readability, walls, ramps, shortcuts, decoration, vegetation, atmosphere, new tracks) - use when changing or creating track geometry, props or scenery.
---
# Environment & Level Design

**Zweck:** Strecken als Spielerlebnis: gut lesbar, mit Linienwahl, Drift-Kurven, Sprüngen und Momenten, schön, aber flüssig.

**Wann:** Streckenverlauf, Wände, Rampen, Abkürzungen, Hindernisse, Deko, Vegetation, Licht und Stimmung, neue Strecke.

## Wo
Je Strecke ein Paket `src/tracks/<strecke>/` (Punkte, Abschnitte, Aussehen, Leben), Gemeinsames in `src/track/` (Vertrag `TRACK`, Geometrie, Hindernisse)
und `src/world/` (Baukasten: Land, Straße, Lampenlicht, Teile, Zuschauer). Schritt für Schritt: `src/track/README.md`, Abschnitt „Neue Strecke“.
Modelle: `tools/forge/`. Vorlagen des Kronenrings: `design/kronenring_raster.jpg`.

## Standards
- **Lesbarkeit vor Deko:** Kurven früh erkennbar, Hindernisse sichtbar, kein Deko-Teil auf der Ideallinie.
- Kontakt erst an sichtbaren Kanten (keine unsichtbaren Wände, v15.1).
- Jede Kurve ist mit Drift fahrbar, alle drei Linien (innen, Mitte, außen) ohne Wandkontakt.
- Wiederverwendbare Teile statt Einzelstücke, Wiederholungen als Instanzen. Kronenring: Deko ohne neue `rnd()`-Aufrufe (stattdessen `rnd4`).
- Jede Strecke hat ihre eigene Welt, alle sprechen dieselbe Designsprache. Geteilte Pakete nennen nie ein Bauwerk einer Strecke.

## Ablauf
Ziel und Spielmoment → Weg und Abschnitte → KI-Rennen (`tests/track_race.js`) → Wände (`tests/track_walls.js`) →
Deko → Leistung (`tests/leistung.js`) → interne Sichtprüfung aus der Rennkamera (`tests/studio.js`).

## Typische Fehler
Strecke umgebaut, aber KI-Linie und Minikarte nicht angepasst. Deko erzeugt nach dem Start neue Shader. Ein neuer `rnd()`-Aufruf verschiebt die ganze Zufallsdeko.

## Schnittstellen
`gameplay-and-physics` (Fahrbarkeit), `rendering-and-performance`, `blender-and-technical-art`.

## Ressourcen
Ein Abschnitt pro Auftrag. Vorschaubilder nur bei wichtigen Gestaltungsentscheidungen oder auf Wunsch zeigen. Budgets: `rendering-and-performance`.
