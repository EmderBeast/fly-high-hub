// Stimmen die Peak-Teams im Wissen von Bot und Web-Chat mit der Siegquoten-Tabelle der Seite (M.res in peak-meta.js)? Hier neu gerechnet, ohne die Rechnung aus extra.cjs und konter.cjs.
//   node tools/wissen/peak-meta-test.mjs [wissen.json]          (nach tools/wissen/build.cjs)
// Anlass (24.12.2026): Teams, die auf beiden Servern in der Liste stehen, nannten nur die Quoten von Global (Global #2 = JP #3: „90 % and 87 %“, in Japan sind es 88 und 68 %). Und zwei
// verschiedene Teams mit derselben Endaufstellung (Global-Angriff #8, JP-Angriff #23) teilten sich einen Eintrag, mit der Startaufstellung von nur einem.
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url), HUB = new URL("../..", import.meta.url), read = (f) => fs.readFileSync(new URL(f, HUB), "utf8");
const D = JSON.parse(process.argv[2] ? fs.readFileSync(process.argv[2], "utf8") : read("discord/wissen.json")).hub, { M, D: DATA } = require("../peak/seite.cjs")([]);
const { attackers } = require("./konter.cjs"), cell = new Map(M.res.map((r) => [`${r[0]}:${r[1]}`, r[2]])), mean = (l) => l.reduce((a, b) => a + b, 0) / l.length, pc = (x) => Math.round(100 * x);
const REG = { Global: "gl", JP: "jp" }, NAME = { gl: "Global", jp: "Japan" }, low = (s) => String(s).toLowerCase().replace(/\s+/g, " ").trim(), who = (id) => low(DATA.charById[id].name);

// Rangliste je Server und Seite wie auf der Seite (rankingOf in peak/index.html): Global nur mit Teams aus Global-Karten, von gleichen Aufstellungen nach den Wechseln zählt die beste. M steht hier
// noch mit den Liberos, mit denen gerechnet wurde (die Seite zeigt an ihrer Stelle den N-Libero, wo es egal ist)
const pool = (side, reg) => [...M[side].keys()].filter((i) => !M[side][i].hist && (reg === "jp" || M[side][i].global));
const rank = {}, top = {};
for (const reg of ["gl", "jp"]) {
  const A = pool("atk", reg), B = pool("def", reg), hold = (j) => 1 - mean(A.map((i) => cell.get(`${i}:${j}`) || 0)), win = (i, l) => mean(l.map((j) => cell.get(`${i}:${j}`) || 0));
  top[reg] = [...B].sort((x, y) => hold(y) - hold(x)).slice(0, 5);
  const once = (side, l) => { const seen = new Set(); return l.filter((x) => { const t = M[side][x.i], k = [Object.values(t.end).map(Number).sort().join(), t.li, t.subs || 0].join("|"); return !seen.has(k) && seen.add(k); }); };
  rank[`${reg} attack`] = once("atk", A.map((i) => ({ i, v: [win(i, B), win(i, top[reg])] })).sort((x, y) => y.v[0] - x.v[0]));
  rank[`${reg} defense`] = once("def", B.map((j) => ({ i: j, v: [hold(j)] })).sort((x, y) => y.v[0] - x.v[0]));
}

