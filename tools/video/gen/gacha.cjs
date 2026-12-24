// "Gacha math": node tools/video/gen/gacha.cjs [YYYY-MM-DD] > tools/video/videos/gacha-<date>.json
// Regeln wie im Wiki-Gacha-Rechner (wiki/lib/rechner.js MODELS + PULL_COST, aus cardlotteryconfig/cumulativeruleconfig); hier exakt ausgerechnet.
const fs = require("fs"), path = require("path"); const HUB = path.resolve(__dirname, "../../..");
const src = fs.readFileSync(path.join(HUB, "wiki/lib/rechner.js"), "utf8");
const COST = +src.match(/const PULL_COST = (\d+)/)[1];
const mm = (k) => { const m = src.match(new RegExp(k + ":\\s*\\{ base: ([\\d.]+),\\s*start: (\\d+), add: ([\\d.]+),\\s*cap: (\\d+) \\}")); return { base: +m[1], start: +m[2], add: +m[3], cap: +m[4] }; };
const SP = mm("feat"), SSR = mm("ssr");
const haz = (m, n) => n >= m.cap ? 1 : Math.min(1, m.base + (n > m.start ? m.add * (n - m.start) : 0));
const dist = (m) => { const d = []; let s = 1; for (let n = 1; n <= m.cap; n++) { const h = haz(m, n); d.push(s * h); s *= 1 - h; } return d; };
const conv = (a, b) => { const r = new Array(a.length + b.length).fill(0); a.forEach((x, i) => b.forEach((y, j) => (r[i + j + 1] += x * y))); return r; };
const q = (d, t) => { let c = 0; for (let i = 0; i < d.length; i++) { c += d[i]; if (c >= t - 1e-12) return i + 1; } return d.length; };
const cum = (d, n) => d.slice(0, n).reduce((a, b) => a + b, 0);
const sp1 = dist(SP); let k = sp1; const cp = []; for (let c = 1; c <= 5; c++) { cp.push({ c, p50: q(k, 0.5), p90: q(k, 0.9), max: SP.cap * c }); k = conv(k, sp1); }
const s1 = dist(SSR), s2 = conv(s1, s1), s3 = conv(s2, s1), w = new Array(s3.length).fill(0);
s1.forEach((x, i) => (w[i] += 0.5 * x)); s2.forEach((x, i) => (w[i] += 0.25 * x)); s3.forEach((x, i) => (w[i] += 0.25 * x));
const W = { p50: q(w, 0.5), p90: q(w, 0.9), max: SSR.cap * 3 };
const early = Math.round(cum(sp1, SP.start) * 100);
const nf = (n) => n.toLocaleString("en-US"), dia = (n) => nf(n * COST);
const pct = (x) => String(+(x * 100).toFixed(2));
const date = process.argv[2] || new Date().toISOString().slice(0, 10);
const scenes = [];
scenes.push({ say: "Gacha math. How many pulls does a new SP really cost, how many diamonds is that, and what about the SSR wish banner? Every number here comes from the game's own banner tables.", els: [
  { kind: "big", x: 120, y: 230, lines: ["Gacha", "math"], size: 140, at: 0.1 },
  { kind: "tag", x: 126, y: 540, text: "Banner tables · exact odds", at: 0.9 },
  { kind: "chip", x: 126, y: 660, head: "In this video", text: "SP pity · copies · SSR wish · diamonds", color: "k", at: 1.8, anim: "up" },
  { kind: "card", x: 1250, y: 230, id: 5505, name: "BOKUTO", sub: "SP · SCHOOL FESTIVAL · ScF", at: 0.4, rot: 3 }] });
scenes.push({ say: `The SP banner rules. Every pull has a ${pct(SP.base)} percent chance, that's one in a thousand. From pull ${SP.start + 1} on, the chance rises by ${pct(SP.add)} percent with every pull, and at pull ${SP.cap} the card is guaranteed. One pull costs ${COST} diamonds, and after a hit the count starts over.`, els: [
  { kind: "tag", x: 120, y: 110, text: "SP banner rules" },
  { kind: "chip", x: 140, y: 250, head: "Per pull", text: `${pct(SP.base)} % · 1 in 1,000`, atF: 0.08 },
  { kind: "chip", x: 140, y: 380, head: `From pull ${SP.start + 1}`, text: `+${pct(SP.add)} % with every pull`, color: "p", atF: 0.3 },
  { kind: "chip", x: 140, y: 510, head: "Guaranteed", text: `at pull ${SP.cap}`, color: "g", atF: 0.55 },
  { kind: "chip", x: 140, y: 640, head: "Cost", text: `1 pull = ${COST} diamonds`, color: "b", atF: 0.75 }] });
