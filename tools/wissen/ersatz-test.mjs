// Ersatz für fehlende Karten: Nennt der Text jede Zahl bei der Karte, mit der sie gemessen wurde, und fallen alte Messungen nach einem neuen Bestteam weg?
//   node tools/wissen/ersatz-test.mjs          (nach tools/wissen/build.cjs)
// Anlass (24.12.2026, vor dem ersten Einsatz gefunden): „take Shoyo Hinata (Jazz): 8 to 18 % of the score is lost“, die 8 % gehörten aber zu Iwaizumi gegen Quick,
// mit Hinata sind es nur gegen Power 18 %. Und „any other card“ stand bei Plätzen auf dem Feld, auf denen zufällig zwei Karten gleich viel brachten.
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url), HUB = fileURLToPath(new URL("../..", import.meta.url)), read = (f) => fs.readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");
const M = JSON.parse(read("tools/wissen/fest/ersatz.json")), w = {}; new Function("window", read("wiki/lib/hfh-data.js"))(w);
const wiki = require("./wiki.cjs")(HUB), { nm } = require("./extra.cjs")(HUB, wiki.release), { why } = require("./cc.cjs")(HUB, wiki.release), OPP = { p: "Power", r: "Receive", q: "Quick", b: "Block" };
const measured = { gl: { a: M.peak.gl.a.team, d: M.peak.gl.d.team }, jp: { a: M.peak.jp.a.team, d: M.peak.jp.d.team } };
const said = []; // was der Bau sagt, ist hier Teil der Prüfung
const build = (o) => { const log = console.log; console.log = (...a) => said.push(a.join(" ")); try { return require("./ersatz.cjs")({ hub: HUB, raw: w.HFH_RAW, why, peak: measured, nm, memName: String, ...o }); } finally { console.log = log; } };
const entries = (l) => l.filter((c) => c.kind === "ersatz"), num = (s) => (/nothing lost|no loss/.test(s) ? [0] : s.match(/\d+/g).map(Number));

// 1) Kurzantwort und Liste: Hinter „X against Power and Quick (12 to 13 %)“ stehen die Zahlen, die X dort hat. Hinter „X: 9 to 12 %“ gilt X gegen alle
let checked = 0;
for (const c of entries(build())) {
  const [head, , ...rest] = c.text.split("\n");
  for (const [mode, line] of rest.filter((l) => /^- (CC|Peak) /.test(l)).map((l) => [l.match(/^- ((?:CC|Peak) (?:Global|Japan))/)[1], l])) {
    const rows = line.replace(/^.*?: /, "").replace(/\.$/, "").split("; ").map((x) => { const [, at, r] = x.match(/^(?:against|best) (\w+)(?: team \(wins \d+ %\))?: (.*)$/); const m = r.match(/^(.*?),? (?:−(\d+) (?:%|points)|(no loss))(?:, SSR or lower|$)/); assert.ok(m, `${c.title}: nicht lesbar: ${x}`); return { at, card: m[1], v: m[3] ? 0 : +m[2] }; });
    const part = head.match(new RegExp(`In ${mode} (.*?)\\.(?= In (?:CC|Peak) | It is in | Play another | Teams built |$)`))[1].replace(/^(?:hard to replace, the best swap is|easy to replace:|take) /, "");
    const check = (at, name, v) => {
      const mine = rows.filter((x) => at.includes(x.at)); assert.equal(mine.length, at.length, `${c.title}, ${mode}: ${at} fehlt in der Liste`);
      if (name) for (const x of mine) assert.equal(name, x.card, `${c.title}, ${mode} ${x.at}: oben „${name}“, in der Liste „${x.card}“`);
      assert.deepEqual(num(v), [...new Set([Math.min(...mine.map((x) => x.v)), Math.max(...mine.map((x) => x.v))])], `${c.title}, ${mode} ${at}: oben „${v}“, gemessen ${mine.map((x) => x.v)}`); checked++;
    };
    const vs = [...part.matchAll(/(\S.*?) against ([\w, ]+?) \(([^()]*)\)(?:, |; |$)/g)], sides = [...part.matchAll(/(\S.*?) in the (attack|defense) team \(([^()]*)\)(?: and |$)/g)], both = part.match(/^(.*) \(attack team ([^,]*), defense team ([^,]*)\)$/);
    if (vs.length) for (const [, name, at, v] of vs) check(at.split(/, | and /), name, v);
    else if (sides.length) for (const [, name, at, v] of sides) check([at], name, v);
    else if (both) { check(["attack"], both[1], both[2]); check(["defense"], both[1], both[3]); }
    else { // eine Karte für alles („X: 9 to 12 % …“, „X loses only 2 % …“, „X does it as well“), oder niemand ersetzt sie
      const name = (part.match(/^(.*?)(?:: \d| loses only | does it as well| will do| do(?:es)?$)/) || [])[1];
      if (!/^nobody replaces/.test(part)) assert.ok(name, `${c.title}, ${mode}: nicht lesbar: „${part}“`);
      check(rows.map((x) => x.at), name && name !== "any other card" ? name : "", (part.match(/\d+(?: to \d+)? (?:%|points)/) || ["nothing lost"])[0]);
    }
  }
}
assert.ok(checked > 60, `nur ${checked} Angaben geprüft`);

