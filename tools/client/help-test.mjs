// Test für functions/api/client/help.js + functions/api/bot/help.js ohne wrangler (node:sqlite statt D1, Anthropic als
// Test-Server auf localhost). Aufruf: node tools/client/help-test.mjs
// Echte KI (kostet ein paar Cent, braucht ANTHROPIC_API_KEY): node tools/client/help-test.mjs --live
import { fakeD1 } from "./d1.mjs";
import http from "node:http";
import { onRequest as help, cleanReport } from "../../functions/api/client/help.js";
import { onRequest as botHelp } from "../../functions/api/bot/help.js";
import { scrubText, scrubReport, checkReport, startCrash, verCmp } from "../../chat-api/clienthelp.js";

const LIVE = process.argv.includes("--live");
const { db, raw } = fakeD1({ slow: false });
raw.exec(`CREATE TABLE users (id TEXT PRIMARY KEY, name TEXT, avatar TEXT); CREATE TABLE client_tokens (id INTEGER PRIMARY KEY, th TEXT, uid TEXT, seen INTEGER);
  CREATE TABLE sessions (th TEXT PRIMARY KEY, uid TEXT, expires INTEGER);
  CREATE TABLE bot_links (uid TEXT PRIMARY KEY, linked INTEGER NOT NULL DEFAULT 0, compare INTEGER NOT NULL DEFAULT 0, t INTEGER)`);
const sha = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, "0")).join("");
const DID = "123456789012345678", TOK = { boss: "b".repeat(30), u: "u".repeat(30) };
for (const [k, id] of [["boss", "dBOSS"], ["u", "d" + DID]]) {
  raw.prepare(`INSERT INTO users VALUES (?, 'x', '')`).run(id);
  raw.prepare(`INSERT INTO client_tokens (th, uid, seen) VALUES (?, ?, ${Date.now()})`).run(await sha(TOK[k]), id);
}
raw.prepare(`INSERT INTO sessions VALUES (?, 'dBOSS', ?)`).run(await sha("s".repeat(40)), Date.now() + 1e6);

// Anthropic-Ersatz: merkt sich die Anfragen, antwortet mit festem Text (oder Fehler)
const seen = []; let mode = "ok";
const srv = http.createServer((q, r) => {
  let body = ""; q.on("data", c => body += c); q.on("end", () => {
    seen.push(JSON.parse(body));
    if (mode === "fail") { r.writeHead(500); r.end("boom"); return; }
    r.writeHead(200, { "content-type": "application/json" });
    r.end(JSON.stringify({ stop_reason: "end_turn", content: [{ type: "text", text: "Deine Version 1.2.28 kann keine Bankkarten holen. Mail test@x.de" }] }));
  });
});
await new Promise(res => srv.listen(0, "127.0.0.1", res));
const env = { ACCOUNTS_DB: db, CLIENT_ADMINS: "dBOSS", HELP_STABLE: "1.2.34", HFH_BOT_KEY: "k".repeat(32),
  ANTHROPIC_API_KEY: LIVE ? process.env.ANTHROPIC_API_KEY : "test", ...(LIVE ? {} : { ANTHROPIC_API_BASE: "http://127.0.0.1:" + srv.address().port }) };

let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
const call = async (who, body, q = "", ip = "1.2.3.4") => {
  const headers = { "cf-connecting-ip": ip };
  if (who === "cookie") headers.cookie = "hfh_s=" + "s".repeat(40); else if (who) headers.authorization = "Bearer " + TOK[who];
  const r = await help({ env, request: new Request("https://x/api/client/help" + q, { method: body ? "POST" : "GET", headers, body: body ? JSON.stringify(body) : undefined }) });
  return { s: r.status, j: await r.json() };
};
const bot = async (method, q, body, key = env.HFH_BOT_KEY) => {
  const r = await botHelp({ env, request: new Request("https://x/api/bot/help" + q, { method, headers: { authorization: "Bearer " + key }, body: body ? JSON.stringify(body) : undefined }) });
  return { s: r.status, j: await r.json() };
};

