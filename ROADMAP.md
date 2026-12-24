# Turbo Arena – Roadmap zum besten Handy-Rennspiel

> Unser fester Plan. Wir haken hier ab, was fertig ist, und schreiben jede neue Idee sofort dazu.
> Stand: v27.0. Zwei Strecken (Kronenring und Traumgipfel), Baukasten aus Fahrer, Fahrzeug und Rädern, 14 Items in neuer Gestaltung, neue Fahrphysik. Was wann dazukam, steht unten im Änderungslog.

**So benutzen wir die Liste**

- `[ ]` offen · `[~]` in Arbeit · `[x]` fertig (mit Version dahinter, z. B. „v15.2“)
- Jede Phase endet mit einer spielbaren Version auf GitHub Pages, die du auf dem iPhone testest.
- Neue Ideen landen erst im **Ideen-Parkplatz** ganz unten und wandern in eine Phase, wenn wir sie einplanen.
- Grundregel: alles bleibt unser eigenes Design. Keine Namen, Figuren, Strecken oder Grafiken aus fremden Spielen.
- Fahrgefühl und Drift (Stand v27.0) bleiben, wie sie sind, außer du willst es ausdrücklich ändern.
- Weitere Plan-Dateien (Projektdateien, Ordner roadmap/): `IDEEN_SPIELSPASS.md` (Ideenliste Spielspaß & Feinschliff, wird nach und nach hier übernommen) und `AYVE_PLAN.md` (AyVe komplett fertig machen: Punkte 1–4 Modell, Fahr-Animationen, Item-Animationen, Emotionen; „Ideen extra“ daraus stehen im Ideen-Parkplatz).

---

## Leitlinien (unser „Firmen-Credo“)

Ein Kart-Spiel lebt von drei Gefühlen: **Kontrolle** (ich fahre gut), **Chaos** (alles kann passieren) und **Charakter** (die Welt lebt und reagiert).

- Spielspaß steht über allem.
- Können wird belohnt, aber unter Freunden muss der Erste durch Items und Glück einholbar sein. Wenn vier Freunde spielen, gewinnt nicht immer derselbe, nur weil er etwas besser fährt.
- Für Profis (später: Zeitfahren, eigene Modi ohne Aufholhilfe) zählt reines Können.
- Jedes Rennen soll ein neues Erlebnis sein.
- Jede Aktion bekommt eine sichtbare und hörbare Reaktion: Funken, Sound, Vibration, Animation.

---

## Phase 0 – Fundament: Performance, Lenkung, Spielgrundlagen

- [x] Echte iPhone-Werte messen: v14.0 auf dem iPhone 18 Pro Max 60 FPS, längstes Bild 18 ms, Rechnen 3,0 ms (Stromsparmodus aus; mit Stromsparmodus deckelt iOS auf 30) – v15.0
- [x] Grafikstufen Automatisch / Hoch / Mittel / Niedrig im Start- und Pausenmenü, lokal gespeichert (Niedrig = Performance-Modus) – v15.0
- [x] Hinweis im Spiel, wenn das iPhone auf 30 FPS begrenzt (Stromsparmodus) – v15.0
- [x] Lenkung: Grundtempo +3 %, Links-rechts-Wechsel ca. ein Drittel schneller, kürzerer Daumenweg, Drift-Linie öffnet/schließt schneller (Driftgefühl gleich, 0 Bandenkontakte) – v15.0
- [x] Edelsteine pro Fahrer 0–10, bei 10 +7 % Tempo, wirksamer Treffer/Hindernis −4, gleiche Regeln für KI – v15.0
- [x] Treffer kosten nur noch 3 Edelsteine (nie unter 0), danach 3,5 s Schutz vor weiteren Item-Treffern mit ruhiger leuchtender Kontur, gleichzeitige Items zählen einmal, Spieler und KI – v15.1
- [x] Item „Blitz“ für diese Version entfernt, Gewichte angepasst (Gewitterhammer bleibt Abwehr) – v15.0
- [x] Respawn: Sturz von der Glockenbrücke (offene Kante in der Mitte) oder aus der Welt → nach 2 s auf dem letzten sicheren Abschnitt, richtige Ebene – v15.0
- [x] Speicherstand-System (Edelstein-Guthaben getrennt vom Rennzähler, Rennen/Siege/Podien/Bestzeit, Freischaltungen vorbereitet, Grafikwahl) – v15.0
- [~] Streckenproportionen mit dem Raster-Plan abgleichen: Tor höher, Glocke 22 % größer (v15.0); Rest beim Kronenring-Ausbau (Phase 4b)
- [~] Detailgrad der Concept-Art: Tunnel mit gestaffelten Pfeilern, Wandlampen und Lichtinseln, Schlussrampe mit Asphaltanschluss und Absprungkante (v15.0); weiteres in Phase 4b
- [x] Fahrgefühl: Grundtempo noch einmal +3 % (37,7 m/s), Karosserie federt (rollt nach außen, Nase taucht beim Gaswegnehmen ein), Rempler ohne seitliche Sprünge – v15.1
- [x] Freie Linienwahl: unsichtbare Wand am Asphaltrand entfernt (Spieler wird nie mehr von der Strecke gelenkt), überall aufs Gras, sanft langsamer, Kontakt erst an der sichtbaren Mauer; im Tunnel ein sichtbarer Gehweg-Bordstein – v15.1
- [ ] v15.1 auf dem iPhone nachmessen (FPS-Anzeige oder ?bench=1) und Daumen-Stick + Fahrgefühl mit echtem Daumen abnehmen
- [ ] Rundenlänge: Kronenring braucht ca. 41 s statt geplanter 45 s. Entscheiden: so lassen oder Strecke verlängern
- [ ] Sound einmal mit echten Ohren abnehmen (bisher nur gemessen)
- [ ] Sonderfall Glockenbrücke über der Startgeraden: Fallen beachten die Höhe noch nicht (Rempler und Stürze schon)

## Phase 0.5 – Spielgefühl-Sprint (direkt nach v15.1)

Reihenfolge laut Amar (11.12.2026): erst Bande, Gras und Rempeln, dann Countdown und Rettungsfigur, dann die Items (Phase 1).

**Schritt 1: Bande, Gras, Rempeln**

