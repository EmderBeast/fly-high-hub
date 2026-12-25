/* Der Hub ohne Internet (sw.js), im echten Browser. node tools/hub/offline-test.cjs [Hub-Ordner]   (braucht playwright, rund 15 s)
   - alles, was index.html beim Start lädt, speichert der Service Worker schon beim ersten Besuch; ab dem zweiten geht auch die Startseite ohne Netz auf
   - eine Seite, die noch nie offen war, erklärt sich in der Sprache des Hubs, bietet „Nochmal versuchen“ und den Weg zur Startseite
   - antwortet der Hub wieder, lädt sie von selbst, auch wenn es beim ersten Mal noch nicht klappt
   - im Rahmen der Hülle liegt kein Lade-Skelett davor, die Leiste bleibt bedienbar, danach lädt nur dieser Rahmen und zeigt, was gemeint war
     (Team-Link, angepinntes Team, Karte, CC-Meta)
   - ohne Netz gilt, was zuletzt aus dem Netz kam, nicht der Stand vom Einrichten
   - von den Teilen in cc/data/ und peak/data/ bleibt nur die neueste Fassung im Speicher */
"use strict";
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, "..", ".."));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".woff2": "font/woff2" };
const neuer = new Map();   // Adresse → Inhalt nach einem Update des Hubs
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
  if (p.startsWith("/v/")) { r.writeHead(200, { "content-type": TYPES[".html"] }); return r.end("<title>" + q.url + "</title>"); }   // functions/v baut die Seite aus der ganzen Adresse
  if (neuer.has(p)) { r.writeHead(200, { "content-type": TYPES[path.extname(p)] }); return r.end(neuer.get(p)); }
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": TYPES[path.extname(f).toLowerCase()] || "application/octet-stream", "content-length": fs.statSync(f).size }); fs.createReadStream(f).pipe(r);
});
let bad = 0; const ok = (c, t, mehr = "") => { if (!c) bad++; console.log((c ? "ok  " : "FEHLER ") + t + (c || !mehr ? "" : `\n         ${mehr}`)); };

