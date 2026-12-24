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
  // der PC mit dem Match meldet sich jede Minute, gespeichert wird davon nur jede zweite: dazwischen darf der andere ihn nicht verdrängen
  now += 1e6; const saw = []; for (let i = 0; i < 12; i++) { await say("a", "match", "9:9"); now += 20e3; await say("a2", "menu"); saw.push(await seenBy()); await off("a2"); saw.push(await seenBy()); now += 42e3; saw.push(await seenBy()); }
  ok(saw.every(x => x === "online match 9:9"), `zwölf Minuten Match neben einem offenen Client: immer das Match (${[...new Set(saw)].join(" | ")})`);
  const gap = []; for (let first = 0; first < 60e3; first += 5e3) {   // der PC mit dem Match geht aus, der andere meldet sich weiter jede Minute
    now += 1e6; await say("a", "match", "20:20"); const t0 = now; for (let t = 5e3; t <= 240e3; t += 5e3) { now = t0 + t; if (t % 60e3 === first) await say("a2", "menu"); const s = await seenBy(); if (!s.startsWith("online")) gap.push(`${first / 1e3}/${t / 1e3}`); }
    if (await seenBy() !== "online menu") gap.push(`${first / 1e3}/Ende`); }
  ok(!gap.length, "meldet sich der PC mit dem Match nicht mehr, gilt der andere, ohne Lücke" + (gap.length ? ": " + gap.slice(0, 6).join(" ") : ""));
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
