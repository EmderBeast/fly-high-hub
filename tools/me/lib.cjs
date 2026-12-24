// Gemeinsame Auszüge aus den großen Hub-Dateien für "For you" (me/) und den Meta-Bericht (15.12.2026).
// Alles ohne npm: JSON-Blöcke werden mit einem kleinen Klammer-Zähler herausgeschnitten, JS-Dateien laufen in vm.
// Jede Funktion bekommt den Dateiinhalt als Text, damit der Meta-Bericht dieselben Auszüge auch aus älteren
// Git-Ständen (git show <rev>:<pfad>) holen kann.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');

// JSON-Objekt/Array, das direkt nach `marker` beginnt
function jsonAfter(s, marker) {
  const i0 = s.indexOf(marker); if (i0 < 0) return null;
  let i = i0 + marker.length; while (/\s/.test(s[i])) i++;
  const open = s[i], close = open === '{' ? '}' : open === '[' ? ']' : null; if (!close) return null;
  let d = 0, j = i;
  for (; j < s.length; j++) {
    const c = s[j];
    if (c === '"') { j++; while (j < s.length && s[j] !== '"') { if (s[j] === '\\') j++; j++; } continue; }
    if (c === open) d++; else if (c === close) { d--; if (!d) { j++; break; } }
  }
  try { return JSON.parse(s.slice(i, j)); } catch (e) { return null; }
}
// JS-Ausdruck bis zum ersten `;` auf Klammer-Ebene 0 (für Objekte mit '…'-Texten wie VERSION_CODE)
function jsAfter(s, marker) {
  const i0 = s.indexOf(marker); if (i0 < 0) return null;
  const i = i0 + marker.length; let d = 0, j = i, q = null;
  for (; j < s.length; j++) {
    const c = s[j];
    if (q) { if (c === '\\') j++; else if (c === q) q = null; continue; }
    if (c === '"' || c === "'" || c === '`') { q = c; continue; }
    if ('{[('.includes(c)) d++; else if ('}])'.includes(c)) d--; else if (c === ';' && d === 0) break;
  }
  try { return vm.runInNewContext('(' + s.slice(i, j) + ')'); } catch (e) { return null; }
}

// ---- CC-Simulator (cc/index.html)
function cc(html) {
  const data = jsonAfter(html, '<script type="application/json" id="hfh-data">') || { characters: [] };
  const best = {};
  for (const k of ['b_g_r', 'b_g_p', 'b_g_q', 'b_g_b', 'b_jp_r', 'b_jp_p', 'b_jp_q', 'b_jp_b']) {
    const t = jsonAfter(html, 'const BEST_' + k.toUpperCase() + ' =');
    if (!t) continue;
    const ids = o => o && o.id ? +o.id : null;
    best[k] = { s: [1, 2, 3, 4, 5, 6].map(p => ids(t.slots && t.slots[p])), li: ids(t.libero), bench: (t.bench || []).map(ids).filter(Boolean),
      subs: (t.subs || []).filter(x => x && x.in).map(x => ({ r: x.afterRally, out: +x.out, in: +x.in })), coach: t.coach && t.coach.id ? +t.coach.id : null };
  }
  return {
    version: jsAfter(html, 'HFH.VERSION =') || '',
    vcode: jsAfter(html, 'HFH.VERSION_CODE =') || {},
    given: jsAfter(html, 'HFH.GIVEN =') || [],
    tier2: jsonAfter(html, 'HFH.TIER2 =') || null,
    pteam: jsonAfter(html, 'HFH.PTEAM =') || null,   // die Teams hinter der Tierliste, je Karte und Boss-Typ eins
    bestAvg: jsonAfter(html, 'HFH.BEST_AVG =') || null,
    // mit welchen Bestteams die Tierliste gerechnet ist (Fassungen der Reiter), und was seitdem neuer ist (um wie viel besser, Punkte der Teams davor)
    tl3: { base: jsAfter(html, 'const TL3_BASE =') || {}, neu: jsAfter(html, 'const TL3_NEW =') || {} },
    glRelease: jsAfter(html, 'HFH.GL_RELEASE =') || {},
    chars: (data.characters || []).map(c => ({ id: c.id, name: c.name, pos: c.pos, rarity: c.rarity, school: c.school, spec: c.specialty || [] })),
    best
  };
}
// Hat ein Reiter von „Beste Teams“ heute ein neueres Team als das, mit dem die Tierliste gerechnet ist?
// Dann sagt TL3_NEW, was sich geändert hat. Die Angaben gelten nur für genau diese Fassungen; passen sie nicht, bricht der Bau ab, statt still falsch zu rechnen.
function listNew(C, reg) {
  const T = (C.bestAvg && C.bestAvg.tabs) || {}, B = C.tl3.base[reg] || {}, ks = Object.keys(B).filter(k => T[k] && T[k].v !== B[k]), N = C.tl3.neu[reg]; if (!ks.length) return null;
  for (const k of ks) if (!N || (N.v || {})[k] !== T[k].v || ((N.avg || {})[k] || [])[0] !== B[k])
    throw new Error(`cc/index.html: „Beste Teams“ ${k} (Fassung ${T[k].v}) ist neuer als die Tierliste (Fassung ${B[k]}), TL3_NEW.${reg} fehlt oder gehört zu anderen Fassungen`);
  return N;
}
/* Neue Regeln im Simulator ändern Punkte: 4.63.327 nahm allen Global-Teams rund ein Zehntel. Vergleichen lassen sich darum nur Punkte aus derselben Fassung des Simulators.
   gemessen = was je Reiter bekannt ist: [Fassung davor, Fassung danach, wie viel vom neueren Team das ältere schafft], beide mit denselben Regeln gespielt. Das steht in TL3_NEW, wenn ver dort
   dieselbe Simulator-Fassung nennt wie bei „Beste Teams“, und gemerkt in tools/me/teams.json (davor)
   anteil = wie viel vom Bestteam von heute die ältere Fassung von schafft, notfalls über andere Fassungen, neben denen beide gemessen sind. null = das weiß niemand */
