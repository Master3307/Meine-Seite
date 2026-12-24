# CLAUDE.md

Arbeitsregeln für Claude in diesem Repository. Was die Seite kann, steht in [README.md](README.md), der Spielserver in [server/README.md](server/README.md). Hier steht nur, was man beim Ändern wissen muss.

## Diese Datei aktuell halten

**Pflicht:** Wer etwas ändert, das eine Aussage hier falsch oder unvollständig macht, passt diese Datei im selben Commit an. Das gilt vor allem bei:

- neuen, umbenannten oder verschobenen Dateien (kommt mit dem Umbau, siehe unten)
- anderen Befehlen, Tests, Workflows oder einem anderen Weg der Veröffentlichung
- neuen Vorgaben von Justus, auch wenn er sie nur nebenbei im Chat nennt
- Fallen, die Zeit gekostet haben und wieder zuschnappen können
- erledigten Punkten unter „Laufender Umbau“ und „Bekannte Fehler“: löschen, nicht abhaken

Falsches löschen statt ergänzen. Keine Zahlen, die schnell veralten, und kein Änderungsprotokoll, dafür gibt es `git log`. Ändert sich, was Besucher sehen, gehört das ins README.

## Laufender Umbau (Stand 24.12.2026)

Der ganze Code wird in Phasen neu geordnet. **Vor jeder größeren Änderung klären, welche Phase gerade läuft**, sonst gibt es Konflikte in fast jeder Datei. Justus' Plan `UMBAU.md` liegt nicht im Repository.

| Phase | Inhalt | Stand |
|---|---|---|
| 0 | Tests halten das heutige Verhalten fest | fertig |
| 1 | alles einheitlich formatiert | fertig, Commit `298dbdd` |
| 2 | gemeinsamer Stamm in `gemeinsam/` | fertig, Commit `37d555f` |
| 3 | „Letzte Insel“ in 2D und 3D zusammenführen, danach `fn.js` aufteilen | Zusammengeführt und aufgeteilt, alles liegt in `spiele/fn/`. Noch nicht hochgeladen. Entsteht **nur auf Justus' Mac** |

Ziel ist dieser Baum: `gemeinsam/` (kern, buehne, klang, netz, sprache), `spiele/bf/`, `spiele/fn/` mit `3d/`, `spiele/mc/`, `seite/`, `stil/` und `server/`.

Regeln für den Umbau:

- Das Verhalten bleibt gleich, die Prüfwerte in `tests/werte/` ändern sich nicht. Schon eine vertauschte Zufallszahl ändert jede Runde danach.
- Unterschiede zwischen 2D und 3D können Absicht sein. Im Zweifel fragen, nicht angleichen.
- `server/einrichten.sh` kopiert die Dateien einzeln in dieselben Ordner wie hier. Zieht eine um, ändern sich die `cp`-Zeilen dort und die Liste in `server/server.swift` mit. Seite und Server ziehen deshalb zusammen um.
- Nach jeder Phase berichten und auf Justus' Okay warten.
- Fehler, die dabei auffallen, nicht nebenbei beheben. Jeder bekommt später einen eigenen Commit mit Test.

## Wie Justus arbeiten möchte

- **Hochladen nur nach einem klaren Ja.** Erst lokal committen, berichten, fragen. Ein Push auf `main` im Original ist sofort öffentlich. Ein Ja gilt nur für das, wonach gefragt wurde.
- Kurz berichten: was neu ist, was geprüft wurde und was **nicht** geprüft wurde (echtes Handy, echte Mitspieler, Klänge nur gemessen und nicht gehört).
- Gestaltung darf Claude großzügig selbst entscheiden. Klare Vorgaben gehen vor.
- Nachrichten von Justus sind mal deutsch, mal englisch. In derselben Sprache antworten.
- Große Umbauten erst einschätzen (Aufwand, Risiko, Möglichkeiten) und die Entscheidung abwarten.
- Gilt ein Auftrag nur für ein Spiel, bleiben die anderen beiden unberührt.

## Grundsätze

