# Was Justus zockt

Eine kleine, interaktive Gaming-Seite auf Deutsch und Englisch (Umschalter oben auf der Seite) über die drei Spiele, die Justus gerade spielt: **Battlefront 2**, **Fortnite** und **Minecraft**. Jedes Spiel ist eine eigene „Welt“ mit eigenem Look, eigener Schrift und einem spielbaren Mini-Spiel direkt im Browser.

Reines HTML, CSS und JavaScript. Kein Framework, kein Build-Schritt, keine Abhängigkeiten.

## Was es gibt

| Welt | Mini-Spiel | Worum es geht |
|---|---|---|
| Battlefront 2 | **Stellung halten** | Geschützstellung gegen Drohnenwellen: sechs Karten, die sich während der Runde verändern, sechs Fähigkeiten, 18 Arten von Gegnern, vier Bosse, elf Naturkatastrophen, Hitze, EMP, Railgun, Kombo- und Risiko-Verbesserungen. Dazu ein täglicher Einsatz mit Serie und Koop für bis zu drei mit härteren Wellen |
| Fortnite | **Letzte Insel** | Battle Royale auf einer großen Insel mit Bergen, Flüssen und Seen, allein oder im Team (Duo, Trio, Squad). Wahlweise von oben (2D) oder in 3D mit eigener Licht-Engine, Schatten, Tageszeiten und FPS-Anzeige. Sprinten mit Ausdauer, ducken, rutschen, springen (3D) und an Kanten hochziehen |
| Minecraft | **Meine Kraft** (auf Englisch „Minecraft“) | Endlose Blockwelt von der Seite: 41 Landschaften mit Bergen, Klippen, Flüssen und Tafelbergen, Höhlen mit Eingängen, Seen und Lava, Unterwelt und Ende mit Enderdrache, über 600 Blöcke, rund 600 Rezepte, 62 Tiere und Monster. Fließendes Wasser, Redstone, Verzauberungen, Bauwerke mit Monsterspawnern. Überleben oder Kreativ, beliebig viele eigene Welten mit je 66 eigenen Fortschritten, die sich speichern und als Datei mitnehmen lassen |

Dazu kommen:

- **Fortnite-Statistik** von RxttenKoenig (Siege, K/D, Matches, Level …), die täglich automatisch aktualisiert wird
- Link zum **NameMC-Profil**
- **„Essen ist fertig! Wann bin ich da?“**: ein Rechner, wann die aktuelle Runde vorbei ist
- **Quiz**: Welches Spiel passt zu dir?
- **Bestenliste und Profil** für alle drei Spiele: Mit einem Konto (nur Name und Passwort) stehst du in der Bestenliste, die alle 5 Minuten neu berechnet wird, und siehst deine Werte im Profil
- **Tages-Einsatz** in Battlefront: Jeden Tag bekommen alle dieselben 10 Wellen, mit eigener Tages-Bestenliste. Wer jeden Tag mindestens bis Welle 2 kommt, baut eine Serie auf. Der Tag endet um 0 Uhr deutscher Zeit
- **Freunde**: Mit Konto kannst du Anfragen verschicken, sehen, wer online ist, dich mit Freunden vergleichen und direkt in ihren Battlefront-Trupp springen. Wer nicht gesehen werden will, schaltet das aus oder sperrt andere
- **Eigene Klänge und Musik** in Battlefront und Minecraft: alles im Browser berechnet. In Battlefront ein Stück je Karte, das mit der Lage lauter und dichter wird, in Minecraft eine eigene Stimme für jedes Tier und Monster. Die Musik lässt sich einzeln ausschalten
- **Steuerung in „Letzte Insel“**: `WASD` laufen, `Umschalt` sprinten, `C` ducken (im Sprint rutschen), linke Maustaste feuern, rechte genau zielen, `Leertaste` springen (3D), `Q` Wand, `E` nehmen und aufhelfen, `R` nachladen, `1`–`3` Waffe, `M` Karte. Auf dem Handy gibt es dafür Knöpfe
- **Einstellungen in Minecraft**, in Reitern: automatisch springen und rennen, FOV, Helligkeit, weiche Kamera, Teilchen, Anzeigen, Mausrad und acht Lautstärkeregler
- **Skins in Minecraft**: Du spielst mit dem Skin von Justus, im Winter in der Winterfassung, oder lädst eigene (PNG mit 64 × 64 oder 64 × 32 Pixeln, HD-Skins bis 2048 Pixel). Mehrere passen in die Auswahl, jeder mit Gesicht und Namen, schmale Arme erkennt die Seite selbst. Die Figur lässt sich mit der Maus drehen und schaut im Spiel dahin, wohin du zeigst. Online sehen ihn auch die anderen in der Welt
- **Texturpakete in Minecraft**: Wer Minecraft (Java Edition) auf dem Rechner hat, holt sich mit einem Knopf dessen Texturen und Klänge (Minecraft Launcher, ATLauncher oder Prism Launcher) oder zieht den Ordner auf die Seite. Texturpakete gehen genauso, auch mit eigenem Himmel, eigener Schrift und eigenen Klängen. Mehrere lassen sich wie im Original stapeln. Alles bleibt in diesem Browser, hochgeladen wird nichts. Umgekehrt lassen sich die Texturen dieser Seite als Paket für das echte Minecraft speichern
- **Erfolge**: 53 in Battlefront, 16 in Fortnite, 56 in Minecraft, von leicht bis schwer. Ohne Konto zählen sie im Browser

