"""Garena-Prüflauf (Emders PC, Windows-Aufgabe; 15.12.2026): zeigt nach jedem Spiel-Update und einmal pro Woche, ob
Hub, HFH Client und Private Server mit dem echten Garena-Spiel noch zusammenpassen.

Sicherheit (gleich wie Match Guess, tools/matchguess/pc/mg_auto.py):
 - nur die Instanz WCYgarch (Name enthält "wcygarch"), nie eine Instanz mit "emder" im Namen
 - eigener Relay auf Port 10125 mit RELAY_PASSIVE=1: jedes Paket byte-gleich durch, nichts Eigenes gesendet
 - gemeinsame Sperre captures/matchguess/auto.lock, nie in einem Match-Guess-Zeitfenster
 - nur Tippen per ADB auf feste, harmlose Stellen (Challenge, Peak Challenge, Triple Clash, Club, Zurück);
   nie kaufen, nie ein Match starten, nie "Challenge!"/"Start"
 - sofortiger Abbruch (Spiel zu) bei Kick-Paket 0x0401, Login-Fehler, "Session expired"/anderem Login auf dem Bild
   oder einer anderen Spieler-ID als beim ersten Lauf (state.json)

Ablauf:
  1. Version: neue Ressourcen auf dem CDN? passt die gesperrte hotfix.ab (Echtgeld-Sperre) zur aktuellen Version?
  2. Offline-Tests der Client-Teile (livestats, peakodds, hud_auto, Client-CC, Pässe)
  3. Live: Spiel in WCYgarch über den passiven Relay starten, bis Home; Screens Home, Challenge, Peak Challenge,
     Triple Clash, Club (+ Club Contest, falls im Club); jeder Screen gegen die Auto-Layout-Erkennung des Clients
  4. Auswertung der Pakete dieses Laufs: Spieler-ID, Konto-Mitschnitt (alle Pakete für "Send account to Hub"),
     Match-Guess-Paket, Peak-Gewinnchance (Lobby-Pakete durch peakodds), Protokoll (jedes Paket lesbar?)
  5. Letztes echtes Club-Contest-Match aus den Mitschnitten durch livestats (Block-Stats, Ukai, CC-Score)
  6. Bericht: <base>/captures/garena_check/<datum>/bericht.html (+ latest.json für den Client), Windows-Hinweis

Aufruf:
  python garena_check.py                 ganzer Lauf (Windows-Aufgabe sonntags)
  python garena_check.py --if-update     nur Versionsprüfung; ganzer Lauf nur, wenn sich die Spielversion geändert hat
                                         oder die Echtgeld-Sperre fehlt (Windows-Aufgabe täglich)
  python garena_check.py --offline       ohne Spielstart (Version, Tests, letztes CC-Match)
  python garena_check.py --analyse <t0>  (intern) Paket-Auswertung ab Zeit t0, im Relay-Python, gibt JSON aus
Läuft im Python des HFH-Bot (Texterkennung, wie server/dailies.py); Relay und Paket-Auswertung laufen im
"relay_python" (Standard: das Python mit protobuf, das auch mg_auto.py nutzt).
Einstellungen: garena_check.json neben diesem Skript (siehe DEFAULTS).
"""
import base64, datetime as dt, glob, gzip, hashlib, html, json, os, re, shutil, subprocess, sys, time, traceback
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "matchguess" / "pc"))

DEFAULTS = {
    "base": r"D:\HFH\game-capture-setup",
    "ldplayer": r"D:\LDPlayer\LDPlayer14",
    "instance": "wcygarch",
    "forbidden": ["emder"],
    "bot_dir": str(Path.home() / "Downloads" / "HFH-Bot" / "HFH-Bot"),
    "relay_python": "",            # leer: erstes "python" im PATH, das nicht in einer .venv liegt
    "port": 10125,                 # eigener Relay-Port (Match Guess 10124, Launcher 10104)
    "login_timeout": 300,
    "cdn": "https://dl-hiq.garena.com/live/OBT/Hotfix/Patch/Android",
    "probe_ahead": 4,              # so viele Ressourcen-Nummern nach der bekannten werden auf dem CDN gesucht
    "cc_days": 21,                 # so weit zurück wird das letzte echte CC-Match gesucht
}
CFG = dict(DEFAULTS, **(json.loads((HERE / "garena_check.json").read_text(encoding="utf-8"))
                        if (HERE / "garena_check.json").exists() else {}))
BASE = Path(CFG["base"])
OUT = BASE / "captures" / "garena_check"
STATE = OUT / "state.json"
LOG = OUT / "check.log"
NOWIN = getattr(subprocess, "CREATE_NO_WINDOW", 0)
KICK, LOGIN, LOGIN_END, MG_INFO = 0x0401, 0x0101, 0x0102, 0x4901
ARENA_INFO, PEAK_INFO = 0x1401, 0x4A01
ABORT_WORDS = ("sessionexpired", "sessionhasexpired", "loggedinonanother", "anotherdevice", "loginelsewhere",
               "accounthasbeen", "banned", "suspended", "kickedout", "disconnected", "relogin")
