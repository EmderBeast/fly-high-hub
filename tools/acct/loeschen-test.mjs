// Test für „Konto löschen“ (chat-api/konto.js, functions/api/acct): Anna löscht ihr Konto, danach wird in jeder Spalte jeder Tabelle nach
// ihr gesucht. Geprüft wird auch, dass bei einem Fehler noch alles da ist und dass Bodo, Zoe und Cleo behalten, was ihnen gehört.
// Eine neue Tabelle fällt hier auf, sobald sie im Quelltext steht. Ohne Netz: D1 als node:sqlite. Aufruf: node tools/acct/loeschen-test.mjs
import { welt, plain, spuren, tablesInCode } from "./konto-daten.mjs";
import { wipe, OWN, MORE, PARTS, OHNE } from "../../chat-api/konto.js";
import { store } from "../../functions/api/client/help.js";
import { fakeD1 } from "../client/d1.mjs";
import fs from "node:fs"; import path from "node:path"; import { tmpdir } from "node:os"; import { spawnSync } from "node:child_process"; import { fileURLToPath } from "node:url";

let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; }, list = x => x.length ? ": " + x.join(", ") : "";
const warten = [], uhr = globalThis.setTimeout; globalThis.setTimeout = (f, ms, ...a) => ms >= 20e3 ? warten.push(f) : uhr(f, ms, ...a);   // der zweite Durchgang kommt erst nach 25 Sekunden, hier auf Zuruf
const W = await welt(), { raw, fail, count, call, n, one, rows } = W;
await W.leben();
const { A, B, Z, C } = W, del = x => call("/api/acct/delete", { who: x, body: { confirm: "DELETE" } }), stand = () => plain(rows());
ok(!W.broken.length, "alle Dienste benutzt" + W.broken.map(x => "\n       " + x).join(""));

// ---------- jede Tabelle ist bekannt ----------
raw.prepare(`UPDATE com_posts SET n_com = 77 WHERE id = ?`).run(Z.post);   // Zoes Beitrag hat mit Anna nichts zu tun: er darf nicht neu geschrieben werden
const code = tablesInCode(), cols = W.cols(), vorher = rows(), s0 = stand(), nummer = one(`SELECT rowid AS x FROM users WHERE id = ?`, A.uid).x, mit = t => spuren({ [t]: vorher[t] }, A.marks).length > 0;
const neu = [...new Set([...code, ...Object.keys(cols)])].filter(t => ![OWN, MORE, PARTS, OHNE].some(l => t in l) && !/^(client|com)_rate$/.test(t));   // die beiden Zähler von früher legt nur dieser Test an
ok(!neu.length, `alle ${code.length} Tabellen aus dem Quelltext stehen in chat-api/konto.js${neu.length ? ". Dort eintragen, oben steht, wohin" + list(neu) : ""}`);
const leer = [...code.filter(t => !cols[t]), ...Object.keys({ ...OWN, ...MORE }).filter(t => t !== "data" && !mit(t))];
ok(!leer.length, "Anna steht in jeder Tabelle, die zu Konten gehört" + (leer.length ? ". In konto-daten.mjs benutzen" + list(leer) : ""));
const doch = Object.keys(OHNE).filter(t => vorher[t] && mit(t)); ok(!doch.length, "in den Tabellen ohne Kontobezug steht sie wirklich nicht" + list(doch));
// uid wird überall gelöscht. Jede andere Spalte, die nach einer Kennung klingt, braucht eine Zeile in WIPE (außer sie steht immer neben uid) und steht dann hier
const KENNUNG = /^(uid.+|users?|who|by|a|b|src|dst|room|target|owner|author|discord|did|avatar|ip)$/, geregelt = { client_friends: "a b", client_blocks: "a b", client_duels: "a b", client_invites: "src dst", client_chat: "room", client_chat_seen: "room",
  client_feedback: "src", client_help: "src", client_reports: "target", com_reports: "target", com_comments: "target avatar", com_posts: "avatar", com_sugs: "avatar", st_items: "uid0", st_notes: "users", rate_limits: "who", users: "avatar", st_ledger: "src" };
