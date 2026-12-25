// Startet das Programm mit allen Diensten schnell genug, und stimmt das fertige Wortverzeichnis der Suche (chat-api/woerter.js)?   node tools/wissen/start-test.mjs
// Anlass (24./25.12.2026): 4 von 18 Veröffentlichungen brachen bei Cloudflare ab, obwohl derselbe Stand kurz davor oder danach durchging. Der Start aller Dienste rechnete
// da so lange wie nie zuvor, gut ein Drittel davon für das Wortverzeichnis. Cloudflare erlaubt 1 Sekunde, und wie schnell der Computer dort gerade ist, ist Glück.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = process.argv[2] ? path.resolve(process.argv[2]) : fileURLToPath(new URL("../../", import.meta.url)), url = (f) => pathToFileURL(path.join(ROOT, f)).href;

// 1. Rechenzeit, je Messung in einem frischen Prozess und im Vergleich zu einer festen Rechnung: So kommt auf jedem Computer etwa dasselbe heraus
const files = []; (function walk(d) { for (const e of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) if (e.isDirectory()) walk(`${d}/${e.name}`); else if (e.name.endsWith(".js")) files.push(`${d}/${e.name}`); })("functions");
const ms = `const ms = async (f) => { const a = process.cpuUsage(); await f(); const b = process.cpuUsage(a); return (b.user + b.system) / 1000; };`;
const run = (code) => JSON.parse(execFileSync(process.execPath, ["--single-threaded", "--input-type=module", "-e", `${ms} console.log(JSON.stringify(await (${code})()))`], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }));
const fest = `() => ms(() => { const m = new Map(); for (let i = 0; i < 6e5; i++) { const w = "w" + (i * 7919) % 50021; m.set(w, (m.get(w) || 0) + 1); } return JSON.parse(JSON.stringify([...m])).length; })`;
const alle = `async () => { const je = []; for (const f of ${JSON.stringify(files.map(url))}) je.push(await ms(() => import(f))); return je; }`;
// Läuft nebenher anderes, dauert eine Messung länger als sonst. Darum zählt von allen die kürzeste, und bevor es „zu lange“ heißt, kommen drei weitere Runden
const GRENZE = 5, F = [], A = []; let je, sum, mal = Infinity;
for (let runde = 0; runde < 4 && mal >= GRENZE; runde++) {
  for (let i = 0; i < 5; i++) { F.push(run(fest)); A.push(run(alle)); }
  je = files.map((f, i) => [Math.min(...A.map((a) => a[i])), f]).sort((a, b) => b[0] - a[0]); sum = Math.min(...A.map((a) => a.reduce((n, x) => n + x, 0))); mal = sum / Math.min(...F);
}
console.log(`Start aller ${files.length} Dienste: ${sum.toFixed(0)} ms Rechenzeit, das ${mal.toFixed(2)}-fache der Vergleichsrechnung. Am meisten: ${je.slice(0, 3).map(([t, f]) => `${f} ${t.toFixed(0)} ms`).join(", ")}`);
assert.ok(mal < GRENZE, `Der Start der Dienste rechnet zu lange (das ${mal.toFixed(2)}-fache, erlaubt ${GRENZE}). Beim 5,6-fachen brachen bei Cloudflare Veröffentlichungen ab. Was beim Laden viel rechnet, gehört fertig in die Datei, Beispiel: chat-api/woerter.js`);

// 2. Das Verzeichnis in daten.js nennt zu jedem Wort genau die Einträge, in denen es steht, und die Suche nimmt es auch
const { default: DATA } = await import(url("chat-api/daten.js")), { norm, index, each } = await import(url("chat-api/woerter.js")), { chunks, woerter } = DATA;
const lies = (m) => Object.fromEntries([...m].map(([w, l]) => { const a = []; each(l, (n) => a.push(n)); return [" " + w, a]; }));
const zaehl = (list, f) => { const m = {}; list.forEach((c, n) => { for (const w of norm(c[f]).split(/\s+/)) if (w) { const a = (m[" " + w] ||= []); if (a.at(-1) !== n) a.push(n); } }); return m; };
const gleich = (W, list, was) => { assert.deepEqual(lies(W.text), zaehl(list, "text"), `${was}: Wörter der Texte`); assert.deepEqual(lies(W.key), zaehl(list, "keys"), `${was}: Schlüsselwörter`); };
assert.ok(woerter, "in daten.js fehlt das Verzeichnis: node tools/wissen/build.cjs");
assert.deepEqual([...index({ chunks, woerter: { ...woerter, text: { w: "nurhier", l: "#" } } }).text.keys()], ["nurhier"], "das Verzeichnis in daten.js passt nicht zu den Einträgen, die Suche baut es bei jedem Start neu: node tools/wissen/build.cjs");
gleich(index(DATA), chunks, "daten.js");
// Fehlt es oder gehört es zu anderen Einträgen, entsteht es beim Start
gleich(index({ chunks: chunks.slice(0, 40) }), chunks.slice(0, 40), "ohne Verzeichnis"); gleich(index({ chunks: chunks.slice(0, 40), woerter }), chunks.slice(0, 40), "altes Verzeichnis, andere Zahl");
const neu = chunks.slice(0, 40).map((c, n) => (n === 7 ? { ...c, text: c.text + " Nachtrag" } : c)); gleich(index({ chunks: neu, woerter: { ...woerter, n: 40, z: 1 } }), neu, "altes Verzeichnis, anderer Text");
// Abstände: jede Länge bis 300, auch an den Stellen, an denen ein weiteres „!“ dazukommt oder das Zeichen \ übersprungen wird
for (let d = 1; d <= 300; d++) { const a = [0, d, d + 1, 2 * d + 1], l = [...Array(2 * d + 2)].map((_, n) => ({ text: a.includes(n) ? "wort" : "", keys: "" })), W = index({ chunks: l }).text.get("wort"); assert.ok(!/["\\\s]/.test(W)); assert.deepEqual(lies(new Map([["", W]]))[" "], [...new Set(a)], `Abstand ${d}`); }
console.log(`Verzeichnis ok: ${Object.keys(zaehl(chunks, "text")).length} Wörter in ${chunks.length} Einträgen`);
