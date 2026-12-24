"""Sprachen der CC-Seite einzeln laden (23.12.2026). Wird nur von tools/cc-schlank.py eingebunden, nicht allein gestartet.

i18n.js in cc/index.html trägt jeden Text in mehreren Sprachen: 'Aufstellung': ['Lineup', 'Composition', 'Alineación'].
98 % der Besucher brauchen nur Englisch. Darum bleibt in der Seite nur die englische Spalte, die anderen stehen in
    cc/data/i18n_fr.<hash>.js und cc/data/i18n_es.<hash>.js (dazu wie bisher cc/i18n/pt.js)
und laden nur, wenn jemand die Sprache gewählt hat: beim Start über das kleine Skript im Kopf der Seite (HFH_LANGFILES),
beim Umschalten über pickLang.

Neue Texte trägt man weiter so ein wie früher, mit allen drei Spalten in der Seite: Das Skript holt sie dort ab und legt sie zu den
anderen in die Sprachdatei. Zugeordnet wird über den deutschen Text (bei Regeln: über den Text des Musters), nicht über die
Reihenfolge. Wo derselbe Schlüssel zweimal mit verschiedenen Übersetzungen steht, bleiben die Spalten in der Seite.
"""
import json, os, re

import gemeinsam
from cc_js import ende, glieder, js, text_wert, TEXT

LANGS = [('fr', 'Français', 1), ('es', 'Español', 2)]  # Kürzel, Name, Spalte (in den Regeln R und P eine weiter)
PLAIN = ['D', 'SLOT', 'ACT', 'WORD']                   # Tabellen „deutscher Text → [Englisch, Französisch, Spanisch]“
RULES = ['R', 'P']                                     # Listen „[Muster, Englisch, Französisch, Spanisch]“
SEC_A, SEC_Z = '\n// ---- i18n.js\n', '\n// ---- tier_data.js\n'
ARGS = 'w, C, L, act, sl, phr'                         # was die Regeln, die eine Funktion sind, aus i18n.js benutzen dürfen

# --- Stellen im Code (Stand 4.63.310)
HEAD_OLD = re.compile(r'<script src="(i18n/pt\.js\?v=\w+)"></script>')
HEAD_RE = re.compile(r'<script>/\* cc-schlank: Sprachen\b.*?</script>', re.S)
HEAD = ("<script>/* cc-schlank: Sprachen. English and Deutsch are in the page; the file of a saved Français, Español or Português loads here, before the page script */\n"
        "(function () { var F = window.HFH_LANGFILES = {%s}, o, s;\n"
        "  try { o = (localStorage.getItem('hfhcc:lang') || '').split('|'); s = localStorage.getItem('hfh:lang'); } catch (e) { return; }\n"
        "  if (F[o[0]] && (!(s === 'de' || s === 'en') || o[1] === s)) document.write('<script src=\"' + F[o[0]] + '\"><\\/script>'); })();</script>")
PT_OLD = ("const PTX = root.HFH_PT || {D: {}, K: {}, F: () => ({})};\n"
          "const PTD = PTX.D, PTK = PTX.K, PTF = PTX.F(w);\n")
PT_NEW = "let PTD = {}, PTK = {}, PTF = {}; // cc-schlank: filled by fillLang below\n"
FILL_A = "for (const [tb, o] of [['D', D], ['SLOT', SLOT], ['ACT', ACT], ['WORD', WORD]]) for (const k in o) {"
FILL_B = "for (const r of R.concat(P)) { const f = PTF[r[0].source];"
FILL_HEAD = ("// cc-schlank (tools/cc_sprachen.py): the page itself only carries English and Deutsch. Français and Español come from data/i18n_fr.*.js and\n"
             "// data/i18n_es.*.js (window.HFH_I18N), Português from i18n/pt.js (window.HFH_PT). fillLang(l) puts a loaded file into the tables above\n"
             "// (true = the language is there), HFH.loadLang(l) fetches it first. A text written into the page with all its columns stays as it is.\n"
             "const LFULL = {de: 1, en: 1};\n"
             "const fillLang = l => {\n"
             "  if (LFULL[l]) return true;\n"
             "  if (l !== 'pt') {\n"
             "    const X = (root.HFH_I18N || {})[l], i = IDX[l]; if (!X || !i) return false;\n"
             "    for (const [tb, o] of [['D', D], ['SLOT', SLOT], ['ACT', ACT], ['WORD', WORD]]) for (const k in X[tb]) { const e = o[k]; if (e && e[i] == null) e[i] = X[tb][k]; }\n"
             "    for (const [o, f] of [[R, X.R(" + ARGS + ")], [P, X.P(" + ARGS + ")]]) for (const r of o) { const t = f[r[0].source]; if (t != null && r[1] != null && r[i + 1] == null) r[i + 1] = t; }\n"
             "    return !!(LFULL[l] = 1);\n"
             "  }\n"
             "  const PTX = root.HFH_PT; if (!PTX) return false;\n"
             "  PTD = PTX.D; PTK = PTX.K; PTF = PTX.F(w);\n")
