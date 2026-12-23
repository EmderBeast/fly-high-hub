#!/usr/bin/env node
// Leichte Fassungen für den Start des Wikis (23.12.2026), abgeleitet, nie von Hand ändern:
//
//   wiki/lib/werte.js   die kleinen Rechnungen (Werte je Level, Memories, Coaches, Potential-Listen), Wort für Wort aus
//                       wiki/lib/engine.js geholt. Den Motor selbst (174 KB) lädt das Wiki erst für die Team-Wertung.
//   wiki/lib/hfh-kern.js  was die Startseite aus wiki/lib/hfh-data.js zeigt (14 statt 119 KB), die vollen Daten kommen mit der
//                       ersten anderen Seite dazu. Braucht die Startseite einmal mehr, hier in KERN eintragen.
//   wiki/lib/tr-kern-*.js  die Übersetzungen dieser Texte aus wiki/lib/tr-game.js, je Sprache eine Datei (15 statt 238 KB)
//
//   node tools/wiki/leicht.cjs           neu bauen (nach neuen Spieldaten oder einem neuen Kern: wiki/lib/hfh-data.js, tr-game.js, engine.js)
//   node tools/wiki/leicht.cjs --check   nichts schreiben; Exit 1, wenn eine Datei nicht zu ihrer Quelle passt
//
// Der Prüfer läuft in tools/hub/leicht-wiki-test.cjs mit, gebaut wird auch in .github/workflows/discord.yml.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const LIB = path.join(__dirname, '..', '..', 'wiki', 'lib'), lies = (f) => fs.readFileSync(path.join(LIB, f), 'utf8');
const laden = (...dateien) => { const c = { console, URL, URLSearchParams }; c.window = c; vm.createContext(c); for (const f of dateien) vm.runInContext(lies(f), c, { filename: f }); return c; };

// ---------------------------------------------------------------- werte.js
// Gebraucht wird, was builder.js und wiki.js als H.name aufrufen, dazu alles, worauf diese Teile selbst zeigen (HFH.name).
// Nur mit dem Motor: rating (Team-Wertung). DATA setzt loadData.
const NUR_MOTOR = new Set(['rating', 'DATA']);
function werte() {
  const { HFH } = laden('engine.js'), namen = new Set(), offen = [];
  for (const f of ['builder.js', 'wiki.js']) for (const m of lies(f).matchAll(/(?<![\w$.])H\.([A-Za-z_]\w*)/g)) offen.push(m[1]);
  // Werte als Quelltext: Funktionen wörtlich, alles andere als JSON
  const text = (v) => typeof v === 'function' ? v.toString() : Array.isArray(v) ? '[' + v.map(text).join(',') + ']'
    : v && typeof v === 'object' ? '{' + Object.entries(v).map(([k, x]) => (/^([A-Za-z_]\w*|\d+)$/.test(k) ? k : JSON.stringify(k)) + ':' + text(x)).join(',') + '}' : JSON.stringify(v);
  const teile = [];
  while (offen.length) {
    const n = offen.shift(); if (namen.has(n) || NUR_MOTOR.has(n)) continue; namen.add(n);
    if (!(n in HFH)) throw new Error('H.' + n + ' gibt es in wiki/lib/engine.js nicht');
    const t = text(HFH[n]); teile.push([n, t]);
    for (const m of t.matchAll(/\bHFH\.([A-Za-z_]\w*)/g)) offen.push(m[1]);
  }
  const aus = '/* Erzeugt von tools/wiki/leicht.cjs aus lib/engine.js, nicht von Hand ändern: die kleinen Rechnungen des Wikis.\n'
    + '   Der Motor selbst lädt erst, wenn die Team-Wertung gebraucht wird (motor() in lib/builder.js). */\n'
    + '(function (root) {\n"use strict";\nconst HFH = root.HFH = root.HFH || {}, STATS = ' + JSON.stringify(HFH.C.STATS) + ';\n'
    + teile.sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([n, t]) => `HFH.${n} = ${t};\n`).join('') + '})(window);\n';
  if (aus.length > 40000) throw new Error(`werte.js wird ${aus.length} Zeichen groß: ein H.name in builder.js/wiki.js zieht den halben Motor nach. Solche Stellen über motor() laden und in NUR_MOTOR eintragen.`);
  return aus;
}

