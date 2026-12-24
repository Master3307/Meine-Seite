'use strict';
/* Wofür: gemeinsames Werkzeug aller Tests. Lädt die Seite oder den Server in einen eigenen Raum und vergleicht
   Fingerabdrücke.
   Bietet: seite(), server(), verbinde(), abdruck(), vergleiche(), dazu die Dateilisten und lies().
   Braucht: nur Node. Die Räume selbst stehen in tests/raum/.

   Ändert der Umbau einen Namen oder einen Ort im Spielstand, wird nur hier und in den Tests nachgezogen.
   Die Werte in tests/werte/ bleiben dabei stehen: Daran sieht man, dass sich nichts anders verhält. */
const fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm'),
  assert = require('node:assert');

const WURZEL = path.join(__dirname, '..');
const lies = datei => fs.readFileSync(path.join(WURZEL, datei), 'utf8');

/* ---------- Dateilisten: gelesen wird dieselbe Stelle, die auch Seite und Server benutzen ---------- */
const SEITE = [...lies('index.html').matchAll(/<script src="([^"?]+)/g)].map(m => m[1]);
const LISTE = /for name in \[([^\]]+)\]/.exec(lies('server/server.swift'))[1];
const SERVER = [...LISTE.matchAll(/"([^"]+)"/g)].map(m => m[1]);
/* umgebung, raeume und konten liegen in server/, alles andere teilt sich der Server mit der Seite */
const ort = name => (fs.existsSync(path.join(WURZEL, 'server', name)) ? 'server/' + name : name);

/* ---------- Räume ---------- */
/* Ein gewöhnlicher Raum rechnet in Node ab 22.8 viel schneller als ein überwachter. Ältere kennen ihn nicht, dort
   dauert es nur länger */
const neuerRaum = () => vm.createContext((vm.constants && vm.constants.DONT_CONTEXTIFY) || {});
class Raum {
  constructor(dateien, davor) {
    this.ctx = neuerRaum();
    for (const d of ['tests/raum/fest.js', ...davor]) this.lade(d);
    this.TEST = this.js('TEST');
    this.dateien = dateien;
  }
  lade(datei) {
    vm.runInContext(lies(datei), this.ctx, { filename: datei });
  }
  /* Ausdruck im Raum auswerten. So kommt man auch an die Namen, die nicht an window hängen */
  js(text) {
    return vm.runInContext(text, this.ctx);
  }
  weiter(ms) {
    this.TEST.weiter(ms);
  }
}

/* Die ganze Seite. hash wählt die Welt wie in der Adresse, speicher ist der localStorage von früher,
   stand die Einstellungen daraus, ton schaltet das Mischpult dazu, malt hält schon beim Laden jeden Zeichenbefehl
   fest. fehlt: diese Datei kommt nicht an. Dann laden die übrigen trotzdem, wie im Browser */
function seite({ welt = 'bf', saat = 1, speicher = {}, stand = {}, ton = false, malt = false, fehlt } = {}) {
  const r = new Raum(SEITE, ['tests/raum/browser.js']);
  r.TEST.saeen(saat);
  const S = {
    w: welt, bf: 8, fn: 8, mc: 800, srv: true, q: [null, null, null, null], snd: true, rec: {},
    lvl: { bf: 1, fn: 1 }, name: 'Tester',
  };
  r.TEST.speicher.set('was-justus-zockt', JSON.stringify({ ...S, ...stand }));
  for (const [k, v] of Object.entries(speicher)) r.TEST.speicher.set(k, typeof v === 'string' ? v : JSON.stringify(v));
  if (ton) r.TEST.ton();
  r.TEST.malt = malt;
  for (const d of SEITE)
    if (d !== fehlt)
      try {
        r.lade(d);
      } catch (e) {
        if (!fehlt) throw e;
      }
  r.TEST.malt = false;
  r.spiel = r.js('GAMES.' + welt);
  r.ST = r.js('ST');
  r.S = r.js('S');
  hoere(r);
  return r;
}

/* Statt Ton: Welcher Klang wird wann gerufen? Das hält fest, dass jedes Ereignis seinen Klang behält */
function hoere(r) {
  const mit = (o, namen) => {
    for (const k of namen) {
      const alt = o[k];
      o[k] = function (...a) {
        r.TEST.merke('klang', k + zahlen(a));
        r.klaenge = (r.klaenge || 0) + 1;
        return alt.apply(o, a);
      };
      // klang.test.js erkennt daran, ob ein Klang einen Ort will
      Object.defineProperty(o[k], 'length', { value: alt.length });
    }
  };
  const zahlen = a => a.map(v => (typeof v === 'number' ? v.toFixed(2) : typeof v === 'string' ? v : '')).join();
  mit(r.js('Snd'), ['tone']);
  mit(r.js('BFK'), ['spiel']);
  mit(r.js('MCK'), ['ton', 'tier', 'block']);
  const sfx = r.js('FN.klang.sfx');
  mit(sfx, Object.keys(sfx));
}

