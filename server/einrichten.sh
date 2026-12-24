#!/bin/zsh
# Spielserver und Cloudflare-Tunnel auf diesem Mac. Einmal eingerichtet, startet beides bei jeder Anmeldung von selbst.
#
#   ./einrichten.sh              einrichten oder auf den neuesten Stand bringen
#   ./einrichten.sh zustand      zeigt, ob alles läuft
#   ./einrichten.sh aus          anhalten, bleibt aus bis: ./einrichten.sh an
#   ./einrichten.sh schluessel   neuen Tunnel-Schlüssel eingeben
#   ./einrichten.sh neuewelt     Minecraft-Welten neu anfangen (die alten kommen in einen Sicherungsordner)
#   ./einrichten.sh weg          alles entfernen, nur die Welten bleiben liegen

set -eu
umask 077
QUELLE=${0:A:h}
ORDNER="$HOME/Library/Application Support/WasJustusZockt"
LOGS="$HOME/Library/Logs/WasJustusZockt"
AGENTEN="$HOME/Library/LaunchAgents"
SERVER=de.wasjustuszockt.server
TUNNEL=de.wasjustuszockt.tunnel
WER="gui/$(id -u)"
ADRESSE=https://justus-api.master3307.org
PORT=8787          # so steht es auch bei Cloudflare: justus-api zeigt auf http://localhost:8787
ANZEIGE=20299      # hier sagt der Tunnel diesem Mac, ob er verbunden ist

sag() { print -r -- "$1" }
stopp() { print -r -- "$1" >&2; exit 1 }

server_bauen() {
  xcrun --find swiftc >/dev/null 2>&1 || stopp "Es fehlen Apples Entwicklerwerkzeuge. Installiere sie mit: xcode-select --install"
  mkdir -p "$ORDNER/bin" "$ORDNER/programm/gemeinsam" "$ORDNER/programm/spiele/fn/3d" "$ORDNER/daten" "$LOGS" "$AGENTEN"
  sag "Baue den Server …"
  xcrun swiftc -O -o "$ORDNER/bin/spielserver.neu" "$QUELLE/server.swift"
  mv -f "$ORDNER/bin/spielserver.neu" "$ORDNER/bin/spielserver"
  cp "$QUELLE/../mcwelt.js" "$QUELLE/../bf.js" "$QUELLE/../erfolge.js" "$QUELLE/umgebung.js" "$QUELLE/raeume.js" "$QUELLE/konten.js" "$ORDNER/programm/"
  cp "$QUELLE/../gemeinsam/kern.js" "$QUELLE/../gemeinsam/klang.js" "$QUELLE/../gemeinsam/buehne.js" "$ORDNER/programm/gemeinsam/"
  cp "$QUELLE/../spiele/fn/werte.js" "$QUELLE/../spiele/fn/gelaende.js" "$QUELLE/../spiele/fn/leute.js" "$QUELLE/../spiele/fn/bewegung.js" "$QUELLE/../spiele/fn/beute.js" "$QUELLE/../spiele/fn/schuss.js" "$QUELLE/../spiele/fn/ki.js" "$QUELLE/../spiele/fn/boss.js" "$QUELLE/../spiele/fn/insel.js" "$QUELLE/../spiele/fn/runde.js" "$ORDNER/programm/spiele/fn/"
  cp "$QUELLE/../spiele/fn/3d/hoehe.js" "$ORDNER/programm/spiele/fn/3d/"
  cp "$QUELLE/server.sb" "$QUELLE/tunnel.sb" "$ORDNER/"
}

# Nimmt nur das Programm an, das Cloudflare selbst unterschrieben hat
cloudflared_holen() {
  [[ -x "$ORDNER/tunnel/cloudflared" ]] && return
  local art=arm64; [[ $(uname -m) == x86_64 ]] && art=amd64
  local t; t=$(mktemp -d)
  sag "Lade cloudflared von Cloudflare …"
  curl -fsSL --proto '=https' -o "$t/cf.tgz" "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-darwin-$art.tgz"
  tar -xzf "$t/cf.tgz" -C "$t" cloudflared
  codesign --verify --strict -R '=anchor apple generic and certificate leaf[subject.OU] = "68WVV388M8"' "$t/cloudflared" || stopp "Die Unterschrift von cloudflared stimmt nicht. Abbruch."
  mkdir -p "$ORDNER/tunnel"
  mv "$t/cloudflared" "$ORDNER/tunnel/cloudflared"
  rm -r "$t"
}