// 1) Jeder Eintrag „Peak meta: Global attack team #4 and JP attack team #8“: Das ist ein und dasselbe Team, seine Startaufstellung stimmt, und jede Quote steht beim richtigen Server
const entries = D.chunks.filter((c) => c.kind === "peak-team"), found = {}; let quotes = 0;
for (const c of entries) {
  const places = [...c.title.matchAll(/(Global|JP) (attack|defense) team #(\d+)/g)].map(([, r, side, k]) => ({ reg: REG[r], side, k: +k, x: rank[`${REG[r]} ${side}`][k - 1] }));
  assert.ok(places.length && places.every((p) => p.x), `${c.title}: diesen Platz gibt es in der Tabelle nicht`);
  for (const p of places) (found[`${p.reg} ${p.side}`] ||= []).push(p.k);
  assert.equal(new Set(places.map((p) => p.x.i)).size, 1, `${c.title}: zwei verschiedene Teams in einem Eintrag`);
  const t = M[places[0].side === "attack" ? "atk" : "def"][places[0].x.i], start = c.text.match(/^Lineup at kick-off: (.*?)\. Libero /m)[1].split("; ").map((s) => low(s.replace(/^pos \d /, "").replace(/ \(memory .*$/, "")));
  assert.deepEqual(start.sort(), Object.values(t.team.slots).map((p) => who(p.id)).sort(), `${c.title}: andere Startaufstellung als auf der Seite`);
  const line = c.text.split("\n")[0], num = (re) => { const m = line.match(re); assert.ok(m, `${c.title}: Quote fehlt (${re})`); return m.slice(1).map(Number); }, v = Object.fromEntries(places.map((p) => [p.reg, p.x.v.map(pc)])), both = v.gl && v.jp, one = v.gl || v.jp;
  if (places[0].side === "defense") assert.deepEqual(both ? num(/holds (\d+) % of all meta attacks in Global and (\d+) % in Japan/) : num(/holds (\d+) % of all meta attacks\)/), both ? [v.gl[0], v.jp[0]] : one, c.title);
  else {
    assert.deepEqual(num(both ? /Global: (\d+) % average win rate against all meta defenses, (\d+) % against the top 5 defenses/ : /; (\d+) % average win rate against all meta defenses, (\d+) % against the top 5 defenses/), one, c.title);
    if (both) assert.deepEqual(num(/Japan: (\d+) % against all, (\d+) % against the top 5/), v.jp, c.title);
  }
  quotes += both ? 2 : 1;
}
for (const k of Object.keys(rank)) assert.deepEqual((found[k] || []).sort((a, b) => a - b), rank[k].map((x, i) => i + 1), `${k}: nicht jeder Platz steht genau einmal im Wissen`);

// 2) „Who counters whom“: dieselben Zahlen wie in der Tabelle, die drei besten stehen da und keine bessere fehlt
const text = D.chunks.find((c) => c.title.startsWith("Who counters whom in Peak")).text, star = attackers(M.atk); let pairs = 0, reg = "";
const lineupOf = {}; for (const m of text.matchAll(/^(Global|Japan), the defenses named here: (.*)\.$/gm)) lineupOf[m[1]] = Object.fromEntries(m[2].split("; ").map((s) => [+s.match(/^#(\d+)/)[1], s.replace(/^#\d+ /, "")]));
for (const line of text.split("\n")) {
  const head = line.match(/^(Global|Japan), /); if (head) reg = head[1] === "Global" ? "gl" : "jp";
  const A = rank[`${reg} attack`], B = rank[`${reg} defense`];
  const g = line.match(/^- Against (.*?) as main attacker \((?:(\d+) attack teams, the best is attack #(\d+), on average they win|attack #(\d+), wins) (\d+) % against all defenses\)/);
  if (g) {
    const mine = A.map((a, k) => ({ ...a, k: k + 1 })).filter((a) => star(M.atk[a.i]) && who(star(M.atk[a.i])) === low(g[1])), hold = B.map((b, k) => [k + 1, 1 - mean(mine.map((a) => cell.get(`${a.i}:${b.i}`) || 0))]).sort((x, y) => y[1] - x[1]);
    assert.deepEqual([mine.length, mine[0].k, pc(mean(mine.map((a) => a.v[0])))], [+(g[2] || 1), +(g[3] || g[4]), +g[5]], line.slice(0, 160));
    const said = [...line.matchAll(/defense #(\d+) holds (\d+) % \((?:all attacks: )?(\d+) %\)/g)].map((m) => m.slice(1).map(Number)); assert.equal(said.length, Math.min(3, B.length), line.slice(0, 160));
    said.forEach(([k, h, all], i) => { assert.equal(h, pc(hold[i][1]), `${line.slice(0, 90)}: ${i + 1}. Platz`); assert.equal(pc(hold.find((x) => x[0] === k)[1]), h, `Abwehr #${k}`); assert.equal(all, pc(B[k - 1].v[0]), `Abwehr #${k} gegen alle`); pairs++; });
  }
  const d = line.match(/^- Defense #(\d+): best attacks (.*)\.$/);
  if (d) {
    const all = A.map((a, k) => [k + 1, cell.get(`${a.i}:${B[d[1] - 1].i}`) || 0, star(M.atk[a.i])]).sort((x, y) => y[1] - x[1]), said = d[2].split("; ").flatMap((s) => { const [, l, name] = s.match(/^(.*) wins with (.*)$/); return [...l.matchAll(/#(\d+) (\d+) %/g)].map((m) => [+m[1], +m[2], name]); });
    assert.deepEqual(said.map((x) => x[1]).sort((x, y) => y - x), all.slice(0, 3).map((x) => pc(x[1])), line.slice(0, 160));
    for (const [k, w, name] of said) { const x = all.find((y) => y[0] === k); assert.equal(pc(x[1]), w, `Angriff #${k} gegen Abwehr #${d[1]}`); assert.equal(low(name), x[2] ? who(x[2]) : "no single main attacker", `Angriff #${k}: anderer Hauptangreifer`); pairs++; }
  }
}
assert.ok(pairs > 20, `nur ${pairs} Paarungen gelesen`);
for (const [r, l] of Object.entries(lineupOf)) for (const [k, names] of Object.entries(l)) { const t = M.def[rank[`${r === "Global" ? "gl" : "jp"} defense`][k - 1].i]; assert.equal(names, `${t.names.join(", ")}${t.liName ? `, libero ${t.liName}` : ""}`, `${r}, Abwehr #${k}: andere Aufstellung`); }

// 3) Der Hauptangreifer, nach dem gruppiert wird, ist auch der, der im Simulator die Punkte macht (gemessen für die fünf besten Angriffsteams je Server, tools/reso/auto.cjs)
const teamKey = require("./teamkey.cjs"), rows = JSON.parse(read("tools/wissen/fest/auto.json")).rows.filter((r) => r.pts); let main = 0;
for (const r of rows) { const t = M.atk.find((x) => teamKey(x.team) === r.key), s = t && star(t); if (!s) continue; main++; assert.equal(r.pts[0][0], s, `${t.names.join(", ")}: ${who(r.pts[0][0])} macht ${r.pts[0][1]} % der Punkte, gruppiert unter ${who(s)}`); }
console.log(`${entries.length} Peak-Teams mit ${quotes} Quoten je Server, ${pairs} Paarungen, ${main} gemessene Hauptangreifer: alles wie in der Tabelle der Seite`);
