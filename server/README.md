# Spielserver

Der Online-Modus von „Stellung halten“ (Battlefront), „Letzte Insel“ (Fortnite) und „Meine Kraft“ (Minecraft), die Konten und die Bestenliste laufen über ein kleines Programm auf einem Mac. Die Seite selbst liegt weiter auf GitHub Pages. Ist der Mac aus, sagt die Seite das an, und alleine spielen geht ganz normal weiter.

```
Seite auf GitHub Pages  →  justus-api.master3307.org (Cloudflare-Tunnel)  →  Spielserver auf dem Mac, Port 8787
```

## Befehle

```
./einrichten.sh              einrichten oder auf den neuesten Stand bringen
./einrichten.sh zustand      zeigt, ob alles läuft
./einrichten.sh aus          anhalten, bleibt aus bis: ./einrichten.sh an
./einrichten.sh schluessel   neuen Tunnel-Schlüssel eingeben
./einrichten.sh neuewelt     Minecraft-Welten neu anfangen (die alten werden gesichert)
./einrichten.sh weg          alles entfernen, nur die Welten bleiben liegen
```

Einmal eingerichtet, startet alles bei jeder Anmeldung am Mac von selbst und nach einem Absturz neu. Schläft der Mac, ist der Server nicht erreichbar.

**Wichtig:** Server und Seite rechnen mit denselben Regeln. Nach jeder Änderung an `gemeinsam/`, `spiele/fn/`, `bf.js`, `mcwelt.js`, `erfolge.js` oder in diesem Ordner einmal `./einrichten.sh` ausführen. Ändert sich `FASSUNG` in `gemeinsam/kern.js`, müssen Seite und Server gleichzeitig neu sein, sonst meldet die Seite, dass beide nicht zusammenpassen.

