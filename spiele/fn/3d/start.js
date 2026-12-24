'use strict';
/* „Letzte Insel“ in 3D: Menü, Start und Ende. Diese Datei hängt sich als Weiche vor die Methoden von GAMES.fn. Ohne
   3D-Runde rufen die Weichen genau die alten 2D-Methoden auf.
   Hat der Browser eine andere 3D-Datei nicht bekommen (Verbindung weg), bricht diese hier schon beim Holen der Namen ab,
   und alles bleibt, wie es in 2D ist. */
FN.start3 = (() => {
  const { modus } = FN.werte;
  const { leer, A } = FN.klang;
  const { say, bar } = FN.anzeige;
  const { raum } = FN.online;
  const { hoch, tageszeit, bauen, leeren } = FN.welt;
  const { aktiv, K } = FN.kamera;
  const { FP, groesse, autoNeu } = FN.tempo;
  const { EIN, los } = FN.eingabe;
  const { beitritt3, post3 } = FN.online3;
  const { update3, draw3 } = FN.spiel3;
  const { GPU, ok3, rat3, NEIN, kaputt3 } = FN.webgl;
  const R = FN.hoehe;

  const G = GAMES.fn, O = Object.assign({}, G);
  // D3: Die nächste Runde läuft in 3D. fort: Die Grafikkarte war beim Aufhören weg
  let D3 = false,
    fort = false;

  const QN = ['Niedrig', 'Mittel', 'Hoch', 'Auto'];
  let glc = null;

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
  const stufe0 = () => {
    const q = S.f3q ?? 3;
    FP.auto = q === 3;
    return q === 3 ? (ST.touch || GPU.ohneGpu ? 0 : 1) : q;
  };
  let weg0 = -1e9,
    wegN = 0; // wann die Grafik zuletzt weg war und wie oft kurz hintereinander
  FN.grafik.verloren = () => {
    const t = performance.now();
    wegN = t - weg0 < 20000 ? wegN + 1 : 1;
    weg0 = t;
    if (aktiv()) say('Grafik wird neu geladen …', 2500);
  };
  /* Die Grafik ist wieder da: Insel neu hochladen. Passt sie nicht mehr in den Speicher oder war die Grafik gleich
     zweimal weg, dann eine Stufe tiefer, sonst ginge das endlos so weiter.
     Steht gerade das Menü offen, wird darin auch der 3D-Knopf wieder frei */
  FN.grafik.wieder = () => {
    if (fort) {
      fort = false;
      GPU.ok = true;
      if (ST.g === G && ST.mode === 'menu' && $('menu').querySelector('[data-act=fn3]')) menu(G.menu());
    }
    FP.probe = null;
    FP.neu = FP.dunkel = FP.still = 0;
    if (!aktiv()) return;
    const runter = e => {
      const i = FN.grafik.q.i;
      if (!i) throw e;
      console.warn('3D-Welt, Stufe ' + i + ':', e);
      FP.hoch = true;
      FN.grafik.wahl(i - 1);
      FN.welt.W.stufe = i - 1;
    };
    try {
      if (wegN > 1 && FN.grafik.q.i) runter('Grafik mehrmals verloren');
      for (;;)
        try {
          hoch();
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
      (ok3() && !(d3 && GPU.ohneGpu) ? '' : rat3());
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

  G.hud = function () {
    const h = O.hud.call(G);
    if (!D3 || !ST.touch) return h;
    return (
      h +
      '<button id="f3F" class="f3k f3feuer" data-hold="feuer" aria-label="Feuern"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v5M12 17v5M2 12h5M17 12h5" stroke="currentColor" stroke-width="3" fill="none"/><circle cx="12" cy="12" r="4"/></svg></button><button id="f3J" class="f3k f3spring" data-hud="spring" aria-label="Springen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 9h-5v9H9v-9H4z"/></svg></button>'
    );
  };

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
    fort = FN.grafik.weg;
    kaputt3(t);
    if (on) ohne3(t);
    else toMenu();
  }
  /* Klappt die Insel in dieser Stufe nicht (die Bodentextur für Hoch braucht viel Speicher), dann eine Stufe tiefer */
  function welt3(g) {
    const z = tageszeit(g.I);
    for (;;)
      try {
        bauen(g, FN.grafik.q.i, z);
        return;
      } catch (e) {
        const i = FN.grafik.q.i;
        if (!i) throw e;
        console.warn('3D-Welt, Stufe ' + i + ':', e);
        leeren();
        FN.grafik.wahl(i - 1);
      }
  }
  G.start = function (d) {
    if (!D3) {
      zeige(false);
      return O.start.call(G, d);
    }
    let gut = false;
    try {
      gut = FN.grafik.an(leinwand(), stufe0());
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
    EIN.fire = EIN.klick = EIN.feuerT = EIN.spring = false;
    EIN.stick = EIN.look = null;
    autoNeu();
    for (const e of g.all) {
      e.zv = e.z || 0;
    }
    zeige(true);
    groesse();
    say(
      FN.grafik.weg
        ? 'Grafik wird neu geladen …'
        : ST.touch
          ? 'Tipp auf „Abspringen“'
          : 'Klick ins Bild, dann Leertaste: abspringen',
      4500
    );
  };
  /* Die Seite wechselt die Welt, ohne Fortnite aufzuräumen (nur leave wird gerufen): dann hier das Bild ausblenden und
     die Insel von der Grafikkarte nehmen */
  const weg3 = () => {
    if (D3 || (glc && glc.style.display !== 'none')) {
      D3 = false;
      zeige(false);
      leeren();
    }
  };
  G.leave = function () {
    EIN.fire = EIN.klick = EIN.feuerT = EIN.spring = false;
    EIN.stick = EIN.look = null;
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
    leeren();
    return O.idleInit.call(G);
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
    FP.still = 0;
    O.resize.call(G);
    if (glc && FN.grafik.gl) groesse();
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
  return { aus3 };
})();
