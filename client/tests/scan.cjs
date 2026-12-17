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
// liefert {court:[player_id], ids:[Skill-IDs], bids:[Buff-IDs], ev:[{id, buff, side}], bonds:[aktive Bond-IDs], hits: Anzahl Ballkontakte}
// Skill- und Buff-Nummern sind getrennte Nummernkreise (Skill 11091111 gehört zu Oikawas Skill 2, Buff 11091111 zu Skill 1).
// ev nennt je Ereignis die Seite, auf der es wirkt (0 = Heim, 1 = Gast): Spieler 0-12 sind Heim, 13-25 Gast; ein Team-Buff
// trägt die Team-Nummer (TeamMember entity_type 1, entity_id 0/1). Daran hängt, ob ein Bank-Beleg zählt (siehe scanText).
function frame(b) {
  const court = [], ev = [], bonds = [];
  let hits = 0;
  const sideOf = (p) => (p >= 13 ? 1 : 0);
  const member = (t) => (t ? (num(t, 1) === 0 ? sideOf(num(t, 2)) : num(t, 2) ? 1 : 0) : 0);   // TeamMember {entity_type 1, entity_id 2}
  each(b, (n, v) => {
    if (typeof v === "number") return;
    if (n === 3) court.push(num(v, 1));                                   // player_data.player_id
    else if (n === 4) each(v, (m, w) => {                                 // team_data {team 1, …}
      if (m === 7) ints(w, bonds);                                        //   trammel_ids (nur zur Anzeige, zählt nicht als Beleg)
      else if (m === 8 && typeof w !== "number") ev.push({ id: num(w, 3), buff: false, side: num(v, 1) ? 1 : 0 });   //   morale_skill.skill_id
    });
    else if (n === 5) each(v, (m, w) => {                                 // round_data.action_data/hit_data (HitBallData)
      if ((m !== 5 && m !== 6) || typeof w === "number") return;
      ev.push({ id: num(w, 4), buff: false, side: sideOf(num(w, 1)) });   //   skill_id
      court.push(num(w, 1)); hits++;                                      //   hit_player: wer den Ball spielt, steht auf dem Feld
    });
    else if (n === 10) each(v, (m, w) => { if (m === 1 && typeof w !== "number") ev.push({ id: num(w, 4), buff: true, side: sideOf(num(w, 1)) }); });            // property_data.changed_property {player_id 1, buff_id 4}
    else if (n === 11) each(v, (m, w) => { if (m !== 3 && m !== 9 && typeof w !== "number") ev.push({ id: num(w, 1), buff: false, side: sideOf(num(w, 2)) }); });  // skill_data.* {skill_id 1, player_id 2} (ohne failed, ohne record_cd)
    else if (n === 12) each(v, (m, w) => { if (m === 1 && typeof w !== "number") ev.push({ id: num(w, 2), buff: true, side: member(sub(w, 1)) }); });            // buff_data.changed_buffs {target 1, buff_id 2}
    else if (n === 15) ev.push({ id: num(v, 2), buff: true, side: member(sub(v, 1)) });                                                                          // buff_modified_data {team_member 1, buff_id 2}
  });
  const big = (e) => e.id > 1000000, live = ev.filter(big);
  return { court, ids: live.filter((e) => !e.buff).map((e) => e.id), bids: live.filter((e) => e.buff).map((e) => e.id), ev: live, bonds, hits };
}
// Nachricht -> Feldnummer der Frames (S2C)
const FRAMES = { 0x0303: 1, 0x0307: 3, 0x030a: 4, 0x030b: 3 };
const CREATE = 0x0302;
const WATCHED = 10;   // so viele Ballkontakte muss ein Match zeigen, damit ein Bank-Beleg zählt

