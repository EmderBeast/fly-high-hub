// Test der Build-Links (20.12.2026): /b/<cc|peak>/<id> und /p/…/potentials/<id> liefern Vorschau-Tags mit dem Bild des Builds,
// unbekannte Karten leiten weiter, jedes Bild aus img/build/index.json liegt im Repo. Run: node tools/pot/mem/link-test.mjs [hub-root]
import fs from 'fs'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
const ROOT = path.resolve(process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..'));
const env = { ASSETS: { fetch: async u => { const f = path.join(ROOT, decodeURIComponent(new URL(u).pathname)); return fs.existsSync(f) ? new Response(fs.readFileSync(f)) : new Response('', { status: 404 }); } } };
const B = await import(pathToFileURL(path.join(ROOT, 'functions', 'b', '[[path]].js')).href), P = await import(pathToFileURL(path.join(ROOT, 'functions', 'p', '[[path]].js')).href);
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const call = (mod, p) => mod.onRequest({ request: new Request('https://fly-high-hub.pages.dev' + p), env, params: { path: p.split('/').slice(2).filter(Boolean) } });
const list = JSON.parse(fs.readFileSync(path.join(ROOT, 'img', 'build', 'index.json'), 'utf8'));
for (const mode of ['cc', 'peak']) {
  const ids = Object.keys(list[mode] || {});
  if (mode === 'peak' && !ids.length) { console.log('skip peak: no Peak build pictures yet'); continue; }
  ok(ids.length > 100, `${mode}: ${ids.length} build pictures in the list`);
  const miss = ids.filter(id => !fs.existsSync(path.join(ROOT, 'img', 'build', mode, id + '.jpg')));
  ok(!miss.length, `${mode}: every picture is in the repo` + (miss.length ? ' (missing ' + miss.slice(0, 5).join(', ') + ')' : ''));
  const id = ids.includes('5303') ? '5303' : ids[0];
  for (const p of [`/b/${mode}/${id}`, `/b/${mode}/${id}-some-name`, `/p/${mode}/potentials/${id}`, `/p/pot/perfect${mode === 'peak' ? '-peak' : ''}/${id}`]) {
    const r = await call(p.startsWith('/b/') ? B : P, p), t = r.status === 200 ? await r.text() : '';
    ok(r.status === 200 && t.includes(`/img/build/${mode}/${id}.jpg`) && t.includes(`#${mode}/potentials/${id}`) && t.includes('summary_large_image') && t.includes(list[mode][id].t.replace(/&/g, '&amp;')),
      `${p}: preview with the build picture, link to #${mode}/potentials/${id}`);
  }
}
const r1 = await call(B, '/b/cc/99999'); ok(r1.status === 302 && /#cc\/potentials/.test(r1.headers.get('location')), '/b/cc/99999: unknown card -> redirect');
const r2 = await call(B, '/b/peak'); ok(r2.status === 302 && /#peak\/potentials$/.test(r2.headers.get('location')), '/b/peak: -> Peak Potentials');
const r3 = await call(P, '/p/cc/lineup'); const t3 = r3.status === 200 ? await r3.text() : '';
ok(!t3.includes('/img/build/'), '/p/cc/lineup: still the tab page, no build picture');
console.log(fails ? `\n${fails} FAILED` : '\nall ok'); process.exit(fails ? 1 : 0);
