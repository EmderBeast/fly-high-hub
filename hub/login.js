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
  const SUM = "hfh:acct:sum", apps = {}, lost = [], heard = new WeakSet(), keysOf = k => PAIR.includes(k) ? PAIR : [k]; let writing = null, following = false, sent = {};
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const set = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} };
  const view = keys => { const o = {}; for (const k of keys) o[k] = get(k); return o; };
  // Prüfsumme über einen Stand. Ein anderer Tab bekommt die beiden Einträge des Simulators nacheinander und erkennt an SUM, ob er schon beide hat.
  // good = zuletzt beide. Steht SUM noch nicht da, gilt base, die Prüfsumme beim Laden: Der Simulator ohne Hub schreibt nie eine
  let good = null, base = null, memo = []; const seal = () => get(SUM) ?? base;
  const sum = (o = view(PAIR)) => {
    const keys = keysOf(Object.keys(o)[0]), L = keys.map(k => o[k] ?? "\0"), two = L.length > 1; if (two && memo[0] === L[0] && memo[1] === L[1]) return memo[2];
    let h = 0; for (const v of [keys[0]].concat(L)) { h = Math.imul(h, 31) + v.length | 0; for (let i = 0; i < v.length; i++) h = Math.imul(h, 31) + v.charCodeAt(i) | 0; }
    if (two) memo = L.concat(String(h)); return String(h);
  };
  // Fehlt beim anderen Tab etwas von hier, hat er es gelöscht oder nur noch nicht gekannt. Darum steht unter WAY zu jedem Stand, woraus er entstanden ist:
  // [Zeit, [Prüfsumme, Prüfsummen davor …], …], die letzten 60 aus allen Tabs. way(o) = o und alles, woraus es entstanden ist
  const WAY = "hfh:acct:way", from = new Map(), traced = o => from.has(sum(o));
  // Meldet sich jemand anders an, kommt der Stand eines anderen Kontos hierher (fresh, in einem Zug mit "hfh:acct:2" am Schluss). line = wann das war. Was wir
  // von vorher wissen, sagt dann nichts mehr, und eine App, die ihren Stand davor gelesen hat, darf nichts mehr schreiben: Sie brächte ihn ins neue Konto. Sie
  // lädt gleich neu. moving: In einem anderen Tab ist das passiert, und hier ist vielleicht noch nicht alles davon angekommen. over: Hier passiert es gerade, und
  // was dabei überschrieben wird, soll weg sein, auch wenn wir es nicht kannten
  let line = 0, moving = false, over = false, told = null;
  // WAY schreibt jedes Fenster ganz. Schreiben zwei im selben Augenblick, überschreibt eins, was das andere dort eben eingetragen hat, und auf einem ausgelasteten
  // Computer merkt das sekundenlang keins (31.12.2026: So ging ein eben gebautes Team verloren). Darum führt jedes Fenster dazu ein eigenes Blatt (MINE), das kein
  // anderes überschreibt: [line, geschrieben am, [Prüfsumme, die davor …], …] für seine letzten 20 Stände. Es steht vor dem Stand selbst im Speicher
  const MINE = WAY + ":" + Math.random().toString(36).slice(2, 10), trail = []; let got = {}, gots = 0;
  const note = () => {
    if (trail.length) set(MINE, JSON.stringify([line, Date.now()].concat(trail.map(c => [c].concat(from.get(c) || [])))));
    set(WAY, told = JSON.stringify([line].concat([...from].slice(-60).map(([c, p]) => [c].concat(p)))));
  };
  const sheet = (k, f) => { let L = null; try { L = JSON.parse(get(k)); } catch (e) {} return Array.isArray(L) ? f ? f(L) : L : null; };
  const sheets = () => { let L = []; try { L = Object.keys(localStorage).filter(k => !k.indexOf(WAY + ":") && k !== MINE); } catch (e) {} return L; };
  function peers() {   // was in den Blättern der anderen Fenster steht
    for (const k of sheets()) {
      const t = get(k); if (t === got[k]) continue; const L = sheet(k); if (!L || L[0] > line) continue;   // > line: Dass sich jemand anders angemeldet hat, sagt uns erst WAY
      if (++gots > 99) { got = {}; gots = 0; } got[k] = t; if (L[0] === line) for (const e of L.slice(2)) if (Array.isArray(e)) link(e[0], e.slice(1));
    }
  }
  const link = (c, p) => { from.set(c, [...new Set((from.get(c) || []).concat(p))].slice(-8)); if (from.size > 999) from.delete(from.keys().next().value); };
  const learnt = t => {
    if (t === told) return; let l = 0, L = []; try { [l, ...L] = JSON.parse(t || "[0]"); } catch (e) {}
    if (l < line) { if (get(WAY) === t) note(); return; }   // von einem Tab, der es noch nicht wusste
    told = t; if (l > line) { line = l; moving = true; setTimeout(() => { moving = false; renew(); }, 9000); from.clear(); trail.length = 0; good = null; for (const k in latest) { delete latest[k]; delete past[k]; } for (const z of Object.values(sent)) z.past = [z.knew]; }
    for (const [c, ...p] of L) link(c, p);
  };
  const now = () => { learnt(get(WAY)); peers(); return line; }, fresh = () => { learnt(JSON.stringify([Math.max(now() + 1, Date.now())])); moving = false; over = true; Promise.resolve().then(() => { over = false; }); note(); };
  function trace(o, before) {
    const c = sum(o), p = before.map(sum).filter(x => x !== c); if (!p.length) return; now();
    const old = from.get(c) || []; from.delete(c); link(c, old.concat(p));   // kommt ein Stand wieder, ist er wieder der jüngste
    const i = trail.indexOf(c); if (i >= 0) trail.splice(i, 1); trail.push(c); if (trail.length > 20) trail.shift(); note();
  }
  const way = o => { now(); const all = new Set([sum(o)]); for (const c of all) for (const p of from.get(c) || []) all.add(p); return all; };
  const stamp = (more = [], was = good) => { const o = view(PAIR); trace(o, (was ? [was] : []).concat(more)); good = o; set(SUM, sum(o)); }, whole = () => { const t = seal(); return t === null || t === sum(); };
  // Schreiben zwei Tabs im selben Augenblick, kennt keiner den Stand des anderen: Jeder hat meist seinen eigenen Prozess mit einer Abschrift des Speichers.
  // Der Browser meldet aber jedes Schreiben der Reihe nach, mit dem, was dort vorher wirklich stand. L = was er noch nicht gemeldet hat, knew = unser Stand
  // davor, own = danach, theirs = was ohne uns dort stünde. Haben wir etwas überschrieben, das wir nicht kannten (put), kommt es nach lost. raw: knew und own
  // standen so im Speicher. half: Eine App hat geschrieben, als vom anderen Tab erst einer der beiden Einträge da war. Dann gilt, was sie kennt.
  // past: unsere Stände vor own, der jüngste zuerst. latest: was dieser Tab zuletzt geschrieben hat. seen: was wir seitdem vom anderen gehört haben, ohne das,
  // woraus ein späterer Stand von ihm entstanden ist (nur bei einzelnen Einträgen)
  const past = {}, latest = {};
  // deaf: Dieser Browser meldet nichts. Dann wartet auch niemand darauf. Gezählt werden Pausen, nicht Sekunden: Lädt gerade eine App, kommt so lange auch keine Meldung an
  let hears = false, waits = 0; const deaf = () => !hears && waits > 9, wait = () => { if (!hears && ++waits < 10) setTimeout(wait, 300); };
  // Vor jedem Schreiben. Der neue Stand entsteht aus dem, was dasteht (eine App: aus was, das sie kennt), und aus more. → zurücknehmen, falls es nicht ging
  function announce(k, v, more = [], was) {
    const keys = keysOf(k), m = keys[0], here = view(keys), at = Date.now(), e = [k, v, here[k], over], two = keys.length > 1, one = !two && !/^hfh:acct/.test(k); if (here[k] === v || !following) return () => {};
    if (two && get(SUM) === null) set(SUM, base);   // das allererste Mal: Ohne sie hielte ein anderer Tab schon den ersten der beiden Einträge für alles
    if (deaf()) { sent = {}; return () => {}; }
    if (one) trace({ [k]: v }, [was || here].concat(more)); else if (two && whole()) good = here;
    if (!waits) wait(); let z = sent[m]; const anew = !z || at - z.t > 60000 && !z.put && !z.half, knew = two && good || here;
    if (anew) z = sent[m] = { keys, knew, theirs: Object.assign({}, here), seen: [], both: [], L: [], log: get(IDS) };
    let size = 0; if (one || two && anew) z.past = past[m] = [knew].concat(past[m] || []).filter((o, i) => { for (const q of keys) size += (o[q] || "").length; return i < 3 || i < 60 && size < 4e6; });
    if (here[k] === z.theirs[k]) z.late = false;
    latest[m] = z; z.L.push(e); z.own = Object.assign({}, here, { [k]: v }); z.t = at; z.line = now(); return () => { z.L = z.L.filter(x => x !== e); z.own = here; };
  }
  function hear(e) {
    hears = true; if (e.key === WAY) return learnt(e.newValue); if (e.key && !e.key.indexOf(WAY + ":")) return void now(); if (e.key === "hfh:acct:2" && (/"line":(\d+)/.exec(e.newValue) || [])[1] >= line) moving = false; const z = e.key && sent[keysOf(e.key)[0]], own = x => x[0] === e.key && x[1] === e.newValue; if (!z) return;
    const one = z.keys.length < 2, theirs = v => { const o = { [e.key]: v }; z.theirs[e.key] = v; if (one && traced(o)) { const w = way(o); z.seen = z.seen.filter(x => !w.has(sum(x))).concat(o); } };
    let i = z.L.findIndex(x => own(x) && x[2] === e.oldValue); if (i < 0) i = z.L.findIndex(own);   // hin und zurück gewechselt steht derselbe Text zweimal da
    if (i < 0) { theirs(e.newValue); z.late = one; if (!one && z.L.length) z.other = [e.key, e.newValue]; return; }   // das war ein anderer
    const wild = z.other && z.own[z.other[0]] !== z.other[1];   // Schrieb er vor uns nur den anderen der beiden Einträge, haben wir nichts überschrieben, aber jetzt steht je einer da
    if (z.L[i][3]) { z.theirs[e.key] = e.newValue; z.seen = []; z.put = z.late = z.other = null; } else { if (!one) z.both = z.both.concat({ [e.key]: e.newValue }).slice(-9); if (e.oldValue !== z.L[i][2]) theirs(e.oldValue); if (wild || e.oldValue !== z.L[i][2]) z.put = Object.assign({}, z.theirs); }
    z.L = z.L.filter((x, j) => j > i || x[0] !== e.key); if (!z.L.length) setTimeout(() => clash(z, 5), 100);
  }
  // Schreiben beide denselben Text (etwa ein leeres Spielkonto), gibt es dafür nur eine Meldung, und wir hielten sie für unsere (both). Ob es der des anderen war, zeigt WAY
  const whose = (z, put) => put && !traced(put) && z.both.map(o => Object.assign({}, put, o)).find(traced) || put;
  function clash(z, more) {
    const { keys, half } = z; if (z.L.length || sent[keys[0]] !== z) return;
    // late: Firefox nennt nicht, was wirklich dort stand. Steht am Ende unseres da, ist weg, was wir seit unserem letzten Schreiben vom anderen gehört haben
    const own = half ? shows(half, z.half0) : z.own, is = view(keys), put = whose(z, z.put || (half || z.late && keys.every(k => is[k] === own[k])) && z.theirs), other = put && keys.some(k => is[k] !== own[k] && is[k] !== put[k]);
    if (other && keys.length > 1 && !whole() && more) return void setTimeout(() => clash(z, more - 1), 100);
    delete sent[keys[0]]; if (other && Date.now() - z.t > 60000) return;
    const w = way(is), L = z.seen.filter(o => !w.has(sum(o))); if (!L.length && put && !(keys.length < 2 && traced(put))) L.push(put);   // bei einzelnen Einträgen weiß way genau, was fehlt
    for (const put of L) lost.push({ keys, me: half || apps.cc, raw: !half, knew: half ? z.half0 : z.knew, past: z.past, own, put, log: z.log, last: half && z.last, line: half ? half.line : z.line }); if (L.length && self.mend) self.mend();
  }
  // Ist zu diesem Eintrag (ohne Angabe: zu irgendeinem) noch etwas offen? sure: Nur, wenn schon feststeht, dass etwas fehlt
  const pending = (k, sure) => !deaf() && (k ? [sent[keysOf(k)[0]]] : Object.values(sent)).some(z => z && (!sure && z.L.length || z.put || z.half) && (!k || Date.now() - z.t < 60000));
  // Ein Fenster hört nie, was es selbst schreibt. Ein leeres daneben hört alles: von den Apps, vom Hub und aus den anderen Tabs
  function ear() {
    const f = document.createElement("iframe"), on = () => { try { const w = f.contentWindow, S = w.localStorage; if (!heard.has(S)) { heard.add(S); w.addEventListener("storage", hear); } } catch (e) {} };
    f.style.display = "none"; f.addEventListener("load", on); document.body.append(f); on();
  }
  const alive = a => (document.getElementById("panel-" + a.id) || {}).contentWindow === a.w, strange = () => Object.values(apps).some(a => alive(a) && a.line !== now());
  const renew = () => { clearTimeout(renew.t); renew.t = setTimeout(() => { if (strange()) dispatchEvent(new CustomEvent("hfh:acct-applied", { detail: { keys: [], auto: true } })); }, 100); };
  const texts = app => new Map(Object.keys(localStorage).filter(k => KEYS[app].test(k)).map(k => [k, get(k)]));
  function listen(app, w, was) {
    const S = w.Storage.prototype, { getItem } = S, re = KEYS[app], mine = (s, k) => s === w.localStorage && re.test(k);
    // start = was sie vielleicht schon gelesen hat, bevor hier jemand mithört. Läuft ihr erstes Skript schon, war es das, was beim Neuladen dastand (was)
    const start = was || texts(app), knows = new Map(w.document.scripts.length ? start : []), me = apps[app] = { id: app, w, knows, ids: {}, log: get(IDS), line: (l => moving ? -1 : l)(now()) }, learn = (k, v) => { knows.set(k, v); start.delete(k); };
    heard.add(S);
    const known = q => (knows.has(q) ? knows : start).get(q) ?? null, tell = L => { lost.push(L); try { if (self.mend) self.mend(); } catch (e) { setTimeout(() => { throw e; }); } return L.done; };   // ein Fehler hier darf die App nicht aufhalten
    // Ein Wechsel des Spielkontos schreibt beide Einträge mehrmals in einem Zug. Zusammengeführt wird danach, von dem Stand vor dem ersten aus
    const pair = () => {
      if (writing && writing.me === me) return writing; const z = writing = { me, keys: PAIR, knew: {}, put: view(PAIR), sum: seal(), did: {}, last: latest[PAIR[0]] && Object.assign({}, latest[PAIR[0]]) }; for (const q of PAIR) z.knew[q] = known(q);
      Promise.resolve().then(() => { writing = null; written(z); }); return z;
    };
    S.getItem = function (k) {
      let v = getItem.apply(this, arguments); if (mine(this, k)) {
        const s = PAIR.includes(k) && sent[PAIR[0]]; if (s && !whole()) v = (s.half ? shows(s.half, s.half0) : good || { [k]: v })[k];   // ein Eintrag von hier, einer vom anderen Tab: Bis das geklärt ist (clash), sieht sie beim Neuladen, was sie vorher zeigte
        learn(k, v); if (k === PAIR[1]) { me.ids = {}; me.log = get(IDS); } } return v;
    };
    for (const name of ["setItem", "removeItem"]) { const f = S[name]; S[name] = function (k, v) {
      if (!mine(this, k)) return f.apply(this, arguments); if (me.line !== now()) return renew();
      const text = name === "setItem" ? String(v) : null, z = PAIR.includes(k) ? pair() : { did: {} }, l = latest[k], put = get(k);
      if (text === null && put !== null) { if (!me.gone) { me.gone = {}; setTimeout(() => { me.gone = null; }, 0); } me.gone[k] = put; }
      // Alles andere kommt schon zusammengeführt in den Speicher. Stünde der Stand dieser App auch nur kurz allein da, hielte ihn ein anderer Tab für vollständig
      if (!z.keys && put !== known(k) && tell({ keys: [k], me, knew: { [k]: known(k) }, own: { [k]: text }, put: { [k]: put }, last: l && Object.assign({}, l) })) return void learn(k, text);
      const undo = announce(k, text, [], z.keys ? null : { [k]: known(k) }); try { f.apply(this, arguments); learn(k, text); z.did[k] = 1; } catch (e) { undo(); z.full = true; throw e; }
    }; }
  }
  function shows(me, was) { const o = {}; for (const k in was) o[k] = me.knows.has(k) ? me.knows.get(k) : was[k]; return o; }
  function written(z) {
    const { me, keys, knew, put, last } = z, same = keys.every(k => put[k] === knew[k]), s = sent[keys[0]], gone = me.gone || {};
    if (keys[0] in gone && get(keys[0]) === null) {   // „Alles zurücksetzen“ im CC-Simulator: Das gilt auch für, was er noch nicht kannte. hub/account.js macht eine Sicherung daraus
      for (const k in gone) if (get(k) !== null) { announce(k, null); set(k, null); me.knows.set(k, null); }
      stamp([], put); lost.push({ gone, line: me.line }); if (self.mend) self.mend(); return;
    }
    if (z.full) { for (const k of keys.concat(keys)) { announce(k, put[k]); set(k, put[k]); me.knows.set(k, knew[k]); } return; }   // Speicher voll: Passte nur einer der beiden hinein, stünde ein Spielkonto im anderen
    if (s && (s.half || !same && z.sum !== null && z.sum !== sum(put))) {
      const first = !s.half; if (first) { s.half = me; s.half0 = knew; s.last = last; s.saw = {}; } for (const k in z.did) if (!(k in s.saw)) s.saw[k] = put[k]; if (first) rest(s, 4); return;
    }
    stamp([], knew); if (!same) { lost.push({ keys, me, knew, own: shows(me, knew), put, last }); if (self.mend) self.mend(); }
  }
  // Meist fehlte nur noch wenig: Passt der andere Eintrag gleich darauf zur Prüfsumme, ist klar, was dort stand. Sonst weiß es erst clash
  function rest(s, ms) {
    if (!s.half || sent[s.keys[0]] !== s) return; const put = {}; for (const k of s.keys) put[k] = k in s.saw ? s.saw[k] : get(k);
    if (get(SUM) !== sum(put)) return void (ms < 100 && setTimeout(() => rest(s, ms * 2), ms));
    lost.push({ keys: s.keys, me: s.half, knew: s.half0, own: shows(s.half, s.half0), put, last: s.last }); s.half = null; if (self.mend) self.mend();
  }
  // Mithören muss er, bevor die App ihren Stand liest: sobald ihr Rahmen da ist (dessen leeres Fenster behält sie), und nach jedem Neuladen wieder. In Safari
  // kommt er danach erst hinein, wenn ihr erstes Skript schon lief
  function join(f) {
    const app = (/^panel-(\w+)$/.exec(f.id || "") || [])[1]; let was; if (!KEYS[app]) return;
    const look = more => {
      try { const w = f.contentWindow; if (!heard.has(w.Storage.prototype)) { listen(app, w, was); was = null; w.addEventListener("pagehide", () => { was = texts(app); look(500); }); return; } } catch (e) {}
      if (more) setTimeout(() => look(more - 1), more > 300 ? 0 : 50);
    };
    look(0); f.addEventListener("load", () => look(0));
  }
  function follow() {
    if (following) return; following = true; base = sum();
    // Blätter von Fenstern, die es längst nicht mehr gibt: über eine Stunde alt, oder mehr als die 16 jüngsten
    sheets().map(k => [sheet(k, L => L[1]) || 0, k]).sort((a, b) => b[0] - a[0]).forEach((x, i) => { if (i > 15 || !(x[0] > Date.now() - 36e5)) set(x[1], null); });
    now(); moving = false; ear(); const main = document.getElementById("main"), open = main.querySelectorAll("iframe"); open.forEach(f => join(f));
    new MutationObserver(L => { for (const m of L) m.addedNodes.forEach(f => join(f)); }).observe(main, { childList: true });
    if (open.length) window.HFHShell.reloadFrames();   // was sie bis jetzt gelesen haben, weiß hier niemand
  }

  const was = known();
  const self = window.HFHAccount = {
    ready: Promise.resolve(), me: null, user: null, get on() { return on; }, tile, card: () => on ? tile(T()[0], T()[3]) : "", close() {}, open: msg => go(a => a.open(msg)), sync: () => go(a => a.sync()),
    checkHash() { const h = location.hash; if (!/^#account/.test(h)) return false; go(a => a.checkHash(h)); return true; },
    android: { offer(c) { caps.push(c); start(); }, profileKey: () => null },
    apps, alive, lost, mend: null, follow, stamp, whole, announce, pending, sum, way, fresh, strange, line: now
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
