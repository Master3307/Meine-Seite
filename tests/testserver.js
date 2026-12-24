'use strict';
/* Wofür: Seite und Spielserver zusammen auf diesem Rechner, zum Ausprobieren des Online-Modus. Läuft überall, wo es
   Node gibt, und hat mit dem echten Server auf Justus' Mac nichts zu tun.
   Bietet: node tests/testserver.js [--port 8787] [--daten .testserver]
   Braucht: nur Node. Hier steht, was sonst server.swift macht: Leitungen, Dateien, Uhr und Passwörter. Die Regeln und
   Grenzen sind die echten, sie kommen aus denselben Dateien. */
const fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm'),
  http = require('node:http'),
  crypto = require('node:crypto');
const { WURZEL, SERVER, ort, lies } = require('./werkzeug.js');

const option = (name, sonst) => {
  const i = process.argv.indexOf('--' + name);
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : sonst;
};
const DATEN = path.resolve(option('daten', path.join(WURZEL, '.testserver')));
const SWIFT = lies('server/server.swift');
const grenze = name => Number(new RegExp(`static let ${name} = ([\\d.]+)`).exec(SWIFT)[1]);
const G = {};
for (const n of ['leitungen', 'jeAnschluss', 'nachricht', 'proSekunde', 'vorrat', 'stille', 'koerper', 'antwortZeit'])
  G[n] = grenze(n);

const log = text => console.log(new Date().toLocaleTimeString('de-DE') + '  ' + text);
const zeit = () => performance.now();

/* ---------- Was die Regeln vom Programm bekommen ---------- */
const leitungen = new Map(), // Nummer: WebSocket
  anfragen = new Map(); // Nummer: Kontoanfrage, die auf ihre Antwort wartet
let naechste = 1,
  uhr = null,
  dienst = null;

function ruf(name, ...a) {
  try {
    return dienst[name](...a);
  } catch (e) {
    log('Fehler in den Regeln: ' + ((e && e.stack) || e));
  }
}
const datei = name => (/^[a-z0-9-]{1,40}$/.test(name) ? path.join(DATEN, name + '.json') : null);
const sha = t => crypto.createHash('sha256').update(t).digest('base64');
const wirt = {
  sende: (nr, text) => leitungen.has(nr) && schreibe(leitungen.get(nr), 0x81, Buffer.from(text)),
  trenne: (nr, code) => leitungen.has(nr) && trenne(leitungen.get(nr), code),
  log,
  lade(name) {
    const d = datei(name);
    return d && fs.existsSync(d) ? fs.readFileSync(d, 'utf8') : null;
  },
  speichere(name, text) {
    const d = datei(name);
    if (!d) return false;
    try {
      fs.writeFileSync(d + '.neu', text, { mode: 0o600 });
      fs.renameSync(d + '.neu', d); // erst ganz schreiben, dann austauschen
      return true;
    } catch (e) {
      log(`Speichern von ${name} ging nicht: ${e.message}`);
      return false;
    }
  },
  takt(ms) {
    clearInterval(uhr);
    if (ms <= 0) return;
    let vorher = zeit();
    uhr = setInterval(() => {
      const jetzt = zeit(), dt = (jetzt - vorher) / 1000;
      vorher = jetzt;
      ruf('tick', Math.min(dt, 0.25));
    }, ms);
  },
  zeit,
  antwort(nr, code, text) {
    const a = anfragen.get(nr);
    if (!a) return;
    anfragen.delete(nr);
    a(code, text);
  },
  hash(passwort, salz, runden, id) {
    crypto.pbkdf2(passwort, Buffer.from(salz, 'base64url'), runden, 32, 'sha256', (f, h) =>
      ruf('kontoFertig', id, f ? null : h.toString('base64'))
    );
    return true;
  },
  zufall: n => crypto.randomBytes(Math.min(64, Math.max(8, n))).toString('base64url'),
  sha,
  gleich: (a, b) => crypto.timingSafeEqual(Buffer.from(sha(a)), Buffer.from(sha(b))),
};

function ladeRegeln() {
  const raum = vm.createContext((vm.constants && vm.constants.DONT_CONTEXTIFY) || {});
  raum.wirt = wirt;
  for (const d of SERVER) vm.runInContext(lies(ort(d)), raum, { filename: ort(d) });
  dienst = vm.runInContext('dienst', raum);
}

