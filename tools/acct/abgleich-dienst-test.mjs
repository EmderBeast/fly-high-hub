// Konto-Abgleich, der Dienst allein (functions/api/acct: sync, backups). Die Datenbank ist nachgebaut, gleichzeitige Aufrufe überholen sich.
// Den Abgleich mehrerer Geräte prüft abgleich-geraete-test.mjs.   node tools/acct/abgleich-dienst-test.mjs [Hub-Ordner]
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const HUB = path.resolve(process.argv[2] || fileURLToPath(new URL("../..", import.meta.url))), mod = p => import(pathToFileURL(path.join(HUB, p)).href);
const { fakeD1, sha256 } = await mod("tools/client/d1.mjs");
const ORIGIN = "https://fly-high-hub.pages.dev", U1 = "d111111111111111111", U2 = "d222222222222222222", K = "hfhtools:teams", sleep = ms => new Promise(r => setTimeout(r, ms));
let bad = 0, inst = 0;
const ok = (c, t) => { console.log((c ? "ok   " : "FAIL ") + t); if (!c) bad++; };

// Ein Dienst mit eigener Datenbank; als(tok) = ein angemeldetes Gerät
async function dienst({ slow = false } = {}) {
  const { onRequest: acct } = await import(pathToFileURL(path.join(HUB, "functions/api/acct/[[path]].js")).href + "?" + ++inst);
  const { db, raw, count, fail } = fakeD1({ slow }), env = { ACCOUNTS_DB: db, DISCORD_CLIENT_ID: "42", DISCORD_CLIENT_SECRET: "x" };
  const als = tok => async (weg, body) => {
    const r = await acct({ env, request: new Request(ORIGIN + "/api/acct/" + weg, { method: body ? "POST" : "GET", body: body && JSON.stringify(body), headers: { cookie: "hfh_s=" + tok.padEnd(40, "x"), origin: ORIGIN } }) });
    return Object.assign(await r.json(), { http: r.status });
  };
  await als("niemand")("me");
  for (const u of [U1, U2]) raw.prepare(`INSERT INTO users (id, name, avatar, created, seen) VALUES (?, 'Test', '', 1, 1)`).run(u);
  const neu = async (tok, uid = U1) => { raw.prepare(`INSERT INTO sessions (th, uid, created, expires) VALUES (?, ?, 1, ?)`).run(await sha256(tok.padEnd(40, "x")), uid, Date.now() + 179.5 * 864e5); return als(tok); };
  // Zeilen, die eine Aufgabe in den Tabellen schreibt, und ihre Abfragen
  const kosten = async f => { const z = () => raw.prepare(`SELECT total_changes() AS n`).get().n, a = z(), q = count.n; const r = await f(); return { r, zeilen: z() - a, abfragen: count.n - q }; };
  return { neu, raw, count, fail, kosten, wert: (k, u = U1) => raw.prepare(`SELECT v FROM items WHERE uid = ? AND k = ?`).get(u, k)?.v, rev: (u = U1) => raw.prepare(`SELECT rev FROM users WHERE id = ?`).get(u).rev };
}
const it = (k, v, age = 0) => ({ k, v, age });

