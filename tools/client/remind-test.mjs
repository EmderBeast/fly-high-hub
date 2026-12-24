// Test für functions/api/client/remind.js und functions/api/bot/remind.js ohne wrangler: D1-Nachbau auf node:sqlite.
// Aufruf: node tools/client/remind-test.mjs
import { fakeD1 } from "./d1.mjs";
import { onRequest as client, DAY_MAX, MSG_ITEMS, LATE_S, LIST_MAX } from "../../functions/api/client/remind.js";
import { onRequest as bot } from "../../functions/api/bot/remind.js";
const { db, raw } = fakeD1({ slow: false });
raw.exec(`CREATE TABLE users (id TEXT PRIMARY KEY, name TEXT, avatar TEXT); CREATE TABLE client_tokens (id INTEGER PRIMARY KEY, th TEXT, uid TEXT, seen INTEGER)`);
const sha = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, "0")).join("");
const TOK = { a: "a".repeat(30), b: "b".repeat(30), c: "c".repeat(30) };
const UID = { a: "d111111111111111111", b: "d222222222222222222", c: "x-no-discord" };
for (const u of ["a", "b", "c"]) {
  raw.prepare(`INSERT INTO users VALUES (?, ?, '')`).run(UID[u], "Test " + u);
  raw.prepare(`INSERT INTO client_tokens (th, uid, seen) VALUES (?, ?, ${Date.now()})`).run(await sha(TOK[u]), UID[u]);
}
const KEY = "k".repeat(32), env = { ACCOUNTS_DB: db, HFH_BOT_KEY: KEY };
let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
const call = async (who, method = "GET", body) => {
  const r = await client({ env, request: new Request("https://x/api/client/remind", {
    method, headers: who ? { authorization: "Bearer " + TOK[who] } : {}, body: body ? JSON.stringify(body) : undefined }) });
  return { s: r.status, j: await r.json() };
};
const botCall = async (body, key = KEY) => {
  const r = await bot({ env, request: new Request("https://x/api/bot/remind", { method: "POST", headers: { authorization: "Bearer " + key }, body: JSON.stringify(body) }) });
  return { s: r.status, j: await r.json() };
};
const now = Math.floor(Date.now() / 1000);
const plan = (list, more = {}) => Object.assign({ v: 1, region: "gl", game_uid: "123456", lang: "de", seen: now - 600, list }, more);
const E = (k, at, text = "Exercising ist voll (2/2)") => ({ k, at, title: "Exercising", text });

ok((await call(null)).s === 401, "ohne Token abgelehnt");
ok((await call("c")).s === 403, "Hub-Konto ohne Discord: abgelehnt (der Bot könnte nicht schreiben)");
ok((await call("a")).j.on === false, "ab Werk aus: nichts gespeichert");
ok((await botCall({ op: "claim" }, "x".repeat(32))).s === 401, "Bot-Teil nur für den Bot");
ok((await botCall({ op: "claim" })).j.items.length === 0, "nichts fällig");
let r = await call("a", "PUT", plan([E("exfull:1", now - 10), E("peak:1", now + 3600, "Peak: 3 Angriffe übrig"), E("old:1", now - 5000), E("far:1", now + 30 * 86400)]));
ok(r.s === 200 && r.j.planned === 2, "Plan gespeichert, Vergangenes und zu Fernes ausgelassen");
r = (await call("a")).j;
ok(r.on && r.planned === 2 && r.next === now - 10 && r.sent.length === 0 && r.dm_fail === null, "Stand für den Client");
ok((await call("a", "PUT", plan([{ k: "x y", at: now, text: "t" }]))).s === 400 && (await call("a", "PUT", plan([{ k: "abc", at: now }]))).s === 400 &&
   (await call("a", "PUT", plan([], { region: "xx" }))).s === 400 && (await call("a", "PUT", plan([], { game_uid: "ab" }))).s === 400, "kaputte Pläne abgelehnt");
