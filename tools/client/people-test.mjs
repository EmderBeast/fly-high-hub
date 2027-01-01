// Test für Profile und Chat (functions/api/client/people.js, chat.js, chat-api/people.js) ohne wrangler: D1-Nachbau auf
// node:sqlite, KI-Prüfung als kleiner Server auf localhost. Aufruf: node tools/client/people-test.mjs
import { fakeD1 } from "./d1.mjs";
import http from "node:http";
import { onRequest as people, cleanImage } from "../../functions/api/client/people.js";
import { onRequest as chat, sweep } from "../../functions/api/client/chat.js";
import { onRequest as social } from "../../functions/api/client/social.js";
import { onRequest as duel, winner } from "../../functions/api/client/duel.js";
import { hasLink } from "../../chat-api/people.js";

const { db, raw, fail: d1fail } = fakeD1({ slow: false });
raw.exec(`CREATE TABLE users (id TEXT PRIMARY KEY, name TEXT, avatar TEXT, created INTEGER, seen INTEGER); CREATE TABLE client_tokens (id INTEGER PRIMARY KEY, th TEXT, uid TEXT, seen INTEGER);
  CREATE TABLE sessions (th TEXT PRIMARY KEY, uid TEXT, created INTEGER, expires INTEGER)`);
const sha = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, "0")).join("");
const OLD = Date.now() - 30 * 864e5, tok = u => u.repeat(30).slice(0, 30);
for (const u of ["a", "b", "c", "d", "e", "n"]) {
  raw.prepare(`INSERT INTO users (id, name, avatar, created, seen) VALUES (?, ?, '', ?, 0)`).run("id-" + u, "Nutzer " + u.toUpperCase(), u === "n" ? Date.now() : OLD);
  raw.prepare(`INSERT INTO client_tokens (th, uid, seen) VALUES (?, ?, ${Date.now()})`).run(await sha(tok(u)), "id-" + u);
}
// Aufsicht: das echte Konto kennt hier niemand, darum bekommt der Test eine eigene Kennung in der Liste
const { ADMIN_H } = await import("../../chat-api/people.js");
raw.prepare(`INSERT INTO users (id, name, avatar, created, seen) VALUES ('id-adm', 'Emder', '', ?, 0)`).run(OLD); ADMIN_H.push(await sha("id-adm"));
raw.prepare(`INSERT INTO sessions VALUES (?, 'id-adm', 0, ?)`).run(await sha("sitzung-adm"), Date.now() + 1e9);

let verdict = "ok", asked = 0;
const ai = http.createServer((q, r) => { let s = ""; q.on("data", x => s += x).on("end", () => { asked++; const b = JSON.parse(s); r.statusCode = verdict === "down" ? 500 : 200; if (b.messages[0].content[0].type !== "image") r.statusCode = 400;
  r.end(JSON.stringify({ content: [{ type: "text", text: JSON.stringify({ verdict, why: "test" }) }] })); }); });
await new Promise(ok => ai.listen(0, "127.0.0.1", ok));
const env = { ACCOUNTS_DB: db, ANTHROPIC_API_KEY: "x", ANTHROPIC_API_BASE: "http://127.0.0.1:" + ai.address().port };
let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
const call = async (fn, who, q = "", body, h = {}) => {
  const bin = body instanceof Uint8Array, auth = who === "adm" ? { cookie: "hfh_s=sitzung-adm", origin: "https://x" } : who ? { authorization: "Bearer " + tok(who) } : {};
  const r = await fn({ env, request: new Request("https://x/api/client/y" + q, { method: body ? "POST" : "GET", headers: { ...auth, ...h }, body: body ? (bin ? body : JSON.stringify(body)) : undefined }) });
  return { s: r.status, r, j: (r.headers.get("content-type") || "").includes("json") ? await r.json() : null };
};
const P = (w, q, b, h) => call(people, w, q, b, h), C = (w, q, b) => call(chat, w, q, b);
const code = {}; for (const u of ["a", "b", "c", "d", "e", "n"]) code[u] = (await call(social, u)).j.me.code;
const befriend = async (x, y) => { await call(social, x, "", { op: "add", code: code[y] }); await call(social, y, "", { op: "accept", code: code[x] }); };
await befriend("a", "b");

