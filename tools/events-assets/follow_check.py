# Folgt Global Japan mit festem Abstand? Je Event-Art: Global-Start minus JP-Start je Paar.
# Paare: Spieler-Events (Banner, SP-Event, Lucky Gacha, Memory) über die Spieler-ID, alle anderen über Name + Reihenfolge (n-ter gegen n-ten Termin).
# Aufruf aus dem Repo-Ordner: python3 tools/events-assets/follow_check.py
import json, collections, datetime as dt, statistics as st
def ld(f):
    s = open(f, encoding="utf-8").read(); return json.loads(s[s.index("{"):s.rindex("}") + 1])
a, o, R = ld("wiki/lib/events.js"), ld("wiki/lib/events-old.js"), ld("wiki/lib/release.js")
D = lambda s: dt.date.fromisoformat(s[:10])
L0 = {"gl": "2025-07-31", "jp": "2024-03-28"}
def evs(reg): return [e for e in a[reg] + o[reg] if e["s"] >= L0[reg] and e["k"] != "expire"]
pairs = collections.defaultdict(list)
# Spieler-Banner aus dem Release-Plan: erstes Banner je Spieler
for c in R["chars"]:
    if c.get("gl") and c.get("jp") and c["gl"] >= L0["gl"]: pairs["Spieler-Banner (neu)"].append((D(c["gl"]) - D(c["jp"])).days)
for k in ("sp", "luck", "mem"):
    g = {}; j = {}
    for e in evs("gl"):
        if e["k"] == k and e.get("char"): g.setdefault(e["char"], e["s"])
    for e in evs("jp"):
        if e["k"] == k and e.get("char"): j.setdefault(e["char"], e["s"])
    for cid in g:
        if cid in j: pairs[k].append((D(g[cid]) - D(j[cid])).days)
byn = lambda reg: {kn: sorted(set(v)) for kn, v in (lambda d: d)(collections.defaultdict(list, {})).items()}
G = collections.defaultdict(set); J = collections.defaultdict(set)
for e in evs("gl"):
    if e["k"] not in ("banner", "sp", "luck", "mem"): G[(e["k"], (e.get("n") or {}).get("en") or "")].add(e["s"][:10])
for e in evs("jp"):
    if e["k"] not in ("banner", "sp", "luck", "mem"): J[(e["k"], (e.get("n") or {}).get("en") or "")].add(e["s"][:10])
for key in G:
    if key in J:
        for g, j in zip(sorted(G[key]), sorted(J[key])): pairs[key[0]].append((D(g) - D(j)).days)
print(f"{'Art':22} {'Paare':>5} {'Median':>7} {'Min':>5} {'Max':>5} {'180±14':>7}")
for k, v in sorted(pairs.items(), key=lambda x: -len(x[1])):
    inb = sum(1 for x in v if abs(x - 180) <= 14) / len(v)
    print(f"{k:22} {len(v):5} {st.median(v):7.0f} {min(v):5} {max(v):5} {inb:7.0%}")
