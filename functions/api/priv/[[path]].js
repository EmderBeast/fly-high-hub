// Private Extrafigur der Hilfe-Figur (hub/helper-own.js), nur für das Konto von Emder (31.12.2026).
// Ihre Bilder liegen NUR in der Datenbank (D1, Tabelle priv_files): nicht im Repo, unter keiner offenen Adresse, nie im Offline-Speicher.
// Wer nicht mit diesem Konto angemeldet ist, bekommt auf jede Frage dieselbe 404, als gäbe es den Dienst nicht.
//   GET  /api/priv                 → {looks:[{id, …look.json}]}
//   GET  /api/priv/<look>/<datei>  → die Datei
//   POST /api/priv/<look>/<datei>  → speichern (Körper = die Datei). Ein neuer Look ist einfach ein neuer Ordner mit look.json und den Streifen
import { sessionUid, sha256, fromHere, ADMIN_H } from "../../../chat-api/token.js";
import { readBytes, badBody } from "../../../chat-api/body.js";
import { tables } from "../../../chat-api/once.js";

const MAX = 1_500_000;   // eine Zeile in D1 fasst 2 MB
const TYPE = { webp: "image/webp", png: "image/png", json: "application/json; charset=utf-8" };
const ensure = tables([`CREATE TABLE IF NOT EXISTS priv_files (name TEXT PRIMARY KEY, data BLOB NOT NULL, t INTEGER NOT NULL)`]);
const HEAD = { "cache-control": "private, no-store", vary: "Cookie" };
const gone = () => new Response('{"error":"not_found"}', { status: 404, headers: { ...HEAD, "content-type": TYPE.json } });
const json = d => new Response(JSON.stringify(d), { headers: { ...HEAD, "content-type": TYPE.json } });

export async function onRequest({ request, env }) {
  const db = env.ACCOUNTS_DB; if (!db) return gone();
  const uid = await sessionUid(request, db);
  if (!uid || !ADMIN_H.includes(await sha256(uid))) return gone();   // fest nur dieses eine Konto, keine weiteren Verwalter aus den Einstellungen
  const path = new URL(request.url).pathname.replace(/^\/api\/priv\/?/, ""), m = /^([a-z0-9-]{1,30})\/([a-z0-9-]{1,20})\.(webp|png|json)$/.exec(path);
  if (path && !m) return gone();
  await ensure(db);
  if (request.method === "GET") {
    if (!path) {
      const { results } = await db.prepare(`SELECT name, data FROM priv_files WHERE name LIKE '%/look.json' ORDER BY name LIMIT 40`).all();
      const looks = [];
      for (const r of results) try { looks.push({ ...JSON.parse(new TextDecoder().decode(new Uint8Array(r.data))), id: r.name.split("/")[0] }); } catch (e) { /* kaputte Datei überspringen */ }
      return json({ looks });
    }
    const row = await db.prepare(`SELECT data FROM priv_files WHERE name = ?`).bind(path).first();
    return row ? new Response(new Uint8Array(row.data), { headers: { ...HEAD, "content-type": TYPE[m[3]] } }) : gone();
  }
  if (request.method !== "POST" || !path || !fromHere(request)) return gone();
  let data; try { data = await readBytes(request, MAX); } catch (e) { return badBody(e); }
  await db.prepare(`INSERT INTO priv_files (name, data, t) VALUES (?1, ?2, ?3) ON CONFLICT(name) DO UPDATE SET data = ?2, t = ?3`).bind(path, data, Date.now()).run();
  return json({ ok: true });
}
