// Platz in der Datenbank (D1, ACCOUNTS_DB) für große Uploads: Team-Bilder, Clips, Matches, Spielstände. (23.12.2026)
// Sie hören rechtzeitig auf, damit für Anmeldung, Einstellungen und alles Kleine immer Platz bleibt. Sicherungen eines Kontos fragen hier
// nicht: Ohne sie darf der Browser nichts zusammenführen oder zurückholen.
//   if (!await hasRoom(db, env, buf.length)) return err("full", 507);
// Cloudflare erlaubt im Gratis-Tarif 500 MB je Datenbank und im bezahlten 10 GB. Welcher Tarif gilt, sieht der Hub nicht: ohne Angabe
// rechnet er mit dem Gratis-Tarif, es sei denn, sie ist schon größer als 500 MB. Nach einem Wechsel in den bezahlten Tarif gehört
// deshalb DB_MAX_MB=9500 in die Einstellungen (README.md).
/** Größe der Datenbank in Bytes (steht bei D1 in jeder Antwort dabei), 0 = unbekannt. */
export async function dbSize(db) {
  const r = await db.prepare(`SELECT 1`).run();
  return Number(r.meta && r.meta.size_after) || 0;
}
export const dbMax = (env, size) => (Number(env.DB_MAX_MB) || (size > 500e6 ? 9500 : 440)) * 1e6;
export async function hasRoom(db, env, bytes = 0) {
  const size = await dbSize(db);
  return size + bytes <= dbMax(env, size);
}
