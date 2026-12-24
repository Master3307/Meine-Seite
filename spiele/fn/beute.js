'use strict';
/* „Letzte Insel“: Beute. Waffen auslosen, Dinge aufheben und tauschen, Truhen öffnen, Holz hacken.
   Läuft auch auf dem Server. */
FN.beute = (() => {
  const { WP } = FN.werte;
  const { off, del } = FN.gelaende;
  const { melde } = FN.leute;
  const { shove } = FN.bewegung;

  const give = (k, r) => ({ k, r, m: WP[k].mag }),
    loot = (lo = 0, hi = 4) => {
      const r = Math.random(), q = r < 0.34 ? 0 : r < 0.62 ? 1 : r < 0.82 ? 2 : r < 0.95 ? 3 : 4;
      return give(pick(['pistole', 'sturm', 'sturm', 'schrot', 'schrot', 'fern']), clamp(q, lo, hi));
    };
  const drop = (x, y, o, r = 34) => {
    const { g } = FN;
    const [u, v] = off(x, y, rnd(0, TAU), r), q = { id: g.nr++, x: u, y: v, z: 0.25, ...o };
    for (let i = 0; i < 5 && shove(q); i++);
    g.I.items.push(q);
    melde('it', q);
  };
  /* Höhe, in der eine Truhe oder ein Gegenstand liegt. Sie bleibt für die ganze Runde gleich */
  const liegt = o => o.z3 ?? (o.z3 = FN.g.raum.oben(o.x, o.y)),
    // Beute und Truhen erreicht man nur auf etwa gleicher Höhe, nicht über eine Kante hinweg
    greifbar = (p, o) => Math.abs(liegt(o) - p.z) < 0.9;
  /* Sachen am Boden einsammeln. Zurück kommt die Waffe, gegen die man tauschen könnte. Online sucht der Browser nur
     danach. */
  function pickup(p) {
    const { g } = FN;
    const I = g.I;
    let offer = null, weg = false;
    for (const o of I.items) {
      if (o.z > 0 || dist(o, p) > (o.big || o.k === 'kr' ? 42 : 34) || !greifbar(p, o) || (g.on && o.k !== 'w'))
        continue;
      if (o.k === 'w') {
        const f = p.w.indexOf(null),
          same = p.w.findIndex(x => x && x.k === o.w.k && x.r < o.w.r);
        if (f < 0 && same < 0) {
          if (!offer || o.w.r > offer.w.r) offer = o;
          continue;
        }
        if (g.on) continue;
        if (f >= 0) {
          p.w[f] = o.w;
          if (!p.w[p.i] || o.w.r > 4) p.i = f;
        } else p.w[same] = o.w;
      } else if (o.k === 'kr') p.crown = true;
      else if (o.k === 'sh' && p.sh < 100) p.sh = Math.min(100, p.sh + (o.big ? 100 : 50));
      else if (o.k === 'hp' && p.hp < 100) p.hp = Math.min(100, p.hp + (o.big ? 100 : 45));
      else if (o.k === 'wd' && p.wood < 200) p.wood = Math.min(200, p.wood + (o.big ? 100 : 30));
      else continue;
      o.gone = weg = true;
      melde('nimm', p, o);
    }
    if (weg) I.items = I.items.filter(o => !o.gone);
    return offer;
  }
  const tausch = (p, o) => {
    const old = p.w[p.i];
    p.w[p.i] = o.w;
    o.w = old;
    p.rel = 0;
    melde('it', o);
  };
  /* Truhe öffnen: in der Burg liegt Besseres, in der Schatztruhe das Beste */
  function oeffnen(c) {
    c.open = 1;
    melde('tu', c);
    if (FN.g.on) return;
    if (c.king)
      for (const o of [
        { k: 'w', w: give('sturm', 4) }, { k: 'w', w: give(pick(['schrot', 'fern']), 4) }, { k: 'sh', big: 1 },
        { k: 'hp', big: 1 }, { k: 'wd', big: 1 },
      ])
        drop(c.x, c.y, o, rnd(44, 74));
    else {
      drop(c.x, c.y, { k: 'w', w: loot(c.burg ? 2 : 0) });
      drop(c.x, c.y, { k: 'sh' });
      drop(c.x, c.y, { k: Math.random() < 0.5 ? 'hp' : 'wd' });
    }
  }
  /* Wer kurz vor einer Truhe stehen bleibt, öffnet sie */
  function truhen(ps, dt) {
    const { g } = FN;
    for (const c of g.I.chests) {
      if (c.open) continue;
      const p = ps.find(p => dist(c, p) < (c.king ? 60 : 46) && greifbar(p, c));
      if (!p) {
        if (c.p > 0) c.p = Math.max(0, c.p - dt);
      } else if (c.lock) melde('zu', p, dt);
      else if (c.p < 1 && (c.p += dt / 0.55) >= 1) {
        p.truhen = (p.truhen || 0) + 1;
        if (g.on) c.p = 1;
        else oeffnen(c);
      }
    }
  }
  /* Bäume, Holzstapel und Kisten geben Holz */
  const hart = b => b.t === 'tree' || b.t === 'rock' || b.s === 'holz' || b.s === 'kiste';
  function hacken(p, b) {
    melde('ho', p, b);
    if (FN.g.on || b.t === 'rock') return;
    if (b.hp == null) b.hp = b.s === 'holz' ? 8 : 3;
    p.wood = Math.min(200, p.wood + 8);
    if (--b.hp <= 0) faellt(b);
  }
  function faellt(b) {
    del(FN.g.I, b);
    melde('fa', b);
  }
  return { give, loot, drop, liegt, pickup, tausch, oeffnen, truhen, hart, hacken, faellt };
})();
