#!/usr/bin/env python3
"""Peak-Seite schlanker machen (08.12.2026).

Die Peak-Dateien kommen aus der claude.ai-Zeit, in der jedes Bild als data:-URL in den Dateien stecken musste.
Auf Cloudflare geht das besser: Bilder als echte Dateien laden nur, wenn sie gebraucht werden, und bleiben im Cache.

Das Skript holt alle data:-Bilder aus peak/index.html, peak-art.js, peak-mem-img.js und peak-subs.js heraus,
speichert sie als peak/img/x/<hash>.<endung> und setzt dort den Pfad ein. Mehrfach ausführen ist harmlos
(ist nichts mehr eingebettet, ändert sich nichts). Nach jedem neuen Peak-Stand vom PC einmal laufen lassen:

    python3 tools/peak-schlank.py

Ausnahmen: Bilder unter 2 KB bleiben eingebettet (eine Anfrage kostet mehr als sie spart).

Der 3D-Zeichner peak-3d.js holt Modelle, Halle und Bewegungen aus /3d/, gemeinsam mit der CC-Seite (tools/gemeinsam.py).
"""
import hashlib, base64, os, re, sys

sys.dont_write_bytecode = True
import gemeinsam

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'peak')
OUT = os.path.join(ROOT, 'img', 'x')
FILES = ['index.html', 'peak-art.js', 'peak-mem-img.js', 'peak-subs.js']
MIN = 2048
EXT = {'webp': 'webp', 'png': 'png', 'jpeg': 'jpg', 'jpg': 'jpg', 'gif': 'gif', 'svg+xml': 'svg'}
RE = re.compile(r'data:image/(webp|png|jpeg|jpg|gif);base64,([A-Za-z0-9+/=]+)')


def adressen3d():
    """peak-3d.js auf die gemeinsamen Adressen in /3d/ umstellen."""
    path = os.path.join(ROOT, 'peak-3d.js')
    with open(path, encoding='utf8', newline='') as f:
        s = f.read()
    t, missing = gemeinsam.drei_d(s)
    if t != s:
        with open(path, 'w', encoding='utf8', newline='') as f:
            f.write(t)
    print('peak-3d.js: ' + ('Adressen nicht gefunden (Skript anpassen): ' + ' | '.join(missing) if missing else 'umgestellt auf /3d/' if t != s else 'holt schon aus /3d/'))


def main():
    os.makedirs(OUT, exist_ok=True)
    total = 0
    for name in FILES:
        path = os.path.join(ROOT, name)
        if not os.path.exists(path):
            continue
        with open(path, encoding='utf8', newline='') as f:
            s = f.read()
        n = [0, 0]

        def sub(m):
            raw = base64.b64decode(m.group(2))
            if len(raw) < MIN:
                return m.group(0)
            h = hashlib.sha1(raw).hexdigest()[:12]
            fn = f'{h}.{EXT[m.group(1)]}'
            fp = os.path.join(OUT, fn)
            if not os.path.exists(fp):
                with open(fp, 'wb') as o:
                    o.write(raw)
            n[0] += 1
            n[1] += len(m.group(0))
            return 'img/x/' + fn

        t = RE.sub(sub, s)
        if t != s:
            with open(path, 'w', encoding='utf8', newline='') as f:
                f.write(t)
        total += n[1]
        print(f'{name}: {n[0]} Bilder ausgelagert, {n[1] / 1e6:.2f} MB kleiner')
    print(f'zusammen {total / 1e6:.2f} MB')
    adressen3d()


if __name__ == '__main__':
    sys.exit(main())
