---
name: blender-and-technical-art
description: Turbo Arena asset pipeline (Blender MCP on Amar's Mac, Meshy, GLB export, slimming, UV/textures, LOD) - use when making, importing, splitting or optimising any 3D asset.
---
# Blender & Technical Art

**Zweck:** Sauberer, wiederholbarer Weg von der Idee zum schlanken GLB im Spiel, und portabel bleiben (Blender und glTF).

**Wann:** neues Modell, Modell trennen oder verkleinern, Texturen, LOD, Export-Probleme.

## Werkzeuge (tatsächlich vorhanden)
- **Blender-MCP** auf Amars MacBook (Blender 5.3). Geht nur, wenn der Mac an ist, Blender offen ist und „Connect“ gedrückt ist. Amar Schritte einfach erklären.
- **Meshy** (über das Blender-Addon): Credits aktuell **leer**. **Poly Haven** für freie Texturen und HDRIs.
- Container-Tools: `tools/glb_slim.py` (nur Grundfarbe, Textur verkleinern), `tools/glbio.py` (GLB lesen/schreiben, Teile),
  `tools/wheels.py` (Räder trennen), `tools/fans.py`, `tools/garden.py` (mit `bpy`).
- Weg der Dateien: Mac → Projektdateien/Thread → Container → Repo. Der Mac hat kein git.

## Standards
- `.blend`-Originale bleiben auf dem Mac („CLAUDE ZUGRIFF (BLENDER)“), Meshy-Originale in `assets/models/map/src/`.
- Export als **GLB**, Y nach oben, Ursprung am Boden, Meter, benannte Teile, angewendete Transformationen.
- Eine Textur pro Modell (Atlas), ≤ 1024 px für Fahrer und Items, ≤ 512 px für Deko. Kein Normal/ORM für den Toy-Look.
- LOD: lod0 für Spieler und Nähe, lod1 etwa halb so viele Dreiecke. Viele gleiche Teile als InstancedMesh.
- Lizenzen von Fremd-Assets prüfen (nur CC0 oder frei für kommerziell) und notieren.

## Ablauf
Brief (Größe in m, Dreiecks-Budget, Teile) → Modell → Export → `glb_slim.py` → ins Spiel → Standbild prüfen → Größe und
Ladezeit messen (`tests/loadsize.js`).

## Qualitätskriterien
Keine umgedrehten Normalen, keine fehlenden Texturen, richtige Größe im Vergleich zum Kart, Download-Größe dokumentiert.

## Typische Fehler
Zusammengeschmolzene Meshy-Netze nicht getrennt. 4K-Texturen. Mac-Pfade im Code. Fremd-Assets ohne Lizenzprüfung.

## Schnittstellen
`character-production`, `vehicle-production`, `environment-and-level-design`, `rendering-and-performance`.

## Ressourcen
Blender-Arbeit kostet Amars Zeit (Mac an). Aufträge bündeln, ein Durchlauf für mehrere Modelle.
