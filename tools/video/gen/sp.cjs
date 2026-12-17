// SP-Video aus Spieltabellen + CC-Simulator bauen: node tools/video/gen/sp.cjs <karten-id> > tools/video/videos/sp-<id>-<version>.json
// Texte (Kurzfassung der Skills): gen/sp-text.json, von Hand aus den Skilltexten (wiki/lib/hfh-data.js) geschrieben.
// MODE=card (Wiki, 13.12.2026 Emder: keine CC-Erklärungen im Wiki): nur Karte (Release, Skills, Resonanz, Bond, Memory), Aufruf mit Datum als 2. Argument.
// MODE=cc: nur Kopfszene + CC-Rechnung (für gen/sp-cc.cjs, Sammelvideo "Kommende SPs im Club Contest").
// Zahlen: cc/index.html BEST_WHY (Anteil, beste Alternative, Wert jedes Skills), Termine: wiki/lib/release.js (wie im Wiki: Global = Japan + LAG).
const fs = require("fs"), path = require("path");
const HUB = path.resolve(__dirname, "../../.."), ID = +process.argv[2], MODE = process.env.MODE || "";
const html = fs.readFileSync(path.join(HUB, "cc/index.html"), "utf8");
const grab = (k) => { const i = html.indexOf(k + " = ") + k.length + 3; let d = 0, j = i, str = false, esc = false;
  for (; j < html.length; j++) { const c = html[j]; if (str) { if (esc) esc = false; else if (c === "\\") esc = true; else if (c === '"') str = false; continue; }
    if (c === '"') str = true; else if (c === "{") d++; else if (c === "}") { d--; if (!d) break; } } return JSON.parse(html.slice(i, j + 1)); };
const VER = (html.match(/HFH\.VERSION = '([\d.]+)'/) || [])[1] || "";
global.window = global; require(path.join(HUB, "wiki/lib/hfh-data.js")); require(path.join(HUB, "wiki/lib/release.js"));
const CH = Object.values(HFH_RAW.characters), byId = (id) => CH.find((c) => c.id == id);
const TX = JSON.parse(fs.readFileSync(path.join(__dirname, "sp-text.json"), "utf8"))[ID];
const c = byId(ID); if (!c || !TX) { console.error("unbekannt: " + ID); process.exit(1); }
const title = (s) => s.toLowerCase().replace(/\b[a-z]/g, (x) => x.toUpperCase());
const m = c.name.match(/^(.*?) \((.+)\)$/), full = title(m[1]), set = m[2];
const NICK = { OJIRO: "Aran", KOZUME: "Kenma", HAIBA: "Lev", MIYA: null };
const short = (n) => { const w = n.replace(/ \(.+\)$/, "").trim().split(" "), l = w[w.length - 1].toUpperCase(); return title(l in NICK ? NICK[l] || w[0] : l); };
const setOf = (n) => (n.match(/\((.+)\)/) || [])[1];
const spokenN = (n) => setOf(n) ? short(n) + " from " + setOf(n) : `the regular ${short(n)} card`;
const shownN = (n) => short(n) + (setOf(n) ? " " + require("./names.cjs").abbr(setOf(n)) : " (base card)");
const last = short(c.name);
const POS = { WS: "wing spiker", MB: "middle blocker", OP: "opposite", S: "setter", Li: "libero" };
const SPEC = (s) => s.toLowerCase();
// Termine wie im Wiki (wiki.js LAG): Median der letzten 6 Spieler mit Japan- und Global-Termin
const REL = HFH_REL, day = (s) => new Date(s.slice(0, 10) + "T00:00Z");
const sh = REL.chars.filter((x) => x.gl && x.jp).sort((x, y) => (x.jp < y.jp ? -1 : 1)).slice(-6).map((x) => Math.round((day(x.gl) - day(x.jp)) / 864e5)).sort((a, b) => a - b);
const LAG = sh.length ? sh[Math.floor(sh.length / 2)] : 180, rc = REL.chars.find((x) => x.id === ID) || {};
const MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const md = (s) => { const d = day(s); return `${MON[d.getUTCMonth()]} ${d.getUTCDate()}`; };
const mdy = (s) => md(s) + ", " + day(s).getUTCFullYear();
const glEst = !rc.gl && rc.jp ? new Date(day(rc.jp).getTime() + LAG * 864e5).toISOString() : null;
const glSay = rc.gl ? `He arrives on Global on ${md(rc.gl)}.` : glEst ? `He is not on Global yet. If Global keeps its usual gap of about ${LAG} days, expect him around ${MON[day(glEst).getUTCMonth()]} ${day(glEst).getUTCFullYear()}.` : "";
const glChip = rc.gl ? { head: "Global", text: mdy(rc.gl), color: "g" } : { head: "Global (estimate)", text: `~ ${MON[day(glEst).getUTCMonth()]} ${day(glEst).getUTCFullYear()} · Japan + ${LAG} days`, color: "p" };
const mem = Object.values(HFH_RAW.memories).find((x) => x.name.includes(c.name));
const hasHalf = fs.existsSync(path.join(HUB, "wiki/img/half/" + ID + ".webp"));
const scenes = [], jpSoon = day(rc.jp) > new Date();
const lst = (a) => a.length < 3 ? a.join(" and ") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
const f = (say, w) => Math.max(0, say.indexOf(w)) / say.length;
// 1) Titel
const say1 = `${full} from ${set}. ${TX.hook[0].toUpperCase() + TX.hook.slice(1)}: a ${POS[c.pos] || c.pos} from ${title(c.school)}, specialty ${lst(c.specialty.map(SPEC))}. ${jpSoon ? `He comes to Japan on ${mdy(rc.jp)}.` : `Out in Japan since ${mdy(rc.jp)}.`} ${glSay}`;
scenes.push({ say: say1, els: [
  { kind: "big", x: 120, y: 200, lines: [last, set], size: set.length > 16 ? 104 : 120, at: 0.1 },
  { kind: "tag", x: 126, y: 500, text: `SP · ${POS[c.pos] || c.pos} · ${c.school}`, at: 0.8 },
  { kind: "chip", x: 126, y: 620, head: jpSoon ? "Japan (soon)" : "Japan", text: mdy(rc.jp), color: "k", atF: Math.max(f(say1, "Out in Japan"), f(say1, "He comes")), anim: "up" },
  { kind: "chip", x: 126, y: 750, ...glChip, atF: Math.max(0.05, f(say1, rc.gl ? "He arrives" : "He is not")), anim: "up" },
  hasHalf ? { kind: "card", x: 1250, y: 200, id: ID, name: last.toUpperCase(), sub: `SP · ${set.toUpperCase()}`, rot: 3, at: 0.3 }
    : { kind: "photo", x: 1080, y: 240, w: 680, h: 400, src: `mem/${mem.id}.webp`, label: `SP MEMORY · ${last.toUpperCase()}`, rot: 3, at: 0.3 }] });
