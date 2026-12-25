// Test für GET /api/client/konto/own (eigenes Spielkonto mit Client-Token) ohne wrangler: D1-Nachbau auf node:sqlite.
// Aufruf: node tools/client/konto-own-test.mjs
import { fakeD1 } from "./d1.mjs";
import { onRequest } from "../../functions/api/client/[[path]].js";
const { db, raw } = fakeD1({ slow: false });
raw.exec(`CREATE TABLE users (id TEXT PRIMARY KEY, name TEXT, avatar TEXT)`);
const sha = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, "0")).join("");
const env = { ACCOUNTS_DB: db, DISCORD_CLIENT_ID: "x", DISCORD_CLIENT_SECRET: "x" };
const TOK = { a: "a".repeat(30), b: "b".repeat(30) };
let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
const call = async (who, path = "konto/own", body) => {
  const r = await onRequest({ env, request: new Request("https://x/api/client/" + path, {
    method: body ? "PUT" : "GET", headers: who ? { authorization: "Bearer " + TOK[who] } : {}, body: body ? JSON.stringify(body) : undefined }) });
  return { s: r.status, j: await r.json(), cc: r.headers.get("cache-control") };
};
ok((await call(null)).s === 401, "ohne Token abgelehnt");   // legt auch die Tabellen an
for (const u of ["a", "b"]) {
  raw.prepare(`INSERT INTO users VALUES (?, ?, '')`).run(u, "Nutzer " + u);
  raw.prepare(`INSERT INTO client_tokens (th, uid, seen) VALUES (?, ?, ?)`).run(await sha(TOK[u]), u, Date.now());
}
const leer = await call("a");
ok(leer.s === 200 && leer.j.caps.length === 0 && leer.j.app === null && leer.cc === "no-store", "nichts da, auch ohne Tabelle items: leer statt Fehler");

const cap = t => ({ hfhcap: 1, t, msgs: { "0901": "AAEC" } });
for (const [uid, t] of [["111", 1], ["111", 2], ["222", 3]]) ok((await call("a", "konto", { region: "gl", game_uid: uid, instance: "X", name: "Test", cap: cap(t) })).s === 200, `Mitschnitt ${uid}/${t} hochgeladen`);
const c = (await call("a")).j.caps;
ok(c.length === 2 && new Set(c.map(x => x.game_uid)).size === 2, "je Spieler-ID nur der neueste Mitschnitt");
const one = await call("a", "konto/own?id=" + c.find(x => x.game_uid === "111").id);
ok(one.s === 200 && one.j.t === 2 && one.j.msgs["0901"] === "AAEC", "der neueste Mitschnitt lässt sich holen");
ok((await call("b")).j.caps.length === 0, "fremdes Hub-Konto sieht keine Mitschnitte");
ok((await call("b", "konto/own?id=" + c[0].id)).s === 404, "fremder Mitschnitt auch mit bekannter Nummer nicht lesbar");
ok((await call(null, "konto/own?id=" + c[0].id)).s === 401, "Mitschnitt ohne Token abgelehnt");
ok((await call("a", "konto?id=" + c[0].id)).s === 401, "der alte Weg bleibt der Hub-Sitzung vorbehalten");

// eine Uhrzeit, die keine ist: es gilt der Eingang, nie „leer“ (die Seiten zeigen sie an)
for (const t of ["1e999", "-5", "0", "null", '"gestern"']) await onRequest({ env, request: new Request("https://x/api/client/konto", { method: "PUT", headers: { authorization: "Bearer " + TOK.b }, body: `{"region":"gl","game_uid":"333","cap":{"hfhcap":1,"t":${t},"msgs":{"0901":"AAEC"}}}` }) });
const zeiten = raw.prepare(`SELECT json_extract(data, '$.t') AS t FROM client_cap_parts p JOIN client_caps c ON c.id = p.cap_id WHERE c.uid = 'b'`).all().map(r => r.t);
ok(zeiten.length === 5 && zeiten.every(t => Math.abs(t - Date.now()) < 6e4), "Mitschnitt ohne brauchbare Uhrzeit bekommt die des Eingangs");

