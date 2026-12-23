// Kopie von hfh-discord-bot/src/hub.js für den Web-Chat. Wissen aus dem Fly High Hub (wissen-hub/hub.json, erzeugt mit tools/hub-wissen.cjs):
// - searchWiki(query): Tierlisten-Test je Charakter (warum so gerankt), Spieler, Skills, Memories, Coaches, Bonds, Kollektionen, Schulen, Exercising, Codes (für das Tool search_wiki)
// - bannerOverview(now): laufende und kommende Banner und Events Global + JP, bald in Global, CC-Gegner der Woche (kommt in jeden Prompt)

// hub.json (Wiki, aus dem Hub) + tiertest.json (Tierlisten-Test des CC-Simulators, tools/tiertest-wissen.cjs)
// + extra.json (Peak-Tierliste/-Potentials/-Rollen, Bald in Global, CC-Resonanz/Memory; tools/hub-extra.cjs)
// Web-Fassung (Cloudflare): die Daten kommen fertig zusammengeführt aus ../chat-api/daten.js (tools/wissen/build.cjs).
let HUB = null;
function load(DATA) {
  if (!HUB) {
    HUB = DATA;
    for (const c of HUB.chunks) { c._k = " " + norm(c.keys); c._t = norm(c.text); }
    HUB._df = new Map();
    // Web-Fassung: Wortverzeichnis, damit eine Suche nicht alle 3 MB Text durchgehen muss (Cloudflare rechnet CPU-Zeit knapp).
    // Ein Suchwort hat keine Leerzeichen, also gilt: txt.includes(t) <=> ein Wort des Textes enthält t,
    // key.includes(" " + t) <=> ein Wort des Schlüssels beginnt mit t. Ergebnis wie im Bot.
    const addAll = (map, str, i) => { for (const w of str.split(/\s+/)) if (w) { let a = map.get(w); if (!a) map.set(w, (a = [])); if (a[a.length - 1] !== i) a.push(i); } };
    HUB._tv = new Map(); HUB._kv = new Map(); HUB._hit = new Map();
    HUB.chunks.forEach((c, i) => { addAll(HUB._tv, c._t, i); addAll(HUB._kv, c._k, i); });
    const vnum = (t) => { const m = String(t).match(/update (\d+)\.(\d+)(?:\.(\d+))?/); return m ? +m[1] * 1e6 + +m[2] * 1e3 + +(m[3] || 0) : -1; };
    HUB.chunks.filter((c) => c.kind === "changelog").sort((a, b) => vnum(b.title) - vnum(a.title)).forEach((c, i) => { c._new = i; });
  }
  return HUB;
}

const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9぀-鿿%+\s-]/g, " ");
const LATEST = /\b(latest|newest|recent|recently|lately|last|neueste|neuesten|letzte|letzten|zuletzt)\b|\bwhat s new\b|\bwhats new\b/;
const VIDEO = /\b(videos?|clips?)\b/;
const STOP = new Set("the a an is are of for in on to and or with what which who how does do i my me you your it its be best good next get should can about from at this that ist der die das und oder ein eine wie was wer welche welcher mit von für im".split(" "));
// gängige Abkürzungen der Varianten (wie auf der Seite)
const ALIAS = { ws: "winter sports", wb: "winter break", scf: "school festival", te: "term-end", ff: "fireworks festival", spf: "sports festival", as: "after-school", bb: "blazing beach", hw: "halloween" };

// Einträge (Index) mit Schlüssel-Treffer bzw. Text-Treffer für ein Suchwort, gemerkt pro Instanz
function hits(H, t) {
  let r = H._hit.get(t);
  if (r) return r;
  const key = new Set(), txt = new Set();
  for (const [w, a] of H._kv) if (w.startsWith(t)) for (const i of a) key.add(i);
  for (const [w, a] of H._tv) if (w.includes(t)) for (const i of a) txt.add(i);
  r = { key, txt };
  if (H._hit.size > 2000) H._hit.clear();
  H._hit.set(t, r);
  return r;
}
export function prepare(DATA) { load(DATA); }