- [~] Bande: Abprall mit Funken nur bei klarem Kontakt (Sperre 0,45 s), Reifenbande an Kurven-Außenseiten gibt nach (v16.1); Handy-Vibration offen
- [ ] Gras/Rand: Staubwolke, Rumpeln (Kamera und Sound), sichtbar langsamer
- [ ] Rempeln mit Gewicht: schwere Fahrer schubsen leichte weg, Funken und Metall-Sound beim Kontakt
- [~] Drift-Funken kommen an den Hinterrädern raus, werden mit der Ladung mehr, Zapp elektrisch (v16.1); Starttrick: Fahrer duckt sich und zittert mit dem Motor (v16.5); Stunt-Boost siehe Phase 3
- [~] Turbo-/Boost-Effekt: neue Düsenflamme mit Kern pro Fahrer, Drift-Turbo-Stoß (v16.1); Hitzeflimmern und Lichtschein auf dem Boden offen
- [ ] Drift-Test und Abnahmefahrt danach: Fahrgefühl darf sich nicht ändern

**Schritt 2: Countdown und Rettungsfigur „Kronenwächter“**

- [x] Eigene Figur: Kronenwächter-Roboter (Meshy-Modell mit Auge und Propeller, Code-Rotoren, Greifarme, Ampel-Schild) – v16.2
- [x] Startcountdown: Kronenwächter schwebt mit Ampel über dem Startfeld, zählt mit derselben Rennuhr 3-2-1 und fliegt beim Start nach oben weg – v16.0
- [x] (v16.0: fängt, zieht hoch, setzt auf der richtigen Ebene in Fahrtrichtung ab, ~2 s, Einfedern; mehrere Stürze gleichzeitig) Sturz von der Map (baut auf dem Respawn aus v15.0 auf): Kronenwächter fliegt runter, zieht dich hoch und setzt dich wieder auf die Strecke (mit kurzer, lustiger Animation, kurzer Zeitverlust)
- [ ] Zielflagge: Kronenwächter schwenkt die Flagge beim Zieleinlauf
- [ ] Optional: Kronenwächter erscheint bei Runde 3 mit Schild „Letzte Runde!“

**Schritt 3: Treffer und Reaktionen**

- [ ] Treffer-Animation: Überschlag oder Drehen, Sternchen, kurzer Kontrollverlust
- [~] Fahrer reagieren: Jubeln beim bestätigten Treffer und Zusammenzucken beim Getroffenen, nichts bei Abwehr, ein Trefferereignis für Pose, Minimap, Ton und Edelsteine (v16.0); Lachen und Ärger-Gesten noch offen
- [ ] Siegerpose im Ziel, enttäuschte Pose bei den letzten Plätzen

**Schritt 4: Aufholen (fair, aber nicht unfair)**

- [x] Item-Wahrscheinlichkeit nach Platz: hinten stärkere Items, vorne vor allem Verteidigung (Tabelle aus ITEMS.md im Spiel) – v16.0
- [ ] Ein Item, das gezielt den Ersten jagt, mit eigenem Look und Vorwarnung (eigenes Design)
- [x] Leichter Windschatten hinter Gegnern – v19.0
- [ ] Ziel: Der Beste gewinnt meistens, aber nie sicher. Testrennen mit KI-Statistik prüfen das

**Danach: Phase 1 (Items) mit Humor, siehe unten**

## Phase 1 – Items neu: Designs, Animationen, Balance

Grundlage ist **deine Item-Liste** (Bilder, Effekte, Wahrscheinlichkeiten, Animationen). Pro Item füllen wir diesen Steckbrief aus:

| Feld | Inhalt |
|---|---|
| Name | unser eigener Name |
| Bild / Look | deine Skizze oder Referenz |
| Was es macht | Effekt, Dauer, Reichweite |
| Wahrscheinlichkeit | je nach Platz (vorne / Mitte / hinten) |
| Animationen | Halten, Werfen/Zünden, Treffer, Ausweichen |
| Sound | Zünd- und Treffer-Ton |
| Gegenmittel | wie man sich wehrt oder ausweicht |

- [ ] Deine Item-Liste übernehmen und Steckbriefe anlegen
- [x] Item-Basis v20.0: 14 feste Items, 2 Item-Plätze, automatische Hänger mit Block, Rückblick-Knopf, 3D-Bilder in der Itemleiste (Details: ITEMS.md Abschnitt 5)
- [x] Item-Katalog: Amar hat 17 neue Items ausgewählt (Kronen-Bumerang, Rollfass, Greifhaken, Seifenblase, Airbag-Kissen, Doppel-Ich, Spiegelkäfer, falsche Krone-Box, Party-Tröte, Quietsche-Ente, Königsfluch, Zeit-Sanduhr, Wetterumschwung 5 s, Dreifach-Turbo-Kapsel, Glücksrad, Magnet-Edelsteine). Steckbriefe, Wahrscheinlichkeiten und Warnungen: [ITEMS.md](ITEMS.md)
- [x] (v16.0, geändert: pro **Rennrunde genau 12** aktive Items, 4 fest + 8 gezogen, Anzeige zu jeder Runde und im Pausenmenü; Menü Klassisch/Rotation/Chaos seit v16.6 auf dem Startbildschirm) Item-Rotation: ursprünglich pro Rennen 15 zufällige aus allen 26 Items, fester Kern aus 4 Items (Angriff auf den Ersten, die Abwehr des Ersten genau dagegen, ein Boost, eine allgemeine Verteidigung, auch als Wurf-Geschoss), Rest frei gewürfelt, höchstens 1 bis 2 superseltene, Anzeige der 15 Items vor dem Start, Menü Klassisch / Rotation / Chaos. Details in [ITEMS.md](ITEMS.md)
- [ ] Die bestehenden Items prüfen: bleiben, umbauen oder ersetzen (Turbo-Kapsel, Prisma-Schild, Ölklecks, Puck-Mine, Jäger-Drohne, Gewitterhammer, Komet, Ringkugel, Spürkugel; Blitz ist seit v15.0 raus und kann umgebaut zurückkommen)
- [x] Item-Modelle aus Meshy+Blender (2-3,5k Dreiecke, 512er Textur) für 24 von 25 Items (v16.2-16.6); die falsche Krone-Box sieht absichtlich aus wie die echte Box; Blase/Airbag/Doppelgänger zeigen das Modell in der Hand, die Wirkung am Fahrer bleibt ein Effekt. HUD-Icons noch SVG
- [x] Item-Anzahl: es bleiben **25 Items** (Katalog nannte 17 neue, aufgezählt waren 16). Entscheidung Amar 11.12.2026: kein Item 26
- [ ] Animationen: Item-Box-Roulette, Halten am Fahrzeug, Wurf, Einschlag, Taumeln, Ausweichen
- [ ] Effekte: Partikel, Lichtblitz, Bildschirm-Wackeln, Zeitlupe bei Treffer kurz vorm Ziel
- [ ] Wahrscheinlichkeits-Tabelle nach Platzierung (Aufholhilfe für hinten)
- [ ] Doppel-Item-Boxen und Item-Tausch-Mechanik (optional)
- [ ] Warnsystem für alle neuen Angriffe
- [x] Item-Test für jedes neue Item: tests/items26.js (alle 25 Items + 3000 Ziehungen) – v16.0
- [ ] Jedes Item mit Wurf-, Flug- und Treffer-Animation
- [x] (v16.0: alle 16 neuen Items spielbar, siehe ITEMS.md) Lustig-nervige Items aus dem Katalog bauen (Spiegelkäfer vertauscht die Lenkung, falsche Krone-Box, Quietsche-Ente, Party-Tröte). Kleber-Pfütze und Nebelbombe liegen im Parkplatz

