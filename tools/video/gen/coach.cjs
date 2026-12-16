// Team-Coach-Vorschlag als kurzes Erklärvideo im Look v3 (Emre 16.12.2026: Vorschlag aus dem HFH Client zum Teilen).
// Eingabe: Export aus dem HFH Client (server/ccvideo.py export_video_json): mode cc|peak, server, simVer, before/after
// {starters [{id,pos}], libero {id,replaces,role}, subs [{id,out,afterRally}]}, changes [{type swap|sub|libero|pos|memory|potential|other,
// from,to,id,text}], result {deltaPct,games,ci95,points,baseWin,newWin}, reasons [{text,source,cardId,skillNo?}].
// Aufruf: node tools/video/gen/coach.cjs <export.json> [id] > tools/video/videos/<id>.json
// Regeln: keine Spielernamen (nur Karten), Gleichlauf (cue = Wort aus say), Zahlen mit Spielanzahl + 95-%-Spanne,
// Gründe mit Quelle. "before" ohne Wechsel (gespeicherte Aufstellung) -> Abstand wird ausdrücklich so benannt, nicht als typisch.
const fs = require("fs"), path = require("path");
const HUB = path.resolve(__dirname, "../../..");
const X = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
global.window = global; require(path.join(HUB, "wiki/lib/hfh-data.js"));
const CH = Object.values(HFH_RAW.characters), byId = (id) => CH.find((c) => c.id == id);
const ABBR = require("./names.cjs").abbr;
const title = (s) => s.toLowerCase().replace(/\b[a-z]/g, (x) => x.toUpperCase());
const NICK = { OJIRO: "Aran", KOZUME: "Kenma", HAIBA: "Lev", MIYA: null, HOSHIUMI: null, SAWAMURA: "Daichi" };
const parts = (id) => { const c = byId(id); if (!c) return { last: "#" + id, set: null, full: "#" + id };
  const m = c.name.match(/^(.*?) \((.+)\)$/) || [null, c.name, null], w = m[1].trim().split(" "), l = w[w.length - 1].toUpperCase();
  return { last: title(l in NICK ? NICK[l] || w[0] : l), set: m[2], full: c.name }; };
const ALL = [X.before, X.after].flatMap((t) => [...t.starters.map((s) => s.id), t.libero && t.libero.id, ...(t.subs || []).flatMap((s) => [s.id, s.out])]).filter(Boolean);
const lastCount = {}; [...new Set(ALL)].forEach((id) => { const l = parts(id).last; lastCount[l] = (lastCount[l] || 0) + 1; });
// gesprochen: nur Nachname, außer zwei Karten desselben Spielers im Spiel; gezeigt: Nachname + Kürzel der Version
const sp = (id) => { const p = parts(id); return lastCount[p.last] > 1 && p.set ? `${p.last} from ${p.set}` : p.last; };
const sh = (id) => { const p = parts(id); return p.set ? `${p.last} ${ABBR(p.set)}` : p.last; };
const up = (id) => parts(id).last.toUpperCase();
const lst = (a) => a.length < 3 ? a.join(" and ") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
const nW = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight"];
const CC = X.mode === "cc", SRV = X.server === "jp" ? "Japan" : "Global";
const R = X.result || {}, ci = R.ci95 || [], pct = (x) => (Math.round(x * 10) / 10).toString();
const noSubsBefore = !(X.before.subs || []).length && (X.after.subs || []).length > 0;
const tokens = (team, hl = []) => team.starters.map((s) => ({ side: "L", pos: s.pos, id: s.id, name: up(s.id), hl: hl.includes(s.id) }));
const ch = (t) => (X.changes || []).filter((c) => c.type === t);
const scenes = [];
// Chips untereinander: Höhe nach Textlänge (Mono 30 px Großbuchstaben, ~44 Zeichen je Zeile bei w 850)
const stack = (list, x, y0, w) => { let y = y0; return list.map((c) => { const per = Math.floor((w - 40) / 18.5), n = Math.max(1, Math.ceil((c.text || "").length / per)); const e = { kind: "chip", x, y, w, ...c, anim: "right" }; y += 78 + 38 * n + 22; return e; }); };
const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const swapNames = (t, f) => { let s = t; [...new Set(ALL)].sort((a, b) => parts(b).full.length - parts(a).full.length).forEach((id) => { s = s.replace(new RegExp(esc(parts(id).full), "gi"), f(id)); }); return s; };

// 1) Titel
const best = (X.reasons || []).find((r) => r.cardId) || {};
const heroId = best.cardId || X.after.starters[0].id;
const say1 = `Team Coach suggestion for ${CC ? "Club Contest" : "Peak Challenge"} on ${SRV}. The HFH Client looked at this team, tested changes in our ${CC ? "Club Contest" : "Peak"} simulator, and kept only what scored better. Here is what to change, and why.`;
scenes.push({ say: say1, els: [
  { kind: "big", x: 120, y: 220, lines: ["Team Coach", CC ? "Club Contest" : "Peak"], size: 116, at: 0.1 },
  { kind: "tag", x: 126, y: 520, text: `${SRV} · Sim ${X.simVer || ""}`.trim(), at: 0.8 },
  { kind: "chip", x: 126, y: 660, head: "Tested", text: `${R.games || "?"} matches per lineup`, color: "k", cue: "tested changes", anim: "up" },
  { kind: "chip", x: 126, y: 790, head: "Kept", text: "Only changes that scored better", color: "g", cue: "kept only", anim: "up" },
  { kind: "card", x: 1300, y: 260, w: 430, h: 610, id: heroId, name: up(heroId), sub: (parts(heroId).set || "").toUpperCase(), at: 0.4 }] });

