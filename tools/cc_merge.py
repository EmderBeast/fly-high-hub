"""Zwei Stände der CC-Seite zusammenführen (23.12.2026). Wird nur von tools/cc-schlank.py eingebunden:

    python3 tools/cc-schlank.py --merge <Branch>        statt git merge <Branch>, z. B. --merge origin/main

Ändern zwei Branches etwas an der CC-Seite, heißen ihre Teile in cc/data/ danach verschieden (Prüfsumme im Namen), und git sieht nur noch
fremde Dateien. Darum führt das hier die ganze Seite zusammen: gemeinsamer Vorgänger, eigener und anderer Stand, alle drei wieder an einem
Stück (auch Stände von vor dem Teilen), die Sprachtexte Eintrag für Eintrag. Danach teilt tools/cc-schlank.py neu. Haben beide dieselbe
Stelle geändert, stehen wie bei jedem Merge Konfliktmarken in cc/index.html. Alle anderen Dateien macht git merge wie immer.
"""
import contextlib, io, os, re, subprocess, sys, tempfile, zipfile

import cc_kapitel, cc_sprachen, gemeinsam

HUB = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
CC = os.path.join(HUB, 'cc')


def git(*a, ok=(0,)):
    r = subprocess.run(['git', '-C', HUB, *a], stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if r.returncode not in ok:
        sys.exit(f'git {a[0]}: ' + (r.stderr or r.stdout).decode('utf8', 'replace').strip())
    return r.stdout


def stand(rev, tmp, voll, order):
    """cc/ eines Standes auspacken → (ganze Seite ohne Dateinamen, {Teil: Datei}, {Sprache: Tabellen}), alle Stände in derselben Form"""
    zipfile.ZipFile(io.BytesIO(git('archive', '--format=zip', rev, 'cc/index.html', 'cc/data'))).extractall(tmp)
    cc = os.path.join(tmp, 'cc')
    s = gemeinsam.lesen(os.path.join(cc, 'index.html'))
    m = cc_kapitel.DATEIEN.search(s)
    files = {k: f for k, f in re.findall(r"(\w+): '([^']+)'", m.group(1)) if k in order} if m else {}
    if set(files) != set(order):
        sys.exit(f'{rev}: der Stand ist zu alt ({", ".join(sorted(set(order) - set(files)))} noch in der Seite), bitte von Hand zusammenführen')
    texte, sagt = {}, io.StringIO()

    def merken(name, text, was):
        texte[name[-2:]] = text
        return f'data/{name}.js'
    with contextlib.redirect_stdout(sagt):
        s = cc_sprachen.sprachen(voll(s, cc), merken, os.path.join(cc, 'data'))
    if len(texte) != len(cc_sprachen.LANGS):
        sys.exit(f'{rev}: bitte von Hand zusammenführen. ' + sagt.getvalue())
    return s, files, {c: cc_sprachen.tabellen(x) for c, x in texte.items()}


def drei(v, a, b):
    """dreiseitig: was nur eine Seite geändert hat, gilt; haben es beide, gilt der andere Stand"""
    return a if b == v else b


def merge(rev, voll, put, order):
    if git('status', '--porcelain', '--untracked-files=no').strip():
        sys.exit('Es gibt Änderungen, die noch nicht eingecheckt sind: erst git commit, dann noch einmal')
    basis = git('merge-base', 'HEAD', rev).decode().strip()
    if basis == git('rev-parse', rev + '^{commit}').decode().strip():
        sys.exit(f'{rev} ist schon enthalten, nichts zu tun')
    with tempfile.TemporaryDirectory() as tmp:
        (v, fv, lv), (a, fa, la), (b, fb, lb) = [stand(r, os.path.join(tmp, n), voll, order) for r, n in ((basis, 'v'), ('HEAD', 'a'), (rev, 'b'))]
        for k in order:
            if fa[k] != fv[k] and fb[k] != fv[k] and fa[k] != fb[k]:
                print(f'ACHTUNG: {fv[k]} haben beide Stände geändert. Genommen ist {fb[k]}; was nur in {fa[k]} stand, bitte neu eintragen (tools/sim/sync.cjs)')
        files = {k: drei(fv[k], fa[k], fb[k]) for k in order}
        paths = []
        for n, s in (('a', a), ('v', v), ('b', b)):
            paths.append(os.path.join(tmp, n + '.html'))
            with open(paths[-1], 'w', encoding='utf8', newline='') as f:
                f.write(s)
        r = subprocess.run(['git', 'merge-file', '-p', '-L', 'HEAD', '-L', 'Vorgänger', '-L', rev, *paths], stdout=subprocess.PIPE)
        if not 0 <= r.returncode < 128:
            sys.exit('git merge-file ist gescheitert, bitte von Hand zusammenführen')
        s, streit = r.stdout.decode('utf8'), r.returncode
        git('merge', '--no-commit', '--no-ff', rev, ok=(0, 1))                 # alles andere; cc/index.html und cc/data/ folgen
        git('rev-parse', '--verify', 'MERGE_HEAD')
        data = os.path.join(CC, 'data')
        os.makedirs(data, exist_ok=True)
        for fn in os.listdir(data):
            os.remove(os.path.join(data, fn))
        da = {n: os.listdir(os.path.join(tmp, n, 'cc', 'data')) for n in 'vab'}
        teile = {fn.split('.')[0] for fn in da['a'] + da['b']}
        for n in 'vab':                                                        # alle Fassungen hinlegen: put() räumt die alten weg
            d = os.path.join(tmp, n, 'cc', 'data')
            for fn in [x for x in da[n] if x.split('.')[0] in teile]:
                with open(os.path.join(d, fn), 'rb') as x, open(os.path.join(data, fn), 'wb') as y:
                    y.write(x.read())
    folge = {n: [] for n in cc_sprachen.PLAIN + cc_sprachen.RULES}              # die Texte in der Reihenfolge der Seite, wie sie das Teilen danach schreibt
    if not streit:
        folge = {n: [k for k, _, _ in cc_sprachen.tabelle(s, n, s.find(cc_sprachen.SEC_A), s.find(cc_sprachen.SEC_Z))] for n in folge}
    for c, name, _ in cc_sprachen.LANGS:
        for n in la[c]:
            for k, x in la[c][n].items():
                if lb[c][n].get(k) not in (x, lv[c][n].get(k), None) and x != lv[c][n].get(k):
                    print(f'ACHTUNG: {name} zu „{k}“ haben beide geändert. Genommen ist {lb[c][n][k]}, nicht {x}')
        t = {n: {k: drei(lv[c][n].get(k), la[c][n].get(k), lb[c][n].get(k)) for k in dict.fromkeys([*folge[n], *la[c][n], *lb[c][n]])} for n in la[c]}
        t = {n: {k: x for k, x in rows.items() if x is not None} for n, rows in t.items()}
        s = s.replace(f"'data/i18n_{c}.js'", "'" + put('i18n_' + c, cc_sprachen.schreiben(c, name, t), f'Sprache {name}, Texte aus i18n.js') + "'")
    m = cc_kapitel.DATEIEN.search(s)
    s = s[:m.start(1)] + ', '.join(f"{k}: '{f}'" for k, f in files.items()) + s[m.end(1):]
    with open(os.path.join(CC, 'index.html'), 'w', encoding='utf8', newline='') as f:
        f.write(s)
    for k, f in files.items():                                                 # von Teilen wie „Was ist neu“ bleibt die gültige Fassung
        neu = os.path.basename(f)
        teil = neu.split('.')[0]
        for fn in os.listdir(data):
            if fn.split('.')[0] == teil and fn != neu:
                os.remove(os.path.join(data, fn))
    if streit:
        print(f'{streit} Stelle(n) haben beide geändert: in cc/index.html die Marken <<<<<<< auflösen, dann python3 tools/cc-schlank.py, git add -A, git commit')
        return 1
    # als eigenes Programm, falls der andere Stand auch die Skripte geändert hat
    if subprocess.run([sys.executable, os.path.join(HUB, 'tools', 'cc-schlank.py')], stdout=subprocess.DEVNULL).returncode:
        print('tools/cc-schlank.py ist gescheitert: Fehler oben lösen, dann noch einmal laufen lassen, git add -A, git commit')
        return 1
    git('add', '-A', 'cc/index.html', 'cc/data', 'cc/img/x')
    offen = git('diff', '--name-only', '--diff-filter=U').decode('utf8').split()
    print('CC-Seite zusammengeführt und neu geteilt. ' + ('Noch zu lösen: ' + ', '.join(offen) if offen else 'Prüfen: node tools/hub/cc-teile-test.cjs') + ', dann git commit')
    return 0