**Startet direkt nach Phase 0. Zusätzlich gewünscht (11.12.2026):**

- [ ] Rückblick-Kamera: Knopf halten = Kamera schaut nach hinten, loslassen = wieder nach vorne. Werfen bleibt manuell, Rückblick ändert nur Sicht und Wurfrichtung (Amar 12.12.2026)
- [ ] 2 Item-Slots: zwei Items tragen, das zweite rückt nach (Amar 12.12.2026)
- [ ] Ganz neue 3D-Modelle für alle Items mit deutlich mehr Tiefe und Textur (Details, Materialien, Glanz), ersetzen die Meshy-Modelle von v16 (Amar 12.12.2026)
- [ ] Items nach hinten werfen: Rückblick halten + Item-Knopf = Wurf nach hinten (Ölklecks, Minen, Kugeln usw.)
- [ ] Zielen nach vorne und hinten auch über die Lenkung (siehe Joystick unten)
- [ ] Wahrscheinlichkeiten komplett neu abstimmen, mit Testrennen, die zählen, wer was bekommt

**Steuerung: Joystick als Option**

- [x] Links/Rechts-Lenkung als sichtbarer analoger Daumen-Stick (stufenlos, nur seitlich, Gegenlenken im selben Griff, kleine Totzone) – v15.1, ersetzt die Pfeiltasten
- [ ] Im Menü umschaltbar: Daumen-Stick oder alte Lenkfläche (nur falls du die alte Fläche vermisst)
- [x] Drift-Gefühl gleich geblieben: Drift-Test innen/mittel/außen und eng-weit-eng, rechts und links gleich, 0 Wandtreffer – v15.1
- [ ] Joystick nach oben/unten zum Zielen nach vorne/hinten nutzen (optional)

**Joystick-Drift (Beispielbild: roadmap/refs/joystick_drift_zonen.png)**

Idee: Der Ausschlag des Joysticks bestimmt, wie eng du driftest, genauer abgestuft als heute.

- [ ] Mittelbereich: sanfter Drift, weite Linie, lädt langsamer
- [ ] Klare Randzone ganz in Driftrichtung (das rote Segment im Bild): härtester Einschlag, engste Linie, lädt am schnellsten
- [ ] Gegenrichtung: Drift aufmachen, weite Linie, lädt am langsamsten
- [x] Übergänge stufenlos, keine Sprünge zwischen den Zonen – v15.1 (Driftradius folgt dem Stick in Echtzeit)
- [x] Kleine tote Zone in der Mitte, damit der Daumen nicht zittert – v15.1
- [ ] Ring-Anzeige am Joystick, die zeigt, in welcher Zone du gerade bist (optional, abschaltbar)
- [ ] Basis bleibt das heutige Driftgefühl (eng 36 m, mittel 80 m, weit 220 m Radius). Wir verfeinern nur die Abstufung
- [ ] Drift-Test mit drei Linien (innen, mittel, außen) für Joystick und alte Lenkfläche, beide ohne Wandtreffer



## Phase 2 – Fahrer, Fahrzeuge, Werte

- [x] Fahrerwerte: Tempo, Antritt, Gewicht, Lenkung, Drift – v26.1 (Item-Glück bewusst weggelassen, Items verteilt nur der Platz)
- [x] Autos und Bikes fahren sich spürbar anders: Karts driften weit, Bikes eng – v27.0
- [x] Werte im Auswahlbildschirm als Balken anzeigen – v26.1
- [ ] Fahrerauswahl-Bildschirm mit drehendem 3D-Modell und Pose
- [ ] Eigene Siegerposen und Jubel-Animationen pro Fahrer
- [ ] Fahrer-Persönlichkeit: Sprüche/Sounds bei Überholen, Treffer, Sieg
- [ ] Neue Fahrer (Ziel: 24 bis 30), jeweils mit Board-Bild, Modell, Werten
- [ ] Neue Fahrzeugklassen: z. B. Buggy, Hover-Kart, Trike, Mini-Truck
- [x] Fahrzeug-Baukasten: jeder Fahrer, jedes Fahrzeug und jeder Radsatz frei kombinierbar, alle Teile ändern die Werte – v26.1

## Phase 3a – Fahrgefühl auf Mario-Kart-8-Niveau (v19)

Abhak-Liste vom 12.12.2026. Alle Fahrwerte stehen seit v19.0 in `src/00_fahrwerte.js` (deutsche Kommentare, zum Feintunen).

