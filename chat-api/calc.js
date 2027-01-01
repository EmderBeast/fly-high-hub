// Rechner des Fly High Hub als Werkzeuge für Web-Chat und Discord-Bot (src/calc.js dort ist dieselbe Datei): Diamanten und Tickets an einem Tag, Züge und Chancen.
// Rechnet mit dem gemeinsamen Kern von Diamanten-Rechner, Pull-Planer und HFH Client (wiki/lib/diacore.js): Einnahmen, Events samt Prognosen, Pity, Gratis-Kopien und die
// Tickets, die ein Banner zurückgibt. Bis 24.12.2026 stand hier eine eigene Liste ohne Tickets und mit 775 statt 125 Diamanten je Character Event: rund ein Viertel der Züge fehlte.
// region "jp" rechnet mit Japans Regeln (C.of("jp")): Ein Zug kostet dort 300 statt 150 Diamanten, die Chance steigt früher, die Einnahmen sind andere.
// Prüfung: tools/dia/chat-test.mjs
import C from "../wiki/lib/diacore.js";

export const PULL_COST = C.COST.sp;
// "Ich habe den Monatspass" ohne Zahl: Der Chat kennt so den Betrag am Tag je Server
export const PASS = { month: `Global ${C.PASS[104011]}, Japan ${C.of("jp").PASS[104011]}`, premium: `Global ${C.PASS[104021]}, Japan ${C.of("jp").PASS[104021]}` };
// SSR-Wunschbanner: 1 % je Zug, ab Zug 61 je +3,7 %, Zug 80 sicher; die Hälfte ist die Wunschkarte, nach zwei anderen die nächste (wie wiki/lib/rechner.js, MODELS). In Japan genauso
const SSR = { base: 0.01, start: 60, add: 0.037, cap: 80 };
const KIND = { SP: "sp", UR: "ur", MEMORY: "mem" }, TIX = { sp: "SP tickets", ur: "UR tickets", mem: "Memory tickets" };

const NOTJP = "Japan server: amounts and odds from its game tables, not checked on a Japan account yet.";
const DAY = /^\d{4}-\d{2}-\d{2}/, num = (v) => Math.max(0, Number(v) || 0);
const fmt = (n) => Math.round(n).toLocaleString("en-US"), pct = (p) => (p > 1 - 1e-9 ? "100 %" : `${Math.min(99.9, p * 100).toFixed(1)} %`);

// ---------- Spieler und Banner ----------
// Web-Fassung: "root" ist hier das fertige Datenobjekt (chat-api/daten.js).
const hub = (H) => H;
const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9\s]/g, " ");
export const ALIAS = { __proto__: null, ws: "winter sports", wb: "winter break", scf: "school festival", te: "term end", ff: "fireworks festival", spf: "sports festival", as: "after school", bb: "blazing beach", hw: "halloween" };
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
  const RAR = new Set(["sp", "ur", "ssr", "sr", "r", "n"]), rar = toks.filter((t) => RAR.has(t)), words = toks.filter((t) => !RAR.has(t) && !/^(global|gl|jp|japan)$/.test(t));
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
// Wann kommt der Spieler (nächster Banner ab heute)? Global: echter Banner, sonst geschätzt (JP + lag). from und last = erster und letzter Spieltag. Zeiten wie in den Tabellen: Global = UTC, Japan = japanische Zeit
// Ohne Ende (last = null): Japans UR-Auswahlbanner steht offen, bis das Spiel es schließt. Hat die Karte daneben ein Banner mit Termin, zählt dieses, und also = Name des offenen.
// Das Banner für neue Konten zählt nicht, dort zieht kaum einer, der fragt
export function nextBanner(root, c, region = "gl", now = new Date()) {
  const H = hub(root), jp = region === "jp", t = new Date(now.getTime() + (jp ? 9 * 36e5 : 0)).toISOString().slice(0, 16);
  const first = (is) => (H.banners[region] || []).filter((x) => x.c.includes(c.id) && is(x)).sort((x, y) => (x.s < y.s ? -1 : 1))[0], dated = first((x) => x.e && x.e >= t), open = first((x) => !x.e && !/^Beginner/.test(x.name)), b = dated || open;
  if (b) return { date: b.s.slice(0, 10), end: b.e.slice(0, 10), from: C.dn(b.s), last: b.e ? C.lastDay(b.e) : null, running: b.s <= t, name: b.name, kind: b.kind, also: dated && open && open.s <= t ? open.name : null };
  // passed: Der geschätzte Tag ist vorbei, ohne dass die Karte kam
  if (!jp && !c.gl && c.glEst) { const from = C.dn(c.glEst); return { date: c.glEst, from, last: from + 13, estimated: true, passed: from < C.gameDay(now.getTime(), region) }; }
  return null;
}

