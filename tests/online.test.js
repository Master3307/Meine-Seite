'use strict';
/* Online: zwei echte Seiten spielen über den echten Server zusammen, alles in einem Prozess und ohne Netz.
   Festgehalten werden der Stand auf dem Server, der Stand auf beiden Seiten und jede Nachricht dazwischen. */
const test = require('node:test');
const assert = require('node:assert');
const { seite, server, verbinde, abdruck, vergleiche } = require('./werkzeug.js');
const { knopf, fn, bf, mc } = require('./mensch.js');

const DT = 1 / 30;

/* Zwei Seiten melden sich über das Menü an. welt: Knopf im Minecraft-Menü (Überleben oder Kreativ) */
function treffen(spiel, stand, { saat = 1, dateien = {}, welt = {} } = {}) {
  const s = server({ saat, dateien });
  const seiten = ['Anna', 'Ben'].map((name, i) =>
    seite({ welt: spiel, saat: saat * 10 + i, stand: { ...stand, name } })
  );
  const leitung = verbinde(s, seiten);
  for (const q of seiten) {
    knopf(q, 'online');
    q.js('document').getElementById('nzN').value = q.S.name;
    knopf(q, 'nz-los', welt);
  }
  for (let i = 0; i < 5; i++) leitung.weiter(30);
  return { s, seiten, leitung };
}
function pruefe({ s, seiten }) {
  for (const r of [s, ...seiten]) assert.deepEqual(r.TEST.fehler, []);
}

/* Bis eine halbe Minute vor Schluss bekommen die Menschen auf dem Server immer wieder Leben, sonst wäre die Runde zu
   früh vorbei */
function insel({ saat, d3, team, sekunden }) {
  const t = treffen('fn', { fn3: d3, f3q: 1, fnM: team }, { saat }), { s, seiten, leitung } = t, zeilen = [];
  for (const q of seiten) knopf(q, 'nz-bereit', { an: 1 });
  for (let i = 0; i < 30 * 30 && !leitung.letzte[1].start; i++) leitung.weiter(1000 * DT);
  assert.ok(leitung.letzte[0].start && leitung.letzte[1].start, 'die Runde startet');
  const tue = seiten.map((q, i) => fn.steuere(q, saat + i, d3, true));
  for (let i = 0; i <= sekunden * 30; i++) {
    const g = s.js('FN.g'),
      aus = seiten.every(q => q.ST.mode === 'over');
    if (i % 300 === 0 || aus) {
      const blick = seiten.map(q => `${fn.kurz(q.js('FN.g'))} ${abdruck(fn.stand(q.js('FN.g')))}`).join(' / ');
      zeilen.push(
        `${String((i / 30) | 0).padStart(3)} s Server ${abdruck(fn.stand(g))} | ${blick} | Nachrichten ${leitung.netz()}`
      );
    }
    if (aus) break;
    if (i < (sekunden - 30) * 30) for (const e of g.all) if (e.mensch && !e.dead) e.hp = Math.max(e.hp, 80);
    seiten.forEach((q, n) => {
      if (q.ST.mode === 'play') {
        tue[n](q.js('FN.g'), i);
        q.spiel.update(DT);
      }
    });
    leitung.weiter(1000 * DT);
  }
  pruefe(t);
  return zeilen;
}
test('Online: Letzte Insel in 2D, zwei allein', () =>
  vergleiche('online-fn-2d', insel({ saat: 31, d3: false, team: 1, sekunden: 90 })));
test('Online: Letzte Insel in 2D im Squad', () =>
  vergleiche('online-fn-2d-squad', insel({ saat: 33, d3: false, team: 4, sekunden: 90 })));
test('Online: Letzte Insel in 3D im Duo', () =>
  vergleiche('online-fn-3d', insel({ saat: 32, d3: true, team: 2, sekunden: 90 })));

