// Prüfer für Mitschnitte der Aktion "Help improve the simulator" (17.12.2026, Emders Auftrag "Belohnungen für Mitschnitt-Tests").
// Liest eine vom HFH Client anonymisierte Match-Datei (.jsonl, siehe functions/api/client/simdata.js) und sagt,
// welche Mechaniken in diesem Match WIRKLICH ausgelöst wurden: Skills S1-S4, Resonanz R2/R4, Bonds, Memories,
// und ob ein Effekt von der Bank kam (die Karte stand bis dahin nie auf dem Feld).
//
// Gleiche Regel wie tools/herkunft/capscan2.py: nur Frame-Daten zählen (gewirkte Skills, Buffs, Treffer), nicht die
// Aufstellung und nicht die Abklingzeiten-Liste. Fehlgeschlagene Skills (failed_skill_infos) zählen nicht.
// Feldnummern aus haikyuu.proto (FrameData, PVPRoomInfo). Unbekannte Felder werden übersprungen.
//
// Benutzt vom Discord-Bot (holt die Datei mit tools/tests-holen.cjs) und von tools/tests/test.mjs.
"use strict";
const zlib = require("node:zlib");

// ---------- Protobuf lesen (nur was gebraucht wird) ----------
function varint(b, i) {
  let n = 0, mul = 1;
  for (;;) {
    if (i >= b.length) throw new Error("varint");
    const x = b[i++];
    n += (x & 0x7f) * mul; mul *= 128;
    if (x < 0x80) return [n, i];
    if (mul > 2 ** 70) throw new Error("varint");
  }
}
// ruft f(nummer, wert) je Feld: wert = Zahl (Varint) oder Buffer (Länge), 32/64-Bit-Festwerte werden übersprungen
function each(b, f) {
  let i = 0;
  while (i < b.length) {
    let key; [key, i] = varint(b, i);
    const num = Math.floor(key / 8), wt = key & 7;
    if (wt === 0) { let v; [v, i] = varint(b, i); f(num, v); }
    else if (wt === 2) { let ln; [ln, i] = varint(b, i); if (i + ln > b.length) throw new Error("len"); f(num, b.subarray(i, i + ln)); i += ln; }
    else if (wt === 1) i += 8;
    else if (wt === 5) i += 4;
    else throw new Error("wire " + wt);
  }
}
// wiederholtes int32: gepackt (Buffer) oder einzeln (Zahl)
function ints(v, out) {
  if (typeof v === "number") { out.push(v); return; }
  let i = 0; while (i < v.length) { let n; [n, i] = varint(v, i); out.push(n); }
}
const sub = (b, want) => { let r = null; each(b, (n, v) => { if (n === want && typeof v !== "number" && r === null) r = v; }); return r; };
const num = (b, want) => { let r = 0; each(b, (n, v) => { if (n === want && typeof v === "number") r = v; }); return r; };

// ---------- Aufstellung aus PVPCreateS2C ----------
// PVPCreateS2C.info(2) = PVPRoomInfo {room_args 1 {pvp_type 1}, home 2, away 3}; PVPTeamInfo.formation(5) =
// PVPTeamFormation {players 2 (13 Plätze: 0-6 Feld mit Libero, 7-12 Bank), fetter_id_levels 7};
// PlayerCardInfo {info 1 = PlayerCard {conf_id 3, level 4, star 6, skill_resonance_unlock_level 11}, recalling_entity 7 {conf_id 2}}
function team(b) {
  const out = { slots: [], bonds: [] };
  const form = b && sub(b, 5);
  if (!form) return out;
  each(form, (n, v) => {
    if (n === 2 && typeof v !== "number") {
      const card = sub(v, 1), mem = sub(v, 7);
      out.slots.push({ card: card ? num(card, 3) : 0, reso: card ? num(card, 11) : 0, mem: mem ? num(mem, 2) : 0 });
    } else if (n === 7) ints(v, out.bonds);
  });
  return out;
}
function lineup(body) {
  const info = sub(body, 2);
  if (!info) return null;
  const args = sub(info, 1);
  return { pvp: args ? num(args, 1) : 0, home: team(sub(info, 2)), away: team(sub(info, 3)) };
}

// ---------- ein Frame ----------
// liefert {court:[player_id], ids:[Skill-/Buff-ID], bonds:[aktive Bond-IDs]}
function frame(b) {
  const court = [], ids = [], bonds = [];
  each(b, (n, v) => {
    if (typeof v === "number") return;
    if (n === 3) court.push(num(v, 1));                                   // player_data.player_id
    else if (n === 4) each(v, (m, w) => {                                 // team_data
      if (m === 7) ints(w, bonds);                                        //   trammel_ids (nur zur Anzeige, zählt nicht als Beleg)
      else if (m === 8 && typeof w !== "number") ids.push(num(w, 3));     //   morale_skill.skill_id
    });
    else if (n === 5) each(v, (m, w) => { if ((m === 5 || m === 6) && typeof w !== "number") ids.push(num(w, 4)); }); // round_data.action_data/hit_data.skill_id
    else if (n === 10) each(v, (m, w) => { if (m === 1 && typeof w !== "number") ids.push(num(w, 4)); });             // property_data.changed_property.buff_id
    else if (n === 11) each(v, (m, w) => { if (m !== 3 && m !== 9 && typeof w !== "number") ids.push(num(w, 1)); });  // skill_data.*.skill_id (ohne failed, ohne record_cd)
    else if (n === 12) each(v, (m, w) => { if (m === 1 && typeof w !== "number") ids.push(num(w, 2)); });             // buff_data.changed_buffs.buff_id
    else if (n === 15) ids.push(num(v, 2));                               // buff_modified_data.buff_id
  });
  return { court, ids: ids.filter((x) => x > 1000000), bonds };
}
// Nachricht -> Feldnummer der Frames (S2C)
const FRAMES = { 0x0303: 1, 0x0307: 3, 0x030a: 4, 0x030b: 3 };
const CREATE = 0x0302;

