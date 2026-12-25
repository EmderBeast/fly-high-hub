// Spielkonten im CC-Simulator (17.12.2026). Eigenständiges Zusatzskript wie kontotake.js.
// Emder: „Wenn ich auf My account klicke, soll dort immer der aktuellste Mitschnitt sein, je nach Account. Habe ich einen
// zweiten Account (z. B. WCYgarch), soll er darunter schon als Auswahl stehen. Ältere Mitschnitte will ich je Account auswählen
// können. Die Teams aus dem Spiel sollen als Team 1, Team 2 … dort stehen, so heißen wie ingame, Aufstellung 1:1. Daneben das
// Plus für eigene Teams, und zurücksetzen wie bei den Best Teams (‚Load the original?‘).“
//
// Quelle der Mitschnitte: der HFH Client lädt nach jedem Login im Spiel den Konto-Mitschnitt hoch (PUT /api/client/konto),
// der Hub liest sie mit dem Discord-Login: GET /api/client/konten (Liste, neueste zuerst), GET /api/client/konto?id=N.
// - Jedes Spielkonto (Region + Spieler-ID) wird ein Account im Simulator (S.accounts.list[i].game = {key, capId, capT, pin}).
// - Ist „Mein Account“ offen, wird der neueste Mitschnitt des aktiven Accounts von selbst übernommen (kontotake.js: take()).
//   Im Account-Menü steht je Account das Spielkonto, beim aktiven die Liste seiner Mitschnitte (älteren wählen = anheften).
// - Die Aufstellungen aus dem Spiel (0x0B01, scan/konto.js formations) werden Team-Tabs mit ihrem Namen aus dem Spiel
//   (applyTeams). Ein Tab merkt sich das Original (t.game.orig); ↺ im Umbenennen-Modus lädt es wieder. Neuer Mitschnitt:
//   unveränderte Tabs ziehen mit, geänderte bleiben wie sie sind (↺ holt dann den neuen Stand).
// Braucht in cc/index.html: HFH.ccApi (loadProfile, newPlayer, prepProfile, newAccountProfile, switchAccount, saveAccounts,
// accCur, renderCourt, isFixedTab, teamMembers, store, cardBare, ownStamp), die Haken HFH.kontenRow/kontenFoot/kontenBind/kontenSwitched im
// Account-Menü, den Knopf #ttGameRes im Team-Tab und den Script-Tag konten.js (bei CC-Updates erhalten!).
(function () {
  'use strict';
  const api = () => { try { return window.HFH && HFH.ccApi ? HFH.ccApi() : null; } catch (e) { return null; } };
  const de = () => (window.HFH && HFH.LANG ? HFH.LANG : document.documentElement.lang || 'en').slice(0, 2) === 'de';
  const tx = (d, e) => de() ? d : e;
  const get = k => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const REG = {gl: 'Global', jp: 'Japan', pgl: 'Private Server', pjp: 'Private Server JP'};
  const when = t => { try { return new Date(+t).toLocaleString(de() ? 'de-DE' : 'en-GB', {day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'}); } catch (e) { return ''; } };
  let caps = null, login = null, busy = false, last = 0, note = '';
  const IMPORT_V = 3;

  // ---------- Mitschnitte je Spielkonto ----------
  const gkey = c => c.region + ':' + c.game_uid;
  function groups() {
    const m = new Map();
    (caps || []).forEach(c => { const k = gkey(c); if (!m.has(k)) m.set(k, {key: k, region: c.region, uid: String(c.game_uid), name: c.name || '', instance: c.instance || '', caps: []}); m.get(k).caps.push(c); });
    return [...m.values()];
  }
  const label = g => (g.name || g.instance || 'ID ' + g.uid).slice(0, 24);

  // Whose account is it? (24.12.2026) Up to 2.6.4 the app did not say it: what it read came under a number of the phone ("gl:android-…",
  // hub/android-sync.js) or, when it was not saved in the Hub account, under none. After the update the player's own number was new here, and he got a
  // second account without the teams he had made. But no two players have the same card, so on every device the cards tell whose account it is:
  //   a.cards     numbers of the best cards at the last login (scan/konto.js cardIds); they are not used up
  //   a.game.key  the number it goes by, a.phones: numbers of phones he plays on. Every number belongs to one account (hub/account.js relies on that)
  //   a.also      numbers of another account under which his captures stand, too: he has two accounts, or two players have one phone
  //   a.others    the captures there that are not his
  // An account from before a.cards: what was saved from it last tells its cards (learn). When nothing does, its potentials say it: they stay and only grow (all
  // 5796 of 3 players in 17 days), of somebody else's 1 in 40 fits. But that is a guess, nothing is hidden from him because of it
  //   a.pots      24 of them, from before something was loaded by hand here: that can be somebody else's
  // Opening the simulator saves nothing of this by itself: what other devices have changed may not have arrived yet (hub/account.js)
  const PHONE = /^\w+:android-/;
  const own = a => a.game?.key ? [a.game.key, ...a.phones || []] : [], numbers = a => [...own(a), ...a.also || []], real = a => numbers(a).filter(k => !PHONE.test(k));
  const capsOf = a => (caps || []).filter(c => numbers(a).includes(gkey(c)) && !a.others?.includes(c.id));
  const regionOf = a => (numbers(a)[0] || (a.androidLocal ? 'gl' : '')).split(':')[0];
  const ownerOf = key => api().S.accounts.list.find(a => own(a).includes(key));
  // t: when he logged in; number: '' when the app did not say it; cards, pots: null when nobody can know (not in the capture, or sw.js gave out an old scan/konto.js)
  function player(key, t, cap, scan) {
    const cards = HFHKonto.cardIds?.(cap);
    return {region: key.split(':')[0], number: PHONE.test(key) ? '' : key, t, cards: cards?.length ? cards : null, ids: scan.players.map(p => +p.id), pots: cap.msgs?.['1801'] ? (scan.pots || []).concat(...scan.players.map(p => p.pots || [])) : null};
  }
  const few = all => all.filter((q, i) => i % Math.ceil(all.length / 24) === 0);
  const remember = (a, who) => { if (who.cards) { a.cards = who.cards.slice(0, 12); delete a.pots; } else if (who.pots && !a.cards) a.pots = few(who.pots); };
  const kind = q => [q.slot, q.set, /^(I|III|V)$/.test(q.slot) || q.main].join(), grown = (q, p) => !(p.lv < q.lv) && Object.entries(q.rolls || {}).every(([k, n]) => p.rolls?.[k] >= n);
  // most potentials from before are still there, as they were or raised
  function kept(before, now) {
    const by = new Map();
    for (const q of now) by.set(kind(q), [...by.get(kind(q)) || [], q]);
    return before.length ? before.filter(q => by.get(kind(q))?.some(p => grown(q, p))).length > before.length / 2 : undefined;
  }
  // the last login in there. The phone's clock may be wrong: androidBehind
  const loginOf = a => a.androidLocal ? a.androidLocal + (a.androidBehind || 0) : a.game?.capT || 0;
  const dataOf = a => { const A = api(); return (a === A.accCur() ? A.S.profiles.mine : A.S.accounts.data[a.id]) || {}; };
  // the potentials in there. When all tabs have the same ones, those that are worn are only at the characters
  function potsOf(a) {
    const {pots, potTabInit, roster} = dataOf(a), worn = p => p?.pot?.own ? (p.pot.slots || []).map((q, i) => q && {...q, slot: HFH.POT_SLOTS[i], rolls: q.subs}).filter(Boolean) : [];
    return (pots?.list || []).concat(...potTabInit ? [] : Object.values(roster || {}).map(worn));
  }
  // what comes into the open account next is loaded by hand (cc/kontotake.js)
  function mark() {
    const A = api(), a = A.accCur();
    if ((a.game || a.androidLocal) && !a.cards && !a.pots) { a.pots = few(potsOf(a)); A.saveAccounts(); }
  }
  // true, false, or undefined when nobody can know: for example a beginner without potentials
  function his(a, who) {
    if (a.com || regionOf(a) !== who.region) return false;
    if (who.number && real(a).length) return real(a).includes(who.number);
    if (a.cards && who.cards) return a.cards.some(n => who.cards.includes(n));
    const now = potsOf(a), pots = a.pots || now;
    if (!who.pots || !pots.length) return undefined;
    if (who.t >= loginOf(a)) return kept(pots, who.pots);
    return kept(pots, now) ? kept(who.pots, now) : undefined;   // from before his last login: only what is in there can tell, if that is still his
  }
  const stranger = (a, who) => !!(a.cards && who.cards) && his(a, who) === false;   // certain
  // link() makes an account for everybody the Hub knows. As long as nobody has opened it or put anything in, it gives way to the one that is his.
  // What the simulator itself puts in does not count: four teams without players, the list of cheers, the open tab, empty lists
  const full = v => v && typeof v === 'object' ? Object.values(v).some(full) : !!v && v !== true;
  const hollow = ({teams, cur, cheer, ...rest}) => !full(rest) && !(cheer?.list || []).some(c => c.own) && !(teams || []).some(t => api().teamMembers(t.team).length);
  const opened = a => a && (!a.game || a.game.capId || a.androidLocal || a === api().accCur() || !hollow(dataOf(a))) ? a : null;
  // His captures stand under this number, too. A phone's number is in front only as long as there is no other
  function adopt(a, key) {
    if (own(a).includes(key)) return;
    const acc = api().S.accounts, other = ownerOf(key), old = a.game?.key, also = (a.also || []).filter(k => k !== key);
    a.game = Object.assign({capId: null, capT: 0}, a.game);
    if (opened(other)) { a.also = [...also, key]; return; }
    if (a.also) a.also = also;
    if (other) { acc.list = acc.list.filter(x => x !== other); delete acc.data[other.id]; }
    if (old && PHONE.test(key)) a.phones = [...a.phones || [], key];
    else { a.game.key = key; if (old) a.phones = [...a.phones || [], old]; }
  }
  // What somebody tapped on "My cards" before his first login tells, too: nine of ten of the rare cards must be in the capture. Otherwise it is another game account of his, and
  // his cards would be gone. No cards: it fits everybody
  function fits(a, who) {
    const A = api(), B = window.HFHBesitz, l = [...B && B.wem(A.S.accounts, A.accPr) === a ? B.liste().alle : A.ownIds(dataOf(a))], rare = l.filter(id => /^(SP|UR|SSR)$/.test((A.ch(id) || {}).rarity)), x = rare.length ? rare : l;
    return !x.length || !!who?.ids && x.filter(id => who.ids.includes(id)).length >= x.length * 0.9;
  }
  // the only account of his, without a game account and without anything set up: undefined when there is none
  function empty() {
    const A = api(), l = A.S.accounts.list.filter(a => !a.com), a = l.length === 1 ? l[0] : null;
    return a && !a.game && !a.androidLocal && !(dataOf(a).own || {}).game && leer(A, dataOf(a)) ? a : undefined;
  }
  const players = new Map(), missed = new Map();   // number that is new here -> who that is (null: nobody can read it), -> how often its capture did not load
  const unsure = new Set(), asked = new Map();     // captures: may be somebody else's, -> an account's cards are being read from it
  // before somebody is compared with this account by his cards. They are saved with what comes of it
  async function learn(a) {
    const c = !a.cards && caps.find(c => c.id === a.game?.capId); if (!c) return;
    if (!asked.has(c.id)) asked.set(c.id, fetchCap(c.id).then(async cap => {
      const who = player(gkey(c), c.t, cap, await HFHKontoTake.scan(cap));
      if (!a.cards && a.game.capId === c.id) remember(a, who);   // the phone may have handed a newer login over meanwhile
    }).catch(() => {}));   // then its potentials say it
    await asked.get(c.id);
  }
  async function meet() {
    const neu = empty();
    for (const g of groups()) {
      const {id, t} = g.caps[0], maybe = api().S.accounts.list.filter(a => !a.com && regionOf(a) === g.region && (PHONE.test(g.key) || !real(a).length));   // who here can be that player
      if (players.has(g.key) || opened(ownerOf(g.key)) || !maybe.length && !neu) continue;
      let cap; try { cap = await fetchCap(id); await HFHKontoTake.load(); } catch (e) { missed.set(g.key, (missed.get(g.key) || 0) + 1); continue; }
      try { players.set(g.key, player(g.key, t, cap, await HFHKontoTake.scan(cap))); } catch (e) { players.set(g.key, null); }
      if (players.get(g.key)) for (const a of maybe) await learn(a);
    }
  }

  // Ein Account, in dem noch niemand etwas eingestellt hat. Bis 24.12.2026 legte „Meine Karten“ dort Spieler mit Standardwerten an, die zählen nicht
  const leer = (A, pr) => Object.values(pr.roster || {}).every(A.cardBare);
  // Spielkonten und Accounts des Simulators zusammenbringen
  function link() {
    const A = api(); if (!A) return;
    const acc = A.S.accounts, gs = groups(), act = get('hfh:konto:active'), neu = empty();
    let changed = false;
    // A Discord redirect may finish before the CC frame is ready: then the account saved just now does not have its number yet
    const just = act?.sourceTime && acc.list.find(x => !x.com && x.androidLocal === act.sourceTime);
    for (const g of gs) {
      if (just && g.caps.some(c => c.id === act.id)) {
        adopt(just, g.key);
        Object.assign(just.game, {capId:act.id, capT:act.t, capV:IMPORT_V});
        delete just.androidLocal;
        changed = true;
      }
      const who = players.get(g.key), blank = ownerOf(g.key);
      if (!opened(blank)) for (const x of acc.list.filter(x => x !== blank && (who ? his(x, who) : real(x).includes(g.key)))) { adopt(x, g.key); if (who && !x.cards) remember(x, who); changed = true; }
      let a = ownerOf(g.key);
      if (a) {
        if (a.game.key === g.key && (a.game.name !== g.name || a.game.instance !== g.instance)) { a.game.name = g.name; a.game.instance = g.instance; changed = true; }
        continue;
      }
      if (!players.has(g.key) && missed.get(g.key) < 3) continue;   // with the next look
      const cur = A.accCur(), pr = A.S.profiles.mine, fromGame = !!(pr.own && pr.own.game), norm = s => String(s || '').trim().toLowerCase();
      // 1) der offene Account wurde zuletzt mit einem Mitschnitt dieses Spielkontos gefüllt
      if (!localImport && !cur.androidLocal && !cur.game && !cur.com && act && gkey(act) === g.key && fromGame) { a = cur; a.game = {key: g.key, capId: +act.id || null, capT: +act.t || 0}; }
      // 2) ein Account heißt wie das Spielkonto oder die Instanz
      if (!a) { a = acc.list.find(x => !x.androidLocal && !x.game && !x.com && x.name && (norm(x.name) === norm(g.name) || norm(x.name) === norm(g.instance))) || null; if (a) a.game = {key: g.key, capId: null, capT: 0}; }
      // 3) ganz neuer Nutzer: der einzige, noch leere Account, wenn die Karten dazu passen, die er schon angetippt hat
      if (!a && !localImport && neu && !neu.game && fits(neu, who)) { a = neu; a.game = {key: g.key, capId: null, capT: 0}; }
      // 4) sonst ein neuer Account für dieses Spielkonto (steht dann im Menü zur Auswahl)
      if (!a) {
        A.ownStamp(); let id = 'g' + (acc.list.length + 1); while (acc.list.some(x => x.id === id)) id += 'x';
        a = {id, name: label(g), game: {key: g.key, capId: null, capT: 0}};
        acc.list.push(a); acc.data[id] = A.newAccountProfile();
      }
      a.game.name = g.name; a.game.instance = g.instance;
      if (!a.name) a.name = label(g);
      changed = true;
    }
    if (changed) { A.saveAccounts(); redraw(); }
  }

  function redraw() { const A = api(); if (A && document.querySelector('.acc-menu, .profbar')) { try { A.renderCourt(); } catch (e) {} } }

  async function fetchCap(id) {
    const r = await fetch('/api/client/konto?id=' + id, {credentials: 'same-origin'});
    if (!r.ok) throw new Error(tx('Mitschnitt nicht geladen', 'Could not load the capture') + ' (' + r.status + ')');
    return r.json();
  }
  const newest = list => list.find(c => !unsure.has(c.id)) || list[0];
  const notHis = (a, id) => { a.others = (a.others || []).filter(x => !caps || caps.some(c => c.id === x)).concat(id); };   // without the ones that are gone in the Hub
  // Neuesten (oder angehefteten) Mitschnitt des aktiven Accounts übernehmen, wenn er noch nicht drin ist. capId: im Menü gewählt, 0 = „Immer der neueste“
  async function importCur(capId) {
    const A = api(); if (!A || !window.HFHKontoTake) return false;
    const a = A.accCur(), list = capsOf(a), chosen = capId !== undefined; if (!list.length) return false;
    if (A.S.prof !== 'mine') return false;   // nie von selbst das Profil wechseln
    if (chosen ? A.switchLock() : A.locked()) return false;   // 23.12.2026: eine Suche schreibt gerade in den offenen Reiter, oder ein anderes Fenster hat den neueren Stand
    const want = capId ? list.find(c => c.id === capId) : !chosen && list.find(c => c.id === a.game.pin) || newest(list), had = a.game.capId;
    if (!want || !chosen && unsure.has(want.id)) return false;
    // IMPORT_V: a capture already taken is taken once more when the import changed (19.12.2026: exact cheer values, gallery, records; 22.12.2026: memory level, potentials below Legendary)
    if (!chosen && want.id === a.game.capId && (+a.game.capV || 0) >= IMPORT_V) return false;
    if (!chosen && !a.game.capId && want.t < a.game.capT) return false;   // in there is one he has chosen in doubt (below): it stays until something newer comes
    // keep unarchived changes across reloads, until the Hub has a newer login: ten minutes, or a day when nobody knows how wrong the phone's clock is
    if (!chosen && a.androidLocal && loginOf(a) > want.t - (a.androidBehind == null ? 864e5 : 6e5)) return false;
    const cap = await fetchCap(want.id), who = player(gkey(want), want.t, cap, await HFHKontoTake.scan(cap));
    if (!who.number) await learn(a);
    if (A.accCur() !== a || A.S.prof !== 'mine' || !chosen && (localImport || a.game.capId !== had)) return false;   // inzwischen gewechselt, oder das Handy hat einen neueren Login übergeben
    // two players on one phone and an app that does not say which one played: only his own cards into his account
    const mine = !!who.number || his(a, who), doubt = mine === false || mine === undefined && (a.pots || potsOf(a)).length > 0;
    if (mine === false && stranger(a, who)) {
      notHis(a, want.id); if (a.game.pin === want.id) delete a.game.pin;
      A.saveAccounts();
      if (capId) throw new Error(tx('Er gehört zu einem anderen Spielkonto auf demselben Handy.', 'It belongs to another game account on the same phone.'));
      return importCur(capId);
    }
    if (!capId && !unsure.has(want.id) && (chosen ? mine === false : doubt)) { unsure.add(want.id); return importCur(capId); }
    if (doubt) mark();
    await HFHKontoTake.take(cap, 'konto'); set('hfh:konto:cap:peak', cap);
    delete a.androidLocal;
    if (!doubt && !(capId && a.cards)) remember(a, who);
    if (chosen) {
      if (capId) a.game.pin = capId; else delete a.game.pin;
      if (incoming?.target === a) incoming = null;
      localImport = false;
    }
    // doubt: he wants to see it, but it does not say whose account this is (meet), and he can go back to every other one
    a.game.capId = doubt ? null : want.id; a.game.capT = want.t; a.game.capV = IMPORT_V; A.saveAccounts();
    set('hfh:konto:active', {id: want.id, region: want.region, game_uid: want.game_uid, instance: want.instance, name: want.name, t: want.t});
    redraw();
    return true;
  }

  // The local Android import is newer than the archive we may fetch in parallel.
  let localImport = get('hfh:konto:cap')?.src === 'app';
  addEventListener('storage', e => { if (e.key === 'hfh:konto:cap' && get(e.key)?.src === 'app') localImport = true; });
  let refreshPending = false, switching = false, incoming = null, behind;   // behind: the clock of this device, compared with the Hub's, as soon as it is known
  const LATE = 'hfh:konto:cap:late';   // the logins this device took over before it knew that. Stays here (hub/account.js EXCL): another device has another clock
  function beginAndroid(cap, scan) {
    localImport = true;
    const A = api(), acc = A.S.accounts, current = A.accCur(), who = player((cap.region || 'gl') + ':' + (cap.game_uid || 'android-'), cap.t + (behind || 0), cap, scan), named = ownerOf(who.number);
    // stay in the open account if it is his. When nobody can know whose it is, it is taken to be his, too
    const list = [current, named, ...acc.list].filter(opened);
    let target = list.find(a => his(a, who)) || list.find(a => !real(a).length && his(a, who) === undefined) || named;
    const frei = !current.game && !current.com && leer(A, A.S.profiles.mine) ? current : empty();
    if (!target && frei && fits(frei, who)) target = frei;
    const neu = !target;
    if (neu) {
      A.ownStamp(); let id = 'android';
      while (acc.list.some(a => a.id === id)) id += 'x';
      target = {id, name:'Android'};
      acc.data[id] = A.newAccountProfile();
      acc.list.push(target);
    }
    let open = true; switching = true;
    try { if (target !== current) open = A.switchAccount(target.id); }
    finally { switching = false; }
    if (!open && neu) A.dropAccount(target.id);
    if (!open) return false;   // sonst überschriebe der Import den Account, der noch offen ist
    incoming = {target, t:cap.t, who};
  }
  function finishAndroid(ok) {
    if (!ok) { localImport = false; incoming = null; return; }
    if (!incoming) return;
    const a = incoming.target, {who} = incoming;
    if (who.number) adopt(a, who.number);
    if (a.game) {
      delete a.game.pin;
      a.game.capId = null; a.game.capT = 0;
    }
    a.androidLocal = incoming.t; a.androidBehind = behind;
    if (behind === undefined) set(LATE, [...get(LATE) || [], incoming.t]);
    remember(a, who);
    api().saveAccounts();
  }
  try { window.parent.addEventListener('android-saved', e => {
    const {active, sourceTime} = e.detail;
    if (!incoming && sourceTime) {
      const target = api()?.S.accounts.list.find(a => !a.com && a.androidLocal === sourceTime);
      if (target) incoming = {target, t:sourceTime};
    }
    if (incoming && incoming.t === sourceTime) {
      const a = incoming.target, A = api(), {who} = incoming;
      if (A.S.accounts.list.includes(a)) {
        adopt(a, gkey(active));
        Object.assign(a.game, {capId:active.id, capT:active.t, capV:IMPORT_V, instance:active.instance, name:active.name});
        delete a.androidLocal;
        if (who) for (const x of A.S.accounts.list) if (numbers(x).includes(gkey(active)) && stranger(x, who)) notHis(x, active.id);
        A.saveAccounts();
      }
      incoming = null; localImport = false;
    }
    if (busy) refreshPending = true;
    else refresh(true);
  }); } catch {}
  async function refresh(force) {
    const A = api(); if (!A || busy) return;
    if (!force && Date.now() - last < 60e3) return;
    busy = true; last = Date.now(); note = '';
    try {
      const r = await fetch('/api/client/konten', {credentials: 'same-origin'});
      behind = Date.parse(r.headers?.get('date')) - Date.now() || 0;
      const late = get(LATE) || [];
      if (late.length) { for (const a of A.S.accounts.list) if (late.includes(a.androidLocal)) a.androidBehind = behind; set(LATE, []); A.saveAccounts(); }
      if (r.status === 401) { login = false; caps = null; return; }
      if (!r.ok) { login = null; caps = null; return; }   // ohne Functions (lokal, workers.dev): alles bleibt wie bisher
      login = true; caps = (await r.json()).caps || [];
      await meet();
      link();
      if (!localImport && !refreshPending) await importCur();   // refreshPending: a login was saved after this list was made
    } catch (e) { note = HFHKlar(e); }
    finally {
      busy = false; redraw();
      if (refreshPending) { refreshPending = false; refresh(true); }
    }
  }

  // ---------- Aufstellungen aus dem Spiel als Team-Tabs ----------
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const idsOf = T => [1, 2, 3, 4, 5, 6].map(i => T.slots && T.slots[i] ? +T.slots[i].id : 0).concat([T.libero ? +T.libero.id : 0], (T.bench || []).filter(Boolean).map(p => +p.id).sort((x, y) => x - y));
  const idsOrig = o => o.court.map(x => +x || 0).concat([+o.libero || 0], o.bench.map(Number).sort((x, y) => x - y));
  function build(A, o, pr, coach) {
    const T = A.emptyTeam();
    const pl = id => { if (!id || !A.ch(id)) return null; return pr.roster && pr.roster[id] ? A.clone(pr.roster[id]) : A.newPlayer(id); };
    o.court.forEach((id, i) => { T.slots[i + 1] = pl(id); });
    T.libero = pl(o.libero);
    const b = o.bench.map(pl).filter(Boolean); T.bench = [0, 1, 2, 3, 4, 5].map(i => b[i] || null);
    if (coach && coach.id) T.coach = A.clone(coach);
    A.migrateTeam(T); A.fixMems(T);
    return T;
  }
  // Coach einer Aufstellung: der gespeicherte Coach des Profils, der dem aus dem Mitschnitt entspricht (Art, Seltenheit, Level, PAs)
  function coachFor(A, pr, f, scan) {
    const sc = f.coachInst && f.coachInst !== '0' && scan && Array.isArray(scan.coaches) ? (scan.coachesAll || scan.coaches).find(c => c.inst === f.coachInst && c.id) : null;   // coachesAll: alle Kopien, scan.coaches ist seit 17.12. aufgeräumt (kontotake.js tidyCoaches)
    if (!sc) return null;
    const list = (pr.coaches || []).filter(y => +y.id === +sc.id); if (!list.length) return null;
    const pk = pas => JSON.stringify((pas || []).filter(p => p && HFH.paById && HFH.paById(p.t) && HFH.PA_POS.includes(p.pos)).slice(0, 5).map(p => [p.t, p.pos, (p.v || []).map(Number)]));
    const lvl = y => HFH.coachLevel ? HFH.coachLevel(y) : +y.level || 1, want = Math.max(1, Math.min(15, Math.round(+sc.level || 1)));
    const inst = list.find(y => lvl(y) === want && pk(y.pas) === pk(sc.pas)) || list.find(y => lvl(y) === want) || list[0];
    return Object.assign(A.clone(inst), {target: 'random'});
  }
  function applyTeams(cap, map, scan) {
    const A = api(); if (!A || !window.HFHKonto || !HFHKonto.formations) return 0;
    let fs = []; try { fs = HFHKonto.formations(cap); } catch (e) { return 0; }
    const S = A.S, pr = S.profiles.mine, mine = S.prof === 'mine';
    // alle Aufstellungen wie im Spiel, für den Sparplan (me/app.js): Tabs kann man umbauen und löschen, und den Mitschnitt löscht Peak nach dem Übernehmen.
    // game = die Übernahme, zu der sie gehören. Beim Teilen gehen sie nicht mit (cc/comtake.js snapOf).
    if (pr.own) pr.own.teams = {game: pr.own.game, list: fs.map(({name, court, libero, bench, uses}) => ({name, court, libero, bench, uses}))};
    fs = fs.filter(f => f.court.some(id => id && A.ch(+id))).slice(0, 8);
    if (!fs.length) return 0;
    if (mine) A.save();
    const curT = pr.teams[pr.cur], first = !pr.teams.some(t => t.game);
    const coach = curT && !curT.solo && curT.team && !curT.team.guest && curT.team.coach && curT.team.coach.id ? curT.team.coach : null;   // solo: gemessenes Team aus „Für dich“, guest: geteiltes Team, sein Coach ist nicht deiner
    let added = 0;
    for (const f of fs) {
      const o = {court: f.court.slice(0, 6).map(x => +x || 0), libero: +f.libero || 0, bench: (f.bench || []).map(Number).filter(Boolean)};
      while (o.court.length < 6) o.court.push(0);
      const nm = String(f.name || '').trim().slice(0, 24) || 'Team ' + (f.n + 1);
      const fc = coachFor(A, pr, f, scan);
      const g = {n: f.n, name: nm, orig: o, uses: f.uses || [], t: +cap.t || Date.now(), coach: fc ? fc.uid : null};
      const t = pr.teams.find(x => x.game && x.game.n === f.n);
      if (t) {
        const untouched = same(idsOf(t.team), idsOrig(t.game.orig)), moved = !same(idsOrig(o), idsOrig(t.game.orig));
        if (untouched && moved) {
          // Aufstellung im Spiel geändert, hier nichts angefasst: mitziehen. Einstellungen bleiben, Wechsel nur, wenn alle noch dabei sind.
          const old = t.team, N = build(A, o, pr, fc || old.coach), ids = new Set(idsOrig(o));
          ['liberoFor', 'attackPolicy', 'priority', 'opening', 'bondStar', 'specialty', 'autoSwitch'].forEach(k => { if (old[k] !== undefined) N[k] = A.clone(old[k]); });
          if ((old.subs || []).every(x => !x || ((!x.out || ids.has(+x.out)) && (!x.in || ids.has(+x.in))))) { N.subs = A.clone(old.subs || []); if (old.serveSub) N.serveSub = A.clone(old.serveSub); }
          t.team = N;
        }
        if (t.name === t.game.name) t.name = nm;
        t.game = g;
      } else {
        let name = nm, k = 2; while (pr.teams.some(x => x.name === name && (x.game || A.isFixedTab(x) || A.teamMembers(x.team).length))) name = (nm + ' ' + k++).slice(0, 24);
        pr.teams.push({name, team: build(A, o, pr, fc || coach), game: g}); added++;
      }
    }
    if (added) {
      // Teams aus dem Spiel zuerst (Reihenfolge wie im Spiel), dann die eigenen; leere Standard-Tabs fallen weg
      const empty = t => !t.game && !A.isFixedTab(t) && !A.teamMembers(t.team).length;
      const list = pr.teams.filter(t => t.game).sort((a, b) => a.game.n - b.game.n).concat(pr.teams.filter(t => !t.game && !empty(t)));
      const cc = list.findIndex(t => t.game && (t.game.uses || []).includes('Club Contest'));
      const keep = list.indexOf(curT);
      pr.teams = list; pr.cur = first || keep < 0 ? Math.max(0, cc) : keep;
    } else pr.cur = Math.max(0, pr.teams.indexOf(curT));
    // die drei Cheers der Club-Contest-Aufstellung (im Simulator gelten Cheers für das ganze Profil)
    try {
      const ccf = fs.find(f => (f.uses || []).includes('Club Contest')) || fs[0], ids = map && map.cheer ? (ccf.cheerNos || []).map(n => map.cheer[n]).filter(Boolean) : [];
      if (ids.length && pr.cheer && Array.isArray(pr.cheer.list)) { const own = ids.filter(id => pr.cheer.list.some(c => c.id === id && c.own)); if (own.length) pr.cheer.slots = [0, 1, 2].map(i => own[i] || null); }
    } catch (e) {}
    A.prepProfile(pr);
    if (mine) { A.loadProfile(); S.result = null; S.resultKey = null; A.save(); A.renderAll(); }
    else A.saveProfiles();
    return fs.length;
  }
  // ↺ am Tab: Aufstellung wie im Spiel (letzter Mitschnitt) wiederherstellen; Coach bleibt
  function resetTab() {
    const A = api(); if (!A) return;
    const S = A.S, t = S.teams[S.cur]; if (!t || !t.game || !t.game.orig) return;
    A.save();
    const gc = t.game.coach && (S.coaches || []).find(c => c.uid === t.game.coach);
    const T = build(A, t.game.orig, S.profiles[S.prof], gc ? Object.assign(A.clone(gc), {target: 'random'}) : S.team.coach);
    S.teams[S.cur] = Object.assign({}, S.teams[S.cur], {team: T}); S.team = T;
    S.sel = {kind: 'slot', idx: 1}; S.picking = false; S.result = null; S.resultKey = null;
    A.save(); A.renderAll();
    A.toast(HFH.tr ? HFH.tr('Original geladen') : 'Original loaded', t.name, true);
  }
  document.addEventListener('mousedown', e => { if (e.target.closest && e.target.closest('#ttGameRes, #ttGameY, #ttGameN')) e.preventDefault(); });
  document.addEventListener('click', e => {
    const c = e.target.closest ? e.target : null; if (!c) return;
    if (c.closest('#ttGameRes')) {
      const box = c.closest('.tt.edit'); if (!box) return;
      const tr = s => HFH.tr ? HFH.tr(s) : s;
      box.classList.add('ask');
      box.innerHTML = `<span class="tt-q" data-noi18n>${esc(tr('Original laden?'))}</span><button type="button" class="tt-x yes" id="ttGameY" data-noi18n>${esc(tr('Ja, laden'))}</button><button type="button" class="tt-x no" id="ttGameN" data-noi18n>${esc(tr('Abbrechen'))}</button>`;
      const y = box.querySelector('#ttGameY'); if (y) y.focus();
      return;
    }
    if (c.closest('#ttGameY')) { resetTab(); return; }
    if (c.closest('#ttGameN')) { const A = api(); if (A) A.renderCourt(); return; }
    // „Mein Account“ angeklickt: nach neuen Mitschnitten sehen
    if (c.closest('[data-prof="mine"], #accBtn')) setTimeout(() => refresh(!!c.closest('#accBtn') && Date.now() - last > 10e3), 60);
  });

  // ---------- Account-Menü ----------
  HFH.kontenRow = (a, on) => {
    if (!a.game) return '';
    const list = capsOf(a), reg = REG[regionOf(a)] || '';
    const who = [reg, a.game.instance && a.game.instance !== a.name ? a.game.instance : '', a.game.name && a.game.name !== a.name ? a.game.name : ''].filter(Boolean).join(' · ');
    const got = a.androidLocal ? tx('Lokaler Stand ', 'Local import ') + when(a.androidLocal) : a.game.capT ? tx('Stand ', 'as of ') + when(a.game.capT) : tx('noch nicht geladen', 'not loaded yet');
    let h = `<div class="acc-game${on ? ' on' : ''}" data-noi18n><span>🎮 ${esc(who || tx('Spielkonto', 'Game account'))} · ${esc(got)}</span>`;
    if (on && list.length) {
      const pin = a.game.pin && list.some(c => c.id === a.game.pin) ? a.game.pin : 0, first = newest(list);
      h += `<label>${tx('Mitschnitt', 'Capture')}<select id="accCap" aria-label="${tx('Mitschnitt wählen', 'Choose capture')}">
        ${a.androidLocal ? '<option disabled selected>' + tx('Lokalen Stand behalten', 'Keep local import') + '</option>' : ''}
        <option value=""${pin || a.androidLocal ? '' : ' selected'}>${tx('Immer der neueste', 'Always the newest')} (${esc(when(first.t))})</option>
        ${list.filter(c => c !== first || c.id === pin || unsure.has(c.id)).map(c => `<option value="${c.id}"${pin === c.id ? ' selected' : ''}>${esc(when(c.t))}</option>`).join('')}</select></label>`;
    }
    return h + '</div>';
  };
  HFH.kontenFoot = () => {
    let t = '';
    if (busy) t = tx('Suche nach neuen Mitschnitten …', 'Checking for new captures …');
    else if (note) t = note;
    else if (login === false) t = tx('Melde dich oben rechts mit Discord an. Sichere dein Konto über die Android-App oder den HFH Client.', 'Sign in with Discord (top right) and save your account using the Android app or the HFH Client.');
    else if (login && !(caps || []).length) t = tx('Noch kein Mitschnitt. Wähle auf Android „Automatisch sichern“ oder starte das Spiel über den HFH Client.', 'No capture yet. Choose “Save automatically” on Android or start the game through the HFH Client.');
    const btn = login ? `<button type="button" class="acc-ref" id="accRef"${busy ? ' disabled' : ''}>↻ ${tx('Neue Mitschnitte suchen', 'Check for new captures')}</button>` : '';
    return t || btn ? `<div class="acc-foot" data-noi18n>${t ? `<p>${esc(t)}</p>` : ''}${btn}</div>` : '';
  };
  HFH.kontenBind = root => {
    const sel = root.querySelector('#accCap');
    if (sel) { sel.addEventListener('click', e => e.stopPropagation()); sel.addEventListener('change', async () => {
      const A = api(); if (!A) return; const a = A.accCur(); if (!a.game) return;
      if (A.switchLock()) { redraw(); return; }
      const id = +sel.value || 0;
      if (A.S.prof !== 'mine') A.switchProfile('mine');
      busy = true; redraw();
      try { await importCur(id); } catch (e) { note = HFHKlar(e); A.toast(tx('Mitschnitt nicht geladen', 'Could not load the capture'), note); }
      finally { busy = false; redraw(); }
    }); }
    const rf = root.querySelector('#accRef'); if (rf) rf.addEventListener('click', e => { e.stopPropagation(); localImport = false; incoming = null; refresh(true); });
  };
  HFH.kontenSwitched = () => { if (switching) return; incoming = null; localImport = false; setTimeout(() => { if (caps) importCur().catch(e => { note = HFHKlar(e); }); else refresh(true); }, 50); };

  const css = document.createElement('style'); css.id = 'konten-css';
  css.textContent = `.acc-game{margin:0 4px 6px 34px;font-size:11.5px;color:rgba(255,255,255,.62);display:flex;flex-direction:column;gap:5px}
.acc-game.on{color:rgba(255,255,255,.8)}
.acc-game label{display:flex;align-items:center;gap:8px;font-size:12px}
.acc-game select{flex:1;min-width:0;height:30px;border-radius:7px;border:1px solid rgba(255,255,255,.2);background:#16161f;color:#fff;padding:0 6px;font:inherit;font-size:12px}
.acc-foot{margin:6px 2px 0;padding-top:8px;border-top:1px solid rgba(255,255,255,.1)}
.acc-foot p{margin:0 2px 6px;font-size:12px;line-height:1.4;color:rgba(255,255,255,.7);max-width:300px}
.acc-ref{width:100%;min-height:32px;border:1px solid rgba(255,255,255,.2);border-radius:8px;background:none;color:#fff;cursor:pointer;font:inherit;font-size:12.5px}
.acc-ref:hover{border-color:var(--accent);color:var(--accent)}
.tt .tt-g{font-style:normal;font-size:11px;margin-left:5px;opacity:.75}`;
  document.head.appendChild(css);

  window.HFHKonten = {beginAndroid, finishAndroid, mark, applyTeams, refresh, groups, resetTab};
  let n = 0; const t = setInterval(() => { if (api() || ++n > 80) { clearInterval(t); if (api()) refresh(true); } }, 300);
})();