// 2) Startaufstellung: vorher -> Positionen -> Tausch
const pos = ch("pos"), swap = ch("swap");
const posSay = pos.length ? `First the order. ${lst(pos.map((c) => `${sp(c.id)} moves from position ${nW[c.from]} to ${nW[c.to]}`))}.` : "";
const swapSay = swap.length ? ` Then the starters. ${lst(swap.map((c) => `${sp(c.to)} starts instead of ${sp(c.from)}`))}.` : "";
const say2 = `This is the saved lineup. ${posSay}${swapSay}`.replace(/\s+/g, " ").trim();
const steps = [], mid = { starters: X.before.starters.map((s) => ({ ...s })) };
if (pos.length) { pos.forEach((c) => { const s = mid.starters.find((x) => x.id === c.id); if (s) s.pos = c.to; });
  steps.push({ cue: "First the order", tokens: tokens(mid, pos.map((c) => c.id)) }); }
if (swap.length) steps.push({ cue: "Then the starters", tokens: tokens(X.after, swap.map((c) => c.to)) });
const chips2 = [];
if (pos.length) chips2.push({ head: "Order", text: pos.map((c) => `${sh(c.id)} ${c.from}→${c.to}`).join(" · "), color: "", cue: "First the order" });
swap.slice(0, 4).forEach((c) => chips2.push({ head: `In · pos ${(X.after.starters.find((s) => s.id === c.to) || {}).pos || "?"}`, text: `${sh(c.to)} for ${sh(c.from)}`, color: "g", cue: sp(c.to) + " starts" }));
if (swap.length > 4) chips2.push({ head: "More", text: swap.slice(4).map((c) => `${sh(c.to)} for ${sh(c.from)}`).join(" · "), color: "g", cue: sp(swap[4].to) + " starts" });
scenes.push({ say: say2, chapter: true, focus: chips2.length >= 3, els: [
  { kind: "tag", x: 120, y: 70, text: "Starting lineup" },
  { kind: "court", x: 60, y: 260, left: "BEFORE → AFTER", right: " ", tokens: tokens(X.before), steps, at: 0.2 },
  ...stack(chips2, 1010, 230, 850)] });

// 3) Wechsel + Libero + Sonstiges
const subs = X.after.subs || [], lib = X.after.libero, libCh = ch("libero")[0], other = ch("other");
const byRally = {}; subs.forEach((s) => (byRally[s.afterRally] = byRally[s.afterRally] || []).push(s));
const subSay = Object.entries(byRally).map(([r, a]) => `After rally ${nW[r] || r}, ${lst(a.map((s) => `${sp(s.id)} comes on for ${sp(s.out)}`))}.`).join(" ");
const libSay = libCh ? ` The libero is ${sp(libCh.to)} instead of ${sp(libCh.from)}${lib && lib.replaces ? `, and he goes in for ${sp(lib.replaces)}` : ""}.` : lib && lib.replaces ? ` The libero ${sp(lib.id)} goes in for ${sp(lib.replaces)}.` : "";
const othSay = other.length ? ` Also: ${other.map((c) => swapNames(c.text, sp).replace(/\.$/, "").replace(/^./, (x) => x.toLowerCase())).join("; ")}.` : "";
if (subs.length || libSay || other.length) {
  const say3 = `Now the bench. ${subSay}${libSay}${othSay}`.replace(/\s+/g, " ").trim();
  const subTok = (r) => { const t = { starters: X.after.starters.map((s) => ({ ...s })) }; (byRally[r] || []).forEach((s) => { const x = t.starters.find((y) => y.id === s.out); if (x) x.id = s.id; }); return t; };
  const st3 = Object.keys(byRally).map((r) => ({ cue: `After rally ${nW[r] || r}`, tokens: tokens(subTok(r), byRally[r].map((s) => s.id)) }));
  const c3 = [];
  Object.entries(byRally).forEach(([r, a]) => c3.push({ head: `After rally ${r}`, text: a.map((s) => `${sh(s.id)} for ${sh(s.out)}`).join(" · "), color: "", cue: `After rally ${nW[r] || r}` }));
  if (libSay) c3.push({ head: "Libero", text: `${sh((libCh && libCh.to) || lib.id)}${lib && lib.replaces ? ` · in for ${sh(lib.replaces)}` : ""}`, color: "p", cue: libCh ? "The libero is" : "The libero" });
  other.slice(0, 2).forEach((c, i) => c3.push({ head: "Also", text: swapNames(c.text, sh).replace(/\.$/, ""), color: "k", ...(i ? { atF: 0.92 } : { cue: "Also" }) }));
  scenes.push({ say: say3, focus: c3.length >= 3, els: [
    { kind: "tag", x: 120, y: 70, text: "Subs and libero" },
    { kind: "court", x: 60, y: 260, left: "AFTER", right: " ", tokens: tokens(X.after), steps: st3, at: 0.2 },
    ...stack(c3, 1010, 200, 850)] });
}

