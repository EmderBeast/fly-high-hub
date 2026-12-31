/* Alte Zahlen nennen ihren Stand (25.12.2026). node tools/hub/altstand-test.cjs [hub-root]   (braucht playwright, rund 40 s)
   Neue Regeln im Simulator ändern Ergebnisse, aber Bestteams, Tierlisten und Meta werden nicht mit jeder Fassung neu gemessen. Bis dahin steht neben jeder gespeicherten Zahl,
   mit welcher Fassung sie gemessen ist: hub/genau.js, RULES = die letzte Fassung, deren Regeln die Zahlen spürbar ändern. Geprüft wird:
   1. jede Tabelle mit gespeicherten Zahlen kennt ihre Fassung, und keine ist neuer als der Rechenkern
   2. die Prozente „neue Regeln: −9 %“ (HFH.BEST_AVG.now) gibt es für alle acht Bestteams, und die Erklärung nennt dieselben Zahlen
   3. Discord-Beiträge und Wissen des Bots nennen die gemessene Fassung, nicht die der Seite
   4. im echten Browser: Der Hinweis steht an jeder Stelle, solange ihre Zahl älter ist, auch ohne „Erweiterten Modus“. Ist nichts mehr älter, ist er überall weg
   5. jeder Schalter, den „Was ist neu“ seit den neuen Regeln nennt, und jeder für eine einzelne Memory hat auf der Regeln-Seite eine Zeile, auf Deutsch und auf Englisch */
"use strict";
const woVon = require("../wissen/alt.cjs");
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, "..", ".."));
const lies = f => fs.readFileSync(path.join(ROOT, f), "utf8"), G = require(path.join(ROOT, "hub/genau.js"));
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? "ok  " : "FEHLER ") + t); };
const html = require(path.join(ROOT, "tools/cc-seite.cjs"))(lies), KERN = (/HFH\.VERSION = '([\d.]+)'/.exec(lies("sim/core/src/changelog.js")) || [])[1];
const zahl = v => String(v).split(".").reduce((a, x) => a * 10000 + +x, 0), fassung = v => /^\d+\.\d+\.\d+$/.test(v || "");
const box = (f, w = {}) => { new Function("window", "HFH", lies(f))(w, w.HFH || (w.HFH = {})); return w; };

// ein JSON-Wert aus der ganzen CC-Seite: ab seinem Namen bis zur passenden Klammer
const wert = name => { const i = html.indexOf(name + " = {"); if (i < 0) return {}; let t = 0, s = false, k = html.indexOf("{", i); const von = k;
  for (; k < html.length; k++) { const c = html[k]; if (s) { if (c === "\\") k++; else if (c === '"') s = false; } else if (c === '"') s = true; else if (c === "{") t++; else if (c === "}" && !--t) break; }
  return JSON.parse(html.slice(von, k + 1)); };

