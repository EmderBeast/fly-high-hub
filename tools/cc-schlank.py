#!/usr/bin/env python3
"""CC-Sim schlanker machen (10.12.2026), Gegenstück zu tools/peak-schlank.py.

cc/index.html kommt aus der claude.ai-Zeit, in der alles in EINER Datei stecken musste (12,3 MB, gzip 4,2 MB).
Auf Cloudflare geht das besser. Das Skript macht acht Dinge, alle ohne Inhalte zu ändern:

1. Bilder: alle eingebetteten data:-Bilder ab 2 KB werden als echte Dateien nach cc/img/x/<hash>.<endung> geschrieben,
   im HTML steht dann nur noch der Pfad. Sie laden erst, wenn sie gebraucht werden, und bleiben 7 Tage im Cache
   (Regel /cc/img/* in _headers). Der Datenblock <script id="hfh-data"> wird nicht angefasst.

2. Potential-Guide „Warum?“ (HFH.POT_WHY, 2,1 MB Text): wandert unverändert nach cc/data/potguide_why.<hash>.js und lädt
   erst, wenn jemand den Potential-Guide öffnet. Dafür werden zwei kleine Stellen im Code ergänzt (Lader + Aufruf im
   Guide). Findet das Skript diese Stellen in einem neuen Stand nicht mehr, bleibt POT_WHY einfach eingebettet.

3. „Was ist neu“ (HFH.CHANGELOG, 0,45 MB Text): wandert unverändert nach cc/data/changelog.<hash>.js und lädt erst, wenn
   die Seite „Was ist neu“ geöffnet wird oder das Fenster „Neu seit deinem letzten Besuch“ etwas zeigen will. Die
   Versionsnummer (HFH.VERSION) bleibt in der Seite. Nebenbei wird der Code kleiner, den jeder Sim-Worker beim Start liest.

4. 3D-Ansicht des Matches (m3d_data bis play3d: Daten und Zeichner, 0,46 MB): wandert unverändert nach
   cc/data/play3d.<hash>.js und lädt erst, wenn jemand im Match „3D“ einschaltet (wer 3D schon an hat: kurz nach dem Start
   der Seite). Peak macht es mit peak-3d.js genauso (dieselbe Datei, tools/peak-schlank.py). Modelle, Halle und Bewegungen holt der Zeichner aus /3d/ (gemeinsam mit
   Peak, tools/gemeinsam.py): das Skript stellt die drei Adressen um, auch in einer schon ausgelagerten Datei.

5. „Bald in Global“ (HFH.SOON_WHY und HFH.SOON_FIT, 1,3 MB Text für „?“ und „Warum passen diese Spieler zusammen?“): wandert
   unverändert nach cc/data/soon_extra.<hash>.js und lädt erst, wenn jemand „Bald in Global“ öffnet. tools/wissen/extra.cjs
   liest die Datei mit.

6. Sprachen (tools/cc_sprachen.py): Englisch und Deutsch bleiben in der Seite, Französisch, Spanisch und Portugiesisch laden
   nur, wenn sie gewählt sind.

7. Alles außer der Aufstellung (seit 23.12.2026, Schlüssel X_…): Die anderen Unterseiten und Fenster aus ui.js wandern nach
   cc/data/ui.<hash>.js (tools/cc_kapitel.py rechnet aus, was der Start wirklich braucht), dazu ganze Abschnitte, die nur sie
   benutzen (Liste TEILE: Match, „Warum dieses Team?“, Tierlisten …). Sie laden mit ihrer Seite oder ihrem Fenster, sonst im
   Leerlauf kurz nach dem Start, nicht bei Datensparen. HFH.need zeigt solange einen Hinweis, bei einem Fehler „nochmal“.

8. CSS (tools/cc_css.py): Regeln, die in der Seite nichts treffen können, stehen in cc/data/style.<hash>.css und kommen mit 7.

Für 7 und 8 setzt jeder Lauf die Seite zuerst wieder ganz zusammen (an Marken wie //~X_UI.12) und teilt dann neu, Änderungen an
der Seite gehen dabei nicht verloren. Nur zusammensetzen, um etwas in einem dieser Teile zu ändern: python3 tools/cc-schlank.py --voll
Einen anderen Branch holen, der auch etwas an der CC-Seite geändert hat (tools/cc_merge.py): python3 tools/cc-schlank.py --merge <Branch>

Ändert sich ein ausgelagerter Teil, bekommt er einen neuen Namen und die alte Datei verschwindet. Wer die Seite dann noch offen
hat und den Teil öffnet, bekommt „neue Fassung, Seite neu laden“ (HFH.lazy: die Datei gibt es nicht mehr).
Für 2 bis 8 werden kleine Stellen im Code ergänzt (Lader HFH.lazy + Aufrufe). Findet das Skript eine dieser Stellen in
einem neuen Stand nicht mehr, bleibt der betreffende Teil einfach eingebettet und das Skript sagt es.

Die Engine (alles, was die Sim-Worker zwischen „// ---- engine.js“ und „// ---- art.js“ lesen, bis auf die Changelog-Liste),
die Bestteams und alle Spielwerte bleiben Zeichen für Zeichen gleich. Mehrfach ausführen ist harmlos.
Nach jedem neuen CC-Stand vom PC einmal laufen lassen (tools/sim/sync.cjs --from macht es selbst):

    python3 tools/cc-schlank.py
"""
import base64, glob, hashlib, os, re, sys

sys.dont_write_bytecode = True
import cc_css, cc_js, cc_kapitel, cc_sprachen, gemeinsam
from gemeinsam import lesen

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'cc')
HTML = os.path.join(ROOT, 'index.html')
IMG = os.path.join(ROOT, 'img', 'x')
DATA = os.path.join(ROOT, 'data')
MIN = 2048
EXT = {'webp': 'webp', 'png': 'png', 'jpeg': 'jpg', 'jpg': 'jpg', 'gif': 'gif'}
RE = re.compile(r'data:image/(webp|png|jpeg|jpg|gif);base64,([A-Za-z0-9+/=]+)')