// 4) Ergebnis
const dTxt = `${R.deltaPct >= 0 ? "+" : "−"}${pct(Math.abs(R.deltaPct))} %`;
const unit = CC ? "Club Contest score" : "win rate", unitS = CC ? "CC score" : "Win rate";
const peakWin = !CC && R.baseWin != null ? ` Win rate goes from ${Math.round(R.baseWin)} to ${Math.round(R.newWin)} percent.` : "";
const say4 = `The result. Over ${R.games} matches per lineup, the new team scores ${pct(Math.abs(R.deltaPct))} percent ${R.deltaPct >= 0 ? "more" : "less"} ${unit}. Ninety-five percent of the time the true gain lies between ${pct(ci[0])} and ${pct(ci[1])} percent.${peakWin}` +
  (noSubsBefore ? " This is compared with the saved lineup without any subs, so the gap is much bigger than a usual tweak." : "");
scenes.push({ say: say4, chapter: true, els: [
  { kind: "tag", x: 120, y: 70, text: "The result · simulator" },
  { kind: "big", x: 120, y: 230, lines: [dTxt, unitS], size: 120, cue: "the new team scores" },
  { kind: "chip", x: 126, y: 560, head: "Matches", text: `${R.games} per lineup`, color: "k", cue: "Over", anim: "up" },
  { kind: "chip", x: 126, y: 690, head: "95 % range", text: `${pct(ci[0])} % to ${pct(ci[1])} %`, color: "g", cue: "Ninety-five", anim: "up" },
  ...(peakWin ? [{ kind: "chip", x: 126, y: 820, head: "Win rate", text: `${Math.round(R.baseWin)} % → ${Math.round(R.newWin)} %`, color: "g", cue: "Win rate goes" }] : []),
  ...(noSubsBefore ? [{ kind: "stamp", x: 1150, y: 700, text: "vs saved lineup, no subs", red: true, cue: "This is compared" }] : []),
  { kind: "card", x: 1300, y: 200, w: 380, h: 540, id: heroId, at: 0.4 }] });

// 5) Gründe (mit Quelle)
const SRC = { skill: "Skill", resonance: "Resonance", bond: "Bond", memory: "Memory", tag: "Specialty", morale: "Morale" };
const shorten = (t) => swapNames(t, sh).replace(/'s skills/g, " skills");
const speak = (t) => swapNames(t, sp).replace(/(\d+) %/g, "$1 percent");
const rs = (X.reasons || []).slice(0, 4);
if (rs.length) {
  const sayR = rs.map((r) => speak(r.text)), say5 = "Why it works. " + sayR.join(" ");
  scenes.push({ say: say5, chapter: true, focus: true, els: [
    { kind: "tag", x: 210, y: 70, text: "Why it works", ...(rs[0].cardId ? { icon: `${rs[0].cardId}_${rs[0].skillNo || 1}` } : {}) },
    ...rs.map((r, i) => ({ kind: "chip", x: 110, y: 230 + i * 175, w: 1150, head: `${i + 1} · ${SRC[r.source] || r.source}`, text: shorten(r.text).replace(/\.$/, ""), color: i === 0 ? "g" : "",
      ...(r.cardId && r.skillNo ? { icon: `${r.cardId}_${r.skillNo}` } : {}), ...(i === 0 ? { at: 0.3 } : { atF: say5.indexOf(sayR[i]) / say5.length }), anim: "right" })),
    ...(rs[0].cardId ? [{ kind: "card", x: 1380, y: 260, w: 400, h: 570, id: rs[0].cardId, name: up(rs[0].cardId), at: 0.5 }] : [])] });
}

// 6) Outro
const say6 = "Simulator averages, real matches vary. Want your own suggestion? Scan your team in the HFH Client and open Team Coach. See you on the court!";
scenes.push({ say: say6, chapter: true, els: [
  { kind: "big", x: 120, y: 230, lines: ["Your team", "Team Coach"], size: 116, at: 0.1 },
  { kind: "tag", x: 126, y: 530, text: "HFH Client · fly-high-hub.pages.dev", white: true, cue: "Scan your team" },
  { kind: "chip", x: 126, y: 650, head: "Note", text: "Simulator averages · real matches vary", color: "r", cue: "Simulator", anim: "up" },
  { kind: "card", x: 1300, y: 260, w: 430, h: 610, id: heroId, name: up(heroId), at: 0.4 }] });

const id = process.argv[3] || `coach-${X.mode}-${X.server}-${new Date().toISOString().slice(0, 10)}-v3`;
process.stdout.write(JSON.stringify({ id, style: "v3", title: `Team Coach · ${CC ? "Club Contest" : "Peak"} ${SRV}`, poster: 3, scenes, meta: { mode: X.mode, server: X.server, simVer: X.simVer, result: R } }, null, 1));
