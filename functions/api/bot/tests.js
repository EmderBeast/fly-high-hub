import {recordRoles} from "../../../chat-api/video-access.js";
import {discordAccess} from "../../../chat-api/access-rules.js";
// Testliste und Belohnungen für Mitschnitte, Teil für den Discord-Bot (17.12.2026). Erklärung und Tabellen: ../client/tests.js.
// Der Bot prüft die Uploads selbst (client/tests/scan.cjs läuft bei ihm, hier wäre es zu viel Rechenzeit) und meldet das Ergebnis.
// Nur der Bot (wie /api/bot: Authorization: Bot <Discord-Bot-Token> oder Bearer <HFH_BOT_KEY>):
//   GET  /api/bot/tests?op=queue                      → {items:[{id, t, kind, again?}]}  Uploads, die noch nicht geprüft sind (älter als 90 s),
//                                                       und solche, deren Server erst nachträglich benannt wurde (again)
//                                                       Höchstens 15, der älteste zuerst. Was schon oft vergeblich darin stand, kommt seltener und zuletzt
//   GET  /api/bot/tests?op=file&id=N                  → die anonymisierte .jsonl.gz
//   POST /api/bot/tests {op:"result", id, scan}       → Ergebnis des Prüfers; zählt die Einträge und schreibt Punkte gut
//                                                       → {ok, srv, discord, credited:[{k, name, pts, first}], why}
//                                                       Seit 20.12.2026 stellt das nur zurück (held = Zahl der wartenden Belege), siehe
//                                                       st_proofs in ../client/tests.js; gezählt wird erst mit "decide"
//   POST /api/bot/tests {op:"decide", id, by, rows:[{k, st:"y"|"n", why}]}  passt / passt nicht → {yes, no, left, credited, discord}
//                                                       st "u" = unklar: wartet weiter, mit why und lines (Auszug) auf /client/review/
//   GET  /api/bot/tests?op=pending[&limit=N][&all=1]  → {items:[{id, t, kind, srv, keys}]}  Matches mit Belegen, die der Prüfer noch
//                                                       nicht gesehen hat (all=1: auch die unklaren; every=1&since=N: alle, seitenweise)
//   (decide mit by "recheck": ein "passt" gilt auch für Belege, die der Prüfer früher abgelehnt hat, nie für Emders Ablehnungen)
//   GET  /api/bot/tests?op=scans&since=N              → {items:[{id, srv}]}  alle gelesenen Uploads, seitenweise (zum Neulesen)
//   POST /api/bot/tests {op:"rescan", id, scan}       → fehlende Belege eines alten Uploads nachtragen (../client/tests.js rescan)
//   POST /api/bot/tests {op:"checks", data}           → Gesamtstand je Test für die Herkunft-Seite (wie HFH_CHK)
//   POST /api/bot/tests {op:"checks-preview", data}   → {ok, credits, pts, tests:[{srv, k}]}: was "checks" damit an Punkten zurücknähme, ändert nichts
//   POST /api/bot/tests {op:"correct", rows:[{id, k}], why, apply:true}  angenommene Belege berichtigen, Punkte bleiben → {ok, changed, rows: Stand davor};
//                                                       ohne apply nur zeigen; 409, wenn einer davon weder auf "passt" steht noch mitzählt
//   GET  /api/bot/tests?op=user&discord=ID            → Stand einer Person (Punkte, Rang, Client-Status, letzte Matches mit Grund)
//   GET  /api/bot/tests?op=board[&since=ms][&limit=N] → {rows:[{discord, pts, n, firsts}]}
//   GET  /api/bot/tests?op=notes                      → {items:[{id, text, users}]}  Meldungen für #help-the-sim (Punkteabzug)
//   POST /api/bot/tests {op:"noted", id}              → gepostet
//   POST /api/bot/tests {op:"grant", discord, pts, note, k?, srv?}   Punkte von Hand (der Bot lässt das nur Emder auslösen); ein Testkürzel in note gilt wie k
import { isBot } from "../../../chat-api/bot.js";
import { isAdmin, noTable } from "../../../chat-api/token.js";
import { memo } from "../../../chat-api/memo.js";
import { readJson, badBody } from "../../../chat-api/body.js";
import { ensure, json, err, loadList, applyScan, decide, diag, topList, change, verifyOn, revoke, revokePreview, rescan, correct } from "../client/tests.js";

