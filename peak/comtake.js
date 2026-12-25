// Peak <-> Community (17.12.2026). Eigenständiges Zusatzskript, braucht ../com/lib.js (HFHCom). Gegenstück zu cc/comtake.js.
//  1) Knopf „🤝 Share & get help“ am Spielfeld: das eigene Peak-Team („My team“, localStorage peak.mine) teilen oder um Hilfe fragen.
//     Bei Hilfe geht das Inventar (peak.inv) und der eingestellte Gegner (peak.opp) mit.
//  2) Ein Beitrag oder Vorschlag aus der Community wird in einem eigenen Speicherbereich geöffnet: Merker „peakh:on“, Daten unter
//     „peakh.“ statt „peak.“ (peak/index.html liest den Präfix beim Start). Das eigene Team und Inventar bleiben unberührt.
//     Die Seite lädt dafür einmal neu. „Schließen“ räumt den Bereich weg und lädt wieder das Eigene.
//  3) Helfer schicken ihren Umbau mit „Send suggestion“. Der Fragende kann einen Vorschlag als sein Peak-Team übernehmen.
(function () {
  'use strict';
  const C = () => window.HFHCom, ON = 'peakh:on', H = 'peakh.', P = 'peak.';
  const tx = (d, e) => (C() ? C().tx(d, e) : e);
  const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }, del(k) { try { localStorage.removeItem(k); } catch (e) {} },
    json(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } } };
  const com = () => { const c = ls.json(ON); return c && c.post ? c : null; };
  const pfx = () => (com() ? H : P);
  const D = () => (window.HFH && HFH.DATA) || {};
  const ch = id => (D().charById ? D().charById[id] : (D().characters || []).find(c => c.id === id)) || null;
  const coach = id => (D().coaches || []).find(c => c.id === id) || null;
  const full = T => !!T && [1, 2, 3, 4, 5, 6].every(s => T.slots && T.slots[s] && T.slots[s].id);
  const mine = () => { const m = ls.json(pfx() + 'mine'); return m && m.t ? m : null; };
  const say = (a, b) => { const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.setAttribute('data-noi18n', ''); const x = document.createElement('span'); x.textContent = a; t.appendChild(x); if (b) { const y = document.createElement('small'); y.textContent = ' ' + b; t.appendChild(y); } document.body.appendChild(t); setTimeout(() => t.remove(), 4200); };
  const heads = m => C().headsOf(m.t, m.n, ch, coach, '');

  // ---- 1) Teilen / um Hilfe fragen
  function share() {
    const m = mine();
    if (!full(m && m.t)) return say(tx('Das Team ist noch nicht voll', 'The team is not complete yet'), tx('Stell unter „My team“ sechs Spieler auf.', 'Put six players on the court under “My team”.'));
    const pool = ls.json(pfx() + 'pool') || 'global';
    C().shareDlg({ mode: 'peak', name: m.n || 'Peak', build: async withSnap => { const n = mine() || m; return { ver: /^j/i.test(pool) ? 'jp' : 'gl', heads: heads(n), team: { t: n.t, n: n.n, pool },
      snap: withSnap ? { peak: 1, inv: ls.json(P + 'inv'), opp: ls.json(P + 'opp') } : null }; } });
  }

  // ---- 2) Beitrag oder Vorschlag öffnen: eigener Speicherbereich, dann neu laden
  const area = () => { const o = {}; try { for (const k of Object.keys(localStorage)) if (k === ON || k.indexOf(H) === 0) o[k] = localStorage.getItem(k); } catch (e) {} return o; };
  function wipe() { for (const k of Object.keys(area())) ls.del(k); }
  // ganz oder gar nicht: Reicht der Platz nicht, steht danach wieder da, was vorher da war
  const fill = all => { const old = area(); wipe(); if (Object.keys(all).every(k => ls.set(k, all[k]))) return true; wipe(); for (const k of Object.keys(old)) ls.set(k, old[k]); return false; };
  const fail = code => Object.assign(new Error(code), { code });
  const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const NOTE = 'hfh:com:note', later = t => { try { sessionStorage.setItem(NOTE, t); } catch (e) {} };   // eine Meldung für nach dem Neuladen
  // Ging eben noch ein Fenster zu, geht hub/wache.js gleich einen Schritt im Verlauf zurück. Das bräche das Neuladen ab, darum erst danach
  const neu = () => { const los = () => location.reload(); addEventListener('popstate', los); if ((history.state || {}).hfhWin) setTimeout(los, 600); else los(); };
  let taking = false;
  async function take() {
    if (taking || !C()) return; const w = C().takeWant('peak'); if (!w) return;
    taking = true; let err = null; try { await openPost(w); } catch (e) { err = e; }
    const why = w.done(err); if (!err) return neu();
    console.warn('Community', err); say(tx('Beitrag nicht geöffnet', 'Could not open the post'), why); taking = false; if (!w.later && C().wanted()) take();   // inzwischen noch einer
  }
  async function openPost(w) {
    const post = (await C().get('posts/' + w.post)).post;
    if (post.mode !== 'peak') throw fail('not_found');
    const sug = w.sug ? (await C().get('sugs/' + w.sug)).sug : null;
    const snap = post.snap ? C().safe(await C().snap(w.post)) : null, full = isObj(snap) && isObj(snap.inv);
    const src = C().safe(sug ? sug.team : post.team), fit = HFH.peakFit, t = isObj(src) ? fit(src.t) : null; if (!t) throw fail('bad_team');
    const all = {};
    for (const k of ['lang', 'adv', 'compact', 'rules', 'runs']) { const v = ls.get(P + k); if (v !== null) all[H + k] = v; }
    all[H + 'tab'] = JSON.stringify('match');
    const pool = isObj(post.team) ? post.team.pool : ''; all[H + 'pool'] = JSON.stringify(['global', 'japan'].includes(pool) ? pool : ls.json(P + 'pool') || 'global');
    all[H + 'mine'] = JSON.stringify({ t, n: String(sug ? '💡 ' + sug.name : (typeof src.n === 'string' && src.n) || post.title).slice(0, 40) });
    const opp = isObj(snap) && isObj(snap.opp) && fit(snap.opp.t) ? snap.opp : ls.json(P + 'opp'); if (opp) all[H + 'opp'] = JSON.stringify(opp);
    // Inventar des Fragenden; ohne Inventar das eigene, damit beim Anschauen eines Vorschlags die eigenen Karten gelten
    const inv = full ? snap.inv : post.mine ? ls.json(P + 'inv') : null; if (inv) all[H + 'inv'] = JSON.stringify(inv);
    all[ON] = JSON.stringify({ post: w.post, sug: w.sug, title: post.title, from: post.name, by: sug ? sug.name : '', own: !!post.mine, kind: post.kind, full, t: Date.now() });
    if (!fill(all)) throw fail('room');
    if (post.snap && !full && !(isObj(snap) && !snap.inv)) later('inv');   // wer fragt, hat vielleicht gar kein Inventar eingetragen
  }
  // 4) Ein Team aus der Teamsuche auf „Für dich“ (me/finder.js, sessionStorage hfh:peak:team = {t, team, name, reg, side}) öffnet sich genauso, im eigenen Speicherbereich.
  //    Nur das Inventar ist weiter das eigene (peak.inv, siehe PEAK_KEY in index.html): Was jemand dort einträgt, soll bleiben
  const FUND = 'hfh:peak:team';
  function takeFund() {
    let w = null; try { w = JSON.parse(sessionStorage.getItem(FUND) || 'null'); sessionStorage.removeItem(FUND); } catch (e) {}
    if (!w || Date.now() - (+w.t || 0) > 5 * 60e3) return false; const t = HFH.peakFit(C().safe(w.team)); if (!t) return false;
    const all = {}, name = String(w.name || 'Team').slice(0, 40); for (const k of ['lang', 'adv', 'compact', 'rules', 'runs', 'opp']) { const v = ls.get(P + k); if (v !== null) all[H + k] = v; }
    all[H + 'tab'] = JSON.stringify('match'); all[H + 'pool'] = JSON.stringify(w.reg === 'jp' ? 'japan' : 'global'); all[H + 'mine'] = JSON.stringify({ t, n: name });
    all[ON] = JSON.stringify({ post: 'fund' + w.t, sug: 0, finder: w.side === 'def' ? 'def' : 'atk', title: name, from: name, t: Date.now() });
    if (!fill(all)) { say(tx('Team nicht geöffnet', 'Could not open the team'), C().errText(fail('room'))); return false; }
    neu(); return true;
  }
  function leave() { const t = ls.get(H + 'tab'); if (t) ls.set(P + 'tab', t); wipe(); neu(); }   // die Unterseite bleibt, auf der man ist
  function suggest() {
    const c = com(), m = mine(); if (!c) return;
    if (!full(m && m.t)) return say(tx('Das Team ist nicht voll', 'The team is not complete'), '');
    C().sugDlg(c, () => { const n = mine() || m; return { heads: heads(n), team: { t: n.t, n: n.n, pool: ls.json(H + 'pool') || 'global' } }; });
  }
  // Vorschlag als eigenes Peak-Team übernehmen (ersetzt „My team“, darum mit Rückfrage am Knopf)
  async function copyHome(btn) {
    const c = com(), m = mine(); if (!c || !m) return;
    if (btn && btn.dataset.sure !== '1') { btn.dataset.sure = '1'; btn.textContent = tx('Mein jetziges Peak-Team ersetzen?', 'Replace my current Peak team?'); return; }
    if (!ls.set(P + 'mine', JSON.stringify({ t: m.t, n: String((c.finder ? '' : '💡 ') + (c.by || c.from)).slice(0, 40) }))) return say(tx('Nicht kopiert', 'Not copied'), C().errText(fail('room')));
    const pool = c.finder && ls.get(H + 'pool'); if (pool) ls.set(P + 'pool', pool);   // für Japan gesucht, also rechnet die Seite damit auch dort weiter
    if (window.HFH && HFH.teamLinkWeg) await HFH.teamLinkWeg();   // ein Team aus einem Link, das noch auf das Schließen wartet, käme sonst gleich über dieses
    leave();
  }
  function mount() {
    if (!C()) return;
    const c = com();
    C().bar(barHost(), c, { sug: suggest, copy: copyHome, leave }, tx('Als mein Peak-Team übernehmen', 'Use as my Peak team'));
    const stage = document.querySelector('#court .bstage'); if (stage && !c) C().shareBtn(stage, stage.querySelector('.tshot-w'), share);   // in die Reihe mit „Quick share“ und „Team herunterladen“
  }
  // die Leiste steht über dem Inhalt, auf jeder Unterseite (damit niemand vergisst, dass ein fremdes Team offen ist)
  function barHost() { let h = document.getElementById('comHost'); const v = document.getElementById('view'); if (!h && v) { h = document.createElement('div'); h.id = 'comHost'; h.setAttribute('data-noi18n', ''); h.style.cssText = 'padding:0 clamp(10px,2vw,22px);margin-top:8px'; v.parentNode.insertBefore(h, v); } return h; }
  function start() {
    if (!C()) return;
    const c = com(); if (c && Date.now() - (+c.t || 0) > 7 * 86400e3) return leave();   // vergessener Hilfe-Modus: nach einer Woche zurück zum Eigenen
    const v = document.getElementById('view'); if (c && (window.PEAK_FAIL || !v || !v.children.length)) { later('draw'); return leave(); }   // mit diesem Beitrag startet die Seite nicht: zurück zum Eigenen
    let note = ''; try { note = sessionStorage.getItem(NOTE) || ''; sessionStorage.removeItem(NOTE); } catch (e) {}
    if (note === 'inv' && c) say(tx('Team aus der Community geöffnet', 'Team from the community opened'), tx('Das Inventar ließ sich nicht lesen, du siehst nur das Team.', 'The inventory could not be read, you only see the team.'));
    if (note === 'draw' && !c) say(tx('Beitrag nicht geöffnet', 'Could not open the post'), C().errText({}));
    if (!v) return;
    mount(); new MutationObserver(mount).observe(v, { childList: true, subtree: true });
    takeFund() || take();
  }
  addEventListener('storage', e => { if (C() && e.key === FUND && e.newValue && e.storageArea === sessionStorage) return void takeFund(); if (C() && e.key === C().WANT && e.newValue && e.storageArea === sessionStorage) take(); });
  window.HFHComTakePeak = { take, com };
  if (document.readyState === 'complete') setTimeout(start, 350); else addEventListener('load', () => setTimeout(start, 350));
})();
