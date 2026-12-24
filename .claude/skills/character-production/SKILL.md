---
name: character-production
description: Turbo Arena rider/character design and model quality (12 riders, AyVe first) - use when creating, changing or reviewing a driver's look, silhouette, face, materials or readiness.
---
# Character Production

**Zweck:** Fahrer, die man sofort erkennt, die zum Spielstil passen und auf dem Handy flüssig laufen.

**Wann:** neuer Fahrer, Fahrer überarbeiten (Modell, Gesicht, Farben, Material), Fahrer-Bewertung.

## Stand (v27)
Zwölf Fahrer: Liste, Farben und Werte in `src/config/garage.js` (`RIDERS`). AyVe und Queen Sirin sind eigene Modelle des Owners und bleiben,
wie sie sind. Die anderen zehn entstehen in `tools/forge/fahrer.py` (Körperteile: `figure.py`) in der Designsprache „Sternenwerk“
(`tools/forge/README.md`): eigene Figur und Silhouette, gemeinsame Formen, Messing, Funkelstern, ein Leuchtakzent.

## Standards
- Eigene Silhouette: Man erkennt den Fahrer auch klein auf der Minikarte oder 30 m voraus. Nichts aus anderen Spielen nachbauen.
- Proportionen: Chibi und Spielzeug-Look, großer Kopf, Gesicht von hinten-oben lesbar (das ist die Rennkamera).
- Material: Farben nur aus `tools/forge/palette.py`, keine Texturen (nur AyVe und Queen Sirin haben welche).
- Budgets (Größe, Textur, Dreiecke): siehe `rendering-and-performance`.
- Gleiche Knochen- und Formnamen wie alle anderen (`figure.py`), damit Haltung, Gesicht und jedes Fahrzeug sofort passen.

## Ablauf
Brief → Bauplan in `fahrer.py` → bauen und in `tests/figuren.html` ansehen (Körper und alle Ausdrücke) → Eintrag in `RIDERS` →
intern aus der Rennkamera prüfen (`tests/studio.js`) → QA.

## Qualitätskriterien
Kein Z-Fighting oder Löcher aus der Rennkamera, Lesbarkeit in der fernen Fassung, Ladezeit gleich oder besser (`tests/loadsize.js`),
keine neuen Shader nach dem Start (`tests/leistung.js`).

## Typische Fehler
Fremde Modelle als ein zusammengeschmolzenes Netz: Ohne Skelett mit unseren Namen gibt es keine Animation. Texturen werden zu groß.
Ein Fahrer wird fertig gemeldet, obwohl er nur als Modell existiert.

## Schnittstellen
`animation-production` (Rig, Gesicht), `vehicle-production` (Sitz, Hände am Lenker), `blender-and-technical-art` (Export), `rendering-and-performance` (Budget).

## Ressourcen
Werkzeug-Verfügbarkeit (Meshy-Credits, Blender) vorher prüfen, siehe `blender-and-technical-art`. Vorschaubilder nur bei wichtigen Gestaltungsentscheidungen oder auf Wunsch zeigen.
