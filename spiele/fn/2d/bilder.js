'use strict';
/* „Letzte Insel“ in 2D: malt beim Start und bei neuer Größe alle Bilder vor, die sich oft wiederholen. */
FN.bilder = (() => {
  const { polar } = FN.gelaende;
  const { zuf, poly, disc, oct, spr } = FN.zeichnen;
  const { KA, BODEN } = FN.boden;

  function resize() {
    FN.w = ST.w;
    FN.h = ST.h;
    FN.sc = clamp(Math.min(FN.h / 555, FN.w / 405), 0.8, 1.6);
    FN.fitS = Math.min(FN.w, FN.h) / 6800;
    const q = FN.sc * ST.dpr;
    /* Dunkler Rand um ein fertiges Bild: acht versetzte Schattenrisse, darüber das Bild */
    const rand = (s, a = 0.55, d = 1.8) => {
      const o = document.createElement('canvas');
      o.width = s.width;
      o.height = s.height;
      const x = o.getContext('2d'), D = d * q;
      for (let i = 0; i < 8; i++) x.drawImage(s, Math.cos(i * 0.785) * D, Math.sin(i * 0.785) * D);
      x.globalCompositeOperation = 'source-in';
      x.globalAlpha = a;
      x.fillStyle = '#0b1a26';
      x.fillRect(0, 0, o.width, o.height);
      x.globalAlpha = 1;
      x.globalCompositeOperation = 'source-over';
      x.drawImage(s, 0, 0);
      return o;
    };
    const star = (p, n = 9, R1 = 52, R2 = 34, fr) =>
      rand(
        layer(112, 112, q, c => {
          c.translate(56, 56);
          const r = zuf(n * 97 + R1 * 7 + parseInt(p[0].slice(1), 16));
          for (let k = 0; k < 2; k++) {
            const R = k ? R1 * 0.58 : R1, s = k ? R2 * 0.5 : R2;
            for (let i = 0; i < n; i++) {
              const a = (i / n) * TAU + k * 0.3,
                b = ((i + 0.5) / n) * TAU + k * 0.3,
                d = ((i + 1) / n) * TAU + k * 0.3,
                l = Math.cos(a - 3.9);
              poly(
                c,
                [[0, 0], polar(a, s), polar(b, R)],
                l > 0.3 ? p[k ? 3 : 0] : l > -0.4 ? p[k ? 0 : 1] : p[k ? 1 : 2]
              );
              poly(
                c,
                [[0, 0], polar(b, R), polar(d, s)],
                l > 0.3 ? p[k ? 0 : 1] : l > -0.4 ? p[k ? 0 : 1] : p[k ? 1 : 2]
              );
            }
            if (!k) {
              c.globalAlpha = 0.3;
              c.strokeStyle = p[2];
              c.lineWidth = 1.3;
              c.beginPath();
              for (let i = 0; i < n; i++) {
                const [x, y] = polar(((i + 0.5) / n) * TAU, R1 * 0.9);
                c.moveTo(0, 0);
                c.lineTo(x, y);
              }
              c.stroke();
              c.globalAlpha = 1;
            }
          }
          for (let i = 0; i < 6; i++) {
            const [x, y] = polar(3.9 + (r() - 0.5) * 1.8, R1 * (0.2 + r() * 0.5));
            c.globalAlpha = 0.5;
            disc(c, x, y, 1.8 + r() * 2.6, p[3]);
            c.globalAlpha = 1;
          }
          if (fr)
            for (let i = 0; i < 5; i++) {
              const [x, y] = polar(r() * TAU, R1 * (0.3 + r() * 0.42));
              disc(c, x, y, 3.4, fr);
              disc(c, x - 1, y - 1, 1.2, '#ffffffcc');
            }
        })
      );
    const tanne = p =>
      rand(
        layer(112, 112, q, c => {
          c.translate(56, 56);
          [[52, p[2], p[1]], [38, p[1], p[0]], [24, '#c9dcf0', '#ffffff'], [11, '#e8f2fd', '#ffffff']].forEach(
            ([R, d, l], k) => {
              const n = 10 - k;
              for (let i = 0; i < n; i++) {
                const a = (i / n) * TAU + k * 0.35, m = Math.cos(a - 3.9) > 0;
                poly(c, [[0, 0], polar(a - 0.36, R * 0.66), polar(a, R), polar(a + 0.36, R * 0.66)], m ? l : d);
              }
            }
          );
          const r = zuf(parseInt(p[0].slice(1), 16));
          for (let i = 0; i < 10; i++) {
            const [x, y] = polar(r() * TAU, 26 + r() * 22);
            disc(c, x, y, 1.3 + r() * 1.5, '#ffffff');
          }
        })
      );
    const kaktus = m =>
      rand(
        layer(112, 112, q, c => {
          c.translate(56, 56);
          const arm = (x, y, r) => {
            oct(c, x, y, r, ['#6fd06a', '#3fa552', '#25763c'], r * 0.42, 10);
            disc(c, x - r * 0.12, y - r * 0.12, r * 0.4, '#8be57f');
            for (let i = 0; i < 8; i++) {
              const [u, v] = polar((i / 8) * TAU + 0.2, r * 0.74);
              disc(c, x + u, y + v, 0.9, '#f4ffe8');
            }
          };
          c.strokeStyle = '#2f8a46';
          c.lineWidth = 13;
          c.lineCap = 'round';
          c.beginPath();
          if (m) {
            c.moveTo(-34, 8);
            c.lineTo(0, 0);
            c.lineTo(30, -20);
          } else {
            c.moveTo(0, -36);
            c.lineTo(0, 0);
            c.lineTo(32, 14);
          }
          c.stroke();
          c.lineCap = 'butt';
          (m ? [[-34, 8], [30, -20]] : [[0, -36], [32, 14]]).forEach(([x, y]) => arm(x, y, 14));
          arm(0, 0, 25);
          disc(c, m ? 30 : 0, m ? -20 : -36, 4, '#ff5fa0');
          disc(c, m ? 29 : -1, m ? -21 : -37, 1.6, '#ffd0e6');
        })
      );
    const tot = m =>
      rand(
        layer(112, 112, q, c => {
          c.translate(56, 56);
          c.strokeStyle = m ? '#2a1c1f' : '#3a2a2a';
          c.lineJoin = 'miter';
          for (let i = 0; i < 7; i++) {
            const a = (i / 7) * TAU + m * 0.4,
              [x, y] = polar(a, 30),
              [u, v] = polar(a + 0.3, 48),
              [k, l] = polar(a - 0.32, 44);
            c.lineWidth = 7;
            c.beginPath();
            c.moveTo(0, 0);
            c.lineTo(x, y);
            c.stroke();
            c.lineWidth = 3.5;
            c.beginPath();
            c.moveTo(u, v);
            c.lineTo(x, y);
            c.lineTo(k, l);
            c.stroke();
            disc(c, u, v, 2.6, '#ff7a2d');
          }
          oct(c, 0, 0, 12, ['#6a4f4a', '#4a3533', '#2f2122'], 4);
        }),
        0.4
      );
    const palme = () =>
      rand(
        layer(112, 112, q, c => {
          c.translate(56, 56);
          for (let i = 0; i < 7; i++) {
            const a = (i / 7) * TAU + 0.2, l = Math.cos(a - 3.9) > 0;
            c.save();
            c.rotate(a);
            poly(c, [[4, 0], [22, -9], [50, -3], [52, 2], [22, 8]], l ? '#6fd45a' : '#3f9c3f');
            poly(c, [[4, 0], [50, -1], [52, 2], [22, 8]], l ? '#4fb84a' : '#2f7f35');
            c.strokeStyle = '#2a6d2e';
            c.lineWidth = 1.5;
            c.beginPath();
            c.moveTo(6, 0);
            c.lineTo(48, 0);
            for (let j = 14; j < 46; j += 8) {
              c.moveTo(j, 0);
              c.lineTo(j + 5, -5.5);
              c.moveTo(j, 0);
              c.lineTo(j + 5, 5);
            }
            c.stroke();
            c.restore();
          }
          disc(c, 0, 0, 7, '#9a6a3a');
          disc(c, -2, -2, 3.5, '#c48f5a');
          for (const [x, y] of [[5, 4], [-3, 6], [6, -4]]) {
            disc(c, x, y, 3, '#6b4a26');
            disc(c, x - 0.8, y - 0.8, 1, '#b98a5a');
          }
        })
      );
    spr.tree = [
      star(['#2fb552', '#23964a', '#1b7a41', '#4fd36a'], 9, 52, 34, '#ff5a5f'),
      star(['#3aa53b', '#2b8734', '#1f6c2e', '#62c94f']), star(['#1f9e7a', '#17806a', '#106556', '#45c9a0']),
      tanne(['#4fae97', '#2f7d6e', '#1f5c53']), tanne(['#5f9fc0', '#3b7496', '#27536f']), kaktus(0), kaktus(1),
      star(['#ff8f2e', '#e26c18', '#b24c10', '#ffb861'], 10), star(['#f2563e', '#cb3828', '#96251d', '#ff8466'], 9),
      star(['#f7c433', '#d99f18', '#ab780d', '#ffe07a'], 11), tot(0), tot(1), palme(),
    ];
    const stein =
      ([a, b, d]) =>
      k =>
        rand(
          layer(80, 80, q, c => {
            c.translate(40, 40);
            const n = 7,
              P = [...Array(n)].map((_, i) => polar((i / n) * TAU, 30 + ((i * 37 + k * 13) % 7))),
              m = [-6, -8];
            P.forEach((p, i) => {
              const l = Math.cos((i / n) * TAU - 3.9);
              poly(c, [m, p, P[(i + 1) % n]], l > 0.4 ? a : l > -0.2 ? b : d);
            });
            const r = zuf(77 + k * 31);
            c.lineCap = 'round';
            c.strokeStyle = '#00000038';
            c.lineWidth = 1.5;
            c.beginPath();
            for (let i = 0; i < 2; i++) {
              const e = r() * TAU, [x, y] = polar(e, 6 + r() * 6), [u, v] = polar(e + 0.35, 24 + r() * 3);
              c.moveTo(x, y);
              c.lineTo((x + u) / 2 + 3, (y + v) / 2 - 2);
              c.lineTo(u, v);
            }
            c.stroke();
            c.globalAlpha = 0.35;
            disc(c, -14, -15, 5, '#ffffff');
            c.globalAlpha = 1;
            if (k === 0)
              for (let i = 0; i < 6; i++) {
                const [x, y] = polar(1.2 + r() * 2, 10 + r() * 14);
                disc(c, x, y, 2 + r() * 2, i % 2 ? '#5fae4a' : '#79c65a');
              }
            if (k === 5) {
              c.strokeStyle = '#ff6a2d';
              c.lineWidth = 1.3;
              c.beginPath();
              c.moveTo(-14, 6);
              c.lineTo(-2, 2);
              c.lineTo(6, 12);
              c.lineTo(16, 8);
              c.stroke();
            }
          }),
          0.5,
          1.5
        );
    spr.rock = [
      ['#c9cfe8', '#9aa3c6', '#6b739b'], ['#d3cfc4', '#a7a292', '#77725f'], ['#ffffff', '#c6dcf5', '#86a9d2'],
      ['#f0b070', '#cc8345', '#975a28'], ['#b7b08a', '#8b8560', '#5f5a3c'], ['#7a6464', '#4d3c3f', '#2c2026'],
    ].map((p, k) => stein(p)(k));
    const glut = (r, m, e) =>
      layer(128, 128, 1, c => {
        const G = c.createRadialGradient(64, 64, 0, 64, 64, 64);
        G.addColorStop(0, r);
        G.addColorStop(0.45, m);
        G.addColorStop(1, e);
        c.fillStyle = G;
        c.fillRect(0, 0, 128, 128);
      });
    spr.glow = glut('#ffb04dd0', '#ff6a2d55', '#ff4a1000');
    spr.aura = glut('#b04dffd0', '#7a1fff66', '#5b1fd600');
    spr.gold = glut('#fff6b0e0', '#ffd21f66', '#ffb01f00');
    /* Bodenmuster als wiederholte Kacheln, eine Kachel ist KA Einheiten groß */
    const kq = Math.min(2, q),
      um = (x, y, m, f) => {
        for (const dx of [-KA, 0, KA])
          for (const dy of [-KA, 0, KA]) {
            const X = x + dx, Y = y + dy;
            if (X > -m && X < KA + m && Y > -m && Y < KA + m) f(X, Y);
          }
      };
    try {
      spr.boden = BODEN.map((f, b) => {
        const r = zuf(9001 + b * 131),
          s = layer(KA, KA, kq, c => f(c, (a, z) => a + r() * (z - a), um)),
          m = ST.c.createPattern(s, 'repeat');
        m.setTransform(new DOMMatrix([1 / kq, 0, 0, 1 / kq, 0, 0]));
        return m;
      });
    } catch (e) {
      spr.boden = null;
    }
    /* Wolkenschatten und dunkler Bildrand */
    spr.wolke = layer(256, 160, 0.5, c => {
      const r = zuf(4242);
      for (let i = 0; i < 8; i++) {
        const x = 128 + (r() - 0.5) * 130,
          y = 80 + (r() - 0.5) * 60,
          R = 34 + r() * 40,
          G = c.createRadialGradient(x, y, 0, x, y, R);
        G.addColorStop(0, '#0b1636c0');
        G.addColorStop(1, '#0b163600');
        c.fillStyle = G;
        c.fillRect(0, 0, 256, 160);
      }
    });
    const { w, h } = FN;
    spr.vign = layer(w, h, 0.5, c => {
      const G = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.38, w / 2, h / 2, Math.hypot(w, h) * 0.6);
      G.addColorStop(0, '#0b163600');
      G.addColorStop(1, '#0b163650');
      c.fillStyle = G;
      c.fillRect(0, 0, w, h);
    });
    FN.mini = FN.big = FN.luft = null;
  }
  return { resize };
})();
