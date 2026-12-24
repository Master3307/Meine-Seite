'use strict';
/* „Letzte Insel“ in 3D: baut aus der Insel der Runde die Welt für die Bildmaschine, einmal je Runde.
   Boden: eine große Textur (gemalt wie die 2D-Karte) auf einer flachen Ebene, die Küste fällt zum Meer ab.
   Hügel und Senken genau nach den Regeln (H): Deckel, Felswände, Rampen. Häuser, Mauern, Türme werden einmal gebacken.
   Dazu das Wasser und das Licht der Tageszeit. */
FN.welt = (() => {
  const { BI, STUFE } = FN.werte;
  const { inPoly, off, edge, wet, H, at } = FN.gelaende;
  const { spr } = FN.zeichnen;
  const { stueck } = FN.boden;
  const { alle, bau } = FN.modelle;
  const { haus, kasten, rund, planken } = FN.bauten3;
  const R = FN.hoehe;

  const S = 3600,
    FERN = 5200;
  let M = null, W = null;
  const modelle = () => M || (M = alle());
  const pfad = P => {
    const q = new Path2D();
    P.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y)));
    q.closePath();
    return q;
  };
  /* Wie viele Anhöhen umschließen diesen Hügel: darauf steht er */
  /* Auf wie vielen Hügeln steht dieser? Gezählt wird ein Hügel, der die meisten Randpunkte enthält (bei Bergen liegen
     die Ringe ineinander) */
  const basis = (I, q) =>
    q.b3 ??
    (q.b3 =
      q.lv > 0
        ? I.hills.filter(
            h => h !== q && h.lv > 0 && q.pts.filter(p => inPoly(h.pts, p[0], p[1])).length > q.pts.length * 0.6
          ).length
        : 0);
  /* Felsfarbe der Hügelwand (mittlerer Ton aus 2D) */
  function klippe(q) {
    const s = q.lv > 0 ? 1 : -1;
    for (const [p, col] of q.face) {
      const a = p[0], e = p[1], l = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1;
      if (Math.abs(((e[1] - a[1]) / l) * s) <= 0.3) return col;
    }
    return BI[q.b].cl[1];
  }
  const kueste = d => (d <= 0 ? 0 : -Math.min(d * 0.12 + Math.max(d - 120, 0) * 0.4 + Math.max(d - 400, 0) * 0.6, 600));

  /* ---------- Bodentextur: die Insel von oben, wie in 2D gemalt ----------
     Alpha: 1 Boden, ~0,6 Eis (glänzt), ~0,2 Loch für eine Senke (die Ebene wird dort nicht gezeichnet). */
  function bodenBild(I, N) {
    const B = spr.boden, cv = document.createElement('canvas');
    cv.width = cv.height = N;
    const c = cv.getContext('2d'),
      k = N / (2 * S),
      fill = (p, col) => {
        c.fillStyle = col;
        c.fill(p);
      },
      muster = (p, i) => {
        if (B && B[i])
          try {
            c.fillStyle = B[i];
            c.fill(p);
          } catch (e) {}
      };
    c.setTransform(k, 0, 0, k, N / 2, N / 2);
    c.fillStyle = '#c9b07a';
    c.fillRect(-S, -S, 2 * S, 2 * S);
    fill(I.shallow, '#d8c08a');
    fill(I.foam, '#e6d09a');
    fill(I.sand, '#ffe08a');
    muster(I.sand, 7);
    c.save();
    c.clip(I.grass);
    I.sect.forEach(q => fill(q.p, BI[q.b].g));
    I.tri.forEach(q => fill(q.p, q.c));
    I.sect.forEach(q => muster(q.p, q.b));
    c.restore();
    const weg = new Path2D();
    I.roads.forEach(r => r.forEach((p, i) => (i ? weg.lineTo(...p) : weg.moveTo(...p))));
    c.lineJoin = 'round';
    c.lineCap = 'round';
    for (const [b, col] of [[50, '#0000001f'], [45, '#cdb077'], [39, '#eed9a6']]) {
      c.strokeStyle = col;
      c.lineWidth = b;
      c.stroke(weg);
    }
    if (B && B[6])
      try {
        c.strokeStyle = B[6];
        c.lineWidth = 39;
        c.stroke(weg);
      } catch (e) {}
    c.setLineDash([22, 34]);
    c.strokeStyle = '#dcc18a';
    c.lineWidth = 3;
    c.stroke(weg);
    c.setLineDash([]);
    c.lineJoin = 'miter';
    c.lineCap = 'butt';
    I.pads.forEach(p => {
      fill(p.p, '#e3c98d');
      muster(p.p, 6);
      c.strokeStyle = '#c9ad74';
      c.lineWidth = 3;
      c.stroke(p.p);
    });
    for (const q of [...I.hills].sort((a, b) => basis(I, a) - basis(I, b)))
      if (q.lv > 0) {
        const mu =
          q.mu ??
          (q.mu = /^#f[4-9a-f]f[4-9a-f]ff|^#ffffff/.test(q.top)
            ? 1
            : q.top === '#c9c2ad' || q.top === '#b5ab98'
              ? 5
              : q.b);
        fill(q.path, q.top);
        muster(q.path, mu);
      } else {
        fill(q.path, BI[q.b].lo);
        muster(q.path, q.b);
      }
    for (const q of I.lakes) {
      const um = (f, col) => {
        c.save();
        c.translate(q.x, q.y);
        c.scale(f, f);
        c.translate(-q.x, -q.y);
        fill(q.path, col);
        c.restore();
      };
      um(1.09, q.eis ? '#d7ecfb' : '#e9d7a0');
      um(1.04, q.eis ? '#c4def5' : '#d6c288');
      if (q.eis) {
        fill(q.path, '#bfe3ff');
        um(0.62, '#b3dcfb');
        c.strokeStyle = '#f4fbff';
        c.lineWidth = 6;
        c.stroke(q.path);
        const kk = q.R / 224;
        c.strokeStyle = '#ffffffb0';
        c.lineWidth = 2.5;
        c.beginPath();
        for (let i = 0; i < 6; i++) {
          const [a, b] = off(q.x, q.y, i * 1.05, 40 * kk),
            [u, v] = off(q.x, q.y, i * 1.05 + 0.3, 130 * kk),
            [e, f] = off(q.x, q.y, i * 1.05 + 0.5, 90 * kk);
          c.moveTo(a, b);
          c.lineTo(u, v);
          c.moveTo((a + u) / 2, (b + v) / 2);
          c.lineTo(e, f);
        }
        c.stroke();
        for (const [a, b] of q.loch || [])
          for (const [r, col, o] of [[13, '#e8f6ff', 0], [11, '#2f86d6', 0], [4, '#7cc6ff', -3]]) {
            c.fillStyle = col;
            c.beginPath();
            c.arc(a + o, b + o, r, 0, TAU);
            c.fill();
          }
      } else {
        fill(q.path, '#2f948e');
        um(0.74, '#288690');
        um(0.5, '#217784');
      }
      if (q.land) fill(q.land, '#ffe08a');
    }
    for (const r of I.rivers) {
      fill(r.ufer, '#e9d7a0');
      fill(r.path, '#2f948e');
      const mp = new Path2D();
      r.pts.forEach(([a, b], i) => (i ? mp.lineTo(a, b) : mp.moveTo(a, b)));
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.strokeStyle = '#288690';
      c.lineWidth = 32;
      c.stroke(mp);
      c.strokeStyle = '#217784';
      c.lineWidth = 14;
      c.stroke(mp);
      c.lineCap = 'butt';
      c.lineJoin = 'miter';
    }
    for (const q of I.floor)
      try {
        c.save();
        stueck(c, q);
        c.restore();
      } catch (e) {
        c.restore();
      }
    /* Eis glänzt, Senken werden zum Loch (etwas kleiner als der Rand, damit keine Fuge bleibt) */
    c.globalCompositeOperation = 'destination-out';
    c.globalAlpha = 0.4;
    for (const q of I.lakes) if (q.eis) c.fill(q.path);
    c.globalAlpha = 0.8;
    const d = (2.5 * 2 * S) / N;
    for (const q of I.hills)
      if (q.lv < 0)
        c.fill(
          pfad(
            q.pts.map(([a, b]) => {
              const u = a - q.x, v = b - q.y, l = Math.hypot(u, v) || 1, f = Math.max(0, 1 - d / l);
              return [q.x + u * f, q.y + v * f];
            })
          )
        );
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    return cv;
  }

  /* ---------- Feste Welt ---------- */
  /* Wo die Wand eines Hügels fehlt, weil dort eine Rampe ist: Stücke der Kante p→e, die bleiben */
  const band = (a, b, lo, hi) => {
    if (Math.abs(b) < 1e-9) return a > lo && a < hi ? [0, 1] : null;
    let t0 = (lo - a) / b, t1 = (hi - a) / b;
    if (t0 > t1) [t0, t1] = [t1, t0];
    t0 = Math.max(t0, 0);
    t1 = Math.min(t1, 1);
    return t0 < t1 ? [t0, t1] : null;
  };
  function frei(q, p, e) {
    let seg = [[0, 1]];
    for (const r of q.ramps) {
      const ux = p[0] - r.x,
        uy = p[1] - r.y,
        dx = e[0] - p[0],
        dy = e[1] - p[1],
        A = band(ux * r.ny - uy * r.nx, dx * r.ny - dy * r.nx, -r.w, r.w),
        B = A && band(ux * r.nx + uy * r.ny, dx * r.nx + dy * r.ny, -34, r.l);
      if (!B) continue;
      const lo = Math.max(A[0], B[0]), hi = Math.min(A[1], B[1]);
      if (lo >= hi) continue;
      seg = seg.flatMap(([a, b]) => {
        const o = [];
        if (lo > a) o.push([a, Math.min(b, lo)]);
        if (hi < b) o.push([Math.max(a, hi), b]);
        return o.filter(([s, t]) => t - s > 1e-4);
      });
    }
    return seg;
  }
  /* Rampe: schräge Fläche mit Stufenfarben, Seitenwände aus Fels. Höhe genau wie slope() in den Regeln, 1 Einheit
     tiefer gegen Flimmern. */
  function rampe(b, q, r, bas, cl) {
    const hoch = q.lv > 0,
      at = (u, v) => [r.x + r.nx * u + r.ny * v, r.y + r.ny * u - r.nx * v],
      H = u => (hoch ? bas + 1 - clamp(u / r.l, 0, 1) : -clamp(u / r.l, 0, 1)) * STUFE - 1,
      unten = hoch ? bas * STUFE - 2 : -STUFE - 2;
    const U = [-34, 0, 1, 2, 3, 4, 5, 6].map(i => (i <= 0 ? i : (i * r.l) / 6)),
      P = (u, v, y) => {
        const [a, c] = at(u, v);
        return [a, y, c];
      };
    for (let i = 0; i < U.length - 1; i++) {
      const u0 = U[i], u1 = U[i + 1], h0 = H(u0), h1 = H(u1);
      b.x(0)
        .f(i && i % 2 === 0 ? '#d9bd86' : '#ecd5a3')
        .quad(P(u0, -r.w, h0), P(u0, r.w, h0), P(u1, r.w, h1), P(u1, -r.w, h1), [0, 1, 0]);
      b.x(2).f(cl);
      for (const s of [-1, 1])
        b.quad(P(u0, s * r.w, unten), P(u1, s * r.w, unten), P(u1, s * r.w, h1), P(u0, s * r.w, h0), [
          r.ny * s, 0, -r.nx * s,
        ]);
    }
  }
  function welt(I) {
    const cr = I.cr,
      A = 240,
      bd = bau(),
      b = bau(),
      L = [0, 8, 20, 40, 70, 110, 170, 260, 400, 650, 1100, 2000, 3500];
    /* Ebene bis zur Küste und die Küste, die zum Meer abfällt (beide ohne Schatten zu werfen) */
    bd.x(-1).f([1, 1, 1]);
    for (let i = 0; i < A; i++) {
      const a0 = (i / A) * TAU, a1 = ((i + 1) / A) * TAU, c0 = cr(a0), c1 = cr(a1);
      bd.tri(
        [0, 0, 0],
        [Math.cos(a0) * c0, 0, Math.sin(a0) * c0],
        [Math.cos(a1) * c1, 0, Math.sin(a1) * c1],
        [0, 1, 0]
      );
    }
    bd.x(-2);
    for (let i = 0; i < A; i++) {
      const a0 = (i / A) * TAU,
        a1 = ((i + 1) / A) * TAU,
        c0 = cr(a0),
        c1 = cr(a1),
        P = (a, cc, d) => [Math.cos(a) * (cc + d), kueste(d), Math.sin(a) * (cc + d)];
      for (let j = 0; j < L.length - 1; j++)
        bd.quad(P(a0, c0, L[j]), P(a1, c1, L[j]), P(a1, c1, L[j + 1]), P(a0, c0, L[j + 1]), [0, 1, 0]);
    }
    /* Hügel und Senken */
    for (const q of I.hills) {
      const bas = basis(I, q),
        s = q.lv > 0 ? 1 : -1,
        y1 = q.lv > 0 ? (bas + 1) * STUFE : 0,
        y0 = q.lv > 0 ? bas * STUFE : -STUFE,
        cl = klippe(q),
        P = q.pts,
        n = P.length,
        yc = q.lv > 0 ? y1 : y0;
      b.x(-2).f([1, 1, 1]);
      for (let i = 0; i < n; i++) {
        const p = P[i], e = P[(i + 1) % n];
        b.tri([q.x, yc, q.y], [p[0], yc, p[1]], [e[0], yc, e[1]], [0, 1, 0]);
      }
      b.x(2).f(cl);
      for (let i = 0; i < n; i++) {
        const p = P[i], e = P[(i + 1) % n], dx = e[0] - p[0], dy = e[1] - p[1];
        for (const [t0, t1] of frei(q, p, e)) {
          const a = [p[0] + dx * t0, p[1] + dy * t0], c = [p[0] + dx * t1, p[1] + dy * t1];
          b.quad(
            [a[0], y0 - (s > 0 ? 2 : 0), a[1]],
            [c[0], y0 - (s > 0 ? 2 : 0), c[1]],
            [c[0], y1 + (s < 0 ? 0.5 : 0), c[1]],
            [a[0], y1 + (s < 0 ? 0.5 : 0), a[1]],
            [dy * s, 0, -dx * s]
          );
        }
      }
      for (const r of q.ramps) rampe(b, q, r, bas, cl);
    }
    /* Häuser, Container, Mauern, Türme ... (was nicht kaputt gehen kann) */
    b.x(0).e(0);
    for (const o of I.ob) {
      const y0 = R.mass(o).u * STUFE;
      if (o.t === 'house') haus(b, o, y0);
      else if (o.t === 'box') {
        if (o.s !== 'kiste' && o.s !== 'holz') kasten(b, o, y0);
      } else if (o.t !== 'tree' && o.t !== 'rock' && o.t !== 'wall') rund(b, o, y0);
      b.x(0).e(0);
    }
    const h = R.STEG * STUFE;
    for (const br of I.bridges) planken(b, br.pts, h);
    for (const q of I.lakes)
      if (q.dock) {
        const d = q.dock;
        planken(b, [d[1], d[2], d[3], d[0]], h);
      }
    return { boden: bd.fertig(), welt: b.fertig() };
  }

  /* ---------- Wasser: Seen, Flüsse, Meer. Je Eckpunkt: Ort, Strömung (x, z), Meer ja/nein ---------- */
  function wasser(I) {
    const V = [],
      E = (a, b, c) => V.push(...a, ...b, ...c),
      Q = (a, b, c, d) => {
        E(a, b, c);
        E(a, c, d);
      };
    for (const q of I.lakes) {
      if (q.eis) continue;
      const K = 48,
        inn = q.isle ? q.isle * 1.06 : 0,
        P = i => {
          const a = (i / K) * TAU, c = Math.cos(a), s = Math.sin(a), r = edge(q.pts, q.x, q.y, c, s) || q.R * 0.85;
          return [c, s, r];
        };
      for (let i = 0; i < K; i++) {
        const [c0, s0, r0] = P(i),
          [c1, s1, r1] = P(i + 1),
          o0 = [q.x + c0 * r0, 1, q.y + s0 * r0, 0, 0, 0],
          o1 = [q.x + c1 * r1, 1, q.y + s1 * r1, 0, 0, 0];
        if (inn > 0)
          Q([q.x + c0 * inn, 1, q.y + s0 * inn, 0, 0, 0], o0, o1, [q.x + c1 * inn, 1, q.y + s1 * inn, 0, 0, 0]);
        else E([q.x, 1, q.y, 0, 0, 0], o0, o1);
      }
    }
    for (const r of I.rivers) {
      const N = r.pts.length,
        Lp = [],
        Rp = [],
        F = [],
        hy = p => {
          const d = Math.hypot(p[0], p[1]) - I.cr(Math.atan2(p[1], p[0]));
          return d <= 0 ? 1 : Math.max(-5, 1 - 0.12 * d);
        };
      r.pts.forEach(([px, py], i) => {
        const A = r.pts[Math.max(0, i - 1)],
          B = r.pts[Math.min(N - 1, i + 1)],
          o = Math.atan2(B[1] - A[1], B[0] - A[0]) + Math.PI / 2,
          h = r.ws[i] / 2;
        Lp.push([px + Math.cos(o) * h, py + Math.sin(o) * h]);
        Rp.push([px - Math.cos(o) * h, py - Math.sin(o) * h]);
        F.push([Math.sin(o) * 48, -Math.cos(o) * 48]);
      });
      const v = (p, f) => [p[0], hy(p), p[1], f[0], f[1], 0];
      for (let i = 0; i < N - 1; i++) Q(v(Lp[i], F[i]), v(Lp[i + 1], F[i + 1]), v(Rp[i + 1], F[i + 1]), v(Rp[i], F[i]));
    }
    const K = 96, RM = 22000;
    for (let i = 0; i < K; i++) {
      const a0 = (i / K) * TAU, a1 = ((i + 1) / K) * TAU;
      E(
        [0, -5, 0, 0, 0, 1],
        [Math.cos(a0) * RM, -5, Math.sin(a0) * RM, 0, 0, 1],
        [Math.cos(a1) * RM, -5, Math.sin(a1) * RM, 0, 0, 1]
      );
    }
    return new Float32Array(V);
  }

  /* ---------- Tageszeit je Runde ---------- */
  const nrm = v => {
    const l = Math.hypot(...v);
    return v.map(q => q / l);
  };
  const ZEITEN = [
    {
      n: 'Mittag', sonne: nrm([0.42, 0.82, 0.38]), sonC: [3.05, 2.85, 2.55], him: [0.36, 0.48, 0.7],
      grd: [0.25, 0.21, 0.15], zen: [0.13, 0.33, 0.84], hor: [0.63, 0.77, 0.95], nebel: [0.62, 0.74, 0.9], bel: 1,
      sat: 1.06,
    },
    {
      n: 'Nachmittag', sonne: nrm([-0.62, 0.52, 0.58]), sonC: [3.1, 2.6, 1.95], him: [0.33, 0.42, 0.62],
      grd: [0.27, 0.2, 0.13], zen: [0.14, 0.3, 0.76], hor: [0.76, 0.77, 0.86], nebel: [0.7, 0.71, 0.8], bel: 1.04,
      sat: 1.08,
    },
    {
      n: 'Abendrot', sonne: nrm([0.84, 0.24, -0.5]), sonC: [3.3, 1.85, 0.85], him: [0.3, 0.29, 0.46],
      grd: [0.3, 0.19, 0.12], zen: [0.11, 0.18, 0.52], hor: [1, 0.62, 0.42], nebel: [0.84, 0.58, 0.46], bel: 1.12,
      sat: 1.1,
    },
  ];

  /* ---------- Eine Insel aufbauen (einmal je Runde) und auf die Grafikkarte legen ---------- */
  function bauen(g, stufe, zeit) {
    const I = g.I;
    if (W && W.I === I) {
      const n = FN.grafik.STUFEN[W.stufe].boden;
      W.stufe = stufe;
      if (FN.grafik.STUFEN[stufe].boden !== n) boden();
      return W;
    }
    leeren();
    const t0 = performance.now(),
      N = FN.grafik.STUFEN[stufe].boden,
      m = welt(I),
      hd = new Float32Array(I.dec.length);
    I.dec.forEach(([a, b], i) => {
      hd[i] = wet(a, b) ? NaN : H(a, b) * STUFE;
    });
    const glow = I.glow.map(([a, b, r]) => {
      const o = at(a, b).find(o => Math.hypot(o.x - a, o.y - b) < 12),
        k = o && o.t,
        y = H(a, b) * STUFE;
      return k === 'lava'
        ? [a, y + 30, b, r * 1.3, 3.4, 1.05, 0.25]
        : k === 'fire'
          ? [a, y + 40, b, r * 1.4, 3.2, 1.6, 0.5]
          : k === 'leucht'
            ? [a, y + 6 * STUFE - 40, b, r * 2.6, 3.4, 3, 2]
            : [a, y + 70, b, r * 1.4, 3, 2.2, 1];
    });
    const kd = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) kd[i] = I.cr(((i + 0.5) / 1024 - 0.5) * TAU);
    W = { I, stufe, mesh: m, wasser: wasser(I), kd, hd, glow, zeit: ZEITEN[(zeit ?? 0) % ZEITEN.length] };
    hoch();
    W.ms = Math.round(performance.now() - t0);
    return W;
  }
  /* Alles hochladen (auch nach einem Verlust der Grafikkarte) */
  /* Die Bodentextur wird nur zum Hochladen gemalt und danach weggeworfen (bis zu 64 MB) */
  function boden() {
    const c = bodenBild(W.I, FN.grafik.STUFEN[W.stufe].boden);
    FN.grafik.boden(c);
    c.width = c.height = 1;
  }
  function hoch() {
    if (!W) return;
    boden();
    FN.grafik.kueste(W.kd);
    FN.grafik.wasser(W.wasser);
    W.boden = FN.grafik.fest(W.mesh.boden);
    if (W.boden) W.boden.wirft = false;
    W.welt = FN.grafik.fest(W.mesh.welt);
  }
  function leeren() {
    if (W) {
      FN.grafik.loesche(W.boden);
      FN.grafik.loesche(W.welt);
    }
    FN.grafik.leeren();
    W = null;
  }
  /* Die Tageszeit hängt an der Insel: online sehen alle dieselbe */
  const tageszeit = I => Math.floor(Math.abs(I.cr(0.7) * 13.37)) % ZEITEN.length;
  return {
    FERN, modelle, tageszeit, bauen, hoch, leeren,
    get W() {
      return W;
    },
  };
})();
