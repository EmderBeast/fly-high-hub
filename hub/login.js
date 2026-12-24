// Fly High Hub – der Konto-Knopf oben rechts (24.12.2026). Fenster, Anmeldung und Abgleich stehen in hub/account.js, und das ist groß.
// Wer nicht angemeldet ist, lädt es darum erst, wenn er es braucht (Knopf, #account). War auf diesem Gerät schon jemand angemeldet, kommt es
// sofort, ebenso in der Android-App: Sie gibt ihm Spielkonten. hub/account.js übernimmt dann den Knopf und ersetzt window.HFHAccount durch das ganze.
// Auf Geräten mit Konto merkt sich diese Datei außerdem, welchen Stand jede offene App kennt (follow). Das muss vor der ersten App da sein.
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
    missed = false; if (known()) follow();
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

  // ---------- Was die offenen Apps kennen ----------
  // CC, Peak und Wiki halten ihren Stand im Speicher und schreiben ihn bei jeder Änderung ganz zurück. Hat ihn inzwischen der Abgleich oder ein anderer Tab
  // geändert, wäre das weg. Darum hört der Hub an ihrem localStorage mit: knows = was die App zuletzt gelesen oder geschrieben hat. Schreibt sie über etwas,
  // das sie nicht kennt, steht beides danach in lost, und hub/account.js führt es zusammen (mend).
  const KEYS = { cc: /^hfh-cc-/, peak: /^peak\./, wiki: /^(hfhtools:|hfh-tools-|hfh-pullplan|hfh-packs)/ }, IDS = "hfh:acct:ids";   // IDS: neue Kennungen von Spielkonten, siehe dort
  const PAIR = ["hfh-cc-sim-v1:profiles", "hfh-cc-sim-v1:accounts"];   // das offene Spielkonto und alle anderen, sie gelten nur zusammen
  const SUM = "hfh:acct:sum", apps = {}, lost = [], heard = new WeakSet(), sent = {}, keysOf = k => PAIR.includes(k) ? PAIR : [k]; let writing = null, following = false;
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const set = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} };
  // Prüfsumme über beide Einträge des Simulators: Ein anderer Tab bekommt sie nacheinander und erkennt daran, ob er schon beide hat
  const sum = (from = get) => { let h = 0; for (const k of PAIR) { const v = from(k) || ""; h = Math.imul(h, 31) + v.length | 0; for (let i = 0; i < v.length; i++) h = Math.imul(h, 31) + v.charCodeAt(i) | 0; } return String(h); };
  const stamp = () => set(SUM, sum()), whole = () => { const t = get(SUM); return t === null || t === sum(); };
  // Schreiben zwei Tabs im selben Augenblick, kennt keiner den Stand des anderen: Jeder hat meist seinen eigenen Prozess mit einer Abschrift des Speichers.
  // Der Browser meldet aber zu jedem Schreiben, was dort vorher wirklich stand. was = unser Stand davor, own = danach, L = was er noch nicht gemeldet hat,
  // put = was wir so überschrieben haben. Das kommt nach lost, sobald alles gemeldet ist. Hat danach schon wieder ein anderer geschrieben, merkt es dessen Tab
  function announce(k, v, app) {   // ohne app schreibt der Hub selbst
    const keys = keysOf(k), before = get(k), now = Date.now(); let z = sent[keys[0]]; if (before === v) return;
    if (!z || now - z.t > 60000) { z = sent[keys[0]] = { keys, was: {}, own: {}, put: {}, L: [] }; for (const q of keys) z.was[q] = z.own[q] = get(q); }
    z.L.push([k, v, before, app]); z.own[k] = v; z.t = now;
  }
  // Ein Fenster hört nur, was andere schreiben: der Hub alles von den Apps, und eine von ihnen das vom Hub
  function hear(e, app) {
    const z = e.key && sent[keysOf(e.key)[0]], of = x => x[0] === e.key && !x[3] === !!app, own = x => of(x) && x[1] === e.newValue; if (!z) return;
    let i = z.L.findIndex(x => own(x) && x[2] === e.oldValue); if (i < 0) i = z.L.findIndex(own); if (i < 0) return;   // hin und zurück gewechselt steht derselbe Text zweimal da
    if (e.oldValue !== z.L[i][2]) z.put[e.key] = e.oldValue; z.L = z.L.filter((x, j) => j > i || !of(x));
    if (!z.L.length) setTimeout(() => {
      if (z.L.length || sent[z.keys[0]] !== z) return; delete sent[z.keys[0]]; if (!Object.keys(z.put).length || Object.keys(z.put).some(k => get(k) !== z.own[k])) return;
      for (const k of z.keys) if (!(k in z.put)) { const v = get(k); z.put[k] = v === z.own[k] ? z.was[k] : v; }
      lost.push({ me: apps.cc, keys: z.keys, knew: z.was, own: z.own, put: z.put }); if (self.mend) self.mend();
    }, 100);
  }
  const alive = a => (document.getElementById("panel-" + a.id) || {}).contentWindow === a.w;
  function listen(app, w) {
    const S = w.Storage.prototype, { getItem } = S, re = KEYS[app], mine = (s, k) => s === w.localStorage && re.test(k);
    const knows = new Map(), start = new Map(), me = apps[app] = { id: app, w, knows, ids: {}, log: get(IDS) }, learn = (k, v) => { knows.set(k, v); start.delete(k); };
    heard.add(S); w.addEventListener("storage", e => { if (Object.values(apps).find(alive) === me) hear(e, app); }); for (const k of Object.keys(localStorage)) if (re.test(k)) start.set(k, get(k));   // falls sie schon etwas gelesen hat, bevor hier jemand mithört
    // Ein Wechsel des Spielkontos schreibt beide Einträge mehrmals in einem Zug. Zusammengeführt wird danach, von dem Stand vor dem ersten aus
    const before = k => {
      const keys = PAIR.includes(k) ? PAIR : [k], old = writing && writing.find(z => z.me === me && z.keys[0] === keys[0]); if (old) return old;
      const z = { me, keys, knew: {}, put: {}, sum: get(SUM) }; for (const q of keys) { z.put[q] = get(q); z.knew[q] = (knows.has(q) ? knows : start).get(q) ?? null; }
      if (!writing) { writing = []; Promise.resolve().then(written); } writing.push(z); return z;
    };
    S.getItem = function (k) {
      const v = getItem.apply(this, arguments); if (mine(this, k)) { learn(k, v); if (k === PAIR[1]) { me.ids = {}; me.log = get(IDS); } } return v;
    };
    for (const name of ["setItem", "removeItem"]) { const f = S[name]; S[name] = function (k, v) {
      if (!mine(this, k)) return f.apply(this, arguments);
      const z = before(k), text = name === "setItem" ? String(v) : null; announce(k, text, app); try { f.apply(this, arguments); learn(k, text); } catch (e) { z.full = true; throw e; }
    }; }
  }
  function written() {
    const L = writing; writing = null;
    for (const z of L) {
      const { me, keys, knew, put } = z, own = z.own = {}, pair = keys.length > 1; for (const k of keys) own[k] = me.knows.has(k) ? me.knows.get(k) : knew[k];
      if (z.full && pair) for (const k of keys.concat(keys)) { set(k, put[k]); me.knows.set(k, knew[k]); }   // Speicher voll: Passte nur einer der beiden hinein, stünde ein Spielkonto im anderen
      else if (keys.some(k => put[k] !== knew[k])) {
        const half = pair && z.sum !== null && z.sum !== sum(k => put[k]); if (!half) { lost.push(z); continue; }
        setTimeout(() => { for (const k of keys) if (own[k] === knew[k]) put[k] = get(k); lost.push(z); if (self.mend) self.mend(); }, 100);   // vom anderen Tab ist erst einer der beiden da
      }
    }
    if (L.some(z => z.keys.length > 1)) stamp();
    if (lost.length && self.mend) self.mend();
  }
  // Mithören muss er, bevor die App ihren Stand liest: sobald ihr Rahmen da ist (dessen leeres Fenster behält sie), und nach jedem Neuladen wieder
  function join(f) {
    const app = /^panel-(\w+)$/.exec(f.id || ""); if (!app || !KEYS[app[1]]) return;
    const look = more => {
      try { const w = f.contentWindow; if (!heard.has(w.Storage.prototype)) { listen(app[1], w); w.addEventListener("pagehide", () => look(8)); return; } } catch (e) {}
      if (more) setTimeout(look, (256 >> more) - 1, more - 1);
    };
    look(0); f.addEventListener("load", () => look(0));
  }
  function follow() {
    if (following) return; following = true; addEventListener("storage", e => hear(e)); const main = document.getElementById("main"), open = main.querySelectorAll("iframe"); open.forEach(f => join(f));
    new MutationObserver(L => { for (const m of L) m.addedNodes.forEach(f => join(f)); }).observe(main, { childList: true });
    if (open.length) window.HFHShell.reloadFrames();   // was sie bis jetzt gelesen haben, weiß hier niemand
  }

  const was = known();
  const self = window.HFHAccount = {
    ready: Promise.resolve(), me: null, user: null, get on() { return on; }, tile, card: () => on ? tile(T()[0], T()[3]) : "", close() {}, open: msg => go(a => a.open(msg)), sync: () => go(a => a.sync()),
    checkHash() { const h = location.hash; if (!/^#account/.test(h)) return false; go(a => a.checkHash(h)); return true; },
    android: { offer(c) { caps.push(c); start(); }, profileKey: () => null },
    apps, alive, lost, mend: null, follow, stamp, whole, announce
  };
  // In einem anderen Tab hat sich jemand angemeldet: dann hier auch. Sonst speichern die Apps hier ihren alten Stand über den aus dem Konto.
  // Ein Mitschnitt, der noch wartet, gehört dann vielleicht jemand anderem. Bleibt es dasselbe Konto (jeder Abgleich speichert den Schlüssel neu), wartet er weiter
  const uid = s => (/"uid":"([^"]+)/.exec(s || "") || [])[1];
  addEventListener("storage", e => {
    if (e.key !== "hfh:acct" || window.HFHAccount !== self || !known()) return;
    if (uid(e.oldValue) !== uid(e.newValue)) caps.length = 0;
    self.me = null; start();   // hört ab jetzt auch bei den Apps mit
  });
  const started = start();
  // Die Hülle wartet nur, wenn das Gerät schon angemeldet war (höchstens 2,5 s), sonst geht es sofort weiter
  if (was) self.ready = Promise.race([started.then(() => window.HFHAccount === self ? 0 : window.HFHAccount.ready), new Promise(r => setTimeout(r, 2500))]);

  let lang = T(), n = 0;
  const tick = setInterval(() => { if (window.HFHAccount !== self) return clearInterval(tick); if (T() !== lang) { lang = T(); paint(); } if (++n % 90 === 0) again(); }, 1000);
  addEventListener("online", again); document.addEventListener("visibilitychange", again);
})();
