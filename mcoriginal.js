'use strict';
/* Wofür: zeigt und spielt auf Wunsch die echten Texturen, Klänge, Knöpfe, Schrift und den Himmel von Minecraft, aus dem
   eigenen Spiel oder aus Texturpaketen. Ausgeschaltet sieht und klingt alles wie sonst.
   Bietet: MCO mit zeig (Schalter in den Einstellungen). Legt sich als Weiche vor tex, url und wand in MCB und vor
   Snd.puffer.
   Braucht: klang.js, mcwelt.js, mcbild.js, mcnamen.js und mcpaket.js davor, mcklang.js und mc.js danach. Läuft nur auf
   der Seite. Fehlt die Datei, bleibt es bei unseren eigenen Texturen und Klängen. */
const MCO = (() => {
  const { BILD, KLANG, KLANGDATEI } = MCN,
    KEY = 'was-justus-zockt-original',
    an = { bild: 0, klang: 0, ...load(KEY) },
    O = { an, daten: null, klang: null, pakete: [], fertig: new Map() },
    unser = Snd.puffer;
  /* ---------- Klänge: Nur der fertige Klang wird getauscht, Regler, Entfernung und Hall bleiben ---------- */
  O.schalte = (k, v) => {
    an[k] = v ? 1 : 0;
    lege(KEY, an);
  };
  /* Lautheit: das lauteste Stück von 50 Millisekunden */
  const laut = b => {
    const d = b.getChannelData(0),
      n = Math.max(1, Math.floor(b.sampleRate / 20));
    let m = 0;
    for (let i = 0; i < d.length; i += n) {
      let s = 0;
      for (let j = i; j < Math.min(i + n, d.length); j++) s += d[j] * d[j];
      m = Math.max(m, s / n);
    }
    return Math.sqrt(m);
  };
  /* O.klang: namen(ereignis), hol(name) liefert [Datei, aus einem Paket?]. Originale werden so laut wie
     unser Klang. Klänge aus Paketen behalten ihren Abstand dazu: Wer Explosionen leiser macht, will sie leiser */
  async function klangBereit(gr, wie) {
    const fertig = O.fertig,
      e = KLANG[gr];
    fertig.set(gr, []);
    const ziel = laut(wie),
      l = [],
      lies = async d => new OfflineAudioContext(1, 1, 44100).decodeAudioData(d.slice(0));
    let vergleich = 0;
    for (const n of O.klang.namen(e))
      try {
        const h = O.klang.hol(n);
        if (!h) continue;
        const b = await lies(h[0]);
        if (h[1] && !vergleich) {
          const o = O.klang.original(e);
          vergleich = o ? laut(await lies(o)) : 0;
        }
        let spitze = 0;
        for (let c = 0; c < b.numberOfChannels; c++)
          for (const v of b.getChannelData(c)) spitze = Math.max(spitze, Math.abs(v));
        // nie über volle Höhe, unsere Klänge gehen auch nur bis dahin
        const f = Math.min(8, ziel / ((h[1] && vergleich) || laut(b) || 1), 1 / (spitze || 1));
        for (let c = 0; c < b.numberOfChannels; c++) {
          const d = b.getChannelData(c);
          for (let i = 0; i < d.length; i++) d[i] *= f;
        }
        l.push(b);
      } catch (e) {
        console.warn('klang', n, e.message);
      }
    fertig.set(gr, l);
  }
  Snd.puffer = a => {
    const u = unser(a),
      gr = a[0].replace(/\d+$/, '');
    if (!an.klang || !O.klang || !KLANG[gr]) return u;
    const l = O.fertig.get(gr);
    if (!l) klangBereit(gr, u);
    return l && l.length ? l[Math.floor(Math.random() * l.length)] : u;
  };

  /* ---------- Texturen ---------- */
  const tex = MCB.tex,
    url = MCB.url,
    wand = MCB.wand;
  let bilder = {},
    urls = {},
    waende = {};
  let M = new Map(); // alles zusammen: unten Minecraft, darüber die Pakete, die an sind
  const aktiv = () => O.pakete.filter(p => p.an),
    da = () => !!(O.daten && O.daten.bilder.size) || aktiv().length > 0; // auch ein Paket nur mit Himmel oder Klängen
  function misch() {
    M = new Map();
    // Pakete sind sortiert, das erste gilt zuerst
    for (const q of [O.daten, ...aktiv().reverse()])
      if (q) for (const [n, b] of q.bilder) M.set(n, { b, mass: q.mass && q.mass.get(n) });
    const p = aktiv().filter(q => q.klang),
      o = O.daten && O.daten.klang;
    O.fertig = new Map();
    O.klang =
      !o && !p.length
        ? null
        : {
            namen: e =>
              [...p].reverse().reduce(
                (l, q) => {
                  const x = q.klang.ev[e];
                  return !x ? l : x.statt ? x.l : [...l, ...x.l];
                },
                o ? o.ev[e] || [] : MCP.lang(KLANGDATEI[e]),
              ),
            hol(n) {
              const q = p.find(q => q.klang.r.has(n));
              return q ? [q.klang.r.get(n), true] : o && o.r.has(n) ? [o.r.get(n), false] : null;
            },
            original: e => (o && (o.ev[e] || []).map(n => o.r.get(n)).find(Boolean)) || null,
          };
  }
  const bitmap = n => createImageBitmap(new Blob([M.get(n).b], { type: 'image/png' }));
  const neu = (n = 16) => Object.assign(document.createElement('canvas'), { width: n, height: n }),
    pix = c => c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.width);
  /* Original auf unsere Form bringen: graue einfärben, Stufen und Zäune ausschneiden. Feine Pakete bleiben fein */
  function passend(i, b) {
    const k = Math.max(16, b.width),
      c = neu(k),
      x = c.getContext('2d', { willReadFrequently: true });
    x.imageSmoothingEnabled = false;
    x.drawImage(b, 0, 0, k, k);
    const d = pix(c),
      o = d.data,
      u = pix(tex(i)).data,
      f = /^#(..)(..)(..)/
        .exec(MCW.B[i].c || '#ffffff')
        .slice(1)
        .map(h => parseInt(h, 16)),
      unser = p => u[(((((p / 4 / k) | 0) * 16) / k) | 0) * 64 + (((((p / 4) % k) * 16) / k) | 0) * 4 + 3];
    let bunt = 0,
      n = 0,
      voll = 1,
      loch = 0,
      max = 1;
    for (let p = 0; p < o.length; p += 4) {
      if (o[p + 3] < 20) voll = 0;
      else {
        n++;
        max = Math.max(max, o[p], o[p + 1], o[p + 2]);
        bunt += Math.max(o[p], o[p + 1], o[p + 2]) - Math.min(o[p], o[p + 1], o[p + 2]);
      }
      if (unser(p) < 20) loch = 1;
    }
    /* Diese bekommen ihre Farbe im Original erst im Spiel, auch wenn ein Paket sie schon bunt malt. Nur Wasser war
       früher selbst blau */
    const faerbe =
      /^block\/((oak|spruce|birch|jungle|acacia|dark_oak|mangrove)_leaves|vine|fern|tall_grass_bottom|lily_pad)$/.test(
        BILD[i],
      ) ||
      (bunt < n * 9 && /grass|leaves|vine|water|bush/.test(BILD[i]));
    for (let p = 0; p < o.length; p += 4) {
      if (faerbe) for (let k = 0; k < 3; k++) o[p + k] = Math.min(255, (o[p + k] / max) * f[k] * 1.15);
      if (voll && loch) o[p + 3] = Math.min(o[p + 3], unser(p));
    }
    x.putImageData(d, 0, 0);
    return c;
  }
  /* Der Kristall ist eine eigene Erfindung, dafür gibt es kein Original. Selbst gezeichnet, im Stil der Erze: Splitter
     mit Licht von links oben, im echten Tiefenschiefer. */
  const KRIST = { W: '#effffc', h: '#a6fff1', c: '#4fe3d2', m: '#24b5a8', d: '#127a73', k: '#0a4a4b' },
    ERZ = `...........W....
..........Whm...
..W......Whcm...
.Whm.....hcmd...
.hcmd...hcmdk...
.hcmdk...mdk....
..cmdk....k.....
...mdk..........
....k....W......
........Whm.....
..Wm...Whcmd....
.Whcm..hcmmdk.W.
.hcmdk.hcmdk.Whm
..cmdk..mdk..hcm
...mk....k...cmd
..............dk`.split('\n');
  function kristall(schiefer) {
    const g = schiefer.width,
      c = neu(g),
      x = c.getContext('2d'),
      m = i => Math.round((i * g) / 16);
    x.drawImage(schiefer, 0, 0);
    ERZ.forEach((z, Y) =>
      [...z].forEach(
        (q, X) => q !== '.' && ((x.fillStyle = KRIST[q]), x.fillRect(m(X), m(Y), m(X + 1) - m(X), m(Y + 1) - m(Y))),
      ),
    );
    return c;
  }
  /* Der Block daraus: dicht gewachsene Splitter, jeder mit heller und dunkler Kante */
  function kristallblock() {
    const c = neu(),
      x = c.getContext('2d'),
      P = [[2, 2], [8, 1], [13, 4], [5, 7], [10, 8], [1, 11], [7, 13], [13, 13]],
      T = [2, 3, 2, 3, 3, 2, 2, 3],
      F = 'WhcmdkW'.split(''),
      wer = (a, b) => {
        let n = 0,
          m = 1e9;
        P.forEach(([X, Y], i) => {
          // schräg gestreckt, am Rand geht es nahtlos weiter
          for (const u of [-16, 0, 16])
            for (const v of [-16, 0, 16]) {
              const p = a - X - u,
                q = b - Y - v,
                e = Math.max(Math.abs(p + q) * 0.75, Math.abs(p - q) * 0.42 + 0.3 * Math.abs(p + q));
              if (e < m) ((m = e), (n = i));
            }
        });
        return n;
      };
    for (let Y = 0; Y < 16; Y++)
      for (let X = 0; X < 16; X++) {
        // jeder Splitter läuft von links oben hell nach rechts unten dunkel, nur die Spitzen blitzen
        const n = wer(X, Y),
          oben = wer(X, Y - 1) !== n,
          links = wer(X - 1, Y) !== n,
          unten = wer(X, Y + 1) !== n || wer(X + 1, Y) !== n,
          tief = wer(X - 2, Y - 2) === n && wer(X - 1, Y - 2) === n ? 1 : 0;
        const ton = Math.min(4, 2 + tief + (unten && !oben ? 1 : 0) - (oben && n % 2 ? 1 : 0));
        x.fillStyle = KRIST['Whcmd'[oben && links ? (n % 3 ? 1 : 0) : ton]];
        x.fillRect(X, Y, 1, 1);
      }
    return c;
  }
  async function bereite() {
    const l = {},
      jeBild = {};
    for (const [i, n] of Object.entries(BILD)) if (M.has(n)) (jeBild[n] ||= []).push(i);
    for (const [n, g] of Object.entries(jeBild))
      try {
        const q = await bitmap(n);
        for (const i of g) l[i] = passend(+i, q);
        q.close();
        /* Teilen sich mehrere Blöcke oder Zustände (an, aus) ein Bild, behält der erste das Original, die anderen
           unseres. Gibt es denselben Block in mehreren Zuständen, bleiben alle bei unserem */
        const gleich = {};
        if (g.length > 1) for (const i of g) (gleich[l[i].toDataURL()] ||= []).push(i);
        for (const e of Object.values(gleich)) {
          if (new Set(e.map(i => tex(+i).toDataURL())).size < 2) continue;
          const w = e.map(i => MCW.B[i].n);
          let erster = 0;
          e.forEach((i, k) => {
            if (w.indexOf(w[k]) !== w.lastIndexOf(w[k]) || erster++) delete l[i];
          });
        }
      } catch (e) {
        console.warn(n, e.message);
      }
    const zahl = Object.keys(l).length;
    if (l[MCW.ID.schiefer]) l[MCW.ID.kristall] = kristall(l[MCW.ID.schiefer]);
    l[MCW.ID.kristallb] = kristallblock();
    bilder = l;
    urls = {};
    waende = {};
    return zahl;
  }
  const hat = n => O.an.bild && bilder[n];
  MCB.tex = n => hat(n) || tex(n);
  MCB.url = n => (hat(n) ? (urls[n] ||= bilder[n].toDataURL()) : url(n));
  MCB.wand = n => {
    if (!hat(n)) return wand(n);
    if (waende[n]) return waende[n];
    const g = bilder[n].width,
      c = neu(g),
      x = c.getContext('2d');
    x.drawImage(bilder[n], 0, 0);
    x.fillStyle = 'rgba(14,7,10,0.62)';
    x.fillRect(0, 0, g, g);
    return (waende[n] = c);
  };

  /* ---------- Himmel ---------- */
  /* Sonne, Mond und Ende gelten einzeln vom obersten Paket, das sie hat, die großen Bilder alle vom selben */
  let H = null,
    phase = 0,
    alterTag = 0;
  async function himmelAn() {
    const l = [...aktiv(), O.daten].filter(q => q && q.himmel).map(q => q.himmel),
      n = { b: {}, lagen: (l.find(h => h.lagen.length) || { lagen: [] }).lagen };
    const lade = async (k, h) => {
      try {
        n.b[k] = await createImageBitmap(new Blob([h.b.get(k)]));
      } catch (e) {
        console.warn('himmel', k, e.message);
      }
    };
    for (const k of ['sonne', 'ende', ...Array.from({ length: 8 }, (_, i) => 'mond' + i)]) {
      const h = l.find(h => h.b.has(k));
      if (h) await lade(k, h);
    }
    const q = l.find(h => h.lagen.length);
    for (const k of new Set(n.lagen.map(l => l.n))) await lade(k, q);
    n.lagen = n.lagen.filter(l => n.b[l.n]);
    n.da = Object.keys(n.b).length > 0;
    const alt = H;
    H = n;
    if (alt) Object.values(alt.b).forEach(b => b.close());
  }
  /* Wie stark eine Lage zu dieser Uhrzeit (in Minuten) zu sehen ist */
  const staerke = (z, m) => {
    if (!z) return 1;
    const [ein, voll, aus, weg] = z,
      seit = (a, b) => (b - a + 1440) % 1440,
      da = seit(ein, m);
    if (da < seit(ein, voll)) return da / seit(ein, voll);
    if (da <= seit(ein, aus)) return 1;
    return da < seit(ein, weg) ? 1 - seit(aus, m) / Math.max(1, seit(aus, weg)) : 0;
  };
  MCB.himmel = (c, { w, hz, tag, cx }) => {
    if (!H || !H.da || !O.an.bild) return null;
    if (tag < alterTag - 0.5) phase = (phase + 1) % 8;
    alterTag = tag;
    c.save();
    c.imageSmoothingEnabled = true;
    const m = (tag * 1440 + 360) % 1440,
      hoch = Math.max(120, hz); // der Tag beginnt um 6 Uhr
    for (const l of H.lagen) {
      const a = staerke(l.zeit, m),
        b = H.b[l.n],
        br = (b.width * hoch * 1.2) / b.height;
      if (a <= 0) continue;
      c.globalAlpha = a;
      c.globalCompositeOperation = l.art;
      // 50 der 60 Prozent liegen über dem Horizont
      const x = (cx * 0.05 + (l.dreh ? tag * l.tempo * br : 0)) % br;
      for (let X = -(x < 0 ? x + br : x); X < w; X += br) c.drawImage(b, X, 0, br + 0.5, hoch * 1.2);
    }
    c.restore();
    const scheibe = (b, x, y, s) => {
      if (!b) return false;
      c.save();
      c.imageSmoothingEnabled = b.width > 64;
      c.globalCompositeOperation = 'lighter'; // schwarz ist im Original durchsichtig
      c.drawImage(b, x - s / 2, y - s / 2, s, s);
      c.restore();
      return true;
    };
    return {
      lagen: H.lagen.length > 0,
      sonne: (x, y, q) => scheibe(H.b.sonne, x, y, q * 4),
      mond: (x, y, q) => scheibe(H.b['mond' + phase] || H.b.mond0, x, y, q * 2.8),
    };
  };
  MCB.himmel.ende = (c, w, h, cx, cy) => {
    if (!H || !H.b.ende || !O.an.bild) return false;
    const b = H.b.ende,
      g = 256,
      u = v => ((v % g) + g) % g;
    c.save();
    c.imageSmoothingEnabled = b.width > 128;
    for (let x = -u(cx * 0.1); x < w; x += g) for (let y = -u(cy * 0.1); y < h; y += g) c.drawImage(b, x, y, g, g);
    c.fillStyle = 'rgba(0,0,0,0.84)'; // so dunkel zeichnet es das Original
    c.fillRect(0, 0, w, h);
    c.restore();
    return true;
  };

  /* ---------- Knöpfe, Regler, Felder und Schrift ---------- */
  /* Gilt nur für die Welt mc. */
  const stil = document.createElement('style');
  document.documentElement.append(stil);
  let schriftDa = null,
    ttfDa = null;
  async function oberflaeche() {
    const teil = n => {
      const e = M.get((n.startsWith('gui/') ? '' : 'gui/sprites/') + n);
      if (!e) return null;
      const a = new Uint8Array(e.b);
      let s = '';
      for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192));
      return { url: `url(data:image/png;base64,${btoa(s)})`, ...(e.mass || { rand: [1, 1, 1, 1], f: 1 }) };
    };
    const w = ":root[data-orig][data-w='mc']",
      K = ':is(.btn, #worlds button, .seg button, .wb, #sys button, .tog, .rc, .adv li)',
      B = teil('widget/button'),
      H = teil('widget/button_highlighted') || B,
      X = teil('widget/button_disabled') || B,
      R = teil('widget/slider'),
      G = teil('widget/slider_handle'),
      F = teil('container/slot'),
      Q = teil('popup/background'),
      I = teil('widget/text_field'),
      // ein Pixel der Oberfläche ist hier zwei Pixel groß, wie fein das Bild auch ist
      rahmen = q =>
        `border: 0 solid transparent; box-shadow: none; image-rendering: pixelated; border-image: ${q.url} ` +
        `${q.rand.map(v => v * q.f).join(' ')} fill / ${q.rand.map(v => v * 2 + 'px').join(' ')} / 0 repeat stretch;`;
    /* Dunkle Fenster brauchen helle Schrift und umgekehrt, das entscheidet ihre Mitte */
    const mitte = async n => {
      const q = await bitmap(n),
        c = neu(1),
        x = c.getContext('2d');
      x.drawImage(q, q.width / 4, q.height / 3, q.width / 2, q.height / 3, 0, 0, 1, 1);
      q.close();
      const [r, g, b, a] = x.getImageData(0, 0, 1, 1).data;
      return [a < 128 || r * 0.3 + g * 0.6 + b * 0.1 < 128, a < 200];
    };
    let css = '';
    if (B)
      css += `${w} ${K} { background: none; outline: 0; ${rahmen(B)} }
${w} ${K}:is(.big, [aria-pressed='true']:not(.tog), :hover:not(:disabled), :focus-visible) {
   background: none; outline: 0; ${rahmen(H)} }
${w} ${K}:disabled { ${rahmen(X)} filter: none; opacity: 1; color: #a0a0a0; }
${w} .einst .tog b, ${w} .einst .tog[aria-pressed='true'] b { background: none; color: #ff7c6b; }
${w} .einst .tog[aria-pressed='true'] b { color: #80ff20; }
${w} :is(.rc, .adv li), ${w} .adv .ok {
   background: none; box-shadow: none; color: #fff; text-shadow: 2px 2px 0 #3f3f3f; }
${w} .rn i { color: #ff9a9a; } ${w} .rn i.ok { color: #9dff7a; }
`;
    if (R && G)
      css +=
        ['::-webkit-slider-runnable-track', '::-moz-range-track']
          .map(s => `${w} input[type='range']${s} { background: none; height: 40px; ${rahmen(R)} }`)
          .join('\n') +
        ['::-webkit-slider-thumb', '::-moz-range-thumb']
          .map(
            s =>
              `${w} input[type='range']${s} {
  background: none; width: 16px; height: 40px; margin: 0; border-radius: 0; ${rahmen(G)} }`,
          )
          .join('\n');
    const fenster = async (q, bild, P) => {
      const [dunkel, durchsichtig] = await mitte(bild),
        [text, titel, leise, wert, warn] = dunkel
          ? ['#e0e0e0', '#ffffff', '#a8a8a8', '#55ffff', '#ff7c7c']
          : ['#3f3f3f', '#2b2b2b', '#555555', '#006a6a', '#a01414'];
      css += `${P} { background: ${durchsichtig ? '#000c' : 'none'}; color: ${text}; text-shadow: none; ${rahmen(q)} }
${P} :is(h2, h3, dd, .rang b) { color: ${titel}; }
${P} :is(.klein, .wer span, .werte dt, #eListe small, dt, .nzh) { color: ${leise}; }
${P} :is(.werte small, .ekopf b, .rang .p1 b, a:not(.btn), summary) { color: ${wert}; }
${P} h2 span { color: ${dunkel ? '#ffff55' : '#7a5a00'}; }
${P} .nzm { color: ${warn}; }
${P} #eListe i {
   background: linear-gradient(90deg, #17a89a var(--p), ${dunkel ? '#ffffff22' : '#00000022'} var(--p)); }
${P} dl div { border-color: ${dunkel ? '#ffffff2e' : '#0000002e'}; }
`;
    };
    if (Q) await fenster(Q, 'gui/sprites/popup/background', `${w} :is(.panel, .box:not(.title, .craft), .toast)`);
    const Z = teil('gui/fenster');
    // das Inventar hat im Original ein eigenes Fenster
    if (Z) await fenster(Z, 'gui/fenster', `${w} .box.craft`);
    else if (Q) await fenster(Q, 'gui/sprites/popup/background', `${w} .box.craft`);

    /* Leiste, Herzen, Luft und Erfahrung. Die Leiste ist im Original 182 Pixel breit, hier das Drei- oder Zweifache */
    const L = teil('hud/hotbar'),
      A = teil('hud/hotbar_selection'),
      leer = teil('hud/heart/container'),
      ganz = teil('hud/heart/full'),
      halb = teil('hud/heart/half'),
      luft = teil('hud/air'),
      xp0 = teil('hud/experience_bar_background'),
      xp1 = teil('hud/experience_bar_progress'),
      voll = q => `background: ${q.url} 0 0 / 100% 100% no-repeat; image-rendering: pixelated;`,
      sm = '@media (max-width: 620px)';
    css += `${w} .bot { width: 546px; max-width: calc(100% - 8px); }\n${sm} { ${w} .bot { width: 364px; } }\n`;
    if (L && A)
      css += `${w} #mcBar { ${voll(L)} padding: 0 0.55%; aspect-ratio: 182 / 22; align-items: center; }
${w} #mcBar button { background: none; box-shadow: none; }
${w} #mcBar .on { outline: 0; isolation: isolate; }
${w} #mcBar .on::before {
   content: ''; position: absolute; z-index: -1; inset: -10% -10% -5%; pointer-events: none; ${voll(A)} }
`;
    if (leer && ganz && halb)
      css += `${w} #mcHp { gap: 0; }
${w} #mcHp svg { width: 27px; height: 27px; margin-right: -3px; filter: none; ${voll(leer)} }
${w} #mcHp svg > * { display: none; }
${w} #mcHp svg:has(> path:nth-child(2)) { background: ${ganz.url} 0 0 / 100% 100%, ${leer.url} 0 0 / 100% 100%; }
${w} #mcHp svg:has(> path:nth-child(2)[d^='M1 0h3v8']) {
   background: ${halb.url} 0 0 / 100% 100%, ${leer.url} 0 0 / 100% 100%; }
${sm} { ${w} #mcHp svg { width: 18px; height: 18px; margin-right: -2px; } }
`;
    if (luft)
      css += `${w} #mcLuft { gap: 0; }
${w} #mcLuft svg { width: 27px; height: 27px; margin-right: -3px; filter: none; ${voll(luft)} }
${w} #mcLuft svg > * { display: none; }
${sm} { ${w} #mcLuft svg { width: 18px; height: 18px; margin-right: -2px; } }
`;
    if (xp0 && xp1)
      css += `${w} #mcXp { height: 15px; border: 0; ${voll(xp0)} }
${w} #mcXp i { box-shadow: none; background: ${xp1.url} 0 0 / 546px 100% no-repeat; image-rendering: pixelated; }
${sm} { ${w} #mcXp { height: 10px; } ${w} #mcXp i { background-size: 364px 100%; } }
`;
    if (I)
      css += `${w} :is(.box, .panel) :is(
  input:not([type='range'], [type='file'], [type='checkbox'], [type='radio']), select
),
${w} .wl li { background: none; color: #fff; ${rahmen(I)} }
${w} option { background: #000; }
`;
    if (F) css += `${w} :is(.slot, .it) { background: none; ${rahmen(F)} }\n`;
    /* Die Pakete bringen oft nur neue Buchstabenbilder mit, wo was steht, sagt dann Minecraft. Ohne beides gilt die
       übliche Aufteilung von ascii.png */
    const q = [],
      ascii = {
        n: 'font/ascii',
        height: 8,
        ascent: 7,
        chars: Array.from({ length: 16 }, (_, z) =>
          z === 8
            ? 'ÇüéâäàåçêëèïîìÄÅ'
            : z === 9
              ? 'ÉæÆôöòûùÿÖÜø£Ø×ƒ'
              : z > 1 && z < 8
                ? String.fromCharCode(...Array.from({ length: 16 }, (_, s) => z * 16 + s))
                : '\0'.repeat(16),
        ),
      };
    for (const p of [...aktiv().flatMap(p => p.schrift), ...((O.daten && O.daten.schrift) || []), ascii])
      if (M.has(p.n)) q.push({ ...p, b: await bitmap(p.n) });
    if (schriftDa) document.fonts.delete(schriftDa);
    schriftDa = null;
    if (q.length)
      try {
        schriftDa = await new FontFace('McOriginal', MCP.schriftAus(q)).load();
        document.fonts.add(schriftDa);
      } catch (e) {
        console.warn('schrift', e.message);
      }
    /* Es gilt das oberste Paket mit einer Schrift. Bringt es eine TrueType-Datei mit, kommt sie zuerst, was ihr fehlt,
       aus den Pixelbildern. 24 Pixel sind 12 Bildpunkte des Originals */
    if (ttfDa) document.fonts.delete(ttfDa);
    ttfDa = null;
    const wer = aktiv().find(p => p.ttf || [...p.bilder.keys()].some(n => n.startsWith('font/')));
    if (wer && wer.ttf)
      try {
        ttfDa = await new FontFace('McPaket', wer.ttf.b, { sizeAdjust: `${(wer.ttf.size / 12) * 100}%` }).load();
        document.fonts.add(ttfDa);
      } catch (e) {
        console.warn('schrift-paket', e.message);
      }
    const fam = [ttfDa && "'McPaket'", schriftDa && "'McOriginal'", "'Jersey 10', monospace"]
      .filter(Boolean)
      .join(', ');
    if (schriftDa || ttfDa)
      css += `${w} { --head: ${fam}; --body: ${fam}; }
${w} :is(.btn, .btn.big, .seg button, .einst .tog, .box p, #menu, #hud) {
   font-size: 24px; line-height: 1.25; letter-spacing: 0; }
${w} :is(.box.title h2) { font-family: ${fam}; font-size: 72px; }
${w} .box h2 { font-size: 36px; }
${w} #worlds button { font-size: 24px; padding-inline: 8px; gap: 6px; }
${w} .box.title h2 { font-size: 72px; }
${w} .einst .tog small { font-size: 18px; }
${w} .einst .tog b { flex: none; padding-inline: 4px; }
@media (max-width: 600px) {
  ${w} #worlds button { font-size: 18px; padding-inline: 2px; }
  ${w} .einst .tog { padding-inline: 10px; }
}
`;
    stil.textContent = css;
  }
  /* Die Seite folgt demselben Schalter: Hintergründe aus Erde, Stein und Tiefenschiefer liegen als Variablen am html */
  const W = document.documentElement,
    unsere = {},
    SEITE = ['earth', 'stone', 'slate', 'plank', 'turf'];
  const merkeUnsere = () => SEITE.forEach(k => (unsere[k] = W.style.getPropertyValue('--t-' + k)));
  let grund = null; // alte Pakete bringen einen eigenen Menühintergrund mit
  function uiAn() {
    const an = da() && !!O.an.bild;
    W.toggleAttribute('data-orig', an);
    // auch das Bild auf dem Reiter Minecraft: Gras, wie man es kennt
    if (an) W.style.setProperty('--t-reiter', `url(${MCB.tex(369).toDataURL()})`);
    if (!unsere.earth) return; // die Welt mc war noch nicht offen
    const dunkel = (n, a) => {
        const b = MCB.tex(n),
          c = neu(b.width),
          x = c.getContext('2d');
        x.drawImage(b, 0, 0);
        x.fillStyle = `rgba(12,9,8,${a})`;
        x.fillRect(0, 0, c.width, c.width);
        return `url(${c.toDataURL()})`;
      },
      T = an
        ? {
            earth: grund || dunkel(2, 0.62),
            stone: dunkel(3, 0),
            slate: dunkel(4, 0.5),
            plank: dunkel(7, 0),
            turf: dunkel(1, 0),
          }
        : unsere;
    for (const k in T) W.style.setProperty('--t-' + k, T[k]);
  }
  const start = MCB.start;
  MCB.start = () => {
    start();
    merkeUnsere();
    uiAn();
  };

  /* Wo Minecraft liegt, je System und Launcher, und wie man den Ort im Auswahlfenster einfügt */
  const SYSTEM =
      /Android|iPhone|iPad|Mobile|CrOS/.test(navigator.userAgent) ||
      (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
        ? null
        : /Windows/.test(navigator.userAgent)
          ? 'win'
          : /Mac/.test(navigator.userAgent)
            ? 'mac'
            : 'linux',
    ORT = {
      win: [
        ['Minecraft Launcher', '%APPDATA%\\.minecraft'],
        ['ATLauncher', '%APPDATA%\\ATLauncher'],
        ['Prism Launcher', '%APPDATA%\\PrismLauncher'],
      ],
      mac: [
        ['Minecraft Launcher', '~/Library/Application Support/minecraft'],
        ['Prism Launcher', '~/Library/Application Support/PrismLauncher'],
      ],
      linux: [
        ['Minecraft Launcher', '~/.minecraft'],
        ['ATLauncher', '~/.local/share/atlauncher'],
        ['Prism Launcher', '~/.local/share/PrismLauncher'],
      ],
    }[SYSTEM],
    EINFUEGEN = {
      win: 'Klick im Fenster oben in die Adresszeile, füg den Ort mit Strg + V ein und drück die Eingabetaste.',
      mac: 'Drück im Fenster ⌘ + Umschalt + G, füg den Ort mit ⌘ + V ein und drück die Eingabetaste.',
      linux: 'Drück im Fenster Strg + L, füg den Ort mit Strg + V ein und drück die Eingabetaste.',
    }[SYSTEM];
  const HINWEIS = SYSTEM
    ? 'Wenn du Minecraft (Java Edition) hast, kannst du hier mit seinen Texturen und Klängen spielen.'
    : 'Die Texturen aus deinem Minecraft holst du am Computer. Texturpakete gehen auch hier.';
  let text = HINWEIS,
    zahl = 0;
  const setz = (id, t) => {
    const e = document.getElementById(id);
    if (e) e.textContent = t;
  };
  const sag = t => setz('origT', (text = t)),
    // auf die Seite gezogen geht es auch ohne offenes Fenster
    psag = t => (document.getElementById('pk') ? setz('origP', t) : sag(t));
  /* Nach jeder Änderung an Minecraft oder den Paketen. Eine nach der anderen, sonst überholen sie sich */
  let reihe = Promise.resolve(),
    wartet = 0;
  const anwenden = () =>
    ++wartet &&
    (reihe = reihe.then(async () => {
      if (--wartet) return; // gleich kommt die nächste Änderung, dann reicht einmal
      misch();
      grund = null;
      if (M.has('gui/options_background')) {
        const q = await bitmap('gui/options_background'),
          c = neu(q.width),
          x = c.getContext('2d');
        x.drawImage(q, 0, 0);
        x.fillStyle = 'rgba(0,0,0,0.7)'; // so dunkel zeichnet es das alte Minecraft
        x.fillRect(0, 0, c.width, c.width);
        q.close();
        grund = `url(${c.toDataURL()})`;
      }
      zahl = await bereite();
      await himmelAn();
      await oberflaeche();
      uiAn();
      zeig();
    }));
  async function nimm(z) {
    O.daten = z;
    await anwenden();
    text = `Minecraft ${z.version}: ${zahl} Texturen, ${z.klang ? z.klang.r.size : 0} Klänge`;
    zeig();
    if (document.getElementById('pk')) setz('origP', text);
  }
  async function los(hol) {
    try {
      const z = await hol();
      if (!z.bilder.size && !z.klang) throw Error('Darin war nichts zu finden.');
      // nur eins von beiden gewählt: Das andere bleibt, wie es war
      if (O.daten && !z.klang) z.klang = O.daten.klang;
      if (O.daten && !z.bilder.size) Object.assign(z, O.daten, { klang: z.klang });
      await MCP.merke(z);
      if (z.bilder.size) O.schalte('bild', 1);
      if (z.klang) O.schalte('klang', 1);
      await nimm(z);
    } catch (e) {
      psag(`Ging nicht: ${e.message}`);
    }
  }
  /* Texturpakete: Das zuletzt eingeschaltete liegt oben und gilt zuerst */
  const HOECHST = 12,
    sichern = () =>
      MCP.merkePakete(O.pakete).catch(() => psag('Speichern ging nicht, nach dem Neuladen sind die Pakete weg.'));
  async function paket(quelle) {
    const kurz = quelle.name.replace(/§./g, '').slice(0, 40);
    try {
      psag(`Lese ${kurz} …`);
      const p = await MCP.ausPaket(quelle, Object.values(BILD), v => psag(`Lese ${kurz} … ${Math.round(v * 100)} %`));
      const l = [{ ...p, an: true }, ...O.pakete.filter(q => q.name !== p.name)];
      if (l.length > HOECHST) throw Error(`Es gehen höchstens ${HOECHST} Pakete, entfern erst eins.`);
      O.pakete = l;
      if (p.bilder.size || p.himmel || p.ttf) O.schalte('bild', 1);
      if (p.klang) O.schalte('klang', 1);
      await sichern();
      await anwenden();
      psag(`${p.name} geladen.`);
    } catch (e) {
      psag(`${kurz} ging nicht: ${e.message}`);
    }
  }
  async function mcWeg() {
    try {
      await MCP.weg();
    } catch (e) {
      return psag(`Ging nicht: ${e.message}`);
    }
    O.daten = null;
    text = HINWEIS;
    await anwenden();
    psag(HINWEIS);
  }
  const pakete = async l => {
    for (const q of l) await paket(q);
  };
  /* ---------- Texturpakete wählen, wie im Original: links, was da ist, rechts, was gilt, oben zuerst ---------- */
  const PFEIL = {
      rein: 'M2 1h1v1h1v1h1v2H4v1H3v1H2z',
      raus: 'M5 1v6H4V6H3V5H2V3h1V2h1V1z',
      hoch: 'M3 2h2v1h1v1h1v2H1V4h1V3h1z',
      runter: 'M1 2h6v2H6v1H5v1H3V5H2V4H1z',
    },
    pfeil = k => `<svg viewBox="0 0 8 8" aria-hidden="true"><path d="${PFEIL[k]}"/></svg>`;
  let bildAdressen = new Map();
  const iconVon = p => {
    if (!bildAdressen.has(p))
      bildAdressen.set(p, p.icon ? URL.createObjectURL(new Blob([p.icon], { type: 'image/png' })) : MCB.url(3));
    return bildAdressen.get(p);
  };
  const inhalt = p =>
    [
      p.fein && `${p.fein} × ${p.fein}`,
      !p.fein && [...p.bilder.keys()].some(n => /^gui/.test(n)) && 'Oberfläche',
      p.klang && p.klang.r.size && `${p.klang.r.size} Klänge`,
      p.himmel && 'Himmel',
      (p.ttf || p.schrift.length || [...p.bilder.keys()].some(n => /^font/.test(n))) && 'Schrift',
    ]
      .filter(Boolean)
      .join(', ');
  function karte(p, i, n) {
    const e = document.createElement('li'),
      auf = p.an
        ? [['raus', 'ausschalten'], i && ['hoch', 'nach oben'], i < n - 1 && ['runter', 'nach unten']]
        : [
            ['rein', 'einschalten'],
            ['weg', 'entfernen'],
          ];
    e.innerHTML = `<img alt=""><div><b></b><small></small><small></small></div><div class="pkk">${auf
      .filter(Boolean)
      .map(([k, t]) => `<button class="btn" data-k="${k}">${PFEIL[k] ? pfeil(k) : '×'}</button>`)
      .join('')}</div>`;
    e.querySelector('img').src = iconVon(p);
    e.querySelector('b').textContent = p.name;
    const [a, b] = e.querySelectorAll('small');
    a.textContent = p.text || '';
    b.textContent = inhalt(p);
    auf.filter(Boolean).forEach(([k, t]) => {
      const q = e.querySelector(`[data-k=${k}]`);
      q.setAttribute('aria-label', `${p.name} ${t}`);
      q.title = t;
      q.onclick = () => aendere(p, k);
    });
    e.dataset.name = p.name;
    return e;
  }
  async function aendere(p, k) {
    const l = O.pakete,
      an = aktiv(),
      i = an.indexOf(p),
      rest = l.filter(q => q !== p);
    if (k === 'rein') {
      p.an = true;
      O.pakete = [p, ...rest];
      O.schalte('bild', 1);
      if (p.klang) O.schalte('klang', 1);
    }
    if (k === 'raus') p.an = false;
    if (k === 'hoch' || k === 'runter') {
      const j = i + (k === 'hoch' ? -1 : 1);
      if (!an[j]) return;
      [an[i], an[j]] = [an[j], an[i]];
      O.pakete = [...an, ...l.filter(q => !q.an)];
    }
    if (k === 'weg') O.pakete = rest;
    zeichne([p.name, k]);
    await sichern();
    await anwenden();
  }
  function zeichne(wer) {
    const d = document.getElementById('pk');
    if (!d) return;
    // die Knöpfe entstehen neu, der Fokus soll beim selben Paket bleiben
    const f = document.activeElement,
      li = f && f.closest('#pk li');
    wer ||= li && [li.dataset.name, f.dataset.k];
    const [aus, an] = d.querySelectorAll('ul'),
      A = aktiv(),
      da_ = O.pakete.filter(p => !p.an);
    aus.replaceChildren(...da_.map(p => karte(p)));
    if (!da_.length)
      aus.innerHTML = '<li class="leer">Zieh Texturpakete (.zip) auf die Seite oder lade sie unten.</li>';
    const unten = document.createElement('li');
    unten.className = 'fest';
    unten.innerHTML = '<img alt=""><div><b></b><small>Liegt immer ganz unten.</small></div>';
    if (O.daten) {
      unten.insertAdjacentHTML('beforeend', '<div class="pkk"><button class="btn" title="entfernen">×</button></div>');
      const b = unten.querySelector('button');
      b.setAttribute('aria-label', 'Minecraft-Dateien entfernen');
      b.onclick = mcWeg;
    }
    const M_ = d.querySelector('.pkm');
    if (M_) M_.hidden = !!(O.daten && O.daten.klang && O.daten.bilder.size);
    unten.querySelector('img').src = MCB.url(1);
    unten.querySelector('b').textContent =
      O.daten && O.daten.bilder.size ? 'Minecraft ' + O.daten.version : 'Unsere Texturen';
    an.replaceChildren(...A.map((p, i) => karte(p, i, A.length)), unten);
    if (!wer) return;
    const e = [...d.querySelectorAll('li')].find(e => e.dataset.name === wer[0]);
    ((e && (e.querySelector(`[data-k=${wer[1]}]`) || e.querySelector('button'))) || d.querySelector('.pkf')).focus({
      preventScroll: true,
    });
  }
  /* Unsere eigenen Texturen als Paket für das echte Minecraft, ab 1.21. Gemalt wird immer mit unserem tex, nie mit
     geladenen Bildern. Manche malen wir als Form, wo Minecraft eine ganze Seite braucht, die bleiben draußen */
  const FORM = [
      'repeater', 'daylight_detector_side', 'composter_side', 'lectern_front', 'cauldron_side', 'pale_moss_carpet',
      'chorus_plant', 'chorus_flower', 'dragon_egg', 'bamboo_stalk',
    ],
    // färbt Minecraft selbst ein, also grau
    GRAU =
      /^block\/((oak|spruce|birch|jungle|acacia|dark_oak|mangrove)_leaves|vine|fern|(short|tall)_grass.*|lily_pad|water_still)$/;
  async function eigenesPaket() {
    const alles = new Map(),
      text = t => new TextEncoder().encode(t),
      lege = async (n, c) => alles.set(n, new Uint8Array(await MCP.png(c)));
    alles.set('pack.mcmeta', text(JSON.stringify({
      pack: {
        description: SPRACHE.t('Die Texturen aus Meine Kraft'), pack_format: 34, supported_formats: [34, 9999],
        min_format: 34, max_format: 9999,
      },
    })));
    const gross = neu(64), gx = gross.getContext('2d');
    gx.imageSmoothingEnabled = false;
    gx.drawImage(tex(1), 0, 0, 64, 64);
    await lege('pack.png', gross);
    for (const [i, n] of Object.entries(BILD)) {
      const ort = `assets/minecraft/textures/${n}.png`;
      if (alles.has(ort) || FORM.includes(n.slice(6))) continue;
      const c = neu(), x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(tex(+i), 0, 0);
      if (GRAU.test(n)) {
        const d = pix(c), o = d.data, hell = p => Math.max(o[p], o[p + 1], o[p + 2]);
        let max = 1;
        for (let p = 0; p < o.length; p += 4) if (o[p + 3]) max = Math.max(max, hell(p));
        for (let p = 0; p < o.length; p += 4) o[p] = o[p + 1] = o[p + 2] = (hell(p) / max) * 215;
        x.putImageData(d, 0, 0);
      }
      await lege(ort, c);
    }
    // sonst läge der grüne Rand aus dem Original über unserem Gras
    await lege('assets/minecraft/textures/block/grass_block_side_overlay.png', neu());
    return MCP.packe(alles);
  }
  O.eigenesPaket = eigenesPaket;
  async function speichere() {
    const u = URL.createObjectURL(await eigenesPaket()), a = document.createElement('a');
    a.href = u;
    a.download = 'Meine-Kraft.zip';
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 4000);
    psag('Gespeichert. Leg die Datei in den Ordner „resourcepacks“ von Minecraft.');
  }
  function browser() {
    const m = document.getElementById('menu'),
      alt = [...m.children],
      d = document.createElement('div');
    d.className = 'box wide';
    d.id = 'pk';
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-label', 'Texturpakete');
    d.innerHTML =
      '<h2>Texturpakete</h2>' +
      (SYSTEM
        ? '<div class="pkm"><h3>Texturen und Klänge aus deinem Minecraft</h3><div class="pko">' +
          `<select id="origL" aria-label="Launcher">${ORT.map((o, i) => `<option value="${i}">${o[0]}</option>`).join('')}</select>` +
          '<button class="btn big" id="origM">Minecraft-Ordner wählen</button></div>' +
          '<input type="file" id="origA" webkitdirectory hidden><ol><li><span>Der Knopf kopiert diesen Ort:</span> <code></code></li>' +
          `<li>${EINFUEGEN}</li><li>Bestätige die Auswahl. Der Browser nennt das vielleicht „hochladen“, die Dateien bleiben aber bei dir.</li></ol></div>`
        : '') +
      '<div class="pks"><section><h3>Verfügbar</h3><ul></ul></section>' +
      '<section><h3>Ausgewählt</h3><ul></ul></section></div><p id="origP" aria-live="polite"></p>' +
      '<div class="pkz"><label class="btn file">Paket hinzufügen<input type="file" id="origZ" accept=".zip" multiple></label>' +
      '<button class="btn" id="origS">Unsere Texturen als Paket</button>' +
      '<button class="btn big pkf">Fertig</button></div>';
    alt.forEach(e => (e.hidden = true));
    m.append(d);
    const zu = () => {
      d.remove();
      alt.forEach(e => (e.hidden = false));
      zeig();
      const k = document.getElementById('origB');
      if (k) k.focus({ preventScroll: true });
    };
    d.querySelector('.pkf').onclick = zu;
    d.querySelector('#origS').onclick = speichere;
    d.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      e.preventDefault();
      zu();
    });
    if (SYSTEM) {
      const w = d.querySelector('#origL'),
        a = d.querySelector('#origA'),
        ort = () => ORT[w.value][1];
      (w.onchange = () => (d.querySelector('code').textContent = ort()))();
      d.querySelector('#origM').onclick = async () => {
        // erst kopieren, dann öffnen: Danach gehört der Fokus dem Fenster. Ohne Zwischenablage steht der Ort auch da
        await navigator.clipboard?.writeText(ort()).catch(() => {});
        a.click();
      };
      a.onchange = async () => {
        const l = [...a.files];
        a.value = '';
        if (l.length) await los(() => MCP.ausOrdner(MCP.alsOrdner(l), Object.values(BILD), MCP.EREIGNIS, psag));
      };
    }
    const z = d.querySelector('#origZ');
    z.onchange = async () => {
      const l = [...z.files];
      z.value = '';
      await pakete(l);
    };
    zeichne();
    m.scrollTop = 0;
    d.querySelector('.pkf').focus({ preventScroll: true });
  }
  /* Die Schalter stehen oben in den Reitern Bild und Klang */
  function zeig() {
    zeichne();
    const E = document.getElementById('mcE'),
      k = E && { 'et-bild': 'bild', 'et-klang': 'klang' }[E.getAttribute('aria-labelledby')];
    let d = document.getElementById('origE');
    if (!k) return;
    const geht = () => (k === 'bild' ? da() : !!O.klang);
    if (!d) {
      d = document.createElement('div');
      d.id = 'origE';
      d.innerHTML =
        '<button class="tog"><span><span></span><small id="origT" aria-live="polite"></small></span><b></b></button>' +
        '<button class="btn" id="origB"></button>';
      const b = d.querySelector('button');
      b.onclick = () => {
        if (!geht()) return browser(); // noch nichts da: gleich dorthin, wo man es holt
        O.schalte(k, !O.an[k]);
        uiAn();
        zeig();
      };
      d.querySelector('#origB').onclick = browser;
      E.prepend(d);
    }
    const b = d.querySelector('button'),
      an = O.an[k] && geht();
    b.setAttribute('aria-pressed', !!an);
    b.querySelector('span span').textContent = k === 'bild' ? 'Texturen' : 'Klänge';
    b.lastElementChild.textContent = !an
      ? 'Unsere'
      : O.daten && (k === 'bild' ? O.daten.bilder.size : O.daten.klang)
        ? 'Minecraft'
        : 'Paket';
    d.querySelector('#origB').textContent =
      O.daten || !SYSTEM ? `Texturpakete: ${aktiv().length} an` : 'Texturen aus Minecraft holen';
    setz('origT', text);
  }
  /* Ordner und Pakete auf die Seite ziehen, nur in der Welt mc */
  addEventListener('dragover', e => S.w === 'mc' && e.preventDefault());
  addEventListener('drop', async e => {
    if (S.w !== 'mc') return;
    e.preventDefault();
    // die Liste gilt nur jetzt sofort, danach ist sie leer
    const l = [...e.dataTransfer.items].map(x => [x.webkitGetAsEntry && x.webkitGetAsEntry(), x.getAsFile()]);
    for (const [d, f] of l) {
      if (d && d.isDirectory) {
        if (await MCP.istMinecraft(d)) await los(() => MCP.ausOrdner(d, Object.values(BILD), MCP.EREIGNIS, psag));
        else await paket(d);
      } else if (f && /\.jar$/i.test(f.name)) await los(() => MCP.ausJarDatei(f, Object.values(BILD)));
      else if (f && /\.zip$/i.test(f.name)) await paket(f);
      else sag('Ging nicht: Zieh einen Minecraft-Ordner oder ein Texturpaket (.zip) auf die Seite.');
    }
  });
  O.zeig = zeig;
  // ohne diese Dinge (sehr alter Browser, Tests) bleibt es bei unseren Texturen
  if (typeof indexedDB === 'object' && typeof FontFace === 'function')
    MCP.ladePakete()
      .then(l => (O.pakete = Array.isArray(l) ? l : []))
      .then(() => MCP.lade())
      .then(z => (z ? nimm(z) : O.pakete.length ? anwenden() : 0))
      .catch(e => console.warn('gespeichert', e.message));
  return O;
})();
