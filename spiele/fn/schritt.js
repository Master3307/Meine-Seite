'use strict';
/* „Letzte Insel“: ein Schritt der Runde im Browser, soweit er in 2D und 3D gleich ist. Zusammengesetzt wird er in
   spiel.js und 3d/spiel.js, dort stehen Kamera und Zielen. Was in 2D und 3D verschieden ist, kommt aus g.raum. */
FN.schritt = (() => {
  const { HILFE } = FN.werte;
  const { inside } = FN.gelaende;
  const { hurt, fuehrer, helfbar } = FN.leute;
  const { flug } = FN.bewegung;
  const { hart, hacken, truhen, pickup } = FN.beute;
  const { kreis, feinde, umwelt } = FN.runde;
  const { sfx } = FN.klang;
  const { gross } = FN.karte;
  const { say, hilfe, angebot, zuschauen, result } = FN.anzeige;
  const { andere, melden } = FN.online;

  function beginn(dt) {
    const { g } = FN;
    FN.t += dt;
    g.red -= dt;
    g.shake = Math.max(0, g.shake - dt * 1.5);
    flug(dt);
  }
  /* Laufrichtung aus WASD oder dem linken Daumen */
  function richtung(stick) {
    if (!stick) return dir();
    const x = stick.x - stick.ox, y = stick.y - stick.oy, q = Math.hypot(x, y);
    return q > 8 ? { x: x / Math.max(q, 46), y: y / Math.max(q, 46) } : { x: 0, y: 0 };
  }

  /* ---------- Flugzeug und Absprung ---------- */
  /* Hinter der Küste springt man von selbst */
  function fliegen() {
    const { g } = FN, P = g.plane;
    if (!P) return;
    const drin = inside(P.x, P.y, 0.86);
    if (g.drin && !drin) springen();
    g.drin = drin;
  }
  function springen() {
    const { g } = FN;
    if (!g || g.mode !== 'fly' || !g.plane) return;
    const P = g.plane;
    if (!inside(P.x, P.y, 1.02)) {
      say('Noch über dem Meer');
      return;
    }
    if (g.on) Netz.sag(['j']);
    ab(P.x, P.y, true);
    sfx.jump();
  }
  /* Aus dem Flugzeug hinaus. selbst: Man ist gesprungen, sonst wirft einen der Server hinaus */
  function ab(x, y, selbst) {
    const { g } = FN;
    g.mode = 'fall';
    $('fnGo').hidden = true;
    gross(false);
    g.raum.ab(g.p, x, y, selbst);
  }
  function gelandet() {
    const { g } = FN;
    g.mode = 'run';
    g.p.grace = 10;
    say('Such eine Truhe. Bäume geben Holz.', 3200);
  }

  /* ---------- Am Boden ---------- */
  /* Sprinten: Umschalt halten, auf dem Handy ein Knopf. Er gilt, bis man stehen bleibt */
  const eilig = m => {
    const { g } = FN;
    const geht = !!(m.x || m.y);
    if (g.ging && !geht) g.eil = false;
    g.ging = geht;
    return !!g.eil || ST.keys.has('ShiftLeft') || ST.keys.has('ShiftRight');
  };
  /* Mitspieler am Boden in Reichweite, und ob man ihm gerade aufhilft. Online entscheidet der Server, der Browser
     meldet nur. */
  const retten = p => {
    const { g } = FN;
    let o = null, d = 70;
    if (g.tg > 1)
      for (const e of g.teams[p.tm].ms)
        if (e !== p && e.down && !e.dead) {
          const q = dist(e, p);
          if (q < d) {
            d = q;
            o = e;
          }
        }
    return o && helfbar(p, o) ? o : null;
  };
  /* true: Man hilft gerade jemandem auf und steht dabei still */
  function helfen(p) {
    const o = p.down ? null : retten(p), hilf = !!o && (ST.keys.has('KeyE') || !!FN.g.halte);
    hilfe(o, hilf);
    return hilf;
  }
  /* Was ein Schritt auslöst: b ist das Hindernis im Weg, (ox, oy) der Ort davor. false: Man ist dabei ausgeschieden */
  function bewegt(p, b, ox, oy, dt) {
    const { g } = FN, q = dt || 1;
    p.vx = (p.x - ox) / q;
    p.vy = (p.y - oy) / q;
    if (g.mode !== 'run') return false; // zu tief gefallen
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
    }
    return g.mode === 'run';
  }
  function nehmen(p, dt) {
    if (p.down) {
      angebot(null);
      return;
    }
    truhen([p], dt);
    angebot(pickup(p));
  }

  /* ---------- Raus oder gewonnen ---------- */
  /* Allein: Wem man zusieht, der scheidet aus, dann ist der Nächste im Team dran. Online sagt das der Server */
  function begleiten() {
    const { g } = FN;
    if (g.on || (g.auge && !g.auge.dead)) return;
    g.auge = fuehrer(g.teams[g.p.tm]) || g.auge;
    zuschauen();
  }
  /* Kurz nach dem Ende kommt das Ergebnis. true: Hier ist die Runde damit vorbei, online läuft sie weiter */
  function ausklang(dt) {
    const { g } = FN;
    g.end -= dt;
    if (g.end > 0) return false;
    if (g.on) g.mode = 'seh';
    result();
    return !g.on;
  }

  /* ---------- Die anderen und die Insel ---------- */
  function drumherum(dt) {
    const { g } = FN, p = g.p;
    if (g.mode !== 'fly' && g.mode !== 'end' && (g.mode !== 'seh' || !g.on)) g.time += dt;
    if (g.on) {
      if (p.down) p.hilfe = p.gehilft ? Math.min(1, p.hilfe + dt / HILFE) : Math.max(0, p.hilfe - dt * 0.6);
      andere(dt);
      kreis(dt);
      melden(dt);
    } else if (g.mode === 'run' || g.mode === 'fall' || g.mode === 'seh') feinde(dt);
    umwelt(dt);
  }
  return {
    beginn, richtung, fliegen, springen, ab, gelandet, eilig, retten, helfen, bewegt, nehmen, begleiten, ausklang,
    drumherum,
  };
})();
