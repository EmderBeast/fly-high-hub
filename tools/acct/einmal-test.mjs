// Test für das einmalige Aufräumen (chat-api/einmal.js), verschwindet mit ihm. Ist von einem Konto nur noch der Rest da, kommt genau dasselbe
// heraus wie bei „Konto löschen“, und das Zählen nennt vorher genau die Zahlen. Gibt es keine Reste, ändert sich nichts.
// Aufruf: node --no-warnings tools/acct/einmal-test.mjs
import { welt, plain, spuren } from "./konto-daten.mjs";
import { wipe } from "../../chat-api/konto.js";
import { plan, zaehlen, REGELN, GANZ, BLEIBT, ALT, GRENZE } from "../../chat-api/einmal.js";
import { onRequest } from "../../functions/api/einmal.js";
import { DatabaseSync } from "node:sqlite";

let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
const W = await welt(); await W.leben(); await Promise.all(W.late.splice(0)); const { raw, A } = W;
const TABS = `SELECT name, sql FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name`, namen = d => new Set(d.prepare(TABS).all().map(t => t.name));
/** Eine Kopie der Datenbank mit denselben Zeilennummern. */
const kopie = () => { const k = new DatabaseSync(":memory:"); for (const { name, sql } of raw.prepare(TABS).all()) { k.exec(sql); const r = /WITHOUT ROWID/i.test(sql) ? "" : "rowid AS rowid, ";
  for (const z of raw.prepare(`SELECT ${r}* FROM ${name}`).all()) k.prepare(`INSERT INTO ${name} (${Object.keys(z)}) VALUES (${Object.keys(z).map(() => "?")})`).run(...Object.values(z)); } return k; };
const alles = d => Object.fromEntries(d.prepare(TABS).all().map(t => [t.name, d.prepare(`SELECT * FROM ${t.name}`).all()])), bild = o => Object.fromEntries(Object.entries(o).map(([t, l]) => [t, l.map(plain).sort()]));
const anders = (x, y) => Object.keys({ ...x, ...y }).filter(t => plain(x[t]) !== plain(y[t])).map(t => `\n       ${t}: ${plain((x[t] || []).filter(z => !(y[t] || []).includes(z)))} → ${plain((y[t] || []).filter(z => !(x[t] || []).includes(z)))}`.slice(0, 400));
// D1 im Kleinen für die Kopie: prepare().all(), batch() in einem Zug
const d1 = d => { const st = q => ({ q, all: async () => ({ results: d.prepare(q).all(), meta: { rows_read: 1 } }) }); return { prepare: st, batch: async l => Promise.all(l.map(s => s.all())) }; };
const zahlen = async d => (await zaehlen(d1(d))).n;
/** Zählen, löschen, noch einmal zählen. → [vorher, danach, geänderte Zeilen je Anweisung (-1 = ganze Tabelle), Plan] */
const lauf = async d => { const p = plan(namen(d)), vorher = await zahlen(d), n = []; d.exec("BEGIN"); for (const { tun } of p) { const c = d.prepare(tun).run().changes; n.push(/^DROP/.test(tun) ? -1 : Number(c)); } d.exec("COMMIT"); return [vorher, await zahlen(d), n, p]; };
raw.prepare(`UPDATE st_notes SET posted = 1`).run();
raw.exec(`INSERT OR REPLACE INTO access_rules (uid, config, rev) VALUES ('*', '{"x":1}', 3), ('d123', '{"y":1}', 1); INSERT OR REPLACE INTO sim_access_role (uid, until_ms) VALUES ('d123', 99)`);   // d123 kennt nur der Bot
raw.exec(`INSERT INTO client_seen_rep (ls, term, day, fix, k, t) VALUES ('x:1', 1, 1, 'f', '4a:heute', 5), ('x:1', 1, 1, 'f', '6a:heute', 5), ('x:1', 1, 1, 'f', 'a:gestern', 5)`);

// ---------- jede Tabelle mit uid ist eingeordnet ----------
{ const mit = [...namen(raw)].filter(t => raw.prepare(`SELECT 1 FROM pragma_table_info(?) WHERE name = 'uid'`).get(t)), offen = mit.filter(t => ![...REGELN.map(r => r[0]), ...BLEIBT, ...ALT].includes(t));
  ok(!offen.length && mit.length > 35, `alle ${mit.length} Tabellen mit uid sind eingeordnet ${offen}`); ok(!BLEIBT.some(t => REGELN.some(r => r[0] === t)) && GANZ.every(t => mit.includes(t)), "was bleiben soll, hat keine Regel"); }

