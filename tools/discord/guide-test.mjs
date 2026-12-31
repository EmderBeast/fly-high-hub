// Posts of #help-the-sim-guide (discord/guide.json, posted and kept up to date by the Discord bot).   node tools/discord/guide-test.mjs
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { freeFile } from "../../chat-api/video-free.js";
const read = (f) => readFileSync(new URL("../../" + f, import.meta.url), "utf8"), g = JSON.parse(read("discord/guide.json"));
assert.deepEqual([g.channel, g.above], ["help-the-sim-guide", "help-the-sim"]);
assert.deepEqual(g.posts.map((p) => p.key), ["what", "pc", "android", "points"]);
for (const p of g.posts) {
  assert(p.text.length > 100 && p.text.length <= 1700, `${p.key}: ${p.text.length} characters, Discord allows 2000 with the roles filled in`);
  if (p.video) assert(freeFile(p.video), `${p.key}: the video has to play without Sim Access`);
  assert.doesNotMatch(p.text, /@everyone|@here|<@/, p.key);
  for (const [, x] of p.text.matchAll(/\{([^}]*)\}/g)) assert(["goal", "roles", "#help-the-sim", "#ask-emder-bot"].includes(x), `${p.key}: unknown placeholder ${x}`);
  for (const [, u] of p.text.matchAll(/\]\((https?:[^)]+)\)/g)) { const m = /^https:\/\/fly-high-hub\.pages\.dev\/([^#]*)(#.*)?$/.exec(u); assert(m && existsSync(new URL("../../" + m[1] + "index.html", import.meta.url)), `${p.key}: ${u}`); }
}
const by = Object.fromEntries(g.posts.map((p) => [p.key, p.text]));
assert.match(by.pc.slice(0, 120), /BlueStacks 5.*LDPlayer 9 or 14/, "PC: both emulators at the very top");
assert(by.points.includes("{goal}") && by.points.includes("{roles}"), "points and roles come from the source, not from the text");
console.log("guide-test ok:", g.posts.map((p) => `${p.key} ${p.text.length}`).join(", "));
