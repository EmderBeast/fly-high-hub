// Sammelvideo "Kommende SPs im Club Contest" (CC-Videos-Seite): je SP die Rechnung aus gen/sp.cjs (MODE=cc), vorne Einleitung, hinten Fazit.
// Aufruf: node tools/video/gen/sp-cc.cjs [buildaround.json] > tools/video/videos/sp-cc-<version>.json   (SP-Liste = SPVID in wiki/lib/wiki.js)
// buildaround.json (Teamsuche "eigenes Bestteam um die Karte", /mnt/project-files/teamsuche-1312/buildaround-sp16-<ver>.json): je SP eine 2. Szene mit dem besten eigenen Team.
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const HUB = path.resolve(__dirname, "../../..");
const wj = fs.readFileSync(path.join(HUB, "wiki/lib/wiki.js"), "utf8");
const IDS = Object.keys(JSON.parse(wj.match(/const SPVID = (\{[^}]+\})/)[1].replace(/(\d+):/g, '"$1":')));
const VER = (fs.readFileSync(path.join(HUB, "cc/index.html"), "utf8").match(/HFH\.VERSION = '([\d.]+)'/) || [])[1];
const P = IDS.map((id) => ({ id, ...JSON.parse(execFileSync("node", [path.join(__dirname, "sp.cjs"), id], { env: { ...process.env, MODE: "cc" } }).toString()) }));
const scenes = [{ say: `Every upcoming SP in Club Contest. For all ${P.length} players we checked the four best teams of each region in our simulator: how many points he scores, what the best replacement costs, and which part of his kit matters most. Skills and release dates are in the player videos on the wiki, here it is only Club Contest.`, els: [
  { kind: "big", x: 120, y: 230, lines: ["Upcoming SPs", "in Club Contest"], size: 112, at: 0.1 },
  { kind: "tag", x: 126, y: 520, text: `CC simulator ${VER} · ${P.length} players`, cue: "For all" },
  { kind: "chip", x: 126, y: 640, head: "Per player", text: "Points share · best replacement · key skill", color: "k", cue: "how many points", anim: "up" }] }];
global.window = global; require(path.join(HUB, "wiki/lib/hfh-data.js"));
const CH = Object.values(HFH_RAW.characters), byName = (n) => CH.find((c) => c.name === n);
const NICK = { OJIRO: "ARAN", KOZUME: "KENMA", HAIBA: "LEV" };
const tt = (x) => x.toLowerCase().replace(/\b[a-z]/g, (q) => q.toUpperCase());
const shortN = (n) => { const w = n.replace(/ \(.+\)$/, "").split(" "), l = w[w.length - 1].toUpperCase(); return tt(l === "MIYA" ? w[0] : NICK[l] || l); };
const BA = process.argv[2] ? JSON.parse(fs.readFileSync(process.argv[2], "utf8")) : null, BAVER = BA && (process.argv[2].match(/(\d+\.\d+\.\d+)/) || [])[1];
const OPPN = { receive: "Receive", power: "Power", quick: "Quick", block: "Block" }, num = (x) => Math.abs(x).toFixed(1).replace(/\.0$/, "");
const own = (id) => { if (!BA) return null;
  const es = Object.values(BA).filter((e) => e.id == id), inM = es.filter((e) => e.inMetaTeam || e.fixNote).map((e) => OPPN[e.opp]);
  const c = es.filter((e) => !e.inMetaTeam && !e.fixNote && e.searched && e.team).sort((a, b) => b.ownVsMetaPct - a.ownVsMetaPct)[0];
  return { inM, c }; };
for (const p of P) { scenes.push({ say: p.say1, els: p.els });
  const o = own(p.id); if (!o || !o.c) continue; const e = o.c, T = e.team, nm = shortN(e.name);
  const mates = T.start.filter((n) => n !== e.name).map(shortN), li = T.libero && T.libero !== e.name ? shortN(T.libero) : null;
  const say = `Now a team built around ${nm}. ${o.inM.length ? `Against ${o.inM.join(" and ")} he is already in the best team. ` : ""}Our team search tried the best team with him in it against ${OPPN[e.opp]}: ${Math.round(e.ownBestM)} million points, ${num(e.ownVsMetaPct)} percent below the best team without him. ${e.team.start.includes(e.name) ? "" : e.team.libero === e.name ? `He plays libero. ` : ""}The lineup: ${mates.join(", ")}${li ? `, with ${li} as libero` : ""}. So he is playable there, just not the strongest choice.`;
  const toks = T.start.map((n, i) => { const c = byName(n); return { side: "L", pos: i + 1, id: c && c.id, name: shortN(n), hl: n === e.name }; }).filter((t) => t.id);
  scenes.push({ say, els: [
    { kind: "tag", x: 120, y: 110, text: `${nm} · own best team vs ${OPPN[e.opp]}` },
    { kind: "court", x: 110, y: 260, left: "BUILT AROUND " + nm.toUpperCase(), right: "BOSS · " + OPPN[e.opp].toUpperCase(), tokens: toks, cue: "The lineup" },
    ...(o.inM.length ? [{ kind: "chip", x: 1170, y: 160, head: "Already in the best team", text: o.inM.join(" · "), color: "g", cue: "he is already" }] : []),
    { kind: "stamp", x: 1170, y: 300, text: `${Math.round(e.ownBestM)} M points`, cue: "million points" },
    { kind: "chip", x: 1170, y: 430, head: "vs best team", text: `−${num(e.ownVsMetaPct)} %`, color: "r", cue: "percent below" },
    ...(li ? [{ kind: "chip", x: 1170, y: 560, head: "Libero", text: li, color: "b", cue: "as libero" }] : []),
    { kind: "chip", x: 1170, y: 690, head: "Method", text: `Team search · ${e.n || 1000} matches · sim ${BAVER || ""}`, color: "k", cue: "Our team search" }] }); }
const inAll = P.filter((p) => /all four best/.test(p.say1)).map((p) => p.last), none = P.filter((p) => /did not make/.test(p.say1)).map((p) => p.last);
const lst = (a) => a.length < 3 ? a.join(" and ") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
scenes.push({ say: `Summary. ${inAll.length ? `In every best team of a region: ${lst(inAll)}.` : ""} ${none.length ? `In no best team: ${lst(none)}.` : ""} The full teams with subs and libero are in the Club Contest simulator on Fly High Hub. See you on the court!`, els: [
  { kind: "tag", x: 120, y: 110, text: "Summary" },
  ...(inAll.length ? [{ kind: "chip", x: 140, y: 250, head: "In every best team", text: inAll.join(" · "), color: "g", w: 1500, cue: "In every" }] : []),
  ...(none.length ? [{ kind: "chip", x: 140, y: 420, head: "In no best team", text: none.join(" · "), color: "r", w: 1500, cue: "In no best" }] : []),
  { kind: "logo", x: 1400, y: 600, at: 0.4, rot: 4, size: 260 }] });
process.stdout.write(JSON.stringify({ id: `sp-cc-${BAVER || VER}`, title: "Every upcoming SP in Club Contest", poster: 20, scenes }, null, 1));