Fortschritt, Rekorde und Einstellungen (z. B. Ton an/aus) speichert die Seite im `localStorage` des Browsers.

## Online spielen

Alle drei Mini-Spiele haben einen Online-Modus: Battlefront im Koop (bis zu drei halten gemeinsam die Stellung, die Freunde an den Geschützen in den Bunkern links und rechts), Fortnite-Runden allein oder in Teams (in 2D und in 3D), Minecraft in zwei gemeinsamen, endlosen Welten (Überleben und Kreativ). Dafür läuft ein kleiner Server auf Justus' Mac, der auch die Konten und die Bestenliste verwaltet. Ist der aus, sagt die Seite das an, zeigt den letzten Stand der Bestenliste, und alleine spielen geht weiter. Wie er eingerichtet ist, steht in [`server/README.md`](server/README.md).

## Lokal starten

Die Seite lädt `stats.json` per `fetch`. Deshalb braucht sie einen kleinen Webserver; ein Doppelklick auf `index.html` reicht nicht für die Statistik.

```bash
python3 -m http.server 8000
```

Dann <http://localhost:8000> im Browser öffnen.

### Mit Online-Modus

```bash
node tests/testserver.js
```

Startet Seite und Spielserver zusammen auf diesem Rechner, auch ohne Mac. Es braucht nur Node. Das Programm nennt die Adresse, die man im Browser öffnet. Mit dem echten Server auf Justus' Mac hat es nichts zu tun: Welten und Testkonten liegen im Ordner `.testserver/`, den Git nicht mitnimmt. Wer ihn löscht, fängt von vorne an. Ein anderer Port geht mit `--port 9000`, ein anderer Ordner mit `--daten`.

## Tests

```bash
node --test
```

Braucht ein aktuelles Node (geprüft mit Version 26), sonst nichts. Die Tests laden die ganze Seite und den Server ohne Browser, spielen alle drei Spiele allein und online mit festem Zufall durch und vergleichen Spielstand, Bild, Anzeige und Klang mit den Prüfwerten in `tests/werte/`. Dazu prüfen sie, ob die Dateilisten und die Fassung von Seite und Server zusammenpassen und ob jeder Text eine englische Fassung hat. Bei jedem Push laufen sie auch auf GitHub.

Ändert sich etwas mit Absicht, schreibt `PRUEFWERTE=neu node --test` die Prüfwerte neu. Welche Runden sich geändert haben, zeigt danach `git diff tests/werte`. Texte, die auf Englisch gleich bleiben, stehen in `tests/namen.txt`.

## Aufbau

