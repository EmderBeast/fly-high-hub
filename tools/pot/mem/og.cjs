// Was auf dem Vorschaubild jedes Build-Links steht, ohne Browser (25.12.2026, Emder: „schau auch, dass die Bilder zu den Links der Potentials-Builds immer mit
// geupdated werden“). Der Seitencode selbst (pot/app.js, Zweig ?og=) läuft hier mit einem leeren document, also gibt es keine zweite Fassung des Textes.
// h ist die Prüfsumme über den Inhalt und die Stile des Bildes: Sie steht in img/build/index.json und in der Bildadresse (link.js, ?v=). Ändert sich ein Aufbau,
// eine Memory oder der Stil, passt h nicht mehr. Dann meldet es bilder-test.cjs, und shots.cjs veraltet zeichnet genau diese Bilder neu.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..', '..', '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

// {cc: {id: {t: Titel, d: Kurztext, h: Prüfsumme}}, peak: {…}} für alle Karten mit Memory-Daten (nur sie haben ein Bild)
// day: so rechnen, als wäre dieser Tag (Zeit in Millisekunden). Der Inhalt darf nicht vom Tag abhängen, sonst veralten die Bilder von selbst
function cards(day) {
  const css = read('pot/pot.css'), look = css.slice(css.indexOf('body.og {')); if (!look.startsWith('body.og')) throw new Error('Stile des Vorschaubilds nicht gefunden (pot/pot.css, body.og)');
  const none = () => null, el = () => ({style: {}, dataset: {}, appendChild() {}, addEventListener() {}});
  const win = {document: {querySelector: el, querySelectorAll: () => [], getElementById: none, createElement: el, addEventListener() {}, head: el(), body: el(), documentElement: {}}, location: {search: '', hash: ''}, addEventListener() {}, console};
  win.window = win; vm.createContext(win);
  if (day) vm.runInContext(`{ const D = Date; Date = class extends D { constructor(...a) { super(...(a.length ? a : [${+day}])); } static now() { return ${+day}; } }; }`, win);
  for (const f of ['pot/data.js', 'peak/peak-pot-data.js', 'wiki/lib/release.js', 'wiki/lib/relorder.js', 'pot/mem-data.js', 'pot/jump.js']) vm.runInContext(read(f), win, {filename: f});
  const app = new vm.Script(read('pot/app.js'), {filename: 'pot/app.js'}), mem = win.POT_MEM, out = {cc: {}, peak: {}};
  const ids = {cc: win.POTP.chars.map(c => c.id).filter(id => mem.c[id]), peak: Object.keys(win.PEAK_POT.chars).map(Number).filter(id => mem.p[id])};
  for (const mode in ids) for (const id of ids[mode]) {
    win.location.search = `?og=${mode}&id=${id}`; win.OG_META = null; app.runInContext(win);
    if (win.OG_META) out[mode][id] = {t: win.OG_META.t, d: win.OG_META.d, h: crypto.createHash('sha1').update(win.document.body.innerHTML + '\n' + look).digest('hex').slice(0, 10)};
  }
  return out;
}
// Karten, deren Bild nicht mehr stimmt: [{mode, id, why}]
function outdated(list = JSON.parse(read('img/build/index.json')), now = cards()) {
  const out = [];
  for (const mode in now) {
    for (const id in now[mode]) { const e = (list[mode] || {})[id], c = now[mode][id];
      const why = !e ? 'kein Bild' : !fs.existsSync(path.join(ROOT, 'img', 'build', mode, id + '.jpg')) ? 'Datei fehlt' : e.h !== c.h ? 'Inhalt geändert' : e.t !== c.t || e.d !== c.d ? 'Text geändert' : ''; if (why) out.push({mode, id: +id, why}); }
    for (const id in list[mode] || {}) if (!now[mode][id]) out.push({mode, id: +id, why: 'Karte gibt es nicht mehr'});
  }
  return out;
}
module.exports = {cards, outdated};
if (require.main === module) { const l = outdated(); console.log(l.length ? l.map(x => `${x.mode} ${x.id}: ${x.why}`).slice(0, 40).join('\n') + `\n${l.length} Bilder veraltet: node tools/pot/mem/shots.cjs veraltet` : 'alle Bilder aktuell'); process.exit(l.length ? 1 : 0); }
