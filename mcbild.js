'use strict';
/* Minecraft: alle Bilder. Blöcke, Gegenstände und Werkzeug malt der Browser selbst, 16 × 16 Pixel groß und erst, wenn
   sie gebraucht werden.
   Dazu die Spielfigur und alle Tiere und Monster. Der Spielserver braucht diese Datei nicht. */
const MCB = (() => {
  const { B, ID, ANZ, MOB } = MCW;
  function rng(s) {
    return () => (
      (s = Math.imul(s ^ (s >>> 15), 1 | s)),
      (s ^= s + Math.imul(s ^ (s >>> 7), 61 | s)),
      ((s ^ (s >>> 14)) >>> 0) / 4294967296
    );
  }
  function paint(seed, f) {
    const c = document.createElement('canvas');
    c.width = c.height = 16;
    const x = c.getContext('2d'), r = rng(seed);
    f(
      (X, Y, k, a = 1, b = 1) => {
        x.fillStyle = k;
        x.fillRect(X, Y, a, b);
      },
      r,
      x
    );
    return c;
  }
  const speck = (p, r, cs, n, mw = 3) => {
    for (let i = 0; i < n; i++)
      p((r() * 16) | 0, (r() * 16) | 0, cs[(r() * cs.length) | 0], 1 + ((r() * mw) | 0), 1 + ((r() * 2) | 0));
  };
  /* u über 0 heller, unter 0 dunkler */
  const ton = (c, u) => {
    const z = u > 0 ? 255 : 0, a = Math.abs(u);
    return (
      '#' +
      [1, 3, 5]
        .map(i => {
          const v = parseInt(c.slice(i, i + 2), 16);
          return Math.round(v + (z - v) * a)
            .toString(16)
            .padStart(2, '0');
        })
        .join('')
    );
  };

  /* ---------- Die zwölf Blöcke der ersten Fassung ---------- */
  const earth = (p, r) => {
      p(0, 0, '#8a5a36', 16, 16);
      speck(p, r, ['#7a4c2b', '#9c6a42', '#6b4226'], 26);
    },
    stone = (p, r) => {
      p(0, 0, '#8f8a86', 16, 16);
      speck(p, r, ['#817c79', '#9d9894', '#86817d'], 22, 5);
      [[2, 4, 5], [9, 3, 4], [5, 9, 6], [12, 11, 3], [1, 13, 4]].forEach(([x, y, n]) => {
        p(x, y, '#6f6a68', n, 1);
        p(x + n - 1, y + 1, '#6f6a68', 1, 1);
      });
    },
    slate = (p, r) => {
      p(0, 0, '#5a5769', 16, 16);
      for (let y = 1; y < 16; y += 3) {
        p(0, y, '#4a4758', 16, 1);
        p((r() * 8) | 0, y + 1, '#6b687c', 4 + ((r() * 6) | 0), 1);
      }
      speck(p, r, ['#504d5f', '#63607a'], 10);
    },
    nether = (p, r) => {
      p(0, 0, '#6e2f2f', 16, 16);
      speck(p, r, ['#5a2424', '#823c3a', '#4c1d1f', '#75343a'], 40, 4);
    };
  const lump = (p, r, a, b, c, n) => {
    for (let i = 0; i < n; i++) {
      const x = 1 + ((r() * 11) | 0), y = 1 + ((r() * 11) | 0);
      p(x, y + 1, a, 4, 2);
      p(x + 1, y, a, 2, 4);
      p(x + 1, y + 1, b, 2, 1);
      p(x + 1, y + 3, c, 2, 1);
    }
  };
  const ALT = [
    null,
    [
      11,
      (p, r) => {
        earth(p, r);
        for (let x = 0; x < 16; x++) {
          const d = 3 + ((r() * 4) | 0);
          p(x, 0, '#e0762a', 1, d);
          p(x, d, '#a8481a', 1, 1);
        }
        speck((x, y, k, a, b) => p(x, y % 3, k, a, 1), r, ['#f39a45', '#c55a1c', '#ffb867'], 16, 2);
      },
    ],
    [22, earth],
    [33, stone],
    [44, slate],
    [
      55,
      (p, r) => {
        for (let x = 0; x < 16; x++) p(x, 0, ['#6b4226', '#5a361e', '#7d5030', '#63401f'][(r() * 4) | 0], 1, 16);
        for (let i = 0; i < 7; i++) p((r() * 15) | 0, (r() * 13) | 0, '#452815', 1, 3);
      },
    ],
    [
      66,
      (p, r) => {
        p(0, 0, '#c9541a', 16, 16);
        speck(p, r, ['#f08a2e', '#e0702a', '#a8400f', '#ffac4d', '#8a300a'], 46, 3);
      },
    ],
    [
      77,
      (p, r) => {
        p(0, 0, '#c08a52', 16, 16);
        for (let y = 0; y < 16; y += 4) {
          p(0, y + 3, '#8f6034', 16, 1);
          p((y * 5 + 3) % 16, y, '#8f6034', 1, 3);
          p((r() * 10) | 0, y + 1, '#d09c63', 4, 1);
        }
      },
    ],
    [
      88,
      (p, r) => {
        stone(p, r);
        lump(p, r, '#25242e', '#4b4a5a', '#15141b', 4);
      },
    ],
    [
      99,
      (p, r) => {
        stone(p, r);
        lump(p, r, '#d8966a', '#f7cfae', '#a5653c', 4);
      },
    ],
    [
      110,
      (p, r) => {
        slate(p, r);
        [[2, 3], [9, 1], [6, 9], [12, 10]].forEach(([x, y]) => {
          p(x + 1, y, '#b8fff5', 1, 1);
          p(x, y + 1, '#45dccb', 3, 3);
          p(x + 1, y + 1, '#d9fffa', 1, 2);
          p(x, y + 4, '#1b9c90', 3, 1);
          p(x + 1, y + 5, '#1b9c90', 1, 1);
        });
      },
    ],
    [121, p => fackel(p, '#ff8a1f', '#ffd25a', '#fff6c9')],
    [
      132,
      (p, r) => {
        p(0, 0, '#2c2a33', 16, 16);
        speck(p, r, ['#1b1a20', '#3d3a46', '#4a4754'], 40, 4);
      },
    ],
  ];
  function fackel(p, a, b, c) {
    p(7, 7, '#8f6034', 2, 9);
    p(8, 7, '#6b4226', 1, 9);
    p(6, 3, a, 4, 4);
    p(7, 2, b, 2, 4);
    p(7, 4, c, 2, 2);
  }

  /* ---------- Malweisen ---------- */
  /* Gemalt wird alles nach rechts gerichtet, danach gedreht */
  const dreh = (x, d) => {
    if (!d) return;
    x.translate(8, 8);
    d === 2 ? x.scale(-1, 1) : x.rotate((d * Math.PI) / 2);
    x.translate(-8, -8);
  };
  const voll = (p, c) => p(0, 0, c, 16, 16),
    korn = (p, r, c, n = 26, u = 0.1) => {
      voll(p, c);
      speck(p, r, [ton(c, u), ton(c, -u), ton(c, -u * 1.7)], n);
    },
    rand = (p, h, d) => {
      p(0, 0, h, 16, 1);
      p(0, 0, h, 1, 16);
      p(0, 15, d, 16, 1);
      p(15, 0, d, 1, 16);
    };
  const STOFF = {
    wolle(p, r, c) {
      korn(p, r, c, 20, 0.07);
      for (let y = 1; y < 16; y += 4)
        for (let x = ((y >> 2) % 2) * 2; x < 16; x += 4) {
          p(x, y, ton(c, 0.16), 2, 1);
          p(x + 2, y + 1, ton(c, -0.12), 2, 1);
        }
    },
    beton(p, r, c) {
      voll(p, c);
      speck(p, r, [ton(c, 0.04), ton(c, -0.05)], 14, 4);
    },
    terra(p, r, c) {
      c = ton(c, -0.18);
      korn(p, r, c, 16, 0.05);
      p(0, 5, ton(c, -0.09), 16, 1);
      p(0, 11, ton(c, 0.06), 16, 1);
    },
    glasur(p, r, c) {
      voll(p, c);
      const h = ton(c, 0.45), d = ton(c, -0.38);
      for (let i = 0; i < 8; i++) {
        p(i, 7 - i, h);
        p(8 + i, i, d);
        p(i, 8 + i, d);
        p(15 - i, 8 + i, h);
      }
      p(6, 6, h, 4, 4);
      p(7, 7, d, 2, 2);
      for (const [x, y] of [[1, 1], [13, 1], [1, 13], [13, 13]]) p(x, y, ton(c, -0.2), 2, 2);
    },
    buntglas(p, r, c, x) {
      x.globalAlpha = 0.42;
      voll(p, c);
      x.globalAlpha = 1;
      rand(p, ton(c, 0.25), ton(c, -0.2));
      x.globalAlpha = 0.7;
      p(3, 3, ton(c, 0.6), 3, 1);
      p(3, 4, ton(c, 0.6), 1, 2);
      p(10, 11, ton(c, 0.5), 3, 1);
      x.globalAlpha = 1;
    },
    lampe(p, r, c) {
      voll(p, ton(c, -0.4));
      p(1, 1, ton(c, 0.15), 14, 14);
      p(3, 3, ton(c, 0.5), 10, 10);
      p(5, 5, ton(c, 0.8), 6, 6);
      p(7, 1, ton(c, -0.3), 2, 14);
      p(1, 7, ton(c, -0.3), 14, 2);
    },
    bunt(p, r, c) {
      STOFF.ziegel(p, r, c);
    },
    kerze(p, r, c) {
      p(6, 8, ton(c, -0.1), 4, 8);
      p(6, 8, ton(c, 0.25), 1, 8);
      p(9, 8, ton(c, -0.3), 1, 8);
      p(7, 7, '#3a2a20', 2, 1);
      p(7, 4, '#ff9a2a', 2, 3);
      p(7, 5, '#fff2b0', 2, 2);
    },
    stamm(p, r, c) {
      for (let x = 0; x < 16; x++) p(x, 0, [c, ton(c, -0.14), ton(c, 0.1), ton(c, -0.06)][(r() * 4) | 0], 1, 16);
      for (let i = 0; i < 7; i++) p((r() * 15) | 0, (r() * 13) | 0, ton(c, -0.36), 1, 3);
      if (c === '#dfddd2')
        for (let i = 0; i < 6; i++) p((r() * 13) | 0, (r() * 16) | 0, '#3a3a38', 2 + ((r() * 3) | 0), 1);
    },
    laub(p, r, c) {
      voll(p, ton(c, -0.14));
      speck(p, r, [ton(c, 0.18), c, ton(c, -0.32), ton(c, 0.32), ton(c, -0.42)], 46, 3);
    },
    bretter(p, r, c) {
      const d = ton(c, -0.28);
      voll(p, c);
      for (let y = 0; y < 16; y += 4) {
        p(0, y + 3, d, 16, 1);
        p((y * 5 + 3) % 16, y, d, 1, 3);
        p((r() * 10) | 0, y + 1, ton(c, 0.13), 4, 1);
      }
    },
    schael(p, r, c, x, q) {
      for (let X = 0; X < 16; X++) p(X, 0, [c, ton(c, -0.08), ton(c, 0.08)][(r() * 3) | 0], 1, 16);
      p(0, 0, ton(c, -0.22), 1, 16);
      p(15, 0, ton(c, -0.22), 1, 16);
      for (let i = 0; i < 4; i++) p((2 + r() * 12) | 0, (r() * 12) | 0, ton(c, -0.16), 1, 4);
    },
    parkett(p, r, c) {
      const d = ton(c, -0.3);
      for (const [x, y, q] of [[0, 0, 0], [8, 0, 1], [0, 8, 1], [8, 8, 0]])
        for (let i = 0; i < 4; i++) {
          const k = ton(c, i % 2 ? 0.07 : -0.05);
          q ? p(x + i * 2, y, k, 2, 8) : p(x, y + i * 2, k, 8, 2);
          q ? p(x + i * 2 + 1, y, d, 1, 8) : p(x, y + i * 2 + 1, d, 8, 1);
        }
    },
    fachwerk(p, r, c) {
      korn(p, r, '#e6dcc4', 14, 0.05);
      const d = ton(c, -0.42);
      p(0, 0, d, 16, 2);
      p(0, 14, d, 16, 2);
      p(0, 0, d, 2, 16);
      p(14, 0, d, 2, 16);
      for (let i = 2; i < 14; i++) p(i, 15 - i, d, 2, 1);
      p(0, 0, ton(c, -0.2), 16, 1);
    },
    zaun(p, r, c) {
      const d = ton(c, -0.3);
      for (const x of [2, 11]) {
        p(x, 1, c, 3, 15);
        p(x + 2, 1, d, 1, 15);
        p(x, 0, ton(c, 0.15), 3, 1);
      }
      for (const y of [4, 10]) {
        p(0, y, c, 16, 2);
        p(0, y + 2, d, 16, 1);
      }
    },
    setzling(p, r, c, x, q) {
      karte(p, SETZ, { a: c, b: ton(c, -0.28), c: ton(c, 0.25), n: q });
    },
    roh(p, r, c) {
      korn(p, r, c, 24, 0.1);
      [[2, 4, 5], [9, 3, 4], [5, 9, 6], [12, 11, 3], [1, 13, 4]].forEach(([X, Y, n]) =>
        p(X + ((r() * 3) | 0) - 1, Y, ton(c, -0.2), n, 1)
      );
      speck(p, r, [ton(c, 0.25)], 6, 2);
    },
    poliert(p, r, c) {
      korn(p, r, c, 10, 0.05);
      rand(p, ton(c, 0.22), ton(c, -0.25));
      p(1, 1, ton(c, 0.1), 14, 1);
    },
    ziegel(p, r, c) {
      const d = ton(c, -0.32);
      voll(p, c);
      for (let y = 0; y < 16; y += 4) {
        const o = y % 8 ? 0 : 4;
        for (const x of [o, o + 8]) {
          p(x % 16, y, ton(c, r() * 0.14 - 0.07), 7, 3);
          p(x % 16, y, ton(c, 0.13), 7, 1);
        }
        p(0, y + 3, d, 16, 1);
        p(o + 7, y, d, 1, 3);
        p((o + 15) % 16, y, d, 1, 3);
      }
    },
    fliesen(p, r, c) {
      const d = ton(c, -0.28);
      for (const x of [0, 8])
        for (const y of [0, 8]) {
          p(x, y, ton(c, r() * 0.12 - 0.06), 8, 8);
          p(x, y, ton(c, 0.18), 7, 1);
          p(x, y, ton(c, 0.12), 1, 7);
          p(x, y + 7, d, 8, 1);
          p(x + 7, y, d, 1, 8);
        }
    },
    saeule(p, r, c) {
      voll(p, c);
      for (let x = 1; x < 16; x += 4) {
        p(x, 0, ton(c, 0.16), 1, 16);
        p(x + 2, 0, ton(c, -0.2), 1, 16);
      }
      p(0, 0, ton(c, 0.1), 16, 2);
      p(0, 2, ton(c, -0.25), 16, 1);
      p(0, 14, ton(c, -0.06), 16, 2);
      p(0, 13, ton(c, -0.25), 16, 1);
    },
    relief(p, r, c) {
      korn(p, r, c, 8, 0.05);
      rand(p, ton(c, 0.2), ton(c, -0.26));
      const d = ton(c, -0.3), h = ton(c, 0.2);
      p(3, 3, d, 10, 1);
      p(3, 12, h, 10, 1);
      p(3, 3, d, 1, 10);
      p(12, 3, h, 1, 10);
      p(5, 5, d, 6, 1);
      p(5, 5, d, 1, 6);
      p(10, 7, d, 1, 4);
      p(7, 10, d, 4, 1);
      p(7, 7, d, 2, 2);
    },
    bruch(p, r, c) {
      voll(p, ton(c, -0.3));
      for (const [X, Y, w, h] of [
        [0, 0, 5, 4], [6, 0, 6, 3], [13, 0, 3, 5], [0, 5, 4, 5], [5, 4, 7, 5], [13, 6, 3, 4], [0, 11, 6, 5],
        [7, 10, 5, 6], [13, 11, 3, 5],
      ]) {
        const k = ton(c, r() * 0.2 - 0.08);
        p(X, Y, k, w, h);
        p(X, Y, ton(k, 0.14), w - 1, 1);
      }
    },
    platten(p, r, c) {
      voll(p, c);
      rand(p, ton(c, 0.3), ton(c, -0.3));
      for (const x of [2, 12])
        for (const y of [2, 12]) {
          p(x, y, ton(c, -0.35), 2, 2);
          p(x, y, ton(c, 0.35));
        }
      p(7, 1, ton(c, -0.18), 1, 14);
    },
    erz(p, r, b, x, c) {
      ({ stein: stone, schiefer: slate, netherrack: nether, schwarzstein: (p, r) => korn(p, r, '#2c2830') })[b](p, r);
      lump(p, r, c, ton(c, 0.55), ton(c, -0.35), 4);
    },
    schrott(p, r, c) {
      korn(p, r, c, 20, 0.14);
      for (let i = 0; i < 4; i++) {
        p(i * 2 + 1, i * 2 + 1, ton(c, 0.28), 13 - i * 4, 1);
        p(i * 2 + 1, 14 - i * 2, ton(c, -0.35), 13 - i * 4, 1);
        p(i * 2 + 1, i * 2 + 1, ton(c, 0.18), 1, 13 - i * 4);
      }
    },
    metall(p, r, c) {
      voll(p, c);
      rand(p, ton(c, 0.4), ton(c, -0.3));
      p(1, 1, ton(c, 0.2), 14, 1);
      p(1, 1, ton(c, 0.2), 1, 14);
      for (let y = 4; y < 15; y += 4) p(2, y, ton(c, -0.1), 12, 1);
      p(3, 3, ton(c, 0.4), 4, 1);
    },
    juwel(p, r, c) {
      voll(p, c);
      rand(p, ton(c, 0.5), ton(c, -0.35));
      p(3, 3, ton(c, 0.3), 10, 10);
      p(5, 5, ton(c, 0.6), 6, 6);
      p(4, 11, ton(c, -0.15), 8, 1);
      p(11, 4, ton(c, -0.15), 1, 8);
      p(6, 6, '#ffffff', 2, 2);
    },
    kristallin(p, r, c) {
      voll(p, c);
      for (let i = 0; i < 9; i++) {
        const x = (r() * 13) | 0, y = (r() * 13) | 0, k = ton(c, r() * 0.6 - 0.25);
        p(x, y, k, 3, 1);
        p(x + 1, y + 1, k, 2, 2);
        p(x, y, ton(c, 0.6));
      }
    },
    gras(p, r, c) {
      earth(p, r);
      for (let x = 0; x < 16; x++) {
        const d = 3 + ((r() * 3) | 0);
        p(x, 0, c, 1, d);
        p(x, d, ton(c, -0.3), 1, 1);
      }
      speck((x, y, k, a, b) => p(x, y % 3, k, a, 1), r, [ton(c, 0.16), ton(c, -0.14), ton(c, 0.28)], 16, 2);
    },
    erde(p, r, c) {
      korn(p, r, c, 28, 0.13);
      speck(p, r, [ton(c, 0.3)], 5, 2);
    },
    glatt(p, r, c) {
      korn(p, r, c, 12, 0.05);
    },
    sand(p, r, c) {
      korn(p, r, c, 44, 0.07);
    },
    kies(p, r, c) {
      voll(p, c);
      for (let i = 0; i < 26; i++) {
        const k = ton(c, r() * 0.44 - 0.24), x = (r() * 14) | 0, y = (r() * 14) | 0;
        p(x, y, k, 2 + ((r() * 2) | 0), 2);
        p(x, y, ton(k, 0.18));
      }
    },
    moos(p, r, c) {
      voll(p, c);
      speck(p, r, [ton(c, 0.2), ton(c, -0.2), ton(c, 0.32), ton(c, -0.3)], 44, 2);
    },
    seele(p, r, c) {
      korn(p, r, c, 26, 0.14);
      for (const [x, y] of [[2, 3], [9, 2], [5, 9], [11, 10]]) {
        p(x, y, ton(c, -0.45));
        p(x + 2, y, ton(c, -0.45));
        p(x, y + 2, ton(c, -0.4), 3, 1);
      }
    },
    nezel(p, r, c) {
      nether(p, r);
      for (let x = 0; x < 16; x++) {
        const d = 2 + ((r() * 4) | 0);
        p(x, 0, c, 1, d);
        p(x, d, ton(c, -0.35), 1, 1);
      }
      speck((x, y, k, a) => p(x, y % 3, k, a, 1), r, [ton(c, 0.25), ton(c, -0.2)], 14, 2);
    },
    sculk(p, r, c) {
      korn(p, r, c, 20, 0.2);
      for (let i = 0; i < 7; i++) {
        const x = (1 + r() * 13) | 0, y = (1 + r() * 13) | 0;
        p(x, y, '#1fa3a8', 2, 1);
        p(x, y, '#8ff5ea');
      }
    },
    eis(p, r, c, x) {
      x.globalAlpha = c === '#9cc4f5' ? 0.8 : 1;
      voll(p, c);
      x.globalAlpha = 1;
      for (const [a, b, n] of [[2, 3, 5], [9, 1, 3], [6, 8, 6], [1, 12, 4], [11, 11, 3]])
        for (let i = 0; i < n; i++) p(a + i, b + (i >> 1), ton(c, 0.5));
      speck(p, r, [ton(c, -0.08), ton(c, 0.14)], 8, 4);
    },
    magma(p, r) {
      voll(p, '#3a1a12');
      for (let i = 0; i < 9; i++) {
        const x = (r() * 13) | 0, y = (r() * 14) | 0;
        p(x, y, '#e0601a', 4, 1);
        p(x + 1, y + 1, '#e0601a', 1, 2);
        p(x + 1, y, '#ffc04a', 2, 1);
      }
    },
    wasser(p, r, c, x) {
      x.globalAlpha = 0.62;
      voll(p, '#2f6fd0');
      x.globalAlpha = 0.5;
      for (const [a, b, n] of [[1, 2, 5], [9, 4, 5], [4, 8, 6], [12, 10, 4], [0, 13, 5]]) p(a, b, '#7fb4f5', n, 1);
      x.globalAlpha = 1;
    },
    lava(p, r) {
      voll(p, '#e8641a');
      speck(p, r, ['#f8901f', '#d24a10', '#ffb638'], 26, 4);
      speck(p, r, ['#ffe27a'], 5, 3);
    },
    kaktus(p, r, c) {
      p(1, 0, c, 14, 16);
      for (let x = 3; x < 14; x += 3) {
        p(x, 0, ton(c, -0.28), 1, 16);
        p(x + 1, 0, ton(c, 0.18), 1, 16);
      }
      for (let y = 1; y < 16; y += 4) for (let x = 2; x < 14; x += 3) p(x, y + (x % 2), '#e8efc8');
    },
    kuerbis(p, r, c, x) {
      for (let X = 0; X < 16; X++) p(X, 0, ton(c, X % 4 === 3 ? -0.28 : X % 4 === 1 ? 0.12 : 0), 1, 16);
      p(0, 0, ton(c, -0.1), 16, 1);
      p(6, 0, '#5a7a2a', 4, 2);
    },
    melone(p, r, c) {
      for (let X = 0; X < 16; X++) p(X, 0, X % 4 < 2 ? c : ton(c, -0.26), 1, 16);
      speck(p, r, [ton(c, 0.24)], 10, 1);
    },
    heu(p, r, c) {
      for (let X = 0; X < 16; X++) p(X, 0, ton(c, r() * 0.36 - 0.2), 1, 16);
      p(0, 4, '#a8482c', 16, 2);
      p(0, 11, '#a8482c', 16, 2);
    },
    pilzhut(p, r, c) {
      korn(p, r, c, 12, 0.07);
      if (c === '#c62d28')
        for (const [x, y] of [[2, 2], [9, 1], [5, 8], [12, 10], [1, 12]]) {
          p(x, y, '#f2ece0', 3, 2);
          p(x + 1, y - 1, '#f2ece0', 1, 4);
        }
    },
    stiel(p, r, c) {
      for (let X = 0; X < 16; X++) p(X, 0, ton(c, r() * 0.14 - 0.1), 1, 16);
    },
    schwammig(p, r, c) {
      voll(p, c);
      speck(p, r, [ton(c, 0.25), ton(c, -0.12)], 18, 3);
      for (let i = 0; i < 9; i++) p((r() * 14) | 0, (r() * 14) | 0, ton(c, -0.34), 2, 2);
    },
    koralle(p, r, c) {
      voll(p, c);
      for (let i = 0; i < 8; i++) {
        const x = (r() * 12) | 0, y = (r() * 13) | 0;
        p(x, y, ton(c, 0.3), 4, 1);
        p(x, y, ton(c, 0.3), 1, 3);
        p(x + 1, y + 1, ton(c, -0.3), 3, 1);
      }
    },
    werkbank(p, r) {
      STOFF.bretter(p, r, '#a9753f');
      p(0, 0, '#6b4226', 16, 3);
      p(0, 0, '#c99a62', 16, 1);
      p(2, 5, '#6b4226', 5, 8);
      p(3, 6, '#8f8a86', 3, 2);
      p(4, 8, '#c99a62', 1, 4);
      p(9, 5, '#6b4226', 5, 8);
      p(10, 6, '#d8d8d8', 1, 6);
      p(12, 6, '#d8d8d8', 1, 3);
      p(11, 9, '#8f6034', 3, 1);
    },
    ofen(p, r) {
      stone(p, r);
      rand(p, '#a9a4a0', '#5f5b59');
      p(3, 2, '#4a4745', 10, 3);
      p(3, 7, '#2a2624', 10, 7);
      p(4, 11, '#e0601a', 8, 3);
      p(5, 10, '#ff9a2a', 2, 3);
      p(9, 9, '#ff9a2a', 2, 4);
      p(6, 12, '#ffe27a', 4, 2);
    },
    amboss(p) {
      p(1, 2, '#5a5b62', 14, 4);
      p(1, 2, '#7e8088', 14, 1);
      p(0, 3, '#5a5b62', 2, 2);
      p(5, 6, '#45464c', 6, 5);
      p(3, 11, '#4f5057', 10, 2);
      p(2, 13, '#5a5b62', 12, 3);
      p(2, 13, '#7e8088', 12, 1);
    },
    bett(p) {
      p(0, 9, '#8f6034', 16, 4);
      p(0, 13, '#6b4226', 2, 3);
      p(14, 13, '#6b4226', 2, 3);
      p(0, 6, '#b0302a', 16, 4);
      p(0, 6, '#d0463e', 16, 1);
      p(11, 5, '#f2f2f2', 5, 4);
      p(11, 8, '#cfcfcf', 5, 1);
    },
    truhe(p) {
      p(1, 2, '#a06a2c', 14, 14);
      p(1, 2, '#c48a44', 14, 1);
      p(1, 7, '#4a2f14', 14, 1);
      p(1, 2, '#4a2f14', 1, 14);
      p(14, 2, '#4a2f14', 1, 14);
      p(1, 15, '#4a2f14', 14, 1);
      p(6, 5, '#f4c93c', 4, 5);
      p(7, 7, '#5a4010', 2, 2);
    },
    regal(p, r) {
      STOFF.bretter(p, r, '#a9753f');
      for (const y of [2, 9]) {
        p(1, y, '#3a2414', 14, 5);
        let x = 1;
        while (x < 14) {
          const w = 1 + ((r() * 2) | 0);
          p(
            x,
            y + ((r() * 2) | 0),
            ['#b0302a', '#36409f', '#4e7a2a', '#7a35ad', '#c8903c', '#1f8f98'][(r() * 6) | 0],
            w,
            5
          );
          x += w + (r() < 0.2 ? 1 : 0);
        }
        p(0, y + 5, '#6b4226', 16, 1);
      }
    },
    leiter(p) {
      for (const x of [2, 12]) {
        p(x, 0, '#a9753f', 2, 16);
        p(x + 1, 0, '#6b4226', 1, 16);
      }
      for (let y = 1; y < 16; y += 4) {
        p(1, y, '#c08a52', 14, 2);
        p(1, y + 1, '#7d5030', 14, 1);
      }
    },
    tnt(p) {
      voll(p, '#d23a2a');
      for (let x = 0; x < 16; x += 4) p(x + 3, 0, '#96211a', 1, 16);
      p(0, 5, '#f2ece0', 16, 6);
      for (const [x, s] of [[1, 0], [6, 1], [11, 0]]) {
        if (s) {
          p(x, 6, '#222222', 1, 4);
          p(x + 3, 6, '#222222', 1, 4);
          p(x + 1, 7, '#222222');
          p(x + 2, 8, '#222222');
        } else {
          p(x, 6, '#222222', 4, 1);
          p(x + 1, 6, '#222222', 2, 4);
        }
      }
    },
    tuer(p, r) {
      p(5, 0, '#a9753f', 6, 16);
      p(5, 0, '#c99a62', 1, 16);
      p(10, 0, '#6b4226', 1, 16);
      p(6, 3, '#6b4226', 4, 1);
      p(6, 8, '#6b4226', 4, 1);
      p(6, 13, '#6b4226', 4, 1);
      p(9, 9, '#f4c93c');
    },
    eisentuer(p) {
      p(5, 0, '#cfd3d6', 6, 16);
      p(5, 0, '#eef1f3', 1, 16);
      p(10, 0, '#8f9396', 1, 16);
      p(6, 2, '#8f9396', 4, 3);
      p(6, 9, '#8f9396', 4, 1);
      p(9, 8, '#45464c');
    },
    fass(p, r) {
      STOFF.stamm(p, r, '#8a6236');
      for (const y of [2, 12]) {
        p(0, y, '#5b5d63', 16, 2);
        p(0, y, '#85888f', 16, 1);
      }
      p(6, 6, '#4a2f14', 4, 4);
    },
    topf(p) {
      p(4, 9, '#a5583a', 8, 2);
      p(5, 11, '#8f4a30', 6, 5);
      p(4, 9, '#c4704e', 8, 1);
      p(5, 8, '#5a3a22', 6, 1);
      p(7, 3, '#4f8a30', 2, 5);
      p(6, 2, '#d8322a', 4, 3);
      p(7, 3, '#f6d02f', 2, 1);
    },
    schleimb(p, r, c, x) {
      x.globalAlpha = 0.6;
      voll(p, '#7bc864');
      x.globalAlpha = 1;
      rand(p, '#a5e58f', '#4f9a3c');
      p(4, 4, '#5fae4a', 8, 8);
      p(4, 4, '#8ddb76', 8, 1);
    },
    honig(p, r, c, x) {
      x.globalAlpha = 0.75;
      voll(p, '#f0a52c');
      x.globalAlpha = 1;
      rand(p, '#ffd070', '#b87412');
      p(4, 4, '#d8881a', 8, 8);
      p(4, 4, '#ffc04a', 8, 1);
    },
    netz(p) {
      const c = '#e6e8eacc';
      for (let i = 0; i < 16; i++) {
        p(i, i, c);
        p(15 - i, i, c);
      }
      for (const q of [3, 6])
        for (let i = q; i < 16 - q; i++) {
          p(i, q, c);
          p(i, 15 - q, c);
          p(q, i, c);
          p(15 - q, i, c);
        }
      p(7, 0, c, 1, 16);
      p(0, 7, c, 16, 1);
    },
    gitter(p) {
      for (const x of [1, 5, 9, 13]) {
        p(x, 0, '#8f9396', 2, 16);
        p(x + 1, 0, '#5b5e62', 1, 16);
      }
      p(0, 1, '#a7abaf', 16, 1);
      p(0, 14, '#6c7074', 16, 1);
    },
    kette(p) {
      for (let y = 0; y < 16; y += 8) {
        p(6, y, '#4a4f5c', 4, 1);
        p(6, y, '#4a4f5c', 1, 5);
        p(9, y, '#6b7182', 1, 5);
        p(6, y + 4, '#4a4f5c', 4, 1);
        p(7, y + 5, '#6b7182', 2, 3);
      }
    },
    altar(p, r) {
      slate(p, r);
      rand(p, '#7d7a92', '#2e2c3a');
      p(3, 3, '#0d2a33', 10, 10);
      p(5, 5, '#22c0c8', 6, 6);
      p(7, 3, '#22c0c8', 2, 10);
      p(3, 7, '#22c0c8', 10, 2);
      p(6, 6, '#d9fffa', 4, 4);
      p(7, 7, '#0d2a33', 2, 2);
    },
    leuchtfeuer(p, r, c, x) {
      x.globalAlpha = 0.35;
      voll(p, '#cfeef5');
      x.globalAlpha = 1;
      rand(p, '#f2ffff', '#8fc6d6');
      p(4, 4, '#5fd6d0', 8, 8);
      p(6, 6, '#e8fffb', 4, 4);
      p(2, 13, '#1c1230', 12, 2);
    },
    strohdach(p, r) {
      voll(p, '#c9a23e');
      for (let i = 0; i < 34; i++)
        p((r() * 16) | 0, (r() * 14) | 0, ['#e2bf5c', '#a8842c', '#8f6d22'][(r() * 3) | 0], 1, 3);
      for (const y of [7, 15]) p(0, y, '#8f6d22', 16, 1);
    },
    ziegeldach(p, r, c, x) {
      dach(p, '#a8482c');
    },
    schieferdach(p) {
      dach(p, '#4c495e');
    },
    holzdach(p, r) {
      const c = '#7d5632';
      for (let y = 0; y < 16; y += 4)
        for (let x = ((y >> 2) % 2) * -2; x < 16; x += 4) {
          p(x, y, ton(c, r() * 0.24 - 0.1), 4, 4);
          p(x, y + 3, ton(c, -0.4), 4, 1);
          p(x + 3, y, ton(c, -0.3), 1, 4);
        }
    },
    laterne(p, r, c) {
      p(7, 0, '#4a4f5c', 2, 4);
      p(5, 4, '#3a3d46', 6, 2);
      p(4, 6, '#3a3d46', 8, 8);
      p(5, 7, c, 6, 6);
      p(6, 8, ton(c, 0.6), 4, 4);
      p(4, 14, '#3a3d46', 8, 1);
    },
    seelenlaterne(p, r, c, x) {
      STOFF.laterne(p, r, c);
    },
    seelenfackel(p) {
      fackel(p, '#2fb8c4', '#5fe6ea', '#e8ffff');
    },
    feuer(p, r) {
      p(1, 13, '#6b4226', 14, 3);
      p(1, 13, '#8f6034', 14, 1);
      p(3, 11, '#4a2f14', 10, 2);
      p(4, 5, '#e0501a', 8, 7);
      p(5, 3, '#ff8a1f', 3, 8);
      p(9, 2, '#ff8a1f', 2, 9);
      p(6, 7, '#ffd25a', 5, 5);
      p(7, 9, '#fff6c9', 2, 3);
    },
    leuchtstein(p, r, c) {
      voll(p, ton(c, -0.35));
      for (let i = 0; i < 14; i++) {
        const x = (r() * 13) | 0, y = (r() * 13) | 0;
        p(x, y, [c, ton(c, 0.4), ton(c, -0.12)][(r() * 3) | 0], 3, 2);
        p(x + 1, y + 1, ton(c, 0.7));
      }
    },
    seelampe(p, r, c) {
      voll(p, ton(c, -0.1));
      rand(p, '#f4fffb', '#7fb0a8');
      p(3, 3, '#f2fffa', 10, 10);
      p(5, 5, '#a8d8cc', 6, 1);
      p(5, 10, '#a8d8cc', 6, 1);
      p(5, 5, '#a8d8cc', 1, 6);
      p(10, 5, '#a8d8cc', 1, 6);
    },
    frosch(p, r, c) {
      voll(p, c);
      p(2, 2, ton(c, 0.4), 12, 12);
      p(4, 4, ton(c, 0.7), 8, 8);
      rand(p, ton(c, 0.3), ton(c, -0.22));
    },
    endstab(p) {
      p(6, 14, '#8a7a86', 4, 2);
      p(7, 1, '#f6f0e4', 2, 13);
      p(7, 1, '#ffffff', 1, 13);
    },
    redlampe(p, r, c) {
      voll(p, '#4a2a16');
      p(2, 2, '#c8742a', 12, 12);
      p(4, 4, '#ffb85a', 8, 8);
      p(6, 6, '#fff0b0', 4, 4);
      p(7, 0, '#4a2a16', 2, 16);
      p(0, 7, '#4a2a16', 16, 2);
    },
    glas(p, r, c) {
      rand(p, '#ffffffd0', '#b8d8e0d0');
      p(3, 3, '#ffffffb0', 3, 1);
      p(3, 4, '#ffffffb0', 1, 2);
      p(9, 10, '#ffffff90', 3, 1);
      if (c === '#2c2436') p(1, 1, '#2c2436', 14, 14);
    },
    obsidian(p, r, c) {
      voll(p, c);
      speck(p, r, ['#2e2050', '#0f0a1c', '#3d2c66'], 30, 4);
    },
    mosaik(p, r, c) {
      const F = [c, ton(c, 0.35), '#ede6de', '#f2c53d', ton(c, -0.25)];
      for (let y = 0; y < 16; y += 4)
        for (let x = 0; x < 16; x += 4) {
          p(x, y, F[(r() * 5) | 0], 4, 4);
          p(x + 3, y, '#00000038', 1, 4);
          p(x, y + 3, '#00000038', 4, 1);
        }
    },
    schach(p) {
      for (const x of [0, 8])
        for (const y of [0, 8]) {
          const c = x === y ? '#ece7e2' : '#2c272f';
          p(x, y, c, 8, 8);
          p(x, y, ton(c, 0.15), 8, 1);
          p(x, y + 7, ton(c, -0.2), 8, 1);
        }
    },
    papier(p) {
      p(0, 0, '#f4eddccc', 16, 16);
      p(0, 0, '#6b4226', 16, 1);
      p(0, 15, '#6b4226', 16, 1);
      p(0, 7, '#8f6034', 16, 1);
      for (const x of [0, 5, 10, 15]) p(x, 0, '#8f6034', 1, 16);
    },
    bambus(p, r, c) {
      for (let X = 0; X < 16; X += 4) {
        p(X, 0, c, 4, 16);
        p(X, 0, ton(c, 0.25), 1, 16);
        p(X + 3, 0, ton(c, -0.35), 1, 16);
        p(X, (X * 3 + 5) % 16, ton(c, -0.3), 4, 1);
      }
    },
    /* Ab hier die zweite Lieferung. q ist der Block selbst: an, dir (0 rechts, 1 unten, 2 links, 3 oben) und stu
       bestimmen das Bild. */
    bpulver(p, r, c) {
      korn(p, r, c, 60, 0.16);
    },
    teppich(p, r, c) {
      p(0, 14, c, 16, 2);
      for (let x = 0; x < 16; x += 2) p(x, 14, ton(c, 0.18));
      p(0, 15, ton(c, -0.2), 16, 1);
    },
    leitung(p, r, c, x, _, q) {
      const s = q.stu || 0, k = s ? ton('#ff2a14', -0.5 + s / 30) : '#4a0c08';
      p(0, 14, k, 16, 2);
      for (let i = 0; i < 16; i += 3) p(i + ((r() * 2) | 0), 13, k, 2, 1);
      if (s) for (let i = 1; i < 16; i += 4) p(i, 14, ton('#ff5a3a', s / 30), 2, 1);
    },
    redfackel(p, r, c, x, _, q) {
      p(7, 7, '#8f6034', 2, 9);
      p(8, 7, '#6b4226', 1, 9);
      const a = q.an;
      p(6, 3, a ? '#e0301c' : '#4a1410', 4, 4);
      p(7, 4, a ? '#ff9a7a' : '#6a241c', 2, 2);
      if (a) p(7, 2, '#ff5a3a', 2, 1);
    },
    hebel(p, r, c, x, _, q) {
      p(4, 13, '#8f8a86', 8, 3);
      p(4, 13, '#b0aaa6', 8, 1);
      for (let i = 0; i < 8; i++) p(q.an ? 7 + (i >> 1) : 8 - (i >> 1), 12 - i, i > 5 ? '#d8402f' : '#8f6034', 2, 1);
    },
    knopf(p, r, c, x, _, q) {
      const h = q.an ? 1 : 3;
      p(5, 16 - h, c, 6, h);
      p(5, 16 - h, ton(c, 0.25), 6, 1);
      p(10, 16 - h, ton(c, -0.3), 1, h);
    },
    platte(p, r, c, x, _, q) {
      const h = q.an ? 1 : 2;
      p(1, 16 - h, c, 14, h);
      p(1, 16 - h, ton(c, 0.25), 14, 1);
      if (!q.an) p(1, 15, ton(c, -0.3), 14, 1);
    },
    verst(p, r, c, x, _, q) {
      dreh(x, q.dir);
      const f = X => {
        p(X, 9, '#7a5a3a', 2, 4);
        p(X, 7, q.an ? '#ff4a2a' : '#5a1a14', 2, 3);
        if (q.an) p(X, 7, '#ffc0a0');
      };
      p(0, 13, '#a8a8a6', 16, 3);
      p(0, 13, '#cfcfcc', 16, 1);
      p(0, 15, '#7a7a78', 16, 1);
      p(1, 14, q.an ? '#ff3a1c' : '#5a1a14', 14, 1);
      f(12);
      f(9 - (q.stu || 1) * 2);
    },
    beob(p, r, c, x, _, q) {
      dreh(x, q.dir);
      stone(p, r);
      rand(p, '#7c7c7e', '#3c3c3e');
      p(12, 1, '#3a3a3c', 3, 14);
      p(13, 3, '#d8d8d8', 1, 3);
      p(13, 10, '#d8d8d8', 1, 3);
      p(13, 7, '#8f2a20', 1, 2);
      p(0, 6, q.an ? '#ff3a1c' : '#4a1410', 3, 4);
      p(3, 7, '#4a4a4c', 7, 2);
    },
    kolben(p, r, c, x, _, q) {
      dreh(x, q.dir);
      stone(p, r);
      rand(p, '#a9a4a0', '#5f5b59');
      p(1, 6, '#5f5b59', 10, 4);
      if (q.an) {
        p(10, 0, '#4a4745', 6, 16);
        p(9, 6, '#a98a5a', 7, 4);
        p(9, 6, '#c9aa7a', 7, 1);
      } else {
        p(12, 0, '#b08d57', 4, 16);
        p(12, 0, '#d0ad77', 1, 16);
        p(12, 5, '#7d5d34', 4, 1);
        p(12, 10, '#7d5d34', 4, 1);
        if (q.kleb) p(14, 1, '#7bc864', 2, 14);
      }
    },
    kopf(p, r, c, x, a, q) {
      dreh(x, q.dir);
      p(0, 6, '#a98a5a', 13, 4);
      p(0, 6, '#c9aa7a', 13, 1);
      p(0, 9, '#7d5d34', 13, 1);
      p(12, 0, '#b08d57', 4, 16);
      p(12, 0, '#d0ad77', 1, 16);
      p(12, 5, '#7d5d34', 4, 1);
      p(12, 10, '#7d5d34', 4, 1);
      if (q.kleb) p(14, 1, '#7bc864', 2, 14);
    },
    spender(p, r, c, x, _, q) {
      dreh(x, q.dir);
      stone(p, r);
      rand(p, '#a9a4a0', '#5f5b59');
      p(9, 3, '#4a4745', 6, 10);
      p(12, 5, '#1c1a1a', 4, 6);
      p(3, 3, '#6f6a68', 4, 1);
      p(3, 12, '#6f6a68', 4, 1);
    },
    noten(p, r) {
      STOFF.bretter(p, r, '#7a4b34');
      rand(p, '#9a6a4c', '#4a2a1c');
      p(6, 4, '#1c1014', 1, 7);
      p(7, 4, '#1c1014', 4, 1);
      p(10, 5, '#1c1014', 1, 5);
      p(4, 10, '#1c1014', 3, 2);
      p(8, 9, '#1c1014', 3, 2);
    },
    platten_(p, r) {
      STOFF.bretter(p, r, '#7a4b34');
      rand(p, '#9a6a4c', '#4a2a1c');
      p(3, 1, '#2a1a1c', 10, 3);
      p(5, 2, '#d8d8d8', 6, 1);
      p(5, 7, '#4a2a1c', 6, 5);
      p(7, 8, '#f4c93c', 2, 2);
    },
    sensor(p, r, c, x, _, q) {
      p(0, 10, '#7d5d34', 16, 6);
      p(0, 15, '#5a4224', 16, 1);
      p(1, 8, q.an ? '#ffe9a8' : '#d8cba8', 14, 3);
      for (let i = 1; i < 15; i += 3) p(i, 8, q.an ? '#fff6d8' : '#8f8468', 1, 3);
    },
    glocke(p) {
      p(1, 1, '#8a6236', 14, 2);
      p(1, 1, '#8a6236', 2, 15);
      p(13, 1, '#8a6236', 2, 15);
      p(6, 3, '#8f6d22', 4, 2);
      p(5, 5, '#f2c53d', 6, 6);
      p(5, 5, '#ffe9a8', 2, 5);
      p(4, 11, '#d8a42c', 8, 2);
      p(7, 13, '#8f6d22', 2, 1);
    },
    birne(p, r, c, x, _, q) {
      voll(p, '#a05a3c');
      rand(p, '#c87a54', '#6a3420');
      const a = q.an;
      p(3, 3, a ? '#ffb84d' : '#4a3020', 10, 10);
      p(5, 5, a ? '#fff0b0' : '#6a4a30', 6, 6);
      p(7, 1, '#6a3420', 2, 2);
      p(7, 13, '#6a3420', 2, 2);
    },
    sculksensor(p, r, c, x, _, q) {
      p(0, 8, '#0a2c36', 16, 8);
      speck((X, Y, k, a) => p(X, 8 + (Y % 8), k, a, 1), r, ['#0f4a56', '#1fa3a8'], 14, 2);
      for (const X of [1, 5, 9, 13]) {
        p(X, q.an ? 1 : 3, q.an ? '#8ff5ea' : '#1fa3a8', 2, q.an ? 7 : 5);
        p(X, q.an ? 1 : 3, '#d9fffa', 2, 1);
      }
    },
    redlampe0(p) {
      voll(p, '#3a2014');
      p(2, 2, '#5a3020', 12, 12);
      p(4, 4, '#7a4430', 8, 8);
      p(6, 6, '#94604a', 4, 4);
      p(7, 0, '#3a2014', 2, 16);
      p(0, 7, '#3a2014', 16, 2);
    },
    falltuer(p, r, c, x, _, q) {
      const d = ton(c, -0.35);
      if (q.an) {
        p(0, 0, c, 3, 16);
        p(2, 0, d, 1, 16);
        p(0, 7, d, 3, 2);
      } else {
        p(0, 0, c, 16, 3);
        p(0, 2, d, 16, 1);
        p(5, 0, d, 1, 3);
        p(10, 0, d, 1, 3);
      }
    },
    zauntor(p, r, c, x, _, q) {
      const d = ton(c, -0.3);
      for (const X of [0, 13]) {
        p(X, 2, c, 3, 14);
        p(X + 2, 2, d, 1, 14);
      }
      if (q.an) {
        for (const X of [3, 11]) {
          p(X, 4, d, 2, 8);
        }
      } else {
        for (const y of [4, 9]) {
          p(3, y, c, 10, 2);
          p(3, y + 2, d, 10, 1);
        }
        p(7, 4, c, 2, 8);
      }
    },
    zaubertisch(p) {
      p(0, 7, '#1c1230', 16, 9);
      speck((X, Y, k, a) => p(X, 8 + (Y % 8), k, a, 1), rng(5), ['#2e2050', '#0f0a1c'], 12, 3);
      p(0, 7, '#a8241c', 16, 2);
      p(0, 7, '#d0463e', 16, 1);
      for (const X of [0, 13]) {
        p(X, 9, '#3fcfc6', 3, 3);
        p(X, 9, '#c9fffa');
      }
      p(3, 2, '#6b4226', 10, 4);
      p(4, 1, '#f4eddc', 4, 4);
      p(8, 1, '#e0d4b4', 4, 4);
      p(5, 2, '#7a35ad', 2, 1);
      p(9, 3, '#7a35ad', 2, 1);
    },
    schleifstein(p) {
      p(3, 8, '#6b4226', 2, 8);
      p(11, 8, '#6b4226', 2, 8);
      p(4, 3, '#a8a4a0', 8, 9);
      p(3, 4, '#a8a4a0', 10, 7);
      p(4, 3, '#c9c4c0', 7, 1);
      p(6, 6, '#7a7674', 4, 3);
      p(7, 7, '#4a3020', 2, 1);
      p(4, 11, '#7a7674', 8, 1);
    },
    spawner(p) {
      for (const q of [0, 5, 10, 15]) {
        p(q, 0, '#2c4456', 1, 16);
        p(0, q, '#2c4456', 16, 1);
      }
      for (const q of [0, 15]) for (const s of [0, 15]) p(q, s, '#4a6a80');
    },
    kompost(p, r, c) {
      for (let X = 0; X < 16; X += 4) {
        p(X, 2, ton(c, (X % 8) / 40), 4, 14);
        p(X + 3, 2, ton(c, -0.35), 1, 14);
      }
      p(0, 2, ton(c, 0.2), 16, 1);
      p(0, 14, ton(c, -0.4), 16, 2);
      p(1, 1, '#5a7a2a', 14, 2);
      speck((X, Y, k) => p(1 + (X % 14), 1, k), r, ['#7a9a3c', '#6b4226'], 8);
    },
    webstuhl(p, r) {
      STOFF.bretter(p, r, '#c9b28a');
      p(1, 1, '#6b4226', 14, 2);
      p(1, 1, '#6b4226', 2, 15);
      p(13, 1, '#6b4226', 2, 15);
      for (let X = 3; X < 13; X += 2) p(X, 3, '#f2f2ee', 1, 10);
      p(3, 8, '#b0302a', 10, 2);
      p(3, 11, '#36409f', 10, 2);
    },
    steinsaege(p, r) {
      p(0, 7, '#8a8683', 16, 9);
      p(0, 7, '#aaa6a2', 16, 1);
      p(0, 12, '#6a6664', 16, 1);
      for (let i = 0; i < 5; i++) p(4 + i, 6 - i, '#d8dcdc', 8 - i * 2 + (i ? 1 : 0), 1);
      p(7, 3, '#8f9396', 2, 4);
    },
    raeucherofen(p, r) {
      STOFF.stamm(p, r, '#5a4632');
      p(2, 1, '#4a4745', 12, 4);
      p(3, 2, '#2a2624', 10, 1);
      p(3, 7, '#2a2624', 10, 7);
      p(4, 11, '#e0601a', 8, 3);
      p(6, 9, '#ffc04a', 3, 4);
    },
    schmelzofen(p, r) {
      voll(p, '#5c5a5e');
      rand(p, '#8c8a90', '#3a383c');
      p(2, 2, '#3a383c', 12, 3);
      for (const X of [3, 6, 9, 12]) p(X, 2, '#7c7a80', 1, 3);
      p(3, 7, '#1c1a1c', 10, 7);
      p(4, 10, '#ff8a1f', 8, 4);
      p(5, 11, '#ffe27a', 5, 2);
    },
    kartentisch(p, r) {
      STOFF.bretter(p, r, '#5e4028');
      p(0, 0, '#3a2414', 16, 4);
      p(2, 0, '#f0e6c8', 11, 3);
      p(4, 1, '#4f8a30', 3, 1);
      p(8, 1, '#3f8fd0', 4, 1);
      p(3, 7, '#3a2414', 4, 6);
      p(9, 7, '#3a2414', 4, 6);
    },
    schmiedetisch(p, r) {
      STOFF.bretter(p, r, '#4a3024');
      p(0, 0, '#3a3a48', 16, 5);
      p(0, 0, '#5c5c70', 16, 1);
      p(3, 2, '#8f7f88', 5, 1);
      p(2, 7, '#24242c', 5, 7);
      p(9, 7, '#24242c', 5, 7);
      p(3, 8, '#8f7f88', 3, 1);
    },
    lesepult(p, r, c) {
      p(3, 13, c, 10, 3);
      p(6, 6, ton(c, -0.15), 4, 8);
      for (let i = 0; i < 4; i++) p(2 + i * 3, 6 - i, c, 4, 2);
      p(3, 3, '#f4eddc', 5, 2);
      p(8, 2, '#e0d4b4', 4, 2);
      p(3, 15, ton(c, -0.4), 10, 1);
    },
    kessel(p) {
      p(0, 2, '#3e3e42', 16, 11);
      p(0, 2, '#5e5e64', 16, 2);
      p(2, 3, '#26262a', 12, 2);
      p(0, 13, '#3e3e42', 3, 3);
      p(13, 13, '#3e3e42', 3, 3);
      p(1, 5, '#4e4e54', 2, 7);
      p(3, 3, '#3f76c4', 10, 1);
    },
    bienenstock(p, r) {
      STOFF.bretter(p, r, '#b8904e');
      for (const y of [4, 10]) p(0, y, '#8a6632', 16, 1);
      p(4, 7, '#2a1c0c', 8, 2);
      p(5, 9, '#f0a52c', 1, 3);
      p(9, 9, '#f0a52c', 2, 2);
    },
    bienennest(p, r, c) {
      voll(p, c);
      for (let y = 0; y < 16; y += 3) p(0, y, ton(c, y % 2 ? -0.18 : 0.16), 16, 2);
      p(5, 6, '#4a2f14', 6, 5);
      p(6, 7, '#2a1c0c', 4, 3);
    },
    wabenblock(p, r, c) {
      voll(p, ton(c, -0.25));
      for (let y = 0; y < 16; y += 5)
        for (let x = (y % 2) * 3 - 1; x < 16; x += 6) {
          p(x, y, ton(c, 0.2), 4, 4);
          p(x + 1, y + 1, c, 3, 3);
        }
    },
    ruestung(p, r, c) {
      p(3, 14, '#8f8a86', 10, 2);
      p(3, 14, '#b0aaa6', 10, 1);
      p(7, 4, c, 2, 10);
      p(3, 5, c, 10, 2);
      p(6, 0, c, 4, 4);
      p(6, 0, ton(c, 0.2), 4, 1);
      p(4, 10, ton(c, -0.2), 8, 1);
    },
    azalee(p, r, c, x, b) {
      p(7, 9, '#6b4a2a', 2, 7);
      speck((X, Y, k, a, h) => p(X, Y % 9, k, a, h), r, ['#6f9a3a', '#557a2a', '#8ab84c'], 40, 3);
      if (b)
        for (const [X, Y] of [[2, 2], [6, 5], [10, 1], [12, 6], [4, 7]]) {
          p(X, Y, '#c86ad0', 2, 2);
          p(X, Y, '#f0a8f4');
        }
    },
    bluehlaub(p, r, c) {
      STOFF.laub(p, r, '#6f9a3a');
      for (let i = 0; i < 9; i++) {
        const X = (r() * 14) | 0, Y = (r() * 14) | 0;
        p(X, Y, c, 2, 2);
        p(X, Y, ton(c, 0.45));
      }
    },
    kreischer(p, r, c) {
      p(0, 8, '#0a2c36', 16, 8);
      speck((X, Y, k, a) => p(X, 9 + (Y % 7), k, a, 1), r, ['#0f4a56', '#1fa3a8'], 12, 2);
      for (const X of [1, 5, 9, 13]) p(X, 5, c, 2, 4);
      p(2, 9, '#04141a', 12, 2);
      p(4, 9, '#1fa3a8', 8, 1);
    },
    katalysator(p, r, c) {
      STOFF.sculk(p, r, '#0f3038');
      for (const [X, Y] of [[2, 2], [9, 1], [5, 8], [11, 10]]) {
        p(X, Y, '#d8d8b8', 3, 2);
        p(X + 1, Y + 2, '#d8d8b8', 1, 2);
      }
    },
    tiefverst(p, r, c) {
      slate(p, r);
      rand(p, '#6a6c78', '#26272e');
      for (const X of [3, 8, 12]) p(X, 1, '#22c0c8', 1, 14);
      p(5, 5, '#0d2a33', 2, 6);
    },
    knarzherz(p, r, c) {
      STOFF.stamm(p, r, '#58504c');
      p(4, 4, '#2c2624', 8, 8);
      p(5, 5, c, 6, 6);
      p(6, 6, ton(c, 0.5), 3, 3);
      p(3, 7, c, 10, 1);
      p(7, 3, c, 1, 10);
    },
    chorus(p, r, c) {
      p(4, 0, c, 8, 16);
      p(4, 0, ton(c, 0.25), 2, 16);
      p(11, 0, ton(c, -0.3), 1, 16);
      for (const y of [2, 8, 13]) {
        p(3, y, ton(c, -0.2), 10, 2);
        p(6, y, ton(c, 0.35), 2, 1);
      }
    },
    chorusbluete(p, r, c) {
      p(6, 11, '#6a4a6e', 4, 5);
      p(2, 2, c, 12, 10);
      p(3, 1, ton(c, 0.4), 10, 3);
      p(2, 9, ton(c, -0.35), 12, 3);
      for (const X of [4, 8, 11]) p(X, 5, ton(c, 0.6), 1, 3);
    },
    drachenei(p, r, c) {
      for (const [X, Y, w] of [[6, 1, 4], [5, 3, 6], [4, 5, 8], [3, 8, 10], [3, 11, 10], [4, 14, 8]]) p(X, Y, c, w, 3);
      for (const [X, Y] of [[6, 4], [9, 6], [5, 9], [10, 11], [7, 13]]) {
        p(X, Y, '#5a2a7a', 2, 1);
        p(X, Y - 1, '#b06ae0');
      }
    },
    acker(p, r, c) {
      earth(p, r);
      p(0, 0, ton(c, -0.15), 16, 4);
      for (let X = 0; X < 16; X += 4) {
        p(X, 0, ton(c, 0.2), 2, 2);
        p(X + 2, 1, ton(c, -0.4), 2, 2);
      }
    },
    kupferfackel(p) {
      fackel(p, '#3fae5c', '#7be08a', '#e8ffe0');
    },
    kopf_(p, r, c, x, a) {
      p(4, 8, c, 8, 8);
      p(4, 8, ton(c, 0.2), 8, 1);
      p(11, 8, ton(c, -0.25), 1, 8);
      const d = '#141014';
      if (a === 'creeperkopf') {
        p(5, 10, d, 2, 2);
        p(9, 10, d, 2, 2);
        p(7, 12, d, 2, 2);
        p(6, 13, d, 4, 2);
      } else if (a === 'drachenkopf') {
        p(2, 10, c, 12, 5);
        p(3, 6, '#7a7a80', 2, 3);
        p(9, 6, '#7a7a80', 2, 3);
        p(10, 10, '#e07aff', 2, 1);
        p(2, 13, '#3a3840', 7, 1);
      } else if (a === 'piglinkopf') {
        p(3, 10, ton(c, -0.15), 2, 4);
        p(12, 10, ton(c, -0.15), 1, 4);
        p(6, 12, ton(c, -0.2), 4, 3);
        p(5, 11, d);
        p(10, 11, d);
      } else {
        p(5, 11, d, 2, 2);
        p(9, 11, d, 2, 2);
        p(6, 14, d, 4, 1);
      }
    },
    rahmen(p, r, c, x, _, q) {
      p(0, 3, '#d8d8a0', 16, 13);
      speck((X, Y, k, a, h) => p(X, 6 + (Y % 9), k, a, h), r, ['#c4c488', '#e8e8b8'], 14, 2);
      p(0, 3, '#3f8a72', 16, 4);
      p(0, 3, '#62b096', 16, 1);
      if (q.an) {
        p(4, 0, '#1c6a50', 8, 5);
        p(5, 0, '#3fcf9a', 6, 4);
        p(7, 1, '#0c2a20', 2, 2);
      } else p(5, 3, '#1c3a30', 6, 2);
    },
    endportal(p, r) {
      voll(p, '#050a14');
      for (let i = 0; i < 22; i++)
        p((r() * 16) | 0, (r() * 16) | 0, ['#3fcf9a', '#8ff5ea', '#5f6ae0', '#ffffff'][(r() * 4) | 0]);
    },
    transit(p, r) {
      voll(p, '#0a0414');
      for (let i = 0; i < 22; i++)
        p((r() * 16) | 0, (r() * 16) | 0, ['#b06ae0', '#e8c0ff', '#5f6ae0', '#ffffff'][(r() * 4) | 0]);
      p(7, 0, '#e8c0ff', 2, 16);
    },
    offen(p, r, c) {
      const d = ton(c, -0.3);
      p(1, 0, c, 3, 16);
      p(1, 0, ton(c, 0.2), 1, 16);
      p(3, 0, d, 1, 16);
    },
    pflanze(p, r, c, x, f) {
      const s = {
        a: c, b: ton(c, -0.26), c: ton(c, 0.35), s: '#4f8a30', t: '#34611f', w: '#e8dfc8', y: '#f6d86a', n: '#6b4a2a',
      };
      if (f === 'gras')
        for (let X = 1; X < 15; X++) {
          const h = 4 + ((r() * 9) | 0);
          if (r() < 0.8) p(X, 16 - h, [c, s.b, ton(c, 0.14)][(r() * 3) | 0], 1, h);
        }
      else if (f === 'rohr')
        for (const X of [2, 7, 12]) {
          p(X, 0, c, 2, 16);
          p(X, 0, s.c, 1, 16);
          for (let y = X % 5; y < 16; y += 5) p(X, y, s.b, 2, 1);
          p(X + 2, (X % 7) + 3, s.b, 1, 3);
        }
      else if (f === 'halm')
        for (const X of [1, 4, 8, 11, 14]) {
          const h = c === '#dcb84a' ? 14 : 7 + ((r() * 3) | 0);
          p(X, 16 - h, ton(c, -0.1), 1, h);
          if (h > 12) (p(X - 1, 3 + (X % 3), c, 2, 5), p(X, 3 + (X % 3), s.c, 1, 4));
        }
      else if (f === 'flechte')
        for (let i = 0; i < 14; i++)
          p((r() * 14) | 0, (r() * 13) | 0, [c, s.b, s.c][(r() * 3) | 0], 2, 1 + ((r() * 2) | 0));
      else if (f === 'zapfen')
        for (let y = 0; y < 16; y++) {
          const Y = c === '#b8dcf8' ? 15 - y : y, w = 1 + (Y >> 1);
          p(8 - (w >> 1), y, c, w, 1);
          p(8 - (w >> 1), y, s.c);
          p(8 - (w >> 1) + w - 1, y, s.b);
        }
      else if (f === 'knospe')
        for (const [X, h] of [[3, 7], [7, 13], [11, 9]])
          for (let y = 0; y < h; y++) {
            const w = y < 2 ? 1 : 3;
            p(X + (w < 2 ? 1 : 0), 16 - h + y, c, w, 1);
            p(X + (w < 2 ? 1 : 0), 16 - h + y, s.c);
            if (w > 2) p(X + 2, 16 - h + y, s.b);
          }
      else if (f === 'ranke')
        for (const X of [4, 10]) {
          p(X, 0, '#4f8a30', 1, X === 4 ? 14 : 10);
          for (let y = 2; y < 12; y += 4) {
            p(X - 1, y, '#6aa83e', 3, 1);
            p(X + 1, y + 1, c, 2, 2);
            p(X + 1, y + 1, '#ffe9a8');
          }
        }
      else if (f === 'flach') {
        p(1, 14, c, 14, 2);
        p(1, 14, s.c, 14, 1);
        p(11, 12, '#f2a8c8', 3, 2);
      } else if (f === 'faecher')
        for (let i = 0; i < 7; i++) {
          const X = 1 + i * 2, h = 5 + (i % 3) * 3 + (i > 1 && i < 5 ? 3 : 0);
          p(X, 16 - h, [c, s.b, s.c][i % 3], 1, h);
          p(X + 1, 16 - h + 2, c, 1, 2);
        }
      else karte(p, BLUME[f] || BLUME.bluete, s);
    },
  };
  function dach(p, c) {
    voll(p, c);
    for (let y = 0; y < 16; y += 4)
      for (let x = ((y >> 2) % 2) * -2; x < 16; x += 4) {
        p(x, y, ton(c, 0.14), 4, 1);
        p(x + 3, y, ton(c, -0.3), 1, 4);
        p(x, y + 3, ton(c, -0.42), 4, 1);
      }
  }

  /* Kleine Bilder als Zeichen: jede Zeile ein Wort, jedes Zeichen eine Farbe. Unten mittig, m = Pixel vom unteren Rand.
     */
  function karte(p, z, f, m = 0) {
    const l = z.split(' '), x0 = Math.round((16 - l[0].length) / 2), y0 = 16 - l.length - m;
    l.forEach((s, y) =>
      [...s].forEach((k, x) => {
        if (k !== '.') p(x0 + x, y0 + y, f[k]);
      })
    );
  }
  const SETZ = '...aca... ..acaab.. .acabaab. .aabcaab. ..babab.. ...anb... ....n.... ....n.... ....n....';
  const BLUME = {
    bluete: '.aca. aabaa .aya. ..s.. .ts.. ..st. ..s.. ..s..',
    tulpe: 'a.a.a acaba acaba .aba. ..s.. t.s.t .tst. ..s..',
    glocke: '..ss. .s..a a.s.c cas.. a.sa. ..sc. t.s.. .ts.. ..s..',
    kugel: '.aca. acaab aabaa abaab .bab. ..s.. ..s.. .ts.. ..s..',
    stern: '.a.a. aacaa .cyc. aacaa .a.a. ..s.. .ts.. ..s..',
    gross:
      '.a.aa.a. aaccccaa .acnnca. aacnncaa .aaccaa. a..ss..a ...s.... .tts.... ...stt.. ...s.... ...s.... ...s....',
    rispe: '...a... ..aca.. a..b..a ca.a.ac .b.s.b. .s.s.s. ..sss.. ...s... ...s...',
    strauch: '...tt..... .tstast... tsacsssat. ssaasstaac tsstacsaas .tssaasst. ..ttsstt.. ....n..... ....n.....',
    farn: '....c.... ...aca... c...a...c .aa.a.aa. ..aaaaa.. a...a...a .aaabaaa. ...aba... .aa.b.aa. ....b....',
    ast: 'a...a...a .a..a..a. ..a.aa.a. a..aa.a.. .aa.aa... ...aaa... ....a.... ....a....',
    pilz: '..aaaa.. .aacaaa. aaaaacaa acaaaaab .bb..bb. ...ww... ...ww... ...ww...',
  };
  /* Gegenstände: a Farbe, b dunkler, c heller, d ganz dunkel, h Holz, w weiß */
  const DING = {
    brocken:
      '...dddd... ..daaaad.. .dacaaabd. .daaabaad. daacaaaabd dabaaacabd dbaaabaabd .dbbaaabd. ..ddbbdd.. ....dd....',
    barren: '....ddddd ...dcccad ..dcccaad .dcccaabd dcccaaabd daaaaabd. dbbbbbd.. ddddddd..',
    juwel: '...dddd... ..dcccad.. .dccaaabd. dcccaaaabd dcaaaaabbd .dcaaabbd. ..dcaabd.. ...dabd... ....dd....',
    staub: '....c.... ...aac... ..acaab.. .aabacaa. acaaabaab aabacaabb .bbbabbb.',
    stock: '.......dd ......dad .....dad. ....dad.. ...dad... ..dad.... .dad..... dad...... dd.......',
    faden: '..aa....a .a..a..a. .a...aa.. ..a....a. ...aaa..a ..a...aa. .a.....a. a..aaa...',
    leder: '.dd...dd. daadddaad .daacaad. ..daaaad. .daaaabd. daacaaabd dabdddaad .d.....d.',
    feder: '.......aa .....aaca ....aacab ...aacab. ..aacab.. ..acab... .dbbb.... .d....... d........',
    knochen: '.......aa. .......aca .....aaaab ....acab.. ...acab... ..acab.... aaaab..... aca....... .ab.......',
    ball: '..dddd.. .daaaad. daccaabd dacaaabd daaaaabd dabaabbd .dbbbbd. ..dddd..',
    stern: '....a.... ....a.... ...aca... ..aacaa.. aaccwccaa ..aacaa.. ...aca... ....a.... ....a....',
    blatt: 'aaaaaaa. acccccaa abbbbbca accccca. abbbbbca accccca. abbbca.. aaaaaa..',
    buch: '.ddddddd. daaaaaad. daccccad. daaaaaad. daccccad. daaaaaad. dwwwwwwd. ddddddddd',
    samen: '...a..... ..aba..a. ...b..aba .a.....b. aba..a... .b..aba.. .....b...',
    aehre: '......aa. .....aca. ....aca.a ...acaaca ..haacaa. ..hhaa... .hh.a.... hh....... h........',
    wabe: '..dddd.. .daaaad. dacddcad dadccdad dadccdad dacddcad .daaaad. ..dddd..',
    fleisch: '...ddddd.. .ddaaaaad. daacccaaad dacwwcaabd daacccaabd .daaaabbd. ..dbbbbd.. ...dddd...',
    fisch: '....ddd..d ..ddaaaddd .daaaacaad dawaaacaab .daaaacaad ..ddaaaddd ....ddd..d',
    apfel: '....h.... ....hss.. .ddahadd. daacaaaad dacaaaaad daaaaaabd daaaaaabd .dabaabd. ..dd.dd..',
    beere: '...ss.... ..s..ss.. .aa..s.aa aacb..aac abbb..abb .aa.aa.a. ...aacb.. ....bb...',
    scheibe: 'dd....... dadd..... daaadd... dadaaadd. daaaadaad dbdaaaaad .sbbbbbs. ..sssss..',
    brot: '......ddd ....ddaad ..ddacaad .dacaacad dacaacabd daacaabd. daaabbd.. .dddd....',
    suppe: '..caac... .aacaaac. ddddddddd dhhhhhhhd .dhhhhhd. ..dhhhd.. ...ddd...',
    kuchen: '..cccccc. .caaaaaac caaaaaaac dhhhhhhhd .dhhhhhd. ..ddddd..',
    eimer: '.dddddddd. dwwwwwwwwd daaaaaaaad dbbbbbbbbd dcwwwwwwbd .dcwwwwbd. .dcwwwwbd. .dcwwwwbd. ..dddddd..',
    auge: '..dddd.. .daccad. dacaaabd dcaddaad daaddabd dbaaaabd .dbbbbd. ..dddd..',
    flasche: '...hh... ...ww... ..dwwd.. .dwaawd. dwaaaawd dwacaawd dwaaaawd .dwwwwd. ..dddd..',
    ruebe_: '......s.s .....sss. ....dass. ...dcaad. ..dcaaad. .dcaaad.. dcaaad... daadd.... .dd......',
  };
  /* Werkzeug: Stiel und Kopf je Stufe */
  const STF = [
      null, ['#a06a3a', '#d09c63'], ['#8f8a86', '#c4bfba'], ['#d8966a', '#fbe0cb'], ['#3fcfc6', '#c9fffa'],
      ['#4c4348', '#8f7f88'],
    ],
    RSTF = [
      null, ['#8f5a30', '#b87a48'], ['#c86c48', '#f0a07c'], ['#cfcfcf', '#ffffff'], ['#4fd8d0', '#c9fffa'],
      ['#4c4348', '#8f7f88'],
    ];
  const KOPF = {
    pick: [[[4, 2, 7, 2], [10, 3, 3, 2], [12, 5, 2, 6], [3, 3, 2, 1]], [[5, 2, 5, 1], [13, 6, 1, 3]]],
    axt: [[[8, 2, 4, 2], [7, 3, 5, 4], [11, 5, 3, 3], [6, 4, 2, 3]], [[8, 2, 3, 1], [6, 4, 1, 2]]],
    schaufel: [[[10, 2, 4, 4], [9, 3, 4, 4]], [[11, 2, 2, 1], [13, 3, 1, 2]]],
  };
  function werkzeug(k, s) {
    const [a, b] = (k === 'ruest' ? RSTF : STF)[s];
    return paint(7, p => {
      if (k === 'ruest') {
        karte(
          p,
          'dd......dd dcad..dabd dcaaddaabd daccaaaabd .dacaaabd. .daaaaabd. .dacaaabd. .daaaaabd. .dbbbbbbd. ..dddddd..',
          { a, b: ton(a, -0.25), c: b, d: ton(a, -0.6) },
          3
        );
        return;
      }
      if (k === 'schwert') {
        for (let i = 0; i < 9; i++) {
          p(5 + i, 10 - i, a, 2, 1);
          p(5 + i, 9 - i, b);
        }
        p(13, 1, b);
        p(3, 8, '#6b4226', 1, 2);
        p(4, 9, '#8f6034', 2, 2);
        p(5, 11, '#6b4226', 2, 1);
        p(3, 12, '#8f6034', 2, 1);
        p(2, 13, '#6b4226', 2, 1);
        p(1, 14, '#8f6034', 2, 1);
        return;
      }
      for (let i = 0; i < 9; i++) (p(3 + i, 13 - i, '#8f6034', 1, 2), p(4 + i, 13 - i, '#6b4226'));
      KOPF[k][0].forEach(q => p(q[0], q[1], a, q[2], q[3]));
      KOPF[k][1].forEach(q => p(q[0], q[1], b, q[2], q[3]));
    });
  }

  /* ---------- Bilder holen ---------- */
  const bilder = [],
    dunkler = [],
    adressen = [],
    wzB = {};
  function malen(n) {
    if (n < 13) return paint(...ALT[n]);
    const q = B[n], [k, ...a] = q.t;
    if (q.item)
      return paint(n, p =>
        karte(
          p,
          DING[k],
          {
            a: a[0], b: ton(a[0], -0.25), c: ton(a[0], 0.4), d: ton(a[0], -0.6), h: '#8f6034', s: '#4f8a30',
            w: '#ffffff',
          },
          Math.floor((16 - DING[k].split(' ').length) / 2)
        )
      );
    const [art, extra] = k.split('+');
    return paint(n * 7 + 3, (p, r, x) => {
      (q.an && (art === 'tuer' || art === 'eisentuer') ? STOFF.offen : STOFF[art])(p, r, a[0] || q.c, x, a[1], q);
      x.setTransform(1, 0, 0, 1, 0, 0);
      if (extra === 'moos') speck(p, r, ['#5f7a2e', '#7a9a3c', '#4a6322'], 20, 3);
      if (extra === 'riss')
        for (const [X, Y, w, h] of [
          [3, 1, 1, 4], [4, 5, 3, 1], [7, 5, 1, 4], [11, 8, 1, 5], [8, 9, 3, 1], [1, 11, 4, 1],
        ])
          p(X, Y, '#00000066', w, h);
      if (extra === 'licht') {
        for (const X of [3, 10]) p(X, 5, '#ffe27a', 3, 3);
        p(3, 10, '#ffe27a', 10, 3);
        p(5, 10, '#de7f1e', 2, 1);
        p(9, 12, '#de7f1e', 2, 1);
      }
      if (extra === 'wein')
        for (const [X, Y, h] of [[3, 2, 4], [9, 1, 6], [12, 8, 5], [5, 9, 4]]) {
          p(X, Y, '#8a3cff', 1, h);
          p(X, Y + h - 1, '#d9b0ff');
        }
    });
  }
  const tex = n => bilder[n] || (bilder[n] = malen(n));
  /* Dieselbe Fläche als Höhlenwand dahinter, a: wie dunkel */
  const schatten = (c, k, a) => {
      const q = document.createElement('canvas');
      q.width = q.height = 16;
      const x = q.getContext('2d');
      x.drawImage(c, 0, 0);
      x.fillStyle = `rgba(${k},${a})`;
      x.fillRect(0, 0, 16, 16);
      return q;
    },
    wand = n => dunkler[n] || (dunkler[n] = schatten(tex(n), '14,7,10', 0.62));
  const url = n => adressen[n] || (adressen[n] = tex(n).toDataURL()),
    wzUrl = (k, s) => wzB[k + s] || (wzB[k + s] = werkzeug(k, s).toDataURL());
  /* Die Seite selbst benutzt fünf der Blöcke als Hintergrund */
  function start() {
    const r = document.documentElement.style,
      d = (n, a) => schatten(tex(n), '18,9,4', a).toDataURL();
    r.setProperty('--t-earth', `url(${d(2, 0.5)})`);
    r.setProperty('--t-stone', `url(${url(3)})`);
    r.setProperty('--t-slate', `url(${d(4, 0.42)})`);
    r.setProperty('--t-plank', `url(${url(7)})`);
    r.setProperty('--t-turf', `url(${url(1)})`);
  }

  /* ---------- Figuren ---------- */
  const leer = (n = 64) => {
    const c = document.createElement('canvas');
    c.width = c.height = n;
    const x = c.getContext('2d');
    return [
      c,
      (X, Y, W, H, k) => {
        x.fillStyle = k;
        x.fillRect(X, Y, W, H);
      },
    ];
  };
  /* Eigene Standardfigur im üblichen 64×64-Skin-Raster (Seite, Vorderseite, Seite, Rücken) */
  function own(a = '#e8a52a', b = '#cf8e1c', d = '#b97c14') {
    const [c, f] = leer();
    f(8, 0, 8, 8, '#d8402f');
    f(0, 8, 24, 8, '#e0a077');
    f(24, 8, 8, 8, '#6b3a1c');
    f(0, 8, 32, 3, '#d8402f');
    f(0, 10, 32, 1, '#f4ead8');
    f(0, 11, 5, 4, '#6b3a1c');
    f(19, 11, 5, 4, '#6b3a1c');
    f(3, 12, 1, 2, '#c98558');
    f(9, 12, 2, 1, '#fff');
    f(13, 12, 2, 1, '#fff');
    f(10, 12, 1, 1, '#2b1a10');
    f(13, 12, 1, 1, '#2b1a10');
    f(11, 14, 2, 1, '#a8583c');
    f(16, 16, 24, 16, a);
    f(16, 16, 24, 6, '#1fa093');
    f(22, 22, 2, 3, '#1fa093');
    f(23, 25, 2, 7, d);
    f(16, 30, 24, 1, '#6b4226');
    f(23, 30, 2, 1, '#ffe08a');
    f(16, 22, 4, 8, b);
    for (const [X, Y] of [[40, 20], [32, 52]]) {
      f(X, Y - 4, 16, 16, a);
      f(X, Y + 8, 16, 1, d);
      f(X, Y + 9, 16, 3, '#e0a077');
    }
    for (const [X, Y] of [[0, 20], [16, 52]]) {
      f(X, Y, 16, 12, '#3d4a6b');
      f(X, Y + 9, 16, 3, '#4a2c18');
    }
    return c;
  }
  /* Die beiden Skins von Justus als PNG im Text, so braucht es keine Bilddatei. Laden sie nicht, gilt die gemalte Figur */
  const SKINS = {
    justus: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAMAAACdt4HsAAACNFBMVEUAAAAAAAD/////AAD6/P44OjhBQUH5+vw8Qj7LzMtERV1PUG3l5eU/Q0I9QD5dZF9ISkm/bIA/Pz88Pjw8QD1BREItLCwiIiKCrLajYFxFRUUyNDRoamk9Qj9CRkRERFw8PDzBsqwuLi4oKClFR1s/RkFbXXc0NDTgq6s6OjpBQkIsjM9VWlYmaZjr2tZGSkhAQEAiIiNdYF5YdVo+Pj4kGxc1OjZmZ2fY19c/QkFFR0Y5Ok0oKSgnHRkxMTHMrIDn5+dlZopETEc1ODZ0n6zkp4JHSUjJqHzg398uMjA+REA4PjpcXFzUoaFERkRDRUQsLC3juB1OVFBISkhSVVMpKCg5OjpCSEQ+QkA4PDoxMjJaWnpPT2xazyw6PDw1NTVWXllPT08wMDBFR1o6O077/f89Pj4zMzNTW1VZYFw4ODhKTErbxcA3PDgsLS1aW3tQUlFUWFY8RD9YXFktLS09PT1PUGxERVw3NzdBRkPt7e3PLCxzpa5YX1o6QDxESEVARkJFRlsjIiJQUmhJS0o5O00oKCj5+fstLC1QUWhNVE/VtIlFSEZeXl4mJib5+/1ESkaCm6Y/RkIsLCxbXXZdYl81NjZdZmAyMjI5OU0tLSxkZ2Q6Pjyfj1AjIyJWXFhAQkE/REKRg0o1NDRAQEFQUmkiIyI6PDtERERXYVlIqSI/QEA4OzkwMTFCQkI0OjU5Ok41PDcsLSxaW3pISUioIyNBSENlZong6/85QDtCSkQ6Qjw9a0j5AAAAvHRSTlMAQEBA/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////5a+gfYAAATLSURBVHjatZaNf1JVGMdvmeWQqMUIepmstmiRrdUS2dRQN+0GjiKTDV1R4TDXmDaPezFtw+x63dBIipKuvZgTK7qRVpr+cz3nnPsO7DL26ffhvpzDeb73ee495zkPw0h6TZIXFE12v82sVDJAiAr9tliyrWHA7/n+aD75Y7RiwGKAYQKL5oBni3lb/nXvgw17MDaW7x+L7RcqRwTIzxSQF57w2pP7f6oyJBCox4Ni/9dHP37L291wCMn+YwtHX7b1rtiwlkqlUqWRtvNLE5UGBysIur6kYzYUc7zoSxbbYrMt4WBLdMNv2YzdEQvZbDv7NvxR6uzsLGFXFgOKU4MAkBtMam/x7vysb9KxaZt9ctumoC9zZy4z9E927fXJtY5QS5ABgsEFfU/vnXCwd7fXfn77lei7V7Y/GZt7Y04Q+mKZvvns7LAvhQOufAWaRl9wKLM36bNtPHE5M3/5xGZ7i8MuCNngM97wR95W+xnTr5AVLjpiWVvmw80PdQ5+980PtslkKFX8a11r2/C/tlDqU8NDK90Ziu60t2bP2N47duqXw4c3nlon3A0Pt118OBXMRsN/hrJ1zQUEYlnWL7cncAfi6QUk9/NwvwtUAcAjWavVrwJxj2Q/oQJQLQAyAibQwgIFFLQeLAPgkR+kGQgA6AR73gxAok2PJpATqTo5Pr7QdVLTgW4gnXheB0gvjSbKln3OfYijGJera9zlQnIMBRqJrIIOMOXkps55bnssR45YnNcOjBCfn3INdLmk1xjBvwh9roLUAKZv3pxOL32VWL9jx/qRAwAg41wDkgPEmgLelCC8HrBlenrL5+l0GnvgHhlxUystgIjcctSBCR0gjiW+L0mMUx9dPc09UtyRTyLvRJ5HnEEGgEQQxTidPj3NjzVLsyjyd+TXyAtIO06EWz0A/hGxOfwjh9DcQ52lMSAtQKwEsKxIFFcBuq8IR1yNFQ9TARfYCyzb1OQnghVFvzoGFOSlQN49BcQxIK4DXLVetYIoAG4qvoK0HnYZRK3vXcMcYg+xeCmrHpCZWCdgzT3qomBZZlUCc78mQ9TIPHUDloHUJqwyBEkz5PwIHF3M8bpC4JwMc0OxniFz/Fs4xhnm1WrGVRhOZWXIN9cZZkDyQ2uPGJQjt4WcSRzP6S4m+gJ0Hwhfz4JIp6i+DsWDXE72QL4sIwJ4RR+orJfwyQzwAT4dX8XHfFp6lQ1PIrJY76/PluQDmMbyamSo7cDKQrBaMUJtkxnwM6rLFvIBDQED5FAeJ+fuhhcTTiBKOKRdKFTdlbXykxWtAVitaptfMYDXA4weoP8jBLIaZ/CK5LiO0Q4455xbt/JyXiXS7YkGwfLgrlFzS9lzeymd45zfu2HWS7s6BRQkAKoSSLu0QPAunfAkzk3dujUlbffw5AKPEeDAo8QMMe0MaueqvgpcJ3gAgOsGAlCKPQLgTfMz8SDxWRrXDbhegJjUykACwKOhg6MeaBLK2QdAZYulfLCj42AZdMntvsRxTsh5HE4CpC7AN6eV5FDFA2UT3rNH3ohJGzehJZp+SmPBoa1gdHVBrUkk1wtae7kuqArw0xKVZUlikHbppialrakL9IWFhkDzgRaIKwZaOPirb+tGAA4BJwa4ypmJpYWDKeA/bDbXd0H59OkAAAAASUVORK5CYII=',
    winter: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAMAAACdt4HsAAABQVBMVEUAAACxkHk8Qj4/Q0I9QD5dZF9ISkk8Pjw8QD1BREIyNDRoamk9Qj88PDz+/Nk0NDTgq6tBQkJVWlZyWEdNNTJAQEDd0b1RQDZdYF4kGxc1OjZmZ2c/QkGZdmFfSj0nHRmffGfn5+dETEc1ODZZQzVUOTYuMjA+REA4PjrUoaFERkROVFBSVVNULSg5OjpCSEQ+QkA4PDoxMjI6PDxWXll/UjE9Pj5TW1VZYFzTtY04ODjo3co3PDiZZDtQUlFUWFY8RD+igm1YXFlBRkPt7e3o3byWeWVYX1o6QDxARkJJS0pNVE9pTz5eXl5FSEaHWDVESkY/RkJdYl81NjZdZmDMqXpkZ2Q6Pjyfj1BWXFhAQkE/REKRg0pYLyo6PDtXYVmsjHY4OzldQDwwMTGSXjg1PDdtU0NISUhhNjA5QDs6Qjw2lzucAAAAa3RSTlMA/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////0f/bR8AAAM0SURBVHja3ZZ/Q9MwEIZbrM5fi44JFZEyHAiirQ7dREoHRSgqE6ZTh8qw1Dmr3/8DeEmaNO26rWX6j29Zm4zcs7tLc4kkBfL9Dsj3CyCjNvVIiqvToZ9BYoC20S4rlVq+374T3AaImMPne6tstGpfjCQHhrrAADdOW0rrfuGClFVgq+tw29holTcqa+3MAB8nAW6t9tVCrrb2NTPAnKbXafl9fethYSozAJn0qpV3Duq3lbv9A4iSk9fxTcQAyCTzyQWxcRfhL/pOBFMLAPLP4IoCfArYw2yMN9mvBuakrWMPTvOVl5dXiQc6MdV1Mi3UATRNPZhG4Wul6wwAIWxfmZnPbc/PLN8RQvB95v+o+fdR7u3CifH0ZOFaBfm6LgCSGUKOTEQ8UCZ3jw9fH+/O5rAHvhnmFCVOOoJpg8DgarZN30fK4fPZizcffPrwWdlG0P85cT3/5JeysvkqsDg7iz5DPTbuIbP5Rnm2s/9tfX1yf6L9G+3l313aXG4aqz9WmqleIq80V+p2u0esr2par6dpqhOIfW/bjtNoLC6OBPQCjQMo5MYBQAD1LQgiFcDDAgDRXMlTcfS93kGdPlWWD5uIIW07CvCWbhEteR4YcCPcpndVSw3Aw6JGVC5R2BsIkEFkqAteyHExgCwPBWAV5TEBdgyQOgQ2pGirPbtPCUl8gWVZH4mgGXoAiUzjgYVVrR4RQTPMgRwBkG+ScmBR9QHsWPpc1xnigQAIcxCPvuiI4oAuFQVAwxmgBtFioEajb0FF6kHkkVIi4Fz6qwAt8sgoCFxjAHjidYlbGfKhYSOoahIsaOKEOtycrgWPd3hdVlP+aDLg/CngKqYFDPYA52EMQFFS0wFIPZAkXg8iEzpeDvj7QAQVQA6rgFAP0goqgBtWgSH1QPAgIqgAQhUYUg/YAGFIduE9MoRhnG0nFpH/FMDOCezcwHYiVptHAtgWx7a8dACPqw8gng7wxnJOQLi9Zw4hHeBfhjAyiaQOBGUBROuCZfF+Og8EkUVVrVpslfIcFMUcyLQ8yIMAlhUDuPR4wD1waXlwEwzifb6/F8VzgUPLg8MAXa6jeJ+dB9j5IO7xH6Vw5pHKZBOmAAAAAElFTkSuQmCC',
  };
  /* Macht aus einem geladenen Bild einen Skin für doll(). Alte Skins (64×32) haben nur einen Arm und ein Bein, die
     andere Seite ist ihr Spiegelbild. schmal: drei statt vier Pixel breite Arme, ohne Angabe sagt es der Skin selbst */
  function skinVon(bild, schmal) {
    const f = bild.width / 64, [c] = leer(bild.width), x = c.getContext('2d'), alt = bild.height < bild.width;
    x.drawImage(bild, 0, 0);
    if (alt)
      for (const [u, v, U, V] of [[0, 16, 16, 48], [40, 16, 32, 48]])
        for (const [a, b, w, h, A] of [
          [4, 0, 4, 4, 4], [8, 0, 4, 4, 8], [0, 4, 4, 12, 8], [4, 4, 4, 12, 4], [8, 4, 4, 12, 0], [12, 4, 4, 12, 12],
        ]) {
          x.save();
          x.translate((U + A + w) * f, (V + b) * f);
          x.scale(-1, 1);
          x.drawImage(bild, (u + a) * f, (v + b) * f, w * f, h * f, 0, 0, w * f, h * f);
          x.restore();
        }
    // bei schmalen Armen bleiben je Fläche zwei Spalten übrig: durchsichtig, bei manchen Skins auch ganz schwarz oder weiß
    const rest = [[54, 20, 2, 12], [50, 16, 2, 4], [46, 52, 2, 12], [42, 48, 2, 4]].map(q => x.getImageData(...q.map(n => n * f)).data),
      ganz = z => rest.every(d => d.every((v, i) => i % 4 === 3 || v === z)),
      leerer = !rest[0].some((v, i) => i % 4 === 3 && v);
    c.schmal = schmal === undefined ? !alt && (leerer || ganz(0) || ganz(255)) : !!schmal;
    // die unterste Schicht ist wie im Original nie durchsichtig, nur die leeren Spalten bleiben als Merkmal stehen
    x.globalCompositeOperation = 'destination-over';
    x.fillStyle = '#000';
    for (const q of [[0, 0, 32, 16], [0, 16, c.schmal ? 54 : 56, 16], [16, 48, 32, 16]]) x.fillRect(...q.map(n => n * f));
    x.globalCompositeOperation = 'source-over';
    return c;
  }
  /* Das Gesicht eines Skins von vorn, mit Hut oder Haaren darüber, für die Auswahl */
  function gesicht(v, s) {
    const c = v.getContext('2d'), f = s.width / 64, n = v.width, r = n / 18;
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, n, n);
    c.drawImage(s, 8 * f, 8 * f, 8 * f, 8 * f, r, r, n - 2 * r, n - 2 * r);
    c.drawImage(s, 40 * f, 8 * f, 8 * f, 8 * f, 0, 0, n, n);
  }
  /* HD-Skins (128 bis 2048 Pixel) sind ein Vielfaches davon. halb: dieselbe Haut halb so fein */
  const halbe = new WeakMap(),
    halb = s => {
      let c = halbe.get(s);
      if (!c) {
        [c] = leer(s.width / 2);
        c.getContext('2d').drawImage(s, 0, 0, c.width, c.width);
        c.schmal = s.schmal;
        halbe.set(s, c);
      }
      return c;
    };
  /* Ein Skin, zerlegt in Haut und zweite Schicht, je hell und im Schatten für die Seitenflächen. Auf einem Blatt würde
     am Rand einer Fläche der Nachbar aus der anderen Schicht aufblitzen */
  const HAUTPLATZ = [[0, 0, 32, 16], [0, 16, 56, 16], [16, 48, 32, 16]],
    HUELLPLATZ = [[32, 0, 32, 16], [0, 32, 64, 16], [0, 48, 16, 16], [48, 48, 16, 16]],
    zerlegt = new WeakMap(),
    schichten = s => {
      let l = zerlegt.get(s);
      if (!l) {
        l = [HUELLPLATZ, HAUTPLATZ].map(weg =>
          [0, 1].map(dunkel => {
            const [c, f] = leer(s.width), x = c.getContext('2d');
            x.drawImage(s, 0, 0);
            for (const q of weg) x.clearRect(...q.map(n => (n * s.width) / 64));
            x.globalCompositeOperation = 'source-atop';
            if (dunkel) f(0, 0, s.width, s.width, '#14081048');
            return c;
          })
        );
        zerlegt.set(s, l);
      }
      return l;
    };
  /* Figur aus sechs Quadern, gerade projiziert: Jede Fläche ist ein Parallelogramm, das geht mit transform().
     Füße bei (x,y), k Pixel je Skin-Pixel. flip: schaut nach rechts (1) oder links (-1), arm: Schlag, unter 0 beide
     Arme vor. dreh: Drehung in rad, 0 schaut her. hoch: so weit blickt man von oben darauf. kopf: so weit hebt die
     Figur den Kopf, in rad */
  function doll(c, s, x, y, k, walk = 0, flip = 1, arm = 0, dreh = 0.85 * flip, hoch = 0, kopf = 0) {
    // feiner als der Bildschirm bringt nichts und flimmert
    if (s.width > 64) {
      const m = c.getTransform(), px = k * Math.hypot(m.a, m.b) * 1.4;
      while (s.width > 64 && s.width / 64 > px) s = halb(s);
    }
    const F = s.width / 64, sw = Math.sin(walk) * 0.62, blatt = schichten(s), S = Math.sin(dreh), C = Math.cos(dreh), N = Math.sin(hoch),
      H = Math.cos(hoch), A = s.schmal ? 3 : 4;
    // Skin-Koordinaten (rechts, unten, vorn) auf den Bildschirm, das Dritte ist die Nähe
    const wohin = (X, Y, Z) => {
      const d = Z * C - X * S;
      return [X * C + Z * S, Y * H + d * N, d * H - Y * N];
    };
    /* Mitte oben X, Y, Größe w h d, Platz im Skin u v und für die zweite Schicht a b, r: Winkel, g: Höhe des Gelenks */
    const teil = (X, Y, w, h, d, u, v, a, b, r = 0, g = 0) => {
      const sr = Math.sin(r), cr = Math.cos(r),
        ort = (p, q, z) => wohin(X + p, Y + g + (q - g) * cr - z * sr, (q - g) * sr + z * cr);
      return {
        nah: ort(0, h / 2, 0)[2],
        male() {
          for (const [U, V, e, [L, D]] of [[u, v, 0, blatt[0]], [a, b, h === 8 ? 0.5 : 0.25, blatt[1]]]) {
            const l = -w / 2 - e, R = w / 2 + e, o = -e, m = h + e, z = d / 2 + e;
            for (const [bild, tx, ty, tw, th, p, q, n] of [
              [D, U + d + w, V + d, d, h, [R, o, z], [R, o, -z], [R, m, z]],
              [D, U, V + d, d, h, [l, o, -z], [l, o, z], [l, m, -z]],
              [D, U + 2 * d + w, V + d, w, h, [R, o, -z], [l, o, -z], [R, m, -z]],
              [D, U + d + w, V, w, d, [l, m, z], [R, m, z], [l, m, -z]],
              [L, U + d, V, w, d, [l, o, -z], [R, o, -z], [l, o, z]],
              [L, U + d, V + d, w, h, [l, o, z], [R, o, z], [l, m, z]],
            ]) {
              const P = ort(...p), Q = ort(...q), O = ort(...n),
                ax = (Q[0] - P[0]) / tw, ay = (Q[1] - P[1]) / tw, bx = (O[0] - P[0]) / th, by = (O[1] - P[1]) / th;
              if (ax * by - ay * bx < 0.01) continue; // schaut weg
              c.save();
              c.transform(ax, ay, bx, by, P[0], P[1]);
              c.drawImage(bild, tx * F, ty * F, tw * F, th * F, 0, 0, tw + 0.04, th + 0.04);
              c.restore();
            }
          }
        },
      };
    };
    const vor = arm < 0 ? arm : 0,
      // ein schwingendes Bein rückt in den Körper hinein, sonst klafft an der Hüfte ein Spalt
      huefte = -12 - 2.2 * Math.abs(Math.sin(sw));
    c.save();
    c.imageSmoothingEnabled = false;
    c.translate(x, y);
    c.scale(k, k);
    const nah = (p, q) => p.nah - q.nah;
    [
      // die Beine zuerst, der Körper verdeckt ihre Ansätze
      ...[
        teil(1.95, huefte, 4, 12, 4, 16, 48, 0, 48, -sw),
        teil(-1.95, huefte, 4, 12, 4, 0, 16, 0, 32, sw),
      ].sort(nah),
      ...[
        teil(4 + A / 2, -24, A, 12, 4, 32, 48, 48, 48, sw - vor, 2),
        teil(0, -24, 8, 12, 4, 16, 16, 16, 32),
        teil(0, -32, 8, 8, 8, 0, 0, 32, 0, kopf, 8),
        teil(-4 - A / 2, -24, A, 12, 4, 40, 16, 40, 32, Math.abs(arm) - sw, 2),
      ].sort(nah),
    ].forEach(p => p.male());
    c.restore();
  }
  /* Haut für zweibeinige Monster: Gesicht als Rechtecke [x, y, Breite, Höhe, Farbe] auf der Vorderseite des Kopfs (8
     bis 16) */
  const haeute = {};
  function haut(k, h, s, b, arm, gesicht) {
    if (haeute[k]) return haeute[k];
    const [c, f] = leer(), r = rng(k.length * 77 + 3);
    f(0, 8, 32, 8, h);
    f(16, 16, 24, 16, s);
    for (const [X, Y] of [[40, 20], [32, 52]]) {
      f(X, Y - 4, 16, 16, arm);
    }
    for (const [X, Y] of [[0, 20], [16, 52]]) f(X, Y - 4, 16, 16, b);
    for (let i = 0; i < 60; i++) {
      const X = (r() * 48) | 0, Y = 8 + ((r() * 24) | 0);
      c.getContext('2d').globalAlpha = 0.16;
      f(X, Y, 2, 1, r() < 0.5 ? '#000000' : '#ffffff');
    }
    c.getContext('2d').globalAlpha = 1;
    gesicht.forEach(g => f(...g));
    const x = c.getContext('2d');
    x.clearRect(32, 0, 32, 16);
    x.clearRect(0, 32, 64, 16);
    x.clearRect(0, 52, 16, 12);
    x.clearRect(48, 52, 16, 12);
    return (haeute[k] = c);
  }
  const HAUT = {
    zombie: () =>
      haut('zombie', '#4f8a4a', '#2f8f98', '#36409f', '#4f8a4a', [
        [9, 12, 2, 1, '#111111'], [13, 12, 2, 1, '#111111'], [11, 14, 3, 1, '#2f5a2c'], [40, 20, 12, 4, '#2f8f98'],
        [32, 52, 12, 4, '#2f8f98'],
      ]),
    wuestenzombie: () =>
      haut('wuestenzombie', '#b59a68', '#8a7448', '#6b5a3c', '#b59a68', [
        [9, 12, 2, 1, '#2a1a0a'], [13, 12, 2, 1, '#2a1a0a'], [11, 14, 3, 1, '#7a6238'],
      ]),
    ertrunkener: () =>
      haut('ertrunkener', '#5fa89a', '#3f6a78', '#2f4a5a', '#5fa89a', [
        [9, 12, 2, 1, '#8ff5ea'], [13, 12, 2, 1, '#8ff5ea'], [8, 8, 8, 2, '#3a6a4a'], [11, 14, 3, 1, '#2f5a5c'],
      ]),
    skelett: () =>
      haut('skelett', '#d8d6cc', '#c4c2b8', '#c4c2b8', '#d8d6cc', [
        [9, 11, 2, 2, '#2a2a2a'], [13, 11, 2, 2, '#2a2a2a'], [11, 13, 1, 1, '#55544e'], [9, 15, 6, 1, '#55544e'],
        [20, 22, 8, 1, '#55544e'], [20, 24, 8, 1, '#55544e'], [20, 26, 8, 1, '#55544e'], [20, 28, 8, 1, '#55544e'],
      ]),
    witherskelett: () =>
      haut('witherskelett', '#3a3a3e', '#2c2c30', '#2c2c30', '#3a3a3e', [
        [9, 11, 2, 2, '#0a0a0a'], [13, 11, 2, 2, '#0a0a0a'], [9, 15, 6, 1, '#0a0a0a'], [20, 22, 8, 1, '#101012'],
        [20, 25, 8, 1, '#101012'], [20, 28, 8, 1, '#101012'],
      ]),
    hexe: () =>
      haut('hexe', '#c9a07c', '#4a2a5e', '#3a2048', '#4a2a5e', [
        [0, 8, 24, 2, '#241430'], [9, 12, 2, 1, '#7a35ad'], [13, 12, 2, 1, '#7a35ad'], [11, 12, 1, 3, '#a8785a'],
        [20, 28, 8, 1, '#1f7a3a'],
      ]),
    enderman: () =>
      haut('enderman', '#161418', '#161418', '#161418', '#161418', [
        [8, 11, 3, 1, '#e07aff'], [13, 11, 3, 1, '#e07aff'], [9, 11, 1, 1, '#ffffff'], [14, 11, 1, 1, '#ffffff'],
      ]),
    waechter: () =>
      haut('waechter', '#0d3a44', '#0d2a33', '#0d2a33', '#123f4a', [
        [9, 14, 6, 1, '#22c0c8'], [8, 9, 8, 2, '#0a2028'], [20, 22, 8, 7, '#22c0c8'], [22, 23, 4, 5, '#d9fffa'],
        [40, 28, 12, 2, '#22c0c8'], [32, 60, 12, 2, '#22c0c8'],
      ]),
    dorfbewohner: () =>
      haut('dorfbewohner', '#c9946c', '#6a4a34', '#5a3e2c', '#6a4a34', [
        [9, 12, 2, 1, '#3a8a3a'], [13, 12, 2, 1, '#3a8a3a'], [9, 11, 6, 1, '#5a3a24'], [11, 12, 2, 3, '#a8704c'],
        [20, 26, 8, 1, '#8a6a4c'], [20, 22, 8, 3, '#5a3e2c'],
      ]),
    pluenderer: () =>
      haut('pluenderer', '#959c9a', '#4a5a5c', '#3a4244', '#4a3a34', [
        [9, 12, 2, 1, '#e8f0ee'], [13, 12, 2, 1, '#e8f0ee'], [9, 11, 6, 1, '#3a4040'], [11, 12, 2, 3, '#7a8280'],
        [20, 27, 8, 1, '#2a2020'],
      ]),
    diener: () =>
      haut('diener', '#959c9a', '#2c3a4c', '#26303c', '#1f3a4a', [
        [9, 12, 2, 1, '#e8f0ee'], [13, 12, 2, 1, '#e8f0ee'], [9, 11, 2, 1, '#2a3030'], [13, 11, 2, 1, '#2a3030'],
        [11, 12, 2, 3, '#7a8280'], [23, 20, 2, 10, '#6a7a80'],
      ]),
    streuner: () =>
      haut('streuner', '#c4d0d4', '#7a8a90', '#6a7a80', '#8a9aa0', [
        [9, 11, 2, 2, '#1a2a30'], [13, 11, 2, 2, '#1a2a30'], [9, 15, 6, 1, '#5a6a70'], [0, 8, 24, 2, '#5a6a72'],
        [20, 24, 8, 1, '#5a6a70'], [20, 28, 8, 1, '#5a6a70'],
      ]),
    moorskelett: () =>
      haut('moorskelett', '#b8bc98', '#6a7a48', '#6a7050', '#a8ac88', [
        [9, 11, 2, 2, '#2a3018'], [13, 11, 2, 2, '#2a3018'], [9, 15, 6, 1, '#5a6040'], [0, 8, 24, 2, '#5a7a34'],
        [10, 8, 2, 1, '#d8302a'], [20, 24, 8, 1, '#4a5a30'],
      ]),
    piglin: () =>
      haut('piglin', '#e09a7a', '#6a4228', '#4a3020', '#e09a7a', [
        [9, 11, 1, 1, '#141014'], [14, 11, 1, 1, '#141014'], [10, 12, 4, 3, '#c87a5c'], [10, 14, 1, 1, '#f0e8d4'],
        [13, 14, 1, 1, '#f0e8d4'], [20, 24, 8, 1, '#f2cc44'],
      ]),
    zpiglin: () =>
      haut('zpiglin', '#d08a78', '#5a4a30', '#4a3a28', '#7aa05c', [
        [9, 11, 1, 1, '#ffffff'], [14, 11, 1, 1, '#ffffff'], [10, 12, 4, 3, '#a86a5c'], [8, 8, 3, 4, '#7aa05c'],
        [20, 24, 8, 1, '#d8b43c'], [22, 26, 3, 3, '#e0d8c0'],
      ]),
    knarz: () =>
      haut('knarz', '#7a726c', '#6a625c', '#5a524e', '#6a625c', [
        [9, 10, 2, 2, '#f0902c'], [13, 11, 2, 2, '#f0902c'], [9, 14, 6, 1, '#2c2624'], [20, 21, 1, 10, '#4a423e'],
        [24, 22, 1, 9, '#4a423e'], [27, 20, 1, 11, '#4a423e'], [22, 25, 3, 2, '#f0902c'],
      ]),
    weiss: () => haut('weiss', '#ffffff', '#ffffff', '#ffffff', '#ffffff', []),
  };

  /* Tiere als Rechtecke. q(x,y,b,h,Farbe): x nach vorn, y nach oben, beides in Sechzehnteln eines Blocks, (0,0) sind
     die Füße */
  const beine = (q, s, l, b, h, c) =>
    l.forEach((x, i) => {
      q(x + (i % 2 ? s : -s), 0, b, h, i % 2 ? ton(c, -0.18) : c);
    });
  const TIER = {
    schleim(q, s, e) {
      const j = e.gr ? 0 : 2;
      q(-6, j, 12, 9, '#7b3fc4');
      q(-6, j + 6, 12, 3, '#9b5de5');
      q(-7, j + 2, 1, 4, '#9b5de5');
      q(6, j + 2, 1, 4, '#9b5de5');
      q(-6, j, 12, 2, '#5f2fa3');
      q(-1, j + 4, 2, 3, '#f6e27f');
      q(3, j + 4, 2, 3, '#f6e27f');
    },
    magmawuerfel(q, s, e) {
      const j = e.gr ? 0 : 3;
      q(-7, j, 14, 13, '#3a1410');
      for (let y = 0; y < 3; y++) q(-7, j + 2 + y * 4, 14, 1, '#ff8a1f');
      q(0, j + 7, 3, 3, '#ffe27a');
      q(4, j + 7, 3, 3, '#ffe27a');
    },
    schaf(q, s) {
      beine(q, s, [-5, -3, 3, 5], 2, 6, '#c9b49a');
      q(-7, 5, 14, 9, '#f0f0ee');
      q(-7, 5, 14, 2, '#d4d4d0');
      q(6, 9, 5, 6, '#d8bfa4');
      q(5, 12, 5, 4, '#f0f0ee');
      q(9, 12, 1, 1, '#222222');
    },
    kuh(q, s) {
      beine(q, s, [-6, -4, 4, 6], 2, 7, '#4a3020');
      q(-8, 6, 15, 9, '#5a3a24');
      q(-5, 9, 5, 5, '#ece6da');
      q(3, 7, 3, 4, '#ece6da');
      q(-3, 5, 3, 2, '#e8a0a0');
      q(6, 10, 6, 6, '#5a3a24');
      q(9, 10, 3, 3, '#e0c0b0');
      q(9, 14, 1, 1, '#ffffff');
      q(7, 16, 1, 2, '#d8d2c4');
    },
    schwein(q, s) {
      beine(q, s, [-5, -3, 3, 5], 2, 4, '#d88088');
      q(-7, 3, 13, 8, '#f0a0a8');
      q(-7, 3, 13, 2, '#d88088');
      q(5, 5, 6, 6, '#f0a0a8');
      q(10, 6, 2, 3, '#d87080');
      q(8, 9, 1, 1, '#222222');
    },
    huhn(q, s) {
      beine(q, s * 0.6, [-1, 1], 1, 4, '#e8a03c');
      q(-4, 3, 8, 6, '#f4f4f0');
      q(-5, 6, 2, 3, '#d8d8d4');
      q(2, 7, 3, 5, '#f4f4f0');
      q(5, 9, 2, 1, '#f0a52c');
      q(4, 7, 1, 2, '#d8302a');
      q(4, 10, 1, 1, '#222222');
    },
    hase(q, s, e) {
      const j = e.gr ? 0 : 2;
      q(-4, j, 7, 5, '#b89468');
      q(2, j + 3, 4, 4, '#c4a074');
      q(3, j + 7, 1, 4, '#b89468');
      q(5, j + 7, 1, 4, '#a07c50');
      q(5, j + 5, 1, 1, '#222222');
      q(-5, j + 2, 2, 2, '#f4f0e8');
    },
    fuchs(q, s) {
      beine(q, s, [-4, -2, 2, 4], 1.5, 4, '#3a2a20');
      q(-6, 3, 11, 5, '#e07a2c');
      q(-11, 4, 6, 3, '#e07a2c');
      q(-12, 4, 2, 3, '#f4f0e8');
      q(4, 5, 5, 5, '#e07a2c');
      q(8, 5, 2, 2, '#f4f0e8');
      q(5, 10, 1, 2, '#3a2a20');
      q(7, 10, 1, 2, '#3a2a20');
      q(7, 8, 1, 1, '#222222');
    },
    ziege(q, s) {
      beine(q, s, [-5, -3, 3, 5], 2, 7, '#b8b0a4');
      q(-7, 6, 13, 8, '#e8e4dc');
      q(5, 10, 5, 6, '#e8e4dc');
      q(7, 8, 2, 2, '#d0c8bc');
      q(5, 16, 2, 4, '#7a6a58');
      q(8, 13, 1, 1, '#222222');
    },
    kamel(q, s) {
      beine(q, s, [-7, -5, 5, 7], 2, 13, '#c89a4c');
      q(-9, 12, 17, 8, '#dcae5c');
      q(-4, 20, 7, 4, '#c89a4c');
      q(8, 16, 3, 9, '#dcae5c');
      q(8, 23, 7, 4, '#dcae5c');
      q(12, 25, 1, 1, '#222222');
    },
    panda(q, s) {
      beine(q, s, [-6, -4, 4, 6], 3, 6, '#26262a');
      q(-8, 5, 15, 10, '#f0f0ee');
      q(2, 5, 4, 10, '#26262a');
      q(6, 7, 7, 8, '#f0f0ee');
      q(9, 11, 2, 2, '#26262a');
      q(6, 15, 2, 2, '#26262a');
      q(11, 15, 2, 2, '#26262a');
      q(12, 8, 1, 2, '#26262a');
    },
    frosch(q, s, e) {
      const j = e.gr ? 0 : 2;
      q(-4, j, 8, 4, '#6aa83e');
      q(-4, j, 8, 1, '#d8e0a0');
      q(1, j + 4, 2, 2, '#6aa83e');
      q(2, j + 5, 1, 1, '#222222');
      q(-5, j, 2, 2, '#4f8a30');
    },
    biene(q, s, e, t) {
      const f = Math.sin(t * 40) > 0 ? 3 : 1;
      q(-4, 1, 8, 5, '#f2c53d');
      q(-2, 1, 1, 5, '#3a2a14');
      q(1, 1, 1, 5, '#3a2a14');
      q(3, 3, 1, 2, '#222222');
      q(-5, 3, 1, 1, '#3a2a14');
      q(-2, 6, 4, f, '#ffffffaa');
    },
    fledermaus(q, s, e, t) {
      const f = Math.sin(t * 22) * 3;
      q(-2, 1, 4, 5, '#4a3a34');
      q(-1, 6, 1, 2, '#4a3a34');
      q(1, 6, 1, 2, '#4a3a34');
      q(-7, 3 + f, 5, 2, '#2e2420');
      q(2, 3 + f, 5, 2, '#2e2420');
      q(1, 4, 1, 1, '#f2f2f2');
    },
    pilzkuh(q, s) {
      beine(q, s, [-6, -4, 4, 6], 2, 7, '#8f1f1c');
      q(-8, 6, 15, 9, '#a8262a');
      q(-5, 9, 4, 4, '#e8e0d8');
      q(6, 10, 6, 6, '#a8262a');
      q(9, 10, 3, 3, '#e8e0d8');
      q(9, 14, 1, 1, '#ffffff');
      for (const x of [-5, 1]) {
        q(x, 15, 1, 2, '#e8dfc8');
        q(x - 1, 17, 3, 2, '#d3302a');
      }
    },
    kabeljau(q, s, e, t) {
      const f = Math.sin(t * 12);
      q(-4, 1, 8, 4, '#b8a078');
      q(-4, 1, 8, 1, '#e0d4b4');
      q(-7, 1 + f, 3, 4, '#94805c');
      q(2, 3, 1, 1, '#222222');
      q(-1, 5, 3, 1, '#94805c');
    },
    tintenfisch(q, s, e, t) {
      const f = Math.sin(t * 4);
      q(-4, 6, 8, 8, '#2f4058');
      q(-4, 6, 8, 2, '#45587a');
      q(1, 9, 2, 2, '#e8eef4');
      for (const x of [-4, -1, 2]) q(x + f * 0.6, -1, 1.5, 7, '#26344a');
    },
    wolf(q, s, e) {
      beine(q, s, [-4, -2, 2, 4], 1.5, 5, '#c8c4c0');
      q(-6, 4, 11, 6, '#d8d4d0');
      q(-10, 7, 4, 2, '#c8c4c0');
      q(4, 6, 6, 6, '#e4e0dc');
      q(9, 7, 2, 2, '#4a4440');
      q(5, 12, 1, 2, '#a8a4a0');
      q(8, 12, 1, 2, '#a8a4a0');
      q(8, 9, 1, 1, e.b ? '#ff2a1a' : '#222222');
    },
    eisbaer(q, s, e) {
      beine(q, s, [-8, -5, 5, 8], 3, 7, '#d8dcdc');
      q(-10, 6, 19, 12, '#f2f4f4');
      q(8, 10, 8, 8, '#f2f4f4');
      q(14, 10, 3, 4, '#d0d4d4');
      q(16, 12, 1, 2, '#26262a');
      q(12, 15, 1, 1, '#222222');
      q(9, 18, 2, 2, '#d8dcdc');
    },
    spinne(q, s, e) {
      for (let i = 0; i < 4; i++) {
        const f = Math.sin(e.walk + i * 1.6) * 1.5;
        q(-9 + i * 5 + f, 0, 1.2, 6, '#1c1614');
        q(-9 + i * 5 + f, 5, 3, 1.2, '#1c1614');
      }
      q(-9, 3, 9, 7, '#2e2622');
      q(0, 4, 5, 5, '#3a302a');
      q(4, 4, 4, 4, '#2e2622');
      q(6, 6, 1, 1, '#ff2a1a');
      q(6, 4.5, 1, 1, '#ff2a1a');
      q(4.6, 7, 1, 1, '#ff2a1a');
    },
    creeper(q, s, e) {
      const g = e.zu > 0 && Math.sin(e.zu * 26) > 0 ? '#ffffff' : '#5fae4a', d = g === '#ffffff' ? g : '#478a36';
      beine(q, s, [-3, 3], 3, 5, d);
      q(-3, 5, 6, 12, g);
      q(-4, 17, 8, 8, g);
      q(-3, 12, 2, 3, d);
      q(1, 8, 2, 3, d);
      if (g !== d) {
        q(-1, 21, 2, 2, '#111111');
        q(2, 21, 2, 2, '#111111');
        q(0, 18, 3, 3, '#111111');
      }
    },
    lohe(q, s, e, t) {
      for (let i = 0; i < 4; i++) {
        const a = t * 3 + (i * Math.PI) / 2, x = Math.cos(a) * 7;
        q(x - 1, 1 + (i % 2) * 5 + Math.sin(t * 4 + i) * 1.5, 2, 8, i % 2 ? '#e0901a' : '#f8c03c');
      }
      q(-4, 16, 8, 8, '#f2b02c');
      q(-1, 19, 2, 2, '#3a1a08');
      q(2, 19, 2, 2, '#3a1a08');
      q(-2, 6, 4, 8, '#5a4a4299');
    },
    ghast(q, s, e, t) {
      for (let i = 0; i < 5; i++)
        q(-11 + i * 5 + Math.sin(t * 2 + i) * 0.8, -2 - (i % 3) * 2, 2, 7 + (i % 3) * 2, '#dcdcdc');
      q(-14, 4, 28, 24, '#f0f0f0');
      q(-14, 4, 28, 3, '#dcdcdc');
      if (e.b) {
        q(2, 16, 3, 4, '#d8302a');
        q(9, 16, 3, 4, '#d8302a');
        q(5, 9, 4, 5, '#2a1a1a');
      } else {
        q(2, 17, 4, 1, '#6a6a6a');
        q(8, 17, 4, 1, '#6a6a6a');
        q(5, 11, 4, 1, '#6a6a6a');
      }
    },
    /* Zweite Lieferung */
    pferd(q, s) {
      beine(q, s, [-7, -5, 5, 7], 2, 11, '#6a4426');
      q(-9, 10, 17, 8, '#8a5a34');
      q(-9, 10, 17, 2, '#75492a');
      q(-12, 8, 3, 9, '#2e1e14');
      q(5, 15, 5, 8, '#8a5a34');
      q(4, 16, 2, 9, '#2e1e14');
      q(7, 20, 8, 5, '#8a5a34');
      q(13, 20, 2, 3, '#d8c0a0');
      q(7, 25, 1, 2, '#6a4426');
      q(10, 23, 1, 1, '#141014');
    },
    lama(q, s) {
      beine(q, s, [-5, -3, 3, 5], 2, 9, '#cbb48c');
      q(-7, 8, 13, 10, '#e4d2ac');
      q(-7, 8, 13, 2, '#c4ae84');
      q(-6, 13, 9, 5, '#b0302a');
      q(-6, 15, 9, 1, '#f2c53d');
      q(4, 15, 4, 10, '#e4d2ac');
      q(5, 22, 6, 4, '#e4d2ac');
      q(10, 22, 2, 2, '#b89a70');
      q(5, 26, 1, 2, '#cbb48c');
      q(8, 24, 1, 1, '#141014');
    },
    katze(q, s) {
      beine(q, s, [-4, -2, 2, 4], 1.4, 3, '#c87a34');
      q(-5, 2, 10, 4, '#e09a4a');
      for (const x of [-4, -1, 2]) q(x, 4, 1, 2, '#a85c22');
      q(-9, 4, 4, 1.5, '#c87a34');
      q(-10, 5, 1.5, 4, '#c87a34');
      q(3, 4, 5, 4, '#e09a4a');
      q(4, 8, 1, 1.5, '#c87a34');
      q(7, 8, 1, 1.5, '#c87a34');
      q(7, 4, 1.5, 1.5, '#f4ece0');
      q(6, 6, 1, 1, '#3a8a3a');
    },
    papagei(q, s, e, t) {
      const f = e.gr ? 0 : Math.sin(t * 26) * 2.4;
      q(-2, 1, 4, 6, '#d8302a');
      q(-5, 0, 3, 3, '#36409f');
      q(-3, 2 + f, 4, 3, '#2f7fd0');
      q(-3, 4 + f, 3, 1, '#f2c53d');
      q(0, 6, 3, 3, '#d8302a');
      q(3, 6, 1, 2, '#2a2624');
      q(1.6, 7, 1, 1, '#ffffff');
      q(0, 0, 1, 1, '#4a4440');
    },
    schildkroete(q, s) {
      beine(q, s * 0.6, [-5, 5], 3, 2, '#6aa85a');
      q(-7, 2, 13, 3, '#4a7a3c');
      q(-6, 4, 11, 2.5, '#3f6a30');
      for (const x of [-4, 0]) q(x, 5, 2, 1.4, '#6a9a4c');
      q(5, 2, 5, 3, '#7ab868');
      q(8, 3.6, 1, 1, '#141014');
    },
    delfin(q, s, e, t) {
      const f = Math.sin(t * 7) * 1.4;
      q(-8, 2, 15, 6, '#8a9ab0');
      q(-8, 2, 14, 2, '#d8dee6');
      q(6, 3, 3, 4, '#8a9ab0');
      q(9, 3, 3, 2, '#a8b4c4');
      q(-2, 8, 3, 3, '#6f7f96');
      q(-12, 3 + f, 4, 2, '#6f7f96');
      q(-14, 2 + f * 1.5, 2, 4, '#6f7f96');
      q(6.5, 5, 1, 1, '#141014');
    },
    lachs(q, s, e, t) {
      const f = Math.sin(t * 12);
      q(-5, 1, 10, 4, '#b04a3c');
      q(-5, 1, 10, 1, '#d8a890');
      q(-8, 1 + f, 3, 4, '#7a5a4c');
      q(3, 1.4, 2.4, 3, '#6a7a5c');
      q(3.8, 3, 1, 1, '#141014');
      q(-1, 5, 3, 1, '#7a5a4c');
    },
    tropenfisch(q, s, e, t) {
      const f = Math.sin(t * 14),
        [a, b] = [['#f0801c', '#ffffff'], ['#2f7fd0', '#f2c53d'], ['#e85a9a', '#ffe9a8'], ['#3fae5c', '#d8f0a0']][
          (e.id || 0) % 4
        ];
      q(-3, 1, 6, 4, a);
      q(-1, 1, 1.4, 4, b);
      q(-5, 1 + f * 0.7, 2, 4, b);
      q(-1, 5, 3, 1, a);
      q(1.6, 3, 1, 1, '#141014');
    },
    kugelfisch(q, s, e) {
      const z = e.b ? 2 : 0;
      q(-3 - z, 1, 6 + z * 2, 5 + z, '#f0c040');
      q(-3 - z, 1, 6 + z * 2, 1.6 + z, '#f8f0dc');
      for (let i = -3 - z; i < 4 + z; i += 2.4) {
        q(i, 6 + z, 0.8, 1.2, '#c89020');
        if (z) q(i, -0.2, 0.8, 1.2, '#c89020');
      }
      q(1 + z, 4, 1.4, 1.4, '#ffffff');
      q(1.8 + z, 4.2, 0.8, 0.8, '#141014');
      q(-5 - z, 3, 2, 2, '#d8a428');
    },
    leuchttinte(q, s, e, t) {
      const f = Math.sin(t * 4);
      q(-4, 6, 8, 8, '#1f8a8c');
      q(-4, 6, 8, 2, '#38c4b8');
      for (const [x, y] of [[-3, 12], [1, 10], [-1, 9], [2, 12.6]]) q(x, y, 1, 1, '#b8fff0');
      q(1, 9, 2, 2, '#e8fffa');
      for (const x of [-4, -1, 2]) q(x + f * 0.6, -1, 1.5, 7, '#2aa8a4');
    },
    axolotl(q, s, e) {
      const a = (e.id || 0) % 3 === 1 ? '#f0c040' : (e.id || 0) % 3 === 2 ? '#8a6a50' : '#f4a8c4', d = ton(a, -0.25);
      beine(q, s * 0.5, [-3, 2], 1.4, 1.6, d);
      q(-5, 1, 9, 3, a);
      q(-9, 1, 4, 2.4, ton(a, 0.2));
      q(3, 1, 5, 4, a);
      q(2.4, 5, 1, 2, d);
      q(1.6, 3, 1, 3, d);
      q(6.4, 3, 1, 1, '#141014');
    },
    eisengolem(q, s, e) {
      beine(q, s * 1.2, [-2.5, 2.5], 4, 13, '#a8a49c');
      q(-7, 13, 13, 5, '#b8b4ac');
      q(-8, 17, 15, 12, '#ccc8c0');
      q(-8, 17, 15, 2, '#a8a49c');
      q(-4, 20, 2, 6, '#5a8a34');
      q(1, 18, 1, 5, '#5a8a34');
      const a = e.zorn > 0 ? 6 : 0;
      q(-2 + s * 0.5 + a, 8 + a * 1.6, 5, 20, '#b8b4ac');
      q(-2 + s * 0.5 + a, 8 + a * 1.6, 5, 3, '#9a968e');
      q(-2, 29, 9, 10, '#ccc8c0');
      q(-2, 29, 9, 2, '#a8a49c');
      q(6.4, 31, 2, 4, '#b89a84');
      q(4, 34, 2, 1.4, '#b0302a');
      q(1, 36, 6, 1, '#4a4440');
    },
    phantom(q, s, e, t) {
      const f = Math.sin(t * 6) * 4;
      q(-7, 3, 13, 3, '#4a5a8a');
      q(-16, 3.4, 9, 1.4, '#3a4870');
      q(5, 2, 5, 4, '#5a6a9c');
      q(-4, 5, 9, f > 0 ? f + 1 : 1, '#6a7ab0');
      if (f < 0) q(-4, 3 + f, 9, -f, '#3a4870');
      q(8, 3.6, 1.6, 1.4, '#9aff6a');
      q(-3, 5, 6, 0.8, '#c8c4b0');
    },
    hoehlenspinne(q, s, e) {
      TIER.spinne(
        (x, y, b, h, k) =>
          q(
            x * 0.62,
            y * 0.62,
            b * 0.62,
            h * 0.62,
            k === '#ff2a1a' ? k : ton(k === '#1c1614' ? '#0e3a40' : '#1a5a60', 0)
          ),
        s,
        e
      );
    },
    silberfisch(q, s, e) {
      const f = Math.sin((e.walk || 0) * 2);
      q(-4, 0, 3, 2, '#6f7478');
      q(-1, 0, 3, 3, '#8a9094');
      q(2, 0, 3, 2.4, '#9aa0a4');
      for (const x of [-3.6, -0.4, 2.4]) q(x, 2 + (x > -1 && x < 1 ? 1 : 0), 0.8, 1, '#5a5f63');
      q(-6, f * 0.4 + 0.4, 2, 1, '#5a5f63');
      q(4, 1.2, 0.8, 0.8, '#141014');
    },
    endermite(q, s, e) {
      const f = Math.sin((e.walk || 0) * 2.4) * 0.6;
      q(-4, 0, 2, 1.6, '#2a1c34');
      q(-2, 0.4 + f * 0.4, 2, 2.4, '#3a2848');
      q(0, 0, 3, 3, '#4a345c');
      q(2.4, 1.4, 0.8, 0.8, '#e07aff');
    },
    shulker(q, s, e) {
      const o = e.b ? 5 : 0;
      q(-8, 0, 16, 8, '#8a5a90');
      q(-8, 0, 16, 2, '#6a4070');
      q(-8, 6, 16, 2, '#a878ae');
      if (o) (q(-4, 8, 8, o, '#e8d8a0'), q(1, 9, 2, 2, '#141014'));
      q(-8, 8 + o, 16, 8, '#9a6aa0');
      q(-8, 14 + o, 16, 2, '#b88abe');
      q(-8, 8 + o, 16, 1, '#6a4070');
    },
    hoglin(q, s) {
      beine(q, s, [-8, -5, 4, 7], 3.4, 8, '#b06a50');
      q(-10, 6, 18, 12, '#c47a5c');
      q(-10, 15, 14, 4, '#6a3a28');
      q(5, 5, 9, 9, '#d08a6a');
      q(13, 5, 2, 5, '#a85c44');
      q(10, 4, 2, 4, '#f0e8d4');
      q(6, 13, 2, 3, '#a85c44');
      q(11, 11, 1.4, 1.4, '#ffffff');
    },
    schreiter(q, s) {
      q(-4 + s, 0, 3, 12, '#8a3a3a');
      q(2 - s, 0, 3, 12, '#a04444');
      q(-7, 11, 15, 14, '#a8403c');
      q(-7, 11, 15, 3, '#8a302e');
      for (const y of [15, 19, 23]) {
        q(-9, y, 2, 1, '#5a2a28');
        q(-10, y - 2, 1, 2, '#5a2a28');
      }
      q(1, 18, 2, 2, '#ffffff');
      q(5, 18, 2, 2, '#ffffff');
      q(2, 18, 1, 1, '#141014');
      q(6, 18, 1, 1, '#141014');
      q(1, 14, 6, 1, '#5a1c1c');
    },
    tiefwaechter(q, s, e, t) {
      const f = Math.sin(t * 6) * 2;
      for (const [x, y] of [[-8, 3], [-8, 10], [-2, 15], [5, 15], [-2, -1.6], [5, -1.6]]) q(x, y, 1.6, 2.4, '#e0803c');
      q(-6, 1, 13, 13, '#5f9a8c');
      q(-6, 1, 13, 3, '#c8c0a0');
      q(-6, 10, 13, 2, '#4a7a70');
      q(-10, 5 + f * 0.4, 4, 4, '#4a7a70');
      q(-13, 4 + f, 3, 6, '#e0803c');
      q(2, 5, 5, 5, '#f4f4ec');
      q(4, 6, 3, 3, e.b ? '#ff4a6a' : '#a83a5a');
      q(5, 7, 1, 1, '#141014');
    },
    guerteltier(q, s, e) {
      beine(q, s * 0.6, [-3, 3], 2, 2, '#a87a6c');
      q(-5, 2, 10, 5, '#9a5c50');
      for (const x of [-4, -1.4, 1.2]) q(x, 2, 1.2, 5.4, '#b8786a');
      q(4, 1.6, 5, 3.6, '#d8a898');
      q(4, 5, 1.2, 3, '#d8a898');
      q(8, 2, 1.4, 1.4, '#6a4038');
      q(6.4, 3.8, 0.8, 0.8, '#141014');
      q(-7, 2, 2, 1.4, '#a87a6c');
    },
    schnueffler(q, s) {
      for (const x of [-10, -3, 4]) q(x + s * 0.6, 0, 4, 5, '#b8a040');
      q(-13, 4, 25, 12, '#a8342c');
      q(-13, 14, 25, 5, '#3f7a4c');
      q(-11, 18, 20, 3, '#58984f');
      q(11, 4, 7, 10, '#d8b44c');
      q(16, 4, 4, 4, '#e8a0a0');
      q(12, 12, 2, 5, '#d8b44c');
      q(15, 10, 1.4, 1, '#141014');
    },
    brise(q, s, e, t) {
      for (let i = 0; i < 4; i++) {
        const f = Math.sin(t * 9 + i * 1.4) * 2;
        q(-7 + i + f, 1 + i * 3, 14 - i * 2, 2, i % 2 ? '#a8c4e8aa' : '#d8e8ffaa');
      }
      q(-4, 13, 8, 8, '#8aa4d8');
      q(-4, 13, 8, 2, '#6a84b8');
      q(-5, 20, 10, 3, '#5a70a8');
      for (let i = 0; i < 3; i++) {
        const a = t * 4 + i * 2.1;
        q(Math.cos(a) * 8 - 1, 7 + Math.sin(a) * 2, 2, 6, '#5a70a8');
      }
      q(-1, 16, 2, 2, '#ffffff');
      q(2, 16, 2, 2, '#ffffff');
    },
    drache(q, s, e, t) {
      const f = Math.sin(t * (e.z === 3 ? 2 : 5)),
        k = '#1c1a20',
        d = '#0e0c12',
        g = '#3a3840',
        w = n => {
          for (let i = 0; i < 8; i++)
            q(
              -12 - i * 3 + n * 5,
              24 + f * (i + 1) * 4.6 + i,
              28 - i * 2.6,
              5.4,
              n ? (i % 2 ? '#2a2832' : '#34323e') : i % 2 ? '#3c3a48' : '#4a4858'
            );
        };
      w(1);
      for (let i = 0; i < 7; i++) {
        q(-22 - i * 7, 14 + Math.sin(t * 3 - i * 0.6) * i * 0.9, 8, 8 - i * 0.8, i % 2 ? k : '#26242c');
        q(-19 - i * 7, 21 + Math.sin(t * 3 - i * 0.6) * i * 0.9 - i * 0.6, 3, 3, g);
      }
      q(-16, 2, 7, 10, d);
      q(-18, 0, 11, 3, g);
      q(10, 3, 6, 9, d);
      q(9, 1, 9, 3, g);
      q(-20, 10, 42, 16, k);
      q(-20, 10, 42, 4, d);
      for (const x of [-16, -6, 4, 14]) q(x, 26, 4, 4, g);
      const n = e.z === 3 ? -6 : Math.sin(t * 2) * 2;
      for (let i = 0; i < 3; i++) {
        q(20 + i * 7, 17 + (n * (i + 1)) / 3, 8, 8, i % 2 ? '#26242c' : k);
        q(22 + i * 7, 25 + (n * (i + 1)) / 3, 3, 3, g);
      }
      q(39, 14 + n, 14, 11, k);
      q(50, 14 + n, 11, 5, '#26242c');
      q(49, e.b && (e.z === 3 || e.z === 1) ? 9 + n : 12 + n, 11, 3, d);
      q(41, 25 + n, 3, 5, g);
      q(47, 25 + n, 3, 5, g);
      q(47, 20 + n, 4, 2, '#e07aff');
      q(48, 20 + n, 2, 2, '#ffffff');
      w(0);
    },
    kristallE(q, s, e, t) {
      const y = Math.sin(t * 2) * 1.4;
      q(-8, 0, 16, 4, '#4a4a50');
      q(-8, 3, 16, 1, '#7a7a82');
      q(-7, 6 + y, 14, 14, '#f4c8f066');
      q(-5, 8 + y, 10, 10, '#e878d899');
      q(-3, 10 + y, 6, 6, '#ffb0f0');
      q(-1.6, 11.4 + y, 3.2, 3.2, '#ffffff');
    },
    spucke(q) {
      q(-2, 0, 4, 3, '#e8f0e4');
      q(-4, 1, 2, 1.4, '#e8f0e4aa');
    },
    schwebe(q, s, e, t) {
      const f = Math.sin(t * 20) * 1.4;
      q(-3, -1 + f * 0.2, 6, 6, '#f4ecd4');
      q(-2, 0, 4, 4, '#d8c89a');
      q(-7, 1 + f, 4, 1.6, '#ffffff88');
    },
    strahl(q, s, e, t) {
      for (let i = 0; i < 6; i++)
        q(-10 + i * 3.6, Math.sin(t * 30 + i) * 1.4, 3, 2.6, i % 2 ? '#ff9ac8cc' : '#c8a0ffcc');
    },
    wind(q, s, e, t) {
      for (let i = 0; i < 3; i++) q(-5 + i * 1.5, -2 + i * 2.6, 9 - i * 2.4 + Math.sin(t * 20 + i) * 2, 2, '#d8e8ffcc');
    },
    drachenfeuer(q, s, e, t) {
      q(-6, -5, 12, 12, '#7a35ad');
      q(-4, -3, 8, 8, '#d06aff');
      q(-2, -1, 4, 4, '#ffe0ff');
      q(-11 - ((t * 20) % 4), -2, 5, 5, '#7a35ad88');
    },
    atem(q, s, e, t) {
      const z = 3 + Math.min(5, (e.alter || 0) * 5);
      q(-z, -z / 2, z * 2, z * 1.4, '#b04ae088');
      q(-z / 2, 0, z, z * 0.8, '#e8a0ff88');
    },
    trank(q) {
      q(-2, 0, 4, 4, '#b04ac0');
      q(-1, 4, 2, 2, '#dfeef2');
    },
    feuerball(q, s, e, t) {
      q(-3, 0, 6, 6, '#ff8a1f');
      q(-2, 1, 4, 4, '#ffe27a');
      q(-5 - ((t * 20) % 3), 1, 3, 2, '#e0501a88');
      q(-4, 3, 2, 2, '#e0501a');
    },
    schall(q, s, e, t) {
      for (let i = 0; i < 3; i++) q(-4 + i * 3, -5 - i * 2, 1.5, 14 + i * 4, i % 2 ? '#22c0c8cc' : '#8ff5eacc');
    },
  };
  /* Zeichnet ein Tier. X, Y Bildpunkt der Füße, T Bildpunkte je Block */
  function tier(c, e, X, Y, T, t) {
    const M = MOB[e.typ], hit = e.hit > 0, f = e.f || 1, k = T / 16;
    if (e.typ === 'pfeil') {
      c.save();
      c.translate(X, Y - T * 0.1);
      c.rotate(Math.atan2(e.vy, e.vx));
      c.fillStyle = '#8f6034';
      c.fillRect(-8 * k, -0.6 * k, 12 * k, 1.4 * k);
      c.fillStyle = '#c4c4c8';
      c.fillRect(4 * k, -1.4 * k, 3 * k, 3 * k);
      c.fillStyle = '#f2f2f2';
      c.fillRect(-9 * k, -1.6 * k, 3 * k, 3.4 * k);
      c.restore();
      return;
    }
    if (HAUT[e.typ]) {
      const s = hit ? HAUT.weiss() : HAUT[e.typ](),
        arm = ['zombie', 'wuestenzombie', 'ertrunkener'].includes(e.typ)
          ? -1.45
          : ['skelett', 'streuner', 'moorskelett', 'pluenderer'].includes(e.typ) && e.b
            ? 1.4
            : e.typ === 'knarz' && e.b
              ? -1.45
              : e.typ === 'waechter' && e.b
                ? Math.sin(t * 6) * 0.5 + 0.6
                : 0;
      if (e.typ === 'enderman') {
        c.save();
        c.translate(X, Y);
        c.scale(0.72, 1);
        doll(c, s, 0, 0, (T * M.h) / 32, e.walk || 0, f, arm);
        c.restore();
        return;
      }
      doll(c, s, X, Y, (T * M.h) / 32, e.walk || 0, f, arm);
      if (e.typ === 'waechter' && !hit) {
        const u = (T * M.h) / 32;
        c.fillStyle = '#1fa3a8';
        for (const x of [-5, 4]) {
          c.fillRect(X + x * u, Y - 37 * u, 1.6 * u, 7 * u);
          c.fillRect(X + (x < 0 ? x - 2 : x + 1) * u, Y - 37 * u, 3 * u, 1.6 * u);
        }
      }
      return;
    }
    const w = e.walk || 0;
    (TIER[e.typ] || TIER.schleim)(
      (x, y, b, h, col) => {
        c.fillStyle = hit && col.length < 8 ? '#ffffff' : col;
        const L = f > 0 ? X + x * k : X - (x + b) * k;
        c.fillRect(Math.round(L), Math.round(Y - (y + h) * k), Math.ceil(b * k), Math.ceil(h * k));
      },
      Math.sin(w) * 1.6,
      { ...e, walk: w },
      t + (e.id % 7)
    );
  }
  /* ---------- Wolken und Berge in der Ferne ---------- */
  /* Gemalt wird klein und dann um ganze Bildpunkte vergrößert, so sitzt alles auf einem groben Raster und nichts
     verschwimmt. Die Formen leben in ruhigen Schritten, 12 je Sekunde: Wolken plustern sich auf und federn, durch die
     Berge läuft eine Welle. munter: ganz im Menü, beim Spielen kaum. zeit steht still, wer weniger Bewegung will.
     wolken: Deckkraft, 0 ohne. farben: je Bergkette Fläche und Kante, die hintere zuerst */
  const blaetter = [];
  function ferne(c, { w, h, hz, cx, dpr, zeit, munter, wolken, farben }) {
    const P = Math.max(1, Math.round(4 * dpr)) / dpr,
      W = Math.ceil(w / P) + 1,
      tick = Math.floor(zeit * 12) / 12,
      boden = Math.round(hz / P);
    /* Eine Ebene: weg ist, wie weit sie gescrollt ist. male bekommt die erste Rasterspalte */
    const ebene = (i, H, oben, weg, male) => {
      let b = blaetter[i];
      if (!b || b.width !== W || b.height !== H) {
        b = blaetter[i] = document.createElement('canvas');
        b.width = W;
        b.height = H;
      }
      const x = b.getContext('2d'), G = Math.floor(weg / P);
      x.clearRect(0, 0, W, H);
      male(x, G);
      c.drawImage(b, -Math.round((weg - G * P) * dpr) / dpr, oben, W * P, H * P);
    };
    c.imageSmoothingEnabled = false;
    if (wolken > 0) {
      const Y = Math.round(boden * 0.12) + 14;
      c.globalAlpha = wolken;
      ebene(0, Y + 24, 0, cx / 8 + zeit * 6, (x, G) => {
        for (let j = Math.floor((G - 50) / 68); j * 68 < G + W; j++) {
          const z = Math.imul(j + 7, 2654435761) >>> 0,
            art = (z >>> 8) % 3,
            eigen = tick + ((z >>> 12) % 60) / 10,
            // ein Hüpfer alle paar Sekunden: ducken, strecken, ausfedern
            q = eigen % (5 + art),
            f = q < 0.25 ? -1 : q < 0.5 ? 2 : q < 0.67 ? -1 : q < 0.84 ? 1 : Math.sin(eigen * 1.3) > 0.4 ? 1 : 0,
            X = j * 68 + ((z >>> 4) % 14) - G,
            u = Y + (z % 20);
          x.fillStyle = '#fff8ea';
          x.fillRect(X + f, u - 4, 42 - 2 * f, 4);
          x.fillRect(X + 6 + art * 3, u - 7 - f, 24, 4 + f);
          x.fillRect(X + 14 + art * 2, u - 10 - 2 * f, 11, 4 + f);
          x.fillStyle = '#ddd3d8';
          x.fillRect(X + f, u - 1, 42 - 2 * f, 1);
        }
      });
      c.globalAlpha = 1;
    }
    // im Menü rückt der Boden je Bild gleich weit, mit ganzen Teilern tun es die Berge auch
    [[6, 19, 6], [3, 10, 5]].forEach(([k, hoch, st], i) => {
      const oben = boden - hoch - 14,
        H = Math.max(1, Math.ceil(h / P) - oben);
      ebene(i + 1, H, oben * P, cx / k, (x, G) => {
        // ab und zu läuft ein kleiner Hüpfer durch die Kette
        const huepf = munter > 0.5 ? ((tick * 16) | 0) % 150 : -9;
        for (let u = Math.floor(G / st); u * st < G + W; u++) {
          const berg = Math.round((Math.sin(u * 0.21 + i * 2) * 2 + Math.sin(u * 0.07 + i) * 3) * 2.5),
            d = (((u - huepf + i * 60) % 150) + 150) % 150,
            y = 14 - berg - Math.round(Math.sin(tick * 1.7 - u * 0.4 + i * 2) * (0.2 + munter * 0.8)) - (d < 1 ? 1 : d < 3 ? 2 : d < 4 ? 1 : 0),
            X = u * st - G;
          x.fillStyle = farben[i][0];
          x.fillRect(X, y, st, H);
          x.fillStyle = farben[i][1];
          x.fillRect(X, y, st, 1);
        }
      });
    });
  }
  return { tex, url, wzUrl, wand, ton, start, own, SKINS, skinVon, gesicht, halb, doll, tier, ferne, HAUT, TIER, STOFF, DING };
})();
