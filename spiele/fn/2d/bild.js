'use strict';
/* „Letzte Insel“ in 2D: setzt ein Bild der laufenden Runde zusammen. */
FN.bild = (() => {
  const { F, BI, STORM, WP } = FN.werte;
  const { off } = FN.gelaende;
  const { auge, freund } = FN.leute;
  const { shade, spr, rect, disc, poly, frac, blades } = FN.zeichnen;
  const { glow, terrain, lake, fluss, bruecke, stueck } = FN.boden;
  const { house } = FN.bauten;
  const { man, glider } = FN.figuren;
  const { thing, DEC, chest, item } = FN.dinge;
  const { schrift, namen, karte } = FN.karte;
  const { lobby } = FN.lobby;

  /* Niedrige Dinge liegen unter den Figuren, hohe (Bäume, Dächer, Türme) darüber */
  const HOCH = { tree: 1, house: 1, tower: 1, mill: 1, leucht: 1 };
  function ding(c, o, nah) {
    const { g } = FN;
    if (o.t === 'rock') {
      const z = o.r / 30;
      c.save();
      c.translate(o.x + (o.z > 0 ? rnd(-2, 2) : 0), o.y);
      shade(c, { x: 0, y: 0, r: o.r }, 0.75);
      c.rotate(o.a);
      c.drawImage(spr.rock[o.k], -40 * z, -40 * z, 80 * z, 80 * z);
      c.restore();
    } else if (o.t === 'wall') {
      c.save();
      c.translate(o.x, o.y);
      c.rotate(o.a);
      const q = o.hp / 120, j = o.z > 0 ? 2 : 0;
      rect(c, -4, -40, 16, 88, '#12204444');
      rect(c, -8 + j, -44, 16, 88, '#c98f4f');
      rect(c, -8 + j, -44, 5, 88, '#e8b676');
      c.fillStyle = '#8a5a28';
      for (let i = -44; i < 44; i += 22) c.fillRect(-8 + j, i, 16, 3);
      if (q < 0.66) {
        c.fillStyle = '#4a2c10';
        c.fillRect(-5 + j, -18, 11, 3);
        c.fillRect(-2 + j, 12, 9, 3);
      }
      c.restore();
    } else if (o.t === 'tree') {
      const p = auge(),
        under = (g.mode === 'run' || g.mode === 'seh') && dist(o, p) < o.R + 6,
        z = o.R / 52,
        j = o.z > 0 ? Math.sin(o.z * 70) * 4 : 0;
      c.save();
      c.translate(o.x, o.y);
      if (nah) {
        c.globalAlpha = 0.2;
        disc(c, 10, 13, o.R * 0.86, '#0b2a18');
      }
      c.globalAlpha = under ? 0.42 : 1;
      c.translate(j, 0);
      c.rotate(o.a);
      c.drawImage(spr.tree[o.k], -56 * z, -56 * z, 112 * z, 112 * z);
      c.restore();
    } else if (o.t === 'house') house(c, o);
    else thing(c, o);
  }
  function figur(c, e) {
    const { g, t } = FN;
    const ich = e === g.p, s = e.boss ? 2 : e.wache ? 1.34 : 1.24, y = e.y - (e.boss ? 56 : 34);
    if (e.boss) glow(c, spr.aura, e.x, e.y, (e.q.ph === 2 ? 118 : 92) + Math.sin(t * 4) * 8, e.q.on ? 0.95 : 0.6);
    else if (e.crown) glow(c, spr.gold, e.x, e.y, 50 + Math.sin(t * 4) * 4, 0.55);
    if (ich) {
      c.save();
      c.translate(e.x, e.y);
      c.strokeStyle = '#fff';
      c.lineWidth = 3;
      c.globalAlpha = 0.85;
      c.beginPath();
      c.arc(0, 0, 27, 0, TAU);
      c.stroke();
      c.rotate(e.a);
      poly(c, [[42, 0], [29, -8], [29, 8]], '#fff');
      c.restore();
    }
    if (e.down) {
      // am Boden: flach, rot pulsierend, darüber der Fortschritt beim Aufhelfen
      c.save();
      c.translate(e.x, e.y);
      c.globalAlpha = 0.35 + Math.sin(t * 6) * 0.15;
      disc(c, 0, 0, 30, '#ff2d4d');
      c.globalAlpha = 1;
      c.scale(1, 0.66);
      c.translate(-e.x, -e.y);
      man(c, e, s * 0.92);
      c.restore();
      if (e.hilfe > 0) {
        c.strokeStyle = '#0b1636';
        c.lineWidth = 7;
        c.beginPath();
        c.arc(e.x, e.y, 34, 0, TAU);
        c.stroke();
        c.strokeStyle = '#7dffc0';
        c.lineWidth = 4.5;
        c.beginPath();
        c.arc(e.x, e.y, 34, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(e.hilfe, 0, 1));
        c.stroke();
      }
      poly(
        c,
        [
          [-4, -58], [4, -58], [4, -50], [12, -50], [12, -42], [4, -42], [4, -34], [-4, -34], [-4, -42], [-12, -42],
          [-12, -50], [-4, -50],
        ].map(([a, b]) => [e.x + a, e.y + b]),
        '#ff4d8d'
      );
    } else man(c, e, s);
    if (ich) return;
    const fr = freund(e, g.p);
    if (fr && !e.down) poly(c, [[e.x - 7, y - 26], [e.x + 7, y - 26], [e.x, y - 17]], '#7dffc0');
    c.textAlign = 'center';
    c.font = `700 ${e.boss ? 21 : 14}px ${F}`;
    c.fillStyle = '#0b1636';
    c.fillText(e.n, e.x + 1.5, y + 1.5);
    c.fillStyle = e.boss ? '#ffd21f' : e.wache ? '#d3c2ff' : fr ? '#7dffc0' : e.mensch ? '#8fd3ff' : '#fff';
    c.fillText(e.n, e.x, y);
    if (!e.boss && (e.hp < 100 || fr) && !e.down) {
      rect(c, e.x - 21, e.y - 30, 42, 6, '#0b1636');
      if (e.sh > 0) rect(c, e.x - 20, e.y - 29, 40 * Math.min(1, e.sh / 100), 1.8, '#28b8ff');
      rect(c, e.x - 20, e.y - 27, 40 * clamp(e.hp / 100, 0, 1), 2.6, '#5fe04a');
    }
  }
  /* Angekündigte Einschläge: Kreis füllt sich, dann kracht es */
  function warnung(c, z) {
    const { t } = FN;
    const u = clamp(1 - z.l / z.m, 0, 1), k = z.k === 'blitz' ? '#8d3dff' : '#ff2d4d';
    c.globalAlpha = 0.2 + u * 0.16;
    disc(c, z.x, z.y, z.r, k);
    c.globalAlpha = 0.42;
    disc(c, z.x, z.y, z.r * u, k);
    c.globalAlpha = 1;
    c.strokeStyle = z.k === 'blitz' ? '#e3ccff' : '#ffd0d6';
    c.lineWidth = 4;
    c.setLineDash([16, 10]);
    c.beginPath();
    c.arc(z.x, z.y, z.r, t * 2, t * 2 + TAU);
    c.stroke();
    c.setLineDash([]);
  }
  function flieger(c, P, s) {
    const u = Math.min(FN.w, FN.h) / 500 / s;
    if (FN.g.mode === 'fly') {
      c.strokeStyle = '#ffffff88';
      c.lineWidth = 3 / s;
      c.setLineDash([14 / s, 12 / s]);
      c.beginPath();
      c.moveTo(...off(P.x, P.y, P.a, -9000));
      c.lineTo(...off(P.x, P.y, P.a, 9000));
      c.stroke();
      c.setLineDash([]);
    }
    c.save();
    c.translate(P.x, P.y);
    c.rotate(P.a);
    c.scale(u, u);
    c.save();
    c.translate(8, 12);
    c.globalAlpha = 0.25;
    poly(c, [[34, 0], [6, -30], [-30, -8], [-30, 8], [6, 30]], '#0b1636');
    c.restore();
    poly(c, [[8, -5], [-6, -38], [-16, -38], [-10, -5]], '#dfe9ff');
    poly(c, [[8, 5], [-6, 38], [-16, 38], [-10, 5]], '#a9bfe8');
    poly(c, [[36, 0], [22, -8], [-26, -7], [-34, 0], [-26, 7], [22, 8]], '#ffe500');
    poly(c, [[36, 0], [-34, 0], [-26, 7], [22, 8]], '#d9a900');
    poly(c, [[-24, -5], [-34, -16], [-38, -16], [-34, 0], [-38, 16], [-34, 16], [-24, 5]], '#ff4d8d');
    poly(c, [[24, -4], [30, 0], [24, 4], [17, 4], [17, -4]], '#14245e');
    c.restore();
  }
  function schirm(c, e, s) {
    const ich = e === FN.g.p,
      u = clamp(e.air / (ich ? 4.2 : e.dauer), 0, 1),
      z = ich ? lerp(1.1, Math.min(FN.w, FN.h) / 430 / s, u) : Math.max(1.1, 0.2 / s);
    c.save();
    c.globalAlpha = 0.3;
    c.fillStyle = '#0b1636';
    c.beginPath();
    c.ellipse(e.x, e.y, 20 * z * (1 - u * 0.4), 13 * z * (1 - u * 0.4), 0, 0, TAU);
    c.fill();
    c.restore();
    glider(c, e.x, e.y - 60 * u * z, z, Math.sin(FN.t * 3 + e.x) * 0.07, e.c);
  }
  /* Wetter: Schnee, Sandwind, Laub, Funken. Zieht mit der Karte mit. */
  function wetter(c) {
    const { g, t, w, h, sc } = FN;
    const b = g.wb, a = g.wa;
    if (!b || !a || calm) return;
    const C = g.cam, n = Math.round((w * h) / (b === 2 ? 26000 : 14000));
    c.save();
    for (let i = 0; i < n; i++) {
      const r = (i * 97.13) % 1,
        q = (i * 53.71) % 1,
        v = 0.6 + r * 0.8,
        X = b === 1 ? 30 * v : b === 2 ? 330 * v : b === 3 ? 46 * v : 14,
        Y = b === 1 ? 74 * v : b === 2 ? 20 : b === 3 ? 38 * v : -64 * v,
        x = ((((i * 173.3 + t * X + Math.sin(t * 1.4 + i) * 14 - C.x * sc * v) % (w + 60)) + w + 60) % (w + 60)) - 30,
        y = ((((i * 271.9 + t * Y - C.y * sc * v) % (h + 60)) + h + 60) % (h + 60)) - 30;
      c.globalAlpha = a * (b === 2 ? 0.3 : 0.8) * (0.5 + q * 0.5);
      if (b === 1) disc(c, x, y, 1.4 + r * 2.2, '#ffffff');
      else if (b === 2) rect(c, x, y, 26 + r * 40, 1.6, '#fff3cf');
      else if (b === 3) {
        c.save();
        c.translate(x, y);
        c.rotate(t * 1.5 + i);
        poly(c, [[-6, 0], [0, -3.5], [6, 0], [0, 3.5]], ['#ff8a2a', '#f2503a', '#f5c02c'][i % 3]);
        c.restore();
      } else disc(c, x, y, 1 + r * 1.8, i % 3 ? '#ff9a3d' : '#ffd24d');
    }
    c.restore();
  }
  /* Wolkenschatten ziehen langsam über die Insel */
  function wolken(c, C) {
    const { t } = FN;
    if (!spr.wolke) return;
    const vx = FN.w / 2 / C.s, vy = FN.h / 2 / C.s, Z = 1500, S = 1300, dx = calm ? 0 : t * 16, dy = calm ? 0 : t * 6;
    c.globalAlpha = 0.12;
    for (let i = Math.floor((C.x - vx - dx - S) / Z); i <= Math.floor((C.x + vx - dx + S) / Z); i++)
      for (let j = Math.floor((C.y - vy - dy - S) / Z); j <= Math.floor((C.y + vy - dy + S) / Z); j++) {
        const z = frac(Math.sin(i * 12.9898 + j * 78.233) * 43758.5453),
          u = frac(z * 1000),
          s = S * (0.7 + z * 0.5),
          X = i * Z + u * 600 + dx,
          Y = j * Z + z * 600 + dy;
        c.drawImage(spr.wolke, X - s / 2, Y - s * 0.32, s, s * 0.64);
      }
    c.globalAlpha = 1;
  }
  /* Alles, was fest auf der Insel steht: unten der Boden, oben Bäume, Dächer und Türme */
  const blick = C => {
    const vx = FN.w / 2 / C.s + 120, vy = FN.h / 2 / C.s + 120;
    return (x, y, r = 0) => Math.abs(x - C.x) < vx + r && Math.abs(y - C.y) < vy + r;
  };
  function unten(c, C, vis, sicht) {
    const { g, t } = FN;
    const I = g.I,
      s = C.s,
      nah = s > 0.45,
      vx = FN.w / 2 / s + 120,
      vy = FN.h / 2 / s + 120,
      weit = Math.hypot(C.x, C.y) + Math.hypot(vx, vy);
    if (nah && weit > 2450) {
      c.strokeStyle = '#3d97f2';
      c.lineWidth = 5;
      c.beginPath();
      const st = 170;
      for (let x = Math.floor((C.x - vx) / st) * st; x < C.x + vx; x += st)
        for (let y = Math.floor((C.y - vy) / st) * st; y < C.y + vy; y += st) {
          const o = (((x * 7 + y * 13) % 90) + 90) % 90;
          if (x * x + y * y > 6e6) {
            c.moveTo(x + o, y + o * 0.6 + Math.sin(t + o) * 4);
            c.lineTo(x + o + 34, y + o * 0.6 - 8 + Math.sin(t + o) * 4);
          }
        }
      c.stroke();
    }
    const B = nah && spr.boden;
    if (weit > 2200) {
      c.fillStyle = '#2f9df5';
      c.fill(I.shallow);
      c.fillStyle = '#d6f4ff';
      c.fill(I.foam);
      c.fillStyle = '#ffe08a';
      c.fill(I.sand);
      if (B) {
        c.fillStyle = B[7];
        c.fill(I.sand);
      }
    }
    c.save();
    if (weit > 2200) c.clip(I.grass);
    I.sect.forEach(q => {
      c.fillStyle = BI[q.b].g;
      c.fill(q.p);
    });
    I.tri.forEach(q => {
      if (vis(q.x, q.y, q.s)) {
        c.fillStyle = q.c;
        c.fill(q.p);
      }
    });
    if (B)
      I.sect.forEach(q => {
        c.fillStyle = B[q.b];
        c.fill(q.p);
      });
    c.restore();
    if (!I.wegP) {
      I.wegP = new Path2D();
      I.roads.forEach(r => r.forEach((p, i) => (i ? I.wegP.lineTo(...p) : I.wegP.moveTo(...p))));
    }
    c.lineJoin = 'round';
    c.lineCap = 'round';
    for (const [b, k] of [[50, '#0000001f'], [45, '#cdb077'], [39, '#eed9a6']]) {
      c.strokeStyle = k;
      c.lineWidth = b;
      c.stroke(I.wegP);
    }
    if (B) {
      c.strokeStyle = B[6];
      c.lineWidth = 39;
      c.stroke(I.wegP);
      c.setLineDash([22, 34]);
      c.strokeStyle = '#dcc18a';
      c.lineWidth = 3;
      c.stroke(I.wegP);
      c.setLineDash([]);
    }
    c.lineJoin = 'miter';
    c.lineCap = 'butt';
    I.pads.forEach(p => {
      if (!vis(p.x, p.y, 200)) return;
      c.fillStyle = '#e3c98d';
      c.fill(p.p);
      if (B) {
        c.fillStyle = B[6];
        c.fill(p.p);
        c.strokeStyle = '#c9ad74';
        c.lineWidth = 3;
        c.stroke(p.p);
      }
    });
    I.hills.forEach(q => vis(q.x, q.y, q.R + 60) && terrain(c, q));
    I.lakes.forEach(q => vis(q.x, q.y, q.R) && lake(c, q));
    I.rivers.forEach(r => vis(r.cx, r.cy, r.cr) && fluss(c, r));
    I.bridges.forEach(b => vis(b.x, b.y, b.l) && bruecke(c, b));
    I.floor.forEach(q => vis(q.x, q.y, q.r) && stueck(c, q));
    if (nah) I.dec.forEach(([x, y, b, k]) => vis(x, y) && DEC[b](c, x, y, k));
    g.zone.forEach(z => warnung(c, z));
    I.chests.forEach(o => vis(o.x, o.y) && chest(c, o));
    if (nah) I.items.forEach(o => vis(o.x, o.y) && item(c, o));
    sicht.forEach(o => HOCH[o.t] || ding(c, o, nah));
  }
  function oben(c, C, vis, sicht) {
    sicht.forEach(o => HOCH[o.t] && ding(c, o, C.s > 0.45));
    sicht.forEach(o => o.t === 'mill' && blades(c, o));
    const { g, t } = FN;
    g.I.glow.forEach(([x, y, r]) => vis(x, y, r) && glow(c, spr.glow, x, y, r * (1 + Math.sin(t * 7 + x) * 0.05), 0.5));
  }
  const dinge = vis => FN.g.I.ob.filter(o => vis(o.x, o.y, o.w ? Math.max(o.w, o.h) / 2 : o.R || o.r));
  function draw(c) {
    const { g, w, h, fitS, stick, mouse } = FN;
    if (!g) return lobby(c);
    const C = g.cam,
      I = g.I,
      s = C.s,
      nah = s > 0.45,
      j = calm ? 0 : g.shake * g.shake * 13,
      vis = blick(C),
      fern = s < fitS * 1.7,
      sicht = fern ? [] : dinge(vis),
      stelle = (c, C) => {
        c.translate(w / 2, h / 2);
        c.scale(C.s, C.s);
        c.translate(-C.x, -C.y);
      };
    c.fillStyle = '#1273dd';
    c.fillRect(0, 0, w, h);
    /* Von ganz oben genügt ein fertiges Bild der Insel */
    if (fern) {
      const z = s / fitS;
      if (!FN.luft)
        FN.luft = layer(w, h, ST.dpr, c => {
          const C = { x: 0, y: 0, s: fitS }, v = blick(C), d = dinge(v);
          stelle(c, C);
          unten(c, C, v, d);
          oben(c, C, v, d);
        });
      c.drawImage(FN.luft, (w / 2) * (1 - z) - C.x * s, (h / 2) * (1 - z) - C.y * s, w * z, h * z);
    }
    c.save();
    c.translate(rnd(-j, j), rnd(-j, j));
    stelle(c, C);
    if (!fern) unten(c, C, vis, sicht);
    if (g.mode !== 'fly') g.men.forEach(e => !e.dead && !e.wait && !(e.air > 0) && vis(e.x, e.y) && figur(c, e));
    if (!fern) {
      oben(c, C, vis, sicht);
      if (nah) wolken(c, C);
    }
    c.lineCap = 'butt';
    g.bul.forEach(b => {
      if (b.gross) {
        glow(c, spr.gold, b.x, b.y, 26);
        disc(c, b.x, b.y, 8, '#fff6c0');
        return;
      }
      const v = Math.hypot(b.vx, b.vy), l = b.f ? 14 : b.k ? 44 : 30;
      c.beginPath();
      c.moveTo(b.x, b.y);
      c.lineTo(b.x - (b.vx / v) * l, b.y - (b.vy / v) * l);
      if (b.k) {
        c.strokeStyle = '#8d3dff';
        c.lineWidth = 9;
        c.stroke();
      }
      c.strokeStyle = b.c;
      c.lineWidth = b.f ? 3 : 4.5;
      c.stroke();
      c.strokeStyle = '#fff';
      c.lineWidth = 1.6;
      c.stroke();
    });
    g.fx.forEach(f => {
      const u = f.l / f.m;
      if (f.k === 'muz') {
        c.save();
        c.translate(f.x, f.y);
        c.rotate(f.a);
        poly(c, [[-4, -6], [16, 0], [-4, 6], [2, 0]], '#fff6b0');
        c.restore();
      } else if (f.k === 'ring') {
        c.globalAlpha = u;
        c.strokeStyle = f.c;
        c.lineWidth = 3 + 5 * u;
        c.beginPath();
        c.arc(f.x, f.y, f.s * (1 - u) + 10, 0, TAU);
        c.stroke();
        c.globalAlpha = 1;
      } else if (f.k === 'staub') {
        c.globalAlpha = u * 0.75;
        disc(c, f.x, f.y, f.s * (2 - u), f.c);
        c.globalAlpha = 1;
      } else if (f.k === 'blitz') {
        for (const [k, b] of [['#b04dff', 16], ['#f4e6ff', 6]]) {
          c.globalAlpha = u;
          c.strokeStyle = k;
          c.lineWidth = b;
          c.beginPath();
          c.moveTo(f.x + 60, f.y - 520);
          for (let i = 1; i < 7; i++)
            c.lineTo(
              f.x + 60 * (1 - i / 6) + Math.sin(f.s * 9 + i * 5) * 26 * (i < 6 ? 1 : 0),
              f.y - 520 + (i * 520) / 6
            );
          c.stroke();
        }
        c.globalAlpha = 1;
        glow(c, spr.aura, f.x, f.y, 120, u);
      } else {
        c.globalAlpha = clamp(u * 2, 0, 1);
        c.save();
        c.translate(f.x, f.y);
        c.rotate(f.a);
        c.fillStyle = f.c;
        c.fillRect(-5, -3, 10, 6);
        c.restore();
        c.globalAlpha = 1;
      }
    });
    /* Sturm */
    const Z = g.st,
      far = 7000;
    c.fillStyle = '#4a12c4';
    c.globalAlpha = 0.46;
    c.beginPath();
    c.rect(C.x - far, C.y - far, far * 2, far * 2);
    c.arc(Z.x, Z.y, Math.max(0, Z.r), 0, TAU, true);
    c.fill();
    c.globalAlpha = 1;
    c.strokeStyle = '#d9b3ff';
    c.lineWidth = 7 / Math.max(0.35, s);
    c.beginPath();
    c.arc(Z.x, Z.y, Math.max(0, Z.r), 0, TAU);
    c.stroke();
    if (Z.ph < STORM.length && g.mode !== 'fly') {
      c.strokeStyle = '#ffffffcc';
      c.setLineDash([26, 18]);
      c.lineWidth = 4;
      c.beginPath();
      c.arc(Z.nx, Z.ny, Math.max(6, Z.nr), 0, TAU);
      c.stroke();
      c.setLineDash([]);
    }
    for (const e of g.all) if (e.air > 0 && !e.wait && vis(e.x, e.y, 300)) schirm(c, e, s);
    if (g.plane && g.mode !== 'end') flieger(c, g.plane, s);
    c.textAlign = 'center';
    g.txt.forEach(x => {
      c.globalAlpha = clamp(x.l * 2, 0, 1);
      const n = typeof x.s === 'number';
      schrift(c, x.s, x.x, x.y, n ? (x.up ? 30 : 26) : 18, x.c);
      if (x.up) {
        const a = x.x + c.measureText(x.s).width / 2 + 12, y = x.y - 9;
        poly(c, [[a - 11, y + 8], [a, y - 12], [a + 11, y + 8]], '#0b1636');
        poly(c, [[a - 7, y + 5], [a, y - 7], [a + 7, y + 5]], '#ffe500');
      }
    });
    c.globalAlpha = 1;
    c.restore();
    if (spr.vign) c.drawImage(spr.vign, 0, 0, w, h);
    if (!nah && (g.mode === 'fly' || g.mode === 'fall')) {
      c.globalAlpha = clamp((0.45 - s) * 8, 0, 1);
      const k = w < 620 ? 11 : 15, [x, y] = [w / 2 - C.x * s, h / 2 - C.y * s], B = I.burg;
      namen(c, x, y, s, k);
      c.save();
      c.translate(x + B.x * s, y + B.y * s - 4);
      c.scale(k / 13, k / 13);
      poly(c, [[-13, 9], [-15, -7], [-6, 0], [0, -12], [6, 0], [15, -7], [13, 9]], '#14245e');
      poly(c, [[-10, 6], [-11, -3], [-5, 3], [0, -7], [5, 3], [11, -3], [10, 6]], '#ffd21f');
      c.restore();
      c.globalAlpha = 1;
    }
    wetter(c);
    if (g.red > 0) {
      c.strokeStyle = `rgba(255,45,70,${clamp(g.red * 2, 0, 0.7)})`;
      c.lineWidth = 18;
      c.strokeRect(0, 0, w, h);
    }
    if (g.big) {
      karte(c);
      return;
    }
    if (g.mode === 'run' && mouse.on && !ST.touch) {
      const W = g.p.w[g.p.i], r = W && WP[W.k].p ? 20 : 12;
      c.strokeStyle = '#fff';
      c.lineWidth = 3;
      c.beginPath();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        c.moveTo(mouse.x + dx * r * 0.55, mouse.y + dy * r * 0.55);
        c.lineTo(mouse.x + dx * (r + 6), mouse.y + dy * (r + 6));
      }
      c.stroke();
    }
    if (stick) {
      c.globalAlpha = 0.5;
      c.strokeStyle = '#fff';
      c.lineWidth = 3;
      c.beginPath();
      c.arc(stick.ox, stick.oy, 46, 0, TAU);
      c.stroke();
      const x = stick.x - stick.ox, y = stick.y - stick.oy, q = Math.max(1, Math.hypot(x, y) / 46);
      disc(c, stick.ox + x / q, stick.oy + y / q, 20, '#fff');
      c.globalAlpha = 1;
    }
  }
  return { draw };
})();
