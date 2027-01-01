// Was der Hub zu einem Konto speichert, an einer Stelle (23.12.2026): alles löschen (wipe) und alles herausgeben (head, page, piece).
// Das sind die Zusagen auf /legal/#privacy: Wer hier etwas ändert, ändert auch dort.
//
// Neue Tabelle? tools/acct/loeschen-test.mjs findet sie im Quelltext und schlägt an, bis sie hier steht:
//   OWN    jede Zeile gehört einem Konto (Spalte uid), mit den Spalten für die Datei
//   MORE   die Person steht anders drin (a, b, src, who …), mit eigener Abfrage für die Datei. Das Löschen dazu gehört in WIPE
//   PARTS  gehört zu einem Konto, steht aber nicht als Tabelle in der Datei. Das Löschen dazu gehört in WIPE
//   OHNE   nichts, was zu einem Konto gehört
// Gelöscht wird überall, wo es eine Spalte uid gibt, auch in Tabellen, die hier (noch) nicht stehen. Was sonst an einem Konto hängt: WIPE.
//
// Jeder Dienst legt seine Tabellen erst an, wenn ihn jemand benutzt. Deshalb zuerst lesen, was es gibt, dann alles in einem db.batch():
// ganz oder gar nicht, und D1 zählt es als eine Abfrage (kostenloser Tarif: 50 je Aufruf).
// ?1 ist immer die Konto-ID ("d" + Discord-ID).
import { memo } from "./memo.js";