{ // Ein Gerät lädt hoch, während ein anderes gerade abfragt: das andere bekommt es jetzt oder beim nächsten Mal
  const D = await dienst({ slow: true }), a = await D.neu("a"), b = await D.neu("b"), da = new Map(); let rev = 0, weg = 0;
  const hole = async () => { const r = await b("sync?since=" + rev); for (const x of r.items) da.set(x.k, x.v); rev = r.rev; };
  for (let i = 0; i < 150; i++) {
    const k = "hfh:k" + i % 5, v = "v" + i;
    await Promise.all([a("sync", { items: [{ k, v }] }), sleep(Math.random() * 12).then(hole)]); await hole();
    if (da.get(k) !== v) { weg++; da.set(k, v); }
  }
  ok(weg === 0, `150-mal gleichzeitig hochgeladen und abgefragt: ${weg}-mal kam die Änderung nicht an`);
}
{ // Eine Sendung nennt den Stand, den sie kennt
  const D = await dienst(), a = await D.neu("a"), b = await D.neu("b"), von = (dev, n, since, items, mehr) => ({ dev, n, since, uid: U1, items, ...mehr });
  let r = await a("sync", von("geraeta", 1, 0, [it(K, "A1", 5000), it("hfh:own", "O1")]));
  ok(r.ok === true && r.rev === 1 && !r.items.length && D.wert(K) === "A1", "ohne Neueres im Konto wird die Sendung angenommen");
  ok(Math.abs(r.now - 5000 - D.raw.prepare(`SELECT t FROM items WHERE k = ?`).get(K).t) < 50, "als Zeit gilt, wie lange die Änderung her ist, nicht die Uhr des Geräts");
  r = await b("sync", von("geraetb", 1, 0, [it(K, "B1"), it("hfh:pins", "P1")]));
  ok(r.ok === false && r.rev === 1 && r.items.length === 2 && r.items.find(x => x.k === K).v === "A1", "ist etwas davon im Konto neuer, kommt es zurück");
  ok(D.wert(K) === "A1" && D.wert("hfh:pins") === undefined && D.rev() === 1, "und von der Sendung wird nichts geschrieben, auch nicht der Rest");
  r = await b("sync", von("geraetb", 2, 1, [it(K, "A1+B1")]));
  ok(r.ok === true && r.rev === 2 && D.wert(K) === "A1+B1", "zusammengeführt noch einmal geschickt: angenommen");
  r = await a("sync", von("geraeta", 2, 1, [it("hfh:pins", "P2")]));
  ok(r.ok === true && r.rev === 3 && r.items.length === 1 && r.items[0].v === "A1+B1", "was sonst neu ist, kommt mit der Antwort gleich mit");
  // dieselbe Sendung noch einmal, dann eine überholte
  const mal2 = von("geraeta", 3, 3, [it(K, "A3")]); r = await a("sync", mal2); const zu = await b("sync", von("geraetb", 3, 4, [it(K, "B4")])); const r2 = await a("sync", mal2);
  ok(r.ok && zu.ok && r2.ok === false && D.wert(K) === "B4" && r2.got === 3, "kommt eine Sendung ein zweites Mal an, ändert sie nichts mehr");
  r = await a("sync", von("geraeta", 2, 5, [it("hfh:pins", "alt")])); ok(r.ok === false && r.got === 3 && D.wert("hfh:pins") === "P2", "eine überholte Sendung zählt nicht, auch wenn sonst niemand etwas geändert hat");
  r = await a("sync?since=5&dev=geraeta&uid=" + U1); ok(r.got === 3 && r.at === 4, "auf Nachfrage nennt der Dienst die letzte angenommene Sendung des Geräts und mit welchem Stand sie kam");
  r = await a("sync", von("geraeta", 4, 50, [it("hfh:pins", "Zukunft")])); ok(r.ok === false && r.rev === 5 && D.wert("hfh:pins") === "P2", "ein Stand, den es im Konto nicht gibt, wird nicht angenommen");
  r = await a("sync", von("geraeta", 5, 5, [it(K, null)])); const p = await b("sync?since=5&dev=geraetb&uid=" + U1);
  ok(r.ok && p.items.length === 1 && p.items[0].v === null, "Löschen kommt als Eintrag ohne Wert an");
  r = await b("sync?since=6&dev=geraetb&uid=" + U1 + "&also=" + encodeURIComponent(JSON.stringify(["hfh:own", "hfh:gibtsnicht"])));
  ok(r.items.length === 1 && r.items[0].v === "O1", "auf Wunsch kommt ein bestimmter Schlüssel mit, auch wenn er nicht neu ist");
  // Die echten Nummern haben 16 Stellen (Uhrzeit und Tab, send in hub/account.js). D1 bindet Zahlen als Kommazahl, und die schriebe es als Text auf 15 Stellen gerundet
  // (1.76653440012304e+15). Das Gerät fände seine Sendung dann nicht wieder. Die Datenbank hier rundet nicht, darum zählt, was im Text steht
  const lang = 1766534400123037; r = await b("sync", von("geraetb", lang, D.rev(), [it("hfh:pins", "P3")])); const text = D.raw.prepare(`SELECT sync FROM users WHERE id = ?`).get(U1).sync, r3 = await b("sync?since=0&dev=geraetb&uid=" + U1);
  ok(r.ok && r3.got === lang && new RegExp(`"geraetb":\\[${lang},\\d+\\]`).test(text), "auch eine Nummer mit 16 Stellen steht genau da");
}
{ // Zwei Einträge, die nur zusammen stimmen (Profile und Konten des Simulators): Schickt ein Gerät nur einen davon, nennt es den anderen dazu
  const D = await dienst(), a = await D.neu("a"), b = await D.neu("b"), P = "hfh-cc-sim-v1:profiles", KO = "hfh-cc-sim-v1:accounts", von = (dev, n, since, items, mehr) => ({ dev, n, since, uid: U1, items, ...mehr });
  await a("sync", von("geraeta", 1, 0, [it(P, "P1"), it(KO, "K1")])); await b("sync", von("geraetb", 1, 1, [it(KO, "K2")]));
  let r = await a("sync", von("geraeta", 2, 1, [it(P, "P2")], { with: [KO] })); ok(!r.ok && D.wert(P) === "P1" && r.items.length === 1 && r.items[0].v === "K2", "gibt es vom anderen Neueres, wird die Sendung nicht angenommen und das Neuere kommt mit");
  r = await a("sync", von("geraeta", 3, 2, [it(P, "P1+K2")], { with: [KO] })); ok(r.ok && D.wert(P) === "P1+K2" && D.wert(KO) === "K2", "danach geht sie durch, der andere bleibt, wie er ist");
  r = await b("sync", von("geraetb", 2, 2, [it(KO, "K3")], { with: [P] })); ok(!r.ok && D.wert(KO) === "K2", "andersherum genauso");
  for (const [i, x] of [null, "alles", { 0: KO }, [1, null, "", "x".repeat(5000)]].entries()) { r = await a("sync", von("geraeta", 4 + i, 3 + i, [it(P, "P" + i)], { with: x })); if (!r.ok) break; } ok(r.ok, "Unfug an dieser Stelle zählt nicht" + (r.error ? " · " + r.error : ""));
}
{ // Zwei Konten im selben Browser
  const D = await dienst(), a = await D.neu("a", U2);
  const r = await a("sync", { dev: "geraeta", n: 1, since: 0, uid: U1, items: [it(K, "gehört zu Konto 1")] }), g = await a("sync?since=0&dev=geraeta&uid=" + U1);
  ok(r.http === 409 && g.http === 409 && D.wert(K, U2) === undefined, "ist inzwischen ein anderes Konto angemeldet, wird nichts gelesen und nichts geschrieben");
  // Dasselbe gilt für alles, was das Konto-Fenster kann. Ohne uid (frühere Fassungen der Seite) geht es wie bisher.
  const eins = await D.neu("a1", U1), n1 = (await eins("backups", { label: "von Konto 1", data: { [K]: "1" } })).id, n2 = (await a("backups", { label: "von Konto 2", data: { [K]: "2" }, uid: U2 })).id;
  const zahl = u => D.raw.prepare(`SELECT COUNT(*) AS n FROM backups WHERE uid = ?`).get(u).n, falsch = []; ok(n1 && n2 && zahl(U1) === 1 && zahl(U2) === 1, "mit dem eigenen Konto oder ohne Angabe wird gesichert");
  for (const [was, weg, body] of [["sichern", "backups", { label: "falsch", data: { [K]: "gehört zu Konto 1" }, uid: U1 }], ["Liste", "backups?uid=" + U1], ["Sicherung lesen", `backup?id=${n2}&uid=${U1}`], ["Daten herunterladen", "export?uid=" + U1], ["Konto löschen", "delete", { confirm: "DELETE", uid: U1 }]]) { const x = await a(weg, body); if (x.http !== 409 || x.error !== "other_account") falsch.push(`${was}: ${x.http} ${x.error || ""}`); }
  ok(!falsch.length && zahl(U2) === 1 && D.rev(U2) !== undefined, "das gilt auch für Sicherungen, Herunterladen und Löschen" + (falsch.length ? " · " + falsch.join(", ") : ""));
  const gut = [await a("backups?uid=" + U2), await a(`backup?id=${n2}&uid=${U2}`), await a("export?uid=" + U2), await a("backups"), await a("backup?id=" + n2)]; ok(gut.every(x => x.http === 200) && gut[1].data[K] === "2", "stimmt das Konto oder steht keins dabei, kommt die Antwort");
  const weg = await a("delete", { confirm: "DELETE", uid: U2 }), rest = D.raw.prepare(`SELECT id FROM users ORDER BY id`).all().map(x => x.id).join(); ok(weg.http === 200 && rest === U1 && zahl(U1) === 1, "gelöscht wird nur das genannte Konto");
}
{ // Frühere Fassungen der Seite schicken keinen Stand mit
  const D = await dienst(), alt = await D.neu("alt"), neu = await D.neu("neu"), w = (n, since, v) => neu("sync", { dev: "geraetn", n, since, uid: U1, items: [it(K, v)] });
  let r = await alt("sync", { items: [{ k: K, v: "1" }] }); ok(r.rev === 1 && r.prev === 0 && D.wert(K) === "1", "eine frühere Fassung schreibt wie bisher und bekommt rev und prev");
  await alt("sync?since=1"); await w(1, 1, "2");
  r = await alt("sync", { items: [{ k: K, v: "1b" }] }); const p = await neu("sync?since=2&dev=geraetn&uid=" + U1);
  ok(r.rev === 3 && D.wert(K) === "1b" && p.old?.[K]?.join() === "2", "überschreibt sie dabei einen Stand, den sie nie geholt hat, erfahren es die anderen Geräte");
  r = await neu("sync", { dev: "geraetn", n: 2, since: 3, uid: U1, items: [it(K, "2+1b")], done: { [K]: 2 } }); ok(r.ok && !r.old, "ist er wieder eingearbeitet, ist der Hinweis weg");
  const h = await alt("sync?since=3"), jetzt = Date.now; ok(h.items.length === 1, "sie holt den neuen Stand");
  Date.now = () => jetzt() + 60e3; r = await alt("sync", { items: [{ k: K, v: "2+1b+x" }] }); Date.now = jetzt; const q = await neu("sync?since=4&dev=geraetn&uid=" + U1);
  ok(q.items.length === 1 && !q.old, "schreibt sie auf den Stand, den sie geholt hat, ist das eine normale Änderung");
}
{ // Zwei Geräte halten je einen anderen Stand, den eine frühere Fassung ungesehen überschrieben hat
  const D = await dienst(), alt = await D.neu("alt"), g1 = await D.neu("g1"), g2 = await D.neu("g2"), w = (g, dev, n, since, v, mehr) => g("sync", { dev, n, since, uid: U1, items: [it(K, v)], ...mehr });
  await alt("sync", { items: [{ k: K, v: "1" }] }); await alt("sync?since=1");
  await w(g1, "geraet1", 1, 1, "2"); await alt("sync", { items: [{ k: K, v: "1b" }] }); await w(g2, "geraet2", 1, 3, "1b+4"); await alt("sync", { items: [{ k: K, v: "1c" }] });
  const p = await g1("sync?since=2&dev=geraet1&uid=" + U1); ok(p.rev === 5 && p.old?.[K]?.join() === "2,4", "beide Stände sind genannt: " + p.old?.[K]?.join());
  let r = await w(g1, "geraet1", 2, 5, "1c+2", { done: { [K]: 2 } }); ok(r.ok && r.old?.[K]?.join() === "4", "arbeitet ein Gerät seinen wieder ein, bleibt der andere genannt");
  r = await g2("sync", { dev: "geraet2", n: 2, since: 4, uid: U1, items: [], done: { [K]: 4 } }); ok(!r.ok && r.items.length === 1 && r.old?.[K]?.join() === "4", "meldet ein Gerät einen als erledigt und es gibt Neueres, zählt das noch nicht");
  r = await w(g2, "geraet2", 3, 6, "1c+2+4", { done: { [K]: 4 } }); ok(r.ok && !r.old && D.wert(K) === "1c+2+4", "danach ist nichts mehr offen");
}
{ // Viele Geräte gleichzeitig: jeder Eintrag trägt den Stand, mit dem er kam
  const D = await dienst({ slow: true }), a = await D.neu("a");
  await Promise.all(Array.from({ length: 40 }, (_, i) => a("sync", i % 2 ? { items: [{ k: "hfh:x" + i % 4, v: "w" + i }] } : { dev: "geraet" + i, n: 1, since: 0, uid: U1, items: [it("hfh:y" + i, "w" + i)] })));
  const z = D.raw.prepare(`SELECT COUNT(DISTINCT rev) AS n, MAX(rev) AS m, COUNT(*) AS c FROM items`).get(); ok(D.rev() === 40 && z.m === 40 && z.c === 22, `40 Sendungen gleichzeitig ergeben 40 Stände (${D.rev()})`);
}
{ // Grenzen und Kosten
  const D = await dienst(), a = await D.neu("a"), g = "x".repeat(999_990); let n = 0; const s = (since, items) => a("sync", { dev: "geraeta", n: ++n, since, uid: U1, items });
  let c = await D.kosten(() => s(0, Array.from({ length: 200 }, (_, i) => it("hfh:k" + i, "v" + i)))); ok(c.r.ok && c.abfragen <= 5, `200 Einträge auf einmal: ${c.abfragen} Abfragen`);
  c = await D.kosten(() => s(1, [it("hfh:k1", "neu")])); ok(c.r.ok && c.zeilen === 2 && c.abfragen <= 3, `ein Eintrag: ${c.zeilen} Zeilen, ${c.abfragen} Abfragen`);
  c = await D.kosten(() => a("sync?since=2&dev=geraeta&uid=" + U1)); ok(c.r.rev === 2 && !c.r.items.length && c.zeilen === 0 && c.abfragen === 1, `nichts Neues: ${c.zeilen} Zeilen, ${c.abfragen} Abfrage`);
  c = await D.kosten(() => a("sync?since=2")); const c2 = await D.kosten(() => a("sync?since=2")); ok(c2.zeilen === 0 && c2.abfragen === 1, "auch eine frühere Fassung kostet im Leerlauf nichts");
  c = await D.kosten(() => s(1, [it("hfh:k1", "zu spät")])); ok(!c.r.ok && c.zeilen === 0, "eine Sendung mit altem Stand schreibt keine Zeile");
  c = await D.kosten(() => s(2, [it("hfh:k1", "neu")])); ok(c.r.ok && c.zeilen === 1, "derselbe Wert noch einmal wird nicht neu geschrieben");
  let r; for (let i = 0; i < 9; i++) r = await s(D.rev(), [it("hfh:gross" + i, g)]);
  r = await s(D.rev(), [it("hfh:klein", "k"), it("hfh:gross9", g + "0123456789")]); ok(r.http === 413 && r.error === "account_full" && r.over > 0 && D.wert("hfh:klein") === undefined, `volles Konto: abgelehnt, um ${r.over} Zeichen zu groß`);
  r = await s(D.rev(), [it("hfh:klein", "k"), it("hfh:gross0", null), it("hfh:gross9", g)]); ok(r.ok, "wer dabei etwas löscht, hat wieder Platz");
  r = await s(D.rev(), [it("hfh:klein", "k2"), it("hfh:riese", g + "x".repeat(100))]); ok(r.http === 413 && r.k === "hfh:riese", "ein zu großer Eintrag wird beim Namen genannt");
  r = await s(D.rev(), [it("hfh:klein", "k2"), it("hfh:kanji", "排".repeat(700_000))]); ok(r.http === 413 && r.k === "hfh:kanji", "auch einer, der nur in der Datenbank zu groß wäre");
}
{ // Sicherungen: höchstens 10, auch wenn viele gleichzeitig kommen
  const D = await dienst({ slow: true }), a = await D.neu("a"), alle = () => D.raw.prepare(`SELECT id, label, size, data FROM backups WHERE uid = ? ORDER BY id`).all(U1), neu = (label, data = { "hfh:own": "x" }) => a("backups", { label, data });
  let zuViel = 0, läuft = true; const wache = (async () => { while (läuft) { if (alle().length > 10) zuViel++; await sleep(0); } })();
  await Promise.all(Array.from({ length: 25 }, (_, i) => neu("Nr. " + i))); läuft = false; await wache;
  ok(alle().length === 10 && !zuViel && alle()[0].id === 16, `25 Sicherungen gleichzeitig: ${alle().length} bleiben, es sind die neuesten`);
  await neu("wichtig"); for (let i = 0; i < 12; i++) await neu("⇄ Abgleich " + i);
  ok(alle().length === 10 && alle().some(x => x.label === "wichtig") && alle().filter(x => /^⇄/.test(x.label)).length === 5, "was der Abgleich von selbst sichert, belegt höchstens 5 Plätze");
  // Eine Zeile der Datenbank fasst 2 MB: Eine große Sicherung liegt in mehreren Zeilen, für alles andere ist sie eine
  const viel = Object.fromEntries(Array.from({ length: 5 }, (_, i) => ["hfh:teil" + i, String(i).repeat(900_000)])), vorher = (await a("backups")).backups, r = await neu("Gerät", viel), teile = alle().filter(x => /^Gerät/.test(x.label)), l = (await a("backups")).backups;
  ok(r.http === 200 && teile.length === 3 && teile.every(x => x.data.length < 2_000_000), `eine Sicherung mit 4,5 Mio. Zeichen liegt in ${teile.length} Zeilen`);
  ok(l.length === 10 && l[0].id === r.id && l[0].label === "Gerät" && l[0].size > 4.5e6 && l.slice(1).every((x, i) => x.id === vorher[i].id), `sie zählt und steht in der Liste als eine: ${l.length} Einträge, ${vorher.length - l.length + 1} ist dafür weggefallen`);
  for (const x of teile) if (JSON.stringify((await a("backup?id=" + x.id)).data) !== JSON.stringify(viel)) bad++, console.log("FAIL Zeile " + x.id + " gibt nicht alles zurück"); ok(JSON.stringify((await a("backup?id=" + r.id)).data) === JSON.stringify(viel), "zurückgeholt wird sie mit einem Klick ganz");
  ok(l.every((x, i) => !i || l[i - 1].t > x.t) && l.every(x => x.data === undefined), "die Liste nennt alle, neueste zuerst");
  await neu("vom ersten Login", { ...viel, "hfh:own": "mein" }); for (let i = 0; i < 6; i++) await neu("⇄ groß " + i, { ...viel, "hfh:own": "Fassung " + i }); const l2 = (await a("backups")).backups, selbst = l2.filter(x => /^⇄/.test(x.label));
  ok(l2[0].label === "⇄ groß 5" && selbst.length === 1 && ["Gerät", "vom ersten Login"].every(n => l2.some(x => x.label === n)), `sechs große, die der Abgleich von selbst sichert, verdrängen keine andere (${selbst.length} bleibt davon, zusammen sind es ${l2.length})`);
  for (let i = 0; i < 6; i++) await neu("eigen " + i, { ...viel, "hfh:own": "Fassung " + i }); const l3 = (await a("backups")).backups, summe = l3.reduce((n, x) => n + x.size, 0);
  ok(l3.length === 4 && l3.every((x, i) => x.label === "eigen " + (5 - i)) && summe <= 20e6 && alle().length === 12, `alle zusammen belegen höchstens so viel wie bisher zehn volle Zeilen: ${l3.length} Sicherungen, ${(summe / 1e6).toFixed(1)} Mio. Zeichen`);
  await neu("klein"); ok((await a("backups")).backups.length === 5, "eine kleine danach verdrängt keine große");
  // Auch ein einzelner Eintrag darf länger sein als eine Zeile, mit Anführungszeichen, japanischen Zeichen und Emojis an der Schnittstelle
  for (const [was, v] of [["Anführungszeichen", '"'.repeat(990_000)], ["japanisch", "排球".repeat(500_000)], ["Emojis", "x" + "🏐".repeat(800_000)], ["alles gemischt", '🏐"排\\ä'.repeat(300_000)]]) { const g = { "hfh:own": "x", "hfh:zeichen": v }, e = await neu(was, g), z = alle().filter(x => x.label === was); ok(e.http === 200 && z.length > 1 && z.every(x => Buffer.byteLength(x.data) <= 1.9e6) && JSON.stringify((await a("backup?id=" + e.id)).data) === JSON.stringify(g), `ein langer Eintrag (${was}): ${z.length} Zeilen, kommt unverändert zurück`); }
  const n = alle().at(-1).id, e = await neu("zu viel", Object.fromEntries(Array.from({ length: 11 }, (_, i) => ["hfh:teil" + i, "z".repeat(910_000)]))); ok(e.http === 413 && e.error === "too_big" && alle().at(-1).id === n, "mehr als 10 Mio. Zeichen: klar abgelehnt, nichts halb abgelegt");
  D.fail.on = /DELETE FROM backups/; const f = await neu("scheitert"); D.fail.on = null; ok(f.http === 500 && !alle().some(x => x.label === "scheitert"), "klappt das Aufräumen nicht, bleibt alles, wie es war");
}
console.log(bad ? `\n${bad} Fehler` : "\nalles ok"); process.exitCode = bad ? 1 : 0;
