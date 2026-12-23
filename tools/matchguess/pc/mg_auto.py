"""Match Guess täglich automatisch mitschneiden (Emders PC, Windows-Aufgabe; 15.12.2026).

Ablauf (dauert ~2-4 Min., nichts wird verbraucht oder verändert):
 0. Hat in den letzten 2,5 h (nach 06:00 UTC) schon jemand auf Global eingeloggt, z. B. Emder über den HFH Client, der
    auch mitschneidet, wird dieses Paket genommen und nichts gestartet. Zeigte der erste Lauf des Tages, dass keine Runde
    läuft (auf Global kommt sie etwa alle 12 Wochen für 14 Tage), fallen die übrigen Läufe des Tages aus.
 1. Abbruch, wenn das Spiel in der Instanz gerade offen ist (jemand spielt dort).
 2. LDPlayer-Instanz (Standard: Name enthält "wcygarch", NIE Emder) starten, falls aus.
 3. Eigener Relay auf Port 10124 mit RELAY_PASSIVE=1: reicht jedes Paket byte-gleich durch und sendet nichts
    Eigenes (kein Timer, keine KI, kein Inject, kein Minigame-Boost). Läuft neben einem offenen Launcher-Relay (10104).
 4. Im Emulator Umleitung Spielport 10104 -> 127.0.0.1:10124 (iptables + adb reverse) setzen, Spiel starten.
    Vorhandene Umleitungen/Proxy der Instanz werden gemerkt und danach wiederhergestellt.
 5. Bis zum Login-Paket MatchGuessInfoS2C (0x4901) alle 8 s in die Bildmitte tippen ("Tippen zum Starten").
    Das Paket kommt im Login-Schwall mit, Match Guess muss nicht geöffnet werden.
 6. Spiel schließen, Umleitung zurück, Relay beenden, Instanz wieder aus (wenn wir sie gestartet haben, auch wenn der
    Lauf vorher abbricht).
 7. Paket auslesen -> tools/matchguess/capture/term<N>.json im Hub-Repo, commit + push. Die GitHub Action
    "Match Guess auto" rechnet die Prognose und baut Wiki + Discord-Beitrag.

Einstellungen: mg_auto.json neben diesem Skript (siehe DEFAULTS). Log: <base>/captures/matchguess/auto.log
Aufruf: python mg_auto.py            (normal)
        python mg_auto.py --dry      (nur mitschneiden und Datei schreiben, nicht pushen)
"""
import base64, datetime as dt, glob, gzip, json, os, re, socket, subprocess, sys, time
from pathlib import Path

HERE = Path(__file__).resolve().parent
DEFAULTS = {
    "base": r"D:\HFH\game-capture-setup",          # Relay, Protobuf, Mitschnitte
    "ldplayer": r"D:\LDPlayer\LDPlayer14",          # ldconsole.exe + adb.exe
    "instance": "wcygarch",                          # Teil des Instanznamens (nie die Emder-Instanz!)
    "forbidden": ["emder"],                          # Instanzen mit diesem Namensteil werden nie benutzt
    "repo": r"D:\HFH\mg-auto\fly-high-hub",          # Klon von EmderBeast/fly-high-hub (wird angelegt)
    "remote": "https://github.com/EmderBeast/fly-high-hub.git",
    "login_timeout": 420,
    # weitere Launcher- und Client-Ordner, deren Relay-Mitschnitte mitzählen
    "also_captures": [r"D:\HFH\HFH-FlyHigh", r"D:\HFH\game-capture-setup\dist\HFH-FlyHigh-ClientTest"],
}
CFG = dict(DEFAULTS, **(json.loads((HERE / "mg_auto.json").read_text(encoding="utf-8")) if (HERE / "mg_auto.json").exists() else {}))
BASE, LD = Path(CFG["base"]), Path(CFG["ldplayer"])
ADB, CONSOLE = str(LD / "adb.exe"), str(LD / "ldconsole.exe")
PKG, ACT = "com.garena.game.haikyu", "com.garena.game.haikyu/.icon_2_Activity"
PORT = 10104            # Spielport im Emulator
OWN = 10124             # eigener Relay-Port: läuft parallel zum Launcher-Relay auf 10104 (15.12.)
RULE = f"OUTPUT -p tcp --dport {PORT} -j DNAT --to-destination 127.0.0.1:{OWN}"
INFO, COMMON, LOGIN = (73 << 8) + 1, (73 << 8) + 5, 0x0101
GLOBAL = 3019           # Nummer des Spielservers im Login-Paket: andere Server (NA, JP ...) haben andere Paarungen
LOG = BASE / "captures" / "matchguess" / "auto.log"
LOCK = BASE / "captures" / "matchguess" / "auto.lock"   # existiert, solange ein Lauf die Instanz benutzt (andere Skripte warten)
NOWIN = getattr(subprocess, "CREATE_NO_WINDOW", 0)
BOOT_MAX = 480          # s bis Android antwortet: sonst etwa eine Minute, auf vollem PC am 23.12. über fünf
READ_RATE = 5 << 20     # Byte je s beim Lesen fremder Mitschnitte


