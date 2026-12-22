#!/usr/bin/env node
// Peak: Skills, die die Abklingzeit gegnerischer Skills erhöhen (Regel aoS2OppSetCd an, kgS4OppBlockCd vorbereitet und aus; Simulator 4.63.319, 22.12.2026).
// Takanobu Aone (Blazing Beach, 5203) S2 [RALLYING JUMP SERVE]: Zuspiel-Skills aller Gegner auf dem Feld +4 Netzüberquerungen, auch wenn
// sie bereit sind (Skilltext, Spieltabelle, Mitschnitte: erstes Zuspiel danach in 0 von 22 Fällen ein Zuspiel-Skill, sonst rund 70 %).
// Tobio Kageyama (UR, 1109) S4 [DUMP AND DOMINATE]: Block-Skills der gegnerischen vorderen Reihe +4 (Skilltext und Tabelle; aus, bis ein
// Mitschnitt es zeigt).
// Die Regeln stehen im gemeinsamen Kern und brauchen im Peak-Match die Gegenseite (sim.other). Dieser Test spielt echte Peak-Matches der
// Seite nach und schaut auf das erste Zuspiel nach Aones Skill-Aufschlag und auf die Abklingzeiten nach Kageyamas Dump.
//   node tools/peak/oppcd-test.cjs [--root <Hub-Ordner>]
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const args = process.argv.slice(2), ri = args.indexOf('--root');
const ROOT = path.resolve(ri >= 0 ? args[ri + 1] : path.join(__dirname, '..', '..'));
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };

function loadPeak() {
  const c = {console}; c.window = c; c.self = c; c.globalThis = c; c.navigator = {}; vm.createContext(c);
  const dir = path.join(ROOT, 'peak'), page = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  const script = mark => { const i = page.indexOf(mark); if (i < 0) throw new Error('peak/index.html: ' + mark + ' nicht gefunden'); return page.slice(page.lastIndexOf('>', i) + 1, page.indexOf('</script>', i)); };
  vm.runInContext(script('window.HFH = window.HFH || {};'), c, {filename: 'peak-bundle.js'});
  vm.runInContext(script('/* HFH Peak Challenge – PvP match'), c, {filename: 'peak-pvp.js'});
  vm.runInContext(script('window.HFH_RAW = '), c, {filename: 'peak-data.js'});
  for (const f of ['peak-meta-time.js', 'peak-sub-fix.js', 'peak-meta-res.js', 'peak-meta-cal.js']) vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), c, {filename: f});
  return {HFH: c.HFH, D: c.HFH.loadData(c.HFH_RAW), M: c.PEAK_META, CHEER: c.HFH.cheerTeam(c.HFH.cheerMax())};
}
const K = loadPeak(), HFH = K.HFH, T = t => Object.assign({}, t, {cheer: K.CHEER});
const onCourt = (t, id) => Object.values(t.slots).some(p => p && p.id === id);
const atk = K.M.atk.map(x => x.team), def = K.M.def.map(x => x.team);

ok(HFH.defaultCC().aoS2OppSetCd === true && HFH.defaultCC().kgS4OppBlockCd === false, 'Aones Regel ist in Peak an, Kageyamas ist vorbereitet und aus');
ok(!(HFH.PEAK_RULES_OFF || []).includes('aoS2OppSetCd'), 'aoS2OppSetCd steht nicht in HFH.PEAK_RULES_OFF');