*Grundgefühl*
- [x] Antritt schnell, dann weich ins Höchsttempo (90 % nach 1,1 s, voll nach 2 s) – v19.0
- [x] Gas weg rollt lange aus, Bremse greift deutlich (Pfeil runter / S) – v19.0 (Touch-Bremse noch offen)
- [x] Fast kein seitliches Rutschen, Nase bestimmt die Richtung – seit v15.1, Wert jetzt in den Fahrwerten
- [x] Lenkung bei Tempo etwas ruhiger – seit v15, Wert jetzt in den Fahrwerten
- [x] Gras bremst weich, mit Staubwolken – v19.0

*Drift*
- [x] Hop beim Driftstart, Richtung fest – seit v13
- [x] Drift nur enger oder weiter, kein Rauskippen – seit v13.1
- [x] Funken blau, orange, lila mit Mini-Turbo – v19.0 (vorher blau/gelb/rot)
- [x] Turbo-Start am Countdown gibt echten Schub (Gas, wenn die „2“ erscheint) – v19.0

*Gewicht durch Optik*
- [x] Fahrer lehnt sich in Kurven und im Drift stärker rein – v19.0
- [x] Fahrzeug kippt an Steigung und Gefälle mit – v19.0
- [x] Einfedern bei Landung, Nicken bei Gas und Bremse – seit v15.1
- [x] Kamera federt bei Gas, Bremse, Turbo und Landung nach, dreht im Drift mit – v19.0
- [x] Turbo: weiteres Blickfeld, kurzer Ruck, Speed-Linien – v19.0
- [x] Reifenspuren im Drift, Funken, Gras-Staub, Landungswolke – v19.0

*Luft und Spielspaß*
- [x] Sprungtrick per Wisch/Drift-Tipp an Rampen mit Landeboost – seit v13
- [x] Windschatten hinter Gegnern (Luftlinien, dann Schub; KI auch) – v19.0
- [x] Kurze, satte Sprünge; kleine Kuppen kleben am Boden statt hüpfen – v19.0

*Kontakt*
- [x] Wände lenken weich entlang – seit v15.1
- [x] Schwere schieben leichte (Auto 1,2 / Bike 0,9 / Basalt 1,45) – v19.0
- [x] Nach Treffer schnell wieder fahrbereit – seit v16

*Sound und Gefühl*
- [x] Motor zieht mit Gas hoch, Reifenquietschen im Drift, dumpfe Landung – seit v12-v14
- [ ] Vibration bei Turbo und Treffer (iPhone-Browser erlaubt keine Vibration)

*Fahrer-Unterschiede*
- [~] Leicht, mittel, schwer mit eigenem Tempo, Antritt und Grip (nächster Schritt, braucht Balance-Tests) – v23: Fahrer × Fahrzeug × Reifen getrennt, AyVe = MK8-Referenz-Set; restliche Fahrzeuge/Reifen noch neutral
- [x] Fahrphysik v23: Nase dreht vor, Fahrtrichtung folgt mit Seitenhaftung; Untergründe Asphalt/nass/Erde/Eis; Drift-Ausgang mit kurzem weichem Grip; Ladung in Einheiten 216/462/708 nach Kurvenenge und Tempo; Turbo-Längen wie MK8; fester Zeitschritt 1/120 s – v23.0
- [ ] Touch-Bremse (z. B. Stick nach unten) nur, wenn sie nicht aus Versehen auslöst

*v19.1 – mehr Leben (gegen „zu statisch“)*
- [x] Vorderräder schlagen sichtbar ein, Fahrer lehnt sich federnd und leicht verzögert rein, Karosserie federt nach – v19.1
- [x] Drift: Modell dreht stärker als die Fahrtrichtung (Ruck, dann Gleiten), Gegenlenken sichtbar, Wippen je nach Lenkstärke – v19.1
- [x] Mini-Turbo: Nase hebt, Fahrer in den Sitz gedrückt – v19.1
- [x] Fahrbahn-Vibration je Untergrund, Kopf schaut in die Kurve und zu Gegnern, Kamera schwenkt früher – v19.1
- [x] Grip-Kurven kosten etwas Tempo, Driften mit Mini-Turbo lohnt sich mehr – v19.1

*v19.2 – Gesamtpaket nach MK8-Video (Bild für Bild verglichen)*
- [x] Drift weniger quer zur Kamera (Kamera dreht mehr mit), Funken bleiben an den Rädern statt langer Spur, Rauch nur kurz vor den ersten Funken – v19.2
- [x] Ruhigere Straßenlage (halbe Vibration und halbes Wippen), kleinerer Hop, Kamera näher und steiler – v19.2
- [x] Funken laden ca. 30 % schneller (1,4 / 2,8 / 4,2 s), Boost-Dauern wie MK8 (0,65 / 1,6 / 2,6 s) – v19.2
*v19.3 – Turbo-Flamme*
- [x] Turbo-Flamme neu: zwei kleine Auspuff-Flammen (Bike eine) mit heißem Kern, Glut, Flackern, Farbe nach Turbo-Stufe, Feuerstoß am Start, Funken, Rauchwölkchen am Ende; dezent, damit die Driftfunken auffälliger bleiben – v19.3
- [ ] Spieler kann Bike fahren (Fahrerwahl), dann Bike-Fahrgefühl genauso mit MK8 vergleichen

## Phase 3 – Gefühl und Action auf der Strecke

- [~] Starttrick verfeinern (perfekter Start = Boost seit v19.0; zu früh = kurzer Abwürger fehlt noch)
- [ ] Stunts bei Sprüngen (Trick-Taste in der Luft = Mini-Turbo bei Landung)
- [x] Windschatten hinter Gegnern (Luftlinien-Effekt, dann Schub) – v19.0
- [ ] Rempel-Funken, Kollisionssounds, kurze Kamera-Stöße
- [ ] Perfekter-Drift-Bonus, Combo-Anzeige
- [ ] Zieleinlauf-Kamera, Fotofinish, Zeitlupe
- [ ] Haptik/Vibration am Handy (wo der Browser es erlaubt)

## Phase 4 – Gegner (KI) mit Charakter

- [ ] Schwierigkeitsstufen: 50 / 100 / 150 / Spiegel
- [ ] Gegner-Stile: Rempler, Item-Spammer, Sauberfahrer, Abkürzungs-Jäger
- [ ] Rivale pro Cup, der dich gezielt jagt
- [ ] Aufholhilfe (fair, abschaltbar) damit es bis zur letzten Runde spannend bleibt
- [ ] KI nutzt Abkürzungen, Stunts, Windschatten