/* ---------- WebSocket ---------- */
function schreibe(l, art, inhalt, danach) {
  const n = inhalt.length;
  let kopf;
  if (n < 126) kopf = Buffer.from([art, n]);
  else if (n < 65536) kopf = Buffer.from([art, 126, n >> 8, n & 255]);
  else {
    kopf = Buffer.alloc(10);
    kopf[0] = art;
    kopf[1] = 127;
    kopf.writeBigUInt64BE(BigInt(n), 2);
  }
  l.draht.write(Buffer.concat([kopf, inhalt]), danach);
}
function weg(l) {
  if (!leitungen.delete(l.nr)) return false;
  ruf('raus', l.nr);
  return true;
}
function trenne(l, code) {
  if (weg(l)) schreibe(l, 0x88, Buffer.from([code >> 8, code & 255]), () => l.draht.end());
}
function rahmen(l, daten) {
  l.puffer = Buffer.concat([l.puffer, daten]);
  while (leitungen.has(l.nr) && l.puffer.length >= 2) {
    const [a, b] = l.puffer;
    let n = b & 0x7f,
      vor = 2;
    if (a & 0x70 || !(b & 0x80)) return trenne(l, 1002);
    if (n === 127) return trenne(l, 1009);
    if (n === 126) {
      if (l.puffer.length < 4) return;
      n = l.puffer.readUInt16BE(2);
      vor = 4;
    }
    if (n > G.nachricht) return trenne(l, 1009);
    if (l.puffer.length < vor + 4 + n) return;
    const maske = l.puffer.subarray(vor, vor + 4),
      inhalt = Buffer.from(l.puffer.subarray(vor + 4, vor + 4 + n)).map((x, i) => x ^ maske[i & 3]);
    l.puffer = l.puffer.subarray(vor + 4 + n);
    stueck(l, !!(a & 0x80), a & 0x0f, inhalt);
  }
}
function stueck(l, fertig, art, inhalt) {
  const jetzt = zeit() / 1000;
  l.vorrat = Math.min(G.vorrat, l.vorrat + (jetzt - l.zuletzt) * G.proSekunde) - 1;
  l.zuletzt = jetzt;
  if (l.vorrat <= 0) return trenne(l, 1008);
  if (art === 8) return trenne(l, 1000);
  if (art === 9) return fertig && inhalt.length < 126 && schreibe(l, 0x8a, inhalt);
  if (art === 10) return;
  if (art !== (l.teil ? 0 : 1)) return trenne(l, 1003);
  const alles = l.teil ? Buffer.concat([l.teil, inhalt]) : inhalt;
  if (alles.length > G.nachricht) return trenne(l, 1009);
  l.teil = fertig ? null : alles;
  if (fertig) ruf('text', l.nr, alles.toString('utf8'));
}

