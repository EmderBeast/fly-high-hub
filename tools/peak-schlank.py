#!/usr/bin/env python3
"""Peak-Seite schlanker machen (08.12.2026, in Teilen seit 23.12.2026), Gegenstück zu tools/cc-schlank.py.

Die Peak-Dateien kommen aus der claude.ai-Zeit, in der alles in EINER Datei stecken musste. Auf Cloudflare geht das besser. Das Skript
macht folgende Dinge, alle ohne Inhalte zu ändern. Mehrfach ausführen ist harmlos (ist nichts mehr zu tun, ändert sich nichts). Nach
jedem neuen Peak-Stand vom PC einmal laufen lassen:

    python3 tools/peak-schlank.py            schreiben
    python3 tools/peak-schlank.py --check    nichts schreiben; Exit 1, wenn es etwas zu tun gäbe (prüft tools/hub/leicht-peak-test.cjs)

1. Bilder: alle data:-Bilder ab 1 KB aus peak/index.html und den Dateien der Liste FILES werden echte Dateien cc/img/x/<hash>.<endung>,
   in der Seite steht nur noch der Pfad. Sie laden erst, wenn sie gebraucht werden, und bleiben im Cache. Kleinere bleiben eingebettet
   (eine Anfrage kostet mehr als sie spart). Bilder von 1 bis 2 KB waren bis 23.12.2026 eingebettet und hielten mit 27 KB die erste
   Zeichnung auf; damit sie ohne Netz weiter in jeder Ansicht da sind, holt der Lader sie im Leerlauf. Für große PNG steht der Name der
   WebP-Fassung ohne Verlust da (Tabelle in tools/gemeinsam.py). Die Bilder der Meta-Teams (peak-hb.js) laden erst, wenn das Team
   aufgeklappt ist.
   Gemeinsam mit der CC-Seite: Beide Seiten zeigen viele gleiche Bilder. Darum liegen auch die Bilder von Peak in cc/img/x/ (dorthin
   schreibt tools/cc-schlank.py, Name = Prüfsumme) und die großen Karten- und Memory-Bilder nur in cc/img/: gleiche Adresse = der
   Browser lädt sie einmal. Alte Adressen /peak/img/x/… leitet _redirects weiter; eine Datei, die noch in peak/img/x/ liegt, wäre
   dadurch verdeckt, das Skript räumt sie um.

2. Halbbilder der Karten: einzeln aus wiki/img/half/<id>.webp (gleiche Größe wie die Zelle im Sammelbild) statt aus 21 Sammelbildern mit je
   8 Spielern. Eine Aufstellung lädt damit ihre 14 Karten statt 6 Bilder zu je 115 KB. Das Skript stellt nur die Tabelle HFH.HALF um;
   ein Spieler ohne Einzelbild bleibt im Sammelbild (peak/img/half-*.webp).

3. Spieldaten und Meta-Teams: window.HFH_RAW → peak/data/raw.<hash>.js. window.PEAK_META → peak/peak-meta-base.js (Grundstand); die Seite
   lädt statt Grundstand + peak-meta-li, -time, -sub-fix, -res, -cal den fertig zusammengerechneten Stand peak/data/meta.<hash>.js (ein
   Drittel der Menge). Nach jeder Änderung an einer dieser Dateien das Skript laufen lassen. Beide Dateien bleiben im Browser, solange
   sich die Daten nicht ändern. Die Spieldaten sind dichter geschrieben (Grundwerte und Skills spaltenweise, ein Viertel weniger zu laden) und
   setzen sich beim Laden selbst zusammen. Werkzeuge lesen die Seite über tools/peak-seite.cjs: dort steht wieder alles an seinem alten Platz.

4. Teile: die Seite lädt zuerst nur, was der erste Blick braucht. Die Dateien der anderen Ansichten (Liste TEILE unten) kommen mit ihrer
   Ansicht oder ihrem Knopf und im Leerlauf der Reihe nach. Das macht der Lader tools/peak/lader.js, den das Skript mit der Liste an
   den Anfang der Seite setzt (HFH.start, HFH.teil, HFH.warteAuf, HFH.lazy); dazu die Stellen der Seite, die darauf warten (Liste
   SEITE). Dateien, die nicht in der Liste stehen, lädt die Seite weiter gleich mit. Die Buff-Bilder aus art.js, die nur das spielbare
   Match zeigt, gehören als peak/data/buff.<hash>.js zu dessen Teil.
   Das Inventar (peak-inv.js) läuft gleich mit, wenn im Browser eines eingetragen ist; sonst kommt es direkt nach der ersten Zeichnung
   (Teil „gleich“), für die ein leeres reicht.
   Im Leerlauf holt der Lader auch Bilder: die kleinen aus Punkt 1, die Knöpfe, die der Meta-Seite und so viele Karten wie früher mit den
   Sammelbildern (HFH.vorratBilder). Bis 23.12.2026 lagen die im Browser, weil die Seite vor jeder Ansicht zuerst Meta zeichnete; ohne den
   Vorrat fehlten sie jetzt ohne Netz.
   Zwei Hintergrundbilder setzt der Lader (Liste GRUND): das der Seite mit der ersten Zeichnung, das hinter dem Feld
   „Match-Einstellungen“ und dem Inventar, wenn das Feld zu sehen ist, bei der ersten Bewegung oder im Leerlauf.

5. Stylesheet: aus dem großen <style> der Seite kommen zwei Töpfe später. peak/peak-play.css: jeder Selektor braucht #play, das Fenster des
   spielbaren Matches. peak/peak-rest.css: Regeln aus dem CC-Simulator, deren Klassen auf der Peak-Seite nirgends vorkommen (auch nicht
   zusammengesetzt wie `r-${…}`), sie treffen also nichts. Beide sind normale Dateien, in denen man weiter ändern darf. Neue Regeln dieser
   Art, die in der Seite stehen, räumt das Skript nach; benutzt ein Skript später eine Klasse aus peak-rest.css, holt es ihre Regeln zurück.
   Kommt ein ungeteilter Stand vom PC, hält das Skript an und nennt die Regeln, die nur in diesen beiden Dateien stehen; --css-neu verwirft sie.

Der 3D-Zeichner peak-3d.js ist derselbe wie auf der CC-Seite; Modelle, Halle und Bewegungen liegen für beide in /3d/ (tools/gemeinsam.py).

Ändert sich ein Teil in peak/data/, bekommt er einen neuen Namen und die alte Datei verschwindet: wer die Seite noch offen hat und ihn erst
jetzt braucht, bekommt vom Lader „Von dieser Seite gibt es eine neue Fassung“ mit einem Knopf zum Neuladen. Findet das Skript eine Stelle
in einem neuen Stand nicht mehr, bleibt der betreffende Teil, wie er ist, und das Skript sagt es.
"""
import hashlib, base64, glob, json, os, re, struct, subprocess, sys

