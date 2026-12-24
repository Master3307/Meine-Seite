'use strict';
/* Wofür: Spieler für die Tests. Sie bedienen die Seite über Maus und Tasten, nach festem Plan und bei jedem Lauf
   gleich.
   Bietet: knopf() für Menüs und je Spiel stand (was im Spielstand verglichen wird), kurz (eine lesbare Zeile) und die
   Steuerung.
   Braucht: werkzeug.js. Zieht ein Feld im Spielstand um, wird es nur hier nachgezogen. */
const { nimm } = require('./werkzeug.js');

/* Menüknöpfe drücken wie auf der Seite */
function knopf(r, a, daten = {}) {
  const e = r.js('document').createElement('button');
  Object.assign(e.dataset, { act: a, ...daten });
  r.spiel.act(a, e);
  return e;
}

/* ---------- Letzte Insel ---------- */
const fn = (() => {
  const FIGUR = [
    'x', 'y', 'z', 'vz', 'a', 'pt', 'hp', 'sh', 'wood', 'k', 'i', 'cd', 'rel', 'hal', 'puste', 'air', 'grace', 'place',
    'dead', 'down', 'wait', 'crown', 'tm',
  ];
  const KUGEL = ['x', 'y', 'z', 'vx', 'vy', 'vz'], STURM = ['x', 'y', 'r', 'nx', 'ny', 'nr', 'ph', 'wait', 'sh'];

  const FLACH = { vz: 0, pt: 0 }; // fehlt das in einer 2D-Runde, zählt es als 0
  function stand(g) {
    const I = g.I;
    return [
      g.mode,
      g.time,
      nimm(g.st, STURM),
      g.men.map(e => [nimm({ ...FLACH, ...e }, FIGUR), e.w.map(w => nimm(w, ['k', 'r', 'm']))]),
      g.bul.map(b => nimm({ ...FLACH, ...b }, KUGEL)),
      I.items.map(o => nimm(o, ['id', 'x', 'y', 'k', 'r'])),
      I.ob.map(o => [o.id, o.hp]),
      I.chests.map(c => !!c.open),
      g.teams.map(t => [t.aus, t.place]),
    ];
  }

  /* Ein Mensch, der immer gleich spielt: abspringen, laufen, zielen, schießen, bauen, sprinten, ducken, rutschen */
  function steuere(r, saat, d3, maus) {
    let s = saat, halten = 0, mx = 500, my = 300, tasten = [], ab = false;
    const { spiel: G, ST } = r,
      wurf = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const maustaste = (button, buttons) => ({
      pointerType: 'mouse', pointerId: 1, button, buttons, movementX: 0, movementY: 0,
    });
    const WEGE = d3
      ? [['KeyW'], ['KeyW', 'KeyD'], ['KeyW', 'KeyA'], ['KeyA'], ['KeyD'], ['KeyW'], []]
      : [['KeyW'], ['KeyA'], ['KeyS'], ['KeyD'], ['KeyW', 'KeyD'], ['KeyS', 'KeyA'], []];
    const taste = k => {
      ST.keys.add(k);
      G.key(k);
    };
    return (g, i) => {
      if (!ab && g.mode === 'fly' && g.plane && Math.hypot(g.plane.x, g.plane.y) < 600 + (saat % 500)) {
        G.key('Space');
        ab = true;
      }
      if (i % 23 === 0) {
        for (const k of tasten) ST.keys.delete(k);
        tasten = WEGE[Math.floor(wurf() * 7)];
        tasten.forEach(taste);
      }
      if (maus && i % 9 === 0) {
        mx = Math.floor(wurf() * 1000);
        my = Math.floor(wurf() * 600);
        const drehung = { movementX: Math.floor(wurf() * 120 - 60), movementY: Math.floor(wurf() * 24 - 12) };
        G.move(mx, my, { ...maustaste(-1, halten), ...drehung });
      }
      if (maus && i % 31 === 0) G.down(mx, my, maustaste(0, (halten = 1)));
      if (maus && i % 31 === 12) G.up(mx, my, maustaste(0, (halten = 0)));
      if (maus && i % 127 === 0) G.down(mx, my, maustaste(2, 2));
      if (maus && i % 127 === 40) G.up(mx, my, maustaste(2, 0));
      if (!maus && i % 53 === 0) taste('Space');
      if (!maus && i % 53 === 20) ST.keys.delete('Space');
      if (i % 97 === 0) G.key('KeyQ');
      if (i % 151 === 0) G.key('KeyE');
      if (i % 173 === 0) G.key('KeyR');
      if (i % 211 === 0) G.key('Digit' + (1 + Math.floor(wurf() * 3)));
      if (i % 131 === 0) G.wheel(wurf() < 0.5 ? 1 : -1);
      if (i % 200 === 20) taste('ShiftLeft');
      if (i % 200 === 150) ST.keys.delete('ShiftLeft');
      if (i % 90 === 70 || i % 90 === 88) G.key('KeyC');
      if (d3 && i % 240 === 100) G.key('Space');
    };
  }

  const lebt = g => g.all.filter(e => !e.dead).length;
  const kurz = g =>
    `${g.mode} ${lebt(g)} übrig, ich ${g.p.x | 0}/${g.p.y | 0} ${Math.ceil(g.p.hp)}+${g.p.sh | 0} ` +
    `${g.p.k} besiegt, Boss ${Math.ceil(g.boss.hp)}`;
  return { stand, kurz, steuere };
})();

