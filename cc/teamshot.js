// "Team herunterladen" im CC-Simulator: ein Team-Steckbrief als PNG (12./13.12.2026).
// Ein Fenster mit Häkchen wählt die Teile (gemerkt in localStorage): Aufstellung (Spielfeld der Seite mit Team-Rating,
// Level/R, Rating je Karte und Bank), Score der letzten Simulation, Lineup/Opponent Specialty, Wechsel, Libero-Wechsel +
// Auto-Wechsel, Angriff (Spikes 1.–5., Danach greift an, Block, Punktmacher, Aufschlag-Trick), Aufschlag-Voreinstellung,
// Coach (Level, Expert Guidance, Positional Advantages), Cheers und Bonds.
// Eigenständiges Zusatzskript (Script-Tag am Ende von cc/index.html). Liest das Team über HFH.ccApi / HFH.ccState,
// sonst aus localStorage. Spielfeld und Bonds werden direkt aus der Seite abfotografiert. Bild per html-to-image (MIT).
(function () {
  'use strict';
  const LS = 'hfh-cc-sim-v1', OPT_KEY = 'hfh-teamshot-opts';
  const get = (k, d) => { try { const v = localStorage.getItem(LS + ':' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const H = () => window.HFH || {};
  const lang = () => { const l = H().LANG || (document.documentElement.lang || 'en').slice(0, 2); return l === 'de' ? 'de' : 'en'; };

  const TX = {
    de: {link: 'Link teilen', linkWait: 'Link wird erstellt …', linkOk: 'Link kopiert – in Discord einfügen, dort erscheint das Bild als Vorschau:', linkBad: 'Link konnte nicht erstellt werden (nur auf fly-high-hub.pages.dev).', linkLimit: 'Heute schon zu viele Links von hier, bitte morgen wieder.',
      btn: 'Team herunterladen', title: 'Team als Bild herunterladen', pick: 'Was soll ins Bild?', all: 'Alle', none: 'Keine', dl: 'Herunterladen', cancel: 'Abbrechen',
      wait: 'Bild wird erstellt …', ok: 'Bild gespeichert ✓', bad: 'Bild konnte nicht erstellt werden.',
      quick: 'Quick share', copy: 'Bild kopieren', copyOk: 'Bild kopiert ✓ – mit Strg+V einfügen', copyNo: 'Kopieren geht in diesem Browser nicht – Bild wurde heruntergeladen', quickBtn: 'Quick share', quickTip: 'Aufstellung mit Wechsel-Pfeilen, Wechsel-Ablauf, Score, Libero und Coach kopieren (zum Einfügen in Discord)',
      parts: {court: 'Aufstellung (Rating, Level/R, Bank)', arrows: 'Wechsel-Pfeile auf der Aufstellung', score: 'Score der letzten Simulation', spec: 'Lineup / Opponent Specialty', subs: 'Wechsel-Liste', libero: 'Libero-Wechsel + Auto-Wechsel', attack: 'Angriff (Spikes, Block, Punktmacher)', serve: 'Aufschlag-Voreinstellung', coach: 'Coach', cheer: 'Cheers', bonds: 'Bonds'},
      score: 'Score', avg: 'Ø Score', median: 'Median', range: 'Bandbreite (80 %)', minmax: 'Min – Max', games: n => `${n} simulierte Matches`, points: 'Rallyes pro Match', noScore: 'Noch nicht simuliert',
      spec: 'Specialty', lineup: 'Lineup Specialty', opp: 'Opponent Specialty', none0: 'keine',
      subs: 'Wechsel', noSubs: 'Keine Wechsel geplant', after: n => `nach Rallye ${n}`, forX: (a, b) => `${a} für ${b}`, forW: 'für', inTxt: 'kommt rein', pos: s => `Pos ${s}`,
      li: 'Libero-Wechsel', liFor: x => `Libero für ${x} (hintere Reihe)`, liOff: 'Libero spielt nicht', noLi: 'Kein Libero', auto: 'Auto-Wechsel', on: 'AN', off: 'AUS',
      atk: 'Angriff', who: 'Wer greift an?', pol: {smart: 'Wie im Spiel (Auto)', best: 'Stärkster Angriff gerade', priority: 'Feste Reihenfolge'}, spikes: 'Spikes im Match', free: 'frei',
      rest: 'Danach greift immer an', lead: 'Führt immer den Block', fin: 'Punktmacher', finP: n => n === 'first' ? 'punktet, sobald er auf dem Feld ist (einmal)' : n === 'court' ? 'punktet immer, solange er auf dem Feld ist' : `macht unseren ${n}. Punkt`, autoW: 'Auto', nobody: 'keiner', concede: 'Ersten Punkt abgeben (Aufschlag-Trick)', prio: 'Feste Reihenfolge',
      serve: 'Aufschlag-Voreinstellung', noServe: 'Kein Pinch Server gesetzt',
      coach: 'Coach', noCoach: 'Kein Coach', rating: 'Rating', guide: 'Expert Guidance', pa: 'Positional Advantages', rar: {1: 'Rare', 2: 'Epic', 3: 'Legendary'},
      cheer: 'Cheers', noCheer: 'Keine Cheers eingesetzt', cheerOff: 'Cheers aus', bonds: 'Bonds', noBonds: 'Keine Bonds aktiv', site: 'CC-Simulator'},
    en: {link: 'Share link', linkWait: 'Making the link …', linkOk: 'Link copied – paste it into Discord, the image shows up as a preview:', linkBad: 'Could not make the link (only on fly-high-hub.pages.dev).', linkLimit: 'Too many links from here today, please try again tomorrow.',
      btn: 'Download team', title: 'Download team as image', pick: 'What goes into the image?', all: 'All', none: 'None', dl: 'Download', cancel: 'Cancel',
      wait: 'Making image …', ok: 'Image saved ✓', bad: 'Could not make the image.',
      quick: 'Quick share', copy: 'Copy image', copyOk: 'Image copied ✓ – paste with Ctrl+V', copyNo: 'This browser cannot copy images – the image was downloaded', quickBtn: 'Quick share', quickTip: 'Copy lineup with sub arrows, sub timeline, score, libero and coach (to paste into Discord)',
      parts: {court: 'Lineup (rating, level/R, bench)', arrows: 'Sub arrows on the lineup', score: 'Score of the last simulation', spec: 'Lineup / opponent specialty', subs: 'Sub list', libero: 'Libero switch + auto switch', attack: 'Attack (spikes, block, point maker)', serve: 'Server pre-setting', coach: 'Coach', cheer: 'Cheers', bonds: 'Bonds'},
      score: 'Score', avg: 'Avg. score', median: 'Median', range: 'Range (80%)', minmax: 'Min – max', games: n => `${n} simulated matches`, points: 'Rallies per match', noScore: 'Not simulated yet',
      spec: 'Specialty', lineup: 'Lineup Specialty', opp: 'Opponent Specialty', none0: 'none',
      subs: 'Subs', noSubs: 'No subs planned', after: n => `after rally ${n}`, forX: (a, b) => `${a} for ${b}`, forW: 'for', inTxt: 'comes in', pos: s => `pos ${s}`,
      li: 'Libero switch', liFor: x => `Libero for ${x} (back row)`, liOff: 'Libero does not play', noLi: 'No libero', auto: 'Auto switch', on: 'ON', off: 'OFF',
      atk: 'Attack', who: 'Who attacks?', pol: {smart: 'Like the game (auto)', best: 'Strongest attack right now', priority: 'Fixed order'}, spikes: 'Spikes of the match', free: 'free',
      rest: 'After that, always attacks', lead: 'Always leads the block', fin: 'Point maker', finP: n => n === 'first' ? 'scores as soon as he is on the court (once)' : n === 'court' ? 'scores every time while he is on the court' : `makes our ${n === 1 ? '1st' : n === 2 ? '2nd' : '3rd'} point`, autoW: 'Auto', nobody: 'nobody', concede: 'Give the first point away (serve trick)', prio: 'Fixed order',
      serve: 'Server pre-setting', noServe: 'No pinch server set',
      coach: 'Coach', noCoach: 'No coach', rating: 'Rating', guide: 'Expert Guidance', pa: 'Positional Advantages', rar: {1: 'Rare', 2: 'Epic', 3: 'Legendary'},
      cheer: 'Cheers', noCheer: 'No cheers deployed', cheerOff: 'Cheers off', bonds: 'Bonds', noBonds: 'No bonds active', site: 'CC Simulator'}
  };
  const L = () => TX[lang()];
  const PARTS = ['court', 'arrows', 'score', 'spec', 'subs', 'libero', 'attack', 'serve', 'coach', 'cheer', 'bonds'];
  const opts = () => { let o = null; try { o = JSON.parse(localStorage.getItem(OPT_KEY) || 'null'); } catch (e) { o = null; } const r = {}; PARTS.forEach(k => { r[k] = !o || o[k] !== false; }); return r; };
  // „Quick share“: nur das Wichtigste für ein schnelles Teambild (Emder 15.12.2026): Aufstellung mit Wechsel-Pfeilen, Wechsel-Ablauf je Rallye, Score, Libero, Coach
  const QUICK = {court: true, arrows: true, score: true, spec: false, subs: true, libero: true, attack: false, serve: false, coach: true, cheer: false, bonds: false};
  const saveOpts = o => { try { localStorage.setItem(OPT_KEY, JSON.stringify(o)); } catch (e) {} };

  // ---- Daten der Seite
  function state() {
    try { const a = H().ccApi && H().ccApi(); if (a && a.S && a.S.team) return {team: a.S.team, name: a.S.teamName || 'Team', result: a.isStale && a.isStale() ? null : a.S.result, cc: a.S.cc, cheer: a.S.cheer}; } catch (e) {}
    try { const x = H().ccState && H().ccState(); if (x && x.team) return {team: x.team, name: x.teamName || 'Team'}; } catch (e) {}
    const pr = get('profiles', null), pk = get('prof', 'mine'), p = pr && pr[pk], t = p && p.teams && p.teams[p.cur];
    if (t && t.team) return {team: t.team, name: t.name || 'Team', cheer: p.cheer, cc: get('cc', null)};
    return {team: get('team', null), name: get('teamName', 'Team'), cc: get('cc', null), cheer: get('cheer', null)};
  }
  // 23.12.2026: Bild und Link zeigen nie den Score einer älteren Aufstellung: fehlt ein aktuelles Ergebnis, wird erst simuliert
  async function fresh() {
    const a = H().ccApi && H().ccApi(); if (!a || !a.isStale || (a.S.result && !a.isStale())) return;
    if (![1, 2, 3, 4, 5, 6].every(i => a.S.team.slots[i])) return;
    if (!a.S.running) a.runSim('auto');
    for (let i = 0; i < 1200 && a.S.running; i++) await new Promise(r => setTimeout(r, 50));
  }
  // Punkte und Umstände des Absenders, damit der Empfänger den Unterschied versteht
  const sharedOf = st => { const R = st.result; if (!R || !R.avg) return null; return {opp: (R.meta && R.meta.opp) || (st.cc && st.cc.oppSpecialty), avg: Math.round(R.avg), n: R.N, ch: st.cheer && st.cheer.on !== false ? (st.cheer.slots || []).filter(Boolean).length : 0}; };
  const chr = id => { const D = H().DATA; return D && D.charById ? D.charById[+id] : null; };
  const nm = id => { const c = chr(id); if (!c) return String(id || ''); try { return H().shortName ? H().shortName(c.name) : c.name; } catch (e) { return c.name; } };
  const img = (k, id) => { try { return H().imgUrl ? H().imgUrl(k, +id) : ''; } catch (e) { return ''; } };
  const LOC = () => lang() === 'de' ? 'de-DE' : 'en-US';
  const fmt = v => Math.round(+v || 0).toLocaleString(LOC());
  const fmtM = v => v >= 1e6 ? (v / 1e6).toLocaleString(LOC(), {maximumFractionDigits: 2}) + (lang() === 'de' ? ' Mio.' : 'M') : fmt(v);

  // ---- Bausteine im Look der Seite (dunkle Karten, türkise Überschriften)
  const RC = {SP: '#c06bff', UR: '#ff6a3d', SSR: '#e3a21a', SR: '#9fadbd', R: '#3c78c8', N: '#7d838c'};
  // 17.12.2026 (Emder: Porträts wie im Spiel): hinter dem Kopf der runde Hintergrund der Seltenheit aus dem Spiel (hub/portrait.js), dünner weißer Rand wie der Ring im Spiel
  const face = (id, sz) => { const c = chr(id), u = img('head', id), gp = window.HFH_GP && c ? `background:url(${HFH_GP.base}portrait/bg${HFH_GP.rare(c.rarity)}.png) center/100% 100% no-repeat;border:2px solid #fff` : `border-color:${RC[c && c.rarity] || '#7d838c'}`; return `<span class="ts-face" style="width:${sz}px;height:${sz}px;${gp}">${u ? `<img src="${u}" alt="">` : ''}</span>`; };
  const who = (id, sub, sz) => `<span class="ts-who">${face(id, sz || 50)}<span class="ts-wt"><b>${esc(nm(id))}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span></span>`;
  const card = (title, body) => `<section class="ts-card"><h3>${esc(title)}</h3>${body}</section>`;
  const muted = t => `<div class="ts-muted">${esc(t)}</div>`;
  const cap = t => `<div class="ts-cap">${esc(t)}</div>`;
  const CSS = `.ts-box{position:fixed;left:-30000px;top:0;width:1280px;padding:18px;box-sizing:border-box;background:#0d1622;color:#fff;font-family:"Libre Franklin",Arial,sans-serif;line-height:1.25}
.ts-box *{box-sizing:border-box}.ts-head{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin:0 4px 12px}.ts-head b{font-size:30px;font-weight:800}.ts-head span{font-size:15px;font-weight:600;color:#7fd8e6}
.ts-court{display:block;width:100%;border-radius:14px}.ts-cw{position:relative}.ts-arr{position:absolute;inset:0;width:100%;height:100%;overflow:visible}.ts-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:14px;align-items:start}.ts-col{display:flex;flex-direction:column;gap:14px;min-width:0}
.ts-card{background:#152232;border:1px solid rgba(127,216,230,.18);border-radius:14px;padding:14px 16px}.ts-card h3{margin:0 0 10px;font-size:15px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#7fd8e6}
.ts-muted{color:#9fb3c8;font-size:17px}.ts-cap{color:#9fb3c8;font-size:13px;font-weight:700;margin:10px 0 6px;text-transform:uppercase;letter-spacing:.05em}
.ts-row{display:flex;justify-content:space-between;gap:10px;padding:4px 0;font-size:17px;color:#cfe3ee}.ts-row b{color:#fff;text-align:right}
.ts-face{display:inline-block;border-radius:50%;overflow:hidden;flex:none;background:#1b2a3a;border:3px solid #7d838c}.ts-face img{width:100%;height:100%;object-fit:cover;display:block}
.ts-who{display:inline-flex;align-items:center;gap:10px;min-width:0}.ts-wt{display:flex;flex-direction:column;min-width:0}.ts-wt b{font-size:19px;white-space:nowrap}.ts-wt small{font-size:14px;color:#9fb3c8}
.ts-sub{display:flex;align-items:center;gap:12px;padding:6px 0;border-top:1px solid rgba(255,255,255,.06)}.ts-sub:first-of-type{border-top:0}.ts-rl{flex:none;width:118px;font-size:16px;font-weight:700;color:#ffd166}.ts-rl small{display:block;font-weight:600;color:#9fb3c8}.ts-ar{font-size:24px;font-weight:800;color:#7fd8e6;flex:none}
.ts-tiles{display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:10px}.ts-tile{background:#0f1a27;border-radius:10px;padding:10px 12px}.ts-tile .k{font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:#9fb3c8}.ts-tile .v{font-size:23px;font-weight:800;color:#ffd166;margin-top:2px;white-space:nowrap}.ts-tile .d{font-size:14px;color:#cfe3ee;margin-top:2px}.ts-tile.hero .v{font-size:29px}
.ts-kv{display:flex;justify-content:space-between;gap:12px;font-size:16px;color:#9fb3c8;margin-top:10px}.ts-kv b{color:#fff}
.ts-spec{display:flex;align-items:center;gap:10px;font-size:18px;padding:4px 0}.ts-spec img{width:34px;height:34px}.ts-spec .k{color:#9fb3c8;width:180px;flex:none;font-size:16px}
.ts-spk{display:flex;gap:8px;flex-wrap:wrap}.ts-spk .n{display:flex;flex-direction:column;align-items:center;gap:4px;width:92px;font-size:14px;color:#cfe3ee;text-align:center}.ts-spk .n>b{color:#7fd8e6;font-size:14px}.ts-spk .w{width:132px}.ts-spk .w>b{min-height:34px;display:flex;align-items:flex-end}
.ts-empty{display:inline-block;border-radius:50%;background:#0f1a27;border:2px dashed rgba(255,255,255,.25)}
.ts-co{display:flex;gap:12px;align-items:center}.ts-co .pic{width:78px;height:78px;border-radius:12px;overflow:hidden;background:#1b2a3a;flex:none;position:relative}.ts-co .pic img{width:100%;height:100%;object-fit:cover}.ts-co .pic i{position:absolute;right:3px;bottom:3px;background:#0d1622;color:#fff;font:800 13px sans-serif;font-style:normal;border-radius:8px;padding:1px 6px}
.ts-desc{font-size:15px;color:#cfe3ee;border-left:3px solid #7fd8e6;padding-left:10px}.ts-desc b{color:#ffd166}.ts-pa{font-size:15px;color:#cfe3ee;padding:3px 0}.ts-pa b{display:inline-block;min-width:34px;color:#ffd166}
.ts-ch{display:flex;gap:12px}.ts-ch .c{flex:1;min-width:0;text-align:center;font-size:14px;color:#ffd166}.ts-ch .c .p{width:100%;aspect-ratio:1;border-radius:12px;overflow:hidden;background:#0f1a27;margin-bottom:6px}.ts-ch .c .p img{width:100%;height:100%;object-fit:cover}.ts-ch .c b{display:block;color:#fff;font-size:14px}
.ts-rh{margin:12px 0 4px;padding-top:10px;border-top:1px solid rgba(255,255,255,.08);font-size:16px;color:#ffd166;text-transform:uppercase;letter-spacing:.05em}.ts-rh:first-child{margin-top:0;padding-top:0;border-top:0}
.ts-sub2{display:flex;align-items:center;gap:12px;padding:6px 0 6px 10px;border-left:5px solid var(--c);border-radius:3px;margin:4px 0}.ts-sub2 .ts-dot{display:none}.ts-for{font-size:15px;font-weight:700;color:#9fb3c8;flex:none}
.ts-bonds{display:block;width:100%;border-radius:10px}.ts-on{color:#7ee787 !important}.ts-offc{color:#9fb3c8 !important}`;

  // ---- die Teile
  function partScore(st, l) {
    const R = st.result;
    if (!R || (R.teamName && R.teamName !== st.name)) return card(l.score, muted(l.noScore));
    const n = v => (+v || 0).toLocaleString(LOC(), {maximumFractionDigits: 1});
    return card(l.score, `<div class="ts-tiles"><div class="ts-tile hero"><div class="k">${esc(l.avg)}</div><div class="v">${fmtM(R.avg)}</div><div class="d">${esc(l.median)} ${fmtM(R.median)}</div></div>
      <div class="ts-tile"><div class="k">${esc(l.range)}</div><div class="v">${fmtM(R.p10)}</div><div class="d">– ${fmtM(R.p90)}</div></div>
      <div class="ts-tile"><div class="k">${esc(l.minmax)}</div><div class="v">${fmtM(R.min)}</div><div class="d">– ${fmtM(R.max)}</div></div></div>
      <div class="ts-kv"><span>${esc(l.games(R.N))}</span>${R.rallies ? `<b>${esc(l.points)} ${n(R.rallies)}</b>` : ''}</div>`);
  }
  function partSpec(l) {
    // aus der Seite: die Zeilen „Lineup Specialty“ und „Gegner“ im Specialty-Kasten (mit den Spiel-Icons)
    const box = document.querySelector('#court .bpanel.spec .st-specrows'); if (!box) return '';
    const kids = [...box.children], first = kids[0] && kids[0].querySelector('b');
    const ic = el => { const i = el && el.querySelector('.si img'); return i ? `<img src="${i.getAttribute('src')}" alt="">` : ''; };
    const txt = el => el ? el.textContent.replace(/\s+/g, ' ').trim() : '';
    const oppSel = box.querySelector('#oppSpec'), oppEl = oppSel ? oppSel.closest('.ssel') : kids.map(k => k.querySelector('b')).filter(Boolean).slice(-1)[0];
    const oppTxt = oppSel ? oppSel.options[oppSel.selectedIndex].text : txt(oppEl);
    const cnt = box.querySelector('.cnt span');
    return card(l.spec, `<div class="ts-spec"><span class="k">${esc(l.lineup)}</span>${ic(first)}<b>${esc(txt(first) || l.none0)}</b></div>
      <div class="ts-spec"><span class="k">${esc(l.opp)}</span>${ic(oppEl)}<b>${esc(oppTxt || l.none0)}</b></div>${cnt && txt(cnt) ? `<div class="ts-muted" style="margin-top:6px;font-size:15px">${esc(txt(cnt))}</div>` : ''}`);
  }
  const ARC = ['#5cf27a', '#4fd3ff', '#ffc23a', '#ff7ad9'];   // Farben der Wechsel-Pfeile, gleiche Reihenfolge wie die Wechsel-Liste
  const slotOf = (T, id) => { for (let s = 1; s <= 6; s++) { const p = T.slots && T.slots[s]; if (p && +p.id === +id) return s; } return 0; };
  // Wechsel-Ablauf (Emder 15.12.2026): nach Rallye gruppiert, „X für Y“ mit Köpfen und Feldplatz, Farbe wie der Pfeil im Bild
  function partSubs(T, l, arrows) {
    const subs = (T.subs || []).filter(x => x && x.out && x.in).slice().sort((a, b) => (+a.afterRally || 1) - (+b.afterRally || 1));
    if (!subs.length) return card(l.subs + ' (0/4)', muted(l.noSubs));
    const cur = {}; for (let s2 = 1; s2 <= 6; s2++) { const p = T.slots && T.slots[s2]; cur[s2] = p ? +p.id : 0; }
    let html = '', last = null;
    subs.forEach((x, i) => {
      const n = +x.afterRally || 1, ps = +Object.keys(cur).find(k => cur[k] === +x.out) || 0; if (ps) cur[ps] = +x.in;
      const col = ARC[i % ARC.length];
      if (n !== last) { html += `<div class="ts-rh"><b>${esc(l.after(n))}</b></div>`; last = n; }
      html += `<div class="ts-sub2" style="--c:${col}">${arrows ? '<i class="ts-dot"></i>' : ''}${who(x.in, l.inTxt, 50)}<span class="ts-for">${esc(l.forW)}</span>${who(x.out, ps ? l.pos(ps) : '', 50)}</div>`;
    });
    return card(l.subs + ' (' + subs.length + '/4)', html);
  }
  function partLibero(T, l) {
    const id = T.libero && T.libero.id, lf = T.liberoFor || 'MB';
    return card(l.li, (id ? who(id, lf === 'off' ? l.liOff : l.liFor(lf), 56) : muted(l.noLi))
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
    const one = (lab, id, empty, extra) => `<span class="n w"><b>${esc(lab)}</b>${pic(id)}<span>${esc(id ? nm(id) : empty)}${extra ? `<br><small style="color:#9fb3c8">${esc(extra)}</small>` : ''}</span></span>`;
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

  // ---- Wechsel-Pfeile: von der Bank (Kopf) zur Feldkarte, die er ersetzt, beschriftet „after rally N / X for Y“ (Emder-Regel 14.12.2026)
  function subArrows(T, stage, outW) {
    const subs = (T.subs || []).filter(x => x && x.out && x.in).slice().sort((a, b) => (+a.afterRally || 1) - (+b.afterRally || 1));
    if (!subs.length || !stage) return null;
    const sr = stage.getBoundingClientRect(); if (!sr.width) return null;
    const k = outW / sr.width, H0 = sr.height * k;
    const box = el => { if (!el) return null; const r = el.getBoundingClientRect(); return {x: (r.left - sr.left) * k, y: (r.top - sr.top) * k, w: r.width * k, h: r.height * k}; };
    const cur = {}; for (let s = 1; s <= 6; s++) { const p = T.slots && T.slots[s]; cur[s] = p ? +p.id : 0; }
    const bench = (T.bench || []).map(p => p ? +p.id : 0);
    const out = [];
    subs.forEach((x, i) => {
      const s = Object.keys(cur).find(k2 => cur[k2] === +x.out); if (!s) return;
      cur[s] = +x.in;
      const bi = bench.indexOf(+x.in);
      const a = box(stage.querySelector(`.bdot[data-kind="bench"][data-idx="${bi}"]`)), b = box(stage.querySelector(`.bslot[data-kind="slot"][data-idx="${s}"]`));
      if (!a || !b || bi < 0) return;
      out.push({a, b, n: +x.afterRally || 1, inn: x.in, out: x.out, col: ARC[i % ARC.length]});
    });
    if (!out.length) return null;
    const l = L(), f = v => +v.toFixed(1), FS = 19, used = [], labs = [];
    // freier Streifen unten im Spielfeld (unter den Positionsnummern): dort stehen die Schilder, damit keine Karte verdeckt wird
    const low = Math.max(0, ...[...stage.querySelectorAll('.bslot,.pnum')].map(el => { const q = box(el); return q ? q.y + q.h : 0; }));
    const bandY = (low + H0) / 2, band = H0 - low >= FS * 2.5 + 10;
    let g = '';
    out.forEach(r => {
      const ax = r.a.x + r.a.w / 2, ay = r.a.y + r.a.h / 2, bx = r.b.x + r.b.w / 2, by = r.b.y + r.b.h * 0.45;
      const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
      const s0 = Math.min(r.a.w, r.a.h) * 0.42, e0 = Math.min(r.b.w * 0.5 / (Math.abs(ux) || 1e-6), r.b.h * 0.5 / (Math.abs(uy) || 1e-6)) * 0.55;
      const x1 = ax + ux * s0, y1 = ay + uy * s0, x2 = bx - ux * e0, y2 = by - uy * e0;
      const hl = 24, hw = 13, px = -uy, py = ux, hx = x2 - ux * hl, hy = y2 - uy * hl;
      const head = `${f(x2)},${f(y2)} ${f(hx + px * hw)},${f(hy + py * hw)} ${f(hx - px * hw)},${f(hy - py * hw)}`;
      g += `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(hx)}" y2="${f(hy)}" stroke="#061018" stroke-width="11" stroke-linecap="round"/><polygon points="${head}" fill="#061018" stroke="#061018" stroke-width="5" stroke-linejoin="round"/>`
        + `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(hx)}" y2="${f(hy)}" stroke="${r.col}" stroke-width="6" stroke-linecap="round"/><polygon points="${head}" fill="${r.col}"/>`;
      labs.push({r, x1, y1, x2, y2, bx, t1: l.after(r.n), t2: l.forX(nm(r.inn), nm(r.out))});
    });
    // Schilder: im freien Streifen unten, je unter der Feldkarte, nebeneinander geschoben; passt es nicht, auf den Pfeil
    labs.forEach(q => { q.w = Math.max(q.t1.length, q.t2.length) * FS * 0.6 + 22; q.h = FS * 2.5; });
    const right = Math.min(...out.map(r => r.a.x)) - 8, GAP = 10;
    const tot = labs.reduce((v, q) => v + q.w + GAP, -GAP);
    if (band && tot <= right - 12) {
      const row = labs.slice().sort((p1, p2) => p1.bx - p2.bx);
      let edge = 6; row.forEach(q => { q.cx = Math.max(edge + q.w / 2, q.bx); edge = q.cx + q.w / 2 + GAP; });
      edge = right; row.slice().reverse().forEach(q => { q.cx = Math.min(q.cx, edge - q.w / 2); edge = q.cx - q.w / 2 - GAP; });
      row.forEach(q => { q.cy = bandY; });
    } else {
      labs.forEach(q => {
        const hit = (X, Y) => used.some(u => Math.abs(u.x - X) < (u.w + q.w) / 2 + 4 && Math.abs(u.y - Y) < (u.h + q.h) / 2 + 4);
        let cx = q.x1 + (q.x2 - q.x1) * 0.62, cy = q.y1 + (q.y2 - q.y1) * 0.62;
        for (let t = 0.62, n = 0; hit(cx, cy) && n < 30; n++) { if (t > 0.3) { t -= 0.08; cx = q.x1 + (q.x2 - q.x1) * t; cy = q.y1 + (q.y2 - q.y1) * t; } else cy += q.h * 0.6; }
        q.cx = Math.max(q.w / 2 + 6, Math.min(outW - q.w / 2 - 6, cx)); q.cy = Math.max(q.h / 2 + 6, Math.min(H0 - q.h / 2 - 6, cy));
        used.push({x: q.cx, y: q.cy, w: q.w, h: q.h});
      });
    }
    labs.forEach(q => {
      const {cx, cy, w, h} = q, col = q.r.col;
      g += `<g><rect x="${f(cx - w / 2)}" y="${f(cy - h / 2)}" width="${f(w)}" height="${f(h)}" rx="10" fill="#061018" fill-opacity=".9" stroke="${col}" stroke-width="3"/>`
        + `<text x="${f(cx)}" y="${f(cy - FS * 0.18)}" text-anchor="middle" font-size="${FS}" font-weight="800" fill="${col}" font-family="Libre Franklin,Arial,sans-serif">${esc(q.t1)}</text>`
        + `<text x="${f(cx)}" y="${f(cy + FS * 0.98)}" text-anchor="middle" font-size="${FS}" font-weight="700" fill="#fff" font-family="Libre Franklin,Arial,sans-serif">${esc(q.t2)}</text></g>`;
    });
    return `<svg class="ts-arr" viewBox="0 0 ${f(outW)} ${f(H0)}" xmlns="http://www.w3.org/2000/svg">${g}</svg>`;
  }

  // ---- Bild bauen
  let libP = null;
  const lib = () => libP || (libP = window.htmlToImage ? Promise.resolve(window.htmlToImage) : new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = 'html-to-image.js';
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
  async function share(o, mode) {
    const l = L(), job = build(o), blobP = job.then(r => r.blob);
    if (mode === 'copy') {
      if (await copyBlob(blobP)) return l.copyOk;
      const r = await job, s = await saveBlob(r.blob, fileName(r.name));
      if (s === false) throw new Error('save'); return s ? l.copyNo : '';
    }
    const r = await job, s = await saveBlob(r.blob, fileName(r.name));
    if (s === false) throw new Error('save'); return s ? l.ok : '';
  }
  const fileName = n => { const d = new Date(), z = x => String(x).padStart(2, '0'); return 'HFH_CC_Team_' + (String(n || 'Team').normalize('NFKD').replace(/[^\w\-]+/g, '_').replace(/^_+|_+$/g, '') || 'Team') + '_' + d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + '.png'; };
  const W = 1280;
  // ein Teil der Seite als Bild (gleiche Breite am PC und Handy)
  async function snap(h2i, el, width, filter) {
    const w = el.getBoundingClientRect().width || 1, pr = width * 2 / w;
    const opt = {pixelRatio: pr, cacheBust: false, filter, style: {margin: '0', transform: 'none'}};
    await h2i.toPng(el, Object.assign({}, opt, {pixelRatio: 1}));   // erster Lauf lädt die Bilder (Safari braucht das)
    return h2i.toPng(el, opt);
  }
  async function build(o) {
    if (o.score) await fresh();
    const l = L(), st = state(), T = st.team, h2i = await lib();
    if (!T) throw new Error('no team');
    let court = '', bonds = '', arrows = '';
    const stage = document.querySelector('#court .bstage');
    if (o.court && stage) {
      const skip = n => !(n.classList && (n.classList.contains('bs-rot') || n.classList.contains('tshot-w') || n.id === 'tshotMsg'));
      const sel = [...stage.querySelectorAll('.sel')]; sel.forEach(x => x.classList.remove('sel')); stage.classList.add('tshot-snap');
      try { court = await snap(h2i, stage, W - 36, skip); } finally { sel.forEach(x => x.classList.add('sel')); stage.classList.remove('tshot-snap'); }
      if (o.arrows) { try { arrows = subArrows(T, stage, W - 36) || ''; } catch (e) { arrows = ''; } }
    }
    let bondsCard = '';
    if (o.bonds) {
      const bl = document.querySelector('#court .binfo .bpanel .blist');
      const has = bl && [...bl.children].some(x => x.tagName !== 'P');
      if (has) { const skipB = n => !(n.tagName === 'P' || (n.classList && n.classList.contains('hint'))); try { bonds = await snap(h2i, bl, (W - 36 - 14) / 2 - 34, skipB); } catch (e) { bonds = ''; } }
      bondsCard = card(l.bonds, bonds ? `<img class="ts-bonds" src="${bonds}" alt="">` : muted(l.noBonds));
    }
    const left = [o.score && partScore(st, l), o.subs && partSubs(T, l, o.arrows && o.court), o.attack && partAttack(T, l), bondsCard].filter(Boolean);
    const right = [o.spec && partSpec(l), o.libero && partLibero(T, l), o.serve && partServe(T, l), o.coach && partCoach(T, l), o.cheer && partCheer(st, l)].filter(Boolean);
    // nur eine Spalte belegt: alles in eine volle Breite
    const grid = left.length && right.length ? `<div class="ts-grid"><div class="ts-col">${left.join('')}</div><div class="ts-col">${right.join('')}</div></div>`
      : left.length || right.length ? `<div class="ts-col" style="margin-top:14px">${left.concat(right).join('')}</div>` : '';
    const box = document.createElement('div'); box.className = 'ts-box';
    box.innerHTML = `<style>${CSS}</style><div class="ts-head"><b>${esc(st.name)}</b><span>fly-high-hub.pages.dev · ${esc(l.site)}</span></div>
      ${court ? `<div class="ts-cw"><img class="ts-court" src="${court}" alt="">${arrows}</div>` : ''}${grid}`;
    document.body.appendChild(box);
    try {
      await Promise.all([...box.querySelectorAll('img')].map(im => im.complete ? (im.decode ? im.decode().catch(() => 0) : 0) : new Promise(r => { im.onload = im.onerror = r; })));
      const o2 = {pixelRatio: 2, cacheBust: false, width: W, height: box.offsetHeight, backgroundColor: '#0d1622', style: {left: '0', top: '0', position: 'static'}};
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
.tshot-b{display:inline-flex;align-items:center;gap:.5em;padding:.45em .95em;border:0;border-radius:99px;background:rgba(13,22,34,.78);color:#fff;font:700 max(11px,1.05cqw) sans-serif;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.35)}
@media (max-width:700px){.tshot-w{left:auto;right:11cqw}.tshot-b{padding:.5em .7em;font-size:13px}.tshot-b span+span{display:none}#tshotMsg{left:auto;right:11cqw}}
.tshot-b:hover{background:rgba(54,179,198,.92);color:#04161a}.tshot-b:disabled{opacity:.6;cursor:progress}.tshot-q{background:rgba(240,122,22,.88)}.tshot-q:hover{background:#ffb04a;color:#1a0d00}
#tshotMsg{position:absolute;z-index:6;bottom:calc(1.4cqw + 3em);left:11cqw;padding:.3em .8em;border-radius:8px;background:rgba(13,22,34,.85);color:#fff;font:600 max(11px,.95cqw) sans-serif}
.tsd{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:rgba(0,0,0,.55);padding:16px}
.tsd-box{width:min(440px,100%);max-height:calc(100vh - 32px);overflow:auto;background:#122030;color:#fff;border:1px solid rgba(127,216,230,.3);border-radius:16px;box-shadow:0 18px 50px rgba(0,0,0,.5);font:15px/1.35 "Libre Franklin",Arial,sans-serif}
.tsd-h{position:sticky;top:0;z-index:1;background:#122030;display:flex;justify-content:space-between;align-items:center;padding:14px 16px;border-bottom:1px solid rgba(255,255,255,.08)}.tsd-h b{font-size:17px;font-weight:800;font-style:italic}
.tsd-x{border:0;background:rgba(255,255,255,.1);color:#fff;width:30px;height:30px;border-radius:50%;font-size:18px;cursor:pointer}
.tsd-b{padding:12px 16px}.tsd-b p{margin:0 0 8px;color:#9fb3c8;font-size:13px;text-transform:uppercase;letter-spacing:.06em;font-weight:700}
.tsd-l{display:flex;align-items:center;gap:10px;padding:8px 6px;border-radius:8px;cursor:pointer}.tsd-l:hover{background:rgba(255,255,255,.05)}.tsd-l input{width:20px;height:20px;accent-color:#36b3c6;flex:none;margin:0}
.tsd-q{display:flex;gap:8px;margin:4px 0 6px}.tsd-q button{border:1px solid rgba(255,255,255,.2);background:none;color:#cfe3ee;border-radius:99px;padding:3px 12px;font:600 13px sans-serif;cursor:pointer}
.tsd-f{position:sticky;bottom:0;background:#122030;display:flex;flex-wrap:wrap;justify-content:flex-end;gap:10px;padding:12px 16px;border-top:1px solid rgba(255,255,255,.08)}
.tsd-f button{border:0;border-radius:10px;padding:9px 16px;font:700 15px sans-serif;cursor:pointer}.tsd-c{background:rgba(255,255,255,.1);color:#fff}.tsd-cp{background:#36b3c6;color:#04161a}.tsd-ln{background:#1f6f7c;color:#fff}.tsd-ln:disabled{opacity:.6;cursor:progress}.tsd-cp:disabled{opacity:.6;cursor:progress}.tsd-q .tsd-qs{border-color:#ffb04a;color:#ffd166}.tsd-ok{background:linear-gradient(180deg,#ffb04a,#f07a16);color:#1a0d00}.tsd-ok:disabled{opacity:.6;cursor:progress}
.tsd-m{padding:0 16px;color:#ffd166;font-size:14px}.tsd-m:empty{display:none}`;
    document.head.appendChild(s);
  }
  function flash(t) { const m = document.getElementById('tshotMsg'); if (!m || !t) return; m.textContent = t; m.hidden = false; clearTimeout(flash.t); flash.t = setTimeout(() => { m.hidden = true; }, 3500); }
  function openDlg(btn) {
    const l = L(), o = opts();
    const d = document.createElement('div'); d.className = 'tsd'; d.setAttribute('data-noi18n', '');
    d.innerHTML = `<div class="tsd-box" role="dialog" aria-modal="true" aria-label="${esc(l.title)}"><div class="tsd-h"><b>${esc(l.title)}</b><button type="button" class="tsd-x" aria-label="${esc(l.cancel)}">×</button></div>
      <div class="tsd-b"><p>${esc(l.pick)}</p><div class="tsd-q"><button type="button" class="tsd-qs" data-quick="1">⚡ ${esc(l.quick)}</button><button type="button" data-all="1">${esc(l.all)}</button><button type="button" data-all="0">${esc(l.none)}</button></div>
      ${PARTS.map(k => `<label class="tsd-l"><input type="checkbox" data-k="${k}" ${o[k] ? 'checked' : ''}><span>${esc(l.parts[k])}</span></label>`).join('')}</div>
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
      try { const t = await share(o2, b.dataset.mode); close(); flash(t); }
      catch (e) { console.warn('teamshot', e); msg.textContent = l.bad; acts.forEach(x => { x.disabled = false; }); }
    }));
    // Teams teilen per Kurzlink (15.12.2026): Bild + Team an /api/share, Link /t/<id> in die Zwischenablage
    const ln = d.querySelector('.tsd-ln');
    ln.addEventListener('click', async () => {
      const o2 = cur(); saveOpts(o2); ln.disabled = true; acts.forEach(x => { x.disabled = true; }); msg.textContent = l.linkWait;
      try {
        await fresh(); const st = state(); if (!st.team) throw new Error('no team');
        const T = Object.assign({}, st.team), sh = sharedOf(st); delete T.guest; delete T.shared; if (sh) T.shared = sh;
        let img = null;
        try { const r = await build(PARTS.some(k => o2[k]) ? o2 : {court: true}); img = await toJpeg(r.blob); } catch (e) { img = null; }
        const res = await fetch('/api/share', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({app: 'cc', name: st.name || 'Team', team: T, img})});
        if (res.status === 429) { msg.textContent = l.linkLimit; return; }
        const j = await res.json().catch(() => null); if (!res.ok || !j || !j.url) throw new Error('share ' + res.status);
        try { await navigator.clipboard.writeText(j.url); } catch (e) {}
        msg.innerHTML = esc(l.linkOk) + ` <a href="${esc(j.url)}" target="_blank" rel="noopener" style="color:#63d4e2;word-break:break-all">${esc(j.url)}</a>`;
      } catch (e) { console.warn('teamshot share', e); msg.textContent = l.linkBad; }
      finally { ln.disabled = false; sync(); }
    });
    sync(); ok.focus({preventScroll: true});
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
  // Knopf oben im Spielfeld, links neben der Bank; nach jedem Neuzeichnen von #court wieder einsetzen
  function mount() {
    const stage = document.querySelector('#court .bstage'); if (!stage || stage.querySelector('.tshot-w')) return;
    css();
    const l = L(), w = document.createElement('div'); w.className = 'tshot-w'; w.setAttribute('data-noi18n', '');
    // ein Klick: Quick-share-Bild in die Zwischenablage (sonst Download)
    const q = document.createElement('button'); q.type = 'button'; q.className = 'tshot-b tshot-q'; q.setAttribute('data-noi18n', '');
    q.innerHTML = `<span aria-hidden="true">📋</span><span>${esc(l.quickBtn)}</span>`; q.title = l.quickTip; q.setAttribute('aria-label', l.quickTip);
    q.addEventListener('click', async e => {
      e.stopPropagation(); if (q.disabled) return; q.disabled = true; flash(l.wait);
      try { flash(await share(Object.assign({}, QUICK), 'copy')); } catch (err) { console.warn('teamshot', err); flash(l.bad); } finally { q.disabled = false; }
    });
    const b = document.createElement('button'); b.type = 'button'; b.className = 'tshot-b'; b.setAttribute('data-noi18n', '');
    b.innerHTML = `<span aria-hidden="true">📷</span><span>${esc(l.btn)}</span>`; b.title = l.btn; b.setAttribute('aria-label', l.btn); b.setAttribute('aria-haspopup', 'dialog');
    b.addEventListener('click', e => { e.stopPropagation(); openDlg(b); });
    const m = document.createElement('span'); m.id = 'tshotMsg'; m.hidden = true; m.setAttribute('data-noi18n', ''); m.setAttribute('aria-live', 'polite');
    w.appendChild(q); w.appendChild(b); stage.appendChild(w); stage.appendChild(m);
  }
  function start() {
    const court = document.getElementById('court'); if (!court) return;
    mount(); new MutationObserver(mount).observe(court, {childList: true, subtree: true});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  // shoot(): Bild sofort als Download, für tools/discord/shots.cjs (Kanal #top-teams, GitHub-Workflow „Discord content“).
  // Standard = Quick share ohne Score (in der Action wird nicht simuliert): Aufstellung, Wechsel-Pfeile, Wechsel-Ablauf, Libero, Coach.
  const shoot = o => share(Object.assign({}, QUICK, {score: false}, o || {}), 'dl');
  window.HFH_TEAMSHOT = {build: o => build(Object.assign({}, opts(), o || {})), parts: PARTS, quick: QUICK, shoot, share: (o, mode) => share(Object.assign({}, opts(), o || {}), mode)};
})();
