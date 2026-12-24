'use strict';
/* Wofür: online spielen. Die Leitung zum Spielserver auf Justus' PC. Ist der aus, geht alles andere wie gewohnt weiter.
   Bietet: Netz mit Leitung (auf, sag, zu), Uhr des Servers, Spuren der anderen Figuren, Serverstatus, Spitzname,
   Fehlermeldungen und dem Gerüst des Warteraums. Was ein Spiel dort zeigt, gibt es selbst hinein.
   Braucht: gemeinsam/kern.js und gemeinsam/buehne.js. */
const Netz = (() => {
  const ADR = 'https://justus-api.master3307.org';
  // zum Testen: ?server=http://127.0.0.1:8787
  const lokal = /^(127\.0\.0\.1|localhost)$/.test(location.hostname),
    adr = (lokal && new URLSearchParams(location.search).get('server')) || ADR;
  const FARBE = [
    '#ffe500', '#ff5a5f', '#12c2b0', '#ff8a1f', '#b655ff', '#ff6fb5', '#7bd63f', '#e8eef7', '#3d7bff', '#ff4d3d',
    '#28d7ff', '#c98f4f',
  ];
  let w = null, an = {}, uhr = null, puls = 0, frag = 0, tick = 0, stand, lobby = null;

  /* ---------- Leitung ---------- */
  const sag = m => {
    if (w && w.readyState === 1) w.send(JSON.stringify(m));
  };
  function zu() {
    const a = w;
    w = null;
    an = {};
    uhr = null;
    raumZu();
    clearInterval(puls);
    if (a)
      try {
        a.close(1000);
      } catch (e) {}
  }
  /* hallo: erste Nachricht. hoerer: je Nachrichtenart eine Funktion, dazu weg(code), wenn die Leitung abreißt. */
  function auf(hallo, hoerer) {
    zu();
    an = hoerer;
    const s = (w = new WebSocket(adr.replace(/^http/, 'ws') + '/spiel')),
      aus = setTimeout(() => {
        if (s.readyState === 0) s.close();
      }, 9000);
    s.onopen = () => {
      clearTimeout(aus);
      const t = window.Konto && Konto.token();
      sag(t ? [...hallo.slice(0, 3), Konto.name() || hallo[3], ...hallo.slice(4), { t }] : hallo);
      puls = setInterval(() => sag(['.']), 15000);
    };
    s.onmessage = e => {
      if (s !== w) return;
      let m;
      try {
        m = JSON.parse(e.data);
      } catch (_) {
        return;
      }
      if (m[0] === 't') stelle(m[1]);
      const f = an[m[0]];
      if (f) f(...m.slice(1));
    };
    s.onclose = e => {
      clearTimeout(aus);
      if (s !== w) return;
      const f = an.weg;
      zu();
      if (f) f(e.code);
    };
  }
  /* Uhr des Servers nach der schnellsten Nachricht. Andere Figuren zeigen wir 0,12 Sekunden später, dann laufen sie
     flüssig. */
  const jetzt = () => performance.now() / 1000;
  function stelle(T) {
    const o = T - jetzt();
    uhr = uhr === null || Math.abs(o - uhr) > 1 ? o : Math.max(uhr - 0.0002, o);
  }
  const zeit = () => (uhr === null ? 0 : jetzt() + uhr),
    sicht = () => zeit() - 0.12;
  /* Spur einer Figur: Meldungen [Zeit, x, y, Winkel, Höhe, Neigung], die letzten drei dürfen fehlen. folge setzt sie auf
     die Stelle zur Zeit T. */
  function spur(e, z) {
    const l = e.sp || (e.sp = []), a = l[l.length - 1];
    if (a && z[0] - a[0] > 0.25) l.push([z[0] - 0.07, ...a.slice(1)]);
    l.push(z);
    while (l.length > 14) l.shift();
  }
  function folge(e, T) {
    const l = e.sp;
    if (!l) return;
    const [a, b, u] = zwischen(l, T);
    e.x = b ? lerp(a[1], b[1], u) : a[1];
    e.y = b ? lerp(a[2], b[2], u) : a[2];
    if (a.length > 3) e.a = b ? a[3] + (((((b[3] - a[3]) % TAU) + TAU * 1.5) % TAU) - Math.PI) * u : a[3];
    if (a.length > 5) {
      e.z = b ? lerp(a[4], b[4], u) : a[4];
      e.pt = b ? lerp(a[5], b[5], u) : a[5];
    }
  }

  /* ---------- Ist der Server da? ---------- */
  async function frage() {
    clearTimeout(frag);
    if (!$('nzS')) return;
    if (document.hidden) {
      frag = setTimeout(frage, 4000);
      return;
    }
    let d = null;
    try {
      const c = new AbortController(),
        z = setTimeout(() => c.abort(), 6000),
        r = await fetch(adr + '/status', { cache: 'no-store', signal: c.signal });
      clearTimeout(z);
      if (r.ok) d = await r.json();
    } catch (_) {}
    stand = d;
    zeige();
    if ($('nzS')) frag = setTimeout(frage, d ? 15000 : 20000);
  }
  function zeige() {
    // alt: der Server kennt das Spiel noch nicht
    const e = $('nzS');
    if (!e) return;
    const sp = e.dataset.spiel,
      alt = !!stand && !(sp in stand),
      n = (stand && stand[sp]) || 0,
      b = $('menu').querySelector('[data-act=online]');
    if (b) b.disabled = stand === null || alt;
    e.className = 'nzs' + (stand && !alt ? ' an' : stand === null || alt ? ' aus' : '');
    put(
      'nzS',
      alt
        ? 'Der Server ist an, kennt dieses Spiel aber noch nicht. Er braucht erst ein Update.'
        : stand
          ? 'Server ist an, ' + (n ? (n === 1 ? 'einer spielt gerade' : n + ' spielen gerade') : 'noch ist keiner da')
          : stand === null
            ? 'Server ist aus. Er läuft nur, wenn der PC von Justus an ist.'
            : 'Server wird gesucht …'
    );
  }
  /* Knopf und Statuszeile fürs Menü */
  const knopf = spiel => {
    setTimeout(() => {
      zeige();
      frage();
    }, 0);
    return `<div class="nzk"><button class="btn alt" data-act="online">Online spielen</button><p id="nzS" class="nzs" data-spiel="${spiel}" role="status"></p></div>`;
  };

  /* ---------- Name, Verbinden, Fehler ---------- */
  /* Hat ein Spiel mehrere Welten, nennt es seine Knöpfe dafür in wohin */
  function name(spiel, meldung) {
    const k = window.Konto && Konto.token() && Konto.name();
    setMode('menu');
    menu(
      `<div class="box small nz"><h2>Online spielen</h2>${meldung ? `<p class="nzm" role="alert">${esc(meldung)}</p>` : ''}${k ? `<p class="nzh">Du spielst als <b translate="no">${esc(k)}</b>. Deine Runden zählen für dein Konto und die Bestenliste.</p>` : `<label for="nzN">Dein Spitzname</label><input id="nzN" maxlength="14" autocomplete="off" spellcheck="false" enterkeyhint="go" value="${esc(S.name || '')}"><p class="nzh">Alle sehen ihn. Nimm nicht deinen echten Namen. Mit Konto zählen deine Runden auch für die Bestenliste.</p>`}<div class="stack">${ST.g.wohin || '<button class="btn" data-act="nz-los">Verbinden</button>'}<button class="btn alt" data-act="menu">Zurück</button></div></div>`
    );
    const i = $('nzN');
    if (!i) return;
    i.onkeydown = e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        $('menu').querySelector('[data-act=nz-los]').click();
      }
    };
    if (!ST.touch) i.focus({ preventScroll: true });
  }
  const warte = m => {
    setMode('menu');
    menu(
      `<div class="box small nz"><h2>${esc(m)}</h2><div class="stack"><button class="btn alt" data-act="menu">Abbrechen</button></div></div>`
    );
  };
  const GRUND = {
    4000: 'Seite und Server passen gerade nicht zusammen. Lade die Seite neu.',
    4001: 'Du warst lange weg und wurdest abgemeldet.', 4002: 'Gerade ist alles voll. Versuch es gleich noch einmal.',
    4003: 'Der Server kennt dieses Spiel noch nicht. Er braucht erst ein Update.',
    4004: 'Die Koop-Runde ist schon vorbei.', 1008: 'Das waren zu viele Nachrichten auf einmal. Verbinde dich neu.',
  };
  function getrennt(spiel, code) {
    ST.g.leave();
    $('hud').innerHTML = '';
    setMode('menu');
    ST.g.idleInit();
    name(spiel, GRUND[code] || 'Keine Verbindung zum Server. Vielleicht ist der PC von Justus gerade aus.');
  }
  /* Klicks aus den Online-Menüs. los(welt) verbindet das Spiel. */
  function act(spiel, a, el, los) {
    if (a === 'online') name(spiel);
    if (a === 'nz-los') {
      const i = $('nzN');
      if (i) {
        const n = nameSauber(i.value);
        if (!n) {
          i.focus();
          return;
        }
        S.name = n;
        save();
      }
      warte('Verbinde …');
      los(el.dataset.w);
    }
  }

  /* ---------- Warteraum ---------- */
  /* Ein Platz in der Liste. vor und nach: was das Spiel noch dazuschreibt */
  const platz = ({ farbe, name, du, ok, art = '', vor = '', nach = '' }) =>
    `<li class="${ok ? 'ok' : ''}"><i style="background:${farbe}"></i><b translate="no">${esc(name)}</b>${art}${du ? ' (du)' : ''}<span>${vor}${ok ? 'bereit' : 'wartet'}</span>${nach}</li>`;
  /* art: Klasse des Kastens, oben und unten: HTML des Spiels über und unter dem Countdown, an: bin ich bereit?,
     rest: Sekunden bis zum Start oder null, los: Aktion des Knopfes Bereit, raus: Aktion und Text des zweiten Knopfes,
     ruhe: was ohne Countdown dasteht. Der Knopf, auf dem man war, behält den Fokus */
  function raum({ art = '', titel, oben, unten, an, rest, los, raus, ruhe }) {
    const a = document.activeElement,
      d = a && a.dataset,
      fokus = d && d.act && `[data-act="${d.act}"]${d.t ? `[data-t="${d.t}"]` : ''}`;
    lobby = { bis: rest === null ? null : jetzt() + rest, ruhe };
    if (ST.mode !== 'menu') setMode('menu');
    menu(
      `<div class="box small nz raum${art}"><h2>${titel}</h2>${oben}<p id="nzT" class="nzm" role="status"></p>${unten}<div class="stack row"><button class="btn" data-act="${los}" data-an="${an ? 0 : 1}">${an ? 'Moment noch' : 'Bereit'}</button><button class="btn alt" data-act="${raus[0]}">${raus[1]}</button></div></div>`
    );
    const f = fokus && $('menu').querySelector(fokus);
    if (f) f.focus({ preventScroll: true });
    zaehle();
  }
  function zaehle() {
    clearTimeout(tick);
    if (!lobby || !$('nzT')) return;
    put('nzT', lobby.bis === null ? lobby.ruhe : `Start in ${Math.max(0, Math.ceil(lobby.bis - jetzt()))} s`);
    tick = setTimeout(zaehle, 200);
  }
  function raumZu() {
    clearTimeout(tick);
    lobby = null;
  }

  return {
    FARBE, adr, auf, zu, sag, warte, name, knopf, act, getrennt, platz, raum, raumZu, zeit, sicht, spur, folge,
  };
})();
