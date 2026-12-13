// Ausführlicher Peak-Guide: node tools/video/gen/peak-guide.cjs [YYYY-MM-DD] > tools/video/videos/peak-guide-<date>.json
// Quellen: Peak-Seite Regeln (Spieldateien arena/arenaladder/gametype/arenaparm, 30 Garena-Kampfberichte), gen/peak-rank.json (Meta 4.63.293), peak/peak-tier-data-v2.js.
const path = require("path"); const HUB = path.resolve(__dirname, "../../..");
global.window = global; global.HFH = {}; require(path.join(HUB, "wiki/lib/hfh-data.js")); require(path.join(HUB, "peak/peak-tier-data-v2.js"));
const R = require("./peak-rank.json"), TIER = HFH.PEAK_TIER;
const CH = Object.values(HFH_RAW.characters), byId = (id) => CH.find((c) => c.id == id);
const NICK = { KOZUME: "KENMA", HAIBA: "LEV", OJIRO: "ARAN" };
const short = (id) => { const c = byId(id); if (!c) return String(id); const w = c.name.replace(/ \(.+\)$/, "").split(" "), l = w[w.length - 1]; return NICK[l] || (l === "MIYA" ? w[0] : l); };
const title = (s) => s.toLowerCase().replace(/\b[a-z]/g, (x) => x.toUpperCase());
const date = process.argv[2] || new Date().toISOString().slice(0, 10);
const toks = (o, hl = []) => Object.entries(o).map(([p, id]) => ({ side: "L", pos: +p, id, name: short(id), hl: hl.includes(id) }));
const pct = (x) => Math.round(x * 100);
const A = R.gl.atk[0], D = R.gl.def[0], JA = R.jp.atk[0], JD = R.jp.def[0];
const changed = (t) => Object.keys(t.start).filter((p) => t.start[p] !== t.end[p]).map((p) => t.start[p]);
const lst = (a) => a.length < 3 ? a.join(" and ") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
const nm = (id) => title(short(id));
const scenes = [];
scenes.push({ say: "The complete Peak Challenge guide. How points really work, when a Quick Win happens, why the attacker has the advantage, and which attack and defense teams are the best right now on Global and in Japan. Every number comes from the game files, real fight records, or thousands of simulated matches.", els: [
  { kind: "big", x: 120, y: 230, lines: ["Peak Challenge", "complete guide"], size: 120, at: 0.1 },
  { kind: "tag", x: 126, y: 520, text: `Game files + Peak simulator ${R.resEngine}`, at: 0.8 },
  { kind: "chip", x: 126, y: 640, head: "In this video", text: "Points · Quick Win · counter · best teams", color: "k", at: 1.6, anim: "up" }] });
scenes.push({ say: "The basics. In the game code the mode is called Arena. Every season lasts one calendar month, and everyone starts with one thousand points. You get five free attempts per day, and up to five more for diamonds. Lost attempts do not come back. Ranking rewards come every day at 21:00, and daily missions reset at 06:00.", els: [
  { kind: "tag", x: 120, y: 110, text: "1 · The basics" },
  { kind: "chip", x: 140, y: 240, head: "Season", text: "1 calendar month · start at 1,000 points", atF: 0.15 },
  { kind: "chip", x: 140, y: 370, head: "Attempts", text: "5 free per day + 5 for diamonds", color: "b", atF: 0.45 },
  { kind: "chip", x: 140, y: 500, head: "Rewards", text: "daily at 21:00 · missions reset 06:00", color: "p", atF: 0.75 }] });
