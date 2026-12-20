# Spielserver

Der Online-Modus von „Letzte Insel“ (Fortnite) und „Tiefbau“ (Minecraft) läuft über ein kleines Programm auf einem Mac. Die Seite selbst liegt weiter auf GitHub Pages. Ist der Mac aus, sagt die Seite das an, und alleine spielen geht ganz normal weiter.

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

**Wichtig:** Server und Seite rechnen mit denselben Regeln. Nach jeder Änderung an `core.js`, `fn.js`, `mc.js` oder in diesem Ordner einmal `./einrichten.sh` ausführen.

## Dateien

| Datei | Aufgabe |
|---|---|
| `server.swift` | Das Programm: nimmt Verbindungen an, setzt die Grenzen, speichert die Welten |
| `raeume.js` | Regeln der Online-Räume: Warteraum, Fortnite-Runden, Minecraft-Welten |
| `umgebung.js` | Ersetzt im Server, was die Spiele sonst vom Browser bekommen |
| `server.sb`, `tunnel.sb` | Abschottung der beiden Programme durch macOS |
| `einrichten.sh` | Baut, installiert, startet und entfernt alles |

Installiert wird nach `~/Library/Application Support/WasJustusZockt` (die Welten liegen in `daten`), die Protokolle liegen in `~/Library/Logs/WasJustusZockt`.

## Sicherheit

- Der Server hört nur auf `127.0.0.1`. Von außen geht es allein durch den Tunnel, im Router ist nichts offen.
- Er nimmt nur Verbindungen von der echten Seite an, höchstens 80 insgesamt und 12 je Internetanschluss. Zu große, zu viele oder unsinnige Nachrichten beenden die Verbindung.
- Treffer, Beute und Sturm entscheidet der Server, nicht der Browser.
- macOS schottet beide Programme ab: Der Server sieht nur seinen eigenen Ordner und kommt nicht ins Internet. Der Tunnel erreicht auf dem Mac nur den Spielserver.
- Der Tunnel-Schlüssel gehört **nie** in dieses Repository. Er liegt nur auf dem Mac in einer Datei, die sonst kein Benutzer lesen darf.
