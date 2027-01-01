// Künstliches Match im Format der anonymisierten Uploads (für Tests von scan.cjs, dem Hub-Dienst und dem Bot).
// Keine echten Mitschnitte im Repo: die Seite ist öffentlich.
"use strict";
const zlib = require("node:zlib");
const vi = (n) => { const o = []; while (n > 127) { o.push((n % 128) | 128); n = Math.floor(n / 128); } o.push(n); return Buffer.from(o); };
const V = (num, n) => Buffer.concat([vi(num * 8), vi(n)]);
const B = (num, buf) => Buffer.concat([vi(num * 8 + 2), vi(buf.length), buf]);
const cat = (...a) => Buffer.concat(a.flat());
const player = (card, reso = 0, mem = 0) => cat(B(1, cat(V(3, card), V(4, 80), V(11, reso))), mem ? B(7, V(2, mem)) : []);
const team = (cards, bonds = []) => B(5, cat(cards.map((c) => B(2, Array.isArray(c) ? player(...c) : player(c))), bonds.map((b) => V(7, b))));
// home/away = je bis zu 13 Karten (0-6 Feld mit Libero, 7-12 Bank); Karte als Zahl oder [Karte, Resonanz, Memory]
// bonds/awayBonds = fetter_id_levels (Bond * 100 + Stufe); replay = Wiederholung
const create = (pvp, home, away, { bonds, awayBonds, replay } = {}) =>
  B(2, cat(B(1, V(1, pvp)), B(2, team(home, bonds)), B(3, team(away, awayBonds)), replay ? V(12, 1) : []));
// court = player_ids auf dem Feld; cast/buffs/failed/cd = IDs; hits = player_ids, die den Ball spielen (Ballkontakte:
// ohne sie gilt ein Match als übersprungen und Bank-Belege zählen nicht).
// Wer es auslöst oder wen es trifft: cast als [id, player_id], buffs als [id, player_id] oder [id, "T", team] (Team-Buff,
// team 0 = Heim, 1 = Gast). Ohne Angabe ist es Spieler 0 (Heim), wie in echten Paketen, in denen die 0 weggelassen wird.
const who = (x) => (Array.isArray(x) ? x : [x, 0]);
const castOf = (x) => { const [id, p] = who(x); return B(2, cat(V(1, id), p ? V(2, p) : [])); };
const buffOf = (x) => { const [id, p, t, n] = who(x); return B(1, cat(p === "T" ? B(1, cat(V(1, 1), t ? V(2, t) : [])) : p ? B(1, V(2, p)) : [], V(2, id), n ? V(3, n) : [])); };
// ready/expired = Ultimate wird bereit / verfällt, ohne Einsatz
// Für "bleibt der Effekt nach dem Wechsel?": round = Ballwechsel (Satz 1), idx = frame_index, setup = player_ids auf dem Feld
// beim Aufstellungsbild (alle anderen tragen clear_curve), subs = [[raus, rein]], Buffs mit Zähler als [id, player_id, 0, n]
// score = [Heim, Gast] (Stand im Paket, für den angehaltenen Timer)
const frame = ({ score, court = [], cast = [], buffs = [], failed = [], cd = [], hits = [], spikes = [], ready = [], expired = [], round, idx, setup, subs = [] }) => cat(
  idx ? V(1, idx) : [], round ? cat(V(8, 1), V(9, round)) : [], score ? B(6, B(3, cat(V(1, score[0]), V(2, score[1])))) : [],
  setup ? Array.from({ length: 26 }, (_, p) => B(3, cat(V(1, p), setup.includes(p) ? [] : V(7, 1)))) : [],
  subs.length ? B(4, B(2, cat(subs.map(([off, on]) => cat(V(1, on), V(2, off)))))) : [],
  court.map((p) => B(3, V(1, p))),
  hits.length ? B(5, cat(hits.map((p) => B(6, V(1, p))))) : [],
  spikes.map((p) => B(5, B(6, cat(V(1, p), V(8, 1))))),       // Angriffe (formula_type 1) eines Spielers
  cast.length || failed.length || cd.length || ready.length || expired.length ? B(11, cat(ready.map((id) => B(1, V(1, id))), expired.map((id) => B(5, V(1, id))), cast.map(castOf), failed.map((id) => B(3, V(1, id))), cd.map((id) => B(9, V(1, id))))) : [],
  buffs.length ? B(12, cat(buffs.map(buffOf))) : []);
const line = (mid, body, d = "G") => JSON.stringify({ t: 0, d, mid, flags: 0, body: Buffer.concat([Buffer.from([0]), body]).toString("base64") });
// rallies = [[frame, …], …]
function match({ kind = "cc", pvp = 9, home, away, rallies, ...extra }) {
  const L = [JSON.stringify({ hfhsim: 1, kind, ver: "9.9.9", n: rallies.length + 1 }), line(0x0302, create(pvp, home, away, extra))];
  for (const r of rallies) L.push(line(0x0303, cat(r.map((f) => B(1, frame(f))))));
  return L.join("\n") + "\n";
}
const gz = (text) => zlib.gzipSync(Buffer.from(text));
module.exports = { match, gz, create, frame, line };