FILL_TAIL = ("  return !!(LFULL.pt = 1);\n"
             "};\n"
             "HFH.hasLang = l => !!LFULL[l] || !(root.HFH_LANGFILES || {})[l];\n"
             "HFH.loadLang = l => new Promise((ok, no) => { if (fillLang(l)) return ok(); const s = document.createElement('script'); s.src = (root.HFH_LANGFILES || {})[l];\n"
             "  s.onload = () => fillLang(l) ? ok() : no(new Error('language ' + l)); s.onerror = () => { s.remove(); no(new Error('language ' + l)); }; document.head.appendChild(s); });\n")
FILL_START_AT = "HFH.tr = s => L() === 'de' ? s : (tr(s) || s);\n"
FILL_START = "Object.keys(IDX).forEach(fillLang); // cc-schlank: the file of the saved language is already there (head of the page)\n"
INIT_OLD = "HFH.i18nInit = function () { document.documentElement.lang = HFH.LANG; observe(); if (HFH.LANG !== 'de') apply(document.body); };\n"
INIT_NEW = ("HFH.i18nInit = function () { document.documentElement.lang = HFH.LANG; observe(); if (HFH.LANG !== 'de') apply(document.body);\n"
            "  const l = HFH.LANG; if (!HFH.hasLang(l)) HFH.loadLang(l).then(() => { if (HFH.LANG === l) { restore(document.body); apply(document.body); } }, () => {}); }; // cc-schlank: the file did not come at the start, try once more\n")
PICK_OLD = ("function pickLang(l, focusId) {\n"
            "  if (l !== HFH.LANG) { HFH.setLang(l);")
PICK_NEW = ("let langWant = null; // cc-schlank: the language that is being loaded, and what to say if that fails\n"
            "const LANG_ERR = {de: 'Konnte nicht geladen werden. Prüf deine Verbindung und versuch es noch einmal.', en: 'Could not be loaded. Check your connection and try again.', fr: 'Chargement impossible. Vérifie ta connexion et réessaie.', es: 'No se pudo cargar. Revisa tu conexión e inténtalo de nuevo.', pt: 'Não foi possível carregar. Verifique sua conexão e tente de novo.'};\n"
            "function pickLang(l, focusId) {\n"
            "  // cc-schlank: Français, Español and Português load on demand. The menu shows the choice at once (the hub looks at aria-selected), the texts follow\n"
            "  const back = langWant && langWant !== HFH.LANG && l === HFH.LANG; langWant = l; // back: another language is still loading, and this one stays after all\n"
            "  if (l !== HFH.LANG && HFH.hasLang && !HFH.hasLang(l)) {\n"
            "    document.querySelectorAll('.langdd').forEach(x => { x.querySelectorAll('[data-lang]').forEach(o => o.setAttribute('aria-selected', o.dataset.lang === l ? 'true' : 'false'));\n"
            "      const b = x.querySelector('.ld-btn'); x.querySelector('.ld-list').hidden = true; b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-busy', 'true'); b.querySelector('span').textContent = langName(l) + ' …'; });\n"
            "    HFH.loadLang(l).then(() => { if (langWant === l) pickLang(l, focusId); }, () => { if (langWant === l) { renderNav(); mountLang(); toast(langName(l), LANG_ERR[HFH.LANG] || LANG_ERR.en, true); } });\n"
            "    return;\n"
            "  }\n"
            "  if (back) { renderNav(); mountLang(); }\n"
            "  if (l !== HFH.LANG) { HFH.setLang(l);")


# ---------------------------------------------------------------- Tabellen
def tabelle(s, name, a, z):
    """Alle Einträge einer Tabelle: [(Schlüssel, [(Anfang, Ende) je Glied der Klammer], Stelle hinter der Klammer)]"""
    rule = name in RULES
    at = s.index(f'\nconst {name} = ' + ('[' if rule else '{'), a, z) + len(f'\nconst {name} = ')
    out = []
    for i, e in glieder(s, at, ende(s, at)):
        if rule:
            g = glieder(s, i, e)
            m = s[g[0][0]:g[0][1]]
            if s[i] != '[' or m[0] != '/':
                raise ValueError('Regel ohne Muster: ' + s[i:i + 60])
            out.append((m[1:m.rindex('/')], g, e))
        else:
            k = TEXT.match(s, i).end() if s[i] in '\'"' else re.compile(r'[\w$]+').match(s, i).end()
            key = text_wert(s[i:k]) if s[i] in '\'"' else s[i:k]
            b = s.index('[', k)
            if s[k:b].strip() != ':':
                raise ValueError('Eintrag ohne Klammer: ' + s[i:i + 60])
            out.append((key, glieder(s, b, ende(s, b)), ende(s, b)))
    return out


