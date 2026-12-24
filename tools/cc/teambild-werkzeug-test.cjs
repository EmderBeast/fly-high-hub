// tools/cc/teambild.cjs: ein Team hinein, ein PNG heraus (24.12.2026). Die Bilder selbst prüft tools/cc/teambild-test.cjs, hier geht es um das Werkzeug:
//   1. Ein Team aus einer Datei („Speichern“ im CC-Sim) wird gegen den Gegner und in der Region daraus gerechnet, mit vollen Cheers und Bonds wie „Beste Teams“
//   2. Die genannten Werte sind die im Bild, und was es in der Region noch nicht gibt, wird genannt
//   3. Ohne Namen heißt es „Team“. Eine feste Specialty gilt nur gegen den Gegner, für den sie gewählt wurde, wie auf der Seite
//   4. Falsche Angaben enden mit einer klaren Meldung statt mit einem Bild
// Run: node tools/cc/teambild-werkzeug-test.cjs   (braucht playwright). Ohne private Daten.
'use strict';
require('playwright');   // startet das Werkzeug selbst. Steht hier, damit tools/smoke/alle.cjs diesen Test zu den Browser-Tests zählt
const fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('child_process');
const HTML = fs.readFileSync(path.join(__dirname, '../../cc/index.html'), 'utf8'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'teambild-')), f = n => path.join(dir, n); let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
const lauf = (...a) => new Promise(k => { const p = spawn(process.execPath, [path.join(__dirname, 'teambild.cjs'), ...a], { stdio: ['ignore', 'pipe', 'pipe'] }); let t = ''; p.stdout.on('data', d => { t += d; }); p.stderr.on('data', d => { t += d; }); p.on('close', code => k({ code, t })); });
const size = n => { if (!fs.existsSync(f(n))) return [0, 0]; const b = fs.readFileSync(f(n)); return b.toString('latin1', 1, 4) === 'PNG' ? [b.readUInt32BE(16), b.readUInt32BE(20)] : [0, 0]; };
const num = t => (/Durchschnitt ([\d.,]+) Mio\., höchster ([\d.,]+), niedrigster ([\d.,]+)/.exec(t) || []).slice(1).map(x => parseFloat(x.replace(/\./g, '').replace(',', '.')));

