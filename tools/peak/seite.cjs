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
// Alte Stände, in denen alles noch in der Seite steht, kommen unverändert heraus. Die Spieldaten stehen in ihrer Datei dichter geschrieben
// (dicht(), ein Viertel weniger zu laden) und setzen sich beim Laden selbst zusammen; hier kommen sie wieder als window.HFH_RAW = {…}; heraus.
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
  const raw = klar(get(m[1])), base = get('peak-meta-base.js');
  if (!raw || !base) throw new Error(`Peak-Seite: ${raw ? 'peak-meta-base.js' : m[1]} fehlt (python3 tools/peak-schlank.py)`);
  const rest = s.slice(m.index + m[0].length).replace(TAG('meta'), '');
  return s.slice(0, m.index) + '<script>' + raw + base.replace(KOPF, '').replace(/\n$/, '') + '</script>' + rest;
}

// ---- Spieldaten dichter schreiben. Zwei Tabellen stehen spaltenweise, damit sich gleiche Dinge folgen: die Grundwerte je Stufe (R.stages: Spalte ->
// Teiler, Werte der ersten Stufe, dann je Stufe ein Faktor pro Seltenheit und was daran fehlt) und die Skills (R.characters[].skills).
// auf() läuft auf der Seite und in ihren Workern, darum ohne Neues aus der Sprache
const auf = function (R, G, K) {
  var i, k, n = 0, C = R.characters, art = {}, L = function (t) { return t.split(','); };
  if (G) {
    C.forEach(function (c) { art[c.id] = c.rarity; });
    G.id.forEach(function (id) { for (R.stages[id] = [], k = 0; k < G.n; k++) R.stages[id].push({}); });
    for (i in G.s) (function (sp, t, erste, mehr) {
      mehr.unshift([{}, erste]); erste = L(erste);
      mehr.forEach(function (m, stufe) { L(m[1]).forEach(function (x, j) {
        if (x !== '') R.stages[G.id[j]][stufe][sp] = t * (stufe ? Math.round(erste[j] * m[0][art[G.id[j]]]) + +x : +x);
      }); });
    })(i, G.s[i][0], G.s[i][1], G.s[i].slice(2));
  }
  if (K) C.forEach(function (c, j) {
    c.skills = {}; L(K.f[K.z[j]]).forEach(function (name) { var o = c.skills[name] = {}; for (k in K.s) o[k] = K.s[k][n]; n++; });
  });
};
const RAW = 'window.HFH_RAW = ', js = o => JSON.stringify(o).replace(/<\//g, '<\\/');
const lauf = text => { const w = {}; w.window = w; vm.runInNewContext(text, w); return JSON.stringify(w.HFH_RAW); };
// Dateitext (auch der dichte) -> 'window.HFH_RAW = {…};\n'
const klar = text => { if (!text) return text; const s = text.replace(KOPF, ''); return s.includes('\n(function (R, G, K) {') ? RAW + lauf(s).replace(/<\//g, '<\\/') + ';\n' : s; };
// 'window.HFH_RAW = {…};\n' -> dichter Text; kommt beim Zusammensetzen nicht genau dasselbe heraus, bleibt der Text, wie er ist
function dicht(text) {
  const s = klar(text), R = JSON.parse(s.slice(RAW.length).replace(/;\s*$/, '')), art = {}, soll = JSON.stringify(R);
  let G = null, K = null;
  const ids = Object.keys(R.stages || {}), n = ids.length && R.stages[ids[0]].length;
  if (n && ids.every(i => R.stages[i].length === n)) {
    for (const c of R.characters) art[c.id] = c.rarity;
    G = {id: ids.map(Number), n, s: {}};
    for (const sp of new Set(ids.flatMap(i => R.stages[i].flatMap(Object.keys)))) {
      const wert = (i, k) => R.stages[i][k][sp], alle = ids.flatMap(i => R.stages[i].map(x => x[sp])), t = alle.every(v => v == null || v % 100 === 0) ? 100 : 1;
      const erste = ids.map(i => wert(i, 0) == null ? '' : wert(i, 0) / t), zeile = [t, erste.join()];
      for (let k = 1; k < n; k++) {
        const je = {}, q = {};
        ids.forEach((i, j) => { if (+erste[j] && wert(i, k) != null) (je[art[i]] = je[art[i]] || []).push(wert(i, k) / t / erste[j]); });
        for (const a in je) q[a] = +je[a].sort((x, y) => x - y)[je[a].length >> 1].toFixed(5);     // der mittlere Faktor dieser Seltenheit
        zeile.push([q, ids.map((i, j) => wert(i, k) == null ? '' : wert(i, k) / t - Math.round(erste[j] * q[art[i]])).join()]);
      }
      G.s[sp] = zeile;
    }
    R.stages = {};
  }
  const alle = R.characters.flatMap(c => Object.values(c.skills || {})), felder = alle.length ? Object.keys(alle[0]) : [];
  if (felder.length && R.characters.every(c => c.skills) && alle.every(x => Object.keys(x).join() === felder.join())) {
    const f = [], z = R.characters.map(c => { const x = Object.keys(c.skills).join(); if (!f.includes(x)) f.push(x); c.skills = 0; return f.indexOf(x); });
    K = {f, z, s: {}}; for (const x of felder) K.s[x] = alle.map(a => a[x]);
  }
  const neu = `${RAW}${js(R)};\n(${auf})(window.HFH_RAW, ${js(G)}, ${js(K)});\n`;
  let gut = false; try { gut = lauf(neu) === soll; } catch (e) { /* dann der einfache Text */ }
  return gut ? neu : s;
}

// neue Spieldaten (tools/sim/sync.cjs): peak/data/raw.<Prüfsumme>.js schreiben wie tools/peak-schlank.py, die alte Fassung entfernen -> {name, alt}
function schreibRaw(dir, klartext) {
  const text = dicht(klartext), d = path.join(dir, 'data'), name = `raw.${crypto.createHash('sha1').update(text).digest('hex').slice(0, 10)}.js`; let alt = null;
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

module.exports = Object.assign(seite, {datei, klar, dicht, schreibRaw, metaText});
if (require.main === module) {
  if (process.argv[2] === '--meta-text') process.stdout.write(metaText(path.resolve(process.argv[3] || path.join(__dirname, '..', '..', 'peak'))));
  else if (process.argv[2] === '--raw-text') process.stdout.write(dicht(fs.readFileSync(0, 'utf8')));     // Text der Spieldaten auf der Eingabe
  else { console.log('Aufruf: node tools/peak/seite.cjs --meta-text [Ordner der Peak-Seite] | --raw-text < Spieldaten'); process.exit(2); }
}