// 1. jede Tabelle kennt ihre Fassung
const AVG = wert("HFH.BEST_AVG"), WHY = wert("const BEST_WHY"), PK = require(path.join(ROOT, "tools/peak/seite.cjs"))();
const UP = (/PEAK_UP_INFO = \{"ver":"([\d.]+)"/.exec(lies("peak/peak-up-v3.js")) || [])[1], TIERP = box("peak/peak-tier-data-v2.js").HFH.PEAK_TIER;
const STAND = { "HFH.BEST_AVG": AVG.ver, "HFH.COACH_CMP": wert("HFH.COACH_CMP").ver, "HFH.MEM_CMP": wert("HFH.MEM_CMP").ver, "HFH.SOON": wert("HFH.SOON").ver, "HFH.TIER2": wert("HFH.TIER2").ver, "HFH.PTEAM": wert("HFH.PTEAM").ver,
  ...Object.fromEntries(Object.entries(WHY).filter(([, v]) => v.ver).map(([k, v]) => [`BEST_WHY.${k}`, v.ver])), "Peak-Meta": PK.M.resEngine, "Peak „Bald in Global“": UP, "Peak-Tierliste": (TIERP || {}).ver };
for (const [k, v] of Object.entries(STAND)) if (!fassung(v) || zahl(v) > zahl(KERN)) ok(false, `${k}: gemessen mit „${v}“, der Rechenkern hat ${KERN}`);
ok(Object.keys(STAND).length >= 9, `${Object.keys(STAND).length} Tabellen nennen die Fassung, mit der sie gemessen sind (Rechenkern ${KERN}, neue Regeln seit ${G.RULES})`);
ok(fassung(G.RULES) && zahl(G.RULES) <= zahl(KERN) && lies("sim/core/src/changelog.js").includes(`{v: '${G.RULES}'`), `hub/genau.js: RULES ${G.RULES} steht in „Was ist neu“`);

// 2. was die neuen Regeln ausmachen
const KEYS = ["b_g_r", "b_g_p", "b_g_q", "b_g_b", "b_jp_r", "b_jp_p", "b_jp_q", "b_jp_b"], alt = G.old(AVG.ver), now = AVG.now;
if (alt) {
  ok(now && now.ver === G.RULES && now.n >= 100 && KEYS.every(k => Number.isFinite(now.d[k])), `HFH.BEST_AVG.now: ${now ? `${now.n} gleiche Matches mit ${now.ver}, ${KEYS.map(k => now.d[k]).join(" / ")} %` : "fehlt"}`);
  const r = l => { const x = l.map(k => now.d[k]); return [Math.min(...x), Math.max(...x)].map(v => `${Math.round(Math.abs(v))} % ${v < 0 ? "less" : "more"}`); }, [g, j] = [r(KEYS.slice(0, 4)), r(KEYS.slice(4))];
  const satz = G.T.oldCc[G.LANGS.indexOf("en")]; ok(satz.includes(`${g[0]} and ${g[1]}`) && satz.includes(`${j[0]} and ${j[1]}`), `die Erklärung nennt dieselben Zahlen: „${satz}“`);
}

// 3. Discord und Wissen
{ const d = lies("discord/content.json"), w = lies("chat-api/daten.js"), nenn = [...new Set((d.match(/CC simulator \d+\.\d+\.\d+/g) || []).map(x => x.split(" ")[2]))];
  ok(nenn.length === 1 && nenn[0] === AVG.ver, `Discord-Beiträge nennen Simulator ${nenn.join(", ")}, gemessen ist mit ${AVG.ver}`);
  const n = (d.match(/🕒 Measured with simulator [\d.]+, before the new rules\. With them this team/g) || []).length; ok(n === (alt ? 8 : 0), `${n} Bestteam-Beiträge sagen, was die neuen Regeln ändern`);
  const m = (w.match(/new rules since: \d+ % (?:less|more)|new rules since: about the same/g) || []).length; ok(alt ? m >= 8 : m === 0, `${m} Einträge im Wissen sagen es auch`);
  // Jeder andere Eintrag mit gemessenen Zahlen aus einer Fassung vor den neuen Regeln sagt es ebenfalls, zu jeder solchen Fassung (tools/wissen/build.cjs), und keiner sagt es zu einer von heute.
  // Peak-Teams nennen ihre Fassung immer
  const C = JSON.parse(JSON.parse(w.slice(w.indexOf("JSON.parse(") + 11, w.lastIndexOf(")")))).chunks.filter(c => !/^(changelog|finding|mechanic|video|report|accuracy)/.test(c.kind)), stumm = [];
  let gesagt = 0; for (const c of C) { const v = [...new Set(c.text.match(/\b4\.\d+\.\d{1,3}\b/g))], alte = v.filter(x => [...c.text.matchAll(new RegExp(x.replace(/\./g, "\\.") + "\\b", "g"))].some(m => G.old(x, woVon(c, m.index)))), da = alte.every(x => c.text.split(x).slice(1).some(t => /^.{0,110}new rules/.test(t))); if (alte.length && da) gesagt++; if (!da || (!alte.length && /before the new rules/.test(c.text)) || (c.kind === "peak-team" && !v.includes(PK.M.resEngine))) stumm.push(c.title); }
  ok(C.length > 1000 && !stumm.length, `${gesagt} Einträge mit älteren Zahlen sagen „before the new rules“${stumm.length ? `, falsch sind ${stumm.length}: ${stumm.slice(0, 5).join(" | ")}` : ""}`);
  // die drei Texte, die Bot und Web-Chat immer dabei haben (prompt.js), auf Deutsch: Der Hinweis steht im Kopf so oft, wie dort alte Fassungen stehen. Was Peak angeht, dasselbe wie in der Erklärung auf der Seite
  const P = lies("chat-api/prompt.js"), kopf = (k, ver) => { const z = (P.match(new RegExp(k + "[^\\\\]*(?:\\\\n[^\\\\]+)?")) || [""])[0]; return (z.match(/vor den neuen regeln/gi) || []).length === ver.filter(x => G.old(x, /Peak/.test(k) ? "peak" : "cc")).length ? "" : k; }, fehlt = [["# Beste CC-Teams", [AVG.ver]], ["# Tierliste \\(CC\\)", [STAND["HFH.TIER2"]]], ["# Peak Challenge –", [PK.M.resEngine, STAND["Peak-Tierliste"]]]].map(x => kopf(...x)).filter(Boolean);
  const [, a, b] = /meist (\d+) bis (\d+) Punkte weniger/.exec(G.T.oldPeak[0]) || []; ok(!fehlt.length && P.includes(`meist ${a} bis ${b} Punkte weniger`) === G.old(PK.M.resEngine, "peak"), `die Texte im Prompt sagen es auch${fehlt.length ? `, es fehlt: ${fehlt.join(", ")}` : ""}`); }

// 5. (die Liste, geprüft wird sie unten im Browser) Schalter aus „Was ist neu“ seit RULES und die für einzelne Memories (m und ihre Nummer)
const neu = box("sim/core/src/changelog.js").HFH.CHANGELOG.filter(e => zahl(e.v.split(/[–-]/).pop()) >= zahl(G.RULES)), CC = PK.HFH.defaultCC();
const SCHALTER = [...new Set([...(neu.flatMap(e => [...e.de, ...e.en]).join(" ").match(/\b[a-z]\w*[A-Z]\w*\b/g) || []), ...Object.keys(CC).filter(k => /^m\d{6}[A-Z]/.test(k))])].filter(k => typeof CC[k] === "boolean" || PK.HFH.PEAK_RULES_OFF.includes(k));

// 4. im Browser
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
let regeln = G.RULES;   // so liefert der Server hub/genau.js aus
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": TYPES[path.extname(f).toLowerCase()] || "application/octet-stream" });
  if (p === "/hub/genau.js") return r.end(fs.readFileSync(f, "utf8").replace(`RULES = "${G.RULES}", RULES_PK = "${G.RULES_PK}"`, `RULES = "${regeln}", RULES_PK = "${regeln === G.RULES ? G.RULES_PK : regeln}"`));
  fs.createReadStream(f).pipe(r);
});

