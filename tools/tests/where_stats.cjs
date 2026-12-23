// Wie oft zeigt sich jeder Test im Freundschaftsspiel und wie oft im Club Contest? (23.12.2026, "CC oder Freunde")
// Aufruf:  node tools/tests/where_stats.cjs <mitschnitt.jsonl …> [--out tools/tests/where.json]   (liest mit höchstens 4 MB/s)
// Ergebnis je Test-Schlüssel nur Zahlen, keine Namen: [F, f, C, c, fr, cr]
//   F/C  = Freundschaftsspiele / CC-Matches, in denen die Karte mit diesem offenen Teil (bei Bonds: alle Partner) auf dem Feld stand
//   f/c  = in wie vielen davon sich der Test zeigte
//   fr/cr = mittlerer Ballwechsel (ab Einwechslung), in dem er sich zum ersten Mal zeigte (0 = nie)
"use strict";
const fs = require("fs"), path = require("path");
const { read, SHORT } = require("./captures.cjs");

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

// Wo spielt man den Test? Aus den Zahlen [F, f, C, c, fr, cr] und dem Skilltext. wh "" = beides.
//   wh: "cc" muss im CC, "f" muss gegen Freunde, "bc"/"bf" geht beides, aber eins ist besser. why: Grund (Texte im Client und Hub)
// "Muss" nur mit einem festen Grund: cc, wenn er sich erst nach mehr Ballwechseln zeigt, als ein Spiel bis 5 hat; f, wenn die
// eigene Seite Punkte verlieren oder zurückliegen muss und er sich im CC nie gezeigt hat. Sonst nur Empfehlung.
const MIN = 5, MANY = 10, SEEN = 3;
const LOSE = /when your side (is behind|loses a point|concedes)|if your (side|team) is behind|when your side loses|match point for the opponent|when an opponent scores/i;
function place(n, desc) {
  const lose = LOSE.test(desc || ""), both = { wh: "", why: "" };
  if (!n) return lose ? { wh: "bf", why: "lose" } : both;
  const [F, f, C, c, , cr] = n, rf = F ? f / F : 0, rc = C ? c / C : 0;
  if (F >= MIN && !f && c >= SEEN && cr > SHORT) return { wh: "cc", why: "long" };
  if (lose && !c) return C >= MANY && f >= SEEN ? { wh: "f", why: "lose" } : { wh: "bf", why: "lose" };
  if (F >= MIN && C >= MIN && c >= SEEN && rc >= 2 * rf) return { wh: "bc", why: "cc" };
  if (F >= MIN && C >= MIN && f >= SEEN && rf >= 2 * rc) return { wh: "bf", why: "friend" };
  return both;
}

// je Eintrag der Testliste: wh/why/wn (wn = [f, F, c, C]). :out und :lib erben vom Grundtest (er muss erst auslösen),
// Bank-Tests und Erinnerungen haben keine eigenen Zahlen und bleiben "beides".
function annotate(items, numbers, descOf) {
  for (const it of items) {
    if (/:bench$/.test(it.k) || it.t === "m") continue;
    const k = it.k.replace(/:(out|lib)$/, ""), n = numbers[k], r = place(n, descOf(k));
    if (r.wh) { it.wh = r.wh; it.why = r.why; }
    if (r.wh === "cc") it.cc = 1;                      // Clients bis 1.2.62 sperren diese außerhalb des CC
    if (n) it.wn = [n[1], n[0], n[3], n[2]];
  }
  return items;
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
  // Gegenprobe zum Filter "nur offene Teile": wie viele Karten-Auftritte, und wie vielen fehlte etwas
  const open = { cards: 0, noS: 0, noR2: 0, noR4: 0 };
  for (const m of matches) {
    const parts = new Map();
    for (const a of m.able || []) { const [c, p] = a.split(":"); (parts.get(c) || parts.set(c, new Set()).get(c)).add(p); }
    for (const c of parts.values()) { open.cards++; if (!["S1", "S2", "S3", "S4"].every((p) => c.has(p))) open.noS++; if (!c.has("R2")) open.noR2++; if (!c.has("R4")) open.noR4++; }
  }
  fs.writeFileSync(out, JSON.stringify({ matches: matches.length, friend: n(FRIEND), cc: n(CC), open, k }) + "\n");
  console.log(`${matches.length} Matches (${n(FRIEND)} Freundschaftsspiele, ${n(CC)} Club Contest), ${Object.keys(k).length} Tests mit Zahlen, offen ${JSON.stringify(open)} -> ${out}`);
}

module.exports = { stats, place, annotate };
if (require.main === module) main(process.argv.slice(2));
