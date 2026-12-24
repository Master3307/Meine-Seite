'use strict';
/* „Letzte Insel“ in 3D: Häuser und alle anderen festen Bauten der Insel. Sie werden einmal je Runde in ein großes
   Modell gebacken, in Weltkoordinaten. b ist der Baukasten aus modelle.js. */
FN.bauten3 = (() => {
  const { STUFE, ROOF, CONT, ZELT } = FN.werte;

  /* Haus: Wände 1,7 Stufen, Dach bis 2,6 Stufen. Der Grundriss ist genau der aus den Regeln. */
  function haus(b, o, y0) {
    const W = o.w / 2,
      D = o.h / 2,
      Hw = 1.7 * STUFE,
      Ht = 2.6 * STUFE,
      p = ROOF[o.c] || ROOF[0],
      z = ((Math.floor(o.x * 13 + o.y * 7) % 97) + 97) % 97;
    b.push().move(o.x, y0, o.y);
    const wand =
      o.st === 'schnee'
        ? ['#b8705f', '#8a5145']
        : o.st === 'lehm'
          ? [p[0], p[2]]
          : o.st === 'holz'
            ? [p[1], p[2]]
            : ['#fff6e0', '#e6d6b4'];
    b.box(-W, 0, -D, W, Hw, D, [null, wand[0], null]);
    b.box(-W - 1, 0, -D - 1, W + 1, 8, D + 1, [null, wand[1], null]);
    if (o.st === 'holz')
      for (let x = -W + 12; x < W; x += 15) {
        b.box(x, 8, -D - 1, x + 2.5, Hw, -D, wand[1]);
        b.box(x, 8, D, x + 2.5, Hw, D + 1, wand[1]);
      }
    /* Tür auf der Südseite (+z), Fenster auf allen Seiten */
    b.box(-12, 0, D, 12, 54, D + 1.5, '#5a3418');
    b.box(-14, 54, D, 14, 58, D + 2, '#fff6e0');
    const fenster = (x, zz, nx) => {
      if (nx) b.box(zz - 0.5, 52, x - 11, zz + 1.5, 76, x + 11, '#5fb6f2');
      else b.box(x - 11, 52, zz - 0.5, x + 11, 76, zz + 1.5, '#5fb6f2');
    };
    for (const x of [-W * 0.55, W * 0.55]) if (Math.abs(x) > 20) fenster(x, -D - 1, false);
    fenster(W * 0.55, D, false);
    for (const s of [-1, 1]) fenster(0, s > 0 ? W : -W - 1, true);
    if (o.st === 'lehm') {
      b.box(-W, Hw, -D, W, Hw + 10, D, [p[1], p[0], null]);
      b.box(-W + 8, Hw + 2, -D + 8, W - 8, Hw + 10.5, D - 8, [p[2], p[2], null]);
      b.box(W * 0.1, 60, D, W * 0.65, 64, D + 14, '#28c4b8');
      b.pop();
      return;
    }
    b.box(-W - 6, Hw, -D - 6, W + 6, Hw + 4, D + 6, [p[2], p[2], p[2]]);
    if (o.st === 'holz' || W < D) {
      const l = o.st === 'holz' && W >= D;
      if (W >= D) {
        b.f(p[0]).quad([-W - 6, Hw + 4, -D - 6], [W + 6, Hw + 4, -D - 6], [W + 6, Ht, 0], [-W - 6, Ht, 0], [0, 1, -1]);
        b.f(p[1]).quad([-W - 6, Hw + 4, D + 6], [W + 6, Hw + 4, D + 6], [W + 6, Ht, 0], [-W - 6, Ht, 0], [0, 1, 1]);
        b.f(wand[0])
          .tri([-W, Hw + 4, -D], [-W, Hw + 4, D], [-W, Ht - 4, 0], [-1, 0, 0])
          .tri([W, Hw + 4, -D], [W, Hw + 4, D], [W, Ht - 4, 0], [1, 0, 0]);
      } else {
        b.f(p[0]).quad([-W - 6, Hw + 4, -D - 6], [-W - 6, Hw + 4, D + 6], [0, Ht, D + 6], [0, Ht, -D - 6], [-1, 1, 0]);
        b.f(p[1]).quad([W + 6, Hw + 4, -D - 6], [W + 6, Hw + 4, D + 6], [0, Ht, D + 6], [0, Ht, -D - 6], [1, 1, 0]);
        b.f(wand[0])
          .tri([-W, Hw + 4, -D], [W, Hw + 4, -D], [0, Ht - 4, -D], [0, 0, -1])
          .tri([-W, Hw + 4, D], [W, Hw + 4, D], [0, Ht - 4, D], [0, 0, 1]);
      }
      void l;
    } else {
      const m = D;
      b.f(p[0]).quad(
        [-W - 6, Hw + 4, -D - 6],
        [W + 6, Hw + 4, -D - 6],
        [W - m + 6, Ht, 0],
        [-W + m - 6, Ht, 0],
        [0, 1, -1]
      );
      b.f(p[1]).quad(
        [-W - 6, Hw + 4, D + 6],
        [W + 6, Hw + 4, D + 6],
        [W - m + 6, Ht, 0],
        [-W + m - 6, Ht, 0],
        [0, 1, 1]
      );
      b.f(p[2]).tri([-W - 6, Hw + 4, -D - 6], [-W - 6, Hw + 4, D + 6], [-W + m - 6, Ht, 0], [-1, 1, 0]);
      b.f(p[0]).tri([W + 6, Hw + 4, -D - 6], [W + 6, Hw + 4, D + 6], [W - m + 6, Ht, 0], [1, 1, 0]);
    }
    if (o.st === 'schnee') {
      b.f('#ffffff');
      b.box(-W - 7, Hw + 3, -D - 7, W + 7, Hw + 7, D + 7, '#ffffff');
      for (let x = -W; x < W; x += 11)
        b.f('#dff3ff').tri(
          [x, Hw + 3, D + 7],
          [x + 6, Hw + 3, D + 7],
          [x + 3, Hw - 6 - (Math.abs(Math.floor(x * 7)) % 6), D + 7],
          [0, 0, 1]
        );
    }
    const cx = W * 0.3, cz = -D * 0.5;
    b.box(cx - 7, Ht - 30, cz - 7, cx + 7, Ht + 12, cz + 7, ['#3a1c16', '#b4604c', '#b4604c']);
    void z;
    b.pop();
  }
  /* Kisten, Container, Heu, Zelte, Burgmauern, Thron */
  function kasten(b, o, y0) {
    const W = o.w / 2, D = o.h / 2;
    b.push().move(o.x, y0, o.y);
    if (o.s === 'cont') {
      const p = CONT[o.c] || CONT[0], H = STUFE, lang = W > D;
      b.box(-W, 0, -D, W, H, D, [p[1], p[0], p[2]]);
      for (let i = -(lang ? W : D) + 8; i < (lang ? W : D) - 4; i += 12)
        lang
          ? (b.box(i, 3, -D - 1.2, i + 5, H - 3, -D, p[1]), b.box(i, 3, D, i + 5, H - 3, D + 1.2, p[1]))
          : (b.box(-W - 1.2, 3, i, -W, H - 3, i + 5, p[1]), b.box(W, 3, i, W + 1.2, H - 3, i + 5, p[1]));
      b.box(-W - 0.5, H - 3, -D - 0.5, W + 0.5, H, D + 0.5, p[2]);
      if (lang) b.box(W, 4, -D + 4, W + 1.5, H - 4, D - 4, p[2]);
      else b.box(-W + 4, 4, D, W - 4, H - 4, D + 1.5, p[2]);
    } else if (o.s === 'heu') {
      const H = 0.5 * STUFE;
      b.box(-W, 0, -D, W, H, D, ['#f6d768', '#f0cf5a', '#b98a26']);
      for (let y = 6; y < H; y += 8) b.box(-W - 0.4, y, -D - 0.4, W + 0.4, y + 2.5, D + 0.4, '#dcb542');
      for (const x of [-W * 0.45, W * 0.4]) b.box(x - 2, 0, -D - 0.8, x + 2, H + 0.8, D + 0.8, '#c2543a');
    } else if (o.s === 'zelt') {
      const p = ZELT[o.c] || ZELT[0], H = 0.85 * STUFE, lang = W >= D;
      if (lang) {
        b.f(p[0]).quad([-W, 0, -D], [W, 0, -D], [W - 7, H, 0], [-W + 7, H, 0], [0, 1, -1]);
        b.f(p[1]).quad([-W, 0, D], [W, 0, D], [W - 7, H, 0], [-W + 7, H, 0], [0, 1, 1]);
        b.f('#2b2a40').tri([W, 0, -D * 0.62], [W, 0, D * 0.62], [W - 7, H, 0], [1, 0, 0]);
        b.f(p[1]).tri([-W, 0, -D], [-W, 0, D], [-W + 7, H, 0], [-1, 0, 0]);
      } else {
        b.f(p[0]).quad([-W, 0, -D], [-W, 0, D], [0, H, D - 7], [0, H, -D + 7], [-1, 1, 0]);
        b.f(p[1]).quad([W, 0, -D], [W, 0, D], [0, H, D - 7], [0, H, -D + 7], [1, 1, 0]);
        b.f('#2b2a40').tri([-W * 0.62, 0, D], [W * 0.62, 0, D], [0, H, D - 7], [0, 0, 1]);
        b.f(p[1]).tri([-W, 0, -D], [W, 0, -D], [0, H, -D + 7], [0, 0, -1]);
      }
    } else if (o.s === 'burg') {
      const H = 2.2 * STUFE, lang = W > D, L = lang ? W : D;
      b.box(-W, 0, -D, W, H, D, ['#b9b3d3', '#8f88ab', '#5f5879']);
      b.box(-W - 1, 0, -D - 1, W + 1, 10, D + 1, '#5f5879');
      for (let y = 22; y < H - 8; y += 24)
        lang
          ? b.box(-W - 0.6, y, -D - 0.6, W + 0.6, y + 2, D + 0.6, '#7f789b')
          : b.box(-W - 0.6, y, -D - 0.6, W + 0.6, y + 2, D + 0.6, '#7f789b');
      for (let i = -L + 4; i < L - 8; i += 24) {
        const a = i, e = Math.min(L - 2, i + 13);
        lang
          ? b.box(a, H, -D, e, H + 16, D, ['#c6c0dd', '#9e97bb', null])
          : b.box(-W, H, a, W, H + 16, e, ['#c6c0dd', '#9e97bb', null]);
      }
    } else if (o.s === 'thron') {
      const H = 1.2 * STUFE;
      b.box(-W, 0, -D, W, 22, D, ['#ffd21f', '#b97a0c', '#8a5a0c']);
      b.box(-W + 6, 22, -D + 6, W - 6, 30, D - 6, '#c8263f');
      b.box(-W, 22, -D, W, H, -D + 10, ['#ffd21f', '#b97a0c', '#b97a0c']);
      for (const s of [-1, 0, 1])
        b.f('#fff27a')
          .e(0.5)
          .ball(s * (W - 6), H + 5, -D + 5, 5, 5, 5, () => '#fff27a', 0, s + 5)
          .e(0);
    } else if (o.s === 'kiste') {
      b.box(-W, 0, -D, W, 0.45 * STUFE, D, ['#c48f4e', '#c48f4e', '#8a5a28']);
    } else if (o.s === 'holz') {
      b.box(-W, 0, -D, W, 0.55 * STUFE, D, ['#e8b676', '#c48a4a', '#87552a']);
    }
    b.pop();
  }
  /* Runde Bauten: Turm, Pfeiler, Mühle, Brunnen, Lagerfeuer, Lava, Leuchtturm, Schneemann */
  function rund(b, o, y0, t = 0) {
    const r = o.r;
    b.push().move(o.x, y0, o.y);
    if (o.t === 'tower') {
      const H = (r > 30 ? 4.5 : 3.2) * STUFE;
      b.cyl(r, r * 0.92, 0, H - 30, 10, ['#8f88ab', null, null]);
      b.cyl(r * 1.08, r * 1.08, H - 34, H - 22, 10, ['#a39cc2', '#c6c0dd', '#5f5879']);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU;
        b.box(
          Math.cos(a) * r * 0.98 - 5,
          H - 22,
          Math.sin(a) * r * 0.98 - 5,
          Math.cos(a) * r * 0.98 + 5,
          H - 10,
          Math.sin(a) * r * 0.98 + 5,
          '#c6c0dd'
        );
      }
      b.cyl(r * 0.95, 0, H - 22, H + r * 1.6, 10, '#7340e6');
      b.f('#ffd21f')
        .e(0.6)
        .ball(0, H + r * 1.6 + 5, 0, 5, 5, 5, () => '#ffd21f', 0, 7)
        .e(0);
      for (let y = 40; y < H - 40; y += 60)
        b.e(1.2)
          .box(r * 0.9, y, -4, r * 0.98, y + 12, 4, '#ffcf6b')
          .e(0);
    } else if (o.t === 'pfeiler') {
      const H = 2.5 * STUFE;
      b.cyl(r, r * 0.9, 0, H - 12, 8, ['#9a93b6', null, null]);
      b.cyl(r * 1.25, r * 1.25, H - 12, H, 8, ['#d6d0ea', '#bbb4d3', '#655e80']);
      b.e(1.6)
        .f('#ffb040')
        .ball(0, H + 8, 0, 6, 9, 6, () => '#ffcf6b', 0.2, 9)
        .e(0);
    } else if (o.t === 'mill') {
      const H = 3.2 * STUFE;
      b.cyl(r, r * 0.72, 0, H - 20, 8, ['#fff6e0', null, null]);
      b.cyl(r * 0.86, 0, H - 20, H + 26, 8, '#ff6a6e');
      b.box(r * 0.62, 0, -10, r * 0.95, 44, 10, '#7a4a24');
      b.box(r * 0.66, 90, -8, r * 0.86, 110, 8, '#5fb6f2');
    } else if (o.t === 'well') {
      const H = 0.4 * STUFE;
      b.cyl(r, r, 0, H, 12, ['#b3bcd6', null, null]);
      b.cyl(r * 0.74, r * 0.74, H - 2, H, 12, [null, '#dfe6f6', null]);
      const ring = [];
      for (let i = 0; i < 12; i++) ring.push([Math.cos((i / 12) * TAU) * r, Math.sin((i / 12) * TAU) * r]);
      for (let i = 0; i < 12; i++) {
        const a = ring[i], e = ring[(i + 1) % 12];
        b.f('#dfe6f6').quad(
          [a[0], H, a[1]],
          [e[0], H, e[1]],
          [e[0] * 0.74, H, e[1] * 0.74],
          [a[0] * 0.74, H, a[1] * 0.74],
          [0, 1, 0]
        );
      }
      b.e(0.15)
        .f('#2f9df5')
        .poly(
          [...Array(12)].map((_, i) => [
            Math.cos((i / 12) * TAU) * r * 0.74, H - 8, Math.sin((i / 12) * TAU) * r * 0.74,
          ]),
          [0, 1, 0]
        )
        .e(0);
    } else if (o.t === 'fire') {
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU;
        b.ball(
          Math.cos(a) * 15,
          3,
          Math.sin(a) * 15,
          5,
          4,
          5,
          (n, u) => (u < 0.5 ? '#8b8aa0' : '#6d6c84'),
          0.2,
          i + 11
        );
      }
      for (let i = 0; i < 3; i++)
        b.push()
          .turn(i * 2.1)
          .move(0, 4, 0)
          .tilt(0.25)
          .box(-12, -2, -2, 12, 2, 2, '#6b4422')
          .pop();
    } else if (o.t === 'lava') {
      const H = 0.25 * STUFE;
      b.cyl(r * 1.12, r * 1.06, 0, H, 12, ['#241817', '#3a2a28', null]);
      b.e(2.2)
        .f('#ff5a1a')
        .poly(
          [...Array(12)].map((_, i) => [
            Math.cos((i / 12) * TAU) * r * 0.98, H * 0.55, Math.sin((i / 12) * TAU) * r * 0.98,
          ]),
          [0, 1, 0]
        )
        .e(0);
      for (let i = 0; i < 5; i++) {
        const a = i * 1.7, R = r * (0.3 + (i % 3) * 0.18);
        b.e(3)
          .f('#ffb040')
          .box(
            Math.cos(a) * R - 3,
            H * 0.55 + 0.2,
            Math.sin(a) * R - 3,
            Math.cos(a) * R + 3,
            H * 0.55 + 0.9,
            Math.sin(a) * R + 3,
            '#ffd060'
          )
          .e(0);
      }
    } else if (o.t === 'leucht') {
      const H = 6 * STUFE;
      for (let i = 0; i < 6; i++) {
        const y = (i * (H - 60)) / 6;
        b.cyl(r * (1 - i * 0.05), r * (1 - (i + 1) * 0.05), y, y + (H - 60) / 6, 10, [
          i % 2 ? '#e0303c' : '#ffffff', null, null,
        ]);
      }
      b.cyl(r * 0.75, r * 0.75, H - 60, H - 56, 10, ['#2a2f45', '#2a2f45', null]);
      b.e(2.5)
        .cyl(r * 0.55, r * 0.55, H - 56, H - 26, 10, ['#fff3b0', null, null])
        .e(0);
      b.cyl(r * 0.7, 0, H - 26, H, 10, '#e0303c');
    } else if (o.t === 'mann') {
      b.ball(0, 14, 0, r, 13, r, () => '#ffffff', 0.05, 3);
      b.ball(0, 36, 0, r * 0.72, 11, r * 0.72, () => '#f4f9ff', 0.05, 4);
      b.ball(0, 55, 0, r * 0.52, 9, r * 0.52, () => '#ffffff', 0.05, 5);
      b.box(r * 0.45, 53, -1.6, r * 0.45 + 12, 57, 1.6, '#ff8a1f');
      b.box(r * 0.42, 58, -5, r * 0.52, 61, -2, '#1b2340').box(r * 0.42, 58, 2, r * 0.52, 61, 5, '#1b2340');
      b.push()
        .move(0, 38, 0)
        .roll(0.9)
        .box(-1.5, 0, -1.5, 1.5, 26, 1.5, '#6b4a26')
        .pop()
        .push()
        .move(0, 38, 0)
        .roll(-0.9)
        .box(-1.5, 0, -1.5, 1.5, 26, 1.5, '#6b4a26')
        .pop();
      b.box(-r * 0.5, 62, -r * 0.5, r * 0.5, 64, r * 0.5, '#c23a4a');
      b.box(-r * 0.38, 64, -r * 0.38, r * 0.38, 74, r * 0.38, '#c23a4a');
    } else if (o.t === 'rock') {
    }
    void t;
    b.pop();
  }
  /* Brücke und Steg: Holzplanken STEG über dem Boden */
  function planken(b, P, h) {
    const [a, c, d, e] = P, L = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(2, Math.round(L / 14));
    for (let i = 0; i < n; i++) {
      const u = i / n,
        v = (i + 0.85) / n,
        A = [a[0] + (c[0] - a[0]) * u, a[1] + (c[1] - a[1]) * u],
        Bq = [a[0] + (c[0] - a[0]) * v, a[1] + (c[1] - a[1]) * v],
        Dq = [e[0] + (d[0] - e[0]) * v, e[1] + (d[1] - e[1]) * v],
        Eq = [e[0] + (d[0] - e[0]) * u, e[1] + (d[1] - e[1]) * u];
      b.prism([A, Bq, Dq, Eq], h - 5, h, [i % 2 ? '#9a6230' : '#8a5426', i % 2 ? '#c48a4a' : '#b77a3c', '#6b4422']);
    }
    for (const [p, q] of [[a, c], [e, d]]) {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(2, Math.round(l / 60));
      for (let i = 0; i <= n; i++) {
        const x = p[0] + ((q[0] - p[0]) * i) / n, z = p[1] + ((q[1] - p[1]) * i) / n;
        b.box(x - 3, -20, z - 3, x + 3, h + 22, z + 3, '#6b4422');
      }
      const nx = q[1] - p[1], nz = -(q[0] - p[0]), k = Math.hypot(nx, nz);
      b.f('#c48a4a')
        .quad(
          [p[0], h + 18, p[1]],
          [q[0], h + 18, q[1]],
          [q[0], h + 22, q[1]],
          [p[0], h + 22, p[1]],
          [nx / k, 0, nz / k]
        )
        .quad(
          [p[0], h + 18, p[1]],
          [q[0], h + 18, q[1]],
          [q[0], h + 22, q[1]],
          [p[0], h + 22, p[1]],
          [-nx / k, 0, -nz / k]
        );
    }
  }
  return { haus, kasten, rund, planken };
})();