/** Tabellen und Spalten der Datenbank: Map Tabelle → Set der Spalten. */
async function schema(db, cost) {
  const rs = await db.prepare(`SELECT m.name AS t, p.name AS c FROM sqlite_master m JOIN pragma_table_info(m.name) p WHERE m.type = 'table' AND substr(m.name, 1, 4) != '_cf_'`).all(), have = new Map();
  if (cost) cost.rows += rs.meta?.rows_read || 0;
  for (const { t, c } of rs.results) have.get(t)?.add(c) || have.set(t, new Set([c]));
  return have;
}
/** Gibt es alle Tabellen, die diese Abfrage braucht? Eine fehlende Spalte ist dagegen ein Fehler: dann bleibt nichts still liegen. */
const fits = (q, have) => [...q.matchAll(/\b(?:FROM|JOIN|UPDATE) (\w+)\b(?!\()/g)].every(m => have.has(m[1]));

// ---------- löschen ----------
const posts = `SELECT id FROM com_posts WHERE uid = ?1`;
const room = `instr(room || ':', ':' || ?1 || ':') > 0`;                        // privat (d:a:b) und „an Freunde“ (f:a): client/chat.js
const owner = t => `client_profiles.region = ${t}.region AND client_profiles.game_uid = ${t}.game_uid AND client_profiles.uid != ?1`;
const mates = `client_wars.region = client_war_clubs.region AND client_wars.club = client_war_clubs.club AND client_wars.uid != ?1`;
const did = `substr(?1, 2)`;                                                    // die Discord-ID, so steht sie in den Meldungen des Bots
// Der Bot-Text ist auf 1900 Zeichen gekürzt: eine angefangene Erwähnung am Ende fällt ganz weg
const whole = `CASE WHEN rtrim(text, '0123456789') LIKE '%<@' THEN substr(text, 1, length(rtrim(text, '0123456789')) - 2) ELSE text END`;
const WIPE = [
  // Zähler an Beiträgen anderer, unter denen die Person geantwortet hat. Alle übrigen Beiträge bleiben unberührt
  `UPDATE com_posts SET n_com = (SELECT COUNT(*) FROM com_comments WHERE target = 'p:' || com_posts.id AND uid != ?1)
     WHERE uid != ?1 AND id IN (SELECT substr(target, 3) FROM com_comments WHERE uid = ?1 AND target LIKE 'p:%')`,
  `UPDATE com_posts SET n_sug = (SELECT COUNT(*) FROM com_sugs WHERE post = com_posts.id AND uid != ?1) WHERE uid != ?1 AND id IN (SELECT post FROM com_sugs WHERE uid = ?1)`,
  // Was inzwischen jemand anderem gehört: der Platz in der Bestenliste dem neuen Besitzer des Spielkontos, der Clubname einem Mitglied
  `UPDATE client_board SET uid = (SELECT uid FROM client_profiles WHERE ${owner("client_board")}) WHERE uid = ?1 AND EXISTS (SELECT 1 FROM client_profiles WHERE ${owner("client_board")})`,
  `DELETE FROM client_board WHERE (region, game_uid) IN (SELECT region, game_uid FROM client_profiles WHERE uid = ?1)`,   // Spielkonto übernommen, der Wert steht noch beim Vorbesitzer
  `UPDATE client_war_clubs SET uid = (SELECT uid FROM client_wars WHERE ${mates} ORDER BY out, month DESC, at LIMIT 1) WHERE uid = ?1 AND EXISTS (SELECT 1 FROM client_wars WHERE ${mates})`,
  // Meldungen über die Person und über alles, was gleich verschwindet
  `DELETE FROM com_reports WHERE target IN (SELECT 'p:' || id FROM com_posts WHERE uid = ?1)`,
  `DELETE FROM com_reports WHERE target IN (SELECT 'c:' || id FROM com_comments WHERE uid = ?1 OR target IN (SELECT 'p:' || id FROM com_posts WHERE uid = ?1))`,
  `DELETE FROM com_reports WHERE target IN (SELECT 's:' || id FROM com_sugs WHERE uid = ?1 OR post IN (${posts}))`,
  `DELETE FROM client_reports WHERE target IN (SELECT 'p:' || rowid FROM users WHERE id = ?1)`,
  `DELETE FROM client_reports WHERE target IN (SELECT 'm:' || id FROM client_chat WHERE uid = ?1 OR ${room})`,
  // Was an den eigenen Zeilen hängt: Antworten unter eigenen Beiträgen, Stücke von Mitschnitten und Bildern, Prüfwerte von Anmelde-Codes
  `DELETE FROM com_comments WHERE target IN (SELECT 'p:' || id FROM com_posts WHERE uid = ?1)`, `DELETE FROM com_sugs WHERE post IN (${posts})`,
  `DELETE FROM client_cap_parts WHERE cap_id IN (SELECT id FROM client_caps WHERE uid = ?1)`, `DELETE FROM client_media_parts WHERE id IN (SELECT id FROM client_media WHERE uid = ?1)`,
  `DELETE FROM client_link_strict WHERE code IN (SELECT code FROM client_links WHERE uid = ?1)`,
  // Antworten und Meldungen anderer zu eigenen Szenen gehen mit den Szenen (client/scenes.js)
  `DELETE FROM client_scene_answers WHERE scene IN (SELECT id FROM client_scenes WHERE uid = ?1)`, `DELETE FROM client_scene_flags WHERE scene IN (SELECT id FROM client_scenes WHERE uid = ?1)`,
  // Was zwei Leuten gehört
  `DELETE FROM client_chat WHERE ${room}`, `DELETE FROM client_chat_seen WHERE ${room}`, `DELETE FROM client_friends WHERE a = ?1 OR b = ?1`,
  `DELETE FROM client_blocks WHERE a = ?1 OR b = ?1`, `DELETE FROM client_duels WHERE a = ?1 OR b = ?1`, `DELETE FROM client_invites WHERE src = ?1 OR dst = ?1`,
  // Was ohne Konto und Namen stehen bleibt: Vorschläge, wer einen Test zuerst gezeigt hat, Meldungen des Bots über mehrere Leute
  `DELETE FROM client_feedback_file WHERE id IN (SELECT id FROM client_feedback WHERE uid = ?1 OR src = 'u:' || ?1)`,   // Bericht und Bild dazu gehen mit dem Konto
  `UPDATE client_feedback SET uid = NULL, name = NULL, note = NULL, src = '' WHERE uid = ?1 OR src = 'u:' || ?1`, `UPDATE st_items SET uid0 = NULL WHERE uid0 = ?1`,
  `UPDATE st_notes SET text = replace(${whole}, '<@' || ${did} || '>', 'a tester'),
     users = (SELECT json_group_array(value) FROM json_each(CASE WHEN json_valid(users) THEN users ELSE '[]' END) WHERE value != ${did}) WHERE instr(users, ${did}) > 0 OR instr(text, ${did}) > 0`
];   // Die Zähler in rate_limits gelten bis zum Ende des Tages weiter, dann löscht limit.js sie
const KEEP = new Set(["client_feedback"]);   // hier bleibt der Text ohne Konto stehen
// Zweiter Durchgang: scheitert, wenn es das Konto wieder gibt, und lässt dann alles, wie es ist
const GONE = `INSERT INTO users (id) SELECT id FROM users WHERE id = ?1`;
/** Löscht alles zu einem Konto in einem Zug. Wirft einen Fehler, wenn etwas davon nicht geht; dann ist noch alles da.
 *  again = noch einmal, wenn das Konto schon weg ist: für das, was eine Anfrage noch schrieb, die beim Löschen gerade lief. */
export async function wipe(db, uid, again = false) {
  const have = await schema(db);
  const list = [...(again ? [GONE] : []), ...WIPE.filter(q => fits(q, have)), ...[...have].filter(([t, c]) => c.has("uid") && !KEEP.has(t)).map(([t]) => `DELETE FROM ${t} WHERE uid = ?1`), `DELETE FROM users WHERE id = ?1`];
  await db.batch(list.map(q => db.prepare(q).bind(uid)));
}

// ---------- herausgeben ----------
export const OWN = {
  sessions: "created expires", items: "k t", client_tokens: "label created seen", client_links: "created",
  client_profiles: "region game_uid name cos updated seen", client_caps: "id region game_uid instance name t size", client_coach: "region game_uid instance t data",
  client_board_week: "kind region week game_uid value at", client_club_week: "region week game_uid club updated", club_review: "region week game_uid club value details",
  client_scenes: "id created kind region club topic title body options solution why plan hidden", client_scene_answers: "scene pick at", client_scene_flags: "scene at",
  client_club_topics: "region club week topic", client_forecasts: "mh region sim made played p10 mean p90 score",
  client_wars: "region month game_uid club week at out", client_war_clubs: "region club name at", client_badges: "data",
  client_people: "bio vis show updated hidden ban face extra", client_faces: "id", client_media: "id kind type size at state why", client_social: "code presence seen", client_chat: "room at body hidden", client_chat_seen: "room id",
  client_reports: "target at reason note done", client_help: "at via version lang question report findings answer ok", client_remind: "region game_uid k at title text sent", client_remind_user: "lang t seen fail",
  access_rules: "config rev", sim_access_role: "until_ms",
  st_status: "capture simdata rewards srv ver t", st_claims: "mh srv kind t state pts why", st_ledger: "srv k pts t src mh note first", bot_links: "linked compare t", bot_rank: "joined t",
  com_posts: "id created kind mode ver title body heads team n_com n_sug hidden solved", com_comments: "target created body hidden", com_sugs: "post created body heads team hidden",
  com_reports: "target created reason note done", com_seen: "t"
};
// In diesen Spalten stecken Kennungen anderer. In der Datei steht nur, worum es geht
const about = what => `CASE substr(target, 1, 1) ${Object.entries(what).map(([k, v]) => `WHEN '${k}' THEN '${v}'`).join(" ")} END`;
const place = `CASE substr(room, 1, 2) WHEN 'f:' THEN 'friends' WHEN 'd:' THEN 'private' ELSE room END`;
const SHOW = { client_chat: { room: place }, client_chat_seen: { room: place }, client_reports: { target: about({ m: "message", p: "profile" }) }, com_reports: { target: about({ p: "post", c: "comment", s: "suggestion" }) } };
// Zeilen, an denen auch andere hängen: von ihnen höchstens Name und Freundescode, wie im Client
const other = (t, on) => `${t} JOIN users ON users.id = ${on} LEFT JOIN client_social ON client_social.uid = users.id`, person = { name: "users.name", code: "client_social.code" };
const same = s => Object.fromEntries(s.split(" ").map(c => [c, c]));
export const MORE = {
  users: { cols: same("id name avatar banner accent created seen"), where: "id = ?1" },
  data: { from: "items", cols: same("k v"), where: "uid = ?1 AND v IS NOT NULL" },   // die Hub-Daten selbst, items dazu nur: wann zuletzt geändert
  backups: { from: "(SELECT MIN(id) AS id, t, label, SUM(size) AS size FROM backups WHERE uid = ?1 GROUP BY t)", key: "id", cols: same("id t label size"), where: "1" },   // eine große liegt auf mehreren Zeilen mit derselben Zeit t
  client_friends: { from: other("client_friends", "CASE WHEN client_friends.a = ?1 THEN client_friends.b ELSE client_friends.a END"), key: "client_friends.rowid",
    cols: { ...person, state: "client_friends.state", at: "client_friends.at", mine: "client_friends.a = ?1" }, where: "client_friends.a = ?1 OR (client_friends.b = ?1 AND client_friends.state = 'req')" },
  client_blocks: { from: other("client_blocks", "client_blocks.b"), key: "client_blocks.rowid", cols: { ...person, at: "client_blocks.at" }, where: "client_blocks.a = ?1" },
  client_board: { cols: same("kind region game_uid value extra at"),   // zählt für den, dem das Spielkonto jetzt gehört
    where: `(uid = ?1 AND NOT EXISTS (SELECT 1 FROM client_profiles WHERE ${owner("client_board")})) OR (region, game_uid) IN (SELECT region, game_uid FROM client_profiles WHERE uid = ?1)` },
  client_invites: { cols: same("data at"), where: "src = ?1" },
  client_duels: { cols: { ...same("state server at done"), mine: "CASE WHEN a = ?1 THEN ra ELSE rb END" }, where: "a = ?1 OR b = ?1" },
  client_feedback: { cols: same("at kind text page version lang status note"), where: "uid = ?1 OR src = 'u:' || ?1" },
  client_feedback_file: { from: "client_feedback_file JOIN client_feedback ON client_feedback.id = client_feedback_file.id", key: "client_feedback_file.id",
    cols: { id: "client_feedback_file.id", at: "client_feedback_file.at", report: "client_feedback_file.report", shot: "client_feedback_file.shot" }, where: "uid = ?1 OR src = 'u:' || ?1" },
  st_items: { cols: same("srv k t0"), where: "uid0 = ?1" },
  rate_limits: { cols: same("k n ends"), where: "who = ?1", key: "ends" }   // hat keine rowid
};
export const PARTS = {
  client_cap_parts: "Stücke zu client_caps, in der Datei unter files", client_media_parts: "Stücke zu client_media, in der Datei unter files",
  client_link_strict: "Prüfwert zu einem Anmelde-Code", st_notes: "Meldungen des Bots über mehrere Leute; was die Person angeht, steht in st_ledger"
};
export const OHNE = {
  priv_files: "Bilder der privaten Extrafigur des Inhabers",
  bot_token: "Prüfwert des Bot-Schlüssels", rate_salt: "Zufallswert des Tages", stat_days: "Tagessummen der Besucherzählung", shares: "geteilte Teams, ohne Absender",
  caps: "Match-Mitschnitte aus der Android-App, ohne Konto", cap_parts: "Stücke dazu", client_extras: "Zusatzdateien für den Client", client_extra_parts: "Stücke dazu", client_youtube: "neue Videos",
  client_simdata: "Match-Daten ohne Namen und Konto", client_simdata_parts: "Stücke dazu", client_simdata_sum: "Summen darüber", client_seen_srv: "Spielserver", client_seen_mg: "Match Guess", client_seen_rep: "Zählung dazu", client_seen_teams: "Teams aus Matches, ohne Namen", client_seen_cards: "Karten dazu",
  client_war_final: "Monatsergebnis, nur Clubs", st_scans: "Prüfung eines Matches", st_proofs: "Belege aus einem Match", st_excerpts: "Ausschnitte dazu", st_checks: "Stand des Prüfers", st_marks: "Lesezeichen dazu", st_tries: "Versuche des Prüfers", st_texts: "fertige Übersicht, nur Summen",
  csp_reports: "Meldungen des Browsers, nur Tageszahlen", status_note: "Zustand der Dienste", status_log: "Verlauf dazu", status_err: "Fehler je Stunde", status_use: "Zeilen, die der Hub am Tag liest und schreibt"
};

// Abfragen in einem Zug. cost.rows sagt danach, wie viele Zeilen die Datenbank dafür angesehen hat
const ask = async (db, cost, list) => list.length ? (await db.batch(list.map(([q, ...a]) => db.prepare(q).bind(...a)))).map(r => { cost.rows += r.meta?.rows_read || 0; return r.results || []; }) : [];
const HAVE = memo(600e3), known = (db, cost) => HAVE.get(db, "schema", () => schema(db, cost));   // für jedes Stück noch einmal nachzusehen, wären jedes Mal 500 Zeilen
const PAGE = 400_000, SLICE = 500_000;   // Zeichen je Antwort: so bleibt jeder Aufruf unter der Rechenzeit des kostenlosen Tarifs (10 ms)
/** Eine Quelle für die Datei: Abfrage der Zeilen und ihrer Größe. Spalten, die es (noch) nicht gibt, fehlen einfach. */
function source(t, have) {
  const m = MORE[t] || { cols: { ...same(OWN[t]), ...SHOW[t] }, where: "uid = ?1" }, { from = t, key = "rowid" } = m;
  const rest = `FROM ${from} WHERE (${m.where})`; if (!fits(rest, have)) return null;
  const cols = Object.entries(m.cols).filter(([c]) => (MORE[t] && t !== "users") || have.get(t).has(c))   // users: Spalten kommen erst mit der Zeit dazu;
  return { t, rows: `SELECT ${cols.map(([c, x]) => `${x} AS "${c}"`).join(", ")} ${rest}`, key,
    // Seiten zu höchstens PAGE Zeichen: x = was vor dieser Zeile kommt
    size: `SELECT MIN(r) AS a, MAX(r) AS b, COUNT(*) AS n, SUM(s) AS size FROM (SELECT r, s, SUM(s) OVER (ORDER BY r) - s AS x FROM (SELECT ${key} AS r, LENGTH(json_array(${cols.map(c => c[1]).join(", ")})) AS s ${rest})) GROUP BY x / ${PAGE} ORDER BY a` };
}
const NAMES = [...Object.keys(MORE), ...Object.keys(OWN)];

// Was zu groß für eine Zeile in der Datei ist: [Liste der Dateien, ein Stück davon]. Bilder und Gepacktes kommen als Hex-Text, sonst
// müsste der Server jedes Byte einzeln umrechnen
const parts = c => `(LENGTH(${c}) + ${SLICE - 1}) / ${SLICE}`, slice = c => `substr(${c}, 1 + ?3 * ${SLICE}, ${SLICE})`;
const FILES = {
  backups: [`SELECT 'backups/' || MIN(id) AS name, 'application/json' AS type, SUM(${parts("data")}) AS parts FROM backups WHERE uid = ?1 GROUP BY t`,
    `SELECT substr(data, 1 + (?3 - n) * ${SLICE}, ${SLICE}) AS x FROM (SELECT data, p, SUM(p) OVER (ORDER BY id) - p AS n FROM (SELECT id, data, ${parts("data")} AS p FROM backups WHERE uid = ?1 AND t = (SELECT t FROM backups WHERE uid = ?1 AND id = ?2))) WHERE ?3 >= n AND ?3 < n + p`],
  client_caps: [`SELECT 'client_caps/' || client_caps.id AS name, 'application/json' AS type, COUNT(*) AS parts FROM client_caps JOIN client_cap_parts ON cap_id = client_caps.id WHERE uid = ?1 GROUP BY client_caps.id`,
    `SELECT data AS x FROM client_caps JOIN client_cap_parts ON cap_id = client_caps.id WHERE uid = ?1 AND client_caps.id = ?2 AND n = ?3`],
  client_media: [`SELECT 'client_media/' || client_media.id AS name, type, COUNT(*) AS parts FROM client_media JOIN client_media_parts ON client_media_parts.id = client_media.id WHERE uid = ?1 GROUP BY client_media.id`,
    `SELECT hex(data) AS x FROM client_media JOIN client_media_parts ON client_media_parts.id = client_media.id WHERE uid = ?1 AND client_media.id = ?2 AND n = ?3`],
  com_posts: [`SELECT 'com_posts/' || id AS name, 'application/gzip' AS type, ${parts("snap")} AS parts FROM com_posts WHERE uid = ?1 AND snap IS NOT NULL`, `SELECT hex(${slice("snap")}) AS x FROM com_posts WHERE uid = ?1 AND id = ?2`]
};

/** Alles zu einem Konto: {tables: {Tabelle: Zeilen}, pages, files}. Mit paged stehen nur die kleinen Tabellen gleich drin, der Rest als
 *  pages [Tabelle, von, bis, Zeilen] (siehe page). files [{name, type, parts}] kommen immer einzeln (siehe piece). */
export async function head(db, uid, paged, cost = { rows: 0 }) {
  HAVE.drop("schema"); const have = await known(db, cost), run = qs => ask(db, cost, qs.map(q => [q, uid]));
  let list = NAMES.map(t => source(t, have)).filter(Boolean); const tables = Object.fromEntries(NAMES.map(t => [t, []])), pages = [];
  if (paged) {
    const cut = await run(list.map(s => s.size)); let left = PAGE;
    const sized = list.map((s, i) => ({ s, cut: cut[i], size: cut[i].reduce((a, p) => a + p.size, 0) })).filter(x => x.size).sort((x, y) => x.size - y.size);
    list = sized.filter(x => (left -= x.size) >= 0).map(x => x.s);
    for (const { s, cut } of sized.slice(list.length)) for (const p of cut) pages.push([s.t, p.a, p.b, p.n]);
  }
  const files = Object.values(FILES).map(f => f[0]).filter(q => fits(q, have)), got = await run([...list.map(s => `${s.rows} ORDER BY ${s.key}`), ...files]);
  list.forEach((s, i) => { tables[s.t] = got[i]; });
  return { tables, pages, files: got.slice(list.length).flat() };
}
/** Eine Seite einer großen Tabelle, null = gibt es nicht. */
export async function page(db, uid, t, a, b, cost = { rows: 0 }) {
  const s = NAMES.includes(t) && source(t, await known(db, cost));
  return s ? (await ask(db, cost, [[`${s.rows} AND ${s.key} BETWEEN ?2 AND ?3 ORDER BY ${s.key}`, uid, a, b]]))[0] : null;
}
/** Ein Stück einer Datei als Text, null = gibt es nicht (oder gehört jemand anderem). */
export async function piece(db, uid, name, n, cost = { rows: 0 }) {
  const [t, id] = name.split("/"), f = Object.hasOwn(FILES, t) && FILES[t];
  const r = f && fits(f[1], await known(db, cost)) && (await ask(db, cost, [[f[1], uid, id || "", n]]))[0][0];
  return r && r.x || null;
}
