#!/usr/bin/env node
// Mitschnitte aus dem Hub auf diesen PC sichern (2.1.2027). NUR LESEN: dieses Werkzeug kann online nichts löschen und nichts ändern.
//
//   node mitschnitte-sichern.mjs --ziel <Ordner> [--kopie <zweiter Ordner>] [--max N] [--pause 300]
//   node mitschnitte-sichern.mjs --ziel <Ordner> [--kopie <Ordner>] --pruefen              alle gesicherten Dateien nachrechnen
//   node mitschnitte-sichern.mjs --ziel <Ordner> --gegenprobe 20                          20 zufällige noch einmal holen und vergleichen
//
// Anmeldung: der Hub-Token des HFH Client auf diesem PC (%APPDATA%\HFHClient\token, Konto Emder) oder die Variable HFH_HUB_TOKEN.
// Der Token wird nie ausgegeben und nirgends abgelegt.
//
// Je Mitschnitt: Liste holen (GET /api/client/simdata?all=1&since=ID), Datei holen (?id=N), dann prüfen:
//   Größe = Größe laut Hub, gzip lässt sich ganz entpacken (gzip trägt eine eigene Prüfsumme über den Inhalt),
//   erste Zeile ist der Kopf {hfhsim:1, kind}, Zeilenzahl = Zeilenzahl laut Hub.
// Erst danach wird die Datei geschrieben (erst unter .neu, dann umbenannt), wieder gelesen und ihr SHA-256 mit dem der
// geholten Daten verglichen. Dasselbe für die zweite Kopie. Jede gesicherte Datei steht mit SHA-256 in <Ordner>/archiv-index.ndjson.
// Liegt eine Datei schon da, aber nicht im Index (von simdata_eval.py geholt), wird sie nie überschrieben: besteht sie dieselben
// Prüfungen, kommt sie in den Index, sonst wird sie gemeldet.
// Ein zweiter Lauf holt nur, was fehlt. Eine Datei, die eine Prüfung nicht besteht, wird nicht gesichert und gemeldet.
import { createHash, randomInt } from "node:crypto";
import { gunzipSync } from "node:zlib";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const arg = (name, none = null) => { const i = process.argv.indexOf("--" + name); return i < 0 ? none : process.argv[i + 1] ?? ""; };
const has = name => process.argv.includes("--" + name);
const ZIEL = arg("ziel"), KOPIE = arg("kopie"), MAX = +arg("max", 0) || Infinity, PAUSE = Math.max(0, +arg("pause", 300));
const HUB = (arg("hub") || process.env.HFH_HUB_URL || "https://fly-high-hub.pages.dev").replace(/\/+$/, "") + "/api/client/simdata";
const KINDS = ["cc", "peak", "tc", "pm", "fr"];
const sha = buf => createHash("sha256").update(buf).digest("hex");
const sleep = ms => new Promise(r => setTimeout(r, ms));
const mb = n => (n / 1e6).toFixed(1).replace(".", ",") + " MB";
const fail = (text, code = 1) => { console.error(text); process.exit(code); };

if (!ZIEL) fail("Aufruf: node mitschnitte-sichern.mjs --ziel <Ordner> [--kopie <Ordner>] [--pruefen | --gegenprobe N] [--max N] [--pause ms]", 2);
if (KOPIE && path.resolve(KOPIE) === path.resolve(ZIEL)) fail("--kopie muss ein anderer Ordner sein als --ziel.", 2);

function token() {
  const env = (process.env.HFH_HUB_TOKEN || "").trim(); if (env) return env;
  const f = arg("token-datei") || path.join(process.env.APPDATA || process.env.HOME || ".", "HFHClient", "token");
  let t = ""; try { t = fs.readFileSync(f, "utf8").trim(); } catch (e) { /* unten gemeldet */ }
  if (!/^[\w-]{20,100}$/.test(t)) fail("Kein Hub-Token gefunden: Der HFH Client auf diesem PC ist nicht am Hub angemeldet (oder HFH_HUB_TOKEN setzen).", 3);
  return t;
}
let TOK = null;
async function hub(query, tries = 4) {
  TOK ??= token();
  for (let i = 1; ; i++) {
    let r = null, err = "";
    try { r = await fetch(HUB + "?" + query, { headers: { authorization: "Bearer " + TOK, "user-agent": "hfh-archiv" }, signal: AbortSignal.timeout(90_000) }); }
    catch (e) { err = String(e && e.message || e); }
    if (r && r.ok) return Buffer.from(await r.arrayBuffer());
    if (r && (r.status === 401 || r.status === 403)) fail(`Der Hub lehnt die Anmeldung ab (${r.status}): Der Token gehört nicht zum Konto Emder oder ist abgelaufen. Nichts geändert.`, 3);
    if (r && r.status === 404) return null;
    if (i >= tries) throw new Error(`Hub antwortet nicht (${r ? r.status : err}) auf ${query.replace(/\d+/g, "N")}`);
    await sleep(2000 * 2 ** (i - 1));   // 2, 4, 8 s: auch bei "zu viele Anfragen" einfach warten
  }
}

