"""Kleiner Leser für JavaScript-Text (23.12.2026). Wird nur von tools/cc_sprachen.py und tools/cc_kapitel.py eingebunden.

Kein ganzer Parser: Er zerlegt den Text in Zeichen, Namen, Texte, Vorlagen `…${…}…`, Muster /…/ und Klammern und findet damit die
Anweisungen auf der obersten Ebene einer Funktion. Was er nicht sicher versteht, meldet er als Fehler (ValueError), dann lassen die
Skripte die Seite, wie sie ist.
"""
import json, re

LEER = re.compile(r'(?:\s+|//[^\n]*|/\*.*?\*/)*', re.S)
WORT = re.compile(r'[A-Za-z_$\u00a1-\uffff][\w$]*')
ZAHL = re.compile(r'(?:\d|\.\d)[\w.]*')
TEXT = re.compile(r"'(?:[^'\\\n]|\\.)*'|\"(?:[^\"\\\n]|\\.)*\"", re.S)
MUSTER = re.compile(r'/(?![*/])(?:[^\\/\[\n]|\\.|\[(?:[^\]\\\n]|\\.)*\])+/[a-z]*')
PUNKT = re.compile(r'=>|\.\.\.|\?\.(?!\d)|.', re.S)
VORLAGE = re.compile(r'(?:[^`\\$]|\\.|\$(?!\{))*', re.S)
# nach diesen Wörtern beginnt mit / ein Muster, nach anderen Namen ist es „geteilt durch“
VOR_MUSTER = {'return', 'typeof', 'case', 'in', 'of', 'delete', 'void', 'throw', 'new', 'else', 'do', 'instanceof', 'yield', 'await'}
AUF, ZU = '([{', ')]}'


def lies(s, i, z, bis_klammer=False):
    """Text s[i:z] → (Liste von (Art, Anfang, Ende, innen), Ende). Art: id, zahl, text, vorlage, muster oder p (Zeichen);
    innen: bei Vorlagen die Stücke in ${…}. bis_klammer: aufhören bei der ersten } ohne Partner."""
    out, tief = [], 0
    while True:
        i = LEER.match(s, i).end()
        if i >= z:
            return out, z
        c = s[i]
        if c == '`':
            innen, e = [], i + 1
            while True:
                e = VORLAGE.match(s, e).end()
                if e >= z:
                    raise ValueError('Vorlage ohne Ende: ' + s[i:i + 60])
                if s[e] == '`':
                    break
                t, e = lies(s, e + 2, z, True)
                innen.append(t)
                e += 1
            out.append(('vorlage', i, e + 1, innen))
            i = e + 1
            continue
        if c in '\'"':
            m, art = TEXT.match(s, i), 'text'
        elif c.isdigit() or (c == '.' and s[i + 1:i + 2].isdigit()):
            m, art = ZAHL.match(s, i), 'zahl'
        elif c == '/':
            v = out[-1] if out else None
            vt = s[v[1]:v[2]] if v else ''
            if v and v[0] == 'p' and vt == '}':
                raise ValueError('/ nach }: ' + s[i - 30:i + 30])
            if not v or (v[0] == 'p' and vt not in ')]') or (v[0] == 'id' and vt in VOR_MUSTER):
                m, art = MUSTER.match(s, i), 'muster'
            else:
                m, art = PUNKT.match(s, i), 'p'
        else:
            m, art = WORT.match(s, i), 'id'
            if not m:
                m, art = PUNKT.match(s, i), 'p'
                if c in AUF:
                    tief += 1
                elif c in ZU:
                    if not tief and bis_klammer and c == '}':
                        return out, i
                    tief -= 1
        if not m:
            raise ValueError('nicht lesbar: ' + s[i:i + 60])
        out.append((art, i, m.end(), None))
        i = m.end()


def paare(s, t):
    """Zu jeder Klammer die Nummer der anderen."""
    out, st = {}, []
    for n, x in enumerate(t):
        if x[0] == 'p' and s[x[1]] in AUF:
            st.append(n)
        elif x[0] == 'p' and s[x[1]] in ZU:
            m = st.pop()
            if AUF.index(s[t[m][1]]) != ZU.index(s[x[1]]):
                raise ValueError('Klammern passen nicht: ' + s[t[m][1]:t[m][1] + 40])
            out[m], out[n] = n, m
    if st:
        raise ValueError('Klammer ohne Ende')
    return out