// Berros Fall (Fake-Daten, Namen erfunden)
const berro = {
  v: 1, question: "", lang: "de", page: "tests",
  client: { version: "1.2.28", channel: "stable", public: true, os: "Windows 10.0.22631" },
  status: { launcher_state: "running", target: "garena", ld_found: true, instance_running: true, game_running: true, adb_ok: true, garena_hud_on: true, capture_on: true, relay_running: true, hub_connected: true, join_rewards: true, game_lang: "en", resolution: "1600x900" },
  mylist: { enabled: true, status: "Start: nothing to play", stopped: "no test could start", ready_ok: false, ready_reason: "Tanaka (2) is on the bench in lineup 2",
    left_out: ["Lineup 2 left out: Tanaka on the bench"], log: ["22:30:01 Start pressed", "22:30:02 Instance: Fakeacc1 ready", "22:30:02 Lineup 2 left out: Tanaka on the bench", "22:30:03 friend: Fakefriend99 not needed"] },
  lineups: [{ n: 2, mode: "cc", field: [5703, 1101, 2201, 3301, 4401, 1501], libero: 3105, bench: [1205] }],
  diag: "HFH Client 1.2.28\nInstance Fakeacc1\nLDPlayer D:\\LDPlayer\\LDPlayer9\nLog C:\\Users\\Fakeperson\\AppData\\HFH\\client.log\nPublic IP 85.12.34.56 local 192.168.0.12\nplayer_id=987654321\nAuthorization: Bearer abcdefghijklmnopqrstuvwxyz123456\nmail fake@example.com",
  logs: { client: "ERROR queue: Tanaka bench\n".repeat(50), launcher: "relay ok" },
  token: "should-never-be-stored", game_uid: "987654321",
};

// --- Regeln ---
const f0 = checkReport({ ...berro, question: "" }, { stable: "1.2.34" });
ok(f0.some(f => f.id === "update") && f0.some(f => f.id === "bench_old"), "Regeln: Berro = Update + Bank (alt): " + f0.map(f => f.id).join(","));
ok(!checkReport({ ...berro, client: { version: "1.2.33" } }, { stable: "1.2.34" }).some(f => f.id === "bench_old"), "ab 1.2.31 kein bench_old");
ok(checkReport({ client: { version: "1.2.34" }, status: { capture_on: false, instance_running: true, adb_ok: false } }).map(f => f.id).join() === "adb,capture_off", "ADB + Capture aus");
ok(checkReport({ client: { version: "1.2.34" }, status: { game_lang: "de", resolution: "1280x1024" }, mylist: { enabled: true, status: "x" } }).map(f => f.id).join() === "game_lang,resolution", "Sprache + Auflösung");
{ const dv = { client: { version: "0.9.0", public: false }, question: "help the sim does not work, login", status: { instance_running: true, adb_ok: false } };
  const ids = checkReport(dv, { stable: "1.2.47" }).map(f => f.id);
  ok(!ids.includes("update") && !ids.includes("old_redirect") && ids.includes("adb"), "Entwicklerfassung 0.9.0: kein Update-/Login-Rat, ADB bleibt: " + ids.join(","));
  ok(!checkReport({ ...berro, client: { version: "1.2.28", public: false } }, { stable: "1.2.34" }).some(f => f.id === "bench_old" || f.id === "update"), "public:false ohne Versions-Regeln"); }