# --- Potential-Guide „Warum?“ nachladen: die Stellen im Code (genau so im Stand 4.63.294)
WHY_START = '\nHFH.POT_WHY = {'
WHY_END = '};\n'
CALL_OLD = "  fill(); if (!dlg.open) { try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); } }\n}\nfunction potGuideHtml() {"
CALL_NEW = ("  fill(); if (!dlg.open) { try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); } }\n"
            "  // cc-schlank: the \"Why?\" data (HFH.POT_WHY) loads on demand; the window fills again once it is there\n"
            "  if (!HFH.POT_WHY && HFH.lazy) HFH.lazy('POT_WHY').then(() => { if (dlg.isConnected && pgOpen === id) fill(); }, () => {});\n"
            "}\nfunction potGuideHtml() {")
PRE_OLD = "function bindPotGuide(root) {\n"
PRE_NEW = ("function bindPotGuide(root) {\n"
           "  if (!HFH.POT_WHY && HFH.lazy) HFH.lazy('POT_WHY').catch(() => {}); // cc-schlank: fetch the \"Why?\" data as soon as the guide is opened\n")
# --- der gemeinsame Lader; die Dateinamen (mit Hash) trägt das Skript ein
LOADER_RE = re.compile(r'// cc-schlank \(tools/cc-schlank\.py\): (?:big parts .*?\}\)\(\);\n|parts .*?// cc-schlank: end of the loader\n)', re.S)
LOADER_AT = '\n// ---- potguide_res.js'
LOADER = r"""// cc-schlank (tools/cc-schlank.py): parts that are not needed at the start live in their own files (data/<name>.<hash>.js) and load on demand:
// POT_WHY with the Potential guide, CHANGELOG with "What's new", P3D (the 3D view of a match) with the 3D switch, SOON_X (the "?" and fit windows of
// "Soon in Global") with that view, the X_ parts with their pages and windows (tools/cc_kapitel.py) or ahead of time while the page is idle.
// HFH.lazy(key) -> Promise; a failed download can be tried again. HFH.part(key): is there such a file? HFH.need(keys, again, box, head, off): true when
// all of them are there; else it loads them, shows a note (in box, below head; without box over the page; head 'still': no note) and then calls again();
// off() if the note was closed or, with 'still' and 'soft' (it works without them too, the note goes away by itself), if a download failed
// ('still': also if there is no answer for 20 seconds). HFH.need.close(own): the note over the page that was opened with this last argument is not
// wanted any more, it goes away without again() and off(). HFH.lazy(key, low, true) starts a hanging download anew.
HFH.lazy = (function () { const files = {%(files)s}, jobs = {};
  // the file is not there (404): for about a minute after an update the servers answer from the old and the new version in turn, so ask twice more.
  // Still not there: since this page was opened a newer one went online, with new file names (e.old: load the page again)
  const get = (k, o, more = 2) => fetch(files[k], o).then(r => { if (r.ok) return r.text(); const e = new Error('load ' + k); e.old = r.status === 404;
    if (!e.old || !more) throw e; return new Promise(f => setTimeout(f, 1500)).then(() => get(k, o, more - 1)); });
  // a script: fetched first (that says why it fails and can be stopped), then run from the browser's cache
  const js = k => new Promise((ok, no) => { const s = document.createElement('script'); s.src = files[k]; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('load ' + k)); }; document.head.appendChild(s); });
  // code of ui.js and the rest of the style sheet: text that belongs to exactly this page
  const put = {X_UI: t => HFH.uiLoad(t + '//# sourceURL=' + files.X_UI), X_CSS: t => { const x = t.split(/\/\*~X_CSS\.(\d+)~\*\//), o = {}, st = [...document.querySelectorAll('style')].find(e => e.textContent.includes('/*~X_' + 'CSS.1~'));
    for (let i = 1; i < x.length; i += 2) o[x[i]] = x[i + 1]; if (st) st.textContent = st.textContent.replace(/\/\*~X_CSS\.(\d+)~\*\//g, (m, n) => o[n]); }}; // the full text again, in the old order
  HFH.part = k => !!files[k];
  return (k, low, anew) => { // anew: the network hangs, stop the running download and start another one; whoever waits for the old one gets the new one
    const old = jobs[k]; if (HFH[k]) return Promise.resolve(HFH[k]); if (old && !(anew && old.stop)) return old.p;
    const c = new AbortController(), j = jobs[k] = {stop: () => c.abort()}; if (old) old.stop();
    return j.p = get(k, Object.assign({signal: c.signal}, low ? {priority: 'low'} : {})).then(t => { j.stop = null; if (put[k]) { put[k](t); HFH[k] = 1; } else return js(k); })
      .then(() => { if (!HFH[k]) throw new Error('load ' + k); return HFH[k]; }).catch(e => { const now = jobs[k]; if (now && now !== j) return now.p; delete jobs[k]; throw e; }); }; })();
HFH.need = (function () {
  const T = {en: ['Loading …', 'That did not load. Check your connection.', 'Try again', 'Close', 'A newer version of this page is online.', 'Reload the page', 'This is taking a while …'],
    de: ['Lädt …', 'Das hat nicht geklappt. Prüf deine Verbindung.', 'Nochmal versuchen', 'Schließen', 'Von dieser Seite gibt es eine neue Fassung.', 'Seite neu laden', 'Das dauert gerade lange …'],
    es: ['Cargando …', 'No se pudo cargar. Revisa tu conexión.', 'Intentar de nuevo', 'Cerrar', 'Hay una versión nueva de esta página.', 'Recargar la página', 'Está tardando un poco …'],
    fr: ['Chargement …', 'Le chargement a échoué. Vérifie ta connexion.', 'Réessayer', 'Fermer', 'Une nouvelle version de cette page est en ligne.', 'Recharger la page', 'Cela prend un peu de temps …'],
    pt: ['Carregando …', 'Não foi possível carregar. Verifique sua conexão.', 'Tentar de novo', 'Fechar', 'Há uma nova versão desta página.', 'Recarregar a página', 'Está demorando um pouco …']};
  const CSS = '.hfh-lz{display:grid;place-content:center;justify-items:center;gap:12px;min-height:60vh;padding:24px;text-align:center;color:var(--ink-2,#c9c9d4);font-size:15px}.hfh-lz p{margin:0}'
    + '.hfh-lz i{width:28px;height:28px;border-radius:50%%;border:3px solid rgba(255,255,255,.18);border-top-color:var(--accent,#63d4e2);animation:hfh-lz .8s linear infinite}@keyframes hfh-lz{to{transform:rotate(1turn)}}'
    + '.hfh-lzw{position:fixed;inset:0;z-index:90;display:grid;place-items:center;background:rgba(8,8,12,.55);outline:none;animation:hfh-lzw .15s .12s both}@keyframes hfh-lzw{from{opacity:0}}'
    + '.hfh-lzw .hfh-lz{position:relative;min-height:0;min-width:220px;max-width:min(340px,86vw);padding:26px 40px;border-radius:14px;border:1px solid var(--line,#34343f);background:var(--surface,#1b1b21)}'
    + '.hfh-lzw .hfh-lzx{position:absolute;top:4px;right:4px;width:40px;height:40px;border:0;background:none;color:inherit;font-size:22px;cursor:pointer}@media (prefers-reduced-motion:reduce){.hfh-lz i{animation-duration:2.4s}.hfh-lzw{animation:none}}';
  const SLOW = 20000; // after so many milliseconds without an answer the note says so and offers another try
  let shut = null; // closes the note over the page: there is one at a time, the last wish counts
  const need = (keys, again, box, head, off, own) => {
    const miss = keys.filter(k => HFH.part(k) && !HFH[k]); if (!miss.length) return true;
    // wait for all of them before saying that one failed, so that "Try again" starts every download anew
    const load = anew => Promise.allSettled(miss.map(k => HFH.lazy(k, false, anew))).then(l => { const e = l.filter(x => x.reason).map(x => x.reason); if (e.length) throw e.find(x => x.old) || e[0]; });
    if (head === 'still') { let open = true; const end = f => { if (open) { open = false; clearTimeout(z); if (f) f(); } }, z = off && setTimeout(() => end(off), SLOW); load().then(() => end(again), () => end(off)); return false; }
    if (!document.getElementById('hfh-lz')) { const s = document.createElement('style'); s.id = 'hfh-lz'; s.textContent = CSS; document.head.appendChild(s); }
    const t = T[HFH.LANG] || T.en, el = document.createElement('div'), spin = '<i aria-hidden="true"></i>'; el.className = 'hfh-lz'; el.setAttribute('role', 'status'); el.setAttribute('data-noi18n', '');
    let done = again, run = 0, failed = false;
    const say = (html, btn, f) => { el.innerHTML = html + (btn ? `<button type="button" class="btn">${btn}</button>` : ''); const b = el.querySelector('.btn'); if (b) b.addEventListener('click', f);
      if (!box) { const x = document.createElement('button'); x.type = 'button'; x.className = 'hfh-lzx'; x.setAttribute('aria-label', t[3]); x.textContent = '×'; x.addEventListener('click', () => shut(true)); el.appendChild(x); (b || w).focus({preventScroll: true}); } }; // Escape is heard as long as the focus is in the note
    const go = anew => { const n = ++run, here = f => e => { clearTimeout(z); if (n === run && el.isConnected) f(e); }; failed = false; say(`${spin}<p>${t[0]}</p>`); // here: only the newest try counts, and only while the note is there
      const z = setTimeout(here(() => say(`${spin}<p>${t[6]}</p>`, t[2], () => go(true))), SLOW);
      load(anew).then(here(() => done()), here(e => { if (head === 'soft') { shut(true); return; } failed = true; if (e.old) say(`<p>${t[4]}</p>`, t[5], () => location.reload()); else say(`<p>${t[1]}</p>`, t[2], () => go()); })); };
    if (box) { box.innerHTML = head || ''; box.appendChild(el); go(); return false; }
    if (shut) shut();
    const w = document.createElement('div'), prev = document.activeElement; w.className = 'hfh-lzw'; w.tabIndex = -1; w.appendChild(el);
    w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', t[0]); // a window like the others: the Back key closes it, Tab stays inside
    shut = user => { shut = null; w.remove(); if (prev && prev.isConnected) prev.focus({preventScroll: true}); if (user && off) off(); }; shut.own = own;
    done = () => { shut(); again(); };
    // a tap beside the note closes it only once it says that loading failed: before that it is the second tap of someone in a hurry
    w.addEventListener('click', e => { if (e.target === w && failed) shut(true); }); w.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); shut(true); } });
    document.body.appendChild(w); go(); return false;
  };
  need.close = own => { if (shut && shut.own === own) shut(); };
  return need; })();
%(extra)s// ahead of time: once the page stands, one after the other whenever the browser has nothing to do (so they are there offline too); not with the data saver on
window.addEventListener('load', () => setTimeout(() => { const c = navigator.connection, q = [%(ahead)s], idle = window.requestIdleCallback ? f => requestIdleCallback(f, {timeout: 3000}) : f => setTimeout(f, 200);
  const next = () => { const k = q.shift(); if (k) idle(() => HFH.lazy(k, true).then(next, next)); }; if (!(c && c.saveData)) next(); }, 1500));
// cc-schlank: end of the loader
"""
ORDER = ['POT_WHY', 'CHANGELOG', 'P3D', 'SOON_X']

