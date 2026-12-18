"""Match Guess täglich automatisch mitschneiden (Emders PC, Windows-Aufgabe; 15.12.2026).

Ablauf (dauert ~2-4 Min., nichts wird verbraucht oder verändert):
 0. Hat in den letzten 2,5 h (nach 06:00 UTC) schon jemand eingeloggt, z. B. Emder über den Launcher-Relay, der
    auch mitschneidet, wird dieses Paket genommen und nichts gestartet.
 1. Abbruch, wenn das Spiel in der Instanz gerade offen ist (jemand spielt dort).
 2. LDPlayer-Instanz (Standard: Name enthält "wcygarch", NIE Emder) starten, falls aus.
 3. Eigener Relay auf Port 10124 mit RELAY_PASSIVE=1: reicht jedes Paket byte-gleich durch und sendet nichts
    Eigenes (kein Timer, keine KI, kein Inject, kein Minigame-Boost). Läuft neben einem offenen Launcher-Relay (10104).
 4. Im Emulator Umleitung Spielport 10104 -> 127.0.0.1:10124 (iptables + adb reverse) setzen, Spiel starten.
    Vorhandene Umleitungen/Proxy der Instanz werden gemerkt und danach wiederhergestellt.
 5. Bis zum Login-Paket MatchGuessInfoS2C (0x4901) alle 8 s in die Bildmitte tippen ("Tippen zum Starten").
    Das Paket kommt im Login-Schwall mit, Match Guess muss nicht geöffnet werden.
 6. Spiel schließen, Umleitung zurück, Relay beenden, Instanz wieder aus (wenn wir sie gestartet haben).
 7. Paket auslesen -> tools/matchguess/capture/term<N>.json im Hub-Repo, commit + push. Die GitHub Action
    "Match Guess auto" rechnet die Prognose und baut Wiki + Discord-Beitrag.

Einstellungen: mg_auto.json neben diesem Skript (siehe DEFAULTS). Log: <base>/captures/matchguess/auto.log
Aufruf: python mg_auto.py            (normal)
        python mg_auto.py --dry      (nur mitschneiden und Datei schreiben, nicht pushen)
"""
import base64, datetime as dt, glob, json, os, socket, subprocess, sys, time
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
    "also_captures": [r"D:\HFH\HFH-FlyHigh"],     # weitere Launcher-Ordner, deren Relay-Mitschnitte mitzählen
}
CFG = dict(DEFAULTS, **(json.loads((HERE / "mg_auto.json").read_text(encoding="utf-8")) if (HERE / "mg_auto.json").exists() else {}))
BASE, LD = Path(CFG["base"]), Path(CFG["ldplayer"])
ADB, CONSOLE = str(LD / "adb.exe"), str(LD / "ldconsole.exe")
PKG, ACT = "com.garena.game.haikyu", "com.garena.game.haikyu/.icon_2_Activity"
PORT = 10104            # Spielport im Emulator
OWN = 10124             # eigener Relay-Port: läuft parallel zum Launcher-Relay auf 10104 (15.12.)
RULE = f"OUTPUT -p tcp --dport {PORT} -j DNAT --to-destination 127.0.0.1:{OWN}"
INFO, COMMON = (73 << 8) + 1, (73 << 8) + 5
LOG = BASE / "captures" / "matchguess" / "auto.log"
LOCK = BASE / "captures" / "matchguess" / "auto.lock"   # existiert, solange ein Lauf die Instanz benutzt (andere Skripte warten)
NOWIN = getattr(subprocess, "CREATE_NO_WINDOW", 0)


def log(msg):
    line = f"{time.strftime('%Y-%m-%d %H:%M:%S')} {msg}"
    print(line, flush=True)
    LOG.parent.mkdir(parents=True, exist_ok=True)
    with open(LOG, "a", encoding="utf-8") as f:
        f.write(line + "\n")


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


class Emu:
    def __init__(self):
        ok, out = run([CONSOLE, "list2"])
        rows = [l.split(",") for l in out.splitlines() if l[:1].isdigit()]
        want = CFG["instance"].lower()
        hits = [r for r in rows if want in r[1].lower() and not any(f in r[1].lower() for f in CFG["forbidden"])]
        if len(hits) != 1:
            raise SystemExit(f"Instanz '{CFG['instance']}' nicht eindeutig gefunden: {[r[1] for r in rows]}")
        self.index, self.name = int(hits[0][0]), hits[0][1]
        self.serial = f"emulator-{5554 + 2 * self.index}"
        self.started = False

    def running(self):
        return run([CONSOLE, "isrunning", "--index", str(self.index)])[1].strip() == "running"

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
        end = time.time() + 240
        while time.time() < end:
            ok, out = self.adb("shell", "getprop", "sys.boot_completed", timeout=10)
            if ok and out.strip() == "1":
                return
            run([ADB, "connect", f"127.0.0.1:{5555 + 2 * self.index}"], timeout=10)
            time.sleep(4)
        raise SystemExit("Instanz antwortet nicht über adb")

    def game_running(self):
        ok, out = self.adb("shell", "pidof", PKG)
        return ok and out.strip() != ""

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


