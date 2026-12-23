"""Prüft mg_auto.py ohne PC, LDPlayer und Spiel: ldconsole, adb, Relay, Uhr und Mitschnitte sind nachgestellt, git ist echt
(eigener Klon und eigenes Gegenstück im Temp-Ordner). Aufruf: python tools/matchguess/pc/mg_auto_test.py
(in der Test-Sammlung über mg-auto-test.mjs)."""
import base64, importlib.util, json, os, random, shutil, subprocess, sys, tempfile, time as real_time
from pathlib import Path

sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent
TMP = Path(tempfile.mkdtemp(prefix="mg-auto-"))
bad = 0


def ok(cond, what, more=""):
    global bad
    bad += not cond
    print(("ok   " if cond else "FAIL ") + what + ("" if cond else f"  {more}"))


spec = importlib.util.spec_from_file_location("mg_auto", HERE / "mg_auto.py")
M = importlib.util.module_from_spec(spec)
spec.loader.exec_module(M)

# Nachrichten des Spiels als JSON statt Protobuf: mg_auto liest nur die Felder
PB = '''
import json
class O:
    def __init__(self, d): self.__dict__.update({k: wrap(v) for k, v in d.items()})
def wrap(v):
    return O(v) if isinstance(v, dict) else [wrap(x) for x in v] if isinstance(v, list) else v
class _M:
    @classmethod
    def FromString(cls, b): return O(json.loads(b.decode()))
class LoginBySessionS2C(_M): pass
class MatchGuessInfoS2C(_M): pass
class MatchGuessCommonInfoS2C(_M): pass
'''


def team(school, score=0):
    return {"school_id": school, "stage_id": school * 100 + 1, "team_buff": 1, "support_num": 10, "score": score, "team_info":
            {"pvp_formation": {"players": [{"info": {"conf_id": 50000 + school * 100 + n}, "mood": {"mood_id": 1, "value": 5}} for n in range(1, 8)]}}}


def mg(term, days):
    return {"common": {"term": term, "record": [{"day": d, "team1": team(1, 5), "team2": team(4, 3)} for d in range(days)]}}


def line(t, mid, body, d="G"):
    return json.dumps({"t": round(t, 3), "d": d, "mid": mid, "flags": 0, "body": base64.b64encode(b"\0" + json.dumps(body).encode()).decode()}) + "\n"


class Clock:
    """Die Uhr: schlafen kostet nichts, jeder Befehl eine Viertelsekunde."""
    def __init__(self, now): self.now = now
    def time(self): return self.now
    def sleep(self, s): self.now += s
    def strftime(self, f, t=None): return real_time.strftime(f, t or real_time.gmtime(self.now))
    localtime = staticmethod(real_time.gmtime)