// ---------- ID -> Schlüssel der Testliste ----------
// 8 Stellen: Karte(4) + Teil (1-4 = S1-S4, 52/54 = R2/R4); 9 Stellen mit 1 vorn: Bond(4); 9 Stellen mit 2 vorn: Memory(6)
function keyOf(id) {
  const s = String(id);
  if (s.length === 8) {
    const d = s[4], p = d >= "1" && d <= "4" ? "S" + d : d === "5" && (s[5] === "2" || s[5] === "4") ? "R" + s[5] : "";
    return p ? { k: `c${s.slice(0, 4)}:${p}`, card: +s.slice(0, 4) } : null;
  }
  if (s.length === 9 && s[0] === "1") return { k: "b" + s.slice(1, 5) };
  if (s.length === 9 && s[0] === "2") return { k: "m" + s.slice(0, 6) };
  return null;
}

// ---------- ganze Datei ----------
function bodyOf(line) {
  let b = Buffer.from(line.body || "", "base64");
  if (b[0] === 0x1f && b[1] === 0x8b) b = zlib.gunzipSync(b);
  return b.subarray(1); // führendes Statusbyte
}
// text = Inhalt der .jsonl (erste Zeile {hfhsim:1, kind, ver, n}). Ergebnis:
//   {ok, kind, ver, pvp, cards:[{card, reso, side, bench}], keys:[…], bench:[…], frames, error?}
// keys = Schlüssel wie in client/tests/list.json ("c5205:S3", "b1001", "m210005", "c5506:S3:bench")
function scanText(text) {
  const lines = String(text).split("\n").filter(Boolean);
  let head;
  try { head = JSON.parse(lines[0]); } catch (e) { return { ok: false, error: "head" }; }
  if (!head || head.hfhsim !== 1) return { ok: false, error: "head" };
  let lu = null, frames = 0, bad = 0;
  const slotCard = new Map();          // player_id -> Karte
  const everOn = new Set();            // player_ids, die schon einmal auf dem Feld standen
  const keys = new Set(), bench = new Set(), tram = new Set();
  for (let i = 1; i < lines.length; i++) {
    let o; try { o = JSON.parse(lines[i]); } catch (e) { bad++; continue; }
    if (o.d !== "G") continue;
    const mid = typeof o.mid === "number" ? o.mid : parseInt(o.mid, 16);
    try {
      if (mid === CREATE && !lu) {
        lu = lineup(bodyOf(o));
        if (lu) { lu.home.slots.forEach((s, j) => slotCard.set(j, s.card)); lu.away.slots.forEach((s, j) => slotCard.set(13 + j, s.card)); }
        continue;
      }
      const fno = FRAMES[mid];
      if (!fno || !lu) continue;
      each(bodyOf(o), (n, v) => {
        if (n !== fno || typeof v === "number") return;
        const f = frame(v); frames++;
        for (const p of f.court) everOn.add(p);
        for (const b of f.bonds) if (b > 0) tram.add(b);
        for (const id of f.ids) {
          const key = keyOf(id);
          if (!key) continue;
          keys.add(key.k);
          if (key.card && everOn.size) {
            const slots = [...slotCard].filter(([, c]) => c === key.card).map(([p]) => p);
            // von der Bank: die Karte ist im Match, aber keiner ihrer Plätze stand bisher auf dem Feld
            if (slots.length && !slots.some((p) => everOn.has(p))) bench.add(key.k + ":bench");
          }
        }
      });
    } catch (e) { bad++; }
  }
  if (!lu) return { ok: false, error: "no_lineup", kind: head.kind };
  const cards = [];
  for (const [side, t, off] of [["home", lu.home, 0], ["away", lu.away, 13]]) t.slots.forEach((s, j) => { if (s.card) cards.push({ card: s.card, reso: s.reso, mem: s.mem, side, bench: j >= 7, on: everOn.has(off + j) }); });
  return { ok: true, kind: head.kind, ver: head.ver || "", pvp: lu.pvp, cards, keys: [...keys, ...bench].sort(), trammel: [...tram].sort(), frames, bad };
}
function scanGzip(buf) {
  let raw;
  try { raw = zlib.gunzipSync(buf, { maxOutputLength: 60e6 }); } catch (e) { return { ok: false, error: "gzip" }; }
  return scanText(raw.toString("utf8"));
}

module.exports = { scanText, scanGzip, keyOf, frame, lineup, each, varint };