// ---------- ID -> Schlüssel der Testliste ----------
// Muster: 8 Stellen = Karte(4) + Teil (1-4 = S1-S4, 52/54 = R2/R4); 9 Stellen mit 1 vorn: Bond(4); 9 Stellen mit 2 vorn: Memory(6).
// Das Muster stimmt nicht bei jeder Karte (Korai SP: Resonanz auf 57016/57017/57018, Tsukishima SP: 52/54 vertauscht,
// Oikawa: Skill 11091111 gehört zu Skill 2). IDMAP nennt deshalb die Abweichungen laut Spieltabellen, getrennt nach
// Skill-Nummern (s) und Buff-Nummern (b); "" = mehrere Teile verteilen die Nummer, also kein eindeutiger Beleg.
// Erzeugt mit tools/tests/basis/idmap.py (auf dem PC, braucht die Spieltabellen), Kopie in tools/tests/idmap.json. Nicht von Hand ändern.
/* IDMAP-ANFANG */
const IDMAP = {"s":{"11031111":"S2","11032111":"S1","11032211":"S1","11032212":"S1","11091111":"S2","11091112":"S2","11091113":"S2","15271111":"S2","15272121":"S1","15571111":"S2","15571121":"S2","15572111":"S1","17052111":"S4","17052121":"S4","17054111":"S2","17054121":"S2","22011101":"S2","22011111":"S2","22012101":"S3","22012201":"S3","22013101":"S1","22013111":"S1","22013121":"S1","22013131":"S1","22013141":"S1","22052101":"S3","22053101":"S2","22074101":"S2","22074201":"S2","22074301":"S2","32021111":"S2","32022111":"S1","52055411":"R2","53015211":"R4","53015411":"R2","53015421":"R2","53025211":"R4","53025241":"R4","53025251":"R4","53025411":"R2","53025431":"R2","57015111":"S4","57015121":"S4","57016111":"R2","57016112":"R2","57017111":"R2","57017121":"R2","57017122":"R2","57017123":"R2","57017124":"R2","57018111":"R4","57018112":"R4","57018113":"R4","57018121":"R4","57018131":"R4"},"b":{"11031111":"S2","11031112":"S2","11031113":"S2","11032111":"S1","11032112":"S1","11032113":"S1","11090000":"S3","11090001":"S3","15271111":"S2","15271112":"S2","15271113":"S2","15272121":"S1","15272122":"S1","15272123":"S1","15571111":"S2","15571112":"S2","15571113":"S2","15571121":"S2","15571122":"S2","15571123":"S2","15572111":"S1","15572112":"S1","15572113":"S1","17052111":"S4","17052112":"S4","17052113":"S4","17052114":"S4","17052115":"S4","17054111":"S2","17054112":"S2","17054113":"S2","17054116":"S2","17054121":"S2","17054122":"S2","17054123":"S2","17054126":"S2","17054127":"S2","17054128":"S2","22011101":"S2","22011102":"S2","22011103":"S2","22012101":"S3","22012102":"S3","22012103":"S3","22012201":"S3","22013100":"S1","22013101":"S1","22052101":"S3","22052102":"S3","22053101":"S2","22053102":"S2","22074101":"S2","22074102":"S2","22074103":"S2","32021111":"S2","32021112":"S2","32021113":"S2","32021121":"S2","32021122":"S2","32021123":"S2","32021141":"S2","32021142":"S2","32021143":"S2","32022111":"S1","32022112":"S1","32022113":"S1","50043311":"R4","50044311":"S1","50045221":"R4","52011151":"","52011181":"","52022171":"S1","52025514":"R4","52035431":"R2","52055411":"R2","52055422":"R2","53015211":"R4","53015411":"R2","53015412":"R2","53015421":"R2","53015422":"R2","53025211":"R4","53025221":"R4","53025231":"R4","53025241":"R4","53025251":"R4","53025411":"R2","53025431":"R2","53025432":"R2","57015111":"S4","57015121":"S4","57016111":"R2","57017111":"R2","57017121":"R2","57017122":"R2","57017123":"R2","57017124":"R2","57018111":"R4","57018121":"R4","57018131":"R4","58021121":"S3","59023121":"R2","60011111":"R2","60011112":"R2","60021111":"R2"}};
/* IDMAP-ENDE */
function keyOf(id, buff) {
  const s = String(id);
  if (s.length === 8) {
    const fix = (buff ? IDMAP.b : IDMAP.s)[s];
    if (fix === "") return null;
    const d = s[4], p = fix || (d >= "1" && d <= "4" ? "S" + d : d === "5" && (s[5] === "2" || s[5] === "4") ? "R" + s[5] : "");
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
  let lu = null, frames = 0, bad = 0, hits = 0;
  const slotCard = new Map();          // player_id -> Karte
  const everOn = new Set();            // player_ids, die schon einmal auf dem Feld standen
  const keys = new Set(), tram = new Set();
  const cand = new Map();              // möglicher Bank-Beleg -> Karte; entschieden wird erst am Ende des Matches
  const npc = [false, false];          // Seite ist ein Computer-Team (Karten-Nummern 50000 + Karte)
  // alle Plätze einer Karte, auf beiden Seiten, auch als Computer-Fassung (gleiche Skill- und Buff-Nummern)
  const copies = (card) => [...slotCard].filter(([, c]) => c === card || c === 50000 + card).map(([p]) => p);
  for (let i = 1; i < lines.length; i++) {
    let o; try { o = JSON.parse(lines[i]); } catch (e) { bad++; continue; }
    if (o.d !== "G") continue;
    const mid = typeof o.mid === "number" ? o.mid : parseInt(o.mid, 16);
    try {
      if (mid === CREATE && !lu) {
        lu = lineup(bodyOf(o));
        if (lu) {
          lu.home.slots.forEach((s, j) => slotCard.set(j, s.card)); lu.away.slots.forEach((s, j) => slotCard.set(13 + j, s.card));
          npc[0] = lu.home.slots.some((s) => s.card >= 50000); npc[1] = lu.away.slots.some((s) => s.card >= 50000);
        }
        continue;
      }
      const fno = FRAMES[mid];
      if (!fno || !lu) continue;
      each(bodyOf(o), (n, v) => {
        if (n !== fno || typeof v === "number") return;
        const f = frame(v); frames++; hits += f.hits;
        for (const p of f.court) everOn.add(p);
        for (const b of f.bonds) if (b > 0) tram.add(b);
        for (const e of f.ev) {
          const key = keyOf(e.id, e.buff);
          if (!key) continue;
          keys.add(key.k);
          if (!key.card) continue;
          // von der Bank: die Karte sitzt bei einem Spieler, und jeder ihrer Plätze (auch beim Gegner) ist ein Bankplatz (7-12 je
          // Seite). Ein Libero oder Startspieler, der noch nicht im Bild war, ist KEINE Bank (17.12.: 164 Fehltreffer in Emders
          // Mitschnitten). Die Computer-Fassung allein (50000 + Karte) belegt nichts: sie zählt nur als Gegenbeweis (unten).
          const slots = [...slotCard].filter(([, c]) => c === key.card).map(([p]) => p);
          if (!slots.length || !slots.every((p) => p % 13 >= 7)) continue;
          // Das Ereignis muss zur Bank-Karte gehören können: es wirkt auf der Seite, auf der sie sitzt. Auf der anderen Seite
          // zählt nur ein Buff (Schwächung des Gegners), und nur gegen echte Spieler: Computer-Gegner benutzen auch Skills
          // fremder Karten (17.12.: Tanaka-Skill 11054121 beim Computer-Gegner, während Tanaka auf Emders Bank saß).
          const own = slots.some((p) => (p >= 13 ? 1 : 0) === e.side);
          if (own || (e.buff && !npc[e.side])) cand.set(key.k + ":bench", key.card);
        }
      });
    } catch (e) { bad++; }
  }
  if (!lu) return { ok: false, error: "no_lineup", kind: head.kind };
  // Ein Bank-Beleg zählt nur, wenn die Karte im GANZEN Match nie auf dem Feld stand, auch nicht später eingewechselt:
  // manche Effekte kommen einen Frame, bevor der eingewechselte Spieler im Bild ist (17.12.: 3 solche Fehltreffer), und
  // steht dieselbe Karte beim Gegner auf dem Feld, kommen ihre Effekte von dort (17.12.: 24 Fehltreffer durch Computer-Gegner).
  const bench = new Set();
  for (const [k, card] of cand) if (!copies(card).some((p) => everOn.has(p))) bench.add(k);
  const cards = [];
  for (const [side, t, off] of [["home", lu.home, 0], ["away", lu.away, 13]]) t.slots.forEach((s, j) => { if (s.card) cards.push({ card: s.card, reso: s.reso, mem: s.mem, side, bench: j >= 7, on: everOn.has(off + j) }); });
  // Abgebrochene oder übersprungene Matches mit kaum Ballkontakten sagen zu wenig darüber, wer auf dem Feld stand.
  // Bank-Belege zählen deshalb nur in Matches mit mindestens WATCHED Ballkontakten (in Emders 306 Matches fallen 5 heraus).
  const watched = hits >= WATCHED;
  return { ok: true, kind: head.kind, ver: head.ver || "", pvp: lu.pvp, cards, keys: [...keys, ...(watched ? bench : [])].sort(), trammel: [...tram].sort(), frames, bad, hits, watched,
    benchSkipped: watched ? 0 : bench.size };
}
function scanGzip(buf) {
  let raw;
  try { raw = zlib.gunzipSync(buf, { maxOutputLength: 60e6 }); } catch (e) { return { ok: false, error: "gzip" }; }
  return scanText(raw.toString("utf8"));
}

module.exports = { scanText, scanGzip, keyOf, frame, lineup, each, varint };