// ---------------------------------------------------------------- Bilder: Zusatzdaten raus
const u32 = n => [n >>> 24, n >>> 16 & 255, n >>> 8 & 255, n & 255], str = s => [...Buffer.from(s, "latin1")];
const chunk = (t, d) => [...u32(d.length), ...str(t), ...d, 0, 0, 0, 0];
const png = (...extra) => Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10, ...chunk("IHDR", [...u32(64), ...u32(64), 8, 6, 0, 0, 0]), ...extra.flat(), ...chunk("IDAT", [1, 2, 3]), ...chunk("IEND", [])]);
const jpg = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 4, 1, 2, 0xff, 0xe1, 0, 12, ...str("Exif GPS! ").slice(0, 10), 0xff, 0xfe, 0, 6, ...str("home"), 0xff, 0xc0, 0, 11, 8, 0, 50, 0, 40, 1, 1, 0, 0, 0xff, 0xda, 0, 4, 1, 1, 9, 9, 9, 0xff, 0xd9, ...str("hidden zip")]);
const gif = n => Uint8Array.from([...str("GIF89a"), 10, 0, 10, 0, 0, 0, 0, ...Array(n).fill([0x21, 0xf9, 4, 0, 1, 0, 0, 0, 0x2c, 0, 0, 0, 0, 10, 0, 10, 0, 0, 2, 2, 76, 1, 0]).flat(), 0x21, 0xfe, 4, ...str("note"), 0, 0x3b, ...str("tail-bytes")]);
const has = (b, s) => Buffer.from(b).toString("latin1").includes(s);
const p1 = cleanImage(png(chunk("tEXt", str("Author me")), chunk("eXIf", str("GPS"))));
ok(p1 && p1.w === 64 && !has(p1.data, "Author") && !has(p1.data, "GPS") && has(p1.data, "IDAT"), "PNG: Text und EXIF entfernt");
const j1 = cleanImage(jpg);
ok(j1 && j1.w === 40 && j1.h === 50 && !has(j1.data, "GPS") && !has(j1.data, "home") && !has(j1.data, "zip"), "JPG: EXIF, Kommentar und Angehängtes entfernt");
const g1 = cleanImage(gif(1)), g3 = cleanImage(gif(3));
ok(g1 && !g1.anim && g3 && g3.anim && !has(g3.data, "note") && !has(g3.data, "tail"), "GIF: Bilder gezählt, Kommentar und Angehängtes entfernt");
// was ein Bildprogramm sonst noch hineinschreibt: eigene PNG-Blöcke, ein zweites Bild hinter dem JPG, XMP und Beiwerk in GIF-Blöcken
const p2 = cleanImage(png(chunk("caBX", str("Erstellt von mir")), chunk("gAMA", u32(45455)), chunk("prVt", str("Pfad"))));
ok(p2 && !has(p2.data, "Erstellt") && !has(p2.data, "Pfad") && has(p2.data, "gAMA"), "PNG: nur Blöcke, die zum Bild gehören");
const seg = (m, d) => [0xff, m, (d.length + 2) >> 8, (d.length + 2) & 255, ...d], jfif = (...thumb) => seg(0xe0, [...str("JFIF"), 0, 1, 2, 0, 0, 1, 0, 1, thumb.length ? 1 : 0, thumb.length ? 1 : 0, ...thumb]);
const pic2 = (...x) => Uint8Array.from([0xff, 0xd8, ...x.flat(), ...seg(0xc2, [8, 0, 50, 0, 40, 1, 1, 0, 0]), ...seg(0xda, [1, 1, 0, 0, 0, 0]), 9, 0xff, 0, 9, 0xff, 0xd3, 7, ...seg(0xc4, [0, 1]), ...seg(0xe1, str("Exif Mitte")), ...seg(0xda, [1, 1, 0, 0, 0, 0]), 8, 8, 0xff, 0xff, 0xd9]);
const j2 = cleanImage(Uint8Array.from([...pic2(jfif(...str("abc")), seg(0xe0, [...str("JFXX"), 0, 1])), ...pic2(seg(0xe1, str("Exif Ort")))]));
ok(j2 && j2.w === 40 && !has(j2.data, "Ort") && !has(j2.data, "Mitte") && !has(j2.data, "abc") && !has(j2.data, "JFXX") && has(j2.data, "JFIF"), "JPG: weder ein zweites Bild dahinter noch Angaben zwischen den Bilddaten oder ein kleines Vorschaubild");
const again = j2 && cleanImage(j2.data); ok(again && Buffer.compare(Buffer.from(again.data), Buffer.from(j2.data)) === 0 && j2.data.at(-1) === 0xd9 && j2.data.at(-2) === 0xff, "JPG: das saubere Bild bleibt beim zweiten Mal gleich");
const loop = (name, ...x) => [0x21, 0xff, 11, ...str(name), ...x, 0], frame = [0x21, 0xf9, 4, 0, 1, 0, 0, 3, ...str("abc"), 0, 0x2c, 0, 0, 0, 0, 10, 0, 10, 0, 0, 2, 2, 76, 1, 0];
const g2 = cleanImage(Uint8Array.from([...str("GIF89a"), 10, 0, 10, 0, 0, 0, 0, ...loop("NETSCAPE2.0", 3, 1, 5, 0, 4, ...str("Pfad")), ...loop("XMP DataXMP", 8, ...str("Name Ort")), ...frame, ...frame, 0x3b]));
ok(g2 && g2.anim && has(g2.data, "NETSCAPE2.0\x03\x01\x05\x00\x00") && !has(g2.data, "XMP") && !has(g2.data, "Pfad") && !has(g2.data, "abc"), "GIF: Zeiten und Wiederholung bleiben, alles andere ist weg");
ok(!cleanImage(new TextEncoder().encode("<svg onload=alert(1)></svg>" + " ".repeat(40))) && !cleanImage(jpg.slice(0, 30)) && !cleanImage(png().slice(0, 40)), "SVG und abgeschnittene Bilder abgelehnt");

// ---------------------------------------------------------------- Profile
ok((await P(null)).s === 401 && (await P("a", "?mod=1")).s === 403 && (await P("a", "?users=1")).s === 403, "ohne Anmeldung nichts, Aufsicht nur für Emder");
ok((await P("a")).j.me.vis === "friends", "am Anfang nur für Freunde sichtbar");
let r = await P("a", "", { op: "save", bio: "  Hallo\u202e Welt  ", vis: "friends", show: { cc: false } });
ok(r.j.me.bio === "Hallo Welt" && r.j.me.show.cc === false && r.j.me.show.sim, "Bio gespeichert, Zeichen zum Umdrehen des Texts entfernt");
ok([...(await P("a", "", { op: "save", bio: "ä".repeat(300) })).j.me.bio].length === 190, "Bio höchstens 190 Zeichen");
{ const many = Array.from({ length: 40 }, (_, i) => "z" + i).join("\n"), six = "z0\nz1\nz2\nz3\nz4\nz5 z6"; await P("a", "", { op: "save", bio: many, vis: "friends" }); const b1 = (await P("b", "?code=" + code.a)).j.person.bio;
  raw.prepare(`UPDATE client_people SET bio = ? WHERE uid = 'id-a'`).run(many); const b2 = (await P("b", "?code=" + code.a)).j.person.bio, b3 = (await P("a")).j.me.bio;
  ok([b1, b2, b3].every(b => b.split("\n").length === 6 && b.startsWith(six) && b.endsWith("z39")), `Bio: höchstens sechs Zeilen, der Text bleibt ganz, auch bei früher gespeicherten (${[b1, b2, b3].map(b => b.split("\n").length).join(", ")})`); }
