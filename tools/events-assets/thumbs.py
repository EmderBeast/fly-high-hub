"""Vorschaubilder (16:9) für den Startseiten-Kasten "Laufende Events" (Wunsch Emder 15.12.2026).
Baut wiki/img/ev/th/<name>.webp aus den schon vorhandenen Spielbildern im Repo:
  - je Event-Bild art/<key>.webp ein 16:9-Ausschnitt (Logo + Figuren sichtbar),
  - für Events ohne eigenes Spielbild (Match Streak, Turnier, Chain Pack, Vorbesteller …) ein Bild aus
    Spiel-Hintergrund + Spiel-Symbolen/Spielerfiguren, damit man das Event auf einen Blick erkennt.
Aufruf: python3 tools/events-assets/thumbs.py   (aus dem Repo-Ordner)"""
import os
from PIL import Image, ImageFilter, ImageEnhance

R = os.path.join(os.path.dirname(__file__), "..", "..", "wiki", "img")
EV = os.path.join(R, "ev"); OUT = os.path.join(EV, "th"); os.makedirs(OUT, exist_ok=True)
W, H = 320, 180

def load(p): return Image.open(os.path.join(R, p)).convert("RGBA")

def cover(im, fx=0.5, fy=0.5, zoom=1.0):
    s = max(W / im.width, H / im.height) * zoom
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    x = round((im.width - W) * fx); y = round((im.height - H) * fy)
    return im.crop((x, y, x + W, y + H))

def shadow(im, r=6, a=150):
    sh = Image.new("RGBA", im.size, (0, 0, 0, 0)); sh.putalpha(im.getchannel("A").point(lambda v: v * a // 255))
    return sh.filter(ImageFilter.GaussianBlur(r))

def put(base, im, h, cx, by, sh=True):
    """Symbol/Figur mit Höhe h, Mitte cx, Unterkante by einsetzen (mit weichem Schatten)."""
    s = h / im.height; im = im.resize((max(1, round(im.width * s)), round(h)), Image.LANCZOS)
    x, y = round(cx - im.width / 2), round(by - im.height)
    if sh:
        pad = 12; c = Image.new("RGBA", (im.width + 2 * pad, im.height + 2 * pad), (0, 0, 0, 0)); c.alpha_composite(im, (pad, pad))
        base.alpha_composite(shadow(c), (x - pad + 3, y - pad + 4))
    base.alpha_composite(im, (x, y))

def dim(im, f=0.8): return ImageEnhance.Brightness(im.convert("RGB")).enhance(f).convert("RGBA")

def save(im, name): im.convert("RGB").save(os.path.join(OUT, name + ".webp"), "WEBP", quality=82)

# 1) Ausschnitte aus allen Event-Bildern (Logo oben links, Figuren meist rechts -> leicht links ansetzen)
FOCUS = {"guess": 0.5, "running": 0.5, "bp": 0.5, "canteen": 0.0}
for f in sorted(os.listdir(os.path.join(EV, "art"))):
    k = f[:-5]; save(cover(load("ev/art/" + f), FOCUS.get(k, 0.12), 0.5), k)

# 2) Eigene Bilder für Events ohne aussagekräftiges Spielbild
it = lambda n: load("ev/it/" + n + ".webp")
half = lambda i: load("half/%s.webp" % i)

# Match Streak: Spielfeld (isometrisch) + Hinata und Kageyama
b = cover(load("ev/bg/infinite.webp"), 0.5, 0.55, 1.05); put(b, half(1102), 150, 290, 182); put(b, half(1101), 168, 215, 182); save(b, "k-streak")
# Turnier (Summit/National): Halle + Gold-Pokal + Turnier-Abzeichen
b = dim(cover(load("ev/bg/gym.webp"), 0.5, 0.5), 0.75); put(b, it("icon_freematchtrophy_01"), 150, 120, 172); put(b, it("head_nationaltournament_1st_s1"), 96, 240, 150); save(b, "k-national")
# Meisterschaft: Podest-Bild + Pokale
b = cover(load("ev/art/freedom.webp"), 0.5, 0.5); put(b, it("icon_freematchtrophy_01"), 112, 160, 150); put(b, it("icon_freematchtrophy_02"), 80, 88, 160); save(b, "freedom")
# Chain Pack: Chain-Hintergrund + Tafel + Diamant
b = cover(load("ev/bg/chain.webp")); put(b, load("ev/chain/board.webp"), 150, 160, 170); put(b, it("icon_wupin_libao09"), 70, 160, 118, False); put(b, load("ev/chain/gem.webp"), 54, 262, 70); save(b, "chain")
# Vorbesteller-Paket: Bild des zugehörigen Schicksalsduells + Geschenk
for x in ["concepts", "crowcat", "seagulls", "skies", "strongest", "top"]:
    b = cover(load("ev/art/fate-%s.webp" % x), 0.0, 0.5); put(b, it("icon_wupin_libao09"), 92, 272, 176); save(b, "pre-" + x)
b = cover(load("ev/bg/public.webp")); put(b, it("icon_wupin_libao09"), 120, 110, 168); put(b, it("icon_zuanshifufei"), 100, 220, 160); save(b, "pre")
# Lucky Gacha: Bild + goldener Glücksbeutel
b = cover(load("ev/art/luck.webp"), 0.2); put(b, it("icon_goldenluckybag"), 120, 210, 170); save(b, "luck")
# Duelle/Matches ohne eigenes Bild (Battle of Aces, Reserve, Rogue, Scrimmage-Ersatz): Feld + zwei Spieler
b = cover(load("ev/bg/infinite.webp"), 0.5, 0.55, 1.05); put(b, half(1301), 165, 90, 182); put(b, half(1501), 165, 235, 182); save(b, "k-duel")
# Allgemeine Events ohne Bild: Hintergrund + Geschenk
b = cover(load("ev/bg/public.webp")); put(b, it("icon_wupin_libao10"), 120, 160, 168); save(b, "k-gift")
print(len(os.listdir(OUT)), "Bilder in", OUT)
