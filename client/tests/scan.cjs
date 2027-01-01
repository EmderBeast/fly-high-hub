// Prüfer für Mitschnitte der Aktion "Help improve the simulator" (17.12.2026, Emders Auftrag "Belohnungen für Mitschnitt-Tests").
// Liest eine vom HFH Client anonymisierte Match-Datei (.jsonl, siehe functions/api/client/simdata.js) und sagt,
// welche Mechaniken in diesem Match WIRKLICH ausgelöst wurden: Skills S1-S4, Resonanz R2/R4, Bonds, Memories,
// und ob ein Effekt von der Bank kam (die Karte stand bis dahin nie auf dem Feld).
//
// Gleiche Regel wie tools/herkunft/capscan2.py: nur Frame-Daten zählen (gewirkte Skills, Buffs, Treffer), nicht die
// Aufstellung und nicht die Abklingzeiten-Liste. Fehlgeschlagene Skills (failed_skill_infos) zählen nicht.
// Ein Ultimate, das nur bereit wird oder verfällt, zählt auch nicht (19.12.2026): erst der Einsatz oder sein Effekt.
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
// fetter_id_levels -> vierstellige Bond-Nummer wie in der Testliste
const bondOf = (b) => String(b).slice(0, 4);
function lineup(body) {
  const info = sub(body, 2);
  if (!info) return null;
  const args = sub(info, 1);
  return { replay: num(info, 12) > 0, time: num(info, 14), pvp: args ? num(args, 1) : 0, home: team(sub(info, 2)), away: team(sub(info, 3)) };
}

// ---------- ein Frame ----------
// skill_data-Listen, die keinen Einsatz zeigen: 1 ultimate_skills (bereit), 3 failed_skill_infos, 5 deactived_ultimate_skills
// (verfallen), 9 record_cd_info_skills (Abklingzeiten)
const NOT_USED = new Set([1, 3, 5, 9]);
// liefert {court:[player_id], ids:[Skill-IDs], bids:[Buff-IDs], ev:[{id, buff, side}], bonds:[aktive Bond-IDs], hits: Anzahl Ballkontakte}
// Skill- und Buff-Nummern sind getrennte Nummernkreise (Skill 11091111 gehört zu Oikawas Skill 2, Buff 11091111 zu Skill 1).
// ev nennt je Ereignis die Seite, auf der es wirkt (0 = Heim, 1 = Gast): Spieler 0-12 sind Heim, 13-25 Gast; ein Team-Buff
// trägt die Team-Nummer (TeamMember entity_type 1, entity_id 0/1). Daran hängt, ob ein Bank-Beleg zählt (siehe scanText).
function frame(b) {
  const court = [], ev = [], bonds = [], pd = [], spikes = [];
  let hits = 0;
  const sideOf = (p) => (p >= 13 ? 1 : 0);
  const member = (t) => (t ? (num(t, 1) === 0 ? sideOf(num(t, 2)) : num(t, 2) ? 1 : 0) : 0);   // TeamMember {entity_type 1, entity_id 2}
  each(b, (n, v) => {
    if (typeof v === "number") return;
    if (n === 3) { court.push(num(v, 1)); pd.push(num(v, 1)); }          // player_data.player_id (pd: nur wer im Bild steht)
    else if (n === 4) each(v, (m, w) => {                                 // team_data {team 1, …}
      if (m === 7) ints(w, bonds);                                        //   trammel_ids (nur zur Anzeige, zählt nicht als Beleg)
      else if (m === 8 && typeof w !== "number") ev.push({ id: num(w, 3), buff: false, side: num(v, 1) ? 1 : 0 });   //   morale_skill.skill_id
    });
    else if (n === 5) each(v, (m, w) => {                                 // round_data.action_data/hit_data (HitBallData)
      if ((m !== 5 && m !== 6) || typeof w === "number") return;
      if (m === 6 && num(w, 8) === SPIKE) spikes.push(num(w, 1));        //   hit_data.formula_type: ein Angriff dieses Spielers
      ev.push({ id: num(w, 4), buff: false, side: sideOf(num(w, 1)) });   //   skill_id
      court.push(num(w, 1)); hits++;                                      //   hit_player: wer den Ball spielt, steht auf dem Feld
    });
    else if (n === 10) each(v, (m, w) => { if (m === 1 && typeof w !== "number") ev.push({ id: num(w, 4), buff: true, side: sideOf(num(w, 1)) }); });            // property_data.changed_property {player_id 1, buff_id 4}
    else if (n === 11) each(v, (m, w) => { if (!NOT_USED.has(m) && typeof w !== "number") ev.push({ id: num(w, 1), buff: false, side: sideOf(num(w, 2)) }); });  // skill_data.* {skill_id 1, player_id 2} (ohne NOT_USED)
    else if (n === 12) each(v, (m, w) => { if (m === 1 && typeof w !== "number") ev.push({ id: num(w, 2), buff: true, side: member(sub(w, 1)) }); });            // buff_data.changed_buffs {target 1, buff_id 2}
    else if (n === 15) ev.push({ id: num(v, 2), buff: true, side: member(sub(v, 1)) });                                                                          // buff_modified_data {team_member 1, buff_id 2}
  });
  const big = (e) => e.id > 1000000, live = ev.filter(big);
  return { court, pd, spikes, ids: live.filter((e) => !e.buff).map((e) => e.id), bids: live.filter((e) => e.buff).map((e) => e.id), ev: live, bonds, hits };
}
// Nachricht -> Feldnummer der Frames (S2C)
const FRAMES = { 0x0303: 1, 0x0307: 3, 0x030a: 4, 0x030b: 3 };
const CREATE = 0x0302;
const SPIKE = 1;      // HitBallData.formula_type eines Angriffs (server/engine.py ATTR)
// Tests, die erst ab einer Zahl eigener Angriffe in EINEM Match etwas sagen (24.12.2026, Japan-Score: die Resonanz von Bokuto
// Schulfest stapelt je Angriff, gesehen sind höchstens 6). key "<Test>:long" = der Grundtest hat ausgelöst UND die Karte
// hat mindestens so oft angegriffen.
const LONG = { "c5505:R4": 7 };
const RESO = { R2: 6, R4: 10 };   // Resonanz-Summe, ab der die Stufe offen ist (nur die Karte mit ihr zählt, nicht eine Kopie ohne)
// Karte + Memory im [Team Morale Awakening] (24.12.2026): kommt der Zusatz der Memory auch dann? Zählt, wenn die Karte mit der
// Memory angreift (der Grund-Buff "on" erscheint an ihr), während ihr Team im Awakening ist (Buffs AWAKE). Ob der Zusatz-Buff
// kam, entscheidet der Prüfer (server/verify_tests.py COMBO, gleiche Regel).
const AWAKE = new Set([300, 321, 322, 330]);
const COMBO = { "c5505:M215201": { card: 5505, mem: 215201, on: /^21520113\d$/ } };
const WATCHED = 10;   // so viele Ballkontakte muss ein Match zeigen, damit ein Bank-Beleg zählt

