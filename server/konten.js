'use strict';
/* Konten und Bestenliste. Läuft im Spielserver nach raeume.js.
   Gespeichert wird nur, was die Bestenliste braucht: Name, Salz und Hash des Passworts, Spielwerte,
   Erfolge, Freunde und Sperren, Tag der Anmeldung und des letzten Besuchs. Keine E-Mail, keine IP-Adresse.
   Passwörter rechnet server.swift (PBKDF2), hier kommt nur das Ergebnis an.
   Anmeldeschlüssel liegen nur als SHA-256 vor: Wer die Datei liest, kann sich damit nicht anmelden. */
const konten = (() => {
  const E = ERFOLGE,
    DATEI = 'konten',
    MAXK = 3000,
    TAGE = 30,
    SITZ = 5,
    RUNDE = 300,
    ITER = 600000,
    SP = Object.keys(E.SPIELE);
  // Tage zählen nach deutscher Zeit, auf jedem Rechner gleich
  const jetzt = () => Date.now(),
    tag = () => E.tag(jetzt()),
    uhr = () => wirt.zeit() / 1000;
  const K = new Map(),
    N = new Map(),
    T = new Map(),
    TICK = new Map(),
    warte = new Map(),
    fehl = new Map(),
    ips = new Map(),
    proK = new Map(),
    GR = new Map();
  let schmutz = false,
    gesichert = 0,
    sicherTag = '',
    snap = '{}',
    snapT = -1e9,
    snapTag = '',
    bald = 0,
    platz = {},
    hz = 0,
    AUF = {},
    aufT = uhr(),
    seite = false,
    seiteT = -1e9;

  /* Vorrat: kurze Schübe gehen, auf Dauer nur eine feste Menge */
  const vorrat = (max, proS) => ({
    v: max,
    t: uhr(),
    auf() {
      const j = uhr();
      this.v = Math.min(max, this.v + (j - this.t) * proS);
      this.t = j;
    },
    kann(n = 1) {
      this.auf();
      return this.v >= n;
    },
    nimm(n = 1) {
      this.auf();
      if (this.v < n) return false;
      this.v -= n;
      return true;
    },
  });
  const ip = a => {
    let b = ips.get(a);
    if (!b) {
      b = { alle: vorrat(40, 0.5), an: vorrat(8, 8 / 600), neu: vorrat(3, 3 / 3600), zuletzt: uhr() };
      ips.set(a, b);
    }
    b.zuletzt = uhr();
    return b;
  };
  const jeKonto = k => {
    let b = proK.get(k.id);
    if (!b) {
      b = { lauf: vorrat(60, 120 / 3600), frag: vorrat(20, 20 / 3600) };
      proK.set(k.id, b);
    }
    return b;
  };

  /* Freunde: je Konto Listen von Konto-Nummern. f: Freunde, fr: offene Anfragen an mich, fg: meine offenen Anfragen,
     bl: von mir gesperrt */
  // da: wann die Seite eines Kontos sich zuletzt gemeldet hat, nur im Speicher
  const FL = ['f', 'fr', 'fg', 'bl'],
    FMAX = { f: 50, fr: 30, fg: 30, bl: 100 },
    da = new Map();

  /* ---------- Laden und Speichern ---------- */
  function laden() {
    let d = null;
    const roh = wirt.lade(DATEI);
    if (roh) {
      try {
        d = JSON.parse(roh);
      } catch (e) {
        wirt.log('konten.json ist unlesbar, sie bleibt als konten-kaputt liegen, ich nehme die letzte Sicherung');
        wirt.speichere('konten-kaputt', roh);
      }
    }
    if (!d)
      for (const w of ['so', 'mo', 'di', 'mi', 'do', 'fr', 'sa'].map(x => DATEI + '-' + x)) {
        const r = wirt.lade(w);
        if (!r) continue;
        try {
          const x = JSON.parse(r);
          if (x && Array.isArray(x.k) && (!d || x.zeit > d.zeit)) d = x;
        } catch (e) {}
      }
    if (d && Array.isArray(d.k))
      for (const k of d.k) {
        if (!k || typeof k.id !== 'string' || !k.nk) continue;
        k.t = (k.t || []).filter(s => s[1] > jetzt());
        k.w = k.w || {};
        k.e = k.e || {};
        for (const f of FL) if (!Array.isArray(k[f])) k[f] = [];
        K.set(k.id, k);
        N.set(k.nk, k);
        for (const s of k.t) T.set(s[0], k);
      }
    wirt.log(`Konten geladen: ${K.size}`);
    ladeSeite();
  }
  function speichern() {
    if (!schmutz) return;
    const s = JSON.stringify({ v: 1, zeit: jetzt(), k: [...K.values()] });
    if (wirt.speichere(DATEI, s)) {
      schmutz = false;
      gesichert = uhr();
      // für jeden Wochentag eine Sicherung
      if (sicherTag !== tag()) {
        sicherTag = tag();
        wirt.speichere(DATEI + '-' + ['so', 'mo', 'di', 'mi', 'do', 'fr', 'sa'][new Date().getDay()], s);
      }
    }
    else wirt.log('Konten ließen sich nicht speichern');
  }

  /* Laufzeit des Servers je Tag und offene Rundenscheine liegen in einer eigenen kleinen Datei.
     Ein Tag, an dem der Server weniger als 6 Stunden lief, ist ein Ruhetag: Er beendet keine Tages-Serie.
     Rundenscheine überstehen so einen Neustart; gespeichert ist nur ihr SHA-256, damit kann niemand eine Runde melden. */
  const SEITE = 'laufzeit',
    RUHE = 6 * 3600;
  function ladeSeite() {
    const roh = wirt.lade(SEITE);
    if (!roh) return;
    let d = null;
    try {
      d = JSON.parse(roh);
    } catch (e) {
      wirt.log('laufzeit.json ist unlesbar, ich fange neu an');
      return;
    }
    if (d && d.auf && typeof d.auf === 'object')
      for (const k in d.auf) {
        const n = +k, v = +d.auf[k];
        if (Number.isInteger(n) && Number.isFinite(v) && v >= 0) AUF[n] = Math.min(v, 90000);
      }
    if (d && Array.isArray(d.tick))
      for (const e of d.tick) {
        const x = Array.isArray(e) && e[1];
        if (
          typeof e[0] === 'string' &&
          x &&
          K.has(x.k) &&
          SP.includes(x.s) &&
          Number.isFinite(x.w) &&
          jetzt() - x.w < 4 * 3600e3
        )
          TICK.set(e[0], { k: x.k, s: x.s, w: x.w, tag: typeof x.tag === 'string' && E.nr(x.tag) ? x.tag : null });
      }
  }
  function speichereSeite() {
    const h = E.nr(tag());
    for (const k in AUF) if (+k < h - 60) delete AUF[k];
    if (wirt.speichere(SEITE, JSON.stringify({ auf: AUF, tick: [...TICK].slice(-2500) }))) {
      seite = false;
      seiteT = uhr();
    }
  }
  const frei = () => {
    const h = E.nr(tag()), f = [];
    for (let d = h - 40; d < h; d++) if ((AUF[d] || 0) < RUHE) f.push(d);
    return f;
  };
  /* Was an einem Tag im Tages-Einsatz höchstens geht; rechnet bf.js aus denselben Wellen wie im Browser */
  function grenze(t) {
    if (!GR.has(t)) {
      if (GR.size >= 4) GR.delete(GR.keys().next().value);
      let G = null;
      try {
        G = GAMES.bf.regeln.grenze(t);
      } catch (e) {
        wirt.log('Tagesgrenze ging nicht: ' + e);
      }
      GR.set(t, G);
    }
    return GR.get(t);
  }

  /* ---------- Prüfen, was ankommt ---------- */
  const VERBOTEN = [
    'admin', 'moderator', 'support', 'system', 'offiziell', 'nazi', 'hitler', 'fick', 'fuck', 'hure', 'nigg', 'neger',
    'schlampe', 'wichser', 'fotze', 'kanake', 'spast', 'vergewalt',
  ];
  const schluessel = n =>
    n
      .normalize('NFKC')
      .toLowerCase()
      .replace(/ß/g, 'ss')
      .replace(/[ _.\-]/g, '');
  function name(n) {
    if (typeof n !== 'string') return ['Bitte gib einen Namen ein'];
    n = n.normalize('NFKC').replace(/\s+/g, ' ').trim();
    if (n.length < 3 || n.length > 16) return ['Der Name braucht 3 bis 16 Zeichen'];
    if (!/^[A-Za-z0-9ÄÖÜäöüß](?:[A-Za-z0-9ÄÖÜäöüß _.\-]*[A-Za-z0-9ÄÖÜäöüß])?$/.test(n))
      return [
        'Erlaubt sind Buchstaben, Ziffern, Leerzeichen, Punkt, Strich und Unterstrich, vorn und hinten ein Buchstabe oder eine Ziffer',
      ];
    const nk = schluessel(n);
    if (nk.length < 3) return ['Der Name braucht mindestens 3 Buchstaben oder Ziffern'];
    if (VERBOTEN.some(w => nk.includes(w))) return ['Such dir bitte einen anderen Namen aus'];
    return [null, n, nk];
  }
  const HAEUFIG = new Set([
    '12345678', '123456789', '1234567890', '87654321', '11111111', '00000000', '12341234', 'passwort', 'password',
    'passwort1', 'password1', 'passwort123', 'password123', 'qwertz12', 'qwertzui', 'qwertyui', 'qwerty123', 'asdfghjk',
    'abcdefgh', 'iloveyou', 'hallo123', 'fortnite', 'minecraft', 'battlefront', 'letmein1', 'sommer2026', 'winter2026',
  ]);
  function passwort(p, nk) {
    if (typeof p !== 'string' || !p) return 'Bitte gib ein Passwort ein';
    const n = [...p].length;
    if (n < 8) return 'Das Passwort braucht mindestens 8 Zeichen';
    if (n > 128) return 'Das Passwort darf höchstens 128 Zeichen haben';
    if (HAEUFIG.has(p.toLowerCase()) || schluessel(p) === nk) return 'Dieses Passwort ist zu leicht zu erraten';
    if (new Set(p).size < 4) return 'Nimm ein Passwort mit mehr verschiedenen Zeichen';
    return null;
  }
  const pw = p => (typeof p === 'string' && p.length > 0 && p.length <= 256 ? p : null);

  /* Passwort rechnen lassen; f bekommt den Hash oder null, wenn der Server gerade voll ist */
  function rechne(p, salz, iter, f) {
    const id = ++hz;
    warte.set(id, { f, t: uhr() });
    if (!wirt.hash(p, salz, iter, id)) {
      warte.delete(id);
      f(null);
    }
  }
  const LEER = wirt.zufall(16); // für Namen, die es nicht gibt: dann dauert die Antwort genauso lange

  /* ---------- Anmeldungen ---------- */
  function sitzung(k) {
    const t = wirt.zufall(32), h = wirt.sha(t);
    k.t = k.t.filter(s => s[1] > jetzt());
    while (k.t.length >= SITZ) {
      const a = k.t.shift();
      T.delete(a[0]);
    }
    k.t.push([h, jetzt() + TAGE * 864e5]);
    T.set(h, k);
    schmutz = true;
    return t;
  }
  function wer(t) {
    if (typeof t !== 'string' || t.length < 40 || t.length > 60) return null;
    const h = wirt.sha(t), k = T.get(h);
    if (!k) return null;
    const s = k.t.find(s => s[0] === h);
    if (!s || s[1] < jetzt()) {
      k.t = k.t.filter(x => x[0] !== h);
      T.delete(h);
      schmutz = true;
      return null;
    }
    // wer wiederkommt, bleibt angemeldet
    if (k.zu !== tag()) {
      k.zu = tag();
      s[1] = jetzt() + TAGE * 864e5;
      schmutz = true;
    }
    return k;
  }
  const neueId = () => {
    let id;
    do id = 'k' + wirt.zufall(9);
    while (K.has(id));
    return id;
  };
  const profil = k => ({
    n: k.n, seit: k.seit, sicht: k.sicht, w: k.w, e: k.e, rang: meinPlatz(k),
    stand: snapT > 0 ? new Date(jetzt() - (uhr() - snapT) * 1000).toISOString() : null,
  });
  function meinPlatz(k) {
    const o = {};
    for (const s of SP) {
      const p = platz[s];
      if (!p) continue;
      o[s] = {};
      for (const key in p) {
        const x = p[key].get(k.id);
        if (x) o[s][key] = x;
      }
    }
    return o;
  }
  function eintragen(k, s, r) {
    const w = (k.w[s] = k.w[s] || {});
    E.SPIELE[s].summe(w, r, { frei: new Set(frei()) });
    const e = (k.e[s] = k.e[s] || {}), n = E.neue(s, w, r, e);
    for (const id of n) e[id] = tag();
    schmutz = true;
    return n;
  }
  /* Löschen heißt wirklich weg: auch aus den Freundeslisten der anderen und aus den Sicherungen der Wochentage */
  const vergiss = (l, id) => {
    for (const o of l)
      if (o) for (const f of FL) if (Array.isArray(o[f]) && o[f].includes(id)) o[f] = o[f].filter(x => x !== id);
  };
  function loesche(k) {
    K.delete(k.id);
    vergiss(K.values(), k.id);
    da.delete(k.id);
    N.delete(k.nk);
    for (const s of k.t) T.delete(s[0]);
    for (const [id, x] of TICK) if (x.k === k.id) TICK.delete(id);
    fehl.delete(k.id);
    proK.delete(k.id);
    schmutz = true;
    speichern();
    speichereSeite();
    bestenliste();
    for (const w of ['so', 'mo', 'di', 'mi', 'do', 'fr', 'sa', 'kaputt'].map(x => DATEI + '-' + x)) {
      const r = wirt.lade(w);
      if (!r || !r.includes(k.id)) continue;
      try {
        const d = JSON.parse(r);
        d.k = d.k.filter(x => x && x.id !== k.id);
        vergiss(d.k, k.id);
        wirt.speichere(w, JSON.stringify(d));
      } catch (e) {
        wirt.speichere(w, '{"v":1,"k":[]}');
      }
    }
  }
  /* Altes Passwort prüfen, mit derselben Sperre wie beim Anmelden */
  function bestaetige(nr, k, p, a, weiter) {
    if (!pw(p)) return aus(nr, 400, { f: 'Bitte gib dein Passwort ein' });
    if (!a.an.nimm()) return aus(nr, 429, { f: 'Zu viele Versuche. Warte ein paar Minuten.' });
    const f = fehl.get(k.id);
    if (f && f.bis > uhr()) return aus(nr, 429, { f: gesperrt(f) });
    rechne(p, k.s, k.i, h => {
      if (h === null) return aus(nr, 503, { f: 'Der Server ist gerade beschäftigt. Versuch es gleich nochmal.' });
      if (!K.has(k.id)) return aus(nr, 410, { f: 'Das Konto gibt es nicht mehr' });
      if (!wirt.gleich(h, k.h)) {
        falsch(k);
        return aus(nr, 401, { f: 'Das Passwort stimmt nicht' });
      }
      fehl.delete(k.id);
      weiter();
    });
  }
  function falsch(k) {
    const f = fehl.get(k.id) || { n: 0, bis: 0 };
    f.n++;
    if (f.n >= 5) f.bis = uhr() + 60 * Math.min(15, 2 ** (f.n - 5));
    fehl.set(k.id, f);
  }
  const gesperrt = f => {
    const m = Math.ceil((f.bis - uhr()) / 60);
    return `Zu viele falsche Versuche. Warte ${m === 1 ? 'eine Minute' : m + ' Minuten'}.`;
  };
  const aus = (nr, code, o) => wirt.antwort(nr, code, JSON.stringify(code < 300 ? { ok: 1, ...o } : o));
  const spiel = s => (SP.includes(s) ? s : null);

  /* ---------- Freunde ----------
     Befreundet ist nur, wer es beidseitig will. Wer abgelehnt oder gesperrt wurde, erfährt das nicht: Seine Anfrage
     sieht weiter offen aus. */
  const los = (k, f, id) => {
      if (k[f].includes(id)) {
        k[f] = k[f].filter(x => x !== id);
        schmutz = true;
      }
    },
    rein = (k, f, id) => {
      if (!k[f].includes(id)) {
        k[f].push(id);
        schmutz = true;
      }
    };
  /* Wen der Name m.n meint, oder null, dann ist die Antwort schon raus */
  function gemeint(nr, k, n) {
    const o = typeof n === 'string' && n.length <= 40 ? N.get(schluessel(n.trim())) : null;
    if (!o) {
      aus(nr, 404, { f: 'Diesen Namen gibt es nicht' });
      return null;
    }
    if (o === k) {
      aus(nr, 400, { f: 'Das bist du selbst' });
      return null;
    }
    return o;
  }
  /* Was ein Freund sieht. Online-Status nur, wenn der andere ihn zeigt, Spielwerte nur, wenn er in der Bestenliste
     steht. */
  function alsFreund(o, c) {
    const x = { n: o.n };
    if (o.fo !== 0) {
      const w = dienst.wo(o.id);
      if (w) {
        x.da = 1;
        x.s = w.s;
        if (w.c) x.c = w.c;
      } else if (uhr() - (da.get(o.id) ?? -1e9) < 150) x.da = 1;
    }
    if (o.sicht) {
      x.w = {};
      for (const s of SP)
        if (o.w[s]) {
          x.w[s] = {};
          for (const [key] of E.SPIELE[s].rang) x.w[s][key] = E.wert(s, key, o.w[s], c);
        }
    }
    return x;
  }
  function freunde(nr, k) {
    const c = { heute: E.nr(tag()), frei: new Set(frei()) },
      l = f => k[f].map(id => K.get(id)).filter(Boolean);
    aus(nr, 200, {
      f: l('f').map(o => alsFreund(o, c)),
      fr: l('fr').map(o => o.n),
      fg: l('fg').map(o => o.n),
      bl: l('bl').map(o => o.n),
      fo: k.fo === 0 ? 0 : 1,
    });
  }

  /* ---------- Was man tun kann ---------- */
  const TUN = {
    neu(nr, m, a) {
      if (!a.neu.kann())
        return aus(nr, 429, {
          f: 'Von deinem Anschluss wurden gerade schon Konten erstellt. Versuch es später nochmal.',
        });
      const [fn, n, nk] = name(m.n);
      if (fn) return aus(nr, 400, { f: fn });
      const fp = passwort(m.p, nk);
      if (fp) return aus(nr, 400, { f: fp });
      if (N.has(nk)) return aus(nr, 409, { f: 'Diesen Namen gibt es schon' });
      if (K.size >= MAXK) return aus(nr, 503, { f: 'Gerade gehen keine neuen Konten' });
      const s = wirt.zufall(16);
      rechne(m.p, s, ITER, h => {
        if (h === null) return aus(nr, 503, { f: 'Der Server ist gerade beschäftigt. Versuch es gleich nochmal.' });
        if (N.has(nk)) return aus(nr, 409, { f: 'Diesen Namen gibt es schon' });
        a.neu.nimm();
        const k = {
          id: neueId(), n, nk, s, h, i: ITER, seit: tag(), zu: tag(), sicht: 1, w: {}, e: {}, t: [], f: [], fr: [],
          fg: [], bl: [],
        };
        K.set(k.id, k);
        N.set(nk, k);
        schmutz = true;
        const t = sitzung(k);
        aus(nr, 201, { t, ...profil(k) });
      });
    },
    an(nr, m, a) {
      if (!a.an.nimm()) return aus(nr, 429, { f: 'Zu viele Versuche. Warte ein paar Minuten.' });
      const p = pw(m.p);
      if (!p || typeof m.n !== 'string' || m.n.length > 40)
        return aus(nr, 400, { f: 'Bitte gib Name und Passwort ein' });
      const k = N.get(schluessel(m.n.trim())), f = k && fehl.get(k.id);
      if (f && f.bis > uhr()) return aus(nr, 429, { f: gesperrt(f) });
      rechne(p, k ? k.s : LEER, k ? k.i : ITER, h => {
        if (h === null) return aus(nr, 503, { f: 'Der Server ist gerade beschäftigt. Versuch es gleich nochmal.' });
        if (!k || !K.has(k.id) || !wirt.gleich(h, k.h)) {
          if (k) falsch(k);
          return aus(nr, 401, { f: 'Name oder Passwort stimmt nicht' });
        }
        fehl.delete(k.id);
        if (k.zu !== tag()) {
          k.zu = tag();
          schmutz = true;
        }
        const t = sitzung(k);
        aus(nr, 200, { t, ...profil(k) });
      });
    },
    ich(nr, m) {
      const k = wer(m.t);
      if (!k) return aus(nr, 401, { f: 'Bitte melde dich neu an', ab: 1 });
      aus(nr, 200, profil(k));
    },
    ab(nr, m) {
      const k = wer(m.t);
      if (k) {
        const h = wirt.sha(m.t);
        if (m.alle) {
          for (const s of k.t) T.delete(s[0]);
          k.t = [];
        } else {
          k.t = k.t.filter(s => s[0] !== h);
          T.delete(h);
        }
        schmutz = true;
      }
      aus(nr, 200, {});
    },
    sicht(nr, m) {
      const k = wer(m.t);
      if (!k) return aus(nr, 401, { f: 'Bitte melde dich neu an', ab: 1 });
      k.sicht = m.an ? 1 : 0;
      schmutz = true;
      bestenliste();
      aus(nr, 200, { sicht: k.sicht, rang: meinPlatz(k) });
    },
    freunde(nr, m) {
      const k = wer(m.t);
      if (!k) return aus(nr, 401, { f: 'Bitte melde dich neu an', ab: 1 });
      da.set(k.id, uhr());
      freunde(nr, k);
    },
    freund(nr, m) {
      const k = wer(m.t);
      // anfragen oder annehmen
      if (!k) return aus(nr, 401, { f: 'Bitte melde dich neu an', ab: 1 });
      if (!jeKonto(k).frag.nimm()) return aus(nr, 429, { f: 'Das waren viele Anfragen. Warte ein paar Minuten.' });
      const o = gemeint(nr, k, m.n);
      if (!o) return;
      if (k.f.includes(o.id)) return aus(nr, 409, { f: 'Ihr seid schon befreundet' });
      if (k.bl.includes(o.id)) return aus(nr, 409, { f: 'Diesen Namen hast du gesperrt. Heb die Sperre zuerst auf.' });
      if (k.f.length >= FMAX.f) return aus(nr, 409, { f: 'Deine Freundesliste ist voll' });
      // beide wollen
      if (o.fg.includes(k.id)) {
        if (o.f.length >= FMAX.f) return aus(nr, 409, { f: 'Die andere Freundesliste ist voll' });
        for (const [a, b] of [[k, o], [o, k]]) {
          los(a, 'fr', b.id);
          los(a, 'fg', b.id);
          rein(a, 'f', b.id);
        }
        return freunde(nr, k);
      }
      if (!k.fg.includes(o.id)) {
        if (k.fg.length >= FMAX.fg)
          return aus(nr, 409, { f: 'Du hast schon 30 offene Anfragen. Zieh zuerst eine zurück.' });
        if (o.fr.length >= FMAX.fr) return aus(nr, 409, { f: 'Dieses Konto hat gerade zu viele offene Anfragen' });
        rein(k, 'fg', o.id);
        if (!o.bl.includes(k.id)) rein(o, 'fr', k.id);
      }
      freunde(nr, k);
    },
    fweg(nr, m) {
      const k = wer(m.t);
      if (!k) return aus(nr, 401, { f: 'Bitte melde dich neu an', ab: 1 });
      const o = gemeint(nr, k, m.n);
      if (!o) return; // ablehnen, zurückziehen oder Freundschaft beenden
      if (k.f.includes(o.id)) {
        los(k, 'f', o.id);
        los(o, 'f', k.id);
      }
      if (k.fg.includes(o.id)) {
        los(k, 'fg', o.id);
        los(o, 'fr', k.id);
      }
      los(k, 'fr', o.id);
      freunde(nr, k);
    },
    fsperr(nr, m) {
      const k = wer(m.t);
      if (!k) return aus(nr, 401, { f: 'Bitte melde dich neu an', ab: 1 });
      const o = gemeint(nr, k, m.n);
      if (!o) return;
      if (!m.an) los(k, 'bl', o.id);
      else {
        if (k.bl.length >= FMAX.bl && !k.bl.includes(o.id)) return aus(nr, 409, { f: 'Deine Sperrliste ist voll' });
        rein(k, 'bl', o.id);
        for (const f of ['f', 'fr', 'fg']) los(k, f, o.id);
        los(o, 'f', k.id);
        los(o, 'fr', k.id);
      }
      freunde(nr, k);
    },
    fonline(nr, m) {
      const k = wer(m.t);
      if (!k) return aus(nr, 401, { f: 'Bitte melde dich neu an', ab: 1 });
      k.fo = m.an ? 1 : 0;
      schmutz = true;
      freunde(nr, k);
    },
    pw(nr, m, a) {
      const k = wer(m.t);
      if (!k) return aus(nr, 401, { f: 'Bitte melde dich neu an', ab: 1 });
      const fp = passwort(m.q, k.nk);
      if (fp) return aus(nr, 400, { f: fp });
      bestaetige(nr, k, m.p, a, () => {
        const s = wirt.zufall(16);
        rechne(m.q, s, ITER, h => {
          if (h === null) return aus(nr, 503, { f: 'Der Server ist gerade beschäftigt. Versuch es gleich nochmal.' });
          if (!K.has(k.id)) return aus(nr, 410, { f: 'Das Konto gibt es nicht mehr' });
          k.s = s;
          k.h = h;
          k.i = ITER;
          // alle anderen Geräte sind danach abgemeldet
          for (const x of k.t) T.delete(x[0]);
          k.t = [];
          schmutz = true;
          aus(nr, 200, { t: sitzung(k) });
        });
      });
    },
    weg(nr, m, a) {
      const k = wer(m.t);
      if (!k) return aus(nr, 401, { f: 'Bitte melde dich neu an', ab: 1 });
      bestaetige(nr, k, m.p, a, () => {
        loesche(k);
        wirt.log('Ein Konto wurde gelöscht');
        aus(nr, 200, {});
      });
    },
    los(nr, m) {
      const k = wer(m.t);
      if (!k) return aus(nr, 401, { f: 'Bitte melde dich neu an', ab: 1 });
      const s = spiel(m.s);
      if (!s) return aus(nr, 400, { f: 'Unbekanntes Spiel' });
      if (!jeKonto(k).lauf.nimm()) return aus(nr, 429, { f: 'Sehr viele Runden gerade. Diese zählt nicht.' });
      const offen = [...TICK].filter(([, x]) => x.k === k.id);
      if (offen.length >= 6) TICK.delete(offen[0][0]);
      if (TICK.size > 5000) TICK.delete(TICK.keys().next().value);
      // Tages-Einsatz: der Schein merkt sich den Tag
      const id = wirt.zufall(12), tg = m.tages && s === 'bf' ? tag() : null;
      TICK.set(wirt.sha(id), { k: k.id, s, w: jetzt(), tag: tg });
      seite = true;
      aus(nr, 200, tg ? { k: id, tag: tg } : { k: id });
    },
    lauf(nr, m) {
      const k = wer(m.t);
      if (!k) return aus(nr, 401, { f: 'Bitte melde dich neu an', ab: 1 });
      const h = typeof m.k === 'string' && m.k.length <= 40 ? wirt.sha(m.k) : '', x = h && TICK.get(h);
      if (!x || x.k !== k.id || x.s !== m.s)
        return aus(nr, 409, { f: 'Diese Runde kennt der Server nicht. Sie zählt nur bei dir.' });
      TICK.delete(h);
      seite = true;
      const c = x.s === 'bf' ? { tag: x.tag, jetzt: jetzt(), grenze, koop: 0 } : undefined;
      const r = m.r && typeof m.r === 'object' ? E.SPIELE[x.s].pruefe(m.r, (jetzt() - x.w) / 1000, c) : null;
      if (!r) return aus(nr, 422, { f: 'Diese Runde sieht nicht echt aus und zählt nicht.' });
      // die Tages-Bestenliste kommt etwas früher als sonst
      const neu = eintragen(k, x.s, r);
      if (r.tages && r.tag === tag() && !bald) bald = uhr() + 30;
      aus(nr, 200, { w: k.w[x.s], e: k.e[x.s], neu });
    },
  };

  /* ---------- Bestenliste: alle fünf Minuten neu, nur sichtbare Konten ---------- */
  function bestenliste() {
    const h = tag(), f = frei(), c = { heute: E.nr(h), frei: new Set(f) };
    const o = { stand: new Date().toISOString(), alle: RUNDE, tag: h, frei: f, spiele: {} };
    platz = {};
    for (const s of SP) {
      const sp = E.SPIELE[s],
        mit = [...K.values()].filter(k => k.sicht && k.w[s]),
        L = {},
        P = {};
      for (const [key, , klein] of sp.rang) {
        const v = mit
          .map(k => [k, E.wert(s, key, k.w[s], c)])
          .filter(x => x[1] > 0)
          .sort((a, b) => (klein ? a[1] - b[1] : b[1] - a[1]) || a[0].nk.localeCompare(b[0].nk));
        const m = new Map();
        let p = 0, vor = null;
        v.forEach(([k, x], i) => {
          if (x !== vor) {
            p = i + 1;
            vor = x;
          }
          m.set(k.id, p);
        });
        P[key] = m;
        L[key] = v.slice(0, 50).map(([k, x]) => [m.get(k.id), k.n, x]);
      }
      o.spiele[s] = { n: mit.length, l: L };
      platz[s] = P;
    }
    snap = JSON.stringify(o);
    snapT = uhr();
    snapTag = h;
  }

  /* ---------- Anschluss an den Spielserver ---------- */
  laden();
  bestenliste();
  const alt = { pflege: dienst.pflege, ende: dienst.ende };
  dienst.konto = (nr, text, a) => {
    let m = null;
    try {
      m = JSON.parse(text);
    } catch (e) {}
    const b = ip(String(a));
    if (!m || typeof m !== 'object' || Array.isArray(m) || typeof m.a !== 'string' || !Object.hasOwn(TUN, m.a))
      return aus(nr, 400, { f: 'Diese Anfrage versteht der Server nicht' });
    if (!b.alle.nimm()) return aus(nr, 429, { f: 'Zu viele Anfragen. Warte kurz.' });
    try {
      TUN[m.a](nr, m, b);
    } catch (e) {
      wirt.log('Fehler in konten.js: ' + e + ' ' + String(e.stack).slice(0, 300));
      aus(nr, 500, { f: 'Da ging etwas schief' });
    }
  };
  dienst.kontoFertig = (id, h) => {
    const w = warte.get(id);
    if (!w) return;
    warte.delete(id);
    try {
      w.f(typeof h === 'string' ? h : null);
    } catch (e) {
      wirt.log('Fehler in konten.js: ' + e + ' ' + String(e.stack).slice(0, 300));
    }
  };
  // die Uhr des Servers, damit alle denselben Tag haben
  dienst.rangliste = () =>
    snap.length > 2 ? snap.slice(0, -1) + ',"jetzt":' + jetzt() + '}' : '{"jetzt":' + jetzt() + '}';
  dienst.pflege = () => {
    alt.pflege();
    const j = uhr(), d = E.nr(tag());
    AUF[d] = (AUF[d] || 0) + Math.max(0, Math.min(30, j - aufT));
    aufT = j; // Schlaf des Mac zählt nicht als Laufzeit
    if (j - snapT >= RUNDE || tag() !== snapTag || (bald && j >= bald)) {
      bald = 0;
      bestenliste();
    }
    if (schmutz && j - gesichert > 10) speichern();
    if ((seite && j - seiteT > 5) || j - seiteT > 300) speichereSeite();
    for (const [id, x] of TICK)
      if (jetzt() - x.w > 4 * 3600e3) {
        TICK.delete(id);
        seite = true;
      }
    for (const [a, b] of ips) if (j - b.zuletzt > 3600) ips.delete(a);
    for (const [id, f] of fehl) if (f.bis < j - 3600) fehl.delete(id);
    for (const [id, w] of warte) if (j - w.t > 60) warte.delete(id);
    for (const [id, t] of da) if (j - t > 300) da.delete(id);
  };
  dienst.ende = () => {
    alt.ende();
    speichern();
    speichereSeite();
  };
  /* Für raeume.js: wer hinter einem Anmeldeschlüssel steckt, und Ergebnisse, die der Server selbst gezählt hat */
  return {
    wer(t) {
      const k = wer(t);
      return k ? { id: k.id, n: k.n } : null;
    },
    online(id, s, r) {
      const k = K.get(id);
      if (!k || !spiel(s)) return null;
      if (s === 'bf') {
        r = E.SPIELE.bf.pruefe(r, 1e9, { koop: 1 });
        if (!r) return null;
      }
      return eintragen(k, s, r);
    },
  };
})(); // Battlefront-Koop: auch die Zahlen des Servers gehen durch die Prüfung