- Reines HTML, CSS und JavaScript. Kein Framework, kein Build-Schritt, keine Pakete, auch nicht für die Tests. Auch 3D ist selbst geschrieben (WebGL2): C++/WebAssembly und three.js wurden geprüft und verworfen.
- Keine Bild- und Klangdateien: Grafik, Klänge und Musik entstehen im Browser aus Code. Einzige Ausnahme sind die zwei Skins von Justus, sie stehen als Text in `SKINS` in `mcbild.js`.
- Jede Welt hat ihr eigenes Aussehen, gesteuert über `data-w` (`bf`, `fn`, `mc`) am `<html>`.
- Schriften: nur freie, nie die Originale aus den Spielen. Sie kommen von Google Fonts und jsDelivr, das hat Justus so entschieden. Minecraft behält Jersey, Monocraft war fehlerhaft und wurde zurückgenommen.
- Texte, Kommentare, Dokumentation und Commits sind auf Deutsch, mit echten Umlauten. Namen im Code sind oft deutsch und kurz.
- Eine Anweisung je Zeile, höchstens etwa 120 Zeichen, Datentabellen bleiben kompakt. Nicht mit einem Formatierer über ganze Dateien gehen, er zerlegt die Tabellen.
- Jede Datei beginnt mit einem Kommentar, der sagt, wofür sie da ist und ob sie auch auf dem Server läuft. Den zuerst lesen und mitpflegen.

## Vorgaben zu den Spielen

- **Übersetzung:** Eigennamen wie EMP, Railgun oder Minecraft werden nicht übersetzt.
- **Grafik:** detailreich und gemalt, keine beliebige Klötzchen-Optik in Battlefront.
- **Klang:** geschichtete, moderne Klänge statt 8-Bit-Piepsen, passend zum Spiel. Keine Dauergeräusche, die knistern oder rauschen.
- **Battlefront:** Wellen im Koop sind schwerer als allein, Bosse sollen fordern. Der Tages-Einsatz ist für alle gleich, also nur der eigene Zufall mit fester Saat, `Math.random` höchstens für Optik. Ein verpasster Tag beendet die Serie, Frist ist 0 Uhr deutscher Zeit.
- **Letzte Insel:** 2D bleibt, wie es ist, 3D kommt dazu. Beide haben eigene Online-Räume, aber dieselbe Bestenliste und dieselben Erfolge. Die Bewegungswerte stehen nur in `GANG` in `spiele/fn/werte.js`, 2D, 3D und Server lesen sie dort. Wer zu dritt Squad spielt, trifft trotzdem auf volle Squads. Bäume sparsam setzen, sie stören im Kampf. Jedes neue Ding auf der Insel braucht auch ein 3D-Modell. In 3D sind Licht und die FPS-Anzeige Justus besonders wichtig.
- **Minecraft:** Es orientiert sich am Original. Umgebungsgeräusche laufen nur in der passenden Landschaft, Brandung nur am offenen Meer. Jedes Tier und Monster hat eine eigene Stimme, jeder Klang gehört zu genau einem Lautstärkeregler. Kein Starthaus und kein „Zuhause“ mehr, stattdessen X und Y. Fortschritte zählen je Welt. Auf Deutsch heißt das Spiel „Meine Kraft“, auf Englisch „Minecraft“, der Titel des Tabs bleibt. Einstellungen stehen in Reitern (`EINST` in `mc.js`), Vorgaben in `VOR`, abgefragt mit `wahl()`.
- **Original-Dateien:** Mojang erlaubt nicht, Texturen, Klänge oder Schriften aus Minecraft weiterzugeben. Sie kommen nur vom Rechner des Spielers und bleiben in seinem Browser (IndexedDB). Nichts davon, auch kein Texturpaket, gehört ins Repository, auf den Server, in Tests oder zu anderen Spielern.
- **Online:** Pause oder ein Tab-Wechsel hält das Spiel nicht an, der Server läuft weiter.
- **Server aus:** Er läuft nur, wenn Justus' Mac an ist. Allein spielen muss immer gehen, die Seite sagt verständlich, was gerade fehlt.
- **Konten:** Name und Passwort reichen. Keine E-Mail, keine IP-Adresse speichern oder protokollieren. Gelöscht heißt überall gelöscht, auch in den Sicherungen.
- **Ohne WebGL:** 3D ist gesperrt, das Menü nennt Grund und Abhilfe, 2D läuft weiter.

## Befehle

```bash
python3 -m http.server 8000        # Seite lokal, dann http://localhost:8000
node --test                        # alle Tests, unter einer Minute
node --test tests/mc.test.js       # nur eine Datei
PRUEFWERTE=neu node --test         # Prüfwerte neu schreiben, siehe unten
```

