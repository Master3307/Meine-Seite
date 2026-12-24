'use strict';
/* Wofür: ein Browser ohne Bildschirm, gerade genug, damit die ganze Seite unverändert lädt und spielt.
   Bietet: document, Zeichenfläche, WebGL2, Zeitgeber, WebSocket. TEST.spur sammelt, was zu sehen wäre:
   bild (jeder Zeichenbefehl, nur solange TEST.malt an ist) und anzeige (Menüs, Texte, Leisten).
   Braucht: raum/fest.js davor. */
TEST.malt = false;
TEST.spur = { bild: 0, anzeige: 0, klang: 0 };
/* Prüfsumme weiterführen. Die Folge zählt, nicht nur der letzte Stand */
TEST.merke = (art, text) => {
  let h = TEST.spur[art];
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619) >>> 0;
  TEST.spur[art] = Math.imul(h ^ 10, 16777619) >>> 0;
};
TEST.kurz = v => {
  if (typeof v === 'number') return String(Math.round(v * 1000) / 1000 + 0);
  if (ArrayBuffer.isView(v)) return v.constructor.name + Array.from(v, TEST.kurz).join(' ');
  if (v && v.data instanceof Uint8ClampedArray) {
    // Punkt für Punkt gerechnetes Bild
    let h = v.width;
    for (let i = 0; i < v.data.length; i++) h = Math.imul(h ^ v.data[i], 16777619);
    return 'Bild' + h;
  }
  if (v && typeof v === 'object') return Array.isArray(v) ? v.map(TEST.kurz).join(' ') : v.kennung || 'Ding';
  return String(v);
};

