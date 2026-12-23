// Test for name-check.cjs: files, new commits and the text of a pull request. No network, a throwaway repo in the temp folder.
//   node tools/smoke/name-test.cjs
'use strict';
const { execFileSync, spawn } = require('child_process'), fs = require('fs'), http = require('http'), os = require('os'), path = require('path');
const CHECK = path.join(__dirname, 'name-check.cjs'), N = ['E', 'm', 'r', 'e'].join(''), n = N.toLowerCase();   // never written out here
const NOREPLY = '1+x@users.noreply.github.com', T = fs.mkdtempSync(path.join(os.tmpdir(), 'name-'));
// started by a git hook, git points these at the real repo: nothing of this test may ever land there
const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));
let bad = 0;
const ok = (c, m, more) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) { bad++; if (more) console.log('       ' + String(more).slice(0, 400)); } };
const run = (args, env = {}) => new Promise(done => {
  const p = spawn(process.execPath, [CHECK, ...args], { env: { ...ENV, ...env } }); let out = '';
  p.stdout.on('data', d => out += d); p.stderr.on('data', d => out += d); p.on('close', code => done({ code, out }));
});
const says = (r, want, m) => ok(r.code === (want ? 1 : 0) && [].concat(want || []).every(w => r.out.includes(w)) && !new RegExp(N, 'i').test(r.out), m, r.code + ' ' + r.out);

(async () => {
  // ---------- files and commits of a clone
  const repo = path.join(T, 'repo'), git = (...a) => execFileSync('git', ['-c', 'commit.gpgsign=false', '-C', repo, ...a], { stdio: 'pipe', env: { ...ENV, GIT_AUTHOR_NAME: 'Emder', GIT_COMMITTER_NAME: 'Emder', GIT_AUTHOR_EMAIL: NOREPLY, GIT_COMMITTER_EMAIL: NOREPLY, ...git.env } });
  const put = (f, t) => { fs.writeFileSync(path.join(repo, f), t); git('add', f); };
  fs.mkdirSync(repo); git('init', '-q', '-b', 'main');
  put('a.txt', `Emder, k${n}x, ${N}_x, x${n}\n` + 'A'.repeat(40) + '/' + N + '+' + 'C'.repeat(40) + '\n'); git('commit', '-qm', 'start');
  says(await run([repo]), null, 'without origin/main only the files count; parts of longer words and base64 are fine');
  git('update-ref', 'refs/remotes/origin/main', 'HEAD');
  put('b.txt', 'x'); git('commit', '-qm', 'fine');
  says(await run([repo]), null, 'a new commit without the name');
  git('commit', '-q', '--allow-empty', '-m', `title\n\n${N}s idea`);
  says(await run([repo]), 'message line 3', 'the name in a commit message, also with an s behind it');
  says(await run([repo, '--files']), null, 'before a commit only the files count, so the bad commit can be repaired');
  git('update-ref', 'refs/remotes/origin/main', 'HEAD');
  says(await run([repo]), null, 'commits that are already public do not count');
  git.env = { GIT_AUTHOR_NAME: N + ' X' }; git('commit', '-q', '--allow-empty', '-m', 'x'); says(await run([repo]), 'author', 'the name as author');
  git('update-ref', 'refs/remotes/origin/main', 'HEAD');
  git.env = { GIT_COMMITTER_EMAIL: 'someone@example.com' }; git('commit', '-q', '--allow-empty', '-m', 'x'); says(await run([repo]), 'not a noreply address', 'a private address');
  git('update-ref', 'refs/remotes/origin/main', 'HEAD');
  git.env = { GIT_AUTHOR_EMAIL: `1+${n}@users.noreply.github.com` }; git('commit', '-q', '--allow-empty', '-m', 'x'); says(await run([repo]), 'author', 'the name inside a noreply address');
  git('update-ref', 'refs/remotes/origin/main', 'HEAD'); git.env = {};
  put('c.txt', `one\ntwo ${n}'s\n`); says(await run([repo]), 'c.txt:2', 'the name in a file');

  // ---------- pull request: event file as in GitHub Actions, commits from a small server
  let list = [], status = 200;
  const srv = http.createServer((q, r) => { const p = +new URL(q.url, 'http://x').searchParams.get('page'); r.statusCode = status; r.end(JSON.stringify(list.slice((p - 1) * 100, p * 100))); });
  await new Promise(d => srv.listen(0, '127.0.0.1', d));
  const commit = (message, a = {}) => ({ sha: 'abcdef0123456789', commit: { message, author: { name: 'Claude', email: 'noreply@anthropic.com', ...a }, committer: { name: 'GitHub', email: 'noreply@github.com' } } });
  const pr = async (x, commits = [commit('fine')], fork = false) => {
    list = commits; const f = path.join(T, 'event.json'), own = { full_name: 'o/r' };
    fs.writeFileSync(f, JSON.stringify({ pull_request: { number: 7, title: 'Title', body: 'Requested by **Emder**', head: { ref: 'claude/x', repo: fork ? { full_name: 'g/r' } : own }, base: { repo: own }, commits_url: `http://127.0.0.1:${srv.address().port}/c`, ...x } }));
    return run(['--pr'], { GITHUB_EVENT_PATH: f, NO_PROXY: '127.0.0.1', GITHUB_TOKEN: '' });
  };
  says(await pr({}), null, 'pull request without the name');
  says(await pr({ body: null }), null, 'pull request without a description');
  says(await pr({ title: `Wish of ${N}` }), 'title', 'the name in the title');
  says(await pr({ body: `first\n_Requested by **${N}** · x_` }), 'description line 2', 'the name in the description');
  says(await pr({ body: `x\n_Requested by ${N}_ and __${N}__` }), 'description line 2', 'the name in italics');
  says(await pr({ body: `https://example.com/projects/people/${n}/documents/pictures` }), 'description', 'the name inside a long link');
  says(await pr({ body: 'mail me: some.body+x@gmail.com' }), 'private e-mail', 'a private address in the description');
  says(await pr({ body: 'git@github.com, actions/checkout@v4, playwright@1.50.1, a@example.com' }), null, 'things with @ that are no private address');
  says(await pr({}, [commit('x\n\nCo-authored-by: X <x.y@gmx.de>')]), 'private e-mail', 'a private address at the end of a commit message');
  says(await pr({ commits: 300 }, Array(250).fill(commit('fine'))), 'only 250 of 300', 'more commits than GitHub hands out');
  says(await pr({ head: { ref: `claude/${n}-idea`, repo: { full_name: 'o/r' } } }), 'branch name', 'the name in the branch');
  says(await pr({}, [...Array(130).fill(commit('fine')), commit(`x\ny ${n}`)]), 'message line 2', 'the name in commit 131 (second page)');
  says(await pr({}, [commit('x', { email: 'a@b.example' })]), 'not a noreply address', 'a private address in a commit');
  says(await pr({}, [commit('x', { email: 'a@b.example' })], true), null, 'a guest may use their own address');
  status = 502; const r = await pr({}); ok(r.code === 1 && /could not run/.test(r.out), 'GitHub does not answer: red, not silently green', r.out);
  srv.close(); fs.rmSync(T, { recursive: true, force: true });
  console.log(bad ? `${bad} FAIL` : 'all ok'); process.exitCode = bad ? 1 : 0;
})();
