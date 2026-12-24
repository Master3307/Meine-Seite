'use strict';
/* Konten, Freunde und Bestenliste: Was gespeichert ist, muss auch nach dem Umbau noch gelten. */
const test = require('node:test');
const assert = require('node:assert');
const { server, abdruck, vergleiche } = require('./werkzeug.js');

/* Eine Anfrage wie von der Seite. Passwörter rechnet sonst das Mac-Programm, hier kommt das Ergebnis sofort */
function frag(s, was, von = 'a') {
  s.TEST.rechnet = null;
  s.dienst.konto(1, JSON.stringify(was), von);
  while (s.TEST.rechnet) {
    const [id, h] = s.TEST.rechnet;
    s.TEST.rechnet = null;
    s.dienst.kontoFertig(id, h);
  }
  const [, code, text] = s.TEST.antworten.pop();
  return { code, ...JSON.parse(text) };
}
const wort = name => 'nur-im-test-' + name;
const RUNDEN = {
  bf: {
    zeit: 200, lv: 1, welle: 7, punkte: 5200, abschuesse: 60, schuesse: 400, treffer: 210, karte: 2, fa: 1, faN: 4,
    traeger: 1,
  },
  fn: { zeit: 240, m: 2, von: 48, platz: 1, lv: 1, k: 6, dmg: 900, truhen: 5, hilfen: 1, boss: 1 },
  mc: {
    zeit: 280, abgebaut: 120, gebaut: 40, holz: 20, kohle: 6, eisen: 3, besiegt: 2, truhen: 1, tiefe: 30, weg: 500,
    bio: 7, ziele: 4,
  },
};

test('Konto anlegen, Runden zählen, Server neu starten, wieder anmelden', () => {
  const s = server({ saat: 61 }), zeilen = [];
  const anna = frag(s, { a: 'neu', n: 'Anna', p: wort('Anna') }, 'a'),
    ben = frag(s, { a: 'neu', n: 'Ben', p: wort('Ben') }, 'b');
  assert.deepEqual([anna.code, ben.code], [201, 201]);
  assert.equal(frag(s, { a: 'neu', n: 'anna', p: wort('Anna') }, 'c').code, 409, 'derselbe Name geht nur einmal');
  assert.equal(frag(s, { a: 'an', n: 'Anna', p: 'falsch-falsch' }).code, 401);
  for (const [spiel, r] of Object.entries(RUNDEN)) {
    const los = frag(s, { a: 'los', t: anna.t, s: spiel });
    s.weiter(300000);
    const a = frag(s, { a: 'lauf', t: anna.t, s: spiel, k: los.k, r });
    assert.equal(a.code, 200, a.f);
    zeilen.push(`${spiel}: ${a.code} ${abdruck([a.w, a.e, a.neu])} neu ${(a.neu || []).join(' ')}`);
  }
  frag(s, { a: 'freund', t: anna.t, n: 'Ben' });
  const f = frag(s, { a: 'freund', t: ben.t, n: 'Anna' });
  zeilen.push(`Freunde von Ben: ${abdruck(f)}`);
  s.weiter(600000);
  s.dienst.pflege();
  zeilen.push(`Bestenliste: ${abdruck(JSON.parse(s.dienst.rangliste()).spiele)}`);
  s.dienst.ende();
  assert.ok(!Object.values(s.TEST.dateien).some(t => t.includes(anna.t)), 'der Anmeldeschlüssel steht in keiner Datei');
  for (const n of Object.keys(s.TEST.dateien).sort()) zeilen.push(`Datei ${n}: ${abdruck(s.TEST.dateien[n])}`);

  /* Neuer Server mit den gespeicherten Dateien */
  const n = server({ saat: 62, dateien: { ...s.TEST.dateien } });
  const ich = frag(n, { a: 'ich', t: anna.t }), an = frag(n, { a: 'an', n: 'Anna', p: wort('Anna') });
  assert.deepEqual([ich.code, an.code, ich.n], [200, 200, 'Anna'], 'Anmeldung und Passwort gelten weiter');
  assert.equal(abdruck(ich.w), abdruck(an.w));
  zeilen.push(`Nach dem Neustart: ${abdruck([ich.w, ich.e])} Freunde ${abdruck(frag(n, { a: 'freunde', t: anna.t }))}`);
  assert.deepEqual([...s.TEST.fehler, ...n.TEST.fehler], []);
  vergleiche('konten', zeilen);
});
