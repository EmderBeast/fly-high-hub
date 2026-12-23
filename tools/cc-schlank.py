#!/usr/bin/env python3
"""CC-Sim schlanker machen (10.12.2026), Gegenstück zu tools/peak-schlank.py.

cc/index.html kommt aus der claude.ai-Zeit, in der alles in EINER Datei stecken musste (12,3 MB, gzip 4,2 MB).
Auf Cloudflare geht das besser. Das Skript macht fünf Dinge, alle ohne Inhalte zu ändern:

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
   der Seite). Peak macht es mit peak-3d.js genauso. Modelle, Halle und Bewegungen holt der Zeichner aus /3d/ (gemeinsam mit
   Peak, tools/gemeinsam.py): das Skript stellt die drei Adressen um, auch in einer schon ausgelagerten Datei.

5. „Bald in Global“ (HFH.SOON_WHY und HFH.SOON_FIT, 1,3 MB Text für „?“ und „Warum passen diese Spieler zusammen?“): wandert
   unverändert nach cc/data/soon_extra.<hash>.js und lädt erst, wenn jemand „Bald in Global“ öffnet. tools/wissen/extra.cjs
   liest die Datei mit.

Ändert sich ein ausgelagerter Teil, bekommt er einen neuen Namen; der alte Name führt in _redirects zum neuen Stand.
Für 2 bis 5 werden kleine Stellen im Code ergänzt (Lader HFH.lazy + Aufrufe). Findet das Skript eine dieser Stellen in
einem neuen Stand nicht mehr, bleibt der betreffende Teil einfach eingebettet und das Skript sagt es.

Die Engine (alles, was die Sim-Worker zwischen „// ---- engine.js“ und „// ---- art.js“ lesen, bis auf die Changelog-Liste),
die Bestteams und alle Spielwerte bleiben Zeichen für Zeichen gleich. Mehrfach ausführen ist harmlos.
Nach jedem neuen CC-Stand vom PC einmal laufen lassen:

    python3 tools/cc-schlank.py
"""
import base64, glob, hashlib, os, re, sys

sys.dont_write_bytecode = True
import gemeinsam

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
LOADER_RE = re.compile(r'// cc-schlank \(tools/cc-schlank\.py\): .*?\}\)\(\);\n', re.S)
FILES_RE = re.compile(r"HFH\.lazy = \(function \(\) \{ const files = \{([^}]*)\}")
LOADER_AT = '\n// ---- potguide_res.js'
LOADER = ("// cc-schlank (tools/cc-schlank.py): big parts that are not needed at the start live in their own files and load on demand:\n"
          "// POT_WHY with the Potential guide, CHANGELOG with \"What's new\", P3D (the 3D view of a match) with the 3D switch,\n"
          "// SOON_X (the \"?\" and fit windows of \"Soon in Global\") with that view. HFH.lazy(key) -> Promise; a failed download can be tried again.\n"
          "HFH.lazy = (function () { const files = {%s}, jobs = {};\n"
          "  return k => jobs[k] || (jobs[k] = HFH[k] ? Promise.resolve(HFH[k]) : new Promise((ok, no) => { const s = document.createElement('script'); s.src = files[k];\n"
          "    s.onload = () => ok(HFH[k]); s.onerror = () => { delete jobs[k]; s.remove(); no(new Error('load ' + k)); }; document.head.appendChild(s); })); })();\n")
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
SOON_NEW = ("  // cc-schlank: the data of the \"?\" and fit windows loads with the view; without it (failed download) the view comes without them\n"
            "  if (!H.SOON_X && H.lazy && !noExtra) { H.lazy('SOON_X').then(later, () => { noExtra = true; later(); }); return; }\n"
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


def put(prefix, text, note):
    """Text als cc/data/<prefix>.<hash>.js schreiben, ältere Fassungen entfernen; gibt den Pfad für den Lader zurück."""
    raw = text.encode('utf8')
    fn = f'{prefix}.{hashlib.sha1(raw).hexdigest()[:10]}.js'
    os.makedirs(DATA, exist_ok=True)
    for old in glob.glob(os.path.join(DATA, prefix + '.*.js')):
        if os.path.basename(old) != fn:
            os.remove(old)
            gemeinsam.alte_namen('/cc/data/', prefix, os.path.basename(old), fn)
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
    if t != text or 'P3D' not in files:
        files['P3D'] = put('play3d', t, '3D-Ansicht des Matches (HFH.P3D, m3d_data.js bis play3d.js)')


def play3d(s, files):
    """m3d_data.js bis play3d.js (HFH.P3D samt Daten) in eine eigene Datei; set3D holt sie beim Einschalten von 3D."""
    a = s.find(P3_A)
    if a < 0:
        print('P3D: schon ausgelagert (oder nicht vorhanden)')
        fp = os.path.join(ROOT, files.get('P3D', '-'))
        if os.path.exists(fp):
            with open(fp, encoding='utf8', newline='') as f:
                adressen3d(f.read().split('\n', 1)[1], files)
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


def loader(s, files):
    """Den Lader mit allen Dateinamen einsetzen: an die Stelle des alten, sonst hinter den Kommentar von potguide_why.js."""
    text = LOADER % ', '.join(f"{k}: '{files[k]}'" for k in ORDER if k in files)
    if LOADER_RE.search(s):
        return LOADER_RE.sub(lambda m: text, s, count=1)
    a = s.find(LOADER_AT)
    return s[:a] + text + s[a:]


def main():
    with open(HTML, encoding='utf8', newline='') as f:
        s = f.read()
    before = len(s.encode('utf8'))
    t = images(s)
    m = FILES_RE.search(t)
    files = dict(re.findall(r"(\w+): '([^']+)'", m.group(1))) if m else {}
    if m or t.count(LOADER_AT) == 1:
        had = dict(files)
        for step in (potwhy, changelog, play3d, soon):
            t = step(t, files)
        if files and (files != had or not m):
            t = loader(t, files)
    else:
        print('Lader: Stelle „// ---- potguide_res.js“ nicht gefunden, nichts wird nachladbar gemacht (Skript anpassen)')
    if t != s:
        with open(HTML, 'w', encoding='utf8', newline='') as f:
            f.write(t)
    after = len(t.encode('utf8'))
    print(f'cc/index.html: {before / 1e6:.2f} MB -> {after / 1e6:.2f} MB')


if __name__ == '__main__':
    sys.exit(main())