`node tests/testserver.js` startet Seite und Spielserver zusammen, ohne Mac, zum Ausprobieren des Online-Modus. Es führt dieselben Regeln aus wie der echte, liest die Grenzen aus `server.swift` und schreibt nach `.testserver/`. Kommt in `server.swift` eine Schnittstelle dazu, muss sie auch dort hinein. Es rechnet mit Node, also schneller als der echte Server.

Der echte Spielserver läuft nur auf macOS (Swift). Eine lokale Seite nimmt mit `?server=http://127.0.0.1:8787` einen lokalen Server. Nie gegen den echten Server testen und in den gemeinsamen Minecraft-Welten nichts bauen oder zerstören.

## Aufbau

Klassische Skripte ohne Module. Alle teilen sich einen globalen Raum, die Reihenfolge in `index.html` zählt. Die Liste aller Dateien steht im README.

- `gemeinsam/` ist der Stamm für alle Spiele und weiß nichts über einzelne Spiele: `kern.js` (Helfer, Zufall, Speicher `S`, `GAMES`), `klang.js` (Klangbausteine und Mischpult), `buehne.js` (Spielfeld `ST`, Menü, Eingabe), `netz.js` (Leitung, Warteraum), `sprache.js`. Jedes Spiel trägt sich mit `GAMES.bf`, `GAMES.fn` oder `GAMES.mc` ein und bringt seine Klänge und Texte selbst mit. Was dort schon steht, nicht noch einmal bauen.
- Je Spiel getrennt: Regeln (`bf.js`, `mcwelt.js`, für „Letzte Insel“ siehe unten), Bilder (`bfbild.js`, `mcbild.js`) und Klänge (`bfklang.js`, `mcklang.js`).
- **Texturen aus Minecraft:** `mcoriginal.js` (`MCO`) legt sich über `MCB.tex`, `MCB.url`, `MCB.wand` und `Snd.puffer`. `mcpaket.js` (`MCP`) liest die Dateien, `mcnamen.js` (`MCN`) übersetzt Nummern in Namen. Ohne diese drei Dateien und ausgeschaltet muss alles genau aussehen wie vorher. Ein neuer Block braucht einen Eintrag in `MCN.BILD`, sonst behält er unser Bild.
- **Skins:** Eigene liegen als Liste unter `was-justus-zockt-skin` (`haeute()` in `mc.js`), ein alter einzelner Skin zieht von selbst um. Jede Zeichenfläche mit der Klasse `figur` zeigt die drehbare Figur (`zeigeSkin()`).
- „Letzte Insel“ steht in `spiele/fn/`, je Datei ein Namensraum: `FN.werte`, `FN.schuss` und so weiter. Der Zustand der laufenden Runde liegt direkt auf `FN` (`FN.g` ist die Runde, `FN.t` die Zeit). Er wechselt bei jedem Start und auf dem Server bei jedem Raum, darum erst in der Funktion holen, nie beim Laden.
- Eine Datei holt sich Namen aus früher geladenen Dateien oben mit `const { … } = FN.datei`. Was erst später geladen wird, ruft sie als `FN.datei.name` auf.
- Die Regeln malen und klingen nicht, sie rufen `melde(…)`. Was man davon sieht und hört, steht in `effekte.js`. Was in 2D und 3D wirklich verschieden ist, liegt in `g.raum`: `flach` in `runde.js`, `raum` in `3d/hoehe.js`. Was nur der Browser braucht, hängen `online.js`, `effekte.js` und `spiel.js` an `flach` an, ihre Gegenstücke in `3d/` an `raum`.
- `3d/eingabe.js` und `3d/start.js` legen sich als Weichen vor die Methoden von `GAMES.fn`. Fehlt eine 3D-Datei, muss 2D unverändert laufen, `tests/laden.test.js` prüft das mit jeder einzeln.
- Gibt es eine Datei in 2D und in 3D, heißt der Namensraum der 3D-Datei mit 3: `FN.bauten3`, `FN.anzeige3`, `FN.online3`, `FN.spiel3`. `FN.grafik` immer mit vollem Namen rufen, viele Namen darin gibt es auch anderswo.

### Dateien, die auch auf dem Server laufen

`kern.js`, `klang.js` und `buehne.js` aus `gemeinsam/`, dazu `bf.js`, `mcwelt.js`, `erfolge.js` und aus `spiele/fn/` alle Regeln (`werte`, `gelaende`, `leute`, `bewegung`, `beute`, `schuss`, `ki`, `boss`, `insel`, `runde` und `3d/hoehe`) laufen unverändert auf der Seite **und** auf dem Server. Darum:

