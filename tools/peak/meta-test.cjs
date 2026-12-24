#!/usr/bin/env node
/* Ist die gespeicherte Peak-Meta (peak/peak-meta-cal.js) vollständig, und passt sie zu den Regeln der Seite? (24.12.2026)
   Die Tabelle entsteht in Stufen (metares12.js spielt, mkmetacal10.js schreibt, global.cjs sortiert). Fehlt eine Stufe, fällt es auf der Seite kaum auf:
   eine leere Paarung zählt still nicht mit, eine Abwehr mit fester Wahl des Angreifers steht zu hoch.      node tools/peak/meta-test.cjs   (etwa 5 s) */
'use strict';
const path = require('path'), {spawnSync} = require('child_process'), {HFH, D, M, T, ok, ende} = require('./seite.cjs')();
const live = l => l.map((c, i) => i).filter(i => !l[i].hist), nm = id => { const c = D.charById[id]; return c ? `${c.name || c.en || id} (${id})` : id; }, list = l => l.slice(0, 5).join('; ') + (l.length > 5 ? ` … (${l.length})` : '');

{ const r = spawnSync(process.execPath, [path.join(__dirname, 'global.cjs'), '--check'], {encoding: 'utf8'}); ok(r.status === 0, 'jedes Team steht richtig in der Global- oder der Japan-Liste' + (r.status ? ': ' + r.stdout.trim().split('\n').slice(-3).join(' | ') : '')); }

{ const seen = new Map(), bad = []; for (const r of M.res) { const k = r[0] + ':' + r[1]; if (seen.has(k)) bad.push('doppelt ' + k); seen.set(k, r); if (!M.atk[r[0]] || !M.def[r[1]]) bad.push('unbekannt ' + k); else if (!(r[2] >= 0 && r[2] <= 1) || Math.abs(r[2] * M.seeds - Math.round(r[2] * M.seeds)) > 0.02) bad.push(`${k} = ${r[2]}`); }
  let no = 0; for (const i of live(M.atk)) for (const j of live(M.def)) if (!seen.has(i + ':' + j)) no++;
  ok(!bad.length && !no, `jede der ${live(M.atk).length * live(M.def).length} Paarungen hat genau einen Wert aus ${M.seeds} Matches${no ? `, es fehlen ${no}` : ''}${bad.length ? ': ' + list(bad) : ''}`); }

const SET = ['attackRest', 'blockLead', 'best', 'finisher'], given = (t, k) => t[k] != null && t[k] !== '' && !(Array.isArray(t[k]) && !t[k].length);
{ const bad = M.def.filter(d => d.team).flatMap(d => [...SET, 'opening'].filter(k => given(d.team, k)).map(k => `${d.src} ${k}`));
  ok(!bad.length, 'keine gespeicherte Abwehr hat eine Wahl des Angreifers oder Blockers: im Spiel spielt sie auf Auto' + (bad.length ? ': ' + list(bad) : '')); }

{ const bad = [], sp = live(M.atk).filter(i => given(M.atk[i].team, 'attackRest')); // „Choose Spiker“ zeigt nur Angreifer, die auf dem Feld stehen
  for (const i of sp) { const a = M.atk[i], t = a.team, id = +t.attackRest, on = [...Object.values(t.slots).filter(Boolean).map(p => +p.id), ...(t.subs || []).map(s => +s.in)], c = D.charById[id];
    if (!on.includes(id)) bad.push(`${a.src}: ${nm(id)} ist nie auf dem Feld`); else if (!c || ['S', 'Li', 'L'].includes(c.pos)) bad.push(`${a.src}: ${nm(id)} greift nicht an`); }
  ok(sp.length > 0 && !bad.length, `„Choose Spiker“ bei ${sp.length} Angriffsteams: immer ein Angreifer, der auf dem Feld steht${bad.length ? ': ' + list(bad) : ''}`);
  const auto = new Set((M.resAuto || []).map(r => r[0] + ':' + r[1])), miss = sp.filter(i => live(M.def).some(j => !auto.has(i + ':' + j))), extra = [...new Set((M.resAuto || []).map(r => r[0]))].filter(i => !sp.includes(i));
  ok(!miss.length && !extra.length, 'zu jedem davon ist auch gemessen, was das Team auf Auto schafft' + (miss.length ? ', es fehlt ' + list(miss.map(i => M.atk[i].src)) : '') + (extra.length ? ', zu viel: ' + list(extra.map(i => M.atk[i].src)) : ''));
  const w = (rows, i) => { const l = rows.filter(r => r[0] === i && !M.def[r[1]].hist).map(r => r[2]); return l.reduce((x, y) => x + y, 0) / l.length; }, weak = sp.filter(i => w(M.res, i) <= w(M.resAuto, i)).map(i => `${M.atk[i].src} ${(100 * w(M.res, i)).toFixed(1)} gegen ${(100 * w(M.resAuto, i)).toFixed(1)}`);
  ok(!weak.length, 'und die feste Wahl gewinnt öfter als Auto' + (weak.length ? ': ' + list(weak) : '')); }

