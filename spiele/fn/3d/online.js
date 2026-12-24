'use strict';
/* „Letzte Insel“ in 3D online: eigene Warteräume (Spiel f3), die Nachrichten tragen Höhe und Neigung. */
FN.online3 = (() => {
  const { LV, COL, KR, HILFE, WK } = FN.werte;
  const { wet, H } = FN.gelaende;
  const { person, team } = FN.leute;
  const { haltung, tritt, stellt } = FN.bewegung;
  const { salve } = FN.schuss;
  const { hofstaat, kranz } = FN.boss;
  const { saat, island, quer } = FN.insel;
  const { runde } = FN.runde;
  const { gross } = FN.karte;
  const { ring } = FN.effekte;
  const { post, wer } = FN.online;
  const { K } = FN.kamera;
  const R = FN.hoehe;

  R.raum.sende = sende;
  function beitritt3(d) {
    const I = saat(d.saat, island);
    if (quer(I) !== d.quer) {
      Netz.getrennt('f3', 4000);
      return false;
    }
    runde(I, LV[d.lv], d.a, d.q);
    const g = FN.g;
    g.on = true;
    g.T0 = d.T0;
    g.tg = d.tg;
    g.all = d.leute.map(([n, f, m]) => person(n, COL[f], { mensch: !!m, wait: true }));
    const tms = [];
    d.leute.forEach((l, i) => (tms[l[3]] = tms[l[3]] || []).push(g.all[i]));
    for (let i = 0; i < tms.length; i++) team(tms[i] || []);
    g.p = g.all[d.ich];
    g.p.wait = false;
    hofstaat(d.hp);
    for (const e of g.npc) e.wait = true;
    KR.forEach((k, i) => (g.st[k] = d.st[i]));
    return true;
  }
  const ort3 = e => [
    Math.round(e.x), Math.round(e.y), Math.round(e.z * 100), Math.round((((e.a % TAU) + TAU) % TAU) * 1000),
    Math.round((e.pt || 0) * 1000),
  ];

  function sende(e, s, sv) {
    if (haltung(e) !== FN.g.mh) melden3(0);
    Netz.sag([
      'f',
      ...ort3(e),
      Math.round(Netz.sicht() * 1000),
      ...s.flatMap((d, i) => [Math.round(d * 1000), Math.round((sv[i] || 0) * 1000)]),
    ]);
  }
  function melden3(dt) {
    const g = FN.g, h = haltung(g.p);
    if ((g.mode !== 'run' && g.mode !== 'fall') || ((g.mz = (g.mz || 0) - dt) > 0 && h === g.mh)) return;
    g.mz = Math.max(0, g.mz + 0.05);
    g.mh = h;
    const m = ['p', ...ort3(g.p), (g.p.mv ? 1 : 0) | (g.p.fs ? 2 : 0) | (h << 2)], s = m.join();
    if (s === g.ms && ++g.mt < 10) return;
    g.ms = s;
    g.mt = 0;
    Netz.sag(m);
  }
  function andere3(dt) {
    const g = FN.g, T = Netz.sicht();
    for (const e of g.men) {
      if (e === g.p || e.dead) continue;
      const l = e.sp;
      if (!l || T - l[l.length - 1][0] > 0.6) {
        e.wait = true;
        e.sp = null;
        e.air = 0;
        if (e.boss) e.q.on = false;
        continue;
      }
      if (l[0][0] > T && e.wait) continue;
      const neu = e.wait, x = e.x, y = e.y;
      Netz.folge(e, T);
      e.hit -= dt;
      e.hop -= dt;
      e.chop = Math.max(0, e.chop - dt);
      if (neu) {
        e.wait = false;
        e.zv = e.z;
        e.gr = true;
        continue;
      }
      if (e.down) e.hilfe = e.gehilft ? Math.min(1, e.hilfe + dt / HILFE) : Math.max(0, e.hilfe - dt * 0.6);
      if (e.air > 0) {
        e.air = Math.max(0.01, e.air - dt);
        continue;
      }
      const bo = R.boden(e.x, e.y, e.z);
      e.gr = e.z <= bo + 0.06;
      e.vz = e.gr ? 0 : (e.z - (e.zl ?? e.z)) / Math.max(dt, 1e-3);
      e.zl = e.z;
      e.wet = e.gr && wet(e.x, e.y) && e.z < H(e.x, e.y) - 0.1;
      e.mv = e.lauf;
      if (e.gr) tritt(e, Math.hypot(e.x - x, e.y - y));
    }
  }
  const post3 = {
    ...post,
    t(T, ps, ich) {
      const g = FN.g;
      for (const [id, x, y, z, a, pt, st, ...r] of ps) {
        const e = wer(id);
        if (!e || e === g.p || e.dead) continue;
        Netz.spur(e, [T, x, y, a / 1000, z / 100, pt / 1000]);
        e.z3 = 1;
        e.lauf = !!(st & 1);
        stellt(e, (st >> 8) & 7);
        if (st & 2) e.hit = 0.1;
        e.crown = !!(st & 4);
        if (e.boss) e.q.on = !!(st & 8);
        if (!e.down && st & 32) e.hilfe = 0;
        e.down = !!(st & 32);
        e.gehilft = !!(st & 64);
        if (st & 16) {
          e.air = r.shift() / 100;
          e.dauer = r.shift() / 100;
          e.fs = st & 128 ? 1 : 0;
          e.ab = 0;
        } else if (e.air > 0) {
          e.air = 0;
          e.fs = 0;
          ring(e.x, e.y, 60);
        }
        if (r.length) {
          [e.hp, e.sh] = r;
          e.i = 0;
          e.w = [r[2] < 0 ? null : { k: WK[Math.floor(r[2] / 10)], r: r[2] % 10, m: 1 }, null, null];
        }
      }
      if (ich) {
        [g.p.hp, g.p.sh, g.p.wood] = ich;
        const f = ich[3] | 0, p = g.p;
        if (!p.down && f & 1) p.hilfe = 0;
        p.down = !!(f & 1);
        p.gehilft = !!(f & 2);
      }
    },
    f(id, x, y, z, a, pt, k, r, ...q) {
      const e = wer(id);
      if (!e) return;
      if (e.wait) {
        e.x = x;
        e.y = y;
        e.z = e.zv = z / 100 - R.mund(e);
      }
      e.a = a / 1000;
      e.pt = pt / 1000;
      const s = [], sv = [];
      for (let i = 0; i + 1 < q.length; i += 2) {
        s.push(q[i] / 1000);
        sv.push(q[i + 1] / 1000);
      }
      salve(e, x, y, z / 100, WK[k], r, s, sv, e.mensch ? 1 : 0.4);
    },
    zurueck(x, y, z) {
      const p = FN.g.p;
      p.x = x;
      p.y = y;
      p.z = p.zv = z / 100;
      p.vz = 0;
      p.kl = null;
    },
    ab(x, y) {
      const g = FN.g;
      if (g.mode === 'fly') {
        R.ab3(g.p, x, y);
        g.p.zv = g.p.z;
        g.p.a = K.yaw;
        g.mode = 'fall';
        $('fnGo').hidden = true;
        gross(false);
      }
    },
    kranz(a) {
      const g = FN.g;
      if (g.boss) kranz(g.boss, a / 1000);
    },
  };
  return { beitritt3, ort3, andere3, melden3, post3 };
})();
