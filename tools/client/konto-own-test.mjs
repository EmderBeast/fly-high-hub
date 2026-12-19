// Test für GET /api/client/konto/own (eigenes Spielkonto mit Client-Token) ohne wrangler: D1-Nachbau auf node:sqlite.
// Aufruf: node tools/client/konto-own-test.mjs
import { DatabaseSync } from "node:sqlite";
import { onRequest } from "../../functions/api/client/[[path]].js";
const raw = new DatabaseSync(":memory:");
const stmt = (sql, args = []) => ({
  bind: (...a) => stmt(sql, a),
  first: async () => raw.prepare(sql).get(...args) ?? null,
  all: async () => ({ results: raw.prepare(sql).all(...args) }),
  run: async () => { const r = raw.prepare(sql).run(...args); return { meta: { changes: r.changes } }; }
});
const db = { prepare: sql => stmt(sql), batch: async list => { const out = []; for (const s of list) out.push(await s.run()); return out; } };
raw.exec(`CREATE TABLE users (id TEXT PRIMARY KEY, name TEXT, avatar TEXT)`);
const sha = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, "0")).join("");
const env = { ACCOUNTS_DB: db, DISCORD_CLIENT_ID: "x", DISCORD_CLIENT_SECRET: "x" };
const TOK = { a: "a".repeat(30), b: "b".repeat(30) };
let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
const call = async (who, path = "konto/own", body) => {
  const r = await onRequest({ env, request: new Request("https://x/api/client/" + path, {
    method: body ? "PUT" : "GET", headers: who ? { authorization: "Bearer " + TOK[who] } : {}, body: body ? JSON.stringify(body) : undefined }) });
  return { s: r.status, j: await r.json(), cc: r.headers.get("cache-control") };
};
ok((await call(null)).s === 401, "ohne Token abgelehnt");   // legt auch die Tabellen an
for (const u of ["a", "b"]) {
  raw.prepare(`INSERT INTO users VALUES (?, ?, '')`).run(u, "Nutzer " + u);
  raw.prepare(`INSERT INTO client_tokens (th, uid, seen) VALUES (?, ?, ?)`).run(await sha(TOK[u]), u, Date.now());
}
const leer = await call("a");
ok(leer.s === 200 && leer.j.caps.length === 0 && leer.j.app === null && leer.cc === "no-store", "nichts da, auch ohne Tabelle items: leer statt Fehler");

const cap = t => ({ hfhcap: 1, t, msgs: { "0901": "AAEC" } });
for (const [uid, t] of [["111", 1], ["111", 2], ["222", 3]]) ok((await call("a", "konto", { region: "gl", game_uid: uid, instance: "X", name: "Test", cap: cap(t) })).s === 200, `Mitschnitt ${uid}/${t} hochgeladen`);
const c = (await call("a")).j.caps;
ok(c.length === 2 && new Set(c.map(x => x.game_uid)).size === 2, "je Spieler-ID nur der neueste Mitschnitt");
const one = await call("a", "konto/own?id=" + c.find(x => x.game_uid === "111").id);
ok(one.s === 200 && one.j.t === 2 && one.j.msgs["0901"] === "AAEC", "der neueste Mitschnitt lässt sich holen");
ok((await call("b")).j.caps.length === 0, "fremdes Hub-Konto sieht keine Mitschnitte");
ok((await call("b", "konto/own?id=" + c[0].id)).s === 404, "fremder Mitschnitt auch mit bekannter Nummer nicht lesbar");
ok((await call(null, "konto/own?id=" + c[0].id)).s === 401, "Mitschnitt ohne Token abgelehnt");
ok((await call("a", "konto?id=" + c[0].id)).s === 401, "der alte Weg bleibt der Hub-Sitzung vorbehalten");

raw.exec(`CREATE TABLE items (uid TEXT NOT NULL, k TEXT NOT NULL, v TEXT, rev INTEGER NOT NULL, t INTEGER, PRIMARY KEY (uid, k))`);
const put = (u, k, v) => raw.prepare(`INSERT OR REPLACE INTO items VALUES (?, ?, ?, 1, 1)`).run(u, "hfh-cc-sim-v1:" + k, v);
const mine = { own: { chars: [1101], mems: { 211103: 2 }, game: 5000 }, roster: { 1101: { id: 1101, lv: 80, skill: { S1: 3, S2: 2, S3: 0, S4: 1 } } }, pots: { list: [1, 2, 3] } };
put("a", "profiles", JSON.stringify({ mine, friend: { own: { chars: [9] } } }));
put("a", "accounts", JSON.stringify({ cur: "a1", list: [{ id: "a1", name: "Haupt" }], data: {} }));
const app = (await call("a")).j.app;
ok(app && app.t === 5000 && app.name === "Haupt" && app.own.mems["211103"] === 2 && app.roster["1101"].skill.S1 === 3, "„Mein Account“ der Handy-App kommt mit");
ok(!("pots" in app) && !JSON.stringify(app).includes("friend"), "nur Karten und Memories, keine anderen Profile");
ok((await call("b")).j.app === null, "fremdes Hub-Konto bekommt es nicht");
put("a", "profiles", JSON.stringify({ mine: { own: { chars: [1101] }, roster: {} } }));
ok((await call("a")).j.app === null, "von Hand angekreuzte Karten zählen nicht als Konto aus dem Spiel");
put("a", "profiles", "{kaputt");
ok((await call("a")).s === 200 && (await call("a")).j.app === null, "kaputter Eintrag stört nicht");
console.log(fails ? `${fails} FEHLER` : "alles ok");
process.exit(fails ? 1 : 0);