(async () => {
  try {
    // ein kleines Team, wie „Speichern“ es schreibt, mit der neuesten Karte aus Japan (die gibt es in Global sicher noch nicht)
    const neu = JSON.parse(/HFH\.SP_ORDER = (\[[\d, ]+\]);/.exec(HTML)[1]).pop(), p = id => ({ id, lv: 80, skill: { S1: 3, S2: 3, S3: 3, S4: 5 }, R: 6, pot: null, memory: null });
    fs.writeFileSync(f('team.json'), JSON.stringify({ x: { y: { name: 'Mein Team', cc: { oppSpecialty: 'block', region: 'gl' }, team: { slots: { 1: p(5802), 2: p(neu), 3: p(5701), 4: p(5101), 5: p(5201), 6: p(5801) }, libero: p(5303), bench: [p(5501)], subs: [{ afterRally: 2, out: 5802, in: 5501 }] } } } }));
    // falsche Teams: jeweils eine Kleinigkeit am Team aus der Datei
    const kaputt = (n, f2) => { const T = JSON.parse(fs.readFileSync(f('team.json'), 'utf8')).x.y; f2(T.team); fs.writeFileSync(f(n), JSON.stringify(T)); return f(n); };
    const FALSCH = [[['--team', f('fehlt.json'), '--boss', 'quick', '--region', 'gl'], /lässt sich nicht lesen/], [['--team', f('team.json'), '--boss', 'quick', '--region', 'gl'], /slots fehlt/], [['--best', 'b_x_q'], /--best kennt/], [['--best', 'b_g_q', '--boss', 'serve'], /--boss/], [['--best', 'b_g_q', '--titel'], /--titel braucht/], [[], /entweder --team/],
      ...['viele', '5000', '9', '12.5'].map(n => [['--best', 'b_g_q', '--matches', n], /--matches muss .*10 bis 3000/]),
      [['--team', kaputt('bank.json', T => { T.bench[0].id = 5599; T.subs[0].in = 5599; })], /unbekannte Karten: 5599/], [['--team', kaputt('libero.json', T => { T.libero.id = 1; })], /unbekannte Karten: 1$/],
      [['--team', kaputt('doppelt.json', T => { T.bench.push({ ...T.slots[3] }); })], /doppelt im Team: 5701/], [['--team', kaputt('wechsel.json', T => { T.subs[0].in = 5502; })], /Wechsel nennt .*5502/]];
    // das Bestteam gegen Receive mit fest gewähltem Block: einmal ohne Namen und Gegner, einmal mit dem Gegner, für den die Wahl galt
    const fest = { ...JSON.parse(/const BEST_B_G_R = (\{.*\});/.exec(HTML)[1]), specialty: 'block' }; fs.writeFileSync(f('nackt.json'), JSON.stringify(fest)); fs.writeFileSync(f('fest.json'), JSON.stringify({ name: 'Fest', cc: { oppSpecialty: 'quick', region: 'gl' }, team: fest }));
    const [a, b, c, d, ...bad] = await Promise.all([
      lauf('--team', f('team.json'), '--pfad', 'x.y', '--matches', '12', '--aus', f('a.png')),
      lauf('--best', 'b_g_q', '--matches', '12', '--sprache', 'de', '--titel', 'Bestes Team', '--aus', f('b.png')),
      lauf('--team', f('nackt.json'), '--boss', 'receive', '--region', 'gl', '--matches', '12', '--aus', f('c.png')), lauf('--team', f('fest.json'), '--boss', 'receive', '--matches', '12', '--aus', f('d.png')),
      ...FALSCH.map(([x]) => lauf(...x, ...(x.length ? ['--aus', f('z.png')] : [])))]);
    const [ax, ay] = size('a.png'), [bx, by] = size('b.png'), na = num(a.t), nb = num(b.t);
    ok(a.code === 0 && ax === 2560 && ay > 2400 && /„Mein Team“ gegen block, Region gl, 12 Matches/.test(a.t), `Team aus der Datei: ${ax}×${ay}, ${a.t.split('\n')[1] || a.t}`);
    ok(na.length === 3 && na[1] >= na[0] && na[0] >= na[2] && na[2] > 0, `nennt Durchschnitt, höchsten und niedrigsten Score (${na.join(' / ')} Mio.)`);
    ok(/\nNoch nicht erschienen: [A-Z]/.test(a.t) && !/Noch nicht erschienen/.test(b.t), `nennt, was es in Global noch nicht gibt (${(/Noch nicht erschienen: .*/.exec(a.t) || ['nichts'])[0]})`);
    ok(/Ohne Memory: /.test(a.t), 'nennt, wer keine Memory trägt');
    ok(b.code === 0 && bx === 2560 && by > 2400 && /„Bestes Team“ gegen quick, Region gl, 12 Matches.*perfect\/perfect/.test(b.t) && nb[0] > na[0], `fertiges Bestteam mit perfekten Potentials: ${bx}×${by}, ${nb[0]} Mio.`);
    ok(c.code === 0 && /„Team“ gegen receive/.test(c.t) && /gespielt mit Block/.test(c.t), `ohne Namen heißt es „Team“ und nicht wie ein Bestteam, die feste Specialty bleibt (${c.t.split('\n')[1] || c.t})`);
    ok(d.code === 0 && /„Fest“ gegen receive/.test(d.t) && /gespielt mit Power/.test(d.t) && num(d.t)[0] > num(c.t)[0], `gegen einen anderen Gegner als in der Datei wählt der Simulator die Specialty neu, wie auf der Seite (${d.t.split('\n')[1] || d.t})`);
    const gut = (x, i) => x.code === 1 && /^Fehler: /.test(x.t) && !/\n\s+at /.test(x.t) && FALSCH[i][1].test(x.t.split('\n')[0]), schlecht = bad.map((x, i) => gut(x, i) ? '' : `${FALSCH[i][0].join(' ')}: ${x.t.split('\n')[0]}`).filter(Boolean);
    ok(!schlecht.length && !fs.existsSync(f('z.png')), `${bad.length} falsche Angaben enden mit einer klaren Meldung${schlecht.length ? ': ' + schlecht.join(' | ').split(dir + path.sep).join('') : ''}`);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  console.log(fail ? `${fail} Fehler` : 'alles in Ordnung'); process.exit(fail ? 1 : 0);
})();
