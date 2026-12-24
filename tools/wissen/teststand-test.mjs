// Nennen Bot und Web-Chat bei jedem Bestteam, was im echten Spiel getestet ist, und stimmt es mit teams/tested.json?   node tools/wissen/teststand-test.mjs
// Anlass (24.12.2026): Der Test-Stand soll "immer" bei den Bestteams stehen, auch im Bot und im Web-Chat. Geprüft wird das gebaute Wissen:
// die Zahlen kommen aus der Datei, ein Team mit anderem Inhalt als in der Datei bekommt nichts, die Aufstellung bleibt in der Suche vorn.
import fs from "node:fs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import DATA from "../../chat-api/daten.js";
import { searchWiki } from "../../chat-api/hub.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url)), require = createRequire(import.meta.url);
const W = JSON.parse(fs.readFileSync(ROOT + "discord/wissen.json", "utf8")), F = JSON.parse(fs.readFileSync(ROOT + "teams/tested.json", "utf8"));
const stand = require("./teststand.cjs")(ROOT), chunks = W.hub.chunks, T = "Tested in the game: ";
const day = new Date("2026-12-24T12:00:00Z"), top = (q) => [...searchWiki(DATA, q, 5, day).matchAll(/^### (.*)$/gm)].map((m) => m[1]);
const conf = (t) => t.sum.ok + t.sum.diff, rest = (t) => t.sum.open + t.sum.none;
let n = 0;

// 1. CC: jedes der acht Bestteams, dessen Stand in der Datei zum Team der Seite passt
const OPP = { r: "Receive", p: "Power", q: "Quick", b: "Block" }, md = W.files["10-beste-teams.md"];
for (const reg of ["g", "jp"]) for (const [o, opp] of Object.entries(OPP)) {
  const t = stand.cc(reg, o), R = reg === "jp" ? "JP" : "Global", title = `${T}best CC team ${R} vs ${opp}`;
  const lineup = chunks.find((c) => c.title.startsWith(`Best CC team ${R} vs ${opp} (`)), own = chunks.find((c) => c.title === title);
  assert.ok(lineup, `Eintrag mit der Aufstellung fehlt: ${R} vs ${opp}`);
  if (!t) { // Datei gehört (noch) zu einem anderen Team: dann darf nirgends ein Test-Stand stehen
    assert.ok(!own && !/Tested in the real game/.test(lineup.text) && !md.includes(`- ${R} gegen ${opp}: `) , `${R} vs ${opp}: Test-Stand ohne passende Datei`);
    continue;
  }
  n++;
  const nums = `${conf(t)} of ${t.sum.all} effects of this team are confirmed, ${t.sum.seen} partly, ${rest(t)} not tested yet.`;
  assert.ok(lineup.text.includes(`Tested in the real game (Help the Sim, ${reg === "jp" ? "Japan" : "Global"} server`) && lineup.text.includes(nums), `${R} vs ${opp}: Zeile am Aufstellungs-Eintrag fehlt oder nennt andere Zahlen als die Datei`);
  assert.ok(lineup.text.length <= 9000, `${R} vs ${opp}: Aufstellungs-Eintrag zu lang`);
  assert.ok(own && own.text.includes(`Totals: ${conf(t)} of ${t.sum.all} effects confirmed`), `${title}: fehlt oder nennt andere Zahlen`);
  assert.ok(md.includes(`- ${R} gegen ${opp}: ${conf(t)}/${t.sum.all} bestätigt, ${t.sum.seen} teilweise, ${rest(t)} nicht getestet`), `10-beste-teams.md: Zeile ${R} gegen ${opp} fehlt`);
  // Suche: die Aufstellung bleibt vorn, der eigene Eintrag kommt erst mit einem Wort wie tested/confirmed
  const q = `best cc team ${R.toLowerCase()} vs ${opp.toLowerCase()}`, plain = top(q), asked = top(`${q} tested in the game`);
  assert.ok(plain[0] === lineup.title && !plain.some((x) => x.startsWith(T)), `„${q}“: ${plain.join(" | ")}`);
  assert.ok(asked[0] === lineup.title && asked.slice(0, 3).includes(title), `„${q} tested in the game“: ${asked.join(" | ")}`);
}

// 2. Peak: jeder eigene Eintrag gehört zu genau einem Team der Datei und nennt dessen Zahlen; der Eintrag des Teams trägt dieselben
const pmd = W.files["12-peak.md"], peak = stand.peak();
for (const own of chunks.filter((c) => c.kind === "team-tested" && c.title.startsWith(`${T}Peak `))) {
  const m = own.title.match(/Peak (Global|JP) (attack|defense) team #(\d+)$/); assert.ok(m, own.title);
  const reg = m[1] === "JP" ? "jp" : "gl", side = m[2] === "attack" ? "atk" : "def";
  const meta = chunks.filter((c) => c.kind === "peak-team" && new RegExp(`\\b${m[1]} ${m[2]} team #${m[3]}\\b`).test(c.title));
  assert.equal(meta.length, 1, `${own.title}: kein eindeutiger Eintrag des Teams`);
  const fit = peak.filter((x) => x.reg === reg && x.side === side && x.key === meta[0].id && own.text.includes(`Totals: ${conf(x.t)} of ${x.t.sum.all} effects confirmed, ${x.t.sum.seen} partly confirmed`));
  assert.ok(fit.length >= 1, `${own.title}: Zahlen passen zu keinem Team der Datei mit diesem Inhalt`);
  const t = fit[0].t, line = `${m[1] === "JP" ? "Japan" : "Global"} ${conf(t)} of ${t.sum.all} effects confirmed, ${t.sum.seen} partly, ${rest(t)} not tested`;
  if (/Tested in the real game/.test(meta[0].text)) assert.ok(meta[0].text.includes(line), `${meta[0].title}: Zeile nennt andere Zahlen als die Datei`);
  assert.ok(pmd.includes(`- ${m[1]} ${side === "atk" ? "Angriff" : "Abwehr"} #${m[3]}: ${conf(t)}/${t.sum.all} bestätigt`), `12-peak.md: Zeile ${own.title} fehlt`);
  n++;
}
// kein Eintrag eines Peak-Teams trägt einen Stand, zu dem es keinen eigenen Eintrag gibt
for (const c of chunks.filter((c) => c.kind === "peak-team" && /Tested in the real game/.test(c.text))) assert.ok(chunks.some((o) => o.kind === "team-tested" && peak.some((x) => x.key === c.id)), `${c.title}: Stand ohne Team der Datei`);
for (const q of ["best peak defense team global", "best peak attack team", "bestes Peak Angriffsteam", "help the sim", "substitutions"]) assert.ok(!top(q).slice(0, 3).some((x) => x.startsWith(T)), `„${q}“: Test-Stand gehört nicht nach vorn`);

// 3. Die Datei kennt die Kennung jedes Teams (ohne sie bekäme kein Team seinen Stand), und der Abschnitt steht nur da, wenn es Zeilen gibt
assert.ok(F.teams.length >= 8 && F.teams.every((t) => t.sig), "teams/tested.json: Feld sig fehlt");
assert.equal(/## Im Spiel getestet\? Beste CC-Teams/.test(md), chunks.some((c) => c.title.startsWith(`${T}best CC team`)));
assert.equal(/## Im Spiel getestet\? Beste Peak-Teams/.test(pmd), chunks.some((c) => c.title.startsWith(`${T}Peak `)));
console.log(`Test-Stand im Wissen ok: ${n} Teams mit Stand`);
