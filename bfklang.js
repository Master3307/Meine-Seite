'use strict';
/* Töne und Musik für „Stellung halten“. Es gibt keine Klangdateien: Jeder Klang wird hier Punkt für Punkt aus
   Schwingungen, Rauschen und Filtern
   gerechnet, in mehreren Schichten (Knall, Körper, Tiefe, Nachhall), und dann als fertiger Klang abgespielt. Läuft nur
   im Browser.
   Gerechnet wird im Leerlauf, solange das Menü offen ist. Was noch fehlt, wenn es gebraucht wird, entsteht in dem
   Moment. */
const BFK = (() => {
  const SR = 44100, PI2 = Math.PI * 2, { sin, exp, tanh, min, max, floor } = Math;

  /* ---------- Werkzeug. Jede Funktion baut einen Baustein mit eigenem Gedächtnis, der Punkt für Punkt weiterrechnet.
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

  /* ---------- Die Klänge ----------
     T(Name, Dauer, Lautstärke, {n: Fassungen, h: Anteil Hall, j: Streuung der Tonhöhe, min: Sekunden bis zum nächsten,
     du: drückt die Musik kurz weg}, Klang) */
  const TON = {},
    T = (name, d, v, o, f) => {
      TON[name] = { d, v, n: 1, h: 0.12, j: 0.05, min: 0.03, du: 0, ...o, f };
    };
  /* Laser: Ein Ton, der erst sehr schnell und dann langsamer fällt, dazu zwei schräge Obertöne, ein Knall und ein
     Schlag in der Tiefe */
  const laser = (h, m, l, t1, t2, k, tief) => i => {
    const a = sinus(), b = sinus(), c = sinus(), s = sinus(), n = filter(1), r = filter(), w = 1 + i * 0.05;
    return t => {
      const f = (l + h * ab(t, t1) + m * ab(t, t2)) * w;
      return (
        tanh(
          1.6 *
            ((a(f) + 0.5 * b(f * 1.507) + 0.28 * c(f * 2.76)) * ab(t, k) * 1.1 +
              n(rau(), min(9500, f * 2.4), 1.2) * ab(t, k * 0.45) * 1.5 +
              s(46 + 110 * ab(t, 0.03)) * ab(t, k) * tief)
        ) *
          0.8 +
        r(rau(), 220 + 900 * ab(t, 0.1)) * ab(t, k * 2) * 0.32
      );
    };
  };
  T('schuss', 0.42, 0.2, { n: 4, h: 0.1, j: 0.07, min: 0.02 }, laser(3400, 1000, 150, 0.022, 0.085, 0.075, 1.1));
  T('gatling', 0.24, 0.17, { n: 4, h: 0.07, j: 0.1, min: 0.02 }, laser(2600, 700, 190, 0.014, 0.05, 0.042, 1.3));
  T('laser', 0.26, 0.1, { n: 3, h: 0.12, j: 0.12, min: 0.04 }, laser(4200, 1500, 420, 0.02, 0.06, 0.05, 0.2));
  T('snipe', 0.7, 0.3, { h: 0.3, min: 0.1 }, laser(7000, 1500, 240, 0.012, 0.05, 0.11, 1.4));
  T('feind', 0.5, 0.13, { n: 3, h: 0.16, j: 0.12, min: 0.05 }, i => {
    const a = sinus(), b = sinus(), r = sinus(), n = filter(1);
    return t => {
      const f = 88 + 900 * ab(t, 0.05) + 330 * ab(t, 0.22) + i * 18;
      return tanh(
        1.5 *
          ((a(f) + 0.6 * b(f * 1.98 + 7)) * (0.75 + 0.25 * r(46)) * auf(t, 0.006) * ab(t, 0.13) +
            n(rau(), f * 3, 1.5) * ab(t, 0.06))
      );
    };
  });
  T('bombe', 0.7, 0.2, { n: 2, h: 0.2, min: 0.08 }, () => {
    const s = sinus(), n = filter(), b = braun();
    return t =>
      tanh(
        1.8 *
          (s(48 + 130 * ab(t, 0.09)) * auf(t, 0.01) * ab(t, 0.2) +
            n(b() + rau() * 0.4, 250 + 1500 * ab(t, 0.07)) * ab(t, 0.16) * 1.4)
      );
  });
  T('torpedo', 1.8, 0.3, { h: 0.3, min: 0.2, du: 0.3 }, () => {
    const s = saegen(3, 0.02), f = filter(), n = filter(1), w = sinus(), k = sinus();
    return t =>
      tanh(
        2 *
          (f(s(58 + 30 * ab(t, 0.3)), 180 + 1500 * ab(t, 0.25), 1.4) * (0.7 + 0.3 * w(9 + t * 3)) +
            n(rau(), 700 + 2600 * ab(t, 0.2), 1) * ab(t, 0.35) +
            k(38 + 50 * ab(t, 0.1)) * ab(t, 0.4))
      ) *
      auf(t, 0.01) *
      ab(t, 0.6);
  });
  /* Explosionen: g ist die Größe */
  const bumm = (g, tr) => () => {
    const n = filter(), s = sinus(), b = braun(), k = knister(900, 5200, 7), z = 0.09 * g;
    return t => {
      const x =
        n(rau() * 1.2 + b() * 1.1, 90 + 5600 * ab(t, 0.04 * g) + 1200 * ab(t, 0.2 * g), 0.8) *
        auf(t, 0.002) *
        ab(t, 0.17 * g);
      let y =
        1.7 * x +
        s(29 + 80 * ab(t, 0.08 * g)) * ab(t, 0.26 * g) * 1.1 +
        (t < 0.012 ? rau() * (1 - t / 0.012) : 0) * 0.8;
      if (g > 1.4 && t > z) y += 0.8 * n(rau(), 700, 0.8) * ab(t - z, 0.22 * g);
      return tanh(1.8 * y) * 0.85 + k(tr * ab(t, 0.24 * g)) * 0.55 * bis(t, 0, 0.05);
    };
  };
  T('bumS', 0.55, 0.3, { n: 4, h: 0.16, j: 0.2, min: 0.035 }, bumm(0.55, 60));
  T('bumM', 1.2, 0.42, { n: 4, h: 0.24, j: 0.16, min: 0.05, du: 0.12 }, bumm(1.05, 110));
  T('bumL', 2.8, 0.62, { n: 2, h: 0.38, j: 0.06, min: 0.2, du: 0.7 }, bumm(2.3, 170));
  T('treffer', 0.14, 0.17, { n: 4, h: 0.05, j: 0.22, min: 0.03 }, i => {
    const m = metall([[820 + i * 90, 0.5, 0.03], [1710, 0.35, 0.02], [2930 + i * 160, 0.25, 0.014]]), n = filter(1);
    return t => tanh(1.5 * (m(t) + n(rau(), 2400, 1) * ab(t, 0.012) * 1.6));
  });
  T('prall', 0.3, 0.17, { n: 3, h: 0.14, j: 0.14, min: 0.05 }, i => {
    const m = metall([[1960 + i * 130, 0.6, 0.06], [2640, 0.4, 0.09], [3590 + i * 90, 0.3, 0.05], [5270, 0.2, 0.03]]),
      n = filter(2);
    return t => m(t) + n(rau(), 4000) * ab(t, 0.008);
  });
  T('krit', 0.5, 0.26, { n: 2, h: 0.22, j: 0.08, min: 0.05 }, () => {
    const m = metall([[1180, 0.5, 0.1], [1770, 0.45, 0.16], [2655, 0.35, 0.12], [3540, 0.2, 0.08]]),
      s = sinus(),
      n = filter(1);
    return t =>
      tanh(
        1.5 *
          (m(t) * auf(t, 0.002) +
            s(60 + 240 * ab(t, 0.025)) * ab(t, 0.06) +
            n(rau(), 5200 - 3800 * bis(t, 0, 0.12), 1.4) * ab(t, 0.04))
      );
  });
  /* Schild und Rohr */
  T('schild', 0.9, 0.36, { n: 3, h: 0.26, min: 0.05, du: 0.18 }, i => {
    const m = metall([[176 + i * 9, 0.5, 0.22], [271, 0.4, 0.17], [406, 0.3, 0.13], [617, 0.22, 0.1]]),
      s = sinus(),
      n = filter(1),
      w = sinus();
    return t =>
      tanh(
        1.7 *
          (m(t) * (1 + 0.4 * w(31)) +
            s(42 + 90 * ab(t, 0.05)) * ab(t, 0.16) * 1.2 +
            n(rau(), 380 + 3300 * ab(t, 0.09), 1.3) * ab(t, 0.15) * 1.1)
      );
  });
  T('abwehr', 0.8, 0.24, { n: 2, h: 0.3, min: 0.05 }, () => {
    const m = metall([[740, 0.5, 0.2], [1109, 0.45, 0.26], [1661, 0.3, 0.18], [2217, 0.2, 0.12]]),
      n = filter(1),
      v = sinus();
    return t =>
      (m(t) * auf(t, 0.004) + n(rau(), 900 + 3600 * bis(t, 0, 0.25), 2) * ab(t, 0.12) * 0.8) * (1 + 0.15 * v(7));
  });
  T('alarm', 0.62, 0.1, { h: 0.2, min: 0.5 }, () => {
    const a = sinus(), b = sinus(), f = filter();
    return t => {
      const p = t < 0.3 ? t : t - 0.3, F = t < 0.3 ? 622 : 466;
      return f(a(F, 0.22 * b(F * 2) * ab(p, 0.12)), 2600) * auf(p, 0.012) * ab(p, 0.13);
    };
  });
  T('heiss', 1.3, 0.3, { h: 0.16, min: 0.3 }, () => {
    const n = filter(2),
      b = filter(1),
      s = saegen(2, 0.02),
      f = filter(),
      m = metall([[310, 0.8, 0.05], [587, 0.5, 0.04], [911, 0.3, 0.03]]);
    return t =>
      m(t) * 0.9 +
      n(rau(), 2600 + 1500 * ab(t, 0.3), 0.8) * auf(t, 0.03) * ab(t, 0.34) * 0.5 +
      b(rau(), 6200, 3) * ab(t, 0.5) * 0.35 +
      f(s(70 + 230 * ab(t, 0.18)), 900 * ab(t, 0.25) + 90, 2) * ab(t, 0.3) * 0.8;
  });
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
  T('kuehl', 0.8, 0.24, { h: 0.25 }, () => {
    const g = glas([[587, 0.03], [880, 0.1], [1175, 0.17, 0.8]], 0.2)(), n = filter(2);
    return t => g(t) + n(rau(), 3500) * ab(t, 0.07) * 0.7;
  });
  T('daneben', 0.4, 0.3, { h: 0.08, min: 0.1 }, () => {
    const s = saegen(2, 0.03), f = filter(), k = sinus();
    return t =>
      tanh(
        2 *
          (f(s(t < 0.14 ? 82 : 69), 420, 1.6) * auf(t, 0.004) * ab(t % 0.14, 0.07) +
            k(120 * ab(t, 0.04) + 45) * ab(t, 0.05))
      );
  });
  T('klick', 0.09, 0.14, { h: 0.04, j: 0.03 }, () => {
    const s = sinus(), n = filter(1);
    return t => s(900 + 900 * ab(t, 0.006)) * ab(t, 0.014) + n(rau(), 3400, 1.4) * ab(t, 0.005) * 0.9;
  });
  T('ok', 0.7, 0.16, { h: 0.22, min: 0.05 }, glas([[659, 0], [988, 0.07]], 0.2));
  T('fehler', 0.26, 0.22, { h: 0.05, min: 0.12 }, () => {
    const s = sinus(), f = filter();
    return t => {
      const p = t % 0.11;
      return t > 0.2 ? 0 : f(tanh(3 * s(150 - 30 * bis(p, 0, 0.05))), 700) * auf(p, 0.004) * ab(p, 0.03);
    };
  });
  /* Kapseln: Schild, Dreifachschuss, Zeitlupe */
  T('kap1', 1, 0.2, { h: 0.32 }, () => {
    const g = glas([[523, 0, 0.8], [659, 0.06, 0.8], [784, 0.12, 0.8], [1047, 0.18]], 0.26)(), n = filter(1);
    return t => g(t) + n(rau(), 600 + 5000 * bis(t, 0, 0.4), 3) * auf(t, 0.15) * ab(t, 0.25) * 0.8;
  });
  T('kap2', 0.7, 0.26, { h: 0.18 }, () => {
    const n = filter(1), s = saegen(3, 0.015), f = filter(), m = metall([[1300, 0.5, 0.03], [2100, 0.4, 0.025]]);
    return t => {
      const i = min(2, floor(t / 0.08)), p = t - i * 0.08;
      return tanh(
        1.4 *
          (m(p) * (0.7 + 0.2 * i) +
            n(rau(), 2000 + 900 * i, 2) * ab(p, 0.012) * 1.4 +
            f(s(110 * 2 ** (i / 3)), 300 + 2600 * bis(t, 0.1, 0.3) * ab(max(0, t - 0.3), 0.15), 2) *
              bis(t, 0, 0.1) *
              ab(t, 0.3) *
              0.7)
      );
    };
  });
  T('kap3', 1.2, 0.24, { h: 0.36 }, () => {
    const a = sinus(), b = sinus(), n = filter(1);
    return t => {
      const f = 180 + 900 * ab(t, 0.35);
      return (
        (a(f) * 0.6 + b(f * 1.5) * 0.4) * (0.6 + 0.4 * sin(PI2 * (9 * t - 3 * t * t))) * auf(t, 0.05) * ab(t, 0.4) +
        n(rau(), f * 4, 4) * ab(t, 0.3) * 0.8
      );
    };
  });
  /* Railgun, EMP, Fähigkeiten */
  T('railLade', 3, 0.2, { h: 0.12 }, () => {
    const s = saegen(3, 0.012), f = filter(), w = sinus(), r = sinus(), k = knister(2500, 8000, 5);
    return t => {
      const u = bis(t, 0, 1.2), q = u * u;
      return (
        tanh(
          2.4 *
            (f(s(55 * 2 ** (u * 2)), 160 + 2600 * q, 2.2) * 0.7 +
              w(380 * 2 ** (u * 2.6)) * r(31 + 60 * u) * 0.35 * u +
              k(20 + 220 * q) * 0.5)
        ) *
        auf(t, 0.04) *
        (0.45 + 0.55 * u) *
        (1 - bis(t, 2.2, 3) * 0.7)
      );
    };
  });
  T('railSchuss', 1.9, 0.62, { n: 2, h: 0.4, min: 0.1, du: 0.5 }, () => {
    const a = sinus(), b = sinus(), s = sinus(), n = filter(), m = filter(1), k = knister(1800, 9000, 6);
    return t => {
      const f = 70 + 9000 * ab(t, 0.016) + 1800 * ab(t, 0.07);
      return (
        tanh(
          2.2 *
            ((t < 0.006 ? rau() : 0) +
              (a(f) + 0.6 * b(f * 1.33)) * ab(t, 0.13) +
              s(27 + 75 * ab(t, 0.07)) * ab(t, 0.42) * 1.2 +
              n(rau(), 160 + 7000 * ab(t, 0.05), 0.9) * ab(t, 0.22) * 1.1 +
              m(rau(), f * 1.7, 3) * ab(t, 0.2))
        ) *
          0.85 +
        k(260 * ab(t, 0.3)) * 0.5
      );
    };
  });
  T('emp', 2.2, 0.6, { h: 0.5, min: 0.3, du: 0.8 }, () => {
    const a = sinus(), b = sinus(), s = sinus(), n = filter(1), k = knister(1500, 7000, 6);
    return t => {
      if (t < 0.14) return n(rau(), 400 + (6000 * t) / 0.14, 2) * (t / 0.14) ** 2 * 0.9;
      const p = t - 0.14, f = 70 + 2600 * ab(p, 0.12);
      return (
        tanh(
          2 *
            (a(f) * b(f * 1.03 + 11) * ab(p, 0.35) +
              s(24 + 110 * ab(p, 0.12)) * ab(p, 0.5) * 1.3 +
              n(rau(), 200 + 5200 * ab(p, 0.2), 1) * ab(p, 0.28))
        ) *
          0.85 +
        k(320 * ab(p, 0.4)) * 0.5
      );
    };
  });
  T('rakete', 0.8, 0.17, { n: 3, h: 0.2, j: 0.14, min: 0.04 }, i => {
    const n = filter(1), b = braun(), f = filter();
    return t =>
      tanh(
        1.8 *
          (n(rau(), 500 + 2600 * bis(t, 0, 0.4) + i * 150, 1.1) * auf(t, 0.03) * ab(t, 0.24) +
            f(b(), 420) * ab(t, 0.14) * 1.6)
      );
  });
  T('kuppel', 1.4, 0.3, { h: 0.4, du: 0.2 }, () => {
    const s = saegen(4, 0.01), f = filter(), g = glas([[294, 0.1], [440, 0.2], [587, 0.3]], 0.5)(), n = filter(1);
    return t =>
      f(s(73.4 * 2 ** bis(t, 0, 0.35)), 200 + 2400 * bis(t, 0, 0.4) * ab(max(0, t - 0.4), 0.3), 1.6) *
        auf(t, 0.05) *
        ab(t, 0.5) *
        0.8 +
      g(t) * 0.4 +
      n(rau(), 1200 + 4000 * bis(t, 0, 0.4), 2.5) * auf(t, 0.3) * ab(t, 0.3) * 0.5;
  });
  T('reflekt', 0.45, 0.2, { n: 3, h: 0.25, j: 0.1, min: 0.04 }, i => {
    const a = sinus(), m = metall([[1480 + i * 200, 0.5, 0.1], [2220, 0.35, 0.08]]), n = filter(1);
    return t => a(300 + 2600 * bis(t, 0, 0.12)) * ab(t, 0.09) * 0.7 + m(t) + n(rau(), 5000, 2) * ab(t, 0.02);
  });
  T('orbital', 2.5, 0.5, { h: 0.4, du: 1.4 }, () => {
    const p = sinus(), s = saegen(4, 0.03), f = filter(), n = filter(), k = knister(1500, 7000, 6), b = sinus();
    return t => {
      if (t < 0.7)
        return (
          p(2600 - (1700 * t) / 0.7) * 0.22 * (t / 0.7) * (0.6 + 0.4 * sin(PI2 * 18 * t)) +
          n(rau(), 300 + 2500 * t, 1) * 0.25 * (t / 0.7) ** 2
        );
      const q = t - 0.7, e = auf(q, 0.012) * (1 - bis(q, 1.1, 1.7));
      return (
        tanh(
          2.1 *
            (f(s(49), 500 + 5000 * ab(q, 0.09), 1) * e +
              n(rau(), 900 + 5000 * ab(q, 0.12), 0.7) * e * 1.1 +
              b(30 + 80 * ab(q, 0.1)) * ab(q, 0.5) * 1.3)
        ) *
          0.85 +
        k(140 * e) * 0.35
      );
    };
  });
  T('drohnen', 0.9, 0.2, { h: 0.2 }, () => {
    const s = saegen(2, 0.02), f = filter(1), n = filter(1);
    return t => {
      const u = t % 0.32, F = 180 + 520 * bis(u, 0, 0.18);
      return (
        tanh(1.6 * (f(s(F), F * 4, 2) * auf(u, 0.02) * ab(u, 0.12) + n(rau(), F * 7, 3) * ab(u, 0.06) * 0.7)) *
        ab(t, 0.7)
      );
    };
  });
  T('zeit', 1.8, 0.36, { h: 0.5, du: 1 }, () => {
    const a = saegen(3, 0.02), f = filter(), n = filter(1), s = sinus();
    return t => {
      const u = 1 - bis(t, 0, 1.1);
      return (
        f(a(40 + 300 * u * u), 140 + 3000 * u * u, 2) * auf(t, 0.02) * ab(t, 0.7) +
        n(rau(), 200 + 5000 * u ** 3, 2) * ab(t, 0.35) * 0.6 +
        s(34 + 40 * u) * ab(t, 0.6) * 0.7
      );
    };
  });
  T('loch', 3.7, 0.42, { h: 0.4, du: 2 }, () => {
    const a = saegen(4, 0.05), f = filter(), n = filter(1), s = sinus(), w = sinus();
    return t => {
      const e = auf(t, 0.5) * (1 - bis(t, 3.45, 3.7));
      return tanh(
        1.7 *
          (f(a(62 - 24 * bis(t, 0, 3.6)), 260 + 240 * w(1.5 + t), 2.4) * e +
            n(rau(), 250 + 350 * bis(t, 0, 3.5) * (1 + w(2.3)), 4) * e * 1.6 +
            s(33) * e * 0.6)
      );
    };
  });
  T('hilfe', 2.8, 0.34, { h: 0.5, du: 1.4, min: 1 }, () => {
    const n = filter(1), n2 = filter(), b = blech(146.8), d = blech(220);
    return t => {
      const x = t - 1.5, v = exp((-x * x) / 0.35);
      return (
        b(t) * (1 - bis(t, 0.45, 0.7)) * 0.7 +
        (t > 0.42 ? d(t - 0.42) * (1 - bis(t, 1.5, 2.4)) * 0.8 : 0) +
        tanh(2 * (n(rau(), 900 + 1500 / (1 + exp((t - 1.5) * 5)), 1.6) + n2(rau(), 300))) * v * 0.6
      );
    };
  });
  /* Gegner */
  T('sturz', 1.35, 0.17, { h: 0.25, min: 0.1 }, () => {
    const s = saegen(3, 0.03), f = filter(1), g = filter(1);
    return t => {
      const F = 300 + 560 * bis(t, 0, 1.1) ** 2, x = s(F);
      return (
        tanh(1.8 * (f(x, F * 2.2, 3) + 0.7 * g(x, F * 4.1, 4)) * (0.65 + 0.35 * sin(PI2 * (8 * t + 9 * t * t)))) *
        auf(t, 0.15) *
        (1 - bis(t, 1.2, 1.35))
      );
    };
  });
  T('ziel', 1.4, 0.07, { h: 0.2, min: 0.1 }, () => {
    const a = sinus(), b = sinus();
    return t =>
      (a(1300 + 900 * bis(t, 0, 1.3)) + 0.4 * b(2610 + 1800 * bis(t, 0, 1.3))) *
      auf(t, 0.1) *
      (0.5 + 0.5 * sin(PI2 * (5 * t + 8 * t * t)));
  });
  T('heil', 0.6, 0.07, { h: 0.3, min: 0.12 }, glas([[880, 0, 0.6], [1319, 0.05, 0.6], [1760, 0.1, 0.6]], 0.12));
  T('stoer', 1, 0.15, { h: 0.15, min: 0.4 }, () => {
    const n = filter(1), s = saege();
    let g = 0;
    return t => {
      if (z01() < 26 / sr) g = z01() < 0.55 ? 1 : 0.12;
      return tanh(3 * n(rau() + 0.6 * s(97), 1500 + 900 * sin(t * 31), 2.5)) * g * auf(t, 0.03) * ab(t, 0.6);
    };
  });
  T('brut', 0.9, 0.28, { n: 2, h: 0.28, min: 0.3 }, () => {
    const n = filter(1), m = filter(1), s = saegen(3, 0.06), k = knister(300, 1300, 6);
    return t => {
      const u = bis(t, 0, 0.35);
      return tanh(
        2 *
          (n(s(66 + 30 * u), 340 + 500 * u, 3) * auf(t, 0.05) * ab(t, 0.3) +
            m(rau(), 500 + 900 * u, 3) * auf(t, 0.12) * ab(t, 0.2) +
            k(70 * ab(t, 0.3)) * 0.9)
      );
    };
  });
  T('platte', 1.1, 0.36, { h: 0.3, min: 0.08, du: 0.15 }, () => {
    const m = metall([
      [523, 0.5, 0.2], [833, 0.4, 0.26], [1277, 0.4, 0.17], [1931, 0.3, 0.14], [2879, 0.25, 0.1], [4231, 0.2, 0.07],
    ]),
      b = bumm(0.8, 120)();
    return t => m(t) * 0.8 + b(t) * 0.8;
  });
  T('sal', 0.75, 0.2, { h: 0.25, min: 0.3 }, () => {
    const s = saegen(3, 0.012), f = filter(1);
    return t => {
      const u = t % 0.25, F = 196 * 2 ** (bis(u, 0, 0.16) * 0.6);
      return t > 0.72 ? 0 : tanh(2 * f(s(F), F * 5, 1.4)) * auf(u, 0.015) * (1 - bis(u, 0.17, 0.24));
    };
  });
  T('ladung', 2.1, 0.34, { h: 0.3, min: 0.5, du: 0.8 }, () => {
    const s = saegen(4, 0.02), f = filter(), n = filter(1), w = sinus();
    return t => {
      const u = bis(t, 0, 2);
      return (
        tanh(
          1.8 *
            (f(s(41 * 2 ** (u * 1.6)), 130 + 2600 * u ** 2.5, 2.6) * (0.65 + 0.35 * w(4 + 14 * u)) +
              n(rau(), 400 + 5200 * u * u, 2) * u * 0.7)
        ) *
        auf(t, 0.1) *
        (0.35 + 0.65 * u)
      );
    };
  });
  T('wild', 1.8, 0.46, { h: 0.4, min: 0.8, du: 1 }, () => {
    const a = sinus(), b = sinus(), f = filter(1), g = filter(1), n = braun(), w = sinus();
    return t => {
      const F = 58 + 34 * sin(Math.PI * min(1, t / 1.4)), x = tanh(3 * a(F, 0.9 * b(F * 0.503 + 6 * w(11))));
      return (
        tanh(2.2 * (f(x + n() * 0.4, 520 + 420 * sin(t * 2.6), 2.2) + 0.8 * g(x, 1250, 3) + x * 0.35)) *
        auf(t, 0.08) *
        (1 - bis(t, 1.1, 1.8))
      );
    };
  });
  /* Tiefes Blech, wie eine ganze Wand aus Posaunen */
  const blech = f0 => {
    const s = saegen(6, 0.014), f = filter(), v = sinus();
    return t => {
      const u = auf(t, 0.09);
      return (
        f(
          s(f0 * (1 + 0.004 * v(5) * bis(t, 0.2, 0.6))),
          f0 * 2.2 + f0 * 13 * u * (0.35 + 0.65 * ab(max(0, t - 0.1), 0.35)),
          0.9
        ) * u
      );
    };
  };
  T('bossAn', 3.4, 0.6, { h: 0.55, du: 2, min: 1 }, () => {
    const a = blech(36.7), b = blech(73.4), c = blech(110), d = blech(77.8), s = sinus(), n = bumm(1.8, 40)();
    return t => {
      const e = 1 - bis(t, 1.6, 3.4);
      return (
        tanh(2.4 * (a(t) + b(t) * 0.8 + c(t) * 0.45 + (t > 0.9 ? d(t - 0.9) * 0.5 * bis(t, 0.9, 1.4) : 0))) * e * 0.8 +
        n(t) * 0.6 +
        s(36.7) * e * 0.3
      );
    };
  });
  T('bossTot', 4.4, 0.8, { h: 0.5, du: 2.6, min: 1 }, () => {
    const B = [[0, 1.2], [0.28, 1], [0.52, 1.3], [0.85, 2.6]].map(([z, g]) => [z, bumm(g, 150)()]),
      s = sinus();
    return t => {
      let y = 0;
      for (const [z, b] of B) if (t >= z) y += b(t - z);
      return tanh(1.1 * y + (t > 0.85 ? s(24 + 60 * ab(t - 0.85, 0.3)) * ab(t - 0.85, 0.9) : 0));
    };
  });
  /* Ablauf */
  T('welle', 1.6, 0.34, { h: 0.45, min: 0.5 }, () => {
    const b = blech(73.4), c = blech(110), k = bumm(1, 20)();
    return t => (b(t) + 0.7 * c(t)) * (1 - bis(t, 0.35, 1.5)) * 0.7 + k(t) * 0.7;
  });
  T('geschafft', 1.9, 0.2, { h: 0.5, min: 0.5 }, () => {
    const s = saegen(5, 0.012),
      q = saegen(5, 0.012),
      r = saegen(5, 0.012),
      f = filter(),
      g = glas([[587, 0.05, 0.7], [880, 0.15, 0.7], [1175, 0.25, 0.7]], 0.45)();
    return t =>
      f(s(146.8) + q(220) + r(370), 500 + 1500 * bis(t, 0, 0.4) * ab(max(0, t - 0.4), 0.6), 0.8) *
        auf(t, 0.12) *
        (1 - bis(t, 0.6, 1.9)) *
        0.5 +
      g(t) * 0.5;
  });
  T('wahl', 0.8, 0.24, { h: 0.3 }, () => {
    const g = glas([[440, 0.02], [659, 0.08], [880, 0.14]], 0.2)(), n = filter(1), k = sinus();
    return t =>
      g(t) * 0.8 +
      n(rau(), 800 + 3500 * bis(t, 0, 0.15), 2) * ab(t, 0.06) * 0.8 +
      k(50 + 120 * ab(t, 0.03)) * ab(t, 0.08);
  });
  T('wahlR', 1.1, 0.34, { h: 0.35 }, () => {
    const b = blech(65.4), d = blech(92.5), n = filter(1);
    return t =>
      tanh(1.8 * (b(t) + 0.8 * d(t))) * (1 - bis(t, 0.2, 1.1)) + n(rau(), 3000 * ab(t, 0.15) + 300, 2) * ab(t, 0.1);
  });
  T('wahlK', 1.9, 0.36, { h: 0.5, du: 0.6 }, () => {
    const g = glas([[587, 0.05], [740, 0.13], [880, 0.21], [1175, 0.29], [1480, 0.37]], 0.4)(),
      b = blech(73.4),
      c = blech(146.8),
      k = bumm(1, 50)();
    return t => g(t) * 0.55 + (b(t) + 0.7 * c(t)) * (1 - bis(t, 0.4, 1.7)) * 0.5 + k(t) * 0.5;
  });
  T('wurf', 0.5, 0.2, { h: 0.12 }, () => {
    const n = filter(1);
    return t => {
      const i = floor(t / 0.045), p = t - i * 0.045;
      return i > 8 ? 0 : n(rau(), 1500 + i * 350, 2.5) * ab(p, 0.009) * 1.4 * (0.5 + i * 0.06);
    };
  });
  T('verloren', 3.6, 0.6, { h: 0.55, du: 3 }, () => {
    const b = bumm(2.5, 170)(), a = blech(65.4), c = blech(77.8), s = saegen(4, 0.03), f = filter();
    return t =>
      b(t) * 0.8 +
      tanh(1.6 * (a(t) + c(t) * 0.8)) * (1 - bis(t, 0.8, 3.4)) * 0.45 +
      f(s(110 * 2 ** (-bis(t, 0, 2.6) * 1.6)), 900 * (1 - bis(t, 0, 3.3)) + 60, 1.5) * (1 - bis(t, 1.6, 3.5)) * 0.35;
  });
  T('sieg', 3.8, 0.5, { h: 0.55, du: 3 }, () => {
    const N = [[146.8, 0], [220, 0.22], [293.7, 0.44], [370, 0.66], [440, 0.66], [587, 0.66]].map(([f, z]) => [
        blech(f), z,
      ]),
      k = bumm(1.4, 30)(),
      b = blech(73.4);
    return t => {
      let y = 0;
      for (const [n, z] of N) if (t >= z) y += n(t - z);
      return (
        tanh(0.6 * (y + (t > 0.66 ? b(t - 0.66) * 1.4 : 0))) * (1 - bis(t, 2, 3.8)) * 0.8 +
        (t > 0.66 ? k(t - 0.66) * 0.5 : 0)
      );
    };
  });
  T('wandel', 3.2, 0.4, { h: 0.5, min: 1, du: 1 }, () => {
    const b = braun(), f = filter(), s = saegen(4, 0.03), g = filter(), k = knister(400, 2200, 6);
    return t => {
      const e = sin(Math.PI * min(1, t / 3.2)) ** 0.7;
      return (
        tanh(2 * (f(b() * 2 + rau() * 0.3, 140 + 500 * e) + g(s(36.7), 120 + 500 * e, 1.5) * 0.6)) * e * 0.9 +
        k(30 * e) * 0.5
      );
    };
  });
  T('donner', 3.8, 0.42, { n: 3, h: 0.35, j: 0.2, min: 0.6, du: 0.6 }, () => {
    const b = braun(),
      n = filter(),
      m = filter(2),
      H = Array.from({ length: 7 }, () => [z01() * 2.2, 0.12 + z01() * 0.3, 0.4 + z01() * 0.6]);
    return t => {
      let e = 0;
      for (const [z, d, v] of H) if (t > z) e += v * auf(t - z, 0.03) * exp(-(t - z) / d / 1.6);
      return (
        tanh(2.4 * (n(b() * 2 + rau() * 0.5, 170 + 2600 * ab(t, 0.12)) * (e + 0.25) * ab(t, 1.5))) * 0.9 +
        m(rau(), 2500) * ab(t, 0.035) * 0.8
      );
    };
  });

  /* ---------- Endlose Geräusche: Umgebung je Karte und Katastrophen. [Lautstärke, Klang] ---------- */
  const BETT = {};
  const B = (name, v, f) => {
    BETT[name] = { v, f };
  };
  B('wind', 0.16, () => {
    const n = filter(1), m = filter(1), a = sinus(), b = sinus();
    return () => {
      const u = a(0.17), w = b(0.29);
      return n(rau(), 420 + 190 * u, 2.4) * (0.7 + 0.3 * w) + m(rau(), 1150 + 380 * w, 5) * (0.3 + 0.2 * u);
    };
  });
  B('lava', 0.24, () => {
    const b = braun(), f = filter(), k = knister(120, 420, 9, 6), z = knister(1500, 4200, 5);
    return () => f(b() * 2, 190) + k(5) * 1.3 + z(9) * 0.22;
  });
  B('nacht', 0.1, () => {
    const n = filter(1), g = sinus(), c = sinus(), d = sinus(), a = sinus();
    return t => {
      const p = t % 1.4, q = (t + 0.6) % 2.1;
      return (
        n(rau(), 600 + 200 * a(0.2), 1) * 0.35 +
        g(4250) * (p < 0.42 ? max(0, sin(PI2 * 24 * p)) * 0.11 : 0) +
        c(3720) * (q < 0.3 ? max(0, sin(PI2 * 31 * q)) * 0.08 : 0) +
        d(118) * 0.05
      );
    };
  });
  B('regen', 0.17, () => {
    const n = filter(2), m = filter(1), k = knister(1800, 5200, 6, 6), a = sinus();
    return () => n(rau(), 2600) * 0.3 + m(rau(), 520 + 120 * a(0.13), 1) * 0.5 + k(60) * 0.3;
  });
  B('all', 0.15, () => {
    const a = sinus(), b = sinus(), c = sinus(), n = filter(1), w = sinus();
    return () =>
      a(49) * 0.6 + b(73.7) * 0.35 + c(98.4) * 0.16 * (1 + w(0.23)) + n(rau(), 900 + 300 * w(0.11), 7) * 0.12;
  });
  B('sturmwind', 0.3, () => {
    const n = filter(1), m = filter(1), l = filter(), a = sinus(), b = sinus();
    return () => {
      const u = a(0.23), w = b(0.61);
      return (
        n(rau(), 620 + 360 * u + 90 * w, 4) * 1.1 +
        m(rau(), 1500 + 600 * u, 7) * 0.6 +
        l(rau(), 240) * 0.9 * (0.8 + 0.2 * w)
      );
    };
  });
  B('beben', 0.42, () => {
    const b = braun(), f = filter(), k = knister(160, 900, 7, 6), w = sinus();
    return () => tanh(1.8 * f(b() * 2.4, 120 + 40 * w(0.7))) * (0.75 + 0.25 * w(5.3)) + k(22) * 0.7;
  });
  B('ion', 0.13, () => {
    const s = saegen(3, 0.01), f = filter(1), k = knister(2200, 8000, 6, 6), w = sinus();
    return () => tanh(2.6 * (f(s(98), 700 + 420 * w(0.37), 2.5) * 0.8 + k(38) * 0.4));
  });
  const KARTENBETT = ['wind', 'wind', 'lava', 'nacht', 'regen', 'all'],
    EVBETT = {
      ion: 'ion',
      sonne: 'ion',
      gravi: 'all',
      blitz: 'sturmwind',
      sand: 'sturmwind',
      tornado: 'sturmwind',
      beben: 'beben',
      vulkan: 'beben',
      lawine: 'beben',
      nebel: 'wind',
    };

  /* ---------- Instrumente ----------
     [Dauer, Klang(Frequenz), endlos]. Jede dritte Tonhöhe wird gerechnet, die dazwischen spielt der Browser etwas
     schneller oder langsamer. */
  const INSTR = {
    flaeche: [
      4.4,
      f => () => {
        const s = saegen(6, 0.011), g = filter(), h = filter(1), w = sinus();
        return () => {
          const x = s(f) + 0.35 * s(f * 0.5);
          return g(x, 650 + 260 * w(0.23), 0.6) * 0.8 + h(x, 1150 + 200 * w(0.31), 2) * 0.35;
        };
      },
      1,
    ],
    chor: [
      4.4,
      f => () => {
        const s = saegen(6, 0.018), a = filter(1), b = filter(1), c = filter(1), v = sinus(), r = filter(1);
        return () => {
          const x = s(f * (1 + 0.005 * v(4.7))) + 0.08 * rau();
          return a(x, 640, 5) + 0.6 * b(x, 1080, 7) + 0.28 * c(x, 2650, 8) + r(rau(), 3200, 1) * 0.02;
        };
      },
      1,
    ],
    streich: [
      0.55,
      f => () => {
        const s = saegen(5, 0.009), g = filter(), b = filter(1), n = filter(1);
        return t =>
          g(s(f), f * 1.6 + f * 9 * ab(t, 0.09), 0.8) * auf(t, 0.008) * ab(t, 0.13) +
          b(s(f), 480, 2) * ab(t, 0.1) * 0.25 +
          n(rau(), 2600, 1.5) * ab(t, 0.012) * 0.3;
      },
    ],
    horn: [
      2.6,
      f => () => {
        const b = blech(f), c = blech(f * 1.003);
        return t => tanh(1.2 * (b(t) + c(t))) * (1 - bis(t, 1.7, 2.6));
      },
    ],
    stoss: [
      0.8,
      f => () => {
        const b = blech(f), c = blech(f * 0.5);
        return t => tanh(2 * (b(t) + 0.8 * c(t))) * (1 - bis(t, 0.12, 0.7));
      },
    ],
    bass: [
      0.5,
      f => () => {
        const s = saegen(2, 0.008), k = sinus(), g = filter();
        return t =>
          tanh(1.7 * (g(s(f), f * 2 + f * 14 * ab(t, 0.06), 1.1) * 0.7 + k(f) * 0.8)) * auf(t, 0.004) * ab(t, 0.17);
      },
    ],
    zupf: [
      0.6,
      f => () => {
        const a = saegen(3, 0.012), g = filter(), k = sinus();
        return t =>
          (g(a(f), f * 1.5 + 3400 * ab(t, 0.05), 1.8) + 0.3 * k(f * 2) * ab(t, 0.05)) * auf(t, 0.003) * ab(t, 0.13);
      },
    ],
    glocke: [
      2.4,
      f => () => {
        const a = sinus(), m = sinus(), b = sinus();
        return t =>
          a(f, 0.22 * m(f * 3.53) * ab(t, 0.25)) * auf(t, 0.003) * ab(t, 0.6) + 0.25 * b(f * 2.01) * ab(t, 0.3);
      },
    ],
  };
  /* Schlagzeug: Dauer, Klang */
  const SCHLAG = {
    kick: [
      0.5,
      () => {
        const s = sinus(), n = filter(1);
        return t => tanh(2 * s(42 + 150 * ab(t, 0.022)) * ab(t, 0.13)) + n(rau(), 3000, 1) * ab(t, 0.004) * 0.5;
      },
    ],
    taiko: [
      1.3,
      () => {
        const s = sinus(), q = sinus(), n = filter(), b = filter(1);
        return t =>
          tanh(
            1.8 *
              (s(52 + 58 * ab(t, 0.05)) * ab(t, 0.3) +
                0.4 * q(97 + 40 * ab(t, 0.03)) * ab(t, 0.14) +
                n(rau(), 240 + 2200 * ab(t, 0.02)) * ab(t, 0.05))
          ) +
          b(rau(), 180, 2) * ab(t, 0.35) * 0.25;
      },
    ],
    tom: [
      0.7,
      () => {
        const s = sinus(), n = filter(1);
        return t => tanh(1.6 * (s(98 + 90 * ab(t, 0.03)) * ab(t, 0.16) + n(rau(), 900, 1) * ab(t, 0.02)));
      },
    ],
    snare: [
      0.5,
      () => {
        const s = sinus(), n = filter(2), m = filter(1);
        return t =>
          tanh(
            1.5 *
              (s(178 + 70 * ab(t, 0.02)) * ab(t, 0.06) +
                n(rau(), 1900) * ab(t, 0.1) * 0.8 +
                m(rau(), 900, 1) * ab(t, 0.05))
          );
      },
    ],
    hut: [
      0.12,
      () => {
        const n = filter(2);
        return t => n(rau(), 7800) * ab(t, 0.022);
      },
    ],
    becken: [
      2.6,
      () => {
        const n = filter(2), m = metall([[3170, 0.1, 0.5], [4430, 0.1, 0.6], [5870, 0.08, 0.4], [7230, 0.07, 0.5]]);
        return t => n(rau(), 4200) * auf(t, 0.004) * ab(t, 0.7) * 0.7 + m(t) * 0.4;
      },
    ],
    steig: [
      2,
      () => {
        const n = filter(1);
        return t => n(rau(), 500 + 7000 * (t / 2) ** 2, 1.6) * (t / 2) ** 2;
      },
    ],
    herz: [
      0.5,
      () => {
        const s = sinus();
        return t => s(40 + 42 * ab(t, 0.03)) * (ab(t, 0.07) + (t > 0.17 ? 0.7 * ab(t - 0.17, 0.07) : 0));
      },
    ],
  };
  /* ---------- Musik ----------
     Eigene Stücke, je Karte eins, im Browser gespielt. Alle 16tel ruft takt() den nächsten Schritt auf. Wie dicht es
     klingt, hängt von der Lage ab:
     0 Ruhe zwischen den Wellen, 1 bis 3 je nach Welle und Zahl der Gegner, 4 Boss. Im zweiten und dritten Akt liegt
     alles höher.
     g: Grundton (MIDI), l: Tonleiter, b: Schläge pro Minute, a: Akkorde als Stufen der Leiter (je zwei Takte), i:
     Instrument der Läufe, m: Muster der Läufe, th: Thema */
  const MOLL = [0, 2, 3, 5, 7, 8, 10],
    DORISCH = [0, 2, 3, 5, 7, 9, 10],
    PHRYG = [0, 1, 4, 5, 7, 8, 10],
    HARM = [0, 2, 3, 5, 7, 8, 11];
  const STUECK = [
    { g: 38, l: MOLL, b: 98, a: [0, 5, 2, 6], i: 'zupf', m: [0, 4, 2, 4, 7, 4, 2, 4], th: 0 },
    { g: 40, l: PHRYG, b: 102, a: [0, 1, 0, 6], i: 'streich', m: [0, 0, 4, 0, 5, 4, 2, 1], th: 2 },
    { g: 36, l: HARM, b: 110, a: [0, 0, 5, 4], i: 'streich', m: [0, 2, 4, 0, 2, 4, 7, 4], th: 1 },
    { g: 33, l: DORISCH, b: 94, a: [0, 3, 0, 6], i: 'glocke', m: [0, 4, 7, 9, 7, 4, 2, 4], th: 0 },
    { g: 42, l: MOLL, b: 116, a: [0, 5, 3, 6], i: 'streich', m: [0, 7, 4, 7, 2, 7, 4, 7], th: 1 },
    { g: 43, l: MOLL, b: 104, a: [0, 2, 6, 3], i: 'zupf', m: [0, 2, 4, 7, 9, 7, 4, 2], th: 2 },
  ];
  /* Themen: je Akkord [Schritt, Ton über dem Grundton des Akkords, Länge], 32 Schritte lang */
  const THEMA = [
    [
      [[0, 4, 12], [12, 2, 4], [16, 0, 16]], [[0, 2, 12], [12, 4, 4], [16, 3, 8], [24, 2, 8]],
      [[0, 4, 12], [12, 6, 4], [16, 7, 16]], [[0, 7, 8], [8, 4, 8], [16, 2, 8], [24, 1, 8]],
    ],
    [
      [[0, 0, 8], [8, 2, 8], [16, 4, 16]], [[0, 4, 12], [12, 5, 4], [16, 4, 16]], [[0, 0, 8], [8, 4, 8], [16, 7, 16]],
      [[0, 7, 6], [6, 6, 2], [8, 4, 8], [16, 2, 16]],
    ],
    [
      [[0, 0, 6], [6, 1, 2], [8, 2, 8], [16, 4, 16]], [[0, 4, 6], [6, 2, 2], [8, 1, 8], [16, 0, 16]],
      [[0, 4, 6], [6, 5, 2], [8, 7, 8], [16, 4, 16]], [[0, 2, 8], [8, 4, 8], [16, 0, 16]],
    ],
  ];
  // Boss: eigene Akkorde, je einen Takt, und ein Motiv im tiefen Blech
  const BOSSA = [0, 0, 5, 4],
    RIFF = [[0, 0], [3, 0], [6, 1], [8, 0], [11, 0], [12, 4], [14, 2]];
  const TROMMEL = {
    kick: ['', '', 'x.......x.......', 'x...x...x...x...', 'x..x..x.x..x..x.'],
    taiko: ['', 'x...............', 'x..x..x.....x...', 'x..x..x...x.x...', 'x.xx..x.x.xx.xx.'],
    snare: ['', '', '....x.......x...', '....x.......x..x', '....x..x....x..x'],
    hut: ['', '', '..x...x...x...x.', 'x.x.x.x.x.x.x.x.', 'x.xxx.xxx.xxx.xx'],
  },
    TVOL = { kick: 0.36, taiko: 0.27, snare: 0.17, hut: 0.05 },
    BASS = ['', 'x.......x.......', 'x..x..x.x..x..x.', 'x.xxx.xxx.xxx.xx', 'x.xxx.xxx.xxx.xx'];
  /* Ein Schritt. z: n Schritt seit dem Anfang, st Dichte, ka Karte, ak Akt, d Sekunden je Schritt. aus:
     note(Instrument, Ton, Lautstärke, Sekunden, Seite) und schlag(Name, Lautstärke) */
  function schritt(z, aus) {
    const P = STUECK[z.ka] || STUECK[0],
      { n, st, d } = z,
      boss = st === 4,
      s = n % 16,
      takt = floor(n / 16),
      lang = boss ? 16 : 32,
      ak = boss ? BOSSA[takt % 4] : P.a[floor(n / 32) % 4],
      q = n % lang,
      g = P.g + [0, 2, 3][z.ak || 0],
      leiter = boss ? HARM : P.l,
      // dichte Stellen sind nicht viel lauter als ruhige
      ton = (stufe, okt = 0) => g + 12 * okt + leiter[(((ak + stufe) % 7) + 7) % 7] + 12 * floor((ak + stufe) / 7),
      teil = floor(n / 128) % 2,
      hv = 0.85 + 0.3 * Math.random(),
      lv = [1.3, 1.3, 1, 0.8, 0.7][st],
      note = (i, m, v, l, x) => aus.note(i, m, v * lv, l, x),
      schlag = (k, v) => aus.schlag(k, v * lv);
    if (q === 0)
      for (const [x, o, p] of [[0, 1, 0], [2, 1, -0.5], [4, 1, 0.5], ...(st === 0 ? [[7, 1, 0.2]] : [])])
        note((z.st === 0 && teil) || boss ? 'chor' : 'flaeche', ton(x, o), st === 0 ? 0.2 : 0.1, lang * d, p);
    if (st === 0) {
      for (const [a, x, l] of THEMA[P.th][floor(n / 32) % 4]) if (q === a) note('glocke', ton(x, 2), 0.24, l * d, 0.25);
      return;
    }
    if (BASS[st][s] === 'x') note('bass', ton(0, 0), (s % 4 ? 0.24 : 0.34) * hv * (st > 2 ? 0.8 : 1), d * 3);
    if (!boss && (st > 1 || s % 2 === 0)) {
      const x = P.m[(st > 1 ? n : n / 2) % 8];
      note(P.i, ton(x, 2), (s % 4 ? 0.15 : 0.23) * hv, d * 2, s % 2 ? 0.45 : -0.45);
    }
    if (boss) {
      for (const [a, x] of RIFF) if (s === a) note('stoss', ton(x, 1), 0.24 * hv, d * 3);
      note('streich', ton([0, 2, 4, 2][n % 4], 2), (s % 4 ? 0.1 : 0.17) * hv, d * 2, s % 2 ? 0.5 : -0.5);
      if (takt % 8 > 3)
        for (const [a, x, l] of THEMA[1][takt % 4])
          if (a < 16 && s === a) note('horn', ton(x, 1), 0.24, min(l, 16) * d, 0.15);
    } else if (teil || st === 3)
      for (const [a, x, l] of THEMA[P.th][floor(n / 32) % 4])
        if (q === a) {
          note(st === 1 ? 'glocke' : 'horn', ton(x, st === 1 ? 2 : 1), st === 1 ? 0.12 : 0.26, l * d, 0.1);
          if (st === 3) note('chor', ton(x, 2), 0.05, l * d, -0.2);
        }
    const voll = takt % 8 === 7 && s >= 8; // Übergang am Ende von acht Takten
    for (const k in TROMMEL) if (TROMMEL[k][st][s] === 'x' && !(voll && k === 'snare')) schlag(k, TVOL[k] * hv);
    if (voll && st > 1 && (s % 2 === 0 || s > 12)) schlag(s < 12 ? 'tom' : 'snare', (0.14 + 0.02 * s) * hv);
    if (takt % 8 === 6 && s === 8 && st > 1) schlag('steig', 0.14);
    if (takt % 8 === 0 && s === 0 && st > 1) schlag('becken', 0.2);
  }

  /* ---------- Mischpult ----------
     Klänge und Umgebung und Musik haben je einen Regler, alles läuft am Ende durch einen Begrenzer. Der Hall ist ein
     gerechneter Raum. */
  let c = null,
    summe,
    fx,
    natur,
    musik,
    duck,
    tief,
    hall,
    laut = true,
    M = null,
    L = null,
    uhr = 0,
    donner = 0,
    alarm = 0,
    zeitF = 1,
    stimmen = 0,
    rechnet = false;
  const PUF = new Map(), letzte = {}, laeuft = new Map(), wart = [];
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
  function an() {
    const x = Snd.ctx();
    if (!x) return null;
    if (c) {
      if (!laut) {
        laut = true;
        zu(summe.gain, 1, 0.02);
      }
      return c;
    }
    c = x;
    const b = c.createDynamicsCompressor();
    b.threshold.value = -13;
    b.knee.value = 8;
    b.ratio.value = 8;
    b.attack.value = 0.003;
    b.release.value = 0.16;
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
    summe = regler(1, b);
    hall = c.createConvolver();
    hall.buffer = r;
    hall.connect(regler(0.75, summe));
    fx = regler(0.9, summe);
    natur = regler(1, summe);
    duck = regler(1, summe);
    duck.connect(sieb('highpass', 260, regler(0.32, hall)));
    musik = regler(0, duck);
    tief = sieb('lowpass', 16000, musik);
    return c;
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
  const puffer = ([key, f]) => PUF.get(key) || fuelle(key, ganz(f())),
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
  const klang = (n, i) => ['k' + n + i, einzeln(TON[n].d, TON[n].f, i)],
    bett = n => ['b' + n, stereo(7.4, BETT[n].f)],
    schl = n => ['s' + n, einzeln(...SCHLAG[n])],
    instr = (n, m) => {
      const [d, f, e] = INSTR[n], F = f(440 * 2 ** ((m - 69) / 12));
      return ['m' + n + m, e ? stereo(d, F) : einzeln(d, F)];
    };
  function quelle(b, ziel, v, x, h, rate, t) {
    const s = c.createBufferSource(), g = c.createGain();
    s.buffer = b;
    s.playbackRate.value = rate;
    g.gain.value = v;
    s.connect(g);
    let z = g;
    if (x && c.createStereoPanner) {
      z = c.createStereoPanner();
      z.pan.value = x;
      g.connect(z);
    }
    z.connect(ziel);
    if (h) {
      const q = c.createGain();
      q.gain.value = h;
      z.connect(q);
      q.connect(hall);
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
  /* Klang n abspielen. x: links -1 bis rechts 1. o: v lauter oder leiser, r höher oder tiefer, at Sekunden später. Gibt
     etwas zum Anhalten zurück. */
  function spiel(n, x = 0, o = {}) {
    // zu viel auf einmal: Kleines fällt weg
    const D = TON[n];
    if (!D || !an()) return null;
    const t = c.currentTime + (o.at || 0);
    if (!o.at) {
      if (t - (letzte[n] ?? -9) < D.min) return null;
      letzte[n] = t;
    }
    if (stimmen > 56 && D.v < 0.3) return null;
    if (D.du) {
      duck.gain.cancelScheduledValues(t);
      duck.gain.setTargetAtTime(0.42, t, 0.03);
      duck.gain.setTargetAtTime(1, t + D.du, 0.35);
    }
    const q = quelle(
      puffer(klang(n, floor(Math.random() * D.n))),
      fx,
      D.v * (o.v || 1),
      x,
      D.h,
      (o.r || 1) * (1 + (Math.random() - 0.5) * D.j * 2) * zeitF,
      t
    );
    return {
      stopp() {
        q.g.gain.setTargetAtTime(0, c.currentTime, 0.03);
        q.s.stop(c.currentTime + 0.2);
      },
    };
  }
  const pegel = () => (S.mus === false || !M ? 0 : ST.mode === 'pause' ? 0.12 : 0.32);
  /* Musik: Was noch nicht gerechnet ist, bleibt still, statt das Spiel anzuhalten */
  const AUS = {
    note(n, m, v, len, x = 0) {
      const b = Math.round(m / 3) * 3, e = INSTR[n][2], p = PUF.get('m' + n + b);
      if (!p) return;
      const q = quelle(p, tief, e ? 0 : v, x, 0, 2 ** ((m - b) / 12), M.t), g = q.g.gain;
      if (e) {
        q.s.loop = true;
        g.setTargetAtTime(v, M.t, 0.35);
        g.setTargetAtTime(0, M.t + len, 0.3);
        q.s.stop(M.t + len + 1.6);
      } else if (n === 'horn') {
        g.setTargetAtTime(0, M.t + len, 0.12);
        q.s.stop(M.t + len + 0.8);
      }
    },
    schlag(n, v) {
      const p = PUF.get('s' + n);
      if (p) quelle(p, tief, v, 0, 0, 1, M.t);
    },
  };
  /* Umgebung: was klingen soll, blendet ein, alles andere aus */
  function umgebung(soll) {
    for (const [n, q] of laeuft)
      if (!soll[n]) {
        zu(q.g.gain, 0, 0.5);
        q.s.stop(c.currentTime + 2.5);
        laeuft.delete(n);
      }
    for (const n in soll) {
      let q = laeuft.get(n);
      if (!q) {
        q = quelle(puffer(bett(n)), natur, 0, 0, 0, 1, c.currentTime);
        q.s.loop = true;
        laeuft.set(n, q);
      }
      zu(q.g.gain, soll[n] * BETT[n].v, 0.8);
    }
  }
  const dichte = l =>
    l.ph !== 'kampf' || ST.mode === 'pick'
      ? 0
      : l.boss
        ? 4
        : min(3, max(l.hp < 25 ? 3 : 1, 1 + (l.w >= 3) + (l.w >= 7 || l.en >= 12)));
  /* Läuft alle 50 ms, solange eine Runde läuft, und plant die Musik ein Stück voraus */
  function takt() {
    const da = ST.g === GAMES.bf && L && (ST.mode === 'play' || ST.mode === 'pick' || ST.mode === 'pause');
    if (!da) {
      if (c) {
        M = null;
        zu(musik.gain, 0, 0.4);
        umgebung({});
      }
      clearInterval(uhr);
      uhr = 0;
      L = null;
      zeitF = 1;
      return;
    }
    if (!S.snd) {
      if (c && laut) {
        laut = false;
        zu(summe.gain, 0, 0.02);
        umgebung({});
      }
      return;
    }
    if (document.hidden || !an()) return;
    const l = L(), t = c.currentTime, ruhe = ST.mode === 'pause';
    if (!l) return;
    zeitF = l.zl > 0 ? 0.8 : 1;
    zu(musik.gain, pegel(), 0.25);
    zu(tief.frequency, ruhe ? 420 : l.zl > 0 ? 900 : l.hp < 25 && l.ph === 'kampf' ? 5200 : 16000, 0.15);
    zu(natur.gain, ruhe ? 0.3 : 1, 0.3);
    const ev = l.ph === 'kampf' ? EVBETT[l.ev] : null,
      soll = { [l.ka === 3 && l.ak === 2 ? 'lava' : KARTENBETT[l.ka] || 'wind']: ev ? 0.6 : 1 };
    if (ev) soll[ev] = 1;
    umgebung(soll);
    if (!ruhe) {
      if (((l.ev === 'blitz' && l.ph === 'kampf') || (l.ka === 4 && l.ak > 0)) && t > donner) {
        if (donner) spiel('donner', Math.random() * 1.4 - 0.7, { v: 0.5 + Math.random() * 0.6 });
        donner = t + 3 + Math.random() * 7;
      }
      if (l.hp < 25 && l.ph === 'kampf' && t > alarm) {
        alarm = t + 1.7;
        spiel('alarm');
      }
    }
    if (M.t < t) M.t = t + 0.06; // Anfang, oder die Seite hing kurz
    while (M.t < t + 0.22) {
      if (M.n % 8 === 0) {
        const st = dichte(l);
        if (st !== M.st) {
          if ((st > 0 && M.st <= 0) || st === 4) {
            AUS.schlag('becken', 0.22);
            AUS.schlag('taiko', 0.5);
          }
          if ((st === 4) !== (M.st === 4) || M.st < 0) M.n = 0;
          M.st = st;
        }
        M.d = 15 / ((STUECK[l.ka] || STUECK[0]).b + (st === 4 ? 10 : 0));
      }
      if (S.mus !== false) {
        schritt({ n: M.n, st: M.st, ka: l.ka, ak: l.ak, d: M.d }, AUS);
        if (l.hp < 25 && M.st > 0 && M.n % 8 === 0) AUS.schlag('herz', 0.55);
      }
      M.n++;
      M.t += M.d;
    }
  }
  /* f sagt, wie es gerade steht: ka Karte, ak Akt, w Welle, ph Phase, boss, hp, en Zahl der Gegner, zl Zeitlupe, ev
     Katastrophe */
  function start(f) {
    L = f;
    M = { n: 0, t: 0, st: -1, d: 0.15 };
    donner = alarm = 0;
    vorab(f().ka);
    if (!uhr) uhr = setInterval(takt, 50);
    takt();
  }
  /* Im Leerlauf vorrechnen: alle Klänge, dann Schlagzeug und Töne der Musik für die Karte (-1: noch offen) */
  const fertigK = new Set();
  function vorab(ka) {
    const l = [],
      neu = a => l.push(a);
    for (const n in SCHLAG) neu(schl(n));
    for (const n in TON) for (let i = 0; i < TON[n].n; i++) neu(klang(n, i));
    if (ka >= 0 && !fertigK.has(ka)) {
      fertigK.add(ka);
      neu(bett(KARTENBETT[ka]));
      const nimm = {
        note(i, m) {
          neu(instr(i, Math.round(m / 3) * 3));
        },
        schlag() {},
      };
      for (const ak of [0, 1, 2])
        for (const st of [1, 2, 3, 4, 0]) for (let n = 0; n < 256; n++) schritt({ n, st, ka, ak, d: 0.1 }, nimm);
    }
    vorrat(l);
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
      if (c && (ST.g === GAMES.bf || ST.g === GAMES.mc)) {
        if (document.hidden) c.suspend();
        else if (S.snd) c.resume();
      }
    });
  return {
    spiel,
    start,
    vorab,
    /* Bausteine und Mischpult, auch für mcklang.js */
    werk: {
      rau,
      z01,
      ab,
      auf,
      bis,
      sinus,
      saege,
      filter,
      braun,
      knister,
      metall,
      saegen,
      glas,
      einzeln,
      stereo,
      quelle,
      puffer,
      hole: k => PUF.get(k),
      vorrat,
      regler,
      zu,
      sieb,
      pult: () => an() && { c, summe, hall },
    },
    probe: { TON, BETT, INSTR, SCHLAG, STUECK, schritt, rechne, glatt, schleife, SR },
  };
})(); // probe: zum Messen ohne Browser
