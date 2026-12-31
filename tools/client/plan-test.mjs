// Wie viel liest eine Anfrage, wenn es viele Einträge gibt? Jede Abfrage jeder Anfrage (anfragen.mjs) wird mit EXPLAIN QUERY PLAN geprüft:
// keine geht eine ganze Tabelle, eine ganze Region oder eine ganze Liste durch, außer den Ausnahmen unten, jede mit ihrem Grund. D1 rechnet
// nach gelesenen Zeilen ab (kostenlos 5 Millionen am Tag), eine fehlende Auswahl fällt im Test mit drei Einträgen sonst nicht auf.
// Aufruf: node tools/client/plan-test.mjs [Wort im Namen]     alle Pläne zeigen: PLAN=1 node tools/client/plan-test.mjs Bestenliste
import { w, F } from "./anfragen.mjs";
let fails = 0; const say = console.log, ok = (c, m) => { say((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
const only = process.argv[2] || "", show = process.env.PLAN; console.log = console.error = () => {};
// Spalten mit wenigen verschiedenen Werten, dazu „neuer als“: eine Auswahl nur nach ihnen trifft fast alles. Beim Löschen auch der Chat-Raum
// (gelesen wird ein Raum immer nur bis zum LIMIT)
const WIDE = new Set("kind region week srv st state mode season ls hidden done joined via term day month sent posted".split(" ")), wide = c => WIDE.has(c.replace(/\W.*/, "")) || /^(at|t|id|rowid|created|seen|updated)>/.test(c);
// Ausnahmen: [Tabelle, Teil der Abfrage, Grund]. Jede muss noch gebraucht werden
const MAY = [
  // kleine Tabellen
  ["client_extras", /^SELECT name, ver, sha/, "eine Zeile je Zusatzdatei des Clients"],
  ["client_invites", /^DELETE FROM client_invites WHERE at </, "jede Einladung räumt die über 30 Minuten alten weg, mehr stehen nie darin"],
  ["client_seen_srv", /^SELECT ls, code FROM client_seen_srv$/, "eine Zeile je benanntem Spielserver"],
  ["st_items", /^SELECT (srv, )?k, n FROM st_items/, "eine Zeile je Eintrag der Testliste"],
  ["st_notes", /WHERE posted IS NULL/, "eine Zeile je Punkteabzug"],
  ["st_tries", /FROM st_tries y CROSS JOIN/, "eine Zeile je Match, das der Bot länger als zehn Minuten liegen lässt"],
  ["st_texts", /^DELETE FROM st_texts WHERE t </, "eine Handvoll fertiger Texte (je Spielserver einer am Tag)"],
  ["caps", /^INSERT INTO caps/, "Clips von App-Nutzern: wenige große Dateien"],
  ["bot_rank", /FROM bot_rank WHERE joined = 1/, "wer bei der Rangliste im Discord mitmacht"],
  // nur ein kleiner, offener Teil
  ["client_chat", /WHERE at > \?6 AND \+uid/, "dieselbe Nachricht in der letzten Minute"],
  ["client_remind", /WHERE uid IN \(SELECT uid FROM client_remind WHERE sent = \?\)/, "nur die eben geholten"],
  ["client_simdata", /WHERE id > COALESCE\(\(SELECT upto/, "nur was seit der letzten Zwischensumme dazukam"],
  ["st_scans", /FROM st_scans x CROSS JOIN client_simdata s/, "nur Matches ohne Spielserver (eigener Index), höchstens alle 10 Minuten"],
  ["st_proofs", /^SELECT (k, COUNT|p\.sid AS id|SUM\(by|s\.id, s\.t, s\.kind, p\.srv)/, "nur wartende Belege: Anzahl je Eintrag, Emders Liste, Liste des Prüfers"],
  ["st_ledger", /src = 'revoked'/, "nur zurückgenommene Punkte (eigener Index)"],
  ["client_seen_mg", /^SELECT m\.ls AS ls, SUM/, "nur bestätigte Tage einer Runde (eigener Index), und nur bei einem Spielserver ohne Namen"],
  // für alle gleich und gemerkt (chat-api/memo.js)
  ["client_seen_mg", /^SELECT (COALESCE\(json_extract\(\?2|ls, COUNT)/, "Match Guess 2 Minuten, Spielserver 10 Minuten gemerkt"],
  ["client_seen_teams", /^SELECT/, "Kartennutzung und Spielserver: 10 Minuten gemerkt"],
  ["client_board", /ROW_NUMBER\(\) OVER \(ORDER BY b\.value DESC/, "die ganze Reihenfolge, nur für „von unten“, „nach Namen“ und ab Platz 1001: 5 Minuten gemerkt"],
  ["client_board_week", /^SELECT COUNT\(\*\) AS total, json_group_object/, "Plätze der Region für alle Clubs zusammen: 5 Minuten gemerkt"],
  ["client_wars", /k CROSS JOIN client_board_week|AND club IN \(SELECT club FROM client_wars/, "alle Teilnehmer des Monats: 30 Sekunden gemerkt"],
  ["st_ledger", /GROUP BY uid/, "Punktestände aller Tester: Liste eine Minute gemerkt, Plätze nur nach einer Änderung (st_texts)"],
  ["st_ledger", /^SELECT COUNT\(DISTINCT uid\) AS u/, "wie viele mitgemacht haben: nur nach einer Änderung (st_texts)"],
  // selten oder nur für Emder
  ["st_ledger", /^SELECT (l\.uid, l\.k|id, uid, k, pts FROM)/, "Punkteabzug: Vorschau für Emder, und nach einem neuen Gesamtstand des Prüfers"],
  ["client_badges", /WHERE data LIKE/, "Siegerclub für die Discord-Rolle: eine Zeile je Konto, das einmal auf dem Treppchen stand"],
  ["client_simdata", /^UPDATE client_simdata SET srv/, "einmal je Spielserver, wenn er einen Namen bekommt"],
  ["client_feedback", /AS file FROM client_feedback ORDER BY at DESC LIMIT/, "in der Reihenfolge des Index bis zum LIMIT, nur für Emder"],
  ["client_feedback", /GROUP BY status$/, "Zahl der Vorschläge, nur für Emder"],
  ["client_feedback", /WHERE status = \? ORDER BY at DESC/, "Vorschläge mit einem Status, nur für Emder"],
  ...["mg", "rep", "teams", "cards"].map(t => ["client_seen_" + t, /^DELETE FROM client_seen_\w+ WHERE ls = \?$/, "Emder leert einen Spielserver"]),
  ["client_feedback", /WHERE page LIKE 'hub:%' ORDER BY at DESC/, "Meldungen von Hub-Seiten, holt die Prüfung ab und zu"],
  ["com_reports", /WHERE done != 1/, "Meldungen, nur für Emder"],
  ["client_reports", /WHERE done != 1 ORDER BY at DESC/, "Meldungen, nur für Emder"],
  ["users", /^SELECT COUNT\(\*\) AS all_/, "Nutzerübersicht, nur für Emder"],
  ["client_social", /^SELECT COUNT\(\*\) AS n, SUM/, "Nutzerübersicht, nur für Emder"],
  ["stat_days", /^SELECT day, k, n FROM stat_days/, "Besucherzahlen, nur für Emder"],
  ["com_posts", /WHERE hidden = 0 ORDER BY created DESC LIMIT/, "in der Reihenfolge des Index bis zum LIMIT, ausgeblendete Beiträge sind selten"]
];
// sucht alles zu einem Konto zusammen: selten, und am Tag höchstens 20-mal (functions/api/acct, exportAll)
const RARE = /^Konto: (herunterladen|eine (Seite|Datei) herunterladen|löschen)/;
// ein eindeutiger Index, bei dem jede Spalte feststeht, trifft höchstens eine Zeile
const single = (index, terms) => { if (!index) return false; const cols = w.all(`PRAGMA index_info("${index}")`), t = w.all(`SELECT tbl_name AS t FROM sqlite_master WHERE name = ?`, index)[0]; return !!t && terms.length === cols.length && terms.every(x => /=\?$/.test(x) && !/[<>]/.test(x)) && w.all(`PRAGMA index_list("${t.t}")`).some(x => x.name === index && x.unique); };
const seen = new Map(); let name = "";
w.count.on = sql => { if (!seen.has(sql)) seen.set(sql, new Set()); seen.get(sql).add(name); };
const list = F.filter(f => f[0].includes(only)); for (const [n, svc, query, o] of list) { name = n; w.back(); const r = await w.call(svc, query, o); if (r.s !== 200 && r.s !== 204) ok(false, `${n}: ${r.s} ${JSON.stringify(r.j)}`); }

const tables = new Set(w.all(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`).map(t => t.name)), values = sql => { let max = 0; for (const m of sql.replace(/'(?:[^']|'')*'|--.*/g, "").matchAll(/\?(\d*)/g)) max = m[1] ? Math.max(max, +m[1]) : max + 1; return max; };
const used = new Set(), found = new Map(); let n = 0;
for (const [sql, names] of seen) {
  if (!/^\s*(SELECT|WITH|INSERT|UPDATE|DELETE)\b/i.test(sql) || [...names].every(x => RARE.test(x))) continue;
  n++; const alias = new Map(), text = sql.replace(/\s+/g, " ").trim(), plan = w.raw.prepare("EXPLAIN QUERY PLAN " + sql).all(...Array(values(sql)).fill(1)).map(p => p.detail);
  for (const m of sql.matchAll(/\b(?:FROM|JOIN|UPDATE|INTO)\s+(\w+)(?:\s+(?:AS\s+)?(\w+))?/gi)) if (tables.has(m[1])) { alias.set(m[1], m[1]); if (m[2]) alias.set(m[2], m[1]); }
  // mit LIMIT am Ende wird nur bis dahin gelesen, wenn der Index schon die richtige Reihenfolge hat (und nicht erst noch aussortiert wird)
  const short = /\bLIMIT (\?\d*|\d+)( OFFSET \?\d*)?$/i.test(text) && !/\bOVER \(/i.test(sql) && !plan.some(p => /USE TEMP B-TREE FOR (ORDER|GROUP) BY/.test(p));
  if (show) say(`--- ${[...names].join(", ")}\n${text}\n    ${plan.join("\n    ")}`);
  for (const p of plan) {
    const scan = /^SCAN (\w+)/.exec(p), part = /^SEARCH (\w+) USING (?:(?:COVERING )?INDEX (\w+)|INTEGER PRIMARY KEY) \((.*)\)$/.exec(p), t = alias.get((scan || part || [])[1]);
    if (!t || (short && (part || !/ WHERE /.test(text))) || (part && (!part[3].split(" AND ").every(c => wide(c) || (/^DELETE/.test(text) && /^room\b/.test(c))) || single(part[2], part[3].split(" AND "))))) continue;
    const may = MAY.find(([table, re]) => table === t && re.test(text)); if (may) { used.add(may); continue; }
    const k = `${t}: ${p.replace(/^(SCAN|SEARCH) \w+/, scan ? "alles" : "zu breit")}`; if (!found.has(k + text)) found.set(k + text, `${[...names].join(", ")}: ${k} in ${text.slice(0, 200)}`);
  }
}
for (const f of found.values()) ok(false, f);
if (!only) for (const [t, re, why] of MAY) ok(used.has(MAY.find(x => x[1] === re)), `Ausnahme ${t}: ${why}`);
ok(n > 0 && !found.size, `${list.length} Anfragen, ${n} verschiedene Abfragen: keine liest mehr als nötig`);
console.log = say; console.log(fails ? `${fails} FEHLER` : "alles ok"); process.exit(fails ? 1 : 0);
