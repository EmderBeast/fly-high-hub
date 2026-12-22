// Seite "Meine Potentials" (#scan/pots, 15.12.2026, Emder: alle Potentials aus dem Mitschnitt, nicht nur die legendären).
// Quelle: localStorage "hfh:konto:pots" {v, t, list} = HFHKonto.toScan(...).scan.potsAll, abgelegt von cc/kontotake.js
// (App "Fly High Hub", HFH Client) oder hier über "Mitschnitt-Datei laden" (konto-*.json vom PC).
// Eintrag {r Seltenheit 1-4, s Platz, set, lv, m {st, p, v}, sub [{st, p, n Rolls, v}], c Spieler-ID (0 = frei), k gesperrt}.
// Die Werte sind die des Spiels (specialtyattrconf je Seltenheit). Der CC-Simulator rechnet weiter nur mit den legendären.
(function () {
  'use strict';
  const KEY = 'hfh:konto:pots';
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const de = () => { try { return localStorage.getItem('hfh:lang') === 'de'; } catch (e) { return false; } };
  const T = {
    de: {rare: {4: 'Legendär', 3: 'Episch', 2: 'Selten', 1: 'Normal'}, all: 'alle', slot: 'Platz', set: 'Set', main: 'Hauptwert', subs: 'Nebenwerte', who: 'Spieler',
      free: 'frei', worn: 'angelegt', allSlots: 'alle Plätze', allSets: 'alle Sets', allMain: 'jeder Hauptwert', onlyFree: 'nur freie', onlyWorn: 'nur angelegte',
      q: 'Spieler suchen …', more: n => `${n} weitere zeigen`, none: 'Keine Potentials gefunden.', sum: (n, w) => `${n} Potentials, ${w} davon angelegt`,
      from: t => `Stand: Login vom ${t}`, empty: 'Noch kein Konto gelesen. Mit der App „Fly High Hub“ (Konto jetzt lesen) oder einer Mitschnitt-Datei vom PC kommen hier alle deine Potentials rein, jede Seltenheit.',
      appLink: 'Zur App', file: 'Mitschnitt-Datei laden', sort: 'Sortierung', sorts: {rare: 'Seltenheit, Stufe', lv: 'Stufe', rolls: 'meiste Rolls', who: 'Spieler'},
      note: 'Werte wie im Spiel je Seltenheit. Der CC-Simulator und Peak rechnen weiter nur mit legendären Potentials.', rolls: n => n + '×', lock: 'gesperrt', bad: 'Keine Mitschnitt-Datei'},
    en: {rare: {4: 'Legendary', 3: 'Epic', 2: 'Rare', 1: 'Common'}, all: 'all', slot: 'Slot', set: 'Set', main: 'Main stat', subs: 'Substats', who: 'Player',
      free: 'free', worn: 'equipped', allSlots: 'all slots', allSets: 'all sets', allMain: 'any main stat', onlyFree: 'only free', onlyWorn: 'only equipped',
      q: 'Search player …', more: n => `Show ${n} more`, none: 'No potentials found.', sum: (n, w) => `${n} potentials, ${w} of them equipped`,
      from: t => `As of the login on ${t}`, empty: 'No account read yet. With the "Fly High Hub" app (Read account now) or a capture file from the PC, all your potentials of every rarity show up here.',
      appLink: 'To the app', file: 'Load capture file', sort: 'Sort', sorts: {rare: 'rarity, level', lv: 'level', rolls: 'most rolls', who: 'player'},
      note: 'Values as in the game for each rarity. The CC simulator and Peak still only use legendary potentials.', rolls: n => n + '×', lock: 'locked', bad: 'Not a capture file'}
  };
  const tx = () => T[de() ? 'de' : 'en'];
  const RC = {4: '#f5a524', 3: '#b46cf0', 2: '#4ea1ff', 1: '#9aa3b2'};
  const SLOTS = ['I', 'II', 'III', 'IV', 'V', 'VI'];
  const SN = {AtkTech: 'ATK Tech', DefTech: 'DEF Tech'};
  const F = {rare: new Set(), slot: '', set: '', main: '', who: '', q: '', sort: 'rare', show: 150};
  let names = null, data = null;

  const get = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } };
  async function loadNames() {
    if (names) return names;
    const m = await fetch('data/cards.json').then(r => r.json()).catch(() => ({cards: []}));
    names = {}; for (const c of m.cards) names[c.id] = c;
    return names;
  }
  const nice = s => String(s || '').toLowerCase().replace(/(^|[\s-])\S/g, x => x.toUpperCase());
  const num = v => v == null ? '?' : (Math.round(v * 100) / 100).toLocaleString(de() ? 'de-DE' : 'en-US');
  const val = (x) => x ? `${esc(SN[x.st] || x.st)} ${x.p ? num(x.v) + ' %' : '+' + num(x.v)}` : '–';
  const rolls = p => p.sub.reduce((a, b) => a + b.n, 0);
  const who = p => p.c ? (names && names[p.c] ? nice(names[p.c].name) + ' ' + names[p.c].rarity : '#' + p.c) : '';

  function list() {
    const L = tx(), q = F.q.trim().toLowerCase();
    let out = data.list.filter(p => (!F.rare.size || F.rare.has(p.r)) && (!F.slot || p.s === F.slot) && (!F.set || p.set === F.set)
      && (!F.main || (p.m && p.m.st + (p.m.p ? '%' : '') === F.main)) && (F.who !== 'free' || !p.c) && (F.who !== 'worn' || p.c)
      && (!q || who(p).toLowerCase().includes(q) || String(p.set).toLowerCase().includes(q)));
    const by = {rare: (a, b) => b.r - a.r || b.lv - a.lv || rolls(b) - rolls(a), lv: (a, b) => b.lv - a.lv || b.r - a.r, rolls: (a, b) => rolls(b) - rolls(a) || b.r - a.r,
      who: (a, b) => (who(a) || '~').localeCompare(who(b) || '~') || SLOTS.indexOf(a.s) - SLOTS.indexOf(b.s)}[F.sort];
    return out.sort(by);
  }

  async function render() {
    const box = $('#potsBox'); if (!box) return;
    const L = tx(); data = get();
    $('#potsNote').textContent = L.note;
    if (!data || !Array.isArray(data.list) || !data.list.length) {
      box.innerHTML = `<div class="msg">${esc(L.empty)} <a href="#app">${esc(L.appLink)}</a></div>`; return;
    }
    await loadNames();
    const cnt = {}; let worn = 0; for (const p of data.list) { cnt[p.r] = (cnt[p.r] || 0) + 1; if (p.c) worn++; }
    const sets = [...new Set(data.list.map(p => p.set))].sort(), mains = [...new Set(data.list.filter(p => p.m).map(p => p.m.st + (p.m.p ? '%' : '')))].sort();
    const opt = (v, cur, lab) => `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(lab)}</option>`;
    const L2 = list(), shown = L2.slice(0, F.show);
    box.innerHTML = `<p class="small muted">${esc(L.sum(data.list.length, worn))} · ${esc(L.from(new Date(data.t).toLocaleString(de() ? 'de-DE' : 'en-US', {day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'})))}</p>
      <div class="filters">
        <div class="chips">${[4, 3, 2, 1].map(r => `<button type="button" class="chip${F.rare.has(r) ? ' on' : ''}" data-prar="${r}" style="--rc:${RC[r]}">${esc(L.rare[r])} <small>${cnt[r] || 0}</small></button>`).join('')}</div>
        <select data-pf="slot">${opt('', F.slot, L.allSlots)}${SLOTS.map(s => opt(s, F.slot, L.slot + ' ' + s)).join('')}</select>
        <select data-pf="set">${opt('', F.set, L.allSets)}${sets.map(s => opt(s, F.set, s)).join('')}</select>
        <select data-pf="main">${opt('', F.main, L.allMain)}${mains.map(s => opt(s, F.main, (SN[s.replace('%', '')] || s.replace('%', '')) + (s.endsWith('%') ? ' %' : ''))).join('')}</select>
        <select data-pf="who">${opt('', F.who, L.all)}${opt('free', F.who, L.onlyFree)}${opt('worn', F.who, L.onlyWorn)}</select>
        <select data-pf="sort" aria-label="${esc(L.sort)}">${Object.entries(L.sorts).map(([k, v]) => opt(k, F.sort, L.sort + ': ' + v)).join('')}</select>
        <input type="search" data-pf="q" value="${esc(F.q)}" placeholder="${esc(L.q)}">
      </div>
      ${shown.length ? `<div class="ptab"><table><thead><tr><th></th><th>${esc(L.set)}</th><th>${esc(L.slot)}</th><th>${esc(L.main)}</th><th>${esc(L.subs)}</th><th>${esc(L.who)}</th></tr></thead><tbody>${shown.map(p => `<tr>
        <td><span class="rb" style="--rc:${RC[p.r]}" title="${esc(L.rare[p.r])}">${'★'.repeat(p.r)}</span></td>
        <td><b>${esc(p.set)}</b> <span class="lvl">+${p.lv}</span>${p.k ? ` <span title="${esc(L.lock)}">🔒</span>` : ''}</td>
        <td>${p.s}</td><td class="mv">${val(p.m)}</td>
        <td class="sv">${p.sub.map(x => `<span>${val(x)} <small>${L.rolls(x.n)}</small></span>`).join('')}</td>
        <td class="who">${p.c ? esc(who(p)) : `<span class="muted">${esc(L.free)}</span>`}</td></tr>`).join('')}</tbody></table></div>`
        : `<p class="muted">${esc(L.none)}</p>`}
      ${L2.length > shown.length ? `<p><button type="button" class="btn" data-pmore="1">${esc(L.more(Math.min(300, L2.length - shown.length)))}</button></p>` : ''}`;
  }

  document.addEventListener('click', e => {
    const r = e.target.closest('[data-prar]'); if (r) { const v = +r.dataset.prar; if (F.rare.has(v)) F.rare.delete(v); else F.rare.add(v); F.show = 150; render(); return; }
    if (e.target.closest('[data-pmore]')) { F.show += 300; render(); }
  });
  document.addEventListener('change', e => { const f = e.target.dataset && e.target.dataset.pf; if (f && f !== 'q') { F[f] = e.target.value; F.show = 150; render(); } });
  let qt = 0;
  document.addEventListener('input', e => { if (e.target.dataset && e.target.dataset.pf === 'q') { F.q = e.target.value; clearTimeout(qt); qt = setTimeout(() => { render().then(() => { const i = document.querySelector('[data-pf="q"]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }); }, 250); } });

  // capture file from the PC (konto_export.py) or the app: convert here, without the CC simulator
  async function loadFile(f) {
    const L = tx();
    try {
      const o = JSON.parse(await f.text());
      if (!o || !o.hfhcap) throw new Error(L.bad);
      if (!window.HFHKonto) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'konto.js?v=4'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
      const map = await fetch('data/capmap.json?v=2').then(r => r.json());
      const {scan} = HFHKonto.toScan(o, map);
      localStorage.setItem(KEY, JSON.stringify({v: 1, t: +o.t || Date.now(), list: scan.potsAll || []}));
      render();
    } catch (err) { const b = $('#potsBox'); if (b) b.insertAdjacentHTML('afterbegin', `<div class="msg bad">${esc(err.message || L.bad)}</div>`); }
  }
  document.addEventListener('change', e => { if (e.target.id === 'potsFile' && e.target.files[0]) { loadFile(e.target.files[0]); e.target.value = ''; } });
  addEventListener('storage', e => { if (e.key === KEY || e.key === 'hfh:lang') render(); });
  window.HFHPots = {render};
})();
