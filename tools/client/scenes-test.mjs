// Test für Clubszenen, Kurzprüfungen, Clubübung (functions/api/client/scenes.js) und die Prognose-Zahl (accuracy.js).
// Ohne wrangler, D1-Nachbau auf node:sqlite. Aufruf: node tools/client/scenes-test.mjs
import { fakeD1 } from "./d1.mjs";
import { onRequest as scenes, exercise } from "../../functions/api/client/scenes.js";
import { onRequest as accuracy, stats } from "../../functions/api/client/accuracy.js";
import { ADMIN_H, ensurePeople } from "../../chat-api/people.js";
const { db, raw } = fakeD1({ slow: false });
raw.exec(`CREATE TABLE users (id TEXT PRIMARY KEY, name TEXT, avatar TEXT, created INTEGER, seen INTEGER); CREATE TABLE client_tokens (id INTEGER PRIMARY KEY, th TEXT, uid TEXT, seen INTEGER); CREATE TABLE client_profiles (region TEXT, game_uid TEXT, uid TEXT, name TEXT, cos TEXT, updated INTEGER, seen INTEGER, PRIMARY KEY (region, game_uid))`);
const sha = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, "0")).join("");
let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
let now = Date.parse("2026-12-30T10:00:00Z"); Date.now = () => now;
const env = { ACCOUNTS_DB: db }, tok = i => `token-nummer-${String(i).padStart(12, "0")}`, uid = i => "d" + String(100000000000000000n + BigInt(i));
await ensurePeople(db);
for (let i = 1; i <= 10; i++) {
  raw.prepare(`INSERT INTO users VALUES (?, ?, '', 0, 0)`).run(uid(i), "Hub " + i); raw.prepare(`INSERT INTO client_tokens (th, uid, seen) VALUES (?, ?, ${now})`).run(await sha(tok(i)), uid(i));
  raw.prepare(`INSERT INTO client_profiles (region, game_uid, uid, name) VALUES ('gl', ?, ?, ?)`).run(String(i), uid(i), "Spieler " + i);
}
ADMIN_H.push(await sha(uid(10)));
const ask = async (f, path, i, body) => { const r = await f({ env, request: new Request("https://x/api/client/" + path, { method: body ? "POST" : "GET", headers: i ? { authorization: "Bearer " + tok(i) } : {}, body: body && JSON.stringify(body) }) }); return { s: r.status, j: await r.json() }; };
const club = (i, c = "777") => ({ region: "gl", game_uid: String(i), club: c });
const get = (i, c) => ask(scenes, "scenes" + (i && c !== null ? "?" + new URLSearchParams(club(i, c)) : ""), i);
const post = (i, body, c) => ask(scenes, "scenes", i, { ...(c === null ? {} : club(i, c)), ...body });
const sc = { op: "add", kind: "club", topic: "receive", title: "Who takes it?", body: "Serve to zone 5.", options: ["Libero", "Outside"], solution: 0, why: "He reads it.", plan: "HFHPLAN1.abc" };

ok((await get(0)).s === 401, "ohne Anmeldung nichts");
ok((await get(1, "777")).s === 200 && (await ask(scenes, "scenes?region=gl&game_uid=2&club=777", 1)).j.error === "no_profile", "nur mit dem eigenen Spielkonto");
ok((await post(1, { ...sc, title: "see discord.gg/x" })).j.error === "no_links" && (await post(1, { ...sc, options: ["a"] })).j.error === "bad_scene" && (await post(1, { ...sc, plan: "x" })).j.error === "bad_plan" && (await post(1, { ...sc, topic: "no" })).j.error === "bad_topic", "Prüfung der Szene");
let r = (await post(1, sc)).j; const id = r.scenes[0].id;
ok(r.scenes.length === 1 && r.scenes[0].own && r.scenes[0].solution === 0 && !JSON.stringify(r).match(/d1000|777/), "angelegt, ohne Konto- und Club-Nummer in der Antwort");
r = (await get(2)).j; ok(r.scenes[0].mine === null && !("solution" in r.scenes[0]) && !("counts" in r.scenes[0]) && !("why" in r.scenes[0]), "vor der Antwort verdeckt");
ok((await get(3, "888")).j.scenes.length === 0 && (await post(3, { op: "answer", id, pick: 0 }, "888")).s === 404, "anderer Club sieht und erreicht sie nicht");
ok((await post(1, { op: "answer", id, pick: 0 })).j.error === "own" && (await post(2, { op: "answer", id, pick: 2 })).j.error === "bad_pick", "eigene Szene nicht, nur vorhandene Antworten");
r = (await post(2, { op: "answer", id, pick: 1 })).j; ok(r.scenes[0].mine === 1 && r.scenes[0].solution === 0 && r.scenes[0].counts.join() === "0,1" && r.scenes[0].why === "He reads it.", "nach der Antwort offen");
ok((await post(2, { op: "answer", id, pick: 0 })).j.scenes[0].mine === 1, "nur einmal");
ok((await post(2, { op: "delete", id })).s === 403, "löschen nur Verfasser oder Emder");
ok((await post(1, { ...sc, kind: "check" })).s === 403, "Kurzprüfungen nur Emder");
await post(10, { ...sc, kind: "check", title: "Sub before the serve?", solution: -1 }, null);
r = (await get(3, null)).j; ok(r.scenes.length === 1 && r.scenes[0].kind === "check" && !r.club, "Kurzprüfung ohne Club sichtbar");
r = (await post(3, { op: "answer", id: r.scenes[0].id, pick: 2 }, null)).j; ok(r.scenes[0].counts.join() === "0,0,1" && r.scenes[0].solution === -1, "nicht erkennbar ist wählbar");
for (const i of [2, 3, 4]) await post(i, { op: "flag", id });
ok(!(await get(1)).j.scenes.some(s => s.id === id), "drei Meldungen verstecken");