sys.dont_write_bytecode = True
import gemeinsam

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'peak')
HTML = os.path.join(ROOT, 'index.html')
DATA = os.path.join(ROOT, 'data')
OUT = os.path.join(ROOT, '..', 'cc', 'img', 'x')
OLD = os.path.join(ROOT, 'img', 'x')
FILES = ['peak-art.js', 'peak-mem-img.js', 'peak-subs.js', 'peak-hb.js', 'peak-play.css', 'peak-rest.css']   # mit eingebetteten Bildern, außer index.html
MIN, KLEIN = 1024, 2048    # ab MIN Bytes eigene Datei; was kleiner als KLEIN ist, kommt im Leerlauf (stand früher in der Seite)
EXT = {'webp': 'webp', 'png': 'png', 'jpeg': 'jpg', 'jpg': 'jpg', 'gif': 'gif', 'svg+xml': 'svg'}
RE = re.compile(r'data:image/(webp|png|jpeg|jpg|gif);base64,([A-Za-z0-9+/=]+)')
REL = re.compile(r'(?<![\w/.-])img/x/(?=[0-9a-f]{12}\.\w)')
BASE_OLD, BASE_NEW = "HFH.IMG = Object.assign({base: 'img/'},", "HFH.IMG = Object.assign({base: '/cc/img/'},"

# --- Halbbilder einzeln (Stand 4.63.293): Tabelle in art.js; bei einem Einzelbild ist das Bild so groß wie die Zelle, darum „|| 1“
HALF_DIR = os.path.join(ROOT, '..', 'wiki', 'img', 'half')
HALF_RE = re.compile(r'^HFH\.HALF = (\{"base":"([^"]*)","rw":[\d.]+),"atl":(\[\[.*?\]\]),"map":(\{.*?\}),("xy":\{.*\}\});$', re.M)
HALF_NOTE = "// peak-schlank: einzeln aus /wiki/img/half/<id>.webp statt aus den Sammelbildern (gleiche Größe wie die Zelle)\n"
HALF_CODE = [('f(x / (AW - w) * 100)', 'f(x / (AW - w || 1) * 100)'), ('f(y / (AH - h) * 100)', 'f(y / (AH - h || 1) * 100)')]

# --- Änderungsprotokoll (Stand 4.63.293)

# --- Spieldaten und Meta-Teams (Stand 4.63.293): ein Skript mit genau diesen zwei Zeilen
DATEN_RE = re.compile(r'<script>(window\.HFH_RAW = [^\n]*;\n)(window\.PEAK_META = [^\n]*;)\n?</script>')
SEITE_JS = os.path.join(ROOT, '..', 'tools', 'peak-seite.cjs')
META_BASE = 'peak-meta-base.js'
META_TAGS = ['peak-meta-li.js', 'peak-meta-time.js', 'peak-sub-fix.js', 'peak-meta-res.js', 'peak-meta-cal.js']
NOTE_RAW = 'Spieldaten (window.HFH_RAW)'
NOTE_BASE = '/* Peak: Grundstand der Meta-Teams (window.PEAK_META); die Seite lädt den fertigen Stand data/meta.*.js, siehe tools/peak-schlank.py */\n'
NOTE_META = 'Meta-Teams (window.PEAK_META), fertig zusammengerechnet aus peak-meta-li.js, ' + ', '.join([META_BASE] + META_TAGS[1:])

