#!/usr/bin/env node
/* Banner in Japan zur richtigen Zeit (24.12.2026). node tools/me/jp-zeit-test.cjs   (ohne Browser, unter 1 s)
   Anlass: In den Spieltabellen stehen die Zeiten von Global in UTC, die von Japan in japanischer Zeit (UTC+9). „Banner-Wert“ und „Worauf sparen?“ lasen
   beide als UTC: Jedes Banner in Japan begann und endete dort neun Stunden zu spät.
   Geprüft wird: me/data.js enthält alle Bannerzeiten in UTC, und „Worauf sparen?“ wechselt in Japan zur richtigen Minute zum nächsten Banner */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), load = (f, k) => { const w = {}; w.window = w; vm.runInNewContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), w); return w[k]; };
const D = load('me/data.js', 'HFHME'), R = load('wiki/lib/release.js', 'HFH_REL'), S = require(path.join(ROOT, 'me', 'sparen.js'));
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t); };
const utc = (s, reg) => s && new Date(s + (reg === 'jp' ? '+09:00' : 'Z')).toISOString().slice(0, 16);

for (const reg of ['gl', 'jp']) {
  const soll = new Set(R[reg].map(b => [utc(b.s, reg), utc(b.e, reg), (b.c || []).join()].join(' '))), ist = D.rel[reg].map(b => [b[0], b[1], b[4].join()].join(' ')), falsch = ist.filter(x => !soll.has(x));
  ok(ist.length > 5 && !falsch.length, `${reg === 'jp' ? 'Japan' : 'Global'}: ${ist.length} Banner stehen in UTC in me/data.js${falsch.length ? `, falsch sind ${falsch.length}, zum Beispiel ${falsch[0]}` : ''}`);
}
// die letzten zwei SP-Banner in Japan, das eine folgt auf das andere: fünf Minuten vor dem Wechsel läuft das alte, fünf Minuten danach das neue
const sp = R.jp.filter(b => b.kind === 'SP').sort((a, b) => a.s < b.s ? -1 : 1), [alt, neu] = sp.slice(-2);
const laeuft = (b, k, min) => S.upcoming(D, 'jp', new Date(Date.parse(b[k] + '+09:00') + min * 6e4)).some(c => c.live && b.c.includes(c.id));
ok(laeuft(alt, 'e', -5) && !laeuft(alt, 'e', 5), `„Worauf sparen?“, Japan: Das Banner bis ${alt.e} (japanische Zeit) endet dort auf die Minute`);
ok(!laeuft(neu, 's', -5) && laeuft(neu, 's', 5), `„Worauf sparen?“, Japan: Das Banner ab ${neu.s} (japanische Zeit) beginnt dort auf die Minute`);
console.log(bad ? `${bad} Fehler` : 'Bannerzeiten: alles ok'); process.exit(bad ? 1 : 0);
