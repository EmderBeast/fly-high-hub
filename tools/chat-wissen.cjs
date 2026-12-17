// Baut das Wissen des Web-Chats (chat-api/daten.js + chat-api/prompt.js) aus dem Ordner des Discord-Bots.
// Aufruf: node tools/chat-wissen.cjs "D:\2nd Brain\hfh-discord-bot"
// Danach committen und auf main pushen; Cloudflare Pages baut die Funktion neu.
// Gleiches Wissen wie der Bot: wissen/*.md (im System-Prompt), wissen-hub/hub.json + tiertest.json + extra.json (search_wiki),
// sim/data/hfh_data.json (nur die Namen der Basiskarten SSR/SR/R/N für den Gacha-Rechner).
const fs = require("fs");
const path = require("path");

const root = process.argv[2];
if (!root || !fs.existsSync(path.join(root, "src", "claude.js"))) {
  console.error('Bot-Ordner fehlt. Aufruf: node tools/chat-wissen.cjs "D:\\2nd Brain\\hfh-discord-bot"');
  process.exit(1);
}
const out = path.join(__dirname, "..", "chat-api");
const read = (...p) => fs.readFileSync(path.join(root, ...p), "utf8").replace(/\r/g, "");
const SITE = "https://fly-high-hub.pages.dev";
// Links zum Claude-Artifact durch die echte Seite ersetzen
const fixLinks = (s) => s.replace(/https:\/\/claude\.ai\/artifact\/Hzk2J5V4nWn73TZ7fp58Mx/g, SITE + "/");
const OWNER = "Emder";

// ---------- Daten für search_wiki und die Rechner ----------
const H = JSON.parse(read("wissen-hub", "hub.json"));
for (const f of ["tiertest.json", "extra.json", "memwissen.json"]) {
  const p = path.join(root, "wissen-hub", f);
  if (fs.existsSync(p)) H.chunks = H.chunks.concat(JSON.parse(fs.readFileSync(p, "utf8")).chunks);
}
// gemessene Memory-Vergleiche (tools/mem-wissen.cjs), falls der Bot-Ordner sie noch nicht hat
{ const mw = path.join(out, "memwissen.json"); if (fs.existsSync(mw) && !H.chunks.some((c) => c.kind === "cc-memtest")) H.chunks = H.chunks.concat(JSON.parse(fs.readFileSync(mw, "utf8")).chunks); }
// Auswechsel-Wissen (tools/sub-wissen.cjs, Seite #wiki/substitutions), falls der Bot-Ordner es noch nicht hat
{ const sw = path.join(out, "subwissen.json"); if (fs.existsSync(sw) && !H.chunks.some((c) => c.kind === "mechanic-subs")) H.chunks = H.chunks.concat(JSON.parse(fs.readFileSync(sw, "utf8")).chunks); }
// Video-Wissen (tools/video/vid-wissen.cjs), falls der Bot-Ordner es noch nicht hat
{ const vw = path.join(out, "vidwissen.json"); if (fs.existsSync(vw) && !H.chunks.some((c) => c.kind === "video")) H.chunks = H.chunks.concat(JSON.parse(fs.readFileSync(vw, "utf8")).chunks); }
for (const c of H.chunks) { c.text = fixLinks(String(c.text || "")); }
const simFile = path.join(root, "sim", "data", "hfh_data.json");
H.simChars = fs.existsSync(simFile)
  ? (JSON.parse(fs.readFileSync(simFile, "utf8")).characters || []).map((c) => ({ id: c.id, name: c.name, rarity: c.rarity }))
  : [];
const json = JSON.stringify(H);
if (/\bE[m]re\b/.test(json)) { console.error("Abbruch: echter Name in den Daten gefunden."); process.exit(1); }
// JSON.parse auf einen String ist beim Start schneller als ein riesiges Objekt-Literal
fs.writeFileSync(path.join(out, "daten.js"), `// Erzeugt mit tools/chat-wissen.cjs am ${new Date().toISOString().slice(0, 10)}. Nicht von Hand ändern.\nexport default JSON.parse(${JSON.stringify(json)});\n`);