ok(checkReport(scrubReport({ client: { version: "1.2.49" }, status: { instance_running: true, adb_ok: false }, diag: "Instance <instance> #0 emulator-5554 running=True adb=False adbDebug=1" })).map(f => f.id).join() === "adb_flaky", "ADB debugging an (adbDebug=1): kein Einschalt-Rat");
ok(checkReport({ client: { version: "0.9.0", public: false }, status: {}, mylist: { enabled: true, status: "ready", items: [{ test: "Against <friend>: these tests come from the friend's team. Shirabu (Blazing Beach) from the bench", state: "waiting" }] } }).map(f => f.id).join() === "bench_test", "Freundes-Bank-Test: bench_test statt bench_old");
ok(checkReport({ client: { version: "1.2.49" }, status: {}, mylist: { enabled: true, items: [{ test: "Kenjiro Shirabu – High-level Coordination", state: "waiting", via_friend: true, bench: true }] } }).map(f => f.id).join() === "bench_friend", "Client-Feld via_friend + bench: bench_friend");
ok(checkReport({ client: { version: "1.2.50" }, status: {}, mylist: { enabled: true, log: ["x: card on the bench"], items: [{ test: "Kenjiro Shirabu – High-level Coordination", state: "waiting", friend: true }] } }).map(f => f.id).join() === "bench_friend", "Client-Feld friend (1.2.50): bench_friend");
ok(checkReport({ client: { version: "1.2.50" }, status: { instance_running: true, adb_ok: false, adb_listed: {} } }).map(f => f.id).join() === "adb_server", "ADB listet nichts: adb_server");
ok(scrubReport({ status: { adb_listed: { "127.0.0.1:5555": "device" }, adb_serial: "tcp" } }).status.adb_listed["127.0.0.1:5555"] === "device", "ADB-Adresse bleibt beim Säubern erhalten");
ok(checkReport({ client: { version: "0.9.0", public: false }, status: {}, mylist: { enabled: true, ready_reason: "Nothing to play: the list is empty.", items: [{ test: "Kenjiro Shirabu – High-level Coordination from the bench", state: "waiting" }] } }).map(f => f.id).join() === "bench_test", "Bank-Test im Titel: nur bench_test, kein Lineup-Fund");
// BlueStacks (ab 1.2.63): der erste Schritt, der nicht geht, wird genannt, nie ein LDPlayer-Rat
{ const good = { adb_switch: true, port: 6555, adb: true, booted: true, screen: "1600x900", game: true, app: 21, vpn_allowed: true, vpn_on: true, via: "pc", to_pc: true };
  const rep = (way, st = {}, more = {}) => ({ client: { version: "1.2.63" }, status: { launcher_state: "running", target: "garena", ld_found: true, emulator: "bluestacks",
    emulators: { ldplayer: 0, bluestacks: 1 }, instance_running: true, adb_ok: way.adb !== false, capture_on: true, relay_running: true, game_running: true, bluestacks: { ...good, ...way }, ...st }, ...more });
  const ids = r => checkReport(scrubReport(r), { stable: "1.2.63" }).map(f => f.id).join();
  ok(ids(rep({})) === "", "BlueStacks: alles in Ordnung, kein Fund: " + ids(rep({})));
  for (const [way, id] of [[{ adb_switch: false, adb: false }, "bs_adb_off"], [{ adb: false }, "bs_no_answer"], [{ booted: false, game: false, app: 0 }, "bs_booting"], [{ game: false, app: 0 }, "bs_game"],
    [{ app: 0, vpn_allowed: false, vpn_on: false }, "bs_app"], [{ app: 20, vpn_allowed: false, vpn_on: false }, "bs_app_old"], [{ vpn_allowed: false, vpn_on: false }, "bs_vpn"],
    [{ vpn_on: false }, "bs_vpn_off"], [{ to_pc: false }, "bs_way"], [{ via: "garena" }, "bs_direct"]]) ok(ids(rep(way)) === id, "BlueStacks: " + id + " (" + ids(rep(way)) + ")");
  ok(ids(rep({ vpn_on: false, to_pc: false }, { launcher_state: "off", capture_on: false, game_running: false })) === "capture_off", "BlueStacks: vor PLAY ist die Verbindung aus, das ist kein Fehler");
  ok(ids(rep({ via: "garena" }, { launcher_state: "off", capture_on: false })) === "capture_off" && ids(rep({ via: "garena", vpn_on: false }, { garena_hud_on: false })) === "capture_off", "BlueStacks: Mitschnitt aus, dann ist das der Grund und nicht der Client");
  ok(ids(rep({}, { bluestacks: null, adb_ok: false })) === "bs_no_answer", "BlueStacks: Prüfung ohne Ergebnis, ADB antwortet nicht");
  ok(ids(rep({}, { target: "private-gl" })) === "bs_server", "BlueStacks: Test-Server geht dort nicht");
  const closed = rep({}, { instance_running: false, game_running: false }); closed.status.bluestacks = { adb_switch: true, port: 6555, adb: false };
  ok(ids(closed) === "", "BlueStacks zu: kein Fund");
  Object.assign(closed.status.bluestacks, { booted: false, game: false, app: 0, vpn_allowed: false });
  ok(ids(closed) === "", "BlueStacks zu: auch mit leeren Angaben dahinter kein Fund: " + ids(closed));
  const all = [rep({ adb: false }), rep({ vpn_on: false }), rep({ screen: "1280x1024" }, { relay_running: false }, { mylist: { enabled: true, status: "x" } })]
    .flatMap(r => checkReport(r, { stable: "1.2.63" })).map(f => f.title + " " + f.fix).join("\n");
  ok(!/LDPlayer/.test(all) && /BlueStacks Settings → Display/.test(all) && /Close the game in BlueStacks/.test(all), "BlueStacks: kein LDPlayer-Rat");
  ok(checkReport({ client: { version: "1.2.63" }, status: { ld_found: false, emulators: { ldplayer: 0, bluestacks: 0 } } }).map(f => f.id).join() === "no_emulator"
    && checkReport({ client: { version: "1.2.57" }, status: { ld_found: false } }).map(f => f.id).join() === "no_ldplayer", "kein Emulator: ab 1.2.63 beide nennen, davor nur LDPlayer");
  ok(!checkReport({ client: { version: "1.2.63" }, status: { ld_found: false, emulators: { ldplayer: 0, bluestacks: 1 } } }).length, "ein Emulator ist da: nicht zum Installieren raten"); }