- Beim Laden kein Bild, kein Ton und kein Zugriff auf das Dokument. Was der Server statt des Browsers bekommt, steht in `server/umgebung.js`.
- Der Server entscheidet und prüft alles, was von außen kommt. Neue Bewegungen, Werte oder Nachrichten brauchen ihre Prüfung in `server/raeume.js`. Ehrliche Spieler dürfen dabei nicht zurückgesetzt werden, auch nicht bei 30 oder 144 Bildern je Sekunde.
- Die Landschaft in `mcwelt.js` muss überall gleich entstehen. Beim Erzeugen nur `+ - * /` und ganze Zahlen, kein `Math.sin` oder `Math.pow`. Für Tageslicht und Bewegung sind sie erlaubt.
- **Drei Fassungen der Landschaft:** `g.v1` und `g.v2` (von, bis) halten rund um alte Bauten die erste und zweite Fassung fest, überall sonst gilt die dritte (`neueForm()`, `neuesBiom()`, `hohl()`, `eingang()`). Die ersten beiden dürfen sich nie mehr ändern, `mc-landschaft` prüft die zweite. Wer die dritte ändert, nachdem sie veröffentlicht ist, braucht eine vierte mit `g.v3`. Eigene Welten fragen vor dem Umbau (`frageMenue()`), der Server hebt die alte Datei vorher als `-alt4` auf.
- Der Server rechnet auf macOS ohne JIT, also viel langsamer als Browser und Node. Teure Schleifen in den Regeln vermeiden.
- Runden allein im Browser kann der Server nur auf Plausibilität prüfen. Neue Werte für Bestenliste oder Erfolge brauchen eine Obergrenze in `erfolge.js`.

## Checkliste bei Änderungen

1. **Version hochzählen:** Für jede geänderte JS- oder CSS-Datei in `index.html` das `?v=` um eins erhöhen. Sonst sehen Besucher den alten Stand. Die Tests prüfen nur, dass eine Nummer da ist, nicht, ob sie erhöht wurde.
2. **Englisch:** Jeder neue sichtbare Text braucht einen Eintrag in `gemeinsam/sprache.js`. Bleibt er auf Englisch gleich, gehört er in `tests/namen.txt`. In `mcwelt.js` steht der englische Name direkt dabei (`'Fackel|Torch'`).
3. **Neue Datei:** In `index.html` eintragen, in die Liste im README und hier. Läuft sie auf dem Server, auch in `server/server.swift` und in die `cp`-Zeilen von `server/einrichten.sh`.
4. **Protokoll:** Verstehen sich alte Seite und neuer Server nicht mehr, `FASSUNG` in `gemeinsam/kern.js` erhöhen, Seite und Server lesen sie beide dort. Betrifft es nur Minecraft, reicht die Zahl hinter `U` und `K` (`welten` in `server/raeume.js`, `los()` in `mc.js`), dann bleiben die anderen Spiele online. Kennt der Server ein Spiel noch nicht, muss die Seite das sagen, statt kaputtzugehen.
5. **Gespeichertes:** Spielstände im `localStorage`, Online-Welten und Konten gehören den Spielern. Alte Stände müssen weiter laden oder von selbst umziehen, kein selbst gebauter Block darf verschwinden. Die Reihenfolge der Blöcke in `mcwelt.js` ist das Speicherformat: Neues nur hinten anhängen. Umzüge an einer Kopie prüfen.
6. **Fremde Adressen:** Die Content-Security-Policy in `index.html` erlaubt nur bestimmte Quellen und keine Skripte im HTML.
7. **`altbrowser.js`** muss auch ein uralter Browser verstehen: kein `const`, keine Pfeilfunktionen, keine Vorlagen mit Backticks.
8. **Prüfen:** Tests laufen lassen und das Ergebnis im Browser ansehen: Konsole leer, Deutsch und Englisch, Computer und Handybreite. CSS sehen die Tests nicht.

## Prüfwerte

Die Tests spielen mit festem Zufall und vergleichen Spielstand, Bild, Anzeige und Klang mit `tests/werte/`. Schlägt ein Vergleich fehl, zuerst klären, warum. `PRUEFWERTE=neu` nur, wenn die Änderung gewollt ist, danach `git diff tests/werte` durchsehen. Zieht bei einem Umbau ein Name im Spielstand um, wird das in `tests/werkzeug.js`, `tests/mensch.js` und den Tests nachgezogen.

## Fallen

