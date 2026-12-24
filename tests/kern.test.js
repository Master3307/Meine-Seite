'use strict';
/* Der Stamm für sich: Was alle drei Spiele, die Seite und der Server benutzen, muss an den Rändern stimmen. */
const test = require('node:test');
const assert = require('node:assert');
const { seite, server } = require('./werkzeug.js');

test('Zufall aus einer Saat: gleiche Zahl, gleiche Folge, auf Seite und Server', () => {
  const folge = r => r.js('(() => { const R = zufall(-7); return [R(), R.r(3, 9), R.i(), R.p([1, 2, 3])].join(); })()');
  assert.equal(folge(seite()), folge(server()));
  assert.equal(seite().js("saatAus('bf-tag-2026-12-21')"), server().js("saatAus('bf-tag-2026-12-21')"));
});

test('Zwischen zwei Meldungen: davor, danach und der Anteil dazwischen', () => {
  const r = server(), z = T => JSON.parse(r.js(`JSON.stringify(zwischen([[1, 'a'], [2, 'b'], [4, 'c']], ${T}))`));
  assert.deepEqual(z(3), [[2, 'b'], [4, 'c'], 0.5]);
  assert.deepEqual(z(0), [[1, 'a'], [2, 'b'], 0], 'vor der ersten Meldung bleibt es bei der ersten');
  assert.deepEqual(z(9), [[4, 'c'], null, 0], 'nach der letzten bleibt es bei der letzten');
});

test('Speicher: lege löscht bei null und meldet, wenn der Speicher voll ist', () => {
  const r = seite();
  assert.ok(r.js("lege('probe', { a: 1 })"));
  assert.equal(r.js("load('probe').a"), 1);
  assert.ok(r.js("lege('probe', null)"));
  assert.ok(!r.TEST.speicher.has('probe'), 'Ein Anmeldeschlüssel darf nach dem Abmelden nicht liegen bleiben');
  r.js("localStorage.setItem = () => { throw new Error('voll'); }");
  assert.equal(r.js("lege('probe', 1)"), false);
});

test('Spitznamen: nur Buchstaben, Ziffern und _ . -, höchstens 14 Zeichen', () => {
  const r = server();
  assert.equal(r.js("nameSauber('  <b>Zoë</b>   der  Große! ')"), 'bZoëb der Groß');
  assert.equal(r.js("nameSauber('<>&')"), '');
  assert.equal(r.js(`esc('<a href="x">\\'&')`), '&#60;a href=&#34;x&#34;&#62;&#39;&#38;');
});

test('Vorrat: kurzer Schub, dann nur noch die Rate, und die Rate lässt sich ändern', () => {
  const r = server();
  r.js('var V = dienst.vorrat(3, 1)');
  const nimm = () => r.js('V.nimm()');
  assert.deepEqual([nimm(), nimm(), nimm(), nimm()], [true, true, true, false]);
  r.weiter(1000);
  assert.deepEqual([r.js('V.kann()'), nimm(), nimm()], [true, true, false]);
  r.js('V.r = 2');
  r.weiter(1000);
  assert.deepEqual([nimm(), nimm(), nimm()], [true, true, false]);
});
