/* „Zwei Karten vergleichen“ (#me/compare, 23.12.2026).
   node tools/me/vergleich-test.cjs [hub-root]   (braucht playwright, rund 40 s)      --kern = nur der Rechenkern, ohne Browser (1 s)
   Teil 1, Rechenkern (me/vergleich-kern.js):
   - 16 echte Kartenpaare mit ihren Zahlen vom 23.12.2026. Die Daten dazu liegen eingefroren in vergleich-stand.json,
     damit eine neue Tierliste oder ein neuer Banner den Test nicht rot macht
   - jedes mögliche Paar aus den heutigen Daten (me/data.js, reso/data.js): Reihenfolge egal, Urteil passt zu den Zahlen, jedes „besser“ hat einen Grund
   - Startvorschlag und fertige Vergleiche kommen aus den Bannern
   Teil 2, die Seite im Browser: Auswahl, Suche, Tausch, Links öffnen und kopieren, JP-Karte in der Global-Ansicht, Skills, Übergabe an den
   CC-Simulator, Datei fehlt, Knopf auf der Spielerseite, Deutsch und Englisch, 390 × 844 ohne seitliches Wackeln */
"use strict";
const http = require("http"), fs = require("fs"), path = require("path"), vm = require("vm");
const ARGS = process.argv.slice(2), ROOT = path.resolve(ARGS.find(a => !a.startsWith("--")) || path.join(__dirname, "..", "..")), KERN = ARGS.includes("--kern");
const NOW = Date.parse("2026-12-23T12:00:00Z");   // fester Tag: sonst hinge „noch nicht in Global“ am Kalender
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? "ok  " : "FEHLER ") + t); };
const C = require(path.join(ROOT, "me/vergleich-kern.js")), near = (x, y, d = 0.06) => typeof x === "number" && Math.abs(x - y) <= d;

