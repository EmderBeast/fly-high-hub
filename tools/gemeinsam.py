"""Was tools/cc-schlank.py und tools/peak-schlank.py beide brauchen (23.12.2026). Wird nur eingebunden, nicht allein gestartet.

1. drei_d(): Die 3D-Dateien (Modelle, Halle, Bewegungen, 45 MB) liegen einmal für CC und Peak in /3d/. Der 3D-Zeichner aus dem
   Simulator-Repo sucht sie neben der Seite (models/, hall/, anim/); hier werden diese drei Adressen umgestellt. Mehrfach
   ausführen ist harmlos. Ein neues Modell bekommt in HFH.M3D_GLB.rev eine neue Nummer (?r=…), sonst zeigt der Browser das alte.
2. alte_namen(): Teile mit Prüfsumme im Namen (cc/data/<teil>.<hash>.js) heißen nach jeder Änderung anders. Wer die Seite noch
   offen oder ohne Netz gespeichert hat, fragt nach dem alten Namen: _redirects leitet ihn auf den heutigen Stand.
   tools/sim/sync.cjs trägt „Was ist neu“ (changelog) genauso ein.
3. webp(): Große PNG in cc/img/x/ gibt es auch als WebP ohne Verlust (jeder Bildpunkt gleich, ein Drittel kleiner). Die Tabelle nennt
   alt → neu; beide Seiten sollen dieselbe Fassung nehmen, sonst lädt ein Browser beide.
tools/hub/gemeinsam-test.cjs prüft 1 und 2 bei jedem PR und dass es jedes Bild gibt.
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


# Karten- und Memory-Rahmen, Specialty-Zeichen, Platzhalter: PNG → WebP ohne Verlust (sharp, lossless, 23.12.2026)
WEBP = {
        'e3e40c72915a.png': '715d946317ee.webp', '8e290114cffd.png': 'd641b3021cd5.webp', '88d848e0f80c.png': 'e3c21256bc39.webp',
        'fb5af9bfef3d.png': '1dff280fcfbf.webp', 'b44b4fd660bf.png': '61b0867ca513.webp', '3dcf118dba8c.png': '6f533b673060.webp',
        'fff93519aec4.png': '4db9ce253caf.webp', '59031b34ca74.png': 'f7f0cb5c537e.webp', '3030c62c085d.png': '97645564c14a.webp',
        '67d9f9c946a7.png': '0a4f682e45b6.webp', '4d0bf1621c9f.png': 'db331da067b5.webp', '658436cd27d0.png': 'd87363679934.webp',
        '2bf04c3cb116.png': '7f17a6ed2477.webp', '363a9a743b46.png': 'a762ebb6110a.webp', '4f2228b607b7.png': 'db37b021a652.webp',
        'd91aad34ca32.png': '98b138b56c00.webp', '1f1e48b35813.png': 'b76bb9f7a569.webp', 'b58ab6c8e2fc.png': 'cb0c15901053.webp',
        '57415420543d.png': 'fc558be7a1d7.webp', 'fa592a04241e.png': '7bfd0651dd2e.webp', '81c419b0509a.png': 'f99afa7ccfc2.webp',
        '2d559387c1e8.png': 'a5cfc8767223.webp', 'e4b425acb49c.png': '1a17152c4f85.webp',
}
WEBP_RE = re.compile(r'(?<=img/x/)(' + '|'.join(re.escape(k) for k in WEBP) + ')')


def webp(s):
    """Text einer Seite → derselbe Text mit den WebP-Namen (nur wo es die neue Datei gibt)."""
    x = os.path.join(HUB, 'cc', 'img', 'x')
    return WEBP_RE.sub(lambda m: WEBP[m.group(1)] if os.path.exists(os.path.join(x, WEBP[m.group(1)])) else m.group(1), s)
