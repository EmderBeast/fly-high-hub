// Test für functions/api/com/[[path]].js ohne wrangler: D1-Nachbau auf node:sqlite, drei Nutzer mit Hub-Sitzung (Cookie).
// Aufruf: node tools/com/api-test.mjs
import { fakeD1 } from "../client/d1.mjs";
import { gzipSync, gunzipSync } from "node:zlib";
import fs from "node:fs";
import { onRequest } from "../../functions/api/com/[[path]].js";
const { db, raw } = fakeD1({ slow: false });
raw.exec(`CREATE TABLE users (id TEXT PRIMARY KEY, name TEXT, avatar TEXT); CREATE TABLE sessions (th TEXT PRIMARY KEY, uid TEXT, created INTEGER, expires INTEGER)`);
const sha = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, "0")).join("");
const TOK = { a: "a".repeat(30), b: "b".repeat(30), c: "c".repeat(30), d: "d".repeat(30), e: "e".repeat(30) };
for (const [u, n] of [["a", "Fragender"], ["b", "Helfer"], ["c", "Dritter"], ["d", "Vierter"], ["e", "Chef"]]) {
  raw.prepare(`INSERT INTO users VALUES (?, ?, '')`).run("d" + u, n);
  raw.prepare(`INSERT INTO sessions VALUES (?, ?, 0, ?)`).run(await sha(TOK[u]), "d" + u, Date.now() + 1e6);
}
// b hat ein Bild bei Discord, dessen Adresse die Discord-ID enthält, und c einen Namen mit unsichtbaren Zeichen
const DID = "111222333444555666", PIC = DID + "/" + "ab".repeat(16);
raw.prepare(`UPDATE users SET avatar = ? WHERE id = 'db'`).run(PIC); raw.prepare(`UPDATE users SET name = ? WHERE id = 'dc'`).run("Drit\u200bter\u202e");
let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
const call = async (who, method, path, body, origin = "https://x") => {
  const seg = path.split("?")[0].split("/").filter(Boolean);
  const h = {}; if (who) h.cookie = "hfh_s=" + TOK[who]; if (origin && method !== "GET") h.origin = origin;
  const r = await onRequest({ env: { ACCOUNTS_DB: db, COM_ADMINS: "de" }, params: { path: seg }, request: new Request("https://x/api/com/" + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined }) });
  const ct = r.headers.get("content-type") || "";
  return { s: r.status, j: ct.includes("json") ? await r.json() : null, bin: ct.includes("gzip") ? new Uint8Array(await r.arrayBuffer()) : null };
};
const heads = { court: [1, 2, 3, 4, 5, 6].map(s => ({ i: 1100 + s, n: "Spieler " + s, p: "WS", r: "SSR", s })), libero: { i: 1110, n: "Libero", p: "Li", r: "SR" }, bench: [{ i: 1120, n: "Bank" }], coach: { i: 1, n: "Coach" }, notes: ["after rally 3: A for B", "<b>frech</b>"], score: "292.7M", name: "CC" };
const team = { slots: { 1: { id: 1101 } }, subs: [{ out: 1101, in: 1120 }] };
const snapObj = { roster: { 1101: { id: 1101, lv: 80 } }, own: { chars: [1101, 1120] } };
const snap = gzipSync(JSON.stringify(snapObj)).toString("base64");

