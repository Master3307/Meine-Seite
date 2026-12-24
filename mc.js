'use strict';
/* Minecraft-Welt: „Meine Kraft“. Seitenansicht zum Graben, Bauen und Werken in einer endlosen Landschaft. Die Welten liegen
   im Browser des Besuchers.
   Regeln stehen in mcwelt.js (gelten auch auf dem Spielserver), Bilder in mcbild.js, Klänge in mcklang.js. */
GAMES.mc = (() => {
  const {
    CW,
    WY,
    SEE,
    BODEN,
    GLUT,
    HOELLE,
    TAG,
    REACH,
    B,
    ID,
    ANZ,
    GR,
    REZ,
    WZ,
    MOB,
    BIOM,
    STAMM,
    BRETT,
    KEIM,
    cxVon,
    at,
    set,
    solid,
    fest,
    fluessig,
    dach,
    oben,
    biom,
    hoehe,
    hits,
    body,
    lum,
    sun,
    steht,
    passt,
    setzbar,
    wzName,
    ENDX,
    ENDM,
    EY,
    GRENZE,
  } = MCW;
  const ALT = 'was-justus-zockt-welt',
    LISTE = 'was-justus-zockt-welten',
    OKEY = 'was-justus-zockt-online',
    NEULAND = 'was-justus-zockt-neuland',
    HERZEN = 10,
    LUFT = 15,
    HOCH = -38,
    ARTEN = Object.keys(MOB);
  let w = 800, h = 500, T = 48, g = null, t = 0, skin = null, ptr = null, act_ = null, lc = null, keyb = {}, zs = null;
  const nimm = n => {
      g = MCW.g = n;
      return n;
    },
    frei = () => g.mode === 'kreativ',
    txt = s =>
      String(s || '')
        .normalize('NFC')
        .replace(/[^\p{L}\p{N} _.,!?-]/gu, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 24);

  /* ---------- Ziele: die ersten elf bis zu den Kristallen zählen für die Bestzeit ---------- */
  const got = (...l) => l.reduce((a, n) => a + (g.got[n] || 0), 0),
    nahe = n => stationen().has(n);
  const GOAL = [
      ['Fälle einen Baum: 3 Stämme', () => got(...STAMM) >= 3],
      ['Inventar: Bretter herstellen', () => got(...BRETT) >= 4],
      ['Bau eine Werkbank und stell sie auf', () => nahe(ID.werkbank)],
      ['Werkbank: Holzspitzhacke bauen', () => g.wz.pick >= 1],
      ['Sammle 8 Steine', () => got(3) >= 8],
      ['Werkbank: Steinspitzhacke bauen', () => g.wz.pick >= 2],
      ['Finde Kohle und bau Fackeln', () => got(11) >= 1],
      ['Finde 4 Eisenerz', () => got(9) >= 4],
      ['Bau einen Ofen und schmilz Eisen', () => got(ID.eisen) >= 1],
      ['Werkbank: Eisenspitzhacke bauen', () => g.wz.pick >= 3],
      ['Finde 3 Kristalle tief im Schiefer', () => got(10) >= 3],
      ['Finde einen Diamanten', () => got(ID.diamant) >= 1],
      ['Bau einen Amboss und eine Diamantspitzhacke', () => g.wz.pick >= 4],
      ['Grab dich bis in die Unterwelt', () => g.p.y > GLUT + 3],
      ['Besiege eine Lohe', () => got(ID.rute) >= 1 || (g.bes.lohe || 0) > 0],
      ['Schmilz antiken Schrott zu Netherit', () => got(ID.netherit) >= 1],
      ['Bau einen Wächteraltar und tippe ihn in der Unterwelt an', () => (g.bes.ruf || 0) > 0],
      ['Besiege den Wächter', () => (g.bes.waechter || 0) > 0],
      ['Verzaubere ein Werkzeug am Zaubertisch', () => tat('zauber') > 0],
      ['Bau Enderaugen und finde mit ihnen die Festung', () => tat('o_feste') > 0],
      ['Setz Augen in die Rahmen und geh durch das Endportal', () => tat('ende') > 0],
      ['Besiege den Enderdrachen', () => (g.bes.drache || 0) > 0],
    ],
    ERSTE = 11;

  /* ---------- Fortschritte: jede Welt hat ihre eigenen, wie im Original ----------
     Kennung, Reiter, Bild, Name, Aufgabe (deutsch|englisch) und wann es geschafft ist. g.tat zählt, was sonst nirgends
     steht. */
  const hat = (...l) => l.some(k => g.got[ID[k]] > 0),
    tat = k => g.tat[k] || 0,
    wzAb = (k, n) => !frei() && g.wz[k] >= n,
    besiegtHat = k => (g.bes[k] || 0) > 0,
    tue = k => {
      g.tat[k] = (g.tat[k] || 0) + 1;
      g.dirty = true;
    },
    gesehen = (...l) => l.some(k => tat('s_' + k) > 0),
    ESSEN = B.map((_, n) => n).filter(n => B[n] && B[n].iss),
    FREUND = ARTEN.filter(k => !MOB[k].feind && !MOB[k].gesch && !MOB[k].ding),
    FEINDE = ARTEN.filter(k => MOB[k].feind === 1 && !MOB[k].gesch);
  const alleBio = l => l.every(i => MCW.kennt(g, 'bio', i)),
    OBEN = BIOM.map((_, i) => i).filter(i => i < 20 || i > 29),
    BAUTEN = [
      'dorf', 'pyramide', 'tempel', 'iglu', 'dschungel', 'huette', 'posten', 'anwesen', 'monument', 'portal', 'ruine',
      'wrack', 'brunnen', 'kerker', 'mine', 'festung', 'bastion', 'kammer', 'stadt', 'geode', 'fossil', 'feste',
      'endstadt',
    ];
  const REITER = ['Minecraft', 'Unterwelt', 'Das Ende', 'Abenteuer', 'Landleben', 'Technik'],
    FORT = [
      [
        'bank',
        0,
        'werkbank',
        'Minecraft|Minecraft',
        'Bau eine Werkbank: das Herz des Spiels.|Build a crafting table: the heart of the game.',
        () => hat('werkbank'),
      ],
      ['stein', 0, 3, 'Steinzeit|Stone Age', 'Bau Stein ab.|Mine some stone.', () => g.got[3] > 0],
      [
        'steinhacke',
        0,
        ['pick', 2],
        'Technischer Fortschritt|Getting an Upgrade',
        'Stell eine bessere Spitzhacke her.|Craft a better pickaxe.',
        () => wzAb('pick', 2),
      ],
      [
        'eisen',
        0,
        'eisen',
        'Eisenhart|Acquire Hardware',
        'Schmilz einen Eisenbarren.|Smelt an iron ingot.',
        () => hat('eisen'),
      ],
      [
        'ruest',
        0,
        ['ruest', 1],
        'Rüste dich!|Suit Up',
        'Schütz dich mit einer Rüstung.|Protect yourself with armor.',
        () => wzAb('ruest', 1),
      ],
      [
        'lava',
        0,
        'lavaeimer',
        'Jetzt wird’s heiß|Hot Stuff',
        'Füll einen Eimer mit Lava.|Fill a bucket with lava.',
        () => hat('lavaeimer'),
      ],
      [
        'eisenhacke',
        0,
        ['pick', 3],
        'Ist das nicht Eisen?|Isn’t It Iron Pick',
        'Stell eine Eisenspitzhacke her.|Craft an iron pickaxe.',
        () => wzAb('pick', 3),
      ],
      [
        'obsidian',
        0,
        'obsidian',
        'Eiskübelherausforderung|Ice Bucket Challenge',
        'Bau einen Block Obsidian ab.|Mine a block of obsidian.',
        () => hat('obsidian'),
      ],
      ['diamant', 0, 'diamant', 'Diamanten!|Diamonds!', 'Finde einen Diamanten.|Find a diamond.', () => hat('diamant')],
      [
        'diaruest',
        0,
        ['ruest', 4],
        'Diamanten für dich|Cover Me with Diamonds',
        'Trag eine Diamantrüstung.|Wear diamond armor.',
        () => wzAb('ruest', 4),
      ],
      [
        'zauber',
        0,
        'zaubertisch',
        'Verzauberer|Enchanter',
        'Verzaubere etwas am Zaubertisch.|Enchant something at an enchanting table.',
        () => tat('zauber') > 0,
      ],
      [
        'zauber30',
        0,
        'regal',
        'Große Magie|High Magic',
        'Verzaubere etwas mit dem dritten Angebot und 15 Bücherregalen.|Enchant something with the third offer and 15 bookshelves.',
        () => tat('zauber30') > 0,
      ],
      [
        'tiefer',
        0,
        'netherrack',
        'Wir müssen noch tiefer|We Need to Go Deeper',
        'Grab dich bis in die Unterwelt.|Dig your way into the Nether.',
        () => tat('unten') > 0,
      ],
      [
        'auge',
        0,
        'auge',
        'Adlerauge|Eye Spy',
        'Finde eine Festung mit Endportal.|Find a stronghold with an End portal.',
        () => tat('o_feste') > 0,
      ],
      [
        'ende0',
        0,
        'rahmen1',
        'Das Ende?|The End?',
        'Betritt das Endportal.|Enter the End portal.',
        () => tat('ende') > 0,
      ],
      [
        'festung',
        1,
        'netherz',
        'Eine schreckliche Festung|A Terrible Fortress',
        'Finde eine Netherfestung.|Find a Nether fortress.',
        () => tat('o_festung') > 0,
      ],
      [
        'bastion',
        1,
        'goldschwarz',
        'Das waren noch Zeiten|Those Were the Days',
        'Betritt eine Bastionsruine.|Enter a bastion remnant.',
        () => tat('o_bastion') > 0,
      ],
      [
        'rute',
        1,
        'rute',
        'Spiel mit dem Feuer|Into Fire',
        'Nimm einer Lohe ihre Rute ab.|Relieve a blaze of its rod.',
        () => hat('rute'),
      ],
      [
        'ghast',
        1,
        'traene',
        'Zurück zum Absender|Return to Sender',
        'Besiege einen Ghast.|Defeat a ghast.',
        () => besiegtHat('ghast'),
      ],
      [
        'kopf',
        1,
        'witherkopf',
        'Gruseliges Skelett|Spooky Scary Skeleton',
        'Erbeute den Schädel eines Witherskeletts.|Obtain a wither skeleton’s skull.',
        () => hat('witherkopf'),
      ],
      [
        'wein',
        1,
        'weinobsidian',
        'Wer schneidet hier Zwiebeln?|Who Is Cutting Onions?',
        'Hol dir weinenden Obsidian.|Obtain crying obsidian.',
        () => hat('weinobsidian'),
      ],
      [
        'schrott',
        1,
        'schrott',
        'Tief versteckt|Hidden in the Depths',
        'Finde antiken Schrott.|Find ancient debris.',
        () => hat('schrott'),
      ],
      [
        'netherit',
        1,
        ['ruest', 5],
        'Bedeck mich mit Trümmern|Cover Me in Debris',
        'Trag eine Netheritrüstung.|Wear netherite armor.',
        () => wzAb('ruest', 5),
      ],
      [
        'urlaub',
        1,
        'seelensand',
        'Heiße Urlaubsziele|Hot Tourist Destinations',
        'Besuch alle fünf Landschaften der Unterwelt.|Visit all five Nether biomes.',
        () => alleBio([20, 21, 22, 23, 24]),
      ],
      [
        'altar',
        1,
        'altar',
        'Herr der Tiefe|Master of the Deep',
        'Besiege den Wächter der Unterwelt.|Defeat the Warden of the Nether.',
        () => besiegtHat('waechter'),
      ],
      [
        'ende',
        2,
        'endstein',
        'Das Ende|The End',
        'Setz einen Fuß auf die Insel im Nichts.|Set foot on the island in the void.',
        () => tat('ende') > 0,
      ],
      [
        'kristalle',
        2,
        'endkristall',
        'Lichter aus|Lights Out',
        'Zerstöre alle acht Endkristalle.|Destroy all eight End crystals.',
        () => (g.bes.kristallE || 0) >= 8,
      ],
      [
        'drache',
        2,
        'drachenkopf',
        'Befreie das Ende|Free the End',
        'Besiege den Enderdrachen. Viel Glück!|Defeat the ender dragon. Good luck!',
        () => besiegtHat('drache'),
      ],
      [
        'ei',
        2,
        'drachenei',
        'Die nächste Generation|The Next Generation',
        'Nimm das Drachenei mit.|Take the dragon egg with you.',
        () => hat('drachenei'),
      ],
      [
        'transit',
        2,
        'transit',
        'Ferner Kurzurlaub|Remote Getaway',
        'Entkomme von der Insel.|Escape the island.',
        () => tat('transit') > 0,
      ],
      [
        'stadt',
        2,
        'purpur',
        'Die Stadt am Ende des Spiels|The City at the End of the Game',
        'Geh ruhig rein, was soll schon passieren?|Go on in, what could happen?',
        () => tat('o_endstadt') > 0,
      ],
      [
        'schwebe',
        2,
        'schale',
        'Tolle Aussicht von hier oben|Great View From Up Here',
        'Lass dich vom Geschoss eines Shulkers in die Luft heben.|Let a shulker’s bullet lift you into the air.',
        () => tat('schwebe') > 0,
      ],
      [
        'wieder',
        2,
        'glas',
        'Das Ende … schon wieder …|The End... Again...',
        'Ruf den Enderdrachen mit einem Endkristall zurück.|Bring the ender dragon back with an End crystal.',
        () => tat('wieder') > 0,
      ],
      [
        'aben',
        3,
        ['schwert', 1],
        'Abenteuer|Adventure',
        'Besiege ein Tier oder werde selbst besiegt.|Defeat a creature, or be defeated.',
        () => tat('tot') > 0 || Object.keys(g.bes).some(k => k !== 'ruf'),
      ],
      [
        'jagd',
        3,
        ['schwert', 3],
        'Monsterjäger|Monster Hunter',
        'Besiege ein Monster.|Defeat a hostile monster.',
        () => FEINDE.some(besiegtHat),
      ],
      [
        'jagd15',
        3,
        ['schwert', 4],
        'Großwildjagd der Nacht|Hunter of the Night',
        'Besiege 15 verschiedene Monster.|Defeat 15 different monsters.',
        () => FEINDE.filter(besiegtHat).length >= 15,
      ],
      [
        'jagdalle',
        3,
        ['schwert', 5],
        'Monster gejagt|Monsters Hunted',
        'Besiege jedes Monster, das es gibt.|Defeat every monster there is.',
        () => FEINDE.every(besiegtHat),
      ],
      ['bett', 3, 'bett', 'Süße Träume|Sweet Dreams', 'Schlaf in einem Bett.|Sleep in a bed.', () => tat('schlaf') > 0],
      [
        'zeit',
        3,
        'schneegras',
        'Abenteuerzeit|Adventuring Time',
        'Entdecke jede Landschaft an der Oberfläche.|Discover every surface biome.',
        () => alleBio(OBEN),
      ],
      [
        'sturz',
        3,
        'heu',
        'Höhlen und Klippen|Caves & Cliffs',
        'Fall 30 Blöcke tief und überlebe.|Fall 30 blocks and survive.',
        () => tat('sturz') > 0,
      ],
      [
        'pluender',
        3,
        'smaragd',
        'Wer ist jetzt der Plünderer?|Who’s the Pillager Now?',
        'Besiege einen Plünderer.|Defeat a pillager.',
        () => besiegtHat('pluenderer'),
      ],
      [
        'pruefung',
        3,
        'birne',
        'Prüfung bestanden|Minecraft: Trial(s) Edition',
        'Betritt eine Prüfkammer.|Enter a trial chamber.',
        () => tat('o_kammer') > 0,
      ],
      [
        'wind',
        3,
        'windkugel',
        'Wer braucht schon Raketen?|Who Needs Rockets?',
        'Schleuder dich mit einer Windkugel in die Luft.|Launch yourself into the air with a wind charge.',
        () => tat('wind') > 0,
      ],
      [
        'leise',
        3,
        'sculk',
        'Ganz leise|Sneak 100',
        'Betritt eine antike Stadt.|Enter an ancient city.',
        () => tat('o_stadt') > 0,
      ],
      [
        'kaefig',
        3,
        'spawner',
        'Käfig auf|Cage Breaker',
        'Bau einen Monsterspawner ab.|Break a monster spawner.',
        () => tat('kaefigweg') > 0,
      ],
      [
        'herz',
        3,
        'knarzherz',
        'Herzverpflanzung|Heart Transplanter',
        'Hol dir ein Knarzherz aus dem blassen Garten.|Take a creaking heart from the pale garden.',
        () => hat('knarzherz'),
      ],
      [
        'welt',
        3,
        'kompost',
        'Weltenbummler|Globetrotter',
        'Besuch 12 verschiedene Arten von Bauwerken.|Visit 12 different kinds of structures.',
        () => BAUTEN.filter(k => tat('o_' + k)).length >= 12,
      ],
      ['land', 4, 'brot', 'Landleben|Husbandry', 'Iss etwas.|Eat something.', () => ESSEN.some(n => tat('i_' + n))],
      [
        'saat',
        4,
        'samen',
        'Ein Platz zum Säen|A Seedy Place',
        'Pflanz etwas an und sieh ihm beim Wachsen zu.|Plant a seed and watch it grow.',
        () => tat('saat') > 0,
      ],
      [
        'ernte',
        4,
        'weizen',
        'Erntedank|Harvest Festival',
        'Ernte 40 reife Pflanzen.|Harvest 40 ripe crops.',
        () => tat('ernte') >= 40,
      ],
      [
        'satt',
        4,
        'steak',
        'Ausgewogene Ernährung|A Balanced Diet',
        'Iss alles, was essbar ist, auch wenn es dir nicht guttut.|Eat everything that is edible, even if it’s not good for you.',
        () => ESSEN.every(n => tat('i_' + n)),
      ],
      [
        'schaufel',
        4,
        ['schaufel', 5],
        'Echte Hingabe|Serious Dedication',
        'Mach aus Netherit eine Schaufel und denk über dein Leben nach.|Turn netherite into a shovel, then reflect on your life choices.',
        () => wzAb('schaufel', 5),
      ],
      [
        'biene',
        4,
        'wabe',
        'Bienenflüsterer|Bee Our Guest',
        'Hol dir eine Honigwabe.|Get some honeycomb.',
        () => hat('wabe'),
      ],
      ['fisch', 4, 'fisch', 'Petri Heil|Fishy Business', 'Fang einen Fisch.|Catch a fish.', () => hat('fisch')],
      [
        'holz',
        4,
        1,
        'Baumkunde|Tree Expert',
        'Sammle zehn verschiedene Holzarten.|Collect ten different kinds of wood.',
        () => STAMM.filter(n => g.got[n] > 0).length >= 10,
      ],
      [
        'axolotl',
        4,
        'tonball',
        'Niedlichster Räuber|The Cutest Predator',
        'Finde einen Axolotl in den üppigen Höhlen.|Find an axolotl in the lush caves.',
        () => gesehen('axolotl'),
      ],
      [
        'schnueff',
        4,
        'fackellilie',
        'Riecht interessant|Smells Interesting',
        'Begegne einem Schnüffler.|Meet a sniffer.',
        () => gesehen('schnueffler'),
      ],
      [
        'zoo',
        4,
        'mohn',
        'Zoobesuch|Two by Two',
        'Begegne 20 verschiedenen friedlichen Tieren.|Meet 20 different peaceful animals.',
        () => FREUND.filter(k => tat('s_' + k)).length >= 20,
      ],
      [
        'strom',
        5,
        'redstone',
        'Unter Strom|Live Wire',
        'Verleg eine Redstoneleitung.|Lay redstone wire.',
        () => tat('leitung') > 0,
      ],
      [
        'kolben',
        5,
        'kolben',
        'Voll auf Zack|Full Steam',
        'Lass einen Kolben arbeiten.|Get a piston to work.',
        () => tat('kolben') > 0,
      ],
      [
        'sesam',
        5,
        'eisentuer',
        'Sesam, öffne dich|Open Sesame',
        'Öffne eine Eisentür mit Redstone.|Open an iron door with redstone.',
        () => tat('eisentuer') > 0,
      ],
      [
        'schuss',
        5,
        'spender',
        'Selbstschuss|Automatic Fire',
        'Lass einen Spender schießen.|Make a dispenser fire.',
        () => tat('spender') > 0,
      ],
      [
        'musik',
        5,
        'platten',
        'Klang der Musik|Sound of Music',
        'Spiel auf einer Bergwiese eine Platte ab. Jede andere Wiese geht auch.|Play a record in the meadows. Any other place works too.',
        () => tat('platte') > 0,
      ],
      [
        'note',
        5,
        'noten',
        'Eigene Melodie|A Tune of Your Own',
        'Stimm einen Notenblock.|Tune a note block.',
        () => tat('note') > 0,
      ],
      ['bumm', 5, 'tnt', 'Mit einem Knall|With a Bang', 'Zünde TNT.|Ignite TNT.', () => tat('tnt') > 0],
      [
        'kette',
        5,
        'verst',
        'Fernzünder|Remote Control',
        'Zünde TNT mit Redstone.|Ignite TNT with redstone.',
        () => tat('kette') > 0,
      ],
    ];
  for (const f of FORT) {
    const [a, b] = f[3].split('|'), [c, d] = f[4].split('|');
    f[3] = a;
    f[4] = c;
    if (typeof SPRACHE !== 'undefined') {
      SPRACHE.dazu(a, b);
      SPRACHE.dazu(c, d);
    }
  }
  /* Nur diese Zähler werden aus einem gespeicherten Stand übernommen */
  const TATEN = new Set([
    'zauber',
    'zauber30',
    'unten',
    'ende',
    'transit',
    'schwebe',
    'wieder',
    'tot',
    'schlaf',
    'sturz',
    'wind',
    'kaefigweg',
    'saat',
    'ernte',
    'leitung',
    'kolben',
    'eisentuer',
    'spender',
    'platte',
    'note',
    'tnt',
    'kette',
    ...BAUTEN.map(k => 'o_' + k),
    ...ESSEN.map(n => 'i_' + n),
    ...FREUND.map(k => 's_' + k),
  ]);
  const fertige = () => FORT.filter(f => g.adv[f[0]]).length;
  function fortschritt() {
    const l = FORT.filter(f => !g.adv[f[0]] && f[5]());
    if (!l.length) {
      g.alteste = false;
      return;
    }
    for (const f of l) g.adv[f[0]] = 1;
    g.dirty = true;
    laut('fortschritt');
    // eine Welt von früher: nicht alles einzeln melden
    if (g.alteste) {
      g.alteste = false;
      toast(l.length + ' Fortschritte schon geschafft');
      return;
    }
    xp(5 * l.length);
    for (const f of l) toast('Fortschritt: ' + f[3]);
  }

  /* ---------- Welten sichern und laden ---------- */
  const welten = () => {
    const l = load(LISTE);
    return Array.isArray(l) ? l.filter(q => q && /^[a-z0-9]{4,12}$/.test(q.id)).sort((a, b) => b.t - a.t) : [];
  };
  const STAND = [
      'inv', 'hot', 'sel', 'wz', 'got', 'bes', 'made', 'goal', 'time', 'heim', 'bio', 'bio2', 'lv', 'xp', 'saat', 'vz',
      'adv', 'tat',
    ],
    stand = () => {
      const o = { v: 2, p: [g.p.x, g.p.y, g.p.hp] };
      for (const k of STAND) o[k] = g[k];
      return o;
    };
  const zahl = (v, a, b, c) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, a, b) : c),
    zaehlung = (o, gut) => {
      const r = {};
      if (o && typeof o === 'object')
        for (const k of Object.keys(o)) {
          const n = Math.floor(zahl(o[k], 0, 1e6, 0));
          if (n > 0 && gut(k)) r[k] = n;
        }
      return r;
    };
  /* Manche Blöcke haben mehrere Zustände (an, aus, gedreht). In der Tasche liegt immer der Grundzustand. */
  const echt = n => (B[n] && B[n].zu) || +n;
  /* Nimmt aus einem gespeicherten oder fremden Stand nur an, was es gibt. Alles andere bekommt den Anfangswert. */
  function uebernehmen(d) {
    const f = frei(), z = (d && d.wz) || {};
    g.inv = {};
    for (const [k, n] of Object.entries(zaehlung(d && d.inv, k => B[k]))) g.inv[echt(k)] = (g.inv[echt(k)] || 0) + n;
    g.got = zaehlung(d && d.got, k => B[k]);
    g.bes = zaehlung(d && d.bes, k => MOB[k] || k === 'ruf');
    g.wz = {};
    for (const [k] of WZ) g.wz[k] = f ? 4 : Math.floor(zahl(z[k], 0, 5, 0));
    g.hot =
      Array.isArray(d && d.hot) && d.hot.length === 8
        ? d.hot.map(echt).map(n => (B[n] && (f || g.inv[n]) ? n : 0))
        : f
          ? [1, 3, 7, 5, 11, 10, ID.glas, ID.gras]
          : Array(8).fill(0);
    g.sel = Math.floor(zahl(d && d.sel, 0, 8, 0));
    g.made = zahl(d && d.made, 0, 1e9, 0);
    g.goal = Math.floor(zahl(d && d.goal, 0, GOAL.length, 0));
    g.time = zahl(d && d.time, 0, 1e9, 0);
    for (const k of ['bio', 'bio2']) g[k] = Math.floor(zahl(d && d[k], 0, 2 ** 31 - 1, 0));
    g.lv = Math.floor(zahl(d && d.lv, 0, 999, 0));
    g.xp = Math.floor(zahl(d && d.xp, 0, MCW.xpBis(g.lv) - 1, 0));
    g.saat = Math.floor(zahl(d && d.saat, 0, 2 ** 31 - 1, Math.random() * 2 ** 31));
    g.vz = MCW.vzVon(d && d.vz);
    g.tat = zaehlung(d && d.tat, k => TATEN.has(k));
    g.adv = {};
    if (d && d.adv) for (const q of FORT) if (d.adv[q[0]] === 1) g.adv[q[0]] = 1;
    g.alteste = !!d && !d.adv;
    const h = d && d.heim;
    g.heim =
      Array.isArray(h) && h.every(Number.isFinite) && Math.abs(h[0]) < MCW.WEIT && h[1] > 0 && h[1] < WY
        ? [h[0], h[1]]
        : null;
    Object.assign(g, { fx: [], tx: [], tnt: [], ar: 0 });
    const q = d && d.p, s = start();
    g.p = { x: s.x, y: s.y, vx: 0, vy: 0, f: 1, walk: 0, hp: HERZEN, inv: 0, reg: 0, luft: LUFT, hebt: 0 };
    if (
      Array.isArray(q) &&
      q.every(Number.isFinite) &&
      (Math.abs(q[0]) < MCW.WEIT || (q[0] > ENDX - MCW.WEIT / 20 && q[0] < GRENZE)) &&
      q[1] > -40 &&
      q[1] < WY
    ) {
      g.p.x = q[0];
      g.p.y = q[1];
      g.p.hp = clamp(q[2] || HERZEN, 0.5, HERZEN);
    }
    g.hoch = g.p.y;
  }
  /* Wo man anfängt: am Startplatz oder dem eigenen Bett. Ist dort zugebaut, darüber. */
  function start() {
    const e = g.heim;
    let x = 0.5, y = hoehe(0) - 0.01;
    if (e && at(Math.floor(e[0]), Math.floor(e[1] - 0.5)) === ID.bett) {
      x = e[0];
      y = e[1];
    }
    for (let i = 0; i < WY && hits(x, y); i++) y--;
    return { x, y };
  }
  function frisch(mode, name, s) {
    nimm(MCW.neueWelt(mode, s === undefined ? (Math.random() * 2 ** 32) | 0 : s));
    g.name = name;
    g.id = Math.random().toString(36).slice(2, 10).padEnd(8, '0');
    uebernehmen(null);
    return g;
  }
  function oeffne(d) {
    if (!d || d.v !== 2 || !Number.isInteger(d.s)) return false;
    // eine Welt von früher behält ihre Landschaft
    nimm(MCW.neueWelt(d.mode === 'kreativ' ? 'kreativ' : 'überleben', d.s));
    g.alt = MCW.alteWelt(d.alt);
    MCW.ausText(d.e);
    g.v1 = MCW.landVon(d.v1);
    g.v2 = MCW.landVon(d.v2);
    g.dr = Math.floor(zahl(d.dr, 0, 1e6, 0));
    const orte = [d.p, d.heim].filter(q => Array.isArray(q) && Math.abs(q[0]) < MCW.WEIT).map(q => q[0]);
    if (!('v1' in d)) MCW.altesLand('v1', orte);
    // noch ohne die dritte Landschaft: Vor dem Spielen wird gefragt, bis dahin bleibt die Datei, wie sie ist
    g.frage = !('v2' in d);
    if (g.frage) MCW.altesLand('v2', orte);
    if (!d.oh) MCW.hausWeg();
    g.day = zahl(d.day, 0, 1, 0.2);
    g.name = txt(d.n) || 'Welt';
    uebernehmen(d);
    return true;
  }
  const lies = id => {
    const ok = oeffne(load(ALT + '-' + id));
    if (ok) g.id = id;
    return ok;
  };
  const alsDatei = () => ({
    v: 2, n: g.name, mode: g.mode, s: g.s, alt: g.alt, v1: g.v1, v2: g.frage ? undefined : g.v2, dr: g.dr, oh: 1,
    e: MCW.alsText(), day: g.day,
    ...stand(),
  });
  function store() {
    if (!g || g.demo) return true;
    g.dirty = false;
    if (g.on) return lege(OKEY, { ...load(OKEY), [g.on]: { ...stand(), id: g.wid } });
    const ok =
      lege(ALT + '-' + g.id, alsDatei()) &&
      lege(LISTE, [
        {
          id: g.id, n: g.name, m: g.mode === 'kreativ' ? 'k' : 'u', t: Date.now(), z: Math.round(g.time), f: fertige(),
        },
        ...welten().filter(q => q.id !== g.id),
      ]);
    if (!ok) {
      g.dirty = true;
      note(
        'Speichern ging nicht: Der Speicher deines Browsers ist voll. Lösch eine alte Welt oder sichere diese als Datei.',
        6000
      );
    }
    return ok;
  }
  /* Stände der alten Fassung: Kohle und Eisen waren dort Blöcke, und das Inventar war eine Liste */
  const FRUEHER = { 8: ID.kohle, 9: ID.eisen },
    altesInv = l => {
      const o = {};
      if (Array.isArray(l)) for (const q of l) if (q && q.b > 0 && q.b < 12) o[FRUEHER[q.b] || q.b] = q.n;
      return o;
    };
  const alterStand = d => {
    const l = Array.isArray(d.got) ? d.got : [], o = {};
    l.forEach((n, i) => {
      if (i > 0 && i < 12) o[i === 8 ? ID.kohle : i] = n;
    });
    if (d.lit) o[11] = 1;
    if (d.pick > 2) o[ID.eisen] = 1;
    if (d.made) o[7] = 4;
    return {
      ...d, inv: altesInv(d.inv), hot: null, wz: { pick: d.pick }, got: o,
      goal: [0, 1, 3, 4, 5, 6, 7, 9, 10, ERSTE][d.goal] || 0,
    };
  };
  /* Die eine Welt der alten Fassung zieht in die Liste um. Ihre Blöcke liegen danach mitten in einer endlosen
     Landschaft. */
  function umzug() {
    const d = load(ALT);
    if (!d || typeof d.m !== 'string' || d.m.length !== 76 * 58 || !Array.isArray(d.top) || d.top.length !== 76) return;
    frisch(d.mode === 'kreativ' ? 'kreativ' : 'überleben', SPRACHE.t('Meine Welt'));
    MCW.uebernimm(MCW.altText(d.m), d.top, 76);
    MCW.hausWeg();
    const p = Array.isArray(d.p) ? d.p : [38, 15];
    uebernehmen({ ...alterStand(d), p: [p[0] - 38, p[1] + MCW.ALTY, HERZEN] });
    for (const n of Object.keys(g.inv)) leiste(+n);
    g.day = zahl(d.day, 0, 1, 0.2);
    for (let i = 0; i < 60 && hits(g.p.x, g.p.y); i++) g.p.y--;
    if (store())
      try {
        localStorage.removeItem(ALT);
      } catch (e) {}
  }

  /* ---------- Spieler ---------- */
  const note = (m, ms = 2200) => {
    put('mcMsg', m);
    clearTimeout(note.t);
    note.t = setTimeout(() => put('mcMsg', ''), ms);
  };
  const have = z => (frei() ? 999 : z > 0 ? g.inv[z] || 0 : GR[z].ids.reduce((a, n) => a + (g.inv[n] || 0), 0));
  /* In die Leiste kommt von selbst, was man setzen, essen oder pflanzen kann */
  const leiste = n => {
    if (!wahl('leiste')) return;
    const q = B[n];
    if (g.hot.includes(n) || !(setzbar(n) || q.iss || q.pflanzt || q.duengt || q.nutzt || q.setzt)) return;
    const i = g.hot.indexOf(0);
    if (i >= 0) g.hot[i] = n;
  };
  const give = (n, k = 1) => {
    if (frei()) return;
    g.inv[n] = (g.inv[n] || 0) + k;
    leiste(n);
    g.dirty = true;
    bar();
  };
  function take(z, k) {
    if (frei()) return;
    const l = z > 0 ? [z] : GR[z].ids.filter(n => g.inv[n]).sort((a, b) => g.inv[b] - g.inv[a]);
    for (const n of l) {
      const m = Math.min(k, g.inv[n] || 0);
      g.inv[n] -= m;
      k -= m;
      if (!(g.inv[n] > 0)) {
        delete g.inv[n];
        g.hot = g.hot.map(q => (q === n ? 0 : q));
      }
      if (!k) break;
    }
    g.dirty = true;
    bar();
  }
  /* n halbe und ganze Herzen, Rüstung hält etwas ab. dx: Richtung des Stoßes, art: feuer, fall, luft oder nichts */
  function ouch(dx, n = 1, art = '') {
    const p = g.p, v = zv('ruest');
    if (p.inv > 0 || frei()) return false;
    const ab =
      art === 'luft'
        ? 1
        : (1 - 0.14 * g.wz.ruest) *
          (1 - 0.05 * (v.schutz || 0)) *
          (art === 'feuer' ? 1 - 0.15 * (v.feuerschutz || 0) : art === 'fall' ? 1 - 0.13 * (v.federfall || 0) : 1);
    p.hp -= Math.max(0.5, Math.round(n * ab * 2) / 2);
    p.inv = 0.9;
    if (dx) {
      p.vy = -6;
      p.vx = dx * 7;
      p.kb = 0.22;
    }
    laut(art === 'feuer' ? 'verbrannt' : art === 'fall' ? 'sturz' : art === 'luft' ? 'gluck' : 'au');
    if (p.hp <= 0) {
      tue('tot');
      const s = start();
      versetze(s.x, s.y);
      Object.assign(p, { hp: HERZEN, inv: 2, luft: LUFT });
      laut('tot');
      note(
        g.heim
          ? 'Du wachst in deinem Bett auf. Deine Sachen hast du noch.'
          : 'Zurück am Start. Deine Sachen hast du noch.',
        3200
      );
    }
    hearts();
    return true;
  }
  /* ---------- Erfahrung, Portale, Eimer und andere Dinge zum Benutzen ---------- */
  const laut = (n, x = g.p.x, y = g.p.y - 1, z) => MCK.ton(n, x, y, z);
  function xp(n) {
    if (!(n > 0) || frei()) return;
    g.xp += n;
    let auf = false;
    while (g.xp >= MCW.xpBis(g.lv) && g.lv < 999) {
      g.xp -= MCW.xpBis(g.lv);
      g.lv++;
      auf = true;
    }
    if (auf && g.lv % 5 === 0) laut('stufe');
    else laut('xp');
    g.dirty = true;
    leisteXp();
  }
  const leisteXp = () => {
    const e = $('mcXp');
    if (!e) return;
    e.hidden = frei();
    e.firstChild.style.width = (100 * g.xp) / MCW.xpBis(g.lv) + '%';
    e.lastChild.textContent = g.lv || '';
    e.setAttribute('aria-label', 'Erfahrungsstufe ' + g.lv);
  };
  /* Welches Werkzeug zu einem Block gehört, und seine Verzauberungen */
  const wzFuer = n => ({ a: 'axt', s: 'schaufel' })[B[n].w] || 'pick',
    zv = k => g.vz[k] || {};
  function versetze(x, y) {
    const p = g.p;
    Object.assign(p, { x, y, vx: 0, vy: 0, hebt: 0 });
    g.hoch = y;
    g.br = null;
    if (!g.on) g.crit = [];
    g.cx = undefined;
    g.relight = true;
    cam(1);
  }
  /* Im Portal: Online entscheidet der Server, wohin es geht */
  function durchPortal() {
    const p = g.p, z = MCW.reise(p.x, p.y);
    if (!z || (g.pt || 0) > t) return;
    g.pt = t + 1.5;
    const ende = p.x > ENDM;
    if (g.on) {
      Netz.sag(['w']);
      return;
    }
    reist(z === 'heim' ? start() : { x: z[0], y: z[1] }, ende);
  }
  function reist(z, ende) {
    versetze(z.x, z.y);
    laut('portal');
    if (!ende) {
      tue('ende');
      note(
        g.dr
          ? 'Das Ende. Der Drache ist schon besiegt.'
          : 'Das Ende. Zerstör die Kristalle auf den Türmen, dann ist der Drache verwundbar.',
        5200
      );
    } else if (z.x > ENDM) {
      tue('transit');
      note('Eine der äußeren Inseln. Hier stehen verlassene Städte.', 3600);
    } else note('Wieder zu Hause.');
    store();
  }
  /* Dinge in der Hand, die man benutzt statt setzt. Wahr, wenn n so etwas ist. */
  function benutze(n, q, c) {
    if (!q.nutzt && !q.springt) return false;
    const p = g.p, b = at(c.x, c.y), nahDran = inReach(c);
    if (g.pl) return true;
    g.pl = c.x + ',' + c.y;
    p.arm = 0.2;
    if (n === ID.eimer) {
      const f = nahDran && B[b] && B[b].fl && !B[b].pg ? b : 0;
      if (!f) {
        seltener('Mit dem Eimer schöpfst du aus einer Quelle: ruhiges Wasser oder ruhige Lava.');
        return true;
      }
      if (zu(c)) return true;
      take(n, 1);
      if (g.on) Netz.sag(['n', c.x, c.y, 4]);
      else {
        set(c.x, c.y, 0);
        fund(f === ID.lava ? ID.lavaeimer : ID.wassereimer, 1, c.x, c.y);
      }
      laut('schoepf', c.x, c.y);
      return true;
    }
    if (q.giesst) {
      if (!nahDran || (!passt(c.x, c.y) && !(b && B[b].soft && !B[b].fl)) || zu(c)) return true;
      if (q.giesst === ID.wasser && c.y > GLUT) {
        laut('zisch', c.x, c.y);
        platsch(c.x, c.y, '#d8d8d8');
        seltener('Hier unten verdampft Wasser sofort.');
        return true;
      }
      if (g.on && q.giesst === ID.lava) {
        seltener('Online bleibt Lava im Eimer, damit alle Bauten stehen bleiben.');
        return true;
      }
      set(c.x, c.y, q.giesst);
      if (g.on) Netz.sag(['s', c.x, c.y, q.giesst]);
      take(n, 1);
      give(ID.eimer);
      laut('giess', c.x, c.y);
      return true;
    }
    if (n === ID.auge) {
      if (b === ID.rahmen && nahDran) {
        auge(c);
        return true;
      }
      if (p.x > ENDM) {
        seltener('Hier unten zeigt das Auge nichts mehr an.');
        return true;
      }
      const f = MCW.naechsteFeste(p.x);
      if (!f) return true;
      const d = Math.round(f[0] + 58 - p.x), tief = Math.round(f[1] - p.y);
      g.fx.push(
        ...Array.from({ length: 14 }, (_, i) => ({
          x: p.x + Math.sign(d) * i * 0.35, y: p.y - 1.8 - i * 0.18, vx: Math.sign(d) * 3, vy: -3, l: 0.5 + i * 0.05,
          c: '#3fcf9a', s: 5,
        }))
      );
      laut('auge');
      if (Math.random() < 0.2) take(n, 1);
      note(
        Math.abs(d) < 14
          ? `Das Auge sinkt zu Boden. Die Festung liegt unter dir, noch ${Math.max(0, tief)} Blöcke tiefer.`
          : `Das Auge fliegt nach ${d < 0 ? 'links' : 'rechts'}, noch ${Math.abs(d)} Blöcke.`,
        4200
      );
      return true;
    }
    if (n === ID.endkristall) {
      if (g.on ? p.x > ENDM && Math.abs(p.x - ENDX) < 7 : MCW.beschwoere(p.x)) {
        if (g.on) Netz.sag(['n', c.x, c.y, 5]);
        take(n, 1);
        tue('wieder');
        laut('drache_ruf');
        note('Die Kristalle leuchten wieder. Der Drache kehrt zurück!', 4200);
      } else seltener('Damit rufst du den besiegten Drachen zurück: Stell dich dafür im Ende an das Ausgangsportal.');
      return true;
    }
    if (n === ID.windkugel) {
      take(n, 1);
      p.vy = -15;
      p.vx += (p.lx || p.f) * 3;
      p.kb = 0.2;
      p.gr = false;
      g.wk = 1;
      laut('wind');
      platsch(Math.floor(p.x), Math.floor(p.y), '#d8e8ff', 16);
      tue('wind');
      return true;
    }
    if (n === ID.erfahrung) {
      take(n, 1);
      xp(3 + Math.floor(Math.random() * 9));
      laut('glasbruch');
      platsch(Math.floor(p.x + p.f), Math.floor(p.y - 1), '#a8e83c', 14);
      return true;
    }
    if (q.springt) {
      for (let i = 0; i < 30; i++) {
        const x = p.x + rnd(-7, 7);
        let y = Math.round(p.y + rnd(-5, 5));
        for (let k = 0; k < 8 && !solid(Math.floor(x), y); k++) y++;
        if (!hits(x, y - 0.01) && solid(Math.floor(x), y)) {
          g.pl = 'mund';
          p.hp = Math.min(HERZEN, p.hp + q.iss);
          tue('i_' + n);
          take(n, 1);
          hearts();
          p.x = x;
          p.y = y - 0.01;
          p.vy = 0;
          g.hoch = p.y;
          laut('teleport');
          return true;
        }
      }
      return true;
    }
    return true;
  }
  function auge(c) {
    if (!have(ID.auge)) {
      seltener('In diesen Rahmen gehört ein Enderauge.');
      return;
    }
    if (g.on) {
      take(ID.auge, 1);
      Netz.sag(['n', c.x, c.y, 2]);
    } else if (MCW.setzeAuge(c.x, c.y)) take(ID.auge, 1);
  }
  /* Was die Regeln von allein melden: Töne, ausgelöstes TNT, weggespülte Sachen */
  MCW.um.sag = (was, ...a) => {
    if (!g || g.demo) return;
    const nah = (x, y) => Math.hypot(x - g.p.x, y - g.p.y) < 16;
    if (was === 'knall') knall(a[0], a[1], a[2], true);
    else if (was === 'zuende') {
      if (nah(a[0], a[1])) tue('kette');
      zuende(a[0], a[1], 1.8);
    } else if (was === 'beute') {
      if (nah(a[0], a[1])) a[2].forEach((q, i) => fund(q[0], q[1], a[0], a[1] - i * 0.4));
    } else if (was === 'ton') hoere(...a);
  };
  function hoere(n, x, y, z) {
    if (Math.hypot(x - g.p.x, y - g.p.y) < 18) {
      if (TATEN.has(n)) tue(n);
      if (n === 'portalauf') note('Das Endportal ist offen!', 3600);
    }
    laut(n, x, y, z);
  }

  const cell = () =>
    ptr ? { x: Math.floor((ptr.x - w / 2) / T + g.cx), y: Math.floor((ptr.y - h / 2) / T + g.cy) } : null;
  const inReach = c => Math.hypot(c.x + 0.5 - g.p.x, c.y + 0.5 - (g.p.y - 1)) < REACH,
    seltener = m => {
      if (!g.no || t - g.no > 1.6) {
        g.no = t;
        note(m);
      }
    };
  const zu = c => {
    if (!g.on || !MCW.tabu(c.x, c.y)) return false;
    seltener('Der Startplatz bleibt frei, damit alle gut ankommen.');
    return true;
  };
  function crumbs(x, y, b, n = 9) {
    for (let i = 0; i < n; i++)
      g.fx.push({
        x: x + Math.random(), y: y + Math.random(), vx: rnd(-3, 3), vy: rnd(-5, 0), l: rnd(0.3, 0.7), c: B[b].c,
        s: rnd(2, 5),
      });
  }
  const stufe = n => g.wz[wzFuer(n)];
  function mine(c, dt) {
    const n = at(c.x, c.y), K = B[n];
    if (!n || K.h > 1e8 || !inReach(c) || zu(c)) {
      g.br = null;
      return;
    }
    const st = stufe(n), z = zv(wzFuer(n));
    if (!frei() && (K.s || 0) > st) {
      seltener(`${K.n}: dafür brauchst du eine ${wzName('pick', K.s)[0]}`);
      g.br = null;
      return;
    }
    if (!g.br || g.br.x !== c.x || g.br.y !== c.y) g.br = { x: c.x, y: c.y, v: 0 };
    g.br.v += dt / (frei() ? 0.12 : MCW.dauer(n, st, z.effizienz));
    g.p.arm = 0.2;
    if ((g.snd = (g.snd || 0) - dt) <= 0) {
      g.snd = 0.22;
      MCK.block(n, 'grab', c.x, c.y);
      crumbs(c.x, c.y, n, 2);
    }
    if (g.br.v >= 1) {
      g.br = null;
      g.tc = null;
      MCK.block(n, 'brich', c.x, c.y);
      crumbs(c.x, c.y, n);
      if (n === ID.truhe) laut('truhe', c.x, c.y);
      if (n === ID.spawner) tue('kaefigweg');
      if (!z.behutsam) xp(MCW.xpBlock(n));
      if ([ID.weizenReif, ID.karotteR, ID.kartoffelR, ID.ruebeR].includes(n)) tue('ernte');
      // der Server prüft und schickt die Beute
      if (g.on) {
        set(c.x, c.y, B[n].nass ? ID.wasser : 0);
        Netz.sag(['a', c.x, c.y, st, z.effizienz || 0, z.glueck || 0, z.behutsam || 0]);
        return;
      }
      const l = MCW.abbau(c.x, c.y, z.glueck, z.behutsam);
      if (zs) MCW.zBlock(zs, n, l);
      l.forEach((q, i) => fund(q[0], q[1], c.x, c.y - i * 0.4));
    }
  }
  function fund(d, k, x, y) {
    if (!B[d]) return;
    if (frei()) {
      if (B[d].nutzt) leiste(d);
      return;
    }
    give(d, k);
    if (!(g.fs > t)) {
      g.fs = t + 0.08;
      laut('plopp', x, y);
    }
    g.got[d] = (g.got[d] || 0) + k;
    if (zs) zs.arten = Object.keys(g.got).length;
    g.tx.push({ x: x + 0.5, y, s: `+${k} ${B[d].n}`, l: 1.1 });
  }
  const jemand = c => steht(g.p, c.x, c.y) || (g.on && [...g.leute.values()].some(p => steht(p, c.x, c.y)));
  const ACKER = () => [
    1,
    2,
    ...[
      'gras', 'podsol', 'myzel', 'savannengras', 'dschungelgras', 'grob', 'wurzelerde', 'schlamm', 'weg', 'moos',
      'schneegras',
    ].map(k => ID[k]),
  ];
  /* Setzt, pflanzt, düngt oder isst, was gerade in der Hand ist */
  function place(c) {
    let n = g.hot[g.sel - 1];
    const q = n && B[n];
    if (!q || !have(n)) return;
    const hier = g.pl === c.x + ',' + c.y;
    if (hier || benutze(n, q, c)) return;
    if (q.duengt) {
      if (!inReach(c)) return;
      g.pl = c.x + ',' + c.y;
      const a = at(c.x, c.y);
      if (!(B[a] && B[a].reift) && !KEIM.includes(a)) {
        seltener('Knochenmehl lässt Setzlinge und Weizen wachsen.');
        return;
      }
      if (g.on) Netz.sag(['n', c.x, c.y, 1]);
      else MCW.reif(c.x, c.y);
      take(n, 1);
      platsch(c.x, c.y, '#b8f08a');
      laut('duenger', c.x, c.y);
      return;
    }
    const platz = inReach(c) && passt(c.x, c.y);
    if (q.pflanzt && platz && ACKER().includes(at(c.x, c.y + 1))) n = ID[q.pflanzt];
    else if (q.iss) {
      if (g.pl === 'mund') return;
      g.pl = 'mund';
      if (frei() || g.p.hp >= HERZEN) {
        seltener('Du bist schon ganz gesund.');
        return;
      }
      g.p.hp = Math.min(HERZEN, g.p.hp + q.iss);
      g.p.arm = 0.2;
      tue('i_' + n);
      take(n, 1);
      hearts();
      laut('essen');
      return;
    }
    if (q.pflanzt && n === g.hot[g.sel - 1]) {
      seltener('Das wächst nur auf Erde oder Gras.');
      return;
    }
    if (q.setzt) n = q.setzt;
    if (!MCW.legbar(n) || !inReach(c) || !passt(c.x, c.y, n) || zu(c) || (!B[n].soft && !B[n].halb && jemand(c)))
      return;
    if (q.pflanzt) tue('saat');
    if (n === ID.leitung) tue('leitung');
    n = MCW.gerichtet(n, g.p, c.x, c.y);
    g.pl = c.x + ',' + c.y;
    set(c.x, c.y, n);
    if (zs) zs.gebaut++;
    if (g.on) Netz.sag(['s', c.x, c.y, n]);
    take(g.hot[g.sel - 1], 1);
    g.p.arm = 0.2;
    MCK.block(n, 'setz', c.x, c.y);
  }
  /* Kurz antippen: Werkbank, Bett, Truhe, Altar, TNT, Türen, Schalter */
  function nutze(c) {
    const n = c && at(c.x, c.y);
    if (!n || !inReach(c)) return false;
    if (B[n].st) {
      craft(n === ID.zaubertisch || n === ID.schleifstein ? 'zauber' : frei() ? 'inv' : 'werk');
      laut(n === ID.zaubertisch ? 'blaettern' : 'klick');
      return true;
    }
    if (n === ID.rahmen) {
      auge(c);
      return true;
    }
    if (n === ID.truhe) {
      g.br = { x: c.x, y: c.y, v: 1 };
      mine(c, 0);
      return true;
    }
    if (n === ID.bett) {
      g.heim = [c.x + 0.5, c.y + 0.99];
      g.dirty = true;
      laut('bett', c.x, c.y);
      if (!g.on && sun() < 0.6) {
        g.day = 0.01;
        g.crit = [];
        tue('schlaf');
        note('Guten Morgen! Hier wachst du ab jetzt auch wieder auf.', 3200);
      } else note('Hier wachst du ab jetzt wieder auf.', 3200);
      return true;
    }
    if (n === ID.altar) {
      if (c.y < GLUT) note('Der Altar schweigt. Er gehört in die Unterwelt.', 3200);
      else if (frei()) note('Im Kreativmodus kommt kein Wächter.');
      else if (g.on) {
        Netz.sag(['n', c.x, c.y, 0]);
        g.bes.ruf = 1;
      } else if (MCW.rufe(c.x, c.y - 1)) {
        g.bes.ruf = 1;
        bruell();
      }
      return true;
    }
    if (n === ID.tnt) {
      if (g.on) note('Online zündet kein TNT, damit alle Bauten stehen bleiben.', 3200);
      else {
        tue('tnt');
        zuende(c.x, c.y, 1.8);
      }
      return true;
    }
    if (!B[n].rs) return false;
    if (g.on) {
      if (
        zu(c) ||
        (!['hebel', 'knopf', 'verst', 'noten', 'kolben', 'beob', 'spender', 'glocke', 'platten'].includes(B[n].rs) &&
          !(B[n].rs === 'tuer' && B[n].hand))
      )
        return false;
      Netz.sag(['n', c.x, c.y, 3]);
      return true;
    }
    return MCW.bediene(c.x, c.y);
  }
  const bruell = () => {
    note('Der Wächter ist erwacht!', 3600);
    laut('waechter_auf');
  };
  const zuende = (x, y, s) => {
    set(x, y, 0);
    g.tnt.push({ x, y, t: s });
    laut('zuender', x, y);
  };
  const platsch = (x, y, c, n = 10) => {
    for (let i = 0; i < n; i++)
      g.fx.push({
        x: x + Math.random(), y: y + Math.random(), vx: rnd(-2, 2), vy: rnd(-4, 0), l: rnd(0.3, 0.8), c, s: rnd(3, 6),
      });
  };
  function knall(x, y, r, kaputt) {
    const p = g.p, d = Math.hypot(p.x - x, p.y - 1 - y);
    laut('knall', x, y);
    for (let i = 0; i < 34; i++)
      g.fx.push({
        x: x + rnd(-r, r) * 0.5, y: y + rnd(-r, r) * 0.5, vx: rnd(-8, 8), vy: rnd(-9, 3), l: rnd(0.3, 0.9),
        c: pick(['#ffb84d', '#e0601a', '#5a5a5e', '#d8d8d8']), s: rnd(5, 12),
      });
    if (d < r + 2.4) ouch(Math.sign(p.x - x) || 1, (r + 2.8 - d) * 1.6);
    if (!kaputt) return;
    const X = Math.floor(x), Y = Math.floor(y);
    for (let a = -r - 1; a <= r + 1; a++)
      for (let b = -r - 1; b <= r + 1; b++) if (at(X + a, Y + b) === ID.tnt) zuende(X + a, Y + b, rnd(0.2, 0.6));
    MCW.sprenge(X, Y, r);
    for (const e of g.crit) if (!MOB[e.typ].boss && Math.hypot(e.x - x, e.y - y) < r + 1.5) e.weg = 1;
  }
  function strike(c) {
    const x = c.x + 0.5,
      y = c.y + 0.5,
      e = g.crit.find(e => {
        const M = MOB[e.typ];
        return (
          !M.gesch &&
          Math.abs(e.x - x) < M.w + 0.65 &&
          y < e.y + 0.6 &&
          y > e.y - M.h - 0.6 &&
          Math.hypot(e.x - g.p.x, e.y - M.h / 2 - g.p.y + 1) < 3.6 + M.w
        );
      });
    if (!e) return false;
    const z = zv('schwert');
    e.hit = 0.14;
    g.p.arm = 0.2;
    laut('hieb');
    MCK.tier(e.typ, 'au', e.x, e.y);
    if (g.on) {
      Netz.sag([
        'h', e.id, g.wz.schwert, z.schaerfe || 0, z.rueckstoss || 0, z.verbrennung || 0, z.pluendern || 0,
        z.schwung || 0,
      ]);
      return true;
    }
    for (const q of [e, ...MCW.mitGetroffen(e, z)])
      if (MCW.treffer(q, g.p, frei() ? 5 : q === e ? g.wz.schwert : Math.max(0, g.wz.schwert - 2), q === e ? z : {})) {
        platzt(q);
        if (!frei()) MCW.tierBeute(q.typ, z.pluendern).forEach(([n, k], i) => fund(n, k, q.x - 0.5, q.y - 1 - i * 0.4));
        besiegt(q.typ);
      }
    return true;
  }
  const besiegt = typ => {
    g.bes[typ] = (g.bes[typ] || 0) + 1;
    g.dirty = true;
    if (zs && !frei()) MCW.zTier(zs, typ);
    xp(MCW.xpTier(typ));
    if (MOB[typ].boss) {
      toast(typ === 'drache' ? 'Der Enderdrache ist besiegt!' : 'Der Wächter ist besiegt!');
      laut('sieg');
      if (typ === 'drache')
        note('Das Portal nach Hause ist offen. Am Rand der Insel führt ein zweites zu den äußeren Inseln.', 7000);
    }
  };
  const FELL = {
      schleim: '#9b5de5',
      magmawuerfel: '#ff8a1f',
      creeper: '#5fae4a',
      zombie: '#4f8a4a',
      schaf: '#f0f0ee',
      waechter: '#22c0c8',
      lohe: '#f8c03c',
      drache: '#d06aff',
      kristallE: '#e878d8',
      eisengolem: '#ccc8c0',
      schreiter: '#a8403c',
      hoglin: '#c47a5c',
    },
    platzt = e => {
      MCK.tier(e.typ, 'tot', e.x, e.y);
      for (let i = 0; i < 14; i++)
        g.fx.push({
          x: e.x, y: e.y - MOB[e.typ].h / 2, vx: rnd(-4, 4), vy: rnd(-6, 0), l: 0.7,
          c: pick([FELL[e.typ] || '#d8d0c4', '#f4f4f0', '#8a8078']), s: 5,
        });
    };

  /* Für Erfolge und Bestenliste: was seit der letzten Meldung passiert ist. Online zählt der Server selbst mit. */
  const zneu = () => ({ ...MCW.zneu(), zeit: 0, ziele: 0, fertig: 0, kreativ: frei() ? 1 : 0, online: g.on ? 1 : 0 });
  function melde() {
    const z = zs;
    if (
      !z ||
      !(z.abgebaut || z.gebaut || z.besiegt || z.tiere || z.ziele || z.fertig || z.tiefe || z.weg > 20 || z.werk)
    )
      return;
    zs = zneu();
    if (window.Konto) {
      Konto.lauf('mc', { ...z, zeit: Math.round(z.zeit), weg: Math.round(z.weg) });
      if (!zs.online) Konto.start('mc');
    }
  }

  /* ---------- Ein Schritt ---------- */
  const left = () => ST.keys.has('KeyA') || ST.keys.has('ArrowLeft') || keyb.l,
    right = () => ST.keys.has('KeyD') || ST.keys.has('ArrowRight') || keyb.r,
    up = () => ST.keys.has('KeyW') || ST.keys.has('ArrowUp') || ST.keys.has('Space') || keyb.u,
    renn = () => ST.keys.has('ShiftLeft') || ST.keys.has('ShiftRight'),
    down_ = () => ST.keys.has('KeyS') || ST.keys.has('ArrowDown') || keyb.d;
  /* Die Figur schaut dahin, wohin man zeigt, der Kopf hebt und senkt sich mit. Wer 3 Sekunden lang nur Tasten drückt,
     schaut wieder in Laufrichtung, sonst griffen Q, F und R daneben */
  const BLICKMAX = 0.87;
  function blick(dt, X) {
    const p = g.p;
    let k = 0;
    if (ptr && (act_ || t - g.zt < 3)) {
      const dx = (ptr.x - w / 2) / T + g.cx - p.x, dy = (ptr.y - h / 2) / T + g.cy - p.y + 1.5;
      // nah an der Mitte bleibt sie, wie sie steht, statt hin und her zu springen
      if (Math.abs(dx) > 0.3) p.f = dx > 0 ? 1 : -1;
      k = clamp(Math.atan2(-dy, Math.abs(dx)), -BLICKMAX, BLICKMAX);
    } else if (X) p.f = X;
    p.k = lerp(p.k || 0, k, Math.min(1, dt * 16));
  }
  function laufe(dt) {
    const p = g.p,
      X = (right() ? 1 : 0) - (left() ? 1 : 0),
      fly = frei(),
      px = Math.floor(p.x),
      mitte = at(px, Math.floor(p.y - 0.5)),
      nass = fluessig(px, Math.floor(p.y - 0.5)),
      tief = fluessig(px, Math.floor(p.y - 1.3)),
      leiter = mitte === ID.leiter || mitte === ID.kette,
      netz = mitte === ID.netz,
      kopf = fluessig(px, Math.floor(p.y - 1.6)) === ID.wasser,
      zug = nass && !fly ? MCW.zug(px, Math.floor(p.y - 0.5)) : 0,
      rs = zv('ruest');
    if (!!nass !== !!p.nass) {
      p.nass = !!nass;
      if (Math.abs(p.vy) > 2)
        laut(nass === ID.lava ? 'blubb' : 'platsch', p.x, p.y, clamp(Math.abs(p.vy) / 12, 0.3, 1));
      if (nass && nass !== ID.lava && p.vy > 5) platsch(px, Math.floor(p.y - 0.6), '#bfe0ff', 12);
    }
    MCK.unter(kopf);
    /* Unter Wasser reicht die Luft eine Viertelminute */
    if (kopf && !fly) {
      p.luft = (p.luft === undefined ? LUFT : p.luft) - dt / (1 + (rs.atmung || 0));
      if (p.luft <= 0) {
        p.luft = 0;
        ouch(0, 1, 'luft');
      }
    } else p.luft = Math.min(LUFT, (p.luft === undefined ? LUFT : p.luft) + dt * 5);
    luftleiste();
    // wer länger läuft, wird schneller
    p.kb = (p.kb || 0) - dt;
    p.inv -= dt;
    p.arm = Math.max(0, (p.arm || 0) - dt);
    // eine Stufe hinauf bremst nicht, erst wer länger vor einer Wand steht
    p.steht = p.wall && X ? (p.steht || 0) + dt : 0;
    p.lauf = X && X === p.lx && p.steht < 0.25 ? (p.lauf || 0) + dt : 0;
    p.lx = X;
    const v =
      (fly ? 9 : 4.7 + (renn() ? 1.6 : wahl('renn') ? clamp(p.lauf - 0.8, 0, 1.6) : 0) * 1.3) *
      (netz ? 0.25 : nass && !fly ? (nass === ID.lava ? 0.38 : Math.min(1, 0.62 + 0.13 * (rs.wasserlauf || 0))) : 1);
    if (p.kb <= 0) p.vx = lerp(p.vx, X * v + zug * (nass === ID.lava ? 0.7 : 1.7), Math.min(1, dt * (nass ? 7 : 14)));
    blick(dt, X);
    // rückwärts laufen auch die Beine rückwärts
    if (X && p.steht < 0.25) p.walk += dt * (8 + v * 0.7) * X * p.f;
    else p.walk = lerp(p.walk, Math.round(p.walk / Math.PI) * Math.PI, Math.min(1, dt * 12));
    if (fly) p.vy = lerp(p.vy, ((down_() ? 1 : 0) - (up() ? 1 : 0)) * 8, Math.min(1, dt * 12));
    else if (p.hebt > 0) {
      p.hebt -= dt;
      p.vy = lerp(p.vy, -2.2, Math.min(1, dt * 6));
      g.hoch = p.y;
    } else if (leiter || netz) p.vy = up() ? (netz ? -1.4 : -4.2) : down_() ? 4.2 : netz ? 0.8 : 0;
    else if (nass) {
      p.vy = lerp(
        p.vy,
        nass === ID.lava ? (up() ? -2 : 1) : up() ? -4 : down_() ? 4.5 : zug ? 2.2 : 1.5,
        Math.min(1, dt * 6)
      );
      if (up() && !tief) p.vy = -8.2;
    } else {
      p.vy = Math.min(20, p.vy + 27 * dt);
      p.co = p.gr ? 0.1 : (p.co || 0) - dt;
      if (up() && p.co > 0) {
        p.vy = -9.4;
        p.co = 0;
        laut('sprung');
      }
    }
    const x0 = p.x;
    body(p, dt, 0.3, 1.75, 0, down_());
    const weit = Math.abs(p.x - x0);
    if (zs && !fly && weit < 2) zs.weg += weit;
    if (fly && p.y > WY + 6) p.y = WY + 6;
    // höher geht es nicht: Der Server trennt ab -40, und beim Laden zählt so ein Platz nicht mehr
    if (p.y < HOCH) {
      p.y = HOCH;
      p.vy = Math.max(0, p.vy);
    }
    if ((p.gr || leiter) && (p.tr = (p.tr || 0) + (leiter ? Math.abs(p.vy) * dt : weit)) > 1.7) {
      p.tr = 0;
      MCK.block(leiter ? mitte : at(px, Math.floor(p.y + 0.1)) || at(px, Math.floor(p.y - 0.1)), 'tritt', p.x, p.y);
    } else if (nass && (p.tr = (p.tr || 0) + weit) > 2) {
      p.tr = 0;
      laut('schwimm');
    }
    /* Stufen von einem Block nimmt man von allein */
    if (p.wall && X && p.gr && !fly && wahl('sprung')) {
      const a = Math.floor(p.x + X * 0.8), y = Math.floor(p.y - 0.5);
      if (fest(a, y) && !fest(a, y - 1) && !fest(a, y - 2) && !fest(px, y - 2)) p.vy = -8.6;
    }
    /* Fallen tut ab sechs Blöcken weh */
    const u = at(Math.floor(p.x), Math.floor(p.y + 0.1));
    if (p.gr) {
      const f = p.y - g.hoch;
      if (B[u] && B[u].feder && f > 1 && !down_()) {
        p.vy = -Math.min(15, Math.sqrt(f * 48));
        laut('feder');
      } else if (f > 5.4 && !fly && u !== ID.heu && !g.wk) ouch(0, (f - 5) * 0.5, 'fall');
      else if (f > 1.5 && u) MCK.block(u, 'tritt', p.x, p.y);
      if (f >= 30 && p.hp > 0) tue('sturz');
      g.wk = 0;
    }
    if (p.y > WY + 14 && !fly) {
      p.inv = 0;
      ouch(0, 99, 'luft');
    }
    if (nass && p.y - g.hoch >= 30) tue('sturz');
    if (p.gr || nass || leiter || netz || fly || p.y < g.hoch) g.hoch = p.y;
    durchPortal();
    if (!fly) {
      if (nass === ID.lava || tief === ID.lava) ouch(0, 2, 'feuer');
      else if ((B[mitte] && B[mitte].heiss) || (u === ID.magma && p.gr)) ouch(0, 0.5, 'feuer');
      for (const s of [-1, 1])
        for (const y of [0.4, 1.4])
          if (at(Math.floor(p.x + s * 0.36), Math.floor(p.y - y)) === ID.kaktus) ouch(-s, 0.5);
      if ((p.reg += dt) > 8) {
        p.reg = 0;
        if (p.hp < HERZEN) {
          p.hp = Math.min(HERZEN, p.hp + 1);
          hearts();
        }
      }
    }
    return X;
  }
  function update(dt) {
    t += dt;
    g.time += dt;
    g.day = (g.day + dt / TAG) % 1;
    const p = g.p, mitte = cxVon(p.x);
    if (g.on) {
      fremde(dt);
      if ((g.weg = (g.weg || 0) - dt) <= 0) {
        g.weg = 2;
        vergiss(mitte);
      }
      if (!MCW.stueck(mitte)) {
        cam(1);
        return;
      }
    } else {
      MCW.raeume(24);
      MCW.wachse(dt, [p]);
      MCW.gang(dt, [p]);
    }
    laufe(dt);
    if (ST.keys.has('KeyF')) {
      const fx = Math.floor(p.x + p.f * 0.8),
        c = down_()
          ? { x: Math.floor(p.x), y: Math.floor(p.y + 0.1) }
          : solid(fx, Math.floor(p.y - 1.4))
            ? { x: fx, y: Math.floor(p.y - 1.4) }
            : { x: fx, y: Math.floor(p.y - 0.4) };
      if ((g.kf = (g.kf || 0) - dt) <= 0 && strike(c)) g.kf = 0.35;
      else mine(c, dt);
    } else if (ptr && act_) {
      const c = cell();
      if ((act_ === 'hit' || act_ === 'mine') && (g.kf = (g.kf || 0) - dt) <= 0 && strike(c)) g.kf = 0.35;
      else if (act_ === 'hit') {
        if (g.kf <= 0) act_ = 'mine';
      } else if (act_ === 'mine') mine(c, dt);
      else place(c);
    } else g.br = null;
    if (!g.on) MCW.critters(dt, [p]);
    for (const e of g.crit) {
      const M = MOB[e.typ];
      e.walk = (e.walk || 0) + Math.min(9, Math.abs(e.vx || 0)) * dt * 2.8;
      if (
        M.dmg &&
        (M.feind === 1 || M.gesch || e.b || e.zorn > 0) &&
        !e.weg &&
        !(e.typ === 'pfeil' && e.von && e.alter < 0.1) &&
        Math.abs(e.x - p.x) < M.w + 0.3 &&
        e.y > p.y - 1.75 &&
        e.y - M.h < p.y
      ) {
        if (ouch(Math.sign(p.x - e.x) || 1, M.dmg, e.typ === 'feuerball' || e.typ === 'drachenfeuer' ? 'feuer' : '')) {
          if (e.typ === 'schwebe') {
            p.hebt = 3;
            tue('schwebe');
          }
          if (e.typ === 'wind') p.vy = -12;
          const d = zv('ruest').dornen;
          if (d && !M.gesch && Math.random() < d * 0.2 && !g.on) {
            laut('dornen');
            if (MCW.treffer(e, p, 0, {})) {
              platzt(e);
              besiegt(e.typ);
            }
          }
        }
        if (M.gesch) e.weg = 1;
      }
      /* Jedes Tier meldet sich ab und zu mit seiner eigenen Stimme, Geschosse beim Abschuss */
      if (M.gesch) {
        if (!e.laut) {
          e.laut = 1;
          MCK.tier(e.typ, 'ruf', e.x, e.y);
        }
      } else if (!M.ding && (e.ru = (e.ru === undefined ? (MCK.kennt(e.typ), rnd(0.5, 9)) : e.ru) - dt) <= 0) {
        e.ru = e.typ === 'drache' ? rnd(4, 9) : e.b ? rnd(3, 8) : rnd(7, 20);
        MCK.tier(e.typ, 'ruf', e.x, e.y);
      }
    }
    for (const b of g.tnt) if ((b.t -= dt) <= 0) knall(b.x + 0.5, b.y + 0.5, 3, true);
    g.tnt = g.tnt.filter(b => b.t > 0);
    if (!wahl('teile')) g.fx = [];
    for (const f of g.fx) {
      f.l -= dt;
      f.vy += 18 * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
    }
    g.fx = g.fx.filter(f => f.l > 0);
    for (const x of g.tx) {
      x.l -= dt;
      x.y -= dt;
    }
    g.tx = g.tx.filter(x => x.l > 0);
    MCK.takt(dt, g.lage);
    cam(wahl('kamera') ? Math.min(1, dt * 8) : 1);
    if ((g.lt = (g.lt || 0) - dt) <= 0) {
      g.lt = 0.4;
      umschau();
    }
    if (zs) {
      zs.zeit += dt;
      if (zs.zeit >= 180) melde();
    }
    if ((g.sv = (g.sv || 0) + dt) > 8) {
      g.sv = 0;
      g.dirty && store();
    }
  }
  /* Zweimal in der Sekunde reicht: Ziele, Tiefe, Landschaft, Koordinaten */
  function umschau() {
    const p = g.p, x = Math.floor(p.x), b = biom(x, p.y), tief = Math.max(0, Math.round(p.y - oben(x)));
    put('mcDep', tief);
    put('mcBio', BIOM[b].n);
    // wie im Original: Y wächst nach oben, der Meeresspiegel liegt bei 62, das Ende hat eigene Koordinaten
    const ende = p.x > ENDM;
    put('mcX', ende ? x - ENDX : x);
    put('mcY', SEE + 62 - Math.floor(p.y - 0.5));
    if (zs) {
      zs.tiefe = Math.max(zs.tiefe, tief);
      MCW.merkt(zs, 'bio', b);
    }
    if (!MCW.kennt(g, 'bio', b)) {
      const neu = g.bio || g.bio2;
      MCW.merkt(g, 'bio', b);
      g.dirty = true;
      if (neu) toast('Entdeckt: ' + BIOM[b].n);
    }
    const ort = MCW.ortBei(x, Math.floor(p.y - 0.5));
    if (ort && !tat('o_' + ort) && TATEN.has('o_' + ort)) tue('o_' + ort);
    if (!ende && p.y > GLUT + 3 && !tat('unten')) tue('unten');
    for (const e of g.crit)
      if (!MOB[e.typ].feind && !tat('s_' + e.typ) && TATEN.has('s_' + e.typ) && dist(e, p) < 5) tue('s_' + e.typ);
    /* Was in der Nähe gluckert und knistert */
    let bach = 0,
      lava = 0,
      feuer = 0;
    for (let i = -9; i <= 9; i++)
      for (let j = -6; j <= 5; j++) {
        const n = at(x + i, Math.floor(p.y) + j), q = B[n];
        if (!q) continue;
        const v = 1 - Math.hypot(i, j) / 12;
        if (q.fq === ID.lava || n === ID.lava) lava = Math.max(lava, v);
        else if (q.fl && q.pg) bach = Math.max(bach, v);
        else if (n === ID.feuer || n === ID.seelenfeuer) feuer = Math.max(feuer, v);
      }
    if (feuer > 0.2 && Math.random() < 0.6) laut('flamme');
    g.lage = {
      b,
      ort,
      ende,
      bach,
      lava,
      meer: ende ? 0 : MCK.brandung(x, p.y),
      glut: !ende && p.y > GLUT,
      tief,
      nacht: sun() < 0.35,
      kampf: g.crit.some(e => MOB[e.typ].boss),
      kreativ: frei(),
    };
    fortschritt();
    if (frei()) {
      put('mcGoal', 'Kreativmodus: Du hast alle Blöcke und kannst fliegen.');
      return;
    }
    if (g.goal < GOAL.length && GOAL[g.goal][1]()) {
      g.goal++;
      g.dirty = true;
      if (zs) zs.ziele++;
      laut('ziel');
      toast(g.goal < GOAL.length ? 'Ziel erreicht' : 'Alle Ziele geschafft!');
      if (g.goal === ERSTE && !g.on) {
        const r = (S.rec.mc = S.rec.mc && S.rec.mc.time ? S.rec.mc : { time: 1e9 });
        r.time = Math.min(r.time, Math.round(g.time));
        save();
        store();
        if (zs) {
          zs.fertig = Math.round(g.time);
          melde();
        }
        win();
        return;
      }
    }
    put('mcGoal', g.goal < GOAL.length ? GOAL[g.goal][0] : 'Geschafft! Bau, was du willst.');
  }
  const cam = k => {
    const p = g.p;
    if (k < 1 && !p.gr && !frei() && Math.abs(p.y - 1.2 - g.cy) < 2.5) k *= 0.4; // kleine Sprünge wackeln nicht mit
    const Y = Math.min(WY - h / 2 / T, g.p.y - 1.2 - (h < 480 ? 0.6 : 0));
    g.cx = g.cx === undefined ? g.p.x : lerp(g.cx, g.p.x, k);
    g.cy = g.cy === undefined ? Y : lerp(g.cy, Y, k);
  };
  function win() {
    const r = S.rec.mc,
      m = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
    over(
      `<div class="box"><h2>Drei Kristalle gefunden!</h2><p>Das war der erste Teil. Weiter unten gibt es Diamanten, die Unterwelt und den Wächter. Deine Welt ist gespeichert.</p><dl class="res"><div><dt>Deine Zeit</dt><dd>${m(g.time)}</dd></div><div><dt>Bestzeit</dt><dd>${m(r.time)}</dd></div></dl><div class="stack"><button class="btn" data-act="resume">Weiterbauen</button><button class="btn alt" data-act="menu">Hauptmenü</button></div></div>`
    );
  }
  /* Meldungen zeigen sich nacheinander */
  const toast = m => {
      toast.l.push(m);
      if (toast.l.length === 1) zeig();
    },
    zeig = () => {
      const e = $('mcToast');
      if (!e || !toast.l.length) {
        toast.l = [];
        return;
      }
      e.textContent = toast.l[0];
      e.className = 'toast in';
      setTimeout(
        () => {
          e.className = 'toast';
          setTimeout(() => {
            toast.l.shift();
            zeig();
          }, 260);
        },
        toast.l.length > 2 ? 1300 : 2600
      );
    };
  toast.l = [];
  const LUFTBILD =
      '<svg viewBox="0 0 8 8" aria-hidden="true"><path d="M2 0h4v1h1v1h1v4H7v1H6v1H2V7H1V6H0V2h1V1h1z"/><path class="hi" d="M2 1h2v1H3v1H2z"/></svg>',
    luftleiste = () => {
      const e = $('mcLuft'), n = g.p.luft >= LUFT ? 0 : Math.ceil((g.p.luft / LUFT) * 10);
      if (!e || (e.n === n && e.v === g.p.luft >= LUFT)) return;
      e.n = n;
      e.v = g.p.luft >= LUFT;
      e.hidden = e.v;
      e.innerHTML = LUFTBILD.repeat(n);
      e.setAttribute('aria-label', `Luft: ${n} von 10`);
    };
  const HERZ = 'M1 0h3v1h1V0h3v1h1v3H8v1H7v1H6v1H5v1H4V7H3V6H2V5H1V4H0V1h1z',
    hearts = () => {
      const e = $('mcHp');
      if (!e) return;
      const v = Math.max(0, g.p.hp);
      e.setAttribute('aria-label', frei() ? '' : `${de(v)} von ${HERZEN} Herzen`);
      e.innerHTML = frei()
        ? ''
        : Array.from(
            { length: HERZEN },
            (_, i) =>
              `<svg viewBox="0 0 9 8" aria-hidden="true"><path class="off" d="${HERZ}"/>${v > i ? `<path d="${v >= i + 1 ? HERZ : 'M1 0h3v8H4V7H3V6H2V5H1V4H0V1h1z'}"/><path d="M1 1h2v1H2v1H1z" class="hi"/>` : ''}</svg>`
          ).join('');
    },
    de = v => String(v).replace('.', ',');
  const HANDBILD = '<svg viewBox="0 0 16 16"><path d="M5 2h2v5h1V1h2v6h1V2h2v7l-1 5H6L3 9V7h2z" fill="#e0a077"/></svg>',
    wzBild = (k, s) => (s ? `<img src="${MCB.wzUrl(k, s)}" alt="">` : HANDBILD),
    menge = n => {
      const k = have(n);
      return frei() ? '' : k > 999 ? '999+' : k;
    };
  function bar() {
    const e = $('mcBar');
    if (!e || !g) return;
    const s = g.wz.pick, nm = s ? wzName('pick', s)[0] : 'Hand';
    let o = `<button data-hud="slot" data-i="0" class="${g.sel === 0 ? 'on' : ''}" aria-label="${nm}">${wzBild('pick', s)}</button>`;
    g.hot.forEach((n, i) => {
      o += `<button data-hud="slot" data-i="${i + 1}" class="${g.sel === i + 1 ? 'on' : ''}" aria-label="${n ? B[n].n : 'Leer'}">${n ? `<img src="${MCB.url(n)}" alt=""><b>${menge(n)}</b>` : ''}</button>`;
    });
    e.innerHTML = o;
    const n = g.hot[g.sel - 1];
    put('mcSel', g.sel === 0 ? nm : n ? B[n].n : '');
  }

  /* ---------- Inventar und Handwerk ---------- */
  const KAT = [
      ['', 'Alles'], ['werkzeug', 'Werkzeug'], ['nutz', 'Nützliches'], ['licht', 'Licht'], ['stein', 'Stein'],
      ['holz', 'Holz'], ['farbe', 'Farben'], ['natur', 'Natur'], ['pflanze', 'Pflanzen'], ['schatz', 'Schätze'],
      ['zeug', 'Material'], ['redstone', 'Redstone'],
    ],
    ui = { tab: 'werk', kat: '', such: '', slot: 0, wz: 'pick', reiter: 0 },
    ZEILEN = 70;
  /* Welche Werkstätten in Reichweite stehen */
  function stationen() {
    const s = new Set([0]), X = Math.floor(g.p.x), Y = Math.floor(g.p.y);
    for (let y = Y - 4; y <= Y + 3; y++)
      for (let x = X - 5; x <= X + 5; x++) {
        const n = at(x, y);
        if (n && B[n].st) s.add(B[n].st === 1 ? n : B[n].st);
      }
    return s;
  }
  const oft = r =>
      r.w
        ? r.z.every(([z, n]) => have(z) >= n)
          ? 1
          : 0
        : Math.min(64, ...r.z.map(([z, n]) => Math.floor(have(z) / n))),
    rName = r => (r.w ? [r.name, r.en] : [B[r.e].n, B[r.e].e]),
    passtSuche = (a, b) => {
      const s = ui.such.toLowerCase();
      return !s || a.toLowerCase().includes(s) || b.toLowerCase().includes(s);
    };
  /* ---------- Zaubertisch und Schleifstein ---------- */
  const tisch = () => {
      const X = Math.floor(g.p.x), Y = Math.floor(g.p.y);
      for (let y = Y - 4; y <= Y + 3; y++)
        for (let x = X - 5; x <= X + 5; x++) if (at(x, y) === ID.zaubertisch) return [x, y];
      return null;
    },
    vName = ([k, s]) => `<span>${MCW.VZ[k].n}</span>${MCW.VZ[k].max > 1 ? ' ' + MCW.ROEM[s] : ''}`;
  function zauberei() {
    const o = tisch(),
      stein = stationen().has(ID.schleifstein),
      da = WZ.map(q => q[0]).filter(k => g.wz[k]);
    if (!da.includes(ui.wz)) ui.wz = da[0];
    const k = ui.wz;
    if (!k) return '<p>Du hast noch kein Werkzeug, das sich verzaubern lässt.</p>';
    const hatVz = Object.entries(zv(k)), b = o ? MCW.regaleUm(...o) : 0, l = o ? MCW.angebote(g.saat, k, b, zv(k)) : [];
    return `<div class="seg zw" role="group" aria-label="Werkzeug">${da.map(q => `<button data-act="vw" data-i="${q}" aria-pressed="${q === k}" aria-label="${wzName(q, g.wz[q])[0]}">${wzBild(q, g.wz[q])}</button>`).join('')}</div><p class="zt"><b>${wzName(k, g.wz[k])[0]}</b><small>${hatVz.length ? hatVz.map(vName).join(', ') : '<span>noch nicht verzaubert</span>'}</small></p>${
      o
        ? `<p class="ch"><span>Stufe ${frei() ? '∞' : g.lv}</span> · <span>Lapislazuli: ${have(ID.lapis)}</span> · <span>Bücherregale: ${b} von 15</span></p>` +
          l
            .map((q, i) => {
              const frei_ = frei(), ok = q.l.length && (frei_ || (g.lv >= q.braucht && have(ID.lapis) > i));
              return `<button class="rc zb" data-act="vz" data-i="${i}" ${ok ? '' : 'disabled'}><span class="slot">${i + 1}</span><span class="rn"><span>${q.l.length ? q.l.map(vName).join(', ') : '<span>Hier geht nichts mehr</span>'}</span>${q.l.length ? `<small><i class="${frei_ || g.lv >= q.braucht ? 'ok' : ''}"><span>braucht Stufe ${q.braucht}</span></i><i class="${have(ID.lapis) > i ? 'ok' : ''}"><img src="${MCB.url(ID.lapis)}" alt=""><span>kostet ${i ? i + 1 + ' Stufen' : '1 Stufe'} und ${i + 1} Lapislazuli</span></i></small>` : ''}</span></button>`;
            })
            .join('') +
          '<p>Mehr Bücherregale rund um den Tisch bringen stärkere Verzauberungen. Erfahrung bekommst du durch Erze und Monster.</p>'
        : '<p>Zum Verzaubern musst du neben einem Zaubertisch stehen. Du baust ihn aus einem Buch, zwei Diamanten und vier Obsidian.</p>'
    }${
      hatVz.length
        ? `<div class="stack"><button class="btn alt" data-act="vweg" ${stein ? '' : 'disabled'}>Verzauberungen abschleifen</button></div>${stein ? '' : '<p>Zum Abschleifen brauchst du einen Schleifstein neben dir.</p>'}`
        : ''
    }`;
  }
  function verzaubere(i) {
    const o = tisch(), k = ui.wz;
    if (!o || !g.wz[k]) return;
    const b = MCW.regaleUm(...o), q = MCW.angebote(g.saat, k, b, zv(k))[i];
    if (!q || !q.l.length || (!frei() && (g.lv < q.braucht || have(ID.lapis) <= i))) return;
    if (!frei()) {
      take(ID.lapis, i + 1);
      g.lv -= i + 1;
      g.xp = Math.min(g.xp, MCW.xpBis(g.lv) - 1);
    }
    for (const [id, s] of q.l) g.vz[k][id] = Math.max(g.vz[k][id] || 0, s);
    g.saat = Math.floor(Math.random() * 2 ** 31);
    tue('zauber');
    if (i === 2 && b === 15) tue('zauber30');
    g.dirty = true;
    laut('zauber');
    platsch(...o, '#d06aff', 18);
    leisteXp();
    fortschritt();
  }
  function schleife() {
    const k = ui.wz;
    if (!stationen().has(ID.schleifstein)) return;
    const n = Object.values(zv(k)).reduce((a, s) => a + s * 6, 0);
    if (!n) return;
    g.vz[k] = {};
    xp(n);
    laut('schleif');
    g.dirty = true;
  }
  function fortListe() {
    const l = FORT.filter(f => f[1] === ui.reiter);
    return `<p class="ch"><span>In dieser Welt geschafft: ${fertige()} von ${FORT.length}</span></p><div class="seg advr" role="group" aria-label="Bereich">${REITER.map((n, i) => `<button data-act="fr" data-i="${i}" aria-pressed="${i === ui.reiter}"><span>${n}</span> <small>${FORT.filter(f => f[1] === i && g.adv[f[0]]).length}/${FORT.filter(f => f[1] === i).length}</small></button>`).join('')}</div><ul class="adv">${l.map(([k, , b, n, was]) => `<li class="${g.adv[k] ? 'ok' : ''}"><img src="${Array.isArray(b) ? MCB.wzUrl(...b) : MCB.url(ID[b] || b)}" alt=""><div><b>${n}</b><small>${was}</small></div><span class="advh">${g.adv[k] ? 'Geschafft' : 'Offen'}</span></li>`).join('')}</ul>`;
  }
  function rezepte() {
    const da = stationen(),
      l = REZ.map((r, i) => ({ r, i })).filter(
        ({ r }) => (!ui.kat || r.k === ui.kat) && !(r.w && r.s <= g.wz[r.w]) && passtSuche(...rName(r))
      );
    for (const q of l) {
      q.n = oft(q.r);
      q.ok = q.n > 0 && da.has(q.r.o);
      q.v = q.ok ? 3 : q.n ? 2 : q.r.z.filter(([z, n]) => have(z) >= n).length / q.r.z.length;
    }
    l.sort((a, b) => b.v - a.v);
    return (
      (l
        .slice(0, ZEILEN)
        .map(
          ({ r, i, n, ok }) =>
            `<div class="rcz"><button class="rc" data-act="mach" data-i="${i}" ${ok ? '' : 'disabled'}><span class="slot"><img src="${r.w ? MCB.wzUrl(r.w, r.s) : MCB.url(r.e)}" alt=""></span><span class="rn"><span>${rName(r)[0]}</span>${r.n > 1 ? ` ×${r.n}` : ''}<small>${r.o ? `<i class="${da.has(r.o) ? 'ok' : ''}"><img src="${MCB.url(r.o)}" alt=""><span>${B[r.o].n}</span></i>` : ''}${r.z.map(([z, k]) => `<i class="${have(z) >= k ? 'ok' : ''}"><img src="${MCB.url(z > 0 ? z : GR[z].ids.find(q => g.inv[q]) || GR[z].ids[0])}" alt=""><span>${z > 0 ? B[z].n : GR[z].n}</span> ${Math.min(have(z), k)}/${k}</i>`).join('')}</small></span></button>${ok && n > 1 ? `<button class="rcm" data-act="mach" data-i="${i}" data-m="1" aria-label="So oft es geht">×${n}</button>` : ''}</div>`
        )
        .join('') || '<p>Dazu gibt es kein Rezept.</p>') +
      (l.length > ZEILEN ? `<p>${l.length - ZEILEN} weitere: such danach oder wähl eine Kategorie.</p>` : '')
    );
  }
  function sachen() {
    const l = (
      frei()
        ? B.map((_, n) => n).filter(
            n => (setzbar(n) && !B[n].fl) || (B[n] && (B[n].nutzt || B[n].setzt || B[n].pflanzt))
          )
        : Object.keys(g.inv)
            .map(Number)
            .sort((a, b) => a - b)
    ).filter(n => (!ui.kat || B[n].k === ui.kat) && passtSuche(B[n].n, B[n].e));
    return (
      l
        .map(
          n =>
            `<button class="it" data-act="hi" data-n="${n}" title="${B[n].n}" aria-label="${B[n].n}${frei() ? '' : ', ' + g.inv[n]}"><img src="${MCB.url(n)}" alt=""><b>${menge(n)}</b></button>`
        )
        .join('') ||
      `<p>${Object.keys(g.inv).length || frei() ? 'Nichts gefunden.' : 'Noch leer. Bau Blöcke ab, dann liegen sie hier.'}</p>`
    );
  }
  const INHALT = { werk: ['rcs', rezepte], inv: ['its', sachen], zauber: ['zau', zauberei], fort: ['fort', fortListe] },
    fuelle = () => {
      const e = $('mcListe');
      if (!e) return;
      const [k, f] = INHALT[ui.tab];
      e.className = k;
      e.innerHTML = f();
    };
  function craft(tab) {
    if (!g) return;
    if (tab) ui.tab = tab;
    if (frei() && ui.tab === 'werk') ui.tab = 'inv';
    setMode('pick');
    act_ = null;
    ptr = null;
    const werk = ui.tab === 'werk', inv = ui.tab === 'inv', da = [...stationen()].filter(Boolean);
    menu(
      `<div class="box wide craft"><div class="ck"><div class="seg" role="group" aria-label="Ansicht">${[
        ['werk', 'Handwerk'], ['inv', frei() ? 'Alle Blöcke' : 'Inventar'], ['zauber', 'Zaubern'],
        ['fort', 'Fortschritte'],
      ]
        .filter(q => !frei() || q[0] !== 'werk')
        .map(([k, n]) => `<button data-act="tab" data-i="${k}" aria-pressed="${k === ui.tab}">${n}</button>`)
        .join(
          ''
        )}</div><button class="btn" data-act="close">Zurück ins Spiel</button></div>${werk || inv ? `<div class="cf"><input id="mcSuch" type="search" maxlength="30" autocomplete="off" aria-label="Suchen" placeholder="Suchen" value="${esc(ui.such)}"><select id="mcKat" aria-label="Kategorie">${KAT.map(([k, n]) => `<option value="${k}" ${k === ui.kat ? 'selected' : ''}>${n}</option>`).join('')}</select></div>` : ''}${
        werk
          ? `<p class="ch">In der Nähe: ${da.length ? da.map(n => `<span>${B[n].n}</span>`).join(', ') : '<span>keine Werkstatt</span>'}. <span>Für manches brauchst du Werkbank, Ofen oder Amboss neben dir.</span></p>`
          : inv
            ? `<p class="ch">Wähl unten einen Platz in deiner Leiste, dann tippe an, was hineinsoll.</p>`
            : ''
      }<div id="mcListe"></div>${!inv ? '' : `<div class="hot" role="group" aria-label="Leiste">${g.hot.map((n, i) => `<button class="it" data-act="hs" data-i="${i}" aria-pressed="${i === ui.slot}" aria-label="Platz ${i + 1}: ${n ? B[n].n : 'Leer'}">${n ? `<img src="${MCB.url(n)}" alt=""><b>${menge(n)}</b>` : ''}</button>`).join('')}</div><div class="wzs">${WZ.map(([k]) => `<span>${wzBild(k, g.wz[k])}<small>${g.wz[k] ? wzName(k, g.wz[k])[0] : { pick: 'Keine Spitzhacke', axt: 'Keine Axt', schaufel: 'Keine Schaufel', schwert: 'Kein Schwert', ruest: 'Keine Rüstung' }[k]}</small></span>`).join('')}</div>`}</div>`
    );
    fuelle();
    $('menu').querySelector('.ck [aria-pressed=true],.ck .btn').focus({ preventScroll: true });
    const s = $('mcSuch');
    if (!s) return;
    const beiEscape = e => {
      if (e.key === 'Escape') {
        e.preventDefault();
        zurueck();
      }
    };
    s.oninput = () => {
      ui.such = s.value.trim();
      fuelle();
    };
    s.onkeydown = beiEscape;
    const k = $('mcKat');
    k.onchange = () => {
      ui.kat = k.value;
      fuelle();
    };
    k.onkeydown = beiEscape;
  }
  const zurueck = () => {
    setMode('play');
    $('cv').focus({ preventScroll: true });
  };
  /* Nach einer Änderung neu malen und den Knopf behalten, auf dem man gerade war */
  const wieder = el => {
    const l = $('mcListe'),
      y = l ? l.scrollTop : 0,
      q = [...el.attributes]
        .filter(a => a.name.startsWith('data-'))
        .map(a => `[${a.name}="${a.value}"]`)
        .join('');
    craft();
    const n = $('mcListe');
    if (n) n.scrollTop = y;
    const f = $('menu').querySelector(q + ':not(:disabled)');
    if (f) f.focus({ preventScroll: true });
  };
  function mach(i, alle) {
    const r = REZ[i];
    if (!r || (r.w && r.s <= g.wz[r.w]) || !stationen().has(r.o)) return;
    let k = oft(r);
    if (!k || frei()) return;
    if (!alle) k = 1;
    r.z.forEach(([z, n]) => take(z, n * k));
    g.made += k;
    if (zs) zs.werk += k;
    if (r.w) {
      g.wz[r.w] = r.s;
      if (!g.hot.some(Boolean) || r.w === 'pick') g.sel = 0;
    } else {
      give(r.e, r.n * k);
      g.got[r.e] = (g.got[r.e] || 0) + r.n * k;
      if (zs) zs.arten = Object.keys(g.got).length;
    }
    g.dirty = true;
    xp(
      ['steak', 'bratfisch', 'eisen', 'kupfer', 'gold', 'netherit', 'glas', 'ofenkartoffel'].some(q => r.e === ID[q])
        ? k
        : 0
    );
    laut(r.w || r.o === ID.amboss ? 'amboss' : r.o === ID.ofen ? 'ofen' : 'werken');
    bar();
  }

  /* ---------- Welten verwalten ---------- */
  const datum = ms => new Date(ms).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric', year: 'numeric' }),
    fehler = m => (m ? `<p class="nzm" role="alert">${m}</p>` : '');
  function neuMenue(m) {
    const n = welten().length;
    menu(
      `<div class="box small nz"><h2>Neue Welt</h2>${fehler(m)}<label for="wN">Name</label><input id="wN" maxlength="24" autocomplete="off" spellcheck="false" value="${SPRACHE.t('Welt ' + (n + 1))}" translate="no"><label for="wS">Saat (darf leer bleiben)</label><input id="wS" maxlength="30" autocomplete="off" spellcheck="false" placeholder="zufällig"><p class="nzh">Aus derselben Saat entsteht immer dieselbe Landschaft.</p><div class="stack"><button class="btn" data-act="anlegen" data-m="überleben">Überleben</button><button class="btn" data-act="anlegen" data-m="kreativ">Kreativ</button><button class="btn alt" data-act="menu">Zurück</button></div></div>`
    );
    if (!ST.touch) $('wN').select();
  }
  function weltenMenue(m) {
    const l = welten();
    menu(
      `<div class="box nz wl"><h2>Meine Welten</h2>${fehler(m)}${l.length ? `<ul>${l.map(q => `<li><div><b translate="no">${esc(txt(q.n) || 'Welt')}</b><small><span>${q.m === 'k' ? 'Kreativ' : 'Überleben'}</span> · ${Math.round((q.z || 0) / 60)} Min. · ${datum(q.t)}${q.f ? ` · <span>Fortschritte: ${+q.f} von ${FORT.length}</span>` : ''}</small></div><button class="btn" data-act="go" data-id="${q.id}">Spielen</button><div class="wk"><button class="btn alt" data-act="nenne" data-id="${q.id}">Umbenennen</button><button class="btn alt" data-act="datei" data-id="${q.id}">Als Datei sichern</button><button class="btn alt" data-act="weg" data-id="${q.id}">Löschen</button></div></li>`).join('')}</ul>` : '<p>Hier ist noch keine Welt.</p>'}<p class="nzh">Welten liegen nur in diesem Browser. Als Datei kannst du sie aufheben oder auf ein anderes Gerät mitnehmen.</p><div class="stack"><label class="btn file">Welt aus Datei laden<input type="file" id="wD" accept=".json,application/json"></label><button class="btn alt" data-act="menu">Zurück</button></div></div>`
    );
    $('wD').onchange = e => {
      const f = e.target.files[0];
      if (f) dazu(f);
    };
  }
  /* Vor dem ersten Öffnen einer Welt von früher, wie im Original. Bis zum Ja ändert sich an ihr nichts */
  function frageMenue(id) {
    g.demo = true;
    g.cx = undefined;
    cam(1);
    menu(
      `<div class="box nz"><h2>Neues Land</h2><p>Diese Welt stammt aus einer früheren Fassung. Rund um deine Bauten bleibt alles, wie es ist. Weiter draußen entsteht neues Land, auch dort, wo du schon warst, aber nichts gebaut hast. Das lässt sich nicht rückgängig machen.</p><div class="stack"><button class="btn big" data-act="neuland" data-id="${id}" data-i="1">Sichern und öffnen</button><button class="btn" data-act="neuland" data-id="${id}">Ohne Sicherung öffnen</button><button class="btn alt" data-act="menu">Abbrechen</button></div></div>`
    );
  }
  /* Eine Welt aus einer Datei: wird geprüft wie jeder fremde Text und bekommt eine neue Kennung */
  async function dazu(f) {
    let d = null;
    if (f.size < 8e6)
      try {
        d = JSON.parse(await f.text());
      } catch (e) {}
    if (!oeffne(d)) {
      weltenMenue('Das ist keine Welt aus diesem Spiel.');
      return;
    }
    g.id = Math.random().toString(36).slice(2, 10).padEnd(8, '0');
    const ok = store();
    kulisse();
    weltenMenue(ok ? '' : 'Dafür ist im Speicher deines Browsers kein Platz mehr. Lösch erst eine alte Welt.');
    if (ok) laut('ziel');
  }
  function alsDownload(id) {
    const d = load(ALT + '-' + id);
    if (!d) {
      weltenMenue('Diese Welt lässt sich nicht mehr öffnen.');
      return;
    }
    const u = URL.createObjectURL(new Blob([JSON.stringify(d)], { type: 'application/json' })),
      a = document.createElement('a');
    a.href = u;
    a.download =
      'welt-' +
      (txt(d.n)
        .replace(/[^\p{L}\p{N}]+/gu, '-')
        .toLowerCase() || 'minecraft') +
      '.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 4000);
  }
  /* Einstellungen, aus dem Hauptmenü und aus der Pause. Was man umschaltet, liegt in S.mcs, FOV in S.fov und die
     Lautstärken in S.vol. VOR: was gilt, solange man nichts gewählt hat */
  const VOR = { sprung: 1, renn: 1, leiste: 1, rad: 0, hell: 0, kamera: 1, teile: 1, ziel: 1, ort: 1 },
    wahl = k => (S.mcs && S.mcs[k] !== undefined ? S.mcs[k] : VOR[k]),
    waehle = (k, v) => {
      S.mcs = { ...S.mcs, [k]: v };
      save();
    };
  const REGLER = [
    ['alles', 'Gesamt'], ['musik', 'Musik'], ['natur', 'Umgebung'], ['block', 'Blöcke'], ['tier', 'Tiere'],
    ['monster', 'Monster'], ['spieler', 'Spieler'], ['menue', 'Menü und Ziele'],
  ],
    EREITER = [['spiel', 'Spiel'], ['bild', 'Bild'], ['klang', 'Klang'], ['tasten', 'Steuerung'], ['skin', 'Skin']];
  const togText = an => (an ? 'An' : 'Aus'),
    schalter = (e, an) => {
      e.setAttribute('aria-pressed', !!an);
      e.lastElementChild.textContent = togText(an);
    },
    tog = (k, n, was, an = wahl(k)) =>
      `<button class="tog" ${k === 'arme' ? 'id="mcArme" ' : ''}data-act="ew" data-i="${k}" aria-pressed="${!!an}"><span><span>${n}</span><small>${was}</small></span><b>${togText(an)}</b></button>`,
    schieber = (id, n, wert, zeigt, max, schritt = 5, min = 0) =>
      `<div><label for="${id}"><span>${n}</span><b>${zeigt}</b></label><input type="range" id="${id}" min="${min}" max="${max}" step="${schritt}" value="${wert}"></div>`;
  const EINST = {
    spiel: () =>
      tog('sprung', 'Automatisch springen', 'Stufen von einem Block nimmst du ohne Sprungtaste.') +
      tog('renn', 'Automatisch rennen', 'Wer eine Weile geradeaus läuft, wird schneller.') +
      tog('leiste', 'Neues in die Leiste legen', 'Was du aufhebst, kommt auf den nächsten freien Platz.'),
    bild: () =>
      `<div class="vol">${schieber('mcFov', 'FOV', fov(), fov() + ' Blöcke', fovMax(), 1, FOVMIN)}${schieber('mcHell', 'Helligkeit', wahl('hell'), `+${wahl('hell')} %`, 100)}</div><p class="nzh">Je kleiner das FOV, desto näher bist du an deiner Figur.</p>` +
      tog('kamera', 'Weiche Kamera', 'Die Kamera gleitet hinterher. Aus: Sie bleibt fest an deiner Figur.') +
      tog('teile', 'Teilchen', 'Splitter beim Abbauen, Funken und Spritzer.') +
      tog('ziel', 'Ziel anzeigen', 'Links oben steht, was als Nächstes kommt.') +
      tog('ort', 'Koordinaten anzeigen', 'Rechts oben stehen Landschaft, X, Y und Tiefe.'),
    klang: () =>
      `<div class="vol">${REGLER.map(([k, n]) => schieber('v-' + k, n, MCK.regel(k), MCK.regel(k) + ' %', 100)).join('')}</div>`,
    tasten: () =>
      tog('rad', 'Mausrad umkehren', 'Dreht die Richtung, in der du durch die Leiste blätterst.') +
      `<dl class="tasten">${[
        ['A D', 'laufen'], ['W', 'springen, klettern, auftauchen'], ['S', 'durch Laub fallen, abtauchen'],
        ['Umschalt', 'rennen'], ['Linke Maustaste', 'abbauen und kämpfen'],
        ['Rechte Maustaste', 'setzen, essen und benutzen'], ['Q', 'Block vor dir setzen'],
        ['F', 'Block vor dir abbauen'], ['R', 'benutzen, was vor dir steht'], ['1 bis 9', 'Platz in der Leiste'],
        ['E', 'Inventar'], ['P', 'Pause'],
      ]
        .map(([k, n]) => `<div><dt><kbd>${k}</kbd></dt><dd>${n}</dd></div>`)
        .join('')}</dl>`,
    skin: () => {
      const k = skinWahl(), eigener = haeute().some(s => s.id === k);
      return `<div class="skinw"><canvas id="mcSkin" class="figur" tabindex="0" role="img" aria-label="Deine Spielfigur"></canvas><div><div class="koepfe" role="group" aria-label="Skin">${skinListe()
        .map(
          s =>
            `<button data-act="eskin" data-i="${s.id}" aria-pressed="${s.id === k}"><canvas width="72" height="72"></canvas></button>`
        )
        .join(
          ''
        )}</div><div class="skinb"><label class="btn file">Skins laden<input type="file" id="mcSkinF" accept="image/png" multiple></label>${eigener ? '<button class="btn" data-act="skinweg">Skin entfernen</button>' : ''}</div>${eigener ? '<label class="skinn">Name<input id="mcSkinN" maxlength="24" autocomplete="off"></label>' + tog('arme', 'Schmale Arme', 'Beim Laden erkannt und im Skin gespeichert.', skin && skin.schmal) : ''}<p id="mcSkinM" class="nzh" aria-live="polite">Online sehen auch die anderen in der Welt deinen Skin.</p></div></div>`;
    },
  };
  function einstellungen(tab = ui.einst || 'spiel') {
    ui.einst = tab;
    menu(
      `<div class="box einst"><h2>Einstellungen</h2><div class="seg" role="tablist" aria-label="Einstellungen">${EREITER.map(([k, n]) => `<button role="tab" id="et-${k}" data-act="et" data-i="${k}" aria-controls="mcE" aria-selected="${k === tab}" aria-pressed="${k === tab}" tabindex="${k === tab ? 0 : -1}">${n}</button>`).join('')}</div><div id="mcE" role="tabpanel" aria-labelledby="et-${tab}">${EINST[tab]()}</div><div class="stack">${g.demo ? '<button class="btn" data-act="menu">Zurück</button>' : '<button class="btn" data-act="close">Zurück ins Spiel</button>'}</div></div>`
    );
    if (typeof MCO === 'object') MCO.zeig();
    const an = (id, f, zeigt, zuletzt) => {
      const e = $(id);
      if (!e) return;
      e.oninput = () => {
        f(+e.value);
        save();
        e.previousElementSibling.lastElementChild.textContent = zeigt(e.value);
      };
      e.onchange = zuletzt || null;
      e.onkeydown = q => {
        if (q.key === 'Escape' && !g.demo) {
          q.preventDefault();
          zurueck();
        }
      };
    };
    if (tab === 'bild') {
      const fm = fovMax();
      an(
        'mcFov',
        v => {
          S.fov = v < fm ? v : undefined;
          resize();
        },
        v => v + ' Blöcke'
      );
      an(
        'mcHell',
        v => waehle('hell', v),
        v => `+${v} %`
      );
    }
    if (tab === 'klang')
      for (const [k] of REGLER)
        an(
          'v-' + k,
          v => {
            S.vol = { ...S.vol, [k]: v };
          },
          v => v + ' %',
          () => MCK.hoerprobe(k)
        );
    if (tab === 'skin') {
      $('mcSkinF').onchange = e => {
        readSkin([...e.target.files]);
        e.target.value = '';
      };
      for (const b of document.querySelectorAll('.koepfe button')) {
        const s = skinListe().find(s => s.id === b.dataset.i);
        b.title = s.n;
        b.setAttribute('aria-label', s.n);
        hautAus(s.b, s.s, c => c && MCB.gesicht(b.firstChild, c));
      }
      const name = $('mcSkinN'), k = skinWahl();
      if (name) {
        name.value = haeute().find(s => s.id === k).n;
        name.onchange = () => {
          const n = name.value.trim() || 'Eigener';
          haeuteNeu(l => l.map(s => (s.id === k ? { ...s, n } : s)));
          name.value = n;
          const b = document.querySelector('.koepfe [aria-pressed="true"]');
          b.title = n;
          b.setAttribute('aria-label', n);
        };
        name.onkeydown = e => {
          if (e.key === 'Enter') name.blur();
        };
      }
      show();
    }
    /* Reiter wechselt man wie üblich mit den Pfeiltasten */
    for (const [i, [k]] of EREITER.entries())
      $('et-' + k).onkeydown = e => {
        const n = EREITER.length,
          z = { ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n, Home: 0, End: n - 1 }[e.key];
        if (z === undefined) return;
        e.preventDefault();
        einstellungen(EREITER[z][0]);
      };
    $('et-' + tab).focus({ preventScroll: true });
  }
  /* Ziel und Koordinaten lassen sich ausblenden */
  const anzeige = () => {
    for (const [id, k] of [['mcZiel', 'ziel'], ['mcOrt', 'ort']]) if ($(id)) $(id).hidden = !wahl(k);
  };
  function nenne(id) {
    const q = welten().find(q => q.id === id);
    if (!q) return;
    menu(
      `<div class="box small nz"><h2>Umbenennen</h2><label for="wN">Name</label><input id="wN" maxlength="24" autocomplete="off" spellcheck="false" value="${esc(q.n)}" translate="no"><div class="stack"><button class="btn" data-act="nennen" data-id="${id}">Speichern</button><button class="btn alt" data-act="welten">Zurück</button></div></div>`
    );
    $('wN').select();
  }

  /* ---------- Zeichnen ---------- */
  /* FOV: wie viele Blöcke in der Höhe zu sehen sind (S.fov). So ist man auf jedem Bildschirm gleich nah dran. Ohne
     Einstellung haben Blöcke eine feste Größe, weiter weg als dann geht es nicht. */
  const FOVMIN = 6,
    block0 = () => (w >= 640 && h >= 420 ? 48 : ST.dpr > 1.4 ? 40 : 32),
    fovMax = () => Math.max(FOVMIN + 1, Math.floor(h / block0())),
    fov = () => (Number.isInteger(S.fov) && S.fov >= FOVMIN ? Math.min(S.fov, fovMax()) : fovMax());
  function resize() {
    w = ST.w;
    h = ST.h;
    // ganze Bildpunkte, sonst blitzen auf Bildschirmen mit 125 oder 150 % Größe Fugen zwischen den Blöcken auf
    T = Math.round((fov() < fovMax() ? h / fov() : block0()) * ST.dpr) / ST.dpr;
    // genau so groß zeigen, wie gemalt ist: Schon ein halber Bildpunkt mehr, und alles Bewegte flimmert
    const cv = $('cv');
    cv.style.setProperty('--breit', cv.width / ST.dpr + 'px');
    cv.style.setProperty('--hoch', cv.height / ST.dpr + 'px');
    if (!resize.an) {
      resize.an = 1;
      MCB.start();
    }
    if (!skin) setSkin();
    // die Kamerafahrt hinter dem Menü läuft einfach weiter
    if (g && g.ka === undefined) {
      g.cx = undefined;
      cam(1);
    }
  }
  const rgb = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)),
    mixe = (A, Z, u) => `rgb(${A.map((v, i) => Math.round(lerp(v, Z[i], u))).join()})`,
    mix = (a, b, u) => mixe(rgb(a), rgb(b), u);
  const RISS = [
    [7, 7, 2, 2], [5, 6, 2, 1], [9, 9, 3, 1], [4, 4, 1, 2], [8, 3, 1, 4], [11, 5, 1, 4], [3, 10, 3, 1], [7, 11, 1, 3],
    [12, 10, 1, 3], [2, 2, 2, 1], [12, 2, 2, 1], [1, 7, 2, 1], [13, 13, 2, 1], [5, 13, 2, 1],
  ],
    DUNKEL = ['#2c2146', '#231a3a'];
  function draw(c) {
    if (!g) return;
    c.imageSmoothingEnabled = false;
    const p = g.p;
    const X0 = Math.floor(g.cx - w / 2 / T),
      Y0 = Math.floor(g.cy - h / 2 / T),
      cols = Math.ceil(w / T) + 2,
      rows = Math.ceil(h / T) + 2,
      /* Alles liegt auf demselben Raster aus Bildpunkten, die Kamera auch. Einzeln gerundet zitterten Figuren und Tiere
         gegen die Blöcke. Die Kamera richtet sich nach der eigenen Figur, damit auch die ruhig bleibt */
      px = v => Math.round(v * ST.dpr) / ST.dpr,
      OX = px(p.x * T) - px((p.x - g.cx) * T + w / 2),
      OY = px(p.y * T) - px((p.y - g.cy) * T + h / 2),
      sx = x => px(x * T) - OX,
      sy = y => px(y * T) - OY,
      L = g.li;
    if (g.relight || !L || X0 - 2 < L.x0 || Y0 - 2 < L.y0 || X0 + cols + 2 > L.x0 + L.w || Y0 + rows + 2 > L.y0 + L.h) {
      g.relight = false;
      g.li = MCW.licht(X0 - 17, Y0 - 17, cols + 34, rows + 34);
    }
    const s = sun(), n = (s - 0.16) / 0.84, ende = g.cx > ENDM;
    const endHimmel = ende && MCB.himmel && MCB.himmel.ende && MCB.himmel.ende(c, w, h, g.cx * T, g.cy * T);
    if (ende && !endHimmel) {
      c.fillStyle = '#0d0816';
      c.fillRect(0, 0, w, h);
      const o = Math.floor(g.cx * T * 0.1), u = Math.floor(g.cy * T * 0.1);
      for (let i = 0; i < 90; i++) {
        c.fillStyle = i % 3 ? '#1c1230' : '#2a1c44';
        const q = 8 + (i % 5) * 7;
        c.fillRect(
          ((((i * 173 - o) % (w + 60)) + w + 60) % (w + 60)) - 30,
          ((((i * 97 - u) % (h + 60)) + h + 60) % (h + 60)) - 30,
          q,
          q / 2
        );
      }
    } else {
      /* Himmel, eckige Sonne, Wolken, Stufenhügel in den Farben der Landschaft */
      /* Der Horizont geht nur ein wenig mit der Kamera auf und ab, sonst hüpft die Ferne mit jeder Stufe im Boden */
      const hz = px(clamp(h / 2 + (3.4 + (BODEN - 2.4 - g.cy) * 0.3) * T, h * 0.25, h)),
        G = c.createLinearGradient(0, 0, 0, Math.max(60, hz)),
        hb = biom(Math.floor(g.cx)),
        herbst = hb === 0 ? 1 : 0;
      g.hm = g.hm === undefined ? herbst : lerp(g.hm, herbst, 0.03);
      G.addColorStop(0, mixe(rgb('#141433'), [lerp(98, 243, g.hm), lerp(160, 154, g.hm), lerp(232, 69, g.hm)], n));
      G.addColorStop(1, mixe(rgb('#3a2a55'), [lerp(206, 255, g.hm), lerp(230, 230, g.hm), lerp(248, 173, g.hm)], n));
      c.fillStyle = G;
      c.fillRect(0, 0, w, h);
      const hi = MCB.himmel && MCB.himmel(c, { w, h, hz, n, tag: g.day, cx: g.cx * T });
      if (n < 0.5 && !(hi && hi.lagen)) {
        c.fillStyle = '#fff';
        for (let i = 0; i < 46; i++) {
          c.globalAlpha = (1 - n * 2) * (0.4 + (0.6 * ((i * 7) % 5)) / 5);
          c.fillRect((i * 97) % w, (i * 53) % Math.max(60, hz - 60), 3, 3);
        }
        c.globalAlpha = 1;
      }
      const q = Math.max(40, T),
        a = g.day * TAU,
        ox = w / 2 - Math.cos(a) * w * 0.42,
        oy = hz - 40 - Math.sin(a) * hz * 0.8;
      if (!hi || !hi.sonne(ox, oy, q)) {
        c.fillStyle = '#fffbe0';
        c.fillRect(ox - q * 0.6, oy - q * 0.6, q * 1.2, q * 1.2);
        c.fillStyle = '#ffe08a';
        c.fillRect(ox - q * 0.42, oy - q * 0.42, q * 0.84, q * 0.84);
      }
      const mx = w / 2 + Math.cos(a) * w * 0.42, my = hz - 40 + Math.sin(a) * hz * 0.8;
      if (!hi || !hi.mond(mx, my, q)) {
        c.fillStyle = '#e6e9ff';
        c.fillRect(mx - q * 0.4, my - q * 0.4, q * 0.8, q * 0.8);
        c.fillStyle = '#b9bfe0';
        c.fillRect(mx - q * 0.2, my - q * 0.1, q * 0.25, q * 0.25);
      }
      const F = BIOM[hb].fern.map(rgb);
      g.fa = g.fa ? g.fa.map((f, i) => f.map((v, j) => lerp(v, F[i][j], 0.03))) : F;
      MCB.ferne(c, {
        w,
        h,
        hz,
        cx: g.cx * T,
        dpr: ST.dpr,
        zeit: calm ? 0 : t,
        munter: g.demo && !calm ? 1 : 0,
        wolken: hi && hi.lagen ? 0 : 0.75 * n + 0.12,
        farben: g.fa.map((f, i) => [mixe(rgb(DUNKEL[i]), f, n), mixe(rgb(DUNKEL[i]), f.map(v => v + 24), n * 0.9 + 0.1)]),
      });
    }
    /* Blöcke. Hinter allem, was nicht dicht ist, liegt unter der Oberfläche eine dunkle Wand. */
    const glow = [],
      nass = [],
      kaefig = [],
      e = T / 16;
    for (let x = X0; x < X0 + cols; x++) {
      const st = MCW.stueck(cxVon(x)), X = sx(x);
      if (!st) {
        c.fillStyle = '#0a0514';
        c.fillRect(X, 0, T, h);
        continue;
      }
      const ob = oben(x);
      for (let y = Math.max(0, Y0); y < Math.min(WY, Y0 + rows); y++) {
        const b = at(x, y),
          k = b && B[b],
          d = y - ob,
          Y = sy(y),
          off = !b || k.soft || k.klar || k.halb || k.tor || k.stamm;
        if (off && d >= 1 && !ende)
          c.drawImage(MCB.wand(y > GLUT + 3 ? ID.netherrack : d < 4 ? 2 : y < MCW.TIEF ? 3 : 4), X, Y, T, T);
        if (!b) continue;
        if (k.fl) {
          nass.push([X, Y, b, fluessig(x, y - 1), k.pg && k.pg < 8 ? k.pg : 0]);
          if (k.l && !fluessig(x, y - 1)) glow.push([X + T / 2, Y + T * 0.4, x, '#ff7a2a', 1.1]);
          continue;
        }
        if (k.nass) nass.push([X, Y, ID.wasser, 1, 0]);
        if (b === ID.spawner) kaefig.push([x, y, X, Y]);
        c.drawImage(MCB.tex(b), X, Y, T, T);
        if (k.l > 8)
          glow.push([
            X + T / 2, Y + T * (k.boden ? 0.3 : 0.5), x, k.c === '#ffd25a' ? '#ffb84d' : k.c, k.l > 12 ? 1 : 0.7,
          ]);
        if ((!k.soft && !k.tor && !k.klar) || k.halb) {
          if (!solid(x, y - 1)) {
            c.fillStyle = '#ffffff38';
            c.fillRect(X, Y, T, e);
          }
          if (!solid(x, y + 1)) {
            c.fillStyle = '#0000004d';
            c.fillRect(X, Y + T - e * 1.5, T, e * 1.5);
          }
          if (!solid(x + 1, y)) {
            c.fillStyle = '#00000038';
            c.fillRect(X + T - e, Y, e, T);
          }
          if (!solid(x - 1, y)) {
            c.fillStyle = '#ffffff1f';
            c.fillRect(X, Y, e, T);
          }
        }
      }
    }
    glow.forEach(([X, Y, x, f, z0]) => {
      const z = (calm ? 1 : 1 + Math.sin(t * 8 + x) * 0.05) * z0;
      c.fillStyle = f;
      [[1.5, 0.07], [1, 0.1], [0.58, 0.16]].forEach(([r, a]) => {
        c.globalAlpha = a;
        const q = Math.round((r * T * z) / 6) * 6;
        c.fillRect(X - q, Y - q, q * 2, q * 2);
      });
      c.globalAlpha = 1;
    });
    /* Im Spawner dreht sich, was herauskommt. Kristalle heilen den Drachen über einen Lichtstrahl. */
    for (const [x, y, X, Y] of kaefig) {
      const typ = MCW.kaefigArt(x, y);
      MCB.tier(
        c,
        { typ, id: x, f: Math.sin(t * 3 + x) > 0 ? 1 : -1, gr: true, walk: t * 2, hit: 0, vx: 0, vy: 0, zu: 0 },
        X + T / 2,
        Y + T * 0.9,
        (T * 0.72) / Math.max(1, MOB[typ].h),
        t
      );
    }
    const dr = g.crit.find(q => q.typ === 'drache');
    if (dr)
      for (const q of g.crit)
        if (q.typ === 'kristallE' && dist(q, dr) < 48) {
          c.strokeStyle = '#e878d8a0';
          c.lineWidth = T * 0.14;
          c.beginPath();
          c.moveTo(sx(q.x), sy(q.y - 0.7));
          c.lineTo(sx(dr.x), sy(dr.y - 1.2));
          c.stroke();
        }
    for (const b of g.tnt) {
      const X = sx(b.x), Y = sy(b.y);
      c.drawImage(MCB.tex(ID.tnt), X, Y, T, T);
      if (Math.sin(b.t * 22) > 0) {
        c.fillStyle = '#ffffffb0';
        c.fillRect(X, Y, T, T);
      }
    }
    if (g.br) {
      const X = sx(g.br.x), Y = sy(g.br.y);
      c.fillStyle = '#150a05b0';
      RISS.slice(0, Math.ceil(g.br.v * 14)).forEach(([a, b, l, m]) => c.fillRect(X + a * e, Y + b * e, l * e, m * e));
    }
    for (const q of g.crit)
      if (!q.weg && Math.abs(q.x - g.cx) < cols / 2 + (q.typ === 'drache' ? 9 : 3))
        MCB.tier(c, q, sx(q.x), sy(q.y), T, t);
    if (g.on)
      for (const q of g.leute.values())
        if (Math.abs(q.x - g.cx) < cols)
          MCB.doll(
            c,
            q.skin || tracht(q.c),
            sx(q.x),
            sy(q.y),
            (T * 1.8) / 32,
            q.walk,
            q.f,
            q.arm > 0 ? 1.1 + Math.sin(q.arm * 30) * 0.5 : 0,
            undefined,
            undefined,
            q.k
          );
    if (ST.mode !== 'menu' && !(p.inv > 0 && Math.sin(t * 36) > 0.2))
      MCB.doll(
        c,
        skin,
        sx(p.x),
        sy(p.y),
        (T * 1.8) / 32,
        p.walk,
        p.f,
        p.arm > 0 ? 1.1 + Math.sin(p.arm * 30) * 0.5 : 0,
        undefined,
        undefined,
        p.k
      );
    /* Quellen sind fast voll, mit jedem Block Entfernung steht die Flüssigkeit niedriger */
    nass.forEach(([X, Y, b, o, pg]) => {
      const z = o ? 0 : e * (2 + pg * 1.7),
        q = o ? 0 : Math.round(2 + pg * 1.7),
        lava = B[b].fq === ID.lava || b === ID.lava;
      const bild = MCB.tex(b), f = bild.width / 16;
      c.drawImage(bild, 0, q * f, 16 * f, (16 - q) * f, X, Y + z, T, T - z);
      if (!o) {
        c.fillStyle = lava ? '#ffe27a' : '#bfe0ffb0';
        c.fillRect(X, Y + z, T, e);
      }
    });
    g.fx.forEach(f => {
      c.fillStyle = f.c;
      c.fillRect(sx(f.x), sy(f.y), (f.s * T) / 32, (f.s * T) / 32);
    });
    /* Licht: ein Pixel je Block, weich hochskaliert */
    if (!lc || lc.width !== cols + 2 || lc.height !== rows + 2) {
      lc = document.createElement('canvas');
      lc.width = cols + 2;
      lc.height = rows + 2;
    }
    const heller = 1 - wahl('hell') * 0.006, x = lc.getContext('2d'), I = x.createImageData(cols + 2, rows + 2);
    for (let j = 0; j < rows + 2; j++)
      for (let i = 0; i < cols + 2; i++) {
        const X = X0 - 1 + i, Y = Y0 - 1 + j, k = (j * (cols + 2) + i) * 4;
        let l = Y >= WY ? 0 : lum(X, Y);
        if (ST.mode !== 'menu')
          l = Math.max(l, clamp(0.62 - Math.hypot(X + 0.5 - p.x, Y + 0.5 - p.y + 1) * 0.12, 0, 1));
        if (Y > GLUT) l = Math.max(l, 0.2);
        I.data[k] = ende ? 18 : Y > GLUT ? 26 : 10;
        I.data[k + 1] = 5;
        I.data[k + 2] = ende ? 34 : Y > GLUT ? 8 : 20;
        I.data[k + 3] = (Y < 0 && !ende ? (1 - s) * 120 : Math.round((1 - Math.pow(l, 0.58)) * 238)) * heller;
      }
    x.putImageData(I, 0, 0);
    c.imageSmoothingEnabled = true;
    c.drawImage(lc, sx(X0 - 1), sy(Y0 - 1), (cols + 2) * T, (rows + 2) * T);
    c.imageSmoothingEnabled = false;
    if (ST.mode === 'play' && ptr) {
      const k = cell();
      if (k && inReach(k) && k.y >= 0 && k.y < WY) {
        c.strokeStyle = '#1a0f08';
        c.lineWidth = 5;
        c.strokeRect(sx(k.x) + 1, sy(k.y) + 1, T - 2, T - 2);
        c.strokeStyle = '#fff';
        c.lineWidth = 2;
        c.strokeRect(sx(k.x) + 1, sy(k.y) + 1, T - 2, T - 2);
      }
    }
    c.textAlign = 'center';
    c.font = '22px "Jersey 10",monospace';
    if (g.on)
      for (const q of g.leute.values()) {
        const X = sx(q.x), Y = sy(q.y - 2.02), b = c.measureText(q.n).width + 12;
        c.fillStyle = '#140a12a6';
        c.fillRect(X - b / 2, Y - 18, b, 22);
        c.fillStyle = Netz.FARBE[q.c];
        c.fillText(q.n, X, Y - 1);
      }
    c.font = '24px "Jersey 10",monospace';
    g.tx.forEach(x => {
      c.globalAlpha = clamp(x.l * 1.6, 0, 1);
      c.fillStyle = '#1a0f08';
      c.fillText(x.s, sx(x.x) + 2, sy(x.y) + 2);
      c.fillStyle = '#fff';
      c.fillText(x.s, sx(x.x), sy(x.y));
    });
    c.globalAlpha = 1;
    const W = ST.mode !== 'menu' && g.crit.find(e => MOB[e.typ].boss);
    if (W) {
      const M = MOB[W.typ],
        [F1, F2, F3] = W.typ === 'drache' ? ['#2a0d34', '#d06aff', '#f4d8ff'] : ['#0d2a33', '#22c0c8', '#d9fffa'],
        b = Math.min(420, w * 0.7),
        X = (w - b) / 2,
        Y = w < 780 ? 150 : 70;
      c.fillStyle = '#1a0f08';
      c.fillRect(X - 4, Y - 4, b + 8, 22);
      c.fillStyle = F1;
      c.fillRect(X, Y, b, 14);
      c.fillStyle = F2;
      c.fillRect(X, Y, b * clamp(W.hp / M.hp, 0, 1), 14);
      c.fillStyle = '#1a0f08';
      c.fillText(M.n, w / 2 + 2, Y + 40);
      c.fillStyle = F3;
      c.fillText(M.n, w / 2, Y + 38);
    }
    if (g.on && ST.mode === 'play' && !MCW.stueck(cxVon(p.x))) {
      c.fillStyle = '#fff';
      c.fillText('Die Welt wird geladen …', w / 2, h / 2);
    }
  }

  /* ---------- Skin ---------- */
  /* S.mcs.skin: justus, winter oder die Kennung eines eigenen. Ohne Wahl der erste eigene, falls es einen gibt, sonst
     der von Justus, im Winter die Winterfassung. Die eigenen liegen unter SKEY als Liste aus Kennung id, Name n, Bild b
     und s: schmale Arme. Früher lag dort nur ein Bild, das wird zum ersten Eintrag */
  const SKEY = 'was-justus-zockt-skin',
    // online gehen Skins durch viele Hände: nur PNG mit 64 × 64 oder 128 × 128 Pixeln. So prüft es auch der Server
    PNG64 = /^iVBORw0KGgoAAAANSUhEUgAAA(?:EAAAABA|IAAAACA)[A-Za-z0-9+/]+={0,2}$/,
    HAUTMAX = { 64: 16000, 128: 24000 },
    // so viel darf ein HD-Skin vom Speicher des Browsers nehmen, dort liegen auch die Welten
    HAUTLAGER = 600000,
    HAUTTEIL = 1800,
    // alle zusammen
    HAUTPLATZ = 1500000,
    skinWahl = () => {
      const k = wahl('skin'), l = haeute();
      if (l.some(s => s.id === k) || MCB.SKINS[k] !== undefined) return k;
      if (!k && l.length) return l[0].id;
      return [11, 0, 1].includes(new Date().getMonth()) ? 'winter' : 'justus';
    },
    skinListe = () => [
      { id: 'justus', n: 'Justus', b: MCB.SKINS.justus },
      { id: 'winter', n: 'Justus im Winter', b: MCB.SKINS.winter },
      ...haeute(),
    ];
  let eigene = null;
  function haeute() {
    if (eigene) return eigene;
    const l = load(SKEY);
    eigene = Array.isArray(l) ? l.filter(s => s && /^[a-z0-9]+$/.test(s.id) && typeof s.b === 'string') : [];
    if (typeof l === 'string') eigene.push({ id: 'eigen', n: 'Eigener', b: l, s: wahl('arme') });
    return eigene;
  }
  /* Ändert die Liste. Vorher frisch gelesen, falls ein zweites Fenster offen ist. Geht das Speichern nicht: false */
  function haeuteNeu(f) {
    eigene = null;
    const l = f([...haeute()]);
    if (!lege(SKEY, l)) return false;
    eigene = l;
    return true;
  }
  /* Lädt ein Bild als Skin. Falsche Größe oder kaputt: null */
  function hautAus(u, schmal, fertig) {
    if (!u) {
      fertig(null);
      return;
    }
    const i = new Image();
    i.onload = () =>
      fertig([64, 128, 256, 512, 1024, 2048].includes(i.width) && (i.height === i.width || i.height === i.width / 2) ? MCB.skinVon(i, schmal) : null);
    i.onerror = () => fertig(null);
    i.src = u;
  }
  function setSkin() {
    skin = skin || MCB.own();
    const k = skinWahl(), s = skinListe().find(s => s.id === k);
    hautAus(s.b, s.s, c => {
      if (k !== skinWahl()) return; // inzwischen anders gewählt
      skin = c || MCB.own();
      if ($('skin')) show();
      const e = $('mcArme');
      if (e) schalter(e, skin.schmal);
      hautSenden();
    });
  }
  /* Alle in der Welt sehen den Skin. Er geht in Stücken hinaus, eine Nachricht darf nur 2 KB haben. Kennt der Server
     das noch nicht, fragt er nicht danach (g.haut), und wir schicken nichts */
  function hautSenden() {
    if (!g || !g.on || !g.haut) return;
    const k = skinWahl(), arme = skin.schmal ? 1 : 0;
    if (MCB.SKINS[k] !== undefined) {
      Netz.sag(['skin', 0, 1, arme, k]);
      return;
    }
    /* HD: so fein, wie es der Server nimmt, sonst die halbe Größe */
    let s = skin, d;
    const zuViel = () => s.width > g.haut || (d = s.toDataURL('image/png').split(',')[1] || '').length > HAUTMAX[g.haut];
    while (zuViel() && s.width > 64) s = MCB.halb(s);
    const n = Math.ceil(d.length / HAUTTEIL);
    if (!PNG64.test(d) || d.length > HAUTMAX[g.haut]) {
      note('Dein Skin ist zu groß, um ihn online zu zeigen.', 4000);
      return;
    }
    for (let i = 0; i < n; i++) Netz.sag(['skin', i, n, arme, d.slice(i * HAUTTEIL, (i + 1) * HAUTTEIL)]);
  }
  /* Lädt eine oder mehrere Skin-Dateien in die Auswahl und nimmt den letzten davon */
  async function readSkin(dateien) {
    const sage = m => {
      put('skinMsg', m);
      put('mcSkinM', m);
    };
    let gut = 0, arme = false;
    for (const d of dateien) {
      const u = URL.createObjectURL(d);
      let c = await new Promise(f => hautAus(u, undefined, f));
      URL.revokeObjectURL(u);
      if (!c) continue;
      // neu gemalt gespeichert: ohne alles, was sonst noch in der Datei steckt
      const s = c.schmal;
      while (c.width > 512 || (c.width > 64 && c.toDataURL('image/png').length > HAUTLAGER)) c = MCB.halb(c);
      const b = c.toDataURL('image/png'), n = d.name.replace(/\.png$/i, '').slice(0, 24) || 'Eigener';
      let id, voll = false;
      const ging = haeuteNeu(l => {
        const da = l.find(x => x.b === b);
        if (da) {
          id = da.id;
          return l;
        }
        let k = 1;
        while (l.some(x => x.id === 'e' + k)) k++;
        id = 'e' + k;
        voll = l.reduce((a, x) => a + x.b.length, b.length) > HAUTPLATZ;
        return voll ? l : [...l, { id, n, b, s: s ? 1 : 0 }];
      });
      if (voll || !ging) {
        sage('Kein Platz mehr für diesen Skin. Entfern erst einen anderen.');
        return;
      }
      gut++;
      arme = s;
      waehle('skin', id);
    }
    if (!gut) {
      if (dateien.length) sage('Das ist kein Skin. Nimm eine PNG-Datei mit 64 × 64 Pixeln oder einen HD-Skin.');
      return;
    }
    setSkin();
    if ($('mcSkinF')) einstellungen('skin');
    if (gut < dateien.length) sage(`${gut} Skins geladen, ${dateien.length - gut} Dateien waren keine.`);
    else if (gut > 1) sage(`${gut} Skins geladen.`);
    else sage(arme ? 'Skin geladen, mit schmalen Armen.' : 'Skin geladen.');
  }
  /* Die Figur zum Ansehen, für jede Zeichenfläche mit der Klasse figur. Sie dreht sich langsam, mit Maus, Finger oder
     Pfeiltasten dreht man sie selbst. Danach bleibt sie kurz so stehen */
  function drehbar(v) {
    const f = (v.figur = { dreh: 0.5, ruhe: 0, t: performance.now() }),
      dreh = d => {
        f.dreh += d;
        f.ruhe = performance.now() + 4000;
        zeigeSkin(v);
      };
    let x = null;
    v.addEventListener('pointerdown', e => {
      x = e.clientX;
      v.setPointerCapture(e.pointerId);
    });
    v.addEventListener('pointermove', e => {
      if (x === null) return;
      dreh((e.clientX - x) / 50);
      x = e.clientX;
    });
    for (const k of ['pointerup', 'pointercancel']) v.addEventListener(k, () => (x = null));
    v.addEventListener('keydown', e => {
      const d = { ArrowLeft: -0.3, ArrowRight: 0.3 }[e.key];
      if (!d) return;
      e.preventDefault();
      dreh(d);
    });
  }
  function zeigeSkin(v) {
    if (!v || !skin) return;
    if (!v.figur) drehbar(v);
    const f = v.figur, ort = v.getBoundingClientRect(), jetzt = performance.now();
    if (!calm && jetzt > f.ruhe) f.dreh += Math.min(0.1, (jetzt - f.t) / 1000) * 0.4;
    f.t = jetzt;
    if (ort.bottom < 0 || ort.top > innerHeight) return;
    const q = Math.min(2, devicePixelRatio || 1), W = 150, H = 230, j = performance.now();
    if (v.width !== W * q || v.height !== H * q) {
      v.width = W * q;
      v.height = H * q;
    }
    const c = v.getContext('2d');
    c.setTransform(q, 0, 0, q, 0, 0);
    c.clearRect(0, 0, W, H);
    c.fillStyle = '#0004';
    c.beginPath();
    c.ellipse(W / 2, H - 20, 46, 12, 0, 0, TAU);
    c.fill();
    MCB.doll(c, skin, W / 2, H - 26, 5.6, calm ? 0.4 : j / 260, 1, 0, f.dreh, 0.2);
  }
  const show = () => {
    zeigeSkin($('skin'));
    zeigeSkin($('mcSkin'));
  };

  /* ---------- Online: eine gemeinsame Welt auf dem Server ---------- */
  /* Werkzeug, Inventar und Ziele bleiben im Browser, die Blöcke verwaltet der Server. Er schickt die Saat, die
     Landschaft rechnet jeder selbst.
     Was gebaut wurde, holt sich der Browser Stück für Stück, so weit man sieht. */
  const NAH = 4,
    trachten = [],
    tracht = i =>
      trachten[i] ||
      (trachten[i] = MCB.own(Netz.FARBE[i], mix(Netz.FARBE[i], '#14080a', 0.2), mix(Netz.FARBE[i], '#14080a', 0.4)));
  const neuer = (id, n, c, x, y) => g.leute.set(id, { n, c, x, y, f: 1, k: 0, kz: 0, walk: 0, arm: 0 }),
    nah = x => Math.abs(x - g.p.x) < 16;
  function liste() {
    const e = $('mcOn');
    if (e && g.on)
      e.innerHTML =
        `<b>${g.leute.size + 1} online</b>` +
        [...g.leute.values()]
          .slice(0, 8)
          .map(q => `<span style="color:${Netz.FARBE[q.c]}" translate="no">${esc(q.n)}</span>`)
          .join('');
  }
  /* Weit weg: vergessen. Der Server weiß es noch und sagt für ferne Stücke auch nichts mehr an. */
  function vergiss(m) {
    for (const cx of [...g.da])
      if (Math.abs(cx - m) > NAH) {
        g.da.delete(cx);
        g.e.delete(cx);
        g.ch.delete(cx);
      }
    MCW.g = g;
  }
  const holen = cx => {
    if (g.da.has(cx)) return true;
    const j = performance.now();
    if (Math.abs(cx - cxVon(g.dort)) <= NAH && !(j - (g.frag.get(cx) || -9e9) < 2500)) {
      g.frag.set(cx, j);
      Netz.sag(['c', cx]);
    }
    return false;
  };
  function fremde(dt) {
    const T = Netz.sicht(), p = g.p;
    for (const q of g.leute.values()) {
      const x = q.x;
      Netz.folge(q, T);
      q.arm -= dt;
      q.k = lerp(q.k, q.kz, Math.min(1, dt * 12));
      if (Math.abs(q.x - x) > dt * 0.6) q.walk += dt * 11 * Math.sign(q.x - x) * q.f;
      else q.walk = lerp(q.walk, Math.round(q.walk / Math.PI) * Math.PI, Math.min(1, dt * 12));
    }
    for (const e of g.crit) {
      const x = e.x, y = e.y;
      Netz.folge(e, T);
      e.vx = (e.x - x) / (dt || 1);
      e.vy = (e.y - y) / (dt || 1);
      e.hit -= dt;
      if (e.zu > 0) e.zu -= dt;
    }
    g.pw = (g.pw || 0) + dt;
    if ((g.pz = (g.pz || 0) - dt) > 0) return;
    g.pz = 0.066;
    const m = ['p', Math.round(p.x * 100), Math.round(p.y * 100), p.f, p.arm > 0 ? 1 : 0, Math.round((p.k || 0) * 20)],
      s = m.join();
    if (s !== g.ps || g.pw > 1) {
      g.ps = s;
      g.pw = 0;
      Netz.sag(m);
      g.dort = p.x;
    }
  }
  function los(k) {
    const o = load(OKEY),
      l = (o && o[k]) || {},
      K = k === 'k',
      s = l.v === 2 ? l : Array.isArray(l.inv) ? { ...alterStand(l), p: null, id: l.id } : l,
      ort = Array.isArray(s.p) && s.p.every(Number.isFinite);
    let drin = false;
    Netz.auf(
      [
        'hallo', FASSUNG, 'mc', S.name, k.toUpperCase() + 4,
        ...(s.id ? [s.id, ...(ort ? [Math.round(s.p[0] * 100), Math.round(s.p[1] * 100)] : [])] : []),
      ],
      {
        welt(wid, saat, alt, day, ich, x, y, da, v1, dr, v2) {
          drin = true;
          // ein Server von früher schickt hier die ganze Karte oder kennt die neue Landschaft nicht
          if (!Number.isInteger(saat) || v1 === undefined) {
            Netz.zu();
            Netz.getrennt('mc', 4003);
            return;
          }
          nimm(MCW.neueWelt(K ? 'kreativ' : 'überleben', saat));
          Object.assign(g, {
            on: k,
            wid,
            alt: MCW.alteWelt(alt),
            v1: MCW.landVon(v1),
            v2: MCW.landVon(v2),
            dr: dr | 0,
            day,
            name: 'Online',
            leute: new Map(),
            da: new Set(),
            frag: new Map(),
            warte: () => true,
            dort: x / 100,
          });
          uebernehmen(s.id === wid ? { ...s, p: null } : null);
          if (s.v !== 2) for (const n of Object.keys(g.inv)) leiste(+n);
          g.ch.clear();
          g.warte = holen;
          MCW.g = g;
          Object.assign(g.p, {
            x: x / 100, y: y / 100, inv: 2, hp: s.id === wid && ort && s.p[2] > 0 ? clamp(s.p[2], 0.5, HERZEN) : HERZEN,
          });
          g.hoch = g.p.y;
          da.forEach(q => neuer(...q.slice(0, 3), q[3] / 100, q[4] / 100));
          play();
          liste();
          // einmal je Welt: Hier konnte niemand gefragt werden
          const neu = g.v2 && load(NEULAND) !== wid;
          if (neu) lege(NEULAND, wid);
          note(
            neu
              ? 'Rund um eure Bauten ist alles wie vorher. Weiter draußen gibt es neues Land.'
              : da.length
                ? `${da.length === 1 ? da[0][1] + ' ist' : da.length + ' andere sind'} gerade in der Welt`
                : 'Noch ist keiner da. Die Welt bleibt für alle gespeichert.',
            neu ? 9000 : 4200
          );
        },
        c(cx, e) {
          if (!g.on) return;
          g.e.set(cx, MCW.entpack(e));
          g.da.add(cx);
          g.ch.delete(cx);
          MCW.g = g;
          g.relight = true;
        },
        t(T, ps, cs) {
          for (const [id, x, y, f, arm, k = 0] of ps) {
            const q = g.leute.get(id);
            if (!q) continue;
            Netz.spur(q, [T, x / 100, y / 100]);
            q.f = f;
            q.kz = k / 20;
            if (arm) q.arm = 0.2;
          }
          const alt = new Map(g.crit.map(e => [e.id, e]));
          g.crit = cs
            .filter(q => ARTEN[q[1]])
            .map(([id, a, x, y, fl, hp]) => {
              const e = alt.get(id) || { id, typ: ARTEN[a], x: x / 100, y: y / 100, hit: 0, walk: 0 };
              e.gr = !!(fl & 1);
              e.b = fl & 2 ? 1 : 0;
              if (!(fl & 4)) e.zu = 0;
              else if (!(e.zu > 0)) e.zu = 1.3;
              e.f = fl & 8 ? 1 : -1;
              e.hp = hp;
              Netz.spur(e, [T, x / 100, y / 100]);
              return e;
            });
        },
        /* Der Server kennt Skins und möchte unseren */
        skins(n) {
          g.haut = n === 128 ? 128 : 64;
          hautSenden();
        },
        /* Skin eines anderen: einer von der Seite oder ein PNG. Was hier ankommt, wird noch einmal geprüft */
        skin(id, arme, d) {
          const q = g.leute.get(id);
          if (!q || typeof d !== 'string') return;
          const u = MCB.SKINS[d] !== undefined ? MCB.SKINS[d] : PNG64.test(d) && 'data:image/png;base64,' + d;
          hautAus(u, arme === 1, c => (q.skin = c));
        },
        da(id, n, c, x, y) {
          neuer(id, n, c, x / 100, y / 100);
          liste();
          note(n + ' ist dazugekommen');
        },
        fort(id) {
          const q = g.leute.get(id);
          g.leute.delete(id);
          liste();
          if (q) note(q.n + ' ist gegangen');
        },
        b(x, y, n, wer) {
          if (!g.da.has(cxVon(x))) return;
          const a = at(x, y);
          if (a === n) return;
          set(x, y, n);
          if (wer && nah(x) && echt(n) !== echt(a)) {
            if (n) MCK.block(n, 'setz', x, y);
            else {
              crumbs(x, y, a);
              MCK.block(a, 'brich', x, y);
            }
          }
        },
        /* Wasser, Redstone und Ähnliches ändern viele Blöcke auf einmal: x, y, Nummer hintereinander */
        bb(l) {
          for (let i = 0; i + 2 < l.length; i += 3)
            if (g.da.has(cxVon(l[i])) && at(l[i], l[i + 1]) !== l[i + 2]) set(l[i], l[i + 1], l[i + 2]);
        },
        ton(n, x, y, z) {
          hoere(n, x / 100, y / 100, z === null ? undefined : z);
        },
        dr(n) {
          g.dr = n;
        },
        plus(d, k, x, y) {
          fund(d, k, x, y);
        },
        z(n) {
          const d = MCW.dingVon(n);
          if (B[d] && B[d].giesst && have(ID.eimer)) take(ID.eimer, 1);
          give(d);
        },
        tot(id, typ, ich) {
          const e = g.crit.find(e => e.id === id);
          if (e) {
            platzt(e);
            g.crit = g.crit.filter(q => q !== e);
          }
          if (ich && ARTEN[typ]) besiegt(ARTEN[typ]);
        },
        voll() {
          seltener('Die Online-Welt ist voll. Neue Stellen lassen sich gerade nicht mehr verändern.');
        },
        knall(x, y, r) {
          knall(x / 100, y / 100, r, false);
        },
        ruf() {
          bruell();
        },
        tag(d) {
          if (Math.abs(d - g.day) > 0.01) g.day = d;
        },
        zurueck(x, y) {
          g.p.x = x / 100;
          g.p.y = y / 100;
          g.p.vy = 0;
          g.hoch = g.p.y;
          if (Math.abs(g.cx - g.p.x) > 40) {
            g.cx = undefined;
            cam(1);
          }
        },
        portal(x, y) {
          const ende = g.p.x > ENDM, z = { x: x / 100, y: y / 100 };
          g.dort = z.x;
          reist(z, ende);
        },
        // ein Server von früher kennt diese Welt nicht und wirft einen gleich wieder hinaus
        weg: c => Netz.getrennt('mc', c === 1008 && !drin ? 4003 : c),
      }
    );
  }

  /* Nach dem Menü: die letzte Welt im Hintergrund, dazu eine langsame Kamerafahrt */
  function kulisse() {
    ptr = act_ = null;
    const l = welten()[0];
    // schon da: Zurück aus einem Untermenü darf keine andere Welt zeigen
    if (g && g.demo && (!l || l.id === g.id)) return;
    if (!(l && lies(l.id))) frisch('überleben', '');
    g.demo = true;
    g.cx = undefined;
    cam(1);
  }
  return {
    resize,
    draw,
    update,
    show,
    readSkin,
    online: () => !!(g && g.on),
    toene: { ok: () => MCK.ton('xp'), klick: () => MCK.ton('klick') },
    pult: true,
    wohin:
      '<button class="btn" data-act="nz-los" data-w="u">Überleben</button><button class="btn" data-act="nz-los" data-w="k">Kreativ</button>',
    idleInit: kulisse,
    idle(dt) {
      t += dt;
      if (!g || ST.mode === 'over') return;
      /* Jedes Bild gleich viele ganze Bildpunkte weiter, auf schnellen Bildschirmen einen alle paar Bilder. Mal einer
         und mal zwei sieht aus wie Ruckeln */
      g.kd = lerp(g.kd || dt, dt, 0.05);
      const v = 1.6 * T * ST.dpr * g.kd;
      if (!g.kr || v > g.kr * 1.6 || v < g.kr / 1.6) g.kr = v >= 1 ? Math.round(v) : 1 / Math.round(1 / v);
      g.ka = (g.ka || 0) + g.kr + 1e-9;
      const weit = Math.floor(g.ka), N = Math.round(((g.p.x - g.cx) * T + w / 2) * ST.dpr) - weit;
      g.ka -= weit;
      g.cx = g.p.x - (N / ST.dpr - w / 2) / T;
      // die Höhe folgt dem Gelände im Mittel, nicht jeder Stufe
      let m = 0;
      for (let i = -12; i <= 12; i += 3) m += hoehe(Math.round(g.cx) + i) / 9;
      g.cy = lerp(g.cy, m - 2.4, Math.min(1, dt * 0.5));
      MCW.raeume(24);
    },
    menu() {
      umzug();
      const l = welten(), e = l[0], r = S.rec.mc;
      return `<div class="box title"><h2>Meine Kraft</h2><p>Eine endlose Welt mit 41 Landschaften und über 600 Blöcken. Fäll Bäume, verzaubere dein Werkzeug, bau Schaltungen und besiege den Enderdrachen.</p><div class="stack">${e ? `<button class="btn big" data-act="go" data-id="${e.id}"><span>Weiterspielen</span><small translate="no">${esc(txt(e.n) || 'Welt')}</small></button>` : ''}<button class="btn${e ? '' : ' big'}" data-act="neu">Neue Welt</button><button class="btn" data-act="welten">Meine Welten</button></div>${Netz.knopf('mc')}<div class="stack"><button class="btn" data-act="einst">Einstellungen</button></div>${r && r.time < 1e8 ? `<p class="rec">Bestzeit: ${Math.floor(r.time / 60)}:${String(r.time % 60).padStart(2, '0')}</p>` : ''}${ST.touch ? '<p class="keys"><span>Block halten: abbauen. Leeres Feld tippen: setzen.</span></p>' : hint([['WASD', 'laufen, springen'], ['Halten', 'abbauen'], ['Rechtsklick', 'setzen'], ['E', 'Inventar']])}</div>`;
    },
    hud: () =>
      `<div class="tl"><div class="goal" id="mcZiel"><small>Ziel</small><b id="mcGoal"></b></div></div><div class="tr"><div class="dep" id="mcOrt"><span id="mcBio"></span><span>X <b id="mcX">0</b>&ensp;Y <b id="mcY">0</b></span><span>Tiefe <b id="mcDep">0</b></span></div><div id="mcOn"></div></div><div id="mcToast" class="toast" aria-live="polite"></div><div id="mcMsg" class="msg" aria-live="polite"></div>${ST.touch ? '<div class="pad"><button data-hold="l" aria-label="Links"><svg viewBox="0 0 8 8"><path d="M5 1v6H4V6H3V5H2V3h1V2h1V1z"/></svg></button><button data-hold="r" aria-label="Rechts"><svg viewBox="0 0 8 8"><path d="M3 1v6h1V6h1V5h1V3H5V2H4V1z"/></svg></button></div><div class="pad2"><button data-hold="d" aria-label="Runter"><svg viewBox="0 0 8 8"><path d="M1 3h6v1H6v1H5v1H3V5H2V4H1z"/></svg></button><button data-hold="u" aria-label="Springen"><svg viewBox="0 0 8 8"><path d="M1 5h6V4H6V3H5V2H3v1H2v1H1z"/></svg></button></div>' : ''}<div class="bot"><div class="over"><div class="lebl"><div id="mcLuft" role="img" hidden></div><div id="mcHp" role="img"></div></div><span id="mcSel"></span><button class="wb" data-hud="craft">Inventar${ST.touch ? '' : ' <kbd>E</kbd>'}</button></div><div id="mcXp" role="img"><i></i><b></b></div><div id="mcBar"></div></div>`,
    pausen: () =>
      `<button class="btn" data-act="tab" data-i="fort">Fortschritte: ${fertige()} von ${FORT.length}</button><button class="btn" data-act="einst">Einstellungen</button>` +
      (g.on ? '' : '<button class="btn" data-act="sichern">Welt speichern</button>'),
    start() {
      g.demo = false;
      MCK.hoert(g.p);
      MCK.vorab();
      g.crit = [];
      g.cx = undefined;
      cam(1);
      keyb = {};
      toast.l = [];
      bar();
      hearts();
      leisteXp();
      luftleiste();
      anzeige();
      umschau();
      melde();
      zs = zneu();
      if (!g.on && window.Konto) Konto.start('mc');
    },
    act(a, el) {
      const id = el.dataset.id,
        name = () => txt($('wN').value);
      if (a === 'online' || a === 'nz-los') Netz.act('mc', a, el, los);
      if (a === 'go') {
        if (!lies(id)) weltenMenue('Diese Welt lässt sich nicht mehr öffnen.');
        else if (g.frage) frageMenue(id);
        else play();
      }
      if (a === 'neuland' && lies(id)) {
        if (el.dataset.i) alsDownload(id);
        g.frage = false;
        if (store()) play();
        else weltenMenue('Dafür ist im Speicher deines Browsers kein Platz mehr. Lösch erst eine alte Welt.');
      }
      if (a === 'einst') einstellungen('spiel');
      if (a === 'et') einstellungen(el.dataset.i);
      if (a === 'ew') {
        const k = el.dataset.i, an = k === 'arme' ? !skin.schmal : !wahl(k);
        schalter(el, an);
        if (k === 'arme') {
          haeuteNeu(l => l.map(s => (s.id === skinWahl() ? { ...s, s: an ? 1 : 0 } : s)));
          setSkin();
        } else waehle(k, an ? 1 : 0);
        anzeige();
      }
      if (a === 'eskin') {
        waehle('skin', el.dataset.i);
        setSkin();
        einstellungen('skin');
        document.querySelector('.koepfe [aria-pressed="true"]').focus({ preventScroll: true });
      }
      if (a === 'skinweg') {
        const k = skinWahl();
        haeuteNeu(l => l.filter(s => s.id !== k));
        waehle('skin', undefined);
        setSkin();
        einstellungen('skin');
      }
      if (a === 'neu') neuMenue();
      if (a === 'welten') weltenMenue();
      if (a === 'nenne') nenne(id);
      if (a === 'datei') alsDownload(id);
      if (a === 'anlegen') {
        const s = $('wS').value.trim();
        let z;
        if (s) {
          z = /^-?\d{1,10}$/.test(s) ? +s | 0 : [...s].reduce((q, c) => (Math.imul(q, 31) + c.codePointAt(0)) | 0, 7);
        }
        frisch(el.dataset.m, name() || 'Welt', z);
        g.demo = false;
        if (store()) play();
        else neuMenue('Dafür ist im Speicher deines Browsers kein Platz mehr. Lösch erst eine alte Welt.');
      }
      if (a === 'nennen') {
        const n = name(), d = load(ALT + '-' + id);
        if (n && d && lege(ALT + '-' + id, { ...d, n }))
          lege(
            LISTE,
            welten().map(q => (q.id === id ? { ...q, n } : q))
          );
        weltenMenue();
      }
      if (a === 'weg') {
        if (!el.dataset.sure) {
          el.dataset.sure = 1;
          el.textContent = 'Wirklich löschen?';
          return;
        }
        lege(
          LISTE,
          welten().filter(q => q.id !== id)
        );
        try {
          localStorage.removeItem(ALT + '-' + id);
        } catch (e) {}
        kulisse();
        weltenMenue();
      }
      if (a === 'sichern') {
        const ok = store();
        el.textContent = ok ? 'Gespeichert' : 'Speichern ging nicht';
        if (ok) laut('ziel');
      }
      if (a === 'close') zurueck();
      if (a === 'tab') {
        ui.tab = el.dataset.i;
        ui.kat = ui.such = '';
        wieder(el);
      }
      if (a === 'vw') {
        ui.wz = el.dataset.i;
        wieder(el);
      }
      if (a === 'vz') {
        verzaubere(+el.dataset.i);
        wieder(el);
      }
      if (a === 'vweg') {
        schleife();
        wieder(el);
      }
      if (a === 'fr') {
        ui.reiter = +el.dataset.i;
        wieder(el);
      }
      if (a === 'hs') {
        ui.slot = +el.dataset.i;
        g.sel = ui.slot + 1;
        bar();
        wieder(el);
      }
      if (a === 'hi') {
        const n = +el.dataset.n, i = g.hot.indexOf(n);
        if (i >= 0) g.hot[i] = g.hot[ui.slot];
        g.hot[ui.slot] = n;
        g.sel = ui.slot + 1;
        g.dirty = true;
        bar();
        wieder(el);
      }
      if (a === 'mach') {
        mach(+el.dataset.i, !!el.dataset.m);
        wieder(el);
      }
    },
    pickKey(c) {
      if (c === 'KeyE' || c === 'Escape') {
        zurueck();
        return true;
      }
      return false;
    },
    hudAct(a, el) {
      if (a === 'craft') craft();
      if (a === 'slot') {
        g.sel = +el.dataset.i;
        bar();
      }
    },
    hold(k, v) {
      keyb[k] = v;
    },
    down(x, y, e) {
      ptr = { x, y, id: e.pointerId };
      g.zt = t;
      const c = cell(), n = at(c.x, c.y);
      g.pl = null;
      g.kf = 0;
      g.tz = t;
      g.tc = c;
      if (e.button === 2) act_ = nutze(c) ? null : 'place';
      else
        act_ = g.crit.some(
          q =>
            !MOB[q.typ].gesch &&
            Math.abs(q.x - c.x - 0.5) < MOB[q.typ].w + 0.6 &&
            c.y < q.y &&
            c.y + 1 > q.y - MOB[q.typ].h
        )
          ? 'hit'
          : n && !B[n].fl
            ? 'mine'
            : 'place';
      // sofort, ein schneller Klick ist vor dem nächsten Bild schon wieder vorbei
      if (act_ === 'place') place(c);
      if (act_ === 'hit' && strike(c)) g.kf = 0.35;
    },
    move(x, y, e) {
      if (ST.mode !== 'play') return;
      if (e.pointerType === 'touch' && !act_) return;
      if (act_ && ptr && ptr.id !== e.pointerId) return;
      ptr = { x, y, id: e.pointerId };
      g.zt = t;
    },
    up(x, y, e) {
      if (ptr && ptr.id !== e.pointerId) return;
      const c = cell(), kurz = act_ === 'mine' && g.tc && t - g.tz < 0.28 && c && c.x === g.tc.x && c.y === g.tc.y;
      act_ = null;
      if (kurz) nutze(c);
      if (e.pointerType === 'touch') ptr = null;
    },
    wheel(d) {
      g.sel = (g.sel + (wahl('rad') ? -d : d) + 9) % 9;
      bar();
    },
    key(c) {
      const p = g.p, X = Math.floor(p.x + p.f * 0.9), Y = Math.floor(p.y - 0.4);
      if (c === 'KeyE') craft();
      const m = /^Digit([1-9])$/.exec(c);
      if (m) {
        g.sel = +m[1] - 1;
        bar();
      }
      if (c === 'KeyQ') {
        g.pl = null;
        place({ x: X, y: Y });
      }
      if (c === 'KeyR')
        [[X, Y], [X, Y - 1], [Math.floor(p.x), Y], [Math.floor(p.x), Y + 1]].some(([x, y]) => nutze({ x, y }));
    },
    leave() {
      act_ = null;
      keyb = {};
      store();
      melde();
    },
  };
})();