ok(exercise([{ topic: "block", n: 4 }]).need === 1 && exercise([{ topic: "block", n: 2 }, { topic: "serve", n: 2 }, { topic: "set", n: 2 }]).topic === null && exercise([{ topic: "receive", n: 3 }, { topic: "block", n: 2 }]).topic === "receive", "Clubübung erst mit genug Leuten");
for (const i of [1, 2, 3, 4]) await post(i, { op: "topic", topic: "receive" });
r = (await get(1)).j; ok(r.exercise.topic === null && r.exercise.need === 1 && r.topic === "receive", "vier reichen nicht");
r = (await post(5, { op: "topic", topic: "block" })).j; ok(r.exercise.topic === "receive" && r.exercise.same === 4 && r.exercise.people === 5, "fünf: häufigstes Thema, keine Namen");
r = (await post(5, { op: "topic", topic: "" })).j; ok(r.exercise.need === 1 && r.topic === "", "zurückziehen");
now = Date.parse("2027-01-06T10:00:00Z"); ok((await get(1)).j.exercise.need === 5, "neue Woche beginnt leer");

const sec = () => Math.floor(now / 1000);
const f = (i, n, score) => ask(accuracy, "accuracy", i, { region: "gl", sim: "4.63", made: sec() - 100, played: sec() - 50, p10: 80, mean: 100, p90: 120, score, mh: String(i) + "a".repeat(20) + String(n).padStart(4, "0") });
ok((await ask(accuracy, "accuracy", 0, {})).s === 401 && (await ask(accuracy, "accuracy", 1, { region: "gl", sim: "1", made: sec(), played: sec() - 1, p10: 1, mean: 2, p90: 3, score: 2, mh: "a".repeat(16) })).j.error === "bad_row", "Nachrechnung zählt nicht");
ok(stats(Array.from({ length: 30 }, (_, i) => ({ uid: i % 5, sim: "1", p10: 80, mean: 100, p90: 120, score: i < 24 ? 110 : 150 }))).inside === 80, "24 von 30 im Bereich sind 80 %");
for (let i = 1; i <= 4; i++) for (let n = 0; n < 8; n++) await f(i, n, 110);
let a = (await ask(accuracy, "accuracy", 0)).j; ok(a.regions.gl === null && !JSON.stringify(a).includes("110"), "vier Leute: keine Zahl");
for (let n = 0; n < 8; n++) await f(5, n, 150);
now += 11 * 60e3; a = (await ask(accuracy, "accuracy", 0)).j; ok(a.regions.gl && a.regions.gl.people === 5 && a.regions.gl.matches === 40 && a.regions.gl.inside === 80 && a.regions.gl.typical === 10, "fünf Leute: die Zahl " + JSON.stringify(a.regions.gl));
for (let n = 8; n < 30; n++) await f(5, n, 150);
now += 11 * 60e3; a = (await ask(accuracy, "accuracy", 0)).j; ok(a.regions.gl.matches === 52, "je Konto höchstens 20");
console.log(fails ? fails + " FEHLER" : "alles ok"); process.exit(fails ? 1 : 0);