// ---------- ID -> Schlüssel der Testliste ----------
// Muster: 8 Stellen = Karte(4) + Teil (1-4 = S1-S4, 52/54 = R2/R4); 9 Stellen mit 1 vorn: Bond(4); 9 Stellen mit 2 vorn: Memory(6).
// Das Muster stimmt nicht bei jeder Karte (Korai SP: Resonanz auf 57016/57017/57018, Tsukishima SP: 52/54 vertauscht,
// Oikawa: Skill 11091111 gehört zu Skill 2). IDMAP nennt deshalb die Abweichungen laut Spieltabellen, getrennt nach
// Skill-Nummern (s) und Buff-Nummern (b); "" = mehrere Teile verteilen die Nummer, also kein eindeutiger Beleg.
// bond: 9-stellige Nummern, deren Bond nicht in den Stellen 2 bis 5 steht (111215111 gehört zu 1215, nicht zu 1121).
// Erzeugt mit tools/tests/basis/idmap.py (auf dem PC, braucht die Spieltabellen), Kopie in tools/tests/idmap.json. Nicht von Hand ändern.
/* IDMAP-ANFANG */
const IDMAP = {"s":{"11031111":"S2","11032111":"S1","11032211":"S1","11032212":"S1","11091111":"S2","11091112":"S2","11091113":"S2","15271111":"S2","15272121":"S1","15571111":"S2","15571121":"S2","15572111":"S1","17052111":"S4","17052121":"S4","17054111":"S2","17054121":"S2","22011101":"S2","22011111":"S2","22012101":"S3","22012201":"S3","22013101":"S1","22013111":"S1","22013121":"S1","22013131":"S1","22013141":"S1","22052101":"S3","22053101":"S2","22074101":"S2","22074201":"S2","22074301":"S2","32021111":"S2","32022111":"S1","52055411":"R2","53015211":"R4","53015411":"R2","53015421":"R2","53025211":"R4","53025241":"R4","53025251":"R4","53025411":"R2","53025431":"R2","57015111":"S4","57015121":"S4","57016111":"R2","57016112":"R2","57017111":"R2","57017121":"R2","57017122":"R2","57017123":"R2","57017124":"R2","57018111":"R4","57018112":"R4","57018113":"R4","57018121":"R4","57018131":"R4"},"b":{"11031111":"S2","11031112":"S2","11031113":"S2","11032111":"S1","11032112":"S1","11032113":"S1","11090000":"S3","11090001":"S3","15271111":"S2","15271112":"S2","15271113":"S2","15272121":"S1","15272122":"S1","15272123":"S1","15571111":"S2","15571112":"S2","15571113":"S2","15571121":"S2","15571122":"S2","15571123":"S2","15572111":"S1","15572112":"S1","15572113":"S1","17052111":"S4","17052112":"S4","17052113":"S4","17052114":"S4","17052115":"S4","17054111":"S2","17054112":"S2","17054113":"S2","17054116":"S2","17054121":"S2","17054122":"S2","17054123":"S2","17054126":"S2","17054127":"S2","17054128":"S2","22011101":"S2","22011102":"S2","22011103":"S2","22012101":"S3","22012102":"S3","22012103":"S3","22012201":"S3","22013100":"S1","22013101":"S1","22052101":"S3","22052102":"S3","22053101":"S2","22053102":"S2","22074101":"S2","22074102":"S2","22074103":"S2","32021111":"S2","32021112":"S2","32021113":"S2","32021121":"S2","32021122":"S2","32021123":"S2","32021141":"S2","32021142":"S2","32021143":"S2","32022111":"S1","32022112":"S1","32022113":"S1","50043311":"R4","50044311":"S1","50045221":"R4","52011151":"","52011181":"","52022171":"S1","52025514":"R4","52035431":"R2","52055411":"R2","52055422":"R2","53015211":"R4","53015411":"R2","53015412":"R2","53015421":"R2","53015422":"R2","53025211":"R4","53025221":"R4","53025231":"R4","53025241":"R4","53025251":"R4","53025411":"R2","53025431":"R2","53025432":"R2","57015111":"S4","57015121":"S4","57016111":"R2","57017111":"R2","57017121":"R2","57017122":"R2","57017123":"R2","57017124":"R2","57018111":"R4","57018121":"R4","57018131":"R4","58021121":"S3","59023121":"R2","60011111":"R2","60011112":"R2","60021111":"R2"},"bond":{"111215111":"1215","111215112":"1215","111215113":"1215","111215114":"1215","111215115":"1215","111215116":"1215","111215121":"1215","111215122":"1215","111215131":"1215","111215151":"1215","111216111":"1216","111216112":"1216","111216113":"1216","111216114":"1216","111216115":"1216","111216121":"1216","111225111":"1225","111225112":"1225","111225113":"1225","111225114":"1225","111225115":"1225","111225131":"1225","111225211":"1225","111225212":"1225","111225213":"1225","111225214":"1225","111225215":"1225","111225231":"1225","111238111":"1238","111238112":"1238","111238113":"1238","111238114":"1238","111238115":"1238","111238121":"1238","111238122":"1238","111238123":"1238","111238124":"1238","111238125":"1238","111239111":"1239","111239112":"1239","111239113":"1239","111239114":"1239","111239115":"1239","111239121":"1239","111239131":"1239","111239132":"1239","111239141":"1239","111239142":"1239","111239151":"1239","111239152":"1239","111239161":"1239","124511111":"1259","124511112":"1259","124511113":"1259","124511131":"1259","124511132":"1259","124511133":"1259","124511134":"1259","124511135":"1259","124511141":"1259","124511151":"1259","124511161":"1259","124511162":"1259","124511163":"1259","124511164":"1259","124511165":"1259","124511171":"1259","124511172":"1259","124511173":"1259","124511174":"1259","124511175":"1259","124711111":"1263","124711121":"1263","124711131":"1263","124711132":"1263","124711133":"1263","124711134":"1263","124711135":"1263","124711141":"1263","124711151":"1263","124711161":"1263"}};
/* IDMAP-ENDE */
// Memory-Nummer der Aufstellung (recalling_entity.conf_id) -> Nummer in der Testliste (recalling.json: ID -> SkillId).
// Eine neue Memory, die hier noch fehlt, gilt als meine, wenn auch in meinem Team eine unbekannte Memory steckt.
const MEMORY = {"1":"220005","2":"230005","3":"220006","4":"230006","5":"250005","6":"210005","7":"240005","8":"250006","9":"240006","10":"240003","11":"210002","12":"250003","13":"230004","14":"230003","15":"210004","16":"220003","17":"220004","18":"240004","19":"221110","20":"221111","21":"241104","22":"211105","23":"251101","24":"211103","25":"231305","26":"221331","27":"241303","28":"221311","29":"231231","30":"211204","31":"251216","32":"221507","33":"211506","34":"231527","35":"251503","36":"231139","37":"210003","38":"220002","39":"230002","40":"240002","41":"250002","42":"250004","43":"210001","44":"220001","45":"230001","46":"240001","47":"250001","48":"210006","49":"251601","50":"221301","51":"231603","52":"211604","53":"221605","54":"211608","55":"231610","56":"241614","57":"221702","58":"211704","59":"231705","60":"251707","61":"241711","62":"212201","63":"231201","64":"212605","65":"222606","66":"232707","67":"252711","68":"212701","69":"212704","70":"242715","71":"222710","72":"212705","73":"225001","74":"235003","75":"231109","76":"245101","77":"235102","78":"215201","79":"235202","80":"225203","81":"212510","82":"242513","83":"225301","84":"225302","85":"255401","86":"235402","87":"235501","88":"215502","89":"255503","90":"215504","91":"225601","92":"235602","93":"255603","94":"215701","95":"225702","96":"235801","97":"225802","98":"215004","99":"215005","100":"225901","101":"235902","102":"245903","103":"225103","104":"215104","105":"255204","106":"235205","107":"215206","108":"245303","109":"215304","110":"225305","111":"215306","112":"226001","113":"256002","114":"215505","115":"255506","116":"245507","117":"226101","118":"226102","119":"212301"};
const MEMORY_KEYS = new Set(Object.values(MEMORY));
const hasMemory = (mem, k) => mem > 0 && (MEMORY[mem] ? MEMORY[mem] === k : !MEMORY_KEYS.has(k));
// Nummern im Nummernkreis eines Bonds, die den Bond NICHT belegen (24.12.2026): 112411131 ist die Team-Marke, die jede
// Blazing-Beach-Karte (5201-5206, ihr Skill 1) zu Beginn jedes Ballwechsels setzt, auch ohne den Bond 1241. Der Bond selbst
// zeigt sich nur in 112411111 (Moral am Ende des Ballwechsels) und 112411121-25 (Techniken beim Awakening).
const NOT_BOND = new Set(["112411131"]);
function keyOf(id, buff) {
  const s = String(id);
  if (s.length === 8) {
    const fix = (buff ? IDMAP.b : IDMAP.s)[s];
    if (fix === "") return null;
    const d = s[4], p = fix || (d >= "1" && d <= "4" ? "S" + d : d === "5" && (s[5] === "2" || s[5] === "4") ? "R" + s[5] : "");
    return p ? { k: `c${s.slice(0, 4)}:${p}`, card: +s.slice(0, 4) } : null;
  }
  if (s.length === 9 && s[0] === "1") return NOT_BOND.has(s) ? null : { k: "b" + (IDMAP.bond[s] || s.slice(1, 5)) };
  if (s.length === 9 && s[0] === "2") return { k: "m" + s.slice(0, 6) };
  return null;
}