const validDiscord = s => typeof s === "string" && /^\d{15,21}$/.test(s);
const discordOf = uid => (/^d\d{15,21}$/.test(uid || "") ? uid.slice(1) : null);
const DAY = 864e5, LATE = memo(600e3);

// Meldet der Bot zu einem Match nichts (die Datei kommt nicht an, der Prüfer bricht ab), läge es für immer vorn und hielte die anderen und das
// Lesezeichen auf. Darum zählt st_tries mit, was nach zehn Minuten noch offen ist: n = so oft vorgelegt, got = der Bot hat seitdem die Datei geholt,
// bad = so oft hat er sie geholt und danach andere geprüft, dieses aber nicht. Ab MIX kommt es nach den anderen, in zufälliger Reihenfolge: bricht der Bot an einem ab, sind so auch die übrigen
// einmal davor. Ab TRIES kommt es nur noch alle PAUSE dran, nach GIVE_UP gilt es als unlesbar. Prüft der Bot gerade gar nichts, steigt bad nicht
const SHOW = 15, WINDOW = 40, OLD = 600e3, MIX = 3, TRIES = 10, PAUSE = 1800e3, GIVE_UP = 48, AGAIN = `x.srv = '' AND x.err = '' AND s.srv != ''`;

// Uploads, die noch nicht geprüft sind, der älteste zuerst. Der Bot fragt jede Minute: damit nicht jedes Mal alle Matches durchgesehen werden,
// steht in st_marks, bis zu welcher Nummer alles geprüft ist oder in st_tries wartet. Einmal am Tag geht es ganz von vorn los (falls jemand
// Prüfungen zurückgesetzt hat).
async function unchecked(db, now) {
  const mark = await db.prepare(`SELECT n, t FROM st_marks WHERE k = 'queue'`).first(), all = !mark || Math.abs(now - mark.t) > DAY, from = all ? 0 : mark.n;
  const [open, top, held] = (await db.batch([
    db.prepare(`SELECT s.id, s.t, s.kind, y.n FROM client_simdata s LEFT JOIN st_scans x ON x.sid = s.id LEFT JOIN st_tries y ON y.sid = s.id
      WHERE s.id > ? AND x.sid IS NULL ORDER BY s.id LIMIT ${WINDOW}`).bind(from),
    db.prepare(`SELECT MAX(id) AS n FROM client_simdata`),
    db.prepare(`SELECT s.id, s.t, s.kind, x.sid IS NOT NULL AS again, y.bad FROM st_tries y CROSS JOIN client_simdata s ON s.id = y.sid LEFT JOIN st_scans x ON x.sid = y.sid
      WHERE y.n >= ${TRIES} AND y.t < ? AND (x.sid IS NULL OR ${AGAIN}) ORDER BY random() LIMIT ${SHOW}`).bind(now - PAUSE)])).map(r => r.results || []);
  const next = open.filter(r => !(r.n >= TRIES)), done = next.length ? next[0].id - 1 : open.length < WINDOW ? top[0].n || 0 : open[WINDOW - 1].id;
  if (all || done >= from + 20) await db.prepare(`INSERT INTO st_marks (k, n, t) VALUES ('queue', ?1, ?2) ON CONFLICT(k) DO UPDATE SET n = excluded.n, t = CASE WHEN ?3 THEN excluded.t ELSE t END`).bind(done, now, all ? 1 : 0).run()
    .catch(e => console.log("bot/tests: Lesezeichen " + (e && e.message)));   // ohne Lesezeichen liest der nächste Aufruf nur mehr
  const sort = new Map(next.map(r => [r, r.n >= MIX ? 1 + Math.random() : 0]));
  return { open: next.filter(r => r.t < now - 90e3).sort((a, b) => sort.get(a) - sort.get(b)), held };
}