scenes.push({ say: `What does that mean? Only ${early} percent of players get the SP before pull ${SP.start + 1}. Half of all players need ${cp[0].p50} pulls or more, that is ${dia(cp[0].p50)} diamonds. To be ninety percent sure, plan ${cp[0].p90} pulls, or ${dia(cp[0].p90)} diamonds. The worst case is ${SP.cap} pulls, ${dia(SP.cap)} diamonds.`, els: [
  { kind: "tag", x: 120, y: 110, text: "One copy" },
  { kind: "chip", x: 140, y: 250, head: `Before pull ${SP.start + 1}`, text: `only ${early} % of players`, color: "r", atF: 0.05 },
  { kind: "chip", x: 140, y: 380, head: "Half of players", text: `${cp[0].p50} pulls · ${dia(cp[0].p50)} dia.`, atF: 0.3 },
  { kind: "chip", x: 140, y: 510, head: "90 % sure", text: `${cp[0].p90} pulls · ${dia(cp[0].p90)} dia.`, color: "p", atF: 0.55 },
  { kind: "chip", x: 140, y: 640, head: "Worst case", text: `${SP.cap} pulls · ${dia(SP.cap)} dia.`, color: "g", atF: 0.8 },
  { kind: "stamp", x: 1100, y: 400, text: "Plan with pity", atF: 0.9 }] });
const c2 = cp[1], c5 = cp[4];
scenes.push({ say: `More copies for resonance? Every copy starts from zero, so it adds up. Two copies: ninety percent sure after ${c2.p90} pulls, ${dia(c2.p90)} diamonds. Five copies: ${c5.p90} pulls, that is ${dia(c5.p90)} diamonds. The lucky ones never really escape the pity zone, so count on almost the full price for every copy.`, els: [
  { kind: "tag", x: 120, y: 110, text: "More copies" },
  ...cp.map((c, i) => ({ kind: "chip", x: 140, y: 230 + i * 130, head: `${c.c} ${c.c > 1 ? "copies" : "copy"} · 90 % sure`, text: `${c.p90} pulls · ${dia(c.p90)} dia.`, color: c.c === 2 || c.c === 5 ? "p" : "", atF: c.c === 2 ? 0.2 : c.c === 5 ? 0.5 : 0.05 + i * 0.03 }))] });
scenes.push({ say: `The SSR wish banner works differently. Any SSR has a ${pct(SSR.base)} percent chance, from pull ${SSR.start + 1} it rises by ${pct(SSR.add)} percent per pull, and pull ${SSR.cap} always gives an SSR. But each SSR is only fifty-fifty your wish card. After two lost fifty-fifties, the next SSR is always your wish. So for one wish card: half of players need ${W.p50} pulls, ninety percent sure takes ${W.p90}, and the worst case is ${W.max}.`, els: [
  { kind: "tag", x: 120, y: 110, text: "SSR wish banner" },
  { kind: "chip", x: 140, y: 240, head: "Any SSR", text: `${pct(SSR.base)} % · +${pct(SSR.add)} % from pull ${SSR.start + 1} · sure at ${SSR.cap}`, w: 1200, atF: 0.05 },
  { kind: "chip", x: 140, y: 380, head: "Wish card", text: "50/50 · after 2 losses guaranteed", color: "p", atF: 0.35 },
  { kind: "chip", x: 140, y: 520, head: "Half of players", text: `${W.p50} pulls · ${dia(W.p50)} dia.`, atF: 0.65 },
  { kind: "chip", x: 140, y: 650, head: "90 % sure", text: `${W.p90} pulls · ${dia(W.p90)} dia.`, color: "r", atF: 0.78 },
  { kind: "chip", x: 140, y: 780, head: "Worst case", text: `${W.max} pulls · ${dia(W.max)} dia.`, color: "g", atF: 0.9 }] });
scenes.push({ say: "Three tips. First, plan with the ninety percent number, not with luck. Second, tickets count as pulls, so add them before you buy anything. Third, check our best-team videos first: a card that is in every best team is worth a full pity, a card that is only nice to have is not.", els: [
  { kind: "tag", x: 120, y: 110, text: "3 tips" },
  { kind: "chip", x: 140, y: 260, head: "1", text: "Plan with 90 %, not with luck", color: "g", atF: 0.05 },
  { kind: "chip", x: 140, y: 390, head: "2", text: "Tickets = pulls · count them first", color: "b", atF: 0.3 },
  { kind: "chip", x: 140, y: 520, head: "3", text: "Only full pity for must-have cards", color: "p", atF: 0.55 }] });
scenes.push({ say: "Put in your diamonds, tickets and pity, and the gacha calculator on Fly High Hub tells you your exact chance. See you on the court!", els: [
  { kind: "big", x: 120, y: 250, lines: ["Gacha calculator", "on Fly High Hub"], size: 110, at: 0.1 },
  { kind: "tag", x: 126, y: 530, text: "fly-high-hub.pages.dev/wiki", white: true, at: 1.4 },
  { kind: "logo", x: 1300, y: 260, at: 0.4, rot: 4 }] });
process.stdout.write(JSON.stringify({ id: `gacha-${date}`, title: "Gacha math", poster: 30, scenes }, null, 1));
