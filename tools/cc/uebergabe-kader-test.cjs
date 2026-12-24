#!/usr/bin/env node
/* Ein gemessenes Team vom Hub in „Mein Account" ist nicht dein Besitz (23.12.2026): Dein Kader und dein Inventar bleiben, wie sie sind.
   node tools/cc/uebergabe-kader-test.cjs [hub-root]   (braucht playwright)
   - fehlende Karten, Memories und Potentials des Teams werden nicht zu eigenen, auch nicht über „Kopieren"
   - solange so ein Team offen ist, läuft alles, was dir gehört, mit deinem letzten eigenen Team weiter: Inventar, Karten bearbeiten, Potentials aus Bildern,
     Vorlagen, „Beste Teams aus meinem Inventar", „Zurücksetzen", und Vorschläge nehmen keinem Spieler seine Memory */
'use strict';
require('./uebergabe.cjs')(require('playwright').chromium, ({ open, ready, row, give, taken, ok }) => [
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
    const bild = async teil => { await p.evaluate(t => { window.teil = t; document.querySelectorAll('.toast').forEach(e => e.remove()); }, teil); await p.waitForSelector('#pmPicsIn', { state: 'attached' }); await p.setInputFiles('#pmPicsIn', { name: 'teil.png', mimeType: 'image/png', buffer: Buffer.from('x') }); await p.waitForTimeout(400); const t = await p.evaluate(() => [...document.querySelectorAll('.toast')].map(e => e.innerText).join(' | ')); await p.keyboard.press('Escape'); await p.waitForTimeout(200); return t; };
    const zahl = await (await seite('pot', '[data-ivc="5501"] .iv-pc')).textContent(), a = await da(); ok(a.solo === 1 && zahl === '6/6' && a.traegt === 'Precise Set', `Inventar, während ein gemessenes Team offen ist: dein Spieler trägt, was er in deinem letzten Team trägt (${zahl}) ` + JSON.stringify(a));
    // Fenster deiner eigenen Karte: neues Teil auf Platz II. Es gilt in Team 3 und im Kader, Team 1 behält seine Potentials
    const vibe = { slot: 'II', set: 'Power Vibe', lv: 9, main: await p.evaluate(() => HFH.POT_MAIN.II[0]), rolls: { crit: 5 } };
    await (await seite('chars', '[data-aicfg="5501"]')).click(); await bild(vibe); const z = await da(); ok(z.zwei.join() === 'Power Vibe+9,Power Vibe+9,Power Rise+12' && z.n === a.n + 1 && z.neu === 1, 'eigene Karte geändert: gilt in deinem Team und im Kader ' + JSON.stringify(z.zwei));
    // Karte, die in keinem Team steht, bekommt ein Teil, das ein anderer trägt: er gibt es ab, ihr altes liegt wieder im Inventar
    await (await seite('chars', '[data-aicfg="5601"]')).click(); await bild({ slot: 'III', set: 'Precise Set', lv: 12, main: await p.evaluate(() => HFH.POT_FIXED.III), rolls: { crit: 5 } }); const d = await da(); ok(d.drei.join() === '-,Precise Set+12' && d.alt === 6 && d.n === z.n, 'Teil von einem anderen Spieler: er gibt es ab, nichts verschwindet ' + JSON.stringify([d.drei, d.alt, z.n, d.n]));
    // Spieler im gemessenen Team: Das Teil landet im Inventar, einmal, und niemand legt dafür etwas ab
    await p.evaluate(() => HFH.ccApi().setNav('lineup', true)); await p.waitForTimeout(200); const boost = Object.assign({}, vibe, { lv: 6 }); let text = ''; for (let i = 0; i < 2; i++) { await p.locator('#court [data-kind="slot"][data-idx="1"]').first().click(); text = await bild(boost); }
    const e = await da(); ok(e.n === d.n + 1 && !/back in the inventory/i.test(text) && e.zwei.join() === z.zwei.join(), 'Teile aus eigenen Bildern im gemessenen Team landen im Inventar, einmal ' + JSON.stringify([d.n, e.n, text]));
    // „Zurücksetzen“ bei einem Spieler, den du auch selbst hast: gilt nur in diesem Reiter, deine Karte bleibt im Kader
    const [art, platz] = await p.evaluate(() => { const T = HFH.ccApi().S.team, i = [1, 2, 3, 4, 5, 6].find(k => T.slots[k].id === 5501); return i ? ['slot', i] : ['bench', T.bench.findIndex(q => q && q.id === 5501)]; }); await p.locator(`#court [data-kind="${art}"][data-idx="${platz}"]`).first().click(); await p.locator('#preset').click(); await p.locator('#presetok').click(); await p.waitForTimeout(200);
    const g = await da(), leer = await p.evaluate(([k, i]) => { const T = HFH.ccApi().S.team, x = (k === 'slot' ? T.slots : T.bench)[i]; return x.id === 5501 && !((x.pot || {}).slots || []).some(Boolean); }, [art, platz]); ok(leer && g.zwei.join() === z.zwei.join() && g.n === e.n, '„Zurücksetzen“ im gemessenen Team: deine eigene Karte bleibt, wie sie ist ' + JSON.stringify([leer, g.zwei, g.n])); await p.keyboard.press('Escape');
    // Zurück ins eigene Team: alles noch da. Reiter gelöscht: das eigene Team ist wieder offen
    const r = await p.evaluate(() => { const A = HFH.ccApi(), S = A.S; A.deleteTeam(S.cur); return S.teamName; }), f = await da(); ok(r === 'Mein Team 3' && f.zwei.join() === z.zwei.join() && f.drei.join() === d.drei.join() && f.n === e.n, `Reiter gelöscht: „${r}“ ist wieder offen, alle Änderungen sind noch da ` + JSON.stringify([f.zwei, f.drei, f.n])); await c.close(); }
  },

  async () => {
  // 9c) Was sonst noch vom offenen Reiter ausgeht. Eigenes Team (Team 1): sechs Karten und 5501 auf der Bank mit sechs eigenen Teilen
  const eigen = p => p.evaluate(() => { const A = HFH.ccApi(), S = A.S, D = HFH.DATA; A.rcPieces(); const base = x => x.name.replace(/\s*\(.*\)\s*$/, ''), da = new Set(['Toru Oikawa']), pick = pos => { const x = D.characters.find(c => c.pos === pos && c.rarity === 'SSR' && !da.has(base(c))); da.add(base(x)); return A.PL(x.id); };
    ['S', 'WS', 'MB', 'OP', 'WS', 'MB'].forEach((pos, i) => { S.team.slots[i + 1] = pick(pos); }); S.team.libero = pick('Li'); const o = A.PL(5501); o.lv = 71;
    o.pot = A.aiPotOf(HFH.POT_SLOTS.map((slot, j) => ({ uid: 'mein' + j, slot, set: 'Power Rise', lv: 12, main: (HFH.POT_MAIN[slot] || [])[0], rolls: { crit: 3 + j } }))); S.team.bench[0] = o; S.teamName = 'Mein Team'; A.save(); A.renderAll(); return Object.keys(S.roster).map(Number); });
  const klick = (p, sel) => p.evaluate(q => { const e = document.querySelector(q); if (!e) throw new Error('fehlt: ' + q); e.click(); }, sel);
  { const { c, p } = await open({ 'hfh:own': { v: 1, t: 1, chars: [5501] }, 'hfh:own:push': { t: 1 } }); await ready(p); await p.waitForTimeout(600); const kader = await eigen(p); await give(p, 5501); await taken(p); await p.waitForTimeout(300);
    // „Gespeicherte Charaktere“ in der Teamverwaltung: „Zurücksetzen“ meint deine Karte, nicht die im gemessenen Team
    const stand = () => p.evaluate(() => { const S = HFH.ccApi().S, q = S.roster[5501]; return [q ? q.lv : 0, S.profiles.mine.pots ? S.profiles.mine.pots.list.filter(x => /^mein/.test(x.uid)).length : 0]; }), vor = await stand();
    // Vorlage für die eigene Karte im eigenen Team: ihre Teile liegen danach im Inventar, auch wenn die Kopie im gemessenen Team sie noch trägt
    await p.evaluate(() => { const A = HFH.ccApi(), S = A.S; A.switchTeam(S.teams.findIndex(t => t.name === 'Mein Team')); }); await klick(p, '#court [data-kind="bench"][data-idx="0"]'); await p.waitForSelector('#ppot'); await klick(p, '#ppot'); await klick(p, '#ppotDD [data-pk^="g:"]'); await p.waitForTimeout(200); await p.keyboard.press('Escape');
    const teile = await stand(); ok(vor[0] === 71 && teile[1] === 6, 'Vorlage angelegt: deine sechs Teile liegen im Inventar, auch wenn ein gemessenes Team sie mitträgt ' + JSON.stringify([vor, teile]));
    // „Beste Teams aus meinem Inventar“: baut von deinem Team aus, nicht vom gemessenen
    await p.evaluate(() => { const A = HFH.ccApi(), S = A.S; A.switchTeam(S.teams.findIndex(t => t.solo)); }); await klick(p, '#ttBest'); await klick(p, '#btGo'); const neu = await p.waitForFunction(() => { const S = HFH.ccApi().S, t = S.teams[S.cur]; return /^(receive|annahme)$/i.test(t.name) && { von: !t.solo, karten: HFH.ccApi().teamMembers(t.team).map(q => q.id) }; }, null, { timeout: 20000 }).then(h => h.jsonValue()).catch(() => null);
    await p.waitForTimeout(300); await p.evaluate(() => { HFH.ccApi().setNav('coach'); }); await p.waitForSelector('#aiStop', { timeout: 15000 }).then(() => klick(p, '#aiStop')).catch(() => {}); await p.waitForFunction(() => !HFH.ccApi().locked(), null, { timeout: 60000 }); const nachher = await p.evaluate(() => Object.keys(HFH.ccApi().S.roster).map(Number));
    ok(neu && neu.von && neu.karten.every(id => kader.includes(id)) && nachher.every(id => kader.includes(id)), '„Beste Teams aus meinem Inventar“ startet mit deinem Team, keine fremde Karte kommt in den Kader ' + JSON.stringify([neu && neu.karten, nachher.filter(id => !kader.includes(id))]));
    await p.evaluate(() => { const A = HFH.ccApi(), S = A.S; A.switchTeam(S.teams.findIndex(t => t.solo)); A.setNav('io', true); }); await p.waitForTimeout(200); await klick(p, '[data-rres="5501"]'); await klick(p, '[data-rresok="5501"]'); await p.waitForTimeout(200); const weg = await p.evaluate(() => { const S = HFH.ccApi().S; return [!S.roster[5501], HFH.ccApi().teamMembers(S.team).filter(q => q.id === 5501 && !q.fresh).length]; });
    ok(weg[0] && weg[1] === 1, '„Zurücksetzen“ in der Liste „Gespeicherte Charaktere“ gilt deiner Karte, das gemessene Team bleibt ' + JSON.stringify(weg)); await c.close(); }

  // 9d) Geteiltes Team: „Werte übernehmen“ und zurück, dazwischen einen anderen Reiter gelöscht
  { const { c, p } = await open(); await ready(p); await eigen(p); await p.evaluate(() => { const A = HFH.ccApi(), S = A.S, T = A.clone(S.team); S.teams[1] = { name: 'Zweites', team: A.clone(S.team) }; T.guest = true; T.bench[0].lv = 22; S.teams.push({ name: 'Geteilt', team: T }, { name: 'Leer 1', team: A.emptyTeam() }); A.save(); A.switchTeam(S.teams.findIndex(t => t.name === 'Geteilt')); A.setNav('lineup'); A.renderAll(); });
    const lv = () => p.evaluate(() => { const S = HFH.ccApi().S; return [S.roster[5501].lv, S.teams[0].team.bench[0].lv]; }), vor = await lv(); await klick(p, '#guestTake'); await p.waitForTimeout(150); const mit = await lv();
    await p.evaluate(() => { const A = HFH.ccApi(), S = A.S; A.deleteTeam(S.teams.findIndex(t => t.name === 'Zweites')); A.renderAll(); }); await klick(p, '#guestBack'); await p.waitForTimeout(150); const nach = await lv(); ok(vor.join() === '71,71' && mit.join() === '22,22' && nach.join() === '71,71', 'Werte übernommen, anderen Reiter gelöscht, „Rückgängig“: deine Karte ist wieder wie vorher ' + JSON.stringify([vor, mit, nach])); await c.close(); }

  // 9e) Ein gemessenes Team trägt oft dieselbe Memory zweimal. Ein übernommener Vorschlag nimmt keinem Spieler seine Memory weg (nur Wechsel-Plan, rund 10 s)
  { const { c, p } = await open({ 'hfh-cc-sim-v1:impCats': { pot: false, mem: false, skill: false, roster: false, fresh: false, plan: true } }); await ready(p); const mems = () => p.evaluate(() => { const A = HFH.ccApi(), l = A.teamMembers(A.S.team).map(q => q.memory && q.memory.id).filter(Boolean); return [l.length, l.length - new Set(l).size]; });
    await give(p, 5501); await taken(p); await p.waitForSelector('#impStop', { state: 'attached', timeout: 60000 }); await klick(p, '#impStop'); await p.waitForTimeout(400); await p.evaluate(() => { const A = HFH.ccApi(); A.S.team.subs = []; A.save(); A.renderAll(); A.impStart(); }); const vor = await mems();
    const da = await p.waitForSelector('[data-impapply]', { state: 'attached', timeout: 90000 }).then(() => 1).catch(() => 0); if (da) await klick(p, '[data-impapply]'); await p.waitForTimeout(200); const nach = await mems(); ok(da && vor[1] > 0 && nach.join() === vor.join(), 'Vorschlag übernommen: jeder behält seine Memory ' + JSON.stringify([vor, nach])); await c.close(); }
  },
  // 11) „Für dich“ zeigt in Global auch Teams aus Japan, wenn sie dort mehr holen (me/sparen.js). Sie bringen ihre Messung aus Japan mit, nicht Standardwerte
  async () => {
    const { c, p } = await open(); await ready(p); await give(p, 5501, null, 'gl', Object.assign(row('jp', 5505), { from: 'jp' })); await taken(p);
    const x = await p.evaluate(() => { const A = HFH.ccApi(), T = A.S.team, J = A.ptTeam('jp', 5505, HFH.ccApi().S.teams[HFH.ccApi().S.cur].opp || 'quick'), z = t => [1, 2, 3, 4, 5, 6].map(k => t.slots[k]).concat(t.libero).map(q => [q.id, (q.pot || {}).set4 || '', (q.memory || {}).id || 0].join(':')).join(' ');
      return { reg: A.VER().v, da: z(T), soll: z(J), ausgestattet: Object.values(T.slots).filter(q => q.memory && q.pot).length }; });
    ok(x.reg === 'gl' && x.ausgestattet >= 5 && x.da === x.soll, 'Team aus Japan in Global: Potentials und Memories wie in Japan gemessen ' + JSON.stringify([x.reg, x.ausgestattet, x.da === x.soll])); await c.close();
  }
]);