await P("a", "", { op: "save", bio: "Hallo Welt", vis: "friends" });
ok((await P("n", "", { op: "save", bio: "komm auf discord.gg/xyz" })).j.error === "no_links_yet", "neues Konto: kein Link in der Bio");
r = await P("a", "?up=pic", png(chunk("tEXt", str("x"))));
const pic = r.j.id; ok(r.j.state === "ok" && asked === 1, "Bild geprüft und sichtbar");
r = await P("b", "?code=" + code.a);
ok(r.j.person.bio === "Hallo Welt" && r.j.person.pic === pic && r.j.person.friend && !JSON.stringify(r.j).includes("id-a"), "Freund sieht Bio und Bild, nie die Konto-ID");
r = await P("c", "?code=" + code.a); ok(r.j.person.closed && !r.j.person.bio && r.j.person.pic === undefined, "Fremder sieht nur den Namen");
const im = await P("b", "?img=" + pic);
ok(im.s === 200 && im.r.headers.get("content-type") === "image/png" && im.r.headers.get("x-content-type-options") === "nosniff" && new Uint8Array(await im.r.arrayBuffer())[0] === 0x89, "Bild kommt beim Freund an");
ok((await P("c", "?img=" + pic)).s === 404, "Fremder bekommt das Bild auch über die Nummer nicht");
await P("a", "", { op: "save", bio: "Hallo Welt", vis: "all" }); ok((await P("c", "?code=" + code.a)).j.person.bio === "Hallo Welt", "für alle: auch Fremde");
await P("a", "", { op: "save", bio: "Hallo Welt", vis: "off" }); ok((await P("b", "?code=" + code.a)).j.person.closed, "aus: auch Freunde nicht");
await P("a", "", { op: "save", bio: "Hallo Welt", vis: "friends" });
verdict = "no"; r = await P("a", "?up=pic", png()); ok(r.s === 422 && r.j.error === "not_allowed" && (await P("a")).j.me.media.pic.id === pic, "abgelehntes Bild: nicht gespeichert, altes bleibt");
verdict = "down"; r = await P("a", "?up=pic", jpg); const wait = r.j.id;
ok(r.j.state === "wait" && (await P("b", "?code=" + code.a)).j.person.pic === pic && (await P("b", "?img=" + wait)).s === 404, "Prüfung nicht erreichbar: wartet auf Emder, bis dahin das alte Bild");
verdict = "ok"; r = await P("a", "?up=banner", gif(3)); ok(r.j.state === "wait", "animiertes GIF wartet immer auf Emder");
const mod = (await P("adm", "?mod=1")).j; ok(mod.wait.length === 2 && mod.wait.some(x => x.id === wait), "Aufsicht: zwei Bilder warten");
ok((await P("adm", "?img=" + wait)).s === 200, "Aufsicht sieht das wartende Bild");
await P("adm", "", { op: "mod", target: "i:" + wait, on: 0 }); ok((await P("b", "?code=" + code.a)).j.person.pic === wait && (await P("a", "?img=" + pic)).s === 404, "freigegeben: ersetzt das alte, das alte ist gelöscht");
await P("adm", "", { op: "mod", target: "i:" + r.j.id, on: 1 }); ok(!(await P("a")).j.me.media.banner, "abgelehnt: gelöscht");
ok((await P("adm", "", { op: "mod", target: "i:" + wait, on: 1 }, { origin: "https://evil" })).s === 401, "fremde Seite kann mit dem Cookie nichts auslösen");
ok((await P("a", "?up=pic", new Uint8Array(4 * 1024 * 1024 + 1))).s === 413, "über 4 MB abgelehnt");

// ---------------------------------------------------------------- Chat
const S = (w, room, body, key) => C(w, "", { op: "send", room, body, key });
ok((await C(null)).s === 401 && (await C("adm")).s === 401, "Chat nur mit Client-Token");
r = await S("a", "main", "Hallo zusammen", "schluessel-1"); const m1 = r.j.id; ok(m1 > 0, "Nachricht in main");
ok((await S("a", "main", "Hallo zusammen", "schluessel-1")).j.id === m1, "zweimal gesendet: steht nur einmal da");
ok((await S("a", "main", "Hallo zusammen")).j.error === "repeat", "derselbe Text gleich noch einmal: abgelehnt");
r = (await C("c", "?room=main")).j; ok(r.msgs.length === 1 && r.msgs[0].name === "Nutzer A" && !r.msgs[0].mine && !JSON.stringify(r).includes("id-a"), "andere lesen sie, ohne Konto-ID");
ok((await C("c", "?room=main&after=" + m1)).j.msgs.length === 0, "nur neue Nachrichten");
{ const t = Array.from({ length: 100 }, (_, i) => "k" + i).join("\n"), id = (await S("e", "help", t)).j.id, m = (await C("c", "?room=help")).j.msgs.find(x => x.id === id); raw.prepare(`UPDATE client_chat SET body = ? WHERE id = ?`).run(t, id);
  const m2 = (await C("c", "?room=help")).j.msgs.find(x => x.id === id); ok([m, m2].every(x => x.body.split("\n").length === 12 && x.body.split(/\s/).length === 100), `Nachricht: höchstens zwölf Zeilen, kein Wort fehlt (${m.body.split("\n").length}, ${m2.body.split("\n").length})`); raw.prepare(`DELETE FROM client_chat WHERE id = ?`).run(id); }
