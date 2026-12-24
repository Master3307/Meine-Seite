'use strict';
/* „Letzte Insel“ in 3D: die Kamera hinter der Figur und das Zielen durch die Bildmitte. K ist ihr Zustand. */
FN.kamera = (() => {
  const { STUFE } = FN.werte;
  const { at, hitBox, off } = FN.gelaende;
  const { auge, lebt, freund } = FN.leute;
  const { nach } = FN.bewegung;
  const R = FN.hoehe;

  // Läuft gerade eine Runde in 3D? Nur in der Fortnite-Welt
  const aktiv = () => {
    const g = FN.g;
    return ST.g === GAMES.fn && !!(g && g.d3);
  };
  /* Kamera: Gier (yaw) und Neigung (pt) steuert man selbst, die Lage rechnet kamera3 */
  const K = {
    yaw: 0, pt: -0.15, zoom: false, fov: 68, cam: [0, 200, 0], dir: [1, 0, 0], re: [0, 0, 1], up: [0, 1, 0], vp: null,
    lock: false, hit: 0, dmg: 0,
  };

  const dirv = (y, p) => [Math.cos(p) * Math.cos(y), Math.sin(p), Math.cos(p) * Math.sin(y)];
  /* Steht hier etwas im Weg (Gelände, Haus, Mauer, Baumstamm)? Für Kamera und Zielstrahl */
  function voll(x, y, z, r) {
    const lv = y / STUFE;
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
      F = [P.x, R.FLUGZ * STUFE + 90, P.y];
      ab = 760;
      sch = 0;
    } else if (g.mode === 'fall') {
      F = [p.x, (p.zv ?? p.z) * STUFE + (p.fs ? 36 : 70), p.y];
      ab = p.fs ? 330 : 300;
      sch = 0;
    } else if (g.mode === 'seh' || g.mode === 'end') {
      const e = auge() || p, z = e.zv ?? e.z ?? 0;
      F = [e.x, (e.air > 0 && e !== p ? z : z) * STUFE + 90, e.y];
      ab = g.mode === 'end' ? 320 : 230;
      sch = 0;
    } else {
      const z = (p.zv ?? p.z) * STUFE;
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
      s0 = Math.max(0, (p.x - C[0]) * d[0] + ((p.zv ?? p.z) * STUFE + 60 - C[1]) * d[1] + (p.y - C[2]) * d[2]);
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
      const y = C[1] + d[1] * tt, z0 = (e.zv ?? e.z) * STUFE;
      if (y >= z0 - 4 && y <= z0 + R.hoehe(e) * STUFE + 4) best = Math.min(best, tt);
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
    const [mx, my] = off(p.x, p.y, p.a, 30), mz = (p.z + R.mund(p)) * STUFE;
    p.pt = clamp(Math.atan2(T[1] - mz, Math.hypot(T[0] - mx, T[2] - my)), -1.3, 1.3);
  }
  return { aktiv, K, kamera3, zielen };
})();