# --- „Was ist neu“ nachladen (Stand 4.63.294)
CL_A = '\nHFH.CHANGELOG = [\n'
CL_Z = '\n];\nHFH.changelog = lang => HFH.CHANGELOG.map('
CL_NOTE = ("// cc-schlank: the list itself (HFH.CHANGELOG = [...]) lives in data/changelog.*.js and loads with the page \"What's new\"\n"
           "// or when the window \"New since your last visit\" has something to show (HFH.lazy('CHANGELOG')); HFH.VERSION stays here.\n")
CL_FN_OLD = 'HFH.changelog = lang => HFH.CHANGELOG.map('
CL_FN_NEW = 'HFH.changelog = lang => (HFH.CHANGELOG || []).map('
CL_POP_OLD = "  const all = HFH.changelog ? HFH.changelog(HFH.LANG) : [];\n  const fresh = seen === null ?"
CL_POP_NEW = ("  if (!HFH.CHANGELOG && HFH.lazy) { HFH.lazy('CHANGELOG').then(() => { if (HFH.CHANGELOG) newsPopup(); }, () => {}); return; } // cc-schlank: the list loads on demand, then this runs again\n"
              + CL_POP_OLD)
CL_PAGE_OLD = "function newsHtml() {\n  const list = HFH.changelog ? HFH.changelog(HFH.LANG) : [];\n"
CL_PAGE_NEW = ("function newsHtml() {\n"
               "  if (!HFH.CHANGELOG && HFH.lazy) HFH.lazy('CHANGELOG').then(() => { if (HFH.CHANGELOG && S.tab === 'news') renderSide(); }, () => {}); // cc-schlank: the list loads on demand, then the page fills\n"
               "  const list = HFH.changelog ? HFH.changelog(HFH.LANG) : [];\n")