/** Prüft eine geholte Datei gegen die Angaben des Hubs. Gibt "" zurück oder den Grund, warum sie nicht gesichert wird. */
export function check(buf, it) {
  if (!buf || !buf.length) return "leer";
  if (buf.length !== it.size) return `Größe ${buf.length} statt ${it.size}`;
  if (buf[0] !== 0x1f || buf[1] !== 0x8b) return "kein gzip";
  let raw; try { raw = gunzipSync(buf); } catch (e) { return "gzip beschädigt"; }
  const ls = raw.toString("utf8").split("\n").filter(Boolean);
  let head; try { head = JSON.parse(ls[0]); } catch (e) { return "Kopfzeile unlesbar"; }
  if (!head || head.hfhsim !== 1 || head.kind !== it.kind) return "Kopfzeile passt nicht";
  if (it.lines != null && ls.length - 1 !== it.lines) return `Zeilen ${ls.length - 1} statt ${it.lines}`;
  return "";
}
// Ablage wie server/simdata_eval.py und die Werkzeuge des Bot-Threads sie lesen: hub-<Nummer>.jsonl.gz, alle in einem Ordner
const relName = it => `hub-${it.id}.jsonl.gz`, INDEX = "archiv-index.ndjson";
function readIndex(dir) {
  const f = path.join(dir, INDEX), m = new Map();
  if (fs.existsSync(f)) for (const ln of fs.readFileSync(f, "utf8").split("\n")) { if (!ln.trim()) continue; try { const r = JSON.parse(ln); m.set(r.id, r); } catch (e) { /* halbe letzte Zeile nach einem Abbruch */ } }
  return m;
}
function addIndex(dir, row) { const fd = fs.openSync(path.join(dir, INDEX), "a"); fs.writeSync(fd, JSON.stringify(row) + "\n"); fs.fsyncSync(fd); fs.closeSync(fd); }
/** Schreibt die Datei, liest sie wieder und vergleicht. Wirft, wenn das Gelesene nicht das Geschriebene ist. */
function store(dir, rel, buf, want) {
  const f = path.join(dir, rel), tmp = f + ".neu";
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const fd = fs.openSync(tmp, "w"); fs.writeSync(fd, buf); fs.fsyncSync(fd); fs.closeSync(fd);
  if (sha(fs.readFileSync(tmp)) !== want) { fs.rmSync(tmp, { force: true }); throw new Error("Datei auf der Platte weicht ab: " + rel); }
  fs.renameSync(tmp, f);
}
const onDisk = (dir, row) => { try { return sha(fs.readFileSync(path.join(dir, row.datei))) === row.sha256; } catch (e) { return false; } };

async function list() {
  const all = []; let since = 0;
  for (;;) {
    const part = JSON.parse((await hub(`all=1&since=${since}&limit=500`)).toString("utf8")).items || [];
    for (const it of part) if (Number.isInteger(it.id) && it.id > since && KINDS.includes(it.kind)) { all.push(it); since = it.id; }
    if (part.length < 500) return all;
  }
}