def namen(s, t):
    """Alle Namen, die in den Zeichen t benutzt werden (Eigenschaften nach einem Punkt und Schlüssel in {…} zählen nicht)."""
    out, n = set(), len(t)
    for i, (art, a, z, innen) in enumerate(t):
        if art == 'vorlage':
            for x in innen:
                out |= namen(s, x)
        elif art == 'id':
            v = s[t[i - 1][1]:t[i - 1][2]] if i and t[i - 1][0] == 'p' else ''
            if v in ('.', '?.') or (v in ('{', ',') and i + 1 < n and s[t[i + 1][1]] == ':'):
                continue
            out.add(s[a:z])
    return out


# ---------------------------------------------------------------- Werte ohne Nebenwirkung
FEST = {'true', 'false', 'null', 'undefined', 'Infinity', 'NaN'}


def rein(s, t, p, a, z):
    """Steht in t[a:z] ein Wert, der beim Anlegen nichts ausführt und nichts liest (Zahl, Text, Liste, Funktion …)?"""
    if a >= z:
        return False
    w = lambda n: s[t[n][1]:t[n][2]]
    if funktion(s, t, p, a, z):
        return True
    if w(a) in ('[', '{') and p.get(a) == z - 1:
        for i, k in liste(s, t, p, a, z - 1):
            if w(a) == '{':
                if t[i][0] in ('id', 'text', 'zahl') and i + 1 < k and w(i + 1) == ':':
                    i += 2
                elif t[i][0] == 'id' and i + 1 < k and w(i + 1) == '(' and w(p[i + 1] + 1) == '{' and p[p[i + 1] + 1] == k - 1:
                    continue                                   # name(…) {…}
                else:
                    return False
            if not rein(s, t, p, i, k):
                return False
        return True
    if w(a) == 'new' and a + 2 < z and w(a + 1) in ('Set', 'Map', 'WeakMap', 'WeakSet') and w(a + 2) == '(' and p[a + 2] == z - 1:
        return all(rein(s, t, p, i, k) for i, k in liste(s, t, p, a + 2, z - 1))
    for n in range(a, z):
        art = t[n][0]
        if art == 'vorlage' and t[n][3] or art == 'id' and w(n) not in FEST or art == 'p' and w(n) not in '+-*/%()!~<>?:&|' or art == 'muster' and z - a > 1:
            return False
    return True


def funktion(s, t, p, a, z):
    """Ist t[a:z] genau ein Funktionsausdruck?"""
    w = lambda n: s[t[n][1]:t[n][2]] if n < z else ''
    if w(a) == 'async' and (w(a + 1) in ('function', '(') or w(a + 2) == '=>'):
        a += 1
    if w(a) == 'function':
        n = a + 1
        while n < z and w(n) != '(':
            n += 1
        return n < z and w(p[n] + 1) == '{' and p[p[n] + 1] == z - 1
    if w(a) == '(' and w(p[a] + 1) == '=>':
        n = p[a] + 2
    elif t[a][0] == 'id' and w(a + 1) == '=>':
        n = a + 2
    else:
        return False
    return n < z and (w(n) != '{' or p[n] == z - 1)


def liste(s, t, p, a, z):
    """Glieder zwischen den Klammern t[a] und t[z]: (von, bis) je Glied, an den Kommas getrennt."""
    n = start = a + 1
    while n < z:
        c = s[t[n][1]:t[n][2]]
        if t[n][0] == 'p' and c in AUF:
            n = p[n]
        elif t[n][0] == 'p' and c == ',':
            if n > start:
                yield start, n
            start = n + 1
        n += 1
    if n > start:
        yield start, n


