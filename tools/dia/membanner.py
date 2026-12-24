# -*- coding: utf-8 -*-
"""Memory-Banner (Supreme) von Global aus den Spieltabellen -> wiki/lib/membanner.js (window.HFH_MEMB) für die Pull-Planer.

    python3 tools/dia/membanner.py <tables_gl> <stand YYYY-MM-DD> [ausgabe.js]

Läuft auch am Ende von tools/hfh_events.py mit (gleicher Tabellen-Ordner). Braucht recallgachaconf, recallgachapoolconf und
recalling aus dem Global-Dump, dazu wiki/lib/release.js, events.js, events-old.js und hfh-data.js aus dem Hub.

gl  Banner der Zähler-Gruppe 4 (RuleID 9 = ein Memory, 94 = Auswahl), so wie sie in der Tabelle stehen (UTC). Die alten
    „Mythic“-Banner (RuleID 5 / 99, Gruppe 3) haben einen eigenen Zähler und kommen nicht vor. m = Memory-IDs des Hubs
    (recalling.SkillId), c = Karte dazu.
of  Karte -> ihr Memory, nur wenn es dafür ein Banner der Gruppe 4 gibt oder in Japan schon gab (Ereignis „mem“ in events.js).

Belegt (Tabellen vom 18.12.2026): Das Memory-Banner einer Karte startet am selben Tag wie ihr Karten-Banner und dauert gleich lang.
In Japan bei allen 58 SP- und UR-Karten so, in Global bei 45 von 49 Bannern der Gruppe 4 (die vier anderen: 19.08. bis 30.09.2026,
dort waren die Memories der Term-End- und der Sakura-Karten gegeneinander vertauscht). Darum gelten geschätzte Termine der Karte auch für ihr Memory.
Dieselbe Zählung druckt dieses Skript bei jedem Lauf."""
import json, os, re, sys

HUB = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
LIB = os.path.join(HUB, "wiki", "lib")
NOV = -2147483648
HEAD = ("/* Memory-Banner (Supreme) Global aus den Spieltabellen (recallgachaconf, Dump %s), erzeugt mit tools/dia/membanner.py.\n"
        "   m = Memory-ID im Hub, c = Karte dazu, sel = Auswahl-Banner; of = Karte -> ihr Memory. Regel: Das Memory-Banner startet am\n"
        "   selben Tag wie das Banner der Karte und dauert gleich lang (Belege im Kopf des Skripts). */\n")


def js(name):
    """Inhalt einer Datendatei des Hubs (window.X={...})"""
    s = open(os.path.join(LIB, name), encoding="utf-8").read()
    return json.loads(s[s.index("{"):s.rindex("}") + 1])


def table(d, name):
    return json.load(open(os.path.join(d, name + ".json"), encoding="utf-8"))


def tm(s):
    """"2026-12-23_06:00:00" -> "2026-12-23T06:00" """
    m = re.match(r"(\d{4})-(\d{1,2})-(\d{1,2})[_ T](\d{1,2}):(\d{1,2})", str(s or ""))
    return "%s-%02d-%02dT%02d:%02d" % (m[1], int(m[2]), int(m[3]), int(m[4]), int(m[5])) if m else ""


def pool_items(v, out=None):
    """Drop [8,id,16,1,24,1] oder [[8,id,…],8,id,…] -> Item-IDs in der Reihenfolge der Tabelle"""
    out = [] if out is None else out
    for x in v if isinstance(v, list) else [v]:
        if isinstance(x, list): pool_items(x, out)
        elif isinstance(x, int) and 506000000 <= x < 507000000 and x not in out: out.append(x)
    return out


