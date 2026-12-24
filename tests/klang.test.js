'use strict';
/* Klänge und Musik: Alle Klänge der Seite entstehen aus Rezepten. Hier wird jeder einmal gerechnet und geprüft,
   dazu die Noten der Musik und der Weg durch das Mischpult. */
const test = require('node:test');
const assert = require('node:assert');
const { seite, abdruck, vergleiche } = require('./werkzeug.js');

const hex = n => (n >>> 0).toString(16).padStart(8, '0');
/* Prüfsumme über jeden fünften Punkt eines gerechneten Klangs */
function welle(a) {
  let h = 2166136261;
  for (let i = 0; i < a.length; i += 5) h = Math.imul(h ^ Math.round(a[i] * 1e4), 16777619);
  return a.length + '/' + hex(h);
}
const zahlen = o =>
  abdruck(
    Object.keys(o)
      .sort()
      .map(k => (typeof o[k] === 'function' ? k : [k, o[k]]))
  );

test('Klangrezepte von Battlefront', () => {
  const r = seite(), { rechne, SR } = r.js('Snd'), P = r.js('BFK').probe, zeilen = [];
  for (const [n, D] of Object.entries(P.TON))
    zeilen.push(
      `${n}: ${zahlen(D)} ` + Array.from({ length: D.n }, (_, i) => welle(rechne(D.d, D.f, SR, i))).join(' ')
    );
  for (const [n, D] of Object.entries(P.BETT))
    zeilen.push(`Umgebung ${n}: ${zahlen(D)} ${welle(rechne(1, D.f, 22050))}`);
  for (const [n, [d, f, endlos]] of Object.entries(P.INSTR))
    zeilen.push(`Instrument ${n}: ${d} ${!!endlos} ${welle(rechne(Math.min(d, 1), f(220)))}`);
  for (const [n, [d, f]] of Object.entries(P.SCHLAG)) zeilen.push(`Schlagzeug ${n}: ${d} ${welle(rechne(d, f))}`);
  vergleiche('klang-bf', zeilen);
});

test('Klangrezepte von Minecraft', () => {
  const r = seite({ welt: 'mc' }), R = r.js('Snd').rechne, P = r.js('MCK').probe, zeilen = [];
  for (const [n, D] of Object.entries(P.TON))
    zeilen.push(`${n}: ${zahlen(D)} Bereich ${P.kreisTon(n, 1)} ${welle(R(D.d, D.f))}`);
  for (const [n, [laut, rezept]] of Object.entries(P.STIMME)) {
    const w = P.NR.map(a => {
      const [d, f] = typeof rezept === 'function' ? rezept(a) : P.ruf(rezept, a);
      return welle(R(d, f));
    });
    zeilen.push(`Stimme ${n}: ${laut} ${P.kreisTier(n)} ${w.join(' ')}`);
  }
  for (const [n, [laut, d, f]] of Object.entries(P.SCHUSS)) zeilen.push(`Geschoss ${n}: ${laut} ${welle(R(d, f))}`);
  for (const [n, f] of Object.entries(P.STOFF))
    zeilen.push(`Stoff ${n}: ${welle(R(0.2, f(1)))} ${welle(R(0.42, f(2)))}`);
  for (const [n, D] of Object.entries(P.BETT)) zeilen.push(`Umgebung ${n}: ${zahlen(D)} ${welle(R(1, D.f, 22050))}`);
  for (const [n, [d, f]] of Object.entries(P.INSTR))
    zeilen.push(`Instrument ${n}: ${d} ${welle(R(Math.min(d, 1), f(220)))}`);
  const M = r.js('MCW');
  zeilen.push(`Welcher Block wie klingt: ${abdruck(M.B.map((b, i) => b && P.stoffVon(i)))}`);
  zeilen.push(`Was in welchem Biom klingt: ${abdruck(P.NATUR)}`);
  vergleiche('klang-mc', zeilen);
});

