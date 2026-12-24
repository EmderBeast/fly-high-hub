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
  raw.prepare(`UPDATE client_social SET seen = ? WHERE uid = 'b'`).run(Date.now() - 125e3); await call("b2", { op: "presence", state: "menu" }); ok(await state() === "true,match,false", "erster PC seit gut zwei Minuten still (eine Meldung fehlt): das Match bleibt");
  raw.prepare(`UPDATE client_social SET seen = ? WHERE uid = 'b'`).run(Date.now() - 140e3); await call("b2", { op: "presence", state: "menu" }); ok(await state() === "true,menu,false", "erster PC seit 140 Sekunden still: der zweite zählt");
  await call("b", { op: "presence", state: "match", mode: "Club Contest" });
}
await call("b", { op: "offline" });
ok((await call("a")).j.friends[0].online === false, "offline melden");
ok((await call("a", { op: "remove", code: B.me.code })).s === 200 && (await call("b")).j.friends.length === 0, "Freundschaft beidseitig entfernt");
ok((await call("c", { op: "add", code: A.me.code })).j.state === "requested" && (await call("a", { op: "add", code: (await call("c")).j.me.code })).j.state === "friends", "Gegenseitige Anfrage = befreundet");
ok((await call("a", { op: "bogus", code: B.me.code })).s === 400, "unbekannte Aktion");

// ---------- dasselbe Konto auf zwei PCs: Freunde sehen das Match, nicht den Client, der daneben nur offen ist
TOK.a2 = "z".repeat(30); raw.prepare(`INSERT INTO client_tokens (th, uid, seen) VALUES (?, 'a', ${Date.now()})`).run(await sha(TOK.a2));
const real = Date.now; let now = real(); Date.now = () => now;
const seenBy = async () => { const f = (await call("c")).j.friends[0]; return `${f.online ? "online" : "offline"} ${f.presence ? f.presence.state + " " + f.presence.detail : ""}`.trim(); };
const say = (who, state, detail = "") => call(who, { op: "presence", state, detail }), off = who => call(who, { op: "offline" });
{ await say("a", "match", "12:9"); const s1 = await seenBy(); await say("a2", "menu"); const s2 = await seenBy(); await off("a2"); const s3 = await seenBy();
  ok(s1 === "online match 12:9" && s2 === s1 && s3 === s1, `zweiter PC nur offen oder zu: das Match bleibt zu sehen (${[s1, s2, s3].join(" | ")})`);
  await say("a", "match", "13:9"); const s4 = await seenBy(); await say("a2", "match", "1:0"); const s5 = await seenBy(); await say("a2", "menu"); const s6 = await seenBy();
  ok(s4 === "online match 13:9" && s5 === "online match 1:0" && s6 === "online menu", `derselbe PC und ein neues Match gelten sofort (${[s4, s5, s6].join(" | ")})`);
  // Zwei PCs, jeder meldet sich jede Minute, in jeder Lage zueinander (first = so viele Sekunden nach dem ersten meldet sich der zweite).
  // look(Status von PC 1 je Minute oder null = nichts, Ende in Minuten, erlaubt) → Zeitpunkte, zu denen Freunde etwas anderes sehen
  const look = async (one, end, good) => { const bad = []; for (let first = 5; first < 60; first += 10) { now += 1e7; const t0 = now;
    for (let s = 0; s < end * 60; s += 5) { now = t0 + s * 1e3; const x = s % 60 === 0 && one(s / 60); if (x) await (x === "aus" ? off("a") : say("a", ...x)); if (s % 60 === first) await say("a2", "menu"); const v = await seenBy(); if (!good(v, s)) bad.push(`+${first}: ${v || "nichts"} nach ${s} s`); } } return bad.slice(0, 3).join(", "); };
  const M = ["match", "9:9"], is = v => v === "online match 9:9"; let r;
  r = await look(() => M, 8, is); ok(!r, "Match neben einem offenen Client: immer das Match " + r);
  r = await look(m => m !== 3 && M, 8, is); ok(!r, "auch wenn eine Meldung ausfällt " + r);
  r = await look(m => m < 3 && M, 8, (v, s) => v.startsWith("online") && (s < 400 || v === "online menu")); ok(!r, "geht der PC mit dem Match aus, übernimmt der andere ohne Lücke " + r);
  { now += 1e7; const bad = []; for (let s = 0; s < 1200; s += 5) { if (s % 60 === 0 && s !== 240) await say("a", "menu"); if (s % 60 === 35) await off("a2"); const v = await seenBy(); if (v !== "online menu") bad.push(s); now += 5e3; } ok(!bad.length, "ein zweiter PC, der zugeht, meldet den ersten nicht ab, auch wenn eine Meldung ausfällt " + bad.slice(0, 4)); }
  await say("a", "menu"); await off("a2"); const s7 = await seenBy(); await off("a"); const s8 = await seenBy(); ok(s7 === "online menu" && s8 === "offline", `ein Client geht zu, der andere ist noch offen: online (${s7}), beide zu: ${s8}`);
  ok(!/"pc"/.test(JSON.stringify((await call("c")).j)), "welcher PC es war, geht niemanden etwas an"); }

// ---------- der Status kommt jede Minute: gespeichert wird er nur, wenn sich etwas geändert hat, sonst jede zweite
{ const n = () => raw.prepare(`SELECT total_changes() AS n`).get().n; now += 4e6; await say("a", "menu"); await seenBy(); const n0 = n(), on = [];
  for (let i = 0; i < 30; i++) { now += 62e3; await say("a", "menu"); now += 58e3; on.push(await seenBy()); now -= 58e3; }
  const n1 = n() - n0; await say("a", "match", "1:0"); const n2 = n() - n0 - n1;
  ok(n1 === 15 && n2 === 1 && on.every(x => x === "online menu"), `30 Minuten offen: ${n1} Zeilen geschrieben, immer online; eine Änderung steht sofort da (${n2})`); }
Date.now = real;
console.log(fails ? `${fails} FEHLER` : "alles ok");
process.exit(fails ? 1 : 0);
