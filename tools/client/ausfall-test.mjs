// Fällt die Datenbank mitten in einer Anfrage aus, bekommt der Aufrufer eine Antwort in JSON (nie einen Abbruch), nichts bleibt halb
// gespeichert, ein gescheiterter Versuch zählt nicht, und danach geht dieselbe Anfrage wieder. Jede Anfrage jedes Dienstes wird mit einem
// Ausfall an jeder ihrer Abfragen geprüft, einmal vor und einmal nach der Wirkung (dann ist nur die Antwort verloren).
// Aufruf: node tools/client/ausfall-test.mjs [Wort im Namen]
import { gzipSync } from "node:zlib";
import { welt } from "./welt.mjs";
import { sha256 } from "./d1.mjs";
let fails = 0; const say = console.log, ok = (c, m) => { say((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
const only = process.argv[2] || "", KI = { stop_reason: "end_turn", content: [{ type: "text", text: '{"verdict":"ok","why":"fine"}' }] };
globalThis.fetch = async u => { if (String(u).startsWith("https://api.anthropic.com/")) return Response.json(KI); throw new Error("kein Netz: " + u); };
const w = await welt({ slow: false, users: 6, env: { CLIENT_ADMINS: "BOSS", COM_ADMINS: "BOSS", STATS_ADMINS: "BOSS", CAP_ADMINS: "BOSS" } }), { raw, uid } = w;
for (const k of ["CLIENT_ADMINS", "COM_ADMINS", "STATS_ADMINS", "CAP_ADMINS"]) w.env[k] = uid[5];   // Konto 5 darf alles
// Emder (für Dienste, die nur seine feste Kennung kennen) ist hier niemand: diese Wege prüfen people-test und wars-test
console.log = () => {};
const gz = s => new Uint8Array(gzipSync(s)), MH = i => i.toString(16).padStart(64, "0");
const SIM = gz(['{"hfhsim":1,"kind":"cc"}', '{"mid":771}'].join("\n")), CAP = gz('{"hfhmatch":1}\n'.repeat(20));
const PNG = (() => { const chunk = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4, "latin1"); d.copy(b, 8); return b; }, h = Buffer.alloc(13); h.writeUInt32BE(64, 0); h.writeUInt32BE(64, 4);
  return new Uint8Array(Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", h), chunk("IDAT", Buffer.alloc(40)), chunk("IEND", Buffer.alloc(0))])); })();
const sim = (n, o = {}) => ({ body: SIM, h: { "content-type": "application/gzip", "x-hfh-kind": "cc", "x-hfh-match": MH(n), "x-hfh-ls": "garena:3019", ...o } });
const HEADS = { court: [{ i: 1101, n: "A", p: "WS", r: "SP", s: 5 }], name: "x" }, now = Date.now(), S = Math.floor(now / 1000);
const side = (school, score) => ({ school, stage: 141000 + school * 100 + 1, buff: 5, support: 100, score, players: Array.from({ length: 7 }, (_, i) => ({ card: 1101 + i, mood_id: 5, mood_val: 100 })) });
const MG = day => ({ hfhseen: 1, kind: "mg", ls: "garena:4444", cap: { term: 6, captured: new Date().toISOString(), records: [{ day, team1: side(1, 5), team2: side(2, 3) }] } });
const OPP = who => ({ hfhseen: 1, kind: "opp", ls: "garena:4444", mode: "peak", season: 1, t: S, teams: [{ who, slot: 0, tier: 1, lvl: 1, pw: 1, coach: [1, 1], cards: Array.from({ length: 6 }, (_, i) => [i, 1101 + i, 1, 1, 1, 1, 0, 0]) }] });
const TEAM = [{ n: 1, name: "T", mode: "cc", before: { score: 1, unit: "M" }, after: { score: 2, unit: "M" }, changes: [] }];
const must = async (name, ...a) => { const r = await w.call(...a); if (r.s !== 200) throw new Error(`Vorbereitung ${name}: ${r.s} ${JSON.stringify(r.j)}`); return r.j; };

// ---------- Ausgangslage: von allem etwas, über die Dienste selbst angelegt
const C = []; for (let i = 0; i < 6; i++) C.push((await must("Code", "client/social", "", { as: i })).me.code);
for (const [a, b] of [[0, 1], [0, 2]]) { await must("add", "client/social", "", { as: a, body: { op: "add", code: C[b] } }); await must("accept", "client/social", "", { as: b, body: { op: "accept", code: C[a] } }); }
await must("add", "client/social", "", { as: 3, body: { op: "add", code: C[0] } });
await must("block", "client/people", "", { as: 0, body: { op: "block", code: C[4] } });
const P = game_uid => ({ method: "PUT", as: 0, body: { region: "gl", game_uid, name: "P", cos: {} } }), K = (game_uid, t) => ({ as: 0, method: "PUT", body: { region: "gl", game_uid, name: "P", instance: "A", cap: { hfhcap: 1, t, msgs: { "0901": "QUJD" } } } });
await must("profil", "client:profile", "", P("900")); for (let i = 0; i < 10; i++) await must("stand", "client:konto", "", K("900", 1000 + i));
await must("coach", "client:coach", "", { as: 0, method: "PUT", body: { v: 1, region: "gl", game_uid: "900", teams: TEAM } });
await must("link", "client/duel", "", { as: 0, body: { op: "invite", code: C[2] } }); await must("offen", "client/duel", "", { as: 1, body: { op: "invite", code: C[0] } });
const [D2, D1] = (await must("duelle", "client/duel", "", { as: 0 })).duels.map(d => d.id); await must("annehmen", "client/duel", "", { as: 0, body: { op: "accept", id: D2 } }); await must("Ergebnis", "client/duel", "", { as: 1, body: { op: "score", id: D2, host: 25, guest: 20, sets: [2, 0], win: true } });
const M = (await must("chat", "client/chat", "", { as: 1, body: { op: "send", room: "main", body: "Hallo", key: "vorher-1" } })).id, M0 = (await must("chat", "client/chat", "", { as: 0, body: { op: "send", room: "main", body: "Selbst", key: "vorher-2" } })).id;
const IMG = (await must("bild", "client/people", "?up=pic", { as: 0, body: PNG })).id;
await must("plan", "client/remind", "", { as: 0, method: "PUT", body: { v: 1, region: "gl", game_uid: "900", lang: "de", seen: 1, list: [{ k: "ex:1", at: S - 10, title: "T", text: "x" }, { k: "ex:2", at: S - 5, title: "T", text: "y" }] } });
await must("vorschlag", "client/feedback", "", { as: 0, body: { text: "Mehr Farben bitte" } });
await must("match", "client/simdata", "", sim(1)); await must("match", "client/simdata", "", sim(2)); await must("seen", "client/seen", "", { body: MG(1) }); await must("seen", "client/seen", "", { body: OPP("abcde") });
await must("bestenliste", "client/board", "", { as: 0, method: "PUT", body: { kind: "cc", region: "gl", game_uid: "900", value: 5000 } });
await must("botlink", "bot:me", "", { web: 0, body: { on: true, compare: true } }); await must("mitschnitt", "cap:upload", "", { body: CAP, h: { "content-length": String(CAP.length) } });
const POST = (await must("post", "com:posts", "", { web: 0, body: { title: "Titel", heads: HEADS, team: { a: 1 } } })).id;
const COM = (await must("kommentar", `com:posts/${POST}/comments`, "", { web: 1, body: { body: "Kommentar" } })).comment.id, SUG = (await must("vorschlag", `com:posts/${POST}/sugs`, "", { web: 1, body: { heads: HEADS, team: { a: 1 } } })).id;
for (const i of [2, 3]) await must("melden", "com:report", "", { web: i, body: { target: "p:" + POST, reason: "spam" } });
const SH = (await must("teilen", "share", "", { h: { origin: "https://x" }, body: { team: { slots: {} }, name: "T", img: "data:image/png;base64," + Buffer.from(PNG).toString("base64") } })).id;
await must("prüfer", "bot/tests", "", { bot: true, body: { op: "result", id: 1, scan: { v: "1", err: "", keys: [] } } });
const L = (await must("verbinden", "client:link/start", "", { body: { v: 2 } })), LK = new URL(L.url).searchParams.get("k"), L2 = await must("verbinden", "client:link/start", "", { body: { v: 2 } });
raw.prepare(`UPDATE client_links SET uid = ? WHERE code = ?`).run(uid[2], L2.code);
raw.exec(`DELETE FROM rate_limits`); w.snap();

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
  none(`SELECT COUNT(*) FROM client_blocks k WHERE EXISTS (SELECT 1 FROM client_friends f WHERE (f.a = k.a AND f.b = k.b) OR (f.a = k.b AND f.b = k.a))`, "blockiert und trotzdem befreundet");
  return bad;
};
// name, Dienst, Frage, Optionen; dann: free = Zähler, der bei einem Fehler zurückgeht; again = Antworten, die beim zweiten Versuch auch richtig sind
// (die erste Anfrage hat gewirkt, nur ihre Antwort ging verloren)
const F = [
  ["Verbinden beginnen", "client:link/start", "", { body: { v: 2 } }], ["Verbinden bestätigen", "client:link/approve", "", { web: 1, body: { code: L.code, k: LK } }, { again: [404] }],
  ["Verbinden abholen", "client:link/poll", "", { body: { code: L2.code, secret: L2.secret } }, { again: [404] }], ["Namen nachschlagen", "client:lookup", "", { body: { region: "gl", uids: ["900", "901"] } }],
  ["Ich", "client:me", "", { as: 0 }], ["Profil speichern", "client:profile", "", P("901")], ["Profil löschen", "client:profile", "?region=gl&game_uid=900", { as: 0, method: "DELETE" }],
  ["Spielstand speichern", "client:konto", "", K("900", 5000)], ["Spielstand aus der App", "client:konto/mobile", "", { web: 0, body: { account: uid[0], consent: true, region: "gl", game_uid: "900", cap: { hfhcap: 1, t: 77, msgs: { "0901": "QUJD" } } } }],
  ["eigener Spielstand", "client:konto/own", "", { as: 0 }], ["Spielstände", "client:konten", "", { web: 0 }], ["Spielstand lesen", "client:konto", "?id=" + w.n(`SELECT MAX(id) FROM client_caps`), { web: 0 }], ["Spielstand löschen", "client:konto/delete", "", { web: 0, body: { id: w.n(`SELECT MAX(id) FROM client_caps`) } }],
  ["Coach speichern", "client:coach", "", { as: 0, method: "PUT", body: { v: 1, region: "gl", game_uid: "900", teams: TEAM } }], ["Coach löschen", "client:coach", "?region=gl&game_uid=900", { as: 0, method: "DELETE" }],
  ["Geräte", "client:devices", "", { web: 0 }], ["Zusätze", "client:extras", "", { as: 5 }],
  ["Freunde", "client/social", "", { as: 0 }], ["Freund anfragen", "client/social", "", { as: 1, body: { op: "add", code: C[2] } }], ["Anfrage erwidern", "client/social", "", { as: 0, body: { op: "add", code: C[3] } }], ["Anfrage annehmen", "client/social", "", { as: 0, body: { op: "accept", code: C[3] } }],
  ["Freund entfernen", "client/social", "", { as: 0, body: { op: "remove", code: C[1] } }], ["einladen", "client/social", "", { as: 0, body: { op: "invite", code: C[1], server: "GL" } }, { free: "invite" }], ["Status", "client/social", "", { as: 0, body: { op: "presence", state: "menu" } }],
  ["1v1", "client/duel", "", { as: 0 }], ["1v1 annehmen", "client/duel", "", { as: 2, body: { op: "accept", id: D1 } }], ["1v1 ablehnen", "client/duel", "", { as: 2, body: { op: "decline", id: D1 } }, { again: [404] }], ["1v1 Ergebnis", "client/duel", "", { as: 0, body: { op: "score", id: D2, host: 20, guest: 25, sets: [0, 2], win: false } }],
  ["Chat lesen", "client/chat", "?room=main", { as: 0 }], ["Chat Übersicht", "client/chat", "?sum=1", { as: 0 }], ["Chat schreiben", "client/chat", "", { as: 0, body: { op: "send", room: "main", body: "Neu", key: "schluessel-9" } }, { free: "p-chat" }], ["Chat gesehen", "client/chat", "", { as: 0, body: { op: "seen", room: C[1], id: 5 } }],
  ["Chat löschen", "client/chat", "", { as: 0, body: { op: "delete", id: M0 } }, { again: [404] }], ["Chat melden", "client/chat", "", { as: 0, body: { op: "report", id: M, reason: "spam" } }, { free: "p-report" }],
  ["Profil", "client/people", "", { as: 0 }], ["Profil eines anderen", "client/people", "?code=" + C[1], { as: 0 }], ["Profiltext", "client/people", "", { as: 0, body: { op: "save", bio: "Hallo", vis: "all" } }, { free: "p-save" }], ["Profilbild hochladen", "client/people", "?up=pic", { as: 0, body: PNG }, { free: "p-up" }],
  ["Profilbild ansehen", "client/people", "?img=" + IMG, { as: 0 }], ["Profilbild weg", "client/people", "", { as: 0, body: { op: "unset", kind: "pic" } }], ["blockieren", "client/people", "", { as: 0, body: { op: "block", code: C[1] } }], ["Profil melden", "client/people", "", { as: 0, body: { op: "report", code: C[1], reason: "spam" } }, { free: "p-report" }],
  ["Club Wars", "client/wars", "?region=gl", { as: 0 }], ["Club Wars antreten", "client/wars", "", { as: 0, body: { op: "join", region: "gl", game_uid: "900", club: "77001", name: "Club" } }, { free: "p-war" }],
  ["Bestenliste", "client/board", "?kind=cc&region=gl", {}], ["Bestenliste melden", "client/board", "", { as: 0, method: "PUT", body: { kind: "cc", region: "gl", game_uid: "900", value: 9000 } }], ["Club der Woche", "client/board", "", { as: 0, method: "PUT", body: { kind: "club", region: "gl", game_uid: "900", club: "77001", join: true } }],
  ["Erinnerungen", "client/remind", "", { as: 0 }], ["Erinnerungen speichern", "client/remind", "", { as: 0, method: "PUT", body: { v: 1, region: "gl", game_uid: "900", list: [{ k: "ex:3", at: S + 500, title: "T", text: "z" }] } }], ["Erinnerungen aus", "client/remind", "", { as: 0, method: "DELETE" }],
  ["Vorschlag", "client/feedback", "", { as: 0, body: { text: "ein neuer Vorschlag" } }, { free: "feedback" }], ["eigene Vorschläge", "client/feedback", "?mine=1", { as: 0 }], ["alle Vorschläge", "client/feedback", "", { as: 5 }],
  ["Hilfe", "client/help", "", { as: 0, body: { client: { version: "1.2.60" }, question: "My list does not start" } }], ["Match hochladen", "client/simdata", "", sim(9), { free: "simdata" }], ["Matches zählen", "client/simdata", "?stats=1", {}], ["Matches auflisten", "client/simdata", "", { as: 5 }], ["Match löschen", "client/simdata", "", { as: 5, body: { op: "delete", id: 2 } }],
  ["Testliste", "client/tests", "?server=gl", {}], ["Testliste kurz", "client/tests", "?summary=1", {}], ["mein Stand", "client/tests", "?me=1", { as: 0 }], ["Match anmelden", "client/tests", "", { as: 0, body: { op: "claim", mh: MH(2), kind: "cc", srv: "gl" } }], ["Client-Stand", "client/tests", "", { as: 0, body: { op: "status", capture: 1 } }],
  ["Match Guess melden", "client/seen", "", { body: MG(2) }, { free: "seen" }], ["Gegner melden", "client/seen", "", { body: OPP("bcdef") }, { free: "seen" }], ["Match Guess", "client/seen", "?mg=1", {}], ["Spielserver", "client/seen", "?servers=1", {}], ["Kartennutzung", "client/seen", "?usage=1&srv=garena:4444&mode=peak", {}], ["Server benennen", "client/seen", "", { as: 5, body: { op: "label", ls: "garena:4444", code: "na" } }],
  ["YouTube", "client/youtube", "", {}], ["YouTube melden", "client/youtube", "", { bot: true, method: "PUT", body: { videos: [], live: [] } }], ["Belege", "client/review", "", { as: 5 }],
  ["Beiträge", "com:posts", "", {}], ["Beitrag schreiben", "com:posts", "", { web: 0, body: { title: "Titel", heads: HEADS, team: { a: 1 } } }, { free: "com-post" }], ["Beitrag lesen", "com:posts/" + POST, "", { web: 0 }], ["kommentieren", `com:posts/${POST}/comments`, "", { web: 2, body: { body: "Noch einer" } }, { free: "com-comment" }],
  ["Team vorschlagen", `com:posts/${POST}/sugs`, "", { web: 2, body: { heads: HEADS, team: { a: 1 } } }, { free: "com-sug" }], ["Vorschlag ansehen", "com:sugs/" + SUG, "", { web: 0 }], ["Kommentar löschen", "com:comments/" + COM, "", { web: 1, method: "DELETE" }, { again: [404] }], ["Team-Vorschlag löschen", "com:sugs/" + SUG, "", { web: 0, method: "DELETE" }, { again: [404] }],
  ["Beitrag löschen", "com:posts/" + POST, "", { web: 0, method: "DELETE" }, { again: [404] }], ["Beitrag melden", "com:report", "", { web: 4, body: { target: "p:" + POST, reason: "spam" } }, { free: "com-report" }], ["Meldungen", "com:reports", "", { web: 5 }], ["ausblenden", "com:hide", "", { web: 5, body: { target: "p:" + POST, on: 0 } }], ["Postfach", "com:inbox", "", { web: 0 }], ["Postfach gelesen", "com:inbox/seen", "", { web: 0, body: {} }], ["Kommentare zählen", "com:counts", "?targets=v:abc", {}],
  ["Team teilen", "share", "", { h: { origin: "https://x" }, body: { team: { slots: {} }, name: "T" } }, { free: "share" }], ["geteiltes Team", "share:" + SH, "", {}], ["Bild dazu", "share:" + SH + ".jpg", "", {}],
  ["Mitschnitt hochladen", "cap:upload", "", { body: CAP, h: { "content-length": String(CAP.length) } }, { free: "cap" }], ["Mitschnitte", "cap:list", "", { web: 5 }], ["Mitschnitt laden", "cap:file", "?id=" + w.n(`SELECT MAX(id) FROM caps`), { web: 5 }], ["Mitschnitt löschen", "cap:delete", "", { web: 5, body: { id: w.n(`SELECT MAX(id) FROM caps`) } }],
  ["Besucherzahlen", "stats:sum", "", { web: 5 }],
  ["Bot: Person", "bot:user", "?discord=" + uid[0].slice(1), { bot: true }], ["Bot: verbinden", "bot:link", "", { bot: true, body: { discord: uid[1].slice(1), on: true } }], ["Bot: Rangliste an", "bot:rank", "", { bot: true, body: { discord: uid[0].slice(1), on: true } }], ["Bot: Bestenliste", "bot:board", "?kind=cc&region=gl", { bot: true }], ["Bot: Spielstand", "bot:konto", "?discord=" + uid[0].slice(1), { bot: true }], ["Bot: Coach", "bot:coach", "?discord=" + uid[0].slice(1), { bot: true }], ["Hub: Bot-Schalter", "bot:me", "", { web: 0, body: { on: true } }],
  ["Bot: Erinnerungen", "bot/remind", "", { bot: true, body: { op: "claim" } }], ["Bot: Prüfliste", "bot/tests", "?op=queue", { bot: true }], ["Bot: Match", "bot/tests", "?op=file&id=2", { bot: true }], ["Bot: Prüfung", "bot/tests", "", { bot: true, body: { op: "result", id: 2, scan: { v: "1", err: "", keys: [] } } }], ["Bot: Club Wars", "bot/wars", "", { bot: true }]
];
// was gespeichert ist, ohne Zähler und „zuletzt gesehen“
const saved = w.all(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT IN ('users', 'sessions', 'client_tokens', 'rate_limits', 'rate_salt')`).map(t => t.name);
const stand = () => JSON.stringify(saved.map(t => w.all(`SELECT * FROM "${t}"`)));
const quiet = o => { const { s, j } = o; return s === "geworfen" ? `Abbruch: ${j.error}` : `${s}${j && j.error ? " " + j.error : ""}`; };
let q = 0, runs = 0; const bad0 = regeln(); if (bad0.length) ok(false, "Ausgangslage: " + bad0);
for (const [name, svc, query, o, { free, again = [] } = {}] of F) {
  if (!name.includes(only)) continue;
  w.back(); const good = await w.call(svc, query, o), bad = new Set(); q += good.q;
  if (good.s !== 200) { ok(false, `${name}: ohne Ausfall ${quiet(good)}`); continue; }
  for (const late of [false, true]) for (let k = 1; k <= good.q; k++) {
    w.back(); const was = again.length || free ? stand() : ""; w.fail.late = late; w.fail.at = k; const r = await w.call(svc, query, o); w.fail.at = 0; runs++;
    const at = `Abfrage ${k}${late ? " (Antwort verloren)" : ""}`;
    if (r.s === "geworfen" || (r.s !== 200 && !r.j)) bad.add(`${at}: ${quiet(r)}`);
    for (const m of regeln()) bad.add(`${at}: ${m}`);
    const did = (again.length || free) && stand() !== was;   // hat schon gewirkt, nur die Antwort fehlt
    if (free && r.s !== 200 && !did && !late && w.n(`SELECT COALESCE(SUM(n), 0) FROM rate_limits WHERE k = ?`, free)) bad.add(`${at}: ${quiet(r)}, der Versuch zählt trotzdem`);
    const r2 = await w.call(svc, query, o); if (r2.s !== 200 && !(did && again.includes(r2.s)) && !(r.s === 200)) bad.add(`${at}: danach ${quiet(r2)}`);
    for (const m of regeln()) bad.add(`${at}, zweiter Versuch: ${m}`);
  }
  ok(!bad.size, `${name} (${good.q} Abfragen)${bad.size ? "  → " + [...bad].slice(0, 4).join(" | ") : ""}`);
}
console.log = say; console.log(`${F.length} Anfragen, ${q} Abfragen, ${runs} Ausfälle geprüft`); console.log(fails ? `${fails} FEHLER` : "alles ok"); process.exit(fails ? 1 : 0);
