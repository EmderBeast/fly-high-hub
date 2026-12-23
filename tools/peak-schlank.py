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

2. Halbbilder der Karten: einzeln aus wiki/img/half/<id>.webp (gleiche Größe wie die Zelle im Sammelbild) statt aus 21 Sammelbildern mit je
   8 Spielern. Eine Aufstellung lädt damit ihre 14 Karten statt 6 Bilder zu je 115 KB. Das Skript stellt nur die Tabelle HFH.HALF um;
   ein Spieler ohne Einzelbild bleibt im Sammelbild (peak/img/half-*.webp).

3. Änderungsprotokoll (HFH.CHANGELOG, 0,45 MB Text): wandert unverändert nach peak/data/changelog.<hash>.js. Die Peak-Seite zeigt es
   nirgends, nur tools/wissen/extra.cjs liest es. Die Versionsnummer (HFH.VERSION) bleibt in der Seite.

4. Spieldaten und Meta-Teams: window.HFH_RAW → peak/data/raw.<hash>.js. window.PEAK_META → peak/peak-meta-base.js (Grundstand); die Seite
   lädt statt Grundstand + peak-meta-li, -time, -sub-fix, -res, -cal den fertig zusammengerechneten Stand peak/data/meta.<hash>.js (ein
   Drittel der Menge). Nach jeder Änderung an einer dieser Dateien das Skript laufen lassen. Beide Dateien bleiben im Browser, solange
   sich die Daten nicht ändern. Werkzeuge lesen die Seite über tools/peak/seite.cjs: dort steht wieder alles an seinem alten Platz.

Der 3D-Zeichner peak-3d.js holt Modelle, Halle und Bewegungen aus /3d/, gemeinsam mit der CC-Seite (tools/gemeinsam.py).

Ändert sich ein ausgelagerter Teil, bekommt er einen neuen Namen; der alte Name führt in _redirects zum neuen Stand. Findet das Skript
eine Stelle in einem neuen Stand nicht mehr, bleibt der betreffende Teil, wie er ist, und das Skript sagt es.
"""
import hashlib, base64, glob, json, os, re, struct, subprocess, sys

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

# --- Halbbilder einzeln (Stand 4.63.293): Tabelle in art.js; bei einem Einzelbild ist das Bild so groß wie die Zelle, darum „|| 1“
HALF_DIR = os.path.join(ROOT, '..', 'wiki', 'img', 'half')
HALF_RE = re.compile(r'^HFH\.HALF = (\{"base":"([^"]*)","rw":[\d.]+),"atl":(\[\[.*?\]\]),"map":(\{.*?\}),("xy":\{.*\}\});$', re.M)
HALF_NOTE = "// peak-schlank: einzeln aus /wiki/img/half/<id>.webp statt aus den Sammelbildern (gleiche Größe wie die Zelle)\n"
HALF_CODE = [('f(x / (AW - w) * 100)', 'f(x / (AW - w || 1) * 100)'), ('f(y / (AH - h) * 100)', 'f(y / (AH - h || 1) * 100)')]

# --- Änderungsprotokoll (Stand 4.63.293)
CL_A = '\nHFH.CHANGELOG = [\n'
CL_Z = '\n];\nHFH.changelog = lang => HFH.CHANGELOG.map('
CL_NOTE = "// peak-schlank: die Liste selbst (HFH.CHANGELOG = [...]) liegt in data/changelog.*.js; die Peak-Seite zeigt sie nirgends. HFH.VERSION bleibt hier.\n"
CL_FN_OLD = 'HFH.changelog = lang => HFH.CHANGELOG.map('
CL_FN_NEW = 'HFH.changelog = lang => (HFH.CHANGELOG || []).map('

# --- Spieldaten und Meta-Teams (Stand 4.63.293): ein Skript mit genau diesen zwei Zeilen
DATEN_RE = re.compile(r'<script>(window\.HFH_RAW = [^\n]*;\n)(window\.PEAK_META = [^\n]*;)\n?</script>')
SEITE_JS = os.path.join(ROOT, '..', 'tools', 'peak', 'seite.cjs')
META_BASE = 'peak-meta-base.js'
META_TAGS = ['peak-meta-li.js', 'peak-meta-time.js', 'peak-sub-fix.js', 'peak-meta-res.js', 'peak-meta-cal.js']
NOTE_RAW = 'Spieldaten (window.HFH_RAW)'
NOTE_BASE = '/* Peak: Grundstand der Meta-Teams (window.PEAK_META); die Seite lädt den fertigen Stand data/meta.*.js, siehe tools/peak-schlank.py */\n'
NOTE_META = 'Meta-Teams (window.PEAK_META), fertig zusammengerechnet aus peak-meta-li.js, ' + ', '.join([META_BASE] + META_TAGS[1:])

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


# ---------------------------------------------------------------- 3. Änderungsprotokoll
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


# ---------------------------------------------------------------- 4. Spieldaten und Meta-Teams
def daten(s):
    """HFH_RAW und PEAK_META aus der Seite in peak/data/ legen; der fertige Meta-Stand kommt aus tools/peak/seite.cjs."""
    tag = lambda p: re.search(rf'<script src="data/({p}\.[0-9a-f]{{10}}\.js)"></script>', s)
    m, base = DATEN_RE.search(s), os.path.join(ROOT, META_BASE)
    if m:
        raw, neu = put('raw', m.group(1), NOTE_RAW), NOTE_BASE + m.group(2) + '\n'
        schreib(base, neu)
        s = s[:m.start()] + f'<script src="{raw}"></script><script src="data/meta.{"0" * 10}.js"></script>' + s[m.end():]
        for f in META_TAGS:
            s = s.replace(f'<script src="{f}"></script>', '')
    elif not tag('raw') or not tag('meta') or not os.path.exists(base):
        print('Spieldaten: Skript mit window.HFH_RAW und window.PEAK_META nicht gefunden, bleibt eingebettet (Skript an den neuen Stand anpassen)')
        return s
    alt = tag('meta').group(1)
    if CHECK and m:                                      # der Grundstand ist noch nicht geschrieben, rechnen geht erst danach
        return s
    text = subprocess.run(['node', SEITE_JS, '--meta-text', ROOT], capture_output=True, check=True).stdout.decode('utf8')
    s = s.replace('data/' + alt, put('meta', text, NOTE_META))
    print('Spieldaten: ' + ('ausgelagert' if m else 'schon ausgelagert') + ', Meta-Stand ' + ('passt' if f'data/{alt}' in s else 'neu zusammengerechnet'))
    return s


def main():
    umzug()
    for name in FILES:
        path = os.path.join(ROOT, name)
        if os.path.exists(path):
            schreib(path, bilder(lies(path), name))
    s = lies(HTML)
    vorher = len(s.encode('utf8'))
    s = bilder(s, 'index.html')
    s = halbbilder(s)
    s = changelog(s)
    s = daten(s)
    schreib(HTML, s)
    adressen3d()
    print(f'peak/index.html: {vorher / 1e6:.2f} MB -> {len(s.encode("utf8")) / 1e6:.2f} MB')
    if CHECK and offen:
        print('zu tun (python3 tools/peak-schlank.py laufen lassen): ' + ', '.join(offen))
        return 1


if __name__ == '__main__':
    sys.exit(main())