ok(verCmp("1.2.9", "1.2.31") === -1 && verCmp("1.2.34", "1.2.34") === 0 && verCmp("2.0.0", "1.9.9") === 1, "Versionsvergleich");

// --- Scrub ---
const sc = scrubText(berro.diag + "\n" + berro.mylist.log.join("\n"));
ok(!/Fakeacc1|Fakeperson|Fakefriend99|85\.12|987654321|fake@example|abcdefghijklmnop/.test(sc), "Scrub entfernt Instanz, Benutzerpfad, Freund, IP, ID, Token, Mail");
ok(scrubText("Instance Fakeacc1 Two #0 emulator-5554 running=True adb=False adbDebug=1 root=1") === "Instance <instance> #0 emulator-5554 running=True adb=False adbDebug=1 root=1"
  && scrubText("Instance Fake #3 Name") === "Instance <instance>" && scrubText("BlueStacks Instance Fakeacc1") === "BlueStacks Instance <instance>", "Instanz-Zeile: Name weg, ADB-Angaben bleiben");
ok(scrubText("Proxy in the instance: 127.0.0.1:8082") === "Proxy in the instance: 127.0.0.1:8082" && scrubText("Proxy in the instance: :0") === "Proxy in the instance: :0"
  && scrubText("player: :5Bob") === "player: <player>" && scrubText("BlueStacks 5.22.297 build 1001 C:\\Program Files") === "BlueStacks 5.22.297 build 1001 C:\\Program Files" && scrubText("in the instance: Fakeacc1, x") === "in the instance: <instance>, x", "Proxy und Fassung des Emulators bleiben lesbar");
ok(["running man", "not mine", "Bob #3 Smith", "Zwerg könig"].every(n => scrubText("Instance " + n + " #0 emulator-5554 running=True adb=True adbDebug=1 name=Bob account Bob") === "Instance <instance> #0 emulator-5554 running=True adb=True adbDebug=1"), "Instanz-Zeile: jeder Name geht weg, auch was dahinter steht");
{ const asks = ["BlueStacks instance does not show up next to PLAY, what can I do?", "Instance does not start"], says = "1. **Account:** open Profile\nBlueStacks instance is closed: press PLAY and wait.";
  ok(asks.every(q => cleanReport({ question: q }).question === q) && scrubText("my account: Bob123 cannot log in", "question") === "my account: <account> cannot log in", "Frage des Nutzers bleibt ganz, Namen darin nicht");
  ok(cleanReport({ question: "what is this?\nInstance Bob Smith #0 emulator-5554 running=True adb=False" }).question === "what is this?\nInstance <instance> #0 emulator-5554 running=True adb=False", "Diagnose in der Frage: Name geht weg");
  ok(scrubText(says, "answer") === says && scrubText("mail a@b.de, 85.12.34.56", "answer") === "mail [email], [ip]", "Antwort der KI bleibt ganz"); }
ok(/192\.168\.0\.12/.test(sc) && /LDPlayer9/.test(sc) && /1\.2\.28/.test(sc), "Scrub lässt lokale IP, LDPlayer-Pfad, Version");

