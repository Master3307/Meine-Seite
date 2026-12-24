'use strict';
/* Gemeinsame Helfer: Speicher, Ton, Spielfeld, Eingabe. Jedes Spiel meldet sich in GAMES an. */
const $ = i => document.getElementById(i),
  TAU = Math.PI * 2,
  GAMES = {};
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
  lerp = (a, b, t) => a + (b - a) * t,
  rnd = (a, b) => a + Math.random() * (b - a),
  irnd = (a, b) => Math.floor(rnd(a, b + 1)),
  pick = a => a[Math.floor(Math.random() * a.length)];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
  num = n => Math.round(n).toLocaleString('de-DE');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const P2 = d => new Path2D(d);

const KEY = 'was-justus-zockt';
let S = {
  w: 'bf', bf: 8, fn: 8, mc: 800, srv: true, q: [null, null, null, null], snd: true, rec: {}, lvl: { bf: 1, fn: 1 },
  name: '',
};
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
  } catch (e) {}
};
const load = k => {
  try {
    return JSON.parse(localStorage.getItem(k));
  } catch (e) {
    return null;
  }
};

const Snd = {
  c: null,
  ctx() {
    if (!S.snd) return null;
    try {
      this.c = this.c || new (window.AudioContext || window.webkitAudioContext)();
      if (this.c.state === 'suspended') this.c.resume();
      return this.c;
    } catch (e) {
      return null;
    }
  },
  tone(f, f2, d, type = 'square', v = 0.05, at = 0) {
    const c = this.ctx();
    if (!c) return;
    const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d);
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + d + 0.02);
  },
  noise(d, v = 0.08, f = 1200, at = 0) {
    const c = this.ctx();
    if (!c) return;
    const n = Math.floor(c.sampleRate * d), b = c.createBuffer(1, n, c.sampleRate), a = b.getChannelData(0);
    for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
    const s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain();
    q.type = 'lowpass';
    q.frequency.value = f;
    g.gain.value = v;
    s.buffer = b;
    s.connect(q).connect(g).connect(c.destination);
    s.start(c.currentTime + at);
  },
  /* In Battlefront und Minecraft kommen diese beiden aus bfklang.js und mcklang.js */
  ok() {
    if (S.w === 'bf') {
      BFK.spiel('ok');
      return;
    }
    if (S.w === 'mc') {
      MCK.ton('xp');
      return;
    }
    this.tone(520, 780, 0.09, 'square', 0.04);
    this.tone(780, 1040, 0.12, 'square', 0.04, 0.08);
  },
  klick(f = 360, f2 = 540, d = 0.07, v = 0.035) {
    if (S.w === 'bf') BFK.spiel('klick');
    else if (S.w === 'mc') MCK.ton('klick');
    else this.tone(f, f2, d, 'square', v);
  },
};

/* Spielfeld: mode ist menu, play, pause, pick oder over */
const ST = {
  w: 800, h: 500, dpr: 1, c: null, mode: 'menu', keys: new Set(), touch: matchMedia('(pointer:coarse)').matches,
  seen: true, g: null,
};
function fit() {
  const r = $('stage').getBoundingClientRect(), cv = $('cv');
  if (!r.width) return;
  ST.w = r.width;
  ST.h = r.height;
  ST.dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.round(ST.w * ST.dpr);
  cv.height = Math.round(ST.h * ST.dpr);
  ST.c = cv.getContext('2d');
  ST.g && ST.g.resize();
}
function layer(w, h, scale, draw) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w * scale));
  c.height = Math.max(1, Math.ceil(h * scale));
  const x = c.getContext('2d');
  x.scale(scale, scale);
  draw(x);
  return c;
}
function setMode(m) {
  ST.mode = m;
  $('stage').dataset.mode = m;
  ST.keys.clear();
  $('b-pause').hidden = m !== 'play' && m !== 'pause';
  $('menu').hidden = m === 'play';
}
function menu(html) {
  $('menu').innerHTML = html;
  $('menu').scrollTop = 0;
}
/* Online läuft das Spiel weiter, auch wenn ein Menü offen ist */
const online = () => !!(ST.g && ST.g.online && ST.g.online());
function toMenu() {
  if (ST.g.quit) ST.g.quit();
  if (ST.g.leave) ST.g.leave();
  Netz.zu();
  setMode('menu');
  menu(ST.g.menu());
  $('hud').innerHTML = '';
  ST.g.idleInit();
}
function play(...a) {
  $('hud').innerHTML = ST.g.hud();
  setMode('play');
  ST.g.start(...a);
  $('cv').focus({ preventScroll: true });
}
function pause() {
  if (ST.mode !== 'play') return;
  if (ST.g.leave) ST.g.leave();
  setMode('pause');
  menu(
    `<div class="box small"><h2>Pause</h2>${online() ? '<p>Online läuft das Spiel weiter, auch wenn du hier bist.</p>' : ''}<div class="stack"><button class="btn" data-act="resume">Weiterspielen</button>${ST.g.pausen ? ST.g.pausen() : ''}<button class="btn alt" data-act="menu">Zum Menü</button></div></div>`
  );
  $('menu').querySelector('button').focus({ preventScroll: true });
}
function resume() {
  setMode('play');
  $('cv').focus({ preventScroll: true });
}
function over(html) {
  setMode('over');
  menu(html);
}
const seg = (name, list, sel) =>
  `<div class="seg" role="group" aria-label="${name}">${list.map((l, i) => `<button data-lvl="${i}" aria-pressed="${i === sel}">${l}</button>`).join('')}</div>`;
