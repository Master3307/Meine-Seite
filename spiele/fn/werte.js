'use strict';
/* Fortnite-Welt „Letzte Insel“: Battle Royale, von oben (2D) oder mit Höhe (3D). Abspringen, looten, klettern, bauen,
   den Sturm überleben. In der Königsburg wartet RxttenKoenig als Boss.
   Hier stehen alle Zahlen und Tabellen des Spiels, dazu FN: Darin trägt sich jede Datei aus spiele/fn/ mit ihrem Namen
   ein, und darin liegt der Stand der Runde, den sich alle teilen. Läuft auch auf dem Server. */
const FN = {
  g: null, // die laufende Runde
  t: 0, // Uhr für alles, was sich bewegt
  // Größe des Spielfelds, Maßstab, Maßstab für die ganze Insel
  w: 800,
  h: 500,
  sc: 1,
  fitS: 0.15,
  // gemalte Karten und der Himmel, null: beim nächsten Bild neu malen
  mini: null,
  big: null,
  luft: null,
  stick: null, // linker Daumen beim Laufen
  mouse: { x: 0, y: 0, on: false },
  funk: null, // nur auf dem Server: macht aus Ereignissen Nachrichten
  zeige: {}, // nur im Browser: was man von einem Ereignis sieht und hört, füllt effekte.js
};
FN.werte = (() => {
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
  const ROOF = [
    ['#ff6a6e', '#e8404d', '#b92a3c'], ['#25d0c0', '#12a69c', '#0b7a76'], ['#ffa53d', '#f07f14', '#bf5c06'],
    ['#7d8dff', '#5a67e8', '#3c45b5'], ['#ffffff', '#dbe8fa', '#b0c6e6'], ['#f3bd80', '#dc9d5e', '#b87c3e'],
    ['#b5713a', '#935727', '#6b3d1a'], ['#d8493f', '#b5322d', '#86211f'],
  ];
  const CONT = [
    ['#ff6a4d', '#d94a30', '#a93420'], ['#3d8bff', '#2a69cc', '#1c4a96'], ['#2ec4a6', '#1f9a82', '#14705e'],
    ['#ffc23d', '#dd9b1a', '#a9730c'],
  ],
    ZELT = [['#ff6a6e', '#c7384a'], ['#4d8dff', '#2a5cc4'], ['#8adf52', '#559f28'], ['#ffc23d', '#cf8a12']];

  /* Der Browser bewegt nur die eigene Figur und zeigt, was der Server meldet. */
  const WK = Object.keys(WP),
    KR = ['ph', 'wait', 'sh', 'x', 'y', 'r', 'nx', 'ny', 'nr', 'ox', 'oy', 'or'];
  return {
    F, LV, RAR, RN, RM, WP, NAMES, COL, STORM, SDMG, R0, DAUER, modus, TEAM, ALLE, HILFE, BLUT, KRIECH, GANG, BI, EDGE,
    REACH, STUFE, CELL, ROOF, CONT, ZELT, WK, KR,
  };
})();
