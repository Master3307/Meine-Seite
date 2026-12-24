'use strict';
/* „Letzte Insel“: baut aus dem Zufall die Insel einer Runde. Gleiche Saat, gleiche Insel, im Browser und auf dem
   Server. Darum ändert schon eine vertauschte Zufallszahl alles danach. Läuft auch auf dem Server. */
FN.insel = (() => {
  const { BI, CELL } = FN.werte;
  const { path, polar, off, join, blob, merke, hill, BERG, FELS, huegel, nass, high, cell, NONE } = FN.gelaende;
  const { turn } = FN.bewegung;
  const { loot } = FN.beute;

  function island() {
    const p = [...Array(7)].map(() => rnd(0, 9)),
      rot = rnd(0, TAU),
      ord = [1, 2, 3, 4];
    for (let i = 3; i; i--) {
      const j = irnd(0, i);
      [ord[i], ord[j]] = [ord[j], ord[i]];
    }
    const cr = a => 2850 + 210 * Math.sin(a * 2 + p[0]) + 135 * Math.sin(a * 3 + p[1]) + 80 * Math.sin(a * 5 + p[2]),
      cw = a => 1225 + 100 * Math.sin(a * 3 + p[3]) + 57 * Math.sin(a * 5 + p[4]),
      wob = r => 0.12 * Math.sin(r / 485 + p[5]) + 0.05 * Math.sin(r / 214 + p[6]);
    const ring = (n, f, j = 0) =>
      path(
        [...Array(n)].map((_, i) => {
          const a = (i / n) * TAU, [x, y] = polar(a, cr(a) * f);
          return [x + rnd(-j, j), y + rnd(-j, j)];
        })
      );
    const I = {
      cr,
      shallow: ring(60, 1.06),
      foam: ring(60, 1.02),
      sand: ring(60, 1),
      grass: ring(70, 0.93, 18),
      sect: [],
      tri: [],
      hills: [],
      lakes: [],
      rivers: [],
      bridges: [],
      poi: [],
      roads: [],
      pads: [],
      floor: [],
      glow: [],
      ob: [],
      chests: [],
      items: [],
      dec: [],
      cell: new Map(),
      hc: new Map(),
      wc: new Map(),
      bio: (x, y) => {
        const r = Math.hypot(x, y), a = Math.atan2(y, x);
        return r < cw(a) ? 0 : ord[Math.floor(((((a - rot - wob(r)) % TAU) + TAU) % TAU) / (TAU / 4)) % 4];
      },
    };
    const line = k => {
      const r = [];
      for (let d = 0; d <= 3700; d += 150) r.push(polar(rot + (k * TAU) / 4 + wob(d), d));
      return r;
    };
    ord.forEach((b, k) =>
      I.sect.push({
        b,
        p: path([
          ...line(k),
          ...[1, 2, 3].map(i => polar(rot + wob(3700) + ((k + i / 4) * TAU) / 4, 4200)),
          ...line(k + 1).reverse(),
        ]),
      })
    );
    I.sect.push({
      b: 0,
      p: path([...Array(40)].map((_, i) => polar((i / 40) * TAU, cw((i / 40) * TAU) + rnd(-26, 26)))),
    });
    for (let i = 0; i < 680; i++) {
      const a = rnd(0, TAU),
        [x, y] = polar(a, Math.sqrt(Math.random()) * cr(a) * 0.94),
        s = rnd(80, 240),
        b = rnd(0, TAU);
      I.tri.push({ x, y, s, c: BI[I.bio(x, y)].f[i % 2], p: path([0, 1, 2].map(k => off(x, y, b + k * 2.1, s))) });
    }

    const add = o => (I.ob.push(o), join(I, o), o),
      kiste = (x, y, o) => I.chests.push({ x, y, p: 0, ...o }),
      ort = (n, x, y, R, b, o) => I.poi.push({ n, x, y, R, b, ...o }),
      boden = (x, y, r, art, o) => I.floor.push({ x, y, r, art, ...o }); // gemalt wird es in stueck
    const box = (s, x, y, w, h, c = 0) => add({ t: 'box', s, x, y, w, h, c, r: Math.max(w, h) / 2 }),
      haus = (x, y, w, h, st, c) => add({ t: 'house', st, x, y, w, h, c, r: 60 }),
      rund = (t, x, y, r, o) => add({ t, x, y, r, ...o });
    const lava = (x, y, r) => {
      rund('lava', x, y, r, { low: 1, p: path(blob(0, 0, r * 1.08, 11, 0.06)) });
      I.glow.push([x, y, r * 3.4]);
    };
    const A0 = rot + TAU / 8 - 0.28 + wob(1750),
      spot = (a, r, R) => polar(a, Math.min(r, cr(a) * 0.93 - R - 20));
    /* See mit Ufer, wahlweise mit Insel in der Mitte und Steg */
    const see = (x, y, R, o = {}) => {
      const pts = blob(x, y, R * 0.89, 16, 0.09),
        q = {
          x, y, R: R * 1.12, pts, path: path(pts), isle: o.isle || 0,
          land: o.isle ? path(blob(x, y, o.isle, 9, 0.06)) : null, eis: o.eis,
        };
      if (o.steg != null) {
        const a = o.steg,
          c = Math.cos(a),
          s = Math.sin(a),
          f = (u, v) => [x - c * u - s * v, y - s * u + c * v],
          d = [
            f(R * 1.04, 15), f(R * 1.04, -15), f(o.isle ? o.isle + 46 : R * 0.5, -15),
            f(o.isle ? o.isle + 46 : R * 0.5, 15),
          ];
        q.dock = d;
        q.wood = path(d);
        merke(I.wc, x, y, R * 1.2, { dry: d });
      }
      I.lakes.push(q);
      if (!o.eis) merke(I.wc, x, y, R * 1.15, q);
      return q;
    };

    /* Mitte: Stadt, See und Hof */
    ort('Krumme Kreuzung', 0, 0, 440, 0);
    I.pads.push({ x: 0, y: 0, p: path(blob(0, 0, 124, 9)) });
    rund('well', 0, 0, 34, { low: 1 });
    for (let k = 0; k < 4; k++) {
      const m = A0 + ((k + 0.5) * TAU) / 4;
      [[182, 0], [320, -0.4], [320, 0.4]].forEach(([r, d], i) =>
        haus(...polar(m + d, r), irnd(92, 120), irnd(78, 96), 'haus', (i + k) % 4)
      );
      if (k < 3) kiste(...polar(m, 270));
    }
    {
      const a = A0 + TAU / 8, [x, y] = polar(a, 912);
      see(x, y, 200, { isle: 46, steg: a });
      ort('Spiegelsee', x, y, 250, 0);
      kiste(x, y);
    }
    {
      const [x, y] = polar(A0 + TAU / 8 + Math.PI, 912);
      ort('Mühlenhof', x, y, 250, 0);
      for (const [u, v, korn] of [[-82, 96, false], [92, 62, true]]) boden(x + u, y + v, 110, 'acker', { korn });
      rund('mill', x - 96, y - 62, 36);
      haus(x + 72, y - 92, 132, 88, 'holz', 7);
      [[-8, -40], [24, -26], [-14, 4], [176, -30], [-182, 40]].forEach(([u, v]) => box('heu', x + u, y + v, 38, 28));
      kiste(x + 40, y + 18);
      kiste(x - 20, y + 168);
    }

    /* Große Berge: Stufen übereinander, jede mit einer Rampe. Wer oben steht, schießt über alles hinweg. */
    const berg = (x, y, R, n, b, name, o = {}) => {
      const a0 = o.a != null ? o.a : rnd(0, TAU), st = [], d = Math.min(115, (R - 150) / Math.max(1, n - 1));
      let cx = x, cy = y;
      for (let i = 0; i < n; i++) {
        const r = R - i * d,
          j = i ? d * 0.12 : 0,
          [u, v] = i ? off(cx, cy, rnd(0, TAU), j) : [x, y],
          q = hill(u, v, r, 1, b, i === 0 && o.zwei ? [a0, a0 + 2.6] : [a0 + i * 2.25], {
            n: i ? 14 : 16, j: 0.04, rw: i ? 48 : 58, rl: i ? Math.max(60, d - 24) : 92,
            pal: BERG[b][Math.min(3, Math.round((i * 3) / Math.max(1, n - 1)))], cl: FELS[b], st: i + 1,
          });
        cx = u;
        cy = v;
        st.push(huegel(I, q));
      }
      if (name) ort(name, x, y, R + 50, b, { berg: n });
      return st;
    };

    /* Königsburg: Mauern mit Tor und Bresche, Türme, Thron. (gx, gy) zeigt zum Tor. */
    const burg = (x, y, gx, gy) => {
      const U = 236,
        V = 206,
        W = (u, v) => [x - gy * u + gx * v, y + gx * u + gy * v],
        mauer = (u, v, a, b) => box('burg', ...W(u, v), gx ? b : a, gx ? a : b),
        hof = path([W(-U, -V), W(U, -V), W(U, V), W(-U, V)]),
        hg = hill(x, y, 405, 1, 4, [Math.atan2(gy, gx)], { rw: 72, rl: 112, n: 14 });
      ort('Königsburg', x, y, 440, 4);
      huegel(I, hg);
      const kante = k => path([W(k * 30, -V + 70), W(k * 25, -V + 70), W(k * 25, V + 96), W(k * 30, V + 96)]);
      boden(x, y, 440, 'burghof', {
        hof, W, teppich: path([W(-30, -V + 70), W(30, -V + 70), W(30, V + 96), W(-30, V + 96)]),
        kanten: [kante(1), kante(-1)],
      });
      mauer(0, -V, 2 * U, 26);
      mauer(U, 0, 26, 2 * V);
      mauer(-U, -123, 26, 166);
      mauer(-U, 128, 26, 156);
      for (const k of [-1, 1]) {
        mauer(k * 153, V, 166, 26);
        rund('tower', ...W(k * U, -V), 38);
        rund('tower', ...W(k * U, V), 38);
        rund('tower', ...W(k * 78, V), 25);
        rund('pfeiler', ...W(k * 106, -44), 15);
        rund('pfeiler', ...W(k * 106, 84), 15);
        I.glow.push([...W(k * 100, V + 26), 150], [...W(k * (U - 26), -V + 30), 190]);
      }
      box('thron', ...W(0, -V + 44), 54, 42);
      kiste(...W(-U + 66, -V + 64), { king: 1, lock: 1, burg: 1 });
      kiste(...W(U - 60, -V + 62), { burg: 1 });
      kiste(...W(U - 58, V - 62), { burg: 1 });
      const [a, b] = W(0, -V + 124);
      I.burg = {
        x, y, R: 405, home: { x: a, y: b, a: Math.atan2(gy, gx) }, fuss: hg.ramps[0].foot,
        post: [W(-64, V + 46), W(64, V + 46), W(-128, 20), W(128, 20)],
      };
    };

    /* Je Biom ein großer, ein kleiner und ein dritter Ort, mit der Mitte durch Straßen verbunden */
    /* Erst alle Plätze festlegen, dann bauen: so stoßen kleinere Orte nie an größere */
    const BR = [0, 570, 400, 350, 440],
      ZR = [0, 250, 240, 230, 380],
      belegt = [{ x: 0, y: 0, R: 440 }, ...I.poi.slice(1).map(q => ({ x: q.x, y: q.y, R: q.R }))];
    const plan = ord.map((b, k) => {
      const a = A0 + (k * TAU) / 4, big = spot(a, 1900, BR[b] - 30), zw = spot(a + 0.7, 2250, ZR[b]);
      belegt.push({ x: big[0], y: big[1], R: BR[b] }, { x: zw[0], y: zw[1], R: ZR[b] });
      return { b, a, big, zw };
    });
    const passt = (x, y, R, b) =>
      Math.hypot(x, y) < cr(Math.atan2(y, x)) * 0.93 - R * 0.5 &&
      I.bio(x, y) === b &&
      [0, 1, 2, 3, 4, 5].every(i => I.bio(...off(x, y, (i * TAU) / 6, R * 0.75)) === b) &&
      belegt.every(q => Math.hypot(q.x - x, q.y - y) > q.R + R + 30);
    const suche = (b, R, ka) => {
      for (const [x, y] of ka)
        if (passt(x, y, R, b)) {
          belegt.push({ x, y, R });
          return [x, y];
        }
      return null;
    };
    plan.forEach(P => {
      const { a, b } = P;
      P.dr = suche(
        b,
        240,
        [[0.68, 1580], [0.5, 1500], [0.85, 1640], [0.38, 1450], [1, 1700], [0.6, 1800], [0.3, 1700]].map(([d, r]) =>
          polar(a + d, r)
        )
      );
    });
    const kuesten = [];
    plan
      .filter(P => P.b !== 4)
      .slice(0, 2)
      .forEach((P, i) => {
        const R = i ? 250 : 230,
          ka = [0.33, 0.15, 0.5, 0, 0.62, -0.12].map(d => {
            const w = P.a + d;
            return polar(w, cr(w) * 0.9 - (i ? 150 : 90));
          }),
          o = suche(P.b, R, ka);
        if (o) kuesten.push([Math.atan2(o[1], o[0]), P.b, o]);
      });
    plan.forEach(({ b, a, big: [x, y], zw: [u, v], dr }) => {
      const knick = polar(a + rnd(-0.05, 0.05), 1050),
        [m, n] = dr || [0, 0],
        zu = Math.atan2(-y, -x),
        zv = Math.atan2(knick[1] - v, knick[0] - u),
        zm = Math.atan2(knick[1] - n, knick[0] - m);
      let tor = [x, y], tor2 = [u, v], tor3 = [m, n];
      if (b === 1) {
        const st = berg(x, y, 520, 4, 1, 'Gletschergipfel', { a: zu, zwei: 1 });
        tor = st[0].ramps[0].foot;
        kiste(st[3].x, st[3].y);
        kiste(...off(st[1].x, st[1].y, zu + 1.05, 345));
        kiste(...off(st[1].x, st[1].y, zu - 1, 345));
        haus(...off(st[1].x, st[1].y, zu - 1.9, 345), 86, 70, 'schnee', 4);
        ort('Frostdorf', u, v, 250, 1);
        boden(u, v, 70, 'eis', { p: path(blob(u, v, 66, 9)) });
        for (let i = 0; i < 4; i++)
          haus(...off(u, v, zv + ((i + 0.5) * TAU) / 4, 146), irnd(84, 106), irnd(72, 88), 'schnee', 4);
        rund('mann', ...off(u, v, zv + 1.57, 104), 15);
        rund('mann', ...off(u, v, zv + 4.4, 104), 15);
        kiste(u, v);
        kiste(...off(u, v, zv + Math.PI, 160));
        /* Eissee: gefroren, man läuft darüber */
        if (dr) {
          const q = see(m, n, 170, { eis: 1 });
          ort('Eissee', m, n, 230, 1);
          for (let i = 0; i < 3; i++) box('zelt', ...off(m, n, zm + 1 + i * 2.1, 74), 46, 36, 1);
          rund('mann', ...off(m, n, zm + Math.PI, 206), 15);
          kiste(m, n);
          kiste(...off(m, n, zm, 210));
          q.loch = [0, 1, 2].map(i => off(m, n, zm + 2.1 + i * 2.1, 40));
        }
      } else if (b === 2) {
        const q = zu + Math.PI / 2;
        ort('Kaktus-Canyon', x, y, 400, 2);
        huegel(I, hill(x, y, 150, -1, 2, [q, q + Math.PI, zu], { sx: 2.3, rot: q, rw: 46 }));
        huegel(I, hill(...off(x, y, zu + Math.PI, 300), 96, 1, 2, [zu + Math.PI]));
        huegel(I, hill(...off(x, y, zu + 0.75, 350), 82, 1, 2, [zu + 0.75]));
        kiste(...off(x, y, q, 190));
        kiste(...off(x, y, q, -190));
        kiste(...off(x, y, zu + Math.PI, 300));
        rund('rock', ...off(x, y, q, 90), 21, { k: 3, a: 1 });
        rund('rock', ...off(x, y, q, -94), 24, { k: 3, a: 4 });
        tor = off(x, y, zu, 182);
        ort('Staubdepot', u, v, 240, 2);
        [
          [-120, -80, 110, 44, 0], [-120, 12, 110, 44, 1], [24, -100, 44, 110, 2], [122, -42, 44, 110, 3],
          [0, 104, 110, 44, 1], [134, 92, 62, 44, 0],
        ].forEach(([i, j, W, h, c]) => box('cont', u + i, v + j, W, h, c));
        haus(u - 18, v + 22, 82, 70, 'lehm', 5);
        box('kiste', u + 64, v + 52, 26, 26);
        box('kiste', u - 60, v - 46, 24, 24);
        kiste(u + 68, v - 14);
        kiste(u - 118, v + 72);
        kiste(u - 26, v - 74);
        /* Oase: Wasser, Palmen, Zelte */
        if (dr) {
          see(m, n, 118);
          ort('Oase', m, n, 240, 2);
          for (let i = 0; i < 7; i++) {
            const [x2, y2] = off(m, n, (i / 7) * TAU + 0.3, rnd(150, 185));
            add({ t: 'tree', x: x2, y: y2, r: 12, R: rnd(40, 50), hp: 3, k: 12, a: rnd(0, TAU) });
          }
          box('zelt', ...off(m, n, zm, 214), 68, 50, 3);
          box('zelt', ...off(m, n, zm + 2.4, 214), 68, 50, 0);
          kiste(...off(m, n, zm + 1.2, 206));
          kiste(...off(m, n, zm - 1.2, 206));
        }
      } else if (b === 3) {
        ort('Sägewerk', x, y, 350, 3);
        I.pads.push({ x, y, p: path(blob(x, y, 172, 10)) });
        haus(...off(x, y, zu + Math.PI, 212), 130, 92, 'holz', 6);
        haus(...off(x, y, zu + 1.5, 224), 102, 84, 'holz', 6);
        haus(...off(x, y, zu - 1.5, 224), 102, 84, 'holz', 6);
        for (let i = 0; i < 4; i++) {
          const z = i % 2;
          box('holz', ...off(x, y, zu + ((i + 0.5) * TAU) / 4, 112), z ? 34 : 96, z ? 96 : 34);
        }
        kiste(x, y);
        kiste(...off(x, y, zu + 2.35, 228));
        kiste(...off(x, y, zu - 2.35, 228));
        ort('Laublager', u, v, 230, 3);
        rund('fire', u, v, 13, { low: 1 });
        I.glow.push([u, v, 170]);
        for (let i = 0; i < 4; i++) box('zelt', ...off(u, v, zv + 0.95 + i * 1.48, 124), 68, 50, i);
        kiste(...off(u, v, zv + Math.PI, 58));
        kiste(...off(u, v, zv + 0.2, 160));
        box('kiste', ...off(u, v, zv - 0.5, 150), 26, 26);
        /* Kürbishof: Felder, Scheune, Heu */
        if (dr) {
          ort('Kürbishof', m, n, 240, 3);
          for (const [i, j] of [[-80, -60], [70, -70], [-60, 90]]) boden(m + i, n + j, 90, 'kuerbisse');
          haus(m + 92, n + 60, 118, 84, 'holz', 7);
          box('heu', m - 2, n - 4, 38, 28);
          box('heu', m + 30, n + 18, 38, 28);
          kiste(m + 10, n - 110);
          kiste(m - 130, n + 20);
        }
      } else {
        const q = Math.abs(x) > Math.abs(y);
        burg(x, y, q ? -Math.sign(x) : 0, q ? 0 : -Math.sign(y) || 1);
        tor = I.burg.fuss;
        const st = berg(u, v, 330, 3, 4, 'Glutkrater', { a: zv });
        tor2 = st[0].ramps[0].foot;
        lava(st[2].x, st[2].y, 62);
        kiste(...off(u, v, zv + 1.3, 200));
        kiste(...off(u, v, zv - 1.4, 200));
        /* Ascheweiler: Lehmhäuser zwischen Lavatümpeln */
        if (dr) {
          ort('Ascheweiler', m, n, 240, 4);
          for (let i = 0; i < 4; i++)
            haus(...off(m, n, zm + ((i + 0.5) * TAU) / 4, 128), irnd(80, 96), irnd(70, 82), 'lehm', 5);
          lava(...off(m, n, zm + Math.PI, 40), 30);
          kiste(m, n);
          kiste(...off(m, n, zm, 190));
        }
      }
      I.roads.push([[0, 0], knick, tor], [knick, tor2]);
      if (dr) I.roads.push([knick, tor3]);
    });

    /* Küste: Leuchtturm und Hafen */
    kuesten.forEach(([a, b, [x, y]], i) => {
      const aus = a, [s, t2] = off(x, y, a, -230);
      if (i === 0) {
        ort('Leuchtturm', x, y, 230, b);
        rund('leucht', x, y, 34);
        I.glow.push([x, y, 120]);
        haus(...off(x, y, aus + 2.1, 120), 88, 70, b === 1 ? 'schnee' : 'haus', b === 1 ? 4 : 1);
        box('kiste', ...off(x, y, aus - 1.8, 96), 26, 26);
        kiste(...off(x, y, aus + Math.PI, 120));
        kiste(...off(x, y, aus - 2.6, 150));
      } else {
        ort('Hafen', x, y, 250, b);
        const c = Math.cos(aus),
          q = Math.sin(aus),
          W = (u, v) => [x + c * u - q * v, y + q * u + c * v];
        for (const v of [-90, 10, 110]) boden(x, y, 420, 'steg', { v, W });
        [[-120, -80, 0], [-120, -30, 1], [-60, -110, 2], [-30, 90, 3], [-120, 70, 1]].forEach(([u, v, k]) =>
          box('cont', ...W(u, v), k % 2 ? 110 : 44, k % 2 ? 44 : 110, k)
        );
        haus(...W(-200, 10), 126, 90, 'holz', 3);
        kiste(...W(-40, 0));
        kiste(...W(-150, 140));
        box('kiste', ...W(-10, -60), 26, 26);
      }
      I.roads.push([polar(a, 1050), [s, t2]]);
    });

    /* Wildnis: Hilfen für freie Plätze */
    const weg = (x, y) => {
      let d = 1e9;
      for (const r of I.roads)
        for (let i = 1; i < r.length; i++) {
          const [a, b] = r[i - 1],
            [c, e] = r[i],
            u = clamp(((x - a) * (c - a) + (y - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2 || 1), 0, 1);
          d = Math.min(d, Math.hypot(a + (c - a) * u - x, b + (e - b) * u - y));
        }
      return d;
    };
    const weit = (x, y, r) => I.poi.every(q => Math.hypot(q.x - x, q.y - y) > q.R + r),
      wo = f => {
        const a = rnd(0, TAU);
        return polar(a, Math.sqrt(Math.random()) * cr(a) * f);
      },
      land = (x, y, r) => Math.hypot(x, y) < cr(Math.atan2(y, x)) * 0.93 - r;
    const trocken = (x, y, r) => {
      if (nass(I, x, y)) return false;
      for (let i = 0; i < 8; i++) if (nass(I, ...off(x, y, (i * TAU) / 8, r))) return false;
      return true;
    };
    const flat = (x, y, r) => {
      const z = high(I, x, y);
      if (z % 1) return false;
      for (let i = 0; i < 8; i++) if (high(I, ...off(x, y, (i * TAU) / 8, r)) !== z) return false;
      return (
        trocken(x, y, r) &&
        I.lakes.every(q => Math.hypot(q.x - x, q.y - y) > q.R + r) &&
        I.hills.every(q =>
          q.ramps.every(
            p =>
              Math.hypot(p.foot[0] - x, p.foot[1] - y) > r + 30 &&
              Math.hypot(p.x - p.nx * 18 - x, p.y - p.ny * 18 - y) > r + 30
          )
        )
      );
    };
    const free = (x, y, r) => {
      const i0 = Math.floor(x / CELL), j0 = Math.floor(y / CELL);
      for (let i = i0 - 1; i <= i0 + 1; i++)
        for (let j = j0 - 1; j <= j0 + 1; j++)
          for (const o of I.cell.get(cell(i, j)) || NONE)
            if (Math.hypot(o.x - x, o.y - y) <= r + (o.w ? Math.max(o.w, o.h) * 0.72 : o.r + 8)) return false;
      return I.chests.every(c => Math.hypot(c.x - x, c.y - y) > r + 18);
    };
    const fern = (x, y, R, a = 90, b = 80) =>
      land(x, y, R + 140) &&
      weit(x, y, R + a) &&
      weg(x, y) > R + b &&
      I.hills.every(q => Math.hypot(q.x - x, q.y - y) > q.R + R + 140) &&
      I.lakes.every(q => Math.hypot(q.x - x, q.y - y) > q.R + R + 120);

    /* Zwei freie Berge, dazu zwei Seen in der Wildnis */
    for (const [name, R, n] of [['Donnerspitze', 420, 4], ['Wolkenhorn', 350, 3]])
      for (let i = 0; i < 2500; i++) {
        const [x, y] = wo(0.82);
        if (Math.hypot(x, y) > 900 && fern(x, y, R, 20, 30)) {
          berg(x, y, R, n, I.bio(x, y), name);
          break;
        }
      }
    for (let i = 0, n = 0; i < 600 && n < 2; i++) {
      const [x, y] = wo(0.8), R = rnd(140, 210);
      if (Math.hypot(x, y) > 900 && fern(x, y, R)) {
        see(x, y, R, Math.random() < 0.5 ? { isle: R * 0.25 } : {});
        kiste(...off(x, y, rnd(0, TAU), R * 1.25));
        n++;
      }
    }

    /* Flüsse: vom Fuß eines Bergs oder aus einem See bis ins Meer, an Straßen mit Brücke */
    const flussFrei = (x, y, q0) =>
      I.poi.every(q => q === q0 || Math.hypot(q.x - x, q.y - y) > q.R + 70) &&
      I.hills.every(
        q => (q.st && q0 && q0.n && Math.hypot(q.x - q0.x, q.y - q0.y) < 5) || Math.hypot(q.x - x, q.y - y) > q.R + 80
      ) &&
      I.rivers.every(r => r.pts.every(([u, v]) => Math.hypot(u - x, v - y) > 420)) &&
      I.lakes.every(l => l === q0 || Math.hypot(l.x - x, l.y - y) > l.R + 90);
    const quellen = [...I.poi.filter(q => q.berg), ...I.lakes.filter(l => !l.eis)].sort(
      (a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y)
    );
    for (const q0 of quellen) {
      if (I.rivers.length >= 3) break;
      for (let v = 0; v < 14; v++) {
        const a = Math.atan2(q0.y, q0.x) + rnd(-0.9, 0.9),
          [x0, y0] = off(q0.x, q0.y, a, q0.R * (q0.berg ? 1 : 0.8)),
          pts = [[x0, y0]];
        let x = x0, y = y0, d = a, ph = rnd(0, TAU), ok = false;
        for (let i = 0; i < 60; i++) {
          const w = Math.atan2(y, x);
          d = turn(d, w + Math.sin(i * 0.45 + ph) * 0.7, 0.3);
          x += Math.cos(d) * 88;
          y += Math.sin(d) * 88;
          pts.push([x, y]);
          if (Math.hypot(x, y) > cr(w) * 1.05) {
            ok = true;
            break;
          }
          if (i > 1 && !flussFrei(x, y, q0)) break;
        }
        if (!ok) continue;
        const N = pts.length,
          ws = pts.map((_, i) => lerp(54, 104, i / (N - 1))),
          L = [],
          R = [],
          L2 = [],
          R2 = [];
        pts.forEach(([x, y], i) => {
          const A = pts[Math.max(0, i - 1)],
            B = pts[Math.min(N - 1, i + 1)],
            o = Math.atan2(B[1] - A[1], B[0] - A[0]) + Math.PI / 2,
            h = ws[i] / 2;
          L.push(off(x, y, o, h));
          R.push(off(x, y, o, -h));
          L2.push(off(x, y, o, h + 15));
          R2.push(off(x, y, o, -h - 15));
        });
        const cx = pts.reduce((s, p) => s + p[0], 0) / N,
          cy = pts.reduce((s, p) => s + p[1], 0) / N,
          r = {
            pts,
            ws,
            path: path([...L, ...R.reverse()]),
            ufer: path([...L2, ...R2.reverse()]),
            q: q0,
            cx,
            cy,
            cr: Math.max(...pts.map(([x, y]) => Math.hypot(x - cx, y - cy))) + 70,
          };
        I.rivers.push(r);
        for (let i = 1; i < N; i++) {
          const s = { a: pts[i - 1], b: pts[i], hw: Math.max(ws[i - 1], ws[i]) / 2 };
          merke(I.wc, (s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2, 44 + s.hw + 30, s);
        }
        /* Brücken, wo eine Straße den Fluss kreuzt */
        for (const st of I.roads)
          for (let j = 1; j < st.length; j++)
            for (let i = 1; i < N; i++) {
              const [a, b] = st[j - 1],
                [c, e] = st[j],
                [p1, q1] = pts[i - 1],
                [p2, q2] = pts[i],
                D = (c - a) * (q2 - q1) - (e - b) * (p2 - p1);
              if (Math.abs(D) < 1e-9) continue;
              const u = ((p1 - a) * (q2 - q1) - (q1 - b) * (p2 - p1)) / D,
                v = ((p1 - a) * (e - b) - (q1 - b) * (c - a)) / D;
              if (u < 0 || u > 1 || v < 0 || v > 1) continue;
              const X = a + (c - a) * u,
                Y = b + (e - b) * u,
                o = Math.atan2(e - b, c - a),
                l = ws[i] / 2 + 40,
                W = (s, t) => [X + Math.cos(o) * s - Math.sin(o) * t, Y + Math.sin(o) * s + Math.cos(o) * t],
                d = [W(-l, -28), W(l, -28), W(l, 28), W(-l, 28)];
              I.bridges.push({ x: X, y: Y, a: o, l, pts: d, path: path(d) });
              merke(I.wc, X, Y, l + 30, { dry: d });
            }
        break;
      }
    }

    /* Truhen, über die ein Fluss läuft, rücken ans Ufer */
    for (const c of I.chests)
      if (nass(I, c.x, c.y))
        for (let i = 0; i < 40; i++) {
          const [x, y] = off(c.x, c.y, i * 2.4, 50 + i * 9);
          if (trocken(x, y, 26) && high(I, x, y) % 1 === 0) {
            c.x = x;
            c.y = y;
            break;
          }
        }
    /* Wildnis dazwischen: Hügel, Senken, einzelne Häuser, Lavatümpel, Bäume, Steine, Truhen */
    const amFluss = (x, y, r) =>
      I.rivers.some(f => f.pts.some(([u, v], i) => Math.hypot(u - x, v - y) < r + f.ws[i] / 2 + 30));
    for (let i = 0, n = 0; i < 1400 && n < 40; i++) {
      const [x, y] = wo(0.84), R = rnd(82, 170);
      if (
        land(x, y, R + 112) &&
        weit(x, y, R + 60) &&
        weg(x, y) > R + 62 &&
        !amFluss(x, y, R + 60) &&
        I.lakes.every(q => Math.hypot(q.x - x, q.y - y) > q.R + R + 60) &&
        I.hills.every(q => Math.hypot(q.x - x, q.y - y) > q.R + R + 118)
      ) {
        const a = rnd(0, TAU);
        huegel(I, hill(x, y, R, n % 4 === 3 ? -1 : 1, I.bio(x, y), R > 112 ? [a, a + rnd(2.2, 4)] : [a]));
        if (Math.random() < 0.6) kiste(x, y);
        n++;
      }
    }
    for (let i = 0, n = 0; i < 1400 && n < 26; i++) {
      const [x, y] = wo(0.86), b = I.bio(x, y);
      if (b !== 4 && land(x, y, 70) && weit(x, y, 70) && weg(x, y) > 88 && flat(x, y, 84) && free(x, y, 82)) {
        haus(x, y, irnd(84, 112), irnd(72, 92), ['haus', 'schnee', 'lehm', 'holz'][b], [irnd(0, 3), 4, 5, 6][b]);
        if (Math.random() < 0.55) kiste(x, y + 78);
        n++;
      }
    }
    for (let i = 0, n = 0; i < 1400 && n < 10; i++) {
      const [x, y] = wo(0.88), r = rnd(26, 52);
      if (
        I.bio(x, y) === 4 &&
        land(x, y, r + 20) &&
        weit(x, y, r + 30) &&
        weg(x, y) > r + 70 &&
        flat(x, y, r + 26) &&
        free(x, y, r + 30)
      ) {
        lava(x, y, r);
        n++;
      }
    }
    /* Bäume: auf gleicher Fläche ein Viertel weniger als früher, damit Kämpfe nicht ständig an Ästen hängen */
    BI.forEach((B, b) => {
      for (let i = 0, n = 0; i < 7000 && n < B.nt; i++) {
        const [x, y] = wo(0.9);
        if (
          I.bio(x, y) === b &&
          land(x, y, 14) &&
          weit(x, y, -72) &&
          weg(x, y) > 40 &&
          free(x, y, 42) &&
          flat(x, y, 24)
        ) {
          const k = pick(B.tree);
          add({
            t: 'tree', x, y, r: k === 5 || k === 6 ? 12 : 13, R: k === 5 || k === 6 ? rnd(30, 40) : rnd(34, 50), hp: 3,
            k, a: rnd(0, TAU),
          });
          n++;
        }
      }
      for (let i = 0, n = 0; i < 2600 && n < 26; i++) {
        const [x, y] = wo(0.93);
        if (I.bio(x, y) === b && weit(x, y, -40) && weg(x, y) > 54 && free(x, y, 42) && flat(x, y, 34)) {
          rund('rock', x, y, rnd(19, 32), { k: pick(B.st), a: rnd(0, TAU) });
          n++;
        }
      }
    });
    for (let i = 0; i < 3000 && I.chests.length < 104; i++) {
      const [x, y] = wo(0.86);
      if (free(x, y, 36) && flat(x, y, 26) && I.chests.every(c => Math.hypot(c.x - x, c.y - y) > 270)) kiste(x, y);
    }
    for (const q of I.poi)
      if (q.n !== 'Königsburg')
        for (let i = 0, n = 0; i < 60 && n < 3; i++) {
          const [x, y] = off(q.x, q.y, rnd(0, TAU), rnd(40, q.R * 0.8));
          if (free(x, y, 20) && flat(x, y, 18)) {
            I.items.push({ x, y, z: 0, ...[{ k: 'w', w: loot(0, 1) }, { k: 'sh' }, { k: 'wd' }][n] });
            n++;
          }
        }
    for (let i = 0; i < 1150; i++) {
      const [x, y] = wo(0.9);
      if (weg(x, y) > 30 && flat(x, y, 10) && Math.hypot(x - I.burg.x, y - I.burg.y) > 345)
        I.dec.push([x, y, I.bio(x, y), i % 5]);
    }
    return I;
  }
  /* Gleiche Zahl, gleiche Insel: So bauen Server und Browser dieselbe Karte. quer ist die Quersumme zum Vergleichen. */
  function saat(n, f) {
    const alt = Math.random;
    Math.random = zufall(n);
    try {
      return f();
    } finally {
      Math.random = alt;
    }
  }
  const quer = I => {
    let s = 0;
    for (const l of [I.ob, I.chests, I.items])
      for (const o of l) s = (Math.imul(s, 31) + Math.round(o.x) * 7 + Math.round(o.y)) | 0;
    return s;
  };
  return { island, saat, quer };
})();