(async () => {
  await new Promise(done => server.listen(0, "127.0.0.1", done)); const BASE = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch(), errs = [];
  const seite = async (adresse, lang, merker) => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, locale: lang === "de" ? "de-DE" : "en-US", serviceWorkers: "block" }), p = await c.newPage(); p.setDefaultTimeout(15000); p.on("pageerror", e => errs.push(String(e.message || e).slice(0, 160)));
    await p.addInitScript(([l, m]) => { try { localStorage.setItem("hfh:lang", l); localStorage.setItem("hfhcc.lang", JSON.stringify(l)); localStorage.setItem("peak.lang", JSON.stringify(l)); for (const k in m) localStorage.setItem(k, m[k]); } catch (e) { } }, [lang, merker || {}]);
    await p.goto(BASE + adresse, { waitUntil: "load" }); return [p, () => c.close()];
  };
  // die sichtbaren Hinweise in einem Bereich
  const hinweis = (p, in_) => p.evaluate(s => [...document.querySelectorAll(`${s} .hz-old`)].filter(e => e.offsetParent).map(e => e.textContent), in_ || "body");
  const pruefe = (wo, da, ver) => { const was = /peak/i.test(wo) ? "peak" : "cc", soll = G.old(ver, was) && regeln === G.RULES ? G.oldTxt(ver, "en", was) : ""; ok(soll ? da.length > 0 && da.every(t => t === soll) : !da.length, `${wo}: ${da.length ? `„${da[0]}“` : "kein Hinweis"}`); };

  const club = async () => {
    const [p, zu] = await seite("/cc/index.html", "en", { "hfhcc.bpOpen": "true" }); await p.waitForFunction(() => window.HFH && HFH.ccApi && HFH.ccApi().S);
    const reiter = async (k, da) => { await p.evaluate(k => { HFH.ccApi().S.tab = k; HFH.ccApi().renderAll(); }, k); await p.waitForSelector(da, { state: "attached" }); };
    await p.click('[data-prof="best"]'); await p.waitForSelector(".bp-rank", { state: "attached" }); await p.evaluate(() => { document.querySelector(".bp-det").open = true; });
    pruefe("Club Contest, Rangfolge der Bestteams", await hinweis(p, ".bp-det"), AVG.ver);
    const pz = await p.evaluate(() => [...document.querySelectorAll(".bp-new")].map(e => e.textContent).filter(Boolean)); ok(alt && regeln === G.RULES ? pz.length === 4 && pz.every(t => /^new rules: [−+±]\d+ %$/.test(t)) : !pz.length, `Club Contest, je Bestteam: ${pz.join(", ") || "keine Prozente"}`);
    await p.evaluate(() => [...document.querySelectorAll("[data-why]")].find(e => e.offsetParent).click()); await p.waitForSelector(".why-x"); await p.waitForTimeout(500);
    pruefe("Club Contest, Fenster „?“ am Bestteam", await hinweis(p, ".why-old"), AVG.ver); await p.evaluate(() => document.querySelector(".why-x").click());
    await reiter("tier", "#side .tl-tab"); pruefe("Club Contest, Tierliste", await hinweis(p, "#side"), STAND["HFH.TIER2"]);
    await reiter("pteam", "#side .pt-grid"); pruefe("Club Contest, Bestes Team je Spieler", await hinweis(p, "#side"), STAND["HFH.PTEAM"]);
    await reiter("lineup", ".pf-soon"); await p.click(".pf-soon"); await p.waitForSelector(".cs-up-intro"); pruefe("Club Contest, „Bald in Global“", await hinweis(p, ".cs-up-intro"), STAND["HFH.SOON"]);
    await zu();
  };
  const peak = async () => {
    for (const [wo, m, in_, ver] of [["Peak, Meta", { "peak.tab": '"meta"', "peak.up": "false" }, ".pk-stand", STAND["Peak-Meta"]], ["Peak, „Bald in Global“", { "peak.tab": '"meta"', "peak.up": "true" }, ".pk-up-intro", UP], ["Peak, Tierliste", { "peak.tab": '"tier"' }, ".tl-head", STAND["Peak-Tierliste"]]]) {
      const [p, zu] = await seite("/peak/index.html", "en", m); await p.waitForSelector(in_, { state: "attached" }); await p.waitForTimeout(300); pruefe(wo, await hinweis(p, in_), ver); await zu(); }
  };
  // „Für dich“ und seine Seiten (me/) mit den Karten des stärksten Global-Teams: Club Contest und Peak nennen jeder ihren eigenen Stand (stehen dort Zahlen aus mehreren Messungen, dann alle), bei gleichem Stand reicht ein Satz
  const ME = box("me/data.js").HFHME, KARTEN = ME.cc.teams[0] ? [...ME.cc.teams[0].s, ME.cc.teams[0].li] : ME.cc.best.b_g_r.s, eigen = { "hfh:own": JSON.stringify({ chars: KARTEN }) }, liste = ME.cc.ver, teams = [liste, (ME.cc.team || ME.cc).ver], pk = ME.peak.ver, duell = [pk, (ME.peak.ersatz || {}).ver], reso = ME.steps.ver, wahl = [ME.pick.ver, reso];
  ok(pk === STAND["Peak-Meta"], `me/data.js nennt den Stand der Peak-Teams: ${pk}`);
  const mich = async () => { await Promise.all([["Für dich", "for-you", teams, duell], ["Worauf sparen?", "save", [...teams, reso], [...duell, reso]], ["Banner-Wert", "banners", teams, duell], ["Banner-Wert ohne Karten", "banners", liste, null, {}], ["JP-Vorschau", "jp-preview", liste], ["Karten vergleichen", "compare", [liste, reso], [pk, reso]], ["Welche SP?", "pick", wahl, wahl]].map(async ([wo, adresse, cc, peak, merker]) => {
    const [p, zu] = await seite("/me/index.html#" + adresse, "en", merker || eigen); await p.waitForFunction(() => document.querySelectorAll("#app h1, main h1, h1").length > 0); await p.waitForTimeout(700);
    const da = await p.evaluate(() => [...document.querySelectorAll(".me-alt")].filter(e => e.offsetParent).map(e => e.textContent)), satz = (v, was) => v && regeln === G.RULES ? G.oldTxt(v, "en", was) : ""; await zu();
    const soll = cc === peak && satz(cc) === satz(peak, "peak") ? [satz(cc)].filter(Boolean) : [satz(cc) && "CC: " + satz(cc), satz(peak, "peak") && "Peak: " + satz(peak, "peak")].filter(Boolean);
    ok(da.join("|") === soll.join("|"), `${wo}: ${da.length ? da.map(t => `„${t}“`).join(" ") : "kein Hinweis"}${da.join("|") === soll.join("|") ? "" : `, erwartet: ${soll.join(" ") || "keiner"}`}`); })); };
  // die große Karte der Startseite: Von welcher bis zu welcher Fassung ihre Zahlen gemessen sind, steht in wiki/lib/start-daten.js (tools/me/start.cjs)
  const START = box("wiki/lib/start-daten.js").HFH_START;
  const start = async () => { for (const [wo, modus, alle, k] of [["Startseite, Club Contest", "cc", [AVG.ver, ...teams], "cc"], ["Startseite, Peak", "peak", duell, "pk"]]) {
    const [p, zu] = await seite("/wiki/index.html", "en", { "hfh:mode": modus }); await p.waitForSelector(".sta-fuss"); const t = await p.textContent(".sta-fuss"), l = G.olds(alle, k === "pk" ? "peak" : "cc"), soll = l.length > 1 ? new RegExp(`^${l[0]}–(${l[l.length - 1]}|${l[l.length - 1].split(".").pop()})$`) : new RegExp(`^${l[0]}$`), da = (START.alt || {})[k]; await zu();
    ok(l.length ? soll.test(da) && t.includes(`Simulator ${da} (old rules)`) : !da && !/old rules/.test(t), `${wo}: „${t.trim()}“ (${l.join(", ")})`); } };
  // „Wie gut ist er?“ auf den Spielerseiten, genauso (wiki/lib/staerke-daten.js, tools/me/staerke.cjs): ein Starter des Bestteams, und eine Karte, die nur in Peak gemessen ist
  const STAERKE = box("wiki/lib/staerke-daten.js").HFH_STAERKE, nurPeak = Object.keys(STAERKE.p.gl).find(id => !STAERKE.c.gl[id]);
  const spieler = async () => { const cc_ = G.olds([liste, reso]).join(" / "), pk_ = G.olds([pk, reso], "peak").join(" / "); ok(JSON.stringify(STAERKE.alt || {}) === JSON.stringify({ ...(cc_ ? { cc: cc_ } : {}), ...(pk_ ? { pk: pk_ } : {}) }), `Spielerseiten: alle Stände stehen in wiki/lib/staerke-daten.js (${cc_}, ${pk_})`);
    await Promise.all([[ME.cc.best.b_g_r.s[0], 1], [nurPeak, 0]].filter(([id]) => id).map(async ([id, cc]) => { const [p, zu] = await seite(`/wiki/index.html#player-${id}`, "en"); await p.waitForSelector(".wk-st"); const t = await p.evaluate(() => (document.querySelector(".wk-st .hint2") || {}).textContent || ""); await zu();
      const da = [cc && cc_ && `Club Contest: ${cc_}`, STAERKE.p.gl[id] && pk_ && `Peak: ${pk_}`].filter(Boolean).join(", ");
      ok(da ? t.includes(`Measured before the new simulator rules (${da}).`) : !/new simulator rules/.test(t), `Spielerseite ${id}, „Wie gut ist er?“: „${t.trim()}“`); })); };
  const resonanz = () => Promise.all(["cc", "peak"].map(async m => { const [p, zu] = await seite(`/reso/index.html#${m}`, "en"); await p.waitForSelector("#list .card"); pruefe(`Resonance (${m})`, await hinweis(p, "#modeNote"), box("reso/data.js").RESO.ver); await zu(); }));
  await Promise.all([club(), peak(), mich(), start(), spieler(), resonanz()]);
  console.log("     jetzt so, als wäre alles neu gemessen"); regeln = "1.0.0"; await Promise.all([club(), peak(), mich(), resonanz()]); regeln = G.RULES;

  // 5. die Regeln-Seite: Zeile je Schalter, und die englische Fassung ist nicht die deutsche
  const zeilen = async lang => { const [p, zu] = await seite("/cc/index.html", lang); await p.waitForFunction(() => window.HFH && HFH.ccApi && HFH.ccApi().S); await p.evaluate(() => { HFH.ccApi().S.tab = "rules"; HFH.ccApi().renderAll(); }); await p.waitForSelector("[data-rule]", { state: "attached" }); await p.waitForTimeout(400);
    const z = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-rule][data-t="b"]')].map(e => { const l = e.closest("label"), h = l.nextElementSibling; return [e.dataset.rule, [l.textContent.trim(), h && h.matches(".hint") ? h.textContent.trim() : ""]]; }))); await zu(); return z; };
  const [de, en] = await Promise.all([zeilen("de"), zeilen("en")]), ohne = SCHALTER.filter(k => !de[k]), gleich = SCHALTER.filter(k => de[k] && (de[k][0] === en[k][0] || !de[k][1] || de[k][1] === en[k][1]));
  ok(SCHALTER.length > 0 && !ohne.length, `${SCHALTER.length} Schalter (aus „Was ist neu“ seit ${G.RULES} und je Memory) haben eine Zeile auf der Regeln-Seite${ohne.length ? `, es fehlen: ${ohne.join(", ")}` : ""}`);
  ok(!gleich.length, `ihre Texte gibt es auch auf Englisch${gleich.length ? `, nicht bei: ${gleich.join(", ")}` : ""}`);
  ok(!errs.length, `keine Fehler im Browser${errs.length ? ": " + errs.slice(0, 3).join(" | ") : ""}`);
  await b.close(); server.close(); console.log(bad ? `\n${bad} Fehler` : "\nalles ok"); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