ok((await call("a", "PUT", plan(Array.from({ length: LIST_MAX + 1 }, (_, i) => E("k:" + i, now + i))))).s === 400, "zu viele Einträge abgelehnt");
ok((await call("a")).j.planned === 2, "ein abgelehnter Plan ändert nichts");
let c = (await botCall({ op: "claim" })).j.items;
ok(c.length === 1 && c[0].discord === "111111111111111111" && c[0].text === "Exercising ist voll (2/2)" && c[0].lang === "de" && c[0].seen === now - 600, "fällig: nur der eine, mit Discord-ID, Sprache und letztem Login");
ok((await botCall({ op: "claim" })).j.items.length === 0, "kommt kein zweites Mal");
r = await call("a", "PUT", plan([E("exfull:1", now - 5), E("peak:1", now - 1, "Peak: 3 Angriffe übrig"), E("mg:1", now + 60)]));
ok(r.j.planned === 2 && (await call("a")).j.sent.join() === "exfull:1", "neuer Plan: Verschicktes bleibt verschickt, der Client erfährt es");
c = (await botCall({ op: "claim" })).j.items;
ok(c.length === 1 && c[0].text.startsWith("Peak"), "geänderte Zeit gilt (Peak jetzt fällig)");
// @ und Links entschärfen
await call("b", "PUT", plan([E("ping:1", now - 1, "@everyone schau https://boese.example")], { game_uid: "777", lang: "en" }));
c = (await botCall({ op: "claim" })).j.items;
ok(c.length === 1 && !c[0].text.includes("@everyone") && !c[0].text.includes("https://") && c[0].discord === "222222222222222222", "kein Ping, kein klickbarer Link");
// Direktnachricht ging nicht: 6 Stunden auslassen, Client sieht es
ok((await botCall({ op: "fail", discord: "222222222222222222" })).s === 200 && (await call("b")).j.dm_fail >= now, "DM-Fehler gemerkt");
await call("b", "PUT", plan([E("b:2", now - 1)], { game_uid: "777" }));
ok((await botCall({ op: "claim" })).j.items.length === 0 && (await call("b")).j.planned === 0, "nach DM-Fehler wird nicht weiter versucht");
await botCall({ op: "ok", discord: "222222222222222222" });
await call("b", "PUT", plan([E("b:3", now - 1)], { game_uid: "777" }));
c = (await botCall({ op: "claim" })).j.items;
ok(c.length === 1 && c[0].was_fail === false && (await call("b")).j.dm_fail === null, "nach 'ok' geht es wieder");
raw.prepare(`UPDATE client_remind_user SET fail = ? WHERE uid = ?`).run(now - 7 * 3600, UID.b);
await call("b", "PUT", plan([E("b:4", now - 1)], { game_uid: "777" }));
c = (await botCall({ op: "claim" })).j.items;
ok(c.length === 1 && c[0].was_fail === true, "6 Stunden nach einem DM-Fehler: neuer Versuch, als 'war Fehler' markiert");
await botCall({ op: "ok", discord: "222222222222222222" });
ok((await botCall({ op: "fail", discord: "abc" })).s === 400 && (await botCall({ op: "nix" })).s === 400, "kaputte Bot-Aufrufe abgelehnt");
// zu alt (Bot war aus): still verwerfen
raw.prepare(`INSERT INTO client_remind (uid, region, game_uid, k, at, title, text, sent) VALUES (?, 'gl', '123456', 'late:1', ?, '', 'zu spät', 0)`).run(UID.a, now - LATE_S - 60);
ok((await botCall({ op: "claim" })).j.items.length === 0 && raw.prepare(`SELECT sent FROM client_remind WHERE k = 'late:1'`).get().sent === -1, "älter als 3 Stunden: nicht mehr geschickt");
// gleichzeitig Fälliges = eine Nachricht mit höchstens 10 Zeilen
await call("a", "PUT", plan(Array.from({ length: 14 }, (_, i) => E("many:" + i, now - 1))));
c = (await botCall({ op: "claim" })).j.items;
ok(c.length === MSG_ITEMS && new Set(c.map(x => x.discord)).size === 1 && (await call("a")).j.planned === 0, `gleichzeitig Fälliges: eine Nachricht mit höchstens ${MSG_ITEMS} Zeilen, der Rest verfällt`);
// Tagesgrenze: zählt Nachrichten, nicht Zeilen
const msgs = () => raw.prepare(`SELECT COUNT(DISTINCT sent) AS n FROM client_remind WHERE uid = ? AND sent > 0`).get(UID.a).n;
for (let i = 0; msgs() < DAY_MAX && i < 30; i++) raw.prepare(`INSERT INTO client_remind (uid, region, game_uid, k, at, title, text, sent) VALUES (?, 'gl', '123456', ?, ?, '', 'alt', ?)`).run(UID.a, "fill:" + i, now - 100, now - 1000 - i);
await call("a", "PUT", plan([E("over:1", now - 1)]));
ok(msgs() === DAY_MAX && (await botCall({ op: "claim" })).j.items.length === 0, `höchstens ${DAY_MAX} Nachrichten je Person in 24 Stunden`);
// zweites Spielkonto, Grenze der Spielkonten
ok((await call("a", "PUT", plan([E("x:1", now + 50)], { game_uid: "999", region: "jp" }))).j.planned === 1, "zweites Spielkonto");
for (let i = 0; i < 6; i++) await call("a", "PUT", plan([E("x:1", now + 50)], { game_uid: "5000" + i }));
ok((await call("a", "PUT", plan([E("x:1", now + 50)], { game_uid: "60000" }))).s === 409, "höchstens 6 Spielkonten");
// Hub-Konto im Client getrennt (Token weg), ohne vorher auszuschalten: der liegengebliebene Plan wird nicht mehr verschickt
raw.prepare(`INSERT INTO client_remind (uid, region, game_uid, k, at, title, text, sent) VALUES (?, 'gl', '777', 'gone:1', ?, '', 'kommt nicht mehr', 0)`).run(UID.b, now - 1);
raw.prepare(`UPDATE client_remind SET sent = -1 WHERE uid = ? AND sent = 0 AND k != 'gone:1'`).run(UID.b);
raw.prepare(`DELETE FROM client_tokens WHERE uid = ?`).run(UID.b);
ok((await botCall({ op: "claim" })).j.items.length === 0 && raw.prepare(`SELECT sent FROM client_remind WHERE k = 'gone:1'`).get().sent === -1, "ohne verbundenen Client: nichts mehr verschickt");
// Geschriebene Zeilen sind am Tag knapp: gezählt werden geänderte Einträge, nicht die Aufrufe
{ const all = (i, n = LIST_MAX) => plan(Array.from({ length: n }, (_, j) => E("lim:" + j, now + 600 + i * 100 + j)), { game_uid: "50000" });
  const writes = () => raw.prepare(`SELECT total_changes() AS n`).get().n, stored = () => raw.prepare(`SELECT MIN(at) AS n FROM client_remind WHERE uid = ? AND game_uid = '50000'`).get(UID.a).n;
  const was = writes(); let last = -1, no = null;
  for (let i = 0; i < 100 && !no; i++) { const r = await call("a", "PUT", all(i)); if (r.s === 200) last = i; else no = r; }
  ok(no && no.s === 429 && no.j.error === "limit" && last >= 40 && writes() - was < 2500, `am Tag ist nach ${(last + 1) * LIST_MAX} geänderten Einträgen Schluss (${writes() - was} Zeilen geschrieben)`);
  ok(stored() === now + 600 + last * 100 && (await call("a")).s === 200, "der letzte Plan bleibt stehen");
  const same = await call("a", "PUT", all(last)); ok(same.s === 200 && same.j.planned === LIST_MAX, "derselbe Plan noch einmal geht weiter und zählt nicht");
  ok((await call("a", "PUT", all(last, 30))).j.planned === 30 && (await call("a", "PUT", all(last + 1))).s === 429, "weglassen geht weiter, Neues erst morgen wieder");
}
// Schalter aus löscht alles
ok((await call("a", "DELETE")).s === 200 && (await call("a")).j.on === false && raw.prepare(`SELECT COUNT(*) AS n FROM client_remind WHERE uid = ?`).get(UID.a).n === 0, "Schalter aus: alles gelöscht");
ok(raw.prepare(`SELECT COUNT(*) AS n FROM client_remind WHERE uid = ?`).get(UID.b).n > 0, "andere Konten unberührt");
console.log(fails ? `${fails} FEHLER` : "alles ok");
process.exit(fails ? 1 : 0);
