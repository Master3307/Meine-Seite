'use strict';
/* „Letzte Insel“: Schüsse. Schusslinie, Feuern, Nachladen, Wände bauen, Flug und Treffer der Kugeln.
   Läuft auch auf dem Server. */
FN.schuss = (() => {
  const { EDGE, REACH, WP, RM, STUFE, RAR } = FN.werte;
  const { at, H, del, off, inside, wet, hitBox, join } = FN.gelaende;
  const { melde, lebt, freund } = FN.leute;
  const { voll } = FN.bewegung;

  /* Freie Schusslinie in 2D von a nach b: Hindernisse und zu hohes Gelände dazwischen versperren sie, Bäume nicht */
  function sicht2(a, b) {
    const d = dist(a, b), n = Math.ceil(d / 22), z = a.z + EDGE;
    let over = 0;
    for (let i = 1; i < n; i++) {
      const x = lerp(a.x, b.x, i / n), y = lerp(a.y, b.y, i / n);
      if (at(x, y).some(o => o.t !== 'tree' && FN.runde.flach.haelt(o, x, y))) return false;
      if (H(x, y) > z) {
        if ((over += d / n) > REACH) return false;
      } else over = 0;
    }
    return true;
  }
  const lade = e => {
    const W = e.w[e.i];
    if (!W || e.rel > 0 || W.m >= WP[W.k].mag) return;
    e.rel = WP[W.k].rel;
    melde('laedt', e);
  };
  const bruch = o => {
    del(FN.g.I, o);
    melde('br', o);
  };
  function shoot(e) {
    const { g } = FN;
    const W = e.w[e.i];
    if (!W || e.down || e.dead || voll(e) || e.cd > 0 || e.rel > 0) return;
    const K = WP[W.k];
    if (W.m <= 0) {
      lade(e);
      return;
    }
    const s = [], sv = [], q = e.mensch && !e.mv ? 0.6 : 1;
    for (let i = 0; i < (K.p || 1); i++) {
      s.push(rnd(-1, 1) * K.spr * q);
      sv.push(g.raum.streu(K.spr, q));
    }
    if (g.on) g.raum.sende(e, s, sv);
    feuer(e, s, sv);
  }
  /* Steht man direkt an einem Hindernis, läge die Mündung schon dahinter. Dann beginnt die Kugel kurz davor und trifft
     es */
  function vorne(e, x, y, z) {
    const { g } = FN;
    const n = Math.ceil(Math.hypot(x - e.x, y - e.y) / 6);
    let u = e.x, v = e.y;
    for (let i = 1; i <= n; i++) {
      const a = lerp(e.x, x, i / n), b = lerp(e.y, y, i / n);
      if (g.raum.imBoden(a, b, z) || at(a, b).some(o => g.raum.haelt(o, a, b, z))) return [u, v];
      u = a;
      v = b;
    }
    return [x, y];
  }
  /* Abdrücken: s sind die Abweichungen der einzelnen Kugeln nach links und rechts, sv die nach oben und unten, lag nur
     auf dem Server */
  function feuer(e, s, sv, lag) {
    const { g } = FN;
    const W = e.w[e.i],
      K = WP[W.k],
      z = g.raum.muendung(e),
      [x, y] = vorne(e, ...off(e.x, e.y, e.a, e.boss ? 48 : 30), z),
      f = e.mensch ? RM[W.r] : g.lv.dmg * (e.boss ? 0.48 : e.wache ? 0.42 : RM[W.r]);
    W.m--;
    e.cd = 1 / K.rate;
    e.grace = 0;
    salve(e, x, y, z, W.k, W.r, s, sv, f, lag);
    if (W.m <= 0) lade(e);
  }
  /* Kugeln losschicken. Nach oben und unten zielt man nur in 3D, in 2D bleiben e.pt und sv leer */
  function salve(e, x, y, z, k, r, s, sv, f, lag = 0) {
    const K = WP[k], pt = e.pt || 0;
    s.forEach((d, i) => {
      const a = e.a + d, p = pt + (sv[i] || 0), c = Math.cos(p) * K.v;
      FN.g.bul.push({
        x, y, z, up: 0, vx: Math.cos(a) * c, vy: Math.sin(a) * c, vz: (Math.sin(p) * K.v) / STUFE, l: K.rng, d: K.d * f,
        o: e, c: RAR[r], f: K.p ? 1 : 0, k: k === 'koenig', lag,
      });
    });
    melde('f', e, x, y, z, k, r, s, sv);
  }
  function wall(e) {
    if (e.wood < 10 || e.bcd > 0 || e.down) return false;
    const [x, y] = off(e.x, e.y, e.a, 50);
    if (
      !inside(x, y, 0.97) ||
      wet(x, y) ||
      at(x, y).some(o => o.t !== 'tree' && o.t !== 'rock' && o.t !== 'wall' && hitBox(o, x, y, 10))
    )
      return false;
    e.wood -= 10;
    e.bcd = 0.22;
    wand({ id: FN.g.nr++, x, y, a: e.a });
    return true;
  }
  const wand = q => {
    const { g } = FN;
    const o = { t: 'wall', r: 44, hp: 120, z: 0.2, ...q };
    g.I.ob.push(o);
    join(g.I, o);
    melde('wa', o);
  };
  /* Neue Runde auf der Insel I: Flugroute und erster Kreis. Alles auf der Insel bekommt eine Nummer, damit Server und
     Browser dasselbe meinen. */
  const dick = (e, b, schmal) => (e.boss ? 33 : schmal ? 15 : 19) + (b.gross ? 6 : 0);
  /* Kugeln fliegen in kleinen Schritten: erst Figuren, dann Hindernisse, dann Gelände */
  function kugeln(dt) {
    const { g } = FN;
    const R = g.raum;
    for (const b of g.bul) {
      const v = Math.hypot(b.vx, b.vy, b.vz * STUFE) * dt,
        n = Math.max(2, Math.ceil(v / 12)),
        x = (b.vx * dt) / n,
        y = (b.vy * dt) / n,
        z = (b.vz * dt) / n;
      for (let i = 0; i < n && !b.dead; i++) {
        b.x += x;
        b.y += y;
        b.z += z;
        if ((b.l -= v / n) <= 0) {
          b.dead = 1;
          break;
        }
        for (const e of g.men) {
          if (e === b.o || !lebt(e) || (b.o.npc && e.npc) || freund(e, b.o)) continue;
          let X = e.x - b.x, Y = e.y - b.y, Z = e.z;
          if (b.lag && Math.abs(X) < 140 && Math.abs(Y) < 140) {
            const [u, v, w] = damals(e, g.T - b.lag);
            X = u - b.x;
            Y = v - b.y;
            Z = w;
          }
          if (R.trifft(b, e, X * X + Y * Y, Z)) {
            b.dead = 1;
            if (!g.on) R.wunde(b, e, Z);
            break;
          }
        }
        if (b.dead) break;
        const o = at(b.x, b.y).find(o => R.haelt(o, b.x, b.y, b.z));
        if (o) {
          b.dead = 1;
          o.z = 0.1;
          melde('prallt', b);
          if (o.t === 'wall' && (o.hp -= b.d) <= 0 && !g.on) bruch(o);
          else if (Math.random() < 0.5) melde('splittert', o);
          break;
        }
        if (R.erde(b, v / n)) {
          b.dead = 1;
          melde('erde', b);
        }
      }
    }
    g.bul = g.bul.filter(b => !b.dead);
  }
  /* Wo war e zur Zeit T? So trifft man, was man auf dem eigenen Bildschirm gesehen hat. */
  const damals = (e, T) => {
    const l = e.sp;
    if (!l || !l.length) return [e.x, e.y, e.z];
    const [a] = zwischen(l, T);
    return [a[1], a[2], a[3]];
  };
  return { sicht2, lade, bruch, shoot, feuer, salve, wall, wand, dick, kugeln };
})();
