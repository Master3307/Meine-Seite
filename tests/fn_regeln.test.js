'use strict';
/* „Letzte Insel“: einzelne Regeln, jede in 2D und in 3D. Die Figuren stehen auf einer echten Insel an einer passenden
   Stelle, ringsum ist alles leergeräumt. */
const test = require('node:test');
const assert = require('node:assert');
const { seite } = require('./werkzeug.js');

const FPS = 30,
  TAU = Math.PI * 2;

/* Eine laufende Runde mit nur zwei Figuren: a ist ein Mensch, b ein Computer aus einem anderen Team */
function feld(d3) {
  const r = seite({ welt: 'fn', saat: 5, stand: { fn3: d3, f3q: 1, fnM: 2 } });
  r.spiel.act('start', r.js('document').getElementById('menu'));
  const FN = r.js('FN'),
    F = Object.assign({}, FN.gelaende, FN.bewegung, FN.schuss, FN.runde),
    g = FN.g,
    I = g.I,
    a = g.p;
  const b = g.all.find(e => !e.mensch && e.tm !== a.tm);
  g.mode = 'run';
  g.plane = null;
  I.ob = [];
  I.items = [];
  I.chests = [];
  I.cell = new Map();
  g.all = g.men = [a, b];
  g.npc = [];
  /* Eine Figur hinstellen, gesund, unbewaffnet und ohne Schwung */
  const stelle = (e, x, y, mehr) =>
    Object.assign(e, { x, y, z: F.H(x, y), a: 0, pt: 0, hp: 100, sh: 0, wood: 0, air: 0, vz: 0, gr: true }, mehr, {
      wait: false, ziel: null, folgt: null, kl: null, lx: 0, ly: 0, rdy: 1e9, w: (mehr && mehr.w) || [null, null, null],
    });
  let T = 0;
  /* Ein Stück Runde, so rechnet sie der Server */
  const spiele = (sekunden, tue = () => {}) => {
    for (let i = 0; i < sekunden * FPS; i++) {
      tue();
      F.schritt(1 / FPS, (T += 1 / FPS));
    }
  };
  /* Erste Stelle auf einer Spirale um die Mitte, für die passt gilt */
  const suche = passt => {
    for (let k = 0; k < 3e5; k++) {
      const q = 8 * Math.sqrt(k), x = Math.cos(k * 2.399) * q, y = Math.sin(k * 2.399) * q;
      if (F.inside(x, y, 0.8) && passt(x, y)) return { x, y };
    }
    throw new Error('keine passende Stelle auf der Insel');
  };
  // nach rechts hin eben und trocken
  const eben = () =>
    suche((x, y) => [...Array(12).keys()].every(i => F.H(x + i * 20, y) === F.H(x, y) && !F.wet(x + i * 20, y)));
  // links unten, rechts eine Stufe höher, sonst eben und trocken
  const kante = () =>
    suche((x, y) => {
      const u = F.H(x - 12, y), o = F.H(x + 12, y);
      if (Math.abs(o - u - 1) > 0.01) return false;
      for (let s = 24; s <= 120; s += 12)
        if (F.H(x - s, y) !== u || F.H(x + s, y) !== o || F.wet(x - s, y) || F.wet(x + s, y)) return false;
      return true;
    });
  const da = suche(() => true); // die beiden warten hier, bis ein Test sie braucht
  stelle(a, da.x, da.y);
  stelle(b, da.x + 900, da.y);
  return { r, F, FN, g, I, a, b, stelle, spiele, eben, kante };
}
/* Derselbe Test in 2D und in 3D */
const beide = (name, tue) => {
  for (const d3 of [false, true]) test(`${name} (${d3 ? '3D' : '2D'})`, () => tue(feld(d3)));
};

beide('Beute und Truhen nur auf gleicher Höhe', ({ I, a, stelle, spiele, kante }) => {
  const k = kante();
  const versuch = (figur, ding) => {
    stelle(a, k.x + figur, k.y);
    const o = { id: 1e6, x: k.x + ding, y: k.y, k: 'wd', z: 0 },
      c = { id: 1e6 + 1, x: k.x + ding, y: k.y, p: 0, open: false };
    I.items = [o];
    I.chests = [c];
    spiele(1);
    return [!!o.gone, !!c.open];
  };
  assert.deepEqual(versuch(-12, -30), [true, true], 'unten neben unten');
  assert.deepEqual(versuch(-12, 12), [false, false], 'von unten nach oben');
  assert.deepEqual(versuch(12, -12), [false, false], 'von oben nach unten');
  assert.deepEqual(versuch(12, 30), [true, true], 'oben neben oben');
});