function gemessen(C, k, davor) {
  const t = C.bestAvg.tabs[k], N = C.tl3.neu[/^b_jp/.test(k) ? 'jp' : 'gl'] || {}, a = N.ver && N.ver === C.bestAvg.ver && (N.v || {})[k] === t.v && (N.avg || {})[k], alt = (davor || {})[k] || [];
  return a ? [[a[0], t.v, Math.round(1e6 * a[1] / t.avg) / 1e6], ...alt.filter(p => p[0] !== a[0] || p[1] !== t.v)] : alt;
}
function anteil(C, k, von, davor) {
  const P = gemessen(C, k, davor), M = new Map([[von, 1]]);   // M = wie viel von dieser Fassung die Fassung von schafft. Die kürzeste Kette zählt
  for (const x of M.keys()) for (const [a, b, q] of P) { if (a === x && !M.has(b)) M.set(b, M.get(x) * q); if (b === x && !M.has(a)) M.set(a, M.get(x) / q); }
  const x = M.get(C.bestAvg.tabs[k].v); return x === undefined ? null : x;
}
// Punkte der Bestteams (durchschnittliche Potentials), die in der Tierliste 100 % sind, je Reiter, mit den Regeln von heute
function listAvg(C, davor = GRUND().davor) {
  const T = (C.bestAvg && C.bestAvg.tabs) || {}, out = Object.fromEntries(Object.entries(T).map(([k, t]) => [k, t.avg]));
  for (const [reg, B] of Object.entries(C.tl3.base)) if (listNew(C, reg)) for (const k in B) if (T[k]) { const x = anteil(C, k, B[k], davor);
    if (x === null) throw new Error(`cc/index.html: TL3_NEW.${reg}: ver fehlt oder passt nicht. Die Punkte der Teams davor (${k}) zählen nur, wenn sie mit derselben Fassung des Simulators gemessen sind wie „Beste Teams“. Dann gehört ver: '${C.bestAvg.ver}' dazu`);
    out[k] = T[k].avg * x; }
  return out;
}
const GRUND = () => { const p = path.join(__dirname, 'teams.json'); return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : {}; };
// davor für tools/me/teams.json, solange „Beste Teams“ neuer ist als die Tierliste oder die Grundteams. Einmal gemerkt, gilt es auch noch, wenn der Simulator neue Regeln bekommt
function davorHeute(C, TM) {
  const T = (C.bestAvg && C.bestAvg.tabs) || {}, basis = Object.assign({}, ...Object.values(C.tl3.base)), out = {}; listAvg(C, TM.davor || {});
  for (const k in T) { const P = gemessen(C, k, TM.davor); if (P.length && (basis[k] !== T[k].v || (TM.stand || {})[k] !== T[k].v)) out[k] = P; }
  return out;
}
/* Die Grundteams (TM = tools/me/teams.json) stehen in Prozent des Bestteams, neben dem sie gemessen sind: stand = seine Fassung, avg = seine Punkte. Seitdem kann zweierlei anders sein:
     teil   „Beste Teams“ zeigt ein anderes Team (neu = diese Reiter). Die Grundteams rutschen um seinen Vorsprung nach unten, nie nach oben. offen = die zwei Teams hat niemand mit denselben
            Regeln gemessen, dann zählt der Abstand der Punkte, wie sie dastehen
     regel  Dasselbe Team macht andere Punkte, weil der Simulator neue Regeln hat. 100 % bleiben 100 % */