const hint = a => `<p class="keys">${a.map(([k, v]) => `<span><kbd>${k}</kbd> ${v}</span>`).join('')}</p>`;

let _last = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - _last) / 1000 || 0);
  _last = now;
  const g = ST.g, c = ST.c;
  if (g && c && ST.seen) {
    if (ST.mode === 'play' || (ST.mode !== 'menu' && online())) g.update(dt);
    else if (ST.mode !== 'pause' && ST.mode !== 'pick' && !calm) g.idle(dt);
    c.setTransform(ST.dpr, 0, 0, ST.dpr, 0, 0);
    g.draw(c);
  }
  requestAnimationFrame(frame);
}

function inputs() {
  const cv = $('cv'),
    pos = e => {
      const r = cv.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
  cv.addEventListener('pointerdown', e => {
    ST.touch = e.pointerType === 'touch';
    if (ST.mode !== 'play') return;
    e.preventDefault();
    try {
      cv.setPointerCapture(e.pointerId);
    } catch (_) {}
    ST.g.down(...pos(e), e);
  });
  cv.addEventListener('pointermove', e => {
    if (ST.mode === 'play' || ST.mode === 'menu') ST.g.move(...pos(e), e);
  });
  for (const n of ['pointerup', 'pointercancel'])
    cv.addEventListener(n, e => ST.mode === 'play' && ST.g.up(...pos(e), e));
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener(
    'wheel',
    e => {
      if (ST.mode === 'play' && ST.g.wheel) {
        e.preventDefault();
        ST.g.wheel(Math.sign(e.deltaY || e.deltaX)); // mit Umschalt meldet der Browser das Rad quer
      }
    },
    { passive: false }
  );
  const busy = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
  addEventListener('keydown', e => {
    if (busy(e) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (ST.mode === 'pick' && ST.g.pickKey && ST.g.pickKey(e.code)) {
      e.preventDefault();
      return;
    }
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (ST.mode === 'play') {
        e.preventDefault();
        pause();
      } else if (ST.mode === 'pause') {
        e.preventDefault();
        resume();
      }
      return;
    }
    if (ST.mode !== 'play') return;
    if (/^(Arrow|Space|Shift|Key[WASDQERFC]|Digit|Tab)/.test(e.code) && e.code !== 'Tab') {
      e.preventDefault();
      if (!e.repeat) {
        ST.keys.add(e.code);
        ST.g.key(e.code);
      }
    }
  });
  addEventListener('keyup', e => {
    ST.keys.delete(e.code);
    if (ST.mode === 'play' && ST.g.keyup) ST.g.keyup(e.code);
  });
  addEventListener('pointerdown', e => (ST.touch = e.pointerType === 'touch'), true);
  addEventListener('blur', () => {
    ST.keys.clear();
    pause();
  });
  addEventListener('pagehide', () => {
    if (ST.g.quit) ST.g.quit();
    if (ST.g.leave) ST.g.leave();
  });
  document.addEventListener('visibilitychange', () => document.hidden && pause());
}
/* Richtung aus Pfeiltasten oder WASD */
const dir = () => {
  const k = ST.keys,
    x = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0),
    y = (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) - (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0);
  return { x, y };
};
/* n.de ist der deutsche Text, wenn sprache.js ihn übersetzt hat */
const put = (id, v) => {
  const e = $(id), n = e && e.firstChild;
  if (e && (n && n.de !== undefined ? n.de : e.textContent) !== String(v)) e.textContent = v;
};
