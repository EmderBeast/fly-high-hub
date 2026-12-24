// "Complete F2P guide": node tools/video/gen/f2p.cjs [YYYY-MM-DD] > tools/video/videos/f2p-<date>.json
// Quellen: wiki/lib/diacore.js (SOURCES: übliche Einnahmen eines aktiven Spielers, wie im Diamanten-Rechner), wiki/lib/rechner.js (Gacha MODELS/PULL_COST), wiki/lib/release.js (SP-Takt), cc/index.html BEST_WHY JP (wer in allen Bestteams steckt).
const fs = require("fs"), path = require("path"); const HUB = path.resolve(__dirname, "../../..");
const src = fs.readFileSync(path.join(HUB, "wiki/lib/rechner.js"), "utf8");
const C = require(path.join(HUB, "wiki/lib/diacore.js")), F = { daily: "D", "20h": "D", weekly: "W", biweekly: "B", monthly: "M" };
const SRC = C.SOURCES.filter((s) => s.dia).map((s) => ({ f: F[s.f], n: s.n, a: s.dia, v: !!s.v, day: C.perDay([s]) }));
const perDay = SRC.reduce((s, x) => s + x.day, 0);
const COST = +src.match(/const PULL_COST = (\d+)/)[1];
const m = src.match(/feat:\s*\{ base: ([\d.]+),\s*start: (\d+), add: ([\d.]+),\s*cap: (\d+) \}/), SP = { base: +m[1], start: +m[2], add: +m[3], cap: +m[4] };
let s = 1, c = 0, p90 = SP.cap; for (let n = 1; n <= SP.cap; n++) { const h = n >= SP.cap ? 1 : SP.base + (n > SP.start ? SP.add * (n - SP.start) : 0); c += s * h; s *= 1 - h; if (c >= 0.9) { p90 = n; break; } }
global.window = global; require(path.join(HUB, "wiki/lib/release.js"));
const date = process.argv[2] || new Date().toISOString().slice(0, 10);
const half = new Date(Date.parse(date) + 182 * 864e5).toISOString().slice(0, 10);
const nSP = HFH_REL.chars.filter((x) => x.r === "SP" && x.inGl !== false && ((x.gl && x.gl >= date && x.gl <= half) || (!x.gl && x.jp && new Date(Date.parse(x.jp) + 180 * 864e5).toISOString().slice(0, 10) <= half && new Date(Date.parse(x.jp) + 180 * 864e5).toISOString().slice(0, 10) >= date))).length;
const days90 = Math.round(p90 * COST / perDay), canGet = Math.floor(182 * perDay / (p90 * COST));
const html = fs.readFileSync(path.join(HUB, "cc/index.html"), "utf8");
const grab = (k) => { const i = html.indexOf(k + " = ") + k.length + 3; let d = 0, j = i, str = false, esc = false;
  for (; j < html.length; j++) { const ch = html[j]; if (str) { if (esc) esc = false; else if (ch === "\\") esc = true; else if (ch === '"') str = false; continue; }
    if (ch === '"') str = true; else if (ch === "{") d++; else if (ch === "}") { d--; if (!d) break; } } return JSON.parse(html.slice(i, j + 1)); };
const nf = (n) => Math.round(n).toLocaleString("en-US");
const top = SRC.filter((x) => x.f !== "D").sort((a, b) => b.a - a.a).slice(0, 5), daily = SRC.filter((x) => x.f === "D").reduce((t, x) => t + x.a, 0);
const FN = { D: "a day", W: "a week", B: "every two weeks", M: "a month" };
const scenes = [];
scenes.push({ say: "The complete free to play guide. How many diamonds you really get without paying, how many SP players that buys, and how to spend them so your team keeps up.", els: [
  { kind: "big", x: 120, y: 230, lines: ["Free to play", "guide"], size: 130, at: 0.1 },
  { kind: "tag", x: 126, y: 540, text: "Diamond + gacha calculator", at: 0.9 },
  { kind: "chip", x: 126, y: 660, head: "In this video", text: "Income · what it buys · what to skip", color: "k", at: 1.8, anim: "up" },
  { kind: "card", x: 1250, y: 230, id: 5601, name: "TENDO", sub: "SP · WINTER BREAK · WB", at: 0.4, rot: 3 }] });
const sayI = `An active free player gets about ${nf(perDay)} diamonds a day. The daily tasks alone give ${daily}. The big chunks come from ${top.slice(0, 3).map((x) => `${x.n}, ${nf(x.a)} ${FN[x.f]}`).join("; ")}. These are typical values from our diamond calculator, your rank and club change them.`;
scenes.push({ say: sayI, els: [
  { kind: "tag", x: 120, y: 110, text: "Your free income" },
  { kind: "stamp", x: 140, y: 230, text: `≈ ${nf(perDay)} / day`, atF: 0.08 },
  { kind: "chip", x: 140, y: 400, head: "Daily tasks", text: `${daily} diamonds a day`, atF: 0.2 },
  ...top.slice(0, 3).map((x, i) => ({ kind: "chip", x: 140, y: 530 + i * 130, head: x.n, text: `${nf(x.a)} ${FN[x.f]}`, color: ["p", "b", "g"][i], atF: Math.max(0.3, sayI.indexOf(x.n) / sayI.length) }))] });