# --- 3D-Ansicht nachladen (Stand 4.63.294)
P3_A = '\n// ---- m3d_data.js\n'
P3_Z = '\n// ---- play.js\n'
P3_NOTE = ("// cc-schlank: m3d_data.js to play3d.js (the 3D view of a match, HFH.P3D with its data) live in data/play3d.*.js and load when\n"
           "// 3D is switched on in a match (HFH.lazy('P3D'), see set3D in play.js)\n")
P3_SET_OLD = ("function set3D(on, quiet) {\n  if (!M) return;\n  settings.d3 = !!on; saveSettings();\n  restage();\n"
              "  if (on && !M.r3) {\n    const st = $p('#plStage');\n")
P3_SET_NEW = ("function set3D(on, quiet, failed) {\n  if (!M) return;\n  settings.d3 = !!on; saveSettings();\n  restage();\n"
              "  if (on && !M.r3) {\n"
              "    // cc-schlank: the 3D view (HFH.P3D) loads on demand; the stage is ready, the view follows when the file is there\n"
              "    if (!HFH.P3D && HFH.lazy && !failed) { const m = M, go = bad => { if (M === m && !m.closed && settings.d3 && !m.r3) set3D(true, quiet, bad); }; HFH.lazy('P3D').then(() => go(!HFH.P3D), () => go(true)); return; }\n"
              "    if (!HFH.P3D && failed) { settings.d3 = false; saveSettings(); restage(); if (!quiet) toastP('3D konnte nicht geladen werden. Prüf deine Verbindung und versuch es noch einmal.'); return; }\n"
              "    const st = $p('#plStage');\n")
P3_PRE_AT = 'const settings = Object.assign({speed: 1, '
P3_PRE = "if (settings.d3 && HFH.lazy) setTimeout(() => { HFH.lazy('P3D').catch(() => {}); }, 1200); // cc-schlank: 3D is on from the last visit, fetch the 3D view ahead of the first match\n"
P3_DICT_AT = "  '3D geht in diesem Browser nicht (kein WebGL).': ["
P3_DICT = "  '3D konnte nicht geladen werden. Prüf deine Verbindung und versuch es noch einmal.': ['The 3D view could not be loaded. Check your connection and try again.', 'La 3D n’a pas pu être chargée. Vérifie ta connexion et réessaie.', 'No se pudo cargar el 3D. Revisa tu conexión e inténtalo de nuevo.'],\n"


# --- „Bald in Global“: die Fenster-Daten nachladen (Stand 4.63.310)
SOON_KEYS = ['\nHFH.SOON_WHY = {', '\nHFH.SOON_FIT = {']
SOON_NOTE = "// cc-schlank: the data itself lives in data/soon_extra.*.js and loads with the view (HFH.lazy('SOON_X'))\n"
SOON_OLD = "  // the week tab chosen on the court is the week of the view\n"
SOON_ALT = ("  // cc-schlank: the data of the \"?\" and fit windows loads with the view; without it (failed download) the view comes without them\n"
            "  if (!H.SOON_X && H.lazy && !noExtra) { H.lazy('SOON_X').then(later, () => { noExtra = true; later(); }); return; }\n"
            + SOON_OLD)  # so bis 23.12.2026
SOON_NEW = ("  // cc-schlank: the windows of the view (HFH.soonTeile) load with it, then their data; if the note is closed or the data fails, the view comes without them\n"
            "  const without = () => { noExtra = true; later(); };\n"
            "  if (H.need && !noExtra && !(H.need(H.soonTeile, later, null, '', without, 'soon') && H.need(['SOON_X'], later, null, 'soft', without, 'soon'))) return;\n"
            + SOON_OLD)
SOON_LET_AT = 'let queued = false;\nconst later = () => { if (queued) return;'


def images(s):
    """data:-Bilder ab MIN Bytes auslagern; der Block hfh-data bleibt, wie er ist."""
    a = s.find('<script type="application/json" id="hfh-data">')
    b = s.find('</script>', a) if a >= 0 else -1
    keep = (a, b) if a >= 0 and b > a else (-1, -1)
    n = [0, 0]

    def sub(m):
        if keep[0] <= m.start() < keep[1]:
            return m.group(0)
        raw = base64.b64decode(m.group(2))
        if len(raw) < MIN:
            return m.group(0)
        fn = f'{hashlib.sha1(raw).hexdigest()[:12]}.{EXT[m.group(1)]}'
        fp = os.path.join(IMG, fn)
        if not os.path.exists(fp):
            with open(fp, 'wb') as o:
                o.write(raw)
        n[0] += 1
        n[1] += len(m.group(0))
        return 'img/x/' + fn

    os.makedirs(IMG, exist_ok=True)
    t = RE.sub(sub, s)
    print(f'Bilder: {n[0]} ausgelagert, {n[1] / 1e6:.2f} MB kleiner')
    return t


