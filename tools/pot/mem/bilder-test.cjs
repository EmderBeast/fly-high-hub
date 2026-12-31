// Zeigen die Vorschaubilder der Build-Links den Aufbau, der auf der Potential-Seite steht? (25.12.2026, Emder: „schau auch, dass die Bilder zu den Links der
// Potentials-Builds immer mit geupdated werden“). og.cjs rechnet je Karte aus, was auf dem Bild stehen muss; img/build/index.json merkt sich, was gezeichnet wurde.
// Rot heißt: node tools/pot/mem/shots.cjs veraltet laufen lassen (zeichnet nur die genannten Bilder) und mit in denselben Pull Request nehmen.
// Run: node tools/pot/mem/bilder-test.cjs   (ohne Browser, rund 2 Sekunden)
'use strict';
const fs = require('fs'), path = require('path'), {cards, outdated} = require('./og.cjs');
const ROOT = path.join(__dirname, '..', '..', '..'), J = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };

const now = cards(), list = J('img/build/index.json');
ok(Object.keys(now.cc).length > 150 && Object.keys(now.peak).length > 150, `og.cjs kennt den Inhalt von ${Object.keys(now.cc).length} Bildern für CC und ${Object.keys(now.peak).length} für Peak`);
const old = outdated(list, now);
ok(!old.length, old.length ? `${old.length} Bilder zeigen nicht mehr den Aufbau der Seite (${old.slice(0, 6).map(x => `${x.mode} ${x.id} ${x.why}`).join(', ')}): node tools/pot/mem/shots.cjs veraltet` : 'jedes Bild zeigt den Aufbau, der auf der Seite steht');

// In einem Jahr sind Karten in Global, die heute noch „Global 6 Jan 2027“ tragen: Das Bild nennt den festen Tag und bleibt gleich
const later = cards(Date.now() + 365 * 864e5), moved = Object.keys(now).flatMap(m => Object.keys(now[m]).filter(k => (later[m][k] || {}).h !== now[m][k].h).map(k => `${m} ${k}`));
ok(!moved.length, `der Inhalt der Bilder hängt nicht vom Tag ab${moved.length ? ': ' + moved.slice(0, 8).join(', ') : ''}`);

// Der Vergleich merkt auch wirklich etwas: anderer Inhalt, fehlendes Bild, Karte gibt es nicht mehr
const id = Object.keys(now.cc)[0], copy = {cc: {}, peak: {}}; for (const m in now) for (const k in now[m]) copy[m][k] = {...now[m][k]};
const probe = change => { const l = JSON.parse(JSON.stringify(copy)); change(l); return outdated(l, now).filter(x => x.mode === 'cc').map(x => `${x.id} ${x.why}`).join(); };
ok(probe(() => {}) === '', 'gleicher Inhalt: nichts zu tun');
ok(probe(l => { l.cc[id].h = 'x'; }) === `${id} Inhalt geändert`, 'anderer Aufbau: das Bild wird gemeldet');
ok(probe(l => { delete l.cc[id]; }) === `${id} kein Bild`, 'neue Karte ohne Bild: wird gemeldet');
ok(probe(l => { l.cc[9999] = {...l.cc[id]}; }) === '9999 Karte gibt es nicht mehr', 'Bild ohne Karte: wird gemeldet');

// Neuer Inhalt braucht eine neue Bildadresse, sonst zeigt Discord das alte Bild aus seinem Speicher
const src = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
ok(/\.jpg\?v=\$\{e\.h \|\|/.test(src('tools/pot/mem/link.js')) && /\.jpg\?v=\$\{e\.h \|\|/.test(src('tools/seiten/daten.cjs')), 'Build-Link und Spielerseite nehmen die Prüfsumme in die Bildadresse');
console.log(bad ? `\n${bad} FAILED` : '\nalles ok'); process.exit(bad ? 1 : 0);