## Phase 4b – Kronenring im Detail ausbauen (vor neuen Strecken)

Entscheidung vom 11.12.2026: Bevor wir neue Strecken bauen, machen wir den Kronenring Schritt für Schritt detaillierter, mit eigenen 3D-Modellen aus Meshy und Blender. Bedingung für jeden Schritt: 60 FPS auf dem iPhone bleiben.

**Grafik-Ziel (Referenzbilder vom 11.12.2026 in den Projektdateien unter roadmap/refs/)**

Wir übernehmen nur das Qualitätsniveau, keine Figuren, Items oder Designs aus dem Referenzspiel.

- [x] Böden mit echten Texturen (v17.0/17.1): Asphalt mit Körnung, Rissen und Fahrspuren, Stein, Gras, Kopfsteinpflaster im Tunnel (Poly Haven CC0, 512 px); Erde mit Spuren offen
- [~] Licht „einbacken“: Fugenschatten in der Steintextur und weiche Bodenschatten unter den Bäumen (v17.2); echte Lightmaps aus Blender offen
- [x] Weiches Sonnenlicht und Abendstimmung mit rosa-violettem Himmel, Abendglühen zur Sonne hin (v17.0/17.1); ist jetzt die Grundstimmung
- [~] Blumen am Streckenrand: Blütenbüsche und Blumenkästen als Meshy-Modelle (v17.0/17.1); Schlossgarten mit Hochbeet, gelben und burgunderroten Blüten, Farnen und Gräsern (v18.1); Grasbüschel an der übrigen Strecke offen
- [~] Bäume und Büsche: 3 Baum- und 2 Buschsorten aus Blender, Wind versetzt pro Pflanze, feste Kronen ohne Flimmern (v16.0); dazu Eiche, Tanne und Blütenbusch aus Meshy mit weichen Bodenschatten (v17.0), zusammen 5 Baum- und 3 Buschsorten; Schlossgarten in der Innenkurve mit großem Laubbaum, kleineren Laubbäumen, Tannen, Büschen und Farnen aus dem CC0-Paket „Ultimate Stylized Nature“ von Quaternius, Wind in Blattspitzen und Gräsern (v18.1); Felsen offen
- [~] Reifenbande aus Blender (v16.1), Asphalt mit Spuren (v16.1), Kupferglocke Meshy (v16.2), Glocken-Hemmung + Gegengewicht (v16.1), Turmfahnen (v16.5), tieferer Torbogen mit Bogenring und Brückenlager (v16.6), Meshy-Burg im Innenhof (v16.6); Meshy-Türme, Mauern, Torhäuser und Märchenschloss (v17.0, je in 2 bis 3 Detailstufen); offen: Übergang Turm-Brücke
- [x] Ferne mit Dunst, zwei Hügelketten und Burg-Silhouetten rund um die Strecke (v17.0/17.1)
- [~] Leben in der Luft: Vogelschwärme über Schloss, Stadion und Glockenturm (v17.2); Blätter und Pollen offen
- [~] Jeder Schritt nur, wenn das iPhone 60 FPS hält. v17.2 am iPhone 18 Pro Max gemessen (12.12.2026): 60 FPS, längstes Bild 17 bis 21 ms, Stufe 0. v18.3: nur in der Cloud gemessen (Software-Renderer, Messrennen mit 12 Fahrern gegen v17.2: typische Bildzeit 1,17-fach, Draw Calls 240 auf 264, Dreiecke 800.000 auf 909.000; schwerste Stellen Start/Ziel mit beiden Tribünen und die Stadionkurve); iPhone-Messung v18.3 offen

- [x] Stellen mit mehr Details: Start/Ziel, Tor, Tunnel, Glockenbrücke, Stadion, Schlussrampe (v17.0 bis 17.2); Balustraden mit echten Säulchen offen
- [x] Kronenring nach neun Vorlagen aus der Fahrerperspektive (v18.0 bis 18.3): 01/09 Stadiontor mit vier Rundtürmen, Keilsteinbogen, Kronenwappen, Girlanden und türkisen Diamanten mit Facetten; 02 Schlossgarten; 03 Fantribüne mit vier Rängen, Holzbänken, Steintreppen, Burgmauer mit beleuchteten Durchgängen und acht Fan-Figuren, deren Jubel den Fahrern folgt; 04 Eingang Burgwerkstatt mit Holzschild und Kupferzahnrad; 05 Werkstatttunnel; 06 linke Außenmauer mit Strebepfeilern, Zinnen, Eichentor und gemaltem Abendlicht; 07 Glockenbogen; 08 Feuerwerk in Runde 3. Bilder, Clips und Messwerte: Projektdateien kart-demo/v18/nachweis
- [ ] Schlossgarten näher an die Vorlage 02: im Fahrbild liegt der Garten rechts an der Innenseite, in der Vorlage füllt er die Bildmitte; Idee: Garten tiefer in die Kurve ziehen oder die Kamera im Drift etwas weiter nach innen schwenken
- [x] Burgen und Türme als eigene Meshy-Modelle statt einfacher Formen (v17.0)
- [~] Glockenturm mit Glocke: schwingt, Meshy-Glocke (v16.2), Turmhauben aus Meshy und Steinfugen (v17.0/17.2); Glockenbogen mit großer Kupferglocke, Klöppel, Schatten, Ratschen-Klick, Zahnrad und Kette; die sichtbare Glocke und ihr Trefferbereich liegen jetzt auf derselben Seite (v18.0); Läuten bei der letzten Runde offen
- [x] Mechanik im Tunnel: Dampfmaschinen und Messing-Mechaniker als Meshy-Modelle, Holzmaserung, Bretterdecke (v17.1); Kupferrad auf gelagerter Achse treibt über Messingzahnräder eine Seilwinde mit Gegengewicht im Takt der Glocke, Roboter an der Werkbank, Fuchs auf der Galerie, Werkbank-Nischen mit Messinglampen, Lichtstrahl mit Staub (v18.2)
- [x] Laternen und Blumenkästen als Meshy-Modelle (v17.1), Fahnen und Banner bleiben wehende Tücher
- [x] Wenige Baumsorten, mehrfach platziert (instanziert, in 6 Gruppen entlang der Runde), damit es schnell bleibt (v17.0)
- [x] Nachbearbeitung für jedes Modell: Polygone reduzieren, Detailstufen (nah/fern), kleine Texturen; Skript tests/lod.py (v17.0)
- [x] Texturen für Asphalt, Stein, Gras, Holz, Pflaster und Schiefer über Poly Haven, fürs Handy verkleinert (v17.0 bis 17.2)
- [ ] Nach jedem Schritt: FPS-Messung auf dem iPhone, sonst zurückbauen

