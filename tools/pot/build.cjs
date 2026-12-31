// Baut pot/data.js für die Seite "Perfekte Potentials" (#pot/perfect, 14.12.2026).
// Liest die Daten aus dem CC-Simulator (cc/index.html): Potential-Guide (HFH.POT_GUIDE), die Builds ohne R4 / ohne R2 und R4
// (HFH.POT_RES), die Tipps (HFH.POT_TIPS) und die Karten (Name, Position, Seltenheit, Schule, Kopfbild, Global/JP).
// Nach jedem neuen CC-Stand (neuer Potential-Guide) erneut laufen lassen:  node tools/pot/build.cjs [hub-root]
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
(async () => {
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto(`http://127.0.0.1:${server.address().port}/cc/index.html`, { waitUntil: 'load' });
  await p.waitForFunction(() => window.HFH && HFH.POT_GUIDE && HFH.ccApi, null, { timeout: 60000 });
  await p.evaluate(() => HFH.part && HFH.part('X_GUIDE') ? HFH.lazy('X_GUIDE') : 0); // POT_RES und POT_TIPS lädt die Seite erst mit dem Guide
  const data = await p.evaluate(() => {
    const G = HFH.POT_GUIDE, RES = HFH.POT_RES || { st: {} }, TIPS = HFH.POT_TIPS || {}, D = HFH.ccApi().D();
    const pick = b => b && { s4: b.s4, two: b.two, I: b.I, II: b.II, IV: b.IV, VI: b.VI, subs: b.subs, d: b.d };
    const img = c => { const m = /src="([^"]+)"/.exec(HFH.ART.head(c) || ''); return m ? m[1] : ''; };
    const chars = [];
    for (const c of D.characters) {
      const g = G.chars[c.id]; if (!g) continue;
      const m = /^(.*?)\s*\(([^()]+)\)\s*$/.exec(c.name);
      const t = TIPS[c.id] || {}, tip = {};
      for (const k of ['all', 'r4', 'r2', 'r0']) if (t[k]) tip[k] = [t[k][0], t[k][1]];
      chars.push({ id: c.id, n: m ? m[1] : c.name, v: m ? m[2] : '', pos: c.pos, rar: c.rarity, sch: c.school, img: img(c), gl: !!HFH.isGlobal(c.id),
        r: g.r, R2: !!c.skills.R2, R4: !!c.skills.R4,
        b: { r4: pick(g), r2: c.skills.R4 ? pick(RES.st.r2 && RES.st.r2[c.id]) : null, r0: c.skills.R2 ? pick(RES.st.r0 && RES.st.r0[c.id]) : null },
        f4: g.f4, f2: g.f2, fI: g.fI || null, fII: g.fII, fIV: g.fIV, fVI: g.fVI, z: g.z || [], w: g.w ? { a: g.w.a, sh: g.w.sh, cO: g.w.cO, cD: g.w.cD } : null, tip, x: g.x || [], ...(g.rl ? { rl: g.rl } : {}), t3: g.t3 || null });
    }
    return { date: G.date, ver: G.ver, tieN: G.tieN, groups: G.groups, setMain: HFH.POT_SET_MAIN, mainVal: HFH.POT_MAINVAL, sub: HFH.POT_SUB, avg: HFH.AVG_PAT, chars };
  });
  await b.close(); server.close();
  // 19.12.2026 (Emder: Perfect potentials und Potential guide zusammen, je CC und Peak): die „Warum?“-Texte des CC-Guides (HFH.POT_WHY,
  // 2 MB, eigene Datei mit Prüfsumme im Namen) lädt pot/app.js erst beim Aufklappen einer Karte nach; hier nur der Dateiname
  { const m = /POT_WHY:\s*'(data\/potguide_why\.[0-9a-f]+\.js)'/.exec(fs.readFileSync(path.join(ROOT, 'cc', 'index.html'), 'utf8')); data.why = m ? 'cc/' + m[1] : null; }
  const out = path.join(ROOT, 'pot', 'data.js');
  fs.writeFileSync(out, '// Erzeugt von tools/pot/build.cjs aus cc/index.html (Potential-Guide ' + data.date + ', ' + data.ver + '). Nicht von Hand ändern.\nwindow.POTP = ' + JSON.stringify(data) + ';\n');
  console.log('pot/data.js:', data.chars.length, 'Karten,', fs.statSync(out).size, 'Bytes');
})().catch(e => { console.error(e); process.exit(1); });