scenes.push({ say: `What does that buy? To be ninety percent sure of a new SP you need ${p90} pulls, that is ${nf(p90 * COST)} diamonds. With ${nf(perDay)} a day, that takes about ${days90} days. But Global gets around ${nSP} new SP players in the next six months. Free, you can afford about ${canGet} of them.`, els: [
  { kind: "tag", x: 120, y: 110, text: "What it buys" },
  { kind: "chip", x: 140, y: 250, head: "One SP · 90 % sure", text: `${p90} pulls · ${nf(p90 * COST)} diamonds`, atF: 0.08 },
  { kind: "chip", x: 140, y: 380, head: "Saving time", text: `≈ ${days90} days`, color: "p", atF: 0.35 },
  { kind: "chip", x: 140, y: 510, head: "Next 6 months", text: `≈ ${nSP} new SP players`, color: "b", atF: 0.6 },
  { kind: "stamp", x: 160, y: 680, text: `Free: about ${canGet} of ${nSP}`, red: true, atF: 0.85 }] });
const W = grab("BEST_WHY"), cnt = {};
for (const k of ["p", "q", "r", "b"]) for (const r of W[`b_jp_${k}`].rows) if (r.a && r.c != null && r.c <= -3) cnt[r.n] = (cnt[r.n] || 0) + 1;
const short = (n) => { const w = n.replace(/ \(.+\)$/, "").split(" "), l = w[w.length - 1]; return (l === "OJIRO" ? "Aran" : l[0] + l.slice(1).toLowerCase()) + ((n.match(/\((.+)\)/) || [])[1] ? " from " + n.match(/\((.+)\)/)[1] : ""); };
scenes.push({ say: "So the rule is simple: skip most banners. Pull only for players that are in many best teams, and save everything else. A card that is in all four Japan best teams will still matter when Global gets the next ones, a card in one team will not. Our video on the next six months shows which ones are worth saving for.", els: [
  { kind: "tag", x: 120, y: 110, text: "Rule 1 · Skip most banners" },
  { kind: "chip", x: 140, y: 270, head: "Pull", text: "Players in many best teams", color: "g", atF: 0.15 },
  { kind: "chip", x: 140, y: 400, head: "Skip", text: "Nice-to-have cards", color: "r", atF: 0.35 },
  { kind: "stamp", x: 160, y: 570, text: "Save, then go to pity", atF: 0.7 }] });
scenes.push({ say: "Rule two: never stop halfway. The SP chance is tiny until pull ninety-one, so a hundred pulls without the card are a hundred pulls of pity you can still use on that banner. Start pulling only when you can reach pity.", els: [
  { kind: "tag", x: 120, y: 110, text: "Rule 2 · Pull to pity or not at all" },
  { kind: "chip", x: 140, y: 270, head: "Pulls 1–90", text: "0.1 % per pull", color: "r", atF: 0.15 },
  { kind: "chip", x: 140, y: 400, head: `Pull ${SP.cap}`, text: "guaranteed", color: "g", atF: 0.45 },
  { kind: "stamp", x: 160, y: 570, text: `Have ${nf(SP.cap * COST)} ready`, atF: 0.75 }] });
scenes.push({ say: "Rule three: collect every free source. The two-week Match Streaks and the character events alone are over a hundred and fifty diamonds a day. Missing one event costs more than skipping your daily tasks for a week.", els: [
  { kind: "tag", x: 120, y: 110, text: "Rule 3 · Play every event" },
  { kind: "chip", x: 140, y: 270, head: "Every 2 weeks", text: "Match Streak 2v2 + 3v3 + character event", color: "p", atF: 0.15 },
  { kind: "stamp", x: 160, y: 450, text: "Events > daily tasks", atF: 0.7 }] });
scenes.push({ say: "Put in your own income in the diamond calculator on Fly High Hub, and it tells you the day you reach pity for the next banner. See you on the court!", els: [
  { kind: "big", x: 120, y: 250, lines: ["Diamond calculator", "on Fly High Hub"], size: 110, at: 0.1 },
  { kind: "tag", x: 126, y: 530, text: "fly-high-hub.pages.dev/wiki", white: true, at: 1.4 },
  { kind: "logo", x: 1300, y: 260, at: 0.4, rot: 4 }] });
process.stdout.write(JSON.stringify({ id: `f2p-${date}`, title: "Complete F2P guide", poster: 30, scenes }, null, 1));