{ const bad = []; for (const [side, l] of [['Angriff', M.atk], ['Abwehr', M.def]]) for (const i of live(l)) { const t = l[i].team, ids = [...Object.values(t.slots).filter(Boolean).map(p => +p.id), t.libero && +t.libero.id, ...(t.bench || []).filter(Boolean).map(p => +p.id)].filter(Boolean);
      if (Object.values(t.slots).filter(Boolean).length !== 6) bad.push(`${side} ${l[i].src}: nicht sechs Starter`); if (new Set(ids).size !== ids.length) bad.push(`${side} ${l[i].src}: eine Karte doppelt`);
      if ((t.subs || []).some(s => s.in && !ids.includes(+s.in))) bad.push(`${side} ${l[i].src}: Einwechslung nicht auf der Bank`); if ((t.subs || []).filter(s => s.in && s.out).length > 6) bad.push(`${side} ${l[i].src}: mehr als sechs Wechsel`); }
  ok(!bad.length, 'jedes Team: sechs Starter, keine Karte doppelt, wer eingewechselt wird, sitzt auf der Bank' + (bad.length ? ': ' + list(bad) : '')); }

// peak-meta-li.js tauscht im Bild den Libero einiger Teams gegen eine N-Karte. Wer dieselbe Aufstellung danach vergleicht, zeigt ein Team doppelt (so war es ab Platz 5 der
// Global-Rangliste) und zählt andere Plätze als der Chat. Deshalb vergleichen alle drei Ranglisten mit dem Libero aus der Suche (liOrig)
{ const bad = ['peak/index.html', 'peak/peak-up-v3.js', 'tools/peak/bald.cjs'].filter(f => { const keys = require('fs').readFileSync(path.join(__dirname, '../..', f), 'utf8').match(/Object\.values\((?:\w+)\.end\)\.slice\(\)\.sort\(\)\.join\(\) \+ '\|' \+ .{0,24}/g) || []; return !keys.length || keys.some(k => !/\|' \+ \((\w+)\.liOrig \|\| \1\.li\)/.test(k)); });
  ok(!bad.length, 'jede Rangliste zählt dieselbe Aufstellung nur einmal, auch wenn das Bild einen anderen Libero zeigt' + (bad.length ? ': ' + list(bad) : '')); }

// Stichprobe: dieselben Startwerte noch einmal gespielt ergeben den gespeicherten Wert (dann ist die Tabelle mit diesen Regeln gerechnet). Ist der Kern seitdem neuer,
// ist ein anderer Wert kein Fehler, nur der Hinweis, dass die Meta neu gerechnet werden sollte (metares12.js)
{ const bad = [], n = M.seeds, a = live(M.atk), d = live(M.def), neu = M.resEngine !== HFH.VERSION; let k = 0;
  for (const i of [a[3], a[Math.floor(a.length / 2)], a[a.length - 1]]) for (const j of [d[1], d[d.length - 1]]) { let w = 0; for (let s = 0; s < n; s++) if (new HFH.PvP(D, T(M.atk[i]), T(M.def[j]), M.rules || {}, 1000 + s).run().win) w++; k++; const r = M.res.find(x => x[0] === i && x[1] === j); if (Math.abs(r[2] - w / n) > 1e-3) bad.push(`${i}:${j} gespeichert ${r[2]}, jetzt ${(w / n).toFixed(4)}`); }
  if (bad.length && neu) console.log(`     Hinweis: Tabelle mit ${M.resEngine} gerechnet, mit ${HFH.VERSION} sind ${bad.length} von ${k} nachgespielten Paarungen anders: Meta neu rechnen (${list(bad)})`);
  else ok(!bad.length, `${k} Paarungen nachgespielt: gleich der Tabelle${neu ? ` (gerechnet mit ${M.resEngine}, der Kern ist ${HFH.VERSION})` : ''}${bad.length ? ': ' + list(bad) : ''}`); }
ende();
