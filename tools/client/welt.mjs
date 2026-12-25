// Kleine Welt für Dienst-Tests: Datenbank-Nachbau (d1.mjs), Konten mit Token und Sitzung und alle Dienste mit angelegten Tabellen.
//   const w = await welt({ users: 3 });                     w.uid[0] … w.uid[2] sind Hub-Konten (d<18 Ziffern>)
//   const r = await w.call("client/social", "", { as: 0, body: { op: "add", code } });   → {s, j, r, q}   q = Datenbank-Abfragen
//   stream: true   body ist ein ReadableStream (Inhalt ohne Längenangabe)
//   as: 0      Client-Token von Konto 0        web: 0   Hub-Sitzung von Konto 0 (Browser, eigene Seite)
//   bot: true  der Discord-Bot                 ip, h, method, env wie erwartet
//   ganz: true durch functions/api/_middleware.js, wie live, und was nebenher läuft, ist danach fertig
//   w.reset()  alles leer außer Konten, Token und Sitzungen; w.n("SELECT COUNT(*) AS n …"), w.all(sql, …)
import { readFileSync } from "node:fs";
import { fakeD1, sha256 } from "./d1.mjs";
import { forget } from "../../chat-api/memo.js";
import { onRequest as schutz } from "../../functions/api/_middleware.js";
const O = "https://x", KEY = "k".repeat(32);
const LIST = JSON.parse(readFileSync(new URL("../../client/tests/list.json", import.meta.url), "utf8"));
const FILES = { "client": "client/[[path]].js", "bot": "bot/[[path]].js", "com": "com/[[path]].js", "share": "share/[[path]].js", "cap": "cap/[[path]].js", "stats": "stats/[[path]].js", "acct": "acct/[[path]].js" };
const load = new Map();
/** Den Dienst laden. n = weitere Instanz: eigener Speicher, wie auf einem anderen Rechner von Cloudflare. */
export const service = (name, n = 0) => {
  const f = (FILES[name] || name + ".js").replace(/[[\]]/g, encodeURIComponent), url = new URL("../../functions/api/" + f + (n ? "?i=" + n : ""), import.meta.url).href;
  if (!load.has(url)) load.set(url, import(url)); return load.get(url);
};
export async function welt({ slow = true, users = 4, env: extra = {}, list = LIST } = {}) {
  const f = fakeD1({ slow: false }), { raw, count } = f;
  const env = { ACCOUNTS_DB: f.db, DISCORD_CLIENT_ID: "42", DISCORD_CLIENT_SECRET: "x", HFH_BOT_KEY: KEY, ANTHROPIC_API_KEY: "test", HELP_STABLE: "1.2.60",
    ASSETS: { fetch: async () => Response.json(list) }, ...extra };
  const w = { ...f, env, uid: [], tok: [], ses: [], list };
  w.call = async (name, query = "", { as, web, bot, method, body, stream, h = {}, ip = "9.9.9.9", i = 0, e = env, ganz } = {}) => {
    const [svc, path = ""] = name.split(":"), u = new URL(`${O}/api/${svc}${path ? "/" + path : ""}${query}`), m = await service(svc, i), n0 = count.n;
    const headers = { "cf-connecting-ip": ip, ...(as != null ? { authorization: "Bearer " + w.tok[as] } : web != null ? { cookie: "hfh_s=" + w.ses[web], origin: O } : bot ? { authorization: "Bearer " + KEY } : {}), ...h };
    const raw = body == null || stream || typeof body === "string" || body instanceof Uint8Array, request = new Request(u, { method: method || (body == null ? "GET" : "POST"), headers, body: raw ? body : JSON.stringify(body), ...(stream ? { duplex: "half" } : {}) });
    // Was ein Dienst erst nach der Antwort tut (waitUntil), gibt es nur mit ganz, und dann wird es abgewartet. Sonst liefe es mitten in einer späteren Anfrage
    // und würde bei ihr mitgezählt: Nach dem Löschen eines Kontos räumt der Hub 25 Sekunden später noch einmal auf (24.12.2026, menge-test bei GitHub)
    const jobs = [], ctx = { env: e, request, params: { path: path ? path.split("/") : [] }, ...(ganz ? { waitUntil: p => { jobs.push(p); } } : {}) }, run = () => (m.onRequest || m.onRequestPost)(ctx);
    let r; try { r = await (ganz ? schutz({ ...ctx, next: run }) : run()); if (ganz) await Promise.all(jobs); } catch (x) { return { s: "geworfen", j: { error: String(x && x.message) }, q: count.n - n0 }; }
    const json = r.status !== 304 && (r.headers.get("content-type") || "").startsWith("application/json");
    return { s: r.status, r, j: json ? await r.json() : null, q: count.n - n0 };
  };
  w.n = (sql, ...a) => { const r = raw.prepare(sql).get(...a); return r ? Object.values(r)[0] : null; };
  w.all = (sql, ...a) => raw.prepare(sql).all(...a);
  const KEEP = new Set(["users", "sessions", "client_tokens"]);
  w.reset = () => { forget(); for (const { name } of w.all(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`)) if (!KEEP.has(name)) raw.exec(`DELETE FROM "${name}"`); };
  // Stand merken und beliebig oft wiederherstellen (samt der laufenden Nummern)
  let snap = [];
  w.snap = () => { snap = w.all(`SELECT name, sql FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`).map(({ name, sql }) => ({ name, rows: w.all(`SELECT ${/WITHOUT ROWID/i.test(sql) ? "" : "rowid AS rowid, "}* FROM "${name}"`) })); };
  w.back = () => { forget(); raw.exec("BEGIN"); for (const { name, rows } of snap) { raw.exec(`DELETE FROM "${name}"`); if (rows.length) { const k = Object.keys(rows[0]), q = raw.prepare(`INSERT INTO "${name}" (${k.map(x => `"${x}"`).join(",")}) VALUES (${k.map(() => "?").join(",")})`); for (const r of rows) q.run(...Object.values(r)); } } raw.exec("COMMIT"); };
  // Tabellen aller Dienste anlegen
  const quiet = console.log; console.log = () => {};
  await w.call("acct:me"); await w.call("client:status"); await w.call("bot:me"); await w.call("com:posts"); await w.call("share:aaaaaaa"); await w.call("cap:me"); await w.call("stats:hit", "", { body: { p: "cc" }, h: { origin: "http://localhost", "user-agent": "Mozilla/5.0" } });
  for (const x of ["social", "help", "simdata", "tests", "seen", "board", "remind", "feedback", "youtube", "people", "duel", "chat", "wars"]) await w.call("client/" + x, x === "tests" ? "?summary=1" : "");
  await w.call("client/seen", "", { body: { hfhseen: 1 } });
  console.log = quiet;
  for (let i = 0; i < users; i++) {
    const uid = "d" + (10n ** 17n + BigInt(i)), t = `t${i}-`.padEnd(30, "t"), s = `s${i}-`.padEnd(40, "s"); w.uid.push(uid); w.tok.push(t); w.ses.push(s);
    raw.prepare(`INSERT INTO users (id, name, avatar, created, seen) VALUES (?, ?, ?, 1, 1)`).run(uid, "Spieler " + i, uid.slice(1) + "/" + String(i).repeat(32).slice(0, 32));   // Bild wie von Discord: ID/Kennung
    raw.prepare(`INSERT INTO client_tokens (th, uid, created, seen, label) VALUES (?, ?, 1, ?, 'x')`).run(await sha256(t), uid, Date.now());
    raw.prepare(`INSERT INTO sessions (th, uid, created, expires) VALUES (?, ?, 1, ?)`).run(await sha256(s), uid, Date.now() + 180 * 864e5);
  }
  w.reset(); f.slow(slow); count.n = 0;
  return w;
}
export const rounds = async (n, f) => { const out = []; for (let i = 0; i < n; i++) out.push(await f(i)); return out; };
export const many = (n, f) => Promise.all(Array.from({ length: n }, (_, i) => f(i)));
