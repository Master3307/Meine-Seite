# Was Justus zockt

Eine kleine, interaktive Gaming-Seite auf Deutsch über die drei Spiele, die Justus gerade spielt: **Battlefront 2**, **Fortnite** und **Minecraft**. Jedes Spiel ist eine eigene „Welt“ mit eigenem Look, eigener Schrift und einem spielbaren Mini-Spiel direkt im Browser.

Reines HTML, CSS und JavaScript. Kein Framework, kein Build-Schritt, keine Abhängigkeiten.

## Was es gibt

| Welt | Mini-Spiel | Worum es geht |
|---|---|---|
| Battlefront 2 | **Stellung halten** | Geschützstellung gegen Drohnenwellen, mit Hitze, EMP und Verbesserungen |
| Fortnite | **Letzte Insel** | Kleines Battle Royale von oben |
| Minecraft | **Tiefbau** | Blockwelt zum Graben und Bauen |

Dazu kommen:

- **Fortnite-Statistik** von RxttenKoenig (Siege, K/D, Matches, Level …), die täglich automatisch aktualisiert wird
- Link zum **NameMC-Profil**
- **„Essen ist fertig! Wann bin ich da?“**: ein Rechner, wann die aktuelle Runde vorbei ist
- **Quiz**: Welches Spiel passt zu dir?

Fortschritt, Rekorde und Einstellungen (z. B. Ton an/aus) speichert die Seite im `localStorage` des Browsers.

## Online spielen

„Letzte Insel“ und „Tiefbau“ haben einen Online-Modus: bis zu 16 Leute in einer Fortnite-Runde, Minecraft in gemeinsamen Welten (Überleben und Kreativ). Dafür läuft ein kleiner Server auf Justus' Mac. Ist der aus, sagt die Seite das an, und alleine spielen geht weiter. Wie er eingerichtet ist, steht in [`server/README.md`](server/README.md).

## Lokal starten

Die Seite lädt `stats.json` per `fetch`. Deshalb braucht sie einen kleinen Webserver; ein Doppelklick auf `index.html` reicht nicht für die Statistik.

```bash
python3 -m http.server 8000
```

Dann <http://localhost:8000> im Browser öffnen.

## Aufbau

```
index.html                  Seite und Grundgerüst
style.css                   Aussehen aller drei Welten
core.js                     Gemeinsame Helfer: Speicher, Ton, Spielfeld, Eingabe
netz.js                     Verbindung zum Spielserver für den Online-Modus
bf.js                       Battlefront-Welt: „Stellung halten“
fn.js                       Fortnite-Welt: „Letzte Insel“
mc.js                       Minecraft-Welt: „Tiefbau“
app.js                      Weltwechsel, Menüs, Statistik, Essensrechner, Quiz
stats.json                  Aktuelle Fortnite-Werte
server/                     Spielserver für den Online-Modus, läuft nicht auf GitHub
.github/scripts/update_stats.py   Holt neue Werte von fortnite-api.com
.github/workflows/stats.yml       Startet das Skript täglich
```

Jedes Spiel meldet sich in `core.js` über das gemeinsame Objekt `GAMES` an. Ein neues Spiel braucht also nur eine eigene Datei, die `GAMES.<kürzel>` setzt, und einen Knopf in `index.html`.

## Fortnite-Statistik automatisch aktualisieren

Die GitHub-Action [`stats.yml`](.github/workflows/stats.yml) läuft jeden Tag um 4:17 UTC (und auf Knopfdruck unter *Actions → Run workflow*). Sie

1. ruft `update_stats.py` auf, das die Werte der laufenden Season von [fortnite-api.com](https://fortnite-api.com) holt,
2. schreibt sie in `stats.json`, aber nur wenn sich etwas geändert hat,
3. committet und veröffentlicht die Seite neu.

Geht etwas schief (falscher Schlüssel, Profil nicht öffentlich, API down), bricht das Skript ab, bevor es schreibt. Die alten Werte bleiben dann stehen.

**Einrichtung:** Unter *Settings → Secrets and variables → Actions* ein Secret `FORTNITE_API_KEY` mit einem Schlüssel von fortnite-api.com anlegen. Das Fortnite-Profil muss öffentlich sein.

Den Spielernamen ändert man über das Feld `name` in `stats.json`.

## Lizenz

[MIT](LICENSE). Battlefront, Fortnite und Minecraft sind Marken ihrer jeweiligen Inhaber. Diese Seite ist ein privates Fanprojekt und steht in keiner Verbindung zu EA, Epic Games oder Mojang/Microsoft.
