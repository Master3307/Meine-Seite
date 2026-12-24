'use strict';
/* Minecraft allein: Landschaft aus der Saat, Wasser und Redstone, gespielte Runden, Sichern und Laden, Welten von
   früher. */
const test = require('node:test');
const assert = require('node:assert');
const { seite, abdruck, nimm, zeile, vergleiche } = require('./werkzeug.js');
const { knopf, mc } = require('./mensch.js');
const { TIER, WELT, stand } = mc;

const LISTE = 'was-justus-zockt-welten', ALT = 'was-justus-zockt-welt';

function neueWelt(r, saat, m, name = 'Probe') {
  knopf(r, 'neu');
  const $ = k => r.js('document').getElementById(k);
  $('wN').value = name;
  $('wS').value = String(saat);
  knopf(r, 'anlegen', { m });
}
test('Minecraft: Landschaft aus acht Saaten', () => {
  const r = seite({ welt: 'mc' }), M = r.js('MCW'), zeilen = [];
  const stuecke = (von, bis) => {
    const l = [];
    for (let c = von; c <= bis; c++) {
      const s = M.stueck(c);
      l.push(abdruck([[...s.m], [...s.top]]));
    }
    return abdruck(l);
  };
  for (const s of [1, 5, 42, 4711, 12345, -77, 99999, 2147483647]) {
    M.g = M.neueWelt('überleben', s);
    M.g.v2 = [-M.WEIT, M.WEIT]; // die zweite Fassung der Landschaft, sie darf sich nie mehr ändern
    const nah = stuecke(-12, 12), fern = stuecke(3000, 3005) + stuecke(-9005, -9000), ende = stuecke(624990, 625010);
    const biome = [], bauten = [];
    for (let x = -20000; x < 20000; x += 64) biome.push([M.biomBei(x, M.hoehe(x)), M.hoelle(x)]);
    for (let j = -80; j < 80; j++) bauten.push(M.bauwerk(j));
    const viele = new Set(biome.map(b => b[0])).size;
    zeilen.push(
      `Saat ${s}: nah ${nah} fern ${fern} Ende ${ende} | ${viele} Biome ${abdruck(biome)}, ` +
        `${bauten.filter(Boolean).length} Bauwerke ${abdruck(bauten)}, Festung ${abdruck(M.naechsteFeste(0))}`
    );
  }
  vergleiche('mc-landschaft', zeilen);
});

test('Minecraft: Tabellen für Blöcke, Rezepte, Tiere und Verzauberungen', () => {
  const r = seite({ welt: 'mc' }),
    M = r.js('MCW'),
    nurWerte = o => JSON.parse(JSON.stringify(o));
  vergleiche('mc-tabellen', [
    `${M.ANZ} Nummern, Blöcke ${abdruck(nurWerte(M.B))}`, `${M.REZ.length} Rezepte ${abdruck(nurWerte(M.REZ))}`,
    `${Object.keys(M.MOB).length} Tiere ${abdruck(nurWerte(M.MOB))}`,
    `${M.BIOM.length} Biome ${abdruck(nurWerte(M.BIOM))}`,
    `Verzauberungen ${abdruck(nurWerte(M.VZ))}`, `Nummern nach Namen ${abdruck(nurWerte(M.ID))}`,
  ]);
});

/* Ein Feld als Zeichen: . leer, bei Wasser und Lava der Pegel, bei Redstone die Stufe, # alles andere */
const zeichen = q => (!q ? '.' : q.fl ? q.pg : q.stu !== undefined ? q.stu.toString(16) : '#');