// 2) Skills: Chip i erscheint mit Satz i des Sprechtexts (Gleichlauf-Regel README), mehr Chips als Sätze -> der Rest mit dem letzten Satz
const sStarts = [0, ...[...TX.sayS.matchAll(/[.!?]\s+(?=\S)/g)].map((m) => m.index + m[0].length)];
const skAt = (i) => i === 0 ? { at: 0.3 } : { atF: sStarts[Math.min(i, sStarts.length - 1)] / TX.sayS.length };
const SKN = ["S1", "S2", "S3", "S4"].map((k) => c.skills[k]);
scenes.push({ say: TX.sayS, els: [
  { kind: "tag", x: 120, y: 110, text: "Skills" },
  ...SKN.map((s, i) => ({ kind: "chip", x: i % 2 ? 990 : 110, y: i < 2 ? 250 : 500, w: 800, head: `${i === 3 ? "Ultimate" : "Skill " + (i + 1)} · ${title(s.name || "")}`, text: TX.sk[i], color: ["", "g", "b", "r"][i], ...skAt(i) })),
  { kind: "stamp", x: 1180, y: 780, text: "Game tables · max level", at: 4.5 }] });
// 3) Resonanz + Bond
scenes.push({ say: TX.sayR, els: [
  { kind: "tag", x: 120, y: 110, text: "Resonance & bond" },
  { kind: "chip", x: 110, y: 240, w: 1050, head: "Resonance 2", text: TX.res[0], color: "p", atF: Math.max(0.02, f(TX.sayR, "Resonance two")) },
  { kind: "chip", x: 110, y: 450, w: 1050, head: "Resonance 4", text: TX.res[1], color: "p", atF: Math.max(0.02, f(TX.sayR, "Resonance four")) },
  { kind: "chip", x: 110, y: 660, w: 1050, head: "Bond", text: TX.res[2], color: "b", atF: TX.sayR.toLowerCase().includes("bond") ? f(TX.sayR.toLowerCase(), "bond") : 0.9 },
  { kind: "photo", x: 1290, y: 300, w: 500, h: 290, src: `mem/${mem.id}.webp`, label: "SP MEMORY", rot: -2, at: 0.6 }] });
