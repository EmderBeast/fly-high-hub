// Grundstock der Testliste aus Emders eigenen Mitschnitten (17.12.2026).
// Schickt JEDES Match aus decoded/*match_msgs.json und captures/**/*.jsonl durch denselben Prüfer wie der Bot (scan.cjs)
// und schreibt je Match eine Zeile: {src, i, h, pvp, frames, bad, cards, keys}. Nur Karten-IDs und Schlüssel, keine Namen/IDs.
// Aufruf:  node basis.cjs <ausgabe.jsonl> <mitschnitt-datei>
"use strict";
const fs = require("fs"), path = require("path"), readline = require("readline"), crypto = require("crypto");
const S = require(process.env.SCAN || "../../../client/tests/scan.cjs");
const [, , outFile, file] = process.argv;
const out = fs.openSync(outFile, "w");
const src = path.basename(file);
let cur = null, curHash = "", n = 0, dirs = {};
const emit = (o) => fs.writeSync(out, JSON.stringify(o) + "\n");
function flush() {
  if (!cur) return;
  let r; try { r = S.scanText(cur.join("\n")); } catch (e) { r = { ok: false, error: "throw " + e.message }; }
  n++;
  emit({ src, i: n, h: curHash, ok: !!r.ok, err: r.error || "", pvp: r.pvp || 0, frames: r.frames || 0, bad: r.bad || 0,
    cards: (r.cards || []).map((c) => `${c.side[0]}${c.bench ? "B" : "F"}${c.on ? "+" : "-"}${c.card}r${c.reso}m${c.mem || 0}`), keys: r.keys || [], tram: r.trammel || [] });
  cur = null;
}
// b64 = Rumpf mit führendem Statusbyte (wie im Relay-Mitschnitt und in den Client-Uploads)
function take(mid, b64) {
  if (mid === 0x0302) {
    // nur ein Create mit Aufstellung beginnt ein Match (wie inv.py); andere 0x0302 gehören zum laufenden Match
    let lu = null; try { let b = Buffer.from(b64, "base64"); lu = S.lineup(b.subarray(1)); } catch (e) { lu = null; }
    if (lu && lu.home.slots.length) { flush(); cur = [JSON.stringify({ hfhsim: 1, kind: "x" })]; curHash = crypto.createHash("sha1").update(Buffer.from(b64, "base64")).digest("hex").slice(0, 16); }
    else return;
  }
  if (cur) cur.push(JSON.stringify({ d: "G", mid, body: b64 }));
}
async function main() {
  if (file.endsWith(".jsonl")) {
    const rl = readline.createInterface({ input: fs.createReadStream(file, { encoding: "utf8" }), crlfDelay: Infinity });
    for await (const line of rl) {
      if (!line) continue;
      let o; try { o = JSON.parse(line); } catch (e) { continue; }
      dirs[o.d] = (dirs[o.d] || 0) + 1;
      if (o.d !== "G" && o.d !== "S") continue;
      const mid = typeof o.mid === "number" ? o.mid : parseInt(o.mid, 16);
      if (mid < 0x0300 || mid > 0x03ff) continue;
      take(mid, o.body);
    }
  } else {
    const msgs = JSON.parse(fs.readFileSync(file, "utf8"));
    for (const m of msgs) {
      if (m.dir !== "S->C") continue;
      const mid = parseInt(m.msg_id, 16);
      if (mid < 0x0300 || mid > 0x03ff) continue;
      const raw = Buffer.from(m.hex, "hex");
      take(mid, (raw[0] === 0 ? raw : Buffer.concat([Buffer.from([0]), raw])).toString("base64"));
    }
  }
  flush();
  emit({ src, done: n, dirs });
}
main().catch((e) => { emit({ src, err: String(e && e.message) }); process.exit(1); });