/* Kleine Aufbauten in der Luft, danach läuft die Zeit und das Feld wird abgelesen */
test('Minecraft: Wasser, Lava und Redstone', () => {
  const r = seite({ welt: 'mc' }), M = r.js('MCW'), { ID, B } = M, zeilen = [];
  const gang = (s, wer = []) => {
    for (let i = 0; i < s * 20; i++) M.gang(0.05, wer);
  };
  const lesen = () => {
    const l = [];
    for (let y = 8; y <= 31; y++) for (let x = -20; x <= 20; x++) l.push(M.at(x, y));
    return [l, M.g.crit.map(e => nimm(e, TIER))];
  };
  const bau = (name, dinge, tue, wer) => {
    M.g = M.neueWelt('überleben', 5);
    for (let x = -20; x <= 20; x++) for (let y = 8; y <= 30; y++) M.set(x, y, y === 30 ? 3 : 0);
    for (const [x, y, n] of dinge) M.set(x, y, n);
    const bild = [];
    for (const s of [0.5, 0.3, 1.5, 4, 8]) {
      gang(s, wer);
      bild.push(abdruck(lesen()));
      if (tue) tue();
    }
    const reihe = Array.from({ length: 21 }, (_, i) => zeichen(B[M.at(i - 10, 29)])).join('');
    zeilen.push(`${name}: ${reihe} | ${bild.join(' ')}`);
  };
  const kabel = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => [a + i, 29, ID.leitung]);
  const hebel = x => () => M.bediene(x, 29);
  bau('Wasser auf der Ebene', [[0, 29, ID.wasser]]);
  bau('Wasser fällt', [[0, 14, ID.wasser], [5, 30, 0]]);
  bau('Wasser versiegt', [[0, 29, ID.wasser]], () => M.set(0, 29, 0));
  bau('Lava', [[0, 29, ID.lava]]);
  bau('Lava trifft Wasser', [[-3, 29, ID.wasser], [3, 20, ID.lava]]);
  bau('Schwamm', [[0, 29, ID.wasser]], () => M.set(3, 29, ID.schwamm));
  bau('Leitung und Lampe', [[-10, 29, ID.hebel], ...kabel(-9, 8), [4, 29, ID.verst], [9, 29, ID.redlampe]], hebel(-10));
  bau('Fackel kehrt um', [[0, 29, 3], [0, 28, ID.redfackel], [-1, 29, ID.hebel]], hebel(-1));
  bau('Klebriger Kolben', [[-1, 29, ID.hebel], [0, 29, ID.klebkolben], [1, 29, ID.goldb], [2, 29, 3]], hebel(-1));
  bau('Knopf und Eisentür', [[0, 29, ID.knopfS], [1, 29, ID.eisentuer], [1, 28, ID.eisentuer]], hebel(0));
  bau('Druckplatte', [[0, 29, ID.platteS], [1, 29, ID.noten], [2, 29, ID.tnt], [-1, 29, ID.spender]], null, [
    { x: 0.5, y: 29.99 },
  ]);
  bau('Beobachter', [[0, 29, ID.beob], [-1, 29, ID.birne]], () => M.set(1, 29, M.at(1, 29) ? 0 : 3));
  assert.deepEqual(r.TEST.fehler, []);
  vergleiche('mc-wasser-redstone', zeilen);
});

/* Eine Runde spielen und alle takt Sekunden festhalten, wie es steht. jede: was der Test in jedem Schritt zusätzlich
   tut */
function spiele(r, saat, sekunden, { takt = 10, jede = null } = {}) {
  const { spiel: G, ST } = r, zeilen = [], tue = mc.steuere(r, saat);
  for (let i = 0; i <= sekunden * 30; i++) {
    const g = r.js('MCW.g');
    if (i % (takt * 30) === 0) {
      const malen = i % (takt * 60) === 0 ? () => G.draw(ST.c) : null;
      zeilen.push(zeile(r, `${String((i / 30) | 0).padStart(3)} s ${mc.kurz(g)}`, stand(r), malen));
    }
    tue(g, i);
    if (jede) jede(g, i);
    if (ST.mode !== 'play') r.js('setMode')('play');
    r.weiter(1000 / 30);
    G.update(1 / 30);
  }
  ST.keys.clear();
  assert.deepEqual(r.TEST.fehler, []);
  return zeilen;
}

