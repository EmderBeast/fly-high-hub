# -*- coding: utf-8 -*-
"""Kommende Events (Global + JP) aus den Spieltabellen -> wiki/lib/events.js
Aufruf: python hfh_events.py <tables_gl> <tables_jp> <ausgabe.js> <stand YYYY-MM-DD> [ab YYYY-MM-DD]
Danach: node tools/wiki/leicht.cjs (Auszug für die Startseite des Wikis)"""
import json, re, sys, os
GLD, JPD, OUT, MADE = sys.argv[1:5]
FROM = sys.argv[5] if len(sys.argv) > 5 else MADE
NOV = -2147483648
LANGS = {"de": "German", "en": "English", "es": "Spanish", "fr": "French", "pt": "Portugal"}

def load(d, n):
    p = os.path.join(d, n + ".json")
    return json.load(open(p, encoding="utf-8")) if os.path.exists(p) else []

def clean(v):
    if isinstance(v, list):
        try: v = bytes(v).decode("utf-8")
        except Exception: return ""
    if not isinstance(v, str): return ""
    if re.fullmatch(r"(?:[0-9a-f]{2}){3,}", v):
        try: v = bytes.fromhex(v).decode("utf-8")
        except Exception: pass
    v = v.replace(" ", " ").replace("\n", " ")
    v = re.sub(r"-\s+(?=[a-zäöüß])", "", v)
    v = re.sub(r"-\s+(?=\w)", "-", v)
    return re.sub(r"\s+", " ", v).strip()

GL_L = {r["ID"]: r for r in load(GLD, "language")}
JP_L = {r["ID"]: r for r in load(JPD, "language")}

def lid(s):
    m = re.match(r"\[LID:(\d+)\]", str(s)); return int(m.group(1)) if m else None

def tr(s, reg="gl"):
    """Text in allen Wiki-Sprachen (+ja). Global-Text, wenn die ID in der Global-Tabelle steht, sonst Japanisch."""
    k = lid(s)
    if k is None: return {"en": clean(s)} if s else None
    out = {}
    g = GL_L.get(k)
    if g:
        for l, c in LANGS.items():
            v = clean(g.get(c))
            if v and v not in ("1", "0"): out[l] = v
    j = JP_L.get(k)
    if j:
        v = clean(j.get("Thai"))
        if v: out["ja"] = v
    return out or None

def tm(s):  # "2026-12-09_06:00:00" -> "2026-12-09T06:00", auch "2024-8-14_12:00:"
    s = str(s).replace("_", "T").replace(" ", "T")
    m = re.match(r"(\d{4})-(\d{1,2})-(\d{1,2})(?:T(\d{1,2}):(\d{1,2}))?", s)
    if m: return "%s-%02d-%02dT%02d:%02d" % (m[1], int(m[2]), int(m[3]), int(m[4] or 0), int(m[5] or 0))
    return s[:16]

def rw(v):
    """Belohnungsliste [[8,id,16,n],8,id,16,n,...] oder "id:n" / ["id:n",..] -> [[id,n],...]"""
    if v in (None, NOV, "", []): return []
    if isinstance(v, str): v = [v]
    if isinstance(v, list) and v and all(isinstance(x, str) for x in v):
        out = []
        for x in v:
            for p in x.split(","):
                if ":" in p: a, b = p.split(":")[:2]; out.append([int(a), int(b)])
        return out
    flat = []
    def f(x):
        if isinstance(x, list):
            for y in x: f(y)
        else: flat.append(x)
    f(v)
    out, cur = [], None
    i = 0
    while i + 1 < len(flat):
        k, val = flat[i], flat[i + 1]; i += 2
        if k == 8: cur = [val, 0]; out.append(cur)
        elif k == 16 and cur is not None: cur[1] = val
        elif k == 24 and cur is not None: cur.append(val)
    return out

ITEMS = {}
SCHN = {}
def useitems(lst, reg):
    for x in lst: ITEMS.setdefault(x[0], set()).add(reg)
    return [x[:2] for x in lst]

def summe(lists):
    s = {}
    for l in lists:
        for i, n in l: s[i] = s.get(i, 0) + n
    return [[i, n] for i, n in s.items()]

