'use strict';
/* Wofür: alles, was die Klänge der drei Spiele gemeinsam haben. Es gibt keine Klangdateien, jeder Klang wird gerechnet.
   Bietet: Snd mit dem Ausgang (ctx), Bausteinen für Klänge (Rauschen, Schwinger, Filter), dem Rechnen im Leerlauf
   (vorrat, puffer), dem Mischpult (pult, quelle, umgebung), Sofortklängen (tone, sofort) und den zwei Knopfklängen
   klick und ok.
   Braucht: gemeinsam/kern.js. Jedes Spiel meldet in GAMES an: toene mit klick und ok, und pult, wenn es über das
   Mischpult spielt. */
const Snd = (() => {
  const SR = 44100, PI2 = Math.PI * 2, { sin, exp, tanh, min, max, floor } = Math;

  /* ---------- Ausgang ---------- */
  let c = null;
  function ctx() {
    if (!S.snd) return null;
    try {
      c = c || new (window.AudioContext || window.webkitAudioContext)();
      if (c.state === 'suspended') c.resume();
      return c;
    } catch (e) {
      return null;
    }
  }
  /* So laut klingt es noch aus der Entfernung d, null: weiter weg als weit */
  const ferne = (d, weit) => (d >= weit ? null : (1 - d / weit) ** 1.4);
  // Ton der Taste m (MIDI, 69 ist der Kammerton) in Hertz
  const hertz = m => 440 * 2 ** ((m - 69) / 12);
  /* Damit viele Klänge auf einmal nicht übersteuern */
  function begrenzer(werte) {
    const b = c.createDynamicsCompressor();
    for (const k in werte) b[k].value = werte[k];
    return b;
  }
  /* Hängt n an ziel, x: links -1 bis rechts 1. Gibt zurück, was am Ende der Leitung sitzt */
  function seite(n, x, ziel) {
    let z = n;
    if (x && c.createStereoPanner) {
      z = c.createStereoPanner();
      z.pan.value = x;
      n.connect(z);
    }
    z.connect(ziel);
    return z;
  }

  /* ---------- Bausteine. Jede Funktion baut einen mit eigenem Gedächtnis, der Punkt für Punkt weiterrechnet.
     ---------- */
  let sr = SR,
    saat = 1;
  // weißes Rauschen von -1 bis 1
  const rau = () => (saat = (Math.imul(saat, 1664525) + 1013904223) | 0) / 2147483648,
    z01 = () => (rau() + 1) / 2;
  const ab = (t, s) => exp(-t / s),
    auf = (t, s) => (t < s ? t / s : 1),
    bis = (t, a, b) => min(1, max(0, (t - a) / (b - a)));
  const sinus = () => {
    let p = 0;
    return (f, m = 0) => {
      p += f / sr;
      if (p > 1) p -= 1;
      return sin(PI2 * (p + m));
    };
  };
  // ohne hartes Klirren
  const saege = () => {
    let p = z01();
    return f => {
      const d = f / sr;
      p += d;
      if (p >= 1) p -= 1;
      let v = 2 * p - 1;
      if (p < d) {
        const x = p / d;
        v -= x + x - x * x - 1;
      } else if (p > 1 - d) {
        const x = (p - 1) / d;
        v -= x * x + x + x + 1;
      }
      return v;
    };
  };
  // 0 Tiefpass, 1 Bandpass, 2 Hochpass
  const filter = (art = 0) => {
    let a = 0, b = 0;
    return (x, f, q = 0.7) => {
      const g = Math.tan((Math.PI * min(max(f, 15), sr * 0.45)) / sr),
        k = 1 / q,
        h = (x - (g + k) * a - b) / (1 + g * (g + k)),
        m = g * h + a,
        l = g * m + b;
      a = g * h + m;
      b = g * m + l;
      return art === 0 ? l : art === 1 ? m * k : h;
    };
  };
  const braun = () => {
    let b = 0;
    return () => (b = b * 0.994 + rau() * 0.075) * 1.6;
  };
  /* Knistern, Funken, Trümmer: wenige zufällige Schläge auf klingende Filter. p: Schläge pro Sekunde */
  const knister = (f1, f2, q, k = 5) => {
    const F = Array.from({ length: k }, (_, i) => [filter(1), f1 * (f2 / f1) ** ((i + 0.6 * z01()) / k)]);
    return p => {
      const w = z01() < p / sr ? floor(z01() * k) : -1;
      let y = 0;
      for (let i = 0; i < k; i++) y += F[i][0](i === w ? 26 * rau() : 0, F[i][1], q);
      return y;
    };
  };
  /* Metall und Glas: Teiltöne [Frequenz, Lautstärke, Abklingzeit], die nicht zusammenpassen */
  const metall = l => {
    const S = l.map(() => sinus());
    return t => {
      let y = 0;
      for (let i = 0; i < l.length; i++) y += S[i](l[i][0]) * l[i][1] * exp(-t / l[i][2]);
      return y;
    };
  };
  const saegen = (n, streu) => {
    const S = Array.from({ length: n }, (_, i) => [saege(), 1 + (i / (n - 1 || 1) - 0.5) * streu]);
    return f => {
      let y = 0;
      for (const [s, d] of S) y += s(f * d);
      return y / n ** 0.6;
    };
  };
  /* Glöckchen: l nennt [Frequenz, Beginn, Lautstärke], k die Abklingzeit */
  const glas =
    (l, k = 0.35) =>
    () => {
      const S = l.map(() => [sinus(), sinus()]);
      return t => {
        let y = 0;
        l.forEach(([f, t0, v = 1], i) => {
          const p = t - t0;
          if (p >= 0) y += v * S[i][0](f, 0.16 * S[i][1](f * 3.01) * exp(-p / 0.05)) * auf(p, 0.004) * exp(-p / k);
        });
        return y;
      };
    };
  /* In Scheiben, damit das Vorrechnen im Leerlauf nie ruckelt. Dazwischen kann ein anderer Klang an der Reihe sein,
     darum merkt sich jeder seinen Zufall. */
  function* scheiben(d, f, r = SR, i = 0) {
    sr = r;
    saat = 7919 * (i + 1) + floor(d * 1000);
    const n = Math.ceil(d * r), a = new Float32Array(n), g = f(i);
    for (let j = 0; j < n;) {
      const e = min(n, j + 3000);
      for (; j < e; j++) a[j] = g(j / r);
      if (j < n) {
        const z = saat;
        yield;
        sr = r;
        saat = z;
      }
    }
    return a;
  }
  const ganz = g => {
      let z;
      do z = g.next();
      while (!z.done);
      return z.value;
    },
    rechne = (...a) => ganz(scheiben(...a));
  /* Gleichanteil raus, auf volle Höhe bringen, weiche Enden */
  function glatt(a, r, ohneEnden) {
    let x1 = 0, y1 = 0, m = 1e-6;
    for (let i = 0; i < a.length; i++) {
      const y = a[i] - x1 + 0.9975 * y1;
      x1 = a[i];
      y1 = y;
      a[i] = y;
      m = max(m, Math.abs(y));
    }
    const v = 0.95 / m, e = floor(r * 0.014);
    for (let i = 0; i < a.length; i++) a[i] *= v;
    if (!ohneEnden)
      for (let i = 0; i < e && i < a.length; i++) {
        if (i < 30) a[i] *= i / 30;
        a[a.length - 1 - i] *= i / e;
      }
    return a;
  }
  /* Endlos: das Ende blendet in den Anfang über */
  function schleife(a, x) {
    const n = a.length - x, b = a.slice(0, n);
    for (let i = 0; i < x; i++) b[i] = a[i] * Math.sqrt(i / x) + a[n + i] * Math.sqrt(1 - i / x);
    return b;
  }

  /* ---------- Mischpult ----------
     fx: Klänge, natur: Umgebung, musik: Musik, davor der Filter tief und dahinter duck, der sie kurz wegdrückt. Alles
     läuft in summe zusammen und am Ende durch einen Begrenzer. Der Hall ist ein gerechneter Raum. */
  let P = null,
    laut = true,
    stimmen = 0,
    rechnet = false;
  const PUF = new Map(), wart = [];
  const regler = (v, ziel) => {
      const g = c.createGain();
      g.gain.value = v;
      g.connect(ziel);
      return g;
    },
    zu = (p, v, s = 0.2) => {
      if (p.z !== v) {
        p.z = v;
        p.setTargetAtTime(v, c.currentTime, s);
      }
    },
    sieb = (art, f, ziel) => {
      const q = c.createBiquadFilter();
      q.type = art;
      q.frequency.value = f;
      q.connect(ziel);
      return q;
    };
  function pult() {
    if (!ctx()) return null;
    if (P) {
      if (!laut) {
        laut = true;
        zu(P.summe.gain, 1, 0.02);
      }
      return P;
    }
    const b = begrenzer({ threshold: -13, knee: 8, ratio: 8, attack: 0.003, release: 0.16 });
    b.connect(c.destination);
    const n = floor(2.4 * c.sampleRate), r = c.createBuffer(2, n, c.sampleRate);
    saat = 99;
    sr = c.sampleRate;
    for (let k = 0; k < 2; k++) {
      const a = r.getChannelData(k), f = filter();
      for (let i = 0; i < n; i++) {
        const t = i / sr;
        a[i] = f(rau(), 700 + 8500 * ab(t, 0.35)) * ab(t, 0.42) * auf(t, 0.012);
      }
    }
    const summe = regler(1, b), hall = c.createConvolver();
    hall.buffer = r;
    hall.connect(regler(0.75, summe));
    const fx = regler(0.9, summe), natur = regler(1, summe), duck = regler(1, summe);
    duck.connect(sieb('highpass', 260, regler(0.32, hall)));
    const musik = regler(0, duck);
    P = { c, summe, hall, fx, natur, duck, musik, tief: sieb('lowpass', 16000, musik) };
    return P;
  }
  /* Ton aus: leise, bis pult() wieder gerufen wird. Sagt, ob es das gerade erst geworden ist */
  function stumm() {
    if (!P || !laut) return false;
    laut = false;
    zu(P.summe.gain, 0, 0.02);
    return true;
  }
  /* Vorrat fertiger Klänge. f baut einen in Scheiben und liefert [[Kanäle], Abtastrate]. Endlose bekommen links und
     rechts verschiedene Fassungen. */
  function fuelle(key, [A, r]) {
    let b = PUF.get(key);
    if (!b) {
      const o = { numberOfChannels: A.length, length: A[0].length, sampleRate: r };
      b = c ? c.createBuffer(o.numberOfChannels, o.length, r) : new AudioBuffer(o);
      A.forEach((a, i) => b.getChannelData(i).set(a));
      PUF.set(key, b);
    }
    return b;
  }
  const hole = key => PUF.get(key),
    puffer = ([key, f]) => PUF.get(key) || fuelle(key, ganz(f())),
    einzeln = (d, f, i = 0) =>
      function* () {
        return [[glatt(yield* scheiben(d, f, SR, i), SR)], SR];
      },
    stereo = (d, f) =>
      function* () {
        const l = [];
        for (const i of [0, 1]) l.push(glatt(schleife(yield* scheiben(d, f, 22050, i), 8820), 22050, true));
        return [l, 22050];
      };
  /* Spielt b ab ziel. v: Lautstärke, x: links -1 bis rechts 1, h: Anteil Hall, rate: Tempo, t: wann */
  function quelle(b, ziel, v, x, h, rate, t) {
    const s = c.createBufferSource(), g = c.createGain();
    s.buffer = b;
    s.playbackRate.value = rate;
    g.gain.value = v;
    s.connect(g);
    const z = seite(g, x, ziel);
    if (h) {
      const q = c.createGain();
      q.gain.value = h;
      z.connect(q);
      q.connect(P.hall);
    }
    stimmen++;
    s.onended = () => {
      stimmen--;
      z.disconnect();
      s.disconnect();
    };
    s.start(t);
    return { s, g };
  }
  // zu viel auf einmal: Dann darf Kleines wegfallen
  const voll = () => stimmen > 56;
  /* Umgebung: Die Funktion bekommt {Name: Stärke}, was darin steht, blendet ein, alles andere aus. bett: Rezept zum
     Namen, ziel: Regler dafür, laut: Lautstärke aus Name und Stärke, ein und aus: Sekunden der Blenden, rest: so lange
     klingt Ausgeblendetes nach, warten: was noch fehlt, im Leerlauf rechnen und so lange weglassen */
  function umgebung({ bett, ziel, laut, ein, aus, rest, warten }) {
    const laeuft = new Map();
    return soll => {
      for (const [n, q] of laeuft)
        if (!soll[n]) {
          zu(q.g.gain, 0, aus);
          q.s.stop(c.currentTime + rest);
          laeuft.delete(n);
        }
      for (const n in soll) {
        let q = laeuft.get(n);
        if (!q) {
          if (warten && !hole(bett(n)[0])) {
            vorrat([bett(n)]);
            continue;
          }
          q = quelle(puffer(bett(n)), ziel(), 0, 0, 0, 1, c.currentTime);
          q.s.loop = true;
          laeuft.set(n, q);
        }
        zu(q.g.gain, laut(n, soll[n]), ein);
      }
    };
  }
  /* l: Liste von [Schlüssel, Bauanleitung]. Rechnet im Leerlauf, was davon noch fehlt. */
  function vorrat(l) {
    if (!S.snd || !window.AudioBuffer) return;
    for (const a of l) if (!PUF.has(a[0]) && !wart.some(b => b[0] === a[0])) wart.push(a);
    if (rechnet || !wart.length) return;
    rechnet = true;
    let da = null;
    // sehr alte Browser: dann entsteht jeder Klang erst, wenn er gebraucht wird
    const bald = window.requestIdleCallback || (f => setTimeout(() => f({ timeRemaining: () => 6 }), 30)),
      weiter = z => {
        try {
          do {
            if (!da) {
              const a = wart.shift();
              if (!a) {
                rechnet = false;
                return;
              }
              if (PUF.has(a[0])) continue;
              da = [a[0], a[1]()];
            }
            const e = da[1].next();
            if (e.done) {
              fuelle(da[0], e.value);
              da = null;
            }
          } while (z.timeRemaining() > 3);
          bald(weiter);
        } catch (e) {
          rechnet = false;
        }
      };
    bald(weiter);
  }
  if (typeof document !== 'undefined' && document.addEventListener)
    document.addEventListener('visibilitychange', () => {
      // Nur Spiele am Mischpult halten an, bei den anderen hört ein Sofortklang von selbst auf
      if (P && GAMES[S.w].pult) {
        if (document.hidden) c.suspend();
        else if (S.snd) c.resume();
      }
    });

  /* ---------- Sofortklänge: Der Browser schwingt selbst, nichts wird vorgerechnet ---------- */
  const schwinger = (f, f2, d, type, t) => {
    const s = c.createOscillator();
    s.type = type;
    s.frequency.setValueAtTime(f, t);
    s.frequency.exponentialRampToValueAtTime(max(20, f2), t + d);
    return s;
  };
  /* Ein schlichter Ton ohne Ort, für Knöpfe */
  function tone(f, f2, d, type = 'square', v = 0.05, at = 0) {
    if (!ctx()) return;
    const t = c.currentTime + at, o = schwinger(f, f2, d, type, t), g = c.createGain();
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + d + 0.02);
  }
  /* Töne und Rauschen mit Ort, über einen eigenen Begrenzer. hoert(o) sagt [Lautstärke, Seite], null: zu weit weg.
     o.wait: später starten, o.ft/o.q/o.to: Filterart, Güte, Zielfrequenz, dazu alles, was hoert wissen will */
  function sofort(hoert) {
    let aus = null, rausch = null, dauer = null, n = 0;
    function bus() {
      if (!ctx()) return false;
      if (aus) return true;
      const l = c.createGain();
      l.gain.value = 0.6;
      aus = begrenzer({ threshold: -10, ratio: 12, knee: 0, attack: 0.001, release: 0.1 });
      aus.connect(l).connect(c.destination);
      rausch = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
      const d = rausch.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      return true;
    }
    function send(s, f, at, d, v, x) {
      const k = c.createGain();
      k.gain.value = 0.0001;
      k.gain.setValueAtTime(0.0001, at);
      k.gain.linearRampToValueAtTime(max(0.0002, v), at + 0.004);
      k.gain.exponentialRampToValueAtTime(0.0001, at + d);
      f.connect(k);
      seite(k, x, aus);
      n++;
      s.onended = () => {
        n = max(0, n - 1);
      };
      s.buffer ? s.start(at, Math.random() * 1.5) : s.start(at);
      s.stop(at + d + 0.03);
    }
    function tn(f, f2, d, type, v, o = {}) {
      const e = n < 40 && hoert(o);
      if (!e || !bus()) return;
      const at = c.currentTime + (o.wait || 0), s = schwinger(f, f2, d, type, at);
      send(s, s, at, d, v * e[0], e[1]);
    }
    function ns(d, v, f, o = {}) {
      const e = n < 40 && hoert(o);
      if (!e || !bus()) return;
      const at = c.currentTime + (o.wait || 0), s = c.createBufferSource(), q = c.createBiquadFilter();
      s.buffer = rausch;
      s.loop = true;
      q.type = o.ft || 'lowpass';
      q.Q.value = o.q || 0.7;
      q.frequency.setValueAtTime(f, at);
      if (o.to) q.frequency.exponentialRampToValueAtTime(o.to, at + d);
      s.connect(q);
      send(s, q, at, d, v * e[0], e[1]);
    }
    /* Dauergeräusch für Motor, Wind und Sturm */
    function hush() {
      if (dauer) {
        try {
          dauer.s.stop();
        } catch (e) {}
        dauer = null;
      }
    }
    function air(v, f) {
      if (!bus()) {
        hush();
        return;
      }
      if (!dauer) {
        const s = c.createBufferSource(), q = c.createBiquadFilter(), k = c.createGain();
        s.buffer = rausch;
        s.loop = true;
        q.type = 'bandpass';
        q.Q.value = 0.8;
        q.frequency.value = f;
        k.gain.value = 0;
        s.connect(q).connect(k).connect(aus);
        s.start();
        dauer = { s, q, k };
      }
      dauer.k.gain.setTargetAtTime(v, c.currentTime, 0.2);
      dauer.q.frequency.setTargetAtTime(f, c.currentTime, 0.2);
    }
    // leer: neue Runde, die Zahl der klingenden Töne beginnt bei null
    return { tn, ns, air, hush, leer: () => (n = 0) };
  }

  return {
    SR, ctx, ferne, hertz, rau, z01, ab, auf, bis, sinus, saege, filter, braun, knister, metall, saegen, glas, rechne,
    glatt, schleife, einzeln, stereo, puffer, hole, vorrat, regler, zu, sieb, pult, stumm, voll, quelle, umgebung,
    tone, sofort,
    klick: (...a) => GAMES[S.w].toene.klick(...a),
    ok: () => GAMES[S.w].toene.ok(),
  };
})();
