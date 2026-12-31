// Wie gut trafen die Simulator-Prognosen? (31.12.2026, Idee H10; Emder: „alle vier bauen“).
//
//   GET  /api/client/accuracy                        öffentlich: {min:{people, matches}, regions:{gl:{…}|null, jp:…}}
//   POST {region, sim, made, played, p10, mean, p90, score, mh}   eine Prognose, die VOR dem Match gespeichert war, und das Ergebnis
//        (nur mit Client-Token und nur, wenn der Spieler das Teilen im Client eingeschaltet hat)
//
// Nachrechnungen zählen nicht (made < played). Je Konto und Region gehen höchstens die neuesten PER Matches in die Zahl ein, damit
// niemand sie allein bestimmt. Ohne MIN_PEOPLE Konten und MIN_MATCHES Matches gibt es keine Zahl, auch keine Zwischenstände.
import { json, err, userOf, ensurePeople } from "../../../chat-api/people.js";
import { readJson, badBody } from "../../../chat-api/body.js";
import { take } from "../../../chat-api/limit.js";
import { memo } from "../../../chat-api/memo.js";
import { tables } from "../../../chat-api/once.js";

export const MIN_PEOPLE = 5, MIN_MATCHES = 30, PER = 20;
const REGIONS = ["gl", "jp"];
export const ensureAccuracy = tables([
  `CREATE TABLE IF NOT EXISTS client_forecasts (uid TEXT NOT NULL, mh TEXT NOT NULL, region TEXT NOT NULL, sim TEXT NOT NULL, made INTEGER, played INTEGER, p10 REAL, mean REAL, p90 REAL, score REAL, PRIMARY KEY (uid, mh))`,
  `CREATE INDEX IF NOT EXISTS client_forecasts_region ON client_forecasts(region, uid, played)`
]);

/** rows = [{uid, sim, p10, mean, p90, score}] → die öffentliche Zahl oder null. */
export function stats(rows) {
  const people = new Set(rows.map(r => r.uid)).size;
  if (people < MIN_PEOPLE || rows.length < MIN_MATCHES) return null;
  const off = rows.map(r => Math.abs(r.score - r.mean) / r.mean).sort((a, b) => a - b), mid = off.length >> 1;
  return { people, matches: rows.length, inside: Math.round(100 * rows.filter(r => r.score >= r.p10 && r.score <= r.p90).length / rows.length),
    typical: Math.round(1000 * (off.length % 2 ? off[mid] : (off[mid - 1] + off[mid]) / 2)) / 10,
    versions: new Set(rows.map(r => r.sim)).size };
}

const CACHE = memo(600e3);
async function summary(db) {
  return CACHE.get(db, "all", async () => {
    const regions = {};
    for (const region of REGIONS) {
      const rs = await db.prepare(`SELECT uid, sim, p10, mean, p90, score FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY uid ORDER BY played DESC) AS k FROM client_forecasts WHERE region = ?) WHERE k <= ${PER} LIMIT 20000`).bind(region).all();
      regions[region] = stats(rs.results || []);
    }
    return { min: { people: MIN_PEOPLE, matches: MIN_MATCHES, per: PER }, regions };
  });
}

export async function onRequest({ request: req, env }) {
  const db = env.ACCOUNTS_DB, now = Date.now(); if (!db || env.ACCURACY_OFF === "1") return err("off", 503);
  try {
    await ensureAccuracy(db);
    if (req.method === "GET") return json(await summary(db));
    if (req.method !== "POST") return err("method", 405);
    await ensurePeople(db);
    const u = await userOf(req, env); if (!u || !/^Bearer\s/.test(req.headers.get("authorization") || "")) return err("token", 401);
    if (u.ban) return err("banned", 403);
    let b; try { b = await readJson(req, 600); } catch (e) { return badBody(e); }
    const num = k => typeof b[k] === "number" && Number.isFinite(b[k]) && b[k] >= 0 && b[k] < 1e12;
    const s = t => t * 1000;
    if (!REGIONS.includes(b.region) || !/^[0-9a-f]{16,64}$/.test(b.mh) || !/^[\w.-]{1,24}$/.test(b.sim) || !["made", "played", "p10", "mean", "p90", "score"].every(num)) return err("bad_row");
    if (!(b.made < b.played && s(b.played) <= now + 36e5 && s(b.made) > now - 60 * 864e5 && b.mean > 0 && b.p10 <= b.mean && b.mean <= b.p90)) return err("bad_row");
    if (!await take(db, u.id, "p-forecast", 40, 864e5)) return err("limit", 429);
    await db.prepare(`INSERT OR IGNORE INTO client_forecasts (uid, mh, region, sim, made, played, p10, mean, p90, score) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(u.id, b.mh, b.region, b.sim, b.made, b.played, b.p10, b.mean, b.p90, b.score).run();
    return json({ ok: true });
  } catch (e) { console.log("accuracy:", String(e && e.message || e).slice(0, 200)); return err("server", 500); }
}
