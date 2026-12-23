// Unklare Belege der Testliste, nur für Emder (20.12.2026, sein Auftrag): der Prüfer (verify_tests.py) entscheidet "passt" und "passt
// nicht" selbst. Was er nicht erklären kann, bleibt auf "wartet" und steht hier mit Grund und einem kurzen Auszug aus dem Mitschnitt.
// Seite: /client/review/. Emder wie in feedback.js (Hash der Hub-Konto-ID oder CLIENT_ADMINS).
//   GET  /api/client/review            → {items:[{id, k, nm, ti, srv, t, why, lines}], n, waiting}   n = unklar, waiting = noch nicht geprüft
//   GET  /api/client/review?revoke=1   → Vorschau (ändert nichts): wieder offene Einträge und wer dafür Punkte bekommen hat
//   POST /api/client/review {op:"revoke"} → Punkte für wieder offene Einträge abziehen und die Meldung für den Bot ablegen
//   POST /api/client/review {st:"y"|"n", rows:[{id, k}], why?}   freigeben (zählt, Punkte) oder ablehnen; höchstens 40 auf einmal
// Discord-Beiträge schickt weiterhin nur der Bot; eine Freigabe hier löst keinen aus.
import { ensure, json, err, loadList, decideAll, sessionUid, reopenedAll, allCounts, revoke } from "./tests.js";
import { tokenUid, fromHere } from "../../../chat-api/token.js";
const ADMIN_H = ["7f9e6da2a01dbb2eb6e7eca5e51286cf4d4e91d56a447221302d1d2f04c0d720"], MAX = 40;
export async function isAdmin(uid, env) {
  if (!uid) return false;
  if (String(env.CLIENT_ADMINS || env.CAP_ADMINS || "").split(",").map(x => x.trim()).filter(Boolean).includes(uid)) return true;
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(uid));
  return ADMIN_H.includes([...new Uint8Array(d)].map(x => x.toString(16).padStart(2, "0")).join(""));
}
// Vorschau zum Punkteabzug (22.12.2026, Emders Auftrag): liest nur. by = wer den Beleg angenommen hat ("unchecked" = vor der Prüfung gezählt)
async function preview(db, L) {
  const tests = [], rows = [], n = await allCounts(db, L), open = await reopenedAll(db, L, n);
  for (const s of L.servers) {
    const again = open[s.id]; if (!again.size) continue;
    for (const k of again) {
      const it = L.by.get(k);
      tests.push({ srv: s.id, k, nm: it.nm, ti: it.ti, base: (s.base && it.base && it.base[s.base]) || 0, uploads: n[s.id][k] || 0 });
    }
    const rs = await db.prepare(`SELECT l.uid, l.k, l.pts, l.first, l.t, u.name, p.st, p.by FROM st_ledger l LEFT JOIN users u ON u.id = l.uid
      LEFT JOIN client_simdata d ON d.mh = l.mh LEFT JOIN st_proofs p ON p.sid = d.id AND p.k = l.k
      WHERE l.src = 'auto' AND l.srv = ? AND l.k IN (SELECT value FROM json_each(?))`).bind(s.id, JSON.stringify([...again])).all();
    for (const r of rs.results || []) rows.push({ uid: r.uid, name: r.name || "", srv: s.id, k: r.k, pts: r.pts, first: !!r.first, t: r.t, by: r.st === "y" ? r.by || "" : "unchecked" });
  }
  const uids = [...new Set(rows.map(r => r.uid))], sums = await db.prepare(`SELECT uid, SUM(pts) AS p FROM st_ledger WHERE uid IN (SELECT value FROM json_each(?)) GROUP BY uid`).bind(JSON.stringify(uids)).all();
  const total = new Map((sums.results || []).map(r => [r.uid, r.p])), users = uids.map(uid => {
    const mine = rows.filter(r => r.uid === uid);
    return { name: mine[0].name, total: total.get(uid) || 0, lose: mine.reduce((a, r) => a + r.pts, 0), rows: mine.map(({ uid: _, name: __, ...r }) => r) };
  });
  return { tests, users: users.sort((a, b) => b.lose - a.lose) };
}
const parse = s => { try { const a = JSON.parse(s); return Array.isArray(a) ? a : []; } catch (e) { return []; } };

export async function onRequest({ request: req, env }) {
  const db = env.ACCOUNTS_DB; if (!db) return err("off", 503);
  try {
    await ensure(db);
    if (!(await isAdmin(await tokenUid(req, db), env)) && !(await isAdmin(await sessionUid(req, db), env))) return err("forbidden", 403);
    const L = await loadList(env, req);
    if (req.method === "GET" && new URL(req.url).searchParams.get("revoke")) return json(await preview(db, L));
    if (req.method === "GET") {
      const rs = await db.prepare(`SELECT p.sid AS id, p.k, p.srv, p.why, x.x, s.t FROM st_proofs p JOIN client_simdata s ON s.id = p.sid
        LEFT JOIN st_excerpts x ON x.sid = p.sid AND x.k = p.k WHERE p.st = 'p' AND p.by IS NOT NULL ORDER BY p.k, p.sid LIMIT 1000`).all();
      const c = await db.prepare(`SELECT SUM(by IS NOT NULL) AS n, SUM(by IS NULL) AS w FROM st_proofs WHERE st = 'p'`).first();
      const items = (rs.results || []).map(r => ({ id: r.id, k: r.k, nm: (L.by.get(r.k) || {}).nm || r.k, ti: (L.by.get(r.k) || {}).ti || "", srv: r.srv, t: r.t, why: r.why || "", lines: parse(r.x) }));
      return json({ items, n: c.n || 0, waiting: c.w || 0 });
    }
    if (req.method !== "POST") return err("method", 405);
    if (!fromHere(req)) return err("origin", 403);
    let b; try { b = JSON.parse((await req.text()).slice(0, 20000) || "{}"); } catch (e) { return err("bad_json"); }
    if (b.op === "revoke") return json(await revoke(db, L, { force: true, emder: uid => isAdmin(uid, env) }));
    if (b.st !== "y" && b.st !== "n") return err("st");
    const rows = (Array.isArray(b.rows) ? b.rows : []).filter(r => r && Number.isInteger(r.id) && L.by.has(r.k));
    if (!rows.length || rows.length > MAX) return err("rows");
    const why = String(b.why || (b.st === "y" ? "approved by Emder" : "Emder: the match does not show it")).replace(/\s+/g, " ").slice(0, 200);
    const by = new Map(); for (const r of rows) by.set(r.id, [...(by.get(r.id) || []), { k: r.k, st: b.st, why }]);
    let yes = 0, no = 0, pts = 0;
    for (const r of await decideAll(db, L, [...by].map(([sid, rows]) => ({ sid, rows })), "emder")) {
      if (r.error) continue;
      yes += r.yes; no += r.no; pts += r.credited.reduce((a, c) => a + c.pts, 0);
    }
    return json({ ok: true, yes, no, pts });
  } catch (e) {
    console.log("review:", String(e && e.message || e).slice(0, 200)); return err("server", 500);
  }
}