ALT = {}                                                       # Datei in cc/data/ → kann weg (eine ältere Fassung)


def put(prefix, text, note, ext='js'):
    """Text als cc/data/<prefix>.<hash>.<ext> schreiben; gibt den Pfad für den Lader zurück. Ältere Fassungen räumt main() weg, wenn die Seite mit den
    neuen Namen geschrieben ist: Bricht ein Lauf vorher ab, passt sonst nichts mehr zusammen."""
    raw = text.encode('utf8')
    fn = f'{prefix}.{hashlib.sha1(raw).hexdigest()[:10]}.{ext}'
    os.makedirs(DATA, exist_ok=True)
    ALT.update({os.path.join(DATA, fn): False, **{old: True for old in glob.glob(os.path.join(DATA, f'{prefix}.*.{ext}')) if os.path.basename(old) != fn}})
    with open(os.path.join(DATA, fn), 'w', encoding='utf8', newline='') as o:
        o.write(f'/* CC-Sim: {note}, von tools/cc-schlank.py aus cc/index.html ausgelagert. Nicht von Hand ändern. */\n' + text)
    print(f'{prefix}: {len(raw) / 1e6:.2f} MB nach cc/data/{fn}')
    return 'data/' + fn


def after_line(s, at, add):
    """add als eigene Zeile hinter die (einzige) Zeile setzen, die at enthält; fehlt sie oder steht add schon da: unverändert."""
    if add in s or s.count(at) != 1:
        return s
    e = s.find('\n', s.find(at))
    return s[:e + 1] + add + s[e + 1:]


def potwhy(s, files):
    """HFH.POT_WHY in eine eigene Datei, Aufrufe einsetzen. Fehlt eine Stelle: nichts tun."""
    a = s.find(WHY_START)
    if a < 0:
        print('POT_WHY: schon ausgelagert (oder nicht vorhanden), nichts zu tun')
        return s
    e = s.find('\n', a + 1)
    line = s[a + 1:e + 1]
    patched = CALL_NEW in s and PRE_NEW in s
    if not line.endswith(WHY_END) or not (patched or (s.count(CALL_OLD) == 1 and s.count(PRE_OLD) == 1)):
        print('POT_WHY: Code-Stellen nicht gefunden, bleibt eingebettet (Skript an den neuen Stand anpassen)')
        return s
    files['POT_WHY'] = put('potguide_why', line, 'Potential-Guide „Warum?“ (HFH.POT_WHY)')
    s = s[:a + 1] + s[a + 1 + len(line):]
    if not patched:
        s = s.replace(CALL_OLD, CALL_NEW).replace(PRE_OLD, PRE_NEW)
    return s


def changelog(s, files):
    """Die Liste HFH.CHANGELOG in eine eigene Datei; Seite und Fenster „Was ist neu“ holen sie bei Bedarf."""
    a = s.find(CL_A)
    if a < 0:
        print('CHANGELOG: schon ausgelagert (oder nicht vorhanden), nichts zu tun')
        return s
    z = s.find(CL_Z, a)
    patched = CL_FN_NEW in s and CL_POP_NEW in s and CL_PAGE_NEW in s
    fresh = s.count(CL_FN_OLD) == 1 and s.count(CL_POP_OLD) == 1 and s.count(CL_PAGE_OLD) == 1
    if z < 0 or s.count(CL_A) != 1 or not (patched or fresh):
        print('CHANGELOG: Code-Stellen nicht gefunden, bleibt eingebettet (Skript an den neuen Stand anpassen)')
        return s
    text = s[a + 1:z + 4]  # „HFH.CHANGELOG = [ … ];\n“
    files['CHANGELOG'] = put('changelog', text, '„Was ist neu“ (HFH.CHANGELOG)')
    s = s[:a + 1] + CL_NOTE + s[z + 4:]
    if not patched:
        s = s.replace(CL_FN_OLD, CL_FN_NEW).replace(CL_POP_OLD, CL_POP_NEW).replace(CL_PAGE_OLD, CL_PAGE_NEW)
    return s


def adressen3d(text, files):
    """Den 3D-Zeichner mit den gemeinsamen Adressen in /3d/ schreiben (tools/gemeinsam.py)."""
    t, missing = gemeinsam.drei_d(text)
    if missing:
        print('P3D: Adressen der 3D-Dateien nicht gefunden (Skript an den neuen Stand anpassen): ' + ' | '.join(missing))
    # tools/sim/drei-d.py setzt einen neuen Zeichner in die Datei: Dann passt ihr Name nicht mehr zum Inhalt, und sie braucht einen neuen
    if t != text or hashlib.sha1(t.encode('utf8')).hexdigest()[:10] not in files.get('P3D', ''):
        files['P3D'] = put('play3d', t, '3D-Ansicht des Matches (HFH.P3D, m3d_data.js bis play3d.js)')


def play3d(s, files):
    """m3d_data.js bis play3d.js (HFH.P3D samt Daten) in eine eigene Datei; set3D holt sie beim Einschalten von 3D."""
    a = s.find(P3_A)
    if a < 0:
        print('P3D: schon ausgelagert (oder nicht vorhanden)')
        fp = os.path.join(ROOT, files.get('P3D', '-'))
        if os.path.exists(fp):
            # lesen() schließt die Datei gleich wieder: put() löscht die alte, unter Windows geht das nur dann
            adressen3d(lesen(fp).split('\n', 1)[1], files)
        return s
    z = s.find(P3_Z, a)
    text = s[a + 1:z] if z > a else ''
    patched = P3_SET_NEW in s
    # außerhalb des Blocks darf nur set3D die 3D-Ansicht anfassen (dort dreimal HFH.P3D), sonst bliebe ein Aufruf ohne Lader
    ok = ('HFH.P3D = {}' in text and text.rstrip().endswith('})(this);') and s.count(P3_A) == 1
          and 'HFH.P3D' not in s[:a].replace('HFH.P3D_', '') and s[z:].count('HFH.P3D') - (4 if patched else 0) == 3
          and (patched or s.count(P3_SET_OLD) == 1))
    if not ok:
        print('P3D: Code-Stellen nicht gefunden, bleibt eingebettet (Skript an den neuen Stand anpassen)')
        return s
    files.pop('P3D', None)
    adressen3d(text, files)
    s = s[:a + 1] + P3_NOTE + s[z:]
    if not patched:
        s = s.replace(P3_SET_OLD, P3_SET_NEW)
    s = after_line(s, P3_PRE_AT, P3_PRE)
    s = after_line(s, P3_DICT_AT, P3_DICT)
    return s


