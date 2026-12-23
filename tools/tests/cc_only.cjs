// Welche Tests zeigen sich in einem Freundschaftsspiel praktisch nicht, sondern nur im Club Contest? (23.12.2026)
// Aufruf:  node tools/tests/cc_only.cjs <mitschnitt.jsonl …> [--out tools/tests/cc.json]
// Liest echte Garena-Relay-Mitschnitte, zählt je Test: in wie vielen Freundschaftsspielen die Karte auf dem Feld stand, wie oft
// er sich dort zeigte, und in anderen Matches ab dem wievielten Ballwechsel. Ergebnis nur Schlüssel und Zahlen, keine Namen.
"use strict";
const fs = require("fs"), path = require("path"), readline = require("readline"), zlib = require("zlib"), crypto = require("crypto");
const S = require(path.join(__dirname, "..", "..", "client", "tests", "scan.cjs"));

const FRIEND = 21, CC = 9;
const SHORT = 9;          // mehr Ballwechsel hat ein Spiel bis 5 nicht (5:4)
const ENOUGH = 5;         // so oft musste die Karte im Freundschaftsspiel stehen, bevor "nie gesehen" etwas heißt
const LATE_SHARE = 0.1;   // höchstens so oft darf er sich in langen Matches schon in den ersten SHORT Ballwechseln zeigen

// matches = [{pvp, on:[Karten auf dem Feld], keys:[Test-Schlüssel], first:{Schlüssel: Ballwechsel}, entered:{Karte: Ballwechsel}}]
// Gemessen wird ab dem Ballwechsel, in dem die Karte aufs Feld kam: eine spät eingewechselte Karte ist nicht "spät".
function classify(matches, cardOf = (k) => +((/^c(\d+):[SR]\d$/.exec(k) || [])[1] || 0)) {
  const t = new Map(), at = (k) => t.get(k) || t.set(k, { friend: 0, friendShown: 0, long: 0, early: 0, cc: 0, rallies: [] }).get(k);
  for (const m of matches) for (const k of m.keys) if (cardOf(k)) at(k);
  for (const m of matches) {
    const on = new Set(m.on), shown = new Set(m.keys);
    for (const [k, r] of t) {
      if (!on.has(cardOf(k))) continue;
      if (m.pvp === FRIEND) { r.friend++; if (shown.has(k)) r.friendShown++; }
      else if (shown.has(k)) {
        const after = Math.max(1, m.first[k] - ((m.entered || {})[cardOf(k)] || 1) + 1);
        r.long++; if (m.pvp === CC) r.cc++; r.rallies.push(after); if (after <= SHORT) r.early++;
      }
    }
  }
  const only = [], unclear = [], numbers = {};
  for (const [k, r] of [...t].sort()) {
    if (r.friendShown) continue;                                       // geht im Freundschaftsspiel: offen
    const late = r.long >= 3 && r.early <= r.long * LATE_SHARE;
    const s = r.rallies.sort((a, b) => a - b);
    if (late && r.friend >= ENOUGH && r.cc) only.push(k);
    else if (s.length && s[Math.floor(s.length / 2)] > SHORT) unclear.push(k);
    else if (r.friend < ENOUGH) continue;                             // sonst nur die Zahlen: oft gestanden, nie gesehen
    numbers[k] = { friend: r.friend, long: r.long, cc: r.cc, median: s.length ? s[Math.floor(s.length / 2)] : null };
  }
  return { only, unclear, numbers };
}

const bodyOf = (o) => { let b = Buffer.from(o.body || "", "base64"); if (b[0] === 0x1f && b[1] === 0x8b) b = zlib.gunzipSync(b); return b.subarray(1); };

// Welche Teile hat die Karte auf jedem Platz offen? PlayerCard.skills (8, Skill-Nummern, Stelle = (id/100)%10) und
// skill_resonance_unlock_level (11, ab 6 Resonanz 2, ab 10 Resonanz 4). Ohne das zählt "nie gesehen" auch gesperrte Teile.
function opened(body) {
  const get = (b, want) => { const out = []; if (b) S.each(b, (n, v) => { if (n === want) out.push(v); }); return out; };
  const out = new Map(), info = get(body, 2)[0];
  for (const [field, base] of [[2, 0], [3, 13]]) {
    const form = get(get(info, field)[0], 5)[0];
    get(form, 2).forEach((pl, j) => {
      const card = get(pl, 1)[0]; if (!card) return;
      const ids = [];
      for (const v of get(card, 8)) {                                     // int32: gepackt oder einzeln
        if (typeof v === "number") { ids.push(v); continue; }
        let n = 0, mul = 1; for (const x of v) { n += (x & 0x7f) * mul; mul *= 128; if (x < 0x80) { ids.push(n); n = 0; mul = 1; } }
      }
      const reso = get(card, 11)[0] || 0, parts = [...new Set(ids.map((i) => "S" + (Math.floor(i / 100) % 10)))];
      if (reso >= 6) parts.push("R2");
      if (reso >= 10) parts.push("R4");
      out.set(base + j, parts);
    });
  }
  return out;
}