// ---------- Bleibt ein Effekt, wenn sein Geber geht? (22.12.2026, Emders Auftrag: "ob Bonds noch bleiben nach den Subs") ----------
// Verfolgt wird jeder DAUERHAFTE Buff (hält den Satz oder hat kein eigenes Ende), den eine Karte bzw. ein Bond an jemand anderen
// gegeben hat, sobald die Karte / ein Bond-Partner das Feld verlässt. "<Schlüssel>:out" = ausgewechselt, ":lib" = Libero-Wechsel.
// Ein Match sagt etwas, wenn das Spiel den Buff beim Wechsel wegnimmt (count 0 vor der ersten Ballberührung) ODER ihn nicht
// wegnimmt, obwohl danach noch gespielt wird. Gleiche Regel wie server/after_sub.py (Prüfer). Liste aus den Spieltabellen:
// tools/tests/lasting.json, eingesetzt mit node tools/tests/lasting.cjs. Nicht von Hand ändern.
/* LASTING-ANFANG */
const LASTING = {"buffs":{"b1001":[110011121],"b1008":[110081111,110081112,110081113,110081114,110081115],"b1010":[110101111,110101112,110101113,110101114,110101115],"b1042":[110421121,110421122,110421123,110421124,110421125],"b1122":[111221131,111221132,111221133,111221134,111221135],"b1131":[111311121,111311122,111311123,111311124,111311125,111311141,111311161],"b1135":[111351161,111351162,111351163,111351164,111351165],"b1144":[111441111,111441112,111441113,111441114,111441115,111441131,111441132,111441133,111441134,111441135,111441136,111441137,111441138,111441139,111441140],"b1153":[111531121,111531122,111531123,111531124,111531125],"b1157":[111571141,111571142],"b1160":[111601111,111601112,111601113,111601114,111601115],"b1163":[111631111,111631112,111631113,111631114,111631115,111631121,111631122,111631123,111631124,111631125,111631131,111631132,111631133,111631134,111631135],"b1171":[111711116,111711117,111711118,111711119,111711120],"b1176":[111761131],"b1182":[111821116,111821117,111821121,111821122,111821123,111821124,111821125],"b1183":[111831111,111831141],"b1184":[111841121],"b1185":[111851121],"b1187":[111871111,111871131],"b1192":[111921111,111921112,111921113,111921114,111921115],"b1204":[112041121,112041131],"b1210":[112101131],"b1215":[111215111,111215112,111215113,111215114,111215115,111215121,111215122],"b1216":[111216111,111216112,111216113,111216114,111216115],"b1225":[111225111,111225112,111225113,111225114,111225115,111225131,111225211,111225212,111225213,111225214,111225215,111225231],"b1233":[112331141],"b1238":[111238111,111238112,111238113,111238114,111238115,111238121,111238122,111238123,111238124,111238125],"b1239":[111239121,111239131,111239141,111239151,111239161],"b1241":[112411111],"b1244":[112441111,112441112,112441113,112441114,112441115,112441121,112441122,112441123,112441124,112441125,112441131],"b1250":[112501111,112501112,112501113,112501114,112501115],"b1254":[112541121,112541122],"b1263":[124711141,124711151,124711161],"c1101:S1":[11011111,11011112,11011113],"c1101:S3":[11013111,11013112,11013113],"c1101:S4":[11014121,11014122,11015431,11015432],"c1104:S4":[11044121,11044122,11044123,11044124,11044125],"c1105:S4":[11054116,11054131],"c1105:R4":[11055411],"c1109:S3":[11090001,11093121,11093122,11093123],"c1109:R2":[11095251],"c1110:S1":[11101211,11101212,11101213],"c1111:S1":[11111111,11111112,11111113],"c1111:S2":[11112121,11112131],"c1111:S3":[11113216,11113217,11113218],"c1111:R2":[11115211,11115212],"c1139:S3":[11393136,11393137,11393138],"c1139:S4":[11395211,11395212],"c1201:S3":[12013111,12013112,12013113,12013115,12013116,12013117],"c1204:S3":[12043211,12043212,12043213],"c1231:S3":[12313121,12313122,12313123],"c1303:S2":[13032111,13032112,13032113],"c1305:S3":[13053121,13053122,13053123],"c1331:S1":[13311111,13311112,13311113],"c1503:S1":[15031121,15031122,15031123],"c1527:S3":[15273211,15273212,15273213],"c1603:S4":[16034121,16034122,16034123,16034124,16034125,16034131,16034132,16034133,16034134,16034135],"c1604:R2":[16045211,16045241],"c1610:R2":[16105212,16105213,16105214,16105215],"c1614:R2":[16145211],"c1702:S1":[17021121,17021122,17021123,17021141,17021142,17021143],"c1702:R4":[17025411,17025413],"c1704:S1":[17041131,17041132,17041133,17041134],"c1704:S3":[17045211,17045212],"c1705:R4":[17055412],"c1707:S3":[17073211,17073212,17073213,17073221,17073222,17073223],"c1707:R4":[17075411],"c1711:S4":[17115212,17115214],"c2201:R2":[22015200,22015201],"c2510:S3":[25105231],"c2510:R4":[25105411,25105412,25105413,25105421],"c2513:S1":[25131221],"c2513:S3":[25133141],"c2513:S4":[25134121,25134122,25134123,25134124,25134125],"c2605:R2":[26055213],"c2606:S1":[26061201,26061202,26061203],"c2606:S3":[26063101],"c2701:R4":[27015421],"c2704:R4":[27045411,27045421],"c2707:S3":[27073122],"c2710:S1":[27101211],"c2711:R4":[27115411,27115412],"c2715:R2":[27155221],"c2715:R4":[27155421],"c5003:S1":[50031210,50031211,50031212,50031213],"c5003:R2":[50035211,50035212,50035213],"c5003:R4":[50031211,50031212,50031213],"c5101:R4":[51015433],"c5102:S3":[51023121,51023122,51023123,51023131,51023132,51023133,51023141,51023142,51023143,51023151,51023152,51023153],"c5102:R2":[51025231],"c5102:R4":[51025412],"c5103:S1":[51031111,51031112,51031113],"c5103:S3":[51033131],"c5103:R2":[51035211,51035221,51035231],"c5103:R4":[51035412],"c5104:S1":[51041111,51041112,51041113],"c5104:S3":[51043122,51043123,51043124],"c5104:R2":[51045211],"c5104:R4":[51045411],"c5201:S1":[52011121,52011122,52011123,52011124,52011126,52011152,52011181,52011261,52011262],"c5202:S1":[52011261,52011262,52021151,52021161,52022171],"c5202:S3":[52023181],"c5202:R2":[52025213,52025216],"c5202:R4":[52025414,52025419,52025514],"c5203:S2":[52032141,52032142,52032151,52032152],"c5203:S3":[52033134],"c5203:R4":[52035411],"c5205:S1":[52051131],"c5205:S3":[52053113,52053131,52053132,52053133,52053161,52053191],"c5205:S4":[52054121],"c5205:R4":[52055421],"c5302:S1":[53021131,53021141,53021151,53021161,53021171,53021181,53021191,53021431,53021441,53021451,53021461,53021471,53021481,53021491],"c5302:R2":[53025431],"c5303:S4":[53034131,53034132],"c5304:S1":[53041121],"c5304:S3":[53043121],"c5304:R4":[53045411,53045421],"c5306:S3":[53063111],"c5306:R4":[53065421],"c5401:S3":[54013131],"c5401:S4":[54015211,54015212],"c5401:R2":[54015221],"c5401:R4":[54015415],"c5402:S1":[54021131],"c5402:S2":[54022121,54022122],"c5402:S3":[54023111,54023161,54023162,54023163,54023164],"c5402:S4":[54024141],"c5402:R2":[54025233],"c5501:S1":[55011116,55011171],"c5501:S2":[11090000,11090001],"c5502:S4":[55025221],"c5504:R4":[55045413,55045421],"c5505:S1":[55051131,55051132],"c5505:R2":[55055211,55055221],"c5506:S1":[55061111,55061112,55061113,55061114],"c5506:S3":[55065213],"c5507:R2":[55075213],"c5601:S3":[56013152,56013154],"c5601:R4":[56015411,56015412,56015413,56015414],"c5603:S3":[56033111,56033112,56033113,56033121,56033122,56033123],"c5604:S1":[56041121],"c5605:S1":[56051131,56051141],"c5605:S2":[56041121],"c5605:S3":[56053113,56053121],"c5605:R2":[56055221,56055222,56055223,56055231],"c5701:S1":[57011121,57011122,57011123,57011131,57011132,57011133],"c5702:S1":[57021121,57021122,57021131,57021141],"c5702:S3":[57023112],"c5703:R2":[57035221],"c5703:R4":[57035411,57035412],"c5704:S1":[57041111],"c5704:S3":[57043113,57043121,57043131],"c5704:S4":[57044122,57044123,57044132,57044142],"c5704:R4":[57045411,57045431,57045432,57045433],"c5801:S1":[58011122,58011123],"c5801:S2":[58012133],"c5801:S3":[58013121,58013171],"c5801:R2":[58015231],"c5801:R4":[58015431],"c5802:S3":[58023143,58023153],"c5802:R2":[58025221,58025222],"c5802:R4":[58025441],"c5901:S1":[59011111,59011121],"c5901:S3":[59013112],"c5901:R2":[59015211,59015212],"c5902:S3":[59023121],"c5903:S3":[59033121],"c6001:R4":[60015411,60015412],"c6002:S2":[60022121],"c6002:S3":[60023152],"c6102:S3":[61023133],"c6102:R2":[61025211],"c6102:R4":[61025431]},"members":{"1001":[1110,1109],"1008":[1101,1106],"1010":[1104,1105],"1042":[1501,1502,1503],"1122":[1704,1705],"1131":[2711,2707],"1135":[2711,2707,2701],"1144":[5001,5003],"1153":[5101,5102],"1157":[1109,5101],"1160":[5202,5201,5203],"1163":[5202,5201],"1171":[5003,5302],"1176":[5001,5301],"1182":[5301,5402],"1183":[5203,5402,1506],"1184":[5502,5501,5503],"1185":[5502,5501],"1187":[1109,5501],"1192":[5503,5601],"1204":[5602,5603],"1210":[5601,5602,5603],"1215":[5801,5802],"1216":[5801,5005],"1225":[5005,5004],"1233":[5901,5902],"1238":[5103,5104],"1239":[5103,5104,5402],"1241":[5204,5205,5206],"1244":[5304,5305],"1250":[5303,5306],"1254":[5505,5506,5507],"1263":[5901,6101]}};
/* LASTING-ENDE */
const BY_BUFF = new Map();
for (const [k, ids] of Object.entries(LASTING.buffs || {})) for (const id of ids) { if (!BY_BUFF.has(id)) BY_BUFF.set(id, []); BY_BUFF.get(id).push(k); }
const LIBERO = 6;
// das Wenige, das dafür je Frame gebraucht wird
function changeFrame(b) {
  const f = { idx: num(b, 1), game: num(b, 8), round: num(b, 9), players: [], subs: [], buffs: [], hit: false };
  each(b, (n, v) => {
    if (typeof v === "number") return;
    if (n === 3) f.players.push([num(v, 1), num(v, 7)]);                 // player_data {player_id 1, clear_curve 7}
    else if (n === 4) each(v, (m, w) => {                                // team_data.subs {on_stage 1, off_stage 2}
      if (m !== 2 || typeof w === "number") return;
      const on = [], off = []; each(w, (x, y) => ints(y, x === 1 ? on : off));
      on.forEach((q, i) => f.subs.push([off[i], q]));
    });
    else if (n === 5) { if (sub(v, 6)) f.hit = true; }                   // round_data.hit_data
    else if (n === 12) each(v, (m, w) => {                               // buff_data.changed_buffs {target 1, buff_id 2, count 3}
      if (m !== 1 || typeof w === "number") return;
      const t = sub(w, 1), type = t ? num(t, 1) : 0, id = t ? num(t, 2) : 0;
      f.buffs.push({ team: type === 1, id, buff: num(w, 2), n: num(w, 3) });
    });
  });
  return f;
}
// rallies wie bei changes(). Liefert Map "<Schlüssel aus COMBO>" -> war es die eigene Karte (Heim)?
function awakened(lu, rallies) {
  const found = new Map();
  for (const [key, c] of Object.entries(COMBO)) {
    const who = new Set();
    [lu.home, lu.away].forEach((t, s) => t.slots.forEach((x, j) => { if ((x.card >= 50000 ? x.card - 50000 : x.card) === c.card && x.mem === c.mem) who.add(13 * s + j); }));
    if (!who.size) continue;
    let awake = new Map(), game = null;          // "t0 321" -> Seite, solange das Awakening läuft
    for (const frames of rallies) for (const f of frames) {
      if (f.game !== game) { game = f.game; awake = new Map(); }
      for (const b of f.buffs) if (AWAKE.has(b.buff)) {
        const at = `${b.team ? "t" : "p"}${b.id} ${b.buff}`;
        if (b.n > 0) awake.set(at, b.team ? b.id : b.id >= 13 ? 1 : 0); else awake.delete(at);
      }
      for (const b of f.buffs) if (!b.team && b.n > 0 && who.has(b.id) && c.on.test(String(b.buff))) {
        const side = b.id >= 13 ? 1 : 0;
        if ([...awake.values()].includes(side)) found.set(key, found.get(key) || side === 0);
      }
    }
  }
  return found;
}
// rallies = [[Frame, …], …] in Spielreihenfolge. Liefert Map "<Schlüssel>:out|lib" -> kam der Geber aus dem eigenen Team (Heim)?
function changes(lu, rallies) {
  const card = new Map(), bonds = [new Set(), new Set()];
  [lu.home, lu.away].forEach((t, s) => {
    t.slots.forEach((x, j) => card.set(13 * s + j, x.card >= 50000 ? x.card - 50000 : x.card));
    for (const b of t.bonds) bonds[s].add(bondOf(b));
  });
  const sideOf = (p) => (p >= 13 ? 1 : 0), has = (s, c) => [...card].some(([q, x]) => x === c && sideOf(q) === s);
  const found = new Map();                       // "key how" -> {gone, kept, own}
  let have = new Map(), gained = new Map(), watching = [], prev = null, set = null;   // gained: wer stand, als der Buff kam
  const close = (w) => {
    const k = w.key + (w.how === "sub" ? ":out" : ":lib"), r = found.get(k) || { gone: false, kept: false, own: false };
    found.set(k, r);
    if (w.exit) r.gone = true; else if (w.played) r.kept = true; else return;
    if (w.own) r.own = true;
  };
  // Stammt dieser Buff auf einem anderen von Spieler p (seiner Karte oder seinem Bond)? on = wer gerade steht.
  const from = (key, p, id, c, on) => {
    const s = sideOf(p), mine = card.get(p), target = c.team ? c.id : sideOf(c.id);
    if (key[0] === "c") {
      // der Skill muss ausgelöst haben, während die Karte stand: ein Wechsel davor sagt nichts
      if (!(gained.get(id) || new Set()).has(p)) return false;
      const n = +key.slice(1, key.indexOf(":"));
      if (n !== mine || [...on].some((q) => card.get(q) === mine && q !== p && sideOf(q) === s)) return false;
      return target === s || !has(target, mine);                        // beide Teams haben die Karte: dort kann es die eigene sein
    }
    const b = key.slice(1);
    return bonds[s].has(b) && ((LASTING.members || {})[b] || []).includes(mine) && (target === s || !(bonds[target] && bonds[target].has(b)));
  };
  for (const frames of rallies) {
    const first = frames[0];
    if (first.game !== set) { watching.forEach(close); watching = []; have = new Map(); gained = new Map(); prev = null; set = first.game; }
    const setup = frames.find((f) => f.players.some((p) => p[1]));
    const now = setup && new Set(setup.players.filter((p) => !p[1]).map((p) => p[0]));
    const put = (f) => { for (const c of f.buffs) {
      const id = `${c.team ? "t" : "p"}${c.id} ${c.buff}`;
      if (now && c.n > ((have.get(id) || {}).n || 0)) gained.set(id, new Set([...(gained.get(id) || []), ...now]));
      have.set(id, c);
    } };
    if (!now || !now.size) { frames.forEach(put); continue; }
    watching = watching.filter((w) => { if (w.how !== "libero" || !now.has(w.player)) return true; close(w); return false; });
    if (prev) {
      const pair = new Map();
      for (const f of frames) if (f.idx <= 8) for (const [off, on] of f.subs) pair.set(off, on);
      const gone = [...prev].filter((p) => !now.has(p)).sort((a, b) => a - b);
      for (const p of gone) {
        const s = sideOf(p), mine = card.get(p);
        const inc = pair.has(p) ? [pair.get(p)] : [...now].filter((q) => !prev.has(q) && sideOf(q) === s);
        const how = p % 13 === LIBERO || inc.some((q) => q % 13 === LIBERO) ? "libero" : "sub";
        for (const [id, c] of have) {
          if (c.n <= 0 || (!c.team && (c.id === p || gone.includes(c.id)))) continue;
          for (const key of BY_BUFF.get(c.buff) || [])
            if (from(key, p, id, c, now))
              watching.push({ key, how, player: p, buff: c.buff, ent: `${c.team ? "t" : "p"}${c.id}`, own: s === 0, at: first.round, exit: false, ended: false, played: false });
        }
      }
    }
    let touched = false;
    for (const f of frames) {
      if (f.hit) touched = true;
      for (const c of f.buffs) {
        if (c.n > 0) continue;
        const ent = `${c.team ? "t" : "p"}${c.id}`;
        for (const w of watching) if (!w.ended && w.ent === ent && w.buff === c.buff) { w.ended = true; w.exit = !touched && w.at === first.round; }
      }
      put(f);
      if (f.hit) for (const w of watching) w.played = true;
    }
    prev = now;
  }
  watching.forEach(close);
  const out = new Map();
  for (const [k, r] of found) if (r.gone !== r.kept) out.set(k, r.own);
  // armed: eigene Schlüssel, deren Effekt jetzt auf einem Mitspieler liegt und deren Geber noch steht (der Test-Bot wechselt erst dann)
  const armed = new Set();
  for (const p of prev || []) {
    if (sideOf(p) !== 0) continue;
    for (const [id, c] of have) {
      if (c.n <= 0 || (!c.team && c.id === p)) continue;
      for (const key of BY_BUFF.get(c.buff) || []) if (from(key, p, id, c, prev)) armed.add(key);
    }
  }
  out.armed = [...armed].sort();
  return out;
}

