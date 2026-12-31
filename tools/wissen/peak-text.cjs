// 12-peak.md: Meta-Teams und Tierliste der Peak-Seite für den Prompt von Bot und Web-Chat (bis 22.12.2026 tools/peak-wissen.cjs im
// Bot-Ordner). Rangfolge wie auf der Seite: Global und JP getrennt, ohne "hist"-Teams, doppelte Aufstellungen nur einmal.
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const G = require("../../hub/genau.js");


// dir = peak/ des Hubs, release = Erscheinungstage je Karte (wiki.cjs, aus dem Release-Plan)
module.exports = (dir, release = [], { made = "" } = {}) => {
const rd = (f) => fs.readFileSync(path.join(dir, f), "utf8");

const html = require("../peak-seite.cjs")(dir);
const ctx = { console };
ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
const stmt = (name) => {
  const i = html.indexOf(`window.${name} = `);
  if (i < 0) throw new Error(`${name} nicht in index.html`);
  let s = html.slice(i, html.indexOf("</script>", i));
  const k = s.indexOf("\nwindow.", 10);
  return k > 0 ? s.slice(0, k) : s;
};
try { vm.runInContext(stmt("PEAK_META"), ctx); } catch (e) { throw new Error("PEAK_META: " + String(e.message).slice(0, 200)); }
let names = new Map(), cards = new Map();
try {
  vm.runInContext(stmt("HFH_RAW"), ctx);
  for (const c of ctx.HFH_RAW.characters || []) { names.set(c.id, c.name); cards.set(c.id, c); }
} catch { /* ohne Namen */ }
ctx.HFH = ctx.HFH || {};
for (const f of ["peak-meta-time.js", "peak-sub-fix.js", "peak-meta-res.js", "peak-meta-cal.js", "peak-tier-data-v2.js"]) {
  if (!fs.existsSync(path.join(dir, f))) { console.warn("fehlt:", f); continue; }
  vm.runInContext(rd(f), ctx, { filename: f });
}
const M = ctx.PEAK_META, T = ctx.HFH.PEAK_TIER;
const title = (s) => String(s).toLowerCase().replace(/\b\p{L}/gu, (c) => c.toUpperCase()).replace(/\((.*?)\)/, (m) => m.replace(/\b\p{L}/gu, (c) => c.toUpperCase()));
const nm = (id) => (names.has(id) ? title(names.get(id)) : `#${id}`);
const pc = (x) => `${Math.round(x * 100)} %`;
const n1 = (x) => x.toFixed(1).replace(".", ",");
const REL = new Map(release.map((r) => [r.id, r]));
// "nur JP" stand auch bei Karten, die seit der Messung in Global erschienen sind. Der Tag aus dem Release-Plan stimmt immer.
const pools = (e) => { if (e.g) return "Global+JP"; const r = REL.get(e.id) || {}; return `nur in den JP-Teams gemessen${r.gl ? `, in Global ab ${r.gl}` : r.glEst ? `, in Global etwa ab ${r.glEst}` : ""}`; };

// Ergebnisse: res = [Angriff, Verteidigung, Siegquote, eigene Punkte, Gegnerpunkte]
const R = new Map(M.res.map((r) => [r[0] + ":" + r[1], r]));
// dieselben Paarungen, wenn Auto den Angreifer wählt: nur Angriffsteams, die immer denselben nehmen („Choose Spiker“, peak-meta-cal.js)
const RA = new Map((M.resAuto || []).map((r) => [r[0] + ":" + r[1], r]));
const pool = (t) => (t.global ? "g" : "jp");
// Coach-IDs wie in den Spieldaten (HFH_RAW.coaches); bis 30.11.2026 stand hier eine falsche Zuordnung (3 hieß "Washijo", ist aber Nekomata)
const COACH = { 1: "Ukai", 2: "Irihata", 3: "Nekomata", 4: "Oiwake", 5: "Washijo", 6: "Yamiji", 7: "Kurosu", 8: "Takeda" };
for (const c of (ctx.HFH_RAW && ctx.HFH_RAW.coaches) || []) COACH[c.id] = String(c.name).split(" ").pop();

// mit Seltenheit hinter jedem Namen: Ohne sie nannte der Bot eine SP-Karte schon mal SSR
const rar = (id) => (cards.has(+id) ? ` (${cards.get(+id).rarity})` : "");
// Aufstellung beim Anpfiff, dann nur, wer für wen kommt. Eine Verteidigung wechselt nie: Ihr start/startNames stammt noch vom Angriffsteam, aus dem sie gebaut wurde,
// gespielt wird end (bis 24.12.2026 standen hier Wechsel, die es im Match nicht gibt)
function teamLine(t, auto) {
  const tm = t.team || {}, plan = tm.subs || [], from = plan.length ? [t.startNames || t.names, t.start || t.end] : [t.names, t.end];
  const short = new Map([[t.startNames || [], t.start || {}], [t.names, t.end]].flatMap(([n, o]) => Object.values(o).map((id, i) => [+id, n[i]]))), who = (id) => (short.get(+id) || nm(+id)) + rar(id);
  const subs = [...new Set(plan.map((x) => x.afterRally))].map((r) => `nach Rally ${r} ${plan.filter((x) => x.afterRally === r).map((x) => `${who(x.in)} für ${short.get(+x.out) || nm(+x.out)}`).join(", ")}`).join("; ");
  const coach = COACH[t.coach] || (t.coach ? `Coach ${t.coach}` : "");
  return `Start: ${from[0].map((n, i) => n + rar(Object.values(from[1])[i])).join(", ")}${subs ? ` · Wechsel: ${subs}` : ""} · Libero ${t.liName || nm(t.li)}${rar(t.li)}${t.liberoFor ? ` (für ${t.liberoFor})` : ""}${coach ? ` · Coach ${coach}` : ""}${auto ? ` · Choose Spiker immer ${short.get(+tm.attackRest) || nm(+tm.attackRest)}, auf Auto nur ${pc(auto)}` : ""}`;
}

// Global-Team mit etwas, das es dort noch nicht gibt (global.cjs)
const missing = require("./global.cjs")({ release, made });
const notYet = (t) => {
  const x = missing(t.team || {}); if (!x) return "";
  const kurz = ({ id, mem }) => { if (mem) return `die Memory von ${nm(id)}`; for (const [n, o] of [[t.startNames || t.names, t.start || t.end], [t.names, t.end]]) { const i = Object.values(o).map(Number).indexOf(id); if (i >= 0) return n[i]; } return nm(id); };
  const no = x.never.map((r) => `${kurz(r)} (noch nie auf einem Banner, etwa ab ${r.glEst})`);
  return `${x.last ? ` · braucht ${kurz(x.last)}, in Global ab ${x.last.gl}` : ""}${no.length ? ` · in Global so noch nicht spielbar: ${no.join(", ")}` : ""}`;
};

let txt = `# Peak Challenge – Meta und Tierliste (live auf der Seite, Engine ${M.resEngine || "?"}${G.old(M.resEngine, "peak") ? ", vor den neuen Regeln, die besten Teams schaffen heute meist 4 bis 11 Punkte weniger" : ""}; Tierliste vom ${T ? T.date : "?"}${G.old(T && T.ver, "peak") ? ", vor den neuen Regeln" : ""})

Quelle: Tab "Peak Challenge" auf Emders Seite (#peak). Ein Peak-Match ist ein Satz bis 5 Punkte. Der Angreifer darf wechseln (max. 4 Wechsel), die Verteidigung nur per Auto-Wechsel (müde Spieler unter 30 % Ausdauer gehen gegen einen Bankspieler derselben Position raus).
Punkte pro Sieg (Elo, aus dem Spielcode): Sieg = max( abrunden( (1 − 1 / (1 + 10^((Gegnerpunkte − eigene Punkte) / 400))) × K ), 10 ). K = 100 bis 1874 eigene Punkte, 80 bis 3254, 60 bis 4224, danach 40. Beispiele: 2000 gegen 2200 → K 80, 10^(0,5) = 3,162 → (1 − 1/4,162) × 80 = 60,8 → 60 Punkte; 2000 gegen 2000 → 40; 2000 gegen 1800 → 19. Nachgeprüft an 30 Garena-Kampfprotokollen (Punkte um 4700–5000): Die Formel trifft alle 16 Siege genau. Eine verlorene Verteidigung kostet 4 Punkte (alle 8 Fälle); eine gehaltene Verteidigung und eine verlorene Herausforderung ändern die Punkte nicht.
Global = nur Charaktere aus Global; JP = alle Charaktere. Die Specialty einer Verteidigung ist fest.
Siegquoten aus dem Simulator (96 Matches je Paarung), voll ausgebaute Teams. Abkürzungen: ScF School Festival, WB Winter Break, WS Winter Sports, TE Term-End, FF Fireworks Festival, SpF Sports Festival, AS After-School, BB Blazing Beach.
Für die genaue Aufstellung, Memories und Potentials auf #peak → Meta verweisen.
`;

for (const p of ["g", "jp"]) {
  // wie die Meta-Liste der Seite (ranking() in peak/index.html): ohne "hist"-Teams, Japan = alle Teams, Global = nur Global-Teams;
  // Angriff nach mittlerer Siegquote gegen alle Verteidigungen des Pools, Verteidigung nach dem Anteil aller Angriffe, den sie hält.
  // Doppelte Aufstellungen (gleiche Endaufstellung, Libero, Wechsel) nur einmal, wie auf der Seite.
  const inPool = (t) => !t.hist && (p === "jp" || pool(t) === "g");
  const uniq = (list) => { const seen = new Set(); return list.filter(({ t }) => { const k = Object.values(t.end).slice().sort().join() + "|" + t.li + "|" + (t.subs || 0); if (seen.has(k)) return false; seen.add(k); return true; }); };
  const avgOf = (rs, k) => (rs.length ? rs.reduce((s, r) => s + r[k], 0) / rs.length : 0);
  const A0 = M.atk.map((t, i) => ({ t, i })).filter((x) => inPool(x.t));
  const D0 = M.def.map((t, i) => ({ t, i })).filter((x) => inPool(x.t));
  for (const d of D0) d.allowed = avgOf(A0.map((a) => R.get(a.i + ":" + d.i)).filter(Boolean), 2);
  D0.sort((a, b) => a.allowed - b.allowed);
  const top5 = D0.slice(0, 5);
  for (const a of A0) {
    const all = D0.map((d) => R.get(a.i + ":" + d.i)).filter(Boolean), t5 = top5.map((d) => R.get(a.i + ":" + d.i)).filter(Boolean);
    a.w = avgOf(all, 2); a.w5 = avgOf(t5, 2); a.pf = avgOf(t5, 3); a.pa = avgOf(t5, 4);
    const au = D0.map((d) => RA.get(a.i + ":" + d.i)).filter(Boolean), w = avgOf(au, 2); a.auto = a.t.team.attackRest && au.length === D0.length && a.w - w >= 0.05 ? w : 0;
  }
  A0.sort((a, b) => b.w - a.w);
  const A = uniq(A0), D = uniq(D0);
  module.exports.best[p === "g" ? "gl" : "jp"] = { a: A[0].t.team, d: D[0].t.team }; // das stärkste Team je Seite: ersatz.cjs prüft, ob seine Messung noch dazu gehört
  const label = p === "g" ? "Global" : "JP";
  txt += `\n## ${label}: beste Angriffsteams (Rang wie auf der Seite: Ø Siegquote gegen alle Meta-Verteidigungen; dazu Siegquote und Punkte pro Satz gegen die Top 5 Verteidigungen)\n`;
  A.slice(0, 6).forEach((a, k) => {
    txt += `${k + 1}. ${pc(a.w)} Siege im Schnitt, gegen die Top 5 ${pc(a.w5)} (${n1(a.pf)}:${n1(a.pa)}) – ${teamLine(a.t, a.auto)}${p === "g" ? notYet(a.t) : ""}\n`;
  });
  txt += `\n## ${label}: beste Verteidigungen (Siegquote, die Angreifer gegen sie schaffen; niedriger = besser)\n`;
  D.slice(0, 6).forEach((d, k) => {
    txt += `${k + 1}. Angreifer gewinnen ${pc(d.allowed)} – ${teamLine(d.t)}${p === "g" ? notYet(d.t) : ""}\n`;
  });
}

if (T) {
  const cut = Object.entries(T.cut).sort((a, b) => b[1] - a[1]);
  const rank = (v) => (cut.find(([, c]) => v >= c) || ["F"])[0];
  txt += `\n## Peak-Tierliste (${T.date})\nWert = Prozentpunkte Siegquote mehr als die beste N/R-Karte auf demselben Platz, getrennt für Angriff (A) und Verteidigung (V). Ränge: ${cut.map(([r, c]) => `${r} ab ${c}`).join(", ")}, darunter F.\n`;
  const list = T.list
    .map((e) => ({ e, best: Math.max(e.a ? e.a.v : -99, e.d ? e.d.v : -99) }))
    .sort((x, y) => y.best - x.best);
  for (const { e, best } of list) {
    if (best < 1) continue; // ab Rang E/F weglassen
    const a = e.a ? `A ${rank(e.a.v)} (${n1(e.a.v)})` : "A –";
    const d = e.d ? `V ${rank(e.d.v)} (${n1(e.d.v)})` : "V –";
    const c = cards.get(e.id);
    txt += `- ${nm(e.id)}${c ? ` (${c.rarity} ${c.pos})` : ""} · ${pools(e)} · ${a} · ${d}\n`;
  }
  const done = new Set(T.list.map((e) => e.id)), open = [...cards.keys()].filter((id) => !done.has(id)).map(nm);
  txt += `Karten, die hier fehlen, haben Rang E oder F und bringen in Peak kaum etwas. Auch sie sind gemessen: Den Wert zeigt search_wiki "Peak tier list: <Name>". Nie sagen, eine Karte habe keinen Peak-Rang, ohne dort nachzusehen.${open.length ? ` Noch nicht gemessen: ${open.join(", ")}.` : ""}\n`;
}

return txt;
};
module.exports.best = {};
