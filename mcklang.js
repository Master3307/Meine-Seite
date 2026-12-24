'use strict';
/* Klänge und Musik für „Meine Kraft“. Wie in bfklang.js gibt es keine Klangdateien: Alles wird aus Schwingungen, Rauschen
   und Filtern gerechnet.
   Jedes Tier und jedes Monster hat seine eigene Stimme, jedes Material seinen eigenen Klang. Läuft nur im Browser.
   Die Bausteine und das Mischpult gehören BFK (bfklang.js), hier stehen nur die Klänge selbst und wann sie spielen. */
const MCK = (() => {
  const {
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
    hole,
    vorrat,
    pult,
    regler,
    zu,
    sieb,
  } = BFK.werk,
    { sin, tanh, max, min, floor } = Math,
    PI2 = Math.PI * 2;

  /* ---------- Stimmen ----------
     Ein Kehlkopf (Sägezahn und Hauch) schwingt durch drei Resonanzen. p: Tonhöhe als Kurve [[Sekunde, Hertz], …], d:
     Dauer einer Silbe, v und w: Vokal am Anfang und am Ende,
     s: Größe des Rachens (über 1 kleiner), h: Hauch, g: Grollen [Hertz, Tiefe], m: Meckern [Hertz, Tiefe], z: Zittern
     der Tonhöhe [Hertz, Tiefe], e: [Anstieg, Ausklang], n: Silben [[Beginn, Höhe, Länge], …], r: rau */
  const VOKAL = {
    a: [820, 1250, 2700], o: [460, 850, 2500], u: [320, 700, 2300], e: [520, 1850, 2600], i: [300, 2300, 3100],
    m: [240, 900, 2100], oe: [480, 1450, 2300],
  };
  const kurve = P => t => {
    let i = 0;
    while (i < P.length - 2 && t > P[i + 1][0]) i++;
    const [a, x] = P[i], [b, y] = P[i + 1] || [a + 1, x];
    return x * (y / x) ** bis(t, a, b);
  };
  const stimme = o => i => {
    const a = saege(),
      b = saege(),
      zi = sinus(),
      gr = sinus(),
      me = sinus(),
      F = [filter(1), filter(1), filter(1)],
      K = kurve(o.p),
      V = VOKAL[o.v],
      U = VOKAL[o.w || o.v],
      s = (o.s || 1) * (1 + (i - 1) * 0.04),
      h = o.h === undefined ? 0.12 : o.h,
      [e0, e1] = o.e || [0.03, 0.09],
      sil = o.n || [[0, 1, 1]],
      D = o.d,
      r = o.r || 1.6,
      hoch = 1 + (i - 1) * 0.05;
    return t => {
      let S = sil[0];
      for (const x of sil) if (t >= x[0]) S = x;
      const q = (t - S[0]) / S[2];
      if (q < 0 || q > D) return 0;
      const u = q / D,
        f = K(q) * S[1] * hoch * (1 + (o.z ? o.z[1] * zi(o.z[0]) : 0)),
        k = min(1, q / e0) * min(1, (D - q) / e1);
      const x = (a(f) + 0.55 * b(f * 1.009)) * (1 - h) + rau() * h * 1.5;
      let y = 0;
      for (let j = 0; j < 3; j++) y += F[j](x, (V[j] + (U[j] - V[j]) * u) * s, o.q || 6) * [1, 0.75, 0.4][j];
      y = tanh(r * (y + x * 0.12));
      if (o.g) y *= 1 - o.g[1] * (0.5 + 0.5 * gr(o.g[0] * (1 + 0.25 * rau())));
      if (o.m) y *= 1 - o.m[1] * (0.5 + 0.5 * me(o.m[0]));
      return y * k;
    };
  };
  const laenge = o => (o.n ? max(...o.n.map(x => x[0] + o.d * x[2])) : o.d);
  /* Aus dem Ruf werden Schmerz (kürzer, höher, rauer) und Tod (länger, sinkt ab) */
  const ruf = (o, art) => {
    if (art === 'au')
      o = {
        ...o,
        n: null,
        d: max(0.16, o.d * 0.45),
        p: o.p.map(([t, f]) => [t * 0.45, f * 1.28]),
        h: min(0.6, (o.h || 0.12) + 0.1),
        r: (o.r || 1.6) * 1.6,
        e: [0.008, 0.08],
        ...o.au,
      };
    if (art === 'tot') {
      const d = max(0.5, o.d * 1.35);
      o = {
        ...o, n: null, d, p: [[0, o.p[0][1] * 1.15], [d * 0.3, o.p[0][1]], [d, o.p[0][1] * 0.5]],
        h: min(0.7, (o.h || 0.12) + 0.12), e: [0.012, d * 0.6], ...o.tot,
      };
    }
    return [laenge(o) + 0.03, stimme(o)];
  };
  /* Knochen, Hölzer, Steine: ein paar Schläge auf klingende Körper. f: Tonhöhen, k: Abklingzeit, n: [Zeitpunkte] */
  const klapper =
    (f, k, n, rausch = 0.5, hell = 3000) =>
    i => {
      const M = n.map((_, j) =>
          metall([
            [f[(j + i) % f.length] * (1 + 0.03 * i), 1, k], [f[(j + i) % f.length] * 2.76, 0.4, k * 0.5],
            [f[(j + i) % f.length] * 5.1, 0.18, k * 0.3],
          ])
        ),
        R = filter(1);
      return t => {
        let y = 0, r = 0;
        n.forEach((t0, j) => {
          const q = t - t0;
          if (q >= 0 && q < k * 9) {
            y += M[j](q) * (1 - j * 0.06);
            r += ab(q, 0.006);
          }
        });
        return tanh(1.5 * (y + R(rau(), hell, 1.2) * r * rausch * 3));
      };
    };
  /* Zischen und Fauchen */
  const fauch =
    (d, f0, f1, q, m = 0) =>
    i => {
      const F = filter(1), H = filter(2), w = sinus();
      return t => {
        const u = t / d, x = F(rau(), (f0 + (f1 - f0) * u) * (1 + i * 0.06), q) + H(rau(), 6500) * 0.25;
        return x * auf(t, d * 0.2) * min(1, (d - t) / (d * 0.35)) * (1 - m * (0.5 + 0.5 * w(26 + i * 3)));
      };
    };
  /* Glitschen und Schmatzen */
  const schmatz =
    (f, d, b = 1) =>
    i => {
      const s = sinus(), n = filter(1), k = filter();
      return t => {
        const u = t / d, F = f * (1 + i * 0.12) * (0.55 + 1.5 * sin(Math.PI * min(1, u * 1.1)) ** 2);
        return (
          tanh(
            1.7 *
              (s(F) * ab(t, d * 0.4) * 0.9 +
                n(rau(), F * 3.4, 3) * auf(t, 0.012) * ab(t, d * 0.35) * b +
                k(rau(), 300) * ab(t, 0.03))
          ) * min(1, (d - t) / 0.03)
        );
      };
    };
  /* Blasen */
  const blasen = (p, f0, f1, d) => () => {
    let q = 9, F = 400;
    const s = sinus();
    return t => {
      if (q > 0.06 && z01() < p / 44100) {
        q = 0;
        F = f0 + (f1 - f0) * z01();
      }
      q += 1 / 44100;
      return s(F * (1 + q * 9)) * auf(q, 0.003) * ab(q, 0.016) * min(1, (d - t) / 0.05);
    };
  };
  const mische =
      (...l) =>
      i => {
        const G = l.map(([f, v]) => [f(i), v]);
        return t => {
          let y = 0;
          for (const [g, v] of G) y += g(t) * v;
          return y;
        };
      },
    spaeter = (f, t0) => i => {
      const g = f(i);
      return t => (t < t0 ? 0 : g(t - t0));
    };
  const S3 = (l, h) => l.map((t, i) => [t, h ? h[i] : 1, 1]);
  /* Jedes Tier: [Lautstärke, Bauanleitung für „ruf“, „au“ und „tot“]. Ist sie eine Funktion, baut sie alle drei selbst.
     */
  const STIMME = {
    schleim: [0.26, a => [a === 'tot' ? 0.55 : 0.3, schmatz(a === 'au' ? 260 : 170, a === 'tot' ? 0.5 : 0.26)]],
    magmawuerfel: [
      0.28,
      a => [
        a === 'tot' ? 0.7 : 0.4,
        mische(
          [schmatz(a === 'au' ? 150 : 95, 0.36), 1],
          [
            () => {
              const k = knister(700, 3800, 8);
              return t => k(90 * ab(t, 0.15));
            },
            0.8,
          ]
        ),
      ],
    ],
    schaf: [0.24, { p: [[0, 300], [0.2, 345], [0.75, 290]], d: 0.78, v: 'e', w: 'a', m: [11, 0.75], h: 0.16 }],
    kuh: [
      0.34,
      {
        p: [[0, 98], [0.35, 142], [1, 128], [1.5, 88]], d: 1.5, v: 'm', w: 'o', s: 0.8, h: 0.1, e: [0.16, 0.4],
        au: { d: 0.6, p: [[0, 150], [0.6, 120]] },
      },
    ],
    schwein: [
      0.26,
      {
        p: [[0, 150], [0.06, 215], [0.17, 120]], d: 0.18, v: 'oe', w: 'a', s: 1.1, h: 0.42, g: [62, 0.7], r: 3,
        n: S3([0, 0.24, 0.42], [1, 0.88, 1.1]),
      },
    ],
    huhn: [
      0.2,
      {
        p: [[0, 520], [0.05, 760], [0.11, 480]], d: 0.11, v: 'a', w: 'o', s: 1.7, h: 0.1,
        n: [[0, 1, 1], [0.17, 0.95, 1], [0.34, 1.35, 2.2]], e: [0.008, 0.05],
      },
    ],
    hase: [
      0.12,
      {
        p: [[0, 1150], [0.05, 1500], [0.09, 1200]], d: 0.09, v: 'i', s: 1.8, h: 0.3, n: S3([0, 0.13]), e: [0.01, 0.04],
      },
    ],
    fuchs: [
      0.24,
      {
        p: [[0, 480], [0.07, 980], [0.22, 560]], d: 0.24, v: 'a', w: 'e', s: 1.35, h: 0.34, r: 3,
        n: S3([0, 0.36], [1, 1.1]),
      },
    ],
    ziege: [
      0.26,
      { p: [[0, 390], [0.15, 460], [0.9, 370]], d: 0.9, v: 'a', w: 'e', s: 1.12, m: [8.5, 0.85], h: 0.22, r: 2.6 },
    ],
    kamel: [
      0.32,
      {
        p: [[0, 86], [0.4, 120], [1.1, 78]], d: 1.15, v: 'o', w: 'oe', s: 0.76, h: 0.24, g: [21, 0.6], r: 2.4,
        e: [0.1, 0.3],
      },
    ],
    panda: [0.22, { p: [[0, 280], [0.12, 350], [0.4, 250]], d: 0.42, v: 'e', w: 'oe', m: [15, 0.5], h: 0.2 }],
    frosch: [
      0.3,
      a => {
        const d = a === 'tot' ? 0.6 : a === 'au' ? 0.18 : 0.42;
        return [
          d,
          i => {
            const F = filter(1), G = filter(1), s = saege();
            return t =>
              tanh(2 * (F(s(a === 'au' ? 95 : 58 + i * 5), 900 + 500 * bis(t, 0, d), 5) + 0.6 * G(s(120), 2100, 6))) *
              (0.35 + 0.65 * (sin(PI2 * (a === 'au' ? 40 : 27) * t) > 0 ? 1 : 0.1)) *
              auf(t, 0.02) *
              min(1, (d - t) / 0.08);
          },
        ];
      },
    ],
    biene: [
      0.14,
      a => [
        a === 'tot' ? 0.7 : 0.8,
        i => {
          const s = saegen(2, 0.03), F = filter(1), w = sinus();
          return t =>
            F(s((a === 'au' ? 265 : 188 + i * 9) * (1 + 0.05 * w(5)) * (a === 'tot' ? 1 - t * 0.7 : 1)), 850, 1.4) *
            auf(t, 0.09) *
            min(1, ((a === 'tot' ? 0.7 : 0.8) - t) / 0.2);
        },
      ],
    ],
    pilzkuh: [
      0.34,
      {
        p: [[0, 82], [0.4, 118], [1, 100], [1.6, 68]], d: 1.6, v: 'm', w: 'u', s: 0.72, h: 0.14, z: [4.5, 0.05],
        e: [0.18, 0.5], au: { d: 0.6, p: [[0, 128], [0.6, 96]] },
      },
    ],
    fledermaus: [
      0.09,
      a => [
        a === 'tot' ? 0.4 : 0.22,
        i => {
          const s = sinus();
          return t => {
            const q = t % 0.055;
            return (
              s((a === 'tot' ? 4200 : 6400 + i * 500) - q * 52000 * (a === 'tot' ? 0.3 : 1)) *
              auf(q, 0.004) *
              ab(q, 0.013) *
              (1 - bis(t, 0.15, a === 'tot' ? 0.4 : 0.22))
            );
          };
        },
      ],
    ],
    kabeljau: [
      0.16,
      a => [0.24, klapper([210, 260], 0.02, a === 'tot' ? [0, 0.07, 0.13, 0.18] : [0, 0.06], 1.2, 1500)],
    ],
    lachs: [
      0.17,
      a => [0.3, mische([klapper([150, 185], 0.03, [0, 0.09], 1.4, 1100), 1], [blasen(26, 300, 700, 0.3), 0.5])],
    ],
    tropenfisch: [
      0.13,
      a => [
        0.26, mische([klapper([420, 560], 0.014, [0, 0.05, 0.09], 0.8, 2600), 0.7], [blasen(44, 900, 2000, 0.26), 0.8]),
      ],
    ],
    kugelfisch: [
      0.2,
      a => [
        0.5,
        i => {
          const s = saege(), F = filter(1), n = filter(1);
          return t => {
            const u = t / 0.5;
            return (
              tanh(
                2 *
                  (F(s(a === 'tot' ? 240 - 300 * u * 0.6 : 120 + 260 * u), 600 + 900 * u, 4) * 0.7 +
                    n(rau(), 1300, 2) * 0.35)
              ) *
              auf(t, 0.03) *
              min(1, (0.5 - t) / 0.08)
            );
          };
        },
      ],
    ],
    tintenfisch: [0.18, a => [0.5, mische([schmatz(120, 0.42, 1.6), 1], [blasen(30, 250, 650, 0.5), 0.6])]],
    leuchttinte: [
      0.17,
      a => [
        0.7,
        mische([schmatz(200, 0.36, 0.7), 0.6], [glas([[1175, 0.02], [1568, 0.12], [1976, 0.22, 0.7]], 0.22), 0.55]),
      ],
    ],
    wolf: [
      0.28,
      {
        p: [[0, 190], [0.05, 300], [0.16, 150]], d: 0.17, v: 'a', w: 'o', h: 0.34, g: [70, 0.5], r: 3.4,
        n: S3([0, 0.24], [1, 0.94]), e: [0.006, 0.07],
        tot: { v: 'i', w: 'u', p: [[0, 620], [0.7, 260]], d: 0.7, h: 0.2, g: null },
      },
    ],
    eisbaer: [
      0.38,
      {
        p: [[0, 72], [0.3, 104], [1.1, 58]], d: 1.15, v: 'a', w: 'o', s: 0.68, h: 0.44, g: [34, 0.7], r: 4,
        e: [0.08, 0.4],
      },
    ],
    spinne: [
      0.24,
      a => [
        a === 'tot' ? 0.7 : 0.42,
        mische(
          [fauch(a === 'tot' ? 0.7 : 0.4, 3600, 2300, 1.6, 0.8), 1],
          [klapper([1900, 2300, 1500], 0.008, [0, 0.05, 0.1, 0.14, 0.2, 0.24], 0.4, 5200), 0.6]
        ),
      ],
    ],
    hoehlenspinne: [
      0.2,
      a => [
        a === 'tot' ? 0.5 : 0.3,
        mische(
          [fauch(a === 'tot' ? 0.5 : 0.28, 5600, 4200, 2.4, 0.9), 1],
          [klapper([3100, 3700, 2700], 0.005, [0, 0.03, 0.06, 0.1, 0.13, 0.17], 0.3, 7000), 0.7]
        ),
      ],
    ],
    creeper: [
      0.28,
      a =>
        a === 'tot'
          ? [0.8, fauch(0.8, 2200, 700, 1)]
          : a === 'au'
            ? [0.3, fauch(0.3, 2800, 1500, 1.4, 0.4)]
            : [
                0.6,
                mische(
                  [fauch(0.6, 1500, 2600, 0.9, 0.3), 1],
                  [
                    () => {
                      const b = braun(), f = filter();
                      return t => f(b(), 300) * auf(t, 0.1) * ab(t, 0.3);
                    },
                    1.2,
                  ]
                ),
              ],
    ],
    hexe: [
      0.26,
      {
        p: [[0, 430], [0.05, 560], [0.12, 400]], d: 0.12, v: 'e', w: 'a', s: 1.12, h: 0.2, r: 2.4,
        n: [[0, 1, 1], [0.15, 1.12, 1], [0.3, 1.02, 1], [0.45, 0.94, 1], [0.6, 0.84, 1.7]], au: { v: 'a', d: 0.24 },
      },
    ],
    enderman: [
      0.3,
      a => [
        a === 'tot' ? 1.4 : a === 'au' ? 0.4 : 1.1,
        i => {
          const s = stimme({
            p: [[0, 150], [0.5, 96], [1.4, 132]], d: a === 'tot' ? 1.4 : a === 'au' ? 0.4 : 1.1, v: 'oe', w: 'u',
            s: 0.7, h: 0.2, z: [3.1, 0.35], g: [17, 0.6], r: 3, e: [0.35, 0.12],
          })(i),
            n = filter(1),
            w = sinus();
          return t => s(t) + n(rau(), 500 + 700 * (1 + w(2.3)), 7) * 0.7 * auf(t, 0.3) * min(1, max(0, 1.3 - t) / 0.4);
        },
      ],
    ],
    zombie: [
      0.3,
      {
        p: [[0, 92], [0.4, 118], [1.1, 70]], d: 1.15, v: 'o', w: 'a', s: 0.92, h: 0.3, g: [24, 0.55], r: 3,
        z: [5, 0.05], e: [0.12, 0.35],
      },
    ],
    wuestenzombie: [
      0.28,
      {
        p: [[0, 112], [0.3, 128], [0.9, 86]], d: 0.95, v: 'a', w: 'e', s: 0.96, h: 0.62, g: [38, 0.7], r: 2.2,
        e: [0.06, 0.4],
      },
    ],
    ertrunkener: [
      0.3,
      a => [
        1.2,
        mische(
          [
            ruf(
              {
                p: [[0, 84], [0.5, 104], [1.1, 62]], d: 1.1, v: 'u', w: 'o', s: 0.82, h: 0.24, g: [13, 0.7], r: 2.6,
                e: [0.12, 0.4],
              },
              a
            )[1], 1,
          ],
          [blasen(38, 180, 620, 1.1), 0.7]
        ),
      ],
    ],
    skelett: [
      0.24,
      a => [
        a === 'tot' ? 0.75 : 0.4,
        klapper(
          [780, 930, 1120, 660],
          0.028,
          a === 'tot' ? [0, 0.05, 0.12, 0.17, 0.26, 0.33, 0.45] : a === 'au' ? [0, 0.04, 0.09] : [0, 0.09, 0.15, 0.27]
        ),
      ],
    ],
    witherskelett: [
      0.28,
      a => [
        a === 'tot' ? 0.95 : 0.55,
        klapper(
          [330, 410, 280, 370],
          0.055,
          a === 'tot' ? [0, 0.07, 0.16, 0.24, 0.36, 0.5] : a === 'au' ? [0, 0.06] : [0, 0.13, 0.21, 0.36],
          0.7,
          1400
        ),
      ],
    ],
    streuner: [
      0.24,
      a => [
        a === 'tot' ? 1 : 0.7,
        mische(
          [klapper([1250, 1480, 1010], 0.05, a === 'tot' ? [0, 0.06, 0.13, 0.21, 0.34] : [0, 0.1, 0.19], 0.3, 4600), 1],
          [fauch(0.65, 1900, 1100, 5), 0.5]
        ),
      ],
    ],
    moorskelett: [
      0.24,
      a => [
        a === 'tot' ? 0.9 : 0.5,
        mische(
          [klapper([560, 680, 480], 0.02, a === 'tot' ? [0, 0.07, 0.15, 0.26, 0.38] : [0, 0.1, 0.22], 0.9, 1100), 1],
          [schmatz(140, 0.4, 1.2), 0.55]
        ),
      ],
    ],
    lohe: [
      0.28,
      a => [
        a === 'tot' ? 1.3 : a === 'au' ? 0.4 : 1.2,
        i => {
          const m = metall([[233, 0.6, 0.5], [371, 0.45, 0.4], [587, 0.4, 0.3], [1013, 0.2, 0.2]]),
            n = filter(1),
            k = knister(1500, 6000, 6),
            D = a === 'au' ? 0.4 : 1.2;
          return t =>
            tanh(
              1.4 *
                (m(t) * (a === 'ruf' ? 0.35 : 1) +
                  n(rau(), 700 + 500 * sin(PI2 * 0.8 * t), 2) *
                    auf(t, D * 0.35) *
                    min(1, max(0, D - t) / (D * 0.4)) *
                    1.4 +
                  k(70) * 0.4 * min(1, max(0, D - t) / 0.2))
            );
        },
      ],
    ],
    ghast: [
      0.3,
      {
        p: [[0, 520], [0.25, 800], [0.6, 640], [1.3, 380]], d: 1.35, v: 'i', w: 'a', s: 1.2, h: 0.26, z: [6, 0.09],
        e: [0.1, 0.5], q: 9, au: { v: 'a', d: 0.6, p: [[0, 900], [0.2, 1180], [0.6, 700]], r: 4 },
      },
    ],
    waechter: [
      0.5,
      a => [
        a === 'tot' ? 2.4 : a === 'au' ? 0.5 : 1.7,
        mische(
          [
            ruf(
              {
                p: [[0, 44], [0.4, 70], [1.6, 34]], d: 1.7, v: 'a', w: 'u', s: 0.5, h: 0.4, g: [19, 0.8], r: 5,
                e: [0.1, 0.6],
              },
              a
            )[1], 1,
          ],
          [
            () => {
              const s = sinus();
              return t => {
                const q = t % 0.62;
                return s(34 + 44 * ab(q, 0.04)) * ab(q, 0.1);
              };
            },
            0.9,
          ]
        ),
      ],
    ],
    pferd: [
      0.28,
      {
        p: [[0, 760], [0.15, 980], [0.5, 720], [1.1, 330]], d: 1.15, v: 'i', w: 'oe', s: 1, h: 0.22, z: [13, 0.09],
        m: [13, 0.35], r: 2.4, e: [0.05, 0.35], au: { v: 'e', d: 0.4 },
      },
    ],
    lama: [
      0.24,
      { p: [[0, 210], [0.2, 262], [0.7, 196]], d: 0.72, v: 'm', w: 'e', s: 1.08, h: 0.1, z: [7, 0.05], e: [0.1, 0.25] },
    ],
    katze: [
      0.22,
      {
        p: [[0, 520], [0.2, 760], [0.62, 470]], d: 0.64, v: 'i', w: 'o', s: 1.42, h: 0.08, e: [0.07, 0.2],
        au: { v: 'a', d: 0.3, p: [[0, 900], [0.3, 640]], h: 0.4 },
      },
    ],
    papagei: [
      0.2,
      {
        p: [[0, 1300], [0.06, 1900], [0.16, 1100]], d: 0.17, v: 'a', w: 'i', s: 1.7, h: 0.24, g: [88, 0.55], r: 3.4,
        n: [[0, 1, 1], [0.22, 0.8, 1], [0.42, 1.2, 1.5]],
      },
    ],
    schildkroete: [
      0.13, { p: [[0, 640], [0.1, 820], [0.24, 600]], d: 0.25, v: 'u', w: 'i', s: 1.5, h: 0.35, m: [24, 0.6] },
    ],
    delfin: [
      0.18,
      a => [
        0.7,
        i => {
          const s = sinus(), n = filter(1);
          return t => {
            const q = t % 0.021;
            return (
              (t < 0.3 ? n(rau(), 5200, 3) * ab(q, 0.003) * 3 : 0) +
              s((a === 'au' ? 5200 : 3100) + 2600 * sin(PI2 * (1.7 + i * 0.3) * max(0, t - 0.3))) *
                bis(t, 0.28, 0.33) *
                (1 - bis(t, 0.6, 0.7)) *
                0.8
            );
          };
        },
      ],
    ],
    axolotl: [
      0.15,
      {
        p: [[0, 980], [0.05, 1320], [0.11, 1040]], d: 0.12, v: 'u', w: 'e', s: 1.55, h: 0.12,
        n: S3([0, 0.17, 0.3], [1, 1.18, 0.9]),
      },
    ],
    dorfbewohner: [
      0.26,
      {
        p: [[0, 150], [0.12, 196], [0.42, 138]], d: 0.45, v: 'm', w: 'oe', s: 1.02, h: 0.05, q: 10, e: [0.05, 0.14],
        au: { v: 'a', w: 'o', d: 0.28 }, n: [[0, 1, 1]],
      },
    ],
    eisengolem: [
      0.34,
      a => [
        a === 'tot' ? 1.6 : 0.8,
        mische(
          [
            () => {
              const m = metall([
                [142, 0.8, 0.3], [223, 0.6, 0.24], [367, 0.45, 0.2], [611, 0.3, 0.12], [983, 0.2, 0.07],
              ]);
              return m;
            },
            1,
          ],
          [
            () => {
              const s = saege(), f = filter(1);
              return t =>
                f(s(62 + 26 * sin(PI2 * 1.6 * t)), 420, 4) * auf(t, 0.1) * max(0, 1 - t / (a === 'tot' ? 1.6 : 0.8));
            },
            0.8,
          ]
        ),
      ],
    ],
    pluenderer: [
      0.27,
      {
        p: [[0, 176], [0.07, 228], [0.24, 132]], d: 0.26, v: 'a', w: 'oe', s: 0.95, h: 0.26, g: [52, 0.45], r: 3.2,
        q: 9,
      },
    ],
    diener: [
      0.28,
      {
        p: [[0, 128], [0.08, 206], [0.34, 112]], d: 0.36, v: 'o', w: 'e', s: 0.88, h: 0.2, g: [66, 0.6], r: 4, q: 9,
        n: [[0, 1, 0.55], [0.26, 1.15, 1]],
      },
    ],
    phantom: [
      0.27,
      {
        p: [[0, 900], [0.12, 1500], [0.8, 620]], d: 0.85, v: 'i', w: 'a', s: 1.15, h: 0.55, z: [17, 0.06], r: 3,
        e: [0.04, 0.45],
      },
    ],
    silberfisch: [
      0.15,
      a => [
        a === 'tot' ? 0.45 : 0.26,
        mische(
          [klapper([4200, 4700, 3800], 0.004, [0, 0.024, 0.05, 0.071, 0.1, 0.12, 0.15, 0.18], 0.7, 8200), 1],
          [fauch(0.25, 7200, 6100, 3, 0.9), 0.5]
        ),
      ],
    ],
    endermite: [
      0.16,
      a => [
        a === 'tot' ? 0.5 : 0.3,
        i => {
          const s = sinus(), w = sinus();
          return t => {
            const q = t % 0.045;
            return (
              s(2300 + 900 * w(21) - q * 21000) *
              auf(q, 0.003) *
              ab(q, 0.012) *
              max(0, 1 - t / (a === 'tot' ? 0.5 : 0.3))
            );
          };
        },
      ],
    ],
    shulker: [
      0.26,
      a => [
        0.7,
        mische(
          [klapper([190, 236], 0.06, a === 'tot' ? [0, 0.1, 0.22, 0.3] : [0, 0.3], 1.1, 900), 0.8],
          [
            ruf(
              {
                p: [[0, 240], [0.2, 330], [0.5, 205]], d: 0.5, v: 'oe', w: 'u', s: 1.1, h: 0.16, g: [31, 0.5],
                e: [0.06, 0.2],
              },
              a
            )[1], 0.8,
          ]
        ),
      ],
    ],
    piglin: [
      0.27,
      {
        p: [[0, 118], [0.06, 176], [0.2, 104]], d: 0.21, v: 'oe', w: 'o', s: 0.94, h: 0.38, g: [46, 0.75], r: 3.6,
        n: [[0, 1, 1], [0.25, 1.25, 1.3]],
      },
    ],
    zpiglin: [
      0.28,
      {
        p: [[0, 98], [0.3, 126], [0.9, 64]], d: 0.92, v: 'oe', w: 'a', s: 0.9, h: 0.44, g: [33, 0.85], r: 3.4,
        e: [0.06, 0.35],
      },
    ],
    hoglin: [
      0.36,
      {
        p: [[0, 66], [0.1, 112], [0.5, 58]], d: 0.52, v: 'a', w: 'o', s: 0.72, h: 0.5, g: [41, 0.8], r: 5,
        n: [[0, 1, 0.5], [0.32, 1.1, 1]],
      },
    ],
    schreiter: [
      0.24,
      {
        p: [[0, 430], [0.1, 590], [0.3, 410]], d: 0.32, v: 'u', w: 'a', s: 0.92, h: 0.08, z: [9, 0.12],
        n: [[0, 1, 1], [0.36, 1.2, 1.2]],
      },
    ],
    tiefwaechter: [
      0.27,
      a => [
        a === 'tot' ? 1.2 : 0.8,
        mische(
          [
            () => {
              const s = sinus(), w = sinus();
              return t => s(196 + (a === 'au' ? 120 : 46) * w(13) - t * 50) * auf(t, 0.05) * ab(t, 0.35);
            },
            1,
          ],
          [blasen(22, 400, 1200, 0.8), 0.5],
          [
            () => {
              const k = knister(2400, 8000, 5);
              return t => k(40 * ab(t, 0.3));
            },
            0.5,
          ]
        ),
      ],
    ],
    knarz: [
      0.45,
      a => [
        a === 'tot' ? 1.6 : 0.9,
        i => {
          const F = filter(1), G = filter(1);
          let p = 0;
          return t => {
            const f = (a === 'au' ? 46 : 17) + 26 * sin(PI2 * (0.9 + i * 0.2) * t) ** 2;
            p += f / 44100;
            let x = 0;
            if (p >= 1) {
              p -= 1;
              x = 14 + 9 * z01();
            }
            return (
              tanh(F(x, 430 + 260 * sin(PI2 * 0.7 * t), 9) * 2.2 + G(x, 1350, 7)) *
              auf(t, 0.05) *
              min(1, ((a === 'tot' ? 1.6 : 0.9) - t) / 0.25)
            );
          };
        },
      ],
    ],
    guerteltier: [
      0.14,
      {
        p: [[0, 360], [0.05, 460], [0.1, 330]], d: 0.1, v: 'u', w: 'oe', s: 1.35, h: 0.62,
        n: S3([0, 0.13, 0.24, 0.4], [1, 0.9, 1.1, 0.85]),
      },
    ],
    schnueffler: [
      0.28,
      a =>
        a === 'ruf'
          ? [
              1.1,
              mische(
                [fauch(0.24, 700, 1900, 2.4), 1],
                [spaeter(fauch(0.24, 760, 2100, 2.4), 0.32), 1],
                [spaeter(fauch(0.4, 1500, 600, 1.8), 0.66), 0.9]
              ),
            ]
          : ruf({ p: [[0, 74], [0.4, 96], [1, 60]], d: 1, v: 'm', w: 'oe', s: 0.7, h: 0.2, e: [0.1, 0.4] }, a),
    ],
    brise: [
      0.27,
      a => [
        a === 'tot' ? 1.2 : 0.8,
        i => {
          const n = filter(1), m = filter(1), w = sinus(), D = a === 'tot' ? 1.2 : 0.8;
          return t => {
            const f = 600 + 900 * (0.5 + 0.5 * w(3.2 + i)) + (a === 'au' ? 900 : 0);
            return (n(rau(), f, 6) * 1.6 + m(rau(), f * 2.7, 14) * 1.4) * auf(t, D * 0.3) * min(1, (D - t) / (D * 0.4));
          };
        },
      ],
    ],
    drache: [
      0.62,
      a => [
        a === 'tot' ? 3.4 : a === 'au' ? 0.7 : 2.2,
        mische(
          [
            stimme({
              p:
                a === 'tot'
                  ? [[0, 130], [0.6, 175], [3.2, 38]]
                  : a === 'au'
                    ? [[0, 150], [0.7, 86]]
                    : [[0, 58], [0.5, 112], [1.3, 92], [2.1, 46]], d: a === 'tot' ? 3.3 : a === 'au' ? 0.65 : 2.1,
              v: 'a', w: 'oe', s: 0.55, h: 0.42, g: [27, 0.7], r: 6, e: [0.09, a === 'au' ? 0.3 : 0.9],
            }), 1,
          ],
          [
            () => {
              const b = braun(), f = filter();
              return t => f(b(), 160) * auf(t, 0.1) * ab(t, 0.9);
            },
            1.6,
          ]
        ),
      ],
    ],
  };
  /* Geschosse beim Abschuss */
  const SCHUSS = {
    pfeil: [
      0.22,
      0.4,
      () => {
        const m = metall([[196, 1, 0.05], [293, 0.5, 0.04]]), n = filter(1);
        return t =>
          m(t) * (1 + 0.3 * sin(PI2 * 60 * t)) + n(rau(), 3400 - 3800 * t, 2.4) * auf(t, 0.03) * ab(t, 0.08) * 0.9;
      },
    ],
    trank: [0.16, 0.35, fauch(0.35, 900, 2300, 2.2)],
    feuerball: [
      0.3,
      0.9,
      () => {
        const n = filter(), k = knister(900, 4000, 5);
        return t =>
          tanh(2 * n(rau(), 260 + 2600 * ab(t, 0.16)) * auf(t, 0.02) * ab(t, 0.25)) + k(60 * ab(t, 0.3)) * 0.5;
      },
    ],
    schall: [
      0.3,
      1.4,
      () => {
        const s = sinus(), n = filter(1), w = sinus();
        return t =>
          tanh(2.4 * (s(48 + 900 * ab(t, 0.06)) * ab(t, 0.35) + n(rau(), 300 + 3000 * ab(t, 0.12), 2) * ab(t, 0.25))) *
          (1 + 0.3 * w(28));
      },
    ],
    spucke: [0.16, 0.2, schmatz(620, 0.18, 2)],
    schwebe: [
      0.2,
      0.7,
      () => {
        const a = sinus(), b = sinus();
        return t =>
          (a(620 + 260 * sin(PI2 * 4 * t)) + 0.5 * b(933 + 390 * sin(PI2 * 4 * t))) * auf(t, 0.05) * ab(t, 0.25);
      },
    ],
    strahl: [
      0.2,
      0.8,
      () => {
        const s = saegen(3, 0.02), f = filter(1);
        return t =>
          f(s(220 + 640 * bis(t, 0, 0.7)), 900 + 2200 * bis(t, 0, 0.7), 3) * auf(t, 0.2) * min(1, (0.8 - t) / 0.1);
      },
    ],
    wind: [0.27, 0.5, fauch(0.5, 500, 2400, 3)],
    drachenfeuer: [
      0.28,
      1.2,
      () => {
        const n = filter(), s = sinus(), k = knister(700, 3000, 7);
        return t =>
          tanh(
            2.4 *
              (n(rau(), 180 + 1900 * ab(t, 0.25)) * auf(t, 0.03) * ab(t, 0.4) +
                s(52 + 60 * ab(t, 0.1)) * ab(t, 0.4) * 0.7)
          ) +
          k(50 * ab(t, 0.5)) * 0.4;
      },
    ],
    atem: [0.16, 0.6, fauch(0.6, 420, 900, 1.4, 0.3)],
  };

  /* ---------- Material: Schritt und Graben (kurz), Brechen und Setzen (voll) ---------- */
  const korn = (p, f1, f2, q, d) => () => {
      const k = knister(f1, f2, q, 6);
      return t => k(p * ab(t, d));
    },
    bums = (f, k) => () => {
      const s = sinus();
      return t => s(f * (1 + 1.3 * ab(t, 0.012))) * ab(t, k);
    };
  const STOFF = {
    stein: g =>
      mische(
        [klapper([620, 760, 540], 0.012 * g, [0, 0.022 * g], 1.3, 1900), 0.9],
        [bums(150, 0.03 * g), 0.7],
        [korn(130 * g, 900, 4200, 4, 0.04 * g), 0.5]
      ),
    schiefer: g =>
      mische(
        [klapper([410, 480, 360], 0.018 * g, [0, 0.03 * g], 1.2, 1300), 1],
        [bums(118, 0.04 * g), 0.8],
        [korn(110 * g, 700, 3000, 5, 0.05 * g), 0.4]
      ),
    holz: g => mische([klapper([240, 310, 205], 0.026 * g, [0, 0.03 * g], 0.7, 900), 1], [bums(165, 0.035 * g), 0.8]),
    gras: g =>
      mische(
        [korn(460 * g, 1400, 5200, 2.4, 0.05 * g), 1],
        [
          () => {
            const n = filter(1);
            return t => n(rau(), 1900, 0.9) * auf(t, 0.008) * ab(t, 0.035 * g);
          },
          0.7,
        ],
        [bums(95, 0.03 * g), 0.4]
      ),
    blatt: g =>
      mische(
        [korn(700 * g, 2600, 8200, 2.2, 0.07 * g), 1],
        [
          () => {
            const n = filter(1);
            return t => n(rau(), 4200, 0.8) * auf(t, 0.02) * ab(t, 0.05 * g);
          },
          0.55,
        ]
      ),
    erde: g => mische([korn(340 * g, 500, 2400, 2.2, 0.05 * g), 1], [bums(88, 0.045 * g), 0.9]),
    sand: g => () => {
      const n = filter(1), m = filter(2);
      return t => (n(rau(), 2600 - 9000 * t, 0.9) + 0.4 * m(rau(), 6000)) * auf(t, 0.014) * ab(t, 0.05 * g);
    },
    kies: g => mische([korn(420 * g, 700, 3600, 5, 0.07 * g), 1.2], [bums(105, 0.03 * g), 0.4]),
    schnee: g => () => {
      const n = filter(1), k = knister(900, 2600, 4);
      return t => {
        const u = t / (0.13 * g);
        return (
          (n(rau(), 1100 + 1400 * u, 2) * (1 - 0.6 * (sin(PI2 * 70 * t) > 0 ? 1 : 0)) + k(260) * 0.5) *
          auf(t, 0.02) *
          max(0, 1 - u)
        );
      };
    },
    wolle: g => () => {
      const n = filter(), s = sinus();
      return t => tanh(2 * (n(rau(), 520) * ab(t, 0.04 * g) + s(92) * ab(t, 0.03 * g) * 0.6));
    },
    metall: g =>
      mische(
        [
          () => {
            const f = 1 + 0.06 * z01(),
              m = metall([
                [540 * f, 0.7, 0.09 * g], [823 * f, 0.5, 0.07 * g], [1370 * f, 0.4, 0.05 * g],
                [2310 * f, 0.25, 0.03 * g],
              ]);
            return m;
          },
          1,
        ],
        [bums(170, 0.02 * g), 0.5]
      ),
    glas: g =>
      g > 1
        ? mische(
            [
              () => {
                const S = Array.from({ length: 9 }, (_, i) => [
                  metall([[2100 + 3900 * z01(), 1, 0.05 + 0.06 * z01()]]), i * 0.022 * z01() * 2.4,
                ]);
                return t => {
                  let y = 0;
                  for (const [m, t0] of S) if (t >= t0) y += m(t - t0) * 0.4;
                  return y;
                };
              },
              1,
            ],
            [
              () => {
                const n = filter(2);
                return t => n(rau(), 4200) * ab(t, 0.03);
              },
              0.8,
            ]
          )
        : klapper([1900, 2350, 1650], 0.03, [0], 0.5, 5200),
    nass: g => schmatz(190, 0.14 * g, 1.4),
    sculk: g =>
      mische(
        [schmatz(110, 0.15 * g, 1.1), 1],
        [
          () => {
            const a = glas([[740, 0.02], [1110, 0.05]], 0.08)();
            return a;
          },
          0.4,
        ]
      ),
    nether: g => mische([korn(300 * g, 420, 1900, 4, 0.05 * g), 1], [klapper([300, 360], 0.016 * g, [0], 1, 800), 0.6]),
    seele: g =>
      mische(
        [
          () => {
            const n = filter(1);
            return t => n(rau(), 900 + 500 * sin(PI2 * 6 * t), 3) * auf(t, 0.03) * ab(t, 0.09 * g);
          },
          1,
        ],
        [bums(76, 0.05 * g), 0.6]
      ),
  };
  const NACH = {
    wolle: 'wolle',
    teppich: 'wolle',
    bett: 'wolle',
    netz: 'wolle',
    buntglas: 'glas',
    glas: 'glas',
    eis: 'glas',
    leuchtstein: 'glas',
    seelampe: 'glas',
    kristallin: 'glas',
    lampe: 'glas',
    redlampe0: 'glas',
    redlampe: 'glas',
    leuchtfeuer: 'glas',
    birne: 'metall',
    endstab: 'glas',
    laterne: 'metall',
    seelenlaterne: 'metall',
    metall: 'metall',
    platten: 'metall',
    gitter: 'metall',
    kette: 'metall',
    eisentuer: 'metall',
    amboss: 'metall',
    kessel: 'metall',
    glocke: 'metall',
    spawner: 'metall',
    juwel: 'metall',
    gras: 'gras',
    moos: 'gras',
    heu: 'gras',
    pflanze: 'blatt',
    laub: 'blatt',
    bluehlaub: 'blatt',
    azalee: 'blatt',
    setzling: 'blatt',
    strohdach: 'gras',
    nezel: 'nether',
    erde: 'erde',
    acker: 'erde',
    glatt: 'erde',
    sand: 'sand',
    bpulver: 'sand',
    kies: 'kies',
    seele: 'seele',
    schleimb: 'nass',
    honig: 'nass',
    schwammig: 'nass',
    koralle: 'nass',
    chorus: 'nass',
    sculk: 'sculk',
    sculksensor: 'sculk',
    kreischer: 'sculk',
    katalysator: 'sculk',
    magma: 'nether',
    frosch: 'nass',
    leitung: 'kies',
  };
  const stoffVon = n => {
    const { B, ID } = MCW, q = B[n];
    if (!q) return '';
    if (q.fl || q.nass) return '';
    if (n < 13)
      return [
        '', 'gras', 'erde', 'stein', 'schiefer', 'holz', 'blatt', 'holz', 'stein', 'stein', 'glas', 'holz', 'stein',
      ][n];
    const [k, a] = q.t[0].split('+');
    if (q.c && /schnee/i.test(q.n)) return 'schnee';
    return k === 'erz'
      ? q.t[1] === 'schiefer'
        ? 'schiefer'
        : q.t[1] === 'netherrack'
          ? 'nether'
          : 'stein'
      : NACH[k] ||
          (/nether|seelen/i.test(q.n) && q.w === 'p'
            ? 'nether'
            : /schiefer/i.test(q.n)
              ? 'schiefer'
              : q.w === 'a'
                ? 'holz'
                : q.w === 's'
                  ? 'erde'
                  : q.w === 'p'
                    ? 'stein'
                    : 'holz');
  };
  /* Gleicht aus, dass Wolle und Schleim viel lauter klingen als Gras und Laub */
  const PEGEL = {
    gras: 1.8, blatt: 1.8, kies: 1.7, erde: 1.4, schnee: 1.5, nether: 1.3, wolle: 0.6, nass: 0.5, sculk: 0.65,
    seele: 0.65,
  };
  const BLOCKART = { tritt: ['k', 0.075, 1.05], grab: ['k', 0.13, 0.8], brich: ['l', 0.3, 1], setz: ['l', 0.22, 1.12] };

  /* ---------- Alles andere. T(Name, Dauer, Lautstärke, {n Fassungen, h Hall, j Streuung, min Abstand}, Klang)
     ---------- */
  const TON = {},
    T = (n, d, v, o, f) => {
      TON[n] = { d, v, n: 1, h: 0.1, j: 0.05, min: 0.04, ...o, f };
    };
  const harfe =
    (l, k = 0.4) =>
    () => {
      const S = l.map(([f]) => [sinus(), sinus(), sinus()]);
      return t => {
        let y = 0;
        l.forEach(([f, t0, v = 1], i) => {
          const q = t - t0;
          if (q >= 0)
            y +=
              v *
              (S[i][0](f) + 0.3 * S[i][1](f * 2) * ab(q, 0.12) + 0.12 * S[i][2](f * 4.02) * ab(q, 0.04)) *
              auf(q, 0.003) *
              ab(q, k);
        });
        return y;
      };
    };
  T('klick', 0.08, 0.13, { h: 0.02, j: 0.02 }, () => {
    const m = metall([[1400, 0.6, 0.008], [640, 0.8, 0.012]]), n = filter(1);
    return t => m(t) + n(rau(), 2600, 1.3) * ab(t, 0.004) * 1.4;
  });
  T('ziel', 1.1, 0.17, { h: 0.3, min: 0.1 }, harfe([[587.3, 0], [740, 0.08], [880, 0.16], [1174.7, 0.26, 1.1]], 0.3));
  T(
    'fortschritt',
    1.9,
    0.2,
    { h: 0.35, min: 0.4 },
    harfe([[392, 0], [523.3, 0.11], [659.3, 0.22], [784, 0.33], [1046.5, 0.5, 1.2], [1318.5, 0.52, 0.7]], 0.5)
  );
  T(
    'stufe',
    1.5,
    0.2,
    { h: 0.3, min: 0.2 },
    harfe([[523.3, 0, 0.8], [659.3, 0.07, 0.8], [784, 0.14, 0.8], [1046.5, 0.21], [1568, 0.3, 0.6]], 0.42)
  );
  T('xp', 0.4, 0.07, { n: 3, h: 0.14, j: 0.16, min: 0.05 }, i => {
    const a = sinus(), b = sinus(), f = [1320, 1568, 1760][i];
    return t => (a(f * (1 + 0.12 * bis(t, 0, 0.05))) + 0.35 * b(f * 2.99) * ab(t, 0.03)) * auf(t, 0.002) * ab(t, 0.08);
  });
  T(
    'sieg',
    3.4,
    0.3,
    { h: 0.4, min: 1 },
    harfe(
      [
        [293.7, 0], [370, 0.02], [440, 0.04], [587.3, 0.5], [740, 0.52], [880, 0.54], [1174.7, 1.05, 1.1],
        [587.3, 1.07], [440, 1.09],
      ],
      1
    )
  );
  T('au', 0.28, 0.26, { n: 3, h: 0.05 }, i =>
    mische(
      [bums(120 + i * 12, 0.05), 1],
      [korn(260, 500, 2000, 2, 0.04), 0.7],
      [
        ruf({ p: [[0, 196], [0.05, 240], [0.2, 150]], d: 0.2, v: 'a', w: 'o', h: 0.3, r: 2.4, e: [0.006, 0.1] }, '')[1],
        0.45,
      ]
    )(i)
  );
  T('tot', 1.5, 0.3, { h: 0.3 }, () => {
    const s = sinus(), n = filter(), g = harfe([[220, 0.05], [207.7, 0.35], [174.6, 0.7]], 0.5)();
    return t => g(t) * 0.6 + tanh(2 * (s(46 + 90 * ab(t, 0.08)) * ab(t, 0.3) + n(rau(), 400) * ab(t, 0.1)));
  });
  T('verbrannt', 0.6, 0.24, { n: 2 }, () => {
    const n = filter(2), b = filter(1);
    return t => n(rau(), 3800) * ab(t, 0.12) * 0.7 + b(rau(), 900, 1) * ab(t, 0.05);
  });
  T('sturz', 0.4, 0.3, {}, mische([bums(74, 0.09), 1], [klapper([210, 170], 0.02, [0, 0.04], 1.2, 700), 0.8]));
  T(
    'gluck',
    0.6,
    0.26,
    { n: 2 },
    mische(
      [blasen(60, 260, 900, 0.6), 1],
      [
        () => {
          const s = sinus();
          return t => s(150 + 90 * sin(PI2 * 7 * t)) * auf(t, 0.02) * ab(t, 0.14);
        },
        0.6,
      ]
    )
  );
  T('plopp', 0.13, 0.1, { n: 3, h: 0.03, j: 0.18, min: 0.05 }, () => {
    const s = sinus();
    return t => s(420 + (1500 * t) / 0.1) * auf(t, 0.003) * ab(t, 0.028);
  });
  T(
    'truhe',
    0.75,
    0.24,
    { h: 0.12 },
    mische(
      [klapper([170, 215], 0.05, [0, 0.42], 0.9, 700), 1],
      [
        () => {
          const s = saege(), f = filter(1);
          return t => f(s(92 + 70 * bis(t, 0.05, 0.36)), 760, 6) * auf(t, 0.05) * (1 - bis(t, 0.3, 0.42));
        },
        0.7,
      ]
    )
  );
  T(
    'duenger',
    0.6,
    0.16,
    { n: 2 },
    mische([korn(300, 2200, 7000, 3, 0.12), 0.7], [glas([[1319, 0.02], [1760, 0.09], [2093, 0.16]], 0.12), 0.7])
  );
  T('essen', 0.62, 0.22, { n: 2, h: 0.02 }, i => {
    const k = knister(700, 3000, 2.4), b = filter();
    return t => {
      const q = t % 0.2;
      return tanh(k(520 * ab(q, 0.03)) * 1.1 + b(rau(), 420) * ab(q, 0.03) * 1.6) * (t < 0.6 ? 1 : 0);
    };
  });
  T('blaettern', 0.45, 0.15, {}, () => {
    const n = filter(1);
    return t => {
      const q = t < 0.2 ? t : t - 0.2;
      return n(rau(), 2400 + (3600 * q) / 0.2, 1.2) * auf(q, 0.03) * ab(q, 0.05);
    };
  });
  T(
    'bett',
    0.8,
    0.2,
    {},
    mische(
      [STOFF.wolle(2.4), 1],
      [spaeter(STOFF.wolle(3), 0.2), 0.8],
      [harfe([[329.6, 0.1, 0.4], [246.9, 0.4, 0.4]], 0.3), 0.4]
    )
  );
  T(
    'werken',
    0.42,
    0.2,
    { n: 2, h: 0.08 },
    mische([klapper([330, 420], 0.03, [0, 0.11, 0.19], 0.9, 1500), 1], [korn(120, 1200, 4200, 3, 0.1), 0.4])
  );
  T('amboss', 1.3, 0.2, { h: 0.25 }, () => {
    const L = [0, 0.24, 0.42].map(t0 => [
      metall([[1180, 0.6, 0.24], [1770, 0.5, 0.2], [2903, 0.35, 0.14], [4210, 0.2, 0.08], [420, 0.4, 0.05]]), t0,
    ]);
    return t => {
      let y = 0;
      for (const [m, t0] of L) if (t >= t0) y += m(t - t0);
      return y;
    };
  });
  T('ofen', 0.9, 0.22, {}, () => {
    const n = filter(), k = knister(900, 5000, 6);
    return t => n(rau(), 300 + 900 * auf(t, 0.2)) * auf(t, 0.12) * ab(t, 0.3) + k(110 * ab(t, 0.4)) * 0.6;
  });
  T('schleif', 1, 0.2, {}, () => {
    const n = filter(1), m = filter(1), w = sinus();
    return t => (n(rau(), 3300, 5) + m(rau(), 5200, 9)) * (0.6 + 0.4 * w(8)) * auf(t, 0.06) * min(1, (1 - t) / 0.2);
  });
  T(
    'zauber',
    1.9,
    0.24,
    { h: 0.45, min: 0.2 },
    mische(
      [harfe([[440, 0], [554.4, 0.09], [659.3, 0.18], [830.6, 0.27], [987.8, 0.36], [1318.5, 0.5]], 0.55), 1],
      [
        () => {
          const n = filter(1);
          return t => n(rau(), 800 + 5200 * bis(t, 0, 0.9), 4) * auf(t, 0.4) * ab(t, 0.4);
        },
        0.7,
      ]
    )
  );
  T('hieb', 0.24, 0.17, { n: 3, h: 0.03, j: 0.12 }, () => {
    const n = filter(1), s = sinus();
    return t =>
      n(rau(), 900 + 4200 * sin(Math.PI * min(1, t / 0.12)), 1.8) * auf(t, 0.03) * ab(t, 0.05) +
      s(95) * bis(t, 0.05, 0.06) * ab(max(0, t - 0.06), 0.035) * 0.8;
  });
  T('dornen', 0.35, 0.2, {}, klapper([2600, 3100, 2200], 0.03, [0, 0.03, 0.07], 0.8, 5000));
  T('sprung', 0.16, 0.045, { n: 2, h: 0 }, () => {
    const n = filter(1);
    return t => n(rau(), 700 + (2400 * t) / 0.12, 1.2) * auf(t, 0.03) * ab(t, 0.04);
  });
  T('feder', 0.5, 0.2, {}, () => {
    const s = sinus();
    return t =>
      s((190 + 420 * bis(t, 0, 0.12)) * (1 + 0.12 * sin(PI2 * 17 * t) * ab(t, 0.15))) * auf(t, 0.004) * ab(t, 0.13);
  });
  T('platsch', 1, 0.3, { n: 3, h: 0.12, min: 0.12 }, i => {
    const n = filter(1), b = blasen(90, 350, 1500, 0.9)(), h = filter(2);
    return t =>
      tanh(
        1.6 *
          (n(rau(), 500 + 2100 * ab(t, 0.07) + i * 90, 0.8) * auf(t, 0.006) * ab(t, 0.14) * 1.3 +
            h(rau(), 4200) * auf(t, 0.03) * ab(t, 0.17) * 0.5)
      ) +
      b(t) * auf(t, 0.05) * ab(t, 0.3) * 0.7;
  });
  T('schwimm', 0.6, 0.12, { n: 3, min: 0.2 }, () => {
    const n = filter(1), b = blasen(60, 300, 1000, 0.6)();
    return t => n(rau(), 700 + 500 * sin((Math.PI * t) / 0.6), 1.4) * sin(Math.PI * min(1, t / 0.55)) ** 2 + b(t) * 0.4;
  });
  T('blubb', 0.7, 0.28, { n: 2, min: 0.15 }, () => {
    const s = sinus(), n = filter();
    return t => {
      const q = t % 0.23;
      return tanh(2 * (s(70 + 240 * q) * auf(q, 0.02) * ab(q, 0.07) + n(rau(), 260) * ab(q, 0.05)));
    };
  });
  T('zisch', 0.9, 0.24, { n: 2, min: 0.15 }, () => {
    const n = filter(2), b = filter(1);
    return t => (n(rau(), 3600) * 0.8 + b(rau(), 6500, 2) * 0.5) * auf(t, 0.01) * ab(t, 0.22);
  });
  T('schoepf', 0.7, 0.24, {}, () => {
    const n = filter(1), s = sinus(), b = blasen(70, 300, 1200, 0.6)();
    return t =>
      n(rau(), 500 + 900 * bis(t, 0, 0.3), 2) * auf(t, 0.08) * ab(t, 0.17) +
      s(170 + 420 * bis(t, 0, 0.35)) * auf(t, 0.05) * ab(t, 0.13) * 0.6 +
      b(t) * 0.6;
  });
  T('giess', 0.8, 0.24, {}, () => {
    const n = filter(1), b = blasen(110, 260, 900, 0.8)();
    return t => n(rau(), 1300 - 700 * bis(t, 0, 0.5), 1.4) * auf(t, 0.05) * ab(t, 0.25) + b(t) * ab(t, 0.3);
  });
  T('glasbruch', 0.6, 0.22, { n: 2, h: 0.14 }, STOFF.glas(2));
  T('teleport', 0.8, 0.27, { n: 2, h: 0.3 }, () => {
    const s = saegen(3, 0.03), f = filter(1), n = filter(1);
    return t => {
      const u = bis(t, 0, 0.35);
      return (
        f(s(90 + 520 * u * u), 500 + 2600 * u, 3) * sin(Math.PI * min(1, t / 0.42)) +
        n(rau(), 3000 - 2600 * bis(t, 0.3, 0.7), 3) * bis(t, 0.25, 0.32) * ab(max(0, t - 0.32), 0.12)
      );
    };
  });
  T('wind', 0.8, 0.32, { h: 0.15 }, fauch(0.8, 420, 2600, 2));
  T(
    'auge',
    1.1,
    0.18,
    { h: 0.4 },
    mische([glas([[988, 0], [1319, 0.12], [1760, 0.26], [2637, 0.4, 0.5]], 0.28), 1], [fauch(1, 2400, 5200, 5), 0.4])
  );
  T('portalauf', 3, 0.42, { h: 0.5 }, () => {
    const s = sinus(), g = harfe([[146.8, 0.1], [220, 0.4], [293.7, 0.7], [440, 1], [587.3, 1.3]], 1)(), n = filter();
    return t =>
      tanh(1.5 * (s(40 + 50 * ab(t, 0.2)) * ab(t, 0.8) + n(rau(), 200 + 1600 * ab(t, 0.4)) * ab(t, 0.5))) * 0.8 +
      g(t) * 0.6;
  });
  T('portal', 2.6, 0.34, { h: 0.5, min: 1 }, () => {
    const a = saegen(4, 0.03), f = filter(), n = filter(1), w = sinus();
    return t => {
      const u = t / 2.6;
      return (
        f(a(70 + 240 * u * u), 260 + 1900 * u + 300 * w(5), 2.4) * sin(Math.PI * u) +
        n(rau(), 500 + 3000 * u, 4) * sin(Math.PI * u) * 0.7
      );
    };
  });
  T(
    'drache_ruf',
    3,
    0.4,
    { h: 0.5 },
    mische([STIMME.drache[1]('ruf')[1], 0.8], [harfe([[98, 0], [146.8, 0.5], [196, 1]], 1), 0.6])
  );
  T('waechter_auf', 3, 0.42, { h: 0.5 }, () => {
    const g = STIMME.waechter[1]('ruf')[1](1), b = braun(), f = filter();
    return t => tanh(1.5 * (g(t) + f(b(), 130) * auf(t, 0.3) * ab(t, 1.1) * 2));
  });
  T('zuender', 1.9, 0.2, { h: 0.02 }, () => {
    const n = filter(1), k = knister(3000, 9000, 4);
    return t => (n(rau(), 5200, 1) * 0.6 + k(180) * 0.7) * auf(t, 0.05) * min(1, (1.9 - t) / 0.2);
  });
  T('knall', 2.4, 0.6, { n: 2, h: 0.35, min: 0.08 }, () => {
    const n = filter(), s = sinus(), b = braun(), k = knister(600, 3200, 6);
    return t =>
      tanh(
        2.2 *
          (n(rau() * 1.2 + b(), 90 + 4800 * ab(t, 0.05) + 900 * ab(t, 0.35), 0.8) * auf(t, 0.003) * ab(t, 0.34) * 1.5 +
            s(30 + 70 * ab(t, 0.12)) * ab(t, 0.42))
      ) *
        0.9 +
      k(150 * ab(t, 0.6)) * 0.5 * bis(t, 0, 0.1);
  });
  T(
    'tuer',
    0.42,
    0.23,
    { n: 2 },
    mische(
      [
        () => {
          const s = saege(), f = filter(1);
          return t => f(s(120 + 80 * sin(PI2 * 3 * t)), 900, 7) * auf(t, 0.02) * ab(t, 0.09);
        },
        0.7,
      ],
      [klapper([190, 240], 0.03, [0.16], 0.9, 800), 1]
    )
  );
  T(
    'eisentuer',
    0.6,
    0.24,
    {},
    mische(
      [
        () => {
          const m = metall([[310, 0.6, 0.16], [497, 0.5, 0.12], [893, 0.3, 0.08]]);
          return t => (t < 0.18 ? 0 : m(t - 0.18));
        },
        1,
      ],
      [fauch(0.2, 1800, 900, 3), 0.5]
    )
  );
  T(
    'kolben',
    0.42,
    0.24,
    { n: 2, min: 0.05 },
    mische(
      [
        () => {
          const n = filter(1);
          return t => n(rau(), 500 + 1900 * bis(t, 0, 0.12), 1.8) * auf(t, 0.01) * ab(t, 0.07);
        },
        1,
      ],
      [klapper([150, 185], 0.035, [0.09], 1, 600), 1]
    )
  );
  T('spender', 0.3, 0.24, {}, mische([klapper([420, 300], 0.02, [0, 0.05], 1.2, 1500), 1], [bums(110, 0.05), 0.8]));
  T('kaefig', 0.9, 0.2, { n: 2 }, () => {
    const n = filter(), k = knister(800, 3000, 5);
    return t => n(rau(), 300 + 1500 * ab(t, 0.15)) * auf(t, 0.02) * ab(t, 0.25) + k(80 * ab(t, 0.4)) * 0.5;
  });
  T(
    'sculk',
    0.8,
    0.2,
    { n: 2, h: 0.3 },
    mische(
      [glas([[622, 0], [932, 0.05], [1245, 0.11], [1865, 0.17]], 0.13), 1],
      [klapper([900, 1100], 0.01, [0, 0.03, 0.07, 0.12], 0.4, 2600), 0.6]
    )
  );
  T('glocke', 3.2, 0.32, { h: 0.4, min: 0.1 }, () =>
    metall([[523, 0.7, 1.1], [787, 0.35, 0.8], [1046, 0.5, 0.7], [1391, 0.3, 0.5], [2093, 0.2, 0.3], [262, 0.3, 1.4]])
  );
  /* Umgebung: einzelne Laute, die ab und zu kommen */
  T('vogel1', 0.7, 0.09, { h: 0.3, j: 0.12 }, () => {
    const s = sinus();
    return t => {
      const q = t % 0.13;
      return t > 0.55 ? 0 : s(3100 + 900 * sin(PI2 * (9 + t * 6) * q)) * auf(q, 0.012) * ab(q, 0.035);
    };
  });
  T('vogel2', 0.9, 0.08, { h: 0.3, j: 0.15 }, () => {
    const s = sinus();
    return t => {
      const q = t < 0.35 ? t : t - 0.35;
      return s((t < 0.35 ? 2500 : 2050) + 260 * sin(PI2 * 11 * q)) * auf(q, 0.04) * max(0, 1 - q / 0.32);
    };
  });
  T('vogel3', 0.6, 0.07, { h: 0.3, j: 0.2 }, () => {
    const s = sinus();
    return t => {
      const q = t % 0.07;
      return t > 0.42 ? 0 : s(4700 - q * 14000) * auf(q, 0.006) * ab(q, 0.018);
    };
  });
  T('eule', 1.5, 0.12, { h: 0.45, j: 0.06 }, () => {
    const s = sinus(), n = filter(1);
    return t => {
      const q = t < 0.5 ? t : t < 0.75 ? t - 0.5 : t - 0.75, l = t < 0.5 ? 0.34 : t < 0.75 ? 0.16 : 0.6;
      return (
        (s(392 * (1 + 0.02 * sin(PI2 * 5 * q)) - 40 * q) + n(rau(), 420, 6) * 0.3) * auf(q, 0.05) * max(0, 1 - q / l)
      );
    };
  });
  T('tropf', 0.4, 0.13, { n: 3, h: 0.55, j: 0.2 }, i => {
    const s = sinus();
    return t => s((1150 + i * 240) * (1 + 1.4 * t)) * auf(t, 0.002) * ab(t, 0.03) + 0.4 * s(0);
  });
  T('hoehle1', 5, 0.26, { h: 0.6, min: 9 }, () => {
    const s = saegen(4, 0.02), f = filter(), n = filter(1);
    return t => {
      const e = sin((Math.PI * t) / 5) ** 2;
      return (f(s(58 - 7 * t), 190 + 260 * e, 3) + n(rau(), 240 + 170 * sin(PI2 * 0.3 * t), 12) * 2) * e;
    };
  });
  T('hoehle2', 4.4, 0.2, { h: 0.7, min: 9 }, () => {
    const a = sinus(), b = sinus(), c = sinus();
    return t =>
      (a(233) + b(246.9) * 0.8 + c(349.2) * 0.5) *
      (0.6 + 0.4 * sin(PI2 * 5.5 * t)) *
      auf(t, 1.3) *
      min(1, (4.4 - t) / 1.8);
  });
  T('hoehle3', 3, 0.24, { h: 0.7, min: 9 }, () => {
    const g = klapper([96, 74, 120], 0.3, [0, 0.9, 1.35], 0.8, 340)(0), n = filter(1);
    return t => g(t) + n(rau(), 700 - 160 * t, 14) * sin((Math.PI * t) / 3) * 0.9;
  });
  T('unter1', 4, 0.24, { h: 0.5, min: 7 }, () => {
    const s = stimme({
      p: [[0, 74], [1.6, 98], [3.8, 52]], d: 3.8, v: 'u', w: 'o', s: 0.7, h: 0.5, z: [3, 0.09], e: [1, 1.6],
    })(1);
    return s;
  });
  T('ende1', 5, 0.2, { h: 0.7, min: 9 }, () => {
    const a = sinus(), b = sinus(), w = sinus();
    return t =>
      (a(110 * (1 + 0.012 * w(0.7))) + 0.7 * b(164.8 + 3 * t)) *
      (0.7 + 0.3 * sin(PI2 * 1.3 * t)) *
      sin((Math.PI * t) / 5);
  });
  T('lavap', 0.5, 0.16, { n: 3, h: 0.1, j: 0.2 }, () => {
    const s = sinus(), n = filter();
    return t => s(110 + 520 * t) * auf(t, 0.02) * ab(t, 0.06) + n(rau(), 700) * ab(t, 0.04) * 0.7;
  });
  T('flamme', 0.7, 0.08, { n: 2, j: 0.2 }, korn(120, 1200, 6000, 5, 0.3));

  /* Endlose Umgebungen */
  const BETT = {
    /* Der Wind ist gleichmäßig laut und wechselt nur die Höhe: Rauschen, das an- und abschwillt, klingt nach Brandung.
       Für Wälder und Wiesen gibt es bewusst kein Dauergeräusch, das strengt an */
    wind: {
      v: 0.075,
      f: () => {
        const f = filter(1), g = filter(1), w = sinus(), x = sinus(), y = sinus();
        return t => {
          const a = 390 + 130 * w(0.27) + 60 * x(0.41), b = 830 + 260 * y(0.135);
          return f(rau(), a, 8) * Math.sqrt(390 / a) + g(rau(), b, 14) * Math.sqrt(830 / b) * 0.6;
        };
      },
    },
    meer: {
      v: 0.11,
      f: () => {
        const f = filter(), g = filter(1), w = sinus();
        return t => {
          const e = 0.5 + 0.5 * w(0.135);
          return f(rau(), 260 + 900 * e * e) * (0.35 + 0.65 * e) + g(rau(), 2600, 0.8) * e ** 4 * 0.4;
        };
      },
    },
    nacht: {
      v: 0.045,
      f: i => {
        const s = sinus(), q = sinus(), n = filter(1);
        return t => {
          const a = (t * 1.62 + i * 0.4) % 1, b = (t * 2.43 + 0.3) % 1;
          return (
            s(4350 + i * 90) * (a < 0.4 && (a * 28) % 1 < 0.5 ? 0.6 : 0) +
            q(5120) * (b < 0.3 && (b * 24) % 1 < 0.5 ? 0.35 : 0) +
            n(rau(), 380, 1) * 0.5
          );
        };
      },
    },
    hoehle: {
      v: 0.075,
      f: () => {
        const b = braun(), f = filter(), n = filter(1), w = sinus();
        return t => f(b(), 130) * 1.5 + n(rau(), 230 + 60 * w(0.27), 9) * 0.8;
      },
    },
    glut: {
      v: 0.12,
      f: () => {
        const b = braun(), f = filter(), w = sinus();
        return t => f(b(), 150 + 70 * w(0.27)) * 1.8;
      },
    },
    ende: {
      v: 0.08,
      f: i => {
        const a = sinus(), b = sinus(), n = filter(1), w = sinus();
        return t =>
          (a(55 + i * 0.27) + 0.6 * b(82.4)) * (0.7 + 0.3 * w(0.135)) + n(rau(), 600 + 300 * w(0.27), 10) * 0.6;
      },
    },
    tauch: {
      v: 0.13,
      f: () => {
        const b = braun(), f = filter(), w = sinus();
        return t => f(b(), 190 + 60 * w(0.4)) * 1.6;
      },
    },
    bach: {
      v: 0.1,
      f: () => {
        const f = filter(1), b = blasen(70, 400, 1700, 99)();
        return t => f(rau(), 1100, 0.7) * 0.5 + b(t) * 0.8;
      },
    },
    lava: {
      v: 0.1,
      f: () => {
        const b = braun(), f = filter(), k = knister(260, 900, 6);
        return t => f(b(), 210) * 1.4 + k(9) * 0.5;
      },
    },
  };

  /* ---------- Musik: ruhige Klavierstücke mit langen Pausen, wie man es von dem Spiel kennt. Alles eigene Folgen, bei
     jedem Mal etwas anders. ---------- */
  const INSTR = {
    klavier: [
      3,
      f => () => {
        const S = Array.from({ length: 6 }, () => sinus()),
          n = filter();
        return t => {
          let y = 0;
          for (let k = 0; k < 6; k++)
            y +=
              S[k](f * (k + 1) * (1 + 0.0004 * k * k)) *
              [1, 0.42, 0.2, 0.12, 0.06, 0.04][k] *
              ab(t, [1.1, 0.7, 0.45, 0.3, 0.2, 0.14][k] * (300 / (f + 120)) ** 0.4);
          return (y + n(rau(), f * 3) * ab(t, 0.008) * 0.5) * auf(t, 0.004);
        };
      },
    ],
    flaeche: [
      4,
      f => () => {
        const s = saegen(3, 0.01), g = filter();
        return t => g(s(f), f * 1.6 + 200 * sin((Math.PI * t) / 4), 0.8) * sin(Math.PI * min(1, t / 4));
      },
    ],
    spieluhr: [
      1.8,
      f => () => {
        const a = sinus(), b = sinus();
        return t => (a(f) + 0.3 * b(f * 3.01) * ab(t, 0.08)) * auf(t, 0.002) * ab(t, 0.35);
      },
    ],
    bass: [
      1,
      f => () => {
        const s = sinus(), g = saege(), l = filter();
        return t => (s(f) + 0.4 * l(g(f), f * 4)) * auf(t, 0.005) * ab(t, 0.22);
      },
    ],
    pling: [
      1,
      f => () => {
        const a = sinus(), b = sinus();
        return t => (a(f) + 0.4 * b(f * 4) * ab(t, 0.03)) * auf(t, 0.002) * ab(t, 0.16);
      },
    ],
    floete: [
      0.9,
      f => () => {
        const a = sinus(), n = filter(1);
        return t =>
          (a(f * (1 + 0.006 * sin(PI2 * 5 * t))) + n(rau(), f * 2, 5) * 0.25) * auf(t, 0.05) * min(1, (0.9 - t) / 0.3);
      },
    ],
    gitarre: [
      1.2,
      f => () => {
        const s = saege(), g = filter();
        return t => g(s(f), f * 2 + 3000 * ab(t, 0.05), 1.2) * auf(t, 0.002) * ab(t, 0.25);
      },
    ],
    xylo: [0.6, f => () => metall([[f, 1, 0.12], [f * 3.93, 0.35, 0.04], [f * 9.2, 0.1, 0.02]])],
    glocke: [2, f => () => metall([[f, 1, 0.6], [f * 2.01, 0.4, 0.4], [f * 2.98, 0.25, 0.25], [f * 5.2, 0.1, 0.1]])],
    kick: [
      0.4,
      () => () => {
        const s = sinus();
        return t => s(48 + 110 * ab(t, 0.03)) * ab(t, 0.09);
      },
    ],
    snare: [
      0.3,
      () => () => {
        const n = filter(1), s = sinus();
        return t => n(rau(), 2200, 0.7) * ab(t, 0.06) + s(190) * ab(t, 0.03) * 0.6;
      },
    ],
    hut: [
      0.12,
      () => () => {
        const n = filter(2);
        return t => n(rau(), 7000) * ab(t, 0.02);
      },
    ],
  };
  /* Klang unter dem Notenblock, je nach Block darunter (siehe TOENE in mcwelt.js) */
  const NOTE = [
      'pling', 'bass', 'kick', 'snare', 'gitarre', 'glocke', 'floete', 'spieluhr', 'xylo', 'pling', 'xylo', 'hut',
    ],
    NOKT = [0, -24, 0, 0, -12, 12, 0, 12, 12, -12, 12, 0];
  const STUECK = [
    { g: 57, l: [0, 2, 4, 7, 9], b: 66 }, { g: 53, l: [0, 2, 4, 6, 7, 9, 11], b: 58 },
    { g: 55, l: [0, 2, 3, 5, 7, 10], b: 62 }, { g: 60, l: [0, 2, 4, 5, 7, 9], b: 70 },
  ],
    DUNKEL = { g: 41, l: [0, 1, 3, 5, 7, 8], b: 46 },
    ENDEM = { g: 45, l: [0, 2, 3, 7, 8], b: 50 },
    KAMPF = { g: 38, l: [0, 2, 3, 5, 7, 8, 11], b: 138 };
  const PLATTEN = [
    { g: 50, l: [0, 2, 4, 7, 9], b: 112 }, { g: 48, l: [0, 3, 5, 6, 7, 10], b: 96 },
    { g: 52, l: [0, 2, 3, 5, 7, 9, 10], b: 126 },
  ];
  /* Ein Schritt (Achtel). a: was gerade gespielt wird, mit eigenem Gedächtnis. note(Instrument, Ton, Lautstärke, Seite)
     */
  function schritt(a, note) {
    const P = a.p,
      n = a.n++,
      R = Math.random,
      ton = s => P.g + P.l[((s % P.l.length) + P.l.length) % P.l.length] + 12 * floor(s / P.l.length);
    if (a.art === 'kampf') {
      const s = n % 16, t = floor(n / 16) % 4, w = [0, 5, 3, 4][t];
      if ([0, 3, 6, 8, 11, 14].includes(s)) note('bass', ton(w) - 12, 0.5, 0);
      if (s % 4 === 0) note('kick', 60, 0.6, 0);
      if (s === 4 || s === 12) note('snare', 60, 0.32, 0);
      if (s % 2) note('hut', 60, 0.1, 0.3);
      if (s % 2 === 0) note('gitarre', ton(w + [0, 2, 4, 7, 4, 2, 5, 4][s / 2]) + 12, 0.2, s % 4 ? 0.4 : -0.4);
      if (t === 3 && s > 9) note('snare', 60, 0.14 + s * 0.012, 0);
      return;
    }
    if (a.art === 'platte') {
      const s = n % 16, t = floor(n / 16) % 4, w = [0, 3, 1, 4][t];
      if (s % 4 === 0) note('kick', 60, 0.42, 0);
      if (s % 8 === 4) note('snare', 60, 0.22, 0);
      if (s % 2) note('hut', 60, 0.07, 0);
      if ([0, 3, 8, 11].includes(s)) note('bass', ton(w) - 12, 0.4, 0);
      if (n % 32 === 0) a.m = Array.from({ length: 8 }, () => (R() < 0.72 ? floor(R() * 7) : -1));
      const q = a.m[floor(s / 2)];
      if (s % 2 === 0 && q >= 0) note(n % 128 < 64 ? 'xylo' : 'pling', ton(w + q) + 24, 0.24, 0.15);
      return;
    }
    /* Ruhig: alle zwei Takte ein weicher Akkord, darüber wenige Töne, die sich in kleinen Schritten bewegen */
    if (n % 16 === 0) {
      a.w = [0, 3, 1, 4, 2][floor(R() * 5)];
      note('flaeche', ton(a.w), 0.16, -0.3);
      note('flaeche', ton(a.w + 2), 0.12, 0.3);
      note('klavier', ton(a.w) - 12, 0.3, 0);
    }
    if (n % 16 === 8 && R() < 0.6) note('klavier', ton(a.w + 2) - 12, 0.2, -0.1);
    if (R() < (n % 2 ? 0.16 : 0.42)) {
      a.s = max(1, min(11, (a.s || 5) + [-2, -1, -1, 1, 1, 2, 3, -3][floor(R() * 8)]));
      note(a.art === 'ende' ? 'spieluhr' : 'klavier', ton(a.s) + 12, 0.2 + R() * 0.14, R() * 0.5 - 0.25);
      if (R() < 0.22) note('klavier', ton(a.s + 2) + 12, 0.16, 0.2);
    }
  }

  /* ---------- Abspielen ---------- */
  let P = null,
    laeuft = new Map(),
    letzte = {},
    M = null,
    pause = 20,
    platte = null,
    ohr = null,
    taub = false,
    ruht = 0;
  const vogel = { t: 4, h: 14, k: 1 };
  /* Eigene Regler, dahinter ein Filter für den Kopf unter Wasser */
  function an() {
    const q = pult();
    if (!q) return null;
    if (!P || P.c !== q.c) {
      const c = q.c, dumpf = sieb('lowpass', 18000, q.summe);
      P = { c, dumpf, fx: regler(0.95, dumpf), natur: regler(1, dumpf), musik: regler(0, dumpf), hall: q.hall };
      // der Nachhall der Musik hängt hinter ihrem Regler, sonst klingt sie bei 0 % noch nach
      P.musik.connect(regler(0.33, q.hall));
    }
    return P;
  }
  const NR = ['ruf', 'au', 'tot'],
    lautKey = (k, a, i) => {
      const s = STIMME[k], b = SCHUSS[k];
      if (b) return ['mc' + k, einzeln(b[1], b[2])];
      const [d, f] = typeof s[1] === 'function' ? s[1](a) : ruf(s[1], a);
      return ['mc' + k + a + i, einzeln(d, f, i)];
    };
  const tonKey = (n, i) => ['mct' + n + i, einzeln(TON[n].d, TON[n].f, i)],
    blockKey = (s, k, i) => ['mcb' + s + k + i, einzeln(k === 'l' ? 0.42 : 0.2, STOFF[s](k === 'l' ? 2 : 1), i)],
    instrKey = (n, m) => ['mci' + n + m, einzeln(INSTR[n][0], INSTR[n][1](440 * 2 ** ((m - 69) / 12)))],
    bettKey = n => ['mcu' + n, stereo(7.4, BETT[n].f)];
  /* Wie laut und von welcher Seite: ohr ist die Spielfigur */
  const ort = (x, y, weit = 17) => {
    if (!ohr || x === undefined) return [1, 0];
    const d = Math.hypot(x - ohr.x, y - ohr.y + 1);
    return d > weit ? null : [(1 - d / weit) ** 1.4, max(-0.85, min(0.85, (x - ohr.x) / 11))];
  };
  function los(key, v, x, h = 0, r = 1, t = 0) {
    const p = an();
    if (!p) return null;
    return quelle(puffer(key), p.fx, v, x, h, r, p.c.currentTime + t);
  }
  const wahl = n => floor(Math.random() * n);
  /* Lautstärke je Bereich, 0 bis 100 (S.vol). Im Quadrat, weil das Ohr so hört: 50 klingt ungefähr halb so laut. Was in
     KREIS nicht steht, gehört zu den Blöcken. */
  const regel = k => {
      const v = (S.vol || {})[k];
      return typeof v === 'number' && v >= 0 && v <= 100 ? v : 100;
    },
    anteil = k => ((regel(k) * regel('alles')) / 1e4) ** 2,
    KREIS = {};
  for (const [k, l] of [
    ['natur', 'vogel1 vogel2 vogel3 eule tropf hoehle1 hoehle2 hoehle3 unter1 ende1 lavap flamme'],
    [
      'spieler',
      'au tot verbrannt sturz gluck essen plopp hieb dornen sprung feder platsch schwimm blubb xp stufe auge wind teleport schoepf giess',
    ], ['monster', 'drache_ruf waechter_auf'], ['menue', 'ziel fortschritt sieg blaettern'],
  ])
    for (const n of l.split(' ')) KREIS[n] = k;
  // klick ohne Ort: ein Knopf im Menü, mit Ort: ein Hebel
  const kreisTon = (n, x) => (n === 'klick' && x === undefined ? 'menue' : KREIS[n] || 'block'),
    kreisTier = k => (SCHUSS[k] || (MCW.MOB[k] || {}).feind ? 'monster' : 'tier');
  /* Beim Verstellen ein Beispiel aus dem Bereich */
  function hoerprobe(k) {
    if (!S.snd) return;
    const n = { tier: 'schaf', monster: 'zombie' }[k];
    if (n) los(lautKey(n, 'ruf', 0), STIMME[n][0] * anteil(k), 0);
    else if (k === 'musik') los(instrKey('klavier', 66), 0.2 * anteil(k), 0);
    else ton({ natur: 'vogel1', block: 'truhe', spieler: 'essen' }[k] || 'ziel');
  }
  function ton(n, x, y, z) {
    if (!S.snd) return;
    if (n === 'note') {
      const i = floor(z / 100), o = ort(x, y, 30);
      if (o)
        los(instrKey(NOTE[i], 66 + NOKT[i]), 0.32 * o[0] * anteil('block'), o[1], 0.15, 2 ** (((z % 100) - 12) / 12));
      return;
    }
    if (n === 'platte') {
      platte = platte ? null : { x, y, a: { art: 'platte', p: PLATTEN[wahl(3)], n: 0 }, t: 0, ende: 640 };
      return;
    }
    const D = TON[n];
    if (!D) return;
    const o = ort(x, y, n === 'knall' || n === 'drache_ruf' ? 40 : 20);
    if (!o) return;
    const j = performance.now() / 1000;
    if (j - (letzte[n] ?? -99) < D.min) return;
    letzte[n] = j;
    los(
      tonKey(n, wahl(D.n)),
      D.v * o[0] * anteil(kreisTon(n, x)) * (n === 'platsch' && z ? z : 1),
      o[1],
      D.h,
      (1 + (Math.random() - 0.5) * D.j * 2) * (n === 'klick' && z ? z : 1)
    );
  }
  /* Stimme eines Tiers. Liegt der Ruf noch nicht bereit, entsteht er im Leerlauf für das nächste Mal. */
  function tier(k, a, x, y) {
    if (!S.snd || (!STIMME[k] && !SCHUSS[k])) return;
    const gross = k === 'drache' || k === 'waechter', o = ort(x, y, gross ? 60 : 17);
    if (!o) return;
    const s = SCHUSS[k], key = lautKey(k, a, s ? 0 : a === 'ruf' ? wahl(2) : 0);
    if (a === 'ruf' && !s && !hole(key[0])) {
      vorrat([key]);
      return;
    }
    los(
      key,
      (s || STIMME[k])[0] * o[0] * anteil(kreisTier(k)),
      o[1],
      gross ? 0.4 : 0.14,
      1 + (Math.random() - 0.5) * 0.14
    );
  }
  function block(n, art, x, y) {
    if (!S.snd) return;
    const s = stoffVon(n), [k, v, r] = BLOCKART[art];
    if (!s) {
      ton('schwimm', x, y);
      return;
    }
    const o = ort(x + 0.5, y + 0.5);
    if (o)
      los(
        blockKey(s, k, wahl(3)),
        v * (PEGEL[s] || 1) * o[0] * anteil(art === 'tritt' ? 'spieler' : 'block'),
        o[1],
        0.05,
        r * (1 + (Math.random() - 0.5) * 0.16)
      );
  }
  function umgebung(soll) {
    const p = P;
    for (const [n, q] of laeuft)
      if (!soll[n]) {
        zu(q.g.gain, 0, 0.7);
        q.s.stop(p.c.currentTime + 3.5);
        laeuft.delete(n);
      }
    for (const n in soll) {
      let q = laeuft.get(n);
      if (!q) {
        if (!hole('mcu' + n)) {
          vorrat([bettKey(n)]);
          continue;
        }
        q = quelle(puffer(bettKey(n)), p.natur, 0, 0, 0, 1, p.c.currentTime);
        q.s.loop = true;
        laeuft.set(n, q);
      }
      zu(q.g.gain, soll[n] * BETT[n].v * 2.2 * anteil('natur'), 1);
    }
  }
  /* Musik einen Tick vorausplanen. Fehlende Töne bleiben still und entstehen im Leerlauf. */
  function spiele(a, stand, v, x = 0) {
    const c = P.c, d = 30 / a.p.b;
    if (stand.t < c.currentTime) stand.t = c.currentTime + 0.08;
    while (stand.t < c.currentTime + 0.4) {
      schritt(a, (i, m, l, s) => {
        const k = instrKey(i, Math.round(m / 2) * 2);
        if (!hole(k[0])) {
          vorrat([k]);
          return;
        }
        quelle(
          puffer(k),
          P.musik,
          l * v,
          max(-1, min(1, s + x)),
          0,
          2 ** ((m - Math.round(m / 2) * 2) / 12),
          stand.t
        );
      });
      stand.t += d;
    }
  }
  /* Was in welcher Landschaft klingt: w Wind, v Vögel am Tag, e Eulen und z Grillen in der Nacht. Wer hier fehlt
     (Strand, Meer, Pilzland, Blasser Garten), hat davon nichts. */
  const NATUR = {
      0: 'vez',
      1: 'vz',
      2: 'vez',
      3: 'vez',
      4: 'vz',
      5: 'vz',
      6: 'vz',
      7: 'vz',
      8: 'w',
      9: 'w',
      10: 'vez',
      11: 'w',
      12: 'w',
      15: 'w',
      16: 'vez',
      17: 'vz',
      30: 'vz',
      31: 'vez',
      32: 'we',
      33: 'w',
      34: 'vz',
      35: 'w',
      36: 'wv',
      37: 'vz',
      39: 'vez',
    },
    MEERE = [15, 18, 19, 38];
  /* Brandung gibt es nur an offenem Meerwasser: je näher und je breiter, desto lauter. Teiche und zugefrorenes Meer
     bleiben still. */
  function brandung(x, y) {
    let n = 0, nah = 0;
    if (Math.abs(y - MCW.SEE) < 20)
      for (let i = -20; i <= 20; i++)
        if ((MCW.B[MCW.at(x + i, MCW.SEE)] || 0).fq === MCW.ID.wasser && MEERE.includes(MCW.biom(x + i))) {
          n++;
          nah = max(nah, 1 - Math.hypot(i, y - MCW.SEE) / 21);
        }
    return nah * max(0, min(1, (n - 6) / 12));
  }
  /* Welche Umgebungen gerade laufen und wie laut. Unter der Erde verklingt die Oberfläche */
  function betten(l, taub) {
    const n = NATUR[l.b] || '',
      frei = max(0, 1 - l.tief / 10),
      s = taub
        ? { tauch: 1 }
        : l.ende
          ? { ende: 1 }
          : l.glut
            ? { glut: 1 }
            : {
                wind: n.includes('w') ? frei : 0, meer: 0.9 * frei * (l.meer || 0),
                nacht: l.nacht && n.includes('z') ? frei : 0, hoehle: max(0, min(1, (l.tief - 8) / 5)),
              };
    s.bach = l.bach;
    s.lava = l.lava;
    for (const k in s) if (!(s[k] > 0.02)) delete s[k];
    return s;
  }
  /* Läuft mit jedem Bild. l: wo man ist (siehe umschau in mc.js). Bleibt es aus (Pause, Menü), wird es still. */
  function takt(dt, l) {
    clearTimeout(ruht);
    ruht = setTimeout(stille, 300);
    if (!S.snd || !l || !ohr) {
      stille();
      return;
    }
    const p = an();
    if (!p || p.c.state !== 'running') return;
    umgebung(betten(l, taub));
    const natur = NATUR[l.b] || '', oben = !l.ende && !l.glut && l.tief < 5;
    /* Einzelne Laute: Vögel am Tag, Eulen in der Nacht, Unheimliches in der Tiefe */
    const wo = (n, v = 8) => ton(n, ohr.x + (Math.random() - 0.5) * 2 * v, ohr.y - 1 - Math.random() * 4);
    if ((vogel.t -= dt) < 0) {
      vogel.t = 3 + Math.random() * 9;
      if (oben && !taub) {
        if (l.nacht) {
          if (natur.includes('e') && Math.random() < 0.35) wo('eule', 11);
        } else if (natur.includes('v')) wo('vogel' + (1 + wahl(3)), 11);
      }
    }
    if ((vogel.h -= dt) < 0) {
      vogel.h = 22 + Math.random() * 50;
      if (!taub)
        if (l.ende) wo('ende1', 5);
        else if (l.glut) wo('unter1', 8);
        else if (l.tief > 18) wo('hoehle' + (1 + wahl(3)), 7);
    }
    if ((vogel.k -= dt) < 0) {
      vogel.k = 0.8 + Math.random() * 4;
      if (l.lava) wo('lavap', 6);
      else if (l.tief > 12 && !l.glut && !l.ende) wo('tropf', 9);
    }
    const musik = S.mus !== false;
    zu(p.musik.gain, (musik || platte ? 0.55 : 0) * anteil('musik'), 0.5);
    if (platte) {
      const o = ort(platte.x, platte.y, 26);
      if (o) spiele(platte.a, platte, o[0] * 0.9, o[1]);
      if (platte.a.n > platte.ende || !o) platte = null;
      M = null;
      return;
    }
    if (!musik) {
      M = null;
      return;
    }
    const art = l.kampf ? 'kampf' : '';
    if (M && (M.a.art === 'kampf') !== !!art) ((M = null), (pause = art ? 0 : 12));
    if (!M) {
      if ((pause -= dt) > 0) return;
      M = {
        t: 0,
        a: {
          n: 0, art: art || (l.ende ? 'ende' : ''),
          p: art ? KAMPF : l.ende ? ENDEM : l.glut || l.tief > 30 ? DUNKEL : STUECK[wahl(STUECK.length)],
        },
      };
    }
    spiele(M.a, M, l.kampf ? 0.5 : 0.62);
    if (!art && M.a.n > 220 + 80 * Math.random() && M.a.n % 16 === 0) {
      M = null;
      pause = 70 + Math.random() * 110;
    }
  }
  function stille() {
    if (P) {
      umgebung({});
      zu(P.musik.gain, 0, 0.2);
    }
  }
  /* Kopf unter Wasser: Alles klingt dumpf */
  function unter(j) {
    if (j === taub) return;
    taub = j;
    if (an()) zu(P.dumpf.frequency, j ? 620 : 18000, 0.12);
  }
  /* Im Leerlauf vorrechnen, was gleich gebraucht wird, dazu die Tiere aus der Nähe */
  function vorab() {
    if (!S.snd) return;
    const l = [];
    for (const n of [
      'klick', 'ziel', 'plopp', 'xp', 'sprung', 'hieb', 'au', 'platsch', 'schwimm', 'essen', 'werken', 'tuer',
      'fortschritt', 'zisch', 'knall',
    ])
      for (let i = 0; i < TON[n].n; i++) l.push(tonKey(n, i));
    for (const s of ['gras', 'erde', 'stein', 'holz', 'blatt', 'sand', 'schiefer'])
      for (const k of ['k', 'l']) for (let i = 0; i < 3; i++) l.push(blockKey(s, k, i));
    for (const n of ['wind', 'hoehle', 'nacht']) l.push(bettKey(n));
    vorrat(l);
  }
  const bekannt = new Set(),
    kennt = k => {
      if (bekannt.has(k) || !STIMME[k] || !S.snd) return;
      bekannt.add(k);
      vorrat([lautKey(k, 'ruf', 0), lautKey(k, 'ruf', 1), lautKey(k, 'au', 0), lautKey(k, 'tot', 0)]);
    };
  return {
    ton,
    tier,
    block,
    takt,
    unter,
    vorab,
    kennt,
    brandung,
    regel,
    hoerprobe,
    /* Neue Runde: ab jetzt hört diese Spielfigur zu */
    hoert(p) {
      ohr = p;
      platte = M = null;
      pause = 8 + Math.random() * 12;
      unter(false);
    },
    probe: {
      TON, STIMME, SCHUSS, STOFF, BETT, INSTR, NR, ruf, schritt, STUECK, stoffVon, NATUR, betten, anteil, kreisTon,
      kreisTier,
    },
  };
})();
