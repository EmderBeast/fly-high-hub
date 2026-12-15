// Test für functions/api/client/feedback.js ohne wrangler (node:sqlite statt D1). Aufruf: node tools/client/feedback-test.mjs
import { DatabaseSync } from "node:sqlite";
import { onRequest } from "../../functions/api/client/feedback.js";
const raw = new DatabaseSync(":memory:");
const stmt = (sql, args = []) => ({
  bind: (...a) => stmt(sql, a),
  first: async () => raw.prepare(sql).get(...args) ?? null,
  all: async () => ({ results: raw.prepare(sql).all(...args) }),
  run: async () => { const r = raw.prepare(sql).run(...args); return { meta: { changes: r.changes, last_row_id: Number(r.lastInsertRowid) } }; }
});
const db = { prepare: (sql) => stmt(sql), batch: async (list) => { const out = []; for (const s of list) out.push(await s.run()); return out; } };
raw.exec(`CREATE TABLE users (id TEXT PRIMARY KEY, name TEXT, avatar TEXT); CREATE TABLE client_tokens (id INTEGER PRIMARY KEY, th TEXT, uid TEXT, seen INTEGER);
  CREATE TABLE sessions (th TEXT PRIMARY KEY, uid TEXT, expires INTEGER)`);
const sha = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, "0")).join("");
const TOK = { boss: "b".repeat(30), u: "u".repeat(30) };
for (const [k, id, n] of [["boss", "dBOSS", "Emder"], ["u", "dUSER", "Spieler U"]]) {
  raw.prepare(`INSERT INTO users VALUES (?, ?, '')`).run(id, n);
  raw.prepare(`INSERT INTO client_tokens (th, uid, seen) VALUES (?, ?, 0)`).run(await sha(TOK[k]), id);
}
raw.prepare(`INSERT INTO sessions VALUES (?, 'dBOSS', ?)`).run(await sha("s".repeat(40)), Date.now() + 1e6);
const env = { ACCOUNTS_DB: db, CLIENT_ADMINS: "dBOSS" };
let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
const call = async (who, body, q = "", ip = "1.2.3.4") => {
  const headers = { "cf-connecting-ip": ip };
  if (who === "cookie") headers.cookie = "hfh_s=" + "s".repeat(40); else if (who) headers.authorization = "Bearer " + TOK[who];
  const r = await onRequest({ env, request: new Request("https://x/api/client/feedback" + q, { method: body ? "POST" : "GET", headers, body: body ? JSON.stringify(body) : undefined }) });
  return { s: r.status, j: await r.json() };
};
ok((await call(null, { text: "Mehr HUD-Farben bitte", kind: "idea", page: "hud", version: "1.0.0" })).s === 200, "ohne Anmeldung senden");
ok((await call("u", { text: "Absturz beim Clip, Mail max@test.de Tel 0151 2345 6789", kind: "bug" })).s === 200, "mit Token senden");
ok((await call(null, { text: "hi" })).s === 400, "zu kurz abgelehnt");
ok((await call(null)).s === 403 && (await call("u")).s === 403, "Liste nur für Emder");
ok((await call("u", null, "?who=1")).j.admin === false && (await call("boss", null, "?who=1")).j.admin === true, "who: admin nur Emder");
const L = (await call("boss")).j;
ok(L.items.length === 2 && L.counts.new === 2, "Emder sieht beide (Token)");
ok((await call("cookie")).j.items.length === 2, "Emder sieht beide (Hub-Sitzung)");
const bug = L.items.find(x => x.kind === "bug");
ok(bug.name === "Spieler U" && !/max@test|2345/.test(bug.text) && /\[email\]/.test(bug.text), "Name dabei, E-Mail/Nummer unkenntlich: " + bug.text);
ok(!("src" in bug) && !("uid" in bug), "keine Kennungen in der Liste");
ok((await call("boss", { op: "status", id: bug.id, status: "done", note: "drin in 1.0.1" })).s === 200, "Status setzen");
const mine = (await call("u", null, "?mine=1")).j.items;
ok(mine.length === 1 && mine[0].status === "done" && mine[0].note === "drin in 1.0.1", "Nutzer sieht Status seines Vorschlags");
ok((await call("u", { op: "status", id: bug.id, status: "new" })).s === 403, "Nutzer darf Status nicht ändern");
ok((await call("boss", null, "?status=done")).j.items.length === 1, "Filter nach Status");
ok((await call("u", { text: "Absturz beim Clip, Mail max@test.de Tel 0151 2345 6789", kind: "bug" })).j.dup === true, "doppelter Text nicht doppelt");
for (let i = 0; i < 5; i++) await call(null, { text: "Idee Nummer " + i }, "", "9.9.9.9");
ok((await call(null, { text: "Idee zu viel" }, "", "9.9.9.9")).s === 429, "ohne Anmeldung höchstens 5 am Tag");
ok((await call(null, { text: "andere IP geht" }, "", "8.8.8.8")).s === 200, "andere IP eigener Zähler");
ok((await call("boss", { op: "delete", id: bug.id })).s === 200 && (await call("u", null, "?mine=1")).j.items.length === 0, "löschen");
console.log(fails ? `${fails} FEHLER` : "alles ok");
process.exit(fails ? 1 : 0);
