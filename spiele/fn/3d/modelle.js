'use strict';
/* „Letzte Insel“ in 3D: Modelle aus einfachen Formen im Low-Poly-Stil, mit den Farben aus dem 2D-Spiel. Der Baukasten,
   Bäume, Felsen, Truhen, Beute, Figuren und Kleinkram. Die festen Gebäude stehen in bauten.js.
   Ein Eckpunkt hat 11 Zahlen: Ort (3), Normale (3), Farbe (3, linear), Leuchten (1), Zusatz (1).
   Zusatz: bei Bäumen, wie stark der Wind sie bewegt; bei Figuren Teil*8+Farbfach (0 eigene Farbe, 1 Hauptfarbe, 2
   dunkel, 3 Haare, 4 Seltenheit).
   Achsen: x und z wie die Karte (x nach Osten, z nach Süden), y nach oben, 1 Einheit wie auf der Karte, eine Stufe sind
   64 Einheiten.
   Vorn ist bei allen Modellen +x, wie bei den 2D-Figuren. */
FN.modelle = (() => {
  const { WP, STUFE, RAR } = FN.werte;
  const { zuf } = FN.zeichnen;

  const lin = v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const hex = h => {
    const n = parseInt(h.slice(1, 7), 16);
    return [lin(((n >> 16) & 255) / 255), lin(((n >> 8) & 255) / 255), lin((n & 255) / 255)];
  };
  const C = new Map(),
    farbe = k => (Array.isArray(k) ? k : C.get(k) || (C.set(k, hex(k)), C.get(k)));
  const misch = (a, b, u) => {
    const p = farbe(a), q = farbe(b);
    return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, p[2] + (q[2] - p[2]) * u];
  };
  const hell = (a, u) => {
    const p = farbe(a);
    return [p[0] * u, p[1] * u, p[2] * u];
  };

  /* ---------- Baukasten ---------- */
  function bau() {
    let d = new Float32Array(4096), n = 0, m = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], col = [1, 1, 1], em = 0, ex = 0;
    const st = [];
    const platz = k => {
      if (n + k <= d.length) return;
      const e = new Float32Array(Math.max(d.length * 2, n + k));
      e.set(d);
      d = e;
    };
    const tp = p => [
      m[0] * p[0] + m[3] * p[1] + m[6] * p[2] + m[9], m[1] * p[0] + m[4] * p[1] + m[7] * p[2] + m[10],
      m[2] * p[0] + m[5] * p[1] + m[8] * p[2] + m[11],
    ];
    const mal = q => {
      const r = m.slice();
      for (let c = 0; c < 4; c++)
        for (let i = 0; i < 3; i++)
          r[c * 3 + i] = m[i] * q[c * 3] + m[3 + i] * q[c * 3 + 1] + m[6 + i] * q[c * 3 + 2] + (c === 3 ? m[9 + i] : 0);
      m = r;
    };
    const B = {
      f(k) {
        col = farbe(k);
        return B;
      },
      e(v) {
        em = v;
        return B;
      },
      x(v) {
        ex = v;
        return B;
      },
      push() {
        st.push([m, col, em, ex]);
        return B;
      },
      pop() {
        [m, col, em, ex] = st.pop();
        return B;
      },
      move(x, y, z) {
        mal([1, 0, 0, 0, 1, 0, 0, 0, 1, x, y, z]);
        return B;
      },
      // wie auf der Karte: +x dreht nach +z
      turn(a) {
        const c = Math.cos(a), s = Math.sin(a);
        mal([c, 0, s, 0, 1, 0, -s, 0, c, 0, 0, 0]);
        return B;
      },
      // Nase hoch: +x dreht nach +y
      tilt(a) {
        const c = Math.cos(a), s = Math.sin(a);
        mal([c, s, 0, -s, c, 0, 0, 0, 1, 0, 0, 0]);
        return B;
      },
      roll(a) {
        const c = Math.cos(a), s = Math.sin(a);
        mal([1, 0, 0, 0, c, s, 0, -s, c, 0, 0, 0]);
        return B;
      },
      size(x, y = x, z = x) {
        mal([x, 0, 0, 0, y, 0, 0, 0, z, 0, 0, 0]);
        return B;
      },
      /* Dreieck mit Flächennormale. aus: Richtung, in die die Normale zeigen soll (sonst Reihenfolge entscheidet) */
      tri(a, b, c, aus) {
        let A = tp(a), P = tp(b), Q = tp(c);
        const ux = P[0] - A[0],
          uy = P[1] - A[1],
          uz = P[2] - A[2],
          vx = Q[0] - A[0],
          vy = Q[1] - A[1],
          vz = Q[2] - A[2];
        let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        const l = Math.hypot(nx, ny, nz);
        if (l < 1e-9) return B;
        nx /= l;
        ny /= l;
        nz /= l;
        if (aus) {
          const o = tp(aus), z = tp([0, 0, 0]), hx = o[0] - z[0], hy = o[1] - z[1], hz = o[2] - z[2];
          if (nx * hx + ny * hy + nz * hz < 0) {
            [P, Q] = [Q, P];
            nx = -nx;
            ny = -ny;
            nz = -nz;
          }
        }
        platz(33);
        for (const p of [A, P, Q]) {
          d[n++] = p[0];
          d[n++] = p[1];
          d[n++] = p[2];
          d[n++] = nx;
          d[n++] = ny;
          d[n++] = nz;
          d[n++] = col[0];
          d[n++] = col[1];
          d[n++] = col[2];
          d[n++] = em;
          d[n++] = ex;
        }
        return B;
      },
      quad(a, b, c, e, aus) {
        B.tri(a, b, c, aus);
        B.tri(a, c, e, aus);
        return B;
      },
      /* Vieleck als Fächer, aus zeigt die Seite der Normale */
      poly(P, aus) {
        for (let i = 1; i < P.length - 1; i++) B.tri(P[0], P[i], P[i + 1], aus);
        return B;
      },
      /* Quader. k: eine Farbe oder [oben, Seiten, unten] */
      box(x0, y0, z0, x1, y1, z1, k) {
        const [o, s, u] = Array.isArray(k) && typeof k[0] !== 'number' ? k : [k, k, k], c = col;
        if (o) B.f(o);
        B.quad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, 1, 0]);
        if (u) B.f(u);
        B.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0]);
        if (s) B.f(s);
        B.quad([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [1, 0, 0]);
        B.quad([x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1], [-1, 0, 0]);
        B.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]);
        B.quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [0, 0, -1]);
        col = c;
        return B;
      },
      /* Säule mit n Ecken, unten Radius r0, oben r1 (0: Spitze). k: [Seite, oben, unten] */
      cyl(r0, r1, y0, y1, nn, k, cx = 0, cz = 0, a0 = 0) {
        const [s, o, u] = Array.isArray(k) && typeof k[0] !== 'number' ? k : [k, k, k],
          c = col,
          P = i => {
            const a = a0 + (i / nn) * TAU;
            return [Math.cos(a), Math.sin(a)];
          };
        for (let i = 0; i < nn; i++) {
          const [a, b] = P(i), [e, f] = P(i + 1), h = [(a + e) / 2, 0, (b + f) / 2];
          if (s) {
            B.f(s);
            if (r1 > 0)
              B.quad(
                [cx + a * r0, y0, cz + b * r0],
                [cx + e * r0, y0, cz + f * r0],
                [cx + e * r1, y1, cz + f * r1],
                [cx + a * r1, y1, cz + b * r1],
                h
              );
            else B.tri([cx + a * r0, y0, cz + b * r0], [cx + e * r0, y0, cz + f * r0], [cx, y1, cz], [h[0], 0.3, h[2]]);
          }
          if (o && r1 > 0) {
            B.f(o);
            B.tri([cx, y1, cz], [cx + a * r1, y1, cz + b * r1], [cx + e * r1, y1, cz + f * r1], [0, 1, 0]);
          }
          if (u) {
            B.f(u);
            B.tri([cx, y0, cz], [cx + a * r0, y0, cz + b * r0], [cx + e * r0, y0, cz + f * r0], [0, -1, 0]);
          }
        }
        col = c;
        return B;
      },
      /* Senkrecht hochgezogenes Vieleck (Punkte [x,z]) */
      prism(P, y0, y1, k) {
        const [s, o, u] = Array.isArray(k) && typeof k[0] !== 'number' ? k : [k, k, k],
          c = col,
          cx = P.reduce((q, p) => q + p[0], 0) / P.length,
          cz = P.reduce((q, p) => q + p[1], 0) / P.length;
        for (let i = 0; i < P.length; i++) {
          const a = P[i], b = P[(i + 1) % P.length];
          if (s) {
            B.f(s);
            B.quad(
              [a[0], y0, a[1]],
              [b[0], y0, b[1]],
              [b[0], y1, b[1]],
              [a[0], y1, a[1]],
              [(a[0] + b[0]) / 2 - cx, 0, (a[1] + b[1]) / 2 - cz]
            );
          }
        }
        if (o) {
          B.f(o);
          B.poly(
            P.map(p => [p[0], y1, p[1]]),
            [0, 1, 0]
          );
        }
        if (u) {
          B.f(u);
          B.poly(
            P.map(p => [p[0], y0, p[1]]),
            [0, -1, 0]
          );
        }
        col = c;
        return B;
      },
      /* Kugel aus Flächen: Ikosaeder, f: Farbe je Fläche (Funktion von Normale und Zufall), j: wie unregelmäßig */
      ball(cx, cy, cz, rx, ry, rz, f, j = 0, seed = 1, teil = 1) {
        const r = zuf(seed), t = (1 + Math.sqrt(5)) / 2;
        let V = [
          [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1],
          [t, 0, 1], [-t, 0, -1], [-t, 0, 1],
        ].map(v => {
          const l = Math.hypot(...v);
          return v.map(q => q / l);
        });
        let F = [
          [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6],
          [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10],
          [8, 6, 7], [9, 8, 1],
        ];
        for (let s = 1; s < teil; s++) {
          const M = new Map(),
            mid = (a, b) => {
              const k = a < b ? a + '_' + b : b + '_' + a;
              if (!M.has(k)) {
                const p = V[a], q = V[b], v = [p[0] + q[0], p[1] + q[1], p[2] + q[2]], l = Math.hypot(...v);
                V.push(v.map(x => x / l));
                M.set(k, V.length - 1);
              }
              return M.get(k);
            };
          F = F.flatMap(([a, b, c]) => {
            const x = mid(a, b), y = mid(b, c), z = mid(c, a);
            return [[a, x, z], [b, y, x], [c, z, y], [x, y, z]];
          });
        }
        const W = V.map(v => {
            const q = 1 + (r() * 2 - 1) * j;
            return [cx + v[0] * rx * q, cy + v[1] * ry * q, cz + v[2] * rz * q];
          }),
          c = col;
        for (const [a, b, e] of F) {
          const nx = V[a][0] + V[b][0] + V[e][0], ny = V[a][1] + V[b][1] + V[e][1], nz = V[a][2] + V[b][2] + V[e][2];
          B.f(f([nx / 3, ny / 3, nz / 3], r()));
          B.tri(W[a], W[b], W[e], [nx, ny, nz]);
        }
        col = c;
        return B;
      },
      get n() {
        return n / 11;
      },
      fertig() {
        return { d: d.slice(0, n), n: n / 11 };
      },
    };
    return B;
  }
  const wahl = (l, u) => l[Math.min(l.length - 1, Math.floor(u * l.length))];

  /* ---------- Bäume (Art k wie in 2D), Höhe etwa 3,5 Stufen, Stamm wie der Kollisionsradius ---------- */
  const LAUB = {
    0: ['#2fb552', '#23964a', '#1b7a41', '#4fd36a', '#ff5a5f'], 1: ['#3aa53b', '#2b8734', '#1f6c2e', '#62c94f'],
    2: ['#1f9e7a', '#17806a', '#106556', '#45c9a0'], 7: ['#ff8f2e', '#e26c18', '#b24c10', '#ffb861'],
    8: ['#f2563e', '#cb3828', '#96251d', '#ff8466'], 9: ['#f7c433', '#d99f18', '#ab780d', '#ffe07a'],
  };
  function baum(k) {
    const b = bau(), r = zuf(91 + k * 17), STAMM = ['#8a5a2e', '#6b4422', '#5a3a1c'];
    if (LAUB[k]) {
      const p = LAUB[k];
      b.x(0).cyl(10, 7, 0, 92, 6, [STAMM[0], null, null], 0, 0, 0.3);
      b.cyl(7, 2, 60, 112, 5, STAMM[1], 10, 4, 0.9);
      const krone = [[0, 118, 0, 46, 36], [-14, 96, 12, 36, 28], [16, 100, -10, 34, 28], [4, 142, 2, 30, 26]];
      krone.forEach(([x, y, z, R, H], i) => {
        b.x(0.35 + i * 0.2).ball(
          x,
          y,
          z,
          R,
          H,
          R,
          (n, u) => (n[1] > 0.45 ? (u < 0.5 ? p[3] : p[0]) : n[1] > -0.2 ? wahl([p[0], p[1], p[1]], u) : p[2]),
          0.16,
          k * 7 + i
        );
      });
      if (p[4]) {
        b.x(0.6);
        for (let i = 0; i < 7; i++) {
          const a = r() * TAU, h = 100 + r() * 36, R = 40;
          b.f(p[4]).box(
            Math.cos(a) * R - 3,
            h - 3,
            Math.sin(a) * R - 3,
            Math.cos(a) * R + 3,
            h + 3,
            Math.sin(a) * R + 3,
            p[4]
          );
        }
      }
    } else if (k === 3 || k === 4) {
      const p = k === 3 ? ['#4fae97', '#2f7d6e', '#1f5c53'] : ['#5f9fc0', '#3b7496', '#27536f'];
      b.x(0).cyl(9, 6, 0, 70, 6, STAMM[1]);
      [[52, 58, 124], [42, 104, 162], [30, 142, 196], [18, 176, 222]].forEach(([R, y0, y1], i) => {
        b.x(0.25 + i * 0.22).cyl(R, 0, y0, y1, 8, i % 2 ? p[0] : p[1], 0, 0, i * 0.4);
        if (k === 3) {
          b.f('#ffffff').cyl(R * 0.45, 0, y0 + (y1 - y0) * 0.55, y1 + 1, 8, '#f4f9ff', 0, 0, i * 0.4);
        }
      });
      if (k === 4)
        for (let i = 0; i < 5; i++) {
          const a = r() * TAU;
          b.x(0.4)
            .f('#ffffff')
            .box(
              Math.cos(a) * 30 - 3,
              90 + r() * 60,
              Math.sin(a) * 30 - 3,
              Math.cos(a) * 30 + 3,
              96 + r() * 60,
              Math.sin(a) * 30 + 3,
              '#ffffff'
            );
        }
    } else if (k === 5 || k === 6) {
      const g = ['#6fd06a', '#3fa552', '#25763c'];
      b.x(0.05).cyl(13, 12, 0, 120, 8, [g[1], g[0], null]);
      b.cyl(12, 0, 120, 132, 8, g[0]);
      const arm = (s, h, l) => {
        b.cyl(8, 8, 0, l, 8, [g[1], g[0], null], s * 22, 0);
        b.push()
          .move(s * 11, h, 0)
          .tilt((s * Math.PI) / 2)
          .cyl(7, 7, -11, 11, 8, g[2])
          .pop();
        b.push()
          .move(s * 22, h, 0)
          .cyl(8, 7, 0, l - h + 14, 8, [g[1], g[0], null])
          .pop();
      };
      b.push();
      if (k === 6) b.turn(1.2);
      b.push().move(0, 0, 0).pop();
      b.push();
      arm(1, 54, 96);
      b.pop();
      if (k === 5) {
        b.push();
        arm(-1, 72, 112);
        b.pop();
      }
      b.pop();
      b.f('#ff5fa0')
        .e(0.4)
        .ball(0, 134, 0, 6, 5, 6, () => '#ff5fa0', 0, 3)
        .e(0);
    } else if (k === 10 || k === 11) {
      const s = k === 10 ? '#3a2a2a' : '#2a1c1f';
      b.x(0).cyl(12, 6, 0, 100, 6, [s, null, null]);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + k, h = 50 + i * 9;
        b.x(0.15)
          .push()
          .move(0, h, 0)
          .turn(a)
          .tilt(0.7)
          .box(0, -3, -3, 48, 3, 3, s)
          .push()
          .move(48, 0, 0)
          .tilt(0.6)
          .box(0, -2, -2, 26, 2, 2, s)
          .f('#ff7a2d')
          .e(1.6)
          .box(24, -3, -3, 30, 3, 3, '#ff7a2d')
          .e(0)
          .pop()
          .pop();
      }
    } else if (k === 12) {
      const s = ['#c48f5a', '#9a6a3a'];
      let x = 0;
      for (let i = 0; i < 7; i++) {
        const y0 = i * 22, nx = x + Math.sin(i * 0.4) * 4;
        b.x(i * 0.05)
          .push()
          .move(x, y0, 0)
          .cyl(11 - i * 0.6, 10 - i * 0.6, 0, 24, 6, s[i % 2])
          .pop();
        x = nx;
      }
      b.x(0.5);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU + 0.2;
        b.push().move(x, 156, 0).turn(a).tilt(-0.35);
        b.f(i % 2 ? '#6fd45a' : '#3f9c3f')
          .quad([0, 0, -9], [70, -26, -4], [78, -34, 0], [0, 0, 9], [0, 1, 0])
          .quad([0, 0, 9], [78, -34, 0], [70, -26, 4], [0, 0, -9], [0, 1, 0]);
        b.pop();
      }
      b.x(0.3);
      for (const [u, v] of [[6, 4], [-4, 6], [6, -5]])
        b.f('#6b4a26').ball(x + u, 148, v, 5, 5, 5, () => '#6b4a26', 0, u * 9);
    }
    return b.fertig();
  }

  /* ---------- Felsen (Art k wie in 2D): Radius 1, Höhe 1, wird beim Aufstellen gestreckt ---------- */
  const STEIN = [
    ['#c9cfe8', '#9aa3c6', '#6b739b'], ['#d3cfc4', '#a7a292', '#77725f'], ['#ffffff', '#c6dcf5', '#86a9d2'],
    ['#f0b070', '#cc8345', '#975a28'], ['#b7b08a', '#8b8560', '#5f5a3c'], ['#7a6464', '#4d3c3f', '#2c2026'],
  ];
  function fels(k) {
    const p = STEIN[k], b = bau();
    b.ball(
      0,
      0.15,
      0,
      1,
      0.9,
      1,
      (n, u) =>
        k === 0 && n[1] > 0.6 && u < 0.5
          ? u < 0.25
            ? '#5fae4a'
            : '#79c65a'
          : k === 5 && u < 0.12
            ? '#ff6a2d'
            : n[1] > 0.5
              ? p[0]
              : n[1] > -0.1
                ? wahl([p[0], p[1], p[1]], u)
                : p[2],
      0.18,
      40 + k * 13,
      2
    );
    if (k === 5) {
      b.e(1.5);
      b.f('#ff6a2d').box(-0.5, 0.82, -0.05, 0.4, 0.9, 0.05, '#ff6a2d');
    }
    return b.fertig();
  }

  /* ---------- Kleine Dinge, die man zerstören kann: Kiste, Holzstapel, gebaute Wand ---------- */
  function kiste() {
    const b = bau(), H = 0.45 * STUFE, W = 12.5;
    b.box(-W, 0, -W, W, H, W, ['#c48f4e', '#c48f4e', '#8a5a28']); // Größe 25 x 25, wird auf die echte Größe gestreckt
    for (const s of [-1, 1]) {
      b.f('#8a5a28').box(-W - 0.5, 0, s * W - 1, W + 0.5, H, s * W + 1, '#8a5a28');
      b.box(s * W - 1, 0, -W - 0.5, s * W + 1, H, W + 0.5, '#8a5a28');
    }
    b.f('#8a5a28').box(-W - 0.5, H, -W - 0.5, W + 0.5, H + 0.8, W + 0.5, '#a8743a');
    b.box(-1.2, 4, -W - 0.8, 1.2, H - 4, W + 0.8, '#8a5a28');
    return b.fertig();
  }
  function holz() {
    /* liegende Stämme: 96 lang (x), 34 tief (z), 0,55 Stufen hoch */ const o = bau();
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < 3 - (r % 2); i++) {
        const z = -11 + i * 11 + (r % 2) * 5.5, y = 6 + r * 11, col = ['#c48a4a', '#a86f36', '#87552a'][(i + r) % 3];
        o.push()
          .move(-48, y, z)
          .tilt(-Math.PI / 2)
          .cyl(6, 6, 0, 96, 7, [col, '#e8b676', '#e8b676'])
          .pop();
      }
    return o.fertig();
  }
  /* gebaute Wand: 16 dick, 88 lang, 1,9 Stufen hoch, vorn ist +x */
  function wand() {
    const b = bau(), H = 1.9 * STUFE;
    b.box(-8, 0, -44, 8, H, 44, ['#e8b676', '#c98f4f', '#8a5a28']);
    for (let y = 20; y < H; y += 24) b.f('#8a5a28').box(-8.6, y, -44.6, 8.6, y + 3, 44.6, '#8a5a28');
    for (const z of [-40, 0, 40]) b.box(-9, 0, z - 3, 9, H, z + 3, '#a8743a');
    return b.fertig();
  }

  /* ---------- Truhen: offen dreht sich der Deckel (Zusatz 1 = Deckel) ---------- */
  function truhe(king) {
    const [a, c, d, e] = king
      ? ['#8a4dff', '#c79bff', '#4a21a8', '#ffd21f']
      : ['#ffb01f', '#ffe27a', '#c97b0c', '#5b2fd6'],
      b = bau();
    b.x(0).box(-17, 0, -11, 17, 15, 11, [c, a, d]);
    b.f(d).box(-18, 0, -12, -14, 15, 12, d).box(14, 0, -12, 18, 15, 12, d);
    b.f(e).e(0.3).box(15, 6, -3, 19, 11, 3, e).e(0);
    b.x(1).box(-17, 15, -11, 17, 22, 11, [c, a, d]);
    b.f(d).box(-18, 15, -12, -14, 23, 12, d).box(14, 15, -12, 18, 23, 12, d);
    return b.fertig();
  }

  /* ---------- Beute am Boden: schwebt und dreht sich ---------- */
  function waffe(k, r) {
    const b = bau(), L = WP[k].len, R = RAR[r] || RAR[0];
    b.box(-L / 2, -2.5, -2.5, L / 2, 2.5, 2.5, '#1b2340');
    b.f(R).box(-L / 2 + 2, -3.5, -3, -L / 2 + 2 + L * 0.45, 3.5, 3, R);
    b.box(-L / 2 + 4, -9, -2, -L / 2 + 8, -2, 2, '#1b2340');
    if (k === 'fern') b.box(-L / 2 + 7, 2.5, -1.5, -L / 2 + 16, 6.5, 1.5, '#1b2340');
    if (k === 'schrot') b.box(L / 2 - 8, -4, -2.5, L / 2, -2.5, 2.5, '#7a4a24');
    if (k === 'koenig')
      b.f('#ffd21f')
        .e(0.8)
        .box(L / 2 - 4, -3, -3, L / 2 + 2, 3, 3, '#ffd21f')
        .e(0);
    return b.fertig();
  }
  function sache(k) {
    const b = bau();
    if (k === 'sh') {
      b.cyl(7, 8, -6, 12, 8, ['#28b8ff', '#7fd9ff', null]);
      b.cyl(4, 4, 12, 18, 6, '#e8f6ff');
      b.e(0.5).cyl(5, 6, -2, 8, 8, '#7fe8ff').e(0);
    } else if (k === 'hp') {
      b.box(-9, -7, -6, 9, 7, 6, ['#ffffff', '#5fe04a', '#3a9a2c']);
      b.e(0.4).f('#ffffff').box(-2, -5, -6.5, 2, 5, 6.5, '#ffffff').box(-6, -1.5, -6.5, 6, 1.5, 6.5, '#ffffff').e(0);
    } else if (k === 'wd') {
      for (let i = 0; i < 3; i++)
        b.box(-12, -6 + i * 4.2, -6, 12, -2.5 + i * 4.2, 6, ['#e8b676', '#c48a4a', '#8a5a28']);
    } else if (k === 'kr') {
      b.e(0.6);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU;
        b.f('#ffd21f').quad(
          [Math.cos(a) * 10, -4, Math.sin(a) * 10],
          [Math.cos(a + 0.6) * 10, -4, Math.sin(a + 0.6) * 10],
          [Math.cos(a + 0.3) * 10, 8, Math.sin(a + 0.3) * 10],
          [Math.cos(a + 0.3) * 10, 8, Math.sin(a + 0.3) * 10],
          [Math.cos(a + 0.3), 0, Math.sin(a + 0.3)]
        );
      }
      b.cyl(10, 10, -6, -2, 10, '#ffd21f');
      b.f('#28d7ff').box(-2, -5, -11, 2, -1, -9, '#28d7ff');
      b.e(0);
    }
    return b.fertig();
  }

  /* ---------- Figuren: Teile (Zusatz = Teil*8+Fach). Teile: 0 Rumpf, 1 Kopf, 2/3 Beine, 4/5 Arme, 6 Rucksack, 7 Waffe,
     8 Krone, 9 Helm, 10 Umhang ----------
     Höhe 64, Füße bei 0. Die Waffe liegt in den Händen vor der Brust und wird im Shader nach der Neigung gedreht. */
  const HAUT = '#e9b288';
  function figur() {
    const b = bau(),
      T = (t, f) => b.x(t * 8 + f);
    T(2, 2).box(-4, 0, -10, 6, 26, -1.5, '#1b2340');
    T(2, 2).box(-4, 4, -10, 6, 26, -1.5, [null, 0, null]);
    T(2, 2).box(-4.5, 0, -10.5, 7, 4, -1, '#1b2340');
    T(3, 2).box(-4.5, 0, 1, 7, 4, 10.5, '#1b2340');
    T(3, 2).box(-4, 4, 1.5, 6, 26, 10, [null, 0, null]);
    T(0, 1).box(-7, 26, -11, 7, 47, 11, [0, 0, 0]);
    T(0, 2).box(-7.4, 26, -11.4, 7.4, 30, 11.4, 0);
    T(0, 0).f('#0b1636').box(7, 40, -6, 7.6, 44, 6, '#ffffff');
    T(6, 2).box(-15, 28, -8, -7, 46, 8, 0);
    T(6, 0).box(-16, 40, -6, -14.5, 44, 6, '#ffffff');
    T(4, 1).box(-4, 33, -15, 6, 46, -11, 0);
    T(4, 0).box(-1, 26, -15, 8, 33, -11, HAUT);
    T(5, 1).box(-4, 33, 11, 6, 46, 15, 0);
    T(5, 0).box(-1, 26, 11, 8, 33, 15, HAUT);
    T(1, 0).box(-7, 47, -7, 7, 61, 7, HAUT);
    T(1, 3).box(-8, 57, -8, 8, 64, 8, 0);
    T(1, 3).box(-8, 49, -8, -4, 61, 8, 0);
    T(1, 0).f('#0b1636').box(7, 53, -5, 7.5, 56, -2, '#0b1636').box(7, 53, 2, 7.5, 56, 5, '#0b1636');
    T(7, 4).box(4, 34, -3, 24, 40, 3, 0);
    T(7, 0).box(2, 33, -2.5, 34, 39, 2.5, '#1b2340');
    T(8, 0).e(0.35);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      b.f('#ffd21f').box(
        Math.cos(a) * 6 - 1.6,
        64,
        Math.sin(a) * 6 - 1.6,
        Math.cos(a) * 6 + 1.6,
        71,
        Math.sin(a) * 6 + 1.6,
        '#ffd21f'
      );
    }
    b.box(-7, 63, -7, 7, 66, 7, '#ffd21f');
    b.e(0);
    T(9, 0).box(-8.5, 58, -8.5, 8.5, 66, 8.5, '#6d6688');
    T(9, 0).box(-9, 60, -9, 9, 62, 9, '#ffd21f');
    T(10, 0).box(-12, 20, -12, -8, 48, 12, '#8e1f5a');
    T(10, 0).box(-13, 24, -9, -11, 46, 9, '#c23a80');
    return b.fertig();
  }
  /* Gleiter über der Figur, Schirm offen */
  function gleiter() {
    const b = bau(),
      P = [['#ffe500', -1], ['#ffffff', -0.6], ['#ff4d8d', -0.2], ['#e3ebff', 0.2], ['#ff4d8d', 0.6], ['#e0b800', 1]];
    for (let i = 0; i < 5; i++) {
      const z0 = P[i][1] * 60,
        z1 = P[i + 1][1] * 60,
        y0 = 128 - Math.abs(P[i][1]) * 22,
        y1 = 128 - Math.abs(P[i + 1][1]) * 22;
      b.f(P[i][0]).quad([-16, y0, z0], [22, y0 + 6, z0], [22, y1 + 6, z1], [-16, y1, z1], [0, 1, 0]);
      b.f(hell(P[i][0], 0.7)).quad(
        [-16, y0 - 0.5, z0],
        [22, y0 + 5.5, z0],
        [22, y1 + 5.5, z1],
        [-16, y1 - 0.5, z1],
        [0, -1, 0]
      );
    }
    b.f('#14245e');
    for (const z of [-56, -20, 20, 56])
      b.quad(
        [2, 62, 0],
        [3, 62, 0],
        [3, 126 - Math.abs(z) * 0.35, z],
        [2, 126 - Math.abs(z) * 0.35, z],
        [1, 0, 0]
      ).quad([2, 62, 0], [3, 62, 0], [3, 126 - Math.abs(z) * 0.35, z], [2, 126 - Math.abs(z) * 0.35, z], [-1, 0, 0]);
    return b.fertig();
  }
  /* Flugzeug über der Insel, vorn ist +x */
  function flugzeug() {
    const b = bau();
    b.push().tilt(-Math.PI / 2);
    b.cyl(26, 24, -120, 110, 10, ['#ffe500', '#ffe500', '#d9a900']);
    b.cyl(24, 6, 110, 160, 10, ['#ffe500', null, null]);
    b.cyl(26, 10, -120, -160, 10, ['#d9a900', null, null]);
    b.pop();
    b.f('#14245e').box(100, 4, -14, 130, 22, 14, '#14245e');
    b.box(-20, -4, -230, 40, 6, 230, ['#dfe9ff', '#a9bfe8', '#a9bfe8']);
    b.box(-150, 0, -70, -110, 6, 70, ['#dfe9ff', '#a9bfe8', '#a9bfe8']);
    b.box(-160, 0, -4, -110, 70, 4, ['#ff4d8d', '#ff4d8d', '#ff4d8d']);
    for (const z of [-150, -90, 90, 150]) {
      b.cyl(12, 12, -14, -6, 8, '#5b6b8f', z, 0);
      b.push()
        .move(30, -10, z)
        .tilt(-Math.PI / 2)
        .cyl(11, 9, -30, 30, 8, ['#5b6b8f', '#c6d4ee', '#c6d4ee'])
        .pop();
    }
    b.e(1.2).f('#fff6b0').box(-128, 4, -232, -122, 8, -226, '#ff4d4d').box(-128, 4, 226, -122, 8, 232, '#4dff7a').e(0);
    return b.fertig();
  }
  /* Mühlenflügel: drehen sich um die x-Achse, Mitte bei 0 */
  function fluegel() {
    const b = bau();
    b.cyl(7, 7, -4, 10, 8, '#7a4a24');
    for (let i = 0; i < 4; i++) {
      b.push().roll((i * Math.PI) / 2);
      b.box(-2, 0, -2.5, 2, 86, 2.5, '#7a4a24');
      b.box(-1, 20, 2.5, 1, 84, 20, '#fff6e0');
      for (let j = 0; j < 4; j++) b.box(-1.5, 24 + j * 16, 2, 1.5, 26 + j * 16, 20, '#b9a47a');
      b.pop();
    }
    return b.fertig();
  }

  /* ---------- Pflanzen und Kleinkram am Boden (I.dec: Biom b, Art k) ---------- */
  function deko(bi, k) {
    const b = bau(), r = zuf(300 + bi * 31 + k * 7);
    if (bi === 0) {
      if (k > 3) {
        for (let j = 0; j < 5; j++) {
          const a = j * 1.257, c = ['#ffffff', '#ffe14d', '#ff9ac8', '#9fd0ff'][j % 4];
          b.f(c).box(
            Math.cos(a) * 3.3 - 1.6,
            5,
            Math.sin(a) * 3.3 - 1.6,
            Math.cos(a) * 3.3 + 1.6,
            7,
            Math.sin(a) * 3.3 + 1.6,
            c
          );
        }
        b.box(-0.6, 0, -0.6, 0.6, 5, 0.6, '#3a9a38');
        b.box(-1.2, 6, -1.2, 1.2, 8, 1.2, '#ffb020');
      } else if (k === 0)
        b.ball(0, 6, 0, 10, 7, 10, (n, u) => (n[1] > 0.4 ? '#4fbe4f' : u < 0.5 ? '#2f9a3e' : '#3fae45'), 0.2, k + 5);
      else
        for (let j = 0; j < 5; j++) {
          const a = r() * TAU, h = 6 + r() * 7;
          b.f(j % 2 ? '#3a9a38' : '#8ae66f')
            .tri(
              [Math.cos(a) * 4 - 2, 0, Math.sin(a) * 4],
              [Math.cos(a) * 4 + 2, 0, Math.sin(a) * 4],
              [Math.cos(a) * 5, h, Math.sin(a) * 5],
              [Math.cos(a), 0, Math.sin(a)]
            )
            .tri(
              [Math.cos(a) * 4 - 2, 0, Math.sin(a) * 4],
              [Math.cos(a) * 4 + 2, 0, Math.sin(a) * 4],
              [Math.cos(a) * 5, h, Math.sin(a) * 5],
              [-Math.cos(a), 0, -Math.sin(a)]
            );
        }
    } else if (bi === 1) {
      if (k > 2) {
        b.e(0.5)
          .ball(0, 4, 0, 3, 5, 3, () => '#e8f6ff', 0.1, k)
          .e(0);
      } else b.ball(0, 0, 0, 14, 6, 10, n => (n[1] > 0.3 ? '#ffffff' : '#dbe8fa'), 0.15, k + 9);
    } else if (bi === 2) {
      if (k > 3) {
        b.box(-8, 0, -1.5, 8, 2, 1.5, '#fff6e0');
        b.box(-10, 0, -3, -6, 3, 3, '#fff6e0');
        b.box(6, 0, -3, 10, 3, 3, '#fff6e0');
      } else if (k === 1) {
        for (const [u, w, R] of [[-5, 2, 4], [3, -2, 3], [6, 4, 2.4]])
          b.ball(u, R * 0.5, w, R, R * 0.7, R, () => '#d39a55', 0.2, u + 20);
      } else
        for (let j = 0; j < 6; j++) {
          const a = r() * TAU;
          b.f('#a47a32')
            .tri(
              [0, 0, 0],
              [Math.cos(a) * 9, 4 + r() * 4, Math.sin(a) * 9],
              [Math.cos(a + 0.3) * 9, 1, Math.sin(a + 0.3) * 9],
              [0, 1, 0]
            )
            .tri(
              [0, 0, 0],
              [Math.cos(a) * 9, 4 + r() * 4, Math.sin(a) * 9],
              [Math.cos(a + 0.3) * 9, 1, Math.sin(a + 0.3) * 9],
              [0, -1, 0]
            );
        }
    } else if (bi === 3) {
      if (k === 0) {
        b.cyl(2.5, 2.5, 0, 6, 6, '#fff6e0');
        b.ball(0, 7, 0, 7.5, 4, 7.5, (n, u) => (n[1] > 0.5 && u < 0.3 ? '#ffffff' : '#d8382f'), 0.05, k + 40);
      } else if (k === 1) {
        b.cyl(8, 7.5, 0, 7, 8, ['#8a5a28', '#d9a86a', null]);
      } else
        for (let j = 0; j < 4; j++) {
          const a = r() * TAU, R = r() * 10, c = ['#ff8a2a', '#f2503a', '#f5c02c', '#d8641c'][j];
          b.f(c).quad(
            [Math.cos(a) * R - 4, 0.6, Math.sin(a) * R],
            [Math.cos(a) * R, 0.6, Math.sin(a) * R - 2.5],
            [Math.cos(a) * R + 4, 0.6, Math.sin(a) * R],
            [Math.cos(a) * R, 0.6, Math.sin(a) * R + 2.5],
            [0, 1, 0]
          );
        }
    } else {
      if (k === 0) {
        b.cyl(7, 4, 0, 3, 7, ['#2a1c1b', '#120b0b', null]);
        b.e(1.2).f('#ffa04a').box(-1, 2.6, -1, 1, 3.2, 1, '#ffa04a').e(0);
      } else if (k === 1) {
        b.f('#2b1d3a')
          .tri([-4, 0, -3], [4, 0, -3], [0, 14, 0], [0, 0, -1])
          .tri([4, 0, -3], [2, 0, 4], [0, 14, 0], [1, 0, 1])
          .tri([2, 0, 4], [-4, 0, -3], [0, 14, 0], [-1, 0, 1]);
      } else b.ball(0, 2, 0, 9, 3, 6, (n, u) => (u < 0.15 ? '#ff6a2d' : '#1f1413'), 0.2, k + 70);
    }
    return b.fertig();
  }

  /* Alle Modelle, die per Instanz gezeichnet werden, einmal bauen */
  function alle() {
    const M = { baum: [], fels: [], deko: [] };
    for (let k = 0; k < 13; k++) M.baum[k] = baum(k);
    for (let k = 0; k < 6; k++) M.fels[k] = fels(k);
    for (let bi = 0; bi < 5; bi++) {
      M.deko[bi] = [];
      for (let k = 0; k < 5; k++) M.deko[bi][k] = deko(bi, k);
    }
    M.kiste = kiste();
    M.holz = holz();
    M.wand = wand();
    M.truhe = truhe(false);
    M.koenigstruhe = truhe(true);
    M.figur = figur();
    M.gleiter = gleiter();
    M.flugzeug = flugzeug();
    M.fluegel = fluegel();
    M.waffe = {};
    for (const k in WP) {
      M.waffe[k] = [];
      for (let r = 0; r < 6; r++) M.waffe[k][r] = waffe(k, r);
    }
    M.sache = {};
    for (const k of ['sh', 'hp', 'wd', 'kr']) M.sache[k] = sache(k);
    return M;
  }
  return { alle, bau, farbe };
})();
