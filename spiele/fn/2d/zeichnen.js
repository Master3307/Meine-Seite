'use strict';
/* „Letzte Insel“ in 2D: kleine Helfer zum Malen, die alle anderen Bilddateien brauchen. */
FN.zeichnen = (() => {
  const { off, polar } = FN.gelaende;

  // fertige Bilder, gefüllt von resize in bilder.js
  const spr = {};

  const poly = (c, p, col) => {
    c.fillStyle = col;
    c.beginPath();
    p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.fill();
  };
  const frac = v => v - Math.floor(v);
  const disc = (c, x, y, r, col) => {
    c.fillStyle = col;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();
  };
  /* Facettierter Kegel oder Zylinder von oben, Licht von links oben */
  const oct = (c, x, y, r, p, top = 0, n = 8) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + 0.39, b = ((i + 1) / n) * TAU + 0.39, l = Math.cos((a + b) / 2 - 3.9);
      poly(
        c,
        [off(x, y, a, r), off(x, y, b, r), off(x, y, b, top), off(x, y, a, top)],
        l > 0.35 ? p[0] : l > -0.35 ? p[1] : p[2]
      );
    }
  };
  /* Fester Zufall für Bilder, damit sie bei jeder Größe gleich aussehen */
  const zuf = s => {
    s = (((s % 2147483646) + 2147483646) % 2147483646) + 1;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  };
  const glanz = (c, x, y, r, k = '#ffffff') =>
    poly(
      c,
      [
        [x, y - r], [x + r * 0.28, y - r * 0.28], [x + r, y], [x + r * 0.28, y + r * 0.28], [x, y + r],
        [x - r * 0.28, y + r * 0.28], [x - r, y], [x - r * 0.28, y - r * 0.28],
      ],
      k
    );
  const halm = (c, x, y, l, k, a) => {
    c.strokeStyle = k;
    c.globalAlpha = a;
    c.beginPath();
    c.moveTo(x - 3, y);
    c.lineTo(x - 4.5, y - l * 0.8);
    c.moveTo(x, y);
    c.lineTo(x + 0.5, y - l);
    c.moveTo(x + 3, y);
    c.lineTo(x + 5, y - l * 0.75);
    c.stroke();
    c.globalAlpha = 1;
  };
  const fleck = (x, y) => ((Math.floor(x * 7.3 + y * 3.1) % 8) + 8) % 8;
  const rect = (c, x, y, a, b, k) => {
    c.fillStyle = k;
    c.fillRect(x, y, a, b);
  };
  const shade = (c, o, k = 1) => {
    c.fillStyle = '#12204433';
    c.beginPath();
    c.ellipse(o.x + 9 * k, o.y + 12 * k, o.r * 1.05, o.r, 0, 0, TAU);
    c.fill();
  };
  function blades(c, o) {
    c.save();
    c.translate(o.x, o.y);
    c.rotate(FN.t * 0.9);
    for (let i = 0; i < 4; i++) {
      c.rotate(TAU / 4);
      rect(c, -2, 8, 4, 78, '#7a4a24');
      rect(c, 2, 22, 17, 62, '#fff6e0e0');
      for (let j = 0; j < 5; j++) rect(c, 2, 22 + j * 15, 17, 2, '#d8c39c');
    }
    disc(c, 0, 0, 7, '#7a4a24');
    c.restore();
  }
  const crown = (c, r) => {
    poly(
      c,
      [...Array(10)].map((_, i) => polar((i / 10) * TAU, i % 2 ? r * 0.66 : r)),
      '#ffd21f'
    );
    disc(c, 0, 0, r * 0.46, '#b97a0c');
    for (let i = 0; i < 5; i++) disc(c, ...polar((i / 5) * TAU, r * 0.8), r * 0.13, i % 2 ? '#28d7ff' : '#ff4d8d');
  };
  return { spr, poly, frac, disc, oct, zuf, glanz, halm, fleck, rect, shade, blades, crown };
})();