raw.exec(`CREATE TABLE items (uid TEXT NOT NULL, k TEXT NOT NULL, v TEXT, rev INTEGER NOT NULL, t INTEGER, PRIMARY KEY (uid, k))`);
const put = (u, k, v) => raw.prepare(`INSERT OR REPLACE INTO items VALUES (?, ?, ?, 1, 1)`).run(u, "hfh-cc-sim-v1:" + k, v);
const mine = { own: { chars: [1101], mems: { 211103: 2 }, game: 5000 }, roster: { 1101: { id: 1101, lv: 80, skill: { S1: 3, S2: 2, S3: 0, S4: 1 } } }, pots: { list: [1, 2, 3] } };
put("a", "profiles", JSON.stringify({ mine, friend: { own: { chars: [9] } } }));
put("a", "accounts", JSON.stringify({ cur: "a1", list: [{ id: "a1", name: "Haupt" }], data: {} }));
const app = (await call("a")).j.app;
ok(app && app.t === 5000 && app.name === "Haupt" && app.own.mems["211103"] === 2 && app.roster["1101"].skill.S1 === 3, "„Mein Account“ der Handy-App kommt mit");
ok(!("pots" in app) && !JSON.stringify(app).includes("friend"), "nur Karten und Memories, keine anderen Profile");
ok((await call("b")).j.app === null, "fremdes Hub-Konto bekommt es nicht");
// Ein Beitrag aus der Community ist offen: In „profiles“ liegt das Konto des anderen, das eigene wartet in „accounts“
const fremd = { own: { chars: [9], game: 7000 }, roster: { 9: { id: 9 } } }, post = (prev, list, data) => { put("a", "profiles", JSON.stringify({ mine: fremd })); put("a", "accounts", JSON.stringify({ cur: "cabcdefgh", list: [...list, { id: "cabcdefgh", name: "Fremd", com: { post: "abcdefgh", prev } }], data })); };
post("a2", [{ id: "a1", name: "Haupt" }, { id: "a2", name: "Zweit" }], { a1: { own: { chars: [5], game: 1 } }, a2: mine });
const offen = (await call("a")).j.app; ok(offen && offen.t === 5000 && offen.name === "Zweit" && offen.roster["1101"].skill.S1 === 3 && !JSON.stringify(offen).includes("Fremd"), "offener Beitrag aus der Community: es kommt der eigene Account");
post("weg", [null, { id: "a1", name: "Haupt" }], { a1: mine }); ok(((await call("a")).j.app || {}).name === "Haupt", "gibt es den Account von vorher nicht mehr, zählt der erste eigene");
post("a1", [], {}); ok((await call("a")).j.app === null, "gar kein eigener Account: nie das Konto des anderen");
post("x", [{ id: 'x"y', name: "Haupt" }], {}); ok((await call("a")).s === 200 && (await call("a")).j.app === null, "ein unmöglicher Name stört nicht");
put("a", "accounts", JSON.stringify({ cur: "a1", list: [{ id: "a1", name: "Haupt" }], data: {} }));
put("a", "profiles", JSON.stringify({ mine: { own: { chars: [1101] }, roster: {} } }));
ok((await call("a")).j.app === null, "von Hand angekreuzte Karten zählen nicht als Konto aus dem Spiel");
put("a", "profiles", "{kaputt");
ok((await call("a")).s === 200 && (await call("a")).j.app === null, "kaputter Eintrag stört nicht");
// Android WebView through the signed-in Hub. No game data or live network.
raw.exec("CREATE TABLE sessions (th TEXT PRIMARY KEY, uid TEXT, expires INTEGER)");
for (const u of ["a","b"]) raw.prepare("INSERT INTO sessions VALUES (?,?,?)").run(await sha("test-"+u),u,Date.now()+60000);
async function hub(who, path, body, origin="https://x") {
  const request = new Request("https://x/api/client/"+path, {
    method: body ? "POST" : "GET", headers: {origin, cookie:"hfh_s=test-"+who,"content-type":"application/json"},
    body: body && JSON.stringify(body)
  });
  const r = await onRequest({env,request});
  return {s:r.status,j:await r.json()};
}
const mobile = {account:"a", consent:true,region:"gl",game_uid:"android-0123456789ab",cap:cap(100)};
const upload = (obj,who="a",origin) => hub(who,"konto/mobile",obj,origin);
ok((await upload(mobile,"guest")).s===401,"Android requires login");
ok((await upload(mobile,"a","https://other.invalid")).s===403,"Android requires same origin");
ok((await upload(mobile,"b")).s===403,"changed account rejected");
ok((await upload({...mobile,consent:false})).s===403,"consent required");
for (const msgs of [{"1801":"AAEC"},{"0901":"AAEC","FFFF":"AAEC"},{"0901":"!bad"}])
  ok((await upload({...mobile,cap:{...cap(100),msgs}})).s===400,"invalid inventory rejected");
const first = await upload(mobile);
ok(first.s===200 && first.j.id,"Android capture saved");
ok((await upload(mobile)).j.id===first.j.id,"retry does not duplicate");
const readPath="konto?id="+first.j.id;
ok((await hub("b",readPath)).s===404,"other account cannot read Android capture");
const entry = (await hub("a",readPath)).j;
ok(entry.meta?.instance==="Android" && entry.msgs["0901"]==="AAEC" && entry.src==="client","Android archive read");
ok((await call("a","konto/own?id="+first.j.id)).j.meta?.id===first.j.id,"Windows can load the same capture");
for (let t=101;t<=111;t++) await upload({...mobile,cap:cap(t)});
const retry = await upload({...mobile,cap:cap(108)});
const archive = (await hub("a","konten")).j.caps;
ok(retry.j.id===archive[3].id && retry.j.id!==archive[0].id,"late retry cannot replace a newer capture");
ok(archive.filter(c=>c.instance==="Android").length===10 && archive.some(c=>c.game_uid==="111"),"Android retention leaves Windows history intact");
console.log(fails ? `${fails} FEHLER` : "alles ok");
process.exit(fails ? 1 : 0);
