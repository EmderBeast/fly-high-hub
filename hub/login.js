// Fly High Hub – der Konto-Knopf oben rechts (24.12.2026). Fenster, Anmeldung und Abgleich stehen in hub/account.js, und das ist groß.
// Wer nicht angemeldet ist, lädt es darum erst, wenn er es braucht (Knopf, #account). War auf diesem Gerät schon jemand angemeldet, kommt es
// sofort, ebenso in der Android-App: Sie gibt ihm Spielkonten. hub/account.js übernimmt dann den Knopf und ersetzt window.HFHAccount durch das ganze.
(function () {
  "use strict";
  const FILES = ["hub/android-sync.js", "hub/account.js"];   // zugleich geholt, ausgeführt der Reihe nach
  const TX = {
    de: ["Mit Discord anmelden", "Dein Konto", "Das lädt gerade nicht. Prüf deine Verbindung und versuch es gleich noch einmal.", "Freiwillig: dann sind deine Karten und Teams auf jedem Gerät da."],
    en: ["Log in with Discord", "Your account", "This can't load right now. Check your connection and try again in a moment.", "Optional: your cards and teams are then there on every device."]
  };
  const T = () => TX[window.hfhHubLang && window.hfhHubLang() === "de" ? "de" : "en"];
  const read = (store, k) => { try { return window[store].getItem(k) || ""; } catch (e) { return ""; } };
  const known = () => ["hfh:acct:2", "hfh:acct"].some(k => /"uid":"[^"]/.test(read("localStorage", k)));   // auch nach dem Abmelden: Das Gerät hat noch Daten aus dem Konto
  const caps = [];   // Mitschnitte aus der Android-App, die auf hub/android-sync.js warten
  const need = () => known() || caps.length || /FlyHighHubApp\//.test(navigator.userAgent) || !!read("sessionStorage", "hfh:acct:android:pending");
  let on = null, missed = false, loading = null;   // on wie dort: null = noch keine Antwort, false = kein Dienst. missed: Es hat nicht geklappt, später noch einmal

  const add = src => new Promise(done => { const s = document.createElement("script"); s.src = src; s.async = false; s.onload = done; s.onerror = () => { s.remove(); done(); }; document.head.append(s); });
  function load() {
    return loading = loading || Promise.all(FILES.map(add)).then(() => {
      const full = window.HFHAccount; if (full === self) { loading = null; throw new Error("hub/account.js"); }
      for (const c of caps.splice(0)) full.android.offer(c);
      return full;
    });
  }
  async function start() {
    missed = false;
    try {
      if (need()) return void await load();
      const r = await fetch("/api/acct/me", { credentials: "same-origin", cache: "no-store" });
      if (r.status >= 500) throw new Error("http_" + r.status);
      const me = r.ok && (r.headers.get("content-type") || "").includes("application/json") ? await r.json() : null;
      on = !!(me && me.on); self.me = me; setTimeout(() => { self.me = null; }, 10000);
      if (me && me.user) await load();
    } catch (e) { missed = true; on = false; }
    paint();
  }
  const again = () => { if (missed && window.HFHAccount === self && document.visibilityState === "visible") start(); };

  const btn = document.createElement("button"); btn.type = "button"; btn.id = "acctBtn"; btn.className = "ibtn acctbtn login"; btn.hidden = true;
  btn.onclick = () => self.open(); btn.addEventListener("pointerenter", () => load().catch(() => {}));   // gleich da, wenn der Klick kommt
  function paint() {
    if (window.HFHAccount !== self) return;
    const top = document.getElementById("top"), name = T()[known() || self.me && self.me.user ? 1 : 0]; if (top && !btn.isConnected) top.append(btn);
    // Ohne Dienst (on = false) steht der Knopf nur auf der zweiten Adresse, dort nennt das Fenster die richtige
    btn.hidden = !missed && !on && (on === null || !/\.workers\.dev$/.test(location.hostname));
    btn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c1.2-3.6 4-5.4 7.5-5.4s6.3 1.8 7.5 5.4"/></svg><span class="lg">${name}</span>`;
    btn.title = name; btn.setAttribute("aria-label", name); dispatchEvent(new Event("hfh:acct"));
  }
  // Die Karte in der Übersicht „Ich“ (hub/shell.js), auch für hub/account.js. "" = hier gibt es keine Konten (Vorschau, offline)
  const tile = (name, text, pic) => `<div class="cards rows ichk" aria-live="off"><button type="button" class="card" data-acct><span class="ch"><i class="cico" aria-hidden="true">${pic || "👤"}</i><b>${name}</b></span><span class="cd">${text}</span><s aria-hidden="true">→</s></button></div>`;
  function say(text) {
    let d = document.getElementById("acctToast"); if (!d) { d = document.createElement("div"); d.id = "acctToast"; d.setAttribute("role", "status"); document.body.append(d); }
    d.textContent = text; d.classList.add("on"); clearTimeout(say.t); say.t = setTimeout(() => d.classList.remove("on"), 6000);
  }
  async function go(f) {
    let full; btn.setAttribute("aria-busy", "true");
    try { full = await load(); } catch (e) { say(T()[2]); } finally { btn.removeAttribute("aria-busy"); }
    if (full) f(full);
  }

  const was = known();
  const self = window.HFHAccount = {
    ready: Promise.resolve(), me: null, user: null, get on() { return on; }, tile, card: () => on ? tile(T()[0], T()[3]) : "", close() {}, open: msg => go(a => a.open(msg)), sync: () => go(a => a.sync()),
    checkHash() { const h = location.hash; if (!/^#account/.test(h)) return false; go(a => a.checkHash(h)); return true; },
    android: { offer(c) { caps.push(c); start(); }, profileKey: () => null },
    heard: [], hear(app, e) {   // je App und Schlüssel höchstens zwei Einträge: von wo bis wo, und nach einem eigenen Speichern der App noch einmal
      const L = self.heard.filter(z => z[0] === app && z[1].key === e.key), z = L.pop();
      if (z && (L.length || z[1].newValue === e.oldValue)) z[1].newValue = e.newValue; else self.heard.push([app, { key: e.key, oldValue: e.oldValue, newValue: e.newValue }]);
    }
  };
  // Die Apps sind oft vor hub/account.js offen. Was andere Fenster inzwischen speichern, muss es trotzdem erfahren (dort foreign)
  document.addEventListener("load", e => {
    const f = e.target, app = /^panel-(\w+)$/.exec(f && f.id || ""); if (!app || window.HFHAccount !== self) return;
    self.heard = self.heard.filter(z => z[0] !== app[1]); try { f.contentWindow.addEventListener("storage", x => self.hear(app[1], x)); } catch (x) {}
  }, true);
  // In einem anderen Tab hat sich jemand angemeldet: dann hier auch. Sonst speichern die Apps hier ihren alten Stand über den aus dem Konto.
  // Ein Mitschnitt, der noch wartet, gehört dann vielleicht jemand anderem. Bleibt es dasselbe Konto (jeder Abgleich speichert den Schlüssel neu), wartet er weiter
  const uid = s => (/"uid":"([^"]+)/.exec(s || "") || [])[1];
  addEventListener("storage", e => {
    if (e.key !== "hfh:acct" || window.HFHAccount !== self || !known()) return;
    if (uid(e.oldValue) !== uid(e.newValue)) caps.length = 0;
    self.me = null; start();
  });
  const started = start();
  // Die Hülle wartet nur, wenn das Gerät schon angemeldet war (höchstens 2,5 s), sonst geht es sofort weiter
  if (was) self.ready = Promise.race([started.then(() => window.HFHAccount === self ? 0 : window.HFHAccount.ready), new Promise(r => setTimeout(r, 2500))]);

  let lang = T(), n = 0;
  const tick = setInterval(() => { if (window.HFHAccount !== self) return clearInterval(tick); if (T() !== lang) { lang = T(); paint(); } if (++n % 90 === 0) again(); }, 1000);
  addEventListener("online", again); document.addEventListener("visibilitychange", again);
})();