scenes.push({ say: "How a match works. One set to five points. Your opponent is not a live player: you play against his saved defense lineup, and that defense has no planned substitutions. Only if he turned on Auto Switch do tired players below thirty percent stamina go out for a bench player of the same position. You as the attacker can substitute as you like. That is the first big advantage of the attacker.", els: [
  { kind: "tag", x: 120, y: 110, text: "2 · The match" },
  { kind: "chip", x: 140, y: 240, head: "Format", text: "1 set to 5 points", atF: 0.05 },
  { kind: "chip", x: 140, y: 370, head: "Defense", text: "saved lineup · no planned subs", color: "r", atF: 0.3 },
  { kind: "chip", x: 140, y: 500, head: "Auto Switch", text: "below 30 % stamina → same position", color: "b", atF: 0.55 },
  { kind: "stamp", x: 160, y: 670, text: "Attacker may substitute", atF: 0.85 }] });
const PTS = [[600, 10], [800, 24], [1000, 50], [1200, 75], [1400, 90]];
scenes.push({ say: "Points. The game uses an Elo formula: the more points your opponent has compared to you, the more you win. At one thousand points, beating someone with one thousand gives fifty. Beating someone with six hundred gives only ten, the minimum. Someone with fourteen hundred gives ninety. A lost attack costs you nothing at all. So always pick the strongest opponent you can still beat.", els: [
  { kind: "tag", x: 120, y: 110, text: "3 · Points (you at 1,000)" },
  ...PTS.map(([o, w], i) => ({ kind: "chip", x: 140, y: 220 + i * 120, head: `Opponent ${o.toLocaleString("en-US")}`, text: `+${w} points`, color: w >= 75 ? "g" : w <= 10 ? "r" : "", atF: 0.12 + i * 0.1 })),
  { kind: "stamp", x: 1000, y: 400, text: "Lost attack = 0 points", atF: 0.75 }] });
scenes.push({ say: "Defending is different. You only lose points when your defense loses, and the weaker the attacker, the more you lose. In thirty real fight records around five thousand points, the formula matched every win exactly, and every lost defense cost exactly four points. A defense that holds gives nothing. So at the top, your defense mostly protects you from small losses, and your attacks carry the climb.", els: [
  { kind: "tag", x: 120, y: 110, text: "4 · Defense" },
  { kind: "chip", x: 140, y: 250, head: "Lost defense", text: "you lose points · more vs weaker attackers", color: "r", atF: 0.1 },
  { kind: "chip", x: 140, y: 380, head: "30 real records", text: "every win exact · lost defense −4", color: "g", atF: 0.4 },
  { kind: "chip", x: 140, y: 510, head: "Held defense", text: "± 0 points", atF: 0.7 },
  { kind: "stamp", x: 160, y: 680, text: "Attacks carry the climb", atF: 0.88 }] });
const RANKS = [["Bronze", 1000], ["Silver", 1300], ["Gold", 1600], ["Platinum", 2000], ["Diamond", 2500], ["Master", 3000], ["Ace", 3500]];
scenes.push({ say: "Season ranks: Bronze from one thousand, Silver from thirteen hundred, Gold from sixteen hundred, Platinum from two thousand, Diamond from twenty-five hundred, Master from three thousand, and Ace from thirty-five hundred points. On a tie, whoever reached the score first ranks higher, so climb early.", els: [
  { kind: "tag", x: 120, y: 110, text: "5 · Season ranks" },
  ...RANKS.map(([n, p], i) => ({ kind: "chip", x: i < 4 ? 140 : 1000, y: 240 + (i % 4) * 140, head: n, text: `from ${p.toLocaleString("en-US")} points`, color: ["", "", "p", "b", "b", "g", "g"][i], atF: 0.08 + i * 0.1 })),
  { kind: "stamp", x: 1000, y: 800, text: "Tie: first one ranks higher", atF: 0.85 }] });
scenes.push({ say: "Quick Win. If your team rating is fifteen percent above your opponent's, you win instantly with one tap, no match played. That makes the team rating matter much more in Peak than in Club Contest: every upgrade that raises the rating can turn real matches into free wins. But between equal teams, the rating says little, the lineup decides.", els: [
  { kind: "tag", x: 120, y: 110, text: "6 · Quick Win" },
  { kind: "stamp", x: 140, y: 240, text: "Rating ≥ 115 % = instant win", atF: 0.1 },
  { kind: "chip", x: 140, y: 420, head: "So", text: "rating upgrades = free wins vs weaker teams", color: "g", atF: 0.45 },
  { kind: "chip", x: 140, y: 550, head: "But", text: "equal rating → the lineup decides", color: "p", atF: 0.75 }] });