ok((await S("n", "main", "schau mal https://böse.example/x")).j.error === "no_links_yet" && (await S("n", "main", "hallo, ich bin neu")).s === 200, "neues Konto: Links gesperrt, Text geht");
ok(hasLink("d i s c o r d . gg") === false && hasLink("ｄiscord.gg/abc") && hasLink("www.x.y") && !hasLink("3.5 Mio. Punkte, z.B. so"), "Links erkannt, normaler Text nicht");
await S("a", "friends", "nur für Freunde"); ok((await C("b", "?room=friends")).j.msgs.length === 1 && (await C("c", "?room=friends")).j.msgs.length === 0, "friends: nur bestätigte Freunde");
ok((await S("c", code.a, "hi")).s === 404, "privat nur unter Freunden");
const dm = (await S("a", code.b, "privat")).j.id; ok((await C("b", "?room=" + code.a)).j.msgs[0].body === "privat" && (await C("c", "?room=" + code.a)).s === 404, "private Nachricht nur bei den beiden");
r = (await C("b", "?sum=1&main=0&help=0&friends=0")).j; ok(r.main === 2 && r.friends === 1 && r.dm[0].new === 1 && r.dm[0].code === code.a, "Übersicht der neuen Nachrichten");
await C("b", "", { op: "seen", room: code.a, id: dm }); ok((await C("b", "?sum=1")).j.dm[0].new === 0, "gelesen");
ok((await C("c", "", { op: "report", id: dm })).s === 404 && (await P("c", "?msg=" + dm)).s === 404, "fremde private Nachricht: weder melden noch Absender sehen");
ok((await P("c", "?msg=" + m1)).j.person.name === "Nutzer A", "Profil über eine öffentliche Nachricht");
ok((await C("b", "", { op: "delete", id: m1 })).s === 403, "fremde Nachricht nicht löschbar");
for (const w of ["b", "c"]) await C(w, "", { op: "report", id: m1, reason: "spam", note: "Werbung" });
ok((await C("d", "?room=main")).j.msgs.some(x => x.id === m1), "zwei Meldungen: noch sichtbar");
await C("d", "", { op: "report", id: m1, reason: "abuse" }); ok(!(await C("e", "?room=main")).j.msgs.some(x => x.id === m1), "drei Meldungen: ausgeblendet");
r = (await P("adm", "?mod=1")).j.reports[0]; ok(r.target === "m:" + m1 && r.n === 3 && r.reasons.spam === 2 && r.hidden && r.text === "Hallo zusammen", "Aufsicht sieht Gründe und Text");
await P("adm", "", { op: "mod", target: "m:" + m1, on: 0 }); ok((await C("e", "?room=main")).j.msgs.some(x => x.id === m1) && !(await P("adm", "?mod=1")).j.reports.length, "freigegeben: wieder da, Meldung erledigt");
await C("e", "", { op: "report", id: m1 }); ok((await C("b", "?room=main")).j.msgs.some(x => x.id === m1), "entschiedene Meldungen zählen nicht noch einmal");
for (const x of ["b", "c", "d"]) await C(x, "", { op: "report", id: m1, reason: "abuse", note: "schon wieder, " + x }); r = (await P("adm", "?mod=1")).j.reports.find(x => x.target === "m:" + m1);
ok(r && r.n === 4 && r.notes.length === 3 && (await C("b", "?room=main")).j.msgs.some(x => x.id === m1), `dieselben melden nach der Entscheidung noch einmal: die Aufsicht sieht es (${r && r.n}), von selbst ausgeblendet wird davon nichts`);
for (const w of ["b", "c", "d"]) await P(w, "", { op: "report", code: code.e, reason: "abuse" });
ok((await P("adm", "?mod=1")).j.reports.some(x => x.target.startsWith("p:") && x.hidden && x.name === "Nutzer E"), "Profil nach drei Meldungen ausgeblendet");

let last; for (let i = 0; i < 14; i++) last = await S("d", "help", "Frage " + i); ok(last.s === 429 && last.j.error === "slow_down", "höchstens 10 Nachrichten in der Minute");
await P("b", "", { op: "block", code: code.a });
ok(!(await C("b", "?room=main")).j.msgs.some(x => x.id === m1) && (await C("b", "?room=" + code.a)).s === 404 && (await P("a", "?code=" + code.b)).s === 404, "blockiert: beide sehen einander nicht mehr");
ok((await call(social, "a", "", { op: "add", code: code.b })).j.state === "requested" && !(await call(social, "b")).j.incoming.length, "blockiert: keine neue Anfrage, der Blockierte merkt es nicht");
ok((await P("b")).j.me.blocks[0].code === code.a, "eigene Blockierliste"); await P("b", "", { op: "unblock", code: code.a }); ok(!(await P("b")).j.me.blocks.length, "wieder freigegeben");
const N = (await P("adm", "?users=1&q=nutzer c")).j; ok(N.users.length === 1 && N.total === 7 && !JSON.stringify(N).includes("id-"), "Nutzerübersicht mit Suche, ohne Konto-IDs");
await P("adm", "", { op: "ban", n: N.users[0].n, on: 1 });
ok((await S("c", "main", "ich wieder")).j.error === "banned" && (await P("c", "?up=pic", png())).s === 403 && (await C("c", "?room=main")).s === 200, "gesperrt: lesen ja, schreiben nein");
raw.prepare(`UPDATE client_chat SET at = ? WHERE id = ?`).run(Date.now() - 40 * 864e5, m1); raw.prepare(`UPDATE client_chat SET at = ? WHERE id = ?`).run(Date.now() - 40 * 864e5, dm);
const REP = [`m:${m1}`, `m:${dm}`, "p:1"], reps = () => REP.filter(t => raw.prepare(`SELECT 1 FROM client_reports WHERE target = ? AND uid = 'id-test'`).get(t)).length; for (const t of REP) raw.prepare(`INSERT INTO client_reports (target, uid, at) VALUES (?, 'id-test', 1)`).run(t);
await sweep(db); ok(reps() === 2 && !raw.prepare(`SELECT 1 FROM client_reports WHERE target = ?`).get(REP[0]), "Meldungen zu gelöschten Nachrichten gehen mit, andere bleiben"); raw.exec(`DELETE FROM client_reports WHERE uid = 'id-test'`);
ok(!raw.prepare(`SELECT 1 FROM client_chat WHERE id = ?`).get(m1) && raw.prepare(`SELECT 1 FROM client_chat WHERE id = ?`).get(dm), "nach 30 Tagen weg, privat erst nach 90");