// 2) „any other card“ nur für Karten, die nie auf dem Feld stehen
const idle = new Set([...["gl", "jp"].flatMap((r) => ["cc", "peak"].flatMap((m) => Object.values(M[m][r]).flatMap((b) => b.rows.filter((x) => x.idle).map((x) => nm(x.id)))))]);
for (const c of entries(build())) if (/any other card/.test(c.text)) assert.ok(idle.has(c.title.match(/^Replacement for (.*?): who/)[1]), `${c.title}: „any other card“, die Karte steht aber auf dem Feld`);

// 3) Steht auf der Seite ein anderes Team, bleiben die alten Zahlen draußen, und der Bau sagt es
said.length = 0; assert.ok(entries(build()).some((c) => /^- Peak Global/m.test(c.text)) && !said.length, "Mit den gemessenen Teams darf nichts fehlen");
const other = { gl: { a: [1, ...measured.gl.a.slice(1)], d: measured.gl.d }, jp: measured.jp }, l = entries(build({ peak: other }));
assert.ok(said.length === 1 && /Peak Global Angriff/.test(said[0]) && !/Abwehr|Japan/.test(said[0]), `Meldung des Baus: ${said}`);
assert.ok(!l.some((c) => /best attack team[^;]*;?/.test((c.text.match(/^- Peak Global.*$/m) || [""])[0])), "Zahlen des alten Angriffsteams stehen noch da");
assert.ok(!l.some((c) => /none of the four strongest Peak teams/.test(c.text)), "Ohne Messung darf niemand behaupten, die Karte stehe in keinem Peak-Team");
const cc = structuredClone(why); cc.b_g_p.rows[0].id = 1; said.length = 0;
const low = (x) => entries(x).flatMap((c) => (c.text.match(/^- CC Global.*$/m) || [""])[0].match(/against Power: [^;]*SSR or lower/g) || []).length;
assert.ok(low(build()) > 0 && low(build({ why: cc })) === 0 && /CC Global gegen Power/.test(said.join()), "CC: Der günstige Ersatz des alten Teams steht noch da");

// 4) Das Wissen, das ausgeliefert wird, ist mit den heutigen Bestteams gemessen. Kein Fehler, nur ein Hinweis: Wer ein neues Bestteam einträgt, soll nicht am Ersatz hängen bleiben
const now = Object.entries(OPP).flatMap(([o, n]) => ["gl", "jp"].map((r) => [String(M.cc[r][n.toLowerCase()].team.toSorted()) === String(why[`b_${r === "gl" ? "g" : "jp"}_${o}`].rows.map((x) => x.id).sort()), `${r} ${n}`])).filter((x) => !x[0]).map((x) => x[1]);
console.log(`Ersatz ok: ${entries(build()).length} Karten, ${checked} Angaben geprüft${now.length ? `; neu messen: CC ${now.join(", ")}` : ""}`);
