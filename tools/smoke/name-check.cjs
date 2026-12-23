#!/usr/bin/env node
// Name check: everything this public repo shows must only use the nickname "Emder", never the owner's real first name:
// pages, bot texts, tools, commit messages, pull request titles and descriptions. Fails (exit 1) on any hit and says where,
// without repeating the name.
//   node tools/smoke/name-check.cjs [repo dir]   tracked text files + commits that are not on origin/main yet
//   node tools/smoke/name-check.cjs --pr         title, description, branch and commits of a pull request
//                                                (.github/workflows/pr-text.yml, reads $GITHUB_EVENT_PATH)
// Commits also need a noreply address: a private e-mail address would be public for good.
// The name is built from parts so this file itself does not contain it.
"use strict";
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const NAME = ["E", "m", "r", "e"].join("");
// Name as its own word, also "…s" / "…'s" (not part of longer words like identifiers).
const RE = new RegExp(`(?<![A-Za-z0-9_])${NAME}(?=s?(?![A-Za-z0-9_]))`, "gi");
const B64 = /^[A-Za-z0-9+/=]+$/;
const NOREPLY = /(^|[@.])(noreply\.github\.com|noreply@github\.com|noreply@anthropic\.com)$/i;

/** Line numbers of all hits in a text. */
function lines(text) {
  const out = [];
  for (const m of String(text || "").matchAll(RE)) {
    // Random hits inside base64 data (models, packs) are not text: skip them.
    const win = text.slice(Math.max(0, m.index - 16), m.index + 20);
    if (win.length >= 30 && B64.test(win)) continue;
    out.push(text.slice(0, m.index).split("\n").length);
  }
  return out;
}
/** c = {sha, message, names: [author, committer], mails: [author, committer]}; mails = [] where the address is not ours */
function commitHits(c) {
  const at = "commit " + c.sha.slice(0, 9);
  return [...lines(c.message).map(n => `${at}, message line ${n}`), ...(c.names.some(n => lines(n).length) ? [`${at}, author name`] : []),
    ...(c.mails.every(m => NOREPLY.test(m)) ? [] : [`${at}, author address is not a noreply address`])];
}

function files(root) {
  const list = execFileSync("git", ["ls-files", "-z"], { cwd: root, maxBuffer: 1 << 28 }).toString("utf8").split("\0").filter(Boolean), hits = [];
  for (const f of list) {
    let buf;
    try { buf = fs.readFileSync(path.join(root, f)); } catch { continue; }
    if (buf.length === 0 || buf.includes(0)) continue; // binary
    hits.push(...lines(buf.toString("utf8")).map(n => `${f}:${n}`));
  }
  return { hits, what: `${list.length} files` };
}
function ownCommits(root) {
  let raw;
  try { raw = execFileSync("git", ["log", "origin/main..HEAD", "--format=%H%x1f%an%x1f%cn%x1f%ae%x1f%ce%x1f%B%x1e"], { cwd: root, stdio: ["ignore", "pipe", "ignore"], maxBuffer: 1 << 26 }).toString("utf8"); }
  catch { return { hits: [], what: "no origin/main here, commits not checked" }; }   // shallow checkout in GitHub Actions: --pr checks them there
  const list = raw.split("\x1e").map(s => s.trim().split("\x1f")).filter(x => x.length > 5).map(([sha, an, cn, ae, ce, message]) => ({ sha, message, names: [an, cn], mails: [ae, ce] }));
  return { hits: list.flatMap(commitHits), what: `${list.length} new commits` };
}

async function pull() {
  const pr = JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, "utf8")).pull_request, commits = [];
  const ours = pr.head.repo?.full_name === pr.base.repo.full_name;   // a guest may show the address they like
  for (let page = 1; ; page++) {
    const r = await fetch(`${pr.commits_url}?per_page=100&page=${page}`, { headers: { accept: "application/vnd.github+json", ...(process.env.GITHUB_TOKEN ? { authorization: "Bearer " + process.env.GITHUB_TOKEN } : {}) } });
    if (!r.ok) throw new Error(`GitHub answers ${r.status} for the commits of the pull request`);
    const got = await r.json();
    commits.push(...got.map(c => ({ sha: c.sha, message: c.commit.message, names: [c.commit.author?.name, c.commit.committer?.name], mails: ours ? [c.commit.author?.email || "", c.commit.committer?.email || ""] : [] })));
    if (got.length < 100) break;
  }
  const hits = [...lines(pr.title).map(() => "title"), ...lines(pr.body).map(n => `description line ${n}`), ...lines(pr.head.ref.replace(/[-_/]/g, " ")).map(() => "branch name"), ...commits.flatMap(commitHits)];
  return { hits, what: `title, description, branch and ${commits.length} commits of pull request ${pr.number}` };
}

(async () => {
  const pr = process.argv.includes("--pr"), root = path.resolve(process.argv.slice(2).find(a => !a.startsWith("--")) || ".");
  const parts = pr ? [await pull()] : [files(root), ownCommits(root)], hits = parts.flatMap(p => p.hits);
  if (hits.length) {
    console.error(`Name check failed: ${hits.length} place(s) with the real first name or a private address (use "Emder" and the GitHub noreply address):`);
    for (const h of hits.slice(0, 200)) console.error("  " + h);
    process.exit(1);
  }
  console.log(`Name check ok (${parts.map(p => p.what).join(", ")}).`);
})().catch(e => { console.error("Name check could not run: " + e.message); process.exit(1); });