const ALSO = (b) => (b.also ? ` He can also be picked in "${b.also}" right now, no end date.` : "");
const PASSED = (b) => `The estimated Global date ${b.date} has passed without a banner, and no date is known yet.`;

// ---------- Züge ----------
function hazard(m, n) { if (n >= m.cap) return 1; return Math.min(1, m.base + (n > m.start ? m.add * (n - m.start) : 0)); }
function pmf(m, p0) {
  p0 = Math.max(0, Math.min(m.cap - 1, p0 | 0));
  const out = [0]; let surv = 1;
  for (let n = p0 + 1; n <= m.cap; n++) { const h = hazard(m, n); out.push(surv * h); surv *= 1 - h; }
  return out;
}
function conv(a, b) { const r = new Array(a.length + b.length - 1).fill(0); for (let i = 0; i < a.length; i++) { if (!a[i]) continue; for (let j = 0; j < b.length; j++) r[i + j] += a[i] * b[j]; } return r; }
function mix(parts) { const len = Math.max(...parts.map((p) => p[1].length)); const r = new Array(len).fill(0); for (const [w, d] of parts) d.forEach((v, i) => (r[i] += w * v)); return r; }
const sums = (d) => { let s = 0; return d.map((p) => (s += p)); };

// cdf[n] = Chance, nach n Zügen auf EINEM Banner alle copies zu haben; der letzte Eintrag ist der Zug, bei dem es sicher ist. SP und UR: Die Gratis-Kopien der Zug-Belohnungen zählen mit (SP Zug 200, UR 200 und 400)
function curve(K, kind, copies, pity, lost) {
  if (kind) {
    const c = K.CURVE[kind], m = { base: c.base, start: c.from, add: c.add, cap: c.cap }, B = pmf(m, 0), hits = [], cdf = [0]; let h = pmf(m, pity);
    for (let i = 0; i < copies; i++) { if (i) h = conv(h, B); hits.push(sums(h)); }
    for (let n = 1; ; n++) { const need = copies - K.copies(kind, n), d = need > 0 && hits[need - 1]; if (!d || n >= d.length - 1) { cdf.push(1); return cdf; } cdf.push(d[n]); }
  }
  const A = pmf(SSR, pity), B = pmf(SSR, 0), B2 = conv(B, B), next = mix([[0.5, B], [0.25, B2], [0.25, conv(B2, B)]]);
  let d = lost ? mix([[0.5, A], [0.5, conv(A, B)]]) : mix([[0.5, A], [0.25, conv(A, B)], [0.25, conv(A, B2)]]);
  for (let i = 1; i < copies; i++) d = conv(d, next);
  return sums(d);
}
const at = (cdf, q) => cdf.findIndex((v) => v >= q - 1e-9), chanceIn = (cdf, n) => (n >= cdf.length ? 1 : cdf[Math.max(0, n)]);
// Diamanten für n Züge und Züge, die mit Tickets und Diamanten gehen; die Tickets, die das Banner bei Zug 10, 50 … zurückgibt, sind dabei
const costOf = (K, kind, n, tickets) => (kind ? K.pull(kind, n, tickets, null).fromDia * K.COST[kind] : Math.max(0, n - tickets) * K.COST.sp);
const pullsWith = (K, kind, tickets, dia) => (kind ? K.pull(kind, K.PULL_MAX, tickets, dia).made : tickets + Math.floor(dia / K.COST.sp));
const list = (a) => (a.length > 1 ? `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}` : `${a[0]}`), pullsOf = (K, kind, what) => K.REW[kind].filter(([, w]) => w === what).map(([z]) => z);