// ---------------------------------------------------------------- 1v1 (b und a sind nach dem Blockieren keine Freunde mehr)
await befriend("a", "b");
const D = (w, body) => call(duel, w, "", body);
ok((await D(null)).s === 401 && (await D("a", { op: "invite", code: code.d })).s === 403, "1v1 nur unter Freunden");
r = (await D("a", { op: "invite", code: code.b, server: "Global" })).j.duels[0]; const du = r.id; ok(r.state === "invited" && r.mine && r.name === "Nutzer B" && !JSON.stringify(r).includes("id-"), "eingeladen");
ok((await D("b", { op: "invite", code: code.a })).s === 409, "ein offenes je Paar");
ok((await call(social, "b")).j.duels[0].id === du && !(await call(social, "b")).j.duels[0].mine, "steht auch in der Freundesansicht");
ok((await D("a", { op: "accept", id: du })).s === 404 && (await D("d", { op: "accept", id: du })).s === 404 && (await D("a", { op: "live", id: du, host: 1 })).s === 409, "annehmen kann nur der Eingeladene, vorher zählt nichts");
await D("b", { op: "accept", id: du }); await D("a", { op: "live", id: du, host: 7, guest: 5, sets: [0, 0] });
r = (await D("b")).j.duels[0]; ok(r.state === "open" && r.opp.host === 7 && !r.opp.end && !r.me, "Spielstand live beim anderen");
await D("a", { op: "score", id: du, host: 20, guest: 25, sets: [0, 1], win: false }); await D("a", { op: "score", id: du, host: 25, guest: 0, sets: [1, 0], win: true });
ok((await D("b")).j.duels[0].opp.host === 20 && (await D("a", { op: "cancel", id: du })).s === 409, "das erste Ergebnis zählt und lässt sich nicht zurückziehen");
await D("b", { op: "score", id: du, host: 25, guest: 22, sets: [1, 0], win: true });
ok((await D("b")).j.duels[0].result === "win" && (await D("a")).j.duels[0].result === "loss", "beide gespielt: Sieger steht fest");
const R = (win, s, h, g) => ({ win, sets: s, host: h, guest: g });
ok(winner(R(true, [1, 0], 25, 20), R(true, [1, 0], 25, 15)) === -1 && winner(R(false, [1, 2], 1, 0), R(false, [0, 2], 9, 0)) === 1 && winner(R(true, [1, 0], 25, 20), R(true, [1, 0], 30, 25)) === 0, "beide gewonnen: Sätze, dann Vorsprung, sonst unentschieden");
r = (await D("a", { op: "invite", code: code.b })).j.duels[0]; raw.prepare(`UPDATE client_duels SET at = ? WHERE id = ?`).run(Date.now() - 49 * 36e5, r.id);
ok((await D("a")).j.duels.length === 1 && (await D("b", { op: "accept", id: r.id })).s === 404, "nach 48 Stunden verfallen");
// Blockieren mitten im 1v1: keiner sieht mehr Namen, Spielstand oder Einladung des anderen. Gelöscht wird nichts, Freigeben bringt es zurück
r = (await D("a", { op: "invite", code: code.b })).j.duels[0]; await D("b", { op: "accept", id: r.id }); await D("a", { op: "live", id: r.id, host: 3, guest: 1, sets: [0, 0] });
await call(social, "a", "", { op: "invite", code: code.b, server: "Global" });
const sieht = async w => { const s = (await call(social, w)).j; return [s.invites.length, s.duels.length, (await D(w)).j.duels.length].join(); };
const vorher = [await sieht("b"), await sieht("a")].join(" "); await P("b", "", { op: "block", code: code.a });
ok(vorher === "1,2,2 0,2,2" && await sieht("b") === "0,0,0" && await sieht("a") === "0,0,0", "blockiert: auch 1v1 und Einladungen zeigen den anderen nicht mehr");
await P("b", "", { op: "unblock", code: code.a }); ok(await sieht("b") === "1,2,2", "wieder freigegeben: alles noch da");

