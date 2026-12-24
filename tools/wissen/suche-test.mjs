// Findet die Suche von Bot und Web-Chat (chat-api/hub.js) jeden Eintrag?   node tools/wissen/suche-test.mjs
// Eigene Datei neben test.mjs, damit beide gleichzeitig laufen und ein neuer Kartenname nie den täglichen Bau des Wissens (discord.yml) aufhält.
import assert from "node:assert/strict";
import DATA from "../../chat-api/daten.js";
import { searchWiki, prepare } from "../../chat-api/hub.js";
prepare(DATA);
const heads = (q) => [...searchWiki(DATA, q).matchAll(/^### (.*)$/gm)].map((m) => m[1]);

// Jede Suchform, die web-regeln.md dem Modell nennt, für jede Karte: Der gemeinte Eintrag steht vorn, höchstens hinter einer geprüften Regel zu dieser Karte.
// Bis 23.12.2026 fand "<name> CC value for Global" bei keiner einzigen Karte ihren Eintrag, "<name> CC potentials why" lange nur bei vier von fünf
const cards = DATA.chunks.filter((c) => c.kind === "player").map((c) => { const [, n, v] = c.title.match(/^([^(]*?)(?: \((.*)\))?$/); return { t: c.title, n, v, last: n.split(" ").pop(), r: (c.text.match(/^[^–\n]*– (SP|UR|SSR|SR|R|N) /) || [])[1] }; });
const KURZ = { "Winter Sports": "WS", "Winter Break": "WB", "School Festival": "SCF", "Term-End": "TE", "Fireworks Festival": "FF", "Sports Festival": "SPF", "After-School": "AS", "Blazing Beach": "BB", Halloween: "HW", "School Flag": "Flag" }, there = new Set(DATA.chunks.map((c) => c.title));
const forms = { "": (t) => t, "CC tier test": (t) => `${t} CC tier test`, "CC potentials": (t) => `CC potentials: ${t}`, "CC potentials why": (t) => `CC potentials why: ${t}`, "CC memory test": (t) => `CC memory test: ${t}`, "CC resonance steps": (t) => `CC resonance steps: ${t}`, "CC value for Global": (t) => `CC value for Global: ${t}`, "peak tier": (t) => `Peak tier list: ${t}`,
  "peak potentials": (t) => `Peak potentials: ${t}`, "Peak resonance steps": (t) => `Peak resonance steps: ${t}`, "peak meta role": (t) => `Peak meta role: ${t}`, "Peak value for Global": (t) => `Peak value for Global: ${t}`, "Peak memory test": (t) => `Peak memory test: ${t}` };
const lost = []; let n = 0;
for (const c of cards) {
  const name = cards.some((x) => x.last === c.last && x.n !== c.n) ? c.n : c.last, q = c.v ? `${name} ${KURZ[c.v] || c.v}` : cards.some((x) => x.n === c.n && x !== c) ? `${name} ${c.r}` : name;
  for (const [f, t] of Object.entries(forms)) if (there.has(t(c.t))) { n++; const h = heads(`${q} ${f}`); if (h[0] !== t(c.t) && !(h[1] === t(c.t) && h[0].startsWith("Checked rule:"))) lost.push(`${q} ${f} → ${h[0]}`); }
}
assert.ok(n > 1000, `nur ${n} Suchformen geprüft`); assert.deepEqual(lost, [], `${lost.length} von ${n} Suchformen finden ihren Eintrag nicht vorn`);
// Wer nach einer Überschrift sucht, findet diesen Eintrag (Bonds, Kollektionen, Memorys, Listen, Teams …; Karten haben oben ihre eigene Regel). "CC meta over time vs Block" fand vorher keinen Eintrag dazu
const seen = new Set(), own = /^(player|tiertest|cc-pot|cc-potwhy|peak-tier|peak-pot|peak-why|reso|cc-memtest|cc-soon|peak-soon|changelog)$/, gone = DATA.chunks.filter((c) => !own.test(c.kind) && !seen.has(c.title) && seen.add(c.title)).filter((c) => !heads(c.title).slice(0, 2).includes(c.title)).map((c) => c.title);
assert.deepEqual(gone, [], "Diese Einträge findet ihre eigene Überschrift nicht");
for (const k of ["receive", "power", "quick", "block"]) assert.equal(heads(`cc meta over time ${k}`)[0], `CC meta over time vs ${k[0].toUpperCase()}${k.slice(1)}`);
console.log(`Suche ok: ${n} Suchformen, ${seen.size} Überschriften`);
