"""Was tools/cc-schlank.py und tools/peak-schlank.py beide brauchen (23.12.2026). Wird nur eingebunden, nicht allein gestartet.

1. drei_d(): Die 3D-Dateien (Modelle, Halle, Bewegungen, 45 MB) liegen einmal für CC und Peak in /3d/. Der 3D-Zeichner aus dem
   Simulator-Repo sucht sie neben der Seite (models/, hall/, anim/); hier werden diese drei Adressen umgestellt. Mehrfach
   ausführen ist harmlos. Ein neues Modell bekommt in HFH.M3D_GLB.rev eine neue Nummer (?r=…), sonst zeigt der Browser das alte.
2. alte_namen(): Teile mit Prüfsumme im Namen (cc/data/<teil>.<hash>.js) heißen nach jeder Änderung anders. Wer die Seite noch
   offen oder ohne Netz gespeichert hat, fragt nach dem alten Namen: _redirects leitet ihn auf den heutigen Stand.
   tools/sim/sync.cjs trägt „Was ist neu“ (changelog) genauso ein.
tools/hub/gemeinsam-test.cjs prüft beides bei jedem PR.
"""
import os, re

HUB = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
RED = os.path.join(HUB, '_redirects')
RED_A = '# --- Alte Dateinamen der nachgeladenen Teile'
RED_Z = '# --- Ende alte Dateinamen ---\n'
KEEP = 30  # so viele alte Namen je Teil (Cloudflare nimmt höchstens 2.000 feste Regeln)

D3 = [("HFH.M3D_GLB = {base: 'models/',", "HFH.M3D_GLB = {base: '/3d/models/',"),
      ("fetch('anim/clips.json')", "fetch('/3d/anim/clips.json')"),
      ("const HALL = {base: 'hall/',", "const HALL = {base: '/3d/hall/',")]


def drei_d(s):
    """Text des 3D-Zeichners → (Text mit den Adressen in /3d/, Stellen, die es nicht mehr gibt)."""
    missing = []
    for old, new in D3:
        if s.count(old) == 1:
            s = s.replace(old, new)
        elif s.count(new) != 1:
            missing.append(old)
    return s, missing


def alte_namen(folder, part, old, new):
    """In _redirects eintragen: <folder><old> und alle früheren Namen dieses Teils führen zu <folder><new>."""
    if not os.path.exists(RED):
        return
    with open(RED, encoding='utf8', newline='') as f:
        s = f.read()
    a, z = s.find(RED_A), s.find(RED_Z)
    if a < 0 or z < a:
        print('_redirects: Abschnitt „Alte Dateinamen“ nicht gefunden, nichts eingetragen')
        return
    a = s.find('\n', a) + 1
    mine = re.compile(r'^' + re.escape(folder + part) + r'\.[0-9a-z]+\.\w+ ')
    lines = s[a:z].splitlines()
    names = [x.split()[0] for x in lines if mine.match(x)]
    if old:
        names = [n for n in names if n != folder + old] + [folder + old]
    names = [n for n in names if n != folder + new][-KEEP:]
    rest = [x for x in lines if x.strip() and not mine.match(x)]
    t = s[:a] + ''.join(x + '\n' for x in sorted(rest + [f'{n} {folder}{new} 302' for n in names], key=lambda x: x.split('.')[0])) + s[z:]
    if t != s:
        with open(RED, 'w', encoding='utf8', newline='') as f:
            f.write(t)