def tabellen(s):
    """Text einer Sprachdatei → {Tabelle: {Schlüssel: Text des Glieds}}"""
    out = {}
    for name in PLAIN + RULES:
        at = s.index('\n' + name + ': ')
        at = s.index('{', at)
        out[name] = {}
        for i, e in glieder(s, at, ende(s, at)):
            k = TEXT.match(s, i).end()
            out[name][json.loads(s[i:k])] = s[s.index(':', k) + 1:e].strip()
    return out


def schreiben(code, name, tabs):
    def feld(t):
        return ',\n'.join(js(k) + ': ' + v for k, v in tabs[t].items())
    body = ',\n'.join(f'{t}: {{\n{feld(t)}\n}}' for t in PLAIN) + ',\n' + ',\n'.join(f'{t}: ({ARGS}) => ({{\n{feld(t)}\n}})' for t in RULES)
    return f"(window.HFH_I18N = window.HFH_I18N || {{}}).{code} = {{\n{body}\n}};\n"


def sprachen(s, put, data_dir):
    """Französisch und Spanisch aus der Seite holen, Lader einsetzen. Fehlt eine Stelle: nichts tun."""
    a, z = s.find(SEC_A), s.find(SEC_Z)
    done = PT_NEW in s and FILL_HEAD in s and PICK_NEW in s and INIT_NEW in s and HEAD_RE.search(s) is not None
    fresh = (a >= 0 and len(HEAD_OLD.findall(s)) == 1 and all(s.count(x) == 1 for x in (PT_OLD, '\n' + FILL_A, '\n' + FILL_B, FILL_START_AT, INIT_OLD, PICK_OLD)))
    if z < a or a < 0 or not (done or fresh):
        print('Sprachen: Code-Stellen nicht gefunden, alles bleibt eingebettet (Skript an den neuen Stand anpassen)')
        return s
    head = HEAD_RE.search(s)
    files = dict(re.findall(r"(\w+): '([^']+)'", head.group(0).split('\n')[1])) if head else {'pt': HEAD_OLD.search(s).group(1)}
    try:
        tabs = {n: tabelle(s, n, a, z) for n in PLAIN + RULES}
        old = {c: (tabellen(gemeinsam.lesen(os.path.join(data_dir, '..', files[c]))) if c in files else {n: {} for n in tabs}) for c, _, _ in LANGS}
    except (ValueError, IndexError, KeyError) as e:
        print('Sprachen: Tabellen nicht lesbar, alles bleibt eingebettet: ' + str(e))
        return s
    new = {c: {n: {} for n in tabs} for c, _, _ in LANGS}
    cut = []
    for n, rows in tabs.items():
        first = 1 if n in RULES else 0                 # Stelle der englischen Spalte
        seen, clash = {}, set()
        for key, g, _ in rows:                         # gleicher Schlüssel, andere Texte: bleibt, wie er ist
            cols = tuple(s[x:y] for x, y in g[first + 1:])
            if key in seen and n in RULES and seen[key] != cols:
                clash.add(key)
            seen[key] = cols
        for key, g, e in rows:
            for c, _, i in LANGS:
                if key not in clash and len(g) > first + i:
                    x, y = g[first + i]
                    new[c][n][key] = js(text_wert(s[x:y])) if s[x] in '\'"' and y == TEXT.match(s, x).end() else s[x:y]
                elif key not in clash and key in old[c][n] and len(g) > first:
                    new[c][n].setdefault(key, old[c][n][key])
            if key not in clash and len(g) > first + 1:
                cut.append((g[first][1], e - 1))
    n_cut = sum(y - x for x, y in cut)
    keep, last = [], 0
    for x, y in sorted(cut):
        keep.append(s[last:x])
        last = y
    s = ''.join(keep) + s[last:]
    for c, name, _ in LANGS:
        files[c] = put('i18n_' + c, schreiben(c, name, new[c]), f'Sprache {name}, Texte aus i18n.js')
    text = HEAD % ', '.join(f"{c}: '{files[c]}'" for c in sorted(files))
    if done:
        s = HEAD_RE.sub(lambda m: text, s, count=1)
    else:
        s = HEAD_OLD.sub(lambda m: text, s, count=1)
        s = s.replace(PT_OLD, PT_NEW).replace(INIT_OLD, INIT_NEW).replace(PICK_OLD, PICK_NEW)
        i = s.index('\n' + FILL_A) + 1
        j = s.index('\n', s.index('\n' + FILL_B, i) + 1) + 1
        s = s[:i] + FILL_HEAD + ''.join('  ' + x + '\n' for x in s[i:j].splitlines()) + FILL_TAIL + s[j:]
        s = s.replace(FILL_START_AT, FILL_START_AT + FILL_START)
    print(f'Sprachen: {n_cut / 1e6:.2f} MB Französisch und Spanisch aus der Seite')
    return s
