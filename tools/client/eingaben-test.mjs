// Was auch immer jemand schickt: Der Dienst antwortet in JSON und nennt es einen Fehler der Anfrage (4xx), nie einen des Servers (500),
// und er liest nie mehr, als er annimmt. Jede Anfrage aus anfragen.mjs läuft mit leerem, kaputtem und riesigem Inhalt, mit falschen Werten
// in jedem Feld (auch der richtige Wert in einer Liste verpackt) und in jeder Angabe hinter dem „?“.
// Aufruf: node tools/client/eingaben-test.mjs [Wort im Namen]
import { readFileSync } from "node:fs";
import { w, F } from "./anfragen.mjs";
let fails = 0; const say = console.log, ok = (c, m) => { say((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
const only = process.argv[2] || ""; console.log = console.error = () => {};
const BODIES = ["", "null", "[]", "5", '"x"', "true", "{", "{}", "\u0000", '{"a":', '[{"op":"delete"}]'];
const ODD = [null, "", "x", 0, -1, 1.5, 1e308, true, [], {}, [null], [[]], "constructor", "__proto__", "9".repeat(30), "ß".repeat(5000), Array.from({ length: 300 }, (_, i) => i), { toString: 1 }, "@tief@"];   // „@tief@“ wird zu 20.000 ineinander steckenden Listen
const DEEP = "[".repeat(2e4) + "]".repeat(2e4), send = b => { const s = JSON.stringify(b); return s.includes('"@tief@"') ? s.replace('"@tief@"', DEEP) : b; };
const ASK = ["", "-1", "1.5", "1e400", "NaN", "abc", "9".repeat(30), "\u0000", "constructor", "__proto__", "%", "ß".repeat(3000), "a,b,,c", "2026-13-45", "2027-99", "2026-02-30", "0000-01-01", "9999-12"];
// so viel darf ein Dienst höchstens lesen (in Bytes), sonst 500.000
const MOST = { "client:konto": 9e6, "client:konto/mobile": 9e6, "client:extras": 9e6, "com:posts": 4e6, "client/simdata": 9e6, "cap:upload": 26e6, "client/people?up=pic": 9e6, share: 4e6, "client/help": 1e6 };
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
console.log = say; console.log(`${n} Anfragen geprüft`); console.log(fails ? `${fails} FEHLER` : "alles ok"); process.exit(fails ? 1 : 0);
