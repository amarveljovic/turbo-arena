# turbo-studio – Game-Studio-Plugin für Turbo Arena

Ein kleines „Studio“ aus Befehlen (Skills) und Fachleuten (Agenten) für das
Three.js-Rennspiel Turbo Arena. Alles arbeitet mit dem, was im Repo schon da ist:
`index.html`, `ROADMAP.md`, `ITEMS.md`, `tests/`, `design/`.

## Installieren

In Claude Code (Terminal oder Claude-App mit Claude Code):

```
/plugin install turbo-studio --marketplace amarveljovic/turbo-arena
```

Ältere Versionen in zwei Schritten:

```
/plugin marketplace add amarveljovic/turbo-arena
/plugin install turbo-studio@turbo-arena-studio
```

Danach Claude Code neu starten oder `/reload-plugins` eingeben. Ausprobieren mit `/turbo-studio:start`.

## Befehle

| Befehl | Wofür |
|---|---|
| `/turbo-studio:start` | Überblick: wo steht das Spiel, was sind die 3 besten nächsten Schritte |
| `/turbo-studio:brainstorm [Thema]` | Ideen für Items, Strecken, Modi, Spielgefühl |
| `/turbo-studio:quick-design [Änderung]` | Kurze Spezifikation für eine Änderung, bevor gebaut wird |
| `/turbo-studio:balance-check [items\|fahrer\|datei]` | Item-Wahrscheinlichkeiten, Fahrerwerte, Aufholhilfe prüfen |
| `/turbo-studio:playtest-report [Notizen]` | Testnotizen (z. B. vom iPhone) in eine geordnete Liste verwandeln |
| `/turbo-studio:bug-report [Beschreibung]` | Saubere Fehlermeldung mit Schritten zum Nachstellen |
| `/turbo-studio:qa-plan [Version]` | Welche Tests vor einer Version laufen müssen (automatisch + Handy) |
| `/turbo-studio:perf-profile` | Leistung messen und nach Wirkung sortierte Verbesserungen |
| `/turbo-studio:scope-check [Phase]` | Wächst eine Phase aus dem Plan heraus? |
| `/turbo-studio:sprint-plan` | Die nächsten Arbeitspakete aus der Roadmap schnüren |
| `/turbo-studio:patch-notes [Version]` | „Was ist neu“-Text für Spieler aus der Git-Historie |

## Agenten

`game-designer`, `balance-designer`, `level-designer`, `qa-lead`,
`performance-analyst`, `producer`. Claude ruft sie bei Bedarf als Helfer auf; man
kann sie auch direkt nennen („lass den qa-lead drüberschauen“). Jeder Helfer kostet
eigene Tokens, also sparsam einsetzen.

## Was bewusst fehlt

Keine Hooks (nichts läuft automatisch bei jedem Schritt), keine Shell-Skripte,
keine Befehle, die beim Laden eines Skills ausgeführt werden, keine
Netzwerkzugriffe, keine Engine-Teile für Unity, Godot oder Unreal.

## Herkunft und Lizenz

Angepasst und gekürzt aus [Claude Code Game Studios](https://github.com/Donchitos/Claude-Code-Game-Studios)
(Stand abc0de7, November 2026), © 2026 Donchitos, MIT-Lizenz. Der Lizenztext
liegt in `LICENSE`. Die Anpassungen für Turbo Arena stehen unter derselben Lizenz.