def soon(s, files):
    """HFH.SOON_WHY und HFH.SOON_FIT zusammen in eine eigene Datei; die Ansicht „Bald in Global“ holt sie vor dem Zeichnen."""
    s = s.replace(SOON_ALT, SOON_NEW)
    if SOON_KEYS[0] not in s and SOON_KEYS[1] not in s:
        print('SOON_X: schon ausgelagert (oder nicht vorhanden), nichts zu tun')
        return s
    lines = []
    for k in SOON_KEYS:
        a = s.find(k)
        lines.append(s[a + 1:s.find('\n', a + 1) + 1] if a >= 0 and s.count(k) == 1 else '')
    patched = SOON_NEW in s
    if not all(x.rstrip().endswith('};') for x in lines) or not (patched or (s.count(SOON_OLD) == 1 and s.count(SOON_LET_AT) == 1)):
        print('SOON_X: Code-Stellen nicht gefunden, bleibt eingebettet (Skript an den neuen Stand anpassen)')
        return s
    files['SOON_X'] = put('soon_extra', ''.join(lines) + 'HFH.SOON_X = 1;\n', '„Bald in Global“, Fenster „?“ und „Warum passen diese Spieler zusammen?“ (HFH.SOON_WHY, HFH.SOON_FIT)')
    for x in lines:
        s = s.replace(x, SOON_NOTE, 1)
    if not patched:
        s = s.replace(SOON_OLD, SOON_NEW).replace(SOON_LET_AT, 'let noExtra = false;\n' + SOON_LET_AT)
    return s


# --- Teile, die mit einer Seite oder einem Fenster laden: (Schlüssel, Dateiname, erster und letzter Abschnitt, was es ist).
# potcalc.js bleibt in der Seite: HFH.ccApi rechnet damit die Builds des Teams (für Konten, Scan und Client), und zwar sofort.
TEILE = [
    ('X_WHY', 'why', 'bestnotes.js', 'optcmp.js', 'Zahlen und Texte zu „Warum dieses Team?“ (bestnotes.js bis optcmp.js)'),
    ('X_TIER', 'tierlisten', 'tier_data.js', 'pteam_data.js', 'Daten der Tierlisten und von „Bestes Team je Spieler“ (tier_data.js bis pteam_data.js)'),
    ('X_FIT', 'fit', 'fit.js', 'fit.js', '„Warum passen diese Spieler zusammen?“ (fit.js)'),
    ('X_GUIDE', 'guide', 'potguide_res.js', 'potguide_tips.js', 'Zusätze im Potential-Guide (potguide_res.js, potguide_tips.js)'),
    ('X_READ', 'potread', 'potread.js', 'potread_data.js', 'Potentials aus Bildern lesen (potread.js, potread_data.js)'),
    ('X_SOON', 'soon', 'soon_data.js', 'soon.js', '„Bald in Global“ (soon_data.js bis soon.js)'),
    ('X_PLAY', 'play', 'play.js', 'play.js', 'das spielbare Match (play.js)'),
]
MIT = {'X_PLAY': ['BUFF_IMG']}  # Tabellen aus anderen Abschnitten (eine Zeile HFH.<Name> = …;), die nur dieser Teil benutzt: gehen mit ihm
AHEAD = ['X_UI', 'X_CSS', 'X_PLAY', 'X_WHY', 'X_TIER', 'X_GUIDE', 'X_FIT', 'X_READ', 'X_SOON']  # so der Reihe nach vorab laden
# wo der Kern einen Namen aus so einem Teil nennen darf, ohne dass der Teil schon da ist (dort steht eine Abfrage)
FRAGT = {'TIER2': {'renderNav', 'renderSide'}, 'PTEAM': {'renderNav', 'renderSide', 'ptTeam'}, 'PLAY': {'pickLang'}}  # ptTeam: cc/scantake.js lädt X_TIER vorher
# --- Stellen im Code (Stand 4.63.310): (alt, neu, wie oft)
STELLEN = [
    ("(S.tab === 'tier' && !HFH.TIER2) || (S.tab === 'pteam' && !HFH.PTEAM)", "(S.tab === 'tier' && !HFH.TIER2 && !HFH.part('X_TIER')) || (S.tab === 'pteam' && !HFH.PTEAM && !HFH.part('X_TIER'))", 2),
    ("HFH.PLAY.open({", "HFH.playOpen({", 2),
    ("const R = HFH.PTEAM[reg], x = R && R.T[id]", "const R = HFH.PTEAM && HFH.PTEAM[reg], x = R && R.T[id]", 1),
]
EXTRA = ("HFH.playOpen = o => { if (HFH.need(['X_CSS', 'X_PLAY'], () => HFH.PLAY.open(o))) HFH.PLAY.open(o); }; // the match starts\n"
         "HFH.soonTeile = [%s]; // what \"Soon in Global\" needs for its windows\n")
# „Bald in Global“: Bis die Ansicht geladen ist, steht im Profil-Balken ein gleicher Knopf aus der Seite. Er wird aus soon.js gebaut;
# sieht der Knopf dort einmal anders aus, bleibt der Teil eingebettet.
SOON_BTN = ("btn = document.createElement('button'); btn.type = 'button'; btn.className = 'pf pf-soon'; btn.setAttribute('data-noi18n', '');\n"
            "    btn.innerHTML = `${ICON}<span><b>${L.btn}</b><small>${L.btnSub}</small></span><i>${n}</i>`;\n"
            "    best.before(btn);\n")