test('Minecraft: Überleben mit Handwerk', () => {
  const r = seite({ welt: 'mc', saat: 11 });
  neueWelt(r, 4711, 'überleben');
  const M = r.js('MCW'),
    { ID } = M,
    rezept = f => M.REZ.findIndex(f);
  const PLAN = [
    q => q.e === 7,
    q => q.e === ID.stock,
    q => q.e === ID.werkbank,
    q => q.w === 'pick' && q.s === 1,
    q => q.w === 'schwert' && q.s === 1,
    q => q.e === 11,
    q => q.e === ID.ofen,
    q => q.w === 'pick' && q.s === 2,
  ];
  const zeilen = spiele(r, 11, 150, {
    jede: (g, i) => {
      if (i === 30) Object.assign(g.inv, { 5: 20, 3: 40, [ID.kohle]: 5, [ID.brot]: 6 });
      if (i % 120 === 60 && i / 120 < PLAN.length) knopf(r, 'mach', { i: rezept(PLAN[Math.floor(i / 120)]) });
      if (i === 2000) g.day = 0.7;
    },
  });
  vergleiche('mc-ueberleben', zeilen);
});

test('Minecraft: Kreativ durch alle Reiche, mit Wächter und Drache', () => {
  const r = seite({ welt: 'mc', saat: 12 });
  neueWelt(r, 'Haus am See', 'kreativ');
  const M = r.js('MCW'), orte = [[0, 0], [700, 0], [-1500, 0], [40, 190], [40, 235], [M.ENDX, 0], [5000, 0]];
  const zeilen = spiele(r, 12, 140, {
    jede: (g, i) => {
      if (i % 600 === 0) {
        // alle 20 Sekunden woanders hin
        const [x, y] = orte[(i / 600) % orte.length];
        Object.assign(g.p, { x: x + 0.5, y: y || M.oben(x) - 3, vx: 0, vy: 0, hp: 10 });
        g.cx = undefined;
      }
      if (i === 2400) {
        g.mode = 'überleben';
        g.crit.push(M.neuTier('waechter', g.p.x + 4, g.p.y - 1));
      }
      if (i === 3000) g.crit.push(M.neuTier('drache', g.p.x + 8, g.p.y - 6));
      if (i % 90 === 0) g.p.hp = 10;
    },
  });
  vergleiche('mc-kreativ', zeilen);
});

test('Minecraft: Jedes Tier bewegt sich wie bisher', () => {
  const r = seite({ welt: 'mc', saat: 13 }), M = r.js('MCW'), zeilen = [];
  for (const typ of Object.keys(M.MOB)) {
    r.TEST.saeen(13);
    M.g = M.neueWelt('überleben', 42);
    M.g.day = 0.75;
    const y = M.oben(0), p = { x: 0.5, y: y - 0.01, vx: 0, vy: 0, f: 1, hp: 10, inv: 0 }, weg = [];
    const e = M.neuTier(typ, 5.5, y - 1);
    M.g.crit = [e];
    for (let i = 0; i < 240; i++) {
      M.g.crit = M.g.crit.slice(0, 12);
      M.critters(1 / 30, [p]);
      if (i % 30 === 29) weg.push(M.g.crit.map(q => nimm(q, TIER)));
    }
    r.TEST.saeen(14);
    const beute = Array.from({ length: 20 }, () => M.tierBeute(typ, 0));
    zeilen.push(`${typ}: ${e.x.toFixed(2)}/${e.y.toFixed(2)} | ${abdruck(weg)} Beute ${abdruck(beute)}`);
  }
  vergleiche('mc-tiere', zeilen);
});