export function searchWiki(DATA, query, max = 5) {
  const H = load(DATA); if (!H) return "The wiki data is not available.";
  let q = norm(query);
  const toks = q.split(/\s+/).filter((t) => t && !STOP.has(t)).flatMap((t) => (ALIAS[t] ? norm(ALIAS[t]).split(/\s+/) : [t]));
  if (!toks.length) return "Empty search.";
  const res = [], N = H.chunks.length;
  // seltene Wörter zählen mehr: "trial" (in wenigen Einträgen) mehr als "specialty" (in fast jedem Spieler)
  const idf = (t) => {
    if (!H._df.has(t)) { const h = hits(H, t); H._df.set(t, new Set([...h.key, ...h.txt]).size); }
    return Math.min(2, Math.max(0.35, Math.log((N + 1) / (H._df.get(t) + 1)) / 3));
  };
  const W = toks.map(idf);
  const pairs = toks.slice(1).map((t, i) => toks[i] + " " + t);
  const TH = toks.map((t) => hits(H, t));
  const first = new Set(), cand = new Set(); for (const h of TH) { for (const i of h.key) cand.add(i); for (const i of h.txt) cand.add(i); }
  for (const ci of [...cand].sort((a, b) => a - b)) {
    const c = H.chunks[ci];
    // Schlüssel nur am Wortanfang (sonst trifft "work" auch "fireworks"), Text überall
    const key = c._k, txt = c._t;
    let sc = 0, hit = 0, kh = 0;
    toks.forEach((t, i) => {
      if (TH[i].key.has(ci)) { sc += (t.length > 2 ? 6 : 2) * W[i]; hit++; kh++; } else if (TH[i].txt.has(ci)) { sc += 1.5 * W[i]; hit++; }
    });
    if (!hit) continue;
    sc += hit === toks.length ? 10 : 0;
    // Wortpaare der Frage hintereinander im Titel/Text ("specialty trial", "school bonus")
    // (nur prüfen, wenn beide Wörter im Schlüssel bzw. beide im Text vorkommen; sonst kann das Paar nicht drinstehen)
    pairs.forEach((p, j) => {
      const A = TH[j], B = TH[j + 1];
      if (((A.key.has(ci) && B.key.has(ci)) || (A.txt.has(ci) && B.txt.has(ci))) && (key.includes(" " + p) || txt.includes(p))) sc += 5;
    });
    if (c.kind === "player") sc += 1;
    // Geprüfte Regeln (Einträge "Checked rule: …") sind genau für solche Fragen geschrieben: passt der größere Teil der Wörter, stehen sie vorn.
    // Videos ebenso, wenn die Frage nach einem Video ist. first = auch vor den Einträgen des genannten Spielers (siehe versionNote unten)
    if (toks.length > 2 && kh > 1 && hit >= 0.6 * toks.length && (c.kind === "finding" || (/^video/.test(c.kind) && VIDEO.test(q)))) { sc += 12; first.add(c); }
    // Änderungsprotokolle nur, wenn sie wirklich passen (sie sind lang und treffen sonst fast jedes Wort)
    if (c.kind === "changelog") sc -= 12;
    // "latest / newest / what's new": die neuesten Versionen zuerst
    if (c.kind === "changelog" && LATEST.test(q)) sc += Math.max(0, 30 - 6 * c._new);
    res.push([sc, c]);
  }
  res.sort((a, b) => b[0] - a[0]);
  const note = versionNote(H, query);
  if (note) {
    // die gemeinten Versionen (höchste Seltenheit) nach vorn, damit ihre Einträge sicher dabei sind
    const want = new Set(note.pick.map((x) => x.title)), top = (c) => (want.has(baseTitle(c.title)) || first.has(c) ? 1 : 0);
    res.sort((a, b) => top(b[1]) - top(a[1]) || b[0] - a[0]);
  }
  if (!res.length) return (note ? note.text + "\n\n" : "") + `Nothing found in the wiki for "${query}".`;
  // lange Einträge (z. B. die CC-Zeitleiste) dürfen mit c.max mehr Platz haben
  // zusammen höchstens etwa 16 000 Zeichen (die großen Team-Einträge), mindestens ein Treffer
  const out = [], seen = new Map(); let len = 0;
  for (const [, c] of res) {
    if (out.length >= max) break;
    // Lange Videos stehen in Teilen im Wissen (grp = Video): höchstens zwei Teile desselben Videos, sonst verdrängen sie die anderen Einträge
    if (c.grp) { const n = seen.get(c.grp) || 0; if (n >= 2) continue; seen.set(c.grp, n + 1); }
    // Spieler-Einträge ganz (bis ~4400 Zeichen), sonst fehlen bei langen Kits die letzten Potentials (R2, R4 …)
    const L = c.max || (c.kind === "player" ? 5000 : 3000), s = `### ${c.title}\n${c.text.length > L ? c.text.slice(0, L) + " …" : c.text}`;
    if (out.length && len + s.length > 16000) break;
    out.push(s); len += s.length;
  }
  return (note ? note.text + "\n\n" : "") + out.join("\n\n");
}