beide('Keine Kugel fliegt durch die eigene Wand', ({ F, I, a, b, stelle, spiele, eben }) => {
  const p = eben();
  const schaden = wand => {
    I.ob = [];
    I.cell = new Map();
    stelle(a, p.x, p.y, { wood: 10, bcd: 0, w: [{ k: 'sturm', r: 0, m: 30 }, null, null], i: 0 });
    stelle(b, p.x + 180, p.y);
    if (wand) {
      assert.ok(F.wall(a), 'die Wand steht');
      a.x = I.ob[0].x - 23; // dichter kommt man nicht heran
    }
    F.feuer(a, [0], [0]);
    spiele(0.3);
    return [b.hp < 100, wand && I.ob[0].hp < 120];
  };
  assert.deepEqual(schaden(false), [true, false], 'ohne Wand trifft der Schuss');
  assert.deepEqual(schaden(true), [false, true], 'mit Wand trifft er nur die Wand');
});

beide('Der Stampfer schiebt nicht über Kanten und Wände', ({ F, I, a, stelle, eben, kante }) => {
  /* Bei fps Bildern je Sekunde nach rechts gestoßen: so weit kommt a */
  const stoss = (fps, x, y) => {
    Object.assign(a, { kx: 560, ky: 0 });
    for (let i = 0; i < fps; i++) F.takt(a, 1 / fps);
    return [a.x - x, a.z - F.H(x, y)];
  };
  const p = eben(), k = kante();
  for (const fps of [20, 30, 60, 144]) {
    I.ob = [];
    I.cell = new Map();
    stelle(a, p.x, p.y);
    assert.ok(stoss(fps, p.x, p.y)[0] > 60, `freies Feld, ${fps} Bilder`);
    stelle(a, k.x - 20, k.y);
    const [weit, hoch] = stoss(fps, k.x - 20, k.y);
    assert.ok(weit < 33 && hoch < 0.01, `Kante, ${fps} Bilder: ${weit.toFixed(1)} weit, ${hoch.toFixed(2)} hoch`);
    stelle(a, p.x, p.y, { wood: 10, bcd: 0 });
    assert.ok(F.wall(a), 'die Wand steht');
    const wand = I.ob[0].x;
    a.x = wand - 23; // dichter kommt man nicht heran
    stoss(fps, a.x, a.y);
    assert.ok(a.x < wand, `Wand, ${fps} Bilder: ${(a.x - wand).toFixed(1)}`);
  }
});

test('Hochziehen auf einen Stein neben Wand oder Haus (3D)', () => {
  const { F, FN, I, a, stelle, eben } = feld(true), { walk3, tief3 } = FN.hoehe, p = eben(), x = p.x + 110;
  const steht = [
    ['Wand', w => ({ t: 'wall', r: 44, hp: 120, z: 0.2, x: x + Math.cos(w) * 24, y: p.y + Math.sin(w) * 24, a: w })],
    ['Haus', w => ({ t: 'house', r: 60, w: 100, h: 80, x: x + (Math.cos(w) < 0 ? -72 : 72), y: p.y + 40 * Math.sin(w) })],
  ];
  let oben = 0;
  for (const [name, ding] of steht)
    for (let w = 0; w < 24; w++)
      for (let von = 0; von < 24; von++) {
        I.ob = [];
        I.cell = new Map();
        for (const o of [{ t: 'rock', r: 24, x, y: p.y }, ding((w / 24) * TAU + 0.1)]) {
          I.ob.push(o);
          F.join(I, o);
        }
        const lauf = (von / 24) * TAU;
        stelle(a, x - Math.cos(lauf) * 60, p.y - Math.sin(lauf) * 60);
        if (tief3(a, a.x, a.y) > 0) continue;
        for (let i = 0; i < FPS * 1.5; i++) {
          const q = { x: a.x, y: a.y };
          // leicht am Stein vorbei
          walk3(a, Math.cos(lauf + 0.35), Math.sin(lauf + 0.35), 184, 1 / FPS);
          const satz = Math.hypot(a.x - q.x, a.y - q.y), tief = tief3(a, a.x, a.y), wo = `${name} ${w}, Lauf ${von}`;
          assert.ok(tief < 10, `${wo}: steckt ${tief.toFixed(1)} tief`);
          assert.ok(satz < 14, `${wo}: Satz von ${satz.toFixed(1)}`);
          if (a.z > 0.3 && a.gr) oben++;
        }
      }
  assert.ok(oben > 100, 'es wird auch wirklich geklettert');
});
