// Kalender zum Abonnieren: calendar/global.ics und calendar/jp.ics (23.12.2026). Einmal im Handy oder PC eingetragen, stehen Banner, Events und
// letzte Tage dort immer aktuell. Quelle sind die Spieltabellen der Seiten „Banner“ und „Events“: wiki/lib/release.js und wiki/lib/events.js.
//   node tools/kalender/build.cjs              schreibt calendar/*.ics (läuft in .github/workflows/discord.yml mit, sobald sich die Daten ändern)
//   node tools/kalender/kalender-test.cjs      prüft Format, Kennungen und Zeiten
//
// Was drinsteht, und warum so:
// - Banner: ein kurzer Eintrag am Start, einer am letzten Tag. Kein Balken über 14 oder 28 Tage: davon liefen immer drei bis vier gleichzeitig,
//   sie verdecken die eigenen Termine und sagen trotzdem nicht, was heute zu tun ist.
// - „Last day“ steht 18 Stunden vor dem Ende, nicht am Ende. Global-Banner enden um 05:59 UTC, in Europa also morgens: ein Eintrag am Ende stünde am
//   falschen Tag, wenn es schon vorbei ist. 18 Stunden vorher ist es überall der Tag, an dem man noch ziehen kann, und nirgends auf dem amerikanischen
//   Festland mitten in der Nacht vorher (24 Stunden wären in Los Angeles der Abend des Vortags). Das klappt auch ohne Erinnerung: Google und Outlook
//   übernehmen sie aus Abos nicht. Die Erinnerung (VALARM) kommt genau einen Tag vor dem Ende, also 6 Stunden vor dem Eintrag.
// - Events: ein Eintrag je Zeitpunkt, nicht je Event. Am 23.12.2026 starteten vier Events in derselben Minute. Was zu einem Banner gehört (SP-Event
//   und Lucky Gacha dieser Karte), steht im Eintrag des Banners, so gruppiert es auch der Zeitstrahl.
// - Lucky Gacha: dazu die Ziehung, denn davor muss man mitmachen.
// - Nicht drin: was alle zwei Wochen wiederkommt (NOISE, wie „Wiederkehrendes“ im Zeitstrahl) und geschätzte Termine („Predictions“).
// Alles hängt nur an den Daten, nie an heute: zweimal bauen ergibt dieselben Bytes, sonst gäbe es bei jedem Bau einen leeren Commit.
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.resolve(__dirname, "..", ".."), HOST = "fly-high-hub.pages.dev", SITE = `https://${HOST}/#`, MIN = 6e4, DAY = 864e5;
const LONG = 30 * MIN;   // so lang ist ein Eintrag: klein genug, um nichts zu verdecken
const LAST = 18;         // so viele Stunden vor dem Ende steht „Last day“
const KEEP = 30 * DAY;   // Vergangenes bleibt so lange stehen, gerechnet ab dem Datenstand
// Zeiten in den Tabellen: Global in UTC, Japan in japanischer Zeit (wie EVOFF in wiki/lib/wiki.js)
const REG = { gl: { file: "global.ics", name: "Global", zone: "UTC", off: 0 }, jp: { file: "jp.ics", name: "Japan", zone: "Japan time", off: 9 } };
const NOISE = new Set(["streak", "chain", "pre", "common", "canteen", "periodic", "mem"]);   // wie REC in evRoadmap (wiki.js), dazu neue Memorys: sie enden nie
const LATE = ["guess", "sp", "freedom", "reserve", "bp", "luck"], rank = e => e.k === "fest" ? -2 : LATE.indexOf(e.k);   // Überschrift: erst das Fest, dann besondere Events, dann diese
const KIND = { "UR-Auswahl": "UR Select", "SP-Auswahl": "SP Select", "UR-Wunsch": "UR Wish" };
const MON = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");

