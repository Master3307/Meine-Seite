'use strict';
/* „Letzte Insel“: was man von einem Ereignis sieht und hört. Funken, Schrift, Ton und Ansagen. */
FN.effekte = (() => {
  const { BI, WP, RN } = FN.werte;
  const { polar } = FN.gelaende;
  const { auge, nm, freund } = FN.leute;
  const { nach } = FN.bewegung;
  const { flach } = FN.runde;
  const { sfx, A } = FN.klang;
  const { feed, say, noch, bar } = FN.anzeige;

  const konf = (x, y, n, v, l, cs) => {
    for (let i = 0; i < n; i++) {
      const [a, b] = polar(rnd(0, TAU), rnd(v * 0.2, v));
      FN.g.fx.push({ k: 'conf', x, y, vx: a, vy: b, l: rnd(l * 0.5, l), m: l, c: pick(cs), a: rnd(0, 6) });
    }
  };
  const ring = (x, y, s, l = 0.4, c = '#fff') => {
    FN.g.fx.push({ k: 'ring', x, y, l, m: l, s, c });
  };
  const beben = (o, v) => {
    const { g } = FN;
    if (dist(o, auge()) < 1000) g.shake = Math.max(g.shake, v);
  };
  /* Staub hinter den Füßen */
  const staub = e => {
    if (e.wet) return;
    for (let i = 0; i < 3; i++) {
      const l = rnd(0.3, 0.55);
      FN.g.fx.push({
        k: 'staub', x: e.x + rnd(-8, 8), y: e.y + rnd(-8, 8), vx: rnd(-26, 26) - e.lx * 0.12,
        vy: rnd(-26, 26) - e.ly * 0.12, l, m: l, s: rnd(5, 10), c: '#fff6dc', a: 0,
      });
    }
  };
  // In 2D steigen die Zahlen über die Karte nach oben
  flach.zahl = (x, dt) => (x.y -= 38 * dt);
  function funken(dt) {
    const { g } = FN;
    const q = 1 - nach(1.8, dt);
    for (const f of g.fx) {
      f.l -= dt;
      if (f.vx != null) {
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.vx *= q;
        f.a += dt * 6;
      }
    }
    g.fx = g.fx.filter(f => f.l > 0);
    for (const x of g.txt) {
      x.l -= dt;
      g.raum.zahl(x, dt);
    }
    g.txt = g.txt.filter(x => x.l > 0);
  }

  /* Für jedes Ereignis, das die Regeln melden: Funken, Schrift, Ton und Ansagen. Wer hier fehlt, geht nur den Server
     etwas an */
  FN.zeige = {
    /* Teams */
    nieder(e, by) {
      const { g } = FN;
      ring(e.x, e.y, 44, 0.45, '#ff4d8d');
      sfx.glass(e);
      const ich = by === g.p && !!by;
      feed(`<b class="${ich ? 'me' : ''}">${nm(by)}</b><i>▾</i><span>${nm(e)}</span>`);
      if (e === g.p) say('Am Boden! Kriech zu deinem Team.', 2800);
      else if (freund(e, g.p)) say(`${esc(e.n)} liegt am Boden`, 2000);
    },
    auf(e, by) {
      const { g } = FN;
      ring(e.x, e.y, 54, 0.5, '#7dffc0');
      sfx.take(1);
      if (e === g.p || by === g.p || freund(e, g.p)) feed(`<b class="me">${nm(by)}</b><i>✚</i><span>${nm(e)}</span>`);
    },
    raus(e, by) {
      const ich = by === FN.g.p && !!by;
      konf(e.x, e.y, e.boss ? 110 : 26, e.boss ? 420 : 240, e.boss ? 1.8 : 1.1, [
        '#ffe500', '#28d7ff', '#ff4d8d', '#fff', e.c[0],
      ]);
      sfx.gone(e);
      if (!e.wache || ich)
        feed(
          e.weg
            ? `<span>${nm(e)}</span><i>ist gegangen</i>`
            : `<b class="${ich ? 'me' : by && by.boss ? 'boss' : ''}">${nm(by)}</b><i>▸</i><span${e.boss ? ' class="boss"' : ''}>${nm(e)}</span>`
        );
      if (ich) sfx.frag();
    },
    /* Ein Team kann raus sein, die Runde kann vorbei sein */
    platz(e, T) {
      const { g } = FN;
      if (g.mode === 'end') return;
      const P = g.teams[g.p.tm],
        n = g.teams.filter(t => !t.aus).length;
      if (P.aus) FN.spiel.finish(P.place);
      else if (n === 1) FN.spiel.finish(1);
      else {
        if (e === g.p) FN.spiel.zusehen();
        if (T.aus) noch(n);
      }
    },
    /* Schüsse und Treffer */
    laedt(e) {
      if (e === FN.g.p) sfx.load(e.rel);
    },
    f(e, x, y, z, k) {
      FN.g.fx.push({ k: 'muz', x, y, z, a: e.a, pt: e.pt || 0, l: 0.06, m: 0.06 });
      sfx.shot(e, k);
    },
    prallt(b) {
      FN.g.fx.push({ k: 'muz', x: b.x, y: b.y, z: b.z, a: 0, pt: 0, l: 0.08, m: 0.08 });
    },
    splittert: o => sfx.chip(o),
    erde: b => konf(b.x, b.y, 2, 70, 0.3, BI[FN.g.I.bio(b.x, b.y)].cl),
    tr(e, d, by, x, y, hoch, blau, glas) {
      const { g } = FN;
      if (by === g.p || e === g.p)
        g.txt.push({
          x: x + rnd(-8, 8), y: y - 22, s: Math.round(d), c: blau ? '#5fe0ff' : hoch ? '#ffe500' : '#fff', l: 0.8,
          up: hoch,
        });
      if (glas) sfx.glass(e);
      if (e === g.p) {
        g.red = 0.35;
        sfx.hurt();
      } else if (by === g.p) sfx.mark(blau);
    },
    wa: o => sfx.wall(o),
    br(o) {
      konf(o.x, o.y, 10, 150, 0.6, ['#c98f4f', '#8a5a28', '#ffd9a0']);
      sfx.crash(o);
    },
    /* Sturm */
    sturm() {
      say('Der Sturm zieht sich zusammen');
      sfx.siren();
    },
    gleich: () => sfx.beep(),
    zap(e, d) {
      const { g } = FN;
      g.red = 0.2;
      sfx.zap();
      g.txt.push({ x: e.x, y: e.y - 24, s: Math.ceil(d), c: '#d6a2ff', l: 0.7 });
    },
    /* Bewegung */
    tritt(e, rutscht) {
      if (!rutscht) sfx.step(e);
      if (rutscht || e.hal === 1) staub(e);
    },
    klettert: e => sfx.climb(e),
    rutscht: e => sfx.rutsch(e),
    springt: e => sfx.step(e),
    schirm: () => sfx.jump(),
    landet: e => sfx.land(e),
    platscht: e => sfx.splash(e),
    gelandet(e) {
      ring(e.x, e.y, 60);
      e.wet ? sfx.splash(e) : sfx.land(e);
    },
    /* RxttenKoenig */
    wach(e) {
      A.i = A.beat = 0;
      sfx.roar(e);
      beben(e, 0.5);
      say('RxttenKoenig ist wach!', 1800);
    },
    zo(e, d, zs) {
      sfx.charge(e, d);
      if (!zs.length) ring(e.x, e.y, 90, d, '#ffd21f');
    },
    kranz(e) {
      sfx.boom(e, 0.5);
      beben(e, 0.25);
    },
    knall(z) {
      if (z.k === 'stampf') {
        sfx.boom(z);
        beben(z, 0.7);
        ring(z.x, z.y, z.r + 40, 0.45);
        konf(z.x, z.y, 24, 320, 0.7, ['#8f88ab', '#5f5879', '#cbc5e2']);
      } else {
        sfx.blitz(z);
        sfx.boom(z, 0.35);
        beben(z, 0.25);
        FN.g.fx.push({ k: 'blitz', x: z.x, y: z.y, l: 0.22, m: 0.22, s: rnd(0, 9) });
        ring(z.x, z.y, z.r + 14, 0.35, '#d9b3ff');
      }
    },
    wut(e, neu) {
      sfx.roar(e);
      beben(e, 0.8);
      ring(e.x, e.y, 260, 0.7, '#ff4d8d');
      for (const n of neu) ring(n.x, n.y, 50, 0.5, '#b04dff');
      if (dist(e, auge()) < 1300) say('RxttenKoenig wird wütend!', 1900);
    },
    /* wachen: die Wachen, die mit ihm aufgeben */
    sieg(e, by, wachen) {
      const { g } = FN;
      const c = g.I.chests.find(c => c.king);
      beben(e, 1);
      sfx.boom(e);
      if (by === g.p || dist(e, auge()) < 1400) sfx.king();
      for (const k of [120, 220, 340]) ring(e.x, e.y, k, 0.5 + k / 500, '#ffd21f');
      ring(c.x, c.y, 90, 0.8, '#ffd21f');
      for (const n of wachen) konf(n.x, n.y, 14, 160, 0.8, ['#7340e6', '#ffd21f', '#fff']);
      say(
        by === g.p
          ? 'RxttenKoenig besiegt! Die Schatztruhe ist offen'
          : `${by ? by.n : 'Jemand'} hat RxttenKoenig besiegt`,
        3600
      );
    },
    /* Beute, Truhen, Holz */
    nimm(p, o) {
      if (o.k === 'w') {
        say(`${WP[o.w.k].n}, ${RN[o.w.r]}`, 1200);
        sfx.take(o.w.r);
        bar();
      } else if (o.k === 'kr') {
        say('Königskrone! Mehr Tempo, und dein Schild lädt auf', 2800);
        sfx.king();
      } else o.k === 'sh' ? sfx.drink() : o.k === 'hp' ? sfx.heal() : sfx.wood();
    },
    tu(c) {
      sfx.chest(c.king || c.burg);
      konf(c.x, c.y, c.king ? 50 : 8, c.king ? 260 : 120, c.king ? 1.4 : 0.6, ['#ffe500', '#fff2a0', '#ffb01f']);
    },
    zu(p, dt) {
      const { g } = FN;
      if (p !== g.p || (g.zu = (g.zu || 0) - dt) > 0) return;
      g.zu = 3;
      say('Verschlossen. Erst musst du RxttenKoenig besiegen.', 2200);
    },
    ho(p, b) {
      const { g } = FN;
      p.chop = 0.3;
      b.z = 0.18;
      sfx.chop(b);
      if (b.t === 'rock' || p !== g.p) return;
      g.txt.push({ x: b.x, y: b.y - 20, s: '+8 Holz', c: '#ffd9a0', l: 0.7 });
      if (g.on) Netz.sag(['h', b.id]);
    },
    fa(b) {
      konf(b.x, b.y, 12, 170, 0.7, [b.t === 'tree' ? BI[FN.g.I.bio(b.x, b.y)].f[0] : '#c48a4a', '#8a5a28']);
      sfx.crash(b);
    },
  };
  return { ring, funken };
})();