def info_packets(since):
    """Alle 0x4901/0x4905 aus den heutigen Relay-Mitschnitten nach `since`."""
    out = []
    files = []
    for b in [BASE] + [Path(x) for x in CFG["also_captures"]]:
        files += sorted(glob.glob(str(b / "captures" / "garena_relay" / "*.jsonl")))[-2:]
    for f in files:
        with open(f, encoding="utf-8") as fh:
            for ln in fh:
                if '"mid": 18689' not in ln and '"mid": 18693' not in ln:
                    continue
                r = json.loads(ln)
                if r.get("d") == "G" and r["t"] >= since and r["mid"] in (INFO, COMMON):
                    out.append(r)
    return out


def decode(r):
    sys.path.insert(0, str(BASE / "server" / "proto_gen"))
    import haikyuu_pb2 as P
    b = base64.b64decode(r["body"])[1:]
    m = P.MatchGuessInfoS2C.FromString(b) if r["mid"] == INFO else P.MatchGuessCommonInfoS2C.FromString(b)
    com = m.common if r["mid"] == INFO else m.common_data

    def team(t):
        return {"school": t.school_id, "stage": t.stage_id, "buff": t.team_buff, "support": t.support_num, "score": t.score,
                "players": [{"card": p.info.conf_id - 50000, "mood_id": p.mood.mood_id, "mood_val": p.mood.value}
                            for p in t.team_info.pvp_formation.players if p.info.conf_id > 50000]}
    recs = [{"day": rec.day, "team1": team(rec.team1), "team2": team(rec.team2)} for rec in com.record]
    return {"term": com.term, "captured": dt.datetime.fromtimestamp(r["t"], dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "records": sorted(recs, key=lambda x: x["day"])}


def fresh_capture(max_age_h=2.5):
    """Hat schon jemand heute eingeloggt (z. B. Emder über den Launcher-Relay, der auch mitschneidet)? Dann reicht
    dieses Paket, wenn es jünger als max_age_h ist und nach 06:00 UTC kam (dann ist der heutige Tag drin)."""
    now = time.time()
    t6 = dt.datetime.now(dt.timezone.utc).replace(hour=6, minute=0, second=0, microsecond=0).timestamp()
    got = info_packets(max(now - max_age_h * 3600, t6))
    return got


def capture():
    got = fresh_capture()
    if got:
        log("Frisches Match-Guess-Paket aus einem anderen Login gefunden - kein eigener Login nötig")
        return pick(got)
    if port_in_use(OWN):
        raise SystemExit(f"Port {OWN} ist belegt (läuft schon ein Match-Guess-Lauf?)")
    if "RELAY_PASSIVE" not in (BASE / "server" / "garena_relay.py").read_text(encoding="utf-8"):
        raise SystemExit("garena_relay.py kennt RELAY_PASSIVE nicht - ohne sicheren Passiv-Modus kein Lauf")
    emu = Emu()
    if any(f in emu.name.lower() for f in CFG["forbidden"]):
        raise SystemExit("verbotene Instanz")
    emu.boot()
    if emu.game_running() and not emu.started:
        raise SystemExit(f"Spiel läuft gerade in {emu.name} - nicht stören, später nochmal")
    relay, got = None, []
    try:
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
        emu.redirect(True)
        start = time.time()
        emu.adb("shell", "am", "force-stop", PKG)
        time.sleep(1)
        emu.adb("shell", "am", "start", "-n", ACT)
        log(f"Spiel gestartet in {emu.name} ({emu.serial}), Relay passiv")
        restarts = 0
        while time.time() - start < CFG["login_timeout"] + restarts * 240:
            time.sleep(8)
            got = info_packets(start - 5)
            if got:
                time.sleep(6)   # CommonInfo kann direkt danach kommen
                got = info_packets(start - 5)
                break
            if emu.anr() and restarts < 2:
                # hängendes Spiel neu starten statt in den ANR-Dialog zu tippen (zählt nicht gegen das Timeout)
                restarts += 1
                emu.screenshot(LOG.with_name(f"auto-anr{restarts}.png"))
                log(f"Spiel reagiert nicht - Neustart {restarts}/2")
                emu.adb("shell", "am", "force-stop", PKG)
                time.sleep(2)
                emu.adb("shell", "am", "start", "-n", ACT)
                continue
            emu.tap_center()
        if not got:
            emu.screenshot(LOG.with_name("auto-timeout.png"))
            log("Kein Match-Guess-Paket bis zum Timeout (Bild: auto-timeout.png)")
    finally:
        try:
            emu.adb("shell", "am", "force-stop", PKG)
            emu.redirect(False)
        except SystemExit:
            pass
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
    return pick(got)


def pick(got):
    caps = [decode(r) for r in got]
    best = max(caps, key=lambda c: (len(c["records"]), c["captured"]))
    log(f"Runde {best['term']}: {len(best['records'])} Tage, " + " | ".join(
        f"T{r['day']} {r['team1']['school']}-{r['team2']['school']} {r['team1']['score']}:{r['team2']['score']}" for r in best["records"]))
    return best


def publish(cap, dry):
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


if __name__ == "__main__":
    try:
        LOCK.parent.mkdir(parents=True, exist_ok=True)
        if LOCK.exists() and time.time() - LOCK.stat().st_mtime < 1800:
            raise SystemExit("Ein anderer Lauf ist aktiv (auto.lock)")
        LOCK.write_text(str(os.getpid()), encoding="utf-8")
        try:
            cap = capture()
        finally:
            LOCK.unlink(missing_ok=True)
        publish(cap, "--dry" in sys.argv)
    except SystemExit as e:
        if e.code not in (None, 0):
            log(f"Abbruch: {e.code}")
        raise
    except Exception as e:
        log(f"Fehler: {e!r}")
        raise