ok((await call(null, "GET", "posts")).j.posts.length === 0, "leere Liste ohne Login lesbar");
ok((await call(null, "POST", "posts", { title: "x" })).s === 401, "schreiben ohne Login abgelehnt");
ok((await call("a", "POST", "posts", { title: "Hilfe", heads, team }, "https://böse.example")).s === 403, "fremde Herkunft abgelehnt");
ok((await call("a", "POST", "posts", { title: "Hi", heads, team })).s === 400, "zu kurzer Titel");
ok((await call("a", "POST", "posts", { title: "Hilfe bitte", heads, team: null })).s === 400, "ohne Team abgelehnt");
ok((await call("a", "POST", "posts", { title: "Hilfe bitte", heads, team, snap: "AAAA" })).s === 400, "Konto muss gzip sein");
const P = (await call("a", "POST", "posts", { kind: "help", mode: "cc", ver: "gl", title: "  Brauche Hilfe\nfür CC  ", body: "Was kann ich besser machen?\u0000", heads, team, snap })).j;
ok(/^[a-z2-9]{8}$/.test(P.id), "Hilfe-Beitrag angelegt " + P.id);
const P2 = (await call("b", "POST", "posts", { kind: "team", mode: "peak", title: "Mein Peak-Team", heads, team })).j;
let L = (await call("b", "GET", "posts")).j;
ok(L.posts.length === 2 && L.posts[0].id === P2.id && L.me.name === "Helfer", "Liste: neueste zuerst, eigener Name");
ok(L.posts[1].title === "Brauche Hilfe für CC" && L.posts[1].snap === true && !L.posts[1].mine && L.posts[0].mine && L.posts[1].team === undefined, "Liste: Titel bereinigt, Konto-Marke, mine, kein Team in der Liste");
ok(!("uid" in L.posts[0]) && !JSON.stringify(L).includes('"da"'), "keine Konto-IDs in der Antwort");
ok((await call(null, "GET", "posts?mode=peak")).j.posts.length === 1 && (await call(null, "GET", "posts?kind=help")).j.posts[0].id === P.id, "Filter mode und kind");
ok((await call("a", "GET", "posts?mine=1")).j.posts.length === 1, "meine Beiträge");
let G = (await call("b", "GET", "posts/" + P.id)).j;
ok(G.post.team.subs[0].in === 1120 && G.post.heads.court.length === 6 && G.post.heads.notes[1] === "<b>frech</b>" && G.post.body === "Was kann ich besser machen?", "Beitrag mit Team, Übersicht, Text ohne Steuerzeichen");
const S = await call("b", "GET", "posts/" + P.id + "/snap");
ok(S.s === 200 && JSON.parse(gunzipSync(S.bin)).own.chars.length === 2, "Konto des Fragenden kommt als gzip zurück");
ok((await call("b", "GET", "posts/" + P2.id + "/snap")).s === 404, "ohne Konto: 404");
// Kommentare
ok((await call("b", "POST", "posts/" + P.id + "/comments", { body: "x" })).s === 400, "leerer Kommentar abgelehnt");
const C1 = (await call("b", "POST", "posts/" + P.id + "/comments", { body: "Nimm den Libero für MB" })).j.comment;
ok(C1.id > 0 && C1.mine, "Kommentar von B");
// Vorschlag
const team2 = { slots: { 1: { id: 1102 } }, subs: [] };
const SG = (await call("b", "POST", "posts/" + P.id + "/sugs", { body: "So ist es besser", heads, team: team2 })).j;
ok(SG.id > 0, "Vorschlag von B");
let IN = (await call("a", "GET", "inbox")).j;
ok(IN.n === 2 && IN.items.some(x => x.kind === "sug" && x.from === "Helfer") && IN.items.some(x => x.kind === "com"), "Fragender sieht Vorschlag und Kommentar sofort im Eingang");
ok((await call("b", "GET", "inbox")).j.n === 0 && (await call(null, "GET", "inbox")).j.n === 0, "andere haben nichts im Eingang");
G = (await call("a", "GET", "posts/" + P.id)).j;
ok(G.sugs.length === 1 && G.sugs[0].fresh && G.comments.length === 1 && G.post.sugs === 1 && G.post.comments === 1 && G.sugs[0].team === undefined, "Beitrag zeigt Vorschlag (neu) und Kommentar, Zähler stimmen");
const SD = (await call("a", "GET", "sugs/" + SG.id)).j;
ok(SD.sug.team.slots[1].id === 1102 && SD.post.id === P.id, "Vorschlag samt Team abrufbar");
ok((await call("a", "GET", "posts/" + P.id)).j.sugs[0].fresh === false, "nach dem Öffnen nicht mehr neu");
ok((await call("a", "POST", "inbox/seen")).s === 200 && (await call("a", "GET", "inbox")).j.n === 0, "Eingang gelesen");
ok((await call("c", "POST", "posts/" + P.id + "/solved", { on: 1 })).s === 403 && (await call("a", "POST", "posts/" + P.id + "/solved", { on: 1 })).s === 200 && (await call(null, "GET", "posts/" + P.id)).j.post.solved, "gelöst setzt nur der Fragende");
// Videos
ok((await call("c", "POST", "comments", { target: "v:../x", body: "hallo" })).s === 400, "falsches Ziel abgelehnt");
ok((await call("c", "POST", "comments", { target: "v:cc-inarizaki", body: "Gutes Video" })).s === 200, "Kommentar unter einem Video");
ok((await call(null, "GET", "comments?target=v:cc-inarizaki")).j.comments[0].name === "Dritter", "Video-Kommentare lesbar");
ok((await call(null, "GET", "counts?targets=v:cc-inarizaki,v:leer")).j.counts["v:cc-inarizaki"] === 1, "Zähler je Video");
// Jedes Video, das es gibt, nimmt Kommentare an. Bis 24.12.2026 fielen alle mit einem Punkt im Namen heraus (cc-team-global-4.63.325), im Dienst und auf der Seite
{ const L = new URL("../../wiki/lib/", import.meta.url), lib = fs.readdirSync(L).filter(f => f.endsWith(".js")).map(f => fs.readFileSync(new URL(f, L), "utf8")).join("\n"), ids = [...new Set([...lib.matchAll(/\bid: ?"((?:cc|peak|sp|tab|hfh)-[a-z0-9._-]+)"/g)].map(m => m[1]))], seite = new RegExp(/OK = \/(.+?)\/;/.exec(fs.readFileSync(new URL("vidcom.js", L), "utf8"))[1]);
  const zu = []; for (const id of ids) if (!seite.test(id) || (await call(null, "GET", "comments?target=v:" + id)).s !== 200) zu.push(id); ok(ids.length > 20 && ids.some(i => i.includes(".")) && !zu.length, `Kommentare gehen unter allen ${ids.length} Videos` + (zu.length ? ": nicht bei " + zu.slice(0, 5).join(", ") : "")); }