// ---------- Angehaltener Timer (01.01.2027, Emders Auftrag: solche Matches zählen nicht) ----------
// Nur Club Contest: dort läuft die Raumzeit (300 s). Steht der Timer, spielt das Match bis 20 Punkte weiter. Gleiche Grenzen wie im
// Nachspiel-Werkzeug (an 309 Matches geprüft: normale 225 bis 313 s reine Spielzeit, angehaltene ab 372 s): mehr als 20 Ballwechsel,
// ein Stand ab 20, oder der letzte Ballwechsel beginnt nach mehr als 1,15 mal der Raumzeit. Pausen zwischen den Ballwechseln zählen
// nicht mit. Ein Stillstand unter etwa 30 s fällt nicht auf. Rund 10 Frames je Sekunde.
const CC = 9, ROOM = 300;
// Dauer (Frames), Ballkontakt und Stand eines Pakets (= eines Ballwechsels)
function clockOf(list) {
  let first = Infinity, last = -1, score = 0;
  for (const v of list) {
    const idx = num(v, 1), game = sub(v, 6), points = game && sub(game, 3);   // FrameData {frame_index 1, game_data 6 {score 3}}
    if (points) score = Math.max(score, num(points, 1), num(points, 2));
    first = Math.min(first, idx);
    const round = sub(v, 5);
    if (round && (sub(round, 5) || sub(round, 6))) last = Math.max(last, idx);
  }
  return { len: last < 0 ? 0 : last - first, hit: last >= 0, score };
}
function timerStopped(lu, clocks) {
  if (lu.pvp !== CC) return false;
  const room = lu.time > 0 && lu.time <= 600 ? lu.time : ROOM;   // der Launcher schreibt dem Spiel auch 99999 hinein
  const rallies = clocks.filter((c) => c.hit);
  const before = rallies.slice(0, -1).reduce((a, c) => a + c.len, 0) / 10;
  return rallies.length > 20 || clocks.some((c) => c.score >= 20) || before > room * 1.15;
}

