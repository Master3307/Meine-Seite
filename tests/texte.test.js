'use strict';
/* Hat jeder deutsche Text der Seite eine englische Fassung in gemeinsam/sprache.js? Texte, die in beiden Sprachen
   gleich bleiben (Namen wie EMP, dazu Farben, Tasten und Ähnliches), stehen in tests/namen.txt. */
const test = require('node:test');
const assert = require('node:assert');
const { SEITE, SERVER, ort, lies, seite } = require('./werkzeug.js');

/* mcwelt.js bringt die englischen Namen selbst mit ('Fackel|Torch') und hat unten einen eigenen Test. mcbild.js enthält
   nur Bilder, mcnamen.js nur Dateinamen aus dem Original */
const OHNE = ['sprache.js', 'mcwelt.js', 'mcbild.js', 'mcnamen.js', 'umgebung.js'];
const DATEIEN = [...new Set([...SEITE, ...SERVER.map(ort)])].filter(d => !OHNE.includes(d.split('/').pop()));

/* Alle Zeichenketten einer JS-Datei. Einsetzungen in Vorlagen werden {}, ihr Inhalt wird extra gelesen */
function ketten(s) {
  const aus = [], SONDER = { n: '\n', t: '\t' };
  function code(i, innen) {
    let vor = '';
    while (i < s.length) {
      const c = s[i];
      if (innen && c === '}') return i + 1;
      if (c === '{') {
        i = code(i + 1, true);
        vor = '}';
        continue;
      }
      if (s.startsWith('//', i)) {
        i = s.indexOf('\n', i);
        if (i < 0) return s.length;
        continue;
      }
      if (s.startsWith('/*', i)) {
        i = s.indexOf('*/', i) + 2;
        continue;
      }
      if (c === '"' || c === "'") {
        let j = i + 1, t = '';
        while (s[j] !== c) {
          if (s[j] !== '\\') t += s[j++];
          else if (s[j + 1] === 'u') {
            t += String.fromCharCode(parseInt(s.slice(j + 2, j + 6), 16));
            j += 6;
          } else {
            t += SONDER[s[j + 1]] || s[j + 1];
            j += 2;
          }
        }
        aus.push(t);
        i = j + 1;
        vor = '"';
        continue;
      }
      if (c === '`') {
        let j = i + 1, t = '';
        while (s[j] !== '`') {
          if (s[j] === '\\') {
            t += s[j + 1];
            j += 2;
          } else if (s.startsWith('${', j)) {
            j = code(j + 2, true);
            t += '{}';
          } else t += s[j++];
        }
        aus.push(t);
        i = j + 1;
        vor = '`';
        continue;
      }
      /* Ein Schrägstrich nach einem Zeichen wie ( oder = beginnt einen Suchausdruck, sonst wird geteilt */
      if (
        c === '/' &&
        (!vor ||
          '(,=:[!&|?{};+-*%<>~^'.includes(vor) ||
          /\b(return|typeof|case)\s*$/.test(s.slice(Math.max(0, i - 9), i)))
      ) {
        let j = i + 1, klammer = false;
        while (s[j] !== '/' || klammer) {
          if (s[j] === '\\') j++;
          else if (s[j] === '[') klammer = true;
          else if (s[j] === ']') klammer = false;
          j++;
        }
        i = j + 1;
        vor = '/';
        continue;
      }
      if (/\S/.test(c)) vor = c;
      i++;
    }
    return i;
  }
  code(0, false);
  return aus;
}

const ZEICHEN = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: '\u00a0', ensp: '\u2002' };
const klar = t =>
  t.replace(/&(\w+);/g, (g, n) => ZEICHEN[n] || g).replace(/&#(\d+);/g, (g, n) => String.fromCharCode(n));
const putz = t =>
  klar(t)
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^([.,:·] )+/, '');
/* Textstücke eines HTML-Schnipsels und die Texte seiner Attribute */
const teile = t => [
  ...[...t.matchAll(/(?:aria-label|placeholder|title|alt)="([^"]*)"/g)].map(m => m[1]),
  ...t.split(/<[^<>]*>/),
];
const CSS = new RegExp(
  [
    '^[#.\\[][\\w-]', '[;{}]\\s*$', '^[a-z-]+:[^ ]', '^(M|m)\\s*-?[\\d.]', '^rgba?\\(', '^\\d+ ?px', 'gradient',
    '^[a-z0-9_-]+$', '^[a-z0-9_.-]*/[a-z0-9_./-]*$', '^[\\w.-]+\\.(png|jar|json|properties|mcmeta)$',
    '^:', '^(@media|border:|0 [.:#])', '^[A-Za-z]$', '^var\\(', '^--',
  ].join('|')
);
const istText = x => /[A-Za-zÄÖÜäöüß]{2}/.test(x.replace(/\{\}/g, '')) && !CSS.test(x.replace(/\{\}/g, '0'));

