'use strict';
/* „Letzte Insel“: das Gelände. Umrisse, Hügel mit Rampen, Höhe und Wasser an einer Stelle, dazu das Raster, das
   Hindernisse schnell findet. Läuft auch auf dem Server. */
FN.gelaende = (() => {
  const { BI, CELL } = FN.werte;

  const polar = (a, r) => [Math.cos(a) * r, Math.sin(a) * r],
    off = (x, y, a, r) => [x + Math.cos(a) * r, y + Math.sin(a) * r];
  const path = r => {
    const q = new Path2D();
    r.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y)));
    q.closePath();
    return q;
  };
  const blob = (x, y, r, n, j = 0.1) => {
    const b = rnd(0, TAU);
    return [...Array(n)].map((_, i) => off(x, y, b + (i / n) * TAU, r * rnd(1 - j, 1 + j)));
  };
  const inPoly = (p, x, y) => {
    let r = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [a, b] = p[i], [c, d] = p[j];
      if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) r = !r;
    }
    return r;
  };
  /* Abstand vom Mittelpunkt bis zum Rand in Richtung (nx, ny) */
  const edge = (p, x, y, nx, ny) => {
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length], ex = b[0] - a[0], ey = b[1] - a[1], k = nx * ey - ny * ex;
      if (Math.abs(k) < 1e-6) continue;
      const A = a[0] - x, B = a[1] - y, d = (A * ey - B * ex) / k, u = (A * ny - B * nx) / k;
      if (d > 0 && u >= 0 && u <= 1) return d;
    }
    return 0;
  };
  /* Bergstufen von unten nach oben: Fläche, hell, mittel, dunkel, dazu drei Töne für die Felswand */
  const BERG = [
    [
      ['#86e26a', '#a9f28c', '#6ed257', '#4ba83f'], ['#9bd66b', '#b9ea8a', '#84c65a', '#5f9c42'],
      ['#c9c2ad', '#ddd7c4', '#b3ab94', '#8a8370'], ['#ffffff', '#ffffff', '#e3ecf8', '#b9cbe4'],
    ],
    [
      ['#f4f8ff', '#ffffff', '#dde8f8', '#b6c9e6'], ['#f8fbff', '#ffffff', '#e4edf9', '#bccde8'],
      ['#ffffff', '#ffffff', '#e9f1fb', '#c4d4ec'], ['#ffffff', '#ffffff', '#eef4fc', '#cbd9ee'],
    ],
    [
      ['#f3c27e', '#ffd9a3', '#e5ad62', '#c78a45'], ['#e8a35f', '#f6bb7b', '#d68f4e', '#b0703a'],
      ['#d98a4c', '#ea9f60', '#c4773e', '#9c5a2c'], ['#cc7a40', '#df8f52', '#b66934', '#8e4f26'],
    ],
    [
      ['#dccb62', '#eee085', '#c4b046', '#94812c'], ['#cfa94e', '#e3c06a', '#b89040', '#8c6c2c'],
      ['#b5ab98', '#ccc3b0', '#9f9584', '#7a7262'], ['#ffffff', '#ffffff', '#e6edf6', '#bccbe0'],
    ],
    [
      ['#80655f', '#9c8078', '#6c524d', '#463330'], ['#6f5650', '#8a6e67', '#5d4641', '#3c2b28'],
      ['#5e4843', '#785e57', '#4f3b37', '#332422'], ['#4f3c38', '#684f49', '#42312d', '#2b1e1c'],
    ],
  ];
  const FELS = [
    ['#b9a58a', '#8f7c62', '#665742'], ['#a9bedd', '#8199c2', '#5c7298'], ['#c9784a', '#a65d34', '#7c4222'],
    ['#a88a5a', '#7f663f', '#574429'], ['#5d4642', '#3e2d2a', '#271b19'],
  ];
  /* Anhöhe (lv 1) oder Senke (lv -1). ramps sind Richtungen, in denen man ohne Klettern hinauf- oder hinabkommt. */
  function hill(x, y, R, lv, b, ramps, o = {}) {
    const n = o.n || irnd(10, 13),
      a0 = rnd(0, TAU),
      ca = Math.cos(o.rot || 0),
      sa = Math.sin(o.rot || 0),
      B = BI[b],
      D = lv > 0 ? 30 : 24,
      s = lv > 0 ? 1 : -1,
      hi = o.pal || B.hi,
      cl = o.cl || B.cl;
    const pts = [...Array(n)].map((_, i) => {
      const a = a0 + (i / n) * TAU,
        r = R * (o.j ? rnd(1 - o.j, 1 + o.j * 0.5) : rnd(0.9, 1.06)),
        u = Math.cos(a) * r * (o.sx || 1),
        v = Math.sin(a) * r;
      return [x + u * ca - v * sa, y + u * sa + v * ca];
    });
    const q = {
      x,
      y,
      lv,
      b,
      pts,
      path: path(pts),
      R: Math.max(...pts.map(p => Math.hypot(p[0] - x, p[1] - y))),
      ramps: [],
      face: [],
      rim: [],
      top: hi[0],
      st: o.st || 0,
    };
    pts.forEach((p, i) => {
      const e = pts[(i + 1) % n],
        dx = e[0] - p[0],
        dy = e[1] - p[1],
        l = Math.hypot(dx, dy) || 1,
        nx = dy / l,
        ny = -dx / l,
        lit = -nx * 0.6 - ny * 0.8,
        k = lv > 0 ? 0.8 : 0.87,
        m = z => [lerp(x, z[0], k), lerp(y, z[1], k)];
      if (ny * s > 0.02)
        q.face.push([[p, e, [e[0], e[1] + D], [p[0], p[1] + D]], cl[nx * s < -0.3 ? 0 : nx * s > 0.3 ? 2 : 1]]);
      q.rim.push([
        [p, e, m(e), m(p)],
        lv > 0
          ? hi[lit > 0.3 ? 1 : lit < -0.3 ? 3 : 2]
          : lit > 0.3
            ? '#0000002e'
            : lit < -0.3
              ? '#ffffff2b'
              : '#00000014',
      ]);
    });
    for (const a of ramps) {
      const nx = Math.cos(a),
        ny = Math.sin(a),
        d = edge(pts, x, y, nx, ny),
        W = o.rw || 46,
        l = o.rl || 92,
        X = x + nx * d,
        Y = y + ny * d,
        step = [],
        at = (u, v) => [X + nx * s * u - ny * v, Y + ny * s * u + nx * v];
      for (let i = 0; i < 6; i++) {
        const u = i ? (i * l) / 6 : -8, v = ((i + 1) * l) / 6, wa = W + i * 1.5, wb = wa + 1.5;
        step.push([at(u, wa), at(u, -wa), at(v, -wb), at(v, wb)]);
      }
      q.ramps.push({ x: X, y: Y, nx: nx * s, ny: ny * s, l, w: W, step, foot: at(l + 14, 0) });
    }
    return q;
  }
  const slope = (q, x, y) => {
    for (const r of q.ramps) {
      const dx = x - r.x, dy = y - r.y, u = dx * r.nx + dy * r.ny;
      if (u > -34 && u < r.l && Math.abs(dx * r.ny - dy * r.nx) < r.w) return 1 - clamp(u / r.l, 0, 1);
    }
    return 0;
  };

  /* Grobes Raster für Höhen und Wasser, damit jede Abfrage nur die Nachbarschaft prüft */
  const HC = 256,
    hk = (i, j) => (i + 64) * 128 + j + 64;
  function merke(m, x, y, r, o) {
    for (let i = Math.floor((x - r) / HC); i <= Math.floor((x + r) / HC); i++)
      for (let j = Math.floor((y - r) / HC); j <= Math.floor((y + r) / HC); j++) {
        const k = hk(i, j), l = m.get(k);
        l ? l.push(o) : m.set(k, [o]);
      }
  }
  const neben = (m, x, y) => m.get(hk(Math.floor(x / HC), Math.floor(y / HC))) || NONE;
  const huegel = (I, q) => {
    I.hills.push(q);
    merke(I.hc, q.x, q.y, q.R + 112, q);
    return q;
  };
  function high(I, x, y) {
    let z = 0;
    for (const q of neben(I.hc, x, y)) {
      const dx = x - q.x, dy = y - q.y, m = q.R + 112;
      if (dx * dx + dy * dy > m * m) continue;
      const i = inPoly(q.pts, x, y);
      if (q.lv > 0) z += i ? 1 : slope(q, x, y);
      else if (i) z -= 1 - slope(q, x, y);
    }
    return z;
  }
  const H = (x, y) => high(FN.g.I, x, y);
  /* Wasser: Seen und Flüsse. Stege und Brücken sind trocken. */
  const strecke = (x, y, a, b) => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      u = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    return Math.hypot(a[0] + dx * u - x, a[1] + dy * u - y);
  };
  function nass(I, x, y) {
    let n = false;
    for (const q of neben(I.wc, x, y)) {
      if (q.dry) {
        if (inPoly(q.dry, x, y)) return false;
        continue;
      }
      if (n) continue;
      if (q.a) {
        if (strecke(x, y, q.a, q.b) < q.hw) n = true;
      } else {
        const dx = x - q.x, dy = y - q.y, d = dx * dx + dy * dy;
        if (d < q.R * q.R && d > q.isle * q.isle && inPoly(q.pts, x, y)) n = true;
      }
    }
    return n;
  }
  const wet = (x, y) => nass(FN.g.I, x, y);
  const inside = (x, y, f = 0.985) => Math.hypot(x, y) < FN.g.I.cr(Math.atan2(y, x)) * f;

  /* Raster: jedes Hindernis liegt in allen Feldern, die es berührt */
  const NONE = [],
    cell = (i, j) => (i + 64) * 128 + j + 64,
    at = (x, y) => FN.g.I.cell.get(cell(Math.floor(x / CELL), Math.floor(y / CELL))) || NONE;
  function cells(o, f) {
    const r = (o.w ? Math.hypot(o.w, o.h) / 2 : o.r) + 36;
    for (let i = Math.floor((o.x - r) / CELL); i <= Math.floor((o.x + r) / CELL); i++)
      for (let j = Math.floor((o.y - r) / CELL); j <= Math.floor((o.y + r) / CELL); j++) f(cell(i, j));
  }
  const join = (I, o) =>
    cells(o, k => {
      const l = I.cell.get(k);
      l ? l.push(o) : I.cell.set(k, [o]);
    });
  const del = (I, o) => {
    const i = I.ob.indexOf(o);
    if (i < 0) return;
    I.ob.splice(i, 1);
    cells(o, k => {
      const l = I.cell.get(k), j = l ? l.indexOf(o) : -1;
      if (j >= 0) l.splice(j, 1);
    });
  };
  const hitBox = (o, x, y, r) => {
    const dx = x - o.x, dy = y - o.y;
    if (o.w) return Math.abs(dx) < o.w / 2 + r && Math.abs(dy) < o.h / 2 + r;
    if (o.t === 'wall') {
      const c = Math.cos(o.a), s = Math.sin(o.a);
      return Math.abs(dx * c + dy * s) < 8 + r && Math.abs(-dx * s + dy * c) < 44 + r;
    }
    return dx * dx + dy * dy < (o.r + r) ** 2;
  };
  return {
    polar, off, path, blob, inPoly, edge, BERG, FELS, hill, merke, huegel, high, H, nass, wet, inside, NONE, cell, at,
    join, del, hitBox,
  };
})();
