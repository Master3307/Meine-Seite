'use strict';
/* „Letzte Insel“: der Ablauf einer Runde. Anlegen, Teams aufstellen, Kreis und Sturm, ein Schritt auf dem Server. Dazu
   flach: was in 2D anders ist als in 3D (3d/hoehe.js). Läuft auch auf dem Server. */
FN.runde = (() => {
  const { EDGE, REACH, R0, STORM, ALLE, NAMES, COL, DAUER, SDMG } = FN.werte;
  const { H, hitBox, off, inside, wet, at } = FN.gelaende;
  const { hurt, person, kopf, team, melde, fall, lebt, bluten } = FN.leute;
  const { walk, landen, shove, stand, geduckt, takt, flug } = FN.bewegung;
  const { pickup, truhen } = FN.beute;
  const { sicht2, dick, kugeln } = FN.schuss;
  const { bot } = FN.ki;
  const { hofstaat, king, knall } = FN.boss;

  /* Was in 2D und 3D wirklich verschieden ist. Alles andere steht einmal und fragt g.raum. Jede Runde beginnt mit
     dieser Fassung, 3d/hoehe.js bringt die mit Höhe mit. z ist immer eine Höhe in Stufen. */
  const flach = {
    oben: H, // so hoch liegt etwas, das bei (x, y) auf dem Boden landet
    /* ---------- Bewegung ---------- */
    geh: walk, // ein Schritt zu Fuß, der letzte Wert heißt springen. Liefert das Hindernis im Weg
    springt: () => false, // soll der Computer e jetzt springen?
    landen, // nach dem Absprung am Boden ankommen
    inDerLuft: () => false, // springt e gerade über etwas hinweg?
    tief: () => true, // ist e so tief unten, dass die Lava o brennt?
    /* Rückstoß: Steht e vor einer Kante, die zu hoch ist? Sonst schiebt heraus die Figur aus Hindernissen */
    kante: e => H(e.x, e.y) > e.z + EDGE,
    heraus(e) {
      shove(e);
      stand(e);
    },
    /* ---------- Schüsse ---------- */
    sicht: sicht2, // freie Schusslinie von a nach b?
    muendung: e => e.z, // Höhe, in der die Kugel startet
    ring: e => e.z, // Höhe, in der der Kugelring des Königs fliegt
    streu: () => 0, // Streuung nach oben und unten
    sende() {}, // eigenen Schuss an den Server melden. Das und was nur der Browser braucht, setzt online.js dort ein
    neige() {}, // die Waffe beim Zielen heben oder senken
    haelt: (o, x, y) => !o.low && hitBox(o, x, y, 1), // hält das Hindernis o hier eine Kugel auf?
    imBoden: () => false, // liegt die Stelle im Gelände?
    /* Hält das Gelände die Kugel b auf? Von unten fliegt sie noch REACH über eine Kante. weg: so weit kam sie
       gerade */
    erde(b, weg) {
      if (H(b.x, b.y) > b.z + EDGE) return (b.up += weg) > REACH;
      b.up = 0;
      return false;
    },
    // Ist die Figur e getroffen? q ist der Abstand zur Kugel im Quadrat. Geduckt ist sie schmaler
    trifft: (b, e, q) => q < dick(e, b, e.down || geduckt(e)) ** 2,
    // Von einer höheren Stufe aus gibt es mehr Schaden
    wunde: (b, e) => hurt(e, b.d, b.o, b.x, b.y, b.z > e.z + EDGE),
  };
  function runde(I, lv, a = rnd(0, TAU), q = rnd(-600, 600)) {
    FN.g = {
      raum: flach,
      I, lv, mode: 'fly', tg: 1, teams: [], bul: [], fx: [], txt: [], zone: [], all: [], npc: [], men: [], time: 0,
      red: 0, shake: 0, tempo: 0.3, big: false, loc: '', locT: 0, wb: 0, wa: 0, nr: 0,
      fly: { t: 0, a, ox: -Math.sin(a) * q, oy: Math.cos(a) * q }, plane: { x: 0, y: 0, a },
      st: { x: 0, y: 0, r: R0, wait: STORM[0][0] + 9, ph: 0 }, cam: { x: 0, y: 0, s: FN.fitS },
    };
    for (const l of [I.ob, I.items, I.chests]) for (const o of l) o.id = FN.g.nr++;
  }
  /* Teams auffüllen und Gegner verteilen. Die Teams der Menschen stehen schon in g.teams, fuell sagt, welche davon
     Computer dazubekommen.
     Gegnerteams sind immer voll. Ein Gegnerteam landet zusammen bei einer Truhe, Computer im Team eines Menschen
     springen mit ihm. */
  function aufstellen(fuell, N = ALLE, hp = 560 * FN.g.lv.boss) {
    const { g } = FN;
    const a = g.fly.a,
      k = g.tg,
      ziel = g.I.chests.filter(c => !c.burg),
      namen = NAMES.slice();
    for (const l of [ziel, namen])
      for (let i = l.length - 1; i; i--) {
        const j = irnd(0, i);
        [l[i], l[j]] = [l[j], l[i]];
      }
    let n = 0;
    const bot = o => {
      const i = n++;
      return person(namen[i % namen.length], COL[(i % 11) + 1], {
        f: (i % 11) + 1, b: kopf(), wait: true, sh: Math.random() < 0.4 ? 50 : 0, rdy: rnd(6, 16), up: rnd(38, 60),
        ...o,
      });
    };
    for (const T of g.teams.slice()) {
      if (!fuell[T.id]) continue;
      const L = T.ms.find(m => m.mensch);
      while (T.ms.length < k) {
        const e = bot({ folgt: L, jump: 1e9, tm: T.id });
        T.ms.push(e);
        g.all.push(e);
      }
    }
    for (let t = g.teams.length, z = 0, zahl = Math.max(t + 1, Math.floor(N / k)); t < zahl; t++, z++) {
      const c = ziel[z % ziel.length],
        J = (clamp(c.x * Math.cos(a) + c.y * Math.sin(a), -2550, 2550) + 3650) / 640 + rnd(-0.25, 0.25),
        ms = [];
      for (let i = 0; i < k; i++)
        ms.push(bot({ ziel: { x: c.x + rnd(-110, 110), y: c.y + rnd(-110, 110) }, jump: J + i * 0.12 }));
      team(ms);
      g.all.push(...ms);
    }
    hofstaat(hp);
    nextZone();
  }
  /* Neuer Kreis: immer im alten, auf Land, und die ersten beiden lassen die Königsburg stehen */
  function nextZone() {
    const { g } = FN;
    const s = g.st, r = STORM[s.ph][2], B = g.I.burg;
    s.nr = r;
    for (let i = 0; i < 260; i++) {
      const [x, y] = off(
        s.x,
        s.y,
        rnd(0, TAU),
        Math.sqrt(Math.random()) * Math.max(0, Math.min(s.r, 2900) - r) * (s.ph ? 0.92 : 1)
      );
      if (
        (i < 200 && s.ph < 2 && Math.hypot(B.x - x, B.y - y) > r - (s.ph ? 300 : 550)) ||
        !inside(x, y, r > 400 ? 0.8 : 0.86) ||
        (r < 300 && i < 200 && (wet(x, y) || at(x, y).some(o => o.t !== 'tree' && hitBox(o, x, y, 46))))
      )
        continue;
      s.nx = x;
      s.ny = y;
      return;
    }
    s.nx = s.x;
    s.ny = s.y;
  }
  /* Der Kreis wartet, dann zieht er sich zusammen. Online kommt der nächste vom Server. */
  function kreis(dt) {
    const { g } = FN;
    const s = g.st;
    if (s.ph >= STORM.length) return;
    if (s.wait > 0) {
      const v = Math.ceil(s.wait);
      s.wait -= dt;
      if (s.wait <= 0) {
        s.sh = STORM[s.ph][1];
        s.ox = s.x;
        s.oy = s.y;
        s.or = s.r;
        melde('sturm');
      } else if (v <= 3 && Math.ceil(s.wait) < v) melde('gleich');
    } else {
      s.sh -= dt;
      const u = clamp(1 - s.sh / STORM[s.ph][1], 0, 1);
      s.x = lerp(s.ox, s.nx, u);
      s.y = lerp(s.oy, s.ny, u);
      s.r = lerp(s.or, s.nr, u);
      if (s.sh <= 0 && !g.on) {
        s.ph++;
        if (s.ph < STORM.length) {
          s.wait = STORM[s.ph][0];
          nextZone();
        }
        melde('st');
      }
    }
  }
  /* tempo regelt, wie hart sich die Gegner untereinander treffen: So leert sich die Insel gleichmäßig bis zum Finale */
  function storm(dt) {
    const { g } = FN;
    const s = g.st,
      n = g.all.filter(e => !e.dead).length - 2 - (g.all.length - 3) * (1 - Math.min(1, g.time / DAUER)) ** 1.3;
    g.tempo = n > 1 ? 0.6 : n > -1 ? 0.3 : 0.06;
    kreis(dt);
    if ((g.tick = (g.tick || 0) - dt) <= 0) {
      g.tick = 0.5;
      for (const e of g.all)
        if (!e.dead && !e.wait && !(e.air > 0) && Math.hypot(e.x - s.x, e.y - s.y) > s.r) {
          const d = SDMG[Math.min(6, s.ph + 1)] / 2;
          e.hp -= d;
          e.ruhe = 0;
          if (e.mensch) melde('zap', e, d);
          if (e.hp <= 0) {
            e.last = null;
            fall(e, null);
            if (g.mode === 'end') return;
          }
        }
    }
  }
  /* Gegner, König, Wachen und Sturm */
  function feinde(dt) {
    const { g } = FN;
    for (const e of g.men) {
      if (e.mensch || !lebt(e)) continue;
      takt(e, dt);
      e.boss ? king(e, dt) : bot(e, dt);
    }
    storm(dt);
    if (g.tg > 1) bluten(dt);
  }
  function umwelt(dt) {
    const { g } = FN;
    if (g.zone.length) {
      for (const z of g.zone) if ((z.l -= dt) <= 0 && g.mode !== 'end') knall(z);
      g.zone = g.zone.filter(z => z.l > 0);
    }
    for (const o of g.I.items) o.z -= dt;
    for (const o of g.I.ob) if (o.z > 0) o.z -= dt;
    kugeln(dt);
  }
  /* Ein Schritt ohne eigenen Spieler: so läuft die Runde auf dem Server, T ist die Serverzeit */
  function schritt(dt, T) {
    const { g } = FN;
    FN.t += dt;
    g.T = T;
    g.time += dt;
    flug(dt);
    const ps = g.all.filter(e => e.mensch && !e.wait && !e.dead);
    for (const e of ps) {
      if (e.air > 0) {
        if ((e.air -= dt) <= 0) {
          g.raum.landen(e);
          e.grace = 10;
        }
        continue;
      }
      takt(e, dt);
      e.grace -= dt;
      e.ruhe += dt;
      e.chop -= dt;
      e.heiss = (e.heiss || 0) - dt;
      if (e.crown && e.ruhe > 4 && e.sh < 100 && !e.down) e.sh = Math.min(100, e.sh + 8 * dt);
      if (e.heiss <= 0 && at(e.x, e.y).some(o => o.t === 'lava' && hitBox(o, e.x, e.y, 18) && g.raum.tief(e, o))) {
        e.heiss = 0.35;
        hurt(e, 7, null);
      }
      e.offer = e.dead || e.down ? null : pickup(e);
    }
    truhen(
      ps.filter(e => lebt(e) && !e.down),
      dt
    );
    feinde(dt);
    umwelt(dt);
    g.fx.length = g.txt.length = 0;
    for (const e of g.men)
      if (lebt(e)) {
        const l = e.sp || (e.sp = []);
        l.push([T, e.x, e.y, e.z]);
        if (l.length > 20) l.shift();
      }
  }
  return { flach, runde, aufstellen, kreis, feinde, umwelt, schritt };
})();
