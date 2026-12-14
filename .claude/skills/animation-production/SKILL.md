---
name: animation-production
description: Turbo Arena driver/vehicle animation (procedural rig today, faces, reactions, possible skeletal glTF pipeline) - use when adding or changing any rider motion, expression, gesture or animation system.
---
# Animation Production

**Zweck:** Fahrer und Fahrzeuge wirken lebendig und reagieren sichtbar auf das Spiel (Lenken, Drift, Turbo, Treffer, Sieg),
ohne die Steuerung zu verzögern.

**Wann:** neue Bewegung oder Emotion, Fahrer-Rig ändern, Frage „Skelett-Animation ja oder nein“.

## Stand (ehrlich)
Es gibt **keine Skelett-Animation und keinen AnimationMixer.** Alles läuft prozedural:
- `riderAnim()` in `src/vehicles/rider_rig.js`: Fahrer lehnt sich rein, Zwei-Knochen-Arme greifen das Lenkrad, Räder lenken und federn.
- Drift- und Turbo-Optik in `src/render/racer_frame.js` und `src/render/render.js` (Federn `OPT.*` in `config/fahrwerte.js`).
- Gesicht: Decal-Atlas mit Ausdrücken, Auslöser über `r.react/boost/place/item/fin` (`src/characters/face.js`).
- Zuschauer: Vertex-Gewichte im Shader (`tools/fans.py`).

## Wann Skelett statt prozedural
Prozedural reicht für Reaktionen auf Physik (Lehnen, Federn, Lenken), weil das immer synchron und billig ist.
Skelett-Clips (glTF-Skin + `THREE.AnimationMixer`, in r158 vorhanden) lohnen sich für **gestaltete Abläufe**:
Jubeln, Ärgern, Item werfen, Siegerpose, Winken. Clips sind außerdem nach Unity übertragbar.
Einführung nur als eigenes Projekt: zuerst ein Pilot an AyVe, Kosten messen (Skinning auf dem Handy), dann entscheiden.

## Standards
- Physik zuerst: Animation darf nie Eingabe oder Fahrzeugbahn verzögern (nur Zeichnung).
- Federn kritisch gedämpft (Dämpfung ≈ 2·√Feder), sonst schwingt es nach und wirkt wackelig.
- Ein Clip oder eine Pose ist für alle 12 Fahrer nutzbar (gleiche Teilnamen und Gelenke).
- Morph-Targets oder Decal-Wechsel für Gesichter, kein Neuladen von Texturen im Rennen.

## Ablauf
Spielerlebnis-Satz → Auslöser im Spiel (Ereignis) → Pose oder Kurve festlegen → bei AyVe bauen → intern im Container
prüfen (Anfang, Mitte, Ende) → auf alle Fahrer prüfen (`tests/rider.js`) → QA.

## Typische Fehler
Unterdämpftes Wippen (Nasenwackeln im Drift), Animation reagiert auf Eingabe statt auf Fahrzustand, eine Lösung nur für einen Fahrer.

## Schnittstellen
`character-production`, `vehicle-production`, `gameplay-and-physics` (Ereignisse), `rendering-and-performance` (Kosten).

## Ressourcen
Erst Werte in `OPT` ändern, bevor ein neues System gebaut wird. Modellwahl nach `CLAUDE.md`: Posen und Werte mit Sonnet, nur knifflige Rig-Mathematik mit Opus.