# --- Teile der Seite (Stand 4.63.293). Reihenfolge = Reihenfolge, in der die Dateien früher auf der Seite standen
LADER_JS = os.path.join(ROOT, '..', 'tools', 'peak', 'lader.js')
LADER_A = '<!-- peak-lader: von tools/peak-schlank.py aus tools/peak/lader.js eingesetzt -->\n'
LADER_Z = '<!-- /peak-lader -->\n'
LADER_VOR = '</head><body>\n<!doctype html>'       # Ende des ersten Kopfs
TEILE = {
    'gleich': ['../com/lib.js', 'comtake.js', 'peak-inv.js'],      # sofort nach der ersten Zeichnung
    'meta': ['peak-matchups.css', 'peak-why.css', 'peak-up-v3.css', 'peak-bench-why.js', 'peak-tier-data-v2.js', 'peak-pot-data.js', 'peak-hb.js', 'peak-why.js',
             'peak-fit-data.js', 'peak-fit.js', 'peak-up-v3.js', 'memcond-data.js', 'memwhy.js', 'teamwhy.js'],
    'tier': ['peak-tier.css', 'peak-tier-look.css', 'peak-tier-data-v2.js', 'peak-pot-data.js', 'memcond-data.js', 'memwhy.js', 'teamwhy.js'],
    'pot': ['peak-pot.css', 'peak-pot-data.js', 'peak-pot.js'],
    'inv': ['peak-inv.js', 'peak-potread-data.js', 'peak-potread.js'],
    'coach': ['peak-coach.css', 'peak-inv.js', 'peak-coach-run.js', 'peak-coach.js'],
    'bot': ['peak-bot.js'],
    'play': ['peak-play.css', 'data/buff', 'peak-pvpg.js', 'peak-play.js'],
    'rest': ['peak-rest.css'],
    'bild': ['peak-teambild.js', '../cc/teamshot.js'],             # Team als Bild, mit dem Tipp auf den Knopf auf dem Feld
}
MIT = ['peak-inv.js', 'peak-pot-data.js']      # laufen trotzdem schon mit der Seite (HFH.mit): das Inventar, wenn im Browser eines liegt; die Potentials immer
BUFF_RE = re.compile(r'^HFH\.BUFF_IMG = (\{[^\n]*\});\n', re.M)
BUFF_NOTE = '// peak-schlank: HFH.BUFF_IMG (Buff-Bilder des spielbaren Matches) liegt in data/buff.*.js\n'
LADER_ALT = re.compile(r'<script>/\* 10\.12\.2026: big files that the first view does not need load when they are needed: HFH\.lazy\(file\).*?</script>\n', re.S)
VIEW_ALT = '    <div id="view"></div>\n'
# der Platz der Community-Leiste (comtake.js, barHost) steht von Anfang an da: sonst rutscht die Seite um 8 Pixel, wenn das Skript kommt
VIEW_NEU = '    <div id="comHost" data-noi18n="" style="padding: 0px clamp(10px, 2vw, 22px); margin-top: 8px;"></div>\n    <div id="view"></div>\n'
D3_TEXT = '3D konnte nicht geladen werden. Prüf deine Verbindung und versuch es noch einmal.'
D3_EN = 'The 3D view could not be loaded. Check your connection and try again.'
SEITE = [(VIEW_ALT, VIEW_NEU),
    ("  tab: store.get('tab', 'meta'), pool:", "  tab: HFH.ziel || store.get('tab', 'meta'), pool:"),
    # Inventar: solange nichts eingetragen ist, reicht der ersten Zeichnung ein leeres; die Datei kommt gleich danach (HFH.invDa ruft der Lader)
    ("const INVM = HFH.peakInv({D, esc, ch, store,",
     "// peak-schlank: solange nichts eingetragen ist, kommt peak-inv.js erst nach der ersten Zeichnung (tools/peak/lader.js); bis dahin ist das Inventar hier leer\n"
     "const INVM = {count: () => 0, owns: () => false, ownIds: () => []};\n"
     "HFH.invDa = () => { if (!INVM.html) Object.assign(INVM, HFH.peakInv({D, esc, ch, store,"),
    ("teamIds: () => teamPlayers(S.mine).map(p => p.id), myTeam: () => S.mine});\n// your players play with what the inventory knows",
     "teamIds: () => teamPlayers(S.mine).map(p => p.id), myTeam: () => S.mine})); };\nif (HFH.peakInv || store.get('inv', null)) HFH.invDa();\n// your players play with what the inventory knows"),
    # HFH-Bot und Team Coach entstehen beim ersten Zeichnen ihrer Ansicht
    ("const BOTM = HFH.peakBot ? HFH.peakBot({esc,", "let BOTM = null;\nconst botM = () => BOTM || (BOTM = HFH.peakBot ? HFH.peakBot({esc,"),
    ('peak-bot.js fehlt.</p></div></div>\', bind() {}};', 'peak-bot.js fehlt.</p></div></div>\', bind() {}});'),
    ("const PCM = HFH.peakCoach ? HFH.peakCoach({D,", "let PCM = null;\nconst coachM = () => PCM || (PCM = HFH.peakCoach ? HFH.peakCoach({D,"),
    ("S.result = null; saveTeams(); return n; }}) : null;\nfunction applyInv() {", "S.result = null; saveTeams(); return n; }}) : null);\nfunction applyInv() {"),
    ("v.innerHTML = PCM ? PCM.html() : coachHtml();", "v.innerHTML = coachM() ? PCM.html() : coachHtml();"),
    ("v.innerHTML = BOTM.html();", "v.innerHTML = botM().html();"),
    # die Hülle klickt nach dem Laden auf die Unterseite, die schon da steht: nicht noch einmal zeichnen
    ("b.addEventListener('click', () => { closeNav(); go(b.dataset.nav); }));",
     "b.addEventListener('click', e => { closeNav(); if (HFH.frisch && !e.isTrusted && b.dataset.nav === S.tab) { store.set('tab', S.tab); window.scrollTo(0, 0); return; } go(b.dataset.nav); }));"),
    ("  renderNav();\n  const v = $('#view');\n",
     "  renderNav(); HFH.frisch = false;\n  const v = $('#view'), teil = HFH.teilVon(S.tab);\n"
     "  // peak-schlank: die Dateien dieser Ansicht kommen mit ihr (tools/peak/lader.js); bis dahin steht der Lade-Zustand da, bei einem Fehler ein Knopf\n"
     "  if (teil) { const tab = S.tab; HFH.warteAuf(v, S.lang, neu => HFH.teil(teil, false, neu), () => { if (S.tab === tab) render(); }); HFH.peakI18n(document.body, S.lang); return; }\n"),
    ("function bindProf() {\n",
     "// peak-schlank: ein Fenster oder das spielbare Match braucht einen Teil, der noch nicht da ist: solange Lade-Zustand im Fenster\n"
     "function mitWarten(hol, title, fn, from) { let w; openWin('laden', title, '<div></div>', g => { w = g.querySelector('.gw-body').firstChild; }, from); HFH.warteAuf(w, S.lang, hol, () => { closeModal(); fn(); }); }\n"
     "const mitTeil = (teil, title, fn, from) => HFH.teilDa(teil) ? fn() : mitWarten(neu => HFH.teil(teil, false, neu), title, fn, from);\nfunction bindProf() {\n"),
    ("b.addEventListener('click', () => openBestWhy(b.dataset.bwhy)));",
     "b.addEventListener('click', () => mitTeil('meta', 'Warum dieses Team?', () => openBestWhy(b.dataset.bwhy), `[data-bwhy=\"${b.dataset.bwhy}\"]`)));"),
    ("  // the 3D view (peak-3d.js) loads on demand; the match opens once it is there (or could not be loaded: then without 3D, as before)\n"
     "  if (!HFH.P3D && !S.p3dTried) { if (S.p3dWait) return; S.p3dWait = true; const done = () => { S.p3dWait = false; S.p3dTried = true; openPlay(); }; HFH.lazy('peak-3d.js').then(done, done); return; }\n",
     "  // the 3D view (peak-3d.js) loads on demand: here only when 3D is on; the match opens once it is there (or could not be loaded: then without 3D, as before)\n"
     "  if (HFH.PKPLAY.d3 && HFH.PKPLAY.d3() && !HFH.P3D && !S.p3dTried) { const go3 = () => { S.p3dTried = true; }; return mitWarten(neu => HFH.lazy('peak-3d.js', neu).then(go3, go3), 'Match', openPlay, '#sbPlay'); }\n"),
    # ungeduldig zweimal getippt: der zweite Tipp trifft neben das Fenster, das gerade lädt, und soll es nicht schließen
    ("addEventListener('mousedown', e => { if (e.target === e.currentTarget) closeModal(); });\n  if (bindFn) bindFn(el.querySelector('.gw'));",
     "addEventListener('mousedown', e => { if (e.target === e.currentTarget && !e.currentTarget.querySelector('.pk-laden i')) closeModal(); });\n  if (bindFn) bindFn(el.querySelector('.gw'));"),
    ("function tierHtml() {\n  const T = HFH.PEAK_TIER;\n",
     "function tierHtml() {\n  const T = HFH.PEAK_TIER;\n  for (const x of T ? T.list : []) x.g = HFH.isGlobal(x.id);   // die gespeicherten Merker sind vom Tag der Berechnung\n"),
    # Vorrat an Bildern: was die Meta-Seite zeigt, kennt nur die Seite selbst
    ("function metaHtml() {\n",
     "// peak-schlank: Bilder auf Vorrat für tools/peak/lader.js, damit ohne Netz nichts fehlt, was früher da war: für die Meta-Seite (sie wurde immer zuerst\n"
     "// gezeichnet) Köpfe, Trainer und Zeichen der gezeigten Teams; wo Karten zu sehen sind, auch deren Karten (aufgeklapptes Team, Gegner) und weitere in der\n"
     "// Reihenfolge der Spielerwahl, bis es so viele sind, wie die Sammelbilder zu je 8 Spielern auf dieser Ansicht mitbrachten\n"
     "HFH.vorratBilder = () => {\n"
     "  const rk = ranking(), teams = [...rk.def.slice(0, 8).map(x => META.def[x.j]), ...rk.atk.slice(0, 8).map(x => META.atk[x.i])];\n"
     "  const out = new Set(Object.values(HFH.SPEC_IMG)), nimm = h => { for (const m of h.matchAll(/(?:src=\"|url\\(')([^\"']+)/g)) out.add(m[1]); };\n"
     "  const ids = new Set(teams.flatMap(c => [...startIds(c), +c.li, ...((c.team || {}).bench || []).map(p => p ? +p.id : 0)]).filter(ch));\n"
     "  for (const c of teams) nimm(HFH.ART.coachPic(coachOf({id: c.coach})));\n"
     "  for (const id of ids) { nimm(headOf(id)); if (window.HFH_GP) out.add(`${HFH_GP.base}portrait/bg${HFH_GP.rare(ch(id).rarity)}.png`); }\n"
     "  const rang = c => { const i = (HFH.BUILDER_ORDER || []).indexOf(c.id); return (okChar(c) ? 0 : 1e6) + (INVM.owns(c.id) ? 0 : 1e5) + RAR.indexOf(c.rarity) * 1e4 + (i < 0 ? 9999 : i); };\n"
     "  const weitere = D.characters.filter(c => !ids.has(c.id)).sort((a, b) => rang(a) - rang(b)).map(c => c.id);\n"
     "  [...ids, ...weitere].slice(0, {match: 48, better: 48, bot: 72, inv: 999}[S.tab] || 0).forEach(id => nimm(pchip(id)));\n"
     "  return [...out];\n};\nfunction metaHtml() {\n"),
    ("if (gap) return toast(gap); if (HFH.PKPLAY && HFH.PvP && HFH.PvP.prototype.runG) openPlay(); else startMatch(); });",
     "if (gap) return toast(gap); mitTeil('play', 'Match', () => { if (HFH.PKPLAY && HFH.PvP && HFH.PvP.prototype.runG) openPlay(); else startMatch(); }, '#sbPlay'); });"),
    ("  render();\n  teamFromLink();\n}", "  HFH.start(() => { render(); teamFromLink(); });\n}"),
    # Texte: zwei standen nur in peak-bot.js, dazu die Meldung von peak-play.js
    ("  'Einsatz-Bonds': 'Deployment bonds', 'Cheers': 'Cheers',\n",
     f"  'Einsatz-Bonds': 'Deployment bonds', 'Cheers': 'Cheers',\n  'Zum Inventar': 'To the inventory', 'nichts': 'nothing',\n  '{D3_TEXT}': '{D3_EN}',\n"),
    ("  'Deployment bonds': ['Liaisons de déploiement', 'Vínculos de alineación', 'Vínculos de escalação'],\n",
     "  'Deployment bonds': ['Liaisons de déploiement', 'Vínculos de alineación', 'Vínculos de escalação'],\n"
     "  'To the inventory': ['Vers l’inventaire', 'Al inventario', 'Para o inventário'], 'nothing': ['rien', 'nada', 'nada'],\n"
     f"  '{D3_EN}': ['La 3D n’a pas pu être chargée. Vérifie ta connexion et réessaie.', 'No se pudo cargar el 3D. Revisa tu conexión e inténtalo de nuevo.', 'Não foi possível carregar o 3D. Verifique sua conexão e tente de novo.'],\n")]
