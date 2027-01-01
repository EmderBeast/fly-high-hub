// Inhalt für den Discord-Server "Fly High Hub" (13.12.2026): erzeugt discord/content.json.
// Der Bot (hfh-discord-bot, src/sync.js) liest die Datei von der live Seite und legt die Posts an bzw. bearbeitet sie,
// wenn sich ihr Hash ändert. Englisch, nie Emders echten Namen.
//   node tools/discord/build.cjs            -> discord/content.json (Bilder vorher mit tools/discord/shots.cjs)
// Quellen: cc/index.html (BEST_B_*, BEST_WHY, HFH.BEST_NOTES, HFH.VERSION, Cheers), wiki/lib/hfh-data.js (Namen),
// tools/discord/tips.cjs (CC-Tipps), tools/discord/youtube.json (YouTube-Kanäle).
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const HUB = path.resolve(__dirname, "../.."), SITE = "https://fly-high-hub.pages.dev";
const html = require("../cc-seite.cjs")(); // die ganze Seite, auch was sie erst bei Bedarf lädt
const grab = (k, open = "{") => {
  const i = html.indexOf(k + " = ") + k.length + 3; let d = 0, j = i, q = null, esc = false;
  for (; j < html.length; j++) {
    const c = html[j];
    if (q) { if (esc) esc = false; else if (c === "\\") esc = true; else if (c === q) q = null; continue; }
    if (c === '"' || c === "'") q = c; else if (c === "{" || c === "[") d++; else if (c === "}" || c === "]") { d--; if (!d) break; }
  }
  const src = html.slice(i, j + 1);
  try { return JSON.parse(src); } catch { return require("vm").runInNewContext("(" + src + ")", {}); }
};
const VER = (html.match(/HFH\.VERSION = '([\d.]+)'/) || [])[1] || "";
// Die Punkte der Bestteams nennen die Fassung, mit der sie gemessen sind (HFH.BEST_AVG), nicht die der Seite. Liegt sie vor den letzten neuen Regeln (hub/genau.js),
// steht dabei, was die Regeln bei diesem Team ausmachen
const G = require("../../hub/genau.js"), AVG = grab("root.HFH.BEST_AVG"), STAND = AVG.ver;
const newer = (key) => { const d = G.old(STAND) && AVG.now ? AVG.now.d[key] : null; return d == null ? "" : `🕒 ${G.oldTxt(STAND, "en")}. With them this team scores about ${Math.round(d) ? `${Math.round(Math.abs(d))} % ${d < 0 ? "less" : "more"}` : "the same"} in the simulator.`; };
const NOTES = (() => { try { return grab("root.HFH.BEST_NOTES"); } catch { return {}; } })();
global.window = global; require(path.join(HUB, "wiki/lib/hfh-data.js"));
const CH = {}; Object.values(HFH_RAW.characters).forEach((c) => { CH[c.id] = c; });
const MEM = {}; Object.values(HFH_RAW.memories).forEach((m) => { MEM[m.id] = m; });
const COACH = {}; (HFH_RAW.coaches || []).forEach((c) => { COACH[c.id] = c; });
const tc = (s) => s.toLowerCase().replace(/(^|[\s\-'(])([a-z])/g, (m, a, b) => a + b.toUpperCase());
const nm = (id) => { const c = CH[id]; if (!c) return "#" + id; const m = c.name.match(/^(.*?)(?: \((.+)\))?$/); return tc(m[1]) + (m[2] ? ` (${m[2]})` : ""); };
const posOf = (id) => (CH[id] || {}).pos || "";
const memName = (m) => m ? (MEM[m.id] ? MEM[m.id].name.replace(/: ([A-Z' ]{3,})( \(|$)/, (x, n, t) => ": " + tc(n) + t) : "#" + m.id) : "–";
const pct = (x) => (x > 0 ? "+" : x < 0 ? "−" : "±") + Math.abs(x).toFixed(1).replace(/\.0$/, "") + " %";
const cut = (s, n) => { s = String(s || "").replace(/\\n|\n/g, " ").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s\S*$/, "") + " …" : s; };
const STAT = { Strength: "Strength", Spirit: "Spirit", Reflex: "Reflex", Power: "Power ATK", Quick: "Quick ATK", Set: "Set", Receive: "Receive", Block: "Block", Serve: "Serve", Save: "Save", DefTech: "Def Tech", AtkTech: "Atk Tech" };
const potLine = (p) => { const pt = p.pot; if (!pt) return ""; const mains = (pt.slots || []).filter((s) => s.main).map((s) => STAT[s.main] || s.main); return `${pt.set4} ×4 + ${pt.set2} ×2${mains.length ? ` · mains ${mains.join(" / ")}` : ""}`; };
const skLabel = (s) => (s[0][0] === "R" ? `Resonance ${s[0].slice(1)}` : `Skill ${s[0].slice(1)}${s[1] ? ` “${tc(s[1])}”` : ""}`) + (s[4] ? " (Ultimate)" : "");
const fit = (s, n = 4000) => (s.length > n ? s.slice(0, n - 2).replace(/\n[^\n]*$/, "") + "\n…" : s);
const memFix = (s) => String(s || "").replace(/: ([A-Z' ]{3,})( \(|$)/, (x, n, t) => ": " + tc(n) + t).replace(/ \((SP|SSR|SR|R|UR)\)$/, "");
const hash = (o) => crypto.createHash("sha1").update(JSON.stringify(o)).digest("hex").slice(0, 12);
const OPP = { r: "Receive", p: "Power", q: "Quick", b: "Block" };
const COLOR = { g: 0x3b82f6, jp: 0xef4444 };

// Cheers des Bestteam-Profils (HFH.cheerMax): alle Cheers 6★, drei goldene aufgestellt
const CHEERS = (() => {
  const i = html.indexOf("HFH.CHEER_MINE = "); const m = html.slice(i, i + 400).match(/slots:\s*\[([^\]]*)\]/);
  const ids = m ? m[1].match(/'([^']+)'|"([^"]+)"/g).map((x) => x.replace(/['"]/g, "")) : [];
  const names = {}; for (const mm of html.matchAll(/C\('([^']+)', '([^']+)', '(gold|purple)'/g)) names[mm[1]] = mm[2];
  return ids.map((id) => names[id] || id);
})();

// Fassung eines Teams auf der Seite (b_g_p: {name: "...", v: 27, ...})
const tabV = (key) => +(html.match(new RegExp(key + ": \\{name: \"[^\"]*\", v: (\\d+)")) || [])[1];

function teamPost(reg, k) {
  const R = reg === "g" ? "G" : "JP", key = `b_${reg}_${k}`, B = grab(`BEST_B_${R}_${k.toUpperCase()}`), W = grab("BEST_WHY")[key];
  const region = reg === "g" ? "🌍 Global" : "🇯🇵 Japan", opp = OPP[k], score = Math.round(W.score);
  // Die Notizen je Spieler gelten nur für die Fassung des Teams, für die sie gemessen wurden (wie im „?“ der Seite)
  const N0 = NOTES[key], notes = (N0 && (N0.v == null || N0.v === tabV(key)) && N0.rows) || {};
  const rowBy = {}; W.rows.forEach((r) => { if (r.id) rowBy[r.id] = r; });
  const starters = Object.entries(B.slots).sort((a, b) => a[0] - b[0]);
  const scorers = W.rows.filter((r) => r.s != null).sort((a, b) => b.s - a.s);
  const key1 = scorers[0], key2 = scorers[1];
  const img = `${SITE}/discord/img/cc-${reg}-${k}.png`;
  const dataHash = hash([B, W, notes]), imgV = dataHash.slice(0, 8);
  IMG[`cc-${reg}-${k}`] = dataHash;
  const color = COLOR[reg], foot = { text: `Fly High Hub · CC simulator ${STAND} · auto-updated` };
  const id2n = (id) => nm(id);
  const subsTxt = (B.subs || []).length ? B.subs.map((s) => `• after rally **${s.afterRally}**: ${id2n(s.out)} → **${id2n(s.in)}**`).join("\n") : "• no subs";
  const liFor = B.liberoFor === "off" ? `**off**: ${id2n(B.libero.id)} is only in the lineup (rating, specialty, bonds) and never comes in` : `libero comes in for the **${B.liberoFor}**`;
  const open = (B.opening || []).filter(Boolean);
  const openTxt = open.length ? (open.every((x) => x === open[0]) ? `the first **${open.length}** spikes go to **${id2n(open[0])}**` : open.map((x, i) => `spike ${i + 1}: ${id2n(x)}`).join(", ")) : "no fixed opening";
  const same = B.attackRest && open.length && open.every((x) => x === +B.attackRest);
  const restTxt = same ? `**${id2n(B.attackRest)}** spikes every ball he can reach for the whole match (“Choose Spiker” each time)` : B.attackRest ? `after that **${id2n(B.attackRest)}** spikes every ball he can reach (“Choose Spiker” each time)` : "after that the game picks the spiker";
  const pol = { smart: "otherwise the normal auto choice", best: "otherwise the strongest spike at that moment", priority: "otherwise by the priority list" }[B.attackPolicy] || "";
  const outAfter = (id) => { const s = (B.subs || []).find((x) => x.out === +id); return s ? ` while he is on court (he goes out after rally ${s.afterRally}, then the game picks)` : ""; };
  const coach = B.coach && COACH[B.coach.id] ? `${COACH[B.coach.id].name}${B.coach.target ? ` (target: ${id2n(B.coach.target)})` : ""}` : "–";

  // 1) Überblick mit Bild
  const m1 = { embeds: [{
    title: `${region} · vs ${opp} boss · ${score} M points`, url: `${SITE}/cc/best-team/`, color,
    description: [
      `The best Club Contest team our simulator found against a **${opp}** boss on **${region.slice(3)}** (lineup specialty ${W.spec}). Average **${score} million** points per match.`,
      newer(key) || null, "",
      `⭐ **Key player:** ${key1.n}, ${key1.s.toFixed(1)} % of all points.` + (key2 ? ` Next: ${key2.n} (${key2.s.toFixed(1)} %).` : ""),
      `🏐 **Spiking:** ${same ? restTxt : openTxt + "; " + restTxt}.`,
      B.blockLead ? `🧱 **Block leader:** ${id2n(B.blockLead)}${outAfter(B.blockLead)}.` : "",
      "",
      "The messages below explain every player, the settings, why it works, what each replacement costs and the usual mistakes.",
      `🔗 [Open in the CC simulator](${SITE}/cc/best-team/) · [Potential guide](${SITE}/cc/potential-guide/)`,
    ].filter((x) => x !== null).join("\n"),
    image: { url: `${img}?v=${imgV}` }, footer: foot,
  }] };

  // 2) Aufstellung und Rollen
  const pl = starters.map(([pos, p]) => {
    const r = rowBy[p.id] || {}, sh = r.s != null ? ` · **${r.s.toFixed(1)} %** of points` : "";
    return `**Pos ${pos} · ${id2n(p.id)}** (${posOf(p.id)})${sh}\n${r.r ? r.r[1] : ""} · memory: ${memName(p.memory)} · pots: ${potLine(p)}`;
  });
  const benchIds = new Set((B.subs || []).map((s) => s.in));
  const inc = (B.bench || []).filter(Boolean).filter((p) => benchIds.has(p.id)).map((p) => { const r = rowBy[p.id] || {}; return `**${id2n(p.id)}** (${posOf(p.id)})${r.s != null ? ` · ${r.s.toFixed(1)} %` : ""}\n${r.r ? r.r[1] : ""} · memory: ${memName(p.memory)} · pots: ${potLine(p)}`; });
  const only = (B.bench || []).filter(Boolean).filter((p) => !benchIds.has(p.id)).map((p) => { const r = rowBy[p.id] || {}; const n = notes[p.id]; return `• ${id2n(p.id)}${n ? `: ${cut(n[1], 220)}` : ": bench only, for bench skills, bonds and the team rating"}`; });
  const m2 = { embeds: [{ title: "👥 Lineup and roles", color, description: fit([...pl, "", `**Libero · ${id2n(B.libero.id)}**: memory ${memName(B.libero.memory)} · pots: ${potLine(B.libero)}`].join("\n\n")), footer: foot },
    { title: "🔁 Comes in from the bench", color, description: fit([...inc, only.length ? "\n**Bench only**\n" + only.join("\n") : ""].join("\n\n")) }] };

  // 3) Einstellungen
  const m3 = { embeds: [{ title: "⚙️ Match settings (copy these)", color, description: [
    "**Subs**", subsTxt, "",
    "**Libero switch**", `• ${liFor}`, `• Auto switch: **off** (the subs above are planned by hand)`, "",
    "**Who spikes and when**", ...(same ? [] : [`• ${cap(openTxt)}`]), `• ${cap(restTxt)}${pol ? `; ${pol}` : ""}`, "",
    "**Block**", B.blockLead ? `• **${id2n(B.blockLead)}** leads every block he can${outAfter(B.blockLead)}` : "• the game picks the block leader", "",
    "**First rally**", B.concedeFirst ? "• **Let rally 1 go** (concede the first point). After the side-out the team has rotated and the player from pos 2 serves from then on. The simulator checked this is better for this team." : "• Play rally 1 normally (don't concede it).", "",
    "**Coach**", `• ${coach}`, "",
    "**Cheers**", `• Deploy 3 gold cheers at 6★, e.g. ${CHEERS.join(", ")}. Every gold cheer at 6★ gives the same deploy bonus (+53 basic stats, +6 morale), so take the ones you have.`, `• Bond stars: ${B.bondStar}★ · setter: ${B.setterSlot === "auto" ? "auto" : "pos " + B.setterSlot} · lineup specialty: ${W.spec}`,
  ].join("\n"), footer: foot }] };

  // 4) Warum es funktioniert: die wichtigsten Skills je Spieler (Wert = was das Team verliert, wenn er aus ist)
  const why = scorers.concat(W.rows.filter((r) => r.s == null)).filter((r) => (r.sk || []).length).slice(0, 7).map((r) => {
    const top = r.sk.slice().sort((a, b) => a[2] - b[2]).slice(0, 2).filter((s) => s[2] <= -0.5);
    const n = r.id && notes[r.id];
    return `**${r.n}**${r.s != null ? ` · ${r.s.toFixed(1)} % of points` : ""}\n` +
      top.map((s) => `› ${skLabel(s)}: **${pct(s[2])}** without it. ${cut(s[3], 230)}`).join("\n") +
      (r.mv && r.mv <= -0.5 ? `\n› Memory ${memFix(r.mem)}: ${pct(r.mv)} without it.` : "") + (n ? `\n› ${cut(n[1], 300)}` : "");
  });
  const team = ((W.intro || [])[1] || []).map((x) => `• ${x}`);
  const m4 = splitEmbeds("🧠 Why this team works", color, foot, [
    ...(team.length ? ["**The team as a whole**", ...team, "", "**Player by player**"] : []),
    "Each number is what the team loses in the simulator when that one skill, resonance or memory is switched off (same seeds, 300 matches). Source in front: Skill, Resonance or Memory.", "", ...why]);

  // 5) Ersatz und Budget
  const rep = W.rows.filter((r) => r.a && r.c != null).sort((a, b) => a.c - b.c).map((r) => {
    const more = (r.al || []).slice(1, 3).map(([id, c]) => `${nm(id)} ${pct(c)}`).join(", ");
    const malt = (r.alts || []).slice(0, 1).map(([n, c]) => `other memory ${memFix(n)} ${pct(c)}`).join("");
    return `• **${r.n}** → best replacement **${r.a}**: **${pct(r.c)}**${more ? ` · then ${more}` : ""}${malt ? ` · ${malt}` : ""}`;
  });
  const m5 = splitEmbeds("🔄 Don't have a card? Replacements and what they cost", color, foot, [
    "Sorted by how much the team loses. Small numbers (under 3 %) are safe budget swaps; big numbers mean the card is the heart of the team.", "", ...rep]);

  // 6) Typische Fehler
  const mistakes = [];
  if (B.attackRest) mistakes.push(`Letting the game choose the spiker. Pick **${id2n(B.attackRest)}** with “Choose Spiker” every time he can attack.`);
  if (B.concedeFirst) mistakes.push("Fighting for rally 1. This team is built to lose it on purpose so the rotation is right.");
  if ((B.subs || []).length) mistakes.push(`Forgetting the subs. All ${(B.subs || []).length} must be set **before** the match (after rally ${[...new Set(B.subs.map((s) => s.afterRally))].join("/")}); Auto switch stays off.`);
  if (B.liberoFor === "off") mistakes.push("Turning the libero on. Here the libero only counts for the lineup; letting him play costs points.");
  else mistakes.push(`Putting the libero on the wrong spot. He replaces the **${B.liberoFor}** only.`);
  if (B.blockLead) mistakes.push(`Wrong block leader. ${id2n(B.blockLead)} should lead blocks${outAfter(B.blockLead)}.`);
  if (key1 && key1.c != null) mistakes.push(`Swapping ${key1.n} for a “similar” card: even the best replacement costs ${pct(key1.c)}.`);
  mistakes.push("Ignoring potentials. Use the sets and main stats listed above; the potential guide shows the best build per card.");
  const m6 = { embeds: [{ title: "⚠️ Common mistakes", color, description: mistakes.map((x) => "• " + x).join("\n") + `\n\n💬 Questions? Ask the bot in #ask-emder-bot or the community in #team-help.`, footer: foot }] };

  const messages = [m1, m2, m3, ...m4, ...m5, m6];
  return { key: `cc-${reg}-${k}`, title: `${reg === "g" ? "Global" : "Japan"} · vs ${opp} boss (${score} M)`, tags: [reg === "g" ? "Global" : "Japan", opp], messages, hash: hash(messages) };
}
function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
function splitEmbeds(title, color, foot, lines) {
  const out = []; let cur = [];
  const flush = () => { if (cur.length) out.push(cur.join("\n")); cur = []; };
  for (const l of lines) { if ((cur.join("\n") + "\n" + l).length > 3900) flush(); cur.push(l); }
  flush();
  return out.map((d, i) => ({ embeds: [{ title: i ? `${title} (${i + 1})` : title, color, description: d, footer: foot }] }));
}

const IMG = {};
const teams = [];
for (const reg of ["g", "jp"]) for (const k of ["p", "r", "q", "b"]) teams.push(teamPost(reg, k));
const tips = (() => { try { return require("./tips.cjs")({ SITE, VER: STAND, old: G.old(STAND) ? `🕒 ${G.oldTxt(STAND, "en")}. The #top-teams posts say what they change for each team.` : "" }); } catch (e) { if (e.code !== "MODULE_NOT_FOUND") throw e; return []; } })();
const youtube = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, "youtube.json"), "utf8")); } catch { return null; } })();
const content = {
  made: new Date().toISOString().slice(0, 10), sim: VER,
  forums: {
    "top-teams": { topic: "The best Club Contest teams from the Hub simulator, Global and Japan. Updated automatically when the simulator finds better teams.", tags: ["Global", "Japan", "Power", "Receive", "Quick", "Block"], posts: teams },
    "cc-tips-and-tricks": { topic: "What to watch out for in Club Contest, with numbers from the simulator. Updated automatically.", tags: ["Basics", "Lineup", "Settings", "Video"], posts: tips },
  },
  youtube,
};
fs.mkdirSync(path.join(HUB, "discord/img"), { recursive: true });
// Bilder nur neu machen, wenn sich die Teamdaten geändert haben (sonst würde jedes neue PNG einen Bot-Edit auslösen)
const hf = path.join(HUB, "discord/img/hashes.json"), old = (() => { try { return JSON.parse(fs.readFileSync(hf, "utf8")); } catch { return {}; } })();
const todo = Object.keys(IMG).filter((k) => old[k] !== IMG[k] || !fs.existsSync(path.join(HUB, "discord/img", k + ".png")));
fs.writeFileSync(path.join(HUB, "discord/img/todo.json"), JSON.stringify({ todo, hashes: IMG }, null, 1));
if (todo.length) console.log("Bilder neu nötig:", todo.join(", "));
fs.writeFileSync(path.join(HUB, "discord/content.json"), JSON.stringify(require("./ref.cjs").tag(content, "discord"), null, 1));
console.log(`discord/content.json: ${teams.length} Teams, ${tips.length} Tipps, YouTube ${youtube ? youtube.channels.length : 0} Kanäle`);
