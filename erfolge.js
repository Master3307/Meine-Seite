'use strict';
/* Erfolge, Summen und Bestenlisten für alle drei Spiele.
   Dieselbe Datei läuft auf der Seite und auf dem Spielserver, damit beide gleich zählen. */
const ERFOLGE = (() => {
  const SPIEL = { bf: 'Battlefront 2', fn: 'Fortnite', mc: 'Minecraft' }, STUFE = ['', 'Leicht', 'Mittel', 'Schwer'];
  const zahl = (v, a, b) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, Math.round(v))) : a);
  const add = (s, k, v) => {
      s[k] = (s[k] || 0) + v;
    },
    max = (s, k, v) => {
      s[k] = Math.max(s[k] || 0, v);
    },
    min = (s, k, v) => {
      if (v > 0) s[k] = s[k] ? Math.min(s[k], v) : v;
    };
  /* Sammelt Verschiedenes: k+'M' merkt sich als Bits, was schon dabei war, k zählt sie */
  const bits = v => {
      let n = 0;
      for (; v; v &= v - 1) n++;
      return n;
    },
    sammle = (s, k, m) => {
      if (m) s[k] = bits((s[k + 'M'] = (s[k + 'M'] || 0) | m));
    };

  /* Der Tag in Deutschland, von Hand gerechnet, damit Seite und Server gleich zählen. Sommerzeit gilt vom letzten
     Sonntag im März
     bis zum letzten Sonntag im Oktober, jeweils ab 1 Uhr Weltzeit. Tage als Zahl: Tage seit dem 1. Januar 1970. */
  const TAG = 864e5;
  function sommer(ms) {
    const y = new Date(ms).getUTCFullYear(),
      ls = m => {
        const t = Date.UTC(y, m + 1, 0, 1);
        return t - new Date(t).getUTCDay() * TAG;
      };
    return ms >= ls(2) && ms < ls(9);
  }
  const off = ms => (sommer(ms) ? 72e5 : 36e5),
    tag = ms => new Date(ms + off(ms)).toISOString().slice(0, 10);
  const nr = d => {
    if (typeof d !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return 0;
    const v = Date.parse(d);
    return Number.isFinite(v) ? Math.round(v / TAG) : 0;
  };
  /* Wann der Tag d endet (0 Uhr danach), und wie lange es von ms bis 0 Uhr ist */
  const bis = d => {
      const u = Date.parse(d) + TAG;
      return u - off(u - 72e5);
    },
    rest = ms => bis(tag(ms)) - ms;
  /* Liegen zwischen den Tagen a und b nur Ruhetage? frei: Menge der Ruhetage (Tage, an denen der Server kaum lief) */
  const luecke = (a, b, f) => {
    for (let d = a + 1; d < b; d++) if (!(f && f.has(d))) return false;
    return true;
  };
  /* Serie, wie sie heute gilt: noch offen, wenn sie gestern (oder vor lauter Ruhetagen) zuletzt gewachsen ist */
  const wirksam = (s, c) =>
    !s.serieTag ? 0 : s.serieTag >= c.heute - 1 || luecke(s.serieTag, c.heute, c.frei) ? s.serie || 0 : 0;

  /* Je Spiel: welche Werte eine Runde hat (mit Obergrenzen), wie sie in die Summen eingeht,
     was für die Bestenliste zählt und welche Erfolge es gibt.
     pruefe(r,sek): nimmt nur Werte an, die in sek Sekunden echter Zeit überhaupt möglich sind. */
  const SPIELE = {
    bf: {
      /* c gibt es nur auf dem Server: tag (Tag des Rundenscheins), jetzt (Uhr des Servers), grenze(tag) (was an dem Tag
         höchstens geht), koop (Runde im Koop, vom Server gezählt).
         Ohne c (im Browser) glaubt die Seite sich selbst. Ein Tages-Einsatz, der eine Prüfung nicht besteht, zählt als
         normale Runde. */
      pruefe(r, sek, c) {
        const zeit = zahl(r.zeit, 0, 7200);
        if (zeit < 5 || zeit > sek + 15) return null;
        const lv = zahl(r.lv, 0, 2), m = [1, 1.5, 2][lv];
        const x = {
          zeit, lv, welle: zahl(r.welle, 1, 250), punkte: zahl(r.punkte, 0, 2e7),
          abschuesse: zahl(r.abschuesse, 0, 40000), schuesse: zahl(r.schuesse, 0, 400000),
          treffer: zahl(r.treffer, 0, 400000), traeger: zahl(r.traeger, 0, 30), kreuzer: zahl(r.kreuzer, 0, 30),
          rail: zahl(r.rail, 0, 60), kapseln: zahl(r.kapseln, 0, 5000), unb: zahl(r.unb, 0, 250),
          gatling: r.gatling ? 1 : 0, koop: (c ? c.koop : r.koop) ? 1 : 0, tages: 0, fertig: 0,
          koenigin: zahl(r.koenigin, 0, 30), festung: zahl(r.festung, 0, 30),
          karte: Number.isInteger(r.karte) ? zahl(r.karte, 0, 5) : -1, fa: zahl(r.fa, 0, 5),
        };
        /* Nur für Erfolge: Zu große Werte werden gekappt, die Runde zählt trotzdem. */
        Object.assign(x, {
          kat: zahl(r.kat, 0, x.welle), ass: zahl(r.ass, 0, x.abschuesse), stoerS: zahl(r.stoerS, 0, zeit),
          faN: zahl(r.faN, 0, zeit / 5 + 2), faK: zahl(r.faK, 0, Math.min(70, x.abschuesse)),
          kombos: zahl(r.kombos, 0, Math.min(8, x.welle - 1)),
        });
        for (const k of ['schwarm', 'koloss', 'mine']) x[k] = zahl(r[k], 0, x.abschuesse);
        x.katM = zahl(r.katM, 0, 2047);
        if (bits(x.katM) > x.kat) x.katM = 0;
        if (
          x.welle > zeit / 5 + 2 ||
          x.abschuesse > zeit * 8 + 20 ||
          x.punkte > zeit * 1300 * m + 10000 ||
          x.schuesse > zeit * 45 + 200 ||
          x.treffer > x.schuesse ||
          x.traeger + x.koenigin > Math.floor((x.welle + 5) / 10) + 1 ||
          x.kreuzer + x.festung > Math.floor(x.welle / 10) + 1 ||
          x.kapseln > x.abschuesse + 5 ||
          x.unb > x.welle ||
          x.rail > x.abschuesse + 5
        )
          return null;
        const t = typeof r.tag === 'string' && nr(r.tag) ? r.tag : null, fe = r.fertig && x.welle === 10 ? 1 : 0;
        if (r.tages && t && lv === 1 && x.welle <= 10 && !x.koop) {
          let ok = true;
          if (c) {
            ok = c.tag === t && c.jetzt <= bis(t) + 18e5;
            if (ok && c.grenze) {
              const G = c.grenze(t);
              ok = !!G && x.zeit >= G.Z[fe ? 11 : x.welle] && x.punkte <= G.P[x.welle] + 5 * x.treffer;
            }
          }
          if (ok) {
            x.tages = 1;
            x.tag = t;
            x.fertig = fe;
          }
        }
        return x;
      },
      /* c.frei: Ruhetage des Servers, die eine Serie nicht beenden (nur auf dem Server bekannt) */
      summe(s, r, c) {
        // ältere Konten kannten nur Träger
        if (s.bosse === undefined && s.traeger) s.bosse = s.traeger + (s.kreuzer || 0);
        add(s, 'runden', 1);
        add(s, 'zeit', r.zeit);
        if (r.koop) {
          add(s, 'koop', 1);
          max(s, 'koopWelle', r.welle);
          max(s, 'koopPunkte', r.punkte);
        } else {
          max(s, 'punkte', r.punkte);
          max(s, 'welle', r.welle);
          if (r.lv === 2) max(s, 'welleElite', r.welle);
        }
        add(s, 'abschuesse', r.abschuesse);
        add(s, 'schuesse', r.schuesse);
        add(s, 'treffer', r.treffer);
        add(s, 'traeger', r.traeger || 0);
        add(s, 'kreuzer', r.kreuzer || 0);
        add(s, 'bosse', (r.traeger || 0) + (r.kreuzer || 0) + (r.koenigin || 0) + (r.festung || 0));
        max(s, 'rail', r.rail || 0);
        add(s, 'kapseln', r.kapseln || 0);
        add(s, 'unberuehrt', r.unb || 0);
        max(s, 'unberuehrtRunde', r.unb || 0);
        if (r.gatling) add(s, 'gatling', 1);
        if (r.karte >= 0) {
          sammle(s, 'karten', 1 << r.karte);
          if (r.welle >= 8) sammle(s, 'karten8', 1 << r.karte);
        }
        if (r.faN && r.welle >= 5) sammle(s, 'faArten', 1 << r.fa);
        sammle(s, 'katArten', r.katM || 0);
        sammle(s, 'bossArten', (r.traeger ? 1 : 0) | (r.kreuzer ? 2 : 0) | (r.koenigin ? 4 : 0) | (r.festung ? 8 : 0));
        max(s, 'kraftK', r.faK || 0);
        max(s, 'kombos', r.kombos || 0);
        for (const [k, q] of [
          ['kat', 'kat'], ['kraft', 'faN'], ['asse', 'ass'], ['scharf', 'stoerS'], ['koenigin', 'koenigin'],
          ['festung', 'festung'], ['schwarm', 'schwarm'], ['koloss', 'koloss'], ['minen', 'mine'],
        ])
          add(s, k, r[q] || 0);
        if (r.tages) {
          const d = nr(r.tag);
          if (!d) return;
          add(s, 'tages', 1);
          if (r.fertig) {
            add(s, 'tagesFertig', 1);
            if (d > (s.tagF || 0)) s.tagF = d;
          }
          if (!s.tagD || d > s.tagD) {
            s.tagD = d;
            s.tagP = r.punkte;
          } else if (d === s.tagD) max(s, 'tagP', r.punkte);
          if (r.welle >= 2 && (!s.serieTag || d > s.serieTag)) {
            s.serie = s.serieTag && luecke(s.serieTag, d, c && c.frei) ? (s.serie || 0) + 1 : 1;
            s.serieTag = d;
            max(s, 'serieMax', s.serie);
          }
        }
      },
      zeige: [
        ['runden', 'Runden'], ['punkte', 'Beste Punktzahl'], ['welle', 'Weiteste Welle'], ['abschuesse', 'Abschüsse'],
        ['bosse', 'Bosse zerstört'], ['serie', 'Tages-Serie'], ['koop', 'Koop-Runden'], ['quote', 'Trefferquote'],
      ],
      rang: [
        ['heute', 'Tages-Einsatz'], ['punkte', 'Beste Punktzahl'], ['welle', 'Weiteste Welle'],
        ['abschuesse', 'Abschüsse'], ['serie', 'Tages-Serie'],
      ],
      liste: [
        ['b1', 'Erster Einsatz', 'Spiel eine Runde „Stellung halten“.', 1, ['runden', 1]],
        ['b2', 'Warmgeschossen', 'Schaffe 50 Abschüsse.', 1, ['abschuesse', 50]],
        ['b3', 'Fünf Wellen', 'Erreiche Welle 5.', 1, ['welle', 5]],
        ['b4', 'Tausender', 'Hol 1.000 Punkte in einer Runde.', 1, ['punkte', 1000]],
        ['b5', 'Trägerjäger', 'Zerstöre einen Träger.', 2, ['traeger', 1]],
        ['b6', 'Zehn Wellen', 'Erreiche Welle 10.', 2, ['welle', 10]],
        [
          'b7',
          'Ruhige Hand',
          'Triff in einer Runde mit mindestens 100 Schüssen 70 % oder mehr.',
          2,
          null,
          r => r && r.schuesse >= 100 && r.treffer / r.schuesse >= 0.7,
        ],
        ['b8', 'Zehntausend', 'Hol 10.000 Punkte in einer Runde.', 2, ['punkte', 10000]],
        ['b9', 'Stammgast', 'Spiel 25 Runden.', 2, ['runden', 25]],
        ['b10', 'Fünfhundert', 'Schaffe 500 Abschüsse.', 2, ['abschuesse', 500]],
        ['b11', 'Flottenschreck', 'Zerstöre 10 Bosse.', 3, ['bosse', 10]],
        ['b12', 'Zwanzig Wellen', 'Erreiche Welle 20.', 3, ['welle', 20]],
        ['b13', 'Elite-Verteidigung', 'Erreiche Welle 10 auf der Stufe Elite.', 3, ['welleElite', 10]],
        ['b14', 'Rekordjagd', 'Hol 50.000 Punkte in einer Runde.', 3, ['punkte', 50000]],
        ['b15', 'Dauerfeuer', 'Schaffe 2.500 Abschüsse.', 3, ['abschuesse', 2500]],
        ['b16', 'Tagesdienst', 'Spiel einen Tages-Einsatz.', 1, ['tages', 1]],
        ['b17', 'Unberührt', 'Überstehe eine Welle ohne Treffer am Schild.', 1, ['unberuehrt', 1]],
        ['b18', 'Sammler', 'Sammle 10 Kapseln.', 1, ['kapseln', 10]],
        ['b19', 'Gemeinsam stark', 'Spiel eine Runde im Koop.', 1, ['koop', 1]],
        ['b20', 'Drei Tage am Stück', 'Bring deine Tages-Serie auf 3 Tage.', 2, ['serieMax', 3]],
        ['b21', 'Tagesziel', 'Halte alle 10 Wellen eines Tages-Einsatzes.', 2, ['tagesFertig', 1]],
        ['b22', 'Durchschlag', 'Triff mit einem Railgun-Schuss 3 Gegner.', 2, ['rail', 3]],
        ['b23', 'Kreuzerknacker', 'Zerstöre einen Schlachtkreuzer.', 2, ['kreuzer', 1]],
        ['b24', 'Gatling', 'Bau dir die Gatling.', 2, ['gatling', 1]],
        ['b25', 'Eingespielt', 'Erreiche im Koop Welle 10.', 2, ['koopWelle', 10]],
        ['b26', 'Eine Woche Dienst', 'Bring deine Tages-Serie auf 7 Tage.', 3, ['serieMax', 7]],
        ['b27', 'Unantastbar', 'Überstehe 8 Wellen einer Runde ohne Treffer am Schild.', 3, ['unberuehrtRunde', 8]],
        ['b28', 'Kartenkunde', 'Spiel auf 3 verschiedenen Karten.', 1, ['karten', 3]],
        ['b29', 'Naturgewalt', 'Überstehe eine Katastrophe.', 1, ['kat', 1]],
        ['b30', 'Knopfdruck', 'Setz deine Fähigkeit 10 Mal ein.', 1, ['kraft', 10]],
        ['b31', 'Ass im Visier', 'Schieß ein Ass ab.', 1, ['asse', 1]],
        ['b32', 'Weltenbummler', 'Spiel auf allen 6 Karten.', 2, ['karten', 6]],
        ['b33', 'Wetterfest', 'Überstehe 25 Katastrophen.', 2, ['kat', 25]],
        ['b34', 'Fünf mit einem Schlag', 'Hol mit einem Einsatz deiner Fähigkeit 5 Drohnen runter.', 2, ['kraftK', 5]],
        ['b35', 'Vielseitig', 'Erreiche mit jeder der 6 Fähigkeiten Welle 5.', 2, ['faArten', 6]],
        ['b36', 'Thronsturz', 'Zerstöre eine Schwarmkönigin.', 2, ['koenigin', 1]],
        ['b37', 'Sternenfall', 'Zerstöre eine Sternfestung.', 2, ['festung', 1]],
        ['b38', 'Kammerjäger', 'Schieß 200 Schwarmdrohnen ab.', 2, ['schwarm', 200]],
        ['b39', 'Harte Schale', 'Zerstöre 10 Kolosse.', 2, ['koloss', 10]],
        ['b40', 'Schneller am Abzug', 'Triff 5 Scharfschützen, während sie zielen.', 2, ['scharf', 5]],
        ['b41', 'Minenräumer', 'Zerstöre 50 Minen.', 2, ['minen', 50]],
        ['b42', 'Eingeschworen', 'Spiel 10 Runden im Koop.', 2, ['koop', 10]],
        ['b43', 'Tüftler', 'Bau in einer Runde 2 Kombos.', 2, ['kombos', 2]],
        ['b44', 'Alles überstanden', 'Überstehe alle 11 Arten von Katastrophen.', 3, ['katArten', 11]],
        ['b45', 'Fliegerass', 'Schieß 50 Asse ab.', 3, ['asse', 50]],
        ['b46', 'Großwildjagd', 'Zerstöre alle vier Arten von Bossen.', 3, ['bossArten', 4]],
        ['b47', 'Kehraus', 'Hol mit einem Einsatz deiner Fähigkeit 10 Drohnen runter.', 3, ['kraftK', 10]],
        ['b48', 'Überall zu Hause', 'Erreiche auf jeder der 6 Karten Welle 8.', 3, ['karten8', 6]],
        ['b49', 'Dreißig Wellen', 'Erreiche Welle 30.', 3, ['welle', 30]],
        ['b50', 'Viertelmillion', 'Hol 250.000 Punkte in einer Runde.', 3, ['punkte', 250000]],
        ['b51', 'Unzertrennlich', 'Erreiche im Koop Welle 15.', 3, ['koopWelle', 15]],
        ['b52', 'Elite der Elite', 'Erreiche Welle 15 auf der Stufe Elite.', 3, ['welleElite', 15]],
        ['b53', 'Legende', 'Schaffe 10.000 Abschüsse.', 3, ['abschuesse', 10000]],
      ],
    },
    fn: {
      pruefe(r, sek) {
        const zeit = zahl(r.zeit, 0, 1800);
        if (zeit < 5 || zeit > sek + 15) return null;
        const m = zahl(r.m, 1, 4),
          von = zahl(r.von, 2, 48),
          x = {
            zeit, m, von, platz: zahl(r.platz, 1, von), lv: zahl(r.lv, 0, 2), k: zahl(r.k, 0, 47),
            dmg: zahl(r.dmg, 0, 60000), boss: r.boss ? 1 : 0, truhen: zahl(r.truhen, 0, 140),
            hilfen: zahl(r.hilfen, 0, 200),
          };
        if (
          x.k > zeit / 2.5 + 3 ||
          x.dmg > x.k * 260 + (x.boss ? 15000 : 4000) ||
          x.dmg > zeit * 220 + 300 ||
          x.truhen > zeit / 1.2 + 3 ||
          x.hilfen > zeit / 4 + 1 ||
          (m === 1 && x.hilfen)
        )
          return null;
        return x;
      },
      summe(s, r) {
        add(s, 'runden', 1);
        add(s, 'zeit', r.zeit);
        add(s, 'kills', r.k);
        add(s, 'schaden', r.dmg);
        add(s, 'truhen', r.truhen);
        add(s, 'hilfen', r.hilfen);
        add(s, 'bosse', r.boss);
        max(s, 'killsRunde', r.k);
        max(s, 'schadenRunde', r.dmg);
        min(s, 'bester', r.platz);
        if (r.platz <= 10) add(s, 'top10', 1);
        if (r.platz === 1) {
          add(s, 'siege', 1);
          add(s, 'sieg' + r.m, 1);
          if (r.lv === 2) add(s, 'siegeHart', 1);
          if (r.on) add(s, 'siegeOnline', 1);
        }
        if (r.on) add(s, 'online', 1);
      },
      zeige: [
        ['runden', 'Runden'], ['siege', 'Siege'], ['kills', 'Kills'], ['bester', 'Bester Platz'],
        ['schaden', 'Schaden'], ['bosse', 'RxttenKoenig besiegt'],
      ],
      rang: [['siege', 'Siege'], ['kills', 'Kills'], ['schaden', 'Schaden']],
      liste: [
        ['f1', 'Gelandet', 'Spiel eine Runde „Letzte Insel“.', 1, ['runden', 1]],
        ['f2', 'Erster Kill', 'Schalte einen Gegner aus.', 1, ['kills', 1]],
        ['f3', 'Top 10', 'Lande unter den besten 10.', 1, ['top10', 1]],
        ['f4', 'Schatzsucher', 'Öffne 25 Truhen.', 1, ['truhen', 25]],
        ['f5', 'Sieg!', 'Gewinne eine Runde.', 2, ['siege', 1]],
        ['f6', 'Teamgeist', 'Hilf Teammitgliedern 10 Mal wieder auf.', 2, ['hilfen', 10]],
        ['f7', 'Fünf auf einen Streich', 'Schaffe 5 Kills in einer Runde.', 2, ['killsRunde', 5]],
        ['f8', 'Hundert Kills', 'Schaffe 100 Kills.', 2, ['kills', 100]],
        ['f9', 'Squad-Sieg', 'Gewinne eine Runde im Squad.', 2, ['sieg4', 1]],
        ['f10', 'Stammgast', 'Spiel 25 Runden.', 2, ['runden', 25]],
        ['f11', 'Allein gegen alle', 'Gewinne eine Runde im Solo-Modus.', 3, ['sieg1', 1]],
        ['f12', 'Königsmörder', 'Besiege RxttenKoenig.', 3, ['bosse', 1]],
        ['f13', 'Zehn auf einen Streich', 'Schaffe 10 Kills in einer Runde.', 3, ['killsRunde', 10]],
        ['f14', 'Knallhart gewonnen', 'Gewinne auf der Stufe Knallhart.', 3, ['siegeHart', 1]],
        ['f15', 'Seriensieger', 'Gewinne 10 Runden.', 3, ['siege', 10]],
        ['f16', 'Online-Champion', 'Gewinne eine Online-Runde.', 3, ['siegeOnline', 1]],
      ],
    },
    mc: {
      /* 20 Blöcke in der Sekunde: so schnell gräbt eine Netheritschaufel mit Effizienz V durch Erde. Mit Glück gibt ein
         Erz bis zu vier Stück. */
      pruefe(r, sek) {
        const zeit = zahl(r.zeit, 0, 7200);
        if (zeit < 3 || zeit > sek + 15) return null;
        const x = {
          zeit, kreativ: r.kreativ ? 1 : 0, abgebaut: zahl(r.abgebaut, 0, 40000), gebaut: zahl(r.gebaut, 0, 40000),
          holz: zahl(r.holz, 0, 5000), kohle: zahl(r.kohle, 0, 5000), eisen: zahl(r.eisen, 0, 3000),
          kristall: zahl(r.kristall, 0, 400), schleim: zahl(r.schleim, 0, 3000), tiefe: zahl(r.tiefe, 0, 265),
          ziele: zahl(r.ziele, 0, 22), fertig: zahl(r.fertig, 0, 1e6),
          diamant: zahl(r.diamant, 0, 1000), besiegt: zahl(r.besiegt, 0, 5000), tiere: zahl(r.tiere, 0, 2147483647),
          waechter: zahl(r.waechter, 0, 20), truhen: zahl(r.truhen, 0, 400), weg: zahl(r.weg, 0, 1e5),
          bio: zahl(r.bio, 0, 2147483647), arten: zahl(r.arten, 0, 900), werk: zahl(r.werk, 0, 1e5),
          ernte: zahl(r.ernte, 0, 5000), tiere2: zahl(r.tiere2, 0, 2147483647), bio2: zahl(r.bio2, 0, 2147483647),
        };
        if (
          x.abgebaut > zeit * 20 + 60 ||
          x.gebaut > zeit * 10 + 50 ||
          x.holz + x.kohle + x.eisen + x.kristall + x.diamant > x.abgebaut * 4 + x.schleim + x.truhen * 12 + 10 ||
          x.kristall > zeit / 8 + 6 ||
          x.diamant > zeit / 3 + 12 ||
          x.besiegt > zeit * 2 + 10 ||
          (x.schleim > x.besiegt && x.besiegt > 0) ||
          x.waechter > zeit / 20 + 1 ||
          bits(x.tiere) + bits(x.tiere2) > zeit / 1.5 + 4 ||
          x.truhen > zeit / 6 + 3 ||
          x.weg > zeit * 12 + 80 ||
          bits(x.bio) + bits(x.bio2) > zeit / 4 + 4 ||
          x.werk > zeit * 70 + 300 ||
          x.ernte > x.abgebaut ||
          x.schleim > zeit / 2 + 3 ||
          (x.fertig && x.fertig < 150)
        )
          return null;
        if (x.kreativ) return { zeit, kreativ: 1, gebaut: x.gebaut };
        return x;
      },
      summe(s, r) {
        add(s, 'zeit', r.zeit);
        add(s, 'sitzungen', 1);
        if (r.kreativ) {
          add(s, 'gebautKreativ', r.gebaut);
          return;
        }
        add(s, 'abgebaut', r.abgebaut);
        add(s, 'gebaut', r.gebaut);
        add(s, 'holz', r.holz);
        add(s, 'kohle', r.kohle);
        add(s, 'eisen', r.eisen);
        add(s, 'kristall', r.kristall);
        add(s, 'schleim', r.schleim);
        max(s, 'tiefe', r.tiefe);
        add(s, 'ziele', r.ziele);
        // ab der 31. Art zählt eine zweite Zahl
        for (const k of ['diamant', 'besiegt', 'waechter', 'truhen', 'weg', 'werk', 'ernte']) if (r[k]) add(s, k, r[k]);
        if (r.arten) max(s, 'arten', r.arten);
        for (const [k, q] of [['tierArten', 'tiere'], ['biome', 'bio']]) {
          sammle(s, k, r[q] || 0);
          sammle(s, k + '2', r[q + '2'] || 0);
          if (s[k + '2']) s[k] = bits(s[k + 'M']) + s[k + '2'];
        }
        if (r.fertig) {
          add(s, 'fertig', 1);
          min(s, 'bestzeit', r.fertig);
        }
        if (r.online) add(s, 'onlineAbgebaut', r.abgebaut);
      },
      zeige: [
        ['abgebaut', 'Blöcke abgebaut'], ['gebaut', 'Blöcke gesetzt'], ['tiefe', 'Tiefster Punkt'],
        ['kristall', 'Kristalle'], ['diamant', 'Diamanten'], ['besiegt', 'Monster besiegt'], ['biome', 'Landschaften'],
        ['weg', 'Blöcke gelaufen'], ['bestzeit', 'Bestzeit bis zu den Kristallen'],
      ],
      rang: [
        ['bestzeit', 'Bestzeit bis zu den Kristallen', 1], ['abgebaut', 'Blöcke abgebaut'], ['kristall', 'Kristalle'],
      ],
      liste: [
        ['m1', 'Holzfäller', 'Sammle 20 Stämme.', 1, ['holz', 20]],
        ['m2', 'Erste Schicht', 'Baue 100 Blöcke ab.', 1, ['abgebaut', 100]],
        ['m3', 'Häuslebauer', 'Setze 100 Blöcke.', 1, ['gebaut', 100]],
        ['m4', 'Es werde Licht', 'Sammle 10 Kohle.', 1, ['kohle', 10]],
        ['m5', 'Eisenzeit', 'Finde 10 Eisen.', 2, ['eisen', 10]],
        ['m6', 'Tiefgang', 'Grab dich 25 Blöcke tief.', 2, ['tiefe', 25]],
        ['m7', 'Kristallklar', 'Finde einen Kristall.', 2, ['kristall', 1]],
        ['m8', 'Schleimbekämpfer', 'Besiege 10 Schleimwürfel.', 2, ['schleim', 10]],
        ['m9', 'Zusammen graben', 'Baue online 100 Blöcke ab.', 2, ['onlineAbgebaut', 100]],
        ['m10', 'Drei Kristalle', 'Finde in einer Welt drei Kristalle.', 3, ['fertig', 1]],
        [
          'm11',
          'Schnell unten',
          'Finde drei Kristalle in unter 20 Minuten.',
          3,
          null,
          (r, s) => s.bestzeit > 0 && s.bestzeit <= 1200,
        ],
        ['m12', 'Bergwerk', 'Baue 2.000 Blöcke ab.', 3, ['abgebaut', 2000]],
        ['m13', 'Architekt', 'Setze 1.000 Blöcke.', 3, ['gebaut', 1000]],
        ['m14', 'Schatzkammer', 'Sammle 25 Kristalle.', 3, ['kristall', 25]],
        ['m15', 'Im Schiefer', 'Grab dich 40 Blöcke tief.', 3, ['tiefe', 40]],
        ['m16', 'Schleimjäger', 'Besiege 100 Schleimwürfel.', 3, ['schleim', 100]],
        ['m17', 'Spaziergang', 'Lauf 1.000 Blöcke weit.', 1, ['weg', 1000]],
        ['m18', 'Neugierig', 'Entdecke 3 Landschaften.', 1, ['biome', 3]],
        ['m19', 'Selbst gemacht', 'Stell 25 Mal etwas her.', 1, ['werk', 25]],
        ['m20', 'Erntezeit', 'Ernte 10 reifen Weizen.', 1, ['ernte', 10]],
        ['m21', 'Erste Nacht', 'Besiege 5 Monster.', 1, ['besiegt', 5]],
        ['m22', 'Schatzfund', 'Öffne eine Schatztruhe.', 1, ['truhen', 1]],
        [
          'm23', 'Sammeln macht Spaß', 'Hab in einer Welt 30 verschiedene Dinge gefunden oder gebaut.', 1,
          ['arten', 30],
        ],
        ['m24', 'Ziel für Ziel', 'Schaff 5 Ziele.', 1, ['ziele', 5]],
        ['m25', 'Kreativer Kopf', 'Setze im Kreativmodus 100 Blöcke.', 1, ['gebautKreativ', 100]],
        ['m26', 'Kohlenkeller', 'Sammle 64 Kohle.', 1, ['kohle', 64]],
        ['m27', 'Fernwanderung', 'Lauf 10.000 Blöcke weit.', 2, ['weg', 10000]],
        ['m28', 'Reiselust', 'Entdecke 10 Landschaften.', 2, ['biome', 10]],
        ['m29', 'Werkstatt', 'Stell 250 Mal etwas her.', 2, ['werk', 250]],
        ['m30', 'Bauernhof', 'Ernte 100 reifen Weizen.', 2, ['ernte', 100]],
        ['m31', 'Monsterjagd', 'Besiege 50 Monster.', 2, ['besiegt', 50]],
        ['m32', 'Grabräuber', 'Öffne 10 Schatztruhen.', 2, ['truhen', 10]],
        ['m33', 'Tierkunde', 'Besiege 10 verschiedene Tiere und Monster.', 2, ['tierArten', 10]],
        ['m34', 'Wunderkammer', 'Hab in einer Welt 100 verschiedene Dinge gefunden oder gebaut.', 2, ['arten', 100]],
        ['m35', 'Diamanten!', 'Finde einen Diamanten.', 2, ['diamant', 1]],
        [
          'm36',
          'Ssssss',
          'Besiege einen Creeper, bevor er hochgeht.',
          2,
          null,
          (r, s) => (s.tierArtenM & (1 << 23)) !== 0,
        ],
        [
          'm37',
          'Schau mir in die Augen',
          'Besiege einen Enderman.',
          2,
          null,
          (r, s) => (s.tierArtenM & (1 << 18)) !== 0,
        ],
        ['m38', 'Unter Tage', 'Grab dich 80 Blöcke tief.', 2, ['tiefe', 80]],
        ['m39', 'Kahlschlag', 'Sammle 500 Stämme.', 2, ['holz', 500]],
        ['m40', 'Eisenhütte', 'Finde 100 Eisen.', 2, ['eisen', 100]],
        ['m41', 'Traumhaus', 'Setze im Kreativmodus 1.000 Blöcke.', 2, ['gebautKreativ', 1000]],
        ['m42', 'Bautrupp', 'Baue online 2.000 Blöcke ab.', 3, ['onlineAbgebaut', 2000]],
        ['m43', 'Heiß hier', 'Betritt die Unterwelt.', 3, null, (r, s) => (s.biomeM & (1 << 20)) !== 0],
        [
          'm44',
          'Feuerfest',
          'Besiege Magmawürfel, Lohe, Ghast und Witherskelett.',
          3,
          null,
          (r, s) => ((s.tierArtenM >> 26) & 15) === 15,
        ],
        ['m45', 'Der Wächter', 'Besiege den Wächter.', 3, ['waechter', 1]],
        ['m46', 'Altarmeister', 'Besiege den Wächter 5 Mal.', 3, ['waechter', 5]],
        ['m47', 'Weltreise', 'Entdecke 20 Landschaften.', 3, ['biome', 20]],
        ['m48', 'Marathon', 'Lauf 42.195 Blöcke weit.', 3, ['weg', 42195]],
        ['m49', 'Nachtwache', 'Besiege 500 Monster.', 3, ['besiegt', 500]],
        ['m50', 'Tierlexikon', 'Besiege 25 verschiedene Tiere und Monster.', 3, ['tierArten', 25]],
        ['m51', 'Diamantenfieber', 'Finde 50 Diamanten.', 3, ['diamant', 50]],
        ['m52', 'Museum', 'Hab in einer Welt 200 verschiedene Dinge gefunden oder gebaut.', 3, ['arten', 200]],
        ['m53', 'Meisterhandwerk', 'Stell 2.000 Mal etwas her.', 3, ['werk', 2000]],
        ['m54', 'Berge versetzen', 'Baue 20.000 Blöcke ab.', 3, ['abgebaut', 20000]],
        ['m55', 'Baumeister', 'Setze 10.000 Blöcke.', 3, ['gebaut', 10000]],
        ['m56', 'Schatzkarte', 'Öffne 50 Schatztruhen.', 3, ['truhen', 50]],
      ],
    },
  };

  /* Neue Erfolge nach einer Runde: Liste der Kennungen, die vorher noch fehlten */
  function neue(spiel, s, r, hat) {
    const L = SPIELE[spiel].liste, n = [];
    for (const [id, , , , z, f] of L) {
      if (hat && hat[id]) continue;
      if (z ? (s[z[0]] || 0) >= z[1] : f && f(r, s)) n.push(id);
    }
    return n;
  }
  /* Fortschritt eines Erfolgs als [jetzt, Ziel], wenn er an einer Summe hängt */
  function stand(spiel, id, s) {
    const e = SPIELE[spiel].liste.find(e => e[0] === id);
    if (!e || !e[4]) return null;
    return [Math.min(s[e[4][0]] || 0, e[4][1]), e[4][1]];
  }
  /* Wert für Bestenliste und Profil; Trefferquote ist ausgerechnet. c: {heute: Tag als Zahl, frei: Ruhetage} für
     Tages-Einsatz und Serie */
  function wert(spiel, k, s, c) {
    if (k === 'quote') return s.schuesse ? Math.round((s.treffer / s.schuesse) * 100) : 0;
    if (spiel === 'bf' && k === 'heute') return c && s.tagD === c.heute ? s.tagP || 0 : 0;
    if (spiel === 'bf' && k === 'serie') return c ? wirksam(s, c) : s.serie || 0;
    return s[k] || 0;
  }
  return { SPIEL, STUFE, SPIELE, neue, stand, wert, tag, nr, bis, rest, luecke };
})();
if (typeof window !== 'undefined') window.ERFOLGE = ERFOLGE;
