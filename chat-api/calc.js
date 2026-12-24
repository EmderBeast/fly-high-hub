// Kopie von hfh-discord-bot/src/calc.js für den Web-Chat. Rechner des Fly High Hub (Wiki-Tabs "Diamanten" und "Gacha") als Werkzeuge für den Bot.
// Gleiche Regeln wie auf der Seite (wiki/lib/rechner.js): Einnahmen-Quellen mit täglich/wöchentlich/alle 2 Wochen/monatlich/einmalig,
// 1 Zug = 150 Diamanten, SP/UR 0,1 % mit Anstieg ab Zug 91 und Garantie bei 140, SSR-Wunschbanner 1 % mit Garantie bei 80 und 50/50.

export const PULL_COST = 150;
const MODELS = {
  feat: { base: 0.001, start: 90, add: 0.0032, cap: 140 },
  ssr: { base: 0.01, start: 60, add: 0.037, cap: 80 },
};

// Übliche Quellen eines aktiven Spielers (Startwerte der Seite, vom HFH Calculator & Planner von senzaemon_giyuu).
// v: hängt stark vom Spieler ab. Wöchentlich = montags, alle 2 Wochen = mittwochs, monatlich = am 1.
export const DEFAULT_SOURCES = [
  ["Daily Mission", 60, "daily"], ["Training Program", 85, "daily"], ["Peak Daily Rankings", 30, "daily", 1], ["Peak Daily Challenge", 15, "daily"],
  ["Daily Comfort Pack", 10, "daily"], ["Quiz", 10, "daily"],
  ["Specialty Trial", 520, "weekly", 1], ["Casual Games", 150, "weekly", 1], ["Weekend Bonus", 120, "weekly"], ["Weekly Mission", 100, "weekly"],
  ["Instagram", 88, "weekly", 1], ["Triple Clash", 60, "weekly", 1], ["Club Bonus", 50, "weekly", 1], ["Garden Order Goals", 50, "weekly"],
  ["Match Streak 2v2", 960, "biweekly", 1], ["Match Streak 3v3", 720, "biweekly", 1], ["Character Event", 775, "biweekly", 1], ["Check-in Bonus", 50, "biweekly"],
  ["Peak Season Rank", 350, "monthly", 1], ["Maintenance", 300, "monthly"], ["Triple Clash Rank Up", 280, "monthly", 1], ["Triple Clash Final Rank", 100, "monthly", 1],
].map(([name, amount, freq, v]) => ({ name, amount, freq, v: !!v }));

// wie das Tutorial des Rechners: Rang-Belohnungen (Schritt 3), Club/Events/Extras (Schritt 4), Monatspässe für Echtgeld (Schritt 2)
export const RANKS = ["Peak Daily Rankings", "Peak Season Rank", "Triple Clash Final Rank", "Triple Clash Rank Up", "Match Streak 2v2", "Match Streak 3v3", "Specialty Trial"];
export const EXTRAS = ["Club Bonus", "Instagram", "Character Event", "Casual Games", "Triple Clash", "Garden Order Goals"];
export const DAILIES = ["Daily Mission", "Training Program", "Peak Daily Challenge", "Daily Comfort Pack", "Quiz"];

const iso = (d) => d.toISOString().slice(0, 10);
const parse = (s) => new Date(String(s).slice(0, 10) + "T00:00:00Z");
const addDays = (d, n) => new Date(d.getTime() + n * 864e5);
const fmt = (n) => Math.round(n).toLocaleString("en-US");