// ---------------------------------------------------------------- Was andere von jemandem sehen: geputzter Name, Bild nur über eine Nummer
const X = "111111111111111111", Y = "222222222222222222", H = "ab".repeat(16);
for (const [t, id, n] of [["x", X, "\u202enimdA"], ["y", Y, "\u3164"]]) {
  raw.prepare(`INSERT INTO users (id, name, avatar, created, seen) VALUES (?, ?, ?, ?, 0)`).run("d" + id, n, id + "/" + H, OLD); raw.prepare(`INSERT INTO client_tokens (th, uid, seen) VALUES (?, ?, ${Date.now()})`).run(await sha(tok(t)), "d" + id);
}
raw.prepare(`INSERT INTO client_tokens (th, uid, seen) VALUES (?, 'id-adm', ${Date.now()})`).run(await sha(tok("t")));
for (const u of ["x", "y"]) code[u] = (await call(social, u)).j.me.code;
await call(social, "x", "", { op: "add", code: code.y }); const req = (await call(social, "y")).j.incoming[0]; await call(social, "y", "", { op: "accept", code: code.x });
await call(social, "x", "", { op: "presence", state: "match", mode: "Club\u202eC\nPeak", server: "Glo\u200bbal", detail: "3\u3164:1", badge: "\u3164" });
await S("x", "main", "Hallo vom X"); await S("t", "main", "Hallo vom Team"); await S("x", code.y, "privat vom X"); await D("x", { op: "invite", code: code.y }); await call(social, "x", "", { op: "invite", code: code.y, server: "Glo\u200bbal", note: "komm\u202e her" });
const seen = { Chat: (await C("d", "?room=main")).j.msgs, Übersicht: (await C("y", "?sum=1")).j, privat: (await C("y", "?room=" + code.x)).j.msgs, Freunde: { ...(await call(social, "y")).j, me: 0 }, "1v1": (await D("y")).j, Profil: (await P("y", "?code=" + code.x)).j, Anfrage: req };
const leak = Object.entries(seen).filter(([, v]) => JSON.stringify(v).includes(X)).map(([k]) => k); ok(!leak.length, "über andere stehen in jeder Antwort nur Name und Bildnummer " + leak.join(", "));
ok(!/[\u200b\u202e\u3164]/.test(JSON.stringify(seen)) && req.name === "nimdA", "Namen ohne unsichtbare und umdrehende Zeichen");
{ const f = seen.Freunde.friends[0].presence, i = seen.Freunde.invites[0]; ok(f.mode === "ClubC Peak" && f.server === "Global" && f.detail === "3:1" && i.server === "Global" && i.note === "komm her", "auch was jemand gerade spielt und wozu er einlädt, ist eine geputzte Zeile"); }
const mx = seen.Chat.find(m => m.body === "Hallo vom X"), mt = seen.Chat.find(m => m.body === "Hallo vom Team"); ok(mt.team === true && !mx.team && mx.who !== mt.who, "wer zum Hub gehört, steht an der Nachricht, nicht im Namen");
ok([mx, mt].every(m => /^[a-z2-9]{16}$/.test(m.who)) && seen.privat[0].who === mx.who, "wer von wem ist, sagt eine zufällige Nummer, in jedem Raum dieselbe");
const real = globalThis.fetch, got = []; globalThis.fetch = async (u, o) => /^https:\/\/cdn\.discordapp\.com\//.test(u) ? (got.push(String(u)), new Response(png())) : real(u, o);
const face = await P("d", "?img=" + mx.avatar); ok(/^[a-z2-9]{16}$/.test(mx.avatar) && face.s === 200 && face.r.headers.get("content-type") === "image/png" && got[0] === `https://cdn.discordapp.com/avatars/${X}/${H}.png?size=128`, "das Bild kommt über die Nummer vom Hub");
ok((await P(null, "?img=" + mx.avatar)).s === 401 && (await P("d", "?img=aaaaaaaaaaaaaaaa")).s === 404, "nicht ohne Anmeldung, unbekannte Nummer gibt nichts"); globalThis.fetch = real;
raw.exec(`DELETE FROM client_faces`); d1fail.on = /client_faces/; const bare = await C("d", "?room=main"); d1fail.on = null;
ok(bare.s === 200 && bare.j.msgs.some(m => m.body === "Hallo vom X") && bare.j.msgs.every(m => !m.avatar), "geht das Nachschlagen der Bilder nicht, kommt der Chat ohne Bilder"); mx.avatar = (await C("d", "?room=main")).j.msgs.find(m => m.body === "Hallo vom X").avatar;
await D("x", { op: "cancel", id: seen["1v1"].duels[0].id });
await P("d", "", { op: "block", msg: mx.id }); const zu = (await P("d")).j.me.blocks[0]; await P("d", "", { op: "unblock", code: code.x }); await P("e", "", { op: "report", code: code.x }); const ber = (await P("adm", "?mod=1")).j.reports.find(x => x.user && x.name === "nimdA");
ok(zu.name === "nimdA" && ber && (await P("adm", "?users=1&q=nimda")).j.users[0].name === "nimdA" && (await call(social, "e", "", { op: "add", code: code.x })).j.name === "nimdA", "auch in Sperrliste, Aufsicht und beim Hinzufügen steht der geputzte Name");

// ---------------------------------------------------------------- Text von Nutzern: nichts Unsichtbares, was wie ein anderer Name aussieht; Emojis und andere Schriften bleiben heil
{ const { clean, cleanName, cleanLine } = await import("../../chat-api/people.js"), u = (...c) => String.fromCodePoint(...c), flag = (s) => u(0x1f3f4, ...[..."gb" + s].map((c) => 0xe0000 + c.charCodeAt(0)), 0xe007f);
  const inv = [0x00ad, 0x034f, 0x061c, 0x115f, 0x180e, 0x200b, 0x200c, 0x200d, 0x200e, 0x202e, 0x2060, 0x2066, 0x2800, 0x3164, 0xfe0f, 0xfeff, 0xffa0, 0xe000, 0xe0041, 0xe0100];
  const bad = inv.filter((c) => cleanName(u(c)) !== "" || cleanName("Em" + u(c) + "der") !== "Emder" || clean(u(c, c)) !== ""); ok(!bad.length, "Namen: nichts Unsichtbares bleibt " + bad.map((c) => c.toString(16)).join(" "));
  ok(cleanName("Em\u0301" + "\u0301".repeat(59) + "der").length <= 8 && cleanName("\u0301") === "" && cleanName(" a \n\t b ") === "a b", "höchstens drei Akzente auf einem Buchstaben, einer allein ist kein Name, eine Zeile");
  const heil = ["👩🏽‍🚀 ❤️‍🔥 🏳️‍🌈 1️⃣ 🇩🇪", "မြို့ ကြိုး", "ශ්\u200dරී ලංකා", "ક્\u200dષ", "نِمِیَ\u200cخواهم", ...["eng", "sct", "wls"].map(flag), "Nguyễn Thế Vỹ".normalize("NFD"), "ที่นี่ น้ำ", "हैं ज़िंदगी", "日向翔陽 ★ ツ", "可愛い\n二行目"]; const kaputt = heil.filter((t) => clean(t, 500) !== t); ok(!kaputt.length, "Emojis, Vietnamesisch, Thai, Hindi, Japanisch bleiben, wie sie sind " + kaputt.join(" | "));
  ok(clean("می‌خواهم", 500) === "می‌خواهم" && clean("👍") === "👍" && clean("!?") === "!?" && clean(null) === "", "Persisch behält seine Trennzeichen, ein Emoji allein ist eine Nachricht");
  { const lang = "ab\u0301".repeat(7e5), t = performance.now(), kurz = [clean(lang, 200), cleanLine(lang, 40), clean(lang)], ms = Math.round(performance.now() - t); ok(ms < 60 && kurz[0].length === 200 && kurz[1].length === 40 && kurz[2].length > 1000, `2 MB Text halten den Server nicht auf (${ms} ms, ${kurz.map(x => x.length)})`); }
  ok(clean(flag("xyz"), 500) === "🏴" && clean(flag("eng"), 4) === "" && clean("a" + flag("eng"), 4) === "a" && clean("🏴" + u(0xe0067)) === "🏴", "nur die drei echten Flaggen aus Buchstaben, keine halbe und nichts Verstecktes darin");
  ok([...clean("မ" + "\u103c".repeat(60))].length === 9 && [...clean("a" + "\u0301".repeat(60) + "\u0327b")].length === 5 && clean("a\u200db\u200cc") === "abc", "keine Türme aus Zeichen, egal in welcher Schrift");
  ok(cleanName("ශ්\u200dරී") === cleanName("ශ්රී") && cleanName("👩‍🚀 Mia") === "👩‍🚀 Mia" && cleanLine(" a\n\u200b b ", 9) === "a b" && cleanLine(7, 9) === "" && cleanLine(undefined, 9) === "" && clean("a\tb\r\nc\u2028d") === "a b\nc\nd" && clean("a\n \n\t\n \u2029b") === "a\n\nb", "zwei Namen, die gleich aussehen, sind gleich; ein kurzer Text ist eine Zeile, ein langer hat höchstens eine Leerzeile am Stück");
  const t0 = performance.now(); clean("a\u200d\ufe0f\u0301".repeat(5000), 500); ok(performance.now() - t0 < 200, "ein langer Text aus solchen Zeichen hält nichts auf"); }

