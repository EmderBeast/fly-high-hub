// Team-Scanner im Bot (15.12.2026, Emder: Teams nur aus Konto-Mitschnitt oder Text; Screenshots liest der Team-Scanner des Hubs
// per Bildvergleich, ohne KI). Spart die teuren Denk-Tokens fürs Bilderraten und verwechselt keine Karten (Iwaizumi ≠ Azumane).
// Weg: Chromium (Playwright, wie src/shot.js) lädt scan/engine.js (Kopie aus Hub scan/engine.js) + Vergleichsbilder (scan/refs-*.webp,
// cards.json, tmpl.json aus Hub scan/data), dekodiert den Screenshot im Browser und erkennt Feld (Plätze 1-6) und Libero.
// Die Bank (runde Köpfe) erkennt der Scanner auf Spiel-Screenshots nicht zuverlässig -> nach Bank/Subs als Text fragen.
// Ergebnis: {ok, mode, court:[{slot, id, name, sure}], libero, meanE} oder {ok:false, why}. Die Seite bleibt 10 Min. offen (Vergleichsbilder einmal bauen).
import fs from "node:fs";
import path from "node:path";

let B = null, P = null, idle = null, busy = Promise.resolve();
const IDLE_MS = 10 * 60e3;
async function page(root) {
  if (P) return P;
  const { chromium } = await import("playwright");
  B = await chromium.launch({ args: ["--no-sandbox"] });
  P = await B.newPage();
  const dir = path.join(root, "scan"), b64 = (f) => fs.readFileSync(path.join(dir, f)).toString("base64");
  await P.addScriptTag({ content: fs.readFileSync(path.join(dir, "engine.js"), "utf8") });
  await P.evaluate(async ({ meta, tmpl, g, c }) => {
    const px = async (u) => { const bm = await createImageBitmap(await (await fetch(u)).blob()); const cv = new OffscreenCanvas(bm.width, bm.height), x = cv.getContext("2d"); x.drawImage(bm, 0, 0); return { w: bm.width, h: bm.height, data: x.getImageData(0, 0, bm.width, bm.height).data }; };
    window.__S = { meta, tmpl, px, R: { game: HFHScan.makeRefs(await px("data:image/webp;base64," + g), meta, "game"), cc: HFHScan.makeRefs(await px("data:image/webp;base64," + c), meta, "cc") } };
  }, { meta: JSON.parse(fs.readFileSync(path.join(dir, "cards.json"), "utf8")), tmpl: JSON.parse(fs.readFileSync(path.join(dir, "tmpl.json"), "utf8")), g: b64("refs-game.webp"), c: b64("refs-cc.webp") });
  return P;
}
function later() { clearTimeout(idle); idle = setTimeout(() => { const b = B; B = null; P = null; if (b) b.close().catch(() => {}); }, IDLE_MS); if (idle.unref) idle.unref(); }

export function canScan(root) { return fs.existsSync(path.join(root, "scan", "engine.js")); }

// buf: Bild (PNG/JPG/WebP), mime z. B. "image/png"
export function scanTeam(root, buf, mime = "image/png") {
  const run = async () => {
    const p = await page(root);
    const r = await p.evaluate(async ({ u, MW }) => {
      const S = window.__S, bm = await createImageBitmap(await (await fetch(u)).blob());
      const f = bm.width > MW ? MW / bm.width : 1, w = Math.round(bm.width * f), h = Math.round(bm.height * f);
      const cv = new OffscreenCanvas(w, h), x = cv.getContext("2d"); x.drawImage(bm, 0, 0, w, h);
      const res = HFHScan.scan({ w, h, data: x.getImageData(0, 0, w, h).data }, S.R, S.tmpl, { cards: S.meta.cards });
      if (!res) return null;
      const nm = (id) => (S.meta.cards.find((c) => c.id === id) || {}).name;
      return { mode: res.mode, meanE: res.meanE, dup: res.dup, slots: res.slots.map((s) => ({ pos: s.pos, empty: s.empty, sure: s.sure, id: s.cands[0].id, name: nm(s.cands[0].id), alt: s.cands.slice(1, 3).map((c) => nm(c.id)) })) };
    }, { u: `data:${mime};base64,${buf.toString("base64")}`, MW: 1280 });
    later();
    return r;
  };
  const job = busy.then(run, run);
  busy = job.catch(() => {});
  return job.then(judge, (e) => ({ ok: false, why: "scanner error: " + e.message }));
}
// Ist das eine Aufstellung, und wie sicher? (Schwellen wie im Hub: meanE > 62, dieselbe Karte auf 3+ Plätzen oder < 2 sichere = keine)
export function judge(r) {
  if (!r) return { ok: false, why: "no lineup found" };
  const court = r.slots.filter((s) => /^[1-6]$/.test(String(s.pos))), li = r.slots.find((s) => s.pos === "L");
  const sure = r.slots.filter((s) => s.sure && !s.empty).length;
  if (r.meanE > 62 || r.dup >= 3 || sure < 2) return { ok: false, why: "no lineup found" };
  const tc = (n) => String(n || "").toLowerCase().replace(/(^|[\s(\-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
  return { ok: true, mode: r.mode, meanE: r.meanE,
    court: court.sort((a, b) => a.pos - b.pos).map((s) => ({ slot: +s.pos, id: s.id, name: tc(s.name), sure: s.sure && !s.empty, empty: s.empty, alt: s.alt.map(tc) })),
    libero: li && !li.empty ? { id: li.id, name: tc(li.name), sure: li.sure, alt: li.alt.map(tc) } : null };
}
// Text für Claude statt des Bildes
export function scanText(s) {
  if (!s.ok) return "";
  const line = (x) => `${x.name}${x.sure ? "" : ` (UNSURE, maybe ${x.alt.join(" or ")})`}`;
  const unsure = s.court.filter((x) => !x.sure).length + (s.libero && !s.libero.sure ? 1 : 0);
  return `[Team scanner (image matching, no AI) read the lineup screenshot of the ${s.mode === "cc" ? "Hub CC simulator" : "game"}: ${s.court.map((x) => `${x.slot} ${x.empty ? "(empty)" : line(x)}`).join(", ")}; libero ${s.libero ? line(s.libero) : "not found"}. The bench and the subs cannot be read from a screenshot.${unsure ? ` ${unsure} card(s) unsure: ask the person to confirm them in text.` : ""}]`;
}
