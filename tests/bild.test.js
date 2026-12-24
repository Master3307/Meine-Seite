'use strict';
/* Bilder: Die Runden zeigen nur, was gerade vorkommt. Hier wird alles einmal gemalt: jeder Block und jedes Tier,
   jede Karte und jedes Schiff, die ganze Insel. Festgehalten wird jeder Zeichenbefehl. */
const test = require('node:test');
const assert = require('node:assert');
const { seite, vergleiche } = require('./werkzeug.js');

const hex = n => (n >>> 0).toString(16).padStart(8, '0');
/* male(name, f) ruft f mit einer leeren Zeichenfläche und hält fest, was gemalt wird */
function maler(r) {
  const { TEST } = r;
  const zeilen = ['Beim Laden: ' + hex(TEST.spur.bild)]; // manches Bild entsteht schon dort und wird dann aufgehoben
  const male = (name, f) => {
    const c = r.js(`document.createElement('canvas')`);
    c.width = c.height = 64;
    TEST.spur.bild = 0;
    TEST.malt = true;
    TEST.nebenbei(7, () => f(c.getContext('2d')));
    TEST.malt = false;
    zeilen.push(`${name}: ${hex(TEST.spur.bild)}`);
  };
  return { zeilen, male };
}

test('Minecraft: jeder Block, jedes Ding, jedes Werkzeug, jedes Tier', () => {
  const r = seite({ welt: 'mc', malt: true }), B = r.js('MCB'), M = r.js('MCW'), { zeilen, male } = maler(r);
  M.B.forEach((b, n) => {
    if (b && n)
      male(`${n} ${b.n}`, () => {
        B.tex(n);
        B.wand(n);
      });
  });
  for (const k of ['pick', 'axt', 'schaufel', 'schwert', 'ruest'])
    male('Werkzeug ' + k, () => {
      for (let s = 1; s <= 5; s++) B.wzUrl(k, s);
    });
  male('Hintergrund der Seite', () => B.start());
  male('Eigene Figur', c => {
    for (const arm of [0, 1.1, -1]) B.doll(c, B.own(), 20, 60, 2, 1, -1, arm);
  });
  for (const typ of Object.keys(M.MOB))
    male('Tier ' + typ, c => {
      for (const e of [{ gr: true }, { hit: 1, f: -1 }, { b: 1, zu: 1, vx: 2, vy: 1 }])
        B.tier(c, { typ, id: 3, f: 1, walk: 1, hit: 0, vx: 0, vy: 0, zu: 0, ...e }, 100, 100, 48, 2);
    });
  assert.deepEqual(r.TEST.fehler, []);
  vergleiche('bild-mc', zeilen);
});

test('Battlefront: jede Karte in jedem Akt, jedes Schiff, jeder Brocken', () => {
  const r = seite({ malt: true }), B = r.js('BFB'), { zeilen, male } = maler(r);
  B.IDS.forEach((name, ka) => {
    male('Vorschau ' + name, () => B.vorschau(ka));
    for (const ak of [0, 1, 2])
      male(`${name}, Akt ${ak + 1}`, c => {
        B.szene(ka, ak, { w: 400, h: 240, sc: 0.5, kr: 120 });
        for (const t of [1, 7.3]) {
          B.hinten(c, ka, ak, t, 400, 240, 120);
          B.vorn(c, ka, ak, t, 400, 240, 1);
        }
      });
  });
  for (const art of Object.keys(B.SHIP)) male('Schiff ' + art, c => B.flieger(c, art, 1, 2, { weiss: true }));
  for (let a = 0; a < 6; a++)
    male('Brocken ' + a, c => {
      for (let f = 0; f < 4; f++) B.brocken(c, { x: 50, y: 40, a, f, r: 20, vx: 3, vy: 40 }, 2);
    });
  assert.deepEqual(r.TEST.fehler, []);
  vergleiche('bild-bf', zeilen);
});

test('Letzte Insel 2D: die ganze Insel', () => {
  const r = seite({ welt: 'fn', saat: 11, malt: true }), G = r.spiel, { zeilen, male } = maler(r);
  G.act('start', r.js('document').getElementById('menu'));
  const { g } = r.js('FN'), p = g.p, s = 0.5;
  for (const e of g.men) e.air = 0;
  g.mode = 'run';
  for (let y = -3600; y <= 3600; y += 600)
    male(`Streifen ${y}`, c => {
      for (let x = -3600; x <= 3600; x += 900) {
        Object.assign(p, { x, y });
        Object.assign(g.cam, { x, y });
        G.draw(c);
      }
    });
  assert.deepEqual(r.TEST.fehler, []);
  vergleiche('bild-fn', zeilen);
});
