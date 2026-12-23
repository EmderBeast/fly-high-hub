// Wie oft zeigt sich jeder Test im Freundschaftsspiel und wie oft im Club Contest? (23.12.2026, "CC oder Freunde")
// Aufruf:  node tools/tests/where_stats.cjs <mitschnitt.jsonl …> [--out tools/tests/where.json]   (liest mit höchstens 4 MB/s)
// Ergebnis je Test-Schlüssel nur Zahlen, keine Namen: [F, f, C, c, fr, cr]
//   F/C  = Freundschaftsspiele / CC-Matches, in denen die Karte mit diesem offenen Teil (bei Bonds: alle Partner) auf dem Feld stand
//   f/c  = in wie vielen davon sich der Test zeigte
//   fr/cr = mittlerer Ballwechsel (ab Einwechslung), in dem er sich zum ersten Mal zeigte (0 = nie)
"use strict";
const fs = require("fs"), path = require("path");
const { read } = require("./cc_only.cjs");

const FRIEND = 21, CC = 9;

function stats(matches, items) {
  const cards = new Map();                                       // Schlüssel -> Karten, die auf dem Feld stehen müssen
  for (const it of items) if (it.t === "s" || it.t === "r") cards.set(it.k, [it.c]); else if (it.t === "b") cards.set(it.k, it.cs);
  const acc = new Map([...cards.keys()].map((k) => [k, { F: 0, f: 0, C: 0, c: 0, fr: [], cr: [] }]));
  for (const m of matches) {
    if (m.pvp !== FRIEND && m.pvp !== CC) continue;
    const on = new Set(m.on), shown = new Set(m.keys), able = new Set(m.able || []), fr = m.pvp === FRIEND;
    for (const [k, need] of cards) {
      // Karten-Teile nur dort zählen, wo die Karte ihn offen hat; Bonds, sobald alle Partner stehen
      if (k[0] === "c" ? !able.has(k) : !need.every((c) => on.has(c))) continue;
      const a = acc.get(k);
      if (fr) a.F++; else a.C++;
      if (!shown.has(k)) continue;
      const since = Math.max(...need.map((c) => (m.entered || {})[c] || 1));
      if (fr) a.f++; else a.c++;
      (fr ? a.fr : a.cr).push(Math.max(1, m.first[k] - since + 1));
    }
  }
  const mid = (s) => (s.length ? s.sort((x, y) => x - y)[Math.floor(s.length / 2)] : 0), out = {};
  for (const [k, a] of acc) if (a.F || a.C) out[k] = [a.F, a.f, a.C, a.c, mid(a.fr), mid(a.cr)];
  return out;
}

async function main(argv) {
  const out = argv.indexOf("--out") >= 0 ? argv.splice(argv.indexOf("--out"), 2)[1] : path.join(__dirname, "where.json");
  const items = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "..", "client", "tests", "list.json"), "utf8")).items;
  const matches = [];
  for (const f of argv) await read(f, matches, 4e6);
  // dieselbe Aufnahme liegt auf dem PC oft mehrmals: jedes Match nur einmal, in der längsten Fassung
  const one = new Map();
  for (const m of matches) { const old = one.get(m.id); if (!old || m.keys.length > old.keys.length) one.set(m.id, m); }
  matches.length = 0; matches.push(...one.values());
  const n = (pvp) => matches.filter((m) => m.pvp === pvp).length;
  const k = stats(matches, items);
  fs.writeFileSync(out, JSON.stringify({ matches: matches.length, friend: n(FRIEND), cc: n(CC), k }) + "\n");
  console.log(`${matches.length} Matches (${n(FRIEND)} Freundschaftsspiele, ${n(CC)} Club Contest), ${Object.keys(k).length} Tests mit Zahlen -> ${out}`);
}

module.exports = { stats };
if (require.main === module) main(process.argv.slice(2));
