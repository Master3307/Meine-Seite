'use strict';
/* Ersatz für alles, was es nur im Browser gibt. So laufen core.js, fn.js und mcwelt.js unverändert auf dem Server. */
const nix = () => {};
var window = this;
var document = {
  getElementById: () => null,
  createElement: () => null,
  querySelectorAll: () => [],
  addEventListener: nix,
  documentElement: { style: { setProperty: nix }, dataset: {} },
};
var localStorage = { getItem: () => null, setItem: nix, removeItem: nix },
  location = { hash: '', hostname: '', search: '' },
  navigator = {};
var performance = { now: () => wirt.zeit() },
  matchMedia = () => ({ matches: false }),
  addEventListener = nix,
  requestAnimationFrame = nix,
  setTimeout = () => 0,
  clearTimeout = nix,
  setInterval = () => 0,
  clearInterval = nix;
class Path2D {}
for (const n of ['moveTo', 'lineTo', 'closePath', 'arc', 'rect', 'ellipse', 'addPath']) Path2D.prototype[n] = nix;