/* ---------- HTTP: Seite, Status, Bestenliste, Konten ---------- */
const ART = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
};
/* Nur dieser Rechner und nur Seiten von ihm. Der Host wird geprüft, damit keine fremde Adresse hierher zeigen kann */
const EIGEN = /^(127\.0\.0\.1|localhost)(:\d+)?$/;
const eigen = q => EIGEN.test(q.headers.host || '') && EIGEN.test((q.headers.origin || '').replace(/^http:\/\//, ''));

function antworte(q, r, code, text, art = 'text/plain') {
  const kopf = { 'Content-Type': art + '; charset=utf-8', 'Cache-Control': 'no-store' };
  if (eigen(q)) Object.assign(kopf, { 'Access-Control-Allow-Origin': q.headers.origin, Vary: 'Origin' });
  r.writeHead(code, kopf).end(text);
}
function konto(q, r) {
  if (!eigen(q)) return antworte(q, r, 403, 'Diese Seite darf den Server nicht benutzen');
  if (q.method !== 'POST') return antworte(q, r, 405, 'Nur POST');
  if (!(q.headers['content-type'] || '').startsWith('text/plain')) return antworte(q, r, 415, 'Nur text/plain');
  const teile = [];
  let n = 0;
  q.on('data', t => {
    n += t.length;
    if (n <= G.koerper) teile.push(t);
  });
  q.on('end', () => {
    if (n > G.koerper) return antworte(q, r, 413, 'Zu groß');
    const nr = naechste++;
    const ende = setTimeout(() => wirt.antwort(nr, 503, '{"f":"Der Server braucht gerade zu lange."}'), G.antwortZeit * 1e3);
    anfragen.set(nr, (code, text) => {
      clearTimeout(ende);
      antworte(q, r, code, text, 'application/json');
    });
    ruf('konto', nr, Buffer.concat(teile).toString('utf8'), 'lokal');
  });
}
function seite(q, r, u) {
  // so findet die Seite diesen Server statt des echten
  if (u.pathname === '/' && !u.searchParams.has('server'))
    return r.writeHead(302, { Location: '/?server=http://' + q.headers.host, 'Cache-Control': 'no-store' }).end();
  // nur die Dateien der Seite selbst: was index.html lädt, dazu die Statistik
  const name = u.pathname === '/' ? 'index.html' : u.pathname.slice(1), art = ART[path.extname(name)],
    frei = [...lies('index.html').matchAll(/(?:src|href)="([\w/-]+\.\w+)/g)].map(m => m[1]);
  if (!art || !['index.html', 'stats.json', ...frei].includes(name) || !fs.existsSync(path.join(WURZEL, name)))
    return antworte(q, r, 404, 'Gibt es hier nicht');
  antworte(q, r, 200, fs.readFileSync(path.join(WURZEL, name)), art);
}

const horcher = http.createServer((q, r) => {
  if (!EIGEN.test(q.headers.host || '')) return antworte(q, r, 403, 'Nur von diesem Rechner');
  const u = new URL(q.url, 'http://lokal');
  if (u.pathname === '/konto') return konto(q, r);
  if (q.method !== 'GET' && q.method !== 'HEAD') return antworte(q, r, 405, 'Nur GET');
  if (u.pathname === '/status') return antworte(q, r, 200, ruf('status') || '{}', 'application/json');
  if (u.pathname === '/rangliste') return antworte(q, r, 200, ruf('rangliste') || '{}', 'application/json');
  seite(q, r, u);
});
horcher.on('upgrade', (q, draht, rest) => {
  draht.on('error', () => {});
  const nein = s => draht.end(`HTTP/1.1 ${s}\r\nConnection: close\r\n\r\n`),
    k = q.headers['sec-websocket-key'];
  if (!eigen(q)) return nein('403 Forbidden');
  if (q.url !== '/spiel' || !k || q.headers['sec-websocket-version'] !== '13') return nein('400 Bad Request');
  if (leitungen.size >= Math.min(G.leitungen, G.jeAnschluss)) return nein('429 Too Many Requests');
  const summe = crypto.createHash('sha1').update(k + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  draht.setNoDelay(true);
  draht.write(
    'HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n' +
      `Sec-WebSocket-Accept: ${summe}\r\n\r\n`
  );
  const l = { nr: naechste++, draht, puffer: Buffer.alloc(0), teil: null, vorrat: G.vorrat, zuletzt: zeit() / 1000 };
  leitungen.set(l.nr, l);
  ruf('rein', l.nr, 'lokal');
  draht.on('data', d => rahmen(l, d));
  draht.on('close', () => weg(l));
  if (rest.length) rahmen(l, rest);
});
horcher.on('error', e => {
  log(e.code === 'EADDRINUSE' ? `Port ${e.port} ist schon belegt. Nimm einen anderen: --port 8788` : String(e));
  process.exit(1);
});

fs.mkdirSync(DATEN, { recursive: true, mode: 0o700 });
ladeRegeln();
setInterval(() => {
  for (const l of [...leitungen.values()]) if (zeit() / 1000 - l.zuletzt > G.stille) trenne(l, 1001);
  ruf('pflege');
}, 5000);
for (const s of ['SIGINT', 'SIGTERM'])
  process.on(s, () => {
    ruf('ende'); // vor dem Ausschalten die Welten sichern
    log('Testserver beendet');
    process.exit(0);
  });
horcher.listen(Number(option('port', 8787)), '127.0.0.1', () => {
  log(`Seite und Testserver laufen: http://127.0.0.1:${horcher.address().port}`);
  log(`Testdaten liegen in ${DATEN}. Nach Änderungen am Code neu starten, Beenden mit Strg+C.`);
});
