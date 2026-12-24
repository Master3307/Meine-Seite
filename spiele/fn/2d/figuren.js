'use strict';
/* „Letzte Insel“ in 2D: Figuren, Waffen und Gleiter. */
FN.figuren = (() => {
  const { WP, RAR } = FN.werte;
  const { poly, rect, disc, crown } = FN.zeichnen;

  function gun(c, k, r, x = 0) {
    const L = WP[k].len;
    c.fillStyle = '#1b2340';
    c.fillRect(x, -2.5, L, 5);
    c.fillStyle = RAR[r];
    c.fillRect(x + 2, -3.5, L * 0.45, 7);
    if (k === 'fern') {
      c.fillStyle = '#1b2340';
      c.fillRect(x + 7, -6.5, 9, 3);
    }
    if (k === 'schrot') {
      c.fillStyle = '#7a4a24';
      c.fillRect(x - 3, -3.5, 7, 7);
    }
    if (k === 'koenig') {
      c.fillStyle = '#7340e6';
      c.fillRect(x + L * 0.45, -5, 9, 10);
      c.fillStyle = '#fff';
      c.fillRect(x + L - 4, -1.5, 6, 3);
    }
  }
  const LEIB = [[-11, -13], [4, -15], [10, -7], [10, 7], [4, 15], [-11, 13]],
    RUCK = [[-19, -9], [-9, -11], [-9, 11], [-19, 9]];
  const umr = (c, P) => {
    c.beginPath();
    P.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.stroke();
  };
  function man(c, e, s = 1) {
    const { t } = FN;
    /* Haltung: re Sprint, du geduckt, ru rutscht, jeweils von 0 bis 1 */
    const [p, d, hair] = e.c,
      re = clamp(-e.ho, 0, 1),
      du = clamp(e.ho, 0, 1),
      ru = clamp(e.ho - 1, 0, 1),
      f = Math.sin(e.walk * 11) * (e.mv ? 5 + 3 * re - 2 * du : 0) * (1 - ru),
      k =
        s *
        (1 +
          (e.hop > 0 ? Math.sin(Math.min(1, e.hop / 0.3) * Math.PI) * 0.24 : 0) +
          (e.kl ? Math.sin(Math.min(1, e.kl.t / e.kl.T) * Math.PI) * 0.16 : 0) -
          0.12 * du +
          (e.z || 0) * 0.03),
      hit = e.hit > 0;
    c.save();
    c.translate(e.x, e.y);
    c.scale(k, k);
    if (!e.wet) {
      const l = re + ru;
      c.fillStyle = '#0b163655';
      c.beginPath();
      c.ellipse(
        4 - 3 * du - Math.cos(e.a) * 8 * l,
        6 - 3 * du + (e.hop > 0 ? 9 : 0) - Math.sin(e.a) * 8 * l,
        18 + 8 * l,
        15 - 2 * l,
        e.a,
        0,
        TAU
      );
      c.fill();
    }
    c.rotate(e.a);
    if (e.ho) {
      c.translate(4 * re, 0);
      c.scale(1 + 0.08 * re + 0.12 * ru, 1 - 0.08 * re - 0.06 * ru);
    }
    if (e.boss) {
      const u = Math.sin(t * 3) * 2;
      poly(c, [[-8, -15], [-30, -17 + u], [-37, -5], [-34, 6], [-31, 17 + u], [-8, 15]], '#8e1f5a');
      poly(c, [[-8, -4], [-35, -5], [-34, 6], [-8, 4]], '#c23a80');
    }
    if (!e.wet) {
      const v = 14 * ru;
      c.fillStyle = '#1b2340';
      c.fillRect(-5 + f + v, -12, 11, 7);
      c.fillRect(-5 - f + v, 5, 11, 7);
      c.fillStyle = '#4a5684';
      c.fillRect(3 + f + v, -11, 3, 5);
      c.fillRect(3 - f + v, 6, 3, 5);
    }
    c.lineJoin = 'round';
    c.strokeStyle = '#0b1636';
    c.lineWidth = 2.4;
    if (!e.boss) {
      umr(c, RUCK);
      poly(c, RUCK, d);
      poly(c, [[-18, -7], [-12, -8.5], [-12, -4], [-18, -3]], '#ffffff38');
      rect(c, -15, -1.5, 4, 3, '#0b163660');
    }
    umr(c, LEIB);
    poly(c, LEIB, hit ? '#fff' : p);
    poly(c, [[-11, 13], [4, 15], [10, 7], [10, 0], [-11, 0]], hit ? '#fff' : d);
    if (!hit) {
      c.strokeStyle = '#0b163666';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(-9, -11.5);
      c.lineTo(-3, -6);
      c.moveTo(-9, 11.5);
      c.lineTo(-3, 6);
      c.stroke();
      disc(c, 3.5, -8, 2.2, '#ffffff45');
    }
    if (e.npc) {
      poly(c, [[-6, -17], [5, -18], [7, -10], [-5, -10]], '#ffd21f');
      poly(c, [[-6, 17], [5, 18], [7, 10], [-5, 10]], '#c98a12');
    }
    const W = e.w[e.i];
    c.fillStyle = '#e9b288';
    if (W) {
      c.save();
      c.translate(10, 3);
      gun(c, W.k, W.r);
      c.restore();
      c.fillStyle = '#e9b288';
      c.beginPath();
      c.arc(13, 6, 4.6, 0, TAU);
      c.arc(18, 1, 4.2, 0, TAU);
      c.fill();
    } else {
      c.save();
      c.rotate(e.chop > 0 ? Math.sin(e.chop * 26) * 0.9 : 0);
      c.fillStyle = '#8a5a28';
      c.fillRect(9, 3, 18, 3.5);
      poly(c, [[24, -5], [29, 4], [24, 14], [21, 5]], '#b9c6da');
      poly(c, [[24, -5], [26, 0], [22, 5], [21, 5]], '#e6eefa');
      c.restore();
      c.fillStyle = '#e9b288';
      c.beginPath();
      c.arc(12, 7, 4.6, 0, TAU);
      c.arc(10, -9, 4.6, 0, TAU);
      c.fill();
    }
    c.globalAlpha = 0.8;
    disc(c, 0, 0, 10.9, '#0b1636');
    c.globalAlpha = 1;
    disc(c, 0, 0, 9.5, '#e9b288');
    poly(c, [[-10, -5], [-4, -10], [4, -9], [5, -3], [1, 0], [5, 3], [4, 9], [-4, 10], [-10, 5]], hair);
    poly(c, [[-7, -4], [-3, -7.5], [1, -7], [-4, -2.5]], '#ffffff33');
    if (e.boss) crown(c, 11);
    else if (e.crown) crown(c, 9);
    else if (e.npc) {
      poly(c, [[-9, -6], [3, -9], [8, 0], [3, 9], [-9, 6]], '#6d6688');
      poly(c, [[-9, -1.5], [8, -1.5], [8, 1.5], [-9, 1.5]], '#ffd21f');
    }
    c.restore();
    if (e.wet) {
      c.strokeStyle = '#d6f4ffcc';
      c.lineWidth = 3;
      c.beginPath();
      c.arc(e.x, e.y, 19 * s + Math.sin(t * 6) * 2, 0, TAU);
      c.stroke();
    }
  }
  function glider(c, x, y, s, a = 0, k = ['#ff8a1f', '#d9650a']) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.rotate(a);
    c.strokeStyle = '#14245e';
    c.lineWidth = 1.4;
    c.beginPath();
    // von den Ecken unten am Schirm in die Hände
    for (const m of [-1, 1])
      for (const [X, Y] of [[54, -10], [32, -18], [11, -22]]) {
        c.moveTo(m * X, Y);
        c.lineTo(m * 11, 4);
      }
    c.stroke();
    const P = [
      [-54, -10], [-40, -34], [-16, -50], [16, -50], [40, -34], [54, -10], [32, -18], [11, -22], [-11, -22], [-32, -18],
    ];
    poly(c, [P[0], P[1], P[9]], '#ffe500');
    poly(c, [P[1], P[2], P[8], P[9]], '#fff');
    poly(c, [P[2], P[3], P[7], P[8]], '#ff4d8d');
    poly(c, [P[3], P[4], P[6], P[7]], '#e3ebff');
    poly(c, [P[4], P[5], P[6]], '#e0b800');
    poly(c, [P[1], P[2], P[3], P[4], [16, -44], [-16, -44]], '#ffffff66');
    poly(c, [[-13, 20], [-5, 16], [-5, 40], [-14, 36]], '#5b2fd6');
    poly(c, [[-8, 16], [8, 16], [10, 30], [6, 42], [-6, 42], [-9, 30]], k[0]);
    poly(c, [[0, 16], [8, 16], [10, 30], [6, 42], [0, 42]], k[1]);
    poly(c, [[-7, 42], [-1, 42], [-3, 58], [-9, 56]], '#14245e');
    poly(c, [[1, 42], [7, 42], [10, 55], [4, 58]], '#14245e');
    c.strokeStyle = k[0];
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(-7, 20);
    c.lineTo(-11, 4);
    c.moveTo(7, 20);
    c.lineTo(11, 4);
    c.stroke();
    c.fillStyle = '#e0a077';
    c.beginPath();
    c.arc(0, 8, 8, 0, TAU);
    c.fill();
    poly(c, [[-9, 8], [-7, -2], [0, -4], [8, -1], [9, 6], [3, 3], [-3, 4]], '#14245e');
    c.restore();
  }
  return { gun, man, glider };
})();
