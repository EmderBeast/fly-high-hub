#!/usr/bin/env node
// Die Peak-Seite als ein Text, so wie die Werkzeuge sie lesen (23.12.2026).
//
// Zwei Datenblöcke stehen nicht mehr in peak/index.html (tools/peak-schlank.py lagert sie aus):
//   window.HFH_RAW    die Spieldaten   -> peak/data/raw.<Prüfsumme>.js
//   window.PEAK_META  die Meta-Teams   -> peak/peak-meta-base.js (Grundstand). Die Seite selbst lädt den fertigen Stand
//                     peak/data/meta.<Prüfsumme>.js: Grundstand + peak-meta-li, -time, -sub-fix, -res, -cal, schon zusammengerechnet.
// seite() setzt beide Blöcke wieder an ihren alten Platz. Werkzeuge lesen die Seite darum nie direkt, sondern so:
//
//   const page = require('./seite.cjs')(<Ordner der Peak-Seite>);          auch: seite(datei => text), z. B. für alte Git-Stände
//
// Alte Stände, in denen alles noch in der Seite steht, kommen unverändert heraus.
// Den fertigen Meta-Stand rechnet dieses Skript, geschrieben wird er von python3 tools/peak-schlank.py (nach jeder Änderung an peak-meta-*.js
// oder peak-sub-fix.js laufen lassen):   node tools/peak/seite.cjs --meta-text [Ordner]
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const TAG = p => new RegExp(`<script src="(data/${p}\\.[0-9a-f]{10}\\.js)"></script>`);
const KOPF = /^\/\* Peak: [^\n]*\*\/\n/;
const META = ['peak-meta-li.js', 'peak-meta-base.js', 'peak-meta-time.js', 'peak-sub-fix.js', 'peak-meta-res.js', 'peak-meta-cal.js'];

const leser = src => typeof src === 'function' ? src : f => { try { return fs.readFileSync(path.join(src, f), 'utf8'); } catch (e) { if (e.code === 'ENOENT') return null; throw e; } };
const datei = (seitentext, teil) => (TAG(teil).exec(seitentext) || [])[1] || null;

function seite(src) {
  const get = leser(src), s = get('index.html'), m = s && TAG('raw').exec(s);
  if (!m) return s;
  const raw = get(m[1]), base = get('peak-meta-base.js');
  if (!raw || !base) throw new Error(`Peak-Seite: ${raw ? 'peak-meta-base.js' : m[1]} fehlt (python3 tools/peak-schlank.py)`);
  const rest = s.slice(m.index + m[0].length).replace(TAG('meta'), '');
  return s.slice(0, m.index) + '<script>' + raw.replace(KOPF, '') + base.replace(KOPF, '').replace(/\n$/, '') + '</script>' + rest;
}

// neue Spieldaten (tools/sim/sync.cjs): peak/data/raw.<Prüfsumme>.js schreiben wie tools/peak-schlank.py, die alte Fassung entfernen -> {name, alt}
function schreibRaw(dir, text) {
  const d = path.join(dir, 'data'), name = `raw.${crypto.createHash('sha1').update(text).digest('hex').slice(0, 10)}.js`; let alt = null;
  for (const f of fs.readdirSync(d)) if (/^raw\.[0-9a-f]{10}\.js$/.test(f) && f !== name) { alt = f; fs.unlinkSync(path.join(d, f)); }
  fs.writeFileSync(path.join(d, name), '/* Peak: Spieldaten (window.HFH_RAW), von tools/peak-schlank.py ausgelagert. Nicht von Hand ändern. */\n' + text);
  return {name, alt};
}

// der fertige Stand der Meta-Teams: die Dateien laufen in derselben Reihenfolge wie früher auf der Seite
function metaText(dir) {
  const c = {console: {log() {}, warn() {}}}; c.window = c; c.globalThis = c; vm.createContext(c);
  for (const f of META) vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), c, {filename: f});
  const M = c.PEAK_META, n = M.seeds, nA = M.atk.length, nD = M.def.length, res = M.res;
  // Siegquoten als Tabelle (je Angriff eine Zeile, je Verteidigung die Siege von n Matches); die Seite liest nur [Angriff, Verteidigung, Quote]
  const voll = res.length === nA * nD && res.every((r, k) => r[0] === Math.floor(k / nD) && r[1] === k % nD && r[2] === +(Math.round(r[2] * n) / n).toFixed(4));
  const zeilen = Array.from({length: nA}, (_, i) => res.slice(i * nD, (i + 1) * nD).map(r => Math.round(r[2] * n)));
  const ziel = JSON.stringify(Object.assign({}, M, {res: res.map(r => r.slice(0, 3))}));
  const esc = o => JSON.stringify(o).replace(/<\//g, '<\\/');
  const text = `window.PEAK_META = ${esc(Object.assign({}, M, {res: voll ? [] : res.map(r => r.slice(0, 3))}))};\n` + (voll
    ? `(function (M, n, w) { w.forEach(function (z, i) { z.forEach(function (k, j) { M.res.push([i, j, +(k / n).toFixed(4)]); }); }); })(window.PEAK_META, ${n}, ${JSON.stringify(zeilen)});\n` : '');
  const p = {}; p.window = p; vm.runInNewContext(text, p);
  if (JSON.stringify(p.PEAK_META) !== ziel) throw new Error('peak/data/meta: der fertige Stand ergibt nicht dasselbe wie die einzelnen Dateien');
  return text;
}

module.exports = Object.assign(seite, {datei, schreibRaw, metaText});
if (require.main === module) {
  if (process.argv[2] === '--meta-text') process.stdout.write(metaText(path.resolve(process.argv[3] || path.join(__dirname, '..', '..', 'peak'))));
  else { console.log('Aufruf: node tools/peak/seite.cjs --meta-text [Ordner der Peak-Seite]'); process.exit(2); }
}