schluessel_fragen() {
  local k
  read -rs "k?Tunnel-Schlüssel aus dem Cloudflare-Konto einfügen (man sieht nichts) und Enter: "; print
  k=${k##* }                                        # der ganze Befehl aus dem Konto geht auch
  print -rn -- "$k" | base64 -D 2>/dev/null | grep -q '"t"' || stopp "Das ist kein Tunnel-Schlüssel."
  print -rn -- "$k" > "$ORDNER/tunnel.schluessel"
  chmod 600 "$ORDNER/tunnel.schluessel"
}

# Startdatei schreiben: agent <Name> <Protokoll> <Befehl …>
agent() {
  local name=$1 log=$2 d="$AGENTEN/$1.plist"; shift 2
  plutil -create xml1 "$d"
  plutil -insert Label -string "$name" "$d"
  plutil -insert ProgramArguments -array "$d"
  for a in "$@"; do plutil -insert ProgramArguments -string "$a" -append "$d"; done
  plutil -insert RunAtLoad -bool true "$d"
  plutil -insert KeepAlive -bool true "$d"           # stürzt etwas ab, startet es neu
  plutil -insert ThrottleInterval -integer 15 "$d"
  plutil -insert ProcessType -string Interactive "$d"
  plutil -insert Umask -integer 63 "$d"
  plutil -insert StandardOutPath -string "$LOGS/$log" "$d"
  plutil -insert StandardErrorPath -string "$LOGS/$log" "$d"
  chmod 644 "$d"
}

agenten_schreiben() {
  agent $SERVER server.log /usr/bin/sandbox-exec -D "ORDNER=$ORDNER" -f "$ORDNER/server.sb" \
    "$ORDNER/bin/spielserver" --port $PORT --programm "$ORDNER/programm" --daten "$ORDNER/daten"
  agent $TUNNEL tunnel.log /usr/bin/sandbox-exec -D "ORDNER=$ORDNER" -f "$ORDNER/tunnel.sb" \
    "$ORDNER/tunnel/cloudflared" tunnel --loglevel warn --metrics 127.0.0.1:$ANZEIGE run --token-file "$ORDNER/tunnel.schluessel"
}

anhalten() {
  for n in "$@"; do
    launchctl bootout "$WER/$n" 2>/dev/null || true
    for i in {1..40}; do launchctl print "$WER/$n" >/dev/null 2>&1 || break; sleep .25; done
  done
}

starten() {
  for n in "$@"; do
    launchctl enable "$WER/$n"
    launchctl bootstrap "$WER" "$AGENTEN/$n.plist"
  done
}

zustand() {
  local s t a
  s=$(curl -s -m 3 "http://127.0.0.1:$PORT/status" || true)
  t=$(curl -s -m 3 "http://127.0.0.1:$ANZEIGE/ready" || true)
  a=$(curl -s -m 8 "$ADRESSE/status" || true)
  [[ $s == *'"v"'* ]] && sag "Spielserver: läuft   $s" || sag "Spielserver: läuft nicht (Protokoll: $LOGS/server.log)"
  [[ $t == *'"status":200'* ]] && sag "Tunnel:      verbunden" || sag "Tunnel:      nicht verbunden (Protokoll: $LOGS/tunnel.log)"
  [[ $a == *'"v"'* ]] && sag "Von außen:   erreichbar unter $ADRESSE" || sag "Von außen:   nicht erreichbar"
}

case ${1:-einrichten} in
  einrichten)
    server_bauen
    cloudflared_holen
    [[ -s "$ORDNER/tunnel.schluessel" ]] || schluessel_fragen
    anhalten $SERVER $TUNNEL
    agenten_schreiben
    starten $SERVER $TUNNEL
    sag "Starte …"; sleep 8
    zustand ;;
  zustand) zustand ;;
  aus)
    anhalten $SERVER $TUNNEL
    launchctl disable "$WER/$SERVER"; launchctl disable "$WER/$TUNNEL"
    sag "Server und Tunnel sind aus und bleiben es. Wieder an: ./einrichten.sh an" ;;
  an)
    anhalten $SERVER $TUNNEL
    starten $SERVER $TUNNEL
    sleep 8
    zustand ;;
  schluessel)
    schluessel_fragen
    anhalten $TUNNEL
    starten $TUNNEL
    sleep 8
    zustand ;;
  neuewelt)
    anhalten $SERVER
    ALT="$ORDNER/daten/alt-$(date +%Y-%m-%d-%H%M%S)"
    mkdir "$ALT"
    WELTEN=("$ORDNER"/daten/welt-*.json(N))
    if (( $#WELTEN )); then mv $WELTEN "$ALT/"; fi
    starten $SERVER
    sag "Beim nächsten Online-Spiel gibt es neue Welten. Die alten liegen in $ALT" ;;
  weg)
    read -r "ja?Server, Tunnel und Tunnel-Schlüssel von diesem Mac entfernen? Tippe ja: "
    [[ $ja == ja ]] || stopp "Nichts geändert."
    anhalten $SERVER $TUNNEL
    rm -f "$AGENTEN/$SERVER.plist" "$AGENTEN/$TUNNEL.plist" "$ORDNER/tunnel.schluessel" "$ORDNER/server.sb" "$ORDNER/tunnel.sb"
    rm -rf "$ORDNER/bin" "$ORDNER/programm" "$ORDNER/tunnel" "$LOGS"
    sag "Entfernt. Die Minecraft-Welten liegen noch in $ORDNER/daten" ;;
  *) stopp "Das kenne ich nicht. Es gibt: einrichten, zustand, aus, an, schluessel, neuewelt, weg" ;;
esac
