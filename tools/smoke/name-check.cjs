#!/usr/bin/env node
// Name check: everything this public repo shows must only use the nickname "Emder", never the owner's real first name:
// pages, bot texts, tools, commit messages, pull request titles and descriptions. Fails (exit 1) on any hit and says where,
// without repeating the name.
//   node tools/smoke/name-check.cjs [repo dir]   tracked text files + commits that are not on origin/main yet
//   node tools/smoke/name-check.cjs --files      only the files (before a commit: a bad commit must not block its own repair)
//   node tools/smoke/name-check.cjs --pr         title, description, branch and commits of a pull request
//                                                (.github/workflows/pr-text.yml, reads $GITHUB_EVENT_PATH)
// Commits also need a noreply address: a private e-mail address would be public for good.
// The name is built from parts so this file itself does not contain it.
"use strict";
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const NAME = ["E", "m", "r", "e"].join("");
// Name as its own word, also "…s" / "…'s". In files "_" belongs to a word (identifiers), in texts it is italics: _…_
const word = c => new RegExp(`(?<![${c}])${NAME}(?=s?(?![${c}]))`, "gi"), IN_FILE = word("A-Za-z0-9_"), IN_TEXT = word("A-Za-z0-9");
const B64 = /^[A-Za-z0-9+/=]+$/;
const NOREPLY = /(^|[@.])(noreply\.github\.com|noreply@github\.com|noreply@anthropic\.com)$/i;
const MAILBOX = /[\w.+-]+@(gmail|googlemail|outlook|hotmail|live|msn|yahoo|gmx|web|icloud|me|mac|aol|mail|proton|protonmail|pm|t-online|freenet|posteo|yandex)\.[a-z.]{2,}/i;

const lineOf = (text, i) => text.slice(0, i).split("\n").length;
function fileLines(text) {
  const out = [];
  for (const m of text.matchAll(IN_FILE)) {
    // Random hits inside base64 data (models, packs) are not text: skip them.
    const win = text.slice(Math.max(0, m.index - 16), m.index + 20);
    if (win.length < 30 || !B64.test(win)) out.push(lineOf(text, m.index));
  }
  return out;
}
/** Hits in a title, a description, a commit message …: the name, or somebody's private mailbox. */
function textHits(where, text) {
  text = String(text || "");
  const at = i => where + (text.includes("\n") ? " line " + lineOf(text, i) : ""), mail = MAILBOX.exec(text);
  return [...[...text.matchAll(IN_TEXT)].map(m => at(m.index)), ...(mail ? [at(mail.index) + ": a private e-mail address"] : [])];
}
/** c = {sha, message, names: [author, committer], mails: [author, committer]}; guest = the address is not ours to judge */
function commitHits(c, guest) {
  const at = "commit " + c.sha.slice(0, 9) + ", ", mail = c.mails.join(" ");
  return [...textHits(at + "message", c.message), ...(textHits("", c.names.join(" ")).length || mail.match(IN_TEXT) ? [at + "author"] : []),
    ...(guest || c.mails.every(m => NOREPLY.test(m)) ? [] : [at + "author address is not a noreply address"])];
}

function files(root) {
  const list = execFileSync("git", ["ls-files", "-z"], { cwd: root, maxBuffer: 1 << 28 }).toString("utf8").split("\0").filter(Boolean), hits = [];
  for (const f of list) {
    let buf;
    try { buf = fs.readFileSync(path.join(root, f)); } catch { continue; }
    if (buf.length === 0 || buf.includes(0)) continue; // binary
    hits.push(...fileLines(buf.toString("utf8")).map(n => `${f}:${n}`));
  }
  return { hits, what: `${list.length} files` };
}
function ownCommits(root) {
  let raw;
  try { raw = execFileSync("git", ["log", "origin/main..HEAD", "--format=%H%x1f%an%x1f%cn%x1f%ae%x1f%ce%x1f%B%x1e"], { cwd: root, stdio: ["ignore", "pipe", "ignore"], maxBuffer: 1 << 26 }).toString("utf8"); }
  catch { return { hits: [], what: "no origin/main here, commits not checked" }; }   // shallow checkout in GitHub Actions: --pr checks them there
  const list = raw.split("\x1e").map(s => s.trimStart().split("\x1f")).filter(x => x.length > 5).map(([sha, an, cn, ae, ce, message]) => ({ sha, message, names: [an, cn], mails: [ae, ce] }));
  return { hits: list.flatMap(c => commitHits(c)), what: `${list.length} new commits` };
}

async function pull() {
  const pr = JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, "utf8")).pull_request, commits = [];
  const guest = pr.head.repo?.full_name !== pr.base.repo.full_name;
  for (let page = 1; ; page++) {
    const r = await fetch(`${pr.commits_url}?per_page=100&page=${page}`, { headers: { accept: "application/vnd.github+json", ...(process.env.GITHUB_TOKEN ? { authorization: "Bearer " + process.env.GITHUB_TOKEN } : {}) } });
    if (!r.ok) throw new Error(`GitHub answers ${r.status} for the commits of the pull request`);
    const got = await r.json();
    commits.push(...got.map(c => ({ sha: c.sha, message: c.commit.message, names: [c.commit.author?.name, c.commit.committer?.name], mails: [c.commit.author?.email || "", c.commit.committer?.email || ""] })));
    if (got.length < 100) break;
  }
  const hits = [...textHits("title", pr.title), ...textHits("description", pr.body), ...textHits("branch name", pr.head.ref), ...commits.flatMap(c => commitHits(c, guest))];
  // GitHub hands out at most 250 commits of a pull request
  if (commits.length < pr.commits) hits.push(`only ${commits.length} of ${pr.commits} commits could be read: run "node tools/smoke/name-check.cjs" in the branch and split the pull request`);
  return { hits, what: `title, description, branch and ${commits.length} commits of pull request ${pr.number}` };
}

(async () => {
  const has = a => process.argv.includes(a), root = path.resolve(process.argv.slice(2).find(a => !a.startsWith("--")) || ".");
  const parts = has("--pr") ? [await pull()] : [files(root), ...(has("--files") ? [] : [ownCommits(root)])], hits = parts.flatMap(p => p.hits);
  if (hits.length) {
    console.error(`Name check failed: ${hits.length} place(s) with the real first name or a private address (use "Emder" and the GitHub noreply address):`);
    for (const h of hits.slice(0, 200)) console.error("  " + h);
    process.exit(1);
  }
  console.log(`Name check ok (${parts.map(p => p.what).join(", ")}).`);
})().catch(e => { console.error("Name check could not run: " + e.message); process.exit(1); });
