// Stimmen die Listen und Ranglisten für Bot und Web-Chat mit Spieltabelle und Release-Plan überein?   node tools/wissen/listen-test.mjs
// Eigene Datei neben test.mjs: Eine neue Karte, die noch niemand eingeordnet hat, fällt hier auf, hält aber nie den täglichen Bau des Wissens (discord.yml) auf.
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import DATA from "../../chat-api/daten.js";
const read = (f) => fs.readFileSync(new URL(`../../${f}`, import.meta.url), "utf8"), W = {}; W.window = W; vm.createContext(W);
for (const f of ["hfh-data", "herkunft"]) vm.runInContext(read(`wiki/lib/${f}.js`), W);
const CARDS = W.HFH_RAW.characters, idOf = new Map(CARDS.map((c) => [c.name.toLowerCase(), c.id])), SRC = W.HFH_SRC, esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const lists = DATA.chunks.filter((c) => c.kind === "list" || c.kind === "ranking"), titleOf = new Map(DATA.chunks.filter((c) => c.kind === "player").map((c) => [idOf.get(c.title.toLowerCase()), c.title]));
assert.ok(lists.length > 50 && titleOf.size === CARDS.length, `${lists.length} Listen, ${titleOf.size} Karten`);

// Jede Wirkung, die den Gegner schwächt, ist in daten/debuff-marke.json eingeordnet (zählt im Spiel als Debuff: ja, nur Global, nur Japan, nein). Fehlt eine, steht sie in der Übersicht hinter "not checked yet"
const debuffs = lists.find((c) => c.title.startsWith("List: who gives the opponent debuffs")); assert.ok(debuffs && /counts in neither version/.test(debuffs.text), "Übersicht der Debuffs fehlt");
assert.equal((debuffs.text.match(/^- not checked yet: .*$/m) || [""])[0], "", "Marke aus der Spieltabelle in daten/debuff-marke.json eintragen");

// Wer nach der besten Karte fragt, will wissen, ob er sie schon ziehen kann: Was am Stand der Daten nicht in beiden Fassungen da war, trägt überall seinen Tag. Ein Bond
// geht erst, wenn seine letzte Karte da ist, eine Memory gehört zu der Karte in ihrem Namen
const later = DATA.release.filter((r) => titleOf.has(r.id) && (r.gl ? r.gl > DATA.relMade : r.glEst)), bare = [], day = (r) => `Global ${r.gl ? `from ${r.gl}` : `≈ ${r.glEst}`}`;
assert.ok(later.length, "keine Karte mit Tag gefunden");
assert.deepEqual(DATA.release.filter((r) => !r.gl && !r.glEst).map((r) => r.name), [], "weder Tag noch Schätzung für Global");
for (const r of later) for (const c of lists) for (const m of c.text.matchAll(new RegExp(`${esc(titleOf.get(r.id))} \\(([^()]*)\\)`, "g"))) if (!m[1].includes(day(r)) || (r.jp > DATA.relMade && !m[1].includes(`Japan ${r.jp}`))) bare.push(`${c.title}: ${m[0]}`);
for (const c of lists) for (const part of c.text.split(/\n|; /)) { const m = part.match(/^(?:- (?:[^:]*: )?)?((?:Bond|Memory) .*)$/); if (!m) continue; const head = m[1].split(/: (?=[A-Z[+])/)[0], l = later.filter((r) => head.toLowerCase().includes(titleOf.get(r.id).toLowerCase())); if (l.length && !/Global (≈ |from )\d{4}/.test(m[1])) bare.push(`${c.title}: ${head}`); }
assert.deepEqual([...new Set(bare)], [], "ohne Tag genannt");

// Listen nach Skill-Art: Jeder Skill, dessen Text "performs a Block / Set / Quick Spike … with" sagt, steht in einer davon (bei gut 60 einfachen Karten fehlt die Art in den Daten)
const kinds = lists.filter((c) => /^List: which cards have a/.test(c.title)).map((c) => c.text).join("\n"), out = [];
for (const c of CARDS) for (const [k, s] of Object.entries(c.skills || {})) if (s && /^S\d$/.test(k) && /performs an? [\w ]*?(Serve|Spike|Block|Save|Receive|Set) with/.test(s.desc) && !new RegExp(`${esc(titleOf.get(c.id))} \\([^()]*\\) ${k}\\b`).test(kinds)) out.push(`${c.name} ${k}`);
assert.deepEqual(out, [], "fehlt in den Listen nach Skill-Art");

// Abklingzeiten: Wo das Spiel eine falsche zeigt, steht in den Listen nach Skill-Art die geprüfte (wiki/lib/herkunft.js)
let n = 0; const wrong = [];
for (const [id, p] of Object.entries(SRC.c)) for (const [k, r] of Object.entries(p)) {
  const cd = r[5] && !SRC.auto.includes(r[5]) && !SRC.open.includes(r[5]) && (SRC.en[r[5]].match(/^(?:Global: )?cooldown (\d+) net crossings/i) || SRC.en[r[5]].match(/, cooldown (\d+), not a/) || [])[1]; if (!cd) continue;
  n++;
  const rows = lists.filter((c) => /^List: which cards have a/.test(c.title)).flatMap((c) => [...c.text.matchAll(new RegExp(`${esc(titleOf.get(+id))} \\([^()]*\\) ${k} cd (\\d+)`, "g"))].map((m) => m[1]));
  if (!rows.length || rows.some((x) => x !== cd)) wrong.push(`${titleOf.get(+id)} ${k}: ${rows} statt ${cd}`);
}
assert.ok(n >= 12, `nur ${n} geprüfte Abklingzeiten gefunden`); assert.deepEqual(wrong, [], "falsche Abklingzeit in den Listen");
console.log(`Listen ok: ${lists.length} Listen, ${later.length} Karten mit Tag, ${n} geprüfte Abklingzeiten`);
