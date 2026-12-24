// „Daten herunterladen“ und „Konto löschen“ in der echten Cloudflare-Laufzeit (wrangler pages dev), mit einem Ausfall mittendrin (23.12.2026).
// Dieselbe Geschichte wie in loeschen-test.mjs, nur mit Cloudflares eigener Datenbank statt eines Nachbaus. Einrichtung: tools/acct/README.md
//   node tools/acct/loeschen-echt.mjs --kopie <Ordner>          legt einen Zugang zur Test-Datenbank in eine Kopie des Repos, nie ins Repo selbst
//   node tools/acct/loeschen-echt.mjs http://127.0.0.1:8788     anlegen, herunterladen, Ausfall, löschen, in jeder Tabelle nachsehen
//   node tools/acct/loeschen-echt.mjs --tabellen <Datei>        passt chat-api/konto.js zu den Tabellen der echten Datenbank? Die Datei ist die Antwort
//                                                               auf  SELECT name, sql FROM sqlite_master WHERE type = 'table'  als JSON (keine Daten von Leuten)
import fs from "node:fs"; import path from "node:path"; import { gunzipSync } from "node:zlib";
import { welt, plain, spuren } from "./konto-daten.mjs";
import { OWN, MORE, PARTS, OHNE, wipe, head, page, piece } from "../../chat-api/konto.js";
import { fakeD1 } from "../client/d1.mjs";
const [arg = "", dir = ""] = process.argv.slice(2);
if (arg === "--kopie") {
  if (!fs.existsSync(path.join(dir, "functions/api")) || fs.existsSync(path.join(dir, ".git"))) { console.error("Bitte eine Kopie des Repos ohne .git angeben: in dieser Kopie darf jeder alles mit der Datenbank machen."); process.exit(2); }
  fs.writeFileSync(path.join(dir, "functions/api/zz-sql.js"), `export const onRequestPost = async ({ request, env }) => { const db = env.ACCOUNTS_DB; try { return Response.json((await db.batch((await request.json()).map(([q, ...a]) => a.length ? db.prepare(q).bind(...a) : db.prepare(q)))).map(r => r.results)); } catch (e) { return new Response(e.message, { status: 500 }); } };\n`);
  console.log("Zugang liegt in " + dir); process.exit(0);
}
if (arg === "--tabellen") {   // leere Tabellen wie in der echten Datenbank anlegen und alles einmal darauf laufen lassen: fehlt eine Spalte, sagt es die Datenbank
  const such = x => x && x.sql ? [x] : x && typeof x === "object" ? Object.values(x).flatMap(such) : [], { db, raw } = fakeD1({ slow: false }), da = such(JSON.parse(fs.readFileSync(dir, "utf8"))).filter(t => !/^(sqlite|_cf)_/.test(t.name));
  for (const t of da) raw.exec(t.sql);
  const namen = da.map(t => t.name), kennt = [OWN, MORE, PARTS, OHNE].flatMap(l => Object.keys(l)).filter(t => t !== "data"); let bad = 0;
  const lauf = (was, f) => f().then(() => console.log("ok   " + was), e => { bad++; console.log(`FAIL ${was}: ${e.message}`); });
  await lauf("löschen", () => wipe(db, "d1")); await lauf("löschen, zweiter Durchgang", () => wipe(db, "d1", true)); await lauf("herunterladen", () => head(db, "d1", false)); await lauf("herunterladen, großes Konto", () => head(db, "d1", true));
  for (const t of Object.keys({ ...OWN, ...MORE })) await page(db, "d1", t, 0, 1).catch(e => { bad++; console.log(`FAIL herunterladen, ${t}: ${e.message}`); });
  for (const t of ["backups", "client_caps", "client_media", "com_posts"]) await lauf("herunterladen, Dateien aus " + t, () => piece(db, "d1", t + "/1", 0));
  const nur = (was, l) => l.length && console.log(`${was}: ${l.join(", ")}`);
  console.log(`${namen.length} Tabellen`); nur("in der Datenbank, aber nicht in konto.js (gelöscht wird dort nach der Spalte uid)", namen.filter(t => !kennt.includes(t))); nur("in konto.js, aber noch nicht in der Datenbank", kennt.filter(t => !namen.includes(t)));
  process.exit(bad || !namen.includes("users") ? 1 : 0);
}
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(arg)) { console.error("Aufruf: node tools/acct/loeschen-echt.mjs http://127.0.0.1:8788 (nur ein Server auf diesem Rechner)"); process.exit(2); }