test('Minecraft: Sichern und Laden, Welten von früher', () => {
  const r = seite({ welt: 'mc', saat: 21 }), zeilen = [];
  const speicher = () => [...r.TEST.speicher].filter(([k]) => k.startsWith(ALT)).sort();
  neueWelt(r, 99, 'überleben', 'Gesichert');
  spiele(r, 21, 20);
  knopf(r, 'sichern');
  const vorher = stand(r),
    id = JSON.parse(r.TEST.speicher.get(LISTE))[0].id,
    text = r.TEST.speicher.get(ALT + '-' + id);
  zeilen.push(
    `Gesichert: ${speicher()
      .map(q => q[0].replace(id, '<id>'))
      .join(', ')} | Text ${abdruck(text)}`
  );

  /* In einer frischen Seite wieder öffnen: Blöcke, Tasche und Ort sind dieselben */
  const n = seite({ welt: 'mc', saat: 22, speicher: Object.fromEntries(speicher()) });
  knopf(n, 'go', { id });
  const nachher = stand(n);
  assert.equal(abdruck(nachher[4]), abdruck(vorher[4]), 'gebaute Blöcke');
  const bleibt = s => [s[0].filter((_, i) => !['bio', 'bio2'].includes(WELT[i])), s[1].slice(0, 2)];
  assert.equal(abdruck(bleibt(nachher)), abdruck(bleibt(vorher)), 'Tasche, Werkzeug und Ort');
  zeilen.push(`Geladen: ${abdruck(nachher.slice(0, 2))}`);

  /* Welt der allerersten Fassung: 76×58 Felder als Text in einem einzigen Eintrag */
  const B = 76,
    felder = [],
    top = Array(B).fill(15);
  const schicht = y => (y < 15 ? 0 : y > 56 ? 12 : y === 15 ? 1 : y < 19 ? 2 : y < 40 ? 3 : 4);
  for (let y = 0; y < 58; y++) for (let x = 0; x < B; x++) felder.push(schicht(y));
  felder[10 * B + 40] = 7;
  const v1 = {
    m: String.fromCharCode(...felder.map(v => v + 65)),
    top,
    mode: 'überleben',
    p: [41.5, 14.99, 4],
    inv: [{ b: 5, n: 9 }, { b: 8, n: 7 }],
    sel: 2,
    pick: 2,
    got: [0, 0, 0, 20, 0, 9, 0, 0, 5, 2, 0, 0, 0],
    made: 3,
    lit: true,
    goal: 6,
    time: 500,
    day: 0.3,
  };
  const a = seite({ welt: 'mc', saat: 23, speicher: { [ALT]: v1 } });
  a.js('toMenu')();
  assert.ok(!a.TEST.speicher.has(ALT), 'die alte Welt ist in die Liste umgezogen');
  const aid = JSON.parse(a.TEST.speicher.get(LISTE))[0].id;
  knopf(a, 'go', { id: aid });
  const M = a.js('MCW');
  assert.equal(M.at(2, 10 + M.ALTY), 7, 'das alte Brett steht noch');
  zeilen.push(
    `Erste Fassung: bei ${M.g.p.x}/${M.g.p.y.toFixed(2)}, Ziel ${M.g.goal} | ${abdruck(stand(a))} ` +
      `Boden ${abdruck(Array.from({ length: 200 }, (_, i) => M.dach(i - 100)))}`
  );

  /* Welt vor dem Landschaftsumbau: ohne v1 und oh. Wo gebaut wurde, bleibt das Land von damals */
  const d = JSON.parse(text);
  delete d.v1;
  delete d.v2;
  delete d.oh;
  delete d.adv;
  const eintrag = { id: 'frueher1', n: 'Früher', m: 'u', t: 1, z: 20, f: 0 };
  const f = seite({ welt: 'mc', saat: 24, speicher: { [LISTE]: [eintrag], [ALT + '-frueher1']: d } });
  knopf(f, 'go', { id: 'frueher1' });
  knopf(f, 'neuland', { id: 'frueher1' });
  const F = f.js('MCW');
  zeilen.push(
    `Vor dem Umbau: ${abdruck(stand(f))} ` + `Boden ${abdruck(Array.from({ length: 400 }, (_, i) => F.dach(i - 200)))}`
  );
  vergleiche('mc-speicher', zeilen);
});
