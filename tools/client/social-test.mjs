// Test für functions/api/client/social.js ohne wrangler: D1-Nachbau auf node:sqlite, zwei Nutzer mit Client-Token.
// Aufruf: node tools/client/social-test.mjs
import { fakeD1 } from "./d1.mjs";
import { onRequest } from "../../functions/api/client/social.js";
const { db, raw } = fakeD1({ slow: false });
raw.exec(`CREATE TABLE users (id TEXT PRIMARY KEY, name TEXT, avatar TEXT); CREATE TABLE client_tokens (id INTEGER PRIMARY KEY, th TEXT, uid TEXT, seen INTEGER)`);
const sha = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, "0")).join("");
const TOK = { a: "a".repeat(30), b: "b".repeat(30), c: "c".repeat(30) };
for (const [u, n] of [["a", "Emder Test"], ["b", "Freund B"], ["c", "Fremder C"]]) {
  raw.prepare(`INSERT INTO users VALUES (?, ?, '')`).run(u, n);
  raw.prepare(`INSERT INTO client_tokens (th, uid, seen) VALUES (?, ?, ${Date.now()})`).run(await sha(TOK[u]), u);
}
let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
const call = async (who, body) => {
  const r = await onRequest({ env: { ACCOUNTS_DB: db }, request: new Request("https://x/api/client/social", {
    method: body ? "POST" : "GET", headers: who ? { authorization: "Bearer " + TOK[who] } : {}, body: body ? JSON.stringify(body) : undefined }) });
  return { s: r.status, j: await r.json() };
};
ok((await call(null)).s === 401, "ohne Token abgelehnt");
const A = (await call("a")).j, B = (await call("b")).j;
ok(/^[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(A.me.code) && A.me.code !== B.me.code, "Freundescodes angelegt " + A.me.code + " " + B.me.code);
ok((await call("a")).j.me.code === A.me.code, "Code bleibt gleich");
ok((await call("a", { op: "add", code: A.me.code })).s === 400, "sich selbst nicht hinzufügen");
ok((await call("a", { op: "add", code: "ZZZZ-ZZZZ" })).s === 404, "unbekannter Code");
ok((await call("a", { op: "add", code: B.me.code.toLowerCase().replace("-", "") })).j.state === "requested", "Anfrage A→B (Code ohne Strich, klein)");
ok((await call("b")).j.incoming[0]?.name === "Emder Test", "B sieht Anfrage von A");
ok((await call("a")).j.outgoing[0]?.name === "Freund B", "A sieht offene Anfrage");
ok((await call("a", { op: "invite", code: B.me.code })).s === 403, "Einladen erst nach Bestätigung");
await call("b", { op: "presence", state: "match", mode: "Club Contest", server: "Garena (official)", detail: "12:10", badge: "gold" });
ok((await call("a")).j.friends.length === 0, "vor Bestätigung kein Status sichtbar");
ok((await call("b", { op: "accept", code: A.me.code })).j.state === "friends", "B bestätigt");
const fa = (await call("a")).j.friends[0];
ok(fa && fa.online && fa.presence.mode === "Club Contest" && fa.badge === "gold", "A sieht B online im Club Contest + Abzeichen");
ok((await call("b")).j.friends[0]?.online === false, "A (kein Status gesendet) offline für B");
ok((await call("a", { op: "invite", code: B.me.code, server: "Private Server – Global", mode: "Peak", note: "komm" })).s === 200, "Einladung A→B");
const inv = (await call("b")).j.invites;
ok(inv.length === 1 && inv[0].from.name === "Emder Test" && inv[0].mode === "Peak", "B hat Einladung");
ok((await call("b", { op: "invite_done", id: inv[0].id })).s === 200 && (await call("b")).j.invites.length === 0, "Einladung erledigt");
ok((await call("c", { op: "invite", code: A.me.code })).s === 403, "Fremder kann nicht einladen");
for (let i = 0; i < 20; i++) await call("a", { op: "invite", code: B.me.code });
ok((await call("a", { op: "invite", code: B.me.code })).s === 429, "Einladungen begrenzt (20 je 10 Min)");
{ // dasselbe Konto auf zwei PCs: der zweite nimmt dem ersten sein Match nicht weg
  TOK.b2 = "q".repeat(30); raw.prepare(`INSERT INTO client_tokens (th, uid, seen) VALUES (?, 'b', ${Date.now()})`).run(await sha(TOK.b2));
  const state = async () => { const f = (await call("a")).j.friends[0]; return [f.online, f.presence && f.presence.state, f.presence && "pc" in f.presence].join(); };
  await call("b2", { op: "presence", state: "menu" }); ok(await state() === "true,match,false", "zweiter PC im Menü: das Match bleibt sichtbar, welcher PC es ist, steht nirgends");
  await call("b2", { op: "offline" }); ok(await state() === "true,match,false", "zweiter PC geschlossen: weiter online");
  raw.prepare(`UPDATE client_social SET seen = ? WHERE uid = 'b'`).run(Date.now() - 80e3); await call("b2", { op: "presence", state: "menu" }); ok(await state() === "true,menu,false", "erster PC seit 80 Sekunden still: der zweite zählt");
  await call("b", { op: "presence", state: "match", mode: "Club Contest" });
}
await call("b", { op: "offline" });
ok((await call("a")).j.friends[0].online === false, "offline melden");
ok((await call("a", { op: "remove", code: B.me.code })).s === 200 && (await call("b")).j.friends.length === 0, "Freundschaft beidseitig entfernt");
ok((await call("c", { op: "add", code: A.me.code })).j.state === "requested" && (await call("a", { op: "add", code: (await call("c")).j.me.code })).j.state === "friends", "Gegenseitige Anfrage = befreundet");
ok((await call("a", { op: "bogus", code: B.me.code })).s === 400, "unbekannte Aktion");
console.log(fails ? `${fails} FEHLER` : "alles ok");
process.exit(fails ? 1 : 0);
