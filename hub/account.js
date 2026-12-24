// Fly High Hub – Konten (13.12.2026): Login per Discord und Daten auf allen Geräten gleich.
// Server: functions/api/acct/[[path]].js. Ohne Login läuft alles wie bisher nur im Browser (localStorage).
//
// So funktioniert der Abgleich:
// - Alle Hub-Daten im localStorage (Schlüssel hfh…, peak.…, pk-pts-…) laufen mit, außer Übergaben/Gerätezuständen (EXCL).
// - "hfh:acct" merkt sich je Gerät: Konto-ID, letzten Server-Stand (rev) und einen Prüfwert je Schlüssel.
//   Geändert ist, was nicht mehr zum Prüfwert passt → wird hochgeladen. Vom Server kommt, was hier unverändert ist.
//   Haben beide Seiten denselben Schlüssel geändert, gewinnt die letzte Änderung (dieses Gerät lädt sie dann hoch).
// - Erster Login auf einem Gerät: Konto und Gerät werden zusammengeführt. Nur auf einer Seite → übernehmen.
//   Listen wie Meine Karten oder Codes werden vereinigt. Einstellungen (Sprache, Anpassen …) nimmt das Konto.
//   Echte Konflikte (z. B. andere CC-Teams): Nutzer wählt Konto oder Gerät; der Stand des Geräts wird vorher
//   immer als Sicherung im Konto abgelegt (bei Wahl "Gerät" zusätzlich der Konto-Stand), nichts geht verloren.
// - Die Hülle (hub/shell.js) wartet beim Start kurz auf den ersten Abgleich (nur wenn das Gerät angemeldet war),
//   damit die Apps gleich mit den Konto-Daten öffnen. Kommen später Daten von einem anderen Gerät, lädt die Hülle
//   die Apps neu (Event "hfh:acct-applied").
(function () {
  "use strict";
  const API = "/api/acct/", META = "hfh:acct", MAIN_SITE = "https://fly-high-hub.pages.dev/";
  const MAX_VALUE = 1000000, CHUNK_ITEMS = 200, CHUNK_CHARS = 4000000;
  const EXCL = [/^hfh:acct/, /^hfh:scan:handoff$/, /^hfh:konto:cap/, /^hfh3in1:/, /^hfhchat:/];
  const tracked = k => /^(hfh|peak\.|pk-pts-)/.test(k) && !EXCL.some(r => r.test(k));
  // Einstellungen: beim ersten Login gewinnt still das Konto (Stand des Geräts steht trotzdem in der Sicherung)
  const SOFT = /^(hfh:lang|hfhtools:lang|hfhcc:lang|peak\.lang|hfh:pro|hfh:ui|hfh:vidVoice|hfh:evPred|hfhwiki:|hfhtools:navzu|hfh:guide-off:|hfh-cc-mm|hfh-teamshot-opts|hfh-cc-sim-v1:(tutSeen|tutOff|newsSeen|adv|runs|runs100|invSort|invTab|planTab|potView)$|peak\.(adv|tab|compact|runs|invSort|invTab)$)/;
  // Listen, die sich gefahrlos vereinigen lassen (a = Konto, b = Gerät)
  const P = s => { try { return JSON.parse(s); } catch (e) { return undefined; } };
  const uniq = arr => { const seen = new Set(); return arr.filter(x => { const j = JSON.stringify(x); if (seen.has(j)) return false; seen.add(j); return true; }); };
  const MERGE = {
    // „Meine Karten“ (wiki/lib/besitz.js): Bei Karten, zu denen beide etwas sagen (habe ich, habe ich nicht), zählt die spätere Liste. Zwei verschiedene Accounts werden nie gemischt
    "hfh:own": (a, b) => {
      const gut = x => !!x && Array.isArray(x.chars); if (!gut(a) || !gut(b)) return gut(a) ? a : gut(b) ? b : undefined;
      const [alt, neu] = (+a.t || 0) > (+b.t || 0) ? [b, a] : [a, b], l = (x, k) => (Array.isArray(x[k]) ? x[k] : []).map(Number); if (alt.acc && neu.acc && alt.acc !== neu.acc) return neu;
      const da = new Map([alt, neu].flatMap(x => l(x, "chars").map(id => [id, 1]).concat(l(x, "off").map(id => [id, 0])))), nur = w => [...da].filter(x => x[1] === w).map(x => x[0]).sort((x, y) => x - y);
      return Object.assign({}, alt, neu, { t: Math.max(+neu.t || 0, Date.now()), chars: nur(1), off: nur(0) });
    },
    "hfhtools:codes-done": (a, b) => (a && b && typeof a === "object" && typeof b === "object") ? Object.assign({}, b, a) : undefined,
    "hfhtools:teams": (a, b) => (a && b && Array.isArray(a.list) && Array.isArray(b.list)) ? Object.assign({}, a, { list: uniq(a.list.concat(b.list)) }) : undefined,
    // Angepinntes (15.12.2026): Reihenfolge vom Konto, Pins nur auf dem Gerät hinten dran
    "hfh:pins": (a, b) => (Array.isArray(a) && Array.isArray(b)) ? a.concat(b.filter(x => x && !a.some(y => y && y.id === x.id))).slice(0, 60) : undefined,
    "hfh-pullplan-v1": (a, b) => (a && b && a.want && b.want && typeof a.want === "object") ? Object.assign({}, a, { want: Object.assign({}, b.want, a.want) }) : undefined
  };

  // ---------- Hilfen ----------
  const ls = {
    get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); return true; } catch (e) { return false; } },
    keys: () => { try { return Object.keys(localStorage); } catch (e) { return []; } }
  };
  function hash(s) {
    if (s === null || s === undefined) return "";
    let h1 = 0x811c9dc5, h2 = 0x01000193 ^ s.length;
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = Math.imul(h2 ^ c, 2246822519) + (h2 >>> 13); }
    return (h1 >>> 0).toString(36) + "." + (h2 >>> 0).toString(36) + "." + s.length.toString(36);
  }
  function readMeta() { const m = P(ls.get(META) || "null"); return m && typeof m === "object" ? Object.assign({ uid: "", rev: 0, h: {}, t: 0 }, m, { h: m.h || {} }) : { uid: "", rev: 0, h: {}, t: 0 }; }
  const neu = () => dispatchEvent(new Event("hfh:acct"));   // an- oder abgemeldet, frisch abgeglichen: die Übersicht „Ich“ zeichnet sich neu (hub/shell.js)
  function saveMeta() { ls.set(META, JSON.stringify(meta)); neu(); }
  function snapshot() { const o = {}; ls.keys().filter(tracked).forEach(k => { const v = ls.get(k); if (v !== null && v.length <= MAX_VALUE) o[k] = v; }); return o; }
  const lang = () => (window.hfhHubLang && window.hfhHubLang() === "de") ? "de" : "en";
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  async function api(path, body, opt) {
    const o = Object.assign({ credentials: "same-origin", cache: "no-store" }, opt || {});
    if (body !== undefined) { o.method = o.method || "POST"; o.headers = { "content-type": "application/json" }; o.body = JSON.stringify(body); }
    const r = await fetch(API + path, o);
    const ct = r.headers.get("content-type") || "";
    const data = ct.includes("application/json") ? await r.json().catch(() => null) : null;
    if (!r.ok || !data) { const e = new Error((data && data.error) || ("http_" + r.status)); e.status = r.status; e.noApi = !data; throw e; }
    return data;
  }

  const TX = {
    de: {
      btn: "Login", title: "Dein Konto", login: "Mit Discord anmelden", why: "Melde dich an, dann sind deine Karten, Teams und Einstellungen auf jedem Gerät gleich: am PC, am Handy und im Browser deiner Wahl.",
      what: "Was mitläuft: Meine Karten und Team-Scanner, CC-Simulator (Teams, Profile, Konten, Inventar), Peak (Inventar, Teams), Team Builder, Diamanten-, Gacha- und Pull-Planer, Codes-Häkchen, Anpassen, Sprache und Profi-Ansicht.",
      privacy: "Gespeichert werden nur deine Discord-ID, dein Anzeigename, dein Avatar und deine Hub-Daten. Kein Passwort, keine E-Mail. Du kannst alles jederzeit exportieren oder löschen. <a href=\"/legal/#privacy\" target=\"_blank\" rel=\"noopener\">Datenschutz</a>",
      without: "Ohne Login bleibt alles wie bisher nur in diesem Browser.", whyS: "Freiwillig: dann sind deine Karten und Teams auf jedem Gerät da.",
      off: "Konten sind auf dieser Seite noch nicht eingeschaltet.", other: "Login gibt es auf der Hauptadresse:",
      hi: n => `Angemeldet als <b>${n}</b>`, synced: t => `Zuletzt abgeglichen: ${t}`, never: "Noch nicht abgeglichen", items: (n, kb) => `${n} gespeicherte Einträge (${kb} KB)`,
      syncNow: "Jetzt abgleichen", syncing: "Gleiche ab …", ok: "Alles abgeglichen.", fail: "Abgleich fehlgeschlagen. Versuche es später noch einmal.",
      export: "Daten exportieren (JSON)", import: "Aus Datei laden", importOk: n => `${n} Einträge aus der Datei übernommen.`, importBad: "Diese Datei ist kein Fly-High-Hub-Export.",
      backups: "Sicherungen", noBackups: "Noch keine Sicherungen. Beim ersten Login auf einem Gerät legt der Hub automatisch eine an.", restore: "Zurückholen", restoreAsk: "Wirklich zurückholen? Der jetzige Stand wird vorher gesichert.", restored: "Sicherung zurückgeholt.",
      logout: "Abmelden", logoutD: "Deine Daten bleiben in diesem Browser und im Konto.", del: "Konto löschen", delAsk: "Wirklich löschen? Konto, alle gespeicherten Daten und Sicherungen werden endgültig gelöscht. In diesem Browser bleibt alles erhalten.", delYes: "Ja, endgültig löschen", cancel: "Abbrechen", deleted: "Konto gelöscht.",
      welcome: n => `Angemeldet als ${n}. Deine Karten, Teams und Einstellungen laufen jetzt auf allen Geräten mit.`, close: "Fertig", newData: "Neue Daten von einem anderen Gerät sind da.", reload: "Neu laden",
      confT: "Welcher Stand soll gelten?", confD: n => `Dieses Gerät und dein Konto haben hier unterschiedliche Stände (${n} ${n === 1 ? "Eintrag" : "Einträge"}):`, keepAcc: "Konto-Stand nehmen", keepDev: "Stand dieses Geräts nehmen",
      confNote: "Der andere Stand wird als Sicherung im Konto gespeichert und lässt sich unter „Sicherungen“ zurückholen.",
      bkDev: "Dieses Gerät vor dem ersten Login", bkAcc: "Konto-Stand vor dem Zusammenführen", bkRestore: "Vor dem Zurückholen", bkImport: "Vor dem Laden aus Datei",
      err: { cancel: "Login abgebrochen.", state: "Login abgelaufen, bitte noch einmal versuchen.", token: "Discord hat den Login nicht bestätigt. Bitte noch einmal versuchen.", busy: "Zu viele Anmeldungen hintereinander. Bitte in 10 Minuten noch einmal versuchen.", user: "Discord-Profil konnte nicht gelesen werden.", off: "Konten sind auf dieser Seite noch nicht eingeschaltet." },
      full: "Dein Konto ist voll (10 MB). Einige Daten bleiben nur in diesem Browser.",
      nextH: "Nächster Schritt: dein Spielkonto in den Hub holen", nextD: "Nutze am PC den HFH Client oder auf Android „Konto lesen“ und aktiviere die automatische Sicherung. Danach rechnen Simulator und Team Coach mit deinem echten Konto. Sichern oder Laden aus Datei brauchst du dafür nicht.",
      nextB: "HFH Client herunterladen", nextApp: "Android-App", gameH: n => n === 1 ? "1 Spielkonto im Hub" : `${n} Spielkonten im Hub`, gameB: "Im Simulator öffnen", gameAll: "Alle Mitschnitte"
    },
    en: {
      btn: "Log in", title: "Your account", login: "Log in with Discord", why: "Log in and your cards, teams and settings are the same on every device: PC, phone and any browser.",
      what: "What syncs: My cards and Team scanner, CC simulator (teams, profiles, accounts, inventory), Peak (inventory, teams), Team Builder, diamond, gacha and pull planners, code check marks, Customize, language and Pro view.",
      privacy: "We only store your Discord ID, display name, avatar and your Hub data. No password, no email. You can export or delete everything at any time. <a href=\"/legal/#privacy\" target=\"_blank\" rel=\"noopener\">Privacy</a>",
      without: "Without logging in everything stays in this browser only, like before.", whyS: "Optional: your cards and teams are then there on every device.",
      off: "Accounts are not switched on for this site yet.", other: "Login is available on the main address:",
      hi: n => `Logged in as <b>${n}</b>`, synced: t => `Last synced: ${t}`, never: "Not synced yet", items: (n, kb) => `${n} saved entries (${kb} KB)`,
      syncNow: "Sync now", syncing: "Syncing …", ok: "Everything is synced.", fail: "Sync failed. Please try again later.",
      export: "Export data (JSON)", import: "Load from file", importOk: n => `${n} entries loaded from the file.`, importBad: "This file is not a Fly High Hub export.",
      backups: "Backups", noBackups: "No backups yet. The Hub makes one automatically the first time you log in on a device.", restore: "Restore", restoreAsk: "Restore this backup? The current state is backed up first.", restored: "Backup restored.",
      logout: "Log out", logoutD: "Your data stays in this browser and in your account.", del: "Delete account", delAsk: "Really delete? Your account, all saved data and backups are deleted for good. Everything in this browser stays.", delYes: "Yes, delete for good", cancel: "Cancel", deleted: "Account deleted.",
      welcome: n => `Logged in as ${n}. Your cards, teams and settings now sync across all your devices.`, close: "Done", newData: "New data from another device has arrived.", reload: "Reload",
      confT: "Which version should be kept?", confD: n => `This device and your account have different versions here (${n} ${n === 1 ? "entry" : "entries"}):`, keepAcc: "Keep account version", keepDev: "Keep this device's version",
      confNote: "The other version is saved as a backup in your account and can be restored under “Backups”.",
      bkDev: "This device before first login", bkAcc: "Account before merging", bkRestore: "Before restoring", bkImport: "Before loading from file",
      err: { cancel: "Login cancelled.", state: "Login expired, please try again.", token: "Discord did not confirm the login. Please try again.", busy: "Too many logins in a row. Please try again in 10 minutes.", user: "Could not read your Discord profile.", off: "Accounts are not switched on for this site yet." },
      full: "Your account is full (10 MB). Some data stays in this browser only.",
      nextH: "Next step: bring your game account into the Hub", nextD: "Use the HFH Client on PC or Read account on Android and enable automatic saving. After that the simulator and the Team Coach work with your real account. You do not need Export or Load from file for this.",
      nextB: "Download the HFH Client", nextApp: "Android app", gameH: n => n === 1 ? "1 game account in the Hub" : `${n} game accounts in the Hub`, gameB: "Open in the simulator", gameAll: "All captures"
    }
  };
  const T = () => TX[lang()];
  // Verständliche Namen für die Konfliktliste
  const NAMES = [
    [/^hfh-cc-sim-v1:(profiles|accounts|team|teamName|saved)/, "CC-Simulator: Teams und Profile", "CC simulator: teams and profiles"],
    [/^hfh-cc-sim-v1:/, "CC-Simulator", "CC simulator"], [/^hfhcc\./, "CC-Simulator", "CC simulator"], [/^hfh-cc-play/, "CC-Simulator: Spielen", "CC simulator: play"],
    [/^peak\.inv/, "Peak: Inventar", "Peak: inventory"], [/^peak\.|^hfh-peak|^pk-pts-/, "Peak", "Peak"],
    [/^hfh:own/, "Meine Karten", "My cards"], [/^hfhtools:teams/, "Team Builder", "Team Builder"], [/^hfh-pullplan/, "Pull-Planer", "Pull planner"],
    [/^hfh-tools-diamanten/, "Diamanten-Rechner", "Diamond calculator"], [/^hfh-tools-gacha/, "Gacha-Rechner", "Gacha calculator"], [/^hfhtools:/, "Wiki", "Wiki"]
  ];
  const keyName = k => { const n = NAMES.find(x => x[0].test(k)); return n ? n[lang() === "de" ? 1 : 2] : k; };

  // ---------- Zustand ----------
  let meta = readMeta(), user = null, on = null, busy = Promise.resolve(), lastErr = "", status = "";
  const isMain = () => !/\.workers\.dev$/.test(location.hostname);
  function emit(keys, auto) { if (keys.length) dispatchEvent(new CustomEvent("hfh:acct-applied", { detail: { keys, auto } })); }
  const queue = fn => (busy = busy.then(fn, fn));
  // Erst wenn die erste Anmeldung auf diesem Gerät ganz durch ist, kennt es den Stand des Kontos. Vorher lädt es nichts hoch, sonst
  // würde es ihn überschreiben (23.12.2026). Klappt dabei etwas nicht, holt sync() sie nach.
  const joined = () => !!user && meta.uid === user.id;

  // Server-Stand holen und einspielen, wo dieses Gerät nichts geändert hat
  async function pull() {
    const r = await api("sync?since=" + (meta.rev || 0));
    const changed = [];
    for (const it of r.items) {
      if (!tracked(it.k)) continue;
      const lv = ls.get(it.k), v = it.v;
      if (lv === v) { if (v === null) delete meta.h[it.k]; else meta.h[it.k] = hash(v); continue; }
      // unverändert hier = passt zum Prüfwert vom letzten Abgleich (oder war nie da)
      const untouched = lv === null ? !(it.k in meta.h) : hash(lv) === meta.h[it.k];
      if (untouched) {
        if (ls.set(it.k, v)) { changed.push(it.k); if (v === null) delete meta.h[it.k]; else meta.h[it.k] = hash(v); }
      }
      // sonst: hier neuer geändert → bleibt und wird gleich hochgeladen
    }
    meta.rev = r.rev; saveMeta();
    return changed;
  }
  function localChanges() {
    const out = [], snap = snapshot();
    for (const k in snap) if (hash(snap[k]) !== meta.h[k]) out.push({ k, v: snap[k] });
    for (const k in meta.h) if (!(k in snap) && tracked(k) && ls.get(k) === null) out.push({ k, v: null });
    return out;
  }
  async function pushItems(items) {
    let i = 0;
    while (i < items.length) {
      const part = []; let size = 0;
      while (i < items.length && part.length < CHUNK_ITEMS && (size === 0 || size + (items[i].v ? items[i].v.length : 0) < CHUNK_CHARS)) { part.push(items[i]); size += items[i].v ? items[i].v.length : 0; i++; }
      const r = await api("sync", { items: part });
      part.forEach(it => { if (it.v === null) delete meta.h[it.k]; else meta.h[it.k] = hash(it.v); });
      if (r.prev === meta.rev) meta.rev = r.rev;
      saveMeta();
    }
  }
  async function push() {
    const items = localChanges();
    if (items.length) await pushItems(items);
    return items.length;
  }
  function sync(auto) {
    if (user && !joined()) return firstSync();
    return queue(async () => {
      if (!joined()) return;
      try {
        const got = await pull();
        await push();
        meta.t = Date.now(); saveMeta(); lastErr = "";
        if (got.length) { emit(got, auto); if (!auto) toast(T().newData, T().reload, () => window.HFHShell && window.HFHShell.reloadFrames()); }
      } catch (e) {
        lastErr = e.message;
        if (e.status === 401) { user = null; paintBtn(); }
        if (e.message === "account_full") toast(T().full);
      }
      if (panel.classList.contains("on")) renderPanel();
    });
  }

  // Erster Login auf diesem Gerät (oder anderes Konto als zuletzt). Braucht er einen zweiten Versuch: nicht noch einmal fragen und sichern
  let answer = "", saved = {};
  async function secure(label, data) {
    const h = hash(JSON.stringify(data));
    if (saved[label] !== h) await api("backups", { label: label + " · " + new Date().toLocaleString(lang()), data });
    saved[label] = h;
  }
  function firstSync() {
    return queue(async () => {
      if (!user || joined()) return;
      const r = await api("sync?since=0");
      const remote = {}; r.items.forEach(it => { if (it.v !== null && tracked(it.k)) remote[it.k] = it.v; });
      const local = snapshot(), h = {}, sets = {}, up = [], conflicts = [];
      let devDiffers = false;
      for (const k in remote) {
        const rv = remote[k], lv = local[k];
        if (lv === undefined) { sets[k] = rv; h[k] = hash(rv); continue; }
        if (lv === rv) { h[k] = hash(rv); continue; }
        devDiffers = true;
        const m = MERGE[k] && MERGE[k](P(rv), P(lv));
        if (m !== undefined) { const mv = JSON.stringify(m); sets[k] = mv; if (mv !== rv) up.push({ k, v: mv }); else h[k] = hash(rv); continue; }
        if (SOFT.test(k)) { sets[k] = rv; h[k] = hash(rv); continue; }
        conflicts.push(k);
      }
      for (const k in local) if (!(k in remote)) up.push({ k, v: local[k] });
      // Erst fragen (in der Sprache, die das Gerät gerade zeigt), dann alles auf einmal einspielen
      const choice = conflicts.length ? answer || (answer = await askConflict(conflicts)) : "acc";
      // Sicherung des Geräte-Stands, sobald das Konto schon Daten hatte, die hier anders waren
      if (devDiffers && Object.keys(local).length) await secure(T().bkDev, local);
      if (choice === "dev") {
        const old = {}; conflicts.forEach(k => { old[k] = remote[k]; });
        await secure(T().bkAcc, old);
        conflicts.forEach(k => up.push({ k, v: local[k] }));
      } else conflicts.forEach(k => { sets[k] = remote[k]; h[k] = hash(remote[k]); });
      const applied = Object.keys(sets).filter(k => ls.set(k, sets[k]));
      meta = { uid: user.id, rev: r.rev, h, t: 0 }; saveMeta();
      await pushItems(up);
      meta.t = Date.now(); saveMeta();
      if (applied.length) emit(applied, true);
      toast(T().welcome(user.name));
    }).then(() => { lastErr = ""; }, e => {
      if (!lastErr) toast(e.message === "account_full" ? T().full : T().fail);
      lastErr = e.message;
      if (e.status === 401) { user = null; paintBtn(); }
      if (panel.classList.contains("on")) renderPanel();
    });
  }

  // ---------- Oberfläche ----------
  const btn = document.createElement("button");
  btn.type = "button"; btn.id = "acctBtn"; btn.className = "ibtn acctbtn"; btn.hidden = true; btn.setAttribute("aria-label", T().login);
  const panel = document.createElement("div"); panel.id = "acct";
  const toastEl = document.createElement("div"); toastEl.id = "acctToast"; toastEl.setAttribute("role", "status");
  function mount() {
    const top = document.getElementById("top");
    // 17.12.2026: ganz rechts (übliche Stelle für die Anmeldung) und weg vom Knopf „Join Discord“ (Server-Einladung), mit dem sie verwechselt wurde
    if (top && !btn.isConnected) top.appendChild(btn);
    if (!panel.isConnected) document.body.appendChild(panel);
    if (!toastEl.isConnected) document.body.appendChild(toastEl);
  }
  const avatarUrl = u => u && u.avatar ? `https://cdn.discordapp.com/avatars/${u.avatar}.png?size=64` : "";
  function paintBtn() {
    mount(); neu();
    const t = T();
    if (on === null) { btn.hidden = true; return; }
    if (on === false && isMain()) { btn.hidden = true; return; }
    btn.hidden = false; btn.classList.toggle("login", !user);
    if (user) {
      const a = avatarUrl(user);
      btn.innerHTML = (a ? `<img src="${a}" alt="" referrerpolicy="no-referrer">` : `<span class="ini">${esc((user.name || "?")[0].toUpperCase())}</span>`) + `<span class="lg">${esc(user.name)}</span>`;
      btn.title = t.title; btn.setAttribute("aria-label", t.title + ": " + user.name);
    } else {
      btn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c1.2-3.6 4-5.4 7.5-5.4s6.3 1.8 7.5 5.4"/></svg><span class="lg">${t.login}</span>`;
      btn.title = t.login; btn.setAttribute("aria-label", t.login);
    }
  }
  btn.addEventListener("click", () => open());
  let toastT = 0;
  function toast(msg, action, fn) {
    mount();
    toastEl.innerHTML = `<span>${esc(msg)}</span>` + (action ? `<button type="button" class="ibtn">${esc(action)}</button>` : "") + `<button type="button" class="ibtn x" aria-label="${T().close}">✕</button>`;
    toastEl.classList.add("on");
    if (action) toastEl.querySelector(".ibtn:not(.x)").addEventListener("click", () => { toastEl.classList.remove("on"); fn && fn(); });
    toastEl.querySelector(".x").addEventListener("click", () => toastEl.classList.remove("on"));
    clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove("on"), action ? 20000 : 5000);
  }

  let delAsk = false, restoreAsk = null, backups = null, info = "", games = null;
  function open(msg) { mount(); info = msg || ""; delAsk = false; restoreAsk = null; backups = null; renderPanel(); panel.classList.add("on"); const c = panel.querySelector(".pclose"); if (c) c.focus(); if (user) { loadBackups(); loadGames(); } }
  // Spielkonten aus dem HFH Client (GET /api/client/konten): 0 = „Nächster Schritt“ zeigen (17.12.2026, nach der Anmeldung wusste ein neuer Nutzer nicht weiter
  // und hielt „Export“ für den nächsten Schritt). null = unbekannt (ohne Functions, Fehler): dann ebenfalls den nächsten Schritt zeigen.
  async function loadGames() {
    try { const r = await fetch("/api/client/konten", { credentials: "same-origin" }); if (!r.ok) return; const caps = (await r.json()).caps || []; games = new Set(caps.map(c => c.region + ":" + c.game_uid)).size; } catch (e) { return; }
    if (panel.classList.contains("on") && user) renderPanel();
  }
  function close() { if (panel.querySelector("[data-c]")) return; panel.classList.remove("on"); }   // Konfliktfrage nur per Knopf beantworten
  async function loadBackups() { try { backups = (await api("backups")).backups; } catch (e) { backups = []; } if (panel.classList.contains("on")) renderPanel(); }
  function renderPanel() {
    const t = T(), loc = lang();
    let h = `<div class="pbox" role="dialog" aria-modal="true" aria-labelledby="acctT"><div class="phead"><h2 id="acctT">👤 ${t.title}</h2><button type="button" class="ibtn pclose" aria-label="${t.close}">✕</button></div>`;
    if (info) h += `<p class="pwarn">${esc(info)}</p>`;
    if (!user) {
      h += android?.html() || "";
      h += `<p class="lead">${t.why}</p>`;
      if (on) h += `<p><a class="dbtn" href="${API}login?back=${encodeURIComponent(backHash())}"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M19.3 5.3A16.6 16.6 0 0 0 15.2 4l-.5 1a15.4 15.4 0 0 0-5.4 0l-.5-1a16.6 16.6 0 0 0-4.1 1.3C2.1 9.2 1.4 13 1.7 16.7a16.7 16.7 0 0 0 5 2.5l1.1-1.7a10.8 10.8 0 0 1-1.7-.8l.4-.3a11.9 11.9 0 0 0 11 0l.4.3c-.5.3-1.1.6-1.7.8l1.1 1.7a16.6 16.6 0 0 0 5-2.5c.4-4.3-.7-8-3-11.4zM8.7 14.5c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2zm6.6 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2z"/></svg>${t.login}</a></p>`;
      else if (!isMain()) h += `<p class="pwarn">${t.other} <a href="${MAIN_SITE}#account">fly-high-hub.pages.dev</a></p>`;
      else h += `<p class="pwarn">${t.off}</p>`;
      h += `<p class="pnote">${t.what}</p><p class="pnote">${t.privacy}</p><p class="pnote">${t.without}</p>`;
    } else {
      const a = avatarUrl(user), snap = snapshot(), n = Object.keys(snap).length, kb = Math.round(Object.values(snap).reduce((s, v) => s + v.length, 0) / 1024);
      h += `<div class="who">${a ? `<img src="${a}" alt="" referrerpolicy="no-referrer">` : `<span class="ini">${esc((user.name || "?")[0].toUpperCase())}</span>`}<div><div>${t.hi(esc(user.name))}</div><small>${meta.t ? t.synced(new Date(meta.t).toLocaleString(loc)) : t.never} · ${t.items(n, kb)}</small></div></div>`;
      if (status) h += `<p class="pnote st">${esc(status)}</p>`;
      h += android?.html() || "";
      if (games || !android?.html()) h += games ? `<div class="pnext has"><b>🎮 ${t.gameH(games)}</b><span class="pbtns"><a class="ibtn" href="#cc/inventory" data-a="go">${t.gameB}</a><a class="ibtn" href="/client/accounts/">${t.gameAll}</a></span></div>`
        : `<div class="pnext"><b>➡️ ${t.nextH}</b><span>${t.nextD}</span><span class="pbtns"><a class="ibtn hot" href="/client/download/">🖥️ ${t.nextB}</a><a class="ibtn" href="#scan/app" data-a="go">📱 ${t.nextApp}</a></span></div>`;
      h += `<div class="pbtns"><button type="button" class="ibtn" data-a="sync">⟳ ${t.syncNow}</button><a class="ibtn" href="${API}export" download>⬇ ${t.export}</a><label class="ibtn">⬆ ${t.import}<input type="file" accept="application/json,.json" hidden data-a="import"></label></div>`;
      h += `<p class="pnote">${t.what}</p>`;
      h += `<h3>${t.backups}</h3>`;
      if (backups === null) h += `<p class="pnote">…</p>`;
      else if (!backups.length) h += `<p class="pnote">${t.noBackups}</p>`;
      else h += `<ul class="bk">${backups.map(b => `<li><span>${esc(b.label || "#" + b.id)}<small>${new Date(b.t).toLocaleString(loc)} · ${Math.max(1, Math.round(b.size / 1024))} KB</small></span>${restoreAsk === b.id ? `<span class="ask">${t.restoreAsk}</span><button type="button" class="ibtn hot" data-a="restore2" data-id="${b.id}">${t.restore}</button><button type="button" class="ibtn" data-a="nores">${t.cancel}</button>` : `<button type="button" class="ibtn" data-a="restore" data-id="${b.id}">${t.restore}</button>`}</li>`).join("")}</ul>`;
      h += `<p class="pnote">${t.privacy}</p>`;
      h += `<div class="pfoot"><span><button type="button" class="ibtn" data-a="logout">${t.logout}</button><small>${t.logoutD}</small></span>`;
      h += delAsk ? `<span class="del"><span>${t.delAsk}</span><button type="button" class="ibtn hot" data-a="del2">${t.delYes}</button><button type="button" class="ibtn" data-a="nodel">${t.cancel}</button></span>` : `<button type="button" class="ibtn danger" data-a="del">${t.del}</button>`;
      h += `</div>`;
    }
    h += `</div>`;
    panel.innerHTML = h;
    panel.querySelector(".pclose").addEventListener("click", close);
    panel.querySelectorAll("[data-a]").forEach(b => b.addEventListener(b.tagName === "INPUT" ? "change" : "click", () => action(b.dataset.a, b)));
  }
  panel.addEventListener("click", e => { if (e.target === panel) close(); });
  addEventListener("keydown", e => { if (e.key === "Escape" && panel.classList.contains("on")) close(); });
  function backHash() { const h = location.hash; return /^#[\w\/\-.]{0,120}$/.test(h) && !/^#account/.test(h) ? h : ""; }

  async function action(a, el) {
    const t = T();
    if (a.startsWith("android-")) return android?.action(a);
    if (a === "go") { close(); return; }   // Link im Fenster (Simulator, App-Seite): Fenster zu, die Hülle wechselt die Seite
    if (a === "sync") { status = t.syncing; renderPanel(); await sync(false); status = lastErr ? t.fail : t.ok; renderPanel(); loadBackups(); }
    else if (a === "logout") {
      try { await api("logout", {}); } catch (e) {}
      android?.reset();
      user = null; status = ""; games = null; paintBtn(); renderPanel();
    }
    else if (a === "del") { delAsk = true; renderPanel(); }
    else if (a === "nodel") { delAsk = false; renderPanel(); }
    else if (a === "del2") {
      try { await api("delete", { confirm: "DELETE" }); android?.reset(true); user = null; meta = { uid: "", rev: 0, h: {}, t: 0 }; saveMeta(); info = t.deleted; } catch (e) { info = t.fail; }
      delAsk = false; paintBtn(); renderPanel();
    }
    else if (a === "restore") { restoreAsk = +el.dataset.id; renderPanel(); }
    else if (a === "nores") { restoreAsk = null; renderPanel(); }
    else if (a === "restore2") {
      restoreAsk = null;
      try {
        const b = await api("backup?id=" + (+el.dataset.id));
        await applyData(b.data, t.bkRestore);
        info = T().restored;
      } catch (e) { info = t.fail; }
      renderPanel(); loadBackups();
    }
    else if (a === "import") {
      const f = el.files && el.files[0]; if (!f) return;
      let d = null; try { d = JSON.parse(await f.text()); } catch (e) { d = null; }
      if (!d || d.format !== "fly-high-hub-account" || !d.data || typeof d.data !== "object") { info = t.importBad; renderPanel(); return; }
      const data = {}; for (const k in d.data) if (tracked(k) && typeof d.data[k] === "string") data[k] = d.data[k];
      await applyData(data, t.bkImport, !user);
      info = T().importOk(Object.keys(data).length); renderPanel();
    }
  }
  // Datenstand einspielen (Sicherung zurückholen / Datei laden): jetzigen Stand vorher sichern (nur mit Konto), dann abgleichen
  async function applyData(data, label, noBackup) {
    if (!noBackup && user) await api("backups", { label: label + " · " + new Date().toLocaleString(lang()), data: snapshot() });
    const keys = [];
    for (const k in data) if (tracked(k) && ls.get(k) !== data[k] && ls.set(k, data[k])) keys.push(k);
    if (user) await sync(true);
    emit(keys, true);
  }

  // Konflikt-Fenster beim ersten Login: Antwort "acc" oder "dev"
  function askConflict(keys) {
    return new Promise(res => {
      mount();
      const t = T(), names = [...new Set(keys.map(keyName))];
      panel.innerHTML = `<div class="pbox" role="dialog" aria-modal="true" aria-labelledby="acctC"><div class="phead"><h2 id="acctC">👤 ${t.confT}</h2></div>
        <p>${t.confD(keys.length)}</p><ul class="cf">${names.map(n => `<li>${esc(n)}</li>`).join("")}</ul><p class="pnote">${t.confNote}</p>
        <div class="pbtns"><button type="button" class="ibtn pdone" data-c="acc">${t.keepAcc}</button><button type="button" class="ibtn" data-c="dev">${t.keepDev}</button></div></div>`;
      panel.classList.add("on");
      panel.querySelectorAll("[data-c]").forEach(b => b.addEventListener("click", () => { panel.classList.remove("on"); res(b.dataset.c); }));
    });
  }

  // ---------- Start ----------
  async function boot() {
    try {
      const r = await api("me", undefined, { method: "GET" });
      on = !!r.on; user = r.user || null;
    } catch (e) { on = false; user = null; }
    paintBtn();
    if (!user) return;
    await sync(true);
  }
  const startedLoggedIn = !!meta.uid;
  const booted = boot();
  const android = window.createAndroidSync?.({
    user: () => user, ready: booted, open, de: () => lang() === "de",
    render: () => { if (panel.classList.contains("on") && !panel.querySelector("[data-c]")) renderPanel(); },
    saved: (active, sourceTime) => {
      try { localStorage.setItem("hfh:konto:active", JSON.stringify({...active, sourceTime})); } catch {}
      toast(lang() === "de" ? "Android-Mitschnitt im Hub gespeichert" : "Android capture saved to the Hub");
      loadGames();
      window.dispatchEvent(new CustomEvent("android-saved", {detail:{active, sourceTime}}));
    }
  });
  // Die Hülle wartet nur, wenn das Gerät schon angemeldet war (höchstens 2,5 s); sonst sofort weiter
  const ready = startedLoggedIn ? Promise.race([booted, new Promise(r => setTimeout(r, 2500))]) : Promise.resolve();

  // Login-Rückmeldung (#account?login=…) und #account öffnen das Fenster
  function checkHash() {
    const m = /^#account(?:\?login=(\w+))?/.exec(location.hash); if (!m) return false;
    booted.then(() => { const e = m[1] && T().err[m[1]]; open(e || ""); });
    return true;
  }

  // Änderungen laufend hochladen (Apps im Rahmen schreiben in denselben localStorage)
  let pushT = 0;
  const soon = (ms) => { clearTimeout(pushT); pushT = setTimeout(() => { if (joined() && document.visibilityState === "visible") queue(() => push().then(() => { meta.t = Date.now(); saveMeta(); }).catch(e => { lastErr = e.message; })); }, ms); };
  addEventListener("storage", e => { if (e.key && tracked(e.key)) soon(1500); if (e.key === META) meta = readMeta(); });
  setInterval(() => { if (joined() && document.visibilityState === "visible") queue(() => push().catch(e => { lastErr = e.message; })); }, 5000);
  setInterval(() => { if (user && document.visibilityState === "visible") sync(false); }, 90000);
  document.addEventListener("visibilitychange", () => {
    if (!user) return;
    if (document.visibilityState === "visible") sync(true);
    else if (joined()) {
      // Seite wird verlassen: letzte Änderungen schnell noch hochladen (keepalive geht nur bis ~64 KB)
      const items = localChanges(); const body = JSON.stringify({ items });
      if (items.length && body.length < 60000) {
        try { fetch(API + "sync", { method: "POST", credentials: "same-origin", keepalive: true, headers: { "content-type": "application/json" }, body }); } catch (e) {}
      }
    }
  });
  let lastLang = null;
  setInterval(() => { const l = lang(); if (l !== lastLang) { lastLang = l; if (on !== null) paintBtn(); if (panel.classList.contains("on") && !panel.querySelector("[data-c]")) renderPanel(); } }, 1000);

  // Für die Übersicht „Ich“ (hub/shell.js): wer angemeldet ist, sonst was die Anmeldung bringt. "" = hier gibt es keine Konten (Vorschau, offline)
  function card() {
    const t = T(); if (!on) return ""; const a = user && avatarUrl(user);
    return `<div class="cards rows ichk" aria-live="off"><button type="button" class="card" data-acct><span class="ch"><i class="cico" aria-hidden="true">${a ? `<img src="${a}" alt="" referrerpolicy="no-referrer">` : "👤"}</i><b>${user ? esc(user.name) : t.login}</b></span><span class="cd">${user ? (meta.t ? t.synced(new Date(meta.t).toLocaleString(lang())) : t.never) : t.whyS}</span><s aria-hidden="true">→</s></button></div>`;
  }
  window.HFHAccount = { android, ready, open, close, card, checkHash, sync: () => sync(false), get user() { return user; }, get on() { return on; }, _tracked: tracked, _hash: hash };
})();
