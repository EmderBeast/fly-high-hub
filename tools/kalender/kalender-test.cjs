/* Kalender zum Abonnieren (calendar/*.ics, gebaut von tools/kalender/build.cjs), ohne Browser und ohne Netz (23.12.2026).
   node tools/kalender/kalender-test.cjs

   Ein Abo läuft jahrelang und niemand schaut in die Datei. Fehler darin sieht man erst im Kalender der Spieler, darum hier streng:
   - Format nach RFC 5545 mit einem eigenen Leser: nur CRLF, höchstens 75 Bytes je Zeile, nie mitten im Zeichen geteilt, Pflichtfelder, Zeiten in UTC
   - jede Kennung (UID) nur einmal, und sie bleibt gleich, wenn sich Name, Termin oder Datenstand ändert: sonst stünde alles doppelt im Kalender
   - kein Ende vor dem Anfang; Start und letzter Tag stimmen mit der Spieltabelle überein, auch in japanischer Zeit; Erinnerung einen Tag vor dem Ende
   - jedes Banner und jedes größere Event ist dabei, Geschätztes und Wiederkehrendes nicht
   - zweimal bauen ergibt dieselben Bytes, auch in anderer Zeitzone und an einem anderen Tag */
"use strict";
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const B = require("./build.cjs"), ROOT = path.join(__dirname, "..", ".."), DAY = 864e5, MIN = 6e4;
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? "ok  " : "FEHLER ") + t); };
const none = (list, t) => ok(!list.length, t + (list.length ? ": " + JSON.stringify(list.slice(0, 5)) : ""));
const hint = (list, t) => { if (list.length) console.log("HINWEIS " + t + ": " + JSON.stringify(list.slice(0, 5))); };   // liegt an den Daten, nicht am Bau: kein Fehler

// ---------- Eigener Leser ----------
const TEXT = new Set(["SUMMARY", "DESCRIPTION", "X-WR-CALNAME", "X-WR-CALDESC"]);
const unesc = s => s.replace(/\\([\\;,nN])/g, (m, c) => /n/i.test(c) ? "\n" : c);
const time = s => { const m = /^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z$/.exec(s || ""); if (!m) return NaN; const t = Date.UTC(m[1], m[2] - 1, m[3], m[4], m[5], m[6]); return new Date(t).toISOString().replace(/[-:]|\.\d+/g, "") === s ? t : NaN; };
function parse(buf) {
  const text = buf.toString("utf8"), errors = [];
  if (Buffer.compare(Buffer.from(text, "utf8"), buf)) errors.push("kein gültiges UTF-8");
  if (/[^\r]\n|\r(?!\n)|^\n/.test(text)) errors.push("Zeilenende ist nicht überall CRLF");
  if (!text.endsWith("\r\n")) errors.push("letzte Zeile ohne CRLF");
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufeff\ufffd]/.test(text)) errors.push("Steuerzeichen oder kaputtes Zeichen");
  const raw = text.split("\r\n").slice(0, -1);
  raw.forEach((l, i) => { if (Buffer.byteLength(l) > 75) errors.push(`Zeile ${i + 1}: ${Buffer.byteLength(l)} Bytes`); if (!l.trim()) errors.push(`Zeile ${i + 1} ist leer`); });
  const root = { name: "ROOT", props: {}, kids: [] }, stack = [root];
  for (const l of text.replace(/\r\n[ \t]/g, "").split("\r\n").slice(0, -1)) {
    const m = /^([A-Z][A-Z0-9-]*)((?:;[A-Z-]+=[^:;]+)*):(.*)$/.exec(l), top = stack[stack.length - 1];
    if (!m) { errors.push("keine gültige Zeile: " + l.slice(0, 60)); continue; }
    if (m[1] === "BEGIN") { const k = { name: m[3], props: {}, kids: [] }; top.kids.push(k); stack.push(k); }
    else if (m[1] === "END") { if (top.name !== m[3]) errors.push(`END:${m[3]} schließt ${top.name}`); stack.pop(); }
    else { if (m[1] in top.props) errors.push(`${top.name}: ${m[1]} steht doppelt`); top.props[m[1]] = m[3]; if (TEXT.has(m[1]) && /[,;]|\\(?![\\;,nN])/.test(m[3].replace(/\\[\\;,]/g, ""))) errors.push(`${m[1]}: Komma, Strichpunkt oder Rückstrich nicht geschützt: ${m[3].slice(0, 60)}`); }
  }
  if (stack.length !== 1 || root.kids.length !== 1 || root.kids[0].name !== "VCALENDAR") errors.push("nicht genau ein abgeschlossener VCALENDAR");
  const cal = root.kids[0] || { props: {}, kids: [] };
  return { errors, cal: cal.props, other: cal.kids.filter(k => k.name !== "VEVENT").length, events: cal.kids.filter(k => k.name === "VEVENT").map(k => {
    const p = k.props; return { ...p, uid: p.UID, at: time(p.DTSTART), end: time(p.DTEND), stamp: time(p.DTSTAMP), title: unesc(p.SUMMARY || ""), text: unesc(p.DESCRIPTION || ""), alarms: k.kids.filter(a => a.name === "VALARM").map(a => a.props) }; }) };
}

