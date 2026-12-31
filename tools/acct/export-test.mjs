// Test für „Daten herunterladen“ (chat-api/konto.js, GET /api/acct/export): Die Datei enthält alles, was zu Anna gespeichert ist, nichts von
// anderen und keine Geheimnisse, auch bei einem riesigen Konto. Zusammengesetzt wird sie wie im Browser (W.datei in konto-daten.mjs).
// Den Knopf selbst prüft export-seite-test.mjs. Ohne Netz: D1 als node:sqlite. Aufruf: node tools/acct/export-test.mjs
import { gunzipSync } from "node:zlib";
import { welt, plain, ruhig } from "./konto-daten.mjs";
import { OWN, MORE } from "../../chat-api/konto.js";

let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; }, list = x => x.length ? ": " + x.join(", ") : "";
const W = await welt(), { raw, fail, count, call, n, one, rows } = W;
await W.leben();
const { A, B, Z } = W, get = (q, who = A) => call("/api/acct/export" + q, { who });
ok(!W.broken.length, "alle Dienste benutzt" + W.broken.map(x => "\n       " + x).join(""));

const { out, m } = await W.datei(A), text = plain(out), T = out.tables = ruhig(out.tables);

// ---------- alles da ----------
ok(out.format === "fly-high-hub-account" && out.user.id === A.uid && out.user.name === A.name && out.user.seen > 0 && /legal\/#privacy/.test(out.about.de) && /legal\/#privacy/.test(out.about.en), "Kopf: Format, Konto, Erklärung");
ok(plain(out.data) === plain(Object.fromEntries(raw.prepare(`SELECT k, v FROM items WHERE uid = ? AND v IS NOT NULL ORDER BY rowid`).all(A.uid).map(r => [r.k, r.v]))) && T.items.length === 3, "Hub-Daten wie bisher unter data: „Aus Datei laden“ versteht sie");
const meine = { client_board: "uid = ?1 AND game_uid != '" + W.moved + "'", client_friends: "a = ?1 OR (b = ?1 AND state = 'req')", client_blocks: "a = ?1", client_duels: "a = ?1 OR b = ?1", client_invites: "src = ?1", client_feedback: "uid = ?1", client_feedback_file: "id IN (SELECT id FROM client_feedback WHERE uid = ?1)", st_items: "uid0 = ?1", rate_limits: "who = ?1 AND k NOT LIKE 'export%'" };
const falsch = Object.keys({ ...OWN, ...MORE }).filter(t => t !== "data" && t !== "users" && (T[t].length !== n(t, meine[t] || "uid = ?1", A.uid) || !T[t].length)).map(t => `${t} ${T[t].length}`);
ok(!falsch.length, `${Object.keys(T).length} Tabellen, jede mit allen Zeilen von Anna${list(falsch)}`);
const platz = async p => (await get("?list=1", p)).j.tables.client_board.filter(b => b.game_uid === W.moved).map(b => b.kind + b.value).sort().join();
ok(await platz(A) === "" && await platz(B) === "cc50,peak77", "ein Spielkonto, das jetzt Bodo gehört: seine Plätze in der Bestenliste stehen in Bodos Datei, nicht mehr in Annas");
// Jede Spalte ist in der Datei oder steht hier mit Absicht nicht drin: eigene Kennung (steht oben im Kopf), Prüfwerte, Kennungen anderer, interne Nummern
const OHNE_SPALTE = { items: "v rev", sessions: "th", users: "rev sync", backups: "data", client_tokens: "id th", client_links: "code sh", client_caps: "parts", club_review: "ref", client_chat: "id k", client_help: "id src", client_feedback: "id name src", client_invites: "id dst src", client_duels: "id a b ra rb",
  client_friends: "a b", client_blocks: "a b", st_claims: "sid", st_ledger: "id", rate_limits: "who slot", st_items: "uid0 n", com_posts: "uname avatar snap", com_comments: "id uname avatar", com_sugs: "id uname avatar seen" };
const spalten = t => OWN[t] ? OWN[t].split(" ") : Object.keys(MORE[t].cols), unklar = Object.entries(W.cols()).filter(([t]) => t in OWN || t in MORE).flatMap(([t, cols]) => cols.filter(c => c !== "uid" && !spalten(t).includes(c) && !(OHNE_SPALTE[t] || "").split(" ").includes(c)).map(c => t + "." + c));
ok(!unklar.length, "jede Spalte ist in der Datei oder mit Absicht nicht" + (unklar.length ? list(unklar) + ". In OWN eintragen oder hier begründen" : ""));
const datei = f => out.files.find(x => x.name.startsWith(f))?.data;
ok(out.files.length === 4 && datei("client_caps/")?.hfhcap === 1 && datei("backups/")?.a === "alter Stand " + A.name && datei("client_media/")?.[0] === 0x89 && gunzipSync(datei("com_posts/")).toString() === "Konto " + A.name, "Mitschnitt, Sicherung, Bild und mitgeschicktes Konto sind mit Inhalt drin");
ok(T.client_chat.map(c => c.room).sort().join() === "friends,help,main,private" && T.client_duels.length === 2 && /"host":25,"guest":11/.test(T.client_duels[0].mine) && T.client_feedback[0].note === "Danke " + A.name && T.client_people[0].bio === "Bio " + A.name, "Nachrichten, 1v1, Vorschlag mit Antwort und Profil sind drin");
ok(T.client_friends.some(f => f.name === B.name && f.code === B.code && f.state === "ok") && T.client_friends.some(f => f.state === "req" && f.mine === 0) && T.client_blocks[0].name === Z.name, "Freunde, offene Anfragen und Blockierte mit Namen und Code");

// ---------- nichts Fremdes, nichts Geheimes ----------
const fremd = p => p.marks.filter(x => plain({ ...out, tables: { ...T, client_friends: [], client_blocks: [] } }).includes(x)), kenn = [...new Set(text.match(/\bd?\d{17,20}\b/g))].filter(x => !x.includes(A.did));
ok(!fremd(B).length && !fremd(Z).length && !fremd(W.C).length && !fremd(W.emder).length && !kenn.length, "nichts von anderen, keine fremde Discord-ID" + list([B, Z, W.C, W.emder].flatMap(fremd).concat(kenn)));
const geheim = [A.ses, A.tok, A.open, ...raw.prepare(`SELECT th FROM sessions UNION SELECT th FROM client_tokens UNION SELECT sh FROM client_links`).all().map(r => Object.values(r)[0])].filter(x => text.includes(x));
ok(!geheim.length, "keine Schlüssel, Codes oder Prüfwerte" + list(geheim));
ok((await get("?list=1", null)).s === 401 && (await get("", null)).s === 401 && (await get("?t=client_chat&a=0&b=9", null)).s === 401, "ohne Anmeldung gibt es nichts");
const bodos = (await get("?list=1", B)).j.files.map(f => f.name), gesperrt = [...bodos.map(f => `?f=${f}`), "?f=backups/", "?f=users/1", "?f=constructor/1", "?f=", "?t=client_cap_parts&a=0&b=99", "?t=constructor&a=0&b=99", "?t=", `?f=${out.files[0].name}&n=99`];
const offen = []; for (const q of gesperrt) if ((await get(q)).s !== 404) offen.push(q); ok(bodos.length === 4 && !offen.length, "Dateien anderer, unbekannte Namen und Stücke: 404" + list(offen));
ok(!(await get("?t=client_chat&a=0&b=999999", Z)).j.rows.some(r => plain(r).includes("Anna")) && plain((await get("?t=client_chat&a=0&b=999999")).j.rows) === plain(T.client_chat), "eine Seite zeigt immer nur die eigenen Zeilen, egal welche Nummern man angibt");

// ---------- in einer Antwort, so lädt es eine Seite von früher ----------
{ const r = await get(""), j = r.j; ok(r.s === 200 && /attachment; filename="fly-high-hub-account-/.test(r.h.get("content-disposition")) && plain(j.data) === plain(out.data) && plain(ruhig(j.tables)) === plain(T) && !j.pages && j.files.length === 4, "ohne Zusatz: dieselben Tabellen in einer Antwort"); }

// ---------- Fehler ----------
for (const [q, was] of [["?list=1", /client_chat/], ["", /client_chat/], ["?t=client_chat&a=0&b=9", /client_chat/], ["?f=" + out.files[0].name, /FROM backups/]]) { fail.on = was; const r = await get(q); fail.on = null; ok(r.s === 500 && r.j.error, `Datenbank gestört (${q || "alles"}): Fehler statt einer halben Datei`); }

// ---------- was eine Datei die Datenbank kostet, hat eine Grenze: am Tag höchstens 200.000 Zeilen für die Listen und 200.000 für die Teile ----------
{ const db = W.env.ACCOUNTS_DB, stand = () => one(`SELECT SUM(n) AS n FROM rate_limits WHERE who = ? AND k LIKE 'export%'`, B.uid)?.n || 0, neu = () => raw.exec(`DELETE FROM rate_limits WHERE k LIKE 'export%'`); let kostet = 0, dauert = 0;
  W.env.ACCOUNTS_DB = { prepare: q => db.prepare(q), batch: async l => (dauert && await new Promise(k => setTimeout(k, dauert)), await db.batch(l)).map((r, i) => ({ ...r, meta: { ...r.meta, rows_read: i ? 0 : kostet } })) };   // so viele Zeilen sieht sie jetzt für jede Abfrage an
  await get("?f=" + bodos[0], B); neu(); await get("?f=" + bodos[0], B); const klein = stand(); neu(); kostet = 6000; await get("?t=client_chat&a=0&b=9e15", B); const seite = stand();
  ok(klein === 100 && seite === 6000, `gezählt wird, was es wirklich gekostet hat, mindestens 100: ${klein}, ${seite}`);
  neu(); kostet = 0; await get("?list=1", B); const liste = stand(), spalten = raw.prepare(`SELECT COUNT(*) AS n FROM sqlite_master m JOIN pragma_table_info(m.name) WHERE m.type = 'table'`).get().n;
  ok(liste >= spalten && spalten > 300, `bei der Liste zählt auch, welche Tabellen und Spalten es gibt: ${liste}`);
  for (const [q, was] of [["?f=" + bodos[0], /FROM backups/], ["?list=1", /client_chat/]]) { neu(); fail.on = was; const r = await get(q, B); fail.on = null; ok(r.s === 500 && stand() < 1000, `die Datenbank fällt aus (${q.slice(0, 6)}): Das kostet nicht den Tag, gezählt sind ${stand()}`); }
  const teil = "?t=client_chat&a=0&b=9e15", oft = async q => { const s = []; while (s.length < 6) s.push((await get(q, B)).s); return s.join(); }; neu(); kostet = 70_000; const l = await oft("?list=1"), fertig = await get(teil, B), t = await oft(teil), zu = await get(teil, B);
  ok(l === "200,429,429,429,429,429" && fertig.s === 200, "eine teure Liste immer wieder: Für heute ist Schluss, aber was angefangen hat, wird noch fertig " + l);
  ok(t === "200,200,429,429,429,429" && zu.s === 429 && zu.j.error === "limit" && (await get("?list=1", Z)).s === 200, "ein teurer Teil immer wieder: Für heute ist Schluss, für andere nicht " + t);
  for (const [q, max] of [["?list=1", 3], [teil, 10]]) { neu(); kostet = 100; dauert = 60; const s = (await Promise.all(Array.from({ length: 30 }, () => get(q, B)))).map(r => r.s), gut = s.filter(x => x === 200).length; dauert = 0; ok(gut === max && s.filter(x => x === 429).length === 30 - max, `30 auf einmal (${q.slice(0, 6)}): Bis feststeht, was sie kosten, gehen ${gut}`); }
  W.env.ACCOUNTS_DB = db; neu(); }

// ---------- eine große Sicherung liegt auf mehreren Zeilen ----------
{ const daten = { "hfh:a": "x".repeat(2_500_000), "hfh:b": '😀ü"\\'.repeat(200_000) }, r = await call("/api/acct/backups", { who: Z, body: { label: "groß", data: daten } }), f = (await W.datei(Z)).out.files.filter(x => x.name === "backups/" + r.j.id);
  ok(r.s === 200 && n("backups", "label = 'groß'") > 2 && f.length === 1 && f[0].parts > 4 && plain(f[0].data) === plain(daten), `${n("backups", "label = 'groß'")} Zeilen, eine Datei aus ${f[0]?.parts} Stücken, Zeichen für Zeichen gleich`); }

// ---------- ein riesiges Konto ----------
raw.exec(`BEGIN; DELETE FROM items WHERE uid = '${A.uid}'`);
const item = raw.prepare(`INSERT INTO items (uid, k, v, rev, t) VALUES (?, ?, ?, 1, 1)`), chat = raw.prepare(`INSERT INTO client_chat (room, uid, at, body) VALUES ('main', ?, ?, ?)`), part = raw.prepare(`INSERT INTO client_cap_parts (cap_id, n, data) VALUES (?, ?, ?)`), viel = `"\\ü😀`.repeat(20);
for (let i = 0; i < 90; i++) item.run(A.uid, "hfh:g" + i, i + "x".repeat(99_990)); item.run(A.uid, "hfh:riese", "y".repeat(999_990)); for (let i = 0; i < 300; i++) item.run(A.uid, "hfh:k" + i, "z");
for (let i = 0; i < 9000; i++) chat.run(i % 3 ? A.uid : B.uid, i, viel + i);
const cap = one(`SELECT id FROM client_caps WHERE uid = ?`, A.uid).id; raw.prepare(`DELETE FROM client_cap_parts WHERE cap_id = ?`).run(cap);
const gross = JSON.stringify({ hfhcap: 1, msgs: "Q".repeat(7_900_000) }); for (let i = 0; i * 9e5 < gross.length; i++) part.run(cap, i, gross.slice(i * 9e5, (i + 1) * 9e5));
raw.prepare(`UPDATE backups SET data = ? WHERE uid = ?`).run(JSON.stringify({ a: "ß".repeat(1_400_000) }), A.uid); raw.prepare(`UPDATE com_posts SET snap = ? WHERE uid = ?`).run(new Uint8Array(1_400_000).fill(7), A.uid);
raw.exec("COMMIT");
const G = await W.datei(A);
ok(Object.keys(G.out.data).length === 391 && G.out.data["hfh:riese"].length === 999_990 && G.out.data["hfh:g89"].length === 99_992, "10 MB Hub-Daten kommen vollständig an");
ok(G.out.tables.client_chat.length === n("client_chat", "uid = ?", A.uid) && G.out.tables.client_chat.at(-1).body === viel + "8999" && plain(G.out.tables.st_ledger) === plain(T.st_ledger), "6000 Nachrichten auch, die kleinen Tabellen daneben genauso");
const D = f => G.out.files.find(x => x.name.startsWith(f)).data; ok(D("client_caps/").msgs.length === 7_900_000 && D("backups/").a.length === 1_400_000 && D("com_posts/").length === 1_400_000, "8 MB Mitschnitt, große Sicherung und großes mitgeschicktes Konto auch");
ok(G.m.max < 3e6 && G.m.queries <= 6, `${G.m.calls} Aufrufe, je höchstens ${(G.m.max / 1e6).toFixed(1)} MB und ${G.m.queries} Abfragen (kleines Konto: ${m.calls} Aufrufe, ${(m.max / 1e3).toFixed()} KB)`);
{ const x = await get("?list=1"); ok(x.b.length < 1.3e6 && x.j.pages.length > 20, `der Kopf bleibt klein: ${(x.b.length / 1e3).toFixed()} KB, ${x.j.pages.length} Seiten`); }
console.log(fails ? `${fails} FEHLER` : "alles ok"); process.exit(fails ? 1 : 0);