/* Eine laufende Runde. Anna steht mit zwei Waffen auf freier Fläche und meldet nur, was der Test schickt */
function gelandet(d3) {
  const t = treffen('fn', { fn3: d3, f3q: 1, fnM: 1 }, { saat: 31 }), { s, seiten, leitung } = t;
  for (const q of seiten) knopf(q, 'nz-bereit', { an: 1 });
  for (let i = 0; i < 30 * 30 && !leitung.letzte[1].start; i++) leitung.weiter(1000 * DT);
  const { g, gelaende: G } = s.js('FN'), e = g.all.find(p => p.n === 'Anna');
  const frei = (x, y) => G.inside(x, y, 0.95) && !G.at(x, y).some(o => G.hitBox(o, x, y, 16)),
    stelle = (x, y) => Object.assign(e, { x, y, z: G.H(x, y) });
  Object.assign(e, { wait: false, air: 0, w: [{ k: 'schrot', r: 1, m: 5 }, { k: 'sturm', r: 1, m: 25 }, null] });
  for (let i = 0; i < 1e4 && !frei(e.x, e.y); i++) stelle((i % 100) * 50 - 2500, ((i / 100) | 0) * 50 - 2500);
  assert.ok(frei(e.x, e.y));
  const ort = (x, y) => (d3 ? [x, y, G.H(x, y) * 100, 0, 0] : [x, y, 0]).map(Math.round);
  const sag = (art, x, y, ...m) => {
    seiten[0].js('Netz').sag([art, ...ort(x, y), ...m]);
    leitung.weiter(100);
  };
  return { ...t, g, e, d3, frei, stelle, sag };
}
/* Derselbe Test in 2D und in 3D */
const beide = (name, tue) => {
  for (const d3 of [false, true]) test(`Online: ${name} (${d3 ? '3D' : '2D'})`, () => tue(gelandet(d3)));
};

beide('Wer die Waffe wechselt, fliegt nicht raus', t => {
  const { e, d3, sag, leitung } = t;
  // Der Server hat noch die Schrotflinte, der Browser schießt schon mit dem Sturmgewehr: eine Kugel statt sieben
  for (let i = 0; i < 12; i++) sag('f', e.x, e.y, 0, ...(d3 ? [0, 0] : [0]));
  assert.ok(!e.weg, 'die Verbindung hält');
  assert.equal(e.w[0].m, 5, 'geschossen hat er nicht');
  // der Browser bekommt den echten Stand
  assert.deepEqual(leitung.letzte[0].waf, ['waf', -1, [[2, 1, 5], [1, 1, 25], 0], 0]);
  pruefe(t);
});

beide('Niemand geht quer durch ein Haus', t => {
  const { g, e, frei, stelle, sag } = t;
  let n = 0;
  for (const o of g.I.ob.filter(o => o.t === 'house')) {
    const links = o.x - o.w / 2 - 17, rechts = o.x + o.w / 2 + 17;
    if (rechts - links > 190 || !frei(links, o.y) || !frei(rechts, o.y)) continue;
    n++;
    stelle(links, o.y);
    for (let i = 0; i < 8; i++) sag('p', links, o.y, 0); // so lange stehen, dass die Strecke allein erlaubt wäre
    assert.ok(Math.abs(e.x - links) < 1, 'davor stehen geht');
    sag('p', rechts, o.y, 0);
    assert.ok(e.x < o.x, `durch das Haus bei ${Math.round(o.x)}/${Math.round(o.y)}`);
  }
  assert.ok(n > 2, 'genug Häuser geprüft');
  pruefe(t);
});

test('Online: Neben einer Kante steht niemand in der Luft (3D)', () => {
  const t = gelandet(true), { s, e, frei, stelle, seiten, leitung } = t;
  const G = s.js('FN').gelaende, netz = seiten[0].js('Netz');
  let k; // links eine Stufe tiefer, sonst ist ringsum nichts
  for (let i = 0; i < 3e5 && !k; i++) {
    const q = 8 * Math.sqrt(i), x = Math.round(Math.cos(i * 2.399) * q), y = Math.round(Math.sin(i * 2.399) * q);
    const u = G.H(x - 1, y), o = G.H(x + 1, y);
    if (o - u > 0.9 && [4, 12, 20, 28].every(d => G.H(x - d, y) === u && G.H(x + d, y) === o && frei(x - d, y)))
      k = { x, y, u, o };
  }
  const melde = (x, z) => {
    netz.sag(['p', x, k.y, Math.round(z * 100), 0, 0, 0]);
    leitung.weiter(50);
  };
  for (const hoch of [0, 0.1, 0.2]) {
    stelle(k.x + 4, k.y);
    for (let i = 0; i < 10; i++) melde(k.x + 4, k.o);
    assert.equal(e.z, k.o, 'auf der Kante stehen geht');
    for (let i = 0; i < 40; i++) melde(k.x - 2, k.o + hoch);
    assert.ok(e.z < k.o - 0.5, `nach zwei Sekunden noch ${(e.z - k.u).toFixed(2)} über dem Boden`);
  }
  pruefe(t);
});