const offen = Object.keys(cols).filter(t => !(t in OHNE)).flatMap(t => cols[t].filter(c => KENNUNG.test(c) && !(geregelt[t] || "").split(" ").includes(c)).map(c => t + "." + c));
ok(!offen.length, "keine Spalte mit Kennungen ohne Regel" + list(offen));

// ---------- Fehler: ganz oder gar nicht, und die Antwort sagt es ----------
ok((await call("/api/acct/delete", { who: A, body: {} })).s === 400 && (await call("/api/acct/delete", { body: { confirm: "DELETE" } })).s === 401 && stand() === s0, "ohne Bestätigung oder Anmeldung passiert nichts");
const nichts = async (r, wo) => (ok(!n("rate_limits", "k = 'delete' AND n > 0"), wo + ": zählt nicht als Versuch"), raw.exec(`DELETE FROM rate_limits WHERE k = 'delete'`), ok(r.s === 500 && /^(server|not_deleted)$/.test(r.j.error) && !r.h.get("set-cookie") && stand() === s0 && (await call("/api/acct/me", { who: A })).j.user && !warten.length, `${wo}: gemeldet (${r.s} ${r.t}), nichts gelöscht, weiter angemeldet`));
const FRAGEN = 4;   // Anmeldung prüfen, zählen, Tabellen lesen, löschen
for (let k = 1; k <= FRAGEN; k++) { count.n = 0; fail.on = { test: () => count.n === k }; const r = await del(A); fail.on = null; await nichts(r, `Abfrage ${k} von ${FRAGEN} fällt aus`); }
raw.exec(`CREATE TRIGGER kaputt BEFORE DELETE ON com_posts BEGIN SELECT RAISE(ABORT, 'kaputt'); END`); await nichts(await del(A), "Datenbank bricht ab, nachdem vieles schon gelöscht war"); raw.exec(`DROP TRIGGER kaputt`);

// ---------- löschen ----------
count.n = 0; const r = await del(A), fragen = count.n, nachher = rows(), rest = spuren({ ...nachher, rate_limits: [] }, A.marks);
ok(r.s === 200 && r.j.ok === true && /Max-Age=0/.test(r.h.get("set-cookie") || ""), "noch einmal gedrückt: gelöscht und abgemeldet");
ok(!rest.length, `nichts mehr von Anna in ${Object.keys(nachher).length} Tabellen${list(rest)}`);
// Die Zähler für die Tageslimits gelten bis zum Ende des Tages
{ const z = x => x.rate_limits.filter(q => q.who === A.uid), morgen = (Math.floor(Date.now() / 864e5) + 1) * 864e5;
  ok(z(vorher).length > 5 && z(vorher).every(q => plain(z(nachher)).includes(plain(q))) && z(nachher).every(q => q.ends <= morgen), `nur ihre ${z(nachher).length} Zähler für heute gelten weiter, sie verschwinden am nächsten Tag`); }
ok(fragen === FRAGEN, `${fragen} Abfragen (kostenloser Tarif: höchstens 50 je Aufruf)`);
ok((await call("/api/acct/me", { who: A })).j.user === null && (await call("/api/client/me", { who: A, as: "client" })).s === 401, "Browser und Client sind abgemeldet");
const lose = () => Object.entries({   // Stücke, Codes und Meldungen ohne das, wozu sie gehören
  "Stücke von Mitschnitten": n("client_cap_parts", "cap_id NOT IN (SELECT id FROM client_caps)"), "Stücke von Bildern": n("client_media_parts", "id NOT IN (SELECT id FROM client_media)"),
  "Prüfung von Anmelde-Codes": n("client_link_strict", "code NOT IN (SELECT code FROM client_links)"), "Vorschläge ohne Beitrag": n("com_sugs", "post NOT IN (SELECT id FROM com_posts)"),
  "Kommentare ohne Beitrag": n("com_comments", "target LIKE 'p:%' AND substr(target, 3) NOT IN (SELECT id FROM com_posts)"),
  "Meldungen in der Community": n("com_reports", "target NOT IN (SELECT 'p:' || id FROM com_posts UNION SELECT 'c:' || id FROM com_comments UNION SELECT 's:' || id FROM com_sugs)"),
  "Antworten ohne Szene": n("client_scene_answers", "scene NOT IN (SELECT id FROM client_scenes)"), "Meldungen ohne Szene": n("client_scene_flags", "scene NOT IN (SELECT id FROM client_scenes)"),
  "Meldungen im Client": n("client_reports", "target NOT IN (SELECT 'p:' || rowid FROM users UNION SELECT 'm:' || id FROM client_chat)") }).filter(x => x[1]).map(x => x.join(" "));
