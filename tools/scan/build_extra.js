// Team-Scanner: Memory-Liste und Coach-Namen aus den Wiki-Daten (13.12.2026). Aufruf im Repo: node tools/scan/build_extra.js
global.window = global; require('../../wiki/lib/hfh-data.js');
const R = window.HFH_RAW, fs = require('fs');
const mems = R.memories.map(m => ({id: m.id, n: m.name, r: m.rarity, p: m.pos}));
const coaches = R.coaches.map(c => ({id: c.id, n: c.name}));
fs.writeFileSync('scan/data/extra.json', JSON.stringify({mems, coaches}));
console.log(mems.length, 'memories', coaches.length, 'coaches');
