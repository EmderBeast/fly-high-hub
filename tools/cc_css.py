"""CSS der CC-Seite teilen (23.12.2026): Was nur in Fenstern und auf den anderen Unterseiten vorkommt, lädt mit ihnen. Wird nur von
tools/cc-schlank.py eingebunden.

Das große <style> der Seite hat rund 3.900 Regeln, die Aufstellung braucht davon ein Viertel. Eine Regel wandert nur dann nach
cc/data/style.<hash>.css, wenn sie auf der Aufstellung nie greifen kann: Jeder ihrer Selektoren verlangt eine Klasse oder id, die der
Kern der Seite gar nicht erzeugen kann. Dafür wird der ganze Text der Seite (nach dem Teilen von ui.js) und aller Skripte
gelesen, die sie einbindet:
- Klassen: jedes Wort in diesem Text zählt als möglich, egal wo es steht; auch zusammengesetzte Namen (r-${…}, 'k-' + …).
- ids: nur, was als id="…" oder .id = '…' vorkommt.
- @keyframes gehen mit, wenn sie weder im Rest des CSS noch im Kern genannt werden. Alles andere (@font-face, :root …) bleibt.
Im Zweifel bleibt eine Regel in der Seite.

An jeder Schnittstelle steht /*~X_CSS.<nr>~*/, in der Seite und in der Datei. Ist die Datei da, setzt der Lader den vollen Text wieder
in dasselbe <style>: gleiche Reihenfolge wie vorher, also gewinnt überall dieselbe Regel.
"""
import re

KEY = 'X_CSS'
MARKE = re.compile(r'/\*~' + KEY + r'\.(\d+)~\*/')
STYLE = '<style>/* Look: '
KOMMENTAR = re.compile(r'/\*.*?\*/', re.S)


def regeln(css):
    """Die Stücke auf der obersten Ebene: [(Anfang mit Kommentar davor, Anfang, Ende)]"""
    out, i, n = [], 0, len(css)
    leer = re.compile(r'(?:\s+|/\*.*?\*/)*', re.S)
    halt = re.compile(r'/\*|["\'{};]|url\((?!["\'])')
    while True:
        a = leer.match(css, i).end()
        if a >= n:
            return out
        j, tief = a, 0
        while True:
            m = halt.search(css, j)
            if not m:
                raise ValueError('Regel ohne Ende: ' + css[a:a + 60])
            j, c = m.end(), m.group(0)
            if c == '/*':
                j = css.index('*/', j) + 2
            elif c in '"\'':
                while css[j] != c:
                    j += 2 if css[j] == '\\' else 1
                j += 1
            elif c.startswith('url'):
                j = css.index(')', j) + 1
            elif c == '{':
                tief += 1
            elif c == '}':
                tief -= 1
                if not tief:
                    break
                if tief < 0:
                    raise ValueError('Klammer zu viel: ' + css[a:a + 60])
            elif not tief:                                     # ; ohne Klammer davor: @import und Ähnliches
                break
        out.append((i, a, j))
        i = j


def kommas(h):
    """Selektoren trennen, nicht an Kommas in Klammern"""
    out, tief, last = [], 0, 0
    for i, c in enumerate(h):
        if c in '([':
            tief += 1
        elif c in ')]':
            tief -= 1
        elif c == ',' and not tief:
            out.append(h[last:i])
            last = i + 1
    return out + [h[last:]]


def braucht(sel):
    """Klassen und ids, ohne die ein Selektor nie greift. Was in :not( … ), :is( … ), :has( … ) oder [ … ] steht, zählt nicht."""
    s = re.sub(r'"[^"]*"|\'[^\']*\'', '', sel)
    while True:
        k = re.sub(r'\([^()]*\)', '', s)
        if k == s:
            break
        s = k
    return re.findall(r'([.#])([A-Za-z_][\w-]*)', re.sub(r'\[[^\]]*\]', '', s))