def log(msg):
    line = f"{time.strftime('%Y-%m-%d %H:%M:%S')} {msg}"
    print(line, flush=True)
    LOG.parent.mkdir(parents=True, exist_ok=True)
    with open(LOG, "a", encoding="utf-8") as f:
        f.write(line + "\n")


def hold():
    """Die Sperre auffrischen: andere Skripte halten sie für verwaist, wenn sie sich 30 Minuten nicht ändert."""
    try:
        os.utime(LOCK)
    except OSError:
        pass


def run(cmd, timeout=30, cwd=None):
    try:
        p = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout, cwd=cwd, creationflags=NOWIN,
                           encoding="utf-8", errors="replace")
        return p.returncode == 0, (p.stdout or "") + (p.stderr or "")
    except (OSError, subprocess.TimeoutExpired) as e:
        return False, str(e)


def port_in_use(port):
    with socket.socket() as s:
        s.settimeout(0.5)
        return s.connect_ex(("127.0.0.1", port)) == 0


def instances(tries=3):
    """Zeilen von `ldconsole list2`. Ist der PC beschäftigt, kommt manchmal gar nichts zurück: dann noch einmal fragen."""
    for n in range(tries):
        if n:
            time.sleep(5)
        ok, out = run([CONSOLE, "list2"])
        rows = [l.split(",") for l in out.splitlines() if l[:1].isdigit() and l.count(",") > 1]
        if rows:
            return rows
    return []


