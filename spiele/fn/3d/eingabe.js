'use strict';
/* „Letzte Insel“ in 3D: Maus, Tasten und Berührung. Legt sich vor die Eingabe des 2D-Spiels, ohne 3D-Runde rufen die
   Weichen genau die alten Methoden auf. */
FN.eingabe = (() => {
  const { lebt, freund } = FN.leute;
  const { gross } = FN.karte;
  const { say } = FN.anzeige;
  const { weiter, retten, swap, nachladen, ducken, waffe } = FN.spiel;
  const { K, aktiv } = FN.kamera;
  const { FP } = FN.tempo;

  const G = GAMES.fn, O = Object.assign({}, G);
  // Feuertaste gehalten oder eben gedrückt, Feuer- und Sprungknopf, linker und rechter Daumen, wann die Maus frei wurde
  const EIN = { fire: false, klick: false, feuerT: false, spring: false, stick: null, look: null, lost: 0 };

  /* Laufrichtung aus WASD oder Stick, gedreht nach der Blickrichtung der Kamera */
  function lauf() {
    let m = dir();
    if (EIN.stick) {
      const x = EIN.stick.x - EIN.stick.ox, y = EIN.stick.y - EIN.stick.oy, q = Math.hypot(x, y);
      m = q > 8 ? { x: x / Math.max(q, 46), y: y / Math.max(q, 46) } : { x: 0, y: 0 };
    }
    const c = Math.cos(K.yaw), s = Math.sin(K.yaw);
    return { x: c * -m.y - s * m.x, y: s * -m.y + c * m.x };
  }
  /* Zielhilfe auf dem Handy: dreht langsam zum Gegner nahe der Bildmitte */
  function hilfeZiel(dt) {
    const g = FN.g, p = g.p;
    if (!(EIN.feuerT || EIN.look)) return;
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
      EIN.fire = false;
      K.zoom = false;
      EIN.lost = performance.now();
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
      if (e.code === 'Escape' && performance.now() - EIN.lost < 250 && aktiv()) {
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
        FN.spiel3.springen();
        return;
      }
      if (x < ST.w * 0.42 && !EIN.stick) EIN.stick = { id: e.pointerId, ox: x, oy: y, x, y };
      else if (!EIN.look) EIN.look = { id: e.pointerId, x, y, t: performance.now(), weg: 0 };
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
      FN.spiel3.springen();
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
    if (f && !EIN.fire) EIN.klick = true;
    EIN.fire = f;
    K.zoom = !!(e.buttons & 2);
  };
  G.move = function (x, y, e) {
    if (!aktiv()) return O.move.call(G, x, y, e);
    if (ST.mode !== 'play') return;
    if (e.pointerType === 'touch') {
      if (EIN.stick && EIN.stick.id === e.pointerId) {
        EIN.stick.x = x;
        EIN.stick.y = y;
      }
      if (EIN.look && EIN.look.id === e.pointerId) {
        const dx = x - EIN.look.x, dy = y - EIN.look.y;
        EIN.look.x = x;
        EIN.look.y = y;
        EIN.look.weg += Math.abs(dx) + Math.abs(dy);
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
      if (EIN.stick && EIN.stick.id === e.pointerId) EIN.stick = null;
      if (EIN.look && EIN.look.id === e.pointerId) {
        if (EIN.look.weg < 12 && performance.now() - EIN.look.t < 260) EIN.klick = true;
        EIN.look = null;
      }
      return;
    }
    knoepfe(e);
  };
  G.hold = function (a, on) {
    if (a === 'feuer') {
      EIN.feuerT = on;
      if (on) EIN.klick = true;
      return;
    }
    return O.hold.call(G, a, on);
  };
  G.hudAct = function (a, el) {
    if (!aktiv()) return O.hudAct.call(G, a, el);
    const g = FN.g;
    if (a === 'spring') {
      if (g.mode === 'fly') FN.spiel3.springen();
      else EIN.spring = true;
      return;
    }
    if (a === 'jump') {
      FN.spiel3.springen();
      return;
    }
    if (a === 'build') {
      FN.spiel3.bauen3();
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
      if (g.mode === 'fly') FN.spiel3.springen();
      else if (g.mode === 'seh') weiter();
      else EIN.spring = true;
      return;
    }
    if (c === 'KeyQ') {
      FN.spiel3.bauen3();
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
  return { EIN, lauf, hilfeZiel, los };
})();
