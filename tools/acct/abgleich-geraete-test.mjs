// Konto-Abgleich mit mehreren Geräten (23.12.2026): hub/login.js, hub/account.js und functions/api/acct laufen hier echt und zusammen. Nachgebaut sind Uhr,
// Netz, Browser, Datenbank und die Apps im Rahmen: Sie halten ihren Stand im Speicher und schreiben ihn bei jeder Änderung ganz zurück, wie die echten.
// Geprüft wird: Keine Änderung verschwindet still, Gelöschtes bleibt weg, nichts landet im falschen Konto, am Ende zeigen alle Geräte dasselbe.
//   node tools/acct/abgleich-geraete-test.mjs [Hub-Ordner] [Teil des Namens]   die Szenen, etwa eine Minute
//   node tools/acct/abgleich-zufall-test.mjs [Hub-Ordner]                      die Zufallsläufe, noch eine
//   node tools/acct/abgleich-geraete-test.mjs <Hub-Ordner> lauf <Startwert> [alt|konten|prozesse]   ein Zufallslauf mit seinem Ablauf (alt = mit einem Gerät früherer Fassung, konten = mit mehreren Spielkonten)
//   node tools/acct/abgleich-zweifenster-test.mjs [Hub-Ordner]                 Zufallsläufe mit zwei Fenstern auf einem langsamen Computer, noch eine
//   node tools/acct/abgleich-geraete-test.mjs <Hub-Ordner> lauf <Startwert> haengt|traeger|hart     einer davon mit seinem Ablauf
//   node tools/acct/abgleich-geraete-test.mjs <Hub-Ordner> fenstersuche <von> <Anzahl> [Art]        neue suchen: nennt die roten
import vm from "node:vm";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const HUB = path.resolve(process.argv[2] || fileURLToPath(new URL("../..", import.meta.url))), mod = p => pathToFileURL(path.join(HUB, p)).href;
const { fakeD1, sha256 } = await import(mod("tools/client/d1.mjs"));
const [LOGIN, ANDROID, KONTO] = ["hub/login.js", "hub/android-sync.js", "hub/account.js"].map(f => new vm.Script(fs.readFileSync(path.join(HUB, f), "utf8"), { filename: f }));
const SITE = "https://fly-high-hub.pages.dev", U1 = "d111111111111111111", U2 = "d222222222222222222", S = 1000, MIN = 60 * S, STD = 60 * MIN;
const TB = "hfhtools:teams", OWN = "hfh:own", PINS = "hfh:pins", CC = "hfh-cc-sim-v1:profiles", KONTEN = "hfh-cc-sim-v1:accounts";
let bad = 0, inst = 0, uhr = Date.parse("2026-12-23T12:00:00Z"), nr = 0;
const ok = (c, t) => { console.log((c ? "ok   " : "FAIL ") + t); if (!c) bad++; }, J = JSON.stringify, parse = t => { try { return JSON.parse(t); } catch { return null; } };
Date.now = () => Math.floor(uhr);   // auch der Dienst geht nach der nachgebauten Uhr
const verschluckt = new Set(); process.on("unhandledRejection", e => verschluckt.add(String(e && e.message || e)));   // im Browser stünde das nur in der Konsole

// So glich hub/account.js bis zum 23.12.2026 ab, auf das Nötige gekürzt. Solche Fassungen laufen in offenen Tabs und installierten Apps noch weiter.
const HASH = `function hash(s) { if (s === null || s === undefined) return ""; let h1 = 0x811c9dc5, h2 = 0x01000193 ^ s.length;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = Math.imul(h2 ^ c, 2246822519) + (h2 >>> 13); }
  return (h1 >>> 0).toString(36) + "." + (h2 >>> 0).toString(36) + "." + s.length.toString(36); }`;
const FRUEHER = new vm.Script(`(() => { ${HASH}
  const META = "hfh:acct", ls = localStorage, tracked = k => /^(hfh|peak\\.|pk-pts-)/.test(k) && !/^hfh:acct/.test(k);
  const read = () => Object.assign({ uid: "", rev: 0, h: {}, t: 0 }, JSON.parse(ls.getItem(META) || "{}")), save = () => ls.setItem(META, JSON.stringify(meta));
  let meta = read(), user = null, busy = Promise.resolve(); const queue = f => (busy = busy.then(f, f)), seen = () => document.visibilityState === "visible";
  const api = async (p, body) => { const r = await fetch("/api/acct/" + p, body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : {}); if (!r.ok) throw new Error("http_" + r.status); return r.json(); };
  const note = (k, v) => { if (v === null) delete meta.h[k]; else meta.h[k] = hash(v); }, put = (k, v) => v === null ? ls.removeItem(k) : ls.setItem(k, v);
  const changes = () => { const out = []; for (const k of Object.keys(ls).filter(tracked)) { const v = ls.getItem(k); if (v.length <= 1e6 && hash(v) !== meta.h[k]) out.push({ k, v }); }
    for (const k in meta.h) if (ls.getItem(k) === null) out.push({ k, v: null }); return out; };
  async function pull() { const r = await api("sync?since=" + meta.rev), got = [];
    for (const { k, v } of r.items) { const lv = ls.getItem(k); if (lv === v) note(k, v); else if (lv === null ? !(k in meta.h) : hash(lv) === meta.h[k]) { put(k, v); got.push(k); note(k, v); } }
    meta.rev = r.rev; save(); return got; }
  async function push() { const items = changes(); if (!items.length) return; const r = await api("sync", { items }); items.forEach(i => note(i.k, i.v)); if (r.prev === meta.rev) meta.rev = r.rev; save(); }
  const sync = auto => queue(async () => { if (!user) return; try { const got = await pull(); await push(); if (got.length) dispatchEvent(new CustomEvent("hfh:acct-applied", { detail: { keys: got, auto } })); } catch (e) {} });
  api("me").then(r => { user = r.user; if (!user) return; if (meta.uid !== user.id) { meta = { uid: user.id, rev: 0, h: {}, t: 0 }; save(); } return sync(true); }).catch(() => {});
  let t = 0; addEventListener("storage", e => { if (e.key && tracked(e.key)) { clearTimeout(t); t = setTimeout(() => user && seen() && queue(() => push().catch(() => {})), 1500); } if (e.key === META) meta = read(); });
  setInterval(() => user && seen() && queue(() => push().catch(() => {})), 5000); setInterval(() => user && seen() && sync(false), 90000);
  document.addEventListener("visibilitychange", () => { if (!user) return; if (seen()) return sync(true); const items = changes(), body = JSON.stringify({ items });
    if (items.length && body.length < 60000) fetch("/api/acct/sync", { method: "POST", keepalive: true, headers: { "content-type": "application/json" }, body }).catch(() => {}); });
})()`, { filename: "frueher.js" });