scenes.push({ say: "The specialty counter. Power beats Receive, Receive beats Quick, Quick beats Block, and Block beats Power. Here is the second big advantage of the attacker: a defense set to automatic keeps its standard specialty, it cannot react. The attacker sees the defense and can choose the specialty that counters it. That is why the best attacks start with players who set the lineup specialty, and swap them out after the first rally.", els: [
  { kind: "tag", x: 120, y: 110, text: "7 · Counter the defense" },
  { kind: "chip", x: 140, y: 250, head: "Counter", text: "Power > Receive > Quick > Block > Power", color: "g", atF: 0.1 },
  { kind: "chip", x: 140, y: 380, head: "Defense", text: "keeps its standard specialty", color: "r", atF: 0.4 },
  { kind: "chip", x: 140, y: 510, head: "Attacker", text: "sees it and picks the counter", color: "b", atF: 0.6 },
  { kind: "stamp", x: 160, y: 680, text: "Start for the specialty, swap after rally 1", atF: 0.85 }] });
scenes.push({ say: `How we found the best teams. Every attack team played every defense team of its pool, ninety-six matches per pairing, with the same seeds. On Global that is ${R.gl.nA} attacks against ${R.gl.nD} defenses, in Japan ${R.jp.nA} against ${R.jp.nD}. An attack's score is its average win rate against all defenses, a defense's score is how often it holds.`, els: [
  { kind: "tag", x: 120, y: 110, text: "8 · The math" },
  { kind: "chip", x: 140, y: 250, head: "Per pairing", text: "96 matches · same seeds", atF: 0.1 },
  { kind: "chip", x: 140, y: 380, head: "Global", text: `${R.gl.nA} attacks × ${R.gl.nD} defenses`, color: "b", atF: 0.4 },
  { kind: "chip", x: 140, y: 510, head: "Japan", text: `${R.jp.nA} attacks × ${R.jp.nD} defenses`, color: "p", atF: 0.6 }] });
const ch = changed(A);
scenes.push({ say: `Global, best attack: it wins ${pct(A.w)} percent of its matches. It starts with ${lst(ch.map(nm))} to set the lineup specialty, and after the first rally they make room for the final six: ${lst(Object.values(A.end).map(nm))}. Oikawa from School Festival stands diagonal to Hoshiumi, so Hoshiumi is Inspired every rally. Sakunami is the libero, set on the opposite spot so he never takes a scorer off the court.`, els: [
  { kind: "tag", x: 120, y: 110, text: `Global attack · ${pct(A.w)} % wins` },
  { kind: "court", x: 110, y: 260, left: "START", right: "AFTER RALLY 1", tokens: [...toks(A.start, ch), ...toks(A.end).map((t) => ({ ...t, side: "R" }))], atF: 0.05 },
  { kind: "chip", x: 1080, y: 280, head: "Libero", text: "Sakunami · on OP", atF: 0.8 }] });
scenes.push({ say: `Global, best defense: it holds ${pct(D.w)} percent of the time. ${lst(Object.values(D.start).map(nm))}, with Nishinoya as libero. No substitutions, because a defense cannot plan any. The next best defense holds ${pct(R.gl.def[1].w)} percent, so the top is close. On defense, pick six players who are strong from the first rally to the last.`, els: [
  { kind: "tag", x: 120, y: 110, text: `Global defense · holds ${pct(D.w)} %` },
  { kind: "court", x: 110, y: 260, left: "DEFENSE", right: " ", tokens: toks(D.start), atF: 0.05 },
  { kind: "chip", x: 1080, y: 280, head: "Next best", text: `holds ${pct(R.gl.def[1].w)} %`, color: "b", atF: 0.5 },
  { kind: "stamp", x: 1100, y: 460, text: "Strong from rally 1", atF: 0.8 }] });
