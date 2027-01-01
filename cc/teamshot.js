// "Team herunterladen" im CC-Simulator: ein Team-Steckbrief als PNG (12./13.12.2026).
// Ein Fenster mit Häkchen wählt die Teile (gemerkt in localStorage): Aufstellung (Spielfeld der Seite mit Team-Rating,
// Level/R, Rating je Karte und Bank), Lineup/Opponent Specialty, Wechsel, Libero-Wechsel + Auto-Wechsel, Angriff (Spikes 1.–5.,
// Danach greift an, Block, Punktmacher, Aufschlag-Trick), Aufschlag-Voreinstellung, Coach (Level, Expert Guidance, Positional
// Advantages), Cheers und Bonds. Durchschnitt, höchster und niedrigster Score stehen immer im Bild (Emder 24.12.2026), unter dem Namen
// auch, was es in der gerechneten Region noch nicht gibt. Aus der Kommandozeile: tools/cc/teambild.cjs.
// Eigenständiges Zusatzskript (Script-Tag am Ende von cc/index.html). Liest das Team über HFH.ccApi / HFH.ccState,
// sonst aus localStorage. Spielfeld und Bonds werden direkt aus der Seite abfotografiert. Bild per html-to-image (MIT).
// Die Peak-Seite nutzt dasselbe Skript (25.12.2026): peak/peak-teambild.js läuft davor und bringt mit, was dort anders ist (Gewinnchance statt
// Score, die Gegner, eigene Kästen und Texte). Feld, Pfeile, Kästen, Fenster und Abfotografieren gibt es nur hier, damit alle Bilder gleich aussehen.
(function () {
  'use strict';
  const PEAK = window.HFH_SHOT_PEAK || null, HERE = ((document.currentScript || {}).src || '').replace(/[^/]*$/, '');
  const LS = 'hfh-cc-sim-v1', OPT_KEY = PEAK ? PEAK.key : 'hfh-teamshot-opts';
  const get = (k, d) => { try { const v = localStorage.getItem(LS + ':' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const H = () => window.HFH || {};
  const lang = () => { const l = PEAK ? PEAK.lang() : H().LANG || (document.documentElement.lang || 'en').slice(0, 2); return l === 'de' ? 'de' : 'en'; };

  const TX = {
    de: {teamEmpty: 'Das Team ist noch leer.', code: 'Teamcode', codeTip: 'Teamcode zum Kopieren und Weiterleiten', codeWait: 'Code wird erstellt …', codeOk: 'Link kopiert ✓ – einfach weiterleiten.', codeMade: 'Code ist fertig – kopiere ihn zum Weiterleiten.', codeBad: 'Code konnte nicht erstellt werden (nur auf fly-high-hub.pages.dev).', codeCopy: 'Code kopieren', linkCopy: 'Link kopieren', copied: 'Kopiert ✓', copyFail: 'Kopieren geht hier nicht – bitte markieren und selbst kopieren.', codeIn: 'Code von jemandem bekommen?', codeOpen: 'Team öffnen', codeNone: 'Diesen Code gibt es nicht.', codeNet: 'Gerade nicht zu erreichen. Versuch es gleich noch einmal.', close: 'Schließen', link: 'Link teilen', linkWait: 'Link wird erstellt …', linkOk: 'Link kopiert – in Discord einfügen, dort erscheint das Bild als Vorschau:', linkBad: 'Link konnte nicht erstellt werden (nur auf fly-high-hub.pages.dev).', linkLimit: 'Heute schon zu viele Links von hier, bitte morgen wieder.',
      btn: 'Team herunterladen', title: 'Team als Bild herunterladen', pick: 'Was soll ins Bild?', always: 'Durchschnitt, höchster und niedrigster Score sind immer im Bild.', all: 'Alle', none: 'Keine', dl: 'Herunterladen', cancel: 'Abbrechen',
      wait: 'Bild wird erstellt …', ok: 'Bild gespeichert ✓', bad: 'Bild konnte nicht erstellt werden.', gone: 'Kein Bild: Du hast die Aufstellung gewechselt, während gerechnet wurde. Drück dort noch einmal.',
      quick: 'Quick share', copy: 'Bild kopieren', copyOk: 'Bild kopiert ✓ – mit Strg+V einfügen', copyNo: 'Kopieren geht in diesem Browser nicht – Bild wurde heruntergeladen', quickBtn: 'Quick share', quickTip: 'Aufstellung mit Wechsel-Pfeilen, Wechsel-Ablauf, Score, Libero und Coach kopieren (zum Einfügen in Discord)',
      parts: {court: 'Aufstellung (Rating, Level/R, Bank)', arrows: 'Wechsel-Pfeile auf der Aufstellung', score: 'Mehr zum Score (Median, 80-%-Bereich, Rallyes)', spec: 'Lineup / Opponent Specialty', subs: 'Wechsel-Liste', libero: 'Libero-Wechsel + Auto-Wechsel', attack: 'Angriff (Spikes, Block, Punktmacher)', serve: 'Aufschlag-Voreinstellung', coach: 'Coach', cheer: 'Cheers', bonds: 'Bonds'},
      score: 'Score', avg: 'Durchschnitt', hi: 'Höchster Score', lo: 'Niedrigster Score', median: 'Median', range: '80 % der Matches', games: n => `${fmt(n)} simulierte Matches`, points: 'Rallyes pro Match', noScore: 'Noch nicht simuliert',
      vs: 'gegen', vsX: {none: 'gegen einen Boss ohne Specialty', always: 'gegen einen Gegner, den wir kontern'}, reg: {gl: 'Global', jp: 'Japan', glf: 'bald in Global'}, later: {gl: 'Noch nicht in Global', jp: 'Noch nicht in Japan'}, mem: 'Memory',
      gear: (p, c) => `${p ? 'perfekte' : 'durchschnittliche'} Potentials, ${c ? 'perfekter' : 'durchschnittlicher'} Coach`,
      spec: 'Specialty', lineup: 'Lineup Specialty', opp: 'Gegner-Specialty', none0: 'keine', oppAlways: 'immer Konter', cnt: (a, b, p) => `${a} kontert ${b}: +${p} % auf alle Aktionen`, cntAll: p => `Konter angenommen: +${p} % auf alle Aktionen`,
      cntBad: a => `Der Gegner kontert deine ${a}-Specialty`, cntNo: 'Kein Konter', cntNone: 'Ohne Specialty kontert dich jeder Gegner mit Specialty',
      subs: 'Wechsel', noSubs: 'Keine Wechsel geplant', after: n => `nach Rallye ${n}`, forX: (a, b) => `${a} für ${b}`, forW: 'für', inTxt: 'kommt rein', pos: s => s === 'L' ? 'Libero' : `Pos ${s}`,
      li: 'Libero-Wechsel', liFor: x => `Libero für ${x} (hintere Reihe)`, liOff: 'Libero spielt nicht', noLi: 'Kein Libero', auto: 'Auto-Wechsel', on: 'AN', off: 'AUS',
      atk: 'Angriff', who: 'Wer greift an?', pol: {smart: 'Wie im Spiel (Auto)', best: 'Stärkster Angriff gerade', priority: 'Feste Reihenfolge'}, spikes: 'Spikes im Match', free: 'frei',
      rest: 'Danach greift immer an', lead: 'Führt immer den Block', fin: 'Punktmacher', finP: n => n === 'first' ? 'punktet, sobald er auf dem Feld ist (einmal)' : n === 'court' ? 'punktet immer, solange er auf dem Feld ist' : `macht unseren ${n}. Punkt`, autoW: 'Auto', nobody: 'keiner', concede: 'Ersten Punkt abgeben (Aufschlag-Trick)', prio: 'Feste Reihenfolge',
      serve: 'Aufschlag-Voreinstellung', noServe: 'Kein Pinch Server gesetzt',
      coach: 'Coach', noCoach: 'Kein Coach', rating: 'Rating', guide: 'Expert Guidance', pa: 'Positional Advantages', rar: {1: 'Rare', 2: 'Epic', 3: 'Legendary'},
      cheer: 'Cheers', noCheer: 'Keine Cheers eingesetzt', cheerOff: 'Cheers aus', bonds: 'Bonds', noBonds: 'Keine Bonds aktiv', site: 'CC-Simulator'},
    en: {teamEmpty: 'The team is still empty.', code: 'Team code', codeTip: 'Team code to copy and forward', codeWait: 'Making the code …', codeOk: 'Link copied ✓ – just forward it.', codeMade: 'Your code is ready – copy it to forward it.', codeBad: 'Could not make the code (only on fly-high-hub.pages.dev).', codeCopy: 'Copy code', linkCopy: 'Copy link', copied: 'Copied ✓', copyFail: 'Copying does not work here – select it and copy it yourself.', codeIn: 'Got a code from someone?', codeOpen: 'Open team', codeNone: 'There is no team with this code.', codeNet: 'Can’t reach it right now. Try again in a moment.', close: 'Close', link: 'Share link', linkWait: 'Making the link …', linkOk: 'Link copied – paste it into Discord, the image shows up as a preview:', linkBad: 'Could not make the link (only on fly-high-hub.pages.dev).', linkLimit: 'Too many links from here today, please try again tomorrow.',
      btn: 'Download team', title: 'Download team as image', pick: 'What goes into the image?', always: 'Average, highest and lowest score are always in the image.', all: 'All', none: 'None', dl: 'Download', cancel: 'Cancel',
      wait: 'Making image …', ok: 'Image saved ✓', bad: 'Could not make the image.', gone: 'No image: you switched away from the lineup during the simulation. Press again there.',
      quick: 'Quick share', copy: 'Copy image', copyOk: 'Image copied ✓ – paste with Ctrl+V', copyNo: 'This browser cannot copy images – the image was downloaded', quickBtn: 'Quick share', quickTip: 'Copy lineup with sub arrows, sub timeline, score, libero and coach (to paste into Discord)',
      parts: {court: 'Lineup (rating, level/R, bench)', arrows: 'Sub arrows on the lineup', score: 'More about the score (median, 80% range, rallies)', spec: 'Lineup / opponent specialty', subs: 'Sub list', libero: 'Libero switch + auto switch', attack: 'Attack (spikes, block, point maker)', serve: 'Server pre-setting', coach: 'Coach', cheer: 'Cheers', bonds: 'Bonds'},
      score: 'Score', avg: 'Average', hi: 'Highest score', lo: 'Lowest score', median: 'Median', range: '80% of matches', games: n => `${fmt(n)} simulated matches`, points: 'Rallies per match', noScore: 'Not simulated yet',
      vs: 'vs', vsX: {none: 'vs a boss without specialty', always: 'vs an opponent we counter'}, reg: {gl: 'Global', jp: 'Japan', glf: 'coming to Global'}, later: {gl: 'Not out yet in Global', jp: 'Not out yet in Japan'}, mem: 'memory',
      gear: (p, c) => `${p ? 'perfect' : 'average'} potentials, ${c ? 'perfect' : 'average'} coach`,
      spec: 'Specialty', lineup: 'Lineup Specialty', opp: 'Opponent Specialty', none0: 'none', oppAlways: 'always countered', cnt: (a, b, p) => `${a} counters ${b}: +${p}% on all actions`, cntAll: p => `Counter assumed: +${p}% on all actions`,
      cntBad: a => `The opponent counters your ${a} specialty`, cntNo: 'No counter', cntNone: 'Without a specialty, every opponent with a specialty counters you',
      subs: 'Subs', noSubs: 'No subs planned', after: n => `after rally ${n}`, forX: (a, b) => `${a} for ${b}`, forW: 'for', inTxt: 'comes in', pos: s => s === 'L' ? 'libero' : `pos ${s}`,
      li: 'Libero switch', liFor: x => `Libero for ${x} (back row)`, liOff: 'Libero does not play', noLi: 'No libero', auto: 'Auto switch', on: 'ON', off: 'OFF',
      atk: 'Attack', who: 'Who attacks?', pol: {smart: 'Like the game (auto)', best: 'Strongest attack right now', priority: 'Fixed order'}, spikes: 'Spikes of the match', free: 'free',
      rest: 'After that, always attacks', lead: 'Always leads the block', fin: 'Point maker', finP: n => n === 'first' ? 'scores as soon as he is on the court (once)' : n === 'court' ? 'scores every time while he is on the court' : `makes our ${n === 1 ? '1st' : n === 2 ? '2nd' : '3rd'} point`, autoW: 'Auto', nobody: 'nobody', concede: 'Give the first point away (serve trick)', prio: 'Fixed order',
      serve: 'Server pre-setting', noServe: 'No pinch server set',
      coach: 'Coach', noCoach: 'No coach', rating: 'Rating', guide: 'Expert Guidance', pa: 'Positional Advantages', rar: {1: 'Rare', 2: 'Epic', 3: 'Legendary'},
      cheer: 'Cheers', noCheer: 'No cheers deployed', cheerOff: 'Cheers off', bonds: 'Bonds', noBonds: 'No bonds active', site: 'CC Simulator'}
  };
  const L = () => PEAK ? Object.assign({}, TX[lang()], PEAK.text[lang()]) : TX[lang()];
  const PARTS = PEAK ? PEAK.parts : ['court', 'arrows', 'score', 'spec', 'subs', 'libero', 'attack', 'serve', 'coach', 'cheer', 'bonds'];
  const opts = () => { let o = null; try { o = JSON.parse(localStorage.getItem(OPT_KEY) || 'null'); } catch (e) { o = null; } const r = {}; PARTS.forEach(k => { r[k] = !o || o[k] !== false; }); return r; };
  // „Quick share“: nur das Wichtigste für ein schnelles Teambild (Emder 15.12.2026): Aufstellung mit Wechsel-Pfeilen, Wechsel-Ablauf je Rallye, Score, Libero, Coach
  const QUICK = PEAK ? PEAK.quick : {court: true, arrows: true, score: true, spec: false, subs: true, libero: true, attack: false, serve: false, coach: true, cheer: false, bonds: false};
  const saveOpts = o => { try { localStorage.setItem(OPT_KEY, JSON.stringify(o)); } catch (e) {} };

  // ---- Daten der Seite
  // Tragen in einem Reiter von „Beste Teams“ noch alle die Potentials des Originals, mit demselben Coach? Andere Wechsel oder Memories stören nicht
  const asMade = (T, O) => {
    const all = X => Object.values(X.slots).concat(X.libero, X.bench).filter(Boolean), was = new Map(all(O).map(p => [p.id, p])), j = JSON.stringify;
    const coach = X => { const c = X.coach || {}; return j([c.id, c.target, c.lv, c.level, c.basic, (c.pas || []).map(q => j(q)).sort()]); };
    return coach(T) === coach(O) && all(T).every(p => was.has(p.id) && j(p.pot) === j(was.get(p.id).pot));
  };
  function state() {
    if (PEAK) return PEAK.state();
    try { const a = H().ccApi && H().ccApi(); if (a && a.S && a.S.team) { const t = (a.S.teams || [])[a.S.cur]; return {team: a.S.team, name: a.S.teamName || 'Team', result: a.isStale && a.isStale() ? null : a.S.result, cc: a.S.cc, cheer: a.S.cheer, fix: t && t.fixed && t.pm && t.team === a.S.team && a.origTeam && asMade(t.team, a.origTeam(t.fixed)) ? t : null}; } } catch (e) {}
    try { const x = H().ccState && H().ccState(); if (x && x.team) return {team: x.team, name: x.teamName || 'Team'}; } catch (e) {}
    const pr = get('profiles', null), pk = get('prof', 'mine'), p = pr && pr[pk], t = p && p.teams && p.teams[p.cur];
    if (t && t.team) return {team: t.team, name: t.name || 'Team', cheer: p.cheer, cc: get('cc', null)};
    return {team: get('team', null), name: get('teamName', 'Team'), cc: get('cc', null), cheer: get('cheer', null)};
  }
  // 23.12.2026: Bild und Link zeigen nie den Score einer älteren Aufstellung: fehlt ein aktuelles Ergebnis, wird erst simuliert
  async function fresh(tick) {
    if (PEAK) return PEAK.fresh(tick);
    const a = H().ccApi && H().ccApi(); if (!a || !a.isStale || (a.S.result && !a.isStale())) return;
    if (![1, 2, 3, 4, 5, 6].every(i => a.S.team.slots[i])) return;
    // läuft gerade eine Simulation, kann sie noch zur Aufstellung davor gehören: dann ist ihr Ergebnis veraltet und es wird noch einmal gerechnet
    for (let n = 0; n < 3 && (!a.S.result || a.isStale()); n++) {
      if (!a.S.running) a.runSim('auto');
      for (let i = 0; i < 4800 && a.S.running; i++) await new Promise(r => setTimeout(r, 50));
    }
  }
  // Punkte und Umstände des Absenders, damit der Empfänger den Unterschied versteht
  const sharedOf = st => { const R = st.result; if (!R || !R.avg) return null; return {opp: (R.meta && R.meta.opp) || (st.cc && st.cc.oppSpecialty), avg: Math.round(R.avg), n: R.N, ch: st.cheer && st.cheer.on !== false ? (st.cheer.slots || []).filter(Boolean).length : 0}; };
  const chr = id => { const D = H().DATA; return D && D.charById ? D.charById[+id] : null; };
  const nm = id => { const c = chr(id); if (!c) return String(id || ''); try { return H().shortName ? H().shortName(c.name) : c.name; } catch (e) { return c.name; } };
  const img = (k, id) => { try { return H().imgUrl ? H().imgUrl(k, +id) : ''; } catch (e) { return ''; } };
  const LOC = () => lang() === 'de' ? 'de-DE' : 'en-US';
  const fmt = v => Math.round(+v || 0).toLocaleString(LOC());
  const fmtM = v => v >= 1e6 ? (v / 1e6).toLocaleString(LOC(), {minimumFractionDigits: 1, maximumFractionDigits: v >= 1e8 ? 1 : 2}) + (lang() === 'de' ? ' Mio.' : 'M') : fmt(v);

  // ---- Bausteine im Look der Seite (dunkle Karten, türkise Überschriften)
  const RC = {SP: '#c06bff', UR: '#ff6a3d', SSR: '#e3a21a', SR: '#9fadbd', R: '#3c78c8', N: '#7d838c'};
  // 17.12.2026 (Emder: Porträts wie im Spiel): hinter dem Kopf der runde Hintergrund der Seltenheit aus dem Spiel (hub/portrait.js), dünner weißer Rand wie der Ring im Spiel
  const face = (id, sz) => { const c = chr(id), u = img('head', id), gp = window.HFH_GP && c ? `background:url(${HFH_GP.base}portrait/bg${HFH_GP.rare(c.rarity)}.png) center/100% 100% no-repeat;border:2px solid #fff` : `border-color:${RC[c && c.rarity] || '#7d838c'}`; return `<span class="ts-face" style="width:${sz}px;height:${sz}px;${gp}">${u ? `<img src="${u}" alt="">` : ''}</span>`; };
  const who = (id, sub, sz) => `<span class="ts-who">${face(id, sz || 50)}<span class="ts-wt"><b>${esc(nm(id))}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span></span>`;
  const card = (title, body) => `<section class="ts-card"><h3>${esc(title)}</h3>${body}</section>`;
  const muted = t => `<div class="ts-muted">${esc(t)}</div>`;
  const cap = t => `<div class="ts-cap">${esc(t)}</div>`;
  const CSS = `.ts-box{position:fixed;left:-30000px;top:0;width:1280px;padding:18px;box-sizing:border-box;background:#0d0d12;color:#fff;font-family:"Libre Franklin",Arial,sans-serif;line-height:1.25}
.ts-box *{box-sizing:border-box}.ts-head{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin:0 4px 12px}.ts-head b{font-size:30px;font-weight:800;min-width:0;overflow-wrap:anywhere}.ts-head span{flex:none;font-size:15px;font-weight:600;color:#7fd8e6}
.ts-new{margin:-5px 4px 12px;font-size:16px;font-weight:600;color:#cfe3ee}.ts-new b{color:#ffd166}
.ts-court{display:block;width:100%;border-radius:14px}.ts-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px;margin-top:14px}.ts-grid.one{grid-template-columns:minmax(0,1fr)}.ts-col{display:flex;flex-direction:column;gap:14px;min-width:0}.ts-grow{flex:1 0 auto;display:flex;flex-direction:column;justify-content:space-between}.ts-grow.ts-top{justify-content:flex-start}
.ts-card{background:#1b1b26;border:1px solid rgba(127,216,230,.18);border-radius:14px;padding:14px 16px}.ts-card h3{margin:0 0 10px;font-size:15px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#7fd8e6}
.ts-muted{color:#adadc0;font-size:17px}.ts-cap{color:#adadc0;font-size:13px;font-weight:700;margin:10px 0 6px;text-transform:uppercase;letter-spacing:.05em}
.ts-row{display:flex;justify-content:space-between;gap:10px;padding:4px 0;font-size:17px;color:#cfe3ee}.ts-row b{color:#fff;text-align:right}
.ts-face{display:inline-block;border-radius:50%;overflow:hidden;flex:none;background:#23233a;border:3px solid #7d838c}.ts-face img{width:100%;height:100%;object-fit:cover;display:block}
.ts-who{display:inline-flex;align-items:center;gap:10px;min-width:0}.ts-wt{display:flex;flex-direction:column;min-width:0}.ts-wt b{font-size:19px;white-space:nowrap}.ts-wt small{font-size:14px;color:#adadc0}
.ts-sub{display:flex;align-items:center;gap:12px;padding:6px 0;border-top:1px solid rgba(255,255,255,.06)}.ts-sub:first-of-type{border-top:0}.ts-rl{flex:none;width:118px;font-size:16px;font-weight:700;color:#ffd166}.ts-rl small{display:block;font-weight:600;color:#adadc0}.ts-ar{font-size:24px;font-weight:800;color:#7fd8e6;flex:none}
.ts-sc{margin-top:14px;background:#1b1b26;border:1px solid rgba(127,216,230,.18);border-radius:14px;padding:14px 16px}.ts-sch{display:flex;justify-content:space-between;align-items:center;gap:14px;min-height:24px}.ts-sch h3{margin:0;font-size:15px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#7fd8e6}.ts-sch span{display:inline-flex;align-items:center;gap:7px;font-size:17px;font-weight:600;color:#cfe3ee}.ts-sch img{width:24px;height:24px}
.ts-s3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:10px}.ts-s{background:#13131b;border-left:6px solid var(--c);border-radius:12px;padding:10px 16px 12px}.ts-s span{display:block;font-size:14px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:#adadc0}.ts-s b{display:block;margin-top:2px;font-size:33px;font-weight:800;line-height:1.15;color:var(--c);white-space:nowrap}
.ts-kv{display:flex;justify-content:space-between;gap:12px;font-size:16px;color:#adadc0;margin-top:10px}.ts-kv b{color:#fff}
.ts-spec{display:flex;align-items:center;gap:10px;font-size:18px;padding:4px 0}.ts-spec img{width:34px;height:34px}.ts-spec .k{color:#adadc0;width:180px;flex:none;font-size:16px}
.ts-spk{display:flex;gap:8px;flex-wrap:wrap}.ts-spk .n{display:flex;flex-direction:column;align-items:center;gap:4px;width:92px;font-size:14px;color:#cfe3ee;text-align:center}.ts-spk .n>b{color:#7fd8e6;font-size:14px}.ts-spk .w{width:132px}.ts-spk .w>b{min-height:34px;display:flex;align-items:flex-end}
.ts-empty{display:inline-block;border-radius:50%;background:#13131b;border:2px dashed rgba(255,255,255,.25)}
.ts-co{display:flex;gap:12px;align-items:center}.ts-co .pic{width:78px;height:78px;border-radius:12px;overflow:hidden;background:#23233a;flex:none;position:relative}.ts-co .pic img{width:100%;height:100%;object-fit:cover}.ts-co .pic i{position:absolute;right:3px;bottom:3px;background:#0d0d12;color:#fff;font:800 13px sans-serif;font-style:normal;border-radius:8px;padding:1px 6px}
.ts-desc{font-size:15px;color:#cfe3ee;border-left:3px solid #7fd8e6;padding-left:10px}.ts-desc b{color:#ffd166}.ts-pa{font-size:15px;color:#cfe3ee;padding:3px 0}.ts-pa b{display:inline-block;min-width:34px;color:#ffd166}
.ts-ch{display:flex;gap:12px}.ts-ch .c{flex:1;min-width:0;text-align:center;font-size:14px;color:#ffd166}.ts-ch .c .p{width:100%;aspect-ratio:1;border-radius:12px;overflow:hidden;background:#13131b;margin-bottom:6px}.ts-ch .c .p img{width:100%;height:100%;object-fit:cover}.ts-ch .c b{display:block;color:#fff;font-size:14px}
.ts-rh{margin:12px 0 4px;padding-top:10px;border-top:1px solid rgba(255,255,255,.08);font-size:16px;color:#ffd166;text-transform:uppercase;letter-spacing:.05em}.ts-rg:first-of-type .ts-rh{margin-top:0;padding-top:0;border-top:0}
.ts-sub2{display:flex;align-items:center;gap:12px;padding:6px 0 6px 10px;border-left:5px solid var(--c);border-radius:3px;margin:4px 0}.ts-for{font-size:15px;font-weight:700;color:#adadc0;flex:none}
.ts-bonds{display:block;width:100%;border-radius:10px}.ts-on{color:#7ee787 !important}.ts-offc{color:#adadc0 !important}`;

  // ---- die Teile
  // Was es in der gerechneten Region noch nicht gibt (24.12.2026): Karten, und Memories, denn sie kommen mit ihrer Karte. Der Termin steht dabei, sobald
  // der Release-Plan (wiki/lib/release.js) ihn kennt. In Japan fehlt nur, was dort einen späteren Termin hat, für Global weiß es HFH.isGlobal.
  function notOut(st) {
    const T = st.team, k = {jp: 'jp', gl: 'gl', glf: 'gl'}[st.cc && st.cc.region], plan = (window.HFH_REL || {}).chars || [], today = new Date().toISOString().slice(0, 10), out = [];
    const add = (id, mem) => {
      const d = (plan.find(c => +c.id === id) || {})[k] || '';
      if (chr(id) && (k === 'jp' ? d > today : !H().isGlobal(id)) && !out.some(x => x.id === id)) out.push({id, mem, d});
    };
    const all = k ? Object.values(T.slots || {}).concat(T.libero, T.bench || []).filter(p => p && p.id) : [];
    all.forEach(p => add(+p.id, false)); all.forEach(p => { if (p.memory) add(p.memory.id % 10000, true); });
    const at = x => (H().SP_ORDER.indexOf(x.id) + 1) || 999; return {k, list: out.sort((a, b) => at(a) - at(b))};   // in der Reihenfolge, in der sie erscheinen
  }
  function partNew(st, l) {
    const {k, list} = notOut(st), day = d => { const t = new Date(d + 'T12:00'); return t.toLocaleDateString(LOC(), Object.assign({day: 'numeric', month: 'short'}, t.getFullYear() !== new Date().getFullYear() ? {year: 'numeric'} : {})); };
    return list.length ? `<div class="ts-new"><b>${esc(l.later[k])}:</b> ${list.map(x => { const t = [x.mem && l.mem, x.d && day(x.d)].filter(Boolean).join(', '); return esc(nm(x.id) + (t ? ` (${t})` : '')); }).join(', ')}</div>` : '';
  }
  // Durchschnitt, höchster und niedrigster Score stehen immer im Bild, dazu wie viele Matches gegen welchen Gegner; more = Zeile mit Median, 80-%-Bereich und Rallyes
  function partScore(st, l, more) {
    if (PEAK) return PEAK.score(st, l);
    const R = st.result, box = (sub, body) => `<section class="ts-sc"><div class="ts-sch"><h3>${esc(l.score)}</h3><span>${sub}</span></div>${body}</section>`;
    if (!R) return box(esc(l.noScore), '');
    const I = specOf(st), IM = H().SPEC_IMG || {}, vs = SPN[I.opp] ? `${esc(l.vs)} ${IM[I.opp] ? `<img src="${IM[I.opp]}" alt="">` : ''}${SPN[I.opp]}` : esc(l.vsX[I.opp] || '');
    const t = (c, k, v) => `<div class="ts-s" style="--c:${c}"><span>${esc(k)}</span><b>${fmtM(v)}</b></div>`, kv = (k, v) => `<span>${esc(k)} <b>${esc(v)}</b></span>`;
    // „Beste Teams“ gibt es mit perfekten und mit durchschnittlichen Potentials (und Coach): dasselbe Team, aber gut 15 % Unterschied
    return box([esc(l.games(R.N)), vs, esc(l.reg[st.cc && st.cc.region] || ''), st.fix ? esc(l.gear(st.fix.pm === 'perfect', st.fix.cm === 'perfect')) : ''].filter(Boolean).join('<span>·</span>'),
      `<div class="ts-s3">${t('#ffd166', l.avg, R.avg)}${t('#7ee787', l.hi, R.max)}${t('#ff9a7a', l.lo, R.min)}</div>`
      + (more ? `<div class="ts-kv">${kv(l.median, fmtM(R.median))}${kv(l.range, fmtM(R.p10) + ' – ' + fmtM(R.p90))}${R.rallies ? kv(l.points, (+R.rallies).toLocaleString(LOC(), {maximumFractionDigits: 1})) : ''}</div>` : ''));
  }
  // Specialty und Gegner aus dem Ergebnis: im Bild steht immer der Gegner, gegen den gerechnet wurde, nie ein alter Stand der Seite
  const SPN = {power: 'Power', quick: 'Quick', block: 'Block', receive: 'Receive'};
  const specOf = st => { const m = st.result && st.result.meta; return m ? {our: m.specialty || '', lv: m.specLevel, opp: m.opp || 'always', counter: !!m.counterSpec, pct: m.counterPct} : null; };
  function partSpec(st, l) {
    const I = specOf(st), IM = H().SPEC_IMG || {}, line = (k, ic, v) => `<div class="ts-spec"><span class="k">${esc(k)}</span>${ic ? `<img src="${ic}" alt="">` : ''}<b>${esc(v)}</b></div>`;
    const out = (a, b, c) => card(l.spec, a + b + (c ? `<div class="ts-muted" style="margin-top:6px;font-size:15px">${esc(c)}</div>` : ''));
    if (I) {
      const {our, opp} = I, bad = SPN[opp] && our && H().COUNTERS && H().COUNTERS[opp] === our;
      return out(line(l.lineup, IM[our], our ? `${SPN[our] || our} ${I.lv}/${our === 'receive' ? 7 : 6}` : l.none0), line(l.opp, IM[opp], SPN[opp] || (opp === 'always' ? l.oppAlways : l.none0)),
        !our ? l.cntNone : I.counter ? (opp === 'always' ? l.cntAll(I.pct) : l.cnt(SPN[our], SPN[opp], I.pct)) : bad ? l.cntBad(SPN[our]) : l.cntNo);
    }
    // noch kein Ergebnis (Team unvollständig): die Zeilen „Lineup Specialty“ und „Gegner“ im Specialty-Kasten der Seite
    const el = document.querySelector('#court .bpanel.spec .st-specrows'); if (!el) return '';
    const kids = [...el.children], first = kids[0] && kids[0].querySelector('b');
    const ic = x => { const i = x && x.querySelector('.si img'); return i ? i.getAttribute('src') : ''; }, txt = x => x ? x.textContent.replace(/\s+/g, ' ').trim() : '';
    const oppSel = el.querySelector('#oppSpec'), oppEl = oppSel ? oppSel.closest('.ssel') : kids.map(k => k.querySelector('b')).filter(Boolean).slice(-1)[0];
    return out(line(l.lineup, ic(first), txt(first) || l.none0), line(l.opp, ic(oppEl), (oppSel ? oppSel.options[oppSel.selectedIndex].text : txt(oppEl)) || l.none0), txt(el.querySelector('.cnt span')));
  }
  // Wechsel-Ablauf (Emder 15.12.2026): nach Rallye gruppiert, „X für Y“ mit Köpfen und Feldplatz, Farbe wie der Pfeil im Bild
  function partSubs(T, l) {
    const ev = subSteps(T); if (!ev.length) return card(l.subs + ' (0/4)', muted(l.noSubs));
    const res = (id, t) => { const p = playerOf(T, id); return [t, p && p.R != null ? 'R' + p.R : ''].filter(Boolean).join(' · '); };
    const row = e => `<div class="ts-sub2" style="--c:${e.col}">${who(e.inn, res(e.inn, l.inTxt), 50)}<span class="ts-for">${esc(l.forW)}</span>${who(e.out, res(e.out, l.pos(e.s)), 50)}</div>`;
    return card(l.subs + ' (' + ev.length + '/4)', [...new Set(ev.map(e => e.n))].map(n => `<div class="ts-rg"><div class="ts-rh"><b>${esc(l.after(n))}</b></div>${ev.filter(e => e.n === n).map(row).join('')}</div>`).join(''));
  }
  function partLibero(T, l) {
    // spielt weder in der Aufstellung noch nach einem Wechsel jemand auf dieser Position, kommt der Libero nie aufs Feld
    const id = T.libero && T.libero.id, lf = T.liberoFor || 'MB', on = Object.values(T.slots || {}).map(p => p && p.id).concat((T.subs || []).map(x => x && x.out && x.in)).some(i => (chr(i) || {}).pos === lf);
    return card(l.li, (id ? who(id, on ? l.liFor(lf) : l.liOff, 56) : muted(l.noLi))
      + `<div class="ts-row" style="margin-top:8px"><span>${esc(l.auto)}</span><b class="${T.autoSwitch ? 'ts-on' : 'ts-offc'}">${esc(T.autoSwitch ? l.on : l.off)}</b></div>`);
  }
  function partServe(T, l) {
    const s = T.serveSub, ok = s && s.out && s.in;
    return card(l.serve, ok ? `<div class="ts-sub">${who(s.out)}<span class="ts-ar">⇄</span>${who(s.in)}</div>` : muted(l.noServe));
  }
  function partAttack(T, l) {
    const open = T.opening || [];
    const pic = id => id ? face(id, 62) : '<span class="ts-empty" style="width:62px;height:62px"></span>';
    const spikes = Array.from({length: Math.max(5, open.length)}, (_, i) => `<span class="n"><b>${i + 1}.</b>${pic(open[i])}<span>${esc(open[i] ? nm(open[i]) : l.free)}</span></span>`).join('');
    const pol = l.pol[T.attackPolicy === 'priority' || T.attackPolicy === 'best' ? T.attackPolicy : 'smart'];
    const pr = (T.priority || []).filter(Boolean);
    const prio = T.attackPolicy === 'priority' && pr.length ? `<div class="ts-row"><span>${esc(l.prio)}</span><b>${pr.map(nm).map(esc).join(' › ')}</b></div>` : '';
    const one = (lab, id, empty, extra) => `<span class="n w"><b>${esc(lab)}</b>${pic(id)}<span>${esc(id ? nm(id) : empty)}${extra ? `<br><small style="color:#adadc0">${esc(extra)}</small>` : ''}</span></span>`;
    return card(l.atk, `<div class="ts-row"><span>${esc(l.who)}</span><b>${esc(pol)}</b></div>${prio}
      ${cap(l.spikes)}<div class="ts-spk">${spikes}</div>
      <div class="ts-spk" style="margin-top:10px">${one(l.rest, T.attackRest, l.autoW)}${one(l.lead, T.blockLead, l.autoW)}${one(l.fin, T.finisher, l.nobody, T.finisher ? l.finP(['first', 'court'].includes(T.finishPoint) ? T.finishPoint : +T.finishPoint || 1) : '')}</div>
      <div class="ts-row" style="margin-top:8px"><span>${esc(l.concede)}</span><b class="${T.concedeFirst ? 'ts-on' : 'ts-offc'}">${esc(T.concedeFirst ? l.on : l.off)}</b></div>`);
  }
  function partCoach(T, l) {
    const c = T.coach, D = H().DATA, co = c && c.id && D && (D.coaches || []).find(x => +x.id === +c.id);
    if (!co) return card(l.coach, muted(l.noCoach));
    const Hh = H(), lv = Hh.coachLevel ? Hh.coachLevel(c) : (+c.level || 15), rar = Hh.coachRarity ? Hh.coachRarity(c) : (+c.lv || 3);
    let rating = 0; try { rating = Hh.coachRating ? Hh.coachRating(c) : 0; } catch (e) { rating = 0; }
    const desc = co.desc ? esc(co.desc).replace(/\{(\d+)\}/g, (_, i) => { const parts = String((co.params || [])[+i]).split('/'); return '<b>' + esc(parts[Math.min(parts.length, rar) - 1] || parts[0]) + '</b>'; }) : '';
    let pas = []; try { pas = Hh.coachPAs ? Hh.coachPAs(c) : []; } catch (e) { pas = []; }
    const u = img('coach', co.id);
    return card(l.coach, `<div class="ts-co"><span class="pic">${u ? `<img src="${u}" alt="">` : ''}<i>${lv}</i></span><span class="ts-wt"><b style="font-size:21px">${esc(co.name)}</b><small>${esc(co.school || '')} · ${esc(l.rar[rar] || '')} · Lv ${lv}</small>${rating ? `<small>${esc(l.rating)} <b style="color:#ffd166;font-size:15px">${fmt(rating)}</b></small>` : ''}</span></div>
      ${desc ? `${cap(l.guide)}<div class="ts-desc">${desc}</div>` : ''}
      ${pas.length ? `${cap(l.pa)}${pas.map(p => `<div class="ts-pa"><b>${esc(p.pos)}</b> ${esc(Hh.paText ? Hh.paText(p) : '')}</div>`).join('')}` : ''}`);
  }
  function partCheer(st, l) {
    const ch = st.cheer, Hh = H();
    if (!ch) return '';
    if (ch.on === false) return card(l.cheer, muted(l.cheerOff));
    const own = id => id && (ch.list || []).find(x => x.id === id && x.own);
    const dep = (ch.slots || []).slice(0, 3).map(own).filter(Boolean);
    if (!dep.length) return card(l.cheer, muted(l.noCheer));
    return card(l.cheer, `<div class="ts-ch">${dep.map(c => { const inf = Hh.cheerInfo ? Hh.cheerInfo(c.id) : null, u = Hh.CHEER_ART ? Hh.CHEER_ART[c.id] : '';
      return `<div class="c"><div class="p">${u ? `<img src="${u}" alt="">` : ''}</div><b>${esc(inf ? inf.name : c.id)}</b>${c.stars ? '★'.repeat(Math.min(6, +c.stars)) : ''}</div>`; }).join('')}</div>`);
  }

  // ---- Spielfeld fürs Bild (Emder 24.12.2026: „die Pfeile sollen sich nicht überschneiden und auch nicht die Spieler verdecken“,
  // „so machen, dass sich die Spieler nicht extra so spreaden müssen“). Die Karten stehen so eng wie in der Aufstellung der Seite, am
  // PC und am Handy gleich. Die Pfeile laufen außen herum: zur hinteren Reihe (1, 6, 5) über ihr entlang und von oben hinein, zur
  // vorderen (Libero, 2, 3, 4) unter ihr entlang und von unten hinein, jeder auf eigener Bahn. Kreuzungsfrei wird das durch die
  // Reihenfolge: Die Bahn mit dem Ziel ganz rechts liegt den Karten am nächsten, und die Köpfe auf der Bank stehen in derselben Folge
  // (oben die für die hintere Reihe, unten die für die vordere, dazwischen, wer nicht eingewechselt wird).
  // courtPlan rechnet nur (ohne Seite), damit tools/cc/teambild-plan-test.cjs jede Anordnung prüfen kann.
  const ARC = ['#5cf27a', '#4fd3ff', '#ffc23a', '#ff7ad9'];   // Farben der Wechsel-Pfeile, gleiche Reihenfolge wie die Wechsel-Liste
  const CW = 1244, KW = 165, KH = 235, ROWS = 237, NUM = 22, HEAD = 62;   // Karte und Reihenabstand wie auf der Seite bei 1244 px Breite
  const SX = {1: 410, 6: 628, 5: 846, L: 280, 2: 498, 3: 716, 4: 934}, BACK = ['1', '6', '5'], FRONT = ['L', '2', '3', '4'];
  const SHIFT = 130, LANE = 16, TRACK = 936, PX = 950, PW = 134, PH = 62, MX = 1090, MW = 62, HX = 1191;   // mit Pfeilen rückt die Mannschaft nach links, rechts stehen Schild, Memory und Kopf nebeneinander
  // Rand der Karte im Kasten von 235 Höhe, off = Abstand zur Mitte (Ecken abgeschrägt; oben sitzen Seltenheit und Position in den Ecken)
  const rimTop = off => Math.min(5 + Math.abs(off) * .34, 15), rimLow = off => 230 - Math.abs(off) * .3;
  // mehrere Pfeile auf dieselbe Karte: nebeneinander; num = unter der Karte sitzt in der Mitte die Positionsnummer
  const SPREAD = {free: [[0], [-34, 34], [-30, 0, 30], [-45, -15, 15, 45]], num: [[34], [-34, 34], [-34, 31, 63], [-63, -31, 31, 63]]};
  // die Wechsel, die der Simulator wirklich macht (doSubs), mit dem Platz des Ausgewechselten (L = Libero): höchstens vier, niemand kommt
  // herein, der schon spielt, und ein Libero nur für den Libero. Wer in derselben Pause erst noch hinausgeht, ist danach an der Reihe.
  function subSteps(T) {
    const cur = {L: T.libero ? +T.libero.id : 0}, res = [], at = id => Object.keys(cur).find(k => cur[k] === id), li = id => (chr(id) || {}).pos === 'Li';
    for (let s = 1; s <= 6; s++) cur[s] = T.slots && T.slots[s] ? +T.slots[s].id : 0;
    const all = (T.subs || []).filter(x => x && x.out && x.in).map(x => ({n: +x.afterRally || 1, inn: +x.in, out: +x.out}));
    [...new Set(all.map(e => e.n))].sort((a, b) => a - b).forEach(n => {
      const now = all.filter(e => e.n === n), here = Object.values(cur);
      now.filter(e => !here.includes(e.inn)).concat(now.filter(e => here.includes(e.inn))).forEach(e => {
        const s = at(e.out); if (res.length > 3 || !s || at(e.inn) || li(e.inn) !== (s === 'L')) return;
        cur[s] = e.inn; res.push({...e, s, i: res.length, col: ARC[res.length]});
      });
    });
    return res;
  }
  // Memory als kleines Bild mit der Stufe als römische Zahl in der Ecke, bei jedem Spieler auf Feld und Bank (Emder 24.12.2026), wie im Team-Bild
  // des Discord-Bots. Wer keine trägt, zeigt nichts. Unter dem Bild liegt das Zeichen der Art, falls das Bild nicht lädt.
  const memTile = p => {
    const m = p && p.memory && H().DATA.memById[p.memory.id], A = H().ART; if (!m) return '';
    return `<span class="tsc-m">${A.memIcon(A.memKind(m.name))}${A.memPic(m).replace(' loading="lazy"', '')}<b>${['I', 'II', 'III', 'IV', 'V'][Math.max(1, Math.min(5, +p.memory.lv || 5)) - 1]}</b></span>`;
  };
  const playerOf = (T, id) => (T.bench || []).concat(Object.values(T.slots || {}), T.libero || null).find(p => p && +p.id === +id);
  function courtPlan(T, arrows) {
    const ev = arrows ? subSteps(T) : [], bench = (T.bench || []).map(p => p ? +p.id : 0).filter(Boolean), slots = {};
    const up = ev.filter(e => BACK.includes(e.s)), low = ev.filter(e => !up.includes(e)), dx = ev.length ? SHIFT : 0;
    const top = up.length ? 16 + (up.length - 1) * LANE + 33 : 27, front = top + ROWS;
    BACK.forEach(s => { slots[s] = {x: SX[s] - dx, y: top}; }); FRONT.forEach(s => { slots[s] = {x: SX[s] - dx, y: front}; });
    Object.keys(slots).forEach(s => {
      const g = ev.filter(e => e.s === s), sp = SPREAD[BACK.includes(s) || s === 'L' ? 'free' : 'num'][g.length - 1];
      g.forEach((e, j) => { e.off = sp[up.includes(e) ? j : g.length - 1 - j]; e.x = slots[s].x + e.off; });
    });
    up.sort((a, b) => a.x - b.x).forEach((e, i) => { e.lane = 16 + i * LANE; });
    low.sort((a, b) => b.x - a.x).forEach((e, i) => { e.lane = front + KH + NUM + 13 + i * LANE; });
    // Bank von oben nach unten; wer zurückkommt oder ein zweites Mal hereinkommt, hat keinen eigenen Platz dort und bekommt einen Kopf dazu (first = false)
    const seen = new Set(), row = e => { const first = bench.includes(e.inn) && !seen.has(e.inn); seen.add(e.inn); return {id: e.inn, e, first}; };
    const a = up.map(row), z = low.map(row), rows = a.concat(bench.filter(id => !seen.has(id)).map(id => ({id, e: null, first: true})), z);
    const H = Math.max(front + KH + NUM + (low.length ? 28 + (low.length - 1) * LANE : 20), rows.length * 74 + 20);   // kommen zwei zurück, sind es acht Köpfe
    const step = Math.min(96, (H - 20) / Math.max(1, rows.length)); rows.forEach((r, i) => { r.y = (H - rows.length * step) / 2 + (i + .5) * step; if (r.e) r.e.py = r.y; });
    // senkrechte Spuren rechts neben den Karten: Zur oberen Bahn geht das unterste Schild ganz links, zur unteren das oberste
    [up, low.slice().reverse()].forEach(g => g.forEach((e, i) => { e.tx = TRACK - i * (g.length > 3 ? 12 : 14); }));
    ev.forEach(e => {
      e.dir = up.includes(e) ? 1 : -1; e.tip = [e.x, e.dir > 0 ? top + rimTop(e.off) - 4 : front + rimLow(e.off) + 4];
      e.pts = [[PX, e.py], [e.tx, e.py], [e.tx, e.lane], [e.x, e.lane], e.tip];
    });
    return {H, slots, rows, ev: up.concat(low)};
  }
  // Linienzug mit runden Ecken
  function roundPath(p, r) {
    const f = v => +v.toFixed(1), q = p.filter((a, i) => !i || Math.hypot(a[0] - p[i - 1][0], a[1] - p[i - 1][1]) > .5);
    let d = `M${f(q[0][0])} ${f(q[0][1])}`;
    for (let i = 1; i < q.length - 1; i++) {
      const [a, b, c] = [q[i - 1], q[i], q[i + 1]], la = Math.hypot(b[0] - a[0], b[1] - a[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), m = Math.min(r, la / 2, lc / 2);
      d += `L${f(b[0] - (b[0] - a[0]) / la * m)} ${f(b[1] - (b[1] - a[1]) / la * m)}Q${f(b[0])} ${f(b[1])} ${f(b[0] + (c[0] - b[0]) / lc * m)} ${f(b[1] + (c[1] - b[1]) / lc * m)}`;
    }
    const z = q[q.length - 1]; return d + `L${f(z[0])} ${f(z[1])}`;
  }
  const arrowSvg = P => `<svg class="tsc-arr" viewBox="0 0 ${CW} ${P.H}" width="${CW}" height="${P.H}" xmlns="http://www.w3.org/2000/svg">${P.ev.map(e => {
    const [x, y] = e.tip, d = roundPath(e.pts.slice(0, -1).concat([[x, y - e.dir * 15]]), 9), hd = `${x},${y} ${x - 12},${y - e.dir * 20} ${x + 12},${y - e.dir * 20}`;
    return `<g data-i="${e.i}"><path d="${d}" fill="none" stroke="#0a0a0e" stroke-width="10"/><polygon points="${hd}" fill="#0a0a0e" stroke="#0a0a0e" stroke-width="4" stroke-linejoin="round"/>`
      + `<path d="${d}" fill="none" stroke="${e.col}" stroke-width="6"/><polygon points="${hd}" fill="${e.col}"/></g>`;
  }).join('')}</svg>`;

  // Das Spielfeld der Seite nachgebaut: Karten, Nummern, Köpfe und Kasten oben links sind Kopien, nur Platz und Größe sind eigen.
  // Es steht in einem eigenen, unsichtbaren #court am Ende der Seite: Neuzeichnen der Seite stört das Bild nicht.
  function courtStage(T, st, arrows) {
    const src = document.querySelector('#court .bstage'); if (!src) return null;
    const l = L(), P = courtPlan(T, arrows), root = document.createElement('div'), stage = document.createElement('div'), px = v => +v.toFixed(2) + 'px';
    root.id = 'court'; root.className = 'tsc-root'; root.setAttribute('aria-hidden', 'true');
    const R = '#court.tsc-root .bfield.fill';
    root.setAttribute('data-noi18n', '');
    root.innerHTML = `<style>${CSS}
.tsc-root{position:fixed;left:-30000px;top:0;width:${CW}px}${R}{max-width:none;margin:0;padding:0;width:${CW}px}${R} .bstage{width:${CW}px;margin:0;border-radius:14px;box-shadow:none}
${R} .bstage>*{--sw:${KW}px}${R} .bslot{width:${KW}px}${R} .pnum{width:${NUM}px}${R} .bs-tl{zoom:${P.ev.length ? .74 : .85};left:24px;top:18px;max-width:none}${R} .bs-tr{display:grid;grid-template-columns:auto auto;align-items:center;justify-items:start;gap:0 8px}${R} .bs-tr .tr-bolt{justify-self:center}${R} .bs-bench{display:block;left:0;top:0;right:0;bottom:0}
${R} .bdot{position:absolute;width:${HEAD}px;height:${HEAD}px;margin:0;zoom:1;--gp-pw:flex;transition:none;transform:none}
.tsc-r{position:absolute;right:-14px;top:-5px;z-index:3;min-width:28px;padding:0 4px;box-sizing:border-box;border:1.5px solid rgba(255,255,255,.9);border-radius:10px;background:#0a0a0e;color:#ffd166;font:800 13px/17px "Libre Franklin",Arial,sans-serif;text-align:center}
.tsc-m{position:absolute;z-index:5;display:block;box-sizing:border-box;width:${MW}px;height:${MW * .5625 + 2}px;overflow:hidden;border:2px solid #fff;border-radius:6px;background:#1f1f2e;box-shadow:0 1px 5px rgba(0,0,0,.6)}.bslot .tsc-m{right:11px;bottom:55px;width:88px;height:51px}${R} .repf{top:41%;left:36px}
.tsc-m img,.tsc-m svg{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover}.tsc-m b{position:absolute;left:0;top:0;min-width:19px;padding:0 5px 1px 4px;box-sizing:border-box;border-radius:0 0 7px 0;background:#0a0a0e;color:#ffd166;font:800 13px/16px "Libre Franklin",Arial,sans-serif;text-align:center}
.tsc-arr{position:absolute;left:0;top:0;z-index:4}.tsc-lk{position:absolute;z-index:4;height:6px;background:var(--c)}
.tsc-pill{position:absolute;z-index:5;left:${PX}px;width:${PW}px;height:${PH}px;padding:3px 6px 4px;box-sizing:border-box;border-radius:11px;background:#0a0a0e;border:3px solid var(--c);display:flex;flex-direction:column;justify-content:center;text-align:center;white-space:nowrap;font-family:"Libre Franklin",Arial,sans-serif;line-height:1.16}
.tsc-pill b{font-size:16px;font-weight:800;color:#fff}.tsc-pill span{font-size:12.5px;font-weight:600;color:#c7c7d4}.tsc-pill i{font-style:normal;font-size:13.5px;font-weight:800;color:var(--c)}</style><div class="bfield fill"></div>`;
    stage.className = src.className + ' tshot-snap'; stage.style.height = P.H + 'px';
    const copy = el => { const c = el.cloneNode(true); c.classList.remove('sel'); c.querySelectorAll('.memf').forEach(x => x.remove()); return c; };
    const put = (el, x, y) => { el.style.left = px(x); el.style.top = px(y); stage.appendChild(el); };
    const bg = src.querySelector('.bs-svg'); if (bg) stage.appendChild(bg.cloneNode(true));
    const tl = src.querySelector('.bs-tl');
    if (tl) {   // Rad und Zeichen aus dem Ergebnis: das Bild zeigt den Gegner, gegen den gerechnet wurde
      const c = copy(tl), I = PEAK ? null : specOf(st), IM = H().SPEC_IMG || {}, lines = c.querySelectorAll('.ls-line');
      c.querySelectorAll('.ls-btn').forEach(x => x.remove());
      if (PEAK) PEAK.corner(c, st);
      if (I) {
        const w = c.querySelector('.bs-wh'); if (w && H().wheelSvg) w.innerHTML = H().wheelSvg(I.our ? [I.our] : [], IM[I.opp] ? I.opp : null);
        [I.our, I.opp].forEach((k, i) => { const ln = lines[i], ic = ln && ln.querySelector('.ls-ic'); if (ic) { ic.innerHTML = IM[k] ? `<img src="${IM[k]}" alt="">` : ''; ln.classList.toggle('none', !IM[k]); } });
      }
      stage.appendChild(c);
    }
    Object.entries(P.slots).forEach(([s, q]) => {
      const el = src.querySelector(s === 'L' ? '.bslot[data-kind="libero"]' : `.bslot[data-kind="slot"][data-idx="${s}"]`), no = src.querySelector(`.pnum.p${s}`);
      if (el) { const c = copy(el); c.insertAdjacentHTML('beforeend', memTile(s === 'L' ? T.libero : T.slots[s])); put(c, q.x, q.y + KH / 2); }
      if (no) put(no.cloneNode(true), q.x, q.y + KH);
    });
    const bank = document.createElement('div'); bank.className = 'bs-bench'; stage.appendChild(bank);
    P.rows.forEach(r => {
      const i = (T.bench || []).findIndex(p => p && +p.id === r.id), el = r.first && i >= 0 && src.querySelector(`.bdot[data-kind="bench"][data-idx="${i}"]`);
      const h = el ? copy(el) : document.createElement('span');
      if (!el) { h.className = 'bdot tsc-face'; h.style.background = 'none'; h.style.boxShadow = 'none'; h.innerHTML = face(r.id, HEAD - 6); }   // kommt zurück oder kommt ein zweites Mal
      const pl = playerOf(T, r.id); if (pl && pl.R != null) h.insertAdjacentHTML('beforeend', `<b class="tsc-r">R${+pl.R}</b>`);   // Emder 24.12.2026: die Resonanz auch bei der Bank, wie auf den Karten
      h.style.left = px(HX - HEAD / 2); h.style.top = px(r.y - HEAD / 2); if (r.e) h.style.boxShadow = `0 0 0 4px ${r.e.col}`; bank.appendChild(h);
      const mt = memTile(pl); if (mt) { stage.insertAdjacentHTML('beforeend', mt); stage.lastElementChild.style.cssText = `left:${MX}px;top:${px(r.y - (MW * .5625 + 2) / 2)}`; }
      if (!r.e) return;
      const lk = document.createElement('i'), p = document.createElement('div'); lk.className = 'tsc-lk'; lk.style.cssText = `--c:${r.e.col};left:${PX + PW - 2}px;width:${HX - HEAD / 2 - PX - PW + 2}px;top:${px(r.y - 3)}`;
      p.className = 'tsc-pill'; p.style.cssText = `--c:${r.e.col};top:${px(r.y - PH / 2)}`; p.innerHTML = `<b>${esc(nm(r.e.inn))}</b><span>${esc(l.forW)} ${esc(nm(r.e.out))}</span><i>${esc(l.after(r.e.n))}</i>`;
      stage.appendChild(lk); stage.appendChild(p);
    });
    if (P.ev.length) stage.insertAdjacentHTML('beforeend', arrowSvg(P));
    root.querySelector('.bfield').appendChild(stage); document.body.appendChild(root);
    // das Team-Rating oben links endet vor der ersten Karte (andere Sprachen haben längere Wörter), lange Namen schrumpfen, bis sie ins Schild passen
    const box = stage.querySelector('.bs-tl'), tr = box && box.querySelector('.bs-tr'), end = P.slots[1].x - KW / 2 - 4, x0 = stage.getBoundingClientRect().left;
    for (let z = P.ev.length ? .74 : .85; tr && z > .45 && tr.getBoundingClientRect().right - x0 > end; z -= .02) box.style.zoom = z;
    stage.querySelectorAll('.tsc-pill > *').forEach(x => { for (let f = parseFloat(getComputedStyle(x).fontSize); x.scrollWidth > x.clientWidth && f > 9; f -= .5) x.style.fontSize = f + 'px'; });
    return {root, stage, plan: P};
  }

  // ---- Bild bauen
  let libP = null;
  const lib = () => libP || (libP = window.htmlToImage ? Promise.resolve(window.htmlToImage) : new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = HERE + 'html-to-image.js';
    s.onload = () => res(window.htmlToImage); s.onerror = () => { libP = null; rej(new Error('html-to-image')); };
    document.head.appendChild(s);
  }));
  async function saveBlob(blob, filename) {
    let DLc = null; try { DLc = await (window.claude && window.claude.use ? window.claude.use('downloads') : null); } catch (e) { DLc = null; }
    if (!DLc && blob && !window.claude) { const a = document.createElement('a'), url = URL.createObjectURL(blob); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000); return true; }
    if (!DLc || !blob) return false;
    try { await DLc.save({filename, data: new Uint8Array(await blob.arrayBuffer())}); return true; } catch (e) { return e && e.code === 'declined' ? null : false; }
  }
  // Bild in die Zwischenablage (zum Einfügen in Discord ohne Download). Die ClipboardItem bekommt das PNG als Promise,
  // damit der Aufruf noch im Klick passiert (Safari verlangt das). true = kopiert, false = geht hier nicht.
  async function copyBlob(blobP) {
    const C = navigator.clipboard;
    if (!C || !C.write || typeof window.ClipboardItem !== 'function' || !window.isSecureContext) return false;
    try { await C.write([new window.ClipboardItem({'image/png': blobP})]); return true; } catch (e) { console.warn('teamshot copy', e); return false; }
  }
  // Kopieren, sonst Download. Gibt den Text für die Meldung zurück (oder wirft, wenn das Bild nicht entsteht).
  async function share(o, mode, tick) {
    const l = L(), job = build(o, tick), blobP = job.then(r => r.blob);
    if (mode === 'copy') {
      if (await copyBlob(blobP)) return l.copyOk;
      const r = await job, s = await saveBlob(r.blob, fileName(r.name));
      if (s === false) throw new Error('save'); return s ? l.copyNo : '';
    }
    const r = await job, s = await saveBlob(r.blob, fileName(r.name));
    if (s === false) throw new Error('save'); return s ? l.ok : '';
  }
  const fileName = n => { const d = new Date(), z = x => String(x).padStart(2, '0'); return (PEAK ? PEAK.file : 'HFH_CC_Team_') + (String(n || 'Team').normalize('NFKD').replace(/[^\w\-]+/g, '_').replace(/^_+|_+$/g, '') || 'Team') + '_' + d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + '.png'; };
  const W = 1280, NIX = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';   // NIX = ein durchsichtiges Pixel, falls ein Bild erst beim Abfotografieren nicht mehr zu holen ist
  // wartet auf alle Bilder. Eins, das nicht lädt, kommt weg: Sonst scheitert das ganze Team-Bild daran. Darunter liegt das Zeichen der Art oder nichts
  const ready = el => Promise.all([...el.querySelectorAll('img')].map(im => im.complete && im.naturalWidth ? (im.decode ? im.decode().catch(() => 0) : 0)
    : im.complete ? im.remove() : new Promise(r => { im.addEventListener('load', r); im.addEventListener('error', () => { im.remove(); r(); }); })));
  // ein Teil der Seite als Bild (gleiche Breite am PC und Handy)
  async function snap(h2i, el, width, filter) {
    const w = el.getBoundingClientRect().width || 1, pr = width * 2 / w;
    const opt = {pixelRatio: pr, cacheBust: false, filter, imagePlaceholder: NIX, style: {margin: '0', transform: 'none'}};
    await h2i.toPng(el, Object.assign({}, opt, {pixelRatio: 1}));   // erster Lauf lädt die Bilder (Safari braucht das)
    return h2i.toPng(el, opt);
  }
  // Kästen auf zwei Spalten (Emders Skizze vom 24.12.2026): links Specialty, darunter die Wechsel; rechts der Libero-Wechsel, darunter
  // der Angriff. Alle anderen kommen dorthin, wo sonst ein Loch bliebe; bei wenigen Wechseln auch der Libero-Kasten. Was an Höhe noch
  // fehlt, bekommt der letzte Kasten der kürzeren Spalte.
  function arrange(grid) {
    const [a, b] = grid.children, all = [...a.children], fix = {spec: 0, subs: 0, attack: 1}, key = x => x.dataset.c;
    if (all.length < 2) { grid.classList.add('one'); b.remove(); return; }
    const free = all.filter(x => !(key(x) in fix)), h = new Map(all.map(x => [x, x.offsetHeight + 14]));
    const side = (x, m) => key(x) in fix ? fix[key(x)] : m >> free.indexOf(x) & 1;
    let best = null;
    for (let m = 0; m < 1 << free.length; m++) {
      const s = [0, 0], n = [0, 0]; all.forEach(x => { s[side(x, m)] += h.get(x); n[side(x, m)]++; });
      const li = free.find(x => key(x) === 'libero'), v = Math.abs(s[0] - s[1]) + (li && !side(li, m) ? 90 : 0) + (n[0] && n[1] ? 0 : 1e6);
      if (!best || v < best.v) best = {v, m};
    }
    all.forEach(x => { if (side(x, best.m)) b.appendChild(x); });
    if (!b.children.length) b.appendChild(all[all.length - 1]);
    if (!a.children.length) a.appendChild(all[0]);
    const s = [a, b].map(c => [...c.children].reduce((v, x) => v + x.offsetHeight + 14, 0)), low = s[0] < s[1] ? a : b;
    const last = low.lastElementChild, luft = Math.abs(s[0] - s[1]);
    last.classList.add('ts-grow'); if (luft > 16 * last.children.length) last.classList.add('ts-top');   // nur zwei Wechsel: oben anfangen statt weit auseinanderziehen
  }
  async function build(o, tick) {
    // Peak zeigt Angriff, Verteidigung und die anderen Reiter an derselben Stelle: Wer während der Rechnung weggeht, bekäme ein Bild ohne Feld oder
    // das des anderen Teams. Das Ergebnis bleibt gemerkt, beim zweiten Druck ist das Bild gleich da
    const at = PEAK && PEAK.here();
    if (!o.noScore) await fresh(tick);
    if (PEAK && PEAK.here() !== at) throw Object.assign(new Error('lineup left'), {gone: true});
    const l = L(), st = state(), T = st.team, h2i = await lib();
    if (!T) throw new Error('no team');
    let court = '', bonds = '';
    if (o.court) {
      const c = courtStage(T, st, o.arrows);
      if (c) { try { await ready(c.stage); court = await snap(h2i, c.stage, CW); } finally { c.root.remove(); } }
    }
    let bondsCard = '';
    if (o.bonds) {
      const bl = document.querySelector('#court .binfo .bpanel .blist');
      const has = bl && [...bl.children].some(x => x.tagName !== 'P');
      if (has) { const skipB = n => !(n.tagName === 'P' || (n.classList && n.classList.contains('hint'))); try { bonds = await snap(h2i, bl, (W - 36 - 14) / 2 - 34, skipB); } catch (e) { bonds = ''; } }
      bondsCard = card(l.bonds, bonds ? `<img class="ts-bonds" src="${bonds}" alt="">` : muted(l.noBonds));
    }
    const cards = PEAK ? PEAK.cards(st, l, o, bondsCard) : [['spec', o.spec && partSpec(st, l)], ['subs', o.subs && partSubs(T, l)], ['libero', o.libero && partLibero(T, l)], ['attack', o.attack && partAttack(T, l)], ['serve', o.serve && partServe(T, l)],
      ['coach', o.coach && partCoach(T, l)], ['cheer', o.cheer && partCheer(st, l)], ['bonds', bondsCard]];
    const show = cards.filter(c => c[1]), box = document.createElement('div'); box.className = 'ts-box'; box.setAttribute('data-noi18n', '');
    box.innerHTML = `<style>${CSS}${PEAK ? PEAK.css : ''}</style><div class="ts-head"><b>${esc(st.name)}</b><span>fly-high-hub.pages.dev · ${esc(l.site)}</span></div>${o.noScore ? '' : partNew(st, l)}
      ${court ? `<img class="ts-court" src="${court}" alt="">` : ''}${o.noScore ? '' : partScore(st, l, o.score)}
      ${show.length ? `<div class="ts-grid"><div class="ts-col">${show.map(c => c[1]).join('')}</div><div class="ts-col"></div></div>` : ''}`;
    document.body.appendChild(box);
    try {
      await ready(box);
      const grid = box.querySelector('.ts-grid'); if (grid) { [...grid.firstElementChild.children].forEach((x, i) => { x.dataset.c = show[i][0]; }); arrange(grid); }
      const o2 = {pixelRatio: 2, cacheBust: false, width: W, height: box.offsetHeight, backgroundColor: '#0d0d12', style: {left: '0', top: '0', position: 'static'}};
      await h2i.toBlob(box, o2);
      return {blob: await h2i.toBlob(box, o2), name: st.name};
    } finally { box.remove(); }
  }

  // ---- Knopf und Auswahlfenster
  function css() {
    if (document.getElementById('tshot-css')) return;
    const s = document.createElement('style'); s.id = 'tshot-css';
    s.textContent = `.tshot-w{position:absolute;z-index:6;bottom:1.4cqw;left:11cqw;display:flex;gap:.5em}
.tshot-snap .memf{opacity:0 !important;transition:none !important}
.tshot-b{display:inline-flex;align-items:center;gap:.5em;padding:.45em .95em;border:0;border-radius:99px;background:rgba(13,13,18,.78);color:#fff;font:700 max(11px,1.05cqw) sans-serif;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.35)}
@media (max-width:700px){.tshot-w{left:auto;right:11cqw}.tshot-b{padding:.5em .7em;font-size:13px}.tshot-b span+span{display:none}#tshotMsg{left:auto;right:11cqw}}
.tshot-b:hover{background:rgba(54,179,198,.92);color:#04161a}.tshot-b:disabled{opacity:.6;cursor:progress}.tshot-q{background:rgba(240,122,22,.92);color:#1a0d00}.tshot-q:hover{background:#ffb04a;color:#1a0d00}
#tshotMsg{position:absolute;z-index:6;bottom:calc(1.4cqw + 3em);left:11cqw;padding:.3em .8em;border-radius:8px;background:rgba(13,13,18,.85);color:#fff;font:600 max(11px,.95cqw) sans-serif}
.tsd{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:rgba(0,0,0,.55);padding:16px}
.tsd-box{width:min(440px,100%);max-height:calc(100vh - 32px);overflow:auto;background:#1b1b26;color:#fff;border:1px solid rgba(127,216,230,.3);border-radius:16px;box-shadow:0 18px 50px rgba(0,0,0,.5);font:15px/1.35 "Libre Franklin",Arial,sans-serif}
.tsd-h{position:sticky;top:0;z-index:1;background:#1b1b26;display:flex;justify-content:space-between;align-items:center;padding:14px 16px;border-bottom:1px solid rgba(255,255,255,.08)}.tsd-h b{font-size:17px;font-weight:800;font-style:italic}
.tsd-x{border:0;background:rgba(255,255,255,.1);color:#fff;width:30px;height:30px;border-radius:50%;font-size:18px;cursor:pointer}
.tsd-b{padding:12px 16px}.tsd-b p{margin:0 0 8px;color:#adadc0;font-size:13px;text-transform:uppercase;letter-spacing:.06em;font-weight:700}
.tsd-n{margin:2px 6px 4px;color:#cfe3ee;font-size:14px}.tsd-l{display:flex;align-items:center;gap:10px;padding:8px 6px;border-radius:8px;cursor:pointer}.tsd-l:hover{background:rgba(255,255,255,.05)}.tsd-l input{width:20px;height:20px;accent-color:#36b3c6;flex:none;margin:0}
.tsd-q{display:flex;gap:8px;margin:4px 0 6px}.tsd-q button{border:1px solid rgba(255,255,255,.2);background:none;color:#cfe3ee;border-radius:99px;padding:3px 12px;font:600 13px sans-serif;cursor:pointer}
.tsd-f{position:sticky;bottom:0;background:#1b1b26;display:flex;flex-wrap:wrap;justify-content:flex-end;gap:10px;padding:12px 16px;border-top:1px solid rgba(255,255,255,.08)}
.tsd-f button{border:0;border-radius:10px;padding:9px 16px;font:700 15px sans-serif;cursor:pointer}.tsd-c{background:rgba(255,255,255,.1);color:#fff}.tsd-cp{background:#36b3c6;color:#04161a}.tsd-ln{background:#48486b;color:#fff}.tsd-ln:disabled{opacity:.6;cursor:progress}.tsd-cp:disabled{opacity:.6;cursor:progress}.tsd-q .tsd-qs{border-color:#ffb04a;color:#ffd166}.tsd-ok{background:linear-gradient(180deg,#ffb04a,#f07a16);color:#1a0d00}.tsd-ok:disabled{opacity:.6;cursor:progress}
.tsd-m{padding:0 16px;color:#ffd166;font-size:14px}.tsd-m:empty{display:none}
.tsc-code{display:flex;flex-direction:column;align-items:center;gap:8px}.tsc-code[hidden]{display:none}.tsc-id{font:800 32px/1.2 ui-monospace,Consolas,monospace;letter-spacing:.14em;user-select:all;color:#fff}.tsc-url{color:#63d4e2;font-size:14px;word-break:break-all;text-align:center}
.tsc-row{display:flex;flex-wrap:wrap;justify-content:center;gap:10px}.tsc-row button,.tsc-open button{border:0;border-radius:10px;padding:9px 16px;font:700 15px sans-serif;cursor:pointer;background:#48486b;color:#fff}.tsc-row .tsc-main{background:#36b3c6;color:#04161a}
.tsc-msg{margin:10px 0;color:#ffd166;font-size:14px;text-align:center}.tsc-open{display:flex;flex-wrap:wrap;align-items:flex-end;gap:10px;border-top:1px solid rgba(255,255,255,.08);padding-top:12px}.tsc-open label{flex:1 1 180px;display:flex;flex-direction:column;gap:4px;color:#adadc0;font-size:13px}.tsc-open input{width:100%;box-sizing:border-box;padding:8px 10px;border-radius:10px;border:1px solid rgba(255,255,255,.2);background:#0d0d12;color:#fff;font:600 16px ui-monospace,Consolas,monospace}
.tsc-err{color:#ff9b8a;font-size:14px;margin-top:6px}.tsc-err:empty{display:none}`;
    document.head.appendChild(s);
  }
  function flash(t) { if (PEAK) return t && PEAK.say(t); const m = document.getElementById('tshotMsg'); if (!m || !t) return; m.textContent = t; m.hidden = false; clearTimeout(flash.t); flash.t = setTimeout(() => { m.hidden = true; }, 3500); }
  function openDlg(btn) {
    const l = L(), o = opts();
    const d = document.createElement('div'); d.className = 'tsd'; d.setAttribute('data-noi18n', '');
    d.innerHTML = `<div class="tsd-box" role="dialog" aria-modal="true" aria-label="${esc(l.title)}"><div class="tsd-h"><b>${esc(l.title)}</b><button type="button" class="tsd-x" aria-label="${esc(l.cancel)}">×</button></div>
      <div class="tsd-b"><p>${esc(l.pick)}</p><div class="tsd-q"><button type="button" class="tsd-qs" data-quick="1">⚡ ${esc(l.quick)}</button><button type="button" data-all="1">${esc(l.all)}</button><button type="button" data-all="0">${esc(l.none)}</button></div>
      <div class="tsd-n">${esc(l.always)}</div>${PARTS.map(k => `<label class="tsd-l"><input type="checkbox" data-k="${k}" ${o[k] ? 'checked' : ''}><span>${esc(l.parts[k])}</span></label>`).join('')}</div>
      <div class="tsd-m" aria-live="polite"></div><div class="tsd-f"><button type="button" class="tsd-c">${esc(l.cancel)}</button><button type="button" class="tsd-ln">🔗 ${esc(l.link)}</button><button type="button" class="tsd-cp" data-mode="copy">📋 ${esc(l.copy)}</button><button type="button" class="tsd-ok" data-mode="dl">📷 ${esc(l.dl)}</button></div></div>`;
    document.body.appendChild(d);
    const onKey = e => { if (e.key === 'Escape') close(); };
    const close = () => { d.remove(); document.removeEventListener('keydown', onKey); btn.focus(); };
    document.addEventListener('keydown', onKey);
    const cur = () => { const r = {}; d.querySelectorAll('[data-k]').forEach(i => { r[i.dataset.k] = i.checked; }); return r; };
    const ok = d.querySelector('.tsd-ok'), msg = d.querySelector('.tsd-m'), acts = [...d.querySelectorAll('[data-mode]')];
    const sync = () => { const none = !PARTS.some(k => cur()[k]); acts.forEach(b => { b.disabled = none; }); };
    d.addEventListener('click', e => {
      if (e.target === d || e.target.closest('.tsd-x') || e.target.closest('.tsd-c')) { close(); return; }
      if (e.target.closest('[data-quick]')) { d.querySelectorAll('[data-k]').forEach(i => { i.checked = !!QUICK[i.dataset.k]; }); saveOpts(cur()); sync(); return; }
      const a = e.target.closest('[data-all]'); if (a) { d.querySelectorAll('[data-k]').forEach(i => { i.checked = a.dataset.all === '1'; }); saveOpts(cur()); sync(); }
    });
    d.addEventListener('change', () => { saveOpts(cur()); sync(); });
    acts.forEach(b => b.addEventListener('click', async () => {
      const o2 = cur(); saveOpts(o2); if (!PARTS.some(k => o2[k])) return;
      acts.forEach(x => { x.disabled = true; }); msg.textContent = l.wait;
      try { const t = await share(o2, b.dataset.mode, f => { msg.textContent = `${l.wait} ${Math.round(f * 100)} %`; }); close(); flash(t); }
      catch (e) { console.warn('teamshot', e); msg.textContent = l.bad; acts.forEach(x => { x.disabled = false; }); }
    }));
    // Teams teilen per Kurzlink (15.12.2026): Bild + Team an /api/share, Link /t/<id> in die Zwischenablage
    const ln = d.querySelector('.tsd-ln');
    ln.addEventListener('click', async () => {
      const o2 = cur(); saveOpts(o2); ln.disabled = true; acts.forEach(x => { x.disabled = true; }); msg.textContent = l.linkWait;
      try {
        const j = await makeLink(PARTS.some(k => o2[k]) ? o2 : {court: true}, f => { msg.textContent = `${l.linkWait} ${Math.round(f * 100)} %`; });
        try { await navigator.clipboard.writeText(j.url); } catch (e) {}
        msg.innerHTML = esc(l.linkOk) + ` <a href="${esc(j.url)}" target="_blank" rel="noopener" style="color:#63d4e2;word-break:break-all">${esc(j.url)}</a>`;
      } catch (e) { console.warn('teamshot share', e); msg.textContent = e.empty ? l.teamEmpty : e.limit ? l.linkLimit : e.gone ? l.gone : l.linkBad; }
      finally { ln.disabled = false; sync(); }
    });
    sync(); ok.focus({preventScroll: true});
  }
  // Team an /api/share: {id, url}. Dasselbe Team (gleicher Name, gleiche Karten und Einstellungen) bekommt denselben Code wieder,
  // sonst verbraucht jedes Drücken einen der 40 neuen Links am Tag.
  const CODE_KEY = 'hfh-teamcodes';
  async function makeLink(parts, tick) {
    const has = t => !!t && Object.values(t.slots || {}).some(Boolean), none = () => Object.assign(new Error('empty'), {empty: true});
    if (!has(state().team)) throw none();   // sonst gäbe es einen Code für ein leeres Feld
    await fresh(tick); const st = state(); if (!has(st.team)) throw none();
    const T = PEAK ? PEAK.pack(st) : Object.assign({}, st.team), sh = PEAK ? null : sharedOf(st); delete T.guest; delete T.shared; if (sh) T.shared = sh;
    const body = {app: PEAK ? 'peak' : 'cc', name: st.name || 'Team', team: T};
    const text = JSON.stringify(body); let h = 0x811c9dc5; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    const key = `${body.app}:${text.length}:${(h >>> 0).toString(36)}`;
    let had = {}; try { had = JSON.parse(localStorage.getItem(CODE_KEY) || '{}') || {}; } catch (e) {}
    if (/^[a-z2-9]{7}$/.test(had[key])) return {id: had[key], url: location.origin + '/t/' + had[key]};
    let img = null;
    try { const r = await build(parts); img = await toJpeg(r.blob); } catch (e) { img = null; }
    const res = await fetch('/api/share', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(Object.assign(body, {img}))});
    if (res.status === 429) throw Object.assign(new Error('limit'), {limit: true});
    const j = await res.json().catch(() => null); if (!res.ok || !j || !j.url) throw new Error('share ' + res.status);
    // ohne Bild (ging gerade nicht) nicht merken: beim nächsten Mal soll der Link eine Vorschau bekommen
    if (img) try { const all = Object.entries(had).slice(-29); all.push([key, j.id]); localStorage.setItem(CODE_KEY, JSON.stringify(Object.fromEntries(all))); } catch (e) {}
    return j;
  }
  // Knopf „Teamcode“ (01.01.2027, Emder): Code und Link zum Weiterleiten, dazu ein Feld für den Code von jemand anderem
  function openCode(btn) {
    css();
    const l = L(), d = document.createElement('div'); d.className = 'tsd'; d.setAttribute('data-noi18n', '');
    d.innerHTML = `<div class="tsd-box" role="dialog" aria-modal="true" aria-label="${esc(l.code)}"><div class="tsd-h"><b>${esc(l.code)}</b><button type="button" class="tsd-x" aria-label="${esc(l.close)}">×</button></div>
      <div class="tsd-b"><div class="tsc-code" hidden><output class="tsc-id"></output><a class="tsc-url" target="_blank" rel="noopener"></a>
      <div class="tsc-row"><button type="button" class="tsc-main" data-copy="id">📋 ${esc(l.codeCopy)}</button><button type="button" data-copy="url">🔗 ${esc(l.linkCopy)}</button></div></div>
      <div class="tsc-msg" aria-live="polite">${esc(l.codeWait)}</div>
      <form class="tsc-open"><label>${esc(l.codeIn)}<input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="200" placeholder="abc2def"></label><button type="submit">${esc(l.codeOpen)}</button></form>
      <div class="tsc-err" aria-live="polite"></div></div></div>`;
    document.body.appendChild(d);
    const msg = d.querySelector('.tsc-msg'), err = d.querySelector('.tsc-err'); let made = null;
    const onKey = e => { if (e.key === 'Escape') close(); };
    const close = () => { d.remove(); document.removeEventListener('keydown', onKey); btn.focus(); };
    document.addEventListener('keydown', onKey);
    const copy = async t => { try { await navigator.clipboard.writeText(t); return true; } catch (e) { return false; } };
    d.addEventListener('click', async e => {
      if (e.target === d || e.target.closest('.tsd-x')) { close(); return; }
      const c = e.target.closest('[data-copy]'); if (!c || !made) return;
      const ok = await copy(made[c.dataset.copy]); msg.textContent = ok ? l.copied : l.copyFail;
    });
    // Code oder ganzer Link: erst nachsehen, ob es ihn gibt, dann öffnet /t/<id> den richtigen Simulator (CC oder Peak)
    d.querySelector('.tsc-open').addEventListener('submit', async e => {
      e.preventDefault(); err.textContent = '';
      const v = d.querySelector('input').value.trim().toLowerCase(), m = /\/t\/([a-z2-9]{7})(?![a-z0-9])/.exec(v) || /^([a-z2-9]{7})$/.exec(v);
      if (!m) { err.textContent = l.codeNone; return; }
      const r = await fetch('/api/share/' + m[1]).catch(() => null);
      if (!r || !r.ok) { err.textContent = r && r.status === 404 ? l.codeNone : l.codeNet; return; }
      (window.top || window).location.assign('/t/' + m[1]);
    });
    d.querySelector('.tsd-x').focus({preventScroll: true});
    makeLink(Object.assign({}, QUICK), f => { msg.textContent = `${l.codeWait} ${Math.round(f * 100)} %`; }).then(async j => {
      made = j; d.querySelector('.tsc-code').hidden = false; d.querySelector('.tsc-id').textContent = j.id;
      const a = d.querySelector('.tsc-url'); a.href = j.url; a.textContent = j.url;
      msg.textContent = await copy(j.url) ? l.codeOk : l.codeMade;
    }).catch(e => { console.warn('teamshot code', e); msg.textContent = e.empty ? l.teamEmpty : e.limit ? l.linkLimit : e.gone ? l.gone : l.codeBad; });
  }
  // PNG -> JPEG, höchstens 1280 px breit (Vorschaubild für Discord, klein genug für den Link-Dienst)
  async function toJpeg(blob) {
    const bm = await createImageBitmap(blob), sc = Math.min(1, 1280 / bm.width);
    const c = document.createElement('canvas'); c.width = Math.round(bm.width * sc); c.height = Math.round(Math.min(bm.height * sc, 2400));
    c.getContext('2d').drawImage(bm, 0, 0, c.width, bm.height * sc);
    let q = 0.85, u = c.toDataURL('image/jpeg', q);
    while (u.length > 1.9e6 && q > 0.4) { q -= 0.15; u = c.toDataURL('image/jpeg', q); }
    return u;
  }
  // ein Klick: das Quick-share-Bild in die Zwischenablage (sonst Download)
  async function quickShare(b) {
    if (b.disabled) return; b.disabled = true; flash(L().wait);
    try { flash(await share(Object.assign({}, QUICK), 'copy')); } catch (e) { console.warn('teamshot', e); flash(e.gone ? L().gone : L().bad); } finally { b.disabled = false; }
  }
  // Knopf oben im Spielfeld, links neben der Bank; nach jedem Neuzeichnen von #court wieder einsetzen (die Peak-Seite zeichnet ihre Knöpfe selbst)
  function mount() {
    const stage = document.querySelector('#court .bstage'); if (!stage || stage.querySelector('.tshot-w')) return;
    css();
    const l = L(), w = document.createElement('div'); w.className = 'tshot-w'; w.setAttribute('data-noi18n', '');
    const q = document.createElement('button'); q.type = 'button'; q.className = 'tshot-b tshot-q'; q.setAttribute('data-noi18n', '');
    q.innerHTML = `<span aria-hidden="true">📋</span><span>${esc(l.quickBtn)}</span>`; q.title = l.quickTip; q.setAttribute('aria-label', l.quickTip);
    q.addEventListener('click', e => { e.stopPropagation(); quickShare(q); });
    const b = document.createElement('button'); b.type = 'button'; b.className = 'tshot-b'; b.setAttribute('data-noi18n', '');
    b.innerHTML = `<span aria-hidden="true">📷</span><span>${esc(l.btn)}</span>`; b.title = l.btn; b.setAttribute('aria-label', l.btn); b.setAttribute('aria-haspopup', 'dialog');
    b.addEventListener('click', e => { e.stopPropagation(); openDlg(b); });
    const m = document.createElement('span'); m.id = 'tshotMsg'; m.hidden = true; m.setAttribute('data-noi18n', ''); m.setAttribute('aria-live', 'polite');
    const k = document.createElement('button'); k.type = 'button'; k.className = 'tshot-b tshot-k'; k.setAttribute('data-noi18n', '');
    k.innerHTML = `<span aria-hidden="true">🔢</span><span>${esc(l.code)}</span>`; k.title = l.codeTip; k.setAttribute('aria-label', l.codeTip); k.setAttribute('aria-haspopup', 'dialog');
    k.addEventListener('click', e => { e.stopPropagation(); openCode(k); });
    w.appendChild(q); w.appendChild(k); w.appendChild(b); stage.appendChild(w); stage.appendChild(m);
  }
  function start() {
    const court = document.getElementById('court'); if (!court) return;
    mount(); new MutationObserver(mount).observe(court, {childList: true, subtree: true});
  }
  if (PEAK) { PEAK.init({H, esc, fmt, LOC, lang, chr, nm, face, who, card, muted, cap, partSubs, partLibero, partCoach}); css(); }
  else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  // shoot(): Bild sofort als Download, für tools/discord/shots.cjs (Kanal #top-teams, GitHub-Workflow „Discord content“).
  // Standard = Quick share ohne Score (in der Action wird nicht simuliert, noScore): Aufstellung, Wechsel-Pfeile, Wechsel-Ablauf, Libero, Coach.
  const shoot = o => share(Object.assign({}, QUICK, {score: false, noScore: true}, o || {}), 'dl');
  // plan/stage: für tools/cc/teambild-test.cjs, build/later: für tools/cc/teambild.cjs
  window.HFH_TEAMSHOT = {plan: courtPlan, later: () => notOut(state()), stage: (o = {}) => { const st = state(); return courtStage(o.team || st.team, st, o.arrows !== false); }, build: o => build(Object.assign({}, opts(), o || {})), parts: PARTS, quick: QUICK, open: openDlg, openCode, quickShare, shoot, share: (o, mode) => share(Object.assign({}, opts(), o || {}), mode)};
})();
