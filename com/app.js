// Fly High Hub – Community-Seite (17.12.2026): Teams teilen, um Hilfe fragen, Vorschläge und Kommentare. Daten über /api/com (com/lib.js).
// Geteilt wird im Simulator (Knopf „🤝 Share & get help“ am Spielfeld von CC und Peak). Hier: Liste, Beitrag, Vorschläge, Kommentare.
// Link auf einen Beitrag: #com/feed/<id> (die Hülle legt den Merker hfh:com:open ab, im sessionStorage: sonst öffnete ihn ein anderer Tab, in dem die Community schon offen ist).
(function () {
  'use strict';
  const C = window.HFHCom, { tx, num, esc, list } = C, $ = s => document.querySelector(s);
  const main = $('#main');
  const S = { view: 'list', mode: 'all', kind: 'all', mine: false, posts: null, more: false, me: undefined, off: false, inbox: null, post: null, err: '', moreErr: '', reps: null };
  const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };

  const tags = p => `<span class="tag ${p.kind === 'help' ? 'help' : ''}">${p.kind === 'help' ? '🙋 ' + tx('Hilfe gesucht', 'Help wanted') : '📣 Team'}</span><span class="tag ${esc(p.mode)}">${p.mode === 'peak' ? 'Peak' : 'CC'}</span>${p.ver === 'jp' ? '<span class="tag">JP</span>' : ''}${p.solved ? `<span class="tag ok">✓ ${tx('gelöst', 'solved')}</span>` : ''}${p.hidden ? `<span class="tag">${tx('ausgeblendet', 'hidden')}</span>` : ''}`;
  const who = p => `${C.face(p.name, p.avatar)}<b>${esc(p.name)}</b><span>${C.ago(p.created)}</span>`;

  function chrome() {
    document.documentElement.lang = C.de() ? 'de' : 'en';
    document.querySelectorAll('[data-t="nav"],[data-t="brandSub"]').forEach(e => { e.textContent = tx('Teams & Hilfe', 'Teams & help'); });
  }
  // ---- Meldungen (nur Emder, 17.12.2026): Grund, Notizen, Ausschnitt; Ein-/Ausblenden direkt hier
  const RN = { spam: ['Spam', 'Spam'], abuse: ['Beleidigung/Hass', 'Abuse/hate'], copyright: ['Urheberrecht', 'Copyright'], personal: ['Persönliche Daten', 'Personal data'], illegal: ['Rechtswidrig', 'Illegal'], other: ['Anderes', 'Other'] };
  function repHtml() {
    if (!(S.me && S.me.admin)) return '';
    if (!S.reps) return `<p class="note"><button type="button" class="btn sm gh" data-reps>🚩 ${tx('Meldungen ansehen', 'Show reports')}</button></p>`;
    const L = list(S.reps.items), why = k => (Object.prototype.hasOwnProperty.call(RN, k) ? RN[k] : RN.other), reasons = x => Object.entries(x.reasons && typeof x.reasons === 'object' ? x.reasons : {});
    return `<section class="inbox"><h2>🚩 ${tx('Meldungen', 'Reports')} (${L.length})</h2>${L.length ? `<ul>${L.map(x => `<li><span><b>${esc(x.n)}×</b> ${reasons(x).map(([k, n]) => esc(tx(...why(k))) + (num(n) > 1 ? ' ' + num(n) + '×' : '')).join(', ')}
        · ${x.gone ? tx('schon gelöscht', 'already deleted') : `${esc(x.name || '')}: „${esc(x.preview || '')}“${x.hidden ? ' · <i>' + tx('ausgeblendet', 'hidden') + '</i>' : ''}`}
        ${(Array.isArray(x.notes) ? x.notes : []).map(n => `<br><small>✎ ${esc(n)}</small>`).join('')}</span>
        ${x.gone ? '' : `${x.post ? `<button type="button" class="btn sm gh" data-open="${esc(x.post)}">${tx('Öffnen', 'Open')}</button>` : x.video ? `<small>Video ${esc(x.video)}</small>` : ''}<button type="button" class="btn sm gh" data-hide="${esc(x.target)}" data-on="${x.hidden ? 0 : 1}" data-inlist="1">${x.hidden ? tx('Einblenden', 'Show') : tx('Ausblenden', 'Hide')}</button>`}</li>`).join('')}</ul>` : `<p class="muted">${tx('Keine Meldungen.', 'No reports.')}</p>`}</section>`;
  }
  // ---- Liste
  function listHtml() {
    const chip = (g, k, l) => `<button type="button" class="chip${S[g] === k ? ' on' : ''}" data-f="${g}:${k}" aria-pressed="${S[g] === k}">${l}</button>`;
    const inbox = S.inbox && S.inbox.n ? `<section class="inbox" aria-label="${tx('Neu für dich', 'New for you')}"><h2>🔔 ${tx('Neu für dich', 'New for you')} (${esc(S.inbox.n)})</h2><ul>${S.inbox.items.slice(0, 8).map(x => `<li><span>${x.kind === 'sug' ? '💡 ' + tx('Vorschlag von', 'Suggestion from') : '💬 ' + tx('Kommentar von', 'Comment from')} <b>${esc(x.from)}</b> ${tx('zu', 'on')} „${esc(x.title)}“ · ${C.ago(x.created)}</span>
        ${x.kind === 'sug' ? `<button type="button" class="btn sm gold" data-opensug="${esc(x.id)}" data-mode="${esc(x.mode)}" data-post="${esc(x.post)}">${tx('Im Simulator zeigen', 'Show in the simulator')}</button>` : ''}<button type="button" class="btn sm gh" data-open="${esc(x.post)}">${tx('Beitrag', 'Post')}</button></li>`).join('')}</ul>
        <p class="note"><button type="button" class="btn sm gh" data-seen>${tx('Alles gelesen', 'Mark all as read')}</button></p></section>` : '';
    const L = S.posts;
    return `<header class="hero"><h1>Community</h1><p>${tx('Zeig dein Team oder frag um Hilfe. Bei einer Hilfe-Anfrage sehen andere dein Team und dein ganzes Inventar, bauen es im Simulator um (auch Wechsel und Libero) und schicken dir ihren Vorschlag. Du siehst ihn sofort und öffnest ihn mit einem Klick.', 'Show your team or ask for help. With a help request others see your team and your whole inventory, rework it in the simulator (subs and libero too) and send you their suggestion. You see it right away and open it with one click.')}</p></header>
      <div class="acts"><button type="button" class="btn" data-go="cc">＋ ${tx('CC-Team teilen', 'Share a CC team')}</button><button type="button" class="btn" data-go="peak">＋ ${tx('Peak-Team teilen', 'Share a Peak team')}</button></div>
      <details class="how"><summary>${tx('So geht es (kurz erklärt)', 'How it works')}</summary><ol>
        <li>${tx('Öffne den Simulator (CC oder Peak) und stell dein Team auf. Mit dem HFH Client kommt dein Konto samt Aufstellungen von selbst.', 'Open the simulator (CC or Peak) and set up your team. With the HFH Client your account and lineups arrive on their own.')}</li>
        <li>${tx('Am Spielfeld auf „🤝 Share & get help“ tippen, Titel schreiben, veröffentlichen. Dafür brauchst du den Discord-Login.', 'Tap “🤝 Share & get help” at the court, write a title, post. You need the Discord login for that.')}</li>
        <li>${tx('Helfer öffnen deinen Beitrag im Simulator, ändern Spieler, Wechsel, Libero oder Coach und drücken „Send suggestion“.', 'Helpers open your post in the simulator, change players, subs, libero or coach and press “Send suggestion”.')}</li>
        <li>${tx('Oben in der Leiste erscheint 🤝 mit einer Zahl. Ein Klick zeigt dir den Vorschlag, mit „Copy to my account“ wird er ein Team bei dir.', 'A 🤝 with a number appears in the top bar. One click shows you the suggestion, “Copy to my account” turns it into a team of yours.')}</li><li>${tx('Bleib fair: keine Beleidigungen, kein Spam, keine fremden Bilder oder persönlichen Daten. Alles Weitere in den <a href="/legal/#terms" target="_blank" rel="noopener">Nutzungsbedingungen</a>. Unpassendes über „Melden“ unter dem Beitrag melden.', 'Be fair: no insults, no spam, no images you don\'t own, no personal data. Everything else is in the <a href="/legal/#terms" target="_blank" rel="noopener">terms of use</a>. Report anything inappropriate with “Report” below the post.')}</li></ol></details>
      ${inbox}${repHtml()}
      <div class="chips" role="group" aria-label="Filter">${chip('mode', 'all', tx('Alle', 'All'))}${chip('mode', 'cc', 'CC')}${chip('mode', 'peak', 'Peak')}<span class="sep"></span>${chip('kind', 'all', tx('Alles', 'Everything'))}${chip('kind', 'help', '🙋 ' + tx('Hilfe gesucht', 'Help wanted'))}${chip('kind', 'team', '📣 Teams')}<span class="sep"></span><button type="button" class="chip${S.mine ? ' on' : ''}" data-mine aria-pressed="${S.mine}">${tx('Meine Beiträge', 'My posts')}</button></div>
      ${S.off ? `<div class="empty">${tx('Die Community ist hier gerade nicht erreichbar.', 'The community is not available here right now.')}</div>`
        : L === null ? `<div class="empty">${tx('Lädt …', 'Loading …')}</div>`
        : !L.length ? `<div class="empty">${S.mine && !S.me ? tx('Melde dich mit Discord an, um deine Beiträge zu sehen.', 'Log in with Discord to see your posts.') : tx('Noch nichts hier. Teile das erste Team.', 'Nothing here yet. Share the first team.')}${S.mine && !S.me ? `<p><button type="button" class="btn" data-login>${tx('Mit Discord anmelden', 'Log in with Discord')}</button></p>` : ''}</div>`
        : `<div class="list">${L.map(p => `<button type="button" class="post${p.hidden ? ' hid' : ''}" data-open="${esc(p.id)}"><span><span class="meta">${who(p)}${tags(p)}</span><h3>${esc(p.title)}</h3>${p.body ? `<p>${esc(p.body)}</p>` : ''}<span class="cnt"><span>💡 ${esc(p.sugs)} ${tx('Vorschläge', 'suggestions')}</span><span>💬 ${esc(p.comments)} ${tx('Kommentare', 'comments')}</span>${p.snap ? `<span>🎒 ${tx('mit Inventar', 'with inventory')}</span>` : ''}</span></span>${C.lineup(p.heads, true)}</button>`).join('')}</div>${S.moreErr ? `<p class="note" role="alert">${esc(S.moreErr)}</p>` : ''}${S.more ? `<button type="button" class="btn gh more" data-more>${tx('Mehr laden', 'Load more')}</button>` : ''}`}`;
  }
  let asked = 0;   // die jüngste Anfrage gilt: Eine ältere Antwort darf nach schnellem Umschalten nichts mehr überschreiben
  async function load(more) {
    const my = ++asked, q = [];
    if (S.mode !== 'all') q.push('mode=' + S.mode); if (S.kind !== 'all') q.push('kind=' + S.kind); if (S.mine) q.push('mine=1');
    if (more && S.posts && S.posts.length) q.push('before=' + S.posts[S.posts.length - 1].created);
    let j = null, err = null; try { j = await C.get('posts' + (q.length ? '?' + q.join('&') : '')); if (!j || !Array.isArray(j.posts)) throw new Error('bad'); } catch (e) { err = e; }
    if (my !== asked) return;
    S.moreErr = '';
    if (!err) { S.posts = (more && S.posts || []).concat(list(j.posts)); S.more = !!j.more; S.me = j.me; S.off = false; }
    else if (more) S.moreErr = C.errText(err);   // was schon da ist, bleibt
    else { S.off = true; S.posts = []; }
    if (S.view === 'list') draw();
  }
  async function loadInbox() { try { const j = await C.get('inbox'); S.inbox = j && Array.isArray(j.items) ? { n: j.n, items: list(j.items) } : null; if (S.view === 'list') draw(); } catch (e) {} }

  // ---- ein Beitrag
  function postHtml() {
    const d = S.post; if (!d) return `<button type="button" class="back" data-back>← ${tx('Zurück zur Liste', 'Back to the list')}</button><div class="empty">${S.err ? esc(S.err) : tx('Lädt …', 'Loading …')}</div>`;
    const p = d.post, sim = p.mode === 'peak' ? 'Peak' : 'CC';
    return `<button type="button" class="back" data-back>← ${tx('Zurück zur Liste', 'Back to the list')}</button>
      <article class="panel"><div class="meta">${who(p)}${tags(p)}</div><h1>${esc(p.title)}</h1>${p.body ? `<p class="body">${C.text(p.body)}</p>` : ''}
        ${C.lineup(p.heads)}
        <div class="acts" style="margin-top:14px"><button type="button" class="btn gold" data-sim>${p.mine ? tx('Im Simulator ansehen', 'View in the simulator') : p.kind === 'help' ? '🛠 ' + tx(`Helfen: im ${sim}-Simulator öffnen`, `Help: open in the ${sim} simulator`) : tx(`Im ${sim}-Simulator öffnen`, `Open in the ${sim} simulator`)}</button>
          <button type="button" class="btn gh" data-link>🔗 ${tx('Link kopieren', 'Copy link')}</button>
          ${p.mine ? `<button type="button" class="btn gh" data-solved="${p.solved ? 0 : 1}">${p.solved ? tx('Wieder offen', 'Reopen') : '✓ ' + tx('Als gelöst markieren', 'Mark as solved')}</button>` : ''}
          ${p.mine || (d.me && d.me.admin) ? `<button type="button" class="btn bad" data-delpost>${tx('Beitrag löschen', 'Delete post')}</button>` : d.me ? `<button type="button" class="btn gh" data-rep="p:${esc(p.id)}">${tx('Melden', 'Report')}</button>` : ''}
          ${d.me && d.me.admin ? `<button type="button" class="btn gh" data-hide="p:${esc(p.id)}" data-on="${p.hidden ? 0 : 1}">${p.hidden ? 'Einblenden' : 'Ausblenden'}</button>` : ''}</div>
        <p class="note">${p.snap ? tx('Mit Inventar: Im Simulator siehst du alle Karten, Potentials, Memories und Coaches dieses Kontos.', 'With inventory: in the simulator you see all cards, potentials, memories and coaches of this account.') : tx('Nur das Team wurde geteilt (ohne Inventar).', 'Only the team was shared (no inventory).')}</p>
        <span id="msg" class="note" role="status"></span></article>
      <section class="panel"><h2>💡 ${tx('Vorschläge', 'Suggestions')} <small class="muted">${d.sugs.length}</small></h2>
        ${d.sugs.length ? d.sugs.map(s => `<div class="sug"><div class="meta">${C.face(s.name, s.avatar)}<b>${esc(s.name)}</b><span>${C.ago(s.created)}</span>${s.fresh ? `<span class="tag new">${tx('neu', 'new')}</span>` : ''}${s.hidden ? `<span class="tag">${tx('ausgeblendet', 'hidden')}</span>` : ''}</div>
            ${s.body ? `<p class="body" style="margin:8px 0 10px">${C.text(s.body)}</p>` : '<div style="height:8px"></div>'}${C.lineup(s.heads)}
            <div class="acts"><button type="button" class="btn sm gold" data-opensug="${esc(s.id)}" data-mode="${esc(p.mode)}" data-post="${esc(p.id)}">${tx('Im Simulator zeigen', 'Show in the simulator')}</button>${s.can ? `<button type="button" class="btn sm bad" data-delsug="${esc(s.id)}">${tx('Löschen', 'Delete')}</button>` : ''}${!s.mine && d.me ? `<button type="button" class="btn sm gh" data-rep="s:${esc(s.id)}">${tx('Melden', 'Report')}</button>` : ''}</div></div>`).join('')
          : `<p class="muted" style="margin:0">${p.mine ? tx('Noch kein Vorschlag. Sobald einer kommt, siehst du oben in der Leiste ein 🤝.', 'No suggestion yet. As soon as one arrives you see a 🤝 in the top bar.') : tx('Noch kein Vorschlag. Öffne das Team im Simulator, bau es um und drück „Send suggestion“.', 'No suggestion yet. Open the team in the simulator, rework it and press “Send suggestion”.')}</p>`}</section>
      <section class="panel" id="coms"></section>`;
  }
  let opening = 0;
  async function openPost(id, quiet) {
    const my = ++opening; S.view = 'post'; if (!quiet) { S.post = null; S.err = ''; draw(); scrollTo(0, 0); }
    let post = null, err = ''; try { const j = await C.get('posts/' + id); if (!j || !list([j.post]).length) throw new Error('bad'); post = { post: j.post, me: j.me, sugs: list(j.sugs), comments: list(j.comments) }; } catch (e) { err = C.errText(e); }
    if (my !== opening) return;   // inzwischen einen anderen Beitrag geöffnet
    S.post = post; S.err = err; if (post) S.me = post.me; draw();
  }
  function draw() {
    chrome();
    if (S.view === 'post') {
      main.innerHTML = postHtml();
      const box = $('#coms'); if (box && S.post) C.comments(box, { post: S.post.post.id, comments: S.post.comments.slice() });
    } else main.innerHTML = listHtml();
  }
  const say = t => { const m = $('#msg'); if (m) m.textContent = t; };

  main.addEventListener('click', async e => {
    const t = e.target.closest('button'); if (!t) return;
    const d = t.dataset;
    if (d.f) { const [g, k] = d.f.split(':'); S[g] = k; S.posts = null; draw(); return load(); }
    if ('mine' in d) { S.mine = !S.mine; S.posts = null; draw(); return load(); }
    if ('more' in d) { t.disabled = true; return load(true); }
    if ('login' in d) return C.login();
    if ('reps' in d) { try { S.reps = await C.get('reports'); } catch (x) { S.reps = { items: [] }; } draw(); return; }
    if (d.hide && d.inlist) { try { await C.post('hide', { target: d.hide, on: +d.on }); S.reps = await C.get('reports'); } catch (x) {} draw(); return; }
    if (d.go) { try { window.top.location.hash = '#' + d.go + '/lineup'; } catch (x) { location.href = '/#' + d.go + '/lineup'; } return; }
    if (d.opensug) return C.open(d.mode, d.post, +d.opensug);
    if (d.open) return openPost(d.open);
    if ('back' in d) { S.view = 'list'; S.post = null; draw(); load(); loadInbox(); return; }
    if ('seen' in d) { try { await C.post('inbox/seen'); S.inbox = { n: 0, items: [] }; draw(); ping(); } catch (x) {} return; }
    const p = S.post && S.post.post; if (!p) return;
    if ('sim' in d) return C.open(p.mode, p.id, 0);
    if ('link' in d) { const u = location.origin + '/#com/feed/' + p.id; try { await navigator.clipboard.writeText(u); say(tx('Link kopiert', 'Link copied')); } catch (x) { say(u); } return; }
    if (d.solved) { try { await C.post('posts/' + p.id + '/solved', { on: +d.solved }); openPost(p.id, true); } catch (x) { say(C.errText(x)); } return; }
    if ('delpost' in d || d.delsug) {
      if (d.sure !== '1') { d.sure = '1'; t.textContent = tx('Wirklich löschen?', 'Really delete?'); return; }
      try { if (d.delsug) { await C.del('sugs/' + d.delsug); openPost(p.id, true); } else { await C.del('posts/' + p.id); S.view = 'list'; S.post = null; S.posts = null; draw(); load(); } } catch (x) { say(C.errText(x)); }
      return;
    }
    if (d.rep) { C.reportDlg(d.rep, () => { t.textContent = tx('Gemeldet', 'Reported'); t.disabled = true; }); return; }
    if (d.hide) { try { await C.post('hide', { target: d.hide, on: +d.on }); openPost(p.id, true); } catch (x) { say(C.errText(x)); } }
  });
  // der Zähler oben in der Leiste (Hülle) soll nach „gelesen“ gleich stimmen
  const ping = () => { try { if (window.top.HFHComBadge) window.top.HFHComBadge(); } catch (e) {} };
  const fresh = () => { try { const m = /^([a-z2-9]{8})\|(\d+)$/.exec(sessionStorage.getItem('hfh:com:open') || localStorage.getItem('hfh:com:open') || ''); if (!m || Date.now() - +m[2] > 60000) return ''; for (const st of [sessionStorage, localStorage]) st.removeItem('hfh:com:open'); return m[1]; } catch (e) { return ''; } };   // localStorage: von einer Hülle, die noch von vor dem 24.12.2026 offen ist
  addEventListener('storage', e => { if (e.key === 'hfh:lang') draw(); if (e.key === 'hfh:com:open' && e.newValue && e.storageArea === sessionStorage) { const id = fresh(); if (id) openPost(id); } });
  document.querySelector('.snav button').addEventListener('click', () => {});
  const q = /[?&#]p=([a-z2-9]{8})/.exec(location.search + location.hash), first = fresh() || (q && q[1]);
  draw();
  if (first) openPost(first); else load();
  loadInbox();
})();
