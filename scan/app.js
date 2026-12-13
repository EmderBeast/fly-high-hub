// Team-Scanner + Meine Karten (13.12.2026). Seite im Hub-Tab "Team-Scanner" (scan/).
// Übergabe an den CC-Simulator über localStorage (gleiche Herkunft):
//   "hfh:scan:handoff" = {v:1, t, name, run, team:{slots:{1..6:id}, libero:id|null}}  -> cc/scantake.js legt einen Team-Tab an
//   "hfh:own"          = {v:1, t, chars:[id,...]}                                       -> cc/scantake.js setzt "Mein Account"
(function () {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const ls = {get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }};

  // ---------------------------------------------------------------- Sprache (gemeinsamer Schlüssel des Hubs)
  const lang = () => { let l = null; try { l = localStorage.getItem('hfh:lang'); } catch (e) {} if (l === 'de' || l === 'en') return l; return /^de/i.test(navigator.language || '') ? 'de' : 'en'; };
  const EN = {
    brand: 'Team Scanner', brandSub: 'Photo in, team out', navTeam: 'Scan a team', navAcc: 'My cards', privacy: 'Everything happens in your browser. Your picture is not uploaded.',
    h1: 'Team Scanner', lead: 'Upload a screenshot of your lineup. The scanner finds all 7 cards, you check them, and the CC simulator plays your team and shows what makes it better.',
    dropTitle: 'Drop a screenshot here, paste it (Ctrl+V) or tap', dropHint: 'Works with: Team Lineup in the game, the Match Guess lineup, the hub\'s CC simulator. Phone and PC.',
    tryEx: 'No picture at hand? Try an example:', exGame: 'Game (Match Guess)', exCC: 'CC simulator',
    found: 'Lineup found', checkHint: 'A card is wrong? Tap it and pick the right one. Cards marked yellow are unsure.',
    goCC: 'Check and improve in the CC simulator', optRun: 'Start the simulation and the improvement search right away', optOwn: 'Add these cards to "My cards"', again: 'Another picture',
    ccNote: 'The team arrives in the simulator as a new team tab. Cards you already set up there (levels, memory, potentials) are used; all others start at level 80 with the standard skills.',
    howT: 'How it works', how1: 'The scanner looks for the 3 + 4 cards of the lineup (top: positions 1, 6, 5; bottom: libero, 2, 3, 4).', how2: 'Each card is compared with the pictures of every card from the game files, variants like Halloween or Winter Sports included.', how3: 'The CC simulator plays your team 2000 times and tries swaps, libero, positions, memories and potentials. Every suggestion shows how many percent it adds.',
    accH1: 'My cards', accLead: 'Mark the cards you own in the game. The CC simulator (AI Coach, improvements, characters from your roster) then only uses your cards.',
    ownOf: 'of 167 cards', accToCC: 'Send to the CC simulator', accFromCC: 'Load from the CC simulator', accScan: 'Add cards from a screenshot', accClear: 'Unselect all', onlyMine: 'only mine', search: 'Search a name …',
    nextT: 'What you can do with your cards', t1: 'Your best team', t1d: 'AI Coach in the CC simulator: tries every change with your cards.', t2: 'Find improvements', t2d: 'Below the simulation result: which of your cards lifts your team most.', t3: 'Is a banner worth it?', t3d: 'The wiki shows the banners; the list below shows which strong cards you are missing.',
    pickT: 'Pick a card', pickEmpty: 'Slot is empty',
    pos: p => p === 'L' ? 'Libero' : 'Pos ' + p, empty: 'empty', unsure: 'unsure', sure: 'sure', change: 'change',
    loadingData: 'Loading card pictures …', reading: 'Reading picture …', scanning: 'Finding cards …', notFound: 'No lineup found. Use a screenshot of the Team Lineup screen (all 7 cards visible).',
    modeGame: 'Game screenshot', modeCC: 'CC simulator screenshot', sureOf: (a, b) => `${a} of ${b} cards recognised with certainty`,
    sent: 'Team sent. The CC simulator opens …', sentAlone: 'Team saved. Open the CC simulator: ', ccLink: 'CC simulator',
    missing: 'Strongest cards you are missing', missingHint: 'From the CC simulator\'s tier list (value = more score than the best free N/R card on its best slot). Global cards only.', missingJP: 'also JP-only cards',
    ownSaved: n => `${n} cards saved.`, ccLoaded: n => `${n} cards loaded from the CC simulator ("My account").`, ccNone: 'The CC simulator has no account data in this browser yet.', toCC: n => `${n} cards are now "owned" in the CC simulator profile "My account".`,
    bulkAll: 'select all shown', bulkNone: 'unselect all shown', noRes: 'No card found.', scanAdd: n => `${n} cards from the screenshot added.`, err: 'Something went wrong: '
  };
  const DE = {
    pos: p => p === 'L' ? 'Libero' : 'Pos ' + p, empty: 'leer', unsure: 'unsicher', sure: 'sicher', change: 'ändern',
    loadingData: 'Kartenbilder werden geladen …', reading: 'Bild wird gelesen …', scanning: 'Karten werden gesucht …', notFound: 'Keine Aufstellung gefunden. Nimm einen Screenshot vom Team-Lineup-Bildschirm (alle 7 Karten sichtbar).',
    modeGame: 'Screenshot aus dem Spiel', modeCC: 'Screenshot aus dem CC-Simulator', sureOf: (a, b) => `${a} von ${b} Karten sicher erkannt`,
    sent: 'Team übergeben. Der CC-Simulator öffnet sich …', sentAlone: 'Team gespeichert. Öffne den CC-Simulator: ', ccLink: 'CC-Simulator',
    missing: 'Die stärksten Karten, die dir fehlen', missingHint: 'Aus der Tierlist des CC-Simulators (Wert = mehr Score als die beste freie N/R-Karte auf ihrem besten Platz). Nur Karten, die es in Global gibt.', missingJP: 'auch JP-Karten',
    ownSaved: n => `${n} Karten gespeichert.`, ccLoaded: n => `${n} Karten aus dem CC-Simulator („Mein Account“) geladen.`, ccNone: 'Der CC-Simulator hat in diesem Browser noch keine Konto-Daten.', toCC: n => `${n} Karten zählen jetzt im CC-Simulator-Profil „Mein Account“ als deine.`,
    bulkAll: 'alle gezeigten wählen', bulkNone: 'alle gezeigten abwählen', noRes: 'Keine Karte gefunden.', scanAdd: n => `${n} Karten aus dem Screenshot hinzugefügt.`, err: 'Etwas ist schiefgelaufen: ', search: 'Name suchen …'
  };
  const L = () => lang() === 'de' ? DE : EN;
  const tx = k => { const l = L(); return l[k] !== undefined ? l[k] : (EN[k] !== undefined ? EN[k] : null); };
  const DE_STATIC = {};   // deutsche Texte stehen im HTML; beim Wechsel zurück auf DE hieraus
  function applyLang() {
    const de = lang() === 'de'; document.documentElement.lang = de ? 'de' : 'en';
    $$('[data-t]').forEach(el => { const k = el.dataset.t; if (!(k in DE_STATIC)) DE_STATIC[k] = el.textContent; el.textContent = de ? DE_STATIC[k] : (EN[k] || DE_STATIC[k]); });
    $$('[data-tp]').forEach(el => { el.placeholder = tx(el.dataset.tp); el.setAttribute('aria-label', tx(el.dataset.tp)); });
    if (S.res) renderResult(); renderAcc();
  }

  // ---------------------------------------------------------------- Daten
  const S = {meta: null, byId: {}, tier: null, worker: null, ready: null, res: null, img: null, seq: 0, own: new Set((ls.get('hfh:own', {}).chars || []).map(Number))};
  const imgUrl = id => 'img/' + id + '.webp';
  const short = n => String(n || '').replace(/\s*\(.*$/, '').split(' ').slice(-1)[0];
  const variant = n => { const m = /\(([^()]*)\)\s*$/.exec(n || ''); return m ? m[1] : ''; };
  const nice = n => { const v = variant(n); return (short(n).charAt(0) + short(n).slice(1).toLowerCase()) + (v ? ' · ' + v : ''); };
  const RCOL = {SP: '#b86bff', UR: '#ff6a3d', SSR: '#e3a21a', SR: '#9fadbd', R: '#3c78c8', N: '#7d838c'};

  function loadImg(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Bild ' + src)); i.src = src; }); }
  function pixels(im, maxW) {
    const f = maxW && im.naturalWidth > maxW ? maxW / im.naturalWidth : 1, w = Math.round(im.naturalWidth * f), h = Math.round(im.naturalHeight * f);
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(im, 0, 0, w, h);
    return {w, h, data: g.getImageData(0, 0, w, h).data, canvas: c};
  }
  async function loadMeta() {
    if (S.meta) return;
    const [m, t] = await Promise.all([fetch('data/cards.json').then(r => r.json()), fetch('data/tier.json').then(r => r.json()).catch(() => null)]);
    S.meta = m; S.tier = t; m.cards.forEach(c => { S.byId[c.id] = c; });
  }
  function engineReady() {
    if (S.ready) return S.ready;
    S.ready = (async () => {
      await loadMeta();
      const [tmpl, ag, ac] = await Promise.all([fetch('data/tmpl.json').then(r => r.json()), loadImg('data/refs-game.webp'), loadImg('data/refs-cc.webp')]);
      const g = pixels(ag), c = pixels(ac);
      const atlas = {game: {w: g.w, h: g.h, data: g.data}, cc: {w: c.w, h: c.h, data: c.data}};
      if (window.Worker) {
        try {
          const w = new Worker('worker.js?v=1');
          await new Promise((res, rej) => { w.onmessage = e => { if (e.data.type === 'ready') res(); else if (e.data.type === 'error') rej(new Error(e.data.msg)); }; w.onerror = e => rej(new Error(e.message || 'Worker')); w.postMessage({type: 'init', meta: S.meta, tmpl, atlas}); });
          S.worker = w; return;
        } catch (e) { S.worker = null; }
      }
      // ohne Worker: im Hauptfenster rechnen
      S.local = {tmpl, R: {game: HFHScan.makeRefs(atlas.game, S.meta, 'game'), cc: HFHScan.makeRefs(atlas.cc, S.meta, 'cc')}};
    })();
    S.ready.catch(() => { S.ready = null; });
    return S.ready;
  }
  function runScan(img, allow) {
    if (S.worker) return new Promise((res, rej) => {
      const id = ++S.seq;
      S.worker.onmessage = e => { const m = e.data; if (m.id !== id) return; if (m.type === 'prog') prog(0.15 + 0.85 * m.f, tx('scanning')); else if (m.type === 'done') res(m.res); else if (m.type === 'error') rej(new Error(m.msg)); };
      S.worker.postMessage({type: 'scan', id, img: {w: img.w, h: img.h, data: img.data}, allow: allow || null});
    });
    return new Promise(res => setTimeout(() => res(HFHScan.scan(img, S.local.R, S.local.tmpl, {allow: allow ? new Set(allow) : null})), 30));
  }

  // ---------------------------------------------------------------- Oberfläche: Seiten
  function showPage(p) {
    if (!['team', 'account'].includes(p)) p = 'team';
    $$('.page').forEach(s => { s.hidden = s.id !== 'pg-' + p; });
    $$('.snav [data-tab]').forEach(b => { if (b.dataset.tab === p) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    if (location.hash.slice(1) !== p) history.replaceState(null, '', '#' + p);
    if (p === 'account') { loadMeta().then(renderAcc); }
    window.scrollTo(0, 0);
  }
  $$('.snav [data-tab]').forEach(b => b.addEventListener('click', () => showPage(b.dataset.tab)));
  addEventListener('hashchange', () => showPage(location.hash.slice(1)));

  // ---------------------------------------------------------------- Scannen
  const prog = (f, lab) => { $('#prog').hidden = false; $('#progBar').style.width = Math.round(f * 100) + '%'; $('#progLab').textContent = lab || ''; };
  const say = (t, bad, el) => { const m = el || $('#msg'); m.hidden = !t; m.className = 'msg' + (bad ? ' bad' : ''); m.textContent = t || ''; };
  async function handleFile(blob, purpose) {
    if (!blob || !/^image\//.test(blob.type || 'image/')) return;
    say(''); $('#result').hidden = purpose !== 'acc' ? true : $('#result').hidden;
    try {
      prog(0.02, tx('loadingData'));
      await engineReady();
      prog(0.1, tx('reading'));
      const url = URL.createObjectURL(blob), im = await loadImg(url); URL.revokeObjectURL(url);
      const px = pixels(im, 1800);
      prog(0.15, tx('scanning'));
      const res = await runScan(px);
      $('#prog').hidden = true;
      if (!res || res.meanE > 85) { say(tx('notFound'), true, purpose === 'acc' ? $('#accMsg') : null); return; }
      if (purpose === 'acc') {
        let n = 0; res.slots.forEach(s => { if (!s.empty && s.cands[0] && s.cands[0].e < 80 && !S.own.has(s.cands[0].id)) { S.own.add(s.cands[0].id); n++; } });
        saveOwn(); renderAcc(); say(tx('scanAdd')(n), false, $('#accMsg')); return;
      }
      S.img = px; S.res = res;
      res.slots.forEach(s => { s.id = s.empty ? null : s.cands[0].id; });
      renderResult();
      $('#result').hidden = false; $('#result').scrollIntoView({behavior: 'smooth', block: 'start'});
    } catch (e) { $('#prog').hidden = true; say(tx('err') + (e && e.message || e), true); }
  }
  const drop = $('#drop'), file = $('#file');
  drop.addEventListener('click', () => { file.dataset.purpose = 'team'; file.click(); });
  drop.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); file.dataset.purpose = 'team'; file.click(); } });
  file.addEventListener('change', () => { const f = file.files && file.files[0]; const p = file.dataset.purpose; file.value = ''; if (f) handleFile(f, p); });
  ['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', e => { const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (f) handleFile(f, 'team'); });
  document.addEventListener('paste', e => {
    const it = [...((e.clipboardData && e.clipboardData.items) || [])].find(i => /^image\//.test(i.type)); if (!it) return;
    e.preventDefault(); const onAcc = !$('#pg-account').hidden; handleFile(it.getAsFile(), onAcc ? 'acc' : 'team');
  });
  $$('[data-ex]').forEach(b => b.addEventListener('click', async () => { try { const r = await fetch('ex/' + b.dataset.ex + '.webp'); handleFile(await r.blob(), 'team'); } catch (e) { say(tx('err') + e.message, true); } }));
  $('#again').addEventListener('click', () => { $('#result').hidden = true; S.res = null; drop.scrollIntoView({behavior: 'smooth'}); drop.focus(); });

  // Ergebnis: Bild mit Rahmen + Liste der 7 Plätze
  function renderResult() {
    const r = S.res, im = S.img; if (!r || !im) return;
    const cv = $('#shot'), g = cv.getContext('2d'); cv.width = im.w; cv.height = im.h; g.drawImage(im.canvas, 0, 0);
    const lw = Math.max(2, im.w / 400);
    r.slots.forEach(s => {
      const b = s.box, col = !s.id ? '#9aa3b2' : s.sure ? '#46e0dc' : '#f3b33d';
      g.lineWidth = lw; g.strokeStyle = col; g.strokeRect(b.x, b.y, b.w, b.h);
      const t = tx('pos')(s.pos), fs = Math.max(12, b.w / 7); g.font = `700 ${fs}px system-ui,sans-serif`;
      const tw = g.measureText(t).width + fs * 0.6; g.fillStyle = col; g.fillRect(b.x, b.y - fs * 1.3, tw, fs * 1.3); g.fillStyle = '#111'; g.fillText(t, b.x + fs * 0.3, b.y - fs * 0.32);
    });
    const nSure = r.slots.filter(s => s.id && s.sure).length, nCard = r.slots.filter(s => s.id).length;
    $('#shotCap').textContent = (r.mode === 'cc' ? tx('modeCC') : tx('modeGame')) + ' · ' + tx('sureOf')(nSure, nCard);
    const order = ['L', 1, 2, 3, 4, 5, 6].map(p => r.slots.find(s => s.pos === p)).filter(Boolean);
    $('#slots').innerHTML = order.map(s => {
      const c = s.id && S.byId[s.id], i = r.slots.indexOf(s), b = s.box;
      // Ausschnitt aus dem Screenshot als kleines Bild
      const cc = document.createElement('canvas'); cc.width = 78; cc.height = Math.round(78 * b.h / b.w); cc.getContext('2d').drawImage(im.canvas, b.x, b.y, b.w, b.h, 0, 0, cc.width, cc.height);
      const crop = cc.toDataURL('image/jpeg', 0.8);
      const state = !c ? tx('empty') : s.sure ? tx('sure') : tx('unsure');
      return `<button type="button" class="slot ${!c ? 'is-empty' : s.sure ? 'is-sure' : 'is-unsure'}" data-slot="${i}" title="${esc(tx('change'))}">
        <span class="sp">${esc(tx('pos')(s.pos))}</span>
        <img class="crop" src="${crop}" alt="">
        <span class="arr" aria-hidden="true">→</span>
        ${c ? `<img class="th" src="${imgUrl(c.id)}" alt="" style="--rc:${RCOL[c.rarity]}">` : '<span class="th none">–</span>'}
        <span class="nm">${c ? `<b>${esc(nice(c.name))}</b><small>${c.rarity} · ${esc(c.pos)} · ${esc(c.school || '')}</small>` : `<b>${esc(tx('empty'))}</b>`}<em class="st">${esc(state)}</em></span>
      </button>`;
    }).join('');
    $$('#slots [data-slot]').forEach(b => b.addEventListener('click', () => openPick(+b.dataset.slot)));
  }

  // Karten-Auswahl
  let pickIdx = -1;
  function cardTile(c, on) { return `<button type="button" class="card${on ? ' on' : ''}" data-id="${c.id}" style="--rc:${RCOL[c.rarity]}" title="${esc(c.name)}"><img src="${imgUrl(c.id)}" alt="" loading="lazy"><span><b>${esc(nice(c.name))}</b><small>${c.rarity} · ${esc(c.pos)}</small></span></button>`; }
  function openPick(i) {
    pickIdx = i; const s = S.res.slots[i];
    $('#pickSug').innerHTML = s.cands.slice(0, 5).map(c => S.byId[c.id]).filter(Boolean).map(c => cardTile(c, c.id === s.id)).join('');
    $('#pickQ').value = ''; fillPick(); $('#pick').hidden = false; $('#pickQ').focus();
  }
  function fillPick() {
    const q = $('#pickQ').value.trim().toLowerCase();
    const list = S.meta.cards.filter(c => !q || c.name.toLowerCase().includes(q) || (c.school || '').toLowerCase().includes(q));
    $('#pickGrid').innerHTML = list.length ? list.map(c => cardTile(c, S.res && S.res.slots[pickIdx] && S.res.slots[pickIdx].id === c.id)).join('') : `<p class="muted">${esc(tx('noRes'))}</p>`;
  }
  const closePick = () => { $('#pick').hidden = true; };
  $('#pickQ').addEventListener('input', fillPick);
  $('#pickX').addEventListener('click', closePick);
  $('#pick').addEventListener('click', e => { if (e.target.id === 'pick') closePick(); const b = e.target.closest('[data-id]'); if (!b) return; const s = S.res.slots[pickIdx]; s.id = +b.dataset.id; s.sure = true; closePick(); renderResult(); });
  $('#pickEmpty').addEventListener('click', () => { const s = S.res.slots[pickIdx]; s.id = null; s.sure = true; closePick(); renderResult(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#pick').hidden) closePick(); });

  // Übergabe an den CC-Simulator
  $('#goCC').addEventListener('click', () => {
    const r = S.res; if (!r) return;
    const slots = {}; let libero = null;
    r.slots.forEach(s => { if (s.pos === 'L') libero = s.id || null; else slots[s.pos] = s.id || null; });
    const d = new Date(), z = n => String(n).padStart(2, '0');
    ls.set('hfh:scan:handoff', {v: 1, t: Date.now(), name: 'Scan ' + z(d.getHours()) + ':' + z(d.getMinutes()), run: $('#optRun').checked, team: {slots, libero}});
    if ($('#optOwn').checked) { r.slots.forEach(s => { if (s.id) S.own.add(s.id); }); saveOwn(); }
    let inHub = false; try { inHub = window.parent !== window && !!window.parent.document.getElementById('main'); } catch (e) {}
    if (inHub) { say(tx('sent')); window.parent.location.hash = '#cc/lineup'; }
    else { const m = $('#msg'); m.hidden = false; m.className = 'msg'; m.innerHTML = esc(tx('sentAlone')) + `<a href="../#cc/lineup">${esc(tx('ccLink'))}</a>`; }
  });

  // ---------------------------------------------------------------- Meine Karten
  function saveOwn() { ls.set('hfh:own', {v: 1, t: Date.now(), chars: [...S.own].sort((a, b) => a - b)}); }
  const RARS = ['SP', 'UR', 'SSR', 'SR', 'R', 'N'];
  let accRar = new Set(), accOnly = false, missJP = false;
  function accList() {
    const q = ($('#accQ').value || '').trim().toLowerCase(), sc = $('#accSchool').value;
    return S.meta.cards.filter(c => (!accRar.size || accRar.has(c.rarity)) && (!sc || c.school === sc) && (!accOnly || S.own.has(c.id)) && (!q || c.name.toLowerCase().includes(q)))
      .sort((a, b) => RARS.indexOf(a.rarity) - RARS.indexOf(b.rarity) || a.id - b.id);
  }
  function renderAcc() {
    if (!S.meta) return;
    $('#ownN').textContent = S.own.size;
    $('#accRar').innerHTML = RARS.map(r => `<button type="button" class="chip${accRar.has(r) ? ' on' : ''}" data-rar="${r}" style="--rc:${RCOL[r]}">${r}</button>`).join('');
    const sel = $('#accSchool'), cur = sel.value, schools = [...new Set(S.meta.cards.map(c => c.school).filter(Boolean))].sort();
    sel.innerHTML = `<option value="">${lang() === 'de' ? 'alle Schulen' : 'all schools'}</option>` + schools.map(s => `<option${s === cur ? ' selected' : ''}>${esc(s)}</option>`).join('');
    const list = accList();
    $('#accBulk').innerHTML = `<button type="button" class="lnk" data-bulk="1">${esc(tx('bulkAll'))}</button> · <button type="button" class="lnk" data-bulk="0">${esc(tx('bulkNone'))}</button>`;
    $('#accGrid').innerHTML = list.length ? list.map(c => cardTile(c, S.own.has(c.id))).join('') : `<p class="muted">${esc(tx('noRes'))}</p>`;
    renderMissing();
  }
  function renderMissing() {
    let box = $('#missing'); if (!box) { box = document.createElement('section'); box.id = 'missing'; box.className = 'next'; $('#accGrid').after(box); }
    if (!S.tier) { box.hidden = true; return; }
    const de = lang() === 'de';
    const L = S.tier.list.filter(x => !S.own.has(x.id) && (missJP || x.g === 1) && S.byId[x.id] && ['S', 'A', 'B'].includes(x.t)).sort((a, b) => b.v - a.v).slice(0, 10);
    box.hidden = false;
    box.innerHTML = `<h2>${esc(tx('missing'))}</h2><p class="small muted">${esc(tx('missingHint'))} (${esc(S.tier.ver)}) <label class="opt"><input type="checkbox" id="missJP"${missJP ? ' checked' : ''}> ${esc(tx('missingJP'))}</label></p>
      <div class="miss">${L.map(x => { const c = S.byId[x.id]; return `<div class="mrow"><img src="${imgUrl(c.id)}" alt="" style="--rc:${RCOL[c.rarity]}"><span class="tt t-${x.t}">${x.t}</span><span class="mn"><b>${esc(nice(c.name))}</b><small>${c.rarity} · ${esc(c.pos)} · +${String(x.v).replace('.', de ? ',' : '.')} %${x.g ? '' : ' · JP'}</small><span class="small">${esc(x.why[de ? 0 : 1] || '')}</span></span></div>`; }).join('')}</div>`;
    $('#missJP').addEventListener('change', e => { missJP = e.target.checked; renderMissing(); });
  }
  $('#accGrid').addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (!b) return; const id = +b.dataset.id; if (S.own.has(id)) S.own.delete(id); else S.own.add(id); saveOwn(); b.classList.toggle('on', S.own.has(id)); $('#ownN').textContent = S.own.size; renderMissing(); });
  $('#accRar').addEventListener('click', e => { const b = e.target.closest('[data-rar]'); if (!b) return; const r = b.dataset.rar; if (accRar.has(r)) accRar.delete(r); else accRar.add(r); renderAcc(); });
  $('#accSchool').addEventListener('change', renderAcc);
  $('#accQ').addEventListener('input', renderAcc);
  $('#accOnly').addEventListener('change', e => { accOnly = e.target.checked; renderAcc(); });
  $('#accBulk').addEventListener('click', e => { const b = e.target.closest('[data-bulk]'); if (!b) return; accList().forEach(c => { if (b.dataset.bulk === '1') S.own.add(c.id); else S.own.delete(c.id); }); saveOwn(); renderAcc(); });
  $('#accClear').addEventListener('click', () => { S.own.clear(); saveOwn(); renderAcc(); });
  $('#accScan').addEventListener('click', () => { file.dataset.purpose = 'acc'; file.click(); });
  // Konto aus dem CC-Simulator lesen ("Mein Account": own.chars + Kader)
  $('#accFromCC').addEventListener('click', () => {
    const pr = ls.get('hfh-cc-sim-v1:profiles', null), m = pr && pr.mine;
    const ids = new Set([...((m && m.own && m.own.chars) || []), ...Object.keys((m && m.roster) || {})].map(Number).filter(id => S.byId[id]));
    if (!ids.size) { say(tx('ccNone'), true, $('#accMsg')); return; }
    ids.forEach(id => S.own.add(id)); saveOwn(); renderAcc(); say(tx('ccLoaded')(ids.size), false, $('#accMsg'));
  });
  $('#accToCC').addEventListener('click', () => {
    saveOwn(); ls.set('hfh:own:push', {t: Date.now()});
    say(tx('toCC')(S.own.size), false, $('#accMsg'));
    let inHub = false; try { inHub = window.parent !== window && !!window.parent.document.getElementById('main'); } catch (e) {}
    if (inHub) setTimeout(() => { window.parent.location.hash = '#cc/ai-coach'; }, 600);
  });

  // ---------------------------------------------------------------- Start
  applyLang();
  addEventListener('storage', e => { if (e.key === 'hfh:lang') applyLang(); if (e.key === 'hfh:own') { S.own = new Set((ls.get('hfh:own', {}).chars || []).map(Number)); renderAcc(); } });
  showPage(location.hash.slice(1) || 'team');
  // Kartenbilder schon mal im Hintergrund laden, damit der erste Scan schneller geht
  setTimeout(() => { engineReady().catch(() => {}); }, 400);
})();
