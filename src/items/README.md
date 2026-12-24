# items – die 14 Items
Regeln und Verteilung in Worten: `ITEMS.md`.
- `catalog.js` Namen, Gruppen, Chancen je Platz (`drawItem`), Dauern `DUR`, Flugwerte `PRJ`.
- `models.js` wie jedes Item aussieht, wie groß es ist und was sich daran bewegt (`LOOK`). Teile kommen aus `assets/models/items/items.glb` (`tools/forge/items.py`).
- `boxes.js` Itemboxen auf der Strecke. `slots.js` zwei Plätze: vorn wird benutzt, hinten rückt nach. `use.js` was der Knopf auslöst.
- `traps.js` liegende Fallen (Öl, Bombe, falsche Box). `flyers.js` alles, was jemanden anfliegt (Drohne, Kugeln) und der Hammer. `effects.js` die besonderen Items (Fluchkrone, Käfer, Greifarm, Rakete, Hologramm, Wetter).
- `hits.js` ein Treffer und seine Folgen, Blocken mit hängendem Item. `worn.js` was man am Fahrer sieht: in der Hand, am Heck, um ihn herum.
