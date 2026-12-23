// Namen und Bilder anderer Spieler (functions/api/client/*, functions/api/com, chat-api/people.js):
// Kein Dienst des Clients nennt die Konto-ID eines anderen, auch nicht in der Adresse eines Bildes: andere bekommen eine Nummer, und das
// Bild holt der Hub. Und jeder Name ist genau eine Zeile lesbarer Text, egal was in der Datenbank steht.
// Aufruf: node tools/client/namen-test.mjs
import { w, F } from "./anfragen.mjs";
import { faces } from "../../chat-api/people.js";
let fails = 0; const say = console.log, ok = (c, m) => { say((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
const { raw, uid } = w, FACE = /^[a-z2-9]{16}$/; console.log = () => {};
const own = o => o.as ?? o.web, admin = o => own(o) === 5, bot = o => !!o.bot;

// ---------- Konto-IDs: alle Anfragen aller Dienste (Discord-Bot und Aufsicht brauchen sie, die Community-Seite steht in /legal/)
{ const bad = []; let n = 0;
  for (const [name, svc, q, o] of F) {
    if (bot(o) || admin(o) || svc.startsWith("com:") || svc === "client:link/poll") continue;   // link/poll: das eigene Konto, frisch verbunden
    w.back(); const r = await w.call(svc, q, o), text = JSON.stringify(r.j) || ""; n++;
    const seen = uid.filter((u, i) => i !== own(o) && text.includes(u.slice(1))); if (seen.length) bad.push(`${name}: ${seen.length}`);
  }
  ok(!bad.length, `${n} Anfragen: in keiner Antwort steht die Konto-ID eines anderen${bad.length ? "  → " + bad.join(", ") : ""}`); }

// ---------- das Bild neben einem Namen
w.back(); w.raw.exec(`UPDATE client_people SET ban = 0, hidden = 0`);
const code = async i => (await w.call("client/social", "", { as: i })).j.me.code, C1 = await code(1), as = i => ({ as: i });
const chat = async i => (await w.call("client/chat", "?room=main", as(i))).j.msgs.filter(m => m.name === "Spieler 1")[0].avatar;
const places = async () => { const s = (await w.call("client/social", "", as(0))).j, sum = (await w.call("client/chat", "?sum=1", as(0))).j; return { Chat: await chat(0), "Chat eines Fremden": await chat(3),
  Freunde: s.friends.find(f => f.code === C1).avatar, "1v1 bei den Freunden": s.duels.find(d => d.code === C1).avatar, "1v1": (await w.call("client/duel", "", as(0))).j.duels.find(d => d.code === C1).avatar,
  Übersicht: sum.dm.find(d => d.code === C1).avatar, Profil: (await w.call("client/people", "?code=" + C1, as(0))).j.person.avatar }; };
await w.call("client/chat", "", { as: 1, body: { op: "send", room: await code(0), body: "privat", key: "privat-0001" } });
const a = await places(), all = new Set(Object.values(a)), face = a.Chat;
ok(all.size === 1 && FACE.test(face), `dieselbe Person hat überall dieselbe Nummer${all.size === 1 ? "" : "  → " + JSON.stringify(a)}`);
ok((await w.call("client/social", "", as(1))).j.me.avatar === w.n(`SELECT avatar FROM users WHERE id = ?`, uid[1]), "das eigene Bild kommt wie bisher");
raw.prepare(`UPDATE users SET name = 'Spieler 1', avatar = '' WHERE id = ?`).run(uid[2]);
await w.call("client/chat", "", { as: 2, body: { op: "send", room: "main", body: "ich heiße genauso", key: "gleich-0001" } });
{ const l = (await w.call("client/chat", "?room=main", as(3))).j.msgs.filter(m => m.name === "Spieler 1"); ok(l.length === 2 && l[0].avatar !== l[1].avatar && FACE.test(l[1].avatar), "zwei mit demselben Namen bleiben zwei, auch ohne Bild"); }

const real = globalThis.fetch, asked = []; let answer = () => new Response(new Uint8Array([0x89, 0x50, 0x4e, 0x47]), { headers: { "content-type": "image/png" } });
globalThis.fetch = async (u, o) => String(u).startsWith("https://cdn.discordapp.com/") ? (asked.push(String(u)), answer()) : real(u, o);
const img = (id, o = as(3)) => w.call("client/people", "?img=" + id, o);
{ const r = await img(face), b = new Uint8Array(await r.r.arrayBuffer());
  ok(r.s === 200 && b[0] === 0x89 && r.r.headers.get("content-type") === "image/png" && r.r.headers.get("x-content-type-options") === "nosniff" && asked.length === 1 && asked[0] === `https://cdn.discordapp.com/avatars/${uid[1].slice(1)}/${"1".repeat(32)}.png?size=64`, "der Hub holt das Bild bei Discord");
  ok((await img(face, {})).s === 401 && asked.length === 1, "ohne Anmeldung gibt es kein Bild"); }
{ const r = await img(face.replace(/^./, c => c === "a" ? "b" : "a")); ok(r.s === 404 && asked.length === 1, "unbekannte Nummer: 404, ohne Discord zu fragen"); }
{ answer = () => new Response("weg", { status: 404 }); const x = (await img(face)).s; answer = () => new Response("kaputt", { status: 503 }); const y = (await img(face)).s; answer = () => { throw new Error("kein Netz"); }; const z = (await img(face)).s;
  ok(x === 404 && y >= 500 && z >= 500, `Discord kennt das Bild nicht mehr: 404, antwortet Discord nicht: Fehler des Servers (${x}, ${y}, ${z})`); }
{ const l = (await w.call("client/chat", "?room=main", as(3))).j.msgs.filter(m => m.name === "Spieler 1"), n = asked.length; ok((await img(l[1].avatar)).s === 404 && asked.length === n, "wer kein Bild hat: 404, ohne Discord zu fragen"); }
raw.prepare(`UPDATE users SET avatar = '../../x?' WHERE id = ?`).run(uid[1]); { const n = asked.length; ok((await img(face)).s === 404 && asked.length === n, "nur Bilder in der Form von Discord"); }
globalThis.fetch = real;
{ // die Nummern der Personen entstehen beim ersten Mal, auch wenn zwei Abrufe zugleich kommen
  w.back(); raw.exec(`UPDATE client_people SET face = NULL`); w.slow(true);
  const l = await Promise.all(Array.from({ length: 6 }, (_, i) => w.call("client/chat", "?room=main", { as: 3, i: i % 2 }))); w.slow(false);
  const f = l.map(r => JSON.stringify(r.j.msgs.map(m => m.avatar))); ok(new Set(f).size === 1 && !f[0].includes('""'), "sechs Abrufe zugleich: alle bekommen dieselbe Nummer");
  const n = w.count.n; await w.call("client/chat", "?room=main", as(3)); const q1 = w.count.n - n; ok(q1 === 3, `danach wird dafür nichts mehr geschrieben (${q1} Abfragen)`);
  const rows = await faces(w.env.ACCOUNTS_DB, [{ uid: "d999999999999999999" }, { uid: uid[1] }]); ok(!w.n(`SELECT COUNT(*) FROM client_people WHERE uid = 'd999999999999999999'`) && rows[0].avatar === "" && FACE.test(rows[1].avatar), "für ein eben gelöschtes Konto wird nichts mehr angelegt");
  raw.exec(`UPDATE client_people SET face = NULL`); w.fail.on = /INSERT/; const r = await w.call("client/chat", "?room=main", as(3)); w.fail.on = null;
  ok(r.s === 200 && r.j.msgs.length && r.j.msgs.every(m => m.avatar === ""), "Schreiben geht gerade nicht: der Chat bleibt lesbar, nur ohne Bilder"); }

// ---------- Namen: egal was gespeichert ist
const BAD = ["Zoe\u202egnp.exe", "\u3164", "<b>x</b>", "a\nb\u0007", "\u200b\u2800 ", "", null], PLAIN = /^[^\p{Cc}<>\u061c\u115f\u1160\u200b\u200e\u200f\u2028-\u202e\u2060-\u206f\u3164\ufeff\uffa0]*[\p{L}\p{N}\p{P}\p{S}][^\p{Cc}<>\u061c\u115f\u1160\u200b\u200e\u200f\u2028-\u202e\u2060-\u206f\u3164\ufeff\uffa0]*$/u;
const NAMES = new Set(["name", "cname", "account", "from"]), walk = (x, f, path = "") => { if (Array.isArray(x)) x.forEach((y, i) => walk(y, f, path + "[]")); else if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) if (NAMES.has(k) && !(v && typeof v === "object")) f(path + "." + k, v); else walk(v, f, path + "." + k); };
{ const bad = new Set(); let n = 0;
  for (const name of BAD) for (const [what, svc, q, o] of F) {
    if (bot(o) || admin(o) || (o.method || (o.body ? "POST" : "GET")) !== "GET" || !/^(client\/(social|duel|chat|people|wars|board)|com:)/.test(svc)) continue;
    w.back(); raw.prepare(`UPDATE users SET name = ?`).run(name); raw.prepare(`UPDATE client_profiles SET name = ?`).run(name); raw.prepare(`UPDATE client_war_clubs SET name = ?`).run(name);
    for (const t of ["com_posts", "com_comments", "com_sugs"]) raw.prepare(`UPDATE ${t} SET uname = ?`).run(name);
    const r = await w.call(svc, q, o); walk(r.j, (path, v) => { n++; if (typeof v !== "string" || !PLAIN.test(v)) bad.add(`${what}${path}`); });
  }
  ok(n > 100 && !bad.size, `${n} Namen in den Antworten: immer eine Zeile Text, nie leer${bad.size ? "  → " + [...bad].join(", ") : ""}`); }
{ // Texte, die ein anderer zu sehen bekommt
  w.back(); const T = "<i>GL</i>\u202e\n neu"; await w.call("client/social", "", { as: 0, body: { op: "presence", state: "menu", mode: T, server: T, detail: T, badge: T } });
  await w.call("client/social", "", { as: 0, body: { op: "invite", code: C1, server: T, mode: T, note: T } }); raw.exec(`DELETE FROM client_duels`); await w.call("client/duel", "", { as: 0, body: { op: "invite", code: C1, server: T } });
  const s = (await w.call("client/social", "", as(1))).j, f = s.friends.find(x => x.presence), i = s.invites[0], got = [f.presence.mode, f.presence.server, f.presence.detail, f.badge, i.server, i.mode, i.note, s.duels[0].server];
  ok(got.every(x => x === "‹i›GL‹/i› neu"), `Status, Einladung und 1v1 kommen als eine Zeile Text an${got.every(x => x === "‹i›GL‹/i› neu") ? "" : "  → " + JSON.stringify(got)}`); }
console.log = say; console.log(fails ? `${fails} FEHLER` : "alles ok"); process.exit(fails ? 1 : 0);
