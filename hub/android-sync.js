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
    const setting = () => id() && localStorage.getItem(key());
    const enabled = () => setting() === "on";
    let item = null, sending = false, error = "";
    try { item = JSON.parse(sessionStorage.getItem(pending)); } catch {}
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
        localStorage.setItem(k, s);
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
          : tr("Nur lokal gespeichert. Übertragung fehlgeschlagen.", "Saved locally. Upload failed.");
      } finally {
        sending = false; render();
        if (item && item !== current) send();
      }
    }
    function offer(source) {
      const data = inventory(source);
      if (!data) return;
      ready.then(() => {
        if (setting() === "off") return;
        error = "";
        remember({owner:id(), data});
        if (enabled()) send();
        else open();
      });
    }
    function reset(removeDevice = false) {
      if (removeDevice && id()) {
        localStorage.removeItem(key());
        localStorage.removeItem(key() + ":slot");
      }
      remember(null); error = "";
    }
    function action(a) {
      if (a === "android-off") {
        if (id()) localStorage.setItem(key(), "off");
        reset(); render();
      } else if (a === "android-on" && id() && (!item?.owner || item.owner === id())) {
        localStorage.setItem(key(), "on");
        if (item) { remember({...item, owner:id()}); send(); }
        render();
      } else if (a === "android-retry") send();
    }
    function html() {
      if (!item && !setting()) return "";
      const button = (key, text) => '<button type="button" class="ibtn" data-a="android-' + key + '">' + text + '</button>';
      let note, buttons = "";
      if (!id()) {
        note = tr("Dein Mitschnitt ist lokal verfügbar. Melde dich an, um ihn im Hub zu sichern.", "Your capture is available locally. Sign in to save it to the Hub.");
      } else if (sending) {
        note = tr("Wird im Hub gespeichert …", "Saving to the Hub…");
      } else if (item && (!item.owner || !enabled())) {
        note = tr("Diesen und künftige Mitschnitte auf diesem Gerät im angezeigten Hub-Konto speichern? Dazu gehören deine Spieler-ID, Spieler, Teams, Ausrüstung und Ressourcen. Der normale Kontoabgleich läuft bei beiden Optionen weiter.", "Save this and future captures from this device to the Hub account shown here? This includes your player ID, players, teams, equipment and resources. Regular account sync continues either way.");
        buttons = button("on", tr("Automatisch sichern", "Save automatically")) + button("off", tr("Ohne Archiv", "Skip archive"));
      } else if (enabled()) {
        note = error || tr("Automatische Sicherung auf diesem Gerät aktiv.", "Automatic saving is on for this device.");
        buttons = (item ? button("retry", tr("Erneut versuchen", "Retry")) : "") + button("off", tr("Ausschalten", "Turn off"));
      } else {
        note = tr("Neue Mitschnitte werden nicht im Archiv gespeichert.", "New captures will not be archived.");
        buttons = button("on", tr("Künftig automatisch sichern", "Auto-save future captures"));
      }
      return '<div class="pnext has"><b>' + tr("Android-Mitschnitte", "Android captures") + '</b><span role="status">' + note + '</span><span class="pbtns">' + buttons + '</span></div>';
    }
    ready.then(() => {
      if (!item) return;
      // A failed session lookup is not evidence that the account changed.
      if (item.owner && !id()) return;
      if (item.owner && (item.owner !== id() || setting() === "off")) return reset();
      if (item.owner && enabled()) send();
      else open();
    });
    window.addEventListener("storage", e => {
      if (e.key === key() && !enabled()) { reset(); render(); }
    });
    window.addEventListener("online", send);
    function profileKey(source) {
      const data = inventory(source);
      if (!data || !id()) return null;
      return data.region + ":" + (data.game_uid || slot());
    }
    return {offer, html, action, reset, profileKey};
  };
})();