# peak-play.js: 3D kommt erst, wenn es eingeschaltet ist; der Knopf zeigt „…“, solange die Datei lädt
PLAY = [("const saveSettings = () => store.set('settings', settings);\n", "const saveSettings = () => store.set('settings', settings);\nPLAY.d3 = () => !!settings.d3;   // peak-schlank: die Seite holt peak-3d.js nur, wenn 3D an ist\nlet d3neu = false;\n"),
    ("  sh.querySelector('#shD3').addEventListener('click', () => { set3D(!settings.d3); sync3(); });\n",
     "  sh.querySelector('#shD3').addEventListener('click', async e => {\n"
     "    const b = e.currentTarget, on = !settings.d3, m = M; if (b.disabled) return;\n"
     "    if (on && !HFH.P3D && HFH.lazy) { b.disabled = true; b.textContent = '…';\n"
     "      // nach 20 Sekunden ohne Antwort ist der Knopf wieder frei und fragt beim nächsten Druck neu an; kommt die Datei doch noch, geht 3D von selbst an\n"
     "      const uhr = setTimeout(() => { d3neu = true; b.disabled = false; sync3(); toastP(HFH.dauertText(HFH.LANG)); }, 20000);\n"
     "      try { await HFH.lazy('peak-3d.js', d3neu); } catch (x) { /* Meldung unten */ } clearTimeout(uhr); b.disabled = d3neu = false;\n"
     f"      if (!HFH.P3D) {{ sync3(); const t = '{D3_TEXT}'; toastP(HFH.tr ? HFH.tr(t) : t); return; }}\n"
     "      if (M !== m) return; }\n"
     "    set3D(on); sync3();\n"
     "  });\n"),
    # das Fenster kann schon zu sein, wenn 3D ankommt
    ("const b = sh.querySelector('#shD3'), on = !!settings.d3; b.classList.toggle(", "const b = sh.querySelector('#shD3'), on = !!settings.d3; if (!b) return; b.classList.toggle(")]

# --- Stylesheet (Stand 4.63.293)
STIL_A = '<style>/* Look: dark team-builder style.'
STIL_PLAY, STIL_REST = 'peak-play.css', 'peak-rest.css'
STIL_KOPF = {
    STIL_REST: '/* Peak: Regeln aus dem CC-Simulator, deren Klassen auf der Peak-Seite nirgends vorkommen; sie kommen zuletzt im Leerlauf. tools/peak-schlank.py\n'
               ' * räumt sie aus peak/index.html hierher und holt sie zurück, sobald ein Skript eine dieser Klassen benutzt. */\n',
    STIL_PLAY: '/* Peak: das Fenster des spielbaren Matches (alles unter #play). Kommt mit peak-play.js; neue Regeln für #play gehören hierher. */\n'}
# Hintergrundbilder, die der Lader setzt (const GRUND): das der Seite mit der ersten Zeichnung, das hinter „Match-Einstellungen“ und Inventar, wenn das Feld in die Nähe kommt
GRUND = [('body', '--pk-grund', re.compile(r'(?<=\nbody \{\n)(  background: linear-gradient\([^;{}]*?\),\s*)url\((/cc/img/x/[^)]+)\)(?= center top / cover)')),
         ('#side', '--pk-seite', re.compile(r'(?<=\n#side \{)([^{}]*?background-image: linear-gradient\([^;{}]*?\), )url\("(/cc/img/x/[^")]+)"\)(?=;)'))]
