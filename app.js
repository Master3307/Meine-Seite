'use strict';
/* Seite: Weltwechsel, Menüs, Statistik, Essensrechner, Quiz */
{
  const NAME = { bf: 'Battlefront 2', fn: 'Fortnite', mc: 'Minecraft' },
    HASH = { bf: 'battlefront', fn: 'fortnite', mc: 'minecraft' },
    root = document.documentElement;
  const min = n => n + (n === 1 ? ' Minute' : ' Minuten');
  let stats = null;

  /* Weltwechsel */
  function world(w, hash) {
    if (ST.g && ST.g.quit) ST.g.quit();
    if (ST.g && ST.g.leave) ST.g.leave();
    S.w = w;
    root.dataset.w = w;
    ST.g = GAMES[w];
    fit();
    toMenu();
    if (hash) {
      const s = $('stage');
      s.classList.remove('sw');
      void s.offsetWidth;
      s.classList.add('sw');
    }
    document.querySelectorAll('[data-go]').forEach(b => b.setAttribute('aria-pressed', b.dataset.go === w));
    $('cv').setAttribute(
      'aria-label',
      { bf: 'Spielfeld „Stellung halten“', fn: 'Spielfeld „Letzte Insel“', mc: 'Spielfeld „Meine Kraft“' }[w]
    );
    if (GAMES[w].report) GAMES[w].report();
    if (window.Konto) Konto.zeige(true);
    eat();
    save();
    if (hash) location.hash = HASH[w];
  }
  document.querySelectorAll('[data-go]').forEach(
    b =>
      (b.onclick = () => {
        if (b.dataset.go !== S.w) world(b.dataset.go, true);
      })
  );
  const fromHash = () => Object.keys(HASH).find(k => '#' + HASH[k] === location.hash);
  addEventListener('hashchange', () => {
    const w = fromHash();
    if (w && w !== S.w) world(w);
  });

  /* Menü- und HUD-Knöpfe */
  $('menu').addEventListener('click', e => {
    const l = e.target.closest('[data-lvl]');
    if (l) {
      S.lvl[S.w] = +l.dataset.lvl;
      save();
      l.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === l));
      Snd.klick(440, 520, 0.05, 0.03);
      return;
    }
    const b = e.target.closest('[data-act]');
    if (!b || b.disabled) return;
    const a = b.dataset.act;
    Snd.klick();
    if (a === 'menu') toMenu();
    else if (a === 'resume') resume();
    else ST.g.act(a, b);
  });
  let tapped = 0;
  $('hud').addEventListener('pointerdown', e => {
    tapped = performance.now();
    const b = e.target.closest('[data-hud],[data-hold]');
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    if (b.dataset.hold) {
      ST.g.hold(b.dataset.hold, true);
      b.setPointerCapture(e.pointerId);
      return;
    }
    if (ST.mode === 'play') ST.g.hudAct(b.dataset.hud, b);
  });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'])
    $('hud').addEventListener(n, e => {
      const b = e.target.closest('[data-hold]');
      if (b) ST.g.hold(b.dataset.hold, false);
    });
  $('hud').addEventListener('click', e => {
    if (performance.now() - tapped > 900) {
      const b = e.target.closest('[data-hud]');
      if (b && ST.mode === 'play') ST.g.hudAct(b.dataset.hud, b);
    }
  });
  $('b-pause').onclick = () => (ST.mode === 'play' ? pause() : resume());
  const snd = () => {
    $('b-snd').setAttribute('aria-pressed', S.snd);
    $('b-mus').setAttribute('aria-pressed', S.mus !== false);
  };
  const tonKnopf = (id, f) => {
    $(id).onclick = () => {
      f();
      snd();
      save();
      Snd.ok();
      if (ST.mode === 'play') $('cv').focus({ preventScroll: true });
    };
  };
  // Musik gibt es in Battlefront und Minecraft
  tonKnopf('b-snd', () => {
    S.snd = !S.snd;
  });
  tonKnopf('b-mus', () => {
    S.mus = S.mus === false;
  });
  if (document.fullscreenEnabled && $('stage').requestFullscreen) {
    $('b-full').hidden = false;
    $('b-full').onclick = async () => {
      try {
        document.fullscreenElement ? await document.exitFullscreen() : await $('stage').requestFullscreen();
      } catch (e) {
        $('b-full').hidden = true;
      }
      if (ST.mode === 'play') $('cv').focus({ preventScroll: true });
    };
  }
  $('skinFile').onchange = e => {
    const f = e.target.files[0];
    if (f) GAMES.mc.readSkin(f);
    e.target.value = '';
  };
  new ResizeObserver(() => {
    if (ST.g) fit();
  }).observe($('stage'));
  new IntersectionObserver(
    e => {
      ST.seen = e[0].isIntersecting;
      if (!ST.seen) pause();
    },
    { threshold: 0.08 }
  ).observe($('stage'));
  let skinOn = false;
  new IntersectionObserver(e => {
    skinOn = e[0].isIntersecting;
  }).observe($('skin'));
  setInterval(
    () => {
      if (skinOn && S.w === 'mc' && !document.hidden) GAMES.mc.show();
    },
    calm ? 1000 : 50
  );

  /* Fortnite-Statistik aus stats.json */
  const de = (n, d) => Number(n).toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
  function career(d) {
    if (!d || !Number.isFinite(d.matches) || !d.matches) return;
    stats = d;
    const avg = d.minutes / d.matches;
    put('c-name', d.name);
    put('c-season', d.season || 'Aktuelle Season');
    put('c-level', d.level);
    put('c-wins', num(d.wins));
    put('c-of', `${d.wins === 1 ? 'Sieg' : 'Siege'} in ${num(d.matches)} Matches`);
    put('c-rate', de(d.winRate, 1) + ' % Siegquote');
    put('c-kd', de(d.kd, 2));
    put('c-kills', num(d.kills));
    put('c-kpm', de(d.killsPerMatch, 2));
    put('c-time', num(d.minutes / 60) + ' Std.');
    put('c-avg', num(avg) + ' Min.');
    const n = Math.min(150, d.matches), w = Math.round((d.wins / d.matches) * n);
    $('c-ticks').innerHTML = Array.from({ length: n }, (_, i) => (i < w ? '<i class="w"></i>' : '<i></i>')).join('');
    const t = new Date(d.updated);
    if (!isNaN(t))
      put(
        'c-date',
        `Stand: ${t.toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Berlin' })}, Quelle: ${d.source}`
      );
    if (S.w === 'fn') eat();
  }
  fetch('stats.json', { cache: 'no-store' })
    .then(r => (r.ok ? r.json() : null))
    .then(career)
    .catch(() => {});

  /* Essen */
  let msg = '';
  function eat() {
    const mc = S.w === 'mc', r = $('range'), max = mc ? 2000 : 20;
    r.max = max;
    r.step = mc ? 50 : 1;
    r.min = 0;
    r.value = S[S.w];
    const v = +r.value;
    r.style.setProperty('--p', (v / max) * 100 + '%');
    $('solo').setAttribute('aria-pressed', !S.srv);
    $('server').setAttribute('aria-pressed', S.srv);
    $('slide').hidden = mc && !S.srv;
    put(
      'rl',
      mc
        ? `Ich bin ${v.toLocaleString('de')} Blöcke von meiner Basis entfernt`
        : `Die Runde läuft seit ${v === 1 ? '1 Minute' : v + ' Minuten'}`
    );
    put('r0', mc ? 'direkt zu Hause' : 'gerade gestartet');
    put('r1', mc ? 'weit draußen' : 'gleich vorbei');
    let m;
    if (mc && !S.srv) {
      m = 0;
      put('why', 'Allein kann ich das Spiel jederzeit anhalten. Keine Ausreden.');
    } else if (mc) {
      const s = Math.round(v / 5.6);
      m = Math.ceil(s / 60);
      put(
        'why',
        v
          ? `Ein Server läuft weiter, also muss ich erst in Sicherheit: ${v.toLocaleString('de')} Blöcke im Sprint sind rund ${s} Sekunden.`
          : 'Ich stehe schon in Sicherheit und kann mich einfach ausloggen.'
      );
    } else {
      m = 20 - v;
      const a = stats && Math.round(stats.minutes / stats.matches);
      put(
        'why',
        S.w === 'fn'
          ? `So lange dauert die Runde noch, wenn ich bis zum Schluss durchhalte.${a ? ` Im Schnitt bin ich nach ${a} Minuten raus.` : ''}`
          : 'So lange dauert die Schlacht noch. Früher raus geht, aber dann fehlt meinem Team einer.'
      );
    }
    put('lead', m ? 'Ich bin da in etwa' : 'Ich komme');
    put('out', m ? min(m) : 'Sofort');
    $('bar').hidden = mc;
    $('bar').firstElementChild.style.width = (v / max) * 100 + '%';
    put(
      'pasta',
      m > 10
        ? `Nudeln mit 10 Minuten Kochzeit: in ${min(m - 10)} ins Wasser.`
        : m === 10
          ? 'Nudeln mit 10 Minuten Kochzeit: jetzt ins Wasser.'
          : `Nudeln mit 10 Minuten Kochzeit: jetzt ins Wasser, dann kann ich noch ${m > 7 ? 'kurz ' : ''}den Tisch decken.`
    );
    msg =
      m >= 10
        ? `Essen ist in ${min(m)} fertig. Spiel die Runde zu Ende, aber fang keine neue an!`
        : `Essen ist in 10 Minuten fertig. Komm bitte ${m ? 'in ' + min(m) : 'jetzt'} und deck den Tisch!`;
    put('copy', 'Nachricht an Justus kopieren');
  }
  $('range').oninput = e => {
    S[S.w] = +e.target.value;
    eat();
    save();
  };
  $('solo').onclick = () => {
    S.srv = false;
    eat();
    save();
  };
  $('server').onclick = () => {
    S.srv = true;
    eat();
    save();
  };
  $('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(SPRACHE.t(msg));
      put('copy', 'Kopiert');
    } catch (e) {
      put('copy', msg);
    }
  };

  /* Quiz */
  const Q = [
    [
      'Wie viel Zeit hast du?', ['mc', 'Den ganzen Abend'], ['fn', 'Eine Runde, dann ist Schluss'],
      ['bf', 'Genug für zwei, drei Schlachten'],
    ],
    [
      'Was macht dir am meisten Spaß?', ['bf', 'Mitten im Getümmel sein'], ['mc', 'In Ruhe etwas bauen'],
      ['fn', 'Bis zum Schluss übrig bleiben'],
    ],
    [
      'Mit wem spielst du am liebsten?', ['fn', 'Im kleinen Trupp mit Freunden'],
      ['bf', 'In einem richtig großen Team'], ['mc', 'Allein oder gemütlich zu zweit'],
    ],
    [
      'Du wirst erwischt. Was jetzt?', ['bf', 'Sofort wieder rein'], ['fn', 'Egal, nächste Runde'],
      ['mc', 'Zurücklaufen und Sachen holen'],
    ],
  ];
  const FITS = {
    bf: 'Du willst Action ohne lange Vorbereitung, und ein großes Team um dich herum stört dich nicht.',
    fn: 'Du magst kurze Runden, einen kleinen Trupp und Spannung bis zur letzten Minute.',
    mc: 'Du brauchst keinen Gegner und keinen Countdown. Gib dir ein paar Blöcke, und du bist beschäftigt.',
  };
  $('qs').innerHTML = Q.map(
    ([t, ...o], i) =>
      `<fieldset><legend>${t}</legend>${o.map(([w, l]) => `<label class="opt"><input type="radio" name="q${i}" id="q${i}-${w}" value="${w}"><span>${l}</span></label>`).join('')}</fieldset>`
  ).join('');
  let win = 'mc';
  function quiz() {
    const n = { bf: 0, fn: 0, mc: 0 }, a = S.q.filter(Boolean);
    a.forEach(w => n[w]++);
    S.q.forEach((w, i) => document.querySelectorAll(`[name=q${i}]`).forEach(r => (r.checked = r.value === w)));
    $('bars').innerHTML = Object.keys(n)
      .map(
        w =>
          `<div class="row"><span>${NAME[w]}</span><div class="meter"><i style="width:${n[w] * 25}%"></i></div><span>${n[w]}</span></div>`
      )
      .join('');
    const top = Math.max(...Object.values(n)),
      lead = Object.keys(n).filter(w => n[w] === top),
      done = a.length === 4;
    win = lead[0];
    $('try').hidden = !done;
    $('again').hidden = !a.length;
    put(
      'rh',
      done
        ? lead.length > 1
          ? `${NAME[lead[0]]} oder ${NAME[lead[1]]}`
          : `Dein Spiel: ${NAME[win]}`
        : a.length
          ? `Noch ${4 - a.length === 1 ? 'eine Frage' : 4 - a.length + ' Fragen'}`
          : 'Vier Fragen, ein Spiel'
    );
    put(
      'rp',
      done
        ? lead.length > 1
          ? 'Unentschieden. Probier beide Mini-Spiele aus und entscheide danach.'
          : FITS[win]
        : 'Beantworte alle vier, dann steht hier dein Ergebnis.'
    );
  }
  $('qs').onchange = e => {
    S.q[+e.target.name[1]] = e.target.value;
    quiz();
    save();
  };
  $('again').onclick = () => {
    S.q = [null, null, null, null];
    quiz();
    save();
  };
  $('try').onclick = () => {
    world(win, true);
    $('top').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
  };

  /* Start: gespeicherten Stand übernehmen, auch den der alten Fassung */
  function start(d) {
    let alt = null;
    try {
      alt = Object.keys(localStorage).find(k => k !== KEY && /^was-\w+-zockt$/.test(k));
    } catch (e) {}
    const old = alt && load(alt),
      o = d && d.w ? d : load(KEY) || (old && { w: old.w, bf: old.bf, fn: old.fn, mc: old.mc, srv: old.srv, q: old.q });
    if (o && NAME[o.w])
      S = {
        ...S, ...o, rec: { ...o.rec }, lvl: { ...S.lvl, ...o.lvl },
        q: Array.isArray(o.q) && o.q.length === 4 ? o.q : S.q,
      };
    snd();
    quiz();
    inputs();
    world(fromHash() || S.w);
    requestAnimationFrame(t => {
      _last = t;
      frame(t);
    });
  }
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => S);
  if (hot?.ready) hot.ready(start);
  else start(hot?.data);
}
