// Test-Stand der Bestteams für Bot und Web-Chat (24.12.2026). Anlass: An jedem Bestteam soll immer dabeistehen, was im echten Spiel
// bestätigt ist und was der Simulator nur aus Spieltabelle und Skilltext nimmt, besonders was nach einem Wechsel weiter zählt.
// Liest teams/tested.json (tools/teams/tested.cjs; die Action teams-tested.yml baut die Datei mit dem frischen Stand von "Help the Sim" neu und stößt
// danach diesen Bau an). Die Seiten CC und Peak zeigen denselben Stand live im Kasten "Tested in the game?" (hub/teamtested.js).
//
// Ein Team bekommt seine Zeilen nur, wenn die Kennung in der Datei zum Team passt, das HEUTE auf der Seite steht (teamKey aus Karten,
// Wechseln, Libero). Wechselt ein Bestteam, ist die Datei bis zu ihrem nächsten Bau ein paar Minuten alt: Dann steht lieber nichts da
// als der Test-Stand des alten Teams.
"use strict";
const fs = require("fs"), path = require("path");
module.exports = (HUB) => {
  const TT = require(path.join(HUB, "hub", "teamtested.js")), G = require(path.join(HUB, "tools", "teams", "tested.cjs"));
  const F = JSON.parse(fs.readFileSync(path.join(HUB, "teams", "tested.json"), "utf8").replace(/\r/g, ""));
  const bySig = new Map(F.teams.filter((t) => t.sig).map((t) => [t.mode + ":" + t.region + ":" + t.sig, t]));
  const C = G.loadCC(), P = G.loadPeak();
  const day = (lang) => (lang === "de" ? String(F.checks).replace(/^(\d{4})-(\d\d)-(\d\d)$/, "$3.$2.$1") : F.checks);
  const num = (x, lang) => (lang === "de" ? String(x).replace(".", ",") : String(x));

  // ---------- Texte ----------
  const T = {
    en: { part: (r) => (r.kind === "bond" || r.bond ? `bond ${r.title} (${r.who})` : r.kind === "memory" ? `${r.who}: memory ${r.title}` : `${r.who}: ${/^R/.test(r.part) ? "Resonance " + r.part.slice(1) : `${r.part} ${r.title}`}`),
      when: { out: " after he is subbed out", lib: " while the libero plays for him", bench: " from the bench" },
      st: { ok: "confirmed", diff: "confirmed, but the simulator calculates it differently", seen: "partly confirmed", open: "not tested yet", none: "no test for it yet" },
      eff: (a, b) => `${a} of ${b} effects seen`, loss: (x) => `the team loses ${x} % of its score without it`, imp: (n) => `no. ${n} of the most important open tests`,
      trig: (n) => `only triggered in ${n} matches, the effect itself is not shown`, pr: (n, need) => `${n} of ${need} proofs` },
    de: { part: (r) => (r.kind === "bond" || r.bond ? `Bond ${r.title} (${r.who})` : r.kind === "memory" ? `${r.who}: Memory ${r.title}` : `${r.who}: ${/^R/.test(r.part) ? "Resonanz " + r.part.slice(1) : `${r.part} ${r.title}`}`),
      when: { out: " nach seiner Auswechslung", lib: " solange der Libero für ihn spielt", bench: " von der Bank" },
      st: { ok: "bestätigt", diff: "bestätigt, der Simulator rechnet aber anders", seen: "teilweise bestätigt", open: "noch nicht getestet", none: "noch kein Test dafür" },
      eff: (a, b) => `${a} von ${b} Wirkungen gesehen`, loss: (x) => `ohne das verliert das Team ${x} % Score`, imp: (n) => `Nr. ${n} der wichtigsten offenen Tests`,
      trig: (n) => `in ${n} Matches nur ausgelöst, die Wirkung selbst nicht gezeigt`, pr: (n, need) => `${n} von ${need} Belegen` },
  };
  const label = (r, lang) => T[lang].part(r) + (T[lang].when[r.kind] || "");
  const why = (r, lang) => {
    const t = T[lang], a = [t.st[r.st]];
    if (r.st === "seen" && r.eff) a.push(t.eff(r.eff[0], r.eff[1])); else if (r.st === "seen" && r.n) a.push(t.pr(r.n, F.need));
    if (r.st === "open" && r.trig) a.push(t.trig(r.trig));
    if (r.loss) a.push(t.loss(num(r.loss, lang)));
    if (r.imp && r.imp.n) a.push(t.imp(r.imp.n));
    return a.join(", ");
  };
  // wovon das Team lebt und was davon nicht bestätigt ist: CC nach Verlust im Simulator, Peak nach dem Rang der wichtigsten offenen Tests
  const open = (t) => t.rows.filter((r) => r.st !== "ok" && r.st !== "diff" && r.kind !== "lib" && (r.loss >= 3 || r.imp))
    .sort((a, b) => (b.loss || 0) - (a.loss || 0) || ((a.imp || {}).n || 99) - ((b.imp || {}).n || 99));
  const conf = (t) => t.sum.ok + t.sum.diff, rest = (t) => t.sum.open + t.sum.none;
  const SRV = { en: { gl: "Global", jp: "Japan" }, de: { gl: "Global", jp: "Japan" } };
  // eine Zeile für die immer mitgeschickten Dateien (jedes Zeichen dort kostet bei jeder Frage): Zahlen, bei CC die zwei größten offenen Abhängigkeiten
  const brief = (t) => {
    const o = t.mode === "cc" ? open(t).filter((r) => r.loss).slice(0, 2) : [];
    return `${conf(t)}/${t.sum.all} bestätigt, ${t.sum.seen} teilweise, ${rest(t)} nicht getestet${t.sum.after ? `; nach Wechsel/Bank ${t.sum.afterOk}/${t.sum.after}` : ""}.` +
      (o.length ? ` Offen: ${o.map((r) => `${label(r, "de")} (${r.st === "seen" ? "teilweise" : "nicht getestet"}, −${num(r.loss, "de")} %)`).join("; ")}.` : "") +
      (t.rows.some((r) => r.st === "diff") ? " Eine Abweichung Spiel/Simulator." : "");
  };
  // eine kurze Zeile für die langen Peak-Einträge (dort ist kaum Platz)
  // swap: Die Seite zeigt das Team mit dem N-Libero (peak-meta-li.js), der Eintrag nennt den alten; gezählt ist das Team der Seite
  const line = (ts, swap) => `Tested in the real game (Help the Sim): ${ts.map((t) => `${SRV.en[t.region]} ${conf(t)} of ${t.sum.all} effects confirmed, ${t.sum.seen} partly, ${rest(t)} not tested`).join("; ")}${swap ? " (counted with the N libero the page shows)" : ""}.`;

  // zwei, drei Sätze, die an den Eintrag des Teams kommen
  const short = (t) => {
    const o = open(t).slice(0, 4), d = t.rows.filter((r) => r.st === "diff");
    return [
      `Tested in the real game (Help the Sim, ${SRV.en[t.region]} server, checked recordings up to ${day("en")}): ${conf(t)} of ${t.sum.all} effects of this team are confirmed, ${t.sum.seen} partly, ${rest(t)} not tested yet.` +
        (t.sum.after ? ` After substitutions, libero swaps and from the bench: ${t.sum.afterOk} of ${t.sum.after} confirmed.` : ""),
      o.length ? `Important and not confirmed yet: ${o.map((r) => `${label(r, "en")} (${why(r, "en")})`).join("; ")}.` : "",
      d.length ? `Game differs from the simulator: ${d.map((r) => `${label(r, "en")}: ${r.diff ? r.diff.en : ""}`).join("; ")}.` : "",
    ].filter(Boolean).join(" ");
  };

  // eigener Eintrag mit allem: was offen ist, jeder Wechsel einzeln, Abweichungen
  const HEAD = "Confirmed = a checked recording of a real match shows the effect at the right moment, on the right target, with the right value. Partly confirmed = at least one of its effects is shown, not all. Not tested = no recording shows the effect itself (only triggered, or only a marker set, does not count); it comes from the game table or the skill text only. For an effect after a substitution, confirmed means a recording shows what the game does then (it stays or it ends); what the simulator assumes is in the entry \"Substitutions\".";
  const detail = (t, name, page) => {
    const L = [`Test state of the ${name} (Help the Sim, server ${t.region === "jp" ? "Japan" : "Global"}, checked recordings up to ${day("en")}, ${F.need} proofs needed for bench and substitution tests). ${HEAD}`,
      `Totals: ${conf(t)} of ${t.sum.all} effects confirmed, ${t.sum.seen} partly confirmed, ${t.sum.open} not tested yet, ${t.sum.none} without a test on the list.${t.sum.other ? ` ${t.sum.other} of the unconfirmed ones are confirmed on the ${t.region === "jp" ? "Global" : "Japan"} server.` : ""}`];
    const o = open(t).slice(0, 8);
    if (o.length) L.push("The team relies on this and it is not confirmed yet:", ...o.map((r) => `- ${label(r, "en")}: ${why(r, "en")}`));
    const ev = new Map();
    for (const r of t.rows) {
      if (r.kind !== "out" && r.kind !== "lib" && r.kind !== "bench") continue;
      const who = r.bond ? (r.sub ? r.sub.outWho : r.who) : r.who;
      const k = r.kind === "out" ? `After rally ${r.sub ? r.sub.after : "?"}: ${who} leaves${r.sub && r.sub.inWho ? `, ${r.sub.inWho} comes in` : ""}` : r.kind === "lib" ? `While the libero plays for ${who}` : `${who} stays on the bench the whole match`;
      if (!ev.has(k)) ev.set(k, []); ev.get(k).push(r);
    }
    if (ev.size) L.push("After a substitution, with the libero on court, from the bench (each part that could stay, end or start):");
    for (const [k, rows] of ev) {
      L.push(`- ${k}: ${rows.map((r) => `${r.bond ? "bond " + r.title : /^R/.test(r.part) ? "Resonance " + r.part.slice(1) : r.title} = ${T.en.st[r.st]}`).join("; ")}.`);
      for (const r of rows) if (r.note && r.note.en) L.push(`  ${/^R/.test(r.part || "") ? "Resonance " + r.part.slice(1) : r.title}: ${r.note.en}`);
    }
    const d = t.rows.filter((r) => r.st === "diff");
    if (d.length) L.push("Confirmed, but the simulator calculates it differently:", ...d.map((r) => `- ${label(r, "en")}: ${r.diff ? r.diff.en : ""}`));
    L.push(`Live state and every single effect: ${page} (box "Tested in the game?"). Open tests to play yourself: https://fly-high-hub.pages.dev/client/tests/`);
    return L.join("\n");
  };

  // ---------- Zuordnung zum Team, das heute auf der Seite steht ----------
  const CCKEY = { g: "G", jp: "JP" };
  const cc = (reg, o) => { const team = C.best[`BEST_B_${CCKEY[reg]}_${o.toUpperCase()}`]; return team ? bySig.get(`cc:${reg === "jp" ? "jp" : "gl"}:${TT.teamKey(team)}`) || null : null; };
  // Peak: die Teams der Datei, die heute noch so in der Meta stehen, mit dem Schlüssel, unter dem das Wissen das Team führt
  const peak = () => F.teams.filter((t) => t.mode === "peak").flatMap((t) => {
    const c = (P.M[t.side] || [])[t.meta]; if (!c || TT.teamKey(c.team) !== t.sig) return [];
    // key: so nennt extra.cjs das Team (Feld id seines Eintrags), mit dem Libero vor dem Tausch auf den N-Libero (peak-meta-li.js)
    const key = `${t.side}|${Object.values(c.end).map(Number).sort((x, y) => x - y).join(",")}|${c.liOrig || c.li}|${c.subs || 0}|${c.coach}`;
    return [{ t, reg: t.region, side: t.side, key, start: JSON.stringify(c.start || {}), names: c.names || [], li: c.liName || "", swap: !!c.liOrig }];
  });
  return { cc, peak, short, brief, line, detail, checks: day("de"), need: F.need, teams: F.teams.length };
};