// ---------- Diamanten ----------
// Gratis-Belohnungen der Events und Prognosen Tag für Tag (tools/wissen/einnahmen.cjs) in der Form, die der Kern erwartet. skip: Event-Arten, die nicht aus dem Kalender zählen
function eventPlan(H, region, skip, careful) {
  const I = (H.income || {})[region]; if (!I) return null;
  const day = {}, iv = {}, days = (careful && I.careful) || I.day;
  for (const k in I.iv) if (!skip.has(k)) { iv[k] = I.iv[k]; for (const d in days[k]) { const t = day[d] || (day[d] = { dia: 0, sp: 0, ur: 0, mem: 0 }); C.CUR.forEach((c, i) => { t[c] += days[k][d][i]; }); } }
  return { day, iv };
}
const DAYS = { daily: 1, "20h": 20 / 24, weekly: 7, biweekly: 14, monthly: 365.25 / 12 };
const FAR = 3650; // so viele Tage rechnet er höchstens voraus
const FREQ = { daily: "daily", weekly: "weekly", biweekly: "every 2 weeks", monthly: "monthly", once: "once", "20h": "every 20 hours" };

// input: { current, sp_tickets?, ur_tickets?, memory_tickets?, pity?, copies?, date?, goal?, player?, region?, today_done?, use_defaults?, dailies?, ranks?, extras?, shops?, everything?, off?, sources?, extra_daily?, monthly_pass?, premium_pass? }
export function diamonds(root, input = {}, now = new Date()) {
  const H = hub(root), region = input.region === "jp" ? "jp" : "gl", K = C.of(region), start = K.gameDay(now.getTime()), lines = [], none = (k) => input[k] === "none";
  const careful = input.everything !== true;
  let sources = input.use_defaults === false ? [] : K.sources({ careful, dailies: !none("dailies"), ranks: !none("ranks"), extras: !none("extras"), shops: !none("shops") });
  // eigene Quellen mit gleichem Namen ersetzen Betrag und Takt der Startwerte (ihre Tickets bleiben), neue kommen dazu. Ohne Datum: alle zwei Wochen ab dem nächsten Mittwoch, einmalig ab morgen
  const own = (Array.isArray(input.sources) ? input.sources : []).filter((s) => s && FREQ[s.freq] && Number.isFinite(Number(s.amount)));
  const skip = new Set(none("ranks") ? ["streak2", "streak3"] : []); // Events, die er nicht bekommt oder für die er eigene Zahlen nennt
  for (const s of own) {
    // Eine eigene Zahl für eine Quelle, die vorsichtig nicht zählt, bringt deren Tickets mit
    if (careful && input.use_defaults !== false && !sources.some((x) => s.name && norm(x.n) === norm(s.name))) { const v = K.SOURCES.find((x) => x.v && s.name && norm(x.n) === norm(s.name)); if (v && !none(v.g)) sources.push({ ...v }); }
    const i = sources.findIndex((x) => s.name && norm(x.n) === norm(s.name)), a = DAY.test(s.date) ? s.date.slice(0, 10) : C.iso(start + (s.freq === "once" ? 1 : (3 - C.dow(start) + 7) % 7)), x = { n: s.name || "Own income", f: s.freq, dia: num(s.amount), a };
    if (i < 0) { sources.push(x); continue; }
    // Anderer Takt: in derselben Zeit gleich viele Tickets. day ist je nach Takt der Wochentag oder der Tag im Monat, gilt also nur im alten
    const o = sources[i], same = o.f === x.f, k = DAYS[o.f] && DAYS[x.f] ? DAYS[x.f] / DAYS[o.f] : 1;
    sources[i] = { ...o, ...Object.fromEntries(C.CUR.slice(1).filter((c) => o[c]).map((c) => [c, o[c] * k])), f: x.f, dia: x.dia, day: same ? o.day : undefined, a: DAY.test(s.date) || !same ? a : o.a }; if (o.ev) skip.add(o.ev);
  }
  if (num(input.extra_daily)) sources.push({ n: "Extra per day", f: "daily", dia: num(input.extra_daily) });
  const offs = (Array.isArray(input.off) ? input.off : []).map((o) => norm(o).trim().replace(/s$/, "")).filter(Boolean), off = sources.filter((s) => offs.some((o) => norm(s.n).includes(o)));
  sources = sources.filter((s) => !off.includes(s)); for (const s of off) if (s.ev) skip.add(s.ev);
  const passes = [["monthly_pass", "Monthly Pass"], ["premium_pass", "Premium Monthly Pass"]].filter(([k]) => num(input[k])).map(([k, n]) => ({ n, f: "daily", dia: num(input[k]) }));
  const events = input.use_defaults === false || none("extras") ? null : eventPlan(H, region, skip, careful);
  const have = { dia: num(input.current), sp: num(input.sp_tickets), ur: num(input.ur_tickets), mem: num(input.memory_tickets) };
  const inp = { start, done: input.today_done !== false, have, sources: [...sources, ...passes], plan: events }, tix = (st) => C.CUR.slice(1).filter((c) => Math.floor(st[c])).map((c) => `${fmt(st[c])} ${TIX[c]}`).join(", ");

  let target = null, card = null, ban = null;
  if (DAY.test(input.date)) { const label = input.date.slice(0, 10); target = C.dn(label); if (C.iso(target) !== label) return `${label} is not a date.`; if (target < start) return `The date ${label} is in the past.`; if (target > start + FAR) return `The date ${label} is more than 10 years away. This calculator looks at most 10 years ahead (until ${C.iso(start + FAR)}).`; }
  else if (input.player) {
    const cs = findPlayer(root, input.player);
    if (!cs.length) return `No player found for "${input.player}". Use the full name and variant, e.g. "Oikawa School Festival".`;
    card = cs[0]; if (cs.length > 1 && norm(card.name) !== norm(input.player)) lines.push(`(Matched "${card.name}"; other matches: ${cs.slice(1, 4).map((c) => c.name).join(", ")})`);
    ban = card.r === "SSR" ? { from: start, last: start, wish: true } : nextBanner(root, card, region, now); if (!ban) return `${card.name}: no coming ${region === "jp" ? "JP" : "Global"} banner known.`;
    if (ban.passed) { lines.push(`${card.name}: ${PASSED(ban)}`); card = ban = null; } else target = Math.max(start, ban.from);
  }
  const next30 = C.stock({ ...inp, done: true, have: {} }, start + 30), each = C.perDay(inp.sources, "dia");
  if (region === "jp") lines.push(NOTJP);
  lines.push(`Income with ${input.use_defaults === false ? "the given sources" : `${careful ? "the site's careful numbers (no wins, ranks, codes or mini games; everything=true counts all of it)" : "the site's example of an active player who takes everything"}${region === "jp" ? " in Japan" : ""}${own.length ? ", the user's own numbers included" : ""}`}: about ${fmt(each)} diamonds a day, ${fmt(each * 7)} a week. In the next 30 days ${fmt(next30.dia)} diamonds${tix(next30) ? ` and ${tix(next30)}` : ""}${events ? " (free rewards of running and forecast events included)" : ""}.`);
  if (target != null) {
    lines.push(`Start: ${fmt(have.dia)} diamonds${tix(have) ? `, ${tix(have)}` : ""} on ${C.iso(start)}${inp.done ? " (today's rewards already collected)" : ""}.`);
    const kind = card && KIND[card.r], word = card ? `${card.r === "SSR" ? "pulls on the SSR wish banner" : `${card.r} pulls`}` : "", pity = num(input.pity), copies = Math.max(1, Math.min(11, Math.floor(num(input.copies)) || 1)), cdf = card && (kind || card.r === "SSR") ? curve(K, kind, copies, pity, false) : null;
    const show = (d, what) => {
      const st = C.stock(inp, d), t = C.CUR.slice(1).map((c) => [c, Math.floor(st[c])]);
      let l = `On ${C.iso(d)}${what}: about ${fmt(st.dia)} diamonds${t.some((x) => x[1]) ? `, ${t.filter((x) => x[1]).map(([c, k]) => `${fmt(k)} ${TIX[c]}`).join(", ")}` : ""}${d > start ? ` (in ${d - start} days)` : ""}`;
      if (!card) return `${l} = ${fmt(pullsWith(K, "sp", t[0][1], st.dia))} SP pulls, or ${fmt(pullsWith(K, "ur", t[1][1], st.dia))} UR pulls, or ${fmt(pullsWith(K, "mem", t[2][1], st.dia))} Memory pulls (each with all diamonds and its own tickets).`;
      const n = pullsWith(K, kind, kind ? Math.floor(st[kind]) : 0, st.dia);
      return `${l} = ${fmt(n)} ${word}${cdf ? `, ${pct(chanceIn(cdf, n))} chance for ${copies > 1 ? `all ${copies} copies` : "him"}${pity ? ` from pity ${pity}` : ""}` : ""}.`;
    };
    lines.push(show(target, card ? `, ${ban.wish ? "SSR players can be wished for at any time" : ban.running ? "his banner is running now" : ban.estimated ? `ESTIMATED Global date of ${card.name}` : `the first day of the ${ban.kind || ""} banner "${ban.name || ""}" with ${card.name}`}` : ""));
    if (card && ban.last != null && ban.last > target) lines.push(show(ban.last, `, ${ban.estimated ? "about its last day" : "its last day (he can still pull then)"}`));
    if (card && ban.also) lines.push(ALSO(ban).trim());
    if (cdf) lines.push(`${copies > 1 ? `${copies} copies` : "One copy"} on one banner${pity ? ` from pity ${pity}` : ""}: ${at(cdf, 0.5)} pulls in half of all cases, ${at(cdf, 0.9)} to be 90 % sure, ${cdf.length - 1} for certain.${kind ? ` The tickets the banner gives back at pull ${list(pullsOf(K, kind, "t").filter((z) => z < 200))} and its free copy at pull 200 are included.` : ""}`);
  }
  if (num(input.goal)) {
    const g = num(input.goal); let hit = have.dia >= g ? start : null;
    if (hit == null) C.walk(inp, start + FAR, (d, st) => { if (hit == null && st.dia >= g) hit = d; });
    lines.push(hit != null ? `Goal ${fmt(g)} diamonds reached on ${C.iso(hit)} (in ${hit - start} days).` : `Goal ${fmt(g)} not reached within 10 years with this income.`);
  }
  if (off.length) lines.push(`Switched off: ${off.map((s) => s.n).join(", ")}.`);
  lines.push(passes.length ? `Paid passes counted: ${passes.map((s) => `${s.n} ${s.dia}/day`).join(", ")}.` : "No paid monthly pass counted.");
  if (sources.length) lines.push(`Sources counted (change them if the user gives his real income): ${sources.map((s) => `${s.n} ${[s.dia || "", ...["sp", "ur", "mem"].map((c) => (s[c] ? `${Math.round(s[c] * 100) / 100} ${TIX[c]}` : ""))].filter(Boolean).join(" + ")} ${FREQ[s.f]}`).join(", ")}. Many of them depend on rank, club and participation${events ? `; while an event of the same kind runs, its real rewards count instead${own.length ? " (not of the user's own numbers)" : ""}` : ""}.`);
  return lines.join("\n");
}

