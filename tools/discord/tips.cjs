// CC-Tipps für das Discord-Forum #cc-tips-and-tricks (13.12.2026). Ein Beitrag pro Thema, mit Zahlen aus dem CC-Simulator.
// Zahlen aus den Bestteams (BEST_WHY) werden bei jedem Lauf neu gelesen; feste Tests stehen mit Datum dabei.
// Wird von tools/discord/build.cjs geladen. Englisch, nie Emders echten Namen.
const fs = require("fs"), path = require("path");
module.exports = ({ SITE, VER, old = "" }) => {
  const HUB = path.resolve(__dirname, "../..");
  const html = require("../cc-seite.cjs")();
  const grabWhy = () => { const k = "BEST_WHY = ", i = html.indexOf(k) + k.length; let d = 0, j = i, q = false, e = false;
    for (; j < html.length; j++) { const c = html[j]; if (q) { if (e) e = false; else if (c === "\\") e = true; else if (c === '"') q = false; continue; } if (c === '"') q = true; else if (c === "{") d++; else if (c === "}") { d--; if (!d) break; } }
    return JSON.parse(html.slice(i, j + 1)); };
  const W = grabWhy(), sc = (k) => Math.round(W[k].score);
  // die Einstellungen der acht Bestteams: Die Tipps sagen, was die Teams von heute machen (am 24.12.2026 stand hier noch der Stand vom 13.12.)
  const { grab } = require("../wissen/cc.cjs"), OPP = { R: "Receive", P: "Power", Q: "Quick", B: "Block" }, join = (l) => (l.length > 1 ? `${l.slice(0, -1).join(", ")} and ${l[l.length - 1]}` : l[0] || "");
  const TEAMS = ["G", "JP"].flatMap((r) => ["P", "R", "Q", "B"].map((o) => ({ r, o, t: grab(html, `const BEST_B_${r}_${o}`) })));
  const GL = TEAMS.filter((x) => x.r === "G"), rallies = (x) => x.t.subs.map((q) => +q.afterRally);
  const top = (k) => W[k].rows.filter((r) => r.s != null).sort((a, b) => b.s - a.s)[0];
  const color = 0xf97316, foot = { text: `Fly High Hub · CC simulator ${VER} · auto-updated` };
  const post = (key, title, tags, body, extra = []) => ({ key, title, tags, messages: [{ embeds: [{ title, color, description: body.join("\n"), footer: foot }] }, ...extra] });
  const link = (p, t) => `[${t}](${SITE}/${p}/)`;
  const posts = [];

  // Videos liegen in Cloudflare R2 (tools/video/r2.json); der GitHub-Lauf holt wiki/vid nicht, deshalb zählt auch der Git-Index
  const inGit = (f) => { try { return !!require("child_process").execFileSync("git", ["ls-files", "--", f], { cwd: HUB, encoding: "utf8" }).trim(); } catch (e) { return false; } };
  const vids = [["cc-guide-4.63.298", "Club Contest guide: everything that matters"], ["lineup-2026-12-13", "Lineup mistakes that cost you points"]]
    .filter(([id]) => require("../video/vidfiles.cjs").has(id + "-f.mp4") || inGit("wiki/vid/" + id + "-f.mp4"));
  if (vids.length) posts.push({ key: "tip-videos", title: "📺 Watch first: CC videos", tags: ["Video", "Basics"], messages: vids.map(([id, t]) => ({ content: `**${t}**\n${SITE}/wiki/vid/${id}-f.mp4`, embeds: [{ title: "▶️ " + t, url: `${SITE}/wiki/videos/`, color, description: `[Watch](${SITE}/wiki/vid/${id}-f.mp4)\nAll videos: ${link("wiki/videos", "Hub video page")}`, image: { url: `${SITE}/wiki/vid/${id}.jpg` }, footer: foot }] })) });

  posts.push(post("tip-boss", "1 · Build a team for the boss, not one team for all", ["Basics", "Lineup"], [
    "The boss has a specialty (Power, Receive, Quick or Block) and the best team changes with it. Average points of the best teams in the simulator:",
    `🌍 **Global:** Power ${sc("b_g_p")} M · Receive ${sc("b_g_r")} M · Quick ${sc("b_g_q")} M · Block ${sc("b_g_b")} M`,
    `🇯🇵 **Japan:** Power ${sc("b_jp_p")} M · Receive ${sc("b_jp_r")} M · Quick ${sc("b_jp_q")} M · Block ${sc("b_jp_b")} M`,
    ...(old ? [old] : []), "",
    "• Check the boss specialty before you enter and load the matching team.",
    "• The **lineup specialty** of your own team (e.g. Block 6) also matters, because many skills count tags.",
    `• Full teams with settings are in the #top-teams forum and in the ${link("cc/best-team", "CC simulator")}.`,
  ]));
  const kg = top("b_g_p");
  posts.push(post("tip-spiker", "2 · One main spiker: use “Choose Spiker”", ["Settings"], [
    `In every best team one player makes almost all the points. On Global vs Power **${kg.n}** makes **${kg.s.toFixed(1)} %** of the points.`,
    "",
    "• Set your main spiker with **Choose Spiker** every time he can attack. If the game picks for you, weaker players take the ball and the big Ultimates come later.",
    "• Some teams start with a fixed order for the first spikes (the #top-teams posts list it).",
    "• Everyone else is there to buff, block or set up the main spiker. Don't judge them by their own points.",
  ]));
  posts.push(post("tip-libero", "3 · Libero switch: never take out a key player", ["Settings", "Lineup"], [
    "The libero always replaces one position. If that position is a spiker or blocker your team needs, you lose his skills every time the libero comes in.",
    "",
    "• Test (12.12.2026, a community Korai team): libero for **MB** took Lev out and cost about **−30 %**. The same libero on **OP** gave **+43 %**.",
    `• The best Global teams set it like this: ${[...new Set(GL.map((x) => x.t.liberoFor))].map((f) => `${f === "off" ? "**off**" : `for **${f}**`} vs ${join(GL.filter((x) => x.t.liberoFor === f).map((x) => OPP[x.o]))}`).join(", ")}.`,
    "• The wrong spot is expensive there: for MB instead of OP **−29 %** (vs Receive), for OP instead of MB **−13 %** (vs Power). Measured on 24.12.2026, 1,000 matches each.",
    "• Rule of thumb: put the libero on the spot whose player adds the least in the back row.",
  ]));
  posts.push(post("tip-diagonal", "4 · Diagonal buffs: Oikawa (School Festival) and co.", ["Lineup"], [
    "Some skills only work on the player standing **diagonal** (pos 1↔4, 2↔5, 3↔6). Oikawa (School Festival) gives [Inspired] to that player at the start of every round. He does **not** have to set the ball.",
    "",
    "• All Global best teams put Oikawa diagonal to Korai.",
    "• Test (12.12.2026): Oikawa not diagonal to Korai cost **−24 to −29 %**.",
    "• [Inspired] ends when the inspired player or Oikawa leaves the court, so plan your subs around it.",
  ]));
  posts.push(post("tip-subs", "5 · Subs and the bench", ["Settings", "Lineup"], [
    `You have 4 subs. The starters give their start-of-match buffs, bonds and specialty tags, then the real lineup comes in. ${TEAMS.filter((x) => x.t.subs.length === 4).length} of the ${TEAMS.length} best teams use all four${TEAMS.every((x) => new Set(rallies(x)).size > 1) ? ", and none of them changes everybody at once" : ""}: the subs come **after rally ${Math.min(...TEAMS.flatMap(rallies))} to ${Math.max(...TEAMS.flatMap(rallies))}**.`,
    "",
    "• Too early costs points: all four right after rally 1 means **−7 to −11 %** for the best Global teams (24.12.2026, 1,000 matches each). Copy the rally of every sub from the #top-teams post.",
    "• Set the subs before the match and keep **Auto switch off**, so the game doesn't change your plan.",
    "• Bench players still matter: bench skills, bonds and the team rating. Example: Konoha (School Festival) gives +150 % Reflex/Spirit from the bench (game tables; the simulator counts it once).",
    "• Buffs that last “while on court” end when the player goes out. Read the skill before you sub him out.",
  ]));
  posts.push(post("tip-rally1", "6 · Sometimes: let the first rally go", ["Settings"], [
    "Several best teams **concede the first point on purpose**. After the side-out the team has rotated, and the player from pos 2 serves for the rest of the match. That can put your main spiker in a better spot and gives your subs a clean start.",
    "",
    `• Now: ${["G", "JP"].map((r) => [r, TEAMS.filter((x) => x.r === r && x.t.concedeFirst)]).filter((x) => x[1].length).map(([r, l]) => `${r === "G" ? "Global" : "Japan"} vs ${join(l.map((x) => OPP[x.o]))}`).join(", ") || "none of the best teams"}. Only do it when the team is built for it (the #top-teams post says “Let rally 1 go”).`,
    "• It cuts both ways: without it the Global teams vs Power, Quick and Block lose 22 to 25 %, the one vs Receive would lose 28 % with it (24.12.2026, 1,000 matches each).",
  ]));
  posts.push(post("tip-cheers", "7 · Cheers, coach and bond stars", ["Basics", "Settings"], [
    "• **Cheers:** every gold cheer at 6★ gives the same deploy bonus (+53 basic stats, +6 morale). Deploy the 3 gold ones you have at the highest stars. Collected cheers add stats even when not deployed.",
    "• **Coach:** set the coach target to your main spiker. The #top-teams posts list the coach for each team.",
    "• **Bond stars:** the simulator assumes 5★ bonds. Lower bonds mean fewer points, but the lineup usually stays the same.",
  ]));
  posts.push(post("tip-memories", "8 · Memories: small, but they add up", ["Lineup"], [
    `A memory usually moves the score by 0–3 %, the main spiker's own memory much more (${kg.n}'s memory is worth **${Math.abs(kg.mv).toFixed(0)} %** in the Global Power team).`,
    "",
    "• Give the main spiker his best memory first.",
    "• Test (12.12.2026, JP Bokuto teams, 2000 matches): Akaashi's memory beat Shirabu's by +1.0 % (Receive) and +1.4 % (Quick); in Power both are equal.",
    `• The ${link("cc/best-team", "simulator")} shows for every player what his memory is worth.`,
  ]));
  posts.push(post("tip-potentials", "9 · Potentials: the right sets", ["Basics"], [
    "Most points come from Strength/Spirit and the attack stat of the main spiker.",
    "",
    "• Spikers: Status EnH. ×4 + Morale Surge ×2 is the usual build in the best teams.",
    "• Blockers: Forceful Guard ×4 + Precise Block ×2.",
    "• Setters: Precise Set ×4 + Precise Serve ×2.",
    `• Exact main stats per card: ${link("cc/potential-guide", "Potential guide")} and ${link("cc/potential-calculator", "Potential calculator")}.`,
  ]));
  posts.push(post("tip-20", "10 · The match ends at 20 points", ["Basics"], [
    "A Club Contest match ends when one side reaches **20 points**, not when the timer runs out. More points per rally (crits, Ultimates, combos) matter more than long rallies.",
    "",
    "• The boss digs your first spike back in most rallies and the second one scores, so a strong 2nd attack is worth a lot.",
    "• Teams that bring their big Ultimates early score more over 20 points.",
  ]));
  return posts.map((p) => Object.assign(p, { hash: require("crypto").createHash("sha1").update(JSON.stringify(p.messages)).digest("hex").slice(0, 12) }));
};
