"""Werbebanner der Spieler (Startbildschirm-Banner) fuers Wiki-Event-Popup, 12.12.2026.
Quelle: UI_System_BannerImage_<Nr> in language/<sprache>/ui/home.ab (2048x906, je Sprache eigener Text).
Zuordnung Nr -> Karten-ID von Hand nach Bildinhalt (Name/Seltenheit im Bild). Fehlend im Dump (12.12.): 2510, 2513, 5604, 5605, 5703, 5704.
Aufruf: python banners.py <Install/Bundle-Ordner>  ->  wiki/img/ev/ban/<de|en>/<Karten-ID>.webp"""
import UnityPy, sys, os
from PIL import Image
MAP = {1601:30,1301:45,1201:50,1704:44,2707:56,2711:57,2605:49,2606:61,1109:60,2301:118,
5001:63,5003:64,5004:90,5005:91,5101:66,5102:67,5103:99,5104:98,5201:70,5202:69,5203:73,5204:104,5205:106,5206:105,
5301:75,5302:74,5303:107,5304:108,5305:109,5306:110,5401:76,5402:77,5501:79,5502:80,5503:81,5504:83,5505:114,5506:113,5507:115,
5601:82,5602:84,5603:85,5701:86,5702:87,5801:88,5802:89,5901:100,5902:102,5903:103,6001:111,6002:112,6101:116,6102:117}
root = sys.argv[1].rstrip('/') + '/'
out0 = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'wiki', 'img', 'ev', 'ban')
for lang in ('en', 'de'):
    tex = {}
    for o in UnityPy.load(root + f'language/{lang}/ui/home.ab').objects:
        if o.type.name == 'Texture2D':
            t = o.read()
            if t.m_Name.startswith('UI_System_BannerImage_'): tex[t.m_Name[22:].replace('-en', '')] = t
    os.makedirs(f'{out0}/{lang}', exist_ok=True)
    for cid, n in MAP.items():
        t = tex.get(str(n))
        if not t: print('fehlt', lang, cid, n); continue
        t.image.convert('RGBA').resize((1024, 453), Image.LANCZOS).save(f'{out0}/{lang}/{cid}.webp', 'WEBP', quality=80, method=6)