test('Noten der Musik', () => {
  const r = seite(), B = r.js('BFK').probe, M = r.js('MCK').probe, zeilen = [];
  for (let ka = 0; ka < B.STUECK.length; ka++)
    for (const ak of [0, 1, 2]) {
      const noten = [],
        aus = { note: (...a) => noten.push(a), schlag: (...a) => noten.push(a) };
      for (const st of [0, 1, 2, 3, 4]) for (let n = 0; n < 256; n++) B.schritt({ n, st, ka, ak, d: 0.1 }, aus);
      zeilen.push(`Battlefront, Karte ${ka + 1}, Akt ${ak + 1}: ${noten.length} Noten ${abdruck(noten)}`);
    }
  for (const art of ['', 'ende', 'kampf', 'platte'])
    M.STUECK.forEach((p, i) => {
      const noten = [], a = { art, p, n: 0 };
      r.TEST.saeen(i + 1);
      for (let n = 0; n < 400; n++) M.schritt(a, (...q) => noten.push(q));
      zeilen.push(`Minecraft ${art || 'ruhig'} ${i + 1}: ${noten.length} Noten ${abdruck(noten)}`);
    });
  vergleiche('klang-noten', zeilen);
});

/* Eine Seite mit Ton. hoere(name, f) ruft f und hält fest, was am Mischpult ankommt */
function mitTon(welt) {
  const r = seite({ welt, ton: true, saat: 5 }), zeilen = [];
  const hoere = (name, f) => {
    r.TEST.saeen(5);
    r.TEST.spur.klang = r.TEST.tonNr = 0;
    r.weiter(1000);
    f();
    zeilen.push(`${name}: ${hex(r.TEST.spur.klang)}`);
  };
  return { r, zeilen, hoere };
}

test('Letzte Insel: jeder Klang am Mischpult', () => {
  const { r, zeilen, hoere } = mitTon('fn'), G = r.spiel;
  G.act('start', r.js('document').getElementById('menu'));
  const FN = r.js('FN'), p = FN.g.p, { sfx } = FN.klang, da = { x: p.x + 120, y: p.y - 60, hal: 0 };
  for (const k of Object.keys(sfx)) {
    if (k === 'shot') {
      for (const w of Object.keys(FN.werte.WP)) {
        hoere(`shot ${w} ich`, () => sfx.shot(p, w));
        hoere(`shot ${w} andere`, () => sfx.shot(da, w));
      }
      continue;
    }
    if (k === 'step') {
      for (const hal of [0, 1, 2]) hoere(`step ${hal}`, () => sfx.step({ ...da, hal }));
      continue;
    }
    /* Die meisten Klänge wollen einen Ort, diese fünf eine Zahl */
    const ohneOrt = !sfx[k].length || /^(mark|chest|take|click|load)$/.test(k);
    for (const zahl of [1, 4]) hoere(`${k} ${zahl}`, () => sfx[k](ohneOrt ? zahl : da, zahl));
  }
  assert.deepEqual(r.TEST.fehler, []);
  vergleiche('klang-pult-fn', zeilen);
});

test('Battlefront: jeder Klang am Mischpult, dazu Musik und Umgebung', () => {
  const { r, zeilen, hoere } = mitTon('bf'), B = r.js('BFK');
  for (const n of Object.keys(B.probe.TON))
    hoere(n, () => {
      const q = B.spiel(n, 0.4, { v: 0.8, r: 1.1 });
      r.weiter(50);
      if (q) q.stopp();
    });
  r.js('S').mus = true;
  r.js('ST').mode = 'play';
  for (const [name, l] of Object.entries({
    Anfang: { ka: 0, ak: 0, w: 1, ph: 'kampf', hp: 90, en: 4, zl: 0 },
    Boss: { ka: 3, ak: 2, w: 10, ph: 'kampf', boss: 1, hp: 60, en: 2, zl: 0 },
    Sturm: { ka: 4, ak: 1, w: 8, ph: 'kampf', hp: 15, en: 20, zl: 2, ev: 'blitz' },
    Pause: { ka: 1, ak: 0, w: 5, ph: 'wahl', hp: 80, en: 0, zl: 0 },
  }))
    hoere('Musik ' + name, () => {
      B.start(() => l);
      r.weiter(4000);
    });
  assert.deepEqual(r.TEST.fehler, []);
  vergleiche('klang-pult-bf', zeilen);
});

