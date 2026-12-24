'use strict';
/* Lässt sich alles laden, und passen die Listen zusammen? index.html, server.swift und einrichten.sh nennen dieselben
   Dateien,
   Seite und Server sprechen dieselbe Fassung. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs'), path = require('node:path');
const { WURZEL, SEITE, SERVER, ort, lies, seite, server, abdruck } = require('./werkzeug.js');
const { knopf, fn } = require('./mensch.js');

for (const [welt, name] of [['bf', 'Battlefront'], ['fn', 'Letzte Insel'], ['mc', 'Minecraft']])
  test(`Die Seite lädt und zeigt das Menü von ${name}`, () => {
    const r = seite({ welt });
    r.weiter(500);
    assert.deepEqual(r.TEST.fehler, []);
    assert.match(r.js('document').getElementById('menu').innerHTML, /<h2>/);
  });

test('Der Server lädt ohne Bild, Ton und Seite und meldet sich', () => {
  const r = server(), { v, ...spieler } = JSON.parse(r.dienst.status());
  assert.deepEqual(r.TEST.fehler, []);
  assert.deepEqual(spieler, { fn: 0, f3: 0, mc: 0, bf: 0 });
  assert.equal(v, seite().js('FASSUNG'), 'Seite und Server haben dieselbe Fassung');
});

const js = ordner =>
  fs
    .readdirSync(path.join(WURZEL, ordner), { recursive: ordner === 'spiele' })
    .filter(d => d.endsWith('.js'))
    .sort();
test('index.html lädt jede Datei der Seite genau einmal', () => {
  const da = [...js('.'), ...['gemeinsam', 'spiele'].flatMap(o => js(o).map(d => `${o}/${d}`))];
  assert.deepEqual([...SEITE].sort(), da.sort());
  const ohne = SEITE.filter(d => !new RegExp(`<script src="${d}\\?v=\\d+"`).test(lies('index.html')));
  assert.deepEqual(ohne, [], 'ohne Versionsnummer');
});

test('server.swift lädt jede Datei aus server/, der Rest stammt von der Seite', () => {
  const eigene = SERVER.map(ort).filter(d => d.startsWith('server/')),
    geteilt = SERVER.filter(d => ort(d) === d);
  assert.deepEqual(eigene.map(d => path.basename(d)).sort(), js('server'));
  assert.deepEqual(
    geteilt.filter(d => !SEITE.includes(d)),
    []
  );
});

test('einrichten.sh kopiert genau, was server.swift lädt', () => {
  const kopiert = [];
  for (const [, was, ziel] of lies('server/einrichten.sh').matchAll(/^ *cp (.+) "\$ORDNER\/programm\/(.*)"$/gm))
    for (const [, d] of was.matchAll(/"\$QUELLE\/([^"]+)"/g))
      kopiert.push([path.normalize('server/' + d), ziel + path.basename(d)]);
  assert.deepEqual(kopiert.sort(), SERVER.map(d => [ort(d), d]).sort());
});

const gleich = (a, b, spiel) => Math.abs(a - b) <= spiel * Math.max(1, Math.abs(b));
/* fest.js ersetzt die Rechenfunktionen, damit Node und der Server auf dem Mac gleich rechnen. Sie müssen trotzdem
   stimmen */
test('Die Rechenfunktionen der Tests stimmen mit den echten überein', () => {
  const M = server().js('Math'),
    proben = Array.from({ length: 2000 }, (_, i) => (i - 1000) * 0.0137 + 0.001);
  for (const f of ['sin', 'cos', 'tan', 'atan', 'exp', 'tanh', 'cbrt'])
    for (const x of proben) assert.ok(gleich(M[f](x), Math[f](x), 1e-11), `${f}(${x})`);
  for (const f of ['log', 'log2', 'log10', 'sqrt'])
    for (const x of proben.slice(1000)) assert.ok(gleich(M[f](x), Math[f](x), 1e-12), `${f}(${x})`);
  for (const x of proben) {
    assert.ok(Math.abs(M.atan2(x, 0.7 - x) - Math.atan2(x, 0.7 - x)) < 1e-12, `atan2(${x})`);
    assert.ok(Math.abs(M.pow(Math.abs(x), 1.7) - Math.abs(x) ** 1.7) < 1e-9, `pow(${x})`);
  }
  assert.ok([M.atan2(NaN, 1), M.asin(2), M.acos(NaN), M.log(-1)].every(Number.isNaN));
});

test('Fehlt eine 3D-Datei, läuft „Letzte Insel“ in 2D wie immer', () => {
  const spiele = fehlt => {
    const r = seite({ welt: 'fn', stand: { fn3: true }, fehlt }), menue = r.spiel.menu();
    knopf(r, 'start');
    const g = r.js('FN').g;
    for (let i = 0; i < 90; i++) r.spiel.update(1 / 30);
    r.spiel.draw(r.ST.c);
    return { drei: /data-act="fn3"/.test(menue), rest: menue.length, stand: abdruck(fn.stand(g)) };
  };
  const dateien = SEITE.filter(d => d.startsWith('spiele/fn/3d/'));
  assert.ok(dateien.length > 5);
  const soll = spiele(dateien[0]);
  assert.equal(soll.drei, false, 'ohne 3D auch kein Knopf dafür');
  assert.ok(spiele().drei, 'mit allen Dateien gibt es ihn');
  for (const d of dateien) assert.deepEqual(spiele(d), soll, d);
});
