'use strict';
/* „Letzte Insel“ in 3D: ein Schritt der Runde mit Kamera und Zielen, und ein Bild. Den gemeinsamen Teil des Schritts
   macht schritt.js. */
FN.spiel3 = (() => {
  const { nach, weich, takt, turn, gang } = FN.bewegung;
  const { shoot } = FN.schuss;
  const { sfx, ambient } = FN.klang;
  const { say, ortschaft, hud } = FN.anzeige;
  const { funken } = FN.effekte;
  const {
    beginn, fliegen, gelandet, eilig, helfen, bewegt, nehmen, begleiten, ausklang, drumherum,
  } = FN.schritt;
  const { K, kamera3, zielen } = FN.kamera;
  const { bild3 } = FN.szene;
  const { FP, messen } = FN.tempo;
  const { lauf, EIN, hilfeZiel, los } = FN.eingabe;
  const { overlay } = FN.anzeige3;
  const R = FN.hoehe;

  let fehlt = 0; // Fehler beim Zeichnen, nur der erste kommt in die Konsole

  R.raum.ab = (p, x, y, selbst) => {
    R.ab3(p, x, y);
    p.zv = p.z;
    p.a = K.yaw;
    if (!selbst) return;
    say(ST.touch ? 'Sprung-Knopf öffnet den Gleiter' : 'Leertaste öffnet den Gleiter', 2600);
    K.pt = Math.min(K.pt, -0.75);
  };
  /* Sichtbare Höhe: Stufen und Klettern werden kurz geglättet, damit Kamera und Figur nicht springen */
  function glatt(e, dt) {
    const z = e.z || 0;
    if (e.zv == null || Math.abs(z - e.zv) > 2.5 || !e.gr || e.air > 0) e.zv = z;
    else e.zv += (z - e.zv) * nach(16, dt);
    weich(e, dt);
  }
  function update3(dt) {
    const g = FN.g, p = g.p;
    K.hit -= dt;
    g.ohr = [-Math.sin(K.yaw), Math.cos(K.yaw)];
    const m = lauf();
    let kam = false;
    beginn(dt);
    if (g.mode === 'fly') fliegen();
    else if (g.mode === 'fall') {
      p.a = turn(p.a, K.yaw, dt * 5);
      if (EIN.spring && !p.fs) {
        p.fs = 1;
        sfx.jump();
      }
      EIN.spring = false;
      const gl = R.gleiten3(p, m, dt);
      p.air = clamp(((p.z - R.grund(p.x, p.y)) / R.FLUGZ) * 4.2, 0.01, 4.2);
      if (gl) {
        R.landen3(p);
        gelandet();
      }
    } else if (g.mode === 'run') {
      takt(p, dt);
      const hilf = helfen(p);
      if (hilf) m.x = m.y = 0;
      const feuert = (EIN.fire || EIN.klick || EIN.feuerT) && !!p.w[p.i] && !hilf;
      g.zielt = K.zoom;
      const ox = p.x,
        oy = p.y,
        b = R.walk3(p, ...gang(p, m.x, m.y, eilig(m) && !feuert, K.zoom, dt), dt, EIN.spring && !p.down && !hilf);
      EIN.spring = false;
      if (!bewegt(p, b, ox, oy, dt)) return;
      glatt(p, dt);
      kamera3(dt);
      kam = true;
      if (ST.touch) hilfeZiel(dt);
      zielen();
      if (feuert) shoot(p);
      EIN.klick = false;
      nehmen(p, dt);
    } else if (g.mode === 'seh') begleiten();
    else if (ausklang(dt)) return;
    drumherum(dt);
    funken(dt);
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
  function draw3(c) {
    // Ergebnis, Menü: die Maus wieder freigeben, sonst lässt sich nichts anklicken
    if (K.lock && ST.mode !== 'play') los();
    if (ST.mode === 'pause' && !FN.g.on && !FN.grafik.weg) {
      if (FP.still++ > 1) return;
    } else FP.still = 0;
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
  return { update3, draw3 };
})();
