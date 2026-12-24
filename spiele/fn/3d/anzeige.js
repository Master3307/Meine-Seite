'use strict';
/* „Letzte Insel“ in 3D: Namen, Schadenszahlen, Fadenkreuz und Daumen über dem Bild. */
FN.anzeige3 = (() => {
  const { STUFE, F, WP } = FN.werte;
  const { H } = FN.gelaende;
  const { freund } = FN.leute;
  const { schrift, karte } = FN.karte;
  const { K } = FN.kamera;
  const { FP, fpsBox } = FN.tempo;
  const { EIN } = FN.eingabe;
  const R = FN.hoehe;

  function proj(x, y, z) {
    const m = K.vp;
    if (!m) return null;
    const cx = m[0] * x + m[4] * y + m[8] * z + m[12],
      cy = m[1] * x + m[5] * y + m[9] * z + m[13],
      cw = m[3] * x + m[7] * y + m[11] * z + m[15];
    if (cw <= 1) return null;
    return [((cx / cw) * 0.5 + 0.5) * ST.w, (0.5 - (cy / cw) * 0.5) * ST.h, cw];
  }
  function overlay(c) {
    const g = FN.g, w = ST.w, h = ST.h;
    c.clearRect(0, 0, w, h);
    if (!g) return;
    if (g.mode === 'fly' || g.mode === 'fall') orte(c);
    namen3(c);
    zahlen(c);
    if ((g.mode === 'run' || g.mode === 'fall') && !g.big && !g.p.down) fadenkreuz(c, g);
    if (EIN.stick) {
      c.globalAlpha = 0.5;
      c.lineWidth = 3;
      c.strokeStyle = '#fff';
      c.beginPath();
      c.arc(EIN.stick.ox, EIN.stick.oy, 46, 0, TAU);
      c.stroke();
      const x = EIN.stick.x - EIN.stick.ox, y = EIN.stick.y - EIN.stick.oy, q = Math.hypot(x, y), k = q > 46 ? 46 / q : 1;
      c.fillStyle = '#fff';
      c.beginPath();
      c.arc(EIN.stick.ox + x * k, EIN.stick.oy + y * k, 20, 0, TAU);
      c.fill();
      c.globalAlpha = 1;
    }
    if (g.red > 0) {
      c.strokeStyle = `rgba(255,45,70,${clamp(g.red * 2, 0, 0.7)})`;
      c.lineWidth = 18;
      c.strokeRect(0, 0, w, h);
    }
    if (!ST.touch && !K.lock && !K.frei && ST.mode === 'play' && !g.big && (g.mode === 'run' || g.mode === 'fall')) {
      c.textAlign = 'center';
      schrift(c, 'Klick ins Bild, um zu zielen', w / 2, h * 0.66, w < 620 ? 17 : 22);
    }
    if (FP.an) fpsBox(c);
    if (g.big) karte(c);
  }
  /* Ortsnamen über der Insel, solange man fliegt */
  function orte(c) {
    const g = FN.g, k = ST.w < 620 ? 13 : 17;
    c.textAlign = 'center';
    for (const q of g.I.poi) {
      const P = proj(q.x, H(q.x, q.y) * STUFE + 150, q.y);
      if (!P || P[2] > 9000) continue;
      c.globalAlpha = clamp((9000 - P[2]) / 2500, 0, 1);
      schrift(c, q.n, P[0], P[1], k, q.n === 'Königsburg' ? '#ffd21f' : '#fff', k * 0.3);
    }
    c.globalAlpha = 1;
  }
  /* Namen über Mitspielern und dem König, Markierung für Mitspieler am Boden */
  function namen3(c) {
    const g = FN.g, k = ST.w < 620 ? 13 : 15;
    c.textAlign = 'center';
    for (const e of g.men) {
      if (e === g.p || e.dead || e.wait) continue;
      const fr = g.tg > 1 && freund(e, g.p);
      if (!fr && !e.boss) continue;
      const z = (e.zv ?? e.z ?? 0) + R.hoehe(e) + 0.38, P = proj(e.x, z * STUFE, e.y);
      if (!P) continue;
      if (e.boss && P[2] > 1500) continue;
      const a = clamp(1.4 - P[2] / 2400, 0.45, 1);
      c.globalAlpha = a;
      schrift(
        c,
        e.boss ? 'RxttenKoenig' : e.n,
        P[0],
        P[1],
        e.boss ? k + 3 : k,
        e.boss ? '#ffd21f' : e.down ? '#ff7aa6' : '#7dffc0',
        4
      );
      if (fr && e.down) {
        schrift(c, 'am Boden', P[0], P[1] + k + 2, k - 2, '#ff7aa6', 3);
        if (e.hilfe > 0) {
          c.fillStyle = '#0b1636';
          c.fillRect(P[0] - 24, P[1] + k + 8, 48, 6);
          c.fillStyle = '#7dffc0';
          c.fillRect(P[0] - 23, P[1] + k + 9, 46 * e.hilfe, 4);
        }
      }
    }
    c.globalAlpha = 1;
  }
  /* In 3D steigen die Zahlen nach oben statt über die Karte. Eine neue sucht sich zuerst die Figur, zu der sie gehört */
  R.raum.zahl = (t, dt) => {
    if (t.z == null) {
      t.y += 22;
      let b = null, d = 70;
      for (const e of FN.g.men) {
        const q = Math.hypot(e.x - t.x, e.y - t.y);
        if (q < d && !e.dead) {
          d = q;
          b = e;
        }
      }
      t.z = b ? (b.zv ?? b.z ?? 0) + R.hoehe(b) + 0.2 : R.grund(t.x, t.y) + 1.25;
    }
    t.z += dt * 0.7;
  };
  /* Schadenszahlen steigen auf, Kopftreffer mit Pfeil wie in 2D */
  function zahlen(c) {
    const g = FN.g;
    c.textAlign = 'center';
    for (const t of g.txt) {
      const P = proj(t.x, (t.z ?? 1) * STUFE, t.y);
      if (!P) continue;
      const n = typeof t.s === 'number', z = (n ? (t.up ? 30 : 26) : 18) * clamp(520 / P[2], 0.62, 1.25);
      c.globalAlpha = clamp(t.l * 2, 0, 1);
      schrift(c, t.s, P[0], P[1], z, t.c);
      if (t.up) {
        c.font = `700 ${z}px ${F}`;
        const a = P[0] + c.measureText(t.s).width / 2 + z * 0.4, y = P[1] - z * 0.3, k = z / 30;
        c.fillStyle = '#0b1636';
        c.beginPath();
        c.moveTo(a - 11 * k, y + 8 * k);
        c.lineTo(a, y - 12 * k);
        c.lineTo(a + 11 * k, y + 8 * k);
        c.fill();
        c.fillStyle = '#ffe500';
        c.beginPath();
        c.moveTo(a - 7 * k, y + 5 * k);
        c.lineTo(a, y - 7 * k);
        c.lineTo(a + 7 * k, y + 5 * k);
        c.fill();
      }
    }
    c.globalAlpha = 1;
  }
  /* Fadenkreuz: öffnet sich mit der Streuung der Waffe und beim Laufen, Treffer zeigt ein X */
  function fadenkreuz(c, g) {
    const p = g.p,
      W = p.w[p.i],
      x = ST.w / 2,
      y = ST.h / 2,
      f = ST.h / 2 / Math.tan((K.fov * Math.PI) / 360),
      sp = W ? WP[W.k].spr * (p.mv && p.gr ? 1 : 0.6) : 0,
      o = g.mode === 'fall' ? 0 : Math.max(5, Math.tan(sp) * f);
    const L = (a, b, e, h, col, wd) => {
      c.strokeStyle = col;
      c.lineWidth = wd;
      c.beginPath();
      c.moveTo(a, b);
      c.lineTo(e, h);
      c.stroke();
    };
    c.lineCap = 'round';
    for (const [col, wd] of [['#0b1636cc', 4.5], ['#ffffff', 2]]) {
      if (W || g.mode === 'fall') {
        L(x - o - 9, y, x - o, y, col, wd);
        L(x + o, y, x + o + 9, y, col, wd);
        L(x, y - o - 9, x, y - o, col, wd);
        L(x, y + o, x, y + o + 9, col, wd);
      }
      c.fillStyle = col;
      c.beginPath();
      c.arc(x, y, wd * 0.8, 0, TAU);
      c.fill();
    }
    if (K.hit > 0) {
      const k = 7 + K.hit * 20;
      for (const [col, wd] of [['#0b1636', 5], ['#ff4d6d', 2.6]]) {
        L(x - k, y - k, x - k * 0.45, y - k * 0.45, col, wd);
        L(x + k, y - k, x + k * 0.45, y - k * 0.45, col, wd);
        L(x - k, y + k, x - k * 0.45, y + k * 0.45, col, wd);
        L(x + k, y + k, x + k * 0.45, y + k * 0.45, col, wd);
      }
    }
    if (p.rel > 0) {
      c.strokeStyle = '#ffffffcc';
      c.lineWidth = 3;
      c.beginPath();
      c.arc(x, y, 20, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - p.rel / WP[W ? W.k : 'pistole'].rel));
      c.stroke();
    }
    c.lineCap = 'butt';
  }
  return { overlay };
})();
