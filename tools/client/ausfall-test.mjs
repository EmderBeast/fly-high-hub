// Fällt die Datenbank mitten in einer Anfrage aus, bekommt der Aufrufer eine Antwort in JSON (nie einen Abbruch), nichts bleibt halb
// gespeichert, ein gescheiterter Versuch zählt nicht, und danach geht dieselbe Anfrage wieder. Jede Anfrage jedes Dienstes wird mit einem
// Ausfall an jeder ihrer Abfragen geprüft, einmal vor und einmal nach der Wirkung (dann ist nur die Antwort verloren). Antwortet ein
// Dienst trotz Ausfall mit 200, dann dasselbe wie sonst: „keine Freunde“ oder „nicht angemeldet“ wäre falsch. Ausnahmen: less in anfragen.mjs.
// busy in anfragen.mjs: genau diese Antwort muss es sein, weil veröffentlichte Clients nur dann später noch einmal melden.
// Aufruf: node tools/client/ausfall-test.mjs [Wort im Namen]
import { w, F } from "./anfragen.mjs";
let fails = 0; const say = console.log, ok = (c, m) => { say((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
const only = process.argv[2] || ""; console.log = console.error = () => {};

// ---------- was immer stimmen muss
const regeln = () => {
  const bad = [], none = (sql, m) => { const n = w.n(sql); if (n) bad.push(`${m} (${n})`); };
  none(`SELECT COUNT(*) FROM client_friends f WHERE state = 'ok' AND NOT EXISTS (SELECT 1 FROM client_friends g WHERE g.a = f.b AND g.b = f.a AND g.state = 'ok')`, "einseitige Freundschaft");
  none(`SELECT COUNT(*) FROM client_cap_parts WHERE cap_id NOT IN (SELECT id FROM client_caps)`, "Spielstand: loses Stück");
  none(`SELECT COUNT(*) FROM client_caps c WHERE parts != (SELECT COUNT(*) FROM client_cap_parts p WHERE p.cap_id = c.id)`, "Spielstand ohne alle Stücke");
  none(`SELECT COUNT(*) FROM (SELECT 1 FROM client_caps GROUP BY uid, region, game_uid HAVING COUNT(*) > 10)`, "mehr als 10 Spielstände");
  none(`SELECT COUNT(*) FROM cap_parts WHERE id NOT IN (SELECT id FROM caps)`, "Mitschnitt: loses Stück");
  none(`SELECT COUNT(*) FROM client_simdata_parts WHERE id NOT IN (SELECT id FROM client_simdata)`, "Match: loses Stück");
  none(`SELECT COUNT(*) FROM client_media_parts WHERE id NOT IN (SELECT id FROM client_media)`, "Bild: loses Stück");
  none(`SELECT COUNT(*) FROM client_media m WHERE NOT EXISTS (SELECT 1 FROM client_media_parts p WHERE p.id = m.id)`, "Bild ohne Stücke");
  none(`SELECT COUNT(*) FROM (SELECT 1 FROM client_media WHERE state = 'ok' GROUP BY uid, kind HAVING COUNT(*) > 1)`, "zwei gültige Bilder");
  none(`SELECT COUNT(*) FROM client_duels WHERE state = 'open' AND ra LIKE '%"end":true%' AND rb LIKE '%"end":true%'`, "1v1 fertig, aber noch offen");
  none(`SELECT COUNT(*) FROM com_posts p WHERE n_com != (SELECT COUNT(*) FROM com_comments c WHERE c.target = 'p:' || p.id) OR n_sug != (SELECT COUNT(*) FROM com_sugs s WHERE s.post = p.id)`, "Zähler am Beitrag stimmt nicht");
  none(`SELECT COUNT(*) FROM com_comments WHERE target LIKE 'p:%' AND substr(target, 3) NOT IN (SELECT id FROM com_posts)`, "Kommentar ohne Beitrag");
  none(`SELECT COUNT(*) FROM com_sugs WHERE post NOT IN (SELECT id FROM com_posts)`, "Vorschlag ohne Beitrag");
  none(`SELECT COUNT(*) FROM client_chat_seen WHERE id < 0`, "Chat");
  none(`SELECT COUNT(*) FROM client_board_week b WHERE NOT EXISTS (SELECT 1 FROM client_board a WHERE a.kind = b.kind AND a.region = b.region AND a.game_uid = b.game_uid AND a.value >= b.value)`, "Bestenliste: Woche ohne Gesamtwert");
  none(`SELECT COUNT(*) FROM (SELECT 1 FROM st_ledger WHERE src = 'grant' GROUP BY uid, srv, k, pts, note HAVING COUNT(*) > 1)`, "Punkte von Hand: dieselbe Vergabe steht zweimal da");
  none(`SELECT COUNT(*) FROM client_blocks k WHERE EXISTS (SELECT 1 FROM client_friends f WHERE (f.a = k.a AND f.b = k.b) OR (f.a = k.b AND f.b = k.a))`, "blockiert und trotzdem befreundet");
  none(`SELECT COUNT(*) FROM items i WHERE rev > COALESCE((SELECT rev FROM users WHERE id = i.uid), 0)`, "Abgleich: Eintrag neuer als der Stand des Kontos");
  none(`SELECT COUNT(*) FROM client_simdata s LEFT JOIN st_scans x ON x.sid = s.id WHERE x.sid IS NULL AND s.id <= (SELECT n FROM st_marks WHERE k = 'queue')`, "ungeprüftes Match vor dem Lesezeichen");
  return bad;
};
// was gespeichert ist, ohne Zähler und „zuletzt gesehen“
const saved = w.all(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT IN ('users', 'sessions', 'client_tokens', 'rate_limits', 'rate_salt')`).map(t => t.name);
const stand = () => JSON.stringify([...saved.map(t => w.all(`SELECT * FROM "${t}"`)), w.all(`SELECT id FROM client_tokens`)]);
// gleiche Antwort: Uhrzeiten und laufende Nummern dürfen sich unterscheiden, und das Bild neben einem Namen darf fehlen (faces in chat-api/people.js)
const FACE = ["avatar", "who"], plain = (x, less) => JSON.stringify(x, (k, v) => less.includes(k) || FACE.includes(k) ? undefined : typeof v === "number" && v > 1e9 ? 0 : v), same = (a, b, less) => plain(a, less) === plain(b, less);
const quiet = o => { const { s, j } = o; return s === "geworfen" ? `Abbruch: ${j.error}` : `${s}${j && j.error ? " " + j.error : ""}`; };
const fine = s => s === 200 || s === 204; let q = 0, runs = 0; const bad0 = regeln(); if (bad0.length) ok(false, "Ausgangslage: " + bad0);
for (const [name, svc, query, o, { free, again = [], less = [], busy } = {}] of F) {
  if (!name.includes(only)) continue;
  w.back(); const good = await w.call(svc, query, o), bad = new Set(); q += good.q;
  if (!fine(good.s)) { ok(false, `${name}: ohne Ausfall ${quiet(good)}`); continue; }
  for (const late of [false, true]) for (let k = 1; k <= good.q; k++) {
    w.back(); const was = again.length || free ? stand() : ""; w.fail.late = late; w.fail.at = k; const r = await w.call(svc, query, o); w.fail.at = 0; runs++;
    const at = `Abfrage ${k}${late ? " (Antwort verloren)" : ""}`;
    if (r.s === "geworfen" || (!fine(r.s) && !r.j)) bad.add(`${at}: ${quiet(r)}`);
    if (busy ? !fine(r.s) && quiet(r) !== busy : r.s < 500 && !fine(r.s)) bad.add(`${at}: ${quiet(r)} statt ${busy || "eines Fehlers des Servers"}`);   // der Client meldet sich bei 401 sonst ab
    if (fine(r.s) && !same(r.j, good.j, less)) bad.add(`${at}: antwortet trotzdem, aber anders: ${JSON.stringify(r.j).slice(0, 200)}`);
    for (const m of regeln()) bad.add(`${at}: ${m}`);
    const did = (again.length || free) && stand() !== was;   // hat schon gewirkt, nur die Antwort fehlt
    if (free && !fine(r.s) && !did && !late && w.n(`SELECT COALESCE(SUM(n), 0) FROM rate_limits WHERE k = ?`, free)) bad.add(`${at}: ${quiet(r)}, der Versuch zählt trotzdem`);
    const r2 = await w.call(svc, query, o); if (!fine(r2.s) && !(did && again.includes(r2.s)) && !fine(r.s)) bad.add(`${at}: danach ${quiet(r2)}`);
    for (const m of regeln()) bad.add(`${at}, zweiter Versuch: ${m}`);
  }
  ok(!bad.size, `${name} (${good.q} Abfragen)${bad.size ? "  → " + [...bad].slice(0, 4).join(" | ") : ""}`);
}
console.log = say; console.log(`${F.length} Anfragen, ${q} Abfragen, ${runs} Ausfälle geprüft`); console.log(fails ? `${fails} FEHLER` : "alles ok"); process.exit(fails ? 1 : 0);
