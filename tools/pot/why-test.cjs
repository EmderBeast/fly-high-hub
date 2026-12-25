'use strict';
// Both entry points must load the same article for each card. Verify all five languages.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '../..');
const cc = fs.readFileSync(path.join(root, 'cc/index.html'), 'utf8');
const file = /POT_WHY:\s*'(data\/potguide_why\.[0-9a-f]+\.js)'/.exec(cc)[1];
global.window = global;
global.HFH = {};
require('../../pot/data.js');
assert.equal(POTP.why, 'cc/' + file);
require(path.join(root, 'cc', file));
const guide = cc.split(/\r?\n/).find(l => l.startsWith('HFH.POT_GUIDE = '));
require('node:vm').runInNewContext(guide, {HFH});
const {POT_GUIDE: g, POT_WHY: w} = HFH;
assert.deepEqual(Object.keys(w.chars).sort(), Object.keys(g.chars).sort());
let paragraphs = 0, receives = 0;
for (const [id, rows] of Object.entries(w.chars)) {
  assert.ok(rows.length, id);
  for (const row of rows) {
    assert.equal(row.length, 6, id);
    for (const s of row.slice(1)) {
      assert.ok(typeof s === 'string' && s.trim(), id);
      assert.doesNotMatch(s, /\b(?:NaN|undefined|Infinity)\b/, id);
    }
    paragraphs++;
  }
  if (g.chars[id].r === 'receive') {
    receives++;
    for (let i = 1; i <= 5; i++) {
      const t = rows.map(r => r[i]).join(' ');
      assert.match(t, /PERFECT.{0,180}57\s*%.{0,95}83\s*%.{0,95}47\s*%/, id + ' language ' + i);
    }
  }
}
assert.ok(receives > 0);
console.log(w.ver, paragraphs, 'paragraphs in five languages,', receives, 'receive cards');