def namen(t):
    """Was der Text t an Klassen und ids erzeugen kann → Funktion (Art, Name) → möglich?"""
    worte = {x.lower() for x in re.findall(r'[A-Za-z_][\w-]*', t)}
    ids = {x.lower() for x in re.findall(r'\bid=\\?["\']([\w-]+)', t)} | {x.lower() for x in re.findall(r'\.id\s*=\s*["\'`]([\w-]+)', t)} \
        | {x.lower() for x in re.findall(r'setAttribute\(["\']id["\'],\s*["\'`]([\w-]+)', t)}
    vorn, hinten = set(), set()                                # Anfänge und Enden zusammengesetzter Namen
    for m in re.finditer(r'\b(?:class|id)=\\?(["\'])', t):     # class="a x-${…}-y"
        i, cur = m.end(), ''
        while i < len(t) and i < m.end() + 900 and t[i] not in (m.group(1), '\n', '>'):
            if t.startswith('${', i):
                vorn.add(re.search(r'[\w-]*$', cur).group(0))
                tief, i, cur = 1, i + 2, ''
                while tief and i < len(t):
                    tief += {'{': 1, '}': -1}.get(t[i], 0)
                    i += 1
                hinten.add(re.match(r'[\w-]*', t[i:i + 60]).group(0))
                continue
            cur += t[i]
            i += 1
        else:
            if t[i:i + 1] == m.group(1) and re.match(r'\s*\+', t[i + 1:i + 9]):   # 'class="x-' + …: das " war das Ende des Textes
                vorn.add(re.search(r'[\w-]*$', cur).group(0))
    for m in re.finditer(r"([\w-]+)['\"`]\s*\+|([\w-]+)\$\{|\+\s*['\"`]([\w-]+)|\}([\w-]+)", t):
        a, b = m.group(1) or m.group(2), m.group(3) or m.group(4)
        nah = re.search(r'class|\.id\b|["\']id["\']', t[max(0, m.start() - 160):m.start()].rsplit('\n', 1)[-1])
        if a and (a[-1] in '-_' or nah):
            vorn.add(a)
        if b and (b[0] in '-_' or nah):
            hinten.add(b)
    v1, v2 = {x.lower() for x in vorn if len(x) == 1}, tuple(x.lower() for x in vorn if len(x) > 1)
    h1, h2 = {x.lower() for x in hinten if len(x) == 1}, tuple(x.lower() for x in hinten if len(x) > 1)
    merk = {}
    kurz = lambda x: x.isdigit() or x in worte                 # p${i} → p1, aber auch p${'li'} → pli

    def geht(art, n):
        if (art, n) not in merk:
            x = n.lower()
            merk[art, n] = x in (worte if art == '.' else ids) or x.startswith(v2) or x.endswith(h2) or x[0] in v1 and kurz(x[1:]) or x[-1] in h1 and kurz(x[:-1])
        return merk[art, n]
    return geht, worte


def ganz(s, lies):
    """Das volle CSS wieder in die Seite setzen (lies() → Text der Datei)."""
    if not MARKE.search(s):
        return s
    x = MARKE.split(lies())
    da = dict(zip(x[1::2], x[2::2]))
    return MARKE.sub(lambda m: da[m.group(1)], s)


def teile(s, skripte):
    """Das große <style> in s teilen; skripte: Text aller Skripte, die die Seite einbindet → (Seite, Text der Datei oder None, Meldung)"""
    a = s.find(STYLE)
    if a < 0:
        return s, None, 'CSS: das große <style> nicht gefunden, bleibt eingebettet (Skript an den neuen Stand anpassen)'
    a += len('<style>')
    css = s[a:s.index('</style>', a)]
    geht, worte = namen(re.sub(r'<style[^>]*>.*?</style>', '', s, flags=re.S) + skripte)
    bilder, raus = [], []

    def geh(von, bis):                                         # → bleibt hier etwas stehen?
        bleibt, weg = False, []
        for i, x, j in regeln(css[von:bis]):
            i, x, j = von + i, von + x, von + j
            k = css.find('{', x, j)
            kopf = KOMMENTAR.sub('', css[x:k]).strip() if k > 0 else '@'
            if re.match(r'@(media|container|supports)\b', kopf):
                n = len(raus)
                if geh(k + 1, j - 1):
                    bleibt = True
                    continue
                del raus[n:]
                weg.append((i, j))
            elif re.match(r'@(-webkit-)?keyframes\b', kopf):
                bilder.append((kopf.split()[1], i, j))
                bleibt = True
            elif kopf.startswith('@') or any(all(geht(*n) for n in braucht(sel)) for sel in kommas(kopf)):
                bleibt = True
            else:
                weg.append((i, j))
        raus.extend(weg)
        return bleibt
    try:
        geh(0, len(css))
    except (ValueError, IndexError) as e:
        return s, None, f'CSS: nicht lesbar ({e}), bleibt eingebettet (Skript an den neuen Stand anpassen)'

    def rest(l):
        out, last = [], 0
        for i, j in sorted(l):
            out.append(css[last:i])
            last = j
        return ''.join(out) + css[last:]
    text = re.sub(r'@(-webkit-)?keyframes\s+[\w-]+', '', rest(raus))
    raus += [(i, j) for n, i, j in bilder if n.lower() not in worte and not re.search(r'(?<![\w-])' + re.escape(n) + r'(?![\w-])', text)]
    raus.sort()
    seite, datei, last, nr = [], [], 0, 0
    for i, j in raus:
        if i != last or not nr:
            nr += 1
            seite.append(css[last:i] + f'/*~{KEY}.{nr}~*/')
            datei.append(f'/*~{KEY}.{nr}~*/')
        datei.append(css[i:j])
        last = j
    neu = ''.join(seite) + css[last:]
    return s[:a] + neu + s[a + len(css):], ''.join(datei) + f'/*~{KEY}.0~*/\n', \
        f'CSS: {len(raus)} Regeln laden später, {len(neu.encode()) / 1024:.0f} von {len(css.encode()) / 1024:.0f} KB bleiben in der Seite'
