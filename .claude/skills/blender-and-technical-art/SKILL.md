---
name: blender-and-technical-art
description: Turbo Arena asset pipeline (Blender via MCP on the owner's computer, Meshy, Poly Haven, GLB export, slimming, splitting, UV/textures, LOD) - use when making, importing, splitting or optimising any 3D asset.
---
# Blender & Technical Art

**Zweck:** Sauberer, wiederholbarer Weg von der Idee zum schlanken GLB im Spiel, und portabel bleiben (Blender und glTF).

**Wann:** neues Modell, Modell trennen oder verkleinern, Texturen, LOD, Export-Probleme.

## Werkzeuge
Verfügbarkeit, Versionen und Credits **vor jeder Planung neu prüfen** (z. B. Addon-Status über das Blender-MCP abfragen). Diese Liste ist nur ein Stand.
- **Blender über Blender-MCP** auf dem Rechner des Owners. Geht nur, wenn der Rechner verbunden ist, Blender offen ist und das Addon verbunden ist.
- **Meshy** (über das Blender-Addon), **Poly Haven** für freie Texturen und HDRIs. Stand 2026-12-13: Meshy-Credits aufgebraucht, darum Blender bevorzugt.
- **Modell-Werkstatt `tools/forge/`** (Python + `bpy`, läuft ohne den Rechner des Owners): erster Weg für alles Neue. Anleitung und Designsprache: `tools/forge/README.md`.
- Repo-Tools für fremde Modelle: `tools/glb_slim.py` (nur Grundfarbe, Textur verkleinern), `tools/glbio.py` (GLB lesen/schreiben, Teile),
  `tools/fans.py`, `tools/garden.py` (mit `bpy`).
- Dateien vom Modellier-Rechner kommen über den Thread oder die Projektdateien ins Repo, nicht direkt per git.

## Standards
- `.blend`-Originale bleiben beim Owner gesichert, Meshy-Originale liegen in `assets/models/map/src/`.
- Export als **GLB**, Y nach oben, Ursprung am Boden, Meter, benannte Teile, angewendete Transformationen.
- Modelle aus der Werkstatt haben keine Texturen. Fremde Modelle: eine Textur (Atlas), keine Normal- oder ORM-Karten. Budgets: siehe `rendering-and-performance`.
- Zwei Fassungen: nah (`name`) und fern (`name~`). Viele gleiche Teile als Instanzen.
- Lizenzen von Fremd-Assets prüfen (nur CC0 oder frei für kommerziell) und notieren.

## Ablauf
Brief (Größe in m, Budget, Teile) → Modell → Export → `glb_slim.py` → ins Spiel → interne Sichtprüfung aus der Rennkamera →
Größe und Ladezeit messen (`tests/loadsize.js`).

## Qualitätskriterien
Keine umgedrehten Normalen, keine fehlenden Texturen, richtige Größe im Vergleich zum Kart, Budget eingehalten oder Abweichung begründet.

## Typische Fehler
Zusammengeschmolzene Meshy-Netze nicht getrennt. Zu große Texturen. Lokale Rechner-Pfade im Code. Fremd-Assets ohne Lizenzprüfung.

## Schnittstellen
`character-production`, `vehicle-production`, `environment-and-level-design`, `rendering-and-performance`.

## Ressourcen
Blender-Arbeit braucht den verbundenen Rechner des Owners. Aufträge bündeln, ein Durchlauf für mehrere Modelle.
