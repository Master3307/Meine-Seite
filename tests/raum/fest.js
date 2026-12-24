'use strict';
/* Wofür: macht jeden Lauf wiederholbar. Läuft im Testraum vor allen anderen Dateien, auf Seite und Server.
   Bietet: TEST mit Uhr, Zufall und Meldungen. Ersetzt Math.random, Date und die Winkelfunktionen.
   Braucht: nichts.

   Warum eigene Winkelfunktionen: sin, exp und die anderen rechnet jede JavaScript-Maschine ein klein wenig anders.
   Eine Runde mit 48 Figuren läuft dadurch nach ein paar Sekunden auseinander, und die Fingerabdrücke gälten nur für eine
   einzige Node-Version. Plus, Minus, Mal, Geteilt und Wurzel sind dagegen überall aufs Bit gleich. */
var TEST = {
  uhr: 1e6, // Millisekunden seit dem Laden, die Tests stellen sie weiter
  anfang: Date.UTC(2026, 11, 20, 12),
  fehler: [], // alles, was die Seite oder der Server als Fehler meldet
  saat: 1,
  saeen(n) {
    TEST.saat = n | 0;
  },
  /* f mit eigenem Zufall rechnen, ohne die Folge der Runde zu verschieben */
  nebenbei(n, f) {
    const alt = TEST.saat;
    TEST.saat = n;
    try {
      return f();
    } finally {
      TEST.saat = alt;
    }
  },
};

Math.random = () => {
  TEST.saat = (TEST.saat + 0x6d2b79f5) | 0;
  let r = Math.imul(TEST.saat ^ (TEST.saat >>> 15), 1 | TEST.saat);
  r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
  return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
};

{
  const Echt = Date;
  globalThis.Date = class extends Echt {
    constructor(...a) {
      if (a.length) super(...a);
      else super(Date.now());
    }
    static now() {
      return TEST.anfang + Math.round(TEST.uhr);
    }
  };
}

{
  const { sqrt, round, abs, PI } = Math, HALB = PI / 2, LN2 = 0.6931471805599453;
  /* Reihe über x mal x: 1 - q/n1·(1 - q/n2·(…)), die Teiler stehen von innen nach außen */
  const reihe = (q, teiler) => {
    let s = 1;
    for (const n of teiler) s = 1 - (q / n) * s;
    return s;
  };
  const SIN = [342, 272, 210, 156, 110, 72, 42, 20, 6], COS = [306, 240, 182, 132, 90, 56, 30, 12, 2];
  const falte = x => x - round(x / (2 * PI)) * 2 * PI;
  const sin = x => {
    let r = falte(x);
    if (r > HALB) r = PI - r;
    else if (r < -HALB) r = -PI - r;
    return r * reihe(r * r, SIN);
  };
  const cos = x => {
    const r = abs(falte(x)), s = r > HALB ? PI - r : r, c = reihe(s * s, COS);
    return r > HALB ? -c : c;
  };
  const atan = x => {
    if (x !== x) return x;
    if (abs(x) > 1) return (x > 0 ? HALB : -HALB) - atan(1 / x);
    let r = x, s = 0;
    for (let i = 0; i < 2; i++) r = r / (1 + sqrt(1 + r * r));
    for (let n = 21; n > 0; n -= 2) s = 1 / n - r * r * s;
    return 4 * r * s;
  };
  const atan2 = (y, x) => {
    if (x !== x || y !== y) return NaN;
    const minus = y < 0 || Object.is(y, -0);
    if (x > 0) return atan(y / x);
    if (x < 0) return atan(y / x) + (minus ? -PI : PI);
    if (y !== 0) return minus ? -HALB : HALB;
    return Object.is(x, -0) ? (minus ? -PI : PI) : y;
  };
  const exp = x => {
    if (x > 709) return Infinity;
    if (x < -745) return 0;
    let r = x, k = 0, s = 1;
    while (abs(r) > 0.5) {
      r /= 2;
      k++;
    }
    for (let n = 14; n > 0; n--) s = 1 + (r / n) * s;
    while (k--) s *= s;
    return s;
  };
  const log = x => {
    if (!(x > 0)) return x === 0 ? -Infinity : NaN;
    if (x === Infinity) return x;
    let k = 0, s = 0;
    while (x > 1.5) {
      x /= 2;
      k++;
    }
    while (x < 0.75) {
      x *= 2;
      k--;
    }
    const t = (x - 1) / (x + 1);
    for (let n = 29; n > 0; n -= 2) s = 1 / n + t * t * s;
    return 2 * t * s + k * LN2;
  };
  const pow = (a, b) => {
    if (Number.isInteger(b) && abs(b) < 65) {
      let s = 1;
      for (let i = abs(b); i; i--) s *= a;
      return b < 0 ? 1 / s : s;
    }
    return a === 0 ? (b > 0 ? 0 : Infinity) : exp(b * log(a));
  };
  const hypot = (...a) => {
    let s = 0;
    for (const x of a) s += x * x;
    return sqrt(s);
  };
  const tanh = x => (x > 20 ? 1 : x < -20 ? -1 : (exp(2 * x) - 1) / (exp(2 * x) + 1));
  Object.assign(Math, {
    sin,
    cos,
    tan: x => sin(x) / cos(x),
    atan,
    atan2,
    exp,
    log,
    pow,
    hypot,
    tanh,
    asin: x => atan2(x, sqrt(1 - x * x)),
    acos: x => HALB - atan2(x, sqrt(1 - x * x)),
    sinh: x => (exp(x) - exp(-x)) / 2,
    cosh: x => (exp(x) + exp(-x)) / 2,
    log2: x => log(x) / LN2,
    log10: x => log(x) / log(10),
    cbrt: x => (x < 0 ? -pow(-x, 1 / 3) : pow(x, 1 / 3)),
    expm1: x => exp(x) - 1,
    log1p: x => log(1 + x),
  });
}
