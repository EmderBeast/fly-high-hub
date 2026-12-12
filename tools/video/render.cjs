const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const [,, page_, timing, out, fpsA, onlyA] = process.argv;
const FPS = +(fpsA || 30);
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  const T = JSON.parse(fs.readFileSync(timing, 'utf8'));
  await p.addInitScript(`window.TIMING=${JSON.stringify(T)}`);
  await p.goto('file://' + page_);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(500);
  const total = await p.evaluate(() => window.TOTAL);
  if (onlyA) { // stills
    for (const t of onlyA.split(',')) { await p.evaluate(t => render(t), +t); await p.screenshot({ path: `${out}-${t}.png` }); }
    await b.close(); return;
  }
  const n = Math.ceil(total * FPS);
  const ff = spawn('ffmpeg', ['-loglevel','error','-y','-f','image2pipe','-framerate',String(FPS),'-i','-','-c:v','libx264','-preset','medium','-crf','20','-pix_fmt','yuv420p', out + '.silent.mp4'], { stdio: ['pipe','inherit','inherit'] });
  for (let i = 0; i < n; i++) {
    await p.evaluate(t => render(t), i / FPS);
    const buf = await p.screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 300 === 0) console.log(i, '/', n);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
  await b.close(); console.log('total', total);
})();
