'use strict';
/* „Letzte Insel“: die Klänge, mit Richtung und Entfernung, und das Geräusch der Umgebung. Nur im Browser. */
FN.klang = (() => {
  const { auge } = FN.leute;

  const A = { t: 0, b: 2, hum: 0, beat: 0, i: 0, puls: 0 };
  /* o.at: Quelle auf der Karte, o.r: Hörweite */
  // g.ohr nur in 3D: links/rechts aus Sicht der Kamera
  const ear = o => {
    const { g } = FN;
    const p = g && auge(), s = o.at;
    if (!s || !p || s === p) return [1, 0];
    const x = s.x - p.x, v = Snd.ferne(Math.hypot(x, s.y - p.y), o.r || 900);
    return v === null ? null : [v, clamp((g.ohr ? x * g.ohr[0] + (s.y - p.y) * g.ohr[1] : x) / 420, -1, 1) * 0.75];
  };
  // tn: Ton, ns: Rauschen, air: Dauergeräusch, hush: Dauergeräusch aus, leer: neue Runde
  const { tn, ns, air, hush, leer } = Snd.sofort(ear);
  const sfx = {
    shot(e, k) {
      const m = e === FN.g.p ? 1 : 0.6, o = { at: e, r: k === 'fern' ? 1500 : 1050 };
      if (k === 'pistole') {
        tn(560, 150, 0.08, 'square', 0.04 * m, o);
        ns(0.06, 0.06 * m, 2800, o);
      } else if (k === 'sturm') {
        tn(400, 110, 0.07, 'square', 0.034 * m, o);
        ns(0.07, 0.07 * m, 2000, o);
      } else if (k === 'schrot') {
        ns(0.26, 0.18 * m, 1800, { ...o, to: 260 });
        tn(150, 48, 0.18, 'triangle', 0.11 * m, o);
      } else if (k === 'fern') {
        tn(820, 80, 0.26, 'sawtooth', 0.045 * m, o);
        ns(0.28, 0.14 * m, 3600, { ...o, to: 320 });
        ns(0.5, 0.04 * m, 900, { ...o, wait: 0.18, to: 200 });
      } else {
        tn(1250, 260, 0.1, 'sawtooth', 0.026 * m, o);
        tn(620, 180, 0.08, 'square', 0.022 * m, o);
        ns(0.06, 0.04 * m, 5000, { ...o, ft: 'highpass' });
      }
    },
    step(e) {
      const { g } = FN;
      const h = e.hal,
        m = (e === g.p ? 1 : 0.9) * (e.boss ? 2.4 : h === 2 ? 0.3 : h === 1 ? 1.25 : 1),
        o = { at: e, r: e.boss ? 700 : h === 2 ? 140 : h === 1 ? 470 : 380 },
        b = e.wet ? 5 : g.I.bio(e.x, e.y);
      if (b === 5) ns(0.16, 0.09 * m, 900, { ...o, ft: 'bandpass', to: 420 });
      else if (b === 1) ns(0.08, 0.07 * m, 2700, { ...o, ft: 'bandpass', q: 1.4, to: 1700 });
      else if (b === 2) ns(0.07, 0.035 * m, 1500, o);
      else if (b === 3) {
        ns(0.06, 0.022 * m, 3800, { ...o, ft: 'highpass' });
        ns(0.05, 0.02 * m, 3000, { ...o, ft: 'highpass', wait: 0.05 });
      } else if (b === 4) {
        tn(170, 90, 0.05, 'triangle', 0.04 * m, o);
        ns(0.04, 0.04 * m, 1300, o);
      } else ns(0.06, 0.045 * m, 1000, o);
      if (e.boss) tn(70, 38, 0.16, 'sine', 0.14, o);
    },
    climb(e) {
      const o = { at: e, r: 340 };
      ns(0.14, 0.08, 700, { ...o, ft: 'bandpass', to: 1300 });
      tn(170, 290, 0.12, 'triangle', 0.035, o);
    },
    rutsch(e) {
      ns(0.6, 0.1, 1500, { at: e, r: 430, ft: 'bandpass', to: 380 });
    },
    land(e) {
      const o = { at: e, r: 420 };
      tn(130, 52, 0.12, 'sine', 0.08, o);
      ns(0.1, 0.05, 900, { ...o, to: 300 });
    },
    splash(e) {
      ns(0.4, 0.14, 1700, { at: e, r: 480, ft: 'bandpass', to: 300 });
    },
    wall(e) {
      const o = { at: e, r: 700 };
      for (const i of [0, 0.07, 0.14]) {
        tn(210 + i * 700, 140, 0.05, 'square', 0.035, { ...o, wait: i });
        ns(0.04, 0.06, 1600, { ...o, wait: i });
      }
    },
    chip(o) {
      ns(0.05, 0.05, 1400, { at: o, r: 600 });
      tn(240, 140, 0.05, 'square', 0.018, { at: o, r: 600 });
    },
    crash(o) {
      ns(0.35, 0.13, 2400, { at: o, r: 800, to: 260 });
      tn(180, 55, 0.22, 'square', 0.045, { at: o, r: 800 });
    },
    chop(o) {
      tn(190, 90, 0.07, 'square', 0.05, { at: o });
      ns(0.05, 0.06, 1500, { at: o });
    },
    mark(s) {
      s ? tn(950, 1500, 0.05, 'triangle', 0.05) : tn(1500, 1250, 0.035, 'square', 0.022);
    },
    glass(o) {
      ns(0.28, 0.07, 5200, { at: o, r: 900, ft: 'highpass' });
      tn(1900, 480, 0.26, 'triangle', 0.06, { at: o, r: 900 });
      tn(2600, 900, 0.18, 'triangle', 0.03, { at: o, r: 900, wait: 0.05 });
    },
    hurt() {
      tn(150, 60, 0.18, 'square', 0.06);
      ns(0.09, 0.07, 700);
    },
    frag() {
      [660, 880, 1320].forEach((f, i) => tn(f, f * 1.02, 0.12, 'square', 0.04, { wait: i * 0.06 }));
      tn(90, 40, 0.25, 'sine', 0.12);
    },
    gone(e) {
      ns(0.3, 0.09, 1800, { at: e, r: 900, to: 200 });
      tn(500, 120, 0.25, 'triangle', 0.04, { at: e, r: 900 });
    },
    hum(c, v) {
      tn(1568, 1580, 0.5, 'sine', 0.02 * v, { at: c, r: 330 });
      tn(2093, 2110, 0.45, 'sine', 0.012 * v, { at: c, r: 330, wait: 0.12 });
    },
    chest(r) {
      [523, 659, 784, 1047].forEach((f, i) => tn(f, f * 1.5, 0.2, 'triangle', 0.06, { wait: i * 0.06 }));
      ns(0.2, 0.05, 3200, { ft: 'highpass' });
      if (r) [1319, 1568, 2093].forEach((f, i) => tn(f, f, 0.35, 'triangle', 0.05, { wait: 0.28 + i * 0.1 }));
    },
    take(r) {
      const f = 440 * 1.14 ** r;
      tn(f, f * 2, 0.1, 'square', 0.045);
      if (r > 3) [1.5, 2, 3].forEach((k, i) => tn(f * k, f * k, 0.22, 'triangle', 0.05, { wait: 0.08 + i * 0.08 }));
    },
    drink() {
      [420, 520, 640, 800].forEach((f, i) => tn(f, f * 1.35, 0.09, 'sine', 0.07, { wait: i * 0.07 }));
      tn(1600, 2400, 0.2, 'sine', 0.025, { wait: 0.3 });
    },
    heal() {
      [392, 494, 587].forEach((f, i) => tn(f, f, 0.16, 'triangle', 0.06, { wait: i * 0.09 }));
    },
    wood() {
      tn(220, 330, 0.08, 'square', 0.045);
      tn(260, 390, 0.08, 'square', 0.03, { wait: 0.07 });
    },
    click(a = 1) {
      ns(0.03, 0.09 * a, 2600, { ft: 'bandpass', q: 2 });
      tn(900, 500, 0.03, 'square', 0.012 * a);
    },
    load(d) {
      sfx.click();
      ns(0.04, 0.07, 1500, { ft: 'bandpass', q: 2, wait: d * 0.5 });
      ns(0.03, 0.1, 3000, { ft: 'bandpass', q: 2, wait: d - 0.08 });
      tn(380, 620, 0.05, 'square', 0.02, { wait: d - 0.06 });
    },
    jump() {
      ns(0.7, 0.12, 600, { to: 1800, ft: 'bandpass' });
      tn(300, 120, 0.3, 'triangle', 0.04);
    },
    siren() {
      for (const i of [0, 0.55]) {
        tn(330, 640, 0.3, 'sawtooth', 0.055, { wait: i });
        tn(640, 330, 0.28, 'sawtooth', 0.05, { wait: i + 0.28 });
      }
    },
    beep() {
      tn(880, 880, 0.1, 'square', 0.045);
    },
    zap() {
      ns(0.12, 0.05, 4200, { ft: 'highpass' });
      tn(320, 90, 0.12, 'sawtooth', 0.025);
    },
    heart() {
      tn(72, 44, 0.12, 'sine', 0.14);
      tn(64, 40, 0.12, 'sine', 0.1, { wait: 0.17 });
    },
    burn() {
      ns(0.35, 0.05, 5000, { ft: 'highpass', to: 1500 });
      tn(400, 90, 0.25, 'sawtooth', 0.04);
    },
    roar(e) {
      const o = { at: e, r: 1300 };
      tn(120, 52, 1, 'sawtooth', 0.09, o);
      tn(91, 40, 1.1, 'sawtooth', 0.08, o);
      ns(0.9, 0.13, 420, { ...o, to: 120 });
      for (const i of [0, 0.17, 0.34])
        tn(260 - i * 160, 190 - i * 140, 0.13, 'square', 0.035, { ...o, wait: 1.05 + i });
    },
    charge(e, d) {
      const o = { at: e, r: 1300 };
      tn(180, 950, d, 'sawtooth', 0.06, o);
      tn(90, 470, d, 'square', 0.045, o);
    },
    boom(o, k = 1) {
      const q = { at: o, r: 1400 };
      ns(0.7, 0.26 * k, 1500, { ...q, to: 80 });
      tn(120, 28, 0.55, 'sine', 0.26 * k, q);
      ns(0.14, 0.1 * k, 5000, { ...q, ft: 'highpass' });
    },
    blitz(o) {
      ns(0.18, 0.1, 6500, { at: o, r: 1200, ft: 'highpass' });
      tn(2100, 110, 0.18, 'sawtooth', 0.05, { at: o, r: 1200 });
    },
    king() {
      [[392, 0], [523, 0.13], [659, 0.26], [784, 0.39], [659, 0.56], [784, 0.69], [1047, 0.82]].forEach(([f, i]) => {
        tn(f, f, 0.3, 'square', 0.04, { wait: i });
        tn(f / 2, f / 2, 0.34, 'triangle', 0.06, { wait: i });
      });
      [523, 659, 784, 1047].forEach(f => tn(f, f, 1.1, 'triangle', 0.035, { wait: 1 }));
    },
    win() {
      [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => {
        tn(f, f, 0.24, 'square', 0.05, { wait: i * 0.12 });
        tn(f / 2, f / 2, 0.26, 'triangle', 0.06, { wait: i * 0.12 });
      });
      [523, 659, 784, 1047, 1319].forEach(f => tn(f, f, 1.4, 'triangle', 0.04, { wait: 0.9 }));
    },
    lose() {
      [392, 330, 262, 196].forEach((f, i) => tn(f, f * 0.97, 0.32, 'triangle', 0.07, { wait: i * 0.2 }));
      ns(0.6, 0.08, 700, { to: 120 });
    },
  };
  /* Umgebung: Vögel, Wind, Grillen, Laub, Lava, Wasser, dazu Herzschlag, Truhenleuchten und Bossmusik */
  function ambient(dt) {
    const { g, t } = FN;
    const p = auge(), s = g.st;
    if ((A.t -= dt) <= 0) {
      A.t = 0.15;
      const b = g.I.bio(p.x, p.y),
        u = p.air > 0 ? p.air / 4.2 : 0,
        st = g.mode === 'run' && Math.hypot(p.x - s.x, p.y - s.y) > s.r;
      if (g.mode === 'fly') air(0.2, 130 + Math.sin(t * 9) * 12);
      else if (u > 0) air(0.07 + 0.09 * u, 420 + 500 * u);
      else if (st) air(0.22, 260 + Math.sin(t * 2) * 90);
      else if (b === 1) air(0.05 + 0.03 * Math.sin(t * 0.7), 560 + Math.sin(t * 0.43) * 200);
      else if (b === 4) air(0.08, 95);
      else if (b === 2) air(0.018, 900 + Math.sin(t * 0.5) * 300);
      else air(0.01, 420);
    }
    if (g.mode !== 'run' && g.mode !== 'seh') return;
    if ((A.b -= dt) <= 0) {
      A.b = rnd(1.1, 3.6);
      const q = { at: { x: p.x + rnd(-420, 420), y: p.y + rnd(-120, 120) }, r: 900 },
        b = g.I.bio(p.x, p.y),
        see = g.I.lakes.some(l => Math.hypot(l.x - p.x, l.y - p.y) < l.R + 140);
      if (see) for (let i = 0; i < 3; i++) ns(0.35, 0.05, 700, { ...q, ft: 'bandpass', to: 400, wait: i * 0.4 });
      else if (b === 0)
        for (let i = 0, f = rnd(2300, 3300), n = irnd(2, 5); i < n; i++)
          tn(f, f * rnd(1.1, 1.4), 0.07, 'sine', 0.02, { ...q, wait: i * 0.11 });
      else if (b === 1) ns(1.4, 0.05, 500, { ...q, ft: 'bandpass', to: 900 });
      else if (b === 2) for (let i = 0; i < 9; i++) tn(4300, 4250, 0.03, 'square', 0.004, { ...q, wait: i * 0.06 });
      else if (b === 3) {
        if (Math.random() < 0.5)
          for (let i = 0; i < 6; i++) ns(0.03, 0.08, 1300, { ...q, ft: 'bandpass', q: 3, wait: i * 0.07 });
        else ns(0.8, 0.022, 4200, { ...q, ft: 'highpass', to: 2500 });
      } else {
        tn(rnd(160, 220), 70, 0.16, 'sine', 0.07, q);
        tn(rnd(200, 260), 90, 0.12, 'sine', 0.05, { ...q, wait: 0.2 });
      }
    }
    if ((A.hum -= dt) <= 0) {
      A.hum = 0.62;
      let c = null, d = 300;
      for (const o of g.I.chests) {
        if (o.open || o.lock) continue;
        const q = dist(o, p);
        if (q < d) {
          d = q;
          c = o;
        }
      }
      if (c) sfx.hum(c, c.king ? 1.8 : 1);
    }
    if (p.hp < 30 && g.mode === 'run' && (A.puls -= dt) <= 0) {
      A.puls = 0.85;
      sfx.heart();
    }
    const K = g.boss.q;
    if (K.on && (A.beat -= dt) <= 0) {
      const f = K.ph === 2;
      A.beat = f ? 0.2 : 0.26;
      const i = A.i++ % 16;
      if (i % 4 === 0) tn(125, 42, 0.16, 'sine', 0.2);
      if (i % 4 === 2) ns(0.04, 0.035, 6500, { ft: 'highpass' });
      if (f && i % 8 === 4) ns(0.12, 0.08, 1900, { ft: 'bandpass' });
      if (i % 2 === 0) {
        const n = 55 * 2 ** ([0, 0, 3, 0, 5, 3, -2, f ? 6 : 1][i / 2] / 12);
        tn(n, n, 0.2, 'sawtooth', 0.045);
        tn(n * 2, n * 2, 0.14, 'square', 0.012);
      }
    }
  }
  return { A, hush, leer, sfx, ambient };
})();
