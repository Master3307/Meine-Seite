'use strict';
/* „Letzte Insel“: Leisten, Waffen, Team, Ansagen und das Ergebnis über dem Bild, in 2D und 3D. */
FN.anzeige = (() => {
  const { WP, RN, BI, RAR, STORM, GANG } = FN.werte;
  const { auge } = FN.leute;
  const { hush } = FN.klang;
  const { map } = FN.karte;

  const noch = n => {
    if (n === 10 || n === 5) say(FN.g.tg > 1 ? `Noch ${n} Teams übrig` : `Noch ${n} übrig`, 1500);
  };
  const feed = s => {
    const f = $('fnFeed');
    if (!f) return;
    const d = document.createElement('div');
    d.innerHTML = s;
    f.prepend(d);
    while (f.children.length > 4) f.lastChild.remove();
    setTimeout(() => d.remove(), 5200);
  };
  const say = (m, ms = 2200) => {
    put('fnMsg', m);
    clearTimeout(say.t);
    say.t = setTimeout(() => put('fnMsg', ''), ms);
  };
  function result() {
    const { g } = FN;
    const p = g.place, r = S.rec.fn, bk = g.boss.dead && g.boss.last === g.p, l = g.p.last;
    hush();
    over(
      `<div class="box"><h2>${p === 1 ? (g.tg > 1 ? 'Euer Team gewinnt!' : 'Letzter auf der Insel!') : `Platz ${p} von ${g.teams.length}`}</h2><p>${p === 1 ? (bk ? 'Alle anderen sind raus, sogar RxttenKoenig. Die Insel gehört dir.' : g.boss.dead ? 'Alle anderen sind raus.' : 'Alle anderen sind raus. Nur RxttenKoenig sitzt noch in seiner Burg.') : bk ? 'Du hast RxttenKoenig besiegt. Respekt!' : l ? (l.boss ? 'RxttenKoenig hat seine Burg verteidigt.' : l.wache ? 'Die Wachen der Königsburg waren schneller.' : `Ausgeschaltet von ${esc(l.n)}.`) : 'Der Sturm war schneller.'}</p><dl class="res"><div><dt>Ausgeschaltet</dt><dd>${g.p.k}</dd></div><div><dt>Überlebt</dt><dd>${Math.floor(g.time / 60)}:${String(Math.floor(g.time % 60)).padStart(2, '0')}</dd></div><div><dt>Bester Platz</dt><dd>${r.best}</dd></div><div><dt>Siege</dt><dd>${r.wins}</dd></div><div><dt>Schaden</dt><dd>${Math.round(g.p.dmg || 0)}</dd></div>${g.tg > 1 ? `<div><dt>Aufgeholfen</dt><dd>${g.p.hilfen || 0}</dd></div>` : ''}</dl><div class="stack row">${g.on ? `<button class="btn" data-act="nochmal">Nochmal</button>${!g.aus && g.all.some(e => e !== g.p && e.mensch && !e.dead) ? '<button class="btn alt" data-act="seh">Zuschauen</button>' : ''}` : '<button class="btn" data-act="start">Nochmal</button>'}<button class="btn alt" data-act="menu">Zur Lobby</button></div></div>`
    );
  }
  function angebot(o) {
    FN.g.offer = o;
    const b = $('fnSwap');
    if (b) {
      const v = o ? `${WP[o.w.k].n} (${RN[o.w.r]}) nehmen` + (ST.touch ? '' : ' [E]') : '';
      b.hidden = !v;
      if (v) put('fnSwap', v);
    }
  }
  function hilfe(o, an) {
    const { g, t } = FN;
    const p = g.p, z = an ? o : null;
    if (p.hilft !== z || (g.on && z && t - (g.hz || 0) > 0.5)) {
      p.hilft = z;
      g.hz = t;
      if (g.on) Netz.sag(['hilf', z ? z.id : -1]);
    }
    const b = $('fnHilf');
    if (b && b.hidden === !!o) b.hidden = !o;
  }
  /* Wo bin ich? Name des Ortes oder der Landschaft, dazu das passende Wetter */
  function ortschaft(dt) {
    const { g } = FN;
    const p = auge(), b = g.I.bio(p.x, p.y);
    if (g.mode === 'fly' || g.mode === 'fall') {
      g.wa = 0;
      g.wb = b;
      return;
    }
    g.wa = clamp(g.wa + (g.wb === b ? dt : -dt) * 1.2, 0, 1);
    if (!g.wa) g.wb = b;
    if ((g.locT -= dt) > 0) return;
    g.locT = 0.3;
    const q = g.I.poi.find(q => Math.hypot(q.x - p.x, q.y - p.y) < q.R),
      n = q ? q.n : BI[b].n;
    if (n === g.loc) return;
    g.loc = n;
    put('fnLoc', n);
    if (q && !q.da) {
      q.da = 1;
      if (!$('fnMsg').textContent) say(n, 1600);
    }
  }

  function bar() {
    const { g } = FN;
    const b = $('fnBar');
    if (!b || !g) return;
    b.innerHTML = g.p.w
      .map(
        (W, i) =>
          `<button data-hud="slot" data-i="${i}" class="${i === g.p.i ? 'on' : ''}${W && W.r > 4 ? ' my' : ''}" style="--r:${W ? RAR[W.r] : '#3a5a9c'}" aria-label="${W ? WP[W.k].n : 'Leer'}"><small>${i + 1}</small>${W ? `<svg viewBox="0 0 60 30" aria-hidden="true">${ICON[W.k]}</svg><em id="fnA${i}">${W.m}</em>` : ''}</button>`
      )
      .join('');
  }
  const ICON = {
    pistole: '<path d="M14 8h30v7H30l-2 4h-5l-3 8h-8l3-12h-1z"/>',
    sturm: '<path d="M3 11h9l3-3h26v3h15v4H42l-3 3h-5l-3 8h-6l2-8h-6l-3 6h-6l2-8H3z"/>',
    schrot: '<path d="M2 14l12-5h42v5H38v4H24l-3 2H11l-6 4H2z"/>',
    fern: '<path d="M2 15l11-4h8V7h14v4h23v3H36l-4 4h-5l-3 6h-5l2-6H12l-6 3H2z"/>',
    koenig: '<path d="M2 12h8l4-4h18l3-5 4 5h8l11 4-11 4h-9l-3 4h-6l-3 7h-6l2-7h-6l-4 5H6l3-8H2z"/>',
  };
  function hud() {
    const { g } = FN;
    const p = auge(), s = g.st, B = g.boss, on = B.q.on;
    put('fnN', g.all.filter(e => !e.dead).length);
    put('fnK', g.p.k);
    put('fnW', g.p.wood);
    const T = s.ph >= STORM.length ? 0 : s.wait > 0 ? s.wait : s.sh;
    put('fnT', s.ph >= STORM.length ? 'Finale' : (s.wait > 0 ? 'Sturm in ' : 'Sturm: ') + Math.ceil(T) + ' s');
    $('fnT').classList.toggle('hot', !(s.wait > 0));
    $('fnHp').style.setProperty('--v', clamp(p.hp, 0, 100) + '%');
    $('fnSh').style.setProperty('--v', p.sh + '%');
    put('fnHpN', Math.max(0, Math.ceil(p.hp)));
    put('fnShN', Math.ceil(p.sh));
    $('fnHp').classList.toggle('unten', !!p.down);
    const a = $('fnAd');
    a.style.setProperty('--v', clamp(g.p.puste / GANG.ausdauer, 0, 1) * 100 + '%');
    a.classList.toggle('weg', g.p.puste >= GANG.ausdauer || p !== g.p);
    a.classList.toggle('matt', !!g.p.matt);
    if (ST.touch)
      for (const [id, an] of [['fnKe', g.eil], ['fnKd', g.p.duck], ['fnKz', g.zielt]]) {
        const b = $(id);
        if (b) b.setAttribute('aria-pressed', !!an);
      }
    const W = p.w[p.i], e = p === g.p && $('fnA' + p.i);
    if (W && e) {
      const v = p.rel > 0 ? '…' : W.m;
      if (e.textContent !== String(v)) e.textContent = v;
    }
    const b = $('fnB');
    if (b) b.classList.toggle('off', p.wood < 10 || !!p.down);
    teamleiste();
    const k = $('fnBoss');
    if (k.hidden === on) k.hidden = !on;
    if (on) {
      k.style.setProperty('--v', clamp((B.hp / B.hpM) * 100, 0, 100) + '%');
      k.style.setProperty('--s', clamp((B.sh / B.shM) * 100, 0, 100) + '%');
      k.classList.toggle('wild', B.q.ph === 2);
    }
    map();
  }
  /* Karte: plan zeichnet die Insel, lage den Sturm, die Krone und den eigenen Standort */
  /* Mitspieler oben links: Name, Schild, Leben, am Boden rot */
  function teamleiste() {
    const { g } = FN;
    const el = $('fnTeam');
    if (!el) return;
    const ms = g.tg > 1 ? g.teams[g.p.tm].ms.filter(m => m !== g.p) : [];
    if (el.dataset.n !== String(ms.length)) {
      el.dataset.n = ms.length;
      el.innerHTML = ms.map((m, i) => `<div id="fnTm${i}"><b>${esc(m.n)}</b><i><u></u><s></s></i></div>`).join('');
    }
    ms.forEach((m, i) => {
      const d = $('fnTm' + i);
      if (!d) return;
      const k = m.dead ? 'tot' : m.down ? 'unten' : '';
      if (d.className !== k) d.className = k;
      d.style.setProperty('--h', clamp(m.dead ? 0 : m.hp, 0, 100) + '%');
      d.style.setProperty('--s', clamp(m.dead || m.down ? 0 : m.sh, 0, 100) + '%');
    });
  }
  /* Nach dem Ausscheiden zuschauen: Klick oder Leertaste wechselt zum Nächsten */
  function zuschauen() {
    const { g } = FN;
    const e = $('fnSeh');
    if (!e) return;
    const an = g.mode === 'seh' && !!g.auge;
    $('hud').classList.toggle('seh', an);
    e.hidden = !an;
    if (an) put('fnSeh', `Du siehst ${g.auge === g.p ? 'die Insel' : g.auge.n}` + (ST.touch ? '' : ' [Leertaste]'));
  }
  return { noch, feed, say, result, angebot, hilfe, ortschaft, bar, hud, zuschauen };
})();