/* ---------- Battlefront ---------- */
const bf = (() => {
  const RUNDE = [
    'wave', 'phase', 'hp', 'emp', 'schildK', 'score', 'zeit', 'uhr', 'tau', 'kills', 'shots', 'hits', 'ev', 'zl',
    'wind', 'kup', 'unb', 'hilfeDa', 'traeger', 'kreuzer', 'koenigin', 'festung', 'kat', 'fertig',
  ];
  const GEGNER = ['type', 'x', 'y', 'z', 'hp', 'ph', 'cores', 'offen', 'flucht', 'weg'],
    DING = ['x', 'y', 'vx', 'vy', 'art', 'k', 'dead'];
  const ROHR = [
    'a', 'heat', 'hotBis', 'rate', 'dmg', 'combo', 'score', 'kills', 'shots', 'hits', 'rail', 'kap', 'fa', 'faN', 'faK',
    'wurf', 'mods',
  ];

  const stand = g => [
    nimm(g, RUNDE),
    g.mods,
    g.q.length,
    g.en.map(e => nimm(e, GEGNER)),
    g.foe.map(f => nimm(f, DING)),
    g.my.map(b => nimm(b, DING)),
    g.kap.map(c => nimm(c, DING)),
    g.stein.map(c => nimm(c, DING)),
    g.tu.map(u => nimm(u, ROHR)),
  ];

  /* Zielt auf das Dringendste, feuert dauernd und benutzt Kühlen, Railgun, EMP, Fähigkeit und Verstärkung nach festem
     Plan */
  function schuetze(r, g, i) {
    const { spiel: G, ST } = r, k = Math.min(ST.h / 520, ST.w / 440), ruhe = g.fest ? null : k, u = g.tu[0];
    const wert = (x, y, plus) => y + plus - Math.abs(x - 430) * 0.1;
    let ziel = null, best = -1e9;
    const pruefe = (x, y, plus) => {
      const w = wert(x, y, plus);
      if (w > best) {
        best = w;
        ziel = [x, y];
      }
    };
    for (const f of g.foe) if (!f.weg && !f.dead) pruefe(f.x + f.vx * 0.05, f.y + f.vy * 0.05, f.tor ? 700 : 100);
    for (const e of g.en)
      if (!e.weg) {
        const c =
          e.type === 'boss' ? [[-128, 12], [4, 22], [132, 10]][e.cores.findIndex(n => n > 0)] || [0, 0] : [0, 0];
        pruefe(e.x + c[0] * e.z, e.y + c[1] * e.z, /schild|heiler|stoerer/.test(e.type) ? 900 : 0);
      }
    for (const s of g.stein) if (!s.weg) pruefe(s.x, s.y, 300);
    const maus = { pointerType: 'mouse', pointerId: 1, button: 0, buttons: 1 };
    if (ziel) {
      /* Feste Welt (Tages-Einsatz): Sie liegt unten in der Mitte des Bildes */
      const K = Math.min(ST.h / G.regeln.KH, ST.w / G.regeln.KW);
      const [x, y] = ruhe
        ? [ziel[0] * k, ziel[1] * k]
        : [(ziel[0] + (ST.w / K - G.regeln.KW) / 2) * K, (ziel[1] + ST.h / K - G.regeln.KH) * K];
      G.move(x, y, maus);
      if (i % 300 === 1) G.down(x, y, maus);
    }
    if (u.hotBis > g.uhr) {
      if (i % 9 === 0) G.key('KeyR');
    }
    if (i % 700 === 300) G.key('KeyQ');
    if (i % 700 === 380) G.keyup('KeyQ');
    if (g.foe.length > 6 && i % 60 === 0) G.key('KeyE');
    if (g.en.length > 3 && i % 90 === 0) G.key('KeyC');
    if (g.hp < 60) G.key('KeyF');
  }

  const kurz = g => `Welle ${g.wave} ${g.phase}, Schild ${Math.ceil(g.hp)}, ${g.en.length} Gegner, ${g.score} Punkte`;
  return { stand, kurz, schuetze };
})();