Zum Ausprobieren ohne Mac gibt es `node tests/testserver.js`, siehe [README](../README.md#mit-online-modus).

## Dateien

| Datei | Aufgabe |
|---|---|
| `server.swift` | Das Programm: nimmt Verbindungen an, setzt die Grenzen, speichert die Welten |
| `raeume.js` | Regeln der Online-Räume: Warteraum, Teams, Fortnite-Runden (2D und 3D getrennt), Minecraft-Welten, Battlefront-Trupps |
| `../spiele/fn/` | Regeln für Fortnite, dieselben Dateien wie auf der Seite. Was in 3D anders ist (Höhe, Springen, Gleiter, Schüsse), steht in `3d/hoehe.js` |
| `../mcwelt.js` | Regeln und Landschaft für Minecraft, dieselbe Datei wie auf der Seite. Gespeichert werden je Welt nur die Saat und die geänderten Blöcke |
| `konten.js` | Konten, Anmeldung, Rundenprüfung, Erfolge und Bestenliste |
| `../erfolge.js` | Erfolge und Grenzen je Spiel, dieselbe Datei wie auf der Seite |
| `umgebung.js` | Ersetzt im Server, was die Spiele sonst vom Browser bekommen |
| `server.sb`, `tunnel.sb` | Abschottung der beiden Programme durch macOS |
| `einrichten.sh` | Baut, installiert, startet und entfernt alles |

Installiert wird nach `~/Library/Application Support/WasJustusZockt` (die Welten, `konten.json` und `laufzeit.json` liegen in `daten`, dazu je Wochentag eine Sicherung). Bevor ein neuer Server die Minecraft-Welten umbaut, legt er von jeder einmal eine Kopie daneben (zuletzt `welt-ueberleben-alt4.json` und `welt-kreativ-alt4.json` für die neue Landschaft). Klappt das nicht, startet er nicht. Zurück geht es, indem man den Server anhält und die Kopie über die Welt legt. Die Protokolle liegen in `~/Library/Logs/WasJustusZockt`.

## Konten und Bestenliste

- Ein Konto ist ein Name und ein Passwort. Keine E-Mail, keine IP-Adresse, kein Klarname.
- Gespeichert werden der Name, ein Hash des Passworts (PBKDF2-HMAC-SHA256, 600.000 Runden, eigenes Salz je Konto), die Spielwerte, die Erfolge und der Tag der Anmeldung. Auch wer die Datei liest, bekommt die Passwörter nicht heraus.
- Nach dem Anmelden bekommt der Browser einen zufälligen Schlüssel. Der Server kennt davon nur den SHA-256-Wert. Ein Schlüssel gilt 30 Tage nach dem letzten Besuch, höchstens 5 Geräte gleichzeitig. Wer das Passwort ändert, ist überall sonst abgemeldet.
- Gegen Durchprobieren: Nach 5 falschen Passwörtern ist das Konto eine Minute gesperrt, danach immer länger, bis 15 Minuten. Je Anschluss gibt es nur wenige Anmeldeversuche und höchstens 3 neue Konten pro Stunde. Unbekannte Namen brauchen genauso lange wie falsche Passwörter.
- Passwörter rechnet der Server auf einer eigenen Reihe, höchstens 2 zugleich. Kommen sehr viele auf einmal, bekommt der Rest „später nochmal“, das Spiel läuft weiter.
- Runden allein im Browser kann der Server nicht nachrechnen. Er prüft, ob sie in der echten Zeit seit dem Rundenstart überhaupt möglich sind, und verwirft alles andere. Online-Runden zählt der Server selbst.
- Der Tages-Einsatz in Battlefront hat eigene Rundenscheine, die nur für den Tag gelten, an dem sie ausgestellt wurden (deutsche Zeit, eine halbe Stunde Nachspielzeit nach 0 Uhr). Was an einem Tag höchstens geht, rechnet der Server aus denselben Wellen nach.
- Tages-Serie: Sie wächst, wer jeden Tag mindestens bis Welle 2 kommt. Ein verpasster Tag beendet sie. Ausnahme sind Ruhetage, an denen der Server weniger als 6 Stunden lief, weil dann niemand eine Runde eintragen konnte. Dafür merkt sich der Server in `laufzeit.json` nur, wie lange er an jedem Tag lief.
- Die Bestenliste wird alle 5 Minuten neu berechnet und zeigt je Wert die besten 50. Nach einer Tagesrunde kommt die Tagesliste schon nach 30 Sekunden. Wer möchte, blendet sich im Profil aus. Ein gelöschtes Konto ist sofort überall weg.
- Freunde: Je Konto stehen in der Datei die Kontonummern der Freunde, der offenen Anfragen und der gesperrten Konten (höchstens 50 Freunde, 30 Anfragen je Richtung, 100 Sperren). Ob jemand online ist, steht nur im Arbeitsspeicher und nur Freunde sehen es. Man kann es abschalten.
- Eine Anfrage muss angenommen werden, je Konto gehen höchstens 20 in der Stunde hinaus. Ablehnen und Sperren erfährt die andere Seite nicht. Den Code eines Trupps bekommt ein Freund nur, wenn der Trupp offen ist oder sein Freund ihn leitet. Ein gelöschtes Konto verschwindet aus allen Freundes- und Sperrlisten.
- Protokolliert werden nie Passwörter, Schlüssel oder Inhalte von Anfragen.

## Sicherheit

- Der Server hört nur auf `127.0.0.1`. Von außen geht es allein durch den Tunnel, im Router ist nichts offen.
- Er nimmt nur Verbindungen und Kontoanfragen von der echten Seite an, höchstens 80 insgesamt und 12 je Internetanschluss. Zu große, zu viele oder unsinnige Nachrichten beenden die Verbindung. Kontoanfragen dürfen höchstens 4 KB groß sein.
- Treffer, Beute und Sturm entscheidet der Server, nicht der Browser. In 3D prüft er auch Höhe und Weg: Niemand steckt im Boden, geht durch Wände, schwebt zu Fuß, springt höher als erlaubt oder steigt am Gleiter. Im Battlefront-Koop rechnet er die ganze Schlacht; die Browser zeigen nur an und sagen ihre Schüsse voraus.
- Eigene Minecraft-Skins gehen nur als kleines PNG mit 64 × 64 oder 128 × 128 Pixeln durch, höchstens 4 schnell hintereinander und danach einer alle 10 Sekunden. Der Server behält sie nur im Arbeitsspeicher, solange jemand in der Welt ist, und zeigt sie nur den anderen dort.
- Einem Battlefront-Trupp tritt nur bei, wer den vierstelligen Code kennt, außer der Gründer zeigt den Trupp in der Halle. Falsche Codes bremsen das Raten stark, und die Halle zeigt keine Namen.
- macOS schottet beide Programme ab: Der Server sieht nur seinen eigenen Ordner und kommt nicht ins Internet. Der Tunnel erreicht auf dem Mac nur den Spielserver.
- Der Tunnel-Schlüssel gehört **nie** in dieses Repository. Er liegt nur auf dem Mac in einer Datei, die sonst kein Benutzer lesen darf.
