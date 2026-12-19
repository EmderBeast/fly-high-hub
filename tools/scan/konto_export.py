r"""
Konto für den Fly High Hub aus dem Mitschnitt des Garena-Relays (13.12.2026).

Das Relay des Launchers (Garena-Modus, auch passiv) schreibt jedes Paket entschlüsselt nach captures/garena_relay/<tag>.jsonl.
Beim Login schickt Garena das ganze Konto: 0x0901 Spieler, 0x1801 Potentials, 0x3C01 Memories, 0x5501 Coaches, 0x2501 Cheers.
Dieses Skript nimmt den letzten vollständigen Login (0x0101 bis 0x0102) und schreibt export/konto-<zeit>.json
({hfhcap: 1, msgs}). Die Datei im Hub laden: CC-Sim -> Speichern & Laden -> "Scan-Datei laden" (oder Peak -> Mein Konto).
Liegt am PC in D:\\HFH\\game-capture-setup\\tools\\hub-import\\ (Kopie hier im Hub-Repo), Doppelklick: Konto-fuer-Hub.bat.
Nur lesen: es wird nichts gesendet. Die Datei enthält dein ganzes Konto, nicht weitergeben.

  python tools/hub-import/konto_export.py            (letzter Login, neueste Tagesdatei zuerst)
  python tools/hub-import/konto_export.py <datei.jsonl>
"""
import base64
import gzip
import json
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
CAP = ROOT / "captures" / "garena_relay"
OUT = ROOT / "export"
WANT = {0x0901: "0901", 0x1801: "1801", 0x3C01: "3C01", 0x5501: "5501", 0x2501: "2501", 0x0B01: "0B01",
        0x0407: "0407", 0x0801: "0801", 0x0F01: "0F01",  # + Ressourcen für den Pull-Planer (Diamanten, SP-Tickets, Pity)
        0x1D01: "1D01", 0x0408: "0408"}  # + Player Gallery und Sammlungs-Bond-Sterne fürs Team-Rating (19.12.2026)


def last_login(path: Path):
    best, cur = None, None
    with open(path, encoding="utf-8") as f:
        for line in f:
            try:
                d = json.loads(line)
            except ValueError:
                continue
            if d.get("d") != "G":  # from the game server
                continue
            mid = d.get("mid")
            if mid == 0x0101:
                cur = {"t": d.get("t"), "msgs": {}}
            elif cur is not None and mid in WANT:
                b = base64.b64decode(d["body"])
                if b[:2] == b"\x1f\x8b":
                    b = gzip.decompress(b)
                cur["msgs"][WANT[mid]] = base64.b64encode(b).decode()
            elif cur is not None and mid == 0x0102:
                if "0901" in cur["msgs"]:
                    best = cur
                cur = None
    return best


def main():
    files = [Path(sys.argv[1])] if len(sys.argv) > 1 else sorted(CAP.glob("*.jsonl"), reverse=True)
    for p in files:
        got = last_login(p)
        if not got:
            continue
        OUT.mkdir(exist_ok=True)
        t = got["t"] or time.time()
        out = OUT / time.strftime("konto-%Y-%m-%d_%H%M.json", time.localtime(t))
        out.write_text(json.dumps({"hfhcap": 1, "src": "relay", "t": int(t * 1000), "msgs": got["msgs"]}), encoding="utf-8")
        print(f"Login vom {time.strftime('%d.%m.%Y %H:%M', time.localtime(t))} aus {p.name}: {', '.join(sorted(got['msgs']))}")
        print(f"-> {out}")
        print("Im Hub: CC-Sim -> Speichern & Laden -> Scan-Datei laden (oder Peak -> Mein Konto -> Scan-Datei laden).")
        return 0
    print("Kein vollständiger Login im Mitschnitt gefunden. Launcher im Garena-Modus mit Relay starten (z. B. Mitschnitt-passiv-AN.bat"
          " + Timer an), im Spiel einloggen, dann dieses Skript erneut starten.")
    return 1


if __name__ == "__main__":
    sys.exit(main())
