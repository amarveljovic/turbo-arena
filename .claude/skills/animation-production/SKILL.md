---
name: animation-production
description: Turbo Arena driver/vehicle animation (procedural rig today, faces, reactions, possible skeletal glTF pipeline) - use when adding or changing any rider motion, expression, gesture or animation system.
---
# Animation Production

**Zweck:** Fahrer und Fahrzeuge wirken lebendig und reagieren sichtbar auf das Spiel (Lenken, Drift, Turbo, Treffer, Sieg),
ohne die Steuerung zu verzögern.

**Wann:** neue Bewegung oder Emotion, Fahrer-Rig ändern, Frage „Skelett-Animation ja oder nein“.

## Stand (v27)
Alle zwölf Fahrer haben dasselbe Skelett (24 Knochen) und dieselben 25 Gesichtsformen. Bewegt werden sie durch Code, es gibt keine fertigen Clips:
- `src/characters/rig.js` löst Arme, Beine, Rumpf und Kopf. `driver_pose.js` sagt, was der Körper tut (greifen, lehnen, jubeln, ducken, Item halten).
- `src/characters/face.js`: Ereignis im Rennen → Ausdruck → Gesichtsformen. `swing.js`: Ohren, Schals, Schweife, Flügel schwingen nach.
- `src/vehicles/motion.js`: Federn, Nicken, Rollen, Lenkeinschlag, Räder. Zahlen dazu: `OPT` in `config/fahrwerte.js`.
- Zuschauer: Vertex-Gewichte im Shader (`src/world/crowd_fans.js`).

## Wann ein fertiger Clip statt Code
Code reicht für Reaktionen auf die Physik (Lehnen, Federn, Lenken), weil das immer synchron und billig ist. Clips (`THREE.AnimationMixer`)
lohnen sich erst für lange gestaltete Abläufe. Einführung nur als eigenes Projekt: ein Pilot, Kosten auf dem Handy messen, dann entscheiden.

## Standards
- Physik zuerst: Animation darf nie Eingabe oder Fahrzeugbahn verzögern (nur Zeichnung).
- Federn kritisch gedämpft (Dämpfung ≈ 2·√Feder), sonst schwingt es nach und wirkt wackelig.
- Eine Pose oder ein Ausdruck gilt für alle zwölf Fahrer (gleiche Knochen- und Formnamen).
- Kein Neuladen von Texturen im Rennen.

## Ablauf
Spielerlebnis-Satz → Auslöser im Spiel (Ereignis) → Pose oder Kurve festlegen → bei AyVe bauen → intern im Container
prüfen (Anfang, Mitte, Ende) → auf alle Fahrer prüfen (`tests/figuren.html`, `tests/studio.js`) → QA.

## Typische Fehler
Unterdämpftes Wippen (Nasenwackeln im Drift), Animation reagiert auf Eingabe statt auf Fahrzustand, eine Lösung nur für einen Fahrer.

## Schnittstellen
`character-production`, `vehicle-production`, `gameplay-and-physics` (Ereignisse), `rendering-and-performance` (Kosten).

## Ressourcen
Erst Werte in `OPT` ändern, bevor ein neues System gebaut wird. Modellwahl nach `CLAUDE.md`: Posen und Werte mit Sonnet, nur knifflige Rig-Mathematik mit Opus.