```
index.html                  Seite und Grundgerüst
style.css                   Aussehen aller drei Welten
gemeinsam/sprache.js        Deutsch oder Englisch: übersetzt die Texte beim Anzeigen, im Code bleiben sie deutsch
gemeinsam/kern.js           Stamm: Rechnen, Zufall aus einer Saat, Texte säubern, Speicher, auch auf dem Server
gemeinsam/klang.js          Stamm: Ausgang, Klangbausteine, Mischpult
gemeinsam/buehne.js         Stamm: Spielfeld, Bildschleife, Menü, Eingabe
gemeinsam/netz.js           Stamm: Verbindung zum Spielserver, Warteraum, Positionen der anderen
erfolge.js                  Erfolge, Grenzen und Bestenlisten-Werte, gleich auf Seite und Server
konto.js                    Konto, Freunde, Profil, Bestenliste und Erfolge auf der Seite
bf.js                       Battlefront-Welt: „Stellung halten“, Regeln auch auf dem Server
bfbild.js                   Battlefront: malt Karten, Schiffe und Katastrophen
bfklang.js                  Battlefront: Klänge, Umgebungsgeräusche und Musik, alles aus Code
spiele/fn/                  Fortnite-Welt: „Letzte Insel“. Diese Regeln laufen auch auf dem Server:
  werte.js                    Waffen, Farben, Stufen, Sturm, Bewegungswerte und Landschaften
  gelaende.js                 Umrisse, Hügel, Höhe und Wasser an einer Stelle, Raster der Hindernisse
  leute.js                    Figuren und Teams: Schaden, zu Boden gehen, Hilfe, ausscheiden
  bewegung.js                 Haltung, Ausdauer, Klettern, Laufen, Absprung und Landung
  beute.js                    Waffen auslosen, aufheben, Truhen, Holz
  schuss.js                   Feuern, Nachladen, Wände, Flug und Treffer der Kugeln
  ki.js                       Computer-Mitspieler
  boss.js                     RxttenKoenig und seine Wachen
  insel.js                    baut aus der Saat die Insel
  runde.js                    Ablauf einer Runde, Teams, Kreis und Sturm
  3d/hoehe.js                 was mit Höhe anders ist: Springen, Klettern, Gleiter, Schüsse in 3D
spiele/fn/                  „Letzte Insel“, nur im Browser:
  klang.js, effekte.js        Klänge, und was man von einem Ereignis sieht und hört
  2d/                         malt die Insel von oben: zeichnen, boden, bauten, figuren, dinge, bilder, bild
  karte.js, anzeige.js        kleine und große Karte, Leisten und Ansagen, in 2D und 3D
  lobby.js                    Bild hinter dem Menü
  online.js                   Runde und Warteraum über den Server
  schritt.js                  ein Schritt der eigenen Figur, soweit er in 2D und 3D gleich ist
  spiel.js                    Start und Ende, dazu Kamera, Zielen und Eingabe in 2D
spiele/fn/3d/               „Letzte Insel“ in 3D, nur im Browser (außer hoehe.js):
  modelle.js, bauten.js       Modelle aus Grundformen: Figuren, Bäume, Waffen und Truhen, dazu Häuser und Mauern
  shader.js, grafik.js        WebGL2-Grafik mit Licht, Schatten, Nebel und Wasser
  welt.js                     baut die Insel als 3D-Welt, dazu die Tageszeit
  kamera.js, szene.js         Kamera und Zielen, und was in einem Bild zu sehen ist
  tempo.js                    FPS-Anzeige und die Grafikstufe „Auto“
  eingabe.js, anzeige.js      Maus, Tasten und Finger, Namen, Zahlen und Fadenkreuz
  online.js, spiel.js         was online mit Höhe anders ist, ein Schritt mit Kamera und Zielen
  webgl.js                    kann der Browser 3D, und was hilft, wenn nicht
  start.js                    Menü, Start und Ende
mcwelt.js                   Minecraft: Regeln, Blöcke, Rezepte, Tiere und die Landschaft aus der Saat, auch auf dem Server
mcbild.js                   Minecraft: malt Blöcke, Dinge, Werkzeug, Tiere und Figuren
mcnamen.js                  Minecraft: wie unsere Blöcke, Dinge und Klänge in Minecraft und in Texturpaketen heißen
mcpaket.js                  Minecraft: liest Spieldateien und Texturpakete und merkt sie sich im Browser
mcoriginal.js               Minecraft: tauscht Texturen, Klänge, Himmel, Schrift und Knöpfe aus, dazu die Paketauswahl
mcklang.js                  Minecraft: Stimmen, Schritte, Umgebungsgeräusche und Musik, alles aus Code
mc.js                       Minecraft-Welt: „Meine Kraft“, mit Einstellungen und Skins
app.js                      Weltwechsel, Menüs, Statistik, Essensrechner, Quiz
altbrowser.js               Hinweis, wenn der Browser zu alt für die Seite ist
stats.json                  Aktuelle Fortnite-Werte
server/                     Spielserver für den Online-Modus, läuft nicht auf GitHub
tests/                      Prüfungen für Seite und Server, starten mit: node --test
tests/testserver.js         Seite und Spielserver zusammen auf dem eigenen Rechner
.github/scripts/update_stats.py   Holt neue Werte von fortnite-api.com
.github/workflows/stats.yml       Startet das Skript täglich
.github/workflows/tests.yml       Startet die Tests bei jedem Push
```

Jedes Spiel meldet sich in `gemeinsam/kern.js` über das gemeinsame Objekt `GAMES` an. Ein neues Spiel braucht also nur eine eigene Datei, die `GAMES.<kürzel>` setzt, und einen Knopf in `index.html`.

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
