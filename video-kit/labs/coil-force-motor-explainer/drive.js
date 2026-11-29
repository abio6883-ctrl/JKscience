// 사용: node drive.js <page> <cmd> [args]   cmd: timeline | sheet "t1,t2" name | thumb | meta [prefix] | export out.mp4
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
(async () => {
  const [page_, cmd, a1, a2] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1300, height: 900 } });
  p.on('console', m => { if (m.type() === 'error') console.error('PAGE', m.text()); });
  p.on('pageerror', e => console.error('PAGEERR', e.message));
  await p.goto('http://localhost:' + (process.env.PORT || 8776) + '/' + page_);
  await p.evaluate(() => window.ready);
  if (cmd === 'timeline') console.log(await p.evaluate(() => timeline()));
  if (cmd === 'sheet') console.log(await p.evaluate(([t, n]) => sheet(t, n), [a1.split(',').map(Number), a2]));
  if (cmd === 'snap') for (const t of a1.split(',')) console.log(await p.evaluate(([t, n]) => snap(t, n), [+t, 'snap_' + t + '.jpg']));
  if (cmd === 'stems') { for (const st of ['music','voice']) { await p.evaluate(x => { window.STEM = x; }, st); console.log(await p.evaluate(n => saveWav(n), 'stem_' + st + '.wav')); } }
  if (cmd === 'thumb') console.log(await p.evaluate(() => thumb()));
  if (cmd === 'meta') console.log(await p.evaluate(px => saveMeta(px), a1 || ''));
  if (cmd === 'export') {
    const out = a1, wav = out.replace(/\.mp4$/, '') + '_mix.wav';
    console.log(await p.evaluate(n => saveWav(n), wav.split('/').pop()));
    const N = await p.evaluate(() => beginFrames());
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-i', 'out/' + wav.split('/').pop(),
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const t0 = Date.now();
    for (let i = 0; i < N; i += 15) {
      const fr = await p.evaluate(([i, n]) => frames(i, n), [i, Math.min(15, N - i)]);
      for (const f of fr) { if (!ff.stdin.write(Buffer.from(f, 'base64'))) await new Promise(r => ff.stdin.once('drain', r)); }
      if (i % 600 === 0) console.log(`frame ${i}/${N} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
    ff.stdin.end(); await new Promise(r => ff.on('close', r)); console.log('done', out);
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
