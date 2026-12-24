'use strict';
/* Minecraft: behobene Fehler und die Einstellungen. Hier steht, was gelten soll, ohne Prüfwerte: Boden bei jeder
   Bildrate, ruhige Monster, Rennen über Stufen, Höhengrenze, die Schalter und das Weiterreichen der Skins. */
const test = require('node:test');
const assert = require('node:assert');
const { seite, server, verbinde, abdruck, vergleiche } = require('./werkzeug.js');
const { knopf } = require('./mensch.js');

/* Eine Welt mit ebenem Steinboden auf Höhe 40 und freiem Himmel, die Figur steht bei x = 0.5 darauf */
function ebene({ m = 'überleben', mcs } = {}) {
  const r = seite({ welt: 'mc', saat: 5, stand: { mcs } });
  knopf(r, 'neu');
  const $ = k => r.js('document').getElementById(k);
  $('wN').value = 'Probe';
  $('wS').value = '42';
  knopf(r, 'anlegen', { m });
  const M = r.js('MCW'), g = M.g;
  for (let x = -30; x <= 60; x++) for (let y = 20; y <= 44; y++) M.set(x, y, y >= 40 ? 3 : 0);
  Object.assign(g.p, { x: 0.5, y: 40, vx: 0, vy: 0 });
  g.crit = [];
  M.critters = () => {};
  const lauf = (s, hz = 60, je = () => {}) => {
    for (let i = 0; i < s * hz; i++) {
      r.spiel.update(1 / hz);
      je(g.p);
    }
  };
  lauf(0.5);
  return { r, M, g, p: g.p, keys: r.ST.keys, lauf };
}

test('Minecraft: Wer steht, steht bei jeder Bildrate', () => {
  for (const hz of [30, 60, 144, 165, 240]) {
    const { p, lauf } = ebene();
    let luft = 0;
    lauf(1, hz, q => (luft += !q.gr));
    assert.equal(luft, 0, `${hz} Bilder je Sekunde`);
    assert.equal(p.y, 40);
  }
});

test('Minecraft: Ein Monster am Spieler dreht sich nicht ständig um', () => {
  const r = seite({ welt: 'mc', saat: 5 }), M = r.js('MCW');
  M.g = M.neueWelt('überleben', 42);
  M.g.day = 0.75;
  const y = M.oben(0), p = { x: 0.5, y: y - 0.01, vx: 0, vy: 0, f: 1, hp: 10, inv: 0 }, e = M.neuTier('zombie', 3.5, y - 1);
  let drehungen = 0, f = e.f;
  for (let i = 0; i < 600; i++) {
    M.g.crit = [e];
    M.critters(1 / 60, [p]);
    if (i > 300 && e.f !== f) drehungen++;
    f = e.f;
  }
  assert.ok(drehungen <= 5, `${drehungen} Drehungen in fünf Sekunden`);
});

/* Eine Stufe nach oben bei x = 12 */
const stufe = M => {
  for (let x = 12; x <= 60; x++) M.set(x, 39, 3);
};
test('Minecraft: Automatisch springen lässt sich abschalten, eine Stufe bremst das Rennen nicht', () => {
  const an = ebene();
  stufe(an.M);
  an.keys.add('KeyD');
  let vorher = 0, abbruch = 0;
  an.lauf(4, 60, p => {
    if (vorher > 1 && p.lauf < vorher - 0.1) abbruch++;
    vorher = p.lauf;
  });
  assert.ok(an.p.x > 14 && an.p.y <= 39, 'die Stufe geht von allein');
  assert.equal(abbruch, 0, 'das Rennen läuft weiter');
  const aus = ebene({ mcs: { sprung: 0 } });
  stufe(aus.M);
  aus.keys.add('KeyD');
  aus.lauf(4);
  assert.ok(aus.p.x < 12 && aus.p.y === 40, 'ohne den Schalter bleibt man davor stehen');
});

test('Minecraft: Automatisch rennen lässt sich abschalten, Umschalt rennt trotzdem', () => {
  const weit = (mcs, taste) => {
    const { p, keys, lauf } = ebene({ mcs });
    keys.add('KeyD');
    if (taste) keys.add(taste);
    lauf(4);
    return p.x;
  };
  const geht = weit({ renn: 0 });
  assert.ok(weit() > geht + 2, 'mit dem Schalter kommt man weiter');
  assert.ok(weit({ renn: 0 }, 'ShiftLeft') > geht + 2, 'mit Umschalt auch');
});

