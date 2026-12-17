#!/usr/bin/env node
// Name check: public pages, bot texts and tools must only use the nickname "Emder",
// never the owner's real first name. Fails (exit 1) on any hit in a tracked text file.
// Usage: node tools/smoke/name-check.cjs [repo dir]
// The name is built from parts so this file itself does not contain it.
"use strict";
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const root = path.resolve(process.argv[2] || ".");
const NAME = ["E", "m", "r", "e"].join("");
// Name as its own word, also "…s" / "…'s" (not part of longer words like identifiers).
const RE = new RegExp(`(?<![A-Za-z0-9_])${NAME}(?=s?(?![A-Za-z0-9_]))`, "gi");
const B64 = /^[A-Za-z0-9+/=]+$/;

const files = execFileSync("git", ["ls-files", "-z"], { cwd: root, maxBuffer: 1 << 28 })
  .toString("utf8").split("\0").filter(Boolean);

const hits = [];
for (const f of files) {
  let buf;
  try { buf = fs.readFileSync(path.join(root, f)); } catch { continue; }
  if (buf.length === 0 || buf.includes(0)) continue; // binary
  const text = buf.toString("utf8");
  if (!RE.test(text)) continue;
  RE.lastIndex = 0;
  let m;
  while ((m = RE.exec(text))) {
    // Random hits inside base64 data (models, packs) are not text: skip them.
    const win = text.slice(Math.max(0, m.index - 16), m.index + 20);
    if (win.length >= 30 && B64.test(win)) continue;
    const line = text.slice(0, m.index).split("\n").length;
    hits.push(`${f}:${line}`);
  }
}

if (hits.length) {
  console.error(`Name check failed: real first name found ${hits.length}x (use "Emder"):`);
  for (const h of hits.slice(0, 200)) console.error("  " + h);
  process.exit(1);
}
console.log(`Name check ok (${files.length} files).`);
