'use strict';
/* Deutsch oder Englisch. Alle Texte stehen in den anderen Dateien auf Deutsch. Ist Englisch gewählt, tauscht diese
   Datei sie
   beim Anzeigen aus: im Dokument über einen MutationObserver, auf der Zeichenfläche über fillText. Auf Deutsch läuft
   nichts davon.
   {n} steht für eine Zahl, {} für beliebigen Text, der selbst wieder übersetzt wird. Wo die Reihenfolge wechselt: {1},
   {2}.
   Eigennamen wie EMP, Railgun, Gatling, Minecraft, RxttenKoenig oder die Namen der Computergegner bleiben, wie sie sind.
   Neuer deutscher Text ohne Eintrag bleibt deutsch. Er gehört hier in die Liste. */
const SPRACHE = (() => {
  const EN = {
    /* ---------- Seite ---------- */
    'Spiel wählen': 'Choose a game',
    'Mini-Spiel': 'Mini game',
    'Spielfeld': 'Game area',
    'Pause': 'Pause',
    'Ton': 'Sound',
    'Vollbild': 'Full screen',
    'Sprache': 'Language',
    'Meine Fortnite-Statistik': 'My Fortnite stats',
    'Blockige Spielfigur': 'Blocky character',
    'Sortieren nach': 'Sort by',
    'Dein Konto': 'Your account',
    'Was läuft gerade?': 'What is running right now?',
    'Wo spiele ich?': 'Where am I playing?',
    'Große Online-Schlachten im Star-Wars-Universum. Zwei Teams kämpfen um ein Ziel: zu Fuß, in Fahrzeugen oder im Raumschiff. Wer getroffen wird, steigt kurz darauf wieder ein.':
      'Huge online battles in the Star Wars universe. Two teams fight over an objective: on foot, in vehicles or in starships. If you get hit, you are back in the fight a moment later.',
    'Eine große Schlacht dauert': 'A big battle takes',
    'etwa 20 Minuten': 'about 20 minutes',
    'Gleichzeitig auf der Karte': 'On the map at once',
    'bis zu 40 Spieler': 'up to 40 players',
    'Mal kurz pausieren?': 'Quick pause?',
    'Geht online nicht': 'Not possible online',
    'Bis zu 100 Leute landen auf einer Insel und sammeln Ausrüstung. Ein Sturm treibt alle immer enger zusammen, und wer zuletzt übrig ist, gewinnt.':
      'Up to 100 people land on an island and gather gear. A storm pushes everyone closer and closer together, and the last one standing wins.',
    'Eine volle Runde dauert': 'A full match takes',
    'Gleichzeitig auf der Insel': 'On the island at once',
    'bis zu 100 Spieler': 'up to 100 players',
    'Geht nicht': 'Not possible',
    'Eine Welt aus Blöcken, in der man abbaut, baut und überlebt. Was man daraus macht, entscheidet jeder selbst. Ich habe dafür einen eigenen Server.':
      'A world made of blocks where you mine, build and survive. What you make of it is up to you. I run my own server for it.',
    'Eine Runde dauert': 'A round takes',
    'so lange man will': 'as long as you like',
    'Gleichzeitig in der Welt': 'In the world at once',
    'einer oder viele': 'one or many',
    'Allein ja, auf dem Server nein': 'Alone yes, on the server no',
    'Dein Einsatzbericht': 'Your mission report',
    'Alle deine Runden „Stellung halten“ zusammen. Die Werte bleiben in deinem Browser.':
      'All your “Hold the Line” rounds added up. The numbers stay in your browser.',
    'Beste Punktzahl': 'Best score',
    'Weiteste Welle': 'Furthest wave',
    'Abschüsse': 'Kills',
    'Trefferquote': 'Accuracy',
    'Tages-Serie': 'Daily streak',
    'Bestes heute': 'Best today',
    '{n} Tage': '{} days',
    '1 Tag': '1 day',
    'Siege in 105 Matches': 'wins in 105 matches',
    '{n} in {n} Matches': '{} in {} matches',
    'Siege in {n} Matches': 'wins in {} matches',
    'Sieg in {n} Matches': 'win in {} matches',
    '{n} % Siegquote': '{}% win rate',
    'Kills pro Match': 'Kills per match',
    'Spielzeit': 'Play time',
    '{n} Std.': '{} h',
    '{n} Min.': '{} min',
    'Ø Matchdauer': 'Avg. match length',
    'Aktuelle Season': 'Current season',
    'Live auf fortnite.gg': 'Live on fortnite.gg',
    'Stand: {n}. {m} {n}, Quelle: {}': 'As of {2} {1}, {3}, source: {4}',
    '{n}. {m} {n}': '{2} {1}, {3}',
    'So heiße ich in Minecraft. Meinen Skin siehst du bei NameMC.':
      'That is my name in Minecraft. You can see my skin on NameMC.',
    'NameMC-Profil öffnen': 'Open NameMC profile',
    'Skin fürs Mini-Spiel laden': 'Load a skin for the mini game',
    'Jede Skin-Datei von NameMC passt, auch mit schmalen Armen. Online sehen ihn die anderen in deiner Welt.':
      'Any skin file from NameMC works, slim arms included. Online, the others in your world see it.',
    'Bestenliste': 'Leaderboard',
    'Erfolge': 'Achievements',
    'Essen ist fertig! Wann bin ich da?': 'Dinner is ready! When will I be there?',
    'Allein': 'Alone',
    'Auf dem Server': 'On the server',
    'Nachricht an Justus kopieren': 'Copy message to Justus',
    'Kopiert': 'Copied',
    'Welches Spiel passt zu dir?': 'Which game suits you?',
    'Vier Fragen, ein Spiel': 'Four questions, one game',
    'Beantworte alle vier, dann steht hier dein Ergebnis.': 'Answer all four and your result shows up here.',
    'Mini-Spiel starten': 'Start mini game',
    'Nochmal von vorn': 'Start over',
    'Private Fanseite von Justus, ohne Verbindung zu den Herstellern der Spiele. Rundenzeiten sind grobe Richtwerte.':
      'A private fan site by Justus, not affiliated with the makers of the games. Round times are rough guides.',
    'Das Spiel startet nicht': 'The game won’t start',
    'Meist ist der Browser zu alt. Aktualisiere ihn oder nimm einen aktuellen Chrome, Edge, Firefox oder Safari.':
      'Usually the browser is too old. Update it or use a current Chrome, Edge, Firefox or Safari.',
    'Auf iPhone und iPad hilft das Softwareupdate in den Einstellungen.':
      'On iPhone and iPad, the software update in Settings helps.',
    'Ist dein Browser aktuell, lade die Seite neu.': 'If your browser is up to date, reload the page.',
    /* ---------- Freunde ---------- */
    'Musik': 'Music',
    'Lautstärke': 'Volume',
    'Einstellungen': 'Settings',
    '{n} Blöcke': '{} blocks',
    'Je kleiner das FOV, desto näher bist du an deiner Figur.': 'The lower the FOV, the closer you are to your character.',
    'Spiel': 'Game',
    'Bild': 'Video',
    'Klang': 'Sound',
    'Steuerung': 'Controls',
    'An': 'On',
    'Aus': 'Off',
    'Automatisch springen': 'Auto-jump',
    'Stufen von einem Block nimmst du ohne Sprungtaste.': 'You climb one-block steps without pressing jump.',
    'Automatisch rennen': 'Auto-sprint',
    'Wer eine Weile geradeaus läuft, wird schneller.': 'Walk straight for a moment and you speed up.',
    'Neues in die Leiste legen': 'Put new items in the hotbar',
    'Was du aufhebst, kommt auf den nächsten freien Platz.': 'Whatever you pick up goes to the next free slot.',
    'Helligkeit': 'Brightness',
    'Weiche Kamera': 'Smooth camera',
    'Die Kamera gleitet hinterher. Aus: Sie bleibt fest an deiner Figur.':
      'The camera glides after you. Off: it stays locked to your character.',
    'Teilchen': 'Particles',
    'Splitter beim Abbauen, Funken und Spritzer.': 'Chips when mining, sparks and splashes.',
    'Ziel anzeigen': 'Show goal',
    'Links oben steht, was als Nächstes kommt.': 'The top left tells you what to do next.',
    'Koordinaten anzeigen': 'Show coordinates',
    'Rechts oben stehen Landschaft, X, Y und Tiefe.': 'The top right shows biome, X, Y and depth.',
    'Mausrad umkehren': 'Invert mouse wheel',
    'Dreht die Richtung, in der du durch die Leiste blätterst.': 'Flips the direction you scroll through the hotbar.',
    'springen, klettern, auftauchen': 'jump, climb, swim up',
    'durch Laub fallen, abtauchen': 'drop through leaves, dive',
    'rennen': 'sprint',
    'Linke Maustaste': 'Left mouse button',
    'abbauen und kämpfen': 'mine and fight',
    'Rechte Maustaste': 'Right mouse button',
    'setzen, essen und benutzen': 'place, eat and use',
    'Block vor dir setzen': 'place a block in front of you',
    'Block vor dir abbauen': 'mine the block in front of you',
    'benutzen, was vor dir steht': 'use what is in front of you',
    '1 bis 9': '1 to 9',
    'Platz in der Leiste': 'hotbar slot',
    'Deine Spielfigur': 'Your character',
    'Justus im Winter': 'Winter Justus',
    'Eigener': 'Your own',
    'Skins laden': 'Upload skins',
    'Skin entfernen': 'Remove skin',
    '{n} Skins geladen.': '{} skins loaded.',
    '{n} Skins geladen, {n} Dateien waren keine.': '{} skins loaded, {} files were not skins.',
    'Kein Platz mehr für diesen Skin. Entfern erst einen anderen.':
      'No room left for this skin. Remove another one first.',
    'Schmale Arme': 'Slim arms',
    'Beim Laden erkannt und im Skin gespeichert.': 'Detected on upload and saved with the skin.',
    'Online sehen auch die anderen in der Welt deinen Skin.': 'Online, everyone else in the world sees your skin too.',
    'Dein Skin ist zu groß, um ihn online zu zeigen.': 'Your skin is too large to show online.',
    'Speichern ging nicht: Der Speicher deines Browsers ist voll.': 'Could not save: your browser’s storage is full.',
    'Skin geladen, mit schmalen Armen.': 'Skin loaded, with slim arms.',
    'Skin geladen.': 'Skin loaded.',
    'Gesamt': 'Overall',
    'Umgebung': 'Ambience',
    'Blöcke': 'Blocks',
    'Tiere': 'Animals',
    'Monster': 'Monsters',
    'Spieler': 'Player',
    'Menü und Ziele': 'Menu and goals',
    'Wen zeigen': 'Who to show',
    'Alle': 'All',
    'Freunde': 'Friends',
    '{} möchte mit dir befreundet sein': '{} wants to be your friend',
    '{} ist jetzt dein Freund': '{} is now your friend',
    'Der Server kennt die Freundesliste noch nicht. Er braucht erst ein Update.':
      'The server does not know the friends list yet. It needs an update first.',
    'Hier hat von euch noch niemand etwas geschafft.': 'None of you has achieved anything here yet.',
    'Du und deine Freunde. Wer in der Bestenliste ausgeblendet ist, fehlt auch hier.':
      'You and your friends. Anyone hidden from the leaderboard is missing here too.',
    'Mit Konto kannst du hier Freunde hinzufügen, sehen, wer online ist, und in ihren Trupp springen.':
      'With an account you can add friends here, see who is online and jump into their squad.',
    'Annehmen': 'Accept',
    'Ablehnen': 'Decline',
    'Sperren': 'Block',
    'Anfragen an dich': 'Requests for you',
    'Deine Freunde': 'Your friends',
    'Mehr zu {}': 'More about {}',
    'Mehr': 'More',
    'Freund entfernen': 'Remove friend',
    'spielt {}': 'playing {}',
    'Noch keine Freunde. Schick jemandem eine Anfrage: Du brauchst nur den Namen des Kontos.':
      'No friends yet. Send someone a request: all you need is their account name.',
    'Zurückziehen': 'Withdraw',
    'Gesendete Anfragen ({n})': 'Sent requests ({})',
    'Sperre aufheben': 'Unblock',
    'Gesperrt ({n})': 'Blocked ({})',
    'Name des Kontos': 'Account name',
    'Anfrage senden': 'Send request',
    'Anfrage an {} gesendet.': 'Request sent to {}.',
    'Freunden zeigen, dass ich online bin': 'Show friends that I am online',
    'Freunde sehen, ob du online bist und was du spielst. Leitest du in Battlefront einen Trupp, können sie beitreten.':
      'Friends see whether you are online and what you are playing. If you lead a squad in Battlefront, they can join it.',
    'Annehmen: {}': 'Accept: {}',
    'Ablehnen: {}': 'Decline: {}',
    'Sperren: {}': 'Block: {}',
    'Freund entfernen: {}': 'Remove friend: {}',
    'Beitreten: {}': 'Join: {}',
    'Zurückziehen: {}': 'Withdraw: {}',
    'Sperre aufheben: {}': 'Unblock: {}',
    'Diesen Namen gibt es nicht': 'That name does not exist',
    'Das bist du selbst': 'That is you',
    'Das waren viele Anfragen. Warte ein paar Minuten.': 'That was a lot of requests. Wait a few minutes.',
    'Ihr seid schon befreundet': 'You are already friends',
    'Diesen Namen hast du gesperrt. Heb die Sperre zuerst auf.': 'You have blocked this name. Unblock it first.',
    'Deine Freundesliste ist voll': 'Your friends list is full',
    'Die andere Freundesliste ist voll': 'The other friends list is full',
    'Du hast schon 30 offene Anfragen. Zieh zuerst eine zurück.':
      'You already have 30 open requests. Withdraw one first.',
    'Dieses Konto hat gerade zu viele offene Anfragen': 'This account has too many open requests right now',
    'Deine Sperrliste ist voll': 'Your block list is full',
    /* ---------- Essensrechner und Quiz ---------- */
    'Spielfeld „Stellung halten“': 'Game area “Hold the Line”',
    'Spielfeld „Letzte Insel“': 'Game area “Last Island”',
    'Spielfeld „Meine Kraft“': 'Game area “Minecraft”',
    '{n} Minuten': '{} minutes',
    '1 Minute': '1 minute',
    'Ich bin {n} Blöcke von meiner Basis entfernt': 'I am {} blocks away from my base',
    'Die Runde läuft seit {}': 'The round has been running for {}',
    'direkt zu Hause': 'right at home',
    'gerade gestartet': 'just started',
    'weit draußen': 'far out',
    'gleich vorbei': 'almost over',
    'Allein kann ich das Spiel jederzeit anhalten. Keine Ausreden.': 'On my own I can pause any time. No excuses.',
    'Ein Server läuft weiter, also muss ich erst in Sicherheit: {n} Blöcke im Sprint sind rund {n} Sekunden.':
      'A server keeps running, so I need to get to safety first: {} blocks at a sprint take about {} seconds.',
    'Ich stehe schon in Sicherheit und kann mich einfach ausloggen.': 'I am already safe and can simply log out.',
    'So lange dauert die Runde noch, wenn ich bis zum Schluss durchhalte.':
      'That is how long the round still takes if I make it to the end.',
    'Dein Spiel: {}': 'Your game: {}',
    '{} oder {}': '{} or {}',
    'Im Schnitt bin ich nach {n} Minuten raus.': 'On average I am out after {} minutes.',
    'So lange dauert die Schlacht noch. Früher raus geht, aber dann fehlt meinem Team einer.':
      'That is how long the battle still takes. I could leave early, but my team would be one short.',
    'Ich bin da in etwa': 'I will be there in about',
    'Ich komme': 'I’m coming',
    'Sofort': 'Right away',
    'Nudeln mit 10 Minuten Kochzeit: in {} ins Wasser.': 'Pasta with a 10 minute cooking time: into the water in {}.',
    'Nudeln mit 10 Minuten Kochzeit: jetzt ins Wasser.': 'Pasta with a 10 minute cooking time: into the water now.',
    'Nudeln mit 10 Minuten Kochzeit: jetzt ins Wasser, dann kann ich noch den Tisch decken.':
      'Pasta with a 10 minute cooking time: into the water now, then I can still set the table.',
    'Nudeln mit 10 Minuten Kochzeit: jetzt ins Wasser, dann kann ich noch kurz den Tisch decken.':
      'Pasta with a 10 minute cooking time: into the water now, then I can quickly set the table.',
    'Essen ist in {} fertig. Spiel die Runde zu Ende, aber fang keine neue an!':
      'Dinner is ready in {}. Finish your round, but don’t start a new one!',
    'Essen ist in 10 Minuten fertig. Komm bitte in {} und deck den Tisch!':
      'Dinner is ready in 10 minutes. Please come in {} and set the table!',
    'Essen ist in 10 Minuten fertig. Komm bitte jetzt und deck den Tisch!':
      'Dinner is ready in 10 minutes. Please come now and set the table!',
    'Wie viel Zeit hast du?': 'How much time do you have?',
    'Den ganzen Abend': 'All evening',
    'Eine Runde, dann ist Schluss': 'One round, then I’m done',
    'Genug für zwei, drei Schlachten': 'Enough for two or three battles',
    'Was macht dir am meisten Spaß?': 'What do you enjoy most?',
    'Mitten im Getümmel sein': 'Being right in the thick of it',
    'In Ruhe etwas bauen': 'Building something in peace',
    'Bis zum Schluss übrig bleiben': 'Being the last one standing',
    'Mit wem spielst du am liebsten?': 'Who do you like to play with?',
    'Im kleinen Trupp mit Freunden': 'In a small squad with friends',
    'In einem richtig großen Team': 'In a really big team',
    'Allein oder gemütlich zu zweit': 'Alone or cozy as a pair',
    'Du wirst erwischt. Was jetzt?': 'You got taken out. What now?',
    'Sofort wieder rein': 'Straight back in',
    'Egal, nächste Runde': 'Whatever, next round',
    'Zurücklaufen und Sachen holen': 'Run back and grab my stuff',
    'Du willst Action ohne lange Vorbereitung, und ein großes Team um dich herum stört dich nicht.':
      'You want action without much preparation, and a big team around you is fine by you.',
    'Du magst kurze Runden, einen kleinen Trupp und Spannung bis zur letzten Minute.':
      'You like short rounds, a small squad and suspense until the last minute.',
    'Du brauchst keinen Gegner und keinen Countdown. Gib dir ein paar Blöcke, und du bist beschäftigt.':
      'You need no opponent and no countdown. Hand you a few blocks and you are busy.',
    'Noch eine Frage': 'One question left',
    'Noch {n} Fragen': '{} questions left',
    'Unentschieden. Probier beide Mini-Spiele aus und entscheide danach.':
      'It’s a tie. Try both mini games, then decide.',
    /* ---------- Menüs, Online ---------- */
    'Online läuft das Spiel weiter, auch wenn du hier bist.': 'Online, the game keeps running even while you are here.',
    'Weiterspielen': 'Resume',
    'Zum Menü': 'Main menu',
    'Der Server ist an, kennt dieses Spiel aber noch nicht. Er braucht erst ein Update.':
      'The server is on but does not know this game yet. It needs an update first.',
    'Server ist an, einer spielt gerade': 'Server is on, one player online',
    'Server ist an, {n} spielen gerade': 'Server is on, {} players online',
    'Server ist an, noch ist keiner da': 'Server is on, nobody is here yet',
    'Server ist an': 'Server is on',
    'einer spielt gerade': 'one player online',
    '{n} spielen gerade': '{} players online',
    'noch ist keiner da': 'nobody is here yet',
    'Server ist aus. Er läuft nur, wenn der PC von Justus an ist.':
      'Server is off. It only runs while Justus’ PC is on.',
    'Server wird gesucht …': 'Looking for the server …',
    'Online spielen': 'Play online',
    'Du spielst als': 'You are playing as',
    'Dein Spitzname': 'Your nickname',
    'Alle sehen ihn. Nimm nicht deinen echten Namen. Mit Konto zählen deine Runden auch für die Bestenliste.':
      'Everyone can see it. Don’t use your real name. With an account, your rounds also count for the leaderboard.',
    'Überleben': 'Survival',
    'Kreativ': 'Creative',
    'Verbinden': 'Connect',
    'Zurück': 'Back',
    'Abbrechen': 'Cancel',
    'Seite und Server passen gerade nicht zusammen. Lade die Seite neu.':
      'Page and server don’t match right now. Reload the page.',
    'Du warst lange weg und wurdest abgemeldet.': 'You were away for a while and got disconnected.',
    'Gerade ist alles voll. Versuch es gleich noch einmal.': 'Everything is full right now. Try again in a moment.',
    'Der Server kennt dieses Spiel noch nicht. Er braucht erst ein Update.':
      'The server does not know this game yet. It needs an update first.',
    'Die Koop-Runde ist schon vorbei.': 'The co-op round is already over.',
    'Das waren zu viele Nachrichten auf einmal. Verbinde dich neu.':
      'That was too many messages at once. Please reconnect.',
    'Keine Verbindung zum Server. Vielleicht ist der PC von Justus gerade aus.':
      'Can’t reach the server. Justus’ PC may be off right now.',
    'Verbinde …': 'Connecting …',
    '(du)': '(you)',
    'Ja': 'Yes',
    'Nein': 'No',
    'Mit Computern auffüllen': 'Fill with bots',
    'Beitreten': 'Join',
    'Einer ist noch in einer Runde.': 'One player is still in a round.',
    '{n} sind noch in einer Runde.': '{} players are still in a round.',
    'Locker': 'Easy',
    'Normal': 'Normal',
    'Knallhart': 'Hardcore',
    'Moment noch': 'Not yet',
    'Bereit': 'Ready',
    'Computer füllen auf {n} Spieler auf. Schwierigkeit: {}.': 'Bots fill the match up to {} players. Difficulty: {}.',
    'Computer füllen auf {n} Spieler auf, Gegnerteams sind immer voll. Schwierigkeit: {}.':
      'Bots fill the match up to {} players, enemy teams are always full. Difficulty: {}.',
    'Drück auf Bereit, dann geht es los.': 'Press Ready to get going.',
    'Start in {n} s': 'Starting in {} s',
    'Deine Runden zählen für dein Konto und die Bestenliste.':
      'Your rounds count for your account and the leaderboard.',
    'Warteraum': 'Waiting room',
    'Warteraum {}': 'Waiting room {}',
    /* ---------- Konto, Bestenliste ---------- */
    'Unerwartete Antwort vom Server': 'Unexpected answer from the server',
    'Der Server ist gerade nicht erreichbar. Er läuft nur, wenn Justus’ PC an ist.':
      'The server can’t be reached right now. It only runs while Justus’ PC is on.',
    'Deine Anmeldung ist abgelaufen. Melde dich neu an.': 'Your session has expired. Please sign in again.',
    'Bitte gib Name und Passwort ein.': 'Please enter a name and password.',
    'Bitte gib Name und Passwort ein': 'Please enter a name and password',
    'Konto wird erstellt …': 'Creating account …',
    'Anmelden …': 'Signing in …',
    'Das ging nicht.': 'That didn’t work.',
    'Der Server war beim Start der Runde nicht da. Sie zählt nur hier im Browser.':
      'The server was not there when the round started. It only counts here in your browser.',
    'Diese Runde zählt nicht.': 'This round does not count.',
    'Erfolg geschafft': 'Achievement unlocked',
    'In dieser Liste steht noch niemand. Vielleicht bist du der Erste.':
      'Nobody is on this list yet. You could be the first.',
    'Hier steht noch niemand. Erstell ein Konto und spiel eine Runde.':
      'Nobody is here yet. Create an account and play a round.',
    'Der Server ist gerade aus. Sobald Justus’ PC läuft, steht hier die Bestenliste.':
      'The server is off right now. The leaderboard shows up here as soon as Justus’ PC is running.',
    'Die Bestenliste lädt …': 'Loading the leaderboard …',
    'Stand {n} Uhr.': 'As of {}.',
    'Server gerade aus, letzter Stand {n} Uhr.': 'Server is off, last update {}.',
    'Tages-Einsatz von heute.': 'Today’s Daily Mission.',
    'Tages-Einsatz vom {}. {} in der Liste. Sie wird alle 5 Minuten neu berechnet und zeigt die besten 50.':
      'Daily Mission of {}. {} on the list. It updates every 5 minutes and shows the top 50.',
    'Tages-Einsatz von heute. {} in der Liste. Sie wird alle 5 Minuten neu berechnet und zeigt die besten 50.':
      'Today’s Daily Mission. {} on the list. It updates every 5 minutes and shows the top 50.',
    '{} in der Liste. Sie wird alle 5 Minuten neu berechnet und zeigt die besten 50.':
      '{} on the list. It updates every 5 minutes and shows the top 50.',
    'EMP von {}': 'EMP by {}',
    'von {}': 'by {}',
    'Noch niemand': 'Nobody yet',
    '1 Konto': '1 account',
    '{n} Konten': '{} accounts',
    'Konto erstellen': 'Create account',
    'Anmelden': 'Sign in',
    'Der Name hat 3 bis 16 Zeichen und ist für alle sichtbar. Nimm nicht deinen echten Namen. Das Passwort braucht mindestens 8 Zeichen.':
      'The name has 3 to 16 characters and everyone can see it. Don’t use your real name. The password needs at least 8 characters.',
    'Ich habe schon eins': 'I already have one',
    'Neues Konto': 'New account',
    'Mit einem Konto stehst du in der Bestenliste und siehst deine Werte im Profil. Ein Name und ein Passwort reichen.':
      'With an account you appear on the leaderboard and see your stats in your profile. A name and a password are enough.',
    'Name': 'Name',
    'Passwort': 'Password',
    'Was wird gespeichert?': 'What is stored?',
    'Nur dein Name, dein Passwort als Hash, deine Spielwerte und deine Freundesliste mit Anfragen und Sperren, auf Justus’ PC. Aus dem Hash lässt sich das Passwort nicht zurückrechnen, auch nicht von Justus. Keine E-Mail, keine IP-Adresse. In deinem Browser liegt nur ein Anmeldeschlüssel. Du kannst dein Konto jederzeit löschen.':
      'Only your name, your password as a hash, your game stats and your friends list with requests and blocks, on Justus’ PC. The password can’t be worked out from the hash, not even by Justus. No email, no IP address. Your browser only holds a sign-in key. You can delete your account at any time.',
    'dabei seit {}': 'member since {}',
    'Platz {n}': 'Rank {}',
    '{}: {n} von {n} Erfolgen.': '{}: {} of {} achievements.',
    '{}: {n} von {n} Erfolgen. Du stehst in der Bestenliste.': '{}: {} of {} achievements. You are on the leaderboard.',
    '{}: {n} von {n} Erfolgen. Du bist in der Bestenliste ausgeblendet.':
      '{}: {} of {} achievements. You are hidden from the leaderboard.',
    'Du stehst in der Bestenliste.': 'You are on the leaderboard.',
    'Du bist in der Bestenliste ausgeblendet.': 'You are hidden from the leaderboard.',
    'In der Bestenliste zeigen': 'Show on leaderboard',
    'Altes Passwort': 'Old password',
    'Neues Passwort': 'New password',
    'Danach bist du auf allen anderen Geräten abgemeldet.': 'This signs you out on all other devices.',
    'Passwort ändern': 'Change password',
    'Konto wirklich löschen?': 'Really delete your account?',
    'Name, Werte und Erfolge sind dann weg, auch aus der Bestenliste. Das lässt sich nicht rückgängig machen.':
      'Name, stats and achievements will be gone, from the leaderboard too. This can’t be undone.',
    'Dein Passwort zur Bestätigung': 'Your password to confirm',
    'Endgültig löschen': 'Delete for good',
    'Abmelden': 'Sign out',
    'Konto löschen': 'Delete account',
    'Dein Profil': 'Your profile',
    'Bitte fülle alle Felder aus.': 'Please fill in all fields.',
    'Einen Moment …': 'One moment …',
    'Passwort geändert.': 'Password changed.',
    'Dein Konto ist gelöscht.': 'Your account has been deleted.',
    'Das sind die Erfolge deines Kontos.': 'These are your account’s achievements.',
    'Sie sind in diesem Browser gespeichert. Mit Konto zählen sie auch auf dem Server.':
      'They are saved in this browser. With an account they count on the server too.',
    '{n} von {n}': '{} of {}',
    '{} · geschafft am {}': '{} · unlocked on {}',
    '{} · {n} von {n}': '{} · {} of {}',
    'Januar': 'January',
    'Februar': 'February',
    'März': 'March',
    'April': 'April',
    'Mai': 'May',
    'Juni': 'June',
    'Juli': 'July',
    'August': 'August',
    'September': 'September',
    'Oktober': 'October',
    'November': 'November',
    'Dezember': 'December',
    /* ---------- Antworten des Servers ---------- */
    'Bitte gib einen Namen ein': 'Please enter a name',
    'Der Name braucht 3 bis 16 Zeichen': 'The name needs 3 to 16 characters',
    'Erlaubt sind Buchstaben, Ziffern, Leerzeichen, Punkt, Strich und Unterstrich, vorn und hinten ein Buchstabe oder eine Ziffer':
      'Letters, digits, spaces, dots, dashes and underscores are allowed, with a letter or digit at both ends',
    'Der Name braucht mindestens 3 Buchstaben oder Ziffern': 'The name needs at least 3 letters or digits',
    'Such dir bitte einen anderen Namen aus': 'Please pick a different name',
    'Bitte gib ein Passwort ein': 'Please enter a password',
    'Das Passwort braucht mindestens 8 Zeichen': 'The password needs at least 8 characters',
    'Das Passwort darf höchstens 128 Zeichen haben': 'The password can have at most 128 characters',
    'Dieses Passwort ist zu leicht zu erraten': 'This password is too easy to guess',
    'Nimm ein Passwort mit mehr verschiedenen Zeichen': 'Use a password with more different characters',
    'Bitte gib dein Passwort ein': 'Please enter your password',
    'Zu viele Versuche. Warte ein paar Minuten.': 'Too many attempts. Wait a few minutes.',
    'Der Server ist gerade beschäftigt. Versuch es gleich nochmal.':
      'The server is busy right now. Try again in a moment.',
    'Das Konto gibt es nicht mehr': 'This account no longer exists',
    'Das Passwort stimmt nicht': 'The password is wrong',
    'eine Minute': 'one minute',
    'Zu viele falsche Versuche. Warte {}.': 'Too many wrong attempts. Wait {}.',
    'Von deinem Anschluss wurden gerade schon Konten erstellt. Versuch es später nochmal.':
      'Accounts were just created from your connection. Try again later.',
    'Diesen Namen gibt es schon': 'This name is already taken',
    'Gerade gehen keine neuen Konten': 'New accounts are not possible right now',
    'Name oder Passwort stimmt nicht': 'Name or password is wrong',
    'Bitte melde dich neu an': 'Please sign in again',
    'Unbekanntes Spiel': 'Unknown game',
    'Sehr viele Runden gerade. Diese zählt nicht.': 'A lot of rounds right now. This one does not count.',
    'Diese Runde kennt der Server nicht. Sie zählt nur bei dir.':
      'The server does not know this round. It only counts on your side.',
    'Diese Runde sieht nicht echt aus und zählt nicht.': 'This round does not look genuine and does not count.',
    'Diese Anfrage versteht der Server nicht': 'The server does not understand this request',
    'Zu viele Anfragen. Warte kurz.': 'Too many requests. Wait a moment.',
    'Da ging etwas schief': 'Something went wrong',
    'Gerade gibt es schon zehn Trupps. Versuch es gleich noch einmal.':
      'There are already ten squads. Try again in a moment.',
    'Von deinem Anschluss gibt es schon zwei Trupps.': 'There are already two squads from your connection.',
    'Gerade geht kein neuer Trupp. Versuch es gleich noch einmal.':
      'No new squad possible right now. Try again in a moment.',
    'Diesen Trupp gibt es nicht. Prüf den Code.': 'This squad does not exist. Check the code.',
    'In diesen Trupp kannst du nicht mehr.': 'You can’t join this squad anymore.',
    'Der Trupp ist schon voll.': 'The squad is already full.',
    'Mit diesem Konto bist du schon in dem Trupp.': 'You are already in this squad with this account.',
    'Du wurdest aus dem Trupp genommen.': 'You were removed from the squad.',
    'Gerade laufen schon vier Koop-Runden. Es geht los, sobald eine fertig ist.':
      'Four co-op rounds are already running. Yours starts as soon as one ends.',
    'Der Start ging schief. Versucht es noch einmal.': 'The start failed. Please try again.',
    'In den alten Trupp geht es gerade nicht. Gründe einen neuen oder tritt einem bei.':
      'You can’t get back into the old squad right now. Create a new one or join one.',
    'Der Trupp hat zehn Minuten gewartet und wurde geschlossen.': 'The squad waited for ten minutes and was closed.',
    /* ---------- Erfolge ---------- */
    'Leicht': 'Easy',
    'Mittel': 'Medium',
    'Schwer': 'Hard',
    'Runden': 'Rounds',
    'Bosse zerstört': 'Bosses destroyed',
    'Koop-Runden': 'Co-op rounds',
    'Tages-Einsatz': 'Daily Mission',
    'Erster Einsatz': 'First Mission',
    'Spiel eine Runde „Stellung halten“.': 'Play a round of “Hold the Line”.',
    'Warmgeschossen': 'Warmed Up',
    'Schaffe 50 Abschüsse.': 'Get 50 kills.',
    'Fünf Wellen': 'Five Waves',
    'Erreiche Welle {n}.': 'Reach wave {}.',
    'Tausender': 'Four Digits',
    'Hol {n} Punkte in einer Runde.': 'Score {} points in one round.',
    'Trägerjäger': 'Carrier Hunter',
    'Zerstöre einen Träger.': 'Destroy a Carrier.',
    'Zehn Wellen': 'Ten Waves',
    'Ruhige Hand': 'Steady Hand',
    'Triff in einer Runde mit mindestens 100 Schüssen 70 % oder mehr.':
      'Hit 70% or more in a round with at least 100 shots.',
    'Zehntausend': 'Ten Thousand',
    'Stammgast': 'Regular',
    'Spiel {n} Runden.': 'Play {} rounds.',
    'Fünfhundert': 'Five Hundred',
    'Schaffe {n} Abschüsse.': 'Get {} kills.',
    'Flottenschreck': 'Terror of the Fleet',
    'Zerstöre {n} Bosse.': 'Destroy {} bosses.',
    'Zwanzig Wellen': 'Twenty Waves',
    'Elite-Verteidigung': 'Elite Defense',
    'Erreiche Welle {n} auf der Stufe Elite.': 'Reach wave {} on Elite.',
    'Rekordjagd': 'Record Hunt',
    'Dauerfeuer': 'Sustained Fire',
    'Tagesdienst': 'Daily Duty',
    'Spiel einen Tages-Einsatz.': 'Play a Daily Mission.',
    'Unberührt': 'Untouched',
    'Überstehe eine Welle ohne Treffer am Schild.': 'Survive a wave without a hit on the shield.',
    'Sammler': 'Collector',
    'Sammle {n} Kapseln.': 'Collect {} capsules.',
    'Gemeinsam stark': 'Stronger Together',
    'Spiel eine Runde im Koop.': 'Play a co-op round.',
    'Drei Tage am Stück': 'Three Days Running',
    'Bring deine Tages-Serie auf {n} Tage.': 'Get your daily streak to {} days.',
    'Tagesziel': 'Goal of the Day',
    'Halte alle {n} Wellen eines Tages-Einsatzes.': 'Hold all {} waves of a Daily Mission.',
    'Durchschlag': 'Clean Through',
    'Triff mit einem Railgun-Schuss {n} Gegner.': 'Hit {} enemies with one Railgun shot.',
    'Kreuzerknacker': 'Cruiser Cracker',
    'Zerstöre einen Schlachtkreuzer.': 'Destroy a Battlecruiser.',
    'Bau dir die Gatling.': 'Build the Gatling.',
    'Eingespielt': 'In Sync',
    'Erreiche im Koop Welle {n}.': 'Reach wave {} in co-op.',
    'Eine Woche Dienst': 'A Week on Duty',
    'Unantastbar': 'Untouchable',
    'Überstehe {n} Wellen einer Runde ohne Treffer am Schild.':
      'Survive {} waves of a round without a hit on the shield.',
    'Kartenkunde': 'Map Reader',
    'Spiel auf {n} verschiedenen Karten.': 'Play on {} different maps.',
    'Naturgewalt': 'Force of Nature',
    'Überstehe eine Katastrophe.': 'Survive a disaster.',
    'Knopfdruck': 'Push the Button',
    'Setz deine Fähigkeit {n} Mal ein.': 'Use your ability {} times.',
    'Ass im Visier': 'Ace in Sight',
    'Schieß ein Ass ab.': 'Shoot down an ace.',
    'Weltenbummler': 'Globetrotter',
    'Spiel auf allen {n} Karten.': 'Play on all {} maps.',
    'Wetterfest': 'Weatherproof',
    'Überstehe {n} Katastrophen.': 'Survive {} disasters.',
    'Fünf mit einem Schlag': 'Five at One Blow',
    'Hol mit einem Einsatz deiner Fähigkeit {n} Drohnen runter.': 'Bring down {} drones with one use of your ability.',
    'Vielseitig': 'Versatile',
    'Erreiche mit jeder der {n} Fähigkeiten Welle {n}.': 'Reach wave {2} with each of the {1} abilities.',
    'Thronsturz': 'Dethroned',
    'Zerstöre eine Schwarmkönigin.': 'Destroy a Swarm Queen.',
    'Sternenfall': 'Starfall',
    'Zerstöre eine Sternfestung.': 'Destroy a Star Fortress.',
    'Kammerjäger': 'Exterminator',
    'Schieß {n} Schwarmdrohnen ab.': 'Shoot down {} Swarm Drones.',
    'Harte Schale': 'Tough Shell',
    'Zerstöre {n} Kolosse.': 'Destroy {} Colossi.',
    'Schneller am Abzug': 'Quicker on the Trigger',
    'Triff {n} Scharfschützen, während sie zielen.': 'Hit {} Snipers while they are aiming.',
    'Minenräumer': 'Minesweeper',
    'Zerstöre {n} Minen.': 'Destroy {} mines.',
    'Eingeschworen': 'Band of Gunners',
    'Spiel {n} Runden im Koop.': 'Play {} co-op rounds.',
    'Tüftler': 'Tinkerer',
    'Bau in einer Runde {n} Kombos.': 'Build {} combos in one round.',
    'Alles überstanden': 'Seen It All',
    'Überstehe alle {n} Arten von Katastrophen.': 'Survive all {} kinds of disasters.',
    'Fliegerass': 'Ace of Aces',
    'Schieß {n} Asse ab.': 'Shoot down {} aces.',
    'Großwildjagd': 'Big Game Hunt',
    'Zerstöre alle vier Arten von Bossen.': 'Destroy all four kinds of bosses.',
    'Kehraus': 'Clean Sweep',
    'Überall zu Hause': 'At Home Everywhere',
    'Erreiche auf jeder der {n} Karten Welle {n}.': 'Reach wave {2} on each of the {1} maps.',
    'Dreißig Wellen': 'Thirty Waves',
    'Viertelmillion': 'Quarter Million',
    'Unzertrennlich': 'Inseparable',
    'Elite der Elite': 'Elite of the Elite',
    'Legende': 'Legend',
    'Siege': 'Wins',
    'Sieg': 'Win',
    'Bester Platz': 'Best placement',
    'Schaden': 'Damage',
    'RxttenKoenig besiegt': 'RxttenKoenig defeated',
    'Gelandet': 'Touchdown',
    'Spiel eine Runde „Letzte Insel“.': 'Play a round of “Last Island”.',
    'Erster Kill': 'First Kill',
    'Schalte einen Gegner aus.': 'Eliminate an opponent.',
    'Lande unter den besten 10.': 'Finish in the top 10.',
    'Schatzsucher': 'Treasure Hunter',
    'Öffne {n} Truhen.': 'Open {} chests.',
    'Sieg!': 'Victory!',
    'Gewinne eine Runde.': 'Win a round.',
    'Teamgeist': 'Team Spirit',
    'Hilf Teammitgliedern {n} Mal wieder auf.': 'Revive teammates {} times.',
    'Fünf auf einen Streich': 'Five in One Go',
    'Schaffe {n} Kills in einer Runde.': 'Get {} kills in one round.',
    'Hundert Kills': 'Hundred Kills',
    'Schaffe {n} Kills.': 'Get {} kills.',
    'Squad-Sieg': 'Squad Victory',
    'Gewinne eine Runde im Squad.': 'Win a round in Squad.',
    'Allein gegen alle': 'One Against All',
    'Gewinne eine Runde im Solo-Modus.': 'Win a round in Solo mode.',
    'Königsmörder': 'Kingslayer',
    'Besiege RxttenKoenig.': 'Defeat RxttenKoenig.',
    'Zehn auf einen Streich': 'Ten in One Go',
    'Knallhart gewonnen': 'Won the Hard Way',
    'Gewinne auf der Stufe Knallhart.': 'Win on Hardcore.',
    'Seriensieger': 'Serial Winner',
    'Gewinne {n} Runden.': 'Win {} rounds.',
    'Online-Champion': 'Online Champion',
    'Gewinne eine Online-Runde.': 'Win an online round.',
    'Diamanten': 'Diamonds',
    'Monster besiegt': 'Monsters defeated',
    'Landschaften': 'Biomes',
    'Blöcke gelaufen': 'Blocks walked',
    'Bestzeit bis zu den Kristallen': 'Best time to the crystals',
    'Drei Kristalle': 'Three Crystals',
    'Finde in einer Welt drei Kristalle.': 'Find three crystals in one world.',
    'Finde drei Kristalle in unter {n} Minuten.': 'Find three crystals in under {} minutes.',
    'Im Schiefer': 'Into the Slate',
    'Spaziergang': 'Stroll',
    'Lauf {n} Blöcke weit.': 'Walk {} blocks.',
    'Neugierig': 'Curious',
    'Entdecke {n} Landschaften.': 'Discover {} biomes.',
    'Selbst gemacht': 'Homemade',
    'Stell {n} Mal etwas her.': 'Craft something {} times.',
    'Erntezeit': 'Harvest Time',
    'Ernte {n} reifen Weizen.': 'Harvest {} ripe wheat.',
    'Erste Nacht': 'First Night',
    'Besiege {n} Monster.': 'Defeat {} monsters.',
    'Schatzfund': 'Treasure Find',
    'Öffne eine Schatztruhe.': 'Open a treasure chest.',
    'Sammeln macht Spaß': 'Collecting Is Fun',
    'Hab in einer Welt {n} verschiedene Dinge gefunden oder gebaut.':
      'Have found or crafted {} different things in one world.',
    'Ziel für Ziel': 'Goal by Goal',
    'Schaff {n} Ziele.': 'Complete {} goals.',
    'Kreativer Kopf': 'Creative Mind',
    'Setze im Kreativmodus {n} Blöcke.': 'Place {} blocks in creative mode.',
    'Kohlenkeller': 'Coal Cellar',
    'Fernwanderung': 'Long Hike',
    'Reiselust': 'Wanderlust',
    'Werkstatt': 'Workshop',
    'Bauernhof': 'Farm',
    'Monsterjagd': 'Monster Hunt',
    'Grabräuber': 'Tomb Raider',
    'Öffne {n} Schatztruhen.': 'Open {} treasure chests.',
    'Tierkunde': 'Zoology',
    'Besiege {n} verschiedene Tiere und Monster.': 'Defeat {} different animals and monsters.',
    'Wunderkammer': 'Cabinet of Wonders',
    'Diamanten!': 'Diamonds!',
    'Finde einen Diamanten.': 'Find a diamond.',
    'Besiege einen Creeper, bevor er hochgeht.': 'Defeat a creeper before it blows up.',
    'Schau mir in die Augen': 'Look Me in the Eyes',
    'Besiege einen Enderman.': 'Defeat an enderman.',
    'Unter Tage': 'Underground',
    'Kahlschlag': 'Clear-Cut',
    'Eisenhütte': 'Ironworks',
    'Traumhaus': 'Dream House',
    'Bautrupp': 'Construction Crew',
    'Heiß hier': 'Hot in Here',
    'Betritt die Unterwelt.': 'Enter the Nether.',
    'Feuerfest': 'Fireproof',
    'Besiege Magmawürfel, Lohe, Ghast und Witherskelett.':
      'Defeat a magma cube, a blaze, a ghast and a wither skeleton.',
    'Der Wächter': 'The Warden',
    'Besiege den Wächter.': 'Defeat the Warden.',
    'Altarmeister': 'Altar Master',
    'Besiege den Wächter {n} Mal.': 'Defeat the Warden {} times.',
    'Weltreise': 'World Tour',
    'Marathon': 'Marathon',
    'Nachtwache': 'Night Watch',
    'Tierlexikon': 'Animal Encyclopedia',
    'Diamantenfieber': 'Diamond Fever',
    'Finde {n} Diamanten.': 'Find {} diamonds.',
    'Museum': 'Museum',
    'Meisterhandwerk': 'Master Crafting',
    'Berge versetzen': 'Moving Mountains',
    'Baumeister': 'Master Builder',
    'Schatzkarte': 'Treasure Map',
    'Blöcke abgebaut': 'Blocks mined',
    'Blöcke gesetzt': 'Blocks placed',
    'Tiefster Punkt': 'Deepest point',
    'Kristalle': 'Crystals',
    'Holzfäller': 'Lumberjack',
    'Sammle {n} Stämme.': 'Collect {} logs.',
    'Erste Schicht': 'First Shift',
    'Baue {n} Blöcke ab.': 'Mine {} blocks.',
    'Häuslebauer': 'Home Builder',
    'Setze {n} Blöcke.': 'Place {} blocks.',
    'Es werde Licht': 'Let There Be Light',
    'Sammle {n} Kohle.': 'Collect {} coal.',
    'Eisenzeit': 'Iron Age',
    'Finde {n} Eisen.': 'Find {} iron.',
    'Tiefgang': 'Going Deep',
    'Grab dich {n} Blöcke tief.': 'Dig {} blocks deep.',
    'Kristallklar': 'Crystal Clear',
    'Finde einen Kristall.': 'Find a crystal.',
    'Schleimbekämpfer': 'Slime Fighter',
    'Besiege {n} Schleimwürfel.': 'Defeat {} slime cubes.',
    'Zusammen graben': 'Digging Together',
    'Baue online {n} Blöcke ab.': 'Mine {} blocks online.',
    'Schnell unten': 'Speed Digger',
    'Bergwerk': 'Mining Company',
    'Architekt': 'Architect',
    'Schatzkammer': 'Treasury',
    'Sammle {n} Kristalle.': 'Collect {} crystals.',
    'Schleimjäger': 'Slime Hunter',
    /* ---------- Battlefront: Gegner und Ereignisse ---------- */
    'Rekrut': 'Recruit',
    'Späher': 'Scout',
    'Jäger': 'Fighter',
    'Lastkahn': 'Hauler',
    'Schildträger': 'Shield Bearer',
    'Sturzflieger': 'Dive Bomber',
    'Tarndrohne': 'Stealth Drone',
    'Teiler': 'Splitter',
    'Träger': 'Carrier',
    'Schlachtkreuzer': 'Battlecruiser',
    'Schwarmdrohne': 'Swarm Drone',
    'Reparaturdrohne': 'Repair Drone',
    'Scharfschütze': 'Sniper',
    'Mine': 'Mine',
    'Minenleger': 'Minelayer',
    'Koloss': 'Colossus',
    'Störer': 'Jammer',
    'Schwarmkönigin': 'Swarm Queen',
    'Sternfestung': 'Star Fortress',
    'Neu: Schildträger. Er schützt die Drohnen um sich herum. Schieß ihn zuerst ab.':
      'New: Shield Bearer. It protects the drones around it. Shoot it first.',
    'Neu: Sturzflieger. Er stürzt sich auf den Schild. Hol ihn vorher runter.':
      'New: Dive Bomber. It dives at the shield. Bring it down before it gets there.',
    'Neu: Tarndrohne. Sie flimmert nur und zeigt sich kurz, wenn sie feuert.':
      'New: Stealth Drone. Just a shimmer, and it only shows itself briefly when it fires.',
    'Neu: Teiler. Abgeschossen zerfällt er in zwei Späher.': 'New: Splitter. Shot down, it breaks into two Scouts.',
    'Schlachtkreuzer! Nur der wandernde Schwachpunkt nimmt Schaden.':
      'Battlecruiser! Only the moving weak spot takes damage.',
    'Neu: Schwarm. Klein, schnell und nie allein.': 'New: Swarm. Small, fast and never alone.',
    'Neu: Reparaturdrohne. Sie flickt die anderen. Hol sie zuerst runter.':
      'New: Repair Drone. It patches up the others. Take it out first.',
    'Neu: Scharfschütze. Triff ihn, während er zielt, dann bricht er ab.':
      'New: Sniper. Hit it while it is aiming and it breaks off.',
    'Neu: Minenleger. Seine Minen reißen auch Drohnen mit.': 'New: Minelayer. Its mines take drones with them too.',
    'Neu: Koloss. Dicke Panzerung: Nur die Railgun geht richtig durch.':
      'New: Colossus. Thick armor: only the Railgun really gets through.',
    'Neu: Störer. Solange er fliegt, lädt kein EMP, und deine Fähigkeit ist blockiert.':
      'New: Jammer. While it flies, no EMP charges and your ability is blocked.',
    'Schwarmkönigin! Triff sie, wenn die Brutkammer offen ist.': 'Swarm Queen! Hit it while the brood chamber is open.',
    'Sternfestung! Schieß Lücken in den Ring, dahinter liegt der Kern.':
      'Star Fortress! Shoot gaps into the ring, the core is behind it.',
    'Schild': 'Shield',
    'Dreifachschuss': 'Triple shot',
    'Zeitlupe': 'Slow motion',
    'Ionensturm': 'Ion storm',
    'kein EMP in dieser Welle': 'no EMP this wave',
    'Nebel': 'Fog',
    'oben ist die Sicht schlecht': 'poor visibility up high',
    'Asteroidenschauer': 'Asteroid shower',
    'schieß die Brocken ab': 'shoot down the rocks',
    'Gewitter': 'Thunderstorm',
    'abgeschossene Kugelblitze treffen auch Drohnen': 'ball lightning you shoot also hits drones',
    'Vulkanausbruch': 'Volcanic eruption',
    'Lavabomben zerplatzen in zwei kleine': 'lava bombs burst into two small ones',
    'Lawine': 'Avalanche',
    'Eis stürzt von den Hängen': 'ice crashes down the slopes',
    'Sandsturm': 'Sandstorm',
    'der Wind lenkt deine Schüsse ab': 'the wind bends your shots',
    'Erdbeben': 'Earthquake',
    'dein Geschütz wackelt': 'your gun shakes',
    'Sonneneruption': 'Solar flare',
    'dein Rohr heizt schneller, dafür fallen Schilde und Tarnung aus':
      'your barrel heats faster, but shields and cloaks fail',
    'Wirbelsturm': 'Tornado',
    'er verschluckt alle Schüsse und beschädigt Drohnen': 'it swallows every shot and damages drones',
    'Gravitationswelle': 'Gravity wave',
    'die Zeit läuft mal langsam, mal normal': 'time runs slow, then normal, then slow again',
    /* ---------- Battlefront: Karten ---------- */
    'Frostkamm': 'Frost Ridge',
    'das Rohr kühlt schneller': 'the barrel cools faster',
    'Eiskalt: Das Rohr kühlt 40 % schneller ab.': 'Ice cold: the barrel cools 40% faster.',
    'Die Nacht bricht an: Polarlicht über dem Frostkamm': 'Night falls: northern lights over Frost Ridge',
    'Der Gletscher bricht auf!': 'The glacier is breaking open!',
    'Dünenmeer': 'Dune Sea',
    'heißes Rohr, doppelt so viele Kapseln': 'hot barrel, twice as many capsules',
    'Trocken und heiß: Das Rohr heizt 10 % schneller, dafür gibt es doppelt so viele Kapseln.':
      'Dry and hot: the barrel heats 10% faster, but there are twice as many capsules.',
    'Die Sonnen gehen unter': 'The suns are setting',
    'Der Wind legt ein altes Wrack frei!': 'The wind uncovers an old wreck!',
    'Glutschlund': 'Ember Maw',
    '15 % mehr Punkte, aber Lavabomben': '15% more points, but lava bombs',
    'Riskant: 15 % mehr Punkte je Abschuss, aber der Vulkan wirft schon ab Welle 3 Lava.':
      'Risky: 15% more points per kill, but the volcano throws lava from wave 3 on.',
    'Der Vulkan erwacht': 'The volcano awakens',
    'Lava überflutet das Tal!': 'Lava floods the valley!',
    'Flüsterwald': 'Whispering Woods',
    'der Schild erholt sich von selbst': 'the shield recovers on its own',
    'Lebendig: Der Schild erholt sich langsam von selbst, aber Tarndrohnen lieben den Wald.':
      'Alive: the shield slowly recovers on its own, but Stealth Drones love the woods.',
    'Es wird dunkel, und der Wald beginnt zu leuchten': 'It gets dark, and the forest begins to glow',
    'Der Wald brennt!': 'The forest is burning!',
    'Sturmplattform': 'Storm Rig',
    'der EMP lädt schneller': 'the EMP charges faster',
    'Unter Strom: Der EMP lädt 25 % schneller.': 'Electrified: the EMP charges 25% faster.',
    'Ein Sturm zieht auf': 'A storm is brewing',
    'Die Nachbarplattform bricht zusammen!': 'The neighboring rig is collapsing!',
    'Orbitalwerft': 'Orbital Shipyard',
    'die Railgun lädt schneller': 'the Railgun charges faster',
    'Schwerelos: Die Railgun lädt 30 % schneller nach.': 'Weightless: the Railgun recharges 30% faster.',
    'Ein Dockarm bricht ab': 'A docking arm breaks off',
    'Der Reaktor der Werft brennt!': 'The shipyard’s reactor is on fire!',
    /* ---------- Battlefront: Fähigkeiten ---------- */
    'Raketensalve': 'Rocket Salvo',
    'Acht Raketen suchen sich ihre Ziele selbst.': 'Eight rockets find their own targets.',
    'Reflektor': 'Reflector',
    '4,5 Sekunden lang wirft der Schild alle Treffer auf die Drohnen zurück.':
      'For 4.5 seconds the shield throws every hit back at the drones.',
    'Orbitalschlag': 'Orbital Strike',
    'Ein Strahl aus dem All schlägt dort ein, wo du hinzielst.': 'A beam from space strikes where you aim.',
    'Geschützdrohnen': 'Gun Drones',
    'Zwei eigene Drohnen kämpfen 9 Sekunden lang mit.': 'Two drones of your own fight along for 9 seconds.',
    'Zeitblase': 'Time Bubble',
    '5 Sekunden lang laufen Gegner und ihre Schüsse viel langsamer.':
      'For 5 seconds enemies and their shots move much slower.',
    'Schwarzes Loch': 'Black Hole',
    'Zieht Drohnen zusammen und verschluckt feindliche Schüsse.': 'Pulls drones together and swallows enemy shots.',
    '{} Lädt {n} Sekunden.': '{} Recharges in {} seconds.',
    /* ---------- Battlefront: Meldungen ---------- */
    'Hangars offen: Jäger starten!': 'Hangars open: Fighters launching!',
    'Der Kreuzer wird wütend!': 'The cruiser is getting angry!',
    'Hauptgeschütz lädt! Fang den Torpedo ab.': 'Main gun charging! Intercept the torpedo.',
    'Die Königin ruft ihren Schwarm!': 'The Queen calls her swarm!',
    'Die Festung dreht auf!': 'The Fortress is speeding up!',
    'Der Kern lädt! Fang den Torpedo ab.': 'The core is charging! Intercept the torpedo.',
    'Reaktor zerstört': 'Reactor destroyed',
    'Torpedo abgefangen': 'Torpedo intercepted',
    'Abgefangen': 'Intercepted',
    'Überhitzt! Tipp im hellen Feld auf „Hitze“': 'Overheated! Tap “Heat” in the bright zone',
    'Überhitzt! Drück R im hellen Feld': 'Overheated! Press R in the bright zone',
    'EMP ausgelöst': 'EMP triggered',
    'Die ferne Schlacht schickt Verstärkung!': 'The distant battle sends reinforcements!',
    'Verstärkung im Anflug, gerufen von {}': 'Reinforcements incoming, called by {}',
    'Karte heute: {}': 'Today’s map: {}',
    'Rekord: {n} Punkte, Welle {n}': 'Record: {} points, wave {}',
    'Verstärkung im Anflug!': 'Reinforcements incoming!',
    '{} im Anflug': '{} incoming',
    'Der Boss zieht sich zurück': 'The boss is retreating',
    'Die Drohnen ziehen sich zurück': 'The drones are retreating',
    'Welle {n}': 'Wave {}',
    'Welle {n}: {}': 'Wave {}: {}',
    'Karte: {}': 'Map: {}',
    '{} zerstört!': '{} destroyed!',
    'Koop: du bist {}': 'Co-op: you are {}',
    'Perfekt gekühlt: 4 Sekunden Dauerfeuer': 'Perfect cooldown: 4 seconds of free fire',
    'Daneben': 'Missed',
    'Der Ionensturm stört den EMP': 'The ion storm is jamming the EMP',
    'Ein Störer blockiert deine Fähigkeit': 'A Jammer is blocking your ability',
    '{} lädt noch nach': '{} is still recharging',
    'Railgun: {n} auf einen Streich': 'Railgun: {} in one shot',
    '{n} auf einen Streich': '{} in one shot',
    /* ---------- Battlefront: Verbesserungen ---------- */
    'Doppelrohr': 'Twin Barrel',
    'Zwei Schüsse auf einmal': 'Two shots at once',
    'Kühlrippen': 'Cooling Fins',
    'Das Rohr erhitzt sich 30 % langsamer': 'The barrel heats 30% slower',
    'Schnellfeuer': 'Rapid Fire',
    '22 % mehr Schüsse pro Sekunde': '22% more shots per second',
    'Fokuslinse': 'Focus Lens',
    'Jeder Schuss macht 1 Schaden mehr': 'Every shot does 1 more damage',
    'Splitter': 'Shrapnel',
    'Abschüsse beschädigen Gegner daneben': 'Kills damage enemies nearby',
    'Durchschuss': 'Pierce',
    'Deine Schüsse fliegen durch den ersten Gegner hindurch': 'Your shots fly through the first enemy',
    'Ladespule': 'Charging Coil',
    'Deine Fähigkeit lädt 25 % schneller': 'Your ability recharges 25% faster',
    'Kapselverstärker': 'Capsule Booster',
    'Kapseln wirken doppelt so stark': 'Capsules are twice as strong',
    'Reparatur': 'Repair',
    'Schild sofort um 45 aufladen': 'Recharge the shield by 45 right away',
    'Störsender': 'Disruptor',
    'Feindliche Schüsse fliegen 25 % langsamer': 'Enemy shots fly 25% slower',
    'EMP-Spule': 'EMP Coil',
    'Der EMP lädt 35 % schneller': 'The EMP charges 35% faster',
    'Generator': 'Generator',
    'Der Schild lädt sich langsam von selbst auf': 'The shield slowly recharges on its own',
    'Überladung': 'Overcharge',
    '2 Schaden mehr pro Schuss. Dafür heizt das Rohr doppelt so schnell.':
      '2 more damage per shot. In return the barrel heats twice as fast.',
    'Glaskanone': 'Glass Cannon',
    '1 Schaden mehr pro Schuss. Dafür dauert Überhitzen doppelt so lang.':
      '1 more damage per shot. In return overheating lasts twice as long.',
    'Turbolader': 'Turbocharger',
    '40 % mehr Schüsse pro Sekunde. Dafür lädt die Railgun doppelt so lang nach.':
      '40% more shots per second. In return the Railgun takes twice as long to recharge.',
    'Kurzschluss': 'Short Circuit',
    'Deine Fähigkeit lädt 45 % schneller. Dafür heizt jeder Einsatz das Rohr zur Hälfte auf.':
      'Your ability recharges 45% faster. In return every use heats the barrel by half.',
    'Doppelrohr und Schnellfeuer werden eins: Das Rohr dreht beim Feuern bis aufs Doppelte hoch und heizt 25 % weniger.':
      'Twin Barrel and Rapid Fire become one: the barrel spins up to double speed while firing and heats 25% less.',
    'Kettenblitz': 'Chain Lightning',
    'Splitter und deine EMP-Spule werden eins: Jeder Abschuss springt auf zwei Drohnen in der Nähe über.':
      'Shrapnel and your EMP Coil become one: every kill jumps to two drones nearby.',
    'Störfokus': 'Disruptor Focus',
    'Fokuslinse und dein Störsender werden eins: Deine Schüsse gehen durch die Schilde der Schildträger.':
      'Focus Lens and your Disruptor become one: your shots pass through the shields of Shield Bearers.',
    'Plasmalanze': 'Plasma Lance',
    'Durchschuss und Kühlrippen werden eins: Deine Schüsse durchschlagen alles, auch die Panzerung eines Kolosses.':
      'Pierce and Cooling Fins become one: your shots go through everything, even the armor of a Colossus.',
    'Echo': 'Echo',
    'Ladespule und deine EMP-Spule werden eins: Jeder Einsatz deiner Fähigkeit lädt den EMP zur Hälfte auf.':
      'Charging Coil and your EMP Coil become one: every use of your ability charges the EMP by half.',
    'Verstärkte Zellen': 'Reinforced Cells',
    'Treffer am Schild machen 10 % weniger Schaden': 'Hits on the shield do 10% less damage',
    'Feinmechanik': 'Fine Mechanics',
    '6 % mehr Schüsse pro Sekunde': '6% more shots per second',
    'Kondensator': 'Capacitor',
    'Der EMP lädt 8 % schneller': 'The EMP charges 8% faster',
    'Zielrechner': 'Targeting Computer',
    'Deine Kombo hält 0,6 Sekunden länger': 'Your combo lasts 0.6 seconds longer',
    'Kühlmittel': 'Coolant',
    'Das Rohr erhitzt sich 8 % langsamer': 'The barrel heats 8% slower',
    /* ---------- Battlefront: Menüs ---------- */
    'Ein Träger mit Begleitschutz': 'A Carrier with escort',
    'Ein Schlachtkreuzer mit Begleitschutz': 'A Battlecruiser with escort',
    'Eine Schwarmkönigin mit Begleitschutz': 'A Swarm Queen with escort',
    'Eine Sternfestung mit Begleitschutz': 'A Star Fortress with escort',
    '{n} Gegner': '{} enemies',
    '1 Gegner': '1 enemy',
    'dabei {}': 'including {}',
    'Noch {n} Std. {n} Min. bis 0 Uhr': '{} h {} min left until midnight',
    'Noch {n} Min. bis 0 Uhr': '{} min left until midnight',
    '{n} Wellen auf Veteran, heute für alle gleich. Spiel jeden Tag mindestens bis Welle 2, dann wächst deine Serie.':
      '{} waves on Veteran, the same for everyone today. Reach at least wave 2 every day to grow your streak.',
    'Serie': 'Streak',
    'Heute': 'Today',
    'Tages-Einsatz starten': 'Start Daily Mission',
    'Unberührte Wellen': 'Untouched waves',
    'Asse': 'Aces',
    'Katastrophen überstanden': 'Disasters survived',
    'Karte': 'Map',
    'Punkte': 'Points',
    'Welle': 'Wave',
    'Alle {n} Wellen gehalten.': 'Held all {} waves.',
    'Bis Welle {n} gehalten.': 'Held until wave {}.',
    'Welle 1 nicht geschafft, die Serie zählt erst ab Welle 2.':
      'Wave 1 not cleared, the streak only counts from wave 2.',
    'Deine Serie für heute ist gesichert.': 'Your streak is safe for today.',
    'Dein bestes Ergebnis heute.': 'Your best result today.',
    'Neuer Rekord!': 'New record!',
    'Dein Rekord: {n} Punkte': 'Your record: {} points',
    'Dein Rekord: {}': 'Your record: {}',
    'Tages-Einsatz geschafft': 'Daily Mission complete',
    'Tages-Einsatz vorbei': 'Daily Mission over',
    'Stellung verloren': 'Position lost',
    'Die Tages-Bestenliste wird alle 5 Minuten neu berechnet.': 'The daily leaderboard updates every 5 minutes.',
    'Mit Konto kommst du auch in die Tages-Bestenliste.': 'With an account you also get on the daily leaderboard.',
    'Nochmal': 'Play again',
    'Kombo': 'Combo',
    'Risiko': 'Risk',
    'Stufe {n}/5': 'Level {}/5',
    'Unberührt! +{n} Punkte': 'Untouched! +{} points',
    'Welle {n} überstanden': 'Wave {} cleared',
    'Welle {n} von {n} überstanden': 'Wave {} of {} cleared',
    'Welle {n} von {n}': 'Wave {} of {}',
    'Wähl eine Verbesserung. Als Nächstes: {}.': 'Pick an upgrade. Up next: {}.',
    'Serie für heute gesichert': 'Streak safe for today',
    'Gegner': 'enemies',
    'Hitze': 'Heat',
    'Dreifachschuss {n} s': 'Triple shot {} s',
    'Zeitlupe {n} s': 'Slow motion {} s',
    'Reflektor {n} s': 'Reflector {} s',
    'Störer aktiv': 'Jammer active',
    'Fähigkeit: {}': 'Ability: {}',
    'gestört': 'jammed',
    'Railgun lädt noch nach': 'Railgun is still recharging',
    'Mitte': 'Center',
    'Bunker links': 'Left bunker',
    'Bunker rechts': 'Right bunker',
    'Du': 'You',
    'Verbindung weg, ich versuche es noch einmal …': 'Connection lost, trying again …',
    'Koop': 'Co-op',
    'Bis zu drei halten die Stellung zusammen: einer am Geschütz in der Mitte, zwei auf den Bunkern. Koop ist härter als allein: mehr und zähere Drohnen, neue Arten kommen früher, und mit jedem Mitspieler werden es mehr.':
      'Up to three hold the line together: one on the center gun, two on the bunkers. Co-op is harder than solo: more and tougher drones, new types show up earlier, and every extra player brings more of them.',
    'Trupp gründen': 'Create squad',
    'Code von Freunden': 'Friend’s code',
    'Offene Trupps': 'Open squads',
    '{n} von 3': '{} of 3',
    'Gerade ist kein Trupp offen. Gründe einen und gib deinen Freunden den Code.':
      'No squad is open right now. Create one and give your friends the code.',
    'Der Code hat vier Zeichen.': 'The code has four characters.',
    'Der Trupp steht in der Liste der Halle. Jeder kann beitreten.':
      'The squad is listed in the lobby. Anyone can join.',
    'Nur wer den Code kennt, kann beitreten. Gib ihn deinen Freunden.':
      'Only people with the code can join. Give it to your friends.',
    'Gast': 'Guest',
    '{} entfernen': 'Remove {}',
    '{}: frei': '{}: open',
    '{}, bereit': '{}, ready',
    '{}, wartet': '{}, waiting',
    'Schwierigkeit': 'Difficulty',
    'In der Halle zeigen': 'Show in the lobby',
    'Trupp': 'Squad',
    'Trupp {}': 'Squad {}',
    'Wer bereit ist, schickt seine Wünsche mit. Bei der Schwierigkeit gilt der Durchschnitt, die Karte wird aus euren Wünschen ausgelost.':
      'Whoever is ready sends their wishes along. Difficulty is the average, the map is drawn from your wishes.',
    'Verlassen': 'Leave',
    'Allein geht es auch. Drück auf Bereit, dann geht es los.': 'You can also go alone. Press Ready to get going.',
    'Wieder verbunden': 'Reconnected',
    'in der Mitte': 'in the center',
    'auf dem linken Bunker': 'on the left bunker',
    'auf dem rechten Bunker': 'on the right bunker',
    'Verstärkung': 'Backup',
    'Verstärkung: noch einer muss rufen (F)': 'Backup: one more has to call (F)',
    '{} ist wieder da': '{} is back',
    '{} ist weg': '{} is gone',
    'Noch {n} s': '{} s left',
    'Wähl eine Verbesserung für dein Geschütz. Reparatur, Störsender, Generator, EMP-Spule, Kapselverstärker, Magnetfeld, Recycling, Abwehrfeld, Letzte Reserve, Verstärkte Zellen und Kondensator gelten für alle. Als Nächstes: {}.':
      'Pick an upgrade for your gun. Repair, Disruptor, Generator, EMP Coil, Capsule Booster, Magnetic Field, Recycling, Deflector Field, Last Reserve, Reinforced Cells and Capacitor apply to everyone. Up next: {}.',
    'Gewählt.': 'Picked.',
    'Wartet auf {}': 'Waiting for {}',
    'Gewählt. Wartet auf {}': 'Picked. Waiting for {}',
    'Stellung gehalten': 'Position held',
    '{n} Abschüsse, {n} %': '{} kills, {}%',
    'Die Runde zählt für dein Konto.': 'This round counts for your account.',
    'Für dein Konto zählt die Runde erst ab 10 eigenen Treffern.':
      'For your account, the round only counts from 10 hits of your own.',
    'Mit Konto zählt die Runde auch für die Bestenliste.':
      'With an account, the round also counts for the leaderboard.',
    'Ihr habt bis Welle {n} gehalten. Zusammen {n} Punkte.': 'You held until wave {}. {} points together.',
    'Jede Runde eine andere Karte. Ab Welle 4 und 8 verändert sie sich.':
      'A different map every round. It changes at waves 4 and 8.',
    'Dein Rekord hier: {n}.': 'Your record here: {}.',
    '{} Dein Rekord hier: {n}.': '{} Your record here: {}.',
    'Zufall': 'Random',
    'Fähigkeit': 'Ability',
    'Finger ziehen: zielen und feuern': 'Drag your finger: aim and fire',
    'Railgun: Knopf antippen, dann aufs Ziel drücken und loslassen':
      'Railgun: tap the button, then press on the target and release',
    'Maus': 'Mouse',
    'zielen': 'aim',
    'Halten': 'Hold',
    'feuern': 'fire',
    'kühlen': 'cool down',
    'Stellung halten': 'Hold the Line',
    'Drohnenwellen greifen die Basis an. Schieß sie ab, fang ihre Schüsse ab und lass das Rohr nicht überhitzen. Nach jeder Welle wählst du eine Verbesserung, jede fünfte bringt einen Boss.':
      'Waves of drones attack the base. Shoot them down, intercept their shots and don’t let the barrel overheat. After every wave you pick an upgrade, and every fifth one brings a boss.',
    'Einsatz starten': 'Start mission',
    'Zurück zum Trupp …': 'Back to the squad …',
    'bereit': 'ready',
    'wartet': 'waiting',
    'geschafft': 'done',
    'gesichert': 'safe',
    'offen': 'open',
    /* Verbesserungen und Bosse, zweiter Teil */
    'Bombenteppich! Fang ab, was du kannst.': 'Carpet bombing! Intercept what you can.',
    'Breitseite!': 'Broadside!',
    'Die Königin spuckt Säure!': 'The Queen spits acid!',
    'Sternensalve!': 'Star salvo!',
    'Der Träger kämpft ums Überleben!': 'The Carrier is fighting for survival!',
    'Der Kreuzer wird wütend: zwei Torpedos!': 'The cruiser is enraged: two torpedoes!',
    'Die Festung dreht auf und legt Minen!': 'The Fortress spins up and lays mines!',
    'Die Königin frisst ihren Schwarm und heilt sich!': 'The Queen eats her swarm and heals!',
    'Abgewehrt': 'Deflected',
    'Kritisch!': 'Critical!',
    'Letzte Reserve! Der Schild hält noch einmal.': 'Last Reserve! The shield holds one more time.',
    'Schwachstelle': 'Weak Spot',
    'Jeder fünfte Treffer ist kritisch: dreifacher Schaden': 'Every fifth hit is critical: triple damage',
    'Frostgeschosse': 'Frost Rounds',
    'Getroffene Drohnen fliegen und feuern 2 Sekunden lang halb so schnell':
      'Drones you hit fly and fire at half speed for 2 seconds',
    'Konterfeuer': 'Counterfire',
    'Jeder Schuss, den du abfängst, springt mit 2 Schaden auf die nächste Drohne über':
      'Every shot you intercept jumps to the nearest drone for 2 damage',
    'Großwildjäger': 'Big Game Hunter',
    '50 % mehr Schaden an Bossen und Kolossen': '50% more damage to bosses and Colossi',
    'Schwungrad': 'Flywheel',
    'Trifft ein Railgun-Schuss mindestens 3 Gegner, ist sie nach einer Sekunde wieder bereit':
      'If a Railgun shot hits at least 3 enemies, it is ready again after one second',
    'Magnetfeld': 'Magnetic Field',
    'Kapseln gehen nicht mehr verloren: Was unten ankommt, wird eingesammelt':
      'Capsules are never lost: whatever reaches the bottom is collected',
    'Recycling': 'Recycling',
    'Jeder zehnte Abschuss lädt den Schild um 3 auf': 'Every tenth kill recharges the shield by 3',
    'Abwehrfeld': 'Deflector Field',
    'Der erste Treffer jeder Welle prallt am Schild ab': 'The first hit of every wave bounces off the shield',
    'Letzte Reserve': 'Last Reserve',
    'Fällt der Schild auf null, springt er einmal auf 30 zurück':
      'If the shield drops to zero, it jumps back to 30 once',
    'Berserker': 'Berserker',
    'Unter halbem Schild schießt du 50 % schneller. Dafür heizt das Rohr immer 20 % mehr.':
      'Below half shield you fire 50% faster. In return, the barrel always heats 20% more.',
    'Überspannung': 'Overvoltage',
    'Die Railgun macht doppelten Schaden und lädt 30 % schneller. Dafür feuert das Rohr 25 % langsamer.':
      'The Railgun deals double damage and recharges 30% faster. In return, the barrel fires 25% slower.',
    'Nova': 'Nova',
    'Schwachstelle und Splitter werden eins: Kritische Treffer explodieren und treffen alles in der Nähe.':
      'Weak Spot and Shrapnel become one: critical hits explode and hit everything nearby.',
    'Phönix': 'Phoenix',
    'Letzte Reserve und dein Generator werden eins: Die Reserve kommt nach jedem Boss zurück und löst einen EMP aus.':
      'Last Reserve and your Generator become one: the reserve comes back after every boss and sets off an EMP.',
    'Sturmbrecher': 'Storm Breaker',
    'Großwildjäger und Schwungrad werden eins: Ein Railgun-Treffer lässt einen Boss 2,5 Sekunden lang verstummen.':
      'Big Game Hunter and Flywheel become one: a Railgun hit silences a boss for 2.5 seconds.',
    'Mit {}: {}': 'With {}: {}',
    'Neu auslosen': 'Reroll',
    'noch {n} Mal': '{} left',
    /* ---------- Fortnite ---------- */
    'Grau': 'Gray',
    'Grün': 'Green',
    'Blau': 'Blue',
    'Lila': 'Purple',
    'Gold': 'Gold',
    'Mythisch': 'Mythic',
    'Pistole': 'Pistol',
    'Sturmgewehr': 'Assault Rifle',
    'Schrotflinte': 'Shotgun',
    'Jagdgewehr': 'Hunting Rifle',
    'Königsblitz': 'King’s Bolt',
    'Wiese': 'Meadow',
    'Schnee': 'Snow',
    'Wüste': 'Desert',
    'Herbstwald': 'Autumn Forest',
    'Vulkan': 'Volcano',
    'Krumme Kreuzung': 'Crooked Crossing',
    'Spiegelsee': 'Mirror Lake',
    'Mühlenhof': 'Mill Farm',
    'Königsburg': 'King’s Castle',
    'Gletschergipfel': 'Glacier Peak',
    'Frostdorf': 'Frost Village',
    'Eissee': 'Ice Lake',
    'Kaktus-Canyon': 'Cactus Canyon',
    'Staubdepot': 'Dusty Depot',
    'Oase': 'Oasis',
    'Sägewerk': 'Sawmill',
    'Laublager': 'Leafy Camp',
    'Kürbishof': 'Pumpkin Farm',
    'Glutkrater': 'Ember Crater',
    'Ascheweiler': 'Ash Hamlet',
    'Leuchtturm': 'Lighthouse',
    'Hafen': 'Harbor',
    'Donnerspitze': 'Thunder Peak',
    'Wolkenhorn': 'Cloudhorn',
    'Sturm': 'Storm',
    'Am Boden! Kriech zu deinem Team.': 'You’re down! Crawl to your team.',
    '{} liegt am Boden': '{} is down',
    'Noch {n} Teams übrig': '{} teams left',
    'Noch {n} übrig': '{} left',
    'ist gegangen': 'left',
    'Euer Team gewinnt!': 'Your team wins!',
    'Letzter auf der Insel!': 'Last one on the island!',
    'Alle anderen sind raus, sogar RxttenKoenig. Die Insel gehört dir.':
      'Everyone else is out, even RxttenKoenig. The island is yours.',
    'Alle anderen sind raus.': 'Everyone else is out.',
    'Alle anderen sind raus. Nur RxttenKoenig sitzt noch in seiner Burg.':
      'Everyone else is out. Only RxttenKoenig is still sitting in his castle.',
    'Du hast RxttenKoenig besiegt. Respekt!': 'You defeated RxttenKoenig. Respect!',
    'RxttenKoenig hat seine Burg verteidigt.': 'RxttenKoenig defended his castle.',
    'Die Wachen der Königsburg waren schneller.': 'The guards of King’s Castle were faster.',
    'Ausgeschaltet von {}.': 'Eliminated by {}.',
    'Der Sturm war schneller.': 'The storm was faster.',
    'Aufgeholfen': 'Revives',
    'Zuschauen': 'Spectate',
    'Ausgeschaltet': 'Eliminated',
    'Überlebt': 'Survived',
    'Zur Lobby': 'Back to lobby',
    'Wache': 'Guard',
    'Platz {n} von {n}': 'Place {} of {}',
    'Tipp auf „Abspringen“': 'Tap “Jump”',
    'Leertaste: abspringen': 'Space: jump',
    'Der Sturm zieht sich zusammen': 'The storm is closing in',
    'RxttenKoenig ist wach!': 'RxttenKoenig is awake!',
    'RxttenKoenig wird wütend!': 'RxttenKoenig is getting angry!',
    'RxttenKoenig besiegt! Die Schatztruhe ist offen': 'RxttenKoenig defeated! The treasure chest is open',
    'Bester Platz: {n}, Siege: {n}': 'Best placement: {}, wins: {}',
    'RxttenKoenig besiegt: {n}': 'RxttenKoenig defeated: {}',
    'Bester Platz: {n}, Siege: {n}, RxttenKoenig besiegt: {n}':
      'Best placement: {}, wins: {}, RxttenKoenig defeated: {}',
    'Jemand': 'Someone',
    '{} hat RxttenKoenig besiegt': '{} defeated RxttenKoenig',
    'Königskrone! Mehr Tempo, und dein Schild lädt auf': 'King’s crown! More speed, and your shield recharges',
    '{} ({}) nehmen': 'Take {} ({})',
    'Verschlossen. Erst musst du RxttenKoenig besiegen.': 'Locked. You have to defeat RxttenKoenig first.',
    'Noch über dem Meer': 'Still over the sea',
    'Steuer deinen Landeplatz an': 'Steer to your landing spot',
    '+{n} Holz': '+{} wood',
    'Such eine Truhe. Bäume geben Holz.': 'Find a chest. Trees give wood.',
    'Du bist raus. Dein Team kämpft weiter.': 'You’re out. Your team fights on.',
    'Du siehst {}': 'You are watching {}',
    'die Insel': 'the island',
    '[Leertaste]': '[Space]',
    'Du siehst {} [Leertaste]': 'You are watching {} [Space]',
    'Leer': 'Empty',
    'Finale': 'Final',
    'Sturm in {n} s': 'Storm in {} s',
    'Sturm: {n} s': 'Storm: {} s',
    'übrig': 'left',
    'Holz': 'Wood',
    'Tippen zum Schließen': 'Tap to close',
    'M schließt die Karte': 'M closes the map',
    'Das Team von {} hat gewonnen.': '{}’s team won.',
    '{} ist als Letzter auf der Insel.': '{} is the last one on the island.',
    'Von euch ist keiner mehr übrig.': 'None of you are left.',
    'Runde vorbei': 'Round over',
    'Team mit Computern auffüllen': 'Fill team with bots',
    'Gegnerteams sind immer voll besetzt': 'Enemy teams are always full',
    'Links laufen, rechts halten zum Feuern, dazu Knöpfe für Sprint, Ducken und Zielen':
      'Move on the left, hold on the right to fire, plus buttons for sprint, crouch and aim',
    'Umschalt': 'Shift',
    'sprinten': 'sprint',
    'ducken, im Sprint rutschen': 'crouch, slide while sprinting',
    'umsehen und feuern': 'look around and fire',
    'Rechte Taste': 'Right button',
    'genau zielen': 'aim precisely',
    'Sprinten': 'Sprint',
    'Ducken': 'Crouch',
    'Zielen': 'Aim',
    'laufen': 'move',
    'zielen und feuern': 'aim and fire',
    'Wand bauen': 'build a wall',
    'bauen': 'build',
    'nehmen, aufhelfen': 'pick up, revive',
    'nehmen': 'pick up',
    'Waffe': 'weapon',
    'Teamgröße': 'Team size',
    'Letzte Insel': 'Last Island',
    '{n} springen ab, ein Team bleibt übrig. Spiel allein, im Duo, Trio oder Squad. Fünf Landschaften mit Bergen, Flüssen und Seen, Truhen, Holz und ein Sturm. In der Königsburg wartet RxttenKoenig. Wer ihn besiegt, bekommt die beste Beute der Insel.':
      '{} jump, one team remains. Play alone, in a Duo, Trio or Squad. Five landscapes with mountains, rivers and lakes, chests, wood and a storm. RxttenKoenig is waiting in King’s Castle. Whoever defeats him gets the best loot on the island.',
    'Spielen': 'Play',
    '(halten)': '(hold)',
    'Aufhelfen (halten)': 'Revive (hold)',
    'Aufhelfen': 'Revive',
    '{} aufhelfen': 'Revive {}',
    'Große Karte': 'Big map',
    'Abspringen': 'Jump',
    'Warteraum wird geöffnet …': 'Opening the waiting room …',
    /* ---------- Fortnite 3D ---------- */
    'Niedrig': 'Low',
    'Hoch': 'High',
    'Mittag': 'Noon',
    'Nachmittag': 'Afternoon',
    'Abendrot': 'Sunset',
    'Schließ den Browser ganz und starte ihn neu.': 'Close the browser completely and start it again.',
    'Ist der Blockierungsmodus an? Er schaltet WebGL ab. Du kannst diese Seite davon ausnehmen oder einfach in 2D spielen.':
      'Is Lockdown Mode on? It turns WebGL off. You can exclude this site or simply play in 2D.',
    'Sonst mach das neueste Softwareupdate und starte das Gerät neu.':
      'Otherwise install the latest software update and restart the device.',
    'Aktualisiere deinen Browser im Play Store.': 'Update your browser in the Play Store.',
    'Einstellungen → Allgemein → Leistung: Schalte die Hardwarebeschleunigung ein.':
      'Settings → General → Performance: turn on hardware acceleration.',
    'Einstellungen → System und Leistung: Schalte die Grafikbeschleunigung ein.':
      'Settings → System and performance: turn on graphics acceleration.',
    'Einstellungen → System: Schalte „Grafikbeschleunigung verwenden, falls verfügbar“ ein.':
      'Settings → System: turn on “Use graphics acceleration when available”.',
    'Schalte in den Einstellungen die Grafik- oder Hardwarebeschleunigung ein.':
      'Turn on graphics or hardware acceleration in the settings.',
    'Hilft das nicht: Öffne about:config und stell webgl.disabled auf false.':
      'If that doesn’t help: open about:config and set webgl.disabled to false.',
    'Auch eine Erweiterung oder strenger Datenschutz kann WebGL sperren.':
      'An extension or strict privacy settings can block WebGL too.',
    '3D läuft hier ohne Grafikkarte und wird wohl ruckeln.':
      '3D runs without a graphics card here and will probably stutter.',
    'Schließ andere Tabs und Programme, die viel Grafik brauchen.':
      'Close other tabs and programs that use a lot of graphics.',
    'Mach das neueste Systemupdate.': 'Install the latest system update.',
    'Am PC hilft oft ein neuer Grafiktreiber.': 'On a PC, a new graphics driver often helps.',
    'Dein Browser ist zu alt für 3D.': 'Your browser is too old for 3D.',
    '3D braucht mindestens iOS oder iPadOS 15, egal in welchem Browser.':
      '3D needs at least iOS or iPadOS 15, in any browser.',
    'Einstellungen → Allgemein → Softwareupdate.': 'Settings → General → Software Update.',
    '3D braucht mindestens Safari 15. Das kommt mit dem Softwareupdate in den Systemeinstellungen.':
      '3D needs at least Safari 15. It comes with the software update in System Settings.',
    'Oder nimm einen aktuellen Chrome oder Firefox.': 'Or use a current Chrome or Firefox.',
    'Aktualisiere deinen Browser oder nimm einen aktuellen Chrome, Edge oder Firefox.':
      'Update your browser or use a current Chrome, Edge or Firefox.',
    'Deine Grafikkarte oder ihr Treiber kann die Technik für 3D nicht (WebGL2).':
      'Your graphics card or its driver does not support the technology for 3D (WebGL2).',
    'Aktualisiere den Grafiktreiber.': 'Update the graphics driver.',
    'Hilft das nicht, ist die Grafik in diesem Gerät zu alt für 3D.':
      'If that doesn’t help, the graphics in this device are too old for 3D.',
    '3D ist in diesem Browser gesperrt oder ausgeschaltet (WebGL).':
      '3D is blocked or turned off in this browser (WebGL).',
    'In 2D spielst du ganz normal.': 'You can play in 2D as usual.',
    'So läuft 3D flüssig': 'How to make 3D run smoothly',
    'So bekommst du 3D': 'How to get 3D',
    'Seite neu laden': 'Reload page',
    'Grafik wird neu geladen …': 'Reloading graphics …',
    'Links laufen, rechts ziehen zum Umsehen, Knöpfe für Feuer, Sprung, Sprint, Ducken und Zielen':
      'Move on the left, drag on the right to look around, buttons for fire, jump, sprint, crouch and aim',
    'umsehen': 'look around',
    'Klick': 'Click',
    'Rechte Taste': 'Right button',
    'Leertaste': 'Space',
    'springen': 'jump',
    'Wand': 'wall',
    'Ansicht': 'View',
    'Grafik': 'Graphics',
    'Feuern': 'Fire',
    'Springen': 'Jump',
    '3D ließ sich in diesem Browser nicht starten': '3D could not be started in this browser',
    'Die Grafikkarte antwortet gerade nicht': 'The graphics card is not responding right now',
    '3D geht in diesem Browser nicht, du spielst in 2D.': '3D does not work in this browser, you are playing in 2D.',
    '3D ging schief, du spielst in 2D.': '3D failed, you are playing in 2D.',
    'Klick ins Bild, dann Leertaste: abspringen': 'Click into the picture, then Space: jump',
    'Sprung-Knopf öffnet den Gleiter': 'The jump button opens the glider',
    'Leertaste öffnet den Gleiter': 'Space opens the glider',
    'Fortnite steht jetzt auf 2D: verbinde dich neu, dann spielst du online in 2D.':
      'Fortnite is set to 2D now: reconnect to play online in 2D.',
    'Klick ins Bild, um zu zielen': 'Click into the picture to aim',
    'am Boden': 'down',
    '{n} ms · 1 % tief: {n}': '{} ms · 1% low: {}',
    '{n} ms · 1 % tief: {n} FPS': '{} ms · 1% low: {} FPS',
    '{n} Draw Calls · {n}k Dreiecke': '{} draw calls · {}k triangles',
    '{n}×{n} · {} (Auto)': '{}×{} · {} (Auto)',
    '{n}×{n} · {}': '{}×{} · {}',
    'Maustaste halten und ziehen: umsehen. Linke Taste feuert.':
      'Hold a mouse button and drag: look around. The left button fires.',
    /* ---------- Minecraft ---------- */
    'Verzaubere ein Werkzeug am Zaubertisch': 'Enchant a tool at the enchanting table',
    'Bau Enderaugen und finde mit ihnen die Festung': 'Craft eyes of ender and use them to find the stronghold',
    'Setz Augen in die Rahmen und geh durch das Endportal': 'Put eyes into the frames and step through the end portal',
    'Besiege den Enderdrachen': 'Defeat the ender dragon',
    'Unterwelt': 'Nether',
    'Das Ende': 'The End',
    'Abenteuer': 'Adventure',
    'Landleben': 'Husbandry',
    'Technik': 'Redstone and TNT',
    '{n} Fortschritte schon geschafft': '{} advancements already made',
    'Fortschritt: {}': 'Advancement made: {}',
    'Erfahrungsstufe {n}': 'Experience level {}',
    'Erfahrungsstufe': 'Experience level',
    'Das Ende. Der Drache ist fort, seine Insel bleibt.': 'The End. The dragon is gone, its island remains.',
    'Das Ende. Zerstör die Kristalle auf den Türmen, dann ist der Drache verwundbar.':
      'The End. Destroy the crystals on the towers to make the dragon vulnerable.',
    'Eine Insel weit draußen. Hier stehen verlassene Städte.': 'An island far out. Abandoned cities stand here.',
    'Wieder zu Hause.': 'Back home.',
    'Hier unten verdampft Wasser sofort.': 'Water evaporates instantly down here.',
    'Online bleibt Lava im Eimer, damit alle Bauten stehen bleiben.':
      'Online, lava stays in the bucket so that all builds stay standing.',
    'Hier unten zeigt das Auge nichts mehr an.': 'The eye shows nothing down here.',
    'Das Auge sinkt zu Boden. Die Festung liegt unter dir, noch {n} Blöcke tiefer.':
      'The eye sinks to the ground. The stronghold lies below you, {} blocks further down.',
    'Das Auge fliegt nach links, noch {n} Blöcke.': 'The eye flies to the left, {} blocks to go.',
    'Das Auge fliegt nach rechts, noch {n} Blöcke.': 'The eye flies to the right, {} blocks to go.',
    'Die Kristalle leuchten wieder. Der Drache kehrt zurück!': 'The crystals glow again. The dragon returns!',
    'Damit rufst du den besiegten Drachen zurück: Stell dich dafür im Ende an das Ausgangsportal.':
      'This brings back the defeated dragon: stand at the exit portal in the End to use it.',
    'In diesen Rahmen gehört ein Enderauge.': 'This frame needs an eye of ender.',
    'Das Endportal ist offen!': 'The end portal is open!',
    'Der Enderdrache ist besiegt!': 'The ender dragon is defeated!',
    'Das Portal nach Hause ist offen. Am Rand der Insel führt ein zweites zu den äußeren Inseln.':
      'The portal home is open. At the edge of the island a second one leads to the outer islands.',
    'Du hast noch kein Werkzeug, das sich verzaubern lässt.': 'You do not have a tool that can be enchanted yet.',
    'noch nicht verzaubert': 'not enchanted yet',
    'Stufe {}': 'Level {}',
    'Lapislazuli: {n}': 'Lapis lazuli: {}',
    'Bücherregale: {n} von 15': 'Bookshelves: {} of 15',
    'Hier geht nichts mehr': 'Nothing left to add here',
    'braucht Stufe {n}': 'needs level {}',
    'kostet 1 Stufe und 1 Lapislazuli': 'costs 1 level and 1 lapis lazuli',
    'kostet {n} Stufen und {n} Lapislazuli': 'costs {} levels and {} lapis lazuli',
    'Mehr Bücherregale rund um den Tisch bringen stärkere Verzauberungen. Erfahrung bekommst du durch Erze und Monster.':
      'More bookshelves around the table give stronger enchantments. You gain experience from ores and monsters.',
    'Zum Verzaubern musst du neben einem Zaubertisch stehen. Du baust ihn aus einem Buch, zwei Diamanten und vier Obsidian.':
      'To enchant, stand next to an enchanting table. You craft it from a book, two diamonds and four obsidian.',
    'Zum Abschleifen brauchst du einen Schleifstein neben dir.':
      'To remove enchantments you need a grindstone next to you.',
    'Verzauberungen abschleifen': 'Remove enchantments',
    'Geschafft': 'Done',
    'Offen': 'Open',
    'Bereich': 'Category',
    'Zaubern': 'Enchanting',
    'Fortschritte': 'Advancements',
    'Fortschritte: {n} von {n}': 'Advancements: {} of {}',
    'In dieser Welt geschafft: {n} von {n}': 'Done in this world: {} of {}',
    'Luft: {n} von 10': 'Air: {} of 10',
    'Eine endlose Welt mit 41 Landschaften und über 600 Blöcken. Fäll Bäume, verzaubere dein Werkzeug, bau Schaltungen und besiege den Enderdrachen.':
      'An endless world with 41 biomes and more than 600 blocks. Chop trees, enchant your tools, build circuits and defeat the ender dragon.',
    'Inventar: Bretter herstellen': 'Inventory: craft planks',
    'Bau eine Werkbank und stell sie auf': 'Craft a crafting table and place it',
    'Finde 4 Eisenerz': 'Find 4 iron ore',
    'Bau einen Ofen und schmilz Eisen': 'Craft a furnace and smelt iron',
    'Finde 3 Kristalle tief im Schiefer': 'Find 3 crystals deep in the slate',
    'Finde einen Diamanten': 'Find a diamond',
    'Bau einen Amboss und eine Diamantspitzhacke': 'Craft an anvil and a diamond pickaxe',
    'Grab dich bis in die Unterwelt': 'Dig down to the Nether',
    'Besiege eine Lohe': 'Defeat a blaze',
    'Schmilz antiken Schrott zu Netherit': 'Smelt ancient debris into netherite',
    'Bau einen Wächteraltar und tippe ihn in der Unterwelt an': 'Craft a warden altar and tap it in the Nether',
    'Besiege den Wächter': 'Defeat the Warden',
    'Du wachst in deinem Bett auf. Deine Sachen hast du noch.': 'You wake up in your bed. You still have your stuff.',
    'Knochenmehl lässt Setzlinge und Weizen wachsen.': 'Bone meal makes saplings and wheat grow.',
    'Du bist schon ganz gesund.': 'You are already at full health.',
    'Das wächst nur auf Erde oder Gras.': 'That only grows on dirt or grass.',
    'Guten Morgen! Hier wachst du ab jetzt auch wieder auf.': 'Good morning! From now on you also wake up here.',
    'Hier wachst du ab jetzt wieder auf.': 'From now on you wake up here.',
    'Der Altar schweigt. Er gehört in die Unterwelt.': 'The altar stays silent. It belongs in the Nether.',
    'Im Kreativmodus kommt kein Wächter.': 'The Warden does not come in creative mode.',
    'Online zündet kein TNT, damit alle Bauten stehen bleiben.':
      'TNT does not go off online, so that all builds stay standing.',
    'Der Wächter ist erwacht!': 'The Warden has awoken!',
    'Der Wächter ist besiegt!': 'The Warden is defeated!',
    'Entdeckt: {}': 'Discovered: {}',
    'Das war der erste Teil. Weiter unten warten Diamanten, die Unterwelt und der Wächter. Deine Welt ist gespeichert.':
      'That was part one. Further down, diamonds, the Nether and the Warden are waiting. Your world is saved.',
    '{n} von {n} Herzen': '{} of {} hearts',
    'Die Welt wird geladen …': 'The world is loading …',
    'Die Online-Welt ist voll. Neue Stellen lassen sich gerade nicht mehr verändern.':
      'The online world is full. New spots cannot be changed right now.',
    'Alles': 'Everything',
    'Werkzeug': 'Tools',
    'Nützliches': 'Useful',
    'Licht': 'Light',
    'Farben': 'Colors',
    'Natur': 'Nature',
    'Pflanzen': 'Plants',
    'Schätze': 'Treasures',
    'Material': 'Materials',
    'So oft es geht': 'As many as possible',
    'Dazu gibt es kein Rezept.': 'There is no recipe for that.',
    '{n} weitere: such danach oder wähl eine Kategorie.': '{} more: search for them or pick a category.',
    'Nichts gefunden.': 'Nothing found.',
    'Noch leer. Bau Blöcke ab, dann liegen sie hier.': 'Still empty. Mine some blocks and they show up here.',
    'Alle Blöcke': 'All blocks',
    'Handwerk': 'Crafting',
    'Inventar': 'Inventory',
    'keine Werkstatt': 'no workshop',
    'In der Nähe': 'Nearby',
    'Für manches brauchst du Werkbank, Ofen oder Amboss neben dir.':
      'Some things need a crafting table, furnace or anvil next to you.',
    'Wähl unten einen Platz in deiner Leiste, dann tippe an, was hineinsoll.':
      'Pick a slot in your bar below, then tap what should go in it.',
    'Platz {n}: {}': 'Slot {}: {}',
    'Keine Spitzhacke': 'No pickaxe',
    'Keine Axt': 'No axe',
    'Keine Schaufel': 'No shovel',
    'Kein Schwert': 'No sword',
    'Keine Rüstung': 'No armor',
    'Leiste': 'Bar',
    'Suchen': 'Search',
    'Kategorie': 'Category',
    'Neue Welt': 'New world',
    'Welt {n}': 'World {}',
    'Meine Welt': 'My World',
    'Löschen': 'Delete',
    'Speichern': 'Save',
    'Meine Welten': 'My worlds',
    'Saat (darf leer bleiben)': 'Seed (can stay empty)',
    'zufällig': 'random',
    'Aus derselben Saat entsteht immer dieselbe Landschaft.': 'The same seed always creates the same landscape.',
    'Umbenennen': 'Rename',
    'Als Datei sichern': 'Save as file',
    'Hier ist noch keine Welt.': 'There is no world here yet.',
    'Welten liegen nur in diesem Browser. Als Datei kannst du sie aufheben oder auf ein anderes Gerät mitnehmen.':
      'Worlds are stored only in this browser. As a file you can keep them or take them to another device.',
    'Welt aus Datei laden': 'Load world from file',
    'Das ist keine Welt aus diesem Spiel.': 'That is not a world from this game.',
    'Dafür ist im Speicher deines Browsers kein Platz mehr. Lösch erst eine alte Welt.':
      'There is no room left in your browser’s storage. Delete an old world first.',
    'Speichern ging nicht: Der Speicher deines Browsers ist voll. Lösch eine alte Welt oder sichere diese als Datei.':
      'Could not save: your browser’s storage is full. Delete an old world or save this one as a file.',
    'Diese Welt lässt sich nicht mehr öffnen.': 'This world can no longer be opened.',
    'Welt speichern': 'Save world',
    'Wirklich löschen?': 'Really delete?',
    'Gespeichert': 'Saved',
    'Speichern ging nicht': 'Saving failed',
    'Eine endlose Welt mit über {n} Landschaften und {n} Blöcken. Fäll Bäume, bau Werkzeug, grab dich bis in die Unterwelt. Oder bau einfach drauflos.':
      'An endless world with over {} biomes and {} blocks. Chop trees, craft tools, dig down to the Nether. Or just start building.',
    'Runter': 'Down',
    '+{n} {}': '{} {}',
    'Laubboden': 'Leafy Soil',
    'Erde': 'Dirt',
    'Stein': 'Stone',
    'Schiefer': 'Slate',
    'Stamm': 'Log',
    'Laub': 'Leaves',
    'Bretter': 'Planks',
    'Kohle': 'Coal',
    'Eisen': 'Iron',
    'Kristall': 'Crystal',
    'Fackel': 'Torch',
    'Urgestein': 'Bedrock',
    'Hand': 'Hand',
    'Holzspitzhacke': 'Wooden Pickaxe',
    'Steinspitzhacke': 'Stone Pickaxe',
    'Eisenspitzhacke': 'Iron Pickaxe',
    'Fälle einen Baum: 3 Stämme': 'Chop a tree: 3 logs',
    'Werkbank: Holzspitzhacke bauen': 'Crafting table: craft a wooden pickaxe',
    'Sammle 8 Steine': 'Collect 8 stone',
    'Werkbank: Steinspitzhacke bauen': 'Crafting table: craft a stone pickaxe',
    'Finde Kohle und bau Fackeln': 'Find coal and craft torches',
    'Werkbank: Eisenspitzhacke bauen': 'Crafting table: craft an iron pickaxe',
    'Zurück am Start. Deine Sachen hast du noch.': 'Back at the start. You still have your stuff.',
    'Der Startplatz bleibt frei, damit alle gut ankommen.':
      'The starting spot stays clear, so everyone arrives safely.',
    'Ziel erreicht': 'Goal reached',
    'Alle Ziele geschafft!': 'All goals complete!',
    'Geschafft! Bau, was du willst.': 'Done! Build whatever you like.',
    'Kreativmodus: alles da, du kannst fliegen.': 'Creative mode: everything is there, and you can fly.',
    'Drei Kristalle gefunden!': 'Three crystals found!',
    'Deine Zeit': 'Your time',
    'Bestzeit': 'Best time',
    'Bestzeit: {}': 'Best time: {}',
    '{}: dafür brauchst du eine {}': '{}: you need a {} for that',
    'Weiterbauen': 'Keep building',
    'Hauptmenü': 'Main menu',
    'Werkbank': 'Crafting table',
    'Zurück ins Spiel': 'Back to the game',
    'Das ist kein Skin. Nimm eine PNG-Datei mit 64 × 64 Pixeln oder einen HD-Skin.':
      'That is not a skin. Use a PNG file with 64 × 64 pixels or an HD skin.',
    '{n} andere sind gerade in der Welt': '{} others are in the world right now',
    '{} ist gerade in der Welt': '{} is in the world right now',
    'Noch ist keiner da. Die Welt bleibt für alle gespeichert.':
      'Nobody is here yet. The world stays saved for everyone.',
    '{} ist dazugekommen': '{} joined',
    '{} ist gegangen': '{} left',
    'Block halten: abbauen. Leeres Feld tippen: setzen.': 'Hold a block: mine. Tap an empty spot: place.',
    'laufen, springen': 'move, jump',
    'abbauen': 'mine',
    'setzen': 'place',
    'Rechtsklick': 'Right click',
    /* ---------- Minecraft: eigene Dateien und Texturpakete ---------- */
    'zu groß': 'too big',
    'keine jar-Datei': 'not a jar file',
    'kaputte jar-Datei': 'broken jar file',
    'kein PNG': 'not a PNG',
    'Bild zu groß': 'picture too big',
    'In dieser Datei ist kein Texturpaket für die Java Edition.':
      'This file does not contain a texture pack for the Java Edition.',
    'In diesem Paket ist nichts, was es hier gibt.': 'Nothing in this pack exists here.',
    'In diesem Ordner ist kein Minecraft (Java Edition).': 'There is no Minecraft (Java Edition) in this folder.',
    'Suche die neueste Fassung …': 'Looking for the newest version …',
    'Keine Spieldatei gefunden. Einmal Minecraft starten, dann ist sie da.':
      'No game file found. Start Minecraft once and it will be there.',
    'Lese Texturen aus {} …': 'Reading textures from {} …',
    'Lese Klänge …': 'Reading sounds …',
    'Du hast Minecraft (Java Edition)? Dann spiel hier mit seinen Texturen und Klängen.':
      'Do you have Minecraft (Java Edition)? Then play here with its textures and sounds.',
    'Die Texturen aus deinem Minecraft holst du am Computer. Texturpakete gehen auch hier.':
      'You can only get the textures from your Minecraft on a computer. Texture packs work here too.',
    'Neues Land': 'New land',
    'Diese Welt stammt aus einer früheren Fassung. Rund um deine Bauten bleibt alles, wie es ist. Weiter draußen entsteht neues Land, auch dort, wo du schon warst, aber nichts gebaut hast. Das lässt sich nicht rückgängig machen.':
      'This world comes from an earlier version. Everything around your buildings stays as it is. Further out there will be new land, even where you have been but built nothing. This can’t be undone.',
    'Sichern und öffnen': 'Back up and open',
    'Ohne Sicherung öffnen': 'Open without a backup',
    'Rund um alle Bauten ist alles wie vorher. Weiter draußen gibt es neues Land.':
      'Everything around all buildings is as before. Further out there is new land.',
    'Texturen aus Minecraft holen': 'Get textures from Minecraft',
    'Texturen und Klänge aus deinem Minecraft': 'Textures and sounds from your Minecraft',
    'Minecraft-Ordner wählen': 'Choose Minecraft folder',
    'Der Knopf kopiert diesen Ort:': 'The button copies this location:',
    'Klick im Fenster oben in die Adresszeile, füg den Ort mit Strg + V ein und drück die Eingabetaste.':
      'In the window, click the address bar at the top, paste the location with Ctrl + V and press Enter.',
    'Drück im Fenster ⌘ + Umschalt + G, füg den Ort mit ⌘ + V ein und drück die Eingabetaste.':
      'In the window, press ⌘ + Shift + G, paste the location with ⌘ + V and press Enter.',
    'Drück im Fenster Strg + L, füg den Ort mit Strg + V ein und drück die Eingabetaste.':
      'In the window, press Ctrl + L, paste the location with Ctrl + V and press Enter.',
    'Bestätige die Auswahl. Der Browser nennt das vielleicht „hochladen“, die Dateien bleiben aber bei dir.':
      'Confirm your choice. The browser may call this “upload”, but the files stay with you.',
    'In dieser Datei ist kein Minecraft (Java Edition).': 'There is no Minecraft (Java Edition) in this file.',
    'Zieh Texturpakete (.zip) auf die Seite oder lade sie unten.':
      'Drag texture packs (.zip) onto the page or load them below.',
    'Ging nicht: Zieh einen Minecraft-Ordner oder ein Texturpaket (.zip) auf die Seite.':
      'That did not work: drag a Minecraft folder or a texture pack (.zip) onto the page.',
    'Speichern ging nicht, nach dem Neuladen sind die Pakete weg.':
      'Saving did not work. The packs will be gone after a reload.',
    'Minecraft {}: {n} Texturen, {n} Klänge': 'Minecraft {}: {} textures, {} sounds',
    'Darin war nichts zu finden.': 'Nothing was found in there.',
    'Ging nicht: {}': 'That did not work: {}',
    'Lese {} …': 'Reading {} …',
    'Lese {} … {n} %': 'Reading {} … {}%',
    'Es gehen höchstens {n} Pakete, entfern erst eins.': 'You can have at most {} packs, remove one first.',
    '{} geladen.': '{} loaded.',
    '{} ging nicht: {}': '{} did not work: {}',
    'Paket': 'Pack',
    'Himmel': 'Sky',
    'Schrift': 'Font',
    'Oberfläche': 'Interface',
    '{n} Klänge': '{} sounds',
    'nach oben': 'move up',
    'nach unten': 'move down',
    'einschalten': 'switch on',
    'ausschalten': 'switch off',
    'entfernen': 'remove',
    '{} nach oben': 'Move {} up',
    '{} nach unten': 'Move {} down',
    '{} einschalten': 'Switch on {}',
    '{} ausschalten': 'Switch off {}',
    'Liegt immer ganz unten.': 'Always at the very bottom.',
    'Unsere Texturen': 'Our textures',
    'Unsere': 'Ours',
    'Texturpakete': 'Texture packs',
    'Verfügbar': 'Available',
    'Ausgewählt': 'Selected',
    'Paket hinzufügen': 'Add pack',
    'Fertig': 'Done',
    'Texturen': 'Textures',
    'Klänge': 'Sounds',
    'Unsere Texturen als Paket': 'Our textures as a pack',
    'Die Texturen aus Meine Kraft': 'The textures from Justus’ mini game',
    'Gespeichert. Leg die Datei in den Ordner „resourcepacks“ von Minecraft.':
      'Saved. Put the file into Minecraft’s “resourcepacks” folder.',
    'Texturpakete: {n} an': 'Texture packs: {} on',
    'Minecraft-Dateien entfernen': 'Remove Minecraft files',
    'Meine Kraft': 'Minecraft',
    'Links': 'Left',
    'Rechts': 'Right',
    'Ziel': 'Goal',
    'Tiefe': 'Depth',
    'Tiefe {n}': 'Depth {}',
    'Tiefe: {n}': 'Depth: {}',
    '{} {n}/{n}': '{} {}/{}',
  };
  const ZAHL = '([+-]?\\d+(?:[.,:]\\d+)*|–)',
    MONAT = '(Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)';
  const genau = new Map(), muster = [];
  for (const k in EN) {
    if (!k.includes('{')) {
      genau.set(k, EN[k]);
      continue;
    }
    const q = k
      .replace(/[.*+?^$()|[\]\\\/]/g, '\\$&')
      .replace(/\{n\}/g, ZAHL)
      .replace(/\{m\}/g, MONAT)
      .replace(/\{\}/g, '(.+?)');
    muster.push([k.replace(/\{.?\}/g, '').length, new RegExp('^' + q + '$'), EN[k]]);
  }
  muster.sort((a, b) => b[0] - a[0]); // das genaueste Muster zuerst
  /* 1.119 wird 1,119 und 5,7 wird 5.7; „70 %“ wird „70%“ */
  const zahlen = s =>
    s
      .replace(/\d{1,3}(?:\.\d{3})+(?:,\d+)?(?!\d)|\d+,\d+/g, x => x.replace(/[.,]/g, c => (c === '.' ? ',' : '.')))
      .replace(/(\d) %/g, '$1%');
  function fund(k, tief) {
    const g = genau.get(k);
    if (g !== undefined) return g;
    for (const [, re, en] of muster) {
      const m = re.exec(k);
      if (!m) continue;
      let i = 0;
      return en.replace(/\{(\d?)\}/g, (_, z) => satz(m[z ? +z : ++i], tief + 1));
    }
  }
  /* Der ganze Text, sonst seine Sätze, sonst deren Teile */
  const TEILER = [/([.!?] )/, /(: | · )/, /(, )/];
  function satz(k, tief) {
    const f = tief < 9 ? fund(k, tief) : undefined;
    if (f !== undefined) return f;
    const e = k.slice(-1), o = /[.!?:,]/.test(e) && fund(k.slice(0, -1), tief + 1);
    if (o) return o + e;
    for (const q of tief < 9 ? TEILER : []) {
      const t = k.split(q);
      if (t.length < 2) continue;
      let r = '';
      for (let i = 0; i < t.length; i += 2) {
        const z = t[i + 1] || '', p = z.trim(), mit = q === TEILER[0] && p && fund(t[i] + p, tief + 1);
        r += mit ? mit + z.slice(1) : satz(t[i], tief + 1) + z;
      }
      return r;
    }
    return zahlen(k);
  }
  let an = false, merk = new Map();
  function t(s) {
    if (!an || typeof s !== 'string') return s;
    const m = merk.get(s);
    if (m !== undefined) return m;
    // v: „. Deine Runden …“ hinter einem fetten Namen
    const v = s.match(/^(?:[.,:·](?=\s)|\s)*/)[0],
      k = s.slice(v.length).replace(/\s+/g, ' ').trim(),
      x = /[a-zäöüß]|\d[.,]\d|\d %/i.test(k) ? satz(k, 0) : k,
      r = x === k ? s : v + x + s.match(/\s*$/)[0];
    if (merk.size > 5000) merk.clear();
    merk.set(s, r);
    return r;
  }

  /* ---------- Dokument: n.de merkt sich den deutschen Text, damit das Umschalten zurück ohne Neuladen geht ----------
     */
  const ATTR = ['aria-label', 'placeholder', 'title', 'alt'],
    zu = e => !e || e.closest('script,style,textarea,[translate=no]');
  // shortcut: heißt jemand wie ein Eintrag der Liste, steht der Name im Spiel übersetzt da; eigene Klammern um Namen,
  // falls das je stört
  function wort(n) {
    if (n.en !== undefined && n.en === n.data) return;
    n.de = n.en = undefined;
    if (zu(n.parentElement)) return;
    const d = n.data, e = t(d);
    if (e !== d) {
      n.de = d;
      n.en = e;
      n.data = e;
    }
  }
  function attr(e, a) {
    const v = e.getAttribute(a), m = (e.deA = e.deA || {});
    if (v === null || (m[a] && m[a][1] === v)) return;
    delete m[a];
    if (zu(e)) return;
    const x = t(v);
    if (x !== v) {
      m[a] = [v, x];
      e.setAttribute(a, x);
    }
  }
  function geh(n) {
    if (n.nodeType === 3) return wort(n);
    if (n.nodeType !== 1) return;
    for (const a of ATTR) if (n.hasAttribute(a)) attr(n, a);
    for (const c of n.childNodes) geh(c);
  }
  function heim(n) {
    if (n.nodeType === 3) {
      if (n.de !== undefined && n.en === n.data) n.data = n.de;
      n.de = n.en = undefined;
      return;
    }
    if (n.nodeType !== 1) return;
    for (const a in n.deA || {}) if (n.getAttribute(a) === n.deA[a][1]) n.setAttribute(a, n.deA[a][0]);
    n.deA = undefined;
    for (const c of n.childNodes) heim(c);
  }
  const wache = new MutationObserver(l => {
    for (const m of l)
      if (m.type === 'childList') m.addedNodes.forEach(geh);
      else if (m.type === 'characterData') wort(m.target);
      else attr(m.target, m.attributeName);
  });

  /* ---------- Zeichenfläche ---------- */
  const C = CanvasRenderingContext2D.prototype;
  for (const f of ['fillText', 'strokeText', 'measureText']) {
    const alt = C[f];
    C[f] = function (s, ...r) {
      return alt.call(this, t(s), ...r);
    };
  }

  const KEY = 'was-justus-zockt-sprache', W = document.documentElement;
  function setze(l) {
    const neu = l === 'en';
    if (neu === an) return;
    wache.disconnect();
    W.lang = neu ? 'en' : 'de';
    if (neu) {
      an = true;
      geh(W);
      wache.observe(W, {
        childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR,
      });
    } else {
      an = false;
      heim(W);
    }
    document.querySelectorAll('#sprache button').forEach(b => b.setAttribute('aria-pressed', b.lang === W.lang));
    // vorgemalte Bilder mit Text neu malen
    dispatchEvent(new Event('resize'));
  }
  let start = 'de';
  try {
    start = localStorage.getItem(KEY) || 'de';
  } catch (e) {}
  setze(start);
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('#sprache button');
    if (!b) return;
    setze(b.lang);
    try {
      localStorage.setItem(KEY, W.lang);
    } catch (_) {}
  });
  /* Namen, die in ihrer eigenen Datei zweisprachig stehen (Minecraft: mcwelt.js) */
  const dazu = (de, en) => {
    if (!genau.has(de)) {
      genau.set(de, en);
      merk.clear();
    }
  };
  return { t, dazu };
})();