STIL_CODE = ['peak/*.js', 'peak/data/*.js', 'hub/*.js', 'com/*.js', 'guide/*.js', 'chat/*.js', 'search/*.js']   # was in den Rahmen zeichnet
STIL_FELDER = re.compile(r'\b(?:bstar|rcalc)\b')   # in hub/account.js Felder der Spieldaten, hier zufällig auch Klassen
CSS_TOK = re.compile(r'''/\*.*?\*/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[{};]''', re.S)

CHECK = '--check' in sys.argv
offen = []    # mit --check: was zu schreiben wäre
veraltet = [] # ältere Fassungen in peak/data/: erst löschen, wenn die Seite auf die neuen zeigt (bricht das Skript vorher ab, geht sie weiter)


# ---------------------------------------------------------------- lesen und schreiben
def lies(path):
    with open(path, encoding='utf8', newline='') as f:
        return f.read()


def schreib(path, neu):
    """Text oder Bytes schreiben, wenn sich etwas ändert; mit --check nur merken. Gibt zurück, ob sich etwas geändert hat."""
    raw = neu if isinstance(neu, bytes) else neu.encode('utf8')
    if os.path.exists(path):
        with open(path, 'rb') as f:
            if f.read() == raw:
                return False
    offen.append(os.path.relpath(path, os.path.join(ROOT, '..')))
    if not CHECK:
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, 'wb') as f:
            f.write(raw)
    return True


def put(prefix, text, note):
    """Text als peak/data/<prefix>.<hash>.js schreiben, ältere Fassungen für main() vormerken; gibt den Pfad ab der Seite zurück."""
    raw = text.encode('utf8')
    fn = f'{prefix}.{hashlib.sha1(raw).hexdigest()[:10]}.js'
    neu = schreib(os.path.join(DATA, fn), f'/* Peak: {note}, von tools/peak-schlank.py ausgelagert. Nicht von Hand ändern. */\n' + text)
    for old in sorted(glob.glob(os.path.join(DATA, prefix + '.*.js'))):
        if os.path.basename(old) != fn:
            offen.append(os.path.relpath(old, os.path.join(ROOT, '..')) + ' (veraltet)')
            veraltet.append(old)
    if neu:
        print(f'{prefix}: {len(raw) / 1e6:.2f} MB nach peak/data/{fn}')
    return 'data/' + fn


# ---------------------------------------------------------------- 1. Bilder
def umzug():
    """Was noch in peak/img/x/ liegt, nach cc/img/x/ (gleicher Name = gleiche Prüfsumme = gleiches Bild)."""
    n = 0
    for fn in sorted(os.listdir(OLD)) if os.path.isdir(OLD) else []:
        a, b = os.path.join(OLD, fn), os.path.join(OUT, fn)
        if os.path.exists(b):
            with open(a, 'rb') as x, open(b, 'rb') as y:
                if x.read() != y.read():
                    print(f'ACHTUNG: {fn} ist in cc/img/x/ ein anderes Bild, bleibt liegen')
                    continue
        offen.append('peak/img/x/' + fn + ' (Umzug)')
        if not CHECK:
            os.remove(a) if os.path.exists(b) else os.replace(a, b)
        n += 1
    if not CHECK and os.path.isdir(OLD) and not os.listdir(OLD):
        os.rmdir(OLD)
    print(f'peak/img/x: {n} Bilder nach cc/img/x geräumt')


def bilder(s, name):
    """data:-Bilder ab MIN Bytes als Dateien, Adressen gemeinsam mit der CC-Seite."""
    n, buff = [0, 0], BUFF_RE.search(s)

    def sub(m):
        raw = base64.b64decode(m.group(2))
        # die kleinen Buff-Bilder bleiben zusammen in ihrer Datei data/buff.*.js (Teil „play“)
        if len(raw) < (KLEIN if buff and buff.start() < m.start() < buff.end() else MIN):
            return m.group(0)
        fn = f'{hashlib.sha1(raw).hexdigest()[:12]}.{EXT[m.group(1)]}'
        if not os.path.exists(os.path.join(OUT, fn)):
            schreib(os.path.join(OUT, fn), raw)
        n[0] += 1
        n[1] += len(m.group(0))
        return '/cc/img/x/' + fn

    t = gemeinsam.webp(REL.sub('/cc/img/x/', RE.sub(sub, s)).replace(BASE_OLD, BASE_NEW))
    if name == 'peak-hb.js':
        t = re.sub(r'<img (?!loading=)', '<img loading="lazy" ', t)
    print(f'{name}: {n[0]} Bilder ausgelagert, {n[1] / 1e6:.2f} MB kleiner')
    return t


def zeichner3d():
    """peak-3d.js ist der 3D-Zeichner der CC-Seite (cc/data/play3d.<hash>.js), damit beide dasselbe zeigen: Bis zum 25.12.2026 lag hier eine
    Kopie vom 12.11., in der die Verbesserungen vom 19. und 20.11. fehlten. Erst tools/cc-schlank.py laufen lassen, dann dieses Skript."""
    m = re.search(r"P3D: '(data/play3d\.\w+\.js)'", gemeinsam.lesen(os.path.join(gemeinsam.HUB, 'cc', 'index.html')))
    if not m:
        print('peak-3d.js: Der 3D-Zeichner der CC-Seite wurde nicht gefunden (Skript anpassen)')
        return
    t = gemeinsam.lesen(os.path.join(gemeinsam.HUB, 'cc', m.group(1))).split('\n', 1)[1].replace('"img/x/', '"/cc/img/x/')
    neu = schreib(os.path.join(ROOT, 'peak-3d.js'), "/* Peak: 3D-Ansicht des Matches, derselbe Zeichner wie auf der CC-Seite. Von tools/peak-schlank.py geschrieben, nicht von Hand ändern. */\n" + t)
    print('peak-3d.js: ' + ('übernommen aus cc/' + m.group(1) if neu else 'wie auf der CC-Seite'))

# ---------------------------------------------------------------- 2. Halbbilder
def masse(path):
    """Breite und Höhe einer WebP-Datei (None = gibt es nicht)."""
    if not os.path.exists(path):
        return None
    with open(path, 'rb') as f:
        b = f.read(64)
    if b[12:16] == b'VP8X':
        return 1 + int.from_bytes(b[24:27], 'little'), 1 + int.from_bytes(b[27:30], 'little')
    if b[12:16] == b'VP8L':
        v = int.from_bytes(b[21:25], 'little')
        return (v & 0x3fff) + 1, (v >> 14 & 0x3fff) + 1
    return tuple(x & 0x3fff for x in struct.unpack('<HH', b[26:30]))


