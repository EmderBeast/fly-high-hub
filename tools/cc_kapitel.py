"""ui.js der CC-Seite teilen (23.12.2026): Aufstellung sofort, alles andere erst danach. Wird nur von tools/cc-schlank.py eingebunden.

ui.js ist EINE Funktion mit über 1.000 Teilen (Funktionen, Tabellen), die sich gegenseitig benutzen. Dieses Skript liest sie
(tools/cc_js.py) und rechnet aus, was der Start und die Aufstellung wirklich brauchen: Es geht von allem aus, was beim Laden
läuft, und folgt jedem Namen, der darin vorkommt. Was so erreicht wird, bleibt in der Seite („Kern“). Der Rest (die anderen
Unterseiten, die Fenster und ihre Texte) wandert unverändert nach cc/data/ui.<hash>.js.

Abgeschnitten wird nur an festen „Toren“:
- FENSTER: Funktionen, die etwas öffnen oder neu zeichnen und nichts zurückgeben. Im Kern steht dafür ein kleiner
  Stellvertreter mit demselben Namen: Er lädt, was fehlt (HFH.need zeigt solange einen Hinweis), und ruft dann die echte auf.
- SEITEN: was renderSide für die anderen Unterseiten aufruft. Davor steht dort die Abfrage seiteDa.
Wird eine Funktion im Kern an anderer Stelle gebraucht, bleibt sie samt allem, was an ihr hängt, von selbst in der Seite. Neue
Stände aus dem Simulator-Repo brauchen darum nichts Besonderes: Schlimmstenfalls ist die Seite größer als nötig, nie kaputt.

Die Datei läuft in ui.js selbst (HFH.uiLoad, ein eval an Ort und Stelle), sieht also dieselben Variablen wie vorher. Eine
Content-Security-Policy für /cc/ müsste darum 'unsafe-eval' erlauben (tools/hub/cc-teile-test.cjs passt darauf auf).

An den Schnittstellen steht je eine Zeile //~X_UI.<nr>, in der Seite und in der Datei: damit setzt ganz() beides wieder genau
zusammen (für jeden neuen Lauf und für python3 tools/cc-schlank.py --voll; tools/cc-seite.cjs macht es für die anderen Werkzeuge).
"""
import re

import cc_css, cc_js as J

KEY = 'X_UI'
SEC_A, SEC_Z = '\n// ---- ui.js\n', '\n// ---- soon_data.js\n'

# --- die Tore
FENSTER = ['openWhy', 'myWhyOpen', 'fitOpen', 'whyToggle', 'bestDlg', 'openCoach', 'renderCoach', 'openModal', 'renderModal', 'openGW', 'renderGW',
           'openPlan', 'renderPlanWin', 'openQs', 'renderQs', 'aiStart', 'qtPut']
SEITEN = {'inv': ['invHtml', 'bindInv'], 'coach': ['aiHtml', 'bindAi'], 'pots': ['potGuideHtml', 'bindPotGuide'], 'rcalc': ['rcHtml', 'bindRc'],
          'tier': ['tierHtml', 'bindTier', 'tier2Html', 'tier3Html', 'bindTier2'], 'pteam': ['pteamHtml', 'bindPteam'],
          'rules': ['rulesHtml', 'bindRules'], 'io': ['ioHtml', 'bindIO'], 'news': ['newsHtml']}
# Anweisungen, die zwar beim Laden laufen, aber nur auf den anderen Seiten etwas tun: Bilder ablegen und einfügen (jede fragt zuerst,
# ob ihre Seite offen ist), was nur „Bald in Global“ aufruft (ein Fenster, die Global-Teams) und was nur ein Test braucht (coachSteps)
SPAETER = re.compile(r"(?:document|window)\.addEventListener\('(?:paste|dragenter|dragover|dragleave|drop)'|HFH\.(?:openFit|BEST_GL|coachSteps) = ")
START = "'use strict';\n"

# --- Stellen im Code (Stand 4.63.310): (alt, neu, wie oft)
SEITE = ("  const back = '<button type=\"button\" class=\"sback\" id=\"sBack\">← Aufstellung</button>';\n",
         "  const back = '<button type=\"button\" class=\"sback\" id=\"sBack\">← Aufstellung</button>';\n"
         "  if (!seiteDa(side, back)) return; // cc-schlank: the other pages load on demand\n", 1)
WARUM = ("(BEST_WHY[t.fixed] || (SOONV && SOONV.why[t.fixed]))", "(WHY_TEAMS[t.fixed] || (SOONV && SOONV.why[t.fixed]))", 1)
GETESTET = ("why: BEST_WHY[S.teams[S.cur].fixed], cls", "why: whyVon(S.teams[S.cur].fixed), cls", 1)   # Kasten „Im Spiel getestet?“ (hub/teamtested.js) wartet auf why()
RUNDKNOPF = ("$('#tutBtn').addEventListener('click', () => { closeNav(); tutOpen(); });",
             "$('#tutBtn').addEventListener('click', () => { closeNav(); tutKnopf(); });", 1)
