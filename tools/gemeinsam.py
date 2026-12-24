"""Was tools/cc-schlank.py und tools/peak-schlank.py beide brauchen (23.12.2026). Wird nur eingebunden, nicht allein gestartet.

drei_d(): Die 3D-Dateien (Modelle, Halle, Bewegungen, 45 MB) liegen einmal für CC und Peak in /3d/. Der 3D-Zeichner aus dem
Simulator-Repo sucht sie neben der Seite (models/, hall/, anim/); hier werden diese drei Adressen umgestellt. Mehrfach
ausführen ist harmlos. Ein neues Modell bekommt in HFH.M3D_GLB.rev eine neue Nummer (?r=…), sonst zeigt der Browser das alte.
tools/hub/gemeinsam-test.cjs prüft es bei jedem PR.
"""

D3 = [("HFH.M3D_GLB = {base: 'models/',", "HFH.M3D_GLB = {base: '/3d/models/',"),
      ("fetch('anim/clips.json')", "fetch('/3d/anim/clips.json')"),
      ("const HALL = {base: 'hall/',", "const HALL = {base: '/3d/hall/',")]


def lesen(fp):
    """Text einer Datei mit \\n am Zeilenende (unter Windows macht Git daraus \\r\\n)."""
    with open(fp, encoding='utf8', newline='') as f:
        return f.read().replace('\r\n', '\n')


def drei_d(s):
    """Text des 3D-Zeichners → (Text mit den Adressen in /3d/, Stellen, die es nicht mehr gibt)."""
    missing = []
    for old, new in D3:
        if s.count(old) == 1:
            s = s.replace(old, new)
        elif s.count(new) != 1:
            missing.append(old)
    return s, missing
