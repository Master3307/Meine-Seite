'use strict';
/* „Letzte Insel“: die Computer-Mitspieler. Was sie sich vornehmen, wohin sie gehen, worauf sie zielen.
   Läuft auch auf dem Server. */
FN.ki = (() => {
  const { WP, LV, KRIECH } = FN.werte;
  const { off, inside } = FN.gelaende;
  const { fuehrer, freund, helfbar, steht } = FN.leute;
  const { turn } = FN.bewegung;
  const { loot } = FN.beute;
  const { bruch, shoot } = FN.schuss;

  /* Zielen mit Vorhalt */
  const zielen = (e, tg, v, err, k, dt) => {
    const d = dist(e, tg), l = (d / v) * 0.6;
    e.a = turn(e.a, Math.atan2(tg.y - e.y + (tg.vy || 0) * l, tg.x - e.x + (tg.vx || 0) * l) + err, dt * k);
    FN.g.raum.neige(e, tg, d, l, err, dt * k);
  };
  /* Gegner: looten, herumziehen, kämpfen, vor dem Sturm weglaufen. Wachen (mit post) bleiben an ihrem Platz. */
  function bot(e, dt) {
    const { g } = FN;
    const b = e.b, s = g.st, W = e.w[e.i], K = W && WP[W.k], P = e.post, B = g.I.burg;
    b.tk -= dt;
    b.wc -= dt;
    b.st -= dt;
    b.auf -= dt;
    e.hilft = null;
    if (e.down) {
      kriechen(e, dt);
      return;
    }
    if (!P) {
      if ((e.rdy -= dt) <= 0 && !W) e.w[0] = loot(0, 3);
      if (W && (e.up -= dt) <= 0) {
        e.up = rnd(34, 55);
        W.r = Math.min(4, W.r + 1);
        e.sh = Math.min(100, e.sh + 35);
      }
    }
    const T = !P && g.tg > 1 && e.tm >= 0 ? g.teams[e.tm] : null, L = T && fuehrer(T);
    if (b.tk <= 0) {
      b.tk = rnd(0.16, 0.3);
      // nie alle auf einen Menschen
      let best = null,
        bd = P ? 390 : g.lv.see;
      const voll = p => g.all.filter(o => o.b && !o.dead && o !== e && o.b.tg === p).length >= (g.lv === LV[2] ? 3 : 2);
      // im Team eines Menschen hilft man auch gegen den König
      const ziele = T && T.mensch && g.boss.q.on ? [...g.all, ...g.npc] : g.all;
      for (const o of ziele) {
        if (
          o === e ||
          o.dead ||
          o.wait ||
          o.air > 0 ||
          freund(e, o) ||
          (o.mensch && (P ? o.grace > 8 : o.grace > 0 || voll(o)))
        )
          continue;
        const d = dist(e, o) * (o.down ? 1.6 : 1);
        if (d < bd && g.raum.sicht(e, o)) {
          best = o;
          bd = d;
        }
      }
      if (!best && b.auf > 0 && b.tg && !b.tg.dead && !freund(e, b.tg) && dist(e, b.tg) < 700 && g.raum.sicht(e, b.tg))
        best = b.tg;
      if (best && best !== b.tg) b.re = g.lv.re * rnd(0.7, 1.4) + (P ? 0.35 : 0);
      b.tg = best;
      // Menschen holt man auch von weiter her
      let hilf = null,
        hd = 900;
      if (T)
        for (const m of T.ms)
          if (m !== e && m.down && !m.dead && (!best || bd > (m.mensch ? 240 : 380))) {
            const d = dist(e, m) * (m.mensch ? 0.6 : 1);
            if (d < hd) {
              hd = d;
              hilf = m;
            }
          }
      const raus = Math.hypot(e.x - s.nx, e.y - s.ny) > Math.max(20, s.nr * 0.82) && (s.wait < 9 || !(s.wait > 0)),
        nass = Math.hypot(e.x - s.x, e.y - s.y) > s.r - 30;
      const rund = () => {
        const want = K.p ? 110 : W.k === 'fern' ? 360 : 210, a = Math.atan2(e.y - best.y, e.x - best.x) + b.side * 0.7;
        if (Math.random() < 0.08) b.side *= -1;
        const [x, y] = off(best.x, best.y, a, want);
        return { x, y };
      };
      if (P) {
        b.go = P;
        if (best) {
          b.go = rund();
          const d = dist(b.go, P);
          if (d > 190) b.go = { x: P.x + ((b.go.x - P.x) / d) * 190, y: P.y + ((b.go.y - P.y) / d) * 190 };
        }
        b.goT = 'post';
      } else if (hilf) {
        b.go = hilf;
        b.goT = 'hilfe';
      } else if (b.goT === 'umweg' && b.st > -1.6) {
      } else if (b.n > 4) {
        b.n = 0;
        const [x, y] = off(e.x, e.y, rnd(0, TAU), 340);
        b.go = { x, y };
        b.goT = 'umweg';
        b.st = 0;
      } else if (nass || (raus && (!best || Math.random() < 0.5))) {
        if (!b.go || b.goT !== 'zone') {
          const [x, y] = off(s.nx, s.ny, rnd(0, TAU), s.nr * 0.55);
          b.go = { x, y };
          b.goT = 'zone';
        }
      } else if (best && K) {
        b.go = rund();
        b.goT = 'fight';
      } else if (L && L !== e) {
        // beim Anführer bleiben
        if (b.goT !== 'team' || dist(b.go, L) > 240 || Math.random() < 0.02) {
          const [x, y] = off(L.x, L.y, rnd(0, TAU), rnd(60, 160));
          b.go = { x, y };
          b.goT = 'team';
        }
      } else if (
        !b.go ||
        b.goT === 'fight' ||
        b.goT === 'umweg' ||
        b.goT === 'hilfe' ||
        b.goT === 'team' ||
        Math.hypot(b.go.x - e.x, b.go.y - e.y) < 46
      ) {
        /* Aus ein paar Zielen das nächste nehmen, um die Königsburg einen Bogen machen */
        let bd = 1e9;
        for (let i = 0; i < 5; i++) {
          const o = i < 3 ? pick(g.I.poi) : null,
            [x, y] = o
              ? off(o.x, o.y, rnd(0, TAU), o.R * 0.6)
              : off(s.nx, s.ny, rnd(0, TAU), Math.sqrt(Math.random()) * Math.min(s.nr || 60, 2200) * 0.85),
            d = Math.hypot(x - e.x, y - e.y);
          if (
            d > 90 &&
            d < bd &&
            Math.hypot(x - s.nx, y - s.ny) < Math.max(60, s.nr * 0.9) &&
            inside(x, y, 0.9) &&
            Math.hypot(x - B.x, y - B.y) > B.R + 40
          ) {
            bd = d;
            b.go = { x, y };
          }
        }
        if (bd > 1e8) {
          const [x, y] = off(s.nx, s.ny, rnd(0, TAU), (s.nr || 60) * 0.5);
          b.go = { x, y };
        }
        b.goT = 'roam';
      }
    }
    let dx = b.go ? b.go.x - e.x : 0, dy = b.go ? b.go.y - e.y : 0;
    const m = Math.hypot(dx, dy), tg = b.tg;
    // aufhelfen: stehen bleiben, nicht schießen
    if (b.goT === 'hilfe' && b.go.down && !b.go.dead && m < 52 && helfbar(e, b.go)) {
      e.hilft = b.go;
      e.a = turn(e.a, Math.atan2(dy, dx), dt * 5);
      g.raum.geh(e, 0, 0, 0, dt);
      return;
    }
    const hopp = g.raum.springt(e, dt);
    e.klemm = null; // das Hindernis, das ihn gerade aufhält
    if (m > 14) {
      dx /= m;
      dy /= m;
      if (b.st > 0) {
        const c = Math.cos(b.sa), q = Math.sin(b.sa);
        [dx, dy] = [dx * c - dy * q, dx * q + dy * c];
      }
      const o = g.raum.geh(
        e,
        dx,
        dy,
        b.goT === 'roam' ? 128 : (b.goT === 'team' && m > 420) || b.goT === 'hilfe' ? 196 : 162,
        dt,
        hopp
      );
      if (!e.slow) b.n = Math.max(0, b.n - dt * 0.8);
      else {
        e.klemm = o;
        if (o && o.t === 'wall' && ((o.z = 0.1), (o.hp -= 150 * dt)) <= 0) bruch(o);
        if (b.st <= 0) {
          const s = o ? Math.sign(dx * (e.y - o.y) - dy * (e.x - o.x)) || 1 : b.side;
          b.st = 0.5;
          b.n++;
          b.sa = (b.n > 3 ? -s : s) * 1.35;
        }
      }
    } else g.raum.geh(e, 0, 0, 0, dt, hopp);
    if (tg && !tg.dead) {
      b.err = b.err * 0.96 + rnd(-1, 1) * g.lv.err * 0.26;
      zielen(e, tg, K ? K.v : 900, b.err, 6, dt);
      if ((b.re -= dt) <= 0 && K && dist(e, tg) < K.rng * 0.95) {
        shoot(e);
        if (Math.random() < dt * (P ? 2.4 : 1.1)) b.re = P ? rnd(0.5, 1.2) : rnd(0.25, 0.7);
      }
    } else {
      if (e.mv) e.a = turn(e.a, Math.atan2(dy, dx), dt * 5);
      e.pt = (e.pt || 0) * (1 - Math.min(1, dt * 3));
    }
  }
  /* Am Boden: zum nächsten Mitspieler kriechen, der noch steht */
  function kriechen(e, dt) {
    const { g } = FN;
    let z = null, zd = 1e9;
    for (const m of g.teams[e.tm].ms)
      if (m !== e && steht(m) && !m.wait && !(m.air > 0)) {
        const d = dist(e, m);
        if (d < zd) {
          zd = d;
          z = m;
        }
      }
    if (z && zd > 46) {
      g.raum.geh(e, z.x - e.x, z.y - e.y, KRIECH, dt);
      e.a = turn(e.a, Math.atan2(z.y - e.y, z.x - e.x), dt * 4);
    } else g.raum.geh(e, 0, 0, 0, dt);
  }
  return { zielen, bot };
})();
