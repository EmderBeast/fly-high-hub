// „Welche Werte soll Korai am Ende haben, wie viel Strength und wie viel Power Attack?“ (24.12.2026, aus echten Fragen an den Bot): Welche Sets und Hauptwerte gut sind, stand bei jeder Karte,
// aber nicht, welche Zahlen dabei herauskommen. Der Motor der Seite rechnet sie wie „Stats Info“ im Spiel (HFH.staticStats): ganz ohne Nebenwerte, mit guten echten und mit perfekten.
// Wie dort zählt alles vom Konto voll mit (Kollektions-Bonds auf Level 5, Player Gallery bei 10.000 Punkten): Der Text sagt das und wie viel davon kommt, sonst hält ein Spieler mit weniger seine
// Potentials für falsch. Perfekt wie im Simulator: Jedes Stück hat vier Nebenwerte und auf +12 vier Würfe dazu, also fünfmal der wichtigste und je einmal die drei nächsten. Gut wie auf der CC-Seite („Average good“,
// aus 180 echten Stücken): 30 von 45 Würfen auf den vier besten Nebenwerten, verteilt 11, 9, 6 und 4. Der Hauptwert darf im Spiel auch als Nebenwert kommen (142 von 500 gescannten Stücken).
"use strict";
const BASIC = [["Power", "Power Attack"], ["Quick", "Quick Attack"], ["Set", "Set"], ["Serve", "Serve"], ["Receive", "Receive"], ["Block", "Block"], ["Save", "Save"]];
const BONUS = [["Awareness", "Awareness"], ["Strength", "Strength"], ["AtkTech", "Attack Technique"], ["Reflex", "Reflex"], ["Spirit", "Spirit"], ["DefTech", "Defense Technique"]], PERFECT = [30, 6, 6, 6], GOOD = [11, 9, 6, 4];

// H = Motor mit geladenen Spieldaten. build = { s4, s2, I, II, IV, VI, subs: [wichtigster zuerst] }, mem = Nummer der Memory
module.exports = (H) => {
  const one = (x) => Math.round(x * 10) / 10, num = (x) => Math.round(x).toLocaleString("en-US");
  const stats = (id, build, mem, rolls, ctx = {}) => {
    const ch = H.DATA.charById[id], max = H.skillMaxOf(ch), skill = Object.fromEntries(Object.keys(max).filter((k) => ch.skills[k]).map((k) => [k, max[k]]));
    return H.staticStats({ id, lv: 80, skill, memory: mem ? { id: mem, lv: 5 } : null, pot: { set4: build.s4, set2: build.s2, I: build.I, II: build.II, IV: build.IV, VI: build.VI, lvl: 12, rolls } }, ctx);
  };
  return (id, build, mem, memName) => {
    const [bare, good, best] = [[], GOOD, PERFECT].map((n) => stats(id, build, mem, Object.fromEntries(build.subs.slice(0, n.length).map((k, i) => [k, n[i]])))); if (!bare) return "";
    const say = (s, ref) => [...BASIC.filter(([k]) => !ref || Math.round(s.basic[k]) !== Math.round(ref.basic[k])).map(([k, n]) => `${n} ${num(s.basic[k])}`), ...BONUS.filter(([k]) => (ref ? one(s.sec[k]) !== one(ref.sec[k]) : one(s.sec[k]))).map(([k, n]) => `${n} ${one(s.sec[k])} %`)].join(", ");
    // was die Kollektionen und die Galerie des Kontos zusammen ausmachen, am Wert mit dem größten Anteil
    const less = stats(id, build, mem, {}, { collLv: 0, gallery: 0 }), [part, name] = BASIC.map(([k, n]) => [bare.basic[k] - less.basic[k], n]).sort((a, b) => b[0] - a[0])[0];
    return `Stat values with this build, as the game shows them under "Stats Info" (level 80, all skills maxed${H.TRAIN[id] ? ", Player Training finished" : ""}, ${mem ? `memory ${memName(mem)} at Tier 5` : "no memory"}, six pieces at +12, collection bonds at level 5, Player Gallery at 10,000 points, before any buff of the match): ${say(bare)}. That is without a single substat. The account's collection bonds and gallery make up to ${num(part)} of it (${name}), an account with less of them shows less.${build.subs.length ? ` With substats as on good real pieces: ${say(good, bare)}. With perfect ones, as the simulator assumes: ${say(best, bare)}.` : ""}`;
  };
};