// --- Client-Knopf ---
let r = await call("u", berro);
ok(r.s === 200 && /1\.2\.28/.test(r.j.answer) && r.j.left === 9, "Antwort mit Token, 9 übrig");
ok(!/test@x\.de/.test(r.j.answer), "Antwort wird auch gescrubbt");
ok(r.j.findings.some(f => f.id === "bench_old"), "Findings in der Antwort");
const sent = JSON.stringify(seen.at(-1));
ok(!/Fakeacc1|Fakeperson|Fakefriend99|85\.12\.34|987654321|should-never|fake@example/.test(sent), "an die KI geht nichts Privates");
ok(/bench_old/.test(sent) && /<stable_version>1\.2\.34/.test(sent) && seen.at(-1).system[0].cache_control, "KI bekommt Findings, stable, gecachten System-Prompt");
ok(/lang \\"de\\"|lang \\"de"|"de"/.test(sent), "leere Frage -> Sprache aus lang");
const stored = raw.prepare(`SELECT report FROM client_help WHERE id = ?`).get(r.j.id).report;
ok(!/should-never|game_uid|Fakeacc1|987654321/.test(stored), "gespeicherter Bericht ohne Token/ID/Namen");
ok((await call("u", { ...berro, logs: { client: "x".repeat(120000) } })).s === 413, "zu großer Bericht abgelehnt (413)");
r = await call("u", { ...berro, logs: { client: "log line 1 ok\n".repeat(5000), launcher: "end of log ERROR here" } });
const big = raw.prepare(`SELECT report FROM client_help WHERE id = ?`).get(r.j.id).report;
ok(r.s === 200 && big.length <= 64000 && /ERROR here/.test(big), "großer Bericht gekürzt, Log-Ende bleibt (" + big.length + " Zeichen)");
r = await call("u", { ...berro, question: "Warum macht Start nichts?", history: [{ q: "hi", a: "hallo" }] });
ok(r.s === 200 && /earlier_in_this_help_chat/.test(JSON.stringify(seen.at(-1))) && /Warum macht Start nichts/.test(JSON.stringify(seen.at(-1))), "Rückfrage mit Verlauf");

{ const rq = new Request("https://x/api/client/help", { method: "POST", headers: { origin: "https://evil.example", "content-type": "text/plain" }, body: JSON.stringify(berro) });
  ok((await help({ env, request: rq })).status === 403, "fremde Webseite (Origin) abgelehnt"); }
r = await call("boss", { client: { version: "0.9.0", public: false }, question: "help the sim does not work" });
ok(r.s === 200 && /<dev_build>yes/.test(JSON.stringify(seen.at(-1))) && !r.j.findings.some(f => f.id === "update"), "Entwicklerfassung: KI bekommt dev_build yes, kein Update-Fund");
// ohne Hub-Konto: 3 am Tag
for (let i = 0; i < 3; i++) await call(null, { client: { version: "1.2.34" }, question: "test " + i }, "", "9.9.9.9");
r = await call(null, { client: { version: "1.2.34" }, question: "noch eine" }, "", "9.9.9.9");
ok(r.s === 429 && r.j.error === "limit" && Array.isArray(r.j.findings) && r.j.hub === false, "ohne Konto 3/Tag, danach 429 mit Findings");
mode = "fail";
const before = (await call("boss", null, "?all=1")).j.today;
r = await call("u", berro);
ok(r.s === 502 && r.j.findings.length > 0, "KI-Fehler -> 502 mit Findings");
ok((await call("boss", null, "?all=1")).j.today === before, "KI-Fehler zählt nicht");
mode = "ok";

// Listen
ok((await call("u", null, "?all=1")).s === 403, "Liste aller nur für Emder");
const all = (await call("cookie", null, "?all=1")).j;
ok(all.items.length >= 5 && all.items[0].summary && !("report" in all.items[0]) && !("uid" in all.items[0]), "Emder sieht Liste (Sitzung), ohne Konto-ID");
const one = (await call("boss", null, "?id=" + all.items.at(-1).id)).j;
ok(one.report && one.report.client, "Emder sieht einen Bericht ganz");
ok((await call("u", null, "?mine=1")).j.items.length >= 2, "eigene Berichte");