// ---------- nichts übrig: es ändert sich nichts ----------
{ const k = kopie(), s = bild(alles(k)), [v] = await lauf(k), x = anders(s, bild(alles(k))).filter(t => !/client_rate|com_rate/.test(t)); ok(!x.length && v.every(([t, n]) => !n || ALT.includes(t)), "ohne Reste: alles 0, nichts ändert sich, nur die Zähler von früher sind weg" + x.join("")); }

// ---------- von Anna fehlt nur die Zeile in users, alles andere ist noch da ----------
const k = kopie(); k.prepare(`DELETE FROM users WHERE id = ?`).run(A.uid); k.prepare(`UPDATE client_war_clubs SET uid = NULL WHERE uid = ?`).run(A.uid);   // so stand ein Clubname nach dem Löschen früher da
k.exec(`CREATE TABLE share_rate (day INTEGER, iph TEXT, n INTEGER); INSERT INTO share_rate VALUES (1, 'x', 1), (1, 'y', 2); INSERT INTO client_seen_rep (ls, term, day, fix, k, t) VALUES ('x:1', 1, 1, 'f', '4beef', 3), ('x:1', 1, 1, 'f', '6cafe', 4)`);
const info = (await zaehlen(d1(k))).info, [vorher, danach, n, p] = await lauf(k); await wipe(W.db, A.uid);   // im Original löscht Anna ihr Konto ganz normal
const ist = alles(k), soll = alles(raw), ohne = o => { const c = { ...o }; for (const t of ["rate_limits", "rate_salt", "bot_links", "bot_rank", "access_rules", "sim_access_role", "st_notes", "client_rate", "com_rate", "client_seen_rep"]) delete c[t]; c.st_ledger = c.st_ledger.filter(z => z.uid !== A.uid); return bild(c); };
{ const x = anders(ohne(soll), ohne(ist)); ok(!x.length, `danach steht in ${Object.keys(ohne(ist)).length} Tabellen genau dasselbe wie nach „Konto löschen“` + x.join("")); }
{ const x = spuren(ist, A.marks).filter(t => !/^(bot_links|bot_rank|access_rules|sim_access_role|st_ledger|rate_limits)\./.test(t)); ok(!x.length, "nirgends mehr eine Spur von Anna" + x.map(t => " " + t)); }
ok(ist.st_ledger.filter(z => z.uid === A.uid).every(z => z.src === "grant") && ist.bot_links.length === 2, "von Hand vergebene Punkte und die Wahl beim Bot bleiben: dafür braucht man kein Hub-Konto");
ok(["*", "d123"].every(u => ist.access_rules.some(z => z.uid === u)) && ist.sim_access_role.some(z => z.uid === "d123"), "die Regeln für alle und für einzelne Leute bleiben");
ok(!ist.st_notes.length && !("share_rate" in ist) && !("client_rate" in ist), "Meldungen des Bots über Anna, die schon im Discord stehen, und die Zähler von früher sind weg");
{ const r = ist.client_seen_rep.filter(z => z.ls === "x:1").map(z => z.k); ok(r.length === 5 && ["4a:heute", "6a:heute", "a:gestern"].every(x => r.includes(x)) && r.filter(x => /^alt:\d+$/.test(x)).length === 2, "alte Kennungen sind nur noch Nummern, die von heute bleiben: " + r); }
{ const falsch = n.map((x, i) => [p[i].tun, x, vorher[i][1]]).filter(([, x, y]) => x >= 0 && x !== y), viele = vorher.filter(v => v[1]).length; ok(vorher.length === n.length && !falsch.length && viele > 25, `das Zählen nennt vorher genau die Zahlen (${viele} Regeln mit Zeilen)` + falsch.map(f => "\n       " + f[0].slice(0, 90) + ": " + f.slice(1))); }
ok(danach.every(x => !x[1]), "noch einmal gezählt: überall 0");
ok(info.gone === 1 && info.users === ist.users.length, `ein Konto fehlt, ${info.users} sind da`);

