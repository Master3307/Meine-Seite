'use strict';
/* Fortnite 3D: dieselbe Insel, dieselben Teams und dieselbe Beute wie 2D, aber mit Höhe.
   Springen, Schwerkraft, Klettern bis eine Stufe hoch, Zielen nach oben und unten, Kugeln, Treffer und Sicht in 3D.
   Läuft im Browser und auf dem Server. Darum beim Laden kein Bild und kein Ton.
   z ist wie in 2D die Höhe der Füße in Stufen, vz die Geschwindigkeit nach oben in Stufen je Sekunde. Eine Stufe ist im
   Bild STUFE Einheiten hoch. */
GAMES.fn3 = (() => {
  const X = GAMES.fn.innen, { WP, LV, KRIECH, GANG } = X;
  // RS: so weit darf die Mitte neben etwas sein, auf dem man steht
  const STUFE = 64,
    GRAV = 18,
    JV = 5.37,
    FALL = 14,
    STEP = 0.3,
    KLETTER = 3.2,
    KOPF = 0.78,
    KOPFX = 1.5,
    RS = 8;
  // Flughöhe, freier Fall, Schirm, Schirm geht auf, Tempo waagerecht, längste Zeit in der Luft
  const FLUGZ = 20,
    FREI = 6,
    SCHIRM = 1.5,
    OFFEN = 5,
    FREIV = 260,
    SCHIRMV = 420,
    LUFTMAX = 25;
  let g = null, sende = null;

  /* ---------- Körper und Hindernisse ---------- */
  const hoehe = e => (e.boss ? 1.9 : e.down ? 0.45 : e.hal === 3 ? 0.6 : e.hal === 2 ? 0.7 : e.wache ? 1.15 : 1),
    mund = e => (e.boss ? 1.35 : e.down ? 0.3 : e.hal === 3 ? 0.38 : e.hal === 2 ? 0.48 : e.wache ? 0.8 : 0.7),
    auge = e => hoehe(e) * 0.85;
  // Kisten und Holz bleiben fest: daran hackt man Holz wie in 2D
  const HB = { heu: 0.5, kiste: 0.45, cont: 1, holz: 0.55, zelt: 0.85, burg: 2.2, thron: 1.2 },
    STEH = { heu: 1, cont: 1, rock: 1, well: 1 };
  const HR = { tower: 4.5, pfeiler: 2.5, mill: 3.2, leucht: 6, mann: 1.1, well: 0.4, fire: 0.35, lava: 0.25 };
  /* Unterkante u, Oberkante o, Kugelkante k (Baumkrone und Dach lassen Kugeln durch), steh: man kann oben stehen */
  function mass(o) {
    if (o.m3) return o.m3;
    let u = X.H(o.x, o.y), h = 1.5, k = 0;
    if (o.t === 'wall') {
      const c = Math.cos(o.a),
        s = Math.sin(o.a),
        a = X.H(o.x - s * 40, o.y + c * 40),
        b = X.H(o.x + s * 40, o.y - c * 40),
        lo = Math.min(u, a, b);
      h = 1.9 + Math.max(u, a, b) - lo;
      u = lo;
    } else if (o.t === 'tree') {
      h = 4;
      k = 1.3;
    } else if (o.t === 'rock') h = clamp((o.r * 1.3) / STUFE, 0.35, 0.7);
    else if (o.t === 'house') {
      h = 2.6;
      k = 2.3;
    } else if (o.t === 'box') h = HB[o.s] || 1;
    else if (o.t === 'tower') h = o.r > 30 ? 4.5 : 3.2;
    else h = HR[o.t] || 1.5;
    return (o.m3 = { u, o: u + h, k: u + (k || h), steh: !!(STEH[o.t] || (o.t === 'box' && STEH[o.s])) });
  }
  /* Brücken und Stege liegen STEG über dem Wasser, man läuft einfach hinauf */
  const STEG = 0.3;
  function stege(I) {
    if (I.st3) return I.st3;
    I.st3 = [...I.bridges.map(b => b.pts), ...I.lakes.filter(q => q.dock).map(q => q.dock)].map(p => ({
      p,
      x0: Math.min(...p.map(q => q[0])),
      x1: Math.max(...p.map(q => q[0])),
      y0: Math.min(...p.map(q => q[1])),
      y1: Math.max(...p.map(q => q[1])),
    }));
    return I.st3;
  }
  const steg = (x, y) => {
    for (const s of stege(g.I)) if (x > s.x0 && x < s.x1 && y > s.y0 && y < s.y1 && X.inPoly(s.p, x, y)) return STEG;
    return -9;
  };
  // Gelände mit Brücken. Im Wasser steht man SEE tiefer, man watet.
  const SEE = 0.25,
    grund = (x, y) => {
      const h = X.H(x, y);
      return Math.max(X.wet(x, y) ? h - SEE : h, steg(x, y));
    };
  /* Oberfläche bei (x, y): Gelände oder die Oberseite von etwas, worauf man stehen kann */
  function oben(x, y, r = RS) {
    let b = grund(x, y);
    for (const o of X.at(x, y)) {
      const m = mass(o);
      if (m.steh && m.o > b && X.hitBox(o, x, y, r)) b = m.o;
    }
    return b;
  }
  /* Was die Füße in Höhe z trägt: wie oben, aber nur, was nicht mehr als eine kleine Stufe über den Füßen liegt */
  function boden(x, y, z) {
    let b = grund(x, y);
    for (const o of X.at(x, y)) {
      const m = mass(o);
      if (m.steh && m.o > b && m.o <= z + STEP + 0.01 && X.hitBox(o, x, y, RS)) b = m.o;
    }
    return b;
  }
  const fest = (e, m) => m.o > e.z + (m.steh ? STEP : 0.02); // versperrt den Weg, solange die Füße darunter sind

  /* ---------- Laufen, Springen, Fallen ---------- */
  function shove3(e) {
    const R = e.boss ? 26 : 15;
    let bump = null;
    for (const o of X.at(e.x, e.y)) {
      if (o.ab > e.jung || !fest(e, mass(o)) || !X.hitBox(o, e.x, e.y, R)) continue;
      bump = o; // jung: nur für die Prüfung auf dem Server, dort zählen eben erst gebaute Wände noch nicht
      const dx = e.x - o.x, dy = e.y - o.y;
      if (o.w) {
        const px = o.w / 2 + R - Math.abs(dx), py = o.h / 2 + R - Math.abs(dy);
        if (px < py) e.x += px * Math.sign(dx || 1);
        else e.y += py * Math.sign(dy || 1);
      } else if (o.t === 'wall') {
        const c = Math.cos(o.a),
          s = Math.sin(o.a),
          u = dx * c + dy * s,
          v = -dx * s + dy * c,
          pu = 8 + R - Math.abs(u),
          pv = 44 + R - Math.abs(v);
        if (pu < pv) {
          e.x += c * pu * Math.sign(u || 1);
          e.y += s * pu * Math.sign(u || 1);
        } else {
          e.x -= s * pv * Math.sign(v || 1);
          e.y += c * pv * Math.sign(v || 1);
        }
      } else {
        const d = Math.hypot(dx, dy) || 1, q = o.r + R - d;
        e.x += (dx / d) * q;
        e.y += (dy / d) * q;
      }
    }
    if (!X.inside(e.x, e.y)) {
      const a = Math.atan2(e.y, e.x);
      [e.x, e.y] = X.polar(a, g.I.cr(a) * 0.984);
    }
    return bump;
  }
  /* So tief steckt eine Figur mit Radius R an (x, y) in Hindernis o. Unter 0: daneben */
  function tiefe(o, x, y, R) {
    const dx = x - o.x, dy = y - o.y;
    if (o.w) return Math.min(o.w / 2 + R - Math.abs(dx), o.h / 2 + R - Math.abs(dy));
    if (o.t !== 'wall') return o.r + R - Math.hypot(dx, dy);
    const c = Math.cos(o.a), s = Math.sin(o.a);
    return Math.min(8 + R - Math.abs(dx * c + dy * s), 44 + R - Math.abs(dy * c - dx * s));
  }
  /* So tief steckte die Figur an (x, y) im schlimmsten Hindernis: 0 heißt, dort ist Platz. (Wie weit shove3 schiebt,
     sagt das nicht: zwei Wände können sich aufheben.) */
  function tief3(e, x, y) {
    if (!X.inside(x, y)) return 99;
    const R = e.boss ? 26 : 15;
    let t = 0;
    for (const o of X.at(x, y)) if (!(o.ab > e.jung) && fest(e, mass(o))) t = Math.max(t, tiefe(o, x, y, R));
    return t;
  }
  /* Alle Hindernisse, in denen sie dort tiefer als t steckt */
  const drin3 = (e, x, y, t) => X.at(x, y).filter(o => !(o.ab > e.jung) && fest(e, mass(o)) && tiefe(o, x, y, 15) > t);
  /* Führt der gerade Weg von (x, y) nach (u, v) durch etwas Festes? Nicht mitgezählt: was man erklettern kann und worin
     die Figur schon steckt. Steckt sie mitten in einem Haus oder Turm, ist jeder Weg hinaus recht.
     ohne: gebaute Wände zählen nicht */
  function quer3(e, x, y, u, v, ohne) {
    const s = drin3(e, x, y, 17), n = Math.ceil(Math.hypot(u - x, v - y) / 8);
    if (s.some(o => o.t !== 'wall' && !mass(o).steh)) return false;
    for (let i = 1; i <= n; i++)
      if (
        drin3(e, x + ((u - x) * i) / n, y + ((v - y) * i) / n, 17).some(
          o => !mass(o).steh && !s.includes(o) && !(ohne && o.t === 'wall')
        )
      )
        return true;
    return false;
  }
  /* Aus allen Hindernissen heraus. Steckt die Figur zwischen zweien, die sie hin und her schieben, dann auf den
     nächsten freien Platz rund um (x, y), der nicht höher liegt.
     Ein Platz hinter etwas Festem gilt nicht, sonst käme man mit ein paar gebauten Wänden durch Burgmauern und in
     Häuser. Gibt es keinen anderen, geht es durch gebaute Wände.
     Nur wer ganz ohne sie klemmt (Spalt zwischen Thron und Mauer), kommt zuletzt überall hin, sonst säße er für immer
     fest. Findet sich nichts, bleibt die Figur bei (x, y). Zurück kommt, ob sie frei steht */
  function platz3(e, x, y) {
    for (let k = 0; k < 4 && shove3(e); k++);
    if (tief3(e, e.x, e.y) <= 0.5 && !quer3(e, x, y, e.x, e.y)) return true;
    const mitten = drin3(e, x, y, 17).some(o => o.t !== 'wall'),
      gebaut = drin3(e, x, y, 0.5).some(o => o.t === 'wall');
    for (let w = 0; w < (gebaut ? 2 : 3); w++)
      for (let r = 4; r <= (gebaut && !mitten ? 48 : 120); r += 4)
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * TAU, u = x + Math.cos(a) * r, v = y + Math.sin(a) * r;
          if (tief3(e, u, v) <= 0.5 && oben(u, v) <= e.z + STEP && (w > 1 || !quer3(e, x, y, u, v, w))) {
            e.x = u;
            e.y = v;
            return true;
          }
        }
    if (!mitten) {
      e.x = x;
      e.y = y;
    }
    return false;
  }
  /* Nach einem Schritt von (px, py) der Länge s aus allen Hindernissen heraus. Im spitzen Winkel zwischen zweien ist
     kein Platz:
     dann bleibt die Figur stehen, wo sie war, statt durch eine der Wände hindurchzurutschen. Bis ENG tief zählt noch als
     Platz (Orte kommen gerundet vom Server).
     Ist auch dort keiner mehr, weil jemand gebaut hat, sucht platz3 den nächsten */
  const ENG = 2;
  function raus3(e, px, py, s) {
    const b = shove3(e);
    if (!b) return null;
    for (let k = 0; k < 3 && tief3(e, e.x, e.y) > 0.5; k++) shove3(e);
    if (tief3(e, e.x, e.y) > ENG || Math.hypot(e.x - px, e.y - py) > s * 2.5 + 2) {
      if (tief3(e, px, py) <= ENG) {
        e.x = px;
        e.y = py;
      } else platz3(e, px, py);
    }
    return b;
  }
  /* Ist oben, in Höhe h, Platz zum Stehen? Steht dort eine Wand an der Kante, schöbe sie die Figur gleich wieder
     hinunter */
  const obenfrei = (e, x, y, h) => {
    const q = { x, y, z: h, boss: e.boss };
    for (let k = 0; k < 4 && shove3(q); k++);
    return tief3(q, q.x, q.y) <= ENG && boden(q.x, q.y, h) > h - 0.01;
  };
  const neu3 = e => {
    if (e.vz == null) {
      e.vz = 0;
      e.gr = true;
      e.pt = e.pt || 0;
    }
  };
  /* Senkrecht: am Boden bleiben (auch Rampen hinab), sonst Schwerkraft bis zur Landung */
  function fall3(e, dt) {
    neu3(e);
    const b = boden(e.x, e.y, e.z);
    if (e.gr && e.vz <= 0 && b >= e.z - STEP) {
      e.z = e.zh = b;
      e.vz = e.lz = 0;
    } else {
      const v0 = e.vz;
      e.vz = Math.max(-FALL, v0 - GRAV * dt);
      e.z += ((v0 + e.vz) / 2) * dt;
      e.zh = Math.max(e.zh ?? e.z, e.z); // zh: der höchste Punkt seit dem letzten Halt, lz: Zeit seitdem
      if (e.z <= b) {
        const s = g.on ? 0 : X.fallSchaden(e.zh - b);
        e.z = e.zh = b;
        e.gr = true;
        e.vz = e.lz = 0;
        if (v0 < -3) {
          e.hop = 0.3;
          X.sfx.land(e);
        }
        if (s) X.hurt(e, s, null);
      } else {
        e.gr = false;
        e.lz = (e.lz || 0) + dt;
      }
    }
    const n = e.gr && X.wet(e.x, e.y) && e.z < X.H(e.x, e.y) - 0.1;
    if (n && !e.wet) X.sfx.splash(e);
    e.wet = n;
  }
  /* Laufen in Richtung (mx, my) mit Tempo v. Höher als eine kleine Stufe: klettern, wenn es nicht zu hoch und oben
     Platz ist, sonst an der Kante entlang.
     spring: Sprungtaste eben gedrückt. Sie gilt noch kurz weiter, und kurz nach einer Kante darf man auch noch springen.
     Zurück kommt, wogegen man gelaufen ist. */
  function walk3(e, mx, my, v, dt, spring) {
    neu3(e);
    e.mv = Math.hypot(mx, my) > 0.1;
    e.slow = false;
    let bump = null;
    if (spring) e.pf = GANG.puffer;
    else if (e.pf > 0) e.pf -= dt;
    if (e.kl) {
      if (X.kehrt(e, mx, my)) {
        e.kl = null;
        e.lx = e.ly = 0;
      } else if (!(dt = X.zieh(e, dt))) return null;
      else {
        e.gr = true;
        e.vz = e.lz = 0;
        e.zh = e.z;
      }
    }
    if (e.pf > 0 && !e.down && (e.gr || e.lz < GANG.nachsicht)) {
      e.vz = JV;
      e.gr = false;
      e.hop = e.pf = 0;
      e.lz = 9;
      e.zh = e.z;
      if (X.haltung(e) > 1) {
        e.hal = 0;
        e.duck = false;
      }
      X.sfx.step(e);
    }
    const [dx, dy] = X.schwung(e, mx, my, v, dt), s = Math.hypot(dx, dy);
    if (s) {
      const px = e.x, py = e.y, R = e.boss ? 26 : 15, h = oben(px + dx, py + dy, R - 1);
      if (h > e.z + STEP) {
        // ganz hinauf, nicht an der Kante hängen
        const ux = dx / s,
          uy = dy / s;
        let x = px + dx, y = py + dy;
        for (let k = 0; k < 5 && boden(x, y, h) < h - 0.01; k++) {
          x += (ux * R) / 4;
          y += (uy * R) / 4;
        }
        if (e.vz > 0 && e.z + e.vz ** 2 / 2 / GRAV + STEP > h) {
          // der Sprung reicht von allein hinüber: kurz steigen, das Tempo bleibt
        } else if (e.mv && mx * dx + my * dy > 0 && h - e.z <= KLETTER && obenfrei(e, x, y, h)) {
          // je höher, desto länger
          X.hinauf(e, x, y, h, e.gr ? GANG.klettern : GANG.greifen, dt);
          e.gr = false;
          e.vz = 0;
          return null;
        }
        else if (oben(px + dx, py, R - 1) <= e.z + STEP) e.x = px + dx;
        else if (oben(px, py + dy, R - 1) <= e.z + STEP) e.y = py + dy;
      } else {
        e.x = px + dx;
        e.y = py + dy;
      }
      bump = raus3(e, px, py, s);
      const q = Math.hypot(e.x - px, e.y - py);
      e.slow = q < s * 0.35;
      if (e.gr) X.tritt(e, q);
    }
    const z0 = e.z;
    fall3(e, dt);
    return schub3(e, z0, dt) || bump;
  }
  /* Nach dem Fallen noch einmal heraus aus den Hindernissen. z0 ist die Höhe davor: wer von oben auf etwas fällt,
     worauf man nicht stehen kann (Dach, Zelt, Lava),
     rutscht darauf zur nächsten Kante, und zurück kommt dieses Hindernis. Schiebt ein Hindernis die Figur an einen Hang,
     steht sie gleich oben und nicht für einen Augenblick im Boden */
  const RUTSCH = 600;
  /* Das höchste Hindernis unter den Füßen (Höhe z), auf dem man nicht stehen kann */
  function dach3(x, y, z, R = 15) {
    let d = null;
    for (const o of X.at(x, y)) {
      const m = mass(o);
      if (!m.steh && m.o <= z && (!d || m.o > mass(d).o) && X.hitBox(o, x, y, R)) d = o;
    }
    return d;
  }
  function schub3(e, z0, dt) {
    const x = e.x, y = e.y, dach = dach3(x, y, z0 + 0.02, e.boss ? 26 : 15), h = dach ? mass(dach).o : -9;
    if (e.z < h) {
      const u = { x, y, z: h - 0.05, boss: e.boss };
      let q = e.rz;
      // rz: das Ziel bleibt, bis die Figur unten ist
      if (!q || tief3(u, q.x, q.y) > 0.5) {
        platz3(u, x, y);
        q = u;
      }
      const d = Math.hypot(q.x - x, q.y - y), s = Math.min(1, (RUTSCH * dt) / (d || 1));
      e.x = x + (q.x - x) * s;
      e.y = y + (q.y - y) * s;
      if (s < 1) {
        e.rz = q;
        e.z = h;
        e.vz = 0;
        e.gr = false;
        return dach;
      }
      e.rz = null;
    } else {
      e.rz = null;
      if (!shove3(e)) return null;
      const t = tief3(e, x, y);
      // geschoben, aber nur tiefer hinein oder hindurch: lieber stehen bleiben
      if (tief3(e, e.x, e.y) > Math.max(ENG, t) || quer3(e, x, y, e.x, e.y)) {
        e.x = x;
        e.y = y;
        if (t > ENG) platz3(e, x, y);
      }
    }
    const b = boden(e.x, e.y, e.z);
    if (b > e.z) {
      e.z = b;
      e.vz = Math.max(0, e.vz || 0);
      e.gr = true;
    }
    return null;
  }
  /* Rückstoß: nur so weit, wie der Boden es zulässt, und in kleinen Schritten, damit er auch bei wenig Bildern je
     Sekunde nicht durch Wände schiebt */
  const stoss3 = (e, dt) => {
    if (!e.kx && !e.ky) return;
    const f = X.nach(7, dt), n = Math.ceil((Math.hypot(e.kx, e.ky) * f) / 70);
    e.kl = null;
    for (let i = 0; i < n; i++) {
      const px = e.x, py = e.y;
      e.x += (e.kx * f) / 7 / n;
      e.y += (e.ky * f) / 7 / n;
      if (oben(e.x, e.y) > e.z + STEP) {
        e.x = px;
        e.y = py;
        e.kx = e.ky = 0;
        return;
      }
      raus3(e, px, py, 10);
    }
    e.kx *= 1 - f;
    e.ky *= 1 - f;
    if (Math.hypot(e.kx, e.ky) < 25) e.kx = e.ky = 0;
  };
  const takt3 = (e, dt) => {
    e.cd -= dt;
    e.bcd -= dt;
    e.hit -= dt;
    e.hop -= dt;
    if (e.rel > 0 && (e.rel -= dt) <= 0 && e.w[e.i]) e.w[e.i].m = WP[e.w[e.i].k].mag;
    stoss3(e, dt);
  };

  /* ---------- Sicht und Schüsse ---------- */
  /* Freie Linie von den Augen von a zur Brust von b: Gelände, Wände, Häuser und Baumstämme versperren sie */
  function clear3(a, b) {
    const d = dist(a, b), n = Math.max(1, Math.ceil(d / 22)), z0 = a.z + auge(a), z1 = b.z + hoehe(b) * 0.6;
    for (let i = 1; i < n; i++) {
      const u = i / n, x = lerp(a.x, b.x, u), y = lerp(a.y, b.y, u), z = lerp(z0, z1, u);
      if (X.H(x, y) > z) return false;
      for (const o of X.at(x, y)) {
        if (o.t === 'tree') continue;
        const m = mass(o);
        // 5: Wände sind dünner als ein Prüfschritt
        if (z < m.k && z >= m.u - 0.05 && X.hitBox(o, x, y, 5)) return false;
      }
    }
    return true;
  }
  /* Wo war e zur Zeit T? Mit Höhe, für den Ausgleich der Verzögerung auf dem Server */
  const damals3 = (e, T) => {
    const l = e.sp;
    if (!l || !l.length) return [e.x, e.y, e.z];
    let i = l.length - 1;
    while (i > 0 && l[i][0] > T) i--;
    return [l[i][1], l[i][2], l[i][3]];
  };
  /* Zielen mit Vorhalt, waagerecht wie 2D, dazu die Neigung zur Brust des Ziels */
  function zielen3(e, tg, v, err, k, dt) {
    const d = dist(e, tg), l = (d / v) * 0.6;
    e.a = X.turn(e.a, Math.atan2(tg.y - e.y + (tg.vy || 0) * l, tg.x - e.x + (tg.vx || 0) * l) + err, dt * k);
    const p =
      Math.atan2((tg.z + hoehe(tg) * 0.62 + (tg.vz || 0) * l * 0.4 - e.z - mund(e)) * STUFE, Math.max(1, d)) +
      err * 0.5;
    e.pt = (e.pt || 0) + clamp(p - (e.pt || 0), -dt * k, dt * k);
  }
  /* Abdrücken: s sind die Abweichungen nach links und rechts, sv nach oben und unten */
  function shoot3(e) {
    const W = e.w[e.i];
    if (!W || e.down || e.dead || X.voll(e) || e.cd > 0 || e.rel > 0) return;
    const K = WP[W.k];
    if (W.m <= 0) {
      X.lade(e);
      return;
    }
    const s = [], sv = [], q = e.mensch && !e.mv ? 0.6 : 1;
    for (let i = 0; i < (K.p || 1); i++) {
      s.push(rnd(-1, 1) * K.spr * q);
      sv.push(rnd(-1, 1) * K.spr * q * 0.6);
    }
    if (g.on && sende) sende(e, s, sv);
    feuer3(e, s, sv);
  }
  /* Steht man direkt an einem Hindernis, läge die Mündung schon dahinter. Dann beginnt die Kugel kurz davor und trifft
     es */
  function vorne3(e, x, y, z) {
    const n = Math.ceil(Math.hypot(x - e.x, y - e.y) / 6);
    let u = e.x, v = e.y;
    for (let i = 1; i <= n; i++) {
      const a = e.x + ((x - e.x) * i) / n, b = e.y + ((y - e.y) * i) / n;
      if (
        X.H(a, b) > z ||
        X.at(a, b).some(o => {
          const m = mass(o);
          return z < m.k && z >= m.u - 0.05 && X.hitBox(o, a, b, 1);
        })
      )
        return [u, v];
      u = a;
      v = b;
    }
    return [x, y];
  }
  function feuer3(e, s, sv, lag) {
    const W = e.w[e.i],
      K = WP[W.k],
      z = e.z + mund(e),
      [x, y] = vorne3(e, ...X.off(e.x, e.y, e.a, e.boss ? 48 : 30), z);
    W.m--;
    e.cd = 1 / K.rate;
    e.grace = 0;
    salve3(
      e,
      x,
      y,
      z,
      W.k,
      W.r,
      s,
      sv,
      e.mensch ? X.RM[W.r] : g.lv.dmg * (e.boss ? 0.48 : e.wache ? 0.42 : X.RM[W.r]),
      lag
    );
    if (W.m <= 0) X.lade(e);
  }
  function salve3(e, x, y, z, k, r, s, sv, f, lag = 0) {
    const K = WP[k], pt = e.pt || 0;
    s.forEach((d, i) => {
      const a = e.a + d, p = pt + (sv[i] || 0), c = Math.cos(p) * K.v;
      g.bul.push({
        x, y, z, up: 0, vx: Math.cos(a) * c, vy: Math.sin(a) * c, vz: (Math.sin(p) * K.v) / STUFE, l: K.rng, d: K.d * f,
        o: e, c: X.RAR[r], f: K.p ? 1 : 0, k: k === 'koenig', lag,
      });
    });
    const funk = X.funk;
    if (funk) {
      funk('f3', e, x, y, z, k, r, s, sv);
      return;
    }
    g.fx.push({ k: 'muz', x, y, z, a: e.a, pt, l: 0.06, m: 0.06 });
    X.sfx.shot(e, k);
  }
  /* Kugelring des Königs, waagerecht auf Brusthöhe: wer im richtigen Moment springt, fliegt darüber */
  function kranz3(e, a0) {
    for (let i = 0; i < 16; i++) {
      const a = a0 + (i / 16) * TAU, [x, y] = X.off(e.x, e.y, a, 44);
      g.bul.push({
        x, y, z: e.z + 0.55, up: 0, vx: Math.cos(a) * 400, vy: Math.sin(a) * 400, vz: 0, l: 620, d: 26 * g.lv.dmg, o: e,
        c: '#ffd21f', f: 0, k: 1, gross: 1,
      });
    }
    const funk = X.funk;
    if (funk) {
      funk('kranz', e, a0);
      return;
    }
    X.sfx.boom(e, 0.5);
    X.beben(e, 0.25);
  }
  /* Kugeln fliegen in kleinen Schritten: Figuren (Körper und Kopf), dann Hindernisse nach Höhe, dann Gelände */
  function kugeln3(dt) {
    for (const b of g.bul) {
      const vz = b.vz || 0,
        v = Math.hypot(b.vx, b.vy, vz * STUFE) * dt,
        n = Math.max(2, Math.ceil(v / 12)),
        x = (b.vx * dt) / n,
        y = (b.vy * dt) / n,
        z = (vz * dt) / n;
      for (let i = 0; i < n && !b.dead; i++) {
        b.x += x;
        b.y += y;
        b.z += z;
        if ((b.l -= v / n) <= 0) {
          b.dead = 1;
          break;
        }
        for (const e of g.men) {
          if (e === b.o || !X.lebt(e) || (b.o.npc && e.npc) || X.freund(e, b.o)) continue;
          let P = e.x - b.x, Q = e.y - b.y, ez = e.z;
          if (b.lag && Math.abs(P) < 140 && Math.abs(Q) < 140) {
            const [u, w, h] = damals3(e, g.T - b.lag);
            P = u - b.x;
            Q = w - b.y;
            ez = h;
          }
          const R = (e.boss ? 33 : e.down ? 15 : 19) + (b.gross ? 6 : 0), H = hoehe(e);
          if (P * P + Q * Q < R * R && b.z >= ez - 0.08 && b.z <= ez + H + 0.05) {
            b.dead = 1;
            if (!g.on) {
              const kopf = !e.down && b.z > ez + H * KOPF, n0 = g.txt.length;
              X.hurt(e, b.d * (kopf ? KOPFX / 1.2 : 1), b.o, b.x, b.y, kopf);
              for (let j = n0; j < g.txt.length; j++) g.txt[j].z = b.z;
            }
            break;
          }
        }
        if (b.dead) break;
        for (const o of X.at(b.x, b.y)) {
          const m = mass(o);
          if (b.z >= m.k || b.z < m.u - 0.05 || !X.hitBox(o, b.x, b.y, 1)) continue;
          b.dead = 1;
          o.z = 0.1;
          g.fx.push({ k: 'muz', x: b.x, y: b.y, z: b.z, a: 0, pt: 0, l: 0.08, m: 0.08 });
          if (o.t === 'wall' && (o.hp -= b.d) <= 0 && !g.on) X.bruch(o);
          else if (Math.random() < 0.5) X.sfx.chip(o);
          break;
        }
        if (b.dead) break;
        if (X.H(b.x, b.y) > b.z) {
          b.dead = 1;
          X.konf(b.x, b.y, 2, 70, 0.3, X.BI[g.I.bio(b.x, b.y)].cl);
        }
      }
    }
    g.bul = g.bul.filter(b => !b.dead);
  }

  /* ---------- Gegner ---------- */
  function kriechen3(e, dt) {
    let z = null, zd = 1e9;
    for (const m of g.teams[e.tm].ms)
      if (m !== e && X.steht(m) && !m.wait && !(m.air > 0)) {
        const d = dist(e, m);
        if (d < zd) {
          zd = d;
          z = m;
        }
      }
    if (z && zd > 46) {
      walk3(e, z.x - e.x, z.y - e.y, KRIECH, dt);
      e.a = X.turn(e.a, Math.atan2(z.y - e.y, z.x - e.x), dt * 4);
    } else {
      e.mv = false;
      walk3(e, 0, 0, 0, dt);
    }
  }
  /* Wie in 2D: looten, herumziehen, kämpfen, vor dem Sturm weglaufen. Dazu: über Niedriges springen, das im Weg ist,
     und im Kampf ab und zu */
  function bot3(e, dt) {
    const b = e.b, s = g.st, W = e.w[e.i], K = W && WP[W.k], P = e.post, B = g.I.burg;
    b.tk -= dt;
    b.wc -= dt;
    b.st -= dt;
    b.auf -= dt;
    e.hilft = null;
    if (e.down) {
      kriechen3(e, dt);
      return;
    }
    if (!P) {
      if ((e.rdy -= dt) <= 0 && !W) e.w[0] = X.loot(0, 3);
      if (W && (e.up -= dt) <= 0) {
        e.up = rnd(34, 55);
        W.r = Math.min(4, W.r + 1);
        e.sh = Math.min(100, e.sh + 35);
      }
    }
    const T = !P && g.tg > 1 && e.tm >= 0 ? g.teams[e.tm] : null, L = T && X.fuehrer(T);
    if (b.tk <= 0) {
      b.tk = rnd(0.16, 0.3);
      // nie alle auf einen Menschen
      let best = null,
        bd = P ? 390 : g.lv.see;
      const voll = p => g.all.filter(o => o.b && !o.dead && o !== e && o.b.tg === p).length >= (g.lv === LV[2] ? 3 : 2);
      // im Team eines Menschen hilft man auch gegen den König
      const ziele = T && T.mensch && g.boss.q.on ? [...g.all, ...g.npc] : g.all;
      for (const o of ziele) {
        if (
          o === e ||
          o.dead ||
          o.wait ||
          o.air > 0 ||
          X.freund(e, o) ||
          (o.mensch && (P ? o.grace > 8 : o.grace > 0 || voll(o)))
        )
          continue;
        const d = dist(e, o) * (o.down ? 1.6 : 1);
        if (d < bd && clear3(e, o)) {
          best = o;
          bd = d;
        }
      }
      if (!best && b.auf > 0 && b.tg && !b.tg.dead && !X.freund(e, b.tg) && dist(e, b.tg) < 700 && clear3(e, b.tg))
        best = b.tg;
      if (best && best !== b.tg) b.re = g.lv.re * rnd(0.7, 1.4) + (P ? 0.35 : 0);
      b.tg = best;
      // Menschen holt man auch von weiter her
      let hilf = null,
        hd = 900;
      if (T)
        for (const m of T.ms)
          if (m !== e && m.down && !m.dead && (!best || bd > (m.mensch ? 240 : 380))) {
            const d = dist(e, m) * (m.mensch ? 0.6 : 1);
            if (d < hd) {
              hd = d;
              hilf = m;
            }
          }
      const raus = Math.hypot(e.x - s.nx, e.y - s.ny) > Math.max(20, s.nr * 0.82) && (s.wait < 9 || !(s.wait > 0)),
        nass = Math.hypot(e.x - s.x, e.y - s.y) > s.r - 30;
      const rund = () => {
        const want = K.p ? 110 : W.k === 'fern' ? 360 : 210, a = Math.atan2(e.y - best.y, e.x - best.x) + b.side * 0.7;
        if (Math.random() < 0.08) b.side *= -1;
        const [x, y] = X.off(best.x, best.y, a, want);
        return { x, y };
      };
      if (P) {
        b.go = P;
        if (best) {
          b.go = rund();
          const d = dist(b.go, P);
          if (d > 190) b.go = { x: P.x + ((b.go.x - P.x) / d) * 190, y: P.y + ((b.go.y - P.y) / d) * 190 };
        }
        b.goT = 'post';
      } else if (hilf) {
        b.go = hilf;
        b.goT = 'hilfe';
      } else if (b.goT === 'umweg' && b.st > -1.6) {
      } else if (b.n > 4) {
        b.n = 0;
        const [x, y] = X.off(e.x, e.y, rnd(0, TAU), 340);
        b.go = { x, y };
        b.goT = 'umweg';
        b.st = 0;
      } else if (nass || (raus && (!best || Math.random() < 0.5))) {
        if (!b.go || b.goT !== 'zone') {
          const [x, y] = X.off(s.nx, s.ny, rnd(0, TAU), s.nr * 0.55);
          b.go = { x, y };
          b.goT = 'zone';
        }
      } else if (best && K) {
        b.go = rund();
        b.goT = 'fight';
      } else if (L && L !== e) {
        // beim Anführer bleiben
        if (b.goT !== 'team' || dist(b.go, L) > 240 || Math.random() < 0.02) {
          const [x, y] = X.off(L.x, L.y, rnd(0, TAU), rnd(60, 160));
          b.go = { x, y };
          b.goT = 'team';
        }
      }
      else if (
        !b.go ||
        b.goT === 'fight' ||
        b.goT === 'umweg' ||
        b.goT === 'hilfe' ||
        b.goT === 'team' ||
        Math.hypot(b.go.x - e.x, b.go.y - e.y) < 46
      ) {
        let bd = 1e9;
        for (let i = 0; i < 5; i++) {
          const o = i < 3 ? pick(g.I.poi) : null,
            [x, y] = o
              ? X.off(o.x, o.y, rnd(0, TAU), o.R * 0.6)
              : X.off(s.nx, s.ny, rnd(0, TAU), Math.sqrt(Math.random()) * Math.min(s.nr || 60, 2200) * 0.85),
            d = Math.hypot(x - e.x, y - e.y);
          if (
            d > 90 &&
            d < bd &&
            Math.hypot(x - s.nx, y - s.ny) < Math.max(60, s.nr * 0.9) &&
            X.inside(x, y, 0.9) &&
            Math.hypot(x - B.x, y - B.y) > B.R + 40
          ) {
            bd = d;
            b.go = { x, y };
          }
        }
        if (bd > 1e8) {
          const [x, y] = X.off(s.nx, s.ny, rnd(0, TAU), (s.nr || 60) * 0.5);
          b.go = { x, y };
        }
        b.goT = 'roam';
      }
    }
    let dx = b.go ? b.go.x - e.x : 0, dy = b.go ? b.go.y - e.y : 0;
    const m = Math.hypot(dx, dy), tg = b.tg;
    // aufhelfen: stehen bleiben, nicht schießen
    if (b.goT === 'hilfe' && b.go.down && !b.go.dead && m < 52 && Math.abs(b.go.z - e.z) < NAH3) {
      e.mv = false;
      e.hilft = b.go;
      e.a = X.turn(e.a, Math.atan2(dy, dx), dt * 5);
      walk3(e, 0, 0, 0, dt);
      return;
    }
    const k = e.klemm,
      hopp =
        e.gr &&
        ((k && !mass(k).steh && mass(k).o - e.z <= 0.7) ||
          (b.goT === 'fight' && tg && Math.random() < dt * (g.lv === LV[2] ? 0.7 : g.lv === LV[1] ? 0.4 : 0.18)));
    e.klemm = null;
    if (m > 14) {
      dx /= m;
      dy /= m;
      if (b.st > 0) {
        const c = Math.cos(b.sa), q = Math.sin(b.sa);
        [dx, dy] = [dx * c - dy * q, dx * q + dy * c];
      }
      const o = walk3(
        e,
        dx,
        dy,
        b.goT === 'roam' ? 128 : (b.goT === 'team' && m > 420) || b.goT === 'hilfe' ? 196 : 162,
        dt,
        hopp
      );
      if (!e.slow) b.n = Math.max(0, b.n - dt * 0.8);
      else {
        e.klemm = o;
        if (o && o.t === 'wall' && ((o.z = 0.1), (o.hp -= 150 * dt)) <= 0) X.bruch(o);
        if (b.st <= 0) {
          const s = o ? Math.sign(dx * (e.y - o.y) - dy * (e.x - o.x)) || 1 : b.side;
          b.st = 0.5;
          b.n++;
          b.sa = (b.n > 3 ? -s : s) * 1.35;
        }
      }
    } else {
      e.mv = false;
      walk3(e, 0, 0, 0, dt, hopp);
    }
    if (tg && !tg.dead) {
      b.err = b.err * 0.96 + rnd(-1, 1) * g.lv.err * 0.26;
      zielen3(e, tg, K ? K.v : 900, b.err, 6, dt);
      if ((b.re -= dt) <= 0 && K && dist(e, tg) < K.rng * 0.95) {
        shoot3(e);
        if (Math.random() < dt * (P ? 2.4 : 1.1)) b.re = P ? rnd(0.5, 1.2) : rnd(0.25, 0.7);
      }
    } else {
      if (e.mv) e.a = X.turn(e.a, Math.atan2(dy, dx), dt * 5);
      e.pt = (e.pt || 0) * (1 - Math.min(1, dt * 3));
    }
  }
  /* RxttenKoenig wie in 2D, aber er zielt in der Höhe, und wer im richtigen Moment springt, entgeht dem Stampfer */
  function king3(e, dt) {
    const q = e.q, B = g.I.burg, wild = q.ph === 2;
    for (const k of ['wut', 'cd', 'sc', 'bc', 'rc']) q[k] -= dt;
    e.ruhe += dt;
    if ((q.tk -= dt) <= 0) {
      q.tk = 0.18;
      let tg = null, bd = 1e9;
      for (const o of g.all) {
        const p = o.mensch;
        if (o.dead || o.wait || o.air > 0 || (p && o.grace > 8)) continue;
        const r = Math.hypot(o.x - B.x, o.y - B.y), d = dist(o, e) * (p ? 0.5 : 1);
        if ((r < (p ? (q.tg === o ? 560 : 400) : 230) || (o === e.last && q.wut > 0 && r < 1000)) && d < bd) {
          tg = o;
          bd = d;
        }
      }
      q.tg = tg;
      if (tg && tg.mensch) {
        q.weg = 0;
        if (!q.on) {
          q.on = true;
          q.cd = Math.max(q.cd, 1.1);
          X.wach(e);
        }
      }
    }
    if (q.on && !(q.tg && q.tg.mensch) && (q.weg += dt) > 3.5) {
      q.on = false;
      q.act = null;
    }
    const tg = q.tg;
    if (!tg) {
      if (e.ruhe > 4) {
        e.sh = Math.min(e.shM, e.sh + 25 * dt);
        e.hp = Math.min(wild ? e.hpM / 2 : e.hpM, e.hp + 9 * dt);
      }
      const dx = B.home.x - e.x, dy = B.home.y - e.y;
      if (Math.hypot(dx, dy) > 16) walk3(e, dx, dy, 110, dt);
      else {
        e.mv = false;
        e.a = X.turn(e.a, B.home.a, dt * 3);
        walk3(e, 0, 0, 0, dt);
      }
      e.pt = 0;
      return;
    }
    const d = dist(e, tg), see = clear3(e, tg);
    let ging = false;
    if (q.act !== 'stampf' && q.act !== 'ring') {
      // im Hof umkreisen
      if (Math.random() < dt * 0.5) q.side *= -1;
      let [x, y] = X.off(tg.x, tg.y, Math.atan2(e.y - tg.y, e.x - tg.x) + q.side * 0.5, wild ? 150 : 200);
      const r = Math.hypot(x - B.x, y - B.y);
      if (r > 165) {
        x = B.x + ((x - B.x) / r) * 165;
        y = B.y + ((y - B.y) / r) * 165;
      }
      const dx = x - e.x, dy = y - e.y;
      if (Math.hypot(dx, dy) > 18) {
        ging = true;
        const b = walk3(e, dx, dy, wild ? 172 : 128, dt);
        if (b && b.t === 'wall') X.bruch(b);
        else if (e.slow) q.side *= -1;
      } else e.mv = false;
    } else e.mv = false;
    if (!ging) walk3(e, 0, 0, 0, dt);
    zielen3(e, tg, WP.koenig.v, Math.sin(X.t * 2.3) * (0.055 + g.lv.err * 0.5), wild ? 6 : 4.5, dt);
    if (q.act === 'salve') {
      q.at -= dt;
      if (see) shoot3(e);
      if (q.at <= 0) {
        q.act = null;
        q.cd = rnd(0.6, 1) * (wild ? 0.7 : 1);
      }
    } else if (q.act === 'stampf') {
      if ((q.at -= dt) <= 0) {
        q.act = null;
        q.cd = 0.7;
      }
    } else if (q.act === 'ring') {
      if ((q.at -= dt) <= 0) {
        q.act = null;
        q.cd = 0.8;
        kranz3(e, rnd(0, TAU));
      }
    } else if (q.cd <= 0) {
      if (d < 165 && q.sc <= 0) {
        q.act = 'stampf';
        q.at = 0.8;
        q.sc = wild ? 4 : 5.5;
        X.drohe(e, 0.8, [{ k: 'stampf', x: e.x, y: e.y, r: 172, l: 0.8, m: 0.8, d: 52 * g.lv.dmg, by: e }]);
      } else if (wild && q.rc <= 0 && d < 520) {
        q.act = 'ring';
        q.at = 0.65;
        q.rc = 5.5;
        X.drohe(e, 0.65, []);
      } else if (q.bc <= 0 && (!see || d > 430 || Math.random() < 0.5)) {
        q.bc = wild ? 3 : 4.4;
        q.cd = 0.7;
        X.drohe(
          e,
          0.9,
          [...Array(wild ? 5 : 3)].map((_, i) => {
            const l = 0.95 + i * 0.22,
              [x, y] = i
                ? X.off(tg.x + (tg.vx || 0) * l * 0.7, tg.y + (tg.vy || 0) * l * 0.7, rnd(0, TAU), rnd(0, 95))
                : [tg.x, tg.y];
            return { k: 'blitz', x, y, r: 64, l, m: l, d: 45 * g.lv.dmg, by: e };
          })
        );
      } else if (see && d < WP.koenig.rng) {
        q.act = 'salve';
        q.at = rnd(0.45, 0.7) * (wild ? 1.25 : 1);
      } else q.cd = 0.2;
    }
  }
  /* Angekündigter Einschlag: der Stampfer trifft nur, wer am Boden steht. Blitze kommen von oben und treffen jeden im
     Kreis. */
  function knall3(z) {
    const st = z.k === 'stampf', funk = X.funk;
    if (!g.on) {
      for (const e of g.all) {
        if (e.dead || e.wait || e.air > 0) continue;
        const d = Math.hypot(e.x - z.x, e.y - z.y);
        if (d < z.r + 10) {
          if (st && e.z - boden(e.x, e.y, e.z) > 0.2) continue;
          if (st) {
            const a = Math.atan2(e.y - z.y, e.x - z.x), x = Math.cos(a) * 560, y = Math.sin(a) * 560;
            if (funk && e.mensch) funk('stoss', e, x, y);
            else {
              e.kx = x;
              e.ky = y;
            }
          }
          X.hurt(e, z.d * (1 - (d / (z.r + 10)) * 0.4), z.by);
        }
      }
      for (const o of g.I.ob.filter(o => o.t === 'wall' && Math.hypot(o.x - z.x, o.y - z.y) < z.r + 20)) X.bruch(o);
    }
    if (funk) return;
    if (st) {
      X.sfx.boom(z);
      X.beben(z, 0.7);
      X.ring(z.x, z.y, z.r + 40, 0.45);
      X.konf(z.x, z.y, 24, 320, 0.7, ['#8f88ab', '#5f5879', '#cbc5e2']);
    } else {
      X.sfx.blitz(z);
      X.sfx.boom(z, 0.35);
      X.beben(z, 0.25);
      g.fx.push({ k: 'blitz', x: z.x, y: z.y, l: 0.22, m: 0.22, s: rnd(0, 9) });
      X.ring(z.x, z.y, z.r + 14, 0.35, '#d9b3ff');
    }
  }
  /* Aufhelfen wie in 2D, aber nur auf etwa gleicher Höhe: nicht vom Boden aus jemandem auf dem Dach */
  const NAH3 = 1.3,
    retten3 = p => {
      const o = X.retten(p);
      return o && Math.abs(o.z - p.z) < NAH3 ? o : null;
    };
  function feinde3(dt) {
    for (const e of g.men) {
      if (e.mensch || !X.lebt(e)) continue;
      takt3(e, dt);
      e.boss ? king3(e, dt) : bot3(e, dt);
    }
    X.storm(dt);
    if (g.tg > 1) {
      for (const e of g.men) if (e.mensch && e.hilft && Math.abs(e.hilft.z - e.z) >= NAH3) e.hilft = null;
      X.bluten(dt);
    }
  }
  function umwelt3(dt) {
    if (g.zone.length) {
      for (const z of g.zone) if ((z.l -= dt) <= 0 && g.mode !== 'end') knall3(z);
      g.zone = g.zone.filter(z => z.l > 0);
    }
    for (const o of g.I.items) o.z -= dt;
    for (const o of g.I.ob) if (o.z > 0) o.z -= dt;
    kugeln3(dt);
  }

  /* ---------- Absprung und Gleiter ---------- */
  /* Aus dem Flugzeug: erst freier Fall, dann geht der Schirm auf (von selbst oder mit Leertaste) */
  function ab3(e, x, y) {
    e.x = x;
    e.y = y;
    e.z = FLUGZ;
    e.vz = -FREI;
    e.gr = false;
    e.fs = 0;
    e.air = LUFTMAX;
    e.ab = g.on && typeof Netz !== 'undefined' ? Netz.zeit() : g.time;
  }
  function gleiten3(p, m, dt) {
    const v = p.fs ? SCHIRMV : FREIV;
    p.x += m.x * v * dt;
    p.y += m.y * v * dt;
    if (!X.inside(p.x, p.y)) {
      const a = Math.atan2(p.y, p.x), [x, y] = X.polar(a, g.I.cr(a) * 0.975);
      p.x = lerp(p.x, x, dt * 4);
      p.y = lerp(p.y, y, dt * 4);
    }
    // auch am Schirm geht es nicht durch Dächer und Mauern
    p.vz = lerp(p.vz || -FREI, p.fs ? -SCHIRM : -FREI, Math.min(1, dt * 4));
    const z0 = p.z, vz = p.vz;
    p.z += vz * dt;
    schub3(p, z0, dt);
    p.vz = vz;
    const b = boden(p.x, p.y, p.z);
    if (!p.fs && p.z - b < OFFEN) {
      p.fs = 1;
      X.sfx.jump();
    }
    return p.z <= b;
  }
  function landen3(e) {
    e.air = 0;
    e.fs = 0;
    platz3(e, e.x, e.y);
    e.z = boden(e.x, e.y, Math.max(e.z, X.H(e.x, e.y)));
    e.vz = 0;
    e.gr = true;
    e.wet = X.wet(e.x, e.y) && e.z < X.H(e.x, e.y) - 0.1;
    e.zh = e.z;
    e.lx = e.ly = e.lz = 0;
    e.kl = null;
    e.hop = 0.3;
    X.ring(e.x, e.y, 60);
    e.wet ? X.sfx.splash(e) : X.sfx.land(e);
  }

  /* ---------- Beute und Truhen: wie in 2D, aber nur auf etwa gleicher Höhe ---------- */
  const hz = o => o.z3 ?? (o.z3 = oben(o.x, o.y)); // Höhe einer Truhe oder eines Gegenstands, fest für die Runde
  function pickup3(p) {
    const I = g.I;
    let offer = null, weg = false;
    for (const o of I.items) {
      if (
        o.z > 0 ||
        dist(o, p) > (o.big || o.k === 'kr' ? 42 : 34) ||
        Math.abs(hz(o) - p.z) > 0.9 ||
        (g.on && o.k !== 'w')
      )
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
      X.genommen(p, o);
    }
    if (weg) I.items = I.items.filter(o => !o.gone);
    return offer;
  }
  function truhen3(ps, dt) {
    for (const c of g.I.chests) {
      if (c.open) continue;
      const p = ps.find(p => dist(c, p) < (c.king ? 60 : 46) && Math.abs(hz(c) - p.z) < 0.9);
      if (!p) {
        if (c.p > 0) c.p = Math.max(0, c.p - dt);
      } else if (c.lock) {
        if (p === g.p && (g.zu = (g.zu || 0) - dt) <= 0) {
          g.zu = 3;
          X.say('Verschlossen. Erst musst du RxttenKoenig besiegen.', 2200);
        }
      } else if (c.p < 1 && (c.p += dt / 0.55) >= 1) {
        p.truhen = (p.truhen || 0) + 1;
        if (g.on) c.p = 1;
        else X.oeffnen(c);
      }
    }
  }

  /* ---------- Ein Schritt auf dem Server ---------- */
  /* Menschen bewegen sich selbst (der Server prüft nur), alles andere rechnet er hier. T ist die Serverzeit. */
  function schritt3(dt, T) {
    X.t = X.t + dt;
    g.T = T;
    g.time += dt;
    X.flug(dt);
    const ps = g.all.filter(e => e.mensch && !e.wait && !e.dead);
    for (const e of ps) {
      if (e.air > 0) {
        if ((e.air -= dt) <= 0) {
          landen3(e);
          e.grace = 10;
        }
        continue;
      }
      takt3(e, dt);
      e.grace -= dt;
      e.ruhe += dt;
      e.chop -= dt;
      e.heiss = (e.heiss || 0) - dt;
      if (e.crown && e.ruhe > 4 && e.sh < 100 && !e.down) e.sh = Math.min(100, e.sh + 8 * dt);
      if (
        e.heiss <= 0 &&
        X.at(e.x, e.y).some(o => o.t === 'lava' && X.hitBox(o, e.x, e.y, 18) && e.z < mass(o).o + 0.3)
      ) {
        e.heiss = 0.35;
        X.hurt(e, 7, null);
      }
      e.offer = e.dead || e.down ? null : pickup3(e);
    }
    truhen3(
      ps.filter(e => X.lebt(e) && !e.down),
      dt
    );
    feinde3(dt);
    umwelt3(dt);
    g.fx.length = g.txt.length = 0;
    for (const e of g.men)
      if (X.lebt(e)) {
        const l = e.sp || (e.sp = []);
        l.push([T, e.x, e.y, e.z]);
        if (l.length > 20) l.shift();
      }
  }

  return {
    regeln: {
      STUFE,
      GRAV,
      JV,
      FALL,
      STEP,
      KLETTER,
      RS,
      KOPF,
      KOPFX,
      FLUGZ,
      FREI,
      SCHIRM,
      OFFEN,
      FREIV,
      SCHIRMV,
      LUFTMAX,
      STEG,
      SEE,
      steg,
      grund,
      hz,
      pickup3,
      truhen3,
      hoehe,
      mund,
      auge,
      mass,
      oben,
      boden,
      fest,
      shove3,
      tief3,
      drin3,
      quer3,
      platz3,
      dach3,
      fall3,
      walk3,
      stoss3,
      takt3,
      clear3,
      damals3,
      zielen3,
      shoot3,
      feuer3,
      salve3,
      kranz3,
      kugeln3,
      bot3,
      king3,
      knall3,
      feinde3,
      retten3,
      umwelt3,
      ab3,
      gleiten3,
      landen3,
      schritt3,
      get g() {
        return g;
      },
      set g(v) {
        g = v;
        X.g = v;
      },
      set sende(f) {
        sende = f;
      },
    },
  };
})();
