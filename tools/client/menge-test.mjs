// So viele Datenbank-Abfragen braucht jeder Aufruf. Cloudflare erlaubt im Gratis-Tarif 50 je Aufruf (ein db.batch() zählt als eine), danach bricht er
// ab. Jede Anfrage (anfragen.mjs) läuft zweimal: mit wenigen Einträgen und mit vielen (190 Freunde, je 400 Meldungen, Erinnerungen, Belege, Kommentare …).
// Es dürfen nie mehr als MOST sein, und mit vielen Einträgen nicht mehr als mit wenigen.
// Aufruf: node tools/client/menge-test.mjs [Wort]      Tabelle: TABELLE=1 node tools/client/menge-test.mjs
import { w, F } from "./anfragen.mjs";
let fails = 0; const say = console.log, ok = (c, m) => { say((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
const only = process.argv[2] || "", { raw, uid, list: LIST } = w, N = 400, MOST = 15, MORE = 1, now = Date.now(), S = Math.floor(now / 1000); console.log = console.error = () => {};
const month = (n, d = new Date(now)) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - n, 15)).toISOString().slice(0, 7), keys = LIST.items.filter(it => it.t === "s" && it.g === "").map(it => it.k);
const X = [
  ["200 Namen nachschlagen", "client:lookup", "", { body: { region: "gl", uids: Array.from({ length: 200 }, (_, i) => String(1000 + i)) } }], ["100 fällige Erinnerungen", "bot/remind", "", { bot: true, body: { op: "claim", limit: 200 } }],
  ["40 Belege aus 40 Matches freigeben", "client/review", "", { web: 5, body: { st: "y", rows: Array.from({ length: 40 }, (_, i) => ({ id: 1001 + i, k: keys[i % 20] })) } }]
];
const ONCE = new Set(["40 Belege aus 40 Matches freigeben", "Punkteabzug", "Punkteabzug, Vorschau"]);   // ohne Einträge gibt es hier nichts zu tun; danach eine Abfrage je Spielserver
const all = [...F, ...X].filter(f => f[0].includes(only)), ask = async () => { const out = new Map(); for (const [name, svc, query, o] of all) { w.back(); const r = await w.call(svc, query, o); out.set(name, [r.q, r.s]); } return out; };
const few = await ask(); w.back();

// ---------- viele Einträge für dieselben Konten, dazu 400 andere
const num = (n = N) => `WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < ${n})`, id = x => `('d' || (100000000000001000 + ${x}))`, me = `'${uid[0]}'`, K = `json_extract('${JSON.stringify(keys)}', '$[' || (i % 20) || ']')`;
const RES = '{"host":25,"guest":20,"sets":[2,0],"win":true,"end":true}', has = new Set(w.all(`SELECT name FROM sqlite_master WHERE type = 'table'`).map(t => t.name)), add = (...sql) => { for (const s of sql) { const t = /INSERT (?:OR IGNORE )?INTO (\w+)/.exec(s); if (!t || has.has(t[1])) raw.exec(s); } };
raw.exec("BEGIN");
add(`${num()} INSERT INTO users (id, name, avatar, created, seen) SELECT ${id("i")}, 'Spieler ' || i, '', 1, 1 FROM n`, `${num()} INSERT INTO client_tokens (th, uid, created, seen, label) SELECT 'x' || i, ${id("i")}, 1, ${now}, 'x' FROM n`,
  `${num()} INSERT INTO client_faces (id, uid) SELECT printf('n%015d', i), ${id("i")} FROM n`,   // jeder hat seine Nummer schon, sie entsteht nur beim ersten Mal (namen-test.mjs)
  `${num()} INSERT INTO client_social (uid, code, presence, seen) SELECT ${id("i")}, printf('%08X', i), NULL, 1 FROM n`, `${num()} INSERT INTO client_people (uid, bio, vis, show, updated) SELECT ${id("i")}, 'Hallo', 'all', '{}', 1 FROM n`,
  `${num()} INSERT INTO client_profiles (region, game_uid, uid, name, cos, updated, seen) SELECT 'gl', CAST(1000 + i AS TEXT), ${id("i")}, 'S' || i, '{}', 1, 1 FROM n`, `${num(4)} INSERT INTO client_profiles (region, game_uid, uid, name, cos, updated, seen) SELECT 'gl', 'x' || i, ${me}, 'S', '{}', 1, 1 FROM n`,
  `${num()} INSERT OR IGNORE INTO client_friends (a, b, state, at) SELECT ${me}, ${id("i")}, 'ok', 1 FROM n WHERE i <= 190 UNION ALL SELECT ${id("i")}, ${me}, CASE WHEN i <= 190 THEN 'ok' ELSE 'wait' END, 1 FROM n WHERE i <= 300`,
  `${num()} INSERT INTO client_chat (room, uid, at, body) SELECT ${me} || ':' || ${id("i")}, ${id("i")}, ${now} - 9000 + i, 'Hallo' FROM n UNION ALL SELECT 'main', ${id("i")}, ${now} - 9000 + i, 'Hallo' FROM n UNION ALL SELECT 'f:' || ${me}, ${id("i")}, ${now} - 9000 + i, 'Hallo' FROM n`,
  `${num()} INSERT INTO client_duels (a, b, state, server, at, ra, rb, done) SELECT ${me}, ${id("i")}, CASE WHEN i % 40 THEN 'done' ELSE 'open' END, 'GL', ${now} - 9000 + i, '${RES}', '${RES}', ${now} FROM n`,
  `${num()} INSERT INTO client_reports (target, uid, at, reason, note) SELECT CASE WHEN i % 2 THEN 'p:' || (SELECT rowid FROM users WHERE id = ${id("i")}) ELSE 'm:' || i END, ${id("401 - i")}, ${now} - i, 'spam', 'x' FROM n`,
  `${num()} INSERT INTO client_media (id, uid, kind, type, size, at, state) SELECT printf('%032x', i), ${id("i")}, 'pic', 'png', 1000, 1, CASE WHEN i % 4 THEN 'ok' ELSE 'wait' END FROM n`,
  `${num()} INSERT INTO client_remind (uid, region, game_uid, k, at, title, text, sent) SELECT ${id("1 + i / 4")}, 'gl', CAST(1000 + i / 4 AS TEXT), 'ex:' || i, ${S} - i, 'T', 'x', 0 FROM n`, `${num(100)} INSERT INTO client_remind (uid, region, game_uid, k, at, title, text, sent) SELECT ${me}, 'gl', 'x' || (i % 4), 'ex:' || i, ${S} + i, 'T', 'x', 0 FROM n`,
  `${num()} INSERT INTO client_feedback (at, kind, text, uid, src) SELECT ${now} - i * 1e6, 'idea', 'Text ' || i, ${me}, 'x' FROM n`,
  ...["cc", "peak"].map(k => `${num()} INSERT INTO client_board (kind, region, game_uid, uid, value, extra, at) SELECT '${k}', 'gl', CAST(1000 + i AS TEXT), ${id("i")}, i * 1000, '', i FROM n`), `${num()} INSERT INTO bot_rank (uid, joined, t) SELECT ${id("i")}, 1, 1 FROM n`,
  ...[1, 2, 3].map(m => `${num()} INSERT INTO client_wars (region, month, game_uid, uid, club, week, at) SELECT CASE WHEN i % 2 THEN 'gl' ELSE 'jp' END, '${month(m)}', CAST(1000 + i AS TEXT), ${id("i")}, CAST(5000 + i % 20 AS TEXT), '${month(m)}-01', 1 FROM n`));
add(`${num()} INSERT INTO client_simdata (id, t, kind, mh, ver, size, lines, parts, srv, ls) SELECT 1000 + i, ${now} - 9e8, 'cc', printf('%064x', 99000 + i), '1', 100, 10, 1, 'gl', 'garena:3019' FROM n`,
  `${num()} INSERT INTO st_scans (sid, t, srv, kind, keys, err, own) SELECT 1000 + i, 1, 'gl', 'cc', '[]', '', '[]' FROM n WHERE i < 300`, `${num()} INSERT INTO st_claims (mh, uid, srv, kind, t, sid, state, pts, why) SELECT printf('%064x', 99000 + i), CASE WHEN i % 2 THEN ${me} ELSE ${id("i")} END, 'gl', 'cc', 1, 1000 + i, 0, 0, '' FROM n`,
  `${num()} INSERT INTO st_proofs (sid, k, srv, own, cnt, st, why, t, by) SELECT 1000 + i, json_extract('${JSON.stringify(keys)}', '$[' || ((i - 1) % 20) || ']'), 'gl', 1, 0, 'p', '', ${now}, CASE WHEN i % 2 THEN 'bot' END FROM n`,
  ...LIST.servers.map(s => `${num()} INSERT OR IGNORE INTO st_ledger (uid, srv, k, pts, t, src, mh, note, first) SELECT ${id("i")}, '${s.id}', ${K}, 5, ${now}, 'auto', 'm' || i, '', 0 FROM n`), ...LIST.servers.map(s => `${num(20)} INSERT OR IGNORE INTO st_items (srv, k, n, t0) SELECT '${s.id}', ${K}, 9, 1 FROM n`));
raw.prepare(`UPDATE st_checks SET data = ?`).run(JSON.stringify({ v: "1", ...Object.fromEntries(LIST.servers.map(s => [s.id, { k: Object.fromEntries(Array.from({ length: 300 }, (_, i) => ["x" + i, ["s", 1]])) }])) }));   // alle Tests wieder offen
const P = w.all(`SELECT id FROM com_posts`)[0].id;
add(`${num()} INSERT INTO com_posts (id, uid, uname, avatar, created, kind, mode, title, body, heads, team, n_com, n_sug) SELECT replace(replace(printf('%08d', i), '0', 'a'), '1', 'b'), ${me}, 'S', '', i, 'team', 'cc', 'Titel', '', '{}', '{}', 0, 0 FROM n`,
  `${num()} INSERT INTO com_comments (target, uid, uname, avatar, created, body) SELECT 'p:${P}', ${id("i")}, 'S', '', i, 'Kommentar' FROM n`, `${num()} INSERT INTO com_sugs (post, uid, uname, avatar, created, heads, team) SELECT '${P}', ${id("i")}, 'S', '', i, '{}', '{}' FROM n`, `${num()} INSERT INTO com_reports (target, uid, created, reason) SELECT 'c:' || i, ${id("i")}, 1, 'spam' FROM n`,
  `UPDATE com_posts SET n_com = (SELECT COUNT(*) FROM com_comments c WHERE c.target = 'p:' || com_posts.id), n_sug = (SELECT COUNT(*) FROM com_sugs s WHERE s.post = com_posts.id)`);
raw.exec("COMMIT"); w.snap();
const lots = await ask(); console.log = say;
if (process.env.TABELLE) for (const [n, [q]] of few) say(`${n.padEnd(38)} ${String(q).padStart(3)}  ${String(lots.get(n)[0]).padStart(3)}`);
const bad = (f, m) => { const l = [...lots].filter(([n, [q, s]]) => f(q, few.get(n)[0], s, n)).map(([n, [q, s]]) => `${n} (${few.get(n)[0]} → ${q}${s > 204 ? ", Antwort " + s : ""})`); ok(!l.length, m + (l.length ? ": " + l.join(", ") : "")); };
bad((q, q0, s) => s !== 200 && s !== 204, "alle Anfragen gehen auch mit vielen Einträgen"); bad(q => q > MOST, `keine braucht mehr als ${MOST} Abfragen`); bad((q, q0, s, name) => q > q0 + MORE && !ONCE.has(name), "mit vielen Einträgen sind es nicht mehr als mit wenigen");
const sum = m => [...m.values()].reduce((n, [q]) => n + q, 0); say(`${all.length} Anfragen, Abfragen je Anfrage im Schnitt ${(sum(lots) / all.length).toFixed(1)}, höchstens ${Math.max(...[...lots.values()].map(x => x[0]))}`);
console.log(fails ? `${fails} FEHLER` : "alles ok"); process.exit(fails ? 1 : 0);