class World:
    """Der PC: Instanzen, ADB-Dienst, Android, Relay. says = was ein Login gerade bringt."""
    def __init__(self, now, **kw):
        self.base = Path(tempfile.mkdtemp(dir=TMP))
        (self.base / "server" / "proto_gen").mkdir(parents=True)
        (self.base / "server" / "proto_gen" / "haikyuu_pb2.py").write_text(PB, encoding="utf-8")
        (self.base / "server" / "garena_relay.py").write_text("# RELAY_PASSIVE", encoding="utf-8")
        self.client = Path(tempfile.mkdtemp(dir=TMP))
        self.clock = Clock(now)
        self.on, self.game, self.boot, self.up = False, False, 60, None   # up = seit wann die Instanz läuft
        self.listed, self.connected, self.empty_lists, self.offline = False, False, 0, 0
        self.never, self.relay, self.relay_ok, self.dead_after = False, None, True, None
        self.opens_late, self.act_ok, self.mute = False, True, 0
        self.says, self.cmds, self.env = mg(7, 3), [], {}
        self.__dict__.update(kw)
        if self.on:
            self.up = now - 1000

    def write(self, folder, *lines):
        f = folder / "captures" / "garena_relay" / (self.clock.strftime("%Y-%m-%d") + ".jsonl")
        f.parent.mkdir(parents=True, exist_ok=True)
        with open(f, "a", encoding="utf-8") as fh:
            fh.write("".join(lines))
        os.utime(f, (self.clock.now, self.clock.now))

    def login(self, folder, server=3019, body=None, mid=None):
        t = self.clock.now
        self.write(folder, line(t - 1, 0x0101, {"device": 1}, "C"), line(t, 0x0101, {"main": {"ls_id": server}}), line(t + .1, 0x0901, {"x": 1}),
                   line(t + .2, mid or M.INFO, body or self.says))

    def state(self):
        if not self.on or self.never or self.clock.now - self.up < self.boot:
            return ""
        return "offline" if self.offline else "device"

    def run(self, cmd, timeout=30, cwd=None):
        self.clock.now += .25
        if cmd[0] == "git":
            return RUN(cmd, timeout, cwd)
        name = Path(cmd[0].replace("\\", "/")).name
        self.cmds.append(" ".join(cmd[1:]))
        if self.dead_after and self.clock.now > self.dead_after:
            return False, "error: device offline"
        if name == "ldconsole.exe":
            if cmd[1] == "list2":
                if self.empty_lists:
                    self.empty_lists -= 1
                    return True, ""
                return True, "0,Emder,1,2,1,3,4\n2,WCYgarch,1,2,0,-1,-1\n3,JP,0,0,0,-1,-1\n"
            if cmd[1] == "isrunning":
                self.mute -= 1
                return (False, "timed out") if self.mute >= 0 else (True, "running" if self.on else "stop")
            if cmd[1] == "launch":
                self.on, self.up = True, self.clock.now
            if cmd[1] == "quit":
                self.on, self.game = False, False
            return True, ""
        if cmd[1] == "start-server":
            return True, ""
        if cmd[1] == "devices":
            rows = (["emulator-5554\tdevice"] + ["emulator-5558\t" + self.state()] * bool(self.listed and self.state())
                    + ["127.0.0.1:5559\t" + self.state()] * bool(self.connected and self.state()))
            return True, "List of devices attached\n" + "\n".join(rows) + "\n"
        if cmd[1] == "connect":
            self.connected = self.connected or bool(self.state())
            return True, "connected" if self.connected else "failed to connect"
        if cmd[1] == "disconnect":
            self.offline = max(0, self.offline - 1)
            return True, ""
        serial, args = cmd[2], cmd[3:]
        there = {"emulator-5558": self.listed, "127.0.0.1:5559": self.connected}.get(serial, False) and self.state() == "device"
        if not there:
            return False, f"adb.exe: device '{serial}' not found"
        text = " ".join(args)
        if "boot_completed" in text:
            return True, "1\n"
        if "pidof" in text:
            return True, ("4711\n" if self.game else "") + "fertig\n"
        if "force-stop" in text:
            self.game = False
        if "am start" in text or "monkey" in text:
            if "am start" in text and not self.act_ok:
                return True, "Error type 3\nError: Activity class does not exist."
            self.game = True
            if self.relay and self.says is not None:
                self.clock.now += 20
                self.login(self.base)
        if "wm size" in text:
            return True, "Physical size: 900x1600"
        return True, "null" if "get global http_proxy" in text else ""

    def popen(self, cmd, **kw):
        self.env = kw["env"]
        w = self

        class Relay:
            returncode = 0
            def poll(self): return None if w.relay_ok else 1
            def terminate(self): w.relay = None
            def wait(self, t=None): return 0
        self.relay = Relay()
        if self.opens_late:
            self.game = True                                 # jemand öffnet das Spiel, während der Relay startet
        return self.relay

    def go(self):
        """Ein Lauf wie von der Windows-Aufgabe. -> (Stand oder None, Text des Abbruchs)"""
        M.time, M.run = self.clock, self.run
        M.BASE, M.LOG, M.LOCK = self.base, self.base / "auto.log", self.base / "auto.lock"
        M.CFG["also_captures"] = [str(self.client)]
        M.port_in_use = lambda port: port == M.OWN and self.relay is not None and self.relay_ok
        M.Emu.screenshot = lambda me, path: None
        M.subprocess.Popen = self.popen
        sys.modules.pop("haikyuu_pb2", None)
        self.cmds.clear()
        try:
            return M.capture(), ""
        except SystemExit as e:
            return None, str(e.code)
        finally:
            M.subprocess.Popen = POPEN

    did = lambda self, word: any(word in c for c in self.cmds)
    log = lambda self: (self.base / "auto.log").read_text(encoding="utf-8")


