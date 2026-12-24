'use strict';
/* Minecraft: die Regeln der Welt. Blöcke, Gegenstände, Rezepte, Landschaft, Tiere und Monster. Läuft auf der Seite und
   auf dem Spielserver.
   Die Landschaft entsteht allein aus der Saat und muss überall gleich sein. Darum rechnet sie nur mit + - * / und ganzen
   Zahlen:
   Math.sin und Math.pow liefern in jedem Browser etwas andere letzte Stellen. */
const MCW = (() => {
  // ENDX: Mitte des Endes, es liegt weit rechts in derselben Welt, ab ENDM beginnt es, EY sein Boden; TAG: Sekunden je
  // Tag, CW: Breite eines Stücks, SEE: Wasserspiegel, TIEF: ab hier Schiefer, GLUT: ab hier Unterwelt, ALTY: so viel
  // tiefer liegen Karten aus der alten Fassung
  const TAG = 480,
    CW = 32,
    WY = 256,
    SEE = 66,
    BODEN = 60,
    TIEF = 100,
    GLUT = 196,
    REACH = 4.8,
    WEIT = 1e7,
    ALTY = 45,
    ENDX = 2e7,
    ENDM = 1.5e7,
    ENDB = 1e6,
    EY = 120,
    GRENZE = ENDX + ENDB;

  /* ---------- Blöcke ----------
     Die Reihenfolge ist das Speicherformat: Neues immer hinten anhängen, nie etwas verschieben.
     n/e Name, h Härte in Sekunden, w Werkzeug (p Spitzhacke, a Axt, s Schaufel), s nötige Stufe, d Beute (0 nichts,
     Nummer oder [Nummer, Anzahl]), t Bild,
     soft kein Hindernis, halb man steht drauf und läuft vorbei, stamm Hindernis nur ohne Krone (kappe: Hut eines
     Riesenpilzes), tor hält nur Tiere und Monster auf, klar lässt Licht durch, l Licht, boden braucht Halt, rutsch
     fällt nach, nie nicht setzbar
     Zustände (Richtung dir, an, Stufe stu) haben eigene Nummern, zu nennt den Grundblock. So reisen und liegen sie wie
     jeder andere Block. rs: was Redstone damit macht. */
  const B = [null],
    ID = {},
    setzN = (o, s) => {
      const i = s.indexOf('|');
      o.n = s.slice(0, i);
      o.e = s.slice(i + 1);
      return o;
    };
  const b = (k, s, o) => {
    if (k && ID[k] === undefined) ID[k] = B.length;
    B.push(setzN({ h: 0.5, k: 'natur', ...o }, s));
    return B.length - 1;
  };
  const stein = { w: 'p', s: 1, h: 1.1, k: 'stein' },
    boden = { w: 's', h: 0.4 },
    pfl = { soft: 1, boden: 1, h: 0.05 },
    holz = { w: 'a', h: 0.9, k: 'holz' },
    nutz = { h: 0.8, k: 'nutz' };
  b('laubboden', 'Laubboden|Leafy Soil', { ...boden, d: 2, c: '#e0762a' });
  b('erde', 'Erde|Dirt', { ...boden, c: '#8a5a36' });
  b('stein', 'Stein|Stone', { ...stein, c: '#8f8a86' });
  b('schiefer', 'Schiefer|Slate', { ...stein, h: 1.5, c: '#575466' });
  b('stamm', 'Stamm|Log', { ...holz, stamm: 1, c: '#6b4226' });
  b('laub', 'Laub|Leaves', { h: 0.18, halb: 1, klar: 1, k: 'holz', c: '#d8621f' });
  b('bretter', 'Bretter|Planks', { ...holz, h: 0.5, c: '#c08a52' });
  b('kohleerz', 'Kohleerz|Coal Ore', { ...stein, h: 1.2, c: '#2b2a35' });
  b('eisenerz', 'Eisenerz|Iron Ore', { ...stein, h: 1.4, s: 2, c: '#e0a178' });
  b('kristall', 'Kristall|Crystal', { ...stein, h: 1.7, s: 3, l: 6, c: '#45dccb' });
  b('fackel', 'Fackel|Torch', { soft: 1, boden: 1, h: 0.05, l: 14, k: 'licht', c: '#ffd25a' });
  b('fels', 'Urgestein|Bedrock', { h: 1e9, nie: 1, c: '#222222' });

  const FARBE = [
    ['Weiß', 'White', '#e9ecec', 1], ['Hellgrau', 'Light Gray', '#9b9f9f', 1], ['Grau', 'Gray', '#565c60', 1],
    ['Schwarz', 'Black', '#23242a', 1], ['Braun', 'Brown', '#7a4b2a', 1], ['Rot', 'Red', '#b0302a', 1],
    ['Orang', 'Orange', '#e8772e', 1], ['Gelb', 'Yellow', '#f2c53d', 1],
    ['Hellgrün', 'Lime', '#7fc234', 1], ['Grün', 'Green', '#4e7a2a', 1], ['Türkis', 'Cyan', '#1f8f98', 1],
    ['Hellblau', 'Light Blue', '#4aaede', 1], ['Blau', 'Blue', '#36409f', 1], ['Lila', 'Purple', '#7a35ad', 0],
    ['Magenta', 'Magenta', '#c04ab6', 0], ['Rosa', 'Pink', '#ee94b4', 0],
  ];
  for (const [k, end, de, en, o] of [
    ['wolle', 'e', ' Wolle', ' Wool', { h: 0.35 }], ['beton', 'er', ' Beton', ' Concrete', { ...stein }],
    ['terra', 'e', ' Terrakotta', ' Terracotta', { ...stein, h: 0.9 }],
    ['glasur', 'e', ' Glasurkeramik', ' Glazed Ceramic', { ...stein, h: 0.9 }],
    ['buntglas', 'es', ' Glas', ' Stained Glass', { h: 0.25, klar: 1 }],
    ['lampe', 'e', ' Lampe', ' Lamp', { h: 0.3, l: 14, licht: 1 }],
    ['bunt', 'e', ' Backsteine', ' Bricks', { ...stein }],
    ['kerze', 'e', ' Kerze', ' Candle', { soft: 1, boden: 1, h: 0.05, l: 9 }],
  ])
    for (const [f, e, c, q] of FARBE) b(k, f + (q ? end : '') + de + '|' + e + en, { ...o, k: 'farbe', c, t: [k, c] });

  /* Hölzer: Rinde, Schnittfläche, Bretter, Laub, Wuchs. Nummer 0 ist das alte Herbstholz, von dem es Stamm, Laub und
     Bretter schon gibt. */
  const HOLZ = [
    ['Herbst', 'Autumn', '#6b4226', '#c99a62', '#c08a52', '#d8621f', 'rund'],
    ['Eichen', 'Oak', '#6b5433', '#c0a06a', '#b08d57', '#55902f', 'rund'],
    ['Birken', 'Birch', '#dfddd2', '#dccb92', '#d6c48c', '#86b04a', 'hoch'],
    ['Fichten', 'Spruce', '#47321f', '#8f6f47', '#7a5a36', '#356348', 'kegel'],
    ['Tropen', 'Jungle', '#5d4b27', '#bd9365', '#ab7b54', '#35982c', 'riese'],
    ['Akazien', 'Acacia', '#6f675d', '#c8743f', '#b8623a', '#86a033', 'schirm'],
    ['Schwarzeichen', 'Dark Oak', '#3b2a19', '#674a2b', '#4a321c', '#2f6326', 'breit'],
    ['Kirsch', 'Cherry', '#3f2833', '#e9bcb4', '#e4b3ad', '#f3a9ca', 'breit'],
    ['Mangroven', 'Mangrove', '#5b4231', '#95433f', '#7a3733', '#4f8c3c', 'wurzel'],
    ['Palmen', 'Palm', '#92724a', '#dfc186', '#d2ad6c', '#5fb03f', 'palme'],
    ['Karmesin', 'Crimson', '#5e202d', '#8f3d5a', '#6f354e', '#95161f', 'pilz'],
    ['Wirr', 'Warped', '#2b5c57', '#43968e', '#307370', '#169185', 'pilz'],
  ];
  const HART = [
    q => b('', q[0] + 'stamm|' + q[1] + ' Log', { ...holz, stamm: 1, c: q[2], t: ['stamm', q[2]] }),
    q => b('', q[0] + 'laub|' + q[1] + ' Leaves', { h: 0.18, halb: 1, klar: 1, k: 'holz', c: q[5], t: ['laub', q[5]] }),
    q => b('', q[0] + 'bretter|' + q[1] + ' Planks', { ...holz, h: 0.5, c: q[4], t: ['bretter', q[4]] }),
    q =>
      b('', 'Geschälter ' + q[0] + 'stamm|Stripped ' + q[1] + ' Log', {
        ...holz, h: 0.7, c: q[3], t: ['schael', q[3], q[2]],
      }),
    q => b('', q[0] + 'parkett|' + q[1] + ' Parquet', { ...holz, h: 0.5, c: q[4], t: ['parkett', q[4]] }),
    q => b('', q[0] + 'fachwerk|' + q[1] + ' Timber Frame', { ...holz, h: 0.6, c: q[2], t: ['fachwerk', q[4]] }),
    q => b('', q[0] + 'zaun|' + q[1] + ' Fence', { ...holz, h: 0.4, tor: 1, klar: 1, c: q[4], t: ['zaun', q[4]] }),
    q => b('', q[0] + 'setzling|' + q[1] + ' Sapling', { ...pfl, k: 'holz', c: q[5], t: ['setzling', q[5], q[2]] }),
  ];
  const HZ = HART.map((f, k) => HOLZ.map((q, i) => (i || k > 2 ? f(q) : 5 + k))),
    [STAMM, LAUB, BRETT, SCHAEL, PARKETT, FACH, ZAUN, KEIM] = HZ;

  /* Gesteine, jedes in sechs Arten */
  const FELS = [
    ['Granit', 'Granite', '#a0705c'], ['Diorit', 'Diorite', '#cfcfd2'], ['Andesit', 'Andesite', '#8a8d8c'],
    ['Tuff', 'Tuff', '#6c6e64'], ['Marmor', 'Marble', '#ece7e2'], ['Kalkstein', 'Limestone', '#cdbf9b'],
    ['Basalt', 'Basalt', '#4d4e55'], ['Schwarzstein', 'Blackstone', '#2c272f'],
    ['Sandstein', 'Sandstone', '#dccb94'], ['Rotsandstein', 'Red Sandstone', '#b9622c'],
    ['Netherrack', 'Netherrack', '#6e2f2f'], ['Endstein', 'End Stone', '#dde0a0'],
    ['Prismarin', 'Prismarine', '#63a496'], ['Quarz', 'Quartz', '#ede6de'],
  ];
  const felsart = ([n, e, c]) => {
    for (const [k, de, en, p] of [
      ['', '', '', 'roh'], ['p', 'Polierter ', 'Polished ', 'poliert'], ['z', 'ziegel', ' Bricks', 'ziegel'],
      ['f', 'fliesen', ' Tiles', 'fliesen'], ['s', 'säule', ' Pillar', 'saeule'],
      ['g', 'Gemeißelter ', 'Chiseled ', 'relief'],
    ])
      b(
        n.toLowerCase() + (k && '_' + k),
        (de.endsWith(' ') ? de + n : n + de) + '|' + (en.endsWith(' ') ? en + e : e + en),
        { ...stein, h: n === 'Netherrack' || /sand/i.test(n) ? 0.7 : 1.2, c, t: [p, c] }
      );
  };
  FELS.forEach(felsart);
  for (const [k, s, c, p] of [
    ['bruch', 'Bruchstein|Cobblestone', '#85807c', 'bruch'],
    ['moosbruch', 'Bemooster Bruchstein|Mossy Cobblestone', '#85807c', 'bruch+moos'],
    ['steinz', 'Steinziegel|Stone Bricks', '#8f8a86', 'ziegel'],
    ['moosz', 'Bemooste Steinziegel|Mossy Stone Bricks', '#8f8a86', 'ziegel+moos'],
    ['rissz', 'Rissige Steinziegel|Cracked Stone Bricks', '#8f8a86', 'ziegel+riss'],
    ['steing', 'Gemeißelter Stein|Chiseled Stone', '#8f8a86', 'relief'],
    ['steinp', 'Polierter Stein|Polished Stone', '#9a9591', 'poliert'],
    ['steins', 'Steinsäule|Stone Pillar', '#8f8a86', 'saeule'],
    ['steinf', 'Steinfliesen|Stone Tiles', '#8f8a86', 'fliesen'],
    ['schieferb', 'Bruchschiefer|Cobbled Slate', '#575466', 'bruch'],
    ['schieferp', 'Polierter Schiefer|Polished Slate', '#575466', 'poliert'],
    ['schieferz', 'Schieferziegel|Slate Bricks', '#575466', 'ziegel'],
    ['schieferr', 'Rissige Schieferziegel|Cracked Slate Bricks', '#575466', 'ziegel+riss'],
    ['schieferf', 'Schieferfliesen|Slate Tiles', '#4c495a', 'fliesen'],
    ['schiefers', 'Schiefersäule|Slate Pillar', '#575466', 'saeule'],
    ['schieferg', 'Gemeißelter Schiefer|Chiseled Slate', '#575466', 'relief'],
  ])
    b(k, s, { ...stein, c, t: [p, c] });

  /* Erze in Stein und Schiefer, Beute siehe unten */
  const ERZE = [
    ['kohle', 'Kohle', 'Coal', '#2b2a35', 1], ['eisen', 'Eisen', 'Iron', '#d8966a', 2],
    ['kupfer', 'Kupfer', 'Copper', '#d2734a', 2], ['gold', 'Gold', 'Gold', '#f4c93c', 3],
    ['redstone', 'Redstone', 'Redstone', '#d8231f', 3], ['lapis', 'Lapislazuli', 'Lapis Lazuli', '#2c50c0', 2],
    ['smaragd', 'Smaragd', 'Emerald', '#25c35c', 3], ['diamant', 'Diamant', 'Diamond', '#62e6e0', 3],
  ];
  for (const [k, n, e, c, s] of ERZE) {
    if (s > 1 && k !== 'eisen')
      b(k + 'erz', n + 'erz|' + e + ' Ore', {
        ...stein, h: 1.5, s, c, t: ['erz', 'stein', c], l: k === 'redstone' ? 3 : 0,
      });
    b(k + 'erzT', 'Schiefer-' + n + 'erz|Slate ' + e + ' Ore', {
      ...stein, h: 1.8, s, c, t: ['erz', 'schiefer', c], l: k === 'redstone' ? 3 : 0,
    });
  }
  b('quarzerz', 'Netherquarzerz|Nether Quartz Ore', {
    ...stein, h: 1, s: 2, c: '#ede6de', t: ['erz', 'netherrack', '#f2ece4'],
  });
  b('nethergold', 'Nethergolderz|Nether Gold Ore', {
    ...stein, h: 1, s: 2, c: '#f4c93c', t: ['erz', 'netherrack', '#f4c93c'],
  });
  b('schrott', 'Antiker Schrott|Ancient Debris', { ...stein, h: 4, s: 4, c: '#6b4a3f', t: ['schrott', '#6b4a3f'] });
  for (const [k, s, c, p] of [
    ['kohleb', 'Kohleblock|Block of Coal', '#24232c', 'metall'],
    ['eisenb', 'Eisenblock|Block of Iron', '#d9d9d9', 'metall'],
    ['kupferb', 'Kupferblock|Block of Copper', '#c86c48', 'metall'],
    ['goldb', 'Goldblock|Block of Gold', '#f7cf45', 'metall'],
    ['redstoneb', 'Redstoneblock|Block of Redstone', '#b51a12', 'metall'],
    ['lapisb', 'Lapislazuliblock|Block of Lapis Lazuli', '#2747a8', 'metall'],
    ['smaragdb', 'Smaragdblock|Block of Emerald', '#2fca62', 'juwel'],
    ['diamantb', 'Diamantblock|Block of Diamond', '#6de8e2', 'juwel'],
    ['netheritb', 'Netheritblock|Block of Netherite', '#443c40', 'metall'],
    ['amethystb', 'Amethystblock|Block of Amethyst', '#8f62c8', 'kristallin'],
    ['kristallb', 'Kristallblock|Crystal Block', '#45dccb', 'kristallin'],
    ['rohkupfer', 'Angelaufenes Kupfer|Exposed Copper', '#a67a5f', 'metall'],
    ['gruenkupfer', 'Verwittertes Kupfer|Weathered Copper', '#6a9670', 'metall'],
    ['altkupfer', 'Oxidiertes Kupfer|Oxidized Copper', '#4fa68a', 'metall'],
    ['kupferf', 'Kupferfliesen|Copper Tiles', '#c86c48', 'fliesen'],
    ['altkupferf', 'Oxidierte Kupferfliesen|Oxidized Copper Tiles', '#4fa68a', 'fliesen'],
    ['goldz', 'Goldziegel|Gold Bricks', '#f0c23c', 'ziegel'],
    ['eisenf', 'Eisenplatten|Iron Plates', '#bfc3c6', 'platten'],
  ])
    b(k, s, { ...stein, h: 1.6, s: 2, c, t: [p, c], l: p === 'kristallin' ? 5 : 0, k: 'schatz' });

  /* Böden */
  for (const [k, s, c, p, o] of [
    ['gras', 'Grasblock|Grass Block', '#6cae3e', 'gras'],
    ['schneegras', 'Verschneiter Grasblock|Snowy Grass Block', '#eef6fa', 'gras'],
    ['podsol', 'Podsol|Podzol', '#7a5327', 'gras'], ['myzel', 'Myzel|Mycelium', '#8a7a86', 'gras'],
    ['savannengras', 'Savannengras|Savanna Grass Block', '#b3a94a', 'gras'],
    ['dschungelgras', 'Dschungelgras|Jungle Grass Block', '#3fa52c', 'gras'],
    ['grob', 'Grobe Erde|Coarse Dirt', '#75502f', 'erde'], ['wurzelerde', 'Wurzelerde|Rooted Dirt', '#82583a', 'erde'],
    ['schlamm', 'Schlamm|Mud', '#4a4248', 'erde'], ['ton', 'Tonblock|Clay', '#9ea4b0', 'glatt'],
    ['sand', 'Sand|Sand', '#e0cf9a', 'sand', { rutsch: 1 }],
    ['rotsand', 'Roter Sand|Red Sand', '#bd6a2f', 'sand', { rutsch: 1 }],
    ['kies', 'Kies|Gravel', '#857f7c', 'kies', { rutsch: 1 }],
    ['schnee', 'Schneeblock|Snow Block', '#f2f8fb', 'glatt'], ['moos', 'Moosblock|Moss Block', '#5f7a2e', 'moos'],
    ['seelensand', 'Seelensand|Soul Sand', '#52402f', 'seele'],
    ['seelenerde', 'Seelenerde|Soul Soil', '#4b3a2c', 'erde'],
    ['karmin', 'Karmesin-Nezel|Crimson Nylium', '#a01f28', 'nezel'],
    ['wirrn', 'Wirr-Nezel|Warped Nylium', '#1f8f82', 'nezel'], ['sculk', 'Sculk|Sculk', '#0d2a33', 'sculk', { l: 2 }],
    ['weg', 'Trampelpfad|Dirt Path', '#9a7a45', 'gras'],
  ])
    b(k, s, { ...boden, c, t: [p, c], ...o });
  B[ID.gras].d =
    B[ID.schneegras].d =
    B[ID.podsol].d =
    B[ID.myzel].d =
    B[ID.savannengras].d =
    B[ID.dschungelgras].d =
    B[ID.weg].d =
      2;
  for (const [k, s, c, o] of [
    ['eis', 'Eis|Ice', '#9cc4f5', { klar: 1, h: 0.4 }], ['packeis', 'Packeis|Packed Ice', '#8ab2ea', {}],
    ['blaueis', 'Blaueis|Blue Ice', '#6d9ff0', {}],
  ])
    b(k, s, { w: 'p', h: 0.7, c, t: ['eis', c], ...o });
  b('magma', 'Magmablock|Magma Block', { ...stein, h: 0.7, l: 6, c: '#c84a12', t: ['magma'] });
  b('wasser', 'Wasser|Water', { h: 1e9, soft: 1, klar: 1, fl: 1, nie: 1, c: '#2f6fd0', t: ['wasser'] });
  b('lava', 'Lava|Lava', { h: 1e9, soft: 1, klar: 1, fl: 1, nie: 1, l: 15, c: '#f0701a', t: ['lava'] });
  b('knochen', 'Knochenblock|Bone Block', { ...stein, c: '#e2dcc3', t: ['saeule', '#e2dcc3'] });
  b('terrakotta', 'Terrakotta|Terracotta', { ...stein, h: 0.9, c: '#985e43', t: ['terra', '#985e43'] });

  /* Pflanzen: Bild kreuz mit Blüte, Stiel und Form */
  for (const [k, s, c, f] of [
    ['mohn', 'Mohn|Poppy', '#d8322a', 'bluete'], ['loewenzahn', 'Löwenzahn|Dandelion', '#f6d02f', 'bluete'],
    ['kornblume', 'Kornblume|Cornflower', '#4a6fe0', 'bluete'],
    ['orchidee', 'Blaue Orchidee|Blue Orchid', '#3fb8e8', 'glocke'],
    ['zierlauch', 'Zierlauch|Allium', '#b878e0', 'kugel'], ['margerite', 'Margerite|Oxeye Daisy', '#f4f4ee', 'stern'],
    ['tulpeRot', 'Rote Tulpe|Red Tulip', '#d43a2c', 'tulpe'],
    ['tulpeOrange', 'Orange Tulpe|Orange Tulip', '#ee7f2a', 'tulpe'],
    ['tulpeWeiss', 'Weiße Tulpe|White Tulip', '#eef0ea', 'tulpe'],
    ['tulpeRosa', 'Rosa Tulpe|Pink Tulip', '#f09ac0', 'tulpe'],
    ['maigloeckchen', 'Maiglöckchen|Lily of the Valley', '#fbfbf6', 'glocke'],
    ['schattenrose', 'Schattenrose|Shadow Rose', '#2a2430', 'bluete'],
    ['sonnenblume', 'Sonnenblume|Sunflower', '#f8c52c', 'gross'], ['flieder', 'Flieder|Lilac', '#cf9adf', 'rispe'],
    ['rosenstrauch', 'Rosenstrauch|Rose Bush', '#cf2a2a', 'strauch'],
    ['pfingstrose', 'Pfingstrose|Peony', '#eeb4dc', 'strauch'],
    ['lavendel', 'Lavendel|Lavender', '#8a6fd8', 'rispe'], ['enzian', 'Enzian|Gentian', '#2f45c8', 'glocke'],
    ['hochgras', 'Hohes Gras|Tall Grass', '#6cae3e', 'gras'],
    ['trockengras', 'Trockenes Gras|Dry Grass', '#b8a850', 'gras'], ['farn', 'Farn|Fern', '#4e8a3a', 'farn'],
    ['busch', 'Toter Busch|Dead Bush', '#8a6236', 'ast'],
    ['pilzBraun', 'Brauner Pilz|Brown Mushroom', '#9a7654', 'pilz'],
    ['pilzRot', 'Roter Pilz|Red Mushroom', '#d3302a', 'pilz'],
    ['pilzKarmin', 'Karmesinpilz|Crimson Fungus', '#c02030', 'pilz'],
    ['pilzWirr', 'Wirrpilz|Warped Fungus', '#1fb0a0', 'pilz'], ['rohr', 'Zuckerrohr|Sugar Cane', '#8fc25a', 'rohr'],
    ['beeren', 'Beerenbusch|Berry Bush', '#c8283c', 'strauch'],
    ['weizenJung', 'Junger Weizen|Young Wheat', '#7fb03f', 'halm'],
    ['weizenReif', 'Reifer Weizen|Ripe Wheat', '#dcb84a', 'halm'],
    ['flechte', 'Leuchtflechte|Glow Lichen', '#7fd0b8', 'flechte'],
    ['stalagmit', 'Spitzer Tropfstein|Pointed Dripstone', '#9a7a68', 'zapfen'],
    ['eiszapfen', 'Eiszapfen|Icicle', '#b8dcf8', 'zapfen'],
    ['knospe', 'Amethystknospe|Amethyst Bud', '#b88af0', 'knospe'],
    ['leuchtbeere', 'Leuchtbeeren|Glow Berries', '#f8b03c', 'ranke'],
    ['wurzel', 'Karmesinwurzeln|Crimson Roots', '#b02a3a', 'gras'],
    ['wirrwurzel', 'Wirrwurzeln|Warped Roots', '#1fa595', 'gras'], ['seegras', 'Seegras|Seagrass', '#3f9a4a', 'gras'],
    ['tang', 'Seetang|Kelp', '#4f7f2c', 'rohr'], ['seerose', 'Seerose|Lily Pad', '#3f8f3a', 'flach'],
  ])
    b(k, s, { ...pfl, c, t: ['pflanze', c, f], k: 'pflanze' });
  // nass: steht im Wasser und hinterlässt welches
  for (const [k, l] of [['flechte', 7], ['knospe', 5], ['leuchtbeere', 11]]) B[ID[k]].l = l;
  for (const k of ['flechte', 'leuchtbeere', 'eiszapfen']) B[ID[k]].boden = 0;
  B[ID.seegras].nass = B[ID.tang].nass = 1;
  for (const [k, s, c, f, o] of [
    ['kaktus', 'Kaktus|Cactus', '#4f8a30', 'kaktus', { h: 0.4, stich: 1 }],
    ['kuerbis', 'Kürbis|Pumpkin', '#de7f1e', 'kuerbis'],
    ['laternenk', 'Kürbislaterne|Jack o’Lantern', '#de7f1e', 'kuerbis+licht', { l: 15 }],
    ['melone', 'Melone|Melon', '#6f9f2c', 'melone'], ['heu', 'Heuballen|Hay Bale', '#d4b040', 'heu'],
    ['pilzb', 'Brauner Pilzblock|Brown Mushroom Block', '#94704f', 'pilzhut', { kappe: 1 }],
    ['pilzr', 'Roter Pilzblock|Red Mushroom Block', '#c62d28', 'pilzhut', { kappe: 1 }],
    ['pilzs', 'Pilzstiel|Mushroom Stem', '#d8d2c4', 'stiel', { stamm: 1 }],
    ['leuchtpilz', 'Leuchtpilz|Shroomlight', '#f09a48', 'schwammig', { l: 15 }],
    ['schwamm', 'Schwamm|Sponge', '#d0cc50', 'schwammig'],
    ['koralle1', 'Hirnkoralle|Brain Coral Block', '#d85fa8', 'koralle'],
    ['koralle2', 'Blasenkoralle|Bubble Coral Block', '#a02aa0', 'koralle'],
    ['koralle3', 'Feuerkoralle|Fire Coral Block', '#b82a34', 'koralle'],
    ['koralle4', 'Geweihkoralle|Horn Coral Block', '#d8c23c', 'koralle'],
    ['koralle5', 'Orgelkoralle|Tube Coral Block', '#3458d0', 'koralle'],
  ])
    b(k, s, { w: 'a', h: 0.5, c, t: [f, c], k: 'pflanze', ...o });
  for (const [i, s, c] of [
    [1, 'Hirnkorallenfächer|Brain Coral Fan', '#e070b8'], [2, 'Blasenkorallenfächer|Bubble Coral Fan', '#b03cb0'],
    [3, 'Feuerkorallenfächer|Fire Coral Fan', '#cc3a42'], [4, 'Geweihkorallenfächer|Horn Coral Fan', '#e8d24c'],
    [5, 'Orgelkorallenfächer|Tube Coral Fan', '#4a70e0'],
  ])
    b('faecher' + i, s, { ...pfl, c, t: ['pflanze', c, 'faecher'], k: 'pflanze', nass: 1 });

  /* Nützliches und Schmuck */
  for (const [k, s, o] of [
    ['werkbank', 'Werkbank|Crafting Table', { w: 'a', c: '#a9753f', st: 1 }],
    ['ofen', 'Ofen|Furnace', { ...stein, c: '#6f6b69', l: 6, st: 1 }],
    ['amboss', 'Amboss|Anvil', { ...stein, h: 1.6, c: '#45464c', klar: 1, st: 1 }],
    ['bett', 'Bett|Bed', { soft: 1, klar: 1, c: '#b0302a' }],
    ['truhe', 'Schatztruhe|Treasure Chest', { w: 'a', c: '#a06a2c', nie: 1 }],
    ['regal', 'Bücherregal|Bookshelf', { w: 'a', c: '#a9753f' }],
    ['leiter', 'Leiter|Ladder', { w: 'a', soft: 1, klar: 1, h: 0.2, c: '#a9753f' }],
    ['tnt', 'TNT|TNT', { h: 0.1, c: '#d23a2a' }], ['tuer', 'Holztür|Wooden Door', { w: 'a', tor: 1, c: '#a9753f' }],
    ['eisentuer', 'Eisentür|Iron Door', { w: 'p', s: 1, tor: 1, c: '#cfd3d6' }],
    ['fass', 'Fass|Barrel', { w: 'a', c: '#8a6236' }],
    ['topf', 'Blumentopf|Flower Pot', { soft: 1, boden: 1, h: 0.1, c: '#a5583a' }],
    ['schleimb', 'Schleimblock|Slime Block', { h: 0.2, klar: 1, feder: 1, c: '#7bc864' }],
    ['honig', 'Honigblock|Honey Block', { h: 0.2, klar: 1, c: '#f0a52c' }],
    ['netz', 'Spinnennetz|Cobweb', { soft: 1, klar: 1, h: 0.6, zaeh: 1, c: '#e6e8ea' }],
    ['gitter', 'Eisengitter|Iron Bars', { w: 'p', s: 1, tor: 1, klar: 1, c: '#8f9396' }],
    ['kette', 'Kette|Chain', { soft: 1, klar: 1, h: 0.3, c: '#4a4f5c' }],
    ['altar', 'Wächteraltar|Warden Altar', { ...stein, h: 1.6, l: 8, c: '#22c0c8' }],
    ['leuchtfeuer', 'Leuchtfeuer|Beacon', { h: 1, l: 15, klar: 1, c: '#8ff5ea' }],
    ['strohdach', 'Strohdach|Thatched Roof', { w: 'a', c: '#c9a23e' }],
    ['ziegeldach', 'Ziegeldach|Clay Roof', { ...stein, c: '#a8482c' }],
    ['schieferdach', 'Schieferdach|Slate Roof', { ...stein, c: '#474457' }],
    ['holzdach', 'Schindeldach|Shingle Roof', { w: 'a', c: '#7d5632' }],
  ])
    b(k, s, { ...nutz, t: [k], ...o, k: 'nutz' });
  for (const [k, s, c, l, o] of [
    ['laterne', 'Laterne|Lantern', '#ffb84a', 15, { soft: 1 }],
    ['seelenlaterne', 'Seelenlaterne|Soul Lantern', '#5fe6ea', 11, { soft: 1 }],
    ['seelenfackel', 'Seelenfackel|Soul Torch', '#5fe6ea', 11, { soft: 1, boden: 1 }],
    ['feuer', 'Lagerfeuer|Campfire', '#ff9a2a', 15, { soft: 1, boden: 1, heiss: 1 }],
    ['leuchtstein', 'Leuchtstein|Glowstone', '#f8d078', 15, {}],
    ['seelampe', 'Seelaterne|Sea Lantern', '#cfe8e0', 15, {}],
    ['froschA', 'Ockerfroschlicht|Ochre Froglight', '#f8e6a0', 15, {}],
    ['froschG', 'Grünes Froschlicht|Verdant Froglight', '#d2f0cc', 15, {}],
    ['froschP', 'Perlfroschlicht|Pearlescent Froglight', '#f0d8ee', 15, {}],
    ['endstab', 'Endstab|End Rod', '#f6f0e4', 14, { soft: 1 }],
    ['redlampe', 'Redstonelampe|Redstone Lamp', '#e8a05c', 15, {}],
  ])
    b(k, s, {
      h: 0.3, c, l, klar: o.soft, t: [{ froschA: 'frosch', froschG: 'frosch', froschP: 'frosch' }[k] || k, c],
      k: 'licht', ...o,
    });
  for (const [k, s, c, p, o] of [
    ['glas', 'Glas|Glass', '#dff2f6', 'glas', { klar: 1, h: 0.25, k: 'stein' }],
    ['dunkelglas', 'Getöntes Glas|Tinted Glass', '#2c2436', 'glas', { h: 0.25, k: 'stein' }],
    ['backstein', 'Backsteine|Bricks', '#9a4f3c', 'ziegel'],
    ['schlammz', 'Schlammziegel|Mud Bricks', '#8c6b50', 'ziegel'],
    ['netherz', 'Netherziegel|Nether Bricks', '#33191e', 'ziegel'],
    ['rotnetherz', 'Rote Netherziegel|Red Nether Bricks', '#5a1015', 'ziegel'],
    ['obsidian', 'Obsidian|Obsidian', '#1c1230', 'obsidian', { h: 4, s: 4 }],
    ['weinobsidian', 'Weinender Obsidian|Crying Obsidian', '#2a1050', 'obsidian+wein', { h: 4, s: 4, l: 10 }],
    ['purpur', 'Purpurblock|Purpur Block', '#a87aa8', 'fliesen'],
    ['purpurs', 'Purpursäule|Purpur Pillar', '#ac80ac', 'saeule'],
    ['endz', 'Endziegel|End Bricks', '#dfe2a8', 'ziegel'], ['mosaik', 'Mosaik|Mosaic', '#2f8f98', 'mosaik'],
    ['schachbrett', 'Schachbrettboden|Checkered Floor', '#ece7e2', 'schach'],
    ['papierwand', 'Papierwand|Paper Wall', '#efe6d0', 'papier', { w: 'a', s: 0, klar: 1, h: 0.3 }],
    ['bambus', 'Bambusblock|Bamboo Block', '#c2b44c', 'bambus', { w: 'a', s: 0 }],
    ['kork', 'Kork|Cork', '#b98a5a', 'schwammig', { w: 'a', s: 0 }],
  ])
    b(k, s, { ...stein, c, t: [p, c], ...o });
  /* ---------- Zweite Lieferung: Blasseiche, Redstone, das Ende und mehr ---------- */
  HOLZ.push(['Blasseichen', 'Pale Oak', '#857d79', '#ddd5d2', '#e3dad8', '#8b9087', 'breit']);
  HART.forEach((f, k) => HZ[k].push(f(HOLZ[12])));
  LAUB.forEach((l, i) => {
    B[l].holz = STAMM[i];
    B[l].keim = KEIM[i];
  });
  for (const q of [['Kalzit', 'Calcite', '#dfe0dc'], ['Tropfstein', 'Dripstone', '#86695c']]) {
    FELS.push(q);
    felsart(q);
  }
  for (const [k, end, de, en, o] of [
    ['bpulver', 'es', ' Betonpulver', ' Concrete Powder', { w: 's', h: 0.4, rutsch: 1, rs: 'haertet' }],
    ['teppich', 'er', ' Teppich', ' Carpet', { soft: 1, boden: 1, h: 0.1 }],
  ])
    for (const [f, e, c, q] of FARBE) b(k, f + (q ? end : '') + de + '|' + e + en, { ...o, k: 'farbe', c, t: [k, c] });
  /* Zustand eines Blocks: eigene Nummer, sonst wie der Grundblock. Aus an und aus wird ein Paar, um nennt das
     Gegenstück. */
  const zst = (k, grund, o) => {
      const G = ID[grund];
      ID[k] = B.length;
      B.push({ ...B[G], nie: 1, zu: G, ...o });
      return B.length - 1;
    },
    paar = (k, o) => {
      const n = zst(k + '1', k, { an: 1, ...o });
      B[ID[k]].um = n;
      B[n].um = ID[k];
      return n;
    };
  // Richtungen: 0 rechts, 1 unten, 2 links, 3 oben
  const DX = [1, 0, -1, 0],
    DY = [0, 1, 0, -1],
    rot = { soft: 1, klar: 1, h: 0.05, k: 'redstone' },
    gerat = { ...stein, k: 'redstone' };
  b('leitung', 'Redstoneleitung|Redstone Wire', {
    ...rot, boden: 1, rs: 'leitung', nie: 1, legt: 1, stu: 0, c: '#a01410', t: ['leitung'],
  });
  const LEIT = [ID.leitung];
  for (let i = 1; i < 16; i++) LEIT.push(zst('leitung' + i, 'leitung', { stu: i, l: i > 9 ? 2 : 0, legt: 0, zu: 0 }));
  b('redfackel', 'Redstonefackel|Redstone Torch', {
    ...rot, halt: 1, rs: 'fackel', an: 1, l: 7, c: '#e0301c', t: ['redfackel'],
  });
  B[zst('redfackel0', 'redfackel', { an: 0, l: 0 })].um = ID.redfackel;
  B[ID.redfackel].um = ID.redfackel0;
  b('hebel', 'Hebel|Lever', { ...rot, halt: 1, rs: 'hebel', c: '#8a6236', t: ['hebel'] });
  paar('hebel');
  b('knopfS', 'Steinknopf|Stone Button', {
    ...rot, halt: 1, rs: 'knopf', zeit: 1, c: '#8f8a86', t: ['knopf', '#8f8a86'],
  });
  paar('knopfS');
  b('knopfH', 'Holzknopf|Wooden Button', {
    ...rot, halt: 1, rs: 'knopf', zeit: 1.5, c: '#b08d57', t: ['knopf', '#b08d57'],
  });
  paar('knopfH');
  for (const [k, s, c] of [
    ['platteS', 'Steindruckplatte|Stone Pressure Plate', '#8f8a86'],
    ['platteH', 'Holzdruckplatte|Wooden Pressure Plate', '#b08d57'],
    ['platteG', 'Golddruckplatte|Golden Pressure Plate', '#f2cc44'],
  ]) {
    b(k, s, { ...rot, boden: 1, rs: 'platte', c, t: ['platte', c] });
    paar(k);
  }
  const VERST = [0, 2].map(d =>
    [1, 2, 3, 4].map(q =>
      [0, 1].map(a =>
        !d && q === 1 && !a
          ? b('verst', 'Verstärker|Redstone Repeater', {
              ...rot, boden: 1, rs: 'verst', dir: 0, stu: 1, an: 0, c: '#a8a8a6', t: ['verst'],
            })
          : zst('verst' + d + q + a, 'verst', { dir: d, stu: q, an: a, l: a ? 2 : 0, legt: q === 1 && !a ? 1 : 0 })
      )
    )
  );
  const VIER = [0, 1, 2, 3],
    BEOB = VIER.map(d =>
      [0, 1].map(a =>
        !d && !a
          ? b('beob', 'Beobachter|Observer', { ...gerat, rs: 'beob', dir: 0, an: 0, c: '#5e5e60', t: ['beob'] })
          : zst('beob' + d + a, 'beob', { dir: d, an: a, legt: a ? 0 : 1 })
      )
    );
  const KOLB = [['kolben', 'Kolben|Piston'], ['klebkolben', 'Klebriger Kolben|Sticky Piston']].map(([k, s], kl) =>
    VIER.map(d =>
      [0, 1].map(a =>
        !d && !a
          ? b(k, s, {
              ...gerat, rs: 'kolben', kleb: kl, dir: 0, an: 0, c: kl ? '#7bae58' : '#a98a5a', t: ['kolben', kl],
            })
          : zst(k + d + a, k, { dir: d, an: a, legt: a ? 0 : 1 })
      )
    )
  );
  const KOPF = [0, 1].map(kl =>
    VIER.map(d =>
      b('', 'Kolbenkopf|Piston Head', {
        ...gerat, rs: 'kopf', kleb: kl, dir: d, nie: 1, klar: 1, d: 0, c: '#a98a5a', t: ['kopf', kl],
      })
    )
  );
  const SPEND = VIER.map(d =>
    d
      ? zst('spender' + d, 'spender', { dir: d, legt: 1 })
      : b('spender', 'Spender|Dispenser', { ...gerat, rs: 'spender', dir: 0, c: '#7a7674', t: ['spender'] })
  );
  b('noten', 'Notenblock|Note Block', {
    w: 'a', h: 0.8, k: 'redstone', rs: 'noten', stu: 0, c: '#7a4b34', t: ['noten'],
  });
  const NOTEN = [ID.noten];
  for (let i = 1; i < 25; i++) NOTEN.push(zst('noten' + i, 'noten', { stu: i }));
  b('platten', 'Plattenspieler|Jukebox', {
    w: 'a', h: 0.9, k: 'redstone', rs: 'platten', c: '#7a4b34', t: ['platten_'],
  });
  b('sensor', 'Tageslichtsensor|Daylight Detector', {
    w: 'a', h: 0.3, klar: 1, k: 'redstone', rs: 'sensor', c: '#d8cba8', t: ['sensor'],
  });
  paar('sensor');
  b('glocke', 'Glocke|Bell', {
    w: 'p', h: 1, klar: 1, soft: 1, k: 'redstone', rs: 'glocke', c: '#f2c53d', t: ['glocke'],
  });
  b('birne', 'Kupferbirne|Copper Bulb', { ...gerat, rs: 'birne', c: '#a05a3c', t: ['birne'] });
  paar('birne', { l: 15 });
  b('sculksensor', 'Sculk-Sensor|Sculk Sensor', {
    w: 's', h: 0.6, klar: 1, k: 'redstone', rs: 'sculk', l: 1, c: '#0f4a56', t: ['sculksensor'],
  });
  paar('sculksensor', { l: 6 });
  /* Alte Bauten haben die Lampe noch leuchtend, und das bleibt sie, bis Redstone daneben etwas ändert. Neu gesetzt ist
     sie erst einmal aus. */
  {
    const alt = ID.redlampe;
    b('redlampeN', 'Redstonelampe|Redstone Lamp', {
      h: 0.3, k: 'redstone', rs: 'lampe', c: '#6a4a34', t: ['redlampe0'],
    });
    ID.redlampe = ID.redlampeN;
    Object.assign(B[alt], { nie: 1, zu: ID.redlampe, um: ID.redlampe, rs: 'lampe', an: 1 });
    B[ID.redlampe].um = alt;
  }
  b('falltuer', 'Holzfalltür|Wooden Trapdoor', {
    w: 'a', h: 0.5, klar: 1, k: 'redstone', rs: 'tuer', hand: 1, c: '#8a6236', t: ['falltuer', '#8a6236'],
  });
  paar('falltuer', { soft: 1, trocken: 1 });
  b('eisenfall', 'Eisenfalltür|Iron Trapdoor', {
    w: 'p', s: 1, h: 0.9, klar: 1, k: 'redstone', rs: 'tuer', c: '#cfd3d6', t: ['falltuer', '#cfd3d6'],
  });
  paar('eisenfall', { soft: 1, trocken: 1 });
  b('zauntor', 'Zauntor|Fence Gate', {
    w: 'a', h: 0.5, klar: 1, tor: 1, k: 'redstone', rs: 'tuer', hand: 1, c: '#b08d57', t: ['zauntor', '#b08d57'],
  });
  paar('zauntor', { soft: 1, trocken: 1 });
  // eine Eisentür geht wie im Original nur mit Redstone auf
  Object.assign(B[ID.tuer], { rs: 'tuer', hand: 1, k: 'redstone' });
  paar('tuer', { soft: 1, trocken: 1, klar: 1 });
  Object.assign(B[ID.eisentuer], { rs: 'tuer', tor: 0, klar: 1, k: 'redstone' });
  paar('eisentuer', { soft: 1, trocken: 1 });
  B[ID.redstoneb].rs = 'block';
  B[ID.tnt].rs = 'tnt';
  B[ID.tnt].k = 'redstone';
  /* Werkstätten und Hof */
  for (const [k, s, o] of [
    ['zaubertisch', 'Zaubertisch|Enchanting Table', { ...stein, h: 2.5, l: 5, klar: 1, st: 1, c: '#a8241c' }],
    ['schleifstein', 'Schleifstein|Grindstone', { ...stein, klar: 1, st: 1, c: '#8f8a86' }],
    ['spawner', 'Monsterspawner|Monster Spawner', { ...stein, h: 3, klar: 1, d: 0, nur: 1, l: 2, c: '#24384a' }],
    ['kompost', 'Komposter|Composter', { w: 'a', klar: 1, st: 1, c: '#7a5330' }],
    ['webstuhl', 'Webstuhl|Loom', { w: 'a', c: '#c9b28a' }],
    ['steinsaege', 'Steinsäge|Stonecutter', { ...stein, klar: 1, c: '#8a8683' }],
    ['raeucherofen', 'Räucherofen|Smoker', { ...stein, st: ID.ofen, l: 6, c: '#5a5148' }],
    ['schmelzofen', 'Schmelzofen|Blast Furnace', { ...stein, st: ID.ofen, l: 6, c: '#5c5a5e' }],
    ['kartentisch', 'Kartentisch|Cartography Table', { w: 'a', c: '#5e4028' }],
    ['schmiedetisch', 'Schmiedetisch|Smithing Table', { w: 'a', c: '#3a3a48' }],
    ['lesepult', 'Lesepult|Lectern', { w: 'a', klar: 1, soft: 1, c: '#b08d57' }],
    ['kessel', 'Kessel|Cauldron', { w: 'p', klar: 1, c: '#3e3e42' }],
    ['bienenstock', 'Bienenstock|Beehive', { w: 'a', c: '#b8904e' }],
    ['bienennest', 'Bienennest|Bee Nest', { w: 'a', c: '#d8a23c' }],
    ['wabenblock', 'Wabenblock|Honeycomb Block', { h: 0.6, c: '#e8942a' }],
    ['ruestung', 'Rüstungsständer|Armor Stand', { w: 'a', soft: 1, klar: 1, boden: 1, c: '#b08d57' }],
  ])
    b(k, s, { ...nutz, t: [k], ...o, k: 'nutz' });
  /* Unterwelt, Höhlen, Blasser Garten, das Ende */
  for (const [k, s, c, t, o] of [
    ['warzenblock', 'Netherwarzenblock|Nether Wart Block', '#74090b', ['moos']],
    ['wirrwarzen', 'Wirrwarzenblock|Warped Wart Block', '#157a78', ['moos']],
    [
      'goldschwarz', 'Golddurchzogener Schwarzstein|Gilded Blackstone', '#c8962c', ['erz', 'schwarzstein', '#f0b830'],
      { ...stein, h: 1.2, l: 0 },
    ],
    [
      'seelenfeuer', 'Seelenlagerfeuer|Soul Campfire', '#5fe6ea', ['feuer'],
      { soft: 1, boden: 1, heiss: 1, l: 11, klar: 1, k: 'licht' },
    ],
    ['azalee', 'Azalee|Azalea', '#6f9a3a', ['azalee', 0], { klar: 1, halb: 1 }],
    ['azaleeB', 'Blühende Azalee|Flowering Azalea', '#c86ad0', ['azalee', 1], { klar: 1, halb: 1 }],
    ['azaleelaub', 'Azaleenlaub|Azalea Leaves', '#5f8a34', ['laub'], { halb: 1, klar: 1, h: 0.18 }],
    [
      'bluehlaub', 'Blühendes Azaleenlaub|Flowering Azalea Leaves', '#b868c0', ['bluehlaub'],
      { halb: 1, klar: 1, h: 0.18 },
    ], ['moosteppich', 'Moosteppich|Moss Carpet', '#5f7a2e', ['teppich'], { soft: 1, boden: 1, h: 0.1 }],
    ['kreischer', 'Sculk-Kreischer|Sculk Shrieker', '#d8d8b8', ['kreischer'], { klar: 1, w: 's' }],
    ['katalysator', 'Sculk-Katalysator|Sculk Catalyst', '#1a4048', ['katalysator'], { l: 6, w: 's' }],
    [
      'tiefverst', 'Verstärkter Tiefenschiefer|Reinforced Deepslate', '#40434a', ['tiefverst'],
      { ...stein, h: 9, s: 4 },
    ],
    ['blassmoos', 'Blasser Moosblock|Pale Moss Block', '#b9beb6', ['moos']],
    ['blassteppich', 'Blasser Moosteppich|Pale Moss Carpet', '#b9beb6', ['teppich'], { soft: 1, boden: 1, h: 0.1 }],
    ['knarzherz', 'Knarzherz|Creaking Heart', '#f0902c', ['knarzherz'], { w: 'a', l: 3 }],
    ['harzblock', 'Harzblock|Block of Resin', '#e8741c', ['glatt'], {}],
    ['harzziegel', 'Harzziegel|Resin Bricks', '#d8621a', ['ziegel'], { ...stein }],
    ['chorus', 'Choruspflanze|Chorus Plant', '#6a4a6e', ['chorus'], { soft: 1, klar: 1, h: 0.3, trocken: 1 }],
    [
      'chorusbluete', 'Chorusblüte|Chorus Flower', '#c8a8d0', ['chorusbluete'],
      { soft: 1, klar: 1, h: 0.3, trocken: 1 },
    ], ['drachenei', 'Drachenei|Dragon Egg', '#1a0a24', ['drachenei'], { klar: 1, l: 1, h: 3 }],
    ['nassschwamm', 'Nasser Schwamm|Wet Sponge', '#a8a83c', ['schwammig'], { h: 0.6 }],
    ['ackerboden', 'Ackerboden|Farmland', '#6a4228', ['acker'], { ...boden }],
    ['kupferlaterne', 'Kupferlaterne|Copper Lantern', '#d8784c', ['laterne'], { soft: 1, klar: 1, l: 15, k: 'licht' }],
    [
      'kupferfackel', 'Kupferfackel|Copper Torch', '#7be08a', ['kupferfackel'],
      { soft: 1, klar: 1, boden: 1, l: 14, k: 'licht' },
    ], ['kupfergitter', 'Kupfergitter|Copper Grate', '#c86c48', ['gitter'], { ...stein, klar: 1 }],
    ['kupferkette', 'Kupferkette|Copper Chain', '#b8643f', ['kette'], { soft: 1, klar: 1, h: 0.3, trocken: 1 }],
  ])
    b(k, s, { h: 0.6, k: 'natur', c, t: [t[0], c, ...t.slice(1)], ...o });
  B[ID.goldschwarz].t = ['erz', 'schwarzstein', '#f0b830'];
  for (const [k, s, c] of [
    ['skelettkopf', 'Skelettschädel|Skeleton Skull', '#d8d8d4'], ['zombiekopf', 'Zombiekopf|Zombie Head', '#4f8a4a'],
    ['creeperkopf', 'Creeperkopf|Creeper Head', '#5fae4a'],
    ['witherkopf', 'Witherskelettschädel|Wither Skeleton Skull', '#2c2c2e'],
    ['piglinkopf', 'Piglinkopf|Piglin Head', '#e09a7a'], ['drachenkopf', 'Drachenkopf|Dragon Head', '#1c1a20'],
  ])
    b(k, s, { soft: 1, klar: 1, boden: 1, h: 0.5, k: 'schatz', c, t: ['kopf_', c, k] });
  for (const [k, s, c, f, o] of [
    ['haengemoos', 'Blasses Hängemoos|Pale Hanging Moss', '#b9beb6', 'ranke', { boden: 0 }],
    ['augenbluete', 'Augenblüte|Eyeblossom', '#f0902c', 'bluete', { l: 3 }],
    ['ranken', 'Ranken|Vines', '#4a7a2c', 'ranke', { boden: 0 }],
    ['wurzelnH', 'Hängende Wurzeln|Hanging Roots', '#a07858', 'ranke', { boden: 0 }],
    ['tropfblatt', 'Großes Tropfblatt|Big Dripleaf', '#5a9a38', 'gross'],
    ['sporen', 'Sporenblüte|Spore Blossom', '#e07ac0', 'stern', { boden: 0 }],
    ['trauerranken', 'Trauerranken|Weeping Vines', '#9a1018', 'ranke', { boden: 0 }],
    ['zwirbel', 'Zwirbelranken|Twisting Vines', '#189a8c', 'rohr'],
    ['netherwarze', 'Netherwarze|Nether Wart', '#a01a20', 'strauch'], ['bambusP', 'Bambus|Bamboo', '#7aa838', 'rohr'],
    ['fackellilie', 'Fackellilie|Torchflower', '#f0902c', 'rispe'],
    ['kannen', 'Kannenpflanze|Pitcher Plant', '#6a8ad8', 'gross'],
    ['wildblumen', 'Wildblumen|Wildflowers', '#f4d44a', 'bluete'],
    ['rosablueten', 'Rosa Blütenblätter|Pink Petals', '#f4a8cc', 'flach'],
    ['gluehbusch', 'Glühwürmchenbusch|Firefly Bush', '#a8c84a', 'strauch', { l: 5 }],
    ['laubstreu', 'Laubstreu|Leaf Litter', '#a8703a', 'flach'],
    ['kaktusbluete', 'Kaktusblüte|Cactus Flower', '#f07ab0', 'stern'],
    ['karotteJ', 'Junge Karotten|Young Carrots', '#5f9a34', 'gras', { reift: 'karotteR' }],
    ['karotteR', 'Reife Karotten|Ripe Carrots', '#f08a24', 'strauch'],
    ['kartoffelJ', 'Junge Kartoffeln|Young Potatoes', '#5a8f3a', 'gras', { reift: 'kartoffelR' }],
    ['kartoffelR', 'Reife Kartoffeln|Ripe Potatoes', '#d8b45c', 'strauch'],
    ['ruebeJ', 'Junge Rote Bete|Young Beetroots', '#6a9a3a', 'gras', { reift: 'ruebeR' }],
    ['ruebeR', 'Reife Rote Bete|Ripe Beetroots', '#a02a40', 'strauch'],
  ])
    b(k, s, { ...pfl, c, t: ['pflanze', c, f], k: 'pflanze', ...o });
  B[ID.weizenJung].reift = 'weizenReif';
  for (const x of B) if (x && x.reift) x.reift = ID[x.reift];
  /* Nur die Welt setzt sie: Portal, Rahmen, fließendes Wasser und fließende Lava. pg: 0 Quelle, 1 bis 7 immer flacher,
     8 fällt */
  b('rahmen', 'Endportalrahmen|End Portal Frame', {
    ...stein, h: 1e9, nur: 1, klar: 1, l: 1, k: 'schatz', c: '#5a8a6a', t: ['rahmen'],
  });
  paar('rahmen', { l: 3 });
  b('endportal', 'Endportal|End Portal', {
    h: 1e9, soft: 1, klar: 1, nie: 1, l: 15, trocken: 1, c: '#0a1420', t: ['endportal'],
  });
  b('transit', 'Endtransitportal|End Gateway', {
    h: 1e9, soft: 1, klar: 1, nie: 1, l: 15, trocken: 1, c: '#1a0a2a', t: ['endportal'],
  });
  Object.assign(B[ID.wasser], { fq: ID.wasser, pg: 0, legt: 1 });
  Object.assign(B[ID.lava], { fq: ID.lava, pg: 0, legt: 1 });
  const FLU = {};
  for (const k of ['wasser', 'lava']) {
    const l = (FLU[ID[k]] = [ID[k]]);
    for (let i = 1; i < 9; i++) l.push(zst(k + i, k, { pg: i, zu: 0, legt: 0 }));
  }
  // trocken: fließendes Wasser spült es nicht weg
  for (const k of ['leiter', 'kette', 'bett', 'rohr', 'bambusP', 'tang', 'netz', 'ruestung', 'lesepult'])
    B[ID[k]].trocken = 1;
  B[ID.schwamm].rs = 'schwamm';
  const ANZ = B.length,
    QUARZ = ID.quarz; // den Gegenstand Quarz gibt es auch, ID.quarz meint ab hier ihn

  /* ---------- Gegenstände, die kein Block sind ---------- */
  const IT = 1000;
  let naechstes = IT;
  const it = (k, s, p, c, o) => {
    ID[k] = naechstes;
    B[naechstes++] = setzN({ c, t: [p, c], item: 1, k: 'zeug', ...o }, s);
  };
  for (const [k, s, p, c, o] of [
    ['kohle', 'Kohle|Coal', 'brocken', '#2b2a35'], ['stock', 'Stock|Stick', 'stock', '#8f6034'],
    ['eisen', 'Eisenbarren|Iron Ingot', 'barren', '#dcdcdc'],
    ['kupfer', 'Kupferbarren|Copper Ingot', 'barren', '#d87a50'],
    ['gold', 'Goldbarren|Gold Ingot', 'barren', '#f9d14a'],
    ['netherit', 'Netheritbarren|Netherite Ingot', 'barren', '#5a4f54'],
    ['diamant', 'Diamant|Diamond', 'juwel', '#62e6e0'], ['smaragd', 'Smaragd|Emerald', 'juwel', '#25c35c'],
    ['lapis', 'Lapislazuli|Lapis Lazuli', 'brocken', '#2c50c0'], ['redstone', 'Redstone|Redstone', 'staub', '#d8231f'],
    ['quarz', 'Netherquarz|Nether Quartz', 'juwel', '#f2ece4'],
    ['amethyst', 'Amethystsplitter|Amethyst Shard', 'juwel', '#b88af0'], ['faden', 'Faden|String', 'faden', '#e8eaec'],
    ['leder', 'Leder|Leather', 'leder', '#a5633a'], ['feder', 'Feder|Feather', 'feder', '#f2f2f2'],
    ['knochenI', 'Knochen|Bone', 'knochen', '#ebe6d2'], ['pulver', 'Schwarzpulver|Gunpowder', 'staub', '#5a5a5e'],
    ['schleimball', 'Schleimball|Slimeball', 'ball', '#7bc864'], ['perle', 'Enderperle|Ender Pearl', 'ball', '#1f6f66'],
    ['rute', 'Lohenrute|Blaze Rod', 'stock', '#f8b02c'],
    ['magmacreme', 'Magmacreme|Magma Cream', 'ball', '#e8882c'],
    ['stern', 'Wächterstern|Warden Star', 'stern', '#8ff5ea'], ['tonball', 'Tonklumpen|Clay Ball', 'ball', '#a3a9b6'],
    ['ziegelI', 'Ziegel|Brick', 'barren', '#a8553f'], ['papier', 'Papier|Paper', 'blatt', '#f0eee4'],
    ['buch', 'Buch|Book', 'buch', '#8a3b2a'],
    ['samen', 'Weizensamen|Wheat Seeds', 'samen', '#8fb04a', { pflanzt: 'weizenJung' }],
    ['weizen', 'Weizen|Wheat', 'aehre', '#dcb84a'], ['wabe', 'Honigwabe|Honeycomb', 'wabe', '#f0a52c'],
    ['glutstaub', 'Leuchtsteinstaub|Glowstone Dust', 'staub', '#f8d078'],
    ['fleisch', 'Rohes Fleisch|Raw Meat', 'fleisch', '#e0605a', { iss: 1 }],
    ['steak', 'Steak|Steak', 'fleisch', '#8a4a2a', { iss: 4 }],
    ['fisch', 'Roher Fisch|Raw Fish', 'fisch', '#8fb0c8', { iss: 1 }],
    ['bratfisch', 'Bratfisch|Cooked Fish', 'fisch', '#c89a5a', { iss: 3 }],
    ['apfel', 'Apfel|Apple', 'apfel', '#d8302a', { iss: 2 }],
    ['goldapfel', 'Goldapfel|Golden Apple', 'apfel', '#f9d14a', { iss: 10 }],
    ['beere', 'Süßbeeren|Sweet Berries', 'beere', '#c8283c', { iss: 1, pflanzt: 'beeren' }],
    ['scheibe', 'Melonenscheibe|Melon Slice', 'scheibe', '#e04a3c', { iss: 1 }],
    ['brot', 'Brot|Bread', 'brot', '#c8903c', { iss: 3 }],
    ['suppe', 'Pilzsuppe|Mushroom Stew', 'suppe', '#b87a4a', { iss: 4 }],
    ['kuchen', 'Kürbiskuchen|Pumpkin Pie', 'kuchen', '#e09a4a', { iss: 5 }],
    ['mehl', 'Knochenmehl|Bone Meal', 'staub', '#f4f4ee', { duengt: 1 }],
    ['tinte', 'Tintenbeutel|Ink Sac', 'ball', '#23242a'],
  ])
    it(k, s, p, c, o);
  FARBE.forEach(([f, e, c, q], i) =>
    it(i ? 'farbe' + i : 'farbe', f + (q ? 'er' : '') + ' Farbstoff|' + e + ' Dye', 'staub', c)
  );

  /* Dinge der zweiten Lieferung */
  for (const [k, s, p, c, o] of [
    ['eimer', 'Eimer|Bucket', 'eimer', '#c8ccd0', { nutzt: 1 }],
    ['wassereimer', 'Wassereimer|Water Bucket', 'eimer', '#2f6fd0', { giesst: 'wasser', nutzt: 1 }],
    ['lavaeimer', 'Lavaeimer|Lava Bucket', 'eimer', '#f0701a', { giesst: 'lava', nutzt: 1 }],
    ['auge', 'Enderauge|Eye of Ender', 'auge', '#3fb88a', { nutzt: 1 }],
    ['lohenstaub', 'Lohenstaub|Blaze Powder', 'staub', '#f8b02c'],
    ['traene', 'Ghastträne|Ghast Tear', 'juwel', '#e8f4f4'],
    ['endkristall', 'Endkristall|End Crystal', 'auge', '#e878d8', { nutzt: 1 }],
    ['phantomhaut', 'Phantomhaut|Phantom Membrane', 'leder', '#c8bfa8'],
    ['karotte', 'Karotte|Carrot', 'ruebe_', '#f08a24', { iss: 2, pflanzt: 'karotteJ' }],
    ['kartoffel', 'Kartoffel|Potato', 'ruebe_', '#d8b45c', { iss: 1, pflanzt: 'kartoffelJ' }],
    ['ofenkartoffel', 'Ofenkartoffel|Baked Potato', 'ruebe_', '#c8842c', { iss: 3 }],
    ['ruebe', 'Rote Bete|Beetroot', 'ruebe_', '#a02a40', { iss: 1 }],
    ['ruebensamen', 'Rote-Bete-Samen|Beetroot Seeds', 'samen', '#c8a878', { pflanzt: 'ruebeJ' }],
    ['borschtsch', 'Borschtsch|Beetroot Soup', 'suppe', '#a02a40', { iss: 5 }],
    ['goldkarotte', 'Goldene Karotte|Golden Carrot', 'ruebe_', '#f9d14a', { iss: 6 }],
    ['chorusfrucht', 'Chorusfrucht|Chorus Fruit', 'apfel', '#8a5a94', { iss: 2, springt: 1 }],
    ['chorusG', 'Geplatzte Chorusfrucht|Popped Chorus Fruit', 'brocken', '#a87aa8'],
    ['schale', 'Shulkerschale|Shulker Shell', 'leder', '#96689a'],
    ['scherbe', 'Prismarinscherbe|Prismarine Shard', 'juwel', '#63a496'],
    ['prismak', 'Prismarinkristalle|Prismarine Crystals', 'staub', '#b8e0d0'],
    ['harz', 'Harzklumpen|Resin Clump', 'brocken', '#e8741c'],
    ['schuppe', 'Gürteltierschuppe|Armadillo Scute', 'leder', '#a8685c'],
    ['panzer', 'Schildkrötenschuppe|Turtle Scute', 'leder', '#4fae4a'],
    ['windkugel', 'Windkugel|Wind Charge', 'ball', '#a8c0e8', { nutzt: 1 }],
    ['erfahrung', 'Erfahrungsfläschchen|Bottle o’ Enchanting', 'flasche', '#a8e83c', { nutzt: 1 }],
  ])
    it(k, s, p, c, o);
  B[ID.redstone].setzt = ID.leitung;
  for (const x of B) if (x && x.giesst) x.giesst = ID[x.giesst];

  /* Was ein Block hergibt */
  const beuteVon = (k, ...d) => {
    B[ID[k]].d = d;
  };
  beuteVon('kohleerz', 'kohle');
  beuteVon('kohleerzT', 'kohle');
  beuteVon('eisenerzT', 'eisenerz');
  beuteVon('kupfererzT', 'kupfererz');
  beuteVon('golderzT', 'golderz');
  beuteVon('redstoneerz', 'redstone', 4);
  beuteVon('redstoneerzT', 'redstone', 4);
  beuteVon('lapiserz', 'lapis', 5);
  beuteVon('lapiserzT', 'lapis', 5);
  beuteVon('smaragderz', 'smaragd');
  beuteVon('smaragderzT', 'smaragd');
  beuteVon('diamanterz', 'diamant');
  beuteVon('diamanterzT', 'diamant');
  beuteVon('quarzerz', 'quarz', 2);
  beuteVon('nethergold', 'golderz');
  beuteVon('melone', 'scheibe', 4);
  beuteVon('beeren', 'beere', 3);
  beuteVon('knospe', 'amethyst', 2);
  beuteVon('leuchtstein', 'glutstaub', 3);
  beuteVon('netz', 'faden', 2);
  beuteVon('karmin', 'netherrack');
  beuteVon('wirrn', 'netherrack');
  beuteVon('weizenJung', 'samen');
  beuteVon('weizenReif', 'weizen', 2);
  beuteVon('leitung', 'redstone');
  beuteVon('chorus', 'chorusfrucht');
  beuteVon('karotteJ', 'karotte');
  beuteVon('karotteR', 'karotte', 3);
  beuteVon('kartoffelJ', 'kartoffel');
  beuteVon('kartoffelR', 'kartoffel', 3);
  beuteVon('ruebeJ', 'ruebensamen');
  beuteVon('ruebeR', 'ruebe', 2);
  beuteVon('knarzherz', 'harz', 4);
  const zuNr = k => (typeof k === 'string' ? ID[k] : k);
  for (const x of B) if (x && Array.isArray(x.d)) x.d = [zuNr(x.d[0]), x.d[1] || 1];
  /* Liste [[Nummer, Anzahl], …]. Aus Laub fallen manchmal Setzlinge, Äpfel und Stämme, aus Gras Samen. gl: Stufe von
     Glück, ganz: Behutsamkeit */
  function beute(n, gl = 0, ganz = 0) {
    let x = B[n];
    if (!x || x.fl || n === ID.fels) return [];
    if (x.stu > 0 && x.rs === 'leitung') return [[ID.redstone, 1]];
    if (x.zu) {
      n = x.zu;
      x = B[n];
    }
    const r = Math.random();
    if (n === ID.truhe) return schatz();
    if (ganz && !x.nie && !x.nur) return [[n, 1]];
    if (x.holz)
      return r < 0.07 ? [[x.keim, 1]] : r < 0.11 ? [[ID.apfel, 1]] : r < 0.16 ? [[x.holz, 1]] : r < 0.6 ? [[n, 1]] : [];
    if (n === ID.hochgras || n === ID.trockengras)
      return r < 0.45 ? [[ID.samen, 1]] : r < 0.5 ? [[ID.ruebensamen, 1]] : [[n, 1]];
    if (n === ID.weizenReif) return [[ID.weizen, 2], [ID.samen, 1 + ((r * 2) | 0)]];
    if (n === ID.ruebeR) return [[ID.ruebe, 1 + gl], [ID.ruebensamen, 1 + ((r * 2) | 0)]];
    if (n === ID.kies && r < 0.12) return [[ID.kohle, 1]];
    return x.d === undefined
      ? [[n, 1]]
      : x.d === 0
        ? []
        : Array.isArray(x.d)
          ? [[x.d[0], x.d[1] + (gl && GLUECK.has(n) ? Math.floor(Math.random() * (gl + 1) * x.d[1]) : 0)]]
          : [[x.d, 1]];
  }
  /* Was sich mit Glück vermehrt */
  const GLUECK = new Set(
    [
      'kohleerz', 'kohleerzT', 'redstoneerz', 'redstoneerzT', 'lapiserz', 'lapiserzT', 'smaragderz', 'smaragderzT',
      'diamanterz', 'diamanterzT', 'quarzerz', 'nethergold', 'melone', 'beeren', 'knospe', 'leuchtstein', 'karotteR',
      'kartoffelR',
    ].map(k => ID[k])
  );
  const LOOT = [
    'brot', 3, 'apfel', 2, 'eisen', 3, 'gold', 2, 'faden', 4, 'knochenI', 4, 'buch', 2, 'samen', 4, 'kohle', 6,
    'pulver', 3, 'lapis', 5, 'redstone', 6, 'fackel', 8, 'leder', 3, 'karotte', 3, 'kartoffel', 3, 'ruebensamen', 3,
    'erfahrung', 2, 'eimer', 1,
  ],
    LOOT2 = [
      'diamant', 2, 'smaragd', 2, 'gold', 5, 'goldapfel', 1, 'perle', 1, 'amethyst', 5, 'eisen', 6, 'kristall', 1,
      'tnt', 2, 'netheritS', 1, 'erfahrung', 4, 'goldkarotte', 2, 'auge', 1, 'kupferlaterne', 2, 'perle', 2,
    ];
  function schatz() {
    const l = [];
    for (let i = 0; i < 4; i++) {
      const T = i === 3 || Math.random() < 0.2 ? LOOT2 : LOOT,
        j = 2 * Math.floor((Math.random() * T.length) / 2),
        n = T[j] === 'netheritS' ? ID.schrott : ID[T[j]];
      l.push([n, 1 + Math.floor(Math.random() * T[j + 1])]);
    }
    return l;
  }

  /* ---------- Werkzeug und Rezepte ---------- */
  /* Werkzeug hat Stufen und geht nicht kaputt. 1 Holz oder Leder, 2 Stein oder Kupfer, 3 Eisen, 4 Diamant, 5 Netherit
     */
  const WZ = [
      ['pick', 'spitzhacke', 'Pickaxe'], ['axt', 'axt', 'Axe'], ['schaufel', 'schaufel', 'Shovel'],
      ['schwert', 'schwert', 'Sword'], ['ruest', 'rüstung', 'Armor'],
    ],
    STUFE = [
      ['Holz', 'Wooden'], ['Stein', 'Stone'], ['Eisen', 'Iron'], ['Diamant', 'Diamond'], ['Netherit', 'Netherite'],
    ],
    SP = [1, 1, 1.9, 3.3, 4.8, 6.5],
    HAUT = [1, 2, 3, 4.5, 6.5, 9];
  const wzName = (k, s) => {
    const i = WZ.findIndex(q => q[0] === k),
      [a, e] = k === 'ruest' && s < 3 ? [['Leder', 'Leather'], ['Kupfer', 'Copper']][s - 1] : STUFE[s - 1];
    return [a + WZ[i][1], e + ' ' + WZ[i][2]];
  };
  /* Gruppen: eine Zutat, für die mehrere Blöcke gehen */
  const GR = {
      '-1': setzN({ ids: BRETT }, 'beliebige Bretter|any planks'),
      '-2': setzN({ ids: [...STAMM, ...SCHAEL] }, 'beliebige Stämme|any logs'),
      '-3': setzN({ ids: FARBE.map((_, i) => ID.wolle + i) }, 'beliebige Wolle|any wool'),
      '-4': setzN(
        {
          ids: [
            ID.stein, ID.bruch, ID.schiefer, ID.schieferb, ID.granit, ID.diorit, ID.andesit, ID.tuff, ID.basalt,
            ID.schwarzstein,
          ],
        },
        'beliebiger Stein|any stone'
      ),
      '-5': setzN({ ids: FARBE.map((_, i) => ID.kerze + i) }, 'beliebige Kerze|any candle'),
    },
    H = -1,
    L = -2,
    WO = -3,
    ST = -4,
    KE = -5;
  const REZ = [],
    HAND = 0,
    WERK = ID.werkbank,
    OFEN = ID.ofen,
    AMB = ID.amboss,
    rz = (e, n, z, o = WERK, k) => {
      const l = [];
      for (let i = 0; i < z.length; i += 2) l.push([zuNr(z[i]), z[i + 1]]);
      e = zuNr(e);
      REZ.push({ e, n, z: l, o, k: k || B[e].k });
    };
  const wz = (k, s, z, o = WERK) => {
    const l = [];
    for (let i = 0; i < z.length; i += 2) l.push([zuNr(z[i]), z[i + 1]]);
    const [n, en] = wzName(k, s);
    REZ.push({ w: k, s, n: 1, z: l, o, k: 'werkzeug', name: n, en });
  };
  rz(WERK, 1, [H, 4], HAND);
  for (let i = 0; i < HOLZ.length; i++) rz(BRETT[i], 4, [STAMM[i], 1], HAND);
  rz('stock', 4, [H, 2], HAND);
  rz('fackel', 4, ['kohle', 1, 'stock', 1], HAND);
  for (const [s, m, o] of [[1, H, WERK], [2, ST, WERK], [3, 'eisen', WERK], [4, 'diamant', AMB]]) {
    wz('pick', s, [m, s === 3 ? 4 : 3, 'stock', 2], o);
    wz('axt', s, [m, 3, 'stock', 2], o);
    wz('schaufel', s, [m, 1, 'stock', 2], o);
    wz('schwert', s, [m, 2, 'stock', 1], o);
  }
  wz('ruest', 1, ['leder', 8]);
  wz('ruest', 2, ['kupfer', 12]);
  wz('ruest', 3, ['eisen', 16]);
  wz('ruest', 4, ['diamant', 16], AMB);
  for (const [k] of WZ) wz(k, 5, ['netherit', k === 'ruest' ? 4 : 1, 'diamant', 2], AMB);
  rz(OFEN, 1, [ST, 8]);
  rz(AMB, 1, ['eisen', 8, ST, 4]);
  rz('netherit', 1, ['schrott', 4, 'gold', 4], OFEN);
  /* Ofen: immer ein Schub, eine Kohle als Brennstoff */
  for (const [a, z, n] of [
    ['eisen', 'eisenerz', 4], ['kupfer', 'kupfererz', 4], ['gold', 'golderz', 4], ['glas', 'sand', 4],
    ['glas', 'rotsand', 4], ['terrakotta', 'ton', 4], ['steak', 'fleisch', 4], ['bratfisch', 'fisch', 4],
    ['ziegelI', 'tonball', 4], ['steinp', 'bruch', 4], ['farbe9', 'kaktus', 2], ['rissz', 'steinz', 4],
    ['schieferr', 'schieferz', 4], ['schieferp', 'schieferb', 4], ['schwamm', 'seegras', 4],
  ])
    rz(a, n, [z, n, 'kohle', 1], OFEN);
  rz('kohle', 3, [L, 4], OFEN);
  rz('brot', 2, ['weizen', 4, 'kohle', 1], OFEN);
  rz('kuchen', 1, ['kuerbis', 1, 'weizen', 2, 'rohr', 1], OFEN);
  rz('suppe', 1, ['pilzRot', 1, 'pilzBraun', 1], HAND);
  rz('goldapfel', 1, ['apfel', 1, 'gold', 4]);
  rz('heu', 1, ['weizen', 6]);
  rz('weizen', 6, ['heu', 1], HAND);
  rz('melone', 1, ['scheibe', 6]);
  FARBE.forEach((_, i) => rz(ID.glasur + i, 4, [ID.terra + i, 4, 'kohle', 1], OFEN));
  /* Farbstoffe aus Pflanzen und gemischt */
  for (const [i, ...l] of [
    [0, 'maigloeckchen', 'mehl'], [1, 'margerite', 'tulpeWeiss'], [3, 'tinte', 'schattenrose', 'kohle'],
    [4, 'pilzBraun', 'busch'], [5, 'mohn', 'tulpeRot', 'rosenstrauch', 'beere'], [6, 'tulpeOrange'],
    [7, 'loewenzahn', 'sonnenblume'], [11, 'orchidee'], [12, 'kornblume', 'lapis', 'enzian'], [13, 'lavendel'],
    [14, 'zierlauch', 'flieder'], [15, 'tulpeRosa', 'pfingstrose'],
  ])
    for (const z of l) rz(ID.farbe + i, 2, [z, 1], HAND);
  for (const [i, a, c] of [
    [2, 3, 0], [1, 2, 0], [6, 5, 7], [8, 9, 0], [10, 12, 9], [11, 12, 0], [13, 12, 5], [14, 13, 15], [15, 5, 0],
  ])
    rz(ID.farbe + i, 2, [ID.farbe + a, 1, ID.farbe + c, 1], HAND);
  rz('mehl', 3, ['knochenI', 1], HAND);
  FARBE.forEach((_, i) => {
    const f = ID.farbe + i;
    rz(ID.wolle + i, 8, [WO, 8, f, 1]);
    rz(ID.beton + i, 8, ['sand', 4, 'kies', 4, f, 1]);
    rz(ID.terra + i, 8, ['terrakotta', 8, f, 1]);
    rz(ID.buntglas + i, 8, ['glas', 8, f, 1]);
    rz(ID.lampe + i, 4, [ID.buntglas + i, 4, 'leuchtstein', 1]);
    rz(ID.bunt + i, 8, ['backstein', 8, f, 1]);
    rz(ID.kerze + i, 4, [KE, 4, f, 1]);
  });
  rz(ID.wolle, 1, ['faden', 4], HAND);
  rz(ID.kerze, 4, ['wabe', 1, 'faden', 1], HAND);
  HOLZ.forEach((_, i) => {
    rz(SCHAEL[i], 1, [STAMM[i], 1], HAND);
    rz(PARKETT[i], 4, [BRETT[i], 4]);
    rz(FACH[i], 4, [BRETT[i], 2, 'stock', 4]);
    rz(ZAUN[i], 4, [BRETT[i], 3, 'stock', 2]);
  });
  for (const [n] of FELS) {
    const k = n.toLowerCase(), b0 = k === 'quarz' ? QUARZ : k;
    rz(k + '_p', 4, [b0, 4]);
    rz(k + '_z', 4, [b0, 4]);
    rz(k + '_f', 4, [k + '_p', 4]);
    rz(k + '_s', 2, [b0, 2]);
    rz(k + '_g', 1, [k + '_z', 1]);
  }
  for (const [a, z, n] of [
    ['bruch', 'stein', 1], ['steinz', 'stein', 4], ['steinf', 'steinp', 4], ['steins', 'stein', 2],
    ['steing', 'steinz', 1], ['schieferb', 'schiefer', 1], ['schieferz', 'schiefer', 4], ['schieferf', 'schieferp', 4],
    ['schiefers', 'schiefer', 2], ['schieferg', 'schieferz', 1],
  ])
    rz(a, n, [z, n]);
  rz('moosbruch', 4, ['bruch', 4, 'moos', 1]);
  rz('moosz', 4, ['steinz', 4, 'moos', 1]);
  rz('moos', 2, [ID.hochgras, 4], HAND);
  for (const [k, m] of [
    ['kohleb', 'kohle'], ['eisenb', 'eisen'], ['kupferb', 'kupfer'], ['goldb', 'gold'], ['redstoneb', 'redstone'],
    ['lapisb', 'lapis'], ['smaragdb', 'smaragd'], ['diamantb', 'diamant'], ['netheritb', 'netherit'],
    ['amethystb', 'amethyst'], ['kristallb', 'kristall'],
  ]) {
    rz(k, 1, [m, 9]);
    rz(m, 9, [k, 1], HAND);
  }
  rz('rohkupfer', 4, ['kupferb', 4]);
  rz('gruenkupfer', 4, ['rohkupfer', 4]);
  rz('altkupfer', 4, ['gruenkupfer', 4]);
  rz('kupferf', 4, ['kupferb', 4]);
  rz('altkupferf', 4, ['altkupfer', 4]);
  rz('goldz', 4, ['goldb', 4]);
  rz('eisenf', 4, ['eisenb', 1]);
  rz('laubboden', 2, ['erde', 2, 'laub', 1], HAND);
  rz('gras', 2, ['erde', 2, 'hochgras', 1], HAND);
  rz('schneegras', 2, ['gras', 2, 'schnee', 1], HAND);
  rz('podsol', 2, ['erde', 2, 'farn', 1], HAND);
  rz('myzel', 2, ['erde', 2, 'pilzBraun', 1], HAND);
  rz('savannengras', 2, ['erde', 2, 'trockengras', 1], HAND);
  rz('dschungelgras', 2, ['gras', 2, 'farn', 1], HAND);
  rz('karmin', 2, ['netherrack', 2, 'pilzKarmin', 1], HAND);
  rz('wirrn', 2, ['netherrack', 2, 'pilzWirr', 1], HAND);
  rz('sandstein', 1, ['sand', 4]);
  rz('rotsandstein', 1, ['rotsand', 4]);
  rz('grob', 4, ['erde', 2, 'kies', 2], HAND);
  rz('wurzelerde', 2, ['erde', 2, 'stock', 1], HAND);
  rz('weg', 2, ['erde', 2], HAND);
  rz('schlammz', 4, ['schlamm', 4, 'weizen', 1]);
  rz('schlamm', 4, ['erde', 4, 'tonball', 1], HAND);
  rz('tonball', 4, ['ton', 1], HAND);
  rz('ton', 1, ['tonball', 4], HAND);
  rz('backstein', 1, ['ziegelI', 4]);
  rz('netherz', 4, ['netherrack', 4, 'kohle', 1], OFEN);
  rz('rotnetherz', 4, ['netherz', 4, 'pilzKarmin', 1]);
  rz('schnee', 4, ['eis', 1], HAND);
  rz('packeis', 1, ['eis', 4]);
  rz('blaueis', 1, ['packeis', 4]);
  rz('magma', 1, ['magmacreme', 4]);
  rz('seelenerde', 1, ['seelensand', 1], HAND);
  rz('knochen', 1, ['mehl', 9]);
  rz(QUARZ, 1, ['quarz', 4]);
  rz('bett', 1, [WO, 3, H, 3]);
  rz('regal', 1, [H, 6, 'buch', 3]);
  rz('papier', 3, ['rohr', 3], HAND);
  rz('buch', 1, ['papier', 3, 'leder', 1], HAND);
  rz('leiter', 3, ['stock', 7]);
  rz('tnt', 1, ['pulver', 5, 'sand', 4]);
  rz('tuer', 2, [H, 6]);
  rz('eisentuer', 2, ['eisen', 6]);
  rz('fass', 1, [H, 7]);
  rz('topf', 1, ['ziegelI', 3]);
  rz('schleimb', 1, ['schleimball', 9]);
  rz('schleimball', 9, ['schleimb', 1], HAND);
  rz('honig', 1, ['wabe', 4]);
  rz('gitter', 8, ['eisen', 3]);
  rz('kette', 2, ['eisen', 1]);
  rz('netz', 1, ['faden', 5]);
  rz('altar', 1, ['perle', 2, 'rute', 2, 'obsidian', 4, 'diamant', 2], AMB);
  rz('leuchtfeuer', 1, ['stern', 1, 'glas', 5, 'obsidian', 3], AMB);
  rz('strohdach', 4, ['weizen', 4]);
  rz('ziegeldach', 4, ['ziegelI', 4]);
  rz('schieferdach', 4, ['schiefer', 4]);
  rz('holzdach', 4, [H, 4]);
  rz('laternenk', 1, ['kuerbis', 1, 'fackel', 1], HAND);
  rz('laterne', 1, ['eisen', 1, 'fackel', 1]);
  rz('seelenfackel', 4, ['kohle', 1, 'stock', 1, 'seelensand', 1], HAND);
  rz('seelenlaterne', 1, ['eisen', 1, 'seelenfackel', 1]);
  rz('feuer', 1, ['stock', 3, 'kohle', 1, L, 3]);
  rz('leuchtstein', 1, ['glutstaub', 4]);
  rz('seelampe', 2, ['prismarin', 4, 'leuchtstein', 1]);
  rz('froschA', 1, ['schleimball', 1, 'leuchtstein', 1]);
  rz('froschG', 1, ['froschA', 1, 'hochgras', 1]);
  rz('froschP', 1, ['froschA', 1, 'magmacreme', 1]);
  rz('endstab', 4, ['rute', 1, 'endstein', 1]);
  rz('redlampe', 1, ['redstone', 4, 'leuchtstein', 1]);
  rz('dunkelglas', 2, ['glas', 4, 'amethyst', 4]);
  rz('weinobsidian', 1, ['obsidian', 1, 'perle', 1]);
  rz('purpur', 4, ['endstein', 4, ID.farbe + 13, 1]);
  rz('purpurs', 2, ['purpur', 2]);
  rz('endz', 4, ['endstein_p', 4]);
  rz('mosaik', 4, ['prismarin', 2, 'marmor', 2]);
  rz('schachbrett', 4, ['marmor', 2, 'schwarzstein', 2]);
  rz('papierwand', 4, ['papier', 4, 'stock', 4]);
  rz('bambus', 2, ['rohr', 6]);
  rz('kork', 4, [STAMM[1], 2]);
  rz('schieferp', 4, ['schiefer', 4]);
  rz('steinp', 4, ['stein', 4]);

  /* Rezepte der zweiten Lieferung */
  FARBE.forEach((_, i) => {
    REZ.splice(
      REZ.findIndex(r => r.e === ID.beton + i),
      1
    );
    rz(ID.bpulver + i, 8, ['sand', 4, 'kies', 4, ID.farbe + i, 1], HAND);
    rz(ID.beton + i, 8, [ID.bpulver + i, 8, 'wassereimer', 1]);
    rz(ID.teppich + i, 3, [ID.wolle + i, 2]);
  });
  for (const [e, n, ...z] of [
    ['redfackel', 1, 'redstone', 1, 'stock', 1], ['hebel', 1, 'stock', 1, 'bruch', 1], ['knopfS', 1, 'stein', 1],
    ['knopfH', 1, H, 1], ['platteS', 1, 'stein', 2], ['platteH', 1, H, 2], ['platteG', 1, 'gold', 2],
  ])
    rz(e, n, z, HAND);
  for (const [e, n, ...z] of [
    ['verst', 1, 'redfackel', 2, 'redstone', 1, 'stein', 3], ['beob', 1, 'bruch', 6, 'redstone', 2, 'quarz', 1],
    ['kolben', 1, H, 3, 'bruch', 4, 'eisen', 1, 'redstone', 1], ['klebkolben', 1, 'kolben', 1, 'schleimball', 1],
    ['spender', 1, 'bruch', 7, 'faden', 3, 'redstone', 1], ['noten', 1, H, 8, 'redstone', 1],
    ['platten', 1, H, 8, 'diamant', 1], ['sensor', 1, 'glas', 3, 'quarz', 3, H, 3],
    ['glocke', 1, 'gold', 3, 'stock', 2], ['birne', 4, 'kupferb', 3, 'rute', 1, 'redstone', 1],
    ['sculksensor', 1, 'sculk', 3, 'amethyst', 2], ['falltuer', 2, H, 6], ['eisenfall', 1, 'eisen', 4],
    ['zauntor', 1, H, 2, 'stock', 4],
    ['schleifstein', 1, 'stein', 1, H, 2, 'stock', 2], ['kompost', 1, H, 7], ['webstuhl', 1, H, 2, 'faden', 2],
    ['steinsaege', 1, 'eisen', 1, 'stein', 3], ['raeucherofen', 1, OFEN, 1, L, 4],
    ['schmelzofen', 1, OFEN, 1, 'eisen', 5, 'steinp', 3], ['kartentisch', 1, H, 4, 'papier', 2],
    ['schmiedetisch', 1, H, 4, 'eisen', 2], ['lesepult', 1, 'regal', 1, H, 4], ['kessel', 1, 'eisen', 7],
    ['bienenstock', 1, H, 6, 'wabe', 3], ['bienennest', 1, L, 2, 'wabe', 3], ['wabenblock', 1, 'wabe', 4],
    ['ruestung', 1, 'stock', 6, 'stein', 1], ['zaubertisch', 1, 'buch', 1, 'diamant', 2, 'obsidian', 4],
    ['eimer', 1, 'eisen', 3], ['endkristall', 1, 'glas', 7, 'auge', 1, 'traene', 1],
    ['warzenblock', 1, 'netherwarze', 9], ['seelenfeuer', 1, 'stock', 3, 'seelensand', 1, L, 3],
    ['harzziegel', 4, 'harz', 8], ['harzblock', 1, 'harz', 9], ['knarzherz', 1, STAMM[12], 2, 'harzblock', 1],
    ['kupferlaterne', 1, 'kupfer', 2, 'fackel', 1], ['kupferfackel', 4, 'kupfer', 1, 'kohle', 1, 'stock', 1],
    ['kupfergitter', 4, 'kupferb', 4], ['kupferkette', 2, 'kupfer', 1], ['purpur', 4, 'chorusG', 4],
    ['prismarin', 1, 'scherbe', 4], ['seelampe', 1, 'scherbe', 4, 'prismak', 5],
    ['goldkarotte', 1, 'karotte', 1, 'gold', 1], ['borschtsch', 1, 'ruebe', 6],
    ['azaleelaub', 4, 'azalee', 1], ['wirrwarzen', 1, 'wirrwurzel', 4], ['rosablueten', 4, KEIM[7], 1, 'mehl', 1],
    ['bluehlaub', 2, 'azaleelaub', 2, 'azaleeB', 1], ['katalysator', 1, 'sculk', 4, 'kristall', 2],
    ['kreischer', 1, 'sculk', 4, 'knochenI', 4], ['drachenkopf', 1, 'drachenei', 1, 'obsidian', 4],
    ['leder', 1, 'phantomhaut', 2], ['leder', 2, 'schuppe', 1], ['leder', 3, 'panzer', 1],
    ['fass', 1, 'schale', 2, H, 2],
  ])
    rz(e, n, z);
  for (const [e, n, ...z] of [
    ['ofenkartoffel', 4, 'kartoffel', 4, 'kohle', 1], ['chorusG', 4, 'chorusfrucht', 4, 'kohle', 1],
    ['schwamm', 1, 'nassschwamm', 1, 'kohle', 1],
  ])
    rz(e, n, z, OFEN);
  for (const [e, n, ...z] of [
    ['lohenstaub', 2, 'rute', 1], ['auge', 1, 'perle', 1, 'lohenstaub', 1], ['moosteppich', 3, 'moos', 2],
    ['blassteppich', 3, 'blassmoos', 2], ['blassmoos', 2, 'moos', 2, 'mehl', 1], ['ackerboden', 2, 'erde', 2],
    ['harz', 9, 'harzblock', 1], ['bambus', 1, 'bambusP', 9], ['stock', 1, 'bambusP', 2],
    [ID.farbe + 7, 2, 'wildblumen', 1], [ID.farbe + 15, 2, 'rosablueten', 1], [ID.farbe + 6, 2, 'fackellilie', 1],
    [ID.farbe + 10, 2, 'kannen', 1], [ID.farbe + 5, 2, 'ruebe', 1], ['wabe', 4, 'wabenblock', 1],
  ])
    rz(e, n, z, HAND);
  for (const k of ['hochgras', 'trockengras', 'farn', 'samen', 'laubstreu']) rz('mehl', 1, [k, 7], ID.kompost);
  rz('karotteR', 1, ['karotte', 2], HAND);
  rz('kartoffelR', 1, ['kartoffel', 2], HAND);
  rz('ruebeR', 1, ['ruebe', 2], HAND);

  /* ---------- Tiere und Monster ----------
     hp Leben, w/h halbe Breite und Höhe, v Tempo, dmg Schaden, art Bewegung, feind 1 immer, 2 nur gereizt, wo Ort, bi
     Landschaften (leer: überall), d Beute [was, höchstens], g Gewicht beim Auswürfeln, m Nummer in der Sammlung */
  const MOB = {};
  let mobNr = 0;
  const mob = (k, s, o) => {
    MOB[k] = setzN({ w: 0.38, h: 0.9, v: 2.2, dmg: 0, art: 'lauf', g: 3, m: o.gesch || o.m ? -1 : mobNr++, ...o }, s);
  };
  const WIESE = [0, 1, 2, 3, 4, 16, 17, 34, 36, 37];
  mob('schleim', 'Schleimwürfel|Slime', {
    hp: 3, h: 0.72, v: 3.1, dmg: 1, art: 'huepf', feind: 1, wo: 'hoehle', g: 6, d: ['schleimball', 2, 'kohle', 1],
  });
  mob('schaf', 'Schaf|Sheep', { hp: 4, h: 0.95, v: 1.4, wo: 'wiese', bi: WIESE, g: 5, d: ['wolle', 2, 'fleisch', 1] });
  mob('kuh', 'Kuh|Cow', {
    hp: 5, w: 0.5, h: 1.1, v: 1.3, wo: 'wiese', bi: [...WIESE, 7], g: 4, d: ['leder', 2, 'fleisch', 2],
  });
  mob('schwein', 'Schwein|Pig', { hp: 4, h: 0.8, v: 1.5, wo: 'wiese', bi: [...WIESE, 5], g: 4, d: ['fleisch', 3] });
  mob('huhn', 'Huhn|Chicken', {
    hp: 2, w: 0.25, h: 0.65, v: 1.6, wo: 'wiese', bi: [...WIESE, 5, 6], g: 4, d: ['feder', 2, 'fleisch', 1],
  });
  mob('hase', 'Hase|Rabbit', {
    hp: 2, w: 0.22, h: 0.5, v: 3.4, art: 'huepf', wo: 'wiese', bi: [0, 1, 8, 10, 11, 17, 32, 33, 34],
    d: ['leder', 1, 'fleisch', 1],
  });
  mob('fuchs', 'Fuchs|Fox', { hp: 4, h: 0.6, v: 3, wo: 'wiese', bi: [0, 10, 11, 31, 32], g: 2, d: ['beere', 2] });
  mob('ziege', 'Bergziege|Mountain Goat', {
    hp: 5, h: 1.1, v: 2.4, wo: 'wiese', bi: [12, 35], g: 5, d: ['leder', 1, 'fleisch', 2],
  });
  mob('kamel', 'Kamel|Camel', { hp: 8, w: 0.6, h: 1.7, v: 1.6, wo: 'wiese', bi: [8, 9], g: 3, d: ['leder', 3] });
  mob('panda', 'Panda|Panda', { hp: 8, w: 0.5, h: 0.95, v: 1, wo: 'wiese', bi: [5, 30], g: 4, d: ['bambusP', 3] });
  mob('frosch', 'Frosch|Frog', {
    hp: 3, w: 0.25, h: 0.45, v: 3, art: 'huepf', wo: 'wiese', bi: [6, 37], g: 5, d: ['schleimball', 1],
  });
  mob('biene', 'Biene|Bee', {
    hp: 3, w: 0.25, h: 0.45, v: 2, dmg: 1, art: 'flug', feind: 2, wo: 'wiese', bi: [1, 4, 17, 34], g: 3, d: ['wabe', 2],
  });
  mob('pilzkuh', 'Pilzkuh|Mooshroom', {
    hp: 6, w: 0.5, h: 1.1, v: 1.2, wo: 'wiese', bi: [13], g: 8, d: ['pilzRot', 2, 'leder', 1, 'fleisch', 2],
  });
  mob('fledermaus', 'Fledermaus|Bat', { hp: 1, w: 0.25, h: 0.4, v: 2.6, art: 'flug', wo: 'hoehle', g: 3, d: [] });
  mob('kabeljau', 'Kabeljau|Cod', {
    hp: 2, w: 0.3, h: 0.35, v: 1.8, art: 'schwimm', wo: 'wasser', g: 6, d: ['fisch', 1],
  });
  mob('tintenfisch', 'Tintenfisch|Squid', {
    hp: 4, h: 0.8, v: 1.2, art: 'schwimm', wo: 'wasser', g: 3, d: ['tinte', 3],
  });
  mob('wolf', 'Wolf|Wolf', {
    hp: 6, h: 0.85, v: 4, dmg: 1.5, feind: 2, wo: 'wiese', bi: [0, 3, 10, 31, 32], g: 2, d: ['knochenI', 2],
  });
  mob('eisbaer', 'Eisbär|Polar Bear', {
    hp: 14, w: 0.6, h: 1.3, v: 3.2, dmg: 2.5, feind: 2, wo: 'wiese', bi: [11, 15, 33], g: 4, d: ['fisch', 3],
  });
  mob('enderman', 'Enderman|Enderman', {
    hp: 16, w: 0.3, h: 2.7, v: 5, dmg: 2.5, feind: 2, wo: 'nacht', g: 1, d: ['perle', 1],
  });
  mob('zombie', 'Zombie|Zombie', {
    hp: 8, w: 0.3, h: 1.8, v: 2.1, dmg: 1.5, feind: 1, wo: 'nacht', g: 6,
    d: ['fleisch', 1, 'eisen', 1, 'zombiekopf', 1],
  });
  mob('wuestenzombie', 'Wüstenzombie|Husk', {
    hp: 9, w: 0.3, h: 1.8, v: 2.3, dmg: 2, feind: 1, wo: 'nacht', bi: [8, 9, 39], g: 7, d: ['fleisch', 1, 'gold', 1],
  });
  mob('skelett', 'Skelett|Skeleton', {
    hp: 6, w: 0.28, h: 1.8, v: 2, dmg: 1, feind: 1, schuss: 'pfeil', wo: 'nacht', g: 4,
    d: ['knochenI', 3, 'skelettkopf', 1],
  });
  mob('spinne', 'Spinne|Spider', {
    hp: 6, w: 0.55, h: 0.7, v: 3.4, dmg: 1, feind: 1, klettert: 1, wo: 'nacht', g: 4, d: ['faden', 3],
  });
  mob('creeper', 'Creeper|Creeper', {
    hp: 7, w: 0.3, h: 1.6, v: 2.2, feind: 1, knall: 1, wo: 'nacht', g: 3, d: ['pulver', 3, 'creeperkopf', 1],
  });
  mob('hexe', 'Hexe|Witch', {
    hp: 10, w: 0.3, h: 1.9, v: 1.7, dmg: 1, feind: 1, schuss: 'trank', wo: 'nacht', g: 1,
    d: ['redstone', 3, 'glutstaub', 2, 'buch', 1],
  });
  mob('ertrunkener', 'Ertrunkener|Drowned', {
    hp: 8, w: 0.3, h: 1.8, v: 2, dmg: 1.5, art: 'schwimm', feind: 1, wo: 'wasser', dunkel: 1, g: 4,
    d: ['kupfer', 2, 'fleisch', 1],
  });
  mob('magmawuerfel', 'Magmawürfel|Magma Cube', {
    hp: 6, w: 0.45, h: 0.85, v: 3.4, dmg: 1.5, art: 'huepf', feind: 1, wo: 'glut', g: 5, d: ['magmacreme', 2],
  });
  mob('lohe', 'Lohe|Blaze', {
    hp: 9, w: 0.35, h: 1.6, v: 1.8, dmg: 1.5, art: 'flug', feind: 1, schuss: 'feuerball', wo: 'glut', g: 3,
    d: ['rute', 1],
  });
  mob('ghast', 'Ghast|Ghast', {
    hp: 8, w: 0.9, h: 1.8, v: 1.2, dmg: 2, art: 'flug', feind: 1, schuss: 'feuerball', wo: 'glut', g: 2,
    d: ['pulver', 2, 'traene', 1],
  });
  mob('witherskelett', 'Witherskelett|Wither Skeleton', {
    hp: 12, w: 0.32, h: 2.2, v: 2.8, dmg: 2.5, feind: 1, wo: 'glut', g: 3,
    d: ['kohle', 2, 'knochenI', 2, 'witherkopf', 1],
  });
  mob('waechter', 'Wächter|Warden', {
    hp: 140, w: 0.7, h: 2.8, v: 2.9, dmg: 3.5, feind: 1, schuss: 'schall', boss: 1, wo: 'nie',
    d: ['stern', 1, 'diamant', 6, 'netherit', 1],
  });
  /* Zweite Lieferung. ort: nur bei diesem Bauwerk, ende: auch im Ende. m ab 31 zählt in der zweiten Sammlung. */
  mob('pferd', 'Pferd|Horse', { hp: 10, w: 0.55, h: 1.5, v: 3.2, wo: 'wiese', bi: [1, 7, 34], g: 3, d: ['leder', 2] });
  mob('lama', 'Lama|Llama', {
    hp: 7, w: 0.45, h: 1.6, v: 1.6, dmg: 0.5, feind: 2, schuss: 'spucke', wo: 'wiese', bi: [7, 12, 36], g: 3,
    d: ['leder', 2],
  });
  mob('katze', 'Katze|Cat', {
    hp: 4, w: 0.25, h: 0.55, v: 3, ort: ['dorf', 'huette'], wo: 'nie', g: 1, d: ['faden', 1],
  });
  mob('papagei', 'Papagei|Parrot', {
    hp: 3, w: 0.2, h: 0.5, v: 2.4, art: 'flug', wo: 'wiese', bi: [5, 30], g: 5, d: ['feder', 2],
  });
  mob('schildkroete', 'Schildkröte|Turtle', {
    hp: 10, w: 0.5, h: 0.45, v: 0.7, wo: 'wiese', bi: [14], g: 6, d: ['panzer', 1, 'seegras', 2],
  });
  mob('delfin', 'Delfin|Dolphin', {
    hp: 5, w: 0.55, h: 0.6, v: 4.6, art: 'schwimm', wo: 'wasser', bi: [18, 19, 38], g: 3, d: ['fisch', 1],
  });
  mob('lachs', 'Lachs|Salmon', {
    hp: 2, w: 0.35, h: 0.4, v: 2.2, art: 'schwimm', wo: 'wasser', bi: [15, 18, 38], g: 5, d: ['fisch', 1],
  });
  mob('tropenfisch', 'Tropenfisch|Tropical Fish', {
    hp: 2, w: 0.22, h: 0.35, v: 2.2, art: 'schwimm', wo: 'wasser', bi: [19], g: 9, d: ['fisch', 1],
  });
  mob('kugelfisch', 'Kugelfisch|Pufferfish', {
    hp: 2, w: 0.3, h: 0.5, v: 1, dmg: 1, art: 'schwimm', feind: 2, wo: 'wasser', bi: [18, 19], g: 2, d: ['fisch', 1],
  });
  mob('leuchttinte', 'Leuchttintenfisch|Glow Squid', {
    hp: 4, h: 0.8, v: 1.2, art: 'schwimm', wo: 'wasser', bi: [38], g: 4, d: ['glutstaub', 2, 'tinte', 1],
  });
  mob('axolotl', 'Axolotl|Axolotl', {
    hp: 5, w: 0.35, h: 0.4, v: 1.8, wo: 'hoehle', bi: [27], g: 12, d: ['tonball', 1],
  });
  mob('dorfbewohner', 'Dorfbewohner|Villager', {
    hp: 8, w: 0.3, h: 1.85, v: 1.3, ort: ['dorf'], wo: 'nie', g: 3, d: ['brot', 1],
  });
  mob('eisengolem', 'Eisengolem|Iron Golem', {
    hp: 40, w: 0.6, h: 2.6, v: 2.4, dmg: 4, feind: 2, ort: ['dorf'], wo: 'nie', g: 1, d: ['eisen', 4, 'mohn', 1],
  });
  mob('pluenderer', 'Plünderer|Pillager', {
    hp: 10, w: 0.3, h: 1.85, v: 2.2, dmg: 1.5, feind: 1, schuss: 'pfeil', ort: ['posten', 'anwesen'], wo: 'nie', g: 5,
    d: ['smaragd', 1, 'faden', 2],
  });
  mob('diener', 'Diener|Vindicator', {
    hp: 10, w: 0.3, h: 1.85, v: 3.1, dmg: 3, feind: 1, ort: ['anwesen'], wo: 'nie', g: 5, d: ['smaragd', 2],
  });
  mob('phantom', 'Phantom|Phantom', {
    hp: 8, w: 0.7, h: 0.5, v: 5, dmg: 1.5, art: 'flug', feind: 1, wo: 'nacht', g: 1, d: ['phantomhaut', 2],
  });
  mob('streuner', 'Streuner|Stray', {
    hp: 6, w: 0.28, h: 1.8, v: 2, dmg: 1.5, feind: 1, schuss: 'pfeil', wo: 'nacht', bi: [11, 15, 32, 33], g: 6,
    d: ['knochenI', 3],
  });
  mob('moorskelett', 'Moorskelett|Bogged', {
    hp: 6, w: 0.28, h: 1.8, v: 1.9, dmg: 1.5, feind: 1, schuss: 'pfeil', wo: 'nacht', bi: [6, 37], g: 6,
    d: ['knochenI', 2, 'pilzBraun', 1],
  });
  mob('hoehlenspinne', 'Höhlenspinne|Cave Spider', {
    hp: 5, w: 0.4, h: 0.5, v: 3.8, dmg: 1.5, feind: 1, klettert: 1, ort: ['mine'], wo: 'nie', g: 5, d: ['faden', 2],
  });
  mob('silberfisch', 'Silberfischchen|Silverfish', {
    hp: 3, w: 0.25, h: 0.3, v: 3.4, dmg: 0.5, feind: 1, ort: ['feste'], wo: 'nie', g: 5, d: ['bruch', 1],
  });
  mob('endermite', 'Endermite|Endermite', {
    hp: 3, w: 0.2, h: 0.3, v: 3, dmg: 1, feind: 1, wo: 'ende', g: 1, d: ['perle', 1],
  });
  mob('shulker', 'Shulker|Shulker', {
    hp: 12, w: 0.5, h: 1, v: 0, dmg: 1, art: 'fest', feind: 1, schuss: 'schwebe', ort: ['endstadt'], wo: 'nie', g: 9,
    d: ['schale', 1],
  });
  mob('piglin', 'Piglin|Piglin', {
    hp: 7, w: 0.3, h: 1.85, v: 2.6, dmg: 2, feind: 2, wo: 'glut', bi: [20, 22], g: 4, d: ['gold', 2, 'piglinkopf', 1],
  });
  mob('zpiglin', 'Zombifizierter Piglin|Zombified Piglin', {
    hp: 8, w: 0.3, h: 1.85, v: 2.4, dmg: 2, feind: 2, wo: 'glut', g: 4, d: ['gold', 1, 'fleisch', 1],
  });
  mob('hoglin', 'Hoglin|Hoglin', {
    hp: 14, w: 0.6, h: 1.3, v: 2.8, dmg: 2.5, feind: 1, wo: 'glut', bi: [22], g: 5, d: ['fleisch', 3, 'leder', 1],
  });
  mob('schreiter', 'Schreiter|Strider', { hp: 8, w: 0.45, h: 1.7, v: 1.4, wo: 'glut', g: 3, d: ['faden', 3] });
  mob('tiefwaechter', 'Tiefseewächter|Guardian', {
    hp: 12, w: 0.45, h: 0.85, v: 2, dmg: 1.5, art: 'schwimm', feind: 1, schuss: 'strahl', ort: ['monument'], wo: 'nie',
    g: 8, d: ['scherbe', 3, 'prismak', 2],
  });
  mob('knarz', 'Knarz|Creaking', {
    hp: 12, w: 0.35, h: 2.6, v: 3.6, dmg: 2, feind: 1, wo: 'nacht', bi: [40], g: 9, d: ['harz', 3],
  });
  mob('guerteltier', 'Gürteltier|Armadillo', {
    hp: 5, w: 0.35, h: 0.55, v: 1.4, wo: 'wiese', bi: [7, 39], g: 4, d: ['schuppe', 1],
  });
  mob('schnueffler', 'Schnüffler|Sniffer', {
    hp: 8, w: 0.85, h: 1.5, v: 0.9, wo: 'wiese', bi: [4, 17, 31], g: 1, d: ['fackellilie', 1, 'kannen', 1],
  });
  mob('brise', 'Brise|Breeze', {
    hp: 12, w: 0.3, h: 1.6, v: 3.4, dmg: 1.5, art: 'huepf', feind: 1, schuss: 'wind', ort: ['kammer'], wo: 'nie', g: 3,
    d: ['windkugel', 4],
  });
  mob('drache', 'Enderdrache|Ender Dragon', {
    hp: 200, w: 2.4, h: 2.2, v: 12, dmg: 3, art: 'drache', feind: 1, boss: 1, wo: 'nie', m: -1,
    d: ['diamant', 8, 'erfahrung', 12],
  });
  mob('kristallE', 'Endkristall|End Crystal', {
    hp: 1, w: 0.5, h: 1.2, v: 0, art: 'fest', wo: 'nie', m: -1, ding: 1, d: [],
  });
  for (const [k, s, v, dmg] of [
    ['pfeil', 'Pfeil|Arrow', 11, 1.5], ['trank', 'Trank|Potion', 7, 1.5], ['feuerball', 'Feuerball|Fireball', 6, 2],
    ['schall', 'Schallwelle|Sonic Boom', 9, 3], ['spucke', 'Spucke|Spit', 7, 0.5],
    ['schwebe', 'Shulkergeschoss|Shulker Bullet', 4, 1], ['strahl', 'Wasserstrahl|Water Beam', 13, 1.5],
    ['wind', 'Windstoß|Wind Burst', 8, 1.5], ['drachenfeuer', 'Drachenfeuer|Dragon Fireball', 9, 2.5],
    ['atem', 'Drachenatem|Dragon’s Breath', 7, 1],
  ])
    mob(k, s, { hp: 1, w: 0.12, h: 0.24, v, dmg, gesch: 1, wo: 'nie', d: [] });
  for (const m of Object.values(MOB)) {
    const l = [];
    for (let i = 0; i < m.d.length; i += 2) l.push([ID[m.d[i]], m.d[i + 1]]);
    m.d = l;
  }

  /* ---------- Erfahrung und Verzaubern ----------
     Werkzeug hat hier Stufen und geht nicht kaputt, darum gehört eine Verzauberung zur Werkzeugart und bleibt beim
     Aufrüsten.
     Je Verzauberung: Name, höchste Stufe, Werkzeug, Gewicht, ab welcher Kraft Stufe 1, Abstand je Stufe */
  const VZ = {
    effizienz: ['Effizienz|Efficiency', 5, 'pick axt schaufel', 10, 1, 10],
    behutsam: ['Behutsamkeit|Silk Touch', 1, 'pick axt schaufel', 2, 15, 0],
    glueck: ['Glück|Fortune', 3, 'pick axt schaufel', 3, 15, 9],
    schaerfe: ['Schärfe|Sharpness', 5, 'schwert', 10, 1, 9], rueckstoss: ['Rückstoß|Knockback', 2, 'schwert', 5, 5, 18],
    verbrennung: ['Verbrennung|Fire Aspect', 2, 'schwert', 3, 10, 18],
    pluendern: ['Plünderung|Looting', 3, 'schwert', 3, 15, 9],
    schwung: ['Schwungkraft|Sweeping Edge', 3, 'schwert', 3, 5, 9],
    schutz: ['Schutz|Protection', 4, 'ruest', 10, 1, 9], federfall: ['Federfall|Feather Falling', 4, 'ruest', 5, 5, 6],
    feuerschutz: ['Feuerschutz|Fire Protection', 4, 'ruest', 5, 8, 8], dornen: ['Dornen|Thorns', 3, 'ruest', 2, 10, 14],
    atmung: ['Atmung|Respiration', 3, 'ruest', 3, 8, 9],
    wasserlauf: ['Wasserläufer|Depth Strider', 3, 'ruest', 3, 8, 9],
  };
  for (const k in VZ) {
    const [s, max, wz_, gew, ab, je] = VZ[k];
    VZ[k] = setzN({ max, wz: wz_.split(' '), gew, ab, je }, s);
  }
  const FEIND = { behutsam: 'glueck', glueck: 'behutsam' }, ROEM = ['', 'I', 'II', 'III', 'IV', 'V'];
  /* So viel Erfahrung kostet der Aufstieg von Stufe l zur nächsten */
  const xpBis = l => (l < 16 ? 2 * l + 7 : l < 31 ? 5 * l - 38 : 9 * l - 158);
  const XPB = new Map(
      Object.entries({
        kohleerz: 1, kohleerzT: 1, redstoneerz: 3, redstoneerzT: 3, lapiserz: 3, lapiserzT: 3, smaragderz: 5,
        smaragderzT: 5, diamanterz: 6, diamanterzT: 6, quarzerz: 3, nethergold: 1, kristall: 3, schrott: 4, sculk: 1,
        spawner: 25,
      }).map(([k, v]) => [ID[k], v])
    ),
    xpBlock = n => XPB.get(n) || 0,
    xpTier = typ => {
      const M = MOB[typ];
      return typ === 'drache' ? 1500 : M.boss ? 120 : M.ding ? 0 : M.feind === 1 ? 5 : M.feind ? 4 : 2;
    };
  /* Drei Angebote eines Zaubertischs: braucht (Stufen, die man haben muss), l (Verzauberungen). saat bleibt, bis man
     zaubert. b: Bücherregale ringsum, höchstens 15 */
  function angebote(saat, k, b, hat) {
    const z = i =>
        misch(
          saat,
          i,
          [...k].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7)
        ),
      basis = 1 + Math.floor(z(1) * 8) + (b >> 1) + Math.floor(z(2) * (b + 1)),
      M0 = [Math.max(1, Math.floor(basis / 3)), Math.floor((basis * 2) / 3) + 1, Math.max(basis, b * 2)];
    return M0.map((braucht, i) => {
      const l = [], w = Math.max(1, Math.round((braucht + 1 + z(10 + i) * 5) * (0.85 + z(20 + i) * 0.3)));
      let r = w;
      for (let n = 0; n < 4; n++) {
        const L = [];
        let G = 0;
        for (const id in VZ) {
          const V = VZ[id];
          if (!V.wz.includes(k) || l.some(q => q[0] === id || q[0] === FEIND[id]) || hat[FEIND[id]]) continue;
          let s = 0;
          while (s < V.max && w >= V.ab + V.je * s) s++;
          if (s > (hat[id] || 0)) {
            L.push([id, s]);
            G += V.gew;
          }
        }
        if (!L.length) break;
        let q = z(30 + i * 5 + n) * G;
        const e = L.find(o => (q -= VZ[o[0]].gew) < 0) || L[0];
        l.push(e);
        if (z(60 + i * 5 + n) * 50 > r + 1) break;
        r = r >> 1;
      }
      return { braucht, l };
    });
  }
  /* Prüft eine gespeicherte Liste: nur, was es gibt, höchstens die höchste Stufe */
  const vzVon = o => {
    const r = {};
    for (const [k] of WZ) {
      r[k] = {};
      const q = o && typeof o === 'object' && o[k];
      if (q && typeof q === 'object')
        for (const id in VZ)
          if (VZ[id].wz.includes(k) && Number.isInteger(q[id]) && q[id] > 0 && !r[k][FEIND[id]])
            r[k][id] = Math.min(VZ[id].max, q[id]);
    }
    return r;
  };
  const regaleUm = (x, y) => {
    let n = 0;
    for (let a = -5; a <= 5; a++) for (let c = -4; c <= 2; c++) if (at(x + a, y + c) === ID.regal) n++;
    return Math.min(15, n);
  };

  /* ---------- Landschaften ----------
     o oberste Schicht, u darunter, baum Hölzer, dicht Bäume, pf Pflanzen mit Gewicht, pd wie viele, fern Farben der
     Hügel hinten und vorn */
  const BIOM = [],
    bio = (s, o, u, baum, dicht, pd, pf, fern, mehr) => {
      const l = [];
      for (let i = 0; i < pf.length; i += 2) for (let j = 0; j < pf[i + 1]; j++) l.push(ID[pf[i]]);
      BIOM.push(setzN({ o: ID[o], u: ID[u], baum, dicht, pd, pf: l, fern, ...mehr }, s));
    };
  bio(
    'Herbstwald|Autumn Forest',
    'laubboden',
    'erde',
    [0],
    0.5,
    0.3,
    ['trockengras', 5, 'pilzBraun', 2, 'pilzRot', 1, 'kuerbis', 1, 'farn', 2],
    ['#d98a4a', '#b5622d']
  );
  bio(
    'Grasland|Plains',
    'gras',
    'erde',
    [1],
    0.08,
    0.55,
    ['hochgras', 9, 'mohn', 1, 'loewenzahn', 2, 'kornblume', 1, 'margerite', 2, 'sonnenblume', 1],
    ['#8fbf6a', '#5f9a45']
  );
  bio(
    'Eichenwald|Oak Forest',
    'gras',
    'erde',
    [1, 1, 2],
    0.6,
    0.4,
    ['hochgras', 6, 'farn', 3, 'maigloeckchen', 1, 'rosenstrauch', 1, 'flieder', 1, 'pilzBraun', 1],
    ['#7fb060', '#4c8238']
  );
  bio(
    'Dunkler Wald|Dark Forest',
    'podsol',
    'erde',
    [6],
    0.8,
    0.35,
    ['pilzRot', 2, 'pilzBraun', 3, 'farn', 4, 'schattenrose', 1],
    ['#4f7048', '#2f4a2c'],
    { gpilz: 0.12 }
  );
  bio(
    'Kirschhain|Cherry Grove',
    'gras',
    'erde',
    [7],
    0.45,
    0.6,
    ['hochgras', 4, 'tulpeRosa', 3, 'pfingstrose', 2, 'zierlauch', 1, 'maigloeckchen', 1],
    ['#eab6cc', '#b8809c']
  );
  bio(
    'Dschungel|Jungle',
    'dschungelgras',
    'erde',
    [4],
    0.85,
    0.7,
    ['hochgras', 5, 'farn', 6, 'melone', 1, 'orchidee', 2, 'beeren', 1],
    ['#4fa04a', '#2c7030']
  );
  bio(
    'Mangrovensumpf|Mangrove Swamp',
    'schlamm',
    'schlamm',
    [8],
    0.55,
    0.4,
    ['hochgras', 4, 'orchidee', 2, 'pilzBraun', 2, 'rohr', 3],
    ['#6f8a5c', '#465f3c']
  );
  bio(
    'Savanne|Savanna',
    'savannengras',
    'erde',
    [5],
    0.2,
    0.6,
    ['trockengras', 10, 'busch', 1, 'tulpeOrange', 1, 'sonnenblume', 1],
    ['#cbb268', '#9a8440']
  );
  bio(
    'Wüste|Desert',
    'sand',
    'sand',
    [],
    0,
    0.16,
    ['kaktus', 5, 'busch', 5, 'trockengras', 1],
    ['#e8cf94', '#cfae68'],
    { tiefU: 'sandstein' }
  );
  bio('Tafelberge|Badlands', 'rotsand', 'terrakotta', [], 0, 0.12, ['kaktus', 3, 'busch', 5], ['#d08050', '#a85530'], {
    bunt: 1,
  });
  bio(
    'Taiga|Taiga',
    'podsol',
    'erde',
    [3],
    0.65,
    0.4,
    ['farn', 8, 'beeren', 3, 'pilzBraun', 1, 'lavendel', 1],
    ['#7f9f8c', '#4a6c58']
  );
  bio(
    'Schneeland|Snowy Plains',
    'schneegras',
    'erde',
    [3],
    0.16,
    0.05,
    ['busch', 2, 'beeren', 1],
    ['#d4e4ee', '#a4bccc'],
    { kalt: 1 }
  );
  bio(
    'Gebirge|Mountains',
    'stein',
    'stein',
    [3],
    0.1,
    0.1,
    ['enzian', 3, 'margerite', 2, 'hochgras', 3],
    ['#9aa2ac', '#6c747e'],
    { berg: 1 }
  );
  bio(
    'Pilzland|Mushroom Fields',
    'myzel',
    'erde',
    [],
    0,
    0.25,
    ['pilzRot', 4, 'pilzBraun', 4],
    ['#a08a9c', '#74606e'],
    { gpilz: 0.6 }
  );
  bio('Strand|Beach', 'sand', 'sand', [9], 0.22, 0.05, ['busch', 1, 'rohr', 2], ['#7fc0d8', '#4a94b8']);
  bio('Eismeer|Frozen Ocean', 'kies', 'kies', [], 0, 0.1, ['seegras', 1], ['#c8dcec', '#94b4d0'], { see: 1, kalt: 1 });
  bio(
    'Birkenwald|Birch Forest',
    'gras',
    'erde',
    [2],
    0.6,
    0.4,
    ['hochgras', 6, 'maigloeckchen', 2, 'loewenzahn', 1, 'flieder', 1],
    ['#a4c878', '#6f9a50']
  );
  bio(
    'Blumenwiese|Flower Meadow',
    'gras',
    'erde',
    [1, 7],
    0.05,
    0.92,
    [
      'mohn', 2, 'loewenzahn', 2, 'kornblume', 3, 'zierlauch', 2, 'margerite', 2, 'tulpeRot', 2, 'tulpeOrange', 2,
      'tulpeWeiss', 2, 'tulpeRosa', 2, 'lavendel', 3, 'hochgras', 3,
    ],
    ['#9ac470', '#6a9a4a']
  );
  bio('Ozean|Ocean', 'sand', 'kies', [], 0, 0.45, ['seegras', 6, 'tang', 4], ['#5aa0cc', '#3a7cb0'], { see: 1 });
  bio(
    'Korallenmeer|Coral Reef',
    'sand',
    'sand',
    [],
    0,
    0.8,
    [
      'seegras', 3, 'faecher1', 2, 'faecher2', 2, 'faecher3', 2, 'faecher4', 2, 'faecher5', 2, 'koralle1', 1,
      'koralle2', 1, 'koralle3', 1, 'koralle4', 1, 'koralle5', 1,
    ],
    ['#5ac4d8', '#3aa0c0'],
    { see: 1 }
  );
  bio('Unterwelt|Nether', 'netherrack', 'netherrack', [], 0, 0, [], ['#5a1a1a', '#38100f']);
  /* Zweite Lieferung. Ab 21, weil die Sammlung nach Nummern zählt. haengt: was unter Laub hängt, gross: hohe Bäume,
     zapfen: Eistürme statt Bäumen */
  bio('Seelensandtal|Soul Sand Valley', 'seelensand', 'seelenerde', [], 0, 0, [], ['#2a4a50', '#1a3036']);
  bio('Karmesinwald|Crimson Forest', 'karmin', 'netherrack', [], 0, 0, [], ['#7a1a20', '#4a0f14']);
  bio('Wirrwald|Warped Forest', 'wirrn', 'netherrack', [], 0, 0, [], ['#1a6a64', '#0f423e']);
  bio('Basaltdeltas|Basalt Deltas', 'basalt', 'schwarzstein', [], 0, 0, [], ['#4a464e', '#2c2a30']);
  bio('Das Ende|The End', 'endstein', 'endstein', [], 0, 0, [], ['#1c1428', '#120c1c']);
  bio('Endhochland|End Highlands', 'endstein', 'endstein', [], 0, 0, [], ['#2a1c38', '#1a1226']);
  bio('Üppige Höhlen|Lush Caves', 'moos', 'stein', [], 0, 0, [], ['#4f8a3a', '#2f5a24']);
  bio('Tropfsteinhöhlen|Dripstone Caves', 'tropfstein', 'stein', [], 0, 0, [], ['#8a6a58', '#5a443a']);
  bio('Tiefes Dunkel|Deep Dark', 'sculk', 'schiefer', [], 0, 0, [], ['#0f3a44', '#08222a']);
  bio(
    'Bambusdschungel|Bamboo Jungle',
    'podsol',
    'erde',
    [4],
    0.25,
    0.85,
    ['bambusP', 12, 'farn', 4, 'hochgras', 3, 'melone', 1],
    ['#6fb050', '#3f7a34']
  );
  bio(
    'Urwaldtaiga|Old Growth Taiga',
    'podsol',
    'erde',
    [3],
    0.6,
    0.5,
    ['farn', 8, 'pilzBraun', 2, 'beeren', 2, 'laubstreu', 2],
    ['#5f8068', '#355040'],
    { gross: 1 }
  );
  bio(
    'Verschneite Taiga|Snowy Taiga',
    'schneegras',
    'erde',
    [3],
    0.6,
    0.12,
    ['beeren', 3, 'farn', 2],
    ['#b8ccd8', '#6f8c98'],
    { kalt: 1 }
  );
  bio('Eiszapfen-Ebene|Ice Spikes', 'schnee', 'packeis', [3], 0.5, 0, [], ['#cfe6f8', '#8fb8e0'], {
    kalt: 1, zapfen: 1,
  });
  bio(
    'Sonnenblumenebene|Sunflower Plains',
    'gras',
    'erde',
    [1],
    0.05,
    0.8,
    ['sonnenblume', 8, 'hochgras', 6, 'loewenzahn', 2, 'wildblumen', 2],
    ['#b8c860', '#7a9a40']
  );
  bio('Steinige Gipfel|Stony Peaks', 'kalzit', 'stein', [], 0, 0.03, ['enzian', 1], ['#c4c0b8', '#8a8680'], {
    berg: 1,
  });
  bio(
    'Zerzauste Hügel|Windswept Hills',
    'gras',
    'stein',
    [3, 1],
    0.25,
    0.3,
    ['hochgras', 6, 'busch', 1, 'margerite', 1],
    ['#8aa08a', '#5a7260']
  );
  bio(
    'Sumpf|Swamp',
    'gras',
    'schlamm',
    [1],
    0.4,
    0.5,
    ['hochgras', 5, 'orchidee', 3, 'pilzBraun', 2, 'gluehbusch', 1, 'rohr', 2],
    ['#6a7f4a', '#43562e'],
    { haengt: ['ranken', 0.4], nass: 1 }
  );
  bio('Tiefsee|Deep Ocean', 'kies', 'kies', [], 0, 0.35, ['seegras', 4, 'tang', 5], ['#3f7eb0', '#24547e'], { see: 1 });
  bio(
    'Bewaldete Tafelberge|Wooded Badlands',
    'grob',
    'terrakotta',
    [1],
    0.45,
    0.35,
    ['trockengras', 5, 'busch', 3, 'kaktusbluete', 1],
    ['#c08a50', '#8a5a34'],
    { bunt: 1 }
  );
  bio(
    'Blasser Garten|Pale Garden',
    'blassmoos',
    'erde',
    [12],
    0.75,
    0.35,
    ['augenbluete', 2, 'blassteppich', 5],
    ['#a8aca6', '#767c74'],
    { haengt: ['haengemoos', 0.6], herz: 1 }
  );
  const ENDE = 25,
    ENDHOCH = 26,
    MILD = [0, 1, 1, 2, 16, 3, 4, 17, 13],
    WARM = [8, 8, 9, 7, 7, 5, 5, 6],
    KALTL = [10, 10, 11, 11, 2],
    MILD2 = [0, 1, 1, 2, 2, 16, 3, 3, 4, 17, 13, 34, 37, 40],
    WARM2 = [8, 8, 9, 39, 7, 7, 5, 30, 6],
    KALT2 = [10, 31, 32, 11, 33, 2],
    HOELLE = 20,
    /* Dritte Fassung: nach Feuchte sortiert, von trocken bis nass */
    MILD3 = [34, 1, 1, 17, 16, 0, 0, 2, 2, 4, 3, 40, 37, 13],
    WARM3 = [8, 8, 9, 39, 7, 7, 5, 30, 6],
    KALT3 = [33, 11, 11, 10, 10, 32, 32, 31];

  /* ---------- Rauschen ---------- */
  let g = null; // die Welt, mit der gerade gerechnet wird
  const misch = (s, x, y = 0) => {
      let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041);
      h = Math.imul(h ^ (h >>> 15), 2246822519);
      h = Math.imul(h ^ (h >>> 13), 3266489917);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    },
    weich = u => u * u * (3 - 2 * u);
  const n1 = (s, x) => {
    const i = Math.floor(x), a = misch(s, i);
    return (a + (misch(s, i + 1) - a) * weich(x - i)) * 2 - 1;
  };
  const n2 = (s, x, y) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      u = weich(x - i),
      v = weich(y - j),
      a = misch(s, i, j),
      c = misch(s, i, j + 1),
      p = a + (misch(s, i + 1, j) - a) * u,
      q = c + (misch(s, i + 1, j + 1) - c) * u;
    return (p + (q - p) * v) * 2 - 1;
  };
  /* Ein Los aus einer Liste */
  const los = (l, z) => l[Math.min(l.length - 1, Math.floor(z * l.length))];

  /* ---------- Oberfläche ---------- */
  /* Drei Fassungen der Landschaft: Welten von früher behalten rund um ihre Bauten genau die alte, alles weiter draußen
     ist neu. g.v1 (von, bis): die erste, g.v2 (von, bis): die zweite, darin liegt auch g.v1. Sonst gilt die dritte */
  const frueher = x => !!g.v1 && x >= g.v1[0] && x <= g.v1[1],
    zweite = x => !!g.v2 && x >= g.v2[0] && x <= g.v2[1];
  /* Höhe des Bodens. Am Start und an einer alten Karte (g.alt) geht die Landschaft sanft über. f: Breite der Berge und
     Meere */
  function roheHoehe(x, F) {
    const A = g.alt, s = g.s;
    let d, z = BODEN;
    if (A) {
      const e = A.x + A.top.length - 1;
      if (x >= A.x && x <= e) return A.top[x - A.x];
      d = x < A.x ? A.x - x : x - e;
      z = A.top[x < A.x ? 0 : A.top.length - 1];
    } else d = x < -3 ? -3 - x : x > 10 ? x - 10 : 0;
    const k = n1(s + 3, x / (190 * F)), q = n1(s + 4, x / (330 * F)), r = n1(s + 5, x / 37), f = n1(s + 6, x / 11);
    let h = BODEN - k * 9 - r * 4 - f * 1.2;
    if (k < -0.32) h += (-0.32 - k) * 52;
    if (q > 0.3) h -= (q - 0.3) * 64 * (0.75 + 0.25 * r);
    if (d < 48) h = z + (h - z) * weich(d / 48);
    return clamp(Math.round(h), 12, TIEF - 4);
  }
  /* Dritte Fassung. Drei langsame Rauschen wie im Original: k Meer oder Land, e sanft oder rau, dazu Gipfel und Täler.
     Liefert Höhe + 256, wo Meer ist, + 512, wo Gebirge ist */
  const KNICK = [
    [-1, SEE + 32], [-0.62, SEE + 22], [-0.44, SEE + 9], [-0.36, SEE + 1], [-0.28, SEE - 3], [0, SEE - 6],
    [0.5, SEE - 10], [1, SEE - 16],
  ];
  function neueForm(x) {
    const s = g.s,
      k = n1(s + 110, x / 620) * 0.75 + n1(s + 111, x / 170) * 0.25,
      e1 = n1(s + 112, x / 430),
      e = e1 * 0.85 + n1(s + 113, x / 120) * 0.15,
      land = clamp((k + 0.25) / 0.25, 0, 1),
      berg = weich(clamp((-e - 0.2) / 0.4, 0, 1)) * land,
      tafel = weich(clamp((n1(s + 114, x / 310) + 0.05) / 0.3, 0, 1)) * land;
    let i = 1;
    while (i < KNICK.length - 1 && k > KNICK[i][0]) i++;
    const [k0, h0] = KNICK[i - 1], [k1, h1] = KNICK[i], fein = n1(s + 116, x / 13);
    let h = h0 + ((h1 - h0) * (k - k0)) / (k1 - k0);
    // sanfte Hügel, mal flacher, mal höher
    h -= n1(s + 115, x / 46) * 3.4 + fein * 1.3 + (n1(s + 117, x / 260) + 1) * 2.5 * land * n1(s + 118, x / 70);
    if (berg) {
      const p = 1 - Math.abs(n1(s + 119, x / 95));
      h -= berg * (p * p * 36 + n1(s + 120, x / 21) * 5);
    }
    if (tafel) {
      // Tafeln mit Klippen: Die Höhe rastet in Stufen von 8 Blöcken ein
      const u = (h - n1(s + 121, x / 130) * 13 * tafel) / 8, st = Math.floor(u);
      h += ((st + weich(clamp((u - st - 0.42) / 0.12, 0, 1))) * 8 - h) * tafel;
    }
    const fluss = clamp((0.13 - Math.abs(n1(s + 122, x / 340))) / 0.09, 0, 1) * (berg < 0.6 ? land : 0);
    if (fluss && h < SEE + 4) h += (SEE + 4 - h) * weich(fluss);
    const d = x < -3 ? -3 - x : x > 10 ? x - 10 : 0;
    if (d < 48) h = BODEN + (h - BODEN) * weich(d / 48);
    return clamp(Math.round(h), 12, TIEF - 4) + (k < -0.26 ? 256 : 0) + (e1 < -0.42 && land > 0.5 ? 512 : 0);
  }
  /* Wird je Spalte oft gebraucht, darum gemerkt, solange es dieselbe Welt mit denselben Grenzen ist */
  const formen = new Map();
  let fuer = [];
  function form(x) {
    if (fuer[0] !== g || fuer[1] !== g.v1 || fuer[2] !== g.v2 || fuer[3] !== g.alt || formen.size > 30000) {
      formen.clear();
      fuer = [g, g.v1, g.v2, g.alt];
    }
    let f = formen.get(x);
    if (f === undefined) {
      const v = g.v2, d = !v ? 1e9 : x < v[0] ? v[0] - x : x - v[1];
      if (d <= 0) f = zweiteHoehe(x);
      else {
        f = neueForm(x);
        if (d < 64) {
          const h = f % 256, z = zweiteHoehe(x < v[0] ? v[0] : v[1]);
          f += Math.round(z + (h - z) * weich(d / 64)) - h;
        }
      }
      formen.set(x, f);
    }
    return f;
  }
  const hoehe = x => (x > ENDM ? endBoden(x) : form(x) % 256);
  function zweiteHoehe(x) {
    const v = g.v1;
    if (!v) return roheHoehe(x, 1.4);
    const d = x < v[0] ? v[0] - x : x - v[1];
    if (d <= 0) return roheHoehe(x, 1);
    const h = roheHoehe(x, 1.4);
    if (d >= 48) return h;
    const z = roheHoehe(x < v[0] ? v[0] : v[1], 1);
    return Math.round(z + (h - z) * weich(d / 48));
  }
  const altHier = x => g.alt && x >= g.alt.x - 20 && x < g.alt.x + g.alt.top.length + 20;
  function neuesBiom(x, h) {
    const s = g.s,
      u = x / 240,
      i = Math.floor(u),
      c = u - i < misch(s + 9, i) * 0.4 ? i - 1 : i,
      t = n1(s + 1, c * 0.17),
      kalt = t < -0.25,
      f = form(x);
    if (f & 256 && h > SEE + 1) return kalt ? 15 : t > 0.3 ? 19 : misch(s + 76, Math.round(x / 620)) < 0.45 ? 38 : 18;
    if (Math.abs(x) < 64) return 0;
    if (f & 256 && h > SEE - 5) return kalt ? 11 : 14;
    if (f & 512) return los([35, 36, 12], misch(s + 75, Math.round(x / 430)));
    const nass = (n1(s + 123, c * 0.45) + 1) * 0.36 + misch(s + 2, c) * 0.28;
    return los(kalt ? KALT3 : t > 0.25 ? WARM3 : MILD3, nass);
  }
  function biomBei(x, h) {
    if (x > ENDM) return Math.abs(x - ENDX) < 260 ? ENDE : ENDHOCH;
    if (!zweite(x)) return neuesBiom(x, h);
    const s = g.s,
      neu = !frueher(x),
      u = x / (neu ? 240 : 150),
      i = Math.floor(u),
      c = u - i < misch(s + 9, i) * 0.4 ? i - 1 : i,
      t = n1(s + 1, c * 0.37),
      kalt = t < -0.22;
    /* Welcher Berg, welches Meer: ein Los je Gipfel und je Becken (462 und 266: die Abstände aus roheHoehe), sonst
       zerfielen sie in schmale Streifen */
    const berg = neu ? misch(s + 75, Math.round(x / 462)) : 1,
      meer = neu ? misch(s + 76, Math.round(x / 266)) : 1;
    if (h > SEE + 1) return kalt ? 15 : t > 0.3 ? 19 : meer < 0.45 ? 38 : 18;
    if (Math.abs(x) < 64 || altHier(x)) return 0;
    if (h > SEE - 2 && !(neu && kalt)) return kalt ? 11 : 14;
    if (neu ? h < 50 && n1(s + 4, x / 462) > 0.62 : h < 41) return berg < 0.33 ? 35 : berg < 0.66 ? 36 : 12;
    return los(
      neu ? (kalt ? KALT2 : t > 0.22 ? WARM2 : MILD2) : kalt ? KALTL : t > 0.22 ? WARM : MILD,
      misch(s + 2, c)
    );
  }
  /* Unter der Glut: welche Unterwelt. w wählt den Wald, q Seelensand oder Basalt */
  const unten = x => (frueher(x) ? [n1(g.s + 37, x / 40), 0] : [n1(g.s + 37, x / 56), n1(g.s + 70, x / 130)]),
    hoelle = x => {
      const [w, q] = unten(x);
      return q < -0.36 ? 21 : q > 0.36 ? 24 : w > 0.3 ? 22 : w < -0.3 ? 23 : HOELLE;
    };

  /* ---------- Bauwerke ---------- */
  const SW = 192,
    UW = 80,
    UH = 34,
    BREIT = {
      dorf: 58, pyramide: 31, ruine: 14, tempel: 22, wrack: 22, iglu: 12, dschungel: 26, huette: 11, posten: 13,
      anwesen: 46, monument: 44, portal: 12, brunnen: 9,
    };
  /* Was in welcher Landschaft stehen kann */
  const ORTE = {
    0: ['dorf', 'ruine'], 1: ['dorf', 'dorf', 'posten', 'ruine'], 2: ['ruine', 'dorf', 'portal'],
    3: ['anwesen', 'anwesen', 'portal'], 4: ['dorf', 'ruine'], 5: ['dschungel', 'dschungel', 'ruine'],
    6: ['huette', 'portal'], 7: ['dorf', 'dorf', 'posten'], 8: ['pyramide', 'pyramide', 'dorf', 'brunnen'],
    9: ['portal', 'ruine'], 10: ['dorf', 'posten'], 11: ['iglu', 'iglu', 'dorf'], 12: ['portal'], 14: ['portal'],
    15: ['wrack', 'tempel'], 16: ['dorf', 'ruine'], 17: ['dorf', 'ruine'], 18: ['wrack', 'tempel'],
    19: ['tempel', 'wrack'],
    30: ['dschungel'], 31: ['ruine', 'portal'], 32: ['iglu', 'dorf'], 33: ['iglu'], 34: ['dorf', 'dorf', 'posten'],
    36: ['posten', 'ruine'], 37: ['huette', 'huette', 'portal'], 38: ['monument', 'monument', 'wrack'],
    39: ['portal', 'ruine'], 40: ['ruine'],
  };
  const UNTERWASSER = { tempel: 9, wrack: 7, monument: 21 };
  /* In der dritten Fassung sucht sich ein Bauwerk im selben Abschnitt den ebensten Platz */
  function neuesBauwerk(j, z, x0) {
    const bi = biomBei(x0 + 10, hoehe(x0 + 10));
    if (!ORTE[bi]) return null;
    const art = los(ORTE[bi], misch(g.s + 43, j)), n = BREIT[art];
    let best = null, wert = 15;
    for (let i = 0; i < 6; i++) {
      const x = i ? j * SW + 8 + Math.floor(((SW - n - 20) * (i - 1)) / 4) : x0;
      if (zweite(x - 8) || zweite(x + n + 8) || biomBei(x + (n >> 1), hoehe(x + (n >> 1))) !== bi) continue;
      let a = 255, b = 0;
      for (let q = 0; q < n; q += 3) {
        const h = hoehe(x + q);
        if (h < a) a = h;
        if (h > b) b = h;
      }
      // an Land trocken, im Meer ganz unter Wasser
      if (BIOM[bi].see ? a < SEE + (UNTERWASSER[art] || 0) : b > SEE - 1) continue;
      if (b - a < wert) {
        wert = b - a;
        best = x;
      }
    }
    return best === null ? null : [art, best, n, bi];
  }
  /* Was in Abschnitt j an der Oberfläche steht: [Art, linke Spalte, Breite, Landschaft] oder null */
  function bauwerk(j) {
    const z = misch(g.s + 40, j);
    if (z > 0.8) return null;
    const x = j * SW + 30 + Math.floor(misch(g.s + 41, j) * 90);
    if (
      x > WEIT ||
      x < -WEIT ||
      Math.abs(x) < 140 ||
      (g.alt && x > g.alt.x - 90 && x < g.alt.x + g.alt.top.length + 40)
    )
      return null;
    if (!zweite(x - 4) && !zweite(x + 62)) return neuesBauwerk(j, z, x);
    const bi = biomBei(x + 10, hoehe(x + 10));
    if (frueher(x - 4) || frueher(x + 62)) {
      if (z > 0.62) return null;
      if (BIOM[bi].see) return [z < 0.35 ? 'wrack' : 'tempel', x, 22, bi];
      if (bi === 8 && z < 0.3) return ['pyramide', x, 31, bi];
      if ([12, 5, 6].includes(bi)) return z < 0.35 ? ['ruine', x, 14, bi] : null;
      return z < 0.42 ? ['dorf', x, 58, bi] : ['ruine', x, 14, bi];
    }
    if (!ORTE[bi]) return null;
    const art = los(ORTE[bi], misch(g.s + 43, j));
    return [art, x, BREIT[art], bi];
  }
  const DORF = {
    8: ['sandstein', 'sandstein_z', 'sandstein_p', 5], 9: ['terrakotta', 'backstein', 'ziegeldach', 5],
    11: ['fichte', '', 'schieferdach', 3], 10: ['fichte', '', 'holzdach', 3], 7: ['akazie', '', 'strohdach', 5],
    13: ['eiche', '', 'pilzr', 1],
  };
  function bauen(w, put) {
    const [art, x, n, bi] = w,
      s = g.s,
      Z = i => misch(s + 42, x, i),
      fuss = (X, y, m) => {
        for (let Y = y; Y <= hoehe(X) && Y < y + 14; Y++) put(X, Y, m);
      };
    if (art === 'dorf') {
      const D = DORF[bi],
        hz = D ? D[3] : los([1, 1, 2, 0], Z(0)),
        wand = D && B[ID[D[0]]] ? ID[D[0]] : BRETT[hz],
        eck = D && D[1] ? ID[D[1]] : SCHAEL[hz],
        dach = D ? ID[D[2]] : los([ID.ziegeldach, ID.strohdach, ID.holzdach], Z(1));
      for (let i = 0; i < 4; i++) {
        const br = 7 + ((Z(10 + i) * 3) | 0), X = x + i * 14, sp = [];
        for (let q = 0; q < br; q++) sp.push(hoehe(X + q));
        const y = Math.min(...sp) - 1; // Bodenhöhe des Hauses
        for (let q = 0; q < br; q++) {
          const rand = q === 0 || q === br - 1;
          fuss(X + q, y + 1, ID.bruch);
          for (let h = 0; h < 5; h++) put(X + q, y - h, h === 4 ? eck : rand ? (h < 2 ? ID.tuer : wand) : 0);
          for (let r = 0; r < 3; r++) if (q >= r && q < br - r) put(X + q, y - 5 - r, dach);
          for (let h = 8; h < 13; h++) put(X + q, y - h, 0);
        }
        put(X - 1, y - 5, dach);
        put(X + br, y - 5, dach);
        put(X + (br >> 1), y - 3, ID.laterne);
        const m = X + 2;
        put(m, y, [ID.werkbank, ID.ofen, ID.regal, ID.fass][i]);
        put(m + 1, y, i === 2 ? ID.truhe : i === 1 ? ID.amboss : ID.topf);
        put(X + br - 3, y, ID.bett);
        if (i === 3)
          for (let q = X + br + 1; q < X + br + 5; q++) {
            const h = hoehe(q);
            put(q, h - 1, ID.weizenReif);
            // Erde darunter, auch wo sonst eine Höhle offen läge
            for (let r = 0; r < 3; r++) put(q, h + r, 2);
          }
      }
    }
    if (art === 'pyramide') {
      const y = hoehe(x + 15) + 2;
      for (let r = 0; r < 15; r++)
        for (let q = r; q < 31 - r; q++) put(x + q, y - r, q === r || q === 30 - r ? ID.sandstein_z : ID.sandstein);
      for (let q = 11; q < 20; q++) for (let h = 1; h < 5; h++) put(x + q, y - h, 0);
      for (let h = 5; h < 11; h++) put(x + 15, y - h, h === 8 ? ID.sandstein_g : 0);
      for (let q = 20; q < 31; q++) for (let h = 1; h < 3; h++) put(x + q, y - h, 0);
      put(x + 13, y - 1, ID.truhe);
      put(x + 17, y - 1, ID.truhe);
      put(x + 15, y - 1, ID.goldb);
      put(x + 11, y - 2, ID.fackel);
      put(x + 11, y - 1, ID.sandstein_s);
      put(x + 19, y - 4, ID.kette);
      for (let q = 0; q < 31; q++) fuss(x + q, y + 1, ID.sandstein);
    }
    if (art === 'ruine') {
      const y = Math.min(hoehe(x), hoehe(x + 13));
      for (let q = 0; q < 14; q++) {
        fuss(x + q, y, ID.moosbruch);
        const h = q === 0 || q === 13 ? 4 + ((Z(q) * 2) | 0) : q % 4 === 0 ? 1 + ((Z(q) * 4) | 0) : 0;
        for (let k = 1; k <= h; k++)
          put(x + q, y - k, los([ID.steinz, ID.moosz, ID.rissz, ID.moosbruch], Z(q * 7 + k)));
        if (!h && Z(q + 60) < 0.3) put(x + q, y - 1, ID.farn);
      }
      put(x + 6, y - 1, ID.truhe);
      put(x + 9, y - 1, Z(99) < 0.5 ? ID.netz : ID.kerze);
    }
    if (art === 'tempel') {
      const y = hoehe(x + 11);
      for (let q = 0; q < 22; q++) {
        fuss(x + q, y, ID.prismarin_z);
        for (let k = 1; k < 8; k++) {
          const wand = q < 2 || q > 19 ? k < 7 : q % 5 === 1 ? 1 : k === 7;
          put(
            x + q,
            y - k,
            k === 7 && q > 1 && q < 20
              ? ID.prismarin
              : wand
                ? q % 5 === 1
                  ? ID.prismarin_s
                  : ID.prismarin_p
                : ID.wasser
          );
        }
      }
      for (const q of [0, 21])
        for (const k of [1, 2, 3]) (put(x + q + (q ? -1 : 1), y - k, ID.wasser), put(x + q, y - k, ID.wasser));
      put(x + 9, y - 6, ID.seelampe);
      put(x + 13, y - 6, ID.seelampe);
      put(x + 8, y - 1, ID.truhe);
      put(x + 13, y - 1, ID.truhe);
      put(x + 10, y - 1, ID.goldb);
    }
    if (art === 'wrack') {
      const y = hoehe(x + 11) + 1, hz = los([1, 3, 6], Z(0));
      for (let q = 0; q < 22; q++) {
        const t = q < 3 ? 3 - q : q > 18 ? q - 18 : 0;
        for (let k = t; k < 6; k++) {
          if (Z(q * 9 + k) < 0.12) continue;
          put(x + q, y - 5 + (t ? k - t : k), k === 5 || q < 3 || q > 18 ? STAMM[hz] : k === 0 ? BRETT[hz] : ID.wasser);
        }
      }
      for (let k = 0; k < 7; k++) if (Z(200 + k) > 0.2) put(x + 10, y - 6 - k, STAMM[hz]);
      put(x + 15, y - 1, ID.truhe);
      put(x + 6, y - 1, ID.truhe);
    }
    /* Zweite Lieferung. kasten: Wände w und Inhalt i, unten links bei X, Y */
    const kasten = (X, Y, b0, h, w0, i = 0) => {
      for (let q = 0; q < b0; q++)
        for (let k = 0; k < h; k++)
          put(
            X + q,
            Y - k,
            q === 0 || q === b0 - 1 || k === 0 || k === h - 1 ? (typeof w0 === 'function' ? w0(q, k) : w0) : i
          );
    };
    if (art === 'iglu') {
      const y = hoehe(x + 6);
      for (let q = 0; q < 11; q++) {
        const h = [1, 3, 4, 5, 5, 5, 5, 5, 4, 3, 1][q];
        fuss(x + q, y, ID.schnee);
        for (let k = 1; k <= h; k++) put(x + q, y - k, k === h || q < 1 || q > 9 ? ID.schnee : 0);
      }
      put(x + 1, y - 1, 0);
      put(x + 1, y - 2, 0);
      put(x, y - 1, 0);
      put(x, y - 2, 0);
      put(x + 3, y - 1, ID.bett);
      put(x + 8, y - 1, ID.ofen);
      put(x + 7, y - 1, ID.werkbank);
      put(x + 5, y - 1, ID.redfackel);
      for (let k = 0; k < 12; k++) put(x + 6, y + k, k ? ID.leiter : ID.falltuer);
      kasten(x + 1, y + 16, 10, 6, (q, k) => (Z(q * 7 + k) < 0.3 ? ID.rissz : ID.steinz));
      put(x + 6, y + 11, ID.leiter);
      for (let k = 12; k < 16; k++) put(x + 6, y + k, ID.leiter);
      put(x + 2, y + 15, ID.truhe);
      put(x + 3, y + 15, ID.kessel);
      put(x + 9, y + 15, ID.netz);
    }
    if (art === 'dschungel') {
      const y = hoehe(x + 13),
        M0 = (q, k) => (Z(q * 5 + k * 3) < 0.55 ? ID.moosbruch : ID.bruch);
      for (let q = 0; q < 26; q++) fuss(x + q, y, ID.moosbruch);
      kasten(x, y, 26, 8, M0);
      kasten(x + 4, y - 7, 18, 6, M0);
      kasten(x + 9, y - 12, 8, 4, M0);
      for (const k of [1, 2]) put(x, y - k, 0);
      for (let k = 1; k < 13; k++) put(x + 12, y - k, ID.leiter);
      /* Wer auf die Platte tritt, bekommt einen Pfeil ab */
      put(x + 16, y - 1, ID.platteS);
      for (let q = 17; q < 23; q++) put(x + q, y - 1, ID.leitung);
      put(x + 23, y - 1, SPEND[2]);
      put(x + 23, y - 2, ID.moosbruch);
      put(x + 22, y - 3, ID.truhe);
      put(x + 22, y - 2, ID.moosbruch);
      put(x + 7, y - 8, ID.truhe);
      put(x + 18, y - 8, ID.ranken);
      put(x + 3, y - 6, ID.ranken);
      put(x + 21, y - 9, ID.ranken);
    }
    if (art === 'huette') {
      const y = Math.min(hoehe(x + 1), hoehe(x + 9), SEE - 1);
      for (const q of [1, 9]) for (let k = 0; k < 20 && y - 2 + k <= hoehe(x + q); k++) put(x + q, y - 2 + k, STAMM[1]);
      for (let q = 0; q < 11; q++) put(x + q, y - 3, BRETT[3]);
      kasten(x + 1, y - 3, 9, 6, BRETT[3]);
      for (let q = 0; q < 11; q++) put(x + q, y - 9, ID.holzdach);
      put(x + 1, y - 4, ID.tuer);
      put(x + 1, y - 5, ID.tuer);
      put(x + 3, y - 4, ID.kessel);
      put(x + 5, y - 4, ID.werkbank);
      put(x + 7, y - 4, ID.topf);
      put(x + 8, y - 4, ID.truhe);
      put(x + 9, y - 6, 0);
      for (let k = -2; k < 3; k++) put(x, y - 1 + k, ID.leiter);
    }
    if (art === 'posten') {
      const y = hoehe(x + 6);
      for (let q = 0; q < 13; q++) fuss(x + q, y, ID.bruch);
      for (let s0 = 0; s0 < 4; s0++)
        kasten(x + 1, y - s0 * 5, 11, 6, (q, k) =>
          k === 0 || k === 5 ? BRETT[6] : q === 0 || q === 10 ? (k < 3 ? ID.moosbruch : STAMM[6]) : BRETT[6]
        );
      for (let k = 1; k < 20; k++) put(x + 3, y - k, ID.leiter);
      for (const k of [1, 2]) put(x + 1, y - k, 0);
      for (let q = 0; q < 13; q++) {
        put(x + q, y - 20, BRETT[6]);
        if (q % 3 === 0) put(x + q, y - 21, ZAUN[6]);
      }
      put(x + 3, y - 20, ID.leiter);
      for (let k = 22; k < 26; k++) {
        put(x + 1, y - k, STAMM[6]);
        put(x + 11, y - k, STAMM[6]);
      }
      for (let q = 0; q < 13; q++) put(x + q, y - 26, ID.schieferdach);
      put(x + 9, y - 21, ID.truhe);
      put(x + 8, y - 6, ID.fass);
      put(x + 9, y - 11, ID.kuerbis);
      put(x + 6, y - 3, ID.laterne);
      put(x + 6, y - 8, ID.laterne);
      put(x + 6, y - 13, ID.laterne);
    }
    if (art === 'anwesen') {
      const y = hoehe(x + 23);
      for (let q = 0; q < 46; q++) fuss(x + q, y, ID.bruch);
      for (let s0 = 0; s0 < 3; s0++) {
        kasten(x, y - s0 * 6, 46, 7, (q, k) =>
          k === 0 || k === 6 ? BRETT[6] : q % 45 === 0 ? (k > 2 && k < 5 ? ID.glas : STAMM[6]) : BRETT[6]
        );
        for (let r = 0; r < 4; r++) {
          const X = x + 1 + r * 11, Y = y - s0 * 6 - 1, z = Z(300 + s0 * 4 + r);
          if (r) for (let k = 2; k < 5; k++) put(X - 1, Y - k, BRETT[12]);
          for (let q = 0; q < 10; q++) put(X + q, Y, ID.teppich + [5, 12, 9, 3][Math.floor(z * 4)]);
          put(X + 4, Y - 4, ID.laterne);
          if (z < 0.2) {
            for (let q = 5; q < 9; q++) for (let k = 0; k < 3; k++) put(X + q, Y - k, ID.regal);
            put(X + 2, Y, ID.lesepult);
          } else if (z < 0.4) {
            put(X + 6, Y, ID.bett);
            put(X + 8, Y, ID.truhe);
          } else if (z < 0.55) {
            put(X + 5, Y, ID.amboss);
            put(X + 7, Y, ID.ruestung);
            put(X + 8, Y, ID.kartentisch);
          } else if (z < 0.7) {
            for (const q of [2, 4, 6, 8]) put(X + q, Y, ID.topf);
            put(X + 5, Y, ID.pilzRot);
          } else if (z < 0.8) {
            put(X + 6, Y, ID.truhe);
            put(X + 6, Y + 1, ID.tnt);
            put(X + 7, Y, ID.spawner);
          } else {
            put(X + 5, Y, ID.webstuhl);
            put(X + 7, Y, ID.fass);
          }
        }
        for (let k = 1; k < 7; k++) if (s0 < 2) put(x + 44 - s0 * 42, y - s0 * 6 - k, ID.leiter);
      }
      for (const k of [1, 2]) {
        put(x, y - k, ID.tuer);
        put(x + 45, y - k, ID.tuer);
      }
      for (let r = 0; r < 7; r++) for (let q = r * 3; q < 46 - r * 3; q++) put(x + q, y - 19 - r, ID.schieferdach);
    }
    if (art === 'monument') {
      const y = hoehe(x + 22) + 1;
      for (let r = 0; r < 4; r++)
        for (let q = r * 5; q < 44 - r * 5; q++)
          for (let k = 0; k < 6; k++) {
            const X = x + q, Y = y - r * 5 - k, rand = q < r * 5 + 2 || q > 41 - r * 5 || k === 0 || k === 5;
            put(
              X,
              Y,
              rand
                ? Z(q * 11 + k + r * 50) < 0.2
                  ? ID.prismarin_z
                  : q % 7 === 3
                    ? ID.prismarin_f
                    : ID.prismarin
                : ID.wasser
            );
          }
      for (let r = 0; r < 4; r++) {
        put(x + r * 5 + 3, y - r * 5 - 4, ID.seelampe);
        put(x + 40 - r * 5, y - r * 5 - 4, ID.seelampe);
        for (const k of [1, 2, 3]) {
          put(x + r * 5, y - r * 5 - k, ID.wasser);
          put(x + r * 5 + 1, y - r * 5 - k, ID.wasser);
        }
        if (r < 3)
          for (const q of [20, 21, 22]) (put(x + q, y - r * 5 - 5, ID.wasser), put(x + q, y - r * 5 - 6, ID.wasser));
      }
      for (let q = 0; q < 3; q++)
        for (let k = 0; k < 3; k++)
          put(x + 27 + q, y - 1 - k, q === 1 && k === 1 ? ID.goldb : q + k < 4 ? ID.prismarin_p : ID.goldb);
      for (let q = 0; q < 5; q++) for (let k = 0; k < 2; k++) put(x + 10 + q, y - 1 - k, ID.nassschwamm);
      put(x + 21, y - 16, ID.truhe);
      put(x + 35, y - 1, ID.truhe);
    }
    if (art === 'portal') {
      const y = hoehe(x + 5);
      for (let q = -1; q < 12; q++)
        for (let k = 0; k < 4; k++)
          if (Z(q * 5 + k + 70) > k * 0.22) put(x + q, y + k, Z(q * 3 + k + 90) < 0.25 ? ID.magma : ID.netherrack);
      for (let k = 1; k < 8; k++)
        for (let q = 2; q < 8; q++)
          if (q === 2 || q === 7 || k === 1 || k === 7) {
            if (Z(q * 9 + k) > 0.22) put(x + q, y - k, Z(q + k * 7 + 5) < 0.3 ? ID.weinobsidian : ID.obsidian);
          } else put(x + q, y - k, 0);
      put(x + 9, y - 1, ID.goldb);
      put(x + 10, y - 1, ID.truhe);
      put(x, y - 1, ID.lava);
    }
    if (art === 'brunnen') {
      const y = hoehe(x + 4);
      for (let q = 0; q < 9; q++) fuss(x + q, y, ID.sandstein);
      for (let q = 2; q < 7; q++)
        for (let k = 0; k < 3; k++) put(x + q, y + k, q === 2 || q === 6 || k === 2 ? ID.sandstein : ID.wasser);
      for (let k = 1; k < 5; k++) {
        put(x + 2, y - k, ID.sandstein_s);
        put(x + 6, y - k, ID.sandstein_s);
      }
      for (let q = 1; q < 8; q++) put(x + q, y - 5, ID.sandstein_p);
      put(x + 4, y - 6, ID.sandstein_g);
    }
    if (art === 'pyramide' && !frueher(x)) {
      const y = hoehe(x + 15) + 2;
      put(x + 14, y - 1, ID.platteS);
      for (const q of [13, 14, 15]) put(x + q, y, q === 14 ? ID.tnt : ID.terra + 6);
      put(x + 16, y, ID.tnt);
      put(x + 12, y, ID.tnt);
    }
  }
  /* Unter der Erde. was: [Art, x, y, Breite, Höhe], y ist der Boden */
  const UNTEN = {
    kerker: [9, 6], mine: [44, 4], geode: [7, 7], festung: [30, 8], kammer: [46, 16], stadt: [60, 14],
    bastion: [34, 18], fossil: [16, 8],
  };
  function wasUnten(i, j) {
    const s = g.s,
      z = misch(s + 50, i, j),
      x = i * UW + Math.floor(misch(s + 51, i, j) * 30),
      alt = frueher(x - 8) || frueher(x + 62),
      y =
        j === 3 && !alt
          ? 217 + Math.floor(misch(s + 52, i, j) * 16)
          : 96 + j * UH + Math.floor(misch(s + 52, i, j) * 14);
    if (y > 232 || Math.abs(x) > WEIT) return null;
    let art;
    if (alt) {
      if (z > 0.46) return null;
      art = y >= GLUT - 4 ? (y < GLUT + 6 ? null : 'festung') : z < 0.16 ? 'kerker' : z < 0.34 ? 'mine' : 'geode';
    } else if (y >= GLUT - 4) art = z > 0.62 ? null : z < 0.34 ? 'festung' : z < 0.52 ? 'bastion' : 'fossil';
    else
      art =
        z > 0.66
          ? null
          : z < 0.2
            ? 'kerker'
            : z < 0.36
              ? 'mine'
              : z < 0.46
                ? 'geode'
                : y > 150
                  ? 'stadt'
                  : z < 0.6
                    ? 'kammer'
                    : 'fossil';
    if (!art) return null;
    // in der dritten Fassung nicht mitten in geflutete Höhlen
    if (y < GLUT - 4 && !zweite(x))
      for (const q of [0, 0.5, 1])
        for (const k of [0, 1])
          if (n2(s + 134, (x + q * UNTEN[art][0]) / 110, (y - k * UNTEN[art][1]) / 48) > 0.33) return null;
    return [art, x, y, ...UNTEN[art]];
  }
  function untergrund(i, j, put) {
    const w = wasUnten(i, j);
    if (!w) return;
    const s = g.s,
      [art, x, y] = w,
      Z = (a, c = 0) => misch(s + 53, x + a, y + c),
      neu = !(frueher(x - 8) || frueher(x + 62)),
      kasten = (X, Y, b0, h, w0, i0 = 0) => {
        for (let q = 0; q < b0; q++)
          for (let k = 0; k < h; k++)
            put(
              X + q,
              Y - k,
              q === 0 || q === b0 - 1 || k === 0 || k === h - 1 ? (typeof w0 === 'function' ? w0(q, k) : w0) : i0
            );
      };
    if (art === 'festung') {
      for (let q = 0; q < 30; q++)
        for (let h = 0; h < 8; h++) {
          const rand = h === 0 || h === 7 || q % 10 === 0;
          put(
            x + q,
            y - h,
            rand ? (q % 10 === 0 && h > 0 && h < 4 ? 0 : Z(q, h) < 0.2 ? ID.rotnetherz : ID.netherz) : 0
          );
        }
      for (const q of [4, 15, 24]) put(x + q, y - 1, q === 15 ? ID.truhe : ID.seelenlaterne);
      put(x + 26, y - 1, ID.truhe);
      if (neu) {
        put(x + 5, y - 1, ID.spawner);
        for (let q = 12; q < 19; q++)
          if (q !== 15) {
            put(x + q, y, ID.seelensand);
            if (Z(q, 40) < 0.7) put(x + q, y - 1, ID.netherwarze);
          }
      }
      return;
    }
    if (art === 'kerker') {
      for (let q = 0; q < 9; q++)
        for (let h = 0; h < 6; h++)
          put(x + q, y - h, q === 0 || q === 8 || h === 0 || h === 5 ? (Z(q, h) < 0.4 ? ID.moosbruch : ID.bruch) : 0);
      put(x + 2, y - 1, ID.truhe);
      put(x + 6, y - 1, Z(1) < 0.5 ? ID.truhe : ID.netz);
      put(x + 7, y - 4, ID.netz);
      if (neu) put(x + 4, y - 1, ID.spawner);
      return;
    }
    if (art === 'mine') {
      const n = 44;
      for (let q = 0; q < n; q++) {
        const st = q % 7 === 3;
        for (let h = 1; h < 4; h++)
          put(x + q, y - h, st && h < 3 ? ZAUN[1] : st ? BRETT[1] : Z(q, h) < 0.06 ? ID.netz : 0);
        put(x + q, y, BRETT[1], 1);
        if (q % 14 === 6) put(x + q, y - 2, ID.laterne);
      }
      put(x + ((Z(7) * n) | 0), y - 1, ID.truhe);
      if (Z(8) < 0.5) put(x + ((Z(9) * n) | 0), y - 1, ID.tnt);
      if (neu && Z(12) < 0.7) {
        const q = x + 4 + ((Z(13) * 34) | 0);
        put(q, y - 1, ID.spawner);
        for (const X of [-2, -1, 1, 2]) put(q + X, y - 2, ID.netz);
      }
      return;
    }
    if (art === 'geode') {
      for (let q = -6; q <= 6; q++)
        for (let h = -6; h <= 6; h++) {
          const d = q * q + h * h;
          if (d < 40)
            put(
              x + q,
              y + h,
              d > 28
                ? ID.basalt_p
                : d > 20
                  ? ID.kalkstein
                  : d > 13
                    ? ID.amethystb
                    : d > 8 && h > 0 && Z(q, h) < 0.7
                      ? ID.knospe
                      : 0
            );
        }
      return;
    }
    if (art === 'fossil') {
      const D = ID.knochen;
      for (let q = 0; q < 16; q++) {
        put(x + q, y - 5, D);
        if (q % 3 === 1) for (let k = 0; k < 4; k++) put(x + q + (k ? 0 : 1), y - 1 - k, D);
      }
      put(x + 16, y - 5, D);
      put(x + 16, y - 6, D);
      put(x + 17, y - 5, D);
      put(x + 17, y - 6, ID.kohleb);
      return;
    }
    if (art === 'bastion') {
      const W0 = (q, k) => (Z(q, k) < 0.12 ? ID.goldschwarz : Z(q, k) < 0.5 ? ID.schwarzstein_z : ID.schwarzstein_p);
      kasten(x, y, 34, 9, W0);
      kasten(x + 4, y - 8, 26, 9, W0);
      for (const X of [x, x + 33]) for (const k of [1, 2, 3]) put(X, y - k, 0);
      for (let k = 1; k < 16; k++) put(x + 17, y - k, ID.leiter);
      for (let q = 22; q < 30; q++) (put(x + q, y, ID.lava), put(x + q, y + 1, ID.schwarzstein));
      for (const [q, k] of [[7, 1], [8, 1], [7, 2], [24, 9], [25, 9]]) put(x + q, y - k, ID.goldb);
      put(x + 10, y - 1, ID.truhe);
      put(x + 27, y - 9, ID.truhe);
      put(x + 13, y - 9, ID.spawner);
      put(x + 14, y - 3, ID.kette);
      put(x + 20, y - 6, ID.seelenlaterne);
      put(x + 6, y - 6, ID.seelenlaterne);
      return;
    }
    /* Prüfkammern: Tuff, Kupferlampen und ein Käfig, aus dem Brisen kommen */
    if (art === 'kammer') {
      const W0 = (q, k) => (Z(q, k) < 0.2 ? ID.tuff_z : Z(q, k) < 0.3 ? ID.kupferf : ID.tuff_p);
      for (let r = 0; r < 3; r++) {
        const X = x + r * 15;
        kasten(X, y - (r === 1 ? 4 : 0), 16, r === 1 ? 12 : 9, W0);
        put(X + 7, y - (r === 1 ? 14 : 7), ID.birne1);
      }
      for (const r of [1, 2]) for (let k = 5; k < 8; k++) put(x + r * 15, y - k, 0);
      for (let k = 1; k < 5; k++) {
        put(x + 14, y - k, ID.leiter);
        put(x + 31, y - k, ID.leiter);
      }
      put(x + 7, y - 1, ID.spawner);
      put(x + 22, y - 5, ID.spawner);
      put(x + 38, y - 1, ID.spawner);
      put(x + 2, y - 1, ID.truhe);
      put(x + 27, y - 5, ID.truhe);
      put(x + 43, y - 1, ID.truhe);
      put(x + 5, y - 1, ID.kupfergitter);
      put(x + 40, y - 1, ID.kupfergitter);
      put(x + 20, y - 5, ID.platteS);
      put(x + 19, y - 5, SPEND[0]);
      return;
    }
    /* Antike Stadt: das große Tor, Sculk und Seelenlicht. Hier hilft leise sein. */
    if (art === 'stadt') {
      for (let q = 0; q < 60; q++) {
        for (let k = 1; k < 14; k++) if ((q > 2 && q < 57) || k < 9) put(x + q, y - k, 0);
        put(x + q, y, Z(q, 3) < 0.35 ? ID.sculk : Z(q, 4) < 0.5 ? ID.schieferf : ID.schieferz);
      }
      for (let k = 1; k < 11; k++) {
        put(x + 24, y - k, ID.tiefverst);
        put(x + 36, y - k, ID.tiefverst);
      }
      for (let q = 24; q < 37; q++) put(x + q, y - 11, ID.tiefverst);
      for (const X of [6, 44]) {
        kasten(x + X, y, 11, 6, (q, k) => (Z(q + X, k) < 0.3 ? ID.schieferr : ID.schieferz));
        for (const k of [1, 2]) {
          put(x + X, y - k, 0);
          put(x + X + 10, y - k, 0);
        }
        put(x + X + 5, y - 1, ID.truhe);
        put(x + X + 3, y - 1, ID.seelenlaterne);
        put(x + X + 7, y - 1, ID.teppich + 12);
      }
      for (const q of [2, 20, 40, 57]) put(x + q, y - 1, ID.seelenfeuer);
      for (const q of [19, 28, 33, 41]) put(x + q, y - 1, ID.sculksensor);
      put(x + 30, y, ID.katalysator);
      put(x + 31, y - 1, ID.kreischer);
      put(x + 26, y - 1, ID.truhe);
    }
  }
  /* Festung mit dem Endportal: eine alle 1600 Blöcke. Liefert [x, y] oder null, wo noch die alte Landschaft liegt. */
  const FEST = 1600;
  function feste(k) {
    const x = k * FEST + 500 + Math.floor(misch(g.s + 90, k) * 600);
    return Math.abs(x) > WEIT || frueher(x - 10) || frueher(x + 80)
      ? null
      : [x, 112 + Math.floor(misch(g.s + 91, k) * 40)];
  }
  const naechsteFeste = x => {
    let b = null;
    const k = Math.floor(x / FEST);
    for (let i = k - 9; i <= k + 9; i++) {
      const f = feste(i);
      if (f && (!b || Math.abs(f[0] + 58 - x) < Math.abs(b[0] + 58 - x))) b = f;
    }
    return b;
  };
  function festeBauen([x, y], put) {
    const Z = (a, c = 0) => misch(g.s + 92, x + a, y + c),
      W0 = (q, k) => {
        const z = Z(q, k);
        return z < 0.2 ? ID.moosz : z < 0.38 ? ID.rissz : z < 0.44 ? ID.bruch : ID.steinz;
      },
      kasten = (X, b0, h, Y = y) => {
        for (let q = 0; q < b0; q++)
          for (let k = 0; k < h; k++)
            put(X + q, Y - k, q === 0 || q === b0 - 1 || k === 0 || k === h - 1 ? W0(X - x + q, k) : 0);
      },
      tuer = (X, m) => {
        for (const k of [1, 2]) put(X, y - k, m);
      };
    kasten(x, 14, 7);
    kasten(x + 13, 20, 10);
    kasten(x + 32, 14, 7);
    kasten(x + 45, 26, 13);
    for (const X of [13, 32, 45]) tuer(x + X, X === 45 ? ID.eisentuer1 : ID.tuer);
    tuer(x, 0);
    tuer(x + 70, 0);
    put(x + 4, y - 1, ID.truhe);
    put(x + 7, y - 4, ID.fackel, 1);
    put(x + 10, y - 1, ID.steins);
    put(x + 7, y - 1, ID.spawner);
    for (let q = 15; q < 31; q++)
      if (q % 4 !== 2)
        for (let k = 1; k < 8; k++)
          if (k !== 4) put(x + q, y - k, ID.regal);
          else put(x + q, y - 4, BRETT[1]);
    for (const q of [18, 22, 26, 30]) for (let k = 1; k < 9; k++) put(x + q, y - k, q === 22 ? ID.leiter : 0);
    put(x + 26, y - 1, ID.lesepult);
    put(x + 18, y - 1, ID.truhe);
    put(x + 30, y - 6, ID.laterne);
    for (const k of [3, 4, 5]) put(x + 36, y - k, ID.gitter);
    put(x + 40, y - 5, ID.kette);
    put(x + 43, y - 1, ID.truhe);
    /* Der Portalraum: Stufen, Lava darunter, fünf Rahmen. Manche haben ihr Auge schon. */
    for (let q = 51; q < 65; q++)
      for (let k = 1; k < 4; k++)
        if (q >= 50 + k && q <= 65 - k) put(x + q, y - k, q > 54 && q < 62 && k < 3 ? ID.lava : W0(q, k));
    for (let q = 56; q < 61; q++) put(x + q, y - 3, Z(q, 77) < 0.22 ? ID.rahmen1 : ID.rahmen);
    put(x + 47, y - 1, ID.spawner);
    put(x + 67, y - 1, ID.seelenlaterne);
    put(x + 48, y - 9, ID.kette);
    put(x + 63, y - 10, ID.laterne);
  }
  const portalVoll = (x, y) => {
    let l = x;
    while (B[at(l - 1, y)] && B[at(l - 1, y)].t[0] === 'rahmen') l--;
    for (let q = 0; q < 5; q++) if (at(l + q, y) !== ID.rahmen1) return null;
    return l;
  };

  /* ---------- Das Ende: eine Insel im Nichts, darauf Obsidiantürme und das Ausgangsportal, weit draußen kleinere
     Inseln mit Städten ---------- */
  const TURM = [-84, -66, -48, -30, 30, 48, 66, 84],
    turm = i => {
      const x = ENDX + TURM[i];
      return { x, h: 14 + Math.floor(misch(g.s + 93, i) * 18), kaefig: misch(g.s + 94, i) < 0.3 };
    };
  const endBoden = x => EY - Math.round(n1(g.s + 95, x / 24) * 2.4 * (Math.abs(x - ENDX) < 9 ? 0 : 1)),
    STADT = 230;
  /* Eine Insel weiter draußen: [oben, unten] oder null */
  function insel(x) {
    const n = n1(g.s + 96, x / 64) + n1(g.s + 97, x / 21) * 0.18;
    if (n < -0.05) return null;
    const o = EY + Math.round(n1(g.s + 98, x / 90) * 16 + n1(g.s + 95, x / 18) * 1.5);
    return [o, o + 3 + Math.round((n + 0.05) * 34)];
  }
  function endstadt(j) {
    const x = ENDX + j * STADT + 60 + Math.floor(misch(g.s + 99, j) * 90);
    if (Math.abs(x - ENDX) < 330 || misch(g.s + 100, j) > 0.6) return null;
    const i = insel(x + 7);
    return i && insel(x) && insel(x + 14) ? [x, i[0]] : null;
  }
  function erzeugeEnde(cx, m, top, bi, put) {
    const s = g.s, x0 = cx * CW;
    for (let i = 0; i < CW; i++) {
      const x = x0 + i, d = Math.abs(x - ENDX);
      let o = WY - 1, u = 0;
      bi[i] = d < 260 ? ENDE : ENDHOCH;
      if (d < 106) {
        o = endBoden(x);
        u = o + 6 + Math.round((1 - (d * d) / 11236) * 40 + n1(s + 96, x / 9) * 4);
      } else if (d >= 260) {
        const q = insel(x);
        if (q) [o, u] = q;
      }
      top[i] = o;
      for (let y = o; y < u; y++) if (!(y > o + 4 && n2(s + 97, x / 11, y / 7) > 0.6)) m[y * CW + i] = ID.endstein;
    }
    /* Türme: oben Urgestein, dort sitzt der Kristall. Um manche ist ein Käfig. */
    for (let i = 0; i < TURM.length; i++) {
      const t = turm(i);
      if (t.x + 4 < x0 || t.x - 4 >= x0 + CW) continue;
      const y = endBoden(t.x);
      for (let q = -2; q <= 2; q++) for (let k = -8; k <= t.h; k++) put(t.x + q, y - k, ID.obsidian);
      put(t.x, y - t.h, ID.fels);
      if (t.kaefig)
        for (let k = 1; k < 4; k++)
          for (let q = -2; q <= 2; q++) if (Math.abs(q) === 2 || k === 3) put(t.x + q, y - t.h - k, ID.gitter);
    }
    if (ENDX + 5 >= x0 && ENDX - 5 < x0 + CW) {
      for (let q = -3; q <= 3; q++) {
        put(ENDX + q, EY, ID.fels);
        if (Math.abs(q) === 3) put(ENDX + q, EY - 1, ID.fels);
      }
      for (let k = 1; k < 5; k++) put(ENDX, EY - k, ID.fels);
      put(ENDX - 1, EY - 3, ID.seelenlaterne);
      put(ENDX + 1, EY - 3, ID.seelenlaterne);
    }
    // hier kommt man an
    if (ENDX - 95 >= x0 && ENDX - 103 < x0 + CW)
      for (let q = -2; q <= 2; q++) {
        const y = endBoden(ENDX - 98);
        for (let k = 1; k < 5; k++) put(ENDX - 98 + q, y - k, 0);
        put(ENDX - 98 + q, y, ID.obsidian);
      }
    /* Choruspflanzen */
    for (let a = Math.floor((x0 - 4) / 9); a <= Math.floor((x0 + CW + 4) / 9); a++) {
      const x = a * 9 + Math.floor(misch(s + 101, a) * 6),
        q = Math.abs(x - ENDX) > 280 && insel(x),
        z = misch(s + 102, a);
      if (!q || z > 0.55) continue;
      const n = 3 + Math.floor(z * 12);
      for (let k = 1; k <= n; k++) put(x, q[0] - k, ID.chorus, 1);
      put(x, q[0] - n - 1, ID.chorusbluete, 1);
      for (const [d, k] of [[-1, 2], [1, 3]])
        if (n > k + 1) {
          put(x + d, q[0] - k, ID.chorus, 1);
          put(x + d, q[0] - k - 1, ID.chorusbluete, 1);
        }
    }
    for (let j = Math.floor((x0 - ENDX - 160) / STADT); j <= Math.floor((x0 - ENDX + CW) / STADT); j++) {
      const c = endstadt(j);
      if (!c || c[0] > x0 + CW + 4 || c[0] + 24 < x0) continue;
      const [x, y] = c,
        Z = (a, b) => misch(s + 103, x + a, b);
      for (let r = 0; r < 4; r++) {
        const b0 = r % 2 ? 11 : 15, X = x + ((15 - b0) >> 1), Y = y - r * 7;
        for (let q = 0; q < b0; q++)
          for (let k = 0; k < 8; k++) {
            const w = q === 0 || q === b0 - 1, l = k === 0 || k === 7;
            put(
              X + q,
              Y - k,
              w && l ? ID.purpurs : w ? (k === 3 || k === 4 ? ID.buntglas + 14 : ID.endz) : l ? ID.purpur : 0
            );
          }
        put(X + 4, Y - 1, r === 3 ? ID.truhe : ID.endstab);
        put(X + b0 - 4, Y - 1, r === 1 || r === 3 ? ID.truhe : 0);
        for (let k = 0; k < 8; k++) if (r < 3) put(x + 7, Y - 1 - k, ID.leiter);
      }
      for (let q = 0; q < 15; q++)
        for (let k = 0; k < 14 && (!insel(x + q) || y + k < insel(x + q)[0]); k++) put(x + q, y + k, ID.endstein);
      for (const k of [1, 2]) {
        put(x, y - k, ID.tuer);
        put(x + 14, y - k, ID.tuer);
      }
      for (let q = 0; q < 9; q++) put(x + 3 + q, y - 28 - 1, q % 2 ? 0 : ID.endstab);
      put(x + 7, y - 29, ID.drachenkopf);
    }
  }

  /* ---------- Bäume ---------- */
  function baum(hz, x, y, z, put) {
    const st = STAMM[hz],
      lb = LAUB[hz],
      w = HOLZ[hz][6],
      n =
        { rund: 4, hoch: 6, kegel: 6, riese: 9, schirm: 5, breit: 5, wurzel: 5, palme: 6, pilz: 6 }[w] +
        Math.floor(z * 3),
      l = (X, Y) => put(x + X, Y, lb, 1),
      reihe = (Y, r, ab = 0) => {
        for (let X = -r; X <= r; X++) if (!(ab && Math.abs(X) === r && misch(g.s + 61, x + X, Y) < ab)) l(X, Y);
      },
      o = y - n;
    if (w === 'kegel') {
      l(0, o - 1);
      for (let k = 0; k < n - 1; k++) reihe(o + k, k % 3 === 0 ? 1 : k % 3 === 1 ? 2 : k > 4 ? 3 : 1);
    } else if (w === 'schirm') {
      reihe(o - 1, 2);
      reihe(o, 4, 0.3);
      put(x + 1, o + 1, st, 1);
      put(x + 2, o, st, 1);
    } else if (w === 'palme') {
      for (const [X, Y] of [
        [0, -1], [1, -1], [-1, -1], [2, -1], [-2, -1], [3, 0], [-3, 0], [4, 1], [-4, 1], [1, 0], [-1, 0],
      ])
        l(X, o + Y);
    } else if (w === 'pilz') {
      reihe(o - 1, 2);
      reihe(o, 3);
      l(-3, o + 1);
      l(3, o + 1);
      l(-3, o + 2);
      put(x + 1, o + 1, ID.leuchtpilz, 1);
    } else {
      const R = { riese: 4, breit: 4, wurzel: 3 }[w] || 2;
      reihe(o - 2, R - 1);
      reihe(o - 1, R, 0.4);
      reihe(o, R, 0.2);
      reihe(o + 1, R, 0.5);
      if (R > 3) reihe(o + 2, R - 1, 0.6);
    }
    for (let k = 1; k <= n; k++) put(x, y - k, st);
    if (w === 'wurzel')
      for (const X of [-2, 2]) {
        put(x + X, y - 1, st, 1);
        put(x + X / 2, y - 2, st, 1);
      }
  }
  function riesenpilz(x, y, z, put) {
    const n = 4 + Math.floor(z * 3), h = z < 0.5 ? ID.pilzr : ID.pilzb;
    for (let k = 1; k <= n; k++) put(x, y - k, ID.pilzs);
    for (let X = -3; X <= 3; X++) {
      put(x + X, y - n - 1, h, 1);
      if (Math.abs(X) < 2) put(x + X, y - n - 2, h, 1);
    }
    put(x - 3, y - n, h, 1);
    put(x + 3, y - n, h, 1);
  }

  /* Eisturm */
  function zapfen(x, y, z, put) {
    const n = z < 0.12 ? 18 : 4 + Math.floor(z * 9), b0 = n > 12 ? 2 : 1;
    for (let k = -2; k < n; k++)
      for (let q = -b0; q <= b0; q++)
        if (Math.abs(q) <= b0 * (1 - k / n) + 0.3) put(x + q, y - k, k % 5 === 4 ? ID.blaueis : ID.packeis);
  }

  /* ---------- Ein Stück Landschaft, 32 Spalten breit ---------- */
  const GESTEIN = [ID.granit, ID.diorit, ID.andesit, ID.tuff, ID.marmor, ID.kalkstein, ID.kies, ID.erde],
    BAND = [
      ID.terrakotta, ID.terra + 6, ID.terrakotta, ID.terra + 7, ID.terra + 4, ID.terra, ID.terrakotta, ID.terra + 5,
      ID.terra + 1,
    ];
  /* Adern: Block in Stein, in Schiefer, Gewicht, von, bis */
  const ADER = [
    [ID.kohleerz, ID.kohleerzT, 9, 62, 150], [ID.eisenerz, ID.eisenerzT, 7, 68, 170],
    [ID.kupfererz, ID.kupfererzT, 5, 64, 125], [ID.golderz, ID.golderzT, 2.4, 108, 194],
    [ID.redstoneerz, ID.redstoneerzT, 3, 125, 194], [ID.lapiserz, ID.lapiserzT, 2, 90, 165],
    [ID.smaragderz, ID.smaragderzT, 0.7, 30, 190], [ID.diamanterz, ID.diamanterzT, 1.6, 142, 195],
    [0, ID.kristall, 3.4, TIEF, 194], [ID.ton, ID.ton, 1.2, 62, 96],
  ];
  /* Dritte Fassung: dazu die Tiefe, in der es am häufigsten ist: von, am meisten, bis */
  const ADER3 = [
    [ID.kohleerz, ID.kohleerzT, 14, 12, 66, 140], [ID.eisenerz, ID.eisenerzT, 11, 62, 112, 190],
    [ID.eisenerz, ID.eisenerzT, 9, 8, 28, 62], [ID.kupfererz, ID.kupfererzT, 9, 62, 88, 128],
    [ID.golderz, ID.golderzT, 5, 108, 164, 194], [ID.redstoneerz, ID.redstoneerzT, 6, 125, 193, 196],
    [ID.lapiserz, ID.lapiserzT, 4, 90, 136, 192], [ID.smaragderz, ID.smaragderzT, 1.6, 8, 24, 120],
    [ID.diamanterz, ID.diamanterzT, 3.6, 140, 194, 196], [0, ID.kristall, 6, TIEF, 150, 195],
    [ID.ton, ID.ton, 2.4, 60, 74, 96],
  ];
  /* Höhleneingänge der dritten Fassung: etwa alle 150 bis 200 Blöcke ein Gang, der schräg hinunterführt: [x, Höhe, Richtung] */
  const EIN = 125,
    EINTIEF = 52;
  function eingang(j) {
    const s = g.s, x = j * EIN + 10 + Math.floor(misch(s + 130, j) * 105), h = hoehe(x), r = misch(s + 131, j) < 0.5 ? -1 : 1;
    if (misch(s + 132, j) > 0.88 || Math.abs(x) < 70 || Math.abs(x) > WEIT || h > SEE - 4) return null;
    if (zweite(x - 60) || zweite(x + 60)) return null;
    for (let i = Math.floor(x / SW) - 1; i <= Math.floor(x / SW) + 1; i++) {
      const w = bauwerk(i);
      if (w && x + 12 > w[1] && x - 12 < w[1] + w[2]) return null;
    }
    return [x, h, r];
  }
  const amEingang = x => {
    const j = Math.floor(x / EIN);
    for (let i = j - 1; i <= j + 1; i++) {
      const e = eingang(i);
      if (e && Math.abs(x - e[0]) < 9) return true;
    }
    return false;
  };
  /* Hohlraum an einer Stelle der dritten Fassung: -1 Fels, 0 Luft, sonst Wasser oder Lava. Geflutete Gegenden haben
     ringsum einen Rand aus Fels, der dicker ist als ein Block, darum hängt nirgends Wasser in der Luft */
  const NASS = 108,
    LAVA = 187;
  // die großen Hallen ändern sich langsam: Es reicht jeder vierte Block, dazwischen eine gerade Linie
  let hx = NaN,
    hj = 0,
    ha = 0,
    hb_ = 0;
  function hohl(x, y) {
    const s = g.s, j = Math.floor(y / 4);
    if (x !== hx || j !== hj) {
      ha = x === hx && j === hj + 1 ? hb_ : n2(s + 11, x / 54, j / 6);
      hb_ = n2(s + 11, x / 54, (j + 1) / 6);
      hx = x;
      hj = j;
    }
    let auf = ha + (hb_ - ha) * (y / 4 - j) > 0.7 - y * 0.0013;
    if (!auf) {
      const a = n2(s + 10, x / 34, y / 15); // lange Gänge
      auf = a * a < 0.0026 + y * 0.00003 && n2(s + 12, x / 90, y / 60) > -0.25;
      if (a > 0.45 || a < -0.45) return -1; // spart Zeit: weitab von langen Gängen auch keine dünnen
    }
    if (!auf) {
      const a = n2(s + 133, x / 15, y / 11); // dünne, verwinkelte
      auf = a * a < 0.0035 && n2(s + 12, x / 90, y / 60) < 0.05;
    }
    if (!auf) return -1;
    if (y <= NASS) return 0;
    const w = n2(s + 134, x / 110, y / 48);
    if (w > 0.36) return y > 180 || w < 0.48 ? -1 : ID.wasser;
    return y >= LAVA ? ID.lava : 0;
  }
  const offen = x => n1(g.s + 14, x / 23) > 0.58; // hier dürfen Höhlen bis an die Oberfläche
  function erzeuge(cx) {
    const s = g.s, x0 = cx * CW, m = new Uint16Array(CW * WY), top = new Int16Array(CW), bi = new Uint8Array(CW);
    const put = (x, y, n, frei) => {
        x -= x0;
        if (x < 0 || x >= CW || y < 1 || y >= WY - 2) return;
        const k = y * CW + x;
        if (!frei || !m[k] || (B[m[k]].soft && !B[m[k]].fl)) m[k] = n;
      },
      hol = (x, y) => m[y * CW + x - x0];
    hx = NaN; // andere Welt, andere Hallen
    if (x0 > ENDM) erzeugeEnde(cx, m, top, bi, put);
    else {
      for (let i = 0; i < CW; i++) {
        const x = x0 + i,
          h = (top[i] = hoehe(x)),
          q = (bi[i] = biomBei(x, h)),
          Q = BIOM[q],
          alt = altHier(x),
          dick = 4 + Math.floor(misch(s + 7, x >> 2) * 2),
          tg = TIEF + Math.floor(n1(s + 8, x / 15) * 4),
          gl = GLUT + Math.floor(n1(s + 16, x / 12) * 3),
          spalt = !zweite(x) ? false : offen(x) && h < SEE - 1 && !alt && Math.abs(x) > 24,
          O = Q.berg ? (h < 34 ? ID.schnee : h < 38 ? ID.kies : Q.o) : Q.o,
          neu = !frueher(x),
          hb = neu ? hoelle(x) : HOELLE,
          jung = !zweite(x);
        let decke = 0, // bis hierhin bleibt es dicht, sonst liefe Wasser hinein
          seite = 0; // so tief ist es nebenan: Bis dahin gibt es in rauem Gelände Überhänge und Bögen
        if (jung) {
          const l = hoehe(x - 1), r = hoehe(x + 1);
          decke = h + 6;
          for (const n of [l, h, r]) if (n > SEE - 2) decke = Math.max(decke, n + 8);
          if (form(x) & 512 || Math.abs(hoehe(x - 6) - hoehe(x + 6)) > 4)
            for (let q = 1; q < 11; q++) seite = Math.max(seite, hoehe(x - q), hoehe(x + q));
          seite = Math.min(seite, SEE) - 2;
        }
        if (h > SEE) for (let y = SEE; y < h; y++) m[y * CW + i] = y === SEE && Q.kalt ? ID.eis : ID.wasser;
        for (let y = h; y < WY; y++) {
          const d = y - h, k = y * CW + i;
          if (y >= WY - 2) {
            m[k] = 12;
            continue;
          }
          /* Höhlen: schmale Gänge, große Hallen, in der Unterwelt weite Räume */
          if (jung && y < gl - 3) {
            if (d > 2 && y < seite && n2(s + 135, x / 11, y / 6) > 0.02) continue;
            if (y > decke) {
              const n = hohl(x, y);
              if (n >= 0) {
                m[k] = n;
                continue;
              }
            }
          } else if (d > (h >= SEE - 1 ? 9 : spalt ? -1 : 6) && y < WY - 3) {
            if (y > gl + 3) {
              if (n2(s + 13, x / 34, y / 15) > -0.12 + (y > 248 ? 0.4 : 0)) {
                m[k] = y >= 238 ? ID.lava : 0;
                continue;
              }
            } else if (y < gl - 3) {
              const a = n2(s + 10, x / 19, y / 11);
              if (
                (a * a < 0.0045 + y * 0.00005 && n2(s + 12, x / 60, y / 50) > -0.3) ||
                n2(s + 11, x / 47, y / 21) > 0.62 - y * 0.0009
              ) {
                m[k] = 0;
                continue;
              }
            }
          }
          let n;
          if (d === 0) n = jung && h > SEE && !Q.see ? (Q.kalt ? ID.kies : ID.sand) : O;
          else if (d < dick) n = Q.u;
          else if (Q.tiefU && d < dick + 8) n = ID[Q.tiefU];
          else if (Q.bunt && d < 34) n = BAND[Math.floor(y / 2) % BAND.length];
          else if (y >= gl) n = y < gl + 3 ? ID.schwarzstein : ID.netherrack;
          else n = y < tg ? 3 : 4;
          if (n === 3 || n === 4) {
            const v = n2(s + 20, x / 13, y / 8);
            if (v > 0.56 || v < -0.62)
              n = y > TIEF + 20 && v > 0 ? ID.basalt : los(GESTEIN, misch(s + 21, x >> 5, y >> 4));
          } else if (n === ID.netherrack) {
            const v = n2(s + 22, x / 11, y / 7);
            if (y > 239 && v > 0.3) n = ID.obsidian;
            else if (v > 0.6)
              n = los([ID.basalt, ID.seelensand, ID.magma, ID.schwarzstein], misch(s + 23, x >> 4, y >> 4));
            else if (v < -0.72) n = ID.endstein;
            if (neu && n === ID.netherrack && (hb === 21 || hb === 24)) {
              const a = n2(s + 71, x / 9, y / 5);
              if (hb === 21 && a > -0.35) n = a > 0.25 ? ID.seelenerde : ID.seelensand;
              if (hb === 24 && a > -0.45) n = a > 0.5 ? ID.magma : a > 0.1 ? ID.schwarzstein : ID.basalt;
            }
          }
          m[k] = n;
        }
      }
      for (let j = Math.floor((x0 - 60) / EIN) - 1; j <= Math.floor((x0 + CW + 60) / EIN); j++) {
        const e = eingang(j);
        if (!e) continue;
        for (let q = -2; q <= EINTIEF; q++) {
          const x = e[0] + q * e[2];
          if (x < x0 || x >= x0 + CW) continue;
          const h = top[x - x0],
            l = Math.max(h, hoehe(x - 1), hoehe(x + 1)),
            y0 = e[1] + 1 + q * 0.72 + n1(s + 136, x / 9) * 1.6,
            r = 2.6 + n1(s + 137, x / 7) * 0.8;
          for (let y = Math.max(h, Math.ceil(q < 6 ? h : y0 - r)); y <= y0 + r && y < NASS; y++)
            if (l <= SEE - 2 || y > l + 8) m[y * CW + x - x0] = 0;
        }
      }
      /* Adern auf einem Raster von 8 mal 8, auch die der Nachbarn ragen herein */
      for (let a = (x0 >> 3) - 1; a <= (x0 + CW) >> 3; a++)
        for (let c = zweite(a * 8) ? 7 : 1; c < 31; c++) {
          const z = misch(s + 30, a, c), jung = !zweite(a * 8);
          let x = a * 8 + Math.floor(misch(s + 31, a, c) * 8),
            y = c * 8 + Math.floor(misch(s + 32, a, c) * 8),
            A = null,
            B2;
          if (y >= GLUT) {
            if (z > 0.2) continue;
            A = z < 0.1 ? ID.quarzerz : z < 0.15 ? ID.nethergold : z < 0.185 ? ID.leuchtstein : ID.schrott;
            B2 = [ID.netherrack, ID.basalt, ID.schwarzstein];
          } else {
            if (z > 0.42) continue;
            let G = 0;
            // Gewicht in dieser Tiefe. In der dritten Fassung nimmt es zur Mitte hin zu
            const wert = jung
              ? e => (y <= e[3] || y >= e[5] ? 0 : (e[2] * (y < e[4] ? y - e[3] : e[5] - y)) / (y < e[4] ? e[4] - e[3] : e[5] - e[4]))
              : e => (y >= e[3] && y <= e[4] ? e[2] : 0);
            const L = jung ? ADER3 : ADER;
            for (const e of L) G += wert(e);
            let r = misch(s + 33, a, c) * G;
            for (const e of L) {
              const w = wert(e);
              if (w && (r -= w) < 0) {
                A = e;
                break;
              }
            }
            if (!A) continue;
          }
          const n =
            A === ID.schrott
              ? 1
              : (Array.isArray(A) && A[1] === ID.diamanterzT) || (Array.isArray(A) && A[1] === ID.smaragderzT)
                ? 2
                : 3 + Math.floor(misch(s + 34, a, c) * 4);
          for (let j = 0; j < n; j++) {
            if (x >= x0 && x < x0 + CW && y < WY - 3) {
              const o = hol(x, y);
              if (B2 ? B2.includes(o) : o === 3 || o === 4 || o === ID.basalt || o === ID.tuff || o === ID.granit) {
                const v = B2 ? A : A[o === 4 || o === ID.basalt || y >= TIEF + 4 ? 1 : 0] || A[1];
                // Diamanten liegen seltener offen in der Höhlenwand, wie im Original
                const zeigt =
                  jung && v === ID.diamanterzT && misch(s + 138, x, y) < 0.6 &&
                  (!hol(x, y - 1) || !hol(x, y + 1) || (x > x0 && !hol(x - 1, y)) || (x < x0 + CW - 1 && !hol(x + 1, y)));
                if (!(v === ID.kristall && o !== 4) && !zeigt) m[y * CW + x - x0] = v;
              }
            }
            const w = Math.floor(misch(s + 35, x * 3 + j, y) * 4);
            if (w === 0) x++;
            else if (w === 1) x--;
            else if (w === 2) y++;
            else y--;
          }
        }
      /* Höhlen schmücken */
      for (let i = 0; i < CW; i++) {
        const x = x0 + i;
        for (let y = top[i] + 3; y < WY - 3; y++) {
          const k = y * CW + i;
          if (m[k]) continue;
          const z = misch(s + 36, x, y), u = m[k + CW], o = m[k - CW], ub = u && !B[u].soft, ob = o && !B[o].soft;
          if (!ub && !ob) continue;
          const neu = !frueher(x);
          if (y > GLUT + 3) {
            const [w, q0] = unten(x);
            if (Math.abs(q0) > 0.36) {
              if (ub && q0 < 0 && z < 0.05) m[k] = z < 0.012 ? ID.seelenfeuer : ID.wurzel;
              else if (ub && q0 > 0 && z < 0.12)
                for (let q = 0; q < 1 + z * 40 && !m[k - q * CW]; q++) m[k - q * CW] = ID.basalt_s;
              continue;
            }
            if (neu && ob && !ub && o === ID.netherrack && w > 0.3 && z < 0.14) {
              for (let q = 0; q < 1 + z * 30 && !m[k + q * CW] && y + q < WY - 4; q++) m[k + q * CW] = ID.trauerranken;
              continue;
            }
            if (neu && ub && u === ID.netherrack && w < -0.3 && z > 0.9) {
              m[k + CW] = ID.wirrn;
              for (let q = 0; q < 1 + (z - 0.9) * 40 && !m[k - q * CW]; q++) m[k - q * CW] = ID.zwirbel;
              continue;
            }
            if (ub && u === ID.netherrack && Math.abs(w) > 0.3) {
              m[k + CW] = w > 0 ? ID.karmin : ID.wirrn;
              if (z < 0.3) m[k] = w > 0 ? (z < 0.1 ? ID.pilzKarmin : ID.wurzel) : z < 0.1 ? ID.pilzWirr : ID.wirrwurzel;
            }
            continue;
          }
          const h = n2(s + 38, x / 60, y / 40);
          if (h > 0.38) {
            if (ub && (u === 3 || u === 4)) {
              m[k + CW] = ID.moos;
              if (z < 0.3) m[k] = z < 0.12 ? ID.farn : z < 0.2 ? ID.zierlauch : ID.hochgras;
            } else if (ob && z < 0.16) m[k] = ID.leuchtbeere;
            if (neu) {
              const a = misch(s + 72, x, y);
              if (ub && !m[k] && a < 0.16)
                m[k] = a < 0.03 ? ID.azaleeB : a < 0.07 ? ID.azalee : a < 0.11 ? ID.tropfblatt : ID.moosteppich;
              else if (ob && (o === 3 || o === 4)) {
                m[k - CW] = ID.moos;
                if (!m[k] && a < 0.1) m[k] = a < 0.03 ? ID.sporen : ID.wurzelnH;
              }
            }
          } else if (h < -0.42) {
            if (neu && ub && (u === 3 || u === 4)) m[k + CW] = ID.tropfstein;
            if (neu && ob && (o === 3 || o === 4)) m[k - CW] = ID.tropfstein;
            if (ub && z < 0.22) m[k] = ID.stalagmit;
          } else if (y > 150 && h > 0.12 && h < 0.24) {
            if (ub && (u === 3 || u === 4)) {
              m[k + CW] = neu && z < 0.03 ? ID.katalysator : ID.sculk;
              if (neu && z > 0.9) m[k] = z > 0.97 ? ID.kreischer : ID.sculksensor;
            }
          } else if (BIOM[bi[i]].kalt && y < 96) {
            if (ub && (u === 3 || u === 4) && z < 0.6) m[k + CW] = z < 0.3 ? ID.packeis : ID.blaueis;
            else if (ob && z < 0.2) m[k] = ID.eiszapfen;
          } else if (ub && z < 0.035) m[k] = z < 0.012 ? ID.pilzRot : ID.pilzBraun;
          else if (ob && z > 0.982) m[k] = ID.flechte;
        }
      }
      for (let j = 0; j < 4; j++)
        for (let i = Math.floor(x0 / UW) - 1; i <= Math.floor((x0 + CW) / UW); i++)
          if (Math.abs(i * UW) >= UW || j > 1) untergrund(i, j, put);
      for (let k = Math.floor((x0 - 1200) / FEST); k <= Math.floor((x0 + CW) / FEST); k++) {
        const f = feste(k);
        if (f && f[0] < x0 + CW && f[0] + 72 > x0) festeBauen(f, put);
      }
      // schneidet eine Festung geflutete Höhlen an, kommt dort Fels hin statt hängendem Wasser
      if (!zweite(x0) && !zweite(x0 + CW))
        for (let k = (NASS + 1) * CW; k < GLUT * CW; k++)
          if (m[k] === ID.wasser && (!m[k + CW] || (k % CW && !m[k - 1]) || (k % CW < CW - 1 && !m[k + 1]))) m[k] = 4;
      /* Riesenpilze der Unterwelt */
      for (let a = Math.floor((x0 - 5) / 9); a <= Math.floor((x0 + CW + 5) / 9); a++) {
        const x = a * 9 + Math.floor(misch(s + 45, a) * 6), [w, q0] = unten(x);
        if (Math.abs(w) <= 0.3 || Math.abs(q0) > 0.36 || x < x0 || x >= x0 + CW) continue;
        for (let y = GLUT + 12; y < 236; y++)
          if ((hol(x, y) === ID.karmin || hol(x, y) === ID.wirrn) && !hol(x, y - 1) && !hol(x, y - 6)) {
            baum(w > 0 ? 10 : 11, x, y, 0, put);
            break;
          }
      }
      /* Pflanzen, dann Bäume und Bauwerke davor */
      for (let i = 0; i < CW; i++) {
        const x = x0 + i, y = top[i], Q = BIOM[bi[i]], k = y * CW + i;
        if (altHier(x) || (m[k] !== Q.o && !(Q.berg && m[k])) || (!zweite(x) && y > SEE && !Q.see)) continue;
        if (!g.alt && x > -4 && x < 12) continue;
        if (misch(s + 46, x) >= Q.pd || !Q.pf.length) continue;
        const p = los(Q.pf, misch(s + 47, x)),
          hoch =
            p === ID.kaktus || p === ID.rohr || p === ID.tang
              ? 1 + Math.floor(misch(s + 48, x) * 3)
              : p === ID.bambusP
                ? 3 + Math.floor(misch(s + 48, x) * 6)
                : 1;
        for (let q = 1; q <= hoch; q++) {
          const o = m[k - q * CW];
          if (Q.see ? o === ID.wasser && y - q > SEE : !o) m[k - q * CW] = p;
        }
      }
      if (!g.alt || x0 > g.alt.x + g.alt.top.length || x0 + CW < g.alt.x)
        for (let i = 0; i < CW; i++)
          if (
            (BIOM[bi[i]].o === ID.schlamm || BIOM[bi[i]].nass) &&
            top[i] === SEE - 2 &&
            (zweite(x0 + i) || (hoehe(x0 + i - 1) <= SEE - 2 && hoehe(x0 + i + 1) <= SEE - 2)) &&
            misch(s + 49, x0 + i) < 0.25
          ) {
            put(x0 + i, top[i], ID.wasser);
            if (misch(s + 44, x0 + i) < 0.3) put(x0 + i, top[i] - 1, ID.seerose);
          }
      for (let a = Math.floor((x0 - 7) / 5); a <= Math.floor((x0 + CW + 7) / 5); a++) {
        const x = a * 5 + Math.floor(misch(s + 55, a) * 4), h = hoehe(x), Q = BIOM[biomBei(x, h)], z = misch(s + 56, a);
        if (Q.see || altHier(x) || (!g.alt && x > -6 && x < 14) || (zweite(x) && offen(x) && h < SEE - 1) || (Q.berg && h < 40))
          continue;
        if (!zweite(x) && (h > SEE || amEingang(x))) continue;
        const w = bauwerk(Math.floor(x / SW));
        if (w && x > w[1] - 5 && x < w[1] + w[2] + 5) continue;
        if (z < (Q.gpilz || 0)) riesenpilz(x, h, misch(s + 57, a), put);
        else if (Q.baum.length && z < Q.dicht) {
          const c = misch(s + 59, a);
          if (Q.zapfen && z > 0.06) zapfen(x, h, c, put);
          else {
            baum(los(Q.baum, misch(s + 58, a)), x, h, Q.gross ? c * 2 + 2 : c, put);
            if (Q.herz && c < 0.2) put(x, h - 3, ID.knarzherz);
          }
        }
      }
      /* Was unter Laub hängt */
      for (let i = 0; i < CW; i++) {
        const H = BIOM[bi[i]].haengt;
        if (H)
          for (let y = Math.max(2, top[i] - 14); y < top[i] - 3; y++) {
            const k = y * CW + i, o = m[k - CW];
            if (!m[k] && o && B[o].holz && misch(s + 73, x0 + i, y) < H[1])
              for (let q = 0; q < 1 + misch(s + 74, x0 + i, y) * 3 && y + q < top[i] - 2 && !m[k + q * CW]; q++)
                m[k + q * CW] = ID[H[0]];
          }
      }
      for (let j = Math.floor((x0 - 70) / SW); j <= Math.floor((x0 + CW) / SW); j++) {
        const w = bauwerk(j);
        if (w && w[1] < x0 + CW + 2 && w[1] + w[2] + 8 > x0) bauen(w, put);
      }
    }
    const e = g.e.get(cx);
    if (e)
      for (const [k, n] of e) {
        m[k] = n;
        if (!g.warte && B[n] && (B[n].fl || B[n].rs)) aufwachen(x0 + (k % CW), Math.floor(k / CW), n);
      }
    const c = { m, top, bi, dach: new Int16Array(CW), t: 0, kaefig: [] };
    for (let k = 0; k < CW * WY; k++) if (m[k] === ID.spawner) c.kaefig.push([x0 + (k % CW), Math.floor(k / CW)]);
    for (let i = 0; i < CW; i++) dachNeu(c, i);
    return c;
  }
  /* Früher stand in jeder Welt ein Starthaus. Beim ersten Laden kommt es weg, aber nur seine eigenen Blöcke: Was jemand
     dort gebaut hat, bleibt. Nur einmal je Welt (oh in der Datei), sonst verschwände, was später genauso dort steht. */
  function hausWeg() {
    const y = hoehe(0),
      weg = (X, Y, n) => {
        if (at(X, y - Y) === n) set(X, y - Y, 0);
      };
    for (let X = 1; X <= 9; X++) {
      weg(X, 5, 5);
      if (X > 1 && X < 9) weg(X, 4, 7);
    }
    weg(2, 3, 7);
    weg(8, 3, 7);
    weg(8, 1, 7);
    weg(4, 3, 11);
  }
  /* dach: oberster Block einer Spalte, der kein Licht durchlässt */
  const dicht = n => n > 0 && !B[n].soft && !B[n].klar && !B[n].halb && !B[n].tor;
  function dachNeu(c, i) {
    let y = 0, kr = false;
    for (; y < WY; y++) {
      const n = c.m[y * CW + i], q = n && B[n];
      if (q && q.stamm && kr) continue;
      if (n && dicht(n) && !q.kappe) break;
      kr = !!(q && (q.halb || q.kappe));
    }
    c.dach[i] = y;
  }

  /* ---------- Zugriff ---------- */
  let zx = NaN,
    zc = null,
    zg = null; // zuletzt benutztes Stück
  function stueck(cx) {
    if (cx === zx && zg === g) return zc;
    let c = g.ch.get(cx);
    if (!c) {
      if (g.warte && !g.warte(cx)) return null;
      c = erzeuge(cx);
      g.ch.set(cx, c);
    }
    c.t = ++g.nr;
    zx = cx;
    zc = c;
    zg = g;
    return c;
  }
  /* Nur so viele Stücke im Speicher behalten. Was gebaut wurde, steht in g.e und geht dabei nicht verloren. */
  function raeume(max) {
    if (g.ch.size <= max) return;
    const l = [...g.ch].sort((a, b) => a[1].t - b[1].t);
    for (const [cx] of l.slice(0, g.ch.size - max)) {
      g.ch.delete(cx);
    }
    zg = null;
  }
  const cxVon = x => Math.floor(x / CW),
    at = (x, y) => {
      if (y >= WY) return x > ENDM ? 0 : 12;
      if (y < 0) return 0;
      const cx = Math.floor(x / CW), c = stueck(cx);
      return c ? c.m[y * CW + x - cx * CW] : 12;
    };
  // online rechnet nur der Server weiter
  const set = (x, y, n) => {
    if (y < 0 || y >= WY - 2) return;
    const cx = cxVon(x), c = stueck(cx), i = x - cx * CW, k = y * CW + i;
    let e = g.e.get(cx);
    if (!e) g.e.set(cx, (e = new Map()));
    if (!e.has(k)) g.en++;
    if (c && (n === ID.spawner || c.m[k] === ID.spawner)) {
      c.kaefig = c.kaefig.filter(q => q[0] !== x || q[1] !== y);
      if (n === ID.spawner) c.kaefig.push([x, y]);
    }
    e.set(k, n);
    g.dirty = true;
    g.relight = true;
    if (c) {
      c.m[k] = n;
      dachNeu(c, i);
    }
    if (!g.warte) wecke(x, y);
  };
  const oben = x => {
      const cx = cxVon(x), c = stueck(cx);
      return c ? c.top[x - cx * CW] : BODEN;
    },
    dach = x => {
      const cx = cxVon(x), c = stueck(cx);
      return c ? c.dach[x - cx * CW] : BODEN;
    };
  /* In welcher Landschaft ist man? Tief unten ist es immer eine Unterwelt, in Höhlen zählt die Höhle. */
  const biom = (x, y = 0) => {
    const cx = cxVon(x), i = x - cx * CW;
    if (x < ENDM) {
      if (y > GLUT) return hoelle(x);
      if (y > SEE + 8 && y > oben(x) + 14) {
        const h = n2(g.s + 38, x / 60, y / 40);
        if (h > 0.38) return 27;
        if (h < -0.42) return 28;
        if (y > 150 && h > 0.12 && h < 0.24) return 29;
      }
    }
    const c = stueck(cx);
    return c ? c.bi[i] : 0;
  };
  /* An lebenden Bäumen läuft man vorbei. Ein Stamm ohne Laub darüber ist eine Wand wie jede andere. */
  const krone = (x, y) => {
    for (let i = 1; i < 24; i++) {
      const q = B[at(x, y - i)];
      if (!q || !q.stamm) return !!(q && (q.halb || q.kappe));
    }
    return false;
  };
  const fest = (x, y, tier) => {
      const n = at(x, y);
      if (!n) return false;
      const q = B[n];
      return !q.soft && !q.halb && (!q.tor || !!tier) && !(q.stamm && krone(x, y));
    },
    solid = (x, y) => {
      const n = at(x, y);
      return n > 0 && !B[n].soft;
    };
  const fluessig = (x, y) => {
    const q = B[at(x, y)];
    return (q && (q.fl ? at(x, y) : q.nass ? ID.wasser : 0)) || 0;
  };

  /* ---------- Welt anlegen, sichern, laden ---------- */
  const neueWelt = (mode, s) => ({
    s: s | 0, mode, alt: null, v1: null, v2: null, dr: 0, e: new Map(), en: 0, ch: new Map(), nr: 0, day: 0.2, crit: [],
    relight: true, q: new Map(), uhr: 0, an: new Set(), erst: new Set(), w: new Map(),
  });
  /* Eine Welt einer früheren Fassung (f: 'v1' oder 'v2'): Um alles Gebaute und die Orte ps herum bleibt die alte
     Landschaft */
  function altesLand(f, ps = []) {
    let a = 0, z = 0;
    for (const cx of g.e.keys())
      if (cx * CW < ENDM) {
        a = Math.min(a, cx * CW);
        z = Math.max(z, cx * CW + CW);
      }
    for (const p of ps) {
      a = Math.min(a, Math.floor(p));
      z = Math.max(z, Math.ceil(p));
    }
    if (f === 'v2' && g.alt) {
      a = Math.min(a, g.alt.x);
      z = Math.max(z, g.alt.x + g.alt.top.length);
    }
    const v = (g[f] = [a - 160, z + 160]);
    if (f === 'v2' && g.v1) g.v2 = [Math.min(v[0], g.v1[0]), Math.max(v[1], g.v1[1])];
  }
  const landVon = v =>
    Array.isArray(v) &&
    v.length === 2 &&
    v.every(Number.isInteger) &&
    v[0] <= 0 &&
    v[1] >= 0 &&
    v[0] >= -WEIT - 999 &&
    v[1] <= WEIT + 999
      ? [v[0], v[1]]
      : null;
  /* Geändertes reist und liegt als Text: je Block vier Zeichen, 13 Bit Stelle und 11 Bit Nummer */
  const Z64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-',
    R64 = new Map([...Z64].map((c, i) => [c, i]));
  const pack = e => {
    let t = '';
    if (e)
      for (const [k, n] of e) {
        const v = k * 2048 + n;
        t += Z64[v >> 18] + Z64[(v >> 12) & 63] + Z64[(v >> 6) & 63] + Z64[v & 63];
      }
    return t;
  };
  function entpack(t) {
    const e = new Map();
    if (typeof t !== 'string' || t.length > CW * WY * 4) return e;
    for (let i = 0; i + 3 < t.length; i += 4) {
      let v = 0;
      for (let j = 0; j < 4; j++) {
        const z = R64.get(t[i + j]);
        if (z === undefined) return e;
        v = v * 64 + z;
      }
      const n = v & 2047, k = v >> 11;
      if (k < CW * (WY - 2) && n < ANZ) e.set(k, n);
    }
    return e;
  }
  const alsText = () => {
    const o = {};
    for (const [cx, e] of g.e) if (e.size) o[cx] = pack(e);
    return o;
  };
  function ausText(o) {
    g.e = new Map();
    g.en = 0;
    if (o && typeof o === 'object')
      for (const k of Object.keys(o)) {
        const cx = +k;
        if (Number.isInteger(cx) && cx >= -WEIT / CW && cx <= GRENZE / CW) {
          const e = entpack(o[k]);
          if (e.size) {
            g.e.set(cx, e);
            g.en += e.size;
          }
        }
      }
  }
  const alteWelt = a =>
    a &&
    Number.isInteger(a.x) &&
    Array.isArray(a.top) &&
    a.top.length > 10 &&
    a.top.length <= 400 &&
    a.top.every(y => Number.isInteger(y) && y >= 0 && y < TIEF)
      ? { x: a.x, top: a.top.slice() }
      : null;
  const altText = t => Uint8Array.from(t, c => c.charCodeAt(0) - 65);
  /* Eine Karte aus der alten Fassung (br Spalten, 58 hoch) in die neue Landschaft einsetzen. Ihr Start liegt wieder bei
     0. */
  function uebernimm(m, top, br) {
    const x0 = -(br >> 1);
    g.alt = { x: x0, top: top.map(y => clamp(Math.round(y) + ALTY, 1, TIEF - 4)) };
    g.v2 = [-WEIT, WEIT];
    for (let x = 0; x < br; x++)
      for (let y = 0; y < 56; y++) {
        const n = m[y * br + x];
        if (n < 13 && n !== 12 && n !== at(x + x0, y + ALTY)) set(x + x0, y + ALTY, n);
      }
    altesLand('v2');
    g.ch.clear();
    zg = null;
  }

  /* ---------- Licht ---------- */
  /* Himmel und Lampen für einen Ausschnitt */
  function licht(x0, y0, w, h) {
    const S = new Uint8Array(w * h), L = new Uint8Array(w * h), D = new Uint8Array(w * h), q = [], u = [];
    for (let i = 0; i < w; i++) {
      const o = dach(x0 + i);
      for (let j = 0; j < h; j++) {
        const y = y0 + j, k = j * w + i, n = y < 0 ? 0 : at(x0 + i, y), b = n && B[n];
        D[k] = !n || b.soft ? 1 : b.klar || b.halb || b.tor ? 2 : 4;
        if (b && b.l) {
          L[k] = b.l;
          u.push(k);
        }
        if (y < o) {
          S[k] = 15;
          if (
            y >= o - 1 ||
            j === h - 1 ||
            i === 0 ||
            i === w - 1 ||
            y < dach(x0 + i - 1) !== y < dach(x0 + i + 1) ||
            y >= dach(x0 + i + 1) ||
            y >= dach(x0 + i - 1)
          )
            q.push(k);
        }
      }
    }
    for (const [A, Q] of [[S, q], [L, u]])
      for (let i = 0; i < Q.length; i++) {
        const k = Q[i], v = A[k], x = k % w;
        if (v < 2) continue;
        for (let r = 0; r < 4; r++) {
          if ((r === 0 && x === w - 1) || (r === 1 && !x)) continue;
          const n = k + (r === 0 ? 1 : r === 1 ? -1 : r === 2 ? w : -w);
          if (n < 0 || n >= w * h) continue;
          const nv = v - D[n];
          if (nv > A[n]) {
            A[n] = nv;
            Q.push(n);
          }
        }
      }
    return { x0, y0, w, h, S, L };
  }
  const sun = () => clamp(Math.sin(g.day * TAU) * 2.2 + 0.75, 0.16, 1);
  const tag = x => (x > ENDM ? 0.5 : sun()); // im Ende ist es immer gleich dämmrig
  const lum = (x, y) => {
    const f = g.li, i = f ? x - f.x0 : -1, j = f ? y - f.y0 : -1;
    if (y < 0) return tag(x);
    if (i < 0 || j < 0 || i >= f.w || j >= f.h) return y < dach(x) ? tag(x) : 0;
    const k = j * f.w + i;
    return Math.max((f.S[k] / 15) * tag(x), f.L[k] / 15);
  };
  /* Helligkeit an einer Stelle, auch ohne vorbereiteten Ausschnitt */
  const hell = (x, y) => {
    if (y < 0) return tag(x);
    const f = licht(x - 14, y - 14, 29, 29), k = 14 * 29 + 14;
    return Math.max((f.S[k] / 15) * tag(x), f.L[k] / 15);
  };

  /* ---------- Körper ---------- */
  const hits = (x, y, W = 0.3, H = 1.75, tier) => {
    for (let Y = Math.floor(y - H); Y <= Math.floor(y - 0.001); Y++)
      for (let X = Math.floor(x - W); X <= Math.floor(x + W - 0.001); X++) if (fest(X, Y, tier)) return true;
    return false;
  };
  /* Auf Laub kann man stehen, aber auch hindurchlaufen. Zählt nur der oberste Block. */
  const trag = (X, Y) => {
    const a = B[at(X, Y)], c = B[at(X, Y - 1)];
    return a && a.halb && !(c && (c.halb || !c.soft));
  };
  function body(p, dt, W, H, tier, runter) {
    const alt = Math.floor(p.y - 0.001);
    p.y += p.vy * dt;
    p.gr = false;
    // bei vielen Bildern je Sekunde sinkt man je Bild weniger, als hits() merkt: Der Boden zählt schon knapp darüber
    const fuss = p.vy > 0 ? p.y + 0.002 : p.y;
    if (hits(p.x, fuss, W, H, tier)) {
      if (p.vy > 0) {
        p.y = Math.floor(fuss - 0.001);
        for (let i = 0; i < 3 && hits(p.x, p.y, W, H, tier); i++) p.y--;
        p.gr = true;
      } else {
        p.y = Math.ceil(p.y - H) + H + 0.001;
      }
      p.fall = p.vy;
      p.vy = 0;
    } else if (p.vy > 0 && !runter) {
      const Y = Math.floor(fuss - 0.001);
      if (Y > alt)
        for (let X = Math.floor(p.x - W); X <= Math.floor(p.x + W - 0.001); X++)
          if (trag(X, Y)) {
            p.y = Y;
            p.fall = p.vy;
            p.vy = 0;
            p.gr = true;
            break;
          }
    }
    const ox = p.x;
    p.x = p.x > ENDM ? clamp(p.x + p.vx * dt, ENDX - ENDB, GRENZE) : clamp(p.x + p.vx * dt, -WEIT, WEIT);
    if (hits(p.x, p.y, W, H, tier)) {
      p.x = ox;
      p.wall = true;
    } else p.wall = false;
  }
  const steht = (p, x, y) => x + 1 > p.x - 0.3 && x < p.x + 0.3 && y + 1 > p.y - 1.75 && y < p.y;
  /* Online bleibt der Startplatz, wie er ist: Über einem Schacht fiele jeder Neue immer wieder in den Tod */
  const tabu = (x, y) => {
    const q = hoehe(0);
    return x >= -1 && x <= 1 && y >= q - 3 && y <= q;
  };

  /* ---------- Was von allein weitergeht: Flüssigkeiten, Redstone, rutschender Sand ----------
     Ändert sich ein Block, kommen er und seine Nachbarn auf den Zettel g.q (Stelle → Zeit). gang() sieht zur Zeit nach,
     was dort zu tun ist.
     Nur geladene Stücke rechnen. Der Zettel wird nicht gesichert: Beim Laden eines Stücks kommen alle gebauten
     Schaltungen und Flüssigkeiten wieder darauf. */
  // online setzt der Server und sagt es allen. Meldungen: Beute, Ton, Knall und gezündetes TNT
  const um = { setze: set, sag: () => {}, tabu: () => false };
  const stelle = (x, y) => x * WY + y,
    ton = (n, x, y, z) => um.sag('ton', n, x + 0.5, y + 0.5, z),
    beiMir = (x, y) => {
      const c = y < 0 || y >= WY ? null : g.ch.get(cxVon(x));
      return c ? c.m[y * CW + x - cxVon(x) * CW] : 0;
    };
  const FRIST = { fackel: 0.1, beob: 0.1, sensor: 2, sculk: 0.3 },
    frist = (q, y) =>
      q.fl ? (q.fq === ID.wasser ? 0.25 : y > GLUT ? 0.5 : 1.5) : q.rs ? FRIST[q.rs] || 0.05 : q.rutsch ? 0.05 : -1;
  function merke(x, y, s) {
    const k = stelle(x, y), z = g.uhr + s, a = g.q.get(k);
    if (a === undefined || a > z) g.q.set(k, z);
  }
  function wecke(x, y) {
    for (let a = -2; a <= 2; a++)
      for (let c = Math.abs(a) - 2; c <= 2 - Math.abs(a); c++) {
        const n = beiMir(x + a, y + c), q = n && B[n];
        if (!q || (Math.abs(a) + Math.abs(c) > 1 && !q.rs)) continue;
        const s = frist(q, y + c);
        if (s >= 0) merke(x + a, y + c, s);
      }
    for (let d = 0; d < 4; d++) {
      const X = x - DX[d], Y = y - DY[d], q = B[beiMir(X, Y)];
      if (q && q.rs === 'beob' && q.dir === d && !q.an) {
        g.w.set(stelle(X, Y), 1);
        merke(X, Y, 0.1);
      }
    }
  }
  /* Beim Laden eines Stücks: gebaute Schaltungen und Flüssigkeiten sehen einmal nach dem Rechten. erst: ihr jetziger
     Strom gilt nicht als neuer. */
  const aufwachen = (x, y, n) => {
    const q = B[n], s = frist(q, y);
    if (s < 0) return;
    merke(x, y, s + 0.2);
    if (q.rs) g.erst.add(stelle(x, y));
  };
  function gang(dt, ps) {
    g.uhr += dt;
    tritt(ps);
    if (!g.q.size) return;
    const l = [];
    for (const [k, z] of g.q)
      if (z <= g.uhr) {
        l.push(k);
        if (l.length >= 400) break;
      }
    for (const k of l) {
      g.q.delete(k);
      const y = ((k % WY) + WY) % WY, x = (k - y) / WY;
      if (g.ch.has(cxVon(x)) && !um.tabu(x, y)) schalte(x, y);
    }
  }
  function schalte(x, y) {
    const n = at(x, y), q = B[n];
    if (!q) return;
    if (q.fl) {
      fliess(x, y, q);
      return;
    }
    if (q.rs && ((q.boden && !solid(x, y + 1)) || (q.halt && halter(x, y) < 0))) {
      um.setze(x, y, 0);
      um.sag('beute', x, y, beute(n));
      return;
    }
    if (q.rutsch && y < WY - 3 && nachgiebig(at(x, y + 1))) {
      const u = at(x, y + 1), fl = u && B[u].fl;
      if (u && !fl) um.sag('beute', x, y + 1, beute(u));
      um.setze(x, y + 1, n);
      um.setze(x, y, fl ? u : 0);
      return;
    }
    const f = SCHALT[q.rs];
    if (f) f(x, y, q, n);
  }

  /* Flüssigkeiten wie im Original: nach unten zuerst, sonst zur Seite und dabei zum nächsten Loch hin. Wasser reicht
     sieben Felder weit, Lava drei, in der Unterwelt auch sieben. */
  // Luft, Wasser und Pflanzen halten nichts auf
  const nachgiebig = n => {
    const q = B[n];
    return !q || !!(q.fl || (q.soft && !q.nass && !q.trocken));
  };
  const pegel = (x, y, L) => {
      const q = B[at(x, y)];
      return !q ? 99 : q.fl ? (q.fq === L ? (q.pg === 8 ? 0 : q.pg) : 99) : q.nass && L === ID.wasser ? 0 : 99;
    },
    quelle = (x, y) => {
      const q = B[at(x, y)];
      return !!q && (at(x, y) === ID.wasser || !!q.nass);
    };
  const offenFuer = (n, L) => {
    const q = B[n];
    return q && q.fl ? q.fq === L : nachgiebig(n);
  };
  function loch(x, y, d, L, weit) {
    for (let i = 1; i <= weit + 1; i++) {
      if (!offenFuer(at(x + d * i, y), L)) return i === 1 ? 99 : 50;
      if (offenFuer(at(x + d * i, y + 1), L)) return i;
    }
    return 50;
  }
  function giess(x, y, n) {
    const a = at(x, y);
    if (a && !B[a].fl) um.sag('beute', x, y, beute(a));
    um.setze(x, y, n);
  }
  function fliess(x, y, q) {
    const L = q.fq, lava = L === ID.lava, ab = lava && y < GLUT ? 2 : 1, F = FLU[L], u = at(x, y + 1);
    if (lava)
      for (const [a, c] of [[0, -1], [1, 0], [-1, 0]])
        if (pegel(x + a, y + c, ID.wasser) < 99) {
          um.setze(x, y, q.pg ? ID.bruch : ID.obsidian);
          ton('zisch', x, y);
          return;
        }
    if (q.pg) {
      // nur Quellen bleiben von allein
      let z = 8;
      if (pegel(x, y - 1, L) === 99) {
        z = Math.min(pegel(x - 1, y, L), pegel(x + 1, y, L)) + ab;
        if (!lava && quelle(x - 1, y) && quelle(x + 1, y) && (solid(x, y + 1) || quelle(x, y + 1))) z = 0;
        if (z > 7) z = -1;
      }
      if (z !== q.pg) {
        um.setze(x, y, z < 0 ? 0 : F[z]);
        return;
      }
    }
    if (lava && B[u] && B[u].fq === ID.wasser) {
      um.setze(x, y + 1, ID.stein);
      ton('zisch', x, y + 1);
      return;
    }
    if (y < WY - 3 && offenFuer(u, L)) {
      const p = B[u] && B[u].fl ? B[u].pg : -1;
      if (p < 0 || (p > 0 && p < 8)) {
        giess(x, y + 1, F[8]);
        return;
      }
      if (q.pg) return;
    }
    const e = (q.pg === 8 ? 0 : q.pg) + ab;
    if (e > 7) return;
    const r = loch(x, y, 1, L, lava ? 2 : 4), l = loch(x, y, -1, L, lava ? 2 : 4), m = Math.min(r, l);
    if (m === 99) return;
    for (const [d, v] of [[1, r], [-1, l]])
      if (v === m) {
        const a = at(x + d, y);
        if (!a || !B[a].fl) giess(x + d, y, F[e]);
      }
  }
  /* Wohin fließendes Wasser zieht: -1 links, 1 rechts, dazu nach unten */
  const zug = (x, y) => {
    const q = B[at(x, y)];
    if (!q || !q.fl || !q.pg || q.pg === 8) return 0;
    const l = pegel(x - 1, y, q.fq),
      r = pegel(x + 1, y, q.fq),
      frei = X => offenFuer(at(X, y), q.fq);
    return Math.sign((l < q.pg ? 1 : 0) - (r < q.pg ? 1 : 0) || (frei(x + 1) ? 1 : 0) - (frei(x - 1) ? 1 : 0));
  };

  /* Redstone. gibt: was die Zelle in Richtung d abgibt, kraft: wie stark ein fester Block unter Strom steht (stark:
     ohne Leitungen, nur das treibt weitere Leitungen an) */
  const leitet = n => {
    const q = B[n];
    return !!q && !q.soft && !q.halb && !q.klar && !q.tor && q.rs !== 'kolben' && q.rs !== 'beob' && q.rs !== 'block';
  };
  const halter = (x, y) => {
    for (const d of [1, 2, 0, 3]) {
      const n = at(x + DX[d], y + DY[d]);
      if (n && !B[n].soft && !B[n].halb && !B[n].rutsch) return d;
    }
    return -1;
  };
  const roh = (x, y, d) => {
    const q = B[at(x, y)];
    switch (q && q.rs) {
      case 'block':
        return 15;
      case 'leitung':
        return d === 3 ? 0 : q.stu;
      case 'fackel':
        return q.an && d !== halter(x, y) ? 15 : 0;
      case 'hebel':
      case 'knopf':
      case 'platte':
      case 'sculk':
      case 'sensor':
        return q.an ? 15 : 0;
      case 'verst':
        return q.an && d === q.dir ? 15 : 0;
      case 'beob':
        return q.an && d === (q.dir + 2) % 4 ? 15 : 0;
    }
    return 0;
  };
  function kraft(x, y, stark) {
    let m = 0;
    for (let d = 0; d < 4; d++) {
      const X = x + DX[d], Y = y + DY[d], q = B[at(X, Y)], r = (d + 2) % 4;
      if (!q || !q.rs) continue;
      let v = 0;
      switch (q.rs) {
        case 'leitung':
          v = stark || d === 1 ? 0 : q.stu;
          break;
        case 'hebel':
        case 'knopf':
          v = q.an ? 15 : 0;
          break;
        case 'platte':
        case 'sculk':
        case 'sensor':
          v = q.an && d === 3 ? 15 : 0;
          break;
        case 'fackel':
          v = q.an && d === 1 ? 15 : 0;
          break;
        case 'verst':
          v = q.an && q.dir === r ? 15 : 0;
          break;
        case 'beob':
          v = q.an && q.dir === d ? 15 : 0;
      }
      if (v > m) m = v;
    }
    return m;
  }
  const strom = (x, y, ohne = -1) => {
    let m = 0;
    for (let d = 0; d < 4 && m < 15; d++)
      if (d !== ohne) {
        const X = x + DX[d], Y = y + DY[d], r = (d + 2) % 4;
        m = Math.max(m, roh(X, Y, r), leitet(at(X, Y)) ? kraft(X, Y, false) : 0);
      }
    return m;
  };
  /* Leitungen: ein ganzes Netz auf einmal. Sie klettern auch Stufen hinauf und hinab, solange kein Block dazwischen
     sitzt. */
  const istL = (x, y) => {
      const q = B[at(x, y)];
      return !!q && q.rs === 'leitung';
    },
    nachbarn = (x, y) => {
      const l = [];
      for (const s of [-1, 1]) {
        if (istL(x + s, y)) l.push([x + s, y]);
        if (istL(x + s, y - 1) && !leitet(at(x, y - 1))) l.push([x + s, y - 1]);
        if (istL(x + s, y + 1) && !leitet(at(x + s, y))) l.push([x + s, y + 1]);
      }
      return l;
    };
  function netz(x, y) {
    const V = new Map([[stelle(x, y), 0]]),
      l = [[x, y]],
      E = Array.from({ length: 16 }, () => []);
    for (let i = 0; i < l.length && l.length < 600; i++)
      for (const q of nachbarn(l[i][0], l[i][1])) {
        const k = stelle(q[0], q[1]);
        if (!V.has(k)) {
          V.set(k, 0);
          l.push(q);
        }
      }
    for (const q of l) {
      let v = 0;
      for (let d = 0; d < 4 && v < 15; d++) {
        const X = q[0] + DX[d], Y = q[1] + DY[d];
        v = Math.max(v, istL(X, Y) ? 0 : roh(X, Y, (d + 2) % 4), leitet(at(X, Y)) ? kraft(X, Y, true) : 0);
      }
      V.set(stelle(q[0], q[1]), v);
      E[v].push(q);
    }
    for (let v = 15; v > 1; v--)
      for (const q of E[v])
        if (V.get(stelle(q[0], q[1])) === v)
          for (const z of nachbarn(q[0], q[1])) {
            const k = stelle(z[0], z[1]);
            if (V.has(k) && V.get(k) < v - 1) {
              V.set(k, v - 1);
              E[v - 1].push(z);
            }
          }
    for (const q of l) {
      const n = LEIT[V.get(stelle(q[0], q[1]))];
      if (at(q[0], q[1]) !== n) um.setze(q[0], q[1], n);
    }
    for (const k of V.keys()) g.q.delete(k);
  }
  /* 1: gerade angegangen, -1: gerade ausgegangen, 0: wie vorher */
  function flanke(x, y, an) {
    const k = stelle(x, y), war = g.an.has(k);
    if (an) g.an.add(k);
    else g.an.delete(k);
    return g.erst.delete(k) || war === an ? 0 : an ? 1 : -1;
  }
  const um_ = (x, y, q) => um.setze(x, y, q.um),
    starr = (n, x, y) => {
      const q = B[n];
      return (
        !!q.nur ||
        q.h > 3 ||
        !!q.st ||
        (q.nie && !q.zu && !q.fl) ||
        n === ID.truhe ||
        q.rs === 'kopf' ||
        (q.rs === 'kolben' && !!q.an) ||
        um.tabu(x, y)
      );
    };
  /* Schiebt höchstens zwölf Blöcke eine Stelle weiter. Weiches bricht. */
  function schiebe(x, y, d) {
    const l = [];
    let X = x, Y = y;
    for (; ; X += DX[d], Y += DY[d]) {
      const n = at(X, Y), q = B[n];
      if (Y < 1 || Y >= WY - 3) return false;
      if (!n || q.fl) break;
      if (q.soft || q.halb) {
        if (um.tabu(X, Y)) return false;
        um.sag('beute', X, Y, beute(n));
        break;
      }
      if (l.length >= 12 || starr(n, X, Y)) return false;
      l.push(n);
    }
    for (let i = l.length - 1; i >= 0; i--) um.setze(x + DX[d] * (i + 1), y + DY[d] * (i + 1), l[i]);
    return true;
  }
  // welches Instrument, je nach Block darunter
  const TOENE = (x, y) => {
    const n = at(x, y), q = B[n];
    return !q
      ? 0
      : n === ID.goldb
        ? 5
        : n === ID.ton
          ? 6
          : n === ID.packeis
            ? 7
            : n === ID.eisenb
              ? 8
              : n === ID.leuchtstein
                ? 9
                : n === ID.knochen
                  ? 10
                  : n >= ID.wolle && n < ID.wolle + 16
                    ? 4
                    : q.w === 'a'
                      ? 1
                      : q.rutsch
                        ? 3
                        : q.klar
                          ? 11
                          : q.w === 'p'
                            ? 2
                            : 0;
  };
  const SCHALT = {
    leitung: netz,
    haertet(x, y) {
      for (let d = 0; d < 4; d++)
        if (pegel(x + DX[d], y + DY[d], ID.wasser) < 99) {
          const i = at(x, y) - ID.bpulver;
          um.setze(x, y, ID.beton + i);
          return;
        }
    },
    schwamm(x, y) {
      const l = [[x, y, 0]], da = new Set();
      let n = 0;
      for (let i = 0; i < l.length && n < 65; i++)
        for (let d = 0; d < 4; d++) {
          const X = l[i][0] + DX[d], Y = l[i][1] + DY[d], k = stelle(X, Y), q = B[at(X, Y)];
          if (da.has(k) || l[i][2] > 5 || !q || !(q.fq === ID.wasser || q.nass)) continue;
          da.add(k);
          n++;
          l.push([X, Y, l[i][2] + 1]);
          um.setze(X, Y, 0);
        }
      if (n) {
        um.setze(x, y, ID.nassschwamm);
        ton('platsch', x, y);
      }
    },
    fackel(x, y, q) {
      const d = halter(x, y);
      if (kraft(x + DX[d], y + DY[d], false) > 0 === !!q.an) um_(x, y, q);
    },
    lampe(x, y, q) {
      if (strom(x, y) > 0 !== !!q.an) um_(x, y, q);
    },
    birne(x, y, q) {
      if (flanke(x, y, strom(x, y) > 0) > 0) {
        um_(x, y, q);
        ton('klick', x, y, 1.3);
      }
    },
    tuer(x, y, q, n) {
      const gleich = Y => {
          const a = at(x, Y);
          return a === n || a === q.um;
        },
        f = flanke(
          x,
          y,
          strom(x, y) > 0 || (gleich(y - 1) && strom(x, y - 1) > 0) || (gleich(y + 1) && strom(x, y + 1) > 0)
        );
      if (f && f > 0 !== !!q.an) {
        um_(x, y, q);
        if (!gleich(y - 1)) ton(q.w === 'p' ? 'eisentuer' : 'tuer', x, y, q.an ? 0 : 1);
      }
    },
    tnt(x, y) {
      if (flanke(x, y, strom(x, y) > 0) > 0) um.sag('zuende', x, y);
    },
    glocke(x, y) {
      if (flanke(x, y, strom(x, y) > 0) > 0) ton('glocke', x, y);
    },
    platten(x, y) {
      if (flanke(x, y, strom(x, y) > 0) > 0) ton('platte', x, y);
    },
    noten(x, y, q) {
      if (flanke(x, y, strom(x, y) > 0) > 0) ton('note', x, y, q.stu + 100 * TOENE(x, y + 1));
    },
    // shortcut: Pfeile gehen nie aus; ein Lager je Spender, falls Kisten einmal etwas aufheben
    spender(x, y, q) {
      if (flanke(x, y, strom(x, y) > 0) < 1 || solid(x + DX[q.dir], y + DY[q.dir])) return;
      const e = neuTier('pfeil', x + 0.5 + DX[q.dir] * 0.7, y + 0.6 + DY[q.dir] * 0.7);
      e.vx = DX[q.dir] * 12;
      e.vy = DY[q.dir] * 12 - (DY[q.dir] ? 0 : 1);
      e.von = 1;
      g.crit.push(e);
      ton('spender', x, y);
    },
    verst(x, y, q) {
      const r = (q.dir + 2) % 4,
        an = roh(x + DX[r], y, q.dir) > 0 || (leitet(at(x + DX[r], y)) && kraft(x + DX[r], y, false) > 0),
        k = stelle(x, y),
        w = g.w.get(k);
      if (w === undefined) {
        if (an !== !!q.an) {
          g.w.set(k, g.uhr + q.stu * 0.1);
          merke(x, y, q.stu * 0.1);
        }
      } else if (g.uhr < w - 1e-6) merke(x, y, w - g.uhr);
      else {
        g.w.delete(k);
        if (!q.an || !an) um.setze(x, y, VERST[q.dir >> 1][q.stu - 1][q.an ? 0 : 1]);
      }
    },
    beob(x, y, q) {
      if (q.an || g.w.delete(stelle(x, y))) um.setze(x, y, BEOB[q.dir][q.an ? 0 : 1]);
    },
    kolben(x, y, q) {
      const d = q.dir,
        X = x + DX[d],
        Y = y + DY[d],
        an = strom(x, y, d) > 0,
        vorn = B[at(X, Y)],
        k = vorn && vorn.rs === 'kopf' && vorn.dir === d;
      if (q.an && !k) um.setze(x, y, KOLB[q.kleb][d][0]);
      else if (an && !q.an) {
        if (um.tabu(X, Y) || !schiebe(X, Y, d)) return;
        um.setze(X, Y, KOPF[q.kleb][d]);
        um.setze(x, y, KOLB[q.kleb][d][1]);
        ton('kolben', x, y, 1);
      } else if (!an && q.an) {
        um.setze(x, y, KOLB[q.kleb][d][0]);
        const a = X + DX[d],
          c = Y + DY[d],
          n = at(a, c),
          Q = B[n],
          zieh = q.kleb && n && !Q.fl && !Q.soft && !Q.halb && !starr(n, a, c);
        um.setze(X, Y, zieh ? n : 0);
        if (zieh) um.setze(a, c, 0);
        ton('kolben', x, y, 0);
      }
    },
    kopf(x, y, q) {
      const p = B[at(x - DX[q.dir], y - DY[q.dir])];
      if (!(p && p.rs === 'kolben' && p.an && p.dir === q.dir)) um.setze(x, y, 0);
    },
    knopf(x, y, q) {
      if (!q.an) return;
      const k = stelle(x, y), w = g.w.get(k) || 0;
      if (g.uhr < w - 1e-6) merke(x, y, w - g.uhr);
      else {
        g.w.delete(k);
        um_(x, y, q);
        ton('klick', x, y, 0.8);
      }
    },
    platte(x, y, q) {
      if (!q.an) return;
      if (g.last && g.last.has(stelle(x, y))) merke(x, y, 0.4);
      else {
        um_(x, y, q);
        ton('klick', x, y, 0.7);
      }
    },
    sensor(x, y, q) {
      merke(x, y, 2);
      if ((sun() > 0.55 && dach(x) > y) !== !!q.an) um_(x, y, q);
    },
    sculk(x, y, q) {
      merke(x, y, 0.4);
      const an = (g.laut || []).some(p => Math.hypot(p.x - x, p.y - y) < 8);
      if (an !== !!q.an) {
        um_(x, y, q);
        if (an) ton('sculk', x, y);
      }
    },
  };
  /* Wer auf Druckplatten steht und wer sich bewegt */
  function tritt(ps) {
    g.last = new Set();
    g.laut = [];
    for (const p of [...ps, ...g.crit]) {
      if (p.typ && MOB[p.typ].gesch) continue;
      const x = Math.floor(p.x), y = Math.floor(p.y - 0.1), q = B[beiMir(x, y)];
      if (q && q.rs === 'platte') {
        g.last.add(stelle(x, y));
        if (!q.an) {
          um_(x, y, q);
          ton('klick', x, y, 1);
        }
      }
      const v = Math.abs(p.x - (p.sx === undefined ? p.x : p.sx)) + Math.abs(p.y - (p.sy === undefined ? p.y : p.sy));
      p.sx = p.x;
      p.sy = p.y;
      if (v > 0.04) g.laut.push(p);
    }
  }
  /* Von Hand bedienen. Wahr, wenn es hier etwas zu bedienen gab. */
  function bediene(x, y) {
    const n = at(x, y), q = B[n];
    switch (q && q.rs) {
      case 'hebel':
        um_(x, y, q);
        ton('klick', x, y, q.an ? 0.8 : 1);
        return true;
      case 'knopf':
        if (!q.an) {
          g.w.set(stelle(x, y), g.uhr + q.zeit);
          um_(x, y, q);
          ton('klick', x, y, 1);
        }
        return true;
      case 'verst':
        um.setze(x, y, VERST[q.dir >> 1][q.stu % 4][q.an ? 1 : 0]);
        ton('klick', x, y, 1.2);
        return true;
      case 'noten':
        um.setze(x, y, NOTEN[(q.stu + 1) % 25]);
        ton('note', x, y, ((q.stu + 1) % 25) + 100 * TOENE(x, y + 1));
        return true;
      case 'tuer':
        if (!q.hand) return false;
        {
          const auf = q.um;
          let o = y;
          while (at(x, o - 1) === n) o--;
          for (; at(x, o) === n; o++) um.setze(x, o, auf);
        }
        ton('tuer', x, y, q.an ? 0 : 1);
        return true;
      case 'kolben':
        if (!q.an) um.setze(x, y, KOLB[q.kleb][(q.dir + 1) % 4][0]);
        ton('klick', x, y, 1.2);
        return true;
      case 'beob':
        um.setze(x, y, BEOB[(q.dir + 1) % 4][0]);
        ton('klick', x, y, 1.2);
        return true;
      case 'spender':
        um.setze(x, y, SPEND[(q.dir + 1) % 4]);
        ton('klick', x, y, 1.2);
        return true;
      case 'glocke':
        ton('glocke', x, y);
        return true;
      case 'platten':
        ton('platte', x, y);
        return true;
    }
    return false;
  }
  /* In welche Richtung ein Gerät beim Setzen zeigt: Kolben und Spender zum Spieler hin, Beobachter und Verstärker von
     ihm weg */
  function gerichtet(n, p, x, y) {
    const q = B[n],
      dx = x + 0.5 - p.x,
      dy = y + 0.5 - (p.y - 1),
      d = Math.abs(dy) > Math.abs(dx) * 1.3 ? (dy > 0 ? 1 : 3) : dx > 0 ? 0 : 2;
    return q.rs === 'verst'
      ? VERST[dx > 0 ? 0 : 1][0][0]
      : q.rs === 'beob'
        ? BEOB[d][0]
        : q.rs === 'kolben'
          ? KOLB[q.kleb][(d + 2) % 4][0]
          : q.rs === 'spender'
            ? SPEND[(d + 2) % 4]
            : n;
  }

  /* ---------- Abbauen und Setzen ---------- */
  // ef: Stufe von Effizienz
  const dauer = (n, st, ef = 0) => {
    const K = B[n];
    return K.h / ((K.w === 'p' ? SP[st] : K.w ? 1 + st * 0.7 : 1 + st * 0.35) * (1 + ef * 0.3));
  };
  const passt = (x, y, n) => {
    const a = at(x, y), q = B[a];
    if (a && !(q.soft && (q.fl || (q.boden && a !== ID.fackel && !q.rs)))) return false;
    if (y < 1 || y >= WY - 2) return false;
    if (
      (n && B[n] && B[n].boden && !B[n].nass && n !== ID.fackel && !solid(x, y + 1)) ||
      (n && B[n] && B[n].halt && halter(x, y) < 0)
    )
      return false;
    return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([u, v]) => {
      const z = at(x + u, y + v);
      return z > 0 && (!B[z].soft || z === ID.leiter || z === ID.kette);
    });
  };
  /* Nimmt den Block weg und räumt auf: Pflanzen darüber fallen, Sand rutscht nach. Wasser kommt von allein, siehe
     fliess. Liefert die Beute. */
  function abbau(x, y, gl, ganz) {
    const n = at(x, y), l = beute(n, gl, ganz);
    um.setze(x, y, B[n].nass ? ID.wasser : 0);
    let Y = y;
    while (Y > 0 && B[at(x, Y - 1)] && B[at(x, Y - 1)].rutsch) {
      um.setze(x, Y, at(x, Y - 1));
      um.setze(x, Y - 1, 0);
      Y--;
    }
    for (let q = Y - 1; q > 0; q--) {
      const a = at(x, q);
      if (a && B[a].boden && (q === Y - 1 || a === n || a === at(x, q + 1) || !at(x, q + 1))) {
        l.push(...beute(a));
        um.setze(x, q, B[a].nass ? ID.wasser : 0);
      } else break;
    }
    return l;
  }
  /* Ein Knall reißt Blöcke heraus. Liefert, was dabei zerstört wurde. */
  function sprenge(x, y, r) {
    let n = 0;
    for (let X = -r; X <= r; X++)
      for (let Y = -r; Y <= r; Y++) {
        if (X * X + Y * Y > r * r + 0.5) continue;
        const a = at(x + X, y + Y), q = B[a];
        if (!a || q.h > 3 || q.fl || a === ID.truhe || q.rs === 'tnt') continue;
        um.setze(x + X, y + Y, 0);
        n++;
      }
    return n;
  }
  /* Setzlinge und Weizen wachsen: je Spieler ab und zu eine Spalte in der Nähe ansehen */
  function wachse(dt, ps) {
    for (const p of ps)
      if (Math.random() < dt * 2) {
        const x = Math.floor(p.x + rnd(-30, 30)), y = dach(x) - 1;
        reif(x, y, 0.35);
      }
  }
  function reif(x, y, chance = 1) {
    const n = at(x, y), hz = KEIM.indexOf(n);
    if (B[n] && B[n].reift) {
      if (Math.random() > chance) return false;
      um.setze(x, y, B[n].reift);
      return true;
    }
    if (hz < 0 || Math.random() > chance) return false;
    um.setze(x, y, 0);
    baum(hz, x, y + 1, Math.random(), (X, Y, m, frei) => {
      if (!frei || !at(X, Y)) if (!solid(X, Y) || B[at(X, Y)].halb) um.setze(X, Y, m);
    });
    g.gewachsen = (g.gewachsen || 0) + 1;
    return true;
  }

  /* ---------- Tiere und Monster ---------- */
  const neuTier = (typ, x, y) => ({
    id: (g.cn = (g.cn || 0) + 1), typ, x, y, vx: 0, vy: 0, hp: MOB[typ].hp, j: rnd(0.4, 1.4), p: rnd(0, 9),
    f: Math.random() < 0.5 ? -1 : 1, hit: 0, zorn: 0, alter: 0,
  });
  /* Bei welchem Bauwerk die Stelle liegt */
  function ortBei(x, y) {
    if (x > ENDM) {
      const c = endstadt(Math.floor((x - ENDX - 60) / STADT));
      return c && x >= c[0] - 1 && x < c[0] + 16 && y <= c[1] && y > c[1] - 30 ? 'endstadt' : '';
    }
    const f = feste(Math.floor((x - 500) / FEST));
    if (f && x >= f[0] && x < f[0] + 72 && y <= f[1] && y > f[1] - 13) return 'feste';
    if (y > 92) {
      const i = Math.floor(x / UW), j = Math.floor((y - 96) / UH);
      for (let a = i - 1; a <= i; a++)
        for (let c = Math.max(0, j - 1); c <= Math.min(3, j + 1); c++) {
          const w = wasUnten(a, c);
          if (w && x >= w[1] - 1 && x <= w[1] + w[3] && y <= w[2] + 1 && y > w[2] - w[4] - 1) return w[0];
        }
      return '';
    }
    const w = bauwerk(Math.floor(x / SW));
    return w && x >= w[1] - 4 && x < w[1] + w[2] + 4 && Math.abs(y - hoehe(w[1] + (w[2] >> 1))) < 34 ? w[0] : '';
  }
  /* Sucht für einen Spieler eine Stelle, die er gerade nicht ansieht, und ein Tier, das dort hinpasst */
  function erscheine(p) {
    const nahe = g.crit.filter(
        e => Math.abs(e.x - p.x) < 44 && !MOB[e.typ].gesch && !MOB[e.typ].boss && !MOB[e.typ].ding
      ),
      x = Math.floor(p.x + (Math.random() < 0.5 ? -1 : 1) * rnd(13, 30)),
      frei = g.mode === 'kreativ',
      ende = x > ENDM,
      tief = !ende && p.y > dach(Math.floor(p.x)) + 2;
    let y, wo;
    if (!stueck(cxVon(x))) return;
    if (tief) {
      y = Math.floor(p.y + rnd(-9, 9));
      for (let i = 0; i < 8 && !solid(x, y + 1); i++) y++;
      if (y >= WY - 3 || at(x, y) || !solid(x, y + 1)) return;
      wo = y > GLUT + 3 ? 'glut' : y > dach(x) ? 'hoehle' : null;
    } else {
      y = dach(x) - 1;
      if (y > WY - 5) return;
      wo = ende ? 'ende' : fluessig(x, y) === ID.wasser ? 'wasser' : at(x, y) && !B[at(x, y)].soft ? null : 'wiese';
      if (wo === 'wasser') {
        while (y > 1 && fluessig(x, y - 1)) y--;
        y += Math.floor(Math.random() * (dach(x) - y));
      }
    }
    if (!wo || y < 2) return;
    const l = hell(x, y), nacht = l < 0.3;
    if (wo === 'wiese' && nacht) wo = 'nacht';
    const q = biom(x, y),
      ort = ortBei(x, y),
      böse = nahe.filter(e => MOB[e.typ].feind === 1).length,
      liebe = nahe.length - böse,
      L = [];
    for (const k in MOB) {
      const M = MOB[k];
      if (M.feind === 1 ? frei || böse >= 6 : liebe >= 6) continue;
      if (M.ort) {
        if (M.ort.includes(ort) && (M.art !== 'schwimm' || wo === 'wasser'))
          for (let i = 0; i < M.g * 3; i++) L.push(k);
        continue;
      }
      if (M.wo === 'nie' || (M.bi && !M.bi.includes(q))) continue;
      if (
        (M.wo === wo && (wo !== 'hoehle' || nacht || (M.bi && !M.feind)) && (!M.dunkel || nacht)) ||
        (M.wo === 'nacht' && wo === 'hoehle' && nacht && k !== 'enderman' && k !== 'phantom' && !M.bi) ||
        (k === 'enderman' && (ende || q === 23))
      )
        for (let i = 0; i < M.g; i++) L.push(k);
    }
    if (!L.length) return;
    const typ = pick(L), M = MOB[typ];
    // ins Haus, nicht aufs Dach
    if (M.ort && (wo === 'wiese' || wo === 'nacht' || ende)) {
      y = ende
        ? endstadt(Math.floor((x - ENDX - 60) / STADT))[1] - 1 - 7 * Math.floor(Math.random() * 4)
        : hoehe(x) - 1 - (ort === 'anwesen' ? 6 * Math.floor(Math.random() * 3) : 0);
      for (let i = 0; i < 8 && hits(x + 0.5, y + 0.99, M.w, M.h, 1); i++) y--;
    }
    if (hits(x + 0.5, y + 0.99, M.w, M.h, 1)) return;
    const n = M.feind || M.bi === undefined ? 1 : 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++)
      if (!hits(x + 0.5 + i * 0.3, y + 0.99, M.w, M.h, 1)) g.crit.push(neuTier(typ, x + 0.5 + i * 0.3, y + 0.99));
  }
  /* Monsterspawner: Was darin sitzt, ergibt sich aus dem Ort. Er arbeitet, solange jemand in der Nähe ist. Eine Fackel
     daneben hält ihn auf, außer in der Unterwelt und in Prüfkammern. */
  function kaefigArt(x, y) {
    const o = ortBei(x, y), z = misch(g.s + 80, x, y);
    return o === 'festung'
      ? 'lohe'
      : o === 'bastion'
        ? 'magmawuerfel'
        : o === 'mine'
          ? 'hoehlenspinne'
          : o === 'feste'
            ? 'silberfisch'
            : o === 'kammer'
              ? los(['brise', 'brise', 'zombie', 'skelett'], z)
              : o === 'anwesen'
                ? 'spinne'
                : x > ENDM
                  ? 'endermite'
                  : los(['zombie', 'zombie', 'skelett', 'spinne'], z);
  }
  function kaefige(dt, ps) {
    if (g.mode === 'kreativ' || (g.kz = (g.kz || 0) - dt) > 0) return;
    g.kz = 1;
    const da = new Set();
    for (const p of ps)
      for (let c = cxVon(p.x) - 1; c <= cxVon(p.x) + 1; c++) {
        const s = !da.has(c) && g.ch.get(c);
        da.add(c);
        if (s)
          for (const q of s.kaefig) {
            const [x, y] = q;
            if (!ps.some(o => Math.hypot(o.x - x, o.y - y) < 16)) continue;
            q[2] = (q[2] === undefined ? rnd(1, 5) : q[2]) - 1;
            if (q[2] > 0) continue;
            q[2] = rnd(9, 24);
            const typ = kaefigArt(x, y),
              M = MOB[typ],
              egal = M.wo === 'glut' || typ === 'brise' || typ === 'silberfisch';
            if (g.crit.filter(e => e.typ === typ && Math.abs(e.x - x) < 9 && Math.abs(e.y - y) < 9).length >= 5)
              continue;
            for (let i = 0, n = 2 + Math.floor(Math.random() * 3); i < n * 3 && n; i++) {
              const X = x + Math.floor(rnd(-4, 5)), Y = y + Math.floor(rnd(-1, 2));
              if (
                hits(X + 0.5, Y + 0.99, M.w, M.h, 1) ||
                (!solid(X, Y + 1) && M.art !== 'flug') ||
                (!egal && hell(X, Y) > 0.3)
              )
                continue;
              g.crit.push(neuTier(typ, X + 0.5, Y + 0.99));
              n--;
            }
            ton('kaefig', x, y);
          }
      }
  }

  /* ---------- Der Enderdrache ----------
     Er kreist über der Insel, speit Feuer, stürzt sich herab und setzt sich, sobald alle Kristalle zerstört sind, immer
     wieder auf das Portal. g.dr: so oft wurde er besiegt.
     shortcut: Ist niemand mehr im Ende, fängt der Kampf beim nächsten Besuch von vorn an; Leben und Kristalle
     mitsichern, falls das stört */
  function endeWache(ps) {
    if (
      !ps.some(p => p.x > ENDM && Math.abs(p.x - ENDX) < 190) ||
      (g.dr && !g.neuD) ||
      g.crit.some(e => e.typ === 'drache')
    )
      return;
    g.crit = g.crit.filter(e => e.typ !== 'kristallE');
    g.crit.push(neuTier('drache', ENDX + 50, EY - 24));
    for (let i = 0; i < TURM.length; i++) {
      const t = turm(i);
      g.crit.push(neuTier('kristallE', t.x + 0.5, endBoden(t.x) - t.h));
    }
  }
  function drache(e, dt, ps, neu) {
    const p = ps.reduce((a, c) => (Math.abs(c.x - ENDX) < Math.abs(a.x - ENDX) ? c : a)),
      kr = g.crit.filter(q => q.typ === 'kristallE' && !q.weg),
      wut = e.hp < 100 ? 1.3 : 1;
    e.b = 1;
    e.z = e.z || 0;
    e.zt = (e.zt === undefined ? 5 : e.zt) - dt;
    e.a = (e.a || 0) + dt * 0.34 * wut;
    let x = ENDX, y = EY - 4.4, v = 9 * wut;
    if (kr.some(k => dist(k, e) < 48)) e.hp = Math.min(MOB.drache.hp, e.hp + dt * 2);
    const speie = (was, streu) => {
      const M = MOB[was],
        q = neuTier(was, e.x + e.f * 2.6, e.y - 1),
        dx = p.x - q.x,
        dy = p.y - 1 - q.y,
        d = Math.hypot(dx, dy) || 1;
      q.vx = (dx / d) * M.v + rnd(-streu, streu);
      q.vy = (dy / d) * M.v + rnd(-streu, streu);
      neu.push(q);
    };
    if (e.z === 0) {
      x = ENDX + Math.cos(e.a) * 62;
      y = EY - 19 + Math.sin(e.a * 2) * 7;
      if (e.zt <= 0) {
        const r = Math.random();
        if (!kr.length && r < 0.5) {
          e.z = 2;
          e.zt = 12;
        } else if (r < 0.72) {
          speie('drachenfeuer', 0);
          e.zt = rnd(2.4, 5) / wut;
        } else {
          e.z = 1;
          e.zt = 4.5;
        }
      }
    } else if (e.z === 1) {
      x = p.x;
      y = p.y - 0.4;
      v = 13 * wut;
      if (e.zt <= 0 || Math.hypot(p.x - e.x, p.y - e.y) < 2) {
        e.z = 0;
        e.zt = rnd(3.5, 7);
      }
    } else if (e.z === 2) {
      if (Math.hypot(x - e.x, y - e.y) < 1.6 || e.zt <= 0) {
        e.z = 3;
        e.zt = 8.5;
      }
    } else {
      v = 3;
      e.f = p.x > e.x ? 1 : -1;
      if (e.zt < 7 && (e.s = (e.s || 0) - dt) <= 0) {
        e.s = 0.26;
        speie('atem', 1.4);
      }
      if (e.zt <= 0) {
        e.z = 0;
        e.zt = rnd(5, 9);
      }
    }
    const dx = x - e.x, dy = y - e.y, d = Math.hypot(dx, dy) || 1, n = Math.min(1, dt * 2);
    e.vx = lerp(e.vx, (dx / d) * Math.min(v, d * 2), n);
    e.vy = lerp(e.vy, (dy / d) * Math.min(v, d * 2), n);
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    if (Math.abs(e.vx) > 0.8 && e.z !== 3) e.f = Math.sign(e.vx);
  }
  // die zwei Seiten des Transitportals
  const FERN = () => {
      let x = ENDX + 400;
      while (!insel(x) || !insel(x + 2)) x++;
      return x + 1;
    },
    NAHT = ENDX + 92;
  function drachentot() {
    g.dr++;
    g.neuD = false;
    g.dirty = true;
    for (const q of [-2, -1, 1, 2]) um.setze(ENDX + q, EY - 1, ID.endportal);
    if (g.dr > 1) return;
    um.setze(ENDX, EY - 5, ID.drachenei);
    um.setze(NAHT, endBoden(NAHT) - 1, ID.transit);
    const x = FERN();
    um.setze(x, insel(x)[0] - 1, ID.transit);
  }
  /* Vier Kristalle sind viel verlangt: Einer am Portal ruft den Drachen zurück */
  const beschwoere = x => {
    if (!(x > ENDM) || Math.abs(x - ENDX) > 7 || !g.dr || g.neuD || g.crit.some(e => e.typ === 'drache')) return false;
    g.neuD = true;
    return true;
  };
  /* Ein Auge in den Rahmen. Sind alle fünf drin, geht das Portal auf. */
  function setzeAuge(x, y) {
    if (at(x, y) !== ID.rahmen) return false;
    um.setze(x, y, ID.rahmen1);
    ton('auge', x, y);
    const l = portalVoll(x, y);
    if (l !== null) {
      for (const q of [1, 2, 3]) um.setze(l + q, y - 1, ID.endportal);
      ton('portalauf', l + 2, y);
    }
    return true;
  }
  /* Wohin ein Portal an dieser Stelle führt: [x, y], 'heim' oder null */
  function reise(x, y) {
    const X = Math.floor(x), n = [at(X, Math.floor(y - 0.5)), at(X, Math.floor(y - 1.4))];
    if (n.includes(ID.endportal)) return x > ENDM ? 'heim' : [ENDX - 97.5, endBoden(ENDX - 98) - 0.01];
    if (!n.includes(ID.transit)) return null;
    const f = FERN(), z = x < ENDX + 200 ? f + 1.5 : NAHT - 1.5;
    return [z, (x < ENDX + 200 ? insel(Math.floor(z))[0] : endBoden(Math.floor(z))) - 0.01];
  }
  /* ps sind alle Spieler der Welt, online rechnet das der Server. um.sag sagt Bescheid: knall x y r, wenn ein Creeper
     hochgeht */
  const SCHWERE = { feuerball: 0, schall: 0, trank: 9, schwebe: 0, strahl: 0, wind: 0, drachenfeuer: 0, atem: 2 };
  function critters(dt, ps) {
    for (const p of ps) if (Math.random() < dt * 0.7) erscheine(p);
    endeWache(ps);
    kaefige(dt, ps);
    const neu = [];
    for (const e of g.crit) {
      const M = MOB[e.typ],
        p = ps.reduce((a, c) => (dist(c, e) < dist(a, e) ? c : a));
      e.p += dt;
      e.hit -= dt;
      e.alter += dt;
      e.kb = (e.kb || 0) - dt;
      e.zorn -= dt;
      const dx = p.x - e.x, dy = p.y - 1 - (e.y - M.h / 2), d = Math.hypot(dx, dy);
      if (M.gesch) {
        const G = SCHWERE[e.typ];
        e.vy += (G === undefined ? 5 : G) * dt;
        if (e.typ === 'schwebe') {
          const q = Math.hypot(dx, dy + 0.3) || 1;
          e.vx = lerp(e.vx, (dx / q) * M.v, dt * 2);
          e.vy = lerp(e.vy, ((dy + 0.3) / q) * M.v, dt * 2);
        }
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        const X = Math.floor(e.x), Y = Math.floor(e.y - 0.1);
        if ((solid(X, Y) && !B[at(X, Y)].halb) || e.alter > (e.typ === 'atem' ? 1.6 : 4)) e.weg = 1;
        if (e.von) {
          const z = g.crit.find(q => {
            const N = MOB[q.typ];
            return !N.gesch && !N.ding && Math.abs(q.x - e.x) < N.w + 0.15 && e.y < q.y && e.y > q.y - N.h;
          });
          if (z) {
            e.weg = 1;
            z.hp -= 2;
            z.hit = 0.15;
            z.zorn = 5;
            if (z.hp <= 0 && !MOB[z.typ].boss) z.weg = 1;
          }
        }
        continue;
      }
      if (M.art === 'drache') {
        drache(e, dt, ps, neu);
        continue;
      }
      if (M.art === 'fest' && !M.schuss) continue;
      if (e.brennt > 0) {
        e.brennt -= dt;
        e.hp = Math.max(0.5, e.hp - dt);
      }
      const boese = g.mode !== 'kreativ' && (M.feind === 1 || e.zorn > 0) && d < (M.boss ? 40 : e.zorn > 0 ? 22 : 13),
        nass = fluessig(Math.floor(e.x), Math.floor(e.y - 0.3)),
        flucht = !M.feind && e.zorn > 0,
        // wer schon beim Spieler steht, bleibt stehen, sonst dreht er sich in jedem Bild um
        da = boese && Math.abs(dx) < 0.25;
      if ((boese || flucht) && !da) e.f = dx > 0 === boese ? 1 : -1;
      if (e.typ === 'eisengolem' && (e.s = (e.s || 0) - dt) <= 0) {
        const z = g.crit.find(
          q => MOB[q.typ].feind === 1 && !MOB[q.typ].boss && Math.abs(q.x - e.x) < 2.4 && Math.abs(q.y - e.y) < 2
        );
        if (z) {
          e.s = 1.2;
          z.hp -= 7;
          z.vy = -9;
          z.kb = 0.4;
          z.hit = 0.15;
          if (z.hp <= 0) z.weg = 1;
        }
      }
      e.b = boese ? 1 : 0;
      if ((e.j -= dt) <= 0 && !boese) {
        e.j = rnd(1.2, 4);
        e.r = pick([-1, 0, 0, 1]);
        if (e.r) e.f = e.r;
      }
      const w = da ? 0 : boese || flucht ? e.f : e.r || 0, schnell = flucht ? 1.7 : boese ? 1 : 0.6;
      const zg_ = nass ? zug(Math.floor(e.x), Math.floor(e.y - 0.3)) : 0;
      if (M.art === 'fest') {
        e.vx = e.vy = 0;
        e.gr = true;
      } else if (M.art === 'flug') {
        const zy = boese ? p.y - (M.schuss ? 4 : 1.4) : e.y + Math.sin(e.p * 2) * 1.2;
        e.vx = lerp(e.vx, (M.schuss && boese && Math.abs(dx) < 5 ? -w * 0.4 : w || e.f * 0.6) * M.v, dt * 3);
        if (e.kb <= 0)
          e.vy = lerp(
            e.vy,
            clamp((zy - e.y) * 1.5, -3, 3) + (solid(Math.floor(e.x), Math.floor(e.y + 0.6)) ? -2 : 0),
            dt * 3
          );
        // umdrehen nur, wer noch auf die Wand zufliegt: Der Schwung hält länger an als ein Bild
        if (e.wall && !boese && !flucht && e.vx * e.f > 0) e.f = e.r = -e.f;
      } else if (M.art === 'schwimm') {
        if (nass) {
          e.vx = lerp(e.vx, w * M.v * schnell || e.f * 0.5, dt * 3);
          e.vy = lerp(e.vy, boese ? clamp(dy, -2, 2) : Math.sin(e.p) * 0.5, dt * 3);
          if (!fluessig(Math.floor(e.x), Math.floor(e.y - M.h)) && e.vy < 0) e.vy = 0.6;
          if (e.wall && !boese && !flucht && e.vx * e.f > 0) e.r = e.f = -e.f;
        } else {
          e.vy = Math.min(16, e.vy + 26 * dt);
          if (e.gr && Math.random() < dt * 3) {
            e.vy = -4;
            e.vx = rnd(-2, 2);
          }
        }
      } else {
        e.vy = Math.min(16, e.vy + 26 * dt);
        if (nass) e.vy = Math.max(-2.4, e.vy - 44 * dt);
        if (e.kb <= 0) {
          if (M.art === 'huepf') {
            if (e.gr) {
              e.vx *= 0.8;
              if ((e.sp2 = (e.sp2 || 0.5) - dt) <= 0 && (w || M.feind)) {
                e.sp2 = rnd(0.6, 1.3);
                e.vy = -7.4;
                e.vx = (w || pick([-1, 1])) * M.v;
              }
            }
          } else {
            e.vx = lerp(e.vx, (e.zu > 0 ? 0 : w) * M.v * schnell, Math.min(1, dt * 8));
            if (e.wall && w) {
              if (M.klettert && boese) e.vy = -4;
              else if (e.gr) e.vy = -8.6;
              else if (!boese && Math.random() < dt * 2) e.f = e.r = -e.f;
            }
            // Wer ihn ansieht, hält ihn auf
            if (e.typ === 'knarz' && boese && (p.f || 1) === Math.sign(e.x - p.x)) e.vx = 0;
            /* Friedliche laufen nicht über Kanten */
            if (
              !boese &&
              e.gr &&
              w &&
              !solid(Math.floor(e.x + w * 0.7), Math.floor(e.y + 0.5)) &&
              !solid(Math.floor(e.x + w * 0.7), Math.floor(e.y + 1.5)) &&
              !solid(Math.floor(e.x + w * 0.7), Math.floor(e.y + 2.5))
            ) {
              e.vx = 0;
              e.r = e.f = -e.f;
            }
          }
        }
        if (e.typ === 'enderman' && boese && d > 6 && Math.random() < dt * 0.5) {
          const X = Math.floor(p.x + rnd(-4, 4)), Y = dach(X);
          if (Math.abs(Y - p.y) < 8 && !hits(X + 0.5, Y - 0.01, M.w, M.h, 1)) {
            e.x = X + 0.5;
            e.y = Y - 0.01;
          }
        }
      }
      if (
        M.schuss &&
        boese &&
        d < 14 &&
        (M.art !== 'schwimm' || nass) &&
        (e.s = (e.s === undefined ? 1.2 : e.s) - dt) <= 0
      ) {
        e.s = M.boss ? 3.2 : rnd(1.8, 2.8);
        const G = MOB[M.schuss],
          q = neuTier(M.schuss, e.x + Math.sign(dx) * 0.3, e.y - M.h * 0.7),
          L = Math.hypot(dx, p.y - 1 - q.y) || 1;
        q.vx = (dx / L) * G.v;
        q.vy =
          ((p.y - 1 - q.y) / L) * G.v -
          (M.schuss === 'pfeil' || M.schuss === 'spucke' ? (0.6 * L) / 4 : M.schuss === 'trank' ? L * 0.6 : 0);
        neu.push(q);
      }
      if (M.knall && boese) {
        if (d < 2.4 && !(e.zu > 0)) e.zu = 1.3;
        if (e.zu > 0) {
          e.zu -= dt;
          if (d > 4.5) e.zu = 0;
          else if (e.zu <= 0) {
            e.weg = 1;
            um.sag('knall', e.x, e.y - 0.8, 2);
          }
        }
      }
      if (M.boss && boese && e.gr && Math.random() < dt * 0.4) e.vy = -11;
      if (fluessig(Math.floor(e.x), Math.floor(e.y - 0.3)) === ID.lava && M.wo !== 'glut' && !M.boss) e.weg = 1;
      if (zg_) e.vx += zg_ * dt * 9;
      body(e, dt, M.w, M.h, M.art !== 'flug');
    }
    g.crit.push(...neu);
    /* Weg ist, wer weit weg ist. Monster der Nacht verschwinden im Hellen. */
    g.crit = g.crit.filter(e => {
      const M = MOB[e.typ];
      return (
        !e.weg &&
        e.y < WY + 4 &&
        ps.some(
          p =>
            Math.abs(e.x - p.x) < (e.typ === 'drache' || M.ding ? 260 : M.boss ? 90 : 46) &&
            Math.abs(e.y - p.y) < (M.ding || M.boss ? 200 : 60)
        ) &&
        !(
          M.feind === 1 &&
          !M.boss &&
          M.wo !== 'glut' &&
          M.wo !== 'wasser' &&
          M.wo !== 'ende' &&
          !M.ort &&
          Math.random() < dt * 0.5 &&
          hell(Math.floor(e.x), Math.max(0, Math.floor(e.y - 0.5))) > 0.75
        )
      );
    });
  }
  /* st: Stufe des Schwerts, z: seine Verzauberungen. Wahr, wenn das Tier besiegt ist */
  function treffer(e, p, st, z = {}) {
    const M = MOB[e.typ];
    e.hp -= HAUT[st] + (z.schaerfe ? z.schaerfe * 0.7 + 0.3 : 0);
    e.hit = 0.15;
    e.zorn = M.feind ? 12 : 5;
    if (z.verbrennung && !M.ding) e.brennt = z.verbrennung * 3;
    if (!M.boss && !M.ding && M.art !== 'fest') {
      e.vx = Math.sign(e.x - p.x) * 6 * (1 + (z.rueckstoss || 0) * 0.6);
      e.vy = -4.5;
      e.kb = 0.25 + (z.rueckstoss || 0) * 0.1;
    }
    if (e.typ === 'wolf' || e.typ === 'zpiglin' || e.typ === 'piglin')
      for (const o of g.crit) if (o.typ === e.typ) o.zorn = 12;
    if (e.hp > 0) return false;
    g.crit = g.crit.filter(q => q !== e);
    if (e.typ === 'kristallE') {
      um.sag('knall', e.x, e.y - 0.6, 3);
      const d = g.crit.find(q => q.typ === 'drache');
      if (d && dist(d, e) < 60) d.hp = Math.max(1, d.hp - 10);
    }
    if (e.typ === 'drache') drachentot();
    return true;
  }
  /* Mit Schwungkraft trifft der Hieb auch die Nachbarn */
  const mitGetroffen = (e, z) =>
    z.schwung
      ? g.crit.filter(
          q =>
            q !== e &&
            !MOB[q.typ].gesch &&
            !MOB[q.typ].boss &&
            !MOB[q.typ].ding &&
            Math.abs(q.x - e.x) < 1 + z.schwung * 0.6 &&
            Math.abs(q.y - e.y) < 1.5
        )
      : [];
  const tierBeute = (typ, pl = 0) =>
    MOB[typ].d
      .map(([n, max]) => [
        n,
        MOB[typ].boss
          ? max
          : B[n].t[0] === 'kopf_'
            ? Math.random() < 0.04 + pl * 0.02
              ? 1
              : 0
            : Math.floor(Math.random() * (max + 1 + pl)),
      ])
      .filter(q => q[1] > 0);
  /* Der Altar ruft den Wächter, aber nur in der Unterwelt und nur einen */
  const rufe = (x, y) => {
    if (y < GLUT || g.crit.some(e => e.typ === 'waechter')) return false;
    const e = neuTier('waechter', x + 0.5, y + 0.99);
    for (let i = 0; i < 6 && hits(e.x, e.y, 0.7, 2.8, 1); i++) e.y--;
    g.crit.push(e);
    return true;
  };
  const setzbar = n => n > 0 && n < ANZ && !B[n].nie,
    legbar = n => n > 0 && n < ANZ && (!B[n].nie || !!B[n].legt),
    dingVon = n => {
      const q = B[n];
      return n === ID.leitung
        ? ID.redstone
        : n === ID.wasser
          ? ID.wassereimer
          : n === ID.lava
            ? ID.lavaeimer
            : n === ID.beeren
              ? ID.beere
              : q.zu || PFLANZT.get(n) || n;
    },
    PFLANZT = new Map(
      Object.values(ID)
        .filter(n => B[n] && B[n].pflanzt)
        .map(n => [ID[B[n].pflanzt], n])
    );

  /* ---------- Zählen für Erfolge und Bestenliste, auf der Seite und auf dem Server gleich ---------- */
  const SORTE = { [ID.kohle]: 'kohle', [ID.eisenerz]: 'eisen', [ID.kristall]: 'kristall', [ID.diamant]: 'diamant' };
  for (const n of STAMM) SORTE[n] = 'holz';
  const zneu = () => ({
    abgebaut: 0, gebaut: 0, holz: 0, kohle: 0, eisen: 0, kristall: 0, diamant: 0, schleim: 0, besiegt: 0, tiere: 0,
    waechter: 0, truhen: 0, tiefe: 0, weg: 0, bio: 0, bio2: 0, arten: 0, werk: 0, ernte: 0, tiere2: 0,
  });
  /* Sammlungen: je 31 Nummern passen in eine Zahl */
  const merkt = (z, k, i) => {
      if (i >= 0) z[i < 31 ? k : k + '2'] |= 1 << (i % 31);
    },
    kennt = (z, k, i) => !!((z[i < 31 ? k : k + '2'] || 0) & (1 << (i % 31)));
  const zBlock = (z, n, l) => {
    z.abgebaut++;
    if (n === ID.truhe) z.truhen++;
    if ([ID.weizenReif, ID.karotteR, ID.kartoffelR, ID.ruebeR].includes(n)) z.ernte++;
    for (const [d, k] of l) if (SORTE[d]) z[SORTE[d]] += k;
  };
  const zTier = (z, typ) => {
    const M = MOB[typ];
    if (M.ding) return;
    merkt(z, 'tiere', M.m);
    if (M.feind === 1) z.besiegt++;
    if (typ === 'schleim') z.schleim++;
    if (typ === 'waechter') z.waechter++;
  };

  if (typeof SPRACHE !== 'undefined') {
    for (const x of [...B, ...Object.values(GR), ...Object.values(MOB), ...BIOM, ...Object.values(VZ)])
      if (x) SPRACHE.dazu(x.n, x.e);
    for (const r of REZ) if (r.w) SPRACHE.dazu(r.name, r.en);
  }
  return {
    TAG,
    CW,
    WY,
    SEE,
    BODEN,
    TIEF,
    GLUT,
    REACH,
    WEIT,
    ALTY,
    B,
    ID,
    ANZ,
    IT,
    FARBE,
    HOLZ,
    STAMM,
    LAUB,
    BRETT,
    KEIM,
    ZAUN,
    GR,
    REZ,
    WZ,
    SP,
    wzName,
    MOB,
    BIOM,
    HOELLE,
    misch,
    hoehe,
    biom,
    biomBei,
    bauwerk,
    hoelle,
    wasUnten,
    naechsteFeste,
    neueWelt,
    altesLand,
    hausWeg,
    landVon,
    zweite,
    eingang,
    ENDX,
    ENDM,
    EY,
    GRENZE,
    um,
    gang,
    bediene,
    gerichtet,
    legbar,
    dingVon,
    zug,
    nachgiebig,
    stueck,
    raeume,
    cxVon,
    at,
    set,
    solid,
    fest,
    fluessig,
    oben,
    dach,
    pack,
    entpack,
    alsText,
    ausText,
    alteWelt,
    altText,
    uebernimm,
    licht,
    lum,
    hell,
    sun,
    hits,
    body,
    steht,
    tabu,
    dauer,
    passt,
    abbau,
    sprenge,
    wachse,
    reif,
    neuTier,
    critters,
    ortBei,
    kaefigArt,
    beschwoere,
    setzeAuge,
    reise,
    mitGetroffen,
    VZ,
    ROEM,
    xpBis,
    xpBlock,
    xpTier,
    angebote,
    vzVon,
    regaleUm,
    merkt,
    kennt,
    treffer,
    tierBeute,
    beute,
    rufe,
    setzbar,
    zneu,
    zBlock,
    zTier,
    get g() {
      return g;
    },
    set g(v) {
      g = v;
      zg = null;
    },
  };
})();
