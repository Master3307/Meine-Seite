'use strict';
/* „Letzte Insel“ in 3D: die Bildmaschine. WebGL2 mit eigenen Shadern (shader.js), ohne fremde Bibliothek. Kennt das
   Spiel nicht.
   Licht: Sonne mit weicher Schattenkarte, Himmels- und Bodenlicht, bis zu 16 Punktlichter (Lava, Feuer, Mündungsfeuer,
   Blitze, Truhen),
   Leuchten, Nebel mit Sonnenschein, Wolken und Wolkenschatten. Danach HDR mit Bloom und Filmkurve (ACES).
   Gemessen werden Bilder je Sekunde, Bildzeit und, wo der Browser es erlaubt, die Zeit auf der Grafikkarte.
   Koordinaten: x nach Osten, y nach oben, z nach Süden (z ist das y der Karte). */
FN.grafik = (() => {
  const {
    KOPF, HILF, LICHT, WELT_V, WELT_F, LEER_F, WASSER_V, WASSER_F, HIMMEL_V, HIMMEL_F, STURM_V, STURM_F, FX_V, FX_F,
    VOLL_V, RUNTER_F, HOCH_F, BILD_F,
  } = FN.shader;

  let gl = null, cv = null, E = {}, q = null, BW = 1, BH = 1, weg = false, leerVAO = null, GEN = 0;
  const SP = {}, SAETZE = new Map(), FEST = new Set();
  let ZT = {}, BLM = [], SK = null, SK0 = null, BT = null, KT = null, WM = null, ZY = null, FXB = null, FXcap = 0;
  const ST = { dc: 0, dr: 0, gpu: 0, qs: [] };

  /* ---------- Gütestufen ---------- */
  const STUFEN = [
    {
      n: 'Niedrig', dpr: 1, skala: 0.8, schatten: 0, pcf: 1, ms: 0, bloom: 0, licht: 4, boden: 2048, hdr: 0, wolken: 0,
    },
    {
      n: 'Mittel', dpr: 1.25, skala: 1, schatten: 2048, pcf: 1, ms: 2, bloom: 4, licht: 8, boden: 2048, hdr: 1,
      wolken: 1,
    },
    { n: 'Hoch', dpr: 2, skala: 1, schatten: 2048, pcf: 2, ms: 4, bloom: 5, licht: 16, boden: 4096, hdr: 1, wolken: 1 },
  ];

  /* ---------- Matrizen (Spalten zuerst) ---------- */
  const m4 = () => new Float32Array(16);
  function mal(a, b, o = m4()) {
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        let s = 0;
        for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k];
        o[i * 4 + j] = s;
      }
    return o;
  }
  function persp(f, asp, n, fa) {
    const t = 1 / Math.tan(f / 2), o = m4();
    o[0] = t / asp;
    o[5] = t;
    o[10] = (fa + n) / (n - fa);
    o[11] = -1;
    o[14] = (2 * fa * n) / (n - fa);
    return o;
  }
  function blick(e, z, u = [0, 1, 0]) {
    let fx = z[0] - e[0], fy = z[1] - e[1], fz = z[2] - e[2], l = Math.hypot(fx, fy, fz) || 1;
    fx /= l;
    fy /= l;
    fz /= l;
    let sx = fy * u[2] - fz * u[1], sy = fz * u[0] - fx * u[2], sz = fx * u[1] - fy * u[0];
    l = Math.hypot(sx, sy, sz) || 1;
    sx /= l;
    sy /= l;
    sz /= l;
    const ux = sy * fz - sz * fy, uy = sz * fx - sx * fz, uz = sx * fy - sy * fx, o = m4();
    o[0] = sx;
    o[4] = sy;
    o[8] = sz;
    o[1] = ux;
    o[5] = uy;
    o[9] = uz;
    o[2] = -fx;
    o[6] = -fy;
    o[10] = -fz;
    o[12] = -(sx * e[0] + sy * e[1] + sz * e[2]);
    o[13] = -(ux * e[0] + uy * e[1] + uz * e[2]);
    o[14] = fx * e[0] + fy * e[1] + fz * e[2];
    o[15] = 1;
    return o;
  }
  function ortho(l, r, b, t, n, f) {
    const o = m4();
    o[0] = 2 / (r - l);
    o[5] = 2 / (t - b);
    o[10] = -2 / (f - n);
    o[12] = -(r + l) / (r - l);
    o[13] = -(t + b) / (t - b);
    o[14] = -(f + n) / (f - n);
    o[15] = 1;
    return o;
  }
  function inv(m) {
    const a = m,
      o = m4(),
      b00 = a[0] * a[5] - a[1] * a[4],
      b01 = a[0] * a[6] - a[2] * a[4],
      b02 = a[0] * a[7] - a[3] * a[4],
      b03 = a[1] * a[6] - a[2] * a[5],
      b04 = a[1] * a[7] - a[3] * a[5],
      b05 = a[2] * a[7] - a[3] * a[6],
      b06 = a[8] * a[13] - a[9] * a[12],
      b07 = a[8] * a[14] - a[10] * a[12],
      b08 = a[8] * a[15] - a[11] * a[12],
      b09 = a[9] * a[14] - a[10] * a[13],
      b10 = a[9] * a[15] - a[11] * a[13],
      b11 = a[10] * a[15] - a[11] * a[14];
    let d = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
    if (!d) return o;
    d = 1 / d;
    o[0] = (a[5] * b11 - a[6] * b10 + a[7] * b09) * d;
    o[1] = (a[2] * b10 - a[1] * b11 - a[3] * b09) * d;
    o[2] = (a[13] * b05 - a[14] * b04 + a[15] * b03) * d;
    o[3] = (a[10] * b04 - a[9] * b05 - a[11] * b03) * d;
    o[4] = (a[6] * b08 - a[4] * b11 - a[7] * b07) * d;
    o[5] = (a[0] * b11 - a[2] * b08 + a[3] * b07) * d;
    o[6] = (a[14] * b02 - a[12] * b05 - a[15] * b01) * d;
    o[7] = (a[8] * b05 - a[10] * b02 + a[11] * b01) * d;
    o[8] = (a[4] * b10 - a[5] * b08 + a[7] * b06) * d;
    o[9] = (a[1] * b08 - a[0] * b10 - a[3] * b06) * d;
    o[10] = (a[12] * b04 - a[13] * b02 + a[15] * b00) * d;
    o[11] = (a[9] * b02 - a[8] * b04 - a[11] * b00) * d;
    o[12] = (a[5] * b07 - a[4] * b09 - a[6] * b06) * d;
    o[13] = (a[0] * b09 - a[1] * b07 + a[2] * b06) * d;
    o[14] = (a[13] * b01 - a[12] * b03 - a[14] * b00) * d;
    o[15] = (a[8] * b03 - a[9] * b01 + a[10] * b00) * d;
    return o;
  }
  const BIAS = new Float32Array([0.5, 0, 0, 0, 0, 0.5, 0, 0, 0, 0, 0.5, 0, 0.5, 0.5, 0.5, 1]);

  function prog(vs, fs, defs = '') {
    const p = gl.createProgram(),
      D = defs
        .split(' ')
        .filter(Boolean)
        .map(d => `#define ${d}\n`)
        .join(''),
      shs = [];
    for (const [t, s] of [
      [gl.VERTEX_SHADER, KOPF + D + HILF + vs],
      [
        gl.FRAGMENT_SHADER,
        KOPF +
          D +
          HILF +
          (fs.includes('licht(') || fs.includes('ausgabe(') || fs.includes('himmel(') || fs.includes('schatten(')
            ? LICHT
            : '') +
          fs,
      ],
    ]) {
      const sh = gl.createShader(t);
      gl.shaderSource(sh, s);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS) && !gl.isContextLost())
        throw new Error('Shader: ' + gl.getShaderInfoLog(sh));
      gl.attachShader(p, sh);
      shs.push(sh);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost())
      throw new Error('Programm: ' + gl.getProgramInfoLog(p));
    for (const sh of shs) {
      gl.detachShader(p, sh);
      gl.deleteShader(sh);
    }
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
    for (let i = 0; i < n; i++) {
      const a = gl.getActiveUniform(p, i), k = a.name.replace(/\[0\]$/, '');
      u[k] = { l: gl.getUniformLocation(p, a.name), t: a.type, n: a.size };
    }
    return { p, u };
  }
  function setze(P, k, v) {
    const q = P.u[k];
    if (!q) return;
    const l = q.l;
    switch (q.t) {
      case gl.FLOAT:
        q.n > 1 ? gl.uniform1fv(l, v) : gl.uniform1f(l, v);
        break;
      case gl.FLOAT_VEC2:
        gl.uniform2fv(l, v);
        break;
      case gl.FLOAT_VEC3:
        gl.uniform3fv(l, v);
        break;
      case gl.FLOAT_VEC4:
        gl.uniform4fv(l, v);
        break;
      case gl.FLOAT_MAT4:
        gl.uniformMatrix4fv(l, false, v);
        break;
      default:
        gl.uniform1i(l, v);
    }
  }

  /* ---------- Puffer und Meshes ---------- */
  function puffer(d, art) {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, d, art || gl.STATIC_DRAW);
    return b;
  }
  function attr(i, n, st, of, div = 0) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, n, gl.FLOAT, false, st, of);
    gl.vertexAttribDivisor(i, div);
  }
  const modellAttr = () => {
    attr(0, 3, 44, 0);
    attr(1, 3, 44, 12);
    attr(2, 3, 44, 24);
    attr(3, 2, 44, 36);
  };
  /* Festes Mesh: einmal hochladen, ohne Kopien zeichnen */
  function fest(m) {
    if (!gl || !m || !m.n) return null;
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vb = puffer(m.d);
    modellAttr();
    gl.bindVertexArray(null);
    const r = { vao, vb, n: m.n };
    FEST.add(r);
    return r;
  }
  function loesche(r) {
    if (!r || !gl) return;
    gl.deleteVertexArray(r.vao);
    gl.deleteBuffer(r.vb);
    FEST.delete(r);
  }
  /* Satz: ein Modell, viele Kopien. Jede Kopie: Ort und Drehung, Größe und ein Wert für Bewegung (Figuren: dazu Farben
     und Haltung) */
  function satz(key, m, fig) {
    let s = SAETZE.get(key);
    if (s) return s;
    if (!m.vb || m.gen !== GEN) {
      m.vb = puffer(m.d);
      m.gen = GEN;
    }
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.vb);
    modellAttr();
    const ib = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, ib);
    const st = fig ? 96 : 32;
    for (let i = 0; i < (fig ? 6 : 2); i++) attr(4 + i, 4, st, i * 16, 1);
    gl.bindVertexArray(null);
    s = { vao, ib, n: m.n, cap: 0, fig, st };
    SAETZE.set(key, s);
    return s;
  }
  function kopien(s, d, n) {
    gl.bindBuffer(gl.ARRAY_BUFFER, s.ib);
    const b = n * s.st;
    if (b > s.cap) {
      s.cap = Math.max((b * 1.5) | 0, s.st * 16);
      gl.bufferData(gl.ARRAY_BUFFER, s.cap, gl.DYNAMIC_DRAW);
    }
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, d, 0, (n * s.st) / 4);
  }

  /* ---------- Texturen und Ziele ---------- */
  function tex(w, h, fi, f, t, filt = gl.LINEAR, d = null) {
    const x = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, x);
    gl.texImage2D(gl.TEXTURE_2D, 0, fi, w, h, 0, f, t, d);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filt);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return x;
  }
  function fbo(farbe, tiefe, rb) {
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    if (farbe) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, farbe, 0);
    if (rb) gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb);
    if (tiefe) gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, tiefe);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return ok ? f : null;
  }
  function rbuf(fmt, ms, w, h) {
    const r = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, r);
    if (ms) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms, fmt, w, h);
    else gl.renderbufferStorage(gl.RENDERBUFFER, fmt, w, h);
    return r;
  }
  function zieleWeg() {
    for (const k in ZT) {
      const v = ZT[k];
      if (!v) continue;
      if (v instanceof WebGLTexture) gl.deleteTexture(v);
      else if (v instanceof WebGLFramebuffer) gl.deleteFramebuffer(v);
      else if (v instanceof WebGLRenderbuffer) gl.deleteRenderbuffer(v);
    }
    ZT = {};
    for (const b of BLM) {
      gl.deleteTexture(b.t);
      gl.deleteFramebuffer(b.f);
    }
    BLM = [];
  }
  /* HDR-Bild (mit Kantenglättung), dazu die Stufen für den Bloom */
  function ziele() {
    zieleWeg();
    q.hdrOk = false;
    if (!q.hdr || !E.cbf) return;
    let ms = Math.min(q.ms, gl.getParameter(gl.MAX_SAMPLES) || 0);
    try {
      const s = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES);
      if (s && s.length) ms = Math.min(ms, s[0]);
      else ms = 0;
    } catch (e) {
      ms = 0;
    }
    ZT.bild = tex(BW, BH, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT);
    if (ms > 1) {
      ZT.msf = rbuf(gl.RGBA16F, ms, BW, BH);
      ZT.mst = rbuf(gl.DEPTH24_STENCIL8, ms, BW, BH);
      ZT.ms = fbo(null, ZT.mst, ZT.msf);
      ZT.auf = fbo(ZT.bild, null);
    } else {
      ZT.t = rbuf(gl.DEPTH24_STENCIL8, 0, BW, BH);
      ZT.ms = fbo(ZT.bild, ZT.t);
      ZT.auf = null;
    }
    if (!ZT.ms || (ms > 1 && !ZT.auf)) {
      zieleWeg();
      return;
    }
    let w = BW, h = BH;
    for (let i = 0; i < q.bloom; i++) {
      w = Math.max(2, w >> 1);
      h = Math.max(2, h >> 1);
      const t = tex(w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT), f = fbo(t);
      if (!f) {
        gl.deleteTexture(t);
        break;
      }
      BLM.push({ t, f, w, h });
    }
    q.hdrOk = true;
  }
  function schattenKarte() {
    if (SK) {
      gl.deleteTexture(SK.t);
      gl.deleteFramebuffer(SK.f);
      SK = null;
    }
    if (!SK0) {
      SK0 = tex(
        1,
        1,
        gl.DEPTH_COMPONENT24,
        gl.DEPTH_COMPONENT,
        gl.UNSIGNED_INT,
        gl.NEAREST,
        new Uint32Array([4294967295])
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    }
    if (!q.schatten) return;
    const n = Math.min(q.schatten, gl.getParameter(gl.MAX_TEXTURE_SIZE)),
      t = tex(n, n, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (!ok) {
      gl.deleteTexture(t);
      gl.deleteFramebuffer(f);
      return;
    }
    SK = { t, f, n };
  }

  /* ---------- Start ---------- */
  /* Ist die Grafik gerade verloren, gibt es nichts zu bauen: kommt sie zurück, baut start() alles neu. Ältere Browser
     werfen dabei sonst Fehler */
  function programme() {
    if (gl.isContextLost()) return;
    try {
      shader();
    } catch (e) {
      if (!gl.isContextLost()) throw e;
    }
  }
  function shader() {
    // alte Shader beim Wechsel der Stufe freigeben
    for (const k in SP) {
      if (SP[k]) gl.deleteProgram(SP[k].p);
      delete SP[k];
    }
    const d = q.hdrOk ? '' : 'DIREKT';
    SP.welt = prog(WELT_V, WELT_F, d);
    SP.figur = prog(WELT_V, WELT_F, 'FIGUR ' + d);
    SP.weltS = prog(WELT_V, LEER_F, 'SCHATTEN');
    SP.figurS = prog(WELT_V, LEER_F, 'FIGUR SCHATTEN');
    SP.wasser = prog(WASSER_V, WASSER_F, d);
    SP.himmel = prog(HIMMEL_V, HIMMEL_F, d);
    SP.sturm = prog(STURM_V, STURM_F, d);
    SP.fx = prog(FX_V, FX_F, d);
    if (q.hdrOk) {
      SP.runter = prog(VOLL_V, RUNTER_F);
      SP.hoch = prog(VOLL_V, HOCH_F);
      SP.bild = prog(VOLL_V, BILD_F);
    }
  }
  function grundlage() {
    leerVAO = gl.createVertexArray();
    /* Zylinder für die Sturmwand */
    const z = [];
    for (let i = 0; i < 128; i++) {
      const a = (i / 128) * Math.PI * 2,
        b = ((i + 1) / 128) * Math.PI * 2,
        A = [Math.cos(a), 0, Math.sin(a)],
        B = [Math.cos(b), 0, Math.sin(b)];
      z.push(...A, ...B, B[0], 1, B[2], ...A, B[0], 1, B[2], A[0], 1, A[2]);
    }
    ZY = { vao: gl.createVertexArray(), n: z.length / 3 };
    gl.bindVertexArray(ZY.vao);
    puffer(new Float32Array(z));
    attr(0, 3, 12, 0);
    FXB = { vao: gl.createVertexArray(), b: null };
    gl.bindVertexArray(FXB.vao);
    FXB.b = puffer(new Float32Array(11 * 6 * 64), gl.DYNAMIC_DRAW);
    FXcap = 11 * 6 * 64 * 4;
    attr(0, 3, 44, 0);
    attr(1, 4, 44, 12);
    attr(2, 4, 44, 28);
    gl.bindVertexArray(null);
  }
  /* an(canvas, stufe): WebGL2 starten. Gibt false zurück, wenn es das nicht gibt. Ging der Aufbau einmal schief, bleibt
     es dabei.
     Ist die Grafik nur gerade verloren, läuft die Runde schon an, und das Bild kommt, sobald sie zurück ist */
  let kaputt = false;
  function an(c, stufe) {
    if (kaputt) return false;
    if (gl && cv === c) {
      wahl(stufe);
      return true;
    }
    cv = c;
    try {
      gl = c.getContext('webgl2', {
        antialias: false, alpha: false, depth: true, stencil: true, powerPreference: 'high-performance',
        premultipliedAlpha: true, preserveDrawingBuffer: false,
      });
    } catch (e) {
      gl = null;
    }
    if (!gl) return false;
    if (!c.dataset.f3) {
      c.dataset.f3 = 1;
      c.addEventListener('webglcontextlost', e => {
        e.preventDefault();
        weg = true;
        if (FN.grafik.verloren) FN.grafik.verloren();
      });
      c.addEventListener('webglcontextrestored', () => {
        if (kaputt) return;
        E = {};
        for (const k in SP) delete SP[k];
        SAETZE.clear();
        FEST.clear();
        ZT = {};
        BLM = [];
        SK = null;
        SK0 = null;
        BT = null;
        KT = null;
        WM = null;
        zq = null;
        ST.qs.length = 0;
        ST.gpu = 0;
        // klappt der Neubau nicht, bleibt weg gesetzt und das Spiel hört mit 3D auf
        try {
          start();
        } catch (e) {
          kaputt = true;
          console.warn('3D:', e);
          return;
        }
        weg = false;
        if (FN.grafik.wieder) FN.grafik.wieder();
      });
    }
    try {
      start(stufe);
    } catch (e) {
      if (!gl.isContextLost()) {
        kaputt = true;
        throw e;
      }
    }
    return true;
  }
  function start(stufe) {
    GEN++;
    E.cbf = gl.getExtension('EXT_color_buffer_float');
    E.af = gl.getExtension('EXT_texture_filter_anisotropic');
    E.tq = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    q = { ...STUFEN[stufe == null ? (q ? q.i : 1) : stufe], i: stufe == null ? (q ? q.i : 1) : stufe };
    grundlage();
    ziele();
    schattenKarte();
    programme();
  }
  /* Gütestufe wechseln: Ziele, Schatten und Shader neu */
  function wahl(stufe) {
    if (stufe == null || !gl || (q && q.i === stufe)) return;
    const alt = q;
    q = { ...STUFEN[stufe], i: stufe };
    ziele();
    if (!alt || alt.schatten !== q.schatten) schattenKarte();
    programme();
  }
  /* Größe des Bildes in Gerätepixeln; skala ist die dynamische Auflösung (Auto) */
  // klappt HDR bei dieser Größe anders als vorher, brauchen die Shader den anderen Weg
  function groesse(w, h, dpr, skala = 1) {
    if (!gl || kaputt) return;
    const s = Math.min(dpr, q.dpr) * q.skala * skala,
      nw = Math.max(2, Math.round(w * s)),
      nh = Math.max(2, Math.round(h * s));
    if (nw === BW && nh === BH && cv.width === nw) return;
    BW = cv.width = nw;
    BH = cv.height = nh;
    const h0 = q.hdrOk;
    ziele();
    if (q.hdrOk !== h0) programme();
  }

  /* ---------- Welt-Texturen ---------- */
  function boden(canvas) {
    if (BT) gl.deleteTexture(BT);
    BT = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, BT);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    // sRGB: die Farben der Karte werden beim Lesen linear
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (E.af)
      gl.texParameterf(
        gl.TEXTURE_2D,
        E.af.TEXTURE_MAX_ANISOTROPY_EXT,
        Math.min(8, gl.getParameter(E.af.MAX_TEXTURE_MAX_ANISOTROPY_EXT))
      );
  }
  function kueste(f32) {
    if (KT) gl.deleteTexture(KT);
    KT = tex(f32.length, 1, gl.R16F, gl.RED, gl.FLOAT, gl.LINEAR, f32);
    gl.bindTexture(gl.TEXTURE_2D, KT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  }
  function wasser(f32) {
    if (WM) {
      gl.deleteVertexArray(WM.vao);
      gl.deleteBuffer(WM.b);
    }
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const b = puffer(f32);
    attr(0, 3, 24, 0);
    attr(1, 3, 24, 12);
    gl.bindVertexArray(null);
    WM = { vao, b, n: f32.length / 6 };
  }

  /* ---------- Ein Bild ---------- */
  function gemein(P, S) {
    setze(P, 'uVP', S.vp);
    setze(P, 'uCam', S.cam);
    setze(P, 'uSonne', S.sonne);
    setze(P, 'uSonC', S.sonC);
    setze(P, 'uHim', S.him);
    setze(P, 'uGrd', S.grd);
    setze(P, 'uZen', S.zen);
    setze(P, 'uHor', S.hor);
    setze(P, 'uNebel', S.nebel);
    setze(P, 'uNebel2', S.nebel2);
    setze(P, 'uWolke', S.wolke);
    setze(P, 'uSturm', S.sturm);
    setze(P, 'uTon', S.ton);
    setze(P, 'uT', S.t);
    setze(P, 'uBel', S.bel);
    setze(P, 'uSM', S.sm || BIAS);
    setze(P, 'uSI', S.si);
    setze(P, 'uLN', S.ln);
    if (S.ln) {
      setze(P, 'uLP', S.lp);
      setze(P, 'uLC', S.lc);
    }
    setze(P, 'uWind', S.wind);
    setze(P, 'uEm', S.em);
    setze(P, 'uBodenM', S.bm);
    if (P.u.uSchatten) {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, SK ? SK.t : SK0);
      setze(P, 'uSchatten', 1);
    }
    if (P.u.uBoden) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, BT);
      setze(P, 'uBoden', 0);
    }
    if (P.u.uKueste) {
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, KT);
      setze(P, 'uKueste', 2);
    }
  }
  const zeichne = (m, n = m.n) => {
    gl.bindVertexArray(m.vao);
    gl.drawArrays(gl.TRIANGLES, 0, n);
    ST.dc++;
    ST.dr += n / 3;
  };
  function stat() {
    gl.disableVertexAttribArray(4);
    gl.disableVertexAttribArray(5);
    gl.vertexAttrib4f(4, 0, 0, 0, 0);
    gl.vertexAttrib4f(5, 1, 1, 1, 0);
  }
  /* Alles Feste und alle Sätze (ohne Figuren), für Bild und Schatten */
  function dinge(P, S, schatten) {
    setze(P, 'uArt', 0);
    for (const m of S.fest)
      if (m && (!schatten || m.wirft !== false)) {
        gl.bindVertexArray(m.vao);
        stat();
        gl.drawArrays(gl.TRIANGLES, 0, m.n);
        ST.dc++;
        ST.dr += m.n / 3;
      }
    for (const z of S.saetze) {
      if (!z.n || (schatten && z.flach)) continue;
      const s = z.s;
      setze(P, 'uArt', z.art);
      gl.bindVertexArray(s.vao);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, s.n, z.n);
      ST.dc++;
      ST.dr += (s.n / 3) * z.n;
    }
  }
  function figuren(P, S) {
    const f = S.fig;
    if (!f || !f.n) return;
    gl.bindVertexArray(f.s.vao);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, f.s.n, f.n);
    ST.dc++;
    ST.dr += (f.s.n / 3) * f.n;
  }
  /* Schattenkarte um die Mitte (vor der Kamera), auf Texel eingerastet, damit die Kanten beim Laufen nicht flimmern */
  function schattenPass(S) {
    if (!SK || !S.schatten) return null;
    const L = S.sonne, c = S.schatten.mitte, R = S.schatten.r, D = 4000;
    let V = blick(
      [c[0] + L[0] * D, c[1] + L[1] * D, c[2] + L[2] * D],
      c,
      Math.abs(L[1]) > 0.99 ? [1, 0, 0] : [0, 1, 0]
    );
    const tx = (2 * R) / SK.n,
      x = V[0] * c[0] + V[4] * c[1] + V[8] * c[2] + V[12],
      y = V[1] * c[0] + V[5] * c[1] + V[9] * c[2] + V[13];
    V[12] += Math.round(x / tx) * tx - x;
    V[13] += Math.round(y / tx) * tx - y;
    const lvp = mal(ortho(-R, R, -R, R, D - 3000, D + 3000), V);
    gl.bindFramebuffer(gl.FRAMEBUFFER, SK.f);
    gl.viewport(0, 0, SK.n, SK.n);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(2.2, 5);
    gl.disable(gl.CULL_FACE);
    const S2 = { ...S, vp: lvp };
    for (const P of [SP.weltS, SP.figurS]) {
      gl.useProgram(P.p);
      setze(P, 'uVP', lvp);
      setze(P, 'uT', S.t);
      setze(P, 'uWind', S.wind);
    }
    gl.useProgram(SP.weltS.p);
    dinge(SP.weltS, S2, true);
    gl.useProgram(SP.figurS.p);
    figuren(SP.figurS, S2);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    return { sm: mal(BIAS, lvp), tx };
  }
  function bild(S) {
    if (!gl || weg || gl.isContextLost()) return;
    ST.dc = 0;
    ST.dr = 0;
    zeitStart();
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.disable(gl.STENCIL_TEST);
    const sp = schattenPass(S);
    S.sm = sp ? sp.sm : BIAS;
    S.si = [sp ? 1 / SK.n : 0, sp ? 1 : 0, q.pcf, sp ? sp.tx * 1.6 : 0];
    S.ln = Math.min(q.licht, S.lichter.length);
    if (S.ln) {
      const lp = new Float32Array(64), lc = new Float32Array(64);
      for (let i = 0; i < S.ln; i++) {
        const l = S.lichter[i];
        lp.set([l[0], l[1], l[2], l[3]], i * 4);
        lc.set([l[4], l[5], l[6], 0], i * 4);
      }
      S.lp = lp;
      S.lc = lc;
    }
    if (!q.wolken) S.wolke = [0, 0, 0, 0];
    const hdr = q.hdrOk;
    gl.bindFramebuffer(gl.FRAMEBUFFER, hdr ? ZT.ms : null);
    gl.viewport(0, 0, BW, BH);
    gl.clearColor(0, 0, 0, 1);
    gl.clearDepth(1);
    gl.clearStencil(0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    gl.useProgram(SP.welt.p);
    gemein(SP.welt, S);
    dinge(SP.welt, S, false);
    gl.useProgram(SP.figur.p);
    gemein(SP.figur, S);
    figuren(SP.figur, S);
    gl.disable(gl.CULL_FACE);
    gl.useProgram(SP.himmel.p);
    gemein(SP.himmel, S);
    setze(SP.himmel, 'uIVP', inv(S.vp));
    gl.depthMask(false);
    gl.bindVertexArray(leerVAO);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    ST.dc++;
    /* Wasser: jeder Bildpunkt nur einmal (Schablone), damit sich überlappende Flächen nicht doppelt färben */
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (WM) {
      gl.enable(gl.STENCIL_TEST);
      gl.stencilFunc(gl.EQUAL, 0, 255);
      gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
      gl.useProgram(SP.wasser.p);
      gemein(SP.wasser, S);
      zeichne(WM);
      gl.disable(gl.STENCIL_TEST);
    }
    gl.useProgram(SP.sturm.p);
    gemein(SP.sturm, S);
    for (const k of S.kreise) {
      setze(SP.sturm, 'uKreis', k.k);
      setze(SP.sturm, 'uFarbe', k.c);
      setze(SP.sturm, 'uDicht', k.d);
      zeichne(ZY);
    }
    if (S.fx && S.fx.n) {
      gl.useProgram(SP.fx.p);
      gemein(SP.fx, S);
      gl.bindBuffer(gl.ARRAY_BUFFER, FXB.b);
      const b = S.fx.n * 44;
      if (b > FXcap) {
        FXcap = (b * 1.5) | 0;
        gl.bufferData(gl.ARRAY_BUFFER, FXcap, gl.DYNAMIC_DRAW);
      }
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, S.fx.d, 0, S.fx.n * 11);
      gl.bindVertexArray(FXB.vao);
      gl.drawArrays(gl.TRIANGLES, 0, S.fx.n);
      ST.dc++;
    }
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    gl.bindVertexArray(null);
    if (hdr) nach(S);
    zeitEnde();
  }
  /* Kantenglättung auflösen, Bloom (13 Abtastungen hinunter, Zelt hinauf), dann Filmkurve und Bildrand */
  function nach(S) {
    if (ZT.auf) {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, ZT.ms);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, ZT.auf);
      gl.blitFramebuffer(0, 0, BW, BH, 0, 0, BW, BH, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    }
    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(leerVAO);
    if (BLM.length) {
      gl.useProgram(SP.runter.p);
      let src = ZT.bild, sw = BW, sh = BH;
      BLM.forEach((b, i) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, b.f);
        gl.viewport(0, 0, b.w, b.h);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, src);
        setze(SP.runter, 'uQ', 0);
        setze(SP.runter, 'uPx', [1 / sw, 1 / sh]);
        setze(SP.runter, 'uSchw', i ? 0 : S.schwelle);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        src = b.t;
        sw = b.w;
        sh = b.h;
      });
      gl.useProgram(SP.hoch.p);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      for (let i = BLM.length - 1; i > 0; i--) {
        const a = BLM[i], b = BLM[i - 1];
        gl.bindFramebuffer(gl.FRAMEBUFFER, b.f);
        gl.viewport(0, 0, b.w, b.h);
        gl.bindTexture(gl.TEXTURE_2D, a.t);
        setze(SP.hoch, 'uQ', 0);
        setze(SP.hoch, 'uPx', [1 / a.w, 1 / a.h]);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      gl.disable(gl.BLEND);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, BW, BH);
    gl.useProgram(SP.bild.p);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, ZT.auf ? ZT.bild : ZT.bild);
    setze(SP.bild, 'uBild', 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, BLM.length ? BLM[0].t : ZT.bild);
    setze(SP.bild, 'uBloom', 1);
    setze(SP.bild, 'uBel', S.bel);
    setze(SP.bild, 'uBlS', BLM.length ? S.bloom : 0);
    setze(SP.bild, 'uTon', S.ton);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    ST.dc += 1 + BLM.length * 2;
    gl.enable(gl.DEPTH_TEST);
    gl.activeTexture(gl.TEXTURE0);
  }

  /* ---------- Zeitmessung auf der Grafikkarte ---------- */
  let zq = null;
  function zeitStart() {
    if (!E.tq || zq) return;
    zq = gl.createQuery();
    gl.beginQuery(E.tq.TIME_ELAPSED_EXT, zq);
  }
  function zeitEnde() {
    if (E.tq && zq) {
      gl.endQuery(E.tq.TIME_ELAPSED_EXT);
      ST.qs.push(zq);
      zq = null;
    }
    while (ST.qs.length) {
      const x = ST.qs[0];
      if (!gl.getQueryParameter(x, gl.QUERY_RESULT_AVAILABLE)) break;
      ST.qs.shift();
      if (!gl.getParameter(E.tq.GPU_DISJOINT_EXT)) ST.gpu = gl.getQueryParameter(x, gl.QUERY_RESULT) / 1e6;
      gl.deleteQuery(x);
    }
    if (ST.qs.length > 6) gl.deleteQuery(ST.qs.shift());
  }

  /* Alles für eine neue Insel weg */
  function leeren() {
    if (!gl) return;
    for (const r of [...FEST]) loesche(r);
    if (BT) gl.deleteTexture(BT);
    if (KT) gl.deleteTexture(KT);
    if (WM) {
      gl.deleteVertexArray(WM.vao);
      gl.deleteBuffer(WM.b);
    }
    BT = KT = WM = null;
  }
  return {
    an, wahl, groesse, fest, loesche, satz, kopien, boden, kueste, wasser, bild, leeren, persp, blick, mal, STUFEN, ST,
    get gl() {
      return gl;
    },
    get q() {
      return q;
    },
    get w() {
      return BW;
    },
    get h() {
      return BH;
    },
    get weg() {
      return weg;
    },
    get gpu() {
      return !!E.tq;
    },
    verloren: null,
    wieder: null,
  };
})();