// --- Bot ---
ok((await bot("GET", "?discord=" + DID, null, "z".repeat(32))).s === 401, "Bot: falscher Schlüssel 401");
ok((await bot("GET", "?discord=" + DID)).j.error === "not_linked", "Bot: ohne /link nichts");
raw.prepare(`INSERT INTO bot_links VALUES (?, 1, 0, 0)`).run("d" + DID);
r = await bot("GET", "?discord=" + DID);
ok(r.s === 200 && r.j.has && r.j.version === "1.2.28" && r.j.summary.mylist.ready_reason && r.j.findings.length, "Bot liest letzten Bericht + Findings");
ok(!/Fakeacc1|987654321/.test(JSON.stringify(r.j)), "Bot bekommt nichts Privates");
r = await bot("POST", "", { discord: DID, question: "why does My list not start?" });
ok(r.s === 200 && r.j.answer && /asked_via>Discord bot/.test(JSON.stringify(seen.at(-1))) && /why does My list/.test(JSON.stringify(seen.at(-1))), "Bot fragt KI mit Discord-Frage auf letztem Bericht");
ok((await bot("GET", "?discord=" + DID)).j.version === "1.2.28", "Bot-Antworten verdrängen den Client-Bericht nicht");
ok((await bot("GET", "?discord=111111111111111111")).j.error === "not_linked", "Bot: fremde Person ohne /link nichts");
raw.prepare(`INSERT INTO bot_links VALUES (?, 1, 0, 0)`).run("d222222222222222222");
ok((await bot("GET", "?discord=222222222222222222")).s === 404, "Bot: gelinkt, aber kein Bericht -> 404");
// "The program folder is still in use" bis 1.2.82: von Hand neu laden, ab 1.2.83 nicht mehr
{ const fix = v => (checkReport({ ...berro, client: { version: v } }, { stable: "1.2.90" }).find(f => f.id === "update") || {}).fix || "";
  ok(/still in use/.test(fix("1.2.82")) && /client\/download/.test(fix("1.2.82")), "Regeln: Update-Rat bis 1.2.82 nennt das Neuladen");
  ok(fix("1.2.83") && !/still in use/.test(fix("1.2.83")), "Regeln: ab 1.2.83 ohne diesen Hinweis"); }
// Startfehler in 1.2.78 bis 1.2.81: feste Antwort, auch ohne /link und ohne KI
for (const q of ["my hfh client closes right after i open it, what can i do?", "HFH client doesn't open anymore", "the client won't start after the update", "client crashes on startup", "Der Client öffnet sich nicht", "mein hfh client startet nicht mehr", "Client stürzt beim Start ab", "der client geht sofort wieder zu",
  "mein client geht beim starten gleich wieder zu, was kann ich machen?", "client schließt sich sofort", "hfh client keeps closing", "the client closes immediately", "nothing happens when i open the client", "i open the client and it is gone", "client isn't opening", "client crasht beim öffnen", "client shuts itself down"]) {
  const n = seen.length, x = await bot("POST", "", { discord: "111111111111111111", question: q });
  ok(x.s === 200 && /1\.2\.78 to 1\.2\.81/.test(x.j.answer) && /client\/download/.test(x.j.answer) && seen.length === n, "Bot: Startfehler, feste Antwort: " + q);
}
for (const q of ["why does My list not start?", "the overlay does not open", "LDPlayer does not start", "my points are missing", "the app closes when i open it", "Das Spiel startet nicht", "how do I open the client settings",
  "how do i open the client?", "i opened the client and my settings are gone", "my client points are gone", "wie geht das im client?", "why is the client free?"]) ok(!startCrash(q), "Bot: kein Startfehler: " + q);
ok(!startCrash("client doesn't open", "1.2.82") && startCrash("client doesn't open", "1.2.81"), "Bot: ab 1.2.82 wieder die KI");
ok((await bot("POST", "", { discord: "111111111111111111", question: "where are my points" })).j.error === "not_linked", "Bot: andere Frage ohne /link bleibt not_linked");

if (LIVE) { console.log("\n--- echte Antwort (leer, de) ---\n" + (await call("u", berro)).j.answer); console.log("\n--- echte Antwort (en Frage) ---\n" + (await call("u", { ...berro, question: "Start in My list does nothing, why?" })).j.answer); }
srv.close();
console.log(fails ? `${fails} FEHLER` : "alles ok");
process.exit(fails ? 1 : 0);