// ---------- System-Prompt: der des Bots, plus Regeln für die Webseite ----------
const src = read("src", "claude.js");
const a = src.indexOf("return `You are the Discord bot");
const b = src.indexOf("`;\n}", a);
if (a < 0 || b < 0) { console.error("System-Prompt in src/claude.js nicht gefunden."); process.exit(1); }
const tpl = src.slice(a + "return ".length, b + 1);
function loadKnowledge() {
  const dir = path.join(root, "wissen");
  return fs.readdirSync(dir).filter((f) => /\.(md|txt)$/i.test(f)).sort()
    .map((f) => `<datei name="${f}">\n${fixLinks(fs.readFileSync(path.join(dir, f), "utf8").replace(/\r/g, "").trim())}\n</datei>`).join("\n\n");
}
// eslint-disable-next-line no-new-func
let prompt = new Function("o", "CFG", "root", "loadKnowledge", "return " + tpl)(OWNER, { ownerName: OWNER }, root, loadKnowledge);
prompt = prompt.replace(
  /^You are the Discord bot of Emder from the Haikyu!! FLY HIGH \(HFH\) community\. People ask you about the game; you answer on Emder's behalf\./,
  `You are the chat assistant on Emder's website "Fly High Hub" (${SITE}) for Haikyu!! FLY HIGH (HFH). It is the same assistant as Emder's Discord bot. Visitors of the site ask you about the game; you answer on Emder's behalf.`
);
if (!prompt.startsWith("You are the chat assistant")) { console.error("Anfang des Prompts hat sich geändert, bitte tools/chat-wissen.cjs anpassen."); process.exit(1); }
prompt += `

WEB CHAT ON THE SITE (these rules override the rules above where they differ):
A. You are in the chat window on the Fly High Hub website, not on Discord. Visitors are anonymous; nobody here is ever the owner (rule 16 never applies). There are no pings, channels or attachments here.
B. No header line: do NOT start with "Bot reply for Emder" or any other header (overrides rule 2). Start directly with the answer.
C. Your tools here are only search_wiki, calc_diamonds and gacha_odds. The simulator tools (simulate_cc_team, test_cc_upgrade, team_card, optimize_cc_team, build_peak_team) and pictures do not exist in this chat. When a question needs them (test a swap, own team score, optimize a team, build a Peak team, upgrade test, picture of a team), answer what you can from the knowledge and search_wiki (e.g. write out the best team from 10-beste-teams.md), then say in one sentence where on this site to do it themselves (CC simulator ${SITE}/#cc, Peak ${SITE}/#peak) or that Emder's Discord bot can run the simulation.
D. Links to this site: use ${SITE}/#cc, ${SITE}/#peak, ${SITE}/#wiki (sub pages like ${SITE}/#wiki/spieler, ${SITE}/#cc/tierlist, ${SITE}/#peak/meta). The visitor is already on the site, so a link is rarely needed.
E. Formatting: plain short text; **bold** and simple "- " lists are fine. No tables, no headings.
F. Visitors may attach one screenshot; rule 15 applies to it.
G. WHY THIS 4-SET / MAIN STAT ("why not 4x Status EnH?", "why Power Rise?"): search_wiki "<name> CC potentials why" and answer from its "Simulator test in the best teams" and "Why the test picks differently from the maths" parts, with their numbers (e.g. fatigue from low stamina, crits already capped by the team, a set condition). Those test numbers are allowed here (this overrides "never use match statistics" in rule 33). Never say the site does not explain it when the entry has these parts.
H. WHICH MEMORY / IS ANOTHER MEMORY BETTER ("best memory for Korai?", "Tanaka Sakura memory or his own?"): search_wiki "<name> CC memory test" and list ALL memories that are good for him with their measured difference to the one he wears (e.g. "Korai's own: best; Tanaka (Sakura): −0.7 %, Sakusa (UR): −1.6 %"), per team when they differ, and say which differences are within the accuracy (= equally good). If the entry says "any memory will do" (e.g. he only sits on the bench), say so. When a memory has a condition (e.g. needs a debuffed opponent, crits, stacking), say in one sentence when it pays off, from the memory's own text (search_wiki the memory name). Those test numbers are allowed here (overrides rule 33). For Peak questions search_wiki "<name> Peak memory test" instead (win rate in percentage points, with and without debuffers in the team; e.g. Tanaka (Sakura) on Korai is level with his own in Peak, the debuff extra is worth about 1.5 pp); if there is no Peak entry, give the CC test and say Peak may differ. Never mix up CC % (team score) and Peak pp (win rate).
I. VIDEOS ("is there a video", "what did the video say", "why is X in the team in the video", questions about a player who has a hub video): search_wiki "<topic or name> video". Hub videos exist for the best CC teams (Global and Japan, with the math: 400 matches per team, every character tried on each spot, best 8 re-checked with 200 matches, each skill switched off with 300 matches), for every upcoming SP (skills, resonance, bond, the CC simulator numbers, expected Global date), the Global roadmap and Match Guess. Answer from the video entry with its numbers and give the link to the page with the video. The numbers in a video entry are allowed (overrides rule 33).`;
fs.writeFileSync(path.join(out, "prompt.js"), `// Erzeugt mit tools/chat-wissen.cjs am ${new Date().toISOString().slice(0, 10)}. Nicht von Hand ändern.\nexport const SYSTEM = ${JSON.stringify(prompt)};\n`);
console.log(`chat-api/daten.js: ${(json.length / 1e6).toFixed(2)} MB, ${H.chunks.length} Einträge; chat-api/prompt.js: ${prompt.length} Zeichen`);