// ---------- ganze Datei ----------
function bodyOf(line) {
  let b = Buffer.from(line.body || "", "base64");
  if (b[0] === 0x1f && b[1] === 0x8b) b = zlib.gunzipSync(b);
  return b.subarray(1); // führendes Statusbyte
}
const FRIEND = 21;   // pvp_type der Freundschaftsspiele (Friend Challenge)
// text = Inhalt der .jsonl (erste Zeile {hfhsim:1, kind, ver, n}). Ergebnis:
//   {ok, kind, ver, pvp, cards:[{card, reso, side, bench}], keys:[…], own:[…], bench:[…], frames, error?}
// keys = Schlüssel wie in client/tests/list.json ("c5205:S3", "b1001", "m210005", "c5506:S3:bench"), von beiden Seiten
// own  = der Teil davon, der aus dem eigenen Team kam (19.12.2026, Emders Auftrag: Punkte nur noch für eigene Karten).
//        Wer aufnimmt, ist immer Heim. Bei einer Wiederholung (is_play_back) ist das nicht sicher: own bleibt leer.
//        Freundschaftsspiel (22.12.2026, Emders Auftrag): man sucht sich den Freund mit der Karte aus und spielt den Test selbst,
//        deshalb gehören hier auch die Belege aus dem Team des Freundes dazu, aber nur von Karten, die bei ihm auf dem Feld
//        standen. Bank-Tests (:bench, :out) nie: ob der Freund wechselt, kann man nicht steuern. Punkte erst nach der Prüfung.
function scanText(text) {
  const lines = String(text).split("\n").filter(Boolean);
  let head;
  try { head = JSON.parse(lines[0]); } catch (e) { return { ok: false, error: "head" }; }
  if (!head || head.hfhsim !== 1) return { ok: false, error: "head" };
  let lu = null, frames = 0, bad = 0, hits = 0;
  const slotCard = new Map();          // player_id -> Karte
  const everOn = new Set();            // player_ids, die schon einmal auf dem Feld standen
  const keys = new Set(), mine = new Set(), tram = new Set();
  const cand = new Map();              // möglicher Bank-Beleg -> Karte; entschieden wird erst am Ende des Matches
  const pdSeen = new Map();            // player_id -> [erster, letzter] Frame, in dem er in player_data steht (wer im Bild ist)
  const late = [];                     // Ereignisse von Karten, die schon einmal im Bild waren: Kandidaten für "nach dem Auswechseln"
  const npc = [false, false];          // Seite ist ein Computer-Team (Karten-Nummern 50000 + Karte)
  const rallies = new Map();           // "Satz:Ballwechsel" -> Frames für changes(); neu geschickte Rally ersetzt die alte
  const attacks = new Map();           // "Satz:Ballwechsel" -> player_ids der Angriffe (für LONG), ebenso ersetzt
  const clocks = new Map();            // "Satz:Ballwechsel" -> clockOf() (für den angehaltenen Timer), ebenso ersetzt
  // Kommt dieser Beleg aus dem eigenen Team? Ein Einsatz nur von einem eigenen Spieler. Ein Buff kann auch beim Gegner wirken
  // (Schwächung): er gehört mir, wenn nur mein Team die Karte oder Memory hat; haben sie beide, zählt er nur auf meiner Seite.
  // Ein Bond zählt, wenn er bei mir an ist und auf meiner Seite wirkt.
  const ownEvent = (key, e) => {
    if (lu.replay || (!e.buff && e.side !== 0)) return false;
    if (key.k[0] === "b") return e.side === 0 && lu.home.bonds.some((b) => bondOf(b) === key.k.slice(1));
    const has = key.card ? (s) => s.card === key.card || s.card === 50000 + key.card : (s) => hasMemory(s.mem, key.k.slice(1));
    return lu.home.slots.some(has) && (e.side === 0 || !lu.away.slots.some(has));
  };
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
      const packet = [], spikes = [], raw = [];
      each(bodyOf(o), (n, v) => {
        if (n !== fno || typeof v === "number") return;
        packet.push(changeFrame(v)); raw.push(v);
        const f = frame(v); frames++; hits += f.hits; spikes.push(...f.spikes);
        for (const p of f.pd) { const r = pdSeen.get(p); if (r) r[1] = frames; else pdSeen.set(p, [frames, frames]); }
        for (const p of f.court) everOn.add(p);
        for (const b of f.bonds) if (b > 0) tram.add(b);
        for (const e of f.ev) {
          const key = keyOf(e.id, e.buff);
          if (!key) continue;
          keys.add(key.k);
          if (ownEvent(key, e)) mine.add(key.k);
          if (!key.card) continue;
          if (key.k.startsWith("c")) late.push({ k: key.k, card: key.card, side: e.side, buff: e.buff, fi: frames });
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
      if (packet.length) { const at = `${packet[0].game}:${packet[0].round}`; rallies.set(at, packet); attacks.set(at, spikes); clocks.set(at, clockOf(raw)); }
    } catch (e) { bad++; }
  }
  if (!lu) return { ok: false, error: "no_lineup", kind: head.kind };
  const order = (a, b) => a[0].game - b[0].game || a[0].round - b[0].round;
  if (timerStopped(lu, [...rallies].sort(([, a], [, b]) => order(a, b)).map(([at]) => clocks.get(at)))) return { ok: false, error: "timer_stopped", kind: head.kind };
  // Ein Bank-Beleg zählt nur, wenn die Karte im GANZEN Match nie auf dem Feld stand, auch nicht später eingewechselt:
  // manche Effekte kommen einen Frame, bevor der eingewechselte Spieler im Bild ist (17.12.: 3 solche Fehltreffer), und
  // steht dieselbe Karte beim Gegner auf dem Feld, kommen ihre Effekte von dort (17.12.: 24 Fehltreffer durch Computer-Gegner).
  const bench = new Set();
  for (const [k, card] of cand) if (!copies(card).some((p) => everOn.has(p))) bench.add(k);
  // Erst Feld, dann Bank (22.12.2026, Emders Auftrag, für CC am wichtigsten): die Karte stand im Bild (player_data), wurde
  // ausgewechselt (sie ist ab Frame L nicht mehr im Bild, und kurz danach kommt ein neuer Spieler ihrer Seite ins Bild, der
  // vorher nie im Bild war) und blieb bis zum Ende draußen. Ein Ereignis ihres Skills/ihrer Resonanz NACH Frame L belegt
  // ":out" (Effekt wirkt nach dem Auswechseln weiter oder löst beim Verlassen aus). Libero-Wechsel zählen nicht (der Spieler
  // kommt zurück). Steht eine Kopie der Karte (auch beim Gegner, auch Computer-Fassung) zu der Zeit im Bild, zählt es nicht.
  const out = new Set(), subOff = new Map();   // player_id -> letzter Frame im Bild
  for (const [p, [a, l]] of pdSeen) {
    if (l >= frames - 20) continue;            // bis (fast) zum Ende im Bild: nicht ausgewechselt
    if (p % 13 === LIBERO) continue;           // der Libero geht nur beim Libero-Wechsel, auch wenn er bis zum Schluss draußen bleibt (31.12.)
    const s = p >= 13 ? 1 : 0;
    const inc = [...pdSeen].some(([q, [qa]]) => q !== p && (q >= 13 ? 1 : 0) === s && qa > a && qa >= l - 5 && qa <= l + 40);
    if (inc) subOff.set(p, l);
  }
  const onAt = (q, fi) => { const r = pdSeen.get(q); return !!r && r[0] <= fi && fi <= r[1]; };
  // Auch Skill-Einsätze nach dem Auswechseln zählen: manche Karten wirken von der Bank weiter (Aone BB S3/R4, 18.12. belegt).
  for (const x of late) {
    const slots = [...slotCard].filter(([, c]) => c === x.card).map(([p]) => p);
    const gone = slots.filter((p) => subOff.has(p) && x.fi > subOff.get(p));
    if (!gone.length) continue;
    if (copies(x.card).some((q) => onAt(q, x.fi))) continue;
    if (!gone.some((p) => (p >= 13 ? 1 : 0) === x.side) && !(x.buff && !npc[x.side])) continue;
    out.add(x.k + ":out");
  }
  const cards = [];
  for (const [side, t, off] of [["home", lu.home, 0], ["away", lu.away, 13]]) t.slots.forEach((s, j) => { if (s.card) cards.push({ card: s.card, reso: s.reso, mem: s.mem, side, bench: j >= 7, on: everOn.has(off + j) }); });
  // Abgebrochene oder übersprungene Matches mit kaum Ballkontakten sagen zu wenig darüber, wer auf dem Feld stand.
  // Bank-Belege zählen deshalb nur in Matches mit mindestens WATCHED Ballkontakten (in Emders 306 Matches fallen 5 heraus).
  const watched = hits >= WATCHED;
  // Beleg aus dem Team des Freundes: nur Tests auf dem Feld, und seine Karte muss dort gestanden haben
  const friends = (k) => {
    if (lu.pvp !== FRIEND || lu.replay || /:(bench|out|lib)$/.test(k)) return false;
    const c = /^c(\d+):/.exec(k);
    return !c || copies(+c[1]).some((p) => p >= 13 && everOn.has(p));
  };
  const inOrder = [...rallies.values()].sort(order);
  const state = changes(lu, inOrder);
  const long = new Map(), made = new Map();   // "<Test>:long" und COMBO -> war es die eigene Karte?  player_id -> Angriffe
  for (const [k, mine] of awakened(lu, inOrder)) long.set(k, mine && !lu.replay);
  for (const list of attacks.values()) for (const p of list) made.set(p, (made.get(p) || 0) + 1);
  for (const [base, min] of Object.entries(LONG)) {
    if (!keys.has(base)) continue;
    const [, card, part] = /^c(\d+):(\w+)/.exec(base), slot = (p) => (p >= 13 ? lu.away : lu.home).slots[p % 13];
    const who = copies(+card).filter((p) => (made.get(p) || 0) >= min && slot(p).reso >= (RESO[part] || 0));
    if (who.length) long.set(base + ":long", !lu.replay && who.some((p) => p < 13));
  }
  const all = [...new Set([...keys, ...(watched ? bench : []), ...(watched ? out : []), ...state.keys(), ...long.keys()])].sort();
  // eigen: der Geber saß im eigenen Team (bei Wiederholungen nie)
  const isOwn = (k) => long.get(k) || (state.has(k) && state.get(k) && !lu.replay) || ((!state.has(k) || out.has(k)) && mine.has(k.replace(/:(bench|out)$/, ""))) || friends(k);
  return { ok: true, kind: head.kind, ver: head.ver || "", pvp: lu.pvp, cards, keys: all, own: all.filter(isOwn), armed: state.armed, trammel: [...tram].sort(), frames, bad, hits, watched,
    benchSkipped: watched ? 0 : bench.size };
}
function scanGzip(buf) {
  let raw;
  try { raw = zlib.gunzipSync(buf, { maxOutputLength: 60e6 }); } catch (e) { return { ok: false, error: "gzip" }; }
  return scanText(raw.toString("utf8"));
}

module.exports = { scanText, scanGzip, keyOf, frame, lineup, each, varint, LASTING, MEMORY };