ok(!lose().length, "nichts bleibt lose zurück" + list(lose()));

// ---------- was anderen gehört ----------
// Fehlen darf nur, was unter Annas Beitrag stand, und Meldungen über Annas Sachen. Ihre Antworten zählen bei Bodo nicht mehr mit
const unter = q => q.target === "p:" + A.post || q.post === A.post, ids = (t, k, f) => vorher[t].filter(f).map(q => k + q.id), ihre = q => q.uid === A.uid || unter(q);
const ziele = new Set([...ids("com_posts", "p:", ihre), ...ids("com_comments", "c:", ihre), ...ids("com_sugs", "s:", ihre), "p:" + nummer, ...ids("client_chat", "m:", q => q.uid === A.uid || q.room.includes(A.uid))]);
const szenen = new Set(vorher.client_scenes.filter(q => q.uid === A.uid).map(q => q.id));
const zeile = (t, q) => plain(t === "com_posts" ? { ...q, n_com: 0, n_sug: 0 } : q), darf = (t, q) => /^com_(comments|sugs)$/.test(t) && unter(q) || /_reports$/.test(t) && ziele.has(q.target) || /^client_scene_(answers|flags)$/.test(t) && szenen.has(q.scene);
for (const p of [B, Z, C, W.emder]) {
  const x = Object.entries(vorher).flatMap(([t, l]) => { const da = new Set(nachher[t].map(q => zeile(t, q))); return l.filter(q => plain(q).includes(p.did) && !spuren({ [t]: [q] }, A.marks).length && !darf(t, q) && !da.has(zeile(t, q))).map(q => t + " " + plain(q).slice(0, 120)); });
  ok(!x.length, `${p.name} behält alles, was nicht an Annas Beiträgen hing${list(x)}`);
}
const p = (await call("/api/com/posts/" + B.post, { who: B })).j;
ok(p.post.comments === 2 && p.comments.length === 2 && p.post.sugs === 0 && p.sugs.length === 0, `Zähler an Bodos Beitrag stimmen: ${p.post.comments} Kommentare, ${p.post.sugs} Vorschläge`);
ok(one(`SELECT n_com AS x FROM com_posts WHERE id = ?`, Z.post).x === 77, "Beiträge, die mit Anna nichts zu tun haben, werden nicht neu geschrieben");
ok(n("client_chat", "uid = ? AND room IN ('main', 'help', 'f:' || uid)", B.uid) === 3 && n("client_chat", "room = ?", `d:${B.uid}:${Z.uid}`) === 2 && n("client_chat_seen") === 1, "Bodos Nachrichten und sein privater Chat mit Zoe sind noch da");
const freunde = (await W.cl(B, "social")).j; ok(freunde.friends.length === 1 && freunde.friends[0].name === Z.name && freunde.duels.length === 1, "Bodo hat noch seine Freundin Zoe und das 1v1 mit ihr");
const board = async (region, kind) => (await call(`/api/client/board?kind=${kind}&region=${region}`, { as: "" })).j.rows.map(x => x.name + " " + x.value).join();
ok(await board("jp", "peak") === "Bodos Zweites 77" && await board("jp", "cc") === "Bodos Zweites 50" && await board("gl", "cc") === "Bodo Da 1002", "Bestenliste: das Spielkonto, das jetzt Bodo gehört, steht noch drin");
ok(!n("client_board_week", "game_uid = ? AND uid = ? AND week = '2026-11-02'", W.moved, B.uid), "Wochen aus Annas Zeit bekommt Bodo nicht gutgeschrieben");
const club = c => one(`SELECT name, uid FROM client_war_clubs WHERE club = ?`, c);
ok(club("771")?.name === "Die Krähen" && club("771").uid === B.uid, "der Club behält seinen Namen, jetzt gehört er Bodo");
await W.cl(B, "wars", { op: "join", region: "gl", game_uid: B.game, club: "771", name: "Neue Krähen" }); ok(club("771")?.name === "Neue Krähen", "Bodo darf ihn umbenennen");
ok(!club("772"), "ein Club ohne andere Mitglieder ist wieder frei");
const note = one(`SELECT text, users FROM st_notes`); ok(note.text.includes("a tester −") && note.text.includes(`<@${B.did}> −`) && note.users === `["${B.did}"]`, "Meldung des Bots über beide: Anna ist unkenntlich, Bodo steht noch drin");
ok(n("st_items", "uid0 = ?", B.uid) === 1 && n("st_items") === 2, "die Testliste zählt weiter, nur ohne Annas Kennung");
ok(n("client_feedback", "text = 'Bitte mehr davon 1' AND uid IS NULL AND name IS NULL AND note IS NULL AND src = ''") === 1 && n("client_feedback", "note IS NOT NULL") === 1, "Annas Vorschlag bleibt ohne Konto, Namen und Emders Antwort stehen");
ok(n("client_rate") === 1 && n("com_rate") === 1, "alte Zähler: Annas sind weg, Bodos nicht");