var window = globalThis, self = window, devicePixelRatio = 1, scrollY = 0, innerHeight = 600;
{
  const nix = () => {},
    { merke, kurz } = TEST;
  const ruf = (name, a) => {
    if (TEST.malt) merke('bild', name + '(' + a.map(kurz).join() + ')');
  };

  /* ---------- Zeichenflächen ---------- */
  const flaeche = canvas => {
    const verlauf =
      name =>
      (...a) => {
        if (!a.every(Number.isFinite)) throw new TypeError(name + ' mit ungültiger Zahl: ' + a);
        const v = {
          kennung: name + a.map(kurz).join(),
          addColorStop(o, f) {
            v.kennung += o + f;
          },
        };
        return v;
      };
    const eigen = {
      canvas,
      globalAlpha: 1,
      lineWidth: 1,
      font: '',
      fillStyle: '#000000',
      strokeStyle: '#000000',
      measureText: s => ({ width: String(s).length * 9 }),
      createLinearGradient: verlauf('linear'),
      createRadialGradient: verlauf('radial'),
      createPattern: q => ({ kennung: 'Muster' + kurz(q), setTransform: nix }),
      createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
      getImageData: (x, y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
    };
    return new Proxy(eigen, {
      get: (o, k) =>
        k in o
          ? o[k]
          : (o[k] =
              k in CanvasRenderingContext2D.prototype
                ? function (...a) {
                    return CanvasRenderingContext2D.prototype[k].apply(this, a);
                  }
                : (...a) => ruf(k, a)),
      set(o, k, v) {
        if (o[k] !== v) {
          o[k] = v;
          ruf(k, [v]);
        }
        return true;
      },
    });
  };
  /* sprache.js hängt sich hier ein, um Texte im Bild zu übersetzen */
  globalThis.CanvasRenderingContext2D = class {
    fillText(...a) {
      ruf('fillText', a);
    }
    strokeText(...a) {
      ruf('strokeText', a);
    }
    measureText(s) {
      return { width: String(s).length * 9 };
    }
  };

  /* ---------- WebGL2: rechnet nichts, kennt aber die Werte, die ein Shader erwartet ---------- */
  const webgl = () => {
    const nummern = {},
      nr = k => nummern[k] || (nummern[k] = Object.keys(nummern).length + 1);
    const ART = { vec2: 'FLOAT_VEC2', vec3: 'FLOAT_VEC3', vec4: 'FLOAT_VEC4', mat4: 'FLOAT_MAT4', float: 'FLOAT' };
    const werte = p => {
      if (p.werte) return p.werte;
      const m = new Map(), suche = /uniform\s+(?:(?:high|medium|low)p\s+)?(\w+)\s+([^;]+);/g;
      for (const [, art, namen] of p.quellen.join('\n').matchAll(suche))
        for (const n of namen.split(',')) {
          const [, name, zahl] = /(\w+)(?:\[(\d+)\])?/.exec(n);
          m.set(name, { name: name + (zahl ? '[0]' : ''), size: +zahl || 1, type: nr(ART[art] || art) });
        }
      return (p.werte = [...m.values()]);
    };
    const eigen = {
      isContextLost: () => false,
      getExtension: n => (n === 'EXT_color_buffer_float' ? {} : null),
      getParameter: () => 4096,
      getInternalformatParameter: () => new Int32Array([4, 2]),
      createProgram: () => ({ quellen: [] }),
      shaderSource(s, q) {
        s.quelle = q;
        ruf('shaderSource', [q]);
      },
      attachShader(p, s) {
        p.quellen.push(s.quelle);
      },
      getShaderParameter: () => true,
      getProgramParameter: (p, k) => (k === nr('ACTIVE_UNIFORMS') ? werte(p).length : true),
      getActiveUniform: (p, i) => werte(p)[i],
      getUniformLocation: (p, name) => ({ kennung: name }),
      checkFramebufferStatus: () => nr('FRAMEBUFFER_COMPLETE'),
      getShaderInfoLog: () => '',
      getProgramInfoLog: () => '',
    };
    return new Proxy(eigen, {
      get(o, k) {
        if (k in o || typeof k === 'symbol') return o[k];
        if (/^[A-Z]/.test(k)) return (o[k] = nr(k));
        const neu = /^create/.test(k) && (globalThis[k.replace('create', 'WebGL')] || Object);
        return (o[k] = neu ? () => new neu() : (...a) => ruf(k, a));
      },
    });
  };

  /* ---------- Seite ---------- */
  const ZEIGT = new Set(['textContent', 'innerHTML', 'hidden', 'className']);
  const knoten = (id, tag = 'div') => {
    const klassen = new Set(),
      attr = {},
      sag = t => merke('anzeige', id + t),
      malen = {},
      kinder = {};
    const kind = k => kinder[k] || (kinder[k] = knoten(id + '>' + k));
    const e = {
      id,
      tagName: tag.toUpperCase(),
      nodeType: 1,
      dataset: {},
      hidden: false,
      disabled: false,
      value: '',
      textContent: '',
      innerHTML: '',
      children: [],
      childNodes: [],
      attributes: [],
      files: [],
      parentNode: null,
      parentElement: null,
      width: 300,
      height: 150,
      offsetWidth: 140,
      clientWidth: 140,
      clientHeight: 140,
      scrollTop: 0,
      style: new Proxy(
        { setProperty: (k, v) => sag('.' + k + ':' + kurz(v)), getPropertyValue: () => '' },
        {
          set(o, k, v) {
            if (o[k] !== v) {
              o[k] = v;
              sag('.' + k + ':' + v);
            }
            return true;
          },
        }
      ),
      classList: {
        toggle(k, an = !klassen.has(k)) {
          if (an !== klassen.has(k)) {
            sag((an ? '+' : '-') + k);
            klassen[an ? 'add' : 'delete'](k);
          }
          return an;
        },
        add: (...l) => l.forEach(k => e.classList.toggle(k, true)),
        remove: (...l) => l.forEach(k => e.classList.toggle(k, false)),
        contains: k => klassen.has(k),
      },
      getAttribute: k => (attr[k] === undefined ? null : attr[k]),
      hasAttribute: k => k in attr,
      setAttribute(k, v) {
        if (attr[k] !== String(v)) {
          attr[k] = String(v);
          sag('@' + k + '=' + v);
        }
      },
      getContext(art) {
        const machen = { '2d': () => flaeche(q), webgl2: webgl }[art];
        return machen ? malen[art] || (malen[art] = machen()) : null;
      },
      getBoundingClientRect: () => ({ left: 0, top: 0, right: 1000, bottom: 600, width: 1000, height: 600 }),
      get kennung() {
        return tag + e.width + 'x' + e.height;
      },
      get firstElementChild() {
        return kind('erstes');
      },
      get lastElementChild() {
        return kind('letztes');
      },
      get firstChild() {
        return kind('erstes');
      },
      get lastChild() {
        return kind('letztes');
      },
      querySelector: k => (/^img/.test(k) ? null : kind(k)), // Vorschaubilder gibt es hier nicht
      querySelectorAll: () => [],
      closest: () => null,
      contains: () => false,
      insertBefore: nix,
      toDataURL: () => 'data:,',
      matches: () => false,
    };
    for (const k of [
      'addEventListener', 'removeEventListener', 'append', 'appendChild', 'prepend', 'remove', 'focus',
      'blur', 'click', 'select', 'setPointerCapture', 'scrollIntoView', 'normalize', 'removeAttribute', 'play', 'toggleAttribute',
    ])
      e[k] = nix;
    const q = new Proxy(e, {
      set(o, k, v) {
        if (o[k] !== v) {
          o[k] = v;
          if (ZEIGT.has(k)) sag('.' + k + '=' + v);
        }
        return true;
      },
    });
    return q;
  };
  const da = new Map(), seite = knoten('html', 'html');
  globalThis.document = {
    documentElement: seite,
    body: knoten('body', 'body'),
    readyState: 'complete',
    hidden: false,
    activeElement: null,
    pointerLockElement: null,
    nodeType: 9,
    getElementById(id) {
      if (!da.has(id)) {
        const e = knoten(id, /^(cv|fnMap)$/.test(id) ? 'canvas' : 'div');
        e.parentNode = knoten(id + '^');
        da.set(id, e);
      }
      return da.get(id);
    },
    createElement: t => knoten('neu', t),
    querySelector: () => knoten('suche'),
    querySelectorAll: () => [],
    addEventListener: nix,
    exitPointerLock: nix,
  };

  /* ---------- Zeit: TEST.weiter(ms) stellt die Uhr vor und ruft, was fällig ist ---------- */
  let wecker = [],
    nr = 0;
  const stelle = (f, ms, takt) => {
    wecker.push({ nr: ++nr, zeit: TEST.uhr + (+ms || 0), f, takt });
    return nr;
  };
  TEST.weiter = ms => {
    const ende = TEST.uhr + ms;
    for (;;) {
      const w = wecker.filter(q => q.zeit <= ende).sort((a, b) => a.zeit - b.zeit || a.nr - b.nr)[0];
      if (!w) break;
      TEST.uhr = Math.max(TEST.uhr, w.zeit);
      if (w.takt) w.zeit += w.takt;
      else wecker = wecker.filter(q => q !== w);
      w.f();
    }
    TEST.uhr = ende;
  };
  const weg = n => {
    wecker = wecker.filter(q => q.nr !== n);
  };
  const speicher = new Map();
  TEST.speicher = speicher;
  TEST.leitungen = [];
  Object.assign(globalThis, {
    setTimeout: (f, ms) => stelle(f, ms),
    clearTimeout: weg,
    setInterval: (f, ms) => stelle(f, ms, ms || 1),
    clearInterval: weg,
    queueMicrotask: f => stelle(f, 0),
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: nix,
    performance: { now: () => TEST.uhr },
    matchMedia: () => ({ matches: false, addEventListener: nix }),
    addEventListener: nix,
    removeEventListener: nix,
    dispatchEvent: () => true,
    scrollTo: nix,
    location: { hash: '', hostname: 'example.org', search: '', reload: nix },
    navigator: { userAgent: 'Test', maxTouchPoints: 0 },
    localStorage: {
      getItem: k => (speicher.has(k) ? speicher.get(k) : null),
      removeItem: k => {
        speicher.delete(k);
      },
      setItem(k, v) {
        speicher.set(k, String(v));
      },
    },
    fetch: () => new Promise(nix),
    Event: class {},
    Image: class {},
    Blob: class {},
    FileReader: class {},
    DOMMatrix: class {},
    AbortController: class {
      abort() {}
    },
    URLSearchParams: class {
      get() {
        return null;
      }
    },
    WebSocket: class {
      constructor() {
        this.readyState = 0;
        TEST.leitungen.push(this);
      }
      send(t) {
        this.hin(t);
      }
      close(code = 1000) {
        if (this.readyState < 2) {
          this.readyState = 3;
          if (this.onclose) this.onclose({ code });
        }
      }
    },
    Path2D: class {
      constructor(d) {
        this.summe = 0;
        if (d) this.mische(d.kennung || d);
      }
      mische(t) {
        for (let i = 0; i < t.length; i++) this.summe = Math.imul(this.summe ^ t.charCodeAt(i), 16777619);
      }
      get kennung() {
        return 'Weg' + this.summe;
      }
    },
    console: {
      log: nix,
      info: nix,
      warn: (...a) => TEST.fehler.push(a.join(' ')),
      error: (...a) => TEST.fehler.push(a.join(' ')),
    },
  });
  for (const k of ['WebGLTexture', 'WebGLFramebuffer', 'WebGLRenderbuffer']) globalThis[k] = class {};
  for (const k of ['ResizeObserver', 'MutationObserver', 'IntersectionObserver'])
    globalThis[k] = class {
      observe() {}
      disconnect() {}
      unobserve() {}
    };
  for (const k of [
    'moveTo', 'lineTo', 'closePath', 'arc', 'arcTo', 'rect', 'ellipse', 'addPath', 'bezierCurveTo', 'quadraticCurveTo',
  ])
    Path2D.prototype[k] = function (...a) {
      this.mische(k + a.map(kurz).join());
    };

  /* ---------- Ton: nur auf Wunsch (TEST.ton()), denn gerechnete Klänge kosten Zeit ----------
     Jeder Baustein schreibt mit, was mit ihm geschieht: Einstellungen, Verläufe, Verbindungen, Anfang und Ende */
  TEST.ton = () => {
    TEST.tonNr = 0; // damit man sieht, was woran hängt
    TEST.wege = []; // jede Verbindung als [von, nach]
    const baustein = (art, da = {}) =>
      new Proxy(da, {
        get(o, k, selbst) {
          if (k in o || typeof k === 'symbol') return o[k];
          if (k === 'kennung') return art;
          if (/^(connect|disconnect|start|stop|set|linear|exponential|cancel|resume|suspend)/.test(k))
            return (...a) => {
              TEST.merke('klang', art + '.' + k + '(' + a.map(kurz).join() + ')');
              if (k === 'connect') TEST.wege.push([selbst, a[0]]);
              if (k === 'setTargetAtTime') o.value = a[0];
              return a[0];
            };
          return (o[k] = baustein(art + '.' + k));
        },
        set(o, k, v) {
          o[k] = v;
          if (typeof v !== 'function') TEST.merke('klang', art + '.' + k + '=' + kurz(v));
          return true;
        },
      });
    const speicherfeld = (n, laenge, rate) => {
      const k = Array.from({ length: n }, () => new Float32Array(laenge));
      return {
        numberOfChannels: n,
        length: laenge,
        sampleRate: rate,
        duration: laenge / rate,
        getChannelData: i => k[i],
        kennung: `Feld ${n}×${laenge} bei ${rate}`,
      };
    };
    globalThis.AudioBuffer = function (o) {
      return speicherfeld(o.numberOfChannels, o.length, o.sampleRate);
    };
    globalThis.AudioContext = function () {
      const eigen = {
        sampleRate: 44100,
        state: 'running',
        destination: baustein('Ausgang'),
        createBuffer: speicherfeld,
        get currentTime() {
          return TEST.uhr / 1000;
        },
      };
      for (const k of [
        'Gain', 'Oscillator', 'BiquadFilter', 'BufferSource', 'StereoPanner', 'DynamicsCompressor', 'Convolver',
      ])
        eigen['create' + k] = () => baustein(k + ++TEST.tonNr);
      return baustein('Ton', eigen);
    };
  };
}
