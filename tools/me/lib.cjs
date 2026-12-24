// Gemeinsame Auszüge aus den großen Hub-Dateien für "For you" (me/) und den Meta-Bericht (15.12.2026).
// Alles ohne npm: JSON-Blöcke werden mit einem kleinen Klammer-Zähler herausgeschnitten, JS-Dateien laufen in vm.
// Jede Funktion bekommt den Dateiinhalt als Text, damit der Meta-Bericht dieselben Auszüge auch aus älteren
// Git-Ständen (git show <rev>:<pfad>) holen kann.
'use strict';
const vm = require('vm');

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
    bestAvg: jsonAfter(html, 'HFH.BEST_AVG =') || null,
    // mit welchen Bestteams die Tierliste gerechnet ist (Fassungen der Reiter), ihre Punkte und um wie viel die neueren besser sind
    tl3: { base: jsAfter(html, 'const TL3_BASE =') || {}, avg: jsAfter(html, 'const TL3_AVG =') || {}, neu: jsAfter(html, 'const TL3_NEW =') || {} },
    glRelease: jsAfter(html, 'HFH.GL_RELEASE =') || {},
    chars: (data.characters || []).map(c => ({ id: c.id, name: c.name, pos: c.pos, rarity: c.rarity, school: c.school, spec: c.specialty || [] })),
    best
  };
}
// Hat ein Reiter von „Beste Teams“ heute ein neueres Team als das, mit dem die Tierliste gerechnet ist?
const newer = (C, k) => { const t = C.bestAvg && C.bestAvg.tabs[k], b = Object.assign({}, ...Object.values(C.tl3.base))[k]; return !!(t && b && t.v !== b); };
// Punkte der Bestteams (durchschnittliche Potentials), die in der Tierliste 100 % sind, je Reiter
function listAvg(C) {
  return Object.fromEntries(Object.entries((C.bestAvg && C.bestAvg.tabs) || {}).map(([k, t]) => {
    if (!newer(C, k)) return [k, t.avg];
    if (!C.tl3.avg[k]) throw new Error(`cc/index.html: „Beste Teams“ ${k} hat ein neueres Team als die Tierliste, in TL3_AVG fehlen die Punkte des Teams davor`);
    return [k, C.tl3.avg[k]];
  }));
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

module.exports = { jsonAfter, jsAfter, cc, shortNamer, peak, PEAK_FILES, wikiVar, newer, listAvg };