// ---------- was beim Löschen gerade noch lief ----------
// Der Client lädt etwas hoch und ist schon geprüft, da verschwindet das Konto: geschrieben wird trotzdem noch
const danach = async () => { const m = warten.length; for (const f of warten.splice(0)) f(); await Promise.all(W.late.splice(0)); return m; };
const hochladen = x => raw.exec(`INSERT INTO client_caps (uid, region, game_uid, t, size, parts) VALUES ('${x.uid}', 'gl', '${x.game}', 1, 2, 1); INSERT INTO client_cap_parts (cap_id, n, data) SELECT MAX(id), 0, '{}' FROM client_caps`);
const reste = x => spuren({ ...rows(), rate_limits: [] }, x);
hochladen(A); const mal = await danach(); ok(mal === 1 && !reste(A.marks).length && !lose().length, "ein zweiter Durchgang räumt weg, was danach noch ankam");
// Die KI darf 90 Sekunden überlegen. Da ist der zweite Durchgang längst vorbei
{ const bericht = uid => store(W.env.ACCOUNTS_DB, { uid, src: "u:" + uid, via: "client", report: { question: "Geht das?" }, findings: [], answer: "Ja", now: Date.now() }), weg = await bericht(A.uid), da = await bericht(Z.uid), ohne = await store(W.env.ACCOUNTS_DB, { uid: null, src: "x", via: "client", report: {}, findings: [], answer: "Ja", now: Date.now() });
  ok(weg === null && !reste(A.marks).length && da > 0 && one(`SELECT uid FROM client_help WHERE id = ?`, da).uid === Z.uid && ohne > da, "eine Antwort der KI, die erst nach dem Löschen kommt, wird nicht mehr gespeichert, bei allen anderen schon"); }
{ const s = []; for (let i = 0; i < 6; i++) { if (!n("users", "id = ?", A.uid)) await W.person(A.did, "Anna Wieder", A.game); s.push((await del(A)).s); await danach(); } raw.prepare(`DELETE FROM users WHERE id = ?`).run(A.uid); raw.prepare(`DELETE FROM sessions WHERE uid = ?`).run(A.uid);
  ok(s.join() === "200,200,200,200,429,429", "löschen, neu anmelden, löschen: Das geht fünfmal am Tag, denn es geht durch alle Tabellen " + s.join()); }
await del(C); await W.person(C.did, "Cleo Wieder", C.game); hochladen(C); const neuDa = stand(); await danach(); ok(stand() === neuDa && n("client_caps", "uid = ?", C.uid) === 1, "wer sich gleich wieder anmeldet, verliert dabei nichts");
raw.prepare(`UPDATE client_board SET uid = ? WHERE game_uid = ?`).run(C.uid, W.moved);   // als hätte das Spielkonto vor Bodo Cleo gehört
{ const db = W.env.ACCOUNTS_DB; W.env.ACCOUNTS_DB = { prepare: q => db.prepare(q), batch: async l => { W.env.ACCOUNTS_DB = db; await db.batch(l); throw new Error("Antwort kam nicht an"); } };   // gelöscht, aber die Datenbank meldet sich nicht mehr
  const r = await del(B); ok(r.s === 200 && r.j.ok, "ging nur die Antwort der Datenbank verloren, heißt es trotzdem richtig: gelöscht"); }