// ---------- Umbrechen und Schützen ----------
{
  const hard = "Größe, Zeiten; „Übung“ \\ 日向 翔陽 / 菅原 孝支 🏐🏔️ Zeile 1\nZeile 2, ".repeat(9), line = "DESCRIPTION:" + B.esc(hard), cut = B.fold(line);
  ok(cut.split("\r\n").every(l => Buffer.byteLength(l) <= 75) && cut.split("\r\n").slice(1).every(l => l[0] === " "), "lange Zeile: Stücke mit höchstens 75 Bytes, Fortsetzung mit Leerzeichen");
  ok(cut.split("\r\n").every(l => !/\ufffd/.test(Buffer.from(l).toString()) && !/[\uD800-\uDBFF]$|^ ?[\uDC00-\uDFFF]/.test(l)), "kein Umlaut, japanisches Zeichen oder Emoji wird zerschnitten");
  ok(!/(^|[^\\])[,;]|\n/.test(B.esc(hard)) && unesc(cut.replace(/\r\n /g, "")) === "DESCRIPTION:" + hard, "Komma, Strichpunkt, Rückstrich und Zeilenwechsel sind geschützt und kommen heil zurück");
}

// ---------- Beide Dateien ----------
const D = B.load(ROOT), out = B.build(ROOT), hit = {};
const LAST = 18 * 60 * MIN, dauer = s => { const m = /^(-?)PT(\d+)H$/.exec(s || ""); return m ? (m[1] ? -1 : 1) * m[2] * 60 * MIN : NaN; };   // „Last day“ steht 18 Stunden vor dem Ende
const ZONE = { gl: [0, "UTC"], jp: [9, "Japan time"] };   // Global rechnet in UTC, Japan in japanischer Zeit (EVOFF in wiki/lib/wiki.js)
for (const reg of Object.keys(B.REG)) {
  const R = B.REG[reg], n = R.name + ": ", c = parse(Buffer.from(out[R.file])), ev = c.events, by = new Map(ev.map(e => [e.uid.split("@")[0], e]));
  none(c.errors, n + "Format");
  ok(c.cal.VERSION === "2.0" && c.cal.PRODID && c.cal.CALSCALE === "GREGORIAN" && c.cal["X-WR-CALNAME"] === "Fly High Hub " + R.name && c.cal["REFRESH-INTERVAL"] === "PT12H" && c.cal["X-PUBLISHED-TTL"] === "PT12H" && !("METHOD" in c.cal) && !c.other, n + "Kopf mit Name und Aktualisierung alle 12 Stunden");
  ok(ev.length >= 5, n + ev.length + " Einträge");
  none(ev.filter(e => !e.uid || !e.title || !e.text || !e.URL || isNaN(e.at) || isNaN(e.end) || isNaN(e.stamp)).map(e => e.uid), n + "jeder Eintrag hat Kennung, Titel, Text, Link und Zeiten in UTC");
  none(ev.filter(e => !(e.end > e.at) || e.end - e.at > 36e5 || e.TRANSP !== "TRANSPARENT").map(e => e.uid), n + "Ende nach dem Anfang, kurz, blockiert keine Zeit");
  none(ev.filter((e, i) => ev.findIndex(x => x.uid === e.uid) !== i || !/^[\w-]+@fly-high-hub\.pages\.dev$/.test(e.uid)).map(e => e.uid), n + "jede Kennung nur einmal");
  none(ev.filter((e, i) => i && e.at < ev[i - 1].at).map(e => e.uid), n + "nach Datum sortiert");
  // Titel und Kennungen an allen Terminen seit dem Start des Spiels, nicht nur an denen in der Datei
  const all = B.entries(D, reg, 1e13);
  ok(new Set(all.map(e => e.uid)).size === all.length && all.length > ev.length, n + `auch über alle ${all.length} Termine seit dem Start keine Kennung doppelt`);
  none(all.filter(e => e.title.length > 80 || /undefined|null|NaN|\[object/.test(e.title + e.text)).map(e => e.title), n + "Titel kurz, keine Lücken in den Texten");
  none(all.filter(e => /[äöüß]/.test(e.title + e.text)).map(e => e.title), n + "Texte auf Englisch");
  hint(ev.filter(e => /[\u3040-\u30ff\u4e00-\u9fff]|(card|item) \d/.test(e.title)).map(e => e.title), n + "Name fehlt auf Englisch");
  none(ev.filter(e => !/^https:\/\/fly-high-hub\.pages\.dev\/#wiki\/(banners|events|player-\d+)$/.test(e.URL) || !e.text.includes(e.URL)).map(e => e.uid), n + "jeder Link führt auf eine Hub-Seite und steht auch im Text");
  none(ev.filter(e => /estimat|predict|expected/i.test(e.title + e.text)).map(e => e.uid), n + "nichts Geschätztes");
  const cards = new Set(D.raw.characters.map(x => x.id).concat(D.rel.chars.map(x => x.id)));
  none(ev.filter(e => /player-\d+$/.test(e.URL) && !cards.has(+/\d+$/.exec(e.URL)[0])).map(e => e.URL), n + "verlinkte Karten gibt es");

  // Zeiten gegen die Spieltabelle, hier noch einmal unabhängig gerechnet
  const [off, zone] = ZONE[reg], at = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10), +s.slice(11, 13) - off, +s.slice(14, 16)), has = s => /\d$/.test(s) && s < "2090";
  const says = s => { const [y, m, d] = s.slice(0, 10).split("-"); return `${"JanFebMarAprMayJunJulAugSepOctNovDec".substr(m * 3 - 3, 3)} ${+d}, ${y}, ${s.slice(11)} ${zone}`; };   // so steht der Termin im Text
  const from = Date.parse(D.rel.made < D.ev.made ? D.rel.made : D.ev.made) - 30 * DAY, miss = [], wrong = [];
  for (const b of D.rel[reg]) {
    const s = by.get(`banner-${reg}-${b.id}-start`), e = by.get(`banner-${reg}-${b.id}-end`);
    if (at(b.s) >= from) s ? s.at === at(b.s) && (!has(b.e) || s.text.includes(`Runs until ${says(b.e)}.`)) || wrong.push(b.id + " Start") : miss.push(b.id + " Start");
    if (has(b.e) && at(b.e) + MIN - LAST >= from && at(b.e) - DAY > at(b.s)) {
      if (!e) { miss.push(b.id + " Ende"); continue; }
      if (e.at !== at(b.e) + MIN - LAST || !e.text.startsWith(`Ends ${says(b.e)}, 18 hours after`)) wrong.push(b.id + " Ende");
      const a = e.alarms[0]; if (e.alarms.length !== 1 || a.ACTION !== "DISPLAY" || !a.DESCRIPTION || e.at + dauer(a.TRIGGER) !== at(b.e) + MIN - DAY) wrong.push(b.id + " Erinnerung");
    } else if (e) wrong.push(b.id + " letzter Tag ohne Ende");
  }
  none(miss, n + "jedes Banner mit Start und letztem Tag"); none(wrong, n + `Banner-Zeiten wie in der Tabelle (${zone}), Erinnerung genau 24 Stunden vor dem Ende`);
  none(ev.filter(e => e.alarms.length && !/^banner-.*-end@/.test(e.uid)).map(e => e.uid), n + "Erinnerung nur am letzten Tag eines Banners");

  // Größere Events: jeder Zeitpunkt hat seinen Eintrag, und jedes Event steht darin oder beim Banner derselben Karte
  const want = D.ev[reg].filter(e => !B.NOISE.has(e.k) && has(e.e)), key = s => s.replace(/[-:]/g, "");
  const mine = e => ["sp", "luck"].includes(e.k) && D.rel[reg].some(b => b.s === e.s && b.c.includes(e.char)), lost = [];
  for (const e of want) {
    if (mine(e)) continue;
    if (e.k !== "expire" && at(e.s) >= from) { const x = by.get(`events-${reg}-${key(e.s)}-start`); if (!x || x.at !== at(e.s) || !x.text.includes("- ")) lost.push(e.k + " " + e.s); }
    if ((e.k === "expire" || at(e.e) - DAY > at(e.s)) && at(e.e) + MIN - LAST >= from) { const x = by.get(`events-${reg}-${key(e.e)}-end`); if (!x || x.at !== at(e.e) + MIN - LAST) lost.push(e.k + " bis " + e.e); }
  }
  none(lost, n + "jedes größere Event mit Start und letztem Tag");
  const draws = D.ev[reg].filter(e => e.k === "luck" && e.draw && at(e.draw) >= from);
  none(draws.filter(e => !ev.some(x => x.uid.startsWith(`lucky-${reg}-${e.char}-`) && x.at === at(e.draw))).map(e => e.draw), n + `${draws.length} Ziehungen der Lucky Gacha`);
  const loud = [...B.NOISE].map(k => D.t.k[k]).filter(Boolean);
  none(ev.filter(e => loud.some(k => new RegExp(`(^|[-:,] )${k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(,|$| \\+)`, "m").test(e.title))).map(e => e.title), n + "Wiederkehrendes bleibt draußen");
  hit[reg] = ev;
}
none(hit.gl.filter(a => hit.jp.some(b => b.uid === a.uid)).map(a => a.uid), "Global und Japan haben keine gemeinsame Kennung (man kann beide abonnieren)");

// ---------- Kennungen bleiben, wenn sich die Daten ändern ----------
{
  const uids = d => new Map(B.entries(d, "gl").map(e => [e.uid, e])), copy = o => JSON.parse(JSON.stringify(o)), old = uids(D), d = copy({ rel: D.rel, ev: D.ev, raw: D.raw }); d.t = D.t;
  const last = d.rel.gl.filter(b => /\d$/.test(b.e)).sort((a, b) => a.s < b.s ? 1 : -1)[0], id = `banner-gl-${last.id}`;
  last.name.en = "Renamed"; last.e = last.e.replace(/^\d{4}/, y => +y + 1); d.rel.made = d.ev.made = D.rel.made.replace(/\d\d$/, "28"); d.ev.gl.reverse(); d.rel.gl.reverse();
  const now = uids(d), a = old.get(id + "-end"), b = now.get(id + "-end");
  ok(b && b.at > a.at && now.has(id + "-start"), "Banner umbenannt und verlängert: dieselbe Kennung, neue Zeit (wird im Kalender verschoben, nicht verdoppelt)");
  none([...old.keys()].filter(k => k.startsWith("banner-") && !now.has(k) && old.get(k).at > Date.parse(d.rel.made) - 29 * DAY), "alle anderen Kennungen bleiben, auch in anderer Reihenfolge der Tabelle");
  const e = copy({ rel: D.rel, ev: D.ev, raw: D.raw }); e.t = D.t; const s = uids(e); ok([...old].every(([k, v]) => JSON.stringify(s.get(k)) === JSON.stringify(v)), "gleiche Daten ergeben gleiche Einträge");
}

// ---------- Zweimal bauen ----------
{
  const again = B.build(ROOT); ok(Object.keys(out).every(f => out[f] === again[f]), "zweimal gebaut: Byte für Byte gleich");
  // eigener Prozess: andere Zeitzone, und die Uhr steht im Jahr 2031
  const code = `const N = Date; globalThis.Date = class extends N { constructor(...a) { a.length ? super(...a) : super(1924992000000); } static now() { return 1924992000000; } }; process.stdout.write(JSON.stringify(require(${JSON.stringify(path.join(__dirname, "build.cjs"))}).build()))`;
  for (const TZ of ["Asia/Tokyo", "America/Los_Angeles"]) { const o = JSON.parse(execFileSync(process.execPath, ["-e", code], { env: { ...process.env, TZ }, encoding: "utf8", maxBuffer: 1 << 26 })); ok(Object.keys(out).every(f => out[f] === o[f]), `gebaut in ${TZ} und an einem anderen Tag: dieselben Bytes`); }
}

// ---------- Die Dateien im Repo ----------
for (const f of Object.values(B.REG).map(r => r.file)) {
  const p = path.join(ROOT, "calendar", f), there = fs.existsSync(p); ok(there, `calendar/${f} liegt im Repo`); if (!there) continue;
  const buf = fs.readFileSync(p); none(parse(buf).errors, `calendar/${f}: Format`);
  // Veraltet ist kein Fehler: die GitHub Action baut nach dem Push neu (.github/workflows/discord.yml)
  hint(buf.toString("utf8") === out[f] ? [] : [f], "älter als die Daten, node tools/kalender/build.cjs baut neu");
}
console.log(bad ? `${bad} Fehler` : "alles ok"); process.exit(bad ? 1 : 0);
