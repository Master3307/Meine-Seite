'use strict';
/* Fortnite 3D: baut aus der Insel der Runde die Welt für die Bildmaschine.
   Boden: eine große Textur (gemalt wie die 2D-Karte) auf einer flachen Ebene, die Küste fällt zum Meer ab.
   Hügel und Senken genau nach den Regeln (H): Deckel, Felswände, Rampen. Häuser, Mauern, Türme werden einmal gebacken.
   Was sich ändert (Bäume, Kisten, Wände, Truhen, Beute, Figuren), wird in jedem Bild als Kopien gezeichnet, nur was die
   Kamera sieht.
   Dazu Licht (Tageszeit, Punktlichter) und Effekte (Spuren, Funken, Ringe, Blitze, Strahlen). */
const F3W = (() => {
  const S = 3600, ST = 64, TAU = Math.PI * 2, FERN = 5200;
  const X = () => GAMES.fn.innen,
    R = () => GAMES.fn3.regeln;
  let M = null, W = null;
  const modelle = () => M || (M = F3M.alle());
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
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
            h => h !== q && h.lv > 0 && q.pts.filter(p => X().inPoly(h.pts, p[0], p[1])).length > q.pts.length * 0.6
          ).length
        : 0);
  /* Felsfarbe der Hügelwand (mittlerer Ton aus 2D) */
  function klippe(q) {
    const s = q.lv > 0 ? 1 : -1;
    for (const [p, col] of q.face) {
      const a = p[0], e = p[1], l = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1;
      if (Math.abs(((e[1] - a[1]) / l) * s) <= 0.3) return col;
    }
    return X().BI[q.b].cl[1];
  }
  const kueste = d => (d <= 0 ? 0 : -Math.min(d * 0.12 + Math.max(d - 120, 0) * 0.4 + Math.max(d - 400, 0) * 0.6, 600));

  /* ---------- Bodentextur: die Insel von oben, wie in 2D gemalt ----------
     Alpha: 1 Boden, ~0,6 Eis (glänzt), ~0,2 Loch für eine Senke (die Ebene wird dort nicht gezeichnet). */
  function bodenBild(I, N) {
    const x = X(), BI = x.BI, B = x.spr && x.spr.boden, cv = document.createElement('canvas');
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
          const [a, b] = x.off(q.x, q.y, i * 1.05, 40 * kk),
            [u, v] = x.off(q.x, q.y, i * 1.05 + 0.3, 130 * kk),
            [e, f] = x.off(q.x, q.y, i * 1.05 + 0.5, 90 * kk);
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
        q.f(c);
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
      H = u => (hoch ? bas + 1 - clamp(u / r.l, 0, 1) : -clamp(u / r.l, 0, 1)) * ST - 1,
      unten = hoch ? bas * ST - 2 : -ST - 2;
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
    const x = X(),
      rg = R(),
      cr = I.cr,
      A = 240,
      bd = F3M.bau(),
      b = F3M.bau(),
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
        y1 = q.lv > 0 ? (bas + 1) * ST : 0,
        y0 = q.lv > 0 ? bas * ST : -ST,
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
      const y0 = rg.mass(o).u * ST;
      if (o.t === 'house') F3M.haus(b, o, y0);
      else if (o.t === 'box') {
        if (o.s !== 'kiste' && o.s !== 'holz') F3M.kasten(b, o, y0);
      } else if (o.t !== 'tree' && o.t !== 'rock' && o.t !== 'wall') F3M.rund(b, o, y0);
      b.x(0).e(0);
    }
    const h = rg.STEG * ST;
    for (const br of I.bridges) F3M.planken(b, br.pts, h);
    for (const q of I.lakes)
      if (q.dock) {
        const d = q.dock;
        F3M.planken(b, [d[1], d[2], d[3], d[0]], h);
      }
    return { boden: bd.fertig(), welt: b.fertig() };
  }

  /* ---------- Wasser: Seen, Flüsse, Meer. Je Eckpunkt: Ort, Strömung (x, z), Meer ja/nein ---------- */
  function wasser(I) {
    const x = X(),
      V = [],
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
          const a = (i / K) * TAU, c = Math.cos(a), s = Math.sin(a), r = x.edge(q.pts, q.x, q.y, c, s) || q.R * 0.85;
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
      const n = F3G.STUFEN[W.stufe].boden;
      W.stufe = stufe;
      if (F3G.STUFEN[stufe].boden !== n) boden();
      return W;
    }
    leeren();
    const x = X(),
      t0 = performance.now(),
      N = F3G.STUFEN[stufe].boden,
      m = welt(I),
      hd = new Float32Array(I.dec.length);
    I.dec.forEach(([a, b], i) => {
      hd[i] = x.wet(a, b) ? NaN : x.H(a, b) * ST;
    });
    const glow = I.glow.map(([a, b, r]) => {
      const o = x.at(a, b).find(o => Math.hypot(o.x - a, o.y - b) < 12),
        k = o && o.t,
        y = x.H(a, b) * ST;
      return k === 'lava'
        ? [a, y + 30, b, r * 1.3, 3.4, 1.05, 0.25]
        : k === 'fire'
          ? [a, y + 40, b, r * 1.4, 3.2, 1.6, 0.5]
          : k === 'leucht'
            ? [a, y + 6 * ST - 40, b, r * 2.6, 3.4, 3, 2]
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
    const c = bodenBild(W.I, F3G.STUFEN[W.stufe].boden);
    F3G.boden(c);
    c.width = c.height = 1;
  }
  function hoch() {
    if (!W) return;
    boden();
    F3G.kueste(W.kd);
    F3G.wasser(W.wasser);
    W.boden = F3G.fest(W.mesh.boden);
    if (W.boden) W.boden.wirft = false;
    W.welt = F3G.fest(W.mesh.welt);
  }
  function leeren() {
    if (W) {
      F3G.loesche(W.boden);
      F3G.loesche(W.welt);
    }
    F3G.leeren();
    W = null;
  }

  /* ---------- Kopien sammeln ---------- */
  const SETS = new Map();
  function satz(key, m, art = 0, flach = false, fig = false) {
    let z = SETS.get(key);
    if (!z) {
      z = { key, m, art, flach, fig, st: fig ? 24 : 8, d: new Float32Array(fig ? 24 * 32 : 8 * 64), n: 0 };
      SETS.set(key, z);
    }
    return z;
  }
  function put(z, a, b, c, d, e, f, h, i) {
    const o = z.n * 8;
    if (o + 8 > z.d.length) {
      const q = new Float32Array(z.d.length * 2);
      q.set(z.d);
      z.d = q;
    }
    const D = z.d;
    D[o] = a;
    D[o + 1] = b;
    D[o + 2] = c;
    D[o + 3] = d;
    D[o + 4] = e;
    D[o + 5] = f;
    D[o + 6] = h;
    D[o + 7] = i;
    z.n++;
  }
  let FX = new Float32Array(11 * 6 * 256), FN = 0;
  function fxq(P0, P1, P2, P3, col, al, s, w) {
    if ((FN + 6) * 11 > FX.length) {
      const q = new Float32Array(FX.length * 2);
      q.set(FX);
      FX = q;
    }
    const U = [[0, 0], [1, 0], [1, 1], [0, 1]], P = [P0, P1, P2, P3];
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const o = FN * 11, p = P[i];
      FX[o] = p[0];
      FX[o + 1] = p[1];
      FX[o + 2] = p[2];
      FX[o + 3] = col[0];
      FX[o + 4] = col[1];
      FX[o + 5] = col[2];
      FX[o + 6] = al;
      FX[o + 7] = U[i][0];
      FX[o + 8] = U[i][1];
      FX[o + 9] = s;
      FX[o + 10] = w;
      FN++;
    }
  }
  /* Bildtafel zur Kamera, liegend am Boden, Strahl senkrecht, Spur in Flugrichtung */
  const tafel = (K, x, y, z, r, col, al, s, w = 0) => {
    const a = K.re, u = K.up;
    fxq(
      [x - a[0] * r - u[0] * r, y - a[1] * r - u[1] * r, z - a[2] * r - u[2] * r],
      [x + a[0] * r - u[0] * r, y + a[1] * r - u[1] * r, z + a[2] * r - u[2] * r],
      [x + a[0] * r + u[0] * r, y + a[1] * r + u[1] * r, z + a[2] * r + u[2] * r],
      [x - a[0] * r + u[0] * r, y - a[1] * r + u[1] * r, z - a[2] * r + u[2] * r],
      col,
      al,
      s,
      w
    );
  };
  const liegend = (x, y, z, r, col, al, s, w = 0) =>
    fxq([x - r, y, z - r], [x + r, y, z - r], [x + r, y, z + r], [x - r, y, z + r], col, al, s, w);
  function strahl(K, x, y, z, h, r, col, al, w = 0) {
    const dx = x - K.cam[0], dz = z - K.cam[2], l = Math.hypot(dx, dz) || 1, sx = (-dz / l) * r, sz = (dx / l) * r;
    fxq([x - sx, y, z - sz], [x + sx, y, z + sz], [x + sx, y + h, z + sz], [x - sx, y + h, z - sz], col, al, 5, w);
  }
  function spur(K, a, b, r, col, al) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      v = [(a[0] + b[0]) / 2 - K.cam[0], (a[1] + b[1]) / 2 - K.cam[1], (a[2] + b[2]) / 2 - K.cam[2]];
    let s = [d[1] * v[2] - d[2] * v[1], d[2] * v[0] - d[0] * v[2], d[0] * v[1] - d[1] * v[0]];
    const l = Math.hypot(...s) || 1;
    s = s.map(q => (q / l) * r);
    fxq(
      [a[0] - s[0], a[1] - s[1], a[2] - s[2]],
      [b[0] - s[0], b[1] - s[1], b[2] - s[2]],
      [b[0] + s[0], b[1] + s[1], b[2] + s[2]],
      [a[0] + s[0], a[1] + s[1], a[2] + s[2]],
      col,
      al,
      3
    );
  }
  const hx = (k, m = 1) => {
    const c = F3M.farbe(k);
    return [c[0] * m, c[1] * m, c[2] * m];
  };

  /* ---------- Das Bild einer Runde zusammenstellen ----------
     K: Kamera {cam,re,up,fx,fz,kc,t}, fig(e): wie eine Figur gerade aussieht [x,y,z,gier,neigung,bits,schritt,größe]
     oder null */
  function szene(g, K) {
    const x = X(),
      rg = R(),
      I = g.I,
      Mo = modelle(),
      t = K.t,
      cx = K.cam[0],
      cz = K.cam[2],
      fx = K.fx,
      fz = K.fz,
      kc = K.kc;
    for (const z of SETS.values()) z.n = 0;
    FN = 0;
    const vis = (px, pz, rad, far) => {
      const dx = px - cx, dz = pz - cz, d2 = dx * dx + dz * dz;
      if (d2 > (far + rad) * (far + rad)) return false;
      if (d2 < (rad + 320) * (rad + 320)) return true;
      return dx * fx + dz * fz > Math.sqrt(d2) * kc - rad - 60;
    };
    /* Bäume, Felsen, Kisten, Holz, gebaute Wände */
    for (const o of I.ob) {
      if (o.t === 'tree') {
        if (!vis(o.x, o.y, o.R + 30, FERN)) continue;
        const m = rg.mass(o), s = o.R / 50;
        put(satz('baum' + o.k, Mo.baum[o.k], 1), o.x, m.u * ST, o.y, o.a || 0, s, s, s, o.z > 0 ? o.z : 0);
      } else if (o.t === 'rock') {
        if (!vis(o.x, o.y, o.r + 10, FERN)) continue;
        const m = rg.mass(o), j = o.z > 0 ? Math.sin(t * 70) * 1.5 : 0;
        put(
          satz('fels' + o.k, Mo.fels[o.k] || Mo.fels[0]),
          o.x + j,
          m.u * ST,
          o.y,
          o.a || 0,
          o.r * 1.15,
          ((m.o - m.u) * ST) / 1.05,
          o.r * 1.15,
          0
        );
      } else if (o.t === 'wall') {
        if (!vis(o.x, o.y, 50, FERN)) continue;
        const m = rg.mass(o), j = o.z > 0 ? Math.sin(t * 80) * 1.2 : 0;
        put(satz('wand', Mo.wand), o.x + j, m.u * ST, o.y, o.a, 1, (m.o - m.u) / 1.9, 1, 0);
      } else if (o.t === 'box' && (o.s === 'kiste' || o.s === 'holz')) {
        if (!vis(o.x, o.y, 60, FERN)) continue;
        const m = rg.mass(o), j = o.z > 0 ? Math.sin(t * 70) * 2 : 0;
        if (o.s === 'kiste') put(satz('kiste', Mo.kiste), o.x + j, m.u * ST, o.y, 0, o.w / 25, 1, o.h / 25, 0);
        else {
          const l = o.w >= o.h;
          put(
            satz('holz', Mo.holz),
            o.x + j,
            m.u * ST,
            o.y,
            l ? 0 : Math.PI / 2,
            (l ? o.w : o.h) / 96,
            1,
            (l ? o.h : o.w) / 34,
            0
          );
        }
      } else if (o.t === 'mill' && vis(o.x, o.y, 120, FERN))
        put(
          satz('fluegel', Mo.fluegel, 4),
          o.x + o.r * 0.95 + 7,
          rg.mass(o).u * ST + 3.2 * ST - 44,
          o.y,
          0,
          1,
          1,
          1,
          t * 1.3 + o.x
        );
    }
    /* Blumen, Gras, Steinchen nur in der Nähe */
    const hd = W.hd;
    for (let i = 0; i < I.dec.length; i++) {
      const q = I.dec[i], h = hd[i];
      if (h !== h) continue;
      const dx = q[0] - cx, dz = q[1] - cz;
      if (dx * dx + dz * dz > 1e6 || !vis(q[0], q[1], 20, 1000)) continue;
      put(
        satz('deko' + q[2] + '_' + q[3], Mo.deko[q[2]][q[3]], 0, true),
        q[0],
        h,
        q[1],
        (i * 2.39) % TAU,
        1.2,
        1.2,
        1.2,
        0
      );
    }
    /* Truhen und Beute */
    const L = [...W.glow];
    for (const c of I.chests) {
      if (!vis(c.x, c.y, 50, 3000)) continue;
      const h = rg.hz(c) * ST, s = c.king ? 1.45 : 1;
      put(
        satz(c.king ? 'ktruhe' : 'truhe', c.king ? Mo.koenigstruhe : Mo.truhe, 2),
        c.x,
        h,
        c.y,
        (c.x * 0.013 + c.y * 0.007) % TAU,
        s,
        s,
        s,
        c.open ? 1 : Math.min(0.3, (c.p || 0) * 0.3)
      );
      if (!c.open) {
        const p = 0.6 + 0.4 * Math.sin(t * 4 + c.x);
        L.push(
          c.king
            ? [c.x, h + 34, c.y, 170, 1.6 * p, 0.7 * p, 2.6 * p]
            : [c.x, h + 30, c.y, 120, 2.2 * p, 1.6 * p, 0.4 * p]
        );
        tafel(K, c.x, h + 16, c.y, c.king ? 62 : 44, c.king ? [1.1, 0.7, 0.2] : [0.9, 0.75, 0.25], 0, 0);
      }
    }
    for (const o of I.items) {
      if (!vis(o.x, o.y, 30, 2200)) continue;
      const top = o.k === 'kr' || (o.k === 'w' && o.w.r > 4),
        s = (o.big || top ? 1.35 : 1) * 1.7,
        h = rg.hz(o) * ST + 16 + Math.sin(t * 4 + o.x) * 3;
      const m = o.k === 'w' ? Mo.waffe[o.w.k] && Mo.waffe[o.w.k][o.w.r] : Mo.sache[o.k] || Mo.sache.wd;
      if (!m) continue;
      put(satz('it' + (o.k === 'w' ? o.w.k + o.w.r : o.k), m), o.x, h, o.y, t * 1.6 + o.x, s, s, s, 0);
      const col =
        o.k === 'w'
          ? hx(x.RAR[o.w.r])
          : o.k === 'sh'
            ? hx('#28b8ff')
            : o.k === 'hp'
              ? hx('#5fe04a')
              : o.k === 'kr'
                ? hx('#ffd21f')
                : hx('#e0a45c');
      if ((o.k === 'w' && o.w.r >= 2) || top)
        strahl(
          K,
          o.x,
          h - 14,
          o.y,
          top ? 260 : 150,
          top ? 20 : 13,
          col.map(v => v * (top ? 2.2 : 1.4)),
          0,
          o.x
        );
      liegend(
        o.x,
        h - 15,
        o.y,
        top ? 34 : 26,
        col.map(v => v * 0.8),
        0,
        1
      );
    }
    /* Figuren mit Gleiter, das Flugzeug */
    const F = satz('figur', Mo.figur, 0, false, true),
      RAR = x.RAR;
    /* g.men: dazu gehören auch der König und seine Wachen */
    for (const e of g.men) {
      if (e.dead || e.wait) continue;
      const v = K.fig(e);
      if (!v) continue;
      const [px, py, pz, a, pt, bits, ph, s, ho] = v, o = F.n * 24;
      if (o + 24 > F.d.length) {
        const q = new Float32Array(F.d.length * 2);
        q.set(F.d);
        F.d = q;
      }
      const D = F.d,
        c = e.c || ['#ffffff', '#888888', '#444444'],
        W0 = e.w && e.w[e.i],
        p = F3M.farbe(c[0]),
        d = F3M.farbe(c[1]),
        hr = F3M.farbe(c[2]),
        rr = F3M.farbe(W0 ? RAR[W0.r] : '#9fb0c3');
      D.set(
        [
          px, py, pz, a, s, s, s, ho || 0, p[0], p[1], p[2], e.hit > 0 ? 0.75 : 0, d[0], d[1], d[2], bits, hr[0], hr[1],
          hr[2], pt, rr[0], rr[1], rr[2], ph,
        ],
        o
      );
      F.n++;
      if (bits & 32) put(satz('gleiter', Mo.gleiter), px, py, pz, a, s, s, s, 0);
      if (e.boss && g.boss && g.boss.q && g.boss.q.on) L.push([px, py + 80, pz, 320, 2.4, 0.5, 3.2]);
    }
    if (g.plane && g.mode !== 'end') {
      const P = g.plane;
      put(satz('flugzeug', Mo.flugzeug), P.x, rg.FLUGZ * ST + 60, P.y, P.a, 1, 1, 1, 0);
    }
    /* Effekte: Kugelspuren, Mündungsfeuer, Ringe, Funken, Blitze, Warnkreise */
    for (const b of g.bul) {
      if (b.dead) continue;
      const z = (b.z != null ? b.z : x.H(b.x, b.y) + 0.7) * ST,
        dx = b.vx || 0,
        dy = b.vy || 0,
        dz = (b.vz || 0) * ST,
        l = Math.hypot(dx, dy, dz) || 1,
        n = Math.min(90, (b.gone || 0) + 90) / l,
        col = hx(b.c || '#ffffff', b.k ? 4 : 2.6);
      if (!vis(b.x, b.y, 100, 2600)) continue;
      spur(K, [b.x - dx * n, z - dz * n, b.y - dy * n], [b.x, z, b.y], b.gross ? 9 : b.k ? 5 : 3.2, col, 0);
    }
    for (const f of g.fx) {
      const u = f.l / f.m;
      if (f.k === 'muz') {
        const z = (f.z != null ? f.z : x.H(f.x, f.y) + 0.7) * ST;
        tafel(K, f.x, z, f.y, 26 * u + 10, [4 * u, 3.2 * u, 1.6 * u], 0, 0);
        L.push([f.x, z, f.y, 190, 4.5 * u, 3.4 * u, 1.6 * u]);
      } else if (f.k === 'ring') {
        const z = x.H(f.x, f.y) * ST + 2, r = f.s * (1 - u) + 10;
        liegend(f.x, z, f.y, r + 8, hx(f.c || '#ffffff', 1.6 * u), 0, 1);
      } else if (f.k === 'conf') {
        const z = x.H(f.x, f.y) * ST + 6 + 40 * u * u;
        tafel(K, f.x, z, f.y, 4, hx(f.c || '#ffffff', 1.1), Math.min(1, u * 2), 4);
      } else if (f.k === 'staub') {
        const z = x.H(f.x, f.y) * ST + 6 + 16 * (1 - u);
        tafel(K, f.x, z, f.y, f.s * (3 - u), hx(f.c, 0.7), u * 0.35, 0);
      } else if (f.k === 'blitz') {
        const z = x.H(f.x, f.y) * ST;
        strahl(K, f.x, z, f.y, 900, 46, [2.6 * u, 1.4 * u, 5 * u], 0, f.s || 0);
        liegend(f.x, z + 3, f.y, 90, [1.5 * u, 0.8 * u, 3 * u], 0, 0);
        L.push([f.x, z + 120, f.y, 520, 3 * u, 1.6 * u, 5 * u]);
      }
    }
    for (const z of g.zone) {
      const u = clamp(1 - z.l / z.m, 0, 1),
        h = x.H(z.x, z.y) * ST + 3,
        col = z.k === 'blitz' ? hx('#8d3dff', 1.4) : hx('#ff2d4d', 1.4);
      liegend(z.x, h, z.y, z.r, col, 0.8, 2, u);
    }
    /* Lichter: die nächsten zuerst */
    const lp = K.cam;
    L.sort(
      (a, b) =>
        Math.max(0, Math.hypot(a[0] - lp[0], a[1] - lp[1], a[2] - lp[2]) - a[3]) -
        Math.max(0, Math.hypot(b[0] - lp[0], b[1] - lp[1], b[2] - lp[2]) - b[3])
    );
    /* Sätze auf die Grafikkarte */
    const saetze = [];
    let fig = null;
    for (const z of SETS.values()) {
      if (!z.n) continue;
      const s = F3G.satz(z.key, z.m, z.fig);
      F3G.kopien(s, z.d, z.n);
      if (z.fig) fig = { s, n: z.n };
      else saetze.push({ s, n: z.n, art: z.art, flach: z.flach });
    }
    return { fest: [W.boden, W.welt], saetze, fig, lichter: L, fx: { d: FX, n: FN } };
  }

  return {
    bauen,
    hoch,
    leeren,
    szene,
    modelle,
    ZEITEN,
    kueste,
    get W() {
      return W;
    },
  };
})();
