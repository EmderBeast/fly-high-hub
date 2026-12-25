// Synthetic cards only. Exercise the text displayed in the Peak team window.
'use strict';
const assert = require('node:assert/strict');
require('../../peak/memwhy.js');
const {HFH: h} = globalThis, memById = {};
h.DATA = {memById};
const lines = ['Applies a Debuff', 'When opponent has a Debuff', 'not the same type of ball contact skill', 'Critical', 'stacking up to', 'Basic Stats', 'Receive', 'Spike', 'Block'];
lines.forEach((desc, id) => { memById[id + 1] = {desc: desc + ' {0}', params: ['1/5'], name: 'Test: A&B', rarity: 'R'}; });
const pair = [1, 2].map(id => ({id, memory: {id}})), esc = s => String(s).replaceAll('&', '&amp;');
globalThis.PEAK_MEMCOND = {chars: {1: [{mem: 1, own: 2, teams: 3, with: [0.2, 0.1], without: [-0.1, 0.1]}]}, none: {1: [{mem: 1, with: [2, 1], without: [1, 1]}]}};
const langs = ['de', 'en', 'fr', 'es', 'pt'];
for (const id of Object.keys(memById)) {
  const hints = langs.map(l => h.memWhy(id, l).when);
  assert.ok(hints.every(Boolean));
  assert.equal(new Set(hints).size, 5, lines[id - 1]);
}
for (const lang of langs) {
  const list = p => h.memWhyList(p, lang, () => 'A&B', esc);
  const together = list(pair), alone = list(pair.slice(1)), alt = h.memCondLine(1, 2, lang, esc);
  assert.match(together, /mw-fit/);
  assert.match(alone, /mw-fit/);
  assert.match(together, /Applies a Debuff 5/);
  assert.match(alt, /A&amp;B/);
  assert.doesNotMatch(together + alone + alt, /undefined|NaN|&amp;amp;|A&B/);
  if (lang !== 'en') assert.doesNotMatch(together + alone + alt, /His own memory|Fits together|Note:|Measured|Against no memory/);
}
assert.equal(h.memWhy(0, 'de'), null);
assert.deepEqual(h.memWhy(1, 'xx'), h.memWhy(1, 'en'));
console.log('Memory hints OK in all five languages');
