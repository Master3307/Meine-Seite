'use strict';
/* „Letzte Insel“ in 3D: ein Schritt der Runde mit eigener Figur und ein Bild. */
FN.spiel3 = (() => {
  const { HILFE } = FN.werte;
  const { inside } = FN.gelaende;
  const { hurt, fuehrer } = FN.leute;
  const { nach, weich, flug, turn, gang } = FN.bewegung;
  const { hart, hacken, truhen, pickup } = FN.beute;
  const { wall, shoot } = FN.schuss;
  const { kreis, feinde, umwelt } = FN.runde;
  const { sfx, ambient } = FN.klang;
  const { gross } = FN.karte;
  const { say, hilfe, angebot, zuschauen, result, ortschaft, hud } = FN.anzeige;
  const { retten, eilig } = FN.spiel;
  const { K, kamera3, zielen } = FN.kamera;
  const { bild3 } = FN.szene;
  const { FP, messen } = FN.tempo;
  const { lauf, EIN, hilfeZiel, los } = FN.eingabe;
  const { overlay } = FN.anzeige3;
  const { ort3, andere3, melden3 } = FN.online3;
  const R = FN.hoehe;

  let fehlt = 0; // Fehler beim Zeichnen, nur der erste kommt in die Konsole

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
      if (EIN.spring && !p.fs) {
        p.fs = 1;
        sfx.jump();
      }
      EIN.spring = false;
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
      const feuert = (EIN.fire || EIN.klick || EIN.feuerT) && !!p.w[p.i] && !hilf;
      g.zielt = K.zoom;
      // zu tief gefallen
      const ox = p.x,
        oy = p.y,
        b = R.walk3(p, ...gang(p, m.x, m.y, eilig(m) && !feuert, K.zoom, dt), dt, EIN.spring && !p.down && !hilf),
        q = dt || 1;
      EIN.spring = false;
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
      EIN.klick = false;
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
  return { springen, bauen3, update3, draw3 };
})();
