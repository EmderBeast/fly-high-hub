// Android app handoff. Only a successful local import can offer a new capture.
// Never include the server address, arbitrary messages or downloaded archive entries.
(function () {
  const keys = ["0901","1801","3C01","5501","2501","0407","0801","0F01","0B01","1D01","0408"];
  const prefix = "hfh:acct:android:", pending = prefix + "pending";
  function inventory(source) {
    if (source?.src !== "app" || source.meta || source.hfhcap !== 1 || !source.msgs?.["0901"]) return null;
    const msgs = {};
    for (const k of keys) {
      const data = source.msgs[k] || source.msgs[k.toLowerCase()];
      if (typeof data === "string" && data) msgs[k] = data;
    }
    const uid = source.game_uid;
    if (uid != null && !(typeof uid === "string" || Number.isSafeInteger(uid))) return null;
    return { region: source.region || "gl", game_uid: uid == null ? "" : String(uid), cap: { hfhcap: 1, t: source.t, msgs } };
  }
  window.createAndroidSync = function ({ user, ready, open, render, saved, de }) {
    const tr = (a,b) => de() ? a : b;
    const id = () => user()?.id || "";
    const key = () => prefix + id();
    // The storage can be blocked or full. That must not stop the account window or the logout. What could not be written
    // counts until the page is closed, and the value before it is gone: "on" must not come back after an "off".
    const unwritten = new Map();
    const read = k => { if (unwritten.has(k)) return unwritten.get(k); try { return localStorage.getItem(k); } catch { return null; } };
    const write = (k, v = null) => {
      unwritten.delete(k);
      try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); }
      catch { unwritten.set(k, v); try { localStorage.removeItem(k); } catch {} }
    };
    const setting = () => id() && read(key());
    const enabled = () => setting() === "on";
    let item = null, sending = false, error = "";
    try { item = JSON.parse(sessionStorage.getItem(pending)); } catch {}
    // hub/login.js puts a capture here until this file is loaded. On the same page it comes through offer() as well. After a
    // reload nobody knows who was signed in back then, so it counts as loaded while signed out: that asks first.
    if (item?.source) { const data = item.page !== performance.timeOrigin && inventory(item.source); item = data ? {owner:"", data} : null; }
    function remember(value) {
      item = value;
      try {
        sessionStorage.removeItem(pending);
        if (value) sessionStorage.setItem(pending, JSON.stringify(value));
      } catch {} // Keep the in-memory copy when storage is full.
    }
    function slot() {
      const k = key() + ":slot";
      let s = localStorage.getItem(k);
      if (!s) {
        s = "android-" + Array.from(crypto.getRandomValues(new Uint8Array(6)), x => x.toString(16).padStart(2,"0")).join("");
        localStorage.setItem(k, s);   // no room: throws, or every page would send a new game account
      }
      return s;
    }
    async function send() {
      if (sending || !enabled() || !item || item.owner !== id()) return;
      const current = item;
      sending = true; error = ""; render();
      try {
        const { region, game_uid, cap } = current.data;
        const body = { account: current.owner, consent: true, region, game_uid: game_uid || slot(), cap };
        const res = await fetch("/api/client/konto/mobile", {method:"POST", credentials:"same-origin",
          headers:{"content-type":"application/json"}, body:JSON.stringify(body)});
        if (!res.ok) throw new Error(String(res.status));
        const result = await res.json();
        if (!result.ok || !result.id) throw new Error();
        if (item === current && id() === current.owner) {
          remember(null);
          saved({id:result.id, t:result.t, region, game_uid:body.game_uid, instance:"Android", name:""}, cap.t);
        }
      } catch (e) {
        if (item === current) error = ["401","403"].includes(e.message)
          ? tr("Bitte erneut anmelden.", "Please sign in again.")
          : tr("Auf diesem Gerät ist alles da. Das Sichern im Hub-Konto hat nicht geklappt.", "Everything is here on this device. Saving it to your Hub account did not work.");
      } finally {
        sending = false; render();
        if (item && item !== current) send();
      }
    }
    // The Hub account this device saves to by itself. The note stays when the session runs out, not after a logout. Whoever
    // turned saving on before this note existed (21.12.2026 at the earliest) gets it with the next visit: a session lasts 180 days.
    const saver = prefix + "on", paused = () => !id() && read(saver) || "";
    function noted() { if (id()) write(saver, enabled() ? id() : null); }
    // The app hands an account over after every login in the game. The window comes by itself at most once in 30 days per Hub
    // account (or guest), once a week when saving has stopped; in between the line only stands in the account window. It counts
    // as asked when the player has closed it or it stood on a visible page for three seconds: the app may hand over while the
    // Hub is in the background. With saving on, only what was loaded while nobody was signed in gets here: asked once for each,
    // or it would silently not be saved.
    let unwatch = () => {};
    function ask() {
      const off = paused(), k = prefix + (id() || off) + ":asked";
      // The Hub did not answer when this page was opened (account.js asks for the session only then): nobody can sign in or
      // save until the page is opened again, so there is nothing to ask now. The account window says it.
      if (window.HFHAccount?.on === false) return render();
      if (enabled() ? item.asked === id() : Math.abs(Date.now() - read(k)) < (off ? 7 : 30) * 864e5) return render();
      unwatch(); open();
      const which = item, who = id(), panel = document.getElementById("acct"), closed = new MutationObserver(look);
      let timer = 0;
      unwatch = () => { clearTimeout(timer); closed.disconnect(); document.removeEventListener("visibilitychange", look); };
      function look() {
        clearTimeout(timer);
        if (!panel.classList.contains("on")) seen();
        else if (document.visibilityState !== "hidden") timer = setTimeout(seen, 3000);
      }
      function seen() {
        unwatch();
        // answered (and on its way to the Hub), the Hub account is gone, or another question took its place (askConflict)
        if (item !== which || id() !== who || panel.querySelector("[data-c]")) return;
        if (enabled()) remember({...item, asked:who}); else write(k, String(Date.now()));
      }
      closed.observe(panel, {attributes:true, attributeFilter:["class"]});
      document.addEventListener("visibilitychange", look);
      look();
    }
    function offer(source) {
      const data = inventory(source);
      if (!data) return;
      ready.then(() => {
        if (setting() === "off") return;
        error = "";
        remember({owner:id(), data});
        if (enabled()) send();
        else ask();
      });
    }
    function reset() { remember(null); error = ""; }
    // logged out on purpose, or (removeDevice) the Hub account was deleted
    function leave(removeDevice = false) {
      if (removeDevice && id()) for (const k of ["", ":slot", ":asked"]) write(key() + k);
      write(saver); reset();
    }
    function action(a) {
      if (a === "android-off") {
        const who = id() || paused();
        if (who) write(prefix + who, "off");
        write(key() + ":asked", String(Date.now()));   // asked and answered, also for a guest
        write(saver); reset(); render();
      } else if (a === "android-on" && id() && (!item?.owner || item.owner === id())) {
        write(key(), "on"); write(key() + ":asked");
        noted();
        if (item) { remember({...item, owner:id()}); send(); }
        render();
      } else if (a === "android-skip") { reset(); render(); }
      else if (a === "android-retry") send();
    }
    function html() {
      if (!item && !setting() && !paused() && !read(key() + ":asked")) return "";
      const button = (key, text) => '<button type="button" class="ibtn" data-a="android-' + key + '">' + text + '</button>';
      let note, buttons = "";
      if (!id()) {
        note = paused()
          ? tr("Es ist auf diesem Gerät geladen. In deinem Hub-Konto wird es gerade nicht gesichert: Du bist nicht angemeldet, oder der Hub antwortet nicht.", "It is loaded on this device. It is not being saved to your Hub account right now: you are signed out, or the Hub does not answer.")
          : tr("Es ist auf diesem Gerät geladen, auch ohne Anmeldung.", "It is loaded on this device, no login needed.");
        if (paused()) buttons = button("off", tr("Ausschalten", "Turn off"));
      } else if (sending) {
        note = tr("Wird im Hub gespeichert …", "Saving to the Hub…");
      } else if (item && !item.owner && enabled()) {
        note = tr("Dieser Stand wurde geladen, als du nicht angemeldet warst. Soll er auch in dein Hub-Konto? Was du ab jetzt lädst, wird automatisch gesichert.", "This version was loaded while you were not signed in. Save it to your Hub account, too? What you load from now on is saved automatically.");
        buttons = button("on", tr("Auch sichern", "Save it, too")) + button("skip", tr("Diesen Stand nicht", "Not this version"));
      } else if (item && (!item.owner || !enabled())) {
        note = tr("Soll der Hub es ab jetzt von diesem Gerät auch in deinem Hub-Konto sichern? Dann kannst du die letzten zehn Stände am PC öffnen. Dazu gehören deine Spieler-ID, Spieler, Teams, Ausrüstung und Ressourcen. Der normale Kontoabgleich läuft so oder so weiter.", "Save it from this device to your Hub account from now on? Then you can open the last ten versions on your PC. This includes your player ID, players, teams, equipment and resources. Regular account sync continues either way.");
        buttons = button("on", tr("Automatisch sichern", "Save automatically")) + button("off", tr("Nicht sichern", "Do not save"));
      } else if (enabled()) {
        note = error || tr("Wird von diesem Gerät automatisch in deinem Hub-Konto gesichert.", "Saved to your Hub account automatically from this device.");
        buttons = (item ? button("retry", tr("Erneut versuchen", "Retry")) : "") + button("off", tr("Ausschalten", "Turn off"));
      } else {
        note = tr("Wird nicht automatisch in deinem Hub-Konto gesichert.", "Not saved to your Hub account automatically.");
        buttons = button("on", tr("Künftig automatisch sichern", "Auto-save future captures"));
      }
      return '<div class="pnext has"><b>' + tr("Dein Spielkonto aus der App", "Your game account from the app") + '</b><span role="status">' + note + '</span><span class="pbtns">' + buttons + '</span></div>';
    }
    ready.then(() => {
      noted();
      if (!item) return;
      // A failed session lookup is not evidence that the account changed.
      if (item.owner && !id()) return;
      if (id() && setting() === "off" || item.owner && item.owner !== id()) return reset();
      if (item.owner && enabled()) send();
      else ask();
    });
    window.addEventListener("storage", e => {
      unwritten.delete(e.key);
      if (e.key === key() && !enabled()) { reset(); render(); }
    });
    window.addEventListener("online", send);
    function profileKey(source) {
      const data = inventory(source);
      if (!data || !id()) return null;
      return data.region + ":" + (data.game_uid || slot());
    }
    return {offer, html, action, reset: leave, profileKey};
  };
})();
