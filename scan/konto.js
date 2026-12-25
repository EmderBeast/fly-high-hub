// Konto aus dem Spiel-Mitschnitt (13.12.2026, Emders Wunsch): die Login-Pakete des echten Spiels -> Scan-Datei des HFH-Bots.
//
// Beim Login schickt Garena das ganze Konto in einzelnen Paketen (entschlüsselt, entpackt, Protobuf):
//   0x0901 PlayerCardPackS2C   alle Spielerkarten (conf_id = Charakter-ID des Hubs, level, star, skills, specialtys, recalling)
//   0x1801 PlayerSpecialtyInfoS2C  alle Potentials (conf_id -> Set + Platz + Seltenheit, level, main_attr, vice_attrs, player_inst_id)
//   0x3C01 RecallingInfoS2C    alle Memories (conf_id -> Skill-ID wie im Hub, stage = Stufe 1-5, level, player_inst_id)
//   0x5501 CoachInfoS2C        Coaches (conf_id -> Name + Seltenheit, level, job_buffs = Positional Advantages)
//   0x2501 PlayerSupportInfoS2C  Cheers (star_id = Cheer * 100 + Stern * 10 + Knoten)
//   0x1D01 IllustratedInfoS2C   Player Gallery: collect_awarded (Feld 5) = abgeholte Belohnungen 1..400, Belohnung n bei
//                              Collection Value 50 x n (playergalleryrewardconf) -> gallery = 50 x (Belohnungen 1..k ohne Lücke)
//   0x0408 Statistik           Feld 2 je Charakter {1: Charakter, 2: bester Stern}: daraus die Stufen der Sammlungs-Bonds
//                              (Spiel: alle Mitglieder erfasst, Stufe = niedrigster Stern - 1; power.py collection_bonds)
//   0x0407 NotifyCurrencyInfoS2C  Währungen (108 Diamanten, 109 Star Gems, 100 Gold, 250 Player Recruitment Points)
//   0x0801 PackItemInfoS2C     Rucksack (318 Supreme Recruit Ticket = SP-Ticket, 240/314 Ultra, 111 Recruit, 9901 Memory Recruit)
//   0x0F01 LotteryInfoS2C      Banner-Zähler: share_data je Pity-Gruppe (90 = alle SP-Banner, 26 = Ultra), Feld 7 = Züge seit dem
//                              letzten SP (Grenze 140 = URCumulativeMax in cumulativeruleconfig; Feld 2 ist der 80er-Zähler)
//                              204000005/204000003 Kaffee-/Bananenmilch-Gutscheine (20 = 1 Milch = 1 Kopie SP/UR, also +1 Skill-Stufe), 204000006/204000004 Milch
//   -> res {diamonds, starGems, gold, spTickets, ultraTickets, recruitTickets, memoryTickets, coffeeVouchers, bananaVouchers,
//           coffeeMilk, bananaMilk, pity, ultraPity} für den Pull-Planer
// Die HFH-Connect-App (Modus "Konto lesen") und das PC-Relay schneiden sie nur mit. Diese Datei macht daraus dasselbe
// {hfhscan: 1, players, pots, memories, memoryCopies, coaches, cheers}, das der HFH-Bot nach einer Stunde Scannen liefert;
// cc/index.html (accountImport) übernimmt es unverändert in "Mein Account".
//
// Mitschnitt-Datei: {hfhcap: 1, src, t, region, msgs: {"0901": "<base64>", ...}}; je Paket der Körper nach Entschlüsseln und
// gzip (ein führendes 0-Byte = Fehlercode SUCCESS darf dabei sein). Die Zuordnung der Spieltabellen (Set-Namen, Werte,
// Memory-/Coach-IDs) steht in scan/data/capmap.json (tools/scan/build_capmap.py am PC aus gamedata/cfg).
(function (root) {
  'use strict';
  const MSGS = ['0901', '1801', '3C01', '5501', '2501', '0407', '0801', '0F01', '0B01', '1D01', '0408'];
  const CUR = {diamonds: 108, starGems: 109, gold: 100}, ITEM = {spTickets: [318], ultraTickets: [240, 314], recruitTickets: [111], memoryTickets: [9901],
    coffeeVouchers: [204000005], bananaVouchers: [204000003], coffeeMilk: [204000006], bananaMilk: [204000004]};
  const PITY = {pity: 90, ultraPity: 26};
  // Japan (Spieltabellen vom 12.12.2026, an keinem Login nachgeprüft): Pity und Ultra-Tickets stehen unter anderen Nummern. Diamanten gibt es zweimal, gratis (108)
  // und gekauft (109), das Spiel zeigt die Summe; Star Gems gibt es dort nicht. Pity 90 ist da nur der Zähler der zwei ersten SP-Banner von 2025
  const JP = {cur: {diamonds: [108, 109], gold: [100]}, item: {ultraTickets: [327]}, pity: {pity: 95, ultraPity: 42}};
  const SLOTS = ['I', 'II', 'III', 'IV', 'V', 'VI'];
  const STAT = {0: 'Quick', 1: 'Power', 2: 'Set', 3: 'Block', 4: 'Receive', 5: 'Serve', 6: 'Save',
    9: 'Awareness', 10: 'Strength', 11: 'AtkTech', 12: 'Reflex', 13: 'Spirit', 14: 'DefTech'};
  const SEC = ['Awareness', 'Strength', 'AtkTech', 'Reflex', 'Spirit', 'DefTech'];
  const JOB = {1: 'WS', 2: 'MB', 3: 'S', 4: 'Li', 5: 'OP'};
  const LEGENDARY = 4;

  function bytes(x) {
    if (x instanceof Uint8Array) return x;
    if (typeof x !== 'string') throw new Error('Paket fehlt');
    const bin = typeof atob === 'function' ? atob(x) : Buffer.from(x, 'base64').toString('binary');
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  // protobuf wire format: [[field, wiretype, value]], varints as BigInt (inst ids are 64 bit), length-delimited as Uint8Array
  function parse(buf) {
    const out = []; let p = 0;
    const varint = () => { let v = 0n, s = 0n, b; do { if (p >= buf.length) throw new Error('Paket abgeschnitten'); b = buf[p++]; v |= BigInt(b & 127) << s; s += 7n; } while (b & 128); return v; };
    while (p < buf.length) {
      const k = varint(), f = Number(k >> 3n), w = Number(k & 7n);
      if (w === 0) out.push([f, 0, varint()]);
      else if (w === 2) { const n = Number(varint()); if (p + n > buf.length) throw new Error('Paket abgeschnitten'); out.push([f, 2, buf.subarray(p, p + n)]); p += n; }
      else if (w === 5) { p += 4; } else if (w === 1) { p += 8; } else throw new Error('Kein Protobuf (Typ ' + w + ')');
    }
    return out;
  }
  const body = x => { const b = bytes(x); return b.length && b[0] === 0 ? b.subarray(1) : b; };
  const num = (f, n, d = 0) => { const x = f.find(y => y[0] === n && y[1] === 0); return x ? Number(x[2]) : d; };
  const big = (f, n) => { const x = f.find(y => y[0] === n && y[1] === 0); return x ? String(x[2]) : '0'; };
  const subs = (f, n) => f.filter(y => y[0] === n && y[1] === 2).map(y => parse(y[2]));
  const sub = (f, n) => subs(f, n)[0] || null;
  // repeated ints: packed (one length-delimited field) or one varint per entry
  const ints = (f, n) => {
    const out = [];
    for (const y of f) {
      if (y[0] !== n) continue;
      if (y[1] === 0) { out.push(y[2]); continue; }
      const b = y[2]; let p = 0;
      while (p < b.length) { let v = 0n, s = 0n, c; do { c = b[p++]; v |= BigInt(c & 127) << s; s += 7n; } while (c & 128); out.push(v); }
    }
    return out;
  };

  // one potential -> the hub's piece {slot, set, lv, main, rolls, lock}; null for pieces the hub cannot hold
  function piece(s, map, why) {
    const conf = num(s, 2), row = map.spec[conf];
    if (!row) { why.unknown++; return null; }
    const [set, pos, rare] = row;
    if (rare !== LEGENDARY) { why.lowRare++; return null; }
    const slot = SLOTS[pos]; if (!slot) { why.unknown++; return null; }
    const ma = sub(s, 7), mainAttr = ma && map.attr[num(ma, 1)];
    const main = mainAttr ? STAT[mainAttr[1] % 200] || null : null;
    const rolls = {};
    for (const v of subs(s, 8)) {
      const a = map.attr[num(v, 1)]; if (!a) continue;
      const st = STAT[a[1] % 200]; if (!st) continue;
      const key = a[1] % 200 <= 6 ? st + (a[1] >= 200 ? 'Pct' : 'Flat') : st;
      rolls[key] = (rolls[key] || 0) + num(v, 2) + 1;   // attr_lev = extra rolls on that substat
    }
    return {slot, set, lv: Math.max(0, Math.min(12, num(s, 3))), main, rolls, lock: num(s, 5) === 1};
  }

  // the values of a piece below Legendary (from full()) as Stat Buff keys, plus its set
  function addLow(low, q) {
    if (!q || q.r >= LEGENDARY) return;
    const add = x => { if (!x || x.v == null) return; const key = SEC.includes(x.st) ? x.st : x.st + (x.p ? 'Pct' : 'Flat'); low.buff[key] = Math.round(((low.buff[key] || 0) + x.v) * 100) / 100; };
    add(q.m); q.sub.forEach(add);
    low.sets[q.set] = (low.sets[q.set] || 0) + 1; low.n++;
  }

  // every potential, all rarities (Emder 15.12.2026: "auch die rein"), with the game's numbers from capmap.aval:
  // {r: rarity 1-4, s: slot, set, lv, m: {st, p: percent?, v}, sub: [{st, p, n: rolls, v}], c: hub character wearing it (0 = free), k: locked}
  // Main value = aval[main attr][rarity][level]; substat value = aval[attr][rarity][attr_lev] (attr_lev 0..4 = 1..5 rolls).
  function full(s, map, wearer) {
    const conf = num(s, 2), row = map.spec[conf]; if (!row) return null;
    const [set, pos, rare] = row, slot = SLOTS[pos]; if (!slot) return null;
    const lv = Math.max(0, Math.min(12, num(s, 3)));
    const val = (id, l) => { const t = map.aval && map.aval[id] && map.aval[id][rare]; return t && t[l] != null ? t[l] : null; };
    const stat = id => { const a = map.attr[id]; if (!a) return null; const st = STAT[a[1] % 200]; return st ? {st, p: a[1] >= 9} : null; };
    const ma = sub(s, 7), mid = ma ? num(ma, 1) : 0, mst = stat(mid);
    const out = {r: rare, s: slot, set, lv, m: mst ? {st: mst.st, p: mst.p, v: val(mid, lv)} : null, sub: [], c: wearer || 0, k: num(s, 5) === 1};
    for (const v of subs(s, 8)) {
      const id = num(v, 1), st = stat(id); if (!st) continue;
      const al = num(v, 2);
      out.sub.push({st: st.st, p: st.p, n: al + 1, v: val(id, al)});
    }
    return out;
  }

  function toScan(cap, map) {
    if (!cap || +cap.hfhcap !== 1 || !cap.msgs) throw new Error('Kein Mitschnitt der HFH-App');
    if (!map || !map.spec) throw new Error('Zuordnung (capmap.json) fehlt');
    const msgs = {};
    for (const [k, v] of Object.entries(cap.msgs)) msgs[String(k).replace(/^0x/i, '').toUpperCase().padStart(4, '0')] = v;
    const out = {hfhscan: 1, src: 'mitschnitt', t: +cap.t || Date.now()}, info = {cards: 0, players: 0, pots: 0, potsWorn: 0, mems: 0, coaches: 0, cheers: 0, skipped: {lowRare: 0, unknown: 0}};
    if (!msgs['0901']) throw new Error('Im Mitschnitt fehlt das Spieler-Paket (0x0901). Spiel ganz schließen und neu starten, während die App mitliest.');

    // potentials and memories by inst id (the cards point at them)
    const specs = new Map(), recs = new Map();
    if (msgs['1801']) for (const s of subs(parse(body(msgs['1801'])), 1)) specs.set(big(s, 1), s);
    if (msgs['3C01']) for (const r of subs(parse(body(msgs['3C01'])), 1)) recs.set(big(r, 1), r);

    // cards: the hub keeps one entry per character -> the highest copy (level, then star, then skill sum)
    const best = new Map(), instConf = new Map();
    for (const ci of subs(parse(body(msgs['0901'])), 1)) {
      const c = sub(ci, 1); if (!c) continue;
      info.cards++;
      const conf = num(c, 3), skillIds = ints(c, 8).map(Number), sk = {S1: 0, S2: 0, S3: 0, S4: 0};
      for (const id of skillIds) { if (Math.floor(id / 1000) !== conf) continue; const slot = Math.floor(id / 100) % 10, lv = id % 100; if (slot >= 1 && slot <= 4) sk['S' + slot] = Math.max(sk['S' + slot], lv); }
      const total = sk.S1 + sk.S2 + sk.S3 + sk.S4;
      instConf.set(big(c, 1), conf);
      const e = {conf, inst: big(c, 1), lv: num(c, 4, 1), star: num(c, 6, 0), sk, total, specs: ints(c, 9).map(String), rec: big(c, 12), card: ci};
      e.gear = e.specs.filter(x => x !== '0').length + (e.rec !== '0' ? 1 : 0);
      const o = best.get(conf);
      // the copy in use: highest level, then star, skill sum, then the one that wears potentials / a memory
      const rank = x => [x.lv, x.star, x.total, x.gear];
      const better = (a, b) => { const ra = rank(a), rb = rank(b); for (let i = 0; i < ra.length; i++) if (ra[i] !== rb[i]) return ra[i] > rb[i]; return false; };
      if (!o || better(e, o)) best.set(conf, e);
    }
    const why = info.skipped;
    out.players = [];
    for (const e of best.values()) {
      const x = {id: e.conf, lv: e.lv, skills: e.sk, total: e.total};
      if (e.star > 0) x.stars = e.star;
      // memory: the card's recalling (inst id), else the one in PlayerCardInfo.recalling_entity
      const r = (e.rec !== '0' && recs.get(e.rec)) || sub(e.card, 7);
      const mid = r && map.mem[num(r, 2)];
      x.memory = mid ? {id: mid, tier: Math.max(1, num(r, 5, 1)), lv: num(r, 3, 1), cap: num(r, 4, 0)} : null;
      // potentials: slot = index in specialtys (0 = empty); the entity list in PlayerCardInfo as fallback
      const worn = [], low = {buff: {}, sets: {}, n: 0};
      const ent = new Map(subs(e.card, 3).map(s => [big(s, 1), s]));
      for (const sid of e.specs) {
        if (sid === '0') continue;
        const s = specs.get(sid) || ent.get(sid); if (!s) continue;
        const q = piece(s, map, why); if (q) worn.push(q); else addLow(low, full(s, map, 0));
      }
      x.pots = worn; info.potsWorn += worn.length;
      // worn pieces below Legendary: the circle of the hub cannot hold them, their values and set count go along as they are
      if (low.n) x.low = low;
      const pw = num(e.card, 4); if (pw > 0) x.power = pw;
      out.players.push(x);
    }
    out.players.sort((a, b) => a.id - b.id);
    info.players = out.players.length;

    if (msgs['1801']) {
      out.pots = [];
      for (const s of specs.values()) {
        if (big(s, 6) !== '0') continue;            // worn by a card: already with that player
        const q = piece(s, map, why); if (q) out.pots.push(q);
      }
      info.pots = out.pots.length;
    }
    // all potentials of every rarity for the list "Meine Potentials" (the CC/Peak keep the legendary ones above)
    if (msgs['1801']) {
      out.potsAll = [];
      const byRare = {};
      for (const sp of specs.values()) {
        const q = full(sp, map, instConf.get(big(sp, 6)) || 0); if (!q) continue;
        out.potsAll.push(q); byRare[q.r] = (byRare[q.r] || 0) + 1;
      }
      info.potsAll = out.potsAll.length; info.potsByRare = byRare;
    }
    if (msgs['3C01']) {
      const tiers = {}, copies = new Map();
      for (const r of recs.values()) {
        const id = map.mem[num(r, 2)]; if (!id) continue;
        const tier = Math.max(1, num(r, 5, 1)), lv = num(r, 3, 1);
        tiers[id] = Math.max(tiers[id] || 0, tier);
        const cap = num(r, 4, 0), k = id + ':' + tier + ':' + lv + ':' + cap; const c = copies.get(k) || {id, tier, lv, cap, n: 0}; c.n++; copies.set(k, c);
      }
      out.memories = tiers; out.memoryCopies = [...copies.values()];
      info.mems = Object.keys(tiers).length; info.memCopies = recs.size;
    }
    if (msgs['5501']) {
      out.coaches = [];
      for (const c of subs(parse(body(msgs['5501'])), 1)) {
        const row = map.coach[num(c, 2)]; if (!row) continue;
        const pas = [];
        for (const b of subs(c, 6)) {
          const pb = map.cbuff[num(b, 2)], pos = JOB[num(b, 1)];
          if (pb && pb[0] && pos) pas.push({t: pb[0], pos, v: pb[1]});
        }
        out.coaches.push({id: row[2] || null, name: row[0], lv: Math.max(1, row[1] - 1), level: num(c, 3, 1), pas, inst: big(c, 1)});   // inst: welcher Coach in welcher Aufstellung steht (formations)
      }
      info.coaches = out.coaches.length;
    }
    if (msgs['2501']) {
      const list = [];
      for (const d of subs(parse(body(msgs['2501'])), 1)) {
        const sid = num(d, 1), name = map.cheer[Math.floor(sid / 100)];
        if (name) list.push({id: name, stars: Math.max(1, Math.floor((sid % 100) / 10)), sid, own: true});   // sid: genauer Knoten für die Werte (HFH.cheerSetSid)
      }
      out.cheers = {list};
      info.cheers = list.length;
    }
    // Player Gallery and the collection bonds' records (19.12.2026: the Team Rating counts both on every card; without them the
    // hub took Collection Value 10000 and the levels from the cards' stars, Emder's starters were +290 each above the game)
    if (msgs['1D01']) {
      const got = new Set(ints(parse(body(msgs['1D01'])), 5).map(Number));
      let k = 0; while (got.has(k + 1)) k++;
      out.gallery = 50 * k; info.gallery = out.gallery;
    }
    if (msgs['0408']) {
      const rec = {};
      for (const r of subs(parse(body(msgs['0408'])), 2)) { const id = num(r, 1), st = num(r, 2); if (id > 0 && st > 0) rec[id] = Math.max(rec[id] || 0, st); }
      out.records = rec; info.records = Object.keys(rec).length;
    }
    // resources (pull planner): only what the capture has; missing packet = field left out
    const res = {}, jp = /^jp$/i.test((cap.meta && cap.meta.region) || cap.region || ''), summe = (have, ids) => [].concat(ids).reduce((a, id) => a + (have.get(id) || 0), 0);
    if (msgs['0407']) {
      const have = new Map(subs(parse(body(msgs['0407'])), 1).map(c => [num(c, 1), num(c, 2)]));
      for (const [k, ids] of Object.entries(jp ? JP.cur : CUR)) res[k] = summe(have, ids);
    }
    if (msgs['0801']) {
      const have = new Map();
      for (const it of subs(parse(body(msgs['0801'])), 1)) have.set(num(it, 2), (have.get(num(it, 2)) || 0) + num(it, 3));
      for (const [k, ids] of Object.entries(jp ? Object.assign({}, ITEM, JP.item) : ITEM)) res[k] = summe(have, ids);
      // Resonance-Swap-Material (Tabelle resonancereplacementconf): SP 354, UR 355, SSR 356
      res.swapItems = { SP: have.get(354) || 0, UR: have.get(355) || 0, SSR: have.get(356) || 0 };
    }
    if (msgs['0F01']) {
      const P = jp ? JP.pity : PITY;
      for (const sh of subs(parse(body(msgs['0F01'])), 2)) for (const k in P) if (num(sh, 1) === P[k]) res[k] = num(sh, 7);
    }
    if (Object.keys(res).length) { out.res = res; info.res = res; }
    return {scan: out, info};
  }

  // Aufstellungen aus 0x0B01 (TeamInfoS2C, wie der Discord-Bot src/konto.js): je Aufstellung 6 Feldspieler (Platz 1-6), Libero,
  // Bank (bis 6) als Charakter-IDs, Name und die Modi, für die sie gewählt ist (9 Club Contest, 15 Peak …). Das Spiel speichert
  // keine Wechselzeiten. Für den Sparplan (me/sparen.js: Peak-Starter für die Konter-Specialty, Resonance Swap).
  const FIGHT = {9: 'Club Contest', 15: 'Peak', 2: 'Arena', 7: 'Specialty Trial', 12: 'Team Competition', 14: 'Match Guess', 18: 'Freedom Match', 19: 'High School Trials', 20: 'Ace Duel', 1: 'Tokyo', 4: 'Contest', 17: 'SP Theme'};
  function formations(cap) {
    const msgs = {};
    for (const [k, v] of Object.entries((cap && cap.msgs) || {})) msgs[String(k).replace(/^0x/i, '').toUpperCase().padStart(4, '0')] = v;
    if (!msgs['0B01'] || !msgs['0901']) return [];
    const inst = new Map();
    for (const ci of subs(parse(body(msgs['0901'])), 1)) { const c = sub(ci, 1); if (c) inst.set(big(c, 1), num(c, 3)); }
    const t = parse(body(msgs['0B01'])), dec = typeof TextDecoder === 'function' ? new TextDecoder() : null;
    const str = (f, n) => { const x = f.find(y => y[0] === n && y[1] === 2); return x ? (dec ? dec.decode(x[2]) : Buffer.from(x[2]).toString('utf8')) : ''; };
    const names = new Map(subs(t, 3).map(f => [num(f, 1), str(f, 2)]));
    const uses = new Map();
    for (const ch of subs(t, 4)) { const n = num(ch, 2), ft = num(ch, 1); if (!uses.has(n)) uses.set(n, []); uses.get(n).push(FIGHT[ft] || 'mode ' + ft); }
    const out = [];
    for (const f of subs(t, 1)) {
      const n = num(f, 1), ids = ints(f, 3).map(String), who = i => (i && i !== '0' ? inst.get(i) || null : null);
      const court = ids.slice(0, 6).map(who); if (!court.some(Boolean)) continue;
      // 17.12.2026: Feld 12 = Instanz-ID des Coaches dieser Aufstellung (wie 0x5501 Feld 1), Feld 6 = die drei eingesetzten Cheers (Nummern wie capmap cheer)
      out.push({n, name: names.get(n) || '', court, libero: who(ids[6]), bench: ids.slice(7, 13).map(who).filter(Boolean), uses: uses.get(n) || [], coachInst: big(f, 12), cheerNos: ints(f, 6).map(Number)});
    }
    return out.sort((a, b) => a.n - b.n);
  }

  // Skill-Stufen-Summe (Resonanz) je Charakter ohne capmap: höchstes Exemplar wie toScan (Stufe, Stern, Summe)
  function skillSums(cap) {
    const msgs = {};
    for (const [k, v] of Object.entries((cap && cap.msgs) || {})) msgs[String(k).replace(/^0x/i, '').toUpperCase().padStart(4, '0')] = v;
    const out = {}; if (!msgs['0901']) return out;
    const rank = {};
    for (const ci of subs(parse(body(msgs['0901'])), 1)) {
      const c = sub(ci, 1); if (!c) continue;
      const conf = num(c, 3), sk = {1: 0, 2: 0, 3: 0, 4: 0};
      for (const id of ints(c, 8).map(Number)) { if (Math.floor(id / 1000) !== conf) continue; const slot = Math.floor(id / 100) % 10; if (slot >= 1 && slot <= 4) sk[slot] = Math.max(sk[slot], id % 100); }
      const tot = sk[1] + sk[2] + sk[3] + sk[4], r = [num(c, 4, 1), num(c, 6, 0), tot];
      const o = rank[conf]; if (!o || r[0] > o[0] || (r[0] === o[0] && (r[1] > o[1] || (r[1] === o[1] && r[2] > o[2])))) { rank[conf] = r; out[conf] = tot; }
    }
    return out;
  }

  // Numbers of all cards, the best first (24.12.2026). The game gives every card one of its own: three accounts, 55 recorded logins, not one number in
  // two of them. So they say whose account a capture is when its player ID is missing (app up to 2.6.4), see cc/konten.js
  function cardIds(cap) {
    const msgs = {};
    for (const [k, v] of Object.entries((cap && cap.msgs) || {})) msgs[String(k).replace(/^0x/i, '').toUpperCase().padStart(4, '0')] = v;
    if (!msgs['0901']) return [];
    const list = subs(parse(body(msgs['0901'])), 1).map(ci => sub(ci, 1)).filter(Boolean).map(c => ({id: big(c, 1), lv: num(c, 4, 1), star: num(c, 6, 0)}));
    return list.sort((a, b) => b.lv - a.lv || b.star - a.star).map(c => c.id);
  }

  const api = {MSGS, toScan, parse, formations, skillSums, cardIds};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.HFHKonto = api;
})(typeof self !== 'undefined' ? self : this);
