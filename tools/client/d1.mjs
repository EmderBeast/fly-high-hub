// Nachbau von Cloudflare D1 für die Dienst-Tests (node:sqlite). Jede Abfrage gibt vorher und nachher kurz ab, wie im echten
// Betrieb: gleichzeitige Anfragen überholen sich. Damit fällt auf, wenn ein Dienst erst liest und dann schreibt.
//   const { db, raw, count, fail } = fakeD1();   db = Bindung ACCOUNTS_DB, raw = node:sqlite, count.n = Abfragen (batch zählt als eine)
//   fail.on = /INSERT INTO x/                    solange gesetzt, scheitern passende Abfragen
//   fail.hang = /CREATE TABLE x/                 solange gesetzt, werden passende Abfragen nie fertig (Anfrage abgebrochen)
//   fail.at = 3                                  die dritte Abfrage ab jetzt scheitert; mit fail.late = true wirkt sie noch, nur die Antwort fehlt
//   fail.size = 450e6                            so groß meldet sich die Datenbank (meta.size_after)
//   fail.full = "read"                           Tageslimit erreicht: ab jetzt scheitert alles, bei "write" nur, was schreibt
//   slow(false)                                  ohne Pausen (schneller), slow(true) wieder mit
//   count.on = (sql, werte) => …                 bekommt jede Abfrage zu sehen
import { DatabaseSync } from "node:sqlite";
import { watch } from "../../chat-api/quota.js";

export function fakeD1({ slow = true } = {}) {
  const raw = new DatabaseSync(":memory:"), count = { n: 0 }, fail = { on: null, hang: null, at: 0, late: false, size: 0, full: "" };
  const pause = () => slow ? new Promise(r => setTimeout(r, Math.random() * 3)) : null;
  // Grenzen von D1: 2.000.000 Bytes je Wert und je Zeile (hier: alles, was eine einzelne eingefügte Zeile bekommt; mehrere Zeilen in einer Abfrage zählen einzeln)
  const bytes = x => typeof x === "string" ? Buffer.byteLength(x) : x && x.byteLength || 0;
  const small = (sql, args) => { const n = args.map(bytes); if (Math.max(0, ...n) > 2e6 || (/^\s*INSERT/i.test(sql) && !/json_each|\)\s*,\s*\(\s*\?/i.test(sql) && n.reduce((a, b) => a + b, 0) > 2e6)) throw new Error("D1_ERROR: string or blob too big: SQLITE_TOOBIG"); };
  const meta = r => ({ changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid), size_after: fail.size, rows_read: 0, rows_written: Number(r.changes) });
  // so viele Werte erwartet die Abfrage: "?" zählt weiter, "?5" nennt die Nummer selbst (Texte und Kommentare zählen nicht)
  const wants = sql => { let max = 0; for (const m of sql.replace(/'(?:[^']|'')*'|--.*|\/\*[^]*?\*\//g, "").matchAll(/\?(\d*)/g)) max = m[1] ? Math.max(max, +m[1]) : max + 1; return max; };
  const fits = (sql, args) => { if (args.length !== wants(sql)) throw new Error("D1_ERROR: Wrong number of parameter bindings for SQL query."); small(sql, args); return args; };
  const reads = sql => /^\s*(SELECT|WITH|PRAGMA)\b|\bRETURNING\b/i.test(sql);
  const got = results => ({ success: true, results, meta: { size_after: fail.size, rows_read: results.length, rows_written: 0 } });   // das echte D1 zählt jede angesehene Zeile
  const now = (sql, args) => reads(sql) ? got(raw.prepare(sql).all(...fits(sql, args))) : { success: true, results: [], meta: meta(raw.prepare(sql).run(...fits(sql, args))) };
  const once = async (f, ...list) => {
    const sql = list.map(s => s.sql); count.n++; if (count.on) for (const s of list) count.on(s.sql, s.args); await pause();
    const hit = fail.at > 0 && --fail.at === 0;
    if (fail.hang && sql.some(s => fail.hang.test(s))) return new Promise(() => {});
    if (fail.full === "read" || (fail.full && !sql.every(s => /^\s*SELECT\b/i.test(s)))) throw new Error(`D1_ERROR: Your account has exceeded D1's free tier daily row ${fail.full} limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue.`);
    if ((hit && !fail.late) || (fail.on && sql.some(s => fail.on.test(s)))) throw new Error("D1_ERROR: Test");
    const r = f(); await pause(); if (hit) throw new Error("D1_ERROR: Test"); return r;
  };
  const stmt = (sql, args = []) => ({
    sql, args,
    bind: (...a) => {
      if (a.length > 100) throw new Error("D1_ERROR: too many SQL variables");
      if (a.some(x => x === undefined)) throw new Error("D1_TYPE_ERROR: Type 'undefined' not supported");
      return stmt(sql, a);
    },
    first: col => once(() => { const r = raw.prepare(sql).get(...fits(sql, args)); return r ? col ? r[col] : r : null; }, { sql, args }),
    all: () => once(() => now(sql, args), { sql, args }),
    run: () => once(() => now(sql, args), { sql, args })
  });
  const db = {
    prepare: sql => stmt(sql),
    batch: list => once(() => {   // alles oder nichts, wie bei D1
      raw.exec("BEGIN");
      try { const out = list.map(s => now(s.sql, s.args)); raw.exec("COMMIT"); return out; } catch (e) { raw.exec("ROLLBACK"); throw e; }
    }, ...list)
  };
  const env = { ACCOUNTS_DB: db }; watch(env);   // wie live: Dienste sehen die Datenbank nur durch den Zähler
  return { db: env.ACCOUNTS_DB, raw, count, fail, slow: on => { slow = on; } };
}
export const sha256 = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, "0")).join("");
