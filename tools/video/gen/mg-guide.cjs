// "So gewinnst du Match Guess": node tools/video/gen/mg-guide.cjs > tools/video/videos/mg-guide-<made>.json
// Quelle: wiki/lib/matchguess.js (HFH_MG: Paarungen mit Siegchance der linken Schule aus dem Peak-PvP, Spezialität, Laune, Buffs, Tage mit Ergebnis).
const fs = require("fs"), path = require("path");
const HUB = path.resolve(__dirname, "../../..");
global.window = global; require(path.join(HUB, "wiki/lib/hfh-data.js")); require(path.join(HUB, "wiki/lib/matchguess.js"));
const M = HFH_MG, CH = Object.values(HFH_RAW.characters), byId = (id) => CH.find((c) => c.id == id);
const title = (s) => s.toLowerCase().replace(/\b[a-z]/g, (x) => x.toUpperCase());
const nm = (k) => title(byId(M.lineups[k][0][0]).school);
const lst = (a) => a.length < 3 ? a.join(" and ") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
const avg = {}; for (const [a, b, p] of M.pairs) { (avg[a] = avg[a] || []).push(p); (avg[b] = avg[b] || []).push(100 - p); }
const rank = Object.keys(avg).map((k) => ({ k, v: avg[k].reduce((s, x) => s + x, 0) / avg[k].length })).sort((a, b) => b.v - a.v);
const days = Object.entries(M.days).filter(([, d]) => d.res), hits = days.filter(([, d]) => d.p !== 50 && ((d.p > 50) === (d.res[0] > d.res[1]))).length, coin = days.filter(([, d]) => d.p === 50).length;
const moodTxt = Object.entries(M.mood).map(([k, v]) => v).length;
const scenes = [];
scenes.push({ say: "How to win Match Guess. Every day you pick the winner of one school match. It looks like a coin flip, but it is not. Here is what decides the match, and how to read it before you pick.", els: [
  { kind: "big", x: 120, y: 230, lines: ["Match Guess", "how to win"], size: 120, at: 0.1 },
  { kind: "tag", x: 126, y: 520, text: "Game tables + simulator", at: 0.8 },
  { kind: "chip", x: 126, y: 640, head: "Every day", text: "Pick the winner · read 3 things first", color: "k", at: 1.6, anim: "up" },
  { kind: "img", x: 1100, y: 280, src: "mg/s8.webp", size: 260, at: 0.3 }, { kind: "img", x: 1380, y: 320, src: "mg/vs.webp", size: 130, at: 0.6, anim: "stamp" }, { kind: "img", x: 1520, y: 280, src: "mg/s5.webp", size: 260, at: 0.9 }] });
scenes.push({ say: "The rules from the game tables: both schools play at level eighty, every skill at level one, no potentials and no memories. There are only fourteen pairings per round, and the result is not fixed in advance. Each school gets a mood for every player and one random buff, and you can see both under Team Info before you pick.", els: [
  { kind: "tag", x: 120, y: 110, text: "The rules" },
  { kind: "chip", x: 140, y: 250, head: "Teams", text: "Level 80 · skills level 1 · no potentials, no memories", atF: 0.05 },
  { kind: "chip", x: 140, y: 380, head: "Pairings", text: "14 per round · result not fixed", color: "p", atF: 0.4 },
  { kind: "chip", x: 140, y: 510, head: "Random", text: "Mood per player + one buff per school", color: "b", atF: 0.62 },
  { kind: "stamp", x: 160, y: 670, text: "Check Team Info first!", atF: 0.85 }] });
const say3 = `Step one: the base strength. We let every pairing play thousands of matches in our simulator. ${nm(rank[0].k)} wins about ${Math.round(rank[0].v)} percent of all its matches, far ahead. ${nm(rank[1].k)} and ${nm(rank[2].k)} follow with about ${Math.round(rank[1].v)} and ${Math.round(rank[2].v)}. ${nm(rank[rank.length - 1].k)} is the underdog at ${Math.round(rank[rank.length - 1].v)} percent.`;
const f3 = (x) => Math.max(0, say3.indexOf(x)) / say3.length;
scenes.push({ say: say3, els: [
  { kind: "tag", x: 120, y: 110, text: "1 · Base strength" },
  ...rank.map((r, i) => ({ kind: "chip", x: i < 4 ? 140 : 1000, y: 240 + (i % 4) * 150, head: `#${i + 1} · ${M.spec[r.k]}`, text: `${nm(r.k)} · ${Math.round(r.v)} %`, color: i === 0 ? "g" : i === rank.length - 1 ? "r" : "", atF: Math.max(0.05, f3(nm(r.k))) }))] });
scenes.push({ say: "Step two: the specialty counter. Each school has a specialty, like Power or Quick. If one school's specialty counters the other one, the game shows it in Team Info, and in our tests it gives about twenty percent extra. Against an even pairing, that alone can decide the pick.", els: [
  { kind: "tag", x: 120, y: 110, text: "2 · Specialty counter" },
  { kind: "chip", x: 140, y: 260, head: "Counter", text: "Power > Receive > Quick > Block > Power", color: "g", atF: 0.1 },
  { kind: "chip", x: 140, y: 400, head: "Worth", text: "≈ +20 % in the simulator", color: "p", atF: 0.55 },
  { kind: "stamp", x: 160, y: 560, text: "Even pairing? Pick the counter", atF: 0.8 }] });
scenes.push({ say: "Step three: mood and buff. A happy face raises a player's stats, a sad face lowers them. Count the faces on both sides, and read the buff: some only work when the school counters the other one, some work every round. When the base chances are close, mood and buff tip it.", els: [
  { kind: "tag", x: 120, y: 110, text: "3 · Mood + buff" },
  { kind: "chip", x: 140, y: 260, head: "Mood", text: "Happy face = stronger · sad face = weaker", color: "g", atF: 0.05 },
  { kind: "chip", x: 140, y: 400, head: "Buff", text: "Some need the counter · some work every round", color: "b", atF: 0.45 },
  { kind: "stamp", x: 160, y: 560, text: "Close match? Count the faces", atF: 0.8 }] });
scenes.push({ say: `Does it work? So far this round we checked ${days.length} days. ${hits} of the ${days.length - coin} picks with a clear favourite were right${coin ? `, and ${coin} day was a true fifty-fifty` : ""}. Our daily chance for every pairing is on the Events page of the wiki.`, els: [
  { kind: "tag", x: 120, y: 110, text: "Track record" },
  { kind: "stamp", x: 140, y: 260, text: `${hits} / ${days.length - coin} right`, atF: 0.3 },
  { kind: "chip", x: 140, y: 420, head: "Every day", text: "Chance for today's pairing on the wiki", color: "b", atF: 0.75 }] });
scenes.push({ say: "So: base strength, then the counter, then mood and buff. Today's pick, with our chance, is always on Fly High Hub. See you on the court!", els: [
  { kind: "big", x: 120, y: 250, lines: ["Today's pick", "on Fly High Hub"], size: 110, at: 0.1 },
  { kind: "tag", x: 126, y: 530, text: "fly-high-hub.pages.dev/wiki/events", white: true, at: 1.6 },
  { kind: "chip", x: 126, y: 650, head: "Note", text: "Chances, not guarantees", color: "r", at: 3.0, anim: "up" },
  { kind: "logo", x: 1300, y: 260, at: 0.4, rot: 4 }] });
process.stdout.write(JSON.stringify({ id: `mg-guide-${M.made}`, title: "How to win Match Guess", poster: 30, scenes }, null, 1));
