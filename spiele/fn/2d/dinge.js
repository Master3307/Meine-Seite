'use strict';
/* „Letzte Insel“ in 2D: Bäume, Steine, Kleinkram am Boden, Truhen und Beute. */
FN.dinge = (() => {
  const { RAR, WP } = FN.werte;
  const { polar } = FN.gelaende;
  const { rect, fleck, disc, poly, glanz, frac, spr } = FN.zeichnen;
  const { glow } = FN.boden;
  const { BOX, RND } = FN.bauten;
  const { gun } = FN.figuren;

  function thing(c, o) {
    if (o.t === 'box') {
      rect(c, o.x - o.w / 2 + 8, o.y - o.h / 2 + 11, o.w, o.h, '#12204433');
      BOX[o.s](c, o.x, o.y, o.w / 2, o.h / 2, o);
      if (o.s !== 'zelt') {
        c.strokeStyle = '#0b163648';
        c.lineWidth = 2;
        c.strokeRect(o.x - o.w / 2, o.y - o.h / 2, o.w, o.h);
      }
    } else RND[o.t](c, o);
  }
  /* Kleinkram am Boden, je Biom eigene Formen */
  const DEC = [
    (c, x, y, k) => {
      const v = fleck(x, y);
      if (k > 3) {
        const col = ['#ffffff', '#ffe14d', '#ff9ac8', '#9fd0ff'][v & 3];
        for (let j = 0; j < 5; j++) {
          const a = j * 1.257 + v;
          disc(c, x + Math.cos(a) * 3.3, y + Math.sin(a) * 3.3, 2.4, col);
        }
        disc(c, x, y, 1.9, '#ffb020');
      } else if (v === 0) {
        disc(c, x + 4, y + 5, 9, '#0b2a1830');
        disc(c, x, y, 8.5, '#2f9a3e');
        disc(c, x - 3, y - 2, 6, '#4fbe4f');
        disc(c, x - 4, y - 4, 2.6, '#8ee67a');
        if (k & 1) {
          disc(c, x + 3, y + 1, 1.7, '#ff5a5f');
          disc(c, x - 1, y + 4, 1.7, '#ff5a5f');
        }
      } else {
        poly(c, [[x - 7, y + 5], [x - 3, y - 6], [x, y + 5]], '#3a9a38');
        poly(c, [[x, y + 5], [x + 4, y - 8], [x + 8, y + 5]], '#8ae66f');
        if (v > 4) poly(c, [[x - 11, y + 5], [x - 9, y - 3], [x - 6, y + 5]], '#5fc04f');
      }
    },
    (c, x, y, k) => {
      const v = fleck(x, y);
      if (k > 2) {
        c.globalAlpha = calm ? 1 : 0.55 + 0.45 * Math.sin(FN.t * 3 + x);
        glanz(c, x, y, 4.5);
        c.globalAlpha = 1;
      } else if (v === 0) {
        disc(c, x + 3, y + 4, 8, '#5c729830');
        disc(c, x, y, 8, '#ffffff');
        disc(c, x + 2, y + 2, 5, '#dbe8fa');
        c.strokeStyle = '#6b4a26';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(x - 2, y - 1);
        c.lineTo(x - 9, y - 11);
        c.moveTo(x - 6, y - 6);
        c.lineTo(x - 11, y - 5);
        c.stroke();
      } else {
        poly(c, [[x - 16, y + 3], [x - 4, y - 5], [x + 12, y + 1], [x + 2, y + 6]], '#c2d6f1');
        poly(c, [[x - 16, y + 1], [x - 4, y - 7], [x + 12, y - 1], [x + 2, y + 3]], '#ffffff');
      }
    },
    (c, x, y, k) => {
      const v = fleck(x, y);
      if (k > 3) {
        rect(c, x - 8, y - 1.5, 16, 3, '#fff6e0');
        disc(c, x - 8, y, 3, '#fff6e0');
        disc(c, x + 8, y, 3, '#fff6e0');
      } else if (v === 0) {
        c.strokeStyle = '#a47a32';
        c.lineWidth = 1.4;
        c.beginPath();
        for (let i = 0; i < 7; i++) {
          const a = i * 0.9 + x;
          c.moveTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9);
          c.quadraticCurveTo(
            x + Math.cos(a + 1.6) * 3,
            y + Math.sin(a + 1.6) * 3,
            x + Math.cos(a + 2.8) * 9,
            y + Math.sin(a + 2.8) * 9
          );
        }
        c.stroke();
      } else if (v === 1) {
        for (const [u, w, r] of [[-5, 2, 4], [3, -2, 3], [6, 4, 2.4]]) {
          disc(c, x + u + 1.5, y + w + 2, r, '#b0793a80');
          disc(c, x + u, y + w, r, '#d39a55');
          disc(c, x + u - r * 0.3, y + w - r * 0.3, r * 0.4, '#f6cf92');
        }
      } else {
        poly(c, [[x - 20, y + 2], [x - 4, y - 3], [x + 20, y + 1], [x + 2, y + 1]], '#d3a04d');
        poly(c, [[x - 8, y + 9], [x + 6, y + 6], [x + 22, y + 9], [x + 6, y + 9]], '#ffe7b0');
      }
    },
    (c, x, y, k) => {
      const v = fleck(x, y);
      if (v === 0) {
        disc(c, x + 3, y + 4, 7, '#00000026');
        disc(c, x, y, 7.5, '#d8382f');
        disc(c, x - 2.5, y - 2.5, 1.7, '#ffffff');
        disc(c, x + 2.5, y - 1, 1.4, '#ffffff');
        disc(c, x, y + 3, 1.2, '#ffffff');
        return;
      }
      if (v === 1) {
        disc(c, x + 3, y + 4, 8, '#00000026');
        disc(c, x, y, 8, '#8a5a28');
        disc(c, x, y, 6, '#d9a86a');
        c.strokeStyle = '#a8743a';
        c.lineWidth = 1;
        c.beginPath();
        c.arc(x, y, 3.6, 0, TAU);
        c.stroke();
        return;
      }
      poly(
        c,
        [[x - 6, y], [x, y - 4], [x + 6, y], [x, y + 4]],
        ['#ff8a2a', '#f2503a', '#f5c02c', '#d8641c', '#ffb054'][k]
      );
      poly(
        c,
        [[x + 9, y + 6], [x + 13, y + 3], [x + 17, y + 6], [x + 13, y + 9]],
        ['#f2503a', '#f5c02c', '#ff8a2a', '#ffb054', '#d8641c'][k]
      );
    },
    (c, x, y, k) => {
      const v = fleck(x, y);
      if (v === 0) {
        disc(c, x, y, 7, '#2a1c1b');
        disc(c, x, y, 4, '#120b0b');
        if (!calm)
          for (let i = 0; i < 3; i++) {
            const u = frac(FN.t * 0.45 + i / 3 + x * 0.01);
            c.globalAlpha = 0.4 * (1 - u);
            disc(c, x + u * 12, y - u * 30, 3 + u * 8, '#9a8d8a');
            c.globalAlpha = 1;
          }
        return;
      }
      if (v === 1) {
        poly(c, [[x - 4, y + 7], [x - 6, y - 2], [x, y - 10], [x + 5, y - 1], [x + 3, y + 7]], '#2b1d3a');
        poly(c, [[x - 1, y - 8], [x + 4, y - 1], [x + 1, y + 3]], '#6a4f8f');
        return;
      }
      if (k > 2) poly(c, [[x - 9, y + 6], [x - 4, y - 7], [x + 2, y + 6]], '#33221f');
      else {
        poly(
          c,
          [[x - 22, y - 3], [x - 6, y - 8], [x + 3, y], [x + 20, y + 4], [x + 2, y + 5], [x - 8, y - 2]],
          '#1f1413'
        );
        poly(
          c,
          [[x - 15, y - 3], [x - 6, y - 5], [x + 3, y + 2], [x + 12, y + 4], [x + 2, y + 3.5], [x - 7, y - 1]],
          '#ff6a2d'
        );
      }
    },
  ];
  function chest(c, o) {
    const { t } = FN;
    c.save();
    c.translate(o.x, o.y);
    if (o.king) c.scale(1.45, 1.45);
    if (!o.open) {
      const p = 0.5 + Math.sin(t * 4 + o.x) * 0.5;
      c.globalAlpha = (0.25 + p * 0.25) * (o.lock ? 0.4 : 1);
      poly(
        c,
        [0, 1, 2, 3, 4, 5, 6, 7].map(i => polar((i / 8) * TAU + t * 0.4, i % 2 ? 20 : 40)),
        o.king ? '#ffd21f' : '#fff27a'
      );
      c.globalAlpha = 1;
    }
    const [a, b, d, e] = o.king
      ? ['#8a4dff', '#c79bff', '#4a21a8', '#ffd21f']
      : ['#ffb01f', '#ffe27a', '#c97b0c', '#5b2fd6'];
    poly(c, [[-17, -11], [17, -11], [17, 12], [-17, 12]], o.open ? '#8f5c17' : a);
    if (!o.open) {
      poly(c, [[-17, -11], [17, -11], [13, -2], [-13, -2]], b);
      poly(c, [[-17, 12], [17, 12], [17, 4], [-17, 4]], d);
      for (const [u, v] of [[-17, -11], [13, -11], [-17, 8], [13, 8]])
        rect(c, u, v, 4, 4, o.king ? '#ffd21f' : '#fff1b0');
      rect(c, -17, -2.5, 34, 2, '#0000002e');
      c.fillStyle = e;
      c.fillRect(-4, -5, 8, 10);
      if (o.lock) {
        c.strokeStyle = '#ffd21f';
        c.lineWidth = 2.5;
        c.beginPath();
        c.arc(0, -6, 4.5, Math.PI, 0);
        c.stroke();
      }
    } else poly(c, [[-12, -6], [12, -6], [12, 7], [-12, 7]], '#3b2409');
    c.strokeStyle = '#0b1636';
    c.lineWidth = 2;
    c.strokeRect(-17, -11, 34, 23);
    if (o.p > 0 && !o.open) {
      c.strokeStyle = '#fff';
      c.lineWidth = 5;
      c.beginPath();
      c.arc(0, 0, 28, -Math.PI / 2, -Math.PI / 2 + o.p * TAU);
      c.stroke();
    }
    c.restore();
  }
  function item(c, o) {
    const { t } = FN;
    const top = o.k === 'kr' || (o.k === 'w' && o.w.r > 4),
      col =
        o.k === 'w'
          ? RAR[o.w.r]
          : o.k === 'sh'
            ? '#28b8ff'
            : o.k === 'hp'
              ? '#5fe04a'
              : o.k === 'kr'
                ? '#ffd21f'
                : '#e0a45c';
    if (top) glow(c, spr.gold, o.x, o.y, 62 + Math.sin(t * 4) * 8, 0.9);
    c.save();
    c.translate(o.x, o.y + Math.sin(t * 4 + o.x) * 2);
    if (o.big || top) c.scale(1.35, 1.35);
    c.globalAlpha = 0.35;
    poly(c, [[0, -24], [24, 0], [0, 24], [-24, 0]], col);
    c.globalAlpha = 1;
    if (o.k === 'w') {
      c.rotate(-0.5);
      gun(c, o.w.k, o.w.r, -WP[o.w.k].len / 2);
    } else if (o.k === 'sh') {
      poly(c, [[-7, -4], [7, -4], [8, 12], [-8, 12]], '#28b8ff');
      poly(c, [[-4, -11], [4, -11], [4, -4], [-4, -4]], '#e8f6ff');
      poly(c, [[0, -4], [7, -4], [8, 12], [0, 12]], '#1583c9');
    } else if (o.k === 'hp') {
      c.fillStyle = '#fff';
      c.fillRect(-11, -9, 22, 18);
      c.fillStyle = '#ff4d57';
      c.fillRect(-3, -6, 6, 12);
      c.fillRect(-6, -3, 12, 6);
    } else if (o.k === 'kr') {
      poly(c, [[-13, 9], [-15, -7], [-6, 0], [0, -12], [6, 0], [15, -7], [13, 9]], '#ffd21f');
      poly(c, [[-13, 9], [13, 9], [13, 5], [-13, 5]], '#c98a12');
      disc(c, 0, 1, 2.5, '#ff4d8d');
    } else {
      c.fillStyle = '#b77a3c';
      c.fillRect(-12, -8, 24, 7);
      c.fillStyle = '#8a5a28';
      c.fillRect(-12, 1, 24, 7);
    }
    c.restore();
  }
  return { thing, DEC, chest, item };
})();
