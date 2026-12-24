'use strict';
/* „Letzte Insel“: das Bild hinter dem Menü. */
FN.lobby = (() => {
  const { poly, rect } = FN.zeichnen;
  const { glider } = FN.figuren;
  const { chest } = FN.dinge;

  /* Lobby: die Insel von See aus, dahinter steht an beiden Rändern die Sturmwand. Gezeichnet auf 800 Einheiten Breite,
     der Horizont liegt bei y = 388, das Ufer vorn bei 474. Die ganze Insel bleibt bei jeder Fensterform im Bild */
  const FAC = s =>
    s
      .trim()
      .split('\n')
      .map(l => {
        const [c, ...p] = l.trim().split(' ');
        return [c, p.map(q => q.split(',').map(Number))];
      });
  const STRAHL = FAC(`#ffffff14 90,-10 190,-10 -40,400 -160,400
#ffffff10 330,-10 470,-10 250,400 90,400
#ffffff14 640,-10 700,-10 520,400 440,400`);
  const FERN = FAC(`#6fbcf7 -60,392 30,322 96,356 170,300 262,392
#5dadf0 170,300 262,392 150,392
#6fbcf7 520,392 640,304 706,350 770,318 880,392
#5dadf0 640,304 706,350 740,392 628,392`);
  const ISL = FAC(`#7be05a 132,392 292,244 262,392
#4fbf43 262,392 292,244 330,316 372,392
#2f9140 330,316 292,244 440,392 372,392
#8aec66 292,244 252,281 272,302 284,284
#6ad652 256,392 424,176 398,300 376,392
#43b33f 376,392 398,300 424,176 470,312 486,392
#23803a 486,392 470,312 424,176 612,392
#359a40 470,312 424,176 520,284 540,392 486,392
#ffffff 424,176 385,226 398,222 402,240 414,224
#e2f3ff 424,176 414,224 424,244 436,222
#b9d8f5 424,176 436,222 448,236 452,218 468,226
#5fcf4c 452,392 544,284 566,392
#379f3d 566,392 544,284 588,284 616,392
#1d6f35 616,392 588,284 688,392
#8aec66 92,398 200,376 400,370 400,398
#6ad652 400,370 602,376 708,398 400,398
#56c348 92,398 400,398 400,428 214,418
#48b240 400,398 708,398 590,418 400,428
#ffd977 92,398 214,418 196,444 132,428
#eebb52 214,418 400,428 400,474 262,464 196,444
#dca544 400,428 590,418 612,444 540,464 400,474
#c08a30 590,418 708,398 668,428 612,444`);
  /* Königsburg, Häuser und Bäume */
  const BAU = FAC(`#8d86b8 534,246 598,246 598,290 534,290
#6d659c 572,246 598,246 598,290 572,290
#a8a1d0 524,230 540,230 540,290 524,290
#7d75ac 540,230 546,230 546,290 540,290
#a8a1d0 588,230 600,230 600,290 588,290
#6d659c 600,230 610,230 610,290 600,290
#b9b2de 552,220 570,220 570,260 552,260
#8d86b8 570,220 580,220 580,260 570,260
#7d4bff 518,232 535,200 542,232
#4a21a8 542,232 535,200 552,232
#7d4bff 582,232 599,200 603,232
#4a21a8 603,232 599,200 616,232
#8f62ff 546,222 566,182 571,222
#5b2fd6 571,222 566,182 586,222
#ffd21f 566,182 566,168 580,173 566,178
#2a1a5e 556,290 556,272 565,264 574,272 574,290
#ffe27a 529,248 535,248 535,258 529,258
#ffe27a 592,248 598,248 598,258 592,258
#fff6e0 222,340 262,348 262,390 222,386
#d8c39c 262,348 286,338 286,380 262,390
#ff6a6e 212,344 244,304 270,350
#c22d42 244,304 296,338 270,350
#14245e 234,362 248,364 248,388 234,386
#8fd8ff 268,358 280,353 280,364 268,369
#fff6e0 486,346 518,354 518,398 486,394
#d8c39c 518,354 536,346 536,390 518,398
#28d7c4 478,350 504,308 524,358
#0e8a84 504,308 546,346 524,358
#8fd8ff 494,362 508,365 508,378 494,375`);
  const BAUM = FAC(`#7a4a24 -4,0 4,0 2,-14 -2,-14
#37c25a 0,-62 -25,-10 0,-16
#1f8a44 0,-62 0,-16 25,-10
#52da70 0,-86 -19,-38 0,-44
#27984c 0,-86 0,-44 19,-38`);
  const WALD = [
    [168, 390, 0.85], [146, 396, 1.05], [320, 384, 0.7], [452, 386, 0.75], [580, 392, 0.8], [622, 388, 0.75],
    [646, 398, 1.05],
  ];
  /* Sturmwolken am linken Rand, der rechte Rand ist gespiegelt. Oben und unten gleich breit, sie stehen übereinander */
  const STURM = FAC(`#7d4bff 0,0 40,0 74,28 52,84 0,96
#5b2fd6 74,28 108,62 82,122 52,84
#6a3be6 0,96 52,84 82,122 60,180 0,196
#4a21a8 82,122 118,170 86,236 60,180
#5b2fd6 0,196 60,180 86,236 48,296 0,300
#3d17a8 86,236 104,290 70,344 48,296
#4a21a8 0,300 48,296 70,344 40,400 0,400`);
  const BLITZ = [[70, 96], [48, 164], [66, 160], [42, 236], [58, 232], [30, 318], [78, 218], [62, 222], [86, 146], [68, 150]];
  const PUFF = FAC(`#ffffff 0,30 22,6 48,14 70,-8 104,8 122,4 150,30
#cfe8ff 0,30 22,6 40,30
#dff1ff 48,14 70,-8 84,30 60,30`);
  function lobby(c) {
    const { t, w, h } = FN;
    const s = Math.min(h / 370, Math.max(w / 760, h / 700)),
      T = calm ? 0 : t,
      ox = w / 2 - 400 * s,
      oy = h - 500 * s,
      rand = w / 2 / s, // halbe Breite des Bilds in Einheiten
      see = oy + 388 * s,
      verlauf = (a, b, ...f) => {
        const G = c.createLinearGradient(0, a, 0, b);
        f.forEach((k, i) => G.addColorStop(i / (f.length - 1), k));
        return G;
      },
      male = l => l.forEach(([k, p]) => poly(c, p, k));
    rect(c, 0, 0, w, see + 1, verlauf(0, see, '#0a3fb8', '#1f8cf5', '#a5e4ff'));
    rect(c, 0, see, w, h - see, verlauf(see, h, '#3fa5ff', '#1572dd', '#0b57b8'));
    c.save();
    c.translate(ox, oy);
    c.scale(s, s);
    STRAHL.forEach(([k, p], i) =>
      poly(
        c,
        p.map(([x, y]) => [x + Math.sin(T * 0.2 + i) * 12, y < 0 ? -500 : y - 12]),
        k
      )
    );
    male(FERN);
    [[90, 96, 1.1, 0.9], [560, 70, 0.8, 0.8], [300, 150, 0.6, 0.7]].forEach(([x, y, z, a], i) => {
      c.save();
      c.globalAlpha = a;
      c.translate(x + Math.sin(T * 0.12 + i * 2) * 16, y);
      c.scale(z, z);
      male(PUFF);
      c.restore();
    });
    /* Die Wand steht hinter der Insel im Wasser und wird nach innen durchsichtig */
    const breit = Math.min(170, rand * 0.42);
    for (const m of [1, -1]) {
      c.save();
      c.translate(400 - m * rand, 0);
      c.scale(m, 1);
      const G = c.createLinearGradient(0, 0, breit, 0);
      G.addColorStop(0, '#5b2fd6e6');
      G.addColorStop(0.55, '#7d4bff8c');
      G.addColorStop(1, '#a98bff00');
      c.fillStyle = G;
      c.fillRect(0, -oy / s, breit, 388 + oy / s);
      c.translate(Math.sin(T * 0.5 + m) * 4 - 6, 0);
      c.scale(breit / 170, 1);
      for (let y = -12; y > -oy / s - 400; y -= 400) {
        c.save();
        c.globalAlpha = 0.62; // Wolken, keine Felsen: der Himmel scheint durch
        c.translate(0, y);
        male(STURM);
        c.restore();
      }
      if (!calm && Math.sin(t * 1.7 + m * 2) > 0.94) poly(c, BLITZ, '#fff7b8');
      c.restore();
    }
    /* Glanz auf dem Wasser */
    [[-60, 404, 70], [30, 446, 90], [110, 486, 120], [360, 490, 90], [560, 484, 130], [716, 430, 80], [800, 404, 60]]
      .forEach(([x, y, b], i) => {
        const X = x + Math.sin(T * 0.5 + i * 1.7) * 10;
        poly(c, [[X, y], [X + b * 0.4, y - 2], [X + b, y], [X + b * 0.5, y + 2.5]], '#a5e4ff80');
      });
    male(ISL);
    male(BAU);
    for (const [x, y, z] of WALD) {
      c.save();
      c.translate(x, y);
      c.scale(z, z);
      male(BAUM);
      c.restore();
    }
    c.globalAlpha = 0.5 + Math.sin(T * 2.4) * 0.15;
    poly(c, [[372, 250], [428, 250], [417, 414], [383, 414]], verlauf(250, 414, '#fff27a00', '#fff27acc'));
    c.globalAlpha = 1;
    c.save();
    c.translate(400, 416);
    c.scale(1.05, 1.05);
    chest(c, { x: 0, y: 0, p: 0 });
    c.restore();
    c.restore();
    const [gx, gy, gs] =
      w < 620 ? [0.5, 0.12, 1.15] : w < 1040 ? [0.84, 0.2, 1.25] : [0.9, 0.3, Math.min(1.7, h / 370)];
    glider(
      c,
      w * gx + Math.sin(t * 0.7) * w * 0.03,
      h * gy + Math.sin(t * 1.3) * 6,
      gs,
      Math.sin(t * 0.7 + 1.5) * 0.12
    );
  }
  return { lobby };
})();