// ---------- Spieler und Banner ----------
// Web-Fassung: "root" ist hier das fertige Datenobjekt (chat-api/daten.js).
const hub = (H) => H;
const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9\s]/g, " ");
const ALIAS = { ws: "winter sports", wb: "winter break", scf: "school festival", te: "term end", ff: "fireworks festival", spf: "sports festival", as: "after school", bb: "blazing beach", hw: "halloween" };
// Release-Liste (UR/SP mit Daten) plus die Basiskarten SSR/SR/R/N aus den Spieler-Einträgen (gibt es in Global und JP seit Start).
// Ohne die Basiskarten ließen sich z. B. Libero Komi (SSR) oder Tanaka (SSR) in den Simulationen nicht tauschen.
let CARDS = null, CARDS_KEY = null;
function allCards(H, root) {
  if (CARDS && CARDS_KEY === H) return CARDS;
  const ids = new Set(H.release.map((c) => c.id)), base = [];
  const title = new Map((H.chunks || []).filter((c) => c.kind === "player").map((c) => [norm(c.title).trim(), c.title]));
  const chars = H.simChars || [];
  const tc = (s) => String(s).toLowerCase().replace(/(^|[\s(\-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
  for (const c of chars) {
    if (ids.has(c.id) || !/^(SSR|SR|R|N)$/.test(c.rarity)) continue;
    const name = title.get(norm(c.name).trim()) || String(c.name).toLowerCase().replace(/\p{L}/gu, (x) => x.toUpperCase());
    base.push({ id: c.id, name, r: c.rarity, gl: "base", jp: "base", glEst: null, base: true });
  }
  // 04.12.2026: some release entries have no English name (e.g. Kunimi Sports Festival); they could not be found, so swaps with
  // them were silently dropped ("Akira Kunimi is not in the team"). Fill the name from the simulator data.
  const nameOf = new Map(chars.map((c) => [c.id, c.name]));
  const rel = H.release.map((c) => (c.name || !nameOf.has(c.id) ? c : Object.assign({}, c, { name: tc(nameOf.get(c.id)) })));
  CARDS = rel.concat(base); CARDS_KEY = H; return CARDS;
}
export function findPlayer(root, name) {
  const H = hub(root); if (!H || !name) return [];
  const toks = norm(name).split(/\s+/).filter(Boolean).flatMap((t) => (ALIAS[t] ? ALIAS[t].split(" ") : [t]));
  // alle Wörter müssen passen; bei mehreren zuerst die Varianten, die bald einen Global-Banner haben oder noch nicht in Global sind (die fragt man meist), dann die kürzesten Namen
  const today = new Date().toISOString().slice(0, 10);
  const soon = new Set((H.banners.gl || []).filter((x) => x.e.slice(0, 10) >= today && x.c.length <= 3).flatMap((x) => x.c));
  const up = (c) => (soon.has(c.id) || (!c.gl && c.glEst) ? 0 : 1);
  // Seltenheit als Wort ("Oikawa UR", "Tanaka SSR") filtert nach Seltenheit statt nach Namen
  const RAR = new Set(["sp", "ur", "ssr", "sr", "r", "n"]), rar = toks.filter((t) => RAR.has(t)), words = toks.filter((t) => !RAR.has(t));
  if (!words.length) return [];
  // exakt genannter Name zuerst ("Haruki Komi" = die SSR-Basiskarte, nicht Komi School Festival)
  const want = norm(name).trim(), exact = (c) => (norm(c.name).trim() === want ? 0 : 1);
  // Wörter am Wortanfang ("Kita" = Shinsuke Kita, nicht Yukitaka Izumi); nur wenn nichts passt, irgendwo im Namen
  const rarOk = (c) => rar.every((t) => String(c.r).toLowerCase() === t);
  const pre = (c) => { const ws = norm(c.name).split(/\s+/); return words.every((t) => ws.some((w) => w.startsWith(t))); };
  let hits = allCards(H, root).filter((c) => rarOk(c) && pre(c));
  if (!hits.length) hits = allCards(H, root).filter((c) => rarOk(c) && words.every((t) => norm(c.name).includes(t)));
  return hits.sort((x, y) => exact(x) - exact(y) || up(x) - up(y) || (x.base ? 1 : 0) - (y.base ? 1 : 0) || x.name.length - y.name.length);
}
// Wann kommt der Spieler (nächster Banner ab heute)? Global: echter Banner, sonst geschätzt (JP + lag)
export function nextBanner(root, c, region = "gl", now = new Date()) {
  const H = hub(root); const t = now.toISOString().slice(0, 16);
  const bs = (H.banners[region] || []).filter((b) => b.c.includes(c.id));
  const run = bs.find((b) => b.s <= t && t <= b.e), next = bs.find((b) => b.s > t);
  if (run) return { date: run.s.slice(0, 10), end: run.e.slice(0, 10), running: true, name: run.name, kind: run.kind };
  if (next) return { date: next.s.slice(0, 10), end: next.e.slice(0, 10), name: next.name, kind: next.kind };
  if (region === "gl" && !c.gl && c.glEst) return { date: c.glEst, estimated: true };
  return null;
}

// ---------- Diamanten ----------
function incomeOn(sources, d, start) {
  let sum = 0;
  const dow = d.getUTCDay(), dom = d.getUTCDate(), last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  for (const s of sources) {
    const a = Number(s.amount) || 0;
    if (s.freq === "daily") sum += a;
    else if (s.freq === "weekly" && dow === (s.day ?? 1)) sum += a;
    else if (s.freq === "monthly" && dom === Math.min(s.day ?? 1, last)) sum += a;
    else if (s.freq === "once" && s.date && iso(d) === String(s.date).slice(0, 10)) sum += a;
    else if (s.freq === "biweekly") {
      // Anker: wie auf der Seite der nächste Mittwoch ab dem Start, wenn nichts angegeben ist
      const anchor = s.date ? parse(s.date) : addDays(start, (3 - start.getUTCDay() + 7) % 7);
      const df = Math.round((d - anchor) / 864e5); if (((df % 14) + 14) % 14 === 0) sum += a;
    }
  }
  return sum;
}
const perDay = (sources) => sources.reduce((p, s) => p + (Number(s.amount) || 0) * ({ daily: 1, weekly: 1 / 7, biweekly: 1 / 14, monthly: 12 / 365 }[s.freq] || 0), 0);

// input: { current, date?, goal?, player?, region?, today_done?, use_defaults?, sources?, extra_daily? }
export function diamonds(root, input = {}, now = new Date()) {
  const start = parse(iso(now));
  const custom = Array.isArray(input.sources) ? input.sources.filter((s) => s && s.freq && Number.isFinite(Number(s.amount))) : [];
  let sources = input.use_defaults === false ? [] : DEFAULT_SOURCES.slice();
  // eigene Quellen mit gleichem Namen ersetzen die Startwerte, neue kommen dazu
  for (const s of custom) { const i = sources.findIndex((x) => norm(x.name) === norm(s.name)); if (i >= 0) sources[i] = { ...sources[i], ...s }; else sources.push(s); }
  if (input.extra_daily) sources.push({ name: "Extra per day", amount: Number(input.extra_daily), freq: "daily" });
  // Antworten auf die Rückfragen: ausgeschaltete Quellen, keine Rang-Belohnungen, Monatspässe (Diamanten pro Tag laut Shop)
  const offs = (Array.isArray(input.off) ? input.off : []).map(norm);
  if (input.ranks === "none") offs.push(...RANKS.map(norm));
  if (input.dailies === "none") offs.push(...DAILIES.map(norm));
  if (input.extras === "none") offs.push(...EXTRAS.map(norm));
  const off = sources.filter((x) => offs.some((o) => o && norm(x.name).includes(o)));
  sources = sources.filter((x) => !off.includes(x));
  for (const [k, n] of [["monthly_pass", "Monthly Pass"], ["premium_pass", "Premium Monthly Pass"]]) if (Number(input[k]) > 0) sources.push({ name: n, amount: Number(input[k]), freq: "daily" });
  const cur = Number(input.current) || 0, todayDone = input.today_done !== false;
  const lines = [];
  let target = input.date ? parse(input.date) : null, label = input.date ? String(input.date).slice(0, 10) : "";
  if (!target && input.player) {
    const cs = findPlayer(root, input.player);
    if (!cs.length) return `No player found for "${input.player}". Use the full name and variant, e.g. "Oikawa School Festival".`;
    if (cs.length > 1 && norm(cs[0].name) !== norm(input.player)) lines.push(`(Matched "${cs[0].name}"; other matches: ${cs.slice(1, 4).map((c) => c.name).join(", ")})`);
    const b = nextBanner(root, cs[0], input.region || "gl", now);
    if (!b) return `${cs[0].name}: no coming ${input.region === "jp" ? "JP" : "Global"} banner known.`;
    target = parse(b.date);
    label = `${b.date}, ${b.running ? "banner running now" : b.estimated ? "ESTIMATED Global date of " + cs[0].name : (b.kind || "") + " banner \"" + (b.name || "") + "\" with " + cs[0].name}`;
  }
  const bal = (days) => { let x = cur; for (let i = 0; i <= days; i++) if (!(i === 0 && todayDone)) x += incomeOn(sources, addDays(start, i), start); return x; };
  const pd = perDay(sources);
  lines.push(`Income with ${input.use_defaults === false ? "the given sources" : "the wiki's example sources of an active player" + (custom.length ? " plus/overriding the given ones" : "")}: about ${fmt(pd)}/day, ${fmt(pd * 7)}/week, ${fmt(pd * 30)}/month.`);
  if (target) {
    const days = Math.round((target - start) / 864e5);
    if (days < 0) return `The date ${label} is in the past.`;
    // am Bannertag selbst zählt das Einkommen des Tages mit (Banner startet 06:00, Tagesbelohnungen gibt es ab Reset)
    const b = bal(days);
    lines.push(`Start: ${fmt(cur)} diamonds on ${iso(start)}${todayDone ? " (today's rewards already collected)" : ""}.`);
    lines.push(`On ${label}: about ${fmt(b)} diamonds (in ${days} days) = ${Math.floor(b / PULL_COST)} pulls at ${PULL_COST} each.`);
    lines.push(`An SP/UR player is guaranteed at 140 pulls = 21,000 diamonds (from pity 0). For the chance with this many diamonds use the gacha tool.`);
  }
  if (input.goal) {
    const g = Number(input.goal);
    let x = cur, d = 0;
    for (; d <= 3650 && x < g; d++) if (!(d === 0 && todayDone)) { x += incomeOn(sources, addDays(start, d), start); if (x >= g) break; }
    lines.push(x >= g ? `Goal ${fmt(g)} reached on ${iso(addDays(start, d))} (in ${d} days).` : `Goal ${fmt(g)} not reached within 10 years with this income.`);
  }
  if (off.length) lines.push("Switched off: " + off.map((x) => x.name).join(", ") + ".");
  const passes = sources.filter((x) => /Monthly Pass/.test(x.name));
  lines.push(passes.length ? "Paid passes counted: " + passes.map((x) => `${x.name} ${x.amount}/day`).join(", ") + "." : "No paid monthly pass counted.");
  lines.push("Example sources (change them if the user gives his real income): " + sources.map((s) => `${s.name} ${s.amount} ${s.freq}`).join(", ") + ". Many of them depend on rank/club/participation.");
  return lines.join("\n");
}

// ---------- Gacha ----------
function hazard(m, n) { if (n >= m.cap) return 1; return Math.min(1, m.base + (n > m.start ? m.add * (n - m.start) : 0)); }
function pmf(m, p0) {
  p0 = Math.max(0, Math.min(m.cap - 1, p0 | 0));
  const out = [0]; let surv = 1;
  for (let n = p0 + 1; n <= m.cap; n++) { const h = hazard(m, n); out.push(surv * h); surv *= 1 - h; }
  return out;
}
function conv(a, b) { const r = new Array(a.length + b.length - 1).fill(0); for (let i = 0; i < a.length; i++) { if (!a[i]) continue; for (let j = 0; j < b.length; j++) r[i + j] += a[i] * b[j]; } return r; }
function mix(parts) { const len = Math.max(...parts.map((p) => p[1].length)); const r = new Array(len).fill(0); for (const [w, d] of parts) d.forEach((v, i) => (r[i] += w * v)); return r; }

// input: { player? | rarity?, copies?, pity?, tickets?, diamonds?, lost_5050? }
export function gacha(root, input = {}, now = new Date()) {
  let rarity = String(input.rarity || "").toUpperCase(), who = "";
  const out = [];
  if (input.player) {
    const cs = findPlayer(root, input.player);
    if (cs.length) { rarity = cs[0].r; who = cs[0].name; }
    else if (!rarity) return `No player found for "${input.player}".`;
  }
  if (!["SP", "UR", "SSR"].includes(rarity)) return "Rarity must be SP, UR or SSR (R/N cards are not on these banners).";
  const feat = rarity !== "SSR", m = feat ? MODELS.feat : MODELS.ssr;
  const copies = Math.max(1, Math.min(10, Number(input.copies) || 1)), pity = Math.max(0, Number(input.pity) || 0), tickets = Math.max(0, Number(input.tickets) || 0);
  const A = pmf(m, pity), B = pmf(m, 0);
  let d;
  if (feat) { d = A; for (let i = 1; i < copies; i++) d = conv(d, B); }
  else {
    const B2 = conv(B, B), B3 = conv(B2, B);
    const first = input.lost_5050 ? mix([[0.5, A], [0.5, conv(A, B)]]) : mix([[0.5, A], [0.25, conv(A, B)], [0.25, conv(A, B2)]]);
    const next = mix([[0.5, B], [0.25, B2], [0.25, B3]]);
    d = first; for (let i = 1; i < copies; i++) d = conv(d, next);
  }
  const cdf = []; let c = 0, mean = 0; d.forEach((p, i) => { c += p; cdf.push(c); mean += i * p; });
  const q = (x) => cdf.findIndex((v) => v >= x - 1e-12);
  const dia = (n) => Math.max(0, n - tickets) * PULL_COST;
  const med = q(0.5), p90 = q(0.9), worst = cdf.length - 1;
  out.push(`${who ? who + " (" + rarity + ")" : rarity} banner, ${copies} cop${copies > 1 ? "ies" : "y"}, pity ${pity}${tickets ? ", " + tickets + " tickets" : ""}. Rates: ${feat ? "0.1 % per pull, rising +0.32 % per pull from pull 91, guaranteed at pull 140" : "1 % SSR per pull, rising +3.7 % from pull 61, guaranteed at 80; 50 % the wished card, sure after 2 lost 50/50"}.`);
  out.push(`Average ${fmt(mean)} pulls = ${fmt(dia(mean))} diamonds; lucky half (50 %) ${med} pulls = ${fmt(dia(med))}; 90 % sure ${p90} pulls = ${fmt(dia(p90))}; worst case (guarantee) ${worst} pulls = ${fmt(dia(worst))}.`);
  if (input.diamonds != null) {
    const n = Math.floor(Number(input.diamonds) / PULL_COST) + tickets;
    const p = n >= cdf.length ? 1 : n > 0 ? cdf[n] : 0;
    out.push(`With ${fmt(input.diamonds)} diamonds${tickets ? " + " + tickets + " tickets" : ""} = ${n} pulls: ${(p * 100).toFixed(1)} % chance to get ${copies > 1 ? "all " + copies + " copies" : "it"}.`);
  }
  if (who) {
    const b = nextBanner(root, findPlayer(root, input.player)[0], input.region || "gl", now);
    if (b) out.push(`Next ${input.region === "jp" ? "JP" : "Global"} banner: ${b.running ? "running now until " + b.end : b.date + (b.estimated ? " (estimated)" : "")}.`);
  }
  return out.join("\n");
}
