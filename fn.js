'use strict';
/* Fortnite-Welt: „Letzte Insel“. Battle Royale von oben: abspringen, looten, klettern, bauen, Sturm überleben.
   In der Königsburg wartet RxttenKoenig als Boss. */
GAMES.fn = (() => {
  const F = '"Luckiest Guy",Impact,sans-serif';
  const LV = [
    { n: 'Locker', err: 0.2, dmg: 0.4, re: 0.75, see: 340, boss: 0.8 },
    { n: 'Normal', err: 0.13, dmg: 0.55, re: 0.5, see: 380, boss: 1 },
    { n: 'Knallhart', err: 0.075, dmg: 0.78, re: 0.28, see: 440, boss: 1.15 },
  ];
  const RAR = ['#9fb0c3', '#4fd02f', '#22a7ff', '#b655ff', '#ffb01f', '#fff04a'],
    RN = ['Grau', 'Grün', 'Blau', 'Lila', 'Gold', 'Mythisch'],
    RM = [1, 1.1, 1.2, 1.3, 1.42, 1.55];
  const WP = {
    pistole: { n: 'Pistole', d: 16, rate: 3.3, rng: 400, spr: 0.05, mag: 12, rel: 1.1, v: 950, len: 15 },
    sturm: { n: 'Sturmgewehr', d: 14, rate: 6.5, rng: 480, spr: 0.07, mag: 25, rel: 1.7, v: 1050, len: 24 },
    schrot: { n: 'Schrotflinte', d: 10, p: 7, rate: 1.15, rng: 240, spr: 0.19, mag: 5, rel: 1.9, v: 850, len: 21 },
    fern: { n: 'Jagdgewehr', d: 80, rate: 0.75, rng: 840, spr: 0.004, mag: 3, rel: 2.1, v: 1700, len: 30 },
    // gibt es nur beim Boss
    koenig: { n: 'Königsblitz', d: 18, rate: 9, rng: 600, spr: 0.045, mag: 45, rel: 1.6, v: 1300, len: 32 },
  };
  const NAMES = [
    'Turbotoast', 'Pixelkatze', 'Kaffeefahrt', 'Waldmeister', 'Sofakissen', 'Käptn Keks', 'Laserkohl', 'Zitronengras',
    'Brotdose', 'Nudelholz', 'Mondkalb', 'Wackelpudding', 'Blitzbirne', 'Gurkenglas', 'Knäckebrot', 'Kichererbse',
    'Dachlatte', 'Gummistiefel', 'Quarktasche', 'Donnerkeks', 'Flauschbart', 'Pommespanzer', 'Gartenzwerg',
    'Purzelbaum', 'Funkloch', 'Lichtschalter', 'Regenschirm', 'Backfisch', 'Schlafanzug', 'Socke Sauer', 'Toastbrot',
    'Erdnussflip', 'Fischstäbchen', 'Wolkenkratzer', 'Senfglas', 'Brausepulver', 'Kuchenkrümel', 'Luftmatratze',
    'Teekessel', 'Pfannkuchen', 'Hosentasche', 'Tintenfass', 'Radiergummi', 'Bleistift', 'Zahnbürste', 'Wasserbombe',
    'Igelfrisur',
  ];
  const COL = [
    ['#ffe500', '#c99a00', '#5b2fd6'], ['#ff5a5f', '#b92f3f', '#2b1c3a'], ['#12c2b0', '#0a8378', '#7b3a1d'],
    ['#ff8a1f', '#c25d08', '#1c1740'], ['#b655ff', '#7a2bc0', '#f2d27a'], ['#ff6fb5', '#c03d83', '#3b2413'],
    ['#7bd63f', '#4b9420', '#1b1b26'], ['#e8eef7', '#9fb0c3', '#b3472a'], ['#3d7bff', '#2149b5', '#e9b45c'],
    ['#ff4d3d', '#a9251b', '#f7e3c0'], ['#28d7ff', '#128ab0', '#5a2a12'], ['#c98f4f', '#8a5a28', '#151a2b'],
  ];
  const STORM = [[30, 26, 1800], [20, 20, 1100], [16, 16, 620], [13, 13, 300], [9, 11, 120], [6, 10, 0]],
    SDMG = [0, 2, 4, 6, 9, 13, 20],
    R0 = 3950,
    DAUER = STORM.reduce((s, q) => s + q[0] + q[1], 9);
  // Teamgrößen, Spieler je Runde, Sekunden fürs Aufhelfen, Leben je Sekunde am Boden, Kriechtempo
  const modus = () => (S.fnM = clamp(S.fnM | 0 || 1, 1, 4)),
    TEAM = ['Solo', 'Duo', 'Trio', 'Squad'],
    ALLE = 48,
    HILFE = 4,
    BLUT = 4,
    KRIECH = 72;
  /* Bewegung für 2D und 3D: Tempo in Einheiten je Sekunde, Höhe in Stufen, Zeiten in Sekunden. Der Server prüft mit
     denselben Werten. */
  const GANG = {
    lauf: 184, sprint: 260, duck: 110,
    ziel: 125, // aufrecht, Sprint, geduckt, beim Zielen
    // Rutschen: Tempo am Anfang und am Ende, Dauer auf ebenem Boden, Tempo dazu je Stufe bergab
    rutsch: 330, rutschEnde: 140, rutschZeit: 0.8, berg: 85,
    zurueck: 0.85, krone: 206 / 184,
    nass: 0.62, // Anteil rückwärts, mit Krone, im Wasser
    an: 0.12, aus: 0.1,
    luft: 0.35, // bis zum vollen Tempo, bis zum Stillstand, Anteil der Kontrolle in der Luft
    // so lange reicht der Sprint, so lange dauert die volle Erholung, so viel braucht es nach völliger Erschöpfung für
    // den nächsten
    ausdauer: 5, erholung: 4, matt: 1,
    puffer: 0.12,
    nachsicht: 0.1, // so früh vor der Landung und so spät nach einer Kante gilt die Sprungtaste noch
    klettern: 0.38,
    greifen: 0.12, // Hochziehen je Stufe, vom Boden und aus dem Sprung
    fallAb: 4, fall: 10,
    fallJe: 18, // Fallschaden: ab dieser Höhe, am Anfang, je weiterer Stufe
  };
  /* Biome: Boden, Flecken, Anhöhe (oben, hell, mittel, dunkel), Senke, Felskante, Bäume, Steine, Baumzahl */
  const BI = [
    {
      n: 'Wiese', g: '#5ccb4c', f: ['#49b541', '#73da5c'], hi: ['#86e26a', '#a9f28c', '#6ed257', '#4ba83f'],
      lo: '#3f9e3a', cl: ['#c2a877', '#9a7f52', '#705a36'], tree: [0, 1, 2], st: [0, 1], nt: 112,
    },
    {
      n: 'Schnee', g: '#e3eefd', f: ['#cddff6', '#f6fbff'], hi: ['#ffffff', '#ffffff', '#d5e4f8', '#adc4e4'],
      lo: '#b5cdec', cl: ['#a9bedd', '#8199c2', '#5c7298'], tree: [3, 4], st: [2], nt: 128,
    },
    {
      n: 'Wüste', g: '#f0c56c', f: ['#e2b055', '#ffdc92'], hi: ['#ffe2a6', '#fff3cf', '#f5cb7a', '#d3a04d'],
      lo: '#d39a47', cl: ['#e09a55', '#bd7638', '#8f5323'], tree: [5, 6], st: [3], nt: 70,
    },
    {
      n: 'Herbstwald', g: '#b9a842', f: ['#a5932f', '#cfbd55'], hi: ['#dccb62', '#eee085', '#c4b046', '#94812c'],
      lo: '#8d7c28', cl: ['#b08a55', '#886537', '#5f4321'], tree: [7, 8, 9], st: [4], nt: 182,
    },
    {
      n: 'Vulkan', g: '#5b4542', f: ['#4a3634', '#6e5551'], hi: ['#80655f', '#9c8078', '#6c524d', '#463330'],
      lo: '#3a2927', cl: ['#6d504a', '#4c3531', '#302020'], tree: [10, 11], st: [5], nt: 67,
    },
  ];
  const EDGE = 0.45; // ab diesem Höhenunterschied ist es eine Kante
  const REACH = 90; // so weit fliegt ein Schuss von unten über eine Kante
  const STUFE = 64; // so viele Einheiten ist eine Höhenstufe hoch
  const CELL = 170; // Raster für schnelle Treffer- und Kollisionsprüfung
  let w = 800,
    h = 500,
    sc = 1,
    fitS = 0.15,
    spr = {},
    g = null,
    stick = null,
    aimT = null,
    mouse = { x: 0, y: 0, on: false },
    fire = false,
    klick = false,
    t = 0,
    mini = null,
    big = null,
    luft = null;

  /* ---------- Klang: mit Richtung und Entfernung ---------- */
  const A = { t: 0, b: 2, hum: 0, beat: 0, i: 0, puls: 0 };
  /* o.at: Quelle auf der Karte, o.r: Hörweite */
  // g.ohr nur in 3D: links/rechts aus Sicht der Kamera
  const ear = o => {
    const p = g && auge(), s = o.at;
    if (!s || !p || s === p) return [1, 0];
    const x = s.x - p.x, v = Snd.ferne(Math.hypot(x, s.y - p.y), o.r || 900);
    return v === null ? null : [v, clamp((g.ohr ? x * g.ohr[0] + (s.y - p.y) * g.ohr[1] : x) / 420, -1, 1) * 0.75];
  };
  // tn: Ton, ns: Rauschen, air: Dauergeräusch, hush: Dauergeräusch aus, leer: neue Runde
  const { tn, ns, air, hush, leer } = Snd.sofort(ear);
  const sfx = {
    shot(e, k) {
      const m = e === g.p ? 1 : 0.6, o = { at: e, r: k === 'fern' ? 1500 : 1050 };
      if (k === 'pistole') {
        tn(560, 150, 0.08, 'square', 0.04 * m, o);
        ns(0.06, 0.06 * m, 2800, o);
      } else if (k === 'sturm') {
        tn(400, 110, 0.07, 'square', 0.034 * m, o);
        ns(0.07, 0.07 * m, 2000, o);
      } else if (k === 'schrot') {
        ns(0.26, 0.18 * m, 1800, { ...o, to: 260 });
        tn(150, 48, 0.18, 'triangle', 0.11 * m, o);
      } else if (k === 'fern') {
        tn(820, 80, 0.26, 'sawtooth', 0.045 * m, o);
        ns(0.28, 0.14 * m, 3600, { ...o, to: 320 });
        ns(0.5, 0.04 * m, 900, { ...o, wait: 0.18, to: 200 });
      } else {
        tn(1250, 260, 0.1, 'sawtooth', 0.026 * m, o);
        tn(620, 180, 0.08, 'square', 0.022 * m, o);
        ns(0.06, 0.04 * m, 5000, { ...o, ft: 'highpass' });
      }
    },
    step(e) {
      const h = e.hal,
        m = (e === g.p ? 1 : 0.9) * (e.boss ? 2.4 : h === 2 ? 0.3 : h === 1 ? 1.25 : 1),
        o = { at: e, r: e.boss ? 700 : h === 2 ? 140 : h === 1 ? 470 : 380 },
        b = e.wet ? 5 : g.I.bio(e.x, e.y);
      if (b === 5) ns(0.16, 0.09 * m, 900, { ...o, ft: 'bandpass', to: 420 });
      else if (b === 1) ns(0.08, 0.07 * m, 2700, { ...o, ft: 'bandpass', q: 1.4, to: 1700 });
      else if (b === 2) ns(0.07, 0.035 * m, 1500, o);
      else if (b === 3) {
        ns(0.06, 0.022 * m, 3800, { ...o, ft: 'highpass' });
        ns(0.05, 0.02 * m, 3000, { ...o, ft: 'highpass', wait: 0.05 });
      } else if (b === 4) {
        tn(170, 90, 0.05, 'triangle', 0.04 * m, o);
        ns(0.04, 0.04 * m, 1300, o);
      } else ns(0.06, 0.045 * m, 1000, o);
      if (e.boss) tn(70, 38, 0.16, 'sine', 0.14, o);
    },
    climb(e) {
      const o = { at: e, r: 340 };
      ns(0.14, 0.08, 700, { ...o, ft: 'bandpass', to: 1300 });
      tn(170, 290, 0.12, 'triangle', 0.035, o);
    },
    rutsch(e) {
      ns(0.6, 0.1, 1500, { at: e, r: 430, ft: 'bandpass', to: 380 });
    },
    land(e) {
      const o = { at: e, r: 420 };
      tn(130, 52, 0.12, 'sine', 0.08, o);
      ns(0.1, 0.05, 900, { ...o, to: 300 });
    },
    splash(e) {
      ns(0.4, 0.14, 1700, { at: e, r: 480, ft: 'bandpass', to: 300 });
    },
    wall(e) {
      const o = { at: e, r: 700 };
      for (const i of [0, 0.07, 0.14]) {
        tn(210 + i * 700, 140, 0.05, 'square', 0.035, { ...o, wait: i });
        ns(0.04, 0.06, 1600, { ...o, wait: i });
      }
    },
    chip(o) {
      ns(0.05, 0.05, 1400, { at: o, r: 600 });
      tn(240, 140, 0.05, 'square', 0.018, { at: o, r: 600 });
    },
    crash(o) {
      ns(0.35, 0.13, 2400, { at: o, r: 800, to: 260 });
      tn(180, 55, 0.22, 'square', 0.045, { at: o, r: 800 });
    },
    chop(o) {
      tn(190, 90, 0.07, 'square', 0.05, { at: o });
      ns(0.05, 0.06, 1500, { at: o });
    },
    mark(s) {
      s ? tn(950, 1500, 0.05, 'triangle', 0.05) : tn(1500, 1250, 0.035, 'square', 0.022);
    },
    glass(o) {
      ns(0.28, 0.07, 5200, { at: o, r: 900, ft: 'highpass' });
      tn(1900, 480, 0.26, 'triangle', 0.06, { at: o, r: 900 });
      tn(2600, 900, 0.18, 'triangle', 0.03, { at: o, r: 900, wait: 0.05 });
    },
    hurt() {
      tn(150, 60, 0.18, 'square', 0.06);
      ns(0.09, 0.07, 700);
    },
    frag() {
      [660, 880, 1320].forEach((f, i) => tn(f, f * 1.02, 0.12, 'square', 0.04, { wait: i * 0.06 }));
      tn(90, 40, 0.25, 'sine', 0.12);
    },
    gone(e) {
      ns(0.3, 0.09, 1800, { at: e, r: 900, to: 200 });
      tn(500, 120, 0.25, 'triangle', 0.04, { at: e, r: 900 });
    },
    hum(c, v) {
      tn(1568, 1580, 0.5, 'sine', 0.02 * v, { at: c, r: 330 });
      tn(2093, 2110, 0.45, 'sine', 0.012 * v, { at: c, r: 330, wait: 0.12 });
    },
    chest(r) {
      [523, 659, 784, 1047].forEach((f, i) => tn(f, f * 1.5, 0.2, 'triangle', 0.06, { wait: i * 0.06 }));
      ns(0.2, 0.05, 3200, { ft: 'highpass' });
      if (r) [1319, 1568, 2093].forEach((f, i) => tn(f, f, 0.35, 'triangle', 0.05, { wait: 0.28 + i * 0.1 }));
    },
    take(r) {
      const f = 440 * 1.14 ** r;
      tn(f, f * 2, 0.1, 'square', 0.045);
      if (r > 3) [1.5, 2, 3].forEach((k, i) => tn(f * k, f * k, 0.22, 'triangle', 0.05, { wait: 0.08 + i * 0.08 }));
    },
    drink() {
      [420, 520, 640, 800].forEach((f, i) => tn(f, f * 1.35, 0.09, 'sine', 0.07, { wait: i * 0.07 }));
      tn(1600, 2400, 0.2, 'sine', 0.025, { wait: 0.3 });
    },
    heal() {
      [392, 494, 587].forEach((f, i) => tn(f, f, 0.16, 'triangle', 0.06, { wait: i * 0.09 }));
    },
    wood() {
      tn(220, 330, 0.08, 'square', 0.045);
      tn(260, 390, 0.08, 'square', 0.03, { wait: 0.07 });
    },
    click(a = 1) {
      ns(0.03, 0.09 * a, 2600, { ft: 'bandpass', q: 2 });
      tn(900, 500, 0.03, 'square', 0.012 * a);
    },
    load(d) {
      sfx.click();
      ns(0.04, 0.07, 1500, { ft: 'bandpass', q: 2, wait: d * 0.5 });
      ns(0.03, 0.1, 3000, { ft: 'bandpass', q: 2, wait: d - 0.08 });
      tn(380, 620, 0.05, 'square', 0.02, { wait: d - 0.06 });
    },
    jump() {
      ns(0.7, 0.12, 600, { to: 1800, ft: 'bandpass' });
      tn(300, 120, 0.3, 'triangle', 0.04);
    },
    siren() {
      for (const i of [0, 0.55]) {
        tn(330, 640, 0.3, 'sawtooth', 0.055, { wait: i });
        tn(640, 330, 0.28, 'sawtooth', 0.05, { wait: i + 0.28 });
      }
    },
    beep() {
      tn(880, 880, 0.1, 'square', 0.045);
    },
    zap() {
      ns(0.12, 0.05, 4200, { ft: 'highpass' });
      tn(320, 90, 0.12, 'sawtooth', 0.025);
    },
    heart() {
      tn(72, 44, 0.12, 'sine', 0.14);
      tn(64, 40, 0.12, 'sine', 0.1, { wait: 0.17 });
    },
    burn() {
      ns(0.35, 0.05, 5000, { ft: 'highpass', to: 1500 });
      tn(400, 90, 0.25, 'sawtooth', 0.04);
    },
    roar(e) {
      const o = { at: e, r: 1300 };
      tn(120, 52, 1, 'sawtooth', 0.09, o);
      tn(91, 40, 1.1, 'sawtooth', 0.08, o);
      ns(0.9, 0.13, 420, { ...o, to: 120 });
      for (const i of [0, 0.17, 0.34])
        tn(260 - i * 160, 190 - i * 140, 0.13, 'square', 0.035, { ...o, wait: 1.05 + i });
    },
    charge(e, d) {
      const o = { at: e, r: 1300 };
      tn(180, 950, d, 'sawtooth', 0.06, o);
      tn(90, 470, d, 'square', 0.045, o);
    },
    boom(o, k = 1) {
      const q = { at: o, r: 1400 };
      ns(0.7, 0.26 * k, 1500, { ...q, to: 80 });
      tn(120, 28, 0.55, 'sine', 0.26 * k, q);
      ns(0.14, 0.1 * k, 5000, { ...q, ft: 'highpass' });
    },
    blitz(o) {
      ns(0.18, 0.1, 6500, { at: o, r: 1200, ft: 'highpass' });
      tn(2100, 110, 0.18, 'sawtooth', 0.05, { at: o, r: 1200 });
    },
    king() {
      [[392, 0], [523, 0.13], [659, 0.26], [784, 0.39], [659, 0.56], [784, 0.69], [1047, 0.82]].forEach(([f, i]) => {
        tn(f, f, 0.3, 'square', 0.04, { wait: i });
        tn(f / 2, f / 2, 0.34, 'triangle', 0.06, { wait: i });
      });
      [523, 659, 784, 1047].forEach(f => tn(f, f, 1.1, 'triangle', 0.035, { wait: 1 }));
    },
    win() {
      [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => {
        tn(f, f, 0.24, 'square', 0.05, { wait: i * 0.12 });
        tn(f / 2, f / 2, 0.26, 'triangle', 0.06, { wait: i * 0.12 });
      });
      [523, 659, 784, 1047, 1319].forEach(f => tn(f, f, 1.4, 'triangle', 0.04, { wait: 0.9 }));
    },
    lose() {
      [392, 330, 262, 196].forEach((f, i) => tn(f, f * 0.97, 0.32, 'triangle', 0.07, { wait: i * 0.2 }));
      ns(0.6, 0.08, 700, { to: 120 });
    },
  };
  /* Umgebung: Vögel, Wind, Grillen, Laub, Lava, Wasser, dazu Herzschlag, Truhenleuchten und Bossmusik */
  function ambient(dt) {
    const p = auge(), s = g.st;
    if ((A.t -= dt) <= 0) {
      A.t = 0.15;
      const b = g.I.bio(p.x, p.y),
        u = p.air > 0 ? p.air / 4.2 : 0,
        st = g.mode === 'run' && Math.hypot(p.x - s.x, p.y - s.y) > s.r;
      if (g.mode === 'fly') air(0.2, 130 + Math.sin(t * 9) * 12);
      else if (u > 0) air(0.07 + 0.09 * u, 420 + 500 * u);
      else if (st) air(0.22, 260 + Math.sin(t * 2) * 90);
      else if (b === 1) air(0.05 + 0.03 * Math.sin(t * 0.7), 560 + Math.sin(t * 0.43) * 200);
      else if (b === 4) air(0.08, 95);
      else if (b === 2) air(0.018, 900 + Math.sin(t * 0.5) * 300);
      else air(0.01, 420);
    }
    if (g.mode !== 'run' && g.mode !== 'seh') return;
    if ((A.b -= dt) <= 0) {
      A.b = rnd(1.1, 3.6);
      const q = { at: { x: p.x + rnd(-420, 420), y: p.y + rnd(-120, 120) }, r: 900 },
        b = g.I.bio(p.x, p.y),
        see = g.I.lakes.some(l => Math.hypot(l.x - p.x, l.y - p.y) < l.R + 140);
      if (see) for (let i = 0; i < 3; i++) ns(0.35, 0.05, 700, { ...q, ft: 'bandpass', to: 400, wait: i * 0.4 });
      else if (b === 0)
        for (let i = 0, f = rnd(2300, 3300), n = irnd(2, 5); i < n; i++)
          tn(f, f * rnd(1.1, 1.4), 0.07, 'sine', 0.02, { ...q, wait: i * 0.11 });
      else if (b === 1) ns(1.4, 0.05, 500, { ...q, ft: 'bandpass', to: 900 });
      else if (b === 2) for (let i = 0; i < 9; i++) tn(4300, 4250, 0.03, 'square', 0.004, { ...q, wait: i * 0.06 });
      else if (b === 3) {
        if (Math.random() < 0.5)
          for (let i = 0; i < 6; i++) ns(0.03, 0.08, 1300, { ...q, ft: 'bandpass', q: 3, wait: i * 0.07 });
        else ns(0.8, 0.022, 4200, { ...q, ft: 'highpass', to: 2500 });
      } else {
        tn(rnd(160, 220), 70, 0.16, 'sine', 0.07, q);
        tn(rnd(200, 260), 90, 0.12, 'sine', 0.05, { ...q, wait: 0.2 });
      }
    }
    if ((A.hum -= dt) <= 0) {
      A.hum = 0.62;
      let c = null, d = 300;
      for (const o of g.I.chests) {
        if (o.open || o.lock) continue;
        const q = dist(o, p);
        if (q < d) {
          d = q;
          c = o;
        }
      }
      if (c) sfx.hum(c, c.king ? 1.8 : 1);
    }
    if (p.hp < 30 && g.mode === 'run' && (A.puls -= dt) <= 0) {
      A.puls = 0.85;
      sfx.heart();
    }
    const K = g.boss.q;
    if (K.on && (A.beat -= dt) <= 0) {
      const f = K.ph === 2;
      A.beat = f ? 0.2 : 0.26;
      const i = A.i++ % 16;
      if (i % 4 === 0) tn(125, 42, 0.16, 'sine', 0.2);
      if (i % 4 === 2) ns(0.04, 0.035, 6500, { ft: 'highpass' });
      if (f && i % 8 === 4) ns(0.12, 0.08, 1900, { ft: 'bandpass' });
      if (i % 2 === 0) {
        const n = 55 * 2 ** ([0, 0, 3, 0, 5, 3, -2, f ? 6 : 1][i / 2] / 12);
        tn(n, n, 0.2, 'sawtooth', 0.045);
        tn(n * 2, n * 2, 0.14, 'square', 0.012);
      }
    }
  }
  /* ---------- Insel: Biome, Orte, Berge, Flüsse und Seen ---------- */
  const polar = (a, r) => [Math.cos(a) * r, Math.sin(a) * r],
    off = (x, y, a, r) => [x + Math.cos(a) * r, y + Math.sin(a) * r];
  const path = r => {
    const q = new Path2D();
    r.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y)));
    q.closePath();
    return q;
  };
  const blob = (x, y, r, n, j = 0.1) => {
    const b = rnd(0, TAU);
    return [...Array(n)].map((_, i) => off(x, y, b + (i / n) * TAU, r * rnd(1 - j, 1 + j)));
  };
  const inPoly = (p, x, y) => {
    let r = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [a, b] = p[i], [c, d] = p[j];
      if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) r = !r;
    }
    return r;
  };
  /* Abstand vom Mittelpunkt bis zum Rand in Richtung (nx, ny) */
  const edge = (p, x, y, nx, ny) => {
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length], ex = b[0] - a[0], ey = b[1] - a[1], k = nx * ey - ny * ex;
      if (Math.abs(k) < 1e-6) continue;
      const A = a[0] - x, B = a[1] - y, d = (A * ey - B * ex) / k, u = (A * ny - B * nx) / k;
      if (d > 0 && u >= 0 && u <= 1) return d;
    }
    return 0;
  };
  /* Bergstufen von unten nach oben: Fläche, hell, mittel, dunkel, dazu drei Töne für die Felswand */
  const BERG = [
    [
      ['#86e26a', '#a9f28c', '#6ed257', '#4ba83f'], ['#9bd66b', '#b9ea8a', '#84c65a', '#5f9c42'],
      ['#c9c2ad', '#ddd7c4', '#b3ab94', '#8a8370'], ['#ffffff', '#ffffff', '#e3ecf8', '#b9cbe4'],
    ],
    [
      ['#f4f8ff', '#ffffff', '#dde8f8', '#b6c9e6'], ['#f8fbff', '#ffffff', '#e4edf9', '#bccde8'],
      ['#ffffff', '#ffffff', '#e9f1fb', '#c4d4ec'], ['#ffffff', '#ffffff', '#eef4fc', '#cbd9ee'],
    ],
    [
      ['#f3c27e', '#ffd9a3', '#e5ad62', '#c78a45'], ['#e8a35f', '#f6bb7b', '#d68f4e', '#b0703a'],
      ['#d98a4c', '#ea9f60', '#c4773e', '#9c5a2c'], ['#cc7a40', '#df8f52', '#b66934', '#8e4f26'],
    ],
    [
      ['#dccb62', '#eee085', '#c4b046', '#94812c'], ['#cfa94e', '#e3c06a', '#b89040', '#8c6c2c'],
      ['#b5ab98', '#ccc3b0', '#9f9584', '#7a7262'], ['#ffffff', '#ffffff', '#e6edf6', '#bccbe0'],
    ],
    [
      ['#80655f', '#9c8078', '#6c524d', '#463330'], ['#6f5650', '#8a6e67', '#5d4641', '#3c2b28'],
      ['#5e4843', '#785e57', '#4f3b37', '#332422'], ['#4f3c38', '#684f49', '#42312d', '#2b1e1c'],
    ],
  ];
  const FELS = [
    ['#b9a58a', '#8f7c62', '#665742'], ['#a9bedd', '#8199c2', '#5c7298'], ['#c9784a', '#a65d34', '#7c4222'],
    ['#a88a5a', '#7f663f', '#574429'], ['#5d4642', '#3e2d2a', '#271b19'],
  ];
  /* Anhöhe (lv 1) oder Senke (lv -1). ramps sind Richtungen, in denen man ohne Klettern hinauf- oder hinabkommt. */
  function hill(x, y, R, lv, b, ramps, o = {}) {
    const n = o.n || irnd(10, 13),
      a0 = rnd(0, TAU),
      ca = Math.cos(o.rot || 0),
      sa = Math.sin(o.rot || 0),
      B = BI[b],
      D = lv > 0 ? 30 : 24,
      s = lv > 0 ? 1 : -1,
      hi = o.pal || B.hi,
      cl = o.cl || B.cl;
    const pts = [...Array(n)].map((_, i) => {
      const a = a0 + (i / n) * TAU,
        r = R * (o.j ? rnd(1 - o.j, 1 + o.j * 0.5) : rnd(0.9, 1.06)),
        u = Math.cos(a) * r * (o.sx || 1),
        v = Math.sin(a) * r;
      return [x + u * ca - v * sa, y + u * sa + v * ca];
    });
    const q = {
      x,
      y,
      lv,
      b,
      pts,
      path: path(pts),
      R: Math.max(...pts.map(p => Math.hypot(p[0] - x, p[1] - y))),
      ramps: [],
      face: [],
      rim: [],
      top: hi[0],
      st: o.st || 0,
    };
    pts.forEach((p, i) => {
      const e = pts[(i + 1) % n],
        dx = e[0] - p[0],
        dy = e[1] - p[1],
        l = Math.hypot(dx, dy) || 1,
        nx = dy / l,
        ny = -dx / l,
        lit = -nx * 0.6 - ny * 0.8,
        k = lv > 0 ? 0.8 : 0.87,
        m = z => [lerp(x, z[0], k), lerp(y, z[1], k)];
      if (ny * s > 0.02)
        q.face.push([[p, e, [e[0], e[1] + D], [p[0], p[1] + D]], cl[nx * s < -0.3 ? 0 : nx * s > 0.3 ? 2 : 1]]);
      q.rim.push([
        [p, e, m(e), m(p)],
        lv > 0
          ? hi[lit > 0.3 ? 1 : lit < -0.3 ? 3 : 2]
          : lit > 0.3
            ? '#0000002e'
            : lit < -0.3
              ? '#ffffff2b'
              : '#00000014',
      ]);
    });
    for (const a of ramps) {
      const nx = Math.cos(a),
        ny = Math.sin(a),
        d = edge(pts, x, y, nx, ny),
        W = o.rw || 46,
        l = o.rl || 92,
        X = x + nx * d,
        Y = y + ny * d,
        step = [],
        at = (u, v) => [X + nx * s * u - ny * v, Y + ny * s * u + nx * v];
      for (let i = 0; i < 6; i++) {
        const u = i ? (i * l) / 6 : -8, v = ((i + 1) * l) / 6, wa = W + i * 1.5, wb = wa + 1.5;
        step.push([at(u, wa), at(u, -wa), at(v, -wb), at(v, wb)]);
      }
      q.ramps.push({ x: X, y: Y, nx: nx * s, ny: ny * s, l, w: W, step, foot: at(l + 14, 0) });
    }
    return q;
  }
  const slope = (q, x, y) => {
    for (const r of q.ramps) {
      const dx = x - r.x, dy = y - r.y, u = dx * r.nx + dy * r.ny;
      if (u > -34 && u < r.l && Math.abs(dx * r.ny - dy * r.nx) < r.w) return 1 - clamp(u / r.l, 0, 1);
    }
    return 0;
  };

  /* Grobes Raster für Höhen und Wasser, damit jede Abfrage nur die Nachbarschaft prüft */
  const HC = 256,
    hk = (i, j) => (i + 64) * 128 + j + 64;
  function merke(m, x, y, r, o) {
    for (let i = Math.floor((x - r) / HC); i <= Math.floor((x + r) / HC); i++)
      for (let j = Math.floor((y - r) / HC); j <= Math.floor((y + r) / HC); j++) {
        const k = hk(i, j), l = m.get(k);
        l ? l.push(o) : m.set(k, [o]);
      }
  }
  const neben = (m, x, y) => m.get(hk(Math.floor(x / HC), Math.floor(y / HC))) || NONE;
  const huegel = (I, q) => {
    I.hills.push(q);
    merke(I.hc, q.x, q.y, q.R + 112, q);
    return q;
  };
  function high(I, x, y) {
    let z = 0;
    for (const q of neben(I.hc, x, y)) {
      const dx = x - q.x, dy = y - q.y, m = q.R + 112;
      if (dx * dx + dy * dy > m * m) continue;
      const i = inPoly(q.pts, x, y);
      if (q.lv > 0) z += i ? 1 : slope(q, x, y);
      else if (i) z -= 1 - slope(q, x, y);
    }
    return z;
  }
  const H = (x, y) => high(g.I, x, y);
  /* Wasser: Seen und Flüsse. Stege und Brücken sind trocken. */
  const strecke = (x, y, a, b) => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      u = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    return Math.hypot(a[0] + dx * u - x, a[1] + dy * u - y);
  };
  function nass(I, x, y) {
    let n = false;
    for (const q of neben(I.wc, x, y)) {
      if (q.dry) {
        if (inPoly(q.dry, x, y)) return false;
        continue;
      }
      if (n) continue;
      if (q.a) {
        if (strecke(x, y, q.a, q.b) < q.hw) n = true;
      } else {
        const dx = x - q.x, dy = y - q.y, d = dx * dx + dy * dy;
        if (d < q.R * q.R && d > q.isle * q.isle && inPoly(q.pts, x, y)) n = true;
      }
    }
    return n;
  }
  const wet = (x, y) => nass(g.I, x, y);
  const inside = (x, y, f = 0.985) => Math.hypot(x, y) < g.I.cr(Math.atan2(y, x)) * f;

  /* Raster: jedes Hindernis liegt in allen Feldern, die es berührt */
  const NONE = [],
    cell = (i, j) => (i + 64) * 128 + j + 64,
    at = (x, y) => g.I.cell.get(cell(Math.floor(x / CELL), Math.floor(y / CELL))) || NONE;
  function cells(o, f) {
    const r = (o.w ? Math.hypot(o.w, o.h) / 2 : o.r) + 36;
    for (let i = Math.floor((o.x - r) / CELL); i <= Math.floor((o.x + r) / CELL); i++)
      for (let j = Math.floor((o.y - r) / CELL); j <= Math.floor((o.y + r) / CELL); j++) f(cell(i, j));
  }
  const join = (I, o) =>
    cells(o, k => {
      const l = I.cell.get(k);
      l ? l.push(o) : I.cell.set(k, [o]);
    });
  const del = (I, o) => {
    const i = I.ob.indexOf(o);
    if (i < 0) return;
    I.ob.splice(i, 1);
    cells(o, k => {
      const l = I.cell.get(k), j = l ? l.indexOf(o) : -1;
      if (j >= 0) l.splice(j, 1);
    });
  };

  function island() {
    const p = [...Array(7)].map(() => rnd(0, 9)),
      rot = rnd(0, TAU),
      ord = [1, 2, 3, 4];
    for (let i = 3; i; i--) {
      const j = irnd(0, i);
      [ord[i], ord[j]] = [ord[j], ord[i]];
    }
    const cr = a => 2850 + 210 * Math.sin(a * 2 + p[0]) + 135 * Math.sin(a * 3 + p[1]) + 80 * Math.sin(a * 5 + p[2]),
      cw = a => 1225 + 100 * Math.sin(a * 3 + p[3]) + 57 * Math.sin(a * 5 + p[4]),
      wob = r => 0.12 * Math.sin(r / 485 + p[5]) + 0.05 * Math.sin(r / 214 + p[6]);
    const ring = (n, f, j = 0) =>
      path(
        [...Array(n)].map((_, i) => {
          const a = (i / n) * TAU, [x, y] = polar(a, cr(a) * f);
          return [x + rnd(-j, j), y + rnd(-j, j)];
        })
      );
    const I = {
      cr,
      shallow: ring(60, 1.06),
      foam: ring(60, 1.02),
      sand: ring(60, 1),
      grass: ring(70, 0.93, 18),
      sect: [],
      tri: [],
      hills: [],
      lakes: [],
      rivers: [],
      bridges: [],
      poi: [],
      roads: [],
      pads: [],
      floor: [],
      glow: [],
      ob: [],
      chests: [],
      items: [],
      dec: [],
      cell: new Map(),
      hc: new Map(),
      wc: new Map(),
      bio: (x, y) => {
        const r = Math.hypot(x, y), a = Math.atan2(y, x);
        return r < cw(a) ? 0 : ord[Math.floor(((((a - rot - wob(r)) % TAU) + TAU) % TAU) / (TAU / 4)) % 4];
      },
    };
    const line = k => {
      const r = [];
      for (let d = 0; d <= 3700; d += 150) r.push(polar(rot + (k * TAU) / 4 + wob(d), d));
      return r;
    };
    ord.forEach((b, k) =>
      I.sect.push({
        b,
        p: path([
          ...line(k),
          ...[1, 2, 3].map(i => polar(rot + wob(3700) + ((k + i / 4) * TAU) / 4, 4200)),
          ...line(k + 1).reverse(),
        ]),
      })
    );
    I.sect.push({
      b: 0,
      p: path([...Array(40)].map((_, i) => polar((i / 40) * TAU, cw((i / 40) * TAU) + rnd(-26, 26)))),
    });
    for (let i = 0; i < 680; i++) {
      const a = rnd(0, TAU),
        [x, y] = polar(a, Math.sqrt(Math.random()) * cr(a) * 0.94),
        s = rnd(80, 240),
        b = rnd(0, TAU);
      I.tri.push({ x, y, s, c: BI[I.bio(x, y)].f[i % 2], p: path([0, 1, 2].map(k => off(x, y, b + k * 2.1, s))) });
    }

    const add = o => (I.ob.push(o), join(I, o), o),
      kiste = (x, y, o) => I.chests.push({ x, y, p: 0, ...o }),
      ort = (n, x, y, R, b, o) => I.poi.push({ n, x, y, R, b, ...o }),
      boden = (x, y, r, art, o) => I.floor.push({ x, y, r, art, ...o }); // gemalt wird es in stueck
    const box = (s, x, y, w, h, c = 0) => add({ t: 'box', s, x, y, w, h, c, r: Math.max(w, h) / 2 }),
      haus = (x, y, w, h, st, c) => add({ t: 'house', st, x, y, w, h, c, r: 60 }),
      rund = (t, x, y, r, o) => add({ t, x, y, r, ...o });
    const lava = (x, y, r) => {
      rund('lava', x, y, r, { low: 1, p: path(blob(0, 0, r * 1.08, 11, 0.06)) });
      I.glow.push([x, y, r * 3.4]);
    };
    const A0 = rot + TAU / 8 - 0.28 + wob(1750),
      spot = (a, r, R) => polar(a, Math.min(r, cr(a) * 0.93 - R - 20));
    /* See mit Ufer, wahlweise mit Insel in der Mitte und Steg */
    const see = (x, y, R, o = {}) => {
      const pts = blob(x, y, R * 0.89, 16, 0.09),
        q = {
          x, y, R: R * 1.12, pts, path: path(pts), isle: o.isle || 0,
          land: o.isle ? path(blob(x, y, o.isle, 9, 0.06)) : null, eis: o.eis,
        };
      if (o.steg != null) {
        const a = o.steg,
          c = Math.cos(a),
          s = Math.sin(a),
          f = (u, v) => [x - c * u - s * v, y - s * u + c * v],
          d = [
            f(R * 1.04, 15), f(R * 1.04, -15), f(o.isle ? o.isle + 46 : R * 0.5, -15),
            f(o.isle ? o.isle + 46 : R * 0.5, 15),
          ];
        q.dock = d;
        q.wood = path(d);
        merke(I.wc, x, y, R * 1.2, { dry: d });
      }
      I.lakes.push(q);
      if (!o.eis) merke(I.wc, x, y, R * 1.15, q);
      return q;
    };

    /* Mitte: Stadt, See und Hof */
    ort('Krumme Kreuzung', 0, 0, 440, 0);
    I.pads.push({ x: 0, y: 0, p: path(blob(0, 0, 124, 9)) });
    rund('well', 0, 0, 34, { low: 1 });
    for (let k = 0; k < 4; k++) {
      const m = A0 + ((k + 0.5) * TAU) / 4;
      [[182, 0], [320, -0.4], [320, 0.4]].forEach(([r, d], i) =>
        haus(...polar(m + d, r), irnd(92, 120), irnd(78, 96), 'haus', (i + k) % 4)
      );
      if (k < 3) kiste(...polar(m, 270));
    }
    {
      const a = A0 + TAU / 8, [x, y] = polar(a, 912);
      see(x, y, 200, { isle: 46, steg: a });
      ort('Spiegelsee', x, y, 250, 0);
      kiste(x, y);
    }
    {
      const [x, y] = polar(A0 + TAU / 8 + Math.PI, 912);
      ort('Mühlenhof', x, y, 250, 0);
      for (const [u, v, korn] of [[-82, 96, false], [92, 62, true]]) boden(x + u, y + v, 110, 'acker', { korn });
      rund('mill', x - 96, y - 62, 36);
      haus(x + 72, y - 92, 132, 88, 'holz', 7);
      [[-8, -40], [24, -26], [-14, 4], [176, -30], [-182, 40]].forEach(([u, v]) => box('heu', x + u, y + v, 38, 28));
      kiste(x + 40, y + 18);
      kiste(x - 20, y + 168);
    }

    /* Große Berge: Stufen übereinander, jede mit einer Rampe. Wer oben steht, schießt über alles hinweg. */
    const berg = (x, y, R, n, b, name, o = {}) => {
      const a0 = o.a != null ? o.a : rnd(0, TAU), st = [], d = Math.min(115, (R - 150) / Math.max(1, n - 1));
      let cx = x, cy = y;
      for (let i = 0; i < n; i++) {
        const r = R - i * d,
          j = i ? d * 0.12 : 0,
          [u, v] = i ? off(cx, cy, rnd(0, TAU), j) : [x, y],
          q = hill(u, v, r, 1, b, i === 0 && o.zwei ? [a0, a0 + 2.6] : [a0 + i * 2.25], {
            n: i ? 14 : 16, j: 0.04, rw: i ? 48 : 58, rl: i ? Math.max(60, d - 24) : 92,
            pal: BERG[b][Math.min(3, Math.round((i * 3) / Math.max(1, n - 1)))], cl: FELS[b], st: i + 1,
          });
        cx = u;
        cy = v;
        st.push(huegel(I, q));
      }
      if (name) ort(name, x, y, R + 50, b, { berg: n });
      return st;
    };

    /* Königsburg: Mauern mit Tor und Bresche, Türme, Thron. (gx, gy) zeigt zum Tor. */
    const burg = (x, y, gx, gy) => {
      const U = 236,
        V = 206,
        W = (u, v) => [x - gy * u + gx * v, y + gx * u + gy * v],
        mauer = (u, v, a, b) => box('burg', ...W(u, v), gx ? b : a, gx ? a : b),
        hof = path([W(-U, -V), W(U, -V), W(U, V), W(-U, V)]),
        hg = hill(x, y, 405, 1, 4, [Math.atan2(gy, gx)], { rw: 72, rl: 112, n: 14 });
      ort('Königsburg', x, y, 440, 4);
      huegel(I, hg);
      const kante = k => path([W(k * 30, -V + 70), W(k * 25, -V + 70), W(k * 25, V + 96), W(k * 30, V + 96)]);
      boden(x, y, 440, 'burghof', {
        hof, W, teppich: path([W(-30, -V + 70), W(30, -V + 70), W(30, V + 96), W(-30, V + 96)]),
        kanten: [kante(1), kante(-1)],
      });
      mauer(0, -V, 2 * U, 26);
      mauer(U, 0, 26, 2 * V);
      mauer(-U, -123, 26, 166);
      mauer(-U, 128, 26, 156);
      for (const k of [-1, 1]) {
        mauer(k * 153, V, 166, 26);
        rund('tower', ...W(k * U, -V), 38);
        rund('tower', ...W(k * U, V), 38);
        rund('tower', ...W(k * 78, V), 25);
        rund('pfeiler', ...W(k * 106, -44), 15);
        rund('pfeiler', ...W(k * 106, 84), 15);
        I.glow.push([...W(k * 100, V + 26), 150], [...W(k * (U - 26), -V + 30), 190]);
      }
      box('thron', ...W(0, -V + 44), 54, 42);
      kiste(...W(-U + 66, -V + 64), { king: 1, lock: 1, burg: 1 });
      kiste(...W(U - 60, -V + 62), { burg: 1 });
      kiste(...W(U - 58, V - 62), { burg: 1 });
      const [a, b] = W(0, -V + 124);
      I.burg = {
        x, y, R: 405, home: { x: a, y: b, a: Math.atan2(gy, gx) }, fuss: hg.ramps[0].foot,
        post: [W(-64, V + 46), W(64, V + 46), W(-128, 20), W(128, 20)],
      };
    };

    /* Je Biom ein großer, ein kleiner und ein dritter Ort, mit der Mitte durch Straßen verbunden */
    /* Erst alle Plätze festlegen, dann bauen: so stoßen kleinere Orte nie an größere */
    const BR = [0, 570, 400, 350, 440],
      ZR = [0, 250, 240, 230, 380],
      belegt = [{ x: 0, y: 0, R: 440 }, ...I.poi.slice(1).map(q => ({ x: q.x, y: q.y, R: q.R }))];
    const plan = ord.map((b, k) => {
      const a = A0 + (k * TAU) / 4, big = spot(a, 1900, BR[b] - 30), zw = spot(a + 0.7, 2250, ZR[b]);
      belegt.push({ x: big[0], y: big[1], R: BR[b] }, { x: zw[0], y: zw[1], R: ZR[b] });
      return { b, a, big, zw };
    });
    const passt = (x, y, R, b) =>
      Math.hypot(x, y) < cr(Math.atan2(y, x)) * 0.93 - R * 0.5 &&
      I.bio(x, y) === b &&
      [0, 1, 2, 3, 4, 5].every(i => I.bio(...off(x, y, (i * TAU) / 6, R * 0.75)) === b) &&
      belegt.every(q => Math.hypot(q.x - x, q.y - y) > q.R + R + 30);
    const suche = (b, R, ka) => {
      for (const [x, y] of ka)
        if (passt(x, y, R, b)) {
          belegt.push({ x, y, R });
          return [x, y];
        }
      return null;
    };
    plan.forEach(P => {
      const { a, b } = P;
      P.dr = suche(
        b,
        240,
        [[0.68, 1580], [0.5, 1500], [0.85, 1640], [0.38, 1450], [1, 1700], [0.6, 1800], [0.3, 1700]].map(([d, r]) =>
          polar(a + d, r)
        )
      );
    });
    const kuesten = [];
    plan
      .filter(P => P.b !== 4)
      .slice(0, 2)
      .forEach((P, i) => {
        const R = i ? 250 : 230,
          ka = [0.33, 0.15, 0.5, 0, 0.62, -0.12].map(d => {
            const w = P.a + d;
            return polar(w, cr(w) * 0.9 - (i ? 150 : 90));
          }),
          o = suche(P.b, R, ka);
        if (o) kuesten.push([Math.atan2(o[1], o[0]), P.b, o]);
      });
    plan.forEach(({ b, a, big: [x, y], zw: [u, v], dr }) => {
      const knick = polar(a + rnd(-0.05, 0.05), 1050),
        [m, n] = dr || [0, 0],
        zu = Math.atan2(-y, -x),
        zv = Math.atan2(knick[1] - v, knick[0] - u),
        zm = Math.atan2(knick[1] - n, knick[0] - m);
      let tor = [x, y], tor2 = [u, v], tor3 = [m, n];
      if (b === 1) {
        const st = berg(x, y, 520, 4, 1, 'Gletschergipfel', { a: zu, zwei: 1 });
        tor = st[0].ramps[0].foot;
        kiste(st[3].x, st[3].y);
        kiste(...off(st[1].x, st[1].y, zu + 1.05, 345));
        kiste(...off(st[1].x, st[1].y, zu - 1, 345));
        haus(...off(st[1].x, st[1].y, zu - 1.9, 345), 86, 70, 'schnee', 4);
        ort('Frostdorf', u, v, 250, 1);
        boden(u, v, 70, 'eis', { p: path(blob(u, v, 66, 9)) });
        for (let i = 0; i < 4; i++)
          haus(...off(u, v, zv + ((i + 0.5) * TAU) / 4, 146), irnd(84, 106), irnd(72, 88), 'schnee', 4);
        rund('mann', ...off(u, v, zv + 1.57, 104), 15);
        rund('mann', ...off(u, v, zv + 4.4, 104), 15);
        kiste(u, v);
        kiste(...off(u, v, zv + Math.PI, 160));
        /* Eissee: gefroren, man läuft darüber */
        if (dr) {
          const q = see(m, n, 170, { eis: 1 });
          ort('Eissee', m, n, 230, 1);
          for (let i = 0; i < 3; i++) box('zelt', ...off(m, n, zm + 1 + i * 2.1, 74), 46, 36, 1);
          rund('mann', ...off(m, n, zm + Math.PI, 206), 15);
          kiste(m, n);
          kiste(...off(m, n, zm, 210));
          q.loch = [0, 1, 2].map(i => off(m, n, zm + 2.1 + i * 2.1, 40));
        }
      } else if (b === 2) {
        const q = zu + Math.PI / 2;
        ort('Kaktus-Canyon', x, y, 400, 2);
        huegel(I, hill(x, y, 150, -1, 2, [q, q + Math.PI, zu], { sx: 2.3, rot: q, rw: 46 }));
        huegel(I, hill(...off(x, y, zu + Math.PI, 300), 96, 1, 2, [zu + Math.PI]));
        huegel(I, hill(...off(x, y, zu + 0.75, 350), 82, 1, 2, [zu + 0.75]));
        kiste(...off(x, y, q, 190));
        kiste(...off(x, y, q, -190));
        kiste(...off(x, y, zu + Math.PI, 300));
        rund('rock', ...off(x, y, q, 90), 21, { k: 3, a: 1 });
        rund('rock', ...off(x, y, q, -94), 24, { k: 3, a: 4 });
        tor = off(x, y, zu, 182);
        ort('Staubdepot', u, v, 240, 2);
        [
          [-120, -80, 110, 44, 0], [-120, 12, 110, 44, 1], [24, -100, 44, 110, 2], [122, -42, 44, 110, 3],
          [0, 104, 110, 44, 1], [134, 92, 62, 44, 0],
        ].forEach(([i, j, W, h, c]) => box('cont', u + i, v + j, W, h, c));
        haus(u - 18, v + 22, 82, 70, 'lehm', 5);
        box('kiste', u + 64, v + 52, 26, 26);
        box('kiste', u - 60, v - 46, 24, 24);
        kiste(u + 68, v - 14);
        kiste(u - 118, v + 72);
        kiste(u - 26, v - 74);
        /* Oase: Wasser, Palmen, Zelte */
        if (dr) {
          see(m, n, 118);
          ort('Oase', m, n, 240, 2);
          for (let i = 0; i < 7; i++) {
            const [x2, y2] = off(m, n, (i / 7) * TAU + 0.3, rnd(150, 185));
            add({ t: 'tree', x: x2, y: y2, r: 12, R: rnd(40, 50), hp: 3, k: 12, a: rnd(0, TAU) });
          }
          box('zelt', ...off(m, n, zm, 214), 68, 50, 3);
          box('zelt', ...off(m, n, zm + 2.4, 214), 68, 50, 0);
          kiste(...off(m, n, zm + 1.2, 206));
          kiste(...off(m, n, zm - 1.2, 206));
        }
      } else if (b === 3) {
        ort('Sägewerk', x, y, 350, 3);
        I.pads.push({ x, y, p: path(blob(x, y, 172, 10)) });
        haus(...off(x, y, zu + Math.PI, 212), 130, 92, 'holz', 6);
        haus(...off(x, y, zu + 1.5, 224), 102, 84, 'holz', 6);
        haus(...off(x, y, zu - 1.5, 224), 102, 84, 'holz', 6);
        for (let i = 0; i < 4; i++) {
          const z = i % 2;
          box('holz', ...off(x, y, zu + ((i + 0.5) * TAU) / 4, 112), z ? 34 : 96, z ? 96 : 34);
        }
        kiste(x, y);
        kiste(...off(x, y, zu + 2.35, 228));
        kiste(...off(x, y, zu - 2.35, 228));
        ort('Laublager', u, v, 230, 3);
        rund('fire', u, v, 13, { low: 1 });
        I.glow.push([u, v, 170]);
        for (let i = 0; i < 4; i++) box('zelt', ...off(u, v, zv + 0.95 + i * 1.48, 124), 68, 50, i);
        kiste(...off(u, v, zv + Math.PI, 58));
        kiste(...off(u, v, zv + 0.2, 160));
        box('kiste', ...off(u, v, zv - 0.5, 150), 26, 26);
        /* Kürbishof: Felder, Scheune, Heu */
        if (dr) {
          ort('Kürbishof', m, n, 240, 3);
          for (const [i, j] of [[-80, -60], [70, -70], [-60, 90]]) boden(m + i, n + j, 90, 'kuerbisse');
          haus(m + 92, n + 60, 118, 84, 'holz', 7);
          box('heu', m - 2, n - 4, 38, 28);
          box('heu', m + 30, n + 18, 38, 28);
          kiste(m + 10, n - 110);
          kiste(m - 130, n + 20);
        }
      } else {
        const q = Math.abs(x) > Math.abs(y);
        burg(x, y, q ? -Math.sign(x) : 0, q ? 0 : -Math.sign(y) || 1);
        tor = I.burg.fuss;
        const st = berg(u, v, 330, 3, 4, 'Glutkrater', { a: zv });
        tor2 = st[0].ramps[0].foot;
        lava(st[2].x, st[2].y, 62);
        kiste(...off(u, v, zv + 1.3, 200));
        kiste(...off(u, v, zv - 1.4, 200));
        /* Ascheweiler: Lehmhäuser zwischen Lavatümpeln */
        if (dr) {
          ort('Ascheweiler', m, n, 240, 4);
          for (let i = 0; i < 4; i++)
            haus(...off(m, n, zm + ((i + 0.5) * TAU) / 4, 128), irnd(80, 96), irnd(70, 82), 'lehm', 5);
          lava(...off(m, n, zm + Math.PI, 40), 30);
          kiste(m, n);
          kiste(...off(m, n, zm, 190));
        }
      }
      I.roads.push([[0, 0], knick, tor], [knick, tor2]);
      if (dr) I.roads.push([knick, tor3]);
    });

    /* Küste: Leuchtturm und Hafen */
    kuesten.forEach(([a, b, [x, y]], i) => {
      const aus = a, [s, t2] = off(x, y, a, -230);
      if (i === 0) {
        ort('Leuchtturm', x, y, 230, b);
        rund('leucht', x, y, 34);
        I.glow.push([x, y, 120]);
        haus(...off(x, y, aus + 2.1, 120), 88, 70, b === 1 ? 'schnee' : 'haus', b === 1 ? 4 : 1);
        box('kiste', ...off(x, y, aus - 1.8, 96), 26, 26);
        kiste(...off(x, y, aus + Math.PI, 120));
        kiste(...off(x, y, aus - 2.6, 150));
      } else {
        ort('Hafen', x, y, 250, b);
        const c = Math.cos(aus),
          q = Math.sin(aus),
          W = (u, v) => [x + c * u - q * v, y + q * u + c * v];
        for (const v of [-90, 10, 110]) boden(x, y, 420, 'steg', { v, W });
        [[-120, -80, 0], [-120, -30, 1], [-60, -110, 2], [-30, 90, 3], [-120, 70, 1]].forEach(([u, v, k]) =>
          box('cont', ...W(u, v), k % 2 ? 110 : 44, k % 2 ? 44 : 110, k)
        );
        haus(...W(-200, 10), 126, 90, 'holz', 3);
        kiste(...W(-40, 0));
        kiste(...W(-150, 140));
        box('kiste', ...W(-10, -60), 26, 26);
      }
      I.roads.push([polar(a, 1050), [s, t2]]);
    });

    /* Wildnis: Hilfen für freie Plätze */
    const weg = (x, y) => {
      let d = 1e9;
      for (const r of I.roads)
        for (let i = 1; i < r.length; i++) {
          const [a, b] = r[i - 1],
            [c, e] = r[i],
            u = clamp(((x - a) * (c - a) + (y - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2 || 1), 0, 1);
          d = Math.min(d, Math.hypot(a + (c - a) * u - x, b + (e - b) * u - y));
        }
      return d;
    };
    const weit = (x, y, r) => I.poi.every(q => Math.hypot(q.x - x, q.y - y) > q.R + r),
      wo = f => {
        const a = rnd(0, TAU);
        return polar(a, Math.sqrt(Math.random()) * cr(a) * f);
      },
      land = (x, y, r) => Math.hypot(x, y) < cr(Math.atan2(y, x)) * 0.93 - r;
    const trocken = (x, y, r) => {
      if (nass(I, x, y)) return false;
      for (let i = 0; i < 8; i++) if (nass(I, ...off(x, y, (i * TAU) / 8, r))) return false;
      return true;
    };
    const flat = (x, y, r) => {
      const z = high(I, x, y);
      if (z % 1) return false;
      for (let i = 0; i < 8; i++) if (high(I, ...off(x, y, (i * TAU) / 8, r)) !== z) return false;
      return (
        trocken(x, y, r) &&
        I.lakes.every(q => Math.hypot(q.x - x, q.y - y) > q.R + r) &&
        I.hills.every(q =>
          q.ramps.every(
            p =>
              Math.hypot(p.foot[0] - x, p.foot[1] - y) > r + 30 &&
              Math.hypot(p.x - p.nx * 18 - x, p.y - p.ny * 18 - y) > r + 30
          )
        )
      );
    };
    const free = (x, y, r) => {
      const i0 = Math.floor(x / CELL), j0 = Math.floor(y / CELL);
      for (let i = i0 - 1; i <= i0 + 1; i++)
        for (let j = j0 - 1; j <= j0 + 1; j++)
          for (const o of I.cell.get(cell(i, j)) || NONE)
            if (Math.hypot(o.x - x, o.y - y) <= r + (o.w ? Math.max(o.w, o.h) * 0.72 : o.r + 8)) return false;
      return I.chests.every(c => Math.hypot(c.x - x, c.y - y) > r + 18);
    };
    const fern = (x, y, R, a = 90, b = 80) =>
      land(x, y, R + 140) &&
      weit(x, y, R + a) &&
      weg(x, y) > R + b &&
      I.hills.every(q => Math.hypot(q.x - x, q.y - y) > q.R + R + 140) &&
      I.lakes.every(q => Math.hypot(q.x - x, q.y - y) > q.R + R + 120);

    /* Zwei freie Berge, dazu zwei Seen in der Wildnis */
    for (const [name, R, n] of [['Donnerspitze', 420, 4], ['Wolkenhorn', 350, 3]])
      for (let i = 0; i < 2500; i++) {
        const [x, y] = wo(0.82);
        if (Math.hypot(x, y) > 900 && fern(x, y, R, 20, 30)) {
          berg(x, y, R, n, I.bio(x, y), name);
          break;
        }
      }
    for (let i = 0, n = 0; i < 600 && n < 2; i++) {
      const [x, y] = wo(0.8), R = rnd(140, 210);
      if (Math.hypot(x, y) > 900 && fern(x, y, R)) {
        see(x, y, R, Math.random() < 0.5 ? { isle: R * 0.25 } : {});
        kiste(...off(x, y, rnd(0, TAU), R * 1.25));
        n++;
      }
    }

    /* Flüsse: vom Fuß eines Bergs oder aus einem See bis ins Meer, an Straßen mit Brücke */
    const flussFrei = (x, y, q0) =>
      I.poi.every(q => q === q0 || Math.hypot(q.x - x, q.y - y) > q.R + 70) &&
      I.hills.every(
        q => (q.st && q0 && q0.n && Math.hypot(q.x - q0.x, q.y - q0.y) < 5) || Math.hypot(q.x - x, q.y - y) > q.R + 80
      ) &&
      I.rivers.every(r => r.pts.every(([u, v]) => Math.hypot(u - x, v - y) > 420)) &&
      I.lakes.every(l => l === q0 || Math.hypot(l.x - x, l.y - y) > l.R + 90);
    const quellen = [...I.poi.filter(q => q.berg), ...I.lakes.filter(l => !l.eis)].sort(
      (a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y)
    );
    for (const q0 of quellen) {
      if (I.rivers.length >= 3) break;
      for (let v = 0; v < 14; v++) {
        const a = Math.atan2(q0.y, q0.x) + rnd(-0.9, 0.9),
          [x0, y0] = off(q0.x, q0.y, a, q0.R * (q0.berg ? 1 : 0.8)),
          pts = [[x0, y0]];
        let x = x0, y = y0, d = a, ph = rnd(0, TAU), ok = false;
        for (let i = 0; i < 60; i++) {
          const w = Math.atan2(y, x);
          d = turn(d, w + Math.sin(i * 0.45 + ph) * 0.7, 0.3);
          x += Math.cos(d) * 88;
          y += Math.sin(d) * 88;
          pts.push([x, y]);
          if (Math.hypot(x, y) > cr(w) * 1.05) {
            ok = true;
            break;
          }
          if (i > 1 && !flussFrei(x, y, q0)) break;
        }
        if (!ok) continue;
        const N = pts.length,
          ws = pts.map((_, i) => lerp(54, 104, i / (N - 1))),
          L = [],
          R = [],
          L2 = [],
          R2 = [];
        pts.forEach(([x, y], i) => {
          const A = pts[Math.max(0, i - 1)],
            B = pts[Math.min(N - 1, i + 1)],
            o = Math.atan2(B[1] - A[1], B[0] - A[0]) + Math.PI / 2,
            h = ws[i] / 2;
          L.push(off(x, y, o, h));
          R.push(off(x, y, o, -h));
          L2.push(off(x, y, o, h + 15));
          R2.push(off(x, y, o, -h - 15));
        });
        const cx = pts.reduce((s, p) => s + p[0], 0) / N,
          cy = pts.reduce((s, p) => s + p[1], 0) / N,
          r = {
            pts,
            ws,
            path: path([...L, ...R.reverse()]),
            ufer: path([...L2, ...R2.reverse()]),
            q: q0,
            cx,
            cy,
            cr: Math.max(...pts.map(([x, y]) => Math.hypot(x - cx, y - cy))) + 70,
          };
        I.rivers.push(r);
        for (let i = 1; i < N; i++) {
          const s = { a: pts[i - 1], b: pts[i], hw: Math.max(ws[i - 1], ws[i]) / 2 };
          merke(I.wc, (s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2, 44 + s.hw + 30, s);
        }
        /* Brücken, wo eine Straße den Fluss kreuzt */
        for (const st of I.roads)
          for (let j = 1; j < st.length; j++)
            for (let i = 1; i < N; i++) {
              const [a, b] = st[j - 1],
                [c, e] = st[j],
                [p1, q1] = pts[i - 1],
                [p2, q2] = pts[i],
                D = (c - a) * (q2 - q1) - (e - b) * (p2 - p1);
              if (Math.abs(D) < 1e-9) continue;
              const u = ((p1 - a) * (q2 - q1) - (q1 - b) * (p2 - p1)) / D,
                v = ((p1 - a) * (e - b) - (q1 - b) * (c - a)) / D;
              if (u < 0 || u > 1 || v < 0 || v > 1) continue;
              const X = a + (c - a) * u,
                Y = b + (e - b) * u,
                o = Math.atan2(e - b, c - a),
                l = ws[i] / 2 + 40,
                W = (s, t) => [X + Math.cos(o) * s - Math.sin(o) * t, Y + Math.sin(o) * s + Math.cos(o) * t],
                d = [W(-l, -28), W(l, -28), W(l, 28), W(-l, 28)];
              I.bridges.push({ x: X, y: Y, a: o, l, pts: d, path: path(d) });
              merke(I.wc, X, Y, l + 30, { dry: d });
            }
        break;
      }
    }

    /* Truhen, über die ein Fluss läuft, rücken ans Ufer */
    for (const c of I.chests)
      if (nass(I, c.x, c.y))
        for (let i = 0; i < 40; i++) {
          const [x, y] = off(c.x, c.y, i * 2.4, 50 + i * 9);
          if (trocken(x, y, 26) && high(I, x, y) % 1 === 0) {
            c.x = x;
            c.y = y;
            break;
          }
        }
    /* Wildnis dazwischen: Hügel, Senken, einzelne Häuser, Lavatümpel, Bäume, Steine, Truhen */
    const amFluss = (x, y, r) =>
      I.rivers.some(f => f.pts.some(([u, v], i) => Math.hypot(u - x, v - y) < r + f.ws[i] / 2 + 30));
    for (let i = 0, n = 0; i < 1400 && n < 40; i++) {
      const [x, y] = wo(0.84), R = rnd(82, 170);
      if (
        land(x, y, R + 112) &&
        weit(x, y, R + 60) &&
        weg(x, y) > R + 62 &&
        !amFluss(x, y, R + 60) &&
        I.lakes.every(q => Math.hypot(q.x - x, q.y - y) > q.R + R + 60) &&
        I.hills.every(q => Math.hypot(q.x - x, q.y - y) > q.R + R + 118)
      ) {
        const a = rnd(0, TAU);
        huegel(I, hill(x, y, R, n % 4 === 3 ? -1 : 1, I.bio(x, y), R > 112 ? [a, a + rnd(2.2, 4)] : [a]));
        if (Math.random() < 0.6) kiste(x, y);
        n++;
      }
    }
    for (let i = 0, n = 0; i < 1400 && n < 26; i++) {
      const [x, y] = wo(0.86), b = I.bio(x, y);
      if (b !== 4 && land(x, y, 70) && weit(x, y, 70) && weg(x, y) > 88 && flat(x, y, 84) && free(x, y, 82)) {
        haus(x, y, irnd(84, 112), irnd(72, 92), ['haus', 'schnee', 'lehm', 'holz'][b], [irnd(0, 3), 4, 5, 6][b]);
        if (Math.random() < 0.55) kiste(x, y + 78);
        n++;
      }
    }
    for (let i = 0, n = 0; i < 1400 && n < 10; i++) {
      const [x, y] = wo(0.88), r = rnd(26, 52);
      if (
        I.bio(x, y) === 4 &&
        land(x, y, r + 20) &&
        weit(x, y, r + 30) &&
        weg(x, y) > r + 70 &&
        flat(x, y, r + 26) &&
        free(x, y, r + 30)
      ) {
        lava(x, y, r);
        n++;
      }
    }
    /* Bäume: auf gleicher Fläche ein Viertel weniger als früher, damit Kämpfe nicht ständig an Ästen hängen */
    BI.forEach((B, b) => {
      for (let i = 0, n = 0; i < 7000 && n < B.nt; i++) {
        const [x, y] = wo(0.9);
        if (
          I.bio(x, y) === b &&
          land(x, y, 14) &&
          weit(x, y, -72) &&
          weg(x, y) > 40 &&
          free(x, y, 42) &&
          flat(x, y, 24)
        ) {
          const k = pick(B.tree);
          add({
            t: 'tree', x, y, r: k === 5 || k === 6 ? 12 : 13, R: k === 5 || k === 6 ? rnd(30, 40) : rnd(34, 50), hp: 3,
            k, a: rnd(0, TAU),
          });
          n++;
        }
      }
      for (let i = 0, n = 0; i < 2600 && n < 26; i++) {
        const [x, y] = wo(0.93);
        if (I.bio(x, y) === b && weit(x, y, -40) && weg(x, y) > 54 && free(x, y, 42) && flat(x, y, 34)) {
          rund('rock', x, y, rnd(19, 32), { k: pick(B.st), a: rnd(0, TAU) });
          n++;
        }
      }
    });
    for (let i = 0; i < 3000 && I.chests.length < 104; i++) {
      const [x, y] = wo(0.86);
      if (free(x, y, 36) && flat(x, y, 26) && I.chests.every(c => Math.hypot(c.x - x, c.y - y) > 270)) kiste(x, y);
    }
    for (const q of I.poi)
      if (q.n !== 'Königsburg')
        for (let i = 0, n = 0; i < 60 && n < 3; i++) {
          const [x, y] = off(q.x, q.y, rnd(0, TAU), rnd(40, q.R * 0.8));
          if (free(x, y, 20) && flat(x, y, 18)) {
            I.items.push({ x, y, z: 0, ...[{ k: 'w', w: loot(0, 1) }, { k: 'sh' }, { k: 'wd' }][n] });
            n++;
          }
        }
    for (let i = 0; i < 1150; i++) {
      const [x, y] = wo(0.9);
      if (weg(x, y) > 30 && flat(x, y, 10) && Math.hypot(x - I.burg.x, y - I.burg.y) > 345)
        I.dec.push([x, y, I.bio(x, y), i % 5]);
    }
    return I;
  }

  /* ---------- Grafik-Bausteine ---------- */
  const poly = (c, p, col) => {
    c.fillStyle = col;
    c.beginPath();
    p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.fill();
  };
  const frac = v => v - Math.floor(v);
  const disc = (c, x, y, r, col) => {
    c.fillStyle = col;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();
  };
  /* Facettierter Kegel oder Zylinder von oben, Licht von links oben */
  const oct = (c, x, y, r, p, top = 0, n = 8) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + 0.39, b = ((i + 1) / n) * TAU + 0.39, l = Math.cos((a + b) / 2 - 3.9);
      poly(
        c,
        [off(x, y, a, r), off(x, y, b, r), off(x, y, b, top), off(x, y, a, top)],
        l > 0.35 ? p[0] : l > -0.35 ? p[1] : p[2]
      );
    }
  };
  const ROOF = [
    ['#ff6a6e', '#e8404d', '#b92a3c'], ['#25d0c0', '#12a69c', '#0b7a76'], ['#ffa53d', '#f07f14', '#bf5c06'],
    ['#7d8dff', '#5a67e8', '#3c45b5'], ['#ffffff', '#dbe8fa', '#b0c6e6'], ['#f3bd80', '#dc9d5e', '#b87c3e'],
    ['#b5713a', '#935727', '#6b3d1a'], ['#d8493f', '#b5322d', '#86211f'],
  ];
  /* Fester Zufall für Bilder, damit sie bei jeder Größe gleich aussehen */
  const zuf = s => {
    s = (((s % 2147483646) + 2147483646) % 2147483646) + 1;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  };
  const glanz = (c, x, y, r, k = '#ffffff') =>
    poly(
      c,
      [
        [x, y - r], [x + r * 0.28, y - r * 0.28], [x + r, y], [x + r * 0.28, y + r * 0.28], [x, y + r],
        [x - r * 0.28, y + r * 0.28], [x - r, y], [x - r * 0.28, y - r * 0.28],
      ],
      k
    );
  const halm = (c, x, y, l, k, a) => {
    c.strokeStyle = k;
    c.globalAlpha = a;
    c.beginPath();
    c.moveTo(x - 3, y);
    c.lineTo(x - 4.5, y - l * 0.8);
    c.moveTo(x, y);
    c.lineTo(x + 0.5, y - l);
    c.moveTo(x + 3, y);
    c.lineTo(x + 5, y - l * 0.75);
    c.stroke();
    c.globalAlpha = 1;
  };
  const fleck = (x, y) => ((Math.floor(x * 7.3 + y * 3.1) % 8) + 8) % 8;
  /* Bodenmuster je Biom, Kachel wiederholt sich nahtlos: Wiese, Schnee, Wüste, Herbstwald, Vulkan, Fels, Kies, Strand
     */
  const KA = 256,
    BODEN = [
      (c, R, um) => {
        c.lineCap = 'round';
        c.lineWidth = 1.7;
        for (let i = 0; i < 16; i++) {
          const x = R(0, KA), y = R(0, KA), r = R(16, 34), k = i % 2 ? '#2f8f3a' : '#8fe26a';
          um(x, y, r, (X, Y) => {
            c.globalAlpha = 0.09;
            c.fillStyle = k;
            c.beginPath();
            c.ellipse(X, Y, r, r * 0.7, 0, 0, TAU);
            c.fill();
            c.globalAlpha = 1;
          });
        }
        for (let i = 0; i < 70; i++) {
          const x = R(0, KA), y = R(0, KA), l = R(5, 9), k = i % 3 ? '#2f9a3e' : '#93ea72';
          um(x, y, 10, (X, Y) => halm(c, X, Y, l, k, 0.6));
        }
        for (let i = 0; i < 9; i++) {
          const x = R(0, KA), y = R(0, KA), k = ['#ffffff', '#ffe14d', '#ff9ac8', '#9fd0ff'][i % 4];
          um(x, y, 6, (X, Y) => {
            for (let j = 0; j < 5; j++) {
              const [u, v] = polar(j * 1.257, 2.6);
              disc(c, X + u, Y + v, 1.7, k);
            }
            disc(c, X, Y, 1.4, '#ffb020');
          });
        }
        for (let i = 0; i < 14; i++) {
          const x = R(0, KA), y = R(0, KA);
          um(x, y, 3, (X, Y) => {
            c.globalAlpha = 0.35;
            disc(c, X, Y, 1.3, '#1f6b2a');
            c.globalAlpha = 1;
          });
        }
      },
      (c, R, um) => {
        for (let i = 0; i < 14; i++) {
          const x = R(0, KA), y = R(0, KA), r = R(18, 40);
          um(x, y, r, (X, Y) => {
            c.globalAlpha = 0.1;
            c.fillStyle = '#9fbde6';
            c.beginPath();
            c.ellipse(X, Y, r, r * 0.6, 0, 0, TAU);
            c.fill();
            c.globalAlpha = 1;
          });
        }
        c.lineCap = 'round';
        c.lineWidth = 2;
        for (let i = 0; i < 22; i++) {
          const x = R(0, KA), y = R(0, KA), r = R(9, 20), a = R(0, TAU);
          um(x, y, r, (X, Y) => {
            c.globalAlpha = 0.5;
            c.strokeStyle = '#b4cbec';
            c.beginPath();
            c.arc(X, Y, r, a, a + 1.2);
            c.stroke();
            c.strokeStyle = '#ffffff';
            c.beginPath();
            c.arc(X, Y - 2, r, a, a + 1.2);
            c.stroke();
            c.globalAlpha = 1;
          });
        }
        for (let i = 0; i < 34; i++) {
          const x = R(0, KA), y = R(0, KA), r = R(0.8, 1.8);
          um(x, y, 3, (X, Y) => disc(c, X, Y, r, '#ffffff'));
        }
        for (let i = 0; i < 5; i++) {
          const x = R(0, KA), y = R(0, KA);
          um(x, y, 4, (X, Y) => {
            c.globalAlpha = 0.5;
            disc(c, X, Y, 1.6, '#7f95b8');
            c.globalAlpha = 1;
          });
        }
      },
      (c, R, um) => {
        c.lineCap = 'round';
        for (let i = 0; i < 26; i++) {
          const x = R(0, KA), y = R(0, KA), l = R(16, 34), b = R(3, 7);
          um(x, y, l + 4, (X, Y) => {
            c.lineWidth = 2;
            c.globalAlpha = 0.5;
            c.strokeStyle = '#d29d4c';
            c.beginPath();
            c.moveTo(X - l, Y);
            c.quadraticCurveTo(X, Y - b, X + l, Y);
            c.stroke();
            c.globalAlpha = 0.6;
            c.strokeStyle = '#ffe2a4';
            c.beginPath();
            c.moveTo(X - l, Y - 2.2);
            c.quadraticCurveTo(X, Y - b - 2.2, X + l, Y - 2.2);
            c.stroke();
            c.globalAlpha = 1;
          });
        }
        for (let i = 0; i < 22; i++) {
          const x = R(0, KA), y = R(0, KA), r = R(1.3, 3);
          um(x, y, 4, (X, Y) => {
            disc(c, X, Y, r, '#c48745');
            disc(c, X - r * 0.3, Y - r * 0.3, r * 0.45, '#f1c27e');
          });
        }
        c.lineWidth = 1.4;
        for (let i = 0; i < 5; i++) {
          const x = R(0, KA), y = R(0, KA);
          um(x, y, 8, (X, Y) => halm(c, X, Y, 6, '#a47a32', 0.7));
        }
      },
      (c, R, um) => {
        for (let i = 0; i < 12; i++) {
          const x = R(0, KA), y = R(0, KA), r = R(16, 34);
          um(x, y, r, (X, Y) => {
            c.globalAlpha = 0.1;
            c.fillStyle = '#7a6a1e';
            c.beginPath();
            c.ellipse(X, Y, r, r * 0.7, 0, 0, TAU);
            c.fill();
            c.globalAlpha = 1;
          });
        }
        c.lineCap = 'round';
        c.lineWidth = 1.6;
        for (let i = 0; i < 34; i++) {
          const x = R(0, KA), y = R(0, KA), l = R(5, 8), k = i % 2 ? '#7d8a26' : '#d8cc6a';
          um(x, y, 10, (X, Y) => halm(c, X, Y, l, k, 0.55));
        }
        for (let i = 0; i < 46; i++) {
          const x = R(0, KA),
            y = R(0, KA),
            a = R(0, TAU),
            s = R(2.6, 4.6),
            k = ['#ff8a2a', '#f2503a', '#f5c02c', '#d8641c', '#c9452a'][i % 5];
          um(x, y, 6, (X, Y) => {
            c.save();
            c.translate(X, Y);
            c.rotate(a);
            poly(c, [[-s, 0], [0, -s * 0.55], [s, 0], [0, s * 0.55]], k);
            c.restore();
          });
        }
        c.strokeStyle = '#6b4a26';
        c.lineWidth = 1.5;
        for (let i = 0; i < 6; i++) {
          const x = R(0, KA), y = R(0, KA), a = R(0, TAU), l = R(6, 11);
          um(x, y, l, (X, Y) => {
            c.beginPath();
            c.moveTo(X, Y);
            c.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l);
            c.stroke();
          });
        }
      },
      (c, R, um) => {
        for (let i = 0; i < 10; i++) {
          const x = R(0, KA), y = R(0, KA), r = R(16, 36);
          um(x, y, r, (X, Y) => {
            c.globalAlpha = 0.2;
            c.fillStyle = '#2c1f1e';
            c.beginPath();
            c.ellipse(X, Y, r, r * 0.7, 0, 0, TAU);
            c.fill();
            c.globalAlpha = 1;
          });
        }
        c.lineCap = 'round';
        c.lineJoin = 'round';
        for (let i = 0; i < 14; i++) {
          const x = R(0, KA), y = R(0, KA), P = [[0, 0]];
          let a = R(0, TAU);
          for (let j = 0; j < 4; j++) {
            a += R(-0.7, 0.7);
            const [u, v] = P[j], l = R(6, 12);
            P.push([u + Math.cos(a) * l, v + Math.sin(a) * l]);
          }
          const glut = i % 3 === 0;
          um(x, y, 46, (X, Y) => {
            c.beginPath();
            P.forEach(([u, v], j) => (j ? c.lineTo(X + u, Y + v) : c.moveTo(X + u, Y + v)));
            c.globalAlpha = 0.75;
            c.strokeStyle = '#1c1211';
            c.lineWidth = 2.2;
            c.stroke();
            if (glut) {
              c.globalAlpha = 0.6;
              c.strokeStyle = '#ff6a2d';
              c.lineWidth = 1;
              c.stroke();
            }
            c.globalAlpha = 1;
          });
        }
        for (let i = 0; i < 30; i++) {
          const x = R(0, KA), y = R(0, KA), r = R(0.8, 2);
          um(x, y, 3, (X, Y) => {
            c.globalAlpha = 0.45;
            disc(c, X, Y, r, '#8f7a75');
            c.globalAlpha = 1;
          });
        }
        for (let i = 0; i < 7; i++) {
          const x = R(0, KA), y = R(0, KA);
          um(x, y, 3, (X, Y) => disc(c, X, Y, 1.1, '#ffa04a'));
        }
      },
      (c, R, um) => {
        c.lineCap = 'round';
        for (let i = 0; i < 12; i++) {
          const x = R(0, KA), y = R(0, KA), a = R(0, TAU), l = R(8, 16);
          um(x, y, l * 1.5 + 4, (X, Y) => {
            c.strokeStyle = '#00000030';
            c.lineWidth = 1.6;
            c.beginPath();
            c.moveTo(X, Y);
            c.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l);
            c.lineTo(X + Math.cos(a + 0.8) * l * 1.4, Y + Math.sin(a + 0.8) * l * 1.4);
            c.stroke();
          });
        }
        for (let i = 0; i < 26; i++) {
          const x = R(0, KA), y = R(0, KA), r = R(1.2, 3.2);
          um(x, y, 4, (X, Y) => {
            disc(c, X, Y, r, '#8a8370');
            disc(c, X - r * 0.3, Y - r * 0.35, r * 0.5, '#ece6d4');
          });
        }
      },
      (c, R, um) => {
        for (let i = 0; i < 60; i++) {
          const x = R(0, KA), y = R(0, KA), r = R(1, 2.6), k = i % 3 ? '#d3b47a' : '#bf9d62';
          um(x, y, 4, (X, Y) => {
            disc(c, X, Y, r, k);
            disc(c, X - r * 0.3, Y - r * 0.3, r * 0.45, '#fff1cf');
          });
        }
      },
      (c, R, um) => {
        for (let i = 0; i < 18; i++) {
          const x = R(0, KA), y = R(0, KA), l = R(12, 24);
          um(x, y, l + 3, (X, Y) => {
            c.globalAlpha = 0.55;
            c.strokeStyle = '#f0c25e';
            c.lineWidth = 2;
            c.beginPath();
            c.moveTo(X - l, Y);
            c.quadraticCurveTo(X, Y - 4, X + l, Y);
            c.stroke();
            c.globalAlpha = 1;
          });
        }
        for (let i = 0; i < 8; i++) {
          const x = R(0, KA), y = R(0, KA), k = i % 2 ? '#ff9ac8' : '#fff6e0';
          um(x, y, 4, (X, Y) => {
            disc(c, X, Y, 2.2, k);
            disc(c, X - 0.6, Y - 0.6, 0.9, '#ffffff');
          });
        }
      },
    ];
  function resize() {
    w = ST.w;
    h = ST.h;
    sc = clamp(Math.min(h / 555, w / 405), 0.8, 1.6);
    fitS = Math.min(w, h) / 6800;
    const q = sc * ST.dpr;
    /* Dunkler Rand um ein fertiges Bild: acht versetzte Schattenrisse, darüber das Bild */
    const rand = (s, a = 0.55, d = 1.8) => {
      const o = document.createElement('canvas');
      o.width = s.width;
      o.height = s.height;
      const x = o.getContext('2d'), D = d * q;
      for (let i = 0; i < 8; i++) x.drawImage(s, Math.cos(i * 0.785) * D, Math.sin(i * 0.785) * D);
      x.globalCompositeOperation = 'source-in';
      x.globalAlpha = a;
      x.fillStyle = '#0b1a26';
      x.fillRect(0, 0, o.width, o.height);
      x.globalAlpha = 1;
      x.globalCompositeOperation = 'source-over';
      x.drawImage(s, 0, 0);
      return o;
    };
    const star = (p, n = 9, R1 = 52, R2 = 34, fr) =>
      rand(
        layer(112, 112, q, c => {
          c.translate(56, 56);
          const r = zuf(n * 97 + R1 * 7 + parseInt(p[0].slice(1), 16));
          for (let k = 0; k < 2; k++) {
            const R = k ? R1 * 0.58 : R1, s = k ? R2 * 0.5 : R2;
            for (let i = 0; i < n; i++) {
              const a = (i / n) * TAU + k * 0.3,
                b = ((i + 0.5) / n) * TAU + k * 0.3,
                d = ((i + 1) / n) * TAU + k * 0.3,
                l = Math.cos(a - 3.9);
              poly(
                c,
                [[0, 0], polar(a, s), polar(b, R)],
                l > 0.3 ? p[k ? 3 : 0] : l > -0.4 ? p[k ? 0 : 1] : p[k ? 1 : 2]
              );
              poly(
                c,
                [[0, 0], polar(b, R), polar(d, s)],
                l > 0.3 ? p[k ? 0 : 1] : l > -0.4 ? p[k ? 0 : 1] : p[k ? 1 : 2]
              );
            }
            if (!k) {
              c.globalAlpha = 0.3;
              c.strokeStyle = p[2];
              c.lineWidth = 1.3;
              c.beginPath();
              for (let i = 0; i < n; i++) {
                const [x, y] = polar(((i + 0.5) / n) * TAU, R1 * 0.9);
                c.moveTo(0, 0);
                c.lineTo(x, y);
              }
              c.stroke();
              c.globalAlpha = 1;
            }
          }
          for (let i = 0; i < 6; i++) {
            const [x, y] = polar(3.9 + (r() - 0.5) * 1.8, R1 * (0.2 + r() * 0.5));
            c.globalAlpha = 0.5;
            disc(c, x, y, 1.8 + r() * 2.6, p[3]);
            c.globalAlpha = 1;
          }
          if (fr)
            for (let i = 0; i < 5; i++) {
              const [x, y] = polar(r() * TAU, R1 * (0.3 + r() * 0.42));
              disc(c, x, y, 3.4, fr);
              disc(c, x - 1, y - 1, 1.2, '#ffffffcc');
            }
        })
      );
    const tanne = p =>
      rand(
        layer(112, 112, q, c => {
          c.translate(56, 56);
          [[52, p[2], p[1]], [38, p[1], p[0]], [24, '#c9dcf0', '#ffffff'], [11, '#e8f2fd', '#ffffff']].forEach(
            ([R, d, l], k) => {
              const n = 10 - k;
              for (let i = 0; i < n; i++) {
                const a = (i / n) * TAU + k * 0.35, m = Math.cos(a - 3.9) > 0;
                poly(c, [[0, 0], polar(a - 0.36, R * 0.66), polar(a, R), polar(a + 0.36, R * 0.66)], m ? l : d);
              }
            }
          );
          const r = zuf(parseInt(p[0].slice(1), 16));
          for (let i = 0; i < 10; i++) {
            const [x, y] = polar(r() * TAU, 26 + r() * 22);
            disc(c, x, y, 1.3 + r() * 1.5, '#ffffff');
          }
        })
      );
    const kaktus = m =>
      rand(
        layer(112, 112, q, c => {
          c.translate(56, 56);
          const arm = (x, y, r) => {
            oct(c, x, y, r, ['#6fd06a', '#3fa552', '#25763c'], r * 0.42, 10);
            disc(c, x - r * 0.12, y - r * 0.12, r * 0.4, '#8be57f');
            for (let i = 0; i < 8; i++) {
              const [u, v] = polar((i / 8) * TAU + 0.2, r * 0.74);
              disc(c, x + u, y + v, 0.9, '#f4ffe8');
            }
          };
          c.strokeStyle = '#2f8a46';
          c.lineWidth = 13;
          c.lineCap = 'round';
          c.beginPath();
          if (m) {
            c.moveTo(-34, 8);
            c.lineTo(0, 0);
            c.lineTo(30, -20);
          } else {
            c.moveTo(0, -36);
            c.lineTo(0, 0);
            c.lineTo(32, 14);
          }
          c.stroke();
          c.lineCap = 'butt';
          (m ? [[-34, 8], [30, -20]] : [[0, -36], [32, 14]]).forEach(([x, y]) => arm(x, y, 14));
          arm(0, 0, 25);
          disc(c, m ? 30 : 0, m ? -20 : -36, 4, '#ff5fa0');
          disc(c, m ? 29 : -1, m ? -21 : -37, 1.6, '#ffd0e6');
        })
      );
    const tot = m =>
      rand(
        layer(112, 112, q, c => {
          c.translate(56, 56);
          c.strokeStyle = m ? '#2a1c1f' : '#3a2a2a';
          c.lineJoin = 'miter';
          for (let i = 0; i < 7; i++) {
            const a = (i / 7) * TAU + m * 0.4,
              [x, y] = polar(a, 30),
              [u, v] = polar(a + 0.3, 48),
              [k, l] = polar(a - 0.32, 44);
            c.lineWidth = 7;
            c.beginPath();
            c.moveTo(0, 0);
            c.lineTo(x, y);
            c.stroke();
            c.lineWidth = 3.5;
            c.beginPath();
            c.moveTo(u, v);
            c.lineTo(x, y);
            c.lineTo(k, l);
            c.stroke();
            disc(c, u, v, 2.6, '#ff7a2d');
          }
          oct(c, 0, 0, 12, ['#6a4f4a', '#4a3533', '#2f2122'], 4);
        }),
        0.4
      );
    const palme = () =>
      rand(
        layer(112, 112, q, c => {
          c.translate(56, 56);
          for (let i = 0; i < 7; i++) {
            const a = (i / 7) * TAU + 0.2, l = Math.cos(a - 3.9) > 0;
            c.save();
            c.rotate(a);
            poly(c, [[4, 0], [22, -9], [50, -3], [52, 2], [22, 8]], l ? '#6fd45a' : '#3f9c3f');
            poly(c, [[4, 0], [50, -1], [52, 2], [22, 8]], l ? '#4fb84a' : '#2f7f35');
            c.strokeStyle = '#2a6d2e';
            c.lineWidth = 1.5;
            c.beginPath();
            c.moveTo(6, 0);
            c.lineTo(48, 0);
            for (let j = 14; j < 46; j += 8) {
              c.moveTo(j, 0);
              c.lineTo(j + 5, -5.5);
              c.moveTo(j, 0);
              c.lineTo(j + 5, 5);
            }
            c.stroke();
            c.restore();
          }
          disc(c, 0, 0, 7, '#9a6a3a');
          disc(c, -2, -2, 3.5, '#c48f5a');
          for (const [x, y] of [[5, 4], [-3, 6], [6, -4]]) {
            disc(c, x, y, 3, '#6b4a26');
            disc(c, x - 0.8, y - 0.8, 1, '#b98a5a');
          }
        })
      );
    spr.tree = [
      star(['#2fb552', '#23964a', '#1b7a41', '#4fd36a'], 9, 52, 34, '#ff5a5f'),
      star(['#3aa53b', '#2b8734', '#1f6c2e', '#62c94f']), star(['#1f9e7a', '#17806a', '#106556', '#45c9a0']),
      tanne(['#4fae97', '#2f7d6e', '#1f5c53']), tanne(['#5f9fc0', '#3b7496', '#27536f']), kaktus(0), kaktus(1),
      star(['#ff8f2e', '#e26c18', '#b24c10', '#ffb861'], 10), star(['#f2563e', '#cb3828', '#96251d', '#ff8466'], 9),
      star(['#f7c433', '#d99f18', '#ab780d', '#ffe07a'], 11), tot(0), tot(1), palme(),
    ];
    const stein =
      ([a, b, d]) =>
      k =>
        rand(
          layer(80, 80, q, c => {
            c.translate(40, 40);
            const n = 7,
              P = [...Array(n)].map((_, i) => polar((i / n) * TAU, 30 + ((i * 37 + k * 13) % 7))),
              m = [-6, -8];
            P.forEach((p, i) => {
              const l = Math.cos((i / n) * TAU - 3.9);
              poly(c, [m, p, P[(i + 1) % n]], l > 0.4 ? a : l > -0.2 ? b : d);
            });
            const r = zuf(77 + k * 31);
            c.lineCap = 'round';
            c.strokeStyle = '#00000038';
            c.lineWidth = 1.5;
            c.beginPath();
            for (let i = 0; i < 2; i++) {
              const e = r() * TAU, [x, y] = polar(e, 6 + r() * 6), [u, v] = polar(e + 0.35, 24 + r() * 3);
              c.moveTo(x, y);
              c.lineTo((x + u) / 2 + 3, (y + v) / 2 - 2);
              c.lineTo(u, v);
            }
            c.stroke();
            c.globalAlpha = 0.35;
            disc(c, -14, -15, 5, '#ffffff');
            c.globalAlpha = 1;
            if (k === 0)
              for (let i = 0; i < 6; i++) {
                const [x, y] = polar(1.2 + r() * 2, 10 + r() * 14);
                disc(c, x, y, 2 + r() * 2, i % 2 ? '#5fae4a' : '#79c65a');
              }
            if (k === 5) {
              c.strokeStyle = '#ff6a2d';
              c.lineWidth = 1.3;
              c.beginPath();
              c.moveTo(-14, 6);
              c.lineTo(-2, 2);
              c.lineTo(6, 12);
              c.lineTo(16, 8);
              c.stroke();
            }
          }),
          0.5,
          1.5
        );
    spr.rock = [
      ['#c9cfe8', '#9aa3c6', '#6b739b'], ['#d3cfc4', '#a7a292', '#77725f'], ['#ffffff', '#c6dcf5', '#86a9d2'],
      ['#f0b070', '#cc8345', '#975a28'], ['#b7b08a', '#8b8560', '#5f5a3c'], ['#7a6464', '#4d3c3f', '#2c2026'],
    ].map((p, k) => stein(p)(k));
    const glut = (r, m, e) =>
      layer(128, 128, 1, c => {
        const G = c.createRadialGradient(64, 64, 0, 64, 64, 64);
        G.addColorStop(0, r);
        G.addColorStop(0.45, m);
        G.addColorStop(1, e);
        c.fillStyle = G;
        c.fillRect(0, 0, 128, 128);
      });
    spr.glow = glut('#ffb04dd0', '#ff6a2d55', '#ff4a1000');
    spr.aura = glut('#b04dffd0', '#7a1fff66', '#5b1fd600');
    spr.gold = glut('#fff6b0e0', '#ffd21f66', '#ffb01f00');
    /* Bodenmuster als wiederholte Kacheln, eine Kachel ist KA Einheiten groß */
    const kq = Math.min(2, q),
      um = (x, y, m, f) => {
        for (const dx of [-KA, 0, KA])
          for (const dy of [-KA, 0, KA]) {
            const X = x + dx, Y = y + dy;
            if (X > -m && X < KA + m && Y > -m && Y < KA + m) f(X, Y);
          }
      };
    try {
      spr.boden = BODEN.map((f, b) => {
        const r = zuf(9001 + b * 131),
          s = layer(KA, KA, kq, c => f(c, (a, z) => a + r() * (z - a), um)),
          m = ST.c.createPattern(s, 'repeat');
        m.setTransform(new DOMMatrix([1 / kq, 0, 0, 1 / kq, 0, 0]));
        return m;
      });
    } catch (e) {
      spr.boden = null;
    }
    /* Wolkenschatten und dunkler Bildrand */
    spr.wolke = layer(256, 160, 0.5, c => {
      const r = zuf(4242);
      for (let i = 0; i < 8; i++) {
        const x = 128 + (r() - 0.5) * 130,
          y = 80 + (r() - 0.5) * 60,
          R = 34 + r() * 40,
          G = c.createRadialGradient(x, y, 0, x, y, R);
        G.addColorStop(0, '#0b1636c0');
        G.addColorStop(1, '#0b163600');
        c.fillStyle = G;
        c.fillRect(0, 0, 256, 160);
      }
    });
    spr.vign = layer(w, h, 0.5, c => {
      const G = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.38, w / 2, h / 2, Math.hypot(w, h) * 0.6);
      G.addColorStop(0, '#0b163600');
      G.addColorStop(1, '#0b163650');
      c.fillStyle = G;
      c.fillRect(0, 0, w, h);
    });
    mini = big = luft = null;
  }
  function glow(c, s, x, y, r, a = 1) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = a;
    c.drawImage(s, x - r, y - r, r * 2, r * 2);
    c.restore();
  }

  /* Anhöhen und Senken mit Felskante und Rampen */
  function terrain(c, q) {
    const B = spr.boden,
      mu =
        q.mu ??
        (q.mu =
          q.lv > 0 && /^#f[4-9a-f]f[4-9a-f]ff|^#ffffff/.test(q.top)
            ? 1
            : q.top === '#c9c2ad' || q.top === '#b5ab98'
              ? 5
              : q.b);
    if (q.lv < 0) {
      c.fillStyle = BI[q.b].lo;
      c.fill(q.path);
      if (B) {
        c.fillStyle = B[q.b];
        c.fill(q.path);
      }
      q.rim.forEach(([p, k]) => poly(c, p, k));
      q.face.forEach(([p, k]) => poly(c, p, k));
    } else {
      c.save();
      c.translate(15, 38);
      c.fillStyle = '#10182e3a';
      c.fill(q.path);
      c.restore();
      q.face.forEach(([p, k]) => poly(c, p, k));
      if (q.face.length) {
        c.strokeStyle = '#00000026';
        c.lineWidth = 2;
        c.beginPath();
        for (const [p] of q.face) {
          const D = p[2][1] - p[1][1];
          c.moveTo(p[0][0], p[0][1] + D * 0.42);
          c.lineTo(p[1][0], p[1][1] + D * 0.42);
        }
        c.stroke();
        c.strokeStyle = '#ffffff1c';
        c.beginPath();
        for (const [p] of q.face) {
          const D = p[2][1] - p[1][1];
          c.moveTo(p[0][0], p[0][1] + D * 0.72);
          c.lineTo(p[1][0], p[1][1] + D * 0.72);
        }
        c.stroke();
      }
      c.fillStyle = q.top;
      c.fill(q.path);
      if (B) {
        c.fillStyle = B[mu];
        c.fill(q.path);
      }
      q.rim.forEach(([p, k]) => poly(c, p, k));
    }
    q.ramps.forEach(r => r.step.forEach((p, i) => poly(c, p, i % 2 ? '#d9bd86' : '#ecd5a3')));
    c.strokeStyle = q.lv < 0 ? '#00000038' : '#ffffff8c';
    c.lineWidth = 2.5;
    c.stroke(q.path);
    if (q.lv > 0) {
      c.strokeStyle = '#0b16362a';
      c.lineWidth = 1.5;
      c.save();
      c.translate(0, 1.5);
      c.stroke(q.path);
      c.restore();
    }
  }
  function lake(c, q) {
    const k = q.R / 224,
      um = (f, col) => {
        c.save();
        c.translate(q.x, q.y);
        c.scale(f, f);
        c.translate(-q.x, -q.y);
        c.fillStyle = col;
        c.fill(q.path);
        c.restore();
      };
    um(1.09, q.eis ? '#d7ecfb' : '#e9d7a0');
    um(1.04, q.eis ? '#c4def5' : '#d6c288');
    if (q.eis) {
      c.fillStyle = '#bfe3ff';
      c.fill(q.path);
      um(0.62, '#b3dcfb');
      c.strokeStyle = '#f4fbff';
      c.lineWidth = 6;
      c.stroke(q.path);
      c.strokeStyle = '#ffffffb0';
      c.lineWidth = 2.5;
      c.beginPath();
      for (let i = 0; i < 6; i++) {
        const [x, y] = off(q.x, q.y, i * 1.05, 40 * k),
          [u, v] = off(q.x, q.y, i * 1.05 + 0.3, 130 * k),
          [a, b] = off(q.x, q.y, i * 1.05 + 0.5, 90 * k);
        c.moveTo(x, y);
        c.lineTo(u, v);
        c.moveTo((x + u) / 2, (y + v) / 2);
        c.lineTo(a, b);
      }
      c.stroke();
      for (const [x, y] of q.loch || []) {
        disc(c, x, y, 13, '#e8f6ff');
        disc(c, x, y, 11, '#2f86d6');
        disc(c, x - 3, y - 3, 4, '#7cc6ff');
      }
      if (!calm)
        for (let i = 0; i < 6; i++) {
          const u = Math.sin(t * 1.8 + i * 2.1);
          if (u > 0.6) {
            const [x, y] = off(q.x, q.y, i * 1.9 + q.x, (50 + ((i * 23) % 110)) * k);
            c.globalAlpha = (u - 0.6) * 2.4;
            glanz(c, x, y, 4 + u * 3);
            c.globalAlpha = 1;
          }
        }
      return;
    }
    c.fillStyle = '#2f9df5';
    c.fill(q.path);
    um(0.74, '#2892ef');
    um(0.5, '#2183e2');
    c.strokeStyle = '#d6f4ff';
    c.lineWidth = 6;
    c.stroke(q.path);
    if (!calm) {
      c.strokeStyle = '#ffffff';
      c.lineWidth = 2.5;
      c.setLineDash([24, 18]);
      c.lineDashOffset = t * 7;
      c.stroke(q.path);
      c.setLineDash([]);
    }
    c.strokeStyle = '#7cc6ff';
    c.lineWidth = 4;
    c.beginPath();
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, [x, y] = off(q.x, q.y, a, (66 + (i % 3) * 34) * k), f = Math.sin(t * 1.3 + i) * 5;
      c.moveTo(x - 13, y + f);
      c.lineTo(x + 13, y + f - 5);
    }
    c.stroke();
    if (!q.sr) {
      q.sr = [];
      for (let i = 0; i < 7; i++) {
        const a = q.x * 0.37 + i * 2.4,
          d = q.R * (0.4 + 0.1 * (i % 4)),
          x = q.x + Math.cos(a) * d,
          y = q.y + Math.sin(a) * d;
        if (inPoly(q.pts, x, y) && Math.hypot(x - q.x, y - q.y) > (q.isle || 0) + 34) q.sr.push([x, y, a, i]);
      }
    }
    for (const [x, y, a, i] of q.sr) {
      c.save();
      c.translate(x, y);
      c.rotate(a + Math.sin(t * 0.6 + i) * 0.08);
      c.fillStyle = '#2d8a3c';
      c.beginPath();
      c.moveTo(0, 0);
      c.arc(0, 0, 12, 0.45, TAU - 0.1);
      c.closePath();
      c.fill();
      c.fillStyle = '#4fb84a';
      c.beginPath();
      c.moveTo(0, 0);
      c.arc(0, 0, 9, 0.55, TAU - 0.2);
      c.closePath();
      c.fill();
      if (i % 2) {
        disc(c, 3, -3, 3.6, '#ff9ac8');
        disc(c, 3, -3, 1.7, '#fff3b0');
      }
      c.restore();
    }
    if (!calm)
      for (let i = 0; i < 7; i++) {
        const u = Math.sin(t * 2.2 + i * 1.7);
        if (u > 0.55) {
          const [x, y] = off(q.x, q.y, i * 2.17 + q.y, (40 + ((i * 53) % 120)) * k);
          c.globalAlpha = (u - 0.55) * 2.2;
          glanz(c, x, y, 3 + u * 3);
          c.globalAlpha = 1;
        }
      }
    c.lineCap = 'round';
    c.strokeStyle = '#4a8a2a';
    c.lineWidth = 2;
    c.beginPath();
    const P = q.pts, tip = [];
    for (let i = 0; i < P.length; i += 3) {
      const x = q.x + (P[i][0] - q.x) * 1.05, y = q.y + (P[i][1] - q.y) * 1.05;
      for (let j = -1; j <= 1; j++) {
        const u = x + j * 5 + Math.sin(t * 1.5 + i + j) * 1.5, v = y - 11 + Math.abs(j) * 3;
        c.moveTo(x + j * 4, y + 4);
        c.lineTo(u, v);
        tip.push([u, v]);
      }
    }
    c.stroke();
    c.lineCap = 'butt';
    for (const [u, v] of tip) disc(c, u, v, 2, '#7a4a24');
    if (q.land) {
      c.fillStyle = '#ffe08a';
      c.fill(q.land);
    }
    if (q.wood) {
      c.fillStyle = '#9a6230';
      c.fill(q.wood);
      c.strokeStyle = '#c48a4a';
      c.lineWidth = 4;
      c.stroke(q.wood);
    }
  }
  /* Fluss mit Ufer, tieferer Mitte, Schaumkante und fließenden Wellen; Brücken darüber */
  function fluss(c, r) {
    if (!r.mp) {
      r.mp = new Path2D();
      r.pts.forEach(([x, y], i) => (i ? r.mp.lineTo(x, y) : r.mp.moveTo(x, y)));
    }
    c.fillStyle = '#e9d7a0';
    c.fill(r.ufer);
    c.fillStyle = '#2f9df5';
    c.fill(r.path);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = '#2892ef';
    c.lineWidth = 32;
    c.stroke(r.mp);
    c.strokeStyle = '#2183e2';
    c.lineWidth = 14;
    c.stroke(r.mp);
    c.strokeStyle = '#d6f4ffb0';
    c.lineWidth = 3.5;
    c.stroke(r.path);
    c.strokeStyle = '#7cc6ff';
    c.lineWidth = 4;
    c.setLineDash([16, 30]);
    c.lineDashOffset = -t * 46;
    c.stroke(r.mp);
    if (!calm) {
      c.strokeStyle = '#ffffffa0';
      c.lineWidth = 2;
      c.setLineDash([6, 52]);
      c.lineDashOffset = -t * 58 + 20;
      c.stroke(r.mp);
    }
    c.setLineDash([]);
    c.lineCap = 'butt';
    c.lineJoin = 'miter';
  }
  function bruecke(c, b) {
    c.save();
    c.translate(b.x, b.y);
    c.rotate(b.a);
    rect(c, -b.l + 6, -24, b.l * 2, 52, '#12204433');
    rect(c, -b.l, -28, b.l * 2, 56, '#9a6230');
    c.fillStyle = '#b77a3c';
    for (let x = -b.l + 4; x < b.l; x += 14) c.fillRect(x, -26, 9, 52);
    rect(c, -b.l, -30, b.l * 2, 6, '#6b3d1a');
    rect(c, -b.l, 24, b.l * 2, 6, '#6b3d1a');
    c.restore();
  }
  /* Was an den Orten auf dem Boden liegt: Felder, der Hof der Königsburg, Eis und Stege. q steht in I.floor */
  const STUECK = {
    acker(c, { x, y, korn }) {
      c.fillStyle = korn ? '#e8c34a' : '#8a5f33';
      c.fillRect(x - 74, y - 46, 148, 92);
      c.fillStyle = korn ? '#cfa52f' : '#5fae3c';
      for (let i = -38; i < 44; i += 15) c.fillRect(x - 70, y + i, 140, 6);
    },
    kuerbisse(c, { x, y }) {
      c.fillStyle = '#8a5f33';
      c.fillRect(x - 62, y - 40, 124, 80);
      for (let r = 0; r < 4; r++)
        for (let s = 0; s < 5; s++) {
          const X = x - 48 + s * 24, Y = y - 28 + r * 19;
          disc(c, X, Y, 6.5, '#ff8a1f');
          disc(c, X - 2, Y - 2, 2.5, '#ffc26b');
          rect(c, X - 1, Y - 9, 2.5, 4, '#4b7a1f');
        }
    },
    burghof(c, { hof, W, teppich, kanten }) {
      c.fillStyle = '#7a7194';
      c.fill(hof);
      c.fillStyle = '#857c9f';
      for (let i = -4; i < 5; i++)
        for (let j = -3; j < 4; j++)
          if ((i + j) % 2 === 0) {
            const [a, b] = W(i * 50, j * 56);
            c.fillRect(a - 24, b - 24, 48, 48);
          }
      c.fillStyle = '#b81f45';
      c.fill(teppich);
      c.fillStyle = '#ffd21f';
      for (const k of kanten) c.fill(k);
    },
    eis(c, { x, y, p }) {
      c.fillStyle = '#a5d8ff';
      c.fill(p);
      c.strokeStyle = '#e9f8ff';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(x - 34, y + 10);
      c.lineTo(x - 6, y - 12);
      c.lineTo(x + 30, y - 4);
      c.moveTo(x - 6, y - 12);
      c.lineTo(x + 4, y + 26);
      c.stroke();
    },
    steg(c, { v, W }) {
      poly(c, [W(40, v - 16), W(400, v - 16), W(400, v + 16), W(40, v + 16)], '#9a6230');
      c.strokeStyle = '#c48a4a';
      c.lineWidth = 3;
      c.beginPath();
      for (let u = 50; u < 400; u += 22) {
        c.moveTo(...W(u, v - 16));
        c.lineTo(...W(u, v + 16));
      }
      c.stroke();
    },
  };
  const stueck = (c, q) => STUECK[q.art](c, q);

  function house(c, o) {
    const { x, y } = o, W = o.w / 2, H = o.h / 2, p = ROOF[o.c], z = ((Math.floor(x * 13 + y * 7) % 97) + 97) % 97;
    c.fillStyle = '#12204433';
    c.fillRect(x - W + 10, y - H + 12, W * 2, H * 2);
    if (o.st === 'lehm') {
      c.fillStyle = p[2];
      c.fillRect(x - W, y - H, W * 2, H * 2);
      c.fillStyle = p[0];
      c.fillRect(x - W, y - H, W * 2 - 5, H * 2 - 6);
      c.fillStyle = p[1];
      c.fillRect(x - W + 9, y - H + 9, W * 2 - 23, H * 2 - 24);
      c.strokeStyle = '#00000024';
      c.lineWidth = 1.5;
      c.beginPath();
      for (let i = x - W + 14; i < x + W - 8; i += 16) {
        c.moveTo(i, y - H);
        c.lineTo(i, y - H + 9);
      }
      c.stroke();
      c.fillStyle = '#7a4a24';
      c.fillRect(x - W + 18, y - H + 18, 20, 15);
      c.fillStyle = '#9a6230';
      c.fillRect(x - W + 20, y - H + 20, 16, 3);
      c.fillRect(x - W + 20, y - H + 26, 16, 3);
      if (H > 44) {
        disc(c, x - W * 0.42 + 10, y + H * 0.36, 10, '#8e96ad');
        disc(c, x - W * 0.42 + 9, y + H * 0.36 - 1, 8, '#d5dbea');
        disc(c, x - W * 0.42 + 7, y + H * 0.36 - 3, 3, '#ffffff');
      }
      c.fillStyle = '#28c4b8';
      c.fillRect(x + W * 0.1, y + H * 0.1, W * 0.55, H * 0.42);
      c.fillStyle = '#fff4dc';
      for (let i = 0; i < 3; i++) c.fillRect(x + W * 0.1 + i * W * 0.2, y + H * 0.1, W * 0.09, H * 0.42);
      c.strokeStyle = '#0b163650';
      c.lineWidth = 2.5;
      c.strokeRect(x - W, y - H, W * 2, H * 2);
      return;
    }
    if (o.st === 'schnee') {
      c.fillStyle = '#8a5145';
      c.fillRect(x - W - 4, y - H - 4, W * 2 + 8, H * 2 + 9);
      c.fillStyle = '#b8705f';
      c.fillRect(x - W - 4, y - H - 4, W * 2 + 4, H * 2 + 4);
    }
    const a = [x - W, y - H], b = [x + W, y - H], d = [x + W, y + H], e = [x - W, y + H];
    if (o.st === 'holz') {
      poly(c, [a, b, [x + W, y], [x - W, y]], p[0]);
      poly(c, [e, d, [x + W, y], [x - W, y]], p[2]);
      c.fillStyle = '#00000022';
      for (let i = -W + 14; i < W; i += 15) c.fillRect(x + i, y - H, 2.5, H * 2);
      c.fillStyle = '#00000014';
      for (let i = -W + 21; i < W; i += 30) c.fillRect(x + i, y - H + H * 0.4, 2, H * 0.5);
      c.fillStyle = '#0000002a';
      c.fillRect(x - W, y - 4, W * 2, 8);
      c.fillStyle = '#ffffff66';
      c.fillRect(x - W, y - 2, W * 2, 3);
    } else {
      const m = [x - W + H, y], n = [x + W - H, y];
      poly(c, [a, b, n, m], p[0]);
      poly(c, [a, m, e], p[1]);
      poly(c, [e, m, n, d], p[1]);
      poly(c, [b, d, n], p[2]);
      if (W >= H) {
        c.lineWidth = 1.6;
        c.strokeStyle = '#00000022';
        c.beginPath();
        for (let s = 9; s < H - 3; s += 9) {
          c.moveTo(x - W + s, y - H + s);
          c.lineTo(x + W - s, y - H + s);
          c.moveTo(x - W + s, y + H - s);
          c.lineTo(x + W - s, y + H - s);
          c.moveTo(x - W + s, y - H + s);
          c.lineTo(x - W + s, y + H - s);
          c.moveTo(x + W - s, y - H + s);
          c.lineTo(x + W - s, y + H - s);
        }
        c.stroke();
        c.strokeStyle = '#ffffff26';
        c.beginPath();
        for (let s = 11; s < H - 3; s += 9) {
          c.moveTo(x - W + s, y - H + s);
          c.lineTo(x + W - s, y - H + s);
        }
        c.stroke();
        c.strokeStyle = '#00000038';
        c.lineWidth = 2.2;
        c.beginPath();
        c.moveTo(...a);
        c.lineTo(...m);
        c.lineTo(...e);
        c.moveTo(...b);
        c.lineTo(...n);
        c.lineTo(...d);
        c.stroke();
      }
      c.strokeStyle = '#ffffff66';
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(...m);
      c.lineTo(...n);
      c.stroke();
      if (z % 3 === 0 && W > H * 1.2) {
        const X = x - W * 0.25, Y = y - H * 0.66, A = W * 0.22, Bh = H * 0.3;
        rect(c, X - 2, Y - 2, A + 4, Bh + 4, '#f4efe2');
        rect(c, X, Y, A, Bh, '#5fb6f2');
        poly(c, [[X, Y + Bh], [X + A * 0.55, Y], [X + A * 0.8, Y], [X + A * 0.25, Y + Bh]], '#ffffff70');
        rect(c, X + A / 2 - 1, Y, 2, Bh, '#f4efe2');
      }
    }
    const cx = x + W * 0.3, cy = y - H * 0.62;
    rect(c, cx + 4, cy + 5, 14, 14, '#0000002e');
    rect(c, cx, cy, 14, 14, '#b4604c');
    rect(c, cx, cy, 14, 3, '#ffffff45');
    rect(c, cx + 3, cy + 4, 8, 7, '#3a1c16');
    if (o.st === 'schnee' || z % 4 === 1)
      for (let i = 0; i < 3; i++) {
        const u = frac(t * 0.35 + i / 3 + x * 0.01);
        c.globalAlpha = 0.5 * (1 - u);
        disc(c, cx + 7 + u * 26, cy + 6 - u * 34, 4 + u * 9, '#eef5ff');
        c.globalAlpha = 1;
      }
    if (o.st === 'schnee') {
      c.fillStyle = '#dff3ff';
      c.beginPath();
      for (let i = x - W; i < x + W - 4; i += 11) {
        const l = 5 + (Math.abs(Math.floor(i * 7)) % 6);
        c.moveTo(i, y + H + 5);
        c.lineTo(i + 6, y + H + 5);
        c.lineTo(i + 3, y + H + 5 + l);
      }
      c.fill();
      c.strokeStyle = '#0b163650';
      c.lineWidth = 2.5;
      c.strokeRect(x - W - 4, y - H - 4, W * 2 + 8, H * 2 + 9);
    } else {
      c.strokeStyle = '#0b163650';
      c.lineWidth = 2.5;
      c.strokeRect(x - W, y - H, W * 2, H * 2);
    }
  }
  const CONT = [
    ['#ff6a4d', '#d94a30', '#a93420'], ['#3d8bff', '#2a69cc', '#1c4a96'], ['#2ec4a6', '#1f9a82', '#14705e'],
    ['#ffc23d', '#dd9b1a', '#a9730c'],
  ],
    ZELT = [['#ff6a6e', '#c7384a'], ['#4d8dff', '#2a5cc4'], ['#8adf52', '#559f28'], ['#ffc23d', '#cf8a12']];
  const rect = (c, x, y, a, b, k) => {
    c.fillStyle = k;
    c.fillRect(x, y, a, b);
  };
  const BOX = {
    cont(c, x, y, W, H, o) {
      const p = CONT[o.c];
      rect(c, x - W, y - H, W * 2, H * 2, p[0]);
      c.fillStyle = p[1];
      if (W > H) for (let i = 6 - W; i < W - 4; i += 12) c.fillRect(x + i, y - H + 3, 5, H * 2 - 6);
      else for (let i = 6 - H; i < H - 4; i += 12) c.fillRect(x - W + 3, y + i, W * 2 - 6, 5);
      rect(c, x - W, y + H - 6, W * 2, 6, p[2]);
      rect(c, x - W, y - H, W * 2, 3, '#ffffff55');
    },
    heu(c, x, y, W, H) {
      rect(c, x - W, y - H, W * 2, H * 2, '#f6d768');
      for (let i = 5 - H; i < H; i += 8) rect(c, x - W, y + i, W * 2, 3, '#dcb542');
      rect(c, x - W, y + H - 5, W * 2, 5, '#b98a26');
      rect(c, x - W * 0.45, y - H, 4, H * 2, '#c2543a');
      rect(c, x + W * 0.4, y - H, 4, H * 2, '#c2543a');
    },
    holz(c, x, y, W, H) {
      const q = W > H;
      ['#c48a4a', '#a86f36', '#87552a'].forEach((k, i) =>
        q
          ? rect(c, x - W, y - H + (i * H * 2) / 3, W * 2, (H * 2) / 3 - 1, k)
          : rect(c, x - W + (i * W * 2) / 3, y - H, (W * 2) / 3 - 1, H * 2, k)
      );
      for (let i = 0; i < 3; i++)
        q
          ? rect(c, x - W, y - H + (i * H * 2) / 3 + 2, 6, (H * 2) / 3 - 5, '#f3d6a2')
          : rect(c, x - W + (i * W * 2) / 3 + 2, y - H, (W * 2) / 3 - 5, 6, '#f3d6a2');
    },
    zelt(c, x, y, W, H, o) {
      const p = ZELT[o.c];
      poly(c, [[x - W, y - H], [x + W, y - H], [x + W - 7, y], [x - W + 7, y]], p[0]);
      poly(c, [[x - W, y + H], [x + W, y + H], [x + W - 7, y], [x - W + 7, y]], p[1]);
      poly(c, [[x + W, y - H * 0.62], [x + W - 15, y], [x + W, y + H * 0.62]], '#2b1c3a');
      rect(c, x - W + 7, y - 1.5, W * 2 - 14, 3, '#ffffff88');
    },
    burg(c, x, y, W, H) {
      rect(c, x - W, y - H, W * 2, H * 2, '#8f88ab');
      rect(c, x - W, y - H, W * 2, 4, '#b9b3d3');
      rect(c, x - W, y - H, 4, H * 2, '#aea7c9');
      rect(c, x - W, y + H - 6, W * 2, 6, '#5f5879');
      if (W > H)
        for (let i = 8 - W; i < W - 8; i += 24) {
          rect(c, x + i, y - H - 3, 12, 9, '#cbc5e2');
          rect(c, x + i, y + H - 9, 12, 8, '#a39bc0');
        }
      else
        for (let i = 8 - H; i < H - 8; i += 24) {
          rect(c, x - W - 3, y + i, 9, 12, '#cbc5e2');
          rect(c, x + W - 7, y + i, 9, 12, '#a39bc0');
        }
    },
    thron(c, x, y, W, H) {
      rect(c, x - W, y - H, W * 2, H * 2, '#b97a0c');
      rect(c, x - W + 4, y - H + 4, W * 2 - 8, H * 2 - 10, '#ffd21f');
      rect(c, x - W + 10, y - H + 9, W * 2 - 20, H * 2 - 20, '#c8263f');
      for (const k of [-1, 0, 1]) disc(c, x + k * (W - 5), y - H + 4, 5, '#fff27a');
    },
    kiste(c, x, y, W, H) {
      rect(c, x - W, y - H, W * 2, H * 2, '#8a5a28');
      rect(c, x - W + 3, y - H + 3, W * 2 - 6, H * 2 - 6, '#c48f4e');
      c.strokeStyle = '#8a5a28';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(x - W + 3, y - H + 3);
      c.lineTo(x + W - 3, y + H - 3);
      c.moveTo(x + W - 3, y - H + 3);
      c.lineTo(x - W + 3, y + H - 3);
      c.stroke();
    },
  };
  const shade = (c, o, k = 1) => {
    c.fillStyle = '#12204433';
    c.beginPath();
    c.ellipse(o.x + 9 * k, o.y + 12 * k, o.r * 1.05, o.r, 0, 0, TAU);
    c.fill();
  };
  const RND = {
    tower(c, o) {
      shade(c, o);
      oct(c, o.x, o.y, o.r, ['#c6c0dd', '#8f88ab', '#5f5879'], o.r * 0.8);
      oct(c, o.x, o.y, o.r * 0.8, ['#a67bff', '#7340e6', '#4a21a8']);
      disc(c, o.x, o.y, o.r * 0.12 + 2, '#ffd21f');
      if (o.r > 30) {
        const f = Math.sin(t * 5 + o.x) * 3;
        poly(c, [[o.x, o.y - 2], [o.x + 28, o.y - 9 + f], [o.x, o.y - 17]], '#ff4d8d');
      }
    },
    pfeiler(c, o) {
      shade(c, o, 0.6);
      oct(c, o.x, o.y, o.r, ['#d6d0ea', '#9a93b6', '#655e80'], o.r * 0.6);
      disc(c, o.x, o.y, o.r * 0.62, '#bbb4d3');
    },
    mill(c, o) {
      shade(c, o, 1.3);
      oct(c, o.x, o.y, o.r, ['#fff6e0', '#e6d6b4', '#b9a47a'], o.r * 0.7);
      oct(c, o.x, o.y, o.r * 0.7, ['#ff6a6e', '#d8404d', '#a02838']);
    },
    well(c, o) {
      shade(c, o, 0.7);
      oct(c, o.x, o.y, o.r, ['#dfe6f6', '#b3bcd6', '#8089ab'], o.r * 0.74);
      disc(c, o.x, o.y, o.r * 0.74, '#2f9df5');
      c.strokeStyle = '#bfe9ff';
      c.lineWidth = 2;
      for (let i = 0; i < 2; i++) {
        const u = frac(t * 0.6 + i * 0.5);
        c.globalAlpha = 1 - u;
        c.beginPath();
        c.arc(o.x, o.y, 4 + u * 18, 0, TAU);
        c.stroke();
        c.globalAlpha = 1;
      }
      disc(c, o.x, o.y, 6, '#eef6ff');
    },
    fire(c, o) {
      for (let i = 0; i < 7; i++) disc(c, ...off(o.x, o.y, (i / 7) * TAU, 15), 4.5, i % 2 ? '#8b8aa0' : '#6d6c84');
      for (let i = 0; i < 3; i++) {
        const a = i * 2.1, f = Math.sin(t * 11 + i * 2) * 3;
        poly(
          c,
          [off(o.x, o.y, a, 9), off(o.x, o.y, a + 2.1, 9), [o.x + f, o.y - 15 - f]],
          ['#ff6a1f', '#ff9a2d', '#ffd24d'][i]
        );
      }
    },
    lava(c, o) {
      c.save();
      c.translate(o.x, o.y);
      c.save();
      c.scale(1.16, 1.16);
      c.fillStyle = '#241817';
      c.fill(o.p);
      c.restore();
      c.fillStyle = '#e8401a';
      c.fill(o.p);
      const u = Math.sin(t * 1.2 + o.x) * 0.04;
      c.save();
      c.scale(0.8 + u, 0.8 + u);
      c.fillStyle = '#ff7a1f';
      c.fill(o.p);
      c.restore();
      c.save();
      c.rotate(0.6);
      c.scale(0.5 - u, 0.5 - u);
      c.fillStyle = '#ffc13d';
      c.fill(o.p);
      c.restore();
      for (let i = 0; i < 4; i++) {
        const v = frac(t * 0.5 + i * 0.27 + o.x), [x, y] = polar(i * 1.9 + o.y, o.r * 0.55);
        c.globalAlpha = 1 - v;
        disc(c, x, y, 2 + v * o.r * 0.13, '#fff0a0');
        c.globalAlpha = 1;
      }
      c.restore();
    },
    leucht(c, o) {
      shade(c, o, 1.4);
      oct(c, o.x, o.y, o.r, ['#ffffff', '#e6ecf5', '#b9c4d6'], o.r * 0.78, 10);
      for (const k of [0.78, 0.5]) {
        c.strokeStyle = '#e0303c';
        c.lineWidth = o.r * 0.14;
        c.beginPath();
        c.arc(o.x, o.y, o.r * k, 0, TAU);
        c.stroke();
      }
      disc(c, o.x, o.y, o.r * 0.36, '#2b3550');
      disc(c, o.x, o.y, o.r * 0.24, '#ffe680');
      c.save();
      c.translate(o.x, o.y);
      c.rotate(t * 1.4);
      c.globalAlpha = 0.28;
      poly(c, [[0, 0], [300, -70], [300, 70]], '#fff6b0');
      c.globalAlpha = 1;
      c.restore();
    },
    mann(c, o) {
      shade(c, o, 0.7);
      disc(c, o.x, o.y, o.r + 2, '#c9dcf2');
      disc(c, o.x - 2, o.y - 2, o.r, '#ffffff');
      disc(c, o.x + 3, o.y + 2, o.r * 0.62, '#e2edfb');
      disc(c, o.x + 2, o.y, o.r * 0.56, '#ffffff');
      poly(c, [[o.x + 4, o.y - 3], [o.x + 18, o.y + 1], [o.x + 4, o.y + 3]], '#ff8a1f');
      disc(c, o.x + 4, o.y - 6, 1.8, '#1b2340');
      disc(c, o.x + 4, o.y + 6, 1.8, '#1b2340');
    },
  };
  function thing(c, o) {
    if (o.t === 'box') {
      rect(c, o.x - o.w / 2 + 8, o.y - o.h / 2 + 11, o.w, o.h, '#12204433');
      BOX[o.s](c, o.x, o.y, o.w / 2, o.h / 2, o);
      if (o.s !== 'zelt') {
        c.strokeStyle = '#0b163648';
        c.lineWidth = 2;
        c.strokeRect(o.x - o.w / 2, o.y - o.h / 2, o.w, o.h);
      }
    } else RND[o.t](c, o);
  }
  function blades(c, o) {
    c.save();
    c.translate(o.x, o.y);
    c.rotate(t * 0.9);
    for (let i = 0; i < 4; i++) {
      c.rotate(TAU / 4);
      rect(c, -2, 8, 4, 78, '#7a4a24');
      rect(c, 2, 22, 17, 62, '#fff6e0e0');
      for (let j = 0; j < 5; j++) rect(c, 2, 22 + j * 15, 17, 2, '#d8c39c');
    }
    disc(c, 0, 0, 7, '#7a4a24');
    c.restore();
  }
  /* Kleinkram am Boden, je Biom eigene Formen */
  const DEC = [
    (c, x, y, k) => {
      const v = fleck(x, y);
      if (k > 3) {
        const col = ['#ffffff', '#ffe14d', '#ff9ac8', '#9fd0ff'][v & 3];
        for (let j = 0; j < 5; j++) {
          const a = j * 1.257 + v;
          disc(c, x + Math.cos(a) * 3.3, y + Math.sin(a) * 3.3, 2.4, col);
        }
        disc(c, x, y, 1.9, '#ffb020');
      } else if (v === 0) {
        disc(c, x + 4, y + 5, 9, '#0b2a1830');
        disc(c, x, y, 8.5, '#2f9a3e');
        disc(c, x - 3, y - 2, 6, '#4fbe4f');
        disc(c, x - 4, y - 4, 2.6, '#8ee67a');
        if (k & 1) {
          disc(c, x + 3, y + 1, 1.7, '#ff5a5f');
          disc(c, x - 1, y + 4, 1.7, '#ff5a5f');
        }
      } else {
        poly(c, [[x - 7, y + 5], [x - 3, y - 6], [x, y + 5]], '#3a9a38');
        poly(c, [[x, y + 5], [x + 4, y - 8], [x + 8, y + 5]], '#8ae66f');
        if (v > 4) poly(c, [[x - 11, y + 5], [x - 9, y - 3], [x - 6, y + 5]], '#5fc04f');
      }
    },
    (c, x, y, k) => {
      const v = fleck(x, y);
      if (k > 2) {
        c.globalAlpha = calm ? 1 : 0.55 + 0.45 * Math.sin(t * 3 + x);
        glanz(c, x, y, 4.5);
        c.globalAlpha = 1;
      } else if (v === 0) {
        disc(c, x + 3, y + 4, 8, '#5c729830');
        disc(c, x, y, 8, '#ffffff');
        disc(c, x + 2, y + 2, 5, '#dbe8fa');
        c.strokeStyle = '#6b4a26';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(x - 2, y - 1);
        c.lineTo(x - 9, y - 11);
        c.moveTo(x - 6, y - 6);
        c.lineTo(x - 11, y - 5);
        c.stroke();
      } else {
        poly(c, [[x - 16, y + 3], [x - 4, y - 5], [x + 12, y + 1], [x + 2, y + 6]], '#c2d6f1');
        poly(c, [[x - 16, y + 1], [x - 4, y - 7], [x + 12, y - 1], [x + 2, y + 3]], '#ffffff');
      }
    },
    (c, x, y, k) => {
      const v = fleck(x, y);
      if (k > 3) {
        rect(c, x - 8, y - 1.5, 16, 3, '#fff6e0');
        disc(c, x - 8, y, 3, '#fff6e0');
        disc(c, x + 8, y, 3, '#fff6e0');
      } else if (v === 0) {
        c.strokeStyle = '#a47a32';
        c.lineWidth = 1.4;
        c.beginPath();
        for (let i = 0; i < 7; i++) {
          const a = i * 0.9 + x;
          c.moveTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9);
          c.quadraticCurveTo(
            x + Math.cos(a + 1.6) * 3,
            y + Math.sin(a + 1.6) * 3,
            x + Math.cos(a + 2.8) * 9,
            y + Math.sin(a + 2.8) * 9
          );
        }
        c.stroke();
      } else if (v === 1) {
        for (const [u, w, r] of [[-5, 2, 4], [3, -2, 3], [6, 4, 2.4]]) {
          disc(c, x + u + 1.5, y + w + 2, r, '#b0793a80');
          disc(c, x + u, y + w, r, '#d39a55');
          disc(c, x + u - r * 0.3, y + w - r * 0.3, r * 0.4, '#f6cf92');
        }
      } else {
        poly(c, [[x - 20, y + 2], [x - 4, y - 3], [x + 20, y + 1], [x + 2, y + 1]], '#d3a04d');
        poly(c, [[x - 8, y + 9], [x + 6, y + 6], [x + 22, y + 9], [x + 6, y + 9]], '#ffe7b0');
      }
    },
    (c, x, y, k) => {
      const v = fleck(x, y);
      if (v === 0) {
        disc(c, x + 3, y + 4, 7, '#00000026');
        disc(c, x, y, 7.5, '#d8382f');
        disc(c, x - 2.5, y - 2.5, 1.7, '#ffffff');
        disc(c, x + 2.5, y - 1, 1.4, '#ffffff');
        disc(c, x, y + 3, 1.2, '#ffffff');
        return;
      }
      if (v === 1) {
        disc(c, x + 3, y + 4, 8, '#00000026');
        disc(c, x, y, 8, '#8a5a28');
        disc(c, x, y, 6, '#d9a86a');
        c.strokeStyle = '#a8743a';
        c.lineWidth = 1;
        c.beginPath();
        c.arc(x, y, 3.6, 0, TAU);
        c.stroke();
        return;
      }
      poly(
        c,
        [[x - 6, y], [x, y - 4], [x + 6, y], [x, y + 4]],
        ['#ff8a2a', '#f2503a', '#f5c02c', '#d8641c', '#ffb054'][k]
      );
      poly(
        c,
        [[x + 9, y + 6], [x + 13, y + 3], [x + 17, y + 6], [x + 13, y + 9]],
        ['#f2503a', '#f5c02c', '#ff8a2a', '#ffb054', '#d8641c'][k]
      );
    },
    (c, x, y, k) => {
      const v = fleck(x, y);
      if (v === 0) {
        disc(c, x, y, 7, '#2a1c1b');
        disc(c, x, y, 4, '#120b0b');
        if (!calm)
          for (let i = 0; i < 3; i++) {
            const u = frac(t * 0.45 + i / 3 + x * 0.01);
            c.globalAlpha = 0.4 * (1 - u);
            disc(c, x + u * 12, y - u * 30, 3 + u * 8, '#9a8d8a');
            c.globalAlpha = 1;
          }
        return;
      }
      if (v === 1) {
        poly(c, [[x - 4, y + 7], [x - 6, y - 2], [x, y - 10], [x + 5, y - 1], [x + 3, y + 7]], '#2b1d3a');
        poly(c, [[x - 1, y - 8], [x + 4, y - 1], [x + 1, y + 3]], '#6a4f8f');
        return;
      }
      if (k > 2) poly(c, [[x - 9, y + 6], [x - 4, y - 7], [x + 2, y + 6]], '#33221f');
      else {
        poly(
          c,
          [[x - 22, y - 3], [x - 6, y - 8], [x + 3, y], [x + 20, y + 4], [x + 2, y + 5], [x - 8, y - 2]],
          '#1f1413'
        );
        poly(
          c,
          [[x - 15, y - 3], [x - 6, y - 5], [x + 3, y + 2], [x + 12, y + 4], [x + 2, y + 3.5], [x - 7, y - 1]],
          '#ff6a2d'
        );
      }
    },
  ];
  function gun(c, k, r, x = 0) {
    const L = WP[k].len;
    c.fillStyle = '#1b2340';
    c.fillRect(x, -2.5, L, 5);
    c.fillStyle = RAR[r];
    c.fillRect(x + 2, -3.5, L * 0.45, 7);
    if (k === 'fern') {
      c.fillStyle = '#1b2340';
      c.fillRect(x + 7, -6.5, 9, 3);
    }
    if (k === 'schrot') {
      c.fillStyle = '#7a4a24';
      c.fillRect(x - 3, -3.5, 7, 7);
    }
    if (k === 'koenig') {
      c.fillStyle = '#7340e6';
      c.fillRect(x + L * 0.45, -5, 9, 10);
      c.fillStyle = '#fff';
      c.fillRect(x + L - 4, -1.5, 6, 3);
    }
  }
  const crown = (c, r) => {
    poly(
      c,
      [...Array(10)].map((_, i) => polar((i / 10) * TAU, i % 2 ? r * 0.66 : r)),
      '#ffd21f'
    );
    disc(c, 0, 0, r * 0.46, '#b97a0c');
    for (let i = 0; i < 5; i++) disc(c, ...polar((i / 5) * TAU, r * 0.8), r * 0.13, i % 2 ? '#28d7ff' : '#ff4d8d');
  };
  const LEIB = [[-11, -13], [4, -15], [10, -7], [10, 7], [4, 15], [-11, 13]],
    RUCK = [[-19, -9], [-9, -11], [-9, 11], [-19, 9]];
  const umr = (c, P) => {
    c.beginPath();
    P.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.stroke();
  };
  function man(c, e, s = 1) {
    /* Haltung: re Sprint, du geduckt, ru rutscht, jeweils von 0 bis 1 */
    const [p, d, hair] = e.c,
      re = clamp(-e.ho, 0, 1),
      du = clamp(e.ho, 0, 1),
      ru = clamp(e.ho - 1, 0, 1),
      f = Math.sin(e.walk * 11) * (e.mv ? 5 + 3 * re - 2 * du : 0) * (1 - ru),
      k =
        s *
        (1 +
          (e.hop > 0 ? Math.sin(Math.min(1, e.hop / 0.3) * Math.PI) * 0.24 : 0) +
          (e.kl ? Math.sin(Math.min(1, e.kl.t / e.kl.T) * Math.PI) * 0.16 : 0) -
          0.12 * du +
          (e.z || 0) * 0.03),
      hit = e.hit > 0;
    c.save();
    c.translate(e.x, e.y);
    c.scale(k, k);
    if (!e.wet) {
      const l = re + ru;
      c.fillStyle = '#0b163655';
      c.beginPath();
      c.ellipse(
        4 - 3 * du - Math.cos(e.a) * 8 * l,
        6 - 3 * du + (e.hop > 0 ? 9 : 0) - Math.sin(e.a) * 8 * l,
        18 + 8 * l,
        15 - 2 * l,
        e.a,
        0,
        TAU
      );
      c.fill();
    }
    c.rotate(e.a);
    if (e.ho) {
      c.translate(4 * re, 0);
      c.scale(1 + 0.08 * re + 0.12 * ru, 1 - 0.08 * re - 0.06 * ru);
    }
    if (e.boss) {
      const u = Math.sin(t * 3) * 2;
      poly(c, [[-8, -15], [-30, -17 + u], [-37, -5], [-34, 6], [-31, 17 + u], [-8, 15]], '#8e1f5a');
      poly(c, [[-8, -4], [-35, -5], [-34, 6], [-8, 4]], '#c23a80');
    }
    if (!e.wet) {
      const v = 14 * ru;
      c.fillStyle = '#1b2340';
      c.fillRect(-5 + f + v, -12, 11, 7);
      c.fillRect(-5 - f + v, 5, 11, 7);
      c.fillStyle = '#4a5684';
      c.fillRect(3 + f + v, -11, 3, 5);
      c.fillRect(3 - f + v, 6, 3, 5);
    }
    c.lineJoin = 'round';
    c.strokeStyle = '#0b1636';
    c.lineWidth = 2.4;
    if (!e.boss) {
      umr(c, RUCK);
      poly(c, RUCK, d);
      poly(c, [[-18, -7], [-12, -8.5], [-12, -4], [-18, -3]], '#ffffff38');
      rect(c, -15, -1.5, 4, 3, '#0b163660');
    }
    umr(c, LEIB);
    poly(c, LEIB, hit ? '#fff' : p);
    poly(c, [[-11, 13], [4, 15], [10, 7], [10, 0], [-11, 0]], hit ? '#fff' : d);
    if (!hit) {
      c.strokeStyle = '#0b163666';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(-9, -11.5);
      c.lineTo(-3, -6);
      c.moveTo(-9, 11.5);
      c.lineTo(-3, 6);
      c.stroke();
      disc(c, 3.5, -8, 2.2, '#ffffff45');
    }
    if (e.npc) {
      poly(c, [[-6, -17], [5, -18], [7, -10], [-5, -10]], '#ffd21f');
      poly(c, [[-6, 17], [5, 18], [7, 10], [-5, 10]], '#c98a12');
    }
    const W = e.w[e.i];
    c.fillStyle = '#e9b288';
    if (W) {
      c.save();
      c.translate(10, 3);
      gun(c, W.k, W.r);
      c.restore();
      c.fillStyle = '#e9b288';
      c.beginPath();
      c.arc(13, 6, 4.6, 0, TAU);
      c.arc(18, 1, 4.2, 0, TAU);
      c.fill();
    } else {
      c.save();
      c.rotate(e.chop > 0 ? Math.sin(e.chop * 26) * 0.9 : 0);
      c.fillStyle = '#8a5a28';
      c.fillRect(9, 3, 18, 3.5);
      poly(c, [[24, -5], [29, 4], [24, 14], [21, 5]], '#b9c6da');
      poly(c, [[24, -5], [26, 0], [22, 5], [21, 5]], '#e6eefa');
      c.restore();
      c.fillStyle = '#e9b288';
      c.beginPath();
      c.arc(12, 7, 4.6, 0, TAU);
      c.arc(10, -9, 4.6, 0, TAU);
      c.fill();
    }
    c.globalAlpha = 0.8;
    disc(c, 0, 0, 10.9, '#0b1636');
    c.globalAlpha = 1;
    disc(c, 0, 0, 9.5, '#e9b288');
    poly(c, [[-10, -5], [-4, -10], [4, -9], [5, -3], [1, 0], [5, 3], [4, 9], [-4, 10], [-10, 5]], hair);
    poly(c, [[-7, -4], [-3, -7.5], [1, -7], [-4, -2.5]], '#ffffff33');
    if (e.boss) crown(c, 11);
    else if (e.crown) crown(c, 9);
    else if (e.npc) {
      poly(c, [[-9, -6], [3, -9], [8, 0], [3, 9], [-9, 6]], '#6d6688');
      poly(c, [[-9, -1.5], [8, -1.5], [8, 1.5], [-9, 1.5]], '#ffd21f');
    }
    c.restore();
    if (e.wet) {
      c.strokeStyle = '#d6f4ffcc';
      c.lineWidth = 3;
      c.beginPath();
      c.arc(e.x, e.y, 19 * s + Math.sin(t * 6) * 2, 0, TAU);
      c.stroke();
    }
  }
  function chest(c, o) {
    c.save();
    c.translate(o.x, o.y);
    if (o.king) c.scale(1.45, 1.45);
    if (!o.open) {
      const p = 0.5 + Math.sin(t * 4 + o.x) * 0.5;
      c.globalAlpha = (0.25 + p * 0.25) * (o.lock ? 0.4 : 1);
      poly(
        c,
        [0, 1, 2, 3, 4, 5, 6, 7].map(i => polar((i / 8) * TAU + t * 0.4, i % 2 ? 20 : 40)),
        o.king ? '#ffd21f' : '#fff27a'
      );
      c.globalAlpha = 1;
    }
    const [a, b, d, e] = o.king
      ? ['#8a4dff', '#c79bff', '#4a21a8', '#ffd21f']
      : ['#ffb01f', '#ffe27a', '#c97b0c', '#5b2fd6'];
    poly(c, [[-17, -11], [17, -11], [17, 12], [-17, 12]], o.open ? '#8f5c17' : a);
    if (!o.open) {
      poly(c, [[-17, -11], [17, -11], [13, -2], [-13, -2]], b);
      poly(c, [[-17, 12], [17, 12], [17, 4], [-17, 4]], d);
      for (const [u, v] of [[-17, -11], [13, -11], [-17, 8], [13, 8]])
        rect(c, u, v, 4, 4, o.king ? '#ffd21f' : '#fff1b0');
      rect(c, -17, -2.5, 34, 2, '#0000002e');
      c.fillStyle = e;
      c.fillRect(-4, -5, 8, 10);
      if (o.lock) {
        c.strokeStyle = '#ffd21f';
        c.lineWidth = 2.5;
        c.beginPath();
        c.arc(0, -6, 4.5, Math.PI, 0);
        c.stroke();
      }
    } else poly(c, [[-12, -6], [12, -6], [12, 7], [-12, 7]], '#3b2409');
    c.strokeStyle = '#0b1636';
    c.lineWidth = 2;
    c.strokeRect(-17, -11, 34, 23);
    if (o.p > 0 && !o.open) {
      c.strokeStyle = '#fff';
      c.lineWidth = 5;
      c.beginPath();
      c.arc(0, 0, 28, -Math.PI / 2, -Math.PI / 2 + o.p * TAU);
      c.stroke();
    }
    c.restore();
  }
  function item(c, o) {
    const top = o.k === 'kr' || (o.k === 'w' && o.w.r > 4),
      col =
        o.k === 'w'
          ? RAR[o.w.r]
          : o.k === 'sh'
            ? '#28b8ff'
            : o.k === 'hp'
              ? '#5fe04a'
              : o.k === 'kr'
                ? '#ffd21f'
                : '#e0a45c';
    if (top) glow(c, spr.gold, o.x, o.y, 62 + Math.sin(t * 4) * 8, 0.9);
    c.save();
    c.translate(o.x, o.y + Math.sin(t * 4 + o.x) * 2);
    if (o.big || top) c.scale(1.35, 1.35);
    c.globalAlpha = 0.35;
    poly(c, [[0, -24], [24, 0], [0, 24], [-24, 0]], col);
    c.globalAlpha = 1;
    if (o.k === 'w') {
      c.rotate(-0.5);
      gun(c, o.w.k, o.w.r, -WP[o.w.k].len / 2);
    } else if (o.k === 'sh') {
      poly(c, [[-7, -4], [7, -4], [8, 12], [-8, 12]], '#28b8ff');
      poly(c, [[-4, -11], [4, -11], [4, -4], [-4, -4]], '#e8f6ff');
      poly(c, [[0, -4], [7, -4], [8, 12], [0, 12]], '#1583c9');
    } else if (o.k === 'hp') {
      c.fillStyle = '#fff';
      c.fillRect(-11, -9, 22, 18);
      c.fillStyle = '#ff4d57';
      c.fillRect(-3, -6, 6, 12);
      c.fillRect(-6, -3, 12, 6);
    } else if (o.k === 'kr') {
      poly(c, [[-13, 9], [-15, -7], [-6, 0], [0, -12], [6, 0], [15, -7], [13, 9]], '#ffd21f');
      poly(c, [[-13, 9], [13, 9], [13, 5], [-13, 5]], '#c98a12');
      disc(c, 0, 1, 2.5, '#ff4d8d');
    } else {
      c.fillStyle = '#b77a3c';
      c.fillRect(-12, -8, 24, 7);
      c.fillStyle = '#8a5a28';
      c.fillRect(-12, 1, 24, 7);
    }
    c.restore();
  }
  function glider(c, x, y, s, a = 0, k = ['#ff8a1f', '#d9650a']) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.rotate(a);
    c.strokeStyle = '#14245e';
    c.lineWidth = 1.4;
    c.beginPath();
    // von den Ecken unten am Schirm in die Hände
    for (const m of [-1, 1])
      for (const [X, Y] of [[54, -10], [32, -18], [11, -22]]) {
        c.moveTo(m * X, Y);
        c.lineTo(m * 11, 4);
      }
    c.stroke();
    const P = [
      [-54, -10], [-40, -34], [-16, -50], [16, -50], [40, -34], [54, -10], [32, -18], [11, -22], [-11, -22], [-32, -18],
    ];
    poly(c, [P[0], P[1], P[9]], '#ffe500');
    poly(c, [P[1], P[2], P[8], P[9]], '#fff');
    poly(c, [P[2], P[3], P[7], P[8]], '#ff4d8d');
    poly(c, [P[3], P[4], P[6], P[7]], '#e3ebff');
    poly(c, [P[4], P[5], P[6]], '#e0b800');
    poly(c, [P[1], P[2], P[3], P[4], [16, -44], [-16, -44]], '#ffffff66');
    poly(c, [[-13, 20], [-5, 16], [-5, 40], [-14, 36]], '#5b2fd6');
    poly(c, [[-8, 16], [8, 16], [10, 30], [6, 42], [-6, 42], [-9, 30]], k[0]);
    poly(c, [[0, 16], [8, 16], [10, 30], [6, 42], [0, 42]], k[1]);
    poly(c, [[-7, 42], [-1, 42], [-3, 58], [-9, 56]], '#14245e');
    poly(c, [[1, 42], [7, 42], [10, 55], [4, 58]], '#14245e');
    c.strokeStyle = k[0];
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(-7, 20);
    c.lineTo(-11, 4);
    c.moveTo(7, 20);
    c.lineTo(11, 4);
    c.stroke();
    c.fillStyle = '#e0a077';
    c.beginPath();
    c.arc(0, 8, 8, 0, TAU);
    c.fill();
    poly(c, [[-9, 8], [-7, -2], [0, -4], [8, -1], [9, 6], [3, 3], [-3, 4]], '#14245e');
    c.restore();
  }

  /* ---------- Spielregeln ---------- */
  /* Allein und online gelten dieselben Regeln. Sie zeichnen nichts und spielen keinen Ton, sie melden nur, was
     passiert: Im Browser zeigt es zeige, auf dem Server ist funk gesetzt und macht Nachrichten an die Browser daraus.
     Ist im Browser g.on gesetzt, entscheidet der Server über Treffer, Beute und Sturm. */
  let funk = null;
  const melde = (art, ...was) => {
    if (funk) funk(art, ...was);
    else if (zeige[art]) zeige[art](...was);
  };
  const auge = () => (g.mode === 'seh' && g.auge) || g.p; // wem die Kamera folgt
  /* Teams: Mitspieler treffen sich nicht. Wer fällt, während noch einer aus dem Team steht, liegt erst am Boden und
     kann aufgehoben werden. */
  const freund = (a, b) => !!a && !!b && a !== b && a.tm >= 0 && a.tm === b.tm,
    steht = e => !e.dead && !e.down,
    nm = x => (x === g.p ? 'Du' : x ? esc(x.n) : 'Sturm');
  const kippt = e => g.tg > 1 && e.tm >= 0 && g.teams[e.tm].ms.some(m => m !== e && steht(m) && !m.wait);
  // ein Mensch bleibt Anführer, auch am Boden
  const fuehrer = T =>
    T.ms.find(m => m.mensch && !m.dead && !m.wait && !(m.air > 0)) ||
    T.ms.find(m => steht(m) && !m.wait && !(m.air > 0));
  function team(ms) {
    const T = { id: g.teams.length, ms, aus: false, place: 0, mensch: ms.some(m => m.mensch) };
    g.teams.push(T);
    for (const m of ms) m.tm = T.id;
    return T;
  }
  const fall = (e, by) => {
    if (e.down) out(e, by || e.kn);
    else if (kippt(e)) nieder(e, by);
    else out(e, by);
  };
  function nieder(e, by) {
    e.down = true;
    e.hal = 0;
    e.duck = false;
    e.kl = null;
    e.hp = 100;
    e.sh = 0;
    e.kn = by;
    e.hilfe = 0;
    e.halt = 0;
    e.hilft = null;
    e.rel = 0;
    e.mv = false;
    e.kx = e.ky = 0;
    melde('nieder', e, by);
  }
  function auf(e, by) {
    e.down = false;
    e.hp = 30;
    e.sh = 0;
    e.hilfe = 0;
    e.kn = null;
    by.hilfen = (by.hilfen || 0) + 1;
    melde('auf', e, by);
  }
  // Aufhelfen geht nur auf etwa gleicher Höhe, höchstens über eine einzelne Kante hinweg
  const helfbar = (e, o) => Math.abs(o.z - e.z) < 1.3;
  /* Aufhelfen dauert HILFE Sekunden. Wer am Boden liegt und keine Hilfe bekommt, verliert langsam Leben. */
  function bluten(dt) {
    for (const e of g.all) {
      const o = e.hilft;
      if (!o) continue;
      if (e.dead || e.down || e.air > 0 || o.dead || !o.down || !freund(e, o) || dist(e, o) > 80 || !helfbar(e, o)) {
        e.hilft = null;
        continue;
      }
      o.halt = 0.25;
      if ((o.hilfe += dt / HILFE) >= 1) {
        e.hilft = null;
        auf(o, e);
      }
    }
    for (const e of g.all) {
      if (e.dead || !e.down || (e.halt -= dt) > 0) continue;
      e.hilfe = Math.max(0, e.hilfe - dt * 0.6);
      e.hp -= BLUT * dt;
      if (e.hp <= 0) {
        out(e, e.kn);
        if (g.mode === 'end') return;
      }
    }
  }
  const hitBox = (o, x, y, r) => {
    const dx = x - o.x, dy = y - o.y;
    if (o.w) return Math.abs(dx) < o.w / 2 + r && Math.abs(dy) < o.h / 2 + r;
    if (o.t === 'wall') {
      const c = Math.cos(o.a), s = Math.sin(o.a);
      return Math.abs(dx * c + dy * s) < 8 + r && Math.abs(-dx * s + dy * c) < 44 + r;
    }
    return dx * dx + dy * dy < (o.r + r) ** 2;
  };
  function shove(e) {
    const R = e.boss ? 26 : 15;
    let bump = null;
    for (const o of at(e.x, e.y)) {
      if (!hitBox(o, e.x, e.y, R)) continue;
      bump = o;
      const dx = e.x - o.x, dy = e.y - o.y;
      if (o.w) {
        const px = o.w / 2 + R - Math.abs(dx), py = o.h / 2 + R - Math.abs(dy);
        if (px < py) e.x += px * Math.sign(dx || 1);
        else e.y += py * Math.sign(dy || 1);
      } else if (o.t === 'wall') {
        const c = Math.cos(o.a),
          s = Math.sin(o.a),
          u = dx * c + dy * s,
          v = -dx * s + dy * c,
          pu = 8 + R - Math.abs(u),
          pv = 44 + R - Math.abs(v);
        if (pu < pv) {
          e.x += c * pu * Math.sign(u || 1);
          e.y += s * pu * Math.sign(u || 1);
        } else {
          e.x -= s * pv * Math.sign(v || 1);
          e.y += c * pv * Math.sign(v || 1);
        }
      } else {
        const d = Math.hypot(dx, dy) || 1, q = o.r + R - d;
        e.x += (dx / d) * q;
        e.y += (dy / d) * q;
      }
    }
    if (!inside(e.x, e.y)) {
      const a = Math.atan2(e.y, e.x);
      [e.x, e.y] = polar(a, g.I.cr(a) * 0.984);
    }
    return bump;
  }
  /* Freie Schusslinie in 2D von a nach b: Hindernisse und zu hohes Gelände dazwischen versperren sie, Bäume nicht */
  function sicht2(a, b) {
    const d = dist(a, b), n = Math.ceil(d / 22), z = a.z + EDGE;
    let over = 0;
    for (let i = 1; i < n; i++) {
      const x = lerp(a.x, b.x, i / n), y = lerp(a.y, b.y, i / n);
      if (at(x, y).some(o => o.t !== 'tree' && flach.haelt(o, x, y))) return false;
      if (H(x, y) > z) {
        if ((over += d / n) > REACH) return false;
      } else over = 0;
    }
    return true;
  }
  const give = (k, r) => ({ k, r, m: WP[k].mag }),
    loot = (lo = 0, hi = 4) => {
      const r = Math.random(), q = r < 0.34 ? 0 : r < 0.62 ? 1 : r < 0.82 ? 2 : r < 0.95 ? 3 : 4;
      return give(pick(['pistole', 'sturm', 'sturm', 'schrot', 'schrot', 'fern']), clamp(q, lo, hi));
    };
  const drop = (x, y, o, r = 34) => {
    const [u, v] = off(x, y, rnd(0, TAU), r), q = { id: g.nr++, x: u, y: v, z: 0.25, ...o };
    for (let i = 0; i < 5 && shove(q); i++);
    g.I.items.push(q);
    melde('it', q);
  };
  const konf = (x, y, n, v, l, cs) => {
    for (let i = 0; i < n; i++) {
      const [a, b] = polar(rnd(0, TAU), rnd(v * 0.2, v));
      g.fx.push({ k: 'conf', x, y, vx: a, vy: b, l: rnd(l * 0.5, l), m: l, c: pick(cs), a: rnd(0, 6) });
    }
  };
  const ring = (x, y, s, l = 0.4, c = '#fff') => {
    g.fx.push({ k: 'ring', x, y, l, m: l, s, c });
  };
  const beben = (o, v) => {
    if (dist(o, auge()) < 1000) g.shake = Math.max(g.shake, v);
  };
  /* Staub hinter den Füßen */
  const staub = e => {
    if (e.wet) return;
    for (let i = 0; i < 3; i++) {
      const l = rnd(0.3, 0.55);
      g.fx.push({
        k: 'staub', x: e.x + rnd(-8, 8), y: e.y + rnd(-8, 8), vx: rnd(-26, 26) - e.lx * 0.12,
        vy: rnd(-26, 26) - e.ly * 0.12, l, m: l, s: rnd(5, 10), c: '#fff6dc', a: 0,
      });
    }
  };
  const lade = e => {
    const W = e.w[e.i];
    if (!W || e.rel > 0 || W.m >= WP[W.k].mag) return;
    e.rel = WP[W.k].rel;
    melde('laedt', e);
  };
  const bruch = o => {
    del(g.I, o);
    melde('br', o);
  };
  function shoot(e) {
    const W = e.w[e.i];
    if (!W || e.down || e.dead || voll(e) || e.cd > 0 || e.rel > 0) return;
    const K = WP[W.k];
    if (W.m <= 0) {
      lade(e);
      return;
    }
    const s = [], sv = [], q = e.mensch && !e.mv ? 0.6 : 1;
    for (let i = 0; i < (K.p || 1); i++) {
      s.push(rnd(-1, 1) * K.spr * q);
      sv.push(g.raum.streu(K.spr, q));
    }
    if (g.on) g.raum.sende(e, s, sv);
    feuer(e, s, sv);
  }
  /* Steht man direkt an einem Hindernis, läge die Mündung schon dahinter. Dann beginnt die Kugel kurz davor und trifft
     es */
  function vorne(e, x, y, z) {
    const n = Math.ceil(Math.hypot(x - e.x, y - e.y) / 6);
    let u = e.x, v = e.y;
    for (let i = 1; i <= n; i++) {
      const a = lerp(e.x, x, i / n), b = lerp(e.y, y, i / n);
      if (g.raum.imBoden(a, b, z) || at(a, b).some(o => g.raum.haelt(o, a, b, z))) return [u, v];
      u = a;
      v = b;
    }
    return [x, y];
  }
  /* Abdrücken: s sind die Abweichungen der einzelnen Kugeln nach links und rechts, sv die nach oben und unten, lag nur
     auf dem Server */
  function feuer(e, s, sv, lag) {
    const W = e.w[e.i],
      K = WP[W.k],
      z = g.raum.muendung(e),
      [x, y] = vorne(e, ...off(e.x, e.y, e.a, e.boss ? 48 : 30), z),
      f = e.mensch ? RM[W.r] : g.lv.dmg * (e.boss ? 0.48 : e.wache ? 0.42 : RM[W.r]);
    W.m--;
    e.cd = 1 / K.rate;
    e.grace = 0;
    salve(e, x, y, z, W.k, W.r, s, sv, f, lag);
    if (W.m <= 0) lade(e);
  }
  /* Kugeln losschicken. Nach oben und unten zielt man nur in 3D, in 2D bleiben e.pt und sv leer */
  function salve(e, x, y, z, k, r, s, sv, f, lag = 0) {
    const K = WP[k], pt = e.pt || 0;
    s.forEach((d, i) => {
      const a = e.a + d, p = pt + (sv[i] || 0), c = Math.cos(p) * K.v;
      g.bul.push({
        x, y, z, up: 0, vx: Math.cos(a) * c, vy: Math.sin(a) * c, vz: (Math.sin(p) * K.v) / STUFE, l: K.rng, d: K.d * f,
        o: e, c: RAR[r], f: K.p ? 1 : 0, k: k === 'koenig', lag,
      });
    });
    melde('f', e, x, y, z, k, r, s, sv);
  }
  function wall(e) {
    if (e.wood < 10 || e.bcd > 0 || e.down) return false;
    const [x, y] = off(e.x, e.y, e.a, 50);
    if (
      !inside(x, y, 0.97) ||
      wet(x, y) ||
      at(x, y).some(o => o.t !== 'tree' && o.t !== 'rock' && o.t !== 'wall' && hitBox(o, x, y, 10))
    )
      return false;
    e.wood -= 10;
    e.bcd = 0.22;
    wand({ id: g.nr++, x, y, a: e.a });
    return true;
  }
  const wand = q => {
    const o = { t: 'wall', r: 44, hp: 120, z: 0.2, ...q };
    g.I.ob.push(o);
    join(g.I, o);
    melde('wa', o);
  };
  function hurt(e, d, by, x = e.x, y = e.y, hoch) {
    if (e.dead || (g.mode !== 'run' && g.mode !== 'seh') || freund(e, by)) return;
    if (hoch) d *= 1.2;
    if (by && !by.mensch && !e.mensch && !by.boss) d *= e.boss ? 0.15 : g.tempo;
    if (by && by !== e) by.dmg = (by.dmg || 0) + d;
    if (e.down) {
      e.hp -= d;
      e.ruhe = 0;
      treffer(e, d, by, x, y, hoch, false, false);
      if (e.hp <= 0) out(e, by || e.kn);
      return;
    }
    const s = Math.min(e.sh, d), vor = e.sh;
    e.sh -= s;
    e.hp -= d - s;
    e.last = by;
    e.ruhe = 0;
    treffer(e, d, by, x, y, hoch, s > 0, vor > 0 && e.sh <= 0);
    if (e.boss) {
      e.q.wut = 6;
      if (e.q.ph === 1 && e.hp < e.hpM / 2 && e.hp > 0) zorn(e);
    } else if (by && e.b) {
      e.b.tg = by;
      e.b.auf = 5;
      if (!e.npc && Math.random() < 0.4 && e.b.wc <= 0) {
        const a = e.a;
        e.a = Math.atan2(by.y - e.y, by.x - e.x);
        if (wall(e)) e.b.wc = 3;
        e.a = a;
      }
    }
    if (e.hp <= 0) fall(e, by);
  }
  function treffer(e, d, by, x, y, hoch, blau, glas) {
    e.hit = 0.1;
    melde('tr', e, d, by, x, y, hoch, blau, glas);
  }
  function out(e, by) {
    raus(e, by);
    if (e.boss) {
      sieg(e, by);
      return;
    }
    if (e.wache) {
      drop(e.x, e.y, { k: pick(['sh', 'wd', 'hp']) });
      return;
    }
    const W = e.w.filter(Boolean).sort((a, b) => b.r - a.r)[0];
    if (W && e !== g.p) drop(e.x, e.y, { k: 'w', w: give(W.k, W.r) });
    if (e.crown) drop(e.x, e.y, { k: 'kr' });
    drop(e.x, e.y, { k: pick(['sh', 'hp', 'wd']) });
    e.down = false;
    e.hilft = null;
    const T = g.teams[e.tm];
    // keiner steht mehr: das ganze Team ist raus
    if (!T.aus && T.ms.every(m => m.dead || m.down)) {
      T.aus = true;
      T.place = g.teams.filter(t => !t.aus).length + 1;
      for (const m of T.ms) if (!m.dead) out(m, m.kn);
    }
    e.place = T.aus ? T.place : 0;
    melde('platz', e, T);
  }
  const noch = n => {
    if (n === 10 || n === 5) say(g.tg > 1 ? `Noch ${n} Teams übrig` : `Noch ${n} übrig`, 1500);
  };
  function raus(e, by) {
    e.dead = true;
    e.mv = false;
    if (by && by !== e && !e.wache) by.k++;
    melde('raus', e, by);
  }
  const feed = s => {
    const f = $('fnFeed');
    if (!f) return;
    const d = document.createElement('div');
    d.innerHTML = s;
    f.prepend(d);
    while (f.children.length > 4) f.lastChild.remove();
    setTimeout(() => d.remove(), 5200);
  };
  const say = (m, ms = 2200) => {
    put('fnMsg', m);
    clearTimeout(say.t);
    say.t = setTimeout(() => put('fnMsg', ''), ms);
  };
  function finish(place) {
    g.mode = 'end';
    g.end = place === 1 ? 2.4 : 1.6;
    g.place = place;
    if (!g.on) {
      g.zone = [];
      g.boss.q.on = false;
    }
    gross(false);
    hush();
    wertung(place);
    $('hud').classList.remove('seh');
    put('fnSeh', '');
    if (place === 1) {
      sfx.win();
      for (let i = 0; i < 120; i++)
        g.fx.push({
          k: 'conf', x: g.p.x + rnd(-260, 260), y: g.p.y - rnd(150, 420), vx: rnd(-30, 30), vy: rnd(90, 230),
          l: rnd(1.2, 2.6), m: 2.6, c: pick(['#ffe500', '#28d7ff', '#ff4d8d', '#fff']), a: rnd(0, 6),
        });
    } else sfx.lose();
  }
  /* Ergebnis festhalten, einmal je Runde. Mit Profil zählt es auch für Bestenliste und Erfolge. */
  function wertung(place) {
    if (g.done) return;
    g.done = 1;
    const p = g.p,
      bk = g.boss.dead && g.boss.last === p,
      r = (S.rec.fn = S.rec.fn && S.rec.fn.best ? S.rec.fn : { best: 99, wins: 0, kills: 0, runs: 0, boss: 0 });
    r.neu = place < r.best;
    r.best = Math.min(r.best, place);
    r.runs++;
    r.kills += p.k || 0;
    if (place === 1) r.wins++;
    if (bk) r.boss = (r.boss || 0) + 1;
    save();
    if (window.Konto)
      Konto.lauf('fn', {
        m: g.tg, platz: place, von: g.teams.length, k: p.k || 0, dmg: Math.round(p.dmg || 0), boss: bk ? 1 : 0,
        truhen: p.truhen || 0, hilfen: p.hilfen || 0, zeit: Math.round(g.time), lv: LV.indexOf(g.lv), on: g.on ? 1 : 0,
      });
  }
  function result() {
    const p = g.place, r = S.rec.fn, bk = g.boss.dead && g.boss.last === g.p, l = g.p.last;
    hush();
    over(
      `<div class="box"><h2>${p === 1 ? (g.tg > 1 ? 'Euer Team gewinnt!' : 'Letzter auf der Insel!') : `Platz ${p} von ${g.teams.length}`}</h2><p>${p === 1 ? (bk ? 'Alle anderen sind raus, sogar RxttenKoenig. Die Insel gehört dir.' : g.boss.dead ? 'Alle anderen sind raus.' : 'Alle anderen sind raus. Nur RxttenKoenig sitzt noch in seiner Burg.') : bk ? 'Du hast RxttenKoenig besiegt. Respekt!' : l ? (l.boss ? 'RxttenKoenig hat seine Burg verteidigt.' : l.wache ? 'Die Wachen der Königsburg waren schneller.' : `Ausgeschaltet von ${esc(l.n)}.`) : 'Der Sturm war schneller.'}</p><dl class="res"><div><dt>Ausgeschaltet</dt><dd>${g.p.k}</dd></div><div><dt>Überlebt</dt><dd>${Math.floor(g.time / 60)}:${String(Math.floor(g.time % 60)).padStart(2, '0')}</dd></div><div><dt>Bester Platz</dt><dd>${r.best}</dd></div><div><dt>Siege</dt><dd>${r.wins}</dd></div><div><dt>Schaden</dt><dd>${Math.round(g.p.dmg || 0)}</dd></div>${g.tg > 1 ? `<div><dt>Aufgeholfen</dt><dd>${g.p.hilfen || 0}</dd></div>` : ''}</dl><div class="stack row">${g.on ? `<button class="btn" data-act="nochmal">Nochmal</button>${!g.aus && g.all.some(e => e !== g.p && e.mensch && !e.dead) ? '<button class="btn alt" data-act="seh">Zuschauen</button>' : ''}` : '<button class="btn" data-act="start">Nochmal</button>'}<button class="btn alt" data-act="menu">Zur Lobby</button></div></div>`
    );
  }

  function person(n, c, o = {}) {
    return {
      n, c, x: 0, y: 0, z: 0, a: rnd(0, TAU), hp: 100, sh: 0, w: [null, null, null], i: 0, cd: 0, rel: 0, wood: 20,
      bcd: 0, walk: rnd(0, 9), hit: 0, k: 0, chop: 0, hop: 0, cl: 0, sd: 0, air: 0, grace: 0, ruhe: 9, kx: 0, ky: 0,
      tm: -1, lx: 0, ly: 0, hal: 0, ho: 0, duck: false, puste: GANG.ausdauer, kl: null, ...o,
    };
  }
  const kopf = () => ({
    tk: rnd(0, 0.4), go: null, tg: null, re: 1, wc: 0, side: Math.random() < 0.5 ? 1 : -1, st: 0, n: 0, auf: 0, err: 0,
  });
  function wache(x, y) {
    const e = person('Wache', ['#7340e6', '#4a21a8', '#ffd21f'], {
      npc: true, wache: true, x, y, post: { x, y }, b: kopf(), hp: 80,
      w: [give(pick(['sturm', 'pistole']), 1), null, null],
    });
    e.z = H(x, y);
    return e;
  }
  function koenig(hp) {
    const B = g.I.burg.home;
    return person('RxttenKoenig', ['#3a2a86', '#1c1150', '#ffd21f'], {
      boss: true, npc: true, x: B.x, y: B.y, z: H(B.x, B.y), a: B.a, hp, hpM: hp, sh: 100, shM: 100,
      w: [give('koenig', 5), null, null],
      q: { on: false, ph: 1, tg: null, tk: 0, wut: 0, act: null, at: 0, cd: 1, sc: 0, bc: 2, rc: 3, weg: 0, side: 1 },
    });
  }
  /* Neue Runde auf der Insel I: Flugroute und erster Kreis. Alles auf der Insel bekommt eine Nummer, damit Server und
     Browser dasselbe meinen. */
  const dick = (e, b, schmal) => (e.boss ? 33 : schmal ? 15 : 19) + (b.gross ? 6 : 0);
  /* Was in 2D und 3D wirklich verschieden ist. Alles andere steht einmal und fragt g.raum. Jede Runde beginnt mit
     dieser Fassung, fn3r.js tauscht sie gegen die mit Höhe aus. z ist immer eine Höhe in Stufen. */
  const flach = {
    oben: H, // so hoch liegt etwas, das bei (x, y) auf dem Boden landet
    /* ---------- Bewegung ---------- */
    geh: walk, // ein Schritt zu Fuß, der letzte Wert heißt springen. Liefert das Hindernis im Weg
    springt: () => false, // soll der Computer e jetzt springen?
    landen, // nach dem Absprung am Boden ankommen
    inDerLuft: () => false, // springt e gerade über etwas hinweg?
    tief: () => true, // ist e so tief unten, dass die Lava o brennt?
    /* Rückstoß: Steht e vor einer Kante, die zu hoch ist? Sonst schiebt heraus die Figur aus Hindernissen */
    kante: e => H(e.x, e.y) > e.z + EDGE,
    heraus(e) {
      shove(e);
      stand(e);
    },
    /* ---------- Schüsse ---------- */
    sicht: sicht2, // freie Schusslinie von a nach b?
    muendung: e => e.z, // Höhe, in der die Kugel startet
    ring: e => e.z, // Höhe, in der der Kugelring des Königs fliegt
    streu: () => 0, // Streuung nach oben und unten
    sende() {}, // eigenen Schuss an den Server melden, das setzt im Browser der Online-Teil ein
    neige() {}, // die Waffe beim Zielen heben oder senken
    haelt: (o, x, y) => !o.low && hitBox(o, x, y, 1), // hält das Hindernis o hier eine Kugel auf?
    imBoden: () => false, // liegt die Stelle im Gelände?
    /* Hält das Gelände die Kugel b auf? Von unten fliegt sie noch REACH über eine Kante. weg: so weit kam sie
       gerade */
    erde(b, weg) {
      if (H(b.x, b.y) > b.z + EDGE) return (b.up += weg) > REACH;
      b.up = 0;
      return false;
    },
    // Ist die Figur e getroffen? q ist der Abstand zur Kugel im Quadrat. Geduckt ist sie schmaler
    trifft: (b, e, q) => q < dick(e, b, e.down || geduckt(e)) ** 2,
    // Von einer höheren Stufe aus gibt es mehr Schaden
    wunde: (b, e) => hurt(e, b.d, b.o, b.x, b.y, b.z > e.z + EDGE),
  };
  function runde(I, lv, a = rnd(0, TAU), q = rnd(-600, 600)) {
    g = {
      raum: flach,
      I, lv, mode: 'fly', tg: 1, teams: [], bul: [], fx: [], txt: [], zone: [], all: [], npc: [], men: [], time: 0,
      red: 0, shake: 0, tempo: 0.3, big: false, loc: '', locT: 0, wb: 0, wa: 0, nr: 0,
      fly: { t: 0, a, ox: -Math.sin(a) * q, oy: Math.cos(a) * q }, plane: { x: 0, y: 0, a },
      st: { x: 0, y: 0, r: R0, wait: STORM[0][0] + 9, ph: 0 }, cam: { x: 0, y: 0, s: fitS },
    };
    for (const l of [I.ob, I.items, I.chests]) for (const o of l) o.id = g.nr++;
  }
  /* Teams auffüllen und Gegner verteilen. Die Teams der Menschen stehen schon in g.teams, fuell sagt, welche davon
     Computer dazubekommen.
     Gegnerteams sind immer voll. Ein Gegnerteam landet zusammen bei einer Truhe, Computer im Team eines Menschen
     springen mit ihm. */
  function aufstellen(fuell, N = ALLE, hp = 560 * g.lv.boss) {
    const a = g.fly.a,
      k = g.tg,
      ziel = g.I.chests.filter(c => !c.burg),
      namen = NAMES.slice();
    for (const l of [ziel, namen])
      for (let i = l.length - 1; i; i--) {
        const j = irnd(0, i);
        [l[i], l[j]] = [l[j], l[i]];
      }
    let n = 0;
    const bot = o => {
      const i = n++;
      return person(namen[i % namen.length], COL[(i % 11) + 1], {
        f: (i % 11) + 1, b: kopf(), wait: true, sh: Math.random() < 0.4 ? 50 : 0, rdy: rnd(6, 16), up: rnd(38, 60),
        ...o,
      });
    };
    for (const T of g.teams.slice()) {
      if (!fuell[T.id]) continue;
      const L = T.ms.find(m => m.mensch);
      while (T.ms.length < k) {
        const e = bot({ folgt: L, jump: 1e9, tm: T.id });
        T.ms.push(e);
        g.all.push(e);
      }
    }
    for (let t = g.teams.length, z = 0, zahl = Math.max(t + 1, Math.floor(N / k)); t < zahl; t++, z++) {
      const c = ziel[z % ziel.length],
        J = (clamp(c.x * Math.cos(a) + c.y * Math.sin(a), -2550, 2550) + 3650) / 640 + rnd(-0.25, 0.25),
        ms = [];
      for (let i = 0; i < k; i++)
        ms.push(bot({ ziel: { x: c.x + rnd(-110, 110), y: c.y + rnd(-110, 110) }, jump: J + i * 0.12 }));
      team(ms);
      g.all.push(...ms);
    }
    hofstaat(hp);
    nextZone();
  }
  function hofstaat(hp) {
    g.boss = koenig(hp);
    g.npc = [g.boss, ...g.I.burg.post.map(p => wache(...p))];
    g.men = [...g.all, ...g.npc];
    g.men.forEach((e, i) => (e.id = i));
  }
  function start(d) {
    if (d) {
      if (!beitritt(d)) return;
    } else {
      runde(island(), LV[S.lvl.fn]);
      g.tg = modus();
      g.p = person('Du', COL[0], { mensch: true });
      g.all = [g.p];
      team([g.p]);
      aufstellen([S.fnF !== false]);
      if (window.Konto) Konto.start('fn');
    }
    mini = big = luft = null;
    stick = aimT = null;
    fire = klick = false;
    mouse.on = false;
    leer();
    A.t = 0;
    A.b = 2;
    $('hud').classList.remove('karte', 'seh');
    put('fnSeh', '');
    say(ST.touch ? 'Tipp auf „Abspringen“' : 'Leertaste: abspringen', 4000);
    $('fnGo').hidden = false;
    bar();
  }
  /* Neuer Kreis: immer im alten, auf Land, und die ersten beiden lassen die Königsburg stehen */
  function nextZone() {
    const s = g.st, r = STORM[s.ph][2], B = g.I.burg;
    s.nr = r;
    for (let i = 0; i < 260; i++) {
      const [x, y] = off(
        s.x,
        s.y,
        rnd(0, TAU),
        Math.sqrt(Math.random()) * Math.max(0, Math.min(s.r, 2900) - r) * (s.ph ? 0.92 : 1)
      );
      if (
        (i < 200 && s.ph < 2 && Math.hypot(B.x - x, B.y - y) > r - (s.ph ? 300 : 550)) ||
        !inside(x, y, r > 400 ? 0.8 : 0.86) ||
        (r < 300 && i < 200 && (wet(x, y) || at(x, y).some(o => o.t !== 'tree' && hitBox(o, x, y, 46))))
      )
        continue;
      s.nx = x;
      s.ny = y;
      return;
    }
    s.nx = s.x;
    s.ny = s.y;
  }
  /* Der Kreis wartet, dann zieht er sich zusammen. Online kommt der nächste vom Server. */
  function kreis(dt) {
    const s = g.st;
    if (s.ph >= STORM.length) return;
    if (s.wait > 0) {
      const v = Math.ceil(s.wait);
      s.wait -= dt;
      if (s.wait <= 0) {
        s.sh = STORM[s.ph][1];
        s.ox = s.x;
        s.oy = s.y;
        s.or = s.r;
        melde('sturm');
      } else if (v <= 3 && Math.ceil(s.wait) < v) melde('gleich');
    } else {
      s.sh -= dt;
      const u = clamp(1 - s.sh / STORM[s.ph][1], 0, 1);
      s.x = lerp(s.ox, s.nx, u);
      s.y = lerp(s.oy, s.ny, u);
      s.r = lerp(s.or, s.nr, u);
      if (s.sh <= 0 && !g.on) {
        s.ph++;
        if (s.ph < STORM.length) {
          s.wait = STORM[s.ph][0];
          nextZone();
        }
        melde('st');
      }
    }
  }
  /* tempo regelt, wie hart sich die Gegner untereinander treffen: So leert sich die Insel gleichmäßig bis zum Finale */
  function storm(dt) {
    const s = g.st,
      n = g.all.filter(e => !e.dead).length - 2 - (g.all.length - 3) * (1 - Math.min(1, g.time / DAUER)) ** 1.3;
    g.tempo = n > 1 ? 0.6 : n > -1 ? 0.3 : 0.06;
    kreis(dt);
    if ((g.tick = (g.tick || 0) - dt) <= 0) {
      g.tick = 0.5;
      for (const e of g.all)
        if (!e.dead && !e.wait && !(e.air > 0) && Math.hypot(e.x - s.x, e.y - s.y) > s.r) {
          const d = SDMG[Math.min(6, s.ph + 1)] / 2;
          e.hp -= d;
          e.ruhe = 0;
          if (e.mensch) melde('zap', e, d);
          if (e.hp <= 0) {
            e.last = null;
            fall(e, null);
            if (g.mode === 'end') return;
          }
        }
    }
  }
  /* ---------- Bewegung: 2D (walk) und 3D (walk3) benutzen dieselben Bausteine, der Server prüft damit ---------- */
  /* e.hal ist die Haltung: 0 aufrecht, 1 Sprint, 2 geduckt, 3 rutscht. haltung sagt dazu 4: zieht sich gerade hoch.
     voll: beide Hände voll, also kein Schuss */
  const haltung = e => (e.kl ? 4 : e.hal),
    geduckt = e => e.hal === 2 || e.hal === 3,
    voll = e => haltung(e) === 1 || haltung(e) === 4;
  /* Anteil einer weichen Annäherung in dt. So sieht sie bei jeder Bildrate gleich aus */
  const nach = (k, dt) => 1 - Math.exp(-k * dt);
  /* e.ho folgt der Haltung weich, danach richten sich Bild und Kamera: -1 Sprint, 0 aufrecht, 1 geduckt, 2 rutscht */
  const weich = (e, dt) => {
    e.ho += ([0, -1, 1, 2, 0][haltung(e)] - e.ho) * nach(14, dt);
  };
  /* Ausdauer: Sprint und Rutschen kosten, sonst liefe man mit Rutschern ohne Pause weiter. Alles andere erholt */
  const kraft = (e, dt) => {
    e.puste =
      e.hal === 1 || e.hal === 3
        ? e.puste - dt
        : Math.min(GANG.ausdauer, e.puste + (dt * GANG.ausdauer) / GANG.erholung);
  };
  /* Was ein Mensch gerade tut: Aus Laufrichtung und Tasten werden Haltung, Richtung und Tempo für walk und walk3. eil:
     will sprinten, ziel: zielt genau. Wer geduckt sein will, hat e.duck. */
  function gang(e, x, y, eil, ziel, dt) {
    const G = GANG,
      m = Math.hypot(x, y),
      K = e.crown ? G.krone : 1,
      luft = e.gr === false,
      vor = m > 0.1 ? (x * Math.cos(e.a) + y * Math.sin(e.a)) / m : 0;
    if (e.down) {
      e.hal = 0;
      e.duck = false;
      return [x, y, KRIECH];
    }
    kraft(e, dt);
    if (e.puste <= 0) e.matt = true;
    else if (e.puste >= G.matt) e.matt = false;
    if (e.hal === 1 && e.duck && !luft) {
      e.hal = 3;
      e.rv = G.rutsch;
      e.ra = Math.atan2(e.ly, e.lx);
      e.zr = e.z;
      e.slow = false;
      melde('rutscht', e);
    }
    if (e.hal === 3) {
      const r = e.rv;
      e.rv = Math.min(G.rutsch, r - ((G.rutsch - G.rutschEnde) / G.rutschZeit) * dt + (e.zr - e.z) * G.berg);
      e.zr = e.z;
      if (e.duck && !e.slow && e.rv > G.rutschEnde) {
        // lenken geht beim Rutschen nur wenig
        if (m > 0.1) e.ra = turn(e.ra, Math.atan2(y, x), dt * 1.6);
        return [Math.cos(e.ra), Math.sin(e.ra), ((r + e.rv) / 2) * K];
      }
    }
    if (eil && !ziel && !e.matt && vor > 0.5) {
      e.hal = 1;
      if (!luft) e.duck = false;
    } else e.hal = e.duck ? 2 : 0;
    return [
      x, y,
      (e.hal === 1 ? G.sprint : Math.min(e.hal ? G.duck : G.lauf, ziel ? G.ziel : G.lauf)) *
        K *
        (1 - (1 - G.zurueck) * clamp(-vor * 1.4, 0, 1)),
    ];
  }
  /* Das Tempo (lx, ly) geht dem Wunsch (x, y) mal v nach: auf dem Boden schnell, in der Luft nur zum Teil, und ohne
     Wunsch fliegt man dort einfach weiter.
     Zurück kommt der Weg in dt, genau ausgerechnet, also bei jeder Bildrate derselbe. Nach den Zeiten aus GANG sind 95
     Prozent erreicht. */
  function schwung(e, x, y, v, dt) {
    const G = GANG,
      m = Math.hypot(x, y),
      will = m > 0.1,
      luft = e.gr === false,
      k = will ? (v * (e.wet ? G.nass : 1)) / Math.max(1, m) : 0,
      X = x * k,
      Y = y * k;
    if (luft && !will) return [e.lx * dt, e.ly * dt];
    const T = (will ? G.an : G.aus) / 3 / (luft ? G.luft : 1), q = Math.exp(-dt / T), u = e.lx - X, w = e.ly - Y;
    e.lx = X + u * q;
    e.ly = Y + w * q;
    if (!will && Math.hypot(e.lx, e.ly) < 9) e.lx = e.ly = 0;
    return [X * dt + u * T * (1 - q), Y * dt + w * T * (1 - q)];
  }
  /* Hochziehen an einer Kante: Der Weg nach (x, y, z) steht in e.kl. zieh läuft ihn weich ab, erst hinauf, dann nach
     vorn, und gibt zurück, was von dt danach übrig ist. Wer sich umdreht, lässt los */
  function hinauf(e, x, y, z, je, dt) {
    const d = Math.hypot(x - e.x, y - e.y) || 1;
    melde('klettert', e);
    e.kl = {
      x: e.x, y: e.y, z: e.z, X: x, Y: y, Z: z, ux: (x - e.x) / d, uy: (y - e.y) / d, t: dt,
      T: je * Math.max(1, z - e.z),
    };
  }
  const kehrt = (e, x, y) => x * e.kl.ux + y * e.kl.uy < -0.3 * Math.max(0.3, Math.hypot(x, y));
  function zieh(e, dt) {
    const k = e.kl,
      s = q => {
        q = clamp(q, 0, 1);
        return q * q * (3 - 2 * q);
      };
    k.t += dt;
    const u = k.t / k.T, w = s((u - 0.65) / 0.35);
    e.x = lerp(k.x, k.X, w);
    e.y = lerp(k.y, k.Y, w);
    e.z = lerp(k.z, k.Z, s(u / 0.65));
    if (u < 1) return 0;
    e.kl = null;
    return Math.max(1e-6, k.t - k.T);
  }
  /* Nach q Einheiten Weg: ein Schritt mit Ton, im Sprint und beim Rutschen auch mit Staub */
  function tritt(e, q) {
    const r = e.hal === 3;
    e.walk += q / GANG.lauf;
    if ((e.sd += q) <= (e.boss ? 60 : r ? 20 : 46)) return;
    e.sd = 0;
    melde('tritt', e, r);
  }
  const fallSchaden = h => (h > GANG.fallAb ? GANG.fall + (h - GANG.fallAb) * GANG.fallJe : 0);
  /* Haltung einer Figur, die der Server meldet */
  const stellt = (e, h) => {
    if (h !== e.hal) {
      if (h === 3) melde('rutscht', e);
      else if (h === 4) melde('klettert', e);
    }
    e.hal = h;
  };
  /* Laufen in 2D: hinauf muss man klettern (Rampen gehen ohne), hinunter springt man einfach */
  function walk(e, x, y, v, dt) {
    e.mv = Math.hypot(x, y) > 0.1;
    e.slow = false;
    if (e.kl) {
      if (kehrt(e, x, y)) {
        e.kl = null;
        e.lx = e.ly = 0;
      } else if (!(dt = zieh(e, dt))) return null;
      stand(e);
    }
    const [dx, dy] = schwung(e, x, y, v, dt), s = Math.hypot(dx, dy), px = e.x, py = e.y;
    if (!s) return null;
    if (H(px + dx, py + dy) > e.z + EDGE) {
      const X = px + dx + (dx / s) * 8, Y = py + dy + (dy / s) * 8;
      if (x * dx + y * dy > 0 && e.mv) hinauf(e, X, Y, Math.max(H(X, Y), H(px + dx, py + dy)), GANG.klettern, dt);
      else e.lx = e.ly = 0;
      return null;
    }
    e.x += dx;
    e.y += dy;
    const b = shove(e);
    stand(e);
    const q = Math.hypot(e.x - px, e.y - py);
    e.slow = q < s * 0.35;
    tritt(e, q);
    return b;
  }
  function stand(e) {
    const z = H(e.x, e.y), n = wet(e.x, e.y);
    if (Math.abs(z - e.z) > EDGE) {
      e.hop = 0.3;
      if (z < e.z) melde('landet', e);
    }
    e.z = z;
    if (n && !e.wet) melde('platscht', e);
    e.wet = n;
  }
  const turn = (a, b, m) => a + clamp(((((b - a) % TAU) + TAU * 1.5) % TAU) - Math.PI, -m, m);
  /* Zielen mit Vorhalt */
  const zielen = (e, tg, v, err, k, dt) => {
    const d = dist(e, tg), l = (d / v) * 0.6;
    e.a = turn(e.a, Math.atan2(tg.y - e.y + (tg.vy || 0) * l, tg.x - e.x + (tg.vx || 0) * l) + err, dt * k);
    g.raum.neige(e, tg, d, l, err, dt * k);
  };
  /* Gegner: looten, herumziehen, kämpfen, vor dem Sturm weglaufen. Wachen (mit post) bleiben an ihrem Platz. */
  function bot(e, dt) {
    const b = e.b, s = g.st, W = e.w[e.i], K = W && WP[W.k], P = e.post, B = g.I.burg;
    b.tk -= dt;
    b.wc -= dt;
    b.st -= dt;
    b.auf -= dt;
    e.hilft = null;
    if (e.down) {
      kriechen(e, dt);
      return;
    }
    if (!P) {
      if ((e.rdy -= dt) <= 0 && !W) e.w[0] = loot(0, 3);
      if (W && (e.up -= dt) <= 0) {
        e.up = rnd(34, 55);
        W.r = Math.min(4, W.r + 1);
        e.sh = Math.min(100, e.sh + 35);
      }
    }
    const T = !P && g.tg > 1 && e.tm >= 0 ? g.teams[e.tm] : null, L = T && fuehrer(T);
    if (b.tk <= 0) {
      b.tk = rnd(0.16, 0.3);
      // nie alle auf einen Menschen
      let best = null,
        bd = P ? 390 : g.lv.see;
      const voll = p => g.all.filter(o => o.b && !o.dead && o !== e && o.b.tg === p).length >= (g.lv === LV[2] ? 3 : 2);
      // im Team eines Menschen hilft man auch gegen den König
      const ziele = T && T.mensch && g.boss.q.on ? [...g.all, ...g.npc] : g.all;
      for (const o of ziele) {
        if (
          o === e ||
          o.dead ||
          o.wait ||
          o.air > 0 ||
          freund(e, o) ||
          (o.mensch && (P ? o.grace > 8 : o.grace > 0 || voll(o)))
        )
          continue;
        const d = dist(e, o) * (o.down ? 1.6 : 1);
        if (d < bd && g.raum.sicht(e, o)) {
          best = o;
          bd = d;
        }
      }
      if (!best && b.auf > 0 && b.tg && !b.tg.dead && !freund(e, b.tg) && dist(e, b.tg) < 700 && g.raum.sicht(e, b.tg))
        best = b.tg;
      if (best && best !== b.tg) b.re = g.lv.re * rnd(0.7, 1.4) + (P ? 0.35 : 0);
      b.tg = best;
      // Menschen holt man auch von weiter her
      let hilf = null,
        hd = 900;
      if (T)
        for (const m of T.ms)
          if (m !== e && m.down && !m.dead && (!best || bd > (m.mensch ? 240 : 380))) {
            const d = dist(e, m) * (m.mensch ? 0.6 : 1);
            if (d < hd) {
              hd = d;
              hilf = m;
            }
          }
      const raus = Math.hypot(e.x - s.nx, e.y - s.ny) > Math.max(20, s.nr * 0.82) && (s.wait < 9 || !(s.wait > 0)),
        nass = Math.hypot(e.x - s.x, e.y - s.y) > s.r - 30;
      const rund = () => {
        const want = K.p ? 110 : W.k === 'fern' ? 360 : 210, a = Math.atan2(e.y - best.y, e.x - best.x) + b.side * 0.7;
        if (Math.random() < 0.08) b.side *= -1;
        const [x, y] = off(best.x, best.y, a, want);
        return { x, y };
      };
      if (P) {
        b.go = P;
        if (best) {
          b.go = rund();
          const d = dist(b.go, P);
          if (d > 190) b.go = { x: P.x + ((b.go.x - P.x) / d) * 190, y: P.y + ((b.go.y - P.y) / d) * 190 };
        }
        b.goT = 'post';
      } else if (hilf) {
        b.go = hilf;
        b.goT = 'hilfe';
      } else if (b.goT === 'umweg' && b.st > -1.6) {
      } else if (b.n > 4) {
        b.n = 0;
        const [x, y] = off(e.x, e.y, rnd(0, TAU), 340);
        b.go = { x, y };
        b.goT = 'umweg';
        b.st = 0;
      } else if (nass || (raus && (!best || Math.random() < 0.5))) {
        if (!b.go || b.goT !== 'zone') {
          const [x, y] = off(s.nx, s.ny, rnd(0, TAU), s.nr * 0.55);
          b.go = { x, y };
          b.goT = 'zone';
        }
      } else if (best && K) {
        b.go = rund();
        b.goT = 'fight';
      } else if (L && L !== e) {
        // beim Anführer bleiben
        if (b.goT !== 'team' || dist(b.go, L) > 240 || Math.random() < 0.02) {
          const [x, y] = off(L.x, L.y, rnd(0, TAU), rnd(60, 160));
          b.go = { x, y };
          b.goT = 'team';
        }
      } else if (
        !b.go ||
        b.goT === 'fight' ||
        b.goT === 'umweg' ||
        b.goT === 'hilfe' ||
        b.goT === 'team' ||
        Math.hypot(b.go.x - e.x, b.go.y - e.y) < 46
      ) {
        /* Aus ein paar Zielen das nächste nehmen, um die Königsburg einen Bogen machen */
        let bd = 1e9;
        for (let i = 0; i < 5; i++) {
          const o = i < 3 ? pick(g.I.poi) : null,
            [x, y] = o
              ? off(o.x, o.y, rnd(0, TAU), o.R * 0.6)
              : off(s.nx, s.ny, rnd(0, TAU), Math.sqrt(Math.random()) * Math.min(s.nr || 60, 2200) * 0.85),
            d = Math.hypot(x - e.x, y - e.y);
          if (
            d > 90 &&
            d < bd &&
            Math.hypot(x - s.nx, y - s.ny) < Math.max(60, s.nr * 0.9) &&
            inside(x, y, 0.9) &&
            Math.hypot(x - B.x, y - B.y) > B.R + 40
          ) {
            bd = d;
            b.go = { x, y };
          }
        }
        if (bd > 1e8) {
          const [x, y] = off(s.nx, s.ny, rnd(0, TAU), (s.nr || 60) * 0.5);
          b.go = { x, y };
        }
        b.goT = 'roam';
      }
    }
    let dx = b.go ? b.go.x - e.x : 0, dy = b.go ? b.go.y - e.y : 0;
    const m = Math.hypot(dx, dy), tg = b.tg;
    // aufhelfen: stehen bleiben, nicht schießen
    if (b.goT === 'hilfe' && b.go.down && !b.go.dead && m < 52 && helfbar(e, b.go)) {
      e.hilft = b.go;
      e.a = turn(e.a, Math.atan2(dy, dx), dt * 5);
      g.raum.geh(e, 0, 0, 0, dt);
      return;
    }
    const hopp = g.raum.springt(e, dt);
    e.klemm = null; // das Hindernis, das ihn gerade aufhält
    if (m > 14) {
      dx /= m;
      dy /= m;
      if (b.st > 0) {
        const c = Math.cos(b.sa), q = Math.sin(b.sa);
        [dx, dy] = [dx * c - dy * q, dx * q + dy * c];
      }
      const o = g.raum.geh(
        e,
        dx,
        dy,
        b.goT === 'roam' ? 128 : (b.goT === 'team' && m > 420) || b.goT === 'hilfe' ? 196 : 162,
        dt,
        hopp
      );
      if (!e.slow) b.n = Math.max(0, b.n - dt * 0.8);
      else {
        e.klemm = o;
        if (o && o.t === 'wall' && ((o.z = 0.1), (o.hp -= 150 * dt)) <= 0) bruch(o);
        if (b.st <= 0) {
          const s = o ? Math.sign(dx * (e.y - o.y) - dy * (e.x - o.x)) || 1 : b.side;
          b.st = 0.5;
          b.n++;
          b.sa = (b.n > 3 ? -s : s) * 1.35;
        }
      }
    } else g.raum.geh(e, 0, 0, 0, dt, hopp);
    if (tg && !tg.dead) {
      b.err = b.err * 0.96 + rnd(-1, 1) * g.lv.err * 0.26;
      zielen(e, tg, K ? K.v : 900, b.err, 6, dt);
      if ((b.re -= dt) <= 0 && K && dist(e, tg) < K.rng * 0.95) {
        shoot(e);
        if (Math.random() < dt * (P ? 2.4 : 1.1)) b.re = P ? rnd(0.5, 1.2) : rnd(0.25, 0.7);
      }
    } else {
      if (e.mv) e.a = turn(e.a, Math.atan2(dy, dx), dt * 5);
      e.pt = (e.pt || 0) * (1 - Math.min(1, dt * 3));
    }
  }
  /* Am Boden: zum nächsten Mitspieler kriechen, der noch steht */
  function kriechen(e, dt) {
    let z = null, zd = 1e9;
    for (const m of g.teams[e.tm].ms)
      if (m !== e && steht(m) && !m.wait && !(m.air > 0)) {
        const d = dist(e, m);
        if (d < zd) {
          zd = d;
          z = m;
        }
      }
    if (z && zd > 46) {
      g.raum.geh(e, z.x - e.x, z.y - e.y, KRIECH, dt);
      e.a = turn(e.a, Math.atan2(z.y - e.y, z.x - e.x), dt * 4);
    } else g.raum.geh(e, 0, 0, 0, dt);
  }

  /* RxttenKoenig: wacht auf, wenn man ihm zu nahe kommt, und verlässt seine Burg nicht.
     Feuerstöße, Stampfer aus der Nähe, Blitze auch über Mauern. Ab halbem Leben wütend, mit Verstärkung und Kugelring. */
  function king(e, dt) {
    const q = e.q, B = g.I.burg, wild = q.ph === 2;
    for (const k of ['wut', 'cd', 'sc', 'bc', 'rc']) q[k] -= dt;
    e.ruhe += dt;
    if ((q.tk -= dt) <= 0) {
      q.tk = 0.18;
      let tg = null, bd = 1e9;
      for (const o of g.all) {
        const p = o.mensch;
        if (o.dead || o.wait || o.air > 0 || (p && o.grace > 8)) continue;
        const r = Math.hypot(o.x - B.x, o.y - B.y), d = dist(o, e) * (p ? 0.5 : 1);
        if ((r < (p ? (q.tg === o ? 560 : 400) : 230) || (o === e.last && q.wut > 0 && r < 1000)) && d < bd) {
          tg = o;
          bd = d;
        }
      }
      q.tg = tg;
      if (tg && tg.mensch) {
        q.weg = 0;
        if (!q.on) {
          q.on = true;
          q.cd = Math.max(q.cd, 1.1);
          melde('wach', e);
        }
      }
    }
    if (q.on && !(q.tg && q.tg.mensch) && (q.weg += dt) > 3.5) {
      q.on = false;
      q.act = null;
    }
    const tg = q.tg;
    if (!tg) {
      if (e.ruhe > 4) {
        e.sh = Math.min(e.shM, e.sh + 25 * dt);
        e.hp = Math.min(wild ? e.hpM / 2 : e.hpM, e.hp + 9 * dt);
      }
      const dx = B.home.x - e.x, dy = B.home.y - e.y;
      if (Math.hypot(dx, dy) > 16) g.raum.geh(e, dx, dy, 110, dt);
      else {
        e.a = turn(e.a, B.home.a, dt * 3);
        g.raum.geh(e, 0, 0, 0, dt);
      }
      e.pt = 0;
      return;
    }
    const d = dist(e, tg), see = g.raum.sicht(e, tg);
    if (q.act !== 'stampf' && q.act !== 'ring') {
      // im Hof umkreisen
      if (Math.random() < dt * 0.5) q.side *= -1;
      let [x, y] = off(tg.x, tg.y, Math.atan2(e.y - tg.y, e.x - tg.x) + q.side * 0.5, wild ? 150 : 200);
      const r = Math.hypot(x - B.x, y - B.y);
      if (r > 165) {
        x = B.x + ((x - B.x) / r) * 165;
        y = B.y + ((y - B.y) / r) * 165;
      }
      const dx = x - e.x, dy = y - e.y;
      if (Math.hypot(dx, dy) > 18) {
        const b = g.raum.geh(e, dx, dy, wild ? 172 : 128, dt);
        if (b && b.t === 'wall') bruch(b);
        else if (e.slow) q.side *= -1;
      } else g.raum.geh(e, 0, 0, 0, dt);
    } else g.raum.geh(e, 0, 0, 0, dt);
    zielen(e, tg, WP.koenig.v, Math.sin(t * 2.3) * (0.055 + g.lv.err * 0.5), wild ? 6 : 4.5, dt);
    if (q.act === 'salve') {
      q.at -= dt;
      if (see) shoot(e);
      if (q.at <= 0) {
        q.act = null;
        q.cd = rnd(0.6, 1) * (wild ? 0.7 : 1);
      }
    } else if (q.act === 'stampf') {
      if ((q.at -= dt) <= 0) {
        q.act = null;
        q.cd = 0.7;
      }
    } else if (q.act === 'ring') {
      if ((q.at -= dt) <= 0) {
        q.act = null;
        q.cd = 0.8;
        kranz(e, rnd(0, TAU));
      }
    } else if (q.cd <= 0) {
      if (d < 165 && q.sc <= 0) {
        q.act = 'stampf';
        q.at = 0.8;
        q.sc = wild ? 4 : 5.5;
        drohe(e, 0.8, [{ k: 'stampf', x: e.x, y: e.y, r: 172, l: 0.8, m: 0.8, d: 52 * g.lv.dmg, by: e }]);
      } else if (wild && q.rc <= 0 && d < 520) {
        q.act = 'ring';
        q.at = 0.65;
        q.rc = 5.5;
        drohe(e, 0.65, []);
      } else if (q.bc <= 0 && (!see || d > 430 || Math.random() < 0.5)) {
        q.bc = wild ? 3 : 4.4;
        q.cd = 0.7;
        drohe(
          e,
          0.9,
          [...Array(wild ? 5 : 3)].map((_, i) => {
            const l = 0.95 + i * 0.22,
              [x, y] = i
                ? off(tg.x + (tg.vx || 0) * l * 0.7, tg.y + (tg.vy || 0) * l * 0.7, rnd(0, TAU), rnd(0, 95))
                : [tg.x, tg.y];
            return { k: 'blitz', x, y, r: 64, l, m: l, d: 45 * g.lv.dmg, by: e };
          })
        );
      } else if (see && d < WP.koenig.rng) {
        q.act = 'salve';
        q.at = rnd(0.45, 0.7) * (wild ? 1.25 : 1);
      } else q.cd = 0.2;
    }
  }
  /* Angekündigter Angriff: Kreise am Boden, ohne Kreise ist es der Kugelring */
  function drohe(e, d, zs) {
    g.zone.push(...zs);
    melde('zo', e, d, zs);
  }
  function kranz(e, a0) {
    for (let i = 0; i < 16; i++) {
      const a = a0 + (i / 16) * TAU, [x, y] = off(e.x, e.y, a, 44);
      g.bul.push({
        x, y, z: g.raum.ring(e), up: 0, vx: Math.cos(a) * 400, vy: Math.sin(a) * 400, vz: 0, l: 620, d: 26 * g.lv.dmg,
        o: e, c: '#ffd21f', f: 0, k: 1, gross: 1,
      });
    }
    melde('kranz', e, a0);
  }
  function zorn(e) {
    const q = e.q, B = g.I.burg.home;
    q.act = null;
    q.cd = 1.2;
    q.rc = 1.4;
    e.sh += 60;
    wut(
      e,
      [-1, 1].map(k => wache(...off(B.x, B.y, B.a + k * 1.5, 96)))
    );
  }
  /* Ab halbem Leben: zwei neue Wachen kommen dazu */
  function wut(e, neu) {
    e.q.ph = 2;
    for (const n of neu) {
      n.id = g.men.length;
      g.npc.push(n);
      g.men.push(n);
    }
    melde('wut', e, neu);
  }
  /* Boss besiegt: Beute, offene Schatztruhe, die Wachen geben auf */
  function sieg(e, by) {
    g.zone = [];
    e.q.on = false;
    g.I.chests.find(c => c.king).lock = 0;
    const wa = g.npc.filter(n => n.wache && !n.dead);
    for (const n of wa) n.dead = true;
    if (!g.on) {
      drop(e.x, e.y, { k: 'w', w: give('koenig', 5) }, 24);
      drop(e.x, e.y, { k: 'kr' }, 50);
      for (const o of [{ k: 'sh', big: 1 }, { k: 'sh', big: 1 }, { k: 'hp', big: 1 }, { k: 'wd', big: 1 }])
        drop(e.x, e.y, o, rnd(60, 86));
    }
    melde('sieg', e, by, wa);
  }
  /* Angekündigter Einschlag (Stampfer oder Blitz) */
  function knall(z) {
    const st = z.k === 'stampf';
    if (!g.on) {
      for (const e of g.all) {
        if (e.dead || e.wait || e.air > 0) continue;
        const d = Math.hypot(e.x - z.x, e.y - z.y);
        if (d < z.r + 10) {
          if (st && g.raum.inDerLuft(e)) continue;
          if (st) {
            const a = Math.atan2(e.y - z.y, e.x - z.x), x = Math.cos(a) * 560, y = Math.sin(a) * 560;
            // auf dem Server bewegt sich ein Mensch selbst
            if (funk && e.mensch) funk('stoss', e, x, y);
            else {
              e.kx = x;
              e.ky = y;
            }
          }
          hurt(e, z.d * (1 - (d / (z.r + 10)) * 0.4), z.by);
        }
      }
      for (const o of g.I.ob.filter(o => o.t === 'wall' && Math.hypot(o.x - z.x, o.y - z.y) < z.r + 20)) bruch(o);
    }
    melde('knall', z);
  }

  const auto = () => {
    const W = g.p.w[g.p.i];
    let b = null, bd = W ? Math.min(WP[W.k].rng, (Math.max(w, h) / sc) * 0.62) : 0;
    for (const e of g.men)
      if (e !== g.p && !e.dead && !e.wait && !(e.air > 0) && !freund(e, g.p)) {
        const d = dist(e, g.p) * (e.down ? 1.5 : 1);
        if (d < bd && g.raum.sicht(g.p, e)) {
          b = e;
          bd = d;
        }
      }
    return b;
  };
  /* Höhe, in der eine Truhe oder ein Gegenstand liegt. Sie bleibt für die ganze Runde gleich */
  const liegt = o => o.z3 ?? (o.z3 = g.raum.oben(o.x, o.y)),
    // Beute und Truhen erreicht man nur auf etwa gleicher Höhe, nicht über eine Kante hinweg
    greifbar = (p, o) => Math.abs(liegt(o) - p.z) < 0.9;
  /* Sachen am Boden einsammeln. Zurück kommt die Waffe, gegen die man tauschen könnte. Online sucht der Browser nur
     danach. */
  function pickup(p) {
    const I = g.I;
    let offer = null, weg = false;
    for (const o of I.items) {
      if (o.z > 0 || dist(o, p) > (o.big || o.k === 'kr' ? 42 : 34) || !greifbar(p, o) || (g.on && o.k !== 'w'))
        continue;
      if (o.k === 'w') {
        const f = p.w.indexOf(null),
          same = p.w.findIndex(x => x && x.k === o.w.k && x.r < o.w.r);
        if (f < 0 && same < 0) {
          if (!offer || o.w.r > offer.w.r) offer = o;
          continue;
        }
        if (g.on) continue;
        if (f >= 0) {
          p.w[f] = o.w;
          if (!p.w[p.i] || o.w.r > 4) p.i = f;
        } else p.w[same] = o.w;
      } else if (o.k === 'kr') p.crown = true;
      else if (o.k === 'sh' && p.sh < 100) p.sh = Math.min(100, p.sh + (o.big ? 100 : 50));
      else if (o.k === 'hp' && p.hp < 100) p.hp = Math.min(100, p.hp + (o.big ? 100 : 45));
      else if (o.k === 'wd' && p.wood < 200) p.wood = Math.min(200, p.wood + (o.big ? 100 : 30));
      else continue;
      o.gone = weg = true;
      melde('nimm', p, o);
    }
    if (weg) I.items = I.items.filter(o => !o.gone);
    return offer;
  }
  function angebot(o) {
    g.offer = o;
    const b = $('fnSwap');
    if (b) {
      const v = o ? `${WP[o.w.k].n} (${RN[o.w.r]}) nehmen` + (ST.touch ? '' : ' [E]') : '';
      b.hidden = !v;
      if (v) put('fnSwap', v);
    }
  }
  const tausch = (p, o) => {
    const old = p.w[p.i];
    p.w[p.i] = o.w;
    o.w = old;
    p.rel = 0;
    melde('it', o);
  };
  function swap() {
    if (!g || !g.offer) return;
    const p = g.p, o = g.offer;
    sfx.take(o.w.r);
    if (g.on) Netz.sag(['e']);
    else {
      tausch(p, o);
      bar();
    }
  }
  function waffe(i) {
    const p = g.p;
    if (p.i !== i) {
      sfx.click();
      if (g.on) Netz.sag(['i', i]);
    }
    p.i = i;
    p.rel = 0;
    bar();
  }
  const nachladen = () => {
    const p = g.p, r = p.rel;
    lade(p);
    if (g.on && p.rel > r) Netz.sag(['r']);
  };
  const bauen = () => {
    if (!g.on) wall(g.p);
    else if (g.p.wood >= 10) Netz.sag(['w', ...ort(g.p)]);
  };
  /* Truhe öffnen: in der Burg liegt Besseres, in der Schatztruhe das Beste */
  function oeffnen(c) {
    c.open = 1;
    melde('tu', c);
    if (g.on) return;
    if (c.king)
      for (const o of [
        { k: 'w', w: give('sturm', 4) }, { k: 'w', w: give(pick(['schrot', 'fern']), 4) }, { k: 'sh', big: 1 },
        { k: 'hp', big: 1 }, { k: 'wd', big: 1 },
      ])
        drop(c.x, c.y, o, rnd(44, 74));
    else {
      drop(c.x, c.y, { k: 'w', w: loot(c.burg ? 2 : 0) });
      drop(c.x, c.y, { k: 'sh' });
      drop(c.x, c.y, { k: Math.random() < 0.5 ? 'hp' : 'wd' });
    }
  }
  /* Wer kurz vor einer Truhe stehen bleibt, öffnet sie */
  function truhen(ps, dt) {
    for (const c of g.I.chests) {
      if (c.open) continue;
      const p = ps.find(p => dist(c, p) < (c.king ? 60 : 46) && greifbar(p, c));
      if (!p) {
        if (c.p > 0) c.p = Math.max(0, c.p - dt);
      } else if (c.lock) melde('zu', p, dt);
      else if (c.p < 1 && (c.p += dt / 0.55) >= 1) {
        p.truhen = (p.truhen || 0) + 1;
        if (g.on) c.p = 1;
        else oeffnen(c);
      }
    }
  }
  function jump() {
    if (!g || g.mode !== 'fly' || !g.plane) return;
    const p = g.p, P = g.plane;
    if (!inside(P.x, P.y, 1.02)) {
      say('Noch über dem Meer');
      return;
    }
    if (g.on) Netz.sag(['j']);
    ab(P.x, P.y);
    sfx.jump();
  }
  function ab(x, y) {
    const p = g.p;
    g.mode = 'fall';
    p.x = x;
    p.y = y;
    p.air = 4.2;
    p.ab = g.on ? Netz.zeit() : 0;
    $('fnGo').hidden = true;
    gross(false);
    say('Steuer deinen Landeplatz an', 2000);
  }
  function landen(e) {
    e.air = 0;
    e.lx = e.ly = 0;
    e.kl = null;
    for (let i = 0; i < 40 && shove(e); i++);
    e.z = H(e.x, e.y);
    e.wet = wet(e.x, e.y);
    e.hop = 0.3;
    melde('gelandet', e);
  }
  const stoss = (e, dt) => {
    if (!e.kx && !e.ky) return;
    const f = nach(7, dt), n = Math.ceil((Math.hypot(e.kx, e.ky) * f) / 70);
    e.kl = null;
    for (let i = 0; i < n; i++) {
      const px = e.x, py = e.y;
      e.x += (e.kx * f) / 7 / n;
      e.y += (e.ky * f) / 7 / n;
      if (g.raum.kante(e)) {
        e.x = px;
        e.y = py;
        e.kx = e.ky = 0;
        return;
      }
      g.raum.heraus(e, px, py);
    }
    e.kx *= 1 - f;
    e.ky *= 1 - f;
    if (Math.hypot(e.kx, e.ky) < 25) e.kx = e.ky = 0;
  };
  const takt = (e, dt) => {
    e.cd -= dt;
    e.bcd -= dt;
    e.hit -= dt;
    e.hop -= dt;
    if (e.rel > 0 && (e.rel -= dt) <= 0 && e.w[e.i]) e.w[e.i].m = WP[e.w[e.i].k].mag;
    stoss(e, dt);
  };
  /* Bäume, Holzstapel und Kisten geben Holz */
  const hart = b => b.t === 'tree' || b.t === 'rock' || b.s === 'holz' || b.s === 'kiste';
  function hacken(p, b) {
    melde('ho', p, b);
    if (g.on || b.t === 'rock') return;
    if (b.hp == null) b.hp = b.s === 'holz' ? 8 : 3;
    p.wood = Math.min(200, p.wood + 8);
    if (--b.hp <= 0) faellt(b);
  }
  function faellt(b) {
    del(g.I, b);
    melde('fa', b);
  }
  const lebt = e => !e.dead && !e.wait && !(e.air > 0);
  /* Flugzeug zieht durch, die Gegner springen über ihren Zielen ab */
  function flug(dt) {
    const f = g.fly;
    if (g.plane) {
      f.t = g.on ? Netz.zeit() - g.T0 : f.t + dt;
      const d = -3650 + f.t * 640;
      g.plane = d > 4200 ? null : { x: Math.cos(f.a) * d + f.ox, y: Math.sin(f.a) * d + f.oy, a: f.a };
    }
    for (const e of g.all) {
      const L = e.folgt;
      // Mitspieler springen kurz nach ihrem Menschen und landen bei ihm
      if (L && e.wait && e.jump > 1e8 && (!L.wait || L.dead || !g.plane)) {
        e.jump = f.t + rnd(0.15, 0.6);
        e.fx = rnd(-90, 90);
        e.fy = rnd(-90, 90);
      }
      if (L && e.jump < 1e8 && (e.wait || e.air > 0)) e.ziel = { x: L.x + e.fx, y: L.y + e.fy };
      if (!e.ziel) continue;
      if (e.wait && (f.t >= e.jump || !g.plane)) {
        const P = g.plane || e.ziel;
        e.wait = false;
        e.von = { x: P.x, y: P.y };
        e.x = P.x;
        e.y = P.y;
        e.dauer = e.air = clamp(dist(e.ziel, P) / 420, 2.4, 5.2);
      } else if (e.air > 0) {
        const u = clamp(1 - (e.air -= dt) / e.dauer, 0, 1);
        e.x = lerp(e.von.x, e.ziel.x, u);
        e.y = lerp(e.von.y, e.ziel.y, u);
        if (e.air <= 0) landen(e);
      }
    }
  }
  /* Am Fallschirm: steuern, aber nicht über die Insel hinaus */
  function gleiten(p, m, dt) {
    p.x += m.x * 420 * dt;
    p.y += m.y * 420 * dt;
    if (!inside(p.x, p.y)) {
      const a = Math.atan2(p.y, p.x), [x, y] = polar(a, g.I.cr(a) * 0.975);
      p.x = lerp(p.x, x, dt * 4);
      p.y = lerp(p.y, y, dt * 4);
    }
    if (m.x || m.y) p.a = turn(p.a, Math.atan2(m.y, m.x), dt * 5);
  }
  /* Gegner, König, Wachen und Sturm */
  function feinde(dt) {
    for (const e of g.men) {
      if (e.mensch || !lebt(e)) continue;
      takt(e, dt);
      e.boss ? king(e, dt) : bot(e, dt);
    }
    storm(dt);
    if (g.tg > 1) bluten(dt);
  }
  /* Kugeln fliegen in kleinen Schritten: erst Figuren, dann Hindernisse, dann Gelände */
  function kugeln(dt) {
    const R = g.raum;
    for (const b of g.bul) {
      const v = Math.hypot(b.vx, b.vy, b.vz * STUFE) * dt,
        n = Math.max(2, Math.ceil(v / 12)),
        x = (b.vx * dt) / n,
        y = (b.vy * dt) / n,
        z = (b.vz * dt) / n;
      for (let i = 0; i < n && !b.dead; i++) {
        b.x += x;
        b.y += y;
        b.z += z;
        if ((b.l -= v / n) <= 0) {
          b.dead = 1;
          break;
        }
        for (const e of g.men) {
          if (e === b.o || !lebt(e) || (b.o.npc && e.npc) || freund(e, b.o)) continue;
          let X = e.x - b.x, Y = e.y - b.y, Z = e.z;
          if (b.lag && Math.abs(X) < 140 && Math.abs(Y) < 140) {
            const [u, v, w] = damals(e, g.T - b.lag);
            X = u - b.x;
            Y = v - b.y;
            Z = w;
          }
          if (R.trifft(b, e, X * X + Y * Y, Z)) {
            b.dead = 1;
            if (!g.on) R.wunde(b, e, Z);
            break;
          }
        }
        if (b.dead) break;
        const o = at(b.x, b.y).find(o => R.haelt(o, b.x, b.y, b.z));
        if (o) {
          b.dead = 1;
          o.z = 0.1;
          melde('prallt', b);
          if (o.t === 'wall' && (o.hp -= b.d) <= 0 && !g.on) bruch(o);
          else if (Math.random() < 0.5) melde('splittert', o);
          break;
        }
        if (R.erde(b, v / n)) {
          b.dead = 1;
          melde('erde', b);
        }
      }
    }
    g.bul = g.bul.filter(b => !b.dead);
  }
  function umwelt(dt) {
    if (g.zone.length) {
      for (const z of g.zone) if ((z.l -= dt) <= 0 && g.mode !== 'end') knall(z);
      g.zone = g.zone.filter(z => z.l > 0);
    }
    for (const o of g.I.items) o.z -= dt;
    for (const o of g.I.ob) if (o.z > 0) o.z -= dt;
    kugeln(dt);
  }
  /* Eine Runde mit eigenem Spieler: so läuft sie im Browser */
  function update(dt) {
    t += dt;
    const p = g.p;
    g.red -= dt;
    g.shake = Math.max(0, g.shake - dt * 1.5);
    let m = dir();
    if (stick) {
      const x = stick.x - stick.ox, y = stick.y - stick.oy, q = Math.hypot(x, y);
      m = q > 8 ? { x: x / Math.max(q, 46), y: y / Math.max(q, 46) } : { x: 0, y: 0 };
    }
    flug(dt);
    if (g.mode === 'fly') {
      const P = g.plane;
      if (P) {
        const drin = inside(P.x, P.y, 0.86);
        g.cam = { x: 0, y: 0, s: fitS };
        if (g.drin && !drin) jump();
        g.drin = drin;
      }
    } else if (g.mode === 'fall') {
      p.air = g.on ? p.ab + 4.2 - Netz.zeit() : p.air - dt;
      gleiten(p, m, dt);
      const u = clamp(1 - p.air / 4.2, 0, 1);
      g.cam.s = lerp(fitS, sc, u * u);
      g.cam.x = lerp(0, p.x, Math.min(1, u * 2.2));
      g.cam.y = lerp(0, p.y, Math.min(1, u * 2.2));
      if (p.air <= 0) {
        landen(p);
        g.mode = 'run';
        p.grace = 10;
        say('Such eine Truhe. Bäume geben Holz.', 3200);
      }
    } else if (g.mode === 'run') {
      takt(p, dt);
      const o = p.down ? null : retten(p), hilf = !!o && (ST.keys.has('KeyE') || !!g.halte);
      if (hilf) m = { x: 0, y: 0 };
      hilfe(o, hilf);
      const feuert = (fire || klick || !!aimT || ST.keys.has('Space')) && !!p.w[p.i] && !hilf,
        eil = eilig(m) && !feuert && !g.zielt && !p.matt && !p.down;
      const ox = p.x, oy = p.y, b = walk(p, ...gang(p, m.x, m.y, eil, g.zielt, dt), dt), q = dt || 1;
      p.vx = (p.x - ox) / q;
      p.vy = (p.y - oy) / q;
      p.grace -= dt;
      p.ruhe += dt;
      p.chop = Math.max(0, p.chop - dt);
      if (p.crown && p.ruhe > 4 && p.sh < 100 && !p.down) p.sh = Math.min(100, p.sh + 8 * dt);
      g.ch = (g.ch || 0) - dt;
      if (b && g.ch <= 0 && hart(b) && !p.down) {
        g.ch = 0.4;
        hacken(p, b);
      }
      if (b && b.t === 'lava' && (g.heiss = (g.heiss || 0) - dt) <= 0) {
        g.heiss = 0.35;
        sfx.burn();
        if (!g.on) hurt(p, 7, null);
        if (g.mode !== 'run') return;
      }
      const a = (ST.touch || !mouse.on) && !(aimT && aimT.man != null) ? auto() : null;
      if (eil && p.mv && p.hal !== 3) p.a = turn(p.a, Math.atan2(m.y, m.x), dt * 14);
      else if (aimT && aimT.man != null) p.a = aimT.man;
      else if (a) p.a = turn(p.a, Math.atan2(a.y - p.y, a.x - p.x), dt * 14);
      else if (mouse.on && !ST.touch)
        p.a = Math.atan2((mouse.y - h / 2) / g.cam.s + g.cam.y - p.y, (mouse.x - w / 2) / g.cam.s + g.cam.x - p.x);
      else if (p.mv) p.a = turn(p.a, Math.atan2(m.y, m.x), dt * 10);
      if (feuert) shoot(p);
      klick = false;
      if (p.down) angebot(null);
      else {
        truhen([p], dt);
        angebot(pickup(p));
      }
      const maus = mouse.on && !ST.touch, F = g.zielt ? 0.36 : 0.16;
      kamera(
        p.x + (maus ? ((mouse.x - w / 2) * F) / sc : Math.cos(p.a) * F * 160),
        p.y + (maus ? ((mouse.y - h / 2) * F) / sc : Math.sin(p.a) * F * 160),
        dt
      );
    } else if (g.mode === 'seh') {
      if (!g.on && (!g.auge || g.auge.dead)) {
        g.auge = fuehrer(g.teams[g.p.tm]) || g.auge;
        zuschauen();
      }
      const e = auge();
      kamera(e.x, e.y, dt * 0.6);
    } else {
      g.end -= dt;
      if (g.end <= 0) {
        if (g.on) g.mode = 'seh';
        result();
        if (!g.on) return;
      }
    }
    if (g.mode !== 'fly' && g.mode !== 'end' && (g.mode !== 'seh' || !g.on)) g.time += dt;
    if (g.on) {
      if (p.down) p.hilfe = p.gehilft ? Math.min(1, p.hilfe + dt / HILFE) : Math.max(0, p.hilfe - dt * 0.6);
      andere(dt);
      kreis(dt);
      melden(dt);
    } else if (g.mode === 'run' || g.mode === 'fall' || g.mode === 'seh') feinde(dt);
    umwelt(dt);
    funken(dt);
    for (const e of g.men) weich(e, dt);
    ambient(dt);
    ortschaft(dt);
    hud();
  }
  /* Sprinten: Umschalt halten, auf dem Handy ein Knopf. Er gilt, bis man stehen bleibt */
  const eilig = m => {
    const geht = !!(m.x || m.y);
    if (g.ging && !geht) g.eil = false;
    g.ging = geht;
    return !!g.eil || ST.keys.has('ShiftLeft') || ST.keys.has('ShiftRight');
  };
  const ducken = () => {
    const p = g.p;
    if (g.mode === 'run' && !p.down) p.duck = !p.duck;
  };
  /* Mitspieler am Boden in Reichweite, und ob man ihm gerade aufhilft. Online entscheidet der Server, der Browser
     meldet nur. */
  const retten = p => {
    let o = null, d = 70;
    if (g.tg > 1)
      for (const e of g.teams[p.tm].ms)
        if (e !== p && e.down && !e.dead) {
          const q = dist(e, p);
          if (q < d) {
            d = q;
            o = e;
          }
        }
    return o && helfbar(p, o) ? o : null;
  };
  function hilfe(o, an) {
    const p = g.p, z = an ? o : null;
    if (p.hilft !== z || (g.on && z && t - (g.hz || 0) > 0.5)) {
      p.hilft = z;
      g.hz = t;
      if (g.on) Netz.sag(['hilf', z ? z.id : -1]);
    }
    const b = $('fnHilf');
    if (b && b.hidden === !!o) b.hidden = !o;
  }
  /* Raus, aber das Team lebt noch: zuschauen, bis es entschieden ist */
  function zusehen() {
    g.mode = 'seh';
    g.auge = fuehrer(g.teams[g.p.tm]) || g.p;
    fire = klick = false;
    angebot(null);
    hilfe(null, false);
    zuschauen();
    say('Du bist raus. Dein Team kämpft weiter.', 2600);
  }
  function weiter() {
    if (g.on) {
      Netz.sag(['auge']);
      return;
    }
    const l = g.teams[g.p.tm].ms.filter(m => !m.dead && m !== g.p);
    if (l.length) {
      g.auge = l[(l.indexOf(g.auge) + 1) % l.length];
      zuschauen();
    }
  }
  const kamera = (x, y, dt) => {
    const f = nach(9, dt);
    g.cam.s = sc;
    g.cam.x = lerp(g.cam.x, x, f);
    g.cam.y = lerp(g.cam.y, y, f);
  };
  /* Ein Schritt ohne eigenen Spieler: so läuft die Runde auf dem Server, T ist die Serverzeit */
  function schritt(dt, T) {
    t += dt;
    g.T = T;
    g.time += dt;
    flug(dt);
    const ps = g.all.filter(e => e.mensch && !e.wait && !e.dead);
    for (const e of ps) {
      if (e.air > 0) {
        if ((e.air -= dt) <= 0) {
          g.raum.landen(e);
          e.grace = 10;
        }
        continue;
      }
      takt(e, dt);
      e.grace -= dt;
      e.ruhe += dt;
      e.chop -= dt;
      e.heiss = (e.heiss || 0) - dt;
      if (e.crown && e.ruhe > 4 && e.sh < 100 && !e.down) e.sh = Math.min(100, e.sh + 8 * dt);
      if (e.heiss <= 0 && at(e.x, e.y).some(o => o.t === 'lava' && hitBox(o, e.x, e.y, 18) && g.raum.tief(e, o))) {
        e.heiss = 0.35;
        hurt(e, 7, null);
      }
      e.offer = e.dead || e.down ? null : pickup(e);
    }
    truhen(
      ps.filter(e => lebt(e) && !e.down),
      dt
    );
    feinde(dt);
    umwelt(dt);
    g.fx.length = g.txt.length = 0;
    for (const e of g.men)
      if (lebt(e)) {
        const l = e.sp || (e.sp = []);
        l.push([T, e.x, e.y, e.z]);
        if (l.length > 20) l.shift();
      }
  }
  /* Wo war e zur Zeit T? So trifft man, was man auf dem eigenen Bildschirm gesehen hat. */
  const damals = (e, T) => {
    const l = e.sp;
    if (!l || !l.length) return [e.x, e.y, e.z];
    const [a] = zwischen(l, T);
    return [a[1], a[2], a[3]];
  };
  function funken(dt) {
    const q = 1 - nach(1.8, dt);
    for (const f of g.fx) {
      f.l -= dt;
      if (f.vx != null) {
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.vx *= q;
        f.a += dt * 6;
      }
    }
    g.fx = g.fx.filter(f => f.l > 0);
    for (const x of g.txt) {
      x.l -= dt;
      x.y -= 38 * dt;
    }
    g.txt = g.txt.filter(x => x.l > 0);
  }
  /* Wo bin ich? Name des Ortes oder der Landschaft, dazu das passende Wetter */
  function ortschaft(dt) {
    const p = auge(), b = g.I.bio(p.x, p.y);
    if (g.mode === 'fly' || g.mode === 'fall') {
      g.wa = 0;
      g.wb = b;
      return;
    }
    g.wa = clamp(g.wa + (g.wb === b ? dt : -dt) * 1.2, 0, 1);
    if (!g.wa) g.wb = b;
    if ((g.locT -= dt) > 0) return;
    g.locT = 0.3;
    const q = g.I.poi.find(q => Math.hypot(q.x - p.x, q.y - p.y) < q.R),
      n = q ? q.n : BI[b].n;
    if (n === g.loc) return;
    g.loc = n;
    put('fnLoc', n);
    if (q && !q.da) {
      q.da = 1;
      if (!$('fnMsg').textContent) say(n, 1600);
    }
  }

  /* ---------- Was man von der Runde sieht und hört ---------- */
  /* Für jedes Ereignis, das die Regeln melden: Funken, Schrift, Ton und Ansagen. Wer hier fehlt, geht nur den Server
     etwas an */
  const zeige = {
    /* Teams */
    nieder(e, by) {
      ring(e.x, e.y, 44, 0.45, '#ff4d8d');
      sfx.glass(e);
      const ich = by === g.p && !!by;
      feed(`<b class="${ich ? 'me' : ''}">${nm(by)}</b><i>▾</i><span>${nm(e)}</span>`);
      if (e === g.p) say('Am Boden! Kriech zu deinem Team.', 2800);
      else if (freund(e, g.p)) say(`${esc(e.n)} liegt am Boden`, 2000);
    },
    auf(e, by) {
      ring(e.x, e.y, 54, 0.5, '#7dffc0');
      sfx.take(1);
      if (e === g.p || by === g.p || freund(e, g.p)) feed(`<b class="me">${nm(by)}</b><i>✚</i><span>${nm(e)}</span>`);
    },
    raus(e, by) {
      const ich = by === g.p && !!by;
      konf(e.x, e.y, e.boss ? 110 : 26, e.boss ? 420 : 240, e.boss ? 1.8 : 1.1, [
        '#ffe500', '#28d7ff', '#ff4d8d', '#fff', e.c[0],
      ]);
      sfx.gone(e);
      if (!e.wache || ich)
        feed(
          e.weg
            ? `<span>${nm(e)}</span><i>ist gegangen</i>`
            : `<b class="${ich ? 'me' : by && by.boss ? 'boss' : ''}">${nm(by)}</b><i>▸</i><span${e.boss ? ' class="boss"' : ''}>${nm(e)}</span>`
        );
      if (ich) sfx.frag();
    },
    /* Ein Team kann raus sein, die Runde kann vorbei sein */
    platz(e, T) {
      if (g.mode === 'end') return;
      const P = g.teams[g.p.tm],
        n = g.teams.filter(t => !t.aus).length;
      if (P.aus) finish(P.place);
      else if (n === 1) finish(1);
      else {
        if (e === g.p) zusehen();
        if (T.aus) noch(n);
      }
    },
    /* Schüsse und Treffer */
    laedt(e) {
      if (e === g.p) sfx.load(e.rel);
    },
    f(e, x, y, z, k) {
      g.fx.push({ k: 'muz', x, y, z, a: e.a, pt: e.pt || 0, l: 0.06, m: 0.06 });
      sfx.shot(e, k);
    },
    prallt(b) {
      g.fx.push({ k: 'muz', x: b.x, y: b.y, z: b.z, a: 0, pt: 0, l: 0.08, m: 0.08 });
    },
    splittert: o => sfx.chip(o),
    erde: b => konf(b.x, b.y, 2, 70, 0.3, BI[g.I.bio(b.x, b.y)].cl),
    tr(e, d, by, x, y, hoch, blau, glas) {
      if (by === g.p || e === g.p)
        g.txt.push({
          x: x + rnd(-8, 8), y: y - 22, s: Math.round(d), c: blau ? '#5fe0ff' : hoch ? '#ffe500' : '#fff', l: 0.8,
          up: hoch,
        });
      if (glas) sfx.glass(e);
      if (e === g.p) {
        g.red = 0.35;
        sfx.hurt();
      } else if (by === g.p) sfx.mark(blau);
    },
    wa: o => sfx.wall(o),
    br(o) {
      konf(o.x, o.y, 10, 150, 0.6, ['#c98f4f', '#8a5a28', '#ffd9a0']);
      sfx.crash(o);
    },
    /* Sturm */
    sturm() {
      say('Der Sturm zieht sich zusammen');
      sfx.siren();
    },
    gleich: () => sfx.beep(),
    zap(e, d) {
      g.red = 0.2;
      sfx.zap();
      g.txt.push({ x: e.x, y: e.y - 24, s: Math.ceil(d), c: '#d6a2ff', l: 0.7 });
    },
    /* Bewegung */
    tritt(e, rutscht) {
      if (!rutscht) sfx.step(e);
      if (rutscht || e.hal === 1) staub(e);
    },
    klettert: e => sfx.climb(e),
    rutscht: e => sfx.rutsch(e),
    springt: e => sfx.step(e),
    schirm: () => sfx.jump(),
    landet: e => sfx.land(e),
    platscht: e => sfx.splash(e),
    gelandet(e) {
      ring(e.x, e.y, 60);
      e.wet ? sfx.splash(e) : sfx.land(e);
    },
    /* RxttenKoenig */
    wach(e) {
      A.i = A.beat = 0;
      sfx.roar(e);
      beben(e, 0.5);
      say('RxttenKoenig ist wach!', 1800);
    },
    zo(e, d, zs) {
      sfx.charge(e, d);
      if (!zs.length) ring(e.x, e.y, 90, d, '#ffd21f');
    },
    kranz(e) {
      sfx.boom(e, 0.5);
      beben(e, 0.25);
    },
    knall(z) {
      if (z.k === 'stampf') {
        sfx.boom(z);
        beben(z, 0.7);
        ring(z.x, z.y, z.r + 40, 0.45);
        konf(z.x, z.y, 24, 320, 0.7, ['#8f88ab', '#5f5879', '#cbc5e2']);
      } else {
        sfx.blitz(z);
        sfx.boom(z, 0.35);
        beben(z, 0.25);
        g.fx.push({ k: 'blitz', x: z.x, y: z.y, l: 0.22, m: 0.22, s: rnd(0, 9) });
        ring(z.x, z.y, z.r + 14, 0.35, '#d9b3ff');
      }
    },
    wut(e, neu) {
      sfx.roar(e);
      beben(e, 0.8);
      ring(e.x, e.y, 260, 0.7, '#ff4d8d');
      for (const n of neu) ring(n.x, n.y, 50, 0.5, '#b04dff');
      if (dist(e, auge()) < 1300) say('RxttenKoenig wird wütend!', 1900);
    },
    /* wachen: die Wachen, die mit ihm aufgeben */
    sieg(e, by, wachen) {
      const c = g.I.chests.find(c => c.king);
      beben(e, 1);
      sfx.boom(e);
      if (by === g.p || dist(e, auge()) < 1400) sfx.king();
      for (const k of [120, 220, 340]) ring(e.x, e.y, k, 0.5 + k / 500, '#ffd21f');
      ring(c.x, c.y, 90, 0.8, '#ffd21f');
      for (const n of wachen) konf(n.x, n.y, 14, 160, 0.8, ['#7340e6', '#ffd21f', '#fff']);
      say(
        by === g.p
          ? 'RxttenKoenig besiegt! Die Schatztruhe ist offen'
          : `${by ? by.n : 'Jemand'} hat RxttenKoenig besiegt`,
        3600
      );
    },
    /* Beute, Truhen, Holz */
    nimm(p, o) {
      if (o.k === 'w') {
        say(`${WP[o.w.k].n}, ${RN[o.w.r]}`, 1200);
        sfx.take(o.w.r);
        bar();
      } else if (o.k === 'kr') {
        say('Königskrone! Mehr Tempo, und dein Schild lädt auf', 2800);
        sfx.king();
      } else o.k === 'sh' ? sfx.drink() : o.k === 'hp' ? sfx.heal() : sfx.wood();
    },
    tu(c) {
      sfx.chest(c.king || c.burg);
      konf(c.x, c.y, c.king ? 50 : 8, c.king ? 260 : 120, c.king ? 1.4 : 0.6, ['#ffe500', '#fff2a0', '#ffb01f']);
    },
    zu(p, dt) {
      if (p !== g.p || (g.zu = (g.zu || 0) - dt) > 0) return;
      g.zu = 3;
      say('Verschlossen. Erst musst du RxttenKoenig besiegen.', 2200);
    },
    ho(p, b) {
      p.chop = 0.3;
      b.z = 0.18;
      sfx.chop(b);
      if (b.t === 'rock' || p !== g.p) return;
      g.txt.push({ x: b.x, y: b.y - 20, s: '+8 Holz', c: '#ffd9a0', l: 0.7 });
      if (g.on) Netz.sag(['h', b.id]);
    },
    fa(b) {
      konf(b.x, b.y, 12, 170, 0.7, [b.t === 'tree' ? BI[g.I.bio(b.x, b.y)].f[0] : '#c48a4a', '#8a5a28']);
      sfx.crash(b);
    },
  };

  /* ---------- Anzeige ---------- */
  function bar() {
    const b = $('fnBar');
    if (!b || !g) return;
    b.innerHTML = g.p.w
      .map(
        (W, i) =>
          `<button data-hud="slot" data-i="${i}" class="${i === g.p.i ? 'on' : ''}${W && W.r > 4 ? ' my' : ''}" style="--r:${W ? RAR[W.r] : '#3a5a9c'}" aria-label="${W ? WP[W.k].n : 'Leer'}"><small>${i + 1}</small>${W ? `<svg viewBox="0 0 60 30" aria-hidden="true">${ICON[W.k]}</svg><em id="fnA${i}">${W.m}</em>` : ''}</button>`
      )
      .join('');
  }
  const ICON = {
    pistole: '<path d="M14 8h30v7H30l-2 4h-5l-3 8h-8l3-12h-1z"/>',
    sturm: '<path d="M3 11h9l3-3h26v3h15v4H42l-3 3h-5l-3 8h-6l2-8h-6l-3 6h-6l2-8H3z"/>',
    schrot: '<path d="M2 14l12-5h42v5H38v4H24l-3 2H11l-6 4H2z"/>',
    fern: '<path d="M2 15l11-4h8V7h14v4h23v3H36l-4 4h-5l-3 6h-5l2-6H12l-6 3H2z"/>',
    koenig: '<path d="M2 12h8l4-4h18l3-5 4 5h8l11 4-11 4h-9l-3 4h-6l-3 7h-6l2-7h-6l-4 5H6l3-8H2z"/>',
  };
  function hud() {
    const p = auge(), s = g.st, B = g.boss, on = B.q.on;
    put('fnN', g.all.filter(e => !e.dead).length);
    put('fnK', g.p.k);
    put('fnW', g.p.wood);
    const T = s.ph >= STORM.length ? 0 : s.wait > 0 ? s.wait : s.sh;
    put('fnT', s.ph >= STORM.length ? 'Finale' : (s.wait > 0 ? 'Sturm in ' : 'Sturm: ') + Math.ceil(T) + ' s');
    $('fnT').classList.toggle('hot', !(s.wait > 0));
    $('fnHp').style.setProperty('--v', clamp(p.hp, 0, 100) + '%');
    $('fnSh').style.setProperty('--v', p.sh + '%');
    put('fnHpN', Math.max(0, Math.ceil(p.hp)));
    put('fnShN', Math.ceil(p.sh));
    $('fnHp').classList.toggle('unten', !!p.down);
    const a = $('fnAd');
    a.style.setProperty('--v', clamp(g.p.puste / GANG.ausdauer, 0, 1) * 100 + '%');
    a.classList.toggle('weg', g.p.puste >= GANG.ausdauer || p !== g.p);
    a.classList.toggle('matt', !!g.p.matt);
    if (ST.touch)
      for (const [id, an] of [['fnKe', g.eil], ['fnKd', g.p.duck], ['fnKz', g.zielt]]) {
        const b = $(id);
        if (b) b.setAttribute('aria-pressed', !!an);
      }
    const W = p.w[p.i], e = p === g.p && $('fnA' + p.i);
    if (W && e) {
      const v = p.rel > 0 ? '…' : W.m;
      if (e.textContent !== String(v)) e.textContent = v;
    }
    const b = $('fnB');
    if (b) b.classList.toggle('off', p.wood < 10 || !!p.down);
    teamleiste();
    const k = $('fnBoss');
    if (k.hidden === on) k.hidden = !on;
    if (on) {
      k.style.setProperty('--v', clamp((B.hp / B.hpM) * 100, 0, 100) + '%');
      k.style.setProperty('--s', clamp((B.sh / B.shM) * 100, 0, 100) + '%');
      k.classList.toggle('wild', B.q.ph === 2);
    }
    map();
  }
  /* Karte: plan zeichnet die Insel, lage den Sturm, die Krone und den eigenen Standort */
  /* Mitspieler oben links: Name, Schild, Leben, am Boden rot */
  function teamleiste() {
    const el = $('fnTeam');
    if (!el) return;
    const ms = g.tg > 1 ? g.teams[g.p.tm].ms.filter(m => m !== g.p) : [];
    if (el.dataset.n !== String(ms.length)) {
      el.dataset.n = ms.length;
      el.innerHTML = ms.map((m, i) => `<div id="fnTm${i}"><b>${esc(m.n)}</b><i><u></u><s></s></i></div>`).join('');
    }
    ms.forEach((m, i) => {
      const d = $('fnTm' + i);
      if (!d) return;
      const k = m.dead ? 'tot' : m.down ? 'unten' : '';
      if (d.className !== k) d.className = k;
      d.style.setProperty('--h', clamp(m.dead ? 0 : m.hp, 0, 100) + '%');
      d.style.setProperty('--s', clamp(m.dead || m.down ? 0 : m.sh, 0, 100) + '%');
    });
  }
  const MASS = 6600;
  const plan = (z, q) =>
    layer(z, z, q, c => {
      const I = g.I, k = z / MASS;
      c.fillStyle = '#0f5fc4';
      c.fillRect(0, 0, z, z);
      c.translate(z / 2, z / 2);
      c.scale(k, k);
      c.fillStyle = '#2f9df5';
      c.fill(I.shallow);
      c.fillStyle = '#ffe08a';
      c.fill(I.sand);
      c.save();
      c.clip(I.grass);
      I.sect.forEach(s => {
        c.fillStyle = BI[s.b].g;
        c.fill(s.p);
      });
      c.restore();
      c.lineJoin = 'round';
      c.strokeStyle = '#f3e2b4';
      c.lineWidth = 46;
      I.roads.forEach(r => {
        c.beginPath();
        r.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
        c.stroke();
      });
      I.hills.forEach(q => {
        c.fillStyle = q.lv > 0 ? q.top : BI[q.b].lo;
        c.fill(q.path);
        c.strokeStyle = BI[q.b].cl[2];
        c.lineWidth = 20;
        c.stroke(q.path);
      });
      I.rivers.forEach(r => {
        c.fillStyle = '#2f9df5';
        c.fill(r.path);
      });
      I.lakes.forEach(q => {
        c.fillStyle = q.eis ? '#bfe3ff' : '#2f9df5';
        c.fill(q.path);
        if (q.land) {
          c.fillStyle = '#ffe08a';
          c.fill(q.land);
        }
      });
      I.bridges.forEach(b => {
        c.fillStyle = '#c48a4a';
        c.fill(b.path);
      });
      I.ob.forEach(o => {
        if (o.t === 'house') rect(c, o.x - o.w / 2 - 8, o.y - o.h / 2 - 8, o.w + 16, o.h + 16, ROOF[o.c][1]);
        else if (o.t === 'lava') disc(c, o.x, o.y, o.r, '#ff6a1f');
        else if (o.s === 'burg') rect(c, o.x - o.w / 2 - 8, o.y - o.h / 2 - 8, o.w + 16, o.h + 16, '#b9b3d3');
        else if (o.t === 'tower') disc(c, o.x, o.y, o.r + 14, '#7340e6');
      });
    });
  function lage(c, k) {
    const s = g.st, B = g.boss, p = g.mode === 'fly' ? g.plane : auge(), R = g.I.burg;
    c.fillStyle = '#5b1fd6aa';
    c.beginPath();
    c.rect(-3800, -3800, 7600, 7600);
    c.arc(s.x, s.y, Math.max(0, s.r), 0, TAU, true);
    c.fill();
    if (s.ph < STORM.length) {
      c.strokeStyle = '#fff';
      c.lineWidth = 15 * k;
      c.beginPath();
      c.arc(s.nx, s.ny, Math.max(16, s.nr), 0, TAU);
      c.stroke();
    }
    const l = g.I.chests.find(c => c.king);
    if (!B.dead || !l.open) {
      c.save();
      c.translate(R.x, R.y);
      c.scale(k, k);
      const z = B.q.on ? 1 + Math.sin(t * 8) * 0.15 : 1;
      c.scale(z, z);
      poly(c, [[-66, 44], [-76, -36], [-32, 4], [0, -62], [32, 4], [76, -36], [66, 44]], '#14245e');
      poly(
        c,
        [[-50, 30], [-57, -12], [-26, 20], [0, -34], [26, 20], [57, -12], [50, 30]],
        B.dead ? '#c79bff' : '#ffd21f'
      );
      c.restore();
    }
    if (g.tg > 1 && g.mode !== 'fly')
      for (const m of g.teams[g.p.tm].ms)
        if (m !== p && !m.dead && !m.wait) {
          c.save();
          c.translate(m.x, m.y);
          c.scale(k, k);
          disc(c, 0, 0, 52, '#14245e');
          disc(c, 0, 0, 36, m.down ? '#ff4d8d' : '#7dffc0');
          c.restore();
        }
    if (!p) return;
    c.save();
    c.translate(p.x, p.y);
    c.scale(k, k);
    c.rotate(p.a);
    poly(c, [[86, 0], [-56, -56], [-26, 0], [-56, 56]], '#14245e');
    poly(c, [[66, 0], [-38, -38], [-14, 0], [-38, 38]], '#ffe500');
    c.restore();
  }
  function map() {
    const cv = $('fnMap');
    if (!cv) return;
    const q = ST.dpr, z = cv.clientWidth || 120;
    if (cv.width !== Math.round(z * q)) {
      cv.width = cv.height = Math.round(z * q);
      mini = null;
    }
    const c = cv.getContext('2d'), k = (q * z) / MASS;
    if (!mini) mini = plan(z, q);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(mini, 0, 0);
    c.setTransform(k, 0, 0, k, (q * z) / 2, (q * z) / 2);
    lage(c, 2.1);
  }
  function gross(on = !g.big) {
    if (!g || g.big === on) return;
    g.big = on;
    $('hud').classList.toggle('karte', on);
    sfx.click();
  }
  addEventListener('keydown', e => {
    if (
      e.code === 'KeyM' &&
      !e.repeat &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      S.w === 'fn' &&
      ST.mode === 'play' &&
      g &&
      g.mode !== 'end'
    ) {
      e.preventDefault();
      gross();
    }
  });
  const schrift = (c, s, x, y, z, k = '#fff', d = 5) => {
    c.font = `700 ${z}px ${F}`;
    c.lineJoin = 'round';
    c.lineWidth = d;
    c.strokeStyle = '#0b1636';
    c.strokeText(s, x, y);
    c.fillStyle = k;
    c.fillText(s, x, y);
  };
  const namen = (c, x, y, k, z) => {
    c.textAlign = 'center';
    for (const q of g.I.poi)
      schrift(
        c,
        q.n,
        x + q.x * k,
        y + q.y * k + (q.n === 'Königsburg' ? z * 1.9 : z * 0.35),
        z,
        q.n === 'Königsburg' ? '#ffd21f' : '#fff',
        z * 0.28
      );
  };
  function karte(c) {
    const q = ST.dpr, z = Math.min(w, h) - (w < 620 ? 16 : 40), x = w / 2, y = h / 2, k = z / MASS;
    if (!big || big.z !== z) big = { z, l: plan(z, q) };
    c.fillStyle = '#0a1d57b8';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff';
    c.fillRect(x - z / 2 - 5, y - z / 2 - 5, z + 10, z + 10);
    c.drawImage(big.l, x - z / 2, y - z / 2, z, z);
    c.save();
    c.beginPath();
    c.rect(x - z / 2, y - z / 2, z, z);
    c.clip();
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    lage(c, z < 420 ? 1.25 : 1);
    c.restore();
    namen(c, x, y, k, z < 420 ? 11 : 17);
    c.restore();
    c.textAlign = 'center';
    schrift(c, ST.touch ? 'Tippen zum Schließen' : 'M schließt die Karte', x, y + z / 2 - 12, z < 420 ? 13 : 17);
  }

  /* ---------- Zeichnen ---------- */
  /* Niedrige Dinge liegen unter den Figuren, hohe (Bäume, Dächer, Türme) darüber */
  const HOCH = { tree: 1, house: 1, tower: 1, mill: 1, leucht: 1 };
  function ding(c, o, nah) {
    if (o.t === 'rock') {
      const z = o.r / 30;
      c.save();
      c.translate(o.x + (o.z > 0 ? rnd(-2, 2) : 0), o.y);
      shade(c, { x: 0, y: 0, r: o.r }, 0.75);
      c.rotate(o.a);
      c.drawImage(spr.rock[o.k], -40 * z, -40 * z, 80 * z, 80 * z);
      c.restore();
    } else if (o.t === 'wall') {
      c.save();
      c.translate(o.x, o.y);
      c.rotate(o.a);
      const q = o.hp / 120, j = o.z > 0 ? 2 : 0;
      rect(c, -4, -40, 16, 88, '#12204444');
      rect(c, -8 + j, -44, 16, 88, '#c98f4f');
      rect(c, -8 + j, -44, 5, 88, '#e8b676');
      c.fillStyle = '#8a5a28';
      for (let i = -44; i < 44; i += 22) c.fillRect(-8 + j, i, 16, 3);
      if (q < 0.66) {
        c.fillStyle = '#4a2c10';
        c.fillRect(-5 + j, -18, 11, 3);
        c.fillRect(-2 + j, 12, 9, 3);
      }
      c.restore();
    } else if (o.t === 'tree') {
      const p = auge(),
        under = (g.mode === 'run' || g.mode === 'seh') && dist(o, p) < o.R + 6,
        z = o.R / 52,
        j = o.z > 0 ? Math.sin(o.z * 70) * 4 : 0;
      c.save();
      c.translate(o.x, o.y);
      if (nah) {
        c.globalAlpha = 0.2;
        disc(c, 10, 13, o.R * 0.86, '#0b2a18');
      }
      c.globalAlpha = under ? 0.42 : 1;
      c.translate(j, 0);
      c.rotate(o.a);
      c.drawImage(spr.tree[o.k], -56 * z, -56 * z, 112 * z, 112 * z);
      c.restore();
    } else if (o.t === 'house') house(c, o);
    else thing(c, o);
  }
  function figur(c, e) {
    const ich = e === g.p, s = e.boss ? 2 : e.wache ? 1.34 : 1.24, y = e.y - (e.boss ? 56 : 34);
    if (e.boss) glow(c, spr.aura, e.x, e.y, (e.q.ph === 2 ? 118 : 92) + Math.sin(t * 4) * 8, e.q.on ? 0.95 : 0.6);
    else if (e.crown) glow(c, spr.gold, e.x, e.y, 50 + Math.sin(t * 4) * 4, 0.55);
    if (ich) {
      c.save();
      c.translate(e.x, e.y);
      c.strokeStyle = '#fff';
      c.lineWidth = 3;
      c.globalAlpha = 0.85;
      c.beginPath();
      c.arc(0, 0, 27, 0, TAU);
      c.stroke();
      c.rotate(e.a);
      poly(c, [[42, 0], [29, -8], [29, 8]], '#fff');
      c.restore();
    }
    if (e.down) {
      // am Boden: flach, rot pulsierend, darüber der Fortschritt beim Aufhelfen
      c.save();
      c.translate(e.x, e.y);
      c.globalAlpha = 0.35 + Math.sin(t * 6) * 0.15;
      disc(c, 0, 0, 30, '#ff2d4d');
      c.globalAlpha = 1;
      c.scale(1, 0.66);
      c.translate(-e.x, -e.y);
      man(c, e, s * 0.92);
      c.restore();
      if (e.hilfe > 0) {
        c.strokeStyle = '#0b1636';
        c.lineWidth = 7;
        c.beginPath();
        c.arc(e.x, e.y, 34, 0, TAU);
        c.stroke();
        c.strokeStyle = '#7dffc0';
        c.lineWidth = 4.5;
        c.beginPath();
        c.arc(e.x, e.y, 34, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(e.hilfe, 0, 1));
        c.stroke();
      }
      poly(
        c,
        [
          [-4, -58], [4, -58], [4, -50], [12, -50], [12, -42], [4, -42], [4, -34], [-4, -34], [-4, -42], [-12, -42],
          [-12, -50], [-4, -50],
        ].map(([a, b]) => [e.x + a, e.y + b]),
        '#ff4d8d'
      );
    } else man(c, e, s);
    if (ich) return;
    const fr = freund(e, g.p);
    if (fr && !e.down) poly(c, [[e.x - 7, y - 26], [e.x + 7, y - 26], [e.x, y - 17]], '#7dffc0');
    c.textAlign = 'center';
    c.font = `700 ${e.boss ? 21 : 14}px ${F}`;
    c.fillStyle = '#0b1636';
    c.fillText(e.n, e.x + 1.5, y + 1.5);
    c.fillStyle = e.boss ? '#ffd21f' : e.wache ? '#d3c2ff' : fr ? '#7dffc0' : e.mensch ? '#8fd3ff' : '#fff';
    c.fillText(e.n, e.x, y);
    if (!e.boss && (e.hp < 100 || fr) && !e.down) {
      rect(c, e.x - 21, e.y - 30, 42, 6, '#0b1636');
      if (e.sh > 0) rect(c, e.x - 20, e.y - 29, 40 * Math.min(1, e.sh / 100), 1.8, '#28b8ff');
      rect(c, e.x - 20, e.y - 27, 40 * clamp(e.hp / 100, 0, 1), 2.6, '#5fe04a');
    }
  }
  /* Angekündigte Einschläge: Kreis füllt sich, dann kracht es */
  function warnung(c, z) {
    const u = clamp(1 - z.l / z.m, 0, 1), k = z.k === 'blitz' ? '#8d3dff' : '#ff2d4d';
    c.globalAlpha = 0.2 + u * 0.16;
    disc(c, z.x, z.y, z.r, k);
    c.globalAlpha = 0.42;
    disc(c, z.x, z.y, z.r * u, k);
    c.globalAlpha = 1;
    c.strokeStyle = z.k === 'blitz' ? '#e3ccff' : '#ffd0d6';
    c.lineWidth = 4;
    c.setLineDash([16, 10]);
    c.beginPath();
    c.arc(z.x, z.y, z.r, t * 2, t * 2 + TAU);
    c.stroke();
    c.setLineDash([]);
  }
  function flieger(c, P, s) {
    const u = Math.min(w, h) / 500 / s;
    if (g.mode === 'fly') {
      c.strokeStyle = '#ffffff88';
      c.lineWidth = 3 / s;
      c.setLineDash([14 / s, 12 / s]);
      c.beginPath();
      c.moveTo(...off(P.x, P.y, P.a, -9000));
      c.lineTo(...off(P.x, P.y, P.a, 9000));
      c.stroke();
      c.setLineDash([]);
    }
    c.save();
    c.translate(P.x, P.y);
    c.rotate(P.a);
    c.scale(u, u);
    c.save();
    c.translate(8, 12);
    c.globalAlpha = 0.25;
    poly(c, [[34, 0], [6, -30], [-30, -8], [-30, 8], [6, 30]], '#0b1636');
    c.restore();
    poly(c, [[8, -5], [-6, -38], [-16, -38], [-10, -5]], '#dfe9ff');
    poly(c, [[8, 5], [-6, 38], [-16, 38], [-10, 5]], '#a9bfe8');
    poly(c, [[36, 0], [22, -8], [-26, -7], [-34, 0], [-26, 7], [22, 8]], '#ffe500');
    poly(c, [[36, 0], [-34, 0], [-26, 7], [22, 8]], '#d9a900');
    poly(c, [[-24, -5], [-34, -16], [-38, -16], [-34, 0], [-38, 16], [-34, 16], [-24, 5]], '#ff4d8d');
    poly(c, [[24, -4], [30, 0], [24, 4], [17, 4], [17, -4]], '#14245e');
    c.restore();
  }
  function schirm(c, e, s) {
    const ich = e === g.p,
      u = clamp(e.air / (ich ? 4.2 : e.dauer), 0, 1),
      z = ich ? lerp(1.1, Math.min(w, h) / 430 / s, u) : Math.max(1.1, 0.2 / s);
    c.save();
    c.globalAlpha = 0.3;
    c.fillStyle = '#0b1636';
    c.beginPath();
    c.ellipse(e.x, e.y, 20 * z * (1 - u * 0.4), 13 * z * (1 - u * 0.4), 0, 0, TAU);
    c.fill();
    c.restore();
    glider(c, e.x, e.y - 60 * u * z, z, Math.sin(t * 3 + e.x) * 0.07, e.c);
  }
  /* Wetter: Schnee, Sandwind, Laub, Funken. Zieht mit der Karte mit. */
  function wetter(c) {
    const b = g.wb, a = g.wa;
    if (!b || !a || calm) return;
    const C = g.cam, n = Math.round((w * h) / (b === 2 ? 26000 : 14000));
    c.save();
    for (let i = 0; i < n; i++) {
      const r = (i * 97.13) % 1,
        q = (i * 53.71) % 1,
        v = 0.6 + r * 0.8,
        X = b === 1 ? 30 * v : b === 2 ? 330 * v : b === 3 ? 46 * v : 14,
        Y = b === 1 ? 74 * v : b === 2 ? 20 : b === 3 ? 38 * v : -64 * v,
        x = ((((i * 173.3 + t * X + Math.sin(t * 1.4 + i) * 14 - C.x * sc * v) % (w + 60)) + w + 60) % (w + 60)) - 30,
        y = ((((i * 271.9 + t * Y - C.y * sc * v) % (h + 60)) + h + 60) % (h + 60)) - 30;
      c.globalAlpha = a * (b === 2 ? 0.3 : 0.8) * (0.5 + q * 0.5);
      if (b === 1) disc(c, x, y, 1.4 + r * 2.2, '#ffffff');
      else if (b === 2) rect(c, x, y, 26 + r * 40, 1.6, '#fff3cf');
      else if (b === 3) {
        c.save();
        c.translate(x, y);
        c.rotate(t * 1.5 + i);
        poly(c, [[-6, 0], [0, -3.5], [6, 0], [0, 3.5]], ['#ff8a2a', '#f2503a', '#f5c02c'][i % 3]);
        c.restore();
      } else disc(c, x, y, 1 + r * 1.8, i % 3 ? '#ff9a3d' : '#ffd24d');
    }
    c.restore();
  }
  /* Wolkenschatten ziehen langsam über die Insel */
  function wolken(c, C) {
    if (!spr.wolke) return;
    const vx = w / 2 / C.s, vy = h / 2 / C.s, Z = 1500, S = 1300, dx = calm ? 0 : t * 16, dy = calm ? 0 : t * 6;
    c.globalAlpha = 0.12;
    for (let i = Math.floor((C.x - vx - dx - S) / Z); i <= Math.floor((C.x + vx - dx + S) / Z); i++)
      for (let j = Math.floor((C.y - vy - dy - S) / Z); j <= Math.floor((C.y + vy - dy + S) / Z); j++) {
        const z = frac(Math.sin(i * 12.9898 + j * 78.233) * 43758.5453),
          u = frac(z * 1000),
          s = S * (0.7 + z * 0.5),
          X = i * Z + u * 600 + dx,
          Y = j * Z + z * 600 + dy;
        c.drawImage(spr.wolke, X - s / 2, Y - s * 0.32, s, s * 0.64);
      }
    c.globalAlpha = 1;
  }
  /* Alles, was fest auf der Insel steht: unten der Boden, oben Bäume, Dächer und Türme */
  const blick = C => {
    const vx = w / 2 / C.s + 120, vy = h / 2 / C.s + 120;
    return (x, y, r = 0) => Math.abs(x - C.x) < vx + r && Math.abs(y - C.y) < vy + r;
  };
  function unten(c, C, vis, sicht) {
    const I = g.I,
      s = C.s,
      nah = s > 0.45,
      vx = w / 2 / s + 120,
      vy = h / 2 / s + 120,
      weit = Math.hypot(C.x, C.y) + Math.hypot(vx, vy);
    if (nah && weit > 2450) {
      c.strokeStyle = '#3d97f2';
      c.lineWidth = 5;
      c.beginPath();
      const st = 170;
      for (let x = Math.floor((C.x - vx) / st) * st; x < C.x + vx; x += st)
        for (let y = Math.floor((C.y - vy) / st) * st; y < C.y + vy; y += st) {
          const o = (((x * 7 + y * 13) % 90) + 90) % 90;
          if (x * x + y * y > 6e6) {
            c.moveTo(x + o, y + o * 0.6 + Math.sin(t + o) * 4);
            c.lineTo(x + o + 34, y + o * 0.6 - 8 + Math.sin(t + o) * 4);
          }
        }
      c.stroke();
    }
    const B = nah && spr.boden;
    if (weit > 2200) {
      c.fillStyle = '#2f9df5';
      c.fill(I.shallow);
      c.fillStyle = '#d6f4ff';
      c.fill(I.foam);
      c.fillStyle = '#ffe08a';
      c.fill(I.sand);
      if (B) {
        c.fillStyle = B[7];
        c.fill(I.sand);
      }
    }
    c.save();
    if (weit > 2200) c.clip(I.grass);
    I.sect.forEach(q => {
      c.fillStyle = BI[q.b].g;
      c.fill(q.p);
    });
    I.tri.forEach(q => {
      if (vis(q.x, q.y, q.s)) {
        c.fillStyle = q.c;
        c.fill(q.p);
      }
    });
    if (B)
      I.sect.forEach(q => {
        c.fillStyle = B[q.b];
        c.fill(q.p);
      });
    c.restore();
    if (!I.wegP) {
      I.wegP = new Path2D();
      I.roads.forEach(r => r.forEach((p, i) => (i ? I.wegP.lineTo(...p) : I.wegP.moveTo(...p))));
    }
    c.lineJoin = 'round';
    c.lineCap = 'round';
    for (const [b, k] of [[50, '#0000001f'], [45, '#cdb077'], [39, '#eed9a6']]) {
      c.strokeStyle = k;
      c.lineWidth = b;
      c.stroke(I.wegP);
    }
    if (B) {
      c.strokeStyle = B[6];
      c.lineWidth = 39;
      c.stroke(I.wegP);
      c.setLineDash([22, 34]);
      c.strokeStyle = '#dcc18a';
      c.lineWidth = 3;
      c.stroke(I.wegP);
      c.setLineDash([]);
    }
    c.lineJoin = 'miter';
    c.lineCap = 'butt';
    I.pads.forEach(p => {
      if (!vis(p.x, p.y, 200)) return;
      c.fillStyle = '#e3c98d';
      c.fill(p.p);
      if (B) {
        c.fillStyle = B[6];
        c.fill(p.p);
        c.strokeStyle = '#c9ad74';
        c.lineWidth = 3;
        c.stroke(p.p);
      }
    });
    I.hills.forEach(q => vis(q.x, q.y, q.R + 60) && terrain(c, q));
    I.lakes.forEach(q => vis(q.x, q.y, q.R) && lake(c, q));
    I.rivers.forEach(r => vis(r.cx, r.cy, r.cr) && fluss(c, r));
    I.bridges.forEach(b => vis(b.x, b.y, b.l) && bruecke(c, b));
    I.floor.forEach(q => vis(q.x, q.y, q.r) && stueck(c, q));
    if (nah) I.dec.forEach(([x, y, b, k]) => vis(x, y) && DEC[b](c, x, y, k));
    g.zone.forEach(z => warnung(c, z));
    I.chests.forEach(o => vis(o.x, o.y) && chest(c, o));
    if (nah) I.items.forEach(o => vis(o.x, o.y) && item(c, o));
    sicht.forEach(o => HOCH[o.t] || ding(c, o, nah));
  }
  function oben(c, C, vis, sicht) {
    sicht.forEach(o => HOCH[o.t] && ding(c, o, C.s > 0.45));
    sicht.forEach(o => o.t === 'mill' && blades(c, o));
    g.I.glow.forEach(([x, y, r]) => vis(x, y, r) && glow(c, spr.glow, x, y, r * (1 + Math.sin(t * 7 + x) * 0.05), 0.5));
  }
  const dinge = vis => g.I.ob.filter(o => vis(o.x, o.y, o.w ? Math.max(o.w, o.h) / 2 : o.R || o.r));
  function draw(c) {
    if (!g) return lobby(c);
    const C = g.cam,
      I = g.I,
      s = C.s,
      nah = s > 0.45,
      j = calm ? 0 : g.shake * g.shake * 13,
      vis = blick(C),
      fern = s < fitS * 1.7,
      sicht = fern ? [] : dinge(vis),
      stelle = (c, C) => {
        c.translate(w / 2, h / 2);
        c.scale(C.s, C.s);
        c.translate(-C.x, -C.y);
      };
    c.fillStyle = '#1273dd';
    c.fillRect(0, 0, w, h);
    /* Von ganz oben genügt ein fertiges Bild der Insel */
    if (fern) {
      const z = s / fitS;
      if (!luft)
        luft = layer(w, h, ST.dpr, c => {
          const C = { x: 0, y: 0, s: fitS }, v = blick(C), d = dinge(v);
          stelle(c, C);
          unten(c, C, v, d);
          oben(c, C, v, d);
        });
      c.drawImage(luft, (w / 2) * (1 - z) - C.x * s, (h / 2) * (1 - z) - C.y * s, w * z, h * z);
    }
    c.save();
    c.translate(rnd(-j, j), rnd(-j, j));
    stelle(c, C);
    if (!fern) unten(c, C, vis, sicht);
    if (g.mode !== 'fly') g.men.forEach(e => !e.dead && !e.wait && !(e.air > 0) && vis(e.x, e.y) && figur(c, e));
    if (!fern) {
      oben(c, C, vis, sicht);
      if (nah) wolken(c, C);
    }
    c.lineCap = 'butt';
    g.bul.forEach(b => {
      if (b.gross) {
        glow(c, spr.gold, b.x, b.y, 26);
        disc(c, b.x, b.y, 8, '#fff6c0');
        return;
      }
      const v = Math.hypot(b.vx, b.vy), l = b.f ? 14 : b.k ? 44 : 30;
      c.beginPath();
      c.moveTo(b.x, b.y);
      c.lineTo(b.x - (b.vx / v) * l, b.y - (b.vy / v) * l);
      if (b.k) {
        c.strokeStyle = '#8d3dff';
        c.lineWidth = 9;
        c.stroke();
      }
      c.strokeStyle = b.c;
      c.lineWidth = b.f ? 3 : 4.5;
      c.stroke();
      c.strokeStyle = '#fff';
      c.lineWidth = 1.6;
      c.stroke();
    });
    g.fx.forEach(f => {
      const u = f.l / f.m;
      if (f.k === 'muz') {
        c.save();
        c.translate(f.x, f.y);
        c.rotate(f.a);
        poly(c, [[-4, -6], [16, 0], [-4, 6], [2, 0]], '#fff6b0');
        c.restore();
      } else if (f.k === 'ring') {
        c.globalAlpha = u;
        c.strokeStyle = f.c;
        c.lineWidth = 3 + 5 * u;
        c.beginPath();
        c.arc(f.x, f.y, f.s * (1 - u) + 10, 0, TAU);
        c.stroke();
        c.globalAlpha = 1;
      } else if (f.k === 'staub') {
        c.globalAlpha = u * 0.75;
        disc(c, f.x, f.y, f.s * (2 - u), f.c);
        c.globalAlpha = 1;
      } else if (f.k === 'blitz') {
        for (const [k, b] of [['#b04dff', 16], ['#f4e6ff', 6]]) {
          c.globalAlpha = u;
          c.strokeStyle = k;
          c.lineWidth = b;
          c.beginPath();
          c.moveTo(f.x + 60, f.y - 520);
          for (let i = 1; i < 7; i++)
            c.lineTo(
              f.x + 60 * (1 - i / 6) + Math.sin(f.s * 9 + i * 5) * 26 * (i < 6 ? 1 : 0),
              f.y - 520 + (i * 520) / 6
            );
          c.stroke();
        }
        c.globalAlpha = 1;
        glow(c, spr.aura, f.x, f.y, 120, u);
      } else {
        c.globalAlpha = clamp(u * 2, 0, 1);
        c.save();
        c.translate(f.x, f.y);
        c.rotate(f.a);
        c.fillStyle = f.c;
        c.fillRect(-5, -3, 10, 6);
        c.restore();
        c.globalAlpha = 1;
      }
    });
    /* Sturm */
    const Z = g.st,
      far = 7000;
    c.fillStyle = '#4a12c4';
    c.globalAlpha = 0.46;
    c.beginPath();
    c.rect(C.x - far, C.y - far, far * 2, far * 2);
    c.arc(Z.x, Z.y, Math.max(0, Z.r), 0, TAU, true);
    c.fill();
    c.globalAlpha = 1;
    c.strokeStyle = '#d9b3ff';
    c.lineWidth = 7 / Math.max(0.35, s);
    c.beginPath();
    c.arc(Z.x, Z.y, Math.max(0, Z.r), 0, TAU);
    c.stroke();
    if (Z.ph < STORM.length && g.mode !== 'fly') {
      c.strokeStyle = '#ffffffcc';
      c.setLineDash([26, 18]);
      c.lineWidth = 4;
      c.beginPath();
      c.arc(Z.nx, Z.ny, Math.max(6, Z.nr), 0, TAU);
      c.stroke();
      c.setLineDash([]);
    }
    for (const e of g.all) if (e.air > 0 && !e.wait && vis(e.x, e.y, 300)) schirm(c, e, s);
    if (g.plane && g.mode !== 'end') flieger(c, g.plane, s);
    c.textAlign = 'center';
    g.txt.forEach(x => {
      c.globalAlpha = clamp(x.l * 2, 0, 1);
      const n = typeof x.s === 'number';
      schrift(c, x.s, x.x, x.y, n ? (x.up ? 30 : 26) : 18, x.c);
      if (x.up) {
        const a = x.x + c.measureText(x.s).width / 2 + 12, y = x.y - 9;
        poly(c, [[a - 11, y + 8], [a, y - 12], [a + 11, y + 8]], '#0b1636');
        poly(c, [[a - 7, y + 5], [a, y - 7], [a + 7, y + 5]], '#ffe500');
      }
    });
    c.globalAlpha = 1;
    c.restore();
    if (spr.vign) c.drawImage(spr.vign, 0, 0, w, h);
    if (!nah && (g.mode === 'fly' || g.mode === 'fall')) {
      c.globalAlpha = clamp((0.45 - s) * 8, 0, 1);
      const k = w < 620 ? 11 : 15, [x, y] = [w / 2 - C.x * s, h / 2 - C.y * s], B = I.burg;
      namen(c, x, y, s, k);
      c.save();
      c.translate(x + B.x * s, y + B.y * s - 4);
      c.scale(k / 13, k / 13);
      poly(c, [[-13, 9], [-15, -7], [-6, 0], [0, -12], [6, 0], [15, -7], [13, 9]], '#14245e');
      poly(c, [[-10, 6], [-11, -3], [-5, 3], [0, -7], [5, 3], [11, -3], [10, 6]], '#ffd21f');
      c.restore();
      c.globalAlpha = 1;
    }
    wetter(c);
    if (g.red > 0) {
      c.strokeStyle = `rgba(255,45,70,${clamp(g.red * 2, 0, 0.7)})`;
      c.lineWidth = 18;
      c.strokeRect(0, 0, w, h);
    }
    if (g.big) {
      karte(c);
      return;
    }
    if (g.mode === 'run' && mouse.on && !ST.touch) {
      const W = g.p.w[g.p.i], r = W && WP[W.k].p ? 20 : 12;
      c.strokeStyle = '#fff';
      c.lineWidth = 3;
      c.beginPath();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        c.moveTo(mouse.x + dx * r * 0.55, mouse.y + dy * r * 0.55);
        c.lineTo(mouse.x + dx * (r + 6), mouse.y + dy * (r + 6));
      }
      c.stroke();
    }
    if (stick) {
      c.globalAlpha = 0.5;
      c.strokeStyle = '#fff';
      c.lineWidth = 3;
      c.beginPath();
      c.arc(stick.ox, stick.oy, 46, 0, TAU);
      c.stroke();
      const x = stick.x - stick.ox, y = stick.y - stick.oy, q = Math.max(1, Math.hypot(x, y) / 46);
      disc(c, stick.ox + x / q, stick.oy + y / q, 20, '#fff');
      c.globalAlpha = 1;
    }
  }

  /* Lobby: die Insel von See aus, dahinter steht an beiden Rändern die Sturmwand. Gezeichnet auf 800 Einheiten Breite,
     der Horizont liegt bei y = 388, das Ufer vorn bei 474. Die ganze Insel bleibt bei jeder Fensterform im Bild */
  const FAC = s =>
    s
      .trim()
      .split('\n')
      .map(l => {
        const [c, ...p] = l.trim().split(' ');
        return [c, p.map(q => q.split(',').map(Number))];
      });
  const STRAHL = FAC(`#ffffff14 90,-10 190,-10 -40,400 -160,400
#ffffff10 330,-10 470,-10 250,400 90,400
#ffffff14 640,-10 700,-10 520,400 440,400`);
  const FERN = FAC(`#6fbcf7 -60,392 30,322 96,356 170,300 262,392
#5dadf0 170,300 262,392 150,392
#6fbcf7 520,392 640,304 706,350 770,318 880,392
#5dadf0 640,304 706,350 740,392 628,392`);
  const ISL = FAC(`#7be05a 132,392 292,244 262,392
#4fbf43 262,392 292,244 330,316 372,392
#2f9140 330,316 292,244 440,392 372,392
#8aec66 292,244 252,281 272,302 284,284
#6ad652 256,392 424,176 398,300 376,392
#43b33f 376,392 398,300 424,176 470,312 486,392
#23803a 486,392 470,312 424,176 612,392
#359a40 470,312 424,176 520,284 540,392 486,392
#ffffff 424,176 385,226 398,222 402,240 414,224
#e2f3ff 424,176 414,224 424,244 436,222
#b9d8f5 424,176 436,222 448,236 452,218 468,226
#5fcf4c 452,392 544,284 566,392
#379f3d 566,392 544,284 588,284 616,392
#1d6f35 616,392 588,284 688,392
#8aec66 92,398 200,376 400,370 400,398
#6ad652 400,370 602,376 708,398 400,398
#56c348 92,398 400,398 400,428 214,418
#48b240 400,398 708,398 590,418 400,428
#ffd977 92,398 214,418 196,444 132,428
#eebb52 214,418 400,428 400,474 262,464 196,444
#dca544 400,428 590,418 612,444 540,464 400,474
#c08a30 590,418 708,398 668,428 612,444`);
  /* Königsburg, Häuser und Bäume */
  const BAU = FAC(`#8d86b8 534,246 598,246 598,290 534,290
#6d659c 572,246 598,246 598,290 572,290
#a8a1d0 524,230 540,230 540,290 524,290
#7d75ac 540,230 546,230 546,290 540,290
#a8a1d0 588,230 600,230 600,290 588,290
#6d659c 600,230 610,230 610,290 600,290
#b9b2de 552,220 570,220 570,260 552,260
#8d86b8 570,220 580,220 580,260 570,260
#7d4bff 518,232 535,200 542,232
#4a21a8 542,232 535,200 552,232
#7d4bff 582,232 599,200 603,232
#4a21a8 603,232 599,200 616,232
#8f62ff 546,222 566,182 571,222
#5b2fd6 571,222 566,182 586,222
#ffd21f 566,182 566,168 580,173 566,178
#2a1a5e 556,290 556,272 565,264 574,272 574,290
#ffe27a 529,248 535,248 535,258 529,258
#ffe27a 592,248 598,248 598,258 592,258
#fff6e0 222,340 262,348 262,390 222,386
#d8c39c 262,348 286,338 286,380 262,390
#ff6a6e 212,344 244,304 270,350
#c22d42 244,304 296,338 270,350
#14245e 234,362 248,364 248,388 234,386
#8fd8ff 268,358 280,353 280,364 268,369
#fff6e0 486,346 518,354 518,398 486,394
#d8c39c 518,354 536,346 536,390 518,398
#28d7c4 478,350 504,308 524,358
#0e8a84 504,308 546,346 524,358
#8fd8ff 494,362 508,365 508,378 494,375`);
  const BAUM = FAC(`#7a4a24 -4,0 4,0 2,-14 -2,-14
#37c25a 0,-62 -25,-10 0,-16
#1f8a44 0,-62 0,-16 25,-10
#52da70 0,-86 -19,-38 0,-44
#27984c 0,-86 0,-44 19,-38`);
  const WALD = [
    [168, 390, 0.85], [146, 396, 1.05], [320, 384, 0.7], [452, 386, 0.75], [580, 392, 0.8], [622, 388, 0.75],
    [646, 398, 1.05],
  ];
  /* Sturmwolken am linken Rand, der rechte Rand ist gespiegelt. Oben und unten gleich breit, sie stehen übereinander */
  const STURM = FAC(`#7d4bff 0,0 40,0 74,28 52,84 0,96
#5b2fd6 74,28 108,62 82,122 52,84
#6a3be6 0,96 52,84 82,122 60,180 0,196
#4a21a8 82,122 118,170 86,236 60,180
#5b2fd6 0,196 60,180 86,236 48,296 0,300
#3d17a8 86,236 104,290 70,344 48,296
#4a21a8 0,300 48,296 70,344 40,400 0,400`);
  const BLITZ = [[70, 96], [48, 164], [66, 160], [42, 236], [58, 232], [30, 318], [78, 218], [62, 222], [86, 146], [68, 150]];
  const PUFF = FAC(`#ffffff 0,30 22,6 48,14 70,-8 104,8 122,4 150,30
#cfe8ff 0,30 22,6 40,30
#dff1ff 48,14 70,-8 84,30 60,30`);
  function lobby(c) {
    const s = Math.min(h / 370, Math.max(w / 760, h / 700)),
      T = calm ? 0 : t,
      ox = w / 2 - 400 * s,
      oy = h - 500 * s,
      rand = w / 2 / s, // halbe Breite des Bilds in Einheiten
      see = oy + 388 * s,
      verlauf = (a, b, ...f) => {
        const G = c.createLinearGradient(0, a, 0, b);
        f.forEach((k, i) => G.addColorStop(i / (f.length - 1), k));
        return G;
      },
      male = l => l.forEach(([k, p]) => poly(c, p, k));
    rect(c, 0, 0, w, see + 1, verlauf(0, see, '#0a3fb8', '#1f8cf5', '#a5e4ff'));
    rect(c, 0, see, w, h - see, verlauf(see, h, '#3fa5ff', '#1572dd', '#0b57b8'));
    c.save();
    c.translate(ox, oy);
    c.scale(s, s);
    STRAHL.forEach(([k, p], i) =>
      poly(
        c,
        p.map(([x, y]) => [x + Math.sin(T * 0.2 + i) * 12, y < 0 ? -500 : y - 12]),
        k
      )
    );
    male(FERN);
    [[90, 96, 1.1, 0.9], [560, 70, 0.8, 0.8], [300, 150, 0.6, 0.7]].forEach(([x, y, z, a], i) => {
      c.save();
      c.globalAlpha = a;
      c.translate(x + Math.sin(T * 0.12 + i * 2) * 16, y);
      c.scale(z, z);
      male(PUFF);
      c.restore();
    });
    /* Die Wand steht hinter der Insel im Wasser und wird nach innen durchsichtig */
    const breit = Math.min(170, rand * 0.42);
    for (const m of [1, -1]) {
      c.save();
      c.translate(400 - m * rand, 0);
      c.scale(m, 1);
      const G = c.createLinearGradient(0, 0, breit, 0);
      G.addColorStop(0, '#5b2fd6e6');
      G.addColorStop(0.55, '#7d4bff8c');
      G.addColorStop(1, '#a98bff00');
      c.fillStyle = G;
      c.fillRect(0, -oy / s, breit, 388 + oy / s);
      c.translate(Math.sin(T * 0.5 + m) * 4 - 6, 0);
      c.scale(breit / 170, 1);
      for (let y = -12; y > -oy / s - 400; y -= 400) {
        c.save();
        c.globalAlpha = 0.62; // Wolken, keine Felsen: der Himmel scheint durch
        c.translate(0, y);
        male(STURM);
        c.restore();
      }
      if (!calm && Math.sin(t * 1.7 + m * 2) > 0.94) poly(c, BLITZ, '#fff7b8');
      c.restore();
    }
    /* Glanz auf dem Wasser */
    [[-60, 404, 70], [30, 446, 90], [110, 486, 120], [360, 490, 90], [560, 484, 130], [716, 430, 80], [800, 404, 60]]
      .forEach(([x, y, b], i) => {
        const X = x + Math.sin(T * 0.5 + i * 1.7) * 10;
        poly(c, [[X, y], [X + b * 0.4, y - 2], [X + b, y], [X + b * 0.5, y + 2.5]], '#a5e4ff80');
      });
    male(ISL);
    male(BAU);
    for (const [x, y, z] of WALD) {
      c.save();
      c.translate(x, y);
      c.scale(z, z);
      male(BAUM);
      c.restore();
    }
    c.globalAlpha = 0.5 + Math.sin(T * 2.4) * 0.15;
    poly(c, [[372, 250], [428, 250], [417, 414], [383, 414]], verlauf(250, 414, '#fff27a00', '#fff27acc'));
    c.globalAlpha = 1;
    c.save();
    c.translate(400, 416);
    c.scale(1.05, 1.05);
    chest(c, { x: 0, y: 0, p: 0 });
    c.restore();
    c.restore();
    const [gx, gy, gs] =
      w < 620 ? [0.5, 0.12, 1.15] : w < 1040 ? [0.84, 0.2, 1.25] : [0.9, 0.3, Math.min(1.7, h / 370)];
    glider(
      c,
      w * gx + Math.sin(t * 0.7) * w * 0.03,
      h * gy + Math.sin(t * 1.3) * 6,
      gs,
      Math.sin(t * 0.7 + 1.5) * 0.12
    );
  }

  /* ---------- Online: die Runde läuft auf dem Server ---------- */
  /* Der Browser bewegt nur die eigene Figur und zeigt, was der Server meldet. */
  const WK = Object.keys(WP),
    KR = ['ph', 'wait', 'sh', 'x', 'y', 'r', 'nx', 'ny', 'nr', 'ox', 'oy', 'or'],
    wer = id => g.men[id] || null,
    teil = id => g.I.ob.find(o => o.id === id);
  const ort = p => [Math.round(p.x), Math.round(p.y), Math.round((((p.a % TAU) + TAU) % TAU) * 1000)];
  /* Gleiche Zahl, gleiche Insel: So bauen Server und Browser dieselbe Karte. quer ist die Quersumme zum Vergleichen. */
  function saat(n, f) {
    const alt = Math.random;
    Math.random = zufall(n);
    try {
      return f();
    } finally {
      Math.random = alt;
    }
  }
  const quer = I => {
    let s = 0;
    for (const l of [I.ob, I.chests, I.items])
      for (const o of l) s = (Math.imul(s, 31) + Math.round(o.x) * 7 + Math.round(o.y)) | 0;
    return s;
  };
  /* Vor dem Schuss erfährt der Server eine neue Haltung: im Sprint nimmt er keinen an */
  const schuss = (e, s) => {
    if (haltung(e) !== g.mh) melden(0);
    Netz.sag(['f', ...ort(e), Math.round(Netz.sicht() * 1000), ...s.map(d => Math.round(d * 1000))]);
  };
  flach.sende = schuss;
  function beitritt(d) {
    const I = saat(d.saat, island);
    if (quer(I) !== d.quer) {
      Netz.getrennt('fn', 4000);
      return false;
    }
    runde(I, LV[d.lv], d.a, d.q);
    g.on = true;
    g.T0 = d.T0;
    g.tg = d.tg;
    g.all = d.leute.map(([n, f, m]) => person(n, COL[f], { mensch: !!m, wait: true }));
    const tms = [];
    d.leute.forEach((l, i) => (tms[l[3]] = tms[l[3]] || []).push(g.all[i]));
    for (let i = 0; i < tms.length; i++) team(tms[i] || []);
    g.p = g.all[d.ich];
    g.p.wait = false;
    hofstaat(d.hp);
    for (const e of g.npc) e.wait = true;
    KR.forEach((k, i) => (g.st[k] = d.st[i]));
    return true;
  }
  /* Die anderen laufen auf der Spur, die der Server meldet. Wer weit weg ist, wird nicht gemeldet und ist unsichtbar.
     */
  function andere(dt) {
    const T = Netz.sicht();
    for (const e of g.men) {
      if (e === g.p || e.dead) continue;
      const l = e.sp;
      if (!l || T - l[l.length - 1][0] > 0.6) {
        e.wait = true;
        e.sp = null;
        e.air = 0;
        if (e.boss) e.q.on = false;
        continue;
      }
      if (l[0][0] > T && e.wait) continue;
      const neu = e.wait, x = e.x, y = e.y;
      Netz.folge(e, T);
      e.hit -= dt;
      e.hop -= dt;
      e.chop = Math.max(0, e.chop - dt);
      if (neu) {
        e.wait = false;
        e.z = H(e.x, e.y);
        e.wet = wet(e.x, e.y);
        continue;
      }
      if (e.down) e.hilfe = e.gehilft ? Math.min(1, e.hilfe + dt / HILFE) : Math.max(0, e.hilfe - dt * 0.6);
      if (e.air > 0) {
        e.air = Math.max(0.01, e.air - dt);
        continue;
      }
      e.mv = e.lauf;
      stand(e);
      tritt(e, Math.hypot(e.x - x, e.y - y));
    }
  }
  function melden(dt) {
    // eine neue Haltung geht sofort hinaus
    const h = haltung(g.p);
    if ((g.mode !== 'run' && g.mode !== 'fall') || ((g.mz = (g.mz || 0) - dt) > 0 && h === g.mh)) return;
    g.mz = Math.max(0, g.mz + 0.05);
    g.mh = h;
    const m = ['p', ...ort(g.p), (g.p.mv ? 1 : 0) | (h << 2)], s = m.join();
    if (s === g.ms && ++g.mt < 10) return;
    g.ms = s;
    g.mt = 0;
    Netz.sag(m);
  }
  const post = {
    t(T, ps, ich) {
      for (const [id, x, y, a, st, ...r] of ps) {
        const e = wer(id);
        if (!e || e === g.p || e.dead) continue;
        Netz.spur(e, [T, x, y, a / 1000]);
        e.lauf = !!(st & 1);
        stellt(e, (st >> 8) & 7);
        if (st & 2) e.hit = 0.1;
        e.crown = !!(st & 4);
        if (e.boss) e.q.on = !!(st & 8);
        if (!e.down && st & 32) e.hilfe = 0;
        e.down = !!(st & 32);
        e.gehilft = !!(st & 64);
        if (st & 16) {
          e.air = r.shift() / 100;
          e.dauer = r.shift() / 100;
        } else if (e.air > 0) landen(e);
        if (r.length) {
          [e.hp, e.sh] = r;
          e.i = 0;
          e.w = [r[2] < 0 ? null : { k: WK[Math.floor(r[2] / 10)], r: r[2] % 10, m: 1 }, null, null];
        }
      }
      if (ich) {
        [g.p.hp, g.p.sh, g.p.wood] = ich;
        const f = ich[3] | 0, p = g.p;
        if (!p.down && f & 1) p.hilfe = 0;
        p.down = !!(f & 1);
        p.gehilft = !!(f & 2);
      }
    },
    f(id, x, y, a, k, r, ...s) {
      const e = wer(id);
      if (!e) return;
      if (e.wait) {
        e.x = x;
        e.y = y;
        e.z = H(x, y);
      }
      e.a = a / 1000;
      salve(
        e,
        x,
        y,
        e.z,
        WK[k],
        r,
        s.map(d => d / 1000),
        [],
        e.mensch ? 1 : 0.4
      );
    },
    it(id, x, y, k, ...r) {
      const o = { id, x, y, z: 0.25, k };
      if (k === 'w') o.w = { k: WK[r[0]], r: r[1], m: r[2] };
      else if (r[0]) o.big = 1;
      const l = g.I.items,
        i = l.findIndex(o => o.id === id);
      if (i < 0) l.push(o);
      else l[i] = o;
    },
    iw(id, ich) {
      const l = g.I.items,
        i = l.findIndex(o => o.id === id);
      if (i < 0) return;
      const [o] = l.splice(i, 1);
      if (ich) {
        if (o.k === 'kr') g.p.crown = true;
        zeige.nimm(g.p, o);
      }
    },
    waf(i, ws, rel) {
      const p = g.p;
      p.w = ws.map((q, j) => {
        if (!q) return null;
        const W = { k: WK[q[0]], r: q[1], m: q[2] }, a = p.w[j];
        if (rel == null && a && a.k === W.k && a.r === W.r) W.m = a.m;
        return W;
      });
      if (i >= 0 && p.i !== i) {
        p.i = i;
        p.rel = 0;
      }
      if (rel != null) p.rel = rel / 100;
      bar();
    },
    tr(id, d, x, y, f) {
      const e = wer(id);
      g.p.dmg = (g.p.dmg || 0) + d;
      if (e) treffer(e, d, g.p, x, y, !!(f & 1), !!(f & 2), !!(f & 4));
    },
    au(d, x, y, f, by, hp, sh) {
      const p = g.p;
      p.hp = hp;
      p.sh = sh;
      p.ruhe = 0;
      p.last = wer(by);
      treffer(p, d, p.last, x, y, !!(f & 1), !!(f & 2), !!(f & 4));
    },
    zap(d, hp) {
      g.p.hp = hp;
      g.p.ruhe = 0;
      g.p.last = null;
      zeige.zap(g.p, d);
    },
    wa(id, x, y, a) {
      wand({ id, x, y, a: a / 1000 });
    },
    br(id) {
      const o = teil(id);
      if (o) bruch(o);
    },
    fa(id) {
      const o = teil(id);
      if (o) faellt(o);
    },
    ho(id, b) {
      const e = wer(id), o = teil(b);
      if (e && o && e !== g.p) hacken(e, o);
    },
    tu(id) {
      const c = g.I.chests.find(c => c.id === id);
      if (c) oeffnen(c);
    },
    raus(id, by, n) {
      const e = wer(id);
      if (!e || e.dead) return;
      if (by === -2) e.weg = 1;
      e.last = wer(by);
      raus(e, e.last);
      if (e.boss) sieg(e, e.last);
      else if (!e.wache && !g.p.dead) noch(n);
    },
    st(...a) {
      KR.forEach((k, i) => (g.st[k] = a[i]));
    },
    nieder(id, by) {
      const e = wer(id);
      if (!e || e.dead || e.down) return;
      e.last = wer(by);
      nieder(e, e.last);
    },
    auf(id, by) {
      const e = wer(id), b = wer(by);
      if (e && b && e.down) auf(e, b);
    },
    tot(a) {
      zusehen();
      const e = wer(a);
      if (e) {
        g.auge = e;
        zuschauen();
      }
    },
    wach() {
      zeige.wach(g.boss);
    },
    wut(ps) {
      wut(
        g.boss,
        ps.map(p => wache(...p))
      );
    },
    kranz(a) {
      kranz(g.boss, a / 1000);
    },
    zo(d, zs) {
      drohe(
        g.boss,
        d / 100,
        zs.map(([b, x, y, r, l]) => ({ k: b ? 'blitz' : 'stampf', x, y, r, l: l / 100, m: l / 100 }))
      );
    },
    stoss(x, y) {
      g.p.kx = x;
      g.p.ky = y;
    },
    zurueck(x, y) {
      g.p.x = x;
      g.p.y = y;
      g.p.kl = null;
      stand(g.p);
    },
    ab(x, y) {
      if (g.mode === 'fly') ab(x, y);
    },
    ende(place, k, a) {
      g.p.k = k;
      g.auge = wer(a);
      finish(place);
    },
    auge(id) {
      g.auge = wer(id);
      zuschauen();
    },
    aus(id) {
      const e = wer(id);
      g.aus = true;
      if (g.mode === 'seh' && ST.mode !== 'over')
        over(
          `<div class="box small"><h2>Runde vorbei</h2><p>${e ? (g.tg > 1 ? `Das Team von ${esc(e.n)} hat gewonnen.` : esc(e.n) + ' ist als Letzter auf der Insel.') : 'Von euch ist keiner mehr übrig.'}</p><div class="stack"><button class="btn" data-act="nochmal">Nochmal</button><button class="btn alt" data-act="menu">Zur Lobby</button></div></div>`
        );
      const b = $('menu').querySelector('[data-act=seh]');
      if (b) b.remove();
    },
  };
  /* Nach dem Ausscheiden zuschauen: Klick oder Leertaste wechselt zum Nächsten */
  function zuschauen() {
    const e = $('fnSeh');
    if (!e) return;
    const an = g.mode === 'seh' && !!g.auge;
    $('hud').classList.toggle('seh', an);
    e.hidden = !an;
    if (an) put('fnSeh', `Du siehst ${g.auge === g.p ? 'die Insel' : g.auge.n}` + (ST.touch ? '' : ' [Leertaste]'));
  }
  /* Warteraum. leute: [Nummer, Name, Farbe, bereit, Team], rest: Sekunden bis zum Start oder null, lv: Schwierigkeit,
     drin: wie viele noch in einer Runde sind, m: Teamgröße, fu: je Team, ob Computer die freien Plätze füllen. Gezeigt
     werden die belegten Teams und ein freies zum Beitreten. */
  function raum(leute, ich, rest, lv, drin, m = 1, fu = []) {
    const b = leute.find(l => l[0] === ich),
      mt = b ? b[4] : 0,
      li = l => Netz.platz({ farbe: Netz.FARBE[l[2]], name: l[1], du: l[0] === ich, ok: l[3] });
    let liste = `<ul>${leute.map(li).join('')}</ul>`;
    if (m > 1) {
      const T = fu.map((_, t) => leute.filter(l => l[4] === t)),
        frei = T.findIndex(l => !l.length);
      liste = `<div class="teams">${T.map((l, t) => (l.length || t === frei ? `<section class="${t === mt ? 'mein' : ''}"><h3>Team ${t + 1} <small>${l.length}/${m}</small></h3><ul>${l.map(li).join('')}</ul>${t === mt ? `<button class="tog" data-act="nz-fuell" aria-pressed="${!!fu[t]}">Mit Computern auffüllen <b>${fu[t] ? 'Ja' : 'Nein'}</b></button>` : l.length < m ? `<button class="btn alt" data-act="nz-team" data-t="${t}">Beitreten</button>` : ''}</section>` : '')).join('')}</div>`;
    }
    Netz.raum({
      titel: `Warteraum ${TEAM[m - 1] || ''}`,
      oben:
        liste + (drin ? `<p class="nzh">${drin === 1 ? 'Einer ist' : drin + ' sind'} noch in einer Runde.</p>` : ''),
      unten: `<p class="nzh">Computer füllen auf ${ALLE} Spieler auf${m > 1 ? ', Gegnerteams sind immer voll' : ''}. Schwierigkeit: ${LV[lv].n}.</p>`,
      an: b && b[3],
      rest,
      los: 'nz-bereit',
      raus: ['menu', 'Zurück'],
      ruhe: 'Drück auf Bereit, dann geht es los.',
    });
  }
  function los() {
    const h = {
      raum: (...a) => {
        g = null;
        raum(...a);
      },
      start: d => play(d),
      weg: c => Netz.getrennt('fn', c),
    };
    for (const k in post)
      h[k] = (...a) => {
        if (g && g.on) post[k](...a);
      };
    Netz.auf(['hallo', FASSUNG, 'fn', S.name, S.lvl.fn, modus()], h);
  }

  /* Knöpfe auf dem Handy, in 2D und 3D: jeder schaltet um */
  const KNOPF = [
    ['eil', 'fnKe', 'Sprinten', '<path d="M4 5l7 7-7 7M12 5l7 7-7 7"/>'],
    ['duck', 'fnKd', 'Ducken', '<path d="M5 8l7 7 7-7M5 20h14"/>'],
    ['ziel', 'fnKz', 'Zielen', '<circle cx="12" cy="12" r="6"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6"/>'],
  ]
    .map(
      ([a, id, n, p]) =>
        `<button id="${id}" class="f3k fnk" data-hud="${a}" aria-label="${n}" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg></button>`
    )
    .join('');
  /* Welche Maustasten sind unten? Kommt die zweite dazu, meldet der Browser nur eine Bewegung */
  const tasten = e => {
    const f = !!(e.buttons & 1);
    if (f && !fire) klick = true;
    fire = f;
    g.zielt = !!(e.buttons & 2);
  };
  return {
    resize,
    draw,
    update,
    online: () => !!(g && g.on),
    toene: {
      ok() {
        Snd.tone(520, 780, 0.09, 'square', 0.04);
        Snd.tone(780, 1040, 0.12, 'square', 0.04, 0.08);
      },
      klick: (f = 360, f2 = 540, d = 0.07, v = 0.035) => Snd.tone(f, f2, d, 'square', v),
    },
    // wer beim Zuschauen geht, bekommt den Platz, den sein Team gerade sicher hat
    leave() {
      hush();
      fire = false;
      stick = aimT = null;
      if (g) g.zielt = g.eil = false;
      if (g && !g.on && g.mode === 'seh' && !g.done) wertung(g.teams.filter(t => !t.aus).length);
    },
    idleInit() {
      g = null;
      hush();
    },
    idle(dt) {
      t += dt;
      if (g) funken(dt);
    },
    menu() {
      const r = S.rec.fn, M = modus(), F = S.fnF !== false;
      return `<div class="box title"><h2>Letzte Insel</h2><p>${ALLE} springen ab, ein Team bleibt übrig. Spiel allein, im Duo, Trio oder Squad. Fünf Landschaften mit Bergen, Flüssen und Seen, Truhen, Holz und ein Sturm. In der Königsburg wartet RxttenKoenig. Wer ihn besiegt, bekommt die beste Beute der Insel.</p>${seg(
        'Schwierigkeit',
        LV.map(l => l.n),
        S.lvl.fn
      )}<div class="seg" role="group" aria-label="Teamgröße">${TEAM.map((n, i) => `<button data-act="fnm" data-m="${i + 1}" aria-pressed="${i + 1 === M}">${n}</button>`).join('')}</div>${M > 1 ? `<button class="tog" data-act="fnf" aria-pressed="${F}">Team mit Computern auffüllen <b>${F ? 'Ja' : 'Nein'}</b></button><p class="keys"><span>Gegnerteams sind immer voll besetzt</span></p>` : ''}<button class="btn big" data-act="start">Spielen</button>${Netz.knopf('fn')}${r && r.best ? `<p class="rec">Bester Platz: ${r.best}, Siege: ${r.wins}${r.boss ? `, RxttenKoenig besiegt: ${r.boss}` : ''}</p>` : ''}${ST.touch ? '<p class="keys"><span>Links laufen, rechts halten zum Feuern, dazu Knöpfe für Sprint, Ducken und Zielen</span></p>' : hint([['WASD', 'laufen'], ['Umschalt', 'sprinten'], ['C', 'ducken, im Sprint rutschen'], ['Maus', 'umsehen und feuern'], ['Rechte Taste', 'genau zielen'], ['Q', 'Wand bauen'], ['E', 'nehmen, aufhelfen'], ['M', 'Karte'], ['1–3', 'Waffe']])}</div>`;
    },
    hud: () =>
      `<div class="tl"><div class="bars"><div id="fnSh" class="sh"><i></i><b id="fnShN">0</b></div><div id="fnHp" class="hp"><i></i><b id="fnHpN">100</b></div><div id="fnAd" class="ad weg" aria-hidden="true"><i></i></div></div><div id="fnTeam" class="team"></div><div id="fnFeed" aria-live="polite"></div></div><div class="tr"><button class="kbtn" data-hud="map" aria-label="Große Karte"><canvas id="fnMap"></canvas>${ST.touch ? '' : '<kbd>M</kbd>'}</button><div class="cnt"><span><svg viewBox="0 0 24 24"><path d="M12 12a5 5 0 1 0-.01 0zM3 22c0-5 4-8 9-8s9 3 9 8z"/></svg><b id="fnN">30</b></span><span><svg viewBox="0 0 24 24"><path d="M12 1v6M12 17v6M1 12h6M17 12h6M12 5a7 7 0 1 0 .01 0z" fill="none" stroke="currentColor" stroke-width="3"/></svg><b id="fnK">0</b></span></div><div id="fnT"></div><div id="fnLoc"></div></div><div id="fnBoss" hidden><b>RxttenKoenig</b><div><i></i><u></u></div></div><div id="fnMsg" class="msg" aria-live="polite"></div><button id="fnSwap" class="swap" data-hud="swap" hidden></button><button id="fnSeh" class="swap" data-hud="seh" hidden></button><button id="fnHilf" class="swap hilf" data-hold="hilf" hidden>Aufhelfen${ST.touch ? ' (halten)' : ' [E halten]'}</button><button id="fnGo" class="btn big go" data-hud="jump">Abspringen</button><div class="br"><button id="fnB" class="build" data-hud="build"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 5h20v5H2zM2 12h9v5H2zM13 12h9v5h-9zM2 19h20v3H2z"/></svg><b id="fnW">20</b>${ST.touch ? '' : '<kbd>Q</kbd>'}</button><div id="fnBar"></div></div>${ST.touch ? KNOPF : ''}`,
    start,
    act(a, el) {
      if (a === 'start') play();
      if (a === 'fnm' || a === 'fnf') {
        if (a === 'fnm') S.fnM = +el.dataset.m;
        else S.fnF = S.fnF === false;
        save();
        Snd.tone(440, 520, 0.05, 'square', 0.03);
        menu(ST.g.menu());
        const b = $('menu').querySelector(a === 'fnm' ? `[data-m="${S.fnM}"]` : '[data-act=fnf]');
        if (b) b.focus({ preventScroll: true });
      }
      if (a === 'online' || a === 'nz-los') Netz.act('fn', a, el, los);
      if (a === 'nz-bereit') Netz.sag(['bereit', +el.dataset.an, S.lvl.fn]);
      if (a === 'nz-team') Netz.sag(['team', +el.dataset.t]);
      if (a === 'nz-fuell') Netz.sag(['fuell', el.getAttribute('aria-pressed') === 'true' ? 0 : 1]);
      if (a === 'nochmal') {
        hush();
        g = null;
        $('hud').innerHTML = '';
        Netz.warte('Warteraum wird geöffnet …');
        Netz.sag(['neu']);
      }
      if (a === 'seh' && g) {
        setMode('play');
        $('cv').focus({ preventScroll: true });
        zuschauen();
      }
    },
    hudAct(a, el) {
      if (!g) return;
      if (a === 'jump') jump();
      if (a === 'build' && g.mode === 'run') bauen();
      if (a === 'eil') g.eil = !g.eil;
      if (a === 'duck') ducken();
      if (a === 'ziel') g.zielt = !g.zielt;
      if (a === 'swap') swap();
      if (a === 'seh') weiter();
      if (a === 'map' && g.mode !== 'end') gross();
      if (a === 'slot') waffe(+el.dataset.i);
    },
    down(x, y, e) {
      if (g.big) {
        gross(false);
        return;
      }
      if (g.mode === 'fly') {
        jump();
        return;
      }
      if (g.mode === 'seh') {
        weiter();
        return;
      }
      if (e.pointerType === 'touch') {
        if (x < w * 0.45 && !stick) stick = { id: e.pointerId, ox: x, oy: y, x, y };
        else if (!aimT) aimT = { id: e.pointerId, ox: x, oy: y, man: null };
        return;
      }
      mouse.on = true;
      mouse.x = x;
      mouse.y = y;
      tasten(e);
    },
    move(x, y, e) {
      if (ST.mode !== 'play') return;
      if (e.pointerType === 'touch') {
        if (stick && stick.id === e.pointerId) {
          stick.x = x;
          stick.y = y;
        }
        if (aimT && aimT.id === e.pointerId && Math.hypot(x - aimT.ox, y - aimT.oy) > 24)
          aimT.man = Math.atan2(y - aimT.oy, x - aimT.ox);
        return;
      }
      mouse.on = true;
      mouse.x = x;
      mouse.y = y;
      if (g) tasten(e);
    },
    up(x, y, e) {
      if (stick && stick.id === e.pointerId) stick = null;
      if (aimT && aimT.id === e.pointerId) aimT = null;
      if (e.pointerType !== 'touch' && g) tasten(e);
    },
    hold(a, on) {
      if (a === 'hilf' && g) g.halte = on;
    },
    wheel(d) {
      if (!g || g.mode !== 'run') return;
      const n = g.p.w.filter(Boolean).length;
      if (n > 1) {
        let i = g.p.i;
        do i = (i + d + 3) % 3;
        while (!g.p.w[i]);
        waffe(i);
      }
    },
    key(c) {
      if (!g) return;
      if (c === 'Space' && g.mode === 'fly') jump();
      if (c === 'Space' && g.mode === 'seh') weiter();
      if (c === 'KeyQ' && g.mode === 'run') bauen();
      if (c === 'KeyE' && !retten(g.p)) swap();
      if (c === 'KeyR' && g.mode === 'run') nachladen();
      if (c === 'KeyC') ducken();
      const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(c);
      if (i >= 0 && g.mode === 'run') waffe(i);
    },
    /* Das braucht der Server: dieselben Regeln, aber ohne Bild, Ton und eigenen Spieler */
    regeln: {
      GANG,
      kraft,
      haltung,
      voll,
      fallSchaden,
      hurt,
      LV,
      WP,
      WK,
      KR,
      NAMES,
      COL,
      TEAM,
      ALLE,
      saat,
      quer,
      island,
      runde,
      team,
      aufstellen,
      freund,
      person,
      schritt,
      feuer,
      lade,
      wall,
      hacken,
      hart,
      tausch,
      out,
      lebt,
      inside,
      wet,
      H,
      shove,
      hitBox,
      stumm() {
        for (const k in sfx) sfx[k] = () => {};
      },
      get g() {
        return g;
      },
      set g(v) {
        g = v;
      },
      set funk(f) {
        funk = f;
      },
    },
    /* Für den 3D-Modus (fn3r.js, fn3d.js): dieselben Bausteine, damit nichts doppelt im Code steht. Die 2D-Runde
       benutzt das nicht. */
    innen: {
      F,
      LV,
      RAR,
      RN,
      RM,
      WP,
      NAMES,
      COL,
      STORM,
      SDMG,
      R0,
      DAUER,
      TEAM,
      ALLE,
      HILFE,
      BLUT,
      KRIECH,
      GANG,
      haltung,
      voll,
      nach,
      weich,
      gang,
      schwung,
      walk,
      hinauf,
      kehrt,
      zieh,
      tritt,
      fallSchaden,
      stellt,
      eilig,
      ducken,
      BI,
      EDGE,
      STUFE,
      CELL,
      BERG,
      FELS,
      ROOF,
      CONT,
      ZELT,
      MASS,
      ICON,
      HC,
      polar,
      off,
      path,
      blob,
      inPoly,
      edge,
      slope,
      high,
      stueck,
      nass,
      at,
      cells,
      join,
      del,
      hitBox,
      shove,
      inside,
      H,
      wet,
      turn,
      frac,
      zuf,
      modus,
      freund,
      steht,
      kippt,
      fuehrer,
      team,
      fall,
      nieder,
      auf,
      helfbar,
      bluten,
      feinde,
      umwelt,
      kugeln,
      dick,
      give,
      loot,
      drop,
      konf,
      ring,
      beben,
      lade,
      bruch,
      shoot,
      feuer,
      salve,
      wall,
      wand,
      melde,
      zeige,
      hurt,
      treffer,
      out,
      raus,
      noch,
      feed,
      say,
      finish,
      wertung,
      result,
      person,
      kopf,
      wache,
      koenig,
      runde,
      aufstellen,
      hofstaat,
      nextZone,
      kreis,
      storm,
      stand,
      zielen,
      drohe,
      kranz,
      zorn,
      wut,
      sieg,
      knall,
      pickup,
      liegt,
      angebot,
      tausch,
      swap,
      waffe,
      nachladen,
      oeffnen,
      truhen,
      ab,
      landen,
      stoss,
      takt,
      hart,
      hacken,
      faellt,
      lebt,
      flug,
      retten,
      hilfe,
      zusehen,
      weiter,
      damals,
      funken,
      ortschaft,
      auge,
      nm,
      sfx,
      hush,
      air,
      leer,
      A,
      ambient,
      bar,
      hud,
      teamleiste,
      map,
      plan,
      lage,
      gross,
      karte,
      schrift,
      namen,
      zuschauen,
      WK,
      KR,
      wer,
      teil,
      ort,
      saat,
      quer,
      beitritt,
      andere,
      melden,
      raum,
      post,
      spr,
      get t() {
        return t;
      },
      set t(v) {
        t = v;
      },
      get w() {
        return w;
      },
      get h() {
        return h;
      },
      get g() {
        return g;
      },
      set g(v) {
        g = v;
      },
      get funk() {
        return funk;
      },
      set funk(f) {
        funk = f;
      },
      frisch() {
        mini = big = luft = null;
      },
    },
  };
})();
