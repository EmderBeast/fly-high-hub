// Einmal je Instanz vorbereiten: Tabellen anlegen, neue Spalten ergänzen (23.12.2026). Gemeinsam für alle Dienste.
//   const ensure = tables([`CREATE TABLE IF NOT EXISTS …`, …]);         await ensure(db);
//   const ensure = once(async db => { await …; await addColumns(db, { tabelle: { spalte: "TEXT" } }); });
// Gemerkt wird nur, dass es geklappt hat, nie das laufende Versprechen. In Cloudflare Workers gehört eine laufende Abfrage zu der
// Anfrage, die sie gestartet hat: bricht die ab, wird ihr Versprechen nie fertig, und jede andere Anfrage derselben Instanz, die darauf
// wartet, hinge mit (developers.cloudflare.com/workers/observability/errors/). Kommen beim Start mehrere zugleich, bereitet darum jede
// selbst vor. Das vertragen die Anweisungen (IF NOT EXISTS), und nach einem Fehler versucht es einfach der nächste Aufruf.
// Am Tageslimit fürs Schreiben (quota.js) lässt sich nichts anlegen. Die Tabellen gibt es aber längst, und Lesen geht noch: darum weiter.
// Test: tools/client/once-test.mjs
import { isFull } from "./quota.js";
export function once(work) {
  let done = false;
  return async (...args) => { if (!done) try { await work(...args); done = true; } catch (e) { if (!isFull(e)) throw e; } };
}
/** Tabellen und Indexe eines Dienstes, alle in einer Abfrage. */
export const tables = list => once(db => db.batch(list.map(s => db.prepare(s))));
/** Spalten, die nach dem ersten Anlegen dazukamen: {tabelle: {name: "TEXT DEFAULT ''"}}. Zwei Aufrufe zur selben Zeit stören sich nicht. */
export async function addColumns(db, want) {
  const list = Object.entries(want), have = await db.batch(list.map(([table]) => db.prepare(`PRAGMA table_info(${table})`)));
  for (const [i, [table, cols]] of list.entries()) {
    const old = new Set((have[i].results || []).map(c => c.name));
    for (const [name, type] of Object.entries(cols)) {
      if (!old.has(name)) await db.prepare(`ALTER TABLE ${table} ADD COLUMN ${name} ${type}`).run()
        .catch(e => { if (!/duplicate column/i.test(String(e && e.message))) throw e; });
    }
  }
}