def halbbilder(s):
    """HFH.HALF von den Sammelbildern auf Einzelbilder umstellen und prüfen, dass es jedes Bild in der richtigen Größe gibt."""
    m = HALF_RE.search(s)
    if not m or not all(s.count(a) + s.count(b) == 1 for a, b in HALF_CODE):
        print('Halbbilder: Code-Stellen nicht gefunden, bleiben Sammelbilder (Skript an den neuen Stand anpassen)')
        offen.append('Halbbilder: Stellen fehlen')
        return s
    atl, karten = json.loads(m.group(3)), json.loads(m.group(4))
    if m.group(2) == 'img/':
        neu, wo, rest = [], {}, 0
        for i, (a, x, y, w, h) in karten.items():
            if masse(os.path.join(HALF_DIR, i + '.webp')) == (w, h):
                eintrag, x, y = [i + '.webp', w, h], 0, 0
            else:                                        # kein Einzelbild: weiter aus dem Sammelbild
                eintrag, rest = ['../../../peak/img/' + atl[a][0]] + atl[a][1:], rest + 1
            if eintrag not in neu:
                neu.append(eintrag)
            wo[i] = [neu.index(eintrag), x, y, w, h]
        j = lambda o: json.dumps(o, separators=(',', ':'))
        s = s[:m.start()] + HALF_NOTE + 'HFH.HALF = ' + m.group(1).replace('"base":"img/"', '"base":"/wiki/img/half/"') + f',"atl":{j(neu)},"map":{j(wo)},{m.group(5)};' + s[m.end():]
        for a, b in HALF_CODE:
            s = s.replace(a, b)
        print(f'Halbbilder: {len(wo) - rest} Karten einzeln, {rest} weiter aus Sammelbildern')
        return s
    weg = [f for f, w, h in atl if masse(os.path.normpath(os.path.join(HALF_DIR, f))) != (w, h)]
    if weg:
        offen.append('Halbbilder fehlen oder haben eine andere Größe: ' + ', '.join(weg[:8]))
    print('Halbbilder: ' + (offen[-1] if weg else 'schon einzeln, alle da'))
    return s


# ---------------------------------------------------------------- 3. Spieldaten und Meta-Teams
def seite_js(art, eingabe=None, *mehr):
    return subprocess.run(['node', SEITE_JS, art, *mehr], input=eingabe and eingabe.encode('utf8'), capture_output=True, check=True).stdout.decode('utf8')


def daten(s):
    """HFH_RAW und PEAK_META aus der Seite in peak/data/ legen; der fertige Meta-Stand kommt aus tools/peak-seite.cjs."""
    tag = lambda p: re.search(rf'<script src="data/({p}\.[0-9a-f]{{10}}\.js)"></script>', s)
    m, base = DATEN_RE.search(s), os.path.join(ROOT, META_BASE)
    if m:
        raw, neu = put('raw', seite_js('--raw-text', m.group(1)), NOTE_RAW), NOTE_BASE + m.group(2) + '\n'
        schreib(base, neu)
        s = s[:m.start()] + f'<script src="{raw}"></script><script src="data/meta.{"0" * 10}.js"></script>' + s[m.end():]
        for f in META_TAGS:
            s = s.replace(f'<script src="{f}"></script>', '')
    elif not tag('raw') or not tag('meta') or not os.path.exists(base):
        print('Spieldaten: Skript mit window.HFH_RAW und window.PEAK_META nicht gefunden, bleibt eingebettet (Skript an den neuen Stand anpassen)')
        offen.append('Spieldaten: Stellen fehlen')
        return s
    alt = tag('meta').group(1)
    if CHECK and m:                                      # der Grundstand ist noch nicht geschrieben, rechnen geht erst danach
        return s
    if not m:                                            # ist die Datei so dicht geschrieben, wie seite.cjs es heute macht?
        raw = tag('raw').group(1)
        s = s.replace('data/' + raw, put('raw', seite_js('--raw-text', lies(os.path.join(DATA, raw))), NOTE_RAW))
    s = s.replace('data/' + alt, put('meta', seite_js('--meta-text', None, ROOT), NOTE_META))
    print('Spieldaten: ' + ('ausgelagert' if m else 'schon ausgelagert') + ', Meta-Stand ' + ('passt' if f'data/{alt}' in s else 'neu zusammengerechnet'))
    return s


# ---------------------------------------------------------------- 4. Teile
def stellen(s, liste, name, frisch):
    """Alle Stellen einer Liste umstellen. Fehlt bei einem frischen Stand eine, bleibt alles, wie es ist (None). Ist die Seite schon aufgeteilt,
    dürfen Stellen inzwischen anders aussehen: eine umgestellte erkennt man noch an ihrer längsten neuen Zeile."""
    def steht(alt, neu):
        return s.count(neu) == 1 or max((z for z in neu.split('\n') if z not in alt), key=len, default='\0') in s
    fehlt = [alt for alt, neu in liste if not steht(alt, neu) and s.count(alt) != 1]
    if fehlt:
        kurz = ' | '.join(x.strip()[:90] for x in fehlt)
        if frisch:
            print(f'Teile: {len(fehlt)} Stellen in {name} nicht gefunden, die Seite lädt weiter alles auf einmal (Skript an den neuen Stand anpassen): {kurz}')
            offen.append('Teile: Stellen fehlen')
            return None
        print(f'Teile: {len(fehlt)} Stellen in {name} sehen inzwischen anders aus und bleiben so: {kurz}')
    for alt, neu in liste:
        if alt not in fehlt and not steht(alt, neu):
            s = s.replace(alt, neu)
    return s