def region(D, reg):
    T = lambda n: load(D, n)
    ev = []
    def add(kind, name, s, e, secs=None, **kw):
        if tm(e)[:10] < FROM or tm(s)[:4] >= "2040": return
        x = {"k": kind, "n": name, "s": tm(s), "e": tm(e)}
        if secs: x["sec"] = secs
        x.update(kw); ev.append(x)
    def sec(key, rows, **kw):
        d = {"t": key, "rows": rows}; d.update(kw); return d
    def row(label, lst): return [label, useitems(lst, reg)]

    # --- SP-Themen
    tcfg = {r["ID"]: r for r in T("spthemetimeconfig")}
    sign, stars, rank = T("spthemesignconfig"), T("spthemestagereward"), T("spthemerank")
    for o in T("spthemeopenconfig"):
        acts = o.get("ActivityID") or []
        if not isinstance(acts, list): acts = [acts]
        char = next((tcfg[a].get("Parameter1") for a in acts if a in tcfg and tcfg[a].get("Type") == 8), None)
        S = []
        free = [row(["day", r["Day"]], rw(r["Reward"])) for r in sign if r.get("ActivityID") in acts and r.get("Type") == 1]
        pay = [row(["day", r["Day"]], rw(r["Reward"])) for r in sign if r.get("ActivityID") in acts and r.get("Type") == 2]
        if free: S.append(sec("signFree", free))
        if pay: S.append(sec("signPay", pay))
        st = [row(["stars", r["StarNum"]], rw(r["Reward"])) for r in stars if r.get("ActivityID") in acts]
        if st: S.append(sec("stars", st))
        rk = [r for r in rank if r.get("ActivityID") in acts]
        if rk:
            rows, prev = [], 0
            for r in rk:
                if r.get("Rank", NOV) == NOV: rows.append(row(["rankRest"], rw(r["Reward"])))
                else: rows.append(row(["rank", prev + 1, r["Rank"]], rw(r["Reward"]))); prev = r["Rank"]
            S.append(sec("rank", rows))
        bgm = re.search(r"(\d+)$", str(o.get("BGImg") or ""))
        add("sp", tr(o["Name"], reg), o["OpenTime"], o["CloseTime"], S, char=char if isinstance(char, int) else None, bg=int(bgm.group(1)) if bgm else None)

    # --- Match Guess
    mg = T("matchguess")
    if mg:
        L = {r["ID"]: r for r in T("matchguesslineup")}
        sch = {r["ID"]: tr(r["SchoolName"], reg) for r in T("matchguessschool")}
        C = {r["ID"]: r for r in T("matchguessconstant")}
        pairs = [[L[i]["SchoolID1"], L[i]["SchoolID2"]] for i in sorted(L)]
        SCHN[reg] = sch
        for r in mg:
            useitems([[293, 0], [294, 0]], reg)
            add("guess", {"de": "Match Guess", "en": "Match Guess"}, r["OpenTime"], r["CloseTime"], None,
                pairs=pairs, times=[C.get(1, {}).get("Data", ""), C.get(2, {}).get("Data", "")], cur=[293, 294])

    # --- Lucky Gacha
    lr = T("luckgacharewardconf")
    for o in T("luckgachaconf"):
        rows = []
        for r in lr:
            if r.get("LuckGachaID") != o["ID"]: continue
            n = rw(r.get("Number")); rows.append(row(["prize", r.get("Range"), n[0][1] if n else None], rw(r["Reward"])))
        add("luck", tr(o["LuckGachaName"], reg), o["OpenTime"], o["CloseTime"], [sec("prizes", rows)] if rows else None,
            char=o.get("CharID") if o.get("CharID", NOV) != NOV else None, draw=tm(o.get("GachaTime", "")))

    # --- Chain Pack. PayType 1 = gratis, 2 = Spielwährung (PayNum = "Item_Menge"), 3 = echtes Geld (PayNum = LimitGroup in mallrecharge).
    # Bis 24.12.2026 zählte die 3 als gratis: alle Packs in Japan und neun alte in Global
    cr, cash = T("chaingiftrewardconf"), {str(r.get("LimitGroup")): r for r in T("mallrecharge")}
    def price(r):
        kind, num = r.get("PayType"), str(r.get("PayNum") or "")
        if kind == 2 and "_" in num: return [int(x) for x in num.split("_")]
        if kind != 3: return [None, 0]
        if num not in cash: raise SystemExit("Chain Pack: der Preis %s fehlt in mallrecharge" % num)
        p = float(cash[num]["Price"])   # Yen in Japan, Dollar in Global. CurrencyType passt nicht, in Global steht dort CNY
        return ["JPY" if reg == "jp" else "USD", int(p) if p == int(p) else p]
    for o in T("chaingiftconf"):
        g = o.get("BtnPerfab"); rows = []
        for r in cr:
            if r.get("GiftGroup") != g: continue
            rows.append(row(["chain"] + price(r), rw(r["Reward"])))
        add("chain", {"de": "Chain Pack", "en": "Chain Pack"}, o["OpenTime"], o["CloseTime"], [sec("chain", rows)] if rows else None)

    # --- Match Streak
    tcr = T("teamcompetitionrewardconf"); tcc = {r["ID"]: r for r in T("teamcompetitionconf")}
    for o in T("teamcompetitiongroupconf"):
        if not o.get("OpenTime"): continue
        rows = [row(["stars", r["StarCondition"]], rw(r["Reward"])) for r in tcr if r.get("TeamCompetitionGroupId") == o["ID"]]
        stg = [tcc[i] for i in (o.get("StageGroupId") or []) if i in tcc]
        first = summe([rw(s.get("Reward")) for s in stg])
        S = []
        if rows: S.append(sec("stars", rows, total=useitems(summe([x[1] for x in rows]), reg)))
        if first: S.append(sec("stages", [row(["stages", len(stg)], first)]))
        add("streak", {"de": "Match Streak", "en": "Match Streak"}, o["OpenTime"], o["CloseTime"], S, sub=o.get("Type"))

    # --- Themed Season (Battle Pass)
    for o in T("battletheme"):
        S = [sec("bp", [row(["bpPreview"], rw(o.get("BattlePassRewardPreview"))), row(["bpAdv"], rw(o.get("UpBattlePassReward")))])]
        add("bp", tr("[LID:%d]" % 0, reg) or {"de": "Themensaison (Battle Pass)", "en": "Themed Season (Battle Pass)"}, o["OpenTime"], o["CloseTime"], S,
            core=useitems([[o["CoreItemID"], 1]], reg)[0][0] if o.get("CoreItemID", NOV) != NOV else None)

    # --- Fest (Winter/Neujahr)
    fa = {r["ID"]: r for r in T("festivalactivityconfig")}; fs = T("festivalsighin")
    for o in T("festivalopenconfig"):
        ids = o.get("ActivityID") or []
        parts, S = [], []
        for a in ids:
            r = fa.get(a)
            if not r: continue
            parts.append(tr(r["Name"], reg))
            if r.get("Type") == 4:
                si = r.get("ConfigValue1")
                rows = [row(["day", x["Day"]], rw(x["Reward"])) for x in fs if x.get("SignInId") == si]
                if rows: S.append(sec("signFest", rows, name=tr(r["Name"], reg)))
            if r.get("Type") == 3 and r.get("ConfigValue3"):
                dep = rw(r.get("ConfigValue3"))
                S.append(sec("capsule", [row(["capsule", x[2] if len(x) > 2 else None], [x[:2]]) for x in dep], days=round(int(r.get("ConfigValue1") or 0) / 86400)))
            if r.get("Type") == 6 and r.get("ConfigValue3"):
                S.append(sec("luckybag", [row(["bag"], rw(r.get("ConfigValue3")))]))
        cur = o.get("GoodID")
        if cur not in (None, NOV):
            cur = cur if isinstance(cur, list) else [cur]; useitems([[c, 0] for c in cur], reg)
        else: cur = None
        nm = parts[0] if parts else None
        add("fest", nm, o["OpenTime"], o["CloseTime"], S, parts=parts, cur=cur)

    # --- Schatzsuche (Strand/Winter)
    bc = T("beachactivityconf")
    for o in T("beachactivitygroupconf"):
        pool = [r for r in bc if r.get("ActivityId") == o["ID"]]
        tot = sum(r.get("Probability", 0) for r in pool) or 1
        rows = [row(["chance", round(r["Probability"] * 100 / tot, 1), r.get("GiftsNum")], rw(r["GiftsId"])) for r in pool]
        g = rw(o.get("GachaItemID")); useitems(g, reg)
        add("treasure", tr(o["Name"], reg), o["OpenTime"], o["CloseTime"], [sec("pool", rows)] if rows else None, cur=[g[0][0]] if g else None)

    # --- Vorbesteller-Paket
    ph = T("phasecontrol")
    for o in T("activegeneralcontrol"):
        s, e = o["ActiveDuration"].split(",")
        rows = []
        for p in ph:
            if p.get("ActiveID") != o["ID"] or not p.get("Reward"): continue
            ps, pe = p["PhaseDuration"].split(",")
            rows.append(row(["phase", tm(ps), tm(pe)], rw(p["Reward"]) + rw(p.get("ExtraReward"))))
        add("pre", {"de": "Deluxe-Vorbesteller-Paket", "en": "Deluxe Pre-order Pack"}, s, e, [sec("pre", rows)] if rows else None)

    # --- Freiheitsmeisterschaft
    fr = T("freedomrankrewardconf")
    for o in T("freedomchampionshipconf"):
        rows = [row(["rank", r["Score"][0], r["Score"][1]] if isinstance(r.get("Score"), list) else ["rankRest"], rw(r["Reward"])) for r in fr if r.get("FreedomId") == o["ID"]]
        add("freedom", tr("[LID:1581004787]", reg), o["OpenTime"], o["CloseTime"], [sec("rank", rows)] if rows else None)

    # --- Reserve-Match
    td = {r["ID"]: r for r in T("taskdepotconfig")}
    for o in T("resourcereservesmatchconf"):
        tl = [td[i] for i in (o.get("TaskID") or []) if i in td]
        tot = summe([rw(t.get("TaskItemReward")) for t in tl])
        add("reserve", {"de": "Reserve-Match", "en": "Reserve Match"}, o["OpenTime"], o["CloseTime"],
            [sec("tasks", [row(["tasks", len(tl)], tot)])] if tl else None)

    # --- Geschenke tauschen u. a. (activitycommon)
    for o in T("activitycommon"):
        add("common", tr(o["Name"], reg), o["OpenTime"], o["CloseTime"], None)

    # --- Neue Memories im Memory Recruit
    for r in T("recalling"):
        if r.get("ShowTime"):
            add("mem", tr(r["Name"], reg), r["ShowTime"], r["ShowTime"], None, mem=r["ID"], img=r.get("Image_small"))

    # --- JP-only
    for o in T("karasunocanteenconf"):
        add("canteen", tr(o["Name"], reg), o["OpenTime"], o["CloseTime"], None)
    rr = T("runningreward")
    for o in T("runninggameopen"):
        add("running", tr("[LID:820310472]", reg), o["OpenDate"], o["CloseDate"], None, times=[o.get("MatchTimeOpen"), o.get("MatchTimeClose")])
    for o in T("minigame"):
        if o.get("OpenDate") and o.get("GameType") not in (4, 5):
            add("mini", tr(o["Name"], reg), o["OpenDate"], o["CloseDate"], None)
    for o in T("nationaltournamconf"):
        rows = [row(["round", r.get("f3"), r.get("f4")], rw(r.get("f5"))) for r in T("tournamentrankrewardconf") if r.get("f2") == o.get("f1")]
        add("national", dict(tr("[LID:642988649]", reg) or {}, de="Gipfel-Turnier", en="Summit Tournament"), o.get("f2"), "2026-12-24_23:59:59", [sec("national", rows)] if rows else None)

    # --- weitere Events mit Termin (Archiv + kommend)
    for o in T("aceduelaconf"):
        rw_ = T("aceduelarewardconf"); st = o.get("AceDuelaStageID") or []
        rows = [row(["points", r.get("Points")], rw(r["Reward"])) for r in rw_ if r.get("AceDuelaStageID") == (st[0] if st else None) and r.get("RewardType") == 1]
        add("aceduel", tr("[LID:%d]" % 0, reg) or {"de": "Battle of Aces", "en": "Battle of Aces"}, o["OpenTime"], o["CloseTime"], [sec("points", rows)] if rows else None)
    for o in T("barbecuecompetitionconf"):
        if o.get("Type") == 1: add("bbq", tr("[LID:1922813790]", reg), o["OpenTime"], o["CloseTime"], None)
    for o in T("exchangecompetition"):
        add("scrim", {"de": "Trainingsspiel (Scrimmage)", "en": "Scrimmage"}, o["OpenTime"], o["CloseTime"], None)
    for o in T("fatebattleopenconfig"):
        add("fate", tr(o["Name"], reg), o["OpenTime"], o["CloseTime"], None)
    ir = T("infinitechallegrewardconf")
    for o in T("infinitechalleggroupconf"):
        rows = [row(["stars", r["StarCondition"]], rw(r["Reward"])) for r in ir if r.get("InfiniteChallegGroupId") == o["ID"]]
        add("infinite", {"de": "Infinite Challenge", "en": "Infinite Challenge"}, o["OpenTime"], o["CloseTime"], [sec("stars", rows)] if rows else None)
    for o in T("playerthemeconstant"):
        add("ptheme", tr(o["Name"], reg), o["OpenTime"], o["CloseTime"], None, char=o.get("PlayerID") if o.get("PlayerID", NOV) != NOV else None)
    for o in T("rougelikeopenconfig"):
        add("rogue", {"de": "Taktik-Herausforderung (Final Stage)", "en": "Tactics Challenge (Final Stage)"}, o["Start"], o["End"], None)
    for o in T("turncardperiod"):
        if o.get("OpenDate"): add("mini", tr("[LID:186130971]", reg) or {"en": "Memory Game"}, o["OpenDate"], o["CloseDate"], None)
    for o in T("diygachaconf"):
        if o.get("StartTime"): add("diy", tr(o["Name"], reg), o["StartTime"], o["EndTime"], None)
    for o in T("resonancereplacementconf"):
        add("resswap", {"de": "Resonanz-Tausch", "en": "Resonance Swap"}, o["OpenTime"], o["CloseTime"], None)
    for o in T("activeopencondition"):
        if o.get("OpenTime") and o.get("CloseTime"): add("common", tr(o["ActiveName"], reg), o["OpenTime"], o["CloseTime"], None)
    for o in T("periodicactivitiesmain"):
        add("periodic", {"de": "Upgrade-Event", "en": "Upgrade event"}, o["OpenTime"], o["CloseTime"], None)

    # --- Wichtig: Gegenstände, die verfallen
    for r in T("itemrecyle"):
        if r.get("RecycleTime") and tm(r["RecycleTime"])[:10] >= MADE and tm(r["RecycleTime"])[:4] < "2040":
            sw = rw(r.get("SwitchItem"))
            useitems([[r["ItemId"], 0]] + sw, reg)
            add("expire", None, r["RecycleTime"], r["RecycleTime"], None, item=r["ItemId"], to=sw[0] if sw else None)

    ev.sort(key=lambda x: (x["s"], x["k"]))
    return ev

