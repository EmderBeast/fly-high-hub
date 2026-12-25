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
  function wipe() { try { Object.keys(localStorage).filter(k => k.indexOf(H) === 0).forEach(k => localStorage.removeItem(k)); } catch (e) {} ls.del(ON); }
  let taking = false;
  async function take() {
    if (taking || !C()) return; const w = C().takeWant('peak'); if (!w) return;
    taking = true;
    try {
      const post = (await C().get('posts/' + w.post)).post;
      if (post.mode !== 'peak') throw Object.assign(new Error('mode'), { code: 'not_found' });
      const sug = w.sug ? (await C().get('sugs/' + w.sug)).sug : null;
      const snap = post.snap ? C().safe(await C().snap(post.id)) : null;
      const src = C().safe(sug ? sug.team : post.team); if (!src || !full(src.t)) throw Object.assign(new Error('team'), { code: 'not_found' });
      wipe();
      for (const k of ['lang', 'adv', 'compact', 'rules', 'runs']) { const v = ls.get(P + k); if (v !== null) ls.set(H + k, v); }
      ls.set(H + 'tab', JSON.stringify('match'));
      ls.set(H + 'pool', JSON.stringify(/^[a-z]{2,12}$/.test(post.team && post.team.pool || '') ? post.team.pool : ls.json(P + 'pool') || 'global'));
      ls.set(H + 'mine', JSON.stringify({ t: src.t, n: String(sug ? '💡 ' + sug.name : src.n || post.title).slice(0, 40) }));
      const opp = (snap && snap.opp) || ls.json(P + 'opp'); if (opp) ls.set(H + 'opp', JSON.stringify(opp));
      // Inventar des Fragenden; ohne Inventar das eigene, damit beim Anschauen eines Vorschlags die eigenen Karten gelten
      const inv = snap && snap.inv ? snap.inv : post.mine ? ls.json(P + 'inv') : null; if (inv) ls.set(H + 'inv', JSON.stringify(inv));
      ls.set(ON, JSON.stringify({ post: post.id, sug: sug ? sug.id : 0, title: post.title, from: post.name, by: sug ? sug.name : '', own: !!post.mine, kind: post.kind, full: !!(snap && snap.inv), t: Date.now() }));
      location.reload();
    } catch (e) { say(tx('Beitrag nicht geöffnet', 'Could not open the post'), C().errText(e)); taking = false; }
  }
  // 4) Ein Team aus der Teamsuche auf „Für dich“ (me/finder.js, sessionStorage hfh:peak:team = {t, team, name, reg, side}) öffnet sich genauso, im eigenen Speicherbereich
  const FUND = 'hfh:peak:team';
  function takeFund() {
    let w = null; try { w = JSON.parse(sessionStorage.getItem(FUND) || 'null'); sessionStorage.removeItem(FUND); } catch (e) {}
    if (!w || Date.now() - (+w.t || 0) > 5 * 60e3) return false; const t = C().safe(w.team); if (!full(t)) return false;
    const vorher = Object.keys(localStorage).filter(k => k === ON || k.indexOf(H) === 0).map(k => [k, ls.get(k)]);   // passt das neue Team nicht in den Speicher, bleibt ein schon geöffneter Beitrag, wie er war
    wipe(); for (const k of ['lang', 'adv', 'compact', 'rules', 'runs', 'opp', 'inv']) { const v = ls.get(P + k); if (v !== null) ls.set(H + k, v); }
    ls.set(H + 'tab', JSON.stringify('match')); ls.set(H + 'pool', JSON.stringify(w.reg === 'jp' ? 'japan' : 'global'));
    const name = String(w.name || 'Team').slice(0, 40); const drin = ls.set(H + 'mine', JSON.stringify({ t, n: name }));
    if (!drin || !ls.set(ON, JSON.stringify({ post: 'fund' + w.t, sug: 0, finder: w.side === 'def' ? 'def' : 'atk', title: name, from: name, t: Date.now() }))) { wipe(); for (const [k, v] of vorher) ls.set(k, v); say(tx('Team nicht geöffnet', 'Could not open the team'), tx('Der Speicher deines Browsers ist voll.', 'Your browser storage is full.')); return false; }
    location.reload(); return true;
  }
  function leave() { const t = ls.get(H + 'tab'); if (t) ls.set(P + 'tab', t); wipe(); location.reload(); }   // die Unterseite bleibt, auf der man ist
  function suggest() {
    const c = com(), m = mine(); if (!c) return;
    if (!full(m && m.t)) return say(tx('Das Team ist nicht voll', 'The team is not complete'), '');
    C().sugDlg(c, () => { const n = mine() || m; return { heads: heads(n), team: { t: n.t, n: n.n, pool: ls.json(H + 'pool') || 'global' } }; });
  }
  // Vorschlag als eigenes Peak-Team übernehmen (ersetzt „My team“, darum mit Rückfrage am Knopf)
  function copyHome(btn) {
    const c = com(), m = mine(); if (!c || !m) return;
    if (btn && btn.dataset.sure !== '1') { btn.dataset.sure = '1'; btn.textContent = tx('Mein jetziges Peak-Team ersetzen?', 'Replace my current Peak team?'); return; }
    ls.set(P + 'mine', JSON.stringify({ t: m.t, n: String((c.finder ? '' : '💡 ') + (c.by || c.from)).slice(0, 40) }));
    leave();
  }
  function mount() {
    if (!C()) return;
    const c = com();
    C().bar(barHost(), c, { sug: suggest, copy: copyHome, leave }, tx('Als mein Peak-Team übernehmen', 'Use as my Peak team'));
    const stage = document.querySelector('#court .bstage'); if (stage && !c) C().shareBtn(stage, null, share);
  }
  // die Leiste steht über dem Inhalt, auf jeder Unterseite (damit niemand vergisst, dass ein fremdes Team offen ist)
  function barHost() { let h = document.getElementById('comHost'); const v = document.getElementById('view'); if (!h && v) { h = document.createElement('div'); h.id = 'comHost'; h.setAttribute('data-noi18n', ''); h.style.cssText = 'padding:0 clamp(10px,2vw,22px);margin-top:8px'; v.parentNode.insertBefore(h, v); } return h; }
  function start() {
    if (!C()) return;
    const c = com(); if (c && Date.now() - (+c.t || 0) > 7 * 86400e3) return leave();   // vergessener Hilfe-Modus: nach einer Woche zurück zum Eigenen
    const v = document.getElementById('view'); if (!v) return;
    mount(); new MutationObserver(mount).observe(v, { childList: true, subtree: true });
    takeFund() || take();
  }
  addEventListener('storage', e => { if (C() && e.key === FUND && e.newValue && e.storageArea === sessionStorage) return void takeFund(); if (C() && e.key === C().WANT && e.newValue && e.storageArea === sessionStorage) take(); });
  window.HFHComTakePeak = { take, com };
  if (document.readyState === 'complete') setTimeout(start, 350); else addEventListener('load', () => setTimeout(start, 350));
})();