test('Minecraft: Mausrad umkehren und Teilchen', () => {
  for (const [rad, platz] of [[0, 1], [1, 8]]) {
    const { r, g } = ebene({ mcs: { rad } });
    g.sel = 0;
    r.spiel.wheel(1);
    assert.equal(g.sel, platz);
  }
  const { g, lauf } = ebene({ mcs: { teile: 0 } });
  g.fx.push({ x: 0, y: 30, vx: 0, vy: 0, t: 9, l: 9, c: '#fff' });
  lauf(0.1);
  assert.equal(g.fx.length, 0);
});

test('Minecraft: Wer in Kreativ hoch hinausfliegt, bleibt über der Grenze des Servers', () => {
  const { p, keys, lauf } = ebene({ m: 'kreativ' });
  p.fly = true;
  p.y = -30;
  keys.add('Space');
  let hoch = 0;
  lauf(4, 60, q => (hoch = Math.min(hoch, q.y)));
  assert.ok(hoch >= -38 && hoch < -30, `höchster Punkt ${hoch}`);
});

test('Minecraft online: Skins gehen an alle in der Welt, auch an Spätere, Unfug nicht', () => {
  const s = server({ saat: 7 }),
    seiten = ['Anna', 'Ben'].map((name, i) =>
      seite({ welt: 'mc', saat: 70 + i, stand: { name, mcs: { skin: ['winter', 'justus'][i] } } })
    ),
    leitung = verbinde(s, seiten),
    rein = s.dienst.rein,
    nr = {};
  s.dienst.rein = (id, wer) => {
    nr[wer] = id;
    rein(id, wer);
  };
  /* Erst Anna, dann Ben: Er kommt dazu, wenn ihr Skin schon da ist */
  for (const q of seiten) {
    knopf(q, 'online');
    q.js('document').getElementById('nzN').value = q.S.name;
    knopf(q, 'nz-los', { w: 'k' });
    for (let i = 0; i < 20; i++) leitung.weiter(30);
  }
  const [anna, ben] = leitung.letzte;
  assert.deepEqual([anna.skin[3], ben.skin[3]], ['justus', 'winter']);
  for (const q of seiten) assert.deepEqual(q.TEST.fehler, []);

  /* Was kein Skin ist, reicht der Server nicht weiter, den nächsten richtigen schon */
  const sende = text => {
    delete anna.skin;
    s.dienst.text(nr.test1, JSON.stringify(['skin', 0, 1, 0, text]));
    leitung.weiter(30);
    return anna.skin && anna.skin[3];
  };
  assert.equal(sende('<img src=x>'), undefined);
  assert.equal(sende('winter'), 'winter');

  /* HD: 128 × 128 geht durch, 256 × 256 nicht. Geprüft wird der Anfang des PNG */
  const png = n => {
    const b = Buffer.alloc(60);
    b.set([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82]);
    b.writeUInt32BE(n, 16);
    b.writeUInt32BE(n, 20);
    return b.toString('base64');
  };
  for (let i = 0; i < 400; i++) leitung.weiter(100); // der Server nimmt nur alle paar Sekunden einen neuen
  assert.equal(sende(png(256)), undefined);
  assert.equal(sende(png(128)), png(128));
});

test('Minecraft: Ein Skin aus der alten Fassung bleibt, neben denen von Justus', () => {
  const alt = 'data:image/png;base64,alt',
    r = seite({ welt: 'mc', saat: 5, speicher: { 'was-justus-zockt-skin': JSON.stringify(alt) } }),
    menue = () => r.js('document').getElementById('menu').innerHTML;
  r.js('MCO').zeig = () => {}; // das nachgebaute Dokument kennt die Paketauswahl nicht
  r.js('GAMES').mc.act('einst', { dataset: {} });
  r.js('GAMES').mc.act('et', { dataset: { i: 'skin' } });
  assert.deepEqual([...menue().matchAll(/data-act="eskin" data-i="(\w+)" aria-pressed="(\w+)"/g)].map(m => m[1] + m[2]), [
    'justusfalse', 'winterfalse', 'eigentrue',
  ]);
  assert.match(menue(), /data-act="skinweg"/);
});