/* ---------- Minecraft ---------- */
const mc = (() => {
  const FIGUR = ['x', 'y', 'vx', 'vy', 'f', 'hp', 'inv', 'reg', 'luft'],
    TIER = ['typ', 'x', 'y', 'vx', 'vy', 'hp', 'b', 'zorn', 'weg'];
  const WELT = [
    'mode', 'name', 's', 'time', 'day', 'inv', 'hot', 'sel', 'wz', 'got', 'bes', 'made', 'goal', 'heim', 'bio', 'bio2',
    'lv', 'xp', 'saat', 'vz', 'adv', 'tat', 'dr', 'en',
  ];

  function stand(r) {
    const M = r.js('MCW'), g = M.g;
    return [nimm(g, WELT), nimm(g.p, FIGUR), g.crit.map(e => nimm(e, TIER)), g.tnt.length, M.alsText()];
  }

  /* Mitte eines Feldes auf dem Bildschirm: 1000×600 Punkte, 48 je Block */
  const feld = (g, x, y) => [(x + 0.5 - g.cx) * 48 + 500, (y + 0.5 - g.cy) * 48 + 300];
  const kurz = g =>
    `bei ${g.p.x.toFixed(1)}/${g.p.y.toFixed(1)}, Leben ${g.p.hp}, Werkzeug ${Object.values(g.wz).join('')}, ${g.crit.length} Tiere, ` +
    `${g.en === undefined ? '' : g.en + ' Blöcke geändert'}`;
  /* Laufen, springen, graben, bauen, kämpfen und den Platz in der Leiste wechseln */
  function steuere(r, saat) {
    let s = saat, tasten = [];
    const { spiel: G, ST } = r,
      wurf = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const maus = (button, buttons) => ({ pointerType: 'mouse', pointerId: 1, button, buttons });
    const WEGE = [
      ['KeyD'], ['KeyA'], ['KeyD', 'Space'], ['KeyA', 'Space'], ['KeyD', 'KeyF'], ['KeyF', 'KeyS'], ['Space'],
    ];
    return (g, i) => {
      if (i % 25 === 0) {
        tasten.forEach(k => ST.keys.delete(k));
        tasten = WEGE[Math.floor(wurf() * 7)];
        tasten.forEach(k => ST.keys.add(k));
      }
      const dx = Math.floor(wurf() * 9) - 4, dy = Math.floor(wurf() * 6) - 3;
      const [x, y] = feld(g, Math.floor(g.p.x) + dx, Math.floor(g.p.y) + dy);
      if (i % 50 === 5) G.down(x, y, maus(0, 1));
      if (i % 50 === 40) G.up(x, y, maus(0, 0));
      if (i % 50 === 44) {
        G.down(x, y, maus(2, 2));
        G.up(x, y, maus(2, 0));
      }
      if (i % 80 === 0) G.key('Digit' + (1 + Math.floor(wurf() * 9)));
      if (i % 110 === 0) G.key('KeyQ');
      if (i % 170 === 0) G.key('KeyR');
    };
  }
  return { TIER, WELT, stand, kurz, steuere };
})();

module.exports = { knopf, fn, bf, mc };