// ---------------------------------------------------------------- Karte wie bei Discord: Farben, Lieblingsspieler, Teams, Erfolge, Rollen
{ const { TIERS, LOCKS, cleanExtra, ACHIEVEMENTS } = await import("../../functions/api/client/people.js");
  const list = JSON.parse((await import("node:fs")).readFileSync(new URL("../../client/tests/list.json", import.meta.url), "utf8"));
  ok(JSON.stringify(TIERS.map(t => [t[0], t[1], t[2]]).reverse()) === JSON.stringify(list.tiers.map(t => [t.key, t.name, t.pts])), "Rollen und Punkte wie in der Testliste");
  ok(Object.values(LOCKS).every(l => l.role ? TIERS.some(t => t[0] === l.role) : ACHIEVEMENTS.includes(l.ach)), "jede Sperre nennt eine echte Rolle oder einen echten Erfolg");
  const cl = cleanExtra({ theme: ["#112233", "#AABBCC"], color: ["red", "#000000"], frame: "<b>", font: "bangers", fav: 1704, cc: [1704, "x", 5, 2605], ach: ["cc_10", "root"], more: 1 });
  ok(JSON.stringify(cl) === '{"theme":["#112233","#aabbcc"],"font":"bangers","fav":1704,"cc":[1704,2605],"ach":["cc_10"]}', "nur Bekanntes bleibt " + JSON.stringify(cl));
  const add = async u => { raw.prepare(`INSERT INTO users (id, name, avatar, created, seen) VALUES (?, ?, '', ?, 0)`).run("id-" + u, "Karte " + u, OLD); raw.prepare(`INSERT INTO client_tokens (th, uid, seen) VALUES (?, ?, ${Date.now()})`).run(await sha(tok(u)), "id-" + u); code[u] = (await call(social, u)).j.me.code; };
  for (const u of ["k", "l", "m"]) await add(u);
  await befriend("k", "l");
  raw.exec(`CREATE TABLE IF NOT EXISTS st_ledger (uid TEXT, pts INTEGER)`);
  const save = async (extra, more = {}) => (await P("k", "", { op: "save", bio: "Hi", vis: "friends", ...(extra ? { extra } : {}), ...more })).j.me;
  let v = await save({ color: ["#ff0000", "#00ff00"], fav: 1704, peak: [2605], frame: "crown", fx: "lightning", plate: "court" });
  ok(v.extra.color[0] === "#ff0000" && v.extra.fav === 1704 && v.extra.peak[0] === 2605 && v.extra.plate === "court" && v.since > 0, "Karte gespeichert");
  ok(!v.extra.frame && !v.extra.fx && v.locked["frame:crown"] && v.locked["fx:lightning"], "Gesperrtes gibt es ohne Rolle und Erfolg nicht");
  raw.prepare(`INSERT INTO st_ledger (uid, pts) VALUES ('id-k', 800)`).run();
  ok((await P("k", "", { op: "ach", list: ["cc_10", "nix"] })).j.ach.join() === "cc_10" && (await P("k", "", { op: "ach", list: ["streak_5"] })).j.ach.join() === "streak_5,cc_10", "Erfolge kommen dazu, keiner geht weg");
  v = await save({ frame: "crown", fx: "lightning" });
  ok(v.extra.frame === "crown" && v.extra.fx === "lightning" && v.extra.fav === 1704 && !v.locked["frame:crown"] && v.locked["plate:legend"], "mit Rolle und Erfolg frei, nur Mitgeschicktes ändert sich");
  ok((await save(null)).extra.fav === 1704, "ein älterer Client ohne extra lässt die Karte stehen");
  ok(!(await save({ fav: 0 })).extra.fav, "Lieblingsspieler wieder weg");
  await call(social, "k", "", { op: "presence", state: "match" });
  let p = (await P("l", "?code=" + code.k)).j.person;
  ok(p.roles.map(r => r.name).join() === "Sim Expert" && p.ach.includes("cc_10") && p.extra.frame === "crown" && p.status === "match", "der Freund sieht Rolle, Erfolge, Rahmen und den Status " + JSON.stringify([p.roles, p.status]));
  let f = (await call(social, "l")).j.friends.find(x => x.code === code.k);
  ok(f.look.plate === "court" && f.look.frame === "crown", "die Freundesliste bekommt Namensschild und Rahmen " + JSON.stringify(f.look));
  await save(null, { vis: "all", show: { sim: false } });
  p = (await P("m", "?code=" + code.k)).j.person;
  ok(!p.roles.length && p.status === "" && !p.stats.sim && p.extra.frame === "crown", "ohne Punkte keine Rolle, Fremde sehen keinen Status");
  ok((await P("adm")).j.me.roles[0].name === "Admin" && !Object.keys((await P("adm")).j.me.locked).length, "Admin: Rolle und alles frei");
  await save(null, { vis: "off" });
  p = (await P("l", "?code=" + code.k)).j.person;
  f = (await call(social, "l")).j.friends.find(x => x.code === code.k);
  ok(p.closed && !p.extra && !p.roles && !f.look, "geschlossenes Profil zeigt nichts davon"); }

