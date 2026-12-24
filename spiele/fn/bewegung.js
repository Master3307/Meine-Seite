'use strict';
/* „Letzte Insel“: Bewegung. Haltung, Ausdauer, Tempo, Klettern, Laufen in 2D, Rückstoß, Absprung und Landung. Die Werte
   dazu stehen in GANG in werte.js. 3D und Server benutzen dieselben Bausteine. Läuft auch auf dem Server. */
FN.bewegung = (() => {
  const { GANG, KRIECH, EDGE, WP } = FN.werte;
  const { at, hitBox, inside, polar, H, wet } = FN.gelaende;
  const { melde } = FN.leute;

  function shove(e) {
    const R = e.boss ? 26 : 15;
    let bump = null;
    for (const o of at(e.x, e.y)) {
      if (!hitBox(o, e.x, e.y, R)) continue;
      bump = o;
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
    if (!inside(e.x, e.y)) {
      const a = Math.atan2(e.y, e.x);
      [e.x, e.y] = polar(a, FN.g.I.cr(a) * 0.984);
    }
    return bump;
  }

  /* e.hal ist die Haltung: 0 aufrecht, 1 Sprint, 2 geduckt, 3 rutscht. haltung sagt dazu 4: zieht sich gerade hoch.
     voll: beide Hände voll, also kein Schuss */
  const haltung = e => (e.kl ? 4 : e.hal),
    geduckt = e => e.hal === 2 || e.hal === 3,
    voll = e => haltung(e) === 1 || haltung(e) === 4;
  /* Anteil einer weichen Annäherung in dt. So sieht sie bei jeder Bildrate gleich aus */
  const nach = (k, dt) => 1 - Math.exp(-k * dt);
  /* e.ho folgt der Haltung weich, danach richten sich Bild und Kamera: -1 Sprint, 0 aufrecht, 1 geduckt, 2 rutscht */
  const weich = (e, dt) => {
    e.ho += ([0, -1, 1, 2, 0][haltung(e)] - e.ho) * nach(14, dt);
  };
  /* Ausdauer: Sprint und Rutschen kosten, sonst liefe man mit Rutschern ohne Pause weiter. Alles andere erholt */
  const kraft = (e, dt) => {
    e.puste =
      e.hal === 1 || e.hal === 3
        ? e.puste - dt
        : Math.min(GANG.ausdauer, e.puste + (dt * GANG.ausdauer) / GANG.erholung);
  };
  /* Was ein Mensch gerade tut: Aus Laufrichtung und Tasten werden Haltung, Richtung und Tempo für walk und walk3. eil:
     will sprinten, ziel: zielt genau. Wer geduckt sein will, hat e.duck. */
  function gang(e, x, y, eil, ziel, dt) {
    const G = GANG,
      m = Math.hypot(x, y),
      K = e.crown ? G.krone : 1,
      luft = e.gr === false,
      vor = m > 0.1 ? (x * Math.cos(e.a) + y * Math.sin(e.a)) / m : 0;
    if (e.down) {
      e.hal = 0;
      e.duck = false;
      return [x, y, KRIECH];
    }
    kraft(e, dt);
    if (e.puste <= 0) e.matt = true;
    else if (e.puste >= G.matt) e.matt = false;
    if (e.hal === 1 && e.duck && !luft) {
      e.hal = 3;
      e.rv = G.rutsch;
      e.ra = Math.atan2(e.ly, e.lx);
      e.zr = e.z;
      e.slow = false;
      melde('rutscht', e);
    }
    if (e.hal === 3) {
      const r = e.rv;
      e.rv = Math.min(G.rutsch, r - ((G.rutsch - G.rutschEnde) / G.rutschZeit) * dt + (e.zr - e.z) * G.berg);
      e.zr = e.z;
      if (e.duck && !e.slow && e.rv > G.rutschEnde) {
        // lenken geht beim Rutschen nur wenig
        if (m > 0.1) e.ra = turn(e.ra, Math.atan2(y, x), dt * 1.6);
        return [Math.cos(e.ra), Math.sin(e.ra), ((r + e.rv) / 2) * K];
      }
    }
    if (eil && !ziel && !e.matt && vor > 0.5) {
      e.hal = 1;
      if (!luft) e.duck = false;
    } else e.hal = e.duck ? 2 : 0;
    return [
      x, y,
      (e.hal === 1 ? G.sprint : Math.min(e.hal ? G.duck : G.lauf, ziel ? G.ziel : G.lauf)) *
        K *
        (1 - (1 - G.zurueck) * clamp(-vor * 1.4, 0, 1)),
    ];
  }
  /* Das Tempo (lx, ly) geht dem Wunsch (x, y) mal v nach: auf dem Boden schnell, in der Luft nur zum Teil, und ohne
     Wunsch fliegt man dort einfach weiter.
     Zurück kommt der Weg in dt, genau ausgerechnet, also bei jeder Bildrate derselbe. Nach den Zeiten aus GANG sind 95
     Prozent erreicht. */
  function schwung(e, x, y, v, dt) {
    const G = GANG,
      m = Math.hypot(x, y),
      will = m > 0.1,
      luft = e.gr === false,
      k = will ? (v * (e.wet ? G.nass : 1)) / Math.max(1, m) : 0,
      X = x * k,
      Y = y * k;
    if (luft && !will) return [e.lx * dt, e.ly * dt];
    const T = (will ? G.an : G.aus) / 3 / (luft ? G.luft : 1), q = Math.exp(-dt / T), u = e.lx - X, w = e.ly - Y;
    e.lx = X + u * q;
    e.ly = Y + w * q;
    if (!will && Math.hypot(e.lx, e.ly) < 9) e.lx = e.ly = 0;
    return [X * dt + u * T * (1 - q), Y * dt + w * T * (1 - q)];
  }
  /* Hochziehen an einer Kante: Der Weg nach (x, y, z) steht in e.kl. zieh läuft ihn weich ab, erst hinauf, dann nach
     vorn, und gibt zurück, was von dt danach übrig ist. Wer sich umdreht, lässt los */
  function hinauf(e, x, y, z, je, dt) {
    const d = Math.hypot(x - e.x, y - e.y) || 1;
    melde('klettert', e);
    e.kl = {
      x: e.x, y: e.y, z: e.z, X: x, Y: y, Z: z, ux: (x - e.x) / d, uy: (y - e.y) / d, t: dt,
      T: je * Math.max(1, z - e.z),
    };
  }
  const kehrt = (e, x, y) => x * e.kl.ux + y * e.kl.uy < -0.3 * Math.max(0.3, Math.hypot(x, y));
  function zieh(e, dt) {
    const k = e.kl,
      s = q => {
        q = clamp(q, 0, 1);
        return q * q * (3 - 2 * q);
      };
    k.t += dt;
    const u = k.t / k.T, w = s((u - 0.65) / 0.35);
    e.x = lerp(k.x, k.X, w);
    e.y = lerp(k.y, k.Y, w);
    e.z = lerp(k.z, k.Z, s(u / 0.65));
    if (u < 1) return 0;
    e.kl = null;
    return Math.max(1e-6, k.t - k.T);
  }
  /* Nach q Einheiten Weg: ein Schritt mit Ton, im Sprint und beim Rutschen auch mit Staub */
  function tritt(e, q) {
    const r = e.hal === 3;
    e.walk += q / GANG.lauf;
    if ((e.sd += q) <= (e.boss ? 60 : r ? 20 : 46)) return;
    e.sd = 0;
    melde('tritt', e, r);
  }
  const fallSchaden = h => (h > GANG.fallAb ? GANG.fall + (h - GANG.fallAb) * GANG.fallJe : 0);
  /* Haltung einer Figur, die der Server meldet */
  const stellt = (e, h) => {
    if (h !== e.hal) {
      if (h === 3) melde('rutscht', e);
      else if (h === 4) melde('klettert', e);
    }
    e.hal = h;
  };
  /* Laufen in 2D: hinauf muss man klettern (Rampen gehen ohne), hinunter springt man einfach */
  function walk(e, x, y, v, dt) {
    e.mv = Math.hypot(x, y) > 0.1;
    e.slow = false;
    if (e.kl) {
      if (kehrt(e, x, y)) {
        e.kl = null;
        e.lx = e.ly = 0;
      } else if (!(dt = zieh(e, dt))) return null;
      stand(e);
    }
    const [dx, dy] = schwung(e, x, y, v, dt), s = Math.hypot(dx, dy), px = e.x, py = e.y;
    if (!s) return null;
    if (H(px + dx, py + dy) > e.z + EDGE) {
      const X = px + dx + (dx / s) * 8, Y = py + dy + (dy / s) * 8;
      if (x * dx + y * dy > 0 && e.mv) hinauf(e, X, Y, Math.max(H(X, Y), H(px + dx, py + dy)), GANG.klettern, dt);
      else e.lx = e.ly = 0;
      return null;
    }
    e.x += dx;
    e.y += dy;
    const b = shove(e);
    stand(e);
    const q = Math.hypot(e.x - px, e.y - py);
    e.slow = q < s * 0.35;
    tritt(e, q);
    return b;
  }
  function stand(e) {
    const z = H(e.x, e.y), n = wet(e.x, e.y);
    if (Math.abs(z - e.z) > EDGE) {
      e.hop = 0.3;
      if (z < e.z) melde('landet', e);
    }
    e.z = z;
    if (n && !e.wet) melde('platscht', e);
    e.wet = n;
  }
  const turn = (a, b, m) => a + clamp(((((b - a) % TAU) + TAU * 1.5) % TAU) - Math.PI, -m, m);
  function landen(e) {
    e.air = 0;
    e.lx = e.ly = 0;
    e.kl = null;
    for (let i = 0; i < 40 && shove(e); i++);
    e.z = H(e.x, e.y);
    e.wet = wet(e.x, e.y);
    e.hop = 0.3;
    melde('gelandet', e);
  }
  const stoss = (e, dt) => {
    const { g } = FN;
    if (!e.kx && !e.ky) return;
    const f = nach(7, dt), n = Math.ceil((Math.hypot(e.kx, e.ky) * f) / 70);
    e.kl = null;
    for (let i = 0; i < n; i++) {
      const px = e.x, py = e.y;
      e.x += (e.kx * f) / 7 / n;
      e.y += (e.ky * f) / 7 / n;
      if (g.raum.kante(e)) {
        e.x = px;
        e.y = py;
        e.kx = e.ky = 0;
        return;
      }
      g.raum.heraus(e, px, py);
    }
    e.kx *= 1 - f;
    e.ky *= 1 - f;
    if (Math.hypot(e.kx, e.ky) < 25) e.kx = e.ky = 0;
  };
  const takt = (e, dt) => {
    e.cd -= dt;
    e.bcd -= dt;
    e.hit -= dt;
    e.hop -= dt;
    if (e.rel > 0 && (e.rel -= dt) <= 0 && e.w[e.i]) e.w[e.i].m = WP[e.w[e.i].k].mag;
    stoss(e, dt);
  };
  /* Flugzeug zieht durch, die Gegner springen über ihren Zielen ab */
  function flug(dt) {
    const { g } = FN;
    const f = g.fly;
    if (g.plane) {
      f.t = g.on ? Netz.zeit() - g.T0 : f.t + dt;
      const d = -3650 + f.t * 640;
      g.plane = d > 4200 ? null : { x: Math.cos(f.a) * d + f.ox, y: Math.sin(f.a) * d + f.oy, a: f.a };
    }
    for (const e of g.all) {
      const L = e.folgt;
      // Mitspieler springen kurz nach ihrem Menschen und landen bei ihm
      if (L && e.wait && e.jump > 1e8 && (!L.wait || L.dead || !g.plane)) {
        e.jump = f.t + rnd(0.15, 0.6);
        e.fx = rnd(-90, 90);
        e.fy = rnd(-90, 90);
      }
      if (L && e.jump < 1e8 && (e.wait || e.air > 0)) e.ziel = { x: L.x + e.fx, y: L.y + e.fy };
      if (!e.ziel) continue;
      if (e.wait && (f.t >= e.jump || !g.plane)) {
        const P = g.plane || e.ziel;
        e.wait = false;
        e.von = { x: P.x, y: P.y };
        e.x = P.x;
        e.y = P.y;
        e.dauer = e.air = clamp(dist(e.ziel, P) / 420, 2.4, 5.2);
      } else if (e.air > 0) {
        const u = clamp(1 - (e.air -= dt) / e.dauer, 0, 1);
        e.x = lerp(e.von.x, e.ziel.x, u);
        e.y = lerp(e.von.y, e.ziel.y, u);
        if (e.air <= 0) landen(e);
      }
    }
  }
  /* Am Fallschirm: steuern, aber nicht über die Insel hinaus */
  function gleiten(p, m, dt) {
    p.x += m.x * 420 * dt;
    p.y += m.y * 420 * dt;
    if (!inside(p.x, p.y)) {
      const a = Math.atan2(p.y, p.x), [x, y] = polar(a, FN.g.I.cr(a) * 0.975);
      p.x = lerp(p.x, x, dt * 4);
      p.y = lerp(p.y, y, dt * 4);
    }
    if (m.x || m.y) p.a = turn(p.a, Math.atan2(m.y, m.x), dt * 5);
  }
  return {
    shove, haltung, geduckt, voll, nach, weich, kraft, gang, schwung, hinauf, kehrt, zieh, tritt, fallSchaden, stellt,
    walk, stand, turn, landen, takt, flug, gleiten,
  };
})();
