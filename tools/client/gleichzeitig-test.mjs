// Viele Anfragen zur selben Zeit an die Dienste des HFH Client: keine Grenze wird überschritten, nichts steht doppelt da, und nichts bleibt
// halb gespeichert. Der Datenbank-Nachbau (d1.mjs) lässt die Anfragen einander überholen; jeder Fall läuft mehrmals.
// Aufruf: node tools/client/gleichzeitig-test.mjs [Wort im Namen]
import { welt, many } from "./welt.mjs";
let fails = 0; const say = console.log, ok = (c, m) => { say((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
const w = await welt({ users: 12, env: { PEOPLE_AI_DAY: "0" } }), { uid, raw } = w, only = process.argv[2] || "";
console.log = () => {};
const count = rs => { const o = {}; for (const r of rs) { const k = r.s === 200 ? "ok" : `${r.s} ${r.j && r.j.error}`; o[k] = (o[k] || 0) + 1; } return JSON.stringify(o); };
/** Ein Fall: ein paar Runden, jede mit leerer Datenbank. check liefert "" oder was nicht stimmt. */
async function fall(name, check, n = 6) {
  if (!name.includes(only)) return;
  const bad = new Set();
  for (let i = 0; i < n; i++) { w.reset(); w.slow(true); w.fail.on = null; w.fail.at = 0; const e = await check(i).catch(x => "Fehler: " + x.stack); if (e) bad.add(e); }
  ok(!bad.size, name + (bad.size ? "  → " + [...bad].slice(0, 3).join(" | ") : ""));
}
const S = "client/social", D = "client/duel";
const codes = async (...who) => { w.slow(false); const out = []; for (const i of who) out.push((await w.call(S, "", { as: i })).j.me.code); w.slow(true); return out; };
const state = (a, b) => { const r = raw.prepare(`SELECT state FROM client_friends WHERE a = ? AND b = ?`).get(uid[a], uid[b]); return r ? r.state : ""; };
const befreunden = (a, b) => { const q = raw.prepare(`INSERT OR REPLACE INTO client_friends (a, b, state, at) VALUES (?, ?, 'ok', 1)`); q.run(uid[a], uid[b]); q.run(uid[b], uid[a]); };
const fuellen = (a, n, st = "ok") => { const q = raw.prepare(`INSERT INTO client_friends (a, b, state, at) VALUES (?, ?, ?, 1)`); raw.exec("BEGIN"); for (let i = 0; i < n; i++) q.run(uid[a], "dvoll" + i, st); raw.exec("COMMIT"); };

// ---------- Spielkonten (Profil, Spielstand, Verbinden)
const profil = (as, game_uid, name = "P") => w.call("client:profile", "", { as, method: "PUT", body: { region: "gl", game_uid, name, cos: {} } });
await fall("Profil: 20 neue Spielkonten zur selben Zeit, höchstens 6 je Konto", async () => {
  const rs = await many(20, i => profil(0, String(1000 + i))), n = w.n(`SELECT COUNT(*) FROM client_profiles WHERE uid = ?`, uid[0]);
  return n === 6 && rs.filter(r => r.s === 200).length === 6 && rs.filter(r => r.j.error === "too_many_profiles").length === 14 ? "" : `${n} Profile, ${count(rs)}`;
});
await fall("Profil: zwei Konten melden dieselbe Spieler-ID, einer bekommt sie, der andere „taken“", async () => {
  const rs = await many(6, i => profil(i, "777", "Name " + i)), row = raw.prepare(`SELECT uid, name FROM client_profiles`).all(), won = rs.findIndex(r => r.s === 200);
  return rs.filter(r => r.s === 200).length === 1 && row.length === 1 && row[0].uid === uid[won] && row[0].name === "Name " + won && rs.filter(r => r.j.error === "taken").length === 5 ? "" : `${count(rs)}, eingetragen: ${JSON.stringify(row)}`;
});
const CAP = t => ({ hfhcap: 1, t, msgs: { "0901": Buffer.alloc(30, t % 250).toString("base64") } });
const stand = (as, game_uid, t) => w.call("client:konto", "", { as, method: "PUT", body: { region: "gl", game_uid, name: "P", instance: "A", cap: CAP(t) } });
await fall("Spielstand: 16 zur selben Zeit, die 10 neuesten bleiben, keine losen Stücke", async () => {
  const rs = await many(16, i => stand(0, "777", 1000 + i)), n = w.n(`SELECT COUNT(*) FROM client_caps`), parts = w.n(`SELECT COUNT(*) FROM client_cap_parts`), lost = w.n(`SELECT COUNT(*) FROM client_cap_parts WHERE cap_id NOT IN (SELECT id FROM client_caps)`);
  return n === 10 && parts === 10 && !lost && rs.every(r => r.s === 200) ? "" : `${n} Stände, ${parts} Stücke, ${lost} lose, ${count(rs)}`;
});
await fall("Spielstand aus der App: derselbe Stand sechsmal zugleich steht einmal da", async () => {
  const cap = { hfhcap: 1, t: 1234567, msgs: { "0901": "QUJD" } };
  const rs = await many(6, () => w.call("client:konto/mobile", "", { web: 0, body: { account: uid[0], consent: true, region: "gl", game_uid: "777", cap } })), n = w.n(`SELECT COUNT(*) FROM client_caps`);
  return n === 1 && rs.every(r => r.s === 200 && r.j.id === rs[0].j.id) ? "" : `${n} Stände, ${count(rs)}, Nummern ${[...new Set(rs.map(r => r.j && r.j.id))]}`;
});
await fall("Verbinden: fünf Nachfragen zur selben Zeit ergeben ein verbundenes Gerät", async () => {
  const L = (await w.call("client:link/start", "", { body: { v: 2 } })).j, k = new URL(L.url).searchParams.get("k");
  await w.call("client:link/approve", "", { web: 1, body: { code: L.code, k } });
  const before = w.n(`SELECT COUNT(*) FROM client_tokens`), rs = await many(5, () => w.call("client:link/poll", "", { body: { code: L.code, secret: L.secret } })), neu = w.n(`SELECT COUNT(*) FROM client_tokens`) - before;
  raw.prepare(`DELETE FROM client_tokens WHERE label = 'HFH Client'`).run();
  return neu === 1 && rs.filter(r => r.s === 200).length === 1 && rs.filter(r => r.j.error === "expired").length === 4 ? "" : `${neu} Geräte, ${count(rs)}`;
});
await fall("Verbinden: das Konto wurde inzwischen gelöscht, dann entsteht kein Gerät", async () => {
  const L = (await w.call("client:link/start", "", { body: { v: 2 } })).j; raw.prepare(`UPDATE client_links SET uid = 'dweg' WHERE code = ?`).run(L.code);
  const r = await w.call("client:link/poll", "", { body: { code: L.code, secret: L.secret } }), n = w.n(`SELECT COUNT(*) FROM client_tokens WHERE uid = 'dweg'`); raw.exec(`DELETE FROM client_tokens WHERE uid = 'dweg'`);
  return r.s === 404 && !n ? "" : `${r.s} ${r.j && r.j.error}, ${n} Geräte`;
}, 1);

// ---------- Freunde
await fall("Freunde: zwei fragen einander zur selben Zeit an und sind befreundet", async () => {
  const [a, b] = await codes(0, 1);
  const rs = await Promise.all([w.call(S, "", { as: 0, body: { op: "add", code: b } }), w.call(S, "", { as: 1, body: { op: "add", code: a } })]);
  return state(0, 1) === "ok" && state(1, 0) === "ok" ? "" : `${state(0, 1)}/${state(1, 0)}, ${rs.map(r => r.j.state)}`;
}, 12);
await fall("Freunde: annehmen und zurückziehen zur selben Zeit, danach beide oder keiner", async () => {
  const [a, b] = await codes(0, 1); await w.call(S, "", { as: 0, body: { op: "add", code: b } });
  await Promise.all([w.call(S, "", { as: 1, body: { op: "accept", code: a } }), w.call(S, "", { as: 0, body: { op: "remove", code: b } })]);
  return state(0, 1) === state(1, 0) ? "" : `einseitig: ${state(0, 1) || "nichts"}/${state(1, 0) || "nichts"}`;
}, 12);
await fall("Freunde: blockieren und anfragen zur selben Zeit, danach ist niemand befreundet oder angefragt", async () => {
  const [a, b] = await codes(0, 1); await w.call(S, "", { as: 0, body: { op: "add", code: b } });
  await Promise.all([w.call(S, "", { as: 1, body: { op: "add", code: a } }), w.call("client/people", "", { as: 0, body: { op: "block", code: b } })]);
  return !state(0, 1) && !state(1, 0) ? "" : `${state(0, 1)}/${state(1, 0)}`;
}, 12);
await fall("Freunde: kurz vor der Grenze acht Anfragen zur selben Zeit, es bleibt bei 300", async () => {
  const c = await codes(0, 1, 2, 3, 4, 5, 6, 7, 8); fuellen(0, 297);
  const rs = await many(8, i => w.call(S, "", { as: 0, body: { op: "add", code: c[i + 1] } })), n = w.n(`SELECT COUNT(*) FROM client_friends WHERE a = ?`, uid[0]);
  return n === 300 && rs.filter(r => r.j.error === "too_many").length === 5 ? "" : `${n} Einträge, ${count(rs)}`;
}, 4);
await fall("Freunde: auch beim Annehmen gilt die Grenze", async () => {
  const c = await codes(0, 1, 2, 3); fuellen(0, 299); for (const i of [1, 2, 3]) await w.call(S, "", { as: i, body: { op: "add", code: c[0] } });
  const rs = await many(3, i => w.call(S, "", { as: 0, body: { op: "accept", code: c[i + 1] } })), n = w.n(`SELECT COUNT(*) FROM client_friends WHERE a = ?`, uid[0]);
  const half = [1, 2, 3].filter(i => (state(i, 0) === "ok") !== (state(0, i) === "ok"));
  return n === 300 && !half.length && rs.filter(r => r.s === 200).length === 1 ? "" : `${n} Einträge, einseitig ${half}, ${count(rs)}`;
}, 3);

// ---------- 1v1
await fall("1v1: zehnmal einladen zur selben Zeit, ein offenes je Paar", async () => {
  const [a, b] = await codes(0, 1); befreunden(0, 1);
  const rs = await many(10, i => w.call(D, "", { as: i % 2, body: { op: "invite", code: i % 2 ? a : b } })), n = w.n(`SELECT COUNT(*) FROM client_duels`);
  return n === 1 && rs.filter(r => r.s === 200).length === 1 && rs.filter(r => r.j.error === "duel_open").length === 9 ? "" : `${n} offen, ${count(rs)}`;
});
await fall("1v1: viele Freunde zugleich einladen, höchstens 20 offen, Versuche ohne Erfolg zählen nicht", async () => {
  const c = await codes(0, 1, 2, 3, 4, 5, 6, 7, 8); for (let i = 1; i < 9; i++) befreunden(0, i);
  const q = raw.prepare(`INSERT INTO client_duels (a, b, state, at) VALUES (?, ?, 'invited', ?)`); for (let i = 0; i < 17; i++) q.run(uid[0], "dvoll" + i, Date.now());
  const rs = await many(8, i => w.call(D, "", { as: 0, body: { op: "invite", code: c[i + 1] } })), n = w.n(`SELECT COUNT(*) FROM client_duels`), z = w.n(`SELECT n FROM rate_limits WHERE k = 'p-duel'`);
  return n === 20 && z === 3 && rs.filter(r => r.j.error === "limit").length === 5 ? "" : `${n} offen, gezählt ${z}, ${count(rs)}`;
}, 4);
const offen = async () => { await codes(0, 1); befreunden(0, 1); return Number(raw.prepare(`INSERT INTO client_duels (a, b, state, at) VALUES (?, ?, 'open', ?)`).run(uid[0], uid[1], Date.now()).lastInsertRowid); };
const punkte = (as, id, win) => w.call(D, "", { as, body: { op: "score", id, host: 25, guest: 20, sets: [2, 0], win } });
await fall("1v1: Ergebnis und Absagen zur selben Zeit, ein gemeldetes Ergebnis verschwindet nicht", async () => {
  const id = await offen(), [s, c] = await Promise.all([punkte(0, id, true), w.call(D, "", { as: 1, body: { op: "cancel", id } })]), there = w.n(`SELECT COUNT(*) FROM client_duels`);
  const end = w.n(`SELECT COUNT(*) FROM client_duels WHERE ra LIKE '%"end":true%'`);
  if (c.s === 200) return there === 0 && s.s !== 200 ? "" : `abgesagt, Ergebnis trotzdem angenommen (${s.s})`;
  return end === 1 && s.s === 200 && c.j.error === "already_played" ? "" : `Ergebnis ${s.s}, Absage ${c.s} ${c.j.error}, noch da ${there}/${end}`;
}, 20);
await fall("1v1: beide melden ihr Ergebnis zur selben Zeit, danach steht der Sieger fest", async () => {
  const id = await offen(); await Promise.all([punkte(0, id, true), punkte(1, id, false)]);
  const r = (await w.call(D, "", { as: 0 })).j.duels[0]; return r.state === "done" && r.result === "win" ? "" : JSON.stringify(r).slice(0, 80);
});
await fall("1v1: Ausfall mitten im Melden, danach ist das Ergebnis ganz da oder ganz weg", async i => {
  const id = await offen(); await punkte(1, id, false); w.slow(false); w.fail.at = i + 1; const r = await punkte(0, id, true); w.fail.at = 0;
  const d = raw.prepare(`SELECT state, ra FROM client_duels`).get(), end = /"end":true/.test(d.ra || "");
  return end === (d.state === "done") ? "" : `Abfrage ${i + 1}: Antwort ${r.s}, eingetragen ${end}, Stand ${d.state}`;
}, 9);

// ---------- Erinnerungen
const plan = (as, game_uid, n = 3, at = 600) => w.call("client/remind", "", { as, method: "PUT", body: { v: 1, region: "gl", game_uid, lang: "de", seen: 1, list: Array.from({ length: n }, (_, i) => ({ k: `ex:${game_uid}:${i}`, at: Math.floor(Date.now() / 1000) + at + i, title: "T", text: "Text " + i })) } });
await fall("Erinnerungen: Pläne für 12 Spielkonten zur selben Zeit, höchstens 6 je Hub-Konto", async () => {
  const rs = await many(12, i => plan(0, String(500 + i))), n = w.n(`SELECT COUNT(DISTINCT game_uid) FROM client_remind`);
  return n === 6 && rs.filter(r => r.s === 200).length === 6 && rs.filter(r => r.j.error === "too_many_accounts").length === 6 ? "" : `${n} Spielkonten, ${count(rs)}`;
});
await fall("Erinnerungen: der Bot fragt dreimal zugleich, jede kommt genau einmal", async () => {
  for (const i of [0, 1, 2]) await plan(i, String(500 + i), 6, -100);
  const rs = await many(3, () => w.call("bot/remind", "", { bot: true, body: { op: "claim" } })), ids = rs.flatMap(r => r.j.items.map(x => x.id));
  return ids.length === 18 && new Set(ids).size === 18 ? "" : `${ids.length} geliefert, ${new Set(ids).size} verschiedene`;
});
await fall("Erinnerungen: höchstens 12 Nachrichten am Tag, auch wenn der Bot zugleich fragt", async () => {
  await plan(0, "500", 5, -100); const now = Math.floor(Date.now() / 1000), q = raw.prepare(`INSERT INTO client_remind (uid, region, game_uid, k, at, text, sent) VALUES (?, 'gl', '500', ?, ?, 'x', ?)`);
  for (let i = 0; i < 12; i++) q.run(uid[0], "alt:" + i, now - 5000 - i, now - 4000 + i * 10);
  const rs = await many(2, () => w.call("bot/remind", "", { bot: true, body: { op: "claim" } })); return rs.every(r => r.s === 200 && !r.j.items.length) ? "" : count(rs) + " " + rs.map(r => r.j.items.length);
}, 3);

// ---------- Bestenlisten
await fall("Bestenliste: das Spielkonto wird im selben Moment freigegeben, danach schreibt die Meldung nichts mehr", async () => {
  w.slow(false); await profil(0, "900"); w.slow(true);
  const rows = () => w.n(`SELECT (SELECT COUNT(*) FROM client_board) + (SELECT COUNT(*) FROM client_board_week)`), put = w.call("client/board", "", { as: 0, method: "PUT", body: { kind: "cc", region: "gl", game_uid: "900", value: 7e8 } });
  const [r, before] = await Promise.all([put, new Promise(x => setTimeout(x, Math.random() * 9)).then(() => raw.prepare(`DELETE FROM client_profiles WHERE game_uid = '900'`).run() && rows())]), n = rows();
  return n === before && (n === 2) === (r.s === 200) && (n === 0) === (r.j.error === "no_profile") ? "" : `${before} Einträge beim Freigeben, danach ${n}, Antwort ${r.s} ${r.j.error || ""}`;
}, 25);

// ---------- Club Wars
const NOW = Date.parse("2027-01-13T12:00:00Z"), REAL = Date.now, W = "client/wars", WK = "2027-01-11";
const kriegs = async f => { Date.now = () => NOW + (REAL() % 1e6); try { return await f(); } finally { Date.now = REAL; } };
const spieler = (i, game) => raw.prepare(`INSERT OR REPLACE INTO client_profiles (region, game_uid, uid, name) VALUES ('gl', ?, ?, 'P')`).run(game, uid[i]);
await fall("Club Wars: zurückziehen und erster Wert zur selben Zeit, wer Punkte hat, bleibt dabei", () => kriegs(async () => {
  spieler(0, "900"); raw.prepare(`UPDATE client_tokens SET seen = ?`).run(Date.now());
  await w.call(W, "", { as: 0, body: { op: "join", region: "gl", game_uid: "900", club: "77001", name: "Club" } });
  const put = new Promise(r => setTimeout(r, Math.random() * 12)).then(() => raw.prepare(`INSERT INTO client_board_week (kind, region, week, game_uid, uid, value, at) VALUES ('cc', 'gl', ?, '900', ?, 5000, 1)`).run(WK, uid[0]) && !!w.n(`SELECT COUNT(*) FROM client_wars`));
  const [r, was] = await Promise.all([w.call(W, "", { as: 0, body: { op: "leave", region: "gl", game_uid: "900" } }), put]), there = !!w.n(`SELECT COUNT(*) FROM client_wars`);
  // stand der Wert schon da, als er noch antrat, darf der Eintrag danach nicht verschwinden
  return was && !there ? `Eintrag weg trotz Wert (Antwort ${r.s})` : (r.s === 200) === !there ? "" : `Antwort ${r.s}, Eintrag da: ${there}`;
}), 25);
await fall("Club Wars: abgelehnter Wechsel ändert auch den Clubnamen nicht", () => kriegs(async () => {
  spieler(0, "900"); raw.prepare(`UPDATE client_tokens SET seen = ?`).run(Date.now());
  await w.call(W, "", { as: 0, body: { op: "join", region: "gl", game_uid: "900", club: "77001", name: "Eins" } });
  raw.prepare(`INSERT INTO client_board_week (kind, region, week, game_uid, uid, value, at) VALUES ('cc', 'gl', ?, '900', ?, 5000, 1)`).run(WK, uid[0]);
  const r = await w.call(W, "", { as: 0, body: { op: "join", region: "gl", game_uid: "900", club: "88002", name: "Zwei" } });
  return r.j.error === "club_fixed" && w.n(`SELECT COUNT(*) FROM client_war_clubs WHERE club = '88002'`) === 0 ? "" : `${r.s} ${r.j.error}`;
}), 2);
raw.prepare(`UPDATE client_tokens SET seen = ?`).run(Date.now());

// ---------- Chat, Profile, Vorschläge
await fall("Chat: fünf Nachrichten zur selben Zeit, jede Antwort nennt ihre eigene Nummer", async () => {
  await codes(0); const rs = await many(5, i => w.call("client/chat", "", { as: 0, body: { op: "send", room: "main", body: "Hallo " + i, key: "schluessel-" + i } }));
  const bad = rs.filter((r, i) => r.s !== 200 || (raw.prepare(`SELECT body FROM client_chat WHERE id = ?`).get(r.j.id) || {}).body !== "Hallo " + i);
  return !bad.length ? "" : `${bad.length} falsche Nummern, ${count(rs)}`;
});
await fall("Chat: derselbe Text fünfmal zugleich steht einmal da", async () => {
  await codes(0); const rs = await many(5, i => w.call("client/chat", "", { as: 0, body: { op: "send", room: "main", body: "Kauft hier", key: "schluessel-" + i } })), n = w.n(`SELECT COUNT(*) FROM client_chat`);
  return n === 1 && rs.filter(r => r.s === 200).length === 1 && rs.filter(r => r.j.error === "repeat").length === 4 ? "" : `${n} Nachrichten, ${count(rs)}`;
});
await fall("Chat: dieselbe Nachricht (gleicher key) zweimal zugleich: einmal gespeichert, zweimal dieselbe Nummer, einmal gezählt", async () => {
  await codes(0); const rs = await many(2, () => w.call("client/chat", "", { as: 0, body: { op: "send", room: "main", body: "Hallo", key: "schluessel-1" } })), z = w.n(`SELECT n FROM rate_limits WHERE k = 'p-chat'`);
  return rs.every(r => r.s === 200) && rs[0].j.id === rs[1].j.id && w.n(`SELECT COUNT(*) FROM client_chat`) === 1 && z === 1 ? "" : `${count(rs)}, Nummern ${rs.map(r => r.j.id)}, gezählt ${z}`;
}, 10);
const PNG = (() => { const chunk = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4, "latin1"); d.copy(b, 8); return b; }, h = Buffer.alloc(13); h.writeUInt32BE(64, 0); h.writeUInt32BE(64, 4);
  return new Uint8Array(Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", h), chunk("IDAT", Buffer.alloc(40)), chunk("IEND", Buffer.alloc(0))])); })();
await fall("Profilbild: vier zur selben Zeit hochgeladen, eins wartet, keine losen Stücke", async () => {
  const rs = await many(4, () => w.call("client/people", "?up=pic", { as: 0, body: PNG })), n = w.n(`SELECT COUNT(*) FROM client_media`), lost = w.n(`SELECT COUNT(*) FROM client_media_parts WHERE id NOT IN (SELECT id FROM client_media)`);
  return n === 1 && !lost && rs.every(r => r.s === 200) ? "" : `${n} Bilder, ${lost} lose Stücke, ${count(rs)}`;
});
await fall("Profilbild: im selben Moment ersetzt, geladen wird das ganze Bild oder keins", async () => {
  await codes(0); w.slow(false); const { j } = await w.call("client/people", "?up=pic", { as: 0, body: PNG }); w.slow(true);
  const weg = new Promise(r => setTimeout(r, Math.random() * 25)).then(() => raw.exec(`BEGIN; DELETE FROM client_media; DELETE FROM client_media_parts; COMMIT`));
  const [a] = await Promise.all([w.call("client/people", "?img=" + j.id, { as: 0 }), weg]), n = a.s === 200 ? (await a.r.arrayBuffer()).byteLength : 0;
  return a.s === 404 || n === PNG.length ? "" : `Antwort ${a.s} mit ${n} Bytes`;
}, 40);
await fall("Vorschläge: doppelt geklickt steht der Text einmal da und zählt einmal", async () => {
  const rs = await many(4, () => w.call("client/feedback", "", { as: 0, body: { text: "Mehr Farben bitte", kind: "idea" } })), n = w.n(`SELECT COUNT(*) FROM client_feedback`), z = w.n(`SELECT n FROM rate_limits WHERE k = 'feedback'`);
  return n === 1 && z === 1 && rs.every(r => r.s === 200 && r.j.id === rs[0].j.id) ? "" : `${n} Einträge, gezählt ${z}, ${count(rs)}`;
});
console.log = say; console.log(fails ? `${fails} FEHLER` : "alles ok"); process.exit(fails ? 1 : 0);
