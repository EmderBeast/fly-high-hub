// Einmaliges Aufräumen der Datenbank (31.12.2026), nur solange functions/api/einmal.js da ist. Danach verschwinden beide Dateien wieder.
// Gesucht wird, was zu keinem Konto mehr gehört, dazu Zähler-Tabellen, die kein Dienst mehr benutzt (seit dem 23.12.2026 zählt limit.js).
// Die Regeln entsprechen „Konto löschen“ (WIPE in konto.js). tools/acct/einmal-test.mjs vergleicht beides Zeile für Zeile.
// Welche Tabellen dran sind, steht hier fest. Eine neue Tabelle mit einer Spalte uid ist also nie von selbst dabei.
const U = `(SELECT id FROM users)`, weg = c => `${c} NOT IN ${U}`;   // bei NULL nie wahr: Zeilen ohne Konto bleiben
// Was am Ende noch da ist. Alles andere hing an einem Konto, das es nicht mehr gibt
const [a, b] = [`substr(room, 3, instr(substr(room, 3), ':') - 1)`, `substr(room, 3 + instr(substr(room, 3), ':'))`], raum = `(room LIKE 'd:%' AND (${weg(a)} OR ${weg(b)}) OR room LIKE 'f:%' AND ${weg("substr(room, 3)")})`;
const P = `(SELECT id FROM com_posts WHERE uid IN ${U})`, K = `(SELECT id FROM com_comments WHERE uid IN ${U} AND (target NOT LIKE 'p:%' OR substr(target, 3) IN ${P}))`, V = `(SELECT id FROM com_sugs WHERE uid IN ${U} AND post IN ${P})`;
const N = `(SELECT id FROM client_chat WHERE uid IN ${U} AND NOT ${raum})`, nr = `CAST(substr(target, 3) AS INTEGER)`;
// Wer etwas übernimmt, wie beim Löschen eines Kontos
const erbe = `(SELECT p.uid FROM client_profiles p WHERE p.region = client_board.region AND p.game_uid = client_board.game_uid AND p.uid IN ${U})`;
const mitglied = `(SELECT w.uid FROM client_wars w WHERE w.region = client_war_clubs.region AND w.club = client_war_clubs.club AND w.uid IN ${U} ORDER BY w.out, w.month DESC, w.at LIMIT 1)`;
const komm = `(SELECT COUNT(*) FROM com_comments WHERE target = 'p:' || com_posts.id AND id IN ${K})`, vor = `(SELECT COUNT(*) FROM com_sugs WHERE post = com_posts.id AND id IN ${V})`;
/** Tabellen, deren Zeilen ganz einem Konto gehören. */
export const GANZ = ["sessions", "items", "backups", "client_tokens", "client_links", "client_profiles", "client_caps", "client_coach", "client_board_week", "client_club_week", "club_review", "client_wars",
  "client_badges", "client_people", "client_faces", "client_media", "client_social", "client_help", "client_remind", "client_remind_user", "st_status", "st_claims", "com_seen"];
/** Hier stehen auch Leute, die nie ein Hub-Konto hatten, und Regeln für alle: bleibt. */
export const BLEIBT = ["bot_links", "bot_rank", "access_rules", "sim_access_role"];
/** Zähler von früher. */
export const ALT = ["share_rate", "cap_rate", "client_simdata_rate", "client_seen_rate", "client_rate", "com_rate"];
/** [Tabelle, welche Zeilen, neue Werte (sonst werden sie gelöscht)]. Jede Bedingung meint schon den Stand am Ende, darum stimmt das Zählen vorher. */
export const REGELN = [
  ["client_board", `${weg("uid")} AND EXISTS ${erbe}`, `uid = ${erbe}`], ["client_board", `${weg("uid")} AND NOT EXISTS ${erbe}`],
  ["client_war_clubs", `(uid IS NULL OR ${weg("uid")}) AND EXISTS ${mitglied}`, `uid = ${mitglied}`], ["client_war_clubs", `(uid IS NULL OR ${weg("uid")}) AND NOT EXISTS ${mitglied}`],
  ["com_reports", `${weg("uid")} OR target LIKE 'p:%' AND substr(target, 3) NOT IN ${P} OR target LIKE 'c:%' AND ${nr} NOT IN ${K} OR target LIKE 's:%' AND ${nr} NOT IN ${V}`],
  ["client_reports", `${weg("uid")} OR target LIKE 'm:%' AND ${nr} NOT IN ${N} OR target LIKE 'p:%' AND ${nr} NOT IN (SELECT rowid FROM users)`],
  ["com_comments", `id NOT IN ${K}`], ["com_sugs", `id NOT IN ${V}`], ["com_posts", weg("uid")],
  ["com_posts", `uid IN ${U} AND (n_com != ${komm} OR n_sug != ${vor})`, `n_com = ${komm}, n_sug = ${vor}`],
  ["client_cap_parts", `cap_id NOT IN (SELECT id FROM client_caps WHERE uid IN ${U})`], ["client_media_parts", `id NOT IN (SELECT id FROM client_media WHERE uid IN ${U})`],
  ["client_link_strict", `code NOT IN (SELECT code FROM client_links WHERE uid IS NULL OR uid IN ${U})`],
  ["client_chat", `id NOT IN ${N}`], ["client_chat_seen", `${weg("uid")} OR ${raum}`],
  ...["client_friends", "client_blocks", "client_duels"].map(t => [t, `${weg("a")} OR ${weg("b")}`]), ["client_invites", `${weg("src")} OR ${weg("dst")}`],
  ["client_feedback", `${weg("uid")} OR src LIKE 'u:%' AND ${weg("substr(src, 3)")}`, `uid = NULL, name = NULL, note = NULL, src = ''`], ["st_items", weg("uid0"), `uid0 = NULL`],
  ["st_notes", `posted IS NOT NULL AND EXISTS (SELECT 1 FROM json_each(CASE WHEN json_valid(users) THEN users ELSE '[]' END) WHERE ${weg("'d' || value")})`],
  ["st_ledger", `${weg("uid")} AND COALESCE(src, '') != 'grant'`],   // alles andere entsteht nur aus Meldungen des Clients, also mit Konto (client/tests.js)
  ...GANZ.map(t => [t, weg("uid")]),   // am Schluss, denn die Regeln oben lesen noch darin
  ["client_seen_rep", `instr(k, ':') = 0`, `k = 'alt:' || rowid`]   // Kennungen aus der Zeit vor limit.js. Die von heute sehen so aus: 4a:… und 6a:… (client/seen.js)
];
// Nur zum Ansehen: was bleibt, und was vor dem Löschen auffallen soll. D1 erlaubt nur wenige UNION je Abfrage
const fehlt = t => `SELECT uid FROM ${t} WHERE ${weg("uid")}`;
const INFO = {
  users: `SELECT COUNT(*) AS n FROM users`, gone: `SELECT COUNT(*) AS n FROM (${["items", "client_tokens", "client_profiles", "client_social"].map(fehlt).join(" UNION ")})`,
  last: `SELECT MAX(t) AS n FROM items WHERE ${weg("uid")}`, last_token: `SELECT MAX(created) AS n FROM client_tokens WHERE ${weg("uid")}`,
  auto: `SELECT COUNT(*) AS n FROM st_ledger WHERE ${weg("uid")} AND src = 'auto'`, grant: `SELECT COUNT(*) AS n FROM st_ledger WHERE ${weg("uid")} AND src = 'grant'`,
  rep: `SELECT COUNT(*) AS n FROM client_seen_rep`, rep_last: `SELECT MAX(t) AS n FROM client_seen_rep WHERE instr(k, ':') = 0`,
  ...Object.fromEntries(BLEIBT.map(t => [t, `SELECT COUNT(*) AS n FROM ${t} WHERE ${weg("uid")}`]))
};