(async () => {
  await new Promise(done => server.listen(0, "127.0.0.1", done)); const BASE = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch();
  const KARTE = "/players/shoyo-hinata-sakura/", neu = () => b.newContext({ viewport: { width: 390, height: 844 }, locale: "en-US" }); let c = await neu(), p = await c.newPage();
  const sicht = () => p.evaluate(() => ({ h1: (document.querySelector("h1") || {}).textContent || "", text: document.body.innerText, leiste: !!document.querySelector("nav a, nav button"), lang: document.documentElement.lang }));
  await p.goto(BASE + "/"); await p.evaluate(() => navigator.serviceWorker.ready.then(() => 1));
  // 1. nach dem ersten Besuch: alles, was index.html lädt, liegt schon im Speicher
  const fehlt = await p.evaluate(async () => {
    const x = new DOMParser().parseFromString(await (await fetch("/")).text(), "text/html"), l = [...x.querySelectorAll("script[src], link[rel=stylesheet], link[rel=preload], link[rel=manifest], link[rel=icon]")].map(e => new URL(e.getAttribute("src") || e.getAttribute("href"), location.origin)).filter(u => u.origin === location.origin);
    for (const [, u] of (await (await fetch("/hub/login.js")).text()).matchAll(/"(hub\/[\w-]+\.js)"/g)) l.push(new URL(u, location.origin));   // das holt der Konto-Knopf nach, auf angemeldeten Geräten sofort
    const k = (await caches.keys()).find(n => n.startsWith("hub-shell-")), s = await caches.open(k), out = []; for (const u of l) if (!await s.match(u.pathname + u.search, { ignoreSearch: true })) out.push(u.pathname); return out;
  });
  ok(!fehlt.length, "alles, was die Startseite lädt, ist nach dem ersten Besuch gespeichert, auch das, was der Konto-Knopf nachholt", fehlt.join(" "));
  const skelett = () => p.evaluate(() => { const e = document.getElementById("load"); return !!e && e.classList.contains("on"); });
  const rahmen = () => p.evaluate(() => { const f = document.querySelector("#main iframe.on"); return f && f.contentDocument && f.contentDocument.body ? f.contentDocument.body.innerText : ""; });   // der sichtbare
  const warte = async (f, ms = 5000) => { for (const t = Date.now(); Date.now() - t < ms;) { if (await f().catch(() => false)) return true; await p.waitForTimeout(100); } return false; };
  const start = async () => (await sicht()).leiste && !await skelett() && (await rahmen()).length > 500 && !/not saved/.test(await rahmen());
  const erklaert = async () => /not saved/.test(await rahmen()) && !await skelett(), imRahmen = f => p.evaluate(f => new Function("d", "return " + f)(document.querySelector("#main iframe.on").contentDocument), f);
  await c.setOffline(true); await p.goto("about:blank"); await p.goto(BASE + "/").catch(() => {});
  if (await warte(erklaert, 2500)) ok(await imRahmen("d.querySelectorAll('a').length") === 0, "fehlt die Startseite selbst noch, steht dort kein Knopf, der nichts tut");
  await p.goto("about:blank"); await c.setOffline(false);
  await p.goto(BASE + "/#wiki/home"); await p.reload(); await warte(start); await p.waitForTimeout(500);   // zweiter Besuch: jetzt läuft alles durch den Service Worker
  neuer.set("/search/search.js", fs.readFileSync(path.join(ROOT, "search/search.js"), "utf8") + "\nwindow.__neuer = 1;"); await p.reload(); await warte(start); await p.waitForTimeout(300);
  await c.setOffline(true); await p.goto("about:blank"); await p.goto(BASE + "/").catch(() => {});
  ok(await warte(start), "die Startseite geht ohne Netz auf", (await rahmen()).slice(0, 200)); let s;
  ok(await warte(() => p.evaluate(() => window.__neuer === 1), 2000), "… mit dem Stand, der zuletzt aus dem Netz kam"); neuer.clear();
  // 2. noch nie geöffnete Seite
  // Ohne Netz meldet der Browser beim Laden manchmal schon „abgebrochen“, während die Antwort des Service Workers noch unterwegs ist: erst dann wechselt die Seite.
  // Darum nicht gleich nach dem Laden lesen, sondern bis die erwartete Seite da ist (kommt sie nicht, steht in s, was stattdessen da war)
  const lade = async (wie, da) => { let s = { h1: "", text: "" }; await wie().catch(() => {}); await warte(async () => da(s = await sicht())); return s; };
  s = await lade(() => p.goto(BASE + KARTE), s => /offline/i.test(s.h1));
  ok(s.lang === "en" && /offline/i.test(s.h1) && /not saved/.test(s.text) && !/gespeichert/.test(s.text), "unbekannte Seite auf Englisch", JSON.stringify(s).slice(0, 240));
  const weg = await p.evaluate(() => [...document.querySelectorAll("a")].map(a => [a.getAttribute("href"), a.target]));
  ok(weg.length === 1 && weg[0][1] === "_top", "ein Weg zur Startseite, auch aus einem Rahmen", JSON.stringify(weg));
  for (const [l, tl, wort] of [["de", "de", /nicht gespeichert/], ["en", "es", /guardada/], ["en", "fr", /enregistrée/], ["en", "pt", /salva/]]) {
    await p.evaluate(([l, tl]) => { localStorage.setItem("hfh:lang", l); localStorage.setItem("hfhtools:lang", tl); }, [l, tl]); s = await lade(() => p.reload(), s => s.lang === tl);
    ok(s.lang === tl && wort.test(s.text) && !/not saved/.test(s.text), `… und auf ${tl}`, JSON.stringify(s).slice(0, 240));
  }
  // 3. Netz wieder da
  await p.evaluate(() => { localStorage.setItem("hfh:lang", "en"); localStorage.setItem("hfhtools:lang", "en"); });
  let nein = 2; await c.route("**" + KARTE, r => (r.request().method() === "HEAD" && nein-- > 0 ? r.abort() : r.continue()));   // WLAN da, der Hub antwortet erst beim dritten Mal
  await c.setOffline(false); await p.waitForFunction(() => /Hinata/.test(document.title), null, { timeout: 15000 }).catch(() => {});
  ok(/Hinata/.test(await p.title()), "ist das Netz wieder da, lädt die Seite von selbst", await p.title());
  // 4. im Rahmen der Hülle: kein Lade-Skelett davor, beim nächsten Antippen ein neuer Versuch, mit Netz geht die gewünschte Seite auf
  await c.setOffline(true); await p.goto(BASE + "/#peak/meta").catch(() => {});
  ok(await warte(erklaert) && (await sicht()).leiste, "eine App, die noch nie offen war: die Leiste bleibt, der Rahmen erklärt es, kein Skelett davor");
  await p.evaluate(() => { location.hash = "#wiki/home"; }); await p.waitForTimeout(400); await p.evaluate(() => { location.hash = "#peak/lineup"; });
  ok(await warte(erklaert), "wieder angetippt: neuer Versuch, danach wieder die Erklärung");
  await p.frames().slice(1).reduce(async (v, f) => (await v) || (/not saved/.test(await f.evaluate(() => document.body.innerText).catch(() => "")) && (await f.click("a"), true)), Promise.resolve(false));
  ok(await warte(start), "„Main page“ im Rahmen führt auf die gespeicherte Startseite, obwohl zuletzt die andere App offen war", p.url());
  await p.evaluate(() => { location.hash = "#peak/lineup"; window.__da = 1; }); await warte(erklaert);
  await p.evaluate(() => { const i = document.createElement("input"); i.id = "schreibt"; document.body.append(i); i.focus();
    sessionStorage.setItem("hfh:com:open", window.__alt = "abcd2345|" + (Date.now() - 864e5)); window.__skelett = 0; new MutationObserver(() => { if (document.getElementById("load").classList.contains("on")) window.__skelett++; }).observe(document.getElementById("load"), { attributes: true }); });
  await c.setOffline(false);
  const reiter = () => p.evaluate(() => { const b = document.querySelector("#main iframe.on").contentDocument.querySelector("[data-nav][aria-current=page]"); return b && b.dataset.nav; });
  ok(await warte(async () => !/not saved/.test(await rahmen()) && await reiter() === "match", 15000) && /#peak\/lineup/.test(p.url()), "Netz wieder da: die App lädt von selbst und zeigt die gewünschte Seite", p.url());
  ok(await p.evaluate(() => window.__da === 1 && document.activeElement.id === "schreibt"), "die Hülle und die anderen Apps bleiben dabei stehen (offener Chat, laufendes Match), der Cursor auch");
  ok(await p.evaluate(() => window.__skelett > 0), "bis die App bereit ist, liegt das Lade-Skelett davor, nicht die halb geladene Seite");
  ok(await p.evaluate(() => sessionStorage.getItem("hfh:com:open") === window.__alt), "der alte Merker einer anderen App bleibt alt");
  // wer inzwischen woanders ist, bleibt dort, auch wenn der Rahmen im Hintergrund lädt
  await c.setOffline(true); await p.goto(BASE + "/#scan/team").catch(() => {}); await warte(erklaert); await p.evaluate(() => { location.hash = "#wiki/home"; }); await warte(start);
  await c.setOffline(false); await p.waitForTimeout(1500); ok(/#wiki\/home|#home|\/$/.test(p.url()) && await start(), "wer inzwischen eine andere Seite gewählt hat, bleibt dort", p.url());
  // die Adresse oben gilt weiter: Team-Link (auch nach „Neu laden“ in der Leiste), CC-Meta, eine Karte, deren Merker in der Zwischenzeit abgelaufen ist
  const zurueck = async (adresse, dazwischen) => {
    await c.close(); c = await neu(); p = await c.newPage(); await p.goto(BASE + "/#scan/team"); await p.evaluate(() => navigator.serviceWorker.ready.then(() => 1)); await c.setOffline(true);
    await p.goto(BASE + adresse).catch(() => {}); const weg = await warte(erklaert); if (dazwischen) await dazwischen(); await c.setOffline(false); const da = weg && await warte(async () => (await rahmen()).length > 300 && !/not saved/.test(await rahmen()) && !await skelett(), 15000);
    if (!da) console.log(`       (${adresse}: ohne Netz ${weg ? "erklärt" : "nicht erklärt"}, danach ${(await rahmen()).length} Zeichen: ${(await rahmen()).replace(/\s+/g, " ").slice(0, 120)})`); return da;
  };
  const quelle = () => p.evaluate(() => document.querySelector("#main iframe.on").src);
  ok(await zurueck("/?team=zTEST#peak/lineup", async () => { await p.evaluate(() => { const k = [...document.querySelectorAll("button")].find(e => /^Reload/.test(e.title || e.getAttribute("aria-label") || e.innerText)); if (k) k.click(); }); await warte(erklaert); }) && /\?team=zTEST/.test(await quelle()), "ein Team-Link für Peak überlebt „Neu laden“ ohne Netz", await quelle());
  ok(await zurueck("/#peak/meta", async () => { await p.evaluate(() => { localStorage.setItem("hfh:pins", "[]"); const f = document.querySelector("#panel-peak"); f.src = f.getAttribute("src") + "?team=jPIN"; }); await warte(erklaert); }) && /\?team=jPIN/.test(await quelle()), "ein angepinntes Peak-Team auch", await quelle());
  // in der App weitergeklickt, dann „Neu laden“ ohne Netz: danach steht wieder der Artikel da, nicht die Seite, mit der alles anfing
  await c.close(); c = await neu(); p = await c.newPage(); await p.goto(BASE + "/#wiki/players"); await p.evaluate(() => navigator.serviceWorker.ready.then(() => 1)); await warte(start);
  await p.evaluate(() => { document.querySelector("#main iframe.on").contentWindow.location.hash = "player-1101"; }); const artikel = async () => /SAWAMURA/i.test(await rahmen()) && /#wiki\/player-1101/.test(p.url()) && !await skelett(); await warte(artikel);
  await p.evaluate(async () => { for (const k of await caches.keys()) if (/pages/.test(k)) await caches.delete(k); }); await c.setOffline(true);
  await p.evaluate(() => [...document.querySelectorAll("button")].find(e => /^Reload/.test(e.title || e.getAttribute("aria-label") || e.innerText)).click()); const zu = await warte(erklaert); await c.setOffline(false);
  ok(zu && await warte(artikel, 12000), "ein Artikel im Wiki kommt nach „Neu laden“ und Netzausfall wieder", p.url());
  // die installierte App startet mit /?app=1; „Startseite“ (/) zeigt ohne Netz denselben, neuen Stand
  neuer.set("/index.html", fs.readFileSync(path.join(ROOT, "index.html"), "utf8").replace("<body", "<body data-neuer")); await p.goto(BASE + "/?app=1"); await p.waitForTimeout(500); neuer.clear();
  for (const t of [144, 556]) await p.goto(BASE + "/v/film?t=" + t); await p.waitForTimeout(300);
  await c.setOffline(true); await p.goto(BASE + "/").catch(() => {}); ok(await p.evaluate(() => document.body.hasAttribute("data-neuer")), "/ und /?app=1 zeigen ohne Netz denselben Stand");
  await p.goto(BASE + "/v/film?t=144").catch(() => {}); ok(/144/.test(await p.title()), "ein Link auf ein Video-Kapitel führt ohne Netz zu diesem Kapitel", await p.title());
  ok(await zurueck("/#cc/meta") && /#cc\/meta/.test(p.url()), "#cc/meta bleibt #cc/meta", p.url());
  const cc = f => p.evaluate(f => new Function("A", "return " + f)(document.querySelector("#panel-cc").contentWindow.HFH.ccApi()), f), geh = async h => { await p.evaluate(h => { location.hash = h; }, h); await p.waitForTimeout(300); };
  ok(await warte(async () => await cc("A.S.prof") === "best"), "… und der Simulator zeigt die besten Teams"); const team = await cc("JSON.stringify(A.S.team)");
  ok(await zurueck("/#cc/meta", async () => { await geh("#cc/rules"); await warte(erklaert); }) && !await warte(async () => await cc("A.S.prof") === "best", 1500) && /#cc\/rules/.test(p.url()), "wer danach die Regeln antippt, bekommt die Regeln, die besten Teams nicht mehr", p.url());
  await geh("#cc/lineup"); await imRahmen("d.querySelector('[data-prof=best]').click()");
  ok(await warte(() => cc("A.S.teams[A.S.cur].fixed === 'b_g_' + A.ccWeekBoss().spec[0]"), 2000), "„Best teams“ im Simulator zeigt danach wie sonst den Gegner dieser Woche");
  ok(await zurueck("/#cc/rules", async () => {
    await p.evaluate(t => { localStorage.setItem("hfh:pins", JSON.stringify([{ id: "ccteam:x", h: "cc/lineup", k: "ccteam", t: "Pin · CC", d: { name: "Pin", team: JSON.parse(t) }, at: 1 }])); const a = document.createElement("a"); a.dataset.pinopen = "ccteam:x"; a.href = "#"; document.getElementById("bar").append(a); a.click(); }, team);
    await p.waitForTimeout(300); await geh("#cc/meta"); await warte(erklaert);
  }) && await warte(async () => await cc("A.S.prof") === "best") && !await warte(() => cc("/\"Pin\"/.test(JSON.stringify([A.S.teams, A.S.profiles]))"), 1000), "erst ein angepinntes Team, dann „CC meta“: es gilt nur das Letzte");
  // die App lädt sich selbst neu (zweites Fenster hat etwas gespeichert) und findet kein Netz: danach steht sie wieder auf derselben Seite
  await geh("#cc/inventory"); await p.evaluate(async () => { for (const k of await caches.keys()) if (/pages/.test(k)) await caches.delete(k); }); await c.setOffline(true); await imRahmen("d.defaultView.location.reload()"); const weg2 = await warte(erklaert); await c.setOffline(false);
  ok(weg2 && await warte(async () => !/not saved/.test(await rahmen()) && await reiter() === "inv", 15000), "lädt sich eine App selbst neu, steht sie danach wieder auf derselben Seite", await reiter());
  ok(await zurueck("/#video/hub-tour-2026-12-15", async () => { await p.evaluate(() => { sessionStorage["hfh:vidOpen"] = "hub-tour-2026-12-15|1000"; }); await geh("#tiers"); await warte(erklaert); }) && await p.evaluate(() => /\|1000$/.test(sessionStorage["hfh:vidOpen"] || "|1000")), "ein Video, das man nicht mehr wollte, geht später nicht von selbst auf", p.url());
  ok(await zurueck("/#wiki/peak-videos?o=new&s=Nekoma", () => p.evaluate(() => { const [q, t] = sessionStorage["hfh:vidQ"].split("|"); sessionStorage["hfh:vidQ"] = q + "|" + (t - 120000); })) && await warte(() => imRahmen("[...d.querySelectorAll('select')].some(e => e.value === 'Nekoma')"), 2000), "der Filter der Videoseite gilt auch nach zwei Minuten ohne Netz", p.url());
  ok(await zurueck("/#cc/potentials/5501", () => p.evaluate(() => { const [id, t] = sessionStorage["hfhpot:open"].split("|"); sessionStorage["hfhpot:open"] = id + "|" + (t - 120000); })) && await warte(() => imRahmen("!!d.querySelector('.card.open[data-id=\"5501\"]')")), "ein Link auf eine Karte öffnet sie auch nach zwei Minuten ohne Netz", p.url());
  // Teile mit dem Stand im Namen: die vorige Fassung räumt der Service Worker weg, sonst wächst der Speicher mit jedem Update
  const teile = await p.evaluate(async l => { for (const u of l) { await (await fetch(u)).text(); await new Promise(z => setTimeout(z, 150)); } const out = []; for (const k of await caches.keys()) if (/pages/.test(k)) for (const r of await (await caches.open(k)).keys()) if (/probe/.test(r.url)) out.push(new URL(r.url).pathname); return out; },
    ["/cc/data/probe.aaaaaaaaaa.js", "/cc/data/probe.aaaaaaaaaa.css", "/cc/data/probe_x.aaaaaaaaaa.js", "/peak/data/probe.aaaaaaaaaa.js", "/cc/data/probe.bbbbbbbbbb.js"].map(u => { neuer.set(u, "1"); return u; }));
  ok(teile.length === 4 && !teile.includes("/cc/data/probe.aaaaaaaaaa.js"), "von einem Teil der CC-Seite bleibt nur die neueste Fassung gespeichert", teile.join(" "));
  await b.close(); server.close(); console.log(bad ? `\n${bad} Prüfung(en) rot` : "\nalles ok"); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
