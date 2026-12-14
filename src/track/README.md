# track – die Strecke (Kronenring) als Daten
- `track.js`: Stützpunkte `PTS`, `N`, Breite `W`, Höhen `EL`, Abschnitte `SEC`, Tunnel `TUN`, `at(i,d)`, `yawAt`, `rampH`, `deckH`, `inGap`, `okR` (freier Boden), Glockenbrücke `BELL/bellZone/bellTick`, offene Kante `openEdge` + feste Teile daran `EDGE` (v24.9), Band `ribbon()`.
Alles andere (Welt, Physik, KI, Minikarte) liest nur von hier. Änderungen an Punkten verschieben Welt, Wände und Respawn zugleich.