# feste Stellen (HFH-Bot-Referenz 1600x900, D:\HFH\dailies-recon\ablauf.md, WCYgarch 15.12.2026)
TAP = {"challenge": (1260, 322), "peak": (899, 800), "triple": (1483, 800), "club": (1393, 610), "back": (60, 52)}
# Wörter, die im Club angetippt werden dürfen, um den Club-Contest-Bildschirm zu sehen (öffnet nur die Lobby)
CC_WORDS = ("clubcontest", "contest")
NEVER = ("challenge!", "start", "battle", "fight", "buy", "purchase", "recruit", "use", "confirm", "quickchallenge")


def log(msg):
    line = f"{time.strftime('%Y-%m-%d %H:%M:%S')} {msg}"
    print(line, flush=True)
    LOG.parent.mkdir(parents=True, exist_ok=True)
    with open(LOG, "a", encoding="utf-8") as f:
        f.write(line + "\n")


def norm(s):
    return re.sub(r"[^a-z0-9!]", "", str(s).lower())


def load_state():
    try:
        return json.loads(STATE.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def save_state(st):
    STATE.parent.mkdir(parents=True, exist_ok=True)
    STATE.write_text(json.dumps(st, indent=1, ensure_ascii=False), encoding="utf-8")


class Report:
    def __init__(self, folder):
        self.folder = Path(folder)
        self.folder.mkdir(parents=True, exist_ok=True)
        self.items, self.shots, self.facts = [], [], {}

    def add(self, key, name, ok, detail="", hint=""):
        """ok: True = in Ordnung, False = Fehler, None = übersprungen / nicht prüfbar."""
        self.items.append({"key": key, "name": name, "ok": ok, "detail": str(detail), "hint": hint})
        log(f"[{'OK' if ok else 'FEHLER' if ok is False else '--'}] {name}: {detail}")

    def shot(self, name, png_bytes, title):
        if not png_bytes:
            return None
        p = self.folder / f"{len(self.shots) + 1:02d}_{name}.png"
        p.write_bytes(png_bytes)
        self.shots.append({"file": p.name, "title": title})
        return p

    @property
    def errors(self):
        return [i for i in self.items if i["ok"] is False]

    def write(self, mode):
        res = {"t": time.time(), "when": time.strftime("%Y-%m-%d %H:%M"), "mode": mode, "ok": not self.errors,
               "errors": len(self.errors), "items": self.items, "shots": self.shots, "facts": self.facts,
               "folder": str(self.folder)}
        (self.folder / "bericht.json").write_text(json.dumps(res, indent=1, ensure_ascii=False), encoding="utf-8")
        (OUT / "latest.json").write_text(json.dumps(res, indent=1, ensure_ascii=False), encoding="utf-8")
        (self.folder / "bericht.html").write_text(render_html(res), encoding="utf-8")
        return res


def render_html(res):
    e = html.escape
    sym = {True: ("✔", "#1f9d55"), False: ("✘", "#d64545"), None: ("–", "#888")}
    rows = []
    for i in res["items"]:
        s, c = sym[i["ok"]]
        hint = f"<div class=hint>{e(i['hint'])}</div>" if i["hint"] and i["ok"] is False else ""
        rows.append(f"<tr><td style='color:{c};font-weight:700'>{s}</td><td>{e(i['name'])}</td>"
                    f"<td>{e(i['detail'])}{hint}</td></tr>")
    shots = "".join(f"<figure><img src='{e(s['file'])}'><figcaption>{e(s['title'])}</figcaption></figure>"
                    for s in res["shots"])
    head = ("Alles in Ordnung" if res["ok"] else f"{res['errors']} Fehler gefunden")
    return f"""<!doctype html><html lang=de><meta charset=utf-8><title>Garena-Prüflauf {e(res['when'])}</title>
<style>body{{font:15px system-ui,sans-serif;background:#111418;color:#e6e6e6;margin:24px}}h1{{margin:0 0 4px}}
.sub{{color:#9aa3ad;margin-bottom:18px}}table{{border-collapse:collapse;width:100%;max-width:1100px}}
td{{padding:7px 10px;border-bottom:1px solid #2a2f36;vertical-align:top}}td:first-child{{width:24px;font-size:18px}}
td:nth-child(2){{width:280px;font-weight:600}}.hint{{color:#f0b429;margin-top:4px}}
.ok{{color:#1f9d55}}.bad{{color:#d64545}}figure{{display:inline-block;margin:10px;width:46%;min-width:360px}}
img{{width:100%;border-radius:8px;border:1px solid #2a2f36}}figcaption{{color:#9aa3ad;margin-top:4px}}</style>
<h1 class={'ok' if res['ok'] else 'bad'}>Garena-Prüflauf: {e(head)}</h1>
<div class=sub>{e(res['when'])} · Modus {e(res['mode'])} · Instanz WCYgarch · Relay nur passiv</div>
<table>{''.join(rows)}</table><h2>Bildschirme</h2>{shots or '<p>keine (offline)</p>'}</html>"""


# ------------------------------------------------------------------------------------------------ 1. Version
def http_ok(url, timeout=20):
    try:
        req = urllib.request.Request(url, method="GET", headers={"User-Agent": "UnityPlayer/2022.3"})
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status == 200, r.read()
    except Exception as e:
        return False, str(e).encode()


def known_version():
    """(client-ver, res) der neuesten bundles.list, die der Proxy gesehen hat (patch/cdn-cache/live/...)."""
    root = BASE / "patch" / "cdn-cache" / "live" / "OBT" / "Hotfix" / "Patch" / "Android"
    best = None
    for d in root.glob("*/*"):
        if d.is_dir() and d.name.isdigit():
            key = (d.name and int(d.name), d.parent.name)
            if best is None or key > best:
                best = key
    return (best[1], best[0]) if best else (None, None)


def hotfix_md5(listing: bytes):
    for line in listing.decode("utf-8", "replace").splitlines():
        cols = line.split("\t")
        if len(cols) >= 2 and cols[0] == "Bundle/hotfix.ab":
            return cols[1]
    return None


def check_version(rep, st):
    """Neue Ressourcen auf dem CDN + Echtgeld-Sperre. Gibt den Versionsschlüssel zurück ("ver/res/md5")."""
    ver, res = known_version()
    listing = None
    last = BASE / "patch" / "cdn-cache" / "last-bundles.list"
    if ver:
        newest = res
        for k in range(1, int(CFG["probe_ahead"]) + 1):
            ok, body = http_ok(f"{CFG['cdn']}/{ver}/{res + k}/bundles.list")
            if ok:
                newest, listing = res + k, body
        if listing is None:
            ok, body = http_ok(f"{CFG['cdn']}/{ver}/{res}/bundles.list")
            listing = body if ok else None
        rep.facts["version"] = f"{ver} / {newest}"
        if newest != res:
            rep.add("version", "Spielversion", True, f"NEU: Ressourcen {newest} (bisher {res}), Client {ver}",
                    "Neue Garena-Ressourcen. Der Rest dieses Laufs prüft, ob alles noch passt.")
        else:
            rep.add("version", "Spielversion", True, f"Client {ver}, Ressourcen {res} (CDN: nichts Neueres)")
    else:
        rep.add("version", "Spielversion", None, "kein CDN-Cache gefunden (patch/cdn-cache/live)")
        newest = None
    if listing is None and last.exists():
        listing = last.read_bytes()
        rep.facts["listing"] = "patch/cdn-cache/last-bundles.list"
    md5 = hotfix_md5(listing) if listing else None
    nopay = BASE / "patch" / "nopay"
    if not md5:
        rep.add("nopay", "Echtgeld-Sperre (Private Server)", None, "keine bundles.list erreichbar")
    elif (nopay / f"{md5}.ab").exists():
        rep.add("nopay", "Echtgeld-Sperre (Private Server)", True, f"gesperrte hotfix.ab für {md5[:10]}… vorhanden")
    else:
        rep.add("nopay", "Echtgeld-Sperre (Private Server)", False, f"keine gesperrte hotfix.ab für {md5}",
                "Neue Spielversion: patch/patch_nopay.py mit der neuen hotfix.ab laufen lassen, sonst können "
                "Bezahl-Knöpfe im Private Server echtes Geld abbuchen.")
    key = f"{ver}/{newest}/{md5}"
    st["seen_version"] = key
    return key


# ------------------------------------------------------------------------------------------------ 2. Offline-Tests
TESTS = ["test_livestats.py", "test_livestats_blocks.py", "test_peakodds.py", "test_hud_auto.py",
         "test_client_cc.py", "test_client_passes.py"]


def relay_python():
    if CFG["relay_python"]:
        return CFG["relay_python"]
    for p in (shutil.which("python") or "", *(os.environ.get("PATH", "").split(os.pathsep))):
        cand = Path(p) if p.endswith(".exe") or p.endswith("python") else Path(p) / ("python.exe" if os.name == "nt" else "python3")
        if cand.is_file() and ".venv" not in str(cand).lower() and "windowsapps" not in str(cand).lower():
            return str(cand)
    return sys.executable


def run_tests(rep):
    py = relay_python()
    bad, done = [], 0
    for t in TESTS:
        f = BASE / "server" / t
        if not f.exists():
            continue
        try:
            p = subprocess.run([py, t], cwd=str(f.parent), capture_output=True, text=True, timeout=300,
                               encoding="utf-8", errors="replace", creationflags=NOWIN)
            done += 1
            if p.returncode != 0:
                bad.append(f"{t}: {(p.stdout + p.stderr).strip().splitlines()[-1:] or ['?']}")
        except Exception as e:
            bad.append(f"{t}: {e!r}")
    rep.add("tests", "Offline-Tests Client-Teile", not bad if done else None,
            "; ".join(bad) if bad else f"{done} Testdateien grün ({', '.join(TESTS)})",
            "Ein Client-Teil passt nicht mehr zu seinem Test; im Thread des Client-Teils nachsehen.")


# ------------------------------------------------------------------------------------------------ 3. Live-Teil
class Abort(Exception):
    pass


def capture_files(since):
    day = lambda t: time.strftime("%Y-%m-%d", time.localtime(t))
    names = {day(since), day(time.time())}
    return [BASE / "captures" / "garena_relay" / f"{n}.jsonl" for n in sorted(names)]


def packets(since, mids=None, direction="G"):
    out = []
    for f in capture_files(since):
        if not f.exists():
            continue
        with open(f, encoding="utf-8", errors="replace") as fh:
            for ln in fh:
                try:
                    r = json.loads(ln)
                except ValueError:
                    continue
                if r.get("t", 0) >= since and (direction is None or r.get("d") == direction) and (mids is None or r.get("mid") in mids):
                    out.append(r)
    return out


def body_of(r):
    b = base64.b64decode(r["body"])
    return gzip.decompress(b) if b[:2] == b"\x1f\x8b" else b


def guard(t0, expect_uid):
    """Wirft Abort bei Kick, Login-Fehler oder fremder Spieler-ID (alles aus den Paketen seit t0)."""
    import hfh_client_account as HA
    for r in packets(t0, {KICK, LOGIN}):
        if r["mid"] == KICK:
            raise Abort("Kick-Paket 0x0401 vom Server (anderer Login / Session beendet)")
        b = body_of(r)
        if b[:1] not in (b"\x00", b""):
            raise Abort(f"Login abgelehnt (Status {b[0]})")
        uid = HA._login_uid(b)
        if expect_uid and uid and int(uid) != int(expect_uid):
            raise Abort(f"anderes Konto eingeloggt (Spieler-ID {uid}, erwartet {expect_uid})")


def live(rep, st):
    import mg_auto as M
    sys.path.insert(0, str(BASE / "server"))
    sys.path.insert(0, str(BASE))
    import adbbot as A
    try:
        import hfh_hud_auto as H
        screens = H.Screens()
    except Exception as e:
        H = screens = None
        rep.add("autolayout", "Auto-Layout-Erkennung", None, f"nicht ladbar: {e!r}")

    port = int(CFG["port"])
    if M.port_in_use(port):
        raise Abort(f"Port {port} belegt (läuft schon ein Prüflauf?)")
    if "RELAY_PASSIVE" not in (BASE / "server" / "garena_relay.py").read_text(encoding="utf-8"):
        raise Abort("garena_relay.py kennt RELAY_PASSIVE nicht - ohne sicheren Passiv-Modus kein Lauf")
    M.CFG.update(instance=CFG["instance"], forbidden=CFG["forbidden"], ldplayer=CFG["ldplayer"])
    emu = M.Emu(port=port)
    if any(f in emu.name.lower() for f in CFG["forbidden"]) or CFG["instance"].lower() not in emu.name.lower():
        raise Abort(f"verbotene Instanz {emu.name}")
    emu.boot()
    if emu.game_running() and not emu.started:
        rep.add("login", "Login WCYgarch", None, "Spiel war in WCYgarch offen - jemand spielt dort, Lauf verschoben")
        return "busy"
    dev, reader = A.open_device(emu.serial, CFG["bot_dir"], log=lambda *a: None)
    relay, t0, recog = None, time.time(), []
    expect = st.get("uid")

    def shot(name, title, want=None):
        dev.screenshot()
        img = dev.last
        try:
            import cv2
            ok, buf = cv2.imencode(".png", img)
            rep.shot(name, buf.tobytes() if ok else None, title)
        except Exception:
            pass
        if screens is not None and img is not None:
            import cv2
            sid, score = screens.recognise(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY))
            recog.append((want, sid, round(score, 2)))
        boxes = reader.read(img)
        words = " ".join(norm(b.text) for b in boxes)
        if any(w in words for w in ABORT_WORDS):
            raise Abort(f"Abbruch-Text auf dem Bild ({name}): " + " ".join(b.text for b in boxes)[:160])
        guard(t0, expect)
        return boxes

    def tap(key, why):
        A.human_pause(0.6, 1.4)
        x, y = TAP[key]
        dev.tap(x, y, why)
        time.sleep(2.5)

    try:
        env = dict(os.environ, RELAY_ADB=M.ADB, RELAY_SERIAL=emu.serial, RELAY_PASSIVE="1", PYTHONUNBUFFERED="1",
                   PYTHONIOENCODING="utf-8")
        relay = subprocess.Popen([relay_python(), str(BASE / "server" / "garena_relay.py"), "--listen", str(port)],
                                 cwd=str(BASE / "server"), env=env, creationflags=NOWIN,
                                 stdout=open(OUT / "relay.log", "a", encoding="utf-8"), stderr=subprocess.STDOUT)
        for _ in range(60):
            if M.port_in_use(port):
                break
            time.sleep(0.5)
        else:
            raise Abort("Relay startet nicht (relay.log)")
        emu.redirect(True)
        A.stop_game(dev)
        time.sleep(1)
        t0 = time.time()
        A.start_game(dev)
        log(f"Spiel gestartet in {emu.name} ({emu.serial}), Relay passiv auf {port}")
        end = time.time() + CFG["login_timeout"]
        home = False
        while time.time() < end and not home:
            guard(t0, expect)
            boxes = A.texts(dev, reader)
            words = " ".join(norm(b.text) for b in boxes)
            if any(w in words for w in ABORT_WORDS):
                raise Abort("Abbruch-Text beim Login: " + " ".join(b.text for b in boxes)[:160])
            if A.is_home(boxes, dev.last):
                home = True
                break
            start = [b for b in boxes if norm(b.text) == "start"] or A.find_text(boxes, "taptostart") \
                or A.find_text(boxes, "tapanywhere")
            x = A.find_close_x(dev.last) if dev.last is not None else None
            if start:
                dev.tap(start[0].cx, start[0].cy, "Start")
            elif x:
                dev.tap(x[0], x[1], "Ankündigung schließen")
            else:
                A.dismiss_popups(dev, reader, boxes)
            time.sleep(3)
            A.touch_lock()
        if not home:
            shot("login_timeout", "Login: Home nicht erreicht")
            rep.add("login", "Login WCYgarch", False, f"Home nach {CFG['login_timeout']} s nicht erreicht",
                    "Bild ansehen: Update-Fenster, neues Popup oder Wartung?")
            return "login"
        time.sleep(4)
        guard(t0, expect)
        login = packets(t0, {LOGIN})
        rep.add("login", "Login WCYgarch", bool(login), f"Home erreicht nach {time.time() - t0:.0f} s"
                if login else "Home erreicht, aber kein Login-Paket im Relay-Mitschnitt",
                "Läuft der Verkehr am passiven Relay vorbei? (Umleitung 10104 -> Prüf-Port)")
        shot("home", "Home", "home")

        tap("challenge", "Challenge")
        shot("challenge", "Challenge-Menü", "challenge")
        tap("peak", "Peak Challenge")
        time.sleep(3)
        shot("peak", "Peak Challenge (Lobby, nichts gestartet)", "peak")
        rep.facts["peak_opened"] = time.time()
        tap("back", "Zurück")
        tap("triple", "Triple Clash")
        time.sleep(3)
        shot("triple", "Triple Clash (Lobby, nichts gestartet)", "triple")
        A.back_home(dev, reader)
        A.touch_lock()

        tap("club", "Club")
        time.sleep(3)
        boxes = shot("club", "Club", "club")
        hit = next((b for w in CC_WORDS for b in A.find_text(boxes, w)
                    if not any(n in norm(b.text) for n in NEVER)), None)
        if hit:
            dev.tap(hit.cx, hit.cy, "Club Contest")
            time.sleep(4)
            shot("club_contest", "Club Contest (Lobby, nichts gestartet)")
            rep.facts["cc_screen"] = True
        else:
            rep.facts["cc_screen"] = False
        A.back_home(dev, reader)
        guard(t0, expect)
    except Abort:
        raise
    finally:
        try:
            A.stop_game(dev)
        except Exception:
            pass
        try:
            emu.redirect(False)
        except BaseException:
            pass
        if relay:
            relay.terminate()
            try:
                relay.wait(10)
            except subprocess.TimeoutExpired:
                relay.kill()
        if emu.started:
            M.run([M.CONSOLE, "quit", "--index", str(emu.index)])
        rep.facts["t0"] = t0

    if screens is not None:
        exp = [r for r in recog if r[0]]
        bad = [f"{w}→{s or '?'} ({sc})" for w, s, sc in exp if s != w]
        rep.add("autolayout", "Client: Bildschirm-Erkennung (Auto layout)", not bad,
                f"{len(exp) - len(bad)}/{len(exp)} erkannt" + (": " + ", ".join(bad) if bad else ""),
                "Ein Menü sieht nach dem Update anders aus: hud_free_areas.py mit neuen Bildern laufen lassen.")
    if rep.facts.get("cc_screen") is False:
        rep.add("cc_screen", "Club-Contest-Bildschirm", None, "kein Club-Contest-Knopf im Club gefunden (WCYgarch in keinem Club?)")
    elif rep.facts.get("cc_screen"):
        rep.add("cc_screen", "Club-Contest-Bildschirm", True, "Lobby geöffnet, Bild im Bericht")
    return "ok"