def build(tables, made):
    mem_of_item = {r["ItemID"]: r["SkillId"] for r in table(tables, "recalling")}
    pools = {r["ID"]: r.get("Drop") for r in table(tables, "recallgachapoolconf")}
    rel, names = js("release.js"), {m["id"]: m for m in js("hfh-data.js")["memories"]}
    chars = {c["id"]: c for c in rel["chars"]}
    since = "%d%s" % (int(made[:4]) - 1, made[4:])

    def card(m):
        """Memory 215206 = Karte 5206: die letzten vier Ziffern. Geprüft am Namen, damit eine neue Nummerierung auffällt."""
        c = chars.get(m % 10000)
        if not c: return None
        have, want = names.get(m, {}).get("name", "").upper(), (c["n"].get("en") or "").upper()
        if m in names and want and re.search("[A-Z]", want) and not have.endswith(want):
            sys.exit("membanner.py: Memory %d heißt „%s“, Karte %d aber „%s“: Nummern prüfen" % (m, have, c["id"], want))
        return c["id"]
    gl, other, supreme = [], [], set()
    for r in table(tables, "recallgachaconf"):
        s, e = tm(r.get("StartTime")), tm(r.get("EndTime"))
        if r.get("Cumulative") != 4:
            if e >= made and s and r.get("RuleID") not in (1, 10): other.append((r["ID"], r.get("RuleID"), s, e))
            continue
        ms = [mem_of_item.get(i) for i in pool_items(pools.get(r["BigPool"][1]))]
        if not ms or None in ms: sys.exit("membanner.py: Banner %d: Memory fehlt in recalling" % r["ID"])
        supreme.update(ms)
        b = {"id": r["ID"], "s": s, "e": e, "m": ms}
        if len(ms) > 1 or r.get("RuleID") == 94: b["sel"] = 1
        else: b["c"] = [card(ms[0])]
        gl.append(b)
    gl.sort(key=lambda b: (b["s"], b["id"]))
    # Karten, deren Memory es in Global (Gruppe 4) oder in Japan schon als Banner gab
    jn = lambda x: re.sub(r"\s+", "", (x or "").replace("(", "（").replace(")", "）"))
    jp = [jn(e["n"].get("ja")) for f in ("events.js", "events-old.js") for e in js(f)["jp"] if e["k"] == "mem" and e.get("n")]
    of = {}
    for m in sorted(names):
        c = chars.get(m % 10000)
        if names[m]["rarity"] != "SP" or not c or card(m) is None: continue
        if m in supreme or any(jn(c["n"].get("ja")) and jn(c["n"]["ja"]) in x for x in jp): of[str(c["id"])] = [m]
    # Beleg: Abstand Memory-Banner zum nächsten Karten-Banner derselben Karte, in Tagen
    import datetime
    day = lambda s: datetime.date.fromisoformat(s[:10])
    gap, dur = {}, {}
    for b in gl:
        c = (b.get("c") or [None])[0]
        ban = [x for x in rel["gl"] if x["t"] in (13, 9) and c in (x.get("c") or ())]
        if not ban: continue
        x = min(ban, key=lambda x: abs((day(b["s"]) - day(x["s"])).days))
        d = (day(b["s"]) - day(x["s"])).days
        gap.setdefault(d, []).append(b["id"])
        if d == 0: dur[(day(b["e"]) - day(b["s"])).days - (day(x["e"]) - day(x["s"])).days] = dur.get((day(b["e"]) - day(b["s"])).days - (day(x["e"]) - day(x["s"])).days, 0) + 1
    print("Abstand zum Karten-Banner in Tagen:", {k: len(v) if k == 0 else v for k, v in sorted(gap.items())}, "· Unterschied der Dauer:", dur)
    if other: print("ACHTUNG, laufende oder kommende Banner mit anderem Zähler (nicht in der Datei):", other)
    return {"made": made, "gl": [b for b in gl if b["e"] >= since], "of": of}


def write(tables, made, out=None):
    data = build(tables, made)
    out = out or os.path.join(LIB, "membanner.js")
    body = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace('},{"id"', '},\n{"id"').replace('"of":', '\n"of":')
    with open(out, "w", encoding="utf-8", newline="\n") as f:
        f.write(HEAD % made + "(function (root) {\n  const D = " + body + ";\n"
                "  if (typeof module !== \"undefined\" && module.exports) module.exports = D;\n  root.HFH_MEMB = D;\n"
                "})(typeof window !== \"undefined\" ? window : globalThis);\n")
    print("membanner.js:", len(data["gl"]), "Banner,", len(data["of"]), "Karten mit Memory,", os.path.getsize(out), "Bytes")
    return data


if __name__ == "__main__":
    if len(sys.argv) < 3: sys.exit(__doc__)
    write(*sys.argv[1:4])
