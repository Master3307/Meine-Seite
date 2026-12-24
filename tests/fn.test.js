'use strict';
/* „Letzte Insel“ allein, in 2D und 3D: ganze Runden mit fester Saat und fester Steuerung über die Knöpfe der Seite. */
const test = require('node:test');
const { seite, abdruck, zeile, vergleiche } = require('./werkzeug.js');
const { fn } = require('./mensch.js');

/* Gleich nach der Landung in die Königsburg, mit viel Leben und einer guten Waffe, und nur noch auf den Boss halten */
function zumBoss(r, d3) {
  const G = r.spiel, { H } = r.js('FN.gelaende'), dreh = 0.0022 * 1.6;
  let da = false;
  return (g, i) => {
    const p = g.p, B = g.boss;
    if (g.mode === 'fly' && i === 60) G.key('Space');
    if (g.mode !== 'run') return;
    if (!da) {
      da = true;
      Object.assign(p, { x: B.x + 90, y: B.y + 60, z: H(B.x + 90, B.y + 60), hp: 1500, grace: 0 });
      p.w[0] = { k: 'sturm', r: 3, m: 30 };
    }
    const ziel = B.dead ? g.men.find(e => !e.dead && e !== p) || p : B,
      a = Math.atan2(ziel.y - p.y, ziel.x - p.x);
    const e = { pointerType: 'mouse', pointerId: 1, button: 0, buttons: 1, movementX: 0, movementY: 0 };
    if (d3) e.movementX = (((((a - p.a) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI) / dreh;
    G.move(500 + Math.cos(a) * 200, 300 + Math.sin(a) * 200, e);
    if (i % 40 === 0) G.down(500 + Math.cos(a) * 200, 300 + Math.sin(a) * 200, e);
  };
}

function runde({ saat, d3 = false, team = 1, voll = true, stufe = 1, maus = true, burg = false, sekunden = 150 }) {
  const r = seite({ welt: 'fn', saat, stand: { fn3: d3, f3q: 1, fnM: team, fnF: voll, lvl: { bf: 1, fn: stufe } } });
  const { spiel: G, ST } = r, FN = r.js('FN'), zeilen = [];
  r.TEST.malt = d3; // beim Start einmal alles festhalten, was auf die Grafikkarte geht: Modelle, Insel und Shader
  G.act('start', r.js('document').getElementById('menu'));
  r.TEST.malt = false;
  if (!!FN.g.d3 !== d3) throw new Error('falsche Ansicht gestartet');
  if (d3) {
    zeilen.push(`Welt in 3D: bild ${abdruck(r.TEST.spur.bild)}`);
    r.js('document').pointerLockElement = null;
  }
  const tue = burg ? zumBoss(r, d3) : fn.steuere(r, saat, d3, maus);
  for (let i = 0; i <= sekunden * 30; i++) {
    const { g } = FN;
    if (i % 300 === 0 || ST.mode === 'over') {
      const malen = i % 900 === 0 && ST.mode !== 'over' ? () => G.draw(ST.c) : null;
      zeilen.push(zeile(r, `${String((i / 30) | 0).padStart(3)} s ${fn.kurz(g)}`, fn.stand(g), malen));
    }
    if (ST.mode === 'over') break;
    tue(g, i);
    r.weiter(1000 / 30);
    G.update(1 / 30);
  }
  if (r.TEST.fehler.length) throw new Error(r.TEST.fehler.join('\n'));
  return zeilen;
}

test('Letzte Insel: zwölf Inseln aus ihrer Saat', () => {
  const r = seite({ welt: 'fn' }), R = r.js('FN.insel'), zeilen = [];
  for (let n = 1; n <= 12; n++) {
    const I = R.saat(n * 7919, R.island);
    const teile = [I.ob, I.chests, I.items, I.dec || []].map(l => l.map(o => [o.t, o.s, o.x, o.y, o.r, o.a, o.k]));
    zeilen.push(
      `Insel ${n * 7919}: quer ${R.quer(I)}, ${I.ob.length} Hindernisse, ${I.chests.length} Truhen` +
        ` | ${abdruck(teile)}`
    );
  }
  vergleiche('fn-inseln', zeilen);
});
test('Letzte Insel 2D: allein mit Maus', () => vergleiche('fn-2d-allein', runde({ saat: 2024 })));
test('Letzte Insel 2D: Squad mit Tastatur, schwer', () =>
  vergleiche('fn-2d-squad', runde({ saat: 99, team: 4, stufe: 2, maus: false })));
test('Letzte Insel 2D: Duo ohne Computer, leicht', () =>
  vergleiche('fn-2d-duo', runde({ saat: 123, team: 2, voll: false, stufe: 0 })));
test('Letzte Insel 3D: allein mit Maus', () => vergleiche('fn-3d-allein', runde({ saat: 2024, d3: true })));
test('Letzte Insel 3D: Trio, schwer', () =>
  vergleiche('fn-3d-trio', runde({ saat: 555, d3: true, team: 3, stufe: 2 })));
test('Letzte Insel 2D: Kampf gegen den Boss', () =>
  vergleiche('fn-2d-boss', runde({ saat: 7, burg: true, sekunden: 60 })));
test('Letzte Insel 3D: Kampf gegen den Boss', () =>
  vergleiche('fn-3d-boss', runde({ saat: 7, d3: true, burg: true, sekunden: 60 })));