async function queue(db, L, verify) {
  const now = Date.now(), none = e => { if (/no such (table|column)/i.test(String(e && e.message))) return {}; throw e; };   // noch nie ein Match hochgeladen
  const { open = [], held = [] } = await unchecked(db, now).catch(none), room = SHOW - Math.min(held.length, 5);
  // Server erst später benannt (Spalte srv aus /api/client/seen nachgetragen): noch einmal vorlegen, dann zählt das Match. Gibt es keine,
  // wird erst nach 10 Minuten wieder nachgesehen: dafür müssen alle Matches ohne Server gelesen werden
  if (open.length < room) {
    const late = await LATE.get(db, "late", async () => (await db.prepare(`SELECT s.id, s.t, s.kind, 1 AS again FROM st_scans x CROSS JOIN client_simdata s ON s.id = x.sid
      LEFT JOIN st_tries y ON y.sid = x.sid WHERE ${AGAIN} AND COALESCE(y.n, 0) < ${TRIES} ORDER BY x.sid LIMIT ${SHOW}`).all().catch(none)).results || []);
    if (late.length) LATE.drop("late");
    open.push(...late);
  }
  // Ein aussichtsloses je Aufruf abschließen: So sieht der Spieler, dass es nicht lesbar war. War es schon gelesen, fehlte nur der Server, und es zählt
  const lost = held.find(r => r.bad >= GIVE_UP);
  if (lost) await applyScan(db, L, lost.id, { ok: false, error: "no_result" }, verify).catch(e => console.log("bot/tests: Abschluss " + (e && e.message)));
  const items = [...open.slice(0, room), ...held.filter(r => r !== lost)].slice(0, SHOW), old = items.filter(r => r.t < now - OLD).map(r => r.id);
  if (old.length) await db.prepare(`INSERT INTO st_tries (sid, n, bad, t) SELECT value, 1, 0, ?2 FROM json_each(?1) WHERE true ON CONFLICT(sid) DO UPDATE
    SET n = n + 1, bad = bad + (got AND COALESCE(t < (SELECT x.t FROM st_scans x ORDER BY x.sid DESC LIMIT 1), 0)), got = 0, t = excluded.t WHERE t < excluded.t - 45000`).bind(JSON.stringify(old), now).run()
    .catch(e => console.log("bot/tests: Versuche " + (e && e.message)));   // nicht mitgezählt: die Liste stimmt trotzdem
  return items.map(r => ({ id: r.id, t: r.t, kind: r.kind, ...(r.again ? { again: 1 } : {}) }));
}

async function file(db, id) {
  const c = await db.prepare(`SELECT id FROM client_simdata WHERE id = ?`).bind(id).first();
  if (!c) return err("not_found", 404);
  const rs = await db.prepare(`SELECT data FROM client_simdata_parts WHERE id = ? ORDER BY n`).bind(id).all();
  if (!(rs.results || []).length) return err("moved", 410);   // ausgelagert: der Eintrag bleibt, die Daten nicht. Leer geschickt gälte das Match als kaputt
  await db.prepare(`UPDATE st_tries SET got = 1 WHERE sid = ?`).bind(id).run().catch(e => console.log("bot/tests: geholt " + (e && e.message)));   // die Datei kommt trotzdem
  const chunks = (rs.results || []).map(x => new Uint8Array(x.data));
  const out = new Uint8Array(chunks.reduce((a, b) => a + b.length, 0));
  let p = 0; for (const ch of chunks) { out.set(ch, p); p += ch.length; }
  return new Response(out, { headers: { "content-type": "application/gzip", "cache-control": "no-store" } });
}

