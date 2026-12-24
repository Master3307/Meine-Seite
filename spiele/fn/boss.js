'use strict';
/* „Letzte Insel“: RxttenKoenig und seine Wachen. Angriffe, Wut, Einschläge und die Beute nach dem Sieg.
   Läuft auch auf dem Server. */
FN.boss = (() => {
  const { WP } = FN.werte;
  const { H, off } = FN.gelaende;
  const { person, kopf, melde, hurt } = FN.leute;
  const { turn } = FN.bewegung;
  const { give, drop } = FN.beute;
  const { bruch, shoot } = FN.schuss;
  const { zielen } = FN.ki;

  function wache(x, y) {
    const e = person('Wache', ['#7340e6', '#4a21a8', '#ffd21f'], {
      npc: true, wache: true, x, y, post: { x, y }, b: kopf(), hp: 80,
      w: [give(pick(['sturm', 'pistole']), 1), null, null],
    });
    e.z = H(x, y);
    return e;
  }
  function koenig(hp) {
    const B = FN.g.I.burg.home;
    return person('RxttenKoenig', ['#3a2a86', '#1c1150', '#ffd21f'], {
      boss: true, npc: true, x: B.x, y: B.y, z: H(B.x, B.y), a: B.a, hp, hpM: hp, sh: 100, shM: 100,
      w: [give('koenig', 5), null, null],
      q: { on: false, ph: 1, tg: null, tk: 0, wut: 0, act: null, at: 0, cd: 1, sc: 0, bc: 2, rc: 3, weg: 0, side: 1 },
    });
  }
  function hofstaat(hp) {
    const { g } = FN;
    g.boss = koenig(hp);
    g.npc = [g.boss, ...g.I.burg.post.map(p => wache(...p))];
    g.men = [...g.all, ...g.npc];
    g.men.forEach((e, i) => (e.id = i));
  }

  /* RxttenKoenig: wacht auf, wenn man ihm zu nahe kommt, und verlässt seine Burg nicht.
     Feuerstöße, Stampfer aus der Nähe, Blitze auch über Mauern. Ab halbem Leben wütend, mit Verstärkung und Kugelring. */
  function king(e, dt) {
    const { g } = FN;
    const q = e.q, B = g.I.burg, wild = q.ph === 2;
    for (const k of ['wut', 'cd', 'sc', 'bc', 'rc']) q[k] -= dt;
    e.ruhe += dt;
    if ((q.tk -= dt) <= 0) {
      q.tk = 0.18;
      let tg = null, bd = 1e9;
      for (const o of g.all) {
        const p = o.mensch;
        if (o.dead || o.wait || o.air > 0 || (p && o.grace > 8)) continue;
        const r = Math.hypot(o.x - B.x, o.y - B.y), d = dist(o, e) * (p ? 0.5 : 1);
        if ((r < (p ? (q.tg === o ? 560 : 400) : 230) || (o === e.last && q.wut > 0 && r < 1000)) && d < bd) {
          tg = o;
          bd = d;
        }
      }
      q.tg = tg;
      if (tg && tg.mensch) {
        q.weg = 0;
        if (!q.on) {
          q.on = true;
          q.cd = Math.max(q.cd, 1.1);
          melde('wach', e);
        }
      }
    }
    if (q.on && !(q.tg && q.tg.mensch) && (q.weg += dt) > 3.5) {
      q.on = false;
      q.act = null;
    }
    const tg = q.tg;
    if (!tg) {
      if (e.ruhe > 4) {
        e.sh = Math.min(e.shM, e.sh + 25 * dt);
        e.hp = Math.min(wild ? e.hpM / 2 : e.hpM, e.hp + 9 * dt);
      }
      const dx = B.home.x - e.x, dy = B.home.y - e.y;
      if (Math.hypot(dx, dy) > 16) g.raum.geh(e, dx, dy, 110, dt);
      else {
        e.a = turn(e.a, B.home.a, dt * 3);
        g.raum.geh(e, 0, 0, 0, dt);
      }
      e.pt = 0;
      return;
    }
    const d = dist(e, tg), see = g.raum.sicht(e, tg);
    if (q.act !== 'stampf' && q.act !== 'ring') {
      // im Hof umkreisen
      if (Math.random() < dt * 0.5) q.side *= -1;
      let [x, y] = off(tg.x, tg.y, Math.atan2(e.y - tg.y, e.x - tg.x) + q.side * 0.5, wild ? 150 : 200);
      const r = Math.hypot(x - B.x, y - B.y);
      if (r > 165) {
        x = B.x + ((x - B.x) / r) * 165;
        y = B.y + ((y - B.y) / r) * 165;
      }
      const dx = x - e.x, dy = y - e.y;
      if (Math.hypot(dx, dy) > 18) {
        const b = g.raum.geh(e, dx, dy, wild ? 172 : 128, dt);
        if (b && b.t === 'wall') bruch(b);
        else if (e.slow) q.side *= -1;
      } else g.raum.geh(e, 0, 0, 0, dt);
    } else g.raum.geh(e, 0, 0, 0, dt);
    zielen(e, tg, WP.koenig.v, Math.sin(FN.t * 2.3) * (0.055 + g.lv.err * 0.5), wild ? 6 : 4.5, dt);
    if (q.act === 'salve') {
      q.at -= dt;
      if (see) shoot(e);
      if (q.at <= 0) {
        q.act = null;
        q.cd = rnd(0.6, 1) * (wild ? 0.7 : 1);
      }
    } else if (q.act === 'stampf') {
      if ((q.at -= dt) <= 0) {
        q.act = null;
        q.cd = 0.7;
      }
    } else if (q.act === 'ring') {
      if ((q.at -= dt) <= 0) {
        q.act = null;
        q.cd = 0.8;
        kranz(e, rnd(0, TAU));
      }
    } else if (q.cd <= 0) {
      if (d < 165 && q.sc <= 0) {
        q.act = 'stampf';
        q.at = 0.8;
        q.sc = wild ? 4 : 5.5;
        drohe(e, 0.8, [{ k: 'stampf', x: e.x, y: e.y, r: 172, l: 0.8, m: 0.8, d: 52 * g.lv.dmg, by: e }]);
      } else if (wild && q.rc <= 0 && d < 520) {
        q.act = 'ring';
        q.at = 0.65;
        q.rc = 5.5;
        drohe(e, 0.65, []);
      } else if (q.bc <= 0 && (!see || d > 430 || Math.random() < 0.5)) {
        q.bc = wild ? 3 : 4.4;
        q.cd = 0.7;
        drohe(
          e,
          0.9,
          [...Array(wild ? 5 : 3)].map((_, i) => {
            const l = 0.95 + i * 0.22,
              [x, y] = i
                ? off(tg.x + (tg.vx || 0) * l * 0.7, tg.y + (tg.vy || 0) * l * 0.7, rnd(0, TAU), rnd(0, 95))
                : [tg.x, tg.y];
            return { k: 'blitz', x, y, r: 64, l, m: l, d: 45 * g.lv.dmg, by: e };
          })
        );
      } else if (see && d < WP.koenig.rng) {
        q.act = 'salve';
        q.at = rnd(0.45, 0.7) * (wild ? 1.25 : 1);
      } else q.cd = 0.2;
    }
  }
  /* Angekündigter Angriff: Kreise am Boden, ohne Kreise ist es der Kugelring */
  function drohe(e, d, zs) {
    FN.g.zone.push(...zs);
    melde('zo', e, d, zs);
  }
  function kranz(e, a0) {
    const { g } = FN;
    for (let i = 0; i < 16; i++) {
      const a = a0 + (i / 16) * TAU, [x, y] = off(e.x, e.y, a, 44);
      g.bul.push({
        x, y, z: g.raum.ring(e), up: 0, vx: Math.cos(a) * 400, vy: Math.sin(a) * 400, vz: 0, l: 620, d: 26 * g.lv.dmg,
        o: e, c: '#ffd21f', f: 0, k: 1, gross: 1,
      });
    }
    melde('kranz', e, a0);
  }
  function zorn(e) {
    const q = e.q, B = FN.g.I.burg.home;
    q.act = null;
    q.cd = 1.2;
    q.rc = 1.4;
    e.sh += 60;
    wut(
      e,
      [-1, 1].map(k => wache(...off(B.x, B.y, B.a + k * 1.5, 96)))
    );
  }
  /* Ab halbem Leben: zwei neue Wachen kommen dazu */
  function wut(e, neu) {
    const { g } = FN;
    e.q.ph = 2;
    for (const n of neu) {
      n.id = g.men.length;
      g.npc.push(n);
      g.men.push(n);
    }
    melde('wut', e, neu);
  }
  /* Boss besiegt: Beute, offene Schatztruhe, die Wachen geben auf */
  function sieg(e, by) {
    const { g } = FN;
    g.zone = [];
    e.q.on = false;
    g.I.chests.find(c => c.king).lock = 0;
    const wa = g.npc.filter(n => n.wache && !n.dead);
    for (const n of wa) n.dead = true;
    if (!g.on) {
      drop(e.x, e.y, { k: 'w', w: give('koenig', 5) }, 24);
      drop(e.x, e.y, { k: 'kr' }, 50);
      for (const o of [{ k: 'sh', big: 1 }, { k: 'sh', big: 1 }, { k: 'hp', big: 1 }, { k: 'wd', big: 1 }])
        drop(e.x, e.y, o, rnd(60, 86));
    }
    melde('sieg', e, by, wa);
  }
  /* Angekündigter Einschlag (Stampfer oder Blitz) */
  function knall(z) {
    const { g } = FN;
    const st = z.k === 'stampf';
    if (!g.on) {
      for (const e of g.all) {
        if (e.dead || e.wait || e.air > 0) continue;
        const d = Math.hypot(e.x - z.x, e.y - z.y);
        if (d < z.r + 10) {
          if (st && g.raum.inDerLuft(e)) continue;
          if (st) {
            const a = Math.atan2(e.y - z.y, e.x - z.x), x = Math.cos(a) * 560, y = Math.sin(a) * 560;
            // auf dem Server bewegt sich ein Mensch selbst
            if (FN.funk && e.mensch) FN.funk('stoss', e, x, y);
            else {
              e.kx = x;
              e.ky = y;
            }
          }
          hurt(e, z.d * (1 - (d / (z.r + 10)) * 0.4), z.by);
        }
      }
      for (const o of g.I.ob.filter(o => o.t === 'wall' && Math.hypot(o.x - z.x, o.y - z.y) < z.r + 20)) bruch(o);
    }
    melde('knall', z);
  }
  return { wache, hofstaat, king, drohe, kranz, zorn, wut, sieg, knall };
})();
