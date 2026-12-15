"""Match Guess automatisch (15.12.2026): Mitschnitt vom PC -> Tagesdaten + Prognose.

Der PC (tools/matchguess/pc/mg_auto.py) loggt das Konto einer erlaubten Instanz (nie Emder) über den passiven
Garena-Relay ein. Beim Login schickt das Spiel MatchGuessInfoS2C (0x4901) mit allen Tagen der Runde: beide Schulen
mit Aufstellung (monsterteam), Laune je Spieler (matchguessmood + Wert in Promille), Buff, Support und Ergebnis.
Der PC legt das als capture/term<N>.json ins Repo; die GitHub Action ruft dieses Skript auf.

python auto.py  ->  data/auto-days.json (je Datum: pair, p, sup, res, a/b mit lu, mood, buff, spec)
Neue oder geänderte Aufstellungen werden mit mg.cjs (FIX-Modus, 4000 Matches) gerechnet. Eine einmal gerechnete
Prognose bleibt stehen (sie ist die, die vor dem Tipp gezeigt wurde); nur Support und Ergebnis werden nachgetragen.
"""
import datetime as dt, glob, hashlib, json, os, subprocess, tempfile
from pathlib import Path

HERE = Path(__file__).parent
X = json.loads((HERE / "data" / "matchguess-data.json").read_text(encoding="utf-8"))
OUT = HERE / "data" / "auto-days.json"
TERMS = HERE / "data" / "terms.json"   # Runde -> Datum von Tag 0 (UTC-Datum, Global)
SPEC = {1: "Quick", 2: "Power", 3: "Receive", 4: "Block", 5: "Power", 6: "Power", 7: "Power", 8: "Quick"}
RATIO = {1: [19021, 19023, 19019, 18498, 17995], 2: [21454, 21454, 20801, 19685, 19685], 3: [20805, 19699, 20174, 19131, 19131],
         4: [21270, 20392, 19795, 19795, 19795], 5: [18497, 18497, 18497, 18116, 18116], 6: [18786] * 5, 7: [22423] * 5,
         8: [19073, 17715, 17718, 17715, 17707]}
MOOD = {r["ID"]: r for r in X["mood"]}
N = int(os.environ.get("MG_N", "4000"))
# Paarungen von Emders Screenshots (Global-Server von Konto Emder): der Mitschnitt muss dazu passen, sonst ist es ein anderer Server
MANUAL = {"2026-12-09": [4, 5], "2026-12-10": [3, 6], "2026-12-11": [1, 2], "2026-12-12": [5, 7], "2026-12-13": [4, 8], "2026-12-14": [2, 6]}


def mood_pct(p):
    r = MOOD.get(p.get("mood_id"))
    if not r:
        return 0.0, 0
    v = p.get("mood_val", 0) / 10
    return (-v if r["IncDec"] == 2 else v), r["Mood"] - 2   # Mood 1 schlecht / 2 normal / 3 gut -> -1/0/1


def side(t):
    s, st = t["school"], t["stage"]
    t = dict(t, players=[p for p in t["players"] if p.get("card", 0) > 0])   # das Paket hat 13 Plätze, 6 davon leer
    lu = [p["card"] for p in t["players"]]
    if len(lu) != 7:   # Fallback: Aufstellung aus der Tabelle (monsterteam)
        lu = X["teams"][str(st)]
    m = [mood_pct(p) for p in t["players"]] if len(t["players"]) == 7 else [(0.0, 0)] * 7
    return {"school": s, "ids": lu, "ratio": RATIO[s][st % 100 - 1], "mood": [round(x[0], 1) for x in m], "buff": t["buff"],
            "lv": [x[1] for x in m], "support": t.get("support", 0), "score": t.get("score", 0)}


