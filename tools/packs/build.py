#!/usr/bin/env python3
"""Baut wiki/lib/packs-data.js (Echtgeld-Packs für den Pull-Planer, auch für den HFH Client nutzbar).

Aufruf: python3 -I tools/packs/build.py <Ordner mit mallrecharge.json> <Stand, z. B. 2026-12-18>

Inhalte und US-Preisstufen kommen aus der Spieltabelle mallrecharge (Global, Platform 1).
Was die Tabelle leer lässt (Inhalt kommt vom Server: Weihnachten/Neujahr, befristete SP-Packs, SP-Banner-Pass,
Vorbesteller-Pack), steht unten von Hand nach valkren.app und ist mit c=1 markiert.
Länderpreise: preise-appstore.json (vom App Store abgelesen, nie umgerechnet)."""
import json, sys
from pathlib import Path

here = Path(__file__).resolve().parent
tables, stand = Path(sys.argv[1]), sys.argv[2]
rows = {r["ID"]: r for r in json.load(open(tables / "mallrecharge.json", encoding="utf-8-sig")) if r["Platform"] == 1}

# Gegenstand -> Feld. 240/327 = UR-Tickets, 950000001 = Auswahlbox SP oder UR
ITEM = {318: "sp", 240: "ur", 327: "ur", 9901: "mem", 108: "dia", 109: "gem", 204000006: "milk", 950000001: "ch"}

def flat(v):
    for x in v or []:
        yield from (flat(x) if isinstance(x, list) else [x])

def reward(r):
    f, out = list(flat(r.get("ItemReward"))), {}
    for i in range(0, len(f), 4):
        k = ITEM.get(f[i + 1])
        if k:
            out[k] = out.get(k, 0) + f[i + 3]
    return out

out = []

def add(pid, group, rid, lim=1, name=None, extra=None):
    r = rows[rid]
    p = {"id": pid, "g": group, "n": name, "usd": float(r["PriceUs"]), "lim": lim}
    p.update(reward(r))
    p.update(extra or {})
    out.append(p)

def com(pid, group, name, usd, lim=1, **k):
    out.append({"id": pid, "g": group, "n": name, "usd": usd, "lim": lim, "c": 1, **k})

# Pässe (days = Laufzeit)
def monthly(pid, rid, name):
    r = rows[rid]
    d = list(flat(r["EveryDayItemReward"]))
    out.append({"id": pid, "g": "pass", "n": name, "usd": float(r["PriceUs"]), "lim": 1, "days": r["TimeOfDuration"],
                "gem": r["TokenValue"], "daily": d[d.index(108) + 2]})
monthly("month", 11040111, "Monthly Pass")
monthly("premium", 11040121, "Premium Monthly Pass")
# Saisonpass 28 Tage: Preis aus der Mall (1990101, dort ohne ItemReward), 680 Sternjuwelen beim Kauf (battletheme, BaseBattlePassReward), über die Stufen
# (battlepassreward) 6 Auswahlboxen und auf Stufe 25 eine SSR-Memory nach Wahl (ssrm, zählt nicht im Wert). DX (1990201) und das Upgrade (1990301) nennt der Wissens-Eintrag
add("season", "pass", 1990101, name="Premium Pass (Volleyball Pass)", extra={"gem": 680, "days": 28, "ch": 6, "ssrm": 1})

# Wöchentliche Ticket-Packs
ROM = ["I", "II", "III", "IV", "V", "VI"]
for pre, label, ids, lims in (
        ("sp", "Supreme Recruit Ticket", range(150002, 150008), (1, 2, 1, 1, 2, 5)),
        ("ur", "Ultra Recruit Ticket", range(135002, 135008), (1, 2, 1, 1, 2, 5)),
        ("mem", "Memory Recruit Ticket", range(119003, 119009), (1, 1, 1, 1, 2, 5))):
    for n, (rid, lim) in enumerate(zip(ids, lims)):
        if rows[rid].get("LimitNum", -1) > 0:
            assert rows[rid]["LimitNum"] == lim, (rid, rows[rid]["LimitNum"])
        add(f"w{pre}{n+1}", "w" + pre, rid, lim, f"{label} {ROM[n]}")