// ---------------------------------------------------------------- Banner von Discord, bewegte Bilder
{ const ID = "333333333333333333", AV = "a_" + "cd".repeat(16), BA = "a_" + "ef".repeat(16), got = [], real = globalThis.fetch;
  globalThis.fetch = async (u, o) => /^https:\/\/cdn\.discordapp\.com\//.test(u) ? (got.push(String(u)), new Response(png())) : real(u, o);
  raw.prepare(`UPDATE users SET avatar = ?, banner = ?, accent = ? WHERE id = 'id-l'`).run(ID + "/" + AV, ID + "/" + BA, 0x336699);
  const p = (await P("k", "?code=" + code.l)).j.person, mine = (await P("l")).j.me;
  ok(/^[a-z2-9]{16}$/.test(p.dbanner) && p.accent === "#336699" && !JSON.stringify(p).includes(ID), "ohne eigenes Banner nennt das Profil das von Discord nur als Nummer");
  ok(mine.dbanner === ID + "/" + BA && mine.accent === "#336699", "man selbst bekommt das eigene Discord-Banner");
  const a = await P("k", "?img=" + p.avatar), b = await P("k", "?banner=1&img=" + p.dbanner);
  ok(a.r.headers.get("content-type") === "image/gif" && b.r.headers.get("content-type") === "image/gif" && got.join() === `https://cdn.discordapp.com/avatars/${ID}/${AV}.gif?size=128,https://cdn.discordapp.com/banners/${ID}/${BA}.gif?size=600`,
    "bewegt bei Discord heißt bewegt im Client " + got);
  ok((await P("m", "?banner=1&img=" + p.dbanner)).s === 404, "das Banner nur für den, der das Profil sehen darf");
  globalThis.fetch = real; }

// ---------------------------------------------------------------- Konto löschen
const { onRequest: acct } = await import("../../functions/api/acct/[[path]].js");
raw.exec(`CREATE TABLE IF NOT EXISTS items (uid TEXT, k TEXT, v TEXT, rev INTEGER, t INTEGER); CREATE TABLE IF NOT EXISTS backups (id INTEGER, uid TEXT, t INTEGER, label TEXT, size INTEGER, data TEXT); ALTER TABLE users ADD COLUMN rev INTEGER`);
raw.prepare(`INSERT INTO sessions VALUES (?, 'id-a', 0, ?)`).run(await sha("sitzung-a"), Date.now() + 400 * 864e5);
raw.prepare(`INSERT INTO sessions VALUES (?, ?, 0, ?)`).run(await sha("sitzung-x"), "d" + X, Date.now() + 400 * 864e5);
r = await acct({ env: { ...env, DISCORD_CLIENT_ID: "1", DISCORD_CLIENT_SECRET: "2" }, request: new Request("https://x/api/acct/export", { headers: { cookie: "hfh_s=sitzung-a" } }) });
const ex = await r.text(); ok(r.status === 200 && ex.includes("Hallo Welt") && ex.includes("privat") && !ex.includes("id-b"), "Export enthält Profil und eigene Nachrichten, keine fremden Konto-IDs");
r = await acct({ env: { ...env, DISCORD_CLIENT_ID: "1", DISCORD_CLIENT_SECRET: "2" }, request: new Request("https://x/api/acct/delete", { method: "POST", headers: { cookie: "hfh_s=sitzung-a", origin: "https://x" }, body: `{"confirm":"DELETE"}` }) });
const rest = ["client_people", "client_media", "client_chat"].map(t => raw.prepare(`SELECT COUNT(*) AS n FROM ${t} WHERE uid = 'id-a'`).get().n).concat(raw.prepare(`SELECT COUNT(*) AS n FROM client_duels`).get().n);
ok(r.status === 200 && rest.join() === "0,0,0,0" && !raw.prepare(`SELECT COUNT(*) AS n FROM client_chat WHERE room LIKE '%id-a%'`).get().n && !raw.prepare(`SELECT COUNT(*) AS n FROM client_media_parts WHERE id NOT IN (SELECT id FROM client_media)`).get().n,
  "Konto gelöscht: Profil, Bilder, Nachrichten und private Verläufe weg " + rest);
r = await acct({ env: { ...env, DISCORD_CLIENT_ID: "1", DISCORD_CLIENT_SECRET: "2" }, request: new Request("https://x/api/acct/delete", { method: "POST", headers: { cookie: "hfh_s=sitzung-x", origin: "https://x" }, body: `{"confirm":"DELETE"}` }) });
ok(r.status === 200 && !raw.prepare(`SELECT COUNT(*) AS n FROM client_faces WHERE uid = ?`).get("d" + X).n && (await P("d", "?img=" + mx.avatar)).s === 404, "Konto gelöscht: die Nummer seines Bildes ist auch weg");
ai.close(); console.log(fails ? `${fails} FEHLER` : "alles ok"); process.exit(fails ? 1 : 0);
