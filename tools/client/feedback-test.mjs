// Test für functions/api/client/feedback.js ohne wrangler (node:sqlite statt D1). Aufruf: node tools/client/feedback-test.mjs
import { fakeD1 } from "./d1.mjs";
import { onRequest } from "../../functions/api/client/feedback.js";
const { db, raw } = fakeD1({ slow: false });
raw.exec(`CREATE TABLE users (id TEXT PRIMARY KEY, name TEXT, avatar TEXT); CREATE TABLE client_tokens (id INTEGER PRIMARY KEY, th TEXT, uid TEXT, seen INTEGER);
  CREATE TABLE sessions (th TEXT PRIMARY KEY, uid TEXT, expires INTEGER)`);
const sha = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, "0")).join("");
const TOK = { boss: "b".repeat(30), u: "u".repeat(30) };
for (const [k, id, n] of [["boss", "dBOSS", "Emder"], ["u", "dUSER", "Spieler U"]]) {
  raw.prepare(`INSERT INTO users VALUES (?, ?, '')`).run(id, n);
  raw.prepare(`INSERT INTO client_tokens (th, uid, seen) VALUES (?, ?, ${Date.now()})`).run(await sha(TOK[k]), id);
}
raw.prepare(`INSERT INTO sessions VALUES (?, 'dBOSS', ?)`).run(await sha("s".repeat(40)), Date.now() + 1e6);
const env = { ACCOUNTS_DB: db, CLIENT_ADMINS: "dBOSS" };
let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
const call = async (who, body, q = "", ip = "1.2.3.4") => {
  const headers = { "cf-connecting-ip": ip };
  if (who === "cookie") headers.cookie = "hfh_s=" + "s".repeat(40); else if (who) headers.authorization = "Bearer " + TOK[who];
  const r = await onRequest({ env, request: new Request("https://x/api/client/feedback" + q, { method: body ? "POST" : "GET", headers, body: body ? JSON.stringify(body) : undefined }) });
  return { s: r.status, j: await r.json() };
};
ok((await call(null, { text: "Mehr HUD-Farben bitte", kind: "idea", page: "hud", version: "1.0.0" })).s === 200, "ohne Anmeldung senden");
ok((await call("u", { text: "Absturz beim Clip, Mail max@test.de Tel 0151 2345 6789", kind: "bug" })).s === 200, "mit Token senden");
ok((await call(null, { text: "hi" })).s === 400, "zu kurz abgelehnt");
ok((await call(null)).s === 403 && (await call("u")).s === 403, "Liste nur für Emder");
ok((await call("u", null, "?who=1")).j.admin === false && (await call("boss", null, "?who=1")).j.admin === true, "who: admin nur Emder");
const L = (await call("boss")).j;
ok(L.items.length === 2 && L.counts.new === 2, "Emder sieht beide (Token)");
ok((await call("cookie")).j.items.length === 2, "Emder sieht beide (Hub-Sitzung)");
const bug = L.items.find(x => x.kind === "bug");
ok(bug.name === "Spieler U" && !/max@test|2345/.test(bug.text) && /\[email\]/.test(bug.text), "Name dabei, E-Mail/Nummer unkenntlich: " + bug.text);
ok(!("src" in bug) && !("uid" in bug), "keine Kennungen in der Liste");
ok((await call("boss", { op: "status", id: bug.id, status: "done", note: "drin in 1.0.1" })).s === 200, "Status setzen");
const mine = (await call("u", null, "?mine=1")).j.items;
ok(mine.length === 1 && mine[0].status === "done" && mine[0].note === "drin in 1.0.1", "Nutzer sieht Status seines Vorschlags");
ok((await call("u", { op: "status", id: bug.id, status: "new" })).s === 403, "Nutzer darf Status nicht ändern");
ok((await call("boss", null, "?status=done")).j.items.length === 1, "Filter nach Status");
ok((await call("u", { text: "Absturz beim Clip, Mail max@test.de Tel 0151 2345 6789", kind: "bug" })).j.dup === true, "doppelter Text nicht doppelt");
for (let i = 0; i < 5; i++) await call(null, { text: "Idee Nummer " + i }, "", "9.9.9.9");
ok((await call(null, { text: "Idee zu viel" }, "", "9.9.9.9")).s === 429, "ohne Anmeldung höchstens 5 am Tag");
ok((await call(null, { text: "andere IP geht" }, "", "8.8.8.8")).s === 200, "andere IP eigener Zähler");
ok((await call("boss", { op: "delete", id: bug.id })).s === 200 && (await call("u", null, "?mine=1")).j.items.length === 0, "löschen");
// „An Emder senden?“: Bericht und Bild
{
  const jpg = "/9j/" + "A".repeat(400), r = await call("u", { text: "My list did not work: home screen not reached", kind: "bug", page: "mylist", report: "Bericht max@test.de", shot: jpg }, "", "7.7.7.7");
  ok(r.s === 200 && r.j.file === true, "Bericht und Bild angenommen");
  const item = (await call("boss")).j.items.find((x) => x.id === r.j.id);
  ok(item && item.file === 2, "die Liste zeigt, dass Bericht und Bild dabei sind");
  ok((await call("u", null, "?file=" + r.j.id)).s === 403 && (await call(null, null, "?file=" + r.j.id)).s === 403, "Bild und Bericht nur für Emder");
  const f = (await call("boss", null, "?file=" + r.j.id)).j;
  ok(f.shot === jpg && /\[email\]/.test(f.report), "Emder bekommt beides, E-Mail unkenntlich");
  ok(!((await call("u", null, "?mine=1")).j.items[0] || {}).file, "beim Absender steht nichts davon");
  const bad = await call(null, { text: "Falsches Bild dabei", report: "x", shot: "<script>" }, "", "7.7.7.8");
  ok((await call("boss", null, "?file=" + bad.j.id)).j.shot === "", "was kein JPEG ist, fällt weg");
  raw.prepare(`UPDATE client_feedback_file SET at = 0 WHERE id = ?`).run(r.j.id);
  await call(null, { text: "Noch ein Bericht", report: "y" }, "", "7.7.7.9");
  ok((await call("boss", null, "?file=" + r.j.id)).s === 404, "nach 30 Tagen weg, sobald der nächste kommt");
  ok((await call("boss", { op: "delete", id: bad.j.id })).s === 200 && raw.prepare(`SELECT COUNT(*) AS n FROM client_feedback_file WHERE id = ?`).get(bad.j.id).n === 0, "löschen nimmt beides mit");
}
// Discord-Bot (Knopf "Wrong?"): echter Discord-Token-Check über einen Test-Server auf localhost (DISCORD_API_BASE)
{
  const http = await import("node:http");
  const BOTTOK = "x".repeat(40);
  const srv = http.createServer((q, r) => { const ok = q.headers.authorization === "Bot " + BOTTOK; r.writeHead(ok ? 200 : 401, { "content-type": "application/json" }); r.end(JSON.stringify(ok ? { id: "777", bot: true } : { message: "401" })); });
  await new Promise((res) => srv.listen(0, "127.0.0.1", res));
  env.DISCORD_API_BASE = "http://127.0.0.1:" + srv.address().port; env.DISCORD_CLIENT_ID = "777";
  const bot = async (tok, body, ip = "5.5.5.5") => { const r = await onRequest({ env, request: new Request("https://x/api/client/feedback", { method: "POST", headers: { authorization: "Bot " + tok, "cf-connecting-ip": ip }, body: JSON.stringify(body) }) }); return { s: r.status, j: await r.json() }; };
  for (let i = 0; i < 6; i++) await bot(BOTTOK, { text: "Wrong? Bot-Antwort Nummer " + i, kind: "bug", page: "discord-bot" });
  const B = (await call("boss")).j.items.filter((x) => x.page === "discord-bot");
  ok(B.length === 6 && B.every((x) => x.name === "Discord bot"), "Bot darf mehr als 5 am Tag, Name Discord bot");
  for (let i = 0; i < 5; i++) await bot("y".repeat(40), { text: "falscher Token " + i }, "6.6.6.6");
  ok((await bot("y".repeat(40), { text: "falscher Token zu viel" }, "6.6.6.6")).s === 429, "falscher Bot-Token zählt wie ohne Anmeldung");
  const list = async (auth, q = "?bot=1") => { const r = await onRequest({ env, request: new Request("https://x/api/client/feedback" + q, { headers: auth ? { authorization: auth } : {} }) }); return { s: r.status, j: await r.json() }; };
  const own = await list("Bot " + BOTTOK);
  ok(own.s === 200 && own.j.items.length === 6 && own.j.items.every((x) => /Bot-Antwort/.test(x.text) && !("name" in x)), "Bot liest nur seine eigenen Meldungen zurück");
  ok((await list("")).s === 403 && (await list("Bot " + "y".repeat(40))).s === 403 && (await list("Bearer " + TOK.u)).s === 403, "Bot-Liste nur mit Bot-Schlüssel");
  // „Stimmt nicht?“ auf den Seiten des Hubs: ohne Anmeldung, Seite "hub:<Adresse>". Dieselbe Prüfung holt sie mit ?hub=1 ab
  await call(null, { text: "Zahl falsch\nDer Skill gibt 12 %", kind: "bug", page: "hub:wiki/player-1101", lang: "de" }, "", "7.7.7.1");
  await call("u", { text: "Aus dem Client mit Namen", kind: "idea", page: "hub:cc/lineup", lang: "en" });
  const hub = await list("Bot " + BOTTOK, "?hub=1");
  ok(hub.s === 200 && hub.j.items.map((x) => x.page).sort().join() === "cc/lineup,wiki/player-1101" && hub.j.items.find((x) => x.page === "wiki/player-1101").text.startsWith("Zahl falsch"), "Meldungen von Hub-Seiten: mit Adresse, nur diese: " + hub.j.items.map((x) => x.page).join(", "));
  ok(hub.j.items.every((x) => Object.keys(x).sort().join() === "at,id,kind,lang,page,status,text") && !/Spieler U/.test(JSON.stringify(hub.j)), "ohne Namen, auch wenn jemand angemeldet war");
  ok((await list("Bot " + BOTTOK)).j.items.length === 6, "die Liste des Bots bleibt, wie sie war");
  ok((await list("", "?hub=1")).s === 403 && (await list("Bearer " + TOK.u, "?hub=1")).s === 403, "auch diese Liste nur mit Bot-Schlüssel");
  srv.close();
}
// Die zweite Adresse des Hubs (workers.dev) schickt ihre Meldungen hierher und darf die Antwort lesen, sonst niemand
{
  const from = async (origin, method = "POST", text = "Von der zweiten Adresse") => (await onRequest({ env, request: new Request("https://x/api/client/feedback", { method, headers: { origin, "cf-connecting-ip": "7.7.8.1" }, body: method === "POST" ? JSON.stringify({ text, kind: "bug", page: "hub:events" }) : undefined }) }));
  const W = "https://fly-high-hub.emder.workers.dev", a = await from(W), short = await from(W, "POST", "x");
  ok(a.status === 200 && a.headers.get("access-control-allow-origin") === W && a.headers.get("vary") === "origin" && !a.headers.has("access-control-allow-credentials") && short.status === 400 && short.headers.get("access-control-allow-origin") === W, "die zweite Adresse des Hubs darf die Antwort lesen, auch eine Absage");
  ok(!(await from("https://fremd.example")).headers.has("access-control-allow-origin") && !(await from(W + ".fremd.example")).headers.has("access-control-allow-origin") && !(await from(W, "GET")).headers.has("access-control-allow-origin"), "keine andere Seite, und Listen gar nicht");
}
// Was unkenntlich wird und was lesbar bleibt: ein Datum und Links zu YouTube und Discord sind oft der Beleg
{
  const D = "https://discord.com/channels/123456789012345678/234567890123456789/345678901234567890";
  const keep = ["Match 25-20 25-18 25-22", "seit 12/2026 - 01/2027", "Banner bis 2026-12-23", "vom 2026-12-23 - 2026-12-30", "12/23/2026 10 Uhr", "23-12-2026", "am 2026/1/5 um 10", D, "siehe " + D + " danke", "https://youtu.be/dQw4w9WgXcQ?t=1234567890", "www.youtube.com/watch?v=12345678901", "m.youtube.com/watch?v=12345678901", "(https://ptb.discord.com/channels/123456789012345678/1)", "discord.gg/1234567890", "Score 12.345.678.901", "25-20 27-25 15-13", "16-14 32-30", "Score 924.000.000", "924,000,000 mit SP Bokuto", "UIDs 5, Score 924M"];
  const hide = ["0151 2345 6789", "+49 151 23456789", "0151-23-45 67", "9999-99-9999", "2026-12-23 0151 2345678", "Tel 0151 2345678 seit 2026-12-23", "https://example.com/1234567890123", D + " 0151 23456789", "max@discord.com", "1234567890 discord.com/x", "notdiscord.com/015123456789", "01512345678.youtu.be/x", "https://example.com/discord.com/01512345678", "UID 999000111", "99-99 999999", "02-2012-3456", "02-2012 3456789", "12-34 56-78 90-12", "01-23 45-67 89-01", "my uid is 999000111", "999000111 ist meine UID", "mein Konto: 999000111", "WhatsApp 999000111", "meine Nummer 999000111", "téléphone 999000111", "teléfono 999000111"];
  const seen = async (list, net) => { const out = []; for (const [i, t] of list.entries()) { const r = await call(null, { text: "Text " + t }, "", net + i); out.push(raw.prepare("SELECT text FROM client_feedback WHERE id = ?").get(r.j.id).text.slice(5)); } return out; };
  const a = await seen(keep, "10.0.1."), b = await seen(hide, "10.0.2.");
  ok(a.every((x, i) => x === keep[i]), "lesbar bleiben Datum und Links" + a.filter((x, i) => x !== keep[i]).map((x) => "\n       " + x).join(""));
  const offen = (x) => !/\[(number|email)\]|\dx{6}/.test(x) || /2345|0001|max@|67890|3456|34 56|23 45/.test(x.replace(D, "")); ok(!b.some(offen), "unkenntlich bleiben Nummern und E-Mail" + b.filter(offen).map((x) => "\n       " + x).join(""));
  ok(b[7].startsWith(D), "auch neben einem Link: " + b[7]);
  // Neun Ziffern ohne Trennzeichen sind Punkte oder eine Nummer von jemandem: Die Millionen bleiben, der Rest nicht
  const c = await seen(["Score 924000000", "UID 999000111", "924 000 000 points", "+49 170 123"], "10.0.3.");
  ok(c.join("|") === "Score 924xxxxxx|UID 999xxxxxx|924xxxxxx points|[number]", "von neun Ziffern bleiben die ersten drei: " + c.join(" | "));
}
console.log(fails ? `${fails} FEHLER` : "alles ok");
process.exit(fails ? 1 : 0);
