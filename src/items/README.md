# items – die 14 Items
Regeln und Verteilung in Worten: `ITEMS.md`.
- `catalog.js` Namen, Gruppen, Chancen je Platz (`drawItem`), Dauern `DUR`, Flugwerte `PRJ`.
- `models.js` wie jedes Item aussieht, wie groß es ist und was sich daran bewegt (`LOOK`). Teile kommen aus `assets/models/items/items.glb` (`tools/forge/items.py`).
- `boxes.js` Itemboxen auf der Strecke. `slots.js` zwei Plätze: vorn wird benutzt, hinten rückt nach.
- `use.js` was der Knopf auslöst: Tabelle `USE`, ein Eintrag je Item.
- `in_play.js` was gerade auf der Strecke liegt oder fliegt (`traps`, `drones`, `balls`, `specials`), alle Einträge mit denselben Feldern.
- `traps.js` Fallen werfen, liegen lassen, explodieren (Öl, Bombe, falsche Box).
- `flyers.js` alles, was jemanden anfliegt: gemeinsamer Anflug `chase` und `homeTo`, Drohne, Kugeln, Warnung `incoming`, Hammer.
- `specials.js` Spiegelkäfer, Greifarm, Königsfluch und die Uhren für Regen und seltene Items.
- `hits.js` ein Treffer und seine Folgen, Blocken mit hängendem Item oder Hologramm. `worn.js` was man am Fahrer sieht: in der Hand, am Heck, um ihn herum.