# ---------------------------------------------------------------- Anweisungen auf der obersten Ebene
def anweisungen(s, t, p, a, z):
    """t[a:z] ist der Rumpf einer Funktion → Liste von Anweisungen: dict(art, namen, a, z) mit a, z = Nummern der Zeichen.
    art: fn (Funktion), wert (const/let mit festem Wert oder Funktion), sonst los (läuft beim Start)."""
    w = lambda n: s[t[n][1]:t[n][2]] if n < z else ''

    def einfach(n):                                            # bis zum Strichpunkt auf dieser Ebene
        while n < z:
            if t[n][0] == 'p':
                c = w(n)
                if c in AUF:
                    n = p[n]
                elif c == ';':
                    return n + 1
            n += 1
        raise ValueError('Anweisung ohne Strichpunkt am Ende')

    def eine(n):                                               # Stelle hinter der Anweisung, die bei n beginnt
        c = w(n)
        if t[n][0] == 'p' and c == '{':
            return p[n] + 1
        if t[n][0] == 'p' and c == ';':
            return n + 1
        if t[n][0] != 'id':
            return einfach(n)
        if c == 'async' and w(n + 1) == 'function':
            n, c = n + 1, 'function'
        if c == 'function' or c == 'class':
            while w(n) not in ('(', '{'):
                n += 1
            if w(n) == '(':
                n = p[n] + 1
            if w(n) != '{':
                raise ValueError('Funktion ohne Rumpf: ' + s[t[n][1]:t[n][1] + 60])
            return p[n] + 1
        if c in ('if', 'for', 'while', 'switch'):
            n += 1
            if w(n) == 'await':
                n += 1
            n = eine(p[n] + 1)
            while c == 'if' and w(n) == 'else':
                n = eine(n + 1)
            return n
        if c == 'try':
            n = p[n + 1] + 1
            if w(n) == 'catch':
                n = p[n + 1] + 1 if w(n + 1) == '(' else n + 1
                n = p[n] + 1
            if w(n) == 'finally':
                n = p[n + 1] + 1
            return n
        if c in ('do', 'return', 'throw', 'break', 'continue', 'import', 'export'):
            raise ValueError('nicht erwartet: ' + s[t[n][1]:t[n][1] + 60])
        return einfach(n)

    out, n = [], a
    while n < z:
        e, c = eine(n), w(n)
        u = {'art': 'los', 'namen': [], 'a': n, 'z': e}
        if c == 'function' or c == 'async' and w(n + 1) == 'function':
            k = n + (2 if c == 'async' else 1)
            u['namen'] = [w(k + 1 if w(k) == '*' else k)]
            u['art'] = 'fn'
        elif c in ('const', 'let', 'var'):
            fest = True
            for i, k in liste(s, t, p, n, e - 1):
                if t[i][0] == 'id':
                    u['namen'].append(w(i))
                    if k > i + 1 and not (w(i + 1) == '=' and rein(s, t, p, i + 2, k)):
                        fest = False
                else:
                    u['namen'] += sorted(namen(s, t[i:p[i]]))  # const {a, b} = …
                    fest = False
            if fest:
                u['art'] = 'wert'
        out.append(u)
        n = e
    return out


# ---------------------------------------------------------------- einzelne Klammern und Glieder (für die Sprachtabellen)
def ende(s, i):
    """s[i] ist eine öffnende Klammer → Stelle hinter der schließenden."""
    t, tief = i, 0
    vor = ''
    while True:
        i = LEER.match(s, i).end()
        c = s[i]
        if c in AUF:
            tief, i, vor = tief + 1, i + 1, c
        elif c in ZU:
            tief, i, vor = tief - 1, i + 1, c
            if not tief:
                return i
        else:
            i, vor = weiter(s, i, vor)


def weiter(s, i, vor):
    """Ein Text, eine Vorlage, ein Muster, ein Wort oder ein Zeichen weiter; vor = was davor stand → (Stelle, davor)"""
    c = s[i]
    if c in '\'"':
        return TEXT.match(s, i).end(), 'x'
    if c == '`':
        e = i + 1
        while True:
            e = VORLAGE.match(s, e).end()
            if s[e] == '`':
                return e + 1, 'x'
            e = lies(s, e + 2, len(s), True)[1] + 1
    if c == '/' and (not vor or vor in '([{,;:=!&|?+-*%^~<>'):
        return MUSTER.match(s, i).end(), 'x'
    m = WORT.match(s, i)
    return (m.end(), 'x') if m else (i + 1, c)


def glieder(s, a, z):
    """Die durch Komma getrennten Glieder zwischen den Klammern s[a] und s[z-1] → Liste (Anfang, Ende) ohne Leerraum und Kommentare."""
    out, i, vor, start, last = [], a + 1, ',', None, None
    while True:
        i = LEER.match(s, i).end()
        if i >= z - 1:
            break
        c = s[i]
        if c == ',':
            if start is not None:
                out.append((start, last))
            start, i, vor = None, i + 1, ','
            continue
        if start is None:
            start = i
        i, vor = (ende(s, i), 'x') if c in AUF else weiter(s, i, vor)
        last = i
    if start is not None:
        out.append((start, last))
    return out


ESC = {'n': '\n', 't': '\t', 'r': '\r', 'b': '\b', 'f': '\f', 'v': '\v', '0': '\0', '\n': ''}


def text_wert(t):
    """'…' oder "…" → der Text."""
    def sub(m):
        x = m.group(1)
        return chr(int(x[1:].strip('{}'), 16)) if x[0] in 'ux' and len(x) > 1 else ESC.get(x, x)
    return re.sub(r'\\(u\{[0-9a-fA-F]+\}|u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|.|\n)', sub, t[1:-1])


def js(x):
    return json.dumps(x, ensure_ascii=False)