// Read only. Match-level claim reasons can reflect a different test, so keep them
// separate from the per-proof ownership and the actual ledger entry.
async function creditAudit(db, b) {
  if (!Array.isArray(b.ids) || !b.ids.length || b.ids.length > 50 ||
      !b.ids.every(id => Number.isSafeInteger(id) && id > 0) ||
      typeof b.by !== "string" || !/^(?:check|checker|v:[0-9a-f]{16})$/.test(b.by)) return err("audit");
  const rs = await db.prepare(`SELECT p.sid, p.own, p.cnt, u.mh IS NOT NULL AS upload,
      c.uid IS NOT NULL AS claimed, c.why, l.pts, l.mh = u.mh AS same_match
    FROM st_proofs p LEFT JOIN client_simdata u ON u.id = p.sid
    LEFT JOIN st_claims c ON c.mh = u.mh
    LEFT JOIN st_ledger l ON l.uid = c.uid AND l.srv = p.srv AND l.k = p.k AND l.src = 'auto'
    WHERE p.sid IN (SELECT value FROM json_each(?)) AND p.st = 'y' AND p.by = ?`)
    .bind(JSON.stringify(b.ids), b.by).all();
  const rows = rs.results || [];
  const out = { matches: new Set(rows.map(r => r.sid)).size, accepted: rows.length, paid: 0, points: 0,
    otherMatchPaid: 0, noClaim: 0, otherTeam: 0, missingUpload: 0, notCounted: 0, needsReview: 0, claimReasons: {} };
  for (const r of rows) {
    if (r.cnt !== 1) out.notCounted++;
    if (!r.upload) out.missingUpload++;
    else if (!r.claimed) out.noClaim++;
    else if (r.same_match) { out.paid++; out.points += r.pts; }
    else if (r.own === 0) out.otherTeam++;
    else if (r.pts != null) out.otherMatchPaid++;
    else {
      out.needsReview++;
      const reason = ["all_confirmed", "already_yours", "ok", "not_yours"].includes(r.why) ? r.why : "other";
      out.claimReasons[reason] = (out.claimReasons[reason] || 0) + 1;
    }
  }
  return json(out);
}

