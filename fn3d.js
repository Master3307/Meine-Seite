'use strict';
/* Fortnite 3D: Spielablauf, Kamera, Steuerung, Anzeige über dem Bild und der Online-Modus.
   Diese Datei hängt sich als Weiche vor die Methoden von GAMES.fn. Ohne 3D-Runde rufen die Weichen genau die alten
   2D-Methoden auf.
   Hat der Browser eine der anderen 3D-Dateien nicht bekommen (Verbindung weg), bleibt alles, wie es in 2D ist. */
(() => {
  if (!FN.hoehe || typeof F3M === 'undefined' || typeof F3G === 'undefined' || typeof F3W === 'undefined') return;
  const { LV, COL, KR, HILFE, F, WP, WK, modus } = FN.werte;
  const { inside, at, hitBox, off, H, wet } = FN.gelaende;
  const { person, team, hurt, fuehrer, auge, lebt, freund } = FN.leute;
  const { nach, weich, flug, turn, gang, haltung, tritt, stellt } = FN.bewegung;
  const { hart, hacken, truhen, pickup } = FN.beute;
  const { wall, shoot, salve } = FN.schuss;
  const { hofstaat, kranz } = FN.boss;
  const { saat, quer, island } = FN.insel;
  const { runde, kreis, feinde, umwelt } = FN.runde;
  const { leer, A, sfx, ambient } = FN.klang;
  const { gross, schrift, karte } = FN.karte;
  const { say, bar, hilfe, angebot, zuschauen, result, ortschaft, hud } = FN.anzeige;
  const { ring } = FN.effekte;
  const { post, wer, raum } = FN.online;
  const { retten, eilig, weiter, swap, nachladen, ducken, waffe } = FN.spiel;
  const G = GAMES.fn, R = FN.hoehe, O = {}, ST3 = 64;
  for (const k of [
    'menu', 'act', 'start', 'update', 'draw', 'resize', 'down', 'move', 'up', 'key', 'wheel', 'hold', 'hudAct', 'leave',
    'idleInit', 'idle', 'hud',
  ])
    O[k] = G[k];
  R.raum.sende = sende;
  const QN = ['Niedrig', 'Mittel', 'Hoch', 'Auto'];
  let schief = '',
    ohneGpu = false,
    D3 = false,
    glc = null,
    ok = null,
    fire = false,
    klick = false,
    feuerT = false,
    spring = false,
    stick = null,
    look = null,
    lost = 0,
    fehlt = 0,
    fort = false;
  // nur in der Fortnite-Welt
  const aktiv = () => {
    const g = FN.g;
    return ST.g === G && !!(g && g.d3);
  };
  /* Gibt es WebGL2? Einmal prüfen, den Test-Kontext gleich wieder freigeben. ohneGpu: es gibt zwar eins, aber der
     Prozessor rechnet es allein, und das ruckelt */
  const probe = (art, o) => {
    try {
      const x = document.createElement('canvas').getContext(art, o);
      if (!x) return false;
      const l = x.getExtension('WEBGL_lose_context');
      if (l) l.loseContext();
      return true;
    } catch (e) {
      return false;
    }
  };
  const ok3 = () => {
    if (ok === null) {
      ok = probe('webgl2', { failIfMajorPerformanceCaveat: true });
      if (!ok) ok = ohneGpu = probe('webgl2');
    }
    return ok;
  };
  /* Warum es hier kein 3D gibt und was dagegen hilft: ein Satz und die Schritte für genau diesen Browser. Der Grund
     kann sein:
     alt (Browser zu alt), karte (nur WebGL 1, also liegt es an Grafikkarte oder Treiber), aus (gesperrt oder
     ausgeschaltet), schief (WebGL2 war da, aber der Start ging schief).
     Nach der Versionsnummer geht es zuerst, denn ein gesperrtes WebGL sieht in manchen Browsern genauso aus wie ein
     fehlendes */
  function warum3() {
    const U = navigator.userAgent || '',
      nr = r => {
        const m = r.exec(U);
        return m ? +m[1] : 0;
      },
      ios = /iPhone|iPad|iPod/.test(U) || (/Macintosh/.test(U) && navigator.maxTouchPoints > 1),
      handy = /Android/.test(U),
      b = ios
        ? 'ios'
        : /Firefox\//.test(U)
          ? 'firefox'
          : /Edg\//.test(U)
            ? 'edge'
            : /Chrome\//.test(U)
              ? 'chrome'
              : /Safari\//.test(U)
                ? 'safari'
                : '',
      v =
        {
          ios: nr(/ OS (\d+)_/) || nr(/Version\/(\d+)/), firefox: nr(/Firefox\/(\d+)/), edge: nr(/Chrome\/(\d+)/),
          chrome: nr(/Chrome\/(\d+)/), safari: nr(/Version\/(\d+)/),
        }[b] || 0,
      ab = { ios: 15, firefox: 51, edge: 56, chrome: 56, safari: 15 }[b],
      neu = 'Schließ den Browser ganz und starte ihn neu.',
      an =
        ios || b === 'safari'
          ? [
              'Ist der Blockierungsmodus an? Er schaltet WebGL ab. Du kannst diese Seite davon ausnehmen oder einfach in 2D spielen.',
              'Sonst mach das neueste Softwareupdate und starte das Gerät neu.',
            ]
          : handy
            ? ['Aktualisiere deinen Browser im Play Store.', neu]
            : [
                b === 'firefox'
                  ? 'Einstellungen → Allgemein → Leistung: Schalte die Hardwarebeschleunigung ein.'
                  : b === 'edge'
                    ? 'Einstellungen → System und Leistung: Schalte die Grafikbeschleunigung ein.'
                    : b === 'chrome'
                      ? 'Einstellungen → System: Schalte „Grafikbeschleunigung verwenden, falls verfügbar“ ein.'
                      : 'Schalte in den Einstellungen die Grafik- oder Hardwarebeschleunigung ein.',
                ...(b === 'firefox' ? ['Hilft das nicht: Öffne about:config und stell webgl.disabled auf false.'] : []),
                neu, 'Auch eine Erweiterung oder strenger Datenschutz kann WebGL sperren.',
              ];
    if (ok3()) return { satz: '3D läuft hier ohne Grafikkarte und wird wohl ruckeln.', an };
    if (schief)
      return {
        satz: schief + '.',
        an: [
          'Schließ andere Tabs und Programme, die viel Grafik brauchen.', neu,
          ios || handy ? 'Mach das neueste Systemupdate.' : 'Am PC hilft oft ein neuer Grafiktreiber.',
        ],
      };
    if (v ? v < ab : !window.WebGL2RenderingContext)
      return {
        satz: 'Dein Browser ist zu alt für 3D.',
        an: ios
          ? [
              '3D braucht mindestens iOS oder iPadOS 15, egal in welchem Browser.',
              'Einstellungen → Allgemein → Softwareupdate.',
            ]
          : b === 'safari'
            ? [
                '3D braucht mindestens Safari 15. Das kommt mit dem Softwareupdate in den Systemeinstellungen.',
                'Oder nimm einen aktuellen Chrome oder Firefox.',
              ]
            : [
                handy
                  ? 'Aktualisiere deinen Browser im Play Store.'
                  : 'Aktualisiere deinen Browser oder nimm einen aktuellen Chrome, Edge oder Firefox.', neu,
              ],
      };
    if (probe('webgl'))
      return {
        satz: 'Deine Grafikkarte oder ihr Treiber kann die Technik für 3D nicht (WebGL2).',
        an: [
          ios || handy ? 'Mach das neueste Systemupdate.' : 'Aktualisiere den Grafiktreiber.', neu,
          'Hilft das nicht, ist die Grafik in diesem Gerät zu alt für 3D.',
        ],
      };
    return { satz: '3D ist in diesem Browser gesperrt oder ausgeschaltet (WebGL).', an };
  }
  const rat3 = () => {
    const w = warum3(), geht = ok3();
    return `<div class="f3rat"><p>${w.satz}${geht ? '' : ' In 2D spielst du ganz normal.'}</p><details><summary>${geht ? 'So läuft 3D flüssig' : 'So bekommst du 3D'}</summary><ol>${w.an.map(z => `<li>${z}</li>`).join('')}</ol><button class="btn alt" data-act="f3neu">Seite neu laden</button></details></div>`;
  };
  /* Kamera: Gier (yaw) und Neigung (pt) steuert man selbst, die Lage rechnet kamera3 */
  const K = {
    yaw: 0, pt: -0.15, zoom: false, fov: 68, cam: [0, 200, 0], dir: [1, 0, 0], re: [0, 0, 1], up: [0, 1, 0], vp: null,
    lock: false, hit: 0, dmg: 0,
  };
  /* Bilder je Sekunde */
  const FP = {
    an: true, decke: 0, ring: new Float32Array(240), i: 0, n: 0, last: 0, cpu: 0, fps: 0, low: 0, ms: 0, zeit: 0,
    auto: false, skala: 1, ziel: 48, hoeher: 57, fest: false, neu: 0, dunkel: 0, lahm: 0,
  };

  /* ---------- Leinwand ---------- */
  function leinwand() {
    if (glc) return glc;
    glc = document.createElement('canvas');
    glc.id = 'gl';
    glc.setAttribute('aria-hidden', 'true');
    glc.style.display = 'none';
    const cv = $('cv');
    cv.parentNode.insertBefore(glc, cv);
    return glc;
  }
  const zeige = an => {
    if (glc) glc.style.display = an ? 'block' : 'none';
    $('stage').classList.toggle('d3', !!an);
  };
  const groesse = () => {
    if (F3G.gl) F3G.groesse(ST.w, ST.h, ST.dpr, FP.skala);
  };
  const stufe0 = () => {
    const q = S.f3q ?? 3;
    FP.auto = q === 3;
    return q === 3 ? (ST.touch || ohneGpu ? 0 : 1) : q;
  };
  let weg0 = -1e9,
    wegN = 0; // wann die Grafik zuletzt weg war und wie oft kurz hintereinander
  F3G.verloren = () => {
    const t = performance.now();
    wegN = t - weg0 < 20000 ? wegN + 1 : 1;
    weg0 = t;
    if (aktiv()) say('Grafik wird neu geladen …', 2500);
  };
  /* Die Grafik ist wieder da: Insel neu hochladen. Passt sie nicht mehr in den Speicher oder war die Grafik gleich
     zweimal weg, dann eine Stufe tiefer, sonst ginge das endlos so weiter.
     Steht gerade das Menü offen, wird darin auch der 3D-Knopf wieder frei */
  F3G.wieder = () => {
    if (fort) {
      fort = false;
      ok = true;
      if (ST.g === G && ST.mode === 'menu' && $('menu').querySelector('[data-act=fn3]')) menu(G.menu());
    }
    FP.probe = null;
    FP.neu = FP.dunkel = still = 0;
    if (!aktiv()) return;
    const runter = e => {
      const i = F3G.q.i;
      if (!i) throw e;
      console.warn('3D-Welt, Stufe ' + i + ':', e);
      FP.hoch = true;
      F3G.wahl(i - 1);
      F3W.W.stufe = i - 1;
    };
    try {
      if (wegN > 1 && F3G.q.i) runter('Grafik mehrmals verloren');
      for (;;)
        try {
          F3W.hoch();
          break;
        } catch (e) {
          runter(e);
        }
      groesse();
    } catch (e) {
      console.error('3D-Welt:', e);
      aus3();
    }
  };

  /* ---------- Menü ---------- */
  function hilfe3() {
    return ST.touch
      ? '<p class="keys"><span>Links laufen, rechts ziehen zum Umsehen, Knöpfe für Feuer, Sprung, Sprint, Ducken und Zielen</span></p>'
      : hint([
          ['WASD', 'laufen'], ['Umschalt', 'sprinten'], ['C', 'ducken, im Sprint rutschen'], ['Maus', 'umsehen'],
          ['Klick', 'feuern'], ['Rechte Taste', 'zielen'], ['Leertaste', 'springen'], ['Q', 'Wand'], ['E', 'nehmen'],
          ['M', 'Karte'], ['F', 'FPS'],
        ]);
  }
  G.menu = function () {
    let h = O.menu.call(G);
    const d3 = !!S.fn3 && ok3(), q = S.f3q ?? 3;
    const wahl =
      `<div class="f3wahl"><div class="seg" role="group" aria-label="Ansicht">${['2D', '3D'].map((n, i) => `<button data-act="fn3" data-d="${i}" aria-pressed="${i === (d3 ? 1 : 0)}"${i && !ok3() ? ' disabled' : ''}>${n}</button>`).join('')}</div>` +
      (d3
        ? `<div class="seg" role="group" aria-label="Grafik">${QN.map((n, i) => `<button data-act="f3q" data-q="${i}" aria-pressed="${i === q}">${n}</button>`).join('')}</div>`
        : '') +
      `</div>` +
      (ok3() && !(d3 && ohneGpu) ? '' : rat3());
    h = h.replace('<button class="btn big" data-act="start">', wahl + '<button class="btn big" data-act="start">');
    if (d3) {
      h = h.replace('data-spiel="fn"', 'data-spiel="f3"');
      const i = h.lastIndexOf('<p class="keys">');
      if (i > 0) h = h.slice(0, i) + hilfe3() + '</div>';
    }
    return h;
  };
  const fokus = s => {
    const b = $('menu').querySelector(s);
    if (b) b.focus({ preventScroll: true });
  };
  G.act = function (a, el) {
    if (a === 'fn3') {
      const d = +el.dataset.d;
      if (d && !ok3()) return;
      S.fn3 = !!d;
      save();
      Snd.tone(440, 520, 0.05, 'square', 0.03);
      menu(G.menu());
      fokus(`[data-act=fn3][data-d="${d}"]`);
      return;
    }
    if (a === 'f3q') {
      S.f3q = +el.dataset.q;
      save();
      Snd.tone(440, 520, 0.05, 'square', 0.03);
      menu(G.menu());
      fokus(`[data-act=f3q][data-q="${S.f3q}"]`);
      return;
    }
    if (a === 'f3neu') {
      location.reload();
      return;
    }
    if (a === 'start') D3 = !!S.fn3 && ok3();
    if (a === 'online' || a === 'nz-los') {
      if (S.fn3 && ok3()) {
        Netz.act('f3', a, el, los3);
        return;
      }
      D3 = false;
    }
    return O.act.call(G, a, el);
  };

  /* ---------- Anzeige: wie 2D, dazu Knöpfe für Feuer und Sprung auf dem Handy ---------- */
  G.hud = function () {
    const h = O.hud.call(G);
    if (!D3 || !ST.touch) return h;
    return (
      h +
      '<button id="f3F" class="f3k f3feuer" data-hold="feuer" aria-label="Feuern"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v5M12 17v5M2 12h5M17 12h5" stroke="currentColor" stroke-width="3" fill="none"/><circle cx="12" cy="12" r="4"/></svg></button><button id="f3J" class="f3k f3spring" data-hud="spring" aria-label="Springen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 9h-5v9H9v-9H4z"/></svg></button>'
    );
  };

  /* ---------- Start ---------- */
  function nachStart() {
    FN.mini = FN.big = FN.luft = null;
    leer();
    A.t = 0;
    A.b = 2;
    $('hud').classList.remove('karte', 'seh');
    put('fnSeh', '');
    $('fnGo').hidden = false;
    bar();
  }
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
  /* 3D ließ sich nicht starten: für diesen Besuch nur 2D, und beim nächsten Mal startet Fortnite gleich in 2D */
  const NEIN = '3D ließ sich in diesem Browser nicht starten',
    kaputt3 = (t = NEIN) => {
      ok = false;
      schief = t;
      S.fn3 = false;
      save();
    };
  /* Online heißt das: raus aus dem 3D-Raum. Das Fenster zum Verbinden kommt gleich wieder, dann geht es in 2D weiter */
  const ohne3 = (t = NEIN) => {
    Netz.zu();
    G.leave();
    $('hud').innerHTML = '';
    setMode('menu');
    G.idleInit();
    Netz.name('fn', t + '. Fortnite steht jetzt auf 2D: verbinde dich neu, dann spielst du online in 2D.');
    fokusNetz();
  };
  /* play() setzt den Fokus nach start() noch auf das Spielfeld. Im Fenster zum Verbinden gehört er in das Namensfeld
     (mit Konto: auf den Knopf) */
  const fokusNetz = () =>
    setTimeout(() => {
      const i = ST.mode === 'menu' && !ST.touch && ($('nzN') || $('menu').querySelector('[data-act=nz-los]'));
      if (i) i.focus({ preventScroll: true });
    }, 0);
  /* Die Grafikkarte ist weg und kommt nicht wieder: raus aus der Runde statt vor einem schwarzen Bild zu sitzen. Kommt
     sie später doch zurück, lässt sich 3D wieder wählen */
  function aus3() {
    if (!aktiv()) return;
    const on = FN.g.on, t = 'Die Grafikkarte antwortet gerade nicht';
    fort = F3G.weg;
    kaputt3(t);
    if (on) ohne3(t);
    else toMenu();
  }
  /* Die Tageszeit hängt an der Insel: online sehen alle dieselbe */
  const tageszeit = I => Math.floor(Math.abs(I.cr(0.7) * 13.37)) % F3W.ZEITEN.length;
  /* Klappt die Insel in dieser Stufe nicht (die Bodentextur für Hoch braucht viel Speicher), dann eine Stufe tiefer */
  function welt3(g) {
    const z = tageszeit(g.I);
    for (;;)
      try {
        F3W.bauen(g, F3G.q.i, z);
        return;
      } catch (e) {
        const i = F3G.q.i;
        if (!i) throw e;
        console.warn('3D-Welt, Stufe ' + i + ':', e);
        F3W.leeren();
        F3G.wahl(i - 1);
      }
  }
  G.start = function (d) {
    if (!D3) {
      zeige(false);
      return O.start.call(G, d);
    }
    let gut = false;
    try {
      gut = F3G.an(leinwand(), stufe0());
    } catch (e) {
      console.warn('3D:', e);
    }
    if (!gut) {
      kaputt3();
      if (d) {
        ohne3();
        return;
      }
      D3 = false;
      zeige(false);
      $('hud').innerHTML = O.hud.call(G);
      O.start.call(G, d);
      say('3D geht in diesem Browser nicht, du spielst in 2D.', 3200);
      return;
    }
    if (d) {
      if (!beitritt3(d)) {
        fokusNetz();
        return;
      }
      nachStart();
    } else O.start.call(G, null);
    const g = FN.g;
    if (!g) return;
    g.d3 = 1;
    g.raum = R.raum;
    try {
      welt3(g);
    } catch (e) {
      console.error('3D-Welt:', e);
      g.d3 = 0;
      kaputt3();
      if (g.on) {
        ohne3();
        return;
      }
      D3 = false;
      zeige(false);
      $('hud')
        .querySelectorAll('.f3k:not(.fnk)')
        .forEach(b => b.remove());
      say('3D ging schief, du spielst in 2D.', 3200);
      return;
    }
    FP.an = S.f3fps !== false;
    K.yaw = g.fly.a;
    K.pt = -0.22;
    K.zoom = false;
    K.fov = 68;
    K.hit = 0;
    K.dmg = 0;
    fire = klick = feuerT = spring = false;
    stick = look = null;
    autoNeu();
    for (const e of g.all) {
      e.zv = e.z || 0;
    }
    zeige(true);
    groesse();
    say(
      F3G.weg
        ? 'Grafik wird neu geladen …'
        : ST.touch
          ? 'Tipp auf „Abspringen“'
          : 'Klick ins Bild, dann Leertaste: abspringen',
      4500
    );
  };

  /* ---------- Ein Schritt ---------- */
  /* Laufrichtung aus WASD oder Stick, gedreht nach der Blickrichtung der Kamera */
  function lauf() {
    let m = dir();
    if (stick) {
      const x = stick.x - stick.ox, y = stick.y - stick.oy, q = Math.hypot(x, y);
      m = q > 8 ? { x: x / Math.max(q, 46), y: y / Math.max(q, 46) } : { x: 0, y: 0 };
    }
    const c = Math.cos(K.yaw), s = Math.sin(K.yaw);
    return { x: c * -m.y - s * m.x, y: s * -m.y + c * m.x };
  }
  /* Absprung aus dem Flugzeug */
  function springen() {
    const g = FN.g;
    if (!g || g.mode !== 'fly' || !g.plane) return;
    const p = g.p, P = g.plane;
    if (!inside(P.x, P.y, 1.02)) {
      say('Noch über dem Meer');
      return;
    }
    if (g.on) Netz.sag(['j']);
    R.ab3(p, P.x, P.y);
    p.zv = p.z;
    p.a = K.yaw;
    g.mode = 'fall';
    $('fnGo').hidden = true;
    gross(false);
    say(ST.touch ? 'Sprung-Knopf öffnet den Gleiter' : 'Leertaste öffnet den Gleiter', 2600);
    sfx.jump();
    K.pt = Math.min(K.pt, -0.75);
  }
  const ort3 = e => [
    Math.round(e.x), Math.round(e.y), Math.round(e.z * 100), Math.round((((e.a % TAU) + TAU) % TAU) * 1000),
    Math.round((e.pt || 0) * 1000),
  ];
  function bauen3() {
    const g = FN.g, p = g.p;
    if (g.mode !== 'run' || p.down) return;
    if (!g.on) wall(p);
    else if (p.wood >= 10) Netz.sag(['w', ...ort3(p).slice(0, 4)]);
  }
  /* Sichtbare Höhe: Stufen und Klettern werden kurz geglättet, damit Kamera und Figur nicht springen */
  function glatt(e, dt) {
    const z = e.z || 0;
    if (e.zv == null || Math.abs(z - e.zv) > 2.5 || !e.gr || e.air > 0) e.zv = z;
    else e.zv += (z - e.zv) * nach(16, dt);
    weich(e, dt);
  }
  /* Funken und Zahlen: Zahlen steigen in 3D nach oben */
  function funken3(dt) {
    const g = FN.g, q = 1 - nach(1.8, dt);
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
    for (const t of g.txt) {
      if (t.z == null) {
        t.y += 22;
        let b = null, d = 70;
        for (const e of g.men) {
          const q = Math.hypot(e.x - t.x, e.y - t.y);
          if (q < d && !e.dead) {
            d = q;
            b = e;
          }
        }
        t.z = b ? (b.zv ?? b.z ?? 0) + R.hoehe(b) + 0.2 : R.grund(t.x, t.y) + 1.25;
      }
      t.l -= dt;
      t.z += dt * 0.7;
    }
    g.txt = g.txt.filter(t => t.l > 0);
  }
  function update3(dt) {
    const g = FN.g, p = g.p;
    FN.t += dt;
    g.red -= dt;
    g.shake = Math.max(0, g.shake - dt * 1.5);
    K.hit -= dt;
    g.ohr = [-Math.sin(K.yaw), Math.cos(K.yaw)];
    const m = lauf();
    let kam = false;
    flug(dt);
    if (g.mode === 'fly') {
      const P = g.plane;
      if (P) {
        const drin = inside(P.x, P.y, 0.86);
        if (g.drin && !drin) springen();
        g.drin = drin;
      }
    } else if (g.mode === 'fall') {
      p.a = turn(p.a, K.yaw, dt * 5);
      if (spring && !p.fs) {
        p.fs = 1;
        sfx.jump();
      }
      spring = false;
      const gl = R.gleiten3(p, m, dt);
      p.air = clamp(((p.z - R.grund(p.x, p.y)) / R.FLUGZ) * 4.2, 0.01, 4.2);
      if (gl) {
        R.landen3(p);
        g.mode = 'run';
        p.grace = 10;
        say('Such eine Truhe. Bäume geben Holz.', 3200);
      }
    } else if (g.mode === 'run') {
      FN.bewegung.takt(p, dt);
      const o = p.down ? null : retten(p), hilf = !!o && (ST.keys.has('KeyE') || !!g.halte);
      hilfe(o, hilf);
      if (hilf) m.x = m.y = 0;
      const feuert = (fire || klick || feuerT) && !!p.w[p.i] && !hilf;
      g.zielt = K.zoom;
      // zu tief gefallen
      const ox = p.x,
        oy = p.y,
        b = R.walk3(p, ...gang(p, m.x, m.y, eilig(m) && !feuert, K.zoom, dt), dt, spring && !p.down && !hilf),
        q = dt || 1;
      spring = false;
      p.vx = (p.x - ox) / q;
      p.vy = (p.y - oy) / q;
      if (g.mode !== 'run') return;
      p.grace -= dt;
      p.ruhe += dt;
      p.chop = Math.max(0, p.chop - dt);
      if (p.crown && p.ruhe > 4 && p.sh < 100 && !p.down) p.sh = Math.min(100, p.sh + 8 * dt);
      g.ch = (g.ch || 0) - dt;
      if (b && g.ch <= 0 && hart(b) && !p.down) {
        g.ch = 0.4;
        hacken(p, b);
      }
      if (b && b.t === 'lava' && (g.heiss = (g.heiss || 0) - dt) <= 0) {
        g.heiss = 0.35;
        sfx.burn();
        if (!g.on) hurt(p, 7, null);
        if (g.mode !== 'run') return;
      }
      glatt(p, dt);
      kamera3(dt);
      kam = true;
      if (ST.touch) hilfeZiel(dt);
      zielen();
      if (feuert) shoot(p);
      klick = false;
      if (p.down) angebot(null);
      else {
        truhen([p], dt);
        angebot(pickup(p));
      }
    } else if (g.mode === 'seh') {
      if (!g.on && (!g.auge || g.auge.dead)) {
        g.auge = fuehrer(g.teams[g.p.tm]) || g.auge;
        zuschauen();
      }
    } else {
      g.end -= dt;
      if (g.end <= 0) {
        if (g.on) g.mode = 'seh';
        result();
        if (!g.on) return;
      }
    }
    if (g.mode !== 'fly' && g.mode !== 'end' && (g.mode !== 'seh' || !g.on)) g.time += dt;
    if (g.on) {
      if (p.down) p.hilfe = p.gehilft ? Math.min(1, p.hilfe + dt / HILFE) : Math.max(0, p.hilfe - dt * 0.6);
      andere3(dt);
      kreis(dt);
      melden3(dt);
    } else if (g.mode === 'run' || g.mode === 'fall' || g.mode === 'seh') feinde(dt);
    umwelt(dt);
    funken3(dt);
    for (const e of g.men) if (e !== p) glatt(e, dt);
    if (g.mode !== 'run') glatt(p, dt);
    if ((p.dmg || 0) > K.dmg + 0.01) {
      K.hit = 0.16;
    }
    K.dmg = p.dmg || 0;
    ambient(dt);
    ortschaft(dt);
    hud();
    if (!kam) kamera3(dt);
  }

  /* ---------- Kamera ---------- */
  const dirv = (y, p) => [Math.cos(p) * Math.cos(y), Math.sin(p), Math.cos(p) * Math.sin(y)];
  /* Steht hier etwas im Weg (Gelände, Haus, Mauer, Baumstamm)? Für Kamera und Zielstrahl */
  function voll(x, y, z, r) {
    const lv = y / ST3;
    if (R.grund(x, z) > lv) return true;
    for (const o of at(x, z)) {
      const m = R.mass(o), top = o.t === 'tree' ? m.u + 1.3 : m.k;
      if (lv < top && lv >= m.u - 0.05 && hitBox(o, x, z, o.t === 'tree' ? r * 0.5 : r)) return true;
    }
    return false;
  }
  function kamera3(dt) {
    const g = FN.g, p = g.p;
    let F, ab = 155, sch = 38;
    if (g.mode === 'fly' && g.plane) {
      const P = g.plane;
      F = [P.x, R.FLUGZ * ST3 + 90, P.y];
      ab = 760;
      sch = 0;
    } else if (g.mode === 'fall') {
      F = [p.x, (p.zv ?? p.z) * ST3 + (p.fs ? 36 : 70), p.y];
      ab = p.fs ? 330 : 300;
      sch = 0;
    } else if (g.mode === 'seh' || g.mode === 'end') {
      const e = auge() || p, z = e.zv ?? e.z ?? 0;
      F = [e.x, (e.air > 0 && e !== p ? z : z) * ST3 + 90, e.y];
      ab = g.mode === 'end' ? 320 : 230;
      sch = 0;
    } else {
      const z = (p.zv ?? p.z) * ST3;
      F = [p.x, z + (p.down ? 44 : 93 - 30 * clamp(p.ho, 0, 1) - 12 * clamp(p.ho - 1, 0, 1)), p.y];
      ab = K.zoom ? 78 : 155;
      sch = K.zoom ? 30 : 38;
      // nach der Landung wieder nach vorn schauen
      if (p.grace > 9.2 && K.pt < -0.3) K.pt += (-0.22 - K.pt) * nach(4, dt);
    }
    K.fov += ((K.zoom && g.mode === 'run' ? 44 : 68) - K.fov) * nach(12, dt);
    const d = dirv(K.yaw, K.pt), re = [-Math.sin(K.yaw), 0, Math.cos(K.yaw)];
    /* Kamera hinter die Figur, aber nicht durch Wände und Hügel */
    let C = [F[0] - d[0] * ab + re[0] * sch, F[1] - d[1] * ab, F[2] - d[2] * ab + re[2] * sch];
    const L = Math.hypot(C[0] - F[0], C[1] - F[1], C[2] - F[2]), n = Math.ceil(L / 10);
    if (g.mode !== 'fly')
      for (let i = 1; i <= n; i++) {
        const u = i / n, x = F[0] + (C[0] - F[0]) * u, y = F[1] + (C[1] - F[1]) * u, z = F[2] + (C[2] - F[2]) * u;
        if (voll(x, y - 6, z, 6)) {
          const v = Math.max(0, (i - 1.6) / n);
          C = [F[0] + (C[0] - F[0]) * v, F[1] + (C[1] - F[1]) * v, F[2] + (C[2] - F[2]) * v];
          break;
        }
      }
    const j = calm ? 0 : g.shake * g.shake * 9;
    if (j) C = [C[0] + rnd(-j, j), C[1] + rnd(-j, j), C[2] + rnd(-j, j)];
    K.cam = C;
    K.dir = d;
    K.re = re;
  }
  /* Zielen: Strahl aus der Mitte des Bildes. Wo er etwas trifft, dahin zeigt die Waffe. */
  function zielen() {
    const g = FN.g,
      p = g.p,
      C = K.cam,
      d = K.dir,
      s0 = Math.max(0, (p.x - C[0]) * d[0] + ((p.zv ?? p.z) * ST3 + 60 - C[1]) * d[1] + (p.y - C[2]) * d[2]);
    let best = 2600;
    for (const e of g.men) {
      if (e === p || !lebt(e) || freund(e, p)) continue;
      const ex = e.x - C[0], ez = e.y - C[2], t = ex * d[0] + ez * d[2];
      if (t < s0 || t > best) continue;
      const h = Math.hypot(d[0], d[2]) || 1e-6,
        tt = (ex * d[0] + ez * d[2]) / (h * h),
        qx = C[0] + d[0] * tt - e.x,
        qz = C[2] + d[2] * tt - e.y,
        R0 = e.boss ? 33 : 19;
      if (qx * qx + qz * qz > R0 * R0) continue;
      const y = C[1] + d[1] * tt, z0 = (e.zv ?? e.z) * ST3;
      if (y >= z0 - 4 && y <= z0 + R.hoehe(e) * ST3 + 4) best = Math.min(best, tt);
    }
    for (let s = s0 + 8; s < best; s += Math.max(8, (s - s0) * 0.035)) {
      if (voll(C[0] + d[0] * s, C[1] + d[1] * s, C[2] + d[2] * s, 2)) {
        best = s;
        break;
      }
    }
    const T = [C[0] + d[0] * best, C[1] + d[1] * best, C[2] + d[2] * best],
      dx = T[0] - p.x,
      dz = T[2] - p.y,
      hz = Math.hypot(dx, dz);
    K.ziel = T;
    if (hz < 70) {
      p.a = K.yaw;
      p.pt = K.pt;
      return;
    }
    p.a = Math.atan2(dz, dx);
    const [mx, my] = off(p.x, p.y, p.a, 30), mz = (p.z + R.mund(p)) * ST3;
    p.pt = clamp(Math.atan2(T[1] - mz, Math.hypot(T[0] - mx, T[2] - my)), -1.3, 1.3);
  }
  /* Zielhilfe auf dem Handy: dreht langsam zum Gegner nahe der Bildmitte */
  function hilfeZiel(dt) {
    const g = FN.g, p = g.p;
    if (!(feuerT || look)) return;
    let best = null, bw = 0.16;
    for (const e of g.men) {
      if (e === p || !lebt(e) || freund(e, p)) continue;
      const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy);
      if (d > 900 || d < 20) continue;
      const w = Math.abs(((((Math.atan2(dy, dx) - K.yaw) % TAU) + TAU * 1.5) % TAU) - Math.PI);
      if (w < bw && g.raum.sicht(p, e)) {
        bw = w;
        best = e;
      }
    }
    if (!best) return;
    const a = Math.atan2(best.y - p.y, best.x - p.x);
    K.yaw += (((((a - K.yaw) % TAU) + TAU * 1.5) % TAU) - Math.PI) * Math.min(1, dt * 3);
  }

  /* ---------- Bild ---------- */
  /* Wie eine Figur aussieht: Ort, Blick, Teile, Laufen, Größe, Haltung. Bots in der Luft fliegen auf dem 2D-Weg, die
     Höhe kommt aus der Flugzeit. */
  function figurLage(e) {
    const g = FN.g;
    if (e === g.p && g.mode === 'fly') return null;
    let z = e.zv ?? e.z ?? 0, b = 0;
    const dx = e.x - K.cam[0], dz = e.y - K.cam[2], d2 = dx * dx + dz * dz, fr = g.tg > 1 && freund(e, g.p);
    if (d2 > (fr ? 3e3 : 1500) ** 2 && e !== g.p) return null;
    if (e.air > 0) {
      if (e.ab != null && !e.ziel && (e === g.p || e.z3)) b |= e.fs ? 32 : 128;
      else {
        const u = clamp(1 - e.air / (e.dauer || 4), 0, 1);
        z = lerp(R.FLUGZ, R.grund(e.x, e.y), u * (2 - u));
        b |= u > 0.5 ? 32 : 128;
      }
    } else if (haltung(e) === 4) b |= 256;
    else if (!e.gr && (e.vz || 0) > 0.5) b |= 64;
    if (e.down) b |= 8;
    if (e.boss || e.crown) b |= 1;
    if (e.npc && !e.boss) b |= 2;
    if (e.boss) b |= 4;
    if (e.w && e.w[e.i]) b |= 16;
    const s = e.boss ? 1.9 : e.wache ? 1.15 : 1;
    return [e.x, z * ST3, e.y, e.a, e.pt || 0, b, e.mv && e.gr !== false ? e.walk * 11 : 0, s, e.ho];
  }
  function bild3() {
    const g = FN.g, W = F3W.W;
    if (!g || !W || F3G.weg || !F3G.gl) return;
    const w = ST.w,
      h = ST.h,
      fov = (K.fov * Math.PI) / 180,
      C = K.cam,
      d = K.dir,
      P = F3G.persp(fov, w / h, 4, 26000),
      V = F3G.blick(C, [C[0] + d[0], C[1] + d[1], C[2] + d[2]]),
      VP = F3G.mal(P, V);
    K.vp = VP;
    const re = [V[0], V[4], V[8]],
      up = [V[1], V[5], V[9]],
      hl = Math.hypot(d[0], d[2]) || 1,
      fx = d[0] / hl,
      fz = d[2] / hl,
      kc = Math.cos(Math.min(1.5, Math.atan((Math.tan(fov / 2) * w) / h) + 0.25));
    const sc = F3W.szene(g, { cam: C, re, up, fx, fz, kc, t: FN.t, fig: figurLage }),
      Z = W.zeit,
      st = g.st,
      p = auge() || g.p,
      luft = g.mode === 'fly' || g.mode === 'fall',
      r = luft ? 2600 : 1150;
    const gx = luft ? C[0] + fx * r * 0.5 : p.x + fx * r * 0.45,
      gz = luft ? C[2] + fz * r * 0.5 : p.y + fz * r * 0.45,
      gy = H(gx, gz) * ST3;
    const S = {
      ...sc, vp: VP, cam: C, sonne: Z.sonne, sonC: Z.sonC, him: Z.him, grd: Z.grd, zen: Z.zen, hor: Z.hor,
      nebel: [...Z.nebel, 2e-4], nebel2: [0.00055, 300, 0.55, 0.9],
      wolke: [FN.t * 24, FN.t * 10, 0.3, 0.0011], sturm: [st.x, st.y, Math.max(0, st.r), g.mode === 'fly' ? 0 : 1],
      ton: [Z.sat, 0.34, 0, 0], t: FN.t, bel: Z.bel, wind: [0.9, 0.35], em: 1.7, bm: [0.5, 0.5, 1 / 7200, 1 / 7200],
      schatten: { mitte: [gx, gy, gz], r },
      kreise:
        st.r < 6000
          ? [
              {
                k: [st.x, st.y, Math.max(1, st.r), 3200], c: [0.3, 0.05, 1.15],
                d: Math.hypot(C[0] - st.x, C[2] - st.y) > st.r ? 0.2 : 0.62,
              },
            ]
          : [], schwelle: 2.2, bloom: 0.4,
    };
    F3G.bild(S);
  }
  let still = 0;
  function draw3(c) {
    // Ergebnis, Menü: die Maus wieder freigeben, sonst lässt sich nichts anklicken
    if (K.lock && ST.mode !== 'play') los();
    if (ST.mode === 'pause' && !FN.g.on && !F3G.weg) {
      if (still++ > 1) return;
    } else still = 0;
    const t0 = performance.now(); // ein Fehler hier darf die Bildschleife der Seite nicht anhalten
    try {
      messen(t0);
      bild3();
    } catch (e) {
      if (!fehlt++) console.error('3D-Bild:', e);
    }
    try {
      overlay(c);
    } catch (e) {
      if (!fehlt++) console.error('3D-Anzeige:', e);
    }
    FP.cpu += (performance.now() - t0 - FP.cpu) * 0.1;
  }

  /* ---------- Anzeige über dem Bild ---------- */
  function proj(x, y, z) {
    const m = K.vp;
    if (!m) return null;
    const cx = m[0] * x + m[4] * y + m[8] * z + m[12],
      cy = m[1] * x + m[5] * y + m[9] * z + m[13],
      cw = m[3] * x + m[7] * y + m[11] * z + m[15];
    if (cw <= 1) return null;
    return [((cx / cw) * 0.5 + 0.5) * ST.w, (0.5 - (cy / cw) * 0.5) * ST.h, cw];
  }
  function overlay(c) {
    const g = FN.g, w = ST.w, h = ST.h;
    c.clearRect(0, 0, w, h);
    if (!g) return;
    if (g.mode === 'fly' || g.mode === 'fall') orte(c);
    namen3(c);
    zahlen(c);
    if ((g.mode === 'run' || g.mode === 'fall') && !g.big && !g.p.down) fadenkreuz(c, g);
    if (stick) {
      c.globalAlpha = 0.5;
      c.lineWidth = 3;
      c.strokeStyle = '#fff';
      c.beginPath();
      c.arc(stick.ox, stick.oy, 46, 0, TAU);
      c.stroke();
      const x = stick.x - stick.ox, y = stick.y - stick.oy, q = Math.hypot(x, y), k = q > 46 ? 46 / q : 1;
      c.fillStyle = '#fff';
      c.beginPath();
      c.arc(stick.ox + x * k, stick.oy + y * k, 20, 0, TAU);
      c.fill();
      c.globalAlpha = 1;
    }
    if (g.red > 0) {
      c.strokeStyle = `rgba(255,45,70,${clamp(g.red * 2, 0, 0.7)})`;
      c.lineWidth = 18;
      c.strokeRect(0, 0, w, h);
    }
    if (!ST.touch && !K.lock && !K.frei && ST.mode === 'play' && !g.big && (g.mode === 'run' || g.mode === 'fall')) {
      c.textAlign = 'center';
      schrift(c, 'Klick ins Bild, um zu zielen', w / 2, h * 0.66, w < 620 ? 17 : 22);
    }
    if (FP.an) fpsBox(c);
    if (g.big) karte(c);
  }
  /* Ortsnamen über der Insel, solange man fliegt */
  function orte(c) {
    const g = FN.g, k = ST.w < 620 ? 13 : 17;
    c.textAlign = 'center';
    for (const q of g.I.poi) {
      const P = proj(q.x, H(q.x, q.y) * ST3 + 150, q.y);
      if (!P || P[2] > 9000) continue;
      c.globalAlpha = clamp((9000 - P[2]) / 2500, 0, 1);
      schrift(c, q.n, P[0], P[1], k, q.n === 'Königsburg' ? '#ffd21f' : '#fff', k * 0.3);
    }
    c.globalAlpha = 1;
  }
  /* Namen über Mitspielern und dem König, Markierung für Mitspieler am Boden */
  function namen3(c) {
    const g = FN.g, k = ST.w < 620 ? 13 : 15;
    c.textAlign = 'center';
    for (const e of g.men) {
      if (e === g.p || e.dead || e.wait) continue;
      const fr = g.tg > 1 && freund(e, g.p);
      if (!fr && !e.boss) continue;
      const z = (e.zv ?? e.z ?? 0) + R.hoehe(e) + 0.38, P = proj(e.x, z * ST3, e.y);
      if (!P) continue;
      if (e.boss && P[2] > 1500) continue;
      const a = clamp(1.4 - P[2] / 2400, 0.45, 1);
      c.globalAlpha = a;
      schrift(
        c,
        e.boss ? 'RxttenKoenig' : e.n,
        P[0],
        P[1],
        e.boss ? k + 3 : k,
        e.boss ? '#ffd21f' : e.down ? '#ff7aa6' : '#7dffc0',
        4
      );
      if (fr && e.down) {
        schrift(c, 'am Boden', P[0], P[1] + k + 2, k - 2, '#ff7aa6', 3);
        if (e.hilfe > 0) {
          c.fillStyle = '#0b1636';
          c.fillRect(P[0] - 24, P[1] + k + 8, 48, 6);
          c.fillStyle = '#7dffc0';
          c.fillRect(P[0] - 23, P[1] + k + 9, 46 * e.hilfe, 4);
        }
      }
    }
    c.globalAlpha = 1;
  }
  /* Schadenszahlen steigen auf, Kopftreffer mit Pfeil wie in 2D */
  function zahlen(c) {
    const g = FN.g;
    c.textAlign = 'center';
    for (const t of g.txt) {
      const P = proj(t.x, (t.z ?? 1) * ST3, t.y);
      if (!P) continue;
      const n = typeof t.s === 'number', z = (n ? (t.up ? 30 : 26) : 18) * clamp(520 / P[2], 0.62, 1.25);
      c.globalAlpha = clamp(t.l * 2, 0, 1);
      schrift(c, t.s, P[0], P[1], z, t.c);
      if (t.up) {
        c.font = `700 ${z}px ${F}`;
        const a = P[0] + c.measureText(t.s).width / 2 + z * 0.4, y = P[1] - z * 0.3, k = z / 30;
        c.fillStyle = '#0b1636';
        c.beginPath();
        c.moveTo(a - 11 * k, y + 8 * k);
        c.lineTo(a, y - 12 * k);
        c.lineTo(a + 11 * k, y + 8 * k);
        c.fill();
        c.fillStyle = '#ffe500';
        c.beginPath();
        c.moveTo(a - 7 * k, y + 5 * k);
        c.lineTo(a, y - 7 * k);
        c.lineTo(a + 7 * k, y + 5 * k);
        c.fill();
      }
    }
    c.globalAlpha = 1;
  }
  /* Fadenkreuz: öffnet sich mit der Streuung der Waffe und beim Laufen, Treffer zeigt ein X */
  function fadenkreuz(c, g) {
    const p = g.p,
      W = p.w[p.i],
      x = ST.w / 2,
      y = ST.h / 2,
      f = ST.h / 2 / Math.tan((K.fov * Math.PI) / 360),
      sp = W ? WP[W.k].spr * (p.mv && p.gr ? 1 : 0.6) : 0,
      o = g.mode === 'fall' ? 0 : Math.max(5, Math.tan(sp) * f);
    const L = (a, b, e, h, col, wd) => {
      c.strokeStyle = col;
      c.lineWidth = wd;
      c.beginPath();
      c.moveTo(a, b);
      c.lineTo(e, h);
      c.stroke();
    };
    c.lineCap = 'round';
    for (const [col, wd] of [['#0b1636cc', 4.5], ['#ffffff', 2]]) {
      if (W || g.mode === 'fall') {
        L(x - o - 9, y, x - o, y, col, wd);
        L(x + o, y, x + o + 9, y, col, wd);
        L(x, y - o - 9, x, y - o, col, wd);
        L(x, y + o, x, y + o + 9, col, wd);
      }
      c.fillStyle = col;
      c.beginPath();
      c.arc(x, y, wd * 0.8, 0, TAU);
      c.fill();
    }
    if (K.hit > 0) {
      const k = 7 + K.hit * 20;
      for (const [col, wd] of [['#0b1636', 5], ['#ff4d6d', 2.6]]) {
        L(x - k, y - k, x - k * 0.45, y - k * 0.45, col, wd);
        L(x + k, y - k, x + k * 0.45, y - k * 0.45, col, wd);
        L(x - k, y + k, x - k * 0.45, y + k * 0.45, col, wd);
        L(x + k, y + k, x + k * 0.45, y + k * 0.45, col, wd);
      }
    }
    if (p.rel > 0) {
      c.strokeStyle = '#ffffffcc';
      c.lineWidth = 3;
      c.beginPath();
      c.arc(x, y, 20, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - p.rel / WP[W ? W.k : 'pistole'].rel));
      c.stroke();
    }
    c.lineCap = 'butt';
  }

  /* ---------- FPS ---------- */
  function messen(t) {
    // einzelne lange Pausen (Hänger, anderer Tab) zählen nicht, lauter lange Bilder schon
    const dt = FP.last ? t - FP.last : 16.7;
    FP.last = t;
    if (dt <= 250) FP.lahm = 0;
    else if (++FP.lahm < 4) return;
    FP.ring[FP.i] = dt;
    FP.i = (FP.i + 1) % FP.ring.length;
    FP.n = Math.min(FP.ring.length, FP.n + 1);
    FP.neu++;
    // so lange bleibt nur eine Grafikkarte weg, die nicht mehr kommt
    if (!F3G.weg) FP.dunkel = 0;
    else if (ST.mode === 'play' && (FP.dunkel += dt) > 7000) {
      FP.dunkel = 0;
      setTimeout(aus3, 0);
    }
    if ((FP.zeit -= dt) > 0) return;
    FP.zeit = 250;
    let s = 0, k = Math.min(FP.n, 30);
    for (let i = 1; i <= k; i++) s += FP.ring[(FP.i - i + FP.ring.length) % FP.ring.length];
    FP.ms = s / k;
    FP.fps = 1000 / FP.ms;
    const a = Array.from(FP.ring.subarray(0, FP.n)).sort((a, b) => a - b);
    FP.low = 1000 / a[Math.min(a.length - 1, Math.floor(a.length * 0.99))];
    // schmal: die Anzeige rückt unter die Balken
    if (ST.w < 560) {
      const t = document.querySelector('#hud .tl'), b = $('stage');
      if (t && b) FP.oben = t.getBoundingClientRect().bottom - b.getBoundingClientRect().top + 8;
    }
    if (FP.auto && aktiv() && ST.mode === 'play' && !F3G.weg) auto();
  }
  /* Auto fängt in jeder Runde neu an. Nur eine Grenze von außen (fest) gilt für den ganzen Besuch, bis es wieder
     schneller geht */
  function autoNeu() {
    Object.assign(FP, {
      skala: 1, n: 0, neu: 0, pruef: 0, lang: 0, gut: 0, schlecht: 0, hoch: false, probe: null, geduld: 3,
      leicht: false, sperre: 0, pause: 15, start: F3G.q.i, ruhig: 0, wieder: 0, umsonst: 0,
    });
    if (!FP.fest) {
      FP.ziel = 48;
      FP.hoeher = 57;
    }
  }
  /* Bildrate für Auto: höchstens die letzten 60 Bilder seit der letzten Änderung, ohne die drei langsamsten. Ein
     einzelner Hänger zählt so nicht */
  function takt() {
    const l = [], n = FP.ring.length;
    for (let i = 1; i <= Math.min(60, FP.n, FP.neu); i++) l.push(FP.ring[(FP.i - i + n) % n]);
    l.sort((a, b) => a - b);
    if (l.length > 12) l.length -= 3;
    return l.length ? (1000 * l.length) / l.reduce((s, v) => s + v, 0) : 0;
  }
  /* Stufe wechseln. Geht das schief, bleibt die alte. Klappt es nicht einmal nach unten, hört Auto für diese Runde auf
     */
  function stufe3(i) {
    const alt = F3G.q.i;
    FP.neu = 0;
    try {
      F3G.wahl(i);
      groesse();
      F3W.bauen(FN.g, F3G.q.i);
    } catch (e) {
      console.warn('3D-Stufe:', e);
      FP.probe = null;
      if (i < alt) FP.auto = false;
      try {
        F3G.wahl(alt);
        groesse();
        F3W.bauen(FN.g, F3G.q.i);
      } catch (f) {}
    }
  }
  function setz(s) {
    FP.skala = s;
    FP.neu = 0;
    groesse();
  }
  /* Eine Stufe tiefer auf Probe, zuerst mit der kleinsten Auflösung. s: Auflösung, die zurückkommt, wenn es nichts
     bringt. f0: Bildrate dabei */
  function tiefer(f, s, f0) {
    const i = F3G.q.i;
    FP.probe = { k: 'stufe', i, s, f, f0, warte: 1 };
    FP.skala = 0.6;
    stufe3(i - 1);
  }
  /* Schneller geht es hier nicht. War die Rate immer dieselbe, kommt die Grenze von außen. Nach jedem vergeblichen
     Versuch ist länger Ruhe */
  function grenze(f, f0) {
    const g = (FP.decke = Math.min(f, f0));
    FP.ziel = clamp(g * 0.9, 20, 48);
    FP.hoeher = Math.min(57, g * 0.97);
    FP.fest = Math.abs(f / f0 - 1) < 0.03;
    FP.sperre = FP.pause;
    FP.pause = Math.min(120, FP.pause * 2);
  }
  /* Auto, einmal je Sekunde: erst die Auflösung, dann die Stufe. Jede Änderung muss sich lohnen, sonst wird sie
     zurückgenommen.
     Herunter: Bringt ein Schritt nichts, kommt gleich die kleinste Auflösung dran. Hilft auch sie nicht, kommt die alte
     zurück und eine Stufe tiefer wird probiert.
     Reicht die kleinste nicht, zeigt ein Vergleich mit der vollen, ob sie überhaupt etwas bringt (die Last kann sich
     inzwischen geändert haben).
     Hilft gar nichts, kommt die Grenze von außen (Stromsparen, 30-Hz-Bildschirm) oder es geht einfach nicht schneller:
     dann gilt diese Bildrate als Ziel.
     Ab und zu schaut Auto mit der kleinsten Auflösung nach, ob die Grenze noch da ist. Von allein fiele das nicht auf,
     wenn das Gerät bei voller Auflösung zufällig genauso langsam ist.
     Hinauf geht es in kleinen Schritten. Kostet einer Bilder, geht es zurück, und der nächste Versuch lässt sich mehr
     Zeit.
     War es nur eine Weile zu schwer, kommt auch die Stufe vom Anfang wieder (höchstens zwei Versuche je Runde). */
  function auto() {
    if ((FP.pruef += 250) < 1000) return;
    FP.pruef = 0;
    const q = F3G.q, f = takt(), P = FP.probe;
    if (!q || !f) return;
    // schneller als die gemerkte Grenze: sie gilt nicht mehr
    if (FP.ziel < 48 && f > FP.decke * 1.08) {
      FP.ziel = 48;
      FP.hoeher = 57;
      FP.fest = false;
    }
    if (FP.sperre > 0) FP.sperre--;
    if (P && P.warte-- > 0) return;
    FP.probe = null;
    const gut = f >= FP.ziel, uhr = F3G.gpu && F3G.ST.gpu > 0 ? F3G.ST.gpu : 0;
    if (P && P.k === 'auf') {
      if (!gut || f < P.f * 0.97) {
        if (!P.gross) FP.geduld = Math.min(120, FP.geduld * 2);
        FP.leicht = false;
        setz(P.s);
        return;
      }
      FP.geduld = Math.max(3, FP.geduld / 2);
      FP.leicht = f > P.f * 0.99;
    }
    if (P && P.k === 'hoch' && f < P.f) {
      FP.skala = 1;
      stufe3(P.i);
      return;
    }
    // reicht es, gleich die volle Auflösung versuchen
    if (P && P.k === 'stufe') {
      if (!gut && f < P.f * 1.06) {
        FP.umsonst++;
        FP.skala = P.s;
        stufe3(P.i);
        grenze(f, P.f0);
        return;
      }
      if (gut) {
        FP.probe = { k: 'auf', f, s: FP.skala, gross: true };
        setz(1);
        return;
      }
    }
    // die gemerkte Grenze gilt noch
    if (P && P.k === 'frei' && FP.ziel < 48) {
      setz(P.s);
      FP.sperre = FP.pause;
      FP.pause = Math.min(120, FP.pause * 2);
      return;
    }
    if (P && P.k === 'voll') {
      const egal = f >= P.f * 0.94, b = Math.max(f, P.f), s = egal ? 1 : P.s;
      if (gut) return;
      if (q.i > 0 && FP.umsonst < 2) tiefer(b, s, b);
      else {
        if (!egal) setz(s);
        grenze(b, b);
        FP.fest = false;
      }
      return;
    }
    if (gut) {
      FP.lang = FP.schlecht = 0;
      if (FP.ziel < 48 && FP.sperre <= 0 && FP.skala > 0.62 && (!uhr || uhr > 12)) {
        FP.probe = { k: 'frei', f, s: FP.skala };
        setz(0.6);
        return;
      }
      if (FP.skala < 1) {
        if (++FP.gut >= (f >= FP.hoeher || FP.leicht ? FP.geduld : Math.max(12, FP.geduld))) {
          FP.gut = 0;
          FP.probe = { k: 'auf', f, s: FP.skala };
          setz(Math.min(1, FP.skala + 0.05));
        }
      } else if (!FP.hoch && q.i === 1 && uhr && uhr < 4.5 && f > 57) {
        FP.hoch = true;
        FP.probe = { k: 'hoch', i: 1, f: 57, warte: 1 };
        stufe3(2);
      } else if (q.i < FP.start && FP.wieder < 2 && f >= FP.hoeher && ++FP.ruhig >= 20 + FP.wieder * 40) {
        FP.ruhig = 0;
        FP.wieder++;
        FP.probe = { k: 'hoch', i: q.i, f: FP.hoeher, warte: 1 };
        FP.skala = 0.8;
        stufe3(q.i + 1);
      }
      return;
    }
    FP.gut = 0;
    if (P && P.k === 'ab') {
      if (FP.skala > 0.62) {
        FP.probe = { ...P, f };
        setz(f >= P.f * 1.06 ? Math.max(0.6, FP.skala - 0.1) : 0.6);
        return;
      }
      if (f < P.f0 * 1.1) {
        const t = 1000 / f;
        if (q.i > 0 && FP.umsonst < 2 && (!uhr || uhr >= t * 0.6 || FP.cpu >= t * 0.45)) tiefer(f, P.s0, P.f0);
        else {
          setz(P.s0);
          grenze(f, P.f0);
        }
        return;
      }
    } else if (FP.sperre > 0 || ++FP.schlecht < 2) return;
    else if (FP.skala > 0.62) {
      FP.probe = { k: 'ab', f, f0: f, s0: FP.skala };
      setz(Math.max(0.6, FP.skala - 0.1));
      return;
    }
    if (++FP.lang >= 3) {
      FP.lang = 0;
      FP.probe = { k: 'voll', f, s: FP.skala };
      setz(1);
    }
  }
  function fpsBox(c) {
    const q = F3G.q, col = FP.fps >= 55 ? '#7dffc0' : FP.fps >= 30 ? '#ffe500' : '#ff6a7a';
    if (ST.w < 560) {
      // Handy: klein und oben links, unten liegen Waffen und Knöpfe
      const x = 12,
        W = 150,
        H = 62,
        y = FP.oben || 84;
      c.fillStyle = '#0a1d57cc';
      c.fillRect(x, y, W, H);
      c.textAlign = 'left';
      c.font = `700 19px ${F}`;
      c.fillStyle = col;
      c.fillText(Math.round(FP.fps) + ' FPS', x + 8, y + 21);
      c.font = '600 11.5px "Barlow Semi Condensed",system-ui,sans-serif';
      c.fillStyle = '#e6efff';
      c.fillText(`${FP.ms.toFixed(1)} ms · 1 % tief: ${Math.round(FP.low)}`, x + 8, y + 37);
      c.fillText(`${F3G.w}×${F3G.h} · ${q ? q.n : ''}${FP.auto ? ' (Auto)' : ''}`, x + 8, y + 52);
      return;
    }
    const x = 12, W = 196, H = 118, y = ST.h - H - 12;
    c.fillStyle = '#0a1d57cc';
    c.fillRect(x, y, W, H);
    c.strokeStyle = '#ffffff55';
    c.lineWidth = 1;
    c.strokeRect(x + 0.5, y + 0.5, W - 1, H - 1);
    c.textAlign = 'left';
    c.font = `700 26px ${F}`;
    c.fillStyle = col;
    c.fillText(Math.round(FP.fps) + ' FPS', x + 10, y + 30);
    c.font = '600 12.5px "Barlow Semi Condensed",system-ui,sans-serif';
    c.fillStyle = '#e6efff';
    c.fillText(`${FP.ms.toFixed(1)} ms · 1 % tief: ${Math.round(FP.low)} FPS`, x + 10, y + 48);
    c.fillText(
      `${F3G.gpu && F3G.ST.gpu ? 'GPU ' + F3G.ST.gpu.toFixed(1) + ' ms · ' : ''}CPU ${FP.cpu.toFixed(1)} ms`,
      x + 10,
      y + 63
    );
    c.fillText(`${F3G.ST.dc} Draw Calls · ${Math.round(F3G.ST.dr / 1000)}k Dreiecke`, x + 10, y + 78);
    c.fillText(`${F3G.w}×${F3G.h} · ${q ? q.n : ''}${FP.auto ? ' (Auto)' : ''}`, x + 10, y + 93);
    const n = Math.min(FP.n, 90), gx = x + 10, gy = y + H - 8, bw = (W - 20) / 90;
    for (let i = 0; i < n; i++) {
      const v = FP.ring[(FP.i - n + i + FP.ring.length) % FP.ring.length], hh = Math.min(14, (v / 50) * 14);
      c.fillStyle = v > 33.4 ? '#ff6a7a' : v > 18 ? '#ffe500' : '#7dffc0';
      c.fillRect(gx + i * bw, gy - hh, Math.max(1, bw - 0.4), hh);
    }
    c.fillStyle = '#ffffff40';
    c.fillRect(gx, gy - (14 * 16.7) / 50, W - 20, 1);
  }

  /* ---------- Eingabe ---------- */
  /* Geht das Fangen der Maus hier gar nicht (eingebettete Seite, alter Browser), dreht man mit gedrückter Maustaste */
  function frei() {
    if (K.frei) return;
    K.frei = true;
    say('Maustaste halten und ziehen: umsehen. Linke Taste feuert.', 4200);
  }
  function sperren() {
    if (ST.touch || K.lock || K.frei) return;
    const c = $('cv');
    if (!c.requestPointerLock) {
      frei();
      return;
    }
    // SecurityError: gleich nach Esc, nächster Klick geht wieder
    const nein = e => {
      if (e && (e.name === 'WrongDocumentError' || e.name === 'NotSupportedError')) frei();
    };
    try {
      const r = c.requestPointerLock({ unadjustedMovement: true });
      if (r && r.catch)
        r.catch(e => {
          if (e && e.name === 'NotSupportedError') {
            try {
              const s = c.requestPointerLock();
              if (s && s.catch) s.catch(nein);
            } catch (f) {
              nein(f);
            }
          } else nein(e);
        });
      else K.alt = true;
    } catch (e) {
      try {
        c.requestPointerLock();
        K.alt = true;
      } catch (f) {
        frei();
      }
    }
  }
  document.addEventListener('pointerlockerror', () => {
    if (K.alt && aktiv()) frei();
  });
  const los = () => {
    if (document.pointerLockElement)
      try {
        document.exitPointerLock();
      } catch (e) {}
  };
  document.addEventListener('pointerlockchange', () => {
    const an = document.pointerLockElement === $('cv');
    K.lock = an;
    if (!an) {
      fire = false;
      K.zoom = false;
      lost = performance.now();
      if (aktiv() && ST.mode === 'play')
        setTimeout(() => {
          if (ST.mode === 'play' && !K.lock && aktiv() && !FN.g.big) pause();
        }, 60);
    }
  });
  /* Esc hat gerade die Maus freigegeben: nicht gleich auch noch die Pause wieder schließen */
  addEventListener(
    'keydown',
    e => {
      if (e.code === 'Escape' && performance.now() - lost < 250 && aktiv()) {
        e.stopImmediatePropagation();
        e.preventDefault();
      }
    },
    true
  );
  $('menu').addEventListener(
    'click',
    e => {
      if (aktiv() && e.target.closest('[data-act=resume]')) sperren();
    },
    true
  );
  G.down = function (x, y, e) {
    if (!aktiv()) return O.down.call(G, x, y, e);
    const g = FN.g;
    if (e.pointerType === 'touch') {
      if (g.big) {
        gross(false);
        return;
      }
      if (g.mode === 'fly' && x > ST.w * 0.42) {
        springen();
        return;
      }
      if (x < ST.w * 0.42 && !stick) stick = { id: e.pointerId, ox: x, oy: y, x, y };
      else if (!look) look = { id: e.pointerId, x, y, t: performance.now(), weg: 0 };
      return;
    }
    if (!K.lock && !K.frei) {
      sperren();
      if (g.big) gross(false);
      return;
    }
    if (g.big) {
      gross(false);
      return;
    }
    if (g.mode === 'fly') {
      springen();
      return;
    }
    if (g.mode === 'seh') {
      weiter();
      return;
    }
    knoepfe(e);
  };
  // kommt die zweite Taste dazu, meldet der Browser nur eine Bewegung
  const knoepfe = e => {
    const f = !!(e.buttons & 1);
    if (f && !fire) klick = true;
    fire = f;
    K.zoom = !!(e.buttons & 2);
  };
  G.move = function (x, y, e) {
    if (!aktiv()) return O.move.call(G, x, y, e);
    if (ST.mode !== 'play') return;
    if (e.pointerType === 'touch') {
      if (stick && stick.id === e.pointerId) {
        stick.x = x;
        stick.y = y;
      }
      if (look && look.id === e.pointerId) {
        const dx = x - look.x, dy = y - look.y;
        look.x = x;
        look.y = y;
        look.weg += Math.abs(dx) + Math.abs(dy);
        dreh(dx * 0.0062, dy * 0.0052);
      }
      return;
    }
    if (!K.lock && !(K.frei && e.buttons)) return;
    const k = (K.zoom ? 0.0013 : 0.0022) * (K.lock ? 1 : 1.6);
    dreh((e.movementX || 0) * k, (e.movementY || 0) * k);
    knoepfe(e);
  };
  const dreh = (dx, dy) => {
    K.yaw = (((K.yaw + dx) % TAU) + TAU) % TAU;
    K.pt = clamp(K.pt - dy, -1.25, 1.05);
  };
  G.up = function (x, y, e) {
    if (!aktiv()) return O.up.call(G, x, y, e);
    if (e.pointerType === 'touch') {
      if (stick && stick.id === e.pointerId) stick = null;
      if (look && look.id === e.pointerId) {
        if (look.weg < 12 && performance.now() - look.t < 260) klick = true;
        look = null;
      }
      return;
    }
    knoepfe(e);
  };
  G.hold = function (a, on) {
    if (a === 'feuer') {
      feuerT = on;
      if (on) klick = true;
      return;
    }
    return O.hold.call(G, a, on);
  };
  G.hudAct = function (a, el) {
    if (!aktiv()) return O.hudAct.call(G, a, el);
    const g = FN.g;
    if (a === 'spring') {
      if (g.mode === 'fly') springen();
      else spring = true;
      return;
    }
    if (a === 'jump') {
      springen();
      return;
    }
    if (a === 'build') {
      bauen3();
      return;
    }
    if (a === 'ziel') {
      K.zoom = !K.zoom;
      return;
    }
    return O.hudAct.call(G, a, el);
  };
  G.key = function (c) {
    if (!aktiv()) return O.key.call(G, c);
    const g = FN.g;
    if (c === 'KeyF') {
      FP.an = !FP.an;
      S.f3fps = FP.an;
      save();
      return;
    }
    if (c === 'Space') {
      if (g.mode === 'fly') springen();
      else if (g.mode === 'seh') weiter();
      else spring = true;
      return;
    }
    if (c === 'KeyQ') {
      bauen3();
      return;
    }
    if (c === 'KeyE' && !retten(g.p)) {
      swap();
      return;
    }
    if (c === 'KeyR' && g.mode === 'run') {
      nachladen();
      return;
    }
    if (c === 'KeyC') {
      ducken();
      return;
    }
    const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(c);
    if (i >= 0 && g.mode === 'run') waffe(i);
  };
  G.wheel = function (d) {
    return O.wheel.call(G, d);
  };
  /* Die Seite wechselt die Welt, ohne Fortnite aufzuräumen (nur leave wird gerufen): dann hier das Bild ausblenden und
     die Insel von der Grafikkarte nehmen */
  const weg3 = () => {
    if (D3 || (glc && glc.style.display !== 'none')) {
      D3 = false;
      zeige(false);
      F3W.leeren();
    }
  };
  G.leave = function () {
    fire = klick = feuerT = spring = false;
    stick = look = null;
    K.zoom = false;
    los();
    queueMicrotask(() => {
      if (ST.g !== G) weg3();
    });
    return O.leave.call(G);
  };
  G.idleInit = function () {
    D3 = false;
    los();
    zeige(false);
    F3W.leeren();
    return O.idleInit.call(G);
  };
  G.idle = function (dt) {
    return O.idle.call(G, dt);
  };
  /* Unter 20 Bildern je Sekunde kappt gemeinsam/buehne.js die Zeit je Bild, und das Spiel liefe langsamer als auf dem
     Server. Online holen weitere Schritte sie nach, höchstens eine Viertelsekunde je Bild */
  let uhr3 = 0;
  G.update = function (dt) {
    if (!aktiv()) return O.update.call(G, dt);
    const j = performance.now(),
      d = dt >= 0.05 && FN.g.on ? clamp((j - uhr3) / 1000, dt, 0.25) : dt,
      n = Math.max(1, Math.ceil(d / 0.05 - 0.01));
    uhr3 = j;
    for (let i = 0; i < n && aktiv(); i++) update3(d / n);
  };
  G.draw = function (c) {
    if (!aktiv()) {
      if (glc && glc.style.display !== 'none') zeige(false);
      return O.draw.call(G, c);
    }
    draw3(c);
  };
  // still: die neue Größe leert das Bild, auch in der Pause
  G.resize = function () {
    still = 0;
    O.resize.call(G);
    if (glc && F3G.gl) groesse();
  };

  /* ---------- Online: eigene Warteräume (Spiel f3), die Nachrichten tragen Höhe und Neigung ---------- */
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
  function los3() {
    const h = {
      raum: (...a) => {
        FN.g = null;
        raum(...a);
      },
      start: d => {
        D3 = true;
        play(d);
      },
      weg: c => Netz.getrennt('f3', c),
    };
    for (const k in post3)
      h[k] = (...a) => {
        const g = FN.g;
        if (g && g.on && g.d3) post3[k](...a);
      };
    Netz.auf(['hallo', FASSUNG, 'f3', S.name, S.lvl.fn, modus()], h);
  }
})();