// ---------- der Dienst ----------
{ const s = plain(alles(raw)), ruf = (url = "https://x/api/einmal", method = "GET") => onRequest({ request: new Request(url, { method }), env: W.env });
  const r = await ruf(), j = await r.json(), nur = x => { const o = { ...x }; delete o.rate_limits; delete o.rate_salt; return plain(o); };
  ok(r.status === 200 && j.n.length > 40 && j.n.every(x => x.length === 2 && Number.isInteger(x[1])) && Object.values(j.info).every(x => x === null || Number.isInteger(x)), "Antwort: nur Zahlen je Tabelle");
  ok(!A.marks || !spuren({ antwort: [{ t: JSON.stringify(j) }] }, A.marks).length, "keine Kennung in der Antwort"); ok(nur(JSON.parse(s)) === nur(alles(raw)), "der Dienst ändert nichts");
  ok((await ruf(undefined, "DELETE")).status === 405 && (await ruf("https://abc.fly-high-hub.pages.dev/api/einmal")).status === 404, "andere Wege gibt es nicht, und nur auf der richtigen Seite");
  for (let i = 0; i < 11; i++) await ruf(); ok((await ruf()).status === 429, "höchstens zwölfmal am Tag"); }

// ---------- wirklich aufräumen, genau einmal ----------
{ const post = (url = "https://x/api/einmal") => onRequest({ request: new Request(url, { method: "POST" }), env: W.env }), OHNE = t => ({ ...GRENZE, rate_limits: 1, rate_salt: 1 })[t] === undefined, rest = o => plain(Object.fromEntries(Object.entries(o).filter(([t]) => OHNE(t))));
  raw.exec(`CREATE TABLE share_rate (day INTEGER, iph TEXT, n INTEGER); INSERT INTO share_rate VALUES (1, 'x', 1); INSERT INTO client_seen_rep (ls, term, day, fix, k, t) VALUES ('x:1', 1, 1, 'f', '4beef', 3), ('x:1', 1, 1, 'f', '6cafe', 4); DELETE FROM client_rate; DELETE FROM com_rate`);
  const v = alles(raw), steht = async (r, s, wo) => { const n = alles(raw); ok(r.status === s && rest(n) === rest(v) && plain(n.client_seen_rep) === plain(v.client_seen_rep) && "share_rate" in n, wo); };
  await steht(await post("https://abc.fly-high-hub.pages.dev/api/einmal"), 404, "auf einer Vorschau passiert nichts");
  raw.exec(`INSERT INTO share_rate VALUES (1, 'y', 1)`); v.share_rate = alles(raw).share_rate; const zuviel = await post(); await steht(zuviel, 409, "mehr Zeilen als gezählt: nichts passiert"); ok(plain((await zuviel.json()).zuviel) === `[["share_rate",2]]`, "und es steht da, wo");
  raw.exec(`DELETE FROM share_rate WHERE iph = 'y'; CREATE TRIGGER kaputt BEFORE UPDATE ON client_seen_rep BEGIN SELECT RAISE(ABORT, 'kaputt'); END`); await steht(await post(), 500, "Fehler mittendrin: ganz oder gar nicht"); raw.exec(`DROP TRIGGER kaputt`);
  const rs = await Promise.all([post(), post(), post()]), gut = rs.filter(r => r.status === 200), n = alles(raw);
  ok(gut.length === 1 && rs.filter(r => r.status === 410).length === 2, "dreimal zugleich: es läuft genau einmal"); const j = await gut[0].json();
  ok(plain(j.getan.find(x => x[0] === "client_seen_rep")) === `["client_seen_rep",2]` && !ALT.some(t => t in n) && rest(n) === rest(v), "alte Kennungen und Zähler sind weg, in allen anderen Tabellen steht dasselbe wie vorher");
  ok(plain(n.client_seen_rep.map(z => z.k).filter(k => /:heute|:gestern/.test(k))) === plain(["4a:heute", "6a:heute", "a:gestern"]) && !n.client_seen_rep.some(z => !z.k.includes(":")) && n.client_seen_rep.length === v.client_seen_rep.length, "keine Meldung geht verloren");
  ok((await post()).status === 410, "ein zweites Mal geht es nicht"); }
{ const t = namen(raw); t.delete("client_wars"); ok(!plan(t).some(r => /client_wars/.test(r.zaehlen)), "fehlt eine Tabelle, fehlen nur die Regeln dazu"); }
console.log(fails ? `${fails} FEHLER` : "alles ok"); process.exit(fails ? 1 : 0);