RUNDGANG = ("setTimeout(() => { if (!S.modal && S.tab === tab && !TUT_SEEN_NOW.has(tab)) tutOpen(tab); }, 450);",
            "setTimeout(() => { if (!S.modal && S.tab === tab && !TUT_SEEN_NOW.has(tab) && tutDa(tab)) tutOpen(tab); }, 450);", 1)

ST_A = "// cc-schlank: stand-ins (tools/cc_kapitel.py). "
ST_Z = "// cc-schlank: end of the stand-ins\n"
STELL = (ST_A + "What the lineup page does not need at the start (the other pages, the windows, their texts) lives in\n"
         "// data/ui.*.js. That file is code of this very function, evaluated in here, so it sees the same variables. A stand-in has the name of the real\n"
         "// function: it loads what is missing (HFH.need shows a note meanwhile), then calls it. The lists name the files each window or page needs.\n"
         "let UIX = null;\n"
         "window.HFH.uiLoad = cc_schlank_text => { UIX = eval(cc_schlank_text); };\n"
         "const WHY_TEAMS = {%(why)s};\n"
         "const whyVon = k => WHY_TEAMS[k] && (() => HFH.lazy('X_UI').then(() => UIX.BEST_WHY[k]));\n"
         "const TEILE = {%(teile)s};\n"
         "const uix = (name, a) => HFH.need(TEILE[name], () => UIX[name](...a)) ? UIX[name](...a) : undefined;\n"
         "%(fenster)s"
         "const seiteDa = (side, back) => {\n"
         "  const tab = S.tab; if (!TEILE[tab] || HFH.need(TEILE[tab], () => { if (S.tab === tab) renderSide(); }, side, back)) return true;\n"
         "  const sb = $('#sBack'); if (sb) sb.addEventListener('click', () => setNav('lineup')); return false;\n"
         "};\n"
         "const tutDa = tab => HFH.need(TEILE[tab] || [], () => tutAuto(tab), null, 'still');\n"
         "// the button of the tour needs the page: until it is there a note says so (and what to do if it does not come), a page that failed before is drawn first\n"
         "const tutKnopf = () => { const tab = S.tab, auf = () => { if (S.tab !== tab) return; if ($('#side .hfh-lz')) renderSide(); tutOpen(); }; if (HFH.need(TEILE[tab] || [], auf)) auf(); };\n"
         "%(seiten)s" + ST_Z)
X = '$x'                                                       # die echte Funktion heißt in der Datei <name>$x, damit auch sie über den Stellvertreter geht


DATEIEN = re.compile(r"HFH\.lazy = \(function \(\) \{ const files = \{([^}]*)\}")   # die Liste im Lader: Teil → Datei


def ganz(s, lies):
    """Die Seite wieder an einem Stück: an jeder Marke //~X_….<nr> (im CSS /*~X_CSS.<nr>~*/) steht danach der Text aus der Datei. lies(pfad) → Text einer Datei
    aus cc/. Dasselbe macht tools/cc-seite.cjs für die Werkzeuge in Node."""
    m = DATEIEN.search(s)
    files, da = dict(re.findall(r"(\w+): '([^']+)'", m.group(1))) if m else {}, {}

    def stueck(m):
        k, nr = m.group(1), int(m.group(2))
        if k not in da:
            x = re.split(r'//~' + k + r'\.(\d+)\n', lies(files[k]))
            da[k] = {int(n): t for n, t in zip(x[1::2], x[2::2])}
        return re.sub(r'(?<![\w$])function (\w+)' + re.escape(X) + r'\(', r'function \1(', da[k][nr]) if k == KEY else da[k][nr]
    a = s.find(ST_A)
    if a >= 0:
        s = s[:a] + s[s.index(ST_Z, a) + len(ST_Z):]
        for old, new, _ in (SEITE, WARUM, GETESTET, RUNDGANG, RUNDKNOPF):
            s = s.replace(new, old)
    s = re.sub(r'(//~X_\w+\.\d+)(?: [^\n]*)?\n(?:// cc-schlank: stand-in .*?// cc-schlank: end of the stand-in\n)?', r'\1\n', s, flags=re.S)
    return cc_css.ganz(re.sub(r'//~(X_[A-Z]+)\.(\d+)\n', stueck, s), lambda: lies(files[cc_css.KEY]))