export async function onRequest({ request: req, env }) {
  const db = env.ACCOUNTS_DB; if (!db) return err("off", 503);
  try {
    if (!(await isBot(req, env))) return err("bot_only", 401);
    await ensure(db);
    const url = new URL(req.url), q = url.searchParams, L = await loadList(env, req);
    const named = c => ({ k: c.k, name: L.by.has(c.k) ? `${L.by.get(c.k).nm}: ${L.by.get(c.k).ti}` : c.k, pts: c.pts, first: c.first });
    if (req.method === "GET") {
      const op = q.get("op") || "";
      if (op === "access") return json(await discordAccess(db,q.get("after") || ""));
      if (op === "queue") return json({ items: await queue(db, L, verifyOn(env)) });
      if (op === "pending" && q.get("every")) {   // Neubewertung (22.12.2026): jedes Match mit Belegen, auch entschiedene; seitenweise ab since
        const rs = await db.prepare(`SELECT s.id, s.t, s.kind, p.srv, json_group_array(p.k) AS keys FROM st_proofs p CROSS JOIN client_simdata s ON s.id = p.sid
          WHERE p.sid > ? GROUP BY p.sid ORDER BY p.sid LIMIT 200`).bind(Math.max(0, Math.floor(+q.get("since") || 0))).all();
        return json({ items: (rs.results || []).map(r => ({ ...r, keys: JSON.parse(r.keys) })) });
      }
      // Only previously inconclusive proofs, never fresh uploads or settled outcomes.
      // by holds the last checker revision for a deferred proof (decideAll stores up to 20 characters).
      if (op === "deferred") {
        const version = q.get("version"), since = Number(q.get("since") || 0);
        if (!/^[a-f0-9]{16}$/.test(version || "") || !Number.isSafeInteger(since) || since < 0) return err("revision");
        const rs = await db.prepare(`SELECT p.sid AS id, p.srv, json_group_array(p.k) AS keys
          FROM st_proofs p JOIN client_simdata s ON s.id = p.sid
          WHERE p.sid > ? AND p.st = 'p' AND p.by IS NOT NULL AND p.by != ?
          GROUP BY p.sid ORDER BY p.sid LIMIT 5`).bind(since, "v:" + version).all();
        return json({ items: (rs.results || []).map(r => ({ ...r, keys: JSON.parse(r.keys) })) });
      }
      if (op === "pending") {
        const rs = await db.prepare(`SELECT s.id, s.t, s.kind, p.srv, json_group_array(p.k) AS keys FROM st_proofs p CROSS JOIN client_simdata s ON s.id = p.sid
          WHERE p.st = 'p' ${q.get("all") ? "" : "AND p.by IS NULL"} GROUP BY p.sid ORDER BY p.sid LIMIT ?`).bind(Math.max(1, Math.min(200, Math.floor(+q.get("limit")) || 50))).all();
        return json({ items: (rs.results || []).map(r => ({ ...r, keys: JSON.parse(r.keys) })) });
      }
      if (op === "scans") {
        const rs = await db.prepare(`SELECT sid AS id, srv FROM st_scans WHERE sid > ? AND srv != '' AND err = '' ORDER BY sid LIMIT 200`).bind(Math.max(0, Math.floor(+q.get("since") || 0))).all();
        return json({ items: rs.results || [] });
      }
      if (op === "notes") {
        const rs = await db.prepare(`SELECT id, text, users FROM st_notes WHERE posted IS NULL ORDER BY id LIMIT 5`).all();
        return json({ items: (rs.results || []).map(r => ({ id: r.id, text: r.text, users: JSON.parse(r.users || "[]") })) });
      }
      if (op === "file") return await file(db, Math.floor(+q.get("id") || 0));
      if (op === "user") {
        const did = q.get("discord") || ""; if (!validDiscord(did)) return err("bad_discord");
        return json(await diag(db, L, "d" + did));
      }
      if (op === "board") {
        const since = Math.max(0, +q.get("since") || 0), limit = Math.max(1, Math.min(1000, Math.floor(+q.get("limit")) || 100));
        return json({ since, rows: (await topList(db, since, limit)).filter(r => discordOf(r.uid)).map(r => ({ discord: discordOf(r.uid), pts: r.p, n: r.n, firsts: r.f })) });
      }
      return err("op");
    }
    if (req.method === "POST") {
      let b; try { b = await readJson(req, 400000); } catch (e) { return badBody(e); }
      if (b.op !== "checks" && b.op !== "checks-preview" && JSON.stringify(b).length > 60000) return err("too_big", 413);
      if (b.op === "creditAudit") return await creditAudit(db, b);
      if (b.op === "access_roles") return await recordRoles(db,b.ids) ? json({ok:true}) : err("bad_roles");
      if (b.op === "noted") {
        await db.prepare(`UPDATE st_notes SET posted = ? WHERE id = ?`).bind(Date.now(), Math.floor(+b.id || 0)).run();
        return json({ ok: true });
      }
      if (b.op === "result") {
        const r = await applyScan(db, L, Math.floor(+b.id || 0), b.scan, verifyOn(env));
        if (r.error) return err(r.error, 404);
        return json({ ok: true, dup: !!r.dup, srv: r.srv || "", discord: discordOf(r.uid), valid: r.valid || 0, held: r.held || 0, why: r.why || "", credited: (r.credited || []).map(named) });
      }
      if (b.op === "rescan") {
        const r = await rescan(db, L, Math.floor(+b.id || 0), b.scan);
        if (r.error) return err(r.error, 404);
        return json(r);
      }
      if (b.op === "decide") {
        // Ablehnen geht auch bei einem Test, der nicht mehr in der Liste steht: sonst wartete sein Beleg für immer
        const rows = (Array.isArray(b.rows) ? b.rows : []).filter(r => r && typeof r.k === "string" && (r.st === "n" || (L.by.has(r.k) && (r.st === "y" || r.st === "u")))).slice(0, 400);
        if (!rows.length) return err("rows");
        const r = await decide(db, L, Math.floor(+b.id || 0), rows, b.by || "bot");
        if (r.error) return err(r.error, 404);
        return json({ ok: true, srv: r.srv, discord: discordOf(r.uid), yes: r.yes, no: r.no, unclear: r.unclear, left: r.left, why: r.why, credited: r.credited.map(named) });
      }
      if (b.op === "correct") {
        const rows = [...new Map((Array.isArray(b.rows) ? b.rows : []).filter(r => r && Number.isSafeInteger(r.id) && r.id > 0 && typeof r.k === "string" && r.k.length < 40).map(r => [r.id + " " + r.k, r])).values()];
        const why = String(b.why || "").replace(/\s+/g, " ").trim().slice(0, 200);
        if (!rows.length || rows.length > 40 || rows.length !== b.rows.length || !why) return err("rows");
        const r = await correct(db, rows, why, b.apply !== true);
        return json(r, r.error ? 409 : 200);
      }
      if (b.op === "checks" || b.op === "checks-preview") {
        const d = b.data; if (!d || typeof d.v !== "string" || !["gl", "jp"].every(s => d[s] && d[s].k && typeof d[s].k === "object")) return err("data");
        if (b.op === "checks-preview") return json({ ok: true, ...await revokePreview(db, L, d) });
        await change(db, [db.prepare(`INSERT INTO st_checks (id, v, data, t) VALUES (1, ?1, ?2, ?3) ON CONFLICT (id) DO UPDATE SET v = ?1, data = ?2, t = ?3`).bind(d.v.slice(0, 20), JSON.stringify(d), Date.now())]);
        // neu "nie belegt": Punkte zurücknehmen (höchstens AUTO_MAX Gutschriften auf einmal), Meldung schreibt der Bot
        const rv = await revoke(db, L, { emder: uid => isAdmin(uid, env) }).catch(e => { console.log("bot/tests: Punkteabzug " + (e && e.message)); return { revoked: 0 }; });   // holt der nächste Gesamtstand nach
        return json({ ok: true, v: d.v, revoked: rv.revoked, held: rv.held });
      }
      if (b.op === "grant") {
        const did = String(b.discord || ""); if (!validDiscord(did)) return err("bad_discord");
        const pts = Math.round(+b.pts);
        if (!Number.isFinite(pts) || pts === 0 || Math.abs(pts) > 5000) return err("bad_pts");
        const note = String(b.note || "").replace(/\s+/g, " ").slice(0, 200), srv = L.srv.has(String(b.srv || "")) ? b.srv : "";
        // "!reward" des Bots schickt nur die Notiz: ein Testkürzel darin (z. B. c5003:S1:out) zählt als k, damit eine spätere Aufnahme nicht noch einmal zahlt
        const k = [String(b.k || ""), ...note.split(/[\s,;()]+/)].find(w => L.by.has(w)) || "";
        // dasselbe noch einmal innerhalb einer Minute heißt: der Bot hat die Antwort nicht bekommen. Dann gilt die erste Vergabe
        const arg = ["d" + did, srv, k, pts, Date.now(), note], same = `uid = ?1 AND srv = ?2 AND k = ?3 AND pts = ?4 AND t > ?5 - 60000 AND note = ?6 AND src = 'grant'`;
        const [, { results: [now] }] = await change(db, [
          db.prepare(`INSERT INTO st_ledger (uid, srv, k, pts, t, src, mh, note, first) SELECT ?1, ?2, ?3, ?4, ?5, 'grant', '', ?6, 0 WHERE NOT EXISTS (SELECT 1 FROM st_ledger WHERE ${same})`).bind(...arg),
          db.prepare(`SELECT (SELECT MAX(id) FROM st_ledger WHERE ${same}) AS id, (SELECT SUM(pts) FROM st_ledger WHERE uid = ?1) AS total`).bind(...arg)]);
        return json({ ok: true, id: now.id, total: now.total });
      }
      return err("op");
    }
    return err("method", 405);
  } catch (e) {
    console.log("bot/tests:", String(e && e.message || e).slice(0, 200)); return err("server", 500);
  }
}
