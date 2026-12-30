// Der Hub für Tests im Browser: die Dateien aus dem Ordner und der echte Konto-Dienst, nur die Datenbank ist nachgebaut.
//   const S = await serve(Hub-Ordner);   S.origin, S.raw (Datenbank), S.close(), await S.session(Token)   = angemeldet mit Cookie hfh_s=Token
//   S.session(Token, UID2) meldet das zweite Konto an (Name „Zweit“)
//   S.down = true          alle Dienste antworten mit 500, wie bei einer Datenbank, die nicht antwortet
//   S.full = "read"        Tageslimit der Datenbank erreicht, bei "write" nur das fürs Schreiben (chat-api/quota.js). S.full = "" = ein neuer Tag
//   S.wait = { "/api/acct/backups": 1500 }   diese Antworten brauchen so viele Millisekunden länger
const http = require("http"), fs = require("fs"), path = require("path"), { pathToFileURL } = require("url");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const UID = "d123456789012345678", UID2 = "d223456789012345678";

exports.UID = UID; exports.UID2 = UID2;
exports.serve = async function serve(HUB) {
  const load = p => import(pathToFileURL(path.join(HUB, p)).href), { fakeD1, sha256 } = await import(pathToFileURL(path.join(__dirname, "../client/d1.mjs")).href), { onRequest } = await load("functions/api/acct/[[path]].js"), gate = (await load("functions/api/_middleware.js")).onRequest;
  const { db, raw, fail } = fakeD1({ slow: true }), env = { ACCOUNTS_DB: db, DISCORD_CLIENT_ID: "42", DISCORD_CLIENT_SECRET: "x" }, S = { raw, down: false, wait: {}, get full() { return fail.full; }, set full(x) { fail.full = x; } };
  const srv = http.createServer(async (q, s) => {
    const u = new URL(q.url, S.origin), L = []; for await (const c of q) L.push(c);
    if (u.pathname.startsWith("/api/") && S.down) return s.writeHead(500, { "content-type": "application/json; charset=utf-8" }).end('{"error":"server"}');
    if (u.pathname.startsWith("/api/acct/")) {
      const h = { ...q.headers }; for (const k of ["connection", "host", "content-length"]) delete h[k];
      const ctx = { env, params: {}, data: {}, waitUntil: p => p.catch(() => {}), request: new Request(u, { method: q.method, headers: h, body: L.length ? Buffer.concat(L) : undefined }) };
      const r = await gate({ ...ctx, next: () => onRequest(ctx) });   // durch den Vorbau aller Dienste, wie im Betrieb
      if (S.wait[u.pathname]) await new Promise(f => setTimeout(f, S.wait[u.pathname]));
      return s.writeHead(r.status, Object.fromEntries(r.headers)).end(Buffer.from(await r.arrayBuffer()));
    }
    let f = path.join(HUB, decodeURIComponent(u.pathname)); if (f.endsWith(path.sep)) f += "index.html";
    if (u.pathname.startsWith("/api/") || !f.startsWith(HUB) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return s.writeHead(404).end();
    s.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }).end(fs.readFileSync(f));
  });
  await new Promise(r => srv.listen(0, r)); S.origin = "http://localhost:" + srv.address().port; await fetch(S.origin + "/api/acct/me");
  for (const [id, name] of [[UID, "Test"], [UID2, "Zweit"]]) raw.prepare(`INSERT INTO users (id, name, avatar, created, seen) VALUES (?, ?, '', 1, 1)`).run(id, name);
  S.close = () => { srv.close(); srv.closeAllConnections(); }; S.session = async (tok, uid = UID) => raw.prepare(`INSERT INTO sessions (th, uid, created, expires) VALUES (?, ?, 1, ?)`).run(await sha256(tok), uid, Date.now() + 1e9);
  return S;
};
