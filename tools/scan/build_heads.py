"""Team-Scanner: runde Kopfbilder (Bank) und Coach-Köpfe als Vergleichsatlas (13.12.2026).
Bank im Spiel = Kopfbild head_<id> (wiki/img/head/<id>.webp, 132x156) im Kreis; geeicht an einem Spiel-Screenshot:
Kreis-Quadrat = Ausschnitt [0, 1.12*132] ab der linken oberen Ecke des Kopfbilds.
Coach im Spiel = Coach-Kopf (cc/img/<1..8>-*.png) im Kreis: Quadrat 0.975*Höhe, waagerecht mittig, oben bei 0.1*Höhe.
Aufruf: python3 tools/scan/build_heads.py  (im Repo-Ordner) -> scan/data/heads.webp + heads.json"""
import json, glob, os
from PIL import Image
N = 32
cards = json.load(open('scan/data/cards.json'))['cards']
tiles, ids = [], []
for c in cards:
    p = 'wiki/img/head/%d.webp' % c['id']
    if not os.path.exists(p): continue
    H = Image.open(p).convert('RGBA'); s = 1.12 * H.width
    tiles.append(H.crop((0, 0, round(s), round(s))).resize((N, N), Image.BOX)); ids.append(c['id'])
coach = []
for f in sorted(glob.glob('cc/img/[0-9]-*.png')):
    cid = int(os.path.basename(f).split('-')[0]); H = Image.open(f).convert('RGBA')
    s = 0.975 * H.height; x0 = H.width / 2 - s / 2; y0 = 0.1 * H.height
    tiles.append(H.crop((round(x0), round(y0), round(x0 + s), round(y0 + s))).resize((N, N), Image.BOX)); coach.append(cid)
cols = 16; rows = (len(tiles) + cols - 1) // cols
A = Image.new('RGBA', (cols * N, rows * N), (0, 0, 0, 0))
for k, t in enumerate(tiles): A.paste(t, ((k % cols) * N, (k // cols) * N))
A.save('scan/data/heads.webp', 'WEBP', lossless=True)
json.dump({'n': N, 'cols': cols, 'players': ids, 'coaches': coach}, open('scan/data/heads.json', 'w'))
print(len(ids), 'players', len(coach), 'coaches', os.path.getsize('scan/data/heads.webp'), 'bytes')