test('Minecraft: Die Figur schaut dahin, wohin man zeigt', () => {
  const { r, g, p, keys, lauf } = ebene(),
    zeig = (x, y) => r.spiel.move(r.ST.w / 2 + x, r.ST.h / 2 + y, { pointerId: 1, pointerType: 'mouse' });
  zeig(-300, 0);
  lauf(0.3);
  assert.equal(p.f, -1, 'links');
  zeig(300, -900);
  lauf(0.5);
  assert.equal(p.f, 1, 'rechts');
  assert.ok(p.k > 0.8 && p.k < 0.88, `Kopf hoch, aber nicht verrenkt: ${p.k}`);
  // genau auf der Figur zeigen: Sie bleibt, wie sie steht
  let wechsel = 0, vorher = p.f;
  for (let i = 0; i < 40; i++) {
    zeig((p.x - g.cx) * 48 + (i % 2 ? 4 : -4), 200);
    lauf(0.05);
    if (p.f !== vorher) wechsel++;
    vorher = p.f;
  }
  assert.equal(wechsel, 0, 'kein Hin und Her');
  // rückwärts: Blick nach rechts, Lauf nach links, die Beine laufen rückwärts
  zeig(300, 0);
  const w = p.walk, x = p.x;
  keys.add('KeyA');
  lauf(0.5);
  assert.ok(p.x < x - 1 && p.f === 1 && p.walk < w, `läuft rückwärts: ${x} ${p.x} ${p.f}`);
  // nur Tasten: nach 3 Sekunden zählt wieder die Laufrichtung
  lauf(3);
  assert.equal(p.f, -1);
  assert.ok(Math.abs(p.k) < 0.05);
  keys.delete('KeyA');
});

test('Minecraft: Hinter dem Menü rückt das Land bei jeder Bildrate gleichmäßig weiter', () => {
  for (const hz of [60, 75, 144, 240]) {
    const r = seite({ welt: 'mc', saat: 5 }), g = r.js('MCW').g, feld = r.js('GAMES').mc, T = 48, s = [];
    let x = g.cx;
    for (let i = 0; i < hz * 3; i++) {
      feld.idle(1 / hz);
      if (i > hz) s.push(Math.round((g.cx - x) * T * 100) / 100);
      x = g.cx;
    }
    const weit = s.filter(v => v), abstand = weit.length && s.length / weit.length;
    assert.equal(new Set(weit).size, 1, `${hz}: jeder Schritt gleich groß, war ${[...new Set(weit)]}`);
    assert.ok(Math.abs(abstand - Math.round(abstand)) < 0.05, `${hz}: jeder Schritt gleich lang, war ${abstand}`);
  }
});

test('Minecraft: Das eigene Texturpaket ist ein gültiges zip', async () => {
  const r = seite({ welt: 'mc', saat: 5 }), roh = [];
  r.js('globalThis').TextEncoder = TextEncoder;
  r.js('globalThis').Blob = class {
    constructor(l) {
      roh.push(...l);
    }
  };
  r.js('MCP').packe([['a.txt', Buffer.from('123456789')], ['b/ü.txt', Buffer.from('')]]);
  const z = Buffer.concat(roh.map(b => (b.buffer ? Buffer.from(b.buffer, b.byteOffset, b.byteLength) : Buffer.from(b))));
  assert.equal(z.readUInt32LE(14), 0xcbf43926, 'die bekannte Prüfsumme von 123456789');
  const ende = z.length - 22, inhalt = z.readUInt32LE(ende + 16);
  assert.equal(z.readUInt32LE(ende), 0x06054b50);
  assert.equal(z.readUInt16LE(ende + 10), 2);
  assert.equal(z.readUInt32LE(inhalt), 0x02014b50);
  assert.equal(inhalt + z.readUInt32LE(ende + 12), ende);
});

