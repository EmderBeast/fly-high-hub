// Test für functions/api/client/youtube.js ohne wrangler (D1-Nachbau auf node:sqlite).
// Aufruf: node tools/client/youtube-test.mjs
import { DatabaseSync } from "node:sqlite";
import { onRequest } from "../../functions/api/client/youtube.js";
const KEY = "nur-fuer-diesen-test-0123456789";
const raw = new DatabaseSync(":memory:");
const stmt = (sql, args = []) => ({
  bind: (...a) => stmt(sql, a),
  first: async () => raw.prepare(sql).get(...args) ?? null,
  run: async () => { raw.prepare(sql).run(...args); return {}; }
});
const env = { ACCOUNTS_DB: { prepare: s => stmt(s) }, HFH_BOT_KEY: KEY };
let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
const call = async (method, body, key) => {
  const r = await onRequest({ env, request: new Request("https://x/api/client/youtube", { method, headers: key ? { authorization: "Bearer " + key } : {}, body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body) }) });
  return { s: r.status, j: await r.json() };
};
const now = Date.now(), v = (id, t, x = {}) => ({ id, title: "Title " + id, ch: "Scorpion", lang: "en", t, ...x });
const A = "aaaaaaaaaaa", B = "bbbbbbbbbbb", C = "ccccccccccc";
ok((await call("GET")).j.videos.length === 0, "leer, solange der Bot nichts gemeldet hat");
ok((await call("PUT", { videos: [], live: [] })).s === 401, "ohne Schlüssel abgelehnt");
ok((await call("PUT", { videos: [], live: [] }, "falsch")).s === 401, "falscher Schlüssel abgelehnt");
ok((await call("PUT", "{", KEY)).s === 400, "kaputtes JSON");
ok((await call("PUT", { videos: [] }, KEY)).s === 400, "live fehlt");
ok((await call("PUT", "x".repeat(70000), KEY)).s === 413, "zu groß");
ok((await call("POST", {}, KEY)).s === 405, "nur GET und PUT");
const r = await call("PUT", { videos: [v(A, now - 9e6), v(B, now - 1e6), v(B, now), v("kurz", now), v("<script>aaa", now), v(C, now, { title: "" }), null], live: [v(C, now + 9e9, { lang: "xxx" })] }, KEY);
ok(r.j.videos === 2 && r.j.live === 1, "ungültige und doppelte Einträge fallen weg");
let g = (await call("GET")).j;
ok(g.videos.map(x => x.id).join() === [B, A].join(), "neueste zuerst");
ok(g.live[0].id === C && g.live[0].t <= Date.now() && g.live[0].lang === "en", "live, Zeit nie in der Zukunft, unbekannte Sprache = en");
raw.exec(`UPDATE client_youtube SET t = t - ${16 * 60e3}`);
g = (await call("GET")).j;
ok(g.live.length === 0 && g.videos.length === 2, "Bot 16 Minuten stumm: niemand mehr live, Videos bleiben");
await call("PUT", { videos: [v(A, now)], live: [] }, KEY);
g = (await call("GET")).j;
ok(g.videos.length === 1 && raw.prepare("SELECT COUNT(*) AS n FROM client_youtube").get().n === 1, "neuer Stand ersetzt den alten");
console.log(fails ? fails + " Fehler" : "alles ok"); process.exit(fails ? 1 : 0);
