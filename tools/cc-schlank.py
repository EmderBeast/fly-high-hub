#!/usr/bin/env python3
"""CC-Sim schlanker machen (10.12.2026), Gegenstück zu tools/peak-schlank.py.

cc/index.html kommt aus der claude.ai-Zeit, in der alles in EINER Datei stecken musste (12,3 MB, gzip 4,2 MB).
Auf Cloudflare geht das besser. Das Skript macht zwei Dinge, beide ohne Inhalte zu ändern:

1. Bilder: alle eingebetteten data:-Bilder ab 2 KB werden als echte Dateien nach cc/img/x/<hash>.<endung> geschrieben,
   im HTML steht dann nur noch der Pfad. Sie laden erst, wenn sie gebraucht werden, und bleiben 7 Tage im Cache
   (Regel /cc/img/* in _headers). Der Datenblock <script id="hfh-data"> wird nicht angefasst.

2. Potential-Guide „Warum?“ (HFH.POT_WHY, 2,1 MB Text): wandert unverändert nach cc/data/potguide_why.<hash>.js und lädt
   erst, wenn jemand den Potential-Guide öffnet. Dafür werden zwei kleine Stellen im Code ergänzt (Lader + Aufruf im
   Guide). Findet das Skript diese Stellen in einem neuen Stand nicht mehr, bleibt POT_WHY einfach eingebettet.

Die Engine, die Bestteams und alle Spielwerte bleiben Zeichen für Zeichen gleich. Mehrfach ausführen ist harmlos.
Nach jedem neuen CC-Stand vom PC einmal laufen lassen:

    python3 tools/cc-schlank.py
"""
import base64, glob, hashlib, os, re, sys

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
LOADER = ("// cc-schlank (tools/cc-schlank.py): HFH.POT_WHY lives in its own file and loads when the Potential guide is opened.\n"
          "// HFH.lazy(key) -> Promise; a failed download can be tried again.\n"
          "HFH.lazy = (function () { const files = {POT_WHY: '%s'}, jobs = {};\n"
          "  return k => jobs[k] || (jobs[k] = HFH[k] ? Promise.resolve(HFH[k]) : new Promise((ok, no) => { const s = document.createElement('script'); s.src = files[k];\n"
          "    s.onload = () => ok(HFH[k]); s.onerror = () => { delete jobs[k]; s.remove(); no(new Error('load ' + k)); }; document.head.appendChild(s); })); })();\n")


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


def potwhy(s):
    """HFH.POT_WHY in eine eigene Datei, Lader und Aufruf einsetzen. Fehlt eine Stelle: nichts tun."""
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
    raw = line.encode('utf8')
    fn = f'potguide_why.{hashlib.sha1(raw).hexdigest()[:10]}.js'
    os.makedirs(DATA, exist_ok=True)
    for old in glob.glob(os.path.join(DATA, 'potguide_why.*.js')):
        if os.path.basename(old) != fn:
            os.remove(old)
    with open(os.path.join(DATA, fn), 'w', encoding='utf8', newline='') as o:
        o.write('/* CC-Sim: Potential-Guide „Warum?“ (HFH.POT_WHY), von tools/cc-schlank.py aus cc/index.html ausgelagert. Nicht von Hand ändern. */\n' + line)
    # ein alter Lader (früherer Lauf, neuer Stand ohne ihn ist der Normalfall) wird ersetzt, nicht verdoppelt
    s = re.sub(r'// cc-schlank \(tools/cc-schlank\.py\): HFH\.POT_WHY lives.*?\}\)\(\);\n', '', s, flags=re.S)
    a = s.find(WHY_START)
    s = s[:a + 1] + (LOADER % ('data/' + fn)) + s[a + 1 + len(line):]
    if not patched:
        s = s.replace(CALL_OLD, CALL_NEW).replace(PRE_OLD, PRE_NEW)
    print(f'POT_WHY: {len(raw) / 1e6:.2f} MB nach cc/data/{fn}')
    return s


def main():
    with open(HTML, encoding='utf8', newline='') as f:
        s = f.read()
    before = len(s.encode('utf8'))
    t = potwhy(images(s))
    if t != s:
        with open(HTML, 'w', encoding='utf8', newline='') as f:
            f.write(t)
    after = len(t.encode('utf8'))
    print(f'cc/index.html: {before / 1e6:.2f} MB -> {after / 1e6:.2f} MB')


if __name__ == '__main__':
    sys.exit(main())
