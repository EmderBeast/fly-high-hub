// Guides and news play without Sim Access, team videos and card videos do not (chat-api/video-free.js).   node tools/client/video-free-test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fakeD1, sha256 } from "./d1.mjs";
import { freeVideo, freeFile } from "../../chat-api/video-free.js";
import { guides } from "../../chat-api/video-watch.js";
import { onRequest as page } from "../../functions/v/[id].js";
import { onRequest as tab } from "../../functions/p/[[path]].js";
import { onRequest as file } from "../../functions/wiki/vid/[[path]].js";
import { page as hub } from "../../chat-api/access-page.js";
const read = (f) => readFileSync(new URL("../../" + f, import.meta.url), "utf8");

// The list follows the kinds of the video page, so a new video cannot be forgotten
const src = read("wiki/lib/wiki.js"), row = src.split("\n").find((l) => l.includes("const EVVID = ["));
const kinds = [...row.matchAll(/\{ id: "([^"]+)".*?cat: "(\w+)"/g)].map((m) => [m[1], m[2]]);
assert(kinds.length > 40, "video list not found in wiki.js");
for (const [id, cat] of kinds) assert.equal(freeVideo(id), cat === "guide" || cat === "news", `${id} (${cat}): add it to chat-api/video-free.js or take it out`);
for (const id of src.match(/const SPVID = \{[^}]*\}/)[0].match(/sp-[\w\-]+/g)) assert.equal(freeVideo(id), false, id);
const tabs = JSON.parse(read("discord/tabs.json")).tabs, videos = JSON.parse(read("discord/videos.json")).videos;
for (const t of Object.values(tabs)) if (t.vid) assert(freeVideo(t.vid), t.vid);
for (const [id] of guides) assert(freeVideo(id) && videos[id].full, id);

for (const p of ["beginner-2026-12-13-v2.mp4", "tab-cc-lineup-2026-12-16-f.mp4", "hub-tour-2026-12-15/f.m3u8", "hub-tour-2026-12-15/f_000.ts", "dc/f2p-2026-12-13/1.mp4", "dc/hub-tour-2026-12-15/full.mp4"]) assert(freeFile("/wiki/vid/" + p), p);
for (const p of ["cc-team-global-4.63.325/f.m3u8", "sp-5206-2026-12-13.mp4", "skills-1-2026-12-13-v2/f_000.ts", "dc/cc-best-jp-4.63.298-v2/1.mp4", "dc/beginner-x/../cc-team-x/1.mp4", "beginner-x%2F..%2Fcc-team-x.mp4", "beginner-x/a/b.mp4", "%zz.mp4", "x.mp4"]) assert(!freeFile("/wiki/vid/" + p), p);

// A visitor without an account, one with too few points, one with access
const { db, raw } = fakeD1({ slow: false });
raw.exec("CREATE TABLE st_ledger(uid,pts); CREATE TABLE st_status(uid); CREATE TABLE sessions(th,uid,expires); CREATE TABLE users(id); CREATE TABLE client_tokens(id,uid,th,seen)");
for (const [who, pts] of [["few", 10], ["full", 50]]) { raw.prepare("INSERT INTO st_status VALUES(?)").run(who); raw.prepare("INSERT INTO st_ledger VALUES(?,?)").run(who, pts); raw.prepare("INSERT INTO sessions VALUES(?,?,?)").run(await sha256(who + "-key"), who, Date.now() + 6e4); }
const ASSETS = { fetch: async (u) => { const p = new URL(u.url || u).pathname; if (/\.(mp4|ts)$/.test(p)) return new Response("0123456789", { headers: { "content-type": "video/mp4", etag: '"e"' } }); return new Response(read(p.slice(1))); } };
const env = { ACCOUNTS_DB: db, HFH_ACCESS: "enabled", ASSETS };
const req = (p, who) => new Request("https://example.test" + p, { headers: { ...(who ? { cookie: `hfh_s=${who}-key` } : {}), range: "bytes=0-3" } });
const guide = "beginner-2026-12-13-v2", team = "cc-team-global-4.63.325";
for (const who of ["", "few"]) {
  const r = await page({ request: req("/v/" + guide, who), params: { id: guide }, env }), t = await r.text();
  assert.equal(r.status, 200); assert.match(t, /<video controls/); assert.match(t, /og:video/); assert.doesNotMatch(t, /location\.replace|http-equiv="refresh"/);
  assert.match(r.headers.get("content-security-policy"), /media-src 'self'/); assert.match(r.headers.get("cache-control"), /private/);
  const f = await file({ request: req(`/wiki/vid/dc/${guide}/1.mp4`, who), env }); assert.equal(f.status, 206); assert.equal(await f.text(), "0123");
  assert.equal((await page({ request: req("/v/" + team, who), params: { id: team }, env })).status, 403);
  assert.equal((await file({ request: req(`/wiki/vid/${team}/f.m3u8`, who), env })).status, 403);
  const p = await (await tab({ request: req("/p/cc/lineup", who), params: { path: ["cc", "lineup"] }, env })).text();
  assert.match(p, /<video controls/); assert.doesNotMatch(p, /location\.replace/);
  // tabs that are open anyway still lead to the tool itself
  for (const f of ["wiki/team-builder", "wiki/exercising-questions"]) { assert(tabs[f], f); assert.match(await (await tab({ request: req("/p/" + f, who), params: { path: f.split("/") }, env })).text(), /location\.replace/); }
  assert.match(await (await hub({ request: req("/", who), env, next: () => new Response("hub") })).text(), new RegExp("/v/" + guide));
  // no loop: an unknown guide leads to the start page, not back to #video/…
  assert.equal((await page({ request: req("/v/beginner-gone", who), params: { id: "beginner-gone" }, env })).headers.get("location"), "https://example.test/");
}
const open = await page({ request: req("/v/" + guide, "full"), params: { id: guide }, env });
assert.equal(open.status, 302); assert.equal(open.headers.get("location"), "/#video/" + guide);
assert.equal((await page({ request: req("/v/" + team, "full"), params: { id: team }, env })).status, 302);   // enough points: team videos too
assert.equal((await file({ request: req(`/wiki/vid/${team}/f_000.ts`, "full"), env })).status, 206);
assert.match(await (await tab({ request: req("/p/cc/lineup", "full"), params: { path: ["cc", "lineup"] }, env })).text(), /location\.replace/);
console.log("video-free-test ok:", kinds.length, "videos of the video page,", Object.values(tabs).filter((t) => t.vid).length, "tab videos");