function sichtbar() {
  const alle = new Map();
  for (const datei of ['index.html', ...DATEIEN]) {
    let l = datei.endsWith('.html') ? [lies(datei).replace(/<(script|style)[\s\S]*?<\/\1>/g, '')] : ketten(lies(datei));
    /* 'Deutsch|English' in einer Zeichenkette: Die Übersetzung steht gleich dabei */
    const paar = new Set(l.filter(t => /^[A-ZÄÖÜ][^|]*\|[A-Z0-9][^|]*$/.test(t)).map(t => t.split('|')[0]));
    l = l.filter(t => !paar.has(t.split('|')[0]));
    for (const t of l) for (const x of teile(t).map(putz)) if (istText(x) && !alle.has(x)) alle.set(x, datei);
  }
  return alle;
}

const englisch = () => seite({ speicher: { 'was-justus-zockt-sprache': 'en' } }).js('SPRACHE.t');

test('Jeder sichtbare Text hat eine englische Fassung', () => {
  const t = englisch(), alle = sichtbar(), namen = new Set(lies('tests/namen.txt').split('\n')), fehlt = [];
  assert.equal(t('Welle 3'), 'Wave 3', 'die Seite steht auf Englisch');
  assert.ok(alle.size > 1200, `nur ${alle.size} Texte gefunden, die Suche greift nicht mehr`);
  for (const [x, datei] of alle)
    if (!namen.has(x) && ['7', 'Uwe'].every(w => t(x.replace(/\{\}/g, w)) === x.replace(/\{\}/g, w)))
      fehlt.push(`${datei}: ${x}`);
  assert.deepEqual(fehlt, [], 'Eintrag in sprache.js fehlt, oder der Name gehört in tests/namen.txt');
});

test('Zahlen, Daten und Namen werden richtig übertragen', () => {
  const t = englisch(),
    soll = {
      '1.119': '1,119',
      '5,7 % Siegquote': '5.7% win rate',
      EMP: 'EMP',
      Minecraft: 'Minecraft',
      Railgun: 'Railgun',
      '16.7 ms': '16.7 ms',
      'Stand: 20. Dezember 2026, Quelle: fortnite.gg': 'As of December 20, 2026, source: fortnite.gg',
      'Schwer · 12 von 1.000': 'Hard · 12 of 1,000',
      'Sturmgewehr (Gold) nehmen': 'Take Assault Rifle (Gold)',
      constructor: 'constructor',
    };
  for (const [de, en] of Object.entries(soll)) assert.equal(t(de), en);
});

test('Das Plus vor einer Zahl bleibt auf Englisch stehen', () => {
  const t = englisch();
  assert.deepEqual(['+50 %', '+3 Erde', '+5 Holz'].map(s => t(s)), ['+50%', '+3 Dirt', '+5 wood']);
});

test('Minecraft: Blöcke, Tiere, Landschaften und Rezepte haben einen englischen Namen', () => {
  const r = seite({ welt: 'mc', speicher: { 'was-justus-zockt-sprache': 'en' } }),
    M = r.js('MCW'),
    t = r.js('SPRACHE.t');
  const dinge = [...M.B, ...Object.values(M.MOB), ...M.BIOM, ...Object.values(M.VZ), ...Object.values(M.GR)].filter(
    Boolean
  );
  assert.deepEqual(
    dinge.filter(x => !x.n || !x.e || (t(x.n) === x.n && x.e !== x.n)).map(x => x.n),
    []
  );
  assert.deepEqual(
    M.REZ.filter(q => q.w && t(q.name) !== q.en).map(q => q.name),
    []
  );
});
