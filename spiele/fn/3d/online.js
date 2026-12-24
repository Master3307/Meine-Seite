'use strict';
/* „Letzte Insel“ in 3D online: was dort anders ist als in online.js. Die Nachrichten tragen Höhe und Neigung, und die
   Höhe der anderen kommt vom Server statt aus dem Gelände. */
FN.online3 = (() => {
  const { WK } = FN.werte;
  const { wet, H } = FN.gelaende;
  const { tritt } = FN.bewegung;
  const { salve } = FN.schuss;
  const { ring } = FN.effekte;
  const { wer, winkel, schuss } = FN.online;
  const R = FN.hoehe;

  Object.assign(R.raum, {
    sende: schuss,
    ort: e => [
      Math.round(e.x), Math.round(e.y), Math.round(e.z * 100), winkel(e.a), Math.round((e.pt || 0) * 1000),
    ],
    strahlen: (s, sv) => s.flatMap((d, i) => [Math.round(d * 1000), Math.round((sv[i] || 0) * 1000)]),
    lage: ([, x, y, z, a, pt, ...r]) => [[x, y, a / 1000, z / 100, pt / 1000], ...r],
    taucht(e) {
      e.zv = e.z;
      e.gr = true;
    },
    folgt(e, weg, dt) {
      const bo = R.boden(e.x, e.y, e.z);
      e.gr = e.z <= bo + 0.06;
      e.vz = e.gr ? 0 : (e.z - (e.zl ?? e.z)) / Math.max(dt, 1e-3);
      e.zl = e.z;
      e.wet = e.gr && wet(e.x, e.y) && e.z < H(e.x, e.y) - 0.1;
      if (e.gr) tritt(e, weg);
    },
    schwebt(e, st) {
      e.fs = st & 128 ? 1 : 0;
      e.ab = 0;
    },
    kommtAn(e) {
      e.air = 0;
      e.fs = 0;
      ring(e.x, e.y, 60);
    },
  });
  const post3 = {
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
  };
  return { post3 };
})();