// ---------- Die Welt: ein Dienst, mehrere Browser ----------
const spieler = (id, lv = 80) => id ? { id, lv, skill: { S1: 1, S2: 1, S3: 1, S4: 1 }, memory: null } : null;
const ccTeam = (...ids) => ({ slots: Object.fromEntries([1, 2, 3, 4, 5, 6].map((n, i) => [n, spieler(ids[i])])), libero: null, bench: [], coach: { id: null, target: "random" }, setterSlot: "auto" });
const profil = () => ({ teams: [1, 2, 3, 4].map(i => ({ name: "Team " + i, team: ccTeam() })), cur: 0, roster: {}, cheer: { 1: 0, 2: 0 }, coll: { def: 0, lv: {} }, bstar: {}, coachCfg: {}, coaches: [] });
const ohneCur = t => J(parse(t), (k, v) => k === "cur" ? undefined : v);
const APPS = {   // was die Apps beim Laden lesen und bei jeder Änderung ganz schreiben
  wiki: { [TB]: () => ({ cur: 0, list: [{ name: "Team 1", slots: {}, libero: null, bench: {}, coach: null }] }) },
  cc: { [CC]: () => ({ mine: profil(), lab: profil(), best: { teams: [], fest: "b".repeat(300) } }), "hfh-cc-sim-v1:teamName": () => "Team 1", "hfh-cc-sim-v1:runs": () => 100 }
};
async function welt() {
  const jobs = [], { db, raw, count } = fakeD1({ slow: false }), env = { ACCOUNTS_DB: db, DISCORD_CLIENT_ID: "42", DISCORD_CLIENT_SECRET: "x" };
  const { onRequest } = await import(mod("functions/api/acct/[[path]].js") + "?" + ++inst); let offen = 0;
  const W = { raw, count, anfragen: [], sicherungen: [], geraete: [] };
  const ruf = async (tok, url, o = {}) => { offen++; try { return await onRequest({ env, request: new Request(SITE + url, { method: o.method || "GET", body: o.body, headers: { ...o.headers, ...(o.body && { "content-length": String(Buffer.byteLength(o.body)) }), cookie: "hfh_s=" + tok, origin: SITE } }) }); } finally { offen--; } };
  const ruhe = async () => { for (let i = 0; i < 4; i = offen ? 0 : i + 1) await new Promise(r => setImmediate(r)); };
  const spaeter = (f, ms, tab, wieder, meldung) => { jobs.push({ id: ++nr, nach: nr, t: uhr + Math.max(1, ms || 0), f, tab, ms: wieder && Math.max(1, ms), meldung }); return nr; }, drop = id => { const i = jobs.findIndex(j => j.id === id); if (i >= 0) jobs.splice(i, 1); };
  W.warte = async ms => { const ziel = uhr + ms; await ruhe();
    const vor = (x, j) => !j || x.t < j.t || x.t === j.t && x.nach < j.nach;
    for (;;) { let j = null; for (const x of jobs) if (!(x.tab && x.tab.starr) && vor(x, j)) j = x; if (!j || j.t > ziel) break;
      if (j.tab && !j.meldung && !j.dran) { let m = null; for (const x of jobs) if (x.meldung && x.tab === j.tab && vor(x, m)) m = x; if (m) { Object.assign(j, { t: m.t, nach: m.nach + 0.5, dran: true }); continue; } }   // beschäftigt: ein Wecker kommt erst zwischen zwei Meldungen dran
      uhr = Math.max(uhr, j.t); if (j.ms) Object.assign(j, { t: uhr + j.ms, nach: j.id, dran: false }); else jobs.splice(jobs.indexOf(j), 1); if (!j.tab || j.tab.lebt) { j.f(); await ruhe(); } else drop(j.id); }
    uhr = ziel; };
  W.nutzer = (uid, created = 1) => raw.prepare(`INSERT INTO users (id, name, avatar, created, seen) VALUES (?, 'Test', '', ?, 1)`).run(uid, created);
  W.konto = (k, uid = U1) => raw.prepare(`SELECT v FROM items WHERE uid = ? AND k = ?`).get(uid, k)?.v ?? null;
  W.alles = (uid = U1) => raw.prepare(`SELECT k, v FROM items WHERE uid = ? AND v IS NOT NULL ORDER BY k`).all(uid);
  W.rev = (uid = U1) => raw.prepare(`SELECT rev FROM users WHERE id = ?`).get(uid).rev;
  W.auto = () => W.sicherungen.filter(b => b.label.startsWith("⇄"));   // die legt der Abgleich an, wenn zwei Geräte dasselbe geändert haben
  await ruf("x".repeat(40), "/api/acct/me"); W.nutzer(U1); W.nutzer(U2);

  W.geraet = async (name, { geht = 0, sprache = "de", uid = U1, frueher = false, platz = 5e6, daten = {}, apps = ["wiki", "cc"], antwort = "acc", auf = true, traege = 0, schutz = false, prozesse = false, safari = false, taub = false } = {}) => {
    const M = new Map(Object.entries(daten)), G = { name, M, tabs: [], netz: true, hin: 0, her: 0, verliert: 0, doppelt: 0, antwort, frueher, platz, hinweise: [], fragen: [], apps, traege, schutz, prozesse, safari, taub };
    const belegt = M => { let n = 0; for (const [k, v] of M) n += k.length + v.length; return n; }, lege = (M, k, v) => { if (v === null) M.delete(k); else M.set(k, v); };
    // von = das Dokument, das schreibt: Der Browser meldet eine Änderung allen anderen Dokumenten, in jedem Tab. traege = so viele Millisekunden braucht ein
    // Tab für jede Meldung. Im Speicher steht dann schon der letzte Stand, während er noch die erste hört: Wie in Chrome, wenn er gerade beschäftigt ist
    // prozesse = jeder Tab hat seinen eigenen, mit seiner Abschrift des Speichers (T.M). Was ein anderer schreibt, steht dort etwas später, jeder Eintrag
    // für sich (nach je 3 ms, oder prozesse = so viele). Bis der Browser es bestätigt (T.eigen), geht vor, was der Tab selbst geschrieben hat. Am Ende gilt
    // die Reihenfolge beim Browser (M). T.zaeh = dieser Tab stockt: Seine Stände kommen so viele ms nach dem beim Browser an, was er dazu unter hfh:acct schreibt
    G.setze = (k, v, von, T = von?.T) => {
      const S = T ? T.M : M, vorher = S.get(k) ?? null; if (v !== null) v = String(v); if (v === vorher) return;
      lege(S, k, v); if (v !== null && belegt(S) > G.platz) { lege(S, k, vorher); throw new Error("QuotaExceededError"); }
      const sag = (t, alt) => { for (const d of t.dokumente()) if (d !== von) { const f = () => { for (const f of d.hoert) f({ key: k, oldValue: alt, newValue: v }); }; if (G.traege) spaeter(f, (t.frei = Math.max(t.frei || 0, uhr) + G.traege) - uhr, t, false, true); else setImmediate(f); } };
      if (S === M) { for (const t of G.tabs) sag(t, vorher); return; }
      T.eigen[k] = (T.eigen[k] || 0) + 1; spaeter(() => { const alt = M.get(k) ?? null; lege(M, k, v);
        for (const t of G.tabs) spaeter(() => { if (t === T) t.eigen[k]--; else if (!t.eigen[k]) lege(t.M, k, v); if (alt !== v) sag(t, alt); }, (t.post = Math.max(t.post || 0, uhr) + (+G.prozesse > 1 ? G.prozesse : 3)) - uhr); }, 1 + (T.zaeh && !/^hfh:acct/.test(k) ? T.zaeh : 0));
    };
    G.anmelden = async u => { G.uid = u; G.tok = (name + u + ++nr).replace(/\W/g, "").padEnd(40, "s"); raw.prepare(`INSERT INTO sessions (th, uid, created, expires) VALUES (?, ?, 1, 9e15)`).run(await sha256(G.tok), u); };
    G.auf = async ohneHub => { const T = await tab(G); G.tabs.push(T); await T.start(ohneHub); return T; };   // ohneHub = nur diese App, unter ihrer eigenen Adresse geöffnet
    Object.defineProperty(G, "tab", { get: () => G.tabs.find(t => t.sichtbar) || G.tabs[0] });
    G.lies = k => parse(M.get(k) ?? null); G.uhr = () => uhr + geht; G.sprache = sprache;
    if (uid) await G.anmelden(uid); W.geraete.push(G); if (auf) await G.auf(); return G;
  };
  async function tab(G) {
    const T = { G, M: G.prozesse ? new Map(G.M) : G.M, eigen: {}, lebt: true, sichtbar: true, starr: false, rahmen: {}, ohren: [] }, shell = { T, hoert: [] }, on = {}, doc = {}, wach = [];
    T.dokumente = () => [shell, ...T.ohren, ...Object.values(T.rahmen).map(r => r.contentDocument)];
    const el = () => { const e = { style: {}, dataset: {}, isConnected: true, classList: { s: new Set(), add(x) { this.s.add(x); }, remove(x) { this.s.delete(x); }, toggle() {}, contains(x) { return this.s.has(x); } }, addEventListener() {}, setAttribute() {}, removeAttribute() {}, appendChild() {}, append() {}, remove() {}, focus() {},
      set innerHTML(h) { this.html = h; if (this.id === "acctToast") G.hinweise.push(h.replace(/<button[^]*$/, "").replace(/<[^>]+>/g, "").replace(/&quot;/g, '"')); }, get innerHTML() { return this.html || ""; }, querySelector: q => q === "[data-c]" ? null : el(),
      querySelectorAll(q) { if (q !== "[data-c]") return []; G.fragen.push(this.html); if (G.antwort === "später") return [{ dataset: { c: "dev" }, addEventListener: (_, f) => { G.klick = f; } }]; return G.antwort ? [{ dataset: { c: G.antwort }, addEventListener: (_, f) => queueMicrotask(f) }] : []; } }; return e; };
    const main = { querySelectorAll: () => Object.values(T.rahmen) }, schauen = []; let gleich = null;   // schauen: wer wissen will, wenn eine App dazukommt (MutationObserver)
    const dokument = { get visibilityState() { return T.sichtbar ? "visible" : "hidden"; }, get hidden() { return !T.sichtbar; }, hasFocus: () => T.sichtbar, createElement: t => t === "iframe" ? ohr() : el(), getElementById: id => id === "main" ? main : T.rahmen[id] || null, body: el(), addEventListener: (t, f) => (doc[t] ||= []).push(f),
      head: { append: s => spaeter(() => { (/account/.test(s.src) ? KONTO : ANDROID).runInContext(T.w); s.onload(); }, 1, T) } };   // das holt hub/login.js nach
    const store = new Proxy({}, { ownKeys: () => [...T.M.keys()], getOwnPropertyDescriptor: (_, k) => T.M.has(k) ? { value: T.M.get(k), enumerable: true, configurable: true } : undefined,
      get: (_, p) => ({ getItem: k => T.M.get(k) ?? null, setItem: (k, v) => G.setze(k, v, shell), removeItem: k => G.setze(k, null, shell) })[p] });
    const ohr = () => { const d = { T, hoert: [] }; T.ohren.push(d); return Object.assign(el(), { contentWindow: { localStorage: store, addEventListener: (t, f) => t === "storage" && !G.taub && d.hoert.push(f) } }); };   // ein leeres Fenster neben den Apps
    T.ende = new Promise(f => { T.aus = f; });   // Eine Sperre gilt für alle Tabs eines Browsers. Schließt der Tab, der sie hält, ist sie frei
    const nie = new Promise(() => {}), dauert = ms => ms ? new Promise(r => spaeter(r, ms)) : null;
    const bytes = t => new TextEncoder().encode(t || "").length;
    const holen = async (url, o = {}) => {
      if (!/^\/api\/acct\//.test(url)) return new Response("{}", { status: 404 });
      const keep = !!o.keepalive, tok = G.tok || ""; if (keep && bytes(o.body) > 65536) throw new TypeError("keepalive");
      if (!G.netz) throw new TypeError("Failed to fetch");
      const body = o.body && parse(o.body); W.anfragen.push({ g: G.name, t: uhr, m: o.method || "GET", url, body, keep, bytes: bytes(o.body) });
      await dauert(G.hin); if (!T.lebt && !keep) return nie;
      if (/\/backups$/.test(url) && body) W.sicherungen.push(body);
      let r = body && W.lehntAb?.test(url) ? new Response('{"error":"too_big"}', { status: 413, headers: { "content-type": "application/json" } }) : await ruf(tok, url, o); if (W.sag) { const a = await r.clone().json().catch(() => ({})), z = v => [...nummern(v)].map(x => x % 1000).join("."); W.sag(`    ${G.name} ${G.tabs.indexOf(T) + 1} ${o.method || "GET"} ${url.slice(10).replace(/&uid=\w+|&dev=\w+/g, "")} ${body?.items ? `ab ${body.since} Nr. ${body.n}: ` + body.items.map(i => i.k.slice(-8) + " " + (i.v === null ? "weg" : z(i.v))).join(", ") : ""} → ${r.status} Stand ${a.rev} ${a.ok === false ? "abgelehnt " : ""}${(a.items || []).map(i => i.k.slice(-8) + " " + (i.v === null ? "weg" : z(i.v))).join(", ")}`); }
      if (G.doppelt > 0) { G.doppelt--; r = await ruf(tok, url, o); }
      if (G.verliert > 0) { G.verliert--; throw new TypeError("Failed to fetch"); }
      await dauert(W.bremse?.(T, url) ?? G.her); if (!T.lebt) return nie;
      if (T.starr) await new Promise(f => wach.push(f));   // ein weggelegtes Handy bekommt die Antwort erst, wenn es wieder da ist
      return r;
    };
    class Uhr extends Date { constructor(...a) { super(...a.length ? a : [G.uhr()]); } static now() { return Math.floor(G.uhr()); } }
    const w = { document: dokument, localStorage: store, sessionStorage: { getItem: () => null }, navigator: { userAgent: "Test", onLine: true, locks: { request: (_, f) => { const p = (G.sperre || Promise.resolve()).then(() => T.lebt ? f() : nie); G.sperre = Promise.race([p, T.ende]).catch(() => {}); return p; } } }, Event: class { constructor(type) { this.type = type; } }, MutationObserver: class { constructor(f) { this.f = f; } observe() { schauen.push(this.f); } }, location: { hostname: "fly-high-hub.pages.dev", hash: "" }, console, Date: Uhr, CustomEvent: class { constructor(type, o) { Object.assign(this, { type }, o); } },
      // In der früheren Fassung muss man dafür selbst auf „Neu laden“ tippen. Hier tut man das immer: Sonst schreibt die App einen Stand zurück, den nur sie noch hat.
      dispatchEvent: e => { if (e.type === "hfh:acct-applied" && (e.detail.auto || G.frueher)) T.neuLaden(); }, addEventListener: (t, f) => t === "storage" ? shell.hoert.push(f) : (on[t] ||= []).push(f), hfhHubLang: () => G.sprache, HFHShell: { reloadFrames: () => T.neuLaden() },
      setTimeout: (f, ms) => gleich && !ms ? gleich.push(f) : spaeter(f, ms, T), setInterval: (f, ms) => spaeter(f, ms, T, true), clearTimeout: drop, clearInterval: drop, fetch: holen };
    w.window = w; T.w = vm.createContext(w);
    // Eine App im Rahmen: liest beim Laden ihren Stand, ändert ihn im Speicher und schreibt ihn ganz zurück. Jede Seite hat ihr eigenes Fenster mit eigenem Storage
    const lade = app => {
      const id = "panel-" + app, neu = !T.rahmen[id], f = T.rahmen[id] ||= { id, tagName: "IFRAME", geladen: [], addEventListener: (t, h) => f.geladen.push(h) }, d = { T, hoert: [], geht: [], app: {}, scripts: [] }, vorher = f.contentDocument;
      class Storage { getItem(k) { return T.M.get(k) ?? null; } setItem(k, v) { G.setze(k, v, d); } removeItem(k) { G.setze(k, null, d); } }
      const S = new Storage(); gleich = []; for (const h of vorher?.geht || []) h();   // was hub/login.js dabei sofort bestellt, läuft vor dem ersten Skript der neuen Seite
      f.contentDocument = d; f.contentWindow = { document: d, Storage, localStorage: S, addEventListener: (t, h) => (t === "storage" ? d.hoert : d.geht).push(h) };
      if (neu) for (const h of schauen) h([{ addedNodes: [f] }]); const L = gleich, spät = G.safari && !neu, fertig = () => { for (const h of doc.load || []) h({ target: f }); for (const h of f.geladen) h(); }; gleich = null; if (!spät) for (const h of L) h();
      for (const k in APPS[app]) d.app[k] = parse(S.getItem(k)) || APPS[app][k](); if (app === "cc") d.konten = parse(S.getItem(KONTEN)) || { cur: "a1", list: [{ id: "a1", name: "" }], data: {} };
      d.lies = k => parse(S.getItem(k)); d.setze = (k, v) => S.setItem(k, v); d.schreib = () => { for (const k in d.app) d.setze(k, J(d.app[k])); };
      if (app === "cc" && G.schutz) d.hoert.push(e => { if ((e.key === CC || e.key === KONTEN) && e.newValue && ohneCur(e.newValue) !== ohneCur(e.oldValue)) d.fremd = true; });
      if (spät) { d.scripts.push(1); spaeter(() => { for (const h of L) h(); fertig(); }, 40, T); } else fertig();   // Safari lässt die Hülle beim Neuladen erst hinein, wenn die Seite schon gelesen hat
    };
    T.app = app => T.rahmen["panel-" + app].contentDocument; T.lade = lade;
    T.neuLaden = () => { T.geladen = (T.geladen || 0) + 1; for (const id in T.rahmen) { const dran = () => T.frei > uhr ? spaeter(dran, T.frei - uhr, T) : lade(id.slice(6)); spaeter(dran, 150, T); } };   // erst was schon wartet, dann die neue Seite
    T.start = async ohneHub => { if (!ohneHub) { (G.frueher ? FRUEHER : LOGIN).runInContext(T.w); await W.warte(5); } for (const a of ohneHub ? [ohneHub] : G.apps) lade(a); await ruhe(); };
    const sicht = async () => { for (const f of doc.visibilitychange || []) f(); await ruhe(); };
    T.weg = async starr => { if (!T.sichtbar) return; T.sichtbar = false; await sicht(); T.starr = !!starr; };
    T.da = async () => { if (T.sichtbar) return; T.starr = false; while (wach.length) wach.shift()(); T.sichtbar = true; await sicht(); };
    // Der Browser schließt den Tab: Zuerst kommt pagehide, danach gilt er als unsichtbar. Manche halten es umgekehrt, und bei einem Tab im Hintergrund kommt nur pagehide
    T.zu = async () => { const geht = () => { for (const f of on.pagehide || []) f({}); }, weg = () => { T.sichtbar = false; for (const f of doc.visibilitychange || []) f(); }; for (const f of !T.sichtbar ? [geht] : Math.floor(uhr) % 2 ? [weg, geht] : [geht, weg]) f(); await null; T.lebt = false; T.aus(); G.tabs.splice(G.tabs.indexOf(T), 1); await ruhe(); };
    T.melde = async (t, e = {}) => { for (const f of on[t] || []) f(e); await ruhe(); };
    return T;
  }
  return W;
}

// ---------- Ein Mensch benutzt die Apps ----------
// Jede Änderung trägt eine eigene Zahl (Marke). Wer etwas ersetzt oder löscht, das er vor sich sieht, gibt dessen Marke auf; alle anderen müssen am Ende
// noch da sein: im Konto oder, wenn zwei Geräte dasselbe geändert haben, in einer Sicherung.
let marke = 900000000;
const frisch = (B, alt) => { const m = ++marke; if (alt) B.lebt.delete(alt); B.lebt.add(m); return m; };
const buch = () => ({ lebt: new Set(), tot: new Set(), wo: new Map() });   // wo: in welchem Spielkonto (Name) eine Marke entstand
const imCC = T => { if (T.app("cc").fremd) T.lade("cc"); return T.app("cc"); };   // hat er gehört, dass ein anderes Fenster gespeichert hat, lädt der erste Klick ihn neu (foreign in cc/index.html)
const offen = d => d.konten.list.find(a => a.id === d.konten.cur).name;   // Name des Spielkontos, das der CC-Simulator gerade zeigt
const auf = {   // T = Tab, B = Buch
  tbNeu: async (T, B, name) => { const d = T.app("wiki"), m = frisch(B); d.app[TB].list.push({ name: name || "Team " + (d.app[TB].list.length + 1), slots: { 1: { id: m } }, libero: null, bench: {}, coach: null }); d.schreib(); await null; return m; },
  tb: async (T, B, i, f) => { const d = T.app("wiki"), t = d.app[TB].list[i]; f(t); d.schreib(); await null; },
  tbTausch: async (T, B, i) => { const d = T.app("wiki"), t = d.app[TB].list[i], m = frisch(B, t.slots[1]?.id); t.slots[1] = { id: m }; d.schreib(); await null; return m; },
  tbWeg: async (T, B, i) => { const d = T.app("wiki"), [t] = d.app[TB].list.splice(i, 1), m = t.slots[1]?.id; if (m) { B.lebt.delete(m); B.tot.add(m); } d.app[TB].cur = 0; d.schreib(); await null; return m; },
  cc: async (T, B, i, slot = 1) => { const d = imCC(T), p = d.app[CC].mine, t = p.teams[i].team, m = frisch(B, t.slots[slot]?.id); B.wo.set(m, offen(d)); t.slots[slot] = spieler(m); p.cur = i; d.schreib(); await null; return m; },
  ccStufe: async (T, B, id) => { const d = imCC(T), p = d.app[CC].mine, m = frisch(B, p.roster[id]?.lv > 9e8 ? p.roster[id].lv : 0); B.wo.set(m, offen(d)); p.roster[id] = spieler(id, m); for (const t of p.teams) for (const s in t.team.slots) if (t.team.slots[s]?.id === id) t.team.slots[s].lv = m; d.schreib(); await null; return m; },
  ccNeu: async (T, B) => { const d = imCC(T), p = d.app[CC].mine, m = frisch(B); B.wo.set(m, offen(d)); p.teams.push({ name: "Team " + (p.teams.length + 1), team: ccTeam(m) }); d.schreib(); await null; return m; },
  // ein anderes Spielkonto im CC-Simulator öffnen, auf Wunsch ein neues: Dabei schreibt er mehrmals kurz hintereinander (dort addAccount und switchAccount)
  konto: async (T, neu, name) => { const d = imCC(T), A = d.konten, P = d.app[CC], ab = () => d.setze(KONTEN, J(A)); let id = A.list.map(a => a.id).find(x => x !== A.cur); d.schreib();
    if (neu || !id) { id = "a" + (A.list.length + 1); while (A.list.some(a => a.id === id)) id += "x"; A.list.push({ id, name: name || "Account " + (A.list.length + 1) }); A.data[id] = profil(); ab(); d.schreib(); }
    A.data[A.cur] = P.mine; P.mine = A.data[id]; delete A.data[id]; A.cur = id; d.schreib(); ab(); await null; return id; },
  // „Alles zurücksetzen“ im CC-Simulator (#ioresetY): Er löscht alle seine Einträge, lädt sich neu und schreibt gleich ein leeres Profil. zeichen = er sagt es
  // dem Hub (hfh:acct:reset). → die Marken, die danach nirgends mehr stehen dürften
  zurücksetzen: async (T, B, zeichen = true) => { const S = T.rahmen["panel-cc"].contentWindow.localStorage, L = [...T.M.keys()].filter(k => k.startsWith("hfh-cc-")), da = nummern(L.map(k => T.M.get(k)).join(" ")); for (const m of da) if (B.lebt.delete(m)) B.tot.add(m); if (zeichen) S.setItem("hfh:acct:reset", "1"); for (const k of L) S.removeItem(k); await null; T.lade("cc"); const d = T.app("cc"); d.setze(CC, J(d.app[CC])); await null; return [...da]; },
  frei: async (T, k, f) => { T.G.setze(k, J(f(parse(T.M.get(k) ?? null))), null, T); await null; }   // liest vor dem Schreiben frisch: Meine Karten, Angepinntes
};
const nummern = t => new Set([...String(t).matchAll(/9\d{8}/g)].map(m => +m[0]));
const imKonto = (W, uid) => nummern(W.alles(uid).map(x => x.v).join(" ")), gesichert = W => nummern(J(W.sicherungen));
const fehlt = (W, B, uid) => { const a = imKonto(W, uid), b = gesichert(W); return [...B.lebt].filter(m => !a.has(m) && !b.has(m)); };
// Steht eine Marke in einem anderen Spielkonto als dem, in dem sie entstand?
const verirrt = (W, B) => { const p = parse(W.konto(CC)), a = parse(W.konto(KONTEN)); if (!p || !a) return []; const je = a.list.map(x => [x.name, nummern(J(x.id === a.cur ? p.mine : a.data[x.id]))]); return [...B.wo].filter(([m, wo]) => je.some(([name, L]) => name !== wo && L.has(m))).map(([m]) => m); };
const zurück = (W, B) => { const a = imKonto(W); return [...B.tot].filter(m => a.has(m)); };
// Zeigen alle Geräte, was im Konto steht?
const mit = k => /^(hfh|peak\.|pk-pts-)/.test(k) && !/^(hfh:acct|hfh:scan:handoff$|hfh:konto:cap|hfh3in1:|hfhchat:)/.test(k);
const ungleich = (W, G = W.geraete, uid = U1) => { const K = W.alles(uid), aus = []; for (const g of G) { for (const { k, v } of K) if (g.M.get(k) !== v) aus.push(g.name + ": " + k); for (const k of g.M.keys()) if (mit(k) && !K.some(x => x.k === k)) aus.push(g.name + ": nur hier " + k); } return aus; };
const teams = t => (parse(t)?.list || []).map(x => x.name), ccTeams = t => parse(t).mine.teams;
// Welches Team steht in welchem Spielkonto?
const jeKonto = (p, a) => J(a.list.map(x => x.id).sort().map(id => [id, (id === a.cur ? p.mine : a.data[id]).teams.map(t => t.name + " " + (t.team.slots[1]?.id % 1000 || "leer")).join(", ")]));
const kurz = a => a.length ? " (" + a.slice(0, 4).join(", ") + ")" : "";
async function ausklingen(W) {   // alle Geräte sind wieder da (die frühere Fassung fragt nach einem Start ohne Netz erst beim nächsten Öffnen wieder nach)
  for (let r = 0; r < 2; r++) for (const g of W.geraete) { g.netz = true; g.verliert = g.doppelt = 0; if (g.frueher && !r) for (const t of [...g.tabs]) await t.zu(); if (!g.tabs.length) await g.auf(); for (const t of g.tabs) await t.da(); await W.warte(200 * S); } }
function prüfe(W, B, t, { hinweis = false, sicherungen = 0 } = {}) {
  const weg = fehlt(W, B), un = ungleich(W), her = zurück(W, B), hin = W.geraete.flatMap(g => g.hinweise).filter(h => /Sicherungen|Backups/.test(h));
  ok(!weg.length && !un.length && !her.length && W.auto().length === sicherungen && !!hin.length === hinweis,
    t + (weg.length ? ` · verloren: ${weg.length}` : "") + (un.length ? " · verschieden:" + kurz(un) : "") + (her.length ? ` · wieder da: ${her.length}` : "") + (W.auto().length !== sicherungen ? ` · ${W.auto().length} Sicherungen vom Abgleich` : "") + (!!hin.length !== hinweis ? ` · Hinweis: ${hin[0] || "keiner"}` : ""));
}

const SZENEN = {
  "Ein Mensch, ein Gerät nach dem anderen": async () => {
    for (const gross of [false, true]) {
      const W = await welt(), B = buch(), pc = await W.geraet("PC"), h = await W.geraet("Handy", { geht: -3 * STD }); await W.warte(5 * S);
      if (gross) { pc.tab.app("cc").app[CC].best.fest = "b".repeat(110000); pc.tab.app("cc").schreib(); await W.warte(10 * S); await h.tab.weg(true); await h.tab.da(); await W.warte(2 * S); }
      await pc.tab.weg(); await auf.tbNeu(h.tab, B); await auf.cc(h.tab, B, 0); await W.warte(800); await h.tab.weg(true); await W.warte(MIN);
      await pc.tab.da(); await W.warte(10 * S); await auf.tbNeu(pc.tab, B); await auf.cc(pc.tab, B, 1); await W.warte(MIN); await auf.tbNeu(pc.tab, B); await W.warte(2 * MIN); await pc.tab.weg();
      await W.warte(3 * STD); await h.tab.da(); await W.warte(MIN); await auf.tbNeu(h.tab, B); await W.warte(700); await h.tab.weg(true); await W.warte(MIN); await ausklingen(W);
      prüfe(W, B, `am Handy speichern und es gleich weglegen, am PC weiter, abends wieder am Handy${gross ? " (CC-Profil über 100 KB)" : ""}`);
    }
    const W = await welt(), B = buch(), pc = await W.geraet("PC"), h = await W.geraet("Handy"); await W.warte(100 * S);
    await auf.tbNeu(h.tab, B); await auf.cc(h.tab, B, 1); await auf.ccStufe(h.tab, B, 4001); await W.warte(10 * S); await h.tab.weg(true); await W.warte(20 * S);
    await auf.tbNeu(pc.tab, B); await auf.cc(pc.tab, B, 0); await W.warte(20 * S); await auf.tbNeu(pc.tab, B); await auf.cc(pc.tab, B, 2); await W.warte(5 * MIN); await ausklingen(W);
    prüfe(W, B, "Hub am PC bleibt offen, am Handy speichern, 30 Sekunden später am PC, ohne dort neu zu laden");
  },
  "Dieselbe Liste auf zwei Geräten": async () => {
    const W = await welt(), B = buch(), pc = await W.geraet("PC"), h = await W.geraet("Handy"); await W.warte(5 * S);
    for (const n of ["Alpha", "Beta", "Gamma"]) await auf.tbNeu(pc.tab, B, n); for (let i = 0; i < 3; i++) await auf.cc(pc.tab, B, i); for (let i = 0; i < 3; i++) await auf.cc(pc.tab, B, i, 2); await auf.ccStufe(pc.tab, B, 4001);
    { const d = pc.tab.app("cc"), t = d.app[CC].mine.teams; t[0].team.slots[3] = spieler(4001); t[1].team.slots[3] = spieler(4001); d.schreib(); } await W.warte(10 * S); await h.tab.weg(); await h.tab.da(); await W.warte(2 * S);
    pc.netz = h.netz = false; await auf.tb(pc.tab, B, 1, t => { t.name = "Alpha neu"; }); await auf.ccStufe(pc.tab, B, 4001); await auf.cc(pc.tab, B, 2);
    await W.warte(MIN); await auf.tbNeu(h.tab, B, "Delta"); await auf.tbWeg(h.tab, B, 3); await auf.cc(h.tab, B, 1); await auf.ccNeu(h.tab, B); await W.warte(MIN); pc.netz = h.netz = true; await ausklingen(W);
    prüfe(W, B, "umbenannt hier, neu und gelöscht dort, Stufe hier, Aufstellung dort: alles zusammengeführt");
    const p = parse(W.konto(CC)).mine; ok(J(teams(W.konto(TB)).sort()) === J(["Alpha neu", "Beta", "Delta", "Team 1"]) && p.teams.length === 5 && p.roster[4001].lv > 9e8, `im Konto: ${teams(W.konto(TB)).join(", ")}; ${p.teams.length} CC-Teams`);
    pc.netz = h.netz = false; await auf.tbWeg(pc.tab, B, 1); const gelöscht = [...B.tot].pop(); await auf.tb(h.tab, B, h.tab.app("wiki").app[TB].list.findIndex(t => t.slots[1]?.id === gelöscht), t => { t.slots[2] = { id: 7 }; }); B.tot.delete(gelöscht); B.lebt.add(gelöscht); await W.warte(MIN); await ausklingen(W);
    prüfe(W, B, "ein Team hier gelöscht, dort geändert: das geänderte bleibt");
    pc.netz = h.netz = false; await auf.tbNeu(pc.tab, B, "Neu"); await auf.tbNeu(h.tab, B, "Neu"); await auf.ccNeu(pc.tab, B); await auf.ccNeu(h.tab, B); await ausklingen(W); const l = teams(W.konto(TB)), c = ccTeams(W.konto(CC)).map(t => t.name);
    prüfe(W, B, "auf beiden ein neues Team mit demselben Namen: beide bleiben"); ok(new Set(l).size === l.length && new Set(c).size === c.length, `und heißen verschieden: ${l.join(", ")}; ${c.join(", ")}`);
  },
  "Dasselbe Team auf zwei Geräten geändert": async () => {
    for (const zuerst of ["PC", "Handy"]) for (const sprache of zuerst === "PC" ? ["de", "en"] : ["de"]) {   // am PC geht die Uhr zwei Tage vor, am Handy drei Stunden nach
      const W = await welt(), B = buch(), pc = await W.geraet("PC", { geht: 48 * STD, sprache }), h = await W.geraet("Handy", { geht: -3 * STD, sprache }); await W.warte(5 * S);
      await auf.tbNeu(pc.tab, B, "Alpha"); await auf.tbNeu(pc.tab, B, "Beta"); await W.warte(5 * S); await h.tab.weg(); await h.tab.da(); await W.warte(S); pc.netz = h.netz = false;
      const alt = await auf.tbTausch(pc.tab, B, 1); B.lebt.add(alt); await auf.tbNeu(pc.tab, B, "nur am PC"); await W.warte(10 * MIN); const neu = await auf.tbTausch(h.tab, B, 1); B.lebt.add(neu); await W.warte(MIN);
      const [a, b] = zuerst === "PC" ? [pc, h] : [h, pc]; a.netz = true; await W.warte(6 * MIN); b.netz = true; await W.warte(6 * MIN); await ausklingen(W);
      prüfe(W, B, `beide haben „Alpha“ geändert, ${zuerst} kommt zuerst wieder ins Netz (${sprache})`, { hinweis: true, sicherungen: 1 });
      const s = W.auto()[0]?.data[TB], hin = W.geraete.flatMap(g => g.hinweise).find(x => /Sicherungen|Backups/.test(x)) || "";
      ok(imKonto(W).has(neu) && !imKonto(W).has(alt) && !!s && nummern(s).has(alt) && teams(s).includes("nur am PC"), "es gilt die wirklich spätere Fassung, die andere liegt vollständig in einer Sicherung");
      ok(/Team Builder/.test(hin) && (sprache === "de" ? /Sicherungen/ : /Backups/).test(hin) && hin.length < 200, `der Hinweis: ${hin}`);
      const n = W.anfragen.length; await W.warte(20 * MIN); ok(W.anfragen.slice(n).every(x => x.m === "GET"), "danach ist Ruhe");
    }
    const W = await welt(), B = buch(), pc = await W.geraet("PC"), h = await W.geraet("Handy"); await W.warte(5 * S); await auf.cc(pc.tab, B, 0); await W.warte(100 * S); await auf.cc(h.tab, B, 0); await W.warte(MIN); await ausklingen(W);
    prüfe(W, B, "das leere CC-Team 1 auf beiden aufgestellt, am Handy, bevor es das vom PC zeigt: beide Aufstellungen bleiben"); for (const g of [pc, h]) { await g.tab.weg(); await g.tab.da(); } await W.warte(S); h.netz = false;
    const a = await auf.cc(pc.tab, B, 0), b = (B.lebt.add(a), await auf.cc(h.tab, B, 0)); B.lebt.add(a).add(b); await W.warte(10 * S); await ausklingen(W); prüfe(W, B, "dasselbe CC-Team auf beiden geändert", { hinweis: true, sicherungen: 1 });
  },
  "Löschen": async () => {
    const W = await welt(), B = buch(), pc = await W.geraet("PC"), h = await W.geraet("Handy"); await W.warte(5 * S); pc.setze("peak.inv", J({ own: [1], pots: [] }), null); pc.setze("hfh-cc-play-v1:x", "1", null); await W.warte(100 * S);
    pc.setze("peak.inv", null, null); pc.setze("hfh-cc-play-v1:x", null, null); await W.warte(100 * S); ok(!h.M.has("peak.inv") && !h.M.has("hfh-cc-play-v1:x") && W.konto("peak.inv") === null, "ein gelöschter Eintrag verschwindet auf dem anderen Gerät");
    pc.setze("peak.inv", J({ own: [1], pots: [] }), null); await W.warte(100 * S); pc.netz = h.netz = false; pc.setze("peak.inv", null, null); h.setze("peak.inv", J({ own: [1, 2], pots: [] }), null); await W.warte(10 * S); pc.netz = true; await W.warte(6 * MIN); await ausklingen(W);
    ok(/\[1,2\]/.test(pc.M.get("peak.inv")) && /\[1,2\]/.test(W.konto("peak.inv")), "hier gelöscht, dort geändert: die Änderung bleibt"); prüfe(W, B, "ohne Hinweis und Sicherung");
    h.netz = false; h.setze("peak.inv", null, null); await W.warte(S); pc.setze("peak.inv", J({ own: [1, 2, 3], pots: [] }), null); await W.warte(10 * S); await ausklingen(W); ok(/\[1,2,3\]/.test(h.M.get("peak.inv") || "") && /\[1,2,3\]/.test(W.konto("peak.inv")), "auch andersherum");
  },
  "Netz und Abbruch": async () => {
    for (const [was, f] of Object.entries({
      "die Antwort geht verloren": g => { g.verliert = 1; }, "die Antwort geht dreimal verloren": g => { g.verliert = 3; }, "die Sendung kommt doppelt an": g => { g.doppelt = 2; },
      "das Netz ist kurz weg": async (g, W) => { g.netz = false; await W.warte(20 * S); g.netz = true; }, "die Seite wird mitten im Senden geschlossen": async (g, W) => { g.hin = g.her = 400; await W.warte(1700); await g.tab.zu(); g.hin = g.her = 0; await g.auf(); },
      "geschlossen, bevor die Antwort da ist": async (g, W) => { g.her = 5000; await W.warte(1700); await g.tab.zu(); g.her = 0; await W.warte(MIN); await g.auf(); },
      "die Sendung beim Verlassen kommt sehr spät an": async (g, W) => { g.hin = 90 * S; await W.warte(300); await g.tab.weg(); g.hin = 0; await W.warte(5 * S); await g.tab.da(); }
    })) {
      const W = await welt(), B = buch(), pc = await W.geraet("PC"), h = await W.geraet("Handy"); await W.warte(5 * S); await auf.tbNeu(pc.tab, B); await W.warte(100 * S);
      await auf.tbNeu(pc.tab, B); await auf.cc(pc.tab, B, 0); await f(pc, W); await W.warte(3 * S); await auf.tbTausch(pc.tab, B, 1); await W.warte(8 * S); await auf.tbNeu(h.tab, B); await W.warte(3 * MIN); await auf.tbTausch(pc.tab, B, 1); await W.warte(3 * MIN); await ausklingen(W);
      prüfe(W, B, was);
    }
    { const W = await welt(), B = buch(), pc = await W.geraet("PC"), h = await W.geraet("Handy"); await W.warte(5 * S); await auf.tbNeu(pc.tab, B); await W.warte(5 * S); pc.verliert = 1; await auf.tbTausch(pc.tab, B, 1); await W.warte(1600); pc.netz = false;
      await h.tab.weg(); await h.tab.da(); await W.warte(S); await auf.tbTausch(h.tab, B, 1); await W.warte(10 * S); pc.netz = true; await W.warte(6 * MIN); await ausklingen(W); prüfe(W, B, "die Antwort geht verloren, und das Handy arbeitet am selben Team schon weiter: kein Widerspruch"); }
    const W = await welt(), B = buch(), pc = await W.geraet("PC"); await W.warte(5 * S); pc.netz = false; await auf.tbNeu(pc.tab, B); const n = W.anfragen.length, f0 = pc.tab.w.fetch; let v = 0; pc.tab.w.fetch = (...a) => { v++; return f0(...a); }; await W.warte(STD);
    ok(v < 40 && W.anfragen.length === n, `eine Stunde ohne Netz: ${v} Versuche`); pc.netz = true; await pc.tab.melde("online"); await W.warte(2 * S); ok(!fehlt(W, B).length, "kaum ist das Netz wieder da, geht alles hoch");
  },
  "Verlassen der Seite": async () => {
    const W = await welt(), B = buch(), pc = await W.geraet("PC"); await W.warte(5 * S); const letzte = () => W.anfragen.filter(x => x.m === "POST").pop();
    await auf.tbNeu(pc.tab, B); await pc.tab.weg(); await W.warte(100); ok(letzte().keep && !fehlt(W, B).length, "wenig Geändertes geht mit keepalive hinaus, das übersteht auch ein Schließen"); await pc.tab.da(); await W.warte(S); const n = W.anfragen.length;
    await pc.tab.weg(); await pc.tab.da(); await W.warte(S); ok(W.anfragen.slice(n).every(x => x.m === "GET"), "was unterwegs oder angekommen ist, geht nicht noch einmal hoch");
    pc.setze("hfh:notiz", J("排".repeat(25000)), null); await pc.tab.weg(); await W.warte(100); ok(!letzte().keep && letzte().bytes > 65536 && !!W.konto("hfh:notiz"), "mehr als 64 KB (auch in Bytes gezählt) gehen ohne keepalive"); await pc.tab.da(); await W.warte(S);
    pc.setze("hfh:gross", J("x".repeat(990000)), null); await pc.tab.weg(true); await W.warte(100); ok(W.konto("hfh:gross")?.length === 990002, "auch ein Eintrag mit fast 1 MB"); await pc.tab.da(); await W.warte(10 * S); ok(!ungleich(W).length, "am Ende passt alles zusammen");
  },
  "Zwei Tabs im selben Browser": async () => {
    for (const nebeneinander of [false, true]) {
      const W = await welt(), B = buch(), pc = await W.geraet("PC"), h = await W.geraet("Handy"); await W.warte(5 * S); const t1 = pc.tab; if (!nebeneinander) await t1.weg(); const t2 = await pc.auf(); await W.warte(3 * S); const n = W.anfragen.filter(x => x.m === "POST").length;
      const zu = async t => { if (!nebeneinander) { await (t === t1 ? t2 : t1).weg(); await t.da(); } await W.warte(4 * S); };
      await auf.tbNeu(t2, B); await auf.cc(t2, B, 0); await zu(t1); await auf.tbNeu(t1, B); await auf.cc(t1, B, 1); await zu(t2); await auf.tbNeu(t2, B); await auf.cc(t2, B, 2); await zu(t1); await auf.tbNeu(t1, B); await W.warte(10 * S); const m = W.anfragen.filter(x => x.m === "POST").length - n; await ausklingen(W);
      prüfe(W, B, `${nebeneinander ? "nebeneinander" : "abwechselnd"} benutzt, in beiden ist dieselbe App offen`); ok(m <= 12, `und nichts geht doppelt hoch (${m} Sendungen)`);
    }
    const W = await welt(), B = buch(), pc = await W.geraet("PC"), h = await W.geraet("Handy"); await W.warte(5 * S); await auf.tbNeu(h.tab, B); await W.warte(100 * S); await auf.tbNeu(pc.tab, B); for (let i = 0; i < 3; i++) await new Promise(r => setImmediate(r)); pc.tab.lade("wiki"); await W.warte(MIN); await ausklingen(W);
    prüfe(W, B, "eine App speichert und wird im selben Moment neu geladen");
  },
  "Anderes Konto im selben Browser": async () => {
    for (const antwort of ["acc", "dev"]) {
      const W = await welt(), B = buch(), B2 = buch(), pc = await W.geraet("PC", { antwort }), h = await W.geraet("Handy"), h2 = await W.geraet("Handy 2", { uid: U2 }); await W.warte(5 * S); await auf.tbNeu(pc.tab, B); await auf.tbNeu(h2.tab, B2, "von Konto 2"); await W.warte(100 * S);
      await pc.tab.zu(); pc.uid = null; pc.tok = ""; await pc.auf(); await W.warte(S); const lose = await auf.tbNeu(pc.tab, B, "ohne Anmeldung"); await auf.cc(pc.tab, B, 0); await W.warte(10 * S); const rev = W.rev();
      await pc.tab.zu(); await pc.anmelden(U2); await pc.auf(); await W.warte(10 * S); ok(pc.fragen.length === 1 && /ander/.test(pc.fragen[0]), "es fragt, was mit den Daten des anderen Kontos sein soll"); await auf.tbNeu(pc.tab, B2, "auch Konto 2"); await W.warte(100 * S);
      if (antwort === "acc") { const drin = [...B.lebt].filter(m => imKonto(W, U2).has(m)); ok(!drin.length && !fehlt(W, B2, U2).length && !ungleich(W, [h2, pc], U2).length, `Daten des neuen Kontos: nichts vom anderen kommt hinein${kurz(drin)}`); }
      else ok([...B.lebt, ...B2.lebt].every(m => imKonto(W, U2).has(m) || gesichert(W).has(m)), "bewusst übernommen: alles vom Gerät ist im neuen Konto");
      ok(W.rev() === rev && !imKonto(W).has(lose) && ![...B2.lebt].some(m => imKonto(W).has(m)), "das andere Konto bleibt unberührt");
      if (antwort === "acc") { await pc.tab.zu(); await pc.anmelden(U1); await pc.auf(); await W.warte(100 * S); const da = imKonto(W), fremd = [...B2.lebt].filter(m => da.has(m)); ok([...B.lebt].every(m => da.has(m)) && !fremd.length && !ungleich(W, [pc, h]).length, "zurück im ersten Konto ist auch das wieder da, was noch nicht hochgeladen war"); }
    }
    const W = await welt(), B = buch(), pc = await W.geraet("PC"); await W.warte(5 * S); await auf.tbNeu(pc.tab, B); await W.warte(5 * S); const t1 = pc.tab; await t1.weg(); await pc.anmelden(U2); const t2 = await pc.auf(); await W.warte(5 * S); await t2.weg(); await t1.da(); await auf.tbNeu(t1, B, "im alten Tab"); await W.warte(100 * S);
    ok(![...B.lebt].some(m => imKonto(W, U2).has(m) && !/im alten Tab/.test(W.konto(TB, U2))) && W.alles(U1).every(x => !/im alten Tab/.test(x.v)), "ein noch offener Tab merkt, dass jetzt ein anderes Konto angemeldet ist");
    { const W = await welt(), B = buch(), pc = await W.geraet("PC"); await W.warte(5 * S); await pc.anmelden(U2); const m = await auf.tbNeu(pc.tab, B); await W.warte(MIN); const falsch = imKonto(W, U2).has(m);
      await pc.tab.zu(); await pc.anmelden(U1); await pc.auf(); await W.warte(MIN); ok(!falsch && imKonto(W).has(m), "auch wenn er gerade speichert: es landet im richtigen Konto"); }
  },
  "Kontowechsel, wenn etwas nicht klappt": async () => {
    // Noch nicht Hochgeladenes legt der Abgleich zur Seite (hfh:acct:park), bevor die Daten des neuen Kontos kommen. pack = so wächst es beim Verpacken
    for (const [pack, passt] of [["x", true], ['"', false]]) {
      const W = await welt(), pc = await W.geraet("PC", { platz: 3e6, apps: [] }), G = ["hfh:notizen", "hfh:gross1", "hfh:gross2"], soll = { [G[0]]: J("n".repeat(300000)), [G[1]]: pack.repeat(800000), [G[2]]: pack.repeat(810000) }; pc.setze(G[0], soll[G[0]], null); await W.warte(10 * S);
      pc.netz = false; pc.setze(G[1], soll[G[1]], null); pc.setze(G[2], soll[G[2]], null); await W.warte(10 * S); await pc.tab.zu(); pc.netz = true; const vorher = J([...pc.M].filter(([k]) => G.includes(k)).sort()); W.raw.prepare(`INSERT INTO items (uid, k, v, rev, t) VALUES (?, 'hfhtools:codes-done', '{"X":1}', 1, 1)`).run(U2); W.raw.prepare(`UPDATE users SET rev = 1 WHERE id = ?`).run(U2);
      await pc.anmelden(U2); await pc.auf(); await W.warte(4 * MIN); const drin = pc.M.has("hfhtools:codes-done");
      ok(passt ? drin && !G.some(k => pc.M.has(k)) : !drin && J([...pc.M].filter(([k]) => G.includes(k)).sort()) === vorher && pc.hinweise.filter(h => /voll/.test(h)).length === 1, passt ? "wenig Platz: was noch nicht hochgeladen war, wird verschoben, nicht kopiert, das neue Konto kommt hinein" : "passt es auch so nicht: Hinweis, und alles steht noch da wie vorher");
      ok(!W.alles(U2).some(x => G.includes(x.k)) && W.alles(U1).length === 1, "in den Konten hat sich nichts geändert"); await pc.tab.zu(); await pc.anmelden(U1); await pc.auf(); await W.warte(3 * MIN);
      ok(G.every(k => W.konto(k) === soll[k] && pc.M.get(k) === soll[k]) && !W.konto("hfhtools:codes-done") && !pc.M.has("hfh:acct:park"), "zurück im ersten Konto ist alles da und jetzt auch hochgeladen" + kurz(G.filter(k => W.konto(k) !== soll[k])));
    }
    { // Im ersten Konto ist inzwischen mehr dazugekommen, als hier neben das Zurückgelegte passt
      const W = await welt(), pc = await W.geraet("PC", { platz: 3e6, apps: [] }), a = "a".repeat(900000), b = "b".repeat(900000), m = "m".repeat(950000), dort = ["hfh:gross3", "hfh:gross4"]; pc.setze("hfh:notizen", "1", null); await W.warte(10 * S); pc.netz = false; pc.setze("hfh:gross1", a, null); pc.setze("hfh:gross2", b, null); await W.warte(10 * S); await pc.tab.zu(); pc.netz = true;
      await pc.anmelden(U2); await pc.auf(); await W.warte(MIN); await pc.tab.zu(); for (const k of dort) W.raw.prepare(`INSERT INTO items (uid, k, v, rev, t) VALUES (?, ?, ?, 2, 1)`).run(U1, k, m); W.raw.prepare(`UPDATE users SET rev = 2 WHERE id = ?`).run(U1);
      await pc.anmelden(U1); await pc.auf(); await W.warte(3 * MIN); const da = W.konto("hfh:gross1") === a && W.konto("hfh:gross2") === b, hin = pc.hinweise.some(h => /voll/.test(h)), fehlt = dort.filter(k => !pc.M.has(k)); pc.platz = 5e6; await pc.tab.weg(); await pc.tab.da(); await W.warte(3 * MIN);
      ok(da && hin && fehlt.length === 1 && dort.every(k => pc.M.get(k) === m && W.konto(k) === m), "passt nicht alles auf einmal: Zurückgelegtes geht vor und kommt ins Konto, der Rest folgt, wenn Platz ist"); }
    { // Dasselbe steht auch im neuen Konto. Es muss dem Zurückgelegten Platz machen und danach wieder da sein, sonst gilt es als hier gelöscht
      const W = await welt(), pc = await W.geraet("PC", { platz: 3e6, apps: [] }), n = J("n".repeat(300000)); pc.setze("hfh:notizen", n, null); await W.warte(10 * S); pc.netz = false; pc.setze("hfh:gross1", "a".repeat(800000), null); pc.setze("hfh:gross2", "b".repeat(810000), null); await W.warte(10 * S); await pc.tab.zu(); pc.netz = true;
      W.raw.prepare(`INSERT INTO items (uid, k, v, rev, t) VALUES (?, 'hfh:notizen', ?, 1, 1)`).run(U2, n); W.raw.prepare(`UPDATE users SET rev = 1 WHERE id = ?`).run(U2); await pc.anmelden(U2); await pc.auf(); await W.warte(3 * MIN);
      ok(pc.M.has("hfh:acct:park") && pc.M.get("hfh:notizen") === n && W.alles(U2).find(x => x.k === "hfh:notizen")?.v === n, "steht in beiden Konten dasselbe, bleibt es stehen, auch wenn es kurz Platz machen musste"); }
    { // Ein Eintrag des neuen Kontos passt nicht hinein, bis das Zurückgelegte weg ist. Der alte Wert an seiner Stelle darf nicht ins neue Konto
      const W = await welt(), pc = await W.geraet("PC", { platz: 1.05e6, apps: [] }), v2 = J("zwei " + "z".repeat(600000)); pc.setze("hfh:notiz1", J("von Konto 1"), null); await W.warte(10 * S); pc.netz = false; pc.setze("hfh:gross1", "a".repeat(500000), null); await W.warte(10 * S); await pc.tab.zu(); pc.netz = true;
      W.raw.prepare(`INSERT INTO items (uid, k, v, rev, t) VALUES (?, 'hfh:notiz1', ?, 1, 1)`).run(U2, v2); W.raw.prepare(`UPDATE users SET rev = 1 WHERE id = ?`).run(U2); await pc.anmelden(U2); await pc.auf(); await W.warte(MIN); const erst = pc.M.get("hfh:notiz1") ?? null; pc.platz = 5e6; await pc.tab.weg(); await pc.tab.da(); await W.warte(3 * MIN);
      const dort = W.raw.prepare(`SELECT v AS x FROM items WHERE uid = ?1 UNION ALL SELECT data FROM backups WHERE uid = ?1`).all(U2).map(r => r.x).join(); ok(erst === null && pc.M.get("hfh:notiz1") === v2 && !/von Konto 1/.test(dort), "passt ein Eintrag des neuen Kontos noch nicht hinein, bleibt sein Platz leer, und nichts vom alten Konto kommt hinüber"); }
    // Eine Sicherung wartet noch, da meldet sich in einem anderen Tab jemand anders an
    { const W = await welt(), pc = await W.geraet("PC"), wo = () => W.raw.prepare(`SELECT uid FROM backups`).all().map(x => x.uid).join(); await W.warte(5 * S); pc.setze("hfh:acct:lost", J([{ uid: U1, id: "abc", data: { [TB]: J({ cur: 0, list: [] }) } }]), null); await pc.anmelden(U2); await W.warte(3 * MIN); const falsch = wo();
      await pc.tab.zu(); await pc.anmelden(U1); await pc.auf(); await W.warte(MIN); ok(!falsch && wo() === U1 && !pc.M.has("hfh:acct:lost"), `die andere Fassung landet nur in den Sicherungen des eigenen Kontos (${falsch || "erst nirgends"}, dann ${wo() === U1 ? "im richtigen" : wo()})`); }
    // „Daten aus diesem Browser übernehmen“ gilt nur für das Konto, bei dem gefragt wurde
    const hat = (W, uid) => { W.raw.prepare(`INSERT INTO items (uid, k, v, rev, t) VALUES (?, ?, ?, 1, 1)`).run(uid, TB, J({ cur: 0, list: [{ name: "schon da", slots: { 1: { id: 7 } }, libero: null, bench: {}, coach: null }] })); W.raw.prepare(`UPDATE users SET rev = 1 WHERE id = ?`).run(uid); };
    { const U3 = "d333333333333333333", W = await welt(), B = buch(), pc = await W.geraet("PC"); W.nutzer(U3); hat(W, U2); hat(W, U3); await W.warte(5 * S); await auf.tbNeu(pc.tab, B); await W.warte(10 * S); await pc.tab.zu(); await pc.anmelden(U2); let wahl = "dev"; Object.defineProperty(pc, "antwort", { get() { if (wahl === "dev") pc.netz = false; return wahl; } });
      await pc.auf(); await W.warte(5 * S); ok(pc.fragen.length === 1 && !pc.netz, "die Verbindung fällt gleich nach der Antwort aus"); await pc.anmelden(U3); wahl = "acc"; pc.netz = true; await W.warte(5 * MIN);
      ok(pc.fragen.length === 2 && ![...B.lebt].some(m => imKonto(W, U3).has(m) || imKonto(W, U2).has(m)), `inzwischen ist ein drittes Konto angemeldet: es fragt noch einmal (${pc.fragen.length}), und nichts landet in einem fremden Konto`); }
    { // Die Frage steht noch da, während sich in einem anderen Tab jemand anders anmeldet. Die Antwort galt nicht diesem Konto
      const U3 = "d333333333333333333", W = await welt(), B = buch(), pc = await W.geraet("PC"); W.nutzer(U3); hat(W, U2); hat(W, U3); await W.warte(5 * S); await auf.tbNeu(pc.tab, B); await W.warte(10 * S); await pc.tab.zu(); await pc.anmelden(U2); pc.antwort = "später"; await pc.auf(); await W.warte(5 * S);
      const eins = pc.klick; await pc.anmelden(U3); pc.tab.w.HFHAccount.open(); await W.warte(5 * S); eins(); await W.warte(MIN); const wo = W.raw.prepare(`SELECT uid FROM backups`).all().map(x => x.uid);
      ok(pc.fragen.length === 2 && !wo.length && ![U2, U3].some(u => [...B.lebt].some(m => imKonto(W, u).has(m))), `die Antwort gilt nur für das Konto, bei dem gefragt wurde (${pc.fragen.length} Fragen), nichts landet woanders${wo.length ? ": " + wo.join() : ""}`); }
    { // Gefragt war nach Eigenem. Inzwischen war in einem anderen Tab jemand anders angemeldet, und jetzt liegen dessen Teams hier: Danach fragt es neu
      const W = await welt(), B = buch(), F = buch(), h = await W.geraet("Handy"), pc = await W.geraet("PC", { uid: null }); hat(W, U2); W.raw.prepare(`INSERT INTO items (uid, k, v, rev, t) VALUES (?, 'hfh:notizen', '"dort"', 1, 1)`).run(U2); pc.setze("hfh:notizen", '"hier"', null); await W.warte(5 * S); await auf.tbNeu(h.tab, F); await auf.cc(h.tab, F, 0); await W.warte(10 * S); await auf.tbNeu(pc.tab, B); await W.warte(5 * S); await pc.tab.zu();
      pc.antwort = "später"; await pc.anmelden(U2); await pc.auf(); await W.warte(5 * S); const eins = pc.klick, gefragt = pc.fragen.length; pc.antwort = "acc"; await pc.anmelden(U1); const t2 = await pc.auf(); await W.warte(10 * S); const da = [...F.lebt].every(m => nummern([...pc.M.values()].join(" ")).has(m)); await t2.zu(); await pc.anmelden(U2); pc.tabs[0].w.HFHAccount.open(); await W.warte(5 * S); eins("dev"); await W.warte(MIN);
      const wo = [...F.lebt].filter(m => imKonto(W, U2).has(m) || W.raw.prepare(`SELECT data FROM backups WHERE uid = ?`).all(U2).some(b => nummern(b.data).has(m))); ok(gefragt === 1 && da && pc.fragen.length === 2 && !wo.length, `die Antwort gilt nur für die Daten, nach denen gefragt wurde: Liegen inzwischen die von jemand anderem hier, fragt es noch einmal (${pc.fragen.length} Fragen, ${da}), und sie bleiben bei ihm` + kurz(wo)); }
    // Die Frage steht noch da, da meldet sich in einem anderen Tab kurz jemand anders an und gleich wieder dieselbe Person: Für ihr Konto gilt die Antwort
    { const W = await welt(), B = buch(), pc = await W.geraet("PC"); hat(W, U2); await W.warte(5 * S); await auf.tbNeu(pc.tab, B); await W.warte(10 * S); await pc.tab.zu(); await pc.anmelden(U2); pc.antwort = "später"; await pc.auf(); await W.warte(5 * S); const da = pc.klick; pc.antwort = "dev";
      pc.hin = pc.her = 300; const n = W.anfragen.length; await pc.anmelden(U1); pc.tab.w.HFHAccount.open(); await W.warte(400); await pc.anmelden(U2); await W.warte(5 * S); const nochmal = W.anfragen.slice(n).filter(x => /acct\/me/.test(x.url)).length; da(); await W.warte(15 * S);
      ok(nochmal && pc.fragen.length === 1 && !fehlt(W, B, U2).length, `die Antwort gilt sofort, auch wenn der Hub inzwischen noch einmal nachgesehen hat, wer angemeldet ist (${pc.fragen.length} Frage, ${nochmal}-mal nachgesehen)` + kurz(fehlt(W, B, U2))); }
    // Dieselbe Frage zweimal beim selben Konto stellt es nicht
    { const W = await welt(), B = buch(), pc = await W.geraet("PC"); hat(W, U2); await W.warte(5 * S); await auf.tbNeu(pc.tab, B); await W.warte(10 * S); await pc.tab.zu(); await pc.anmelden(U2); let aus = true; Object.defineProperty(pc, "antwort", { get() { if (aus) pc.netz = false; aus = false; return "dev"; } });
      await pc.auf(); await W.warte(MIN); pc.netz = true; await W.warte(5 * MIN); ok(pc.fragen.length === 1 && [...B.lebt].every(m => imKonto(W, U2).has(m)), `klappt es beim selben Konto erst im zweiten Anlauf, gilt die Antwort weiter (${pc.fragen.length} Frage)`); }
    // Das Hochladen danach dauert. Was man solange eintippt, gehört schon zum neuen Konto: Die Apps müssen sofort neu laden, nicht erst am Ende
    { const rot = []; for (let p = 2 * S; p <= 44 * S; p += 3 * S) { const W = await welt(), B = buch(), pc = await W.geraet("PC", { antwort: "dev" }); hat(W, U2); await W.warte(5 * S); await auf.tbNeu(pc.tab, B); await auf.cc(pc.tab, B, 0); await W.warte(10 * S); await pc.tab.zu(); await pc.anmelden(U2);
        pc.hin = pc.her = 3 * S; await pc.auf(); await W.warte(p); await auf.tbNeu(pc.tab, B); await auf.cc(pc.tab, B, 1); await W.warte(5 * MIN); const r = kurz(fehlt(W, B, U2)); if (r || pc.fragen.length !== 1) rot.push(p / S + " s" + r + (pc.fragen.length !== 1 ? ` ${pc.fragen.length} Fragen` : "")); }
      ok(!rot.length, "„Daten aus diesem Browser übernehmen“ bei langsamem Netz: Auch was man dabei eintippt, ist im neuen Konto" + kurz(rot)); }
    // Der Speicher ist so voll, dass sein Zustand (hfh:acct:2) nicht mehr ganz hineinpasst. Dann gilt der kurze (hfh:acct), für den es Platz macht
    const viele = (W, uid, n, name) => { for (let i = 0; i < n; i++) W.raw.prepare(`INSERT INTO items (uid, k, v, rev, t) VALUES (?, ?, ?, 1, 1)`).run(uid, "hfh:" + name + i, J(name + i)); W.raw.prepare(`UPDATE users SET rev = 1 WHERE id = ?`).run(uid); };
    for (const [t, alt, frei] of [["das Konto wurde gelöscht, jemand meldet sich neu an", 0, 3500], ["ein anderes Konto meldet sich an", 40, 300]]) {
      const Z = ["hfh:acct", "hfh:acct:2"], lang = (M, L) => { let n = 0; for (const k of L) n += k.length + M.get(k).length; return n; }, lauf = async n => { const W = await welt(), pc = await W.geraet("PC"); viele(W, U1, alt, "alt"); viele(W, U2, 80, "neu"); await W.warte(100 * S); await pc.tab.zu();
        if (!alt) for (const k of Z) pc.setze(k, J({ line: 0, uid: "", rev: 0, h: {}, t: 0 }), null); if (n) pc.platz = n + lang(pc.M, Z) + frei; await pc.anmelden(U2); await pc.auf(); await W.warte(MIN); return { W, pc }; };
      const { pc: weit } = await lauf(), { W, pc } = await lauf(lang(weit.M, [...weit.M.keys()].filter(k => !Z.includes(k)))), neu = J("neu5").replace("n", "N"); pc.netz = false; pc.setze("hfh:neu5", neu, null); await W.warte(10 * S); await pc.tab.zu(); pc.fragen.length = 0; pc.netz = true; await pc.auf(); await W.warte(3 * MIN);
      ok(!pc.fragen.length && W.konto("hfh:neu5", U2) === neu && !W.alles(U2).some(x => /alt/.test(x.k)), `der Speicher ist fast voll, und ${t}: Beim nächsten Öffnen weiß der Hub trotzdem, wem die Daten gehören, und lädt Neues hoch (${pc.fragen.length} Fragen, ${W.konto("hfh:neu5", U2)})`);
      const knapp = !alt || !pc.M.has(Z[1]); pc.setze("hfh:neu7", null, null); await W.warte(MIN); ok(knapp && W.konto("hfh:neu7", U2) === null && W.konto("hfh:neu8", U2) !== null, "und was man dann löscht, ist auch im Konto weg" + (knapp ? "" : " · die Szene passt nicht mehr")); }
    // Ein Wechsel ist mittendrin abgebrochen, und der Dienst antwortet nicht: Der Hub fragt immer seltener nach, nicht alle paar Sekunden
    { const W = await welt(), B = buch(), pc = await W.geraet("PC"); await W.warte(5 * S); await auf.tbNeu(pc.tab, B); await W.warte(10 * S); W.raw.exec(`ALTER TABLE items RENAME TO weg`); pc.setze("hfh:acct:way", J([pc.uhr() + 1]), null); let n = W.anfragen.length; await W.warte(10 * MIN); n = W.anfragen.length - n;
      W.raw.exec(`ALTER TABLE weg RENAME TO items`); await W.warte(6 * MIN); await auf.tbNeu(pc.tab, B); await W.warte(MIN); ok(n < 20 && !fehlt(W, B, U1).length, `ein Wechsel bricht ab, und der Dienst ist zehn Minuten weg: Der Hub fragt ${n}-mal nach, danach gleicht er wieder ab` + kurz(fehlt(W, B, U1))); }
    { const W = await welt(), B = buch(), pc = await W.geraet("PC"); await W.warte(5 * S); await auf.tbNeu(pc.tab, B); await W.warte(10 * S); hat(W, U2); await pc.tab.zu(); await pc.anmelden(U2); pc.antwort = "später"; await pc.auf(); await W.warte(5 * S); pc.setze("hfh:acct:way", J([pc.uhr() + 1]), null); await W.warte(10 * MIN);
      W.raw.exec(`ALTER TABLE backups RENAME TO weg`); let n = W.anfragen.length; pc.klick(); await W.warte(3 * S); n = W.anfragen.length - n; W.raw.exec(`ALTER TABLE weg RENAME TO backups`); await W.warte(MIN);
      ok(pc.fragen.length === 1 && n < 4 && !fehlt(W, B, U2).length, `die Frage steht zehn Minuten da, und danach klappt es nicht gleich: Es geht nicht für jeden Versuch dazwischen eine Anfrage hinaus (${n}), und der nächste klappt` + kurz(fehlt(W, B, U2))); }
  },
  "Größer, als das Konto annimmt": async () => {
    // Mehrere Spielkonten im CC-Simulator: Die wartenden liegen zusammen in einem Eintrag, und der kann über 1 MB kommen. Teams vom Handy müssen trotzdem ankommen.
    const voll = () => ({ ...profil(), notiz: "x".repeat(600000) }), L = [["a1", "gl:1"], ["g2", "gl:2"], ["g3", "gl:3"]].map(([id, key]) => ({ id, name: key, game: { key } })), P = (...namen) => { const o = { mine: profil(), lab: profil(), best: { teams: [] } }; for (const [n, m] of namen) o.mine.teams.push({ name: n, team: ccTeam(m) }); return o; };
    const neu = async (G, B, name) => { const x = G.lies(CC); x.mine.teams.push({ name, team: ccTeam(frisch(B)) }); G.setze(CC, J(x), null); await null; }, vom = t => ccTeams(t).map(x => x.name).filter(n => /^vom/.test(n)).sort().join(", ");
    for (const offen of ["a1", "g2"]) for (const nebenher of [true, false]) {
      const W = await welt(), B = buch(), h0 = offen === "a1", data = h0 ? { g2: voll(), g3: voll() } : { a1: profil(), g3: voll(), g4: voll() }, konten = { cur: offen, list: h0 ? L : [...L, { id: "g4", name: "gl:4", game: { key: "gl:4" } }], data }, pc = await W.geraet("PC", { apps: [], daten: { [CC]: J(P()), [KONTEN]: J(konten) } }); await W.warte(10 * S);
      const h = await W.geraet("Handy", { apps: [] }); await W.warte(100 * S); if (!W.konto(CC)) h.setze(CC, J(P()), null); await W.warte(100 * S); if (!nebenher) await pc.tab.weg(); await neu(h, B, "vom Handy 1"); await W.warte(20 * S); await neu(h, B, "vom Handy 2"); await W.warte(5 * MIN); await pc.tab.da(); await neu(pc, B, "vom PC"); await W.warte(5 * MIN);
      const amPc = offen === "a1" ? pc.lies(CC).mine : pc.lies(KONTEN).data.a1, imPc = amPc.teams.map(t => t.name).filter(n => /^vom H/.test(n)).join(", "), hd = vom(h.M.get(CC));
      ok(imPc === "vom Handy 1, vom Handy 2" && (h0 ? hd === "vom Handy 1, vom Handy 2, vom PC" && W.konto(CC) === h.M.get(CC) : hd === imPc) && J(pc.lies(KONTEN)).length > 1.2e6 && !W.auto().length,
        `am PC ${konten.list.length} Spielkonten (${(J(konten).length / 1e6).toFixed(1)} MB), offen ${offen}, ${nebenher ? "nebenher offen" : "erst später wieder da"}: PC „${imPc}“, Handy „${hd}“`);
    }
    for (const N of [100, 600000]) {   // erste Anmeldung an diesem PC, im Konto liegen schon Teams vom Handy
      const W = await welt(), B = buch(), h = await W.geraet("Handy", { apps: [] }); h.setze(CC, J(P(["vom Handy", frisch(B)])), null); await W.warte(20 * S); const g = () => ({ ...profil(), notiz: "x".repeat(N) });
      const pc = await W.geraet("PC", { apps: [], uid: null, daten: { [CC]: J(P(["vom PC", frisch(B)])), [KONTEN]: J({ cur: "a1", list: L, data: { g2: g(), g3: g() } }) } }); await W.warte(3 * S); await pc.tab.zu(); await pc.anmelden(U1); await pc.auf(); await W.warte(5 * MIN);
      ok(vom(W.konto(CC)) === "vom Handy, vom PC" && vom(pc.M.get(CC)) === "vom Handy, vom PC" && !pc.fragen.length, `erste Anmeldung mit ${(2 * N / 1e6).toFixed(1)} MB wartenden Spielkonten: im Konto „${vom(W.konto(CC))}“`);
    }
    // Ein Eintrag wächst hier über 1 MB und bleibt darum nur hier. Dort ändert ihn jemand. Passt er wieder ins Konto, wird zusammengeführt statt überschrieben.
    for (const [k, was, mach, da] of [[CC, "das CC-Profil", (o, m) => { o.mine.teams.push({ name: "Neu " + m, team: ccTeam(m) }); return o; }, (t, m) => t.includes(m)], [TB, "der Team Builder", (o, m) => { o.list.push({ name: "Neu " + m, slots: { 1: { id: m } }, libero: null, bench: {}, coach: null }); return o; }, (t, m) => t.includes(m)], ["hfh:notizen", "ein unteilbarer Eintrag", (o, m) => ({ ...o, m }), (t, m) => t.includes(m)]]) {
      const W = await welt(), B = buch(), start = k === CC ? P() : k === TB ? { cur: 0, list: [] } : { a: 1 }, pc = await W.geraet("PC", { apps: [], daten: { [k]: J(start) } }); await W.warte(10 * S); const h = await W.geraet("Handy", { apps: [] }); await W.warte(100 * S);
      pc.setze(k, J({ ...mach(pc.lies(k), frisch(B)), dick: "d".repeat(1.1e6) }), null); await W.warte(20 * S); h.setze(k, J(mach(h.lies(k), frisch(B))), null); await W.warte(5 * MIN); const mitte = k === "hfh:notizen" ? W.auto().length === 1 && J(W.auto()[0]).length > 1e6 : pc.M.get(k).length > 1e6 && W.konto(k).length < 1e6 && !W.auto().length;
      const x = pc.lies(k); delete x.dick; x.schlank = 1; pc.setze(k, J(x), null); await W.warte(5 * MIN); await ausklingen(W); const weg = fehlt(W, B); ok(mitte && !weg.length && !ungleich(W).length, `${was} war hier eine Zeit lang zu groß fürs Konto: danach ist nichts verloren${kurz(weg)}${kurz(ungleich(W))}`);
    }
  },
  "Erste Anmeldung mit vorhandenen Daten": async () => {
    const W = await welt(), B = buch(), pc = await W.geraet("PC"); await W.warte(5 * S); await auf.tbNeu(pc.tab, B, "vom PC"); await auf.frei(Object.assign(pc.tab, { G: pc }), OWN, () => ({ v: 1, t: 1, chars: [1101, 1301] })); await W.warte(5 * S);
    const h = await W.geraet("Handy", { uid: null }); await W.warte(S); await auf.tbNeu(h.tab, B, "vom Handy"); await auf.frei(Object.assign(h.tab, { G: h }), OWN, () => ({ v: 1, t: 2, chars: [1201] })); await W.warte(S); await h.tab.zu(); await h.anmelden(U1); await h.auf(); await W.warte(10 * S); await ausklingen(W);
    ok(!h.fragen.length && !fehlt(W, B).length && !ungleich(W).length && J(parse(W.konto(OWN)).chars) === "[1101,1201,1301]", "Listen von Gerät und Konto werden vereinigt, ohne Frage"); ok(W.sicherungen.length === 1 && !W.auto().length && nummern(J(W.sicherungen[0])).size > 0, "der Stand des Geräts liegt vorher als Sicherung im Konto");
    const t = await W.geraet("Tablet", { uid: null, antwort: null }); await W.warte(S); await auf.cc(t.tab, B, 0); await t.tab.zu(); await auf.cc(pc.tab, B, 0); await W.warte(3 * S); await t.anmelden(U1); await t.auf(); await W.warte(3 * S);
    ok(t.fragen.length <= 1 && W.rev() === W.rev(), "bei verschiedenen CC-Teams fragt es oder behält beide"); if (t.fragen.length) { t.antwort = "acc"; await t.tab.zu(); await t.auf(); } await W.warte(10 * S); await ausklingen(W); ok(!fehlt(W, B).length && !ungleich(W).length, "nichts ist verschwunden: im Konto oder in einer Sicherung");
  },
  "Volle Grenzen": async () => {
    const W = await welt(), B = buch(); for (let i = 0; i < 10; i++) W.raw.prepare(`INSERT INTO items (uid, k, v, rev, t) VALUES (?, ?, ?, 1, 1)`).run(U1, "hfh:alt" + i, "x".repeat(985000)); W.raw.exec(`UPDATE users SET rev = 1`); const pc = await W.geraet("PC", { platz: 5e7 }); await W.warte(5 * S);
    pc.setze("hfh:gross", J("g".repeat(400000)), null); await auf.tbNeu(pc.tab, B); await W.warte(20 * S); ok(!fehlt(W, B).length && W.konto("hfh:gross") === null, "das Konto ist voll: was noch hineinpasst, geht trotzdem hoch");
    const voll = pc.hinweise.filter(h => /voll/.test(h)); ok(voll.length === 1, `und es kommt ein Hinweis, nicht alle paar Sekunden (${voll.length}): ${voll[0]}`); const n = W.anfragen.filter(x => x.m === "POST").length; await W.warte(10 * MIN); ok(W.anfragen.filter(x => x.m === "POST").length - n < 12, "es versucht es nicht dauernd neu");
    for (let i = 0; i < 3; i++) pc.setze("hfh:alt" + i, null, null); await W.warte(3 * MIN); ok(W.konto("hfh:gross")?.length === 400002, "ist wieder Platz, geht auch der große Eintrag hoch");
    pc.setze("hfh:riese", J("r".repeat(1000100)), null); await auf.tbNeu(pc.tab, B); await W.warte(20 * S); ok(!fehlt(W, B).length && pc.M.has("hfh:riese") && W.konto("hfh:riese") === null && pc.hinweise.some(h => /1 MB/.test(h)), "ein Eintrag über 1 MB bleibt auf dem Gerät, mit Hinweis");
    const W2 = await welt(), t = await W2.geraet("Tablet", { platz: 5e7, daten: Object.fromEntries([1, 2, 3, 4, 5, 6].map(i => ["hfh:kanji" + i, "排".repeat(610000)])) }); await W2.warte(MIN); ok(W2.alles().filter(x => /kanji/.test(x.k)).length === 6 && !ungleich(W2, [t]).length, "sind es zusammen zu viele Bytes für eine Sendung, werden es mehrere");
    // Zwei Fassungen desselben Eintrags, als Sicherung zu lang für eine Zeile der Datenbank. Einmal nimmt der Dienst sie an, einmal nicht.
    for (const nimmt of [true, false]) {
      const W = await welt(), B = buch(), a = await W.geraet("PC", { platz: 5e7 }), b = await W.geraet("Handy", { platz: 5e7 }), lang = n => J({ n, t: '"'.repeat(490000) }); if (!nimmt) W.lehntAb = /\/backups$/; a.setze("hfh:notizen", J({ n: 0 }), null); await W.warte(100 * S);
      b.netz = false; b.setze("hfh:notizen", lang(1), null); await W.warte(MIN); a.setze("hfh:notizen", lang(2), null); await W.warte(10 * S); b.netz = true; await W.warte(5 * MIN); await auf.tbNeu(b.tab, B); await W.warte(3 * MIN); const zeilen = W.raw.prepare(`SELECT data FROM backups ORDER BY id`).all();
      const da = (b.M.get("hfh:acct:lost") || "").length > 9e5; ok(!fehlt(W, B).length && !ungleich(W).length && (nimmt ? !da && zeilen.length === 2 && parse(zeilen.map(z => z.data).join(""))["hfh:notizen"] === lang(1) : da && !zeilen.length), nimmt ? "die andere Fassung ist lang: sie liegt in zwei Zeilen, vollständig" : "nimmt der Dienst sie nicht an, bleibt sie auf dem Gerät, und alles andere läuft weiter");
      const viele = W.sicherungen.length; await W.warte(20 * MIN); ok(viele === 1 && W.sicherungen.length === 1, `und wird nicht dauernd neu geschickt (${W.sicherungen.length})`);
    }
  },
  "Speicher des Browsers voll": async () => {
    const W = await welt(), B = buch(), pc = await W.geraet("PC"), h = await W.geraet("Handy", { platz: 60000 }); await W.warte(5 * S); await auf.tbNeu(pc.tab, B); pc.setze("hfh:notizen", J({ a: 1 }), null); await W.warte(100 * S);
    pc.setze("hfh:notizen", J({ a: 1, lang: "x".repeat(80000) }), null); await auf.tbNeu(pc.tab, B); await W.warte(100 * S); ok(h.hinweise.some(x => /voll/.test(x)) && !fehlt(W, B).length, "was nicht mehr hineinpasst, wird genannt");
    await auf.tbNeu(h.tab, B); await W.warte(3 * MIN); ok(!fehlt(W, B).length && W.konto("hfh:notizen").length > 80000 && !W.auto().length && h.hinweise.filter(x => /voll/.test(x)).length === 1, "alles andere läuft weiter, und der Hinweis kommt nur einmal");
    h.setze("hfh:notizen", J({ a: 2 }), null); await W.warte(3 * MIN); ok(W.auto().length === 1 && J(W.auto()[0]).length > 80000 && h.hinweise.some(x => /Sicherungen/.test(x)), "ändert das Gerät genau diesen Eintrag, liegt der größere vorher als Sicherung im Konto");
    pc.setze("hfh:notizen", J({ a: 3, lang: "y".repeat(80000) }), null); await W.warte(100 * S); const da = h.M.get("hfh:notizen").length, n = W.anfragen.length; await W.warte(30 * MIN); ok(W.anfragen.slice(n).filter(x => /also=/.test(x.url)).length <= 1, "und lädt es nicht bei jeder Abfrage wieder herunter");
    h.platz = 5e6; await h.tab.weg(); await h.tab.da(); await W.warte(100 * S); ok(da < 100 && h.M.get("hfh:notizen").length > 80000 && !ungleich(W).length, "ist wieder Platz, kommt es nach");
  },
  "Gerät mit früherer Fassung": async () => {
    for (const [alt, neu] of [["Handy", "PC"], ["PC", "Handy"]]) {
      const W = await welt(), B = buch(), pc = await W.geraet("PC", { frueher: alt === "PC" }), h = await W.geraet("Handy", { frueher: alt === "Handy" }); await W.warte(5 * S);
      await auf.tbNeu(pc.tab, B); await W.warte(100 * S); await auf.tbNeu(h.tab, B); await W.warte(700); await h.tab.weg(true); await W.warte(5 * S); await auf.tbNeu(pc.tab, B); await W.warte(3 * MIN); await h.tab.da(); await W.warte(MIN); await auf.tbNeu(h.tab, B); await W.warte(3 * MIN); await ausklingen(W);
      const weg = fehlt(W, B), un = ungleich(W); ok(!weg.length && !un.length, `${alt} läuft noch mit der früheren Fassung, ${neu} mit dieser: nichts geht verloren${kurz(weg)}${kurz(un)}`);
    }
    const W = await welt(), B = buch(), pc = await W.geraet("PC", { frueher: true }), h = await W.geraet("Handy", { frueher: true }); await W.warte(5 * S); await auf.tbNeu(pc.tab, B); await auf.cc(pc.tab, B, 0); await W.warte(100 * S);
    // beim gleichzeitigen Hochladen und Abfragen hat ein Gerät früher auch mal etwas nicht bekommen: Sein Stand sagt „alles geholt“, der Eintrag ist aber alt
    const l = pc.lies(TB); l.list.push({ name: "verpasst", slots: { 1: { id: frisch(B) } }, libero: null, bench: {}, coach: null }); W.raw.prepare(`UPDATE items SET v = ? WHERE uid = ? AND k = ?`).run(J(l), U1, TB); for (const g of W.geraete) { await g.tab.zu(); g.frueher = false; await g.auf(); } await W.warte(10 * S);
    ok(!ungleich(W).length && !fehlt(W, B).length, "nach dem Umstieg holt jedes Gerät auch, was es früher verpasst hat"); await auf.tbNeu(h.tab, B); await ausklingen(W); prüfe(W, B, "und gleicht ohne Frage, Hinweis oder Sicherung weiter ab"); ok(!W.geraete.some(g => g.fragen.length), "gefragt wird nichts");
  },
  "Das Konto fängt neu an": async () => {
    const W = await welt(), B = buch(), pc = await W.geraet("PC"), h = await W.geraet("Handy"); await W.warte(5 * S); for (let i = 0; i < 4; i++) { await auf.tbNeu(pc.tab, B); await W.warte(6 * S); } await W.warte(100 * S);
    for (const g of W.geraete) await g.tab.zu(); W.raw.exec(`DELETE FROM items; DELETE FROM sessions; DELETE FROM users WHERE id = '${U1}'`); W.nutzer(U1, uhr); for (const g of W.geraete) { await g.anmelden(U1); await g.auf(); await W.warte(10 * S); } await ausklingen(W);
    ok(!fehlt(W, B).length && !ungleich(W).length && pc.lies(TB).list.length === 5, "Konto gelöscht und neu angelegt: Die Geräte behalten ihre Daten und laden sie wieder hoch");
    const früher = W.alles(), rev = W.rev(); await auf.tbNeu(pc.tab, B); await W.warte(6 * S); await auf.tbNeu(pc.tab, B); await W.warte(6 * S); W.raw.prepare(`UPDATE users SET rev = ? WHERE id = ?`).run(rev, U1); W.raw.exec(`DELETE FROM items`); for (const x of früher) W.raw.prepare(`INSERT INTO items (uid, k, v, rev, t) VALUES (?, ?, ?, ?, 1)`).run(U1, x.k, x.v, rev);
    await W.warte(3 * MIN); await ausklingen(W); ok(!fehlt(W, B).length && !ungleich(W).length, "die Datenbank wird auf einen früheren Stand zurückgesetzt: Was die Geräte noch haben, kommt wieder ins Konto");
  },
  "Browserdaten gelöscht": async () => {
    const W = await welt(), B = buch(), pc = await W.geraet("PC"), h = await W.geraet("Handy"); await W.warte(5 * S); await auf.tbNeu(pc.tab, B); await auf.cc(pc.tab, B, 0); await W.warte(100 * S); const n = W.alles().length; pc.M.clear(); await W.warte(20 * S);
    ok(W.alles().length === n && !fehlt(W, B).length, "bei offener Seite: im Konto bleibt alles"); await W.warte(3 * MIN); await ausklingen(W); prüfe(W, B, "und kommt von dort wieder"); void h;
    const v = W.konto(TB), t = await W.geraet("Tablet", { daten: { [TB]: v }, platz: TB.length + v.length + 40, apps: [] }); await W.warte(10 * S); t.M.clear(); await W.warte(5 * MIN); ok(!fehlt(W, B).length && W.alles().length === n, "auch wenn der Speicher so voll war, dass sich der Hub nichts merken konnte");
    // Nach dem Leeren ist Platz, auch für den Zustand. Was darin steht und hier fehlt, hat trotzdem niemand gelöscht
    { const W = await welt(), B = buch(), pc = await W.geraet("PC"); await W.warte(5 * S); await auf.tbNeu(pc.tab, B); await auf.cc(pc.tab, B, 0); pc.setze("hfh:notizen", J("n".repeat(300000)), null); await W.warte(100 * S); const n = W.alles().length, M = Object.fromEntries([...pc.M].filter(([k]) => !/^hfh:acct/.test(k))); await pc.tab.zu(); let voll = 0; for (const k in M) voll += k.length + M[k].length;
      const t = await W.geraet("Tablet", { daten: M, platz: voll + 30 }); await W.warte(MIN); const nichts = ![...t.M.keys()].some(k => /^hfh:acct(:2)?$/.test(k)); t.M.clear(); t.platz = 5e6; await W.warte(5 * MIN); ok(nichts && t.M.has("hfh:acct:2") && !fehlt(W, B).length && W.alles().length === n && !ungleich(W, [t]).length, "und danach genug Platz ist: Im Konto bleibt alles, und das Gerät holt es sich wieder" + (nichts ? "" : " · die Szene passt nicht mehr") + kurz(fehlt(W, B))); }
  },
  "CC-Simulator mit zwei Spielkonten": async () => {
    const W = await welt(), B = buch(), pc = await W.geraet("PC"), h = await W.geraet("Handy"), konten = (cur, data) => J({ cur, list: [{ id: "a1", name: "Eins" }, { id: "a2", name: "Zwei" }], data }), wer = g => { const a = g.lies(KONTEN); return a.cur + " " + [g.lies(CC).mine, a.data[a.cur === "a1" ? "a2" : "a1"]].map(p => p.teams[0].name).join(" "); };
    const mit = (name, m = {}) => ({ ...profil(), teams: [{ name, team: ccTeam(frisch(B)) }], ...m }), p1 = mit("Eins"), p2 = mit("Zwei"), schreib = (cur, mine, data) => { const d = pc.tab.app("cc"); d.app[CC].mine = mine; d.konten = parse(konten(cur, data)); d.schreib(); d.setze(KONTEN, J(d.konten)); }; await W.warte(5 * S);
    schreib("a1", p1, { a2: p2 }); await W.warte(100 * S); ok(wer(h) === "a1 Eins Zwei", "beide Spielkonten sind auf dem anderen Gerät");
    schreib("a2", { ...p2, notiz: "x".repeat(1000100) }, { a1: p1 }); await W.warte(100 * S); ok(wer(pc) === "a2 Zwei Eins" && wer(h) === "a1 Eins Zwei", "hier ist das andere offen, sein Profil ist aber zu groß zum Hochladen: Das Handy bekommt keine halbe Sache"); ok(pc.hinweise.some(x => /1 MB/.test(x)), "und der Hinweis sagt, was nur hier liegt");
    schreib("a2", p2, { a1: p1 }); await W.warte(3 * MIN); await ausklingen(W); ok(wer(h).split(" ").slice(1).sort().join() === "Eins,Zwei", "passt es wieder, kommen beide zusammen an"); prüfe(W, B, "nichts ist verloren");
    // Beide öffnen dasselbe andere Spielkonto, das Handy hat darin schon etwas geändert. Danach steht unter …:accounts auf beiden dasselbe, unter …:profiles nicht
    for (const vor of [0, 30]) {
      const W = await welt(), wechsle = (g, f) => { const p = g.lies(CC), a = g.lies(KONTEN), zu = a.cur === "a1" ? "a2" : "a1"; a.data[a.cur] = p.mine; p.mine = a.data[zu]; delete a.data[zu]; a.cur = zu; g.setze(CC, J(p), null); g.setze(KONTEN, J(a), null); };
      const p1 = { ...profil(), teams: [["Team 1", 5501], ["Alt", 5601], ["Umbau", 5701]].map(([name, id]) => ({ name, team: ccTeam(id) })), roster: { 5501: spieler(5501, 60) } }, pc = await W.geraet("PC", { apps: [], daten: { [CC]: J({ mine: { ...profil(), teams: [{ name: "Team 1", team: ccTeam(1101) }] }, lab: profil(), best: { teams: [] } }), [KONTEN]: konten("a2", { a1: p1 }) } });
      await W.warte(20 * S); const h = await W.geraet("Handy", { apps: [] }); await W.warte((20 + vor) * S); wechsle(h); await W.warte(4 * S);
      { const p = h.lies(CC); p.mine.teams = p.mine.teams.filter(t => t.name !== "Alt"); p.mine.teams[1].team.slots[1] = spieler(5702); p.mine.roster[5501].lv = 80; h.setze(CC, J(p), null); }
      await W.warte(6 * S); wechsle(pc); await W.warte(3 * MIN); const p = parse(W.konto(CC)).mine, da = p.teams.map(t => t.name + " " + t.team.slots[1].id).join(", ");
      ok(da === "Team 1 5501, Umbau 5702" && p.roster[5501].lv === 80 && !ungleich(W).length && !W.auto().length, `beide öffnen nacheinander dasselbe andere Spielkonto: Was das Handy darin geändert hat, bleibt (${da}, Stufe ${p.roster[5501].lv}, ${W.auto().length} Sicherungen)`);
    }
  },
  "Zwei Tabs, einer wechselt das Spielkonto": async () => {
    // Der hintere Tab hört davon erst nach und nach, im Speicher steht aber schon alles. Hält er den Unterschied für eine Änderung seiner App, führt er Halbes zusammen
    for (const [traege, was, f] of [[0, "", null], [8, ", die Meldungen kommen nacheinander an", null], [300, ", sie kommen sehr langsam", null], [40, ", und der Mensch wechselt mittendrin zum hinteren", (v, h) => v.weg().then(() => h.da())], [40, ", und der hintere gleicht mittendrin ab", (v, h) => { void h.w.HFHAccount.sync(); }]]) {
      const W = await welt(), B = buch(), pc = await W.geraet("PC", { traege }), h = await W.geraet("Handy"), hinten = pc.tab, soll = [], ist = []; await W.warte(5 * S); await hinten.weg(); const vorn = await pc.auf(); await W.warte(5 * S);
      for (const neu of [true, false, true]) {
        await auf.cc(vorn, B, 0); await W.warte(3 * S); await auf.ccNeu(vorn, B); await W.warte(10 * S); await auf.konto(vorn, neu); await f?.(vorn, hinten); await W.warte(20 * S); if (!vorn.sichtbar) { await hinten.weg(); await vorn.da(); await W.warte(5 * S); }
        const d = vorn.app("cc"); soll.push(jeKonto(d.app[CC], d.konten)); ist.push(jeKonto(pc.lies(CC), pc.lies(KONTEN)));
      }
      await ausklingen(W); soll.push(soll.at(-1)); ist.push(jeKonto(h.lies(CC), h.lies(KONTEN))); const i = soll.findIndex((x, i) => x !== ist[i]);
      ok(i < 0 && !fehlt(W, B).length && !ungleich(W).length && !W.auto().length, `der vordere legt Spielkonten an und wechselt${was}: Jedes Team steht, wo es hingehört${i < 0 ? "" : ` · soll ${soll[i]} ist ${ist[i]}`}${W.auto().length ? ` · ${W.auto().length} Sicherungen` : ""}`);
    }
    // Vom Handy kam etwas für das offene Spielkonto. Die App am PC zeigt es noch nicht und wechselt von ihrem alten Stand aus
    const W = await welt(), B = buch(), pc = await W.geraet("PC"), h = await W.geraet("Handy"); await W.warte(5 * S); await auf.ccNeu(pc.tab, B); await auf.konto(pc.tab, true); await auf.cc(pc.tab, B, 1); await auf.konto(pc.tab); await W.warte(100 * S); await h.tab.weg(); await h.tab.da(); await W.warte(5 * S);
    await auf.cc(h.tab, B, 2); await W.warte(100 * S); await auf.konto(pc.tab); await W.warte(100 * S); const x = jeKonto(pc.lies(CC), pc.lies(KONTEN)), y = jeKonto(h.tab.app("cc").app[CC], h.tab.app("cc").konten); ok(x === y, `ein Team vom Handy kommt an, die App am PC wechselt, ohne es zu zeigen: Es bleibt in seinem Spielkonto${x === y ? "" : ` · soll ${y} ist ${x}`}`); await ausklingen(W); prüfe(W, B, "und überall steht dasselbe");
  },
  "Neue Spielkonten auf zwei Geräten": async () => {
    // Kennungen vergibt jedes Gerät selbst: Beide nennen ihr zweites Spielkonto a2
    const echt = { schutz: true }, namen = W => parse(W.konto(KONTEN)).list.map(a => a.name).join(), alles = (W, B, t) => ok(!fehlt(W, B).length && !verirrt(W, B).length && !ungleich(W).length && !W.auto().length, t + kurz(fehlt(W, B)) + kurz(verirrt(W, B)) + kurz(ungleich(W)));
    { const W = await welt(), B = buch(), pc = await W.geraet("PC", echt), h = await W.geraet("Handy", echt); await W.warte(5 * S); h.netz = false; await auf.konto(pc.tab, true, "Main"); await auf.konto(h.tab, true, "Zweit"); await W.warte(10 * S); h.netz = true; await h.tab.weg(); await h.tab.da(); await W.warte(10 * S);
      ok(namen(W).split(",").sort().join() === ",Main,Zweit", `beide noch leer, mit verschiedenen Namen: Es bleiben zwei · ${namen(W)}`); await auf.cc(h.tab, B, 0); await W.warte(10 * S); await pc.tab.weg(); await pc.tab.da(); await W.warte(10 * S); await auf.cc(pc.tab, B, 1); await ausklingen(W); alles(W, B, "danach baut jedes Gerät in seinem weiter"); }
    { const W = await welt(), B = buch(), pc = await W.geraet("PC", echt), h = await W.geraet("Handy", echt), t = await W.geraet("Tablet", echt); await W.warte(5 * S); h.netz = false; await auf.konto(h.tab, true, "Zweit"); await auf.cc(h.tab, B, 0); await auf.konto(pc.tab, true, "Main"); await auf.cc(pc.tab, B, 0); await W.warte(100 * S);
      t.netz = false; await auf.cc(t.tab, B, 1); await h.tab.weg(); h.netz = true; await h.tab.da(); await W.warte(10 * S); const wer = parse(W.konto(KONTEN)).list.find(a => a.id === "a2")?.name; ok(wer === "Main", `das Spielkonto, das schon im Konto stand, behält seine Kennung · a2 ist ${wer}`); t.netz = true; await ausklingen(W); alles(W, B, "drei Geräte, eins davon ohne Netz: Jedes Team steht in seinem Spielkonto"); }
    // Zwei leere Spielkonten: Wechselt man zwischen ihnen, ändert sich nur, welches offen ist, sonst nichts
    { const W = await welt(), B = buch(), pc = await W.geraet("PC", echt), h = await W.geraet("Handy", echt); await W.warte(5 * S); await auf.konto(pc.tab, true, "Main"); await auf.konto(pc.tab, true, "Zweit"); await W.warte(100 * S); await h.tab.weg(); await h.tab.da(); await W.warte(10 * S);
      await auf.konto(pc.tab, false); await W.warte(3 * S); await auf.cc(h.tab, B, 0); await W.warte(3 * S); await ausklingen(W); await ausklingen(W); alles(W, B, "am PC geht ein anderes leeres auf, am Handy entsteht im bisherigen ein Team: Es bleibt dort"); }
  },
  "Profile hier, Konten dort": async () => {
    // Der Simulator speichert zwei Einträge: Profile (das offene Spielkonto) und Konten (alle anderen, ihre Namen und welches offen ist). Zusammen ergeben sie einen Stand
    const echt = { schutz: true }, gut = (W, B, t) => ok(!fehlt(W, B).length && !verirrt(W, B).length && !ungleich(W).length && !W.auto().length, t + kurz(fehlt(W, B)) + kurz(verirrt(W, B)) + kurz(ungleich(W)));
    const beide = async () => { const W = await welt(), B = buch(), pc = await W.geraet("PC", echt), h = await W.geraet("Handy", echt); await W.warte(5 * S); await auf.konto(pc.tab, true, "Main"); await W.warte(100 * S); await h.tab.weg(); await h.tab.da(); await W.warte(10 * S); return { W, B, pc, h }; };
    const heisst = (pc, name) => { const d = pc.tab.app("cc"); d.konten.list.find(a => a.id === d.konten.cur).name = name; d.setze(KONTEN, J(d.konten)); };
    for (const erst of [true, false]) { const { W, B, pc, h } = await beide(); if (erst) { h.netz = false; await auf.cc(h.tab, B, 0); await h.tab.weg(); heisst(pc, "Umbenannt"); await W.warte(5 * S); h.netz = true; await h.tab.da(); } else { heisst(pc, "Umbenannt"); await W.warte(3 * S); await auf.cc(h.tab, B, 0); } for (const m of [...B.wo.keys()]) B.wo.set(m, "Umbenannt");
      await ausklingen(W); gut(W, B, `am PC umbenannt, am Handy ${erst ? "ohne Netz" : "kurz danach"} ein Team gebaut`); const n = h.lies(KONTEN).list.map(a => a.name).join(); ok(n === ",Umbenannt", "der neue Name bleibt · " + n); }
    { const { W, B, pc, h } = await beide(); await auf.cc(h.tab, B, 1); await auf.ccNeu(pc.tab, B); await auf.konto(pc.tab, true, "Zweit"); await ausklingen(W); gut(W, B, "am PC ein Team gebaut und gleich ein neues Spielkonto geöffnet, am Handy im bisherigen eins gebaut"); }
    // Der Tab, der gerade noch die Profile nachholt, bekommt die Antwort erst, als ein anderer Tab dort schon viel weiter ist
    { const { W, B, pc, h } = await beide(), t1 = h.tab; await t1.weg(); const t2 = await h.auf(); await W.warte(5 * S); h.netz = false; await auf.cc(t2, B, 0); await t2.weg(); heisst(pc, "Umbenannt"); B.wo.clear(); await W.warte(5 * S); let n = 0; W.bremse = (t, url) => t === t2 && /also=/.test(url) ? (n++, 20 * S) : 0; h.netz = true; await t2.da(); await W.warte(1 * S);
      await t2.weg(); await t1.da(); await W.warte(5 * S); await auf.ccNeu(t1, B); await W.warte(60 * S); W.bremse = null; await ausklingen(W); gut(W, B, `eine Antwort kommt zu spät, ein anderer Tab ist schon weiter${n ? "" : " · die Szene passt nicht mehr"}`); ok(n > 0, "die Antwort war wirklich unterwegs"); }
    // Beides ist unterwegs und wird abgelehnt, das weiß hier noch niemand. Im anderen Tab kommt das Team vom Handy dazu, und damit ändern sich nur noch die Konten
    { const { W, B, pc, h } = await beide(), t1 = pc.tab; await auf.cc(t1, B, 1); await W.warte(100 * S); await h.tab.weg(); await h.tab.da(); await W.warte(5 * S); W.bremse = (t, url) => t.G === pc && /sync$/.test(url) ? 15 * S : 0; await auf.cc(h.tab, B, 0); await W.warte(50); await h.tab.weg(); await auf.konto(t1, true, "Zweit"); await W.warte(2 * S); const nein = W.konto(CC).includes("90000") && !W.konto(KONTEN).includes("Zweit"); await t1.weg(); await pc.auf(); await W.warte(3 * S);
      const da = jeKonto(parse(W.konto(CC)), parse(W.konto(KONTEN))), soll = jeKonto(pc.lies(CC), pc.lies(KONTEN)); await h.tab.da(); await W.warte(3 * S); await auf.ccNeu(h.tab, B); await W.warte(MIN); W.bremse = null; await ausklingen(W); gut(W, B, `am PC geht ein neues Spielkonto auf, und die Antwort darauf braucht lange${nein ? "" : " · die Szene passt nicht mehr"}`);
      ok(da === soll, `dabei steht im Konto nie nur eine Hälfte davon${da === soll ? "" : ` · soll ${soll} ist ${da}`}`); }
  },
  "Eine App zeigt noch einen früheren Stand": async () => {
    // Sie lädt nicht neu, etwa weil man ein Ergebnis behalten will, und schreibt bei der nächsten Änderung alles so, wie sie es kennt
    const gut = (W, B, t, was = "") => ok(!was && !fehlt(W, B).length && !verirrt(W, B).length && !zurück(W, B).length && !ungleich(W).length && !W.auto().length, t + (was && ` · ${was}`) + kurz(fehlt(W, B)) + kurz(verirrt(W, B)) + kurz(zurück(W, B)) + kurz(ungleich(W)));
    // Beide Geräte legen a2 an. Das vom PC heißt nach dem Abgleich a2x, seine App nennt es weiter a2, und das ist jetzt ein anderes
    for (const auch of [false, true]) for (const [art, tut] of [["baut weiter", async (T, B) => { await auf.cc(T, B, 1); }], ["wechselt das Spielkonto und baut dort", async (T, B) => { await auf.konto(T); await auf.cc(T, B, 2); }],
      ["löscht es", async (T, B, auch) => { await auf.konto(T); const d = T.app("cc"), A = d.konten; if (!auch) for (const [m, wo] of B.wo) if (wo === "Zweit") { B.lebt.delete(m); B.tot.add(m); } A.list = A.list.filter(a => a.id !== "a2"); delete A.data.a2; d.setze(KONTEN, J(A)); }]]) {
      const W = await welt(), B = buch(), pc = await W.geraet("PC"), h = await W.geraet("Handy"), T = pc.tab; await W.warte(5 * S); pc.netz = false; await auf.konto(h.tab, true, "Main"); await auf.cc(h.tab, B, 0); await auf.konto(T, true, "Zweit"); await auf.cc(T, B, 0); await W.warte(10 * S); pc.netz = true; await W.warte(30 * S);
      if (auch) { await W.warte(70 * S); await h.tab.weg(); await h.tab.da(); await W.warte(5 * S); while (offen(h.tab.app("cc")) !== "Zweit") { const d = h.tab.app("cc"), A = d.konten, P = d.app[CC]; A.data[A.cur] = P.mine; A.cur = "a2x"; P.mine = A.data.a2x; delete A.data.a2x; d.schreib(); d.setze(KONTEN, J(A)); } await auf.cc(h.tab, B, 3); await W.warte(5 * S); void pc.tab.w.HFHAccount.sync(); await W.warte(5 * S); }
      const neu = pc.lies(KONTEN).list.some(a => a.id === "a2x" && a.name === "Zweit") && !T.geladen; await tut(T, B, auch); await W.warte(MIN); const namen = pc.lies(KONTEN).list.map(a => a.name).sort().join(); await ausklingen(W);
      gut(W, B, `das Spielkonto hat beim Abgleich eine neue Kennung bekommen${auch ? ", und das Handy hat dort auch etwas gebaut" : ""}, die App ${art}${auch && art === "löscht es" ? ": Dann bleibt es" : ""}`, !neu ? "die Szene passt nicht mehr" : namen !== (art === "löscht es" && !auch ? ",Main" : ",Main,Zweit") ? "Spielkonten: " + namen : "");
    }
    // Der Diamanten-Rechner liest vor jedem Speichern frisch (wiki/lib/stand.js) und kennt darum auch, was das Handy eben dazugelegt hat
    { const W = await welt(), B = buch(), K = "hfh-tools-diamanten-v1", pc = await W.geraet("PC"), h = await W.geraet("Handy"), quelle = n => ({ name: n, amount: 5, freq: "daily", on: true, day: 1 }), schreib = (T, f) => { const d = T.app("wiki"); d.setze(K, J(f(d.lies(K) || { v: 2, sources: [quelle("Alt")] }))); }; await W.warte(5 * S); schreib(pc.tab, v => v); await W.warte(100 * S);
      schreib(h.tab, v => ({ ...v, sources: v.sources.concat(quelle("Vom Handy")) })); await W.warte(3 * S); void pc.tab.w.HFHAccount.sync(); await W.warte(S); const da = J(pc.lies(K)).includes("Vom Handy") && !pc.tab.geladen;
      schreib(pc.tab, v => ({ ...v, sources: v.sources.filter(q => q.name !== "Vom Handy") })); await W.warte(MIN); await ausklingen(W); gut(W, B, "am Handy eine Einnahme dazu, am PC ohne neu zu laden wieder gelöscht: Sie bleibt weg", !da ? "die Szene passt nicht mehr" : J(W.konto(K)).includes("Vom Handy") ? "sie ist wieder da" : ""); }
    // Die Anmeldung ist abgelaufen. Zusammengeführt wird trotzdem, sonst stünde nach der nächsten Anmeldung ein Team im falschen Spielkonto
    { const W = await welt(), B = buch(), pc = await W.geraet("PC"), h = await W.geraet("Handy"), t1 = pc.tab; void h; await W.warte(5 * S); await auf.cc(t1, B, 0); await W.warte(10 * S); await t1.weg(); const t2 = await pc.auf(); await W.warte(5 * S); pc.tok = "abgelaufen"; await W.warte(100 * S); const ab = !t2.w.HFHAccount.user;
      await auf.ccNeu(t2, B); await auf.konto(t2, true, "Zweit"); await auf.cc(t2, B, 0); await W.warte(3 * S); await t2.weg(); t1.sichtbar = true; await auf.cc(t1, B, 1); await W.warte(3 * S); await t1.zu(); await t2.zu(); await pc.anmelden(U1); await pc.auf(); await ausklingen(W);
      gut(W, B, "die Anmeldung läuft ab, danach baut man in zwei Tabs", ab ? "" : "die Szene passt nicht mehr"); }
    // Ein Tab im Hintergrund geht zu und hat noch nicht gehört, was der vordere eben gespeichert hat
    { const rot = []; for (let p = 1; p < 400; p += 40) { const W = await welt(), B = buch(), pc = await W.geraet("PC", { schutz: true, traege: 8 }), t1 = pc.tab; await W.warte(5 * S); await auf.cc(t1, B, 1); await W.warte(5 * S); await t1.weg(); const t2 = await pc.auf(); await W.warte(5 * S);
        await auf.cc(t2, B, 0); await auf.konto(t2, true, "Zweit"); await W.warte(p); await t1.zu(); await ausklingen(W); if (fehlt(W, B).length || verirrt(W, B).length) rot.push(p + " ms"); }
      ok(!rot.length, "gleich nach dem Wechsel des Spielkontos schließt man einen Tab im Hintergrund" + kurz(rot)); }
    // Safari lässt die Hülle nach einem Neuladen erst hinein, wenn die App schon gelesen hat. Genau dazwischen speichert ein zweites Fenster
    { const W = await welt(), B = buch(), pc = await W.geraet("iPad", { safari: true }), t1 = pc.tab; await W.warte(5 * S); const t2 = await pc.auf(); await W.warte(5 * S); for (const app of ["wiki", "cc"]) t1.lade(app); await W.warte(10); await auf.tbNeu(t2, B); await auf.cc(t2, B, 0); await W.warte(MIN);
      const alt = J(t1.app("wiki").app[TB]).includes("90000"); await auf.tbNeu(t1, B); await auf.cc(t1, B, 1); await W.warte(MIN); await ausklingen(W); gut(W, B, "Safari: Eine App lädt neu, dabei speichert ein zweites Fenster, danach baut man in ihr weiter", alt ? "die Szene passt nicht mehr" : ""); }
    // Voller Speicher: Passt beim Wechsel nur einer der beiden Einträge hinein, stünde sonst ein Spielkonto im anderen
    for (const frei of [40, 400, 1500]) { const W = await welt(), B = buch(), pc = await W.geraet("PC"), T = pc.tab; await W.warte(5 * S); await auf.konto(T, true, "Zweit"); await auf.cc(T, B, 0); await auf.konto(T); await auf.cc(T, B, 1); await W.warte(10 * S); const vorher = jeKonto(pc.lies(CC), pc.lies(KONTEN));
      let n = 0; for (const [k, v] of pc.M) n += k.length + v.length; pc.platz = n + frei; let voll = false; const d = T.app("cc"); d.app[CC].mine.teams[2].team.slots[1] = { ...spieler(4001), notiz: "x".repeat(frei + 100) }; try { await auf.konto(T); } catch { voll = true; }
      const jetzt = jeKonto(pc.lies(CC), pc.lies(KONTEN)); await W.warte(MIN); pc.platz = 5e6; await ausklingen(W); gut(W, B, `der Speicher ist beim Wechsel des Spielkontos voll (${frei} Zeichen frei)`, !voll ? "die Szene passt nicht mehr" : jetzt !== vorher ? `vorher ${vorher}, danach ${jetzt}` : ""); }
  },
  "Alles zurücksetzen im CC-Simulator": async () => {
    // Im Konto und auf den anderen Geräten ist danach auch alles weg, sonst käme es gleich wieder. Vorher legt der Hub eine Sicherung an, bevor das Löschen hinausgeht
    const start = async (o = {}) => { const W = await welt(), B = buch(), pc = await W.geraet("PC", { schutz: true }), h = await W.geraet("Handy", { schutz: true, ...o }); await W.warte(5 * S); await auf.tbNeu(pc.tab, B); for (const i of [0, 1, 2]) await auf.cc(pc.tab, B, i); await auf.konto(pc.tab, true, "Zweit"); await auf.cc(pc.tab, B, 0); await W.warte(3 * MIN); return { W, B, pc, h }; };
    const stand = (W, da) => { const L = W.raw.prepare(`SELECT label, data FROM backups`).all().filter(b => /^Vor dem Zurücksetzen/.test(b.label)), g = nummern(J(L)); return { L, alle: da.every(m => g.has(m)) }; }, leer = W => !nummern(W.konto(CC) || "").size && !W.konto(KONTEN);
    { const { W, B, pc, h } = await start(), da = await auf.zurücksetzen(h.tab, B); await W.warte(3 * MIN); const { L, alle } = stand(W, da), hin = h.hinweise.filter(x => /ur\u00fcckgesetzt/.test(x));
      ok(da.length === 4 && leer(W) && !da.some(m => nummern([...pc.M].filter(e => /^hfh-cc-/.test(e[0])).join(" ")).has(m)), "am Handy zurückgesetzt: Auch im Konto und am PC ist alles weg"); ok(L.length === 1 && alle && !W.auto().length, `und beide Spielkonten liegen vollständig in einer Sicherung (${W.sicherungen.map(b => b.label.split(" · ")[0]).join(", ") || "keine"})`);
      ok(hin.length === 1 && /Konto/.test(hin[0]) && /Sicherungen/.test(hin[0]), `ein Hinweis sagt beides: ${hin[0] || h.hinweise.at(-1)}`); ok(!fehlt(W, B).length && !ungleich(W).length, "die anderen Apps bleiben, wie sie sind");
      await auf.cc(h.tab, B, 1); await W.warte(3 * MIN); ok(!fehlt(W, B).length && !zurück(W, B).length && !ungleich(W).length && W.sicherungen.length === 1, "danach geht es von vorn los, und nichts von früher kommt wieder"); }
    // Bis die Sicherung liegt, wartet das Löschen: ohne Netz, und wenn der Dienst sie gerade nicht nimmt
    for (const [t, zu, weiter] of [["ohne Netz", (W, h) => { h.netz = false; }, (W, h) => { h.netz = true; }], ["der Dienst nimmt sie erst später", W => W.raw.exec(`ALTER TABLE backups RENAME TO weg`), W => W.raw.exec(`ALTER TABLE weg RENAME TO backups`)]]) {
      const { W, B, h } = await start(); zu(W, h); const da = await auf.zurücksetzen(h.tab, B); await W.warte(3 * MIN); const zwischen = !leer(W); if (t === "ohne Netz") { await h.tab.zu(); weiter(W, h); await h.auf(); } else weiter(W, h); await W.warte(6 * MIN); const { L, alle } = stand(W, da);
      ok(zwischen && leer(W) && L.length === 1 && alle && !fehlt(W, B).length && !ungleich(W).length, `${t}: Solange bleibt im Konto alles, danach liegt die Sicherung da (${L.length})`); }
    { const { W, B, pc, h } = await start(); h.netz = false; const da = await auf.zurücksetzen(h.tab, B); await W.warte(MIN); const neu = await auf.cc(pc.tab, B, 1); await W.warte(MIN); h.netz = true; await h.tab.melde("online"); await W.warte(3 * MIN); const { L, alle } = stand(W, da);
      ok(imKonto(W, U1).has(neu) && L.length === 1 && alle && !ungleich(W).length, "ohne Netz zurückgesetzt, inzwischen hat der PC etwas geändert: Das bleibt, alles andere liegt in der Sicherung" + kurz(fehlt(W, B))); }
    // Der Speicher ist so voll, dass die Sicherung hier nicht warten kann (verpackt ist sie größer), und der Tab geht gleich zu
    for (const zu of [true, false]) { const { W, B, h } = await start(); h.setze("hfh-cc-notiz", J('"'.repeat(20000))); await W.warte(MIN); h.netz = false; h.platz = [...h.M].reduce((n, [k, v]) => n + k.length + v.length, 0) + 300; const da = await auf.zurücksetzen(h.tab, B); await W.warte(MIN); const voll = !h.M.has("hfh:acct:lost"), zwischen = !leer(W); if (zu) { await h.tab.zu(); await W.warte(MIN); }
      h.netz = true; if (zu) await h.auf(); else await h.tab.melde("online"); await W.warte(6 * MIN); const { L, alle } = stand(W, da); ok(voll && zwischen && leer(W) && L.length === 1 && alle && !fehlt(W, B).length && !ungleich(W).length && !h.M.has("hfh:acct:reset"), `der Speicher ist zu voll für die Sicherung${zu ? ", und der Tab geht zu" : ""}: Sie kommt trotzdem ins Konto, bevor etwas hinausgeht (${L.length}, ${voll}, ${zwischen})`); }
    // Der Simulator ist unter seiner eigenen Adresse offen (/cc/, so finden ihn Suchmaschinen): Dort hört kein Hub mit. Dann kommt die Sicherung aus dem Konto
    for (const [t, zu, weiter] of [["der Hub ist daneben offen", 0, 0], ["der Hub öffnet erst danach", 1, 0], ["dort baut man gleich weiter, der Hub öffnet erst danach", 1, 1]]) {
      const { W, B, pc, h } = await start(), T = await pc.auf("cc"); if (zu) await pc.tabs[0].zu(); await W.warte(5 * S); const da = await auf.zurücksetzen(T, B); if (weiter) await auf.cc(T, B, 1); await W.warte(MIN); if (zu) { await T.zu(); await W.warte(STD); await pc.auf(); } await W.warte(3 * MIN); const { L, alle } = stand(W, da);
      ok((weiter || leer(W)) && !zurück(W, B).length && L.length === 1 && alle && !fehlt(W, B).length && !ungleich(W).length && pc.hinweise.filter(x => /ur\u00fcckgesetzt/.test(x)).length === 1 && !pc.M.has("hfh:acct:reset"), `im Simulator ohne Hub zurückgesetzt, ${t}: Auch dann liegt vorher eine Sicherung im Konto (${L.length})`);
      await auf.cc(h.tab, B, 2); await W.warte(3 * MIN); ok(!fehlt(W, B).length && !zurück(W, B).length && !ungleich(W).length && W.sicherungen.length === 1, "und danach geht es normal weiter"); }
    { const W = await welt(), B = buch(), pc = await W.geraet("PC", { uid: null }); await W.warte(5 * S); await auf.cc(pc.tab, B, 0); await W.warte(5 * S); await auf.zurücksetzen(pc.tab, B); await W.warte(MIN); ok(!nummern(pc.M.get(CC)).size && !pc.M.has("hfh:acct:lost") && !W.sicherungen.length && !pc.hinweise.length, "ohne Anmeldung bleibt es, wie es war");
      // Meldet man sich danach an, war das vor dem Abgleich: Das Konto behält alles, und es braucht keine Sicherung
      const h = await W.geraet("Handy"); await W.warte(5 * S); await auf.cc(h.tab, B, 0); await W.warte(MIN); await pc.tab.zu(); await pc.anmelden(U1); await pc.auf(); await W.warte(3 * MIN); ok(!fehlt(W, B).length && !ungleich(W).length && !W.sicherungen.some(b => /^Vor dem Zur/.test(b.label)) && !pc.M.has("hfh:acct:reset"), "und meldet man sich danach an, bleibt im Konto alles" + kurz(fehlt(W, B)) + ` (${W.sicherungen.map(b => b.label).join(", ")})`); }
  },
  "Zwei Tabs im selben Augenblick": async () => {
    // Jeder Tab hat seinen eigenen Prozess: Was der andere eben geschrieben hat, steht hier noch nicht, und keiner merkt beim Schreiben, dass er es ersetzt
    const gut = (W, B, t) => ok(!fehlt(W, B).length && !verirrt(W, B).length && !ungleich(W).length && !W.auto().length, t + kurz(fehlt(W, B)) + kurz(verirrt(W, B)) + kurz(ungleich(W)));
    for (const [t, eins, zwei] of [["je ein Team im Team Builder", (T, B) => auf.tbNeu(T, B), (T, B) => auf.tbNeu(T, B)], ["je ein Team im selben Spielkonto", (T, B) => auf.cc(T, B, 0), (T, B) => auf.cc(T, B, 1)], ["ein Team, und der andere wechselt das Spielkonto", (T, B) => auf.cc(T, B, 0), T => auf.konto(T)], ["umgekehrt", T => auf.konto(T), (T, B) => auf.cc(T, B, 0)],
      ["ein Team, und der andere öffnet ein neues leeres Spielkonto (jeder schreibt nur einen der beiden Einträge)", (T, B) => auf.cc(T, B, 0), T => auf.konto(T, true, "Dritt")], ["auch das umgekehrt", T => auf.konto(T, true, "Dritt"), (T, B) => auf.cc(T, B, 0)],
      ["je ein Team, und beide gehen danach sofort ins selbe andere Spielkonto", async (T, B) => { await auf.cc(T, B, 0); await auf.konto(T); }, async (T, B) => { await auf.cc(T, B, 1); await auf.konto(T); }]]) {
      const rot = []; for (let p = 0; p < 16; p++) { const W = await welt(), B = buch(), pc = await W.geraet("PC", { prozesse: true }), t1 = pc.tab; await W.warte(5 * S); await auf.konto(t1, true, "Zweit"); await auf.cc(t1, B, 2); await auf.konto(t1); await W.warte(5 * S); const t2 = await pc.auf(); await W.warte(5 * S);
        await eins(t1, B); if (p) await W.warte(p); await zwei(t2, B); await W.warte(MIN); await ausklingen(W); if (fehlt(W, B).length || verirrt(W, B).length || ungleich(W).length) rot.push(p + " ms" + kurz(fehlt(W, B)) + kurz(verirrt(W, B))); }
      ok(!rot.length, `zwei Fenster nebeneinander speichern zugleich: ${t}` + kurz(rot)); }
    { const W = await welt(), B = buch(), pc = await W.geraet("PC", { prozesse: true, schutz: true }), h = await W.geraet("Handy", { schutz: true }), t1 = pc.tab; await W.warte(5 * S); const t2 = await pc.auf(); await W.warte(5 * S); pc.netz = false; await auf.cc(t1, B, 0); await W.warte(S); await auf.konto(h.tab, true, "Main"); await auf.cc(h.tab, B, 1); await W.warte(10 * S);
      pc.netz = true; await Promise.all([t1, t2].map(t => t.melde("online"))); await W.warte(MIN); await ausklingen(W); gut(W, B, "das Netz ist wieder da, beide Tabs gleichen in derselben Sekunde ab"); }
    // Die App im ersten Tab nennt das Spielkonto noch bei seiner früheren Kennung, die inzwischen das vom Handy trägt
    for (const [t, zwei] of [["der andere Tab baut im selben Spielkonto", (T, B) => auf.cc(T, B, 1)], ["der andere wechselt das Spielkonto und baut dort", async (T, B) => { await auf.konto(T); await auf.cc(T, B, 1); }]]) { const rot = [];
      for (let p = 0; p < 10; p++) { const W = await welt(), B = buch(), pc = await W.geraet("PC", { prozesse: true }), h = await W.geraet("Handy"), t1 = pc.tab; await W.warte(5 * S); pc.netz = false; await auf.konto(h.tab, true, "Main"); await auf.cc(h.tab, B, 0); await auf.konto(t1, true, "Zweit"); await auf.cc(t1, B, 0); await W.warte(10 * S); pc.netz = true; await W.warte(30 * S);
        if (t1.geladen || !pc.lies(KONTEN).list.some(a => a.id === "a2x" && a.name === "Zweit")) rot.push("die Szene passt nicht mehr"); const t2 = await pc.auf(); await W.warte(5 * S);
        const los = [() => auf.cc(t1, B, 2), () => zwei(t2, B)]; if (p % 2) los.reverse(); await los[0](); if (p > 1) await W.warte(p >> 1); await los[1](); await W.warte(MIN); await ausklingen(W); if (fehlt(W, B).length || verirrt(W, B).length || ungleich(W).length) rot.push((p >> 1) + " ms" + (p % 2 ? " umgekehrt" : "") + kurz(fehlt(W, B)) + kurz(verirrt(W, B))); }
      ok(!rot.length, `ein Spielkonto mit neuer Kennung, die App hat noch die alte, und ${t}` + kurz(rot)); }
    // Der Simulator hat hier noch nie etwas gespeichert. Vom neuen Spielkonto ist erst der eine der beiden Einträge da, wenn der erste Tab die Antwort einarbeitet
    { const rot = []; for (const p of [9, 13, 17, 21]) { const W = await welt(), B = buch(), pc = await W.geraet("PC", { schutz: true }), h = await W.geraet("Handy", { prozesse: true, schutz: true }), t1 = h.tab; await W.warte(5 * S); const t2 = await h.auf(); await W.warte(5 * S); await auf.cc(pc.tab, B, 0); await W.warte(3 * S);
        W.bremse = t => t === t1 ? 24 : 0; await t1.melde("online"); await W.warte(p); await auf.konto(t2, true, "Zweit"); await W.warte(MIN); W.bremse = null; await ausklingen(W); if (fehlt(W, B).length || verirrt(W, B).length || ungleich(W).length) rot.push(p + " ms" + kurz(fehlt(W, B)) + kurz(verirrt(W, B))); }
      ok(!rot.length, "ein neues Gerät mit zwei Tabs: Der erste holt gerade die Teams, da legt der andere das erste neue Spielkonto an. Die Teams bleiben in ihrem" + kurz(rot)); }
    // Beide schreiben denselben Text (ein leeres Spielkonto) und einen anderen dazu. Für den zweiten gleichen gibt es keine Meldung, den ersten hält man für seinen eigenen
    { const rot = []; for (let p = 0; p < 40; p++) { const W = await welt(), B = buch(), pc = await W.geraet("PC", { schutz: true }), h = await W.geraet("Tablet", { prozesse: true, schutz: true }), t1 = h.tab; await W.warte(5 * S); const t2 = await h.auf(); await W.warte(5 * S); await auf.cc(pc.tab, B, 0); await auf.konto(pc.tab, true, "Zweit"); await W.warte(5 * S);
        await t1.melde("online"); await W.warte(p); await auf.cc(t2, B, 1); await auf.konto(t2, true, "Dritt"); await W.warte(MIN); await ausklingen(W); if (fehlt(W, B).length || verirrt(W, B).length || ungleich(W).length) rot.push(p + " ms" + kurz(fehlt(W, B)) + kurz(verirrt(W, B))); }
      ok(!rot.length, "ein neues Gerät mit zwei Tabs: Der erste holt gerade ein leeres offenes Spielkonto, der andere legt eins an. Die Teams in den anderen bleiben" + kurz(rot)); }
    { const rot = []; for (let p = 26; p < 34; p += 2) for (let q = 20; q < 110; q += 15) { const W = await welt(), B = buch(), pc = await W.geraet("PC", { schutz: true }), h = await W.geraet("Handy", { prozesse: true, schutz: true, traege: 16 }), t1 = h.tab; await W.warte(5 * S); const t2 = await h.auf(); await W.warte(5 * S); await auf.cc(pc.tab, B, 0); await auf.konto(pc.tab, true, "Zweit"); await W.warte(100 * S);
        await auf.konto(pc.tab); await auf.cc(pc.tab, B, 1); await W.warte(5 * S); await t1.melde("online"); await W.warte(p); await auf.cc(t2, B, 0); await W.warte(q); await auf.konto(t2); await W.warte(MIN); await ausklingen(W); if (fehlt(W, B).length || verirrt(W, B).length || ungleich(W).length) rot.push(p + "+" + q + " ms" + kurz(fehlt(W, B)) + kurz(verirrt(W, B))); }
      ok(!rot.length, "der andere Tab holt gerade ein anderes Spielkonto, hier speichert man ein Team, und der Simulator lädt neu, als erst die Hälfte da ist: Das Team bleibt in seinem Spielkonto" + kurz(rot)); }
    // Beim ersten Öffnen nach dem Umbau gibt es noch keine Prüfsumme (SUM in hub/login.js). Ein Simulator ohne Hub schreibt nie eine, und in einem Browser, der nichts
    // meldet, darf der Hub sie nicht vergessen. p: Der erste Tab schickt etwa 60 ms nach dem
    // Anstoß, die beiden Hälften des Wechsels kommen 3 ms auseinander an. halb = so lange stand im Konto nur die eine
    for (const [t, taub, ohne] of [["der Simulator läuft daneben ohne Hub", false, "cc"], ["der Browser meldet nichts", true]]) { const rot = []; for (let p = 38; p < 56; p++) { const B = buch(), m = frisch(B), da = profil(); da.teams[0].team = ccTeam(m); B.wo.set(m, "");
        const W = await welt(), pc = await W.geraet("PC", { prozesse: true, schutz: true, taub, daten: { [CC]: J({ mine: da }), [KONTEN]: J({ cur: "a1", list: [{ id: "a1", name: "" }], data: {} }) } }), t1 = pc.tab; await W.warte(5 * S); const t2 = await pc.auf(ohne); await W.warte(5 * S); if (!ohne) await auf.tbNeu(t2, B); await W.warte(10 * S);
        const da0 = fehlt(W, B).length; await t1.melde("online"); await W.warte(p); await auf.konto(t2, true, "Zweit"); let halb = 0; for (let i = 0; i < 40; i++) { await W.warte(1); if (fehlt(W, B).length) halb++; } await W.warte(MIN); await ausklingen(W);
        if (da0 || halb || fehlt(W, B).length || verirrt(W, B).length || ungleich(W).length) rot.push(p + " ms" + (da0 ? " · die Szene passt nicht mehr" : halb ? " halb" : "") + kurz(fehlt(W, B)) + kurz(verirrt(W, B)) + kurz(ungleich(W))); }
      ok(!rot.length, `das erste Mal nach dem Umbau, ${t}, und man wechselt im anderen Tab das Spielkonto: Es geht nie nur die eine Hälfte ins Konto` + kurz(rot)); }
    // Danach steht wieder derselbe Text da wie vor dem ersten Wechsel, und die Meldung zum ersten kommt erst jetzt: Das war kein anderer Tab
    { const rot = []; for (const n of [6, 12]) { const W = await welt(), B = buch(), pc = await W.geraet("PC", { prozesse: true, schutz: true, traege: 3000 }), T = pc.tab; await W.warte(5 * S); await auf.cc(T, B, 0); await W.warte(MIN); await auf.konto(T, true, "Zweit"); await W.warte(n * S); await auf.konto(T); await ausklingen(W); if (fehlt(W, B).length || verirrt(W, B).length) rot.push(n + " s"); }
      ok(!rot.length, "ein sehr langsames Gerät, ein neues Spielkonto angelegt und gleich wieder zurück" + kurz(rot)); }
    // Beide schicken beim Schließen in derselben Millisekunde, der eine etwas mehr als der andere. Trügen beide Sendungen dieselbe Nummer, gälte die abgelehnte als angekommen
    { const rot = []; for (const um of [false, true]) for (const p of [10, 30]) { const W = await welt(), B = buch(), pc = await W.geraet("PC", { prozesse: true, traege: 50 }), h = await W.geraet("Handy"), t1 = pc.tab; await W.warte(5 * S); const t2 = await pc.auf(); await W.warte(100 * S); await auf.cc(t1, B, 0); await W.warte(S); await auf.tbNeu(t2, B); await W.warte(p);
        const los = [t1, t2]; if (um) los.reverse(); await Promise.all(los.map(t => t.zu())); await W.warte(5 * S); await h.tab.weg(); await h.tab.da(); await W.warte(5 * S); await auf.tbNeu(h.tab, B); await W.warte(10 * S); await pc.auf(); await W.warte(MIN); await ausklingen(W); if (fehlt(W, B).length || ungleich(W).length) rot.push(p + " ms" + (um ? " umgekehrt" : "") + kurz(fehlt(W, B)) + kurz(ungleich(W))); }
      ok(!rot.length, "der Browser wird mit zwei offenen Fenstern geschlossen, eben kam noch ein Team dazu" + kurz(rot)); }
    // Der erste arbeitet im Hintergrund noch eine Antwort ein, da verlässt man auch den zweiten. Beide speichern dabei, wie weit der Abgleich ist
    { const rot = [], doppelt = W => { const L = parse(W.konto(TB)).list.map(t => t.slots[1]?.id).filter(Boolean); return L.filter((m, i) => L.indexOf(m) < i); };
      for (let p = 530; p < 630; p += 5) { const W = await welt(), B = buch(), pc = await W.geraet("PC"), h = await W.geraet("Handy", { prozesse: true, traege: 100 }), t1 = h.tab; await W.warte(5 * S); const t2 = await h.auf(); await t2.weg(); await W.warte(100 * S); await auf.tbNeu(pc.tab, B); await auf.ccNeu(pc.tab, B); await W.warte(5 * S);
        h.her = 100; await auf.cc(t1, B, 0); await W.warte(800); await auf.tbNeu(t1, B); await W.warte(50); await t1.weg(); await t2.da(); await W.warte(p); await t2.weg(); await t1.da(); await W.warte(MIN); await ausklingen(W); if (fehlt(W, B).length || ungleich(W).length || doppelt(W).length) rot.push(p + " ms" + kurz(fehlt(W, B)) + kurz(doppelt(W))); }
      ok(!rot.length, "zwei Tabs, man wechselt zweimal schnell, während der erste noch abgleicht: Kein Team steht doppelt da" + kurz(rot)); }
    // Meldet ein Browser dem Fenster daneben nichts, bleibt es wie ohne dieses Fenster: Nichts wartet auf Meldungen, die nie kommen
    { const W = await welt(), B = buch(), pc = await W.geraet("PC", { taub: true }), h = await W.geraet("Handy"); await W.warte(5 * S); await auf.cc(pc.tab, B, 0); await W.warte(4 * S); let n = 0; for (let i = 0; i < 12; i++) { await auf.tbNeu(pc.tab, B); await W.warte(2 * S); if (!fehlt(W, B).length) n++; }
      ok(n > 5, `der Browser meldet dem Fenster daneben nichts, und man baut ein Team nach dem anderen: Sie kommen trotzdem laufend ins Konto (${n} von 12-mal war nach zwei Sekunden alles da)`); await auf.cc(h.tab, B, 1); await ausklingen(W); gut(W, B, "und am Ende steht überall alles"); }
  },
  "Zwei Fenster auf einem ausgelasteten Computer": async () => {
    // Die Fenster hören voneinander erst nach Sekunden. Fehlt beim anderen etwas, hat er es gelöscht oder nur noch nicht gekannt. Das steht dabei (WAY in hub/login.js)
    const zwei = async traege => { const W = await welt(), B = buch(), pc = await W.geraet("PC", { prozesse: true, traege }), t1 = pc.tab; await W.warte(5 * S); const t2 = await pc.auf(); await W.warte(5 * S); return { W, B, t1, t2 }; };
    const rest = (W, B) => kurz(fehlt(W, B)) + (zurück(W, B).length ? " wieder da:" + kurz(zurück(W, B)) : "") + kurz(ungleich(W));
    { const rot = []; for (const traege of [0, 8, 60, 400]) for (const prozesse of [false, true]) { const W = await welt(), B = buch(), pc = await W.geraet("PC", { prozesse, traege }), t1 = pc.tab; await W.warte(5 * S); await auf.tbNeu(t1, B); const m = await auf.tbNeu(t1, B); await W.warte(300); await t1.weg(); const t2 = await pc.auf(); await W.warte(30);
        const i = t2.app("wiki").app[TB].list.findIndex(t => t.slots[1]?.id === m); if (i >= 0) await auf.tbWeg(t2, B, i); await W.warte(30); await auf.tbNeu(t2, B); await t2.weg(); await t1.da(); await W.warte(30); await auf.tbNeu(t1, B); await W.warte(MIN); await ausklingen(W); if (i < 0 || rest(W, B)) rot.push(traege + " ms" + (prozesse ? " eigene Prozesse" : "") + (i < 0 ? " · die Szene passt nicht mehr" : "") + rest(W, B)); }
      ok(!rot.length, "hier eben angelegt, im neuen Fenster gleich gelöscht, dann hier weitergebaut: Das Gelöschte bleibt weg" + kurz(rot)); }
    { const rot = []; for (const p of [50, 500, 1200, 2500]) { const { W, B, t1, t2 } = await zwei(1500); await auf.tbNeu(t1, B); await auf.tbNeu(t2, B); await W.warte(p); await auf.tbNeu(t1, B); await W.warte(20); await auf.tbNeu(t2, B); await W.warte(p); await auf.tbNeu(t1, B); await W.warte(MIN); await ausklingen(W); if (rest(W, B)) rot.push(p + " ms" + rest(W, B)); }
      ok(!rot.length, "beide speichern zugleich, dann eins noch einmal, bevor das andere etwas davon hört" + kurz(rot)); }
    { const rot = []; for (const n of [3, 8, 25]) for (const um of [false, true]) { const { W, B, t1, t2 } = await zwei(400); for (let r = 0; r < 2; r++) { const los = [() => auf.tbNeu(t1, B), () => auf.tbNeu(t2, B)]; if (um) los.reverse(); for (const f of los) await f(); for (let i = 0; i < n; i++) { await W.warte(40); await auf.tbNeu(t2, B); } } await W.warte(MIN); await ausklingen(W); if (rest(W, B)) rot.push(n + (um ? " umgekehrt" : "") + rest(W, B)); }
      ok(!rot.length, "eins speichert ohne Pause, das andere zweimal dazwischen" + kurz(rot)); }
    // Lädt oder rechnet ein Fenster lange ohne Pause, hört es so lange nichts. Das heißt nicht, dass dieser Browser nichts meldet (deaf in hub/login.js)
    { const rot = []; for (const s of [2, 4, 8]) for (const um of [false, true]) { const W = await welt(), B = buch(), pc = await W.geraet("PC", { prozesse: true, traege: 1 }), t2 = pc.tab; await W.warte(5 * S); const t1 = await pc.auf(); t1.frei = uhr + (s + 1) * S;
        const los = [() => auf.tbNeu(t2, B), () => auf.tbNeu(t1, B)]; if (um) los.reverse(); for (const f of los) await f(); await W.warte(s * S); await auf.tbNeu(t1, B); await W.warte(MIN); await ausklingen(W); if (rest(W, B)) rot.push(s + " s" + (um ? " umgekehrt" : "") + rest(W, B)); }
      ok(!rot.length, "beide speichern zugleich, eins ist dabei noch beim Laden und hört erst Sekunden später davon" + kurz(rot)); }
    // 31.12.2026, so ging im echten Browser ein eben gebautes Team verloren: Beide legen im selben Augenblick eins an (im Team Builder sind das zwei Schritte:
    // anlegen, benennen). Das zweite Fenster stockt zwischen seiner Herkunft und seinem Stand (zaeh), darum steht am Ende seine Herkunft nicht mehr in WAY und
    // sein Stand ohne das Team des ersten da. Das erste hört davon nichts und speichert über eine Sekunde später wieder
    { const rot = []; for (const lag of [3, 30]) for (const traege of [0, 2500]) for (const p of [300, 1200, 2100]) for (const voll of [false, true]) {
        const W = await welt(), pc = await W.geraet("PC", { prozesse: lag, traege }), t1 = pc.tab; await W.warte(5 * S); const t2 = await pc.auf(); await W.warte(5 * S); t2.zaeh = 60;
        const neu = async (T, name) => { const d = T.app("wiki"), L = d.app[TB].list, t = { name: "Team " + (L.length + 1), slots: {}, libero: null, bench: {}, coach: null }; L.push(t); d.schreib(); await null; t.name = name; d.schreib(); await null; if (voll) { await W.warte(40); t.slots[1] = { id: ++marke }; d.schreib(); await null; } };
        await neu(t2, "Y"); await W.warte(20); await neu(t1, "X"); await W.warte(p); await neu(t1, "X2"); await W.warte(400); await neu(t2, "Y2");
        await W.warte(MIN); await ausklingen(W); const da = teams(W.konto(TB)), falsch = ["X", "Y", "X2", "Y2"].filter(n => da.filter(x => x === n).length !== 1).map(n => n + " " + da.filter(x => x === n).length + "-mal");
        if (falsch.length || da.length !== 5 || ungleich(W).length) rot.push(`Abschrift ${lag} ms, Meldung ${traege} ms, Pause ${p} ms${voll ? ", mit Spieler" : ""}: ${falsch.join(", ")} [${da.join(", ")}]` + kurz(ungleich(W))); }
      ok(!rot.length, "beide legen zugleich ein Team an und benennen es, eins stockt dabei, das andere speichert Sekunden später wieder: Keins fehlt" + (rot.length ? "\n  " + rot.join("\n  ") : "")); }
    // Dasselbe, nur hat das stockende Fenster das Team des anderen gekannt und gelöscht: Dann bleibt es weg, wie lange das auch her ist
    { const rot = []; for (const lag of [3, 30]) for (const traege of [0, 2500]) for (const p of [300, 1200, 2100]) {
        const W = await welt(), B = buch(), pc = await W.geraet("PC", { prozesse: lag, traege }), t1 = pc.tab; await W.warte(5 * S); const t2 = await pc.auf(); await W.warte(5 * S); t2.zaeh = 60;
        const m = await auf.tbNeu(t1, B, "X"); await W.warte(6 * S); await t2.lade("wiki"); const i = t2.app("wiki").app[TB].list.findIndex(t => t.slots[1]?.id === m); if (i >= 0) await auf.tbWeg(t2, B, i); await W.warte(20); await auf.tbNeu(t1, B, "Z");
        await W.warte(p); await auf.tbNeu(t1, B, "Z2"); await W.warte(400); await auf.tbNeu(t2, B, "V"); await W.warte(MIN); await ausklingen(W);
        if (i < 0 || rest(W, B)) rot.push(`Abschrift ${lag} ms, Meldung ${traege} ms, Pause ${p} ms` + (i < 0 ? " · die Szene passt nicht mehr" : "") + rest(W, B) + " [" + teams(W.konto(TB)).join(", ") + "]"); }
      ok(!rot.length, "eins löscht dabei ein Team des anderen, das es kannte: Das bleibt weg, und sonst fehlt keins" + (rot.length ? "\n  " + rot.join("\n  ") : "")); }
  },
  "Zwei Hub-Konten in einem Browser": async () => {
    // Ein Tab von vorhin zeigt noch die Teams des vorigen Kontos. Was man dort jetzt anlegt, gehört dem Konto, das inzwischen angemeldet ist. Alles andere nicht
    const fremd = (W, uid, B) => [...B.lebt, ...B.tot].filter(m => imKonto(W, uid).has(m)), rest = (W, A, Z) => kurz(fehlt(W, A, U1)) + kurz(fehlt(W, Z, U2)) + (fremd(W, U2, A).length ? " im anderen Konto:" + kurz(fremd(W, U2, A)) : "") + (fremd(W, U1, Z).length ? " im ersten Konto:" + kurz(fremd(W, U1, Z)) : "");
    for (const [t, weg, zurueck] of [["ohne Netz", g => { g.netz = false; }, g => { g.netz = true; }], ["mit langsamem Netz", g => { g.hin = g.her = 700; }, g => { g.hin = g.her = 0; }]]) { const rot = []; for (const prozesse of [false, true]) for (const p of [0, 1, 20, 160, 1000]) {
        const W = await welt(), A = buch(), Z = buch(), pc = await W.geraet("PC", { prozesse, schutz: true }), t1 = pc.tab; await W.geraet("Handy", { uid: U2 }); await W.warte(5 * S); for (let i = 0; i < 3; i++) await auf.tbNeu(t1, A, "Geheim " + i); await auf.cc(t1, A, 0); await W.warte(3 * S); await auf.tbNeu(t1, A); await auf.konto(t1, true, "Zweit"); await auf.cc(t1, A, 1); await W.warte(10 * S);
        await t1.weg(); await pc.anmelden(U2); const t2 = await pc.auf(); await W.warte(5 * S); weg(pc); await t2.weg(); await t1.da(); await W.warte(p); await auf.tbNeu(t1, Z); await auf.cc(t1, Z, 2); await W.warte(20 * S); zurueck(pc); await W.warte(3 * MIN); const r = rest(W, A, Z); if (r) rot.push(p + " ms" + (prozesse ? " eigene Prozesse" : "") + r); }
      ok(!rot.length, `im neuen Tab meldet sich jemand anders an, dann legt man im alten ${t} ein Team an: Nur dieses kommt ins neue Konto` + kurz(rot)); }
    // Der alte Tab war beim ersten Wechsel vorn. Danach geht es ohne ihn hin und zurück, und wieder ist das zweite Konto dran. Er weiß also, wer angemeldet ist
    { const rot = []; for (const leer of [true, false]) for (const prozesse of [false, true]) for (const cc of [false, true]) for (const p of [0, 20]) { const W = await welt(), A = buch(), Z = buch(), pc = await W.geraet("PC", { prozesse, schutz: true }), t1 = pc.tab, h = leer ? null : await W.geraet("Handy", { uid: U2 }); await W.warte(5 * S);
        if (h) { await auf.tbNeu(h.tab, Z); await auf.cc(h.tab, Z, 0); } await auf.tbNeu(t1, A); await auf.cc(t1, A, 0); await W.warte(10 * S); await t1.weg(); await pc.anmelden(U2); const t2 = await pc.auf(); await W.warte(5 * S); await t2.weg(); await t1.da(); await W.warte(5 * S); await t1.weg();
        await pc.anmelden(U1); await t2.da(); await W.warte(5 * S); await auf.tbNeu(t2, A); await auf.cc(t2, A, 1); await W.warte(10 * S); await t2.weg(); await pc.anmelden(U2); const t3 = await pc.auf(); await W.warte(5 * S);
        await t3.weg(); await t1.da(); await W.warte(p); await (cc ? auf.cc(t1, Z, 2) : auf.tbNeu(t1, Z)); await W.warte(MIN); const r = rest(W, A, Z); if (r) rot.push(p + " ms" + (leer ? " leeres Konto" : "") + (prozesse ? " eigene Prozesse" : "") + r); }
      ok(!rot.length, "die Konten wechseln hin und her: Im alten Tab steht immer, was dem gehört, der gerade angemeldet ist" + kurz(rot)); }
    // Zwei Fenster nebeneinander, und man tippt im alten genau in dem Augenblick, in dem sich im neuen jemand anders anmeldet (Q). Bis das alte neu geladen hat,
    // nimmt der Hub dort nichts mehr an: Es entstünde auf dem Stand des ersten Kontos
    for (const [t, traege] of [["", 0], [", die Meldungen kommen spät", 30]]) { const rot = []; for (const prozesse of [false, true]) for (const p of [0, 5, 10, 20, 60, 140, 180]) { const W = await welt(), A = buch(), Z = buch(), Q = buch(), pc = await W.geraet("PC", { prozesse, schutz: true, traege }), t1 = pc.tab; await W.warte(5 * S);
        for (let i = 0; i < 3; i++) await auf.tbNeu(t1, A); await auf.cc(t1, A, 0); await W.warte(3 * S); await auf.tbNeu(t1, A); await auf.konto(t1, true, "Zweit"); await auf.cc(t1, A, 1); await W.warte(30 * S);
        await pc.anmelden(U2); const t2 = await pc.auf(); await W.warte(p); await auf.tbNeu(t1, Q); await auf.cc(t1, Q, 2); await W.warte(MIN); await auf.tbNeu(t1, Z); await auf.cc(t2, Z, 0); await W.warte(10 * S);
        for (const t of [...pc.tabs]) await t.zu(); for (const u of [U1, U2]) { await pc.anmelden(u); const t = await pc.auf(); await W.warte(MIN); await t.zu(); } const r = rest(W, A, Z); if (r) rot.push(p + " ms" + (prozesse ? " eigene Prozesse" : "") + r); }
      ok(!rot.length, `zwei Fenster nebeneinander, im neuen meldet sich jemand anders an, im alten tippt man weiter${t}: Vom ersten Konto kommt nichts ins zweite, und beide haben alles` + kurz(rot)); }
    // Der alte Tab gleicht gerade ab, während sich im neuen jemand anders anmeldet. Vom Wechsel hört er Eintrag für Eintrag, und mittendrin speichert er den
    // Zustand des Abgleichs. Bliebe seiner stehen, gälte das zweite Konto hier als Stand des ersten, und dessen Teams wären gelöscht
    for (const [t, prozesse, antwort] of [["", true, "acc"], [", die Meldungen kommen spät", 40, "acc"], [" und die Daten aus diesem Browser übernimmt", true, "dev"]]) { const rot = []; for (let p = 0; p < 300; p += 10) { const W = await welt(), A = buch(), Z = buch(), pc = await W.geraet("PC", { prozesse, schutz: true, antwort }), t1 = pc.tab, h = await W.geraet("Handy", { uid: U2 }); await W.warte(5 * S);
        await auf.tbNeu(h.tab, Z); await auf.cc(h.tab, Z, 0); await auf.tbNeu(t1, A); await auf.cc(t1, A, 0); await W.warte(10 * S); pc.netz = false; await auf.tbNeu(t1, A); await W.warte(8 * S); await t1.weg(); pc.netz = true; await t1.da(); await W.warte(p);
        await pc.anmelden(U2); const t2 = await pc.auf(); await W.warte(MIN); await auf.tbNeu(t2, Z); await W.warte(10 * S); pc.antwort = "acc"; for (const t of [...pc.tabs]) await t.zu(); for (const u of [U1, U2]) { await pc.anmelden(u); const t = await pc.auf(); await W.warte(MIN); await t.zu(); } const r = antwort === "acc" ? rest(W, A, Z) : kurz(fehlt(W, A, U1)) + kurz(fehlt(W, Z, U2)) + kurz(fehlt(W, A, U2)); if (r) rot.push(p + " ms" + r); }
      ok(!rot.length, `der alte Tab gleicht gerade ab, als sich im neuen jemand anders anmeldet${t}: Jedes Konto behält, was ihm gehört` + kurz(rot)); }
    // Das Zeichen dafür ist da, aber der Rest kommt nie an (der andere Tab ist genau dabei abgestürzt): Der Hub sperrt niemanden dauerhaft aus
    { const W = await welt(), B = buch(), pc = await W.geraet("PC", { prozesse: true }), t1 = pc.tab; await W.warte(5 * S); await auf.tbNeu(t1, B); await W.warte(5 * S); const t2 = await pc.auf(); await W.warte(5 * S); t2.w.localStorage.setItem("hfh:acct:way", J([pc.uhr() + 1])); await W.warte(10 * S);
      await auf.tbNeu(t1, B); await auf.tbNeu(t2, B); await auf.cc(t1, B, 0); await W.warte(MIN); ok(!fehlt(W, B, U1).length, "ein Wechsel bricht mittendrin ab: Nach ein paar Sekunden nimmt der Hub wieder alles an" + kurz(fehlt(W, B, U1))); }
    // Zwei Tabs merken im selben Augenblick, dass wieder das erste Konto angemeldet ist. Was vom anderen noch nicht hochgeladen war, wartet hier auf dessen nächste Anmeldung
    { const rot = []; for (const p of [0, 2, 4, 6, 8, 12, 20, 40]) { const W = await welt(), A = buch(), Z = buch(), pc = await W.geraet("PC", { prozesse: true, schutz: true }), t1 = pc.tab; await W.warte(5 * S); for (let i = 0; i < 3; i++) { await auf.tbNeu(t1, A); await auf.cc(t1, A, i); } await W.warte(10 * S);
        await t1.weg(); await pc.anmelden(U2); const t2 = await pc.auf(); await W.warte(5 * S); await auf.tbNeu(t2, Z); await auf.cc(t2, Z, 3); await W.warte(10 * S); pc.netz = false; await auf.tbNeu(t2, Z); await auf.cc(t2, Z, 1); await W.warte(2 * S); await t2.weg();
        pc.netz = true; await pc.anmelden(U1); const t3 = await pc.auf(); await W.warte(p); await t3.weg(); await t1.da(); await W.warte(MIN); for (const t of [...pc.tabs]) await t.zu(); await pc.anmelden(U2); await pc.auf(); await W.warte(2 * MIN); const r = rest(W, A, Z); if (r) rot.push(p + " ms" + r); }
      ok(!rot.length, "zwei Tabs gehen zugleich auf das erste Konto zurück: Was im anderen noch offen war, bleibt beim anderen" + kurz(rot)); }
  },
  "Zwei Tabs, ein weggelegtes Gerät": async () => {
    // Die Seite lädt eine App neu oder der Browser hält sie an, während noch Meldungen unterwegs sind
    const gut = (W, B, t) => ok(!fehlt(W, B).length && !verirrt(W, B).length && !ungleich(W).length && !W.auto().length, t + kurz(fehlt(W, B)) + kurz(verirrt(W, B)) + kurz(ungleich(W)));
    { const rot = []; for (const p of [0, 30, 60, 90, 120]) { const W = await welt(), B = buch(), pc = await W.geraet("PC", { schutz: true, traege: 30 }), t1 = pc.tab; await W.warte(5 * S); await auf.cc(t1, B, 0); await t1.weg(); const t2 = await pc.auf(); await W.warte(5 * S);
        await auf.ccNeu(t2, B); await t2.weg(); await t1.da(); await W.warte(40); await auf.cc(t1, B, 1); await auf.konto(t1, true, "Zweit"); await W.warte(p); t1.lade("cc"); await ausklingen(W); if (fehlt(W, B).length || verirrt(W, B).length) rot.push(p + " ms"); }
      ok(!rot.length, "hinten ein Team gebaut, vorn gleich noch eins und ein neues Spielkonto geöffnet, dann lädt die App neu" + kurz(rot)); }
    // Das Tablet wird weggelegt, bevor die App hört, was die Hülle eben eingetragen hat. Das hört sie erst, wenn es wieder da ist
    { const W = await welt(), B = buch(), tab = await W.geraet("Tablet", { schutz: true, traege: 400 }), h = await W.geraet("Handy", { schutz: true }), t1 = tab.tab; await W.warte(10 * S); await auf.konto(t1, true, "Zweit"); await W.warte(10 * S); await t1.weg(); const t2 = await tab.auf(); await h.tab.weg(); await h.tab.da(); await W.warte(10 * S);
      const m = await auf.cc(h.tab, B, 0); await W.warte(3 * S); await auf.konto(t2, true, "Dritt"); let n = 0; while (!nummern(tab.M.get(KONTEN)).has(m) && n++ < 200) await W.warte(50); await t2.weg(true); await h.tab.weg(); await h.tab.da(); await W.warte(10 * S); await auf.konto(h.tab); await auf.cc(h.tab, B, 1); await W.warte(10 * MIN);
      await t1.da(); await W.warte(S); await t1.weg(); await t2.da(); await ausklingen(W); gut(W, B, "gleich nach dem Wechsel weggelegt, nach zehn Minuten wieder da: Das andere Spielkonto bleibt für sich" + (n > 200 ? " · die Szene passt nicht mehr" : "")); }
    // Ein langsames Tablet, auf dem der Simulator noch nie gespeichert hat und auf dem man ohne Pause baut: Bis zum Abgleich hat die Hülle nie alles gehört
    { const rot = []; for (let p = 0; p < 1000; p += 100) { const W = await welt(), B = buch(), pc = await W.geraet("PC", { schutz: true }), t = await W.geraet("Tablet", { schutz: true, traege: 400 }), T = t.tab; await W.warte(5 * S);
        await auf.konto(pc.tab, true, "Main"); const m = await auf.ccNeu(pc.tab, B); await auf.konto(pc.tab, true, "Dritt"); await W.warte(3 * S + p); await auf.konto(T, true, "Zweit");
        let n = 0; const da = () => nummern(t.M.get(KONTEN)).has(m); while (!da() && n++ < 20) { for (let i = 0; i < 50 && !da(); i++) await W.warte(20); if (!da()) await auf.ccNeu(T, B); } await auf.konto(T); await ausklingen(W); if (n > 20 || fehlt(W, B).length || verirrt(W, B).length) rot.push(p + " ms"); }
      ok(!rot.length, "gleich nach dem Abgleich das Spielkonto gewechselt, noch bevor die App neu lädt: Die vom PC bleiben" + kurz(rot)); }
  },
  "Sehr langsames Netz, zwei Tabs": async () => {
    { const W = await welt(), B = buch(), pc = await W.geraet("PC"), h = await W.geraet("Handy"), t1 = pc.tab; await W.warte(5 * S); await t1.weg(); const t2 = await pc.auf(); await W.warte(5 * S); pc.her = 4 * S; pc.verliert = 1; const zu = async (a, b, f) => { await a.weg(); await b.da(); await W.warte(300); await f(b); await W.warte(100); };
      await zu(t2, t1, t => auf.tbNeu(t, B)); await zu(t1, t2, t => auf.cc(t, B, 0)); await zu(t2, t1, t => { const i = t.app("wiki").app[TB].list.findIndex(x => x.slots[1]); return auf.tbWeg(t, B, i); }); await zu(t1, t2, t => auf.cc(t, B, 1)); await zu(t2, t1, t => auf.frei(t, PINS, v => [{ id: "p" + frisch(B), t: "Pin" }, ...(v || [])])); await zu(t1, t2, t => auf.cc(t, B, 2));
      await W.warte(10 * S); pc.her = 0; await ausklingen(W); ok(!zurück(W, B).length && !fehlt(W, B).length && !ungleich(W).length, "sechsmal hin und her, die erste Antwort geht verloren, die anderen dauern: Das Gelöschte bleibt weg" + kurz(zurück(W, B)) + kurz(fehlt(W, B))); }
    { const W = await welt(), B = buch(), pc = await W.geraet("PC"); await auf.tbNeu(pc.tab, B); await W.warte(5 * S); await pc.tab.zu(); pc.hin = pc.her = 4 * S; const t1 = await pc.auf(); await t1.weg(); const t2 = await pc.auf(); await W.warte(500); await auf.tbNeu(t2, B); await t2.weg(); await t1.da(); await W.warte(50); await auf.tbNeu(t1, B); await W.warte(200); await t1.zu(); await t2.zu();
      pc.hin = pc.her = 0; await pc.auf(); await ausklingen(W); ok(!fehlt(W, B).length, "die Seite geht gerade auf und weiß noch nicht, wer angemeldet ist: Baut jeder Tab ein Team, bleiben beide" + kurz(fehlt(W, B))); }
  },
  "Nichts zu tun": async () => {
    const W = await welt(), pc = await W.geraet("PC"), h = await W.geraet("Handy"), t = await W.geraet("Tablet"); await W.warte(MIN); const n = W.anfragen.length, q = W.count.n; await W.warte(STD); const x = W.anfragen.slice(n);
    ok(x.every(a => a.m === "GET") && x.length <= 3 * 41 && W.count.n - q === x.length, `drei offene Geräte, eine Stunde lang: ${x.length} Abfragen, keine davon schreibt`);
    for (const g of W.geraete) { const d = g.tab.app("cc"); d.app["hfh-cc-sim-v1:runs"] = 100 + g.name.length; d.schreib(); g.setze("hfh:ui", J({ theme: g.name }), null); g.setze("hfh:lang", g.name === "PC" ? "de" : "en", null); } await W.warte(5 * MIN); await ausklingen(W); prüfe(W, buch(), "Einstellungen auf allen dreien verschieden geändert: still übernommen"); void [pc, h, t];
  }
};

// ---------- Zufall ----------
// Ein Mensch mit zwei oder drei Geräten: mal nacheinander, mal bleibt eins offen, mal ist das Netz weg, mal schließt er den Tab, mal hat er zwei.
// konten: dazu wechselt er im CC-Simulator das Spielkonto, und die Tabs hören voneinander verspätet. prozesse: Jeder Tab hat dabei seinen eigenen
async function lauf(seed, { alt = false, konten = false, prozesse = false, zeig = false } = {}) {
  let z = seed * 7919 >>> 0 || 1; const rnd = () => { z = (z + 0x6D2B79F5) | 0; let t = Math.imul(z ^ (z >>> 15), 1 | z); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, wahl = a => a[Math.floor(rnd() * a.length)];
  uhr = Date.parse("2026-12-23T12:00:00Z") + (seed % 1e5) * 48 * STD; marke = 900000000;   // jeder Lauf für sich: einzeln nachgespielt läuft er genauso ab
  const W = await welt(), B = buch(), spur = [], t0 = uhr, sag = W.sag = zeig && (t => spur.push(`${((uhr - t0) / 1000).toFixed(1)} s ${t}`)) || null, namen = ["PC", "Handy", "Tablet"].slice(0, 2 + Math.floor(rnd() * 2));
  for (const n of namen) await W.geraet(n, { geht: wahl([0, 0, 3 * STD, -26 * STD]), frueher: alt && n === "Handy", traege: konten ? wahl([0, 8, 60, 400]) : 0, schutz: konten, prozesse }); await W.warte(5 * S);
  let G = W.geraete[0], T = G.tab, aend = 0;
  for (let i = 0; i < 28; i++) {
    const was = rnd(); T.G = G; await W.warte(Math.max(G.frueher ? 300 : 30, (T.frei || 0) - uhr));   // schneller ist kein Mensch, und die frühere Fassung muss die Apps erst neu geladen haben. Ein beschäftigter Tab nimmt auch keinen Klick an
    if (konten && rnd() < 0.3) { const q = rnd(), n = imCC(T).konten.list.length;
      if (q < 0.45 || q < 0.75 && n < 2) { const id = await auf.konto(T, n < 4 && (n < 2 || q < 0.2), "K" + ++marke); sag?.(`${G.name} öffnet Spielkonto ${id}`); }
      else { await T.weg(); T = G.tabs.find(t => t !== T) || await G.auf(); await T.da(); sag?.(`${G.name}: anderer Tab`); } }
    else if (was < 0.42) { aend++;
      const d = T.app("wiki").app[TB], p = imCC(T).app[CC].mine, voll = d.list.map((t, i) => t.slots[1]?.id ? i : -1).filter(i => i >= 0), art = wahl(["tbNeu", "tbNeu", "tbTausch", "tbWeg", "cc", "cc", "ccStufe", "ccNeu", "karte", "pin"]); let m = "";
      if (art === "tbNeu" || (art === "tbTausch" || art === "tbWeg") && !voll.length) m = await auf.tbNeu(T, B); else if (art === "tbTausch") m = await auf.tbTausch(T, B, wahl(voll)); else if (art === "tbWeg") m = await auf.tbWeg(T, B, wahl(voll));
      else if (art === "cc") m = await auf.cc(T, B, Math.floor(rnd() * p.teams.length), wahl([1, 2])); else if (art === "ccStufe") m = await auf.ccStufe(T, B, wahl([4001, 4002, 4003])); else if (art === "ccNeu") m = await auf.ccNeu(T, B);
      else if (art === "karte") await auf.frei(T, OWN, v => ({ v: 1, t: G.uhr(), chars: [...(v?.chars || []), m = frisch(B)].sort((a, b) => a - b) })); else await auf.frei(T, PINS, v => [{ id: "p" + (m = frisch(B)), t: "Pin" }, ...(v || [])]);
      sag?.(`${G.name} ${art} ${m}`); }
    else if (was < 0.62) { const n = wahl(W.geraete); if (n !== G) { const wie = wahl(["weg", "weg", "offen", "zu"]); if (wie === "weg") await T.weg(G.name !== "PC"); if (wie === "zu") await T.zu(); G = n; if (!G.tabs.length) await G.auf(); T = G.tab; if (!T.sichtbar) await T.da(); sag?.(`wechselt zu ${G.name} (${wie})`); } }
    else if (was < 0.68) { G.netz = !G.netz; sag?.(`${G.name} ${G.netz ? "wieder" : "ohne"} Netz`); }
    else if (was < 0.72) { G.verliert = wahl([1, 2]); sag?.(`${G.name}: ${G.verliert} Antworten gehen verloren`); }
    else if (was < 0.75) { G.hin = wahl([0, 300, 4000]); G.her = wahl([0, 300, 4000]); sag?.(`${G.name}: Netz braucht ${G.hin} + ${G.her} ms`); }
    else if (was < 0.78) { await T.zu(); T = await G.auf(); sag?.(`${G.name}: neu geladen`); }
    else if (was < 0.8 && !alt && G.tabs.length < 2) { await T.weg(); T = await G.auf(); sag?.(`${G.name}: zweiter Tab`); }
    else if (was < 0.83 && G.tabs.length > 1) { await T.weg(); T = G.tabs.find(t => t !== T); await T.da(); sag?.(`${G.name}: anderer Tab`); }
    else { const ms = wahl([200, 800, 2000, 6000, 30000, 100000, 20 * MIN]); await W.warte(ms); sag?.(`${ms / 1000} s später`); }
  }
  for (const g of W.geraete) { g.hin = g.her = 0; } await ausklingen(W); await ausklingen(W);
  const weg = fehlt(W, B), un = ungleich(W), her = alt ? [] : zurück(W, B), irr = verirrt(W, B);
  if (zeig) console.log(spur.join("\n") + `\nverloren: ${weg.join(", ") || "nichts"}; wieder da: ${her.join(", ") || "nichts"}; im falschen Spielkonto: ${irr.join(", ") || "nichts"}; verschieden: ${un.join(", ") || "nichts"}; ${W.auto().length} Sicherungen vom Abgleich`);
  return { aend, weg: weg.length, her: her.length, irr: irr.length, un: un.length, sich: W.auto().length };
}

// Zwei Fenster nebeneinander auf einem ausgelasteten Computer (1.1.2027), jedes mit eigenem Prozess. In beiden wird gebaut, auch im selben Augenblick und
// zehnmal kurz hintereinander, die App lädt neu, und ein Team, das älter als 20 Sekunden ist und das die App zeigt, wird gelöscht. Danach fehlt keins,
// kein gelöschtes ist wieder da, und die Liste wächst nicht von allein. art sagt, wie der Computer bremst:
//   haengt   Ein Fenster hängt 0,1 bis 5 Sekunden ganz und holt danach alles auf einmal nach, so wie ein echter langsamer Rechner. Die Abschrift des
//            Speichers braucht 3 ms je Eintrag. Das muss immer grün sein
//   traeger  dasselbe, die Abschrift braucht auch mal 30 ms je Eintrag. Nach zehn Teams am Stück liegt ein Fenster damit Sekunden zurück: noch nicht
//            überall grün (1.1.2027: 5 von 300 Läufen rot, Startwerte 120, 170, 182, 241, 259)
//   hart     Abschrift bis 1200 ms je Eintrag und Meldungen bis 2500 ms je Stück, eins nach dem anderen. Der Rückstand wächst ohne Grenze, härter als jeder
//            echte Rechner: zum Suchen neuer Wege gut, als Ganzes nicht grün. Fest geprüft werden die Startwerte, an denen ein Weg gefunden wurde
async function laufFenster(seed, zeig, art = "haengt") {
  let z = seed * 7919 >>> 0 || 1; const rnd = () => { z = (z + 0x6D2B79F5) | 0; let t = Math.imul(z ^ (z >>> 15), 1 | z); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, wahl = a => a[Math.floor(rnd() * a.length)];
  uhr = Date.parse("2026-12-23T12:00:00Z") + (seed % 1e5) * 48 * STD; marke = 900000000;
  const W = await welt(), B = buch(), spur = [], t0 = uhr, sag = t => { if (zeig) { spur.push(`${((uhr - t0) / 1000).toFixed(2)} s ${t}`); } }, haengt = art !== "hart", prozesse = wahl(art === "haengt" ? [3, 3, 3] : haengt ? [3, 3, 30] : [3, 30, 200, 1200]), traege = wahl(haengt ? [0, 0, 8] : [0, 60, 800, 2500]);
  const pc = await W.geraet("PC", { prozesse, traege }), t1 = pc.tab; await W.warte(5 * S); const t2 = await pc.auf(); await W.warte(5 * S); sag(`Abschrift ${prozesse} ms, Meldung ${traege} ms`);
  const tabs = [t1, t2], seit = new Map(), liste = T => T.app("wiki").app[TB].list, warte = async ms => { for (const ziel = uhr + ms; ;) { const T = tabs.filter(T => T.starr && T.taut <= ziel).sort((a, b) => a.taut - b.taut)[0]; if (!T) { await W.warte(Math.max(0, ziel - uhr)); break; } await W.warte(Math.max(0, T.taut - uhr)); T.starr = false; sag(`Fenster ${tabs.indexOf(T) + 1} läuft wieder`); } }, flut = () => tabs.some(T => (JSON.parse(T.M.get("hfhtools:teams") || "{}").list || []).length > seit.size + 60), baue = async T => { const m = await auf.tbNeu(T, B); seit.set(m, uhr); if (rnd() < 0.7) await auf.tb(T, B, liste(T).findIndex(t => t.slots[1]?.id === m), t => { t.name = "N" + m; }); return m; };
  for (let i = 0; i < 40; i++) {
    let T = wahl(tabs); const w0 = rnd(), dauer = haengt ? wahl([100, 400, 1500, 5000]) : 0; if (T.starr) T = tabs.find(x => !x.starr); if (!T) { await warte(300); continue; }
    const n = tabs.indexOf(T) + 1, was = tabs.some(x => x.starr) && w0 >= 0.47 && w0 < 0.6 ? 0 : w0;   // hängt eins, baut das andere allein
    if (was < 0.35) sag(`Fenster ${n} baut ${await baue(T)}`);
    else if (was < 0.47) { const k = wahl([3, 10]), L = []; for (let j = 0; j < k; j++) { L.push(await baue(T)); await W.warte(20); } sag(`Fenster ${n} baut ${k}-mal schnell: ${L.join(", ")}`); }
    else if (was < 0.6) { const a = await baue(t1), b = await baue(t2); sag(`beide zugleich: ${a}, ${b}`); }
    else if (was < 0.72) { T.lade("wiki"); sag(`Fenster ${n}: App lädt neu`); }
    else if (was < 0.82) { const L = liste(T), alt = L.map((t, i) => seit.has(t.slots[1]?.id) && uhr - seit.get(t.slots[1].id) > 20 * S ? i : -1).filter(i => i >= 0); if (alt.length) sag(`Fenster ${n} löscht ${await auf.tbWeg(T, B, wahl(alt))}`); }
    else if (was < 0.88 && haengt) { T.starr = true; T.taut = uhr + dauer; sag(`Fenster ${n} hängt ${dauer} ms`); }
    else if (was < 0.88) { T.zaeh = wahl([0, 60, 300]); sag(`Fenster ${n} stockt ${T.zaeh} ms`); }
    else { const ms = wahl([100, 400, 1200, 3000, 8000, 25000]); await warte(ms); sag(`${ms / 1000} s später`); }
    await warte(wahl([0, 0, 20, 60, 200, 700]));
    if (flut()) break;
  }
  // Schaukeln sich die Fenster auf, wächst die Liste ohne Ende (jede Runde neue Kopien), und der Lauf käme nie zur Ruhe: dann hier abbrechen und es so melden
  for (let i = 0; i < 6 && !flut(); i++) await warte(10 * S);
  if (flut()) return { aend: seit.size, weg: 0, her: 0, irr: 0, un: 0, flut: 1, sich: 0, wie: `Abschrift ${prozesse} ms, Meldung ${traege} ms` };
  await ausklingen(W); await ausklingen(W);
  const weg = fehlt(W, B), un = ungleich(W), her = zurück(W, B);
  if (zeig) console.log(spur.join("\n") + `\nverloren: ${weg.join(", ") || "nichts"}; wieder da: ${her.join(", ") || "nichts"}; verschieden: ${un.join(", ") || "nichts"}; ${W.auto().length} Sicherungen vom Abgleich`);
  return { aend: seit.size, weg: weg.length, her: her.length, irr: 0, un: un.length, sich: W.auto().length, wie: `Abschrift ${prozesse} ms, Meldung ${traege} ms` };
}

const t0 = performance.now();
if (process.argv[3] === "lauf" && /^(haengt|traeger|hart)$/.test(process.argv[5])) { const r = await laufFenster(+process.argv[4] || 1, true, process.argv[5]); process.exit(r.weg || r.un || r.her || r.flut ? 1 : 0); }
if (process.argv[3] === "fenstersuche") { const von = +process.argv[4] || 1, n = +process.argv[5] || 100, rot = []; for (let i = von; i < von + n; i++) { let r; try { r = await laufFenster(i, false, process.argv[6]); } catch (e) { r = { weg: 0, her: 0, un: 1, f: String(e.stack || e).split("\n").slice(0, 2).join(" ") }; } if (r.weg || r.her || r.un || r.flut) { rot.push(i); console.log(`Lauf ${i}: verloren ${r.weg}, wieder da ${r.her}, verschieden ${r.un}${r.flut ? ", Kopien ohne Ende" : ""} ${r.f || ""} · ${r.wie || ""}`); } } console.log(`${n} Läufe ab ${von}: rot ${rot.join(", ") || "keiner"}`); process.exit(0); }
if (process.argv[3] === "lauf") { const art = process.argv[5], r = await lauf(+process.argv[4] || 1, { alt: art === "alt", konten: art === "konten" || art === "prozesse", prozesse: art === "prozesse", zeig: true }); process.exit(r.weg || r.un || r.her || r.irr ? 1 : 0); }
const fenster = process.argv[3] === "fenster";   // siehe abgleich-zweifenster-test.mjs
const zufall = process.argv[3] === "zufall";   // zufall [Anzahl] [erster Startwert] [Art], siehe abgleich-zufall-test.mjs
if (!zufall && !fenster) for (const [name, f] of Object.entries(SZENEN)) { if (!name.includes(process.argv[3] || "")) continue; console.log(name); try { await f(); } catch (e) { ok(false, name + ": " + (e.stack || e).split("\n").slice(0, 3).join(" ")); } }
if (zufall) for (const [art, wie, zahl] of [["", {}, 45], [" mit einem Gerät früherer Fassung", { alt: true }, 15], [" mit mehreren Spielkonten und verspäteten Meldungen", { konten: true }, 30], [" mit mehreren Spielkonten, jeder Tab mit eigenem Prozess", { konten: true, prozesse: true }, 30]]) {
  if (process.argv[6] && process.argv[6] !== Object.keys(wie).at(-1)) continue;
  const n = +process.argv[4] || zahl, von = +process.argv[5] || 1, sum = { aend: 0, weg: 0, her: 0, irr: 0, un: 0, sich: 0 }, rot = [];
  for (let i = von; i < von + n; i++) { let r; try { r = await lauf(i, wie); } catch (e) { console.log(`Lauf ${i}: ${(e.stack || e).split("\n").slice(0, 3).join(" ")}`); r = { aend: 0, weg: 0, her: 0, irr: 0, un: 1, sich: 0 }; } for (const k in sum) sum[k] += r[k]; if (r.weg || r.her || r.irr || r.un) rot.push(i); }
  ok(!rot.length, `${n} Zufallsläufe${art}: ${sum.aend} Änderungen, ${sum.weg} verloren, ${wie.alt ? "" : `${sum.her} Gelöschte wieder da, `}${wie.konten ? `${sum.irr} im falschen Spielkonto, ` : ""}Geräte ${sum.un ? "verschieden" : "gleich"}, ${sum.sich}-mal dasselbe auf zwei Geräten geändert${rot.length ? `; rot: ${rot.slice(0, 12).join(", ")}` : ""}`);
}
// 81, 132 und 181 (haengt, die einzigen roten unter 300) sowie die vier harten: Dort ging am 1.1.2027 ein Team verloren, weil jedes Fenster das Nachtragen dem anderen überließ (mend in hub/account.js)
if (fenster) for (const [art, text, L] of [["haengt", "ein Fenster hängt zeitweise", [81, 132, 181].concat(Array.from({ length: 60 }, (_, i) => i + 1))], ["hart", "Abschrift und Meldungen stark verspätet", [53, 128, 271, 319]]]) {
  const sum = { aend: 0, weg: 0, her: 0, un: 0, flut: 0 }, rot = [];
  for (const i of L) { let r; try { r = await laufFenster(i, false, art); } catch (e) { console.log(`Lauf ${i}: ${(e.stack || e).split("\n").slice(0, 3).join(" ")}`); r = { un: 1 }; } for (const k in sum) sum[k] += r[k] || 0; if (r.weg || r.her || r.un || r.flut) rot.push(i); }
  ok(!rot.length, `${L.length} Zufallsläufe mit zwei Fenstern, ${text}: ${sum.aend} Teams gebaut, ${sum.weg} verloren, ${sum.her} Gelöschte wieder da, Fenster ${sum.un ? "verschieden" : "gleich"}${sum.flut ? ", die Liste wächst ohne Ende" : ""}${rot.length ? `; rot: ${rot.join(", ")} (Ablauf: lauf <Startwert> ${art})` : ""}`);
}
ok(!verschluckt.size, "kein Fehler blieb unbehandelt" + kurz([...verschluckt]));
console.log(`${bad ? `\n${bad} Fehler` : "\nalles ok"} (${((performance.now() - t0) / 1000).toFixed(0)} s)`); process.exit(bad ? 1 : 0);
