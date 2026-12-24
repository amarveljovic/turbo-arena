# Items – Katalog und Regeln (Stand v27.0)

Vierzehn eigene Items (die Turbo-Kapsel gibt es einzeln und dreifach). Alles sind eigene Ideen und eigene Designs, nichts soll wie ein
Item aus einem anderen Spiel aussehen oder heißen. Frühere Kataloge (25 Items, Rotation) stehen in der Git-Historie.

**Wo im Code:** Chancen und Namen `src/items/catalog.js`, Aussehen `src/items/models.js`, Modelle `tools/forge/items.py`, Übersicht `src/items/README.md`.

## Regeln für alle Items
- **Können zählt, Glück entscheidet mit.** Vorne gibt es Fallen und Verteidigung, hinten Tempo, Angriffe und die superseltenen Items.
- **Zwei Plätze.** Benutzt wird der vordere, der hintere rückt nach. Eine doppelte Itembox füllt beide.
- **Ein Treffer** kostet Zeit (leicht 0,8 s, mittel 1,2 s, schwer 2 s, mal Erholung des Sets) und 3 Edelsteine (Drohne: 5). Danach 3,5 s Schutz.
- **Hinten hängen** Ölklecks, Bombe und falsche Sternbox, sobald sie im vorderen Platz sind. Sie fangen einen Treffer von hinten ab.
- **Zielen mit dem Stick:** nach vorn gedrückt fliegt Öl 12 m und die Bombe 17 m voraus, sonst liegt sie hinter dir. Kugeln fliegen mit
  Rückblick oder Stick nach hinten rückwärts.
- **Angriffe kündigen sich an** (Warnpfeil, eigener Ton). Der Gewitterhammer zerschlägt Drohne und Spürkugel im richtigen Moment, eine Bombe sprengt sie weg.
- **Fairness:** Wer weit zurückliegt, zieht wie ein schlechterer Platz. Kein Item doppelt, höchstens **ein** superseltenes im Rennen, danach 20 s Pause.

## Die Items
Chancen in Prozent je Itembox für Platz 1–2 / 3–5 / 6–7 / 8–12. Jede Spalte ergibt 100.

| Item | Art | Was es tut | 1–2 | 3–5 | 6–7 | 8–12 |
|---|---|---|---|---|---|---|
| Turbo-Kapsel | Tempo | kurzer, starker Schub (1 s, +38 %) | 22 | 19 | 18 | 14 |
| Dreifach-Turbo-Kapsel | Tempo | dreimal derselbe Schub | 0 | 3 | 7 | 12 |
| Rakete | Tempo | fährt 3,2 s von selbst mit +65 % und räumt ab; nur Platz 7–12 ab Runde 2 | 0 | 0 | 4 | 14 |
| Gewitterhammer | Verteidigung | Schlag auf den Boden, trifft alle im Umkreis von 7 m | 20 | 10 | 4 | 0 |
| Doppel-Ich | Verteidigung | 7 s Hologramm daneben, fängt Verfolger zu 30 % ab | 0 | 10 | 6 | 3 |
| Ölklecks | Falle | Pfütze, wer hineinfährt, rutscht weg | 14 | 9 | 5 | 0 |
| Bombe | Falle | explodiert bei Berührung, trifft im Umkreis von gut 5 m | 12 | 8 | 5 | 2 |
| Falsche Sternbox | Falle | sieht aus wie eine Itembox | 12 | 7 | 3 | 0 |
| Spiegelkäfer | Angriff | setzt sich auf den Fahrer davor: 5 s vertauschte Lenkung, vier kräftige Lenkwechsel schütteln ihn ab | 8 | 8 | 8 | 6 |
| Ringkugel | Angriff | fliegt geradeaus und prallt von Wänden ab | 12 | 12 | 8 | 4 |
| Spürkugel | Angriff | verfolgt den Fahrer davor | 0 | 9 | 11 | 10 |
| Jäger-Drohne | Angriff | jagt den Ersten; höchstens zwei je Rennen, nicht in Runde 1 | 0 | 0 | 7 | 9 |
| Greifarm | Angriff | packt den Fahrer davor (bis 35 m), klaut sein Item und zieht dich heran | 0 | 5 | 6 | 10 |
| Königsfluch | superselten | Krone über dem Ersten: 8 s 8 % langsamer, ein Rempler gibt sie weiter | 0 | 0 | 4 | 9 |
| Wetterumschwung | superselten | 5 s Regen: alle außer dir haben weniger Grip | 0 | 0 | 4 | 7 |

Steht jemand auf Platz 6 oder schlechter und fliegt in diesem Rennen noch keine Drohne, ist ab Runde 2 die nächste Box eine Jäger-Drohne.

## Prüfen
`node tests/items14.js` (alle Items, Blocken, Rückblick, Bilder). Wie oft welches Item kommt, zählt derselbe Test.