def abschnitte(u, t, st, rumpf):
    """Den Text in Stücke teilen, je Anweisung eines (mit dem Kommentar davor und dem Rest ihrer Zeile) → [(von, bis)]"""
    out, last = [], rumpf
    for x in st:
        e = t[x['z'] - 1][2]
        m = re.compile(r'[ \t]*(?://[^\n]*)?\n').match(u, e)
        if m and u[e:m.end()].strip()[:3] != '//~':
            e = m.end()
        out.append((last, e))
        last = e
    return out


def props(u, t, a, z):
    """Namen X aus HFH.X in den Zeichen t[a:z] (auch in ${…})"""
    out, w = set(), lambda l, n: u[l[n][1]:l[n][2]] if n < len(l) else ''

    def geh(l):
        for n, x in enumerate(l):
            if x[0] == 'vorlage':
                for y in x[3]:
                    geh(y)
            elif x[0] == 'id' and w(l, n) in ('HFH', 'H') and w(l, n + 1) in ('.', '?.'):
                out.add(w(l, n + 2))
    geh(t[a:z])
    return out


def teile(s, brauche, css):
    """ui.js in der Seite s teilen. brauche: HFH-Name → Teile (X_WHY …), die ein Fenster dafür vorher lädt; css: Teile, die jedes Tor
    braucht. → (Seite, Text der Datei, {HFH-Name: Funktionen im Kern, die ihn nennen}, Teile für HFH.openFit, Meldungen); Text None: nicht geteilt."""
    a, z = s.find(SEC_A) + 1, s.find(SEC_Z) + 1
    if not a or z < a:
        return s, None, {}, [], ['ui.js nicht gefunden']
    u, note = s[a:z], []
    for name, (old, new, n) in (('Seiten (renderSide)', SEITE), ('„?“ der Teams (teamTabsHtml)', WARUM), ('Test-Stand (bestPotBarHtml)', GETESTET), ('Rundgang (tutAuto)', RUNDGANG), ('Rundgang (Knopf)', RUNDKNOPF)):
        if u.count(old) == n and new not in u:
            u = u.replace(old, new)
        elif u.count(new) != n:
            note.append(f'Stelle für {name} nicht gefunden')
    try:
        t, _ = J.lies(u, 0, len(u))
        p = J.paare(u, t)
        w = lambda n: u[t[n][1]:t[n][2]]
        k = next(i for i in range(len(t)) if w(i) == '{')      # (function () { … })();
        if not u.startswith(START, t[k + 1][1]) or [w(i) for i in range(p[k] + 1, len(t))] != [')', '(', ')', ';']:
            raise ValueError('ui.js ist nicht mehr eine Funktion mit \'use strict\'')
        st = J.anweisungen(u, t, p, k + 3, p[k])
    except (ValueError, KeyError, IndexError, StopIteration) as e:
        return s, None, {}, [], [f'ui.js nicht lesbar ({e})']
    rumpf = t[k + 1][1] + len(START)
    stueck = abschnitte(u, t, st, rumpf)

    wo, anhang = {}, {}                                        # Name → Nummer der Anweisung; Nummer → was sonst noch zu ihr gehört
    for n, x in enumerate(st):
        x['ids'] = J.namen(u, t[x['a']:x['z']])
        for name in x['namen']:
            if name in wo:                                     # zwei Funktionen mit einem Namen: es gilt die letzte, die ältere bleibt bei ihr
                note.append(f'{name} steht zweimal in ui.js, es gilt nur die letzte Fassung')
                anhang.setdefault(n, []).append(wo[name])
                st[wo[name]].update(ids=set(), art='tot')
            wo[name] = n
    fest = {n for n in ('S', 'HFH') if n in wo}
    for n, x in enumerate(st):                                 # NAME.x = {…} und Object.assign(NAME, {…}) gehören zu NAME
        if x['art'] != 'los':
            continue
        i, e = x['a'], x['z'] - 1
        name = None
        if [w(i + d) for d in range(4)] == ['Object', '.', 'assign', '('] and p[i + 3] == e - 1:
            g = list(J.liste(u, t, p, i + 3, e - 1))
            if len(g) == 2 and g[0][1] == g[0][0] + 1 and J.rein(u, t, p, *g[1]):
                name = w(g[0][0])
        elif t[i][0] == 'id' and w(i + 1) == '.' and t[i + 2][0] == 'id' and w(i + 3) == '=' and J.rein(u, t, p, i + 4, e):
            name = w(i)
        if name in wo and name not in fest and st[wo[name]]['art'] == 'wert':
            x['art'] = 'anhang'
            anhang.setdefault(wo[name], []).append(n)
        elif SPAETER.match(u, t[i][1]):
            x['art'] = 'später'

    fenster = [f for f in FENSTER if f in wo and st[wo[f]]['art'] == 'fn']
    seiten = [f for l in SEITEN.values() for f in l if f in wo and st[wo[f]]['art'] == 'fn'] if SEITE[1] in u else []
    zu = set(fenster)
    kern, todo = set(), [n for n, x in enumerate(st) if x['art'] == 'los']
    while todo:
        n = todo.pop()
        if n in kern:
            continue
        kern.add(n)
        ab = zu | (set(seiten) if st[n]['namen'] == ['renderSide'] else set())
        todo += [wo[i] for i in st[n]['ids'] if i in wo and i not in ab] + anhang.get(n, [])
    rest = [n for n in range(len(st)) if n not in kern]
    seiten = [f for f in seiten if wo[f] not in kern]
    if not rest or any(wo[f] in kern for f in fenster):
        return s, None, {}, [], note + ['nichts zu teilen']

    # welche weiteren Dateien braucht ein Tor? Allem folgen, was von dort aus in der ausgelagerten Datei erreichbar ist
    for n in rest:
        st[n]['props'] = props(u, t, st[n]['a'], st[n]['z'])

    def dateien(todo, halt):
        seen, need = set(), set()
        while todo:
            n = todo.pop()
            if n in seen or n in kern:
                continue
            seen.add(n)
            need |= {k for x in st[n]['props'] if x in brauche for k in brauche[x]}
            todo += [wo[i] for i in st[n]['ids'] if i in wo and i not in halt] + anhang.get(n, [])
        return [KEY] + css + sorted(need)
    # Ein Fenster braucht auch, was die Fenster brauchen, die es selbst gleich öffnet (openModal → renderModal): sonst fragt das zweite Tor erst, wenn
    # das erste schon S.modal gesetzt hat. Eine Seite öffnet Fenster nur auf einen Klick, dort hat jedes sein eigenes Tor
    tor = {f: dateien([wo[f]], set(seiten)) for f in fenster}
    tor.update({k: dateien([wo[f] for f in l if f in seiten], zu) for k, l in SEITEN.items() if any(f in seiten for f in l)})
    fit = dateien([n for n, x in enumerate(st) if x['art'] == 'später' and w(x['a'] + 2) == 'openFit'], zu)

    # zusammensetzen: Kern mit Marken, Datei mit denselben Marken
    out, x, nr, last = [u[:rumpf], None], [], 0, None
    for n, (i, e) in enumerate(stueck):
        if n in kern:
            out.append(u[i:e])
        else:
            if last != n - 1:
                nr += 1
                out.append(f'//~{KEY}.{nr}\n')
                x.append(f'//~{KEY}.{nr}\n')
            last, text = n, u[i:e]
            if st[n]['namen'] and st[n]['namen'][0] in zu:
                f = st[n]['namen'][0]
                at = t[st[n]['a']][1] - i
                if not text.startswith(f'function {f}(', at):
                    return s, None, {}, [], note + [f'{f} ist keine einfache Funktion']
                text = text[:at] + f'function {f}{X}(' + text[at + len(f'function {f}('):]
            x.append(text)
    out.append(u[stueck[-1][1]:])
    why = []
    if 'BEST_WHY' in wo and wo['BEST_WHY'] not in kern:
        n = st[wo['BEST_WHY']]
        why = [J.text_wert(w(i)) if t[i][0] == 'text' else w(i) for i, _ in J.liste(u, t, p, n['a'] + 3, p[n['a'] + 3])]
    q = lambda l: '[' + ', '.join(f"'{x}'" for x in l) + ']'
    out[1] = STELL % {'why': ', '.join(f'{k}: 1' for k in why), 'teile': ',\n  '.join(f'{k}: {q(v)}' for k, v in tor.items()),
                      'fenster': ''.join(f"function {f}(...a) {{ return uix('{f}', a); }}\n" for f in fenster),
                      'seiten': ''.join(f"function {f}(...a) {{ return UIX.{f}(...a); }}\n" for f in seiten)}
    x.append(f'//~{KEY}.0\n({{' + ', '.join([f'{f}: {f}{X}' for f in fenster] + seiten + (['BEST_WHY'] if why else [])) + '});\n')
    bleibt = {}
    for n in (n for n in kern if st[n]['art'] != 'tot'):
        for q2 in props(u, t, st[n]['a'], st[n]['z']):
            bleibt.setdefault(q2, set()).add(st[n]['namen'][0] if st[n]['namen'] else u[t[st[n]['a']][1]:][:50].replace('\n', ' '))
    core = ''.join(out)
    note.append(f'ui.js: {len(st)} Teile, {len(kern)} bleiben in der Seite ({len(core.encode("utf8")) / 1024:.0f} KB), {len(rest)} laden später')
    return s[:a] + core + s[z:], ''.join(x), bleibt, fit, note
