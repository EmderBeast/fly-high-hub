// Seite /client/review/: die Sätze des Prüfers stehen verständlich auf Deutsch da (Emders Frage 20.12.2026: "was heißt 2 of 9 effects fit?").
// Run: node tools/tests/review-test.cjs [Bild.png]   (braucht playwright)
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const HTML = fs.readFileSync(path.join(__dirname, '..', '..', 'client', 'review', 'index.html'), 'utf8'), SEITE = fs.readFileSync(path.join(__dirname, '..', '..', 'client', 'seite.js'), 'utf8');
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const never = 'our reading of the tables does not give this effect in the match', row = (k, why, lines = []) => ({ id: 101, k, nm: 'Card', ti: 'Skill', srv: 'gl', t: 1797738000000, why, lines });
const items = [
  row('c1601:S2', `2 of 9 effects fit, the others: ${never}`, ['touch 12: Serve +5% on card 1601 (buff 16012111); the tables do not give it in this match', 'touch 3: effect on the team (buff 1); the tables give it at touch 5, 6']),
  row('c1601:S3', `8 effects came, but: ${never}`), row('b1184', '20 markers of the skill came as expected, its effect itself did not show'),
  row('c1:S1', 'lasts 2 instead of 1 (buff 5)'), row('c2:S1', 'used, but the power differs in 1 of 3'), row('c3:S1', 'used, no power sent with it'),
  row('c4:S1', 'the checker does not know this test'), row('c5:S1', 'the checker could not read this match'),
  row('c6:S1', '3 of 4 effects fit, the others: another moment than the tables say'), row('c7:S1', '3 of 4 effects fit, the others: another target than the tables say'), row('c8:S1', 'something new <b>'),
  row('c9:R2', '1 of 5 casts came without exactly the effect of the table in the same moment'), row('c10:R2', '2 of 2 casts came while the effect was already there: nothing could show')];
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 720 } }), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route('**/*', r => r.request().url().includes('/api/client/review') ? r.fulfill({ json: { items, n: items.length, waiting: 0 } }) : r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: HTML }) : r.request().url().endsWith('/client/seite.js') ? r.fulfill({ contentType: 'text/javascript', body: SEITE }) : r.abort());
  await p.goto('http://hub.test/client/review/'); await p.waitForSelector('.g');
  const t = await p.evaluate(() => document.querySelector('#list').innerText);
  ok(t.includes('Die Wirkung kam in diesem Match 9-mal. 2-mal passte sie. Die anderen 7-mal kam sie, obwohl sie nach unserer Nachrechnung'), '2 of 9 is explained');
  ok(t.includes('passte aber nie') && t.includes('20-mal wie erwartet'), 'the other reasons too');
  ok(t.includes('5-mal ausgelöst. 1-mal kam dabei nicht genau die Wirkung') && t.includes('2-mal ausgelöst, aber jedes Mal war die Wirkung schon da'), 'a resonance that only repeats another effect');
  ok(!/casts|effects|markers|tables|touch|the checker|instead of|power/.test(t), 'no English sentence of the checker is left');
  ok(t.includes('Ballberührung 12: Serve +5% bei card 1601 (Buff 16012111); nach unserer Nachrechnung in diesem Match gar nicht') && t.includes('beim Team (Buff 1); nach der Tabelle bei Ballberührung 5, 6'), 'the excerpt too');
  ok(t.includes('something new <b>'), 'an unknown sentence stays as it came');
  ok(!errs.length, 'no script errors ' + errs.join());
  if (process.argv[2]) await p.screenshot({ path: process.argv[2] });
  await b.close(); console.log(bad ? bad + ' FAIL' : 'all ok'); process.exit(bad ? 1 : 0);
})();
