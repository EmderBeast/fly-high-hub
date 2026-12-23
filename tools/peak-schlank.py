#!/usr/bin/env python3
"""Peak-Seite schlanker machen (08.12.2026, in Teilen seit 23.12.2026), Gegenstück zu tools/cc-schlank.py.

Die Peak-Dateien kommen aus der claude.ai-Zeit, in der alles in EINER Datei stecken musste. Auf Cloudflare geht das besser. Das Skript
macht folgende Dinge, alle ohne Inhalte zu ändern. Mehrfach ausführen ist harmlos (ist nichts mehr zu tun, ändert sich nichts). Nach
jedem neuen Peak-Stand vom PC einmal laufen lassen:

    python3 tools/peak-schlank.py            schreiben
    python3 tools/peak-schlank.py --check    nichts schreiben; Exit 1, wenn es etwas zu tun gäbe (prüft tools/hub/leicht-peak-test.cjs)

1. Bilder: alle data:-Bilder ab 2 KB aus peak/index.html, peak-art.js, peak-mem-img.js, peak-subs.js und peak-hb.js werden echte
   Dateien cc/img/x/<hash>.<endung>, in der Seite steht nur noch der Pfad. Sie laden erst, wenn sie gebraucht werden, und bleiben im
   Cache. Bilder unter 2 KB bleiben eingebettet (eine Anfrage kostet mehr als sie spart). Für große PNG steht der Name der WebP-Fassung
   ohne Verlust da (Tabelle in tools/gemeinsam.py). Die Bilder der Meta-Teams (peak-hb.js) laden erst, wenn das Team aufgeklappt ist.
   Gemeinsam mit der CC-Seite: Beide Seiten zeigen viele gleiche Bilder. Darum liegen auch die Bilder von Peak in cc/img/x/ (dorthin
   schreibt tools/cc-schlank.py, Name = Prüfsumme) und die großen Karten- und Memory-Bilder nur in cc/img/: gleiche Adresse = der
   Browser lädt sie einmal. Alte Adressen /peak/img/x/… leitet _redirects weiter; eine Datei, die noch in peak/img/x/ liegt, wäre
   dadurch verdeckt, das Skript räumt sie um.

2. Änderungsprotokoll (HFH.CHANGELOG, 0,45 MB Text): wandert unverändert nach peak/data/changelog.<hash>.js. Die Peak-Seite zeigt es
   nirgends, nur tools/wissen/extra.cjs liest es. Die Versionsnummer (HFH.VERSION) bleibt in der Seite.

Der 3D-Zeichner peak-3d.js holt Modelle, Halle und Bewegungen aus /3d/, gemeinsam mit der CC-Seite (tools/gemeinsam.py).

Ändert sich ein ausgelagerter Teil, bekommt er einen neuen Namen; der alte Name führt in _redirects zum neuen Stand. Findet das Skript
eine Stelle in einem neuen Stand nicht mehr, bleibt der betreffende Teil, wie er ist, und das Skript sagt es.
"""
import hashlib, base64, glob, os, re, sys

sys.dont_write_bytecode = True
import gemeinsam

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'peak')
HTML = os.path.join(ROOT, 'index.html')
DATA = os.path.join(ROOT, 'data')
OUT = os.path.join(ROOT, '..', 'cc', 'img', 'x')
OLD = os.path.join(ROOT, 'img', 'x')
FILES = ['peak-art.js', 'peak-mem-img.js', 'peak-subs.js', 'peak-hb.js']   # mit eingebetteten Bildern, außer index.html
MIN = 2048
EXT = {'webp': 'webp', 'png': 'png', 'jpeg': 'jpg', 'jpg': 'jpg', 'gif': 'gif', 'svg+xml': 'svg'}
RE = re.compile(r'data:image/(webp|png|jpeg|jpg|gif);base64,([A-Za-z0-9+/=]+)')
REL = re.compile(r'(?<![\w/.-])img/x/(?=[0-9a-f]{12}\.\w)')
BASE_OLD, BASE_NEW = "HFH.IMG = Object.assign({base: 'img/'},", "HFH.IMG = Object.assign({base: '/cc/img/'},"

