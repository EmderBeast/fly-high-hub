// Fly High Hub – Community-Bausteine (17.12.2026), geladen von der Community-Seite (com/), dem CC-Simulator, Peak und dem Wiki.
// HFHCom: Zugriff auf /api/com, Login-Stand, Kommentar-Kasten (auch unter Videos), kleine Aufstellungs-Ansicht, gzip für das Konto.
// Texte Deutsch/Englisch (hfh:lang; alles andere = Englisch), Spielbegriffe bleiben englisch.
(function () {
  'use strict';
  if (window.HFHCom) return;
  const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }, del(k) { try { localStorage.removeItem(k); } catch (e) {} } };
  const de = () => ls.get('hfh:lang') === 'de';
  const tx = (d, e) => (de() ? d : e);
  // Text und Zahl werden gezeigt, alles andere (Objekt, Liste, fehlt) ist leer; num: eine Zahl, sonst 0; list: nur die lesbaren Einträge
  const txt = s => (typeof s === 'string' ? s : typeof s === 'number' || typeof s === 'boolean' ? String(s) : '');
  const esc = s => txt(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = v => +txt(v) || 0;
  const list = v => (Array.isArray(v) ? v.filter(x => x && typeof x === 'object' && !Array.isArray(x)) : []);
  const BASE = '/api/com/';
  // fetch mit Frist: Kommt so lange keine Antwort, gilt das wie keine Verbindung
  async function ask(url, opt, ms) {
    const stop = new AbortController(), uhr = setTimeout(() => stop.abort(), ms);
    try { const r = await fetch(url, Object.assign({ credentials: 'same-origin', signal: stop.signal }, opt)); return { r, t: await r.text() }; } finally { clearTimeout(uhr); }
  }
  let on = null;   // null = noch nicht bekannt, false = ohne Server (lokal), true = läuft
  async function req(method, path, body) {
    let r, t;   // ein ganzes Konto hochladen darf länger dauern
    try { ({ r, t } = await ask(BASE + path, { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined }, method === 'POST' ? 90e3 : 20e3)); }
    catch (e) { on = false; const x = new Error('offline'); x.code = 'offline'; throw x; }
    const ct = r.headers.get('content-type') || '';
    if (!ct.includes('json')) { if (on === null) on = false; const x = new Error('off'); x.code = 'off'; x.status = r.status; throw x; }
    const j = JSON.parse(t);
    if (!r.ok) { if (j && j.error === 'off') on = false; const x = new Error((j && j.error) || String(r.status)); x.code = (j && j.error) || 'error'; x.status = r.status; x.limit = j && j.limit; throw x; }
    on = true; return j;
  }
  const get = p => req('GET', p), post = (p, b) => req('POST', p, b || {}), del = p => req('DELETE', p);
  // Am Tageslimit der Datenbank (chat-api/quota.js) geht es ab Mitternacht UTC weiter, als Uhrzeit von hier
  const reset = () => new Date(Math.ceil(Date.now() / 864e5) * 864e5).toLocaleTimeString(de() ? 'de-DE' : 'en-US', { hour: 'numeric', minute: '2-digit' });
  const errText = e => (e && e.limit === 'db' ? tx(`Für heute hat der Hub sein Tageslimit erreicht. Ab ${reset()} Uhr geht es wieder.`, `The Hub has reached its daily limit. It works again from ${reset()}.`) : {
    login: tx('Bitte zuerst mit Discord anmelden.', 'Please log in with Discord first.'),
    limit: tx('Tageslimit erreicht. Morgen geht es weiter.', 'Daily limit reached. Try again tomorrow.'),
    too_big: tx('Zu groß zum Senden.', 'Too large to send.'),
    title: tx('Der Titel ist zu kurz.', 'The title is too short.'),
    empty: tx('Der Text ist zu kurz.', 'The text is too short.'),
    not_found: tx('Nicht gefunden (vielleicht gelöscht).', 'Not found (maybe deleted).'),
    forbidden: tx('Das darfst du hier nicht.', 'You are not allowed to do that here.'),
    bad_team: tx('In dem Beitrag steht kein Team, das der Simulator kennt.', 'This post has no team the simulator knows.'),
    room: tx('Im Speicher dieses Browsers ist kein Platz mehr.', 'There is no space left in this browser.'),
    full: tx('Für ganze Konten ist gerade kein Platz. Teile nur das Team.', 'There is no space for whole accounts right now. Share only the team.'),
    off: tx('Die Community ist hier nicht erreichbar.', 'The community is not available here.'),
    offline: tx('Keine Verbindung.', 'No connection.')
  }[e && e.code] || tx('Das hat nicht geklappt.', 'That did not work.'));

  // Login-Stand (Hub-Konto über Discord)
  let meC = null, meT = 0;
  async function me(force) {
    if (!force && meC !== null && Date.now() - meT < 60e3) return meC || null;
    try { const { r, t } = await ask('/api/acct/me', {}, 20e3), j = r.ok && (r.headers.get('content-type') || '').includes('json') ? JSON.parse(t) : null; meC = j && j.user ? j.user : false; }
    catch (e) { meC = false; }
    meT = Date.now(); return meC || null;
  }
  function login() {
    try { const t = window.top; if (t && t.HFHAccount && t.HFHAccount.open) { t.HFHAccount.open(); return; } } catch (e) {}
    try { window.top.location.href = '/#account'; } catch (e) { location.href = '/#account'; }
  }
  // Bei anderen kommt eine Nummer, das Bild dazu holt der Hub. Das eigene Bild steht mit der Discord-ID im Konto
  const avatar = a => (typeof a !== 'string' ? '' : /^[a-z2-9]{16}$/.test(a) ? BASE + 'face/' + a : /^\d{5,25}\/(a_)?[0-9a-f]{32}$/.test(a) ? `https://cdn.discordapp.com/avatars/${a}.png?size=64` : '');
  const face = (name, a) => { const u = avatar(a); return u ? `<img class="hc-av" src="${u}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.outerHTML='<span class=&quot;hc-av&quot;></span>'">` : `<span class="hc-av" aria-hidden="true">${esc((txt(name) || '?').trim().charAt(0).toUpperCase())}</span>`; };
  function ago(t) {
    if (!(typeof t === 'number' && t > 0)) return '–';
    const s = Math.max(0, (Date.now() - t) / 1000), d = de();
    if (s < 90) return d ? 'gerade eben' : 'just now';
    if (s < 3600) return d ? `vor ${Math.round(s / 60)} Min.` : `${Math.round(s / 60)} min ago`;
    if (s < 86400) return d ? `vor ${Math.round(s / 3600)} Std.` : `${Math.round(s / 3600)} h ago`;
    if (s < 86400 * 14) return d ? `vor ${Math.round(s / 86400)} Tagen` : `${Math.round(s / 86400)} days ago`;
    return new Date(t).toLocaleDateString(d ? 'de-DE' : 'en-US', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }
  const text = s => esc(s).replace(/\n/g, '<br>');

  // gzip (Konto des Fragenden): Text -> base64 und zurück
  async function gz(obj) {
    if (!window.CompressionStream) return null;
    const buf = await new Response(new Blob([JSON.stringify(obj)]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
    const b = new Uint8Array(buf); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
    return btoa(s);
  }
  // Ausgepackt höchstens 4 MB: Mehr passt ohnehin nicht in den Speicher eines Browsers, ein Konto mit allen Karten und 2000 Teilen hat rund
  // 0,5 MB. null = nicht lesbar, dann öffnet sich nur das Team.
  const SNAP_MAX = 4e6;
  async function snap(id) {
    const stop = new AbortController(), uhr = setTimeout(() => stop.abort(), 60e3);
    try {
      const r = await fetch(BASE + 'posts/' + id + '/snap', { credentials: 'same-origin', signal: stop.signal }); if (!r.ok || !window.DecompressionStream) return null;
      const rd = r.body.pipeThrough(new DecompressionStream('gzip')).getReader(), dec = new TextDecoder(); let n = 0, s = '';
      for (;;) {
        const { done, value } = await rd.read(); if (done) break;
        if ((n += value.length) > SNAP_MAX) { rd.cancel().catch(() => {}); return null; }
        s += dec.decode(value, { stream: true });
      }
      return JSON.parse(s + dec.decode());
    } catch (e) { return null; } finally { clearTimeout(uhr); }
  }

  // ---- Aussehen (eine Fassung für alle Seiten; Farben kommen aus hub/theme.css, sonst die Ersatzwerte)
  function css() {
    if (document.getElementById('hfhcom-css')) return;
    const s = document.createElement('style'); s.id = 'hfhcom-css';
    s.textContent = `
.hc-box{--hc-s:var(--surface,#1b1b26);--hc-s2:var(--surface-2,#23233a);--hc-l:var(--line,#2c2c40);--hc-a:var(--accent,#63d4e2);--hc-i:var(--ink,rgba(255,255,255,.93));--hc-i3:var(--ink-3,#a0a0b2);color:var(--hc-i);font:15px/1.45 "Libre Franklin","Franklin Gothic Medium",Arial,system-ui,sans-serif;text-align:left}
.hc-box *{box-sizing:border-box}
.hc-h{margin:0 0 10px;font-size:16px;font-weight:800;display:flex;align-items:center;gap:8px}.hc-h small{font-weight:600;color:var(--hc-i3)}
.hc-list{list-style:none;margin:0 0 12px;padding:0;display:flex;flex-direction:column;gap:8px}
.hc-c{display:grid;grid-template-columns:34px minmax(0,1fr);gap:10px;background:var(--hc-s);border:1px solid var(--hc-l);border-radius:12px;padding:10px 12px}
.hc-c.hid{opacity:.55}.hc-av{width:34px;height:34px;border-radius:50%;background:var(--hc-s2);display:inline-flex;align-items:center;justify-content:center;font-weight:800;color:var(--hc-a);object-fit:cover;flex:none}
.hc-m{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px;font-size:13px;color:var(--hc-i3)}.hc-m b{color:var(--hc-i);font-size:14px}
.hc-t{margin:3px 0 0;overflow-wrap:anywhere;white-space:normal}
.hc-x{margin-left:auto;display:flex;gap:6px}.hc-x button{border:0;background:transparent;color:var(--hc-i3);cursor:pointer;font:inherit;font-size:12px;padding:2px 6px;border-radius:6px}.hc-x button:hover{color:var(--hc-i);background:var(--hc-s2)}
.hc-none{color:var(--hc-i3);margin:0 0 12px;font-size:14px}
.hc-f{display:flex;flex-direction:column;gap:8px}.hc-f textarea{width:100%;min-height:74px;resize:vertical;background:var(--hc-s);border:1px solid var(--hc-l);border-radius:12px;padding:10px 12px;color:var(--hc-i);font:inherit;outline:none}.hc-f textarea:focus{border-color:var(--hc-a)}
.hc-fr{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.hc-fr small{color:var(--hc-i3)}
.hc-btn{border:1px solid var(--hc-a);background:var(--hc-a);color:#062026;font:inherit;font-weight:800;border-radius:999px;padding:7px 16px;cursor:pointer}.hc-btn[disabled]{opacity:.5;cursor:default}
.hc-btn.gh{background:transparent;color:var(--hc-a)}.hc-btn.sm{padding:4px 12px;font-size:13px}
.hc-err{color:#ff8f9a;font-size:13px}
.hc-lu{display:flex;flex-wrap:wrap;gap:10px 18px;align-items:flex-start}
.hc-court{display:grid;grid-template-columns:repeat(3,64px);gap:6px;padding:8px;border-radius:12px;background:linear-gradient(180deg,rgba(54,179,198,.20),rgba(229,154,47,.16));border:1px solid var(--hc-l)}
.hc-p{position:relative;width:64px;text-align:center;font-size:11px;line-height:1.15;color:var(--hc-i)}
.hc-p img,.hc-p .hc-ph{display:block;width:56px;height:56px;margin:0 auto 2px;border-radius:12px;object-fit:cover;object-position:top;background:var(--hc-s2);border:2px solid var(--rc,var(--hc-l))}
.hc-p .hc-ph{line-height:52px;font-weight:800;color:var(--hc-i3)}
.hc-p b{display:block;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hc-p i{position:absolute;left:2px;top:-4px;font-style:normal;font-size:10px;font-weight:800;background:#0b0b10;border:1px solid var(--hc-l);border-radius:999px;padding:0 5px;color:var(--hc-a)}
.hc-p u{position:absolute;right:2px;top:-4px;text-decoration:none;font-size:9px;font-weight:800;background:var(--rc,#2c2c40);color:#06121a;border-radius:999px;padding:0 4px}
.r-SP{--rc:#c77dff}.r-UR{--rc:#ff6b7a}.r-SSR{--rc:#f5c542}.r-SR{--rc:#63a4ff}.r-R,.r-N{--rc:#8aa0aa}
.hc-side{display:flex;flex-direction:column;gap:8px;min-width:0;flex:1 1 220px}
.hc-row{display:flex;flex-wrap:wrap;gap:6px;align-items:flex-start}.hc-lab{font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--hc-i3);width:100%}
.hc-notes{margin:0;padding-left:18px;font-size:13px;color:var(--ink-2,#c9c9d6)}.hc-notes li{margin:2px 0}
.hc-sc{font-weight:800;color:var(--hc-a)}
.hc-lu.sm .hc-court{grid-template-columns:repeat(3,44px);gap:4px;padding:6px}.hc-lu.sm .hc-p{width:44px}.hc-lu.sm .hc-p img,.hc-lu.sm .hc-p .hc-ph{width:40px;height:40px;border-radius:9px}.hc-lu.sm .hc-p b,.hc-lu.sm .hc-p u{display:none}.hc-lu.sm .hc-ph{line-height:36px}
`;
    document.head.appendChild(s);
  }

  // ---- kleine Aufstellung aus "heads" (court mit s = Platz 1-6, wie im Spiel: vorne 4 3 2, hinten 5 6 1)
  const ROOT = location.pathname.replace(/[^/]*$/, '').replace(/\/(com|cc|peak|wiki|scan|pot|me)\/$/, '/');
  function pHtml(x, slot) {
    if (!x || !num(x.i)) return `<span class="hc-p"><span class="hc-ph">+</span>${slot ? `<i>${slot}</i>` : ''}</span>`;
    return `<span class="hc-p r-${esc(x.r || '')}" title="${esc(x.n || '')}"><img src="${ROOT}wiki/img/head/${num(x.i)}.webp" alt="" loading="lazy" onerror="this.outerHTML='<span class=&quot;hc-ph&quot;>?</span>'">${slot ? `<i>${slot}</i>` : ''}${x.r ? `<u>${esc(x.r)}</u>` : ''}<b>${esc(x.n || '')}</b></span>`;
  }
  function lineup(h, small) {
    css(); if (!h) return '';
    const by = {}, notes = (Array.isArray(h.notes) ? h.notes : []).map(txt).filter(Boolean); list(h.court).forEach(x => { if (num(x.s)) by[num(x.s)] = x; });
    const court = [4, 3, 2, 5, 6, 1].map(s => pHtml(by[s], s)).join('');
    if (small) return `<div class="hc-lu sm"><div class="hc-court">${court}</div></div>`;
    const bench = (Array.isArray(h.bench) ? h.bench : []).map(x => pHtml(x)).join('');
    return `<div class="hc-lu"><div class="hc-court">${court}</div><div class="hc-side">
      <div class="hc-row"><span class="hc-lab">Libero${h.coach && h.coach.n ? ' · Coach' : ''}</span>${pHtml(h.libero)}${h.coach && num(h.coach.i) ? `<span class="hc-p" title="${esc(h.coach.n)}"><img src="${ROOT}wiki/img/coach/${num(h.coach.i)}.webp" alt="" loading="lazy" onerror="this.outerHTML='<span class=&quot;hc-ph&quot;>C</span>'"><b>${esc(h.coach.n)}</b></span>` : ''}</div>
      ${bench ? `<div class="hc-row"><span class="hc-lab">${tx('Bank', 'Bench')}</span>${bench}</div>` : ''}
      ${txt(h.score) ? `<div><span class="hc-lab">${tx('Ergebnis im Simulator', 'Simulator result')}</span><span class="hc-sc">${esc(h.score)}</span></div>` : ''}
      ${notes.length ? `<div><span class="hc-lab">${tx('Wechsel & Einstellungen', 'Subs & settings')}</span><ul class="hc-notes">${notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul></div>` : ''}
    </div></div>`;
  }

  // ---- Kommentar-Kasten: o = {target:"v:<video>"} oder {post:"<id>", comments:[…]}; o.onCount(n) meldet die Zahl
  function comments(el, o) {
    css();
    const st = { list: o.comments ? list(o.comments) : null, me: undefined, busy: false, err: '', fail: '', draft: '' };
    const path = o.post ? 'posts/' + o.post + '/comments' : 'comments';
    const draw = () => {
      const L = st.list || [];
      el.innerHTML = `<div class="hc-box"><h3 class="hc-h">💬 ${tx('Kommentare', 'Comments')} <small>${st.list ? L.length : st.fail ? '' : '…'}</small></h3>
        ${st.fail ? `<div class="hc-fr" role="alert"><span class="hc-none">${esc(st.fail)}</span><button type="button" class="hc-btn gh" data-cagain>${tx('Noch einmal versuchen', 'Try again')}</button></div>` : ''}
        ${st.list === null ? '' : L.length ? `<ul class="hc-list">${L.map(c => `<li class="hc-c${c.hidden ? ' hid' : ''}" data-c="${esc(c.id)}">${face(c.name, c.avatar)}<div><div class="hc-m"><b>${esc(c.name)}</b><span>${ago(c.created)}</span>${c.hidden ? `<span>${tx('ausgeblendet', 'hidden')}</span>` : ''}
          <span class="hc-x">${c.can ? `<button type="button" data-cdel="${esc(c.id)}">${tx('Löschen', 'Delete')}</button>` : ''}${!c.mine && st.me ? `<button type="button" data-crep="${esc(c.id)}">${tx('Melden', 'Report')}</button>` : ''}</span></div><p class="hc-t">${text(c.body)}</p></div></li>`).join('')}</ul>` : `<p class="hc-none">${tx('Noch keine Kommentare. Schreib den ersten.', 'No comments yet. Write the first one.')}</p>`}
        ${st.me === undefined ? '' : st.me ? `<form class="hc-f"><textarea maxlength="800" placeholder="${tx('Dein Kommentar …', 'Your comment …')}" aria-label="${tx('Kommentar', 'Comment')}">${esc(st.draft)}</textarea><div class="hc-fr"><button class="hc-btn" type="submit"${st.busy ? ' disabled' : ''}>${tx('Senden', 'Send')}</button><small>${tx('als', 'as')} ${esc(st.me.name)}</small>${st.err ? `<span class="hc-err" role="alert">${esc(st.err)}</span>` : ''}</div></form>`
          : `<div class="hc-fr"><button type="button" class="hc-btn gh" data-clog>${tx('Mit Discord anmelden, um zu kommentieren', 'Log in with Discord to comment')}</button></div>`}</div>`;
      if (o.onCount && st.list) o.onCount(L.length);
    };
    el.addEventListener('input', e => { if (e.target.matches('textarea')) st.draft = e.target.value; });   // bleibt stehen, wenn der Kasten neu gezeichnet wird
    el.addEventListener('submit', async e => {
      e.preventDefault(); const ta = el.querySelector('textarea'); if (!ta || st.busy) return;
      st.draft = ta.value; if (st.draft.trim().length < 2) return;
      st.busy = true; st.err = ''; draw();
      try { const j = await post(path, o.post ? { body: st.draft } : { target: o.target, body: st.draft }); if (!list([j && j.comment]).length) throw new Error('bad'); (st.list = st.list || []).push(j.comment); st.draft = ''; }
      catch (x) { st.err = errText(x); }
      st.busy = false; draw();
    });
    el.addEventListener('click', async e => {
      const t = e.target.closest('[data-cdel],[data-crep],[data-clog],[data-cagain]'); if (!t) return;
      if (t.hasAttribute('data-clog')) return login(); if (t.hasAttribute('data-cagain')) { t.disabled = true; return load(); }
      const id = +(t.dataset.cdel || t.dataset.crep);
      if (t.dataset.cdel) {
        if (t.dataset.sure !== '1') { t.dataset.sure = '1'; t.textContent = tx('Wirklich löschen?', 'Really delete?'); return; }
        try { await del('comments/' + id); st.list = st.list.filter(c => c.id !== id); } catch (x) { st.err = errText(x); }
        draw();
      } else reportDlg('c:' + id, () => { t.textContent = tx('Gemeldet', 'Reported'); t.disabled = true; });
    });
    // Geht das Laden nicht, steht da, warum, und nicht „Noch keine Kommentare“. Ohne Dienst oder Verbindung gibt es den Kasten nicht
    async function load() {
      if (!o.target) return true;
      try { st.list = list((await get('comments?target=' + encodeURIComponent(o.target))).comments); st.fail = ''; }
      catch (x) { if (x.code === 'off' || x.code === 'offline') { el.innerHTML = ''; return false; } st.fail = errText(x); }
      draw(); return true;
    }
    (async () => {
      draw(); const pm = me();
      if (await load()) { st.me = await pm; draw(); }   // die Kommentare stehen da, auch wenn der Login-Stand auf sich warten lässt
    })();
    return { add: c => { (st.list = st.list || []).push(c); draw(); } };
  }

  // Fremde Team- und Kontodaten, bevor sie in einen Simulator gehen: nur schlichte Werte, in Texten keine Zeichen, mit denen sich HTML bauen ließe,
  // und keine Namen, die in JavaScript jedes Objekt schon kennt (constructor, toString …): damit findet man in jeder Tabelle etwas, nur keine Karte
  function safe(v, depth) {
    depth = depth || 0; if (depth > 12) return null;
    if (typeof v === 'string') { v = v.replace(/[<>"`]/g, '').slice(0, 300); return v in Object.prototype ? '' : v; }
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    if (typeof v === 'boolean' || v === null) return v;
    if (Array.isArray(v)) return v.slice(0, 5000).map(x => safe(x, depth + 1));
    if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v).slice(0, 5000)) { if (k in Object.prototype || /[<>"`]/.test(k) || k.length > 80) continue; o[k] = safe(v[k], depth + 1); } return o; }
    return null;
  }
  // ---- Übergabe an die Simulatoren: {mode:"cc"|"peak", post, sug?} -> der Simulator holt es beim Öffnen ab (cc/comtake.js, peak/comtake.js). Im sessionStorage,
  // das nur dieser Tab sieht: sonst nahm es ein anderer Tab, in dem der Simulator schon offen war (24.12.2026). Aus dem localStorage (wanted, Tabs von vor diesem
  // Tag schreiben noch dorthin) zählt es nur beim Laden
  const WANT = 'hfh:com:want', ss = { get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }, del(k) { try { sessionStorage.removeItem(k); } catch (e) {} } };
  function open(mode, postId, sugId) {
    ss.set(WANT, JSON.stringify({ mode, post: postId, sug: sugId || 0, t: Date.now() }));
    const h = '#' + (mode === 'peak' ? 'peak' : 'cc') + '/lineup';
    try { if (window.top !== window) { window.top.location.hash = h; return; } } catch (e) {}
    location.href = '/' + h;
  }
  const wanted = () => ss.get(WANT) || ls.get(WANT), drop = () => { ss.del(WANT); ls.del(WANT); };
  // Der Wunsch, der gerade geöffnet wird. Kommt er nicht mehr an, weil die Seite vorher neu lädt (Sprache gewechselt, Konto abgeglichen) oder keine Verbindung
  // hat, liegt er wieder da und das nächste Laden holt ihn. Ein neuerer geht vor. Wie in cc/sharetake.js.
  let busy = null;
  const keep = () => { if (busy && !wanted()) ss.set(WANT, busy); };
  addEventListener('pagehide', keep);
  // { post, sug, done, later }: done() am Ende, mit einem Fehler gibt es den Text dazu zurück. later = er liegt danach wieder da
  function takeWant(mode) {
    const v = wanted(); let w = null; try { w = JSON.parse(v || 'null'); } catch (e) {}
    if (!w || w.mode !== mode) return null;
    drop(); if (!(Date.now() - (+w.t || 0) < 5 * 60e3) || !/^[a-z2-9]{8}$/.test(w.post || '')) return null;
    busy = v; return { post: w.post, sug: Math.trunc(+w.sug) || 0, later: false, done(e) {
      this.later = !!e && !e.limit && (e.code === 'offline' || e.status >= 500);
      if (this.later) keep(); else if (wanted() === v) drop();
      busy = null; return e ? errText(e) + (this.later ? ' ' + tx('Lade die Seite gleich neu, dann kommt er.', 'Reload the page in a moment to get it.') : '') : '';
    } };
  }
  const goFeed = id => { const h = '#com/feed' + (id ? '/' + id : ''); try { if (window.top !== window) { if (id) ss.set('hfh:com:open', id + '|' + Date.now()); window.top.location.hash = h; return; } } catch (e) {} location.href = '/' + h; };


  // ---- Bausteine für die Simulatoren (cc/comtake.js, peak/comtake.js): Fenster „Teilen & Hilfe“, „Vorschlag senden“, Leiste über dem Spielfeld
  function uiCss() {
    if (document.getElementById('hfhcom-ui')) return;
    const s = document.createElement('style'); s.id = 'hfhcom-ui';
    s.textContent = `
.com-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin:0 0 8px;padding:10px 14px;border-radius:14px;border:1px solid #f5c542;background:linear-gradient(90deg,rgba(245,197,66,.20),rgba(245,197,66,.06));color:#fff;font:14px/1.4 "Libre Franklin",Arial,system-ui,sans-serif;text-align:left}
.com-bar b{font-size:15px}.com-bar .cb-t{flex:1 1 260px;min-width:0}.com-bar .cb-t small{display:block;color:#e3e3eb;font-size:13px}
.com-bar button{border:1px solid rgba(255,255,255,.35);background:rgba(13,13,18,.55);color:#fff;font:inherit;font-weight:700;border-radius:999px;padding:6px 14px;cursor:pointer}
.com-bar button.pri{background:#f5c542;border-color:#f5c542;color:#1a1300}.com-bar button:hover{filter:brightness(1.12)}
.com-ov{position:fixed;inset:0;z-index:1200;background:rgba(6,6,9,.72);display:flex;align-items:center;justify-content:center;padding:14px}
.com-dlg{width:min(560px,100%);max-height:calc(100vh - 28px);overflow:auto;background:#1b1b26;border:1px solid #2c2c40;border-radius:18px;padding:18px 20px;color:#fff;font:15px/1.45 "Libre Franklin",Arial,system-ui,sans-serif;box-shadow:0 20px 60px rgba(0,0,0,.5);text-align:left}
.com-dlg h2{margin:0 0 4px;font-size:20px}.com-dlg p{margin:0 0 12px;color:#c9c9d6;font-size:14px}
.com-dlg label{display:block;font-size:13px;font-weight:700;color:#a0a0b2;margin:10px 0 4px}
.com-dlg input[type=text],.com-dlg textarea,.com-dlg select{width:100%;box-sizing:border-box;background:#0d0d12;border:1px solid #2c2c40;border-radius:12px;padding:9px 12px;color:#fff;font:inherit;outline:none}
.com-dlg textarea{min-height:92px;resize:vertical}.com-dlg input:focus,.com-dlg textarea:focus{border-color:#63d4e2}
.com-dlg a{color:#63d4e2}
.com-kind{display:grid;grid-template-columns:1fr 1fr;gap:8px}.com-kind button{text-align:left;border:1px solid #2c2c40;background:#0d0d12;color:#fff;border-radius:12px;padding:10px 12px;cursor:pointer;font:inherit}
.com-kind button b{display:block}.com-kind button small{color:#a0a0b2}.com-kind button[aria-checked=true]{border-color:#63d4e2;background:rgba(99,212,226,.14)}
.com-chk{display:flex!important;gap:10px;align-items:flex-start;margin:12px 0 0!important;font-size:14px!important;color:#c9c9d6!important;font-weight:400!important}.com-chk input{margin-top:3px;width:18px;height:18px;flex:none}
.com-act{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:16px}.com-act .sp{flex:1}
.com-act button{border:1px solid #63d4e2;background:#63d4e2;color:#062026;font:inherit;font-weight:800;border-radius:999px;padding:8px 18px;cursor:pointer}.com-act button.gh{background:transparent;color:#63d4e2}.com-act button[disabled]{opacity:.5}
.com-err{color:#ff8f9a;font-size:13px}
.com-b{display:inline-flex;align-items:center;gap:.5em;padding:.45em .95em;border:0;border-radius:99px;background:rgba(245,197,66,.92);color:#1a1300;font:700 max(11px,1.05cqw) sans-serif;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.35)}
.com-w{position:absolute;z-index:6;bottom:1.4cqw;left:11cqw;display:flex;gap:.5em}
@media (max-width:700px){.com-w{left:auto;right:11cqw;bottom:.3cqw}.com-b{padding:.35em .7em;font-size:12px}}
@media (max-width:560px){.com-kind{grid-template-columns:1fr}}`;
    document.head.appendChild(s);
  }
  function dialog(html, bind) {
    uiCss(); const ov = document.createElement('div'); ov.className = 'com-ov'; ov.setAttribute('data-noi18n', '');
    ov.innerHTML = `<div class="com-dlg" role="dialog" aria-modal="true">${html}</div>`;
    const close = () => { ov.remove(); document.removeEventListener('keydown', key); };
    const key = e => { if (e.key === 'Escape') close(); };
    ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('[data-x]')) close(); });
    document.addEventListener('keydown', key); document.body.appendChild(ov);
    bind(ov.firstChild, close); const f = ov.querySelector('input[type=text],textarea,button'); if (f) f.focus();
    return close;
  }
  // Melden mit Grund (17.12.2026, Seite /legal/#report). done() läuft nach dem Senden (Knopf auf „Gemeldet“ stellen).
  const REASONS = [['spam', 'Spam oder Werbung', 'Spam or advertising'], ['abuse', 'Beleidigung, Hass oder Belästigung', 'Insults, hate or harassment'],
    ['copyright', 'Urheberrecht verletzt', 'Copyright infringement'], ['personal', 'Persönliche Daten von jemandem', 'Someone\'s personal data'],
    ['illegal', 'Sonst rechtswidrig', 'Otherwise illegal'], ['other', 'Anderes', 'Other']];
  function reportDlg(target, done) {
    let busy = false;
    dialog(`<h2>🚩 ${tx('Beitrag melden', 'Report this')}</h2>
      <p>${tx('Emder sieht jede Meldung. Ab 3 Meldungen wird der Beitrag ausgeblendet, bis Emder entschieden hat. Wer gemeldet hat, wird niemandem gezeigt, auch Emder sieht nur Grund und Text.', 'Emder sees every report. After 3 reports the post is hidden until Emder decides. Nobody is shown who reported it, Emder only sees the reason and your text.')}</p>
      <label for="comRr">${tx('Grund', 'Reason')}</label><select id="comRr">${REASONS.map(r => `<option value="${r[0]}">${esc(tx(r[1], r[2]))}</option>`).join('')}</select>
      <label for="comRn">${tx('Was genau ist das Problem? (optional)', 'What exactly is the problem? (optional)')}</label><textarea id="comRn" maxlength="500" placeholder="${esc(tx('z. B. Das Bild ist von meiner Seite kopiert: <Link>', 'e.g. The image was copied from my site: <link>'))}"></textarea>
      <p class="com-err" aria-live="polite"></p>
      <div class="com-act"><button type="button" data-send>${tx('Melden', 'Report')}</button><button type="button" class="gh" data-x>${tx('Abbrechen', 'Cancel')}</button></div>
      <p><small><a href="/legal/#report" target="_blank" rel="noopener">${tx('Regeln und andere Wege zu melden', 'Rules and other ways to report')}</a></small></p>`, (d, close) => {
      d.querySelector('[data-send]').addEventListener('click', async () => {
        if (busy) return; busy = true;
        try { await post('report', { target, reason: d.querySelector('#comRr').value, note: d.querySelector('#comRn').value }); close(); if (done) done(); }
        catch (x) { d.querySelector('.com-err').textContent = errText(x); busy = false; }
      });
    });
  }
  // o = {mode:"cc"|"peak", name, build: async withSnap => ({ver, heads, team, snap})}
  async function shareDlg(o) {
    const u = await me(true);
    if (!u) return dialog(`<h2>🤝 ${tx('Teilen & Hilfe holen', 'Share & get help')}</h2><p>${tx('Dafür brauchst du ein Hub-Konto (Login mit Discord). So sehen andere, von wem das Team ist, und du bekommst Antworten.', 'You need a Hub account for this (log in with Discord). That way others see who the team is from and you get replies.')}</p>
      <div class="com-act"><button type="button" data-log>${tx('Mit Discord anmelden', 'Log in with Discord')}</button><button type="button" class="gh" data-x>${tx('Abbrechen', 'Cancel')}</button></div>`, (d, close) => d.querySelector('[data-log]').addEventListener('click', () => { close(); login(); }));
    let kind = 'help', busy = false; const peak = o.mode === 'peak';
    dialog(`<h2>🤝 ${tx('Teilen & Hilfe holen', 'Share & get help')}</h2>
      <p>${tx('Dein Team „', 'Your team “')}${esc(o.name)}${tx(`“ kommt in die Community (${peak ? 'Peak' : 'Club Contest'}). Andere können es im Simulator öffnen.`, `” goes to the community (${peak ? 'Peak' : 'Club Contest'}). Others can open it in the simulator.`)}</p>
      <div class="com-kind" role="radiogroup"><button type="button" role="radio" data-k="help" aria-checked="true"><b>🙋 ${tx('Um Hilfe fragen', 'Ask for help')}</b><small>${tx('Andere bauen dein Team um und schicken dir ihren Vorschlag.', 'Others rework your team and send you their suggestion.')}</small></button>
        <button type="button" role="radio" data-k="team" aria-checked="false"><b>📣 ${tx('Team zeigen', 'Show my team')}</b><small>${tx('Einfach teilen, andere können kommentieren.', 'Just share it, others can comment.')}</small></button></div>
      <label for="comT">${tx('Titel', 'Title')}</label><input type="text" id="comT" maxlength="80" value="${esc(o.name)}">
      <label for="comB">${tx('Worum geht es? (optional)', 'What is it about? (optional)')}</label><textarea id="comB" maxlength="1500" placeholder="${peak ? tx('z. B. Ich verliere in Peak oft gegen Block-Teams. Was kann ich mit meinen Karten besser machen?', 'e.g. I often lose to block teams in Peak. What can I do better with my cards?') : tx('z. B. Ich komme in CC nicht über 250M. Was kann ich mit meinen Karten besser machen?', 'e.g. I am stuck below 250M in CC. What can I do better with my cards?')}"></textarea>
      <label class="com-chk"><input type="checkbox" id="comS" checked><span>${tx('Mein ganzes Konto mitschicken: alle Karten mit Level, Potentials, Memories, Coaches und Cheers. Nur so können Helfer auch andere Spieler aus deinem Inventar einsetzen.', 'Include my whole account: all cards with level, potentials, memories, coaches and cheers. Only then can helpers also use other players from your inventory.')}</span></label>
      <div class="com-act"><button type="button" data-go>${tx('Veröffentlichen', 'Post')}</button><button type="button" class="gh" data-x>${tx('Abbrechen', 'Cancel')}</button><span class="sp"></span><span class="com-err" role="alert"></span></div>`, (d, close) => {
      d.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => { kind = b.dataset.k; d.querySelectorAll('[data-k]').forEach(x => x.setAttribute('aria-checked', String(x === b))); d.querySelector('#comS').checked = kind === 'help'; }));
      d.querySelector('[data-go]').addEventListener('click', async e => {
        if (busy) return; const er = d.querySelector('.com-err'), title = d.querySelector('#comT').value.trim();
        if (title.length < 3) { er.textContent = errText({ code: 'title' }); return; }
        busy = true; e.target.disabled = true; er.textContent = '';
        try {
          const b = await o.build(d.querySelector('#comS').checked);
          const body = { kind, mode: o.mode, ver: b.ver, title, body: d.querySelector('#comB').value, heads: b.heads, team: b.team };
          if (b.snap) { const z = await gz(b.snap); if (z) body.snap = z; }
          const j = await post('posts', body);
          d.innerHTML = `<h2>✅ ${tx('Veröffentlicht', 'Posted')}</h2><p>${kind === 'help' ? tx('Sobald jemand einen Vorschlag schickt, siehst du oben in der Leiste ein 🤝 mit Zahl. Ein Klick zeigt dir den Vorschlag.', 'As soon as someone sends a suggestion you see a 🤝 with a number in the top bar. One click shows you the suggestion.') : tx('Dein Team steht jetzt in der Community.', 'Your team is now in the community.')}</p>
            <div class="com-act"><button type="button" data-see>${tx('Beitrag ansehen', 'View post')}</button><button type="button" class="gh" data-x>${tx('Schließen', 'Close')}</button></div>`;
          d.querySelector('[data-see]').addEventListener('click', () => { close(); goFeed(j.id); });
        } catch (x) { er.textContent = errText(x); busy = false; e.target.disabled = false; }
      });
    });
  }
  // com = {post, title, from}; build: () => ({heads, team})
  function sugDlg(com, build) {
    let busy = false;
    dialog(`<h2>💡 ${tx('Vorschlag senden', 'Send suggestion')}</h2><p>${tx('Dein Umbau von „', 'Your version of “')}${esc(com.title)}${tx('“ geht an ', '” goes to ')}<b>${esc(com.from)}</b>${tx(': Aufstellung, Wechsel, Libero, Coach und die Karten so, wie sie jetzt hier stehen.', ': lineup, subs, libero, coach and the cards exactly as they are here now.')}</p>
      <label for="comB">${tx('Was hast du geändert und warum? (optional)', 'What did you change and why? (optional)')}</label><textarea id="comB" maxlength="800"></textarea>
      <div class="com-act"><button type="button" data-go>${tx('Senden', 'Send')}</button><button type="button" class="gh" data-x>${tx('Abbrechen', 'Cancel')}</button><span class="sp"></span><span class="com-err" role="alert"></span></div>`, (d, close) => {
      d.querySelector('[data-go]').addEventListener('click', async e => {
        if (busy) return; busy = true; e.target.disabled = true; const er = d.querySelector('.com-err'); er.textContent = '';
        try {
          if (!(await me(true))) { close(); return login(); }
          const b = build();
          await post('posts/' + com.post + '/sugs', { body: d.querySelector('#comB').value, heads: b.heads, team: b.team });
          d.innerHTML = `<h2>✅ ${tx('Gesendet', 'Sent')}</h2><p>${esc(com.from)} ${tx('sieht deinen Vorschlag sofort und kann ihn im Simulator öffnen.', 'sees your suggestion right away and can open it in the simulator.')}</p><div class="com-act"><button type="button" data-x>${tx('Schließen', 'Close')}</button></div>`;
        } catch (x) { er.textContent = errText(x); busy = false; e.target.disabled = false; }
      });
    });
  }
  // Leiste, solange ein Beitrag oder Vorschlag im Simulator offen ist. com = {post, sug, title, from, by, own, full}; on = {sug, copy, leave}
  function bar(host, com, on, copyLabel) {
    if (!host) return; const old = host.querySelector(':scope > .com-bar');
    if (!com) { if (old) old.remove(); return; }
    const key = com.post + '|' + com.sug + '|' + de(); if (old && old.dataset.k === key) return;
    uiCss(); const el = old || document.createElement('div'); el.className = 'com-bar'; el.setAttribute('data-noi18n', ''); el.dataset.k = key;
    // Team aus der Teamsuche auf „Für dich“ (me/finder.js): kein Beitrag, darum nur übernehmen oder schließen
    if (com.finder) el.innerHTML = `<span class="cb-t"><b>🔍 ${esc(com.title)}</b><small>${com.finder === 'def' ? tx('Deine Abwehr aus der Teamsuche. Auf dieser Seite greift dein Team an. Wie oft es hält, steht auf „Für dich“.', 'Your defense from the team search. On this page your team attacks. How often it holds is shown on “For you”.') : tx('Dein Angriff aus der Teamsuche. Dein eigenes Peak-Team bleibt, wie es war.', 'Your attack from the team search. Your own Peak team stays as it was.')}</small></span>
         <button type="button" class="pri" data-cb="copy">${esc(copyLabel || tx('In meinen Account kopieren', 'Copy to my account'))}</button><button type="button" data-cb="x">${tx('Schließen', 'Close')}</button>`;
    else el.innerHTML = com.sug
      ? `<span class="cb-t"><b>💡 ${tx('Vorschlag von', 'Suggestion from')} ${esc(com.by)}</b><small>${tx('zu „', 'for “')}${esc(com.title)}${tx('“. Simuliere ihn und vergleiche mit deinem Team.', '”. Simulate it and compare with your team.')}</small></span>
         ${com.own ? `<button type="button" class="pri" data-cb="copy">${esc(copyLabel || tx('In meinen Account kopieren', 'Copy to my account'))}</button>` : ''}<button type="button" data-cb="post">${tx('Zum Beitrag', 'Open post')}</button><button type="button" data-cb="x">${tx('Schließen', 'Close')}</button>`
      : `<span class="cb-t"><b>🤝 ${com.own ? tx('Dein Beitrag', 'Your post') : tx('Team von', 'Team from') + ' ' + esc(com.from)}: ${esc(com.title)}</b><small>${com.own ? tx('So sehen es die anderen.', 'This is how others see it.') : com.full ? tx('Du siehst das ganze Konto. Bau um, was du willst (auch Wechsel und Libero), und schick deinen Vorschlag.', 'You see the whole account. Change whatever you like (subs and libero too) and send your suggestion.') : tx('Nur das Team wurde geteilt. Bau es um und schick deinen Vorschlag.', 'Only the team was shared. Rework it and send your suggestion.')}</small></span>
         ${com.own ? '' : `<button type="button" class="pri" data-cb="sug">💡 ${tx('Vorschlag senden', 'Send suggestion')}</button>`}<button type="button" data-cb="post">${tx('Zum Beitrag', 'Open post')}</button><button type="button" data-cb="x">${tx('Schließen', 'Close')}</button>`;
    if (!old) {
      el.addEventListener('click', e => { const b = e.target.closest('[data-cb]'); if (!b) return; const k = b.dataset.cb; if (k === 'post') goFeed(el.dataset.k.split('|')[0]); else if (k === 'sug') on.sug(); else if (k === 'copy') on.copy(b); else on.leave(); });
      host.insertBefore(el, host.firstChild);
    }
  }
  // Knopf „🤝 Teilen & Hilfe“ (in eine vorhandene Knopfreihe oder als eigene Reihe unten links im Spielfeld)
  function shareBtn(stage, row, fn) {
    if (!stage && !row) return; uiCss();
    let w = row || stage.querySelector(':scope > .com-w'); if (!w) { w = document.createElement('div'); w.className = 'com-w'; w.setAttribute('data-noi18n', ''); stage.appendChild(w); }
    if (w.querySelector('.com-b')) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = (row ? 'tshot-b ' : '') + 'com-b'; b.setAttribute('data-noi18n', '');
    const t = tx('Team teilen oder um Hilfe fragen', 'Share the team or ask for help');
    b.innerHTML = `<span aria-hidden="true">🤝</span><span>${tx('Teilen & Hilfe', 'Share & get help')}</span>`; b.title = t; b.setAttribute('aria-label', t); b.setAttribute('aria-haspopup', 'dialog');
    b.addEventListener('click', e => { e.stopPropagation(); fn(); }); w.appendChild(b);
  }
  const shortName = n => { n = String(n || ''); const m = /^(.*?)\s*(\(.*\))?$/.exec(n) || [0, n, '']; const w = m[1].trim().split(/\s+/); const s = w.length > 1 ? w[w.length - 1] : w[0]; return (s.charAt(0) + s.slice(1).toLowerCase() + (m[2] ? ' ' + m[2] : '')).slice(0, 40); };
  // Übersicht fürs Anzeigen aus einem Team (CC und Peak haben denselben Aufbau): ch(id) -> {id, name, pos, rarity}, coach(id) -> {id, name}
  function headsOf(T, name, ch, coach, score) {
    const pl = (p, s) => { const c = p && p.id ? ch(+p.id) : null; return c ? { i: c.id, n: shortName(c.name), p: c.pos, r: c.rarity, s: s || 0 } : null; };
    const nm = id => { const c = ch(+id); return c ? shortName(c.name) : '?'; };
    const notes = [], subs = (T.subs || []).filter(x => x && x.out && x.in).slice().sort((a, b) => (+a.afterRally || 1) - (+b.afterRally || 1));
    if (!subs.length) notes.push('No subs set');
    subs.forEach(x => notes.push(`After rally ${+x.afterRally || 1}: ${nm(x.in)} for ${nm(x.out)}`));
    if (T.serveSub && T.serveSub.out && T.serveSub.in) notes.push(`Serve sub: ${nm(T.serveSub.in)} for ${nm(T.serveSub.out)}`);
    if (T.libero && T.libero.id) notes.push('Libero for: ' + (T.liberoFor && T.liberoFor !== 'off' ? T.liberoFor : 'off'));
    if (T.autoSwitch) notes.push('Auto switch: on');
    const co = T.coach && T.coach.id ? coach(+T.coach.id) : null;
    return { court: [1, 2, 3, 4, 5, 6].map(s => pl(T.slots && T.slots[s], s)).filter(Boolean), libero: pl(T.libero), bench: (T.bench || []).map(p => pl(p)).filter(Boolean),
      coach: co ? { i: co.id, n: shortName(co.name) } : null, notes, score: score || '', name: String(name || '').slice(0, 40) };
  }

  window.HFHCom = { de, tx, txt, num, esc, list, text, ago, face, avatar, get, post, del, errText, me, login, gz, snap, css, lineup, comments, open, takeWant, wanted, goFeed, WANT, safe, dialog, reportDlg, shareDlg, sugDlg, bar, shareBtn, headsOf, shortName, uiCss, get on() { return on; } };
})();