def teile(s):
    """Skripte und Stylesheets der anderen Ansichten aus der Seite nehmen und dem Lader geben."""
    play = os.path.join(ROOT, 'peak-play.js')
    frisch = LADER_A not in s
    # der Reiter der Aufstellung heißt „match“; mit „lineup“ zeigte ein Team-Link außerhalb der Hülle die Regeln (neuere Stände haben es schon richtig)
    s = s.replace("S.tab = 'lineup'; store.set('tab', 'lineup'); render();", "S.tab = 'match'; store.set('tab', 'match'); render();")
    # welche Karte es heute in Global gibt, trägt die Tierliste beim Zeichnen ein: ihre Daten kommen erst mit ihr
    s = s.replace('if (HFH.PEAK_TIER) for (const x of HFH.PEAK_TIER.list) x.g = HFH.isGlobal(x.id);   // die gespeicherten Merker sind vom Tag der Berechnung\n', '')
    t, p = stellen(s, SEITE, 'peak/index.html', frisch), stellen(lies(play), PLAY, 'peak-play.js', frisch)
    if t is None or p is None:
        return s
    schreib(play, p)
    s = LADER_ALT.sub('', t, 1)
    a, z = s.find(LADER_A), s.find(LADER_Z)
    alt = lambda name: json.loads(re.search(rf'const {name} = (\{{.*?\}});', s[a:z]).group(1)) if a >= 0 and f'const {name} = ' in s[a:z] else {}
    bisher, grund = alt('TEILE'), alt('GRUND')
    adresse = {u.split('?')[0]: u for liste in bisher.values() for u in liste}
    s = s[:a] + s[z + len(LADER_Z):] if a >= 0 else s
    for sel, var, stelle in GRUND:
        m = stelle.search(s)
        if m:
            s, grund[sel] = s[:m.start()] + f'{m.group(1)}var({var}, none)' + s[m.end():], [var, m.group(2)]
        elif sel not in grund:
            print(f'Teile: Hintergrundbild von {sel} nicht gefunden, es lädt weiter gleich mit (GRUND anpassen)')
            offen.append(f'GRUND: {sel}')
    m = BUFF_RE.search(s)
    if m:
        adresse['data/buff'] = put('buff', m.group(0), 'Buff-Bilder des spielbaren Matches (HFH.BUFF_IMG)')
        s = s[:m.start()] + BUFF_NOTE + s[m.end():]
    else:
        adresse['data/buff'] = next((u for k, u in adresse.items() if k.startswith('data/buff.')), None)
    liste, weg = {}, 0
    for name, dateien in TEILE.items():
        liste[name] = []
        for f in dateien:
            q = re.escape(f) + r'(?:\?[^"]*)?'
            js, css = re.search(rf'<script src="({q})"></script>', s), re.search(rf'<link rel="stylesheet" href="({q})">', s)
            if js:
                adresse[f], s, weg = js.group(1), s.replace(js.group(0), f'<script>HFH.mit("{js.group(1)}")</script>' if f in MIT else ''), weg + 1
            elif css:                                    # das Stylesheet behält seinen Platz, der Lader schaltet es ein
                adresse[f], s, weg = css.group(1), s.replace(css.group(0), f'<link rel="stylesheet" data-href="{css.group(1)}">'), weg + 1
            if not adresse.get(f):
                print(f'Teile: {f} steht nicht mehr auf der Seite, fehlt im Teil „{name}“ (Liste TEILE anpassen)')
                offen.append(f'TEILE: {f}')
                continue
            liste[name].append(adresse[f])
    kopf, rest = s.split(LADER_VOR, 1)
    vor = ''.join(f'<link rel="preload" as="{"style" if m.group(1) else "script"}" href="{m.group(1) or m.group(2)}">'
                  for m in re.finditer(r'<link rel="stylesheet" href="([^"]+)">|<script src="([^"]+)"></script>', rest))
    # Bilder für den Leerlauf: die der Meta-Teams, die kleinen, die früher in der Seite standen, und die Knöpfe (border-image im Stylesheet)
    pfade = lambda text: set(re.findall(r'/cc/img/x/([0-9a-f]{12}\.\w+)', text))
    gross = lambda fn: os.path.getsize(os.path.join(OUT, fn)) if os.path.exists(os.path.join(OUT, fn)) else KLEIN
    texte = [rest] + [lies(os.path.join(ROOT, f)) for f in FILES if os.path.exists(os.path.join(ROOT, f))]
    vorrat = pfade(lies(os.path.join(ROOT, 'peak-hb.js'))) | {fn for x in texte for fn in pfade(x) if gross(fn) < KLEIN} | pfade(' '.join(re.findall(r'border-image(?:-source)?:[^;}]*', rest)))
    j = lambda o: json.dumps(o, separators=(',', ':'), ensure_ascii=False)
    lader = lies(LADER_JS).replace('const TEILE = {};', f'const TEILE = {j(liste)};').replace('const MIT = [];', f'const MIT = {j(MIT)};').replace('const BILDER = [];', f'const BILDER = {j(["/cc/img/x/" + fn for fn in sorted(vorrat)])};').replace('const GRUND = {};', f'const GRUND = {j(grund)};')
    s = kopf + LADER_A + vor + '\n<script>' + lader + '</script>\n' + LADER_Z + LADER_VOR + rest
    print('Teile: ' + (f'{weg} Dateien kommen erst mit ihrer Ansicht' if weg else 'schon aufgeteilt'))
    return s


# ---------------------------------------------------------------- 5. Stylesheet
def bloecke(css):
    """Stylesheet in seine obersten Blöcke teilen: [Text samt Leerraum und Kommentar davor, Selektoren]; Selektoren None = bleibt (@keyframes …)."""
    out, von, kopf, stapel, sel = [], 0, 0, [], []
    for m in CSS_TOK.finditer(css):
        c = m.group(0)
        if c == '{':
            davor = re.sub(r'/\*.*?\*/', '', css[kopf:m.start()], flags=re.S).strip()
            offen_ = not stapel or stapel[-1] == 'gruppe'
            stapel.append('gruppe' if offen_ and re.match(r'@(media|supports|container)\b', davor) else 'regel')
            if stapel[-1] == 'regel':                    # @keyframes, @font-face, verschachtelte Regeln: der ganze Block bleibt
                sel = None if sel is None or davor[:1] == '@' or not offen_ else sel + getrennt(davor)
        elif c == '}':
            stapel.pop()
        elif c != ';' or stapel:
            continue
        else:
            sel = None
        kopf = m.end()
        if not stapel:
            out.append((css[von:kopf], sel))
            von, sel = kopf, []
    return out, css[von:]


def getrennt(sel):
    """Selektorliste an den obersten Kommas teilen."""
    out, tiefe = [''], 0
    for c in sel:
        tiefe += (c in '([') - (c in ')]')
        if c == ',' and not tiefe:
            out.append('')
        else:
            out[-1] += c
    return out


def namen(sel):
    """.klasse und #kennung, die ein Selektor zwingend braucht (ohne Attribute und ohne das, was in :not(), :is() … steht)."""
    t, tiefe = '', 0
    for c in sel:
        tiefe += c in '(['
        t += '' if tiefe else c
        tiefe -= c in ')]'
    return re.findall(r'[.#][A-Za-z_-][\w-]*', t)