// Charakter ohne Variante/Seltenheit gefragt ("Korai", "Kageyama"): gemeint ist die höchste Seltenheit; gibt es dort mehrere
// Versionen, für alle antworten. Liefert { text, pick } oder null.
const RANK = { SP: 0, UR: 1, SSR: 2, SR: 3, R: 4, N: 5 };
const RARW = new Set(["sp", "ur", "ssr", "sr", "r", "n"]);
// Titel eines Eintrags ohne Vorsatz ("Peak tier list: X" -> "X")
const baseTitle = (t) => String(t).replace(/^[^:]*:\s*/, "").replace(/\s+CC tier test$/, "").trim();
let VER = null, VER_KEY = null;
function versions(H) {
  if (VER && VER_KEY === H) return VER;
  const by = {};
  for (const c of H.chunks) {
    if (c.kind !== "player") continue;
    const m = c.text.match(/^[^–\n]*– (SP|UR|SSR|SR|R|N) /); if (!m) continue;
    const base = c.title.replace(/\s*\(.*\)\s*$/, "").trim(), variant = (c.title.match(/\(([^)]+)\)/) || [])[1] || "";
    (by[norm(base).trim()] = by[norm(base).trim()] || []).push({ title: c.title, r: m[1], variant: norm(variant) });
  }
  VER = by; VER_KEY = H; return by;
}
export function versionNote(H, query) {
  const raw = norm(query).split(/\s+/).filter(Boolean);
  if (raw.some((t) => RARW.has(t))) return null; // Seltenheit genannt
  const toks = raw.flatMap((t) => (ALIAS[t] ? norm(ALIAS[t]).split(/\s+/) : [t]));
  const V = versions(H), hits = [];
  for (const [base, list] of Object.entries(V)) {
    const parts = base.split(/\s+/).filter((p) => p.length >= 3);
    if (!parts.some((p) => toks.includes(p))) continue;
    // Variante genannt (Wort aus dem Klammerteil, z. B. "jazz", "winter sports")?
    const named = list.filter((v) => v.variant && v.variant.split(/\s+/).filter((w) => w.length >= 3).every((w) => toks.includes(w)));
    if (named.length) continue;
    if (list.length < 2) continue;
    hits.push([base, list]);
  }
  if (hits.length !== 1) return null; // kein oder mehrdeutiger Name: nichts erzwingen
  const list = hits[0][1].slice().sort((a, b) => RANK[a.r] - RANK[b.r]);
  const top = RANK[list[0].r], pick = list.filter((v) => RANK[v.r] === top);
  const all = list.map((v) => `${v.title} (${v.r})`).join(", ");
  const text = pick.length === 1
    ? `NOTE: no variant or rarity was named. Versions: ${all}. Answer for the highest rarity: ${pick[0].title} (${pick[0].r}), and say in a few words that you took that one.`
    : `NOTE: no variant or rarity was named. Versions: ${all}. The highest rarity (${pick[0].r}) has ${pick.length} versions: ${pick.map((v) => v.title).join(", ")}. Answer for ALL of them (search each one if needed), one short part per version, so the user does not have to ask again.`;
  return { text, pick };
}

