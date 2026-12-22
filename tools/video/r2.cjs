// Videos zwischen Repo und Cloudflare R2 bewegen (22.12.2026). Ohne Schlüssel: die Seite kopiert ihre eigenen Dateien selbst
// (functions/wiki/vid/[[path]].js, ?sync=1), dieses Skript stößt das an und vergleicht danach Größe und md5 jeder Datei.
//   node tools/video/r2.cjs copy <liste.json>    alle Videos aus wiki/vid nach R2 kopieren lassen, warten bis alle stimmen, Liste schreiben
//   node tools/video/r2.cjs apply <liste.json>   genau diese (unveränderten) Dateien aus wiki/vid nehmen und in tools/video/r2.json eintragen
//   node tools/video/r2.cjs pull <Anfang> [...]  Videos aus R2 zurück nach wiki/vid holen, z. B. um sie neu zu schneiden
// Läuft automatisch in .github/workflows/discord-videos.yml. Es wird nie etwas aus R2 gelöscht.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const { VID, r2, local, save } = require("./vidfiles.cjs");
const SITE = process.env.HUB_SITE || "https://fly-high-hub.pages.dev", WAIT = +(process.env.R2_WAIT_MIN || 45) * 60000, PAUSE = +(process.env.R2_PAUSE_MS || 20000);
const url = (f) => SITE + "/wiki/vid/" + f.split("/").map(encodeURIComponent).join("/");
const md5 = (b) => crypto.createHash("md5").update(b).digest("hex");
const info = (f) => { const b = fs.readFileSync(path.join(VID, f)); return [b.length, md5(b)]; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function each(list, n, fn) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < list.length) await fn(list[i++]); })); }

async function copy(out) {
  const want = Object.fromEntries(local().map((f) => [f, info(f)])), all = Object.keys(want), ok = {};
  if (!all.length) { console.log("keine Videos in wiki/vid"); fs.writeFileSync(out, "{}"); return; }
  console.log(`${all.length} Dateien, ${(Object.values(want).reduce((a, x) => a + x[0], 0) / 1e6).toFixed(0)} MB`);
  const end = Date.now() + WAIT; let off = 0;
  for (;;) {
    let seen = 0; off = 0;
    await each(all.filter((f) => !ok[f]), 8, async (f) => {
      try {
        const r = await fetch(url(f) + "?sync=1", { method: "HEAD", signal: AbortSignal.timeout(60000) }), tag = (r.headers.get("etag") || "").replace(/^W\/|"/g, "");
        if (r.ok) { seen++; if (r.headers.get("x-vid") !== "r2") off++; }
        if (r.ok && r.headers.get("x-vid") === "r2" && tag === want[f][1]) ok[f] = want[f];
      } catch (e) {}
    });
    const left = all.length - Object.keys(ok).length;
    console.log(`${Object.keys(ok).length} von ${all.length} geprüft in R2`);
    if (!left) break;
    if (seen && off === seen) { console.log("::warning::R2 ist an der Seite nicht angeschlossen (Bindung VIDEOS). Die Videos bleiben im Repo und laufen von dort."); break; }
    if (Date.now() > end) { console.log(`::error::${left} Videos sind nicht in R2 angekommen, z. B. ${all.find((f) => !ok[f])}. Sie bleiben im Repo.`); process.exitCode = 1; break; }
    await sleep(PAUSE);   // Seite wird noch veröffentlicht
  }
  fs.writeFileSync(out, JSON.stringify(ok));
}
function apply(list) {
  const ok = JSON.parse(fs.readFileSync(list, "utf8")), all = r2(); let n = 0;
  for (const f of local()) { const i = info(f); if (ok[f] && ok[f][1] === i[1]) { all[f] = i; fs.rmSync(path.join(VID, f)); n++; } }
  if (n) save(all);
  const empty = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) if (e.isDirectory()) { empty(path.join(d, e.name)); if (!fs.readdirSync(path.join(d, e.name)).length) fs.rmdirSync(path.join(d, e.name)); } };
  if (fs.existsSync(VID)) empty(VID);
  console.log(`${n} Dateien aus dem Repo genommen, ${Object.keys(all).length} in R2`);
}
async function pull(starts) {
  const all = r2(), list = Object.keys(all).filter((f) => starts.some((s) => f.startsWith(s))); let bad = 0;
  await each(list, 6, async (f) => {
    const r = await fetch(url(f)), b = Buffer.from(await r.arrayBuffer());
    if (!r.ok || md5(b) !== all[f][1]) { bad++; console.log("::error::falsch oder fehlt: " + f); return; }
    fs.mkdirSync(path.dirname(path.join(VID, f)), { recursive: true }); fs.writeFileSync(path.join(VID, f), b);
  });
  console.log(`${list.length - bad} von ${list.length} Dateien geholt`); if (bad || !list.length) process.exitCode = 1;
}
const [cmd, ...a] = process.argv.slice(2);
if (cmd === "copy" && a[0]) copy(a[0]); else if (cmd === "apply" && a[0]) apply(a[0]); else if (cmd === "pull" && a.length) pull(a);
else { console.error("Aufruf: r2.cjs copy <liste.json> | apply <liste.json> | pull <Anfang> [...]"); process.exit(2); }