**Spielerisch ausbauen: jedes Rennen auf dem Kronenring soll sich anders anfühlen**

- [ ] Abkürzungen: 2 bis 3 Risiko-Wege, die nur mit Turbo oder perfektem Drift klappen (z. B. über die Burgmauer, durch eine Seitenhalle)
- [ ] Alternative Routen: obere und untere Linie an Tunnel und Glockenbrücke, beide etwa gleich schnell, aber mit anderen Risiken
- [ ] Mehr kleine Rampen verteilt über die Strecke, jede mit Stunt-Möglichkeit und Mini-Turbo bei Landung
- [ ] Turbo-Felder an neuen Stellen, teils auf der riskanteren Linie
- [ ] Item-Boxen wechseln pro Rennen ihre Position (mehrere feste Sets, zufällig gewählt)
- [ ] Bewegliche Hindernisse: schwingende Glocke, Zugbrücke, die mal offen und mal zu ist, drehende Zahnräder am Rand
- [~] Zufällige Ereignisse pro Rennen: Wetter (Sonne, Regen, Nebel), Tageszeit (Tag, Abend, Nacht), Feuerwerk, Zuschauer-Wellen. Fest eingebaut: Feuerwerk hinter den zwei Schlössern in der letzten Runde, einmal pro Rennen (v18.2), und Jubel der Fans, der den Fahrern folgt (v18.1); zufällige Ereignisse offen
- [ ] Spiegelmodus des Kronenrings
- [ ] Geheimnisse zum Finden: versteckte Münzen oder eine Abkürzung, die man erst nach einem Cup-Sieg freischaltet
- [ ] KI nutzt die neuen Wege und Abkürzungen auch, damit die Gegner mithalten
- [ ] Drift-Test und Abnahmefahrt nach jedem Umbau neu laufen lassen (Fahrgefühl bleibt gleich)

- [ ] Erst wenn der Kronenring „fertig schön“ ist: weiter mit Phase 5 (neue Strecken)

## Phase 5 – Strecken, Strecken, Strecken

Startet erst, wenn Phase 4b abgeschlossen ist. Die Asset-Werkzeuge aus 4b nutzen wir dann für jede neue Welt.

Ziel: mindestens **16 Strecken** (4 Cups à 4), später 32. Jede mit eigenem Look, Musik und einer Besonderheit.

- [x] Strecken größer, länger, deutlich breiter und kreativer bauen – Traumgipfel v26.0 (mehr Platz zum Überholen, Driften und für Items; gilt auch für einen Kronenring-Umbau) (Owner 12.12.2026)
- [ ] Strecken-Werkzeug: Strecke aus Raster/Skizze schneller bauen (Pfad, Breite, Höhen, Deko-Sets)
- [ ] Kronenring als Cup-Strecke 1 fertig
- [ ] Ideen für neue Welten (eigene Designs): Wüsten-Canyon, Eis-Gipfel, Neon-Stadt bei Nacht, Dschungel-Tempel, Unterwasser-Tunnel, Vulkan, Wolken-Burg, Spielzeug-Werkstatt, Strand-Hafen, Weltraum-Station, Herbstwald, Süßigkeiten-Fabrik
- [ ] Abkürzungen und Risiko-Linien pro Strecke (nur mit Turbo oder Drift)
- [ ] Dynamische Strecke: bewegliche Hindernisse, Rampen die nur manchmal offen sind, Zeitschaltungen
- [~] Wetter und Tageszeit: Regen, Nacht, Nebel, Schnee (verändern Grip) – Nacht v26.0, Schnee und Eis mit eigenem Grip v27.0
- [ ] Spiegel-Modus für alle Strecken
- [x] Eigene Musik pro Strecke, letzte Runde schneller – v27.0

## Phase 6 – Cups, Fortschritt, Belohnungen

- [ ] Grand Prix: 4 Rennen pro Cup, Punkte, Siegertreppchen
- [ ] Pokale in Bronze / Silber / Gold + Sterne-Wertung
- [ ] Freischalten: Fahrer, Fahrzeuge, Strecken, Skins durch Cup-Siege
- [~] Edelsteine als Spielwährung: Guthaben wird seit v15.0 lokal gespeichert, Ausgeben kommt mit Freischaltungen/Shop
- [ ] Erfolge/Herausforderungen („3 Rennen ohne Wandtreffer“ usw.)
- [ ] Tägliche/wöchentliche Aufgaben
- [ ] Statistik-Seite (gefahrene km, Siege, Lieblingsstrecke)

## Phase 7 – Skins, Skin-Fähigkeiten, Shop

- [ ] Skins: Lackierungen, Outfits, Räder, Reifenspuren, Turbo-Farben, Hupen
- [ ] Seltenheiten (normal / selten / episch / legendär) mit eigenen Effekten
- [ ] Skin-Fähigkeiten (nur kleine Vorteile oder rein optisch, damit es fair bleibt), z. B. andere Turbo-Flamme, eigener Sieges-Effekt, kleiner Startvorteil in einem Modus
- [ ] Shop im Spiel: nur mit Spielwährung (Münzen, Sterne), kein echtes Geld
- [ ] Täglich wechselndes Shop-Angebot
- [ ] Garage: alles Freigeschaltete ansehen und kombinieren
- [ ] Hinweis: Echtgeld-Käufe würden einen App-Store oder Zahlungsanbieter brauchen. Nicht geplant.

## Phase 8 – Spielmodi