- **Alte Fassung im Browser:** Nach dem Veröffentlichen liefert GitHub bis zu zehn Minuten lang den alten Stand. Erst frisch laden, dann nach Fehlern suchen.
- **Kommentar schluckt Code:** Ein `//` mitten in einer langen Zeile hat schon mehrmals Code verschwinden lassen, ohne Fehlermeldung, einmal bis auf die echte Seite. Vor dem Hochladen alle JS-Dateien darauf durchsehen, die Tests suchen nicht danach.
- **Hintergrund-Tab:** Ist das Fenster verdeckt, rechnet der Browser kaum Bilder. Das sieht im Test wie ein Spielfehler aus.
- **Nur ein Rechner gleich:** Zufall und Landschaft müssen in Node, Chrome, Safari und im Server (JavaScriptCore) dasselbe ergeben. Ein grüner Test in Node beweist das nicht allein.
- **Test statt Spiel kaputt:** Viele rote Prüfungen lagen am Prüfaufbau (alter Testserver, Zufall ohne Saat, nachgebauter Browser). Erst nachweisen, dann das Spiel ändern. Umgekehrt muss eine neue Prüfung an einem eingebauten Fehler zeigen, dass sie anschlägt.
- **Hohe Bildraten:** Bei 144 bis 240 Bildern je Sekunde sind die Schritte so klein, dass Vergleiche mit festen Grenzen kippen (Figur flackert zwischen Boden und Luft). Neue Bewegung bei 30, 60 und 240 prüfen, siehe `tests/mcregeln.test.js`.
- **Klang am Regler vorbei:** Auch der Nachhall muss hinter dem Lautstärkeregler abzweigen. `tests/klang.test.js` verfolgt dafür jeden Klang bis zum Ausgang.
- **Startmenü abgeschnitten:** Passt es nicht ins Spielfeld, wächst `#stage` im Menü mit. Neue Zeilen im Startmenü trotzdem bei 1366 × 650 und auf dem Handy ansehen.
- **Zittern in Minecraft:** Kommt von halben Bildpunkten. Die Zeichenfläche wird genau so groß gezeigt, wie sie gemalt ist, die Kamera im Menü rückt je Bild gleich viele ganze Bildpunkte, Wolken und Berge (`MCB.ferne()`) liegen auf einem groben Raster und hängen kaum an der Höhe der Kamera.
- **CSS-Klassen** gelten für die ganze Seite. Gleiche Namen in zwei Bereichen haben schon das Layout zerschossen.

## Bekannte Fehler, noch nicht behoben

- Letzte Insel 3D: Nahe an Bäumen oder Wänden verdeckt die Kamera die Figur. Dafür ist ein eigener Auftrag geplant.

## Veröffentlichen

- Die echte Seite ist <https://justusswf-glitch.github.io/Meine-Seite/> und kommt aus dem Repository von `justusswf-glitch`. `Master3307/Meine-Seite` ist ein Fork ohne eigene Pages: Ein Push dorthin ändert die echte Seite nicht.
- Der Fork hinkt oft hinterher. Vor der Arbeit mit dem Original vergleichen, `main` bewegt sich dort schnell.
- Vor jedem Push prüfen, dass keine Passwörter, Schlüssel, Spielerdaten oder privaten Pfade in den Commits stehen. `FORTNITE_API_KEY` und der Tunnel-Schlüssel gehören nie ins Repository.
- Justus' Commits sollen die anonyme GitHub-Adresse tragen, nicht die private E-Mail. Vor dem Push prüfen.
- `stats.json` schreibt die GitHub-Action jeden Tag selbst, darum vor dem Push den neuesten Stand holen. Von Hand höchstens `name` und `season` ändern: Die Schnittstelle nennt keinen Season-Namen, bei einer neuen Season steht dort sonst „Aktuelle Season“. Die Werte kommen von fortnite-api.com, weil fortnite.gg automatische Abrufe sperrt. Das nicht umgehen.
- Nach Änderungen an den Server-Dateien muss auf Justus' Mac `server/einrichten.sh` laufen, direkt nach dem Push, damit Seite und Server zusammenpassen. Vorher Welten und Konten sichern und nachsehen, ob jemand spielt: Der Neustart bricht laufende Runden ab. Von einem anderen Rechner aus geht das nicht, dann darauf hinweisen.
- Danach prüfen: Action grün, Live-Dateien gleich wie im Repository, alle drei Spiele starten allein und online, „Letzte Insel“ in 2D und 3D. Geht etwas schief, Seite und Server gemeinsam zurücksetzen.
