// Liest die Datei _headers so, wie Cloudflare sie anwendet: alle passenden Regeln gelten, gleiche Kopfzeilen werden mit Komma verbunden.
// Die Browser-Tests schicken damit dieselben Kopfzeilen wie die echte Seite.
//   const { read, headersFor } = require('./headers.cjs'), rules = read(ROOT);
//   response.writeHead(200, { 'content-type': …, ...headersFor(rules, '/cc/') });
'use strict';
const fs = require('fs'), path = require('path');

function parse(text) {
  const rules = [];
  text.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim(); if (!line || line.startsWith('#')) return;
    if (/^(\/|https?:\/\/)/.test(line)) { rules.push({ path: line, line: i + 1, set: [] }); return; }
    const m = /^([^:\s]+)\s*:\s*(.*)$/.exec(line);
    if (!rules.length || !m) throw new Error(`_headers Zeile ${i + 1} ist keine Regel: ${line.slice(0, 80)}`);
    rules[rules.length - 1].set.push([m[1].toLowerCase(), m[2]]);
  });
  return rules;
}
const read = root => parse(fs.readFileSync(path.join(root, '_headers'), 'utf8'));
// "*" passt auf alles, ":name" auf einen Teil ohne "/"
const matches = (rule, p) => new RegExp('^' + rule.path.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/:[A-Za-z]\w*/g, '[^/]+') + '$').test(p);
function headersFor(rules, p) {
  const out = {};
  for (const r of rules) if (matches(r, p)) for (const [k, v] of r.set) out[k] = k in out ? out[k] + ', ' + v : v;
  return out;
}
module.exports = { parse, read, matches, headersFor };