const D = (s) => String(s || "").slice(0, 10);
// Zeiten in den Spieltabellen: Global = UTC, Japan = japanische Zeit (UTC+9)
const gameTime = (now, reg) => new Date(now.getTime() + (reg === "jp" ? 9 * 36e5 : 0)).toISOString().slice(0, 16);
// Events in einer Zeile je Region: was läuft (bis wann) und was in den nächsten 30 Tagen beginnt (ab wann, ohne die, die alle zwei Wochen
// wiederkommen). Jeder Name nur einmal, mit allen Enden bzw. dem ersten Anfang. Belohnungen stehen in den Einträgen der Suche.
function eventLines(H, reg, label, now) {
  const all = (H.events || {})[reg] || [], iso = gameTime(now, reg), soon = gameTime(new Date(now.getTime() + 30 * 864e5), reg), cur = new Map(), next = new Map();
  for (const [s, e, n, often] of all) {
    if (s <= iso && iso <= e) cur.set(n, [...(cur.get(n) || []), D(e)]);
    else if (s > iso && s <= soon && !often && !next.has(n)) next.set(n, `${s === e ? "on" : "from"} ${D(s)}`);
  }
  const say = (m) => m.join(", ") || "none known";
  return `${label} events running now: ${say([...cur].map(([n, t]) => `${n} (until ${[...new Set(t)].join(" and ")})`))}. ` +
    `${label} events coming next: ${say([...next].map(([n, t]) => `${n} (${t})`))}.`;
}
export function bannerOverview(DATA, now = new Date()) {
  const H = load(DATA); if (!H) return "";
  const today = now.toISOString().slice(0, 10);
  const nm = {}; H.release.forEach((c) => { nm[c.id] = c.name; });
  const who = (b) => b.c.map((id) => nm[id] || id).join(", ");
  const line = (b) => `- ${D(b.s)} – ${D(b.e)}: ${who(b)} (${b.kind} banner "${b.name}")`;
  const part = (reg, label) => {
    const all = H.banners[reg] || [], iso = gameTime(now, reg);
    const cur = all.filter((b) => b.s <= iso && iso <= b.e), next = all.filter((b) => b.s > iso).slice(0, 8);
    return `${label} running now:\n${cur.map(line).join("\n") || "- none known"}\n${label} coming next (from the game files, can still change):\n${next.map(line).join("\n") || "- none known yet"}`;
  };
  const soon = H.release.filter((c) => !c.gl && c.glEst).sort((a, b) => (a.glEst < b.glEst ? -1 : 1))
    .map((c) => `- ${c.name}: JP ${c.jp}, Global estimated ≈ ${c.glEst}`).join("\n");
  // CC-Gegner: Woche ab Mo 09.11.2026 = Nekoma (Index 2), Wechsel montags um 06:00 UTC (wie CC_ANCHOR in wiki/lib/wiki.js)
  const wk = Math.floor((now.getTime() - Date.UTC(2026, 10, 9, 6)) / (7 * 864e5)), i = ((2 + wk) % 8 + 8) % 8;
  const order = H.ccOrder || [], school = (n) => { const x = order[n % 8], sp = (H.ccSpec || {})[x]; return x ? x + (sp ? ` (specialty ${sp}, a ${H.ccCounter[sp]} team counters it)` : "") : "?"; };
  return `Today is ${today}. Banner plan from the Fly High Hub wiki (tab Release-Plan, data ${H.relMade}):
${part("gl", "Global")}
${part("jp", "JP")}
${eventLines(H, "gl", "Global", now)}
${eventLines(H, "jp", "JP", now)}
Not in Global yet (estimated Global date = JP date + ${H.lag} days, median of the last releases):
${soon || "- none"}
Club Contest opponent school this week: ${school(i)}, next week: ${school(i + 1)}.`;
}
