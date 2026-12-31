// Team-Scanner + Meine Karten (13.12.2026). Seite im Hub-Tab "Team-Scanner" (scan/).
// Übergabe an den CC-Simulator über localStorage (gleiche Herkunft):
//   "hfh:scan:handoff" = {v:2, t, name, run, est, team:{slots:{1..6:id}, libero, bench:[id..], coach}, vals:{id:{lv,R,mem,mlv,pot}}}
//                        -> cc/scantake.js legt einen Team-Tab an (mit Bank, Coach und den Werten je Spieler)
//   "hfh:own"          = deine Karten, siehe ../wiki/lib/besitz.js                         -> der CC-Simulator liest sie mit
(function () {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const ls = {get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }};

  // ---------------------------------------------------------------- Sprache (gemeinsamer Schlüssel des Hubs)
  const lang = () => { let l = null; try { l = localStorage.getItem('hfh:lang'); } catch (e) {} if (l === 'de' || l === 'en') return l; return 'en'; };   // Englisch ist Standard (13.12.2026)
  const EN = {
    brand: 'Team Scanner', brandSub: 'Photo in, team out', navTeam: 'Scan a team', navAcc: 'My cards', privacy: 'Everything happens in your browser. Your picture is not uploaded.',
    h1: 'Team Scanner', lead: 'Upload a screenshot of your lineup. The scanner finds all 7 cards, you check them, and the CC simulator plays your team and shows what makes it better.',
    dropTitle: 'Drop a screenshot here, paste it (Ctrl+V) or tap', dropHint: 'Works with: Team Lineup in the game, the Match Guess lineup, the hub\'s CC simulator. Phone and PC.',
    tryEx: 'No picture at hand? Try an example:', exGame: 'Game (Match Guess)', exCC: 'CC simulator',
    found: 'Lineup found', checkHint: 'A card is wrong? Tap it and pick the right one. Cards marked yellow are unsure.',
    goCC: 'Check and improve in the CC simulator', optRun: 'Start the simulation and the improvement search right away', optOwn: 'Add these cards to "My cards"', again: 'Another picture',
    ccNote: 'The team arrives in the simulator as a new team tab. Cards you already set up there (levels, memory, potentials) are used; all others start at level 80 with the standard skills.',
    howT: 'How it works', how1: 'The scanner looks for the 3 + 4 cards of the lineup (top: positions 1, 6, 5; bottom: libero, 2, 3, 4).', how2: 'Each card is compared with the pictures of every card from the game files, variants like Halloween or Winter Sports included.', how3: 'The CC simulator plays your team 2000 times and tries swaps, libero, positions, memories and potentials. Every suggestion shows how many percent it adds.',
    accH1: 'My cards', accLead: 'Tap every card you own in the game. The Hub builds your best team from them and tells you which card helps you most. The CC simulator uses the same list.',
    ownOf: n => `of ${n} cards`, accScan: 'Add cards from a screenshot', accClear: 'Unselect all', onlyMine: 'only mine', search: 'Search a name …',
    nextT: 'What you can do with your cards', t1: 'For you', t1d: 'Which measured teams you can already field and which card helps you most, for Club Contest and Peak.', t2: 'Improve your team', t2d: 'The Team Coach in the CC simulator tries every change with your cards.', t3: 'What to save for?', t3d: 'Which banners are worth it for your cards, with your diamonds and your pity.',
    accFast: 'With the app or the HFH Client your whole account comes here by itself.', accFastL: 'How it works', accTeam: 'Find my best team', undo: 'Undo', whoQ: 'Your CC simulator has several accounts. Which one do these cards belong to?', whoNone: 'None of them', whoSure: n => `Then this page shows the cards of the account that is open in the CC simulator, and what you tapped here (${n} card${n === 1 ? '' : 's'}) is gone. Are you sure?`, whoYes: 'Yes, drop them', whoNo: 'Back', whoChange: 'Change this answer',
    noSave: 'not saved, your browser’s storage is full or blocked', onlyJP: 'not on Global yet', cardsN: n => n === 1 ? 'card' : 'cards', tapFirst: 'Tap the cards you own', whose: n => `These are the cards of “${n}”. You pick another account in the CC simulator.`, myAcc: 'My account', allG: 'all', noneG: 'none', nrOn: n => `N and R: ${n} cards, count as yours for team suggestions`, nrOff: n => `N and R: ${n} cards`, nrChk: 'Count N and R cards as owned', soonG: n => `Not in Global yet: ${n} card${n === 1 ? '' : 's'}`,
    pickT: 'Pick a card', pickEmpty: 'Slot is empty',
    pos: p => p === 'L' ? 'Libero' : 'Pos ' + p, empty: 'empty', unsure: 'unsure', sure: 'sure', change: 'change',
    loadingData: 'Loading card pictures …', reading: 'Reading picture …', scanning: 'Finding cards …', notFound: 'No lineup found. Use a screenshot of the Team Lineup screen (all 7 cards visible).',
    modeGame: 'Game screenshot', modeCC: 'CC simulator screenshot', sureOf: (a, b) => `${a} of ${b} cards recognised with certainty`,
    sent: 'Team sent. The CC simulator opens …',
    missing: 'Strongest cards you are missing', missingHint: 'The strongest cards of the two tier lists of this site. Only cards you can already get in Global.', missingJP: 'also JP-only cards', missCC: 'Club Contest', missPeak: 'Peak Challenge',
    missCCd: (d) => `CC tier list, ${d}. Contribution = how much weaker the card's own best team would be with an N card in its place.`, missPeakd: (d) => `Peak tier list, ${d}. Points = win rate above the best N or R card on the same spot.`, contrib: 'contribution', atk: 'attack', def: 'defense', jpTeams: 'measured in Japan teams', main: 'main attacker',
    missNone: 'You own all of the strong ones.', missNew: 'New on Global and not in the Global tier list yet. Rank and contribution are from the Japan list, so do not compare them with the ones above:', missMore: 'What helps your own team most: For you › What to save for',
    ownSaved: n => `${n} cards saved.`,
    bulkAll: 'select all shown', bulkNone: 'unselect all shown', noRes: 'No card found.', scanAdd: n => `${n} ${n === 1 ? 'card' : 'cards'} from the screenshot added.`,
    benchT: 'Bench', benchHint: 'The round heads on the right of the picture. Tap to change, "+" for another player.', coachT: 'Coach', noCoach: '– no coach –',
    coachFound: 'Recognised in the picture.', coachUnsure: 'Recognised in the picture (unsure, please check).', coachNone: 'Not found in the picture, pick it here.',
    valsT: '2. Your players\' values', valsHint: 'Without level, memory and potentials the simulator uses standard values, so the percentages are only a guess. Set what your cards really have. What you already set up in the CC simulator is filled in.',
    valsAll: 'For everyone without values:', allMax: 'fully built', allMid: 'medium', allLow: 'little',
    lv: 'Level', rk: 'R', mem: 'Memory', mlv: 'Mem. Lv', pot: 'Potentials', memNone: '– none –', potNone: 'none', potHalf: 'half (guide sets, +6)', potGuide: 'full as in the guide (+12)', potCC: 'as in the CC simulator',
    srcCC: 'from the CC simulator', srcUser: 'set by you', srcDef: 'standard values', srcOcr: 'read from screenshot', benchSlot: 'Bench',
    ocrBtn: '📷 Read player pages from the game', ocrHint: 'Screenshots of the player pages (Stats, Skills, Skill Resonance, Memory, Potential), several at once. The values are filled in.',
    ocrLoad: 'Loading text recognition (once, about 7 MB) …', ocrRead: (i, n) => `Reading picture ${i} of ${n} …`, ocrNoPlayer: 'player not found in this team (scan the lineup first)',
    ocrNothing: 'no values on this page', ocrDone: n => `${n} picture(s) read. Please check the values.`,
    est: n => `<b>Estimate with standard values:</b> for ${n} player${n === 1 ? '' : 's'} nothing is set (counted as level 80, R6, no memory, no potentials). Suggestions about memories and potentials then come out too big; take the percentages as a rough direction only.`,
    estOk: '<b>All players have values.</b> The percentages are based on your settings.',
    navApp: 'App: account from the game', appH1: 'The "Fly High Hub" app for Android',
    appLead: 'At login the app reads your whole account from the game and puts it into the Hub: players with level, star and skills, legendary potentials, memories, coaches, cheers, plus diamonds, SP tickets and your SP pity for the pull planner. No typing, no screenshots.',
    appDl: '⬇ Download the app (APK, 1.3 MB)', appVer: 'phone or emulator (LDPlayer, BlueStacks)',
    appTestDl: '⬇ Test version for testers', appFail: 'Android says “App not installed”? Then a newer version is already on the phone (for example a test version): take the test version. If that does not help, the old app was signed differently: uninstall the old app first, then install again.',
    appNoteT: 'Global only, read only.', appNote: 'The app works with the Global version (Garena). It passes every packet to the game unchanged, sends nothing extra to Garena and changes nothing in the game. Unofficial fan tool, not made by Garena or the developers.',
    appStepsT: 'How it works',
    appS1: 'Download the APK and open it. Android asks once whether the browser may install apps: allow it. On an emulator (LDPlayer or BlueStacks) just drag the file into the window.',
    appS2: 'Open the app and tap "Me" at the bottom. The green button "Connect and play" does the rest.',
    appS3: 'Android asks about a VPN connection: allow it. The VPN is only for Haikyu Fly High and stays on your device.',
    appS4: 'The game starts. Log in as usual. If the game is already open, close it completely first, otherwise there is no new login.',
    appS5: 'The game shows "Fly High Hub reads along ✓" for a moment. Then your account is there: open the app again, and CC, Peak, My cards and the pull planner work with your players.',
    appArchive: 'Sign in to your Hub account in the app and choose “Save automatically” to open the last ten captures on PC too. Without a player ID, game accounts on the same device and in the same region share one archive.',
    appS6: 'After that the app reads along at every login as long as you play through it. You can switch that off under "Me", gear, "Your account in the Hub". "Read my account now" is there too.',
    appWhatT: 'What arrives in the Hub',
    appW1: 'CC simulator "My account" and Peak "My account": your best card per character (level, star, skills, memory, equipped potentials), free legendary potentials, memories, coaches, cheers.',
    appW2: '"My cards": which cards you own.',
    appW3: 'Diamond calculator and pull planner: diamonds, SP tickets and the pity of the SP banners (pulls since your last SP).',
    appPriv: 'When signed in, the Hub syncs imported data with your account. Only “Save automatically” also archives the inventory as a capture. You can turn this off in your account and delete saved entries under “All captures”.',
    appFaqT: 'Good to know', appF1: 'Japan version: not supported yet.',
    appF2: 'Nothing arrived? Close the game completely and start it again with the green button. Under "Me", gear, "Your account in the Hub", "Put it into the Hub again" brings the last read state back.',
    appF3: 'On a PC without a phone: screenshots in the Team Scanner, or the HFH-Bot scan file under CC simulator → Save & load.',
    navPots: 'My potentials', potsH1: 'My potentials', potsLead: 'Every potential of your account, every rarity: set, slot, level, main stat, each substat with its kind (% or flat) and rolls, and which player wears it.', potsFile: 'Load capture file',
    appDayT: 'What the app does for you every day',
    appD1: '"Today": what is still open in the game (Peak, Triple Clash, Exercising, Club Contest, missions), what you can collect and when the reset is. With reminders if you like, and as a widget for your home screen.',
    appD2: '"Matches": every match you play connected, with the result, morale per rally and what each of your players did. Share a match as a picture or save them all as a file for a new phone.',
    appD3: '"Team Coach": suggestions for a better team from your own cards, separate for CC and Peak.',
    appHudT: 'Overlay in the game (HFH Client on your phone)',
    appHud: 'The app keeps count on top of the game, like the HFH Client on PC. The overlay is switched on and only needs the "Display over other apps" permission once. You can set it up or switch it off under "Me", gear, "Overlay in the game". "Show an example" there lets you see what it looks like first.',
    appHud1: 'In a match: score, rally, serve, ping and morale of both teams. In Club Contest also your points with a projection and your blocks. In Club Contest and Specialty Trial also which player got the Ukai buff.',
    appHud2: 'Peak: win chance against all four opponents in Peak Challenge and for your teams in Triple Clash, as soon as you open the lobby. The number is an estimate from the simulator.',
    appHud3: 'Read only: the overlay gets a copy of the packets and does the maths on your device. It taps nothing in the game and sends nothing to Garena. Touches pass through the overlay; use the "HFH" grip to move or fold it, ✕ hides it.',
    appHud4: 'Android 15 and 16: if "Display over other apps" is greyed out, open the app info of the app, tap ⋮ at the top right and then "Allow restricted settings". The app also shows you the way itself.',
    appUpdT: 'Updates',
    appUpd: 'The app tells you about new versions when you open it, or you tap "Check for updates" under "Me", gear, "App and help". The browser then downloads the new APK: open the file and install it. Still on a version before 2.6.1? Download the APK from here once and install it over the old app. Your settings, matches and the last read state are kept.',
    appSha: 'Checksum (SHA-256):',
    appCapT: 'Record matches for research', appCap: 'Want to show what really happens on a skill, a substitution or a libero swap? In the app under "Me", gear, "Record a match for Emder", switch on "Record matches" (agree once), connect and play. Note briefly what to look for, then "Send to Emder". Only the match packets are kept (lineups with the names in the match, rallies, skills, substitutions, result), no login or account data. Only Emder can see the recordings; they help make the simulator calculate exactly like the game.'
  };
  const DE = {
    pos: p => p === 'L' ? 'Libero' : 'Pos ' + p, empty: 'leer', unsure: 'unsicher', sure: 'sicher', change: 'ändern',
    loadingData: 'Kartenbilder werden geladen …', reading: 'Bild wird gelesen …', scanning: 'Karten werden gesucht …', notFound: 'Keine Aufstellung gefunden. Nimm einen Screenshot vom Team-Lineup-Bildschirm (alle 7 Karten sichtbar).',
    modeGame: 'Screenshot aus dem Spiel', modeCC: 'Screenshot aus dem CC-Simulator', sureOf: (a, b) => `${a} von ${b} Karten sicher erkannt`,
    sent: 'Team übergeben. Der CC-Simulator öffnet sich …',
    missing: 'Die stärksten Karten, die dir fehlen', missingHint: 'Die stärksten Karten aus den beiden Tierlisten der Seite. Nur Karten, die es in Global schon gibt.', missingJP: 'auch JP-Karten', missCC: 'Club Contest', missPeak: 'Peak Challenge',
    missCCd: (d) => `CC-Tierlist vom ${d}. Beitrag = so viel schwächer wäre das eigene Bestteam der Karte mit einer N-Karte auf ihrem Platz.`, missPeakd: (d) => `Peak-Tierlist vom ${d}. Punkte = Siegquote über der besten N- oder R-Karte auf demselben Platz.`, contrib: 'Beitrag', atk: 'Angriff', def: 'Abwehr', jpTeams: 'in Japan-Teams gemessen', main: 'Hauptangreifer',
    missNone: 'Die starken hast du alle.', missNew: 'Neu in Global und noch nicht in der Global-Tierlist. Rang und Beitrag stammen aus der Japan-Liste, also nicht mit denen oben vergleichen:', missMore: 'Was deinem eigenen Team am meisten hilft: Für dich › Worauf sparen?',
    ownSaved: n => `${n} Karten gespeichert.`,
    whoQ: 'Dein CC-Simulator hat mehrere Accounts. Zu welchem gehören diese Karten?', whoNone: 'Zu keinem davon', whoSure: n => `Dann stehen hier die Karten des Accounts, der im CC-Simulator offen ist, und was du hier angetippt hast (${n} Karte${n === 1 ? '' : 'n'}), ist weg. Sicher?`, whoYes: 'Ja, verwerfen', whoNo: 'Zurück', whoChange: 'Antwort ändern',
    ownOf: n => `von ${n} Karten`, noSave: 'nicht gespeichert, der Speicher deines Browsers ist voll oder gesperrt', onlyJP: 'noch nicht in Global', cardsN: n => n === 1 ? 'Karte' : 'Karten', tapFirst: 'Tipp deine Karten an', whose: n => `Das sind die Karten von „${n}“. Einen anderen Account wählst du im CC-Simulator.`, myAcc: 'Mein Account', allG: 'alle', noneG: 'keine', nrOn: n => `N und R: ${n} Karten, zählen für Team-Vorschläge als vorhanden`, nrOff: n => `N und R: ${n} Karten`, nrChk: 'N- und R-Karten zählen als vorhanden', soonG: n => `Noch nicht in Global: ${n} Karte${n === 1 ? '' : 'n'}`,
    bulkAll: 'alle gezeigten wählen', bulkNone: 'alle gezeigten abwählen', noRes: 'Keine Karte gefunden.', scanAdd: n => `${n} ${n === 1 ? 'Karte' : 'Karten'} aus dem Screenshot hinzugefügt.`, search: 'Name suchen …',
    noCoach: '– kein Coach –', coachFound: 'Im Bild erkannt.', coachUnsure: 'Im Bild erkannt (unsicher, bitte prüfen).', coachNone: 'Im Bild nicht gefunden, hier auswählen.',
    lv: 'Level', rk: 'R', mem: 'Memory', mlv: 'Mem.-Lv', pot: 'Potentials', memNone: '– keine –', potNone: 'keine', potHalf: 'halb (Guide-Sets, +6)', potGuide: 'voll wie im Guide (+12)', potCC: 'wie im CC-Simulator',
    srcCC: 'aus dem CC-Simulator', srcUser: 'von dir eingestellt', srcDef: 'Standardwerte', srcOcr: 'aus dem Screenshot gelesen', benchSlot: 'Bank',
    ocrBtn: '📷 Detailseiten aus dem Spiel lesen', ocrHint: 'Screenshots der Spieler-Seiten (Stats, Skills, Skill Resonance, Memory, Potential), mehrere auf einmal. Die Werte werden eingetragen.',
    ocrLoad: 'Texterkennung wird geladen (einmalig, ca. 7 MB) …', ocrRead: (i, n) => `Bild ${i} von ${n} wird gelesen …`, ocrNoPlayer: 'Spieler nicht in diesem Team gefunden (zuerst die Aufstellung scannen)',
    ocrNothing: 'keine Werte auf dieser Seite', ocrDone: n => `${n} Bild(er) gelesen. Bitte die Werte kurz prüfen.`,
    est: n => `<b>Schätzung mit Standardwerten:</b> Für ${n} Spieler fehlen Angaben (gerechnet mit Level 80, R6, ohne Memory, ohne Potentials). Vorschläge zu Memories und Potentials fallen dadurch zu groß aus, nimm die Prozente nur als grobe Richtung.`,
    estOk: '<b>Alle Spieler haben Werte.</b> Die Prozente beruhen auf deinen Angaben.'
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
  const S = {meta: null, byId: {}, tiers: null, worker: null, ready: null, res: null, img: null, seq: 0, extra: null, vals: {}, own: new Set()};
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
    const [m, x] = await Promise.all([fetch('data/cards.json').then(r => r.json()), fetch('data/extra.json?v=1').then(r => r.json()).catch(() => ({mems: [], coaches: []}))]);
    S.meta = m; S.extra = x; m.cards.forEach(c => { S.byId[c.id] = c; });
  }
  function engineReady() {
    if (S.ready) return S.ready;
    S.ready = (async () => {
      await loadMeta();
      const [tmpl, ag, ac, hm, ah] = await Promise.all([fetch('data/tmpl.json').then(r => r.json()), loadImg('data/refs-game.webp'), loadImg('data/refs-cc.webp'),
        fetch('data/heads.json?v=1').then(r => r.json()).catch(() => null), loadImg('data/heads.webp?v=1').catch(() => null)]);
      const g = pixels(ag), c = pixels(ac), hp = ah && pixels(ah);
      const atlas = {game: {w: g.w, h: g.h, data: g.data}, cc: {w: c.w, h: c.h, data: c.data}}, heads = hm && hp ? {w: hp.w, h: hp.h, data: hp.data} : null;
      if (window.Worker) {
        try {
          const w = new Worker('worker.js?v=2');
          await new Promise((res, rej) => { w.onmessage = e => { if (e.data.type === 'ready') res(); else if (e.data.type === 'error') rej(new Error(e.data.msg)); }; w.onerror = e => rej(new Error(e.message || 'Worker')); w.postMessage({type: 'init', meta: S.meta, tmpl, atlas, heads, hm}); });
          S.worker = w; return;
        } catch (e) { S.worker = null; }
      }
      // ohne Worker: im Hauptfenster rechnen
      S.local = {tmpl, R: {game: HFHScan.makeRefs(atlas.game, S.meta, 'game'), cc: HFHScan.makeRefs(atlas.cc, S.meta, 'cc')}, H: heads ? HFHScan.makeHeadRefs(heads, hm) : null};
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
    return new Promise(res => setTimeout(() => res(HFHScan.scan(img, S.local.R, S.local.tmpl, {allow: allow ? new Set(allow) : null, heads: S.local.H, cards: S.meta.cards})), 30));
  }

  // ---------------------------------------------------------------- Oberfläche: Seiten
  function showPage(p) {
    if (!['team', 'account', 'pots', 'app'].includes(p)) p = 'team';
    $$('.page').forEach(s => { s.hidden = s.id !== 'pg-' + p; });
    $$('.snav [data-tab]').forEach(b => { if (b.dataset.tab === p) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    if (location.hash.slice(1) !== p) history.replaceState(null, '', '#' + p);
    if (p === 'account') { loadMeta().then(renderAcc); }
    if (p === 'pots' && window.HFHPots) HFHPots.render();
    window.scrollTo(0, 0);
  }
  $$('.snav [data-tab]').forEach(b => b.addEventListener('click', () => showPage(b.dataset.tab)));
  // test channel (app/test/update.json): only shown while it is newer than the released app
  fetch('/app/test/update.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(t => {
    const rel = 30; // versionCode of /app/Fly-High-Hub.apk
    if (!t || !(t.versionCode > rel) || !/^https:\/\/fly-high-hub\.pages\.dev\/app\/test\/[\w.-]+\.apk$/.test(t.url || '')) return;
    const a = document.getElementById('appTestDl'); a.href = new URL(t.url).pathname; a.setAttribute('download', a.href.split('/').pop());
    document.getElementById('appTestVer').textContent = String(t.versionName || '').replace(/[^\w.]/g, '');
    document.getElementById('appTest').hidden = false;
  }).catch(() => {});
  addEventListener('hashchange', () => showPage(location.hash.slice(1)));

  // ---------------------------------------------------------------- Scannen
  const prog = (f, lab) => { $('#prog').hidden = false; $('#progBar').style.width = Math.round(f * 100) + '%'; $('#progLab').textContent = lab || ''; };
  const say = (t, bad, el) => { const m = el || $('#msg'); m.hidden = !t; m.className = 'msg' + (bad ? ' bad' : ''); m.textContent = t || ''; };
  // Ein Ergebnis steht da: Die Hülle zählt es und fragt beim ersten Mal, ob es geholfen hat (hub/shell.js). Beispielbilder zählen für sich
  const fertig = (name, wo) => { try { if (parent !== window && parent.HFHWin) parent.HFHWin(name, wo); } catch (e) {} };
  async function handleFile(blob, purpose, bsp) {
    if (!blob || !/^image\//.test(blob.type || 'image/')) return;
    $(purpose === 'acc' ? '#accMsg' : '#msg').before($('#prog'));   // der Balken steht dort, wo jemand getippt hat
    say(''); if (purpose === 'acc') say('', false, $('#accMsg')); $('#result').hidden = purpose !== 'acc' ? true : $('#result').hidden;
    try {
      prog(0.02, tx('loadingData'));
      await engineReady();
      prog(0.1, tx('reading'));
      const url = URL.createObjectURL(blob), im = await loadImg(url); URL.revokeObjectURL(url);
      const px = pixels(im, 1800);
      prog(0.15, tx('scanning'));
      const res = await runScan(px);
      $('#prog').hidden = true;
      if (!res || res.meanE > 62 || res.dup >= 3 || res.slots.filter(s => s.sure).length < 2) { say(tx('notFound'), true, purpose === 'acc' ? $('#accMsg') : null); return; }
      if (purpose === 'acc') {
        const vor = S.own.size; undo = null; many(() => setze(res.slots.filter(s => !s.empty && s.cands[0] && s.cands[0].e < 55).concat(res.bench || []).map(x => x.cands[0].id).filter(Boolean), true));
        renderAcc(); say(tx('scanAdd')(S.own.size - vor), false, $('#accMsg')); fertig('scan_cards'); return;
      }
      S.img = px; S.res = res;
      res.slots.forEach(s => { s.id = s.empty ? null : s.cands[0].id; });
      res.bench = (res.bench || []).map(b => Object.assign(b, {id: b.cands[0].id}));
      res.coachId = res.coach ? res.coach.cands[0].id : null;
      S.vals = {}; prefill();
      renderResult();
      $('#result').hidden = false; $('#result').scrollIntoView({behavior: 'smooth', block: 'start'}); fertig(bsp ? 'scan_example' : 'scan', bsp ? '' : '#slots');
    } catch (e) { $('#prog').hidden = true; say(HFHKlar(e), true, purpose === 'acc' ? $('#accMsg') : null); }
  }
  const drop = $('#drop'), file = $('#file');
  drop.addEventListener('click', e => { if (e.target === file) return; file.dataset.purpose = 'team'; file.click(); });
  drop.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); file.dataset.purpose = 'team'; file.click(); } });
  file.addEventListener('change', () => { const f = file.files && file.files[0]; const p = file.dataset.purpose; file.value = ''; if (f) handleFile(f, p); });
  ['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', e => { const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (f) handleFile(f, 'team'); });
  document.addEventListener('paste', e => {
    const it = [...((e.clipboardData && e.clipboardData.items) || [])].find(i => /^image\//.test(i.type)); if (!it) return;
    e.preventDefault(); const onAcc = !$('#pg-account').hidden; handleFile(it.getAsFile(), onAcc ? 'acc' : 'team');
  });
  $$('[data-ex]').forEach(b => b.addEventListener('click', async () => { try { const r = await fetch('ex/' + b.dataset.ex + '.webp'); handleFile(await r.blob(), 'team', true); } catch (e) { say(HFHKlar(e), true); } }));
  $('#again').addEventListener('click', () => { $('#result').hidden = true; S.res = null; drop.scrollIntoView({behavior: 'smooth'}); drop.focus(); });

  // Ergebnis: Bild mit Rahmen + Liste der 7 Plätze
  function renderResult() {
    const r = S.res, im = S.img; if (!r || !im) return;
    const cv = $('#shot'), g = cv.getContext('2d'); cv.width = im.w; cv.height = im.h; g.drawImage(im.canvas, 0, 0);
    const lw = Math.max(2, im.w / 400);
    r.slots.forEach(s => {
      const b = s.box, col = !s.id ? '#a1a1b3' : s.sure ? '#46e0dc' : '#f3b33d';
      g.lineWidth = lw; g.strokeStyle = col; g.strokeRect(b.x, b.y, b.w, b.h);
      const t = tx('pos')(s.pos), fs = Math.max(12, b.w / 7); g.font = `700 ${fs}px system-ui,sans-serif`;
      const tw = g.measureText(t).width + fs * 0.6; g.fillStyle = col; g.fillRect(b.x, b.y - fs * 1.3, tw, fs * 1.3); g.fillStyle = '#111'; g.fillText(t, b.x + fs * 0.3, b.y - fs * 0.32);
    });
    (r.bench || []).forEach(b => { if (b.x !== undefined) return; g.lineWidth = lw; g.strokeStyle = b.sure ? '#46e0dc' : '#f3b33d'; g.beginPath(); g.arc(b.cx, b.cy, b.D * 0.47, 0, 7); g.stroke(); });
    if (r.coach) { const c = r.coach; g.lineWidth = lw; g.strokeStyle = c.sure ? '#46e0dc' : '#f3b33d'; g.beginPath(); g.arc(c.cx, c.cy, c.D * 0.47, 0, 7); g.stroke(); }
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
    renderBench(); renderCoach(); renderVals();
  }

  // ---------------------------------------------------------------- Bank und Coach
  function renderBench() {
    const r = S.res; if (!r) return;
    const items = r.bench.map((b, i) => { const c = S.byId[b.id]; if (!c) return ''; return `<button type="button" class="bh${b.sure === false ? ' is-unsure' : ''}" data-bench="${i}" title="${esc(c.name)}"><img src="../wiki/img/head/${c.id}.webp" alt="" style="border-color:${b.sure === false ? '' : RCOL[c.rarity]}"><small>${esc(nice(c.name))}</small></button>`; }).join('');
    $('#bench').innerHTML = items + (r.bench.length < 6 ? `<button type="button" class="bh" data-bench="${r.bench.length}" title="+"><span class="plus">+</span><small>${esc(tx('benchSlot'))}</small></button>` : '');
  }
  $('#bench').addEventListener('click', e => { const b = e.target.closest('[data-bench]'); if (b) openPick(+b.dataset.bench, 'bench'); });
  function renderCoach() {
    const r = S.res, x = S.extra; if (!r || !x) return;
    $('#coachSel').innerHTML = `<option value="">${esc(tx('noCoach'))}</option>` + x.coaches.map(c => `<option value="${c.id}"${c.id === r.coachId ? ' selected' : ''}>${esc(c.n)}</option>`).join('');
    $('#coachNote').textContent = r.coach ? (r.coach.sure ? tx('coachFound') : tx('coachUnsure')) : tx('coachNone');
  }
  $('#coachSel').addEventListener('change', e => { if (S.res) S.res.coachId = +e.target.value || null; });

  // ---------------------------------------------------------------- Werte je Spieler (Level, R, Memory, Potentials)
  // Vorbelegung aus dem Kader des offenen CC-Profils, nie aus dem geteilten Konto von jemand anderem: Das Team landet in deinem (toMine in cc/scantake.js). Sonst Standardwerte (Level 80, R6, ohne Memory/Potentials) = Schätzung
  function ccRoster() {
    const pr = ls.get('hfh-cc-sim-v1:profiles', null), cur = ls.get('hfh-cc-sim-v1:prof', null);
    const a = ls.get('hfh-cc-sim-v1:accounts', null) || {}, l = (Array.isArray(a.list) ? a.list : []).filter(Boolean), c = l.find(x => x.id === a.cur), ich = c && c.com && (l.find(x => x.id === c.com.prev && !x.com) || l.find(x => !x.com));
    const mein = ich ? (a.data || {})[ich.id] : pr && pr.mine, p = pr && (cur && cur !== 'mine' && pr[cur] || mein); return (p && p.roster) || {};
  }
  const teamIds = () => { const r = S.res; if (!r) return []; const ids = []; ['L', 1, 2, 3, 4, 5, 6].forEach(p => { const s = r.slots.find(x => x.pos === p); if (s && s.id) ids.push(s.id); }); r.bench.forEach(b => { if (b.id && !ids.includes(b.id)) ids.push(b.id); }); return ids; };
  function prefill() {
    const R = ccRoster();
    teamIds().forEach(id => {
      if (S.vals[id]) return;
      const p = R[id];
      if (p) {
        const has = !!(p.memory && p.memory.id) || !!(p.pot && p.pot.set4) || (+p.lv || 80) !== 80;
        S.vals[id] = {lv: +p.lv || 80, R: p.R != null ? +p.R : 6, mem: p.memory && p.memory.id ? +p.memory.id : 0, mlv: p.memory && p.memory.lv ? +p.memory.lv : 5, pot: p.pot && p.pot.set4 ? 'cc' : 'none', src: has ? 'cc' : 'def'};
      } else S.vals[id] = {lv: 80, R: 6, mem: 0, mlv: 5, pot: 'none', src: 'def'};
    });
  }
  const PRE = {max: {lv: 80, R: 6, pot: 'guide'}, mid: {lv: 70, R: 3, pot: 'half'}, low: {lv: 60, R: 1, pot: 'none'}};
  function renderVals() {
    const r = S.res; if (!r || !S.meta) return;
    prefill();
    const mems = (S.extra && S.extra.mems) || [], RO = ['SP', 'UR', 'SSR', 'SR', 'R', 'N'];
    const ids = teamIds(), benchIds = new Set(r.bench.map(b => b.id));
    $('#vals').innerHTML = ids.map(id => {
      const c = S.byId[id], v = S.vals[id]; if (!c || !v) return '';
      const ml = mems.filter(m => m.p === c.pos).sort((a, b) => RO.indexOf(a.r) - RO.indexOf(b.r) || (window.hfhRelIdx ? window.hfhRelIdx(a.id % 10000) - window.hfhRelIdx(b.id % 10000) : 0) || a.id - b.id);   // nach Erscheinen (relorder.js)
      const src = v.src === 'cc' ? tx('srcCC') : v.src === 'user' ? tx('srcUser') : v.src === 'ocr' ? tx('srcOcr') : tx('srcDef');
      const slot = r.slots.find(s => s.id === id), where = slot ? tx('pos')(slot.pos) : tx('benchSlot');
      return `<div class="vr src-${v.src}" data-v="${id}">
        <img src="${imgUrl(id)}" alt="">
        <span class="vn"><b>${esc(nice(c.name))}</b><small>${esc(where)} · ${c.rarity} · ${esc(c.pos)} · ${esc(src)}</small></span>
        <label>${esc(tx('lv'))}<input type="number" min="1" max="80" step="1" data-k="lv" value="${v.lv}"></label>
        <label>${esc(tx('rk'))}${v.sk ? ` <small title="Skills">(${['S1', 'S2', 'S3', 'S4'].map(k => v.sk[k]).join('/')})</small>` : ''}<select data-k="R">${(/^(R|N)$/.test(c.rarity) ? [0, 1, 2, 3] : [0, 1, 2, 3, 4, 5, 6]).map(n => `<option value="${n}"${n === Math.min(v.R, /^(R|N)$/.test(c.rarity) ? 3 : 6) ? ' selected' : ''}>R${n}</option>`).join('')}</select></label>
        <label class="m">${esc(tx('mem'))}<select data-k="mem"><option value="0">${esc(tx('memNone'))}</option>${ml.map(m => `<option value="${m.id}"${m.id === v.mem ? ' selected' : ''}>${esc(m.r + ' · ' + m.n)}</option>`).join('')}</select></label>
        <label>${esc(tx('mlv'))}<select data-k="mlv"${v.mem ? '' : ' disabled'}>${[1, 2, 3, 4, 5].map(n => `<option value="${n}"${n === v.mlv ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
        <label class="p">${esc(tx('pot'))}<select data-k="pot">${(v.pot === 'cc' ? ['cc'] : []).concat(['none', 'half', 'guide']).map(k => `<option value="${k}"${k === v.pot ? ' selected' : ''}>${esc(tx(k === 'cc' ? 'potCC' : k === 'none' ? 'potNone' : k === 'half' ? 'potHalf' : 'potGuide'))}</option>`).join('')}</select></label>
      </div>`;
    }).join('');
    renderEst();
  }
  function renderEst() {
    const ids = teamIds(), n = ids.filter(id => S.vals[id] && S.vals[id].src === 'def').length, box = $('#estNote');
    box.hidden = false; box.className = 'est' + (n ? '' : ' ok'); box.innerHTML = n ? tx('est')(n) : tx('estOk');
  }
  $('#vals').addEventListener('change', e => {
    const row = e.target.closest('[data-v]'), k = e.target.dataset.k; if (!row || !k) return;
    const v = S.vals[+row.dataset.v]; if (!v) return;
    let val = e.target.value; if (k !== 'pot') val = +val; if (k === 'lv') val = Math.max(1, Math.min(80, val || 80));
    v[k] = val; v.src = 'user'; if (k === 'R') v.sk = null;
    row.className = 'vr src-user'; const ml = row.querySelector('[data-k="mlv"]'); if (ml) ml.disabled = !v.mem;
    row.querySelector('.vn small').textContent = row.querySelector('.vn small').textContent.replace(/[^·]*$/, ' ' + tx('srcUser'));
    renderEst();
  });
  // ---------------------------------------------------------------- Detailseiten aus dem Spiel (Texterkennung, ocr.js)
  const RES_NEED = r => /^(R|N)$/.test(r) ? [5, 7, 9] : [4, 6, 8, 10, 12, 14];   // wie RES_RULES im CC-Simulator
  const rOfSum = (rar, n) => RES_NEED(rar).filter(t => n >= t).length;
  $('#ocrBtn').addEventListener('click', () => $('#ocrFile').click());
  $('#ocrFile').addEventListener('change', async () => {
    const files = [...($('#ocrFile').files || [])]; $('#ocrFile').value = ''; if (!files.length || !S.res) return;
    const log = $('#ocrLog'); log.hidden = false; log.innerHTML = '';
    const add = (t, bad) => { const li = document.createElement('li'); li.textContent = t; if (bad) li.className = 'bad'; log.appendChild(li); return li; };
    const st = add(tx('ocrLoad'));
    try { await HFHOcr.ready(); } catch (e) { st.textContent = HFHKlar(e); st.className = 'bad'; return; }
    const cards = teamIds().map(id => S.byId[id]).filter(Boolean), mems = (S.extra && S.extra.mems) || [];
    let last = null, n = 0;
    for (let i = 0; i < files.length; i++) {
      st.textContent = tx('ocrRead')(i + 1, files.length);
      try {
        const url = URL.createObjectURL(files[i]), im = await loadImg(url); URL.revokeObjectURL(url);
        const r = await HFHOcr.read(im, {cards, mems});
        const id = r.id || last, c = id && S.byId[id];
        if (!c) { add(`${files[i].name}: ${tx('ocrNoPlayer')}${r.name ? ' („' + r.name + '“)' : ''}`, true); continue; }
        last = id; prefill(); const v = S.vals[id], f = r.f || {}, got = [];
        if (f.lv) { v.lv = f.lv; got.push('Lv ' + f.lv); }
        if (f.skills && f.skills.length === 4) { const sk = {}; f.skills.forEach(([a], j) => { sk['S' + (j + 1)] = a; }); v.sk = sk; v.R = rOfSum(c.rarity, f.skills.reduce((x, [a]) => x + a, 0)); got.push('Skills ' + f.skills.map(x => x[0]).join('/') + ' → R' + v.R); }
        else if (f.skillSum != null) { v.R = rOfSum(c.rarity, f.skillSum); v.sk = null; got.push((lang() === 'de' ? 'Skillstufe gesamt ' : 'total skill level ') + f.skillSum + ' → R' + v.R); }
        if (f.mem !== undefined) { v.mem = f.mem || 0; if (f.mlv) v.mlv = f.mlv; const m = mems.find(x => x.id === f.mem); got.push('Memory ' + (f.mem ? (m ? m.n : f.mem) + (f.mlv ? ' Lv ' + f.mlv : '') : '–')); }
        if (f.pot) { v.pot = f.pot; got.push('Potentials ' + (f.pot === 'none' ? '–' : (f.sets || []).join(', ') || f.pot)); }
        if (got.length) { v.src = 'ocr'; n++; add(`${nice(c.name)}: ${got.join(' · ')}`); }
        else add(`${nice(c.name)}: ${tx('ocrNothing')}`, !/bond|manage/.test(r.kind || ''));
      } catch (e) { add(files[i].name + ': ' + HFHKlar(e), true); }
    }
    st.textContent = tx('ocrDone')(n);
    renderVals();
  });
  $$('[data-all]').forEach(b => b.addEventListener('click', () => {
    const p = PRE[b.dataset.all]; teamIds().forEach(id => { const v = S.vals[id]; if (v && v.src === 'def') Object.assign(v, p, {src: 'user'}); }); renderVals();
  }));

  // Karten-Auswahl
  let pickIdx = -1, pickKind = 'slot';
  function cardTile(c, on) { return `<button type="button" class="card${on ? ' on' : ''}" data-id="${c.id}" style="--rc:${RCOL[c.rarity]}" title="${esc(c.name)}"><img src="${imgUrl(c.id)}" alt="" loading="lazy"><span><b>${esc(nice(c.name))}</b><small>${c.rarity} · ${esc(c.pos)}</small></span></button>`; }
  function openPick(i, kind) {
    pickIdx = i; pickKind = kind || 'slot'; const s = pickKind === 'bench' ? (S.res.bench[i] || {cands: [], id: null}) : S.res.slots[i];
    $('#pickSug').innerHTML = s.cands.slice(0, 5).map(c => S.byId[c.id]).filter(Boolean).map(c => cardTile(c, c.id === s.id)).join('');
    $('#pickQ').value = ''; fillPick(); $('#pick').hidden = false; $('#pickQ').focus();
  }
  function fillPick() {
    const q = $('#pickQ').value.trim().toLowerCase();
    const list = S.meta.cards.filter(c => !q || c.name.toLowerCase().includes(q) || (c.school || '').toLowerCase().includes(q));
    $('#pickGrid').innerHTML = list.length ? list.map(c => cardTile(c, S.res && pickKind === 'slot' && S.res.slots[pickIdx] && S.res.slots[pickIdx].id === c.id)).join('') : `<p class="muted">${esc(tx('noRes'))}</p>`;
  }
  const closePick = () => { $('#pick').hidden = true; };
  $('#pickQ').addEventListener('input', fillPick);
  $('#pickX').addEventListener('click', closePick);
  $('#pick').addEventListener('click', e => { if (e.target.id === 'pick') closePick(); const b = e.target.closest('[data-id]'); if (!b) return;
    if (pickKind === 'bench') { const B = S.res.bench; if (B[pickIdx]) Object.assign(B[pickIdx], {id: +b.dataset.id, sure: true}); else B.push({id: +b.dataset.id, cands: [], sure: true, x: 0}); }
    else { const s = S.res.slots[pickIdx]; s.id = +b.dataset.id; s.sure = true; }
    closePick(); renderResult(); });
  $('#pickEmpty').addEventListener('click', () => { if (pickKind === 'bench') S.res.bench.splice(pickIdx, 1); else { const s = S.res.slots[pickIdx]; s.id = null; s.sure = true; } closePick(); renderResult(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#pick').hidden) closePick(); });

  // Übergabe an den CC-Simulator
  $('#goCC').addEventListener('click', () => {
    const r = S.res; if (!r) return;
    const slots = {}; let libero = null;
    r.slots.forEach(s => { if (s.pos === 'L') libero = s.id || null; else slots[s.pos] = s.id || null; });
    const d = new Date(), z = n => String(n).padStart(2, '0');
    const ids = teamIds(), vals = {}; ids.forEach(id => { const v = S.vals[id]; if (v) vals[id] = {lv: v.lv, R: v.R, sk: v.sk || null, mem: v.mem || null, mlv: v.mlv, pot: v.pot, src: v.src}; });
    const est = ids.filter(id => S.vals[id] && S.vals[id].src === 'def').length, bench = r.bench.map(b => b.id).filter(id => id && !Object.values(slots).includes(id) && id !== libero).slice(0, 6);
    try { sessionStorage.setItem('hfh:scan:handoff', JSON.stringify({v: 2, t: Date.now(), name: 'Scan ' + z(d.getHours()) + ':' + z(d.getMinutes()), run: $('#optRun').checked, est, team: {slots, libero, bench, coach: r.coachId || null}, vals})); } catch (e) {}
    if ($('#optOwn').checked) setze(r.slots.map(s => s.id).filter(Boolean).concat(bench), true);
    say(tx('sent')); goHub('#cc/lineup');   // im selben Tab: nur er sieht die Übergabe
  });

  // ---------------------------------------------------------------- Meine Karten
  // Eine Liste für alle Seiten und den CC-Simulator (../wiki/lib/besitz.js): Markiert ist hier, was überall zählt, auch wenn jemand es im Simulator eingetragen hat
  const lies = () => { S.own = new Set([...HFHBesitz.liste().alle].filter(id => S.byId[id])); }, setze = (ids, an) => { HFHBesitz.setze(ids, an); lies(); };
  const RARS = ['SP', 'UR', 'SSR', 'SR', 'R', 'N'];
  let accRar = new Set(), accOnly = false, missJP = false;
  function accList() {
    const q = ($('#accQ').value || '').trim().toLowerCase(), sc = $('#accSchool').value;
    return S.meta.cards.filter(c => (!accRar.size || accRar.has(c.rarity)) && (!sc || c.school === sc) && (!accOnly || S.own.has(c.id)) && (!q || c.name.toLowerCase().includes(q)))
      .sort((a, b) => RARS.indexOf(a.rarity) - RARS.indexOf(b.rarity) || (window.hfhRelIdx ? window.hfhRelIdx(a.id) - window.hfhRelIdx(b.id) : 0) || a.id - b.id);
  }
  // Nach Seltenheit in Gruppen, am Handy vier Karten je Reihe. Zugeklappt darunter, solange niemand filtert: was es in Global noch nicht gibt (außer für JP-Spieler)
  // und N und R, denn die zählen für Team-Vorschläge ohnehin als vorhanden (derselbe Haken wie auf „Für dich“)
  const prefs = () => ls.get('hfhme:prefs', {}) || {}, nrOwn = () => prefs().nr !== false, offen = {};
  const plan = new Map(((window.HFH_REL || {}).chars || []).map(c => [c.id, c.gl])), kommt = id => plan.has(id) && !(plan.get(id) && plan.get(id) <= new Date().toISOString().slice(0, 16));
  const accTile = c => { const on = S.own.has(c.id); return `<button type="button" class="card${on ? ' on' : ''}" data-id="${c.id}" aria-pressed="${on}" style="--rc:${RCOL[c.rarity]}" title="${esc(c.name)}"><img src="${imgUrl(c.id)}" alt="" width="117" height="150" loading="lazy"><i>${esc(c.pos)}</i>${kommt(c.id) ? `<em title="${esc(tx('onlyJP'))}">JP</em>` : ''}<span><b>${esc(nice(c.name).split(' · ')[0])}</b><small>${esc(variant(c.name) || c.school || '')}</small></span></button>`; };
  const group = (r, l) => `<section class="cg" data-grp="${r}" style="--rc:${RCOL[r]}"><div class="cg-h"><h2>${r}</h2><span class="small muted" data-grpn></span><button type="button" class="lnk" data-grpall></button></div><div class="cgrid">${l.map(accTile).join('')}</div></section>`;
  function renderAcc() {
    if (!S.meta) return; lies();
    $('#accRar').innerHTML = RARS.map(r => `<button type="button" class="chip${accRar.has(r) ? ' on' : ''}" data-rar="${r}" aria-pressed="${accRar.has(r)}" style="--rc:${RCOL[r]}">${r}</button>`).join('');
    const sel = $('#accSchool'), cur = sel.value, schools = [...new Set(S.meta.cards.map(c => c.school).filter(Boolean))].sort();
    sel.innerHTML = `<option value="">${lang() === 'de' ? 'alle Schulen' : 'all schools'}</option>` + schools.map(s => `<option${s === cur ? ' selected' : ''}>${esc(s)}</option>`).join('');
    const list = accList(), filter = !!(accRar.size || cur || accOnly || $('#accQ').value.trim()), jp = filter || HFHBesitz.region() === 'jp' || S.meta.cards.some(c => kommt(c.id) && S.own.has(c.id)) ? [] : list.filter(c => kommt(c.id));
    const nr = filter ? [] : list.filter(c => c.rarity === 'N' || c.rarity === 'R'), haupt = list.filter(c => !jp.includes(c) && !nr.includes(c)), groups = l => RARS.map(r => [r, l.filter(c => c.rarity === r)]).filter(x => x[1].length).map(x => group(...x)).join('');
    const mehr = (k, l, t, vor = '') => l.length ? `<details class="cg-more" data-mehr="${k}"${offen[k] ? ' open' : ''}><summary>${esc(t)}</summary>${vor}${groups(l)}</details>` : '', nrText = () => tx(nrOwn() ? 'nrOn' : 'nrOff')(nr.length);
    // „alle gezeigten“ nur, wenn etwas gefiltert ist: sonst stände da ein Tipp, der alle Karten abwählt
    $('#accBulk').hidden = !filter || !list.length; $('#accBulk').innerHTML = `<button type="button" class="lnk" data-bulk="1">${esc(tx('bulkAll'))}</button> · <button type="button" class="lnk" data-bulk="0">${esc(tx('bulkNone'))}</button>`;
    $('#accGrid').innerHTML = list.length ? groups(haupt) + mehr('jp', jp, tx('soonG')(jp.length)) + mehr('nr', nr, nrText(), `<p><label class="opt"><input type="checkbox" id="accNr"${nrOwn() ? ' checked' : ''}> ${esc(tx('nrChk'))}</label></p>`) : `<p class="muted">${esc(tx('noRes'))}</p>`;
    $$('#accGrid details').forEach(d => d.addEventListener('toggle', () => { offen[d.dataset.mehr] = d.open; }));
    const h = $('#accNr'); if (h) h.addEventListener('change', () => { ls.set('hfhme:prefs', Object.assign(prefs(), {nr: h.checked})); h.closest('details').querySelector('summary').textContent = nrText(); });
    accCount(); renderMissing();
    // Mehrere Accounts im CC-Simulator: Wessen Karten sind das? Weiß es niemand (eine Liste von vor dem 24.12.2026), fragt die Seite, denn zwei Spielkonten dürfen sich nicht mischen
    const k = HFHBesitz.wessen(), w = $('#accWho'), knopf = (id, t) => `<button type="button" class="btn" data-acc="${esc(id)}">${esc(t)}</button>`; w.hidden = !k;
    if (k) w.innerHTML = k.frage && sicher ? `${esc(tx('whoSure')(S.own.size))} <span>${knopf('', tx('whoYes'))}<button type="button" class="btn" data-who="0">${esc(tx('whoNo'))}</button></span>` : k.frage ? `${esc(tx('whoQ'))} <span>${k.frage.map(a => knopf(a.id, a.name || tx('myAcc'))).join('')}${knopf('', tx('whoNone'))}</span>` : esc(tx('whose')(k.name || tx('myAcc'))) + (antwort && antwort.geht() ? ` <button type="button" class="lnk" data-who="1">${esc(tx('whoChange'))}</button>` : '');
  }
  // Zahlen und Häkchen nach jedem Antippen, ohne die Bilder neu zu zeichnen
  function accCount() {
    if (!S.meta) return;   // die Karten laden noch
    $$('#accGrid [data-id]').forEach(b => { const on = S.own.has(+b.dataset.id); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    $$('#accGrid .cg').forEach(g => { const l = [...g.querySelectorAll('[data-id]')], n = l.filter(b => S.own.has(+b.dataset.id)).length, all = n === l.length; g.querySelector('[data-grpn]').textContent = `${n} / ${l.length}`;
      const b = g.querySelector('[data-grpall]'); b.textContent = tx(all ? 'noneG' : 'allG'); b.setAttribute('aria-label', `${g.dataset.grp}: ${tx(all ? 'noneG' : 'allG')}`); });
    const n = S.own.size; $('#ownN').textContent = n; $('#ownOf').textContent = tx('ownOf')(S.meta.cards.length); $('#accN').textContent = n || ''; $('#accNt').textContent = (n ? tx('cardsN')(n) : tx('tapFirst')) + (HFHBesitz.fluechtig() ? ' · ' + tx('noSave') : '');
    $('#accTeam').disabled = !n; $('#accUndo').hidden = !undo;
  }
  // Viele Karten auf einmal: Ein falscher Tipp darf die Liste nicht kosten, darum geht es bis zum nächsten Antippen zurück
  let undo = null, antwort = null, sicher = false;   // antwort = der Weg zurück zur Frage, wem die Karten gehören. sicher = fragt gerade nach, bevor die angetippte Liste weg ist
  const gleich = (a, b) => a.size === b.size && [...a].every(id => b.has(id));
  const many = f => { const vor = undo || HFHBesitz.merke(); f(); undo = gleich(vor.alle, HFHBesitz.liste().alle) ? null : vor; accCount(); renderMissing(); };   // zweimal getippt: zurück geht es zum Stand vor dem ersten Mal
  // Beide Tierlisten kommen aus me/data.js, das bei jedem neuen Stand von selbst neu gebaut wird (tools/me/build.cjs). Bis 24.12.2026 lag hier eine eigene Kopie vom 11.11.
  const loadTiers = () => S.tiers || (S.tiers = new Promise(res => { const s = document.createElement('script'); s.src = '../me/data.js'; s.onload = () => res(window.HFHME || null); s.onerror = () => { S.tiers = null; res(null); }; document.head.append(s); }));
  // Je Modus die acht stärksten Karten, die es schon gibt und die nicht in „Meine Karten“ stehen. CC: nach Rang, darin nach Beitrag, aber nur mit Beitrag: Sugawara (After-School) hat Rang S,
  // weil er im stärksten Team kurz mitspielt, mit einer N-Karte an seiner Stelle bliebe es gleich stark. Peak: die bessere Seite zählt
  function missing(D) {
    const now = new Date().toISOString().slice(0, 16), rel = new Map(D.rel.chars.map(c => [c[0], c])), RANG = 'SABCDEF';
    // SP und UR erst ab ihrem ersten Banner, alle anderen gibt es immer
    const out = (id, reg) => { const d = rel.get(id)[reg === 'gl' ? 1 : 2]; return d && d <= now; };
    const want = id => S.byId[id] && !S.own.has(id) && !(nrOwn() && /^[NR]$/.test(S.byId[id].rarity)) && (!rel.has(id) || out(id, 'gl') || (missJP && out(id, 'jp')));
    // neu = in Global schon da, aber noch nicht in der Global-Tierliste. Ihr Wert zählt in Prozent vom stärksten Team in Japan, deshalb stehen sie für sich
    const gl = new Set(D.cc.gl.map(x => x[0])), top8 = (l, n) => l.filter(x => 'SAB'.includes(x[1]) && x[3] >= 1 && want(x[0])).sort((a, b) => RANG.indexOf(a[1]) - RANG.indexOf(b[1]) || b[3] - a[3]).slice(0, n).map(x => ({id: x[0], t: x[1], b: x[3], main: x[8] === x[0]}));
    const cc = top8(missJP ? D.cc.jp : D.cc.gl, 8), neu = missJP ? [] : top8(D.cc.jp.filter(x => !gl.has(x[0])), 4);
    const P = D.peakTier, cut = P ? Object.entries(P.cut).sort((a, b) => b[1] - a[1]) : [], tier = v => (cut.find(c => v >= c[1]) || ['F'])[0], top = e => Math.max(e[2] == null ? -99 : e[2], e[3] == null ? -99 : e[3]);
    const peak = P ? P.list.filter(e => 'SAB'.includes(tier(top(e))) && want(e[0])).sort((a, b) => top(b) - top(a)).slice(0, 8).map(e => ({id: e[0], t: tier(top(e)), jp: !e[1], a: e[2], d: e[3], ta: e[2] == null ? '' : tier(e[2]), td: e[3] == null ? '' : tier(e[3])})) : [];
    return {cc, neu, peak};
  }
  async function renderMissing() {
    let box = $('#missing'); if (!box) { box = document.createElement('section'); box.id = 'missing'; box.className = 'next'; box.hidden = true; $('#accGrid').after(box); }
    const D = await loadTiers(); if (!D || !D.cc || !D.rel) { box.hidden = true; return; }
    const M = missing(D), de = lang() === 'de', num = v => (v > 0 ? '+' : '') + String(v).replace('.', de ? ',' : '.').replace('-', '−');
    const row = (x, line) => { const c = S.byId[x.id]; return `<div class="mrow" data-card="${x.id}"><img src="${imgUrl(c.id)}" alt="" loading="lazy" style="--rc:${RCOL[c.rarity]}"><span class="tt t-${x.t}">${x.t}</span><span class="mn"><b>${esc(nice(c.name))}</b><small>${c.rarity} · ${esc(c.pos)}</small><span class="small">${esc(line)}</span></span></div>`; };
    const col = (m, title, hint, rows, more = '') => `<div data-miss="${m}"><h3>${esc(title)}</h3><p class="small muted">${esc(hint)}</p><div class="miss">${rows.join('') || `<p class="muted">${esc(tx('missNone'))}</p>`}</div>${more}</div>`;
    const ccRow = x => row(x, `${tx('contrib')} ${num(x.b).replace('+', '')} %${x.main ? ' · ' + tx('main') : ''}`);
    box.innerHTML = `<h2>${esc(tx('missing'))}</h2><p class="small muted">${esc(tx('missingHint'))} <label class="opt"><input type="checkbox" id="missJP"${missJP ? ' checked' : ''}> ${esc(tx('missingJP'))}</label></p>
      <div class="miss2">${col('cc', tx('missCC'), tx('missCCd')(D.cc.date), M.cc.map(ccRow), M.neu.length ? `<p class="small muted">${esc(tx('missNew'))}</p><div class="miss neu">${M.neu.map(ccRow).join('')}</div>` : '')}${D.peakTier ? col('peak', tx('missPeak'), tx('missPeakd')(D.peakTier.date), M.peak.map(x => row(x, [x.ta && `${tx('atk')} ${x.ta} ${num(x.a)}`, x.td && `${tx('def')} ${x.td} ${num(x.d)}`, x.jp && tx('jpTeams')].filter(Boolean).join(' · ')))) : ''}</div>
      <p><a href="../#me/save" target="_top">${esc(tx('missMore'))}</a></p>`;
    box.hidden = false;
    $('#missJP').addEventListener('change', e => { missJP = e.target.checked; renderMissing(); });
  }
  $('#accGrid').addEventListener('click', e => {
    const g = e.target.closest('[data-grpall]'), b = e.target.closest('[data-id]');
    if (g) { const ids = [...g.closest('.cg').querySelectorAll('[data-id]')].map(x => +x.dataset.id), all = ids.every(id => S.own.has(id)); many(() => setze(ids, !all)); return; }
    if (!b) return; const id = +b.dataset.id; setze([id], !S.own.has(id)); undo = null; accCount(); renderMissing(); });
  $('#accUndo').addEventListener('click', () => { if (!undo) return; HFHBesitz.zurueck(undo); undo = null; renderAcc(); $('#accTeam').focus({preventScroll: true}); });
  $('#accRar').addEventListener('click', e => { const b = e.target.closest('[data-rar]'); if (!b) return; const r = b.dataset.rar; if (accRar.has(r)) accRar.delete(r); else accRar.add(r); renderAcc(); });
  $('#accSchool').addEventListener('change', renderAcc);
  $('#accQ').addEventListener('input', renderAcc);
  $('#accOnly').addEventListener('change', e => { accOnly = e.target.checked; renderAcc(); });
  $('#accBulk').addEventListener('click', e => { const b = e.target.closest('[data-bulk]'); if (!b) return; const l = accList(); many(() => setze(l.map(c => c.id), b.dataset.bulk === '1')); if (accOnly) renderAcc(); });
  $('#accClear').addEventListener('click', () => { many(() => setze([...HFHBesitz.liste().alle], false)); if (accOnly) renderAcc(); });
  $('#accScan').addEventListener('click', () => { file.dataset.purpose = 'acc'; file.click(); });
  $('#accWho').addEventListener('click', e => { const b = e.target.closest('[data-acc], [data-who]'); if (!b) return; const frag = () => { renderAcc(); const x = $('#accWho button'); if (x) x.focus({preventScroll: true}); };
    if (b.dataset.who === '1') { if (antwort) antwort.zurueck(); antwort = undo = null; return frag(); }
    if (b.dataset.who === '0') { sicher = false; return frag(); }
    if (!b.dataset.acc && !sicher && S.own.size) { sicher = true; return frag(); }
    sicher = false; undo = null; antwort = HFHBesitz.gehoert(b.dataset.acc); renderAcc(); $('#accTeam').focus({preventScroll: true}); });
  const inHub = () => { try { return window.parent !== window && !!window.parent.document.getElementById('main'); } catch (e) { return false; } }, goHub = h => { if (inHub()) window.parent.location.hash = h; else location.href = '../' + h; };
  // Der CC-Simulator sucht sofort ein Team daraus (cc/scantake.js). Vorher muss klar sein, in welchem Account
  $('#accTeam').addEventListener('click', () => {
    const frage = $('#accWho [data-acc]'); if (frage) { $('#accWho').scrollIntoView({block: 'center'}); frage.focus({preventScroll: true}); return; }
    try { sessionStorage.setItem('hfh:quick', JSON.stringify({t: Date.now(), reg: HFHBesitz.region()})); } catch (e) {} goHub('#cc/lineup');
  });

  // ---------------------------------------------------------------- Start
  applyLang();
  addEventListener('storage', e => { if (e.key === 'hfh:lang') applyLang(); if (!e.key || e.key === 'hfh:own') undo = null; if (/^$|^hfh:own$|^hfhme:prefs$|^hfh-cc-sim-v1:(profiles|accounts|gameVer)$/.test(e.key || '')) renderAcc(); });
  showPage(location.hash.slice(1) || 'team');
  // Kartenbilder schon mal im Hintergrund laden, damit der erste Scan schneller geht
  setTimeout(() => { engineReady().catch(() => {}); }, 400);
})();
