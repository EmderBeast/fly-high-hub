// "What the game files reveal": node tools/video/gen/files.cjs [YYYY-MM-DD] > tools/video/videos/files-<date>.json
// Quellen: wiki/lib/release.js (feste Global-Termine), wiki/lib/rechner.js (Gacha MODELS), wiki/lib/matchguess.js (Paarungen), Notizen Kuroo Flag MAINTAIN (Tabelle + JP-Mitschnitte 10.12.), Global-folgt-Japan-Auswertung (12.12.).
const fs = require("fs"), path = require("path"); const HUB = path.resolve(__dirname, "../../..");
global.window = global; require(path.join(HUB, "wiki/lib/release.js")); require(path.join(HUB, "wiki/lib/matchguess.js"));
const src = fs.readFileSync(path.join(HUB, "wiki/lib/rechner.js"), "utf8");
const m = src.match(/feat:\s*\{ base: ([\d.]+),\s*start: (\d+), add: ([\d.]+),\s*cap: (\d+) \}/), SP = { base: +m[1], start: +m[2], add: +m[3], cap: +m[4] };
const date = process.argv[2] || new Date().toISOString().slice(0, 10);
const MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const fmt = (s) => { const d = new Date(s + "T00:00Z"); return `${MON[d.getUTCMonth()]} ${d.getUTCDate()}`; };
const nm = (c) => { const x = c.n.en.match(/^(.*?) \((.+)\)$/), w = x[1].split(" "), l = w[w.length - 1]; return { s: l[0] + l.slice(1).toLowerCase(), set: x[2] }; };
const fixed = HFH_REL.chars.filter((c) => c.gl && c.gl >= date).sort((a, b) => a.gl.localeCompare(b.gl));
const jpOnly = HFH_REL.chars.filter((c) => c.inGl === false && c.r === "SP").length;
const lst = (a) => a.length < 3 ? a.join(" and ") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
const scenes = [];
scenes.push({ say: "What the game files reveal. Everything the game does is written in its tables: release dates, gacha odds, who gets a buff. We read them, and some of it is not what the game tells you.", els: [
  { kind: "big", x: 120, y: 230, lines: ["What the files", "reveal"], size: 120, at: 0.1 },
  { kind: "tag", x: 126, y: 520, text: "Global + Japan game tables", at: 0.8 },
  { kind: "chip", x: 126, y: 640, head: "In this video", text: "Dates · odds · hidden rules", color: "k", at: 1.6, anim: "up" }] });
const sayD = `First: release dates. New players are in the Global files before they show up in the game. Right now the files already have ${lst(fixed.map((c) => `${nm(c).s} from ${nm(c).set} on ${fmt(c.gl)}`))}. And ${jpOnly} more SP players exist only in the Japan files so far.`;
scenes.push({ say: sayD, els: [
  { kind: "tag", x: 120, y: 110, text: "1 · Dates before the news" },
  ...fixed.map((c, i) => ({ kind: "photo", x: 140 + i * 420, y: 240, w: 360, h: 420, src: `photo/${c.id}.webp`, label: `${nm(c).s} · ${fmt(c.gl)}`, atF: Math.max(0.1, sayD.indexOf(nm(c).s) / sayD.length), rot: i % 2 ? 3 : -2 })),
  { kind: "stamp", x: 160, y: 780, text: `+ ${jpOnly} Japan-only SPs`, atF: 0.85 }] });
scenes.push({ say: `Second: the real gacha odds. The game shows one overall chance of zero point nine nine percent for an SP. Behind it, the table says ${SP.base * 100} percent per pull, rising from pull ${SP.start + 1}, and a guarantee at pull ${SP.cap}. So almost nobody gets the card early, and almost everyone needs over a hundred pulls.`, els: [
  { kind: "tag", x: 120, y: 110, text: "2 · Real gacha odds" },
  { kind: "chip", x: 140, y: 260, head: "Game shows", text: "0.992 % overall", color: "r", atF: 0.1 },
  { kind: "chip", x: 140, y: 390, head: "Table says", text: `${SP.base * 100} % per pull · rises from ${SP.start + 1} · sure at ${SP.cap}`, w: 1300, color: "g", atF: 0.35 },
  { kind: "stamp", x: 160, y: 560, text: "Over 100 pulls is normal", atF: 0.8 }] });
scenes.push({ say: "Third: who really gets a buff. Kuroo from School Flag gives Maintain at the start of each rally. Many think the whole team gets it. The table gives it to Kuroo and one other target, and our Japan match recordings confirm it: every rally exactly Kuroo plus one random teammate.", els: [
  { kind: "tag", x: 120, y: 110, text: "3 · Who gets the buff" },
  { kind: "card", x: 1250, y: 230, id: 6001, name: "KUROO", sub: "SP · SCHOOL FLAG · Flag", atF: 0.05, rot: 3 },
  { kind: "chip", x: 140, y: 270, head: "Belief", text: "Maintain for everyone", color: "r", atF: 0.25 },
  { kind: "chip", x: 140, y: 400, head: "Table + recordings", text: "Kuroo + 1 random teammate", color: "g", atF: 0.6 },
  { kind: "stamp", x: 160, y: 570, text: "Changes every rally", atF: 0.85 }] });
scenes.push({ say: `Fourth: Match Guess is not fixed. The files have only ${HFH_MG.pairs.length} pairings per round and no stored results. Both teams play at level eighty with level one skills, and mood and buffs are rolled each day. That is why we give a chance, not a sure winner.`, els: [
  { kind: "tag", x: 120, y: 110, text: "4 · Match Guess" },
  { kind: "chip", x: 140, y: 270, head: "Pairings", text: `${HFH_MG.pairs.length} per round · no stored result`, atF: 0.1 },
  { kind: "chip", x: 140, y: 400, head: "Teams", text: "Lv 80 · skills Lv 1 · random mood + buff", color: "b", atF: 0.45 },
  { kind: "stamp", x: 160, y: 570, text: "A chance, not a winner", atF: 0.8 }] });
scenes.push({ say: "Fifth: Global does not copy Japan's events. Comparing both calendars, new players come to Global about one hundred eighty days after Japan, very regularly. But events like Match Streak or Treasure Hunt follow their own Global rhythm, and festivals stay on the same calendar day every year.", els: [
  { kind: "tag", x: 120, y: 110, text: "5 · Global vs Japan" },
  { kind: "chip", x: 140, y: 270, head: "Players", text: "Japan + ~180 days", color: "g", atF: 0.1 },
  { kind: "chip", x: 140, y: 400, head: "Events", text: "own Global rhythm", color: "p", atF: 0.5 },
  { kind: "chip", x: 140, y: 530, head: "Festivals", text: "same calendar day each year", color: "b", atF: 0.8 }] });
scenes.push({ say: "All of this, the release plan, every event and the real odds, is in the wiki on Fly High Hub. See you on the court!", els: [
  { kind: "big", x: 120, y: 250, lines: ["From the files", "on Fly High Hub"], size: 110, at: 0.1 },
  { kind: "tag", x: 126, y: 530, text: "fly-high-hub.pages.dev/wiki/events", white: true, at: 1.4 },
  { kind: "logo", x: 1300, y: 260, at: 0.4, rot: 4 }] });
process.stdout.write(JSON.stringify({ id: `files-${date}`, title: "What the game files reveal", poster: 30, scenes }, null, 1));