# ------------------------------------------------------------------------------------------------ 4./5. Auswertung
def analyse(t0):
    """Läuft im Relay-Python (protobuf). Gibt eine Liste von Prüfpunkten zurück."""
    sys.path.insert(0, str(BASE / "server"))
    sys.path.insert(0, str(BASE / "server" / "proto_gen"))
    sys.path.insert(0, str(BASE))
    items, facts = [], {}
    add = lambda k, n, ok, d="", h="": items.append({"key": k, "name": n, "ok": ok, "detail": str(d), "hint": h})
    import haikyuu_pb2 as P
    import hfh_client_account as HA
    st = load_state()

    pk = packets(t0, None, None)
    g = [r for r in pk if r["d"] == "G"]
    # Spieler-ID
    uid = None
    for r in g:
        if r["mid"] == LOGIN:
            uid = HA._login_uid(body_of(r)) or uid
    facts["uid"] = uid
    # Konto-Mitschnitt
    acc = None
    for f in capture_files(t0):
        got = HA.last_login(f) if f.exists() else None
        if got and (got.get("t") or 0) >= t0:
            acc = got
    if acc:
        miss = [v for v in HA.WANT.values() if v not in acc["msgs"]]
        add("account", "Konto-Mitschnitt (Send account to Hub)", not miss,
            f"{len(acc['msgs'])}/{len(HA.WANT)} Pakete" + (f", fehlt: {', '.join(miss)}" if miss else ""),
            "Ein Login-Paket fehlt: Hub-Import (CC/Peak/Meine Karten) zeigt dann Lücken.")
    else:
        add("account", "Konto-Mitschnitt (Send account to Hub)", False, "kein vollständiger Login (0x0101…0x0102, 0x0901) im Mitschnitt",
            "Der Hub-Import aus dem Client hat ohne Login-Mitschnitt nichts.")
    # Match Guess
    mg = [r for r in g if r["mid"] == MG_INFO]
    if mg:
        try:
            import mg_auto as M
            cap = M.decode(mg[-1])
            add("matchguess", "Match-Guess-Paket 0x4901", True, f"Runde {cap['term']}, {len(cap['records'])} Tage lesbar")
        except Exception as e:
            add("matchguess", "Match-Guess-Paket 0x4901", False, f"nicht lesbar: {e!r}",
                "mg_auto.decode / haikyuu.proto an die neue Paketform anpassen.")
    else:
        add("matchguess", "Match-Guess-Paket 0x4901", None, "nicht im Login (Match Guess gerade nicht aktiv?)")
    # Protokoll: jedes Paket lesbar?
    ids = {}
    try:
        for e in json.loads((BASE / "decoded" / "message_ids.json").read_text(encoding="utf-8")):
            ids[int(e["msg_id"], 16)] = (e["s2c_type"], e["c2s_type"], e["name"])
    except (OSError, ValueError):
        pass
    unknown_ids, bad, extra, n = set(), {}, {}, 0
    for r in pk:
        mid = r["mid"]
        if mid not in ids:
            unknown_ids.add(mid)
            continue
        typ = ids[mid][0 if r["d"] == "G" else 1]
        cls = getattr(P, typ.split(".")[-1], None) if typ else None
        if cls is None:
            continue
        n += 1
        try:
            b = body_of(r)
            m = cls.FromString(b[1:])  # beide Richtungen: führendes Statusbyte
            try:
                from google.protobuf.unknown_fields import UnknownFieldSet
                if len(UnknownFieldSet(m)):
                    extra[ids[mid][2]] = extra.get(ids[mid][2], 0) + 1
            except Exception:
                pass
        except Exception:
            bad[ids[mid][2]] = bad.get(ids[mid][2], 0) + 1
    det = f"{n} Pakete gelesen"
    if bad:
        det += f"; NICHT lesbar: {', '.join(f'{k} x{v}' for k, v in sorted(bad.items()))}"
    if unknown_ids:
        det += f"; unbekannte IDs: {', '.join(f'0x{x:04X}' for x in sorted(unknown_ids))}"
    if extra:
        det += f"; neue Felder in: {', '.join(sorted(extra))}"
    add("proto", "Protokoll (haikyuu.proto)", (not bad) if n else None, det,
        "Garena hat Pakete geändert: tools_msg_ids.py / tools_proto_update.py mit der neuen Config.dll laufen lassen.")
    # Peak-Gewinnchance: Lobby-Pakete dieses Laufs durch peakodds (eigene Statusdatei, rechnet mit dem Hub-Peak-Sim)
    try:
        import peakodds as PO
        tmp = OUT / "peak_odds_check.json"
        po = PO.PeakOdds(path=tmp)
        for r in pk:
            if r["mid"] in PO.WATCHED:
                po.feed_body(r["mid"], base64.b64decode(r["body"]), c2s=r["d"] == "C")
        modes = {}
        for mode in (PO.ARENA, PO.TRIPLE):
            if not po.opps.get(mode):
                continue
            with po.lock:
                po.mode = mode
                po.recalc()   # beim Einspeisen hat die zweite Lobby den Lauf der ersten abgebrochen
            end = time.time() + 240
            while time.time() < end:
                s = po.status()
                if s["state"] in ("done", "error", "unavailable", "no_team"):
                    break
                time.sleep(3)
            s = po.status()
            modes[mode] = (s["state"], [r.get("chance") for r in s["opponents"]])
        if not modes:
            add("peakodds", "Client: Peak-Gewinnchance", False, "keine Peak-Lobby-Pakete (0x1401/0x4A01) im Lauf",
                "Peak-Lobby nicht geöffnet oder Paket-IDs geändert.")
        else:
            okk = all(stt == "done" for stt, _ in modes.values())
            det = "; ".join(f"{'Peak Challenge' if m == PO.ARENA else 'Triple Clash'}: {stt}, Chancen "
                            + ", ".join("?" if c is None else f"{c * 100 if c <= 1 else c:.0f} %" for c in ch)
                            for m, (stt, ch) in modes.items())
            add("peakodds", "Client: Peak-Gewinnchance", okk, det,
                "peakodds rechnet nicht fertig: Node / tools/peakodds prüfen (state error/unavailable/no_team).")
    except Exception as e:
        add("peakodds", "Client: Peak-Gewinnchance", False, f"Fehler: {e!r}", "server/peakodds.py prüfen.")
    return {"items": items, "facts": facts}


