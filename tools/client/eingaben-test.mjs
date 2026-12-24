// Was auch immer jemand schickt: Der Dienst antwortet in JSON und nennt es einen Fehler der Anfrage (4xx), nie einen des Servers (500),
// und er liest nie mehr, als er annimmt. Jede Anfrage aus anfragen.mjs läuft mit leerem, kaputtem und riesigem Inhalt, mit falschen Werten
// in jedem Feld (auch der richtige Wert in einer Liste verpackt) und in jeder Angabe hinter dem „?“.
// Aufruf: node tools/client/eingaben-test.mjs [Wort im Namen]
import { readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { w, F } from "./anfragen.mjs";
import { readJson, readBytes } from "../../chat-api/body.js";
let fails = 0; const say = console.log, ok = (c, m) => { say((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
const only = process.argv[2] || ""; console.log = console.error = () => {};
const BODIES = ["", "null", "[]", "5", '"x"', "true", "{", "{}", "\u0000", '{"a":', '[{"op":"delete"}]'];
const ODD = [null, "", "x", 0, -1, 1.5, 1e308, true, [], {}, [null], [[]], "constructor", "__proto__", "9".repeat(30), "ß".repeat(5000), Array.from({ length: 300 }, (_, i) => i), { toString: 1 }, "@tief@"];   // „@tief@“ wird zu 20.000 ineinander steckenden Listen
const DEEP = "[".repeat(2e4) + "]".repeat(2e4), send = b => { const s = JSON.stringify(b); return s.includes('"@tief@"') ? s.replace('"@tief@"', DEEP) : b; };
const ASK = ["", "-1", "1.5", "1e400", "NaN", "abc", "9".repeat(30), "\u0000", "constructor", "__proto__", "%", "ß".repeat(3000), "a,b,,c", "2026-13-45", "2027-99", "2026-02-30", "0000-01-01", "9999-12"];
// so viel darf ein Dienst höchstens lesen (in Bytes), sonst 500.000
const MOST = { "client:konto": 9e6, "client:konto/mobile": 9e6, "client:extras": 9e6, "com:posts": 4e6, "client/simdata": 9e6, "cap:upload": 26e6, "client/people?up=pic": 9e6, share: 4e6, "client/help": 1e6, "acct:sync": 10.2e6, "acct:backups": 10.2e6 };
const text = r => (r.s === "geworfen" ? "Abbruch: " : r.s + " ") + ((r.j && r.j.error) || "");
const good = r => r.s === 204 || (r.s < 500 && r.s !== "geworfen" && (r.j || r.s === 200 || r.s === 304)) || (r.s === 503 && /^(off|busy)$/.test(r.j && r.j.error));
// alle Angaben, die ein Dienst hinter dem „?“ kennt, aus seinem Quelltext
const FILE = s => new URL("../../functions/api/" + (/^(client|bot)\//.test(s) ? s + ".js" : s.split(":")[0] + "/[[path]].js").replace(/[[\]]/g, encodeURIComponent), import.meta.url);
const params = s => [...new Set([...readFileSync(FILE(s), "utf8").matchAll(/(?:searchParams|\bq)\.(?:get|has)\("(\w+)"\)/g)].map(m => m[1]))];
let n = 0;
for (const [name, svc, query, o] of F) {
  if (!name.includes(only)) continue;
  const bad = new Set(), note = (r, what) => { n++; if (!good(r)) bad.add(`${what}: ${text(r)}`); }, sends = o.body != null, own = o.method || (sends ? "POST" : "GET");
  if (sends) {
    for (const b of BODIES) { w.back(); note(await w.call(svc, query, { ...o, body: b, method: own }), `Inhalt ${JSON.stringify(b)}`); }
    // ein Körper ohne Längenangabe, der nicht aufhört
    let read = 0; const most = MOST[svc + query] || MOST[svc] || 5e5, piece = new Uint8Array(65536).fill(120), body = new ReadableStream({ pull(c) { read += piece.length; if (read > 60e6) c.close(); else c.enqueue(piece); } });
    w.back(); const { "content-length": _, ...h } = o.h || {}, big = await w.call(svc, query, { ...o, h, body, stream: true, method: own }); note(big, "endloser Inhalt"); if (big.s === 200 && read > 2e5) bad.add("endloser Inhalt: angenommen"); if (read > most + 2e5) bad.add(`liest ${Math.round(read / 1e6)} MB eines endlosen Inhalts`);
    if (!(o.body instanceof Uint8Array) && typeof o.body === "object") {
      const fields = (x, at = []) => Object.entries(x).flatMap(([k, v]) => [[...at, k], ...(v && typeof v === "object" && at.length < 2 ? fields(v, [...at, k]).slice(0, 25) : [])]);
      for (const path of fields(o.body)) for (const odd of [...ODD, x => [x], x => ({ x })]) {
        const b = structuredClone(o.body), last = path[path.length - 1]; let x = b; for (const k of path.slice(0, -1)) x = x[k]; const v = x[last] = typeof odd === "function" ? odd(x[last]) : odd;
        w.back(); note(await w.call(svc, query, { ...o, body: send(b) }), `${path.join(".")} = ${JSON.stringify(v).slice(0, 30)}`);
      }
    }
  }
  if (own === "GET") { w.back(); for (const p of params(svc)) for (const v of ASK) { const u = new URLSearchParams(query); u.set(p, v); note(await w.call(svc, "?" + u, o), `?${p}=${v.slice(0, 20)}`); } }
  for (const h of Object.keys(o.h || {}).filter(h => h.startsWith("x-") || h === "content-length")) for (const v of ["", "abc", "-1", "1e400", "constructor", "x".repeat(3000)]) { w.back(); note(await w.call(svc, query, { ...o, h: { ...o.h, [h]: v } }), `${h}: ${v.slice(0, 20)}`); }
  ok(!bad.size, `${name}${bad.size ? `  → ${bad.size}: ` + [...bad].slice(0, 5).join(" | ") : ""}`);
}
// ---------- so groß wie erlaubt: D1 nimmt höchstens 2.000.000 Bytes je Zeile (d1.mjs), und ein japanisches Zeichen sind drei davon
const JA = n => "あ".repeat(n), B64 = n => "QUJD".repeat(n / 4), PIC = n => Buffer.concat([Buffer.from([0x1f, 0x8b]), randomBytes(n - 2)]).toString("base64"), BIG = [
  ["Spielstand speichern", "ein Paket aus japanischen Zeichen", b => { b.cap.msgs = { "0901": JA(9e5) }; }], ["Spielstand speichern", "so lang wie erlaubt", b => { b.cap.msgs = { "0901": B64(7.9e6) }; }, 200], ["Spielstand aus der App", "so lang wie erlaubt", b => { b.cap.msgs = { "0901": B64(7.9e6) }; }, 200],
  ["Beitrag schreiben", "Team und Konto so groß wie erlaubt", b => { b.team = { a: "x".repeat(225e3) }; b.snap = PIC(1572864); }, 200], ["Beitrag schreiben", "Team aus japanischen Zeichen, dazu ein Konto", b => { b.team = { a: JA(225e3) }; b.snap = PIC(1.327e6); }], ["Beitrag schreiben", "Team aus japanischen Zeichen", b => { b.team = { a: JA(225e3) }; }, 200],
  ["Team teilen", "Team aus japanischen Zeichen, dazu ein Bild", b => { b.team = { slots: { a: JA(2e5) } }; b.img = "data:image/png;base64," + PIC(1.35e6); }], ["Team teilen", "Team und Bild so groß wie erlaubt", b => { b.team = { slots: { a: "x".repeat(2e5) } }; b.img = "data:image/png;base64," + PIC(1572864); }, 200],
  ["Hilfe", "Protokoll aus japanischen Zeichen", b => { b.logs = { a: JA(9e4) }; }], ["Zusatz hochladen", "so lang wie erlaubt", b => { b.data = B64(8e6); }, 200], ["Bot: Gesamtstand", "Texte aus japanischen Zeichen", b => { b.data.x = JA(1.2e5); }],
  ["Konto: schicken", "so viel wie erlaubt", b => { b.items = Array.from({ length: 9 }, (_, i) => ({ k: "hfh:t" + i, v: "x".repeat(1e6) })); }, 200], ["Konto: schicken", "japanische Zeichen, so viel in eine Zeile passt", b => { b.items = [1, 2, 3].map(i => ({ k: "hfh:t" + i, v: JA(633333) })); }, 200], ["Konto: schicken", "ein Eintrag aus zu vielen japanischen Zeichen", b => { b.items[0].v = JA(7e5); }, 413],
  ["Konto: sichern", "so viel wie erlaubt", b => { b.data = Object.fromEntries(Array.from({ length: 9 }, (_, i) => ["hfh:t" + i, "x".repeat(1e6)])); }, 200], ["Konto: sichern", "japanische Zeichen", b => { b.data = Object.fromEntries(Array.from({ length: 9 }, (_, i) => ["hfh:t" + i, JA(1e6)])); }, 200]
];
for (const [name, what, change, want] of BIG) {
  if (!name.includes(only)) continue;
  const [, svc, query, o] = F.find(f => f[0] === name), body = structuredClone(o.body); change(body); w.back(); n++; const r = await w.call(svc, query, { ...o, body }); ok(want ? r.s === want : good(r), `${name}, ${what}: ${text(r)}`);
}
// ---------- ohne Längenangabe in Stücken, die mitten in einem Zeichen enden
{ const all = new TextEncoder().encode(JSON.stringify({ a: "あ😀ß".repeat(50) })), stream = () => { let i = 0; return new ReadableStream({ pull(c) { if (i >= all.length) c.close(); else c.enqueue(all.slice(i, i += 5)); } }); }, req = () => new Request("https://x", { method: "POST", body: stream(), duplex: "half" });
  ok((await readJson(req(), 1000)).a === "あ😀ß".repeat(50) && Buffer.compare(Buffer.from(await readBytes(req(), 1000)), Buffer.from(all)) === 0, "in kleinen Stücken geschickt: Der Text kommt heil an");
  ok(await readJson(req(), 150, 9999).then(() => "", e => e.message) === "too_big" && await readBytes(req(), 400).then(() => "", e => e.message) === "too_big", "und an der Grenze ist Schluss, bei Zeichen wie bei Bytes"); }
console.log = say; console.log(`${n} Anfragen geprüft`); console.log(fails ? `${fails} FEHLER` : "alles ok"); process.exit(fails ? 1 : 0);
