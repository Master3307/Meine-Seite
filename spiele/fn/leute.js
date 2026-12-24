'use strict';
/* „Letzte Insel“: Figuren und Teams. Wer gehört zu wem, wer wird verletzt, geht zu Boden, bekommt Hilfe oder scheidet
   aus. Läuft auch auf dem Server.
   Für alle Regeldateien gilt: Allein und online gelten dieselben Regeln. Sie zeichnen nichts und spielen keinen Ton,
   sie melden nur, was passiert. Im Browser zeigt es FN.zeige, auf dem Server ist FN.funk gesetzt und macht Nachrichten
   an die Browser daraus. Ist im Browser g.on gesetzt, entscheidet der Server über Treffer, Beute und Sturm. */
FN.leute = (() => {
  const { HILFE, BLUT, GANG } = FN.werte;

  const melde = (art, ...was) => {
    if (FN.funk) FN.funk(art, ...was);
    else if (FN.zeige[art]) FN.zeige[art](...was);
  };
  const auge = () => (FN.g.mode === 'seh' && FN.g.auge) || FN.g.p; // wem die Kamera folgt
  /* Teams: Mitspieler treffen sich nicht. Wer fällt, während noch einer aus dem Team steht, liegt erst am Boden und
     kann aufgehoben werden. */
  const freund = (a, b) => !!a && !!b && a !== b && a.tm >= 0 && a.tm === b.tm,
    steht = e => !e.dead && !e.down,
    nm = x => (x === FN.g.p ? 'Du' : x ? esc(x.n) : 'Sturm');
  const kippt = e => FN.g.tg > 1 && e.tm >= 0 && FN.g.teams[e.tm].ms.some(m => m !== e && steht(m) && !m.wait);
  // ein Mensch bleibt Anführer, auch am Boden
  const fuehrer = T =>
    T.ms.find(m => m.mensch && !m.dead && !m.wait && !(m.air > 0)) ||
    T.ms.find(m => steht(m) && !m.wait && !(m.air > 0));
  function team(ms) {
    const { g } = FN;
    const T = { id: g.teams.length, ms, aus: false, place: 0, mensch: ms.some(m => m.mensch) };
    g.teams.push(T);
    for (const m of ms) m.tm = T.id;
    return T;
  }
  const fall = (e, by) => {
    if (e.down) out(e, by || e.kn);
    else if (kippt(e)) nieder(e, by);
    else out(e, by);
  };
  function nieder(e, by) {
    e.down = true;
    e.hal = 0;
    e.duck = false;
    e.kl = null;
    e.hp = 100;
    e.sh = 0;
    e.kn = by;
    e.hilfe = 0;
    e.halt = 0;
    e.hilft = null;
    e.rel = 0;
    e.mv = false;
    e.kx = e.ky = 0;
    melde('nieder', e, by);
  }
  function auf(e, by) {
    e.down = false;
    e.hp = 30;
    e.sh = 0;
    e.hilfe = 0;
    e.kn = null;
    by.hilfen = (by.hilfen || 0) + 1;
    melde('auf', e, by);
  }
  // Aufhelfen geht nur auf etwa gleicher Höhe, höchstens über eine einzelne Kante hinweg
  const helfbar = (e, o) => Math.abs(o.z - e.z) < 1.3;
  /* Aufhelfen dauert HILFE Sekunden. Wer am Boden liegt und keine Hilfe bekommt, verliert langsam Leben. */
  function bluten(dt) {
    const { g } = FN;
    for (const e of g.all) {
      const o = e.hilft;
      if (!o) continue;
      if (e.dead || e.down || e.air > 0 || o.dead || !o.down || !freund(e, o) || dist(e, o) > 80 || !helfbar(e, o)) {
        e.hilft = null;
        continue;
      }
      o.halt = 0.25;
      if ((o.hilfe += dt / HILFE) >= 1) {
        e.hilft = null;
        auf(o, e);
      }
    }
    for (const e of g.all) {
      if (e.dead || !e.down || (e.halt -= dt) > 0) continue;
      e.hilfe = Math.max(0, e.hilfe - dt * 0.6);
      e.hp -= BLUT * dt;
      if (e.hp <= 0) {
        out(e, e.kn);
        if (g.mode === 'end') return;
      }
    }
  }
  function hurt(e, d, by, x = e.x, y = e.y, hoch) {
    const { g } = FN;
    if (e.dead || (g.mode !== 'run' && g.mode !== 'seh') || freund(e, by)) return;
    if (hoch) d *= 1.2;
    if (by && !by.mensch && !e.mensch && !by.boss) d *= e.boss ? 0.15 : g.tempo;
    if (by && by !== e) by.dmg = (by.dmg || 0) + d;
    if (e.down) {
      e.hp -= d;
      e.ruhe = 0;
      treffer(e, d, by, x, y, hoch, false, false);
      if (e.hp <= 0) out(e, by || e.kn);
      return;
    }
    const s = Math.min(e.sh, d), vor = e.sh;
    e.sh -= s;
    e.hp -= d - s;
    e.last = by;
    e.ruhe = 0;
    treffer(e, d, by, x, y, hoch, s > 0, vor > 0 && e.sh <= 0);
    if (e.boss) {
      e.q.wut = 6;
      if (e.q.ph === 1 && e.hp < e.hpM / 2 && e.hp > 0) FN.boss.zorn(e);
    } else if (by && e.b) {
      e.b.tg = by;
      e.b.auf = 5;
      if (!e.npc && Math.random() < 0.4 && e.b.wc <= 0) {
        const a = e.a;
        e.a = Math.atan2(by.y - e.y, by.x - e.x);
        if (FN.schuss.wall(e)) e.b.wc = 3;
        e.a = a;
      }
    }
    if (e.hp <= 0) fall(e, by);
  }
  function treffer(e, d, by, x, y, hoch, blau, glas) {
    e.hit = 0.1;
    melde('tr', e, d, by, x, y, hoch, blau, glas);
  }
  function out(e, by) {
    const { g } = FN;
    raus(e, by);
    if (e.boss) {
      FN.boss.sieg(e, by);
      return;
    }
    if (e.wache) {
      FN.beute.drop(e.x, e.y, { k: pick(['sh', 'wd', 'hp']) });
      return;
    }
    const W = e.w.filter(Boolean).sort((a, b) => b.r - a.r)[0];
    if (W && e !== g.p) FN.beute.drop(e.x, e.y, { k: 'w', w: FN.beute.give(W.k, W.r) });
    if (e.crown) FN.beute.drop(e.x, e.y, { k: 'kr' });
    FN.beute.drop(e.x, e.y, { k: pick(['sh', 'hp', 'wd']) });
    e.down = false;
    e.hilft = null;
    const T = g.teams[e.tm];
    // keiner steht mehr: das ganze Team ist raus
    if (!T.aus && T.ms.every(m => m.dead || m.down)) {
      T.aus = true;
      T.place = g.teams.filter(t => !t.aus).length + 1;
      for (const m of T.ms) if (!m.dead) out(m, m.kn);
    }
    e.place = T.aus ? T.place : 0;
    melde('platz', e, T);
  }
  function raus(e, by) {
    e.dead = true;
    e.mv = false;
    if (by && by !== e && !e.wache) by.k++;
    melde('raus', e, by);
  }

  function person(n, c, o = {}) {
    return {
      n, c, x: 0, y: 0, z: 0, a: rnd(0, TAU), hp: 100, sh: 0, w: [null, null, null], i: 0, cd: 0, rel: 0, wood: 20,
      bcd: 0, walk: rnd(0, 9), hit: 0, k: 0, chop: 0, hop: 0, cl: 0, sd: 0, air: 0, grace: 0, ruhe: 9, kx: 0, ky: 0,
      tm: -1, lx: 0, ly: 0, hal: 0, ho: 0, duck: false, puste: GANG.ausdauer, kl: null, ...o,
    };
  }
  const kopf = () => ({
    tk: rnd(0, 0.4), go: null, tg: null, re: 1, wc: 0, side: Math.random() < 0.5 ? 1 : -1, st: 0, n: 0, auf: 0, err: 0,
  });
  const lebt = e => !e.dead && !e.wait && !(e.air > 0);
  return {
    melde, auge, freund, steht, nm, fuehrer, team, fall, nieder, auf, helfbar, bluten, hurt, treffer, out, raus, person,
    kopf, lebt,
  };
})();