// ================================================================ 1. Rechenkern
function kernStand() {
  const S = require("./vergleich-stand.json"), V = (a, b, reg = "gl") => C.verdict(a, b, { D: S.D, R: S.R, reg, now: NOW }), of = (list, k) => (list || []).find(w => w.k === k), nm = id => S.D.cards[id][0];
  let v, c, p;
  // Zuspieler gegen Zuspieler: Tierliste 100,0 gegen 86,6 -> +15,5 %; Peak Abwehr 77,3 gegen 67,6, Angriff 79,6 gegen 68,4 -> im Schnitt +10,45
  v = V(5501, 5902); c = v.cc; p = v.peak;
  ok(c.kind === "better" && c.win === 5501 && near(c.pct, 15.47), `${nm(5501)} gegen ${nm(5902)}: im Club Contest besser, +15,5 % (${c.kind} ${c.pct.toFixed(2)})`);
  { const a = of(c.why, "add"), t = of(c.why, "top"), f = of(c.but, "from"), b = of(c.but, "both");
    ok(a && a.id === 5501 && near(a.hi[1], 72.3) && near(a.lo[1], 85.1), "  Grund: ohne ihn fällt sein Team von 100 auf 72,3 %, ohne den anderen nur von 86,6 auf 85,1 %");
    ok(t && t.n === 4 && t.other === 0 && t.of === 4, "  Grund: steht in allen 4 stärksten Teams, der andere in keinem");
    ok(f && f.R === 4 && f.n === 7 && f.runs[0].id === 5902 && f.runs[0].from === 1 && near(f.runs[0].at.a, 81.2) && near(f.runs[0].at.b, 86.7), "  Einschränkung: erst ab R4 = 7 Kopien, auf R1 ist der andere vorn (86,7 gegen 81,2 %)");
    ok(b && b.team === 5902 && !b.all, "  kein Entweder-oder: das beste Team des anderen setzt beide ein"); }
  ok(p.kind === "better" && p.win === 5501 && near(p.pts, 10.45) && p.a.def.n + p.a.atk.n === 31 && p.b.def.n + p.b.atk.n === 5 && p.teams === 48, `  Peak: +10,5 Punkte Siegquote, 31 gegen 5 von 48 Teams`);
  ok(of(p.why, "need") && of(p.why, "need").R === 4 && near(of(p.why, "need").loss, 5.3), "  Peak: braucht R4, mit einer Kopie 5,3 Punkte weniger");
  // Angreifer gegen Zuspieler: gleich starke Teams, aber verschiedene Aufgaben
  v = V(5701, 5501); ok(v.cc.kind === "role" && !v.cc.win && v.cc.a.job === "main" && v.cc.b.job === "set" && of(v.cc.but, "both").all && v.peak.kind === "role" && v.peak.together === 21, `${nm(5701)} gegen ${nm(5501)}: Hauptangreifer und Zuspieler, also „wofür“ statt „besser“`);
  // Zwei Mittelblocker: 91,2 gegen 91,9 = 0,8 % Abstand, das ist nicht messbar
  v = V(5302, 5601); c = v.cc; ok(c.kind === "equal" && !c.win && near(c.pct, 0.77) && of(c.but, "low").runs[0].id === 5601 && of(c.but, "low").runs[0].from === 1, `${nm(5302)} gegen ${nm(5601)}: im Club Contest gleich gut (0,8 %), mit einer Kopie ist ${nm(5601)} vorn`);
  { const b = of(c.but, "bosses"); ok(b.a.join() === "r,q" && b.b.join() === "b", "  Receive und Quick für den einen, Block für den anderen"); }
  ok(v.peak.kind === "better" && v.peak.win === 5302 && near(v.peak.pts, 4.8) && v.peak.sides.join() === "def", "  Peak: in der Abwehr +4,8 Punkte, im Angriff gleich");
  // Zwei Liberos
  v = V(2715, 5903); ok(v.cc.kind === "equal" && of(v.cc.why, "idle").ids.length === 2 && v.peak.kind === "only" && v.peak.win === 5903 && !v.peak.role, `${nm(2715)} gegen ${nm(5903)}: zwei Liberos, im Club Contest gleich gut und beide austauschbar, in Peak spielt nur einer`);
  // Libero gegen Angreifer
  v = V(5101, 5701); ok(v.cc.kind === "role" && v.cc.a.job === "lib" && v.cc.b.job === "main" && v.peak.kind === "only" && v.peak.role === true, `${nm(5101)} gegen ${nm(5701)}: Libero gegen Angreifer ist keine Frage von besser`);
  // Karte, die es nur in JP gibt, gegen eine Global-Karte
  v = V(5304, 5701); c = v.cc; ok(!v.rel.a.out && v.rel.b.out && v.rel.a.date === "2027-01-06" && v.rel.a.how === "plan", `${nm(5304)} gegen ${nm(5701)}: noch nicht in Global, geplant am 6. Januar 2027`);
  ok(c.kind === "none" && c.miss.length === 1 && c.miss[0].why === "soon" && c.jp.kind === "better" && c.jp.win === 5304 && near(c.jp.pct, 11.47) && v.peak.kind === "none" && v.peak.jp.kind === "split", "  Global bleibt offen, dazu das Ergebnis aus JP (+11,5 %, Peak je nach Seite)");
  // SR gegen SP: 88,6 gegen 84,8, die SR-Karte ist wirklich stärker
  v = V(2204, 5503); c = v.cc; ok(c.kind === "better" && c.win === 2204 && near(c.pct, 4.48) && of(c.why, "lead").opp === "q" && of(c.why, "always"), `${nm(2204)} (SR) gegen ${nm(5503)} (SP): die SR-Karte ist im Club Contest 4,5 % besser, schon mit einer Kopie`);
  ok(of(v.peak.but, "early").ids.join() === "2204", "  Peak: er startet nur und geht nach 1–2 Ballwechseln raus");
  // Zweimal dieselbe Karte
  v = V(5501, 5501); ok(v.same && v.cc.kind === "same" && v.peak.kind === "same", `${nm(5501)} gegen sich selbst: kein Urteil`);
  // Zwei Versionen desselben Spielers, eine davon erst nach der Peak-Suche nach Global gekommen
  v = V(5503, 5204); ok(v.person && v.cc.kind === "equal" && of(v.cc.but, "person") && !of(v.cc.but, "both") && of(v.peak.but, "late").date === "2026-11-25", `${nm(5503)} gegen ${nm(5204)}: derselbe Spieler, nur einer darf ins Team; der neue kann in Peak unterschätzt sein`);
  // Schwache Version neben der starken: sein Team muss ohne sie auskommen
  v = V(2605, 5502); ok(v.cc.win === 5502 && near(v.cc.pct, 92.96) && of(v.cc.why, "twin").by === 5701, `${nm(2605)} gegen ${nm(5502)}: neben ihm darf ${nm(5701)} nicht spielen`);
  // Nicht gemessen: R-Karten, neu in Global, JP ohne Termin
  v = V(1107, 1108); ok(v.cc.kind === "none" && v.cc.miss.every(m => m.why === "low") && v.peak.kind === "only", `${nm(1107)} gegen ${nm(1108)}: R-Karten sind im Club Contest nicht gemessen`);
  v = V(5205, 5501); ok(v.cc.kind === "none" && v.cc.miss[0].why === "new" && v.rel.a.out && v.cc.jp.win === 5501 && near(v.cc.jp.pct, 3.52), `${nm(5205)} gegen ${nm(5501)}: neu in Global und dort noch nicht gemessen, JP steht dabei`);
  { const j = V(5205, 5501, "jp").peak; ok(j.win === 5501 && of(j.but, "thin").id === 5205 && of(j.but, "thin").sides.join() === "atk", "  JP: im Angriff nur ein gemessenes Team, das steht dabei"); }
  v = V(5305, 5306); ok(!v.rel.a.out && v.rel.a.how === "est" && v.rel.a.date === "2027-02-17" && v.rel.b.date === "2027-03-03", `${nm(5305)} gegen ${nm(5306)}: Global-Termin aus JP geschätzt (+ 208 Tage)`);
  // JP: seine Zahlen sind schon da (aus den Spieldateien), sein Banner startet aber erst am 25. Dezember
  v = V(5703, 5505, "jp"); ok(!v.rel.a.jpOut && v.rel.a.jp === "2026-12-25" && v.rel.b.jpOut, `JP, ${nm(5703)} gegen ${nm(5505)}: der erste kommt erst am 25. Dezember`);
  ok(v.cc.win === 5505 && near(v.cc.pct, 5.8, 0.1) && of(v.cc.but, "from").R === 5 && v.peak.win === 5505 && v.peak.sides.join() === "atk" && of(v.peak.but, "thin").id === 5703, "  im Club Contest +5,8 %, messbar ab R5 (auf R4 gleich); Peak: nur der Angriff ist vergleichbar, und dort steht er in einem einzigen Team");
  // JP: zwei Angreifer, einer macht fast alle Punkte
  v = V(5505, 5701, "jp"); c = v.cc; ok(c.kind === "better" && c.win === 5505 && near(c.pct, 18.79) && of(c.why, "main").share > 85 && of(c.but, "from").R === 4 && near(v.peak.pts, 20.15), `JP, ${nm(5505)} gegen ${nm(5701)}: +18,8 %, macht 85 % der Punkte, erst ab R4; Peak +20 Punkte`);
  v = V(5601, 6001, "jp"); c = v.cc; ok(c.win === 6001 && near(c.pct, 2.86) && of(c.why, "lead").opp === "q" && of(c.but, "even").R === 4 && of(c.but, "boss").opp.join() === "b" && v.peak.win === 5601, `JP, ${nm(5601)} gegen ${nm(6001)}: im Club Contest der eine (+2,9 %), in Peak der andere`);
  // Leiter mit Lücke: R1 der eine, R2 und R3 gleich, ab R4 der andere. „Erst ab“ meint die Stufe, auf der er wirklich vorn liegt, und davor steht jede Stufe
  { const L6 = (id, l) => ({ id, en: 4, lv: l.map((v, i) => ({ R: i + 1, sk: i, v })) }), R = { cc: { gl: [L6(5501, [80, 90, 95, 100, 100, 100]), L6(5902, [90, 90.5, 95.5, 90, 88, 88])] } };
    const f = of(C.verdict(5501, 5902, { D: S.D, R, reg: "gl", now: NOW }).cc.but, "from"); ok(f && f.R === 4 && JSON.stringify(f.runs) === JSON.stringify([{ id: 5902, from: 1, to: 1, at: { a: 80, b: 90 } }, { id: null, from: 2, to: 3 }]), "erst ab R4: R1 gehört dem anderen, R2 und R3 sind gleich " + JSON.stringify(f && f.runs));
    // Er holt den Vorsprung auf keiner Stufe messbar: kein „erst ab“, sondern bis wohin der andere besser ist
    const R2 = { cc: { gl: [L6(5501, [80, 85, 95, 100, 100, 100]), L6(5902, [90, 92, 95.5, 99.5, 99.5, 99.5])] } }, w = C.verdict(5501, 5902, { D: S.D, R: R2, reg: "gl", now: NOW }).cc.but, lo = of(w, "low");
    ok(!of(w, "from") && lo && JSON.stringify(lo.runs.map(r => [r.id, r.from, r.to])) === JSON.stringify([[5902, 1, 2], [null, 3, 6]]), "nie messbar vorn: sagt nur, bis R2 ist der andere besser");
    // Erst der eine vorn, dann der andere: beide Stufen müssen da stehen, sonst klingt es, als gälte R1 für immer
    const R3 = { cc: { gl: [L6(5302, [91, 93.5, 93.7, 95, 96, 96]), L6(5601, [84, 99, 99, 95, 96, 96])] } }, z = of(C.verdict(5302, 5601, { D: S.D, R: R3, reg: "gl", now: NOW }).cc.but, "low");
    ok(z && JSON.stringify(z.runs.map(r => [r.id, r.from, r.to])) === JSON.stringify([[5302, 1, 1], [5601, 2, 3], [null, 4, 6]]), "wechselt die Führung, nennt der Hinweis jede Stufe " + JSON.stringify(z && (z.runs || z))); }
  // Kopien-Stufen gibt es nur dort, wo sie gemessen sind: Korai spielt in JP eine andere Rolle als in Global
  ok(C.peak(5701, { D: S.D, R: S.R, reg: "gl", now: NOW }).steps && !C.peak(5701, { D: S.D, R: S.R, reg: "jp", now: NOW }).steps, "Peak-Stufen aus einem Global-Team gelten nicht für JP");
  // Ohne reso/data.js (Datei kam nicht an) fällt nur weg, was mit Kopien zu tun hat
  { const o = C.verdict(5501, 5902, { D: S.D, R: null, reg: "gl", now: NOW }); ok(o.cc.win === 5501 && near(o.cc.pct, 15.47) && !of(o.cc.but, "from") && !of(o.peak.why, "need"), "ohne Resonanz-Daten: dasselbe Urteil, nur ohne Kopien"); }
}

