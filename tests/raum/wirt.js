'use strict';
/* Wofür: spielt für die Serverdateien das Mac-Programm (server.swift): Leitungen, Dateien, Uhr und Verschlüsselung.
   Bietet: wirt, dazu TEST.post (was der Server verschickt) und TEST.dateien (was er gespeichert hat).
   Braucht: raum/fest.js davor. */
TEST.post = [];
TEST.dateien = {};
TEST.antworten = [];
TEST.weiter = ms => {
  TEST.uhr += ms;
  dienst.tick(ms / 1000);
};
var wirt = {
  sende(nr, text) {
    TEST.post.push([nr, text]);
  },
  // wie das echte Programm: gleich abmelden
  trenne(nr, code) {
    TEST.post.push([nr, code]);
    dienst.raus(nr);
  },
  log(s) {
    if (/Fehler|ging nicht/.test(s)) TEST.fehler.push(s);
  },
  lade: name => TEST.dateien[name] || null,
  speichere(name, text) {
    TEST.dateien[name] = text;
    return true;
  },
  takt() {},
  zeit: () => TEST.uhr,
  antwort(nr, code, text) {
    TEST.antworten.push([nr, code, text]);
  },
  /* Kein echter Schutz, nur gleichbleibend: Hier geht es um die Regeln, nicht um die Verschlüsselung */
  hash(passwort, salz, runden, id) {
    TEST.rechnet = [id, 'x' + salz + passwort];
    return true;
  },
  sha(t) {
    let h = 7;
    for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619) >>> 0;
    return 'h' + h + t.length;
  },
  gleich: (a, b) => a === b,
  zufall(n) {
    const Z = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
    let s = '';
    for (let i = 0; i < Math.ceil((n * 4) / 3); i++) s += Z[Math.floor(Math.random() * 64)];
    return s;
  },
};