// ---------------------------------------------------------------- hfh-kern.js
// Alle Einträge in derselben Reihenfolge, aber nur diese Felder. Fähigkeiten nur für SP und UR („Spieler des Tages“): Namen und Tags,
// dazu Text und Werte der einen, die dort ausgeschrieben steht (S4, sonst S1).
const KERN = { characters: ['id', 'name', 'pos', 'rarity', 'school', 'specialty'], memories: ['id', 'name', 'rarity'], coaches: ['id', 'name', 'school'], bonds: ['id'], collections: ['id'], collectionsJp: ['id'] };
const KERN_DAZU = ['version', 'schools'];
function auszug() {
  const R = laden('hfh-data.js').HFH_RAW, nur = (x, felder) => Object.fromEntries(felder.filter((f) => f in x).map((f) => [f, x[f]]));
  // Was fehlt, mit einem leeren Ersatz gleicher Art, damit nichts abstürzt
  const leer = (v) => (Array.isArray(v) ? [] : v && typeof v === 'object' ? {} : typeof v === 'string' ? '' : null);
  const fehlt = (liste, da) => { const o = {}; for (const x of liste) for (const k in x) if (!da.includes(k) && (o[k] == null)) o[k] = leer(x[k]); return o; };
  const K = nur(R, KERN_DAZU), F = { D: fehlt([R], [...KERN_DAZU, ...Object.keys(KERN)]) };
  for (const l in KERN) { K[l] = R[l].map((x) => nur(x, KERN[l])); F[l] = fehlt(R[l], KERN[l]); }
  F.skill = fehlt(R.characters.flatMap((c) => Object.values(c.skills)), ['name', 'tags']); F.skills = { R2: null, R4: null };
  R.characters.forEach((c, i) => {
    if (!['SP', 'UR'].includes(c.rarity)) return; const s = K.characters[i].skills = {}, voll = c.skills.S4 ? 'S4' : 'S1';
    for (const k of ['S1', 'S2', 'S3', 'S4']) if (c.skills[k]) s[k] = nur(c.skills[k], k === voll ? ['name', 'desc', 'params', 'tags'] : ['name', 'tags']);
  });
  return { K, F };
}
function kern() {
  const { K, F } = auszug();
  return '/* Erzeugt von tools/wiki/leicht.cjs aus lib/hfh-data.js, nicht von Hand ändern: was die Startseite des Wikis zeigt.\n'
    + '   Die vollen Daten füllen dieselben Objekte später auf (voll() in lib/builder.js). */\n'
    + 'window.HFH_RAW=' + JSON.stringify(K) + ';\n'
    + '// Fragt jemand nach einem Feld, das hier fehlt, steht es in HFH_KERN.fehlt: dann holt HFHLade die vollen Daten und baut die Seite neu.\n'
    + '(function(){var W=window.HFH_KERN={fehlt:""},F=' + JSON.stringify(F) + ',P={},R=HFH_RAW;\n'
    + 'Object.keys(F).forEach(function(n){P[n]={};Object.keys(F[n]).forEach(function(k){Object.defineProperty(P[n],k,{get:function(){W.fehlt=W.fehlt||n+"."+k;return F[n][k]}})})});\n'
    + 'function an(x,n){Object.setPrototypeOf(x,P[n])}\n'
    + Object.keys(KERN).map((l) => 'R.' + l + '.forEach(function(x){an(x,"' + l + '")' + (l === 'characters' ? ';if(x.hasOwnProperty("skills")){an(x.skills,"skills");for(var k in x.skills)an(x.skills[k],"skill")}' : '') + '});').join('\n')
    + '\nan(R,"D")})();\n';
}

// ---------------------------------------------------------------- tr-kern-de.js, -es, -fr, -pt
// Jeder Text des Auszugs, bei Spielern auch Name und Zusatz einzeln (cName in builder.js). 0 = ohne Übersetzung, auch in tr-game.js.
function trKern(sprache) {
  const { HFH_GTR } = laden('tr-game.js'), { K } = auszug(), T = {};
  const dazu = (x) => {
    if (x && typeof x === 'object') return Object.values(x).forEach(dazu); if (typeof x !== 'string' || !/[a-z]/i.test(x)) return;
    const e = HFH_GTR[x]; T[x] = e && e[sprache] ? { [sprache]: e[sprache] } : 0;
  };
  dazu(K); K.characters.forEach((c) => dazu((/^(.*) \(([^()]+)\)$/.exec(c.name) || []).slice(1)));
  return '/* Erzeugt von tools/wiki/leicht.cjs aus lib/tr-game.js, nicht von Hand ändern: die Texte aus lib/hfh-kern.js in dieser Sprache. */\n'
    + 'window.HFH_GTR=window.HFH_GTR_KERN=' + JSON.stringify(T) + ';\n';
}

const DATEIEN = { 'werte.js': werte, 'hfh-kern.js': kern };
for (const s of ['de', 'es', 'fr', 'pt']) DATEIEN[`tr-kern-${s}.js`] = () => trKern(s);
const pruefen = process.argv.includes('--check'); let schlecht = 0;
for (const [f, bau] of Object.entries(DATEIEN)) {
  const neu = bau(), alt = fs.existsSync(path.join(LIB, f)) ? lies(f) : '';
  if (neu === alt) { console.log(`wiki/lib/${f}: passt (${(neu.length / 1024).toFixed(1)} KB)`); continue; }
  if (pruefen) { schlecht++; console.log(`wiki/lib/${f}: passt nicht mehr zur Quelle. Bitte „node tools/wiki/leicht.cjs“ laufen lassen und mit einchecken.`); continue; }
  fs.writeFileSync(path.join(LIB, f), neu); console.log(`wiki/lib/${f}: neu gebaut (${(neu.length / 1024).toFixed(1)} KB)`);
}
process.exit(schlecht ? 1 : 0);