// 4) Rechnung aus dem CC-Simulator
const W = grab("BEST_WHY"), OPP = { p: "Power", q: "Quick", r: "Receive", b: "Block" };
const rows = [];
for (const [k, w] of Object.entries(W)) { const mm = k.match(/^b_(g|jp)_([pqrb])$/); if (!mm) continue;
  for (const r of w.rows) if (r.n.toLowerCase() === c.name.toLowerCase()) rows.push({ reg: mm[1], opp: OPP[mm[2]], score: Math.round(w.score), ...r }); }
const jpRows = rows.filter((r) => r.reg === "jp"), glRows = rows.filter((r) => r.reg === "g");
const skN = (s) => s[1] ? title(s[1]) : ({ R2: "Resonance 2", R4: "Resonance 4" }[s[0]] || s[0]);
const skS = (s) => s[1] ? title(s[1]) : ({ R2: "resonance two", R4: "resonance four" }[s[0]] || s[0]);
const role = (r) => r.r[1].replace(/^Pos (\d), whole match$/, "Starts on pos $1, whole match").replace(/^Pos (\d), out after rally (\d)$/, "Pos $1, out after rally $2").replace(/^comes in on pos (\d) after rally (\d)$/, "Comes in on pos $1 after rally $2").replace(/^bench only$/, "Bench only").replace(/^Libero \(for (\w+)\)$/, "Libero (for $1)");
const num = (x) => Math.round(Math.abs(x));
const nWord = ["no", "one", "two", "three", "four"];
let say4, els4 = [{ kind: "tag", x: 120, y: 110, text: MODE === "cc" ? `${last} · CC simulator` : "The math · CC simulator" }];
if (rows.length) {
  const main = rows.slice().sort((a, b) => a.c - b.c)[0], best = (main.sk || []).slice().sort((a, b) => a[2] - b[2])[0];
  const where = jpRows.length ? `${jpRows.length === 4 ? "all four" : nWord[jpRows.length] + " of the four"} best Japan teams` : "";
  const whereG = glRows.length ? `${glRows.length === 4 ? "all four" : nWord[glRows.length] + " of the four"} best Global teams` : "";
  say4 = `Now the math. Our Club Contest simulator, version ${VER.split(".").slice(0, 2).join(" point ")}, played every best team four hundred times. ${short(c.name)} is in ${[where, whereG].filter(Boolean).join(" and ")}.` +
    ` The clearest case is the ${main.opp} team with ${main.score} million points${main.s >= 10 ? `, where he scores ${num(main.s)} percent of them` : ""}. The best replacement there, ${spokenN(main.a)}, costs ${num(main.c)} percent.` +
    (best ? ` His most valuable part is ${skS(best)}: switched off, the team loses ${num(best[2])} percent.` : " Switching off single skills changes little, so it is the whole kit that counts.");
  const show = rows.slice().sort((a, b) => (a.reg === b.reg ? a.c - b.c : a.reg === "jp" ? -1 : 1)).slice(0, 4);
  show.forEach((r, i) => els4.push({ kind: "chip", x: 110, y: 230 + i * 165, head: `${r.reg === "jp" ? "Japan" : "Global"} · vs ${r.opp} · ${r.score} M`, text: role(r) + (r.s != null ? ` · ${num(r.s)} % of points` : ""), color: r === main ? "g" : "k", at: 0.4 + i * 0.5 }));
  els4.push({ kind: "stamp", x: 1080, y: 230, text: `${main.score} M points`, atF: f(say4, "The clearest") });
  els4.push({ kind: "chip", x: 1080, y: 380, head: "Best replacement", text: `${shownN(main.a)} · −${num(main.c)} %`, color: "r", atF: f(say4, "The best replacement") });
  if (best) els4.push({ kind: "chip", x: 1080, y: 520, head: "Most valuable part", text: `${skN(best)} · −${num(best[2])} % without`, color: "p", atF: f(say4, "most valuable") });
  els4.push({ kind: "chip", x: 1080, y: 660, head: "Method", text: "400 matches · alternatives 200 · skills off 300", color: "b", at: 1.2 });
} else {
  say4 = `Now the math. Our Club Contest simulator, version ${VER.split(".").slice(0, 2).join(" point ")}, tried every character on every spot of the four best Japan teams. ${short(c.name)} did not make any of them: on each spot, another card scored more. That can change with new players or a new boss rotation.`;
  els4.push({ kind: "chip", x: 110, y: 250, head: "Japan best teams", text: "Not in any of the 4 teams", color: "r", atF: f(say4, "did not make") });
  els4.push({ kind: "chip", x: 110, y: 400, head: "Method", text: "Every character on every spot · 400 matches per team", color: "b", atF: f(say4, "tried every") });
  els4.push({ kind: "stamp", x: 120, y: 580, text: "Other cards scored more", red: true, atF: f(say4, "another card") });
  if (hasHalf) els4.push({ kind: "card", x: 1300, y: 230, id: ID, rot: -3, at: 0.3 });
}
if (MODE === "cc") { process.stdout.write(JSON.stringify({ say1: `${full} from ${set}, ${TX.hook}. ${say4.replace(/^Now the math\. /, "")}`, els: els4, hook: TX.hook, last, set }, null, 1)); process.exit(0); }
if (MODE !== "card") scenes.push({ say: say4, els: els4 });
// 5) Fazit + Outro
if (MODE === "card") scenes.push({ say: `That is ${last} from ${set}: ${TX.hook}. How he does in Club Contest and in Peak Challenge, with all the math, has its own videos in the Club Contest and Peak sections of Fly High Hub. See you on the court!`, els: [
  { kind: "big", x: 120, y: 230, lines: ["That's", last], size: 120, at: 0.1 },
  { kind: "tag", x: 126, y: 530, text: TX.hook, white: true, cue: "That is" },
  { kind: "chip", x: 126, y: 650, head: "Teams and math", text: "Club Contest videos · Peak videos", color: "b", cue: "Club Contest", anim: "up" },
  { kind: "logo", x: 1300, y: 260, at: 0.4, rot: 4 }] });