function server({ saat = 1, dateien = {} } = {}) {
  const r = new Raum(SERVER, ['tests/raum/wirt.js']);
  r.TEST.saeen(saat);
  Object.assign(r.TEST.dateien, dateien);
  for (const d of SERVER) r.lade(ort(d));
  r.dienst = r.js('dienst');
  return r;
}

/* Seiten an einen Server hängen: Was die einen senden, kommt sofort beim anderen an.
   weiter(ms) dreht alle Uhren zusammen, letzte[seite][art] ist die jeweils letzte Nachricht, netz() die Prüfsumme über
   alles Gesendete */
function verbinde(s, seiten) {
  const wer = new Map(),
    letzte = seiten.map(() => ({}));
  let nr = 0, summe = 0, anzahl = 0;
  const merke = t => {
    summe = Math.imul(summe ^ parseInt(abdruck(t), 16), 16777619);
    anzahl++;
  };
  const verteile = () => {
    while (s.TEST.post.length) {
      const [an, was] = s.TEST.post.shift(), ziel = wer.get(an);
      if (!ziel) continue;
      merke(was);
      if (typeof was === 'number') {
        wer.delete(an);
        ziel.l.close(was);
        continue;
      }
      const m = JSON.parse(was);
      letzte[ziel.wem][m[0]] = m;
      if (ziel.l.onmessage) ziel.l.onmessage({ data: was });
    }
  };
  seiten.forEach((q, wem) => {
    q.TEST.leitungen.push = l => {
      const ich = ++nr, zu = l.close.bind(l);
      wer.set(ich, { l, wem });
      l.hin = t => {
        merke(t);
        s.dienst.text(ich, t);
      };
      l.close = code => {
        if (wer.delete(ich)) s.dienst.raus(ich);
        zu(code);
      };
      s.dienst.rein(ich, 'test' + wem);
      q.js('setTimeout')(() => {
        l.readyState = 1;
        l.onopen();
      }, 5);
      return ich;
    };
  });
  const weiter = ms => {
    s.weiter(ms);
    verteile();
    for (const q of seiten) q.weiter(ms);
    verteile();
  };
  return { weiter, letzte, netz: () => `${anzahl}/${hex(summe)}` };
}

/* ---------- Fingerabdrücke ---------- */
const rund = v => (typeof v === 'number' ? Math.round(v * 1e4) / 1e4 + 0 : v);
/* Kurze Prüfsumme über Zahlen, Texte, Listen und einfache Objekte. Gerundet, damit a+b+c und a+(b+c) gleich gelten */
function abdruck(v) {
  const t = JSON.stringify(v, (k, x) => (x === undefined ? null : rund(x)));
  let h = 2166136261;
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
  return (h >>> 0).toString(16).padStart(8, '0');
}
/* Nur diese Felder, der Reihe nach. So stört es nicht, wenn eine Figur später ein Feld dazubekommt */
const nimm = (o, felder) => (o ? felder.map(f => o[f]) : null);

/* Eine Zeile im Protokoll einer Runde: lesbarer Kurzstand, dann je eine Prüfsumme für Spielstand, Klang, Anzeige und
   Bild */
function zeile(r, kurz, stand, malen) {
  const s = r.TEST.spur;
  let bild = '';
  if (malen) {
    s.bild = 0;
    r.TEST.malt = true;
    r.TEST.nebenbei(7, () => malen());
    r.TEST.malt = false;
    bild = ' bild ' + hex(s.bild);
  }
  return `${kurz} | stand ${abdruck(stand)} klang ${r.klaenge || 0}/${hex(s.klang)} anzeige ${hex(s.anzeige)}${bild}`;
}
const hex = n => (n >>> 0).toString(16).padStart(8, '0');

/* Vergleicht mit dem Protokoll in tests/werte/. PRUEFWERTE=neu schreibt es neu: nur, wenn sich etwas mit Absicht ändert
   */
function vergleiche(name, zeilen) {
  const datei = path.join(__dirname, 'werte', name + '.txt'), ist = zeilen.join('\n') + '\n';
  if (process.env.PRUEFWERTE === 'neu') {
    fs.writeFileSync(datei, ist);
    return;
  }
  assert.ok(fs.existsSync(datei), `${name}: noch keine Prüfwerte. Anlegen mit PRUEFWERTE=neu node --test`);
  const soll = fs.readFileSync(datei, 'utf8').split('\n');
  const i = soll.findIndex((z, n) => z !== ist.split('\n')[n]);
  assert.ok(
    i < 0 && soll.length === ist.split('\n').length,
    `${name}: ab Zeile ${i + 1} anders.\n  vorher ${soll[i]}\n  jetzt  ${ist.split('\n')[i]}`
  );
}

module.exports = { WURZEL, SEITE, SERVER, ort, lies, seite, server, verbinde, abdruck, nimm, zeile, vergleiche };
