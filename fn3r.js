'use strict';
/* Fortnite 3D: dieselbe Insel, dieselben Teams und dieselbe Beute wie 2D, aber mit Höhe.
   Springen, Schwerkraft, Klettern bis eine Stufe hoch, Zielen nach oben und unten, Kugeln, Treffer und Sicht in 3D.
   Läuft im Browser und auf dem Server. Darum beim Laden kein Bild und kein Ton.
   z ist wie in 2D die Höhe der Füße in Stufen, vz die Geschwindigkeit nach oben in Stufen je Sekunde. Eine Stufe ist im
   Bild STUFE Einheiten hoch. */
GAMES.fn3 = (() => {
  const X = GAMES.fn.innen, { WP, LV, GANG, STUFE } = X;
  // RS: so weit darf die Mitte neben etwas sein, auf dem man steht
  const GRAV = 18,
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
  let g = null;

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
        } else if (oben(px + dx, py, R - 1) <= e.z + STEP) e.x = px + dx;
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

  /* ---------- Sicht und Schüsse ---------- */
  /* Freie Linie von den Augen von a zur Brust von b: Gelände, Wände und Häuser versperren sie, Bäume nicht */
  function sicht3(a, b) {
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


  /* Die Fassung mit Höhe für g.raum. Was die Teile tun, steht bei der flachen Fassung in fn.js */
  const hoch = {
    oben,
    /* ---------- Bewegung ---------- */
    geh: walk3,
    // über ein niedriges Hindernis, das ihn aufhält, und im Kampf ab und zu
    springt(e, dt) {
      const k = e.klemm, b = e.b;
      return (
        e.gr &&
        ((k && !mass(k).steh && mass(k).o - e.z <= 0.7) ||
          (b.goT === 'fight' && b.tg && Math.random() < dt * (g.lv === LV[2] ? 0.7 : g.lv === LV[1] ? 0.4 : 0.18)))
      );
    },
    landen: landen3,
    inDerLuft: e => e.z - boden(e.x, e.y, e.z) > 0.2,
    tief: (e, o) => e.z < mass(o).o + 0.3,
    kante: e => oben(e.x, e.y) > e.z + STEP,
    heraus: (e, px, py) => raus3(e, px, py, 10),
    /* ---------- Schüsse ---------- */
    sicht: sicht3,
    muendung: e => e.z + mund(e),
    ring: e => e.z + 0.55, // Brusthöhe: Wer im richtigen Moment springt, fliegt darüber
    streu: (spr, q) => rnd(-1, 1) * spr * q * 0.6,
    sende() {}, // im Browser setzt fn3d.js die richtige Meldung ein
    // zur Brust des Ziels
    neige(e, tg, d, l, err, m) {
      const p =
        Math.atan2((tg.z + hoehe(tg) * 0.62 + (tg.vz || 0) * l * 0.4 - e.z - mund(e)) * STUFE, Math.max(1, d)) +
        err * 0.5;
      e.pt = (e.pt || 0) + clamp(p - (e.pt || 0), -m, m);
    },
    haelt(o, x, y, z) {
      const m = mass(o);
      return z < m.k && z >= m.u - 0.05 && X.hitBox(o, x, y, 1);
    },
    imBoden: (x, y, z) => X.H(x, y) > z,
    erde: b => X.H(b.x, b.y) > b.z,
    // in der Breite wie in 2D, dazu muss die Höhe passen. Geduckt ist die Figur niedriger
    trifft: (b, e, q, z) => q < X.dick(e, b, e.down) ** 2 && b.z >= z - 0.08 && b.z <= z + hoehe(e) + 0.05,
    // Kopftreffer statt Vorteil von oben. Die Zahl steigt dort auf, wo die Kugel traf
    wunde(b, e, z) {
      const kopf = !e.down && b.z > z + hoehe(e) * KOPF, n = g.txt.length;
      X.hurt(e, b.d * (kopf ? KOPFX / 1.2 : 1), b.o, b.x, b.y, kopf);
      for (let j = n; j < g.txt.length; j++) g.txt[j].z = b.z;
    },
  };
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
      ab3,
      gleiten3,
      landen3,
      raum: hoch,
      get g() {
        return g;
      },
      set g(v) {
        g = v;
        X.g = v;
        if (v) v.raum = hoch;
      },
    },
  };
})();
