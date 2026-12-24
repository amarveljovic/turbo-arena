# ai – Gegner
- `ai.js` `aiCtl(r, dt)` sagt je Bild, was ein Computer-Fahrer mit Stick und Knöpfen macht. Die Schritte stehen in dieser Reihenfolge:
  `aiLane` (wohin: Linie, Fehler, Box, Turbofeld, Rampe, Überholen, Ausweichen), `aiSteer` (dorthin lenken, mit der Ringkugel zielen),
  `aiDrift`, `aiShakeOff` (Käfer abschütteln), `aiTrick` und `aiUseNow` (`AI_MOMENT`: wann er welches Item einsetzt).
- Besondere Orte erklärt die Strecke über `TRACK.aiLane`, `aiDodge`, `aiDrift`. Charakter und Vorhaben jedes Fahrers (`r.ai`) legt `aiNew` vor jedem Rennen an.
