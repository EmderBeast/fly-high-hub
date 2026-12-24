/* HFH Simulator – kit framework: generic skill parsing + helpers for hand-written kits. */
(function (root) {
'use strict';
const HFH = root.HFH;
HFH.KITS = HFH.KITS || {};

const STAT_WORDS = [
  [/basic stats|base stats/i, 'Basic'], [/power attack|power atk/i, 'Power'], [/quick attack|quick atk/i, 'Quick'],
  [/attack technique|atk technique/i, 'AtkTech'], [/defense technique|def technique/i, 'DefTech'],
  [/awareness/i, 'Awareness'], [/reflex/i, 'Reflex'], [/strength/i, 'Strength'], [/spirit/i, 'Spirit'],
  [/receive/i, 'Receive'], [/block/i, 'Block'], [/serve/i, 'Serve'], [/save/i, 'Save'], [/\bset\b/i, 'Set']
];
HFH.statWord = function (txt) { for (const [re, s] of STAT_WORDS) if (re.test(txt)) return s; return null; };

// detect the action of an active skill from tags and text
HFH.detectAction = function (sk) {
  const tags = sk.tags || [];
  const d = (sk.desc || '');
  const m = d.match(/performs? (?:a|an|one)? ?([A-Za-z\- ]+?) (?:with|skill with)/i);
  const w = m ? m[1].toLowerCase() : '';
  if (/setter dump/.test(w) || tags.includes('Setter Dump')) return {type: 'dump'};
  if (/serve/.test(w)) return {type: 'serve'};
  if (/quick/.test(w) || /freak/.test(w)) return {type: 'spike', sub: 'quick'};
  if (/spike|attack|cross|smash/.test(w)) return {type: 'spike', sub: /quick/.test(w) ? 'quick' : 'power'};
  if (/block/.test(w)) return {type: 'block'};
  if (/receive|dig/.test(w)) return {type: 'receive'};
  if (/save/.test(w)) return {type: 'save'};
  if (/\bset\b/.test(w)) return {type: 'set'};
  if (tags.includes('Serve')) return {type: 'serve'};
  if (tags.includes('Quick Attack')) return {type: 'spike', sub: 'quick'};
  if (tags.includes('Power Attack')) return {type: 'spike', sub: 'power'};
  if (tags.includes('Block')) return {type: 'block'};
  if (tags.includes('Receive')) return {type: 'receive'};
  if (tags.includes('Save')) return {type: 'save'};
  if (tags.includes('Set')) return {type: 'set'};
  return null;
};
// index of the parameter that holds the main power percentage
HFH.powerParamIndex = function (desc) {
  const m = desc.match(/with (?:power equal to )?\{(\d+)\}%/i) || desc.match(/\{(\d+)\}% (?:of )?(?:his |her |their )?[A-Za-z ]*?stat/i);
  return m ? +m[1] : null;
};

// build skills from data for one player
HFH.buildSkills = function (p) {
  const out = [];
  for (const slot of ['S1', 'S2', 'S3', 'S4']) {
    const sk = p.ch.skills[slot]; if (!sk) continue;
    const tags = sk.tags || [];
    const active = slot === 'S4' || tags.includes('Active') || tags.includes('Ultimate');
    if (!active || tags.includes('Passive')) continue;
    const act = HFH.detectAction(sk); if (!act) continue;
    const pi = HFH.powerParamIndex(sk.desc);
    // no cooldown in the data (R and N cards): ultimates 8, block ultimates 12 as on every higher rarity, other actives 6
    const def = {slot, name: sk.name || slot, type: act.type, sub: act.sub, cd: sk.cd || (slot === 'S4' ? (act.type === 'block' && sk.cd == null ? 12 : 8) : 6), ult: slot === 'S4' || tags.includes('Ultimate'),
      pct: pi == null ? () => 150 : () => p.P(slot, pi)};
    const stam = sk.desc.match(/consumes \{(\d+)\} (?:additional|extra) stamina/i);
    if (stam) def.stamina = p.P(slot, +stam[1]);
    else { const st2 = sk.desc.match(/consumes (\d+) (?:additional|extra) stamina/i); if (st2) def.stamina = +st2[1]; }
    out.push(new HFH.Skill(p, def));
  }
  return out;
};

// very small generic parser for unconditional self stat boosts in passive text
HFH.genericPassives = function (p, sim) {
  const n = p.name.replace(/[()]/g, '.');
  for (const slot of ['S1', 'S2', 'S3', 'S4', 'R2', 'R4']) {
    if (!p.has(slot)) continue;
    const sk = p.ch.skills[slot];
    const clauses = sk.desc.replace(/\\n/g, ';').split(/;|\. /);
    const done = new Set();
    for (const c of clauses) if (HFH.genericTeamClause(p, sim, slot, c)) done.add(c);
    for (const c of clauses) {
      if (done.has(c)) continue;
      if (/\bwhen|\bif\b|while|for every|each time|after|during|chance|until|lasting|stack|opponent|your side|your players|teammate/i.test(c)) continue;
      const m = c.match(/(?:increases? (?:the )?(?:equipper's |[A-Z][A-Z'\. \-()]+?'s )?([A-Za-z\/ ]+?)(?: stat| stats)? by \{(\d+)\}%)|(?:'s ([A-Za-z\/ ]+?)(?: stat| stats)? increases? by \{(\d+)\}%)/);
      if (!m) continue;
      const word = m[1] || m[3]; const idx = +(m[2] || m[4]);
      const words = word.split(/ and |\/|, /);
      for (const w of words) { const st = HFH.statWord(w); if (st) sim.addBuff(p, 'gen:' + slot + ':' + st, st, p.P(slot, idx), {src: slot}); }
      const rest = c.slice(c.indexOf(m[0]) + m[0].length);
      for (const mm of rest.matchAll(/(?:,| and) ([A-Za-z\/ ]+?)(?: stat| stats)? by \{(\d+)\}%/g)) { const st = HFH.statWord(mm[1]); if (st) sim.addBuff(p, 'gen:' + slot + ':' + st + ':2', st, p.P(slot, +mm[2]), {src: slot}); }
    }
  }
};

// generic team effects: "While X is on the court / in the front row, increases ... by {n}%"
const ACT_WORD = [[/power spike/i, a => a.type === 'spike' && a.sub === 'power'], [/quick spike/i, a => a.type === 'spike' && a.sub === 'quick'], [/spike/i, a => a.type === 'spike'],
  [/block/i, a => a.type === 'block'], [/receiv/i, a => a.type === 'receive'], [/sav/i, a => a.type === 'save'], [/serv/i, a => a.type === 'serve'], [/set/i, a => a.type === 'set']];
HFH.genericTeamClause = function (p, sim, slot, c) {
  c = c.replace(/[’‘]/g, "'");
  const head = c.match(/^\s*(?:\[L[Vv]\.\{0\}\]:\s*)?While .+? is (on the court|in the front row|in the back row),\s*(.+)$/i);
  if (!head) return false;
  const where = head[1].toLowerCase(), body = head[2];
  if (/\bwhen\b|\bif\b|for every|each time|after|during|chance|until|lasting|stack|opponent|behind|ahead|lead/i.test(body)) return false;
  const selfOk = () => where === 'on the court' ? p.onCourt : where === 'in the front row' ? p.front : p.back;
  const rowOf = t => /back row/i.test(t) ? (q => q.back) : /front row/i.test(t) ? (q => q.front) : (q => q.onCourt);
  const typeOf = t => { const mm = t.match(/(Power|Quick Attack|Quick|Block|Receive|Serve|Set)[- ]type/i); if (!mm) return null; const w = mm[1].toLowerCase().replace(' attack', ''); return q => q.specialty.includes(w); };
  let t = body.match(/^increases the power of ([A-Za-z ]+?) skills used by your ([A-Za-z ]+?-type) players by \{(\d+)\}% of their ([A-Za-z ]+?) stats?\.?\s*$/i);
  if (t) {
    const act = ACT_WORD.find(([re]) => re.test(t[1])), ty = typeOf(t[2]), st = HFH.statWord(t[4]);
    if (act && ty && st) { const f = act[1], idx = +t[3]; sim.on('preAction', a => { if (selfOk() && a.isSkill && ty(a.actor) && f(a)) a.bonus.push({ref: st, pct: p.P(slot, idx)}); }, p); return true; }
  }
  t = body.match(/^increases (?:the )?([A-Za-z\/ ]+?) of your ([A-Za-z ]+?-type) players by \{(\d+)\}%\.?\s*$/i);
  if (t) {
    const ty = typeOf(t[2]); let any = false;
    if (ty) for (const w of t[1].split(/ and |\/|, /)) { const st = HFH.statWord(w); if (!st) continue; any = true; sim.aura({stat: st, val: p.P(slot, +t[3]), mode: 'pct', on: q => selfOk() && q.onCourt && ty(q)}); }
    if (any) return true;
  }
  t = body.match(/^increases ([A-Za-z ]+?) power by \{(\d+)\}% of the [a-z ]+?'s ([A-Za-z ]+?) stats?\.?\s*$/i);
  if (t) {
    const act = ACT_WORD.find(([re]) => re.test(t[1])), st = HFH.statWord(t[3]);
    if (act && st) { const f = act[1], idx = +t[2]; sim.on('preAction', a => { if (selfOk() && a.actor.onCourt && f(a)) a.bonus.push({ref: st, pct: p.P(slot, idx)}); }, p); return true; }
  }
  let m = body.match(/^increases (?:the )?([A-Za-z\/ ]+?) power of (?:your side's |your )?((?:back|front) row )?players by \{(\d+)\}% of their ([A-Za-z ]+?) stats?\.?\s*$/i)
    || body.match(/^increases (?:your side's |your )((?:back|front) row )?(?:players' )?([A-Za-z\/ ]+?) power by \{(\d+)\}% of (?:each player's|their|the [a-z ]+?'s|each [a-z ]+?'s) ([A-Za-z ]+?) stats?\.?\s*$/i);
  if (m) {
    const actW = /power of/i.test(body) ? m[1] : m[2], rowW = /power of/i.test(body) ? (m[2] || '') : (m[1] || '');
    const idx = +m[3], st = HFH.statWord(m[4]); const act = ACT_WORD.find(([re]) => re.test(actW));
    if (!st || !act) return false;
    const who = rowOf(rowW), f = act[1];
    sim.on('preAction', a => { if (selfOk() && who(a.actor) && f(a)) a.bonus.push({ref: st, pct: p.P(slot, idx)}); }, p);
    return true;
  }
  m = body.match(/^increases (?:the )?([A-Za-z\/ ]+?)(?: stats?)? of (?:all )?(?:the )?(players on your side|your side's (?:back|front) row players|your side's players|your players|players on the court)(?: on the court)? by \{(\d+)\}%\.?\s*$/i)
    || body.match(/^increases (your side's |your )((?:back|front) row )?players' ([A-Za-z\/ ]+?)(?: stats?)? by \{(\d+)\}%\.?\s*$/i);
  if (m) {
    const of = /^increases (?:the )?[A-Za-z\/ ]+?(?: stats?)? of /i.test(body);
    const statW = of ? m[1] : m[3], rowW = of ? m[2] : (m[2] || ''), idx = +(of ? m[3] : m[4]);
    const who = rowOf(rowW); let any = false;
    for (const w of statW.split(/ and |\/|, /)) { const st = HFH.statWord(w); if (!st) continue; any = true; sim.aura({stat: st, val: p.P(slot, idx), mode: 'pct', on: q => selfOk() && who(q)}); }
    return any;
  }
  return false;
};

HFH.applyKit = function (p, sim) {
  p.skills = HFH.buildSkills(p);
  const kit = HFH.KITS[p.id];
  if (kit) { p.kitKind = 'full'; kit(HFH.kitApi(p, sim)); }
  else { p.kitKind = 'generic'; HFH.genericPassives(p, sim); }
  { const t = HFH.CD_TABLE && HFH.CD_TABLE[p.id]; if (t && sim.cc[t.rule]) for (const s of p.skills) if (s.slot === t.slot) s.baseCd = t.cd; }   // 4.63.300
  // a skill that still needs training (S3 at level 0) cannot be used in the match
  if (p.skillLv && +p.skillLv.S3 === 0) for (const s of p.skills) if (s.slot === 'S3') s.enabled = false;
  // a skill switched off for the skill value panel (cfg.off): its active part is not used either
  if (p.cfg && p.cfg.off) for (const s of p.skills) if (p.cfg.off.includes(s.slot)) s.enabled = false;
  // default attack type for "smart" attacker choice
  if (!p.spikeSub) {
    const sp = p.skills.find(s => s.type === 'spike');
    p.spikeSub = sp ? sp.sub : (p.base.Quick > p.base.Power ? 'quick' : 'power');
  }
};

// ----------------------------------------------------------------- kit API
const slotsIn = f => typeof f === 'function' ? (String(f).match(/\b(?:P|has)\('[SR]\d'/g) || []).map(x => x.slice(-3, -1)) : [];
HFH.kitApi = function (p, sim) {
  // which skill a buff or aura belongs to (4.63.288, the user: "bei sowas soll auch immer der skill oder wie auch immer ob bond oder
  // resonance angegeben werden"): only for the match window and the sub lists (opts.explain / opts.slotTrack), the slots whose
  // numbers (P) an aura reads when it is worked out, else the ones read while it was set up; a buff gets the slot of the last
  // number its player read before it is given (its value; Sim.addBuff). The search runs without it.
  // Rule exhNoPassive needs the slots only for the cards that keep some of them while exhausted (HFH.EXH_TAB.frei).
  const exT = sim.cc && sim.cc.exhNoPassive ? HFH.exhTabOf(sim.cc) : null;
  const track = !!(sim.opts && (sim.opts.slotTrack || sim.opts.explain)) || !!(exT && exT.frei[p.id]);
  let pend = new Set(), live = null;
  const k = {
    p, sim,
    P: (slot, i) => { if (track) { const s = live || pend; if (s.last !== slot) { s.add(slot); s.last = slot; } p._lastSlot = slot; } return p.P(slot, i); },
    has: slot => { const h = p.has(slot); if (h && track) (live || pend).add(slot); return h; },
    sk: slot => p.skills.find(s => s.slot === slot),
    on: (evt, fn) => sim.on(evt, fn, p),
    buff: (t, key, stat, val, o) => sim.addBuff(t, key, stat, val, o),
    self: (key, stat, val, o) => sim.addBuff(p, key, stat, val, o),
    pb: (t, key, val, o) => sim.addPB(t, key, val, o),
    aura: (def) => {
      const a = sim.aura({stat: def.stat, val: def.val, mode: def.mode || 'pct', on: q => (!def.when || def.when(q)) && (!def.who || def.who(q)), bench: def.bench});
      // the slots named in the aura's own functions count from the start (4.63.323): before, a slot behind a condition (Bokuto UR:
      // "fired ? P('S3', 1) : 0") was only known after the first reading, so rule exhNoPassive judged the same aura differently
      // depending on which stats had been read before, and the breakdown (opts.explain) could change the result
      if (track) { const reg = pend, ev = new Set([...slotsIn(def.val), ...slotsIn(def.who), ...slotsIn(def.when)].filter(x => p.has(x))); pend = new Set(); const val = a.val;
        if (typeof val === 'function') a.val = q => { const o = live; live = ev; try { return val(q); } finally { live = o; } };
        a.on = q => { const o = live; live = ev; try { return (!def.when || def.when(q)) && (!def.who || def.who(q)); } finally { live = o; } };
        Object.defineProperty(a, 'src', {get: () => [...(ev.size ? ev : reg)].join('/'), configurable: true}); }
      return a; },
    court: () => sim.court(), all: () => sim.players, front: () => sim.frontRow(), back: () => sim.backRow(),
    onc: () => p.onCourt,
    mine: a => a.actor === p,
    skill: (def) => { const s = new HFH.Skill(p, def); p.skills.push(s); return s; },
    replace: (slot, def) => { p.skills = p.skills.filter(s => s.slot !== slot); const s = new HFH.Skill(p, Object.assign({slot}, def)); p.skills.push(s); return s; },
    note: t => p.notes.push(t)
  };
  return k;
};

HFH.isSpike = a => a.type === 'spike';
HFH.isPower = a => a.type === 'spike' && a.sub === 'power';
HFH.isQuick = a => a.type === 'spike' && a.sub === 'quick';
HFH.blockTypes = p => p.specialty.includes('block');
HFH.hasBlockSkill = p => p.skills.some(s => s.type === 'block');
// A block skill for texts like Aone AS's ("your players' block skills ... finish / enter cooldown"): a skill of type block or, with the
// rule blockTagSkills, a skill whose slot has the Block tag in the data. That only adds Korai's Versatile / Omni Attacks: one skill
// with the tags Serve, Receive and Block that the simulator splits into a serve, a receive and a block skill.
HFH.isBlockSkill = (s, sim) => s.type === 'block' || (!!sim && !!sim.cc.blockTagSkills && !!s.p && !!s.p.ch && !!s.p.ch.skills[s.slot] && (s.p.ch.skills[s.slot].tags || []).includes('Block'));

})(typeof window !== 'undefined' ? window : globalThis);