// ---------- Datei nach RFC 5545 ----------
const esc = s => String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
// Eine Zeile hat höchstens 75 Bytes. Geteilt wird zwischen Zeichen, nie mitten in einem Umlaut oder japanischen Zeichen
function fold(line) {
  let out = "", n = 0;
  for (const c of line) { const b = Buffer.byteLength(c); if (n + b > 75) { out += "\r\n "; n = 1; } out += c; n += b; }
  return out;
}
const utc = ms => new Date(ms).toISOString().replace(/[-:]|\.\d+/g, "");
const vevent = x => ["BEGIN:VEVENT", `UID:${x.uid}@${HOST}`, `DTSTAMP:${x.stamp}`, `DTSTART:${utc(x.at)}`, `DTEND:${utc(x.at + LONG)}`, `SUMMARY:${esc(x.title)}`,
  `DESCRIPTION:${esc(x.text)}`, `URL:${x.url}`, "TRANSP:TRANSPARENT",   // TRANSPARENT: man gilt dadurch nicht als beschäftigt
  ...(x.alarm ? ["BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(x.title)}`, `TRIGGER:-PT${24 - LAST}H`, "END:VALARM"] : []), "END:VEVENT"];
const file = (name, about, list) => ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Fly High Hub//Banners and Events//EN", "CALSCALE:GREGORIAN", `X-WR-CALNAME:${esc(name)}`,
  `X-WR-CALDESC:${esc(about)}`, "REFRESH-INTERVAL;VALUE=DURATION:PT12H", "X-PUBLISHED-TTL:PT12H", ...list.flatMap(vevent), "END:VCALENDAR"].map(l => fold(l) + "\r\n").join("");

// ---------- Einträge ----------
function load(dir) {
  const rd = f => fs.readFileSync(path.join(dir, f), "utf8").replace(/\r/g, ""), ctx = {}; ctx.window = ctx; vm.createContext(ctx);
  for (const f of ["release", "events", "hfh-data"]) vm.runInContext(rd(`wiki/lib/${f}.js`), ctx);
  // Die Namen der Event-Arten stehen in wiki.js (EVT), damit Seite, Bot und Kalender dasselbe sagen
  const evt = rd("wiki/lib/wiki.js").match(/const EVT = (\{[\s\S]*?\n  \});/); if (!evt) throw new Error("Event-Texte (EVT) in wiki/lib/wiki.js nicht gefunden");
  return { rel: ctx.HFH_REL, ev: ctx.HFH_EVENTS, raw: ctx.HFH_RAW, t: vm.runInNewContext(`(${evt[1]})`).en };
}

function entries(d, reg, keep = KEEP) {
  const R = REG[reg], out = [], add = x => out.push(x);
  const ms = s => Date.parse(s + ":00Z") - R.off * 60 * MIN, end = s => ms(s) + MIN;   // 05:59 heißt „bis einschließlich 05:59“
  const day = s => `${MON[+s.slice(5, 7) - 1]} ${+s.slice(8, 10)}, ${s.slice(0, 4)}`, when = s => `${day(s)}, ${s.slice(11)} ${R.zone}`;
  const stamp = made => made.replace(/-/g, "") + "T000000Z";   // Stand der Daten: bleibt gleich, bis es neue gibt
  const low = s => String(s || "").toLowerCase().replace(/(^|[\s(\-])([a-zà-ÿ])/g, (m, a, b) => a + b.toUpperCase());
  const chars = new Map([...d.rel.chars.map(c => [c.id, low(c.n.en)]), ...d.raw.characters.map(c => [c.id, low(c.name)])].filter(c => c[1]));
  const card = id => chars.get(id) || `card ${id}`, bare = s => s.replace(/ \(.*\)$/, ""), text = ls => ls.filter(x => x || x === "").join("\n");
  const last = s => `Ends ${when(s)}, ${LAST} hours after this entry starts.`, lastAt = s => end(s) - LAST * 60 * MIN, lasts = x => /\d$/.test(x.e) && end(x.e) - DAY > ms(x.s);   // ohne Ende (Anfänger-Banner in Japan) oder zu kurz: kein letzter Tag

  // ---- Banner
  const seen = new Set(), tied = new Set(), all = SITE + "wiki/banners", page = SITE + "wiki/events";
  for (const b of d.rel[reg].slice().sort((x, y) => (x.s + x.id < y.s + y.id ? -1 : 1))) {
    const fresh = b.c.some(id => !seen.has(id)); b.c.forEach(id => seen.add(id));   // erstes Banner einer Karte auf diesem Server = neu, wie auf der Startseite
    const own = b.name.en || "", kind = KIND[b.kind] || b.kind, one = b.c.length === 1, names = b.c.map(card);
    const pool = b.kind.includes("-") || b.c.length > 3 ? own || kind : "";   // Auswahl aus vielen Karten: da zählt der Name des Banners
    const mine = k => { const e = !pool && d.ev[reg].find(e => e.k === k && e.s === b.s && (k === "luck" || e.e === b.e) && b.c.includes(e.char)); if (e) tied.add(e); return e; }, sp = mine("sp"), luck = mine("luck");
    const url = one ? `${SITE}wiki/player-${b.c[0]}` : all, links = ["", one && `Card: ${url}`, `All banners: ${all}`], cards = !one && `Cards: ${names.join(", ")}`;
    const base = { url, stamp: stamp(d.rel.made) }, spName = sp && (sp.n.en || "");
    add({ ...base, uid: `banner-${reg}-${b.id}-start`, at: ms(b.s), title: pool ? `Banner: ${pool}` : `${fresh ? "New" : "Rerun"} banner: ${names.join(" & ")}`,
      text: text([`${kind} banner ${own && `"${own}" `}(${R.name}).${pool ? "" : fresh ? " This card is new." : " This card is back."}`, /\d$/.test(b.e) ? `Runs until ${when(b.e)}.` : "Stays open.",
        sp && `The SP event${spName && ` "${spName}"`} runs on the same days.`, luck && luck.draw && `Lucky Gacha for this card: draw on ${when(luck.draw)}.`, cards, ...links]) });
    if (lasts(b)) add({ ...base, uid: `banner-${reg}-${b.id}-end`, at: lastAt(b.e), alarm: true, title: `Last day: ${pool || names.map(bare).join(" & ")} banner`,
      text: text([last(b.e), one && names[0], sp && `The SP event${spName && ` "${spName}"`} ends at the same time.`, cards, ...links]) });
  }

  // ---- Events
  const T = d.t, base = { url: page, stamp: stamp(d.ev.made) }, open = {}, close = {}, put = (o, k, e) => (o[k] = o[k] || []).push(e);
  const item = id => { const it = d.ev.items[id]; return (it && (it.n.en || it.n.ja)) || `item ${id}`; };
  const title = e => e.k === "luck" ? `Lucky Gacha: ${card(e.char)}` : e.n.en || T.k[e.k] || e.n.ja;
  for (const e of d.ev[reg]) {
    if (e.k === "luck" && e.draw) add({ ...base, url: `${SITE}wiki/player-${e.char}`, uid: `lucky-${reg}-${e.char}-${e.s.slice(0, 10).replace(/-/g, "")}`, at: ms(e.draw), title: `Lucky Gacha draw: ${bare(card(e.char))}`,
      text: text([`Join Lucky Gacha in the game before this time. You can win ${card(e.char)}.`, `Draw: ${when(e.draw)}.`, "", `Card: ${SITE}wiki/player-${e.char}`, `All events: ${page}`]) });
    if (NOISE.has(e.k) || tied.has(e) || e.e > "2090") continue;   // der tägliche Dreh läuft immer
    if (e.k !== "expire") put(open, e.s, e);
    if (e.k === "expire" || lasts(e)) put(close, e.e, e);
  }
  const order = ls => ls.slice().sort((a, b) => rank(a) - rank(b) || (title(a) < title(b) ? -1 : 1));
  const head = ls => ls.slice(0, 2).map(title).join(", ") + (ls.length > 2 ? ` +${ls.length - 2} more` : "");
  const row = (e, tail) => { const k = T.k[e.k] || "", t = title(e); return `- ${t}${!k || k === "Event" || t.toLowerCase().includes(k.toLowerCase()) ? "" : ` (${k})`}${tail}`; };
  const uid = (at, what) => `events-${reg}-${at.replace(/[-:]/g, "")}-${what}`;
  for (const [at, all] of Object.entries(open)) { const ls = order(all);
    add({ ...base, uid: uid(at, "start"), at: ms(at), title: `New event${ls.length > 1 ? "s" : ""}: ${head(ls)}`, text: text([`From ${when(at)}:`, ...ls.map(e => row(e, `, until ${day(e.e)}`)), "", `Rewards: ${page}`]) }); }
  for (const [at, all] of Object.entries(close)) { const ls = order(all.filter(e => e.k !== "expire")), use = all.filter(e => e.k === "expire").sort((a, b) => a.item - b.item);
    add({ ...base, uid: uid(at, "end"), at: lastAt(at), title: ls.length ? `Last day: ${head(ls)}` : `Last day to use: ${use.map(e => item(e.item)).join(", ")}`,
      text: text([last(at), ...ls.map(e => row(e, "")), ...use.map(e => `- Use up ${item(e.item)}. ${e.to ? `What is left turns into ${e.to[1]}x ${item(e.to[0])}.` : "It is gone after that."}`), "", `Rewards: ${page}`]) }); }

  const from = Date.parse(d.rel.made < d.ev.made ? d.rel.made : d.ev.made) - keep;
  return out.filter(x => x.at >= from).sort((a, b) => a.at - b.at || (a.uid < b.uid ? -1 : 1));
}

function build(dir = ROOT) {
  const d = load(dir), out = {};
  for (const reg of Object.keys(REG)) {
    const R = REG[reg];
    out[R.file] = file(`Fly High Hub ${R.name}`, `Banners, big events and last days in Haikyu!! Fly High (${R.name}). Dates come from the game files, no predictions. A game update can still change them. ${SITE}calendar`, entries(d, reg));
  }
  return out;
}

module.exports = { build, load, entries, fold, esc, REG, NOISE };
if (require.main === module) {
  const dir = path.join(ROOT, "calendar"); fs.mkdirSync(dir, { recursive: true });
  for (const [name, text] of Object.entries(build())) { fs.writeFileSync(path.join(dir, name), text); console.log(`calendar/${name}: ${text.split("BEGIN:VEVENT").length - 1} Einträge, ${(Buffer.byteLength(text) / 1024).toFixed(1)} KB`); }
}