// Bild und Name der Verfasser: lesen darf hier jeder, darum steht statt der Adresse bei Discord nur eine Nummer in der Antwort
{ const all = [await call(null, "GET", "posts"), await call("d", "GET", "posts/" + P.id), await call(null, "GET", "sugs/" + SG.id), await call(null, "GET", "comments?target=v:cc-inarizaki")].map(x => x.j), nr = all[0].posts[0].avatar;
  ok(/^[a-z2-9]{16}$/.test(nr) && all[1].comments[0].avatar === nr && all[1].sugs[0].avatar === nr && all[2].sug.avatar === nr && all[1].post.avatar === "" && !JSON.stringify(all).includes(DID), "Bilder nur als Nummer, überall dieselbe, ohne Discord-ID");
  const nr2 = (await call("c", "POST", "posts/" + P.id + "/comments", { body: "Hallo\u202e\u200b du\n \n \n \nda" })).j.comment.id, body = (await call("d", "GET", "posts/" + P.id)).j.comments.find(x => x.id === nr2).body; await call("c", "DELETE", "comments/" + nr2);
  ok(body === "Hallo du\n\nda" && all[3].comments[0].name === "Dritter" && !/[\u200b\u202e]/.test(JSON.stringify(all)), "Namen und Texte ohne unsichtbare Zeichen");
  const real = globalThis.fetch, got = []; let da = true; globalThis.fetch = async u => (got.push(String(u)), new Response(da ? new Uint8Array([137, 80, 78, 71]) : "", { status: da ? 200 : 404 }));
  const pic = n => onRequest({ env: { ACCOUNTS_DB: db }, params: { path: ["face", n] }, request: new Request("https://x/api/com/face/" + n) }), r = await pic(nr);
  ok(r.status === 200 && r.headers.get("content-type") === "image/png" && got.join() === `https://cdn.discordapp.com/avatars/${PIC}.png?size=64`, "das Bild dazu holt der Hub, auch ohne Anmeldung");
  const none = await Promise.all(["aaaaaaaaaaaaaaaa", "../" + nr, PIC, ""].map(pic)); ok(none.every(x => x.status === 404) && got.length === 1, "andere Nummern und Adressen geben nichts");
  // Wer nur im Chat ist, hat auch eine Nummer. Sein Bild gibt es hier ohne Anmeldung nicht, und wessen Beiträge alle ausgeblendet sind, auch nicht
  raw.prepare(`INSERT INTO users VALUES ('df', 'Nur im Chat', ?)`).run("999888777666555444/" + "cd".repeat(16)); raw.prepare(`INSERT INTO client_faces (id, uid) VALUES (?, 'df')`).run("chatnurchatnurch");
  const hide = by => { for (const t of ["posts", "sugs", "comments"]) raw.exec(`UPDATE com_${t} SET hidden = hidden + ${by} WHERE uid = 'db'`); }, chat = (await pic("chatnurchatnurch")).status; hide(2); const weg = (await pic(nr)).status; hide(-2);
  ok(chat === 404 && weg === 404 && got.length === 1 && (await pic(nr)).status === 200, `Bilder ohne Anmeldung nur von Leuten, von denen hier etwas zu sehen ist (${chat}, ${weg})`);
  // Nur ein Kommentar unter einem fremden Beitrag: Ist der Beitrag ausgeblendet, sieht den Kommentar niemand mehr, also auch das Bild nicht
  const K = "nurkommentarnurk"; raw.prepare(`INSERT INTO users VALUES ('dg', 'Kommentar', ?)`).run("777666555444333222/" + "ef".repeat(16)); raw.prepare(`INSERT INTO client_faces (id, uid) VALUES (?, 'dg')`).run(K); raw.prepare(`INSERT INTO com_comments (target, uid, uname, created, body) VALUES (?, 'dg', 'Kommentar', 1, 'Gut so')`).run("p:" + P.id);
  const auf = (await pic(K)).status; raw.exec(`UPDATE com_posts SET hidden = 2 WHERE id = '${P.id}'`); const zu = (await pic(K)).status; raw.exec(`UPDATE com_posts SET hidden = 0 WHERE id = '${P.id}'; DELETE FROM com_comments WHERE uid = 'dg'`); ok(auf === 200 && zu === 404, `Kommentar unter einem ausgeblendeten Beitrag: kein Bild (${auf}, ${zu})`);
  // Konto gelöscht, ein Beitrag von ihm steht noch da: Beim Ansehen entsteht keine neue Nummer mit seiner Konto-ID
  raw.exec(`CREATE TEMP TABLE merk AS SELECT * FROM users WHERE id = 'db'; DELETE FROM users WHERE id = 'db'; DELETE FROM client_faces WHERE uid = 'db'`); const ohne = JSON.stringify([(await call(null, "GET", "posts")).j, (await call("d", "GET", "posts/" + P.id)).j]), neu = raw.prepare(`SELECT COUNT(*) AS n FROM client_faces WHERE uid = 'db'`).get().n;
  raw.exec(`INSERT INTO users SELECT * FROM merk; DROP TABLE merk`); raw.prepare(`INSERT INTO client_faces (id, uid) VALUES (?, 'db')`).run(nr); ok(neu === 0 && ohne.includes("Helfer") && !ohne.includes(DID), "gelöschtes Konto: der Beitrag bleibt lesbar, eine neue Nummer entsteht nicht");
  da = false; ok((await pic(nr)).status === 404, "Bild bei Discord weg: 404"); globalThis.fetch = real; }
