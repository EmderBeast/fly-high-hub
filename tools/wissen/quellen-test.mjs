// Liest das Wissen von Bot und Web-Chat alle Daten der Seite, und nur noch Dateien, die die Seite selbst benutzt?   node tools/wissen/quellen-test.mjs
// Anlass (23.12.2026): Der Bot empfahl bei 94 von 163 Karten eine andere Memory als die Seite. Sein Wissen las noch cc/guide/rm.js vom 10.11., die
// Seite war längst auf pot/mem-data.js umgezogen, und niemand hatte es gemerkt.
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../../", import.meta.url)), rel = (f) => path.relative(ROOT, path.resolve(ROOT, f)).split(path.sep).join("/");
const require = createRequire(import.meta.url), { ohne } = JSON.parse(fs.readFileSync(path.join(ROOT, "tools/wissen/quellen.json"), "utf8"));

// 1. Was liest der Bau? Er läuft hier einmal mit, ohne etwas zu schreiben
const used = new Set(), { readFileSync, writeFileSync } = fs, log = console.log, cfs = require("node:fs");
cfs.readFileSync = (f, ...a) => { if (typeof f === "string") used.add(rel(f)); return readFileSync(f, ...a); };
cfs.writeFileSync = () => {}; console.log = () => {};
try { require("./build.cjs"); } finally { cfs.readFileSync = readFileSync; cfs.writeFileSync = writeFileSync; console.log = log; }
for (const f of Object.keys(require.cache)) used.add(rel(f));

// 2. Dateien der Seite. Daten sind .json und jede .js, die fast keine Programmwörter enthält
const site = [], NOT = new Set([".git", ".github", "node_modules", "tools", "functions", "chat-api", "sim"]);
(function walk(d) { for (const e of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) { const f = d ? `${d}/${e.name}` : e.name; if (e.isDirectory()) { if (d || !NOT.has(e.name)) walk(f); } else site.push(f); } })("");
const text = (f) => readFileSync(path.join(ROOT, f), "utf8").replace(/\r\n/g, "\n"), glob = (p) => new RegExp(`^${p.split("*").map((x) => x.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*")}$`);
const isData = (f) => { if (/\.json$/.test(f)) return true; if (!/\.js$/.test(f)) return false; const s = text(f); return s.length > 1000 && (s.match(/\b(?:function|return|const|let|var|if|for)\b|=>/g) || []).length / s.length < 0.0032; };
const data = site.filter(isData), skip = Object.keys(ohne).map(glob), open = data.filter((f) => !used.has(f) && !skip.some((r) => r.test(f)));
assert.ok(data.length > 60 && used.size > 60, `zu wenige Dateien gefunden (${data.length} Daten, ${used.size} gelesen)`);
assert.deepEqual(open, [], "Diese Datendateien kennt der Bot nicht. Entweder in tools/wissen einlesen oder mit Grund in tools/wissen/quellen.json eintragen");
for (const [i, p] of Object.keys(ohne).entries()) if (!site.some((f) => skip[i].test(f))) console.log(`Hinweis: ${p} in quellen.json passt auf keine Datei mehr`);

// 3. Jede gelesene Datei muss noch von einer Seite geladen werden, bei cc/data/name.<hash>.js mit genau diesem Namen (me/reports/index.json nennt die Berichte)
const pages = site.filter((f) => /\.(js|html)$|\/index\.json$/.test(f) && !/\.min\.js$|^(scan\/ocr|search|discord)\//.test(f)).map((f) => [f, text(f)]);
const lost = [...used].filter((f) => /\.(js|json)$/.test(f) && site.includes(f) && !f.startsWith("discord/")).filter((f) => !pages.some(([p, s]) => p !== f && s.includes(path.basename(f))));
assert.deepEqual(lost, [], "Das Wissen liest diese Dateien, aber keine Seite lädt sie mehr. Wahrscheinlich veraltet: nachsehen, woher die Seite die Werte jetzt nimmt");

// 4. Ändert sich eine gelesene Datei auf main, muss der Workflow das Wissen neu bauen: Sie gehört in die Pfade von .github/workflows/discord.yml.
// Fehlte sie, nannte der Bot nach einem Client-Release weiter die alte Fassung, bis zufällig etwas anderes den Bau auslöste (Fund der Code-Prüfung vom 23.12.2026)
const paths = text(".github/workflows/discord.yml").match(/\n {4}paths:\n((?: {6}- .*\n)+)/)[1].split("\n").map((l) => l.replace(/^ *- /, "").trim()).filter(Boolean)
  .map((p) => new RegExp(`^${p.split(/(\*\*|\*)/).map((x) => (x === "**" ? ".*" : x === "*" ? "[^/]*" : x.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))).join("")}$`));
// diese baut derselbe Workflow vor dem Wissen selbst neu
const eigene = new Set(["discord/content.json", "discord/mg.json"]);
const stale = [...used].filter((f) => !f.startsWith("..") && !f.startsWith("node_modules/") && fs.existsSync(path.join(ROOT, f)) && !eigene.has(f) && !paths.some((r) => r.test(f)));
assert.deepEqual(stale, [], "Diese Dateien liest der Bau des Wissens, aber .github/workflows/discord.yml baut nicht neu, wenn sie sich ändern. Dort unter paths eintragen");
// 5. Speichert ein anderer Workflow so eine Datei mit dem Token seiner Action, startet dieser Push keinen Workflow, auch nicht über die Pfade oben. Er muss
// den Bau des Wissens selbst anstoßen (gefehlt hatte das bei der Testliste: Der Bot hätte alte Punktgrenzen der Discord-Rollen genannt)
const flows = fs.readdirSync(path.join(ROOT, ".github/workflows")).filter((f) => f !== "discord.yml").map((f) => [f, text(`.github/workflows/${f}`)]);
const still = flows.flatMap(([f, s]) => (/gh workflow run discord\.yml/.test(s) ? [] : [...s.matchAll(/git add ([^\n;&|]+)/g)].flatMap((m) => m[1].trim().split(/\s+/)).filter((p) => !p.startsWith("-") && [...used].some((u) => u === p || u.startsWith(`${p}/`))).map((p) => `${f}: ${p}`)));
assert.deepEqual([...new Set(still)], [], "Diese Workflows speichern eine Quelle des Wissens, ohne danach „gh workflow run discord.yml“ aufzurufen (Vorbild: meta-report.yml)");
console.log(`Quellen ok: ${data.length} Datendateien, ${data.filter((f) => used.has(f)).length} davon im Wissen, ${data.length - data.filter((f) => used.has(f)).length} mit Grund ausgenommen`);
