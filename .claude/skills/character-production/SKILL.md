---
name: character-production
description: Turbo Arena rider/character design and model quality (12 riders, AyVe first) - use when creating, changing or reviewing a driver's look, silhouette, face, materials or readiness.
---
# Character Production

**Zweck:** Fahrer, die man sofort erkennt, die zum Spielstil passen und auf dem Handy flüssig laufen.

**Wann:** neuer Fahrer, Fahrer überarbeiten (Modell, Gesicht, Farben, Material), Fahrer-Bewertung.

## Stand
12 Fahrer (Liste und Werte in `src/config/fahrwerte.js` → `STATS`, Referenzbilder in `design/board/`). Die Modelle sind Meshy-GLBs
in `assets/models/<name>_lod0/1.glb`. **AyVe ist der Vorreiter:** getrennt in Karosserie, Fahrer und Kopf, mit Gesicht als Decal
(`src/characters/face.js`). Alles, was bei AyVe klappt, wird danach auf die anderen 11 übertragen.

## Standards
- Eigene Silhouette: Man erkennt den Fahrer auch klein auf der Minikarte oder 30 m voraus. Nichts aus anderen Spielen nachbauen.
- Proportionen: Chibi und Spielzeug-Look, großer Kopf, Gesicht von hinten-oben lesbar (das ist die Rennkamera).
- Material: Für den flachen Toy-Look reicht eine Grundfarbtextur (`tools/glb_slim.py` entfernt Normal-, Metall- und Rauheitskarten).
- Budgets (Größe, Textur, Dreiecke): siehe `rendering-and-performance`.
- Teile benannt und getrennt (Karosserie, Fahrer, Kopf, Räder), damit Animation und Gesicht funktionieren.

## Ablauf
Referenz und Brief → Modell (Blender oder Meshy, siehe `blender-and-technical-art`) → schlank machen und Teile trennen →
in `SKINS` (`racers/racers.js`) eintragen → intern aus der Rennkamera prüfen → Gesicht und Animation (`animation-production`) → QA.

## Qualitätskriterien
Kein Z-Fighting oder Löcher aus der Rennkamera, Lesbarkeit bei lod1, Ladezeit gleich oder besser (`tests/loadsize.js`),
keine neuen Shader nach dem Start (`tests/hitch.js`).

## Typische Fehler
Meshy-Modelle sind ein einziges zusammengeschmolzenes Netz: Ohne Trennen gibt es keine Animation. Texturen werden zu groß.
Ein Fahrer wird fertig gemeldet, obwohl er nur als Modell existiert.

## Schnittstellen
`animation-production` (Rig, Gesicht), `vehicle-production` (Sitz, Hände am Lenker), `blender-and-technical-art` (Export), `rendering-and-performance` (Budget).

## Ressourcen
Werkzeug-Verfügbarkeit (Meshy-Credits, Blender) vorher prüfen, siehe `blender-and-technical-art`. Vorschaubilder nur bei wichtigen Gestaltungsentscheidungen oder auf Wunsch zeigen.