# --- Änderungsprotokoll (Stand 4.63.293)
CL_A = '\nHFH.CHANGELOG = [\n'
CL_Z = '\n];\nHFH.changelog = lang => HFH.CHANGELOG.map('
CL_NOTE = "// peak-schlank: die Liste selbst (HFH.CHANGELOG = [...]) liegt in data/changelog.*.js; die Peak-Seite zeigt sie nirgends. HFH.VERSION bleibt hier.\n"
CL_FN_OLD = 'HFH.changelog = lang => HFH.CHANGELOG.map('
CL_FN_NEW = 'HFH.changelog = lang => (HFH.CHANGELOG || []).map('

CHECK = '--check' in sys.argv
offen = []    # mit --check: was zu schreiben wäre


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
    """Text als peak/data/<prefix>.<hash>.js schreiben, ältere Fassungen entfernen; gibt den Pfad ab der Seite zurück."""
    raw = text.encode('utf8')
    fn = f'{prefix}.{hashlib.sha1(raw).hexdigest()[:10]}.js'
    neu = schreib(os.path.join(DATA, fn), f'/* Peak: {note}, von tools/peak-schlank.py ausgelagert. Nicht von Hand ändern. */\n' + text)
    for old in sorted(glob.glob(os.path.join(DATA, prefix + '.*.js'))):
        if os.path.basename(old) != fn:
            offen.append(os.path.relpath(old, os.path.join(ROOT, '..')) + ' (veraltet)')
            if not CHECK:
                os.remove(old)
                gemeinsam.alte_namen('/peak/data/', prefix, os.path.basename(old), fn)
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
    n = [0, 0]

    def sub(m):
        raw = base64.b64decode(m.group(2))
        if len(raw) < MIN:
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


def adressen3d():
    """peak-3d.js auf die gemeinsamen Adressen in /3d/ umstellen."""
    path = os.path.join(ROOT, 'peak-3d.js')
    t, missing = gemeinsam.drei_d(lies(path))
    neu = schreib(path, t)
    print('peak-3d.js: ' + ('Adressen nicht gefunden (Skript anpassen): ' + ' | '.join(missing) if missing else 'umgestellt auf /3d/' if neu else 'holt schon aus /3d/'))


# ---------------------------------------------------------------- 2. Änderungsprotokoll
def changelog(s):
    """Die Liste HFH.CHANGELOG in eine eigene Datei. Fehlt eine Stelle: nichts tun."""
    a = s.find(CL_A)
    if a < 0:
        print('changelog: schon ausgelagert (oder nicht vorhanden), nichts zu tun')
        return s
    z = s.find(CL_Z, a)
    if z < 0 or s.count(CL_A) != 1 or s.count(CL_FN_OLD) != 1:
        print('changelog: Code-Stellen nicht gefunden, bleibt eingebettet (Skript an den neuen Stand anpassen)')
        return s
    put('changelog', s[a + 1:z + 4], 'Änderungsprotokoll des Simulators (HFH.CHANGELOG)')   # „HFH.CHANGELOG = [ … ];\n“
    return (s[:a + 1] + CL_NOTE + s[z + 4:]).replace(CL_FN_OLD, CL_FN_NEW)


def main():
    umzug()
    for name in FILES:
        path = os.path.join(ROOT, name)
        if os.path.exists(path):
            schreib(path, bilder(lies(path), name))
    s = lies(HTML)
    vorher = len(s.encode('utf8'))
    s = bilder(s, 'index.html')
    s = changelog(s)
    schreib(HTML, s)
    adressen3d()
    print(f'peak/index.html: {vorher / 1e6:.2f} MB -> {len(s.encode("utf8")) / 1e6:.2f} MB')
    if CHECK and offen:
        print('zu tun (python3 tools/peak-schlank.py laufen lassen): ' + ', '.join(offen))
        return 1


if __name__ == '__main__':
    sys.exit(main())