function kernHeute() {
  const w = {}; w.window = w; vm.createContext(w); for (const f of ["me/data.js", "reso/data.js", "me/karten.js"]) vm.runInContext(fs.readFileSync(path.join(ROOT, f), "utf8"), w, { filename: f });
  const D = w.HFHME, R = w.RESO, K = w.HFHKARTEN, ids = Object.keys(D.cards).map(Number), err = {}, note = (k, t) => { (err[k] = err[k] || []).push(t); };
  const flat = o => JSON.stringify(o, (k, x) => k === "ids" ? x.slice().sort() : typeof x === "number" ? Math.round(x * 1e6) / 1e6 : x);
  // Gründe und Einschränkungen ohne das, was an der Seite hängt (at = Werte links/rechts, a/b = Boss-Typen links/rechts)
  const grund = l => (l || []).map(({ at, a, b, ...x }) => flat(x.all ? { k: x.k, all: 1 } : x.runs ? { ...x, runs: x.runs.map(r => [r.id, r.from, r.to]) } : x)).sort().join("|");
  let n = 0;
  for (const reg of ["gl", "jp"]) {
    const d = { D, R, reg, now: NOW }, val = Object.fromEntries(D.cc[reg].map(x => [x[0], x[2]]));
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
      const a = ids[i], b = ids[j], v = C.verdict(a, b, d), u = C.verdict(b, a, d), who = `${reg} ${D.cards[a][0]} / ${D.cards[b][0]}`; n++;
      if (v.cc.kind !== u.cc.kind || v.cc.win !== u.cc.win || v.peak.kind !== u.peak.kind || v.peak.win !== u.peak.win || ["cc", "peak"].some(m => grund(v[m].why) !== grund(u[m].why) || grund(v[m].but) !== grund(u[m].but))) note("Reihenfolge der Karten ändert das Urteil", who);
      if (/NaN|Infinity/.test(flat(v)) || Object.values(v.cc).concat(Object.values(v.peak)).some(x => typeof x === "number" && !isFinite(x))) note("keine Zahl", who);
      const A = val[a], B = val[b], libs = [a, b].filter(q => D.cards[q][2] === "Li").length, gap = A != null && B != null ? 100 * (Math.max(A, B) / Math.min(A, B) - 1) : null;
      if ((gap == null) !== (v.cc.kind === "none")) note("nicht gemessen und trotzdem ein Urteil (oder umgekehrt)", who);
      if (gap != null && libs === 1 && v.cc.kind !== "role") note("Libero gegen Feldspieler heißt nicht „verschiedene Aufgaben“", who);
      if (v.cc.kind === "better" && (gap < 1 || v.cc.win !== (A > B ? a : b) || Math.abs(v.cc.pct - gap) > 1e-9)) note("„besser“ passt nicht zu den Zahlen", who);
      if (v.cc.kind === "equal" && gap >= 1) note("„gleich gut“ trotz 1 % Abstand", who);
      if (v.cc.kind === "better" && gap >= 2 && !v.cc.why.length) note("mehr als 2 % besser ohne Grund", who);
      if (v.peak.kind === "better" && v.peak.pts < 1) note("Peak: „besser“ unter 1 Punkt", who);
      if (v.peak.kind === "better" && v.peak.only.some(o => o.id !== v.peak.win)) note("Peak: „besser“, obwohl nur der andere auf einer Seite eingesetzt wird", who);
      const f = (v.cc.but || []).find(w => w.k === "from"); if (f) { const st = v.cc.steps, i = st.findIndex(q => q.R === f.R), vor = f.runs.flatMap(r => st.filter(q => q.R >= r.from && q.R <= r.to).map(q => [q, r.id]));
        if (st[i].win !== v.cc.win || vor.length !== i || vor.some(([q, id]) => q.win !== id)) note("„erst ab“ nennt eine Stufe, auf der er nicht vorn liegt", who); }
      const lw = (v.cc.but || []).find(w => w.k === "low"); if (lw) { const st = v.cc.steps, zu = (lw.runs || []).flatMap(r => st.filter(q => q.R >= r.from && q.R <= r.to).map(q => q.win === r.id)); if (zu.length !== st.length || zu.includes(false) || !lw.runs.some(r => r.id)) note("der Hinweis zu den Kopien nennt nicht jede Stufe", who); }
      if (v.cc.kind === "none" && v.cc.jp && reg === "jp") note("JP verweist auf JP", who);
    }
    // Jede Karte steht in ihrem eigenen Bestteam, auch wer nur von der Bank hilft (Sugawara AS). Sonst zeigt „Teams dahinter“ ein Team ohne sie
    const fehlt = D.cc[reg].filter(x => { const t = C.cc(x[0], d); return ![...t.s, ...t.e, t.li, ...(t.bench || [])].includes(x[0]); }).map(x => D.cards[x[0]][0]); ok(!fehlt.length, `${reg}: jede Karte steht in ihrem eigenen Team ${fehlt.length ? "(fehlt: " + fehlt.join(", ") + ")" : ""}`);
    const s = C.start(d), chips = C.chips(d), same = chips.filter((p, i) => chips.findIndex(q => q.includes(p[0]) && q.includes(p[1])) !== i);
    ok(s.length === 2 && s[0] !== s[1] && s.every(x => val[x] != null), `${reg}: Startvorschlag ${s.map(x => D.cards[x][0]).join(" gegen ")}, beide gemessen`);
    ok(chips.length >= 4 && chips.length <= 6 && !same.length && chips.every(p => p[0] !== p[1] && p.every(x => D.cards[x])), `${reg}: ${chips.length} fertige Vergleiche ohne Doppelte (${chips.map(p => p.map(x => D.cards[x][0]).join(" gegen ")).join(", ")})`);
    ok(ids.every(x => { const r = C.rival(x, d); return D.cards[r] && r !== x; }), `${reg}: zu jeder Karte gibt es einen Gegner (Knopf im Wiki)`);
  }
  for (const k in err) ok(false, `${k}: ${err[k].length} Paare, z. B. ${err[k].slice(0, 3).join("; ")}`);
  ok(!Object.keys(err).length, `alle ${n} Paare aus den heutigen Daten: Reihenfolge egal, Urteil passt zu den Zahlen`);
  const ohne = ids.filter(x => D.cards[x][1] && !K.c[x]); ok(!ohne.length && K.st.length === 7, `me/karten.js kennt jede Karte${ohne.length ? " (fehlt: " + ohne.slice(0, 5).join(", ") + " -> node tools/me/build.cjs)" : ""}`);
}

