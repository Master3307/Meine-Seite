'use strict';
/* „Letzte Insel“ in 3D: stellt ein Bild der laufenden Runde zusammen und gibt es der Bildmaschine.
   Was sich ändert (Bäume, Kisten, Wände, Truhen, Beute, Figuren), wird in jedem Bild als Kopien gezeichnet, nur was die
   Kamera sieht. Dazu Punktlichter und Effekte (Spuren, Funken, Ringe, Blitze, Strahlen). */
FN.szene = (() => {
  const { STUFE, RAR } = FN.werte;
  const { H } = FN.gelaende;
  const { freund, auge } = FN.leute;
  const { haltung } = FN.bewegung;
  const { liegt } = FN.beute;
  const { farbe } = FN.modelle;
  const { modelle, FERN } = FN.welt;
  const { K } = FN.kamera;
  const R = FN.hoehe;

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
  let FX = new Float32Array(11 * 6 * 256), fxN = 0;
  function fxq(P0, P1, P2, P3, col, al, s, w) {
    if ((fxN + 6) * 11 > FX.length) {
      const q = new Float32Array(FX.length * 2);
      q.set(FX);
      FX = q;
    }
    const U = [[0, 0], [1, 0], [1, 1], [0, 1]], P = [P0, P1, P2, P3];
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const o = fxN * 11, p = P[i];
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
      fxN++;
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
    const c = farbe(k);
    return [c[0] * m, c[1] * m, c[2] * m];
  };

  /* ---------- Das Bild einer Runde zusammenstellen ----------
     K: Kamera {cam,re,up,fx,fz,kc,t}, fig(e): wie eine Figur gerade aussieht [x,y,z,gier,neigung,bits,schritt,größe]
     oder null */
  function szene(g, K) {
    const I = g.I,
      Mo = modelle(),
      t = K.t,
      cx = K.cam[0],
      cz = K.cam[2],
      fx = K.fx,
      fz = K.fz,
      kc = K.kc;
    for (const z of SETS.values()) z.n = 0;
    fxN = 0;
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
        const m = R.mass(o), s = o.R / 50;
        put(satz('baum' + o.k, Mo.baum[o.k], 1), o.x, m.u * STUFE, o.y, o.a || 0, s, s, s, o.z > 0 ? o.z : 0);
      } else if (o.t === 'rock') {
        if (!vis(o.x, o.y, o.r + 10, FERN)) continue;
        const m = R.mass(o), j = o.z > 0 ? Math.sin(t * 70) * 1.5 : 0;
        put(
          satz('fels' + o.k, Mo.fels[o.k] || Mo.fels[0]),
          o.x + j,
          m.u * STUFE,
          o.y,
          o.a || 0,
          o.r * 1.15,
          ((m.o - m.u) * STUFE) / 1.05,
          o.r * 1.15,
          0
        );
      } else if (o.t === 'wall') {
        if (!vis(o.x, o.y, 50, FERN)) continue;
        const m = R.mass(o), j = o.z > 0 ? Math.sin(t * 80) * 1.2 : 0;
        put(satz('wand', Mo.wand), o.x + j, m.u * STUFE, o.y, o.a, 1, (m.o - m.u) / 1.9, 1, 0);
      } else if (o.t === 'box' && (o.s === 'kiste' || o.s === 'holz')) {
        if (!vis(o.x, o.y, 60, FERN)) continue;
        const m = R.mass(o), j = o.z > 0 ? Math.sin(t * 70) * 2 : 0;
        if (o.s === 'kiste') put(satz('kiste', Mo.kiste), o.x + j, m.u * STUFE, o.y, 0, o.w / 25, 1, o.h / 25, 0);
        else {
          const l = o.w >= o.h;
          put(
            satz('holz', Mo.holz),
            o.x + j,
            m.u * STUFE,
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
          R.mass(o).u * STUFE + 3.2 * STUFE - 44,
          o.y,
          0,
          1,
          1,
          1,
          t * 1.3 + o.x
        );
    }
    /* Blumen, Gras, Steinchen nur in der Nähe */
    const hd = FN.welt.W.hd;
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
    const L = [...FN.welt.W.glow];
    for (const c of I.chests) {
      if (!vis(c.x, c.y, 50, 3000)) continue;
      const h = liegt(c) * STUFE, s = c.king ? 1.45 : 1;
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
        h = liegt(o) * STUFE + 16 + Math.sin(t * 4 + o.x) * 3;
      const m = o.k === 'w' ? Mo.waffe[o.w.k] && Mo.waffe[o.w.k][o.w.r] : Mo.sache[o.k] || Mo.sache.wd;
      if (!m) continue;
      put(satz('it' + (o.k === 'w' ? o.w.k + o.w.r : o.k), m), o.x, h, o.y, t * 1.6 + o.x, s, s, s, 0);
      const col =
        o.k === 'w'
          ? hx(RAR[o.w.r])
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
    const F = satz('figur', Mo.figur, 0, false, true);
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
        p = farbe(c[0]),
        d = farbe(c[1]),
        hr = farbe(c[2]),
        rr = farbe(W0 ? RAR[W0.r] : '#9fb0c3');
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
      put(satz('flugzeug', Mo.flugzeug), P.x, R.FLUGZ * STUFE + 60, P.y, P.a, 1, 1, 1, 0);
    }
    /* Effekte: Kugelspuren, Mündungsfeuer, Ringe, Funken, Blitze, Warnkreise */
    for (const b of g.bul) {
      if (b.dead) continue;
      const z = (b.z != null ? b.z : H(b.x, b.y) + 0.7) * STUFE,
        dx = b.vx || 0,
        dy = b.vy || 0,
        dz = (b.vz || 0) * STUFE,
        l = Math.hypot(dx, dy, dz) || 1,
        n = Math.min(90, (b.gone || 0) + 90) / l,
        col = hx(b.c || '#ffffff', b.k ? 4 : 2.6);
      if (!vis(b.x, b.y, 100, 2600)) continue;
      spur(K, [b.x - dx * n, z - dz * n, b.y - dy * n], [b.x, z, b.y], b.gross ? 9 : b.k ? 5 : 3.2, col, 0);
    }
    for (const f of g.fx) {
      const u = f.l / f.m;
      if (f.k === 'muz') {
        const z = (f.z != null ? f.z : H(f.x, f.y) + 0.7) * STUFE;
        tafel(K, f.x, z, f.y, 26 * u + 10, [4 * u, 3.2 * u, 1.6 * u], 0, 0);
        L.push([f.x, z, f.y, 190, 4.5 * u, 3.4 * u, 1.6 * u]);
      } else if (f.k === 'ring') {
        const z = H(f.x, f.y) * STUFE + 2, r = f.s * (1 - u) + 10;
        liegend(f.x, z, f.y, r + 8, hx(f.c || '#ffffff', 1.6 * u), 0, 1);
      } else if (f.k === 'conf') {
        const z = H(f.x, f.y) * STUFE + 6 + 40 * u * u;
        tafel(K, f.x, z, f.y, 4, hx(f.c || '#ffffff', 1.1), Math.min(1, u * 2), 4);
      } else if (f.k === 'staub') {
        const z = H(f.x, f.y) * STUFE + 6 + 16 * (1 - u);
        tafel(K, f.x, z, f.y, f.s * (3 - u), hx(f.c, 0.7), u * 0.35, 0);
      } else if (f.k === 'blitz') {
        const z = H(f.x, f.y) * STUFE;
        strahl(K, f.x, z, f.y, 900, 46, [2.6 * u, 1.4 * u, 5 * u], 0, f.s || 0);
        liegend(f.x, z + 3, f.y, 90, [1.5 * u, 0.8 * u, 3 * u], 0, 0);
        L.push([f.x, z + 120, f.y, 520, 3 * u, 1.6 * u, 5 * u]);
      }
    }
    for (const z of g.zone) {
      const u = clamp(1 - z.l / z.m, 0, 1),
        h = H(z.x, z.y) * STUFE + 3,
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
      const s = FN.grafik.satz(z.key, z.m, z.fig);
      FN.grafik.kopien(s, z.d, z.n);
      if (z.fig) fig = { s, n: z.n };
      else saetze.push({ s, n: z.n, art: z.art, flach: z.flach });
    }
    return { fest: [FN.welt.W.boden, FN.welt.W.welt], saetze, fig, lichter: L, fx: { d: FX, n: fxN } };
  }

  /* ---------- Bild ---------- */
  /* Wie eine Figur aussieht: Ort, Blick, Teile, Laufen, Größe, Haltung. Bots in der Luft fliegen auf dem 2D-Weg, die
     Höhe kommt aus der Flugzeit. */
  function figurLage(e) {
    const g = FN.g;
    if (e === g.p && g.mode === 'fly') return null;
    let z = e.zv ?? e.z ?? 0, b = 0;
    const dx = e.x - K.cam[0], dz = e.y - K.cam[2], d2 = dx * dx + dz * dz, fr = g.tg > 1 && freund(e, g.p);
    if (d2 > (fr ? 3e3 : 1500) ** 2 && e !== g.p) return null;
    if (e.air > 0) {
      if (e.ab != null && !e.ziel && (e === g.p || e.z3)) b |= e.fs ? 32 : 128;
      else {
        const u = clamp(1 - e.air / (e.dauer || 4), 0, 1);
        z = lerp(R.FLUGZ, R.grund(e.x, e.y), u * (2 - u));
        b |= u > 0.5 ? 32 : 128;
      }
    } else if (haltung(e) === 4) b |= 256;
    else if (!e.gr && (e.vz || 0) > 0.5) b |= 64;
    if (e.down) b |= 8;
    if (e.boss || e.crown) b |= 1;
    if (e.npc && !e.boss) b |= 2;
    if (e.boss) b |= 4;
    if (e.w && e.w[e.i]) b |= 16;
    const s = e.boss ? 1.9 : e.wache ? 1.15 : 1;
    return [e.x, z * STUFE, e.y, e.a, e.pt || 0, b, e.mv && e.gr !== false ? e.walk * 11 : 0, s, e.ho];
  }
  function bild3() {
    const g = FN.g, W = FN.welt.W;
    if (!g || !W || FN.grafik.weg || !FN.grafik.gl) return;
    const w = ST.w,
      h = ST.h,
      fov = (K.fov * Math.PI) / 180,
      C = K.cam,
      d = K.dir,
      P = FN.grafik.persp(fov, w / h, 4, 26000),
      V = FN.grafik.blick(C, [C[0] + d[0], C[1] + d[1], C[2] + d[2]]),
      VP = FN.grafik.mal(P, V);
    K.vp = VP;
    const re = [V[0], V[4], V[8]],
      up = [V[1], V[5], V[9]],
      hl = Math.hypot(d[0], d[2]) || 1,
      fx = d[0] / hl,
      fz = d[2] / hl,
      kc = Math.cos(Math.min(1.5, Math.atan((Math.tan(fov / 2) * w) / h) + 0.25));
    const sc = szene(g, { cam: C, re, up, fx, fz, kc, t: FN.t, fig: figurLage }),
      Z = W.zeit,
      st = g.st,
      p = auge() || g.p,
      luft = g.mode === 'fly' || g.mode === 'fall',
      r = luft ? 2600 : 1150;
    const gx = luft ? C[0] + fx * r * 0.5 : p.x + fx * r * 0.45,
      gz = luft ? C[2] + fz * r * 0.5 : p.y + fz * r * 0.45,
      gy = H(gx, gz) * STUFE;
    const S = {
      ...sc, vp: VP, cam: C, sonne: Z.sonne, sonC: Z.sonC, him: Z.him, grd: Z.grd, zen: Z.zen, hor: Z.hor,
      nebel: [...Z.nebel, 2e-4], nebel2: [0.00055, 300, 0.55, 0.9],
      wolke: [FN.t * 24, FN.t * 10, 0.3, 0.0011], sturm: [st.x, st.y, Math.max(0, st.r), g.mode === 'fly' ? 0 : 1],
      ton: [Z.sat, 0.34, 0, 0], t: FN.t, bel: Z.bel, wind: [0.9, 0.35], em: 1.7, bm: [0.5, 0.5, 1 / 7200, 1 / 7200],
      schatten: { mitte: [gx, gy, gz], r },
      kreise:
        st.r < 6000
          ? [
              {
                k: [st.x, st.y, Math.max(1, st.r), 3200], c: [0.3, 0.05, 1.15],
                d: Math.hypot(C[0] - st.x, C[2] - st.y) > st.r ? 0.2 : 0.62,
              },
            ]
          : [], schwelle: 2.2, bloom: 0.4,
    };
    FN.grafik.bild(S);
  }
  return { bild3 };
})();
