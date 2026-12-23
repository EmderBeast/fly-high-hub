// Meldungen zur Schutz-Regel (functions/api/csp.js): beide Formate, nur gezählte Gruppen ohne persönliche Angaben, feste Grenzen.
//   node tools/client/csp-test.mjs
import { onRequest, group } from "../../functions/api/csp.js";
import { fakeD1, sha256 } from "./d1.mjs";
import { ADMIN_H } from "../../chat-api/people.js";
import { take } from "../../chat-api/limit.js";

let bad = 0;
const ok = (c, t) => { console.log((c ? "ok   " : "FAIL ") + t); if (!c) bad++; };
const { db, raw, fail } = fakeD1(), env = { ACCOUNTS_DB: db }, HOST = "https://fly-high-hub.pages.dev";
const call = async (body, { ip = "1.1.1.1", h = {}, method = "POST", e = env } = {}) => {
  const r = await onRequest({ env: e, request: new Request(HOST + "/api/csp", { method, headers: { "cf-connecting-ip": ip, "user-agent": "Geheimer Browser 1.0", ...h }, body: method === "POST" ? typeof body === "string" ? body : JSON.stringify(body) : undefined }) });
  return { s: r.status, t: await r.text() };
};
const old = (rule, blocked, doc = HOST + "/cc/") => ({ "csp-report": { "document-uri": doc, "effective-directive": rule, "violated-directive": rule, "blocked-uri": blocked, "original-policy": "x", referrer: "https://geheim.example/privat", "source-file": "https://geheim.example/a.js", "script-sample": "Geheimes" } });
const neu = (rule, blocked, doc = HOST + "/wiki/") => ({ type: "csp-violation", age: 5, url: doc, user_agent: "Geheimer Browser 1.0", body: { documentURL: doc, effectiveDirective: rule, blockedURL: blocked, disposition: "report", sample: "Geheimes", referrer: "https://geheim.example/privat", statusCode: 200 } });
const rows = () => { try { return raw.prepare(`SELECT day, rule, page, what, n FROM csp_reports ORDER BY rule, page, what`).all().map(r => ({ ...r })); } catch { return []; } };
const all = () => rows().map(r => `${r.rule} ${r.page} ${r.what} ${r.n}`).join(" | "), clear = () => { try { raw.exec(`DELETE FROM csp_reports; DELETE FROM rate_limits`); } catch {} };
const today = new Date().toISOString().slice(0, 10);

{ const a = await call(old("img-src", "https://bilder.example/pfad/name.png?wer=ich#x"), { h: { "content-type": "application/csp-report" } });
  ok(a.s === 204 && a.t === "" && all() === "img-src /cc/ https://bilder.example 1" && rows()[0].day === today, "report-uri: gezählt, von der Adresse bleibt der Rechnername: " + all());
  const b = await call([neu("script-src-elem", "https://x.example/a.js"), neu("script-src-elem", "https://x.example/b.js"), neu("connect-src", "wss://y.example:8443/z"), { type: "deprecation", body: {} }], { h: { "content-type": "application/reports+json" } });
  ok(b.s === 204 && all() === "connect-src /wiki/ wss://y.example:8443 1 | img-src /cc/ https://bilder.example 1 | script-src-elem /wiki/ https://x.example 2", "report-to: mehrere in einer Sendung, gleiche zusammengezählt: " + all()); }

{ clear(); const dump = () => raw.prepare(`SELECT name FROM sqlite_master WHERE type = 'table'`).all().map(t => JSON.stringify(raw.prepare(`SELECT * FROM "${t.name}"`).all())).join("\n");
  await call([neu("img-src", "https://a.example/geheim/wer.png?token=geheim", HOST + "/client/link/?code=GEHEIM-1#geheim"), neu("connect-src", "http://192.168.178.20:8080/geheim"), neu("connect-src", "http://localhost:9000/geheim"), neu("font-src", "data:font/woff2;base64,R0VIRUlN"), neu("worker-src", "blob:" + HOST + "/geheim")], { ip: "9.8.7.6" });
  ok(all() === "connect-src /wiki/ Adresse aus Zahlen 1 | connect-src /wiki/ eigenes Netz 1 | font-src /wiki/ data 1 | img-src /client/link/ https://a.example 1 | worker-src /wiki/ blob 1", "nur Seite und Herkunft: " + all());
  ok(!/geheim|9\.8\.7\.6|192\.168|token/i.test(dump()), "nirgends IP, Browser, Rest der Adresse, Quelltext oder Herkunftsseite"); }

