'use strict';
/* Der Testserver: Startet er, liefert er die Seite, kommt man in jedes Spiel, und bleiben Fremde draußen? */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), http = require('node:http');
const { spawn } = require('node:child_process');
const { SEITE, server } = require('./werkzeug.js');

const DATEN = fs.mkdtempSync(path.join(os.tmpdir(), 'testserver-'));
let prozess, adr, V;

function starte() {
  prozess = spawn(process.execPath, [path.join(__dirname, 'testserver.js'), '--port', '0', '--daten', DATEN]);
  return new Promise((gut, schlecht) => {
    let aus = '';
    const lies = t => {
      aus += t;
      const m = /http:\/\/127\.0\.0\.1:\d+/.exec(aus);
      if (m) gut(m[0]);
    };
    prozess.stdout.on('data', lies);
    prozess.stderr.on('data', lies);
    prozess.on('exit', () => schlecht(new Error('Der Testserver startet nicht: ' + aus)));
  });
}
const stoppe = () =>
  new Promise(f => {
    prozess.removeAllListeners('exit');
    prozess.on('exit', f);
    prozess.kill('SIGTERM');
  });
/* von Hand statt mit fetch: So lassen sich auch unsaubere Wege und fremde Namen schicken */
const hole = (weg, headers = {}) =>
  new Promise((gut, schlecht) => {
    http.get({ host: '127.0.0.1', port: new URL(adr).port, path: weg, headers }, r => {
      let text = '';
      r.on('data', t => (text += t));
      r.on('end', () => gut({ code: r.statusCode, kopf: r.headers, text }));
    }).on('error', schlecht);
  });
const konto = async (o, origin = adr) => {
  const r = await fetch(adr + '/konto', {
    method: 'POST', headers: { 'Content-Type': 'text/plain', Origin: origin }, body: JSON.stringify(o),
  });
  return { code: r.status, text: await r.text() };
};
/* Verbinden und bis zur ersten Antwort warten. Kommt keine, zurück mit dem Grund */
const spiele = (hallo, origin = adr) =>
  new Promise(f => {
    const w = new WebSocket(adr.replace('http', 'ws') + '/spiel', { headers: { Origin: origin } });
    w.onopen = () => w.send(JSON.stringify(hallo));
    w.onmessage = e => f({ w, m: JSON.parse(e.data) });
    w.onclose = e => f({ w, zu: e.code });
    w.onerror = () => f({ w, zu: 'nein' });
  });

test.before(async () => {
  adr = await starte();
  V = JSON.parse(server().dienst.status()).v;
});
test.after(async () => {
  await stoppe();
  fs.rmSync(DATEN, { recursive: true });
});

test('Die Startseite führt zum Testserver, alles andere bleibt verschlossen', async () => {
  const s = await hole('/');
  assert.equal(s.code, 302);
  assert.equal(s.kopf.location, '/?server=' + adr);
  assert.match((await hole(s.kopf.location)).text, /<title>Was Justus zockt/);
  for (const w of [...SEITE, 'style.css', 'stats.json']) assert.equal((await hole('/' + w + '?v=1')).code, 200, w);
  for (const w of ['/.git/config', '/../CLAUDE.md', '/server/raeume.js', '/%2e%2e/x.js', '/CLAUDE.md'])
    assert.equal((await hole(w)).code, 404, w);
  assert.equal((await hole('/status', { Host: 'boese.example' })).code, 403);
});

test('Jedes Spiel lässt sich online betreten', async () => {
  const offen = [];
  for (const [art, ...rest] of [['fn', 1, 1], ['f3', 1, 4], ['mc', 'U3'], ['mc', 'K3'], ['bf', 'halle', 0]]) {
    const a = await spiele(['hallo', V, art, 'Probe', ...rest]);
    assert.ok(a.m, `${art} ${rest}: getrennt mit ${a.zu}`);
    offen.push(a.w);
  }
  assert.deepEqual(JSON.parse((await hole('/status')).text), { v: V, fn: 1, f3: 1, mc: 2, bf: 1 });
  for (const w of offen) w.close();
});

test('Falsche Fassung und fremde Seiten kommen nicht hinein', async () => {
  assert.equal((await spiele(['hallo', V - 1, 'fn', 'Probe', 1, 1])).zu, 4000);
  assert.ok((await spiele(['hallo', V, 'fn', 'Probe', 1, 1], 'https://boese.example')).zu);
  assert.equal((await konto({ a: 'ich', t: 'x' }, 'https://boese.example')).code, 403);
});

test('Ein Konto übersteht den Neustart, das Passwort steht nirgends', async () => {
  const pw = 'Nur-ein-Test-4711';
  assert.equal((await konto({ a: 'neu', n: 'Probe', p: pw })).code, 201);
  await stoppe();
  const roh = fs.readFileSync(path.join(DATEN, 'konten.json'), 'utf8');
  assert.ok(roh.includes('Probe') && !roh.includes(pw));
  adr = await starte();
  assert.equal((await konto({ a: 'an', n: 'Probe', p: 'falsch-falsch-1' })).code, 401);
  assert.equal((await konto({ a: 'an', n: 'Probe', p: pw })).code, 200);
});