SOON_ICON = re.compile(r"^const ICON = ('[^'\n]*');$", re.M)
SOON_TX = re.compile(r"^  (\w\w): \{btn: ('(?:[^'\\\n]|\\.)*'), btnSub: ('(?:[^'\\\n]|\\.)*'),", re.M)
SOON_N = "const n = COMING.length;"
SOON_STELL = r"""// cc-schlank: stand-in for the button of "Soon in Global" until the view (data/soon.*.js) is there. A tap loads it, a view left on loads at once.
(function () {
  const H = window.HFH, T = {%s}, ICON = %s, court = document.getElementById('court');
  const set = v => { try { localStorage.setItem('hfhcc.soon', v); } catch (e) { /* no storage */ } };
  const open = () => { if (H.part('SOON_X')) H.lazy('SOON_X').catch(() => {}); H.need(['X_SOON'].concat(H.soonTeile), () => {}, null, '', () => set('false'), 'soon'); };
  const draw = () => {
    const best = court.querySelector('.profbar [data-prof="best"]'); if (!best || court.querySelector('.pf-soon')) return;
    const L = T[H.LANG] || T.en, b = document.createElement('button'), n = H.SP_ORDER.filter(id => !H.isGlobal(id)).length;
    b.type = 'button'; b.className = 'pf pf-soon'; b.setAttribute('data-noi18n', ''); b.setAttribute('aria-pressed', 'false');
    b.innerHTML = `${ICON}<span><b>${L[0]}</b><small>${L[1]}</small></span><i>${n}</i>`; best.before(b);
    b.addEventListener('click', () => { set('true'); window.scrollTo(0, 0); open(); });
  };
  const mo = new MutationObserver(draw);
  H.soonOff = () => { H.need.close('soon'); set('false'); }; // a team handed over by the hub (cc/scantake.js) ends the view before it is there; its own soonOff comes with data/soon.*.js
  H.soonDa = () => { mo.disconnect(); court.querySelectorAll('.pf-soon').forEach(x => x.remove()); }; // data/soon.*.js calls this first, then draws its own
  mo.observe(court, {childList: true}); draw();
  try { if (JSON.parse(localStorage.getItem('hfhcc.soon'))) open(); } catch (e) { /* no storage */ }
})();
// cc-schlank: end of the stand-in
"""
SEC = re.compile(r'^// ---- ([\w.\-]+\.js)$', re.M)


def voll(s, cc=ROOT):
    """Alle Teile (X_…) wieder in die Seite setzen, damit jeder Lauf von derselben vollen Seite ausgeht."""
    return cc_kapitel.ganz(s, lambda f: lesen(os.path.join(cc, f)))


def bereich(s, first, last):
    """Vom Anfang des Abschnitts first bis zum Ende von last: (Anfang, Ende) oder None"""
    m = [(x.start(), x.group(1)) for x in SEC.finditer(s)]
    names = [n for _, n in m]
    if names.count(first) != 1 or names.count(last) != 1 or names.index(last) < names.index(first):
        return None
    a, i = m[names.index(first)][0], names.index(last) + 1
    if i < len(m):
        return a, m[i][0]
    e = cc_js.ende(s, s.index('\n(function', m[-1][0]) + 1)     # der letzte Abschnitt ist eine Funktion; was dahinter steht, bleibt
    return (a, e + 4) if s.startswith('();\n', e) else None


def knopf(x):
    """Der Stellvertreter für den Knopf „Bald in Global“, aus soon.js gebaut (None: der Knopf sieht dort anders aus)"""
    icon, tx = SOON_ICON.findall(x), SOON_TX.findall(x)
    if x.count(SOON_BTN) != 1 or x.count(SOON_N) != 1 or len(icon) != 1 or 'en' not in {l for l, _, _ in tx}:
        return None
    return SOON_STELL % (', '.join(f'{l}: [{a}, {b}]' for l, a, b in tx), icon[0])


def stellen(s):
    for old, new, n in STELLEN:
        if s.count(old) == n:
            s = s.replace(old, new)
        elif s.count(new) != n:
            print(f'Teile: Stelle nicht gefunden (Skript an den neuen Stand anpassen): {old[:70]}')
    return s