const jch = changed(JA);
scenes.push({ say: `Japan, best attack: ${pct(JA.w)} percent wins, the strongest number of all. It starts with ${lst(jch.map(nm))} for a Quick lineup specialty, then brings in ${lst(jch.map((id) => nm(JA.end[Object.keys(JA.start).find((p) => JA.start[p] === id)])))}. Nishinoya from Jazz is the libero. Japan's best defense holds ${pct(JD.w)} percent with ${lst(Object.values(JD.start).map(nm))}, built around Bokuto from School Festival with a Block specialty.`, els: [
  { kind: "tag", x: 120, y: 110, text: `Japan · attack ${pct(JA.w)} % · defense ${pct(JD.w)} %` },
  { kind: "court", x: 110, y: 260, left: "ATTACK (FINAL)", right: "DEFENSE", tokens: [...toks(JA.end), ...toks(JD.start).map((t) => ({ ...t, side: "R" }))], atF: 0.05 },
  { kind: "chip", x: 1080, y: 280, head: "Attack libero", text: "Nishinoya Jazz", atF: 0.45 },
  { kind: "chip", x: 1080, y: 410, head: "Defense", text: "Bokuto ScF · Block", color: "p", atF: 0.8 }] });
const tops = (k, g) => TIER.list.filter((x) => x.g === g && x[k]).sort((a, b) => b[k].v - a[k].v).slice(0, 3).map((x) => nm(x.id));
scenes.push({ say: `Which cards matter most? Our tier list measures how much each card adds over the best common card on its spot. On Global the top attack cards are ${lst(tops("a", 1))}, and the top defense cards are ${lst(tops("d", 1))}. Notice that the same names show up in both lists: in Peak, a few cards carry everything.`, els: [
  { kind: "tag", x: 120, y: 110, text: "9 · Key cards on Global" },
  { kind: "chip", x: 140, y: 260, head: "Attack top 3", text: tops("a", 1).join(" · "), color: "g", atF: 0.3 },
  { kind: "chip", x: 140, y: 390, head: "Defense top 3", text: tops("d", 1).join(" · "), color: "b", atF: 0.55 }] });
scenes.push({ say: "Five rules to climb. One: attack the strongest opponent you can still beat, a loss costs nothing. Two: raise your team rating, Quick Wins are free points. Three: start your attack for the counter specialty and swap after the first rally. Four: build your defense for the whole match, it cannot substitute. Five: use all five free attempts every day, they do not come back.", els: [
  { kind: "tag", x: 120, y: 110, text: "5 rules to climb" },
  ...["Attack the strongest you can beat", "Raise rating → Quick Wins", "Start for the counter, swap after rally 1", "Defense: strong for the whole match", "Use all 5 free attempts daily"].map((t, i) => ({ kind: "chip", x: 140, y: 220 + i * 125, head: String(i + 1), text: t, color: ["g", "b", "p", "", "r"][i], atF: 0.05 + i * 0.18 }))] });
scenes.push({ say: "Test your own attack against the whole meta, and find your best defense, on the Peak page of Fly High Hub. See you on the court!", els: [
  { kind: "big", x: 120, y: 250, lines: ["Peak simulator", "on Fly High Hub"], size: 110, at: 0.1 },
  { kind: "tag", x: 126, y: 530, text: "fly-high-hub.pages.dev/peak/meta", white: true, at: 1.4 },
  { kind: "logo", x: 1300, y: 260, at: 0.4, rot: 4 }] });
process.stdout.write(JSON.stringify({ id: `peak-guide-${date}`, title: "Peak Challenge complete guide", poster: 30, scenes }, null, 1));