{ clear(); const names = ["http://max-pc:3000/x", "http://max-pc.local/x", "http://Max-PC.Local./x", "http://fritz.box/", "http://nas.lan", "http://pi.home:81/", "http://a.b.home.arpa/", "http://x.internal/", "http://speedport.ip/", "http://localhost:1/", "http://hub.localhost/"];
  for (const [i, n] of names.entries()) await call(neu("connect-src", n), { ip: "1.1.3." + i });
  ok(all() === `connect-src /wiki/ eigenes Netz ${names.length}`, "Namen von Geräten im eigenen Netz werden nicht gespeichert: " + all()); }

{ clear(); const no = [old("img-src", "https://a.example/", "https://fremd.example/cc/"), old("img-src", "chrome-extension://abcdef/x.png"), old("img-src", "moz-extension://abc/x"), old("<b>böse</b>", "https://a.example/"), old("img-src", ""), old("img-src", "kein link"), neu("img-src", "https://a.example/", "nix"), null, 7, "x", {}, { "csp-report": 5 }, { type: "csp-violation" }];
  for (const [i, r] of no.entries()) await call(r, { ip: "1.1.2." + i });
  await call("{kaputt"); await call(""); await call("[" + " ".repeat(70000) + "]"); await call(old("img-src", "https://a.example/"), { h: { "content-length": "99999" } });
  ok(rows().length === 0 && raw.prepare(`SELECT COUNT(*) AS n FROM rate_limits`).get().n === 0, "fremde Seiten, Erweiterungen, Kaputtes und zu Großes: nichts gespeichert, zählt nicht");
  ok(group(old("img-src", "inline", HOST + `/a"><script>/b/c/d/e/f`), "fly-high-hub.pages.dev").page === "/a22script/b/c" || group(old("img-src", "inline", HOST + `/a"><script>/b/c/d/e/f`), "fly-high-hub.pages.dev").page.length < 30, "Seitenname nur mit einfachen Zeichen und höchstens drei Teilen: " + group(old("img-src", "inline", HOST + `/a"><script>/b/c/d/e/f`), "fly-high-hub.pages.dev").page);
  ok(group(old("img-src", HOST + "/x.png"), "fly-high-hub.pages.dev").what === "self" && group(old("script-src-attr", "inline"), "fly-high-hub.pages.dev").what === "inline", "eigene Seite und Wörter wie inline"); }

{ clear(); await Promise.all(Array.from({ length: 60 }, () => call(neu("img-src", "https://a.example/"), { ip: "5.5.5.5" })));
  ok(rows()[0].n === 30, "ein Anschluss: 60 Sendungen zugleich, 30 zählen (" + rows()[0].n + ")");
  await call(neu("img-src", "https://a.example/"), { ip: "5.5.5.6" }); ok(rows()[0].n === 31, "ein anderer Anschluss zählt weiter");
  raw.prepare(`UPDATE rate_limits SET n = 2000 WHERE who = 'all'`).run(); await call(neu("img-src", "https://a.example/"), { ip: "5.5.5.7" }); ok(rows()[0].n === 31, "nach 2.000 Sendungen am Tag ist für alle Schluss"); }