// ---- Aone: erstes Zuspiel der Gegner nach seinem Skill-Aufschlag
// Abwehrteams mit Aone auf dem Feld gegen Angriffsteams, deren Zuspieler einen Zuspiel-Skill hat. cc = Regeln für beide Seiten.
function aone(cc, n) {
  const out = {serves: 0, firstSets: 0, skillSets: 0, otherSets: 0, otherSkill: 0};
  const dAone = def.filter(t => onCourt(t, 5203)).slice(0, 3), aSet = atk.filter(t => !onCourt(t, 5203)).slice(0, 6);
  for (const d of dAone) for (const a of aSet) for (let i = 0; i < n; i++) {
    const m = new HFH.PvP(K.D, T(a), T(d), K.M.rules, 1000 + i, {ccA: cc, ccB: cc});
    let wait = false;
    m.B.on('action', x => { if (x.type === 'serve') { wait = x.actor.id === 5203 && !!x.skill; if (wait) out.serves++; } });
    m.A.on('action', x => { if (x.type !== 'set') return; if (wait) { out.firstSets++; if (x.skill) out.skillSets++; wait = false; } else { out.otherSets++; if (x.skill) out.otherSkill++; } });
    m.run();
  }
  return out;
}
{
  const on = aone({}, 12), off = aone({aoS2OppSetCd: false}, 12);
  ok(on.serves >= 20 && on.firstSets >= 15, `Aone schlägt in den Testmatches ${on.serves}-mal mit dem Skill auf, ${on.firstSets}-mal folgt ein Zuspiel der Gegner`);
  ok(on.skillSets === 0, `an: Das erste Zuspiel danach ist nie ein Zuspiel-Skill (${on.skillSets} von ${on.firstSets}; Spiel 0 von 22)`);
  ok(off.firstSets >= 15 && off.skillSets / off.firstSets > 0.2, `aus: Das erste Zuspiel danach ist in ${off.skillSets} von ${off.firstSets} Fällen ein Zuspiel-Skill, wie bis 4.63.318`);
  ok(on.otherSets > 100 && on.otherSkill / on.otherSets > 0.2, `an: Nach anderen Aufschlägen kommt der Zuspiel-Skill weiter (${on.otherSkill} von ${on.otherSets})`);
}

// ---- Kageyama (UR): Block-Skills der gegnerischen vorderen Reihe nach seinem Dump
function kage(cc, n) {
  const out = {dumps: 0, front: 0, raised: 0, backSame: 0, back: 0};
  const dK = def.filter(t => onCourt(t, 1109)), aAny = atk.filter(t => !onCourt(t, 1109)).filter((_, i) => i % 5 === 0);
  for (const d of dK) for (const a of aAny) for (let i = 0; i < n; i++) {
    const m = new HFH.PvP(K.D, T(a), T(d), K.M.rules, 1000 + i, {ccA: cc, ccB: cc});
    const snap = () => m.A.court().flatMap(q => q.skills.filter(s => s.type === 'block').map(s => ({s, front: q.front, cd: s.cdLeft})));
    // the rule runs in the skill's own follow-up (after the events of the contact): compare right before and right after it
    const kg = m.B.players.find(q => q.id === 1109), dump = kg && kg.skills.find(s => s.slot === 'S4'), orig = dump && dump.after;
    if (dump) dump.after = (x, sim) => {
      const before = snap(); if (orig) orig(x, sim);
      out.dumps++;
      for (const b of before) { if (b.front) { out.front++; if (b.s.cdLeft === b.cd + 4) out.raised++; } else { out.back++; if (b.s.cdLeft === b.cd) out.backSame++; } }
    };
    m.run();
  }
  return out;
}
{
  const on = kage({kgS4OppBlockCd: true}, 8), off = kage({}, 8);
  ok(on.dumps >= 10 && on.front >= 5, `Regel eingeschaltet: Kageyama (UR) spielt in den Testmatches ${on.dumps}-mal [DUMP AND DOMINATE], dabei stehen ${on.front} Block-Skills in der gegnerischen vorderen Reihe`);
  ok(on.raised === on.front, `an: jeder Block-Skill der gegnerischen vorderen Reihe steht danach 4 höher (${on.raised} von ${on.front})`);
  ok(on.backSame === on.back, `an: Block-Skills der hinteren Reihe bleiben (${on.backSame} von ${on.back})`);
  ok(off.dumps >= 10 && off.front >= 5 && off.raised === 0, `aus (Standard): keine Abklingzeit ändert sich (${off.raised} von ${off.front})`);
}
console.log(bad ? `\n${bad} FEHLER` : '\nall ok'); process.exit(bad ? 1 : 0);
