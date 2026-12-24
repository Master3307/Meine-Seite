'use strict';
/* Bilder für die Battlefront-Welt: sechs Karten mit je drei Akten, Flugkörper, Geschütz, Brocken und Wetter.
   Alles wird im Browser gemalt: Landschaften einmal Punkt für Punkt aus Rauschen, Flugkörper einmal als Bild. Danach
   kostet das Detail nichts mehr.
   Der Spielserver braucht diese Datei nicht, die Regeln stehen in bf.js. */
const BFB = (() => {
  const hx = s => {
      const n = parseInt(s.slice(1), 16);
      return [n >> 16, (n >> 8) & 255, n & 255];
    },
    sm = (a, b, v) => {
      v = clamp((v - a) / (b - a), 0, 1);
      return v * v * (3 - 2 * v);
    };
  const zuf = s => () => {
    s = (s + 0x6d2b79f5) | 0;
    let r = Math.imul(s ^ (s >>> 15), 1 | s);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
  const neu = (w, h) => {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w));
    c.height = Math.max(1, Math.ceil(h));
    return c;
  };

  /* ---------- Rauschen: rn glatt, fbm in mehreren Größen übereinander, grat mit scharfen Kämmen wie Fels ---------- */
  const NT = (() => {
    const R = zuf(90210), a = new Float32Array(65536);
    for (let i = 0; i < 65536; i++) a[i] = R();
    return a;
  })();
  function rn(x, y) {
    const X = Math.floor(x), Y = Math.floor(y);
    let u = x - X, v = y - Y;
    u = u * u * (3 - 2 * u);
    v = v * v * (3 - 2 * v);
    const a = (Y & 255) << 8,
      b = ((Y + 1) & 255) << 8,
      p = X & 255,
      q = (X + 1) & 255,
      m = NT[a + p] + (NT[a + q] - NT[a + p]) * u;
    return m + (NT[b + p] + (NT[b + q] - NT[b + p]) * u - m) * v;
  }
  function fbm(x, y, o) {
    let s = 0, a = 0.5, n = 0;
    while (o--) {
      s += a * rn(x, y);
      n += a;
      a *= 0.5;
      x = x * 2.03 + 17.13;
      y = y * 2.03 + 9.71;
    }
    return s / n;
  }
  function grat(x, y, o) {
    let s = 0, a = 0.5, n = 0;
    while (o--) {
      const r = 1 - Math.abs(2 * rn(x, y) - 1);
      s += a * r * r;
      n += a;
      a *= 0.5;
      const X = x * 1.9 + y * 0.62 + 11.3;
      y = y * 1.9 - x * 0.62 + 5.9;
      x = X;
    }
    return s / n;
  }

  /* Bild Punkt für Punkt: f(x,y,p,i) schreibt Rot, Grün, Blau, Deckkraft nach p. x,y in Weltmaßen, i ist die Spalte. q:
     Punkte je Maß */
  function pixel(w, h, q, f) {
    const c = neu(w * q, h * q),
      x = c.getContext('2d'),
      d = x.createImageData(c.width, c.height),
      D = d.data,
      p = [0, 0, 0, 0];
    let k = 0;
    for (let j = 0; j < c.height; j++)
      for (let i = 0; i < c.width; i++) {
        p[3] = 255;
        f(i / q, j / q, p, i);
        D[k++] = p[0];
        D[k++] = p[1];
        D[k++] = p[2];
        D[k++] = p[3];
      }
    x.putImageData(d, 0, 0);
    return c;
  }
  const mix = (p, a, b, t) => {
    p[0] = a[0] + (b[0] - a[0]) * t;
    p[1] = a[1] + (b[1] - a[1]) * t;
    p[2] = a[2] + (b[2] - a[2]) * t;
  };
  const zieh = (p, b, t) => {
    p[0] += (b[0] - p[0]) * t;
    p[1] += (b[1] - p[1]) * t;
    p[2] += (b[2] - p[2]) * t;
  };
  const legt = (c, b, w, h, x = 0, y = 0) => c.drawImage(b, x, y, w, h);

  /* ---------- Himmel ---------- */
  function verlauf(c, w, h, l) {
    const s = c.createLinearGradient(0, 0, 0, h);
    l.forEach(([a, f]) => s.addColorStop(a, f));
    c.fillStyle = s;
    c.fillRect(0, 0, w, h);
  }
  function sterne(c, w, h, n, s, hell = 1) {
    const R = zuf(s);
    for (let i = 0; i < n; i++) {
      const x = R() * w, y = R() * R() * h, r = 0.4 + R() * R() * 1.3;
      c.globalAlpha = (0.25 + R() * 0.7) * hell;
      c.fillStyle = ['#fff', '#dff5f1', '#ffe9cf', '#cfe0ff'][Math.floor(R() * 4)];
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.fill();
      if (r > 1.35) {
        c.globalAlpha *= 0.16;
        c.beginPath();
        c.arc(x, y, r * 3.4, 0, TAU);
        c.fill();
      }
    }
    c.globalAlpha = 1;
  }
  /* Wolken, Nebel, Polarlicht. f: Größe, st: Streckung, ab/w: ab wann dicht, c/d: Licht und Schatten, y0..y1: Bereich
     */
  function wolken(w, h, q, o) {
    const C = hx(o.c), D = hx(o.d);
    return pixel(w, h, q, (x, y, p) => {
      const m = sm(o.y0, o.y0 + (o.y1 - o.y0) * 0.3, y) * (1 - sm(o.y0 + (o.y1 - o.y0) * 0.55, o.y1, y));
      if (m <= 0) {
        p[3] = 0;
        return;
      }
      const u = x * o.f + o.s,
        v = y * o.f * (o.st || 2.6) + o.s * 0.3,
        z = fbm(u * 0.6, v * 0.6 + 5, 2) * 1.6,
        n = fbm(u + z, v, 5),
        a = sm(o.ab, o.ab + (o.w || 0.3), n) * m;
      if (a <= 0) {
        p[3] = 0;
        return;
      }
      mix(p, D, C, clamp(0.45 + (n - fbm(u + z + 0.12, v + 0.2, 4)) * 4.2, 0, 1));
      p[3] = 255 * a * (o.a || 1);
    });
  }
  /* Kugel mit Streifen (Gasplanet) oder Flecken (Fels, Ozean). lx,ly: woher das Licht kommt */
  function planet(r, q, o) {
    const A = hx(o.a), B = hx(o.b), D = hx(o.d), R = r + 4, ca = Math.cos(o.n || 0), sa = Math.sin(o.n || 0);
    return pixel(2 * R, 2 * R, q, (x, y, p) => {
      const X = (x - R) / r, Y = (y - R) / r, e = Math.sqrt(X * X + Y * Y);
      if (e > 1.02) {
        p[3] = 0;
        return;
      }
      const Z = Math.sqrt(Math.max(0, 1 - e * e)), U = X * ca + Y * sa, V = Y * ca - X * sa;
      let n;
      if (o.band) {
        const z = fbm((U * 1.7) / (0.45 + Z) + o.s, V * 5, 4);
        n = fbm(V * o.band + z * 1.3 + o.s, z * 0.8, 3);
      } else n = fbm((U * 3) / (0.6 + Z) + o.s, (V * 3) / (0.6 + Z) + 4, 5);
      mix(p, B, A, sm(0.3, 0.72, n));
      const l = X * o.lx + Y * o.ly + Z * 0.5 + 0.1;
      zieh(p, D, 1 - sm(-0.12, 0.62, l));
      if (o.rand) {
        const k = sm(0.8, 1, e) * sm(0, 0.6, l);
        zieh(p, hx(o.rand), k * 0.6);
      }
      p[3] = 255 * clamp((1.004 - e) * r * q * 0.7, 0, 1);
    });
  }
  function ring(c, r, vorn, f) {
    for (let i = 0; i < 9; i++) {
      const g = 1.42 + i * 0.055;
      c.strokeStyle = f;
      c.globalAlpha = [0.2, 0.55, 0.75, 0.3, 0.65, 0.8, 0.45, 0.15, 0.35][i] * (vorn ? 1 : 0.55);
      c.lineWidth = r * 0.034;
      c.beginPath();
      c.ellipse(0, 0, r * g, r * g * 0.2, -0.3, vorn ? 0 : Math.PI, vorn ? Math.PI : TAU);
      c.stroke();
    }
    c.globalAlpha = 1;
  }
  function sonne(c, x, y, r, f, g) {
    const s = c.createRadialGradient(x, y, 0, x, y, r * 7);
    s.addColorStop(0, f);
    s.addColorStop(0.13, f);
    s.addColorStop(0.17, g + '99');
    s.addColorStop(0.45, g + '2e');
    s.addColorStop(1, g + '00');
    c.fillStyle = s;
    c.fillRect(x - r * 7, y - r * 7, r * 14, r * 14);
  }

  /* ---------- Land ---------- */
  /* Bergkette mit Licht von links oben. y: Fuß, h: Höhe, f: Breite der Gipfel, l/m/d: hell, mittel, dunkel, z: Dunst,
     sn: Schnee, tafel: abgeflacht mit Gesteinsschichten,
     kegel:[x,Höhe,Breite,Krater] setzt einen Vulkan hinein, lava 0..1 */
  function kette(w, h, q, o) {
    const l = hx(o.l),
      m = hx(o.m),
      d = hx(o.d),
      z = hx(o.z),
      sn = o.sn && hx(o.sn),
      ss = o.ss ? hx(o.ss) : m,
      n = Math.ceil(w * q) + 1,
      Y = new Float32Array(n),
      K = o.kegel,
      glut = hx('#ff7a1f'),
      weiss = hx('#ffe9a8');
    for (let i = 0; i < n; i++) {
      const x = i / q;
      let b = grat(x * o.f + o.s, o.s * 1.7, 2) * 0.75 + fbm(x * o.f * 3 + o.s, 3.1, 4) * 0.3;
      if (o.tafel) b = sm(0.36, 0.47, b) * 0.62 + sm(0.6, 0.66, b) * 0.3 + fbm(x * o.f * 9, 7, 3) * 0.07;
      let y = o.y - o.h * b - (fbm(x * 0.11 + o.s, 1, 3) - 0.5) * o.h * (o.tafel ? 0.03 : 0.1);
      if (K) {
        const a = Math.abs(x - K[0]),
          v =
            K[1] * Math.pow(Math.max(0, 1 - a / K[2]), 1.55) + (fbm(x * 0.05, 2, 3) - 0.5) * 16 * (a > K[3] ? 1 : 0.3),
          t = o.y - Math.min(v, K[1] * Math.pow(1 - K[3] / K[2], 1.55) - (a < K[3] ? 6 + 4 * Math.sin(x * 0.4) : 0));
        y = Math.min(y, t);
      }
      Y[i] = y;
    }
    return pixel(w, h, q, (x, y, p, i) => {
      const t = y - Y[i];
      if (t < -1 / q) {
        p[3] = 0;
        return;
      }
      const kg = K && Math.abs(x - K[0]) < K[2] * (0.12 + ((y - (o.y - K[1])) / K[1]) * 0.9),
        sch = kg ? (x - K[0]) * (0.018 + t * 0.00004) : 0,
        u = (x + sch * t * 0.25) * o.f * 3.2 + o.s,
        v = t * o.f * (o.tafel ? 0.7 : 1.9) + o.s,
        g = grat(u, v, 5),
        g2 = grat(u + 0.075, v + 0.05, 5);
      let li = 0.47 + (g - g2) * 2.6 + (g - 0.45) * 0.5;
      if (o.tafel)
        li =
          li * 0.6 +
          0.2 +
          0.2 * Math.sin((y + fbm(x * 0.02, y * 0.03, 2) * 22) * 0.42) +
          (rn(x * 0.6, y * 0.9) - 0.5) * 0.12;
      if (kg) li += ((K[0] - x) / K[2]) * 0.32;
      li = clamp(li + (rn(x * 1.7, y * 1.7) - 0.5) * 0.1, 0, 1);
      li < 0.5 ? mix(p, d, m, li * 2) : mix(p, m, l, li * 2 - 1);
      if (sn) {
        const s = sm(0, 0.16, g * 0.75 + fbm(x * 0.05 + o.s, y * 0.05, 3) * 0.7 - 0.5 - t / (o.h * (o.sh || 0.6)));
        if (s > 0) {
          const c = clamp(0.3 + (li - 0.3) * 1.5, 0, 1);
          zieh(p, [ss[0] + (sn[0] - ss[0]) * c, ss[1] + (sn[1] - ss[1]) * c, ss[2] + (sn[2] - ss[2]) * c], s);
        }
      }
      if (K && o.lava) {
        const a = x - K[0], b = y - (o.y - K[1]);
        for (let j = 0; j < 4; j++) {
          const e = [-0.52, -0.13, 0.24, 0.62][j],
            br = 2.2 + b * 0.012,
            mi = a - (e * b * 0.86 + Math.sin(b * 0.045 + j * 2) * 7 + (fbm(b * 0.03, j * 9, 3) - 0.5) * 46),
            q2 = Math.abs(mi) / (br * (1 + (j % 2) * 0.5));
          if (q2 < 5 && b > 8 && b < K[1] * (0.45 + 0.5 * NT[j * 77] + o.lava * 0.2)) {
            const k = o.lava * (1 - sm(0.6, 1, b / (K[1] * 1.1)));
            zieh(p, glut, k * Math.max(0, 1 - q2 / 5) * 0.55);
            if (q2 < 1) zieh(p, weiss, k * (0.55 + 0.45 * rn(x * 0.3, y * 0.2)) * (1 - q2 * 0.6));
          }
        }
      }
      if (o.lava && !K) {
        const r = Math.abs(fbm(u * 1.4, v * 1.2 + 3, 4) - 0.5);
        if (r < 0.02) zieh(p, glut, o.lava * (1 - r / 0.02));
      }
      zieh(p, z, clamp((o.dz || 0.2) + sm(o.y - o.h * 0.75, o.y, y) * (o.du || 0.55), 0, 0.95));
      p[3] = 255 * clamp(t * q + 1, 0, 1);
    });
  }
  /* Dünen: sanfte Rücken, eine Seite im Licht, die andere im Schatten, dazu Rippel */
  function duenen(w, h, q, o) {
    const l = hx(o.l),
      d = hx(o.d),
      z = hx(o.z),
      n = Math.ceil(w * q) + 3,
      Y = new Float32Array(n),
      lin = x => {
        const a = x * o.f + o.s,
          i = Math.floor(a),
          u = a - i,
          p = NT[(i & 255) + 771],
          r = NT[((i + 1) & 255) + 771],
          b = u < 0.68 ? Math.pow(u / 0.68, 1.7) : 1 - sm(0.68, 1, u);
        return o.y - o.h * (b * (0.45 + 0.55 * p) + lerp(p, r, sm(0, 1, u)) * 0.4);
      };
    for (let i = 0; i < n; i++) Y[i] = lin(i / q);
    return pixel(w, h, q, (x, y, p, i) => {
      const t = y - Y[i];
      if (t < -1 / q) {
        p[3] = 0;
        return;
      }
      const u = (x - t * 0.55) * o.f + o.s, f = u - Math.floor(u);
      let li = f < 0.68 ? 0.95 - f * 0.35 : 0.12 + (f - 0.68) * 0.6;
      li =
        li * 0.75 +
        0.12 +
        (fbm(x * 0.012 + o.s, y * 0.03, 4) - 0.5) * 0.5 +
        Math.sin(y * 0.85 + x * 0.07 + fbm(x * 0.03, y * 0.06, 3) * 13) * 0.055 +
        (rn(x * 1.9, y * 1.9) - 0.5) * 0.07;
      mix(p, d, l, clamp(li, 0, 1));
      if (t < 1.6) zieh(p, l, 0.5);
      zieh(p, z, clamp(o.dz + sm(o.y - o.h, o.y + 20, y) * o.du, 0, 0.9));
      p[3] = 255 * clamp(t * q + 1, 0, 1);
    });
  }
  /* Meer bis zum Horizont yh */
  function meer(w, h, q, yh, o) {
    const l = hx(o.l), m = hx(o.m), d = hx(o.d), z = hx(o.z);
    return pixel(w, h, q, (x, y, p) => {
      const t = (y - yh) / (h - yh);
      if (t < 0) {
        p[3] = 0;
        return;
      }
      const s = 1 / (t + 0.05),
        X = (x - w / 2) * 0.0052 * s,
        n = fbm(X * 1.2 + o.s, s * 5.2, 4),
        n2 = fbm(X * 4 + o.s, s * 17, 3),
        v = n * 0.65 + n2 * 0.5;
      v < 0.55 ? mix(p, d, m, v / 0.55) : mix(p, m, l, sm(0.55, 0.85, v));
      if (n2 > 0.66 && n > 0.5) zieh(p, l, sm(0.66, 0.76, n2) * 0.8);
      zieh(p, z, (1 - sm(0, 0.35, t)) * 0.75);
      p[3] = 255;
    });
  }
  /* Nadelbaum aus vielen einzelnen Zweigen */
  function baum(c, x, y, h, o, R) {
    const st = h * 0.022 + 1.4;
    c.fillStyle = o.st;
    c.beginPath();
    c.moveTo(x - st, y);
    c.quadraticCurveTo(x - st * 0.4, y - h * 0.5, x - 0.5, y - h);
    c.lineTo(x + 0.5, y - h);
    c.quadraticCurveTo(x + st * 0.6, y - h * 0.4, x + st * 1.5, y);
    c.fill();
    const n = Math.round(h / 4.4);
    c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const u = i / n,
        b = (h * 0.012 + h * 0.215 * Math.pow(u, 0.9)) * (0.72 + R() * 0.5),
        yy = y - h * 0.985 + u * h * 0.87;
      for (let j = 0; j < 7; j++) {
        // j: Zweige einer Reihe, von beiden Seiten bis nach vorn
        const s = j < 6 ? (j & 1 ? 1 : -1) * (1 - (j >> 1) * 0.3) : (R() - 0.5) * 0.5,
          L = b * (0.6 + R() * 0.5),
          hell = clamp(0.52 - s * 0.42 + (R() - 0.5) * 0.5, 0, 1);
        c.strokeStyle = hell > 0.68 ? o.h : hell > 0.36 ? o.m : o.d;
        c.lineWidth = (0.7 + R() * 1.9 * (h / 150)) * (0.45 + u * 0.75);
        const X = s * L, Y = L * (0.26 + R() * 0.22) + (1 - Math.abs(s)) * L * 0.34;
        c.beginPath();
        c.moveTo(x + (R() - 0.5) * st, yy);
        c.quadraticCurveTo(x + X * 0.6, yy + Y * 0.35, x + X, yy + Y);
        c.stroke();
      }
    }
  }
  /* Boden ganz vorn. art: schnee, sand, basalt, moos, stahl */
  function boden(w, h, q, o) {
    const l = hx(o.l),
      m = hx(o.m),
      d = hx(o.d),
      gl = hx(o.g || '#ff7a1f'),
      wei = hx('#fff2b8'),
      top = x => h - 58 + (fbm(x * 0.006 + o.s, 2, 3) - 0.5) * 30;
    return pixel(w, h, q, (x, y, p) => {
      const t = y - top(x);
      if (t < -1 / q) {
        p[3] = 0;
        return;
      }
      let v;
      const fx = x * 0.02, fy = y * 0.055;
      if (o.art === 'schnee')
        v =
          0.62 +
          (fbm(fx * 0.6, fy * 1.6, 4) - fbm(fx * 0.6 + 0.12, fy * 1.6 + 0.16, 4)) * 2.4 +
          (fbm(x * 0.006, y * 0.02, 2) - 0.5) * 0.5 -
          t * 0.004;
      else if (o.art === 'sand')
        v =
          0.55 +
          Math.sin(t * 0.55 + x * 0.045 + fbm(x * 0.018, y * 0.04, 3) * 11) * 0.14 +
          (fbm(fx, fy, 4) - 0.5) * 0.6;
      else
        v =
          0.45 +
          (grat(fx * 1.1, fy * 1.1, 5) - grat(fx * 1.1 + 0.09, fy * 1.1 + 0.07, 5)) * 2.2 +
          (fbm(fx, fy, 3) - 0.5) * 0.6;
      v = clamp(v + (rn(x * 2.1, y * 2.1) - 0.5) * 0.16, 0, 1);
      v < 0.5 ? mix(p, d, m, v * 2) : mix(p, m, l, v * 2 - 1);
      if (t < 2.2) zieh(p, l, 0.45);
      if (o.glanz && NT[(Math.floor(x * 3) * 131 + Math.floor(y * 3) * 57) & 65535] > 0.9965)
        zieh(p, [255, 255, 255], 0.9);
      if (o.riss) {
        const r = Math.abs(fbm(x * 0.017 + o.s, y * 0.05, 4) - 0.5),
          b = o.riss * (0.55 + 0.45 * rn(x * 0.05, y * 0.05));
        if (r < b * 0.09) {
          zieh(p, gl, 1 - (r / (b * 0.09)) * 0.75);
          if (r < b * 0.04) zieh(p, wei, (1 - r / (b * 0.04)) * (o.kalt ? 0.45 : 0.85));
        } else zieh(p, gl, Math.max(0, 1 - r / (b * 0.3)) * 0.3);
      }
      p[3] = 255 * clamp(t * q + 1, 0, 1);
    });
  }

  /* ---------- Metall: Blech mit Kratzern, für Flugkörper, Bunker und Plattformen ---------- */
  let blechT = null;
  const blech = () =>
    (blechT =
      blechT ||
      pixel(256, 256, 1, (x, y, p) => {
        const n = fbm(x * 0.045, y * 0.045, 4), s = rn(x * 0.9, y * 0.06), k = rn(x * 0.05, y * 1.1);
        let v =
          128 +
          (n - 0.5) * 130 +
          (s - 0.5) * 26 +
          (k > 0.86 ? 26 : 0) -
          (NT[(x * 7 + y * 911) & 65535] > 0.985 ? 46 : 0);
        p[0] = p[1] = p[2] = v;
      }));
  /* Alles schon Gemalte in c bekommt Blech und Licht von oben */
  function patina(c, x, y, w, h, st = 0.5) {
    c.save();
    c.globalCompositeOperation = 'source-atop';
    c.globalAlpha = st;
    const m = c.createPattern(blech(), 'repeat');
    c.globalCompositeOperation = 'source-atop';
    const b = neu(w, h), g = b.getContext('2d');
    g.fillStyle = m;
    g.fillRect(0, 0, w, h);
    const D = g.getImageData(0, 0, b.width, b.height), a = D.data;
    for (let i = 0; i < a.length; i += 4) {
      const v = a[i] - 128;
      a[i] = a[i + 1] = a[i + 2] = v > 0 ? 255 : 0;
      a[i + 3] = Math.min(255, Math.abs(v) * 2.1);
    }
    g.putImageData(D, 0, 0);
    c.drawImage(b, x, y, w, h);
    c.globalAlpha = 1;
    const s = c.createLinearGradient(0, y, 0, y + h);
    s.addColorStop(0, '#ffffff3d');
    s.addColorStop(0.42, '#ffffff00');
    s.addColorStop(1, '#0000005c');
    c.fillStyle = s;
    c.fillRect(x, y, w, h);
    c.restore();
  }
  /* Fachwerk zwischen zwei Punkten */
  function traeger(c, x1, y1, x2, y2, b, f, f2) {
    const L = Math.hypot(x2 - x1, y2 - y1);
    c.save();
    c.translate(x1, y1);
    c.rotate(Math.atan2(y2 - y1, x2 - x1));
    c.strokeStyle = f2;
    c.lineWidth = b * 0.1;
    c.beginPath();
    for (let x = 0, i = 0; x < L; x += b, i++) {
      c.moveTo(x, i % 2 ? -b / 2 : b / 2);
      c.lineTo(Math.min(L, x + b), i % 2 ? b / 2 : -b / 2);
      c.moveTo(x, -b / 2);
      c.lineTo(x, b / 2);
    }
    c.stroke();
    c.strokeStyle = f;
    c.lineWidth = b * 0.2;
    c.beginPath();
    c.moveTo(0, -b / 2);
    c.lineTo(L, -b / 2);
    c.moveTo(0, b / 2);
    c.lineTo(L, b / 2);
    c.stroke();
    c.restore();
  }
  /* Bohrplattform auf Stelzen, s: Größe, kaputt: gekippt und brennend */
  function plattform(c, x, y, s, F, kaputt) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    if (kaputt) c.rotate(0.2);
    for (const a of [-62, -22, 24, 62]) {
      traeger(c, a, -20, a * 1.1, 96, 9, F.m, F.d);
    }
    for (const h of [14, 48]) traeger(c, -66, h, 66, h + 4, 6, F.m, F.d);
    const st = (d, f) => {
      c.fillStyle = f;
      c.fill(P2(d));
    };
    st('M-92-34H92l-8 18H-84z', F.m);
    st('M-92-34H92v5H-92z', F.l);
    st('M-84-16H84l-3 5H-81z', F.d);
    st('M-70-34v-30h34v30z', F.m);
    st('M-70-64h34v5h-34z', F.l);
    st('M-30-34v-48h26v48z', F.d);
    st('M-30-82h26v4h-26z', F.l);
    st('M6-34v-22h58v22z', F.m);
    st('M6-56h58v4H6z', F.l);
    st('M12-56a12 10 0 0 1 24 0z', F.l);
    traeger(c, 76, -34, 76, -116, 8, F.l, F.m);
    if (!kaputt) traeger(c, 76, -112, 16, -98, 6, F.l, F.m);
    traeger(c, -17, -82, -17, -138, 5, F.l, F.m);
    c.fillStyle = F.w;
    for (const [a, b] of [
      [-64, -54], [-55, -54], [-46, -54], [-64, -44], [-46, -44], [-24, -72], [-14, -72], [-24, -60], [-14, -50],
      [12, -46], [22, -46], [44, -46], [54, -46],
    ])
      c.fillRect(a, b, 5, 4);
    c.strokeStyle = F.l;
    c.lineWidth = 1;
    c.beginPath();
    for (let a = -90; a <= 90; a += 9) {
      c.moveTo(a, -34);
      c.lineTo(a, -41);
    }
    c.moveTo(-90, -41);
    c.lineTo(90, -41);
    c.stroke();
    c.restore();
  }
  /* Deck aus Stahlplatten ganz vorn */
  function deck(c, w, h, F) {
    const y = h - 60;
    c.fillStyle = F.m;
    c.fillRect(0, y, w, 60);
    c.fillStyle = F.l;
    c.fillRect(0, y, w, 3);
    c.fillStyle = F.d;
    c.fillRect(0, y + 3, w, 5);
    const R = zuf(5);
    for (let x = -20, i = 0; x < w; x += 64, i++)
      for (let z = 0; z < 3; z++) {
        const X = x + (z % 2) * 30, yy = y + 8 + z * 18;
        c.fillStyle = R() < 0.5 ? '#0000001c' : '#ffffff12';
        c.fillRect(X, yy, 63, 17);
        c.strokeStyle = '#0006';
        c.lineWidth = 1;
        c.strokeRect(X + 0.5, yy + 0.5, 63, 17);
        c.fillStyle = '#ffffff30';
        for (const a of [4, 59]) for (const b of [4, 13]) c.fillRect(X + a, yy + b, 1.4, 1.4);
        if (R() < 0.16) {
          c.fillStyle = '#0005';
          for (let a = 0; a < 5; a++) c.fillRect(X + 16 + a * 7, yy + 5, 4, 8);
        }
      }
    for (let x = 0; x < w; x += 22) {
      c.fillStyle = '#e8b23a';
      c.beginPath();
      c.moveTo(x, y + 3);
      c.lineTo(x + 11, y + 3);
      c.lineTo(x + 6, y + 8);
      c.lineTo(x - 5, y + 8);
      c.fill();
    }
    c.strokeStyle = F.l;
    c.lineWidth = 1.6;
    c.globalAlpha = 0.8;
    c.beginPath();
    for (let x = 8; x < w; x += 34) {
      c.moveTo(x, y);
      c.lineTo(x, y - 15);
    }
    c.moveTo(0, y - 15);
    c.lineTo(w, y - 15);
    c.moveTo(0, y - 8);
    c.lineTo(w, y - 8);
    c.stroke();
    c.globalAlpha = 1;
  }
  function feuerSchein(c, x, y, r, f = '#ff7a1f') {
    const s = c.createRadialGradient(x, y, 0, x, y, r);
    s.addColorStop(0, f + 'cc');
    s.addColorStop(0.35, f + '55');
    s.addColorStop(1, f + '00');
    c.fillStyle = s;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
  }

  /* ---------- Die sechs Karten ----------
     Jede malt drei Schichten: Himmel, Ferne, Boden. a: Akt 0 bis 2, w und h: sichtbare Fläche, q: Feinheit, kr: Höhe des
     Kraters */
  const MALER = {
    frost(a, w, h, q, kr, sc) {
      const P = [
        {
          v: [[0, '#04151b'], [0.45, '#0d444e'], [0.74, '#37898d'], [1, '#f3ad80']], l1: '#a9d6d3', m1: '#5fa3a5',
          d1: '#356f77', z1: '#6fb0b0', l2: '#5a9a9c', m2: '#2b6c73', d2: '#17444c', sn: '#f7fdfb', ss: '#86b9c2',
        },
        {
          v: [[0, '#020612'], [0.5, '#07203c'], [0.8, '#12466a'], [1, '#2c7b8d']], l1: '#6f9fc0', m1: '#2f5f86',
          d1: '#173a5c', z1: '#1f5474', l2: '#3f7196', m2: '#173f60', d2: '#0a2036', sn: '#d6ecff', ss: '#4f7fa8',
        },
        {
          v: [[0, '#1a2148'], [0.42, '#5c4f86'], [0.72, '#e08c8c'], [1, '#ffd9a6']], l1: '#e6c4d2', m1: '#9a86ae',
          d1: '#5b5688', z1: '#d49aa4', l2: '#a58fb4', m2: '#5a5488', d2: '#2e2f5c', sn: '#fff1ea', ss: '#a59ac6',
        },
      ][a];
      return [
        c => {
          verlauf(c, w, h, P.v);
          sterne(c, w, h * 0.7, a === 1 ? 260 : 120, 11, a === 2 ? 0.45 : 1);
          const r = clamp(w * 0.13, 62, 104);
          c.save();
          c.translate(w * 0.74, h * 0.27);
          ring(c, r, false, '#f7dcc0');
          legt(
            c,
            planet(r, sc, {
              a: '#ffd2ab', b: '#b9502e', d: a === 1 ? '#1a1420' : '#4a1c12', band: 7, n: -0.3, s: 3, lx: -0.62,
              ly: -0.42, rand: '#ffe6cf',
            }),
            2 * r + 8,
            2 * r + 8,
            -r - 4,
            -r - 4
          );
          ring(c, r, true, '#fdebd9');
          c.restore();
          legt(
            c,
            wolken(w, h, q * 0.7, {
              f: 0.0045, st: 4.5, s: 2, ab: 0.5, w: 0.35, c: a === 2 ? '#ffd8c4' : a ? '#4d7f9e' : '#b9e0dc',
              d: a === 2 ? '#8d6a93' : a ? '#12304c' : '#2f7178', y0: h * 0.3, y1: h * 0.8, a: 0.55,
            }),
            w,
            h
          );
        },
        c => {
          legt(
            c,
            kette(w, h, q, {
              y: h - 70, h: h * 0.5, f: 0.0042, s: 8.4, l: P.l1, m: P.m1, d: P.d1, z: P.z1, sn: P.sn, ss: P.ss, sh: 0.7,
              dz: 0.22, du: 0.62,
            }),
            w,
            h
          );
          legt(
            c,
            wolken(w, h, q * 0.6, {
              f: 0.006, st: 5, s: 9, ab: 0.42, w: 0.4, c: P.z1, d: P.z1, y0: h * 0.52, y1: h * 0.95, a: 0.5,
            }),
            w,
            h
          );
          legt(
            c,
            kette(w, h, q, {
              y: h - 46, h: h * 0.3, f: 0.0065, s: 31.2, l: P.l2, m: P.m2, d: P.d2, z: P.z1, sn: P.sn, ss: P.ss,
              sh: 0.5, dz: 0.04, du: 0.35,
            }),
            w,
            h
          );
          const R = zuf(21);
          for (let i = 0; i < w / 26; i++) {
            const x = R() * w;
            baum(
              c,
              x,
              h - 44 + R() * 8,
              20 + R() * 26,
              {
                st: '#122a30', d: a === 2 ? '#2a2a4c' : '#0f3238', m: a === 2 ? '#4a4672' : '#1f5258',
                h: a === 1 ? '#6fa0c4' : '#d5ebe8',
              },
              R
            );
          }
        },
        c => {
          legt(
            c,
            boden(w, h, q, {
              art: 'schnee', s: 4, l: a === 1 ? '#cfe6fb' : a === 2 ? '#fff1ea' : '#f3fbf9',
              m: a === 1 ? '#7fa6cc' : a === 2 ? '#d6bfd6' : '#bcdcda',
              d: a === 1 ? '#3f658f' : a === 2 ? '#8d83b4' : '#7fb0b2', glanz: 1, riss: a === 2 ? 0.75 : 0,
              g: '#3fb6e8', kalt: 1,
            }),
            w,
            h
          );
        },
      ];
    },
    duene(a, w, h, q, kr, sc) {
      const P = [
        {
          v: [[0, '#3f86a8'], [0.4, '#8fc3c4'], [0.72, '#f4deaa'], [1, '#f6c177']], l: '#ffe2a0', d: '#b8743a',
          z: '#f3d29a', f: ['#e0a867', '#b87443', '#7f4a30'], b: ['#ffdf9c', '#e3ab62', '#a8683a'],
        },
        {
          v: [[0, '#2a1740'], [0.4, '#8a2f55'], [0.7, '#f0683c'], [1, '#ffc15e']], l: '#ffb06a', d: '#5d2340',
          z: '#e8744a', f: ['#c25a4a', '#7f3448', '#451f3a'], b: ['#ffb56b', '#b75a44', '#5a2740'],
        },
        {
          v: [[0, '#050a1c'], [0.5, '#16264a'], [0.8, '#3d4a6e'], [1, '#8a7a78']], l: '#9aa6c4', d: '#1c2340',
          z: '#4a5476', f: ['#5a668c', '#333d62', '#181e3a'], b: ['#a5aec6', '#5c6688', '#262d4e'],
        },
      ][a];
      return [
        c => {
          verlauf(c, w, h, P.v);
          if (a === 0) {
            sonne(c, w * 0.76, h * 0.2, 17, '#fffbe6', '#fff0b0');
            sonne(c, w * 0.865, h * 0.3, 9, '#fff3d8', '#ffd58a');
          } else if (a === 1) {
            sonne(c, w * 0.7, h * 0.56, 24, '#fff0c0', '#ffb04a');
            sonne(c, w * 0.8, h * 0.62, 12, '#ffd9a0', '#ff7a3a');
          } else {
            sterne(c, w, h * 0.75, 300, 5);
            legt(
              c,
              planet(54, sc, { a: '#e8dcc8', b: '#9c8f86', d: '#10131f', n: 0.2, s: 6, lx: -0.7, ly: -0.3 }),
              116,
              116,
              w * 0.74,
              h * 0.12
            );
            legt(
              c,
              planet(17, sc, { a: '#d0a080', b: '#8a5a4a', d: '#10131f', n: 0.2, s: 1, lx: -0.7, ly: -0.3 }),
              42,
              42,
              w * 0.63,
              h * 0.1
            );
          }
          legt(
            c,
            wolken(w, h, q * 0.7, {
              f: 0.004, st: 6, s: 14, ab: 0.5, w: 0.4, c: a === 2 ? '#5a6890' : '#fff3d6',
              d: a === 1 ? '#a03a4a' : a ? '#1c2744' : '#d9b98a', y0: h * 0.12, y1: h * 0.75, a: a === 2 ? 0.35 : 0.6,
            }),
            w,
            h
          );
        },
        c => {
          legt(
            c,
            kette(w, h, q, {
              y: h - 84, h: h * 0.4, f: 0.0034, s: 12.6, tafel: 1, l: P.f[0], m: P.f[1], d: P.f[2], z: P.z, dz: 0.34,
              du: 0.5,
            }),
            w,
            h
          );
          legt(
            c,
            duenen(w, h, q, { y: h - 66, h: 80, f: 0.0042, s: 3.3, l: P.l, d: P.d, z: P.z, dz: 0.25, du: 0.3 }),
            w,
            h
          );
          if (a === 2) wrack(c, w * 0.27, h - 92, sc);
          legt(
            c,
            duenen(w, h, q, { y: h - 36, h: 76, f: 0.0031, s: 8.8, l: P.l, d: P.d, z: P.z, dz: 0.06, du: 0.1 }),
            w,
            h
          );
        },
        c => legt(c, boden(w, h, q, { art: 'sand', s: 9, l: P.b[0], m: P.b[1], d: P.b[2], glanz: a === 0 }), w, h),
      ];
    },
    glut(a, w, h, q, kr, sc) {
      const P = [
        { v: [[0, '#0f0d14'], [0.45, '#33262e'], [0.75, '#7a4a3c'], [1, '#d98a52']], z: '#7a4c40' },
        { v: [[0, '#0c070b'], [0.45, '#3a161a'], [0.75, '#a83a1c'], [1, '#ff9a3c']], z: '#8a3420' },
        { v: [[0, '#080306'], [0.4, '#4a0f12'], [0.72, '#d2420f'], [1, '#ffc04a']], z: '#b0401a' },
      ][a],
        K = [w / 2, h - 52 - kr, Math.min(w * 0.46, 330), 20];
      return [
        c => {
          verlauf(c, w, h, P.v);
          sterne(c, w, h * 0.35, 60, 8, 0.5);
          legt(
            c,
            wolken(w, h, q * 0.7, {
              f: 0.0036, st: 3, s: 5, ab: 0.4, w: 0.35, c: ['#7d6862', '#b0503a', '#ff8a3a'][a], d: '#1a1216',
              y0: -h * 0.2, y1: h * 0.75, a: 0.85,
            }),
            w,
            h
          );
          const R = zuf(3);
          c.save();
          for (let i = 0; i < 46; i++) {
            const u = i / 46,
              x = w / 2 + u * w * 0.2 + Math.sin(i * 0.8) * 16 * u,
              y = kr - u * (kr + 30),
              r = 16 + u * 74;
            const s = c.createRadialGradient(x - r * 0.3, y - r * 0.2, 0, x, y, r);
            const f = a && u < 0.25 ? '#c2552a' : ['#5d5052', '#4a3436', '#4a2626'][a];
            s.addColorStop(0, f + '66');
            s.addColorStop(0.6, '#1d161a55');
            s.addColorStop(1, '#1d161a00');
            c.fillStyle = s;
            c.beginPath();
            c.arc(x + (R() - 0.5) * 30 * u, y, r, 0, TAU);
            c.fill();
          }
          c.restore();
          if (a) feuerSchein(c, w / 2, kr, a === 2 ? 190 : 130, '#ff6a1f');
        },
        c => {
          legt(
            c,
            kette(w, h, q, {
              y: h - 62, h: h * 0.3, f: 0.0048, s: 44, l: '#6d4c48', m: '#3a2a30', d: '#1b1419', z: P.z, dz: 0.25,
              du: 0.6,
            }),
            w,
            h
          );
          legt(
            c,
            kette(w, h, q, {
              y: h - 52, h: 12, f: 0.004, s: 20, l: a ? '#8f5a48' : '#7d5f56', m: '#3d2c30', d: '#170f13', z: P.z,
              dz: 0.04, du: 0.34, kegel: K, lava: [0, 0.85, 1][a],
            }),
            w,
            h
          );
          if (a) feuerSchein(c, w / 2, kr + 4, 70, '#ffb03a');
          legt(
            c,
            kette(w, h, q, {
              y: h - 40, h: h * 0.13, f: 0.011, s: 71, l: '#5a4044', m: '#2a1e24', d: '#0f0a0e', z: P.z, dz: 0, du: 0.3,
              lava: a === 2 ? 0.9 : 0,
            }),
            w,
            h
          );
        },
        c =>
          legt(
            c,
            boden(w, h, q, {
              art: 'basalt', s: 2, l: '#6a5552', m: '#33272b', d: '#120c10', riss: [0.22, 0.45, 1.25][a],
            }),
            w,
            h
          ),
      ];
    },
    wald(a, w, h, q, kr, sc) {
      const P = [
        {
          v: [[0, '#2c5f6a'], [0.4, '#7fb3a0'], [0.75, '#d8e6b8'], [1, '#f4efc0']], n: '#cfe3c0',
          r: [
            ['#7fa996', '#8fb8a0', '#a8ccb0', '#6b9484'], ['#3f7a63', '#4f8f70', '#79b583', '#2f6050'],
            ['#16402f', '#24583c', '#4d8a4a', '#0f2c22'],
          ], b: ['#7fae5a', '#3f6d3a', '#1b3a26'],
        },
        {
          v: [[0, '#02060f'], [0.5, '#072033'], [0.8, '#0f4350'], [1, '#1f7a78']], n: '#1d5f66',
          r: [
            ['#0f3b47', '#13505a', '#1c6a70', '#0b2c38'], ['#0a2b36', '#0f3f48', '#1a5f64', '#07202a'],
            ['#04151c', '#082530', '#12484c', '#030d12'],
          ], b: ['#2c7a6a', '#0f3d3c', '#051b20'],
        },
        {
          v: [[0, '#140a0c'], [0.4, '#5a1f14'], [0.72, '#e0631c'], [1, '#ffc65a']], n: '#e07a2c',
          r: [
            ['#8a3a1c', '#a84a20', '#d2682a', '#6a2a16'], ['#4a1d14', '#63261a', '#96401e', '#341410'],
            ['#160a0a', '#260f0c', '#4d1e10', '#0c0506'],
          ], b: ['#7a3a1c', '#33190f', '#120909'],
        },
      ][a];
      return [
        c => {
          verlauf(c, w, h, P.v);
          if (a === 1) {
            sterne(c, w, h * 0.6, 260, 31);
            legt(
              c,
              planet(60, sc, {
                a: '#bfe8e0', b: '#5a9c9c', d: '#061420', band: 4, n: 0.4, s: 9, lx: -0.55, ly: -0.5, rand: '#d8fff6',
              }),
              128,
              128,
              w * 0.7,
              h * 0.1
            );
          }
          if (a === 0) sonne(c, w * 0.72, h * 0.24, 20, '#fffdf0', '#fff6c8');
          legt(
            c,
            wolken(w, h, q * 0.7, {
              f: 0.004, st: 4, s: 19, ab: 0.42, w: 0.4, c: a === 2 ? '#ff9a4a' : a ? '#1c5a68' : '#f7fbe8',
              d: a === 2 ? '#2a1210' : a ? '#041420' : '#9cc4ac', y0: a === 2 ? -h * 0.3 : h * 0.1, y1: h * 0.8,
              a: a === 2 ? 0.9 : 0.6,
            }),
            w,
            h
          );
        },
        c => {
          legt(
            c,
            kette(w, h, q, {
              y: h - 60, h: h * 0.34, f: 0.0036, s: 17, l: P.r[0][2], m: P.r[0][0], d: P.r[0][3], z: P.n, dz: 0.35,
              du: 0.5,
            }),
            w,
            h
          );
          for (let r = 0; r < 3; r++) {
            const R = zuf(40 + r),
              [st, d, m2, s] = [P.r[r][3], P.r[r][0], P.r[r][1], P.r[r][2]],
              gr = [0.34, 0.52, 0.74][r] * h,
              n = Math.round(w / [17, 30, 58][r]);
            for (let i = 0; i < n; i++) {
              const x = ((i + R() * 0.9) / n) * w, mi = Math.abs(x / w - 0.5) * 2;
              baum(
                c,
                x,
                h - 46 + r * 3,
                gr * (0.5 + R() * 0.5) * (r === 2 ? 0.35 + 0.65 * mi * mi : 1),
                { st: st || s, d, m: m2, h: s },
                R
              );
            }
            if (r < 2)
              legt(
                c,
                wolken(w, h, q * 0.5, {
                  f: 0.0055, st: 4.5, s: 50 + r * 7, ab: 0.34, w: 0.4, c: P.n, d: P.n, y0: h * 0.45, y1: h * 1.02,
                  a: 0.62,
                }),
                w,
                h
              );
            if (a === 2)
              for (let i = 0; i < 6; i++) feuerSchein(c, R() * w, h - 60 - R() * 50, 50 + R() * 70, '#ff6a1f');
          }
        },
        c => {
          legt(
            c,
            boden(w, h, q, { art: 'moos', s: 6, l: P.b[0], m: P.b[1], d: P.b[2], riss: a === 2 ? 0.2 : 0 }),
            w,
            h
          );
          const R = zuf(77);
          c.lineCap = 'round';
          for (let i = 0; i < w * 1.5; i++) {
            const x = R() * w, y = h - 57 + R() * 24 + (fbm(x * 0.006 + 6, 2, 3) - 0.5) * 30, l = 4 + R() * 11;
            c.strokeStyle = R() < 0.3 ? P.b[0] : R() < 0.6 ? P.b[1] : P.b[2];
            c.lineWidth = 0.8 + R();
            c.beginPath();
            c.moveTo(x, y);
            c.quadraticCurveTo(x + (R() - 0.5) * 4, y - l * 0.6, x + (R() - 0.5) * 12, y - l);
            c.stroke();
          }
          for (let i = 0; i < w / 38; i++) {
            const x = R() * w, y = h - 44 + R() * 12, g = 3 + R() * 4;
            c.fillStyle = a === 1 ? '#6ffff0' : a === 2 ? '#3a2016' : '#d9cfa8';
            c.fillRect(x - 1, y - g, 2, g + 2);
            c.beginPath();
            c.ellipse(x, y - g, g, g * 0.62, 0, Math.PI, TAU);
            c.fillStyle = a === 1 ? '#3fe0d8' : a === 2 ? '#5a2a18' : '#c9603c';
            c.fill();
            if (a === 1) feuerSchein(c, x, y - g, 22, '#3fe0d8');
          }
        },
      ];
    },
    sturm(a, w, h, q, kr, sc) {
      const P = [
        {
          v: [[0, '#24384a'], [0.4, '#56707e'], [0.62, '#c2ccc4'], [1, '#c2ccc4']],
          s: ['#dfeae6', '#4d7280', '#1f3a48', '#b4c4c0'], w: ['#dfe8e4', '#4a606e'],
          F: { l: '#9fb2b8', m: '#5b6e78', d: '#26343e', w: '#ffe2a0' },
        },
        {
          v: [[0, '#0a1018'], [0.4, '#1c2a38'], [0.62, '#4a5c68'], [1, '#4a5c68']],
          s: ['#a9c4cc', '#2a4452', '#0d1c28', '#3d505c'], w: ['#6f8290', '#0f1822'],
          F: { l: '#6f838e', m: '#35454f', d: '#141d25', w: '#ffd68a' },
        },
        {
          v: [[0, '#0c0a12'], [0.4, '#2a2030'], [0.62, '#8a5040'], [1, '#8a5040']],
          s: ['#e0a880', '#3a3a4a', '#12121e', '#7a4a40'], w: ['#a06a5a', '#17101a'],
          F: { l: '#7a7a86', m: '#393c48', d: '#14151d', w: '#ffc070' },
        },
      ][a],
        yh = h * 0.63;
      return [
        c => {
          verlauf(c, w, h, P.v);
          for (const [f, s, y1, al] of [[0.0032, 4, 0.66, 0.95], [0.0058, 23, 0.6, 0.8]])
            legt(
              c,
              wolken(w, h, q * 0.75, {
                f, st: 2.7, s, ab: a ? 0.32 : 0.42, w: 0.34, c: P.w[0], d: P.w[1], y0: -h * 0.35, y1: h * y1, a: al,
              }),
              w,
              h
            );
        },
        c => {
          legt(c, meer(w, h, q, yh, { s: 7, l: P.s[0], m: P.s[1], d: P.s[2], z: P.s[3] }), w, h);
          const F = { ...P.F };
          c.globalAlpha = 0.55;
          plattform(c, w * 0.56, yh - 1, 0.26, F);
          plattform(c, w * 0.4, yh - 1, 0.18, F);
          c.globalAlpha = 1;
          const b = neu(w * sc, h * sc), x = b.getContext('2d');
          x.scale(sc, sc);
          plattform(x, w * 0.15, h - 128, 1, F);
          plattform(x, w * 0.86, h - (a === 2 ? 92 : 134), 1.08, F, a === 2);
          x.setTransform(1, 0, 0, 1, 0, 0);
          patina(x, 0, 0, b.width, b.height, 0.55);
          legt(c, b, w, h);
          if (a === 2) {
            feuerSchein(c, w * 0.86, h - 190, 120, '#ff6a1f');
            feuerSchein(c, w * 0.83, h - 140, 70, '#ffb03a');
          }
          legt(
            c,
            wolken(w, h, q * 0.5, {
              f: 0.008, st: 3, s: 61, ab: 0.45, w: 0.4, c: P.s[0], d: P.s[3], y0: h * 0.68, y1: h * 1.04, a: 0.6,
            }),
            w,
            h
          );
        },
        c => {
          const b = neu(w * sc, h * sc), x = b.getContext('2d');
          x.scale(sc, sc);
          deck(x, w, h, P.F);
          x.setTransform(1, 0, 0, 1, 0, 0);
          patina(x, 0, b.height - 76 * sc, b.width, 76 * sc, 0.6);
          legt(c, b, w, h);
        },
      ];
    },
    werft(a, w, h, q, kr, sc) {
      const F = [
        { l: '#a9b8cc', m: '#56657c', d: '#212b3c', w: '#ffe2a0' },
        { l: '#93a2ba', m: '#475670', d: '#1a2334', w: '#ffd68a' },
        { l: '#b09a94', m: '#58505e', d: '#221c2a', w: '#ffb060' },
      ][a],
        N = [['#4a3f8a', '#0f1030'], ['#2f5f9a', '#081226'], ['#a8402c', '#1a0a14']][a];
      return [
        c => {
          verlauf(c, w, h, [[0, '#03040c'], [1, '#0b0f22']]);
          legt(
            c,
            wolken(w, h, q * 0.7, {
              f: 0.0036, st: 1.3, s: 88, ab: 0.42, w: 0.4, c: N[0], d: N[1], y0: -h * 0.4, y1: h * 1.2, a: 0.75,
            }),
            w,
            h
          );
          sterne(c, w, h * 1.4, 520, 17);
          const r = w * 1.05,
            cx = w * 0.5,
            cy = h * 0.62 + r,
            l = hx(a === 2 ? '#6a3a34' : '#3f7f9f'),
            d = hx('#060a18'),
            la = hx(a === 2 ? '#8a4a34' : '#6f8a5a'),
            wo = hx('#e6f2f6');
          legt(
            c,
            pixel(w, h, q, (x, y, p) => {
              const e = Math.hypot(x - cx, y - cy) / r;
              if (e > 1.05) {
                p[3] = 0;
                return;
              }
              if (e > 1) {
                const k = 1 - (e - 1) / 0.05;
                p[0] = a === 2 ? 255 : 120;
                p[1] = a === 2 ? 130 : 200;
                p[2] = a === 2 ? 80 : 255;
                p[3] = 130 * k * k * k * sm(1, 0.15, x / w);
                return;
              }
              const z = 1 / (1.03 - e),
                u = (x - cx) * 0.0016 * Math.pow(z, 0.32) + 5,
                v = Math.pow(z, 0.42) * 1.9,
                n = fbm(u * 3, v, 5),
                m = fbm(u * 5 + 9, v * 1.8 + 3, 5);
              mix(p, l, la, sm(0.5, 0.6, n));
              zieh(p, wo, sm(0.52, 0.72, m) * 0.8);
              zieh(p, d, sm(0.15, 0.95, x / w + (1 - e) * 1.2) * 0.92);
              if (x / w > 0.5 && n > 0.52 && NT[(Math.floor(x) * 131 + Math.floor(y) * 57) & 65535] > 0.985) {
                p[0] = 255;
                p[1] = 205;
                p[2] = 120;
              }
              zieh(p, a === 2 ? [255, 150, 90] : [150, 215, 255], sm(0.965, 1, e) * (1 - x / w) * 0.8);
            }),
            w,
            h
          );
        },
        c => {
          const b = neu(w * sc, h * sc), x = b.getContext('2d');
          x.scale(sc, sc);
          const by = h - 70;
          /* Dock: zwei Türme, Querträger, ein halbfertiges Schiff */
          for (const [X, s] of [[w * 0.1, 1], [w * 0.9, -1]]) {
            traeger(x, X, by + 30, X, h * 0.2, 26, F.l, F.m);
            traeger(x, X + s * 26, by + 30, X + s * 26, h * 0.32, 16, F.m, F.d);
            if (!(a > 0 && s < 0)) traeger(x, X, h * 0.24, X + s * w * 0.2, h * 0.24, 14, F.l, F.m);
            else {
              x.save();
              x.translate(X - w * 0.05, h * 0.24);
              x.rotate(0.5);
              traeger(x, 0, 0, -w * 0.13, 0, 14, F.m, F.d);
              x.restore();
              traeger(x, X, h * 0.24, X - w * 0.035, h * 0.24, 14, F.l, F.m);
            }
            x.fillStyle = F.m;
            x.fillRect(X - 24, h * 0.17, 48, 26);
            x.fillStyle = F.l;
            x.fillRect(X - 24, h * 0.17, 48, 4);
            x.fillStyle = F.w;
            for (let i = 0; i < 5; i++) x.fillRect(X - 19 + i * 9, h * 0.17 + 10, 5, 5);
          }
          x.save();
          x.translate(w * 0.3, h * 0.3);
          x.scale(0.62, 0.62);
          x.globalAlpha = 0.95;
          teile(x, 'kreuzer');
          x.restore();
          x.strokeStyle = F.l;
          x.lineWidth = 1.3;
          for (const u of [0.14, 0.2, 0.26])
            if (1) {
              x.beginPath();
              x.moveTo(w * (u + 0.06), h * 0.25);
              x.lineTo(w * (u + 0.075), h * 0.28);
              x.stroke();
            }
          x.fillStyle = F.d;
          x.beginPath();
          x.arc(w * 0.77, by - 34, 40, Math.PI, TAU);
          x.fill();
          x.fillStyle = F.m;
          x.fillRect(w * 0.77 - 46, by - 36, 92, 40);
          x.fillStyle = F.l;
          x.fillRect(w * 0.77 - 46, by - 36, 92, 4);
          x.setTransform(1, 0, 0, 1, 0, 0);
          patina(x, 0, 0, b.width, b.height, 0.6);
          legt(c, b, w, h);
          const g = a === 2 ? '#ff6a1f' : '#4fd8ff';
          feuerSchein(c, w * 0.77, by - 46, a === 2 ? 150 : 60, g);
          c.fillStyle = a === 2 ? '#ffd9a0' : '#c8f6ff';
          for (let i = -2; i < 3; i++) c.fillRect(w * 0.77 + i * 14 - 3, by - 58 + Math.abs(i) * 4, 6, 14);
        },
        c => {
          const b = neu(w * sc, h * sc), x = b.getContext('2d');
          x.scale(sc, sc);
          deck(x, w, h, F);
          x.setTransform(1, 0, 0, 1, 0, 0);
          patina(x, 0, b.height - 76 * sc, b.width, 76 * sc, 0.6);
          legt(c, b, w, h);
        },
      ];
    },
  };
  /* Das alte Wrack in den Dünen: der Rumpf eines Trägers, schief im Sand */
  function wrack(c, x, y, sc) {
    const b = neu(520 * sc, 260 * sc), g = b.getContext('2d');
    g.scale(sc, sc);
    g.translate(260, 130);
    g.rotate(-0.2);
    teile(g, 'boss');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = '#141a30b0';
    g.fillRect(0, 0, b.width, b.height);
    patina(g, 0, 0, b.width, b.height, 0.9);
    c.drawImage(b, x - 260, y - 130, 520, 260);
  }
  /* Schichten einer Karte bauen. o: {w,h: sichtbare Fläche, sc: Punkte je Maß, kr: Höhe des Kraters} */
  const IDS = ['frost', 'duene', 'glut', 'wald', 'sturm', 'werft'];
  function szene(ka, ak, o) {
    const q = Math.min(1.3, Math.max(0.8, o.sc)),
      w = o.w + 40,
      L = MALER[IDS[ka] || 'frost'](ak, w, o.h, q, o.kr, o.sc);
    return L.map(f => layer(w, o.h, o.sc, f));
  }
  /* Kleines Vorschaubild für das Menü */
  const klein = [];
  function vorschau(ka) {
    if (!klein[ka]) {
      const c = neu(208, 117), x = c.getContext('2d'), sc = 208 / 760;
      for (const f of MALER[IDS[ka]](0, 760, 428, sc * 1.6, 180, sc)) {
        x.save();
        x.scale(sc, sc);
        f(x);
        x.restore();
      }
      klein[ka] = c.toDataURL('image/jpeg', 0.82);
    }
    return klein[ka];
  }

  /* ---------- Flugkörper ----------
     t: Teile [Pfad, Farbe], l: Fugen im Blech, n: Nieten, g: Lampen [x,y,Größe,Farbe], e: Triebwerke [x,y,Länge], b:
     halbe Breite und Höhe des Bildes */
  const FL = '#ffc58f',
    SHIP = {
      scout: {
        b: [52, 34], e: [[-37, 11, 17], [37, 11, 17]],
        t: [
          ['M-46 2-21-16h42L46 2 17 18h-34z', '#4a626a'], ['M-46 2h92L17 18h-34z', '#1b2a30'],
          ['M-21-16h42l6 5h-54z', '#cfe6e6'], ['M-42 1-33-5h12v6zM42 1 33-5H21v6z', '#6d8a93'],
          ['M-18-7h36v8h-36z', '#ff6a2d'], ['M-14-5.500h16v3h-16z', '#ffe6d6'], ['M-1-28h2v13h-2z', '#8fb3b5'],
          ['M-41 4h8l-3 7h-6zM41 4h-8l3 7h6z', '#0e171b'],
        ],
        l: 'M-28-10v13M28-10v13M-30 9h60M-9 10v8M9 10v8M-37-1l-5 3',
        n: [[-24, -8], [24, -8], [-24, 6], [24, 6], [-15, 13], [15, 13]],
        g: [[0, -28, 3, '#ff6a2d'], [-31, -2, 1.6, '#8ff0ea'], [31, -2, 1.6, '#8ff0ea']],
      },
      fighter: {
        b: [78, 36], e: [[-25, 16, 18], [25, 16, 18]],
        t: [
          ['M-74 12-28-8-12-17h24L28-8 74 12 42 13 22 22h-44L-42 13z', '#54616f'],
          ['M-74 12-24 6h48l50 6-32 1-20 9h-44l-20-9z', '#1c2632'], ['M-28-8-12-17h24L28-8 12-13h-24z', '#d5e0e8'],
          ['M-9-10H9l4 9h-26z', '#ff6a2d'], ['M-6-9H1l-3 7h-8z', '#ffd9c2'],
          ['M-58 7-40 1-38 6zM58 7 40 1 38 6z', '#ff6a2d'], ['M-31 8h9v10h-9zM22 8h9v10h-9z', '#0e161e'],
          ['M-74 11v-9h2v9zM72 11V2h2v9z', '#93a4b2'],
        ],
        l: 'M-50 3-32 8M50 3 32 8M-34-5-22 6M34-5 22 6M-16 7v14M16 7v14M-12 1h24M-62 8l6 3M62 8l-6 3',
        n: [[-44, 4], [44, 4], [-18, -6], [18, -6], [-12, 17], [12, 17], [0, 13]],
        g: [[-73, 2, 2.4, '#ff5a3d'], [73, 2, 2.4, '#ff5a3d']],
      },
      bomber: {
        b: [90, 48], e: [[-52, 22, 20], [52, 22, 20], [-34, 24, 13], [34, 24, 13]],
        t: [
          ['M-84-16-62-36H62l22 20V8L64 24H-64L-84 8z', '#5b6a60'], ['M-84-2H84V8L64 24H-64L-84 8z', '#232d2b'],
          ['M-62-36H62l5 5H-67z', '#d7e4d8'], ['M-84-16-72-27V17L-84 8zM84-16 72-27V17L84 8z', '#3d4a43'],
          ['M-50-22h26v8h-26zM-13-22h26v8h-26zM24-22h26v8H24z', '#93a89a'],
          ['M-47-20h20v2h-20zM-10-20h20v2h-20zM27-20h20v2H27z', '#e9f6ea'], ['M-60 3h120v5H-60z', '#c98a2d'],
          ['M-24 24h48l-8 11h-32z', '#ff6a2d'], ['M-16 26h32l-4 5h-24z', '#3a1408'],
          ['M-30-44h14v9h-14zM18-42h9v7h-9z', '#6f7f74'],
        ],
        l: 'M-56-36v60M-18-30v54M18-30v54M56-36v60M-84-9h28M56-9h28M-54 14h108M-40 8v16M40 8v16',
        n: [
          [-64, -24], [64, -24], [-64, 14], [64, 14], [-36, -6], [0, -6], [36, -6], [-36, 17], [36, 17], [-76, -6],
          [76, -6],
        ], g: [[-78, -12, 2.6, '#ff5a3d'], [78, -12, 2.6, '#8ff0ea'], [-23, -44, 2, '#ffd36b']],
      },
      schild: {
        b: [50, 38], e: [[-22, 16, 17], [22, 16, 17]],
        t: [
          ['M-44 4-30-18h60L44 4 26 20h-52z', '#5d5a4c'], ['M-44 4H44L26 20h-52z', '#25231b'],
          ['M-30-18h60l5 6h-70z', '#e8e1c8'], ['M-16-18a16 13 0 0 1 32 0z', '#ffd36b'],
          ['M-11-20a11 8 0 0 1 11-8l-2 8z', '#fff4d0'], ['M-21-17h42v4h-42z', '#8d7a3c'],
          ['M-37 0h9v4h-9zM28 0h9v4h-9z', '#ff6a2d'], ['M-46 3l-4-11 5-1 5 9zM46 3l4-11-5-1-5 9z', '#a89a62'],
        ],
        l: 'M-24-11v14M24-11v14M-8-11v14M8-11v14M-30 11h60M-14 12v8M14 12v8',
        n: [[-32, -6], [32, -6], [-16, -4], [16, -4], [0, -4], [-20, 15], [20, 15]],
        g: [[0, -22, 9, '#ffd36b'], [-47, -8, 2.5, '#ffe9a8'], [47, -8, 2.5, '#ffe9a8']],
      },
      sturz: {
        b: [34, 48], e: [[0, -30, -16]],
        t: [
          ['M0 36 30-12 12-28H-12L-30-12z', '#566070'], ['M0 36 30-12 16-10 0 16-16-10-30-12z', '#1c2632'],
          ['M-9-22h18l-4 12h-10z', '#d5e0e8'], ['M-6-20h7l-2 6h-3z', '#7fd6e8'], ['M-3 10h6v12h-6z', '#ff4a2d'],
          ['M-26-10h8v4h-8zM18-10h8v4h-8z', '#ff6a2d'], ['M-8-34h16l3 7h-22z', '#2b3644'],
        ],
        l: 'M-12-26-20-9M12-26 20-9M-9-6 0 10 9-6M-18-2-6 18M18-2 6 18',
        n: [[-22, -12], [22, -12], [-6, -2], [6, -2], [0, 28]], g: [[0, 16, 5, '#ff4a2d']],
      },
      tarn: {
        b: [46, 26], e: [[-13, 11, 12], [13, 11, 12]], f: '#c9a6ff',
        t: [
          ['M-40 6-14-12h28L40 6 10 14h-20z', '#3e3a52'], ['M-40 6H40L10 14h-20z', '#1c1a28'],
          ['M-14-12h28l5 5h-38z', '#b9b4d8'], ['M-6-6h12v5h-12z', '#c96bff'],
          ['M-40 6l10-7 4 3-6 4zM40 6 30-1l-4 3 6 4z', '#6a6390'],
        ], l: 'M-24-5-16 5M24-5 16 5M-8 1h16M-20 9h40', n: [[-18, 0], [18, 0], [-28, 4], [28, 4]],
        g: [[0, -3, 5, '#c96bff']],
      },
      teiler: {
        b: [58, 30], e: [[-34, 13, 15], [34, 13, 15]],
        t: [
          ['M-52 2-38-14h26l6 14-6 12h-26zM52 2 38-14H12L6 0l6 14h26z', '#566a70'],
          ['M-52 2H-6l-6 12h-26zM52 2H6l6 12h26z', '#1d2b30'], ['M-38-14h26l2 4h-30zM38-14H12l-2 4h30z', '#cfe6e6'],
          ['M-34-7h14v5h-14zM34-7H20v5h14z', '#7fd6e8'], ['M-9-4h18v3H-9zM-9 6h18v3H-9z', '#8a9ca0'],
          ['M-8-7h16v15h-16z', '#ff6a2d'], ['M-4-3h8v8h-8z', '#ffe6d6'],
        ],
        l: 'M-44-6v14M44-6v14M-17-10v23M17-10v23M-40 8h26M40 8H14',
        n: [[-40, -8], [40, -8], [-24, 3], [24, 3], [-14, 9], [14, 9]], g: [[0, 1, 7, '#ff6a2d']],
      },
      boss: {
        b: [232, 84], e: [[-148, 28, 32], [148, 28, 32], [-58, 46, 32], [58, 46, 32]],
        t: [
          ['M-220 2-176-36-64-48-42-70H74l28 24 96 16 24 32-46 26-82 8-30 22H-72l-28-20-86-10z', '#4d5f68'],
          ['M-220 2H222l-46 24-82 8-30 22H-72l-28-20-86-10z', '#1a272e'],
          ['M-42-70H74l7 6H-47zM-176-36-64-48l-3 5-104 11zM102-46l96 16-5 4-96-15z', '#d3e5e8'],
          ['M-168-28h86v9h-86zM112-27h72v9h-72z', '#5f747e'], ['M-30-62h86v20h-86z', '#33454e'],
          ['M-20-58h60v10h-60z', '#ffb27a'], ['M-18-57h26v3H-18z', '#fff0dc'],
          ['M-160-18h44v7h-44zM120-20h48v7h-48z', '#86a3aa'], ['M-204-2h60v5h-60zM150-2h56v5h-56z', '#ff6a2d'],
          ['M-10-84h5v15h-5zM18-92h3v23h-3zM34-80h8v11h-8z', '#8fa8b0'],
          ['M-120 30h90v5h-90zM44 30h80v5H44z', '#0c1418'], ['M-70-44h26v20h-26zM78-42h24v18H78z', '#3c4e57'],
        ],
        l: 'M-190-18v24M-140-30v52M-96-40v72M-60-44v96M-20-40v96M24-40v96M64-42v88M104-34v66M146-32v56M186-20v36M-200 12h400M-170-8h330M-80 42h150M-120-36l-20 14M100-44l22 16',
        n: [
          [-180, -8], [-150, -24], [-110, -30], [-76, -20], [-40, -28], [0, -28], [40, -28], [84, -20], [124, -26],
          [160, -20], [-160, 16], [-110, 20], [-50, 44], [0, 46], [50, 44], [120, 20], [170, 14],
        ],
        g: [
          [-7, -84, 3, '#ff5a3d'], [19, -92, 3, '#ff5a3d'], [-206, 0, 4, '#ff6a2d'], [206, 0, 4, '#8ff0ea'],
          [10, -53, 14, '#ffb27a'],
        ], fen: [[-150, -25, 9], [118, -24, 8], [-60, -12, 6], [60, -12, 3]],
      },
      kreuzer: {
        b: [238, 84], e: [[-178, 34, 32], [178, 34, 32], [-88, 46, 32], [88, 46, 32]],
        t: [
          ['M-230 0-200-28-120-40-80-62H80l40 22 80 12 30 28-30 20-100 14-34 18H-66l-34-18-100-14z', '#55606b'],
          ['M-230 0H230l-30 20-100 14-34 18H-66l-34-18-100-14z', '#1d252d'],
          ['M-80-62H80l7 6H-87zM-200-28-120-40l-3 5-74 10zM120-40l80 12-4 5-79-11z', '#d6e2ea'],
          ['M-26-62v-16h52v16z', '#3d4852'], ['M-18-74h36v5h-36z', '#ffb27a'],
          ['M-12-86h4v9h-4zM8-90h3v13H8z', '#9fb0bc'],
          ['M-190-20h76v8h-76zM114-20h76v8h-76z', '#6b7886'], ['M-64-52H64v14H-64z', '#36414c'],
          ['M-210-14h24v8h-24zM186-14h24v8h-24z', '#86a3aa'], ['M-150 22H150v14H-150z', '#0a1014'],
          ['M-150 22H150v4H-150z', '#7d2a16'], ['M-216 0h40v4h-40zM176 0h40v4h-40z', '#ff6a2d'],
          ['M-104-34h22v18h-22zM82-34h22v18H82z', '#46525e'],
        ],
        l: 'M-196-24v36M-150-30v44M-110-38v60M-70-54v70M-30-38v56M10-38v56M50-54v70M92-38v60M134-34v48M176-28v40M-210 8h420M-180-6h360M-60 44H60',
        n: [
          [-170, -2], [-130, -24], [-90, -8], [-50, -24], [0, -24], [50, -24], [90, -8], [130, -24], [170, -2],
          [-120, 14], [-40, 14], [40, 14], [120, 14],
        ],
        g: [
          [-10, -86, 3, '#ff5a3d'], [10, -90, 3, '#ff5a3d'], [0, -71, 12, '#ffb27a'], [-220, 1, 4, '#ff6a2d'],
          [220, 1, 4, '#8ff0ea'],
        ], fen: [[-58, -48, 15], [-184, -18, 8], [120, -18, 8]],
      },
      schwarm: {
        b: [24, 18], e: [[0, 7, 10]],
        t: [
          ['M-10 0C-18-4-22 2-23 8-17 4-12 6-8 6zM10 0C18-4 22 2 23 8 17 4 12 6 8 6z', '#6b4a3a'],
          ['M0-11C7-11 12-5 12 1 9 7 5 9 0 9S-9 7-12 1C-12-5-7-11 0-11z', '#54463e'],
          ['M-12 1C-8 3 8 3 12 1 9 7 5 9 0 9S-9 7-12 1z', '#1f1713'], ['M-6-9C-3-11 3-11 6-9L4-6h-8z', '#e0c9a8'],
          ['M-6-3C-3-5 3-5 6-3 4 1-4 1-6-3z', '#ff4a2d'],
        ], l: 'M-9-4-6 6M9-4 6 6', n: [[-7, 3], [7, 3]], g: [[0, -2, 4, '#ff4a2d']],
      },
      heiler: {
        b: [46, 30], e: [[-20, 14, 12], [20, 14, 12]], f: '#9cffc0',
        t: [
          ['M-34 2C-46-2-44 14-36 16L-28 10zM34 2C46-2 44 14 36 16L28 10z', '#3f6656'],
          ['M-34 4C-34-8-18-15 0-15S34-8 34 4C34 11 18 16 0 16S-34 11-34 4z', '#4f6f66'],
          ['M-34 4H34C34 11 18 16 0 16S-34 11-34 4z', '#192b27'],
          ['M-22-11C-14-14-6-15 0-15S14-14 22-11L16-8h-32z', '#d6efe2'], ['M-14-13C-12-22 12-22 14-13z', '#8fe8b8'],
          ['M-3-9h6v5h5v6h-5v5h-6v-5h-5v-6h5z', '#eafff2'],
        ],
        l: 'M-28-4C-10 0 10 0 28-4M-24 8v5M24 8v5M-14-9-16 4M14-9 16 4',
        n: [[-24, 1], [24, 1], [-12, 10], [12, 10], [0, 12]],
        g: [[0, -1, 9, '#6dffa8'], [-38, 8, 3.4, '#6dffa8'], [38, 8, 3.4, '#6dffa8']],
      },
      sniper: {
        b: [42, 44], e: [[-24, -2, 14], [24, -2, 14]],
        t: [
          ['M-5 0h10v10L3 36h-6L-5 10z', '#333d49'], ['M-3 32h6v8h-6z', '#8b98a6'],
          ['M-34-8C-26-14-18-18-12-18h24C18-18 26-14 34-8L16 6h-32z', '#4d5a68'], ['M-34-8H34L16 6h-32z', '#1a222b'],
          ['M-12-18h24l5 4h-34z', '#d5e0e8'], ['M-20-16l-9-9 3-2 11 9zM20-16l9-9-3-2-11 9z', '#7f8e9c'],
          ['M-7-8H7v9H-7z', '#5a1410'], ['M-4-6h8v5h-8z', '#ff4a2d'],
        ],
        l: 'M-22-12-14 3M22-12 14 3M-2 10v22M2 10v22M-12-4-7-4M12-4 7-4',
        n: [[-26, -8], [26, -8], [-12, -10], [12, -10]],
        g: [[0, -3, 7, '#ff4a2d'], [-28, -26, 2, '#ff4a2d'], [28, -26, 2, '#ff4a2d']],
      },
      mine: {
        b: [22, 22], e: [],
        t: [
          [
            'M-2-19h4v8h-4zM-2 11h4v8h-4zM-19-2h8v4h-8zM11-2h8v4h-8zM-14-12l3-3 5 6-3 3zM14-12l-3-3-5 6 3 3zM-14 12l3 3 5-6-3-3zM14 12l-3 3-5-6 3-3z',
            '#8a949a',
          ], ['M0-13a13 13 0 1 0 .01 0z', '#39434a'], ['M-11-6A13 13 0 0 1 11-6C4-9-4-9-11-6z', '#a9b6bc'],
          ['M-13 1h26a13 13 0 0 1-26 0z', '#171d21'], ['M0-5a5 5 0 1 0 .01 0z', '#ff3d1f'],
        ], l: 'M-12 0h24M-7-10-5 10M7-10 5 10', n: [[-9, 5], [9, 5], [0, 10]], g: [],
      },
      leger: {
        b: [72, 40], e: [[-44, 8, 17], [44, 8, 17]],
        t: [
          ['M-64-8C-52-24-22-28 0-28S52-24 64-8L54 10H-54z', '#4c5a4a'], ['M-64-8H64L54 10H-54z', '#1d2620'],
          ['M-34-25C-20-28 20-28 34-25L28-20h-56z', '#d3dfc6'], ['M-26-34C-20-40 20-40 26-34L30-26h-60z', '#6c7c62'],
          ['M-14-34h28v5h-28z', '#ffd36b'], ['M-38 10h76l-6 13h-64z', '#0e1410'], ['M-38 10h76v3h-76z', '#e8a02d'],
          ['M-60-7h16v5h-16zM44-7h16v5H44z', '#ff6a2d'],
        ],
        l: 'M-44-17v26M-22-24v33M22-24v33M44-17v26M-54 2h108',
        n: [[-50, -8], [50, -8], [-32, -12], [0, -14], [32, -12], [-32, 5], [0, 5], [32, 5]],
        g: [[0, -31, 8, '#ffd36b'], [-22, 17, 4, '#ff3d1f'], [0, 17, 4, '#ff3d1f'], [22, 17, 4, '#ff3d1f']],
      },
      koloss: {
        b: [76, 56], e: [[-40, 34, 20], [40, 34, 20], [0, 40, 16]],
        t: [
          ['M-66-4C-62-32-32-46 0-46S62-32 66-4L54 26 26 42h-52L-54 26z', '#5a4a44'],
          ['M-66-4H66L54 26 26 42h-52L-54 26z', '#231a18'],
          ['M-60-12C-52-32-34-40-18-43L-14-14-40-4zM60-12C52-32 34-40 18-43L14-14 40-4z', '#7d6a60'],
          ['M-14-44C-4-46 4-46 14-44L10-16h-20z', '#94806f'],
          ['M-46 2-16-8-14 20-34 30zM46 2 16-8 14 20 34 30z', '#4b3c37'], ['M-11-10h22l-3 34h-16z', '#362a27'],
          [
            'M-52-24C-44-34-34-39-20-42l1 4C-32-35-42-30-49-21zM52-24C44-34 34-39 20-42l-1 4C32-35 42-30 49-21z',
            '#eadcc8',
          ], ['M-24-6h48l-4 7h-40z', '#ff5a1f'], ['M-20-5h26l-2 3h-22z', '#ffe0b0'],
        ],
        l: 'M-38-34-28-12M38-34 28-12M-30 4-26 26M30 4 26 26M-8 4H8M-7 12H7M-6 20H6M-56 8l12 4M56 8 44 12',
        n: [
          [-50, -10], [50, -10], [-24, -34], [24, -34], [-20, -14], [20, -14], [-40, 6], [40, 6], [-24, 20], [24, 20],
          [-36, 24], [36, 24], [0, 34],
        ], g: [[0, -3, 16, '#ff5a1f']],
      },
      stoerer: {
        b: [46, 40], e: [[-12, 12, 13], [12, 12, 13]], f: '#e2b0ff',
        t: [
          ['M-30-8C-44-18-44 14-30 6-36 2-36-4-30-8zM30-8C44-18 44 14 30 6 36 2 36-4 30-8z', '#8f86a8'],
          ['M-31-3h62v5h-62z', '#5a5270'], ['M-18-6C-14-16 14-16 18-6L14 12h-28z', '#48405e'],
          ['M-18-2h36L14 12h-28z', '#1b1726'], ['M-14-11C-8-15 8-15 14-11L10-7h-20z', '#d9d0ee'],
          ['M-1.500-34h3v20h-3z', '#a89cc4'], ['M-8-28h16v2H-8zM-6-22H6v2H-6z', '#a89cc4'],
          ['M-7-4H7v7H-7z', '#d24dff'],
        ], l: 'M-12 5h24M-10-6-8 11M10-6 8 11', n: [[-24, 0], [24, 0], [-12, 1], [12, 1]],
        g: [[0, -34, 5, '#e06bff'], [0, 0, 8, '#d24dff'], [-38, -1, 3, '#e06bff'], [38, -1, 3, '#e06bff']],
      },
      koenigin: {
        b: [176, 92], e: [[-96, 34, 28], [96, 34, 28], [-46, 52, 24], [46, 52, 24]], f: '#ffb09c',
        t: [
          [
            'M-168 26C-160-14-112-48-52-52-34-76 34-76 52-52 112-48 160-14 168 26 146 10 128 14 116 30 100 22 84 28 72 46 52 42 34 52 22 66H-22C-34 52-52 42-72 46-84 28-100 22-116 30-128 14-146 10-168 26z',
            '#5c3a44',
          ],
          [
            'M-168 26C-160 0-120-10-60-8H60C120-10 160 0 168 26 146 10 128 14 116 30 100 22 84 28 72 46 52 42 34 52 22 66H-22C-34 52-52 42-72 46-84 28-100 22-116 30-128 14-146 10-168 26z',
            '#24141c',
          ],
          ['M-52-52C-34-76 34-76 52-52L42-46C28-62-28-62-42-46z', '#ecd3c8'],
          [
            'M-150 2C-130-26-96-42-60-46L-54-38C-90-32-118-18-136 6zM150 2C130-26 96-42 60-46L54-38C90-32 118-18 136 6z',
            '#8a5a62',
          ],
          [
            'M-120-20C-104-30-84-36-64-38L-60-33C-80-30-98-24-110-15zM120-20C104-30 84-36 64-38L60-33C80-30 98-24 110-15z',
            '#e8a08c',
          ], ['M-34-60C-20-66 20-66 34-60L26-52h-52z', '#ff6a5a'], ['M0-34a40 40 0 1 0 .01 0z', '#170b10'],
          ['M-158 20l-8 20 14-16zM158 20l8 20-14-16zM-116 28l-6 18 16-14zM116 28l6 18-16-14z', '#c9a08c'],
        ],
        l: 'M-140 8C-110-8-80-12-48-10M140 8C110-8 80-12 48-10M-104 20C-88 8-70 6-50 14M104 20C88 8 70 6 50 14M-70-46-48-12M70-46 48-12M-100-34-84-10M100-34 84-10M-126-16l12 10M126-16l-12 10',
        n: [
          [-132, 6], [132, 6], [-92, -18], [92, -18], [-66, -24], [66, -24], [-60, 24], [60, 24], [-88, 14], [88, 14],
        ],
        g: [
          [0, -58, 14, '#ff6a5a'], [-90, -26, 5, '#ff8a6a'], [90, -26, 5, '#ff8a6a'], [-134, -2, 4, '#ff8a6a'],
          [134, -2, 4, '#ff8a6a'],
        ],
      },
      festung: {
        b: [74, 74], e: [],
        t: [
          ['M0-72 18-52H-18zM0 72 18 52H-18zM-72 0-52-18V18zM72 0 52-18V18z', '#6d7f92'],
          ['M0-52a52 52 0 1 0 .01 0z', '#46566a'], ['M-52 0h104a52 52 0 0 1-104 0z', '#1b2532'],
          ['M-45-26A52 52 0 0 1 45-26C20-38-20-38-45-26z', '#dbe7f2'], ['M0-34a34 34 0 1 0 .01 0z', '#2c3948'],
          ['M0-28a28 28 0 1 0 .01 0z', '#0d141c'],
        ],
        l: 'M-52 0h18M34 0h18M0-52v18M0 34v18M-37-37l13 13M37-37 24-24M-37 37l13-13M37 37 24 24',
        n: [
          [-43, -12], [43, -12], [-43, 12], [43, 12], [-14, -43], [14, -43], [-14, 43], [14, 43], [-30, -31], [30, -31],
          [-30, 31], [30, 31],
        ], g: [[0, -64, 4, '#8ff0ea'], [-64, 0, 4, '#8ff0ea'], [64, 0, 4, '#8ff0ea'], [0, 64, 4, '#8ff0ea']],
      },
      platte: {
        b: [62, 24], e: [],
        t: [
          ['M-54 9C-38-2-20-8 0-8S38-2 54 9L46 24C32 12 16 8 0 8S-32 12-46 24z', '#5b6d82'],
          ['M-54 9C-38-2-20-8 0-8S38-2 54 9L51 14C36 3 18-2 0-2S-36 3-51 14z', '#cfdcea'],
          ['M-16-1C-6-3 6-3 16-1L14 4C6 2-6 2-14 4z', '#4fd8ff'],
        ], l: 'M-32 1-26 14M32 1 26 14M-12 0-10 8M12 0 10 8', n: [[-42, 11], [42, 11], [-22, 4], [22, 4]],
        g: [[0, 1, 8, '#4fd8ff']],
      },
      freund: {
        b: [66, 28], e: [],
        t: [
          ['M-14-18h18l6 7h-24zM-14 18h18l6-7h-24z', '#9fc4c8'], ['M-20-18h30v3h-30zM-20 15h30v3h-30z', '#d3e5e8'],
          ['M-46 0-20-11h36l30 9-30 9h-36z', '#d3e5e8'], ['M-46 0h92l-30 7h-36z', '#4b7f86'],
          ['M-8-7h16l5 4h-21z', '#22333a'], ['M-6-6h8l2 2h-11z', '#7fe0ea'], ['M-38-3h12v4h-12z', '#ff9a5c'],
          ['M-46-4h9v8h-9z', '#33505a'],
        ], l: 'M-24-9v14M20-9v14M-40-1h20M8 2h26', n: [[-16, -6], [14, -6], [28, -3], [-16, 4], [14, 4]],
        g: [[46, -2, 2.6, '#8ff0ea']],
      },
      wacht: {
        b: [30, 20], e: [[-12, 8, 11], [12, 8, 11]], f: '#8ff0ea',
        t: [
          ['M-26-4C-20-10-14-10-10-6L-10 6-22 6zM26-4C20-10 14-10 10-6L10 6 22 6z', '#4b7f86'],
          ['M0-14C8-14 13-7 13 0L8 9H-8L-13 0C-13-7-8-14 0-14z', '#7fa8ae'], ['M-13 0h26L8 9H-8z', '#274a52'],
          ['M-8-11C-4-14 4-14 8-11L6-8H-6z', '#eefcfc'], ['M-2-20h4v10h-4z', '#d3e5e8'], ['M-5-6H5v5H-5z', '#4fd8e8'],
        ], l: 'M-18-6v11M18-6v11', n: [[-9, 3], [9, 3]], g: [[0, -4, 6, '#4fd8e8']],
      },
    };
  /* Alle Teile eines Flugkörpers malen, mit Kanten, Fugen, Nieten und Fenstern */
  function teile(c, art) {
    const S = SHIP[art];
    c.lineJoin = 'round';
    for (const [p, f] of S.t) {
      const P = P2(p);
      c.fillStyle = f;
      c.fill(P);
      c.strokeStyle = '#05090c66';
      c.lineWidth = 0.9;
      c.stroke(P);
    }
    if (S.l) {
      const P = P2(S.l);
      c.save();
      c.translate(0.7, 0.7);
      c.strokeStyle = '#ffffff2e';
      c.lineWidth = 0.7;
      c.stroke(P);
      c.restore();
      c.strokeStyle = '#04080bA6';
      c.lineWidth = 0.8;
      c.stroke(P);
    }
    for (const [x, y, n] of S.fen || [])
      for (let i = 0; i < n; i++) {
        c.fillStyle = NT[(i * 31 + x + 400) | 0] > 0.3 ? '#ffe2a0' : '#2a3a42';
        c.fillRect(x + i * 8, y, 4.5, 2.6);
      }
    for (const [x, y] of S.n || []) {
      c.fillStyle = '#0009';
      c.beginPath();
      c.arc(x, y, 1.1, 0, TAU);
      c.fill();
      c.fillStyle = '#ffffff80';
      c.beginPath();
      c.arc(x - 0.35, y - 0.4, 0.55, 0, TAU);
      c.fill();
    }
  }
  /* Fertiges Bild eines Flugkörpers, einmal je Größe gemalt. w: ganz weiß, für den Moment eines Treffers */
  let spr = new Map(),
    sprS = 0;
  function sprite(art, sc) {
    if (sprS !== sc) {
      spr = new Map();
      sprS = sc;
    }
    let s = spr.get(art);
    if (s) return s;
    const S = SHIP[art], [b, h] = S.b, z = Math.min(3, sc), c = neu(2 * b * z, 2 * h * z), x = c.getContext('2d');
    x.scale(z, z);
    x.translate(b, h);
    teile(x, art);
    x.setTransform(1, 0, 0, 1, 0, 0);
    patina(x, 0, 0, c.width, c.height, 0.42);
    x.setTransform(z, 0, 0, z, b * z, h * z);
    x.globalCompositeOperation = 'lighter';
    for (const [a, d, r, f] of S.g || []) {
      const g = x.createRadialGradient(a, d, 0, a, d, r * 2);
      g.addColorStop(0, f);
      g.addColorStop(0.3, f + '99');
      g.addColorStop(1, f + '00');
      x.fillStyle = g;
      x.fillRect(a - r * 2, d - r * 2, r * 4, r * 4);
    }
    const w = neu(c.width, c.height), y = w.getContext('2d');
    y.drawImage(c, 0, 0);
    y.globalCompositeOperation = 'source-in';
    y.fillStyle = '#fff';
    y.fillRect(0, 0, w.width, w.height);
    s = { c, w, b, h };
    spr.set(art, s);
    return s;
  }
  /* Weicher Lichtfleck in einer Farbe, für Triebwerke, Feuer und Leuchten */
  const lf = new Map();
  function licht(f) {
    let c = lf.get(f);
    if (!c) {
      c = neu(64, 64);
      const x = c.getContext('2d'), s = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      s.addColorStop(0, '#fff');
      s.addColorStop(0.22, f);
      s.addColorStop(0.55, f + '55');
      s.addColorStop(1, f + '00');
      x.fillStyle = s;
      x.fillRect(0, 0, 64, 64);
      lf.set(f, c);
    }
    return c;
  }
  const leucht = (c, f, x, y, r, r2 = r) => c.drawImage(licht(f), x - r, y - r2, 2 * r, 2 * r2);
  /* Ein Flugkörper an der Stelle 0,0. an: Deckkraft */
  function flieger(c, art, sc, t, o) {
    const S = SHIP[art], s = sprite(art, sc), f = S.f || FL, a = c.globalAlpha;
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = a * ((o && o.matt) || 1);
    for (const [x, y, l] of S.e) {
      const z = l * (calm ? 0.95 : 0.85 + 0.35 * Math.sin(t * 38 + x) + 0.15 * Math.sin(t * 61));
      leucht(c, f, x, y + z * 0.45, Math.abs(l) * 0.42 + 2, Math.abs(z) * 0.95 + 3);
    }
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = a;
    c.drawImage(s.c, -s.b, -s.h, 2 * s.b, 2 * s.h);
    if (o && o.weiss) {
      c.globalAlpha = a * 0.5;
      c.drawImage(s.w, -s.b, -s.h, 2 * s.b, 2 * s.h);
      c.globalAlpha = a;
    }
  }

  /* ---------- Brocken vom Himmel: 0 Asteroid, 1 Kugelblitz, 2 Lavabombe, 3 Eis, 4 kleine Lavabombe, 5 Trümmer
     ---------- */
  const st = new Map();
  function brockenBild(a, f) {
    const key = a + '-' + (f & 3);
    let c = st.get(key);
    if (c) return c;
    const R = zuf(a * 97 + (f & 3) * 13 + 5),
      N = 11,
      form = Array.from({ length: N }, () => 0.74 + R() * 0.26),
      A = [
        ['#a08a78', '#3a2e2a'], 0, ['#4a3630', '#130c0c'], ['#f0fbff', '#5f9fc4'], ['#4a3630', '#130c0c'],
        ['#8b98a6', '#232c36'],
      ][a].map(hx),
      s = (f & 3) * 40 + a * 9;
    c = pixel(96, 96, 1, (x, y, p) => {
      const X = (x - 48) / 46,
        Y = (y - 48) / 46,
        e = Math.hypot(X, Y),
        w = (Math.atan2(Y, X) / TAU + 1) * N,
        i = Math.floor(w),
        k = w - i,
        r = lerp(form[i % N], form[(i + 1) % N], a === 5 ? k : sm(0, 1, k));
      if (e > r) {
        p[3] = 0;
        return;
      }
      const n = grat(X * 1.7 + s, Y * 1.7 + s, 4), n2 = grat(X * 1.7 + s + 0.12, Y * 1.7 + s + 0.1, 4);
      let l = 0.5 - (X + Y) * 0.3 + (n - n2) * 2 + (rn(x * 0.8, y * 0.8) - 0.5) * 0.16;
      if (a === 5) l += Math.floor((x + y * 0.3) / 14) % 2 ? 0.1 : -0.08;
      mix(p, A[1], A[0], clamp(l, 0, 1));
      if (a === 2 || a === 4) {
        const g = Math.abs(fbm(X * 2.2 + s, Y * 2.2, 4) - 0.5);
        if (g < 0.05) {
          zieh(p, [255, 110, 20], 1 - (g / 0.05) * 0.5);
          if (g < 0.02) zieh(p, [255, 236, 150], 0.9);
        }
      }
      if (a === 3 && n > 0.62) zieh(p, [255, 255, 255], 0.6);
      p[3] = 255 * clamp((r - e) * 46, 0, 1);
    });
    st.set(key, c);
    return c;
  }
  function brocken(c, o, t) {
    c.save();
    c.translate(o.x, o.y);
    const a = o.a || 0, r = o.r;
    if (a === 1) {
      c.globalCompositeOperation = 'lighter';
      leucht(c, '#6fb8ff', 0, 0, r * 2.6);
      leucht(c, '#c7f3ff', 0, 0, r * (1.25 + (calm ? 0 : 0.12 * Math.sin(t * 17))));
      c.strokeStyle = '#e6fbff';
      c.lineWidth = 1.6;
      for (let i = 0; i < 5; i++) {
        let w = i * 1.257 + (calm ? 0 : Math.floor(t * 14) * 1.7), x = Math.cos(w) * r * 0.5, y = Math.sin(w) * r * 0.5;
        c.beginPath();
        c.moveTo(x, y);
        for (let j = 1; j < 4; j++) {
          w += (NT[(Math.floor(t * 14) * 37 + i * 11 + j) & 65535] - 0.5) * 1.1;
          c.lineTo(Math.cos(w) * r * (0.5 + j * 0.32), Math.sin(w) * r * (0.5 + j * 0.32));
        }
        c.stroke();
      }
      c.restore();
      return;
    }
    const v = o.vy + (o.gr || 0) * 0.8, w = Math.atan2(v, o.vx || 0);
    c.globalCompositeOperation = 'lighter';
    if (a === 0 || a === 2 || a === 4) {
      c.save();
      c.rotate(w);
      const L = r * (a ? 3.4 : 2.6);
      for (let i = 0; i < 4; i++)
        leucht(
          c,
          a ? '#ff6a1f' : '#ff9a5c',
          -L * 0.28 * i,
          Math.sin(t * 21 + i) * r * 0.12,
          r * (1.25 - i * 0.22),
          r * (1.1 - i * 0.2)
        );
      c.restore();
    } else if (a === 3) leucht(c, '#8fd6ff', 0, 0, r * 1.6);
    c.globalCompositeOperation = 'source-over';
    c.rotate((o.f % 7) + t * (a === 5 ? 0.35 : 0.9) * (o.f & 1 ? 1 : -1));
    c.drawImage(brockenBild(a, o.f || 0), -r * 1.08, -r * 1.08, r * 2.16, r * 2.16);
    c.restore();
  }

  /* ---------- Bunker und Geschütz ---------- */
  const BAU = {
    bunker: {
      b: [72, 46],
      t: [
        ['M-64 34-50 0H42L60 34z', '#4b626a'], ['M-64 34-58 20H53L60 34z', '#22333a'], ['M-34 8H30v13h-64z', '#1a282e'],
        ['M-30 12H26v6h-56z', '#ff9a5c'], ['M-30 12H10v2h-40z', '#ffe3c8'],
        ['M-54 24h18v7h-18zM34 24h18v7H34z', '#33474f'], ['M-44-8h12v9h-12zM24-6h8v7h-8z', '#5f7780'],
      ], l: 'M-40 1-47 20M40 1 48 20M-8 21v13M-24 21v13M10 21v13M26 21v13',
      n: [[-44, 14], [42, 14], [-36, 28], [-14, 28], [4, 28], [20, 28], [44, 28]],
      g: [[-38, -8, 3, '#ff6a2d'], [-4, 15, 16, '#ff9a5c']],
    },
    mast: {
      b: [26, 60],
      t: [
        ['M-3-54h6V54h-6z', '#22333a'], ['M-3-54h2V54h-2z', '#6d8a93'],
        ['M-16-34h32v4h-32zM-11-18h22v4h-22z', '#33474f'], ['M-18-40h7v7h-7zM11-40h7v7h-7z', '#5a727a'],
        ['M-9 40H9l4 14h-26z', '#33474f'],
      ], l: 'M-3-10h6M-3 6h6M-3 22h6M-14-32-3-16M14-32 3-16', n: [[-14, -32], [14, -32]],
      g: [[0, -54, 5, '#ff5a3d'], [-14, -36, 3, '#8ff0ea'], [14, -36, 3, '#8ff0ea']],
    },
    kuppel: {
      b: [44, 46],
      t: [
        ['M-22 4a22 22 0 0 1 44 0z', '#5fd0cc'], ['M-18 0C-16-12-8-18 0-18-8-12-10-6-11 2z', '#e9fffd'],
        ['M-22 4C-20-8-10-18 0-18S20-8 22 4M0-18V4M-22-4', '#ffffff00'], ['M-34 36l8-34h52l8 34z', '#4b626a'],
        ['M-34 36l4-14h60l4 14z', '#22333a'], ['M-26 2h52l1 4h-54z', '#d5e6e8'], ['M-8 14H8v22H-8z', '#16232a'],
        ['M-22 12h8v6h-8zM14 12h8v6h-8z', '#ffd9a0'],
      ], l: 'M-12 6-15 36M12 6 15 36M-28 24h56M0 14v22M-13-12-7 2M13-12 7 2M0-18V2',
      n: [[-24, 30], [24, 30], [-24, 9], [24, 9]], g: [[0, -6, 18, '#8ff0ea']],
    },
    fuss: {
      b: [64, 42],
      t: [
        ['M-58 40l8-40 22-26h56l22 26 8 40z', '#5a727a'], ['M58 40 50 0 28-26H6l10 66z', '#26383f'],
        ['M-28-26h56l4 5h-64z', '#d5e6e8'], ['M-44 6h30l-4 28h-32z', '#48606a'], ['M-20 2H8v16h-28z', '#16232a'],
        ['M-16 6H4v7h-20z', '#ff6a2d'], ['M-16 6h12v2h-12z', '#ffe6d6'],
        ['M20 4h22v5H21zM21 13h23v5H22zM22 22h24v5H23z', '#141f25'], ['M-10-34h20l6 9h-32z', '#7f969e'],
      ], l: 'M-50 1h36M-36-14l-8 20M14-20l4 58M-46 20h28M-14 20h28M-14 30h28M34-18l8 18',
      n: [[-46, 10], [-20, 10], [-48, 30], [-22, 30], [10, 24], [10, 34], [46, 34], [-24, -16], [24, -16]],
      g: [[-6, 10, 14, '#ff6a2d']],
    },
    rohr: {
      b: [24, 50],
      t: [
        ['M-17-34h15V46h-15zM2-34h15V46H2z', '#5a727a'], ['M-17-34h4V46h-4zM2-34h4V46H2z', '#b7cad0'],
        ['M-6-34h4V46h-4zM13-34h4V46h-4z', '#22333a'], ['M-20-8h40v10h-40z', '#93aab0'],
        ['M-20-1h40v3h-40z', '#3b5058'], ['M-20 22h40v8h-40z', '#6d858d'],
        ['M-18-44h17v12h-17zM1-44h17v12H1z', '#3b5058'], ['M-18-44h17v3h-17zM1-44h17v3H1z', '#d5e6e8'],
      ], l: 'M-17-22h15M2-22h15M-17-16h15M2-16h15M-17 10h15M2 10h15M-17 16h15M2 16h15',
      n: [[-16, -3], [0, -3], [16, -3], [-16, 26], [16, 26]],
    },
    rohr2: {
      b: [14, 40],
      t: [
        ['M-7-24H7V36H-7z', '#5a727a'], ['M-7-24h3V36h-3z', '#b7cad0'], ['M3-24h4V36H3z', '#22333a'],
        ['M-9-2H9v7H-9z', '#93aab0'], ['M-9-34H9v11H-9z', '#3b5058'], ['M-9-34H9v3H-9z', '#d5e6e8'],
      ], l: 'M-7-14H7M-7-8H7M-7 12H7M-7 18H7', n: [[-6, 1], [6, 1]],
    },
  };
  for (const k in BAU) SHIP[k] = { e: [], ...BAU[k] };
  /* Was auf Bunkern und Masten liegt: Schnee, Sand, Asche, Moos, nichts */
  const BELAG = [
    ['#f4fbf8', '#dceaff', '#fff1ea'], ['#f0c67e', '#d8895a', '#8f99b4'], ['#6a5a58', '#6a4a42', '#4a3432'],
    ['#7fae5a', '#2c7a6a', '#4a2a1c'], null, null,
  ];

  /* ---------- Leben in der Landschaft: wird jedes Bild neu gemalt, darum sparsam ---------- */
  const kr = i => NT[(i * 389) & 65535]; // feste Zufallszahl zu Nummer i
  function hinten(c, ka, ak, t, w, h, kra) {
    // hinter den Bergen
    if (ka === 0 && ak === 1) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 26; i++) {
          const u = i / 25,
            x = u * w,
            T = calm ? 0 : t * 0.22,
            y = h * (0.13 + j * 0.07) + Math.sin(u * 6 + T + j * 2) * h * 0.045 + Math.sin(u * 13 - T * 1.7) * h * 0.02,
            l = h * (0.17 + 0.07 * Math.sin(u * 9 + T * 2 + j));
          c.globalAlpha = (0.11 + 0.08 * Math.sin(u * 17 + T * 3 + j * 1.3)) * (1 - j * 0.18);
          leucht(c, ['#3dffb0', '#4fd8ff', '#a86bff'][j], x, y + l * 0.4, w * 0.05, l);
        }
      c.restore();
    }
    if (ka === 2 && ak) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = 0.5 + (calm ? 0 : 0.2 * Math.sin(t * 2.1) + 0.1 * Math.sin(t * 5.3));
      leucht(c, '#ff6a1f', w / 2, kra - 10, 150, 110);
      c.restore();
    }
    if (ka === 4 && !calm) {
      const z = Math.sin(t * 1.3) + Math.sin(t * 3.7) + Math.sin(t * 0.61);
      if (z > (ak ? 1.75 : 2.3)) {
        c.fillStyle = '#dcecff';
        c.globalAlpha = 0.22;
        c.fillRect(0, 0, w, h);
        c.globalAlpha = 1;
      }
    }
  }
  function vorn(c, ka, ak, t, w, h, stark) {
    // vor den Bergen, hinter den Gegnern. stark: 1 normal, mehr bei Katastrophen
    if (calm && stark < 2) stark *= 0.5;
    const n = v => Math.round(((v * w) / 800) * stark),
      T = calm ? t * 0.3 : t;
    c.save();
    if (ka === 0 || (ka === 2 && ak < 2)) {
      c.fillStyle = ka ? '#b9a9a4' : '#ffffff';
      for (let i = 0; i < n(ka ? 46 : 70); i++) {
        const z = 0.4 + kr(i),
          x = (((kr(i + 500) * w + T * (ka ? 9 : 22) * z + Math.sin(T * 0.8 + i) * 12) % w) + w) % w,
          y = (kr(i + 900) * h + T * (ka ? 20 : 34) * z) % h;
        c.globalAlpha = (0.25 + 0.45 * kr(i + 77)) * (ka ? 0.55 : 1);
        c.beginPath();
        c.arc(x, y, 0.7 + z * 1.1, 0, TAU);
        c.fill();
      }
    }
    if (ka === 2 || (ka === 3 && ak === 2)) {
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < n(ak === 2 ? 60 : ak ? 34 : 14); i++) {
        const u = (kr(i) + T * (0.05 + 0.06 * kr(i + 3))) % 1,
          x = (kr(i + 500) * w + Math.sin(T * 1.4 + i) * 26 * u + T * 7) % w;
        c.globalAlpha = (1 - u) * (0.6 + 0.4 * Math.sin(T * 9 + i));
        leucht(c, '#ff8a2f', x, h * (1 - u * 0.85) - 30, 2.2 + 3 * kr(i + 9));
      }
    }
    if (ka === 1) {
      c.fillStyle = '#ffe9bd';
      for (let i = 0; i < n(34); i++) {
        const x = ((kr(i) * w + T * (40 + 60 * kr(i + 7))) % (w + 60)) - 30;
        c.globalAlpha = 0.1 + 0.18 * kr(i + 5);
        c.fillRect(x, h * (0.55 + 0.42 * kr(i + 300)), 10 + 22 * kr(i + 2), 1.2);
      }
    }
    if (ka === 3 && ak < 2) {
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < n(ak ? 46 : 18); i++) {
        const x = (kr(i) * w + Math.sin(T * 0.5 + i * 3) * 40 + w) % w,
          y = h * (0.45 + 0.48 * kr(i + 300)) + Math.cos(T * 0.7 + i) * 20;
        c.globalAlpha = Math.max(0, Math.sin(T * (1 + kr(i + 4)) + i * 2)) * (ak ? 0.9 : 0.45);
        leucht(c, ak ? '#6ffff0' : '#fff3b0', x, y, ak ? 5 : 3.4);
      }
    }
    if (ka === 4) {
      c.strokeStyle = '#cfe4ee';
      c.lineWidth = 1;
      c.globalAlpha = ak ? 0.34 : 0.16;
      c.beginPath();
      for (let i = 0; i < n(ak ? 110 : 46); i++) {
        const v = 520 + 260 * kr(i),
          x = ((((kr(i + 500) * (w + 200) - T * v * 0.28) % (w + 200)) + w + 200) % (w + 200)) - 100,
          y = (kr(i + 900) * h + T * v) % h,
          l = 10 + 14 * kr(i + 8);
        c.moveTo(x, y);
        c.lineTo(x - l * 0.28, y + l);
      }
      c.stroke();
    }
    if (ka === 5) {
      for (let i = 0; i < n(ak ? 22 : 9); i++) {
        const z = 0.4 + kr(i),
          x = (((kr(i + 500) * w + T * 7 * z) % w) + w) % w,
          y = h * (0.1 + 0.7 * kr(i + 300)) + Math.sin(T * 0.3 + i) * 8;
        c.save();
        c.translate(x, y);
        c.rotate(T * 0.4 * z + i);
        c.globalAlpha = 0.6;
        c.fillStyle = i % 3 ? '#7f8ea4' : '#4a566a';
        c.fillRect(-2.4 * z, -1 * z, 4.8 * z, 2 * z);
        c.restore();
      }
      if (ak === 2) {
        c.globalCompositeOperation = 'lighter';
        c.globalAlpha = 0.6 + 0.3 * Math.sin(T * 6) + 0.1 * Math.sin(T * 17);
        leucht(c, '#ff7a2f', w * 0.77, h - 118, 70, 60);
      }
    }
    if (ka === 4 && ak === 2) {
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 9; i++) {
        const u = (T * 0.6 + kr(i)) % 1;
        c.globalAlpha = (1 - u) * 0.7;
        leucht(c, '#ff7a2f', w * 0.86 + (kr(i + 4) - 0.5) * 50 + u * 26, h - 170 - u * 90, 16 * (1 - u * 0.4) + 6);
      }
    }
    c.restore();
  }
  return { IDS, SHIP, BELAG, szene, vorschau, flieger, sprite, brocken, leucht, hinten, vorn, kr, fbm };
})();
