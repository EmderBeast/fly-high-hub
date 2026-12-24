// Community (functions/api/com): viele Anfragen zur selben Zeit, Ausfälle und kaputte Eingaben. Zähler stimmen immer, nichts bleibt ohne
// Beitrag übrig. Aufruf: node tools/com/gleichzeitig-test.mjs
import { welt, many } from "../client/welt.mjs";
let fails = 0; const say = console.log, ok = (c, m) => { say((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
const w = await welt({ users: 10 }), { uid, raw } = w; w.env.COM_ADMINS = uid[9]; console.log = () => {};
const count = rs => { const o = {}; for (const r of rs) { const k = r.s === 200 ? "ok" : `${r.s} ${r.j && r.j.error}`; o[k] = (o[k] || 0) + 1; } return JSON.stringify(o); };
async function fall(name, check, n = 8) { const bad = new Set(); for (let i = 0; i < n; i++) { w.reset(); w.slow(true); const e = await check(i).catch(x => "Fehler: " + x.stack); if (e) bad.add(e); } ok(!bad.size, name + (bad.size ? "  → " + [...bad].slice(0, 3).join(" | ") : "")); }
const HEADS = { court: [{ i: 1101, n: "A", p: "WS", r: "SP", s: 5 }], name: "x" }, team = { a: 1 };
const post = async (web = 0) => (await w.call("com:posts", "", { web, body: { title: "Titel", heads: HEADS, team } })).j.id;
const comment = (web, id, body = "Kommentar") => w.call(`com:posts/${id}/comments`, "", { web, body: { body } }), sug = (web, id) => w.call(`com:posts/${id}/sugs`, "", { web, body: { heads: HEADS, team } });
const zahl = id => { const p = raw.prepare(`SELECT n_com, n_sug FROM com_posts WHERE id = ?`).get(id); return p && [p.n_com, p.n_sug, w.n(`SELECT COUNT(*) FROM com_comments WHERE target = ?`, "p:" + id), w.n(`SELECT COUNT(*) FROM com_sugs WHERE post = ?`, id)]; };

await fall("Kommentare und Vorschläge zur selben Zeit: die Zähler am Beitrag stimmen", async () => {
  const id = await post(), rs = await Promise.all([...Array(6)].flatMap((_, i) => [comment(1 + i, id), sug(1 + i, id)])), z = zahl(id);
  return z.join() === "6,6,6,6" && rs.every(r => r.s === 200) ? "" : `${z}, ${count(rs)}`;
});
await fall("denselben Kommentar viermal zugleich löschen: der Zähler sinkt einmal", async () => {
  const id = await post(), c = (await comment(1, id)).j.comment.id; await comment(2, id); await comment(3, id);
  await many(4, () => w.call("com:comments/" + c, "", { web: 1, method: "DELETE" })); const z = zahl(id); return z[0] === 2 && z[2] === 2 ? "" : z.join();
});
await fall("Beitrag löschen, während andere schreiben: nichts bleibt ohne Beitrag übrig", async () => {
  const id = await post(), rs = await Promise.all([comment(1, id), sug(2, id), w.call("com:posts/" + id, "", { web: 0, method: "DELETE" }), comment(3, id), sug(4, id)]);
  const lost = w.n(`SELECT (SELECT COUNT(*) FROM com_comments) + (SELECT COUNT(*) FROM com_sugs)`), z = w.n(`SELECT COALESCE(SUM(n), 0) FROM rate_limits WHERE k IN ('com-comment', 'com-sug')`), good = [0, 1, 3, 4].filter(i => rs[i].s === 200).length;
  return !lost && z === good && rs.every(r => r.s === 200 || r.j.error === "not_found") ? "" : `${lost} übrig, gezählt ${z} bei ${good} angenommenen, ${count(rs)}`;
}, 20);
await fall("drei Meldungen zur selben Zeit blenden aus, zwei nicht", async i => {
  const id = await post(), n = i % 2 ? 3 : 2; await many(n, k => w.call("com:report", "", { web: 1 + k, body: { target: "p:" + id, reason: "spam" } }));
  const h = w.n(`SELECT hidden FROM com_posts WHERE id = ?`, id); return h === (n === 3 ? 1 : 0) ? "" : `${n} Meldungen, ausgeblendet ${h}`;
});
await fall("wieder eingeblendet: die alten Meldungen sind im selben Zug entschieden", async i => {
  const id = await post(); for (const k of [1, 2, 3]) await w.call("com:report", "", { web: k, body: { target: "p:" + id } });
  w.slow(false); w.fail.at = i + 1; const r = await w.call("com:hide", "", { web: 9, body: { target: "p:" + id, on: 0 } }); w.fail.at = 0;
  const h = w.n(`SELECT hidden FROM com_posts WHERE id = ?`, id), open = w.n(`SELECT COUNT(*) FROM com_reports WHERE done = 0`); return (h === 0) === (open === 0) ? "" : `Antwort ${r.s}, ausgeblendet ${h}, offene Meldungen ${open}`;
}, 4);

await fall("ausgeblendeter Beitrag: Fremde kommentieren ihn nicht mehr, Verfasser und Emder schon", async () => {
  const id = await post(); raw.prepare(`UPDATE com_posts SET hidden = 1`).run(); const rs = [await comment(1, id), await comment(0, id), await comment(9, id), await sug(1, id)];
  return rs.map(r => r.s).join() === "404,200,200,404" ? "" : count(rs) + rs.map(r => r.s);
}, 1);
await fall("melden kann man nur, was es gibt, und der Versuch zählt dann nicht", async () => {
  const rs = [await w.call("com:report", "", { web: 1, body: { target: "p:abcdefgh" } }), await w.call("com:report", "", { web: 1, body: { target: "c:999" } })]; await sug(1, await post());
  return rs.every(r => r.s === 404) && !w.n(`SELECT COUNT(*) FROM com_reports`) && !w.n(`SELECT COALESCE(SUM(n), 0) FROM rate_limits WHERE k = 'com-report'`) ? "" : count(rs);
}, 1);
await fall("mehr als 300 Kommentare: gezeigt werden die neuesten, in der Reihenfolge des Schreibens", async () => {
  const id = await post(), q = raw.prepare(`INSERT INTO com_comments (target, uid, uname, created, body) VALUES (?, ?, 'x', ?, ?)`); raw.exec("BEGIN");
  for (const t of ["p:" + id, "v:film"]) for (let i = 1; i <= 350; i++) q.run(t, uid[1], i, "Nr " + i); raw.exec("COMMIT"); w.slow(false);
  const a = (await w.call("com:posts/" + id)).j.comments, b = (await w.call("com:comments", "?target=v:film")).j.comments;
  return [a, b].every(l => l.length === 300 && l[299].body === "Nr 350" && l[0].body === "Nr 51") ? "" : [a, b].map(l => `${l.length}: ${l[0].body} bis ${l[l.length - 1].body}`).join(" | ");
}, 1);
await fall("kaputte und leere Anfragen bekommen eine klare Antwort", async () => {
  w.slow(false); const id = await post(), c = (await comment(1, id)).j.comment.id, bad = [];
  for (const [n, web, b, want] of [["posts", 0, "null", 400], ["posts", 0, "[]", 400], ["posts", 0, "{", 400], ["posts", 0, "", 400], [`posts/${id}/comments`, 1, "null", 400], [`posts/${id}/comments`, 1, '{"body":{}}', 200], [`posts/${id}/sugs`, 1, "null", 400], [`posts/${id}/solved`, 0, "null", 400],
    ["report", 1, "null", 400], ["report", 1, `{"target":["c:${c}"],"reason":{},"note":7}`, 200], ["hide", 9, "null", 400], ["comments", 1, '{"target":"p:' + id + '","body":"' + "x".repeat(900) + '"}', 200], ["comments", 1, "x".repeat(9000), 413]]) {
    const r = await w.call("com:" + n, "", { web, method: "POST", body: b }); if (r.s !== want) bad.push(`${n} ${b.slice(0, 20)}: ${r.s} ${r.j && r.j.error}`);
  }
  return bad.join(" | ");
}, 1);
await fall("Datenbank weg: eine Anmeldung gilt nicht als abgemeldet", async () => {
  w.slow(false); w.fail.on = /FROM sessions/; const r = await w.call("com:posts", "", { web: 0, body: { title: "Titel", heads: HEADS, team } }); w.fail.on = null; return r.s === 500 && r.j.error === "server" ? "" : `${r.s} ${r.j.error}`;
}, 1);
await fall("kam die Antwort nicht an und die Seite schickt dasselbe noch einmal: es steht nur einmal da und zählt einmal", async i => {
  const id = await post(), text = "Nummer " + i, T = { x: i }, bad = [];
  for (const [n, table, send] of [["Beitrag", "com_posts", () => w.call("com:posts", "", { web: 1, body: { title: text, body: "t", heads: HEADS, team: T } })], ["Vorschlag", "com_sugs", () => w.call(`com:posts/${id}/sugs`, "", { web: 1, body: { body: text, heads: HEADS, team: T } })],
    ["Kommentar", "com_comments", () => comment(1, id, text)], ["Kommentar unter einem Video", "com_comments", () => w.call("com:comments", "", { web: 1, body: { target: "v:film", body: text } })]]) {
    const was = w.n(`SELECT COUNT(*) FROM ${table}`), z = () => w.n(`SELECT COALESCE(SUM(n), 0) FROM rate_limits WHERE who = ?`, uid[1]), z0 = z();
    const rs = [...await many(3, send), await send()], ids = new Set(rs.map(r => r.j && (r.j.id || r.j.comment && r.j.comment.id))), more = w.n(`SELECT COUNT(*) FROM ${table}`) - was;
    if (more !== 1 || ids.size !== 1 || rs.some(r => r.s !== 200) || z() - z0 !== 1) bad.push(`${n}: ${more} mal gespeichert, ${ids.size} Nummern, ${z() - z0} gezählt, ${count(rs)}`);
  }
  const [a, b] = [await comment(1, id, "etwas anderes"), await comment(2, id, text)]; if (a.s !== 200 || b.s !== 200 || zahl(id).join() !== "3,1,3,1") bad.push("anderer Text oder andere Person: " + zahl(id));
  const c = a.j.comment.id; await w.call("com:comments/" + c, "", { web: 1, method: "DELETE" }); const again = await comment(1, id, "etwas anderes"); if (again.s !== 200 || again.j.comment.id === c || zahl(id)[2] !== 3) bad.push("gelöscht und neu geschrieben: " + zahl(id));
  return bad.join(" | ");
}, 4);
await fall("Kommentarzahlen je Video: jede Auswahl kommt aus derselben gemerkten Zählung", async () => {
  w.slow(false); const say2 = (i, v, t = "Nr " + i) => w.call("com:comments", "", { web: 1 + i % 8, body: { target: "v:" + v, body: t } }), ask = async l => JSON.stringify((await w.call("com:counts", "?targets=" + l)).j.counts);
  for (let i = 0; i < 6; i++) await say2(i, i < 4 ? "film-a" : "film-b"); await comment(1, await post(), "am Beitrag"); raw.exec(`UPDATE com_comments SET hidden = 1 WHERE body = 'Nr 0'`);
  const a = await ask("v:film-a,v:film-b,v:leer"); w.count.n = 0; const b = await ask("v:film-b"), c = await ask("v:leer,quatsch,p:abcdefgh"), d = await ask(""); for (let i = 0; i < 40; i++) await ask("v:film-a,v:anders-" + i);
  return a === '{"v:film-a":3,"v:film-b":2}' && b === '{"v:film-b":2}' && c === "{}" && d === "{}" && w.count.n === 0 ? "" : `${a} ${b} ${c} ${d}, danach ${w.count.n} Abfragen`;
}, 1);
await fall("Speicher fast voll: Beiträge und Vorschläge mit großem Team warten, Kommentare gehen", async () => {
  const id = await post(); w.fail.size = 439.9e6; const big = { x: "y".repeat(200e3) }, rs = [await w.call("com:posts", "", { web: 0, body: { title: "Titel", heads: HEADS, team: big } }), await w.call(`com:posts/${id}/sugs`, "", { web: 1, body: { heads: HEADS, team: big } }), await comment(1, id)]; w.fail.size = 0;
  return rs.map(r => r.s).join() === "507,507,200" ? "" : count(rs);
}, 1);
console.log = say; console.log(fails ? `${fails} FEHLER` : "alles ok"); process.exit(fails ? 1 : 0);