await danach(); ok(!reste([...B.marks, W.moved]).length && !lose().length, "auch von Bodo bleibt nichts, auch kein Platz seines übernommenen Spielkontos in der Bestenliste" + list([...reste([...B.marks, W.moved]), ...lose()]));
ok(!W.broken.length, "alle Dienste laufen weiter" + list(W.broken));

// ---------- andere Stände der Datenbank ----------
const klein = async (...sql) => { const d = fakeD1({ slow: false }); d.raw.exec(["CREATE TABLE users (id TEXT PRIMARY KEY)", "CREATE TABLE sessions (th TEXT, uid TEXT)", "INSERT INTO users VALUES ('d1'), ('d2')", "INSERT INTO sessions VALUES ('x', 'd1'), ('y', 'd2')", ...sql].join(";")); return [await wipe(d.db, "d1").then(() => "ok", e => e.message), q => d.raw.prepare(q).all()]; };
{ const [r, all] = await klein("CREATE TABLE ganz_neu (uid TEXT, x TEXT)", "INSERT INTO ganz_neu VALUES ('d1', 'a'), ('d2', 'b')"); ok(r === "ok" && plain(["users", "sessions", "ganz_neu"].map(t => all(`SELECT * FROM ${t}`))) === `[[{"id":"d2"}],[{"th":"y","uid":"d2"}],[{"uid":"d2","x":"b"}]]`, "fast leere Datenbank: geht, auch mit einer Tabelle, die konto.js nicht kennt"); }
{ const [r, all] = await klein("CREATE TABLE client_feedback (id INTEGER, uid TEXT, name TEXT, src TEXT)", "INSERT INTO client_feedback VALUES (1, 'd1', 'Anna', 'u:d1')"); ok(/no such column/.test(r) && all("SELECT * FROM users").length === 2, "fehlt eine Spalte, wird das gemeldet und nicht still übergangen"); }
{ const [r, all] = await klein("CREATE TABLE st_notes (id INTEGER, text TEXT, users TEXT)", `INSERT INTO st_notes VALUES (1, 'x <@1> −5, <@2> −5, <@1', '["1","2"]'), (2, 'über <@2>', '["2"]'), (3, 'von <@1> und <@2>', NULL)`);
  const t = all("SELECT text, users FROM st_notes ORDER BY id"); ok(r === "ok" && t[0].text === "x a tester −5, <@2> −5, " && t[0].users === '["2"]' && t[1].text === "über <@2>" && t[2].text === "von a tester und <@2>", "Meldungen des Bots: auch eine abgeschnittene Erwähnung am Ende fällt weg " + JSON.stringify(t.map(x => x.text))); }
// ---------- passt alles zu den Tabellen der echten Datenbank? (loeschen-echt.mjs --tabellen, so verpackt wie die Antwort von wrangler) ----------
const passt = tabellen => { const f = path.join(tmpdir(), `tabellen-${process.pid}.json`); fs.writeFileSync(f, JSON.stringify([{ results: tabellen, success: true }]));
  const r = spawnSync(process.execPath, ["--no-warnings", fileURLToPath(new URL("loeschen-echt.mjs", import.meta.url)), "--tabellen", f], { encoding: "utf8" }); fs.rmSync(f); return [r.status, r.stdout + r.stderr]; };
const echt = raw.prepare(`SELECT name, sql FROM sqlite_master WHERE type = 'table'`).all();
{ const [r, t] = passt(echt); ok(r === 0 && !/FAIL/.test(t), "Prüfung der echten Tabellen: alles passt" + (r ? "\n" + t : "")); }
{ const [r, t] = passt(echt.map(x => x.name === "client_duels" ? { ...x, sql: x.sql.replace("b TEXT NOT NULL,", "") } : x)); ok(r === 1 && /FAIL löschen.*no such column: b\b/.test(t), "Prüfung der echten Tabellen: eine fehlende Spalte wird genannt" + (r === 1 ? "" : "\n" + t)); }
console.log(fails ? `${fails} FEHLER` : "alles ok"); process.exit(fails ? 1 : 0);