// Melden und Löschen
for (const w of ["a", "c"]) await call(w, "POST", "report", { target: "c:" + C1.id });
ok((await call(null, "GET", "posts/" + P.id)).j.comments.length === 1, "zwei Meldungen: noch sichtbar");
await call("d", "POST", "report", { target: "c:" + C1.id, reason: "copyright", note: "Bild von meiner Seite kopiert" });
{ // Meldungen mit Grund (17.12.2026): nur der Admin sieht die Liste, ohne wer gemeldet hat
  ok((await call("c", "GET", "reports")).s === 403 && (await call(null, "GET", "reports")).s === 403, "Meldeliste: nur Admin");
  const L = (await call("e", "GET", "reports")).j.items, x = L.find(i => i.target === "c:" + C1.id);
  ok(x && x.n === 3 && x.reasons.other === 2 && x.reasons.copyright === 1 && x.notes[0] === "Bild von meiner Seite kopiert" && x.post === P.id && !JSON.stringify(x).includes("\"dd\""), "Meldeliste: Anzahl, Gründe, Notiz, Beitrag, ohne Melder");
  await call("d", "POST", "report", { target: "c:" + C1.id, reason: "quatsch" });
  ok((await call("e", "GET", "reports")).j.items.find(i => i.target === "c:" + C1.id).reasons.other === 3, "unbekannter Grund wird 'other', erneute Meldung zählt nicht doppelt");
}
ok((await call(null, "GET", "posts/" + P.id)).j.comments.length === 0 && (await call("b", "GET", "posts/" + P.id)).j.comments[0].hidden, "drei Meldungen: ausgeblendet, Verfasser sieht es noch");
ok((await call("c", "POST", "hide", { target: "c:" + C1.id, on: 0 })).s === 403 && (await call("e", "POST", "hide", { target: "c:" + C1.id, on: 0 })).s === 200 && (await call(null, "GET", "posts/" + P.id)).j.comments.length === 1, "nur der Admin blendet wieder ein");
ok((await call("c", "DELETE", "comments/" + C1.id)).s === 403, "Fremder löscht keinen Kommentar");
ok((await call("a", "DELETE", "comments/" + C1.id)).s === 200 && (await call(null, "GET", "posts/" + P.id)).j.post.comments === 0, "Fragender löscht Kommentar im eigenen Beitrag, Zähler sinkt");
ok((await call("c", "DELETE", "posts/" + P.id)).s === 403 && (await call("e", "DELETE", "posts/" + P2.id)).s === 200, "Beitrag löschen: Fremder nein, Admin ja");
ok((await call("a", "DELETE", "posts/" + P.id)).s === 200 && (await call(null, "GET", "posts")).j.posts.length === 0 && (await call(null, "GET", "sugs/" + SG.id)).s === 404, "eigenen Beitrag löschen nimmt Vorschläge mit");
for (let i = 0; i < 10; i++) await call("c", "POST", "posts", { title: "Team " + i, heads, team });
ok((await call("c", "POST", "posts", { title: "noch eins", heads, team })).s === 429, "höchstens 10 Beiträge am Tag");
ok((await call("a", "POST", "posts", { title: "zu groß", heads, team: { x: "y".repeat(230 * 1024) } })).s === 400, "zu großes Team abgelehnt");
console.log(fails ? `${fails} FEHLER` : "alles ok");
process.exit(fails ? 1 : 0);