test('Minecraft: jeder Klang am Mischpult, dazu die Lautstärkeregler', () => {
  const { r, zeilen, hoere } = mitTon('mc'), K = r.js('MCK'), P = K.probe, M = r.js('MCW'), ohr = { x: 0, y: 50 };
  M.g = M.neueWelt('überleben', 5);
  K.hoert(ohr);
  for (const n of Object.keys(P.TON)) hoere(n, () => K.ton(n, 3, 49));
  for (const k of ['schaf', 'zombie', 'drache', 'pfeil']) hoere(`Stimme ${k}`, () => K.tier(k, 'au', -4, 50));
  for (const art of ['tritt', 'grab', 'brich', 'setz']) hoere(`Stein ${art}`, () => K.block(3, art, 2, 50));
  r.js('S').vol = { alles: 80, block: 50, natur: 30, musik: 60, tier: 0 };
  hoere('leiser gestellt', () => {
    K.block(3, 'brich', 2, 50);
    K.tier('schaf', 'au', -4, 50);
    K.ton('vogel1', 3, 49);
  });
  hoere('Umgebung am Meer', () => {
    for (let i = 0; i < 90; i++) {
      K.takt(1 / 30, { b: 0, tief: 0, meer: 0.6, nacht: 0, bach: 0, lava: 0 });
      r.weiter(33);
    }
  });
  hoere('Kopf unter Wasser', () => K.unter(true));
  assert.deepEqual(r.TEST.fehler, []);
  vergleiche('klang-pult-mc', zeilen);
});

/* Von jeder Quelle bis zum Ausgang: So laut kommt sie an, wenn man alle Regler auf dem Weg malnimmt */
function lautester(wege) {
  const nach = new Map();
  for (const [a, b] of wege) nach.set(a, [...(nach.get(a) || []), b]);
  const pegel = q =>
    q.kennung === 'Ausgang'
      ? 1
      : (nach.get(q) || []).reduce((s, z) => s + pegel(z), 0) * (/^Gain/.test(q.kennung) ? Math.abs(q.gain.value) : 1);
  return Math.max(0, ...[...nach.keys()].filter(q => /^BufferSource/.test(q.kennung)).map(pegel));
}
test('Minecraft: Steht ein Regler auf 0, bleibt es still, auch im Nachhall', () => {
  const laut = vol => {
    const { r } = mitTon('mc'), K = r.js('MCK'), M = r.js('MCW');
    r.js('S').vol = vol;
    M.g = M.neueWelt('überleben', 5);
    K.hoert({ x: 0, y: 50 });
    for (const n of ['vogel1', 'truhe', 'essen', 'ziel', 'drache_ruf']) K.ton(n, 3, 49);
    for (const k of ['schaf', 'zombie']) K.tier(k, 'au', -4, 50);
    K.block(3, 'brich', 2, 50);
    // der erste Schritt überspringt die Pause vor der Musik, im Kampf spielt sie dicht genug für den Test
    for (let i = 0; i < 240; i++) {
      K.takt(i ? 1 / 30 : 30, { b: 0, tief: 0, meer: 0.6, nacht: 0, bach: 0, lava: 0, kampf: 1 });
      r.weiter(33);
    }
    assert.deepEqual(r.TEST.fehler, []);
    return lautester(r.TEST.wege);
  };
  const alle = ['musik', 'natur', 'block', 'tier', 'monster', 'spieler', 'menue'];
  assert.ok(laut({}) > 0.1, 'mit vollen Reglern ist etwas zu hören');
  assert.equal(laut({ alles: 0 }), 0, 'Gesamt auf 0');
  assert.equal(laut(Object.fromEntries(alle.map(k => [k, 0]))), 0, 'jeder Bereich auf 0');
  assert.ok(laut({ ...Object.fromEntries(alle.map(k => [k, 0])), musik: 100 }) > 0, 'die Musik spielt im Test mit');
});
