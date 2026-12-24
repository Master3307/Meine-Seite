'use strict';
/* „Letzte Insel“ online: die Runde läuft auf dem Server. Der Browser bewegt nur die eigene Figur und zeigt, was der
   Server meldet. Dazu der Warteraum. */
FN.online = (() => {
  const { LV, COL, KR, HILFE, WK, TEAM, ALLE, modus } = FN.werte;
  const { H, wet } = FN.gelaende;
  const { person, team, treffer, raus, nieder, auf } = FN.leute;
  const { haltung, stand, tritt, stellt, landen } = FN.bewegung;
  const { faellt, hacken, oeffnen } = FN.beute;
  const { salve, wand, bruch } = FN.schuss;
  const { hofstaat, sieg, wut, wache, kranz, drohe } = FN.boss;
  const { saat, island, quer } = FN.insel;
  const { flach, runde } = FN.runde;
  const { bar, noch, zuschauen } = FN.anzeige;

  const wer = id => FN.g.men[id] || null,
    teil = id => FN.g.I.ob.find(o => o.id === id);
  const winkel = a => Math.round((((a % TAU) + TAU) % TAU) * 1000);
  /* So gehen Ort und Strahlen in 2D über die Leitung, und das ist mit den anderen zu tun. Für 3D steht dasselbe in
     3d/online.js */
  Object.assign(flach, {
    sende: schuss,
    ort: p => [Math.round(p.x), Math.round(p.y), winkel(p.a)],
    strahlen: s => s.map(d => Math.round(d * 1000)),
    lage: ([, x, y, a, ...r]) => [[x, y, a / 1000], ...r], // Ort für die Spur, dahinter Zustand und Leben
    taucht(e) {
      e.z = H(e.x, e.y);
      e.wet = wet(e.x, e.y);
    },
    folgt(e, weg) {
      stand(e);
      tritt(e, weg);
    },
    schwebt() {},
    kommtAn: landen,
  });
  /* Eigener Schuss. Vorher erfährt der Server eine neue Haltung: im Sprint nimmt er keinen an */
  function schuss(e, s, sv) {
    const { raum, mh } = FN.g;
    if (haltung(e) !== mh) melden(0);
    Netz.sag(['f', ...raum.ort(e), Math.round(Netz.sicht() * 1000), ...raum.strahlen(s, sv)]);
  }
  /* spiel: fn oder f3 */
  function beitritt(d, spiel = 'fn') {
    const I = saat(d.saat, island);
    if (quer(I) !== d.quer) {
      Netz.getrennt(spiel, 4000);
      return false;
    }
    runde(I, LV[d.lv], d.a, d.q);
    const { g } = FN;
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
  /* Die anderen laufen auf der Spur, die der Server meldet. Wer weit weg ist, wird nicht gemeldet und ist
     unsichtbar */
  function andere(dt) {
    const { g } = FN;
    const T = Netz.sicht();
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
        g.raum.taucht(e);
        continue;
      }
      if (e.down) e.hilfe = e.gehilft ? Math.min(1, e.hilfe + dt / HILFE) : Math.max(0, e.hilfe - dt * 0.6);
      if (e.air > 0) {
        e.air = Math.max(0.01, e.air - dt);
        continue;
      }
      e.mv = e.lauf;
      g.raum.folgt(e, Math.hypot(e.x - x, e.y - y), dt);
    }
  }
  function melden(dt) {
    const { g } = FN;
    // eine neue Haltung geht sofort hinaus
    const h = haltung(g.p);
    if ((g.mode !== 'run' && g.mode !== 'fall') || ((g.mz = (g.mz || 0) - dt) > 0 && h === g.mh)) return;
    g.mz = Math.max(0, g.mz + 0.05);
    g.mh = h;
    const m = ['p', ...g.raum.ort(g.p), (g.p.mv ? 1 : 0) | (g.p.fs ? 2 : 0) | (h << 2)], s = m.join();
    if (s === g.ms && ++g.mt < 10) return;
    g.ms = s;
    g.mt = 0;
    Netz.sag(m);
  }
  const post = {
    t(T, ps, ich) {
      const { g } = FN;
      for (const l of ps) {
        const e = wer(l[0]);
        if (!e || e === g.p || e.dead) continue;
        const [ort, st, ...r] = g.raum.lage(l);
        Netz.spur(e, [T, ...ort]);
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
          g.raum.schwebt(e, st);
        } else if (e.air > 0) g.raum.kommtAn(e);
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
    f(id, x, y, a, k, r, ...s) {
      const e = wer(id);
      if (!e) return;
      if (e.wait) {
        e.x = x;
        e.y = y;
        e.z = H(x, y);
      }
      e.a = a / 1000;
      salve(
        e,
        x,
        y,
        e.z,
        WK[k],
        r,
        s.map(d => d / 1000),
        [],
        e.mensch ? 1 : 0.4
      );
    },
    it(id, x, y, k, ...r) {
      const o = { id, x, y, z: 0.25, k };
      if (k === 'w') o.w = { k: WK[r[0]], r: r[1], m: r[2] };
      else if (r[0]) o.big = 1;
      const l = FN.g.I.items,
        i = l.findIndex(o => o.id === id);
      if (i < 0) l.push(o);
      else l[i] = o;
    },
    iw(id, ich) {
      const { g } = FN;
      const l = g.I.items,
        i = l.findIndex(o => o.id === id);
      if (i < 0) return;
      const [o] = l.splice(i, 1);
      if (ich) {
        if (o.k === 'kr') g.p.crown = true;
        FN.zeige.nimm(g.p, o);
      }
    },
    waf(i, ws, rel) {
      const p = FN.g.p;
      p.w = ws.map((q, j) => {
        if (!q) return null;
        const W = { k: WK[q[0]], r: q[1], m: q[2] }, a = p.w[j];
        if (rel == null && a && a.k === W.k && a.r === W.r) W.m = a.m;
        return W;
      });
      if (i >= 0 && p.i !== i) {
        p.i = i;
        p.rel = 0;
      }
      if (rel != null) p.rel = rel / 100;
      bar();
    },
    tr(id, d, x, y, f) {
      const { g } = FN;
      const e = wer(id);
      g.p.dmg = (g.p.dmg || 0) + d;
      if (e) treffer(e, d, g.p, x, y, !!(f & 1), !!(f & 2), !!(f & 4));
    },
    au(d, x, y, f, by, hp, sh) {
      const p = FN.g.p;
      p.hp = hp;
      p.sh = sh;
      p.ruhe = 0;
      p.last = wer(by);
      treffer(p, d, p.last, x, y, !!(f & 1), !!(f & 2), !!(f & 4));
    },
    zap(d, hp) {
      const { g } = FN;
      g.p.hp = hp;
      g.p.ruhe = 0;
      g.p.last = null;
      FN.zeige.zap(g.p, d);
    },
    wa(id, x, y, a) {
      wand({ id, x, y, a: a / 1000 });
    },
    br(id) {
      const o = teil(id);
      if (o) bruch(o);
    },
    fa(id) {
      const o = teil(id);
      if (o) faellt(o);
    },
    ho(id, b) {
      const e = wer(id), o = teil(b);
      if (e && o && e !== FN.g.p) hacken(e, o);
    },
    tu(id) {
      const c = FN.g.I.chests.find(c => c.id === id);
      if (c) oeffnen(c);
    },
    raus(id, by, n) {
      const e = wer(id);
      if (!e || e.dead) return;
      if (by === -2) e.weg = 1;
      e.last = wer(by);
      raus(e, e.last);
      if (e.boss) sieg(e, e.last);
      else if (!e.wache && !FN.g.p.dead) noch(n);
    },
    st(...a) {
      KR.forEach((k, i) => (FN.g.st[k] = a[i]));
    },
    nieder(id, by) {
      const e = wer(id);
      if (!e || e.dead || e.down) return;
      e.last = wer(by);
      nieder(e, e.last);
    },
    auf(id, by) {
      const e = wer(id), b = wer(by);
      if (e && b && e.down) auf(e, b);
    },
    tot(a) {
      FN.spiel.zusehen();
      const e = wer(a);
      if (e) {
        FN.g.auge = e;
        zuschauen();
      }
    },
    wach() {
      FN.zeige.wach(FN.g.boss);
    },
    wut(ps) {
      wut(
        FN.g.boss,
        ps.map(p => wache(...p))
      );
    },
    kranz(a) {
      kranz(FN.g.boss, a / 1000);
    },
    zo(d, zs) {
      drohe(
        FN.g.boss,
        d / 100,
        zs.map(([b, x, y, r, l]) => ({ k: b ? 'blitz' : 'stampf', x, y, r, l: l / 100, m: l / 100 }))
      );
    },
    stoss(x, y) {
      const { g } = FN;
      g.p.kx = x;
      g.p.ky = y;
    },
    zurueck(x, y) {
      const { g } = FN;
      g.p.x = x;
      g.p.y = y;
      g.p.kl = null;
      stand(g.p);
    },
    ab(x, y) {
      if (FN.g.mode === 'fly') FN.schritt.ab(x, y);
    },
    ende(place, k, a) {
      const { g } = FN;
      g.p.k = k;
      g.auge = wer(a);
      FN.spiel.finish(place);
    },
    auge(id) {
      FN.g.auge = wer(id);
      zuschauen();
    },
    aus(id) {
      const { g } = FN;
      const e = wer(id);
      g.aus = true;
      if (g.mode === 'seh' && ST.mode !== 'over')
        over(
          `<div class="box small"><h2>Runde vorbei</h2><p>${e ? (g.tg > 1 ? `Das Team von ${esc(e.n)} hat gewonnen.` : esc(e.n) + ' ist als Letzter auf der Insel.') : 'Von euch ist keiner mehr übrig.'}</p><div class="stack"><button class="btn" data-act="nochmal">Nochmal</button><button class="btn alt" data-act="menu">Zur Lobby</button></div></div>`
        );
      const b = $('menu').querySelector('[data-act=seh]');
      if (b) b.remove();
    },
  };
  /* Warteraum. leute: [Nummer, Name, Farbe, bereit, Team], rest: Sekunden bis zum Start oder null, lv: Schwierigkeit,
     drin: wie viele noch in einer Runde sind, m: Teamgröße, fu: je Team, ob Computer die freien Plätze füllen. Gezeigt
     werden die belegten Teams und ein freies zum Beitreten. */
  function raum(leute, ich, rest, lv, drin, m = 1, fu = []) {
    const b = leute.find(l => l[0] === ich),
      mt = b ? b[4] : 0,
      li = l => Netz.platz({ farbe: Netz.FARBE[l[2]], name: l[1], du: l[0] === ich, ok: l[3] });
    let liste = `<ul>${leute.map(li).join('')}</ul>`;
    if (m > 1) {
      const T = fu.map((_, t) => leute.filter(l => l[4] === t)),
        frei = T.findIndex(l => !l.length);
      liste = `<div class="teams">${T.map((l, t) => (l.length || t === frei ? `<section class="${t === mt ? 'mein' : ''}"><h3>Team ${t + 1} <small>${l.length}/${m}</small></h3><ul>${l.map(li).join('')}</ul>${t === mt ? `<button class="tog" data-act="nz-fuell" aria-pressed="${!!fu[t]}">Mit Computern auffüllen <b>${fu[t] ? 'Ja' : 'Nein'}</b></button>` : l.length < m ? `<button class="btn alt" data-act="nz-team" data-t="${t}">Beitreten</button>` : ''}</section>` : '')).join('')}</div>`;
    }
    Netz.raum({
      titel: `Warteraum ${TEAM[m - 1] || ''}`,
      oben:
        liste + (drin ? `<p class="nzh">${drin === 1 ? 'Einer ist' : drin + ' sind'} noch in einer Runde.</p>` : ''),
      unten: `<p class="nzh">Computer füllen auf ${ALLE} Spieler auf${m > 1 ? ', Gegnerteams sind immer voll' : ''}. Schwierigkeit: ${LV[lv].n}.</p>`,
      an: b && b[3],
      rest,
      los: 'nz-bereit',
      raus: ['menu', 'Zurück'],
      ruhe: 'Drück auf Bereit, dann geht es los.',
    });
  }
  /* Verbinden. eigen: was in 3D anders ankommt, beginn: startet die Runde */
  function los(spiel = 'fn', eigen = {}, beginn = play) {
    const hand = { ...post, ...eigen }, h = {
      raum: (...a) => {
        FN.g = null;
        raum(...a);
      },
      start: d => beginn(d),
      weg: c => Netz.getrennt(spiel, c),
    };
    for (const k in hand)
      h[k] = (...a) => {
        if (FN.g && FN.g.on) hand[k](...a);
      };
    Netz.auf(['hallo', FASSUNG, spiel, S.name, S.lvl.fn, modus()], h);
  }
  return { wer, winkel, schuss, beitritt, andere, melden, los };
})();