// ein Match = Zeilen ab dem 0x0302 mit Aufstellung (wie server/inv.py)
function match(lines, lu) {
  const slot = new Map(), on = new Set(), able = new Set(), keys = new Set(), first = {}, entered = {}, rallies = [];
  lu.home.slots.forEach((x, j) => slot.set(j, x.card)); lu.away.slots.forEach((x, j) => slot.set(13 + j, x.card));
  const card = (c) => (c >= 50000 ? c - 50000 : c);
  for (const { mid, body } of lines) {
    const fno = { 0x0303: 1, 0x0307: 3, 0x030a: 4, 0x030b: 3 }[mid];
    if (!fno) continue;
    try {
      S.each(body, (n, v) => {
        if (n !== fno || typeof v === "number") return;
        const f = S.frame(v);
        let id = null, game = 0, round = 0;
        S.each(v, (m, w) => { if (m === 8) game = w; else if (m === 9) round = w; });
        id = `${game}:${round}`;
        if (!rallies.includes(id)) rallies.push(id);
        for (const p of f.court) {
          const c = card(slot.get(p) || 0); on.add(c); if (!(c in entered)) entered[c] = rallies.indexOf(id) + 1;
          for (const part of (lu.open && lu.open.get(p)) || []) able.add(`c${c}:${part}`);
        }
        for (const e of f.ev) { const k = S.keyOf(e.id, e.buff); if (!k) continue; keys.add(k.k); if (!(k.k in first)) first[k.k] = rallies.indexOf(id) + 1; }
      });
    } catch (e) { /* unlesbarer Frame */ }
  }
  return { id: lu.id, pvp: lu.pvp, on: [...on], able: [...able], keys: [...keys], first, entered };
}

// rate = höchstens so viele Bytes je Sekunde lesen (0 = ohne Bremse), für einen PC, auf dem gerade anderes läuft
async function read(file, matches, rate = 0) {
  let cur = null, lu = null, bytes = 0, lines = 0;
  const start = Date.now();
  const flush = () => { if (cur && lu) matches.push(match(cur, lu)); cur = null; lu = null; };   // id = Aufstellungs-Paket, gegen Kopien derselben Aufnahme
  let input = fs.createReadStream(file);
  if (file.endsWith(".gz")) input = input.pipe(zlib.createGunzip());
  input.setEncoding("utf8");
  for await (const line of readline.createInterface({ input, crlfDelay: Infinity })) {
    bytes += line.length + 1;
    if (rate && ++lines % 100 === 0) { const wait = bytes / rate * 1000 - (Date.now() - start); if (wait > 0) await new Promise((r) => setTimeout(r, wait)); }
    let o; try { o = JSON.parse(line); } catch (e) { continue; }
    if (o.d !== "G") continue;
    const mid = typeof o.mid === "number" ? o.mid : parseInt(o.mid, 16);
    if (!(mid >= 0x0300 && mid <= 0x03ff)) continue;
    let body; try { body = bodyOf(o); } catch (e) { continue; }
    if (mid === 0x0302) {
      let l = null; try { l = S.lineup(body); } catch (e) { l = null; }
      if (l && l.home.slots.length) { flush(); cur = []; lu = l; lu.id = crypto.createHash("sha256").update(body).digest("hex").slice(0, 16); try { lu.open = opened(body); } catch (e) { lu.open = null; } }
      continue;
    }
    if (cur) cur.push({ mid, body });
  }
  flush();
}

async function main(argv) {
  const out = argv.indexOf("--out") >= 0 ? argv.splice(argv.indexOf("--out"), 2)[1] : path.join(__dirname, "cc.json");
  const matches = [];
  for (const f of argv) await read(f, matches);
  const r = classify(matches);
  const n = (pvp) => matches.filter((m) => m.pvp === pvp).length;
  fs.writeFileSync(out, JSON.stringify({ matches: matches.length, friend: n(FRIEND), cc: n(CC), ...r }, null, 1) + "\n");
  console.log(`${matches.length} Matches (${n(FRIEND)} Freundschaftsspiele, ${n(CC)} Club Contest): ${r.only.length} nur Club Contest, ${r.unclear.length} unklar -> ${out}`);
}

module.exports = { classify, read, opened, SHORT, ENOUGH };
if (require.main === module) main(process.argv.slice(2));