/** Namen der Tabellen, die es gibt. */
export const tabellen = async db => new Set((await db.prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND substr(name, 1, 4) != '_cf_'`).all()).results.map(r => r.name));
const da = (q, have) => [...q.matchAll(/\b(?:FROM|UPDATE) (\w+)\b(?!\()/g)].every(m => have.has(m[1]));
/** Was zu tun ist, passend zu den vorhandenen Tabellen: [{t, zaehlen, tun}]. */
export function plan(have) {
  return [...REGELN.map(([t, wo, neu]) => ({ t, zaehlen: `SELECT COUNT(*) AS n FROM ${t} WHERE ${wo}`, tun: neu ? `UPDATE ${t} SET ${neu} WHERE ${wo}` : `DELETE FROM ${t} WHERE ${wo}` })),
    ...ALT.map(t => ({ t, zaehlen: `SELECT COUNT(*) AS n FROM ${t}`, tun: `DROP TABLE ${t}` }))].filter(r => da(r.zaehlen, have));
}
/** Zählt, ändert nichts → {n: [[Tabelle, Zahl] …], info, read = gelesene Zeilen, tables}. */
export async function zaehlen(db) {
  const have = await tabellen(db), p = plan(have), info = Object.entries(INFO).filter(([, q]) => da(q, have));
  const rs = await db.batch([...p.map(r => r.zaehlen), ...info.map(i => i[1])].map(q => db.prepare(q))), zahl = i => rs[i].results[0].n;
  return { n: p.map((r, i) => [r.t, zahl(i)]), info: Object.fromEntries(info.map(([k], i) => [k, zahl(p.length + i)])), read: rs.reduce((s, r) => s + (r.meta?.rows_read || 0), 0), tables: [...have].sort() };
}

/** Was wirklich dran ist, mit der Zahl vom Zählen am 31.12.2026 als Obergrenze: zu gelöschten Konten gab es nichts mehr, übrig sind nur Kennungen von
 *  früher und die Zähler von früher. Steht irgendwo mehr als gezählt, passiert nichts. */
export const GRENZE = { client_seen_rep: 319, share_rate: 1, cap_rate: 0, client_simdata_rate: 37, client_seen_rate: 32, client_rate: 0, com_rate: 1 };
/** Alles in einem Zug, ganz oder gar nicht → {vorher, getan: [[Tabelle, geänderte Zeilen] …]} oder {zuviel: [[Tabelle, Zahl] …]}, dann ist nichts geändert. */
export async function aufraeumen(db) {
  const p = plan(await tabellen(db)).filter(r => r.t in GRENZE), vorher = (await db.batch(p.map(r => db.prepare(r.zaehlen)))).map((r, i) => [p[i].t, r.results[0].n]), zuviel = vorher.filter(([t, n]) => n > GRENZE[t]);
  if (zuviel.length) return { zuviel };
  const rs = p.length ? await db.batch(p.map(r => db.prepare(r.tun))) : [];
  return { vorher, getan: rs.map((r, i) => [p[i].t, r.meta?.changes ?? 0]) };
}
