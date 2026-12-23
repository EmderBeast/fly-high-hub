#!/usr/bin/env node
/* Ein gemessenes Team vom Hub in „Mein Account" ist nicht dein Besitz (23.12.2026): Dein Kader und dein Inventar bleiben, wie sie sind.
   node tools/cc/uebergabe-kader-test.cjs [hub-root]   (braucht playwright)
   - fehlende Karten, Memories und Potentials des Teams werden nicht zu eigenen, auch nicht über „Kopieren"
   - solange so ein Team offen ist, läuft alles, was dir gehört, mit deinem letzten eigenen Team weiter: Inventar, Karten bearbeiten, Potentials aus Bildern */
'use strict';
require('./uebergabe.cjs')(require('playwright').chromium, ({ open, ready, give, taken, ok }) => [
  async () => {
  // 9) „Für dich" in „Mein Account": Das Team ist gemessen, nicht dein Besitz. Einmal mit einer eigenen Karte, einmal ganz ohne
  for (const eigene of [[5501], null]) { const { c, p } = await open(eigene ? { 'hfh:own': { v: 1, t: 1, chars: eigene }, 'hfh:own:push': { t: 1 } } : {}); await ready(p); await p.waitForTimeout(600); const vor = await p.evaluate(() => JSON.stringify(HFH.ccApi().S.profiles.mine.roster)); await give(p, 5501); await taken(p); await p.waitForTimeout(300);
    const inv = await p.evaluate(() => { const A = HFH.ccApi(), S = A.S, m = A.aiOwnMems().size, t = A.rcPieces().length, o = S.profiles.mine.own || {}; A.save(); return { prof: S.prof, team: A.teamMembers(S.team).length, chars: o.chars, mems: Object.keys(o.mems || {}).length, m, t }; });
    ok(inv.prof === 'mine' && inv.team > 6 && String(inv.chars) === String(eigene || []) && !inv.mems && !inv.m && !inv.t, `„Für dich" ${eigene ? 'mit einer eigenen Karte' : 'ohne eigene Karten'}: fehlende Karten, Memories und Potentials zählen nicht als deine ` + JSON.stringify(inv));
    const k = await p.evaluate(async () => { const A = HFH.ccApi(), S = A.S, team = JSON.stringify(A.simTeamOf(S.team)); A.setNav('io', true); await new Promise(r => setTimeout(r, 300)); document.querySelector('#tsave').click(); await new Promise(r => setTimeout(r, 300)); A.save(); return { name: S.teamName, hub: S.teams[S.cur].hub || 0, gleich: JSON.stringify(A.simTeamOf(S.team)) === team, m: A.aiOwnMems().size, t: A.rcPieces().length }; });
    const nach = await p.evaluate(() => JSON.stringify(HFH.ccApi().S.profiles.mine.roster)); ok(/ \(2\)$/.test(k.name) && !k.hub && k.gleich && !k.m && !k.t && vor === nach, `eine Kopie davon (${k.name}) lässt den Kader, wie er war ` + JSON.stringify([k, vor.length, nach.length])); await c.close(); }
  },

  async () => {
  // 9b) Dein eigenes Inventar, während so ein Team offen ist: Alles läuft weiter, als wäre das eigene Team offen, aus dem du kommst (hier Team 3). Das Lesen der Bilder ist nachgestellt
  { const { c, p } = await open({ 'hfh:own': { v: 1, t: 1, chars: [5501, 5601] }, 'hfh:own:push': { t: 1 } }); await ready(p); await p.waitForTimeout(600);
    await p.evaluate(() => { const A = HFH.ccApi(), S = A.S, teile = (n, set) => HFH.POT_SLOTS.map((slot, j) => ({ uid: n + j, slot, set, lv: 12, main: (HFH.POT_MAIN[slot] || [])[0], rolls: { crit: 3 + j } })), mit = (id, n, set) => { const pl = A.clone(S.roster[id] || A.PL(id)); pl.pot = A.aiPotOf(teile(n, set)); return pl; };
      S.team.slots[1] = mit(5501, 'eins', 'Power Rise'); S.teamName = 'Mein Team 1'; A.save(); A.switchTeam(2); S.team.slots[2] = mit(5501, 'drei', 'Precise Set'); S.teamName = 'Mein Team 3'; A.save(); S.roster[5601] = mit(5601, 'nur', 'Sharp Sense'); A.save();
      HFH.POTREAD = { readFile: async () => ({ ok: true, issues: [], piece: window.teil }) }; });
    await give(p, 5501); await taken(p); await p.waitForTimeout(300);
    const da = () => p.evaluate(() => { const A = HFH.ccApi(), S = A.S, l = A.rcPieces(), t3 = S.teams.find(t => t.name === 'Mein Team 3').team.slots[2], t1 = S.teams.find(t => t.name === 'Mein Team 1').team.slots[1], sl = (q, i) => { const x = q && q.pot && q.pot.slots && q.pot.slots[i]; return x ? x.set + '+' + x.lv : '-'; };
      return { solo: S.teams[S.cur].solo, n: l.length, traegt: [...new Set(l.filter(q => q.char === 5501).map(q => q.set))].join(), zwei: [sl(t3, 1), sl(S.roster[5501], 1), sl(t1, 1)], drei: [sl(t3, 2), sl(S.roster[5601], 2)], alt: l.filter(q => q.set === 'Sharp Sense').length, neu: l.filter(q => q.set === 'Power Vibe' && q.lv === 9).length }; });
    const seite = async (tab, sel) => { await p.evaluate(() => HFH.ccApi().setNav('inv', true)); await p.waitForTimeout(150); await p.locator(`[data-ivtab=${tab}]`).click(); await p.waitForTimeout(150); return p.locator(sel).first(); };
    const bild = async teil => { await p.evaluate(t => { window.teil = t; }, teil); await p.waitForSelector('#pmPicsIn', { state: 'attached' }); await p.setInputFiles('#pmPicsIn', { name: 'teil.png', mimeType: 'image/png', buffer: Buffer.from('x') }); await p.waitForTimeout(400); const t = await p.evaluate(() => [...document.querySelectorAll('.toast')].map(e => e.innerText).join(' | ')); await p.keyboard.press('Escape'); await p.waitForTimeout(200); return t; };
    const zahl = await (await seite('pot', '[data-ivc="5501"] .iv-pc')).textContent(), a = await da(); ok(a.solo === 1 && zahl === '6/6' && a.traegt === 'Precise Set', `Inventar, während ein gemessenes Team offen ist: dein Spieler trägt, was er in deinem letzten Team trägt (${zahl}) ` + JSON.stringify(a));
    // Fenster deiner eigenen Karte: neues Teil auf Platz II. Es gilt in Team 3 und im Kader, Team 1 behält seine Potentials
    const vibe = { slot: 'II', set: 'Power Vibe', lv: 9, main: await p.evaluate(() => HFH.POT_MAIN.II[0]), rolls: { crit: 5 } };
    await (await seite('chars', '[data-aicfg="5501"]')).click(); await bild(vibe); const z = await da(); ok(z.zwei.join() === 'Power Vibe+9,Power Vibe+9,Power Rise+12' && z.n === a.n + 1 && z.neu === 1, 'eigene Karte geändert: gilt in deinem Team und im Kader ' + JSON.stringify(z.zwei));
    // Karte, die in keinem Team steht, bekommt ein Teil, das ein anderer trägt: er gibt es ab, ihr altes liegt wieder im Inventar
    await (await seite('chars', '[data-aicfg="5601"]')).click(); await bild({ slot: 'III', set: 'Precise Set', lv: 12, main: await p.evaluate(() => HFH.POT_FIXED.III), rolls: { crit: 5 } }); const d = await da(); ok(d.drei.join() === '-,Precise Set+12' && d.alt === 6 && d.n === z.n, 'Teil von einem anderen Spieler: er gibt es ab, nichts verschwindet ' + JSON.stringify([d.drei, d.alt, z.n, d.n]));
    // Spieler im gemessenen Team: Das Teil landet im Inventar, einmal, und niemand legt dafür etwas ab
    await p.evaluate(() => HFH.ccApi().setNav('lineup', true)); await p.waitForTimeout(200); const boost = Object.assign({}, vibe, { lv: 6 }); let text = ''; for (let i = 0; i < 2; i++) { await p.locator('#court [data-kind="slot"][data-idx="1"]').first().click(); text = await bild(boost); }
    const e = await da(); ok(e.n === d.n + 1 && !/back in the inventory/i.test(text) && e.zwei.join() === z.zwei.join(), 'Teile aus eigenen Bildern im gemessenen Team landen im Inventar, einmal ' + JSON.stringify([d.n, e.n, text]));
    // Zurück ins eigene Team: alles noch da. Reiter gelöscht: das eigene Team ist wieder offen
    const r = await p.evaluate(() => { const A = HFH.ccApi(), S = A.S; A.deleteTeam(S.cur); return S.teamName; }), f = await da(); ok(r === 'Mein Team 3' && f.zwei.join() === z.zwei.join() && f.drei.join() === d.drei.join() && f.n === e.n, `Reiter gelöscht: „${r}“ ist wieder offen, alle Änderungen sind noch da ` + JSON.stringify([f.zwei, f.drei, f.n])); await c.close(); }
  }
]);