- [ ] Zeitfahren mit Geist-Fahrer (eigene Bestzeit, später die deiner Freunde)
- [ ] Ballon-Battle in einer Arena
- [ ] Münzen-Jagd
- [ ] Eliminator (Letzter fliegt jede Runde raus)
- [ ] Item-Chaos (nur starke Items) und Ohne-Items-Rennen
- [ ] Drift-Wettbewerb (Punkte für lange Drifts)
- [ ] Tägliche Challenge-Strecke mit festen Regeln

## Phase 8b – Minispiele (später, Details besprechen wir noch)

Amars Idee vom 11.12.2026: kleine Spiele neben den Rennen, mit denselben Fahrern und derselben Steuerung. Später auch online mit Freunden.

- [ ] Kronen-Ball (Auto-Fußball mit eigenem Dreh): Karts schieben einen großen Ball ins Tor, gespielt im Burghof. Turbo und Drift funktionieren wie im Rennen. Teams 1 gegen 1 bis 4 gegen 4
- [ ] Edelstein-Jagd: in einer Arena so viele Edelsteine wie möglich sammeln, getroffen verliert man welche
- [ ] Ballon-Battle: Ballons am Fahrzeug, wer alle verliert, ist raus
- [ ] Rempel-Arena („König der Krone“): wer am längsten oben auf dem Hügel steht und nicht weggeschubst wird, gewinnt
- [ ] Eigene Mini-Arenen für die Minispiele (klein, damit sie schnell laden)
- [ ] Weitere Ideen sammeln (hier eintragen)

## Phase 9 – Multiplayer unter Freunden

Kein App Store, einfach per Link oder Raum-Code.

- [ ] Technik festlegen: Verbindung Handy zu Handy (WebRTC) mit kleinem Vermittlungs-Server, oder ein kleiner Renn-Server
- [ ] Raum erstellen, Code teilen, Freunde treten bei (2 bis 8 Spieler), freie Plätze mit KI füllen
- [ ] Lobby: Fahrer, Skin, Strecke wählen, Abstimmen über Strecke
- [ ] Synchronisation von Positionen, Items und Treffern ohne spürbare Verzögerung
- [ ] Ergebnisse, Rangliste unter Freunden, Revanche-Knopf
- [ ] Geister der Freunde im Zeitfahren
- [ ] Battle-Modus online
- [ ] Optional später: Party-Modus am selben Gerät (geteilter Bildschirm auf Tablet)

## Phase 10 – Menüs, HUD, Präsentation

- [ ] Hauptmenü mit 3D-Szene, Musik, Animation
- [ ] Ladebildschirm mit Tipps
- [x] HUD überarbeiten: Platz, Runde, Item-Slot, Minimap, Edelsteine, Pause und Ergebnis – v27.0
- [x] Minimap: Köpfe der 12 Fahrer, beim Laden aus den eigenen Modellen fotografiert, Position aus dem Rennfortschritt (Brücke/Unterführung sauber), weich nachgeführt – v16.0
- [x] Minimap: Wird ein Fahrer getroffen, wackelt sein Kopf einmal (getrennt von der Position, die einfach dem Fahrer folgt), abgewehrt = nichts – v16.0
- [x] AUTO-Gas: Schalter knapp über GAS, Standard manuell, Tipp an/aus, Starttrick bleibt manuell – v16.0
- [~] Einstellungen: Grafikstufe v15.0, Vibration v26.2, offen sind Lautstärke, Steuerung und Kamera
- [ ] Tutorial / erste Fahrt mit Hinweisen
- [ ] Wiederholung (Replay) und Foto-Modus
- [ ] Eigenes Logo, App-Icon, Startbildschirm

## Phase 11 – Technik und Qualität (läuft immer mit)

- [ ] 60 FPS auf dem iPhone halten, auch mit mehr Strecken und Fahrern
- [x] Strecken einzeln laden statt alles auf einmal – v26.0
- [~] Ladegröße vor dem Start senken: Modelle werden gepackt ausgeliefert, 12,6 statt 20,2 MB (Kronenring) und 12,8 statt 23,6 MB (Traumgipfel) – v27.0. Weiter: Fan-Modelle quantisieren, Fan-Atlas kleiner, Schlossgarten erst nach dem Start nachladen
- [x] Automatische Tests für jede Strecke mit einem Befehl (`tests/alle.js`) – v27.0
- [ ] Offline spielbar (PWA) bleibt erhalten
- [x] Code in Module aufteilen – v24.8, einheitliche Schreibweise und Anleitung je Paket v27.0

---

## Ideen-Parkplatz (noch nicht eingeplant)

Hier kommt alles rein, was uns einfällt. Später sortieren wir es in eine Phase.

- Story-/Abenteuer-Modus mit kleinen Zwischensequenzen
- Strecken-Editor zum Selberbauen und Teilen per Code
- Saisonale Events (Winter-Strecke, Halloween-Skins)
- Fahrer-Teams mit Team-Wertung
- Fotos/Clips direkt teilen
- AyVe „Ideen extra“: siehe `AYVE_PLAN.md`, Punkt 5 (erst mal nicht bauen)
- (deine nächste Idee …)

