"""Match-Guess-Teams anderer Spielserver vom Hub holen (17.12.2026).

HFH-Client-Nutzer melden dem Hub anonym die Match-Guess-Teams ihres Spielservers (functions/api/client/seen.js).
Dieses Skript holt den Stand je Server und legt ihn als capture/<server>-term<N>.json ab, im selben Format wie der
PC-Mitschnitt (capture/term<N>.json). auto.py rechnet daraus Tagesdaten und Prognose, getrennt je Server.

Global (gl) wird hier NICHT geholt: dafür läuft der Mitschnitt vom PC. Server ohne Namen (nur Nummer) auch nicht.

python hubcaps.py            holt von https://fly-high-hub.pages.dev
python hubcaps.py datei.json nimmt eine gespeicherte Antwort (Test)
"""
import json, os, sys, urllib.request
from pathlib import Path

HERE = Path(__file__).parent
URL = os.environ.get("HUB", "https://fly-high-hub.pages.dev") + "/api/client/seen?mg=1"
WANT = ("na", "jp", "tw", "sea", "kr", "cn")


def body(cap):
    return json.dumps(cap["records"], sort_keys=True)


def main():
    if len(sys.argv) > 1:
        data = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    else:
        try:
            req = urllib.request.Request(URL, headers={"user-agent": "fly-high-hub-matchguess"})
            data = json.loads(urllib.request.urlopen(req, timeout=30).read().decode("utf-8"))
        except Exception as e:   # Hub gerade nicht erreichbar: beim nächsten Lauf wieder
            print("Hub nicht erreichbar:", e)
            return
    n = 0
    for srv, cap in sorted((data.get("servers") or {}).items()):
        if srv not in WANT or not isinstance(cap.get("term"), int) or not cap.get("records"):
            continue
        recs = [{"day": r["day"], "team1": r["team1"], "team2": r["team2"]} for r in sorted(cap["records"], key=lambda r: r["day"])]
        new = {"term": cap["term"], "captured": cap["captured"], "records": recs}
        fn = HERE / "capture" / f"{srv}-term{cap['term']}.json"
        if fn.exists() and body(json.loads(fn.read_text(encoding="utf-8"))) == body(new):
            continue   # nur die Uhrzeit ist neu
        fn.write_text(json.dumps(new, indent=0) + "\n", encoding="utf-8")
        n += 1
        print(f"{fn.name}: {len(recs)} Tage")
    print(f"{n} Datei(en) neu")


if __name__ == "__main__":
    main()