test('Online: Battlefront im Trupp', () => {
  const t = treffen('bf', { bfK: 1, bfF: 3 }, { saat: 41 }),
    { s, seiten, leitung } = t,
    [anna, ben] = seiten,
    zeilen = [];
  knopf(anna, 'kg');
  leitung.weiter(30);
  knopf(ben, 'kb', { c: leitung.letzte[0].trupp[1].c });
  leitung.weiter(30);
  for (const q of seiten) knopf(q, 'kr', { an: 1 });
  for (let i = 0; i < 30 * 30 && !leitung.letzte[1].start; i++) leitung.weiter(1000 * DT);
  assert.ok(leitung.letzte[0].start && leitung.letzte[1].start, 'die Runde startet');
  for (let i = 0; i <= 210 * 30; i++) {
    const g = s.js('GAMES.bf.regeln.g'),
      aus = seiten.every(q => q.ST.mode === 'over');
    if (i % 300 === 0 || aus) {
      const blick = seiten.map(q => abdruck(bf.stand(q.spiel.regeln.g))).join(' ');
      zeilen.push(
        `${String((i / 30) | 0).padStart(3)} s ${bf.kurz(g)} ${abdruck(bf.stand(g))} | Seiten ${blick}` +
          ` | Nachrichten ${leitung.netz()}`
      );
    }
    if (aus) break;
    if (g.hp < 60 && i < 150 * 30) g.hp = 60;
    for (const q of seiten) {
      if (q.ST.mode === 'pick') {
        if (i % 20 === 0) q.spiel.pickKey('Digit' + (1 + ((i / 20) % 3)));
      } else if (q.ST.mode === 'play') bf.schuetze(q, q.spiel.regeln.g, i);
      if (q.ST.mode === 'play') q.spiel.update(DT);
      else q.spiel.idle(DT);
    }
    leitung.weiter(1000 * DT);
  }
  pruefe(t);
  vergleiche('online-bf', zeilen);
});

function tiefbau(k, saat, sekunden) {
  const t = treffen('mc', {}, { saat, welt: { w: k } }), { s, seiten, leitung } = t, zeilen = [];
  assert.ok(leitung.letzte[0].welt && leitung.letzte[1].welt, 'beide sind in der Welt');
  const tue = seiten.map((q, i) => mc.steuere(q, saat + i));
  for (let i = 0; i <= sekunden * 30; i++) {
    if (i % 300 === 0) {
      const gebaut = abdruck(
        Object.keys(s.TEST.dateien)
          .sort()
          .map(n => [n, s.TEST.dateien[n]])
      );
      zeilen.push(
        `${String(i / 30).padStart(3)} s ${seiten.map(q => `${mc.kurz(q.js('MCW.g'))} ${abdruck(mc.stand(q))}`).join(' / ')}` +
          ` | gespeichert ${gebaut} | Nachrichten ${leitung.netz()}`
      );
    }
    seiten.forEach((q, n) => {
      const g = q.js('MCW.g');
      assert.ok(g.on, 'die Verbindung hält');
      tue[n](g, i);
      // oben hinaus: der Server nimmt nur Höhen bis -40 an
      if (g.p.y < 0) {
        q.ST.keys.delete('Space');
        q.ST.keys.add('KeyS');
      }
      if (q.ST.mode !== 'play') q.js('setMode')('play');
      q.spiel.update(DT);
    });
    leitung.weiter(1000 * DT);
    if (i % 60 === 0) s.dienst.pflege();
  }
  s.dienst.ende();
  pruefe(t);
  zeilen.push(
    `Dateien: ${Object.keys(s.TEST.dateien)
      .sort()
      .map(n => n + ' ' + abdruck(s.TEST.dateien[n]))
      .join(', ')}`
  );
  return zeilen;
}
test('Online: Minecraft-Überlebenswelt zu zweit', () => vergleiche('online-mc-ueberleben', tiefbau('u', 51, 60)));
test('Online: Minecraft-Kreativwelt zu zweit', () => vergleiche('online-mc-kreativ', tiefbau('k', 52, 60)));