RUN, POPEN = M.run, subprocess.Popen
NOON = 1798027800.0          # 23.12.2026, 12:10 UTC

try:
    w = World(NOON, listed=True)
    cap, err = w.go()
    ok(cap and cap["term"] == 7 and len(cap["records"]) == 3, "ein normaler Lauf bringt den Stand der Runde", (cap, err))
    ok(w.env.get("RELAY_SERIAL") == "emulator-5558" and w.env.get("RELAY_PASSIVE") == "1", "der Relay liest nur mit und kennt die Instanz")
    ok(not w.on and not w.game and w.relay is None and w.did("quit --index 2"), "danach ist alles wieder zu: Spiel, Relay, Instanz")
    ok(w.did("iptables -t nat -D OUTPUT -p tcp --dport 10104") and w.did("reverse --remove tcp:10124"), "und die Umleitung ist weg")
    ok(not w.did("--index 0") and not w.did("emulator-5554"), "Emders Instanz wird nie angesprochen")

    w = World(NOON)                                          # der ADB-Dienst lief schon, als die Instanz aufging (23.12., 13:51)
    cap, err = w.go()
    ok(cap and w.env.get("RELAY_SERIAL") == "127.0.0.1:5559", "eine Instanz, die ADB nur unter ihrer Adresse kennt, wird gefunden", err)
    ok(not w.did("kill-server"), "ohne den ADB-Dienst zu beenden, den andere brauchen")

    w = World(NOON, empty_lists=2)
    cap, err = w.go()
    ok(cap is not None, "eine zweimal leere Instanz-Liste (voller PC) ist kein Abbruch", err)
    w = World(NOON, empty_lists=9)
    cap, err = w.go()
    ok(cap is None and "nicht eindeutig" in err and not w.did("launch"), "bleibt die Liste leer, wird nichts gestartet", err)

    w = World(NOON, boot=330)
    cap, err = w.go()
    ok(cap is not None and "Instanz bereit nach 33" in w.log(), "auch ein Start von über fünf Minuten zählt", err)
    w = World(NOON, offline=1)
    cap, err = w.go()
    ok(cap is not None and w.did("disconnect 127.0.0.1:5559"), "hängt die Verbindung auf „offline“, wird sie neu aufgebaut", err)

    w = World(NOON, never=True)
    cap, err = w.go()
    ok(cap is None and "nicht über adb" in err, "antwortet die Instanz nie, sagt der Lauf das", err)
    ok(not w.on and w.did("quit --index 2"), "und schließt die Instanz, die er selbst geöffnet hat")
    ok(not w.did("force-stop") and not w.did("iptables"), "ohne etwas umzustellen, das er nie angefasst hat")

    w = World(NOON, relay_ok=False)
    cap, err = w.go()
    ok(cap is None and "Relay beendet" in err and not w.on, "startet der Relay nicht, bleibt keine Instanz offen", err)

    w = World(NOON, on=True, game=True, listed=True)
    cap, err = w.go()
    ok(cap is None and "nicht stören" in err, "spielt dort jemand, setzt der Lauf aus", err)
    ok(w.on and w.game and not w.did("force-stop") and not w.did("quit"), "und lässt Spiel und Instanz in Ruhe")
    w = World(NOON, on=True, listed=True, opens_late=True)
    cap, err = w.go()
    ok(cap is None and w.on and w.game and w.relay is None, "auch wenn das Spiel erst aufgeht, während der Relay startet", err)
    w = World(NOON, on=True, listed=True)
    cap, err = w.go()
    ok(cap is not None and w.on and not w.did("quit"), "eine offene Instanz ohne Spiel wird benutzt und bleibt offen", err)
    w = World(NOON, on=True, game=True, listed=True, mute=1)
    cap, err = w.go()
    ok(cap is None and "nicht stören" in err and w.game and w.on, "bleibt ldconsole einmal stumm, wird nachgefragt statt gestartet", err)
    w = World(NOON, on=True, game=True, listed=True, mute=9)
    cap, err = w.go()
    ok(cap is None and "sagt nicht" in err and w.game and w.on and not w.did("launch"), "bleibt es stumm, wird nichts angefasst", err)

    w = World(NOON, listed=True, act_ok=False)
    cap, err = w.go()
    ok(cap is not None and w.did("monkey"), "heißt der Eintrag des Spiels nach einem Update anders, startet es trotzdem", err)
    w = World(NOON, listed=True, says=None)
    cap, err = w.go()
    ok(cap is None and err == "1" and not w.on and "bis zum Timeout" in w.log(), "ohne Paket endet der Lauf mit Fehler und räumt auf", err)

    w = World(NOON)
    w.login(w.client)
    w.clock.now += 3600
    cap, err = w.go()
    ok(cap and not w.cmds, "ein frischer Login über den HFH Client reicht, nichts wird gestartet", w.cmds)
    w = World(NOON)
    w.login(w.client, server=4001)
    cap, err = w.go()
    ok(cap and w.did("launch"), "ein Login auf einem anderen Spielserver zählt nicht", err)
    w = World(NOON)
    w.write(w.client, line(NOON - 60, M.INFO, mg(3, 5)))
    cap, err = w.go()
    ok(cap and cap["term"] == 7, "ein Paket ohne den Login davor auch nicht", cap)
    w = World(NOON)
    w.login(w.client)
    w.clock.now += 3 * 3600
    cap, err = w.go()
    ok(cap and w.did("launch"), "nach zweieinhalb Stunden wird neu eingeloggt", err)

    # Zwischen zwei Runden schickt das Spiel eine Runde 0 ohne Tage (23.12., 07:43)
    w = World(1798008000.0 + 400, listed=True, says=mg(0, 0))   # 06:46 UTC
    cap, err = w.go()
    ok(cap is None and not err and w.did("launch") and "keine Match-Guess-Runde" in w.log(), "läuft keine Runde, ist das kein Fehler", err)
    w.clock.now = NOON
    cap, err = w.go()
    ok(cap is None and not err and not w.cmds, "die übrigen Läufe des Tages starten dann nichts", (err, w.cmds))
    w.clock.now, w.says = 1798008000.0 + 86400 + 400, mg(7, 1)
    cap, err = w.go()
    ok(cap and cap["term"] == 7 and w.did("launch"), "am nächsten Tag wird wieder nachgesehen und die neue Runde gefunden", err)
    for folder in ("client", "base"):
        w = World(NOON, listed=True)
        w.login(getattr(w, folder), body=mg(0, 0))
        w.clock.now += 600
        cap, err = w.go()
        ok(cap and w.did("launch"), "ein fremdes Konto ohne Match Guess beweist keine Pause (" + folder + ")", err)
    w = World(NOON, listed=True)
    w.login(w.base, server=None)
    w.clock.now += 60
    ok(len(w.go() and M.info_packets(NOON - 5, own=True)) >= 1, "im eigenen Lauf zählt das Paket auch, wenn der Login nicht lesbar ist")

    # Sperre: andere Skripte lassen LDPlayer in Ruhe, solange sie frisch ist (30 Minuten)
    w = World(NOON, boot=400, says=None)
    M.LOCK, seen = w.base / "auto.lock", []
    M.LOCK.write_text("1")
    real, tick = os.utime, lambda f, *a: seen.append(w.clock.now) if str(f).endswith("auto.lock") else real(f, *a)
    os.utime = tick
    try:
        w.go()
    finally:
        os.utime = real
    gaps = [b - a for a, b in zip([NOON] + seen, seen + [w.clock.now])]
    ok(max(gaps) < 300 and w.clock.now - NOON > 800, "auch ein sehr langsamer Lauf hält seine Sperre frisch", (max(gaps), w.clock.now - NOON))
    M.publish, publish = (lambda cap, dry: None), M.publish
    M.capture, capture = (lambda: M.LOCK.write_text("4711")), M.capture
    M.time, M.LOCK = real_time, w.base / "auto.lock"
    M.LOCK.unlink()
    M.main()
    ok(M.LOCK.read_text() == "4711", "die Sperre eines anderen Laufs bleibt liegen")
    try:
        M.main()
        ok(False, "eine frische Sperre hält den nächsten Lauf auf")
    except SystemExit as e:
        ok("anderer Lauf" in str(e), "eine frische Sperre hält den nächsten Lauf auf", e)
    M.LOCK.unlink()
    M.capture = lambda: None
    M.main()
    ok(not M.LOCK.exists(), "die eigene ist danach weg")
    M.publish, M.capture = publish, capture

    # Stelle in der Tagesdatei: dieselben Zeilen wie beim Lesen der ganzen Datei
    rnd, f, same = random.Random(7), TMP / "tag.jsonl", True
    for size in (0, 1, 5, 400, 4000):
        t, rows = 1000.0, []
        for i in range(size):
            t += rnd.choice((0, 0.001, 0.4, 30))
            rows.append('{"t": %s, "d": "G", "mid": %d, "body": "%s"}\n' % (round(t, 3), i, "x" * rnd.choice((10, 90, 700, 9000))))
        for end in ("\n", "\r\n"):  # so schreibt der Mitschnitt unter Linux und unter Windows
            f.write_bytes(("".join(rows) + ('{"t": 99' if size % 2 else "")).replace("\n", end).encode())
            for since in [0, 1000.0, t, t + 1] + [rnd.uniform(1000, t + 1) for _ in range(40)]:
                want = [r for r in rows if json.loads(r)["t"] >= since]
                got = [x.replace("\r\n", "\n") for x in M.lines_since(f, since)]
                got = [x for x in got if x.endswith("}\n") and json.loads(x)["t"] >= since]
                same = same and got == want
    ok(same, "die Suche in der Tagesdatei findet dieselben Zeilen wie das Lesen der ganzen Datei")
    f.write_text("".join('{"t": %d, "d": "G", "mid": 1, "body": "%s"}\n' % (i, "x" * 900) for i in range(20000)), encoding="utf-8")
    ok(sum(1 for _ in M.lines_since(f, 19990)) < 200, "ohne die 18 MB davor zu lesen")
    M.time = Clock(0)
    sum(1 for _ in M.lines_since(f, 0))
    ok(3 < M.time.now < 4, "liest er doch viel, dann mit höchstens 5 MB je Sekunde", M.time.now)

    # Hochladen: echter Klon, echtes Gegenstück
    M.time, M.run = real_time, RUN
    far, near, other = TMP / "fern.git", TMP / "klon", TMP / "anderer"
    git = lambda *a: subprocess.run(["git", "-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", *map(str, a)],
                                    check=True, capture_output=True, text=True).stdout.strip()
    git("init", "-q", "--bare", "-b", "main", far)
    git("clone", "-q", far, other)
    (other / "a.txt").write_text("1")
    git("-C", other, "add", "."); git("-C", other, "commit", "-q", "-m", "erster"); git("-C", other, "push", "-q", "origin", "HEAD:main")
    M.CFG.update(repo=str(near), remote=str(far))
    os.environ.update(GIT_CONFIG_COUNT="1", GIT_CONFIG_KEY_0="commit.gpgsign", GIT_CONFIG_VALUE_0="false")
    cap = {"term": 7, "captured": "2027-03-03T06:43:00Z", "records": [{"day": 0}]}
    M.LOG = TMP / "auto.log"
    M.publish(cap, False)
    ok("term7.json" in git("-C", far, "ls-tree", "-r", "--name-only", "main"), "ein neuer Stand wird hochgeladen")
    head = git("-C", far, "rev-parse", "main")
    M.publish(dict(cap, captured="2027-03-03T12:10:00Z"), False)
    ok(git("-C", far, "rev-parse", "main") == head, "ein gleicher Stand nicht noch einmal")
    git("-C", other, "pull", "-q", "origin", "main")
    (other / "a.txt").write_text("2")
    git("-C", other, "commit", "-qam", "neues Skript"); git("-C", other, "push", "-q", "origin", "HEAD:main")
    M.publish(None, False)
    ok((near / "a.txt").read_text() == "2" and git("-C", far, "rev-parse", "main") == git("-C", other, "rev-parse", "HEAD"),
       "ohne Runde wird nichts hochgeladen, der Klon ist trotzdem auf dem neuesten Stand")
finally:
    shutil.rmtree(TMP, onerror=lambda f, p, e: (os.chmod(p, 0o700), f(p)))   # git legt schreibgeschützte Dateien an
print(f"\n{bad} FEHLER" if bad else "\nalles ok")
sys.exit(1 if bad else 0)
