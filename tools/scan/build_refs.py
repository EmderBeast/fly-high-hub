"""Team-Scanner: Vergleichsbilder aller Karten bauen (13.12.2026).
Eingaben: --card DIR  (ungetrimmte Aufstellungs-Bilder 234x358 je ID: <id>.png, aus teamplayerlihui.ab, siehe README)
          --cc   Pfad zu cc/index.html (HFH.HALF-Atlas = was der CC-Sim auf dem Spielfeld zeigt)
Ausgabe:  scan/data/refs-game.webp, refs-cc.webp (Atlas je 167 Kacheln), cards.json
"""
import json, os, sys, argparse
from PIL import Image
ap = argparse.ArgumentParser(); ap.add_argument('--card'); ap.add_argument('--cc'); ap.add_argument('--names'); ap.add_argument('--out')
a = ap.parse_args()
TW, TH = 48, 73      # Spiel: Leinwand 234x358
CW, CH = 48, 72      # CC: Bildrahmen .art (Seitenverhältnis rw 0.66774)
cc_dir = os.path.dirname(a.cc)
s = open(a.cc, encoding='utf8').read()
i = s.find('HFH.HALF = '); j = s.find('\n', i)
HALF = json.loads(s[i + 11:j].rstrip().rstrip(';'))
i = s.find('"photo":{'); j = s.find('}', i)
PHOTO = json.loads('{' + s[i:j + 1] + '}')['photo']
m = __import__('re').search(r'<script[^>]*id="hfh-data"[^>]*>(.*?)</script>', s, __import__('re').S)
DATA = json.loads(m.group(1))
chars = sorted(DATA['characters'], key=lambda c: c['id'])
atl = {}
def cc_tile(cid):
    S = 8; Fw, Fh = CW * S, CH * S
    out = Image.new('RGBA', (Fw, Fh), (0, 0, 0, 0))
    mm = HALF['map'].get(str(cid))
    if not mm:
        p = os.path.join(cc_dir, 'img', '%d-%s.png' % (cid, PHOTO[str(cid)]))
        im = Image.open(p).convert('RGBA'); im.thumbnail((Fw, Fh)); out.paste(im, ((Fw - im.width) // 2, 0), im)
        return out.resize((CW, CH), Image.LANCZOS)
    an, x, y, w, h = mm; f, AW, AH = HALF['atl'][an]
    if an not in atl: atl[an] = Image.open(os.path.join(cc_dir, 'img', f)).convert('RGBA')
    spr = atl[an].crop((x, y, x + w, y + h))
    RW = HALF['rw']; ri = w / h; L = T = 0
    if ri >= 1.01 * RW: W = 101; Ht = 101 * RW / ri; T = (100 - Ht) / 2
    else: Ht = 100; W = 100 * ri / RW; L = (101 - W) / 2
    o = HALF['xy'].get(str(cid))
    if o: L += o[0] * 1.01; T += o[1]
    pw, ph = max(1, round(W / 100 * Fw)), max(1, round(Ht / 100 * Fh))
    spr = spr.resize((pw, ph), Image.LANCZOS)
    out.paste(spr, (round(L / 100 * Fw), round(T / 100 * Fh)), spr)
    return out.resize((CW, CH), Image.LANCZOS)
n = len(chars); cols = 16; rows = (n + cols - 1) // cols
G = Image.new('RGBA', (cols * TW, rows * TH), (0, 0, 0, 0)); C = Image.new('RGBA', (cols * CW, rows * CH), (0, 0, 0, 0))
meta = []
for k, c in enumerate(chars):
    im = Image.open(os.path.join(a.card, '%d.png' % c['id'])).convert('RGBA').resize((TW, TH), Image.LANCZOS)
    G.paste(im, ((k % cols) * TW, (k // cols) * TH))
    C.paste(cc_tile(c['id']), ((k % cols) * CW, (k // cols) * CH))
    meta.append({'id': c['id'], 'name': c['name'], 'rarity': c['rarity'], 'pos': c['pos'], 'school': c.get('school')})
os.makedirs(a.out, exist_ok=True)
G.save(os.path.join(a.out, 'refs-game.webp'), 'WEBP', lossless=True, method=6); C.save(os.path.join(a.out, 'refs-cc.webp'), 'WEBP', lossless=True, method=6)
json.dump({'v': 1, 'cols': cols, 'game': [TW, TH], 'cc': [CW, CH], 'cards': meta}, open(os.path.join(a.out, 'cards.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print(n, 'Karten')
# Tierlist des CC-Sims (HFH.TIER) für "Lohnt sich für dich" auf der Seite Meine Karten
i = s.find('HFH.TIER = '); j = s.find('\n', i); TIER = json.loads(s[i + 11:j].rstrip().rstrip(';'))
cut = lambda t: (t.split('. ')[0] + '.') if '. ' in t else t
tier = {'date': TIER['date'], 'ver': TIER['ver'], 'list': [{'id': x['id'], 't': x['t'], 'v': x['v'], 'g': x['g'], 'why': [cut(w) for w in x['why'][:2]]} for x in TIER['list']]}
json.dump(tier, open(os.path.join(a.out, 'tier.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