let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; }, list = x => x.length ? ": " + x.join(", ") : "";
const W = await welt({ base: arg }); await W.leben(); const { A, B, Z } = W, alle = W.alleZeilen, del = () => W.call("/api/acct/delete", { who: A, body: { confirm: "DELETE" } });
ok(!W.broken.length, "alle Dienste benutzt" + W.broken.map(x => "\n       " + x).join(""));
const vorher = await alle(), leer = Object.keys({ ...OWN, ...MORE }).filter(t => t !== "data" && !(vorher[t] && spuren({ [t]: vorher[t] }, A.marks).length)), treffer = spuren(vorher, A.marks);
ok(!leer.length, `${Object.keys(vorher).length} Tabellen, Anna steht in jeder, die zu Konten gehört (${treffer.length} Spalten)${list(leer)}`);

const { out, m } = await W.datei(A), fehlt = Object.keys(OWN).filter(t => out.tables[t].length !== vorher[t].filter(q => q.uid === A.uid).length);
ok(!fehlt.length && out.files.length === 4 && out.data["hfh:own"] === '{"chars":[1]}' && gunzipSync(out.files.find(f => /com_posts/.test(f.name)).data).toString() === "Konto " + A.name, `heruntergeladen: alle Zeilen, 4 Dateien, ${m.calls} Aufrufe${list(fehlt)}`);
const fremd = [B, Z, W.C, W.emder].flatMap(p => p.marks).filter(x => plain({ ...out, tables: { ...out.tables, client_friends: [], client_blocks: [] } }).includes(x)); ok(!fremd.length, "nichts von anderen darin" + list(fremd));

await W.sql(`CREATE TRIGGER kaputt BEFORE DELETE ON com_posts BEGIN SELECT RAISE(ABORT, 'kaputt'); END`);
let r = await del(); const danach = await alle(), anders = Object.keys(vorher).filter(t => !/^(rate_limits|status_use)$/.test(t) && plain(vorher[t]) !== plain(danach[t]));
ok(r.s === 500 && r.j.error === "not_deleted" && !r.h.get("set-cookie") && !anders.length && (await W.call("/api/acct/me", { who: A })).j.user, `Ausfall mitten im Löschen: ${r.s} ${r.t}, noch alles da, weiter angemeldet${list(anders)}`);
await W.sql(`DROP TRIGGER kaputt`);

const t0 = Date.now(); r = await del(); const ms = Date.now() - t0, rest = spuren({ ...await alle(), rate_limits: [] }, A.marks);   // die Zähler des Tages bleiben bis morgen
ok(r.s === 200 && r.j.ok && !rest.length, `gelöscht in ${ms} ms: kein Treffer in ${Object.keys(vorher).length} Tabellen${list(rest)}`);
const lose = await W.sql(`SELECT (SELECT COUNT(*) FROM client_cap_parts WHERE cap_id NOT IN (SELECT id FROM client_caps)) + (SELECT COUNT(*) FROM client_media_parts WHERE id NOT IN (SELECT id FROM client_media)) AS n`); ok(lose[0].n === 0, "keine losen Stücke von Mitschnitten und Bildern");
ok((await W.call("/api/acct/me", { who: A })).j.user === null && (await W.call("/api/client/me", { who: A, as: "client" })).s === 401 && (await W.cl(B, "social")).j.friends.length === 1, "Anna ist überall abgemeldet, Bodo hat noch seine Freundin Zoe");
await W.sql(`INSERT INTO client_remind_user (uid, lang, t) VALUES (?, 'de', 1)`, A.uid); let s = 0; while (s < 35 && (await W.sql(`SELECT 1 FROM client_remind_user WHERE uid = ?`, A.uid)).length) { await new Promise(k => setTimeout(k, 1000)); s++; }
ok(s < 35, `was danach noch ankam, ist nach ${s} Sekunden auch weg`);
console.log(fails ? `${fails} FEHLER` : "alles ok"); process.exit(fails ? 1 : 0);
