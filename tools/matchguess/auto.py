"""Match Guess automatisch (15.12.2026): Mitschnitt vom PC -> Tagesdaten + Prognose.

Der PC (tools/matchguess/pc/mg_auto.py) loggt das Konto einer erlaubten Instanz (nie Emder) über den passiven
Garena-Relay ein. Beim Login schickt das Spiel MatchGuessInfoS2C (0x4901) mit allen Tagen der Runde: beide Schulen
mit Aufstellung (monsterteam), Laune je Spieler (matchguessmood + Wert in Promille), Buff, Support und Ergebnis.
Der PC legt das als capture/term<N>.json ins Repo; die GitHub Action ruft dieses Skript auf.

Andere Spielserver (17.12.2026): HFH-Client-Nutzer melden dem Hub die Match-Guess-Teams ihres Servers
(/api/client/seen). hubcaps.py legt sie als capture/<server>-term<N>.json ab, dieses Skript rechnet sie getrennt
nach data/auto-days-<server>.json (Runden-Beginn in data/terms-<server>.json). Global bleibt beim PC-Mitschnitt.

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
# Andere Server: start = Stunde (UTC), zu der dort ein Match-Guess-Tag beginnt. NA: Tipp-Schluss laut Spiel 01:30 UTC am
# Folgetag, das Tipp-Fenster ist wie in Global 14 Stunden lang (06:00 bis 20:00 UTC) -> Beginn 11:30 UTC.
# known = Tage von Emders Screenshots (Datum -> Schulen + beide Aufstellungen): steht so ein Tag im Mitschnitt, legt er
# den Runden-Beginn genau fest, ohne die geschätzte Uhrzeit.
OPEN_H = 14
SERVERS = {"na": {"start": 11.5, "known": {"2026-12-15": {2: [1201, 1203, 1212, 1216, 1204, 1202, 1207], 6: [1704, 1702, 1707, 1703, 1712, 1705, 1711]}}}}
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


def term_start(term, cap, terms_file=TERMS, start_h=6.0, known=None):
    """Datum von Tag 0 der Runde. None = noch nicht sicher zu sagen (später nochmal)."""
    terms = json.loads(terms_file.read_text()) if terms_file.exists() else {}
    if str(term) in terms:
        return dt.date.fromisoformat(terms[str(term)])
    start = None
    for date, lus in (known or {}).items():   # ein bekannter Tag (Screenshot) im Mitschnitt
        for r in cap["records"]:
            got = {t["school"]: sorted(p["card"] for p in t["players"] if p.get("card", 0) > 0) for t in (r["team1"], r["team2"])}
            if got == {k: sorted(v) for k, v in lus.items()}:
                start = dt.date.fromisoformat(date) - dt.timedelta(days=r["day"])
    if start is None:
        # der jüngste Tag ohne Ergebnis ist der offene, er beginnt zur Stunde start_h (UTC). Sind alle Tage gespielt
        # (nach Tipp-Schluss, vor dem nächsten Beginn), läuft noch der Tag des jüngsten Ergebnisses.
        t = dt.datetime.fromisoformat(cap["captured"].replace("Z", "+00:00")) - dt.timedelta(hours=start_h)
        if terms_file != TERMS and t.hour == 23:
            return None   # Client-Zeiten sind auf die Stunde gerundet: direkt vor dem Tagesbeginn nicht raten
        open_days = [r["day"] for r in cap["records"] if not (r["team1"].get("score") or r["team2"].get("score"))]
        last = max(open_days) if open_days else max(r["day"] for r in cap["records"])
        start = t.date() - dt.timedelta(days=last)
    terms[str(term)] = start.isoformat()
    terms_file.write_text(json.dumps(terms, indent=1) + "\n")
    return start


def run(pattern, out, terms_file=TERMS, start_h=6.0, known=None, manual=None, srv=""):
    days = json.loads(out.read_text()) if out.exists() else {}
    changed = []
    for fn in sorted(glob.glob(str(HERE / "capture" / pattern))):
        cap = json.loads(Path(fn).read_text(encoding="utf-8"))
        if not cap["records"]:
            continue   # Pause zwischen zwei Runden: das Spiel schickt dann eine Runde 0 ohne Tage
        start = term_start(cap["term"], cap, terms_file, start_h, known)
        if start is None:
            print(f"{Path(fn).name}: Runden-Beginn noch offen, wartet auf den nächsten Stand")
            continue
        for r in cap["records"]:
            if any(t["school"] not in RATIO or not 1 <= t["stage"] % 100 <= len(RATIO[t["school"]]) or str(t["stage"]) not in X["teams"] for t in (r["team1"], r["team2"])):
                print(f"{Path(fn).name} Tag {r['day']}: unbekannte Schule/Aufstellung, übersprungen")
                continue
            a, b = side(r["team1"]), side(r["team2"])
            if a["school"] > b["school"]:
                a, b = b, a   # links immer die kleinere Schul-ID (wie im Wiki)
            date = (start + dt.timedelta(days=r["day"])).isoformat()
            key = hashlib.sha1(json.dumps([a[k] for k in ("ids", "ratio", "mood", "buff")] + [b[k] for k in ("ids", "ratio", "mood", "buff")]).encode()).hexdigest()[:12]
            ref = (manual or {}).get(date)
            if ref and sorted(ref) != [a["school"], b["school"]]:
                raise SystemExit(f"{date}: Mitschnitt zeigt {a['school']}-{b['school']}, Emders Spiel aber {ref} -> anderer Server/Konto, nichts übernommen")
            e = days.get(date, {})
            e.update({"term": cap["term"], "day": r["day"], "pair": [a["school"], b["school"]], "seen": cap["captured"],
                      "a": {"lu": a["ids"], "mood": a["lv"], "moodPct": a["mood"], "buff": a["buff"], "spec": SPEC[a["school"]], "stage": r["team1" if r["team1"]["school"] == a["school"] else "team2"]["stage"]},
                      "b": {"lu": b["ids"], "mood": b["lv"], "moodPct": b["mood"], "buff": b["buff"], "spec": SPEC[b["school"]], "stage": r["team1" if r["team1"]["school"] == b["school"] else "team2"]["stage"]}})
            if srv:   # Tipp-Schluss dieses Servers (Global: fest 20:00 UTC in den Abnehmern)
                close = dt.datetime.combine(start + dt.timedelta(days=r["day"]), dt.time(0)) + dt.timedelta(hours=start_h + OPEN_H)
                e["close"] = close.strftime("%Y-%m-%dT%H:%M:%SZ")
            tot = a["support"] + b["support"]
            if tot:
                e["sup"] = [round(100 * a["support"] / tot, 2), round(100 * b["support"] / tot, 2)]
            if a["score"] or b["score"]:
                e["res"] = [a["score"], b["score"]]
            if "p" not in e or (e.get("key") != key and "res" not in e):
                e["p"] = round(simulate(a, b))
                e["key"] = key
                changed.append(f"{srv or 'gl'} {date} {a['school']}-{b['school']} p={e['p']}")
            days[date] = e
    if days or out.exists():
        out.write_text(json.dumps(dict(sorted(days.items())), indent=1, ensure_ascii=False) + "\n")
    print("\n".join(changed) or f"{srv or 'gl'}: keine neue Prognose", f"| {len(days)} Tage in {out.name}")


def main():
    run("term*.json", OUT, manual=MANUAL)
    for srv, cfg in SERVERS.items():
        run(f"{srv}-term*.json", HERE / "data" / f"auto-days-{srv}.json", HERE / "data" / f"terms-{srv}.json", cfg["start"], cfg.get("known"), srv=srv)


if __name__ == "__main__":
    main()