class Emu:
    def __init__(self):
        rows = instances()
        want = CFG["instance"].lower()
        hits = [r for r in rows if want in r[1].lower() and not any(f in r[1].lower() for f in CFG["forbidden"])]
        if len(hits) != 1:
            raise SystemExit(f"Instanz '{CFG['instance']}' nicht eindeutig gefunden: {[r[1] for r in rows]}")
        self.index, self.name = int(hits[0][0]), hits[0][1]
        self.names = (f"emulator-{5554 + 2 * self.index}", f"127.0.0.1:{5555 + 2 * self.index}")
        self.serial = self.names[0]
        self.started = False

    def running(self):
        """Nur ein klares "stop" heißt aus. Auf vollem PC antwortet ldconsole manchmal gar nicht: Dann ist die Instanz
        vielleicht offen, und wir dürfen sie nicht für unsere halten (und am Ende schließen)."""
        for n in range(3):
            if n:
                time.sleep(5)
            out = run([CONSOLE, "isrunning", "--index", str(self.index)])[1].strip()
            if out in ("running", "stop"):
                return out == "running"
        raise SystemExit(f"LDPlayer sagt nicht, ob {self.name} läuft: {out[:100] or 'keine Antwort'}")

    def adb(self, *a, timeout=20):
        return run([ADB, "-s", self.serial, *a], timeout=timeout)

    def su(self, script, timeout=20):
        return self.adb("shell", f"su -c '{script}'", timeout=timeout)

    def boot(self):
        if not self.running():
            log(f"Starte Instanz {self.name} (Index {self.index})")
            run([CONSOLE, "launch", "--index", str(self.index)])
            self.started = True
        run([ADB, "start-server"])
        t0, offline = time.time(), 0
        while time.time() - t0 < BOOT_MAX:
            hold()
            state = self.find()
            if state != "device":
                offline = offline + 1 if state == "offline" else 0
                if offline == 5:                             # hängt so fest: Verbindung neu aufbauen (nur diese eine)
                    run([ADB, "disconnect", self.names[1]], timeout=10)
                    offline = 0
                run([ADB, "connect", self.names[1]], timeout=10)
                self.find()
            ok, out = self.adb("shell", "getprop", "sys.boot_completed", timeout=10)
            if ok and out.strip() == "1":
                if self.started:
                    log(f"Instanz bereit nach {time.time() - t0:.0f} s ({self.serial})")
                return
            time.sleep(4)
        raise SystemExit(f"Instanz antwortet nach {BOOT_MAX // 60} Min. nicht über adb (Zustand: {state or 'nicht gelistet'})")

    def find(self):
        """Wie kennt der ADB-Dienst die Instanz? Er sucht Emulatoren nur, wenn er selbst startet: Eine später geöffnete
        Instanz bleibt für ihn "not found" und ist nach `adb connect` nur unter ihrer Adresse da, nicht als
        emulator-NNNN (23.12.: vier Minuten lang der falsche Name gefragt). -> Zustand, "" = unbekannt."""
        ok, out = run([ADB, "devices"], timeout=10)
        there = dict(l.split("\t", 1) for l in out.splitlines() if "\t" in l)
        for want in ("device", None):
            for n in self.names:
                if n in there and want in (None, there[n].strip()):
                    self.serial = n
                    return there[n].strip()
        return ""

    def start_game(self):
        ok, out = self.adb("shell", "am", "start", "-n", ACT)
        if not ok or "Error" in out:                         # mit dem Symbol des Spiels wechselt auch sein Eintrag
            self.adb("shell", "monkey", "-p", PKG, "-c", "android.intent.category.LAUNCHER", "1")

    def game_running(self):
        """Antwortet die Instanz gerade nicht, zählt das als ja: lieber ein Lauf weniger, als jemandem das Spiel schließen."""
        ok, out = self.adb("shell", f"pidof {PKG}; echo fertig")
        return out.split() != ["fertig"]

    def redirect(self, on):
        """An: vorhandene Umleitungen der Instanz (z. B. Private-Server-Test eines anderen Threads) merken und für den
        Lauf entfernen, dann Port 10104 -> Relay. Aus: unsere Regel weg, alles Gemerkte genau so wiederherstellen."""
        if on:
            ok, out = self.su("iptables -t nat -S OUTPUT")
            self.saved_rules = [l[3:] for l in out.splitlines() if l.startswith("-A ") and "DNAT" in l]
            ok, out = self.adb("shell", "settings", "get", "global", "http_proxy")
            self.saved_proxy = out.strip() if ok else ""
            ok, out = self.adb("reverse", "--list")
            self.saved_rev = [l.split()[1:3] for l in out.splitlines() if len(l.split()) >= 3]
            if self.saved_rules or self.saved_proxy not in ("", "null", ":0"):
                log(f"Vorhandene Umleitung gemerkt (wird danach wiederhergestellt): {self.saved_rules} proxy={self.saved_proxy}")
            for r in self.saved_rules:
                self.su("iptables -t nat -D " + r)
            # Proxy der Instanz (z. B. mitm 127.0.0.1:8092 mit CDN-Cache, ohne den das Spiel beim Laden hängt) stehen
            # lassen, solange er auf dem PC läuft; zeigt er ins Leere, für den Lauf abschalten (danach wiederhergestellt)
            px = self.saved_proxy
            if px in ("", "null", ":0") or not port_in_use(int(px.rsplit(":", 1)[-1]) if px.rsplit(":", 1)[-1].isdigit() else 0):
                if px not in ("", "null", ":0"):
                    log(f"Proxy {px} läuft nicht auf dem PC - für den Lauf aus")
                self.adb("shell", "settings", "put", "global", "http_proxy", ":0")
            self.adb("reverse", f"tcp:{OWN}", f"tcp:{OWN}")
            ok, out = self.su(f"iptables -t nat -A {RULE}")
            if not ok:
                raise SystemExit(f"iptables fehlgeschlagen (Root an?): {out}")
        else:
            self.su(f"iptables -t nat -D {RULE}")
            self.adb("reverse", "--remove", f"tcp:{OWN}")
            for r in getattr(self, "saved_rules", []):
                self.su("iptables -t nat -A " + r)
            for remote, local in getattr(self, "saved_rev", []):
                self.adb("reverse", remote, local)
            if hasattr(self, "saved_proxy"):
                if self.saved_proxy in ("", "null"):
                    self.adb("shell", "settings", "delete", "global", "http_proxy")
                else:
                    self.adb("shell", "settings", "put", "global", "http_proxy", self.saved_proxy)

    def tap_center(self):
        ok, out = self.adb("shell", "wm", "size")
        try:
            w, h = map(int, out.strip().split()[-1].split("x"))
        except ValueError:
            w, h = 1600, 900
        w, h = max(w, h), min(w, h)   # Spiel läuft quer
        self.adb("shell", "input", "tap", str(w // 2), str(int(h * 0.72)))

    def anr(self):
        """True, wenn Android "App reagiert nicht" zeigt (18.12.: Spiel hing nach dem Login, Lauf lief ins Timeout)."""
        ok, out = self.adb("shell", "dumpsys", "window", "windows")
        return "Application Not Responding" in (out or "") or "Application Error" in (out or "")

    def screenshot(self, path):
        try:
            data = subprocess.run([ADB, "-s", self.serial, "exec-out", "screencap", "-p"], capture_output=True,
                                  timeout=20, creationflags=NOWIN).stdout
            Path(path).write_bytes(data)
        except Exception:
            pass


def lines_since(path, since):
    """Die Zeilen eines Mitschnitts ab `since`. Er wächst nur am Ende, und ein Tag hat bis zu 600 MB auf derselben Platte wie
    LDPlayer: Darum wird die Stelle gesucht (Hälfte für Hälfte), statt alle 8 s die ganze Datei zu lesen, und danach nur mit
    READ_RATE weitergelesen, sonst ruckelt das Spiel, das dort vielleicht gerade läuft."""
    def at(pos):
        """(Anfang, Zeit) der ersten ganzen Zeile ab pos, None = keine mehr."""
        fh.seek(max(0, pos - 1))
        if pos:
            fh.readline()                                    # Rest der Zeile davor
        while True:
            start, line = fh.tell(), fh.readline()
            if not line.endswith(b"\n"):
                return None
            m = re.search(rb'"t": ?([0-9.]+)', line[:80])
            if m:
                return start, float(m.group(1))
    with open(path, "rb") as fh:
        lo, hi = 0, os.path.getsize(path)
        while hi - lo > 65536:
            mid = (lo + hi) // 2
            got = at(mid)
            if got and got[1] < since:
                lo = got[0]
            else:
                hi = mid
        fh.seek(lo)
        t0, read, step = time.time(), 0, 1 << 20
        for line in fh:
            read += len(line)
            if read > step:
                step = read + (1 << 20)
                hold()
                time.sleep(max(0, read / READ_RATE - (time.time() - t0)))
            yield line.decode("utf-8", "replace")


def proto():
    gen = str(BASE / "server" / "proto_gen")
    if gen not in sys.path:
        sys.path.insert(0, gen)
    import haikyuu_pb2
    return haikyuu_pb2


def body(r):
    b = base64.b64decode(r["body"])
    return (gzip.decompress(b) if b[:2] == b"\x1f\x8b" else b)[1:]


def login_server(r):
    """Nummer des Spielservers aus der Login-Antwort, None = nicht lesbar."""
    try:
        return proto().LoginBySessionS2C.FromString(body(r)).main.ls_id or None
    except Exception:
        return None


def info_packets(since, own=False):
    """Alle 0x4901/0x4905 aus den Relay-Mitschnitten nach `since`. Fremde Logins zählen nur, wenn davor der Login auf
    Global steht; own = nur der Relay dieses Laufs (WCYgarch ist ein Global-Konto, auch wenn der Login nicht lesbar ist)."""
    out = []
    files = []
    for b in [BASE] + ([] if own else [Path(x) for x in CFG["also_captures"]]):
        files += sorted(glob.glob(str(b / "captures" / "garena_relay" / "*.jsonl")))[-2:]
    for f in files:
        if os.path.getmtime(f) < since:
            continue
        server = GLOBAL if own else None
        for ln in lines_since(f, since):
            m = re.search(r'"d": ?"G", "mid": ?(\d+)', ln[:120])
            if not m or int(m.group(1)) not in (INFO, COMMON, LOGIN):
                continue
            try:
                r = json.loads(ln)
            except ValueError:                               # wird gerade geschrieben: beim nächsten Mal
                continue
            if r["t"] < since:
                continue
            if r["mid"] == LOGIN:
                server = login_server(r) or server
            elif server == GLOBAL:
                out.append(r)
    return out


def decode(r):
    P = proto()
    m = P.MatchGuessInfoS2C.FromString(body(r)) if r["mid"] == INFO else P.MatchGuessCommonInfoS2C.FromString(body(r))
    com = m.common if r["mid"] == INFO else m.common_data

    def team(t):
        return {"school": t.school_id, "stage": t.stage_id, "buff": t.team_buff, "support": t.support_num, "score": t.score,
                "players": [{"card": p.info.conf_id - 50000, "mood_id": p.mood.mood_id, "mood_val": p.mood.value}
                            for p in t.team_info.pvp_formation.players if p.info.conf_id > 50000]}
    recs = [{"day": rec.day, "team1": team(rec.team1), "team2": team(rec.team2)} for rec in com.record]
    return {"term": com.term, "captured": dt.datetime.fromtimestamp(r["t"], dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "records": sorted(recs, key=lambda x: x["day"])}


def day_start():
    """Letzter Tageswechsel des Spiels (06:00 UTC). Runden beginnen und enden genau dann."""
    now = dt.datetime.fromtimestamp(time.time(), dt.timezone.utc)
    t6 = now.replace(hour=6, minute=0, second=0, microsecond=0)
    return (t6 if t6 <= now else t6 - dt.timedelta(days=1)).timestamp()


def fresh_capture(max_age_h=2.5):
    """Hat schon jemand heute eingeloggt (z. B. Emder über den HFH Client, der auch mitschneidet)? Dann reicht
    dieses Paket, wenn es jünger als max_age_h ist und nach dem Tageswechsel kam (dann ist der heutige Tag drin).
    Ein leeres Paket zählt hier nicht: Vielleicht hat das fremde Konto Match Guess noch nicht freigeschaltet."""
    return [r for r in info_packets(max(time.time() - max_age_h * 3600, day_start())) if decode(r)["records"]]


def pause(seen=None):
    """Zwischen zwei Runden ist das Paket leer. Hat ein eigener Lauf das seit dem Tageswechsel gesehen, ist bis zum
    nächsten nichts zu tun. pause(Zeit) merkt es sich, pause() -> Zeit oder 0."""
    f = LOG.with_name("auto-pause.txt")
    if seen:
        f.write_text(str(seen), encoding="utf-8")
        return seen
    try:
        t = float(f.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return 0
    return t if day_start() <= t <= time.time() else 0


def leave_alone(emu):
    if not emu.started and emu.game_running():
        raise SystemExit(f"Spiel läuft gerade in {emu.name} (oder die Instanz antwortet nicht) - nicht stören, später nochmal")


def capture():
    got = fresh_capture()
    if got:
        when = time.strftime("%H:%M", time.localtime(max(r["t"] for r in got)))
        log(f"Match-Guess-Paket aus dem Login um {when} gefunden - kein eigener Login nötig")
        return pick(got)
    if pause():
        log(f"Seit dem Login um {time.strftime('%H:%M', time.localtime(pause()))} bekannt: Es läuft keine Runde. Nächster Login nach 06:00 UTC")
        return None
    if port_in_use(OWN):
        raise SystemExit(f"Port {OWN} ist belegt (läuft schon ein Match-Guess-Lauf?)")
    if "RELAY_PASSIVE" not in (BASE / "server" / "garena_relay.py").read_text(encoding="utf-8"):
        raise SystemExit("garena_relay.py kennt RELAY_PASSIVE nicht - ohne sicheren Passiv-Modus kein Lauf")
    emu = Emu()
    if any(f in emu.name.lower() for f in CFG["forbidden"]):
        raise SystemExit("verbotene Instanz")
    relay, got, ours = None, [], False                       # ours: ab hier gehören Spiel und Umleitung diesem Lauf
    try:
        emu.boot()
        leave_alone(emu)
        # RELAY_PASSIVE=1: nur dieser Relay-Prozess ist passiv (nur mitlesen); relay_passive.json bleibt unberührt,
        # damit ein gleichzeitig laufender Launcher-Relay (CC-KI, Timer) nicht umgeschaltet wird
        env = dict(os.environ, RELAY_ADB=ADB, RELAY_SERIAL=emu.serial, RELAY_PASSIVE="1", PYTHONUNBUFFERED="1", PYTHONIOENCODING="utf-8")
        relay = subprocess.Popen([sys.executable, str(BASE / "server" / "garena_relay.py"), "--listen", str(OWN)], cwd=str(BASE / "server"), env=env,
                                 stdout=open(LOG.with_name("auto-relay.log"), "a", encoding="utf-8"), stderr=subprocess.STDOUT,
                                 creationflags=NOWIN)
        # nach Standby/Emulator-Start ist der PC träge: der Relay brauchte am 17.12. länger als 30 s -> bis 3 Min. warten
        t0 = time.time()
        while not port_in_use(OWN):
            if relay.poll() is not None:
                raise SystemExit(f"Relay beendet mit Code {relay.returncode} (auto-relay.log)")
            if time.time() - t0 > 180:
                raise SystemExit("Relay startet nicht in 3 Min. (auto-relay.log)")
            time.sleep(0.5)
        log(f"Relay bereit nach {time.time() - t0:.0f} s")
        leave_alone(emu)                                     # bis hierher können Minuten vergangen sein
        ours = True
        emu.redirect(True)
        start = time.time()
        emu.adb("shell", "am", "force-stop", PKG)
        time.sleep(1)
        emu.start_game()
        log(f"Spiel gestartet in {emu.name} ({emu.serial}), Relay passiv")
        restarts = 0
        while time.time() - start < CFG["login_timeout"] + restarts * 240:
            hold()
            time.sleep(8)
            got = info_packets(start - 5, own=True)
            if got:
                time.sleep(6)   # CommonInfo kann direkt danach kommen
                got = info_packets(start - 5, own=True)
                break
            if emu.anr() and restarts < 2:
                # hängendes Spiel neu starten statt in den ANR-Dialog zu tippen (zählt nicht gegen das Timeout)
                restarts += 1
                emu.screenshot(LOG.with_name(f"auto-anr{restarts}.png"))
                log(f"Spiel reagiert nicht - Neustart {restarts}/2")
                emu.adb("shell", "am", "force-stop", PKG)
                time.sleep(2)
                emu.start_game()
                continue
            emu.tap_center()
        if not got:
            emu.screenshot(LOG.with_name("auto-timeout.png"))
            log("Kein Match-Guess-Paket bis zum Timeout (Bild: auto-timeout.png)")
    finally:
        if ours:
            emu.adb("shell", "am", "force-stop", PKG)
            emu.redirect(False)
        if relay:
            relay.terminate()
            try:
                relay.wait(10)
            except subprocess.TimeoutExpired:
                relay.kill()
        if emu.started:
            run([CONSOLE, "quit", "--index", str(emu.index)])
    if not got:
        raise SystemExit(1)
    cap = pick(got)
    if not cap:
        pause(got[-1]["t"])
    return cap


def pick(got):
    """Der vollständigste Stand, None = es läuft keine Runde (Runde 0 ohne Tage)."""
    caps = [decode(r) for r in got]
    best = max(caps, key=lambda c: (len(c["records"]), c["captured"]))
    if not best["records"]:
        log("Zurzeit läuft keine Match-Guess-Runde - nichts hochzuladen")
        return None
    log(f"Runde {best['term']}: {len(best['records'])} Tage, " + " | ".join(
        f"T{r['day']} {r['team1']['school']}-{r['team2']['school']} {r['team1']['score']}:{r['team2']['score']}" for r in best["records"]))
    return best


def current_repo():
    """Der eigene Klon auf dem Stand von main (auch dieses Skript kommt von dort). -> (Ordner, git-Aufruf)"""
    repo = Path(CFG["repo"])
    if not (repo / ".git").exists():
        repo.parent.mkdir(parents=True, exist_ok=True)
        ok, out = run(["git", "clone", "--depth", "20", CFG["remote"], str(repo)], timeout=600)
        if not ok:
            raise SystemExit(f"git clone fehlgeschlagen: {out}")
    git = lambda *a, t=120: run(["git", "-C", str(repo), *a], timeout=t)
    git("fetch", "-q", "origin", "main")
    git("checkout", "-q", "-B", "main", "origin/main")
    git("reset", "-q", "--hard", "origin/main")   # eigener Klon nur für diese Läufe: lokale Änderungen nie behalten
    return repo, git


def publish(cap, dry):
    repo, git = current_repo()
    if not cap:
        return
    f = repo / "tools" / "matchguess" / "capture" / f"term{cap['term']}.json"
    f.parent.mkdir(parents=True, exist_ok=True)
    old = json.loads(f.read_text(encoding="utf-8")) if f.exists() else None
    if old and old.get("records") == cap["records"]:
        log("Keine Änderung seit dem letzten Mitschnitt")
        return
    f.write_text(json.dumps(cap, ensure_ascii=False, indent=0) + "\n", encoding="utf-8")
    if dry:
        log(f"--dry: geschrieben nach {f}, nicht gepusht")
        return
    git("add", str(f))
    ok, out = git("-c", "user.name=Emder", "-c", "user.email=80676307+EmderBeast@users.noreply.github.com",
                  "commit", "-q", "-m", f"Match Guess Mitschnitt Runde {cap['term']} ({cap['captured'][:16]} UTC)")
    for i in range(4):
        ok, out = git("push", "-q", "origin", "HEAD:main", t=180)
        if ok:
            log("Gepusht - die GitHub Action rechnet jetzt die Prognose")
            return
        git("pull", "-q", "--rebase", "origin", "main")
        time.sleep(5 * (i + 1))
    raise SystemExit(f"git push fehlgeschlagen: {out}")


def main():
    LOCK.parent.mkdir(parents=True, exist_ok=True)
    if LOCK.exists() and time.time() - LOCK.stat().st_mtime < 1800:
        raise SystemExit("Ein anderer Lauf ist aktiv (auto.lock)")
    LOCK.write_text(str(os.getpid()), encoding="utf-8")
    try:
        cap = capture()
    finally:
        try:
            if LOCK.read_text(encoding="utf-8") == str(os.getpid()):   # sonst hat sie inzwischen ein anderer Lauf
                LOCK.unlink()
        except OSError:
            pass
    publish(cap, "--dry" in sys.argv)


if __name__ == "__main__":
    try:
        main()
    except SystemExit as e:
        if e.code not in (None, 0):
            log(f"Abbruch: {e.code}")
        raise
    except Exception as e:
        log(f"Fehler: {e!r}")
        raise
