// Peak-Bestteam-Video: node tools/video/gen/peak-best.cjs > tools/video/videos/peak-best-<engine>.json
// Rangliste genau wie die Meta-Seite (peak/index.html ranking()): die Seite wird mit Playwright geladen, damit alle Patches
// (peak-meta-cal.js usw.) in window.PEAK_META stecken. Siegquote Angriff = Mittel gegen alle Verteidigungen des Pools, Verteidigung = 1 - Mittel.
const fs = require("fs"), path = require("path"), http = require("http");
const HUB = path.resolve(__dirname, "../../..");
global.window = global; require(path.join(HUB, "wiki/lib/hfh-data.js"));
const CH = Object.values(HFH_RAW.characters), byId = (id) => CH.find((c) => c.id == id);
const title = (s) => s.toLowerCase().replace(/\b[a-z]/g, (x) => x.toUpperCase());
const short = (id) => { const n = byId(id).name, w = n.replace(/ \(.+\)$/, "").split(" "), l = w[w.length - 1].toUpperCase(); return l === "MIYA" ? w[0] : l === "OJIRO" ? "ARAN" : l; };
const setOf = (id) => (byId(id).name.match(/\((.+)\)/) || [])[1];
const spoken = (id) => title(short(id)) + (setOf(id) ? " from " + setOf(id) : "");
const shown = (id) => title(short(id)) + (setOf(id) ? " " + require("./names.cjs").abbr(setOf(id)) : "");
const lst = (a) => a.length < 3 ? a.join(" and ") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
const pc = (w) => Math.round(w * 100);
async function rank() {
  const srv = http.createServer((q, r) => { const f = path.join(HUB, decodeURIComponent(q.url.split("?")[0].split("#")[0]));
    if (!f.startsWith(HUB) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    const ext = path.extname(f); r.writeHead(200, { "content-type": { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json" }[ext] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => srv.listen(0, ok));
  const { chromium } = require("playwright"), b = await chromium.launch(), p = await b.newPage();
  await p.goto(`http://localhost:${srv.address().port}/peak/index.html#meta`, { waitUntil: "load" }); await p.waitForTimeout(2500);
  const out = await p.evaluate(() => { const META = window.PEAK_META, cell = {}; for (const r of META.res) cell[r[0] + ":" + r[1]] = r;
    const one = (pool) => { const inPool = (c) => !c.hist && (pool === "japan" || c.global);
      const ai = META.atk.map((c, i) => i).filter((i) => inPool(META.atk[i])), dj = META.def.map((c, j) => j).filter((j) => inPool(META.def[j]));
      const atk = ai.map((i) => ({ i, w: dj.reduce((s, j) => s + cell[i + ":" + j][2], 0) / dj.length })).sort((a, b) => b.w - a.w);
      const def = dj.map((j) => ({ i: j, w: 1 - ai.reduce((s, i) => s + cell[i + ":" + j][2], 0) / ai.length })).sort((a, b) => b.w - a.w);
      const uniq = (list, arr) => { const seen = new Set(); return list.filter((x) => { const c = arr[x.i], k = Object.values(c.end).slice().sort().join() + "|" + c.li + "|" + (c.subs || 0); if (seen.has(k)) return false; seen.add(k); return true; }); };
      const pick = (arr) => (x) => { const c = arr[x.i]; return { w: x.w, n: x.i + 1, start: c.start, end: c.end, li: c.li, liberoFor: c.liberoFor, coach: c.coach, subs: c.team.subs || [], spec: c.team.specialty }; };
      return { nA: ai.length, nD: dj.length, atk: uniq(atk, META.atk).slice(0, 2).map(pick(META.atk)), def: uniq(def, META.def).slice(0, 2).map(pick(META.def)) }; };
    return { per: META.seeds, gl: one("global"), jp: one("japan") }; });
  out.engine = (fs.readFileSync(path.join(HUB, "peak/peak-meta-cal.js"), "utf8").match(/4\.63\.\d+/g) || []).sort().pop();
  await b.close(); srv.close(); return out;
}
(async () => {
  const R = await rank(), E = R.engine || "";
  const coachN = (id) => (Object.values(HFH_RAW.coaches || {}).find((c) => +c.id === +id) || {}).name || "";
  const scenes = [];
  scenes.push({ say: "Peak Challenge: the strongest attack and defense teams on Global and in Japan. And for each one, how far behind the next best team is, and what it does differently.", els: [
    { kind: "big", x: 120, y: 230, lines: ["Best Peak teams", "Global + Japan"], size: 112, at: 0.1 },
    { kind: "tag", x: 126, y: 520, text: "Peak engine " + E, at: 0.8 },
    { kind: "chip", x: 126, y: 640, head: "With the math", text: "Win rate against every team of the other side", color: "k", at: 1.6, anim: "up" }] });
  scenes.push({ say: `How we calculated it: sets go to five points. Every attack team played every defense team of its pool, ${R.per} matches per pairing, with the same seeds. On Global that is ${R.gl.nA} attacks against ${R.gl.nD} defenses, in Japan ${R.jp.nA} against ${R.jp.nD}. An attack's win rate is its average against all defenses. A defense's hold rate is how often it stops the attacks.`, els: [
    { kind: "tag", x: 120, y: 110, text: "The math" },
    { kind: "chip", x: 140, y: 250, head: "Rules", text: "Peak PvP · sets to 5 · same seeds for every test", atF: 0.05 },
    { kind: "chip", x: 140, y: 380, head: "Every pairing", text: `${R.per} matches · attack vs defense`, color: "p", atF: 0.2 },
    { kind: "chip", x: 140, y: 510, head: "Global pool", text: `${R.gl.nA} attacks × ${R.gl.nD} defenses`, color: "g", atF: 0.4 },
    { kind: "chip", x: 140, y: 640, head: "Japan pool", text: `${R.jp.nA} attacks × ${R.jp.nD} defenses`, color: "b", atF: 0.5 },
    { kind: "stamp", x: 160, y: 800, text: "Win rate = average vs all", atF: 0.7 }] });
  for (const [reg, P] of [["Global", R.gl], ["Japan", R.jp]]) for (const side of ["atk", "def"]) {
    const [A, B] = P[side], ids = Object.values(A.end), isA = side === "atk";
    const role = (id) => (byId(id) || {}).pos;
    const liOn = A.liberoFor && A.liberoFor !== "off" && [...ids, ...A.subs.map((s) => s.in)].some((id) => role(id) === A.liberoFor);
    const startOnly = Object.values(A.start).filter((id) => !ids.includes(id));
    const toks = Object.entries(A.end).map(([p, id]) => ({ side: "L", pos: +p, id, name: short(id) }));
    const endB = Object.values(B.end), inA = ids.filter((x) => !endB.includes(x)), inB = endB.filter((x) => !ids.includes(x));
    const stB = Object.values(B.start), sA = Object.values(A.start), sinA = sA.filter((x) => !stB.includes(x)), sinB = stB.filter((x) => !sA.includes(x));
    const diff = inA.length ? `It plays ${lst(inB.map(spoken))} instead of ${lst(inA.map(spoken))}` : sinA.length ? `Same final six, but it starts with ${lst(sinB.map(spoken))} instead of ${lst(sinA.map(spoken))}` : (A.li !== B.li ? `Same six, different libero` : `Same six with a different coach or plan`);
    const diffShown = inA.length ? `${inB.map(shown).join(", ")} instead of ${inA.map(shown).join(", ")}` : sinA.length ? `starts ${sinB.map(shown).join(", ")} instead of ${sinA.map(shown).join(", ")}` : A.li !== B.li ? "other libero" : "other coach/plan";
    const say = `${reg}, best ${isA ? "attack" : "defense"}: ${isA ? `it wins ${pc(A.w)} percent of its matches` : `it holds ${pc(A.w)} percent of the time`}.` +
      (startOnly.length && A.subs.length ? ` It kicks off with ${lst(startOnly.map(spoken))} for the lineup specialty, and they make room after rally one.` : "") +
      ` ${liOn ? `Libero ${title(short(A.li))} comes in for the ${A.liberoFor}.` : "The libero never comes in."}` +
      ` The next best ${isA ? "attack" : "defense"} reaches ${pc(B.w)} percent, ${pc(A.w) - pc(B.w)} points less. ${diff}.`;
    const f = (w) => Math.max(0, say.indexOf(w)) / say.length;
    scenes.push({ say, els: [
      { kind: "tag", x: 120, y: 110, text: `${reg} · best ${isA ? "attack" : "defense"}` },
      { kind: "court", x: 110, y: 260, left: isA ? "ATTACK" : "DEFENSE", right: isA ? "ANY DEFENSE" : "ANY ATTACK", tokens: toks, at: 0.2 },
      { kind: "stamp", x: 1170, y: 160, text: `${pc(A.w)} % ${isA ? "wins" : "held"}`, atF: f(isA ? "wins" : "holds") },
      ...(startOnly.length && A.subs.length ? [{ kind: "chip", x: 1170, y: 270, w: 680, head: "Kick-off only", text: startOnly.map(shown).join(", "), color: "k", atF: f("kicks off") }] : []),
      { kind: "chip", x: 1170, y: 410, head: "Libero · coach", text: `${liOn ? title(short(A.li)) + " for " + A.liberoFor : "never comes in"}${coachN(A.coach) ? " · " + title(coachN(A.coach)) : ""}`, color: "b", atF: Math.max(f("Libero"), f("libero")) },
      { kind: "chip", x: 1170, y: 550, head: `Next best · ${pc(B.w)} %`, text: `−${pc(A.w) - pc(B.w)} points`, color: "r", atF: f("The next best") },
      { kind: "chip", x: 1170, y: 670, w: 680, head: "What it does differently", text: diffShown, color: "p", atF: f(diff.slice(0, 12)) }] });
  }
  scenes.push({ say: "Full lineups, potentials, memories and why each team is strong are on the Peak page of Fly High Hub. See you on the court!", els: [
    { kind: "big", x: 120, y: 250, lines: ["Full lineups", "on Fly High Hub"], size: 110, at: 0.1 },
    { kind: "tag", x: 126, y: 530, text: "fly-high-hub.pages.dev/peak/meta", white: true, at: 1.6 },
    { kind: "chip", x: 126, y: 650, head: "Note", text: "Simulator averages · real matches vary", color: "r", at: 3.0, anim: "up" },
    { kind: "logo", x: 1300, y: 260, at: 0.4, rot: 4 }] });
  process.stdout.write(JSON.stringify({ id: `peak-best-${E}`, title: "Best Peak teams", poster: 30, scenes, meta: { ver: E } }, null, 1));
})();
