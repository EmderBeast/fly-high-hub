#!/usr/bin/env node
/* Was nach der Übergabe eines Teams an den CC-Simulator im Bild ist (23.12.2026).
   node tools/cc/uebergabe-bild-test.cjs [hub-root]   (braucht playwright)
   - der Simulator ist in der Hülle schon geladen: der Kasten „Team gegen Team" ist nach dem Wechsel im Bild, auch auf langsamen Geräten
   - auf anderen Seiten des Simulators steht er nicht
   - die Vorschlagsliste kommt ins Bild, wenn sie fertig ist; wer selbst scrollt oder abbricht, bleibt, wo er ist */
'use strict';
require('./uebergabe.cjs')(require('playwright').chromium, ({ open, ready, kurz, give, taken, done, ok }) => [
  async () => {
  // 8) In der Hülle: Simulator schon geladen, dann Vergleich
  for (const [w, h] of [[1280, 720], [390, 844]]) { const { c, p } = await open({}, '/index.html#cc/lineup'); await p.setViewportSize({ width: w, height: h }); const fr = async re => { for (let i = 0; i < 200; i++) { const f = p.frames().find(f => re.test(f.url())); if (f) return f; await p.waitForTimeout(50); } };
    const cc = await fr(/\/cc\//); await ready(cc); await p.evaluate(() => { location.hash = '#me/compare/5501-5902'; }); const me = await fr(/\/me\//); await me.waitForSelector('[data-act=test], [data-vs=test], .vs-test button', { timeout: 20000 }).catch(() => {}); const btn = me.locator('button', { hasText: /simulator/i }).first(); await btn.click();
    await done(cc); await p.waitForTimeout(1200); const r = await cc.evaluate(() => { const q = document.getElementById('duel').getBoundingClientRect(); return { top: Math.round(q.top), h: Math.round(q.height), ih: innerHeight, hash: parent.location.hash }; });
    ok(r.h > 150 && r.top > -40 && r.top < r.ih * 0.6, `${w} Pixel, Simulator war schon geladen: der Kasten ist im Bild ` + JSON.stringify(r)); await c.close(); }

  // 8c) Über das Menü auf eine andere Seite, während gespielt wird: Dort hat der Kasten nichts zu suchen
  { const { c, p } = await open(); await ready(p); await give(p, 5501, 5902); await p.waitForFunction(() => HFH.duellState(), null, { timeout: 30000 }); await p.evaluate(() => HFH.ccApi().setNav('inv', true)); await done(p); await p.waitForTimeout(900);
    const r = await p.evaluate(() => ({ y: Math.round(scrollY), da: document.getElementById('duel').getClientRects().length })), z = await p.evaluate(async () => { HFH.ccApi().setNav('lineup', true); await new Promise(q => setTimeout(q, 200)); return document.getElementById('duel').getClientRects().length; }); ok(r.y === 0 && !r.da && z === 1, 'andere Seite, während gespielt wird: sie bleibt oben, der Kasten steht nur bei der Aufstellung ' + JSON.stringify([r, z])); await c.close(); }

  // 8b) Langsames Gerät: Der Simulator lädt erst, und die Hülle öffnet seine Seite nach der Übergabe. Dabei springt er nach oben. Der Kasten kommt wieder ins Bild, aber nicht mehr, sobald jemand selbst scrollt.
  // Erst springen, wenn das Mausrad bei der Seite angekommen ist: Auf dem langsamen GitHub-Rechner kam es am 01.01.2027 danach an, dann hatte für die Seite noch niemand selbst gescrollt (y 608)
  for (const selbst of [false, true]) { const { c, p } = await open(); await ready(p); await give(p, 5501, 5902); await p.waitForFunction(() => HFH.duellState(), null, { timeout: 30000 }); await p.waitForTimeout(150); if (selbst) { await p.evaluate(() => { window.rad = new Promise(r => addEventListener('wheel', r, { once: true, passive: true })).then(() => 1); }); await p.mouse.move(600, 400); await p.mouse.wheel(0, 30); await p.evaluate(() => window.rad); } await p.evaluate(() => window.scrollTo(0, 0)); await done(p); await p.waitForTimeout(1000);
    const r = await p.evaluate(() => { const q = document.getElementById('duel').getBoundingClientRect(); return { top: Math.round(q.top), y: Math.round(scrollY), ih: innerHeight }; });
    ok(selbst ? r.y < 60 : r.top > -60 && r.top < r.ih * 0.7, selbst ? 'selbst gescrollt, während gespielt wird: die Seite springt nicht ' + JSON.stringify(r) : 'die Seite springt nach der Übergabe nach oben: der Kasten kommt wieder ins Bild ' + JSON.stringify(r)); await c.close(); }
  },

  async () => {
  // 11) Scrollen zur Vorschlagsliste: nur, wenn sie fertig ist und niemand selbst gescrollt hat. Die Seite fragt alle 500 ms nach, hier schneller; nur Vorschläge zum Wechsel-Plan, kurze Matches
  { const { c, p } = await open({ 'hfh-cc-sim-v1:impCats': { pot: false, mem: false, skill: false, roster: false, fresh: false, plan: true } }, '/cc/index.html', () => { const si = window.setInterval.bind(window); window.setInterval = (f, ms, ...a) => si(f, ms === 500 ? 10 : ms, ...a); }); await ready(p); await kurz(p);
    const sucht = () => p.waitForSelector('#impStop', { state: 'attached', timeout: 60000 }).then(() => p.waitForTimeout(900)), oben = () => p.evaluate(() => window.scrollTo(0, 0)), y = () => p.evaluate(() => Math.round(scrollY)), listeOben = () => p.evaluate(() => Math.round(document.getElementById('imp').getBoundingClientRect().top)), fertig = () => p.waitForFunction(() => !document.getElementById('impStop'), null, { timeout: 120000 }).then(() => p.waitForTimeout(900));
    await give(p, 5501); await sucht(); await p.evaluate(() => document.getElementById('impStop').click()); await oben(); await p.waitForTimeout(3600); ok(await y() === 0, 'Suche abgebrochen: die Seite bleibt oben stehen ' + await y());
    // Lev TE und Korai WS: Ihre Teams gewinnen in diesen kurzen Matches durch einen Platztausch über 25 %, da gibt es auch nach neuen Regeln im Simulator einen Vorschlag. Ohne Vorschlag bleibt die Seite mit Absicht stehen
    const zeilen = () => p.evaluate(() => document.querySelectorAll('#imp .imp-row').length);
    await give(p, 5802); await taken(p); await sucht(); await oben(); await fertig(); const t1 = await listeOben(), n1 = await zeilen(); ok(n1 > 0 && await y() > 0 && t1 > -60 && t1 < 640, `Suche fertig, ${n1} Vorschläge: die Liste ist im Bild ` + JSON.stringify([await y(), t1]));
    await give(p, 5601); await taken(p); await sucht(); await oben(); await p.mouse.move(400, 300); await p.mouse.wheel(0, 40); await p.waitForTimeout(400); const vorher = await y(); await fertig(); const n2 = await zeilen(); ok(n2 > 0 && await y() === vorher, `selbst gescrollt, während gesucht wird (${n2} Vorschläge): die Seite springt nicht ` + JSON.stringify([vorher, await y()])); await c.close(); }
  }
]);