async function fetchAll() {
  for (const d of [ZIEL, KOPIE]) if (d) fs.mkdirSync(d, { recursive: true });
  const idx = readIndex(ZIEL), idx2 = KOPIE ? readIndex(KOPIE) : null, items = await list();
  let neu = 0, da = 0, kopiert = 0, uebernommen = 0, bytes = 0; const bad = [];
  for (const it of items) {
    const had = idx.get(it.id);
    if (had && onDisk(ZIEL, had)) {
      da++;
      if (KOPIE && !(idx2.get(it.id) && onDisk(KOPIE, idx2.get(it.id)))) {   // zweite Kopie nachziehen, aus der geprüften ersten
        store(KOPIE, had.datei, fs.readFileSync(path.join(ZIEL, had.datei)), had.sha256); if (!idx2.get(it.id)) addIndex(KOPIE, had); idx2.set(it.id, had); kopiert++;
      }
      continue;
    }
    const old = path.join(ZIEL, relName(it));
    if (fs.existsSync(old)) {   // liegt schon da, steht aber nicht (richtig) im Index: prüfen und übernehmen, nie überschreiben
      const have = fs.readFileSync(old), why = had ? "Datei weicht vom Index ab" : check(have, it);
      if (why) { bad.push([it.id, "vorhandene Datei nicht überschrieben: " + why]); continue; }
      const row = { id: it.id, t: it.t, kind: it.kind, ver: it.ver || "", srv: it.srv || "", ls: it.ls || "", size: it.size, lines: it.lines, sha256: sha(have), datei: relName(it), geholt: "vorhanden" };
      addIndex(ZIEL, row); idx.set(it.id, row); uebernommen++;
      if (KOPIE) { store(KOPIE, row.datei, have, row.sha256); if (!idx2.get(it.id)) addIndex(KOPIE, row); idx2.set(it.id, row); }
      continue;
    }
    if (neu >= MAX) continue;
    let buf; try { buf = await hub("id=" + it.id); } catch (e) { bad.push([it.id, String(e.message)]); continue; }
    const why = check(buf, it); if (why) { bad.push([it.id, why]); continue; }
    const row = { id: it.id, t: it.t, kind: it.kind, ver: it.ver || "", srv: it.srv || "", ls: it.ls || "", size: it.size, lines: it.lines, sha256: sha(buf), datei: relName(it), geholt: new Date().toISOString() };
    try {
      store(ZIEL, row.datei, buf, row.sha256); addIndex(ZIEL, row); idx.set(it.id, row);
      if (KOPIE) { store(KOPIE, row.datei, buf, row.sha256); addIndex(KOPIE, row); idx2.set(it.id, row); }
    } catch (e) { bad.push([it.id, String(e.message)]); continue; }
    neu++; bytes += buf.length;
    if (neu % 25 === 0) console.log(`  ${neu} neu gesichert (${mb(bytes)}) ...`);
    if (PAUSE) await sleep(PAUSE);
  }
  const offen = items.length - da - neu - uebernommen - bad.length;
  console.log(`Im Hub: ${items.length} Mitschnitte. Schon gesichert: ${da}.` + (uebernommen ? ` Vorhandene geprüft und übernommen: ${uebernommen}.` : "") + ` Neu gesichert: ${neu} (${mb(bytes)}).` + (KOPIE ? ` In die zweite Kopie nachgezogen: ${kopiert}.` : "") + (offen > 0 ? ` Noch offen (--max): ${offen}.` : ""));
  if (bad.length) { console.log(`NICHT gesichert: ${bad.length}`); for (const [id, why] of bad.slice(0, 40)) console.log(`  Nr. ${id}: ${why}`); }
  console.log(bad.length || offen > 0 ? "NICHT VOLLSTÄNDIG" : "VOLLSTÄNDIG: alles aus dem Hub liegt geprüft auf diesem PC" + (KOPIE ? ", in beiden Ordnern." : "."));
  return bad.length ? 1 : 0;
}

function verify() {
  let wrong = 0, n = 0, bytes = 0;
  for (const [name, dir] of [["Ziel", ZIEL], ["Kopie", KOPIE]]) {
    if (!dir) continue;
    const idx = readIndex(dir); let miss = 0;
    for (const row of idx.values()) {
      let buf = null; try { buf = fs.readFileSync(path.join(dir, row.datei)); } catch (e) { /* fehlt */ }
      const why = !buf ? "fehlt" : sha(buf) !== row.sha256 ? "SHA-256 weicht ab" : check(buf, row);
      if (why) { miss++; if (miss <= 20) console.log(`  ${name}, Nr. ${row.id}: ${why}`); } else if (dir === ZIEL) { n++; bytes += buf.length; }
    }
    console.log(`${name}: ${idx.size} Einträge, ${idx.size - miss} in Ordnung, ${miss} fehlerhaft.`); wrong += miss;
  }
  if (KOPIE) {
    const a = readIndex(ZIEL), b = readIndex(KOPIE); let diff = 0;
    for (const [id, r] of a) if (!b.has(id) || b.get(id).sha256 !== r.sha256) diff++;
    for (const id of b.keys()) if (!a.has(id)) diff++;
    console.log(`Vergleich Ziel und Kopie: ${diff} Unterschiede.`); wrong += diff;
  }
  console.log(wrong ? "FEHLER GEFUNDEN" : `ALLES IN ORDNUNG: ${n} Dateien, ${mb(bytes)}.`);
  return wrong ? 1 : 0;
}

async function recheck(count) {
  const rows = [...readIndex(ZIEL).values()], pick = [];
  while (pick.length < Math.min(count, rows.length)) { const r = rows[randomInt(rows.length)]; if (!pick.includes(r)) pick.push(r); }
  let wrong = 0, weg = 0;
  for (const row of pick) {
    const buf = await hub("id=" + row.id);
    if (!buf) { weg++; continue; }   // online nicht mehr da: kein Fehler der Sicherung
    if (sha(buf) !== row.sha256 || !onDisk(ZIEL, row)) { wrong++; console.log(`  Nr. ${row.id}: online und gesichert unterscheiden sich`); }
    if (PAUSE) await sleep(PAUSE);
  }
  console.log(`Gegenprobe: ${pick.length} zufällige noch einmal geholt, ${pick.length - wrong - weg} gleich, ${wrong} verschieden, ${weg} online nicht mehr vorhanden.`);
  return wrong ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const run = has("pruefen") ? Promise.resolve(verify()) : has("gegenprobe") ? recheck(+arg("gegenprobe") || 20) : fetchAll();
  run.then(code => process.exit(code), e => fail("Abbruch: " + String(e && e.message || e)));
}