def simulate(a, b):
    fix = {k: {kk: v[kk] for kk in ("school", "ids", "ratio", "mood", "buff")} for k, v in (("a", a), ("b", b))}
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
        json.dump(fix, f)
    try:
        out = subprocess.run(["node", str(HERE / "mg.cjs")], env=dict(os.environ, FIX=f.name, N=str(N), JSON_OUT="1",
                             PAIRS=f"{a['school']}-{b['school']}"), capture_output=True, text=True, check=True).stdout
    finally:
        os.unlink(f.name)
    return json.loads(out.strip().splitlines()[-1])["pa"]


def term_start(term, cap):
    terms = json.loads(TERMS.read_text()) if TERMS.exists() else {}
    if str(term) in terms:
        return dt.date.fromisoformat(terms[str(term)]), terms
    # neue Runde: der jüngste Tag ohne Ergebnis ist der offene, er beginnt um 06:00 UTC (Ergebnis vom Vortag)
    t = dt.datetime.fromisoformat(cap["captured"].replace("Z", "+00:00"))
    d = (t - dt.timedelta(hours=6)).date()
    open_days = [r["day"] for r in cap["records"] if not (r["team1"].get("score") or r["team2"].get("score"))]
    last = max(open_days) if open_days else max(r["day"] for r in cap["records"]) + 1
    start = d - dt.timedelta(days=last)
    terms[str(term)] = start.isoformat()
    TERMS.write_text(json.dumps(terms, indent=1) + "\n")
    return start, terms


def main():
    days = json.loads(OUT.read_text()) if OUT.exists() else {}
    changed = []
    for fn in sorted(glob.glob(str(HERE / "capture" / "term*.json"))):
        cap = json.loads(Path(fn).read_text(encoding="utf-8"))
        start, _ = term_start(cap["term"], cap)
        for r in cap["records"]:
            a, b = side(r["team1"]), side(r["team2"])
            if a["school"] > b["school"]:
                a, b = b, a   # links immer die kleinere Schul-ID (wie im Wiki)
            date = (start + dt.timedelta(days=r["day"])).isoformat()
            key = hashlib.sha1(json.dumps([a[k] for k in ("ids", "ratio", "mood", "buff")] + [b[k] for k in ("ids", "ratio", "mood", "buff")]).encode()).hexdigest()[:12]
            ref = MANUAL.get(date)
            if ref and sorted(ref) != [a["school"], b["school"]]:
                raise SystemExit(f"{date}: Mitschnitt zeigt {a['school']}-{b['school']}, Emders Spiel aber {ref} -> anderer Server/Konto, nichts übernommen")
            e = days.get(date, {})
            e.update({"term": cap["term"], "day": r["day"], "pair": [a["school"], b["school"]], "seen": cap["captured"],
                      "a": {"lu": a["ids"], "mood": a["lv"], "moodPct": a["mood"], "buff": a["buff"], "spec": SPEC[a["school"]], "stage": r["team1" if r["team1"]["school"] == a["school"] else "team2"]["stage"]},
                      "b": {"lu": b["ids"], "mood": b["lv"], "moodPct": b["mood"], "buff": b["buff"], "spec": SPEC[b["school"]], "stage": r["team1" if r["team1"]["school"] == b["school"] else "team2"]["stage"]}})
            tot = a["support"] + b["support"]
            if tot:
                e["sup"] = [round(100 * a["support"] / tot, 2), round(100 * b["support"] / tot, 2)]
            if a["score"] or b["score"]:
                e["res"] = [a["score"], b["score"]]
            if "p" not in e or (e.get("key") != key and "res" not in e):
                e["p"] = round(simulate(a, b))
                e["key"] = key
                changed.append(f"{date} {a['school']}-{b['school']} p={e['p']}")
            days[date] = e
    OUT.write_text(json.dumps(dict(sorted(days.items())), indent=1, ensure_ascii=False) + "\n")
    print("\n".join(changed) or "keine neue Prognose", f"| {len(days)} Tage in {OUT.name}")


if __name__ == "__main__":
    main()