def last_cc_match():
    """Letztes echtes Club-Contest-Match (pvp_type 9) der letzten Tage durch livestats: Block-Stats, Ukai, Score."""
    sys.path.insert(0, str(BASE / "server"))
    sys.path.insert(0, str(BASE / "server" / "proto_gen"))
    import livestats as L
    import haikyuu_pb2 as P
    files = sorted(glob.glob(str(BASE / "captures" / "garena_relay" / "*.jsonl")))[-int(CFG["cc_days"]):]
    for f in reversed(files):
        recs = []
        with open(f, encoding="utf-8", errors="replace") as fh:
            for ln in fh:
                if '"mid": 770' in ln or '"mid": 771' in ln or '"mid": 772' in ln or '"mid": 775' in ln \
                        or '"mid": 778' in ln or '"mid": 779' in ln or '"mid": 777' in ln:
                    try:
                        recs.append(json.loads(ln))
                    except ValueError:
                        pass
        # Match-Grenzen: 0x0302 S2C mit pvp_type 9 ... 0x0304
        starts = []
        for i, r in enumerate(recs):
            if r["d"] == "G" and r["mid"] == L.CREATE:
                try:
                    m = P.PVPCreateS2C.FromString(body_of(r)[1:])
                    if m.info.room_args.pvp_type == L.CC_TYPE:
                        starts.append(i)
                except Exception:
                    pass
        for i in reversed(starts):
            done = {}
            s = L.LiveStats.offline(lambda m: done.setdefault("m", m))
            # nie in die echten Dateien des Clients schreiben (cc_history.json bekäme sonst einen Doppel-Eintrag)
            s.path = OUT / "live_status_check.json"
            s.stats_path = OUT / "last_match_stats_check.json"
            s.cc_history_path = OUT / "cc_history_check.json"
            ended = False
            for r in recs[i:]:
                s.now = r["t"]
                if r["d"] == "G":
                    s.feed_body(r["mid"], base64.b64decode(r["body"]), r.get("flags", 0), write=False)
                    if r["mid"] == L.RESULT:
                        ended = True
                        break
                else:
                    s.feed_c2s(r["mid"], base64.b64decode(r["body"])[1:])
            if s.rally < 3:
                continue
            own = s.blocks["own"]
            cc = L.cc_summary(s.cc, s.blocks) if hasattr(L, "cc_summary") else {}
            when = time.strftime("%d.%m. %H:%M", time.localtime(recs[i]["t"]))
            return {"when": when, "rallies": s.rally, "ended": ended, "blocks": own, "ukai": s.ukai,
                    "score": cc.get("score") if isinstance(cc, dict) else None}
    return None