gl, jp = region(GLD, "gl"), region(JPD, "jp")
for k, v in (SCHN.get("jp") or {}).items():
    g = (SCHN.get("gl") or {}).get(k)
    if g and (not v or not v.get("en")): SCHN["jp"][k] = dict(g, ja=(v or {}).get("ja", ""))
GI = {r["ID"]: r for r in load(GLD, "item")}; JI = {r["ID"]: r for r in load(JPD, "item")}
items = {}
for i in sorted(ITEMS):
    r = GI.get(i) or JI.get(i)
    if not r: continue
    nm = tr(r["Name"], "gl") or {}
    if not nm.get("en") and GI.get(i) is None: nm = tr(r["Name"], "jp") or {}
    items[i] = {"n": nm, "r": r.get("Itemrare") if r.get("Itemrare", NOV) != NOV else 0}
    ic = str(r.get("Icon") or "")
    ICD = os.path.join(os.path.dirname(os.path.abspath(OUT)), "..", "img", "ev", "it")
    if ic.lower().endswith(".png") and (not os.path.isdir(ICD) or os.path.exists(os.path.join(ICD, ic[:-4].lower() + ".webp"))): items[i]["ic"] = ic[:-4]
# Aufteilen: events.js = ab Dump-Datum (laufend/kommend), events-old.js = davor beendet (wird erst bei Bedarf geladen)
new_ = lambda l: [e for e in l if e["e"][:10] >= MADE]
old_ = lambda l: [e for e in l if e["e"][:10] < MADE]
dump = lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":"))
head = "/* Events Global + Japan aus den Spieltabellen (Dump %s), erzeugt mit hfh_events.py */\n" % MADE
data = {"made": MADE, "from": FROM, "gl": new_(gl), "jp": new_(jp), "items": items, "sch": SCHN}
js = head + "window.HFH_EVENTS=%s;\n" % dump(data)
open(OUT, "w", encoding="utf-8", newline="\n").write(js)
OLD = OUT.replace("events.js", "events-old.js")
js2 = head + "window.HFH_EVENTS_OLD=%s;\n" % dump({"gl": old_(gl), "jp": old_(jp)})
open(OLD, "w", encoding="utf-8", newline="\n").write(js2)
print("gl", len(gl), "jp", len(jp), "items", len(items), "bytes", len(js), "old", len(js2))
# Dazu die Memory-Banner für die Pull-Planer (wiki/lib/membanner.js) aus demselben Tabellen-Ordner und die Prognosen (wiki/lib/evpred.js)
if os.path.exists(os.path.join(GLD, "recallgachaconf.json")) and os.path.basename(OUT) == "events.js":
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "dia"))
    sys.dont_write_bytecode = True   # kein __pycache__ im Repo
    import membanner
    membanner.write(GLD, MADE, os.path.join(os.path.dirname(os.path.abspath(OUT)), "membanner.js"))
_hub = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if os.path.abspath(OUT) == os.path.join(_hub, "wiki", "lib", "events.js"):
    import shutil, subprocess
    if shutil.which("node"): subprocess.run(["node", os.path.join(_hub, "tools", "dia", "evpred.cjs")], check=True)
    else: print("Kein node gefunden: node tools/dia/evpred.cjs von Hand starten")