/* ---------- Landschaft der dritten Fassung ---------- */
const stueck = (M, c) => {
  const s = M.stueck(c);
  return abdruck([[...s.m], [...s.top], [...s.bi]]);
};
test('Minecraft: Die neue Landschaft entsteht überall gleich und ohne hängendes Wasser', () => {
  const M = seite({ welt: 'mc' }).js('MCW'), zeilen = [];
  for (const s of [1, 42, 4711, -77]) {
    M.g = M.neueWelt('überleben', s);
    const vor = [], zurueck = [];
    for (let c = -15; c <= 15; c++) vor.push(stueck(M, c));
    let haengt = 0;
    for (let x = -470; x < 470; x++)
      for (let y = 109; y < 190; y++)
        if (M.at(x, y) === M.ID.wasser && (!M.at(x, y + 1) || !M.at(x - 1, y) || !M.at(x + 1, y))) haengt++;
    assert.ok(haengt < 4, `Saat ${s}: ${haengt} Blöcke Wasser hängen in der Luft`);
    M.g = M.neueWelt('überleben', s);
    for (let c = 15; c >= -15; c--) zurueck.unshift(stueck(M, c));
    assert.deepEqual(zurueck, vor, 'die Reihenfolge ändert nichts');
    zeilen.push(`Saat ${s}: ${abdruck(vor)} fern ${stueck(M, 3000)} ${stueck(M, -9000)}`);
  }
  vergleiche('mc-landschaft3', zeilen);
});
test('Minecraft: Der Startplatz ist frei, und es gibt Eingänge zu Höhlen', () => {
  const M = seite({ welt: 'mc' }).js('MCW');
  let ein = 0;
  for (let s = 1; s <= 60; s++) {
    M.g = M.neueWelt('überleben', s * 104729);
    const y = M.hoehe(0);
    assert.ok(M.at(0, y) && !M.at(0, y - 1) && !M.at(0, y - 2) && y < M.SEE, `Saat ${s * 104729}`);
    for (let j = -12; j < 12; j++) if (M.eingang(j)) ein++;
  }
  assert.ok(ein > 500, `${ein} Eingänge auf 60 Welten`);
});
test('Minecraft: Eine Welt von früher fragt vor dem Umbau, und alles Gebaute bleibt', () => {
  const L = 'was-justus-zockt-welten', A = 'was-justus-zockt-welt-frueher1';
  const q = seite({ welt: 'mc', saat: 3 }), M = q.js('MCW');
  // eine Welt der zweiten Fassung mit einem Bau weit weg vom Start
  M.g = M.neueWelt('überleben', 4711);
  M.g.v2 = [-M.WEIT, M.WEIT];
  const bau = [];
  for (let x = 900; x < 910; x++) {
    M.set(x, 40, 7);
    bau.push(x);
  }
  const land = {}, block = M.at(900, 40);
  for (let c = -4; c <= 30; c++) land[c] = stueck(M, c);
  const d = JSON.stringify({ v: 2, n: 'Alt', mode: 'überleben', s: 4711, alt: null, v1: null, oh: 1, e: M.alsText(), p: [0.5, 50, 10] });
  const r = seite({
    welt: 'mc', saat: 4,
    speicher: { [L]: [{ id: 'frueher1', n: 'Alt', m: 'u', t: 1, z: 20, f: 0 }], [A]: JSON.parse(d) },
  });
  const vorher = r.TEST.speicher.get(A), N = r.js('MCW');
  knopf(r, 'go', { id: 'frueher1' });
  assert.match(r.js('document').getElementById('menu').innerHTML, /Neues Land/);
  r.spiel.idle(1 / 60);
  assert.ok(Number.isFinite(N.g.cx), 'die Kamera steht auch hinter der Frage');
  knopf(r, 'menu');
  assert.equal(r.TEST.speicher.get(A), vorher, 'Abbrechen ändert nichts');
  knopf(r, 'go', { id: 'frueher1' });
  knopf(r, 'neuland', { id: 'frueher1' });
  assert.deepEqual([...JSON.parse(r.TEST.speicher.get(A)).v2], [-160, 1088]);
  for (const x of bau) assert.equal(N.at(x, 40), block, 'der Bau steht noch');
  // am Rand liegen Bauwerke, die halb draußen sind: Die äußersten zwei Stücke dürfen abweichen
  for (let c = -3; c <= 30; c++) assert.equal(stueck(N, c), land[c], `Stück ${c} ist wie vorher`);
  assert.notEqual(N.hoehe(3000), M.hoehe(3000));
  r.js('toMenu')();
  knopf(r, 'go', { id: 'frueher1' });
  assert.equal(r.ST.mode, 'play', 'gefragt wird nur einmal');
});
test('Minecraft online: Der Server hebt die alten Welten einmal auf und baut dann um', () => {
  const M = seite({ welt: 'mc' }).js('MCW');
  M.g = M.neueWelt('überleben', 4711);
  M.g.v2 = [-M.WEIT, M.WEIT];
  M.set(700, 40, 7);
  const alt = JSON.stringify({ v: 2, id: 'gemeinsam', s: 4711, alt: null, v1: null, dr: 1, oh: 1, day: 0.4, e: M.alsText() });
  const s = server({ saat: 5, dateien: { 'welt-ueberleben': alt } }), D = s.TEST.dateien;
  assert.equal(D['welt-ueberleben-alt4'], alt, 'die Kopie ist die Datei von vorher');
  s.dienst.ende();
  const neu = JSON.parse(D['welt-ueberleben']);
  assert.deepEqual([neu.v2, neu.id, neu.dr, neu.e], [[-160, 864], 'gemeinsam', 1, JSON.parse(alt).e]);
  // beim nächsten Start keine zweite Kopie
  const vorher = Object.keys(D).length, z = server({ saat: 6, dateien: { ...D } }).TEST.dateien;
  assert.equal(Object.keys(z).filter(n => /-alt/.test(n)).length, 1);
  assert.ok(Object.keys(z).length <= vorher);
  // schrieb zwischendurch ein alter Server, bleibt die erste Kopie trotzdem liegen
  const rueck = { ...neu, dr: 2 };
  delete rueck.v2;
  const w = server({ saat: 7, dateien: { ...D, 'welt-ueberleben': JSON.stringify(rueck) } }).TEST.dateien;
  assert.equal(w['welt-ueberleben-alt4'], alt);
  assert.equal(JSON.parse(w['welt-ueberleben-alt4-2']).dr, 2);
});
