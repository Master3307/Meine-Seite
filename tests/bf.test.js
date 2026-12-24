'use strict';
/* „Stellung halten“ allein: Runden auf allen sechs Karten mit allen Fähigkeiten, ein langer Lauf bis zu allen Bossen
   und der Tages-Einsatz. Gespielt wird über Maus und Tasten der Seite. */
const test = require('node:test');
const { seite, zeile, vergleiche } = require('./werkzeug.js');
const { bf } = require('./mensch.js');

/* halte: So weit wird der Schild jedes Mal wieder aufgefüllt, bis eine Minute vor Schluss. So sieht der Test auch
   spätere Wellen */
function runde({ saat, karte = 0, faehigkeit = 0, stufe = 1, art = 'start', sekunden = 180, halte = 0, takt = 20 }) {
  const r = seite({ welt: 'bf', saat, stand: { bfK: karte, bfF: faehigkeit, lvl: { bf: stufe, fn: 1 } } });
  const { spiel: G, ST } = r, zeilen = [], dt = 1 / 30, knopf = r.js('document').getElementById('menu');
  G.act(art, knopf);
  for (let i = 0; i <= sekunden * 30; i++) {
    const g = G.regeln.g, aus = ST.mode === 'over';
    if (i % (takt * 30) === 0 || aus) {
      const malen = i % (takt * 60) === 0 && !aus ? () => G.draw(ST.c) : null;
      zeilen.push(zeile(r, `${String((i / 30) | 0).padStart(3)} s ${bf.kurz(g)}`, bf.stand(g), malen));
    }
    if (aus) break;
    if (ST.mode === 'pick') {
      if (i % 40 === 0) G.pickKey('Digit4');
      else if (i % 20 === 0) G.pickKey('Digit' + (1 + ((i / 20) % 3)));
    } else bf.schuetze(r, g, i);
    if (g.hp < halte && i < (sekunden - 60) * 30) g.hp = halte;
    r.weiter(1000 / 30);
    if (ST.mode === 'play') G.update(dt);
    else G.idle(dt);
  }
  if (r.TEST.fehler.length) throw new Error(r.TEST.fehler.join('\n'));
  return zeilen;
}

for (let k = 0; k < 6; k++)
  test(`Battlefront: Karte ${k + 1} mit Fähigkeit ${k + 1}`, () =>
    vergleiche(
      'bf-karte-' + (k + 1),
      runde({ saat: 100 + k, karte: k, faehigkeit: k, stufe: k % 3, sekunden: 330, halte: 50 })
    ));
test('Battlefront: langer Lauf durch alle Bosse', () =>
  vergleiche('bf-bosse', runde({ saat: 42, karte: 2, faehigkeit: 1, sekunden: 1500, halte: 70, takt: 60 })));
test('Battlefront: Tages-Einsatz', () =>
  vergleiche('bf-tag', runde({ saat: 5, art: 'tag', sekunden: 900, halte: 50, takt: 30 })));