def teile(s, files):
    """ui.js teilen (tools/cc_kapitel.py) und die Abschnitte aus TEILE auslagern, die in der Seite niemand mehr braucht."""
    s = stellen(s)
    where = {t[0]: bereich(s, t[2], t[3]) for t in TEILE}
    text = {k: s[r[0]:r[1]] for k, r in where.items() if r}
    gibt, nennt = {}, {}                                       # Name → Teil, der ihn anlegt; Teil → Namen, die er benutzt
    for k, x in text.items():
        t, _ = cc_js.lies(x, 0, len(x))
        nennt[k] = cc_kapitel.props(x, t, 0, len(t))
        gibt.update({n: k for n in re.findall(r'(?:HFH|H)\.(\w+)\s*=(?!=)', x)})
    for n in re.findall(r'\bH\.(\w+) = ', SOON_STELL):         # soonOff: dafür steht von Anfang an ein Ersatz in der Seite, wer es aufruft, hält den Teil nicht fest
        gibt.pop(n, None)
    # Namen, die andere Abschnitte der Seite beim Laden oder später benutzen: solche Teile bleiben drin
    drin = [(a, b) for a, b in where.values()] + [bereich(s, 'ui.js', 'ui.js')]
    halten = {} if knopf(text.get('X_SOON', '')) else {'X_SOON': 'der Knopf in soon.js sieht anders aus'}
    for m in SEC.finditer(s):
        a, b = bereich(s, m.group(1), m.group(1))
        if not any(x <= a < y for x, y in drin):
            x = LOADER_RE.sub('', s[a:b])
            t, _ = cc_js.lies(x, 0, len(x))
            for n in cc_kapitel.props(x, t, 0, len(t)) & set(gibt):
                halten.setdefault(gibt[n], f'{m.group(1)} benutzt HFH.{n}')
    while True:                                                # ein Teil, den ein festgehaltener Teil braucht, bleibt auch
        mehr = {gibt[n]: f'{k} benutzt HFH.{n}' for k in halten for n in nennt[k] if n in gibt and gibt[n] not in halten}
        if not mehr:
            break
        halten.update(mehr)

    def mit(k, seen=()):                                       # k und alle Teile, die er selbst braucht
        return {k}.union(*(mit(gibt[n], (*seen, k)) for n in nennt[k] if gibt.get(n) not in (None, k, *seen)))
    while True:
        gehen = {k for k in text if k not in halten}
        brauche = {n: sorted(mit(k) & gehen) for n, k in gibt.items() if k in gehen}
        t, datei, kern, fit, note = cc_kapitel.teile(s, brauche, [cc_css.KEY])
        neu = {gibt[n]: f'{sorted(w - FRAGT.get(n, set()))[0]} benutzt HFH.{n}' for n, w in kern.items() if gibt.get(n) in gehen and w - FRAGT.get(n, set())}
        if datei is None:
            print('Teile: ' + '; '.join(note) + ', alles bleibt eingebettet (Skript an den neuen Stand anpassen)')
            return s
        if not neu:
            break
        halten.update(neu)
    for x in note:
        print('Teile: ' + x + (' (Skript an den neuen Stand anpassen)' if 'nicht gefunden' in x else ''))
    files['X_UI'] = put('ui', datei, 'die anderen Unterseiten, Fenster und ihre Texte aus ui.js (tools/cc_kapitel.py)')
    for k, name, first, last, was in TEILE:
        if k not in gehen:
            print(f'{k}: bleibt eingebettet, ' + halten.get(k, f'Abschnitt {first} oder {last} nicht gefunden'))
            continue
        a, b = bereich(t, first, last)
        vor, stell = ('HFH.soonDa();\n', knopf(t[a:b])) if k == 'X_SOON' else ('', '')
        haupt = f'//~{k}.1\n{t[a:b]}'
        t = t[:a] + f'//~{k}.1 {first}{"" if first == last else " to " + last}: see data/{name}.*.js\n' + stell + t[b:]
        for nr, n in enumerate(MIT.get(k, []), 2):
            m = re.search(r'^HFH\.' + n + r' = .*;\n', t, re.M)
            if m and len(re.findall(r'(?<![\w$])' + n + r'(?![\w$])', t)) == 1:
                vor += f'//~{k}.{nr}\n{m.group(0)}'
                t = t[:m.start()] + f'//~{k}.{nr} HFH.{n}\n' + t[m.end():]
        files[k] = put(name, f'{vor}{haupt}//~{k}.0\nHFH.{k} = 1;\n', was)
    files['soon'] = sorted((mit('X_SOON') & gehen | set(fit)) - {'X_SOON'}, key=AHEAD.index)
    return t


def css(s, files):
    """Das CSS der Fenster und Unterseiten auslagern (tools/cc_css.py)."""
    text = []
    for x in re.findall(r'<script src="([\w./-]+)', s):
        fp = os.path.join(ROOT, '..', x[1:]) if x.startswith('/') else os.path.join(ROOT, x)
        if not os.path.exists(fp):
            print(f'CSS: {x} fehlt, ohne dieses Skript ist nicht sicher, was die Seite braucht: bleibt eingebettet')
            return s
        with open(fp, encoding='utf8') as f:
            text.append(f.read())
    t, datei, note = cc_css.teile(s, '\n'.join(text))
    print(note)
    if datei:
        files[cc_css.KEY] = put('style', datei, 'CSS der Fenster und der anderen Unterseiten (tools/cc_css.py)', 'css')
    return t


def loader(s, files):
    """Den Lader mit allen Dateinamen einsetzen: an die Stelle des alten, sonst hinter den Kommentar von potguide_why.js."""
    q = lambda l: ', '.join(f"'{k}'" for k in l)
    text = LOADER % {'files': ', '.join(f"{k}: '{files[k]}'" for k in ORDER + AHEAD if k in files), 'ahead': q(k for k in AHEAD if k in files),
                     'extra': EXTRA % q(files.get('soon', []))}
    if LOADER_RE.search(s):
        return LOADER_RE.sub(lambda m: text, s, count=1)
    a = s.find(LOADER_AT)
    return s[:a] + '\n' + text + s[a + 1:]


def main():
    if '--merge' in sys.argv[:-1]:
        import cc_merge
        return cc_merge.merge(sys.argv[sys.argv.index('--merge') + 1], lambda s, cc: loader(stellen(voll(s, cc)).replace(SOON_ALT, SOON_NEW), {}), put, ORDER)
    s = lesen(HTML)
    if re.search(r'^<<<<<<< ', s, re.M):
        return 'cc/index.html: erst die Konfliktmarken (<<<<<<<) auflösen'
    before = len(s.encode('utf8'))
    from cc_equipment import equipment
    t = images(equipment(voll(s)))
    if hasattr(gemeinsam, 'webp'):  # große PNG als WebP ohne Verlust, mit derselben Tabelle wie Peak: sonst lädt ein Browser beide Fassungen
        t = gemeinsam.webp(t)
    m = cc_kapitel.DATEIEN.search(t)
    files = {k: f for k, f in re.findall(r"(\w+): '([^']+)'", m.group(1)) if k in ORDER} if m else {}
    if '--voll' in sys.argv:
        t = loader(t, files)
    elif m or t.count(LOADER_AT) == 1:
        t = loader(t, files)
        for step in (potwhy, changelog, play3d, soon):
            t = step(t, files)
        t = cc_sprachen.sprachen(t, put, DATA)
        t = loader(css(teile(t, files), files), files)
    else:
        print('Lader: Stelle „// ---- potguide_res.js“ nicht gefunden, nichts wird nachladbar gemacht (Skript anpassen)')
    if t != s:
        with open(HTML, 'w', encoding='utf8', newline='') as f:
            f.write(t)
    for fp in (fp for fp, weg in ALT.items() if weg):
        os.remove(fp)
    after = len(t.encode('utf8'))
    print(f'cc/index.html: {before / 1e6:.2f} MB -> {after / 1e6:.2f} MB')


if __name__ == '__main__':
    sys.exit(main())