# 14-Tage-Regal (Typ 500): Block, der am ANCHOR beginnt
ANCHOR = "2026-12-19"
for r in sorted(rows.values(), key=lambda r: r["ID"]):
    if r["Type"] == 500 and r.get("Starttime", "").startswith(ANCHOR) and reward(r).keys() & {"sp", "ur", "mem"}:
        n = sum(1 for p in out if p["g"] == "two") + 1
        kind = "Supreme" if "sp" in reward(r) else "Ultra" if "ur" in reward(r) else "Memory"
        num = 1 + sum(1 for p in out if p["g"] == "two" and p["n"].startswith(kind))
        add(f"two{n}", "two", r["ID"], r["LimitNum"], f"{kind} Recruit Special {ROM[num-1]}")

# Je SP-Banner
for n, (usd, q) in enumerate(((19.99, 20), (49.99, 40), (99.99, 80))):
    com(f"lim{n+1}", "banner", f"Supreme Recruit Special {ROM[n]} (Limited)", usd, sp=q)
com("bpass", "banner", "Premium SP Event Banner", 9.99, sp=8, mem=5, gem=680)
com("preorder", "banner", "Deluxe Pre-order Pack", 49.99, sp=50, mem=20)
for n, rid in enumerate((191141, 191142, 191143)):
    add(f"mlim{n+1}", "banner", rid, 1, f"Memory Recruit Special {ROM[n]} (Limited)")
# Je UR-Woche (Rerun)
for n, rid in enumerate((191144, 191145, 191146)):
    add(f"rr{n+1}", "urw", rid, 1, f"Player Rerun Pack {ROM[n]}")
for n, rid in enumerate((191147, 191148, 191149)):
    add(f"mrr{n+1}", "urw", rid, 1, f"Memory Rerun Pack {ROM[n]}")
# Feiertage (Tabelle limitedtimepack: Zeitfenster; Inhalt nach valkren.app)
for pre, name, a, b in (("xmas", "Christmas Luxuries", "2026-12-24", "2026-12-31"), ("ny", "Happy New Year", "2026-12-31", "2027-01-07")):
    for n, (usd, q) in enumerate(((4.99, 10), (9.99, 20), (14.99, 30))):
        com(f"{pre}{n+1}", "event", f"{name} {ROM[n]}", usd, ch=q, mem=q, **{"from": a, "to": b, "need": f"{pre}{n}" if n else ""})
# Täglich
add("ddia", "day", 139003, 1, "Daily Diamond Special Offer")
add("dtrain", "day", 139004, 1, "Daily Training Special Offer")
# Milch
add("milk", "once", 151107, 1, "Healthy Coffee Milk")
# Sternjuwelen direkt
for rid in range(11001, 11007):
    rid += 0
    r = rows[rid]
    gem = r["TokenValue"] + max(0, r["CommonCharge"])
    out.append({"id": f"gem{rid-11000}", "g": "gems", "n": f"{r['TokenValue']} Star Gems", "usd": float(r["PriceUs"]), "lim": 20, "gem": gem})

prices = {k: v for k, v in json.load(open(here / "preise-appstore.json", encoding="utf-8")).items() if not k.startswith("_")}
data = {"stand": stand, "pricesAt": "2026-12-22", "anchor": ANCHOR, "packs": out, "prices": prices}
js = ("/* Erzeugt von tools/packs/build.py – nicht von Hand ändern. */\n(function (d) { if (typeof module !== \"undefined\" && module.exports) module.exports = d; "
      "else window.HFH_PACKS = d; })(" + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ");\n")
(here.parent.parent / "wiki/lib/packs-data.js").write_text(js, encoding="utf-8")
print(len(out), "Packs,", len(prices), "Länder")
