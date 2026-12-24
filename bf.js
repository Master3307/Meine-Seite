'use strict';
/* Battlefront-Welt: „Stellung halten“. Geschützstellung gegen Drohnenwellen, mit Hitze, EMP, Railgun und
   Verbesserungen.
   Allein rechnet der Browser alles. Im Koop rechnet der Server mit denselben Regeln, der Browser zeigt, was er meldet.
   */
GAMES.bf = (() => {
  const F = '"Michroma",system-ui,sans-serif',
    LV = [
      { n: 'Rekrut', v: 0.82, d: 0.7, m: 1 }, { n: 'Veteran', v: 1, d: 1, m: 1.5 },
      { n: 'Elite', v: 1.25, d: 1.35, m: 2 },
    ];
  /* KW, KH: feste Spielwelt für Tages-Einsatz und Koop, damit alle Geräte dasselbe Feld haben.
     LAG: so weit schaut der Server für späte Schüsse zurück. BLICK: so viel später zeigt der Browser im Koop die Welt.
     Obergrenzen je Spiel: Gegner, feindliche Schüsse, eigene Kugeln je Geschütz, Schüsse pro Sekunde. SCHUTZ: Reichweite
     eines Schildträgers.
     STEIL: so weit dreht ein Rohr zur Seite, fast waagerecht. RAND: so weit fliegen eigene Kugeln links und rechts über
     die Spielwelt hinaus, weiter draußen ist kein Gegner. */
  const KW = 640,
    KH = 520,
    TAGW = 10,
    RAIL = 1.2,
    RAILCD = 5,
    LAG = 0.35,
    BLICK = 0.12,
    MAXEN = 70,
    MAXFOE = 120,
    MAXMY = 60,
    TEMPO = 18,
    SCHUTZ = 140,
    STEIL = 1.52,
    RAND = 140;
  /* W,H: Spielwelt. VW,VH: sichtbare Fläche. ox,oy: wo die Spielwelt darin liegt (nur bei fester Welt nicht null). */
  // rail: Railgun wird gerade bedient
  let W = 800,
    H = 520,
    VW = 800,
    VH = 520,
    ox = 0,
    oy = 0,
    k = 1,
    fest = false,
    fx = [],
    tx = [],
    g = null,
    aim = { x: 400, y: 200 },
    t = 0,
    shake = 0,
    fire = false,
    demoT = 0,
    stumm = false,
    funk = null,
    on = null,
    REW = null,
    kettig = false,
    rail = null;

  /* ---------- Zufall mit festem Startwert: gleiche Zahl, gleiche Folge ---------- */
  /* So bekommt im Tages-Einsatz jeder dieselben Wellen. Nur fürs Aussehen bleibt es bei Math.random. */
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
  const misch = (...a) => {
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
  };
  const frisch = () => Math.floor(Math.random() * 2147483647);

  /* ---------- Gegner. Die Bilder dazu stehen in bfbild.js, hier nur, was die Regeln brauchen. ---------- */
  // neue Arten nur hinten anhängen: die Nummer steht in den Nachrichten
  const CORE = [[-128, 12], [4, 22], [132, 10]],
    HANGAR = [[-92, 30], [96, 28]],
    ARTEN = [
      'scout', 'fighter', 'bomber', 'schild', 'sturz', 'tarn', 'teiler', 'boss', 'kreuzer', 'schwarm', 'heiler',
      'sniper', 'mine', 'leger', 'koloss', 'stoerer', 'koenigin', 'festung',
    ];
  const GROSS = new Set(['boss', 'kreuzer', 'koenigin', 'festung']),
    gross = e => GROSS.has(e.type);
  /* Grundwerte je Art: Leben bei Welle n, Punkte, Name, Größe */
  const ART = {
    scout: [n => 1 + Math.floor(n / 5), 25, 'Späher', 36],
    fighter: [n => 3 + Math.floor(n * 0.5), 60, 'Jäger', 42],
    bomber: [n => 10 + Math.round(n * 1.5), 140, 'Lastkahn', 62],
    schild: [n => 6 + Math.round(n * 0.6), 120, 'Schildträger', 44],
    sturz: [n => 2 + Math.floor(n * 0.2), 80, 'Sturzflieger', 30],
    tarn: [n => 3 + Math.floor(n * 0.3), 90, 'Tarndrohne', 38],
    teiler: [n => 5 + Math.round(n * 0.4), 70, 'Teiler', 50],
    boss: [() => 1, 1400, 'Träger', 200],
    kreuzer: [n => 44 + Math.round(n * 4), 3500, 'Schlachtkreuzer', 230],
    schwarm: [n => (n < 14 ? 1 : 2), 12, 'Schwarmdrohne', 17],
    heiler: [n => 4 + Math.round(n * 0.45), 110, 'Reparaturdrohne', 34],
    sniper: [n => 4 + Math.round(n * 0.4), 130, 'Scharfschütze', 34],
    mine: [() => 1, 15, 'Mine', 15],
    leger: [n => 8 + Math.round(n * 0.9), 150, 'Minenleger', 48],
    koloss: [n => 10 + Math.round(n * 0.9), 260, 'Koloss', 64],
    stoerer: [n => 4 + Math.round(n * 0.4), 130, 'Störer', 34],
    koenigin: [n => 32 + Math.round(n * 3.8), 1700, 'Schwarmkönigin', 165],
    festung: [n => 38 + Math.round(n * 4.6), 4000, 'Sternfestung', 112],
  };
  const TIPP = {
    schild: 'Neu: Schildträger. Er schützt die Drohnen um sich herum. Schieß ihn zuerst ab.',
    sturz: 'Neu: Sturzflieger. Er stürzt sich auf den Schild. Hol ihn vorher runter.',
    tarn: 'Neu: Tarndrohne. Sie flimmert nur und zeigt sich kurz, wenn sie feuert.',
    teiler: 'Neu: Teiler. Abgeschossen zerfällt er in zwei Späher.',
    kreuzer: 'Schlachtkreuzer! Nur der wandernde Schwachpunkt nimmt Schaden.',
    schwarm: 'Neu: Schwarm. Klein, schnell und nie allein.',
    heiler: 'Neu: Reparaturdrohne. Sie flickt die anderen. Hol sie zuerst runter.',
    sniper: 'Neu: Scharfschütze. Triff ihn, während er zielt, dann bricht er ab.',
    leger: 'Neu: Minenleger. Seine Minen reißen auch Drohnen mit.',
    koloss: 'Neu: Koloss. Dicke Panzerung: Nur die Railgun geht richtig durch.',
    stoerer: 'Neu: Störer. Solange er fliegt, lädt kein EMP, und deine Fähigkeit ist blockiert.',
    koenigin: 'Schwarmkönigin! Triff sie, wenn die Brutkammer offen ist, und lass ihr keinen Schwarm zum Fressen.',
    festung: 'Sternfestung! Schieß Lücken in den Ring, dahinter liegt der Kern.',
  };
  const KAP = [null, ['Schild', '#8ff0ea', 'S'], ['Dreifachschuss', '#ffb27a', '3'], ['Zeitlupe', '#c7b3ff', 'Z']],
    EVT = {
      ion: ['Ionensturm', 'kein EMP in dieser Welle'], nebel: ['Nebel', 'oben ist die Sicht schlecht'],
      stein: ['Asteroidenschauer', 'schieß die Brocken ab'],
      blitz: ['Gewitter', 'abgeschossene Kugelblitze treffen auch Drohnen'],
      vulkan: ['Vulkanausbruch', 'Lavabomben zerplatzen in zwei kleine'],
      lawine: ['Lawine', 'Eis stürzt von den Hängen'], sand: ['Sandsturm', 'der Wind lenkt deine Schüsse ab'],
      beben: ['Erdbeben', 'dein Geschütz wackelt'],
      sonne: ['Sonneneruption', 'dein Rohr heizt schneller, dafür fallen Schilde und Tarnung aus'],
      tornado: ['Wirbelsturm', 'er verschluckt alle Schüsse und beschädigt Drohnen'],
      gravi: ['Gravitationswelle', 'die Zeit läuft mal langsam, mal normal'],
    };
  /* Brocken, die vom Himmel fallen: Schaden am Schild je Sorte. 0 Asteroid, 1 Kugelblitz, 2 Lavabombe, 3 Eis, 4 kleine
     Lavabombe, 5 Trümmer */
  const BROCKEN = [6, 8, 10, 6, 4, 8];

  /* ---------- Karten ----------
     Jede hat eine Eigenheit (kuehl, heiz, kap, pkt, regen, emp, rail: Faktoren), eigene Katastrophen (ev),
     Lieblingsgegner (vor) und Brocken (bro), die ab Welle broAb auch ohne Katastrophe fallen.
     Ab Welle 4 und ab Welle 8 beginnt ein neuer Akt: Dann verändert sich die Karte. */
  const KARTEN = [
    {
      id: 'frost', n: 'Frostkamm', k: 'das Rohr kühlt schneller', t: 'Eiskalt: Das Rohr kühlt 40 % schneller ab.',
      kuehl: 1.4, ev: ['lawine', 'lawine', 'nebel', 'ion', 'beben', 'stein'], vor: { teiler: 1.8, fighter: 1.15 },
      bro: 3, akt: ['Die Nacht bricht an: Polarlicht über dem Frostkamm', 'Der Gletscher bricht auf!'],
    },
    {
      id: 'duene', n: 'Dünenmeer', k: 'heißes Rohr, doppelt so viele Kapseln',
      t: 'Trocken und heiß: Das Rohr heizt 10 % schneller, dafür gibt es doppelt so viele Kapseln.', heiz: 1.1, kap: 2,
      ev: ['sand', 'sand', 'sonne', 'tornado', 'beben', 'stein'], vor: { leger: 2, schwarm: 1.7 }, bro: 5,
      akt: ['Die Sonnen gehen unter', 'Der Wind legt ein altes Wrack frei!'],
    },
    {
      id: 'glut', n: 'Glutschlund', k: '15 % mehr Punkte, aber Lavabomben',
      t: 'Riskant: 15 % mehr Punkte je Abschuss, aber der Vulkan wirft schon ab Welle 3 Lava.', pkt: 1.15,
      ev: ['vulkan', 'vulkan', 'beben', 'nebel', 'ion'], vor: { sturz: 1.8, bomber: 1.3 }, bro: 2, broAb: 3,
      akt: ['Der Vulkan erwacht', 'Lava überflutet das Tal!'],
    },
    {
      id: 'wald', n: 'Flüsterwald', k: 'der Schild erholt sich von selbst',
      t: 'Lebendig: Der Schild erholt sich langsam von selbst, aber Tarndrohnen lieben den Wald.', regen: 0.5,
      ev: ['nebel', 'nebel', 'blitz', 'tornado', 'ion'], vor: { tarn: 2.8, sniper: 1.6 }, bro: 5,
      akt: ['Es wird dunkel, und der Wald beginnt zu leuchten', 'Der Wald brennt!'],
    },
    {
      id: 'sturm', n: 'Sturmplattform', k: 'der EMP lädt schneller', t: 'Unter Strom: Der EMP lädt 25 % schneller.',
      emp: 0.75, ev: ['blitz', 'blitz', 'tornado', 'nebel', 'ion'], vor: { fighter: 1.3, sturz: 1.4 }, bro: 1,
      akt: ['Ein Sturm zieht auf', 'Die Nachbarplattform bricht zusammen!'],
    },
    {
      id: 'werft', n: 'Orbitalwerft', k: 'die Railgun lädt schneller',
      t: 'Schwerelos: Die Railgun lädt 30 % schneller nach.', rail: 0.7,
      ev: ['stein', 'stein', 'gravi', 'gravi', 'sonne', 'ion'], vor: { bomber: 1.4, sniper: 1.4 }, bro: 5,
      akt: ['Ein Dockarm bricht ab', 'Der Reaktor der Werft brennt!'],
    },
  ];
  const akt = w => (w < 4 ? 0 : w < 8 ? 1 : 2),
    fak = (i, n, sonst = 1) => {
      const v = (KARTEN[i] || KARTEN[0])[n];
      return v === undefined ? sonst : v;
    },
    kf = n => fak(g.karte, n);

  /* ---------- Fähigkeiten: Eine sucht man sich vor der Runde aus. cd: Sekunden bis zur nächsten, d: wie lange sie
     wirkt ---------- */
  const FAEH = [
    {
      id: 'raketen', n: 'Raketensalve', cd: 20, d: 1.4, t: 'Acht Raketen suchen sich ihre Ziele selbst.',
      icon: 'M12 2c3 3 4 7 4 11H8c0-4 1-8 4-11zM8 11l-4 5h4M16 11l4 5h-4M10 16l-1 5M14 16l1 5M12 7v.01',
    },
    {
      id: 'kuppel', n: 'Reflektor', cd: 26, d: 4.5,
      t: '4,5 Sekunden lang wirft der Schild alle Treffer auf die Drohnen zurück.',
      icon: 'M3 18a9 9 0 0 1 18 0M7 18a5 5 0 0 1 10 0M12 9V3M9 5l3-3 3 3',
    },
    {
      id: 'orbital', n: 'Orbitalschlag', cd: 26, d: 2, t: 'Ein Strahl aus dem All schlägt dort ein, wo du hinzielst.',
      icon: 'M8 2h8M10 2v13M14 2v13M4 19c2-3 5-4 8-4s6 1 8 4M7 21h10',
    },
    {
      id: 'drohnen', n: 'Geschützdrohnen', cd: 30, d: 9, t: 'Zwei eigene Drohnen kämpfen 9 Sekunden lang mit.',
      icon: 'M3 8h7M6.500 8v3M3 11h7l-1 4H4zM14 12h7M17.500 12v3M14 15h7l-1 4h-5z',
    },
    {
      id: 'zeit', n: 'Zeitblase', cd: 28, d: 0, t: '5 Sekunden lang laufen Gegner und ihre Schüsse viel langsamer.',
      icon: 'M12 3a9 9 0 1 0 .01 0M12 7v5l4 3',
    },
    {
      id: 'loch', n: 'Schwarzes Loch', cd: 32, d: 3.6, t: 'Zieht Drohnen zusammen und verschluckt feindliche Schüsse.',
      icon: 'M12 9a3 3 0 1 0 .01 0M12 3c6 0 9 4 9 8M12 21c-6 0-9-4-9-8M3 9c1-4 5-6 9-6M21 15c-1 4-5 6-9 6',
    },
  ];

  /* ---------- Spielstand: alles, was die Regeln brauchen, liegt in g. So kann der Server mehrere Spiele nebeneinander
     rechnen. ---------- */
  /* uhr: Spieluhr, für die Geschütze. tau: Uhr der Gegner, die läuft in der Zeitlupe langsamer. t: Zeit seit Beginn der
     Welle, auf der Uhr der Gegner. */
  const neuG = o => ({
    karte: 0, wind: 0, kup: 0, dop: 0, wirk: [], koenigin: 0, festung: 0, kat: 0, katM: 0, demo: false, koop: false,
    tages: false, fest: false, n: 1, lv: 1, seed: 1, tag: null, wave: 0, q: [], t: 0, tau: 0, uhr: 0, zeit: 0, rest: 0,
    tEnde: 0, boss: null, rueck: false,
    hp: 100, regen: fak(o && o.karte, 'regen', 0), slow: 1, empMax: 16 * fak(o && o.karte, 'emp'), emp: 0, schildK: 1,
    mods: {}, en: [], my: [], foe: [], kap: [], stein: [], tu: [], hilfe: null, hilfeDa: false, hilfeWeg: false,
    feldN: 0, notW: 0, ev: null, wt: 0, unb: 0, unbW: 0, zl: 0, nid: 1,
    kills: 0, shots: 0, hits: 0, score: 0, traeger: 0, kreuzer: 0, kapseln: 0, railMax: 0, gatling: 0, phase: 'kampf',
    aus: false, fertig: false, hist: [], Rh: zufall(1), ...o,
  });
  /* Ein Geschütz. Zeiten (…Bis, next, last) stehen auf der Spieluhr. Die Hitze gilt zur Zeit T. */
  const neuTu = (seat, o) => ({
    seat, a: 0, touch: false, rate: 7.5, heatK: 1, dmg: 1, twin: 0, burst: 0, gatling: 0, kette: 0, stoer: 0, over: 0,
    glas: 0, turbo: 0, kz: 0, mods: {},
    T: 0, last: -9, heat: 0, hotBis: 0, tried: false, boostBis: 0, dreiBis: 0, railBis: 0, rq: -1, next: 0, spin: 0,
    combo: 1, comboBis: 0,
    score: 0, kills: 0, shots: 0, hits: 0, rail: 0, kap: 0, aktiv: true, feuer: false, pi: 0, lanze: 0, echo: 0,
    kurz: 0, fa: 0, fk: 1, fBis: 0, faN: 0, faK: 0, ass: 0, stoerS: 0, je: {}, wurf: 1,
    ...o, // fa: Fähigkeit, je: Abschüsse je Art, wurf: so oft darf man noch neu auslosen
  });
  /* Wo die Geschütze stehen: 0 in der Mitte, 1 und 2 auf den Bunkern links und rechts. l ist die Rohrlänge. */
  const sockel = s =>
    s === 0
      ? { x: W / 2, y: H - 46, l: 84 }
      : s === 1
        ? { x: W / 2 - Math.min(190, W * 0.33) - 4, y: H - 54, l: 56 }
        : { x: W / 2 + Math.min(205, W * 0.34) + 4, y: H - 54, l: 56 };
  const winkel = (s, x, y) => clamp(Math.atan2(x - s.x, s.y - y), -STEIL, STEIL);
  /* Das Fadenkreuz geht über alles, was man sieht, auch neben der festen Spielwelt */
  const ziele = (x, y) => {
    aim.x = clamp(x, 10 - ox, VW - ox - 10);
    aim.y = clamp(y, 10 - oy, H - 72);
  };
  const muendung = (u, a = u.a) => {
    const s = sockel(u.seat);
    return { a, x: s.x + Math.sin(a) * s.l, y: s.y - Math.cos(a) * s.l };
  };
  // Zeitlupe: Gegner und ihre Schüsse laufen langsamer
  const zf = () =>
    !g ? 1 : g.zl > 0 ? 0.4 : g.ev === 'gravi' && g.phase === 'kampf' ? 0.75 + 0.25 * Math.sin(g.uhr * 1.3) : 1;
  const HOT = u => (u.glas ? 5 : 2.5),
    RATE = u => Math.min(TEMPO, u.rate * (u.gatling ? 1 + u.spin : 1) * (lv(u, 'wut') && g.hp < 50 ? 1.5 : 1)),
    HITZE = u =>
      0.062 *
      Math.max(0.3, u.heatK) *
      (u.gatling ? 0.75 : 1) *
      (u.over ? 2 : 1) *
      kf('heiz') *
      (jetztEv('sonne') ? 1.3 : 1),
    RCD = u => RAILCD * (u.turbo ? 2 : 1) * (lv(u, 'spann') ? 0.7 : 1) * kf('rail'),
    FCD = u => FAEH[u.fa].cd * u.fk;
  const jetztEv = n => g.ev === n && g.phase === 'kampf';

  /* ---------- Hintergrund: Die Landschaften malt bfbild.js ---------- */
  /* SZ: Karte im jetzigen Akt. Beginnt ein neuer Akt, blendet die alte Landschaft (ALT) in 3 Sekunden über. SC: die
     letzten drei, fertig gemalt. */
  let SZ = null,
    ALT = null,
    altT = 0,
    bauT = 0;
  const SC = new Map();
  function szeneHolen(ka, ak) {
    const key = [ka, ak, VW, VH, k * ST.dpr, oy].map(v => Math.round(v * 100)).join();
    let s = SC.get(key);
    if (!s) {
      s = { ka, ak, L: BFB.szene(ka, ak, { w: VW, h: VH, sc: k * ST.dpr, kr: oy + H * 0.42 }) };
      SC.set(key, s);
      if (SC.size > 3) SC.delete(SC.keys().next().value);
    }
    return s;
  }
  function szene(ka, ak, weich) {
    const n = szeneHolen(ka, ak);
    if (n === SZ) return;
    ALT = weich ? SZ : null;
    altT = ALT ? 3 : 0;
    SZ = n;
  }
  /* Allein passt sich die Welt dem Bildschirm an. Im Tages-Einsatz und im Koop ist sie für alle gleich groß und liegt
     unten in der Mitte,
     der Himmel und die Berge füllen den Rest des Bildschirms. Beim Ziehen am Fenster malen wir erst neu, wenn es
     stillsteht. */
  function resize(sofort) {
    fest = !!(on || (g && g.fest));
    if (fest) {
      W = KW;
      H = KH;
      k = Math.min(ST.h / KH, ST.w / KW);
    } else {
      k = Math.min(ST.h / 520, ST.w / 440);
      W = ST.w / k;
      H = ST.h / k;
    }
    VW = ST.w / k;
    VH = ST.h / k;
    ox = fest ? (VW - W) / 2 : 0;
    oy = fest ? VH - H : 0;
    ziele(aim.x, aim.y);
    clearTimeout(bauT);
    if (!g) return;
    const bau = () => {
      const G = on ? on.g : g;
      if (G && ST.g === GAMES.bf) szene(G.karte, akt(G.wave || 1));
    };
    if (sofort === true || !SZ) bau();
    else bauT = setTimeout(bau, 160);
  }
  /* Bunker, Mast und Kuppel vor dem Boden, in Weltkoordinaten. Auf den Bunkern stehen im Koop die Geschütze der
     anderen. dx: Verschiebung beim Zielen (nur allein) */
  const HAUBE =
    typeof Path2D === 'undefined'
      ? null
      : P2(
          'M-55 10C-53 2-50-4-41-4-20-6 18-6 34-4 43-3 45 4 48 10 44 7 40 9 37 7 30 4 24 9 18 6 4 3-8 8-18 6-28 4-34 9-41 7-46 6-50 8-55 10z'
        );
  function deko(c, dx) {
    const b = H - 480,
      sc = k * ST.dpr,
      bel = BFB.BELAG[SZ.ka],
      setz = (art, x, y, s = 1) => {
        c.save();
        c.translate(x + dx, y);
        c.scale(s, 1);
        BFB.flieger(c, art, sc, t);
        if (art === 'bunker' && bel) {
          c.fillStyle = bel[SZ.ak];
          c.fill(HAUBE);
        }
        c.restore();
      };
    setz('mast', W / 2 - Math.min(300, W * 0.46), b + 386);
    setz('kuppel', W / 2 + Math.min(310, W * 0.46), b + 400);
    setz('bunker', W / 2 - Math.min(190, W * 0.33), b + 430);
    setz('bunker', W / 2 + Math.min(205, W * 0.34), b + 430, -1);
  }

  /* ---------- Regeln: Gegner, Schüsse, Treffer. Laufen allein im Browser und im Koop auf dem Server. ---------- */
  /* melde: was im Koop alle erfahren müssen. bild: nur im Browser gibt es Bild und Ton. */
  const melde = (...m) => {
      if (funk) funk(...m);
    },
    bild = () => !stumm;
  const druck = () => (1 + g.wave * 0.06 + Math.max(0, g.wave - 6) * 0.13) * (g.koop ? 1.2 : 1);
  /* Koop ist mit Absicht schwerer als allein: mehr, zähere und schneller schießende Gegner, neue Arten zwei Wellen
     früher (siehe plan).
     Ab Welle 10 werden Gegner überall Welle für Welle zäher, sonst hält ein voll ausgebautes Geschütz ewig. Gemessen mit
     bt/mensch.sh. */
  const MENGE = () => (g.koop ? 1.4 + 0.9 * (g.n - 1) : 1),
    ZAEH = () => (g.koop ? 1.45 + 0.85 * (g.n - 1) : 1) * (1 + Math.max(0, g.wave - 9) * 0.12);
  /* Meldungen in der Mitte, eine nach der anderen. Rang 0 fällt weg, wenn schon etwas steht, Rang 2 verdrängt alles. */
  let mq = [],
    mT = 0,
    mP = 0;
  function msg(m, ms = 1900, p = 1) {
    if (stumm) return;
    if (mT > 0 && (p < mP || (p === mP && p < 2))) {
      if (p > 0 && mq.length < 3 && !mq.some(x => x[0] === m)) mq.push([m, ms, p]);
      return;
    }
    put('bfMsg', m);
    mT = ms / 1000;
    mP = p;
  }
  function msgSchritt(dt) {
    if (mT <= 0) return;
    mT -= dt;
    if (mT > 0) return;
    const n = mq.shift();
    if (n) {
      put('bfMsg', n[0]);
      mT = n[1] / 1000;
      mP = n[2];
    } else {
      put('bfMsg', '');
      mP = 0;
    }
  }
  const msgLeer = () => {
    mq = [];
    mT = 0;
    mP = 0;
    put('bfMsg', '');
  };
  function tipp(type) {
    S.bfNeu = S.bfNeu || {};
    if (S.bfNeu[type]) return;
    S.bfNeu[type] = 1;
    save();
    msg(TIPP[type], 3800, 1);
  }

  /* Ein Gegner. s: Saat für seinen eigenen Zufall, dann verhält er sich jedes Mal gleich. o: Werte, die anders sein
     sollen */
  function spawn(type, kap = 0, s = frisch(), o) {
    const R = zufall(s),
      side = R() < 0.5 ? -1 : 1,
      v = LV[g.lv].v,
      n = g.demo ? 1 : g.wave,
      up = g.demo ? 1 : 1 + n * 0.035,
      mehr = ZAEH(),
      hp = Math.max(
        1,
        Math.round(ART[type][0](n) * (type === 'schwarm' || type === 'mine' ? 1 : mehr) * (o && o.ass ? 2 : 1))
      );
    const e = {
      id: g.nid++, type, hp, hm: hp, ass: 0, r: ART[type][3], x: 0, y: 0, vx: 0, z: 1, a: 0,
      f: R.r(1.2, 3.2) / (g.koop ? 1.9 : 1 + clamp(n - 9, 0, 10) * 0.05), p: R.r(0, 9), hit: 0, sicht: 0, aus: 0, j: 0,
      R, kap, tot: false, weg: 0, flucht: 0,
    };
    if (type === 'scout') {
      e.x = side < 0 ? -60 : W + 60;
      e.y = R.r(60, H * 0.44);
      e.vx = -side * R.r(80, 135) * v * up;
    } else if (type === 'fighter') {
      e.x = R.r(W * 0.25, W * 0.75);
      e.y = H * 0.46;
      e.sx = W / 2;
      e.sy = H * 0.46;
      e.z = 0.22;
      e.ph = 0;
      e.tx = R.r(W * 0.18, W * 0.82);
      e.ty = R.r(80, H * 0.36);
    } else if (type === 'bomber') {
      e.x = side < 0 ? -100 : W + 100;
      e.y = R.r(64, H * 0.24);
      e.vx = -side * R.r(34, 46) * v;
    } else if (type === 'schild') {
      e.x = side < 0 ? -70 : W + 70;
      e.y = R.r(H * 0.14, H * 0.3);
      e.tx = R.r(W * 0.3, W * 0.7);
      e.f = R.r(3, 5);
    } else if (type === 'sturz') {
      e.x = R.r(W * 0.15, W * 0.85);
      e.y = -40;
      e.z = 0.8;
      e.ph = 0;
      e.ty = R.r(46, 86);
      e.tx = W / 2 + R.r(-150, 150);
    } else if (type === 'tarn') {
      e.x = side < 0 ? -60 : W + 60;
      e.y = R.r(70, H * 0.4);
      e.vx = -side * R.r(50, 80) * v * up;
      e.f = R.r(1.6, 3);
    } else if (type === 'teiler') {
      e.x = side < 0 ? -100 : W + 100;
      e.y = R.r(70, H * 0.3);
      e.vx = -side * R.r(50, 70) * v;
      e.f = R.r(2.5, 4);
    } else if (type === 'boss') {
      e.x = W / 2;
      e.y = -110;
      e.z = Math.min(1, W / 520);
      e.cores = CORE.map(() => Math.round((14 + n * 2.2) * mehr));
      e.cm = e.cores[0];
      e.hang = 1.5;
      e.offen = false;
      e.adds = 6;
      e.starts = 4;
    } else if (type === 'kreuzer') {
      e.x = W / 2;
      e.y = -150;
      e.z = Math.min(1, W / 540);
      e.u = R.r(-0.6, 0.6);
      e.du = R() < 0.5 ? -0.3 : 0.3;
      e.br = 2;
      e.tor = 7;
      e.lade = 0;
      e.wild = 0;
      e.sp = 3;
      e.stuerze = 6;
    } else if (type === 'schwarm') {
      // gleiche Saat, gleiche Bahn: So fliegt eine Gruppe hintereinander her
      e.x = side < 0 ? -30 : W + 30;
      e.y = e.yb = R.r(80, H * 0.36);
      e.vx = -side * R.r(150, 190) * v * Math.min(1.4, up);
      e.f = R.r(2.5, 6);
    }
    else if (type === 'heiler') {
      e.x = side < 0 ? -60 : W + 60;
      e.y = R.r(50, H * 0.18);
      e.tx = R.r(W * 0.3, W * 0.7);
      e.f = 2;
    } else if (type === 'sniper') {
      e.x = side < 0 ? -60 : W + 60;
      e.y = R.r(52, H * 0.18);
      e.zx = R.r(W * 0.12, W * 0.88);
      e.tx = W / 2 + R.r(-150, 150);
      e.ph = 0;
      e.f = R.r(1.8, 2.8);
    } else if (type === 'leger') {
      e.x = side < 0 ? -90 : W + 90;
      e.y = R.r(70, H * 0.24);
      e.vx = -side * R.r(46, 60) * v;
      e.f = 1.6;
      e.mi = 3 + Math.min(3, Math.floor(n / 6));
    } else if (type === 'mine') e.vy = R.r(28, 38) * v;
    else if (type === 'koloss') {
      e.x = R.r(W * 0.22, W * 0.78);
      e.y = -70;
      e.vy = (12 + Math.min(8, n * 0.25)) * v;
      e.f = 3;
    } else if (type === 'stoerer') {
      e.x = side < 0 ? -60 : W + 60;
      e.y = R.r(50, H * 0.2);
      e.vx = -side * R.r(100, 140) * v;
    } else if (type === 'koenigin') {
      e.x = W / 2;
      e.y = -150;
      e.z = Math.min(1, W / 480);
      e.offen = false;
      e.wild = 0;
      e.hang = 2.4;
      e.brut = 6;
      e.f = 2.5;
    } else if (type === 'festung') {
      e.x = W / 2;
      e.y = -150;
      e.z = Math.min(1, W / 420);
      e.u = R.r(0, TAU);
      e.du = R() < 0.5 ? -1 : 1;
      e.cores = Array(6).fill(Math.round((4 + n * 0.5) * mehr));
      e.cm = e.cores[0];
      e.br = 2;
      e.tor = 8;
      e.lade = 0;
      e.wild = 0;
      e.nach = 9;
      e.mi = 8;
      e.sp = 5;
    }
    // jeder Boss lässt eine Schildkapsel fallen
    if (gross(e)) {
      e.sz = type === 'koenigin' ? 3.5 : 7;
      e.sal = 0;
      e.stumm = 0;
      e.kap = 1;
    }
    if (o) Object.assign(e, o);
    g.en.push(e);
    melde('n', e);
    if (bild() && !g.demo && !on && TIPP[type]) tipp(type);
    return e;
  }

  /* Feindliche Schüsse fliegen auf eine Stelle des Schilds zu. Ihr Ort folgt aus Start und Uhr der Gegner, so rechnen
     Server und Browser dasselbe. */
  /* Klang aus bfklang.js. x: Ort im Spielfeld, daraus wird links oder rechts. Die Vorführung im Menü bleibt still. */
  const ton = (n, x, o) =>
    g && g.demo ? null : BFK.spiel(n, x === undefined ? 0 : clamp((x - W / 2) / (VW * 0.6), -0.85, 0.85), o);
  const schussTon = b =>
    ton(b.tor ? 'torpedo' : b.bomb ? 'bombe' : b.fix ? 'snipe' : 'feind', b.x0, b.fix ? { v: 0.5 } : undefined);
  function feindSchuss(e, ox = 0, oy = 0, o) {
    if (g.demo || g.foe.length >= MAXFOE) return;
    const v = ((o && o.sp) || 215) * (o && o.fix ? 1 : LV[g.lv].v * Math.min(2, 1 + g.wave * 0.035)) * g.slow,
      X = W / 2 + e.R.r(-130, 130),
      Y = H - 60,
      x = e.x + ox,
      y = e.y + oy,
      d = Math.hypot(X - x, Y - y) || 1;
    const b = {
      id: g.nid++, fix: !!(o && o.fix), x, y, x0: x, y0: y, vx: ((X - x) / d) * v, vy: ((Y - y) / d) * v, gr: 0,
      t0: g.tau, r: 8, d: (o && o.d) || 7, Y, bomb: 0, tor: 0, hp: 0, weg: 0,
    };
    if (o && o.bomb) {
      b.vx = (W / 2 - x) * 0.18;
      b.vy = 40;
      b.gr = 70 * g.slow;
      b.r = 13;
      b.d = 15;
      b.bomb = 1;
    }
    if (o && o.tor) {
      b.r = 18;
      b.d = o.d || 25;
      b.tor = 1;
      b.hp = 4;
    }
    if (o && o.ziel) {
      const q = Math.hypot(o.ziel - x, Y - y) || 1;
      b.vx = ((o.ziel - x) / q) * v;
      b.vy = ((Y - y) / q) * v;
    }
    g.foe.push(b);
    if (e.type === 'tarn') e.sicht = 0.8;
    melde('fs', b);
    if (bild()) schussTon(b);
  }

  /* Sondersalve der Bosse: 1,1 Sekunden Ansage (e.sal), dann Schüsse über die ganze Breite des Schilds. [Schüsse,
     Tempo, Schaden, Breite des Starts] */
  const SALVE = {
    boss: [5, 135, 8, 110], kreuzer: [6, 230, 5, 190], koenigin: [5, 150, 8, 70], festung: [6, 185, 7, 96],
  };
  function salve(e, dt, v) {
    if (e.sal > 0) {
      if ((e.sal -= dt) > 0) return;
      const [n0, sp, d, b] = SALVE[e.type], n = n0 + (e.wild ? 2 : 0) + (g.koop ? g.n : 0);
      for (let i = 0; i < n; i++) {
        const u = ((i + 0.5) / n) * 2 - 1;
        feindSchuss(e, u * b * e.z, 26 * e.z, { sp, d, ziel: W / 2 + u * Math.min(W * 0.44, 250) });
      }
      return;
    }
    if ((e.sz -= dt) <= 0) {
      e.sz = (e.wild ? 6.5 : 9) / v;
      e.sal = 1.1;
      signal(e, 'sal');
    }
  }
  /* Ansagen der Bosse. Allein ruft sie die Regel auf, im Koop der Browser, wenn sich die Merkmale ändern (siehe bits).
     */
  const SIGNAL = {
    sal: {
      boss: 'Bombenteppich! Fang ab, was du kannst.', kreuzer: 'Breitseite!', koenigin: 'Die Königin spuckt Säure!',
      festung: 'Sternensalve!',
    },
    lade: { kreuzer: 'Hauptgeschütz lädt! Fang den Torpedo ab.', festung: 'Der Kern lädt! Fang den Torpedo ab.' },
    wild: {
      boss: 'Der Träger kämpft ums Überleben!', kreuzer: 'Der Kreuzer wird wütend: zwei Torpedos!',
      koenigin: 'Die Königin ruft ihren Schwarm!', festung: 'Die Festung dreht auf und legt Minen!',
    },
    offen: { boss: 'Hangars offen: Jäger starten!' },
  };
  const SIGTON = { sal: 'sal', lade: 'ladung', wild: 'wild', offen: 'brut' };
  function signal(e, art) {
    if (!bild()) return;
    ton(SIGTON[art], e.x);
    const m = SIGNAL[art][e.type];
    if (m) msg(m, art === 'sal' ? 1300 : 2000, art === 'sal' ? 1 : 2);
  }
  const wuetend = (e, rest) => {
    if (rest <= 0.5 && !e.wild) {
      e.wild = 1;
      signal(e, 'wild');
    }
  };
  function feinde(dt0) {
    const v = LV[g.lv].v,
      pr = g.demo ? 1 : druck(),
      ruhe = g.demo || g.rueck,
      nurTarn = jetztEv('sonne') || (!g.q.length && g.en.length > 0 && g.en.every(o => o.type === 'tarn'));
    for (const e of g.en.slice()) {
      // kalt: Frostgeschosse, stumm: Sturmbrecher
      if (e.tot || e.weg) continue;
      const dt = e.kalt > 0 ? dt0 * 0.5 : dt0, still = ruhe || e.stumm > 0;
      e.hit -= dt0;
      e.p += dt;
      e.sicht -= dt;
      e.aus -= dt;
      if (e.kalt > 0) e.kalt -= dt0;
      if (e.stumm > 0) e.stumm -= dt0;
      // Rückzug: einfach nach oben weg
      if (e.flucht) {
        e.y -= 260 * dt;
        if (e.y < -200) weg(e, null, 'rueck');
        continue;
      }
      if (e.type === 'scout') {
        e.x += e.vx * dt;
        e.y += Math.sin(e.p * 2.2) * 26 * dt;
        if ((e.x < -70 && e.vx < 0) || (e.x > W + 70 && e.vx > 0)) e.vx *= -1;
        e.a = e.vx / 900;
        if (!still) {
          e.f -= dt;
          if (e.f <= 0 && e.x > 20 && e.x < W - 20) {
            e.f = e.R.r(2.2, 4.4) / (v * pr);
            feindSchuss(e);
          }
        }
      } else if (e.type === 'fighter') {
        if (e.ph === 0) {
          e.z = Math.min(1.05, e.z + dt * 0.34 * v);
          const u = clamp((e.z - 0.22) / 0.83, 0, 1);
          e.x += (lerp(e.sx, e.tx, u) - e.x) * dt * 2.4;
          e.y += (lerp(e.sy, e.ty, u) - e.y) * dt * 2.4;
          e.a = Math.sin(e.p * 2) * 0.16;
          if (e.z >= 1.05) {
            e.ph = 1;
            e.s = 3;
            e.f = 0.35;
            e.vx = e.x < W / 2 ? 1 : -1;
          }
        } else {
          e.f -= dt;
          if (e.s > 0 && e.f <= 0) {
            e.s--;
            e.f = 0.26;
            if (!still) feindSchuss(e, e.R.r(-20, 20), 12);
          }
          if (e.s <= 0) {
            e.x += e.vx * 330 * dt;
            e.y -= 70 * dt;
            e.a = e.vx * 0.34;
            if (e.x < -110 || e.x > W + 110) {
              e.ph = 0;
              e.z = 0.22;
              e.x = e.sx = W / 2;
              e.y = e.sy = H * 0.46;
              e.tx = e.R.r(W * 0.18, W * 0.82);
              e.ty = e.R.r(80, H * 0.36);
              e.j++;
            }
          }
        }
      } else if (e.type === 'bomber') {
        e.x += e.vx * dt;
        if ((e.x < -120 && e.vx < 0) || (e.x > W + 120 && e.vx > 0)) e.vx *= -1;
        e.f -= dt;
        if (!still && e.f <= 0 && e.x > 30 && e.x < W - 30) {
          e.f = 2.1 / v / Math.sqrt(pr);
          feindSchuss(e, 0, 34, { bomb: 1 });
        }
      } else if (e.type === 'teiler') {
        e.x += e.vx * dt;
        e.y += Math.sin(e.p * 1.4) * 16 * dt;
        if ((e.x < -110 && e.vx < 0) || (e.x > W + 110 && e.vx > 0)) e.vx *= -1;
        e.a = e.vx / 1400;
        if (!still) {
          e.f -= dt;
          if (e.f <= 0 && e.x > 30 && e.x < W - 30) {
            e.f = e.R.r(2.8, 4.6) / (v * pr);
            feindSchuss(e, 0, 10);
          }
        }
      } else if (e.type === 'tarn') {
        e.x += e.vx * dt;
        e.y += Math.sin(e.p * 1.6) * 18 * dt;
        if ((e.x < -70 && e.vx < 0) || (e.x > W + 70 && e.vx > 0)) e.vx *= -1;
        e.a = e.vx / 1200;
        if (nurTarn) e.sicht = Math.max(e.sicht, 0.2);
        if (!still) {
          e.f -= dt;
          if (e.f <= 0 && e.x > 20 && e.x < W - 20) {
            e.f = e.R.r(2.6, 4) / (v * pr);
            feindSchuss(e);
          }
        }
      } else if (e.type === 'schild') {
        // fliegt neben seiner Gruppe auf ihrer Höhe und hält sie unter seinem Schild
        let sx = 0,
          sy = 0,
          n = 0;
        for (const o of g.en)
          if (!o.tot && o !== e && o.type !== 'schild' && o.type !== 'mine' && !gross(o) && o.x > 0 && o.x < W) {
            sx += o.x;
            sy += o.y;
            n++;
          }
        const mx = n ? sx / n : e.tx,
          my = n ? sy / n : H * 0.22,
          zx = clamp(mx + (mx < W / 2 ? 1 : -1) * 110, 70, W - 70),
          zy = clamp(my, H * 0.12, H * 0.42);
        e.x += (zx - e.x) * dt * 0.6;
        e.y += (zy + Math.sin(e.p * 1.1) * 9 - e.y) * dt * 0.8;
        e.a = clamp((zx - e.x) / 700, -0.18, 0.18);
        if (!still) {
          e.f -= dt;
          if (e.f <= 0) {
            e.f = e.R.r(3.6, 5.6) / v;
            feindSchuss(e, 0, 14);
          }
        }
      } else if (e.type === 'sturz') {
        // erst oben stehen und zittern, dann auf den Schild stürzen
        if (e.ph === 0) {
          e.y += (e.ty - e.y) * dt * 2.4;
          e.a = 0;
          if (Math.abs(e.y - e.ty) < 3) {
            e.ph = 1;
            e.f = 1.2;
            if (bild()) ton('sturz', e.x);
          }
        } else if (e.ph === 1) {
          e.f -= dt;
          e.x += Math.sin(e.p * 9) * 16 * dt;
          if (e.f <= 0) {
            e.ph = 2;
            e.vy = 150 * v;
            const d = Math.hypot(e.tx - e.x, H - 60 - e.y) || 1;
            e.dx = (e.tx - e.x) / d;
            e.dy = (H - 60 - e.y) / d;
            e.a = Math.atan2(-e.dx, e.dy);
          }
        } else {
          e.vy = Math.min(650 * v, e.vy + 620 * dt);
          e.x += e.dx * e.vy * dt;
          e.y += e.dy * e.vy * dt;
          if (e.y >= H - 60) {
            if (g.koop) {
              e.weg = g.uhr;
              e.d = 18;
            } else {
              weg(e, null, 'crash');
              basis(e, 18);
              if (g.aus) return;
            }
          }
        }
      } else if (e.type === 'boss') {
        // Träger: drei Reaktoren. Ist nur noch einer übrig, öffnet er die Hangars.
        e.y += (112 + Math.sin(e.p * 0.7) * 12 - e.y) * dt * 0.9;
        e.x = W / 2 + Math.sin(e.p * 0.35) * Math.max(0, W / 2 - 230 * e.z);
        e.f -= dt;
        if (e.cores.filter(c => c > 0).length === 1 && !e.offen && e.starts > 0) {
          e.offen = true;
          e.hang = 0.8;
          signal(e, 'offen');
        }
        wuetend(e, e.cores.reduce((a, c) => a + Math.max(0, c), 0) / (e.cm * 3));
        if (!still && e.y > 40) salve(e, dt, v);
        if (!still && e.y > 40 && e.f <= 0) {
          e.f = (e.offen ? 0.95 : 1.35) / v / Math.sqrt(pr);
          e.cores.forEach((c, i) => c > 0 && feindSchuss(e, CORE[i][0] * e.z, CORE[i][1] * e.z));
          if (!e.offen && e.adds > 0 && e.R() < 0.3) {
            e.adds--;
            if (g.en.length < MAXEN) spawn(e.R() < 0.3 ? 'fighter' : 'scout', 0, e.R.i());
          }
        }
        if (e.offen && !still && e.y > 40 && (e.hang -= dt) <= 0) {
          e.hang = 3.2 / v;
          // acht Jäger, dann sind die Hangars leer
          e.starts--;
          for (const [hx, hy] of HANGAR) {
            const x = e.x + hx * e.z, y = e.y + hy * e.z;
            if (g.en.length < MAXEN) spawn('fighter', 0, e.R.i(), { x, y, sx: x, sy: y, z: 0.5 });
          }
          if (e.starts <= 0) e.offen = false;
        }
      }
      else if (e.type === 'kreuzer') {
        // Schlachtkreuzer: nur der wandernde Schwachpunkt nimmt Schaden
        e.y += (108 + Math.sin(e.p * 0.6) * 10 - e.y) * dt * 0.8;
        e.x = W / 2 + Math.sin(e.p * 0.28) * Math.max(0, W / 2 - 250 * e.z);
        wuetend(e, e.hp / e.hm);
        const wild = e.wild;
        e.u += e.du * (wild ? 1.9 : 1) * dt;
        if (e.u > 1) {
          e.u = 1;
          e.du = -Math.abs(e.du);
        }
        if (e.u < -1) {
          e.u = -1;
          e.du = Math.abs(e.du);
        }
        if (e.R() < dt * 0.22) e.du = -e.du;
        if (!still && e.y > 40) {
          salve(e, dt, v);
          if ((e.br -= dt) <= 0) {
            e.br = (wild ? 1.05 : 1.5) / v / Math.sqrt(pr);
            for (const s of [-1, 1]) feindSchuss(e, s * 198 * e.z, -8 * e.z);
          }
          if (e.lade > 0) {
            if ((e.lade -= dt) <= 0)
              for (const s of wild ? [-1, 1] : [0])
                feindSchuss(e, s * 70 * e.z, 40 * e.z, { sp: 95, tor: 1, d: s ? 17 : 25 });
          } else if ((e.tor -= dt) <= 0) {
            e.tor = (wild ? 9 : 9.5) / v;
            e.lade = 2;
            signal(e, 'lade');
          }
          if (wild && e.stuerze > 0 && (e.sp -= dt) <= 0) {
            e.sp = 6.5 / v;
            e.stuerze--;
            if (g.en.length < MAXEN) spawn('sturz', 0, e.R.i());
          }
        }
      } else if (e.type === 'schwarm') {
        e.x += e.vx * dt;
        e.y = e.yb + Math.sin(e.p * 2.6) * 44;
        if ((e.x < -40 && e.vx < 0) || (e.x > W + 40 && e.vx > 0)) {
          e.vx *= -1;
          e.yb = Math.min(H * 0.5, e.yb + 34);
        }
        e.a = clamp(e.vx / 900, -0.3, 0.3);
        if (!still) {
          e.f -= dt;
          if (e.f <= 0 && e.x > 20 && e.x < W - 20) {
            e.f = e.R.r(4, 7) / (v * pr);
            feindSchuss(e, 0, 0, { d: 3 });
          }
        }
      } else if (e.type === 'heiler') {
        // hält sich hinter den anderen und flickt alle 0,9 Sekunden die nächste beschädigte Drohne
        e.x += (clamp(e.tx + Math.sin(e.p * 0.5) * W * 0.22, 50, W - 50) - e.x) * dt * 0.8;
        e.y += (H * 0.14 + Math.sin(e.p * 1.3) * 12 - e.y) * dt * 0.8;
        e.a = Math.sin(e.p * 0.5) * 0.08;
        if (!still && (e.f -= dt) <= 0) {
          e.f = 0.9;
          let z = null, m = 210;
          for (const o of g.en) {
            if (o === e || o.tot || o.weg || gross(o) || o.hp >= o.hm) continue;
            const d = dist(o, e);
            if (d < m) {
              m = d;
              z = o;
            }
          }
          if (z) {
            z.hp = Math.min(z.hm, z.hp + 1 + Math.floor(g.wave / 8));
            melde('rep', e, z);
            if (bild()) {
              ton('heil', z.x);
              fx.push({ k: 'heil', x: e.x, y: e.y, x2: z.x, y2: z.y, l: 0.4, m: 0.4 });
            }
          }
        }
      } else if (e.type === 'sniper') {
        // hinfliegen, zielen (rote Linie), schneller Schuss, weiter. Ein Treffer beim Zielen bricht ab.
        e.x += (e.zx - e.x) * dt * 1.5;
        e.y += Math.sin(e.p * 1.7) * 5 * dt;
        e.a = clamp((e.zx - e.x) / 900, -0.2, 0.2);
        if (!still) {
          if (e.ph === 1) {
            if ((e.f -= dt) <= 0) {
              e.ph = 0;
              e.f = e.R.r(2.4, 3.6) / v;
              e.zx = e.R.r(W * 0.12, W * 0.88);
              feindSchuss(e, 0, 26, { sp: 620, fix: 1, d: 14, ziel: e.tx });
            }
          } else if (Math.abs(e.zx - e.x) < 30 && (e.f -= dt) <= 0) {
            e.ph = 1;
            e.f = 1.5 / v;
            if (bild()) ton('ziel', e.x);
          }
        }
      } else if (e.type === 'leger') {
        e.x += e.vx * dt;
        if ((e.x < -110 && e.vx < 0) || (e.x > W + 110 && e.vx > 0)) e.vx *= -1;
        if (!still && e.mi > 0 && (e.f -= dt) <= 0 && e.x > 40 && e.x < W - 40) {
          e.f = 2.2 / v;
          e.mi--;
          if (g.en.length < MAXEN) spawn('mine', 0, e.R.i(), { x: e.x, y: e.y + 24 });
        }
      } else if (e.type === 'mine') {
        e.y += e.vy * dt;
        e.x += Math.sin(e.p * 1.5) * 10 * dt;
        if (e.y >= H - 66) {
          if (g.koop) {
            e.weg = g.uhr;
            e.d = 12;
          } else {
            weg(e, null, 'crash');
            basis(e, 12);
            if (g.aus) return;
          }
        }
      } else if (e.type === 'koloss') {
        e.y += e.vy * dt;
        e.x += Math.sin(e.p * 0.6) * 14 * dt; // sinkt unaufhaltsam und rammt am Ende den Schild
        if (!still && (e.f -= dt) <= 0 && e.y > 20) {
          e.f = 2.8 / v / Math.sqrt(pr);
          feindSchuss(e, e.R.r(-30, 30), 40, { bomb: 1 });
        }
        if (e.y >= H - 112) {
          if (g.koop) {
            e.weg = g.uhr;
            e.d = 35;
          } else {
            weg(e, null, 'crash');
            basis(e, 35);
            if (g.aus) return;
          }
        }
      } else if (e.type === 'stoerer') {
        e.x += e.vx * dt;
        e.y += Math.sin(e.p * 2.8) * 46 * dt;
        if ((e.x < 40 && e.vx < 0) || (e.x > W - 40 && e.vx > 0)) e.vx *= -1;
        e.a = e.vx / 1100;
      } else if (e.type === 'koenigin') {
        // öffnet und schließt ihre Brutkammer. Nur offen ist sie verwundbar, dann schlüpft aber auch der Schwarm.
        e.y += (114 + Math.sin(e.p * 0.8) * 12 - e.y) * dt * 0.9;
        e.x = W / 2 + Math.sin(e.p * 0.4) * Math.max(0, W / 2 - 190 * e.z);
        wuetend(e, e.hp / e.hm);
        if (!still && e.y > 40) {
          if (!e.offen) salve(e, dt, v);
          if ((e.hang -= dt) <= 0) {
            e.offen = !e.offen;
            if (e.offen) signal(e, 'offen');
            e.hang = e.offen ? 2.7 : (e.wild ? 2 : 3) / v;
            if (!e.offen) zehren(e);
            if (e.offen && e.brut > 0) {
              e.brut--;
              for (let i = 0; i < (e.wild ? 6 : 4); i++)
                if (g.en.length < MAXEN)
                  spawn('schwarm', 0, e.R.i(), { x: e.x + (i - 1.5) * 24, y: e.y + 40 * e.z, yb: e.y + 70 });
            }
          }
          if (!e.offen && (e.f -= dt) <= 0) {
            e.f = (e.wild ? 1.2 : 1.7) / v / Math.sqrt(pr);
            for (const s of [-1, 0, 1]) feindSchuss(e, s * 70 * e.z, 30 * e.z);
          }
        }
      } else if (e.type === 'festung') {
        // Ring aus sechs Schildplatten, der sich um den Kern dreht. Zerstörte Platten wachsen langsam nach.
        e.y += (122 + Math.sin(e.p * 0.6) * 8 - e.y) * dt * 0.8;
        e.x = W / 2 + Math.sin(e.p * 0.3) * Math.max(0, W / 2 - 150 * e.z);
        wuetend(e, e.hp / e.hm);
        if (e.wild && e.R() < dt * 0.2) e.du = -e.du;
        e.u = (e.u + e.du * (e.wild ? 0.95 : 0.55) * dt + TAU) % TAU;
        if (!still && e.y > 40) {
          salve(e, dt, v);
          if (e.wild && e.mi > 0 && (e.sp -= dt) <= 0) {
            e.sp = 4 / v;
            e.mi--;
            if (g.en.length < MAXEN) spawn('mine', 0, e.R.i(), { x: e.x + e.R.r(-120, 120), y: e.y + 70 * e.z });
          }
          if ((e.br -= dt) <= 0) {
            e.br = (e.wild ? 0.95 : 1.4) / v / Math.sqrt(pr);
            for (const s of [0, TAU / 3, TAU / 1.5])
              feindSchuss(e, Math.cos(e.u + s) * 96 * e.z, Math.sin(e.u + s) * 96 * e.z);
          }
          if (e.lade > 0) {
            if ((e.lade -= dt) <= 0) feindSchuss(e, 0, 30 * e.z, { sp: 95, tor: 1 });
          } else if ((e.tor -= dt) <= 0) {
            e.tor = (e.wild ? 7.5 : 9.5) / v;
            e.lade = 2;
            signal(e, 'lade');
          }
          if ((e.nach -= dt) <= 0) {
            e.nach = e.wild ? 6.5 : 8.5;
            const i = e.cores.findIndex(c => c <= 0);
            if (i >= 0) {
              e.cores[i] = Math.ceil(e.cm * 0.6);
              melde('h', e);
            }
          }
        }
      }
    }
  }
  /* Schließt die Königin ihre Kammer, frisst sie, was vom Schwarm noch da ist: je Drohne 4 % ihres Lebens */
  function zehren(e) {
    const l = g.en.filter(o => o.type === 'schwarm' && !o.tot && !o.weg).slice(0, 3);
    if (!l.length || e.hp >= e.hm) return;
    for (const o of l) {
      e.hp = Math.min(e.hm, e.hp + Math.ceil(e.hm * 0.04));
      melde('rep', o, e);
      if (bild()) fx.push({ k: 'heil', x: o.x, y: o.y, x2: e.x, y2: e.y, l: 0.5, m: 0.5 });
      weg(o, null, 'rueck');
    }
    melde('h', e);
    if (bild()) msg('Die Königin frisst ihren Schwarm und heilt sich!', 1800, 1);
  }
  /* Welche Stelle der Sternfestung liegt bei x,y? 0 bis 5: Schildplatte, 6: Kern, -1: nichts (Lücke) */
  function festungTeil(e, x, y) {
    const dx = (x - e.x) / e.z, dy = (y - e.y) / e.z, d = Math.hypot(dx, dy);
    if (d < 44) return 6;
    if (d < 76 || d > 114) return -1;
    const i = Math.floor(((((Math.atan2(dy, dx) - e.u) % TAU) + TAU) % TAU) / (TAU / 6)) % 6;
    return e.cores[i] > 0 ? i : -1;
  }

  /* ---------- Treffer ---------- */
  const nahKreuzer = e => ({ x: e.x + e.u * 150 * e.z, y: e.y + 30 * e.z });
  /* Steht e unter einem Schild? Dann prallen normale Schüsse an ihm ab. Der Schildträger selbst ist nie geschützt. */
  function schutz(e) {
    if (e.type === 'schild' || e.type === 'mine' || gross(e) || jetztEv('sonne')) return null;
    for (const s of g.en)
      if (s.type === 'schild' && !s.tot && s.aus <= 0 && Math.hypot(s.x - e.x, s.y - e.y) < SCHUTZ) return s;
    return null;
  }
  function funke(x, y) {
    if (bild()) {
      fx.push({ k: 'spark', x, y, l: 0.15, m: 0.15 });
      ton('prall', x);
    }
  }
  function kern(e, i, d) {
    e.cores[i] -= d;
    e.hit = 0.09;
    if (bild()) {
      ton('treffer', e.x);
      fx.push({ k: 'fire', x: e.x + CORE[i][0] * e.z, y: e.y + CORE[i][1] * e.z, l: 0.15, m: 0.15, s: 18 });
    }
    if (e.cores[i] <= 0 && bild()) {
      boom(e.x + CORE[i][0] * e.z, e.y + CORE[i][1] * e.z, 1.3, 20);
      ton('platte', e.x);
      msg('Reaktor zerstört', 1500, 1);
    }
  }
  /* Schaden d an e. u: das Geschütz, das getroffen hat. art: kugel, splash, rail, emp, hilfe oder kraft (Fähigkeit) */
  // quelle: Fähigkeit, die gerade Schaden macht
  const DURCH = new Set(['rail', 'emp', 'kraft']);
  let quelle = null;
  function hurt(e, d, x, y, u, art) {
    if (e.tot) return false;
    e.hit = 0.09;
    if (e.type === 'tarn') e.sicht = Math.max(e.sicht, 0.35);
    if (!DURCH.has(art) && !(u && u.stoer) && schutz(e)) {
      funke(x ?? e.x, y ?? e.y);
      return false;
    }
    if (u && (gross(e) || e.type === 'koloss') && lv(u, 'jagd')) d *= 1.5;
    if (u && art === 'kugel' && !gross(e) && lv(u, 'frost')) e.kalt = 2;
    if (e.type === 'boss') {
      if (art === 'kugel') {
        let b = -1, m = 52;
        CORE.forEach((c, i) => {
          const r = Math.hypot(e.x + c[0] * e.z - x, e.y + c[1] * e.z - y);
          if (e.cores[i] > 0 && r < m * e.z) {
            m = r;
            b = i;
          }
        });
        if (b < 0) {
          funke(x, y);
          return false;
        }
        kern(e, b, d);
      } else {
        const l = e.cores.map((c, i) => (c > 0 ? i : -1)).filter(i => i >= 0);
        if (l.length) kern(e, l[Math.floor(g.Rh() * l.length)], d);
      }
      melde('h', e);
      if (e.cores.every(c => c <= 0)) weg(e, u);
      return true;
    }
    if (e.type === 'kreuzer' && art === 'kugel') {
      const p = nahKreuzer(e);
      if (Math.hypot(p.x - x, p.y - y) > 30 * e.z) {
        funke(x, y);
        return false;
      }
    }
    if (e.type === 'koenigin' && !e.offen && !DURCH.has(art)) {
      funke(x ?? e.x, y ?? e.y);
      return false;
    }
    if (e.type === 'festung' && art !== 'rail') {
      const i = art === 'kugel' ? festungTeil(e, x, y) : e.cores.findIndex(c => c > 0);
      if (i < 0 && art === 'kugel') return false; // Lücke
      if (i >= 0 && i < 6) {
        e.cores[i] -= d;
        melde('h', e);
        if (bild()) {
          ton('treffer', e.x);
          fx.push({ k: 'fire', x: x ?? e.x, y: y ?? e.y, l: 0.12, m: 0.12, s: 14 });
          if (e.cores[i] <= 0) {
            const a = e.u + ((i + 0.5) * TAU) / 6;
            boom(e.x + Math.cos(a) * 96 * e.z, e.y + Math.sin(a) * 96 * e.z, 1, 14);
            ton('platte', e.x);
          }
        }
        return true;
      }
    }
    if (e.type === 'koloss' && art === 'kugel' && !(u && (u.stoer || u.lanze))) d = Math.min(1, d); // Panzerung
    if (e.type === 'sniper' && e.ph === 1) {
      e.ph = 0;
      e.f = 2.2;
      if (u) u.stoerS++;
    }
    e.hp -= d;
    melde('h', e);
    if (e.hp <= 0) weg(e, u);
    else if (bild()) {
      ton('treffer', e.x);
      fx.push({ k: 'fire', x: x ?? e.x, y: y ?? e.y, l: 0.12, m: 0.12, s: 16 });
    }
    return true;
  }
  function punkte(u, p) {
    p = Math.round(p);
    g.score += p;
    if (u) u.score += p;
    return p;
  }
  function nahe(a, R, ohne) {
    let b = null, m = R;
    for (const o of g.en) {
      if (o.tot || o.weg || ohne.has(o) || o === a || gross(o)) continue;
      const d = dist(o, a);
      if (d < m) {
        m = d;
        b = o;
      }
    }
    return b;
  }
  const ASSP = 2.5; // so viel mehr zählt ein Ass
  function knall(e) {
    const G = gross(e);
    boom(
      e.x,
      e.y,
      G ? 3 : { bomber: 1.6, teiler: 1.6, leger: 1.5, koloss: 2.2, schwarm: 0.5, mine: 1.3 }[e.type] || e.z,
      G ? 60 : e.type === 'schwarm' ? 6 : 14
    );
    ton(
      G ? 'bossTot' : e.type === 'koloss' ? 'bumL' : RUND[e.type] || e.type === 'scout' ? 'bumS' : 'bumM',
      e.x,
      G ? undefined : { v: 0.45 + 0.55 * clamp(e.z, 0, 1) }
    );
  }
  /* Ein Gegner verschwindet, genau einmal. u: Geschütz, das ihn erwischt hat. how: crash (Sturzflieger am Schild) oder
     rueck (Rückzug), beides ohne Punkte */
  function weg(e, u, how) {
    if (e.tot) return;
    e.tot = true;
    const i = g.en.indexOf(e);
    if (i >= 0) g.en.splice(i, 1);
    if (bild() && how !== 'rueck') knall(e);
    if (how || g.demo) {
      melde('x', e, how === 'crash' ? -2 : -3, 0);
      return;
    }
    let p = ART[e.type][1] * (e.mini ? 0.6 : 1) * (e.ass ? ASSP : 1) * LV[g.lv].m * kf('pkt');
    if (quelle && u) {
      quelle.n = (quelle.n || 0) + 1;
      u.faK = Math.max(u.faK, quelle.n);
    }
    if (u) {
      u.kills++;
      u.je[e.type] = (u.je[e.type] || 0) + 1;
      if (e.ass) u.ass++;
      u.combo = Math.min(5, u.combo + 0.25);
      u.comboBis = g.uhr + 3 + u.kz * 0.6;
      p *= Math.floor(u.combo);
    }
    g.kills++;
    if (lb('rec') && g.kills % 10 === 0) g.hp = Math.min(100, g.hp + 3 * lb('rec'));
    p = punkte(u, p);
    if (e.type === 'boss') g.traeger++;
    else if (gross(e)) g[e.type]++;
    if (gross(e)) {
      for (const x of g.tu) x.wurf = Math.min(3, x.wurf + 1);
      if (g.tu.some(x => lv(x, 'phoenix'))) g.notW = 0;
    }
    melde('x', e, u ? u.seat : -1, p);
    if (bild()) tx.push({ x: e.x, y: e.y, s: '+' + num(p), l: 1 });
    if (e.kap) {
      const c = { id: g.nid++, k: e.kap, x0: e.x, y0: e.y, t0: g.uhr, x: e.x, y: e.y, von: u ? u.seat : -1 };
      g.kap.push(c);
      melde('kn', c);
    }
    if (e.type === 'teiler')
      for (const s of [-1, 1])
        if (g.en.length < MAXEN)
          spawn('scout', 0, e.R.i(), {
            x: e.x + s * 22, y: e.y, vx: s * e.R.r(120, 160) * LV[g.lv].v, z: 0.72, mini: 1, hp: 1, hm: 1,
          });
    // Minen reißen alles in der Nähe mit, auch andere Minen
    if (e.type === 'mine')
      for (const o of g.en.slice())
        if (!o.tot && !o.weg && !gross(o) && dist(o, e) < 95) hurt(o, 3, o.x, o.y, u, 'kraft');
    if (u && u.burst)
      for (const o of g.en.slice())
        if (!o.tot && !o.weg && !gross(o) && dist(o, e) < 110) hurt(o, 1, o.x, o.y, u, 'splash');
    if (u && u.kette && !kettig) {
      kettig = true;
      let a = e;
      const hat = new Set();
      for (let n = 0; n < 2; n++) {
        const b = nahe(a, 240, hat);
        if (!b) break;
        hat.add(b);
        melde('bz', a, b);
        if (bild()) fx.push({ k: 'blitz', x: a.x, y: a.y, x2: b.x, y2: b.y, l: 0.25, m: 0.25 });
        hurt(b, 2, b.x, b.y, u, 'splash');
        a = b;
      }
      kettig = false;
    }
  }
  const feldBild = x => {
    ton('abwehr', x);
    fx.push({ k: 'shield', x, l: 0.35, m: 0.35 });
    tx.push({ x, y: H - 96, s: 'Abgewehrt', l: 0.8 });
  };
  /* Letzte Reserve: Statt zu fallen, springt der Schild einmal auf 30. Mit dem Phönix kommt ein EMP dazu. */
  function reserve() {
    g.notW = 1;
    g.hp = 30;
    melde('not');
    if (bild()) reserveBild();
    if (g.tu.some(u => lv(u, 'phoenix'))) {
      const a = g.emp;
      g.emp = 0;
      emp(null);
      g.emp = a;
    }
  }
  const reserveBild = () => {
    ton('kuppel', undefined, { v: 1.5 });
    fx.push({ k: 'emp', x: W / 2, y: H - 60, l: 0.6, m: 0.6 });
    msg('Letzte Reserve! Der Schild hält noch einmal.', 2600, 2);
  };
  /* Schild der Basis getroffen. Unter einem Viertel kommt die Verstärkung von selbst, wenn sie noch da ist. */
  function basis(o, d) {
    if (g.aus) return;
    const ab = () => {
      if ('Y' in o) melde('fw', o, -1, 0);
      else if (!o.type) melde('sw', o, -1, 0);
    };
    // Abwehrfeld
    if (!(g.kup > 0) && lb('feld') > g.feldN) {
      g.feldN++;
      ab();
      melde('fd', o);
      if (bild()) feldBild(o.x);
      return;
    }
    if (g.kup > 0) {
      // Reflektor: Der Treffer geht zurück an eine Drohne
      ab();
      const l = g.en.filter(e => !e.tot && !e.weg && !e.flucht && e.y > 0),
        e = l.length ? l[Math.floor(g.Rh() * l.length)] : null;
      melde('rf', o, e);
      if (bild()) {
        fx.push({ k: 'shield', x: o.x, l: 0.4, m: 0.4 });
        if (e) fx.push({ k: 'laser', x: o.x, y: H - 70, x2: e.x, y2: e.y, l: 0.2, m: 0.2 });
        ton('reflekt', o.x);
      }
      if (e) {
        quelle = g.kupW;
        hurt(e, 3, e.x, e.y, g.kupW && g.kupW.u, 'kraft');
        quelle = null;
      }
      return;
    }
    g.hp -= d * LV[g.lv].d * g.schildK;
    g.wt++;
    for (const u of g.tu) u.combo = 1;
    if (g.hp <= 0 && lb('not') && !g.notW) reserve();
    const dick = o.bomb || o.tor || (o.type && o.type !== 'mine');
    melde('bt', o, Math.max(0, g.hp));
    if (bild()) {
      shake = 0.3;
      fx.push({ k: 'shield', x: o.x, l: 0.5, m: 0.5 });
      boom(o.x, o.y, dick ? 1.1 : 0.55, 6);
      ton('schild', o.x, { v: dick ? 1.2 : 0.8 });
    }
    if (g.hp <= 0) {
      g.hp = 0;
      ende(false);
    } else if (g.hp < 25 && g.hilfeDa && !g.hilfe) hilfe(null, true);
  }
  /* Etwas erreicht den Schild. Im Koop zählt das erst nach LAG Sekunden: bis dahin kann ein verspäteter Schuss es noch
     abfangen. */
  function aufprall(o, d) {
    if (g.koop) {
      o.weg = g.uhr;
      o.d = d;
      return;
    }
    o.dead = 1;
    basis(o, d);
  }
  function faellig() {
    for (const b of g.foe)
      if (b.weg && !b.dead && g.uhr - b.weg >= LAG) {
        b.dead = 1;
        basis(b, b.d);
      }
    for (const s of g.stein)
      if (s.weg && !s.dead && g.uhr - s.weg >= LAG) {
        s.dead = 1;
        basis(s, s.d);
      }
    for (const e of g.en.slice())
      if (e.weg && !e.tot && g.uhr - e.weg >= LAG) {
        weg(e, null, 'crash');
        basis(e, e.d || 18);
      }
  }
  function abfang(f, u, d) {
    if (f.hp && (f.hp -= d) > 0) {
      funke(f.x, f.y);
      return false;
    }
    const i = g.foe.indexOf(f);
    if (i < 0) return false;
    g.foe.splice(i, 1);
    const p = u ? punkte(u, f.tor ? 100 * LV[g.lv].m : 5) : 0;
    melde('fw', f, u ? u.seat : -1, p);
    if (bild()) {
      boom(f.x, f.y, f.tor ? 1.2 : 0.4, f.tor ? 14 : 5);
      ton(f.tor ? 'bumM' : 'bumS', f.x, { v: f.tor ? 1 : 0.6 });
      tx.push({ x: f.x, y: f.y, s: f.tor ? 'Torpedo abgefangen' : 'Abgefangen', l: 0.8 });
    }
    if (u && lv(u, 'konter')) {
      const e = nahe(f, 1e4, new Set());
      if (e) {
        melde('bz', f, e);
        if (bild()) fx.push({ k: 'blitz', x: f.x, y: f.y, x2: e.x, y2: e.y, l: 0.25, m: 0.25 });
        hurt(e, 2, e.x, e.y, u, 'splash');
      }
    }
    return true;
  }
  function sammle(c, u) {
    const i = g.kap.indexOf(c);
    if (i < 0) return;
    g.kap.splice(i, 1);
    g.kapseln++;
    if (u) u.kap++;
    const dop = g.dop ? 2 : 1;
    if (c.k === 1) g.hp = Math.min(100, g.hp + 25 * dop);
    else if (c.k === 2) {
      const z = u || g.tu.find(x => x.seat === c.von) || g.tu[0];
      if (z) z.dreiBis = Math.max(z.dreiBis, g.uhr) + 8 * dop;
    } else g.zl = Math.max(g.zl, 5 * dop);
    melde('kw', c, u ? u.seat : -1);
    if (bild()) {
      boom(c.x, c.y, 0.5, 8);
      ton('kap' + c.k, c.x);
      msg(KAP[c.k][0] + '!', 1400, 0);
    }
  }
  function brocken(s, u, d) {
    if ((s.hp -= d) > 0) {
      funke(s.x, s.y);
      return;
    }
    const i = g.stein.indexOf(s);
    if (i < 0) return;
    g.stein.splice(i, 1);
    const p = u ? punkte(u, 15 * LV[g.lv].m) : 0;
    melde('sw', s, u ? u.seat : -1, p);
    if (bild()) {
      boom(s.x, s.y, 0.7, 10);
      ton('bumS', s.x);
      if (p) tx.push({ x: s.x, y: s.y, s: '+' + p, l: 0.8 });
    }
    // Kugelblitz: springt auf Drohnen in der Nähe
    if (s.a === 1) {
      const hat = new Set();
      for (let n = 0; n < 4; n++) {
        const e = nahe(s, 170, hat);
        if (!e) break;
        hat.add(e);
        melde('bz', s, e);
        if (bild()) fx.push({ k: 'blitz', x: s.x, y: s.y, x2: e.x, y2: e.y, l: 0.25, m: 0.25 });
        hurt(e, 3, e.x, e.y, u, 'kraft');
      }
    }
    // Lavabombe: zerplatzt in zwei kleine
    if (s.a === 2)
      for (const q of [-1, 1])
        brockenNeu({ x0: s.x, y0: s.y, vx: q * 70 + s.vx * 0.4, vy: -70, gr: 190, r: 10, hp: 1, a: 4, f: s.f + q });
  }
  const RUND = { sturz: 26, mine: 17, schwarm: 18 };
  const trifft = (e, x, y, a, b) =>
    e.type === 'festung'
      ? festungTeil(e, x, y) >= 0
      : RUND[e.type]
        ? Math.hypot(e.x - x, e.y - y) < (RUND[e.type] + a) * e.z
        : Math.abs(e.x - x) < (e.r + a) * e.z && Math.abs(e.y - y) < (gross(e) ? 58 : e.r * 0.62 + b) * e.z;
  /* Ist etwas noch treffbar? Was schon am Schild ist, nur im Rückblick auf die Zeit davor. */
  const da = o => !(REW && o.nix) && (!o.weg || (!!REW && REW.T < o.weg));
  /* Ein Stück Flug einer eigenen Kugel, in Schritten von höchstens 12 Pixeln. true, wenn sie etwas getroffen hat. */
  function kugel(b, dt) {
    const n = Math.max(1, Math.ceil((Math.hypot(b.vx, b.vy) * dt) / 12)), s = dt / n;
    for (let i = 0; i < n; i++) {
      flug(b, s);
      if (imWirbel(b) || treffer(b)) return true;
    }
    return false;
  }
  /* Wind lenkt eigene Kugeln ab. Der Wirbelsturm wandert nach der Uhr der Gegner, so rechnen Server und Browser
     denselben Ort. */
  const flug = (b, s) => {
      b.vx += g.wind * s;
      b.x += b.vx * s;
      b.y += b.vy * s;
    },
    wirbelX = () => W / 2 + Math.sin(g.tau * 0.42 + g.wave) * W * 0.4,
    imWirbel = (o, m = 0) =>
      jetztEv('tornado') && o.y > H * 0.1 && o.y < H - 110 && Math.abs(o.x - wirbelX()) < 20 + (H - o.y) * 0.07 + m;
  /* Schwachstelle: jeder fünfte Treffer. Mit der Nova explodiert er. */
  function kritisch(z, x, y, u) {
    melde('kr', x, y);
    if (bild()) kritBild(x, y);
    if (lv(u, 'nova'))
      for (const o of g.en.slice())
        if (o !== z && !o.tot && !o.weg && Math.hypot(o.x - x, o.y - y) < 105 + (gross(o) ? 60 : 0))
          hurt(o, 2, o.x, o.y, u, 'splash');
  }
  const kritBild = (x, y) => {
    ton('krit', x);
    tx.push({ x, y: y - 16, s: 'Kritisch!', l: 0.6 });
    fx.push({ k: 'ring', x, y, l: 0.25, m: 0.25, s: 34 });
  };
  function treffer(b) {
    // jede Kugel zählt höchstens einen Treffer
    const u = b.tu,
      T = u && u.touch,
      tf = T ? 22 : 15,
      t1 = T ? 14 : 4,
      t2 = T ? 16 : 8,
      zaehl = () => {
        if (u && !b.tr) {
          b.tr = 1;
          u.hits++;
          g.hits++;
        }
      };
    for (const f of g.foe)
      if (da(f) && Math.hypot(f.x - b.x, f.y - b.y) < f.r + tf) {
        zaehl();
        abfang(f, u, b.d);
        return true;
      }
    for (const c of g.kap)
      if (Math.hypot(c.x - b.x, c.y - b.y) < 17 + tf) {
        sammle(c, u);
        return true;
      }
    for (const s of g.stein)
      if (da(s) && Math.hypot(s.x - b.x, s.y - b.y) < s.r + t2) {
        brocken(s, u, b.d);
        return true;
      }
    // Schildträger zuerst
    let z = null;
    for (const e of g.en)
      if (!e.tot && da(e) && !(b.hat && b.hat.has(e)) && trifft(e, b.x, b.y, t1, t2)) {
        if (!z || e.type === 'schild') z = e;
        if (e.type === 'schild') break;
      }
    if (z) {
      zaehl();
      const kr = u && lv(u, 'krit') && u.hits % 5 === 0,
        ja = hurt(z, b.d * (kr ? 3 : 1), b.x, b.y, u, 'kugel'),
        durch = ja && b.pi > 0 && !gross(z);
      if (kr && ja) kritisch(z, b.x, b.y, u);
      if (durch) {
        b.pi--;
        (b.hat = b.hat || new Set()).add(z);
        return false;
      }
      return true;
    }
    return false;
  }

  /* ---------- Geschütze. T ist die Spieluhr, im Koop die Zeit, die der Browser zum Schuss mitschickt. ---------- */
  function heizt(u, T) {
    // Hitze auf den Stand zur Zeit T bringen: 0,2 Sekunden nach dem letzten Schuss kühlt das Rohr ab
    if (T <= u.T) return;
    if (u.hotBis) {
      u.spin = Math.max(0, u.spin - (T - u.T) * 0.8);
      if (T >= u.hotBis) {
        u.hotBis = 0;
        u.heat = 0;
      }
    } else {
      const ab = Math.min(T - u.T, T - u.last - 0.2);
      if (ab > 0) {
        u.heat = Math.max(0, u.heat - ab * 0.5 * kf('kuehl'));
        u.spin = Math.max(0, u.spin - ab * 0.8);
      }
    }
    u.T = T;
  }
  /* Ein Feuerstoß in Richtung a zur Zeit T. Gibt die neuen Kugeln zurück, oder null, wenn das Rohr gerade nicht darf.
     */
  function feuer(u, T, a) {
    heizt(u, T);
    if (u.hotBis || T < u.next - 0.03 || g.my.length >= MAXMY * Math.max(1, g.tu.length)) return null;
    u.a = a;
    const m = muendung(u, a), l = [], r = RATE(u);
    for (let i = 0, n = u.twin ? 2 : 1; i < n; i++) {
      const o = u.twin ? (i * 2 - 1) * 7 : 0;
      l.push([m.x + Math.cos(a) * o, m.y + Math.sin(a) * o, a]);
    }
    if (T < u.dreiBis) for (const s of [-1, 1]) l.push([m.x, m.y, a + s * 0.09]);
    const bs = l.map(([x, y, b]) => ({
      x, y, vx: Math.sin(b) * 1500, vy: -Math.cos(b) * 1500, a: b, l: 1.1, tu: u, d: u.dmg, pi: u.pi,
    }));
    g.my.push(...bs);
    u.shots += bs.length;
    g.shots += bs.length;
    u.next = Math.max(T, u.next) + 1 / r;
    u.last = T;
    if (u.gatling) u.spin = Math.min(1, u.spin + 1 / r / 1.5);
    if (T < u.boostBis) u.heat = 0;
    else u.heat += HITZE(u);
    if (u.heat >= 1) {
      u.heat = 1;
      u.hotBis = T + HOT(u);
      u.tried = false;
      melde('heiss', u);
      if (bild() && !g.demo) {
        msg(ST.touch ? 'Überhitzt! Tipp im hellen Feld auf „Hitze“' : 'Überhitzt! Drück R im hellen Feld', 2400, 2);
        ton('heiss', m.x);
      }
    }
    if (bild()) {
      fx.push({ k: 'flash', x: m.x, y: m.y, l: 0.06, m: 0.06 });
      ton(u.gatling ? 'gatling' : 'schuss', m.x, { r: Math.max(0.75, 1.05 - 0.05 * u.dmg), v: u.twin ? 1.15 : 1 });
    }
    return bs;
  }
  /* Kühlen im hellen Feld: 4 Sekunden Dauerfeuer ohne Hitze. Daneben dauert es länger. 1: perfekt, -1: daneben, 0: geht
     gerade nicht */
  function kuehl(u, T) {
    heizt(u, T);
    if (!u.hotBis || u.tried) return 0;
    u.tried = true;
    const p = 1 - (u.hotBis - T) / HOT(u), w = g.koop ? 0.02 : 0;
    if (p > 0.42 - w && p < 0.64 + w) {
      u.hotBis = 0;
      u.heat = 0;
      u.boostBis = T + 4;
      melde('kalt', u, 1);
      return 1;
    }
    u.hotBis += 0.6;
    melde('kalt', u, 0);
    return -1;
  }
  /* Railgun: laden geht ab 0,3 Sekunden vor Ende der Pause, die Ladung zählt ab dem Ende der Pause. railLos gibt die
     Ladung 0 bis 1 zurück, -1 heißt: nichts. */
  function railAn(u, T) {
    if (u.rq >= 0 || T < u.railBis - 0.3) return false;
    u.rq = Math.max(T, u.railBis);
    return true;
  }
  function railLos(u, T, a) {
    if (u.rq < 0) return -1;
    const q = T < u.railBis ? -1 : clamp((T - u.rq) / RAIL, 0, 1);
    u.rq = -1;
    if (q < 0) return -1;
    u.railBis = T + RCD(u);
    u.a = a;
    return q;
  }
  /* Der Strahl: trifft alles auf der Ziellinie, auch unter den Schilden der Schildträger */
  function railgun(u, a, q) {
    const s = sockel(u.seat),
      x0 = s.x + Math.sin(a) * s.l,
      y0 = s.y - Math.cos(a) * s.l,
      dx = Math.sin(a),
      dy = -Math.cos(a),
      jg = lv(u, 'jagd') ? 1.5 : 1,
      d = Math.round(3 + 5 * clamp(q, 0, 1)) * (lv(u, 'spann') ? 2 : 1),
      stumm2 = e => {
        if (lv(u, 'bruch')) {
          e.stumm = 2.5;
          e.sal = 0;
        }
      };
    const auf = (x, y) => ((x - x0) * dx + (y - y0) * dy < 0 ? 1e9 : Math.abs((x - x0) * dy - (y - y0) * dx));
    let n = 0, ab = 0;
    for (const f of g.foe.slice())
      if (da(f) && auf(f.x, f.y) < f.r + 12) {
        f.hp = 0;
        if (abfang(f, u, 99)) ab++;
      }
    for (const c of g.kap.slice()) if (auf(c.x, c.y) < 22) sammle(c, u);
    for (const o of g.stein.slice())
      if (da(o) && auf(o.x, o.y) < o.r + 8) {
        o.hp = 0;
        brocken(o, u, 99);
      }
    for (const e of g.en.slice()) {
      if (e.tot || !da(e)) continue;
      if (e.type === 'boss') {
        let h = 0;
        e.cores.forEach((c, i) => {
          if (c > 0 && auf(e.x + CORE[i][0] * e.z, e.y + CORE[i][1] * e.z) < 28 * e.z) {
            h = 1;
            kern(e, i, d * jg);
          }
        });
        if (h) {
          n++;
          stumm2(e);
          melde('h', e);
          if (e.cores.every(c => c <= 0)) weg(e, u);
        }
        continue;
      }
      if (e.type === 'kreuzer') {
        const p = nahKreuzer(e);
        if (auf(p.x, p.y) < 30 * e.z) {
          n++;
          stumm2(e);
          hurt(e, d, p.x, p.y, u, 'rail');
        }
        continue;
      }
      if (gross(e)) {
        if (auf(e.x, e.y) < 44 * e.z) {
          n++;
          stumm2(e);
          hurt(e, d, e.x, e.y, u, 'rail');
        }
        continue;
      }
      if (auf(e.x, e.y) < (e.type === 'sturz' ? 28 : e.r * 0.75) * e.z + 10) {
        n++;
        hurt(e, d, e.x, e.y, u, 'rail');
      }
    }
    u.shots++;
    g.shots++;
    if (n || ab) {
      u.hits++;
      g.hits++;
    }
    u.rail = Math.max(u.rail, n);
    g.railMax = Math.max(g.railMax, n);
    if (n >= 3 && lv(u, 'schwung')) {
      u.railBis = Math.min(u.railBis, g.uhr + 1);
      melde('tu', u);
    }
    melde('rg', u, a, n);
    if (bild()) strahl(u, a, n);
    return n;
  }
  function emp(u) {
    if (g.emp > 0 || g.ev === 'ion' || g.aus) return false;
    g.emp = g.empMax;
    g.foe = g.foe.filter(b => b.weg);
    melde('emp', u);
    for (const e of g.en.slice()) {
      if (e.tot || e.weg) continue;
      if (e.type === 'boss') {
        e.cores = e.cores.map(c => (c > 0 ? Math.max(1, c - 4) : c));
        melde('h', e);
      } else if (gross(e)) {
        e.hp = Math.max(1, e.hp - 8);
        if (e.cores) e.cores = e.cores.map(c => (c > 0 ? Math.max(1, c - 2) : c));
        melde('h', e);
      } else {
        if (e.type === 'schild') e.aus = 4;
        hurt(e, 3, e.x, e.y, u, 'emp');
      }
    }
    if (bild()) {
      fx.push({ k: 'emp', x: W / 2, y: H - 60, l: 0.8, m: 0.8 });
      shake = 0.2;
      ton('emp');
      msg('EMP ausgelöst', 1200, 0);
    }
    return true;
  }

  /* ---------- Fähigkeiten ----------
     g.wirk: was gerade wirkt. Im Koop rechnet der Server, der Browser zeigt nur das Bild dazu. */
  const stoert = () => g.en.some(e => e.type === 'stoerer' && !e.tot && !e.flucht && e.x > 0 && e.x < W);
  const lebend = () => g.en.filter(e => !e.tot && !e.weg && !e.flucht && e.x > -20 && e.x < W + 20 && e.y > -20);
  function faehig(u, x, y) {
    if (g.aus || g.phase !== 'kampf' || g.uhr < u.fBis || stoert()) return false;
    const F = FAEH[u.fa],
      w = { k: u.fa, x: clamp(x, -60, W + 60), y: clamp(y, 40, H - 120), t: 0, cd: 0, i: 0, n: 0, u, ids: [] };
    u.fBis = g.uhr + FCD(u);
    u.faN++;
    if (u.echo) g.emp *= 0.5;
    if (u.kurz && !u.hotBis) u.heat = Math.min(0.95, u.heat + 0.5);
    if (F.id === 'raketen') {
      const l = lebend().sort((a, b) => b.y - a.y);
      for (let i = 0; i < 8 && l.length; i++) w.ids.push(l[i % l.length].id);
    }
    if (F.id === 'zeit') g.zl = Math.max(g.zl, 5);
    if (F.id === 'kuppel') {
      g.kup = F.d;
      g.kupW = w;
    }
    if (F.d) g.wirk.push(w);
    melde('fa', u, w);
    if (bild()) faehigBild(w, u);
    return true;
  }
  function faehigBild(w, u) {
    const F = FAEH[w.k];
    msg(F.n + '!', 1300, 1);
    faehigTon(w);
  }
  const faehigTon = (w, v = 1) => {
    const id = FAEH[w.k].id;
    if (id === 'raketen') for (let i = 0; i < 5; i++) ton('rakete', W * (0.2 + 0.15 * i), { at: 0.01 + i * 0.09, v });
    else ton(id, id === 'orbital' || id === 'loch' ? w.x : undefined, { v });
  };
  // feindliche Schüsse verschwinden, ohne Punkte
  const schluck = m => {
    for (const b of g.foe.slice())
      if (!b.weg && m(b)) {
        const i = g.foe.indexOf(b);
        g.foe.splice(i, 1);
        melde('fw', b, -1, 0);
        if (bild()) funke(b.x, b.y);
      }
  };
  // wo die eigenen Drohnen schweben
  const wacht = (w, i) => ({
    x: sockel(w.u.seat).x + (i ? 74 : -74) + Math.sin(w.t * 2 + i * 2) * 14, y: H - 168 + Math.cos(w.t * 2.6 + i) * 9,
  });
  function wirken(dt) {
    for (const w of g.wirk.slice()) {
      w.t += dt;
      w.cd -= dt;
      quelle = w;
      const id = FAEH[w.k].id, m = Math.floor(g.wave / 7);
      if (id === 'raketen')
        while (w.i < w.ids.length && w.t >= 0.5 + w.i * 0.09) {
          const e = g.en.find(e => e.id === w.ids[w.i]);
          w.i++;
          if (e && !e.weg) {
            const x = e.x, y = e.y;
            if (bild()) {
              boom(x, y, 0.7, 6);
              ton('bumS', x);
            }
            hurt(e, 4 + m, x, y, w.u, 'kraft');
            for (const o of g.en.slice())
              if (!o.tot && !o.weg && !gross(o) && Math.hypot(o.x - x, o.y - y) < 60)
                hurt(o, 1, o.x, o.y, w.u, 'kraft');
          }
        }
      if (id === 'orbital' && w.t > 0.7 && w.cd <= 0) {
        w.cd = 0.12;
        for (const e of lebend())
          if (Math.abs(e.x - w.x) < 42 + (gross(e) ? 90 * e.z : e.r * 0.4)) hurt(e, 2 + m, e.x, e.y, w.u, 'kraft');
        schluck(b => Math.abs(b.x - w.x) < 44);
        for (const o of g.stein.slice()) if (!o.weg && Math.abs(o.x - w.x) < 50) brocken(o, w.u, 9);
      }
      if (id === 'drohnen' && w.cd <= 0) {
        w.cd = 0.17;
        const p = wacht(w, (w.i = 1 - w.i)),
          l = lebend().filter(
            e => (e.type !== 'tarn' || e.sicht > 0) && !schutz(e) && !(e.type === 'koenigin' && !e.offen)
          );
        if (l.length) {
          const e = l.reduce((a, b) => (Math.hypot(a.x - p.x, a.y - p.y) < Math.hypot(b.x - p.x, b.y - p.y) ? a : b)),
            z = e.type === 'kreuzer' ? nahKreuzer(e) : e;
          melde('hl', { x: p.x - 30, y: p.y }, z);
          if (bild()) {
            fx.push({ k: 'laser', x: p.x, y: p.y, x2: z.x, y2: z.y, l: 0.12, m: 0.12 });
            ton('laser', p.x, { v: 0.7 });
          }
          hurt(e, 1 + m, z.x, z.y, w.u, 'hilfe');
        }
      }
      if (id === 'loch') {
        for (const e of lebend()) {
          if (gross(e)) continue;
          const d = Math.hypot(e.x - w.x, e.y - w.y);
          if (d < 230) {
            const f = Math.min(1, dt * 3.2 * (1 - d / 300));
            e.x += (w.x - e.x) * f;
            e.y += (w.y - e.y) * f;
            if (e.yb !== undefined) e.yb += (w.y - e.yb) * f;
          }
        }
        schluck(b => Math.hypot(b.x - w.x, b.y - w.y) < 130);
        if (w.t >= FAEH[w.k].d) {
          if (bild()) {
            boom(w.x, w.y, 2, 24);
            ton('bumL', w.x);
          }
          for (const e of lebend())
            if (!gross(e) && Math.hypot(e.x - w.x, e.y - w.y) < 100) hurt(e, 4 + m, e.x, e.y, w.u, 'kraft');
        }
      }
      quelle = null;
      if (w.t >= FAEH[w.k].d) g.wirk.splice(g.wirk.indexOf(w), 1);
      if (g.aus) return;
    }
  }

  /* ---------- Verstärkung aus der fernen Schlacht: einmal pro Runde ---------- */
  const HZ = 7,
    flotte = t =>
      [0, 1, 2].map(i => ({
        i, x: lerp(-170 - i * 70, W + 170 + i * 50, clamp((t - 0.35 * i) / HZ, 0, 1)),
        y: H * (0.13 + i * 0.08) + Math.sin(t * 1.3 + i) * 8,
      }));
  function hilfe(u, auto) {
    if (!g.hilfeDa || g.hilfe || g.aus) return false;
    g.hilfeDa = false;
    g.hilfe = { t: 0, u: u || (g.koop ? null : g.tu[0]), cd: [0.6, 0.75, 0.9] };
    melde('hilfe', u, auto ? 1 : 0);
    if (bild()) {
      msg(auto ? 'Die ferne Schlacht schickt Verstärkung!' : 'Verstärkung im Anflug!', 2400, 2);
      ton('hilfe');
    }
    return true;
  }
  function staffel(dt) {
    const h = g.hilfe;
    if (!h) return;
    h.t += dt;
    if (h.t > HZ + 1.2) {
      g.hilfe = null;
      return;
    }
    for (const s of flotte(h.t)) {
      if (s.x < 20 || s.x > W - 20 || (h.cd[s.i] -= dt) > 0) continue;
      h.cd[s.i] = 0.32;
      const l = g.en.filter(
        e =>
          !e.tot &&
          !e.weg &&
          !e.flucht &&
          e.x > 0 &&
          e.x < W &&
          e.y > 0 &&
          (e.type !== 'tarn' || e.sicht > 0) &&
          !schutz(e)
      );
      if (!l.length) continue;
      const e = l[Math.floor(g.Rh() * l.length)], p = e.type === 'kreuzer' ? nahKreuzer(e) : e;
      melde('hl', s, p);
      if (bild()) {
        fx.push({ k: 'laser', x: s.x + 30, y: s.y, x2: p.x, y2: p.y, l: 0.14, m: 0.14 });
        ton('laser', s.x);
      }
      hurt(e, 2, p.x, p.y, h.u, 'hilfe');
    }
  }

  /* ---------- Wellen ---------- */
  /* Woraus normale Wellen gewürfelt werden: [Art, ab Welle, Gewicht in Welle n]. Dazu einzelne Spezialisten: [Art, ab
     Welle, Chance, ab dieser Welle zwei] */
  const WURF = [
    ['scout', 1, n => Math.max(16, 64 - n * 3.4)],
    ['fighter', 2, n => Math.min(34, 12 + n * 2.2)],
    ['bomber', 3, n => Math.min(16, 6 + n * 0.7)],
    ['sturz', 3, () => 6],
    ['schwarm', 4, () => 5],
    ['teiler', 4, () => 6],
    ['tarn', 5, () => 5],
    ['sniper', 8, n => Math.min(7, 3 + n * 0.2)],
    ['leger', 9, () => 4],
  ];
  const SPEZ = [['schild', 6, 1, 14], ['heiler', 7, 0.6, 13], ['stoerer', 10, 0.45, 20], ['koloss', 11, 0.55, 17]];
  /* Welle n zur Saat seed, N: wie viele Gegner im Verhältnis (im Koop mehr). Jeder Eintrag: [Zeit, Art, Kapsel, Saat,
     Ass oder Sorte des Brockens].
     Ereignis und Brocken kommen aus einem eigenen Zufall, so lässt sich prüfen, ob die Welle davor schon eins hatte. */
  function plan(n, seed, N = 1, karte = 0, koop = 0) {
    const R = zufall(misch(seed, n, 'w')),
      K = KARTEN[karte] || KARTEN[0],
      q = [],
      w = n + (koop ? 2 : 0),
      boss = n % 10 === 5 ? R.p(['boss', 'koenigin']) : n % 10 === 0 ? R.p(['kreuzer', 'festung']) : null;
    let ev = null, wind = 0;
    // Kapseln hängen an der Welle, nicht an der Zahl der Gegner. Sonst heilt ein großer Schwarm mehr, als er schadet.
    const a = Math.round((5 + Math.floor(n * 1.8 + Math.max(0, n - 7) * 1.1)) * N),
      selten = Math.min(1, 14 / a) * (koop ? 0.8 : 1);
    // Asse: doppelt so zäh, viel mehr Punkte, immer mit Kapsel
    const as = w >= 7 ? (Math.min(0.14, 0.03 + n * 0.005) + (koop ? 0.05 : 0)) * selten : 0;
    const neu = (z, type, s = R.i()) => {
      const ass = !GROSS.has(type) && type !== 'schwarm' && R() < as ? 1 : 0,
        kap = !GROSS.has(type) && R() < (type === 'schwarm' ? 0.03 : 0.08 * fak(karte, 'kap') * selten);
      q.push([z, type, ass || kap ? 1 + Math.floor(R() * 3) : 0, s, ass]);
    };
    const anz = x => Math.max(1, Math.round(x * N)),
      spez = e => {
        for (const [ty, ab, ch, zwei] of SPEZ)
          if (w >= ab && R() < ch)
            for (let i = 0, m = anz(n >= zwei ? 2 : 1); i < m; i++)
              neu(e * (m > 1 ? 0.2 + (0.55 * i) / (m - 1) : R.r(0.2, 0.45)), ty);
      };
    if (boss) {
      neu(0.6, boss);
      const s = n % 10 === 5;
      for (let i = 0, m = anz(s ? 4 : 3); i < m; i++) neu((s ? 4 : 6) + (i * (s ? 4 : 6)) / N, 'scout');
      if (w >= 15) neu(8, 'heiler');
      if (koop) for (let i = 0; i < anz(2); i++) neu(9 + i * 4, 'fighter');
    } else {
      const d = Math.max(0.34 - Math.max(0, n - 12) * 0.01, 0.18, 1.3 - n * 0.09) / N,
        W0 = WURF.filter(x => w >= x[1]).map(([ty, , g]) => [ty, g(n) * (K.vor[ty] || 1)]),
        sum = W0.reduce((s, x) => s + x[1], 0);
      for (let i = 0; i < a; i++) {
        let r = R() * sum, ty = 'scout';
        for (const [x, g] of W0) {
          if ((r -= g) < 0) {
            ty = x;
            break;
          }
        }
        const z = i * d + R.r(0, 0.4);
        // ein Schwarm zählt wie zwei Gegner
        if (ty === 'schwarm') {
          const s = R.i();
          for (let j = 0, m = 5 + Math.min(3, Math.floor(n / 6)); j < m; j++) neu(z + j * 0.17, 'schwarm', s);
          i++;
        } else neu(z, ty);
      }
      spez(a * d);
      if (n === 3) neu(3, 'bomber');
      if (n === 2) neu(2, 'fighter');
      const E = zufall(misch(seed, n, 'e')),
        e = a * d + 3,
        wirf = (m, ty, von = 1) => {
          for (let i = 0; i < m; i++) q.push([E.r(von, e), 'stein', 0, E.i(), ty]);
        };
      E();
      /* Katastrophen: eine in Welle 3 oder 4, danach ein bis zwei je fünf Wellen, nie zwei hintereinander. Sie kommen
         reihum aus der gemischten Liste der Karte. */
      const kat = [],
        l = K.ev.slice(),
        O = zufall(misch(seed, 'eo'));
      for (let b = 0; b * 5 < n; b++) {
        const Z = zufall(misch(seed, b, 'ek')), x = Z() < 0.5 ? 0 : 1;
        kat.push(b * 5 + (b ? 1 : 3) + x);
        if (b && Z() < 0.6) kat.push(b * 5 + 3 + x);
      }
      for (let i = l.length - 1; i > 0; i--) {
        const j = Math.floor(O() * (i + 1));
        [l[i], l[j]] = [l[j], l[i]];
      }
      const ki = kat.indexOf(n);
      if (ki >= 0) {
        ev = l[ki % l.length];
        // kein Nebel, wenn Tarndrohnen kommen
        if (ev === 'nebel' && q.some(x => x[1] === 'tarn')) ev = l[(ki + 1) % l.length];
        if (ev === 'stein') wirf(7 + Math.floor(n / 2), 0);
        if (ev === 'blitz') wirf(5 + Math.floor(n / 3), 1);
        if (ev === 'vulkan') wirf(5 + Math.floor(n / 3), 2);
        if (ev === 'lawine') wirf(8 + Math.floor(n / 2), 3);
        if (ev === 'beben') wirf(3 + Math.floor(n / 5), 5);
        if (ev === 'sand') wind = Math.round((E() < 0.5 ? -1 : 1) * E.r(650, 1000));
      } else if (n >= (K.broAb || 8)) wirf(2 + Math.floor(n / 8), K.bro);
    }
    q.sort((x, y) => x[0] - y[0]);
    return { q, ev, wind, boss, tEnde: q.length ? q[q.length - 1][0] : 0 };
  }
  function welle() {
    const n = ++g.wave, P = plan(n, g.seed, MENGE(), g.karte, g.koop);
    Object.assign(g, {
      q: P.q, t: 0, wt: 0, feldN: 0, rest: 0, ev: P.ev, wind: P.wind, boss: P.boss, tEnde: P.tEnde, rueck: false,
      phase: 'kampf', all: P.q.length,
    });
    if (n >= 3 && !g.hilfeWeg) {
      g.hilfeDa = true;
      g.hilfeWeg = true;
    }
    melde('welle', n, P.ev, P.boss, P.wind);
    if (bild() && !on) welleBild(n, P.ev, P.boss);
  }
  const IMANFLUG = {
    boss: 'Träger im Anflug', kreuzer: 'Schlachtkreuzer im Anflug', koenigin: 'Schwarmkönigin im Anflug',
    festung: 'Sternfestung im Anflug',
  };
  /* Ansage einer Welle. Beginnt ein neuer Akt, kommt erst der Wandel der Karte. */
  function welleBild(n, ev, boss) {
    const z = g.tages ? ` von ${TAGW}` : '', a = akt(n);
    if (n > 1 && a !== akt(n - 1)) {
      msg(KARTEN[g.karte].akt[a - 1], 2600, 1);
      shake = 0.6;
      ton('wandel');
    }
    szene(g.karte, a, true);
    msg(
      boss
        ? `Welle ${n}${z}: ${IMANFLUG[boss]}`
        : ev
          ? `Welle ${n}${z} · ${EVT[ev][0]}: ${EVT[ev][1]}`
          : `Welle ${n}${z}`,
      ev ? 3400 : 1900,
      1
    );
    ton(boss ? 'bossAn' : 'welle');
  }
  /* Ein Brocken der Sorte a fällt. Sein Ort folgt aus Start, Tempo und Schwerkraft (gr), so rechnen Server und Browser
     dasselbe. */
  function brockenNeu(o) {
    const s = { id: g.nid++, x: o.x0, y: o.y0, t0: g.tau, weg: 0, d: BROCKEN[o.a], gr: 0, ...o };
    g.stein.push(s);
    melde('sn', s);
  }
  function stein(s, a = 0) {
    const R = zufall(s),
      v = LV[g.lv].v,
      x = R.r(-30, W + 30),
      o = {
        a, x0: x, y0: -30, vx: R.r(-40, 40) + (W / 2 - x) * 0.1, vy: R.r(110, 165) * v, r: R.r(13, 24), hp: 2, f: R.i(),
      };
    if (a === 1) Object.assign(o, { x0: R.r(40, W - 40), vx: R.r(-30, 30), vy: R.r(62, 92) * v, r: 17 });
    // steigt aus dem Krater in der Mitte auf
    if (a === 2) {
      const vy = -R.r(250, 320), gr = 175, T = (-vy + Math.sqrt(vy * vy + 2 * gr * (H * 0.58 - 60))) / gr;
      Object.assign(o, {
        x0: W / 2 + R.r(-14, 14), y0: H * 0.42, vy, gr, vx: (W / 2 + R.r(-W * 0.42, W * 0.42) - W / 2) / T,
        r: R.r(15, 21),
      });
    }
    if (a === 3) {
      const l = R() < 0.5 ? -1 : 1;
      Object.assign(o, {
        x0: l < 0 ? -20 : W + 20, y0: R.r(H * 0.28, H * 0.46), vx: -l * R.r(60, 170) * Math.max(1, W / 800),
        vy: R.r(-50, 0), gr: R.r(42, 66) * v, r: R.r(12, 22),
      });
    }
    if (a === 5) Object.assign(o, { vy: R.r(70, 100) * v, r: R.r(19, 28), hp: 4 });
    brockenNeu(o);
  }
  /* Dauert eine Welle zu lange, ziehen sich die übrigen Gegner zurück. So kann keiner endlos Punkte sammeln. */
  function rueckzug() {
    g.rueck = true;
    for (const e of g.en) if (!e.weg) e.flucht = 1;
    melde('rueck');
    if (bild() && !on) msg(g.boss ? 'Der Boss zieht sich zurück' : 'Die Drohnen ziehen sich zurück', 2000, 1);
  }
  /* Welle geschafft: fallende Kapseln einsammeln, Bonus, „Unberührt“, dann Verbesserung oder Ende des Tages-Einsatzes
     */
  function geschafft() {
    const n = g.wave,
      m = g.tu.filter(u => u.aktiv);
    g.rest = 0;
    for (const c of g.kap.slice()) sammle(c, null);
    for (const u of m) punkte(u, 50 * n);
    if (!m.length) punkte(null, 50 * n);
    g.unbW = 0;
    if (g.ev) {
      g.kat++;
      g.katM |= 1 << Object.keys(EVT).indexOf(g.ev);
    }
    if (!g.wt) {
      const x = Math.round(75 * n * LV[g.lv].m);
      for (const u of m) punkte(u, x);
      if (!m.length) punkte(null, x);
      g.unb++;
      g.unbW = x;
      melde('unb', x);
    }
    if (g.tages && n >= TAGW) {
      for (const u of m) punkte(u, g.hp * 20 * LV[g.lv].m);
      ende(true);
      return;
    }
    g.phase = 'laden';
    melde('laden');
  }
  function ende(sieg) {
    if (g.aus) return;
    g.aus = true;
    g.fertig = !!sieg;
    g.phase = 'aus';
    melde('ende', sieg ? 1 : 0);
  }
  /* Ein Schritt der Regeln */
  function schritt(dt) {
    const d = dt * zf(), st = stoert();
    g.uhr += dt;
    g.zeit += dt;
    g.tau += d;
    if (st) for (const u of g.tu) u.fBis = Math.max(u.fBis, g.uhr - dt) + dt;
    else g.emp = Math.max(0, g.emp - dt);
    g.zl = Math.max(0, g.zl - dt);
    g.kup = Math.max(0, g.kup - dt);
    if (!g.aus && g.hp > 0) g.hp = Math.min(100, g.hp + g.regen * dt);
    for (const u of g.tu) {
      heizt(u, g.koop ? g.uhr - LAG : g.uhr);
      if (g.uhr > u.comboBis) u.combo = 1;
      if (u.aktiv && u.feuer && u.rq < 0 && g.uhr >= u.next) feuer(u, g.uhr, u.a);
    }
    if (g.phase === 'kampf') {
      g.t += d;
      while (g.q.length && g.q[0][0] <= g.t && (g.en.length < MAXEN || g.q[0][1] === 'stein')) {
        const [, ty, kp, s, x] = g.q.shift();
        ty === 'stein' ? stein(s, x) : spawn(ty, kp, s, x ? { ass: 1 } : undefined);
      }
      if (!g.rueck && !g.demo && !g.q.length && g.en.some(e => !e.weg) && g.t > g.tEnde + (g.boss ? 150 : 90))
        rueckzug();
    }
    feinde(d);
    if (g.aus) return;
    wirken(dt);
    if (g.aus) return;
    if (jetztEv('tornado')) {
      schluck(b => imWirbel(b));
      if ((g.wirbT = (g.wirbT || 0) - dt) <= 0) {
        g.wirbT = 0.8;
        for (const e of lebend()) if (!gross(e) && imWirbel(e, e.r * 0.6)) hurt(e, 1, e.x, e.y, null, 'kraft');
      }
    }
    for (const b of g.my) {
      b.l -= dt;
      if (b.l > 0 && kugel(b, dt)) b.l = 0;
    }
    g.my = g.my.filter(b => b.l > 0 && b.y > -40 && b.x > -RAND && b.x < W + RAND);
    for (const b of g.foe) {
      if (b.weg) continue;
      const s = g.tau - b.t0;
      b.x = b.x0 + b.vx * s;
      b.y = b.y0 + b.vy * s + 0.5 * b.gr * s * s;
      if (b.y >= b.Y) {
        aufprall(b, b.d);
        if (g.aus) return;
      }
    }
    for (const c of g.kap.slice()) {
      const s = g.uhr - c.t0;
      c.y = c.y0 + 55 * s;
      c.x = c.x0 + Math.sin(s * 2) * 6;
      if (c.y > H - 70 && !c.dead) {
        if (lb('mag')) {
          sammle(c, null);
          continue;
        }
        c.dead = 1;
        melde('kw', c, -2);
      }
    }
    for (const s of g.stein) {
      if (s.weg) continue;
      const z = g.tau - s.t0;
      s.x = s.x0 + s.vx * z;
      s.y = s.y0 + s.vy * z + 0.5 * s.gr * z * z;
      if (s.y >= H - 60 && s.vy + s.gr * z > 0) {
        aufprall(s, s.d);
        if (g.aus) return;
      }
    }
    if (g.koop) {
      faellig();
      if (g.aus) return;
    }
    g.foe = g.foe.filter(b => !b.dead);
    g.kap = g.kap.filter(c => !c.dead);
    g.stein = g.stein.filter(s => !s.dead);
    staffel(dt);
    if (
      g.phase === 'kampf' &&
      !g.demo &&
      !g.q.length &&
      !g.en.length &&
      !g.foe.length &&
      !g.stein.length &&
      (g.rest += dt) > 1
    )
      geschafft();
  }

  /* ---------- Rückblick für den Server: Ein Schuss trifft, was der Schütze gesehen hat ---------- */
  const LISTEN = () => [g.en, g.foe, g.kap, g.stein];
  function merke(T) {
    const f = [T];
    for (const l of LISTEN()) for (const o of l) f.push(o, o.x, o.y, o.z || 1, o.u || 0);
    g.hist.push(f);
    while (g.hist.length > 2 && g.hist[1][0] < T - 0.6) g.hist.shift();
  }
  /* Stellt alle auf ihre Orte zur Zeit T. zurueck() setzt alles wieder auf jetzt. */
  function damals() {
    const jetzt = new Map();
    for (const l of LISTEN()) for (const o of l) jetzt.set(o, [o.x, o.y, o.z, o.u]);
    let fi = 0;
    const zu = T => {
      const h = g.hist;
      if (!h.length) return;
      while (fi < h.length - 1 && h[fi + 1][0] <= T) fi++;
      const f = h[fi];
      for (const o of jetzt.keys()) o.nix = 1;
      for (let i = 1; i < f.length; i += 5) {
        const o = f[i];
        if (jetzt.has(o)) {
          o.nix = 0;
          o.x = f[i + 1];
          o.y = f[i + 2];
          if (o.z !== undefined) o.z = f[i + 3];
          if (o.type && o.u !== undefined) o.u = f[i + 4];
        }
      }
    };
    zu.zurueck = () => {
      for (const [o, [x, y, z, u]] of jetzt) {
        o.nix = 0;
        o.x = x;
        o.y = y;
        if (z !== undefined) o.z = z;
        if (o.type && u !== undefined) o.u = u;
      }
    };
    return zu;
  }
  /* Kugeln bs, abgefeuert zur Sichtzeit Tv: erst durch die Vergangenheit bis jetzt, danach fliegen sie weiter wie alle
     */
  function rueck(bs, Tv) {
    const lag = g.uhr - Tv;
    if (lag <= 0 || !g.hist.length) return;
    const zu = damals(), dS = 1 / 40;
    REW = { T: Tv };
    try {
      for (let s = 0; s < lag; s += dS) {
        REW.T = Tv + s;
        zu(REW.T);
        const st = Math.min(dS, lag - s);
        for (const b of bs) if (b.l > 0 && kugel(b, st)) b.l = 0;
      }
    } finally {
      zu.zurueck();
      REW = null;
    }
    for (const b of bs) b.l -= lag;
  }
  function railDamals(u, a, q, Tv) {
    const zu = g.hist.length ? damals() : null;
    if (zu) {
      REW = { T: Tv };
      zu(Tv);
    }
    try {
      return railgun(u, a, q);
    } finally {
      if (zu) {
        zu.zurueck();
        REW = null;
      }
    }
  }

  /* ---------- Verbesserungen ----------
     art: n normal, r Risiko (ab Welle 3, höchstens eine pro Auswahl, jede nur einmal), k Kombo (kommt zuerst), s
     stapelbar (bis Stufe 5, füllt auf).
     b: gilt für die gemeinsame Basis statt fürs eigene Geschütz. Im Koop merkt sich jedes Geschütz trotzdem, was es
     selbst genommen hat (für die Kombos).
     AUS: aus welchen zwei Verbesserungen eine Kombo entsteht. Verbesserungen ohne eigenen Wert in neuTu wirken über lv
     und lb, also über ihre Stufe. */
  const M = (id, art, b, name, text, ok, an, icon) => ({ id, art, b, name, text, ok, an, icon }),
    lv = (u, id) => u.mods[id] || 0,
    lb = id => g.mods[id] || 0;
  const AUS = {
      gatling: ['twin', 'fast'], kette: ['burst', 'emp'], stoer: ['dmg', 'jam'], lanze: ['durch', 'cool'],
      echo: ['lader', 'emp'], nova: ['krit', 'burst'], phoenix: ['not', 'regen'], bruch: ['jagd', 'schwung'],
    },
    reif = id => u => !lv(u, id) && AUS[id].every(x => lv(u, x) > 0);
  const MOD = [
    M(
      'twin',
      'n',
      0,
      'Doppelrohr',
      'Zwei Schüsse auf einmal',
      u => !u.twin,
      u => {
        u.twin = 1;
      },
      'M7 20V5M17 20V5M4 5h6M14 5h6'
    ),
    M(
      'cool',
      'n',
      0,
      'Kühlrippen',
      'Das Rohr erhitzt sich 30 % langsamer',
      u => lv(u, 'cool') < 3,
      u => {
        u.heatK *= 0.7;
      },
      'M12 3v18M4 7l16 10M20 7L4 17'
    ),
    M(
      'fast',
      'n',
      0,
      'Schnellfeuer',
      '22 % mehr Schüsse pro Sekunde',
      u => lv(u, 'fast') < 2,
      u => {
        u.rate *= 1.22;
      },
      'M4 6l7 6-7 6M12 6l7 6-7 6'
    ),
    M(
      'dmg',
      'n',
      0,
      'Fokuslinse',
      'Jeder Schuss macht 1 Schaden mehr',
      u => lv(u, 'dmg') < 2,
      u => {
        u.dmg++;
      },
      'M12 7a5 5 0 1 0 .01 0M12 1v4M12 19v4M1 12h4M19 12h4'
    ),
    M(
      'burst',
      'n',
      0,
      'Splitter',
      'Abschüsse beschädigen Gegner daneben',
      u => !u.burst,
      u => {
        u.burst = 1;
      },
      'M12 2v6M12 16v6M2 12h6M16 12h6M5 5l4 4M19 19l-4-4M19 5l-4 4M5 19l4-4'
    ),
    M(
      'durch',
      'n',
      0,
      'Durchschuss',
      'Deine Schüsse fliegen durch den ersten Gegner hindurch',
      u => !u.pi,
      u => {
        u.pi = 1;
      },
      'M2 12h20M17 7l5 5-5 5M8 6v12M12 8v8'
    ),
    M(
      'lader',
      'n',
      0,
      'Ladespule',
      'Deine Fähigkeit lädt 25 % schneller',
      u => lv(u, 'lader') < 2,
      u => {
        u.fk *= 0.75;
      },
      'M6 4h12M6 20h12M8 4c0 5 8 5 8 8s-8 3-8 8M16 4c0 5-8 5-8 8s8 3 8 8'
    ),
    M(
      'vorrat',
      'n',
      1,
      'Kapselverstärker',
      'Kapseln wirken doppelt so stark',
      () => !g.dop,
      () => {
        g.dop = 1;
      },
      'M9 3h6l4 9-4 9H9L5 12zM9 12h6M12 9v6'
    ),
    M(
      'fix',
      'n',
      1,
      'Reparatur',
      'Schild sofort um 45 aufladen',
      () => g.hp < 85,
      () => {
        g.hp = Math.min(100, g.hp + 45);
      },
      'M12 4v16M4 12h16'
    ),
    M(
      'jam',
      'n',
      1,
      'Störsender',
      'Feindliche Schüsse fliegen 25 % langsamer',
      () => g.slow > 0.5,
      () => {
        g.slow *= 0.75;
      },
      'M3 12h4l2-7 4 14 3-10 2 3h3'
    ),
    M(
      'emp',
      'n',
      1,
      'EMP-Spule',
      'Der EMP lädt 35 % schneller',
      () => g.empMax > 6,
      () => {
        g.empMax *= 0.65;
      },
      'M13 2L5 14h6l-1 8 9-13h-6z'
    ),
    M(
      'regen',
      'n',
      1,
      'Generator',
      'Der Schild lädt sich langsam von selbst auf',
      () => g.regen < 1.8,
      () => {
        g.regen += 0.9;
      },
      'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z'
    ),
    M(
      'krit',
      'n',
      0,
      'Schwachstelle',
      'Jeder fünfte Treffer ist kritisch: dreifacher Schaden',
      u => !lv(u, 'krit'),
      () => {},
      'M12 2v5M12 17v5M2 12h5M17 12h5M12 8l1.200 2.800L16 12l-2.800 1.200L12 16l-1.200-2.800L8 12l2.800-1.200z'
    ),
    M(
      'frost',
      'n',
      0,
      'Frostgeschosse',
      'Getroffene Drohnen fliegen und feuern 2 Sekunden lang halb so schnell',
      u => !lv(u, 'frost'),
      () => {},
      'M12 2v20M4 7l16 10M20 7 4 17M9 3l3 3 3-3M9 21l3-3 3 3'
    ),
    M(
      'konter',
      'n',
      0,
      'Konterfeuer',
      'Jeder Schuss, den du abfängst, springt mit 2 Schaden auf die nächste Drohne über',
      u => !lv(u, 'konter'),
      () => {},
      'M3 12h11M10 7l5 5-5 5M21 5v14M18 8v8'
    ),
    M(
      'jagd',
      'n',
      0,
      'Großwildjäger',
      '50 % mehr Schaden an Bossen und Kolossen',
      u => !lv(u, 'jagd'),
      () => {},
      'M12 3a9 9 0 1 0 .01 0M12 8a4 4 0 1 0 .01 0M12 1v4M12 19v4M1 12h4M19 12h4'
    ),
    M(
      'schwung',
      'n',
      0,
      'Schwungrad',
      'Trifft ein Railgun-Schuss mindestens 3 Gegner, ist sie nach einer Sekunde wieder bereit',
      u => !lv(u, 'schwung'),
      () => {},
      'M12 3a9 9 0 1 1-8 5M4 3v5h5M12 8v4l3 2'
    ),
    M(
      'mag',
      'n',
      1,
      'Magnetfeld',
      'Kapseln gehen nicht mehr verloren: Was unten ankommt, wird eingesammelt',
      () => !lb('mag'),
      () => {},
      'M5 4v8a7 7 0 0 0 14 0V4h-4v8a3 3 0 0 1-6 0V4zM5 8h4M15 8h4'
    ),
    M(
      'rec',
      'n',
      1,
      'Recycling',
      'Jeder zehnte Abschuss lädt den Schild um 3 auf',
      () => lb('rec') < 2,
      () => {},
      'M8 6l4-4 4 7M12 2 7 11M4 13l-1 6h8M3 19l5-8M20 13l1 6h-6M15 22v-6'
    ),
    M(
      'feld',
      'n',
      1,
      'Abwehrfeld',
      'Der erste Treffer jeder Welle prallt am Schild ab',
      () => lb('feld') < 2,
      () => {},
      'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM8 12l3 3 5-6'
    ),
    M(
      'not',
      'n',
      1,
      'Letzte Reserve',
      'Fällt der Schild auf null, springt er einmal auf 30 zurück',
      () => !lb('not'),
      () => {},
      'M12 21C5 16 3 12 3 8a4 4 0 0 1 9-2 4 4 0 0 1 9 2c0 4-2 8-9 13zM7 11h3l1-3 2 6 1-3h3'
    ),
    M(
      'over',
      'r',
      0,
      'Überladung',
      '2 Schaden mehr pro Schuss. Dafür heizt das Rohr doppelt so schnell.',
      u => !u.over,
      u => {
        u.over = 1;
        u.dmg += 2;
      },
      'M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-6 1 1 2 2 3 2 0-2-1-4 0-6z'
    ),
    M(
      'glas',
      'r',
      0,
      'Glaskanone',
      '1 Schaden mehr pro Schuss. Dafür dauert Überhitzen doppelt so lang.',
      u => !u.glas,
      u => {
        u.glas = 1;
        u.dmg++;
      },
      'M12 3 20 10 12 21 4 10zM12 3v6l-3 3 4 3-1 6'
    ),
    M(
      'turbo',
      'r',
      0,
      'Turbolader',
      '40 % mehr Schüsse pro Sekunde. Dafür lädt die Railgun doppelt so lang nach.',
      u => !u.turbo,
      u => {
        u.turbo = 1;
        u.rate *= 1.4;
      },
      'M12 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M12 10c0-4 1-7 4-7 2 0 2 3 0 5M14 12c4 0 7 1 7 4 0 2-3 2-5 0M12 14c0 4-1 7-4 7-2 0-2-3 0-5M10 12c-4 0-7-1-7-4 0-2 3-2 5 0'
    ),
    M(
      'kurz',
      'r',
      0,
      'Kurzschluss',
      'Deine Fähigkeit lädt 45 % schneller. Dafür heizt jeder Einsatz das Rohr zur Hälfte auf.',
      u => !u.kurz,
      u => {
        u.kurz = 1;
        u.fk *= 0.55;
      },
      'M4 12h5l2-7 3 14 2-7h4M19 4l-2 4h3l-2 4'
    ),
    M(
      'wut',
      'r',
      0,
      'Berserker',
      'Unter halbem Schild schießt du 50 % schneller. Dafür heizt das Rohr immer 20 % mehr.',
      u => !lv(u, 'wut'),
      u => {
        u.heatK *= 1.2;
      },
      'M4 4l5 6-2 1 5 4-2 1 4 5M20 4l-5 6 2 1-5 4M12 2v7'
    ),
    M(
      'spann',
      'r',
      0,
      'Überspannung',
      'Die Railgun macht doppelten Schaden und lädt 30 % schneller. Dafür feuert das Rohr 25 % langsamer.',
      u => !lv(u, 'spann'),
      u => {
        u.rate *= 0.75;
      },
      'M3 20 14 9M12 4l8 8M15 3l6 6M3 14l4 7M8 9l2-5M15 16l5-2'
    ),
    M(
      'gatling',
      'k',
      0,
      'Gatling',
      'Doppelrohr und Schnellfeuer werden eins: Das Rohr dreht beim Feuern bis aufs Doppelte hoch und heizt 25 % weniger.',
      reif('gatling'),
      u => {
        u.gatling = 1;
        g.gatling++;
      },
      'M5 9h14M5 12h14M5 15h14M3 7v10M21 7v10'
    ),
    M(
      'kette',
      'k',
      0,
      'Kettenblitz',
      'Splitter und deine EMP-Spule werden eins: Jeder Abschuss springt auf zwei Drohnen in der Nähe über.',
      reif('kette'),
      u => {
        u.kette = 1;
      },
      'M4 4l6 6-3 2 7 8M14 20l1-6 3 1 2-7'
    ),
    M(
      'stoer',
      'k',
      0,
      'Störfokus',
      'Fokuslinse und dein Störsender werden eins: Deine Schüsse gehen durch die Schilde der Schildträger.',
      reif('stoer'),
      u => {
        u.stoer = 1;
      },
      'M12 3a9 9 0 0 1 0 18M9 12h12M17 8l4 4-4 4'
    ),
    M(
      'lanze',
      'k',
      0,
      'Plasmalanze',
      'Durchschuss und Kühlrippen werden eins: Deine Schüsse durchschlagen alles, auch die Panzerung eines Kolosses.',
      reif('lanze'),
      u => {
        u.lanze = 1;
        u.pi = 9;
      },
      'M3 21 17 7M14 4l6 6M17 7l4-4M6 14l4 4'
    ),
    M(
      'echo',
      'k',
      0,
      'Echo',
      'Ladespule und deine EMP-Spule werden eins: Jeder Einsatz deiner Fähigkeit lädt den EMP zur Hälfte auf.',
      reif('echo'),
      u => {
        u.echo = 1;
      },
      'M12 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M7 7a7 7 0 0 0 0 10M17 7a7 7 0 0 1 0 10M4 4a11 11 0 0 0 0 16M20 4a11 11 0 0 1 0 16'
    ),
    M(
      'nova',
      'k',
      0,
      'Nova',
      'Schwachstelle und Splitter werden eins: Kritische Treffer explodieren und treffen alles in der Nähe.',
      reif('nova'),
      () => {},
      'M12 2l2 7 7-2-5 5 5 5-7-2-2 7-2-7-7 2 5-5-5-5 7 2z'
    ),
    M(
      'phoenix',
      'k',
      0,
      'Phönix',
      'Letzte Reserve und dein Generator werden eins: Die Reserve kommt nach jedem Boss zurück und löst einen EMP aus.',
      reif('phoenix'),
      () => {
        g.notW = 0;
      },
      'M12 21c-5-2-6-6-4-10 1 2 2 3 3 3-1-4 1-8 5-11-1 4 3 6 3 11 0 4-3 6-7 7zM3 8l4 3M21 8l-4 3'
    ),
    M(
      'bruch',
      'k',
      0,
      'Sturmbrecher',
      'Großwildjäger und Schwungrad werden eins: Ein Railgun-Treffer lässt einen Boss 2,5 Sekunden lang verstummen.',
      reif('bruch'),
      () => {},
      'M13 2 5 13h5l-2 9 11-13h-6l3-7zM3 4l4 4M21 20l-4-4'
    ),
    M(
      'zelle',
      's',
      1,
      'Verstärkte Zellen',
      'Treffer am Schild machen 10 % weniger Schaden',
      () => lb('zelle') < 5,
      () => {
        g.schildK *= 0.9;
      },
      'M4 7h14v10H4zM18 10h2v4h-2M8 7v10M12 7v10'
    ),
    M(
      'mech',
      's',
      0,
      'Feinmechanik',
      '6 % mehr Schüsse pro Sekunde',
      u => lv(u, 'mech') < 5,
      u => {
        u.rate *= 1.06;
      },
      'M15 3a5 5 0 0 0-4 7l-8 8 3 3 8-8a5 5 0 0 0 7-4l-3 3-3-1-1-3z'
    ),
    M(
      'kond',
      's',
      1,
      'Kondensator',
      'Der EMP lädt 8 % schneller',
      () => lb('kond') < 5,
      () => {
        g.empMax *= 0.92;
      },
      'M2 12h8M14 12h8M10 5v14M14 5v14'
    ),
    M(
      'ziel',
      's',
      0,
      'Zielrechner',
      'Deine Kombo hält 0,6 Sekunden länger',
      u => lv(u, 'ziel') < 5,
      u => {
        u.kz++;
      },
      'M12 4a8 8 0 1 0 .01 0M12 8a4 4 0 1 0 .01 0M12 1v6M12 17v6M1 12h6M17 12h6'
    ),
    M(
      'kuehl',
      's',
      0,
      'Kühlmittel',
      'Das Rohr erhitzt sich 8 % langsamer',
      u => lv(u, 'kuehl') < 5,
      u => {
        u.heatK *= 0.92;
      },
      'M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11z'
    ),
  ];
  const MODI = Object.fromEntries(MOD.map(m => [m.id, m]));
  /* Stufe, die eine Karte gerade hätte (für „Stufe n/5“) */
  const stufe = (u, m) => (m.b ? lb(m.id) : lv(u, m.id)) + 1;
  /* Auswahl für Geschütz u. ohne: Basis-Verbesserungen, die im Koop schon ein anderer angeboten bekommt. alt: Karten,
     die beim Neuauslosen nicht wiederkommen. Gleiche Saat, gleiche Karten. */
  function angebot(u, ohne, alt) {
    const R = zufall(misch(g.seed, g.wave, 'l', u.seat, alt ? alt.join() : '')),
      frei = m => m.ok(u) && !(m.b && ohne && ohne.has(m.id)) && !(alt && alt.includes(m.id));
    const mische = l => {
        for (let i = l.length - 1; i > 0; i--) {
          const j = Math.floor(R() * (i + 1));
          [l[i], l[j]] = [l[j], l[i]];
        }
        return l;
      },
      art = a => mische(MOD.filter(m => m.art === a && frei(m)));
    // jedes zweite Mal passt eine Karte zu dem, was man schon hat
    const k = art('k'),
      n = art('n'),
      r = g.wave >= 3 ? art('r') : [],
      s = art('s'),
      l = k.slice(0, 1),
      i = R() < 0.5 ? n.findIndex(m => paare(u, m.id).some(p => p[2])) : -1;
    if (i > 0) n.unshift(...n.splice(i, 1));
    if (r.length && R() < 0.4) l.push(r[0]);
    for (const m of n) if (l.length < 3) l.push(m);
    for (const m of s) if (l.length < 3) l.push(m);
    if (ohne) for (const m of l) if (m.b) ohne.add(m.id);
    return l.map(m => m.id);
  }
  /* Kombos, die mit der Karte id noch möglich sind: [Name der Kombo, Name der anderen Hälfte, hat u die schon?] */
  const paare = (u, id) =>
    Object.keys(AUS)
      .filter(c => AUS[c].includes(id) && !lv(u, c))
      .map(c => {
        const p = AUS[c].find(x => x !== id);
        return [MODI[c].name, MODI[p].name, lv(u, p) > 0];
      });
  /* Neu auslosen: am Anfang einmal, nach jedem Boss einmal mehr. Gibt es nichts anderes mehr, bleibt der Wurf erhalten.
     */
  function neuLos(u, l, ohne) {
    if (!(u.wurf > 0) || !l) return null;
    const n = angebot(u, ohne, l);
    if (!n.length) return null;
    u.wurf--;
    return n;
  }
  /* Karte id für Geschütz u nehmen. Geht sie nicht mehr (im Koop hat vielleicht ein anderer schneller gewählt), gibt es
     300 Punkte. */
  function nimm(u, id) {
    const m = MODI[id];
    if (!m || !m.ok(u)) {
      punkte(u, 300);
      return false;
    }
    m.an(u);
    u.mods[id] = lv(u, id) + 1;
    if (m.b) g.mods[id] = lb(id) + 1;
    return true;
  }
  /* Was in Welle n kommt, für die Vorschau beim Verbessern */
  function vorschau(n) {
    const P = plan(n, g.seed, MENGE(), g.karte, g.koop);
    if (P.boss)
      return {
        boss: 'Ein Träger mit Begleitschutz', kreuzer: 'Ein Schlachtkreuzer mit Begleitschutz',
        koenigin: 'Eine Schwarmkönigin mit Begleitschutz', festung: 'Eine Sternfestung mit Begleitschutz',
      }[P.boss];
    const z = {};
    for (const [, ty] of P.q) if (ty !== 'stein') z[ty] = (z[ty] || 0) + 1;
    const neu = [
      'koloss', 'stoerer', 'sniper', 'leger', 'heiler', 'schild', 'sturz', 'teiler', 'tarn', 'schwarm', 'bomber',
    ]
      .filter(x => z[x])
      .slice(0, 4)
      .map(x => ART[x][2]);
    return `${Object.values(z).reduce((a, b) => a + b, 0)} Gegner${neu.length ? ', dabei ' + neu.join(', ') : ''}${P.ev ? '. ' + EVT[P.ev][0] + ': ' + EVT[P.ev][1] : ''}`;
  }
  /* Beim Verbessern schon malen, was die nächste Welle zeigt, dann ruckelt nichts */
  const vormalen = n =>
    setTimeout(() => {
      const G = on ? on.g : g;
      if (G && SZ && !G.aus) szeneHolen(G.karte, akt(n));
    }, 80);

  /* ---------- Allein spielen und Tages-Einsatz ---------- */
  /* Uhr der Seite, nach der Uhr des Servers gestellt (wenn er erreichbar war). Daraus der Berliner Tag. */
  const uhrJetzt = () => (window.Konto && Konto.jetzt ? Konto.jetzt() : Date.now()),
    heute = () => ERFOLGE.tag(uhrJetzt()),
    tagNr = d => ERFOLGE.nr(d);
  /* Stand des Tages-Einsatzes: mit Konto die Werte vom Server, sonst die aus diesem Browser */
  /* Der Browser zählt jede Runde sofort mit, der Server erst, wenn sie angekommen ist. Darum gilt jeweils der bessere
     Wert. */
  function tagStand() {
    const k = window.Konto && Konto.werte && Konto.werte('bf'),
      l = (S.erf && S.erf.bf && S.erf.bf.w) || {},
      h = tagNr(heute()),
      c = { heute: h, frei: k && Konto.frei ? Konto.frei() : null };
    const je = w => ({
        serie: ERFOLGE.wert('bf', 'serie', w, c), gesichert: w.serieTag === h, fertig: w.tagF === h,
        best: w.tagD === h ? w.tagP || 0 : 0,
      }),
      a = je(l),
      b = k ? je(k) : a;
    // konto: angemeldet, auch ohne Battlefront-Werte
    return {
      serie: Math.max(a.serie, b.serie), gesichert: a.gesichert || b.gesichert, fertig: a.fertig || b.fertig,
      best: Math.max(a.best, b.best), konto: !!(window.Konto && Konto.name && Konto.name()),
    };
  }
  const rest = () => {
    const m = Math.max(0, Math.floor(ERFOLGE.rest(uhrJetzt()) / 60000)), h = Math.floor(m / 60);
    return `Noch ${h ? h + ' Std. ' : ''}${m % 60} Min. bis 0 Uhr`;
  };
  const tage = n => (n === 1 ? '1 Tag' : n + ' Tage');
  function tagPanel() {
    const T = tagStand();
    return `<section class="tagp"><h3>Tages-Einsatz</h3><p>${TAGW} Wellen auf Veteran, heute für alle gleich. Spiel jeden Tag mindestens bis Welle 2, dann wächst deine Serie.</p><p class="klein">Karte heute: ${KARTEN[tagKarte(misch('bf-tag-' + heute()))].n}</p>
  <dl><div><dt>Serie</dt><dd>${tage(T.serie)}</dd></div><div><dt>Heute</dt><dd>${T.fertig ? 'geschafft' : T.gesichert ? 'gesichert' : 'offen'}</dd></div><div><dt>Bestes heute</dt><dd>${T.best ? num(T.best) : '–'}</dd></div></dl>
  <p class="klein" id="bfRest">${rest()}</p><button class="btn" data-act="tag">Tages-Einsatz starten</button></section>`;
  }
  const meinTu = () => (on ? on.u : g && g.tu[0]);
  /* Was die Musik wissen muss (siehe start in bfklang.js) */
  const musik = () =>
    BFK.start(() => {
      const G = on ? on.g : g;
      return {
        ka: G.karte, ak: akt(G.wave), w: G.wave, ph: G.phase, boss: !!G.boss && G.en.some(gross), hp: G.hp,
        en: G.en.length, zl: G.zl, ev: G.ev,
      };
    });
  /* Neue Runde. art: 'tag' für den Tages-Einsatz, 'koop' wenn der Server sie gestartet hat */
  function start(art) {
    rail = null;
    fire = false;
    fx = [];
    tx = [];
    msgLeer();
    if (art === 'koop') {
      resize(true);
      hudZeigen(true);
      musik();
      return;
    }
    on = null;
    const tages = art === 'tag', tag = tages ? heute() : null, seed = tages ? misch('bf-tag-' + tag) : frisch();
    if (window.Konto) Konto.start('bf', tages);
    g = neuG({
      karte: tages ? tagKarte(seed) : kWahl(), lv: tages ? 1 : S.lvl.bf, seed, tages, fest: tages, tag,
      Rh: zufall(misch(seed, 'h')),
    });
    g.tu = [neuTu(0, { touch: ST.touch, fa: fWahl() })];
    resize(true);
    musik();
    welle();
    msg(`${KARTEN[g.karte].n}: ${KARTEN[g.karte].k}`, 2600, 1);
    hudZeigen(true);
  }
  /* Gewählte Karte (-1: jedes Mal eine andere) und Fähigkeit */
  let letzteK = -1;
  const kGew = () => (Number.isInteger(S.bfK) && KARTEN[S.bfK] ? S.bfK : -1),
    fWahl = () => (FAEH[S.bfF] ? S.bfF : 0);
  const kWahl = () => {
    let i = kGew();
    if (i < 0)
      do i = irnd(0, KARTEN.length - 1);
      while (i === letzteK);
    return (letzteK = i);
  };
  /* Was eine Runde für Konto und Erfolge meldet. ab: abgebrochen */
  /* Was darüber hinaus für Erfolge zählt. Der Server nutzt dieselbe Liste für den Koop. */
  const zahlen = (G, u) => ({
    karte: G.karte,
    traeger: G.traeger,
    kreuzer: G.kreuzer,
    koenigin: G.koenigin,
    festung: G.festung,
    kat: G.kat,
    katM: G.katM,
    ass: u.ass,
    stoerS: u.stoerS,
    fa: u.fa,
    faN: u.faN,
    faK: u.faK,
    schwarm: u.je.schwarm || 0,
    koloss: u.je.koloss || 0,
    mine: u.je.mine || 0,
    kombos: MOD.filter(m => m.art === 'k' && u.mods[m.id]).length,
  });
  const bericht = (G, u, ab) => ({
    ...zahlen(G, u), zeit: Math.round(G.zeit), lv: G.lv, welle: G.wave, punkte: u.score, abschuesse: u.kills,
    schuesse: u.shots, treffer: u.hits, rail: u.rail, kapseln: u.kap, unb: G.unb, gatling: u.gatling ? 1 : 0,
    tages: G.tages ? 1 : 0, tag: G.tag, fertig: G.fertig ? 1 : 0, ab: ab ? 1 : 0,
  });
  function melden(ab) {
    if (!g || g.demo || g.koop || g.gemeldet) return;
    g.gemeldet = true;
    const u = g.tu[0], r = (S.rec.bf = S.rec.bf || { score: 0, wave: 0, kills: 0, shots: 0, hits: 0, runs: 0 });
    r.score = Math.max(r.score, u.score);
    r.wave = Math.max(r.wave, g.wave);
    r.kills += u.kills;
    r.shots += u.shots;
    r.hits += u.hits;
    r.runs++;
    r.k = r.k || {};
    r.k[g.karte] = Math.max(r.k[g.karte] || 0, u.score);
    save();
    // erst eintragen, dann den Bericht zeigen (Serie, Bestes heute)
    if (window.Konto) Konto.lauf('bf', bericht(g, u, ab));
    report();
  }
  /* Wer mitten im Spiel geht, dessen Runde zählt ab Welle 2 trotzdem (wichtig für die Serie) */
  function quit() {
    if (g && !g.demo && !g.koop && !g.aus && g.wave >= 2) melden(true);
  }
  function fertig() {
    const u = g.tu[0], r = S.rec.bf, alt = r ? r.score : 0, T0 = g.tages ? tagStand() : null;
    melden(false);
    const T = g.tages ? tagStand() : null, neu = !g.tages && u.score > alt, sieg = g.fertig;
    boom(W / 2, H - 60, sieg ? 1.4 : 2.4, sieg ? 24 : 50);
    ton(sieg ? 'sieg' : 'verloren');
    fire = false;
    rail = null;
    const res = `<dl class="res"><div style="grid-column:1/-1"><dt>Karte</dt><dd>${KARTEN[g.karte].n}</dd></div><div><dt>Punkte</dt><dd>${num(u.score)}</dd></div><div><dt>Welle</dt><dd>${g.wave}${g.tages ? ' von ' + TAGW : ''}</dd></div><div><dt>Abschüsse</dt><dd>${u.kills}</dd></div><div><dt>Trefferquote</dt><dd>${u.shots ? Math.round((u.hits / u.shots) * 100) : 0} %</dd></div>${g.unb ? `<div><dt>Unberührte Wellen</dt><dd>${g.unb}</dd></div>` : ''}${u.ass ? `<div><dt>Asse</dt><dd>${u.ass}</dd></div>` : ''}${g.kat ? `<div><dt>Katastrophen überstanden</dt><dd>${g.kat}</dd></div>` : ''}${g.tages ? `<div><dt>Serie</dt><dd>${tage(T.serie)}</dd></div>` : ''}</dl>`;
    const txt = g.tages
      ? `${sieg ? `Alle ${TAGW} Wellen gehalten.` : g.wave >= 2 ? `Bis Welle ${g.wave} gehalten.` : 'Welle 1 nicht geschafft, die Serie zählt erst ab Welle 2.'}${T.gesichert && !T0.gesichert ? ' Deine Serie für heute ist gesichert.' : ''}${T.best === u.score && u.score > 0 ? ' Dein bestes Ergebnis heute.' : ''}`
      : neu
        ? 'Neuer Rekord!'
        : `Dein Rekord: ${num(Math.max(alt, u.score))} Punkte`;
    over(
      `<div class="box"><h2>${g.tages ? (sieg ? 'Tages-Einsatz geschafft' : 'Tages-Einsatz vorbei') : 'Stellung verloren'}</h2><p>${txt}</p>${res}${g.tages ? `<p class="klein">${T.konto ? 'Die Tages-Bestenliste wird alle 5 Minuten neu berechnet.' : 'Mit Konto kommst du auch in die Tages-Bestenliste.'}</p>` : ''}<div class="stack row"><button class="btn" data-act="${g.tages ? 'tag' : 'start'}">Nochmal</button><button class="btn alt" data-act="menu">Zum Menü</button></div></div>`
    );
    // danach fliegen die übrigen Drohnen im Hintergrund weiter
    g.demo = true;
  }
  function report() {
    const r = S.rec.bf, T = tagStand();
    put('bfr-s', r ? num(r.score) : '0');
    put('bfr-w', r ? r.wave : '0');
    put('bfr-k', r ? num(r.kills) : '0');
    put('bfr-h', r && r.shots ? Math.round((r.hits / r.shots) * 100) + ' %' : '0 %');
    put('bfr-t', tage(T.serie));
    put('bfr-b', T.best ? num(T.best) : '–');
  }

  /* ---------- Verbesserung wählen ---------- */
  let offer = [];
  const TAGN = { k: 'Kombo', r: 'Risiko' };
  const karte = (u, id, i) => {
    const m = MODI[id], z = m.art === 's' ? `Stufe ${stufe(u, m)}/5` : TAGN[m.art] || '';
    return `<button class="card ${m.art}" data-act="mod" data-i="${i}">${z ? `<em>${z}</em>` : ''}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${m.icon}"/></svg><b>${m.name}</b><span>${m.text}</span>${paare(
      u,
      id
    )
      .slice(0, 2)
      .map(([c, p, da]) => `<small class="${da ? 'da' : ''}">Mit ${p}: ${c}</small>`)
      .join('')}</button>`;
  };
  const wurfKnopf = n =>
    n > 0 ? `<button class="btn alt wurf" data-act="wurf">Neu auslosen <small>noch ${n} Mal</small></button>` : '';
  function shop() {
    const u = g.tu[0];
    g.phase = 'wahl';
    offer = angebot(u);
    if (!offer.length) {
      punkte(u, 300);
      welle();
      return;
    }
    hudZeigen();
    karten(u);
    ton('geschafft');
    vormalen(g.wave + 1);
  }
  const wahlTon = id => ton({ k: 'wahlK', r: 'wahlR' }[MODI[id].art] || 'wahl');
  function karten(u) {
    setMode('pick');
    menu(
      `<div class="box wide"><h2>Welle ${g.wave}${g.tages ? ' von ' + TAGW : ''} überstanden</h2>${g.unbW ? `<p class="unb">Unberührt! +${num(g.unbW)} Punkte</p>` : ''}<p>Wähl eine Verbesserung. Als Nächstes: ${vorschau(g.wave + 1)}.</p><div class="cards">${offer.map((id, i) => karte(u, id, i)).join('')}</div>${wurfKnopf(u.wurf)}</div>`
    );
    $('menu').querySelector('.card').focus({ preventScroll: true });
  }
  function wuerfeln() {
    if (on) {
      const s = on.shop;
      if (s && !s.gew && s.wurf > 0) {
        Netz.sag(['nl', s.n]);
        ton('wurf');
      }
      return;
    }
    if (!g || g.phase !== 'wahl') return;
    const l = neuLos(g.tu[0], offer);
    if (l) {
      offer = l;
      karten(g.tu[0]);
      ton('wurf');
    }
  }
  function take(i) {
    const id = offer[i];
    if (!id || !g || g.phase !== 'wahl') return;
    offer = [];
    nimm(g.tu[0], id);
    wahlTon(id);
    setMode('play');
    $('cv').focus({ preventScroll: true });
    welle();
    if (g.tages && g.wave === 2) msg('Serie für heute gesichert', 2400, 1);
  }

  /* ---------- Ablauf allein ---------- */
  function effekte(dt) {
    for (const f of fx) {
      f.l -= dt;
      if (f.k === 'bit') {
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.vy += 260 * dt;
        f.a += dt * 5;
      }
    }
    for (const f of fx)
      if (f.k === 'rauch') {
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.s += 16 * dt;
      }
    altT = Math.max(0, altT - dt);
    fx = fx.filter(f => f.l > 0);
    for (const x of tx) {
      x.l -= dt;
      x.y -= 34 * dt;
    }
    tx = tx.filter(x => x.l > 0);
  }
  /* Erdbeben: das Rohr schwankt um diesen Winkel */
  const wackel = () => (jetztEv('beben') ? Math.sin(t * 7.3) * 0.045 + Math.sin(t * 12.1) * 0.025 : 0),
    zielWinkel = u => clamp(winkel(sockel(u.seat), aim.x, aim.y) + wackel(), -STEIL, STEIL);
  function zielen(dt) {
    const d = dir();
    if (d.x || d.y) ziele(aim.x + d.x * 560 * dt, aim.y + d.y * 560 * dt);
  }
  function update(dt) {
    t += dt;
    shake = Math.max(0, shake - dt);
    msgSchritt(dt);
    if (on) {
      koop(dt);
      return;
    }
    if (!g || g.demo) return;
    zielen(dt);
    const u = g.tu[0];
    u.a = zielWinkel(u);
    u.feuer = (fire || ST.keys.has('Space')) && !rail;
    schritt(dt);
    effekte(dt);
    if (g.aus) {
      fertig();
      return;
    }
    if (g.phase === 'laden') {
      shop();
      return;
    }
    hudZeigen();
  }
  /* ---------- Anzeigen ---------- */
  let hudS = '';
  function hudZeigen(neu) {
    const G = on ? on.g : g, u = meinTu();
    if (!G || !u || !$('bfW')) return;
    const T = G.uhr, w = G.wave, boss = G.en.find(gross), st = stoert();
    if (st && !hudZeigen.st) ton('stoer');
    hudZeigen.st = st;
    const noch = on ? on.noch : G.q.filter(x => x[1] !== 'stein').length + G.en.filter(e => !e.weg).length;
    put('bfW', w ? `Welle ${w}${G.tages ? '/' + TAGW : ''}` : 'Welle 1');
    put('bfN', noch === 1 ? '1 Gegner' : noch + ' Gegner');
    put('bfS', num(u.score));
    put('bfC', '×' + Math.floor(u.combo));
    if (on) put('bfT', `Team ${num(on.team)}`);
    const ef = [];
    if (T < u.dreiBis) ef.push(`Dreifachschuss ${Math.ceil(u.dreiBis - T)} s`);
    if (G.zl > 0) ef.push(`Zeitlupe ${Math.ceil(G.zl)} s`);
    if (G.kup > 0) ef.push(`Reflektor ${Math.ceil(G.kup)} s`);
    if (G.ev && G.phase === 'kampf') ef.push(EVT[G.ev][0] + (G.wind ? (G.wind > 0 ? ' →' : ' ←') : ''));
    if (st) ef.push('Störer aktiv');
    const s = ef.join(' · ');
    if (s !== hudS) {
      hudS = s;
      put('bfFx', s);
    }
    const bb = $('bfBoss');
    if (bb) {
      if (!!boss === bb.hidden || neu) {
        bb.hidden = !boss;
        if (boss) put('bfBn', ART[boss.type][2]);
      }
      if (boss) {
        const v =
          boss.type === 'boss' ? boss.cores.reduce((a, c) => a + Math.max(0, c), 0) / (boss.cm * 3) : boss.hp / boss.hm;
        bb.style.setProperty('--v', clamp(v, 0, 1) * 100 + '%');
        bb.classList.toggle('wild', !!(boss.wild || boss.offen));
      }
    }
    const cells = $('bfH').children, n = Math.ceil((G.hp / 100) * cells.length);
    if (hudZeigen.n !== n || neu) {
      hudZeigen.n = n;
      [...cells].forEach((c, i) => (c.className = i < n ? 'on' : ''));
      $('bfH').dataset.low = n < 4;
    }
    const h = $('bfHeat'), hot = u.hotBis > T;
    h.classList.toggle('hot', hot);
    h.style.setProperty('--h', hot ? clamp(1 - (u.hotBis - T) / HOT(u), 0, 1) : u.heat);
    h.classList.toggle('boost', T < u.boostBis);
    const r = $('bfR'), cd = RCD(u), bereit = T >= u.railBis;
    r.style.setProperty('--c', bereit ? 1 : clamp(1 - (u.railBis - T) / cd, 0, 1));
    r.classList.toggle('ready', bereit && u.rq < 0);
    r.classList.toggle('lade', u.rq >= 0);
    r.classList.toggle('scharf', !!rail && rail.scharf);
    const A = $('bfA'), fb = T >= u.fBis && !st;
    if (neu || hudZeigen.f !== u.fa) {
      hudZeigen.f = u.fa;
      A.querySelector('path').setAttribute('d', FAEH[u.fa].icon);
      A.setAttribute('aria-label', 'Fähigkeit: ' + FAEH[u.fa].n);
    }
    A.style.setProperty('--c', T >= u.fBis ? 1 : clamp(1 - (u.fBis - T) / FCD(u), 0, 1));
    A.classList.toggle('ready', fb);
    A.classList.toggle('ion', st);
    const e = $('bfE'), ion = G.ev === 'ion' && G.phase === 'kampf';
    e.style.setProperty('--c', ion ? 0 : 1 - G.emp / G.empMax);
    e.classList.toggle('ready', !G.emp && !ion);
    e.classList.toggle('ion', ion);
    if (ion !== hudZeigen.ion || neu) {
      hudZeigen.ion = ion;
      e.innerHTML = ion ? 'EMP<small>gestört</small>' : `EMP${ST.touch ? '' : ' <kbd>E</kbd>'}`;
    }
    const v = $('bfV'), da = on ? on.hilfeDa : G.hilfeDa && !G.hilfe;
    if (v.hidden === da) v.hidden = !da;
    if (on && da) put('bfVn', on.hilfeN ? `${on.hilfeN}/2` : '');
  }

  /* ---------- Bedienung ---------- */
  /* rail: Railgun wird gerade bedient. scharf: am Handy getippt, der nächste Druck aufs Spielfeld lädt. lade: lädt
     gerade. */
  function kuehlen() {
    const u = meinTu(), G = on ? on.g : g;
    if (!u || !G || ST.mode !== 'play' || G.aus) return;
    const T = on ? Netz.zeit() : G.uhr, r = kuehl(u, T);
    if (!r) return;
    if (on) Netz.sag(['k', Math.round(T * 1000)]);
    if (r > 0) {
      msg('Perfekt gekühlt: 4 Sekunden Dauerfeuer', 1600, 2);
      ton('kuehl');
    } else {
      msg('Daneben', 1200, 2);
      ton('daneben');
    }
  }
  function empLos() {
    const G = on ? on.g : g;
    if (!G || ST.mode !== 'play' || G.aus) return;
    if (G.ev === 'ion' && G.phase === 'kampf') {
      msg('Der Ionensturm stört den EMP', 1300, 1);
      ton('fehler');
      return;
    }
    if (on) {
      if (!G.emp) Netz.sag(['e']);
      return;
    }
    emp(g.tu[0]);
  }
  function faehigLos() {
    const G = on ? on.g : g, u = meinTu();
    if (!G || !u || ST.mode !== 'play' || G.aus) return;
    const T = on ? Netz.zeit() : G.uhr, st = stoert();
    if (st || T < u.fBis) {
      msg(st ? 'Ein Störer blockiert deine Fähigkeit' : `${FAEH[u.fa].n} lädt noch nach`, 1100, 0);
      ton('fehler');
      return;
    }
    if (on) {
      Netz.sag(['a', Math.round(aim.x), Math.round(aim.y)]);
      return;
    }
    faehig(u, aim.x, aim.y);
  }
  function hilfeLos() {
    const G = on ? on.g : g;
    if (!G || ST.mode !== 'play' || G.aus) return;
    if (on) {
      if (on.hilfeDa) Netz.sag(['v']);
      return;
    }
    hilfe(g.tu[0], false);
  }
  let railT = null; // Ladeton, hört beim Loslassen auf
  function railAuf(q) {
    // laden beginnen. q: Q-Taste, Knopf oder Tipp aufs Spielfeld
    const u = meinTu(),
      G = on ? on.g : g;
    if (!u || !G || G.aus || ST.mode !== 'play' || u.rq >= 0) return;
    const T = on ? Netz.zeit() : G.uhr;
    if (!railAn(u, T)) {
      msg('Railgun lädt noch nach', 900, 0);
      ton('fehler');
      return;
    }
    rail = { lade: true, quelle: q || 'q' };
    fire = false;
    if (on) Netz.sag(['rs', Math.round(T * 1000)]);
    railT = ton('railLade', sockel(u.seat).x);
  }
  function railZu(abbruch) {
    // loslassen: feuern
    const u = meinTu(),
      G = on ? on.g : g;
    rail = null;
    if (railT) {
      railT.stopp();
      railT = null;
    }
    if (!u || !G || u.rq < 0) return;
    if (abbruch) {
      u.rq = -1;
      if (on) Netz.sag(['rx']);
      return;
    }
    const T = on ? Netz.zeit() : G.uhr, a = zielWinkel(u), q = railLos(u, T, a);
    if (q < 0) {
      if (on) Netz.sag(['rx']);
      return;
    }
    shake = Math.max(shake, 0.15);
    ton('railSchuss', sockel(u.seat).x);
    if (on) {
      Netz.sag(['r', Math.round(a * 1000), Math.round(T * 1000)]);
      strahl(u, a, -1);
      return;
    }
    railgun(u, a, q);
  }
  const toW = (x, y) => ziele(x / k - ox, y / k - oy - (ST.touch ? 46 : 0));

  /* ---------- Bild ---------- */
  function boom(x, y, s, n = 12) {
    if (calm) n = Math.min(n, 6);
    fx.push({ k: 'ring', x, y, l: 0.45, m: 0.45, s: 70 * s });
    fx.push({ k: 'fire', x, y, l: 0.38, m: 0.38, s: 46 * s });
    if (!calm && s >= 0.7 && fx.length < 260)
      for (let i = 0; i < 3 + s; i++)
        fx.push({
          k: 'rauch', x: x + rnd(-16, 16) * s, y: y + rnd(-12, 12) * s, vx: rnd(-20, 20), vy: rnd(-36, -8),
          l: rnd(0.6, 1.3), m: 1.3, s: rnd(14, 24) * s,
        });
    for (let i = 0; i < n; i++) {
      const a = rnd(0, TAU), v = rnd(60, 260) * s;
      fx.push({
        k: 'bit', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, l: rnd(0.4, 1), m: 1, s: rnd(2, 6) * s,
        c: pick(['#ffb27a', '#ff6a2d', '#4a626a', '#cfe6e6']), a: rnd(0, 6),
      });
    }
  }
  /* Strahl der Railgun. n: wie viele getroffen (-1: steht noch nicht fest) */
  function strahl(u, a, n) {
    const s = sockel(u.seat), x = s.x + Math.sin(a) * s.l, y = s.y - Math.cos(a) * s.l;
    fx.push({
      k: 'rail', x, y, x2: x + Math.sin(a) * 1500, y2: y - Math.cos(a) * 1500, l: 0.38, m: 0.38, c: FARBE[u.seat],
    });
    if (n >= 3 && u === meinTu()) msg(`Railgun: ${n} auf einen Streich`, 1400, 0);
  }
  const FARBE = ['#4fd8e8', '#ffb27a', '#c7b3ff'], SITZ = ['Mitte', 'Bunker links', 'Bunker rechts'];
  const sichtbar = e => e.type !== 'tarn' || e.sicht > 0,
    puls = (v, a = 0) => (calm ? 0 : Math.sin(t * v + a));
  const kreis = (c, x, y, r, f) => {
    c.fillStyle = f;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();
  };
  const linie = (c, x, y, x2, y2) => {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x2, y2);
    c.stroke();
  };
  const hell = (c, f) => {
    c.save();
    c.globalCompositeOperation = 'lighter';
    f();
    c.restore();
  };
  /* Ein Gegner: fertiges Bild aus bfbild.js, dazu alles, was sich bewegt oder leuchtet */
  function ship(c, e) {
    const v = sichtbar(e),
      al = e.type === 'fighter' ? clamp(e.z * 1.6, 0.35, 1) : v ? 1 : 0.08 + 0.05 * puls(7, e.p),
      T = e.type;
    c.save();
    c.translate(e.x, e.y);
    c.scale(e.z, e.z);
    c.rotate(e.a || 0);
    c.globalAlpha = al;
    if (e.ass)
      hell(c, () => {
        c.globalAlpha = al * (0.5 + 0.15 * puls(5, e.p));
        BFB.leucht(c, '#ffc93d', 0, 0, e.r * 1.5, e.r * 1.1);
      });
    if (T === 'festung') hell(c, () => BFB.leucht(c, e.wild ? '#ff4a2d' : '#4fd8ff', 0, 0, 150));
    BFB.flieger(c, T, k * ST.dpr, t + e.p, { weiss: e.hit > 0 && v, matt: v ? 1 : 5 });
    c.globalAlpha = 1;
    if (T === 'boss') {
      CORE.forEach(([x, y], i) => {
        const an = e.cores[i] > 0;
        kreis(c, x, y, 24, '#0c161b');
        c.strokeStyle = '#8fa8b0';
        c.lineWidth = 2;
        c.beginPath();
        c.arc(x, y, 21, 0, TAU);
        c.stroke();
        if (an) {
          hell(c, () => BFB.leucht(c, '#ff6a2d', x, y, 38 + 4 * puls(6, i)));
          kreis(c, x, y, 14 + 2 * puls(6, i), '#ff6a2d');
          kreis(c, x, y, 7, '#ffe3d0');
        } else kreis(c, x, y, 14, '#1a2328');
      });
      for (const [x, y] of HANGAR) {
        c.fillStyle = e.offen ? '#ffb27a' : '#22333a';
        c.globalAlpha = e.offen ? 0.65 + 0.3 * puls(9) : 1;
        c.fillRect(x - 18, y - 5, 36, 11);
        c.globalAlpha = 1;
      }
    }
    if (T === 'kreuzer') {
      const x = e.u * 150, y = 30;
      kreis(c, x, y, 22, '#0c161b');
      hell(c, () => BFB.leucht(c, e.wild ? '#ff4a2d' : '#ffb27a', x, y, 40 + 4 * puls(7)));
      kreis(c, x, y, 13 + 2 * puls(7), e.wild ? '#ff4a2d' : '#ffb27a');
      kreis(c, x, y, 5, '#fff3e2');
    }
    if (T === 'koenigin') {
      const o = e.offen;
      if (o) hell(c, () => BFB.leucht(c, '#ff5a6a', 0, 6, 74 + 6 * puls(5)));
      kreis(c, 0, 6, 30, '#2a0d16');
      if (o) {
        for (let i = 0; i < 7; i++) {
          const a = i * 0.9 + t * 0.5, r = i ? 16 : 0;
          kreis(c, Math.cos(a) * r, 6 + Math.sin(a) * r, 6 + 1.5 * puls(8, i), i % 2 ? '#ff8a8a' : '#ffc2a8');
        }
      }
      c.fillStyle = '#8a5a62';
      c.strokeStyle = '#170b10';
      c.lineWidth = 1.5;
      for (let i = 0; i < 6; i++) {
        c.save();
        c.translate(0, 6);
        c.rotate((i * TAU) / 6);
        c.translate(0, o ? -36 : 0);
        c.scale(1, o ? 0.45 : 1);
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(-20, -14, -15, -31);
        c.quadraticCurveTo(0, -38, 15, -31);
        c.quadraticCurveTo(20, -14, 0, 0);
        c.fill();
        c.stroke();
        c.restore();
      }
    }
    if (T === 'festung') {
      for (let i = 0; i < 6; i++) {
        const a = e.u + ((i + 0.5) * TAU) / 6, h = e.cores[i] / (e.cm || 1);
        if (!(h > 0)) {
          c.strokeStyle = '#4fd8ff';
          c.globalAlpha = 0.16;
          c.lineWidth = 2;
          c.setLineDash([3, 7]);
          c.beginPath();
          c.arc(0, 0, 96, a - 0.42, a + 0.42);
          c.stroke();
          c.setLineDash([]);
          c.globalAlpha = 1;
          continue;
        }
        c.save();
        c.translate(Math.cos(a) * 92, Math.sin(a) * 92);
        c.rotate(a + Math.PI / 2);
        c.globalAlpha = 0.55 + 0.45 * Math.min(1, h);
        BFB.flieger(c, 'platte', k * ST.dpr, t);
        c.restore();
      }
      hell(c, () => BFB.leucht(c, e.wild ? '#ff4a2d' : '#ffb27a', 0, 0, 34 + 4 * puls(6)));
      kreis(c, 0, 0, 11 + 2 * puls(6), '#fff3e2');
    }
    if (e.lade > 0)
      hell(c, () =>
        BFB.leucht(
          c,
          '#ff3d1f',
          0,
          T === 'festung' ? 0 : 44,
          26 + 34 * (1 - Math.min(1, e.lade / 2) + (on ? 0.4 + 0.3 * puls(12) : 0))
        )
      );
    if (e.sal > 0)
      hell(c, () => {
        c.globalAlpha = 0.6 + 0.35 * puls(24);
        BFB.leucht(c, '#ffb03a', 0, 18, e.r * 1.1, 46);
      });
    c.globalAlpha = 1;
    if (e.kalt > 0 || e.stumm > 0)
      hell(c, () => {
        c.globalAlpha = 0.55;
        BFB.leucht(c, '#7fd4ff', 0, 0, e.r * 1.3, e.r);
      });
    c.globalAlpha = 1;
    if (T === 'mine') hell(c, () => BFB.leucht(c, '#ff3d1f', 0, 0, 16 + 9 * puls(6, e.p)));
    if (T === 'stoerer' && !calm) {
      c.strokeStyle = '#e06bff';
      c.lineWidth = 1.6;
      for (let i = 0; i < 3; i++) {
        const u = (t * 0.9 + i / 3) % 1;
        c.globalAlpha = (1 - u) * 0.6;
        c.beginPath();
        c.arc(0, -30, 8 + u * 46, -2.5, -0.64);
        c.stroke();
      }
      c.globalAlpha = 1;
    }
    if (T === 'sniper' && e.ph === 1) hell(c, () => BFB.leucht(c, '#ff4a2d', 0, 38, 14 + 6 * puls(18)));
    if (e.ass) {
      c.fillStyle = '#ffd36b';
      c.strokeStyle = '#3a2500';
      c.lineWidth = 1;
      const y = -e.r * 0.8 - 22;
      c.beginPath();
      c.moveTo(-11, y);
      c.lineTo(-7, y - 8);
      c.lineTo(-3, y - 2);
      c.lineTo(0, y - 11);
      c.lineTo(3, y - 2);
      c.lineTo(7, y - 8);
      c.lineTo(11, y);
      c.lineTo(9, y + 5);
      c.lineTo(-9, y + 5);
      c.closePath();
      c.fill();
      c.stroke();
    }
    if (v && e.hp < e.hm && !gross(e)) {
      const y = -e.r * 0.8 - 12;
      c.fillStyle = '#04151bcc';
      c.fillRect(-31, y - 1, 62, 7);
      c.fillStyle = e.ass ? '#ffd36b' : '#ff6a2d';
      c.fillRect(-30, y, (60 * Math.max(0, e.hp)) / e.hm, 5);
    }
    c.restore();
  }
  /* Schildträger: goldene Linien zu allen Drohnen, die er gerade schützt */
  function schilde(c, G) {
    if (jetztEv('sonne')) return;
    for (const s of G.en) {
      if (s.type !== 'schild' || s.aus > 0 || s.tot) continue;
      const l = G.en.filter(
        o =>
          o !== s &&
          o.type !== 'schild' &&
          o.type !== 'mine' &&
          !gross(o) &&
          sichtbar(o) &&
          Math.hypot(o.x - s.x, o.y - s.y) < SCHUTZ
      );
      if (!l.length) continue;
      c.strokeStyle = '#ffd36b';
      c.lineWidth = 1.6;
      c.globalAlpha = 0.55;
      c.setLineDash([5, 6]);
      c.beginPath();
      for (const o of l) {
        c.moveTo(s.x, s.y - 14 * s.z);
        c.lineTo(o.x, o.y);
      }
      c.stroke();
      c.setLineDash([]);
      c.globalAlpha = 0.32 + 0.1 * puls(5);
      c.lineWidth = 2;
      for (const o of l) {
        c.beginPath();
        c.arc(o.x, o.y, o.r * o.z * 0.9, Math.PI * 1.05, Math.PI * 1.95);
        c.stroke();
      }
      c.globalAlpha = 1;
    }
  }
  function kapsel(c, o) {
    const [, col, ch] = KAP[o.k];
    c.save();
    c.translate(o.x, o.y);
    hell(c, () => {
      c.globalAlpha = 0.7 + 0.2 * puls(6);
      BFB.leucht(c, col, 0, 0, 30);
    });
    c.rotate(calm ? 0 : Math.sin(t * 3 + o.id) * 0.2);
    c.fillStyle = '#0c1f26';
    c.strokeStyle = col;
    c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(-9, -14);
    c.lineTo(9, -14);
    c.lineTo(16, 0);
    c.lineTo(9, 14);
    c.lineTo(-9, 14);
    c.lineTo(-16, 0);
    c.closePath();
    c.fill();
    c.stroke();
    c.strokeStyle = '#ffffff55';
    c.lineWidth = 1;
    linie(c, -8, -11, 8, -11);
    c.fillStyle = col;
    c.font = '600 15px ' + F;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(ch, 0, 1);
    c.restore();
  }
  /* Ein Geschütz. Sitz 0 ist das große in der Mitte, 1 und 2 stehen auf den Bunkern. */
  function turm(c, u, G, ich) {
    const s = sockel(u.seat),
      T = G.uhr,
      hot = u.hotBis > T ? 1 : clamp(u.heat, 0, 1),
      sc = k * ST.dpr,
      gr = u.seat === 0;
    c.save();
    c.translate(s.x, s.y);
    c.rotate(u.a);
    c.save();
    c.translate(0, gr ? -48 : -28);
    BFB.flieger(c, gr ? 'rohr' : 'rohr2', sc, t);
    c.restore();
    if (gr && u.gatling) {
      c.fillStyle = '#22333a';
      c.fillRect(-19, -70 + (calm ? 0 : (t * 60) % 6), 38, 4);
    }
    if (hot > 0.05) {
      c.fillStyle = '#ff7a2d';
      c.globalAlpha = hot * 0.85;
      if (gr) {
        c.fillRect(-18, -92, 17, 12);
        c.fillRect(1, -92, 17, 12);
      } else c.fillRect(-9, -62, 18, 11);
      hell(c, () => {
        c.globalAlpha = hot * 0.7;
        BFB.leucht(c, '#ff6a1f', 0, gr ? -86 : -56, gr ? 34 : 22);
      });
      c.globalAlpha = 1;
    }
    c.restore();
    if (gr) {
      c.save();
      c.translate(s.x, H - 40);
      BFB.flieger(c, 'fuss', sc, t);
      c.restore();
      if (on) {
        c.fillStyle = FARBE[0];
        c.fillRect(s.x - 16, H - 34, 20, 7);
      }
    } else {
      c.fillStyle = '#4b626a';
      c.beginPath();
      c.arc(s.x, s.y + 4, 15, Math.PI, TAU);
      c.fill();
      c.strokeStyle = '#b7cad0';
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(s.x, s.y + 4, 13, Math.PI * 1.1, Math.PI * 1.6);
      c.stroke();
      c.fillStyle = FARBE[u.seat];
      c.fillRect(s.x - 9, s.y, 18, 4);
    }
    if (on) {
      const p = on.ps[u.seat];
      if (p) {
        const y = gr ? H - 10 : s.y - 76; // auf den Bunkern über dem Rohr: unten liegen dort die Anzeigen
        c.font = '600 13px ' + F;
        c.textAlign = 'center';
        c.fillStyle = '#04151b';
        c.fillText(ich ? 'Du' : p.n, s.x + 1, y + 1);
        c.fillStyle = u.aktiv ? FARBE[u.seat] : '#8fa3a8';
        c.fillText(ich ? 'Du' : p.n, s.x, y);
      }
    }
  }
  /* Ein Blitz von oben, gezackt */
  function zacken(c, x, y, y2, s) {
    c.strokeStyle = '#e8f2ff';
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(x, y);
    for (let i = 0; y < y2; i++) {
      x += (BFB.kr(s + i) - 0.5) * 62;
      y += 16 + BFB.kr(s + i + 40) * 30;
      c.lineTo(x, y);
      if (i === 4) {
        c.lineTo(x + 46, y + 38);
        c.moveTo(x, y);
      }
    }
    c.stroke();
  }
  /* Katastrophen hinter den Gegnern: Gewitter, Vulkan, Lawine, Wirbelsturm. x,y laufen über die sichtbare Fläche */
  function katHinten(c, ev) {
    if (ev === 'blitz' || ev === 'tornado') {
      c.fillStyle = '#070c1670';
      c.fillRect(0, 0, VW, VH);
      if (SZ.ka !== 1) BFB.vorn(c, 4, 1, t, VW, VH, 1.6);
      const s = Math.floor(t * 1.6), u = t * 1.6 - s;
      if (ev === 'blitz' && !calm && BFB.kr(s * 7) > 0.45 && u < 0.22) {
        c.fillStyle = '#dcecff';
        c.globalAlpha = 0.16 * (1 - u / 0.22);
        c.fillRect(0, 0, VW, VH);
        c.globalAlpha = 1 - u / 0.22;
        hell(c, () => zacken(c, VW * (0.1 + 0.8 * BFB.kr(s * 3 + 1)), 0, VH * 0.6, s * 17));
        c.globalAlpha = 1;
      }
    }
    if (ev === 'vulkan') {
      const y = oy + H * 0.42;
      hell(c, () => {
        BFB.leucht(c, '#ff5a1f', VW / 2, y, 230 + 16 * puls(5), 200);
        for (let i = 0; i < 16; i++) {
          const u = (t * 0.9 + BFB.kr(i)) % 1, a = (BFB.kr(i + 30) - 0.5) * 2;
          c.globalAlpha = 1 - u;
          BFB.leucht(
            c,
            '#ffb03a',
            VW / 2 + a * 150 * u,
            y - u * (1.35 - u) * 230 * (0.5 + BFB.kr(i + 60) * 0.7),
            8 * (1 - u * 0.5)
          );
        }
      });
      c.globalAlpha = 1;
    }
    if (ev === 'lawine') {
      for (let i = 0; i < 44; i++) {
        const l = i % 2 ? 1 : -1,
          u = (t * (0.2 + 0.12 * BFB.kr(i)) + BFB.kr(i + 9)) % 1,
          x = VW / 2 + l * (VW * 0.56 - u * VW * 0.42 * (0.5 + BFB.kr(i + 4) * 0.6)),
          y = VH * 0.36 + u * u * (VH * 0.5) + BFB.kr(i + 2) * 30,
          r = 26 + 58 * u;
        c.globalAlpha = Math.sin(u * Math.PI) * 0.34;
        BFB.leucht(c, '#e4f1fb', x, y, r, r * 0.72);
      }
      c.globalAlpha = 1;
    }
  }
  function wirbel(c, G) {
    // Wirbelsturm in Weltkoordinaten, genau dort, wo er in den Regeln steht
    const x0 = wirbelX(),
      sch = y => (Math.sin(t * 2.2 + ((H - 72 - y) / (H * 0.82)) * 5) * 9 * (H - 72 - y)) / (H * 0.82),
      weit = y => (20 + (H - y) * 0.07) * 1.15,
      ys = [];
    for (let y = H - 72; y > H * 0.12; y -= 14) ys.push(y);
    const v = c.createLinearGradient(x0 - 70, 0, x0 + 70, 0);
    v.addColorStop(0, '#8f7f6600');
    v.addColorStop(0.25, '#a8947099');
    v.addColorStop(0.45, '#d9c6a0b8');
    v.addColorStop(0.7, '#6f6250b0');
    v.addColorStop(1, '#5b504200');
    c.fillStyle = v;
    c.beginPath();
    ys.forEach(y => c.lineTo(x0 + sch(y) - weit(y), y));
    ys.reverse().forEach(y => c.lineTo(x0 + sch(y) + weit(y), y));
    c.fill();
    for (let i = 0; i < 46; i++) {
      const u = i / 45,
        y = H - 72 - u * (H * 0.82),
        b = 20 + (H - y) * 0.07 + 14 * u,
        x = x0 + Math.sin(t * 2.2 + u * 5) * 9 * u;
      c.globalAlpha = 0.62 - 0.2 * u;
      BFB.leucht(
        c,
        ['#c9b48e', '#6f675e', '#a3947c'][i % 3],
        x + Math.sin(t * 9 + i * 1.9) * b * 0.4,
        y,
        b * (1.35 + u * u * 1.1),
        19
      );
    }
    for (let i = 0; i < 14; i++) {
      const a = t * 2.4 + i * 0.45;
      c.globalAlpha = 0.4;
      BFB.leucht(c, '#a08e74', x0 + Math.cos(a) * 62, H - 74 + Math.sin(a) * 9, 46, 20);
    }
    c.strokeStyle = '#efe3cc';
    c.lineWidth = 2;
    for (let i = 0; i < 13; i++) {
      const u = (i / 13 + t * 0.13) % 1, y = H - 76 - u * H * 0.78, b = 20 + (H - y) * 0.07;
      c.globalAlpha = 0.45 * Math.sin(u * Math.PI);
      c.beginPath();
      c.ellipse(x0 + Math.sin(t * 2.2 + u * 5) * 9 * u, y, b * 1.12, 7, 0, t * 7 + i, t * 7 + i + 3.4);
      c.stroke();
    }
    for (let i = 0; i < 18; i++) {
      const a = t * (3 + BFB.kr(i) * 3) + i, u = BFB.kr(i + 50), y = H - 72 - u * H * 0.6, b = 34 + (H - y) * 0.09;
      c.globalAlpha = 0.8;
      c.fillStyle = '#5b5046';
      c.fillRect(x0 + Math.cos(a) * b, y + Math.sin(a) * 8, 4 + 3 * BFB.kr(i + 3), 3);
    }
    c.globalAlpha = 1;
  }
  /* Katastrophen über allem: Sand, Sonne, Gravitationswelle, Staub beim Beben */
  function katVorn(c, G, ev) {
    if (ev === 'sand') {
      const l = Math.sign(G.wind) || 1;
      c.fillStyle = '#c98f4a38';
      c.fillRect(0, 0, VW, VH);
      for (let i = 0; i < (calm ? 14 : 36); i++) {
        const x =
          ((((BFB.kr(i) * (VW + 400) + l * t * (420 + 300 * BFB.kr(i + 3))) % (VW + 400)) + VW + 400) % (VW + 400)) -
          200,
          y = VH * BFB.kr(i + 70);
        c.globalAlpha = 0.1 + 0.14 * BFB.kr(i + 8);
        BFB.leucht(c, '#e2b070', x, y, 90 + 130 * BFB.kr(i + 5), 12 + 26 * BFB.kr(i + 6));
      }
      c.strokeStyle = '#ffe6b8';
      c.lineWidth = 1.3;
      c.globalAlpha = 0.3;
      c.beginPath();
      for (let i = 0; i < (calm ? 20 : 70); i++) {
        const x =
          ((((BFB.kr(i + 200) * (VW + 80) + l * t * (700 + 500 * BFB.kr(i + 4))) % (VW + 80)) + VW + 80) % (VW + 80)) -
          40,
          y = VH * BFB.kr(i + 300);
        c.moveTo(x, y);
        c.lineTo(x + l * (18 + 26 * BFB.kr(i)), y + 2);
      }
      c.stroke();
      c.globalAlpha = 1;
    }
    if (ev === 'sonne') {
      hell(c, () => {
        c.globalAlpha = 0.75 + 0.12 * puls(2.4);
        BFB.leucht(c, '#ffb03a', VW * 0.82, VH * 0.04, VW * 0.62, VH * 0.8);
        c.globalAlpha = 0.4 + 0.2 * puls(5.1);
        for (let i = 0; i < 4; i++)
          BFB.leucht(c, ['#ff7a3a', '#ffd36b'][i & 1], VW * (0.82 - i * 0.17), VH * (0.04 + i * 0.16), 24 + i * 14);
      });
      c.globalAlpha = 1;
      c.fillStyle = '#ff8a2f14';
      c.fillRect(0, 0, VW, VH);
    }
    if (ev === 'gravi') {
      c.strokeStyle = '#b9a6ff';
      for (let i = 0; i < 6; i++) {
        const u = ((calm ? 0.5 : t * 0.22) + i / 6) % 1;
        c.globalAlpha = 0.34 * Math.sin(u * Math.PI);
        c.lineWidth = 2 + 9 * u;
        c.beginPath();
        c.ellipse(VW / 2, VH * 0.32, u * VW * 0.72, u * VH * 0.6, 0, 0, TAU);
        c.stroke();
      }
      c.globalAlpha = 1;
      c.fillStyle = '#5a3cc81a';
      c.fillRect(0, 0, VW, VH);
    }
    if (ev === 'beben') {
      for (let i = 0; i < 16; i++) {
        const u = (t * 0.7 + BFB.kr(i)) % 1;
        c.globalAlpha = 0.3 * (1 - u);
        BFB.leucht(
          c,
          ['#d8e6ea', '#d9a868', '#6a5552', '#8fa07a', '#8b98a6', '#8b98a6'][SZ.ka],
          VW * BFB.kr(i + 20),
          VH - 46 - u * 70,
          34 + 46 * u,
          16 + 26 * u
        );
      }
      c.globalAlpha = 1;
    }
  }
  /* Was die Fähigkeiten zeigen */
  function wirkBild(c, G) {
    for (const w of G.wirk) {
      const s = sockel(w.u.seat);
      if (w.k === 0)
        w.ids.forEach((id, i) => {
          const p = (w.t - i * 0.09) / 0.5;
          if (p < 0 || p > 1) return;
          const e = G.en.find(e => e.id === id),
            z = (w.z = w.z || []);
          if (e) z[i] = [e.x, e.y];
          if (!z[i]) return;
          const [X, Y] = z[i],
            l = i % 2 ? 1 : -1,
            bx = s.x + l * (70 + i * 16),
            by = s.y - 190,
            P = q => [
              (1 - q) * (1 - q) * s.x + 2 * q * (1 - q) * bx + q * q * X,
              (1 - q) * (1 - q) * (s.y - 30) + 2 * q * (1 - q) * by + q * q * Y,
            ],
            [x, y] = P(p),
            [x2, y2] = P(Math.max(0, p - 0.06));
          hell(c, () => {
            for (let j = 0; j < 5; j++) {
              const [a, b] = P(Math.max(0, p - j * 0.045));
              c.globalAlpha = 0.8 - j * 0.15;
              BFB.leucht(c, '#ff9a3c', a, b, 11 - j * 1.4);
            }
          });
          c.save();
          c.translate(x, y);
          c.rotate(Math.atan2(y - y2, x - x2));
          c.fillStyle = '#e6eef0';
          c.beginPath();
          c.moveTo(9, 0);
          c.quadraticCurveTo(4, -4, -7, -3);
          c.lineTo(-7, 3);
          c.quadraticCurveTo(4, 4, 9, 0);
          c.fill();
          c.fillStyle = '#ff6a2d';
          c.fillRect(-9, -4, 4, 8);
          c.restore();
        });
      if (w.k === 2) {
        const an = w.t > 0.7, x = w.x;
        hell(c, () => {
          if (!an) {
            c.strokeStyle = '#ffd36b';
            c.globalAlpha = 0.4 + 0.4 * puls(30);
            c.lineWidth = 2;
            linie(c, x, -oy, x, H - 60);
            c.beginPath();
            c.ellipse(x, H - 60, 46 * (1.6 - w.t), 11 * (1.6 - w.t), 0, 0, TAU);
            c.stroke();
            return;
          }
          const b = 38 * Math.min(1, (w.t - 0.7) * 8) * Math.min(1, (2 - w.t) * 5 + 0.05),
            gr = c.createLinearGradient(x - b, 0, x + b, 0);
          gr.addColorStop(0, '#ffb03a00');
          gr.addColorStop(0.3, '#ffb03aaa');
          gr.addColorStop(0.5, '#fffbe8');
          gr.addColorStop(0.7, '#ffb03aaa');
          gr.addColorStop(1, '#ffb03a00');
          c.fillStyle = gr;
          c.fillRect(x - b, -oy, 2 * b, H + oy - 56);
          BFB.leucht(c, '#ffd36b', x, H - 60, 120 + 10 * puls(26), 44);
        });
        if (an) shake = Math.max(shake, 0.12);
      }
      if (w.k === 3)
        for (const i of [0, 1]) {
          const q = wacht(w, i);
          c.save();
          c.globalAlpha = Math.min(1, w.t * 2, (FAEH[3].d - w.t) * 2);
          c.translate(q.x, q.y);
          BFB.flieger(c, 'wacht', k * ST.dpr, t);
          c.restore();
        }
      if (w.k === 5) {
        const r = Math.min(1, w.t * 3) * (1 + 0.08 * puls(7));
        c.save();
        c.translate(w.x, w.y);
        hell(c, () => {
          BFB.leucht(c, '#8a5cff', 0, 0, 150 * r, 104 * r);
          c.lineWidth = 3;
          for (let i = 0; i < 9; i++) {
            const u = (((i / 9 - w.t * 0.9) % 1) + 1) % 1;
            c.strokeStyle = i % 2 ? '#c7b3ff' : '#ffb27a';
            c.globalAlpha = 0.75 * (1 - u);
            c.beginPath();
            c.ellipse(0, 0, (30 + 130 * u) * r, (18 + 70 * u) * r, 0.35, w.t * 6 + i, w.t * 6 + i + 2.2);
            c.stroke();
          }
        });
        kreis(c, 0, 0, 27 * r, '#020108');
        c.strokeStyle = '#fff0dc';
        c.lineWidth = 2.5;
        c.beginPath();
        c.arc(0, 0, 27 * r, 0, TAU);
        c.stroke();
        c.restore();
      }
    }
    if (G.kup > 0) {
      const rx = Math.min(W * 0.6, 440);
      hell(c, () => {
        c.strokeStyle = '#ffd36b';
        c.globalAlpha = 0.65 + 0.25 * puls(9);
        c.lineWidth = 5;
        c.beginPath();
        c.ellipse(W / 2, H + 30, rx, 190, 0, Math.PI, TAU);
        c.stroke();
        c.lineWidth = 1.4;
        for (let i = 1; i < 9; i++) {
          c.globalAlpha = 0.3 + 0.2 * puls(6, i);
          c.beginPath();
          c.ellipse(W / 2, H + 30, (rx * i) / 9, 190, 0, Math.PI, TAU);
          c.stroke();
        }
        c.fillStyle = '#ffd36b';
        c.globalAlpha = 0.1;
        c.beginPath();
        c.ellipse(W / 2, H + 30, rx, 190, 0, Math.PI, TAU);
        c.fill();
      });
    }
  }
  /* Eine Schicht der Landschaft, beim Wechsel des Akts über der alten */
  function ebene(c, i, dx) {
    const b = VW + 40, al = clamp(altT / 1.6, 0, 1);
    if (altT > 0 && ALT) {
      c.globalAlpha = i ? al : 1;
      c.drawImage(ALT.L[i], dx - 20, 0, b, VH);
      c.globalAlpha = clamp((3 - altT) / 1.6, 0, 1);
    }
    c.drawImage(SZ.L[i], dx - 20, 0, b, VH);
    c.globalAlpha = 1;
  }
  function draw(c) {
    const G = on ? on.g : g;
    if (!G || !SZ) return;
    const px = fest ? 0 : aim.x / W - 0.5,
      ev = G.phase === 'kampf' && !G.demo ? G.ev : null,
      ion = ev === 'ion',
      ich = meinTu(),
      ka = SZ.ka,
      ak = SZ.ak;
    const ruck = shake + (ev === 'beben' ? 0.1 : ev === 'vulkan' ? 0.03 : 0);
    c.save();
    if (ruck > 0 && !calm) c.translate(rnd(-1, 1) * ruck * 26, rnd(-1, 1) * ruck * 26);
    c.scale(k, k);
    ebene(c, 0, -px * 5);
    BFB.hinten(c, ka, ak, t, VW, VH, oy + H * 0.42);
    if (ion) {
      c.fillStyle = '#6a3cc82e';
      c.fillRect(0, 0, VW, VH);
      hell(c, () => {
        for (let i = 0; i < 5; i++) {
          c.globalAlpha = 0.16 + 0.08 * puls(1.3, i * 2);
          BFB.leucht(
            c,
            ['#8a5cff', '#4f7bff'][i & 1],
            VW * (0.1 + i * 0.2) + 20 * puls(0.5, i),
            VH * 0.16,
            VW * 0.16,
            VH * 0.2
          );
        }
      });
      if (!calm && Math.sin(t * 2.3) + Math.sin(t * 5.1) > 1.75) {
        c.globalAlpha = 0.7;
        zacken(c, VW * (0.2 + 0.6 * ((t * 0.37) % 1)), 0, VH * 0.55, Math.floor(t * 20));
        c.globalAlpha = 1;
      }
    }
    /* Ferne Schlacht. Während der Verstärkung fliegen die drei Schiffe vorne mit. */
    if (!G.hilfe)
      [[0.12, 0.2, 0.17], [0.3, 0.11, 0.12], [0.5, 0.17, 0.1]].forEach(([x, y, s], i) => {
        const X = VW * x + puls(0.06, i) * 10, Y = VH * y;
        c.save();
        c.globalAlpha = 0.42;
        c.translate(X, Y);
        c.scale(s, s);
        BFB.flieger(c, i % 2 ? 'boss' : 'kreuzer', k * ST.dpr, t);
        c.restore();
        if (!calm && Math.sin(t * (2.1 + i) + i * 3) > 0.82) {
          c.strokeStyle = i % 2 ? '#ff8a52' : '#8ff0ea';
          c.lineWidth = 1.4;
          linie(c, X + 20 * s, Y, X + VW * 0.12 * (i % 2 ? -1 : 1), Y + 18 - 30 * (i % 2));
        }
      });
    ebene(c, 1, fest ? 0 : -px * 14);
    BFB.vorn(c, ka, ak, t, VW, VH, ev === 'lawine' || ev === 'vulkan' ? 2 : 1);
    katHinten(c, ev);
    c.save();
    c.translate(ox, oy);
    if (ev === 'tornado') wirbel(c, G);
    for (const e of G.en)
      if (e.ph === 1 && (e.type === 'sturz' || e.type === 'sniper')) {
        c.strokeStyle = e.type === 'sniper' ? '#ff2d4a' : '#ff5a1f';
        c.lineWidth = e.type === 'sniper' ? 1.5 : 2;
        c.globalAlpha = 0.5 + 0.3 * puls(20);
        if (e.type === 'sturz') c.setLineDash([8, 8]);
        linie(c, e.x, e.y + (e.type === 'sniper' ? 36 : 0), e.tx, H - 60);
        c.setLineDash([]);
        c.globalAlpha = 1;
      }
    schilde(c, G);
    G.en
      .slice()
      .sort((a, b) => a.z - b.z)
      .forEach(e => ship(c, e));
    if (G.hilfe)
      for (const s of flotte(G.hilfe.t)) {
        c.save();
        c.translate(s.x, s.y);
        c.scale(0.95, 0.95);
        hell(c, () => BFB.leucht(c, '#8ff0ea', -56, 0, 26 + 5 * puls(30, s.i), 9));
        BFB.flieger(c, 'freund', k * ST.dpr, t);
        c.restore();
      }
    if (ev === 'nebel') {
      const nf = ['#b4d2d2', '#d9bd8c', '#8f7a74', '#9db8a2', '#a9b8be', '#a9b8be'][ka],
        f = c.createLinearGradient(0, -oy, 0, H * 0.5);
      f.addColorStop(0, nf + 'f2');
      f.addColorStop(0.62, nf + 'b0');
      f.addColorStop(1, nf + '00');
      c.fillStyle = f;
      c.fillRect(-ox, -oy, VW, oy + H * 0.5);
      if (!calm) {
        for (let i = 0; i < 9; i++) {
          const x = ((t * (10 + i * 3) + i * 190) % (VW + 500)) - 250 - ox;
          c.globalAlpha = 0.3;
          BFB.leucht(c, nf, x, H * (0.06 + i * 0.045), 230, 46);
        }
        c.globalAlpha = 1;
      }
    }
    c.restore();
    ebene(c, 2, fest ? 0 : -px * 26);
    c.save();
    c.translate(ox, oy);
    deko(c, fest ? 0 : -px * 26);
    for (const o of G.kap) kapsel(c, o);
    for (const o of G.stein) BFB.brocken(c, o, t);
    /* Eigene Schüsse, feindliche Schüsse */
    c.lineCap = 'round';
    for (const b of G.my) {
      const q = Math.hypot(b.vx, b.vy) || 1, x = b.x - (b.vx / q) * 38, y = b.y - (b.vy / q) * 38;
      c.strokeStyle = FARBE[b.tu ? b.tu.seat : b.s || 0];
      c.lineWidth = 7;
      c.globalAlpha = 0.55;
      linie(c, x, y, b.x, b.y);
      c.globalAlpha = 1;
      c.strokeStyle = '#f2ffff';
      c.lineWidth = 2.6;
      linie(c, x, y, b.x, b.y);
    }
    for (const b of G.foe) {
      if (b.weg) continue;
      hell(c, () =>
        BFB.leucht(c, b.fix ? '#ff2d4a' : '#ff5a1f', b.x, b.y, b.tor ? 52 + 6 * puls(14) : b.bomb ? 26 : 17)
      );
      if (b.bomb || b.tor) {
        c.save();
        c.translate(b.x, b.y);
        c.rotate(t * 3);
        const z = b.tor ? 1.5 : 1;
        c.scale(z, z);
        c.fillStyle = '#22333a';
        c.beginPath();
        for (let i = 0; i < 6; i++) c.lineTo(Math.sin((i * TAU) / 6) * 12.5, Math.cos((i * TAU) / 6) * 12.5);
        c.closePath();
        c.fill();
        c.strokeStyle = '#8fa8b0';
        c.lineWidth = 1.4;
        c.stroke();
        kreis(c, 0, 0, 5.5 + 1.5 * puls(14), b.tor ? '#ff3d1f' : '#ff6a2d');
        kreis(c, -1, -1, 2, '#ffe3d0');
        c.restore();
      } else {
        const v = Math.hypot(b.vx, b.vy) || 1, l = b.fix ? 44 : 20, x = b.x - (b.vx / v) * l, y = b.y - (b.vy / v) * l;
        c.strokeStyle = b.fix ? '#ff2d4a' : '#ff5a1f';
        c.lineWidth = 8;
        c.globalAlpha = 0.5;
        linie(c, x, y, b.x, b.y);
        c.globalAlpha = 1;
        c.strokeStyle = '#ffd9c2';
        c.lineWidth = 3;
        linie(c, x, y, b.x, b.y);
      }
    }
    /* Schild */
    const hp = G.hp / 100,
      rx = Math.min(W * 0.6, 440);
    c.strokeStyle = '#8ff0ea';
    c.lineWidth = 2;
    c.globalAlpha = 0.12 + 0.3 * hp;
    c.beginPath();
    c.ellipse(W / 2, H + 30, rx, 190, 0, Math.PI, TAU);
    c.stroke();
    c.fillStyle = '#8ff0ea';
    c.globalAlpha = 0.05 * hp;
    c.fill();
    c.globalAlpha = 1;
    wirkBild(c, G);
    for (const u of G.tu) turm(c, u, G, u === ich);
    for (const f of fx) {
      const u = f.l / f.m;
      c.globalAlpha = clamp(u * 1.4, 0, 1);
      if (f.k === 'ring') {
        c.strokeStyle = '#ffd9c2';
        c.lineWidth = 4 * u;
        c.beginPath();
        c.arc(f.x, f.y, f.s * (1 - u) + 6, 0, TAU);
        c.stroke();
      } else if (f.k === 'fire')
        hell(c, () => {
          BFB.leucht(c, '#ff6a1f', f.x, f.y, f.s * (2 - u * 0.7));
          c.globalAlpha = u;
          BFB.leucht(c, '#ffd36b', f.x, f.y, f.s * 1.15 * u);
        });
      else if (f.k === 'rauch') {
        c.globalAlpha = clamp(u * 1.2, 0, 1) * 0.34;
        BFB.leucht(c, '#2a2626', f.x, f.y, f.s * 1.5);
      } else if (f.k === 'bit') {
        c.save();
        c.translate(f.x, f.y);
        c.rotate(f.a);
        c.fillStyle = f.c;
        c.fillRect(-f.s, -f.s / 2, f.s * 2, f.s);
        c.restore();
      } else if (f.k === 'flash') hell(c, () => BFB.leucht(c, '#8ff0ea', f.x, f.y, 24));
      else if (f.k === 'spark') hell(c, () => BFB.leucht(c, '#cfe6e6', f.x, f.y, 11));
      else if (f.k === 'shield') {
        c.strokeStyle = '#c9fffb';
        c.lineWidth = 5;
        c.beginPath();
        c.ellipse(W / 2, H + 30, rx, 190, 0, Math.PI, TAU);
        c.stroke();
      } else if (f.k === 'emp') {
        c.strokeStyle = '#8ff0ea';
        c.lineWidth = 22 * u;
        c.beginPath();
        c.arc(f.x, f.y, (1 - u) * W * 0.9, 0, TAU);
        c.stroke();
      } else if (f.k === 'rail') {
        c.strokeStyle = f.c;
        c.lineWidth = 18 * u;
        c.globalAlpha = 0.45 * u;
        linie(c, f.x, f.y, f.x2, f.y2);
        c.strokeStyle = '#fff';
        c.lineWidth = 4 * u;
        c.globalAlpha = u;
        linie(c, f.x, f.y, f.x2, f.y2);
      } else if (f.k === 'laser' || f.k === 'heil') {
        c.strokeStyle = f.k === 'heil' ? '#6dffa8' : '#8ff0ea';
        c.lineWidth = 3;
        linie(c, f.x, f.y, f.x2, f.y2);
        if (f.k === 'heil') {
          c.lineWidth = 4;
          linie(c, f.x2 - 7, f.y2 - 26, f.x2 + 7, f.y2 - 26);
          linie(c, f.x2, f.y2 - 33, f.x2, f.y2 - 19);
        }
      } else if (f.k === 'blitz') {
        c.strokeStyle = '#c7f3ff';
        c.lineWidth = 2.5;
        c.beginPath();
        c.moveTo(f.x, f.y);
        const n = 6;
        for (let i = 1; i < n; i++)
          c.lineTo(
            lerp(f.x, f.x2, i / n) + (calm ? 0 : rnd(-12, 12)),
            lerp(f.y, f.y2, i / n) + (calm ? 0 : rnd(-12, 12))
          );
        c.lineTo(f.x2, f.y2);
        c.stroke();
      }
    }
    c.globalAlpha = 1;
    c.restore();
    katVorn(c, G, ev);
    if (G.zl > 0) {
      c.fillStyle = '#6a5cff1c';
      c.fillRect(0, 0, VW, VH);
      c.strokeStyle = '#c7b3ff';
      c.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const u = ((calm ? 0.4 : t * 0.3) + i / 3) % 1;
        c.globalAlpha = 0.3 * (1 - u);
        c.beginPath();
        c.ellipse(VW / 2, VH, VW * 0.7 * u, VH * u, 0, Math.PI, TAU);
        c.stroke();
      }
      c.globalAlpha = 1;
    }
    c.save();
    c.translate(ox, oy);
    c.font = '600 17px ' + F;
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    for (const x of tx) {
      c.globalAlpha = clamp(x.l * 1.6, 0, 1);
      c.fillStyle = '#04151b';
      c.fillText(x.s, x.x + 1.5, x.y + 1.5);
      c.fillStyle = '#ffe3d0';
      c.fillText(x.s, x.x, x.y);
    }
    c.globalAlpha = 1;
    if (ST.mode === 'play' && ich && !G.demo && !G.aus) {
      const T = G.uhr, hot = ich.hotBis > T;
      if (ich.rq >= 0) {
        const s = sockel(ich.seat),
          a = zielWinkel(ich),
          q = clamp((T - ich.rq) / RAIL, 0, 1),
          x0 = s.x + Math.sin(a) * s.l,
          y0 = s.y - Math.cos(a) * s.l,
          dx = Math.sin(a),
          dy = -Math.cos(a);
        c.strokeStyle = FARBE[ich.seat];
        c.lineWidth = 1 + q * 4;
        c.globalAlpha = 0.35 + 0.45 * q;
        c.setLineDash(q < 1 ? [10, 8] : []);
        linie(c, x0, y0, x0 + dx * 1500, y0 + dy * 1500);
        c.setLineDash([]);
        c.globalAlpha = 1;
        c.strokeStyle = '#fff';
        c.lineWidth = 2;
        for (const e of G.en) {
          if (!sichtbar(e) || gross(e)) continue;
          const d = Math.abs((e.x - x0) * dy - (e.y - y0) * dx);
          if ((e.x - x0) * dx + (e.y - y0) * dy > 0 && d < e.r * 0.75 * e.z + 10) {
            c.beginPath();
            c.arc(e.x, e.y, e.r * e.z * 0.7, 0, TAU);
            c.stroke();
          }
        }
      }
      const r = 24 + (hot ? 1 : ich.heat) * 12;
      c.save();
      c.translate(aim.x, aim.y);
      c.strokeStyle = hot ? '#ff6a2d' : '#eafffd';
      c.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        c.beginPath();
        c.arc(0, 0, r, (i * TAU) / 4 + 0.35, ((i + 1) * TAU) / 4 - 0.35);
        c.stroke();
      }
      c.fillStyle = '#eafffd';
      c.fillRect(-1.5, -1.5, 3, 3);
      c.restore();
      const e = G.en.find(
        e =>
          e.z > 0.4 &&
          sichtbar(e) &&
          !gross(e) &&
          Math.abs(e.x - aim.x) < e.r * e.z + 26 &&
          Math.abs(e.y - aim.y) < e.r * e.z + 26
      );
      if (e) {
        const a = e.r * e.z + 10, b = a * 0.72;
        c.strokeStyle = e.type === 'schild' ? '#ffd36b' : '#ff8a52';
        c.lineWidth = 2;
        c.beginPath();
        for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          c.moveTo(e.x + sx * a, e.y + sy * (b - 12));
          c.lineTo(e.x + sx * a, e.y + sy * b);
          c.lineTo(e.x + sx * (a - 12), e.y + sy * b);
        }
        c.stroke();
      }
    }
    c.restore();
    c.restore();
  }

  /* ---------- Koop: so sehen Gegner, Schüsse, Kapseln, Brocken und Geschütze in Nachrichten aus. Server und Browser
     nutzen dieselben Listen. ---------- */
  const R1 = v => Math.round(v),
    R2 = v => Math.round(v * 100) / 100,
    R3 = v => Math.round(v * 1000) / 1000;
  const nE = e => [
    e.id, ARTEN.indexOf(e.type), R1(e.x), R1(e.y), R2(e.z), e.hp, e.hm, e.mini ? 1 : 0, R1(e.tx || 0),
    e.cores ? e.cores.slice() : e.type === 'kreuzer' ? R2(e.u) : 0, e.cm || 0, e.ass ? 1 : 0,
    e.type === 'festung' ? R2(e.u) : 0,
  ];
  const nF = b => [
    b.id, R1(b.x0), R1(b.y0), R1(b.vx), R1(b.vy), R1(b.gr), R3(b.t0), b.bomb ? 1 : b.tor ? 2 : b.fix ? 3 : 0, R1(b.Y),
  ];
  const nK = c => [c.id, c.k, R1(c.x0), R1(c.y0), R3(c.t0)];
  const nS = s => [s.id, R1(s.x0), R1(s.y0), R1(s.vx), R1(s.vy), R3(s.t0), R1(s.r), s.f, s.a, R1(s.gr)];
  const nW = w => [w.u.seat, w.k, R1(w.x), R1(w.y), w.ids, R2(w.t)];
  /* Merkmale eines Gegners als Bits: getroffen, Tarnung sichtbar, Schild aus, Sturz zielt, Sturz stürzt, Kreuzer
     wütend, Kreuzer lädt, Hangars oder Brutkammer offen, Rückzug, Scharfschütze zielt, Sondersalve angesagt, gebremst
     oder stumm */
  const bits = e =>
    (e.hit > 0 ? 1 : 0) |
    (e.sicht > 0 ? 2 : 0) |
    (e.aus > 0 ? 4 : 0) |
    (e.ph === 1 && e.type === 'sturz' ? 8 : 0) |
    (e.ph === 2 && e.type === 'sturz' ? 16 : 0) |
    (e.wild ? 32 : 0) |
    (e.lade > 0 ? 64 : 0) |
    (e.offen ? 128 : 0) |
    (e.flucht ? 256 : 0) |
    (e.ph === 1 && e.type === 'sniper' ? 512 : 0) |
    (e.sal > 0 ? 1024 : 0) |
    (e.kalt > 0 || e.stumm > 0 ? 2048 : 0);
  const TUF = [
    'rate', 'heatK', 'dmg', 'twin', 'burst', 'gatling', 'kette', 'stoer', 'over', 'glas', 'turbo', 'kz', 'heat',
    'hotBis', 'boostBis', 'dreiBis', 'railBis', 'next', 'rq', 'score', 'kills', 'combo', 'spin', 'T', 'last', 'shots',
    'hits', 'rail', 'kap', 'pi', 'lanze', 'echo', 'kurz', 'fa', 'fk', 'fBis', 'faN',
  ];
  const tuDaten = u => [u.seat, u.aktiv ? 1 : 0, u.mods, ...TUF.map(f => (typeof u[f] === 'number' ? R3(u[f]) : u[f]))];
  function tuSetze(u, d) {
    if (!Array.isArray(d)) return u;
    u.aktiv = !!d[1];
    u.mods = d[2] && typeof d[2] === 'object' ? d[2] : {};
    TUF.forEach((f, i) => {
      if (typeof d[3 + i] === 'number') u[f] = d[3 + i];
    });
    return u;
  }

  /* ---------- Koop im Browser: Halle, Trupp, Spiel ---------- */
  const CODE = /[^ABCDEFGHJKLMNPQRSTUVWXYZ23456789]/g;
  // ziel: Code des Trupps, in den es nach dem Verbinden gehen soll
  let halleL = null,
    truppD = null,
    hMeld = '',
    ziel = null;
  function verbinde(zurueck) {
    const h = {
      // die Liste der Halle bekommt nur, wer in der Halle ist
      halle: l => {
        halleL = Array.isArray(l) ? l : [];
        truppD = null;
        if (ziel) {
          const c = ziel;
          ziel = null;
          beitreten(c);
          return;
        }
        if (!on) halleZeigen();
      },
      trupp: d => {
        truppD = d;
        hMeld = '';
        if (!on || on.g.aus) truppZeigen();
      },
      fehler: f => {
        hMeld = String(f || '');
        if (on && !on.g.aus) return;
        truppD ? truppZeigen() : halleZeigen();
      },
      start: d => koopStart(d),
      t: (...a) => {
        if (on) schnapp(...a);
      },
      shop: (...a) => {
        if (on) koopShop(...a);
      },
      wahl: l => {
        if (on) wartetAuf(l);
      },
      tu: d => {
        if (on) tuSetze(on.u, d);
      },
      nein: (s, d) => {
        if (!on) return;
        on.g.my = on.g.my.filter(b => b.seq !== s);
        tuSetze(on.u, d);
      },
      ende: d => {
        if (on) koopEnde(d);
      },
      weg: c => getrennt(c),
    };
    Netz.auf(
      zurueck
        ? ['hallo', Netz.V, 'bf', S.name, 'zurueck', zurueck, ST.touch ? 1 : 0]
        : ['hallo', Netz.V, 'bf', S.name, 'halle', ST.touch ? 1 : 0],
      h
    );
  }
  function getrennt(c) {
    if (on && on.geheim && !on.g.aus && !on.zweit && ![4000, 4003, 1008].includes(c)) {
      on.zweit = true;
      msg('Verbindung weg, ich versuche es noch einmal …', 5000, 2);
      const s = on.geheim;
      setTimeout(() => {
        if (on && on.zweit) verbinde(s);
      }, 900);
      return;
    }
    on = null;
    truppD = null;
    halleL = null;
    rail = null;
    Netz.getrennt('bf', c);
  }
  function halleZeigen() {
    if (ST.mode !== 'menu') setMode('menu');
    if (!$('bfHl')) {
      menu(`<div class="box small nz bfh"><h2>Koop</h2><p>Bis zu drei halten die Stellung zusammen: einer am Geschütz in der Mitte, zwei auf den Bunkern. Koop ist härter als allein: mehr und zähere Drohnen, neue Arten kommen früher, und mit jedem Mitspieler werden es mehr.</p>
    <div class="stack"><button class="btn" data-act="kg">Trupp gründen</button></div>
    <label for="bfCode">Code von Freunden</label><div class="nzc"><input id="bfCode" maxlength="4" autocomplete="off" spellcheck="false" autocapitalize="characters" enterkeyhint="go"><button class="btn alt" data-act="kb">Beitreten</button></div>
    <p id="bfHm" class="nzm" role="alert"></p><h3>Offene Trupps</h3><ul id="bfHl" class="hl"></ul><div class="stack"><button class="btn alt" data-act="menu">Zurück</button></div></div>`);
      const i = $('bfCode');
      i.oninput = () => {
        const v = i.value.toUpperCase().replace(CODE, '').slice(0, 4);
        if (v !== i.value) i.value = v;
      };
      i.onkeydown = e => {
        if (e.key === 'Enter') {
          e.preventDefault();
          beitreten();
        }
      };
      if (!ST.touch) i.focus({ preventScroll: true });
    }
    put('bfHm', hMeld);
    const l = halleL || [];
    $('bfHl').innerHTML = l.length
      ? l
          .map(
            x =>
              `<li><b>${+x[1] || 0} von 3</b><span>${LV[x[2]] ? LV[x[2]].n : ''}</span><button class="btn alt" data-act="kb" data-c="${String(x[0]).replace(CODE, '')}">Beitreten</button></li>`
          )
          .join('')
      : '<li class="leer">Gerade ist kein Trupp offen. Gründe einen und gib deinen Freunden den Code.</li>';
  }
  function beitreten(c) {
    const i = $('bfCode'),
      v = String(c || (i && i.value) || '')
        .toUpperCase()
        .replace(CODE, '');
    if (v.length !== 4) {
      hMeld = 'Der Code hat vier Zeichen.';
      halleZeigen();
      if (i) i.focus();
      return;
    }
    hMeld = '';
    Netz.sag(['beitreten', v]);
  }
  let zaehlT = 0;
  function truppZeigen() {
    const d = truppD;
    if (!d || !Array.isArray(d.ps)) {
      halleZeigen();
      return;
    }
    if (ST.mode !== 'menu') setMode('menu');
    const ich = d.ps.find(p => p[0] === d.du),
      an = !!(ich && ich[3]),
      chef = d.lf === d.du,
      a = document.activeElement,
      fokus = a && a.dataset && a.dataset.act ? `[data-act="${a.dataset.act}"]` : null;
    d.bis = typeof d.s === 'number' ? performance.now() / 1000 + d.s : null;
    menu(`<div class="box small nz raum bft"><h2>Trupp <span class="code">${String(d.c).replace(CODE, '')}</span></h2><p class="nzh">${d.of ? 'Der Trupp steht in der Liste der Halle. Jeder kann beitreten.' : 'Nur wer den Code kennt, kann beitreten. Gib ihn deinen Freunden.'}</p>
  <ul>${[0, 1, 2]
    .map(s => {
      const p = d.ps.find(x => x[0] === s);
      return p
        ? `<li class="${p[3] ? 'ok' : ''}"><i style="background:${FARBE[s]}"></i><b translate="no">${Netz.esc(p[1])}</b>${p[2] ? '<small>Gast</small>' : ''}${s === d.du ? ' (du)' : ''}<span>${SITZ[s]}, ${p[3] ? 'bereit' : 'wartet'}</span>${chef && s !== d.du ? `<button class="btn alt" data-act="kx" data-s="${s}" aria-label="${Netz.esc(p[1])} entfernen">×</button>` : ''}</li>`
        : `<li class="frei"><i style="background:${FARBE[s]}"></i><span>${SITZ[s]}: frei</span></li>`;
    })
    .join('')}</ul>
  ${seg(
    'Schwierigkeit',
    LV.map(l => l.n),
    S.lvl.bf
  )}${kartenWahl()}${faehWahl()}${chef ? `<button class="tog" data-act="ko" aria-pressed="${!!d.of}">In der Halle zeigen <b>${d.of ? 'Ja' : 'Nein'}</b></button>` : ''}
  ${hMeld ? `<p class="nzm" role="alert">${Netz.esc(hMeld)}</p>` : ''}<p id="nzT" class="nzm" role="status"></p><p class="nzh">Wer bereit ist, schickt seine Wünsche mit. Bei der Schwierigkeit gilt der Durchschnitt, die Karte wird aus euren Wünschen ausgelost.</p>
  <div class="stack row"><button class="btn" data-act="kr" data-an="${an ? 0 : 1}">${an ? 'Moment noch' : 'Bereit'}</button><button class="btn alt" data-act="kv">Verlassen</button></div></div>`);
    const f = fokus && $('menu').querySelector(fokus);
    if (f) f.focus({ preventScroll: true });
    bilderLaden();
    zaehle();
  }
  function zaehle() {
    clearTimeout(zaehlT);
    const d = truppD;
    if (!d || !$('nzT') || on) return;
    put(
      'nzT',
      d.bis === null
        ? d.ps.length < 2
          ? 'Allein geht es auch. Drück auf Bereit, dann geht es los.'
          : 'Drück auf Bereit, dann geht es los.'
        : `Start in ${Math.max(0, Math.ceil(d.bis - performance.now() / 1000))} s`
    );
    zaehlT = setTimeout(zaehle, 200);
  }

  /* ---------- Spiel im Koop: der Server rechnet, der Browser zeigt und sagt voraus ---------- */
  function koopStart(d) {
    if (!d || !Array.isArray(d.ps)) return;
    clearTimeout(zaehlT);
    truppD = null;
    hMeld = '';
    const G = neuG({
      koop: true, fest: true, karte: KARTEN[d.ka] ? d.ka : 0, wind: +d.wi || 0, kup: +d.ku || 0, lv: d.lv,
      n: d.ps.length, wave: d.w, uhr: d.T, tau: d.tau, hp: d.hp, empMax: d.em, emp: d.e, zl: d.zl, ev: d.ev,
      boss: d.boss, phase: d.ph, mods: d.bm || {}, hilfeDa: !!d.hd,
    });
    const t0 = d.zurueck && on && on.t0 ? on.t0 : performance.now();
    on = {
      g: G, sitz: d.sitz, geheim: d.geheim, ps: [], ids: new Map(), taus: [[d.T, d.tau]], seq: 0, team: d.team || 0,
      noch: d.noch || 0, hilfeDa: !!d.hd, hilfeN: 0, shop: null, zT: 0, za: null, unbW: 0, t0,
    };
    for (const [s, n, gast] of d.ps) on.ps[s] = { n: String(n), gast: !!gast };
    g = G;
    G.tu = (d.tu || []).map(x => tuSetze(neuTu(x[0]), x));
    on.u = G.tu.find(u => u.seat === d.sitz);
    if (!on.u) {
      on = null;
      g = null;
      getrennt(1000);
      return;
    }
    on.u.touch = ST.touch;
    for (const e of d.en || []) neuFeind(e, d.T);
    for (const b of d.foe || []) neuSchuss(b);
    for (const c of d.kap || []) neuKapsel(c);
    for (const s of d.st || []) neuStein(s);
    for (const w of d.wk || []) neuWirk(w, d.T);
    if (d.hi) G.hilfe = { t: 0, T0: d.hi };
    fx = [];
    tx = [];
    if (ST.mode === 'play' && $('bfW')) start('koop');
    else play('koop');
    if (G.phase === 'wahl' && d.shop) koopShop(...d.shop);
    msg(
      d.zurueck
        ? 'Wieder verbunden'
        : `Koop: du bist ${['in der Mitte', 'auf dem linken Bunker', 'auf dem rechten Bunker'][d.sitz]}`,
      2200,
      2
    );
    if (!d.zurueck) msg(`${KARTEN[G.karte].n}: ${KARTEN[G.karte].k}`, 2600, 1);
  }
  const tauBei = T => {
    const l = on.taus;
    let i = l.length - 1;
    while (i > 0 && l[i][0] > T) i--;
    const a = l[i], b = l[i + 1];
    if (!b) return a[1] + (T - a[0]) * (on.g.zl > 0 ? 0.4 : 1);
    return lerp(a[1], b[1], clamp((T - a[0]) / (b[0] - a[0] || 1), 0, 1));
  };
  function neuFeind(a, T) {
    const [id, ti, x, y, z, hp, hm, mini, tX, xx, cm, ass, u] = a, type = ARTEN[ti];
    if (!type || on.ids.has(id)) return;
    const e = {
      id, type, x, y, z, a: 0, hp, hm, r: ART[type][3], ass, p: rnd(0, 9), hit: 0, sicht: 0, aus: 0, ph: 0, fl: 0, mini,
      tx: tX, sa: 0, cm, u: 0, cores: null,
    };
    if (type === 'boss') {
      e.cores = Array.isArray(xx) ? xx.slice(0, 3) : [1, 1, 1];
      e.cm = cm || 1;
    }
    if (type === 'festung') {
      e.cores = Array.isArray(xx) ? xx.slice(0, 6) : [];
      e.cm = cm || 1;
      e.u = +u || 0;
    }
    if (type === 'kreuzer') e.u = +xx || 0;
    Netz.spur(e, [T, x, y, 0]);
    on.g.en.push(e);
    on.ids.set(id, e);
  }
  const neuSchuss = a => {
    const [id, x0, y0, vx, vy, gr, t0, f, Y] = a;
    on.g.foe.push({
      id, x: x0, y: y0, x0, y0, vx, vy, gr, t0, bomb: f === 1 ? 1 : 0, tor: f === 2 ? 1 : 0, fix: f === 3,
      r: f === 2 ? 18 : f === 1 ? 13 : 8, Y, weg: 0,
    });
  };
  const neuKapsel = a => {
    const [id, kk, x0, y0, t0] = a;
    if (KAP[kk]) on.g.kap.push({ id, k: kk, x: x0, y: y0, x0, y0, t0 });
  };
  const neuStein = a => {
    const [id, x0, y0, vx, vy, t0, r, f, a2, gr] = a;
    on.g.stein.push({ id, x: x0, y: y0, x0, y0, vx, vy, t0, r, f, a: a2 || 0, gr: gr || 0, weg: 0 });
  };
  const neuWirk = (a, T) => {
    const [s, kk, x, y, ids, seit] = a,
      u = on.g.tu.find(u => u.seat === s);
    if (u && FAEH[kk]) on.g.wirk.push({ k: kk, x, y, ids: ids || [], u, T0: T - (seit || 0), t: seit || 0 });
  };
  const raus = (l, id) => {
    const i = l.findIndex(o => o.id === id);
    return i < 0 ? null : l.splice(i, 1)[0];
  };
  const wer = s => (s === on.sitz ? 'Du' : on.ps[s] ? on.ps[s].n : 'Verstärkung');
  /* Schnappschuss vom Server: T Serverzeit, tau Uhr der Gegner, b Basis, en Gegner, tus Geschütze, ev Ereignisse
     seitdem */
  function schnapp(T, tau, b, en, tus, ev) {
    const G = on.g;
    if (typeof T !== 'number') return;
    on.taus.push([T, tau]);
    if (on.taus.length > 30) on.taus.shift();
    if (Array.isArray(b)) {
      [G.hp, G.emp, G.zl, G.empMax, on.noch, on.team] = b;
      on.hilfeDa = !!b[6];
      G.wave = b[7];
      G.kup = b[10] || 0;
      G.ev = b[8] >= 0 ? Object.keys(EVT)[b[8]] : null;
      G.phase = ['kampf', 'laden', 'wahl', 'aus'][b[9]] || 'kampf';
    }
    for (const m of ev || []) if (Array.isArray(m)) ereignis(m, T);
    for (const x of en || []) {
      const e = on.ids.get(x[0]);
      if (!e) continue;
      if (x.length > 3) {
        const neu = x[5] & ~e.fl;
        e.z = x[3] / 100;
        e.sa = x[4] / 1000;
        e.fl = x[5];
        if (x.length > 6) e.u = x[6] / 100;
        if (gross(e))
          for (const [b, n] of [[1024, 'sal'], [64, 'lade'], [32, 'wild'], [128, 'offen']]) if (neu & b) signal(e, n);
        if (neu & 520) ton(neu & 8 ? 'sturz' : 'ziel', e.x);
        e.sicht = e.fl & 2 ? 1 : 0;
        e.aus = e.fl & 4 ? 1 : 0;
        e.ph = e.fl & (8 | 512) ? 1 : e.fl & 16 ? 2 : 0;
        e.wild = !!(e.fl & 32);
        e.lade = e.fl & 64 ? 1 : 0;
        e.offen = !!(e.fl & 128);
        e.flucht = !!(e.fl & 256);
        e.sal = e.fl & 1024 ? 1 : 0;
        e.kalt = e.fl & 2048 ? 1 : 0;
        if (e.fl & 1) e.hit = 0.09;
      }
      Netz.spur(e, [T, x[1], x[2], e.sa]);
    }
    for (const x of tus || []) {
      const u = G.tu.find(u => u.seat === x[0]);
      if (!u) continue;
      u.score = x[2];
      u.combo = x[3] / 4;
      u.aktiv = !!x[6];
      if (u !== on.u) {
        u.a = x[1] / 1000;
        u.heat = x[4] / 100;
        u.hotBis = x[5] ? T + 1 : 0;
        u.rq = x[7] ? T : -1;
        u.gatling = x[8];
      }
      if (x.length > 9) {
        u.fBis = x[9] > 0 ? T + x[9] : 0;
        u.fa = FAEH[x[10]] ? x[10] : 0;
      }
    }
  }
  function ereignis(m, T) {
    const G = on.g, [k, ...a] = m, ich = a[1] === on.sitz;
    if (k === 'n') neuFeind(a, T);
    else if (k === 'x') {
      const e = on.ids.get(a[0]);
      if (!e) return;
      on.ids.delete(a[0]);
      const i = G.en.indexOf(e);
      if (i >= 0) G.en.splice(i, 1);
      if (a[1] !== -3) {
        knall(e);
        if (gross(e)) msg(`${ART[e.type][2]} zerstört!`, 2200, 2);
      }
      if (a[2] > 0) tx.push({ x: e.x, y: e.y, s: (ich ? '+' : '') + num(a[2]), l: 1 });
    } else if (k === 'h') {
      const e = on.ids.get(a[0]);
      if (!e) return;
      e.hit = 0.09;
      ton('treffer', e.x);
      if (e.type === 'boss' && Array.isArray(a[1])) {
        a[1].forEach((c, i) => {
          if (e.cores[i] > 0 && c <= 0) {
            boom(e.x + CORE[i][0] * e.z, e.y + CORE[i][1] * e.z, 1.3, 20);
            ton('platte', e.x);
            msg('Reaktor zerstört', 1500, 1);
          }
        });
        e.cores = a[1].slice(0, 3);
      } else {
        if (Array.isArray(a[2])) {
          a[2].forEach((c, i) => {
            if (e.cores[i] > 0 && c <= 0) {
              const w = e.u + ((i + 0.5) * TAU) / 6;
              boom(e.x + Math.cos(w) * 96 * e.z, e.y + Math.sin(w) * 96 * e.z, 1, 14);
              ton('platte', e.x);
            }
          });
          e.cores = a[2].slice(0, 6);
        }
        e.hp = a[1];
        fx.push({ k: 'fire', x: e.x, y: e.y, l: 0.12, m: 0.12, s: 16 });
      }
    } else if (k === 'fs') {
      neuSchuss(a);
      schussTon(G.foe[G.foe.length - 1]);
    } else if (k === 'fw') {
      const f = raus(G.foe, a[0]);
      if (f) {
        boom(f.x, f.y, f.tor ? 1.2 : 0.4, f.tor ? 14 : 5);
        ton(f.tor ? 'bumM' : 'bumS', f.x, { v: f.tor ? 1 : 0.6 });
        if (ich || f.tor) tx.push({ x: f.x, y: f.y, s: f.tor ? 'Torpedo abgefangen' : 'Abgefangen', l: 0.8 });
      }
    } else if (k === 'bt') {
      const o = a[0] === 0 ? raus(G.foe, a[1]) : a[0] === 1 ? raus(G.stein, a[1]) : null, x = o ? o.x : a[3] || W / 2;
      G.hp = a[2];
      shake = 0.3;
      fx.push({ k: 'shield', x, l: 0.5, m: 0.5 });
      const d = !(a[0] === 0 && o && !o.bomb && !o.tor);
      boom(x, H - 62, d ? 1.1 : 0.55, 6);
      ton('schild', x, { v: d ? 1.2 : 0.8 });
    } else if (k === 'kn') neuKapsel(a);
    else if (k === 'kw') {
      const c = raus(G.kap, a[0]);
      if (c && a[1] > -2) {
        boom(c.x, c.y, 0.5, 8);
        ton('kap' + c.k, c.x, { v: ich ? 1 : 0.5 });
        if (ich) {
          msg(KAP[c.k][0] + '!', 1400, 0);
        } else if (a[1] >= 0 && c.k !== 2) msg(`${wer(a[1])}: ${KAP[c.k][0]}`, 1400, 0);
      }
    } else if (k === 'sn') neuStein(a);
    else if (k === 'sw') {
      const s = raus(G.stein, a[0]);
      if (s) {
        boom(s.x, s.y, 0.7, 10);
        ton('bumS', s.x);
        if (a[2] && ich) tx.push({ x: s.x, y: s.y, s: '+' + a[2], l: 0.8 });
      }
    } else if (k === 'fa') {
      neuWirk(a, T);
      const u = G.tu.find(u => u.seat === a[0]);
      if (!u || !FAEH[a[1]]) return;
      if (u === on.u) faehigBild({ k: a[1] }, u);
      else {
        msg(`${wer(a[0])}: ${FAEH[a[1]].n}`, 1400, 0);
        faehigTon({ k: a[1], x: a[2] }, 0.6);
      }
    } else if (k === 'rf') {
      fx.push({ k: 'shield', x: a[0], l: 0.4, m: 0.4 });
      if (a.length > 1) fx.push({ k: 'laser', x: a[0], y: H - 70, x2: a[1], y2: a[2], l: 0.2, m: 0.2 });
      ton('reflekt', a[0]);
    } else if (k === 'rep') {
      ton('heil', a[2]);
      fx.push({ k: 'heil', x: a[0], y: a[1], x2: a[2], y2: a[3], l: 0.4, m: 0.4 });
    } else if (k === 'bz') fx.push({ k: 'blitz', x: a[0], y: a[1], x2: a[2], y2: a[3], l: 0.25, m: 0.25 });
    else if (k === 'hl') {
      fx.push({ k: 'laser', x: a[0], y: a[1], x2: a[2], y2: a[3], l: 0.14, m: 0.14 });
      ton('laser', a[0]);
    } else if (k === 'hilfe') {
      G.hilfe = { t: 0, T0: a[2] };
      on.hilfeDa = false;
      on.hilfeN = 0;
      msg(
        a[1] ? 'Die ferne Schlacht schickt Verstärkung!' : `Verstärkung im Anflug, gerufen von ${wer(a[0])}`,
        2400,
        2
      );
      ton('hilfe');
    } else if (k === 'hd') {
      on.hilfeN = a[0];
      if (a[0] === 1) msg('Verstärkung: noch einer muss rufen (F)', 2000, 1);
    } else if (k === 'rg') {
      const u = G.tu.find(u => u.seat === a[0]);
      if (!u) return;
      if (u !== on.u) {
        strahl(u, a[1] / 1000, a[2]);
        ton('railSchuss', sockel(u.seat).x, { v: 0.55 });
      } else if (a[2] >= 3) msg(`Railgun: ${a[2]} auf einen Streich`, 1400, 0);
    } else if (k === 'sh') {
      const u = G.tu.find(u => u.seat === a[0]);
      if (!u || u === on.u) return;
      const an = a[1] / 1000, m = muendung(u, an), l = [];
      u.a = an;
      for (let i = 0, n = a[2] & 1 ? 2 : 1; i < n; i++) {
        const o = n > 1 ? (i * 2 - 1) * 7 : 0;
        l.push([m.x + Math.cos(an) * o, m.y + Math.sin(an) * o, an]);
      }
      if (a[2] & 2) for (const s of [-1, 1]) l.push([m.x, m.y, an + s * 0.09]);
      for (const [x, y, b] of l)
        G.my.push({ x, y, vx: Math.sin(b) * 1500, vy: -Math.cos(b) * 1500, a: b, l: 1.1, s: u.seat });
      if (!calm) fx.push({ k: 'flash', x: m.x, y: m.y, l: 0.06, m: 0.06 });
      ton(u.gatling ? 'gatling' : 'laser', m.x, { v: u.gatling ? 0.5 : 1 });
    } else if (k === 'emp') {
      G.foe = G.foe.filter(b => b.y >= b.Y - 2);
      fx.push({ k: 'emp', x: W / 2, y: H - 60, l: 0.8, m: 0.8 });
      shake = 0.2;
      ton('emp');
      msg(a[0] === on.sitz || a[0] < 0 ? 'EMP ausgelöst' : `EMP von ${wer(a[0])}`, 1200, 0);
    } else if (k === 'kr') kritBild(a[0], a[1]);
    else if (k === 'fd') feldBild(a[0]);
    else if (k === 'not') reserveBild();
    else if (k === 'welle') {
      G.wave = a[0];
      G.ev = a[1] || null;
      G.boss = a[2] || null;
      G.phase = 'kampf';
      G.wt = 0;
      on.shop = null;
      if (ST.mode === 'pick') {
        setMode('play');
        $('cv').focus({ preventScroll: true });
      }
      G.wind = a[3] || 0;
      welleBild(a[0], G.ev, G.boss);
    } else if (k === 'unb') {
      on.unbW = a[0];
      msg(`Unberührt! +${num(a[0])} Punkte`, 2000, 1);
    } else if (k === 'rueck') msg(G.boss ? 'Der Boss zieht sich zurück' : 'Die Drohnen ziehen sich zurück', 2000, 1);
    else if (k === 'weg' && on.ps[a[0]]) msg(`${on.ps[a[0]].n} ist ${a[1] ? 'wieder da' : 'weg'}`, 1800, 0);
  }
  /* Ein Bild weiter im Koop */
  function koop(dt) {
    const G = on.g, T = Netz.zeit(), Tv = T - BLICK, tau = tauBei(Tv), u = on.u;
    G.uhr = T;
    G.tau = tau;
    zielen(dt);
    for (const e of G.en) {
      Netz.folge(e, Tv);
      e.hit -= dt;
      e.p += dt;
    }
    for (const b of G.foe) {
      const s = Math.max(0, tau - b.t0);
      b.x = b.x0 + b.vx * s;
      b.y = Math.min(b.Y, b.y0 + b.vy * s + 0.5 * b.gr * s * s);
    }
    for (const s of G.stein) {
      const z = Math.max(0, tau - s.t0);
      s.x = s.x0 + s.vx * z;
      s.y = Math.min(H - 60, s.y0 + s.vy * z + 0.5 * s.gr * z * z);
    }
    for (const w of G.wirk) w.t = Math.max(0, Tv - w.T0);
    G.wirk = G.wirk.filter(w => w.t < FAEH[w.k].d);
    for (const c of G.kap) {
      const s = Math.max(0, Tv - c.t0);
      c.y = c.y0 + 55 * s;
      c.x = c.x0 + Math.sin(s * 2) * 6;
    }
    if (G.hilfe) {
      G.hilfe.t = Tv - G.hilfe.T0;
      if (G.hilfe.t > HZ + 1.2) G.hilfe = null;
    }
    if (!G.aus && ST.mode === 'play') {
      u.a = zielWinkel(u);
      heizt(u, T);
      if ((fire || ST.keys.has('Space')) && !rail && u.rq < 0 && T >= u.next) {
        const bs = feuer(u, T, u.a);
        if (bs) {
          on.seq = (on.seq + 1) % 1e6;
          for (const b of bs) b.seq = on.seq;
          Netz.sag(['f', Math.round(u.a * 1000), Math.round(T * 1000), on.seq]);
        }
      }
      if (T - on.zT > 0.1 && on.za !== Math.round(u.a * 100)) {
        on.zT = T;
        on.za = Math.round(u.a * 100);
        Netz.sag(['z', Math.round(u.a * 1000)]);
      }
    }
    for (const b of G.my) {
      b.l -= dt;
      if (b.l > 0 && kugelSicht(b, dt)) {
        b.l = 0;
        funke(b.x, b.y);
      }
    }
    G.my = G.my.filter(b => b.l > 0 && b.y > -40 && b.x > -RAND && b.x < W + RAND);
    effekte(dt);
    if (on.shop) put('bfUhr', `Noch ${Math.max(0, Math.ceil(on.shop.bis - T))} s`);
    if (ST.mode === 'play') hudZeigen();
  }
  /* Wo Kugeln im Bild aufhören. Ob sie wirklich getroffen haben, sagt der Server. */
  function kugelSicht(b, dt) {
    const G = on.g, n = Math.max(1, Math.ceil((1500 * dt) / 12)), s = dt / n;
    for (let i = 0; i < n; i++) {
      flug(b, s);
      if (imWirbel(b)) return true;
      for (const f of G.foe) if (Math.hypot(f.x - b.x, f.y - b.y) < f.r + 15) return true;
      for (const o of G.stein) if (Math.hypot(o.x - b.x, o.y - b.y) < o.r + 8) return true;
      for (const c of G.kap) if (Math.hypot(c.x - b.x, c.y - b.y) < 32) return true;
      for (const e of G.en) if (trifft(e, b.x, b.y, 4, 8)) return true;
    }
    return false;
  }
  function koopShop(ids, bis, n, vor, bm, unb, wurf) {
    if (!Array.isArray(ids)) return;
    const u = on.u;
    if (!on.shop || on.shop.n !== n) ton('geschafft');
    on.g.mods = bm && typeof bm === 'object' ? bm : on.g.mods;
    on.shop = { ids: ids.filter(id => MODI[id]), bis, n, wurf: +wurf || 0 };
    on.g.phase = 'wahl';
    if (!on.shop.ids.length) return;
    setMode('pick');
    menu(
      `<div class="box wide"><h2>Welle ${n} überstanden</h2>${unb ? `<p class="unb">Unberührt! +${num(unb)} Punkte</p>` : ''}<p>Wähl eine Verbesserung für dein Geschütz. Reparatur, Störsender, Generator, EMP-Spule, Kapselverstärker, Magnetfeld, Recycling, Abwehrfeld, Letzte Reserve, Verstärkte Zellen und Kondensator gelten für alle. Als Nächstes: ${Netz.esc(vor || '')}.</p><div class="cards">${on.shop.ids.map((id, i) => karte(u, id, i)).join('')}</div>${wurfKnopf(on.shop.wurf)}<p class="nzh"><b id="bfUhr"></b> <span id="bfWarte"></span></p></div>`
    );
    const c = $('menu').querySelector('.card');
    if (c) c.focus({ preventScroll: true });
    vormalen(n + 1);
  }
  function koopWahl(i) {
    const s = on && on.shop;
    if (!s || s.gew || !s.ids[i]) return;
    s.gew = 1;
    Netz.sag(['w', s.n, i]);
    wahlTon(s.ids[i]);
    $('menu')
      .querySelectorAll('.card,.wurf')
      .forEach((b, j) => {
        b.disabled = true;
        if (j === i) b.classList.add('gew');
      });
    put('bfWarte', 'Gewählt.');
  }
  function wartetAuf(l) {
    if (!on.shop || !Array.isArray(l)) return;
    const n = l.filter(s => s !== on.sitz && on.ps[s]).map(s => on.ps[s].n);
    put('bfWarte', (on.shop.gew ? 'Gewählt. ' : '') + (n.length ? 'Wartet auf ' + n.join(', ') : ''));
  }
  function koopEnde(d) {
    if (!d) return;
    const G = on.g, u = on.u;
    G.aus = true;
    G.phase = 'aus';
    rail = null;
    fire = false;
    const ps = Array.isArray(d.ps) ? d.ps : [];
    const me = ps.find(p => p[0] === on.sitz) || [0, '', u.score, u.kills, u.shots, u.hits];
    // fürs eigene Profil im Browser; das Konto zählt der Server
    if (window.Konto)
      Konto.lauf('bf', {
        zeit: Math.round((performance.now() - on.t0) / 1000), lv: G.lv, welle: +d.w || 1, punkte: +me[2] || 0,
        abschuesse: +me[3] || 0, schuesse: +me[4] || 0, treffer: +me[5] || 0,
        ...(d.r && typeof d.r === 'object' ? d.r : { karte: G.karte }), rail: u.rail, kapseln: u.kap, unb: 0,
        gatling: u.gatling ? 1 : 0, koop: 1, online: 1,
      });
    boom(W / 2, H - 60, d.sieg ? 1.4 : 2.4, d.sieg ? 24 : 50);
    ton(d.sieg ? 'sieg' : 'verloren');
    over(`<div class="box"><h2>${d.sieg ? 'Stellung gehalten' : 'Stellung verloren'}</h2><p>Ihr habt bis Welle ${+d.w || 0} gehalten. Zusammen ${num(+d.team || 0)} Punkte.</p>
  <dl class="res">${ps.map(p => `<div><dt>${Netz.esc(p[0] === on.sitz ? 'Du' : String(p[1]))}</dt><dd>${num(+p[2] || 0)}</dd><small>${+p[3] || 0} Abschüsse, ${p[4] ? Math.round((p[5] / p[4]) * 100) : 0} %</small></div>`).join('')}</dl>
  <p class="klein">${d.zaehlt ? 'Die Runde zählt für dein Konto.' : window.Konto && Konto.token() ? 'Für dein Konto zählt die Runde erst ab 10 eigenen Treffern.' : 'Mit Konto zählt die Runde auch für die Bestenliste.'}</p>
  <div class="stack row"><button class="btn" data-act="nochmal">Nochmal</button><button class="btn alt" data-act="menu">Zum Menü</button></div></div>`);
  }

  /* ---------- Grenzen des Tages-Einsatzes für den Server: so viel geht an einem Tag höchstens, so schnell geht es
     frühestens ----------
     Z[w]: Sekunden, bis Welle w frühestens beginnt. P[w]: Punkte, die bis zum Ende von Welle w höchstens möglich sind
     (jeder Abschuss mit Kombo ×5, alle Boni). */
  const tagKarte = seed => zufall(misch(seed, 'k')).i() % KARTEN.length; // Karte des Tages, für alle gleich
  function grenze(tag) {
    const seed = misch('bf-tag-' + tag), ka = tagKarte(seed), m = LV[1].m * fak(ka, 'pkt'), Z = [0], P = [0];
    let z = 0, p = 0;
    for (let n = 1; n <= TAGW; n++) {
      const Q = plan(n, seed, 1, ka);
      let k = 0;
      for (const [, ty, , , x] of Q.q) {
        if (ty === 'stein') {
          k += (x === 2 ? 45 : 15) * m;
          continue;
        }
        k += ART[ty][1] * m * 5 * (x ? ASSP : 1);
        if (ty === 'teiler') k += 2 * ART.scout[1] * 0.6 * m * 5;
        if (ty === 'leger') k += 6 * ART.mine[1] * m * 5;
      }
      if (Q.boss === 'boss') k += 14 * ART.fighter[1] * m * 5;
      if (Q.boss === 'kreuzer') k += 6 * ART.sturz[1] * m * 5;
      if (Q.boss === 'kreuzer' || Q.boss === 'festung') k += 60 * 100 * m;
      if (Q.boss === 'festung') k += 8 * ART.mine[1] * m * 5;
      if (Q.boss === 'koenigin') k += 36 * ART.schwarm[1] * m * 5;
      Z[n] = Math.floor(z);
      P[n] = Math.ceil(p + k + 50 * n + 75 * n * m + (n === TAGW ? 100 * 20 * m : 0));
      z += Q.tEnde + 1;
      p += k + 50 * n + 75 * n * m;
    }
    Z[TAGW + 1] = Math.floor(z);
    return { Z, P };
  }

  /* ---------- Menü, Vorführung, Bedienung ---------- */
  /* Karte und Fähigkeit aussuchen. Die kleinen Bilder malt der Browser nach und nach, damit das Menü sofort da ist. */
  const kText = () => {
    const i = kGew(), r = S.rec.bf && S.rec.bf.k && S.rec.bf.k[i];
    return i < 0
      ? 'Jede Runde eine andere Karte. Ab Welle 4 und 8 verändert sie sich.'
      : KARTEN[i].t + (r ? ` Dein Rekord hier: ${num(r)}.` : '');
  };
  const kartenWahl = () =>
    `<div class="bfk" role="group" aria-label="Karte">${[-1, ...KARTEN.keys()].map(i => `<button type="button" data-act="bk" data-i="${i}" aria-pressed="${kGew() === i}">${i < 0 ? '<i aria-hidden="true">?</i>' : `<img data-k="${i}" alt="" width="104" height="58">`}<span>${i < 0 ? 'Zufall' : KARTEN[i].n}</span></button>`).join('')}</div><p class="klein" id="bfKt" aria-live="polite">${kText()}</p>`;
  const faehWahl = () =>
    `<div class="bff" role="group" aria-label="Fähigkeit">${FAEH.map((f, i) => `<button type="button" data-act="bf" data-i="${i}" aria-pressed="${fWahl() === i}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${f.icon}"/></svg><span>${f.n}</span></button>`).join('')}</div><p class="klein" id="bfFt" aria-live="polite">${fText()}</p>`;
  const fText = () => {
    const f = FAEH[fWahl()];
    return `${f.t} Lädt ${f.cd} Sekunden.`;
  };
  function bilderLaden() {
    const b = $('menu').querySelector('img[data-k]:not([src])');
    if (!b) return;
    b.src = BFB.vorschau(+b.dataset.k);
    setTimeout(bilderLaden, 0);
  }
  function aussuchen(a, el) {
    const i = +el.dataset.i;
    if (a === 'bk') {
      S.bfK = i;
      put('bfKt', kText());
      if (g && g.demo && !on && i >= 0) {
        g.karte = i;
        szene(i, 0, true);
      }
    } else {
      S.bfF = i;
      put('bfFt', fText());
    }
    save();
    el.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === el));
    // schon bereit: der Server erfährt den neuen Wunsch
    const d = truppD;
    if (d && d.ps[d.du] && d.ps[d.du][3]) Netz.sag(['bereit', 1, S.lvl.bf, fWahl(), kGew()]);
  }
  function idleInit() {
    on = null;
    ziel = null;
    rail = null;
    fire = false;
    fx = [];
    tx = [];
    msgLeer();
    clearTimeout(zaehlT);
    g = neuG({
      demo: true, karte: kGew() < 0 ? irnd(0, KARTEN.length - 1) : kGew(), seed: frisch(), Rh: zufall(frisch()),
    });
    g.tu = [neuTu(0)];
    resize(true);
    setTimeout(bilderLaden, 60);
    BFK.vorab(kGew());
    for (let i = 0; i < 3; i++) spawn('scout').x = rnd(0, W);
    spawn('fighter');
  }
  let restT = 0;
  function idle(dt) {
    t += dt;
    shake = Math.max(0, shake - dt);
    if (!g || !g.demo) {
      effekte(dt);
      return;
    }
    if (g.en.length < 4 && Math.random() < dt * 0.8) spawn(Math.random() < 0.3 ? 'fighter' : 'scout');
    demoT += dt;
    const u = g.tu[0],
      e = g.en.find(e => e.z > 0.5 && e.x > 30 && e.x < W - 30);
    if (e) {
      aim.x = lerp(aim.x, e.x + (e.vx || 0) * 0.1, dt * 3);
      aim.y = lerp(aim.y, e.y, dt * 3);
    }
    u.a = winkel(sockel(0), aim.x, aim.y);
    u.feuer = false;
    if (e && demoT > 0.5 && dist(aim, e) < 30) {
      demoT = 0;
      feuer(u, g.uhr, u.a);
    }
    schritt(dt);
    effekte(dt);
    if ((restT -= dt) < 0) {
      restT = 5;
      if ($('bfRest')) put('bfRest', rest());
    }
  }
  const HINT = () =>
    ST.touch
      ? '<p class="keys"><span>Finger ziehen: zielen und feuern</span><span>Railgun: Knopf antippen, dann aufs Ziel drücken und loslassen</span></p>'
      : hint([
          ['Maus', 'zielen'], ['Halten', 'feuern'], ['Q', 'Railgun'], ['R', 'kühlen'], ['E', 'EMP'], ['C', 'Fähigkeit'],
          ['F', 'Verstärkung'],
        ]);
  return {
    resize,
    draw,
    update,
    report,
    idleInit,
    idle,
    quit,
    leave() {
      fire = false;
      if (rail) railZu(true);
      rail = null;
      const u = meinTu();
      if (u) u.feuer = false;
    },
    online: () => !!on,
    menu: () => {
      const r = S.rec.bf;
      return `<div class="box title"><h2>Stellung halten</h2><p>Drohnenwellen greifen die Basis an. Schieß sie ab, fang ihre Schüsse ab und lass das Rohr nicht überhitzen. Nach jeder Welle wählst du eine Verbesserung, jede fünfte bringt einen Boss.</p>${seg(
        'Schwierigkeit',
        LV.map(l => l.n),
        S.lvl.bf
      )}${kartenWahl()}${faehWahl()}<button class="btn big" data-act="start">Einsatz starten</button>${tagPanel()}${Netz.knopf('bf')}${r && r.score ? `<p class="rec">Rekord: ${num(r.score)} Punkte, Welle ${r.wave}</p>` : ''}${HINT()}</div>`;
    },
    hud: () => `<div class="tl"><b id="bfW">Welle 1</b><span id="bfN"></span><span id="bfFx" class="fxz"></span></div><div class="tr"><b id="bfS">0</b><span id="bfC">×1</span><span id="bfT"></span></div>
    <div id="bfBoss" hidden><b id="bfBn"></b><div><i></i></div></div><div id="bfMsg" class="msg" aria-live="polite"></div>
    <button id="bfV" class="hilfe" data-hud="hilfe" hidden>Verstärkung${ST.touch ? '' : ' <kbd>F</kbd>'} <small id="bfVn"></small></button>
    <div class="bl"><span>Schild</span><div id="bfH" class="cells">${'<i class="on"></i>'.repeat(12)}</div></div>
    <div class="br"><button id="bfHeat" class="heat" data-hud="cool"><span>Hitze${ST.touch ? '' : ' <kbd>R</kbd>'}</span><div><i></i><u></u></div></button><button id="bfR" class="emp rail" data-hold="rail">Railgun${ST.touch ? '' : ' <kbd>Q</kbd>'}</button><button id="bfA" class="emp faeh" data-hud="faeh" ><svg viewBox="0 0 24 24" aria-hidden="true"><path d=""/></svg>${ST.touch ? '' : '<kbd>C</kbd>'}</button><button id="bfE" class="emp" data-hud="emp">EMP${ST.touch ? '' : ' <kbd>E</kbd>'}</button></div>`,
    start,
    /* Aus der Freundesliste: verbinden und gleich in den Trupp */
    trupp(c) {
      ziel = c;
      Netz.warte('Verbinde …');
      verbinde();
    },
    act(a, el) {
      if (a === 'start') play();
      if (a === 'tag') play('tag');
      if (a === 'wurf') wuerfeln();
      if (a === 'mod') {
        if (on) koopWahl(+el.dataset.i);
        else take(+el.dataset.i);
      }
      if (a === 'online' || a === 'nz-los') Netz.act('bf', a, el, () => verbinde());
      if (a === 'kg') Netz.sag(['gruenden']);
      if (a === 'kb') beitreten(el.dataset.c);
      if (a === 'kr') Netz.sag(['bereit', +el.dataset.an, S.lvl.bf, fWahl(), kGew()]);
      if (a === 'bk' || a === 'bf') aussuchen(a, el);
      if (a === 'ko') Netz.sag(['oeffnen', el.getAttribute('aria-pressed') === 'true' ? 0 : 1]);
      if (a === 'kx') Netz.sag(['entfernen', +el.dataset.s]);
      if (a === 'kv') {
        truppD = null;
        hMeld = '';
        Netz.sag(['verlassen']);
        halleZeigen();
      }
      if (a === 'nochmal') {
        idleInit();
        Netz.warte('Zurück zum Trupp …');
        Netz.sag(['neu']);
      }
    },
    pickKey(c) {
      if (c === 'Digit4') {
        wuerfeln();
        return true;
      }
      const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(c);
      if (i < 0) return false;
      if (on) koopWahl(i);
      else take(i);
      return true;
    },
    hudAct(a) {
      if (a === 'emp') empLos();
      if (a === 'cool') kuehlen();
      if (a === 'faeh') faehigLos();
      if (a === 'hilfe') hilfeLos();
    },
    hold(a, an) {
      if (a !== 'rail' || ST.mode !== 'play') return;
      if (ST.touch) {
        if (an) rail = rail && rail.scharf ? null : { scharf: true, quelle: 'tipp' };
        return;
      }
      if (an) railAuf('knopf');
      else if (rail && rail.quelle === 'knopf') railZu();
    },
    down(x, y, e) {
      if (ST.mode !== 'play') return;
      if (e.button === 2) {
        kuehlen();
        return;
      }
      toW(x, y);
      if (rail && rail.scharf) {
        rail = null;
        railAuf('tipp');
        return;
      }
      if (!rail) fire = true;
    },
    move(x, y) {
      if (ST.mode === 'play') toW(x, y);
    },
    up() {
      fire = false;
      if (rail && rail.lade && rail.quelle === 'tipp') railZu();
    },
    key(c) {
      if (c === 'KeyE') empLos();
      if (c === 'KeyR') kuehlen();
      if (c === 'KeyQ') railAuf('q');
      if (c === 'KeyC') faehigLos();
      if (c === 'KeyF') hilfeLos();
    },
    keyup(c) {
      if (c === 'KeyQ' && rail && rail.quelle === 'q') railZu();
    },
    /* Für den Spielserver: dieselben Regeln, ohne Bild und Ton */
    regeln: {
      stumm() {
        stumm = true;
        W = KW;
        H = KH;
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
      neuG,
      neuTu,
      welle,
      schritt,
      feuer,
      kuehl,
      railAn,
      railLos,
      railDamals,
      rueck,
      emp,
      hilfe,
      merke,
      angebot,
      neuLos,
      nimm,
      vorschau,
      plan,
      misch,
      zufall,
      grenze,
      heizt,
      punkte,
      ende,
      faehig,
      zahlen,
      tuDaten,
      tuSetze,
      nE,
      nF,
      nK,
      nS,
      nW,
      bits,
      KARTEN,
      FAEH,
      tagKarte,
      akt,
      gross,
      R1,
      R3,
      LV,
      KW,
      KH,
      LAG,
      BLICK,
      STEIL,
      TAGW,
      MODI,
      ARTEN,
      EVT,
      HZ,
      MAXEN,
    },
  };
})();