function rutsch(C, TM) {
  const T = (C.bestAvg && C.bestAvg.tabs) || {}, out = { teil: {}, regel: {}, neu: [], offen: [] };
  for (const k in T) { const damals = (TM.avg || {})[k], von = (TM.stand || {})[k]; if (!damals || !T[k].avg) continue;
    const x = anteil(C, k, von, TM.davor); if (x === null) out.offen.push(k); if (von !== T[k].v) out.neu.push(k); else out.regel[k] = T[k].avg / damals;
    out.teil[k] = Math.min(1, x === null ? damals / T[k].avg : x); }
  return out;
}
function shortNamer(vcode, given) {
  const cap = s => s.split('-').map(w => w.charAt(0) + w.slice(1).toLowerCase()).join('-');
  return n => {
    const m = /^([A-Z'\- ]+?)(?: \((.+)\))?$/.exec(n || ''); if (!m) return n || '';
    const parts = m[1].trim().split(' '), g = parts[0], f = parts.length > 1 ? parts[parts.length - 1] : parts[0];
    const v = m[2] ? (vcode[m[2]] || m[2]) : '';
    return (given.includes(g) ? cap(g) : cap(f)) + (v ? ' ' + v : '');
  };
}

// ---- Peak (peak/index.html + Zusatzdateien in der Reihenfolge der Seite)
const PEAK_FILES = ['peak-meta-li.js', 'peak-tier-data-v2.js', 'peak-meta-time.js', 'peak-sub-fix.js', 'peak-meta-res.js', 'peak-meta-cal.js'];
function peak(html, files) {
  const M = jsonAfter(html, 'window.PEAK_META = '); if (!M) return null;
  const win = { PEAK_META: M, HFH: {}, console: { log() {}, warn() {} } }; win.window = win;
  const ctx = vm.createContext(win);
  for (const f of PEAK_FILES) if (files[f]) try { vm.runInContext(files[f], ctx, { filename: f }); } catch (e) { /* ältere Stände: Datei fehlt oder passt nicht */ }
  return { meta: M, tier: win.HFH.PEAK_TIER || null };
}

// ---- Wiki: Release-Plan (wiki/lib/release.js), Codes (wiki/lib/codes.js), Videos (wiki/lib/vidmeta.js)
function wikiVar(src, name) {
  const win = {}; win.window = win;
  try { vm.runInNewContext(src, win); } catch (e) { return null; }
  return win[name] || null;
}

// Woran erkennt man ein Team der Peak-Meta wieder, auch wenn die Liste neu sortiert ist? Seite (atk, def), Startaufstellung, Libero, Bank (tools/me/teams.json)
const peakSig = (seite, s, li, bank) => [seite, s.map(id => id || 0).join(','), li || 0, bank.join(',')].join('|');
module.exports = { jsonAfter, jsAfter, cc, shortNamer, peak, PEAK_FILES, wikiVar, listNew, listAvg, anteil, davorHeute, rutsch, peakSig };
