'use strict';
/* „Letzte Insel“ in 3D: Bilder je Sekunde. Messen, die FPS-Anzeige und „Auto“, das Auflösung und Stufe dem Gerät
   anpasst. */
FN.tempo = (() => {
  const { F } = FN.werte;
  const { bauen } = FN.welt;
  const { aktiv } = FN.kamera;

  /* Bilder je Sekunde */
  const FP = {
    an: true, decke: 0, ring: new Float32Array(240), i: 0, n: 0, last: 0, cpu: 0, fps: 0, low: 0, ms: 0, zeit: 0,
    auto: false, skala: 1, ziel: 48, hoeher: 57, fest: false, neu: 0, dunkel: 0, lahm: 0,
    still: 0, // so viele Bilder schon in der Pause, danach bleibt das Bild stehen
  };
  const groesse = () => {
    if (FN.grafik.gl) FN.grafik.groesse(ST.w, ST.h, ST.dpr, FP.skala);
  };

  function messen(t) {
    // einzelne lange Pausen (Hänger, anderer Tab) zählen nicht, lauter lange Bilder schon
    const dt = FP.last ? t - FP.last : 16.7;
    FP.last = t;
    if (dt <= 250) FP.lahm = 0;
    else if (++FP.lahm < 4) return;
    FP.ring[FP.i] = dt;
    FP.i = (FP.i + 1) % FP.ring.length;
    FP.n = Math.min(FP.ring.length, FP.n + 1);
    FP.neu++;
    // so lange bleibt nur eine Grafikkarte weg, die nicht mehr kommt
    if (!FN.grafik.weg) FP.dunkel = 0;
    else if (ST.mode === 'play' && (FP.dunkel += dt) > 7000) {
      FP.dunkel = 0;
      setTimeout(FN.start3.aus3, 0);
    }
    if ((FP.zeit -= dt) > 0) return;
    FP.zeit = 250;
    let s = 0, k = Math.min(FP.n, 30);
    for (let i = 1; i <= k; i++) s += FP.ring[(FP.i - i + FP.ring.length) % FP.ring.length];
    FP.ms = s / k;
    FP.fps = 1000 / FP.ms;
    const a = Array.from(FP.ring.subarray(0, FP.n)).sort((a, b) => a - b);
    FP.low = 1000 / a[Math.min(a.length - 1, Math.floor(a.length * 0.99))];
    // schmal: die Anzeige rückt unter die Balken
    if (ST.w < 560) {
      const t = document.querySelector('#hud .tl'), b = $('stage');
      if (t && b) FP.oben = t.getBoundingClientRect().bottom - b.getBoundingClientRect().top + 8;
    }
    if (FP.auto && aktiv() && ST.mode === 'play' && !FN.grafik.weg) auto();
  }
  /* Auto fängt in jeder Runde neu an. Nur eine Grenze von außen (fest) gilt für den ganzen Besuch, bis es wieder
     schneller geht */
  function autoNeu() {
    Object.assign(FP, {
      skala: 1, n: 0, neu: 0, pruef: 0, lang: 0, gut: 0, schlecht: 0, hoch: false, probe: null, geduld: 3,
      leicht: false, sperre: 0, pause: 15, start: FN.grafik.q.i, ruhig: 0, wieder: 0, umsonst: 0,
    });
    if (!FP.fest) {
      FP.ziel = 48;
      FP.hoeher = 57;
    }
  }
  /* Bildrate für Auto: höchstens die letzten 60 Bilder seit der letzten Änderung, ohne die drei langsamsten. Ein
     einzelner Hänger zählt so nicht */
  function takt() {
    const l = [], n = FP.ring.length;
    for (let i = 1; i <= Math.min(60, FP.n, FP.neu); i++) l.push(FP.ring[(FP.i - i + n) % n]);
    l.sort((a, b) => a - b);
    if (l.length > 12) l.length -= 3;
    return l.length ? (1000 * l.length) / l.reduce((s, v) => s + v, 0) : 0;
  }
  /* Stufe wechseln. Geht das schief, bleibt die alte. Klappt es nicht einmal nach unten, hört Auto für diese Runde auf
     */
  function stufe3(i) {
    const alt = FN.grafik.q.i;
    FP.neu = 0;
    try {
      FN.grafik.wahl(i);
      groesse();
      bauen(FN.g, FN.grafik.q.i);
    } catch (e) {
      console.warn('3D-Stufe:', e);
      FP.probe = null;
      if (i < alt) FP.auto = false;
      try {
        FN.grafik.wahl(alt);
        groesse();
        bauen(FN.g, FN.grafik.q.i);
      } catch (f) {}
    }
  }
  function setz(s) {
    FP.skala = s;
    FP.neu = 0;
    groesse();
  }
  /* Eine Stufe tiefer auf Probe, zuerst mit der kleinsten Auflösung. s: Auflösung, die zurückkommt, wenn es nichts
     bringt. f0: Bildrate dabei */
  function tiefer(f, s, f0) {
    const i = FN.grafik.q.i;
    FP.probe = { k: 'stufe', i, s, f, f0, warte: 1 };
    FP.skala = 0.6;
    stufe3(i - 1);
  }
  /* Schneller geht es hier nicht. War die Rate immer dieselbe, kommt die Grenze von außen. Nach jedem vergeblichen
     Versuch ist länger Ruhe */
  function grenze(f, f0) {
    const g = (FP.decke = Math.min(f, f0));
    FP.ziel = clamp(g * 0.9, 20, 48);
    FP.hoeher = Math.min(57, g * 0.97);
    FP.fest = Math.abs(f / f0 - 1) < 0.03;
    FP.sperre = FP.pause;
    FP.pause = Math.min(120, FP.pause * 2);
  }
  /* Auto, einmal je Sekunde: erst die Auflösung, dann die Stufe. Jede Änderung muss sich lohnen, sonst wird sie
     zurückgenommen.
     Herunter: Bringt ein Schritt nichts, kommt gleich die kleinste Auflösung dran. Hilft auch sie nicht, kommt die alte
     zurück und eine Stufe tiefer wird probiert.
     Reicht die kleinste nicht, zeigt ein Vergleich mit der vollen, ob sie überhaupt etwas bringt (die Last kann sich
     inzwischen geändert haben).
     Hilft gar nichts, kommt die Grenze von außen (Stromsparen, 30-Hz-Bildschirm) oder es geht einfach nicht schneller:
     dann gilt diese Bildrate als Ziel.
     Ab und zu schaut Auto mit der kleinsten Auflösung nach, ob die Grenze noch da ist. Von allein fiele das nicht auf,
     wenn das Gerät bei voller Auflösung zufällig genauso langsam ist.
     Hinauf geht es in kleinen Schritten. Kostet einer Bilder, geht es zurück, und der nächste Versuch lässt sich mehr
     Zeit.
     War es nur eine Weile zu schwer, kommt auch die Stufe vom Anfang wieder (höchstens zwei Versuche je Runde). */
  function auto() {
    if ((FP.pruef += 250) < 1000) return;
    FP.pruef = 0;
    const q = FN.grafik.q, f = takt(), P = FP.probe;
    if (!q || !f) return;
    // schneller als die gemerkte Grenze: sie gilt nicht mehr
    if (FP.ziel < 48 && f > FP.decke * 1.08) {
      FP.ziel = 48;
      FP.hoeher = 57;
      FP.fest = false;
    }
    if (FP.sperre > 0) FP.sperre--;
    if (P && P.warte-- > 0) return;
    FP.probe = null;
    const gut = f >= FP.ziel, uhr = FN.grafik.gpu && FN.grafik.ST.gpu > 0 ? FN.grafik.ST.gpu : 0;
    if (P && P.k === 'auf') {
      if (!gut || f < P.f * 0.97) {
        if (!P.gross) FP.geduld = Math.min(120, FP.geduld * 2);
        FP.leicht = false;
        setz(P.s);
        return;
      }
      FP.geduld = Math.max(3, FP.geduld / 2);
      FP.leicht = f > P.f * 0.99;
    }
    if (P && P.k === 'hoch' && f < P.f) {
      FP.skala = 1;
      stufe3(P.i);
      return;
    }
    // reicht es, gleich die volle Auflösung versuchen
    if (P && P.k === 'stufe') {
      if (!gut && f < P.f * 1.06) {
        FP.umsonst++;
        FP.skala = P.s;
        stufe3(P.i);
        grenze(f, P.f0);
        return;
      }
      if (gut) {
        FP.probe = { k: 'auf', f, s: FP.skala, gross: true };
        setz(1);
        return;
      }
    }
    // die gemerkte Grenze gilt noch
    if (P && P.k === 'frei' && FP.ziel < 48) {
      setz(P.s);
      FP.sperre = FP.pause;
      FP.pause = Math.min(120, FP.pause * 2);
      return;
    }
    if (P && P.k === 'voll') {
      const egal = f >= P.f * 0.94, b = Math.max(f, P.f), s = egal ? 1 : P.s;
      if (gut) return;
      if (q.i > 0 && FP.umsonst < 2) tiefer(b, s, b);
      else {
        if (!egal) setz(s);
        grenze(b, b);
        FP.fest = false;
      }
      return;
    }
    if (gut) {
      FP.lang = FP.schlecht = 0;
      if (FP.ziel < 48 && FP.sperre <= 0 && FP.skala > 0.62 && (!uhr || uhr > 12)) {
        FP.probe = { k: 'frei', f, s: FP.skala };
        setz(0.6);
        return;
      }
      if (FP.skala < 1) {
        if (++FP.gut >= (f >= FP.hoeher || FP.leicht ? FP.geduld : Math.max(12, FP.geduld))) {
          FP.gut = 0;
          FP.probe = { k: 'auf', f, s: FP.skala };
          setz(Math.min(1, FP.skala + 0.05));
        }
      } else if (!FP.hoch && q.i === 1 && uhr && uhr < 4.5 && f > 57) {
        FP.hoch = true;
        FP.probe = { k: 'hoch', i: 1, f: 57, warte: 1 };
        stufe3(2);
      } else if (q.i < FP.start && FP.wieder < 2 && f >= FP.hoeher && ++FP.ruhig >= 20 + FP.wieder * 40) {
        FP.ruhig = 0;
        FP.wieder++;
        FP.probe = { k: 'hoch', i: q.i, f: FP.hoeher, warte: 1 };
        FP.skala = 0.8;
        stufe3(q.i + 1);
      }
      return;
    }
    FP.gut = 0;
    if (P && P.k === 'ab') {
      if (FP.skala > 0.62) {
        FP.probe = { ...P, f };
        setz(f >= P.f * 1.06 ? Math.max(0.6, FP.skala - 0.1) : 0.6);
        return;
      }
      if (f < P.f0 * 1.1) {
        const t = 1000 / f;
        if (q.i > 0 && FP.umsonst < 2 && (!uhr || uhr >= t * 0.6 || FP.cpu >= t * 0.45)) tiefer(f, P.s0, P.f0);
        else {
          setz(P.s0);
          grenze(f, P.f0);
        }
        return;
      }
    } else if (FP.sperre > 0 || ++FP.schlecht < 2) return;
    else if (FP.skala > 0.62) {
      FP.probe = { k: 'ab', f, f0: f, s0: FP.skala };
      setz(Math.max(0.6, FP.skala - 0.1));
      return;
    }
    if (++FP.lang >= 3) {
      FP.lang = 0;
      FP.probe = { k: 'voll', f, s: FP.skala };
      setz(1);
    }
  }
  function fpsBox(c) {
    const q = FN.grafik.q, col = FP.fps >= 55 ? '#7dffc0' : FP.fps >= 30 ? '#ffe500' : '#ff6a7a';
    if (ST.w < 560) {
      // Handy: klein und oben links, unten liegen Waffen und Knöpfe
      const x = 12,
        W = 150,
        H = 62,
        y = FP.oben || 84;
      c.fillStyle = '#0a1d57cc';
      c.fillRect(x, y, W, H);
      c.textAlign = 'left';
      c.font = `700 19px ${F}`;
      c.fillStyle = col;
      c.fillText(Math.round(FP.fps) + ' FPS', x + 8, y + 21);
      c.font = '600 11.5px "Barlow Semi Condensed",system-ui,sans-serif';
      c.fillStyle = '#e6efff';
      c.fillText(`${FP.ms.toFixed(1)} ms · 1 % tief: ${Math.round(FP.low)}`, x + 8, y + 37);
      c.fillText(`${FN.grafik.w}×${FN.grafik.h} · ${q ? q.n : ''}${FP.auto ? ' (Auto)' : ''}`, x + 8, y + 52);
      return;
    }
    const x = 12, W = 196, H = 118, y = ST.h - H - 12;
    c.fillStyle = '#0a1d57cc';
    c.fillRect(x, y, W, H);
    c.strokeStyle = '#ffffff55';
    c.lineWidth = 1;
    c.strokeRect(x + 0.5, y + 0.5, W - 1, H - 1);
    c.textAlign = 'left';
    c.font = `700 26px ${F}`;
    c.fillStyle = col;
    c.fillText(Math.round(FP.fps) + ' FPS', x + 10, y + 30);
    c.font = '600 12.5px "Barlow Semi Condensed",system-ui,sans-serif';
    c.fillStyle = '#e6efff';
    c.fillText(`${FP.ms.toFixed(1)} ms · 1 % tief: ${Math.round(FP.low)} FPS`, x + 10, y + 48);
    c.fillText(
      `${FN.grafik.gpu && FN.grafik.ST.gpu ? 'GPU ' + FN.grafik.ST.gpu.toFixed(1) + ' ms · ' : ''}CPU ${FP.cpu.toFixed(1)} ms`,
      x + 10,
      y + 63
    );
    c.fillText(`${FN.grafik.ST.dc} Draw Calls · ${Math.round(FN.grafik.ST.dr / 1000)}k Dreiecke`, x + 10, y + 78);
    c.fillText(`${FN.grafik.w}×${FN.grafik.h} · ${q ? q.n : ''}${FP.auto ? ' (Auto)' : ''}`, x + 10, y + 93);
    const n = Math.min(FP.n, 90), gx = x + 10, gy = y + H - 8, bw = (W - 20) / 90;
    for (let i = 0; i < n; i++) {
      const v = FP.ring[(FP.i - n + i + FP.ring.length) % FP.ring.length], hh = Math.min(14, (v / 50) * 14);
      c.fillStyle = v > 33.4 ? '#ff6a7a' : v > 18 ? '#ffe500' : '#7dffc0';
      c.fillRect(gx + i * bw, gy - hh, Math.max(1, bw - 0.4), hh);
    }
    c.fillStyle = '#ffffff40';
    c.fillRect(gx, gy - (14 * 16.7) / 50, W - 20, 1);
  }
  return { FP, groesse, autoNeu, messen, fpsBox };
})();