{ clear(); for (let i = 0; i < 12; i++) await call(Array.from({ length: 30 }, (_, j) => neu("img-src", `https://h${i}-${j}.example/`)), { ip: "6.6.6." + i });
  ok(rows().length === 200, "höchstens 20 Meldungen je Sendung und 200 Gruppen am Tag (" + rows().length + ")");
  await call(neu("img-src", "https://h0-0.example/"), { ip: "6.6.7.1" }); await call(neu("img-src", "https://neu.example/"), { ip: "6.6.7.2" });
  ok(rows().length === 200 && rows().find(r => r.what === "https://h0-0.example").n === 2, "bekannte Gruppen zählen weiter, neue nicht mehr");
  // Die Grenze mitten in einer Sendung: 195 sind da, es kommen 3 bekannte (eine doppelt) und 16 neue. Gezählt wird der Tag dabei einmal, nicht je Meldung
  clear(); for (let i = 0; i < 195; i++) raw.prepare(`INSERT INTO csp_reports VALUES (?, 'img-src', '/wiki/', ?, 1)`).run(today, `https://da${i}.example`);
  const sql = [], spy = { prepare: q => db.prepare(q), batch: l => { sql.push(...l.map(x => x.sql)); return db.batch(l); } };
  await call(["da1", "da1", "da2", "da3", ...Array.from({ length: 16 }, (_, i) => "neu" + i)].map(n => neu("img-src", `https://${n}.example/`)), { ip: "6.6.7.3", e: { ACCOUNTS_DB: spy } });
  const n = w => (rows().find(r => r.what === `https://${w}.example`) || { n: 0 }).n, fresh = rows().filter(r => r.what.startsWith("https://neu"));
  ok(rows().length === 200 && n("da1") === 3 && n("da2") === 2 && n("da3") === 2 && n("da4") === 1 && fresh.length === 5 && fresh.every(r => r.n === 1), `195 Gruppen, dann 3 bekannte und 16 neue: genau 200, die bekannten zählen mit (${rows().length}, ${n("da1")}, ${fresh.length} neue)`);
  ok(sql.filter(q => /COUNT\(\*\)/.test(q)).length === 1 && sql.length === 2, `eine Sendung mit 19 Gruppen zählt den Tag einmal (${sql.filter(q => /COUNT\(\*\)/.test(q)).length} mal, ${sql.length} Befehle)`);
  raw.prepare(`INSERT INTO csp_reports VALUES (?, 'img-src', '/wiki/', 'https://zuviel.example', 1)`).run(today); await call(neu("img-src", "https://noch.example/"), { ip: "6.6.7.4" });
  ok(rows().length === 201 && !n("noch"), "sind es schon mehr als erlaubt (Grenze später gesenkt), kommt auch keine neue dazu");
  // Die Frist gilt auch ohne neue Meldung: jeder Dienst mit einer Grenze löscht am ersten Aufruf des Tages mit
  const ago = n => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10), now = Date.now; clear();
  for (const n of [0, 28, 29]) raw.prepare(`INSERT INTO csp_reports VALUES (?, 'img-src', '/', 'https://alt.example', 1)`).run(ago(n));
  const left = async later => { Date.now = () => now() + later * 864e5; try { await take(db, "wer", "share", 5); } finally { Date.now = now; } return rows().map(r => r.day).sort().join(); };
  ok(await left(1) === [ago(28), today].join() && await left(29) === today && await left(30) === "", "nach 30 Tagen ist eine Gruppe weg, auch wenn keine neue Meldung kommt"); }

{ fail.on = /csp_reports/; const a = await call(neu("img-src", "https://a.example/"), { ip: "7.7.7.7" }); fail.on = null;
  ok(a.s === 204 && (await call(neu("img-src", "https://a.example/"), { e: {} })).s === 204, "Datenbank gestört oder nicht verbunden: der Browser bekommt trotzdem 204");
  raw.exec(`CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, name TEXT, avatar TEXT, created INTEGER); CREATE TABLE IF NOT EXISTS sessions (th TEXT PRIMARY KEY, uid TEXT, created INTEGER, expires INTEGER); CREATE TABLE IF NOT EXISTS client_people (uid TEXT PRIMARY KEY, ban INTEGER)`);
  raw.exec(`INSERT INTO users VALUES ('d1', 'Emder', '', 1), ('d2', 'Test', '', 1)`); for (const u of ["d1", "d2"]) raw.prepare(`INSERT INTO sessions VALUES (?, ?, 1, 9e15)`).run(await sha256(u.repeat(20)), u);
  const get = tok => call(null, { method: "GET", h: tok ? { cookie: "hfh_s=" + tok } : {} }); ADMIN_H.push(await sha256("d1"));
  const [none, other, me] = [await get(), await get("d2".repeat(20)), await get("d1".repeat(20))];
  ok(none.s === 403 && other.s === 403 && !/example/.test(none.t + other.t), "Übersicht: ohne Konto und mit fremdem Konto gesperrt");
  ok(me.s === 200 && JSON.parse(me.t).rows.length === 0, "Emder sieht die Übersicht, noch ohne Meldungen");
  const old5 = new Date(Date.now() - 5 * 864e5).toISOString().slice(0, 10), put = raw.prepare(`INSERT INTO csp_reports VALUES (?, 'img-src', ?, ?, ?)`);
  for (let d = 0; d < 4; d++) for (let i = 0; i < 200; i++) put.run(new Date(Date.now() - d * 864e5).toISOString().slice(0, 10), "/cc/", `https://h${d}-${i}.example`, 1);
  put.run(old5, "/wiki/", "https://oft.example", 40); put.run(today, "/wiki/", "https://oft.example", 2);
  const r = JSON.parse((await get("d1".repeat(20))).t); ok(r.groups === 801 && r.rows.length < 200 && r.rows[0].what === "https://oft.example" && r.rows[0].n === 42 && r.rows[0].last === today, "das Häufigste zuerst, über alle Tage zusammengezählt, auch bei 800 anderen Gruppen: " + JSON.stringify(r.rows[0]));
  ok((await call(null, { method: "PUT" })).s === 405, "andere Methoden: 405"); }

console.log(bad ? `\n${bad} Fehler` : "\nalles ok"); process.exitCode = bad ? 1 : 0;
