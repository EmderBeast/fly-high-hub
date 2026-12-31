// Private Extrafigur (functions/api/priv): nur das Konto des Inhabers bekommt etwas, alle anderen überall dieselbe 404.
// node tools/client/priv-test.mjs
import { fakeD1, sha256 } from "./d1.mjs";
import { ADMIN_H } from "../../chat-api/token.js";
import { onRequest } from "../../functions/api/priv/[[path]].js";

const { db, raw } = fakeD1({ slow: false }), O = "http://localhost", env = { ACCOUNTS_DB: db, CLIENT_ADMINS: "other", CAP_ADMINS: "other" };
raw.exec(`CREATE TABLE users (id TEXT PRIMARY KEY, name TEXT, avatar TEXT, created INTEGER); CREATE TABLE sessions (th TEXT PRIMARY KEY, uid TEXT, expires INTEGER)`);
for (const [u, tok] of [["owner", "s-owner"], ["other", "s-other"]]) raw.prepare(`INSERT INTO sessions VALUES (?, ?, ?)`).run(await sha256(tok), u, Date.now() + 1e7);
ADMIN_H.push(await sha256("owner"));
const call = (path, { who, method = "GET", body, origin = O } = {}) => onRequest({ env, request: new Request(O + "/api/priv" + path, { method, body, headers: { ...(who ? { cookie: "hfh_s=s-" + who } : {}), ...(method === "POST" && origin ? { origin } : {}) } }) });
let bad = 0; const check = (ok, what) => { if (!ok) { bad++; console.log("FAIL " + what); } };

const look = JSON.stringify({ name: "Test", style: "a", view: "pixel", w: 10, anim: { idle: [1, 1] } });
check((await call("/a-pixel/stand.webp", { who: "owner", method: "POST", body: new Uint8Array([1, 2, 3]) })).status === 200, "owner uploads");
check((await call("/a-pixel/look.json", { who: "owner", method: "POST", body: look })).status === 200, "owner uploads look");
for (const who of [undefined, "other", "nobody"]) for (const p of ["", "/a-pixel/stand.webp", "/a-pixel/look.json", "/a-pixel/none.webp"]) {
  const r = await call(p, { who });
  check(r.status === 404 && (await r.text()) === '{"error":"not_found"}' && r.headers.get("cache-control") === "private, no-store", `${who || "signed out"} GET ${p || "/"}`);
}
for (const who of [undefined, "other"]) check((await call("/a-pixel/stand.webp", { who, method: "POST", body: "x" })).status === 404, `${who || "signed out"} upload`);
check((await call("/a-pixel/stand.webp", { who: "owner", method: "POST", body: "x", origin: "https://evil.example" })).status === 404, "upload from another site");
const list = await call("", { who: "owner" }), j = await list.json();
check(list.status === 200 && j.looks.length === 1 && j.looks[0].id === "a-pixel" && j.looks[0].name === "Test", "owner list");
const img = await call("/a-pixel/stand.webp", { who: "owner" });
check(img.status === 200 && img.headers.get("content-type") === "image/webp" && img.headers.get("cache-control") === "private, no-store" && (await img.arrayBuffer()).byteLength === 3, "owner image");
for (const p of ["/../x.json", "/a-pixel/x.js", "/A/x.png", "/a-pixel"]) check((await call(p, { who: "owner" })).status === 404, "odd path " + p);
check((await call("/a-pixel/big.png", { who: "owner", method: "POST", body: new Uint8Array(1_600_000) })).status === 413, "too big");
console.log(bad ? bad + " failed" : "priv ok"); process.exit(bad ? 1 : 0);