def cc_items(rep):
    try:
        m = last_cc_match()
    except Exception as e:
        rep.add("blocks", "Client: Block-Stats / Ukai / CC-Score", False, f"Fehler beim Nachspielen: {e!r}",
                "server/livestats.py mit dem letzten Mitschnitt prüfen (python test_livestats_blocks.py).")
        return
    if not m:
        rep.add("blocks", "Client: Block-Stats / Ukai / CC-Score", None,
                f"kein echtes CC-Match in den letzten {CFG['cc_days']} Tagen mitgeschnitten (Launcher-Relay)")
        return
    b = m["blocks"]
    rep.add("blocks", "Client: Block-Stats (letztes echtes CC-Match)", b["attempts"] > 0,
            f"{m['when']}: {m['rallies']} Ballwechsel, {b['attempts']} Blockversuche, {b['kills']} Block-Punkte, "
            f"{b['touches']} berührt" + ("" if m["ended"] else " (Match ohne Ergebnis im Mitschnitt)"),
            "Keine Blocks gezählt: hit_data/formula_type hat sich vermutlich geändert.")
    rep.add("ukai", "Client: Ukai-Buff", True if m["ukai"] else None,
            f"Skill-CD-Buff auf Spieler {m['ukai'].get('player')} (Karte {m['ukai'].get('card')})" if m["ukai"]
            else "im letzten CC-Match kein Ukai-Buff (Ukai nicht im Team?)")
    if m.get("score") is not None:
        rep.facts["cc_score"] = m["score"]