## Änderungslog der Roadmap
- 24.12.2026: v27.0: neue Fahrphysik (Berg und Tal, Steilkurven, Schnee und Eis, eigener Drift für Karts und Bikes, Gewicht zählt), Musik und Klang für den Traumgipfel, alle Anzeigen und Menüs in einer Gestaltung, lesbarer Code mit Anleitung je Paket, ein Befehl für alle Tests, rund 40 % weniger Download bis zum Startknopf.
- 24.12.2026: v26.2: neue Effekte im Rennen, Vibration mit Schalter, weniger Dreiecke im vollen Feld, kein Nachladen von Grafik im Rennen.
- 24.12.2026: v26.1: zehn neue Fahrer (AyVe und Queen Sirin bleiben), zehn Fahrzeuge und acht Radsätze frei kombinierbar mit Werte-Balken, alle 14 Items neu gestaltet.
- 24.12.2026: v26.0: zweite Strecke „Traumgipfel“ (Märchengebirge bei Nacht), Strecken als austauschbare Pakete, Streckenwahl im Menü.
- 12.12.2026: v19.3.1 nahm die neue Flamme zurück (schwarzes Flackern auf dem iPhone); v19.4 bringt sie mit Fix zurück (NaN aus pow() im Flammen-Shader färbte über den Bloom das ganze Bild schwarz).
- 12.12.2026: v19.3: neue, dezente Turbo-Flamme (zwei Auspuff-Flammen statt orangem Kegel).
- 12.12.2026: Ergänzt: Strecken größer/länger/breiter/kreativer (Phase 5), 2 Item-Slots, neue Item-3D-Modelle mit mehr Tiefe/Textur, Rückblick-Kamera (Phase 1); Links zu IDEEN_SPIELSPASS.md und AYVE_PLAN.md.
- 12.12.2026: v19.1: mehr Leben in Fahrer und Fahrzeug (Federn, Drift-Optik, Kopf, Vibration, Mini-Turbo-Nicken).
- 12.12.2026: v19.2: Gesamtpaket nach MK8-Video (Driftwinkel, Funken am Rad, ruhige Straßenlage, Kamera, Ladezeiten, Boost-Dauern).
- 12.12.2026: v19.0: Fahrgefühl nach Mario-Kart-8-Abhakliste (Phase 3a), alle Fahrwerte in src/00_fahrwerte.js.
- 12.12.2026: v18.0 bis 18.3 (Kronenring nach neun Vorlagen): Stadiontor, Werkstatt-Eingang, Außenmauer, Glockenbogen und Diamanten (v18.0, dazu Fehler behoben: Glocke hing spiegelverkehrt zu ihrem Trefferbereich); Fantribüne mit acht Fan-Figuren und Schlossgarten (v18.1); Werkstatttunnel mit Glockenmechanik, Roboter und Fuchs sowie Feuerwerk in Runde 3 (v18.2); Garten wirft seine Schatten über einfache Formen statt über jedes Blatt, dadurch wird die Stadionkurve deutlich leichter (v18.3). Ladegröße vor dem Start 11,4 MB (v17.2: 9,0 MB). iPhone-Messung v18.3 offen.
- 12.12.2026: v17.0 bis 17.2 (Phase 4b, nur Optik): Abendlicht und Dunst, echte Texturen, Tribünen mit 8 Zuschauer-Figuren in 3 Detailstufen, Zielbogen, Märchenschloss und Burggruppen (Meshy), Eichen, Tannen, Blütenbüsche, Uhrwerk-Tunnel mit Dampfmaschinen und Mechanikern, Himmel mit Abendglühen, Blumenkästen, große Laternen, Schieferdächer, Vogelschwärme, Item-Box als Goldkäfig mit Krone und 1 s Respawn. 12 Meshy-Modelle und 8 Textur-Sätze vom Mac. iPhone-Messung der Bildrate offen.
- 11.12.2026: Phase 8b Minispiele aufgenommen (Kronen-Ball, Edelstein-Jagd, Ballon-Battle, Rempel-Arena).
- 11.12.2026: v16.6: Item-Modus Rotation/Klassisch/Chaos, Siegerehrung mit Podest, Warnton je Item, Meshy-Modelle für Effekt-Items und Burg, Torbogen-Tiefe, Brückenlager.
- 11.12.2026: v16.7: Ladezeit gesenkt (9,4 statt 15,3 MB vor dem Start, Item-Modelle laden im Hintergrund, kleinere Texturen); alle 12 Fahrer mit Bikes abgesichert (zweiter Ladeversuch, später Austausch, Notstart erst nach 45 s). iPhone-Check offen.
- 11.12.2026: Entscheidung Amar: es bleibt bei 25 Items, kein Item 26.
- 11.12.2026: v16.1-16.5: Turboflamme, Driftfunken am Rad, Reifenbande, Asphalt-Spuren, Glocken-Hemmung, 19 Meshy-Modelle (Items, Kronenwächter, Glocke), Turmfahnen, Starttrick-Animation.
- 11.12.2026: v16.0: 25 Items spielbar, Rotation 12 pro Runde (statt 15 pro Rennen), AUTO-Gas, Minimap-Köpfe mit Trefferwackeln, Fahrerreaktionen, Kronenwächter (Countdown + Bergung), Blender-Bäume und -Büsche.
- 11.12.2026: Hochwertiger Turbo-Effekt (Phase 0.5) und Minimap mit Fahrerköpfen und Treffer-Wackeln (Phase 10) aufgenommen. Ab jetzt steht alles nur noch in dieser einen ROADMAP.md auf main.
- 11.12.2026: Fester Kern der Item-Rotation nach Amars Vorgabe festgelegt (4 Items).
- 11.12.2026: Item-Rotation (15 aus 26 pro Rennen, Menü Klassisch/Rotation/Chaos) in Phase 1 und ITEMS.md aufgenommen.
- 11.12.2026: Item-Katalog ITEMS.md mit Amars Auswahl (17 neue + 9 bestehende Items) und neuen Wahrscheinlichkeiten in Phase 1 verlinkt.
- 11.12.2026: Leitlinien (Kontrolle, Chaos, Charakter) und Phase 0.5 Spielgefühl-Sprint eingefügt (Bande/Gras/Rempeln, Kronenwächter, Treffer-Reaktionen, Aufholen), lustige Items in Phase 1.
- 11.12.2026: v15.1 live: Daumen-Stick, +3 % Tempo, federnde Karosserie, freie Linienwahl ohne unsichtbare Wand, Treffer −3 mit 3,5 s Schutz.
- 11.12.2026: Phase 0 fertig bis auf iPhone-Nachmessung, Rundenlänge, Sound-Abnahme (v15.0 live).
- 11.12.2026: Joystick-Drift mit Zonen in Phase 1 aufgenommen.
- 11.12.2026: Grafik-Ziel mit 4 Referenzbildern in Phase 4b aufgenommen.
- 11.12.2026: Phase 1 erweitert: Rückblick-Knopf, Items nach hinten werfen, neue Wahrscheinlichkeiten, Joystick als Option.
- 11.12.2026: Phase 4b erweitert: Abkürzungen, mehr Rampen, wechselnde Item-Boxen, bewegliche Hindernisse, zufällige Ereignisse.
- 11.12.2026: Phase 4b eingefügt: erst Kronenring mit Meshy/Blender-Modellen detaillierter ausbauen, dann neue Strecken.
- 11.12.2026: Roadmap angelegt (v14.0 live). Nächster Schritt: Phase 0 + deine Item-Liste für Phase 1.
