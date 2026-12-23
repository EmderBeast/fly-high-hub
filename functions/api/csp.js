// Meldungen der Browser zur Schutz-Regel in _headers (Content-Security-Policy): Lädt eine Seite etwas, das die Regel nicht vorsieht,
// schickt der Browser eine Meldung hierher. So fällt auf, was fehlt, bevor die Regel etwas blockiert. (23.12.2026)
//   POST /api/csp   vom Browser, zwei Formate: application/csp-report (report-uri) und application/reports+json (report-to). Antwort immer 204
//   GET  /api/csp   nur Emder: {from, groups, rows: [{rule, page, what, n, last}]}   30 Tage zusammengezählt, das Häufigste zuerst, groups = wie viele es sind
//
// Datenschutz: Gespeichert werden nur Tageszahlen je Gruppe, zum Beispiel "2026-12-23 | img-src | /cc/ | https://example.com | 3". Keine IP,
// kein Browser, keine Konto-ID, von Adressen nur die Seite ohne alles nach dem "?" und von fremden Adressen nur der Rechnername.
// Nach 30 Tagen ist jede Gruppe weg (KEEP in chat-api/limit.js). Die Meldungen kann jeder fälschen, darum die festen Grenzen und nur kurze, einfache Zeichen.
// Test: tools/client/csp-test.mjs
import { json, err, schema, userOf } from "../../chat-api/people.js";
import { take, anon } from "../../chat-api/limit.js";

const ensure = schema([`CREATE TABLE IF NOT EXISTS csp_reports (day TEXT NOT NULL, rule TEXT NOT NULL, page TEXT NOT NULL, what TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, rule, page, what)) WITHOUT ROWID`]);
const DAYS = 30, GROUPS = 200;            // Tage und verschiedene Gruppen je Tag
const MINE = 30, ALL = 2000;              // Sendungen je Tag: ein Anschluss, alle zusammen
const BODY = 64_000, REPORTS = 20;        // Zeichen und Meldungen je Sendung
const day = (ago = 0) => new Date(Date.now() - ago * 864e5).toISOString().slice(0, 10);

const LOCAL = /\.(local|localhost|localdomain|lan|home|box|ip|internal|intranet|private|corp|arpa)$/;   // Endungen, die es nur im eigenen Netz gibt

// Was der Browser gemeldet hat: ein Wort (inline, eval, data, blob …) oder eine Adresse, von der nur der Rechnername bleibt
function source(b, host) {
  b = String(b || "");
  if (/^[a-z-]{2,20}$/.test(b)) return b;                                   // inline, eval, wasm-eval, trusted-types-policy …
  const kind = (/^([a-z][a-z0-9+.-]*):/i.exec(b) || [])[1];
  if (!kind) return null;
  if (/^(data|blob|about|filesystem)$/i.test(kind)) return kind.toLowerCase();
  if (!/^(https?|wss?)$/i.test(kind)) return null;                          // Erweiterungen des Browsers (chrome-extension: …)
  let u; try { u = new URL(b); } catch (e) { return null; }
  if (u.host === host) return "self";
  const name = u.hostname.replace(/\.$/, "");
  if (/^[\d.]+$|^\[/.test(name)) return "Adresse aus Zahlen";
  if (!name.includes(".") || LOCAL.test(name)) return "eigenes Netz";       // Geräte beim Besucher zu Hause heißen oft wie ihr Besitzer
  return `${u.protocol}//${u.host}`.slice(0, 80);
}
/** Eine Meldung → {rule, page, what} oder null, wenn sie nicht zu dieser Seite gehört. */
export function group(r, host) {
  if (!r || typeof r !== "object") return null;
  const b = r["csp-report"] || (r.type === "csp-violation" && r.body);
  if (!b || typeof b !== "object") return null;
  const rule = String(b.effectiveDirective || b["effective-directive"] || b["violated-directive"] || "").split(" ")[0];
  let doc; try { doc = new URL(b.documentURL || b["document-uri"] || r.url); } catch (e) { return null; }
  const what = source(b.blockedURL || b["blocked-uri"], host);
  if (doc.host !== host || !what || !/^[a-z-]{5,30}$/.test(rule)) return null;
  const page = doc.pathname.replace(/[^\w./-]/g, "").replace(/\/index\.html$/, "/").split("/").slice(0, 4).join("/").slice(0, 60);
  return { rule, page: page || "/", what };
}

async function collect(req, env) {
  const db = env.ACCOUNTS_DB;
  if (!db || +(req.headers.get("content-length") || 0) > BODY) return;
  const txt = await req.text(); if (txt.length > BODY) return;
  const host = new URL(req.url).host, sent = [].concat(JSON.parse(txt)).slice(0, REPORTS), sums = new Map();
  for (const r of sent) { const g = group(r, host); if (g) { const k = JSON.stringify(g), s = sums.get(k) || { ...g, n: 0 }; s.n++; sums.set(k, s); } }
  if (!sums.size) return;
  if (!await take(db, await anon(req, db, "csp"), "csp", MINE) || !await take(db, "all", "csp", ALL)) return;
  await ensure(db);
  // Bekannte Gruppen zählen weiter, danach kommen neue dazu, bis der Tag voll ist. Wie viele es heute sind, wird einmal je Sendung gezählt, nicht je Meldung
  const today = day(), list = JSON.stringify([...sums.values()].map(s => [s.rule, s.page, s.what, s.n]));
  const add = (not, end) => `INSERT INTO csp_reports (day, rule, page, what, n) SELECT ?1, value ->> 0, value ->> 1, value ->> 2, value ->> 3 FROM json_each(?2)
    WHERE ${not} EXISTS (SELECT 1 FROM csp_reports WHERE day = ?1 AND rule = value ->> 0 AND page = value ->> 1 AND what = value ->> 2) ${end}`;
  await db.batch([
    db.prepare(add("", `ON CONFLICT(day, rule, page, what) DO UPDATE SET n = n + excluded.n`)).bind(today, list),
    db.prepare(add("NOT", `LIMIT MAX(0, ?3 - (SELECT COUNT(*) FROM csp_reports WHERE day = ?1))`)).bind(today, list, GROUPS)]);
}

export async function onRequest({ request: req, env }) {
  if (req.method === "POST") {
    try { await collect(req, env); } catch (e) { console.log("[csp] " + (e && e.message)); }
    return new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
  }
  if (req.method !== "GET") return err("method", 405);
  if (!env.ACCOUNTS_DB) return err("off", 503);
  const u = await userOf(req, env);
  if (!u || !u.admin) return err("forbidden", 403);
  await ensure(env.ACCOUNTS_DB);
  const { results } = await env.ACCOUNTS_DB.prepare(`SELECT rule, page, what, SUM(n) AS n, MAX(day) AS last, COUNT(*) OVER () AS groups FROM csp_reports
    WHERE day > ? GROUP BY rule, page, what ORDER BY n DESC, last DESC LIMIT 50`).bind(day(DAYS)).all();
  return json({ from: day(DAYS - 1), groups: results.length ? results[0].groups : 0, rows: results.map(({ groups, ...r }) => r) });
}
