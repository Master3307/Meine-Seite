'use strict';
/* Wofür: die kleinsten Helfer für alles andere, ohne Bild, Ton und Netz. Läuft auf der Seite und auf dem Server.
   Bietet: GAMES (hier meldet sich jedes Spiel an), Rechenhelfer, Zufall aus einer Saat, Texte säubern,
   den Speicher im Browser (S ist der gemerkte Stand der Seite) und FASSUNG.
   Braucht: nichts. */
const GAMES = {};

/* Die Sprache zwischen Seite und Server. Bei jeder Änderung an den Nachrichten um eins erhöhen */
const FASSUNG = 3;

/* ---------- Rechnen ---------- */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
  lerp = (a, b, t) => a + (b - a) * t,
  dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
  num = n => Math.round(n).toLocaleString('de-DE');

/* Wo steht T in einer Liste [[Zeit, …], …]? Der Eintrag davor, der danach (fehlt am Ende) und der Anteil dazwischen */
const zwischen = (l, T) => {
  let i = l.length - 1;
  while (i > 0 && l[i][0] > T) i--;
  const a = l[i], b = l[i + 1];
  return [a, b, b ? clamp((T - a[0]) / (b[0] - a[0] || 1), 0, 1) : 0];
};

/* ---------- Zufall ---------- */
const rnd = (a, b) => a + Math.random() * (b - a),
  irnd = (a, b) => Math.floor(rnd(a, b + 1)),
  pick = a => a[Math.floor(Math.random() * a.length)];
/* Zufall mit festem Startwert: gleiche Zahl, gleiche Folge. So bekommt im Tages-Einsatz jeder dieselben Wellen, und
   Server und Browser bauen dieselbe Insel */
function zufall(n) {
  let s = n | 0;
  const f = () => {
    s = (s + 0x6d2b79f5) | 0;
    let r = Math.imul(s ^ (s >>> 15), 1 | s);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
  f.r = (a, b) => a + f() * (b - a);
  f.p = l => l[Math.floor(f() * l.length)];
  f.i = () => Math.floor(f() * 2147483647);
  return f;
}
/* Aus beliebigen Werten ein Startwert, und ein ganz neuer */
const saatAus = (...a) => {
    let h = 2166136261;
    for (const x of a) {
      const s = String(x);
      for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      h ^= 124;
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  },
  neueSaat = () => Math.floor(Math.random() * 2147483647);

/* ---------- Texte ---------- */
/* Fremder Text in HTML: immer durch esc */
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
/* Spitzname: nur Buchstaben, Ziffern und _ . - */
const nameSauber = s =>
  s
    .normalize('NFC')
    .replace(/[^\p{L}\p{N} _.-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 14);

/* ---------- Speicher im Browser ---------- */
const KEY = 'was-justus-zockt';
let S = {
  w: 'bf', bf: 8, fn: 8, mc: 800, srv: true, q: [null, null, null, null], snd: true, rec: {}, lvl: { bf: 1, fn: 1 },
  name: '',
};
/* Der Speicher kann voll oder gesperrt sein, dann läuft die Seite ohne ihn weiter. lege sagt, ob es ging, und löscht
   bei null */
const lege = (k, v) => {
  try {
    if (v == null) localStorage.removeItem(k);
    else localStorage.setItem(k, JSON.stringify(v));
    return true;
  } catch (e) {
    return false;
  }
};
const load = k => {
  try {
    return JSON.parse(localStorage.getItem(k));
  } catch (e) {
    return null;
  }
};
const save = () => lege(KEY, S);
