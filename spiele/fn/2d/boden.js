'use strict';
/* „Letzte Insel“ in 2D: der Boden. Muster je Landschaft, Hügel, Seen, Flüsse und Brücken. */
FN.boden = (() => {
  const { BI } = FN.werte;
  const { polar, off, inPoly } = FN.gelaende;
  const { halm, disc, poly, spr, glanz, rect } = FN.zeichnen;

  /* Bodenmuster je Biom, Kachel wiederholt sich nahtlos: Wiese, Schnee, Wüste, Herbstwald, Vulkan, Fels, Kies, Strand
     */
  const KA = 256,
    BODEN = [
      (c, R, um) => {
        c.lineCap = 'round';
        c.lineWidth = 1.7;
        for (let i = 0; i < 16; i++) {
          const x = R(0, KA), y = R(0, KA), r = R(16, 34), k = i % 2 ? '#2f8f3a' : '#8fe26a';
          um(x, y, r, (X, Y) => {
            c.globalAlpha = 0.09;
            c.fillStyle = k;
            c.beginPath();
            c.ellipse(X, Y, r, r * 0.7, 0, 0, TAU);
            c.fill();
            c.globalAlpha = 1;
          });
        }
        for (let i = 0; i < 70; i++) {
          const x = R(0, KA), y = R(0, KA), l = R(5, 9), k = i % 3 ? '#2f9a3e' : '#93ea72';
          um(x, y, 10, (X, Y) => halm(c, X, Y, l, k, 0.6));
        }
        for (let i = 0; i < 9; i++) {
          const x = R(0, KA), y = R(0, KA), k = ['#ffffff', '#ffe14d', '#ff9ac8', '#9fd0ff'][i % 4];
          um(x, y, 6, (X, Y) => {
            for (let j = 0; j < 5; j++) {
              const [u, v] = polar(j * 1.257, 2.6);
              disc(c, X + u, Y + v, 1.7, k);
            }
            disc(c, X, Y, 1.4, '#ffb020');
          });
        }
        for (let i = 0; i < 14; i++) {
          const x = R(0, KA), y = R(0, KA);
          um(x, y, 3, (X, Y) => {
            c.globalAlpha = 0.35;
            disc(c, X, Y, 1.3, '#1f6b2a');
            c.globalAlpha = 1;
          });
        }
      },
      (c, R, um) => {
        for (let i = 0; i < 14; i++) {
          const x = R(0, KA), y = R(0, KA), r = R(18, 40);
          um(x, y, r, (X, Y) => {
            c.globalAlpha = 0.1;
            c.fillStyle = '#9fbde6';
            c.beginPath();
            c.ellipse(X, Y, r, r * 0.6, 0, 0, TAU);
            c.fill();
            c.globalAlpha = 1;
          });
        }
        c.lineCap = 'round';
        c.lineWidth = 2;
        for (let i = 0; i < 22; i++) {
          const x = R(0, KA), y = R(0, KA), r = R(9, 20), a = R(0, TAU);
          um(x, y, r, (X, Y) => {
            c.globalAlpha = 0.5;
            c.strokeStyle = '#b4cbec';
            c.beginPath();
            c.arc(X, Y, r, a, a + 1.2);
            c.stroke();
            c.strokeStyle = '#ffffff';
            c.beginPath();
            c.arc(X, Y - 2, r, a, a + 1.2);
            c.stroke();
            c.globalAlpha = 1;
          });
        }
        for (let i = 0; i < 34; i++) {
          const x = R(0, KA), y = R(0, KA), r = R(0.8, 1.8);
          um(x, y, 3, (X, Y) => disc(c, X, Y, r, '#ffffff'));
        }
        for (let i = 0; i < 5; i++) {
          const x = R(0, KA), y = R(0, KA);
          um(x, y, 4, (X, Y) => {
            c.globalAlpha = 0.5;
            disc(c, X, Y, 1.6, '#7f95b8');
            c.globalAlpha = 1;
          });
        }
      },
      (c, R, um) => {
        c.lineCap = 'round';
        for (let i = 0; i < 26; i++) {
          const x = R(0, KA), y = R(0, KA), l = R(16, 34), b = R(3, 7);
          um(x, y, l + 4, (X, Y) => {
            c.lineWidth = 2;
            c.globalAlpha = 0.5;
            c.strokeStyle = '#d29d4c';
            c.beginPath();
            c.moveTo(X - l, Y);
            c.quadraticCurveTo(X, Y - b, X + l, Y);
            c.stroke();
            c.globalAlpha = 0.6;
            c.strokeStyle = '#ffe2a4';
            c.beginPath();
            c.moveTo(X - l, Y - 2.2);
            c.quadraticCurveTo(X, Y - b - 2.2, X + l, Y - 2.2);
            c.stroke();
            c.globalAlpha = 1;
          });
        }
        for (let i = 0; i < 22; i++) {
          const x = R(0, KA), y = R(0, KA), r = R(1.3, 3);
          um(x, y, 4, (X, Y) => {
            disc(c, X, Y, r, '#c48745');
            disc(c, X - r * 0.3, Y - r * 0.3, r * 0.45, '#f1c27e');
          });
        }
        c.lineWidth = 1.4;
        for (let i = 0; i < 5; i++) {
          const x = R(0, KA), y = R(0, KA);
          um(x, y, 8, (X, Y) => halm(c, X, Y, 6, '#a47a32', 0.7));
        }
      },
      (c, R, um) => {
        for (let i = 0; i < 12; i++) {
          const x = R(0, KA), y = R(0, KA), r = R(16, 34);
          um(x, y, r, (X, Y) => {
            c.globalAlpha = 0.1;
            c.fillStyle = '#7a6a1e';
            c.beginPath();
            c.ellipse(X, Y, r, r * 0.7, 0, 0, TAU);
            c.fill();
            c.globalAlpha = 1;
          });
        }
        c.lineCap = 'round';
        c.lineWidth = 1.6;
        for (let i = 0; i < 34; i++) {
          const x = R(0, KA), y = R(0, KA), l = R(5, 8), k = i % 2 ? '#7d8a26' : '#d8cc6a';
          um(x, y, 10, (X, Y) => halm(c, X, Y, l, k, 0.55));
        }
        for (let i = 0; i < 46; i++) {
          const x = R(0, KA),
            y = R(0, KA),
            a = R(0, TAU),
            s = R(2.6, 4.6),
            k = ['#ff8a2a', '#f2503a', '#f5c02c', '#d8641c', '#c9452a'][i % 5];
          um(x, y, 6, (X, Y) => {
            c.save();
            c.translate(X, Y);
            c.rotate(a);
            poly(c, [[-s, 0], [0, -s * 0.55], [s, 0], [0, s * 0.55]], k);
            c.restore();
          });
        }
        c.strokeStyle = '#6b4a26';
        c.lineWidth = 1.5;
        for (let i = 0; i < 6; i++) {
          const x = R(0, KA), y = R(0, KA), a = R(0, TAU), l = R(6, 11);
          um(x, y, l, (X, Y) => {
            c.beginPath();
            c.moveTo(X, Y);
            c.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l);
            c.stroke();
          });
        }
      },
      (c, R, um) => {
        for (let i = 0; i < 10; i++) {
          const x = R(0, KA), y = R(0, KA), r = R(16, 36);
          um(x, y, r, (X, Y) => {
            c.globalAlpha = 0.2;
            c.fillStyle = '#2c1f1e';
            c.beginPath();
            c.ellipse(X, Y, r, r * 0.7, 0, 0, TAU);
            c.fill();
            c.globalAlpha = 1;
          });
        }
        c.lineCap = 'round';
        c.lineJoin = 'round';
        for (let i = 0; i < 14; i++) {
          const x = R(0, KA), y = R(0, KA), P = [[0, 0]];
          let a = R(0, TAU);
          for (let j = 0; j < 4; j++) {
            a += R(-0.7, 0.7);
            const [u, v] = P[j], l = R(6, 12);
            P.push([u + Math.cos(a) * l, v + Math.sin(a) * l]);
          }
          const glut = i % 3 === 0;
          um(x, y, 46, (X, Y) => {
            c.beginPath();
            P.forEach(([u, v], j) => (j ? c.lineTo(X + u, Y + v) : c.moveTo(X + u, Y + v)));
            c.globalAlpha = 0.75;
            c.strokeStyle = '#1c1211';
            c.lineWidth = 2.2;
            c.stroke();
            if (glut) {
              c.globalAlpha = 0.6;
              c.strokeStyle = '#ff6a2d';
              c.lineWidth = 1;
              c.stroke();
            }
            c.globalAlpha = 1;
          });
        }
        for (let i = 0; i < 30; i++) {
          const x = R(0, KA), y = R(0, KA), r = R(0.8, 2);
          um(x, y, 3, (X, Y) => {
            c.globalAlpha = 0.45;
            disc(c, X, Y, r, '#8f7a75');
            c.globalAlpha = 1;
          });
        }
        for (let i = 0; i < 7; i++) {
          const x = R(0, KA), y = R(0, KA);
          um(x, y, 3, (X, Y) => disc(c, X, Y, 1.1, '#ffa04a'));
        }
      },
      (c, R, um) => {
        c.lineCap = 'round';
        for (let i = 0; i < 12; i++) {
          const x = R(0, KA), y = R(0, KA), a = R(0, TAU), l = R(8, 16);
          um(x, y, l * 1.5 + 4, (X, Y) => {
            c.strokeStyle = '#00000030';
            c.lineWidth = 1.6;
            c.beginPath();
            c.moveTo(X, Y);
            c.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l);
            c.lineTo(X + Math.cos(a + 0.8) * l * 1.4, Y + Math.sin(a + 0.8) * l * 1.4);
            c.stroke();
          });
        }
        for (let i = 0; i < 26; i++) {
          const x = R(0, KA), y = R(0, KA), r = R(1.2, 3.2);
          um(x, y, 4, (X, Y) => {
            disc(c, X, Y, r, '#8a8370');
            disc(c, X - r * 0.3, Y - r * 0.35, r * 0.5, '#ece6d4');
          });
        }
      },
      (c, R, um) => {
        for (let i = 0; i < 60; i++) {
          const x = R(0, KA), y = R(0, KA), r = R(1, 2.6), k = i % 3 ? '#d3b47a' : '#bf9d62';
          um(x, y, 4, (X, Y) => {
            disc(c, X, Y, r, k);
            disc(c, X - r * 0.3, Y - r * 0.3, r * 0.45, '#fff1cf');
          });
        }
      },
      (c, R, um) => {
        for (let i = 0; i < 18; i++) {
          const x = R(0, KA), y = R(0, KA), l = R(12, 24);
          um(x, y, l + 3, (X, Y) => {
            c.globalAlpha = 0.55;
            c.strokeStyle = '#f0c25e';
            c.lineWidth = 2;
            c.beginPath();
            c.moveTo(X - l, Y);
            c.quadraticCurveTo(X, Y - 4, X + l, Y);
            c.stroke();
            c.globalAlpha = 1;
          });
        }
        for (let i = 0; i < 8; i++) {
          const x = R(0, KA), y = R(0, KA), k = i % 2 ? '#ff9ac8' : '#fff6e0';
          um(x, y, 4, (X, Y) => {
            disc(c, X, Y, 2.2, k);
            disc(c, X - 0.6, Y - 0.6, 0.9, '#ffffff');
          });
        }
      },
    ];
  function glow(c, s, x, y, r, a = 1) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = a;
    c.drawImage(s, x - r, y - r, r * 2, r * 2);
    c.restore();
  }

  /* Anhöhen und Senken mit Felskante und Rampen */
  function terrain(c, q) {
    const B = spr.boden,
      mu =
        q.mu ??
        (q.mu =
          q.lv > 0 && /^#f[4-9a-f]f[4-9a-f]ff|^#ffffff/.test(q.top)
            ? 1
            : q.top === '#c9c2ad' || q.top === '#b5ab98'
              ? 5
              : q.b);
    if (q.lv < 0) {
      c.fillStyle = BI[q.b].lo;
      c.fill(q.path);
      if (B) {
        c.fillStyle = B[q.b];
        c.fill(q.path);
      }
      q.rim.forEach(([p, k]) => poly(c, p, k));
      q.face.forEach(([p, k]) => poly(c, p, k));
    } else {
      c.save();
      c.translate(15, 38);
      c.fillStyle = '#10182e3a';
      c.fill(q.path);
      c.restore();
      q.face.forEach(([p, k]) => poly(c, p, k));
      if (q.face.length) {
        c.strokeStyle = '#00000026';
        c.lineWidth = 2;
        c.beginPath();
        for (const [p] of q.face) {
          const D = p[2][1] - p[1][1];
          c.moveTo(p[0][0], p[0][1] + D * 0.42);
          c.lineTo(p[1][0], p[1][1] + D * 0.42);
        }
        c.stroke();
        c.strokeStyle = '#ffffff1c';
        c.beginPath();
        for (const [p] of q.face) {
          const D = p[2][1] - p[1][1];
          c.moveTo(p[0][0], p[0][1] + D * 0.72);
          c.lineTo(p[1][0], p[1][1] + D * 0.72);
        }
        c.stroke();
      }
      c.fillStyle = q.top;
      c.fill(q.path);
      if (B) {
        c.fillStyle = B[mu];
        c.fill(q.path);
      }
      q.rim.forEach(([p, k]) => poly(c, p, k));
    }
    q.ramps.forEach(r => r.step.forEach((p, i) => poly(c, p, i % 2 ? '#d9bd86' : '#ecd5a3')));
    c.strokeStyle = q.lv < 0 ? '#00000038' : '#ffffff8c';
    c.lineWidth = 2.5;
    c.stroke(q.path);
    if (q.lv > 0) {
      c.strokeStyle = '#0b16362a';
      c.lineWidth = 1.5;
      c.save();
      c.translate(0, 1.5);
      c.stroke(q.path);
      c.restore();
    }
  }
  function lake(c, q) {
    const { t } = FN;
    const k = q.R / 224,
      um = (f, col) => {
        c.save();
        c.translate(q.x, q.y);
        c.scale(f, f);
        c.translate(-q.x, -q.y);
        c.fillStyle = col;
        c.fill(q.path);
        c.restore();
      };
    um(1.09, q.eis ? '#d7ecfb' : '#e9d7a0');
    um(1.04, q.eis ? '#c4def5' : '#d6c288');
    if (q.eis) {
      c.fillStyle = '#bfe3ff';
      c.fill(q.path);
      um(0.62, '#b3dcfb');
      c.strokeStyle = '#f4fbff';
      c.lineWidth = 6;
      c.stroke(q.path);
      c.strokeStyle = '#ffffffb0';
      c.lineWidth = 2.5;
      c.beginPath();
      for (let i = 0; i < 6; i++) {
        const [x, y] = off(q.x, q.y, i * 1.05, 40 * k),
          [u, v] = off(q.x, q.y, i * 1.05 + 0.3, 130 * k),
          [a, b] = off(q.x, q.y, i * 1.05 + 0.5, 90 * k);
        c.moveTo(x, y);
        c.lineTo(u, v);
        c.moveTo((x + u) / 2, (y + v) / 2);
        c.lineTo(a, b);
      }
      c.stroke();
      for (const [x, y] of q.loch || []) {
        disc(c, x, y, 13, '#e8f6ff');
        disc(c, x, y, 11, '#2f86d6');
        disc(c, x - 3, y - 3, 4, '#7cc6ff');
      }
      if (!calm)
        for (let i = 0; i < 6; i++) {
          const u = Math.sin(t * 1.8 + i * 2.1);
          if (u > 0.6) {
            const [x, y] = off(q.x, q.y, i * 1.9 + q.x, (50 + ((i * 23) % 110)) * k);
            c.globalAlpha = (u - 0.6) * 2.4;
            glanz(c, x, y, 4 + u * 3);
            c.globalAlpha = 1;
          }
        }
      return;
    }
    c.fillStyle = '#2f9df5';
    c.fill(q.path);
    um(0.74, '#2892ef');
    um(0.5, '#2183e2');
    c.strokeStyle = '#d6f4ff';
    c.lineWidth = 6;
    c.stroke(q.path);
    if (!calm) {
      c.strokeStyle = '#ffffff';
      c.lineWidth = 2.5;
      c.setLineDash([24, 18]);
      c.lineDashOffset = t * 7;
      c.stroke(q.path);
      c.setLineDash([]);
    }
    c.strokeStyle = '#7cc6ff';
    c.lineWidth = 4;
    c.beginPath();
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, [x, y] = off(q.x, q.y, a, (66 + (i % 3) * 34) * k), f = Math.sin(t * 1.3 + i) * 5;
      c.moveTo(x - 13, y + f);
      c.lineTo(x + 13, y + f - 5);
    }
    c.stroke();
    if (!q.sr) {
      q.sr = [];
      for (let i = 0; i < 7; i++) {
        const a = q.x * 0.37 + i * 2.4,
          d = q.R * (0.4 + 0.1 * (i % 4)),
          x = q.x + Math.cos(a) * d,
          y = q.y + Math.sin(a) * d;
        if (inPoly(q.pts, x, y) && Math.hypot(x - q.x, y - q.y) > (q.isle || 0) + 34) q.sr.push([x, y, a, i]);
      }
    }
    for (const [x, y, a, i] of q.sr) {
      c.save();
      c.translate(x, y);
      c.rotate(a + Math.sin(t * 0.6 + i) * 0.08);
      c.fillStyle = '#2d8a3c';
      c.beginPath();
      c.moveTo(0, 0);
      c.arc(0, 0, 12, 0.45, TAU - 0.1);
      c.closePath();
      c.fill();
      c.fillStyle = '#4fb84a';
      c.beginPath();
      c.moveTo(0, 0);
      c.arc(0, 0, 9, 0.55, TAU - 0.2);
      c.closePath();
      c.fill();
      if (i % 2) {
        disc(c, 3, -3, 3.6, '#ff9ac8');
        disc(c, 3, -3, 1.7, '#fff3b0');
      }
      c.restore();
    }
    if (!calm)
      for (let i = 0; i < 7; i++) {
        const u = Math.sin(t * 2.2 + i * 1.7);
        if (u > 0.55) {
          const [x, y] = off(q.x, q.y, i * 2.17 + q.y, (40 + ((i * 53) % 120)) * k);
          c.globalAlpha = (u - 0.55) * 2.2;
          glanz(c, x, y, 3 + u * 3);
          c.globalAlpha = 1;
        }
      }
    c.lineCap = 'round';
    c.strokeStyle = '#4a8a2a';
    c.lineWidth = 2;
    c.beginPath();
    const P = q.pts, tip = [];
    for (let i = 0; i < P.length; i += 3) {
      const x = q.x + (P[i][0] - q.x) * 1.05, y = q.y + (P[i][1] - q.y) * 1.05;
      for (let j = -1; j <= 1; j++) {
        const u = x + j * 5 + Math.sin(t * 1.5 + i + j) * 1.5, v = y - 11 + Math.abs(j) * 3;
        c.moveTo(x + j * 4, y + 4);
        c.lineTo(u, v);
        tip.push([u, v]);
      }
    }
    c.stroke();
    c.lineCap = 'butt';
    for (const [u, v] of tip) disc(c, u, v, 2, '#7a4a24');
    if (q.land) {
      c.fillStyle = '#ffe08a';
      c.fill(q.land);
    }
    if (q.wood) {
      c.fillStyle = '#9a6230';
      c.fill(q.wood);
      c.strokeStyle = '#c48a4a';
      c.lineWidth = 4;
      c.stroke(q.wood);
    }
  }
  /* Linie durch die Punkte, offen */
  const linie = (l, P = new Path2D()) => {
    l.forEach((p, i) => (i ? P.lineTo(...p) : P.moveTo(...p)));
    return P;
  };
  /* Die Wege der Insel. B: die Muster, von weit oben gibt es keine und auch keine gestrichelte Mitte */
  function wege(c, I, B) {
    if (!I.wegP) {
      I.wegP = new Path2D();
      I.roads.forEach(r => linie(r, I.wegP));
    }
    c.lineJoin = 'round';
    c.lineCap = 'round';
    for (const [b, k] of [[50, '#0000001f'], [45, '#cdb077'], [39, '#eed9a6']]) {
      c.strokeStyle = k;
      c.lineWidth = b;
      c.stroke(I.wegP);
    }
    if (B) {
      c.strokeStyle = B[6];
      c.lineWidth = 39;
      c.stroke(I.wegP);
      c.setLineDash([22, 34]);
      c.strokeStyle = '#dcc18a';
      c.lineWidth = 3;
      c.stroke(I.wegP);
      c.setLineDash([]);
    }
    c.lineJoin = 'miter';
    c.lineCap = 'butt';
  }
  /* Das tiefere Wasser in der Mitte eines Flusses, außen und innen */
  function rinne(c, r, aussen, innen) {
    if (!r.mp) r.mp = linie(r.pts);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = aussen;
    c.lineWidth = 32;
    c.stroke(r.mp);
    c.strokeStyle = innen;
    c.lineWidth = 14;
    c.stroke(r.mp);
  }
  /* Fluss mit Ufer, tieferer Mitte, Schaumkante und fließenden Wellen; Brücken darüber */
  function fluss(c, r) {
    const { t } = FN;
    c.fillStyle = '#e9d7a0';
    c.fill(r.ufer);
    c.fillStyle = '#2f9df5';
    c.fill(r.path);
    rinne(c, r, '#2892ef', '#2183e2');
    c.strokeStyle = '#d6f4ffb0';
    c.lineWidth = 3.5;
    c.stroke(r.path);
    c.strokeStyle = '#7cc6ff';
    c.lineWidth = 4;
    c.setLineDash([16, 30]);
    c.lineDashOffset = -t * 46;
    c.stroke(r.mp);
    if (!calm) {
      c.strokeStyle = '#ffffffa0';
      c.lineWidth = 2;
      c.setLineDash([6, 52]);
      c.lineDashOffset = -t * 58 + 20;
      c.stroke(r.mp);
    }
    c.setLineDash([]);
    c.lineCap = 'butt';
    c.lineJoin = 'miter';
  }
  function bruecke(c, b) {
    c.save();
    c.translate(b.x, b.y);
    c.rotate(b.a);
    rect(c, -b.l + 6, -24, b.l * 2, 52, '#12204433');
    rect(c, -b.l, -28, b.l * 2, 56, '#9a6230');
    c.fillStyle = '#b77a3c';
    for (let x = -b.l + 4; x < b.l; x += 14) c.fillRect(x, -26, 9, 52);
    rect(c, -b.l, -30, b.l * 2, 6, '#6b3d1a');
    rect(c, -b.l, 24, b.l * 2, 6, '#6b3d1a');
    c.restore();
  }
  /* Was an den Orten auf dem Boden liegt: Felder, der Hof der Königsburg, Eis und Stege. q steht in I.floor */
  const STUECK = {
    acker(c, { x, y, korn }) {
      c.fillStyle = korn ? '#e8c34a' : '#8a5f33';
      c.fillRect(x - 74, y - 46, 148, 92);
      c.fillStyle = korn ? '#cfa52f' : '#5fae3c';
      for (let i = -38; i < 44; i += 15) c.fillRect(x - 70, y + i, 140, 6);
    },
    kuerbisse(c, { x, y }) {
      c.fillStyle = '#8a5f33';
      c.fillRect(x - 62, y - 40, 124, 80);
      for (let r = 0; r < 4; r++)
        for (let s = 0; s < 5; s++) {
          const X = x - 48 + s * 24, Y = y - 28 + r * 19;
          disc(c, X, Y, 6.5, '#ff8a1f');
          disc(c, X - 2, Y - 2, 2.5, '#ffc26b');
          rect(c, X - 1, Y - 9, 2.5, 4, '#4b7a1f');
        }
    },
    burghof(c, { hof, W, teppich, kanten }) {
      c.fillStyle = '#7a7194';
      c.fill(hof);
      c.fillStyle = '#857c9f';
      for (let i = -4; i < 5; i++)
        for (let j = -3; j < 4; j++)
          if ((i + j) % 2 === 0) {
            const [a, b] = W(i * 50, j * 56);
            c.fillRect(a - 24, b - 24, 48, 48);
          }
      c.fillStyle = '#b81f45';
      c.fill(teppich);
      c.fillStyle = '#ffd21f';
      for (const k of kanten) c.fill(k);
    },
    eis(c, { x, y, p }) {
      c.fillStyle = '#a5d8ff';
      c.fill(p);
      c.strokeStyle = '#e9f8ff';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(x - 34, y + 10);
      c.lineTo(x - 6, y - 12);
      c.lineTo(x + 30, y - 4);
      c.moveTo(x - 6, y - 12);
      c.lineTo(x + 4, y + 26);
      c.stroke();
    },
    steg(c, { v, W }) {
      poly(c, [W(40, v - 16), W(400, v - 16), W(400, v + 16), W(40, v + 16)], '#9a6230');
      c.strokeStyle = '#c48a4a';
      c.lineWidth = 3;
      c.beginPath();
      for (let u = 50; u < 400; u += 22) {
        c.moveTo(...W(u, v - 16));
        c.lineTo(...W(u, v + 16));
      }
      c.stroke();
    },
  };
  const stueck = (c, q) => STUECK[q.art](c, q);
  return { KA, BODEN, glow, terrain, lake, wege, rinne, fluss, bruecke, stueck };
})();
