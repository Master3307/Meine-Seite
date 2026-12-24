'use strict';
/* „Letzte Insel“: kleine und große Karte, in 2D und 3D. */
FN.karte = (() => {
  const { BI, ROOF, STORM, F } = FN.werte;
  const { auge } = FN.leute;
  const { sfx } = FN.klang;
  const { rect, disc, poly } = FN.zeichnen;

  const MASS = 6600;
  const plan = (z, q) =>
    layer(z, z, q, c => {
      const I = FN.g.I, k = z / MASS;
      c.fillStyle = '#0f5fc4';
      c.fillRect(0, 0, z, z);
      c.translate(z / 2, z / 2);
      c.scale(k, k);
      c.fillStyle = '#2f9df5';
      c.fill(I.shallow);
      c.fillStyle = '#ffe08a';
      c.fill(I.sand);
      c.save();
      c.clip(I.grass);
      I.sect.forEach(s => {
        c.fillStyle = BI[s.b].g;
        c.fill(s.p);
      });
      c.restore();
      c.lineJoin = 'round';
      c.strokeStyle = '#f3e2b4';
      c.lineWidth = 46;
      I.roads.forEach(r => {
        c.beginPath();
        r.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
        c.stroke();
      });
      I.hills.forEach(q => {
        c.fillStyle = q.lv > 0 ? q.top : BI[q.b].lo;
        c.fill(q.path);
        c.strokeStyle = BI[q.b].cl[2];
        c.lineWidth = 20;
        c.stroke(q.path);
      });
      I.rivers.forEach(r => {
        c.fillStyle = '#2f9df5';
        c.fill(r.path);
      });
      I.lakes.forEach(q => {
        c.fillStyle = q.eis ? '#bfe3ff' : '#2f9df5';
        c.fill(q.path);
        if (q.land) {
          c.fillStyle = '#ffe08a';
          c.fill(q.land);
        }
      });
      I.bridges.forEach(b => {
        c.fillStyle = '#c48a4a';
        c.fill(b.path);
      });
      I.ob.forEach(o => {
        if (o.t === 'house') rect(c, o.x - o.w / 2 - 8, o.y - o.h / 2 - 8, o.w + 16, o.h + 16, ROOF[o.c][1]);
        else if (o.t === 'lava') disc(c, o.x, o.y, o.r, '#ff6a1f');
        else if (o.s === 'burg') rect(c, o.x - o.w / 2 - 8, o.y - o.h / 2 - 8, o.w + 16, o.h + 16, '#b9b3d3');
        else if (o.t === 'tower') disc(c, o.x, o.y, o.r + 14, '#7340e6');
      });
    });
  function lage(c, k) {
    const { g } = FN;
    const s = g.st, B = g.boss, p = g.mode === 'fly' ? g.plane : auge(), R = g.I.burg;
    c.fillStyle = '#5b1fd6aa';
    c.beginPath();
    c.rect(-3800, -3800, 7600, 7600);
    c.arc(s.x, s.y, Math.max(0, s.r), 0, TAU, true);
    c.fill();
    if (s.ph < STORM.length) {
      c.strokeStyle = '#fff';
      c.lineWidth = 15 * k;
      c.beginPath();
      c.arc(s.nx, s.ny, Math.max(16, s.nr), 0, TAU);
      c.stroke();
    }
    const l = g.I.chests.find(c => c.king);
    if (!B.dead || !l.open) {
      c.save();
      c.translate(R.x, R.y);
      c.scale(k, k);
      const z = B.q.on ? 1 + Math.sin(FN.t * 8) * 0.15 : 1;
      c.scale(z, z);
      poly(c, [[-66, 44], [-76, -36], [-32, 4], [0, -62], [32, 4], [76, -36], [66, 44]], '#14245e');
      poly(
        c,
        [[-50, 30], [-57, -12], [-26, 20], [0, -34], [26, 20], [57, -12], [50, 30]],
        B.dead ? '#c79bff' : '#ffd21f'
      );
      c.restore();
    }
    if (g.tg > 1 && g.mode !== 'fly')
      for (const m of g.teams[g.p.tm].ms)
        if (m !== p && !m.dead && !m.wait) {
          c.save();
          c.translate(m.x, m.y);
          c.scale(k, k);
          disc(c, 0, 0, 52, '#14245e');
          disc(c, 0, 0, 36, m.down ? '#ff4d8d' : '#7dffc0');
          c.restore();
        }
    if (!p) return;
    c.save();
    c.translate(p.x, p.y);
    c.scale(k, k);
    c.rotate(p.a);
    poly(c, [[86, 0], [-56, -56], [-26, 0], [-56, 56]], '#14245e');
    poly(c, [[66, 0], [-38, -38], [-14, 0], [-38, 38]], '#ffe500');
    c.restore();
  }
  function map() {
    const cv = $('fnMap');
    if (!cv) return;
    const q = ST.dpr, z = cv.clientWidth || 120;
    if (cv.width !== Math.round(z * q)) {
      cv.width = cv.height = Math.round(z * q);
      FN.mini = null;
    }
    const c = cv.getContext('2d'), k = (q * z) / MASS;
    if (!FN.mini) FN.mini = plan(z, q);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(FN.mini, 0, 0);
    c.setTransform(k, 0, 0, k, (q * z) / 2, (q * z) / 2);
    lage(c, 2.1);
  }
  function gross(on = !FN.g.big) {
    const { g } = FN;
    if (!g || g.big === on) return;
    g.big = on;
    $('hud').classList.toggle('karte', on);
    sfx.click();
  }
  addEventListener('keydown', e => {
    const { g } = FN;
    if (
      e.code === 'KeyM' &&
      !e.repeat &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      S.w === 'fn' &&
      ST.mode === 'play' &&
      g &&
      g.mode !== 'end'
    ) {
      e.preventDefault();
      gross();
    }
  });
  const schrift = (c, s, x, y, z, k = '#fff', d = 5) => {
    c.font = `700 ${z}px ${F}`;
    c.lineJoin = 'round';
    c.lineWidth = d;
    c.strokeStyle = '#0b1636';
    c.strokeText(s, x, y);
    c.fillStyle = k;
    c.fillText(s, x, y);
  };
  const namen = (c, x, y, k, z) => {
    c.textAlign = 'center';
    for (const q of FN.g.I.poi)
      schrift(
        c,
        q.n,
        x + q.x * k,
        y + q.y * k + (q.n === 'Königsburg' ? z * 1.9 : z * 0.35),
        z,
        q.n === 'Königsburg' ? '#ffd21f' : '#fff',
        z * 0.28
      );
  };
  function karte(c) {
    const { w, h } = FN;
    const q = ST.dpr, z = Math.min(w, h) - (w < 620 ? 16 : 40), x = w / 2, y = h / 2, k = z / MASS;
    if (!FN.big || FN.big.z !== z) FN.big = { z, l: plan(z, q) };
    c.fillStyle = '#0a1d57b8';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff';
    c.fillRect(x - z / 2 - 5, y - z / 2 - 5, z + 10, z + 10);
    c.drawImage(FN.big.l, x - z / 2, y - z / 2, z, z);
    c.save();
    c.beginPath();
    c.rect(x - z / 2, y - z / 2, z, z);
    c.clip();
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    lage(c, z < 420 ? 1.25 : 1);
    c.restore();
    namen(c, x, y, k, z < 420 ? 11 : 17);
    c.restore();
    c.textAlign = 'center';
    schrift(c, ST.touch ? 'Tippen zum Schließen' : 'M schließt die Karte', x, y + z / 2 - 12, z < 420 ? 13 : 17);
  }
  return { map, gross, schrift, namen, karte };
})();
