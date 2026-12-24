'use strict';
/* Räume des Spielservers: Wer ist da, was darf er, was erfahren die anderen? Läuft in server.swift.
   Nachrichten sind JSON-Listen, vorn steht die Art. Alles, was von außen kommt, wird hier geprüft. */
const dienst = (() => {
  const leute = new Map(),
    UNFUG = new Error('Unfug'),
    C = 100; // C: Orte reisen als ganze Zahlen, 100 = ein Feld
  const uhr = () => wirt.zeit() / 1000,
    rund = T => Math.round(T * 1000) / 1000;
  const sag = (p, ...m) => wirt.sende(p.nr, JSON.stringify(m)),
    alle = (ps, m, ausser) => {
      const s = JSON.stringify(m);
      for (const p of ps) if (p !== ausser) wirt.sende(p.nr, s);
    };
  const ganz = (v, a, b) => {
    if (!Number.isInteger(v) || v < a || v > b) throw UNFUG;
    return v;
  };
  /* Gleiche Namen bekommen eine Nummer */
  const eigen = (n, ps) => {
    const da = new Set([...ps].map(p => p.name.toLowerCase()));
    let m = n, i = 2;
    while (da.has(m.toLowerCase())) m = n.slice(0, 12) + ' ' + i++;
    return m;
  };
  /* Ergebnisse für angemeldete Spieler: der Server zählt selbst, konten.js trägt ein */
  const zaehle = (p, s, r) => {
    if (p && p.konto && typeof konten !== 'undefined') konten.online(p.konto.id, s, r);
  };
  /* Vorrat: kurze Schübe gehen, auf Dauer nur r pro Sekunde. r ändert sich beim Laufen mit dem Tempo */
  const vorrat = (max, proS) => ({
    v: max,
    t: uhr(),
    r: proS,
    auf() {
      const j = uhr();
      this.v = Math.min(max, this.v + (j - this.t) * this.r);
      this.t = j;
    },
    kann(n = 1) {
      this.auf();
      return this.v >= n;
    },
    nimm(n = 1) {
      if (!this.kann(n)) return false;
      this.v -= n;
      return true;
    },
  });

  /* ---------- Minecraft: zwei gemeinsame, endlose Welten. Sie bleiben auch nach einem Neustart erhalten. ---------- */
  /* Die Landschaft rechnet jeder Browser aus der Saat. Hier liegt nur, was daran geändert wurde, und davon bekommt
     jeder die Stücke um sich herum. */
  // NAH: so viele Stücke zu jeder Seite darf man anfragen
  const M = MCW,
    ID = M.ID,
    TIER = Object.keys(M.MOB),
    WELTVOLL = 20,
    WEIT = M.WEIT,
    NAH = 5,
    // Skins: höchstens 18 KB als Base64, sonst wird es bei 20 Leuten zu viel auf einmal (Grenzen.stau). Der feste
    // Anfang steht für ein PNG mit genau 64 × 64 oder 128 × 128 Pixeln
    HAUTMAX = 24000,
    HAUTTEILE = 14,
    PNG64 = /^iVBORw0KGgoAAAANSUhEUgAAA(?:EAAAABA|IAAAACA)[A-Za-z0-9+/]+={0,2}$/;
  /* shortcut: höchstens so viele geänderte Blöcke je Welt (rund 2 MB, werden beim Sichern am Stück geschrieben); je
     Stück eine Datei, falls das einmal knapp wird */
  const VOLL = 500000;
  function bauwelt(datei, mode) {
    let g = null, neu = false, kopie = '-kaputt', gesichert = uhr(), tagT = 0, sendT = 0, wer = 0, toene = 0;
    const haufen = new Map(), ps = new Map(), frei = mode === 'kreativ', alt = wirt.lade(datei);
    try {
      const d = JSON.parse(alt || 'null');
      if (d && Number.isInteger(d.s)) {
        g = M.neueWelt(mode, d.s);
        g.alt = M.alteWelt(d.alt);
        M.g = g;
        M.ausText(d.e);
        g.v1 = M.landVon(d.v1);
        g.v2 = M.landVon(d.v2);
        g.dr = d.dr | 0;
        if (!('v1' in d)) {
          M.altesLand('v1');
          neu = true;
          kopie = '-alt2';
          wirt.log(datei + ': rund um alle Bauten bleibt die Landschaft, weiter draußen ist sie neu');
        }
        if (!('v2' in d)) {
          M.altesLand('v2');
          neu = true;
          if (kopie === '-kaputt') kopie = '-alt4';
          wirt.log(datei + ': neue Landschaft, rund um alle Bauten bleibt alles, wie es war');
        }
        if (!d.oh) {
          M.hausWeg();
          neu = true;
          if (kopie === '-kaputt') kopie = '-alt3';
          wirt.log(datei + ': das Starthaus ist weg, alle Bauten sind noch da');
        }
      } else if (d && d.top.length === 200 && d.m.length === 200 * 58) {
        // Welt der Fassung mit festen Rändern
        g = M.neueWelt(mode, Math.random() * 2 ** 32);
        M.g = g;
        M.uebernimm(M.altText(d.m), d.top, 200);
        M.hausWeg();
        neu = true;
        kopie = '-alt';
        wirt.log(datei + ' ist jetzt endlos, die Bauten sind noch da');
      }
      if (g) {
        g.id = String(d.id);
        g.day = +d.day || 0.2;
      }
    } catch (e) {
      g = null;
      kopie = '-kaputt';
      wirt.log(datei + ' ist unlesbar, es gibt eine neue Welt');
    }
    /* Vor jedem Umbau einmal eine Kopie. Eine frühere Kopie wird dabei nie überschrieben. Lieber gar kein Start als
       verlorene Bauten */
    for (let n = 2, k = kopie, d; (d = wirt.lade(datei + kopie)) && d !== alt; n++) kopie = k + '-' + n;
    if (alt && (neu || !g) && !wirt.speichere(datei + kopie, alt))
      throw new Error(datei + ': die alte Fassung ließ sich nicht aufheben');
    if (!g) {
      g = M.neueWelt(mode, Math.random() * 2 ** 32);
      g.id = Math.random().toString(36).slice(2, 10);
      neu = true;
    }
    const jeder = (x, y, r, ...m) => {
      for (const p of ps.values()) if (Math.abs(p.x - x) < r && Math.abs(p.y - y) < r + 99) sag(p, ...m);
    };
    /* Was jemand tut, erfahren alle sofort. Was von allein weitergeht (Wasser, Redstone), sammelt sich und geht als ein
       Stapel hinaus. */
    const FERN = M.CW * (NAH + 2),
      setze = (x, y, b) => {
        M.set(x, y, b);
        neu = true;
        const k = x * M.WY + y;
        if (wer) {
          haufen.delete(k);
          jeder(x, y, FERN, 'b', x, y, b, wer);
        } else haufen.set(k, [x, y, b]);
      };
    const stapel = () => {
      if (!haufen.size) return;
      for (const p of ps.values()) {
        const l = [];
        for (const q of haufen.values()) if (Math.abs(q[0] - p.x) < FERN) l.push(...q);
        if (l.length) sag(p, 'bb', l);
      }
      haufen.clear();
    };
    /* Was die Regeln melden. TNT zündet online nicht, damit alle Bauten stehen bleiben. */
    const melden = (was, x, y, z, w) => {
      if (was === 'knall') jeder(x, y, 40, 'knall', Math.round(x * C), Math.round(y * C), z);
      else if (was === 'ton') {
        if (toene++ < 10) jeder(y, z, 30, 'ton', x, Math.round(y * C), Math.round(z * C), w === undefined ? null : w);
      } else if (was === 'beute' && !frei) {
        let q = null, d = 9;
        for (const p of ps.values()) {
          const e = Math.hypot(p.x - x, p.y - y);
          if (e < d) {
            d = e;
            q = p;
          }
        }
        if (q) z.forEach(([n, k], i) => sag(q, 'plus', n, k, x, y - i));
      }
    };
    const dran = () => {
      M.g = g;
      Object.assign(M.um, { setze, sag: melden, tabu: M.tabu });
    };
    const start = () => {
      const s = { x: 0.5, y: M.hoehe(0) - 0.01 };
      for (let i = 0; i < M.WY && M.hits(s.x, s.y); i++) s.y--;
      return s;
    };
    // etwas Nachsicht, die Meldung hinkt hinterher
    const nah = (p, x, y) => Math.hypot(x + 0.5 - p.x, y + 1.5 - p.y) < M.REACH + 1.2;
    const feld = (p, x, y) => {
        ganz(x, -WEIT, M.GRENZE);
        ganz(y, 0, M.WY - 1);
        return nah(p, x, y);
      },
      platzDa = (p, x, y) => {
        const c = g.e.get(M.cxVon(x));
        if (g.en < VOLL || (c && c.has(y * M.CW + x - M.cxVon(x) * M.CW))) return true;
        sag(p, 'voll');
        return false;
      };
    const zahl = () => ({ ...M.zneu(), t: uhr() }),
      melde = p => {
        const z = p.mz;
        if (!z) return;
        p.mz = zahl();
        if (z.abgebaut || z.gebaut || z.besiegt || z.tiere || z.tiefe || z.weg > 20)
          zaehle(p, 'mc', {
            ...z, weg: Math.round(z.weg), zeit: Math.round(uhr() - z.t), online: 1, kreativ: frei ? 1 : 0, ziele: 0,
            fertig: 0,
          });
      };
    const anders = {
      // was eine Spielerin oder ein Spieler tun kann
      p(p, x, y, f, arm, k = 0) {
        // k: Kopf hoch oder runter, in Zwanzigsteln rad
        ganz(k, -18, 18);
        x = ganz(x, -WEIT * C, M.GRENZE * C) / C;
        y = ganz(y, -4000, (M.WY + 9) * C) / C;
        const s = start(),
          heim = Math.hypot(x - s.x, y - s.y) < 3,
          w = Math.hypot(x - p.x, y - p.y),
          lauf = p.weg.nimm(w);
        /* Weiter weg geht es nur nach Hause: an den Start oder in ein Bett */
        if (
          (!lauf && !heim && !(p.sprung.nimm() && M.at(Math.floor(x), Math.floor(y - 0.5)) === ID.bett)) ||
          M.hits(x, y, 0.2, 1.5)
        ) {
          sag(p, 'zurueck', Math.round(p.x * C), Math.round(p.y * C));
          return;
        }
        if (w) p.aktiv = uhr();
        if (lauf && !frei) p.mz.weg += Math.abs(x - p.x);
        p.x = x;
        p.y = y;
        p.f = f < 0 ? -1 : 1;
        p.k = k;
        p.arm = arm ? 1 : 0;
        const X = Math.floor(x);
        p.mz.tiefe = Math.max(p.mz.tiefe, Math.round(y - M.oben(X)));
        M.merkt(p.mz, 'bio', M.biom(X, y));
      },
      w(p) {
        // im Portal stehen. Weiter als sonst geht es nur hier, und wohin, sagt der Server.
        const z = M.reise(p.x, p.y);
        if (!z || !p.tor.nimm()) return;
        Object.assign(p, z === 'heim' ? start() : { x: z[0], y: z[1] });
        sag(p, 'portal', Math.round(p.x * C), Math.round(p.y * C));
      },
      // Bauten in einem Stück Welt
      c(p, cx) {
        ganz(cx, -WEIT / M.CW, M.GRENZE / M.CW);
        if (Math.abs(cx - M.cxVon(p.x)) <= NAH && p.karte.nimm()) sag(p, 'c', cx, M.pack(g.e.get(cx)));
      },
      a(p, x, y, st, ef, gl, be) {
        // abbauen, mit Stufe des Werkzeugs, Effizienz, Glück und Behutsamkeit
        const da = feld(p, x, y);
        ganz(st, 0, 5);
        ganz(ef, 0, M.VZ.effizienz.max);
        ganz(gl, 0, M.VZ.glueck.max);
        ganz(be, 0, 1);
        if (!da) return;
        const b = M.at(x, y), K = M.B[b];
        if (
          !b ||
          K.h > 1e8 ||
          (K.s || 0) > (frei ? 5 : st) ||
          M.tabu(x, y) ||
          !p.kraft.nimm(Math.min(1.6, frei ? 0.1 : M.dauer(b, st, ef) * 0.8)) ||
          !platzDa(p, x, y)
        ) {
          sag(p, 'b', x, y, b);
          return;
        }
        const l = M.abbau(x, y, be ? 0 : gl, be);
        if (!frei) l.forEach(([d, k], i) => sag(p, 'plus', d, k, x, y - i));
        M.zBlock(p.mz, b, l);
      },
      s(p, x, y, b) {
        // setzen
        const da = feld(p, x, y);
        ganz(b, 1, M.ANZ - 1);
        if (!da) return;
        if (
          !(M.B[b].fl ? b === ID.wasser && y <= M.GLUT : M.legbar(b)) ||
          !M.passt(x, y, b) ||
          M.tabu(x, y) ||
          (!M.B[b].soft && !M.B[b].halb && [...ps.values()].some(q => q !== p && M.steht(q, x, y))) ||
          !p.bau.nimm() ||
          !platzDa(p, x, y)
        ) {
          sag(p, 'b', x, y, M.at(x, y));
          sag(p, 'z', b);
          return;
        }
        setze(x, y, b);
        p.mz.gebaut++;
      },
      n(p, x, y, k) {
        // etwas benutzen: 0 Altar, 1 Knochenmehl, 2 Enderauge, 3 Schalter und Türen, 4 leerer Eimer, 5 Endkristall
        const da = feld(p, x, y);
        ganz(k, 0, 5);
        const mit = [0, 0, ID.auge, 0, ID.eimer, ID.endkristall][k], b = M.at(x, y);
        let ok = false;
        if (da && p.bau.nimm() && (k === 0 || platzDa(p, x, y)) && !M.tabu(x, y)) {
          if (k === 0) {
            if (b === ID.altar && !frei && M.rufe(x, y - 1)) jeder(x, y, 60, 'ruf');
          } else if (k === 1) M.reif(x, y);
          else if (k === 2) ok = M.setzeAuge(x, y);
          else if (k === 3) M.bediene(x, y);
          else if (k === 4) {
            if (b === ID.wasser || b === ID.lava) {
              setze(x, y, 0);
              ok = true;
              if (!frei) sag(p, 'plus', b === ID.lava ? ID.lavaeimer : ID.wassereimer, 1, x, y);
            }
          } else ok = M.beschwoere(p.x);
        }
        // hat nicht geklappt: Was er dafür hergegeben hat, bekommt er zurück
        if (mit && !ok) {
          sag(p, 'b', x, y, b);
          sag(p, 'z', mit);
        }
      },
      h(p, id, st, ...v) {
        // Tiere und Monster hauen, mit den Verzauberungen des Schwerts
        ganz(id, 0, 1e9);
        ganz(st, 0, 5);
        const V = {};
        ['schaerfe', 'rueckstoss', 'verbrennung', 'pluendern', 'schwung'].forEach((k, i) => {
          V[k] = ganz(v[i], 0, M.VZ[k].max);
        });
        const e = g.crit.find(e => e.id === id),
          A = e && M.MOB[e.typ];
        if (!e || A.gesch || Math.hypot(e.x - p.x, e.y - A.h / 2 - p.y + 1) > 5 + A.w || !p.hieb.nimm()) return;
        for (const o of [e, ...M.mitGetroffen(e, V)])
          if (M.treffer(o, p, frei ? 5 : o === e ? st : Math.max(0, st - 2), o === e ? V : {})) tot(p, o, V.pluendern);
      },
      /* Der eigene Skin, in Stücken: i von n. Entweder einer der Seite (nur der Name) oder ein PNG, siehe PNG64.
         Er bleibt im Speicher, solange man da ist, und geht nur an die anderen in derselben Welt */
      skin(p, i, n, arme, text) {
        ganz(n, 1, HAUTTEILE);
        ganz(i, 0, n - 1);
        ganz(arme, 0, 1);
        if (typeof text !== 'string' || text.length > 1800) throw UNFUG;
        if (i === 0) p.neueHaut = p.haeute.nimm() ? '' : null;
        if (typeof p.neueHaut !== 'string') return;
        p.neueHaut += text;
        if (i < n - 1) return;
        const d = p.neueHaut;
        p.neueHaut = null;
        if (d.length > HAUTMAX || (d !== 'justus' && d !== 'winter' && !PNG64.test(d))) throw UNFUG;
        p.haut = [arme, d];
        for (const q of ps.values()) if (q !== p) sag(q, 'skin', p.id, ...p.haut);
      },
    };
    const tot = (p, e, pl) => {
      const A = M.MOB[e.typ], id = e.id;
      if (e.typ === 'drache') {
        neu = true;
        alle(ps.values(), ['dr', g.dr]);
      }
      for (const q of ps.values()) {
        // bei Wächter und Drache bekommt jeder in der Nähe Beute
        const mit = q === p || (A.boss && Math.hypot(e.x - q.x, e.y - q.y) < (e.typ === 'drache' ? 150 : 40));
        sag(q, 'tot', id, TIER.indexOf(e.typ), mit ? 1 : 0);
        if (!mit || frei) continue;
        M.zTier(q.mz, e.typ);
        M.tierBeute(e.typ, pl).forEach(([n, k], i) => sag(q, 'plus', n, k, Math.floor(e.x), Math.floor(e.y - 1) - i));
      }
    };
    return {
      get voll() {
        return ps.size >= WELTVOLL;
      },
      get n() {
        return ps.size;
      },
      rein(p, k, wid, x, y) {
        dran();
        const s = start();
        p.name = eigen(p.name, ps.values());
        p.c = farbe(ps.values());
        // weiter, wo man aufgehört hat
        if (wid === g.id && x !== undefined) {
          x = ganz(x, -WEIT * C, M.GRENZE * C) / C;
          y = ganz(y, -4000, (M.WY + 9) * C) / C;
          if (!M.hits(x, y) && (x < WEIT || x > M.ENDM)) {
            s.x = x;
            s.y = y;
          }
        }
        Object.assign(p, s, {
          f: 1, arm: 0, k: 0, aktiv: uhr(), weg: vorrat(26, 24), sprung: vorrat(2, 0.1), tor: vorrat(3, 0.4),
          karte: vorrat(30, 5), kraft: vorrat(1.6, 1), bau: vorrat(8, 9), hieb: vorrat(3, 4), haeute: vorrat(4, 0.1), mz: zahl(),
        });
        sag(
          p,
          'welt',
          g.id,
          g.s,
          g.alt,
          Math.round(g.day * 1e4) / 1e4,
          p.id,
          Math.round(p.x * C),
          Math.round(p.y * C),
          [...ps.values()].map(q => [q.id, q.name, q.c, Math.round(q.x * C), Math.round(q.y * C)]),
          g.v1,
          g.dr,
          g.v2
        );
        alle(ps.values(), ['da', p.id, p.name, p.c, Math.round(p.x * C), Math.round(p.y * C)]);
        for (const q of ps.values()) if (q.haut) sag(p, 'skin', q.id, ...q.haut);
        sag(p, 'skins', 128); // eine Seite von früher überliest das, eine neue schickt darauf ihren Skin
        ps.set(p.id, p);
      },
      raus(p) {
        melde(p);
        ps.delete(p.id);
        alle(ps.values(), ['fort', p.id]);
        if (!ps.size) {
          g.crit = [];
          g.ch.clear();
          haufen.clear();
          this.sichern();
        }
      },
      text(p, art, ...m) {
        dran();
        wer = p.id;
        if (Object.hasOwn(anders, art)) anders[art](p, ...m);
        else throw UNFUG;
      },
      takt(dt, T) {
        if (!ps.size) return;
        dran();
        wer = toene = 0;
        g.day = (g.day + dt / M.TAG) % 1;
        const l = [...ps.values()];
        M.raeume(60 + l.length * 14);
        if (g.en < VOLL) {
          M.wachse(dt, l);
          M.gang(dt, l);
        }
        M.critters(dt, l);
        if ((tagT -= dt) <= 0) {
          tagT = 10;
          alle(l, ['tag', Math.round(g.day * 1e4) / 1e4]);
        }
        if ((sendT -= dt) > 0) return;
        sendT += 0.075;
        if (sendT < 0) sendT = 0;
        stapel();
        for (const p of l) {
          const da = [];
          for (const q of l)
            if (q !== p) {
              const m = [Math.round(q.x * C), Math.round(q.y * C), q.f, q.arm, q.k], z = m.join();
              if (p['s' + q.id] !== z) {
                p['s' + q.id] = z;
                da.push([q.id, ...m]);
              }
            }
          sag(
            p,
            't',
            rund(T),
            da,
            g.crit
              .filter(e => {
                const A = M.MOB[e.typ], r = A.boss || A.ding ? 130 : 34;
                return Math.abs(e.x - p.x) < r && Math.abs(e.y - p.y) < r;
              })
              .map(e => [
                e.id, TIER.indexOf(e.typ), Math.round(e.x * C), Math.round(e.y * C),
                (e.gr ? 1 : 0) | (e.b ? 2 : 0) | (e.zu > 0 ? 4 : 0) | (e.f > 0 ? 8 : 0), M.MOB[e.typ].boss ? e.hp : 0,
              ])
          );
        }
      },
      pflege() {
        for (const p of [...ps.values()]) {
          if (uhr() - p.aktiv > 1200) wirt.trenne(p.nr, 4001);
          else if (uhr() - p.mz.t > 120) melde(p);
        }
        if (neu && uhr() - gesichert > 15) this.sichern();
      },
      sichern() {
        if (!neu) return;
        M.g = g;
        const s = JSON.stringify({
          v: 2, id: g.id, s: g.s, alt: g.alt, v1: g.v1, v2: g.v2, dr: g.dr, oh: 1, day: g.day, e: M.alsText(),
        }),
          tag = datei + '-' + ['so', 'mo', 'di', 'mi', 'do', 'fr', 'sa'][new Date().getDay()];
        if (wirt.speichere(datei, s)) {
          neu = false;
          gesichert = uhr();
          // für jeden Wochentag eine Sicherung
          wirt.speichere(tag, s);
        }
      },
    };
  }
  const welten = { U4: bauwelt('welt-ueberleben', 'überleben'), K4: bauwelt('welt-kreativ', 'kreativ') };

  /* ---------- Fortnite: Warteraum und laufende Runden ---------- */
  // F: alle Regeln in einem Objekt, jeder Name kommt nur einmal vor. F3: was mit Höhe anders ist
  const F = Object.assign(
      {}, FN.werte, FN.gelaende, FN.leute, FN.bewegung, FN.beute, FN.schuss, FN.insel, FN.runde
    ),
    F3 = FN.hoehe,
    PLATZ = 16,
    RUNDEN = 6,
    SICHT = 1100,
    SICHT3 = 1500,
    G = Math.round,
    W = a => G((((a % TAU) + TAU) % TAU) * 1000),
    art = k => F.WK.indexOf(k);
  const farbe = ps => {
    const da = [...ps].map(p => p.c);
    let c = 0;
    while (c < 11 && da.includes(c)) c++;
    return c;
  };
  const runden = new Set(),
    laufend = () => [...runden].filter(r => r.laeuft);
  /* Ein Warteraum je Teamgröße m. Jeder sitzt in einem Team, tm zählt von 0. leer sind die Teams, die keine Computer
     dazubekommen sollen. */
  const raum = (m, d3) => ({
      m,
      d3,
      ps: new Map(),
      start: 0,
      seit: 0,
      leer: new Set(),
      plaetze: Math.ceil(PLATZ / m),
      get voll() {
        return this.ps.size >= PLATZ || laufend().length >= RUNDEN;
      },
      zahl() {
        const n = [];
        for (const p of this.ps.values()) n[p.tm] = (n[p.tm] || 0) + 1;
        return n;
      },
      rein(p, lv) {
        p.lv = ganz(lv, 0, 2);
        p.m = m;
        p.name = eigen(p.roh || (p.roh = p.name), this.ps.values());
        p.c = farbe(this.ps.values());
        p.bereit = false;
        p.seit = uhr();
        p.ort = this;
        p.wahl = vorrat(4, 2);
        const n = this.zahl();
        p.tm = 0;
        while ((n[p.tm] || 0) >= m) p.tm++;
        this.ps.set(p.id, p);
        this.plan();
      },
      raus(p) {
        this.ps.delete(p.id);
        this.plan();
      },
      text(p, art, a, b) {
        // jede Änderung geht an alle im Raum: darum nicht beliebig oft
        if ((art !== 'bereit' && art !== 'team' && art !== 'fuell') || !p.wahl.nimm()) return;
        if (art === 'bereit') {
          ganz(b, 0, 2);
          if (p.bereit === !!a && p.lv === b) return;
          p.bereit = !!a;
          p.lv = b;
          this.plan();
        } else if (art === 'team') {
          ganz(a, 0, this.plaetze - 1);
          if (p.tm === a || (this.zahl()[a] || 0) >= m) return;
          p.tm = a;
          this.plan();
        } else if (art === 'fuell') {
          const v = !a;
          if (this.leer.has(p.tm) === v) return;
          v ? this.leer.add(p.tm) : this.leer.delete(p.tm);
          this.plan();
        }
      },
      schwer() {
        const l = [...this.ps.values()];
        return l.length ? G(l.reduce((s, p) => s + p.lv, 0) / l.length) : 1;
      },
      /* Sind alle bereit, geht es gleich los. Spätestens eine halbe Minute nach dem Ersten, damit keiner den Start
         aufhalten kann. */
      plan() {
        const l = [...this.ps.values()],
          n = l.filter(p => p.bereit).length,
          j = uhr();
        if (!n) this.seit = this.start = 0;
        else {
          if (!this.seit) this.seit = j;
          const ende = this.seit + 30;
          this.start = n < l.length ? ende : Math.min(ende, this.start && this.start < ende ? this.start : j + 4);
        }
        const z = this.zahl();
        for (const t of [...this.leer]) if (!z[t]) this.leer.delete(t);
        const liste = l.map(p => [p.id, p.name, p.c, p.bereit ? 1 : 0, p.tm]),
          fu = [...Array(this.plaetze)].map((_, t) => (this.leer.has(t) ? 0 : 1)),
          drin = laufend().reduce((s, r) => s + r.n, 0);
        for (const p of l)
          sag(
            p,
            'raum',
            liste,
            p.id,
            this.start ? Math.max(0, rund(this.start - j)) : null,
            this.schwer(),
            drin,
            m,
            fu
          );
      },
      takt(dt, T) {
        if (!this.start || T < this.start || laufend().length >= RUNDEN) return;
        const l = [...this.ps.values()], lv = this.schwer(), leer = new Set(this.leer);
        this.ps.clear();
        this.leer.clear();
        this.start = this.seit = 0;
        runden.add(insel(l, lv, m, leer, d3));
      },
      pflege() {
        for (const p of [...this.ps.values()]) if (uhr() - p.seit > 900) wirt.trenne(p.nr, 4001);
      },
      sichern() {},
    }),
    warte = [null, raum(1), raum(2), raum(3), raum(4)],
    warte3 = [null, raum(1, 1), raum(2, 1), raum(3, 1), raum(4, 1)];
  /* Eine Runde. ps sind die Verbindungen, p.e ist die Figur dazu, p.auge die, der jemand nach dem Ausscheiden zuschaut.
     */
  /* d3: dieselbe Runde in 3D. Dann rechnen die Regeln aus 3d/hoehe.js mit: Jede Stelle hat eine Höhe, Schüsse eine
     Neigung. */
  function insel(leute_, lv, M, leer, d3) {
    const WR = d3 ? warte3 : warte,
      ps = new Set(leute_),
      saat = Math.floor(Math.random() * 2 ** 31),
      a = rnd(0, TAU),
      q = rnd(-600, 600),
      t0 = uhr(),
      I = F.saat(saat, F.island),
      quer = F.quer(I);
    F.runde(I, F.LV[lv], a, q);
    const { g } = FN;
    g.mode = 'run';
    g.tg = M;
    g.fly.t = -1.5;
    g.st.wait += 5;
    const nach = new Map(), fuell = [];
    for (const p of ps) nach.set(p.tm, [...(nach.get(p.tm) || []), p]);
    // Teams ohne Lücken neu nummeriert
    for (const t of [...nach.keys()].sort((x, y) => x - y)) {
      const T = F.team(
        nach.get(t).map(p => (p.e = F.person(p.name, F.COL[p.c], { f: p.c, mensch: true, wait: true, iv: 0, wer: p })))
      );
      g.all.push(...T.ms);
      fuell[T.id] = !leer.has(t);
    }
    F.aufstellen(fuell, F.ALLE, G(560 * F.LV[lv].boss * (1 + 0.15 * (ps.size - 1))));
    let aus = 0, war = false, schritte = 0;
    const kr = () => F.KR.map(k => rund(g.st[k] || 0)),
      an = (e, ...m) => {
        if (e.wer && ps.has(e.wer)) sag(e.wer, ...m);
      },
      blick = p => p.auge || p.e;
    const nah = (o, R, m, ausser) => {
      const s = JSON.stringify(m);
      for (const p of ps) if (p !== ausser && dist(blick(p), o) < R) wirt.sende(p.nr, s);
    };
    const hp = v => Math.max(0, Math.ceil(v * 10) / 10),
      lebende = () => g.all.filter(e => !e.dead);
    const waffen = (e, rel) => {
      const i = e.i !== e.iv ? e.i : -1;
      e.iv = e.i;
      an(
        e,
        'waf',
        i,
        e.w.map(w => (w ? [art(w.k), w.r, w.m] : 0)),
        ...(rel == null ? [] : [G(Math.max(0, rel) * 100)])
      );
    };
    /* Wem schaut p als Nächstes zu: erst dem eigenen Team, dann dem, der einen erwischt hat, dann anderen Menschen */
    const naechster = (e, p) => {
      const l = lebende().filter(x => !x.wait),
        T = l.filter(x => x.tm === p.e.tm && x !== p.e),
        k = e && e.last,
        m = l.filter(x => x.mensch),
        w = T.length ? T : k && !k.npc && l.includes(k) ? [k] : m.length ? m : l;
      return w.length ? w[(w.indexOf(e) + 1) % w.length] : null;
    };
    const fertig = (e, platz) => {
      if (e.fertig || !e.wer || !ps.has(e.wer)) return;
      e.fertig = 1;
      an(e, 'ende', platz, e.k, blick(e.wer).id);
      zaehle(e.wer, 'fn', {
        m: M, platz, von: g.teams.length, lv, k: e.k || 0, dmg: Math.round(e.dmg || 0),
        boss: g.boss.dead && g.boss.last === e ? 1 : 0, truhen: e.truhen || 0, hilfen: e.hilfen || 0,
        zeit: Math.round(uhr() - t0), on: 1,
      });
    };
    const schluss = () => {
      aus = uhr();
      const W = g.teams.filter(t => !t.aus),
        w = W.length === 1 ? W[0] : null;
      for (const p of ps) {
        const T = g.teams[p.e.tm];
        fertig(p.e, T.aus ? T.place : T === w ? 1 : W.length);
      }
      for (const p of ps) if (!w || p.e.tm !== w.id) sag(p, 'aus', w ? w.ms[0].id : -1);
      WR[M].plan();
    };
    const melde = {
      // was die Regeln melden, geht an alle, die es sehen oder hören können
      f(e, x, y, z, k, r, s, sv) {
        const kopf = d3
            ? [G(x), G(y), G(z * 100), W(e.a), G(clamp(e.pt || 0, -1.4, 1.4) * 1000)]
            : [G(x), G(y), W(e.a)],
          kugeln = d3 ? s.flatMap((d, i) => [G(d * 1000), G((sv[i] || 0) * 1000)]) : s.map(d => G(d * 1000));
        nah({ x, y }, F.WP[k].rng + 750, ['f', e.id, ...kopf, art(k), r, ...kugeln], e.wer);
      },
      it(o) {
        alle(ps, ['it', o.id, G(o.x), G(o.y), o.k, ...(o.k === 'w' ? [art(o.w.k), o.w.r, o.w.m] : [o.big ? 1 : 0])]);
      },
      nimm(e, o) {
        if (o.k === 'w') waffen(e);
        an(e, 'iw', o.id, 1);
        alle(ps, ['iw', o.id], e.wer);
      },
      br(o) {
        alle(ps, ['br', o.id]);
      },
      fa(o) {
        alle(ps, ['fa', o.id]);
      },
      ho(e, b) {
        nah(b, 600, ['ho', e.id, b.id], e.wer);
      },
      wa(o) {
        if (d3) o.ab = uhr();
        alle(ps, ['wa', o.id, G(o.x), G(o.y), W(o.a)]);
      },
      tu(c) {
        alle(ps, ['tu', c.id]);
      },
      tr(e, d, by, x, y, hoch, blau, glas) {
        const f = (hoch ? 1 : 0) | (blau ? 2 : 0) | (glas ? 4 : 0), D = Math.max(1, G(d));
        if (by) an(by, 'tr', e.id, D, G(x), G(y), f);
        an(e, 'au', D, G(x), G(y), f, by ? by.id : -1, hp(e.hp), hp(e.sh));
      },
      zap(e, d) {
        an(e, 'zap', d, hp(e.hp));
      },
      st() {
        alle(ps, ['st', ...kr()]);
      },
      raus(e, by) {
        alle(ps, ['raus', e.id, e.weg ? -2 : by ? by.id : -1, lebende().length]);
      },
      platz(e, T) {
        for (const p of ps)
          if (p.auge === e || p.e === e) {
            p.auge = naechster(e, p);
            if (p.e !== e && p.auge) sag(p, 'auge', p.auge.id);
          }
        // raus, aber das Team lebt: zuschauen
        if (T.aus) {
          for (const x of T.ms) if (x.dead) fertig(x, T.place);
        } else if (e.wer && ps.has(e.wer)) an(e, 'tot', blick(e.wer).id);
        if (!aus && (g.teams.filter(t => !t.aus).length < 2 || !g.all.some(x => x.mensch && !x.dead))) schluss();
      },
      nieder(e, by) {
        alle(ps, ['nieder', e.id, by ? by.id : -1]);
      },
      auf(e, by) {
        alle(ps, ['auf', e.id, by.id]);
      },
      wach(e) {
        nah(e, 1600, ['wach']);
      },
      wut(e, neu) {
        alle(ps, ['wut', neu.map(n => [G(n.x), G(n.y)])]);
      },
      kranz(e, a) {
        nah(e, 1600, ['kranz', W(a)]);
      },
      zo(e, d, zs) {
        nah(e, 1600, ['zo', G(d * 100), zs.map(z => [z.k === 'blitz' ? 1 : 0, G(z.x), G(z.y), z.r, G(z.l * 100)])]);
      },
      stoss(e, x, y) {
        e.wer.weg.v += 130;
        e.wer.tst = uhr();
        an(e, 'stoss', G(x), G(y));
      },
    };
    // was hier fehlt, zeigt jeder Browser von selbst
    const funk = (art, ...m) => melde[art] && melde[art](...m),
      hinein = () => {
        FN.g = g;
        FN.funk = funk;
        if (d3) g.raum = F3.raum;
      };
    const ab = e => {
      const P = g.plane;
      e.wait = false;
      e.a = P.a;
      e.wer.flug = vorrat(260, 660);
      if (d3) {
        F3.ab3(e, P.x, P.y);
        e.dauer = F3.LUFTMAX;
        e.wer.tAb = uhr();
      } else {
        e.x = P.x;
        e.y = P.y;
        e.air = e.dauer = 4.2;
      }
    };
    /* Haltung übernehmen (0 aufrecht, 1 Sprint, 2 geduckt, 3 rutscht, 4 zieht sich hoch) und damit das Höchsttempo: das
       aus der Tabelle und ein Zehntel dazu. Was ungleichmäßig ankommt, gleicht der Vorrat aus.
       Ohne Ausdauer gibt es keinen Sprint, gerutscht wird nur aus dem Sprint heraus und nicht endlos. Die Ausdauer zählt
       der Server selbst (takt) */
    const B = F.GANG,
      TEMPO = [B.lauf, B.sprint, B.duck, B.rutsch, B.lauf],
      RMAX = 3,
      stelle = (p, e, h) => {
        const T = uhr();
        // eine Sekunde Spielraum für Verzögerungen, danach erst wieder ab null
        if (e.puste <= -1) p.matt = true;
        else if (e.puste >= 0) p.matt = false;
        if (e.down || e.air > 0 || (h === 1 && p.matt)) h = 0;
        if (h === 3) {
          if (e.hal === 1) p.tr0 = T;
          else if (e.hal !== 3 || T - p.tr0 > RMAX) h = 2;
        }
        p.weg.nimm(0);
        p.weg.r = TEMPO[h] * (e.crown ? B.krone : 1) * 1.1;
        e.hal = h;
      };
    /* Neue Stelle annehmen, wenn sie zu Fuß oder am Schirm erreichbar ist und nicht in einer Wand liegt */
    const gehe = (p, e, x, y, a) => {
      ganz(x, -6000, 6000);
      ganz(y, -6000, 6000);
      ganz(a, 0, 6284);
      const d = Math.hypot(x - e.x, y - e.y), luft = e.air > 0, T = uhr(), z = { x, y };
      e.a = a / 1000;
      if (!luft) F.shove(z);
      if (
        !(luft ? p.flug : e.down ? p.kriech : p.weg).nimm(d) ||
        Math.hypot(z.x - x, z.y - y) > 17 ||
        !(luft || frei2(e, x, y))
      ) {
        if (T - (p.korr || 0) > 0.15) {
          p.korr = T;
          an(e, 'zurueck', G(e.x), G(e.y));
        }
        return;
      }
      const dt = Math.max(0.03, T - (p.pT || 0));
      p.pT = T;
      if (dt < 0.5) {
        e.vx = (x - e.x) / dt;
        e.vy = (y - e.y) / dt;
      }
      e.x = x;
      e.y = y;
      if (!luft) {
        e.z = F.H(x, y);
        e.wet = F.wet(x, y);
      }
    };
    /* 3D: dazu die Höhe z (in Hundertsteln einer Stufe). Nie im Boden, und zu Fuß nie höher als die Flugbahn eines
       Sprungs vom letzten Halt aus.
       Am Schirm geht es nur abwärts, und mindestens so schnell wie mit offenem Schirm. Wer unten ankommt, ist gelandet.
       */
    /* Flugbahn: so hoch über dem Absprung kann man t Sekunden später höchstens sein, danach geht es abwärts bis zum
       höchsten Falltempo */
    const SPRUNG = F3.JV ** 2 / 2 / F3.GRAV,
      bogen = t => {
        const u = Math.min(t, (F3.JV + F3.FALL) / F3.GRAV);
        return t < F3.JV / F3.GRAV ? SPRUNG : F3.JV * u - (F3.GRAV / 2) * u * u - F3.FALL * (t - u);
      };
    /* Letzter Halt: Höhe zb, Zeit tb, Flugzeit seitdem tl. tr: davon auf einem Dach zur Kante gerutscht. zh ist der
       höchste Punkt seitdem, zk die Höhe, in der sie nach einer Kante griff, tk die Zeit daran */
    const halt = (p, z, T) => {
      p.zb = p.zh = z;
      p.tb = T;
      p.tl = p.tr = p.tk = 0;
      p.zk = null;
    };
    /* Ist in Reichweite eine Kante, an der man sich in Höhe h noch hochzieht? */
    const KANTE = [...Array(8)].map((_, i) => [Math.cos((i * TAU) / 8) * 20, Math.sin((i * TAU) / 8) * 20]),
      kante = (p, x, y, h) =>
        KANTE.some(([u, v]) => {
          const o = F3.oben(x + u, y + v);
          return o > h - 0.08 && o < p.zk + F3.KLETTER + 0.35;
        });
    /* Höchster Boden auf dem Weg zum neuen Ort (oder etwas zum Draufstehen), höchstens so hoch wie die Füße. Auch dicht
       daneben (r): die Orte sind gerundet, und der Weg war nicht genau gerade. Wer sich kaum bewegt, bekommt nur die
       Rundung, sonst könnte man neben einer Kante in der Luft stehen */
    const DANEBEN = [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]],
      stufe = (e, x, y, h) => {
        const weg = Math.hypot(x - e.x, y - e.y),
          n = Math.max(1, Math.ceil(weg / 4)),
          r = Math.min(2, 0.75 + weg / 4),
          m = Math.max(e.z, h) + 0.05;
        let s = -9;
        for (let i = 0; i <= n; i++) {
          const u = e.x + ((x - e.x) * i) / n, v = e.y + ((y - e.y) * i) / n;
          for (const [c, d] of DANEBEN) {
            const b = F3.boden(u + c * r, v + d * r, m - F3.STEP);
            if (b > s && b <= m) s = b;
          }
          const o = F3.oben(u, v, F3.RS + 1 + r);
          if (o > s && o <= m) s = o;
        }
        return s;
      };
    /* Auf einem Dach, einem Zelt oder Lava kann man nicht stehen, nur kurz zur Kante rutschen (schub3) */
    const rutscht = (x, y, h) => {
      const o = F3.dach3(x, y, h + 0.03, 18);
      return !!o && h - F3.mass(o).o < 0.03;
    };
    /* Böden unter einem gerundeten Ort: der wahre Ort liegt bis zu einem halben Punkt daneben, an einer Kante also
       vielleicht auf der anderen Seite.
       Passt die Höhe nicht zum Boden genau dort, zählen auch die Ecken ringsum. */
    const ECKEN = [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]],
      boeden = (x, y, h) => {
        const b = F3.boden(x, y, h + 0.05);
        if (Math.abs(b - h) <= 0.05) return [b];
        const l = [b];
        for (const [u, v] of ECKEN) l.push(F3.boden(x + u, y + v, h + 0.05));
        return l;
      };
    /* Der Weg zum neuen Ort: an keiner Stelle tief in einem Hindernis. Geprüft alle 8 Einheiten. Unterwegs gilt die
       höhere von beiden Höhen, aber höchstens ein Sprung über dem Boden dort:
       Wer klettert, ist erst oben, wenn der Boden oben ist, und kommt so nicht über eine Wand am Fuß des Hangs. Wände,
       die gerade erst gebaut wurden, kennt der Browser vielleicht noch nicht. */
    const JUNG = 0.4,
      frei3 = (e, x, y, h) => {
        const n = Math.max(1, Math.ceil(Math.hypot(x - e.x, y - e.y) / 8)),
          z = Math.max(e.z, h),
          jung = uhr() - JUNG,
          // schon: hat jemand genau auf die Figur gebaut, darf sie aus dieser Wand heraus, auf welcher
          // Seite auch immer. Nur aus Wänden: im Haus kommt niemand einen Schritt weit
          schon = F3.drin3({ z: e.z, jung }, e.x, e.y, 17).filter(o => o.t === 'wall');
        if (!F.inside(x, y, 1.01)) return false;
        for (let i = 1; i <= n; i++) {
          const t = i / n,
            u = e.x + (x - e.x) * t,
            v = e.y + (y - e.y) * t,
            w = h > e.z ? e.z : e.z + (h - e.z) * t,
            q = { z: i === n ? h : Math.min(z, Math.max(w, F3.oben(u, v)) + SPRUNG), jung };
          if (F3.drin3(q, u, v, 17).some(o => !schon.includes(o))) return false;
        }
        return true;
      },
      /* Dasselbe in 2D, ohne Höhe. -2 heißt: tiefer als 17 im Hindernis, denn die Figur ist 15 breit. Das Ziel selbst
         prüft gehe */
      frei2 = (e, x, y) => {
        const n = Math.ceil(Math.hypot(x - e.x, y - e.y) / 8),
          jung = uhr() - JUNG,
          drin = (u, v) => F.at(u, v).filter(o => !(o.ab > jung) && F.hitBox(o, u, v, -2)),
          schon = drin(e.x, e.y);
        for (let i = 1; i < n; i++)
          if (drin(e.x + ((x - e.x) * i) / n, e.y + ((y - e.y) * i) / n).some(o => !schon.includes(o))) return false;
        return true;
      };
    const TIEF = -1.5; // so tief liegt kein Boden auf der Insel (gemessen: -1 in Senken)
    const gehe3 = (p, e, x, y, z, a, pt) => {
      let sturz = 0;
      const landet = (z, T) => {
        sturz = Math.max(sturz, F.fallSchaden(p.zh - z));
        halt(p, z, T);
      };
      ganz(x, -6000, 6000);
      ganz(y, -6000, 6000);
      ganz(z, -500, 2600);
      ganz(a, 0, 6284);
      if (pt != null) e.pt = ganz(pt, -1400, 1400) / 1000;
      const d = Math.hypot(x - e.x, y - e.y), luft = e.air > 0, T = uhr();
      e.a = a / 1000;
      /* Nach einer Korrektur zu Fuß kommen bei langsamer Leitung noch Orte an, die der Browser vorher abgeschickt hat.
         Sie zählen nicht, sonst liefe die Figur weiter, während der Browser zurückspringt, und die nächste Korrektur
         wäre fällig */
      const zurueck = () => {
        if (T - (p.korr || 0) > 0.15) {
          p.korr = T;
          p.warte = luft ? null : { x: e.x, y: e.y, bis: T + 0.5 };
          an(e, 'zurueck', G(e.x), G(e.y), G(e.z * 100));
        }
      };
      if (p.warte) {
        if (!luft && T < p.warte.bis && Math.hypot(x - p.warte.x, y - p.warte.y) > 14) return false;
        p.warte = null;
      }
      /* Die Figur bei (u, v) auf den Boden stellen. Erst die Höhe, dann die Tiefe: über einem Dach ist überall Platz,
         darunter steckt sie im Haus. such: auch daneben suchen. Zurück kommt, ob sie dort frei steht */
      const stell = (u, v, w, such) => {
        e.x = u;
        e.y = v;
        e.z = w;
        for (let k = 0; k < 3; k++) {
          e.z = F3.boden(e.x, e.y, Math.max(e.z, F.H(e.x, e.y)));
          if (F3.tief3(e, e.x, e.y) <= 2) return true;
          if (!such || !F3.platz3(e, e.x, e.y)) return false;
        }
        return false;
      };
      /* Abgelehnt. Zu Fuß steht die Figur danach am Boden und in keinem Hindernis, sonst passte auch der nächste
         ehrliche Schritt nicht. Der Reihe nach: wo sie ist, auf ihrem letzten freien Platz oder dicht daneben,
         dicht neben der Stelle, wo sie ist, und zuletzt dort, wo der Browser sie sieht (nur nah und nicht durch Haus
         oder Mauer). Gerechnet wird nur, wenn auch eine Korrektur hinausgeht */
      const nein = () => {
        if (!luft && T - (p.korr || 0) > 0.15) {
          const { x: u, y: v, z: w } = e,
            f = p.frei,
            nah = Math.hypot(x - u, y - v) < 60 && !F3.quer3(e, u, v, x, y, true);
          if (
            !stell(u, v, w) &&
            !(f && Math.hypot(f.x - u, f.y - v) < 130 && stell(f.x, f.y, f.z, true)) &&
            !stell(u, v, w, true) &&
            !(nah && stell(x, y, w))
          )
            stell(u, v, w);
          halt(p, e.z, T);
        }
        zurueck();
        return false;
      };
      // tst: der Stampfer des Königs stößt auch Verwundete weiter, als sie kriechen könnten
      if (!(luft ? p.flug : e.down && T - (p.tst || 0) > 1 ? p.kriech : p.weg).nimm(d)) return nein();
      // b ist der tiefste Boden. Mit auf(t) steht man auf einem davon
      let h = z / 100,
        neu = false;
      const L = boeden(x, y, h),
        b = Math.min(...L),
        auf = t => h <= b + t || L.some(s => Math.abs(s - h) <= t);
      if (luft) {
        if (h > e.z + 0.05) {
          h = e.z;
          neu = true;
        }
        const ta = T - (p.tAb || T), m = F3.FLUGZ + 0.5 - F3.SCHIRM * 0.8 * ta;
        if (h > m) {
          h = Math.max(b, m);
          neu = true;
        }
        /* Abwärts höchstens im freien Fall. Der Schirm geht spätestens OFFEN über dem tiefsten Boden auf (1.2 für das
           Abbremsen), danach geht es langsamer */
        const tz = ta + 0.35,
          lo =
            Math.max(
              F3.FLUGZ - F3.FREI * tz,
              TIEF + F3.OFFEN - 1.2 - F3.SCHIRM * Math.max(0, tz - (F3.FLUGZ - TIEF - F3.OFFEN) / F3.FREI)
            ) - 0.3;
        if (h < lo) {
          h = Math.min(e.z, lo);
          neu = true;
        }
        if (auf(0.05)) {
          e.x = x;
          e.y = y;
          e.z = Math.max(b, h);
          F3.landen3(e);
          e.grace = 10;
          halt(p, e.z, T);
          p.pT = T;
          if (neu) zurueck();
          return true;
        }
      } else {
        if (b > e.z + F3.KLETTER + 0.35) return nein(); // so hoch kommt man von hier aus nicht
        if (h < b - 0.3) {
          h = b;
          neu = true;
        }
        // höher als Klettern geht nicht auf einmal, und nie unter den Boden
        if (h > e.z + F3.KLETTER + 0.35) {
          h = Math.max(b, e.z);
          neu = true;
        }
        // nach einer Landung durch den Server oder in einer neuen Runde
        if (p.tb == null || p.tb < (p.tAb || 0)) halt(p, e.z, T);
        const steht = auf(0.08);
        if (!steht) {
          // in der Luft
          const lu = Math.max(0, T - (p.pT || T)),
            s = stufe(e, x, y, h);
          if (Math.max(0, e.z - s) + Math.max(0, h - s) <= 7 * clamp(lu, 0.05, 0.12) + 0.15)
            landet(s, T); // zwischen zwei Meldungen aufgesetzt und gleich wieder abgesprungen
          else if (p.tr < 0.3 && rutscht(x, y, h)) p.tr += lu;
          // stockt das Netz, ist das keine Flugzeit. Das gilt aber nur ab und zu
          else p.tl += lu > 0.12 && p.luecke.nimm(lu - 0.12) ? 0.12 : lu;
          // lässt sie los, fällt sie von hier aus
          if (e.hal === 4) {
            if (p.zk == null) p.zk = e.z;
            p.tk += lu;
            if (p.tk < B.klettern * F3.KLETTER + 0.5 && kante(p, x, y, h)) {
              p.zb = Math.max(p.zb, h);
              p.tl = 0;
            }
          }
          const hoch = p.zb + bogen(p.tl - 0.2 - B.nachsicht) + 0.02;
          p.zh = Math.max(p.zh, Math.min(h, hoch));
          // knapp darüber: still kappen
          if (h > hoch) {
            if (h > hoch + 0.25) neu = true;
            h = Math.max(b, hoch);
          }
        }
        if (!frei3(e, x, y, h)) return nein();
        if (steht) landet(h, T);
        if (F3.tief3({ z: h }, x, y) <= 2) p.frei = { x, y, z: h };
      }
      const dt = Math.max(0.03, T - (p.pT || 0));
      p.pT = T;
      if (dt < 0.5) {
        e.vx = (x - e.x) / dt;
        e.vy = (y - e.y) / dt;
      }
      e.x = x;
      e.y = y;
      e.z = h;
      if (!luft) {
        e.gr = auf(0.08);
        e.wet = e.gr && F.wet(x, y) && h < F.H(x, y) - 0.1;
      }
      if (neu) zurueck();
      if (sturz) F.hurt(e, sturz, null);
      return true;
    };
    const tut3 = {
      // in 3D: Orte mit Höhe und Neigung
      p(p, e, x, y, z, a, pt, mv) {
        ganz(mv, 0, 19);
        if (e.air > 0) e.fs = mv & 2 ? 1 : 0;
        stelle(p, e, mv >> 2);
        gehe3(p, e, x, y, z, a, pt);
        e.mv = !!(mv & 1);
      },
      f(p, e, x, y, z, a, pt, T, ...q) {
        const w = e.w[e.i], K = w && F.WP[w.k];
        if (!K || e.air > 0 || e.down) return;
        if (q.length > 16) throw UNFUG;
        for (const v of q) ganz(v, -2000, 2000);
        ganz(T, 0, 1e15);
        // abgelehnt, oder der Schuss kam noch mit der alten Waffe: der Browser bekommt den echten Stand
        const m = Math.ceil(K.spr * 1000),
          s = [],
          sv = [];
        if (!gehe3(p, e, x, y, z, a, pt) || F.voll(e) || q.length !== 2 * (K.p || 1) || q.some(v => v < -m || v > m)) {
          waffen(e, e.rel || 0);
          return;
        }
        if (e.dead || e.down) return;
        for (let i = 0; i < q.length; i += 2) {
          s.push(q[i] / 1000);
          sv.push(q[i + 1] / 1000);
        }
        if (e.rel > 0 && e.rel < 0.16) {
          e.rel = 0;
          w.m = K.mag;
        }
        if (e.rel > 0 || w.m <= 0 || e.cd > 0.09) {
          waffen(e, e.rel);
          return;
        }
        const vor = e.cd;
        F.feuer(e, s, sv, clamp(uhr() - T / 1000, 0, 0.35));
        e.cd += clamp(vor, -0.06, 0.09);
      },
      w(p, e, x, y, z, a) {
        if (e.air > 0 || e.down) return;
        if (gehe3(p, e, x, y, z, a, null)) F.wall(e);
      },
      h(p, e, id) {
        const b = g.I.ob.find(o => o.id === ganz(id, 0, 1e9));
        if (
          b &&
          !(e.air > 0) &&
          !e.down &&
          F.hart(b) &&
          F.hitBox(b, e.x, e.y, 40) &&
          Math.abs(e.z - F3.mass(b).u) < 1.6 &&
          p.axt.nimm()
        )
          F.hacken(e, b);
      },
    };
    const tut = {
      // was die Spieler melden
      p(p, e, x, y, a, mv) {
        ganz(mv, 0, 19);
        stelle(p, e, mv >> 2);
        gehe(p, e, x, y, a);
        e.mv = !!(mv & 1);
      },
      f(p, e, x, y, a, T, ...s) {
        const w = e.w[e.i], K = w && F.WP[w.k];
        if (!K || e.air > 0 || e.down) return;
        gehe(p, e, x, y, a);
        if (s.length > 8) throw UNFUG;
        for (const d of s) ganz(d, -2000, 2000);
        ganz(T, 0, 1e15);
        // abgelehnt, oder der Schuss kam noch mit der alten Waffe: der Browser bekommt den echten Stand
        const m = Math.ceil(K.spr * 1000);
        if (F.voll(e) || s.length !== (K.p || 1) || s.some(d => d < -m || d > m)) {
          waffen(e, e.rel || 0);
          return;
        }
        s = s.map(d => d / 1000);
        if (e.rel > 0 && e.rel < 0.16) {
          e.rel = 0;
          w.m = K.mag;
        }
        if (e.rel > 0 || w.m <= 0 || e.cd > 0.09) {
          waffen(e, e.rel);
          return;
        }
        const vor = e.cd;
        F.feuer(e, s, [], clamp(uhr() - T / 1000, 0, 0.35));
        e.cd += clamp(vor, -0.06, 0.09);
      },
      r(p, e) {
        F.lade(e);
      },
      i(p, e, i) {
        e.i = e.iv = ganz(i, 0, 2);
        e.rel = 0;
      },
      e(p, e) {
        const o = e.offer;
        if (o && !o.gone && g.I.items.includes(o) && dist(o, e) < 60) {
          F.tausch(e, o);
          waffen(e);
        }
      },
      w(p, e, x, y, a) {
        if (e.air > 0 || e.down) return;
        gehe(p, e, x, y, a);
        F.wall(e);
      },
      // ob es klappt, prüfen die Regeln bei jedem Schritt
      hilf(p, e, id) {
        if (id === -1) {
          e.hilft = null;
          return;
        }
        const o = g.men[ganz(id, 0, 1e4)];
        e.hilft = o && F.freund(e, o) && o.down && !o.dead && !e.down ? o : null;
      },
      h(p, e, id) {
        const b = g.I.ob.find(o => o.id === ganz(id, 0, 1e9));
        if (b && !(e.air > 0) && !e.down && F.hart(b) && F.hitBox(b, e.x, e.y, 40) && p.axt.nimm()) F.hacken(e, b);
      },
    };
    const r = {
      get n() {
        return ps.size;
      },
      get laeuft() {
        return !aus;
      },
      text(p, art, ...m) {
        if (art === 'neu') {
          if (WR[M].ps.size >= PLATZ) {
            wirt.trenne(p.nr, 4002);
            return;
          }
          r.raus(p);
          p.auge = p.e = null;
          WR[M].rein(p, p.lv);
          return;
        }
        const e = p.e;
        hinein();
        if (art === 'auge') {
          if (e.dead && !aus) {
            p.auge = naechster(p.auge, p);
            if (p.auge) sag(p, 'auge', p.auge.id);
          }
          return;
        }
        if (art === 'j') {
          if (e.wait && g.plane && F.inside(g.plane.x, g.plane.y, 1.12)) ab(e);
          return;
        }
        const T_ = d3 && Object.hasOwn(tut3, art) ? tut3 : tut;
        if (!Object.hasOwn(T_, art)) throw UNFUG;
        if (!e.dead && !e.wait && !aus) T_[art](p, e, ...m);
      },
      raus(p) {
        ps.delete(p);
        const e = p.e;
        if (e && !e.dead && !aus) {
          hinein();
          e.weg = 1;
          e.wait = false;
          F.out(e, e.down ? e.kn : null);
        }
        if (!ps.size) runden.delete(r);
        WR[M].plan();
      },
      takt(dt, T) {
        // etwas schnellere Erholung gleicht Verzögerungen aus
        if (aus) return;
        hinein();
        for (const { e } of ps) F.kraft(e, F.haltung(e) % 2 ? dt : dt * 1.15);
        F.schritt(dt, T);
        if (aus) return;
        // wer schläft, springt am Ende der Insel
        const P = g.plane,
          drin = !!P && F.inside(P.x, P.y, 0.94);
        if (war && !drin)
          for (const p of ps)
            if (p.e.wait && !p.e.dead) {
              if (!g.plane) g.plane = { x: 0, y: 0, a: 0 };
              ab(p.e);
              sag(p, 'ab', G(p.e.x), G(p.e.y));
            }
        war = drin;
        if (++schritte % 120 === 0) melde.st();
        if (schritte % 2) return;
        for (const p of ps) {
          // wer in der Luft verstummt, sinkt zu Boden, von einem Dach aus daneben. Fallschaden gibt es trotzdem
          const o = blick(p),
            oben = p.e.wait || p.e.air > 0,
            l = [],
            SI = d3 ? SICHT3 : SICHT;
          if (!o) continue;
          if (T - (p.pT || 0) > 0.7) {
            const q = p.e;
            q.mv = false;
            q.hal = 0;
            q.vx = q.vy = 0;
            if (d3 && !q.wait && !q.dead && !(q.air > 0)) {
              const b = F3.boden(q.x, q.y, q.z);
              if (q.z > b + 0.05) {
                q.z = Math.max(b, q.z - 0.5);
                if (F3.tief3(q, q.x, q.y) > 2) F3.platz3(q, q.x, q.y);
                q.gr = q.z === F3.boden(q.x, q.y, q.z);
                const s = F.fallSchaden(p.zh - b);
                halt(p, b, T);
                if (s) F.hurt(q, s, null);
              }
            }
          }
          for (const e of g.men) {
            if (e === p.e || e.dead || e.wait) continue;
            const luft = e.air > 0, fr = e.tm === p.e.tm;
            if (
              !fr &&
              ((!(oben && luft) && Math.abs(e.x - o.x) + Math.abs(e.y - o.y) > SI * 1.5) || (!luft && dist(e, o) > SI))
            )
              continue; // das eigene Team sieht man immer
            const w = e.w[e.i],
              st =
                (e.mv ? 1 : 0) |
                (e.hit > 0 ? 2 : 0) |
                (e.crown ? 4 : 0) |
                (e.boss && e.q.on ? 8 : 0) |
                (luft ? 16 : 0) |
                (e.down ? 32 : 0) |
                (e.down && e.halt > 0 ? 64 : 0) |
                (F.haltung(e) << 8);
            let z;
            if (d3) {
              const u = luft ? clamp(1 - e.air / (e.dauer || 4.2), 0, 1) : 0,
                // Computer fliegen wie in 2D, die Höhe kommt aus der Flugzeit
                h = luft && !e.mensch ? lerp(F3.FLUGZ, F3.grund(e.x, e.y), u * (2 - u)) : e.z || 0;
              z = [
                e.id, G(e.x), G(e.y), G(h * 100), W(e.a), G(clamp(e.pt || 0, -1.4, 1.4) * 1000),
                st | (luft && (e.mensch ? e.fs : u > 0.5) ? 128 : 0),
              ];
            } else z = [e.id, G(e.x), G(e.y), W(e.a), st];
            const s = [Math.max(0, Math.ceil(e.hp)), Math.ceil(e.sh), w ? art(w.k) * 10 + w.r : -1];
            if (luft) z.push(G(e.air * 100), G((e.dauer || 4.2) * 100));
            if (p.sah.get(e.id) !== s.join()) {
              p.sah.set(e.id, s.join());
              z.push(...s);
            }
            l.push(z);
          }
          const ich = [hp(p.e.hp), hp(p.e.sh), p.e.wood, (p.e.down ? 1 : 0) | (p.e.down && p.e.halt > 0 ? 2 : 0)];
          if (p.e.dead || p.ich === ich.join()) sag(p, 't', rund(T), l);
          else {
            p.ich = ich.join();
            sag(p, 't', rund(T), l, ich);
          }
        }
      },
      pflege() {
        if (aus && uhr() - aus > 900) for (const p of [...ps]) wirt.trenne(p.nr, 4001);
      },
      sichern() {}, // wer so lange auf das Ergebnis schaut, ist weg
    };
    const liste = g.all.map(e => [e.n, e.f, e.mensch ? 1 : 0, e.tm]),
      daten = { saat, quer, lv, a, q, tg: M, T0: rund(uhr() + 1.5), leute: liste, hp: g.boss.hpM, st: kr() };
    for (const p of ps) {
      Object.assign(p, {
        ort: r, auge: null, sah: new Map(), ich: '', pT: 0, korr: 0, frei: null, weg: vorrat(230, 200),
        kriech: vorrat(60, 110), flug: vorrat(260, 660), axt: vorrat(2, 2.8), luecke: vorrat(1.2, 0.1),
      });
      sag(p, 'start', { ...daten, ich: p.e.id });
    }
    wirt.log(
      `Fortnite-${d3 ? '3D-' : ''}Runde (${F.TEAM[M - 1]}) mit ${ps.size} ${ps.size === 1 ? 'Spieler' : 'Spielern'}, Insel in ${G((uhr() - t0) * 1000)} ms`
    );
    return r;
  }

  /* ---------- Battlefront: Halle, Trupps und gemeinsame Stellungen ----------
     Die Regeln aus bf.js rechnen hier. Der Browser sagt Schüsse voraus, der Server entscheidet und schickt 20-mal pro
     Sekunde, was ist.
     Ein Trupp hat bis zu drei Plätze: 0 ist das Geschütz in der Mitte, 1 und 2 sind die Bunker. Der Code ist das
     Einzige, was man zum Beitreten braucht. */
  const B = GAMES.bf.regeln;
  B.stumm();
  const TRUPPS = 10,
    STELLUNGEN = 4,
    PLAETZE = 3,
    ZEICHEN = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789',
    B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const EVK = Object.keys(B.EVT),
    PH = ['kampf', 'laden', 'wahl', 'aus'],
    R2 = v => Math.round(v * 100) / 100,
    R3 = v => Math.round(v * 1000) / 1000,
    MR = a => Math.round(a * 1000);
  const trupps = new Map(),
    stellungen = new Set(),
    inHalle = new Set(),
    geheim = new Map(),
    SPAET = new Set(['z', 'f', 'rs', 'r', 'rx', 'k', 'e', 'a', 'v', 'w', 'nl', 'neu']);
  let halleNeu = false, halleT = 0;
  const laufen = () => [...stellungen].filter(s => !s.aus).length;
  // keine Namen: nur Code, wie viele, wie schwer
  const halleListe = () =>
    [...trupps.values()].filter(t => t.of && t.mit.length < PLAETZE).map(t => [t.code, t.mit.length, t.lv()]);
  function zurHalle(p, f) {
    p.trupp = null;
    p.spiel = null;
    p.sitz = -1;
    p.bereit = false;
    p.hSeit = uhr();
    inHalle.add(p);
    sag(p, 'halle', halleListe());
    if (f) sag(p, 'fehler', f);
  }
  function neuerCode() {
    for (let i = 0; i < 40; i++) {
      const z = wirt.zufall(8);
      let c = '';
      for (let j = 0; j < 4; j++) c += ZEICHEN[B64.indexOf(z[j]) % 32];
      if (!trupps.has(c) && ![...stellungen].some(s => s.code === c)) return c;
    }
    return null;
  }
  function neuTrupp(code, of, an) {
    const t = {
      code,
      of: !!of,
      an,
      mit: [],
      seit: uhr(),
      erst: 0,
      start: 0,
      voll: 0,
      bann: new Set(),
      // gespielt wird der Durchschnitt
      lv() {
        const l = this.mit.filter(p => p.bereit);
        return l.length ? Math.round(l.reduce((s, p) => s + p.lv, 0) / l.length) : 1;
      },
      // ein Wunsch wird ausgelost
      karte() {
        const l = this.mit.filter(p => p.bereit && p.karte >= 0).map(p => p.karte);
        return l.length ? l[Math.floor(Math.random() * l.length)] : Math.floor(Math.random() * B.KARTEN.length);
      },
    };
    trupps.set(code, t);
    halleNeu = true;
    return t;
  }
  function truppRein(t, p) {
    inHalle.delete(p);
    p.trupp = t;
    p.bereit = false;
    p.lv = 1;
    p.fa = 0;
    p.karte = -1;
    p.name = eigen(p.roh, t.mit);
    t.mit.push(p);
    halleNeu = true;
    plan(t);
  }
  function truppRaus(t, p) {
    const i = t.mit.indexOf(p);
    p.trupp = null;
    p.bereit = false;
    if (i < 0) return;
    t.mit.splice(i, 1);
    halleNeu = true;
    if (!t.mit.length) {
      if (trupps.get(t.code) === t) trupps.delete(t.code);
      return;
    }
    plan(t);
  }
  /* Sind alle bereit, geht es nach 3 Sekunden los, spätestens eine halbe Minute nach dem Ersten. Wer zuerst da war,
     führt und sitzt in der Mitte. */
  function plan(t) {
    const l = t.mit,
      n = l.filter(p => p.bereit).length,
      j = uhr();
    if (!n) t.erst = t.start = 0;
    else {
      if (!t.erst) t.erst = j;
      const ende = t.erst + 30;
      t.start = n < l.length ? ende : Math.min(ende, t.start && t.start < ende ? t.start : j + 3);
    }
    const ps = l.map((p, i) => [i, p.name, p.konto ? 0 : 1, p.bereit ? 1 : 0]),
      s = t.start ? Math.max(0, R2(t.start - j)) : null;
    for (const p of l.slice())
      if (p.trupp === t) sag(p, 'trupp', { c: t.code, ps, du: l.indexOf(p), lf: 0, of: t.of ? 1 : 0, s });
  }
  const lobby = {
    gruenden(p) {
      if (p.trupp) return;
      if (trupps.size >= TRUPPS)
        return sag(p, 'fehler', 'Gerade gibt es schon zehn Trupps. Versuch es gleich noch einmal.');
      if ([...trupps.values()].filter(t => t.an === p.an).length >= 2)
        return sag(p, 'fehler', 'Von deinem Anschluss gibt es schon zwei Trupps.');
      const c = neuerCode();
      if (!c) return sag(p, 'fehler', 'Gerade geht kein neuer Trupp. Versuch es gleich noch einmal.');
      truppRein(neuTrupp(c, false, p.an), p);
    },
    beitreten(p, c) {
      if (p.trupp) return;
      if (typeof c !== 'string' || !/^[A-HJ-NP-Z2-9]{4}$/.test(c))
        return sag(p, 'fehler', 'Der Code hat vier Zeichen.');
      // falsche Codes kosten mehr: Raten dauert so sehr lange
      const t = trupps.get(c);
      if (!t) {
        p.lobby.nimm(2);
        return sag(p, 'fehler', 'Diesen Trupp gibt es nicht. Prüf den Code.');
      }
      if (t.bann.has(p.id) || (p.konto && t.bann.has(p.konto.id)))
        return sag(p, 'fehler', 'In diesen Trupp kannst du nicht mehr.');
      if (t.mit.length >= PLAETZE) return sag(p, 'fehler', 'Der Trupp ist schon voll.');
      if (p.konto && t.mit.some(q => q.konto && q.konto.id === p.konto.id))
        return sag(p, 'fehler', 'Mit diesem Konto bist du schon in dem Trupp.');
      truppRein(t, p);
    },
    bereit(p, an, lv, fa = 0, ka = -1) {
      const t = p.trupp;
      if (!t) return;
      ganz(lv, 0, 2);
      p.fa = ganz(fa, 0, B.FAEH.length - 1);
      p.karte = ganz(ka, -1, B.KARTEN.length - 1);
      const b = !!an;
      if (p.bereit === b && p.lv === lv) return;
      p.bereit = b;
      p.lv = lv;
      halleNeu = true;
      plan(t);
    },
    oeffnen(p, an) {
      const t = p.trupp;
      if (!t || t.mit[0] !== p || t.of === !!an) return;
      t.of = !!an;
      halleNeu = true;
      plan(t);
    },
    entfernen(p, s) {
      const t = p.trupp;
      if (!t || t.mit[0] !== p) return;
      const q = t.mit[ganz(s, 1, PLAETZE - 1)];
      if (!q) return;
      t.bann.add(q.id);
      if (q.konto) t.bann.add(q.konto.id);
      truppRaus(t, q);
      zurHalle(q, 'Du wurdest aus dem Trupp genommen.');
    },
    verlassen(p) {
      const t = p.trupp;
      if (!t) return;
      truppRaus(t, p);
      zurHalle(p);
    },
  };
  function los(t) {
    if (laufen() >= STELLUNGEN) {
      if (!t.voll) {
        t.voll = 1;
        for (const p of t.mit.slice())
          sag(p, 'fehler', 'Gerade laufen schon vier Koop-Runden. Es geht los, sobald eine fertig ist.');
      }
      return;
    }
    trupps.delete(t.code);
    halleNeu = true;
    const lv = t.lv(), karte = t.karte(), mit = t.mit.splice(0);
    for (const p of mit) p.trupp = null;
    try {
      stellungen.add(stellung(mit, lv, t.code, t.of, t.an, karte));
    } catch (e) {
      wirt.log('Koop-Start ging nicht: ' + e + ' ' + String(e.stack).slice(0, 300));
      for (const p of mit) if (leute.has(p.nr)) zurHalle(p, 'Der Start ging schief. Versucht es noch einmal.');
    }
  }

  /* Eine laufende Stellung. sitze[i]: Geschütz u, Verbindung p (null, solange jemand weg ist), Name, Konto, Geheimnis
     zum Wiederkommen */
  function stellung(mit, lv, code, of, an, karte) {
    const t0 = uhr(), seed = Math.floor(Math.random() * 4294967296), ev = [], sitze = [];
    const g = B.neuG({
      koop: true, fest: true, karte, lv, n: mit.length, seed, uhr: t0, Rh: zufall(saatAus(seed, 'h')),
    });
    let aus = 0, fehl = 0, laden = false, ende = -1, wahl = null, sendT = 0, still = t0;
    const stimmen = new Map();
    const hinein = () => {
        B.g = g;
        B.funk = funk;
      },
      an1 = (i, ...m) => {
        const x = sitze[i];
        if (x && x.p) sag(x.p, ...m);
      };
    const melde = {
      // was die Regeln melden, geht gesammelt mit dem nächsten Bild an alle
      n: e => ev.push(['n', ...B.nE(e)]),
      fs: b => ev.push(['fs', ...B.nF(b)]),
      h: e =>
        ev.push(
          e.type === 'festung'
            ? ['h', e.id, e.hp, e.cores.slice()]
            : ['h', e.id, e.type === 'boss' ? e.cores.slice() : e.hp]
        ),
      x: (e, w, p) => ev.push(['x', e.id, w, p]),
      kn: c => ev.push(['kn', ...B.nK(c)]),
      bz: (a, b) => ev.push(['bz', Math.round(a.x), Math.round(a.y), Math.round(b.x), Math.round(b.y)]),
      bt: (o, hp) => ev.push(['bt', o.type ? 2 : 'Y' in o ? 0 : 1, o.id, R2(hp), Math.round(o.x)]),
      fw: (f, w) => ev.push(['fw', f.id, w]),
      kw: (c, w) => ev.push(['kw', c.id, w]),
      sw: (o, w, p) => ev.push(['sw', o.id, w, p]),
      heiss: u => an1(u.seat, 'tu', B.tuDaten(u)),
      kalt: u => an1(u.seat, 'tu', B.tuDaten(u)),
      rg: (u, a, n) => ev.push(['rg', u.seat, MR(a), n]),
      emp: u => ev.push(['emp', u ? u.seat : -1]),
      hilfe: (u, auto) => ev.push(['hilfe', u ? u.seat : -1, auto, R3(g.uhr)]),
      hl: (o, p) => ev.push(['hl', Math.round(o.x + 30), Math.round(o.y), Math.round(p.x), Math.round(p.y)]),
      fa: (u, w) => ev.push(['fa', ...B.nW(w)]),
      rf: (o, e) => ev.push(['rf', Math.round(o.x), ...(e ? [Math.round(e.x), Math.round(e.y)] : [])]),
      rep: (e, z) => ev.push(['rep', Math.round(e.x), Math.round(e.y), Math.round(z.x), Math.round(z.y)]),
      welle: (n, e, b, w) => ev.push(['welle', n, e, b, w]),
      sn: o => ev.push(['sn', ...B.nS(o)]),
      rueck: () => ev.push(['rueck']),
      kr: (x, y) => ev.push(['kr', Math.round(x), Math.round(y)]),
      fd: o => ev.push(['fd', Math.round(o.x)]),
      not: () => ev.push(['not']),
      tu: u => an1(u.seat, 'tu', B.tuDaten(u)),
      unb: x => ev.push(['unb', x]),
      laden: () => {
        laden = true;
      },
      ende: w => {
        ende = w;
      },
    };
    const funk = (k, ...a) => {
      if (Object.hasOwn(melde, k)) melde[k](...a);
    };
    const noch = () => g.q.filter(x => x[1] !== 'stein').length + g.en.filter(e => !e.weg).length;
    const shopDaten = i => [wahl.ids.get(i), R3(wahl.bis), wahl.n, wahl.vor, g.mods, g.unbW || 0, sitze[i].u.wurf];
    const daten = (i, zurueck) => ({
      lv: g.lv,
      ps: sitze.map((x, j) => [j, x.name, x.konto ? 0 : 1]),
      w: g.wave,
      T: R3(g.uhr),
      tau: R3(g.tau),
      hp: R2(g.hp),
      em: R2(g.empMax),
      e: R2(g.emp),
      zl: R2(g.zl),
      ev: g.ev,
      boss: g.boss,
      ph: g.phase,
      ka: g.karte,
      wi: g.wind,
      ku: R2(g.kup),
      wk: g.wirk.map(B.nW),
      bm: g.mods,
      hd: g.hilfeDa ? 1 : 0,
      tu: g.tu.map(B.tuDaten),
      en: g.en.filter(e => !e.tot).map(B.nE),
      foe: g.foe.filter(b => !b.dead).map(B.nF),
      kap: g.kap.filter(c => !c.dead).map(B.nK),
      st: g.stein.filter(o => !o.dead).map(B.nS),
      hi: g.hilfe ? R3(g.uhr - g.hilfe.t) : 0,
      shop: wahl && wahl.ids.has(i) ? shopDaten(i) : null,
      sitz: i,
      geheim: sitze[i].geheim,
      team: g.score,
      noch: noch(),
      zurueck: !!zurueck,
    });
    function setze(p, i, zurueck) {
      const x = sitze[i];
      x.p = p;
      x.weg = 0;
      x.zahl = null;
      x.u.aktiv = true;
      x.u.touch = !!p.touch;
      inHalle.delete(p);
      p.trupp = null;
      p.spiel = s;
      p.sitz = i;
      Object.assign(p, {
        sah: new Map(), lastT: 0, ab: ev.length, feu: vorrat(40, 26), ziel: vorrat(24, 14), tun: vorrat(8, 3),
      });
      sag(p, 'start', daten(i, zurueck));
    }
    /* Zeit, die der Browser mitschickt: höchstens LAG zurück und kaum voraus, und nie früher als seine letzte */
    const zeit = (p, t) => {
      let T = ganz(t, 0, 1e15) / 1000;
      T = clamp(T, g.uhr - B.LAG, g.uhr + 0.05);
      if (T < p.lastT) T = p.lastT;
      p.lastT = T;
      return T;
    };
    const winkel = a => clamp(ganz(a, -3200, 3200) / 1000, -B.STEIL, B.STEIL);
    const tut = {
      z(p, u, a) {
        if (p.ziel.nimm()) u.a = winkel(a);
      },
      f(p, u, a, t, seq) {
        ganz(seq, 0, 1e6);
        const w = winkel(a), T = zeit(p, t), bs = g.phase === 'kampf' && p.feu.nimm() ? B.feuer(u, T, w) : null;
        if (!bs) {
          sag(p, 'nein', seq, B.tuDaten(u));
          return;
        }
        // Rückblick: trifft, was der Schütze gesehen hat
        B.rueck(bs, T - B.BLICK);
        ev.push(['sh', u.seat, MR(w), (u.twin ? 1 : 0) | (T < u.dreiBis ? 2 : 0)]);
      },
      rs(p, u, t) {
        if (!B.railAn(u, zeit(p, t))) sag(p, 'tu', B.tuDaten(u));
      },
      r(p, u, a, t) {
        const w = winkel(a), T = zeit(p, t), q = B.railLos(u, T, w);
        if (q < 0) {
          sag(p, 'tu', B.tuDaten(u));
          return;
        }
        B.railDamals(u, w, q, T - B.BLICK);
      },
      rx(p, u) {
        u.rq = -1;
      },
      k(p, u, t) {
        if (!B.kuehl(u, zeit(p, t))) sag(p, 'tu', B.tuDaten(u));
      },
      e(p, u) {
        if (p.tun.nimm()) B.emp(u);
      },
      a(p, u, x, y) {
        ganz(x, -2000, 3000);
        ganz(y, -2000, 3000);
        if (p.tun.nimm()) B.faehig(u, x, y);
      },
      v(p, u) {
        if (!p.tun.nimm() || !g.hilfeDa || g.hilfe) return;
        const da = sitze.filter(x => x.p).length,
          j = g.uhr;
        stimmen.set(u.seat, j); // zu dritt rufen zwei die Verstärkung
        const n = [...stimmen.values()].filter(z => j - z < 3).length;
        if (da < 3 || n >= 2) {
          stimmen.clear();
          B.hilfe(u, false);
        } else ev.push(['hd', n]);
      },
      w(p, u, n, k) {
        ganz(n, 0, 1e4);
        ganz(k, 0, 9);
        if (wahl && n === wahl.n) waehle(u.seat, k);
      },
      // neu auslosen
      nl(p, u, n) {
        ganz(n, 0, 1e4);
        const i = u.seat;
        if (!wahl || n !== wahl.n || !p.tun.nimm()) return;
        const l = B.neuLos(u, wahl.ids.get(i), wahl.ohne);
        if (l) {
          wahl.ids.set(i, l);
          an1(i, 'shop', ...shopDaten(i));
        }
      },
    };
    /* Nach einer Welle: jeder bekommt sein eigenes Angebot. Weiter geht es, wenn alle gewählt haben, spätestens nach 20
       Sekunden. */
    function shop() {
      g.phase = 'wahl';
      wahl = {
        n: g.wave, bis: g.uhr + 20, ids: new Map(), ohne: new Set(), fertig: new Set(), vor: B.vorschau(g.wave + 1),
      };
      for (const x of sitze) if (x.p) angebot(x.u.seat);
      for (const i of [...wahl.ids.keys()]) an1(i, 'shop', ...shopDaten(i));
      wartet();
      if (!wahl.ids.size) weiter();
    }
    const angebot = i => {
      const l = B.angebot(sitze[i].u, wahl.ohne);
      if (l && l.length) wahl.ids.set(i, l);
    };
    const wartet = () => {
      if (!wahl) return;
      const l = [...wahl.ids.keys()];
      for (const x of sitze.slice()) if (x.p) sag(x.p, 'wahl', l);
    };
    function waehle(i, k) {
      const l = wahl.ids.get(i);
      if (!l || !l[k]) return;
      wahl.ids.delete(i);
      wahl.fertig.add(i);
      B.nimm(sitze[i].u, l[k]);
      an1(i, 'tu', B.tuDaten(sitze[i].u));
      wartet();
      if (!wahl.ids.size) weiter();
    }
    function weiter() {
      // wer nicht wählt, bekommt die erste Karte
      if (!wahl) return;
      for (const [i, l] of [...wahl.ids]) {
        wahl.ids.delete(i);
        B.nimm(sitze[i].u, l[0]);
        an1(i, 'tu', B.tuDaten(sitze[i].u));
      }
      wahl = null;
      hinein();
      // so viele Gegner, wie gerade mitspielen
      g.n = Math.max(1, sitze.filter(x => x.p).length);
      B.welle();
    }
    function nachher() {
      if (ende >= 0 || g.aus) schluss();
      else if (laden) {
        laden = false;
        shop();
      }
    }
    /* Ein Bild für jeden: Gegner mit Ort, und was sich sonst an ihnen geändert hat, nur wenn es neu ist */
    function bild() {
      const b = [
        R2(g.hp), R2(g.emp), R2(g.zl), R2(g.empMax), noch(), g.score, g.hilfeDa ? 1 : 0, g.wave, EVK.indexOf(g.ev),
        PH.indexOf(g.phase), R2(g.kup),
      ];
      const tus = g.tu.map(u => [
          u.seat, MR(u.a), u.score, Math.round(u.combo * 4), Math.round(u.heat * 100), u.hotBis ? 1 : 0,
          u.aktiv ? 1 : 0, u.rq >= 0 ? 1 : 0, u.gatling ? 1 : 0, Math.max(0, R2(u.fBis - g.uhr)), u.fa,
        ]),
        roh = ev.splice(0),
        T = R3(g.uhr),
        tau = R3(g.tau);
      for (const x of sitze.slice()) {
        const p = x.p;
        if (!p) continue;
        const en = [];
        for (const e of g.en) {
          if (e.tot) continue;
          const z = [e.id, Math.round(e.x), Math.round(e.y)],
            k = [Math.round(e.z * 100), Math.round(e.a * 50) * 20, B.bits(e)];
          if (e.u !== undefined) k.push(Math.round(e.u * 100));
          const ks = k.join();
          if (p.sah.get(e.id) !== ks) {
            p.sah.set(e.id, ks);
            z.push(...k);
          }
          en.push(z);
        }
        if (p.sah.size > 2 * g.en.length + 40) {
          const da = new Set(g.en.map(e => e.id));
          for (const id of [...p.sah.keys()]) if (!da.has(id)) p.sah.delete(id);
        }
        const ab = p.ab;
        p.ab = 0;
        sag(p, 't', T, tau, b, en, tus, ab ? roh.slice(ab) : roh);
      }
    }
    // wer geht, nimmt den Stand von diesem Moment mit (x.zahl)
    const stand = x => ({ ...B.zahlen(g, x.u), unb: g.unb });
    /* Gutschrift für ein Konto: jeder Platz einmal, mit seinen eigenen Zahlen, ab 10 eigenen Treffern */
    function gutschrift(i) {
      const x = sitze[i];
      if (x.gez) return;
      x.gez = true;
      x.zaehlt = false;
      const u = x.u;
      if (!x.konto || u.hits < 10 || typeof konten === 'undefined') return;
      const r = {
        zeit: Math.round((x.p || !x.weg ? uhr() : x.weg) - x.t0), lv: g.lv, welle: x.p || !x.weg ? g.wave : x.welle,
        punkte: u.score, abschuesse: u.kills, schuesse: u.shots, treffer: u.hits, ...(x.zahl || stand(x)),
        rail: u.rail, kapseln: u.kap, gatling: u.gatling ? 1 : 0, koop: 1,
      };
      try {
        x.zaehlt = !!konten.online(x.konto.id, 'bf', r);
      } catch (e) {
        wirt.log('Koop-Gutschrift ging nicht: ' + e);
      }
    }
    function schluss() {
      if (aus) return;
      aus = uhr();
      hinein();
      if (!g.aus) {
        g.aus = true;
        g.phase = 'aus';
      }
      wahl = null;
      const sieg = ende === 1 || g.fertig;
      sitze.forEach((x, i) => gutschrift(i));
      try {
        bild();
      } catch (e) {}
      const ps = sitze.map((x, i) => [i, x.name, x.u.score, x.u.kills, x.u.shots, x.u.hits]);
      for (const x of sitze.slice())
        if (x.p)
          sag(x.p, 'ende', {
            sieg: sieg ? 1 : 0, w: g.wave, team: g.score, ps, zaehlt: x.zaehlt ? 1 : 0, r: B.zahlen(g, x.u),
          });
      wirt.log(
        `Battlefront-Koop vorbei: Welle ${g.wave}, ${sitze.length} ${sitze.length === 1 ? 'Platz' : 'Plätze'}, ${Math.round(aus - t0)} s`
      );
    }
    function panne(e) {
      wirt.log('Fehler im Battlefront-Koop: ' + e + ' ' + String(e && e.stack).slice(0, 300));
      if (++fehl >= 3 && !aus) {
        wirt.log('Koop-Runde nach drei Fehlern beendet');
        try {
          schluss();
        } catch (e2) {
          aus = uhr();
        }
      }
    }
    /* Nach dem Ende: zurück in den Trupp mit demselben Code */
    function nochmal(p) {
      const x = sitze[p.sitz];
      if (x && x.p === p) x.p = null;
      p.spiel = null;
      p.sitz = -1;
      let t = trupps.get(code);
      if (
        t &&
        t.mit.length < PLAETZE &&
        !t.bann.has(p.id) &&
        !(p.konto && t.mit.some(q => q.konto && q.konto.id === p.konto.id))
      ) {
        truppRein(t, p);
        return;
      }
      if (!t && trupps.size < TRUPPS) {
        truppRein(neuTrupp(code, of, an), p);
        return;
      }
      zurHalle(p, 'In den alten Trupp geht es gerade nicht. Gründe einen neuen oder tritt einem bei.');
    }
    const s = {
      code,
      get aus() {
        return aus;
      },
      zurueck(p, i) {
        const x = sitze[i];
        if (!x || aus || x.gez) return false;
        // die alte Verbindung hängt noch: die neue übernimmt
        if (x.p && x.p !== p) {
          const alt = x.p;
          x.p = null;
          alt.spiel = null;
          alt.sitz = -1;
          wirt.trenne(alt.nr, 4001);
        }
        // kommt während der Auswahl zurück: bekommt noch ein Angebot
        if (wahl && !wahl.ids.has(i) && !wahl.fertig.has(i)) {
          hinein();
          angebot(i);
        }
        ev.push(['weg', i, 1]);
        setze(p, i, true);
        return true;
      },
      raus(p) {
        const i = p.sitz, x = sitze[i];
        p.spiel = null;
        p.sitz = -1;
        if (!x || x.p !== p) return;
        x.p = null;
        if (aus) return;
        // der Platz bleibt eine Minute frei
        x.weg = uhr();
        x.welle = g.wave;
        x.zahl = stand(x);
        x.u.aktiv = false;
        x.u.rq = -1;
        x.u.feuer = false;
        ev.push(['weg', i, 0]);
      },
      text(p, art, ...m) {
        const x = sitze[p.sitz];
        if (!x || x.p !== p) return;
        if (art === 'neu') {
          if (aus) nochmal(p);
          return;
        }
        if (aus) return;
        if (!Object.hasOwn(tut, art)) throw UNFUG;
        still = uhr();
        hinein();
        try {
          tut[art](p, x.u, ...m);
          nachher();
        } catch (e) {
          if (e === UNFUG) throw e;
          panne(e);
        }
      },
      takt(dt, T) {
        if (aus) return;
        hinein();
        try {
          let d = T - g.uhr;
          if (d > 0.1) {
            g.uhr = T - 0.1;
            d = 0.1;
          }
          if (d <= 0) return; // die Uhr der Regeln bleibt bei der des Servers
          B.schritt(d);
          B.merke(g.uhr);
          nachher();
          if (aus) return;
          if (wahl && (g.uhr >= wahl.bis || [...wahl.ids.keys()].every(i => !sitze[i].p))) weiter();
          if ((sendT -= d) <= 0) {
            sendT += 0.05;
            if (sendT < 0) sendT = 0;
            bild();
          }
        } catch (e) {
          panne(e);
        }
      },
      pflege() {
        const j = uhr();
        if (aus) {
          if (sitze.every(x => !x.p) || j - aus > 900) {
            for (const x of sitze.slice()) if (x.p) wirt.trenne(x.p.nr, 4001);
            stellungen.delete(s);
            for (const x of sitze) geheim.delete(x.geheim);
          }
          return;
        }
        sitze.forEach((x, i) => {
          if (!x.p && x.weg && j - x.weg > 60 && !x.gez) {
            gutschrift(i);
            geheim.delete(x.geheim);
          }
        });
        // niemand mehr da, oder eine Minute lang keiner am Geschütz
        if (sitze.every(x => x.p === null && x.gez) || j - still > 60) schluss();
      },
    };
    mit.forEach((p, i) => {
      const x = {
        u: B.neuTu(i, { touch: !!p.touch, fa: p.fa }), p: null, name: p.name, konto: p.konto, geheim: wirt.zufall(16),
        weg: 0, t0, gez: false, zaehlt: false, welle: 0,
      };
      g.tu.push(x.u);
      sitze.push(x);
      geheim.set(x.geheim, { s, i });
    });
    hinein();
    B.welle();
    sitze.forEach((x, i) => setze(mit[i], i, false));
    return s;
  }
  const bf = {
    voll: false,
    rein(p, modus, a, b) {
      p.roh = p.name;
      p.trupp = null;
      p.spiel = null;
      p.sitz = -1;
      p.ort = bf;
      p.lobby = vorrat(6, 2);
      if (modus === 'zurueck') {
        p.touch = !!b;
        const z = typeof a === 'string' && a.length < 40 && geheim.get(a);
        if (z && !z.s.aus && z.s.zurueck(p, z.i)) return;
        wirt.trenne(p.nr, 4004);
        return;
      }
      if (modus !== 'halle') throw UNFUG;
      p.touch = !!a;
      zurHalle(p);
    },
    raus(p) {
      inHalle.delete(p);
      if (p.trupp) truppRaus(p.trupp, p);
      if (p.spiel) p.spiel.raus(p);
    },
    // SPAET: Nachrichten aus einer Runde, die eben zu Ende ging
    text(p, art, ...m) {
      if (p.spiel) return p.spiel.text(p, art, ...m);
      if (SPAET.has(art)) return;
      if (!Object.hasOwn(lobby, art)) throw UNFUG;
      if (p.lobby.nimm()) lobby[art](p, ...m);
    },
    takt(dt, T) {
      for (const t of [...trupps.values()]) if (t.start && T >= t.start) los(t);
      for (const s of [...stellungen]) s.takt(dt, T);
      // höchstens zweimal pro Sekunde
      if (halleNeu && T - halleT >= 0.5) {
        halleNeu = false;
        halleT = T;
        const l = halleListe();
        for (const p of [...inHalle]) sag(p, 'halle', l);
      }
    },
    pflege() {
      const j = uhr();
      for (const t of [...trupps.values()])
        if (j - t.seit > 600) {
          for (const p of t.mit.slice()) {
            truppRaus(t, p);
            zurHalle(p, 'Der Trupp hat zehn Minuten gewartet und wurde geschlossen.');
          }
          trupps.delete(t.code);
          halleNeu = true;
        }
      for (const p of [...inHalle]) if (j - p.hSeit > 1200) wirt.trenne(p.nr, 4001);
      for (const s of [...stellungen]) s.pflege();
    },
    sichern() {},
  };

  /* ---------- Anmelden, Nachrichten verteilen, Takt ---------- */
  let naechste = 1,
    schlag = 0;
  const raeume = () => [welten.U4, welten.K4, ...warte.slice(1), ...warte3.slice(1), ...runden, bf];
  function hallo(p, m) {
    let k = null;
    const o = m[m.length - 1];
    if (m.length > 4 && o && typeof o === 'object' && !Array.isArray(o)) {
      m = m.slice(0, -1);
      if (typeof konten !== 'undefined' && typeof o.t === 'string') k = konten.wer(o.t);
    }
    // ein Spiel, das dieser Server noch nicht kennt
    const [a, v, art, name, ...rest] = m;
    if (a !== 'hallo') throw UNFUG;
    if (v !== FASSUNG) {
      wirt.trenne(p.nr, 4000);
      return;
    }
    if (art !== 'mc' && art !== 'fn' && art !== 'f3' && art !== 'bf') {
      wirt.trenne(p.nr, 4003);
      return;
    }
    // eine Seite von früher, sie kennt die neue Landschaft nicht und zeigte falsches Land
    if (art === 'mc' && ['u', 'k', 'U', 'K', 'U3', 'K3'].includes(rest[0])) {
      wirt.trenne(p.nr, 4000);
      return;
    }
    p.konto = k;
    p.name = k ? k.n : nameSauber(typeof name === 'string' ? name.slice(0, 60) : '');
    const r =
      art === 'mc'
        ? Object.hasOwn(welten, rest[0]) && welten[rest[0]]
        : art === 'fn'
          ? warte[ganz(rest[1], 1, 4)]
          : art === 'f3'
            ? warte3[ganz(rest[1], 1, 4)]
            : bf;
    if (!p.name || !r) throw UNFUG;
    if (r.voll) {
      wirt.trenne(p.nr, 4002);
      return;
    }
    p.id = naechste++;
    p.art = art;
    r.rein(p, ...rest);
    p.ort = p.ort || r;
    tempo();
  }
  /* Nur rechnen, solange jemand da ist */
  function tempo() {
    const z = [...leute.values()].some(p => p.ort) ? 25 : 0;
    if (z !== schlag) {
      schlag = z;
      wirt.takt(z);
    }
  }
  function versuch(p, f) {
    try {
      f();
    } catch (e) {
      if (e !== UNFUG) wirt.log('Fehler: ' + e + ' ' + String(e.stack).slice(0, 300));
      if (++p.unfug > 8) wirt.trenne(p.nr, 1008);
    }
  }
  return {
    // auch für konten.js
    vorrat,
    uhr,
    // an: Anschluss, nur im Speicher, für das Limit an Trupps
    rein(nr, an) {
      leute.set(nr, { nr, seit: uhr(), unfug: 0, ort: null, an: String(an || '?').slice(0, 64) });
    },
    raus(nr) {
      const p = leute.get(nr);
      leute.delete(nr);
      if (p && p.ort) versuch(p, () => p.ort.raus(p));
      tempo();
    },
    text(nr, s) {
      const p = leute.get(nr);
      if (p && s !== '["."]')
        versuch(p, () => {
          let m = null;
          try {
            m = JSON.parse(s);
          } catch (e) {}
          if (!Array.isArray(m) || typeof m[0] !== 'string') throw UNFUG;
          if (p.ort) p.ort.text(p, ...m);
          else hallo(p, m);
        });
    },
    tick(dt) {
      const T = uhr();
      for (const r of raeume())
        try {
          r.takt(dt, T);
        } catch (e) {
          wirt.log('Fehler im Takt: ' + e + ' ' + String(e.stack).slice(0, 400));
        }
    },
    pflege() {
      for (const p of [...leute.values()]) if (!p.ort && uhr() - p.seit > 12) wirt.trenne(p.nr, 1008);
      for (const r of raeume()) r.pflege();
    },
    ende() {
      for (const r of raeume()) r.sichern();
    },
    /* Für die Freundesliste: was ein Konto gerade spielt. Den Code eines Trupps nur, wenn er offen ist oder das Konto
       ihn leitet. */
    wo(id) {
      for (const p of leute.values())
        if (p.ort && p.konto && p.konto.id === id) {
          const t = p.trupp;
          return { s: p.art, c: t && (t.of || t.mit[0] === p) && t.mit.length < PLAETZE ? t.code : '' };
        }
      return null;
    },
    status() {
      const n = { v: FASSUNG, fn: 0, f3: 0, mc: 0, bf: 0 };
      for (const p of leute.values()) if (p.ort) n[p.art]++;
      return JSON.stringify(n);
    },
  };
})();