def lebende(s):
    """Funktion name -> kommt die Klasse im Code vor, auch zusammengesetzt: `r-${…}`, 'ivs' + n, `p${n}`, `${…}-auf`."""
    code = re.sub(r'<style.*?</style>', '', s, flags=re.S) + ''.join(
        STIL_FELDER.sub('', lies(f)) if f.endswith('account.js') else lies(f) for g in STIL_CODE for f in sorted(glob.glob(os.path.join(ROOT, '..', g))))
    worte = set(re.findall(r'[A-Za-z_][\w-]*', code))
    vorn = {p: k for k, p in re.findall(r"""(["'` ]?)([A-Za-z_][\w-]*)(?:\$\{|['"]\s*\+)""", code)}
    vorn = [p for p in vorn if len(p) > 2 or p[-1] in '-_' or f'"{p}${{' in code or f' {p}${{' in code or f"'{p}' +" in code]
    hinten = [h for h in set(re.findall(r"""(?:\}|\+\s*['"])([-_][\w-]*[A-Za-z][\w-]*)""", code)) if len(h) > 2]
    merk = {}

    def lebt(n):
        if n not in merk:
            merk[n] = n in worte or any(n.startswith(p) and n != p and (len(p) > 2 or p[-1] in '-_' or n[len(p):].isdigit()) for p in vorn) or any(n.endswith(h) and n != h for h in hinten)
        return merk[n]
    return lebt, 'id="play"' in re.sub(r'<style.*?</style>', '', s, flags=re.S)


def stil(s):
    """Regeln des spielbaren Matches und Regeln, die hier nichts treffen, aus dem großen <style> in eigene Dateien; siehe 6. oben."""
    a = s.find(STIL_A)
    z = s.find('</style>\n', a)
    if a < 0 or z < 0:
        print('Stylesheet: großer <style> nicht gefunden, bleibt eingebettet (Skript an den neuen Stand anpassen)')
        offen.append('Stylesheet: Stelle fehlt')
        return s
    a += len('<style>')
    lebt, play_in_seite = lebende(s)

    def topf(sel):
        """None = bleibt in der Seite."""
        if not sel:
            return None
        je = [STIL_PLAY if '#play' in n else STIL_REST if any(not lebt(x[1:]) for x in n) else None for n in map(namen, sel)]
        return None if None in je or (play_in_seite and STIL_PLAY in je) else STIL_PLAY if STIL_PLAY in je else STIL_REST

    schon = f'href="{STIL_PLAY}"' in s
    datei = {f: (lies(os.path.join(ROOT, f)) if schon else k) for f, k in STIL_KOPF.items()}
    # Abschnitte (Kommentar + seine Regeln): ziehen alle Regeln um, geht der Kommentar mit; sonst bleibt er hier und steht dort noch einmal
    teile_, schluss = bloecke(s[a:z])
    abschnitte, bleibt, n = [], '', {f: 0 for f in STIL_KOPF}
    for i, (text, sel) in enumerate(teile_):
        kopf = re.match(r'(?:\s|/\*.*?\*/)*', text, re.S).group(0)
        if not abschnitte or '/*' in kopf:
            abschnitte.append((kopf, []))
            text = text[len(kopf):]
        abschnitte[-1][1].append((text, topf(sel) if i else None))
    for kopf, regeln in abschnitte:
        ziele = {t for _, t in regeln}
        if None in ziele:
            bleibt += kopf + ''.join(x for x, t in regeln if not t)
        for f in ziele - {None}:
            datei[f] += (kopf if '/*' in kopf else '\n') + ''.join(x for x, t in regeln if t == f)
            n[f] += sum(t == f for _, t in regeln)
    zurueck = ''
    if schon:                                            # Klassen aus peak-rest.css, die inzwischen jemand benutzt
        kopf, _, rest = datei[STIL_REST].partition('*/\n')
        kopf, (alt, ende) = kopf + _, bloecke(rest)
        zurueck = ''.join(x for x, sel in alt if topf(sel) is None)
        datei[STIL_REST] = kopf + ''.join(x for x, sel in alt if topf(sel) is not None) + ende
    for f, t in datei.items():
        schreib(os.path.join(ROOT, f), t.rstrip('\n') + '\n')
    neu = s[:a] + bleibt + schluss.rstrip('\n') + zurueck + '\n' + s[z:]
    if not schon:
        z = neu.find('</style>\n', a) + len('</style>\n')
        neu = neu[:z] + ''.join(f'<link rel="stylesheet" href="{f}">' for f in STIL_KOPF) + '\n' + neu[z:]
    print('Stylesheet: ' + (f'{n[STIL_PLAY]} Blöcke nach {STIL_PLAY}, {n[STIL_REST]} nach {STIL_REST}' if any(n.values()) else 'schon aufgeteilt') + (f', {zurueck.count("{")} zurück in die Seite' if zurueck else ''))
    return neu


def nur_hier(s):
    """Regeln aus peak-play.css und peak-rest.css, die ein ungeteilter Stand vom PC nicht mitbringt: hier von Hand geschrieben oder dort geändert.
    Ohne Leerraum und Kommentare verglichen, Bilder nicht (im neuen Stand sind sie noch eingebettet)."""
    a = s.find(STIL_A)
    z = s.find('</style>\n', a)
    if a < 0 or z < 0 or f'href="{STIL_PLAY}"' in s:
        return []
    glatt = lambda t: re.sub(r'url\([^)]*\)', 'url()', re.sub(r'/\*.*?\*/|\s+', '', t, flags=re.S))
    neu = {glatt(x) for x, _ in bloecke(s[a + len('<style>'):z])[0]}
    return [f'{f}: {" ".join(x.split())}' for f in STIL_KOPF if os.path.exists(os.path.join(ROOT, f))
            for x, _ in bloecke(re.sub(r'/\*.*?\*/', '', lies(os.path.join(ROOT, f)), flags=re.S))[0] if glatt(x) and glatt(x) not in neu]


def main():
    eigene = [] if '--css-neu' in sys.argv else nur_hier(lies(HTML))
    if eigene:
        print('Nichts geschrieben: peak/index.html ist ein ungeteilter Stand, und diese Regeln stehen nur hier (von Hand geschrieben oder im neuen Stand geändert).\n  '
              + '\n  '.join(eigene) + '\nIns große <style> der neuen Seite übernehmen, was bleiben soll; danach mit --css-neu laufen lassen, das verwirft den Rest.')
        return 1
    umzug()
    for name in FILES:
        path = os.path.join(ROOT, name)
        if os.path.exists(path):
            schreib(path, bilder(lies(path), name))
    s = lies(HTML)
    vorher = len(s.encode('utf8'))
    s = bilder(s, 'index.html')
    s = halbbilder(s)
    s = daten(s)
    s = stil(s)
    s = teile(s)
    schreib(HTML, s)
    for old in veraltet if not CHECK else []:
        os.remove(old)
    zeichner3d()
    print(f'peak/index.html: {vorher / 1e6:.2f} MB -> {len(s.encode("utf8")) / 1e6:.2f} MB')
    if CHECK and offen:
        print('zu tun (python3 tools/peak-schlank.py laufen lassen): ' + ', '.join(offen))
        return 1


if __name__ == '__main__':
    sys.exit(main())