// ================================================================ 2. Seite im Browser
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": TYPES[path.extname(f).toLowerCase()] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
});
// Läuft im Rahmen der Seite: was zu breit, zu klein oder zu flach zum Antippen ist
const messen = () => {
  const r = document.scrollingElement, W = r.clientWidth, name = e => e.tagName.toLowerCase() + (typeof e.className === "string" && e.className ? "." + e.className.trim().split(/\s+/).join(".") : ""), box = e => e.getBoundingClientRect();
  const all = [...document.querySelectorAll("#pg-compare *, dialog.vs-dlg *")].filter(e => e.offsetParent !== null && box(e).width > 1 && box(e).height > 1), uniq = l => [...new Set(l)].slice(0, 5);
  return { ueber: r.scrollWidth - W, raus: uniq(all.filter(e => !e.closest(".vs-chips") && (box(e).right > W + 1 || box(e).left < -1)).map(name)),
    klein: uniq(all.filter(e => !e.closest(".sr, [aria-hidden=true]") && [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12).map(name)),
    flach: uniq(all.filter(e => e.matches("button, summary, .vs-ln a, input") && box(e).height < 39.5).map(e => name(e) + " " + Math.round(box(e).height))),
    haupt: document.querySelectorAll("#pg-compare .btn.pri").length, modi: [...document.querySelectorAll(".vs-v")].map(e => e.dataset.mode).join() };
};

async function browser() {
  const { chromium } = require("playwright");
  await new Promise(done => server.listen(0, "127.0.0.1", done)); const BASE = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch();
  const frame = async (p, re) => { for (let i = 0; i < 150; i++) { const f = p.frames().find(x => re.test(x.url())); if (f) return f; await p.waitForTimeout(100); } throw new Error("Rahmen fehlt: " + re); };
  const ready = async (p, pair) => { const f = await frame(p, /\/me\//); await f.waitForSelector(`#pg-compare[data-ready="1"]${pair ? `[data-pair="${pair}"]` : ""}`, { timeout: 20000 }); return f; };
  const neu = async ({ w = 1280, h = 800, handy, lang = "en", ls } = {}) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: !!handy, hasTouch: !!handy, locale: "en-US", serviceWorkers: "block", permissions: ["clipboard-read", "clipboard-write"] });
    await c.clock.setFixedTime(new Date(NOW));
    await c.addInitScript(o => { for (const k in o) if (localStorage.getItem(k) === null) localStorage.setItem(k, o[k]); }, Object.assign({ "hfh:lang": lang }, ls));
    const p = await c.newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(String(e.message || e))); return p;
  };
  const hash = p => p.evaluate(() => location.hash), text = (f, s) => f.evaluate(s => (document.querySelector(s) || { textContent: "" }).textContent.replace(/\s+/g, " ").trim(), s);
  const urteil = (f, a, b, reg) => f.evaluate(([a, b, reg]) => { const v = HFHCompare.verdict(a, b, { D: HFHME, R: RESO, reg, now: Date.now() }), n = id => id ? HFHME.cards[id][0] : ""; return { cc: v.cc.kind, ccWin: n(v.cc.win), peak: v.peak.kind, peakWin: n(v.peak.win), pct: v.cc.pct }; }, [a, b, reg]);
  const ende = async (p, t) => { ok(!p.errs.length, `${t}: keine JavaScript-Fehler ${p.errs.slice(0, 2).join(" | ")}`); await p.context().close(); };

  // ---- Bedienen am PC
  const pc = async () => {
    const p = await neu(); await p.goto(BASE + "/index.html#compare"); let f = await ready(p), m = await f.evaluate(messen);
    const start = await f.evaluate(() => HFHCompare.start({ D: HFHME, R: RESO, reg: "gl", now: Date.now() }).join("-"));
    ok(await hash(p) === "#me/compare/" + start, `Kurzadresse #compare öffnet die Seite mit dem Startvorschlag (${await hash(p)})`);
    ok(m.modi === "cc,peak" && m.haupt === 1, `Club Contest und Peak getrennt und in dieser Reihenfolge, ein Hauptknopf (${m.modi}, ${m.haupt})`);
    ok(m.ueber <= 0 && !m.raus.length && !m.klein.length, `1280: nichts zu breit, keine Schrift unter 12 Pixel ${m.raus.concat(m.klein).join(", ")}`);
    // Auswahl: Suche, dann Filter
    await f.click("[data-pick=a]"); await f.waitForSelector("dialog.vs-dlg[open]");
    ok(await f.evaluate(() => { const r = [...document.querySelectorAll(".vs-list [data-id]")].map(e => window.hfhRelIdx(+e.dataset.id)); return r.length > 150 && r.every((x, i) => !i || x >= r[i - 1]); }), "Auswahl: alle Karten, nach dem Global-Release-Plan sortiert");
    await f.fill("#vs-q", "oikawa"); ok(await f.evaluate(() => [...document.querySelectorAll(".vs-list b")].every(e => /oikawa/i.test(e.textContent)) && document.querySelectorAll(".vs-list [data-id]").length > 1), "Suche „oikawa“ zeigt nur Oikawa");
    await f.fill("#vs-q", ""); await f.click("[data-rar=SP]"); await f.click("[data-pos=MB]");
    ok(await f.evaluate(() => { const l = [...document.querySelectorAll(".vs-list small")]; return l.length > 3 && l.every(e => /^SP · MB/.test(e.textContent)); }), "Filter SP + MB zeigt nur SP-Mittelblocker");
    await f.fill("#vs-q", "xyz"); ok(await f.isVisible(".vs-list .empty [data-clear]"), "nichts gefunden: sagt es und bietet „Filter löschen“ an"); await f.click(".vs-list [data-clear]");
    ok(await f.evaluate(() => document.querySelectorAll(".vs-list [data-id]").length > 150), "„Filter löschen“ zeigt wieder alle");
    await f.click(".vs-list [data-id='5501']"); await f.waitForSelector("dialog.vs-dlg", { state: "detached" }); const rechts = start.split("-")[1]; await ready(p, "5501-" + rechts);
    ok(await hash(p) === "#me/compare/5501-" + rechts, "gewählte Karte steht links und in der Adresse"); ok(await f.evaluate(() => document.activeElement.dataset.f) === "a", "danach liegt der Fokus wieder auf dem Feld");
    await f.click("[data-pick=b]"); await f.fill("#vs-q", "kageyama jazz"); await f.press("#vs-q", "Enter"); await ready(p, "5501-5902"); ok(true, "Enter nimmt den ersten Treffer");
    // Urteil auf der Seite = Urteil des Kerns
    let u = await urteil(f, 5501, 5902, "gl"); const kopf = await text(f, ".vs-v[data-mode=cc] .vs-w"), kopfP = await text(f, ".vs-v[data-mode=peak] .vs-w");
    ok(u.cc !== "better" || (kopf.includes(u.ccWin) && kopf.includes("+")), `Club Contest nennt den Sieger des Kerns mit Zahl (${kopf})`); ok(u.peak !== "better" || kopfP.includes(u.peakWin), `Peak ebenso (${kopfP})`);
    // Tauschen und dieselbe Karte auf der anderen Seite wählen
    await f.click("[data-swap]"); await ready(p, "5902-5501"); ok(await hash(p) === "#me/compare/5902-5501" && (await text(f, ".vs-v[data-mode=cc] .vs-w")).includes(u.ccWin), "Tauschen: Seiten getauscht, Sieger bleibt");
    await f.click("[data-pick=a]"); await f.click(".vs-list [data-id='5501']"); await ready(p, "5501-5902"); ok(true, "Karte gewählt, die schon drüben steht: beide tauschen die Plätze");
    // Teilen: Knopf der Seite und „Link kopieren“ der Hülle geben denselben Link
    const link = BASE + "/me/compare/?a=5501&b=5902"; await f.click("[data-share]"); await p.waitForTimeout(200); const l1 = await p.evaluate(() => navigator.clipboard.readText());
    await p.click("#crumbs .cpy"); await p.waitForTimeout(200); const l2 = await p.evaluate(() => navigator.clipboard.readText()); ok(l1 === link && l2 === link, `beide Link-Knöpfe kopieren ${l1.replace(BASE, "")} ${l2 === l1 ? "" : l2}`);
    // Link angetippt, während die Seite schon offen ist
    await p.evaluate(() => { location.hash = "#me/compare/5701-5501-jp"; }); f = await ready(p, "5701-5501-jp"); ok((await text(f, ".vs-w .vs-t b")) === "Different jobs", "Link bei offener Seite: neue Karten, JP-Ansicht, Angreifer gegen Zuspieler = verschiedene Aufgaben");
    await f.click("#pg-compare [data-reg=gl]"); await ready(p, "5701-5501"); ok(await hash(p) === "#me/compare/5701-5501", "zurück auf Global: „-jp“ verschwindet aus der Adresse");
    const chip = await f.getAttribute(".vs-chip", "data-pair"); await f.click(".vs-chip"); await ready(p, chip); ok(await hash(p) === "#me/compare/" + chip, `fertiger Vergleich geöffnet (${chip})`);
    // Aufklappen lädt nach
    await p.evaluate(() => { location.hash = "#me/compare/5501-5902"; }); await ready(p, "5501-5902");
    await f.click("[data-fold=skills] summary"); await f.waitForSelector(".vs-skill", { timeout: 15000 }); const sk = await f.evaluate(() => [...document.querySelectorAll(".vs-skill")].map(e => e.textContent).join(" "));
    ok(await f.locator(".vs-skill").count() === 6 && !/\{\d+\}|\[LV\./i.test(sk) && !/undefined|TORU OIKAWA/.test(sk), "Skills: vier Skills und R2/R4 beider Karten, Zahlen eingesetzt, Namen lesbar");
    await f.click("[data-fold=t-cc] summary"); await f.waitForSelector("[data-fold=t-cc] [data-me]", { timeout: 5000 }).catch(() => 0); ok(await f.evaluate(() => { const l = [...document.querySelectorAll("[data-fold=t-cc] [data-me]")]; return l.length >= 2; }), "Teams dahinter: die eigene Karte ist hervorgehoben");
    await f.click("[data-fold=bonds] summary"); await f.waitForSelector(".vs-bond", { timeout: 5000 }).catch(() => 0); ok(await f.locator("[data-fold=bonds] .vs-bond").count() > 1, "Bonds mit Partnern");
    // Übergabe: beide Teams gehen ins Testlabor und spielen gegen denselben Boss, mit der Ausrüstung, mit der sie gemessen sind
    const hin = await f.locator(".vs-go p").innerText(), boss = await p.evaluate(() => HFHShell.week()); ok(hin.includes(boss.school) && /Oikawa ScF \d+%, Kageyama Jazz \d+%|Kageyama Jazz \d+%, Oikawa ScF \d+%/.test(hin.replace(/\u00a0/g, " ")), "unter dem Knopf steht der Boss und was die Messung gegen ihn sagt: " + hin);
    const S_ = { r: "receive", p: "power", q: "quick", b: "block" }[boss.opp], N_ = S_[0].toUpperCase() + S_.slice(1), duell = async (a, b, jp = "") => { const k = `${a}-${b}${jp}`; await p.evaluate(h => { location.hash = "#me/compare/" + h; }, k); await ready(p, k); await f.click("[data-test]"); await p.waitForFunction(() => location.hash === "#cc/lineup", null, { timeout: 15000 }); const c = await frame(p, /\/cc\//); await c.waitForFunction(() => { try { return !!HFH.ccApi() && !sessionStorage.getItem("hfh:scan:handoff"); } catch (e) { return false; } }, null, { timeout: 60000 }); return c; };
    const mine = c => c.evaluate(() => { const m = HFH.ccApi().S.profiles.mine; return JSON.stringify([m.roster, m.own || null, m.teams.map(t => t.name)]); });
    let cc = await duell(5501, 5902); const fertig = c => c.waitForFunction(() => { const d = HFH.duellState(); return d && d.done ? d.side : false; }, null, { timeout: 90000 }).then(h => h.jsonValue()).catch(() => []);
    const reihen = await fertig(cc), frisch = await mine(cc);
    const st = await cc.evaluate(() => { const A = HFH.ccApi(), S = A.S, t = S.teams[S.cur], g = [...Object.values(t.team.slots), t.team.libero].filter(Boolean); return { prof: S.prof, namen: S.teams.filter(x => x.hub).map(x => x.name), offen: t.name, sechs: Object.values(t.team.slots).filter(Boolean).length, li: !!t.team.libero, mem: g.filter(q => q.memory).length, pot: g.filter(q => q.pot).length, coach: !!(t.team.coach && t.team.coach.id), opp: S.cc.oppSpecialty }; });
    ok(st.prof === "lab" && st.namen.join() === `Oikawa ScF · ${N_},Kageyama Jazz · ${N_}` && st.offen === st.namen[0], `CC-Simulator: beide Teams als eigene Reiter im Testlabor, das erste ist offen (${JSON.stringify(st.namen)})`);
    ok(st.sechs === 6 && st.li && st.mem === 7 && st.pot === 7 && st.coach && st.opp === S_, `sechs Spieler, Libero, alle mit Memory und Potentials, Coach, Gegner ${N_} ` + JSON.stringify(st));
    const kasten = (await cc.locator("#duel").innerText()).replace(/\s+/g, " "); ok(reihen.length === 2 && reihen.map(x => x.name).join() === "Oikawa ScF,Kageyama Jazz" && kasten.includes(boss.school) && /Oikawa ScF is \d+% stronger against this boss \(chance: ±[\d.]+%\)/.test(kasten) && /Score per attack/.test(kasten), "beide sind gespielt, der Kasten nennt Boss, Abstand, Streuung und Grund: " + kasten);
    ok(await cc.evaluate(() => { const r = document.getElementById("duel").getBoundingClientRect(); return r.top < innerHeight - 200 && r.bottom > 200; }) && await cc.locator("#duel a").getAttribute("href") === "/#me/compare/5501-5902", "der Kasten ist im Bild, und es gibt einen Weg zurück");
    await cc.locator("#duel .dl-r").nth(1).click(); await p.waitForTimeout(300); ok(await cc.evaluate(() => HFH.ccApi().S.teams[HFH.ccApi().S.cur].name) === st.namen[1], "Tipp auf ein Team öffnet seinen Reiter"); await cc.evaluate(() => HFH.ccApi().switchTeam(HFH.ccApi().S.cur - 1));
    await cc.locator("#duel [data-dl=more]").click(); ok(await cc.waitForFunction(() => { const d = HFH.duellState(); return d.done && d.n === 500; }, null, { timeout: 120000 }).then(() => 1).catch(() => 0) && await cc.locator("#duel [data-dl=more]").count() === 0, "genauer rechnen: 500 Matches je Team");
    // Der Abstand im Simulator muss zu dem passen, was die Seite sagt (Streuung eines Spiels rund 20 %, bei 100 Spielen je Team rund 3 % auf den Abstand, bei 500 rund 1,5 %)
    { const soll = await f.evaluate(o => { const v = id => HFHME.cc.gl.find(x => x[0] === id)[9][o]; return v(5501) / v(5902); }, boss.opp), ist = reihen.length === 2 ? reihen[0].avg / reihen[1].avg : 0; ok(Math.abs(ist / soll - 1) < 0.12, `Abstand im Simulator ${(100 * (ist - 1)).toFixed(1)} %, gemessen ${(100 * (soll - 1)).toFixed(1)} %`); }
    const wechsel = await cc.evaluate(() => { const T = HFH.ccApi().S.team, da = id => T.bench.some(b => b && b.id === id); return (T.subs || []).map(x => [x.afterRally, x.out, x.in, Object.values(T.slots).some(q => q && q.id === x.out) && da(x.in)]); });
    ok(wechsel.length >= 1 && wechsel.every(x => x[0] >= 1 && x[3]), `mit den Wechseln des gemessenen Teams (${wechsel.map(x => x.slice(0, 3).join("/")).join(", ")})`);
    // Noch einmal derselbe Vergleich, dann ein anderer aus dem Profil „Beste Teams“: keine doppelten Reiter, nichts am eigenen Account
    cc = await duell(5501, 5902); await p.waitForTimeout(1200); ok((await cc.evaluate(() => HFH.ccApi().S.teams.filter(x => x.hub).length)) === 2, "derselbe Vergleich noch einmal: keine doppelten Reiter");
    await fertig(cc); await cc.evaluate(() => HFH.ccApi().switchProfile("best")); cc = await duell(5701, 5601); await p.waitForTimeout(1500);
    ok(await cc.evaluate(() => { const S = HFH.ccApi().S; return S.prof === "lab" && S.teams.filter(x => x.hub).length === 4 && S.profiles.best.teams.every(t => t.fixed || !t.hub); }), "aus „Beste Teams“ heraus: der Vergleich geht trotzdem ins Testlabor");
    ok(await mine(cc) === frisch && await cc.evaluate(() => !Object.keys(HFH.ccApi().S.profiles.lab.roster).length), "„Mein Account“ und die Karten im Testlabor bleiben, wie sie sind");
    // Alle Reiter voll: eigene Teams und geänderte Vergleiche bleiben, unberührte Vergleiche machen Platz. Reicht das nicht, sagt der Simulator, woran es liegt
    await fertig(cc);
    const namen = () => cc.evaluate(() => HFH.ccApi().S.teams.filter(t => !HFH.ccApi().isFixedTab(t)).map(t => t.name));
    await cc.evaluate(() => { const A = HFH.ccApi(), S = A.S; let n = 0; A.save(); while (S.teams.filter(t => !A.isFixedTab(t)).length < A.TEAM_MAX) S.teams.push({ name: "Mein " + ++n, team: A.emptyTeam() }); S.teams.forEach(x => { if (/^(Mein|Test) /.test(x.name)) x.team.slots[1] = A.PL(5301); }); const t = S.teams.find(x => x.hub); t.team.priority = [5501, null, null]; A.save(); });
    const vor = await namen(), erst = vor.find(x => /^Oikawa ScF/.test(x)); cc = await duell(5302, 5902); await p.waitForTimeout(1500); const nach = await namen();
    ok(nach.length === 12 && nach.includes(erst) && vor.filter(x => /^(Mein|Test) /.test(x)).every(x => nach.includes(x)) && nach.some(x => /^Kuroo FF ·/.test(x)) && nach.some(x => /^Kageyama Jazz ·/.test(x)), `alles voll: nur alte, unberührte Vergleiche machen Platz (${nach.join(", ")})`);
    await fertig(cc); await cc.evaluate(() => { const A = HFH.ccApi(); A.save(); A.S.teams.forEach(t => { if (t.hub) t.team.priority = [5701, null, null]; }); A.save(); });
    const voll = (await namen()).join(); cc = await duell(5501, 5902); await p.waitForTimeout(1200); ok((await namen()).join() === voll && /Not enough free team tabs/i.test(await cc.evaluate(() => document.body.innerText)), "kein Reiter frei: eigene Teams bleiben, der Simulator sagt, dass zwei gebraucht werden");
    // Zwei der Reiter sind leer: dort kommen die Teams hin, die anderen bleiben
    await cc.evaluate(() => { const A = HFH.ccApi(), S = A.S; for (const n of ["Test 2", "Mein 3"]) S.teams.find(t => t.name === n).team = A.emptyTeam(); A.save(); });
    cc = await duell(5501, 5902); await p.waitForTimeout(1500); const leer = await namen(), bleibt = voll.split(",").filter(n => !["Test 2", "Mein 3"].includes(n)); ok(leer.length === 12 && !leer.includes("Test 2") && !leer.includes("Mein 3") && bleibt.every(n => leer.includes(n)), `alles voll, zwei Reiter sind leer: die Teams kommen dorthin (${leer.join(", ")})`);
    // JP: der Simulator schaltet selbst auf die JP-Version. Gegner ist der Boss-Typ, gegen den die erste Karte am besten ist
    await cc.evaluate(() => { const A = HFH.ccApi(); while (A.S.teams.some(t => t.solo)) A.deleteTeam(A.S.teams.findIndex(t => t.solo)); }); cc = await duell(5505, 5701, "-jp"); await p.waitForTimeout(1500);
    ok(await cc.evaluate(() => { const A = HFH.ccApi(), S = A.S; return A.VER().v === "jp" && S.teams.filter(t => t.hub).length === 2 && S.cc.oppSpecialty === S.teams.find(t => t.hub).opp; }), "JP-Vergleich: der Simulator steht auf JP und auf demselben Boss"); await fertig(cc);
    // Auswahl offen und über das Menü der Hülle weg: das Fenster darf nicht über der nächsten Seite stehen bleiben
    await p.evaluate(() => { location.hash = "#me/compare/5501-5902"; }); await ready(p, "5501-5902"); await f.click("[data-pick=a]"); await f.waitForSelector("dialog.vs-dlg[open]"); await p.evaluate(() => { location.hash = "#me/pick"; }); await f.waitForSelector("#pg-pick:not([hidden])");
    ok(await f.locator("dialog[open]").count() === 0, "Seite gewechselt: die Kartenauswahl ist zu");
    // Bankkarte: Sugawara (All Stars) hilft nur von der Bank. Im Team dahinter und im Simulator muss er trotzdem stehen
    await p.evaluate(() => { location.hash = "#me/compare/5102-5501"; }); await ready(p, "5102-5501"); await f.click("[data-fold=t-cc] summary").catch(() => 0); await f.waitForSelector(".vs-two.tm", { timeout: 5000 }).catch(() => 0);
    ok(await f.evaluate(() => !!document.querySelector("[data-fold=t-cc] [data-me=a]")), "Teams dahinter: auch eine reine Bankkarte steht in ihrem Team");
    cc = await duell(5102, 5501); const bank = await cc.waitForFunction(() => { const S = HFH.ccApi().S, t = S.teams.find(x => /^Sugawara AS/.test(x.name)); return t && [...Object.values(t.team.slots), ...t.team.bench].filter(Boolean).some(x => x.id === 5102) ? 1 : 0; }, null, { timeout: 15000 }).then(() => 1).catch(() => 0); ok(bank, "CC-Simulator: die Bankkarte ist im Team dabei");
    // Der zuletzt gewählte Vergleich gehört zum Gerät: er darf beim ersten Anmelden keine Frage „Welchen Stand behalten?“ auslösen
    const EX = /const EXCL = \[(.*?)\];/.exec(fs.readFileSync(path.join(ROOT, "hub/account.js"), "utf8"))[1], raus = eval("[" + EX + "]"), keys = await p.evaluate(() => Object.keys(localStorage).filter(k => /^hfh/.test(k) && /510\d.*550\d|550\d.*510\d/.test(localStorage.getItem(k)) && localStorage.getItem(k).length < 60));
    ok(keys.length === 1 && raus.some(r => r.test(keys[0])), `letzter Vergleich bleibt auf dem Gerät (${keys.join()})`);
    // Beide Karten im selben Bestteam: auf der Seite steht es einmal mit beiden markiert. Im Simulator reicht ein Reiter, wenn es auch gegen diesen Boss dasselbe ist
    const paar = await f.evaluate(() => { const L = HFHME.cc.gl, k = x => [x[5], x[6], x[7]].join("|"); for (const x of L) for (const y of L) if (x[0] < y[0] && k(x) === k(y)) return [x[0], y[0]]; return null; });
    if (paar) { await p.evaluate(h => { location.hash = "#me/compare/" + h; }, paar.join("-")); await ready(p, paar.join("-")); if (!(await f.locator("[data-fold=t-cc][open]").count())) await f.click("[data-fold=t-cc] summary"); await f.waitForSelector("[data-fold=t-cc][open] .vs-two > div", { timeout: 5000 }).catch(() => {}); const z = await f.evaluate(() => { const e = document.querySelector("[data-fold=t-cc]"); return [e.querySelectorAll(".vs-two > div").length, e.querySelectorAll("[data-me=a]").length, e.querySelectorAll("[data-me=b]").length]; }); ok(z[0] === 1 && z[1] > 0 && z[2] > 0, `beide im selben Team (${paar.join(", ")}): einmal gezeigt, beide markiert ${JSON.stringify(z)}`); }
    await ende(p, "PC");
  };

  // ---- Geteilter Link (so kommt man aus Discord), JP-Link ändert die eigene Region nicht
  const links = async () => {
    const p = await neu(); await p.goto(BASE + "/me/compare/?a=5505&b=5701&r=jp"); let f = await ready(p, "5505-5701-jp"); ok(/#me\/compare\/5505-5701-jp$/.test(p.url()) && !/[?&]a=/.test(p.url()), `Teilen-Link öffnet beide Karten in JP (${p.url().replace(BASE, "")})`);
    ok(await f.evaluate(() => document.querySelector("#pg-compare .seg [data-reg=jp]").classList.contains("on")) && !(await f.evaluate(() => (JSON.parse(localStorage.getItem("hfhme:prefs") || localStorage.getItem("hfhme:p") || "{}")).reg === "jp")), "JP-Ansicht an, die gespeicherte Region bleibt Global");
    await p.reload(); f = await ready(p, "5505-5701-jp"); ok(true, "Neuladen behält beide Karten");
    await p.evaluate(() => { HFHShell.reloadFrames(); }); await p.waitForTimeout(600); f = await ready(p); await p.waitForTimeout(1300); ok(await hash(p) === "#me/compare/5505-5701-jp" && await f.evaluate(() => document.querySelector("#pg-compare").dataset.pair) === "5505-5701-jp", `Neu laden im Hub behält die JP-Ansicht (${await hash(p)})`);
    const html = fs.readFileSync(path.join(ROOT, "me/compare/index.html"), "utf8"), bild = (/og:image" content="https:\/\/[^/]+\/([^"]+)"/.exec(html) || [])[1]; ok(bild && fs.existsSync(path.join(ROOT, bild.split("?")[0])) && /og:title" content="Compare two cards/.test(html), `Vorschau für Discord: Titel und Bild (${bild})`);
    // Eine Karte, die es in Global noch nicht gibt. Nicht fest verdrahtet: irgendwann ist jede da
    const jp = await f.evaluate(() => { const d = { D: HFHME, R: RESO, reg: "gl", now: Date.now() }; return HFHME.cc.jp.map(x => x[0]).find(id => !HFHCompare.release(id, d).out && HFHME.cards[id][2] === "WS"); });
    if (jp) { await p.evaluate(id => { location.hash = `#me/compare/${id}-5701`; }, jp); f = await ready(p, `${jp}-5701`);
      ok((await text(f, ".vs-c.a .pill")) === "not in Global yet" && !(await f.$(".vs-c.b .pill")) && (await text(f, ".vs-v[data-mode=cc] .vs-t b")) === "Can’t compare yet", `Karte nur in JP (${jp}): gekennzeichnet, kein geratenes Urteil`);
      await f.click(".vs-v[data-mode=cc] [data-reg=jp]"); await ready(p, `${jp}-5701-jp`); ok((await text(f, ".vs-v[data-mode=cc] .vs-t b")) !== "Can’t compare yet", "„See the JP comparison“ zeigt das Urteil aus JP"); }
    await p.evaluate(() => { location.hash = "#vs/5501-5501"; }); f = await ready(p, "5501-5501"); ok(await f.locator(".vs-v").count() === 0 && (await text(f, "#pg-compare .btn.pri")) === "Pick the second card", "zweimal dieselbe Karte: bittet um eine zweite");
    await p.evaluate(() => { location.hash = "#me/compare/99999-5501"; }); await p.waitForTimeout(400); ok(await f.evaluate(() => document.querySelector("#pg-compare").dataset.pair) === "5501-5501", "unbekannte Karte im Link: es bleibt, was da war");
    await ende(p, "Links");
  };

  // ---- Knopf auf der Spielerseite im Wiki
  const wiki = async () => {
    const p = await neu({ w: 390, h: 844, handy: true }); await p.goto(BASE + "/index.html#wiki/player-5501"); const f = await frame(p, /\/wiki\//); await f.waitForSelector(".wk-ib-go a", { timeout: 20000 });
    ok(/Compare/.test(await text(f, ".wk-ib-go a")), "Spielerseite: Knopf „Compare“"); await f.click(".wk-ib-go a"); const g = await ready(p), pair = await g.evaluate(() => document.querySelector("#pg-compare").dataset.pair);
    ok(/^5501-\d+$/.test(pair) && !/-5501$/.test(pair), `öffnet den Vergleich mit dieser Karte und einem Gegner auf derselben Position (${pair})`); await ende(p, "Wiki");
  };

  // ---- Eine Datei kommt nicht an: das Urteil steht trotzdem da und die Seite sagt, was fehlt
  const fehler = async () => {
    const p = await neu(); let zu = true; await p.route(/\/(me\/karten|reso\/data|reso\/text)\.js/, r => zu ? r.abort() : r.continue()); await p.goto(BASE + "/index.html#me/compare/5501-5902"); const f = await ready(p, "5501-5902");
    ok(await f.isVisible(".vs-err [data-again]") && (await text(f, ".vs-v[data-mode=cc] .vs-t b")) !== "" && await f.locator(".vs-lad").count() === 0, "Daten zu Kopien fehlen: Urteil ohne sie, mit Hinweis und „Erneut versuchen“");
    await f.click("[data-fold=skills] summary"); await f.waitForSelector("[data-fold=skills] [data-again]"); ok(true, "Skill-Texte fehlen: eigener Hinweis");
    zu = false; await f.click("[data-fold=skills] [data-again]"); await f.waitForSelector(".vs-skill", { timeout: 15000 }); await f.click(".vs-err [data-again]"); await f.waitForSelector(".vs-lad", { timeout: 15000 }); ok(await f.locator(".vs-err").count() === 0, "„Erneut versuchen“ lädt nach, der Hinweis ist weg");
    await ende(p, "ohne Netz");
  };

  // ---- Handy, Deutsch und Englisch: alles aufgeklappt darf nichts wackeln
  const handy = async () => { for (const [lang, theme, paare] of [["en", "dark", ["5501-5902", "5304-5701", "5701-5501"]], ["de", "light", ["5302-5601", "5505-5701-jp", "1107-1108"]]]) {
    const p = await neu({ w: 390, h: 844, handy: true, lang, ls: { "hfh:ui": JSON.stringify({ theme }) } }); await p.goto(`${BASE}/index.html#me/compare/${paare[0]}`); let f = await ready(p, paare[0]), m;
    for (const q of paare) {
      if (q !== paare[0]) { await p.evaluate(x => { location.hash = "#me/compare/" + x; }, q); f = await ready(p, q); }
      m = await f.evaluate(messen); ok(m.ueber <= 0 && !m.raus.length && !m.klein.length && !m.flach.length, `Handy ${lang} ${q}: nichts zu breit, zu klein oder zu flach ${m.raus.concat(m.klein, m.flach).join(", ")}`);
    }
    await f.evaluate(() => document.querySelectorAll(".vs-fold:not([open]) > summary").forEach(s => s.click())); await f.waitForSelector(".vs-skill", { timeout: 15000 }).catch(() => 0); m = await f.evaluate(messen);
    ok(m.ueber <= 0 && !m.raus.length && !m.klein.length, `Handy ${lang}: alles aufgeklappt, nichts zu breit ${m.raus.concat(m.klein).join(", ")}`);
    ok(await f.evaluate(() => { const a = document.querySelector(".vs-c.a").getBoundingClientRect(), b = document.querySelector(".vs-c.b").getBoundingClientRect(); return Math.abs(a.top - b.top) < 1 && a.right < b.left; }), `Handy ${lang}: beide Karten nebeneinander`);
    await f.click("[data-pick=b]"); await f.waitForSelector("dialog.vs-dlg[open]"); m = await f.evaluate(messen); ok(m.ueber <= 0 && !m.raus.length && !m.flach.length && !m.klein.length && await f.evaluate(() => parseFloat(getComputedStyle(document.querySelector("#vs-q")).fontSize) >= 16), `Handy ${lang}: Auswahl passt, Suchfeld mit 16 Pixel Schrift ${m.raus.concat(m.flach, m.klein).join(", ")}`);
    await f.click(".vs-dlg [data-close]");
    // Sprache (ohne die aufgeklappten Skill-Texte, die gibt es nur auf Englisch) an einem Paar mit klarem Sieger prüfen (aus den heutigen Daten gesucht, damit eine neue Tierliste nicht stört)
    const klar = await f.evaluate(() => { const d = { D: HFHME, R: RESO, reg: "gl", now: Date.now() }, L = HFHME.cc.gl.map(x => x[0]).filter(id => HFHME.cards[id][1] === "SP"); for (const x of L) for (const y of L) { const c = HFHCompare.verdict(x, y, d).cc; if (c.kind === "better" && c.win === x && c.pct > 2 && c.pct < 60) return [x, y]; } });
    await p.evaluate(q => { location.hash = "#me/compare/" + q; }, klar.join("-")); f = await ready(p, klar.join("-")); const alles = await f.evaluate(() => { const k = document.querySelector("#pg-compare").cloneNode(true); k.querySelectorAll(".vs-in").forEach(e => e.remove()); return k.textContent.replace(/\s+/g, " "); }), h1 = await text(f, "#pg-compare h1"), u = await urteil(f, klar[0], klar[1], "gl"), z = u.pct >= 9.95 ? u.pct.toFixed(0) : u.pct.toFixed(1);
    if (lang === "de") ok(h1 === "Zwei Karten vergleichen" && /mehr Score/.test(alles) && alles.includes("+" + z.replace(".", ",") + " %") && !/better in|Side by side|Good from|copies|\d\.\d\s?%/.test(alles), `Deutsch: Titel, Komma und „%“ mit Leerzeichen, keine englischen Reste (+${z.replace(".", ",")} %)`);
    else ok(h1 === "Compare two cards" && /more score/.test(alles) && alles.includes("+" + z + "%") && !/besser|Kopien|Werte neben|Gut ab/.test(alles), `English: title, numbers, no German left (+${z}%)`);
    await ende(p, "Handy " + lang);
  } };

  await Promise.all([pc(), links(), wiki(), fehler(), handy()]);
  await b.close(); server.close();
}

(async () => { kernStand(); kernHeute(); if (!KERN) await browser(); console.log(bad ? `\n${bad} Fehler` : "\nAlles ok"); process.exit(bad ? 1 : 0); })().catch(e => { console.error(e); process.exit(1); });
