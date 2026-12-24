'use strict';
/* „Letzte Insel“ in 3D: Kann dieser Browser 3D, und wenn nicht, woran liegt es und was hilft? */
FN.webgl = (() => {
  // ok: null heißt noch nicht geprüft. ohneGpu: der Prozessor rechnet allein. schief: warum der Start scheiterte
  const GPU = { ok: null, ohneGpu: false, schief: '' };

  /* Gibt es WebGL2? Einmal prüfen, den Test-Kontext gleich wieder freigeben. ohneGpu: es gibt zwar eins, aber der
     Prozessor rechnet es allein, und das ruckelt */
  const probe = (art, o) => {
    try {
      const x = document.createElement('canvas').getContext(art, o);
      if (!x) return false;
      const l = x.getExtension('WEBGL_lose_context');
      if (l) l.loseContext();
      return true;
    } catch (e) {
      return false;
    }
  };
  const ok3 = () => {
    if (GPU.ok === null) {
      GPU.ok = probe('webgl2', { failIfMajorPerformanceCaveat: true });
      if (!GPU.ok) GPU.ok = GPU.ohneGpu = probe('webgl2');
    }
    return GPU.ok;
  };
  /* Warum es hier kein 3D gibt und was dagegen hilft: ein Satz und die Schritte für genau diesen Browser. Der Grund
     kann sein:
     alt (Browser zu alt), karte (nur WebGL 1, also liegt es an Grafikkarte oder Treiber), aus (gesperrt oder
     ausgeschaltet), schief (WebGL2 war da, aber der Start ging schief).
     Nach der Versionsnummer geht es zuerst, denn ein gesperrtes WebGL sieht in manchen Browsern genauso aus wie ein
     fehlendes */
  function warum3() {
    const U = navigator.userAgent || '',
      nr = r => {
        const m = r.exec(U);
        return m ? +m[1] : 0;
      },
      ios = /iPhone|iPad|iPod/.test(U) || (/Macintosh/.test(U) && navigator.maxTouchPoints > 1),
      handy = /Android/.test(U),
      b = ios
        ? 'ios'
        : /Firefox\//.test(U)
          ? 'firefox'
          : /Edg\//.test(U)
            ? 'edge'
            : /Chrome\//.test(U)
              ? 'chrome'
              : /Safari\//.test(U)
                ? 'safari'
                : '',
      v =
        {
          ios: nr(/ OS (\d+)_/) || nr(/Version\/(\d+)/), firefox: nr(/Firefox\/(\d+)/), edge: nr(/Chrome\/(\d+)/),
          chrome: nr(/Chrome\/(\d+)/), safari: nr(/Version\/(\d+)/),
        }[b] || 0,
      ab = { ios: 15, firefox: 51, edge: 56, chrome: 56, safari: 15 }[b],
      neu = 'Schließ den Browser ganz und starte ihn neu.',
      an =
        ios || b === 'safari'
          ? [
              'Ist der Blockierungsmodus an? Er schaltet WebGL ab. Du kannst diese Seite davon ausnehmen oder einfach in 2D spielen.',
              'Sonst mach das neueste Softwareupdate und starte das Gerät neu.',
            ]
          : handy
            ? ['Aktualisiere deinen Browser im Play Store.', neu]
            : [
                b === 'firefox'
                  ? 'Einstellungen → Allgemein → Leistung: Schalte die Hardwarebeschleunigung ein.'
                  : b === 'edge'
                    ? 'Einstellungen → System und Leistung: Schalte die Grafikbeschleunigung ein.'
                    : b === 'chrome'
                      ? 'Einstellungen → System: Schalte „Grafikbeschleunigung verwenden, falls verfügbar“ ein.'
                      : 'Schalte in den Einstellungen die Grafik- oder Hardwarebeschleunigung ein.',
                ...(b === 'firefox' ? ['Hilft das nicht: Öffne about:config und stell webgl.disabled auf false.'] : []),
                neu, 'Auch eine Erweiterung oder strenger Datenschutz kann WebGL sperren.',
              ];
    if (ok3()) return { satz: '3D läuft hier ohne Grafikkarte und wird wohl ruckeln.', an };
    if (GPU.schief)
      return {
        satz: GPU.schief + '.',
        an: [
          'Schließ andere Tabs und Programme, die viel Grafik brauchen.', neu,
          ios || handy ? 'Mach das neueste Systemupdate.' : 'Am PC hilft oft ein neuer Grafiktreiber.',
        ],
      };
    if (v ? v < ab : !window.WebGL2RenderingContext)
      return {
        satz: 'Dein Browser ist zu alt für 3D.',
        an: ios
          ? [
              '3D braucht mindestens iOS oder iPadOS 15, egal in welchem Browser.',
              'Einstellungen → Allgemein → Softwareupdate.',
            ]
          : b === 'safari'
            ? [
                '3D braucht mindestens Safari 15. Das kommt mit dem Softwareupdate in den Systemeinstellungen.',
                'Oder nimm einen aktuellen Chrome oder Firefox.',
              ]
            : [
                handy
                  ? 'Aktualisiere deinen Browser im Play Store.'
                  : 'Aktualisiere deinen Browser oder nimm einen aktuellen Chrome, Edge oder Firefox.', neu,
              ],
      };
    if (probe('webgl'))
      return {
        satz: 'Deine Grafikkarte oder ihr Treiber kann die Technik für 3D nicht (WebGL2).',
        an: [
          ios || handy ? 'Mach das neueste Systemupdate.' : 'Aktualisiere den Grafiktreiber.', neu,
          'Hilft das nicht, ist die Grafik in diesem Gerät zu alt für 3D.',
        ],
      };
    return { satz: '3D ist in diesem Browser gesperrt oder ausgeschaltet (WebGL).', an };
  }
  const rat3 = () => {
    const w = warum3(), geht = ok3();
    return `<div class="f3rat"><p>${w.satz}${geht ? '' : ' In 2D spielst du ganz normal.'}</p><details><summary>${geht ? 'So läuft 3D flüssig' : 'So bekommst du 3D'}</summary><ol>${w.an.map(z => `<li>${z}</li>`).join('')}</ol><button class="btn alt" data-act="f3neu">Seite neu laden</button></details></div>`;
  };
  /* 3D ließ sich nicht starten: für diesen Besuch nur 2D, und beim nächsten Mal startet Fortnite gleich in 2D */
  const NEIN = '3D ließ sich in diesem Browser nicht starten',
    kaputt3 = (t = NEIN) => {
      GPU.ok = false;
      GPU.schief = t;
      S.fn3 = false;
      save();
    };
  return { GPU, ok3, rat3, NEIN, kaputt3 };
})();
