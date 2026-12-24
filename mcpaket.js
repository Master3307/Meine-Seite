'use strict';
/* Wofür: liest Texturen, Klänge, Schrift und Himmel aus dem eigenen Minecraft (Java Edition) und aus Texturpaketen.
   Nichts davon wird verschickt, es bleibt in der Datenbank dieses Browsers (IndexedDB).
   Bietet: MCP mit ausOrdner, alsOrdner, ausJarDatei, ausPaket, schriftAus und dem Speicher (merke, lade, weg, merkePakete,
   ladePakete).
   Braucht: mcnamen.js. Läuft nur auf der Seite. Fehlt die Datei, bleibt es bei unseren eigenen Texturen und Klängen. */
const MCP = (() => {
  const { KLANG, KLANGDATEI, FRUEHER, DINGE, SPAETER, HOLZ } = MCN,
    EREIGNIS = [...new Set(Object.values(KLANG))];
  const MAXBILD = 8e6,
    MAXKLANG = 3e6,
    MAXHIMMEL = 25e6,
    MAXJSON = 20e6;
  const v = (f, ...a) => new Promise((ok, no) => f(...a, ok, no)),
    ordner = (d, p) => v(d.getDirectory.bind(d), p, {}).catch(() => null),
    datei = async (d, p) => {
      const e = await v(d.getFile.bind(d), p, {}).catch(() => null);
      return e && v(e.file.bind(e));
    },
    liste = async d => {
      const r = d.createReader(),
        l = [];
      for (;;) {
        const t = await v(r.readEntries.bind(r));
        if (!t.length || l.length > 5000) return l;
        l.push(...t);
      }
    };
  /* Die Dateien aus einem Auswahlfenster für Ordner in derselben Form, in der ein auf die Seite gezogener Ordner kommt */
  function alsOrdner(dateien) {
    const neu = () => ({ d: new Map(), f: new Map() }),
      ganz = neu();
    for (const f of dateien) {
      const w = f.webkitRelativePath.split('/');
      let k = ganz;
      for (const n of w.slice(0, -1)) {
        if (!k.d.has(n)) k.d.set(n, neu());
        k = k.d.get(n);
      }
      k.f.set(w[w.length - 1], f);
    }
    const huelle = (k, name) => {
      const finde = p => p.split('/').reduce((q, n) => q && q.d.get(n), k);
      return {
        isDirectory: true,
        name,
        getDirectory(p, _, ok, no) {
          const q = finde(p);
          if (q) ok(huelle(q, p.split('/').pop()));
          else no(Error(p));
        },
        getFile(p, _, ok, no) {
          const i = p.lastIndexOf('/'),
            q = i < 0 ? k : finde(p.slice(0, i)),
            f = q && q.f.get(p.slice(i + 1));
          if (f) ok({ file: g => g(f) });
          else no(Error(p));
        },
        createReader() {
          let l = [...[...k.d].map(([n, q]) => huelle(q, n)), ...[...k.f.keys()].map(n => ({ isDirectory: false, name: n }))];
          return {
            readEntries(g) {
              g(l);
              l = [];
            },
          };
        },
      };
    };
    const [erster] = ganz.d;
    return huelle(erster ? erster[1] : ganz, erster ? erster[0] : '');
  }
  async function aus(blob, max) {
    const l = blob.stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(),
      t = [];
    let n = 0;
    for (;;) {
      const { done, value } = await l.read();
      if (done) return new Blob(t);
      if ((n += value.length) > max) {
        l.cancel();
        throw Error('zu groß');
      }
      t.push(value);
    }
  }
  /* Inhaltsverzeichnis einer jar (zip), ohne sie ganz zu lesen */
  async function zip(f) {
    const ende = new DataView(await f.slice(-65557).arrayBuffer());
    let p = ende.byteLength - 22;
    while (p >= 0 && ende.getUint32(p, true) !== 0x06054b50) p--;
    if (p < 0) throw Error('keine jar-Datei');
    const gr = ende.getUint32(p + 12, true),
      ab = ende.getUint32(p + 16, true);
    if (gr > 50e6 || ab + gr > f.size) throw Error('kaputte jar-Datei');
    const b = await f.slice(ab, ab + gr).arrayBuffer(),
      d = new DataView(b),
      T = new TextDecoder(),
      m = new Map();
    for (let i = 0; i + 46 <= gr && d.getUint32(i, true) === 0x02014b50;) {
      const n = d.getUint16(i + 28, true);
      m.set(T.decode(new Uint8Array(b, i + 46, Math.min(n, gr - i - 46))), {
        art: d.getUint16(i + 10, true),
        kl: d.getUint32(i + 20, true),
        gr: d.getUint32(i + 24, true),
        ab: d.getUint32(i + 42, true),
      });
      i += 46 + n + d.getUint16(i + 30, true) + d.getUint16(i + 32, true);
    }
    return {
      m,
      async hol(name, max) {
        const e = m.get(name);
        if (!e || e.gr > max) return null;
        const k = new DataView(await f.slice(e.ab, e.ab + 30).arrayBuffer());
        if (k.byteLength < 30 || k.getUint32(0, true) !== 0x04034b50) return null;
        const s = e.ab + 30 + k.getUint16(26, true) + k.getUint16(28, true),
          x = f.slice(s, s + e.kl);
        return e.art === 0 ? x : e.art === 8 ? aus(x, max) : null;
      },
    };
  }
  async function wurzel(e) {
    const gut = async d =>
      d &&
      (await ordner(d, 'assets/indexes')) &&
      ((await ordner(d, 'libraries/net/minecraft/client')) ||
        (await ordner(d, 'libraries/com/mojang/minecraft')) ||
        (await ordner(d, 'versions')));
    if (await gut(e)) return e;
    for (const n of ['.minecraft', 'minecraft', 'atlauncher', 'ATLauncher', 'data', 'Install', 'meta']) {
      const d = await ordner(e, n);
      if (await gut(d)) return d;
    }
    return null;
  }
  async function jars(d) {
    const l = [];
    for (const [p, name] of [
      ['versions', n => n + '.jar'],
      ['libraries/net/minecraft/client', n => `client-${n}.jar`],
      ['libraries/com/mojang/minecraft', n => `minecraft-${n}-client.jar`],
    ]) {
      const o = await ordner(d, p);
      if (o)
        for (const e of await liste(o))
          if (e.isDirectory) {
            const f = await datei(e, name(e.name));
            if (f && f.size > 5e6) l.push(f);
          }
    }
    return l;
  }
  async function neueste(l) {
    let best = null;
    for (const f of l)
      try {
        const z = await zip(f);
        if (!z.m.has('assets/minecraft/textures/block/stone.png')) continue;
        const j = await z.hol('version.json', 1e5),
          i = j ? JSON.parse(await j.text()) : {},
          w = +i.world_version || 0;
        if (!best || w > best.w) best = { z, w, name: String(i.id || f.name).slice(0, 40), f };
      } catch (e) {
        console.warn(f.name, e.message);
      }
    return best;
  }
  /* 'block/oak_log' → erst dieser Name, dann die von früher (siehe mcnamen.js) */
  function namenVon(n) {
    const [, art, k] = /^(block|item)\/(.+)$/.exec(n) || [];
    if (!art) return [n];
    const l = [n],
      alt = [],
      fa = c => (c === 'light_gray' ? 'silver' : c);
    if (SPAETER[k]) l.push(`${art}/${SPAETER[k]}`);
    let m;
    if (art === 'item')
      alt.push(
        DINGE[k] ||
          ((m = /^(.+)_dye$/.exec(k)) && !/^(white|black|blue|brown)$/.test(m[1]) ? 'dye_powder_' + fa(m[1]) : k),
      );
    else if (FRUEHER[k]) alt.push(FRUEHER[k], k);
    else if ((m = /^(.+)_(leaves|log|planks|sapling)$/.exec(k)) && HOLZ[m[1]])
      alt.push(`${m[2]}_${m[2] === 'sapling' && m[1] === 'dark_oak' ? 'roofed_oak' : HOLZ[m[1]]}`);
    else if ((m = /^(.+)_wool$/.exec(k))) alt.push('wool_colored_' + fa(m[1]));
    else if ((m = /^(.+)_(concrete_powder|concrete|glazed_terracotta)$/.exec(k))) alt.push(`${m[2]}_${fa(m[1])}`);
    else if ((m = /^(.+)_stained_glass$/.exec(k))) alt.push('glass_' + fa(m[1]));
    else if ((m = /^(.+)_terracotta$/.exec(k))) alt.push('hardened_clay_stained_' + fa(m[1]));
    else if ((m = /^(.+)_tulip$/.exec(k))) alt.push('flower_tulip_' + m[1]);
    else if ((m = /^(wheat|carrots|potatoes|beetroots)_stage(\d)$/.exec(k))) alt.push(`${m[1]}_stage_${m[2]}`);
    else alt.push(k);
    return [...l, ...alt.map(a => `${art}s/${a}`)];
  }

  /* ---------- Bilder. hol(name, max) liefert eine Datei unter assets/minecraft/ ---------- */
  const FEIN = 64,
    GUI = {
      'widget/button': [['gui/widgets', 0, 66, 200, 20]],
      'widget/button_highlighted': [['gui/widgets', 0, 86, 200, 20]],
      'widget/button_disabled': [['gui/widgets', 0, 46, 200, 20]],
      'widget/slider': [['gui/slider', 0, 0, 200, 20], ['gui/widgets', 0, 46, 200, 20]],
      'widget/slider_handle': [['gui/slider', 0, 40, 8, 20], ['gui/widgets', 0, 66, 8, 20, 196]],
      'widget/text_field': [],
      'container/slot': [['gui/container/inventory', 7, 83, 18, 18]],
      'popup/background': [],
      'hud/hotbar': [['gui/widgets', 0, 0, 182, 22]],
      'hud/hotbar_selection': [['gui/widgets', 0, 22, 24, 23]],
      'hud/heart/container': [['gui/icons', 16, 0, 9, 9]],
      'hud/heart/full': [['gui/icons', 52, 0, 9, 9]],
      'hud/heart/half': [['gui/icons', 61, 0, 9, 9]],
      'hud/air': [['gui/icons', 16, 18, 9, 9]],
      'hud/experience_bar_background': [['gui/icons', 0, 64, 182, 5]],
      'hud/experience_bar_progress': [['gui/icons', 0, 69, 182, 5]],
    };
  const malbar = (w, h) => {
      const c = Object.assign(document.createElement('canvas'), { width: w, height: h }),
        x = c.getContext('2d');
      x.imageSmoothingEnabled = false;
      return [c, x];
    },
    png = c => new Promise(ok => c.toBlob(async b => ok(await b.arrayBuffer()), 'image/png'));
  /* Die Größe steht vorn in der Datei. So wird nichts Riesiges erst ausgepackt */
  async function bild(blob) {
    const d = new DataView(await blob.slice(0, 24).arrayBuffer());
    if (d.byteLength < 24 || d.getUint32(0) !== 0x89504e47) throw Error('kein PNG');
    const w = d.getUint32(16),
      h = d.getUint32(20);
    if (!w || !h || w > 4096 || h > 32768 || w * h > 17e6) throw Error('Bild zu groß');
    return createImageBitmap(new Blob([blob], { type: 'image/png' }));
  }
  const locker = async b => JSON.parse((await b.text()).replace(/^\ufeff/, '').replace(/[\0-\x1f]+/g, ' '));
  const mc = n =>
    /^(minecraft:)?font\/[a-z0-9_/-]+(\.png)?$/.test(n) && n.replace(/^minecraft:/, '').replace(/\.png$/, '');
  /* ---------- Himmel: Sonne, Mond, Ende und ganze Himmelsbilder (OptiFine, MCPatcher) ---------- */
  const PHASEN = [
      'full_moon',
      'waning_gibbous',
      'third_quarter',
      'waning_crescent',
      'new_moon',
      'waxing_crescent',
      'first_quarter',
      'waxing_gibbous',
    ],
    MISCH = {
      add: 'lighter',
      dodge: 'lighter',
      multiply: 'multiply',
      screen: 'screen',
      overlay: 'overlay',
      replace: 'source-over',
      alpha: 'source-over',
    };
  const webp = c => new Promise(ok => c.toBlob(async b => ok(await b.arrayBuffer()), 'image/webp', 0.9));
  async function himmel(hol) {
    const versuch = (n, f) => f().catch(e => console.warn(n, e.message)); // was nicht geht, fehlt einfach
    const r = { lagen: [], b: new Map() },
      U = 'textures/environment/',
      hole = async n => {
        const b = await hol(n, MAXHIMMEL);
        return b && bild(b);
      };
    const klein = async (n, k, q, [X, Y, w, h] = [0, 0, q.width, q.height]) => {
      const g = Math.min(k, w),
        [c, x] = malbar(g, Math.max(1, Math.round((g * h) / w)));
      x.imageSmoothingEnabled = g < w;
      x.imageSmoothingQuality = 'high';
      x.drawImage(q, X, Y, w, h, 0, 0, c.width, c.height);
      r.b.set(n, await png(c));
    };
    await versuch('sonne', async () => {
      const q = (await hole(U + 'celestial/sun.png')) || (await hole(U + 'sun.png'));
      if (q) await klein('sonne', 128, q);
    });
    await versuch('mond', async () => {
      const alle = await hole(U + 'moon_phases.png');
      for (const [i, n] of PHASEN.entries()) {
        const q = (await hole(`${U}celestial/moon/${n}.png`)) || alle;
        if (q)
          await klein(
            'mond' + i,
            128,
            q,
            q === alle ? [((i % 4) * q.width) / 4, i > 3 ? q.height / 2 : 0, q.width / 4, q.height / 2] : undefined,
          );
      }
    });
    await versuch('ende', async () => {
      const q = await hole(U + 'end_sky.png');
      if (q) await klein('ende', 256, q);
    });
    const zeit = s => {
      const m = /^(\d{1,2}):(\d{1,2})$/.exec(s || '');
      return m && m[1] < 24 && m[2] < 60 ? +m[1] * 60 + +m[2] : null;
    };
    for (const o of ['optifine/sky/world0/', 'mcpatcher/sky/world0/']) {
      for (let i = 0; i < 16; i++)
        await versuch(`${o}sky${i}`, async () => {
          const d = await hol(`${o}sky${i}.properties`, 1e5);
          if (!d) return;
          const e = Object.fromEntries(
              (await d.text())
                .split(/\r?\n/)
                .map(z => /^\s*([\w.]+)\s*[=:]\s*(.*?)\s*$/.exec(z))
                .filter(Boolean)
                .map(z => [z[1], z[2]]),
            ),
            art = MISCH[e.blend || 'add'],
            q = (e.source || `./sky${i}.png`).replace(/^\.\//, '');
          // nur für manche Landschaften, Höhen oder Regen: lässt sich hier nicht sauber zeigen
          if (!art || e.biomes || e.heights || (e.weather && !/clear/.test(e.weather)) || !/^[\w.-]+(\.png)?$/.test(q))
            return;
          const n = 'lage/' + q;
          if (!r.b.has(n)) {
            const p = await hole(o + (/\.png$/.test(q) ? q : q + '.png'));
            if (!p) return;
            /* Ein Würfel, aufgefaltet in 3 × 2 Felder. Die vier Seiten hängen als 3, 4, 5, 2 zusammen, das wird der
               Rundblick. Unter dem Horizont (Mitte) sieht man hier nie etwas, 60 % reichen */
            const s = p.width / 3,
              g = Math.max(8, Math.min(512, Math.round(s))),
              [c, x] = malbar(g * 4, Math.round(g * 0.6));
            x.imageSmoothingEnabled = s > 8;
            x.imageSmoothingQuality = 'high';
            [3, 4, 5, 2].forEach((f, k) =>
              x.drawImage(p, (f % 3) * s, f > 2 ? p.height / 2 : 0, s, (p.height / 2) * 0.6, g * k, 0, g, c.height),
            );
            p.close();
            r.b.set(n, await webp(c));
          }
          const [ein, voll, weg] = ['startFadeIn', 'endFadeIn', 'endFadeOut'].map(k => zeit(e[k]));
          const immer = ein === null || voll === null || weg === null,
            aus = zeit(e.startFadeOut);
          r.lagen.push({
            n,
            art,
            dreh: e.rotate !== 'false',
            tempo: Math.min(4, Math.max(0, +e.speed || 1)),
            zeit: immer ? null : [ein, voll, aus === null ? (weg - (voll - ein) + 2880) % 1440 : aus, weg],
          });
        });
      if (r.lagen.length) break;
    }
    return r.b.size ? r : null;
  }
  /* Zusatzangaben neben einem Bild, meistens gibt es keine */
  const angabe = async (hol, n) => {
    const b = await hol(`textures/${n}.png.mcmeta`, 1e5);
    return b ? locker(b).catch(() => ({})) : {};
  };
  /* Alle Bilder aus einer Quelle. fassung: pack_format. Bis 1.20.1 (15) stehen die Knöpfe zusammen in widgets.png */
  async function sammle(hol, namen, fassung, sag = () => {}) {
    const alt = fassung < 18,
      groessen = {},
      r = { bilder: new Map(), mass: new Map(), schrift: [], fein: 0 },
      roh = n => hol(`textures/${n}.png`, MAXBILD),
      versuch = async (n, f) => {
        try {
          return await f();
        } catch (e) {
          console.warn(n, e.message);
        }
      };
    let i = 0;
    const alle = [...new Set(namen)];
    for (const n of alle) {
      if (++i % 100 === 0) sag(i / alle.length);
      await versuch(n, async () => {
        for (const k of namenVon(n)) {
          const b = await roh(k);
          if (!b) continue;
          const q = await bild(b),
            w = q.width;
          groessen[w] = (groessen[w] || 0) + 1;
          if (w > FEIN || q.height > w) {
            // bewegte Bilder stehen untereinander, hier gilt das erste, das gezeigt wird
            const m = (await angabe(hol, k)).animation,
              h = Math.min((m && +m.height) || w, q.height),
              erst = m && m.frames && m.frames[0],
              nr = Math.max(
                0,
                Math.min(Math.floor(q.height / h) - 1, +(erst && erst.index !== undefined ? erst.index : erst) || 0),
              ),
              g = Math.min(FEIN, w);
            const [c, x] = malbar(g, Math.max(1, Math.round((h * g) / w)));
            x.imageSmoothingEnabled = g < w;
            x.imageSmoothingQuality = 'high';
            x.drawImage(q, 0, nr * h, w, h, 0, 0, c.width, c.height);
            r.bilder.set(n, await png(c));
          } else r.bilder.set(n, await b.arrayBuffer());
          q.close();
          return;
        }
      });
    }
    r.fein = +(Object.entries(groessen).sort((a, b) => b[1] - a[1])[0] || [0])[0]; // die übliche, einzelne sind größer
    for (const [k, stellen] of Object.entries(GUI)) {
      const n = 'gui/sprites/' + k;
      await versuch(n, async () => {
        const b = await roh(n);
        if (b) {
          const q = await bild(b),
            [W] = [...(stellen[0] || []).slice(3), k === 'popup/background' ? 236 : 200],
            s = ((await angabe(hol, n)).gui || {}).scaling || {},
            o = s.border,
            w = +s.width || W,
            rand = o && typeof o === 'object' ? [o.top, o.right, o.bottom, o.left].map(Number) : Array(4).fill(+o || 1);
          // Rand in Pixeln der Oberfläche und wie viele Bildpunkte einer davon hat
          if (rand.every(v => v >= 0 && v < 100)) r.mass.set(n, { rand, f: q.width / w });
          r.bilder.set(n, await b.arrayBuffer());
          return q.close();
        }
        if (alt)
          for (const [d, X, Y, w, h, X2] of stellen) {
            const o = await roh(d);
            if (!o) continue;
            const q = await bild(o),
              f = q.width / 256,
              g = Math.min(4, Math.max(1, f)),
              [c, x] = malbar(w * g, h * g);
            x.drawImage(q, X * f, Y * f, w * f, h * f, 0, 0, c.width, c.height);
            // vor 1.19.4 war der Griff die linke und die rechte Hälfte eines Knopfs
            if (X2) x.drawImage(q, X2 * f, Y * f, (w / 2) * f, h * f, c.width / 2, 0, c.width / 2, c.height);
            q.close();
            r.bilder.set(n, await png(c));
            r.mass.set(n, {
              rand:
                k === 'widget/slider_handle' ? [2, 2, 3, 2] : k === 'container/slot' ? [1, 1, 1, 1] : [4, 20, 4, 20],
              f: g,
            });
            return;
          }
      });
    }
    /* Rahmen des Inventarfensters: die vier Ecken und eine Fläche dazwischen, so passt er um jedes Fenster */
    await versuch('gui/fenster', async () => {
      const b = await roh('gui/container/inventory');
      if (!b) return;
      const q = await bild(b),
        f = q.width / 256,
        g = Math.min(4, Math.max(1, f)),
        [c, x] = malbar(12 * g, 12 * g);
      for (const [X, Y, u, v] of [[0, 0, 0, 0], [170, 0, 6, 0], [0, 160, 0, 6], [170, 160, 6, 6]])
        x.drawImage(q, X * f, Y * f, 6 * f, 6 * f, u * g, v * g, 6 * g, 6 * g);
      q.close();
      r.bilder.set('gui/fenster', await png(c));
      r.mass.set('gui/fenster', { rand: [5, 5, 5, 5], f: g });
    });
    // der alte Menühintergrund, seit 1.20.5 gibt es ihn nicht mehr
    if (fassung < 32)
      await versuch('gui/options_background', async () => {
        const b = await roh('gui/options_background');
        if (!b) return;
        const q = await bild(b),
          g = Math.min(FEIN, q.width),
          [c, x] = malbar(g, g);
        x.imageSmoothingEnabled = g < q.width;
        x.drawImage(q, 0, 0, g, g);
        q.close();
        r.bilder.set('gui/options_background', await png(c));
      });
    /* Welche Buchstaben wo in den Bildern stehen */
    const gelesen = new Set(),
      schriftliste = d =>
        gelesen.has(d) || gelesen.size > 12
          ? 0
          : gelesen.add(d) &&
            versuch(d, async () => {
              const j = await hol(d, 1e6);
              for (const p of (j && (await locker(j)).providers) || []) {
                const v = /^(?:minecraft:)?([a-z0-9_/-]+(?:\.[a-z0-9]+)?)$/.exec(String(p.file || p.id || ''));
                if (p.type === 'bitmap' && Array.isArray(p.chars) && mc(String(p.file)))
                  r.schrift.push({
                    n: mc(String(p.file)),
                    chars: p.chars.map(String),
                    height: +p.height || 8,
                    ascent: +p.ascent || 7,
                  });
                // die eigene Schrift eines Pakets liegt oft in einer zweiten Liste
                else if (p.type === 'reference' && v) await schriftliste(`font/${v[1]}.json`);
                else if (p.type === 'ttf' && v && !r.ttf) {
                  const b = await hol(`font/${v[1]}`, 6e6),
                    s = Array.isArray(p.shift) ? p.shift.map(Number) : [0, 0];
                  if (b)
                    r.ttf = {
                      b: await b.arrayBuffer(),
                      size: Math.min(32, Math.max(4, +p.size || 11)),
                      hoch: Math.max(-8, Math.min(8, s[1] || 0)),
                    };
                }
              }
            });
    for (const d of ['font/default.json', 'font/include/default.json']) await schriftliste(d);
    for (const n of new Set([...r.schrift.map(p => p.n), 'font/ascii', 'font/accented', 'font/nonlatin_european']))
      await versuch(n, async () => {
        const b = await roh(n);
        if (!b) return;
        const q = await bild(b),
          gut = q.width <= 1024 && q.height <= 4096;
        q.close();
        if (gut) r.bilder.set(n, await b.arrayBuffer());
      });
    r.himmel = await himmel(hol);
    return r;
  }
  const ausJar = (z, namen) => sammle((n, max) => z.hol('assets/minecraft/' + n, max), namen, 999);

  /* ---------- Texturpakete: zip oder ausgepackter Ordner ---------- */
  const zahl = v => (Array.isArray(v) ? +v[0] : +v),
    spanne = (o, f) => {
      if (Array.isArray(f)) return [+f[0], +f[1]];
      if (f && typeof f === 'object') return [+f.min_inclusive, +f.max_inclusive];
      if (o.min_format !== undefined) return [zahl(o.min_format), zahl(o.max_format)];
      return f === undefined ? null : [+f, +f];
    };
  /* Klänge im Paket: eigene Dateien unter den üblichen Namen, dazu sounds.json mit anderen Zuordnungen */
  const namenAus = (sj, e, t = 0) =>
      ((sj[e] || {}).sounds || []).flatMap(x => {
        const k = String((x && x.name) || x).replace(/^minecraft:/, '');
        return x && x.type === 'event'
          ? t < 4
            ? namenAus(sj, k, t + 1)
            : []
          : /^[a-z0-9_/.-]+$/.test(k) && !k.includes('..')
            ? [k]
            : [];
      }),
    /* KLANGDATEI ist kurz geschrieben: 'random/explode#1-4' */
    lang = s =>
      (s || '')
        .split(' ')
        .filter(Boolean)
        .flatMap(x => {
          const m = /^(.*)#(\d+)-(\d+)$/.exec(x);
          return m ? Array.from({ length: m[3] - m[2] + 1 }, (_, i) => m[1] + (+m[2] + i)) : [x];
        });
  async function paketklaenge(hol) {
    const b = await hol('sounds.json', MAXJSON),
      sj = b ? await locker(b).catch(() => ({})) : {},
      ev = {},
      r = new Map();
    for (const e of EREIGNIS)
      if (sj[e]) ev[e] = { statt: !!sj[e].replace, l: [...new Set(namenAus(sj, e))].slice(0, 40) };
    for (const n of new Set([...Object.values(KLANGDATEI).flatMap(lang), ...Object.values(ev).flatMap(e => e.l)])) {
      const f = await hol(`sounds/${n}.ogg`, MAXKLANG);
      if (f) r.set(n, await f.arrayBuffer());
    }
    return r.size || Object.keys(ev).length ? { ev, r } : null;
  }
  async function ausPaket(quelle, namen, sag) {
    let q;
    if (quelle.isDirectory)
      q = {
        wurzel: '',
        hol: async (n, max) => {
          const f = await datei(quelle, n);
          return f && f.size <= max ? f : null;
        },
      };
    else {
      const z = await zip(quelle);
      let w = null;
      // manche stecken noch einmal in einem Ordner: Der kürzeste Weg gilt
      for (const n of z.m.keys()) {
        const i = n.startsWith('assets/minecraft/') ? 0 : n.indexOf('/assets/minecraft/') + 1;
        if ((i || n.startsWith('assets/minecraft/')) && (w === null || i < w.length)) w = n.slice(0, i);
      }
      if (w === null) throw Error('In dieser Datei ist kein Texturpaket für die Java Edition.');
      q = { wurzel: w, hol: z.hol };
    }
    let p = {},
      o = [];
    try {
      const j = await locker(await q.hol(q.wurzel + 'pack.mcmeta', 1e6));
      p = j.pack || {};
      o = (j.overlays && j.overlays.entries) || [];
    } catch {} // ohne lesbare Angaben gelten nur die Grunddateien
    /* Ein Paket kann Dateien für mehrere Fassungen enthalten. Es gilt die neueste, die es selbst nennt */
    const s = [
        spanne(p, p.supported_formats),
        p.min_format !== undefined && [zahl(p.min_format), zahl(p.max_format)],
        [+p.pack_format, +p.pack_format],
      ].find(x => x && x.every(Number.isFinite)) || [1, 1],
      soll = Math.min(9999, s[1]),
      hoechst = Math.max(0, ...o.map(e => (spanne(e, e.formats) || [0])[0]).filter(v => v <= soll)),
      ziel = soll >= 999 ? Math.max(hoechst, s[0]) : soll,
      lagen = [
        ...o
          .filter(e => {
            const f = spanne(e, e.formats);
            return (
              f && f[0] <= ziel && ziel <= f[1] && /^[a-z0-9_.-]+$/i.test(e.directory) && !/^\.+$/.test(e.directory)
            );
          })
          .map(e => e.directory + '/')
          .reverse(),
        '',
      ];
    const hole = async (n, max) => {
        for (const l of lagen) {
          const b = await q.hol(`${q.wurzel}${l}assets/minecraft/${n}`, max);
          if (b) return b;
        }
        return null;
      },
      r = await sammle(hole, namen, ziel, sag);
    const kl = await paketklaenge(hole);
    if (!r.bilder.size && !kl && !r.himmel && !r.ttf) throw Error('In diesem Paket ist nichts, was es hier gibt.');
    const bildchen = async () => {
        const b = await q.hol(q.wurzel + 'pack.png', MAXBILD);
        if (!b) return null;
        const i = await bild(b),
          [c, x] = malbar(64, 64);
        x.imageSmoothingEnabled = i.width > 64;
        x.drawImage(i, 0, 0, 64, 64);
        i.close();
        return png(c);
      },
      flach = v =>
        typeof v === 'string'
          ? v
          : Array.isArray(v)
            ? v.map(flach).join('')
            : v && typeof v === 'object'
              ? flach(v.text || v.fallback || '') + flach(v.extra || '')
              : '';
    const name =
      quelle.name
        .replace(/\.zip$/i, '')
        .replace(/§./g, '')
        .trim()
        .slice(0, 60) || 'Paket';
    return {
      ...r,
      name,
      format: ziel,
      klang: kl,
      icon: await bildchen().catch(() => null),
      text: flach(p.description).replace(/§./g, '').replace(/\s+/g, ' ').trim().slice(0, 120),
    };
  }
  const nr = n => (/^\d+\.json$/.test(n) ? parseInt(n) : 0),
    pfad = h => (/^[0-9a-f]{40}$/.test(h || '') ? `${h.slice(0, 2)}/${h}` : null);
  /* hol(pfad) liefert eine Datei aus assets/ */
  async function klaenge(hol, indexe, ereignisse) {
    for (const n of indexe.sort((a, b) => nr(b) - nr(a)))
      try {
        const o = JSON.parse(await (await hol('indexes/' + n)).text()).objects,
          obj = async k => {
            const p = o[k] && pfad(o[k].hash),
              f = p && (await hol('objects/' + p));
            return f && f.size <= MAXJSON ? f : null;
          },
          sj = JSON.parse(await (await obj('minecraft/sounds.json')).text()),
          ev = {},
          r = new Map();
        for (const e of ereignisse) ev[e] = [...new Set(namenAus(sj, e))].slice(0, 40);
        for (const k of new Set(Object.values(ev).flat())) {
          const f = await obj(`minecraft/sounds/${k}.ogg`);
          if (f && f.size <= MAXKLANG) r.set(k, await f.arrayBuffer());
        }
        if (r.size) return { index: n, ev, r };
      } catch (e) {
        console.warn(n, e.message);
      }
    return null;
  }
  async function ausOrdner(e, namen, ereignisse, sag) {
    const d = await wurzel(e);
    if (!d) throw Error('In diesem Ordner ist kein Minecraft (Java Edition).');
    sag('Suche die neueste Fassung …');
    const j = await neueste(await jars(d));
    if (!j) throw Error('Keine Spieldatei gefunden. Einmal Minecraft starten, dann ist sie da.');
    sag(`Lese Texturen aus ${j.name} …`);
    const b = await ausJar(j.z, namen);
    sag('Lese Klänge …');
    const a = await ordner(d, 'assets'),
      ix = await ordner(a, 'indexes'),
      k = await klaenge(
        p => datei(a, p),
        (await liste(ix)).map(x => x.name).filter(n => n.endsWith('.json')),
        ereignisse,
      );
    return { version: j.name, ...b, klang: k };
  }
  /* Nur die Spieldatei: Texturen ohne Klänge */
  async function ausJarDatei(jar, namen) {
    const j = await neueste([jar]);
    if (!j) throw Error('In dieser Datei ist kein Minecraft (Java Edition).');
    return { version: j.name, ...(await ausJar(j.z, namen)), klang: null };
  }
  /* ---------- Schrift ---------- */
  /* Baut aus den Bildern mit Minecrafts Pixelbuchstaben eine richtige Schrift (TrueType). Ein Pixel sind 100 Einheiten,
     die Schriftgröße sind 12 Pixel: Bei 24 px ist also jeder Punkt genau 2 px groß. */
  const schriftAus = (() => {
    const E = 1200,
      P = 100;
    /* quellen: [{b: Bild, chars: [Zeilen], height, ascent}], die erste Fundstelle gilt */
    function zeichen(quellen) {
      const m = new Map([[32, { w: 4, r: [] }], [160, { w: 4, r: [] }]]);
      for (const { b, chars, height = 8, ascent } of quellen) {
        const zeilen = chars.map(z => [...z]),
          sp = Math.max(...zeilen.map(z => z.length)),
          W = b.width / sp,
          H = b.height / zeilen.length,
          f = height / H;
        if (!Number.isInteger(W) || !Number.isInteger(H)) continue;
        const c = Object.assign(document.createElement('canvas'), { width: b.width, height: b.height }),
          x = c.getContext('2d', { willReadFrequently: true });
        x.drawImage(b, 0, 0);
        const d = x.getImageData(0, 0, b.width, b.height).data;
        zeilen.forEach((z, zy) =>
          z.forEach((q, zx) => {
            const u = q.codePointAt(0);
            if (!u || u > 0xfffe || m.has(u)) return;
            const r = [];
            let w = 0;
            for (let y = 0; y < H; y++)
              for (let X = 0; X < W; X++) {
                const an = i => i < W && d[((zy * H + y) * b.width + zx * W + i) * 4 + 3] > 127;
                if (!an(X)) continue;
                const a = X;
                while (an(X)) X++;
                w = Math.max(w, X);
                // fein gezeichnete Schriften haben mehr Punkte je Pixel, darum gleich in Einheiten
                r.push([a * f, ascent - (y + 1) * f, X * f, ascent - y * f].map(v => Math.round(v * P)));
              }
            if (r.length) m.set(u, { w: Math.floor(0.5 + w * f) + 1, r });
          }),
        );
      }
      return new Map([...m].sort((a, b) => a[0] - b[0]));
    }
    const u16 = (...l) => l.flatMap(v => [(v >> 8) & 255, v & 255]),
      u32 = (...l) => l.flatMap(v => [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255]);
    function baue(m) {
      const G = [{ w: 6, r: [[0, 0, 500, 700]] }, ...m.values()],
        glyf = [],
        loca = [0],
        hmtx = [];
      let punkte = 0,
        teile = 0,
        max = 0;
      for (const { w, r } of G) {
        const x0 = r.length ? Math.min(...r.map(q => q[0])) : 0;
        if (r.length) {
          const X = [],
            Y = [];
          let px = 0,
            py = 0;
          for (const [a, u, b, o] of r)
            for (const [x, y] of [[a, u], [a, o], [b, o], [b, u]]) {
              X.push(...u16(x - px));
              Y.push(...u16(y - py));
              px = x;
              py = y;
            }
          glyf.push(
            ...u16(
              r.length,
              x0,
              Math.min(...r.map(q => q[1])),
              Math.max(...r.map(q => q[2])),
              Math.max(...r.map(q => q[3])),
            ),
          );
          r.forEach((_, i) => glyf.push(...u16(i * 4 + 3)));
          glyf.push(0, 0);
          for (let i = 0; i < r.length * 4; i++) glyf.push(1);
          glyf.push(...X, ...Y);
          while (glyf.length % 4) glyf.push(0);
        }
        loca.push(glyf.length);
        hmtx.push(...u16(w * P, x0));
        punkte = Math.max(punkte, r.length * 4);
        teile = Math.max(teile, r.length);
        max = Math.max(max, w * P);
      }
      const c = [...m.keys()],
        n = c.length + 1,
        z2 = 2 ** Math.floor(Math.log2(n)) * 2,
        cmap4 = [
          ...u16(4, 16 + n * 8, 0, n * 2, z2, Math.log2(z2 / 2), n * 2 - z2),
          ...u16(...c, 0xffff),
          0,
          0,
          ...u16(...c, 0xffff),
          ...u16(...c.map((u, i) => i + 1 - u), 1),
          ...u16(...Array(n).fill(0)),
        ],
        na = [...'Pixel'].flatMap(q => u16(q.charCodeAt(0))),
        T = {
          'OS/2': [
            ...u16(4, 600, 400, 5, 0, 650, 700, 0, 140, 650, 700, 0, 480, 50, 250, 0),
            ...Array(10).fill(0),
            ...u32(3, 0, 0, 0),
            32,
            32,
            32,
            32,
            ...u16(0x40, c[0], c.at(-1), 1000, -200, 0, 1000, 200),
            ...u32(1, 0),
            ...u16(500, 700, 0, 32, 1),
          ],
          cmap: [...u16(0, 1, 3, 1), ...u32(12), ...cmap4],
          glyf,
          head: [
            ...u32(0x10000, 0x10000, 0, 0x5f0f3cf5),
            ...u16(3, E),
            ...u32(0, 0, 0, 0),
            ...u16(0, -300, max, 1000, 0, 8, 2, 1, 0),
          ],
          hhea: [...u32(0x10000), ...u16(1000, -200, 0, max, 0, 0, max, 1, 0, 0, 0, 0, 0, 0, 0, G.length)],
          hmtx,
          loca: u32(...loca),
          maxp: [...u32(0x10000), ...u16(G.length, punkte, teile, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0)],
          name: [...u16(0, 4, 54), ...[1, 2, 4, 6].flatMap(i => u16(3, 1, 0x409, i, na.length, 0)), ...na],
          post: [...u32(0x30000, 0), ...u16(-100, 50), ...u32(1, 0, 0, 0, 0)],
        },
        N = Object.keys(T),
        s2 = 2 ** Math.floor(Math.log2(N.length)),
        kopf = [...u32(0x10000), ...u16(N.length, s2 * 16, Math.log2(s2), N.length * 16 - s2 * 16)],
        leib = [];
      const summe = a => {
        let s = 0;
        for (let i = 0; i < a.length; i += 4)
          s = (s + (((a[i] << 24) | (a[i + 1] << 16) | (a[i + 2] << 8) | a[i + 3]) >>> 0)) >>> 0;
        return s;
      };
      for (const k of N) {
        const l = T[k].length;
        while (T[k].length % 4) T[k].push(0);
        kopf.push(...[...k].map(q => q.charCodeAt(0)), ...u32(summe(T[k]), 12 + N.length * 16 + leib.length, l));
        for (const v of T[k]) leib.push(v);
      }
      const f = new Uint8Array(kopf.length + leib.length);
      f.set(kopf);
      f.set(leib, kopf.length);
      const an = 12 + N.length * 16 + N.slice(0, N.indexOf('head')).reduce((s, k) => s + T[k].length, 0) + 8;
      f.set(u32((0xb1b0afba - summe(f)) >>> 0), an);
      return f.buffer;
    }
    return q => baue(zeichen(q));
  })();

  /* ---------- Speicher: Alles bleibt in diesem Browser ---------- */
  const db = () =>
    new Promise((ok, no) => {
      const r = indexedDB.open('was-justus-zockt-original', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('x');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => no(r.error);
    });
  const lager = async (art, f) => {
    const d = await db();
    try {
      return await new Promise((ok, no) => {
        const t = d.transaction('x', art),
          q = f(t.objectStore('x'));
        t.oncomplete = () => ok(q.result);
        t.onerror = t.onabort = () => no(t.error);
      });
    } finally {
      d.close();
    }
  };
  /* Packt Dateien (Name → Bytes) in ein zip, ungepresst: PNG wird davon nicht kleiner. Mit festem Datum, damit
     dieselben Bilder dieselbe Datei ergeben */
  const CRC = Uint32Array.from({ length: 256 }, (_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? (n >>> 1) ^ 0xedb88320 : n >>> 1;
    return n;
  });
  function packe(dateien) {
    const teile = [], inhalt = [];
    let ort = 0;
    for (const [n, b] of dateien) {
      const name = new TextEncoder().encode(n);
      let q = ~0;
      for (const v of b) q = CRC[(q ^ v) & 255] ^ (q >>> 8);
      // Fassung 2.0, Namen in UTF-8, nicht gepresst, 1.1.1980
      const kopf = [20, 0, 0, 8, 0, 0, 0, 0, 33, 0],
        w = [~q, b.length, b.length].flatMap(v => [0, 8, 16, 24].map(k => (v >>> k) & 255)),
        zahl4 = v => [0, 8, 16, 24].map(k => (v >>> k) & 255);
      teile.push(Uint8Array.from([80, 75, 3, 4, ...kopf, ...w, name.length, 0, 0, 0]), name, b);
      inhalt.push(
        Uint8Array.from([80, 75, 1, 2, 20, 0, ...kopf, ...w, name.length, ...Array(13).fill(0), ...zahl4(ort)]),
        name
      );
      ort += 30 + name.length + b.length;
    }
    const n = inhalt.length / 2,
      gross = inhalt.reduce((a, b) => a + b.length, 0),
      ende = new DataView(new ArrayBuffer(22));
    ende.setUint32(0, 0x504b0506);
    ende.setUint16(8, n, true);
    ende.setUint16(10, n, true);
    ende.setUint32(12, gross, true);
    ende.setUint32(16, ort, true);
    return new Blob([...teile, ...inhalt, ende], { type: 'application/zip' });
  }
  return {
    packe,
    png,
    ausOrdner,
    alsOrdner,
    ausJarDatei,
    ausPaket,
    schriftAus,
    lang,
    EREIGNIS,
    istMinecraft: async e => !!(await wurzel(e)),
    merkePakete: x => lager('readwrite', s => s.put(x, 'pakete')),
    ladePakete: () => lager('readonly', s => s.get('pakete')),
    merke: x => lager('readwrite', s => s.put(x, 'alles')),
    lade: () => lager('readonly', s => s.get('alles')),
    weg: () => lager('readwrite', s => s.delete('alles')),
  };
})();