# ------------------------------------------------------------------------------------------------ Ablauf
def notify(title, text):
    if os.name != "nt":
        return
    ps = ("Add-Type -AssemblyName System.Windows.Forms;$n=New-Object System.Windows.Forms.NotifyIcon;"
          "$n.Icon=[System.Drawing.SystemIcons]::Information;$n.Visible=$true;"
          f"$n.ShowBalloonTip(15000,'{title}','{text}',[System.Windows.Forms.ToolTipIcon]::Info);Start-Sleep 16;$n.Dispose()")
    try:
        subprocess.Popen(["powershell", "-NoProfile", "-WindowStyle", "Hidden", "-Command", ps], creationflags=NOWIN)
    except OSError:
        pass


def main(argv):
    if "--analyse" in argv:
        print(json.dumps(analyse(float(argv[argv.index("--analyse") + 1])), ensure_ascii=False))
        return 0
    mode = "if-update" if "--if-update" in argv else "offline" if "--offline" in argv else "voll"
    st = load_state()
    if mode == "if-update":
        rep = Report(OUT / "_version")
        key = check_version(rep, st)
        nopay_bad = any(i["key"] == "nopay" and i["ok"] is False for i in rep.items)
        if key == st.get("checked_version") and not nopay_bad:
            log(f"Keine neue Spielversion ({key}) - kein Prüflauf")
            save_state(st)
            return 0
        log(f"Spielversion {key} noch nicht geprüft - ganzer Prüflauf")
        mode = "nach Update"
    rep = Report(OUT / time.strftime("%Y-%m-%d_%H%M"))
    sys.path.insert(0, str(BASE / "server"))
    import adbbot as A
    status = "offline"
    try:
        key = check_version(rep, st)
        run_tests(rep)
        if mode != "offline":
            if A.in_blackout(margin_min=15):
                raise Abort("Match-Guess-Zeitfenster - Lauf später")
            with A.instance_lock("garena-check"):
                status = live(rep, st)
            if status == "busy":
                rep.write(mode)
                return 2
            res = subprocess.run([relay_python(), str(Path(__file__).resolve()), "--analyse", str(rep.facts.get("t0", 0))],
                                 capture_output=True, text=True, timeout=600, encoding="utf-8", errors="replace",
                                 creationflags=NOWIN)
            try:
                an = json.loads(res.stdout.strip().splitlines()[-1])
            except (ValueError, IndexError):
                an = {"items": [{"key": "analyse", "name": "Paket-Auswertung", "ok": False,
                                 "detail": (res.stderr or res.stdout)[-300:], "hint": "check.log ansehen"}], "facts": {}}
            for i in an["items"]:
                rep.add(i["key"], i["name"], i["ok"], i["detail"], i["hint"])
            uid = an["facts"].get("uid")
            if uid and not st.get("uid") and CFG["instance"].lower() == "wcygarch":
                st["uid"] = uid
                log(f"Spieler-ID von WCYgarch gemerkt: {uid} (andere IDs brechen künftige Läufe ab)")
            rep.facts["uid"] = uid
        cc_items(rep)
        if mode != "offline" and status == "ok":
            st["checked_version"] = key
    except Abort as e:
        rep.add("abort", "ABBRUCH", False, str(e), "Lauf sofort beendet, Spiel geschlossen. Nichts weiter getan.")
    except Exception as e:
        rep.add("crash", "Prüflauf selbst", False, repr(e), traceback.format_exc()[-400:])
    save_state(st)
    res = rep.write(mode)
    if res["ok"]:
        log(f"Bericht: {rep.folder / 'bericht.html'} - alles in Ordnung")
        notify("Garena-Prüflauf", "Alles in Ordnung")
    else:
        log(f"Bericht: {rep.folder / 'bericht.html'} - {res['errors']} Fehler")
        notify("Garena-Prüflauf", f"{res['errors']} Fehler - Bericht in captures/garena_check")
        if os.name == "nt" and "--quiet" not in argv:
            try:
                os.startfile(str(rep.folder / "bericht.html"))
            except OSError:
                pass
    return 0 if res["ok"] else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