else scenes.push({ say: `${TX.sayU} All numbers, skill texts and the full teams are on Fly High Hub. See you on the court!`, els: [
  { kind: "big", x: 120, y: 230, lines: ["Best use", TX.use], size: TX.use.length > 18 ? 92 : 110, at: 0.1 },
  { kind: "tag", x: 126, y: 530, text: "fly-high-hub.pages.dev/wiki/players", white: true, at: 1.6 },
  { kind: "chip", x: 126, y: 650, head: "Note", text: "Simulator averages · real matches vary", color: "r", at: 2.6, anim: "up" },
  { kind: "logo", x: 1300, y: 260, at: 0.4, rot: 4 }] });
// Look v3 (Valkren-Stil, Emder 16.12.2026): Chibi statt Karte, Skills neben dem Feld mit Skill-Icons und Fokus, Moral-Balken
const V3 = process.env.STYLE === "v3";
if (V3) {
  const POSN = { WS: 4, OP: 2, MB: 3, S: 1, Li: 5 }, PSHORT = { WS: "WS", OP: "OP", MB: "MB", S: "S", Li: "LI" };
  const s1 = scenes[0]; s1.els = s1.els.map((e) => e.kind === "card" ? { ...e, x: 1300, y: 260, w: 430, h: 610, rot: 0 } : e.kind === "big" ? { ...e, y: 220 } : e.kind === "tag" ? { ...e, y: 520 } : e.kind === "chip" ? { ...e, y: e.y + 40 } : e);
  const s2 = scenes[1]; s2.focus = true;
  const sk = s2.els.filter((e) => e.kind === "chip");
  s2.els = [{ kind: "tag", x: 210, y: 70, text: "Skills", icon: `${ID}_1` },
    { kind: "morale", x: 60, y: 205, from: 0.15, to: 0.7, toCue: (TX.sayS.match(/morale/i) || [])[0] ? "morale" : undefined, at: 0.4 },
    { kind: "court", x: 60, y: 345, left: "YOUR TEAM", right: "OPPONENTS", at: 0.2, tokens: [{ side: "L", pos: POSN[c.pos] || 4, id: ID, name: last.toUpperCase(), hl: true }] },
    ...sk.map((e, i) => ({ ...e, x: 1010, y: 300 + i * 160, w: 850, icon: `${ID}_${i + 1}`, color: i === 3 ? "g" : "", anim: "right" }))];
  const s3 = scenes[2]; s3.focus = true;
  const last3 = scenes[scenes.length - 1]; last3.els = last3.els.map((e) => e.kind === "logo" ? { kind: "card", x: 1300, y: 260, w: 430, h: 610, id: ID, name: last.toUpperCase(), sub: `SP · ${set.toUpperCase()}`, at: 0.4 } : e);
  scenes[0].chapter = false; scenes.slice(1).forEach((x, i) => { x.chapter = i === scenes.length - 2; });
}
const id = MODE === "card" ? `sp-${ID}-${process.argv[3] || new Date().toISOString().slice(0, 10)}` : `sp-${ID}-${VER}`;
process.stdout.write(JSON.stringify({ id: V3 ? id + "-v3" : id, ...(V3 ? { style: "v3" } : {}), title: `${full} (${set})`, poster: 4, scenes, meta: { char: ID, ver: VER, lag: LAG, gl: rc.gl || null, glEst, jp: rc.jp } }, null, 1));