// ---------- Gacha ----------
// input: { player? | rarity?, copies?, pity?, tickets?, pulls?, diamonds?, lost_5050?, region? }
export function gacha(root, input = {}, now = new Date()) {
  let rarity = String(input.rarity || "").toUpperCase(), card = null;
  if (input.player) {
    card = findPlayer(root, input.player)[0] || null;
    if (!card && !rarity) return `No player found for "${input.player}".`;
    if (card && rarity !== "MEMORY") rarity = card.r;
  }
  if (rarity !== "SSR" && !KIND[rarity]) return "Rarity must be SP, UR, SSR or MEMORY (R/N cards are not on these banners).";
  const K = C.of(input.region), kind = KIND[rarity], cost = K.COST[kind || "sp"], copies = Math.max(1, Math.min(11, Math.floor(num(input.copies)) || 1)), pity = Math.floor(num(input.pity)), tickets = Math.floor(num(input.tickets));
  const cdf = curve(K, kind, copies, pity, !!input.lost_5050), worst = cdf.length - 1, dia = (n) => costOf(K, kind, n, tickets), step = (n) => cdf[n] - (n ? cdf[n - 1] : 0);
  let mean = 0, meanDia = 0; for (let n = 1; n <= worst; n++) { const p = step(n); if (p) { mean += n * p; meanDia += p * dia(n); } }
  const med = at(cdf, 0.5), p90 = at(cdf, 0.9), show = (n) => `${n} pulls = ${fmt(dia(n))} diamonds`, c = kind && K.CURVE[kind], out = input.region === "jp" ? [NOTJP] : [];
  const back = kind ? K.REW[kind].filter(([z, w]) => w === "t" && z < worst) : [], free = kind ? K.REW[kind].filter(([z, w]) => w === "copy" && z <= worst) : [];
  out.push(`${card ? `${card.name} (${rarity === "MEMORY" ? "his memory" : rarity})` : rarity} banner, ${copies} cop${copies > 1 ? "ies" : "y"}, pity ${pity}${tickets ? `, ${tickets} tickets` : ""}. Rates: ${kind ? `${pct(c.base)} per pull, rising ${+(c.add * 100).toFixed(2)} % per pull from pull ${c.from + 1}, guaranteed at pull ${c.cap}` : "1 % SSR per pull, rising 3.7 % per pull from pull 61, an SSR for sure at pull 80, half of the SSR are the wished player, after two others the next one is"}. 1 pull = ${cost} diamonds or 1 ticket.`);
  out.push(`Average ${fmt(mean)} pulls = ${fmt(meanDia)} diamonds; lucky half (50 %) ${show(med)}; 90 % sure ${show(p90)}; worst case (guarantee) ${show(worst)}.`);
  if (back.length || free.length) out.push(`All on one banner. Counted in: ${[back.length && `the tickets the banner gives back (${back.map(([z, , n]) => `${n} at pull ${z}`).join(", ")})`, free.length && `its free cop${free.length > 1 ? "ies" : "y"} at pull ${free.map(([z]) => z).join(" and ")}`].filter(Boolean).join(" and ")}. Without the tickets every pull costs ${cost}: ${fmt(worst * cost)} diamonds for the guarantee.`);
  // "Chance in 100 pulls": Ohne eigene Eingabe rechnete das Modell die Züge in Diamanten um, und mit den zurückgegebenen Tickets wurden daraus 107
  if (input.pulls != null) {
    const n = Math.min(K.PULL_MAX, Math.floor(num(input.pulls)));
    out.push(`In exactly ${fmt(n)} pull${n === 1 ? "" : "s"}: ${pct(chanceIn(cdf, n))} chance to get ${copies > 1 ? `all ${copies} copies` : "it"}. They cost ${fmt(dia(n))} diamonds${tickets ? ` plus ${fmt(Math.min(tickets, n))} tickets` : ""}${kind && K.REW[kind].some(([z, w]) => w === "t" && z < n) ? ": the tickets the banner gives back are among these pulls" : ""}.`);
  }
  if (input.diamonds != null) {
    const n = pullsWith(K, kind, tickets, num(input.diamonds));
    out.push(`With ${fmt(num(input.diamonds))} diamonds${tickets ? ` + ${tickets} tickets` : ""} = ${fmt(n)} pulls${back.length ? " (returned tickets included)" : ""}: ${pct(chanceIn(cdf, n))} chance to get ${copies > 1 ? `all ${copies} copies` : "it"}.`);
  }
  if (card) {
    const b = nextBanner(root, card, input.region === "jp" ? "jp" : "gl", now);
    if (b && b.passed) out.push(PASSED(b)); else if (b) out.push(`Next ${input.region === "jp" ? "JP" : "Global"} banner: ${b.running ? (b.end ? `running now until ${b.end}` : `"${b.name}" is running now, no end date`) : b.date + (b.estimated ? " (estimated)" : "")}.${ALSO(b)}`);
  }
  return out.join("\n");
}
